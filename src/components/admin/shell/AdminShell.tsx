import React, { useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { BRAND_NAME, DEFAULT_TENANT_ID } from '../../../config/tenant';
import { BUILD_VERSION_INFO } from '../../../generated/versionInfo';
import type { CrmCustomerRecord } from '../../../microkernel/crmPlugin';
import type { Order, Product } from '../../../types/store';
import { ROLE_META, type AdminRole } from '../../../utils/rbac';
import { getChannelShortTag } from '../../../utils/versioning';
import { AdminBottomNav } from './AdminBottomNav';
import {
  CONTEXT_LIST_TABS,
  getVisibleNavAreas,
  type AdminNavItem,
} from './adminNavConfig';
import { useAdminShell } from './AdminShellContext';
import { ContextListPanel } from './ContextListPanel';

export type SyncStatus = 'firestore_admin' | 'local' | 'degraded';

interface AdminShellProps {
  role: AdminRole;
  userEmail?: string | null;
  syncStatus: SyncStatus;
  orders: Order[];
  products: Product[];
  customers: CrmCustomerRecord[];
  onOpenPanel: (section: 'proyectos' | 'permisos' | 'versiones' | 'servidor') => void;
  onBackToStore: () => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

export const AdminShell: React.FC<AdminShellProps> = ({
  role,
  userEmail,
  syncStatus,
  orders,
  products,
  customers,
  onOpenPanel,
  onBackToStore,
  onSignOut,
  children,
}) => {
  const {
    activeTab,
    setActiveTab,
    sidebarCollapsed,
    toggleSidebar,
    moreSheetOpen,
    setMoreSheetOpen,
    theme,
    toggleTheme,
  } = useAdminShell();
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const areas = getVisibleNavAreas(role);
  const showContextList = CONTEXT_LIST_TABS.includes(activeTab);
  const pendingOrdersCount = orders.filter((o) => o.status !== 'entregado').length;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (moreSheetOpen && !dialog.open) {
      dialog.showModal();
    } else if (!moreSheetOpen && dialog.open) {
      dialog.close();
    }
  }, [moreSheetOpen]);

  const handleNavClick = (item: AdminNavItem) => {
    if (item.externalPanelHash) {
      setMoreSheetOpen(false);
      onOpenPanel(item.externalPanelHash);
      return;
    }
    setActiveTab(item.id);
  };

  const syncMeta =
    syncStatus === 'firestore_admin'
      ? { label: 'Firestore Sync', dot: 'bg-emerald-500' }
      : syncStatus === 'degraded'
      ? { label: 'API degradada', dot: 'bg-rose-500' }
      : { label: 'Respaldo local', dot: 'bg-amber-500' };

  const desktopCols = showContextList
    ? sidebarCollapsed
      ? 'lg:grid-cols-[68px_300px_minmax(0,1fr)]'
      : 'lg:grid-cols-[240px_300px_minmax(0,1fr)]'
    : sidebarCollapsed
    ? 'lg:grid-cols-[68px_minmax(0,1fr)]'
    : 'lg:grid-cols-[240px_minmax(0,1fr)]';

  return (
    <div className={`min-h-screen bg-zinc-50 text-zinc-900 dark:bg-[#0b0c10] dark:text-[#f4f4f5] grid grid-cols-1 ${desktopCols}`}>
      {/* Desktop Collapsible Sidebar */}
      <aside className="hidden lg:flex flex-col border-r border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0f0f10] sticky top-0 h-screen">
        <div className="flex h-15 items-center justify-between border-b border-zinc-200 dark:border-white/10 px-3">
          {!sidebarCollapsed && (
            <div className="min-w-0">
              <div className="text-sm font-extrabold tracking-tight">
                {BRAND_NAME} <span className="text-teal-500 dark:text-[#30e9d4]">Ops</span>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-500 dark:text-[#a0a0a7] truncate">
                <span className="truncate">{DEFAULT_TENANT_ID}</span>
                <span className="text-zinc-400">·</span>
                <span className="shrink-0">v{BUILD_VERSION_INFO.version}</span>
                <span className="rounded bg-amber-500/15 px-1 py-0.2 text-[9px] font-bold text-amber-700 dark:text-amber-300 shrink-0">
                  {getChannelShortTag(BUILD_VERSION_INFO.channel)}
                </span>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? 'Expandir barra lateral' : 'Colapsar barra lateral'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-white/10 text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
          >
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-5">
          {areas.map((area) => (
            <div key={area.id}>
              {!sidebarCollapsed && (
                <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                  {area.label}
                </div>
              )}
              <div className="space-y-0.5">
                {area.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item)}
                      title={sidebarCollapsed ? item.label : undefined}
                      className={`flex w-full min-h-[40px] items-center gap-2.5 rounded-xl px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-orange-500/12 text-orange-600 dark:bg-[#14b8a6]/15 dark:text-[#30e9d4]'
                          : 'text-zinc-600 dark:text-[#a0a0a7] hover:bg-zinc-100 dark:hover:bg-white/[0.05] hover:text-zinc-900 dark:hover:text-white'
                      } ${sidebarCollapsed ? 'justify-center' : ''}`}
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${active ? '' : item.accentClass}`} aria-hidden="true" />
                      {!sidebarCollapsed && (
                        <span className="truncate flex-1 text-left">{item.label}</span>
                      )}
                      {!sidebarCollapsed && item.id === 'orders' && pendingOrdersCount > 0 && (
                        <span className="rounded-md bg-orange-500 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                          {pendingOrdersCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-zinc-200 dark:border-white/10 p-2.5 space-y-2">
          <div className={`flex items-center gap-2 px-2 text-[11px] font-medium text-zinc-500 dark:text-[#a0a0a7] ${sidebarCollapsed ? 'justify-center' : ''}`}>
            <span className={`h-2 w-2 rounded-full shrink-0 ${syncMeta.dot}`} />
            {!sidebarCollapsed && <span className="truncate">{syncMeta.label}</span>}
          </div>
          <div className={`flex items-center gap-1.5 ${sidebarCollapsed ? 'flex-col' : ''}`}>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Cambiar tema claro u oscuro"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-[#a0a0a7] hover:text-zinc-900 dark:hover:text-white cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onBackToStore}
              title="Volver a la tienda"
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-zinc-200 dark:border-white/10 px-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {!sidebarCollapsed && <span>Tienda</span>}
            </button>
            <button
              type="button"
              onClick={onSignOut}
              title={userEmail ?? 'Cerrar sesión'}
              aria-label="Cerrar sesión"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-[#a0a0a7] hover:text-rose-500 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Optional Desktop Master List Panel */}
      {showContextList && (
        <div className="hidden lg:block sticky top-0 h-screen">
          <ContextListPanel
            tab={activeTab}
            orders={orders}
            products={products}
            customers={customers}
          />
        </div>
      )}

      {/* Main Workspace */}
      <div className="min-w-0 flex flex-col pb-20 lg:pb-8">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-zinc-200 dark:border-white/10 bg-white/90 dark:bg-[#0f0f10]/90 backdrop-blur-xl px-4 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="lg:hidden text-sm font-extrabold">
              {BRAND_NAME} <span className="text-teal-500 dark:text-[#30e9d4]">Ops</span>
            </span>
            <span className="rounded-full border border-zinc-200 dark:border-white/15 bg-zinc-100 dark:bg-white/5 px-2.5 py-0.5 text-[11px] font-bold text-zinc-700 dark:text-zinc-200 truncate">
              {ROLE_META[role].shortLabel}
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-[#a0a0a7]">
              <span className={`h-1.5 w-1.5 rounded-full ${syncMeta.dot}`} />
              {syncMeta.label}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-zinc-600 dark:text-zinc-300 shrink-0">
              <span>v{BUILD_VERSION_INFO.version}</span>
              <span className="font-bold text-teal-600 dark:text-[#30e9d4]">
                {getChannelShortTag(BUILD_VERSION_INFO.channel)}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {userEmail && (
              <span className="hidden md:inline text-xs text-zinc-500 dark:text-[#a0a0a7] truncate max-w-[200px]">
                {userEmail}
              </span>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Cambiar tema"
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onBackToStore}
              className="lg:hidden inline-flex h-9 items-center gap-1 rounded-lg border border-zinc-200 dark:border-white/10 px-2.5 text-xs font-semibold text-zinc-700 dark:text-zinc-200 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Tienda</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 min-w-0">{children}</main>
      </div>

      {/* Mobile Bottom Nav */}
      <AdminBottomNav role={role} pendingOrdersCount={pendingOrdersCount} />

      {/* Mobile Native <dialog> Drawer for Secondary Navigation */}
      <dialog
        ref={dialogRef}
        onCancel={() => setMoreSheetOpen(false)}
        className="fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none rounded-t-3xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#12151C] p-5 text-zinc-900 dark:text-white backdrop:bg-black/60 lg:hidden"
      >
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-white/10 pb-3 mb-4">
          <span className="text-sm font-extrabold">Más módulos · {BRAND_NAME}</span>
          <button
            type="button"
            onClick={() => setMoreSheetOpen(false)}
            aria-label="Cerrar menú"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-4 max-h-[60vh] overflow-y-auto pb-safe">
          {areas.map((area) => (
            <div key={area.id}>
              <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                {area.label}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {area.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item)}
                      className="flex min-h-[44px] items-center gap-2 rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.04] px-3 text-xs font-semibold cursor-pointer"
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${item.accentClass}`} />
                      <span className="truncate">{item.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              setMoreSheetOpen(false);
              onSignOut();
            }}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs font-bold text-rose-600 dark:text-rose-400 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </dialog>
    </div>
  );
};
