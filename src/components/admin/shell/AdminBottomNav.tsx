import React from 'react';
import { LayoutGrid } from 'lucide-react';
import type { AdminRole, AdminTabId } from '../../../utils/rbac';
import { ADMIN_NAV_AREAS, BOTTOM_NAV_IDS, canViewNavItem } from './adminNavConfig';
import { useAdminShell } from './AdminShellContext';

interface AdminBottomNavProps {
  role: AdminRole;
  pendingOrdersCount: number;
}

export const AdminBottomNav: React.FC<AdminBottomNavProps> = ({
  role,
  pendingOrdersCount,
}) => {
  const { activeTab, setActiveTab, setMoreSheetOpen } = useAdminShell();

  const allItems = ADMIN_NAV_AREAS.flatMap((a) => a.items);
  const bottomItems = BOTTOM_NAV_IDS.map((id) =>
    allItems.find((item) => item.id === id)
  ).filter((item): item is NonNullable<typeof item> => Boolean(item && canViewNavItem(role, item)));

  const handleSelect = (id: AdminTabId) => {
    setActiveTab(id);
  };

  return (
    <nav
      aria-label="Navegación rápida de operaciones"
      className="fixed bottom-0 inset-x-0 z-40 flex items-center justify-around border-t border-zinc-200 dark:border-white/10 bg-white/95 dark:bg-[#0f0f10]/95 backdrop-blur-xl px-1 pb-safe pt-1 lg:hidden"
    >
      {bottomItems.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelect(item.id)}
            className={`relative flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold transition-colors cursor-pointer ${
              active
                ? 'text-orange-600 dark:text-[#30e9d4]'
                : 'text-zinc-500 dark:text-[#a0a0a7]'
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            <span className="truncate">{item.shortLabel}</span>
            {item.id === 'orders' && pendingOrdersCount > 0 && (
              <span className="absolute top-1.5 right-3 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-bold text-white tabular-nums">
                {pendingOrdersCount}
              </span>
            )}
          </button>
        );
      })}
      <button
        type="button"
        onClick={() => setMoreSheetOpen(true)}
        className="flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold text-zinc-500 dark:text-[#a0a0a7] cursor-pointer"
      >
        <LayoutGrid className="h-5 w-5" aria-hidden="true" />
        <span>Más</span>
      </button>
    </nav>
  );
};
