import React, { useMemo } from 'react';
import { BarChart3 } from 'lucide-react';
import type { Order, Product } from '../../../types/store';
import { formatCOP } from '../../../utils/format';
import { calculateQCommerceSla } from '../../../utils/qcommerceMath';

interface AnalyticsTabProps {
  orders: Order[];
  products: Product[];
  avgDeliveryMinutes: number;
}

export const AnalyticsTab: React.FC<AnalyticsTabProps> = ({
  orders,
  products,
  avgDeliveryMinutes,
}) => {
  const metrics = useMemo(() => {
    const gmv = orders.reduce((sum, o) => sum + o.total, 0);
    const avgTicket = orders.length > 0 ? Math.round(gmv / orders.length) : 0;
    const estGrossMargin = Math.round(gmv * 0.27);
    const onTime = orders.filter(
      (o) =>
        o.status === 'entregado' ||
        calculateQCommerceSla(o.createdAt, 30).remainingMinutes >= 0
    ).length;
    const slaPct = orders.length > 0 ? Math.round((onTime / orders.length) * 100) : 100;
    const avgPickingMin = Math.max(3, Math.round(avgDeliveryMinutes * 0.24));
    const stockoutRate =
      products.length > 0
        ? Math.round((products.filter((p) => !p.inStock).length / products.length) * 100)
        : 0;

    const byZone = new Map<string, { orders: number; revenue: number }>();
    for (const order of orders) {
      const entry = byZone.get(order.zoneName) ?? { orders: 0, revenue: 0 };
      entry.orders += 1;
      entry.revenue += order.total;
      byZone.set(order.zoneName, entry);
    }

    const zoneRows = Array.from(byZone.entries())
      .map(([zone, data]) => ({ zone, ...data }))
      .sort((a, b) => b.revenue - a.revenue);
    const maxZoneRevenue = Math.max(1, ...zoneRows.map((r) => r.revenue));

    return {
      gmv,
      avgTicket,
      estGrossMargin,
      slaPct,
      avgPickingMin,
      stockoutRate,
      zoneRows,
      maxZoneRevenue,
    };
  }, [orders, products, avgDeliveryMinutes]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-black tracking-tight">Analítica Q-Commerce</h1>
        <p className="text-xs text-zinc-500 dark:text-[#a0a0a7] mt-0.5">
          GMV, margen bruto estimado (27%), cumplimiento SLA, picking vs. entrega y zonas.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {[
          { label: 'GMV Acumulado', value: formatCOP(metrics.gmv), sub: `${orders.length} pedidos` },
          { label: 'Ticket Promedio', value: formatCOP(metrics.avgTicket), sub: 'Objetivo ≥ $48.000' },
          { label: 'Margen Bruto Est.', value: formatCOP(metrics.estGrossMargin), sub: 'Mix cervezas + combos' },
          { label: 'Cumplimiento SLA', value: `${metrics.slaPct}%`, sub: 'Promesa ≤ 30 min' },
          {
            label: 'Picking vs. Entrega',
            value: `${metrics.avgPickingMin}m / ${avgDeliveryMinutes}m`,
            sub: 'Despacho ágil en hub',
          },
          {
            label: 'Impacto Quiebre Stock',
            value: `${metrics.stockoutRate}%`,
            sub: 'SKUs temporalmente agotados',
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-4 sm:p-5"
          >
            <div className="text-[11px] font-bold uppercase text-zinc-500">{card.label}</div>
            <div className="mt-1 text-2xl font-black tabular-nums">{card.value}</div>
            <div className="mt-0.5 text-xs text-zinc-500">{card.sub}</div>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-violet-500" />
          <h2 className="text-sm font-extrabold">Ingresos por zona (Barranquilla)</h2>
        </div>
        {metrics.zoneRows.length === 0 ? (
          <p className="text-xs text-zinc-500">Sin ventas registradas aún.</p>
        ) : (
          <div className="space-y-3">
            {metrics.zoneRows.map((row) => {
              const pct = Math.max(8, Math.round((row.revenue / metrics.maxZoneRevenue) * 100));
              return (
                <div key={row.zone} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold">
                      {row.zone} <span className="text-zinc-500 font-normal">({row.orders} ped.)</span>
                    </span>
                    <span className="font-black tabular-nums">{formatCOP(row.revenue)}</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-zinc-100 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-teal-500 to-orange-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
