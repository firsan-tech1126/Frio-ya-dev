import React, { useMemo, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { STORAGE_KEYS } from '../../config/tenant';
import { useFirebase } from '../../contexts/FirebaseContext';
import { crmPlugin } from '../../microkernel/crmPlugin';
import type { Order, OrderStatus, Product } from '../../types/store';
import { AdminRouteGuard } from './AdminRouteGuard';
import { canAccessTab } from './shell/adminNavConfig';
import { AdminShell, type SyncStatus } from './shell/AdminShell';
import { AdminShellProvider, useAdminShell } from './shell/AdminShellContext';
import { AdminHomeHub } from './tabs/AdminHomeHub';
import { AnalyticsTab } from './tabs/AnalyticsTab';
import { CrmPluginTab } from './tabs/CrmPluginTab';
import { DispatchTab } from './tabs/DispatchTab';
import { InventoryTab } from './tabs/InventoryTab';
import { KardexTab, type KardexEntry } from './tabs/KardexTab';
import { OrdersTab } from './tabs/OrdersTab';
import { SupportMicroserviceTab } from './tabs/SupportMicroserviceTab';
import { VisualContentTab } from './tabs/VisualContentTab';

interface AdminDashboardProps {
  orders: Order[];
  products: Product[];
  avgDeliveryMinutes: number;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onToggleProductStock: (productId: string) => void;
  onUpdateProductPrice: (productId: string, price: number) => void;
  onInspectOrderInClient: (orderId: string) => void;
  onSeedCatalog?: () => void;
  onCreateManualOrder?: (customerName: string, zoneName: string, amount: number) => void;
  onOpenPanel: (section: 'proyectos' | 'permisos' | 'versiones' | 'servidor') => void;
  onBackToStore: () => void;
}

function loadKardex(): KardexEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.kardex);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as KardexEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const AdminDashboardInner: React.FC<AdminDashboardProps> = ({
  orders,
  products,
  avgDeliveryMinutes,
  onUpdateOrderStatus,
  onToggleProductStock,
  onUpdateProductPrice,
  onInspectOrderInClient,
  onSeedCatalog,
  onCreateManualOrder,
  onOpenPanel,
  onBackToStore,
}) => {
  const { user, role, isAdmin, signOutUser } = useFirebase();
  const { activeTab, setActiveTab } = useAdminShell();
  const effectiveRole = role ?? 'soporte';

  const [kardexEntries, setKardexEntries] = useState<KardexEntry[]>(() => {
    const saved = loadKardex();
    if (saved.length > 0) return saved;
    return products.slice(0, 4).map((p, idx) => ({
      id: `kx-init-${idx}`,
      ts: new Date(Date.now() - (idx + 1) * 35 * 60000).toISOString(),
      sku: p.sku,
      productName: p.name,
      delta: 24,
      reason: 'Apertura turno dark store',
      actor: 'sistema-hub',
    }));
  });

  const customers = useMemo(() => crmPlugin.execute(orders), [orders]);

  const deliveredEmptyBottles = useMemo(
    () => orders.reduce((sum, o) => sum + o.emptyBottlesTotal, 0),
    [orders]
  );
  const recoveredEmptyBottles = useMemo(
    () =>
      orders
        .filter((o) => o.status === 'entregado')
        .reduce((sum, o) => sum + o.emptyBottlesTotal, 0),
    [orders]
  );

  const handleRecordAdjustment = (product: Product, delta: number, reason: string) => {
    const entry: KardexEntry = {
      id: `kx-${Date.now()}`,
      ts: new Date().toISOString(),
      sku: product.sku,
      productName: product.name,
      delta,
      reason,
      actor: user?.email ?? effectiveRole,
    };
    const next = [entry, ...kardexEntries];
    setKardexEntries(next);
    try {
      window.localStorage.setItem(STORAGE_KEYS.kardex, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  };

  const syncStatus: SyncStatus = isAdmin ? 'firestore_admin' : 'local';

  const renderContent = () => {
    if (!canAccessTab(effectiveRole, activeTab)) {
      return (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 text-center space-y-2">
          <ShieldAlert className="h-6 w-6 text-amber-500 mx-auto" />
          <p className="text-sm font-bold">Módulo restringido para tu rol ({effectiveRole})</p>
        </div>
      );
    }

    switch (activeTab) {
      case 'home':
        return (
          <AdminHomeHub
            orders={orders}
            products={products}
            avgDeliveryMinutes={avgDeliveryMinutes}
            onNavigateTab={setActiveTab}
            onSeedCatalog={isAdmin ? onSeedCatalog : undefined}
          />
        );
      case 'orders':
        return (
          <OrdersTab
            orders={orders}
            onUpdateOrderStatus={onUpdateOrderStatus}
            onInspectOrderInClient={onInspectOrderInClient}
            onCreateManualOrder={onCreateManualOrder}
          />
        );
      case 'dispatch':
        return (
          <DispatchTab
            orders={orders}
            onUpdateOrderStatus={onUpdateOrderStatus}
          />
        );
      case 'inventory':
        return (
          <InventoryTab
            products={products}
            onToggleProductStock={onToggleProductStock}
            onUpdateProductPrice={onUpdateProductPrice}
            onRecordAdjustment={handleRecordAdjustment}
          />
        );
      case 'kardex':
        return (
          <KardexTab
            entries={kardexEntries}
            deliveredEmptyBottles={deliveredEmptyBottles}
            recoveredEmptyBottles={recoveredEmptyBottles}
          />
        );
      case 'visual_content':
        return <VisualContentTab products={products} />;
      case 'crm':
        return <CrmPluginTab customers={customers} />;
      case 'support_microservice':
        return <SupportMicroserviceTab orders={orders} />;
      case 'analytics':
        return (
          <AnalyticsTab
            orders={orders}
            products={products}
            avgDeliveryMinutes={avgDeliveryMinutes}
          />
        );
      default:
        return (
          <AdminHomeHub
            orders={orders}
            products={products}
            avgDeliveryMinutes={avgDeliveryMinutes}
            onNavigateTab={setActiveTab}
            onSeedCatalog={isAdmin ? onSeedCatalog : undefined}
          />
        );
    }
  };

  return (
    <AdminShell
      role={effectiveRole}
      userEmail={user?.email}
      syncStatus={syncStatus}
      orders={orders}
      products={products}
      customers={customers}
      onOpenPanel={onOpenPanel}
      onBackToStore={onBackToStore}
      onSignOut={() => {
        void signOutUser().then(() => onBackToStore());
      }}
    >
      {renderContent()}
    </AdminShell>
  );
};

export const AdminDashboard: React.FC<AdminDashboardProps> = (props) => {
  return (
    <AdminRouteGuard onBackToStore={props.onBackToStore}>
      <AdminShellProvider initialTab="home">
        <AdminDashboardInner {...props} />
      </AdminShellProvider>
    </AdminRouteGuard>
  );
};
