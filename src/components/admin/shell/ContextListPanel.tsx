import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { ORDER_STATUS_META } from '../../../data/catalog';
import type { Order, Product } from '../../../types/store';
import type { CrmCustomerRecord } from '../../../microkernel/crmPlugin';
import { formatCOP } from '../../../utils/format';
import { calculateQCommerceSla } from '../../../utils/qcommerceMath';
import type { AdminTabId } from '../../../utils/rbac';
import { useAdminShell } from './AdminShellContext';

interface ContextListPanelProps {
  tab: AdminTabId;
  orders: Order[];
  products: Product[];
  customers: CrmCustomerRecord[];
}

export const ContextListPanel: React.FC<ContextListPanelProps> = ({
  tab,
  orders,
  products,
  customers,
}) => {
  const { selectedItemId, setSelectedItemId, setMobilePane } = useAdminShell();
  const [search, setSearch] = useState('');

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (tab === 'orders' || tab === 'dispatch') {
      return orders
        .filter((o) =>
          !q ||
          o.id.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.zoneName.toLowerCase().includes(q)
        )
        .map((o) => {
          const sla = calculateQCommerceSla(o.createdAt, 30);
          return {
            id: o.id,
            title: `${o.id} · ${o.customerName}`,
            subtitle: `${o.zoneName} · ${ORDER_STATUS_META[o.status].label}`,
            right: formatCOP(o.total),
            badge: o.status !== 'entregado' ? `${sla.remainingMinutes}m` : 'OK',
            tone:
              o.status === 'entregado'
                ? 'emerald'
                : sla.health === 'critical'
                ? 'rose'
                : sla.health === 'warning'
                ? 'amber'
                : 'teal',
          };
        });
    }
    if (tab === 'inventory') {
      return products
        .filter((p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
        )
        .map((p) => ({
          id: p.id,
          title: p.name,
          subtitle: `${p.sku} · ${p.presentation}`,
          right: formatCOP(p.price),
          badge: p.inStock ? 'Stock' : 'Agotado',
          tone: p.inStock ? 'emerald' : 'rose',
        }));
    }
    if (tab === 'crm') {
      return customers
        .filter((c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.zoneName.toLowerCase().includes(q) ||
          c.segment.toLowerCase().includes(q)
        )
        .map((c) => ({
          id: c.id,
          title: c.name,
          subtitle: `${c.zoneName} · ${c.ordersCount} pedidos`,
          right: formatCOP(c.totalSpentCOP),
          badge: c.segment,
          tone: c.segment === 'VIP' ? 'amber' : c.segment === 'Riesgo Churn' ? 'rose' : 'teal',
        }));
    }
    return [];
  }, [tab, orders, products, customers, search]);

  return (
    <aside className="flex h-full min-h-0 flex-col border-r border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-[#121318]/90">
      <div className="p-3 border-b border-zinc-200 dark:border-white/10">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar lista..."
            className="w-full min-h-[38px] rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0f0f10] pl-9 pr-3 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:border-teal-500 focus:outline-none"
          />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto divide-y divide-zinc-200/70 dark:divide-white/5">
        {items.length === 0 ? (
          <p className="p-4 text-xs text-zinc-500 text-center">Sin coincidencias.</p>
        ) : (
          items.map((item) => {
            const selected = selectedItemId === item.id;
            const toneClass =
              item.tone === 'rose'
                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                : item.tone === 'amber'
                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                : item.tone === 'emerald'
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-teal-500/15 text-teal-700 dark:text-teal-300';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedItemId(item.id);
                  setMobilePane('detail');
                }}
                className={`w-full p-3 text-left transition-colors cursor-pointer ${
                  selected
                    ? 'bg-teal-500/10 dark:bg-teal-500/15'
                    : 'hover:bg-zinc-100 dark:hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    {item.title}
                  </span>
                  <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums shrink-0 ${toneClass}`}>
                    {item.badge}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-[#a0a0a7]">
                  <span className="truncate">{item.subtitle}</span>
                  <span className="font-semibold tabular-nums text-zinc-700 dark:text-zinc-300 shrink-0">
                    {item.right}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
};
