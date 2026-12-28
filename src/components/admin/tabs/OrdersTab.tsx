import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Plus,
  Printer,
  Recycle,
  Snowflake,
  Timer,
  X,
} from 'lucide-react';
import { BRAND_NAME } from '../../../config/tenant';
import { ORDER_STATUS_META } from '../../../data/catalog';
import type { Order, OrderStatus } from '../../../types/store';
import { formatCOP, formatClockTime } from '../../../utils/format';
import { calculateQCommerceSla } from '../../../utils/qcommerceMath';
import { useAdminShell } from '../shell/AdminShellContext';

type KdsStage =
  | 'nuevo'
  | 'aceptado'
  | 'en_picking'
  | 'listo_para_rider'
  | 'en_camino'
  | 'entregado';

const KDS_STAGE_META: Record<
  KdsStage,
  { label: string; badge: string; mappedStatus: OrderStatus }
> = {
  nuevo: {
    label: 'Nuevo',
    badge: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
    mappedStatus: 'recibido',
  },
  aceptado: {
    label: 'Aceptado',
    badge: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
    mappedStatus: 'recibido',
  },
  en_picking: {
    label: 'En Picking',
    badge: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    mappedStatus: 'alistando',
  },
  listo_para_rider: {
    label: 'Listo p/ Rider',
    badge: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30',
    mappedStatus: 'alistando',
  },
  en_camino: {
    label: 'En Camino',
    badge: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
    mappedStatus: 'en_camino',
  },
  entregado: {
    label: 'Entregado',
    badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    mappedStatus: 'entregado',
  },
};

const KDS_ORDER: KdsStage[] = [
  'nuevo',
  'aceptado',
  'en_picking',
  'listo_para_rider',
  'en_camino',
  'entregado',
];

function deriveDefaultStage(status: OrderStatus): KdsStage {
  if (status === 'recibido') return 'nuevo';
  if (status === 'alistando') return 'en_picking';
  if (status === 'en_camino') return 'en_camino';
  return 'entregado';
}

interface OrdersTabProps {
  orders: Order[];
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onInspectOrderInClient: (orderId: string) => void;
  onCreateManualOrder?: (customerName: string, zoneName: string, amount: number) => void;
}

export const OrdersTab: React.FC<OrdersTabProps> = ({
  orders,
  onUpdateOrderStatus,
  onInspectOrderInClient,
  onCreateManualOrder,
}) => {
  const { selectedItemId } = useAdminShell();
  const [stageFilter, setStageFilter] = useState<KdsStage | 'todos'>('todos');
  const [kdsOverrides, setKdsOverrides] = useState<Record<string, KdsStage>>({});
  const [coldChecks, setColdChecks] = useState<Record<string, boolean>>({});
  const [returnableChecks, setReturnableChecks] = useState<Record<string, boolean>>({});
  const [ticketOrder, setTicketOrder] = useState<Order | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualZone, setManualZone] = useState('Alto Prado');
  const [manualTotal, setManualTotal] = useState('45000');

  const getStage = (order: Order): KdsStage => {
    const override = kdsOverrides[order.id];
    if (override && KDS_STAGE_META[override].mappedStatus === order.status) {
      return override;
    }
    return deriveDefaultStage(order.status);
  };

  const filtered = useMemo(() => {
    return orders.filter((order) => {
      if (selectedItemId && order.id !== selectedItemId && stageFilter === 'todos') {
        return true;
      }
      if (stageFilter === 'todos') return true;
      return getStage(order) === stageFilter;
    });
  }, [orders, stageFilter, kdsOverrides, selectedItemId]);

  const sortedOrders = useMemo(() => {
    if (!selectedItemId) return filtered;
    return [...filtered].sort((a, b) =>
      a.id === selectedItemId ? -1 : b.id === selectedItemId ? 1 : 0
    );
  }, [filtered, selectedItemId]);

  const advanceStage = (order: Order, nextStage: KdsStage) => {
    setKdsOverrides((prev) => ({ ...prev, [order.id]: nextStage }));
    const mapped = KDS_STAGE_META[nextStage].mappedStatus;
    if (mapped !== order.status) {
      onUpdateOrderStatus(order.id, mapped);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericTotal = Number(manualTotal);
    if (!manualName.trim() || !Number.isFinite(numericTotal) || numericTotal <= 0) return;
    onCreateManualOrder?.(manualName.trim(), manualZone, Math.round(numericTotal));
    setManualName('');
    setManualTotal('45000');
    setManualOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-black tracking-tight">Pedidos & KDS</h1>
          <p className="text-xs text-zinc-500 dark:text-[#a0a0a7] mt-0.5">
            Flujo rápido: nuevo → aceptado → en picking → listo rider → en camino → entregado.
          </p>
        </div>
        {onCreateManualOrder && (
          <button
            type="button"
            onClick={() => setManualOpen(true)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 px-3.5 text-xs font-bold text-white cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Pedido manual</span>
          </button>
        )}
      </div>

      {/* Stage Filter */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setStageFilter('todos')}
          className={`min-h-[36px] rounded-xl border px-3 text-xs font-bold cursor-pointer ${
            stageFilter === 'todos'
              ? 'border-teal-500 bg-teal-500/15 text-teal-700 dark:text-[#30e9d4]'
              : 'border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] text-zinc-600 dark:text-zinc-300'
          }`}
        >
          Todos ({orders.length})
        </button>
        {KDS_ORDER.map((stage) => {
          const count = orders.filter((o) => getStage(o) === stage).length;
          return (
            <button
              key={stage}
              type="button"
              onClick={() => setStageFilter(stage)}
              className={`min-h-[36px] rounded-xl border px-3 text-xs font-bold cursor-pointer ${
                stageFilter === stage
                  ? 'border-teal-500 bg-teal-500/15 text-teal-700 dark:text-[#30e9d4]'
                  : 'border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {KDS_STAGE_META[stage].label} ({count})
            </button>
          );
        })}
      </div>

      {/* Order Cards */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {sortedOrders.length === 0 ? (
          <div className="xl:col-span-2 rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-8 text-center text-xs text-zinc-500">
            No hay pedidos en esta etapa.
          </div>
        ) : (
          sortedOrders.map((order) => {
            const stage = getStage(order);
            const stageIdx = KDS_ORDER.indexOf(stage);
            const nextStage = stageIdx < KDS_ORDER.length - 1 ? KDS_ORDER[stageIdx + 1] : null;
            const sla = calculateQCommerceSla(order.createdAt, 30);
            const isSelected = selectedItemId === order.id;

            return (
              <article
                key={order.id}
                className={`rounded-2xl border bg-white dark:bg-[#12151C] p-4 sm:p-5 space-y-4 transition-colors ${
                  isSelected
                    ? 'border-teal-500 ring-1 ring-teal-500/40'
                    : 'border-zinc-200 dark:border-white/10'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black font-mono">{order.id}</span>
                      <span
                        className={`rounded-lg border px-2 py-0.5 text-[11px] font-bold ${KDS_STAGE_META[stage].badge}`}
                      >
                        {KDS_STAGE_META[stage].label}
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-semibold">{order.customerName}</div>
                    <div className="text-[11px] text-zinc-500 dark:text-[#a0a0a7]">
                      {order.zoneName} · {order.address} · {formatClockTime(order.createdAt)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-base font-black tabular-nums">
                      {formatCOP(order.total)}
                    </div>
                    {order.status !== 'entregado' ? (
                      <div
                        className={`mt-1 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                          sla.health === 'critical'
                            ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                            : sla.health === 'warning'
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        <Timer className="h-3 w-3" />
                        <span>{sla.label}</span>
                      </div>
                    ) : (
                      <span className="mt-1 inline-block text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                        {ORDER_STATUS_META[order.status].label}
                      </span>
                    )}
                  </div>
                </div>

                <ul className="rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.03] p-3 space-y-1.5 text-xs">
                  {order.items.map((item, idx) => (
                    <li key={`${item.productId}-${idx}`} className="flex items-center justify-between gap-2">
                      <span className="truncate">
                        <strong className="tabular-nums">{item.quantity}×</strong> {item.name}{' '}
                        <span className="text-zinc-500">({item.presentation})</span>
                      </span>
                      <span className="tabular-nums font-semibold shrink-0">
                        {formatCOP(item.unitPrice * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* Cold-chain & Returnables checklists */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setColdChecks((prev) => ({ ...prev, [order.id]: !prev[order.id] }))
                    }
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-bold cursor-pointer ${
                      coldChecks[order.id]
                        ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                        : 'border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    <Snowflake className="h-3.5 w-3.5" />
                    <span>Cadena frío 2–4°C</span>
                  </button>
                  {order.emptyBottlesTotal > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setReturnableChecks((prev) => ({
                          ...prev,
                          [order.id]: !prev[order.id],
                        }))
                      }
                      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-bold cursor-pointer ${
                        returnableChecks[order.id]
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      <Recycle className="h-3.5 w-3.5" />
                      <span>Envases: {order.emptyBottlesTotal} u</span>
                    </button>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-zinc-200/70 dark:border-white/5">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setTicketOrder(order)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-white/10 px-2.5 text-[11px] font-semibold hover:bg-zinc-100 dark:hover:bg-white/10 cursor-pointer"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>Ticket POS</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onInspectOrderInClient(order.id)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-white/10 px-2.5 text-[11px] font-semibold hover:bg-zinc-100 dark:hover:bg-white/10 cursor-pointer"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Ver cliente</span>
                    </button>
                  </div>
                  {nextStage ? (
                    <button
                      type="button"
                      onClick={() => advanceStage(order, nextStage)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 px-3.5 text-xs font-bold text-zinc-950 cursor-pointer"
                    >
                      <ClipboardCheck className="h-4 w-4" />
                      <span>Pasar a {KDS_STAGE_META[nextStage].label}</span>
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Finalizado</span>
                    </span>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Thermal POS Ticket Preview Modal */}
      {ticketOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setTicketOrder(null)}
        >
          <div
            className="w-full max-w-xs rounded-2xl border border-zinc-200 dark:border-white/15 bg-white text-zinc-900 p-5 shadow-2xl font-mono text-xs space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-dashed border-zinc-300 pb-2">
              <div>
                <div className="text-sm font-black">{BRAND_NAME} POS</div>
                <div className="text-[10px] text-zinc-500">{ticketOrder.pointOfSale}</div>
              </div>
              <button
                type="button"
                aria-label="Cerrar ticket"
                onClick={() => setTicketOrder(null)}
                className="p-1 text-zinc-500 hover:text-zinc-900 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-0.5 text-[11px]">
              <div>PEDIDO: {ticketOrder.id}</div>
              <div>CLIENTE: {ticketOrder.customerName}</div>
              <div>DIR: {ticketOrder.address}</div>
              <div>ZONA: {ticketOrder.zoneName}</div>
            </div>
            <div className="border-y border-dashed border-zinc-300 py-2 space-y-1">
              {ticketOrder.items.map((item, idx) => (
                <div key={idx} className="flex justify-between gap-2">
                  <span>
                    {item.quantity}x {item.name}
                  </span>
                  <span className="tabular-nums">{formatCOP(item.unitPrice * item.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="space-y-0.5 text-[11px]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatCOP(ticketOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Domicilio</span>
                <span className="tabular-nums">{formatCOP(ticketOrder.deliveryFee)}</span>
              </div>
              {ticketOrder.emptyBottlesTotal > 0 && (
                <div className="flex justify-between font-bold">
                  <span>Envases a recoger</span>
                  <span>{ticketOrder.emptyBottlesTotal} u</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-black pt-1 border-t border-zinc-200">
                <span>TOTAL</span>
                <span className="tabular-nums">{formatCOP(ticketOrder.total)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full min-h-[40px] rounded-xl bg-zinc-900 text-white font-sans font-bold text-xs cursor-pointer"
            >
              Imprimir tirilla 58/80mm
            </button>
          </div>
        </div>
      )}

      {/* Manual Quick Order Modal */}
      {manualOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setManualOpen(false)}
        >
          <form
            onSubmit={handleManualSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#12151C] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">Nuevo pedido manual (WhatsApp / Call)</h2>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setManualOpen(false)}
                className="p-1 text-zinc-400 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-zinc-500">Nombre cliente</span>
              <input
                required
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#0f0f10] px-3 text-xs"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-zinc-500">Zona Barranquilla</span>
              <select
                value={manualZone}
                onChange={(e) => setManualZone(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#0f0f10] px-3 text-xs"
              >
                <option value="Alto Prado">Alto Prado</option>
                <option value="Buenavista">Buenavista</option>
                <option value="Riomar">Riomar</option>
                <option value="Villa Santos">Villa Santos</option>
              </select>
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-zinc-500">Monto total (COP)</span>
              <input
                type="number"
                min={1000}
                step={500}
                required
                value={manualTotal}
                onChange={(e) => setManualTotal(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#0f0f10] px-3 text-xs tabular-nums"
              />
            </label>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-orange-500 hover:bg-orange-400 text-xs font-bold text-white cursor-pointer"
            >
              Registrar en cola KDS
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
