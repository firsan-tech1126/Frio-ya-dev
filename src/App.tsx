import { useEffect, useState } from 'react';
import { AdminAccessModal } from './components/AdminAccessModal';
import { AgeGateModal } from './components/AgeGateModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { CustomerView } from './components/CustomerView';
import { FrioBotWidget } from './components/FrioBotWidget';
import { Header } from './components/Header';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OrderTrackingView } from './components/OrderTrackingView';
import { SplashLoader } from './components/SplashLoader';
import { ToastBanner } from './components/ToastBanner';
import { ViewModeSwitcher } from './components/ViewModeSwitcher';
import { ZoneModal } from './components/ZoneModal';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { PanelControlHub, type PanelSectionId } from './components/panel/PanelControlHub';
import { STATIC_PREVIEW_MODE } from './config/appMode';
import { TEMP_ALLOW_HASH_ADMIN_ON_PRIMARY_DOMAIN } from './config/tenant';
import { useFirebase } from './contexts/FirebaseContext';
import { useStoreState, type CreateOrderPayload } from './hooks/useStoreState';
import type { CustomerTab, ViewMode } from './types/store';
import { BUILD_VERSION_INFO } from './generated/versionInfo';
import { formatVersionBadge } from './utils/versioning';
import {
  getAdminBaseUrl,
  getPanelSectionFromHash,
  isPreviewHostname,
  redirectIfAppSubdomain,
  resolveAppViewFromHash,
  type AppSurface,
} from './utils/domainRouting';

export default function App() {
  const { isAdmin } = useFirebase();
  const store = useStoreState();

  const [surface, setSurface] = useState<AppSurface>(() => resolveAppViewFromHash());
  const [panelSection, setPanelSection] = useState<PanelSectionId>(() =>
    getPanelSectionFromHash()
  );
  const [showSplash, setShowSplash] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('cliente');
  const [customerTab, setCustomerTab] = useState<CustomerTab>('inicio');
  const [isAgeModalOpen, setIsAgeModalOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isZoneModalOpen, setIsZoneModalOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);

  useEffect(() => {
    const syncRoute = () => {
      const redirect = redirectIfAppSubdomain(window.location.hostname, window.location.hash);
      if (redirect) {
        window.location.replace(redirect);
        return;
      }
      const nextSurface = resolveAppViewFromHash(window.location.hash, window.location.hostname);
      setSurface(nextSurface);
      if (nextSurface === 'panel') {
        setPanelSection(getPanelSectionFromHash(window.location.hash));
      }
      if (nextSurface === 'storefront') {
        document.documentElement.classList.add('dark');
      }
    };

    syncRoute();
    window.addEventListener('hashchange', syncRoute);
    return () => window.removeEventListener('hashchange', syncRoute);
  }, []);

  const openStorefront = () => {
    if (isPreviewHostname() || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      window.location.hash = '';
      setSurface('storefront');
      setViewMode('cliente');
      setCustomerTab('inicio');
      document.documentElement.classList.add('dark');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.location.hash = '';
    setSurface('storefront');
    setViewMode('cliente');
    setCustomerTab('inicio');
  };

  const openAdminSurface = () => {
    if (
      isPreviewHostname() ||
      TEMP_ALLOW_HASH_ADMIN_ON_PRIMARY_DOMAIN ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1'
    ) {
      window.location.hash = '#admin';
      setSurface('admin');
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    window.location.assign(getAdminBaseUrl());
  };

  const openPanelSurface = (section: PanelSectionId) => {
    setPanelSection(section);
    window.location.hash = `#panel/${section}`;
    setSurface('panel');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleConfirmOrder = (payload: CreateOrderPayload) => {
    if (STATIC_PREVIEW_MODE) return;
    const created = store.createOrder(payload);
    if (created) {
      setIsCheckoutOpen(false);
      setIsCartOpen(false);
      setViewMode('cliente');
      setCustomerTab('pedidos');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleInspectOrderInClient = (orderId: string) => {
    if (STATIC_PREVIEW_MODE) return;
    store.setActiveOrderId(orderId);
    openStorefront();
    setCustomerTab('pedidos');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeViewMode: ViewMode = STATIC_PREVIEW_MODE ? 'cliente' : viewMode;
  const activeCustomerTab: CustomerTab = STATIC_PREVIEW_MODE ? 'inicio' : customerTab;
  const visibleCart = STATIC_PREVIEW_MODE ? [] : store.cart;
  const visibleCartCount = STATIC_PREVIEW_MODE ? 0 : store.cartSummary.itemCount;
  const visibleCartTotal = STATIC_PREVIEW_MODE ? 0 : store.cartSummary.total;

  const handleChangeViewMode = (mode: ViewMode) => {
    if (STATIC_PREVIEW_MODE) return;
    if (mode === 'tienda') {
      if (!isAdmin) {
        setIsAdminModalOpen(true);
        return;
      }
      openAdminSurface();
      return;
    }
    setViewMode(mode);
    if (mode === 'cliente') {
      setCustomerTab('inicio');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (surface === 'panel') {
    return (
      <>
        <PanelControlHub
          initialSection={panelSection}
          onBackToAdmin={openAdminSurface}
          onBackToStore={openStorefront}
        />
        {!STATIC_PREVIEW_MODE && <OfflineIndicator />}
      </>
    );
  }

  if (surface === 'admin') {
    return (
      <>
        <ToastBanner toast={store.toast} />
        <AdminDashboard
          orders={store.orders}
          products={store.products}
          avgDeliveryMinutes={store.avgDeliveryMinutes}
          onUpdateOrderStatus={store.updateOrderStatus}
          onToggleProductStock={store.toggleProductStock}
          onUpdateProductPrice={store.updateProductPrice}
          onInspectOrderInClient={handleInspectOrderInClient}
          onSeedCatalog={isAdmin ? store.seedCatalog : undefined}
          onOpenPanel={openPanelSurface}
          onBackToStore={openStorefront}
        />
        {!STATIC_PREVIEW_MODE && <OfflineIndicator />}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f0f10] text-[#f4f4f5]">
      {showSplash && <SplashLoader onFinish={() => setShowSplash(false)} />}
      <Header
        viewMode={activeViewMode}
        onChangeViewMode={handleChangeViewMode}
        cartItemCount={visibleCartCount}
        cartTotal={visibleCartTotal}
        onOpenCart={() => {
          if (STATIC_PREVIEW_MODE) return;
          setIsCartOpen(true);
        }}
      />

      {!STATIC_PREVIEW_MODE && <ToastBanner toast={store.toast} />}

      <main>
        {activeCustomerTab === 'pedidos' ? (
          <OrderTrackingView
            orders={store.orders}
            activeOrder={store.activeOrder}
            onSelectOrder={(orderId) => store.setActiveOrderId(orderId)}
            onBackToCatalog={() => {
              setCustomerTab('inicio');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenAdminPanel={() => handleChangeViewMode('tienda')}
          />
        ) : (
          <CustomerView
            ageVerified={store.ageVerified}
            selectedZone={store.selectedZone}
            savedAddress={store.savedAddress}
            products={store.products}
            cart={visibleCart}
            cartItemCount={visibleCartCount}
            cartTotal={visibleCartTotal}
            activeOrder={store.activeOrder}
            onOpenAgeGate={() => {
              if (STATIC_PREVIEW_MODE) return;
              setIsAgeModalOpen(true);
            }}
            onOpenZoneModal={() => {
              if (STATIC_PREVIEW_MODE) return;
              setIsZoneModalOpen(true);
            }}
            onAddToCart={(productId, withReturnable) => {
              if (STATIC_PREVIEW_MODE) return;
              store.addToCart(productId, withReturnable);
            }}
            onUpdateCartQty={(productId, withReturnable, delta) => {
              if (STATIC_PREVIEW_MODE) return;
              store.updateCartQuantity(productId, withReturnable, delta);
            }}
            onOpenCart={() => {
              if (STATIC_PREVIEW_MODE) return;
              setIsCartOpen(true);
            }}
            onOpenTracking={() => {
              if (STATIC_PREVIEW_MODE) return;
              setCustomerTab('pedidos');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            viewMode={activeViewMode}
            pendingOrdersCount={store.pendingOrdersCount}
            onChangeViewMode={handleChangeViewMode}
          />
        )}
      </main>

      {activeCustomerTab === 'pedidos' && (
        <footer className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-10 border-t border-white/10 pt-6 pb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#a0a0a7]">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-extrabold text-[#f4f4f5]">
              Frío<span className="text-[#30e9d4]">YA</span>
            </span>
            <span className="text-zinc-600" aria-hidden="true">
              ·
            </span>
            <span>Barranquilla Norte y Riomar</span>
            <span className="text-zinc-600" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-[10px] text-[#30e9d4]/90">
              {formatVersionBadge(BUILD_VERSION_INFO.version, BUILD_VERSION_INFO.channel)}
            </span>
          </div>
          <ViewModeSwitcher
            viewMode={activeViewMode}
            onChangeViewMode={handleChangeViewMode}
            pendingOrdersCount={store.pendingOrdersCount}
          />
        </footer>
      )}

      {/* Modals, Drawers & FrioBot disabled in static preview mode */}
      {!STATIC_PREVIEW_MODE && (
        <>
          {isAgeModalOpen && (
            <AgeGateModal
              initialZoneId={store.selectedZone.id}
              initialAddress={store.savedAddress}
              onConfirm={(zoneId, address) => {
                store.verifyAgeAndZone(zoneId, address);
                setIsAgeModalOpen(false);
              }}
              onClose={() => setIsAgeModalOpen(false)}
            />
          )}

          {isZoneModalOpen && (
            <ZoneModal
              currentZoneId={store.selectedZone.id}
              currentAddress={store.savedAddress}
              onSave={store.setZone}
              onClose={() => setIsZoneModalOpen(false)}
            />
          )}

          <AdminAccessModal
            isOpen={isAdminModalOpen}
            onClose={() => setIsAdminModalOpen(false)}
            onAuthorized={() => {
              setIsAdminModalOpen(false);
              openAdminSurface();
            }}
          />

          <CartDrawer
            isOpen={isCartOpen}
            onClose={() => setIsCartOpen(false)}
            detailed={store.cartSummary.detailed}
            allProducts={store.products}
            subtotal={store.cartSummary.subtotal}
            returnableSavings={store.cartSummary.returnableSavings}
            emptyBottlesTotal={store.cartSummary.emptyBottlesTotal}
            deliveryFee={store.cartSummary.deliveryFee}
            total={store.cartSummary.total}
            qualifiesFreeDelivery={store.cartSummary.qualifiesFreeDelivery}
            remainingForFreeDelivery={store.cartSummary.remainingForFreeDelivery}
            selectedZone={store.selectedZone}
            onUpdateQty={store.updateCartQuantity}
            onToggleReturnable={store.toggleCartItemReturnable}
            onQuickAdd={(productId) => store.addToCart(productId, false)}
            onProceedCheckout={() => {
              setIsCartOpen(false);
              setIsCheckoutOpen(true);
            }}
          />

          <CheckoutModal
            isOpen={isCheckoutOpen}
            onClose={() => setIsCheckoutOpen(false)}
            selectedZone={store.selectedZone}
            initialAddress={store.savedAddress}
            subtotal={store.cartSummary.subtotal}
            deliveryFee={store.cartSummary.deliveryFee}
            total={store.cartSummary.total}
            returnableSavings={store.cartSummary.returnableSavings}
            emptyBottlesTotal={store.cartSummary.emptyBottlesTotal}
            itemCount={store.cartSummary.itemCount}
            onConfirmOrder={handleConfirmOrder}
          />

          {!isCartOpen &&
            !isCheckoutOpen &&
            !isAgeModalOpen &&
            !isZoneModalOpen &&
            !isAdminModalOpen && (
              <FrioBotWidget
                context={{
                  products: store.products,
                  selectedZone: store.selectedZone,
                  cartItemCount: store.cartSummary.itemCount,
                  cartSubtotal: store.cartSummary.subtotal,
                  cartDeliveryFee: store.cartSummary.deliveryFee,
                  remainingForFreeDelivery: store.cartSummary.remainingForFreeDelivery,
                  activeOrder: store.activeOrder,
                }}
                cart={store.cart}
                hasFloatingCart={activeCustomerTab === 'inicio' && store.cartSummary.itemCount > 0}
                onAddToCart={(productId, withReturnable) =>
                  store.addToCart(productId, withReturnable)
                }
              />
            )}
        </>
      )}

      {!STATIC_PREVIEW_MODE && <OfflineIndicator />}
    </div>
  );
}
