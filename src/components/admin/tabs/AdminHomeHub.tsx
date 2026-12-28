import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bike,
  Clock,
  Flame,
  PackageCheck,
  RefreshCw,
  Timer,
} from 'lucide-react';
import { ORDER_STATUS_META } from '../../../data/catalog';
import type { Order, Product } from '../../../types/store';
import { formatCOP, formatRelativeTime } from '../../../utils/format';
import { calculateQCommerceSla } from '../../../utils/qcommerceMath';
import { HUB_LIST, type AdminTabId } from '../../../utils/rbac';

interface AdminHomeHubProps {
  orders: Order[];
  products: Product[];
  avgDeliveryMinutes: number;
  onNavigateTab: (tab: AdminTabId) => void;
  onSeedCatalog?: () => void;
}

export const AdminHomeHub: React.FC<AdminHomeHubProps> = ({
  orders,
  products,
  avgDeliveryMinutes,
  onNavigateTab,
  onSeedCatalog,
}) => {
  const [selectedHubId, setSelectedHubId] = useState<string>('todos');

  const stats = useMemo(() => {
    const filteredOrders =
      selectedHubId === 'todos'
        ? orders
        : orders.filter((o) =>
            o.pointOfSale.toLowerCase().includes(
              selectedHubId.replace('hub-', '').replace('-', ' ')
            )
          );

    const activeOrders = filteredOrders.filter((o) => o.status !== 'entregado');
    const deliveredOrders = filteredOrders.filter((o) => o.status === 'entregado');
    const gmv = filteredOrders.reduce((sum, o) => sum + o.total, 0);

    const slaEvaluations = activeOrders.map((o) => calculateQCommerceSla(o.createdAt, 30));
    const atRiskCount = slaEvaluations.filter(
      (s) => s.health === 'warning' || s.health === 'critical'
    ).length;
    const criticalCount = slaEvaluations.filter((s) => s.health === 'critical').length;

    const totalForSla = Math.max(1, filteredOrders.length);
    const onTimeCount =
      deliveredOrders.length +
      slaEvaluations.filter((s) => s.remainingMinutes >= 0).length;
    const slaPct = Math.min(100, Math.round((onTimeCount / totalForSla) * 100));

    const outOfStock = products.filter((p) => !p.inStock).length;
    const lowStock = products.filter(
      (p) => p.inStock && (p.lowStockUnits ?? 99) <= 6
    ).length;
    const activeRiders = new Set(
      activeOrders.map((o) => o.courierName).filter(Boolean)
    ).size;

    const ordersPerHour = Math.max(
      1,
      Math.round(filteredOrders.length * 1.6)
    );
    const avgPickingMin = Math.max(3, Math.min(9, Math.round(avgDeliveryMinutes * 0.24)));

    return {
      activeOrders,
      deliveredCount: deliveredOrders.length,
      gmv,
      atRiskCount,
      criticalCount,
      slaPct,
      outOfStock,
      lowStock,
      availableRiders: Math.max(0, 8 - activeRiders),
      activeRiders,
      ordersPerHour,
      avgPickingMin,
    };
  }, [orders, products, avgDeliveryMinutes, selectedHubId]);

  const kpis = [
    {
      label: 'Pedidos Activos',
      value: String(stats.activeOrders.length),
      hint: `${stats.ordersPerHour} ped/hora est.`,
      icon: Flame,
      tone: 'text-orange-500 bg-orange-500/12 border-orange-500/25',
    },
    {
      label: 'SLA ≤ 30 min',
      value: `${stats.slaPct}%`,
      hint: `${stats.atRiskCount} en riesgo (${stats.criticalCount} crít.)`,
      icon: Timer,
      tone:
        stats.slaPct >= 90
          ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/12 border-emerald-500/25'
          : 'text-amber-600 dark:text-amber-400 bg-amber-500/12 border-amber-500/25',
    },
    {
      label: 'Picking / Entrega',
      value: `${stats.avgPickingMin}m / ${avgDeliveryMinutes}m`,
      hint: 'Objetivo hub < 5m',
      icon: Clock,
      tone: 'text-teal-600 dark:text-[#30e9d4] bg-teal-500/12 border-teal-500/25',
    },
    {
      label: 'Riders Disponibles',
      value: `${stats.availableRiders} / 8`,
      hint: `${stats.activeRiders} en ruta activa`,
      icon: Bike,
      tone: 'text-sky-600 dark:text-sky-400 bg-sky-500/12 border-sky-500/25',
    },
    {
      label: 'Quiebres Críticos',
      value: String(stats.outOfStock),
      hint: `${stats.lowStock} SKUs stock bajo`,
      icon: AlertTriangle,
      tone:
        stats.outOfStock > 0
          ? 'text-rose-600 dark:text-rose-400 bg-rose-500/12 border-rose-500/25'
          : 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/12 border-emerald-500/25',
    },
    {
      label: 'GMV del Turno',
      value: formatCOP(stats.gmv),
      hint: `${stats.deliveredCount} entregados`,
      icon: PackageCheck,
      tone: 'text-violet-600 dark:text-violet-400 bg-violet-500/12 border-violet-500/25',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            Torre de Control Q-Commerce
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-[#a0a0a7] mt-1">
            Métricas en vivo por dark store · Meta operativa 15–30 min frío garantizado.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filtrar por dark store"
            value={selectedHubId}
            onChange={(e) => setSelectedHubId(e.target.value)}
            className="min-h-[40px] rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#12151C] px-3 text-xs font-semibold text-zinc-900 dark:text-zinc-100 focus:border-teal-500 focus:outline-none"
          >
            <option value="todos">Todos los Hubs (BAQ)</option>
            {HUB_LIST.map((hub) => (
              <option key={hub.id} value={hub.id}>
                {hub.name}
              </option>
            ))}
          </select>
          {onSeedCatalog && (
            <button
              type="button"
              onClick={onSeedCatalog}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-teal-500/40 bg-teal-500/10 px-3 text-xs font-bold text-teal-700 dark:text-[#30e9d4] hover:bg-teal-500/20 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Sincronizar Firestore</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-4 sm:p-5 flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#a0a0a7]">
                  {kpi.label}
                </div>
                <div className="mt-1.5 text-2xl font-black tabular-nums tracking-tight">
                  {kpi.value}
                </div>
                <div className="mt-1 text-xs text-zinc-500 dark:text-[#a0a0a7] truncate">
                  {kpi.hint}
                </div>
              </div>
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${kpi.tone}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Active SLA Queue & Dark Stores */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <section className="xl:col-span-2 rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] overflow-hidden">
          <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-zinc-200 dark:border-white/10">
            <h2 className="text-sm font-extrabold">Cola activa con monitor SLA</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="inline-flex items-center gap-1 text-xs font-bold text-teal-600 dark:text-[#30e9d4] hover:underline cursor-pointer"
            >
              <span>Abrir KDS</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="divide-y divide-zinc-200/70 dark:divide-white/5">
            {stats.activeOrders.length === 0 ? (
              <p className="p-6 text-xs text-zinc-500 text-center">
                No hay pedidos activos pendientes en este momento.
              </p>
            ) : (
              stats.activeOrders.slice(0, 6).map((order) => {
                const sla = calculateQCommerceSla(order.createdAt, 30);
                const badgeClass =
                  sla.health === 'critical'
                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
                    : sla.health === 'warning'
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
                return (
                  <div
                    key={order.id}
                    className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black font-mono">{order.id}</span>
                        <span className="text-xs font-semibold truncate">{order.customerName}</span>
                      </div>
                      <div className="text-[11px] text-zinc-500 dark:text-[#a0a0a7] mt-0.5">
                        {order.zoneName} · {ORDER_STATUS_META[order.status].label} ·{' '}
                        {formatRelativeTime(order.createdAt)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className={`rounded-lg border px-2 py-1 text-[11px] font-bold tabular-nums ${badgeClass}`}>
                        {sla.label}
                      </span>
                      <span className="text-xs font-bold tabular-nums">
                        {formatCOP(order.total)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-4 sm:p-5 space-y-3">
          <h2 className="text-sm font-extrabold">Dark Stores Barranquilla</h2>
          <div className="space-y-2.5">
            {HUB_LIST.map((hub) => (
              <div
                key={hub.id}
                className="rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.03] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">{hub.name}</span>
                  <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    Activo
                  </span>
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-[#a0a0a7] mt-1">
                  {hub.address} · Radio {hub.radiusKm} km
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('dispatch')}
            className="mt-2 flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-xs font-bold text-white transition cursor-pointer"
          >
            <span>Gestionar despacho & flota</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>
      </div>
    </div>
  );
};
