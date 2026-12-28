import React, { useMemo, useState } from 'react';
import { MapPin, Recycle, Ticket, Users } from 'lucide-react';
import type { CrmCustomerRecord, CustomerSegment } from '../../../microkernel/crmPlugin';
import { formatCOP, formatRelativeTime } from '../../../utils/format';
import { useAdminShell } from '../shell/AdminShellContext';

interface CrmPluginTabProps {
  customers: CrmCustomerRecord[];
}

const SEGMENT_STYLE: Record<CustomerSegment, string> = {
  VIP: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  Frecuente: 'bg-teal-500/15 text-teal-700 dark:text-[#30e9d4] border-teal-500/30',
  Nuevo: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  'Riesgo Churn': 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
};

export const CrmPluginTab: React.FC<CrmPluginTabProps> = ({ customers }) => {
  const { selectedItemId } = useAdminShell();
  const [segmentFilter, setSegmentFilter] = useState<CustomerSegment | 'todos'>('todos');

  const counts = useMemo(() => {
    const map: Record<CustomerSegment, number> = {
      VIP: 0,
      Frecuente: 0,
      Nuevo: 0,
      'Riesgo Churn': 0,
    };
    customers.forEach((c) => {
      map[c.segment] += 1;
    });
    return map;
  }, [customers]);

  const visible = useMemo(() => {
    const filtered =
      segmentFilter === 'todos'
        ? customers
        : customers.filter((c) => c.segment === segmentFilter);
    if (!selectedItemId) return filtered;
    return [...filtered].sort((a, b) =>
      a.id === selectedItemId ? -1 : b.id === selectedItemId ? 1 : 0
    );
  }, [customers, segmentFilter, selectedItemId]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-black tracking-tight">CRM Clientes (Microkernel)</h1>
        <p className="text-xs text-zinc-500 dark:text-[#a0a0a7] mt-0.5">
          Segmentación automática, place_id de entrega, envases pendientes y saldo de cupones.
        </p>
      </div>

      {/* Segment Filter */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSegmentFilter('todos')}
          className={`min-h-[38px] rounded-xl border px-3 text-xs font-bold cursor-pointer ${
            segmentFilter === 'todos'
              ? 'border-teal-500 bg-teal-500/15 text-teal-700 dark:text-[#30e9d4]'
              : 'border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C]'
          }`}
        >
          Todos ({customers.length})
        </button>
        {(Object.keys(counts) as CustomerSegment[]).map((seg) => (
          <button
            key={seg}
            type="button"
            onClick={() => setSegmentFilter(seg)}
            className={`min-h-[38px] rounded-xl border px-3 text-xs font-bold cursor-pointer ${
              segmentFilter === seg
                ? 'border-teal-500 bg-teal-500/15 text-teal-700 dark:text-[#30e9d4]'
                : 'border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C]'
            }`}
          >
            {seg} ({counts[seg]})
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-8 text-center text-xs text-zinc-500">
          <Users className="h-6 w-6 mx-auto mb-2 text-zinc-400" />
          No hay clientes en este segmento todavía.
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {visible.map((customer) => {
            const isSelected = selectedItemId === customer.id;
            return (
              <article
                key={customer.id}
                className={`rounded-2xl border bg-white dark:bg-[#12151C] p-4 sm:p-5 space-y-3 ${
                  isSelected
                    ? 'border-teal-500 ring-1 ring-teal-500/40'
                    : 'border-zinc-200 dark:border-white/10'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-extrabold">{customer.name}</h2>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${SEGMENT_STYLE[customer.segment]}`}
                      >
                        {customer.segment}
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-[#a0a0a7] mt-0.5">
                      {customer.phone} · Último pedido {formatRelativeTime(customer.lastOrderAt)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-black tabular-nums">
                      {formatCOP(customer.totalSpentCOP)}
                    </div>
                    <div className="text-[10px] text-zinc-500 tabular-nums">
                      Ticket prom. {formatCOP(customer.avgTicketCOP)}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-1.5 text-[11px] text-zinc-600 dark:text-zinc-300">
                  <MapPin className="h-3.5 w-3.5 text-orange-500 shrink-0 mt-0.5" />
                  <div>
                    {customer.zoneName} · {customer.address}
                    <div className="font-mono text-[10px] text-zinc-400">
                      place_id: {customer.placeId}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-zinc-200/70 dark:border-white/5 text-[11px]">
                  <div>
                    <div className="text-zinc-500">Pedidos</div>
                    <div className="font-bold tabular-nums">{customer.ordersCount}</div>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-zinc-500 inline-flex items-center gap-1">
                      <Recycle className="h-3 w-3 text-emerald-500" /> Envases
                    </span>
                    <span className="font-bold tabular-nums">
                      {customer.pendingReturnables} u
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-zinc-500 inline-flex items-center gap-1">
                      <Ticket className="h-3 w-3 text-amber-500" /> Cupón
                    </span>
                    <span className="font-bold tabular-nums">
                      {formatCOP(customer.couponBalanceCOP)}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
