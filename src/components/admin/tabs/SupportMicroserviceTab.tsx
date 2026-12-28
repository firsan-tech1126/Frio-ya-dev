import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Headphones, MessageCircle, Plus, X } from 'lucide-react';
import { STORAGE_KEYS } from '../../../config/tenant';
import type { Order } from '../../../types/store';
import { formatRelativeTime } from '../../../utils/format';
import { calculateQCommerceSla } from '../../../utils/qcommerceMath';

type TicketType =
  | 'demora_sla'
  | 'faltante'
  | 'temperatura'
  | 'envase_retornable'
  | 'direccion';

export interface SupportTicket {
  id: string;
  orderId: string;
  type: TicketType;
  summary: string;
  status: 'abierto' | 'resuelto';
  createdAt: string;
}

const TYPE_LABEL: Record<TicketType, string> = {
  demora_sla: 'Demora SLA (>30m)',
  faltante: 'Producto faltante',
  temperatura: 'Temperatura no fría',
  envase_retornable: 'Disputa envase retornable',
  direccion: 'Error de dirección',
};

function loadTickets(): SupportTicket[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.supportTickets);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SupportTicket[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface SupportMicroserviceTabProps {
  orders: Order[];
}

export const SupportMicroserviceTab: React.FC<SupportMicroserviceTabProps> = ({ orders }) => {
  const [tickets, setTickets] = useState<SupportTicket[]>(() => loadTickets());
  const [modalOpen, setModalOpen] = useState(false);
  const [orderId, setOrderId] = useState(orders[0]?.id ?? '');
  const [type, setType] = useState<TicketType>('demora_sla');
  const [summary, setSummary] = useState('');

  const persist = (next: SupportTicket[]) => {
    setTickets(next);
    try {
      window.localStorage.setItem(STORAGE_KEYS.supportTickets, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  };

  const delayedOrders = useMemo(
    () =>
      orders.filter((o) => {
        if (o.status === 'entregado') return false;
        const sla = calculateQCommerceSla(o.createdAt, 30);
        return sla.health === 'warning' || sla.health === 'critical';
      }),
    [orders]
  );

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim()) return;
    const next: SupportTicket = {
      id: `CX-${Math.floor(1000 + Math.random() * 9000)}`,
      orderId: orderId || 'N/A',
      type,
      summary: summary.trim(),
      status: 'abierto',
      createdAt: new Date().toISOString(),
    };
    persist([next, ...tickets]);
    setSummary('');
    setModalOpen(false);
  };

  const toggleStatus = (id: string) => {
    persist(
      tickets.map((t) =>
        t.id === id ? { ...t, status: t.status === 'abierto' ? 'resuelto' : 'abierto' } : t
      )
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-black tracking-tight">Soporte CX & Alertas SLA</h1>
          <p className="text-xs text-zinc-500 dark:text-[#a0a0a7] mt-0.5">
            Incidencias ligadas a pedido, demoras, temperatura y escalamiento WhatsApp.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 px-3.5 text-xs font-bold text-white cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Nuevo ticket CX</span>
        </button>
      </div>

      {/* SLA Delay Alerts */}
      {delayedOrders.length > 0 && (
        <section className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-amber-800 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4" />
            <span>{delayedOrders.length} pedidos en alerta SLA</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {delayedOrders.map((order) => (
              <span
                key={order.id}
                className="rounded-lg bg-white/80 dark:bg-black/30 px-2.5 py-1 text-[11px] font-bold"
              >
                {order.id} · {order.customerName} ({order.zoneName})
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Tickets List */}
      <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] divide-y divide-zinc-200/70 dark:divide-white/5">
        {tickets.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-500">
            <Headphones className="h-6 w-6 mx-auto mb-2 text-zinc-400" />
            Sin incidencias registradas en este turno.
          </div>
        ) : (
          tickets.map((ticket) => {
            const waText = encodeURIComponent(
              `Hola soporte FrioYa, seguimiento del ticket ${ticket.id} (Pedido ${ticket.orderId}): ${ticket.summary}`
            );
            return (
              <div
                key={ticket.id}
                className="p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-black font-mono">{ticket.id}</span>
                    <span className="rounded-md bg-zinc-100 dark:bg-white/10 px-2 py-0.5 text-[10px] font-bold">
                      Pedido {ticket.orderId}
                    </span>
                    <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                      {TYPE_LABEL[ticket.type]}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-700 dark:text-zinc-200">{ticket.summary}</p>
                  <div className="text-[11px] text-zinc-500">
                    {formatRelativeTime(ticket.createdAt)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`https://wa.me/573000000000?text=${waText}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-2.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => toggleStatus(ticket.id)}
                    className={`inline-flex min-h-[36px] items-center gap-1 rounded-xl px-2.5 text-[11px] font-bold cursor-pointer ${
                      ticket.status === 'resuelto'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-zinc-200 dark:bg-white/10 text-zinc-800 dark:text-zinc-100'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{ticket.status === 'resuelto' ? 'Resuelto' : 'Marcar resuelto'}</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleCreateTicket}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#12151C] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">Abrir ticket CX</h2>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setModalOpen(false)}
                className="p-1 text-zinc-400 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold">Pedido relacionado</span>
              <select
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#0f0f10] px-3 text-xs"
              >
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.id} · {o.customerName}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold">Tipo de incidencia</span>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as TicketType)}
                className="w-full min-h-[40px] rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#0f0f10] px-3 text-xs"
              >
                {(Object.keys(TYPE_LABEL) as TicketType[]).map((key) => (
                  <option key={key} value={key}>
                    {TYPE_LABEL[key]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold">Descripción</span>
              <textarea
                required
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#0f0f10] p-3 text-xs"
              />
            </label>
            <button
              type="submit"
              className="w-full min-h-[42px] rounded-xl bg-orange-500 hover:bg-orange-400 text-xs font-bold text-white cursor-pointer"
            >
              Guardar ticket
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
