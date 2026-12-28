import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { STATIC_PREVIEW_MODE } from '../config/appMode';
import { useFirebase } from '../contexts/FirebaseContext';
import {
  BARRANQUILLA_ZONES,
  FREE_DELIVERY_THRESHOLD,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
} from '../data/catalog';
import {
  createOrderAtomicInFirestore,
  ensureAndLoadUserState,
  fetchOrdersFromFirestore,
  fetchProductsFromFirestore,
  removeCartItemInFirestore,
  saveUserPreferences,
  seedCatalogInFirestore,
  updateOrderStatusInFirestore,
  updateProductPriceInFirestore,
  updateProductStockInFirestore,
  upsertCartItemInFirestore,
} from '../services/firestoreStore';
import type {
  CartItem,
  Order,
  OrderItemSnapshot,
  OrderStatus,
  PaymentMethod,
  Product,
  ToastMessage,
  ToastTone,
} from '../types/store';

const STORAGE_KEY = 'frioya_demo_state_v1';

interface PersistedState {
  ageVerified: boolean;
  selectedZoneId: string;
  savedAddress: string;
  products: Product[];
  cart: CartItem[];
  orders: Order[];
  activeOrderId: string | null;
}

const DEFAULT_STATE: PersistedState = {
  ageVerified: false,
  selectedZoneId: BARRANQUILLA_ZONES[0].id,
  savedAddress: 'Cra. 51B # 79-110',
  products: INITIAL_PRODUCTS,
  cart: [],
  orders: INITIAL_ORDERS,
  activeOrderId: INITIAL_ORDERS[0].id,
};

function sanitizeCart(rawCart: unknown): CartItem[] {
  if (!Array.isArray(rawCart)) return [];
  const merged = new Map<string, CartItem>();
  for (const entry of rawCart) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Partial<CartItem>;
    if (typeof item.productId !== 'string' || !item.productId.trim()) continue;
    const qty = Math.floor(Number(item.quantity));
    if (!Number.isFinite(qty) || qty <= 0) continue;
    const withReturnable = Boolean(item.withReturnable);
    const key = `${item.productId}::${withReturnable ? 'ret' : 'std'}`;
    const prev = merged.get(key);
    merged.set(key, {
      productId: item.productId,
      quantity: Math.min(99, (prev?.quantity ?? 0) + qty),
      withReturnable,
    });
  }
  return Array.from(merged.values());
}

function loadState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      ageVerified: Boolean(parsed.ageVerified),
      selectedZoneId:
        parsed.selectedZoneId &&
        BARRANQUILLA_ZONES.some((z) => z.id === parsed.selectedZoneId)
          ? parsed.selectedZoneId
          : DEFAULT_STATE.selectedZoneId,
      savedAddress:
        typeof parsed.savedAddress === 'string'
          ? parsed.savedAddress
          : DEFAULT_STATE.savedAddress,
      products:
        Array.isArray(parsed.products) && parsed.products.length > 0
          ? parsed.products
          : INITIAL_PRODUCTS,
      cart: sanitizeCart(parsed.cart),
      orders: Array.isArray(parsed.orders) ? parsed.orders : INITIAL_ORDERS,
      activeOrderId:
        typeof parsed.activeOrderId === 'string' ? parsed.activeOrderId : null,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export interface CreateOrderPayload {
  customerName: string;
  phone: string;
  address: string;
  reference: string;
  paymentMethod: PaymentMethod;
  changeFor?: number;
}

export function useStoreState() {
  const { authReady, user, isAdmin } = useFirebase();
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [remoteCatalogReady, setRemoteCatalogReady] = useState(false);
  const toastTimer = useRef<number | null>(null);
  const stateRef = useRef<PersistedState>(state);
  stateRef.current = state;
  const remoteActive = !STATIC_PREVIEW_MODE && authReady && Boolean(user);
  const remoteCartSyncActive = remoteActive && remoteCatalogReady;
  const currentUid = user?.uid ?? null;

  const showToast = useCallback((text: string, tone: ToastTone = 'electric') => {
    const id = Date.now();
    setToast({ id, text, tone });
    if (toastTimer.current) {
      window.clearTimeout(toastTimer.current);
    }
    toastTimer.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) {
        window.clearTimeout(toastTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore restricted storage environments
    }
  }, [state]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue) as PersistedState;
          setState(parsed);
        } catch {
          // ignore malformed payloads
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (STATIC_PREVIEW_MODE || !authReady) return;
    let cancelled = false;

    const hydrateFromFirestore = async () => {
      try {
        const remoteProducts = await fetchProductsFromFirestore(isAdmin);
        if (!cancelled && remoteProducts.length > 0) {
          setRemoteCatalogReady(true);
          setState((prev) => ({ ...prev, products: remoteProducts }));
        }
      } catch {
        // Fallback to local catalog when catalog read fails
      }

      if (!currentUid || !user) return;

      try {
        const remoteUser = await ensureAndLoadUserState(
          currentUid,
          user.displayName || 'Cliente FrioYa',
          {
            selectedZoneId: DEFAULT_STATE.selectedZoneId,
            savedAddress: DEFAULT_STATE.savedAddress,
          }
        );
        const remoteOrders = await fetchOrdersFromFirestore(currentUid, isAdmin);
        if (!cancelled) {
          setState((prev) => ({
            ...prev,
            ageVerified: remoteUser.ageVerified,
            selectedZoneId: BARRANQUILLA_ZONES.some(
              (z) => z.id === remoteUser.selectedZoneId
            )
              ? remoteUser.selectedZoneId
              : prev.selectedZoneId,
            savedAddress: remoteUser.savedAddress || prev.savedAddress,
            cart: remoteUser.cart,
            orders: remoteOrders.length > 0 ? remoteOrders : prev.orders,
            activeOrderId:
              remoteUser.activeOrderId ?? remoteOrders[0]?.id ?? prev.activeOrderId,
          }));
        }
      } catch {
        // Keep local state if remote hydration fails
      }
    };

    void hydrateFromFirestore();
    return () => {
      cancelled = true;
    };
  }, [authReady, currentUid, isAdmin, user]);

  const selectedZone = useMemo(
    () =>
      BARRANQUILLA_ZONES.find((z) => z.id === state.selectedZoneId) ??
      BARRANQUILLA_ZONES[0],
    [state.selectedZoneId]
  );

  const verifyAgeAndZone = useCallback(
    (zoneId: string, address?: string) => {
      const zone = BARRANQUILLA_ZONES.find((z) => z.id === zoneId) ?? BARRANQUILLA_ZONES[0];
      setState((prev) => ({
        ...prev,
        ageVerified: true,
        selectedZoneId: zoneId,
        savedAddress: address !== undefined && address.trim() ? address.trim() : prev.savedAddress,
      }));
      if (remoteActive && currentUid) {
        void saveUserPreferences(currentUid, {
          ageVerified: true,
          selectedZoneId: zoneId,
          savedAddress: address !== undefined && address.trim() ? address.trim() : undefined,
        }).catch(() => {});
      }
      showToast(`Cobertura activa en ${zone.name} · ${zone.etaMin}-${zone.etaMax} min`, 'mint');
    },
    [showToast, remoteActive, currentUid]
  );

  const setZone = useCallback(
    (zoneId: string, address?: string) => {
      const zone = BARRANQUILLA_ZONES.find((z) => z.id === zoneId) ?? BARRANQUILLA_ZONES[0];
      setState((prev) => ({
        ...prev,
        selectedZoneId: zoneId,
        savedAddress: address !== undefined && address.trim() ? address.trim() : prev.savedAddress,
      }));
      if (remoteActive && currentUid) {
        void saveUserPreferences(currentUid, {
          ageVerified: state.ageVerified,
          selectedZoneId: zoneId,
          savedAddress: address !== undefined && address.trim() ? address.trim() : undefined,
        }).catch(() => {});
      }
      showToast(`Zona actualizada: ${zone.name}`, 'ice');
    },
    [showToast, remoteActive, currentUid, state.ageVerified]
  );

  const addToCart = useCallback(
    (productId: string, withReturnable = false) => {
      const snapshot = stateRef.current;
      const product = snapshot.products.find((p) => p.id === productId);
      if (!product || !product.inStock) return;
      const effectiveReturnable = product.isReturnable ? withReturnable : false;

      const existingItem = snapshot.cart.find(
        (item) =>
          item.productId === productId && item.withReturnable === effectiveReturnable
      );
      if (existingItem && existingItem.quantity >= 99) {
        showToast('Cantidad máxima alcanzada (99 unidades)', 'coral');
        return;
      }
      const nextQty = Math.min(99, (existingItem?.quantity ?? 0) + 1);

      setState((prev) => {
        const existingIndex = prev.cart.findIndex(
          (item) =>
            item.productId === productId && item.withReturnable === effectiveReturnable
        );
        if (existingIndex >= 0) {
          const nextCart = [...prev.cart];
          nextCart[existingIndex] = {
            ...nextCart[existingIndex],
            quantity: Math.min(99, nextCart[existingIndex].quantity + 1),
          };
          return { ...prev, cart: nextCart };
        }
        return {
          ...prev,
          cart: [
            ...prev.cart,
            { productId, quantity: 1, withReturnable: effectiveReturnable },
          ],
        };
      });

      if (remoteCartSyncActive && currentUid) {
        void upsertCartItemInFirestore(currentUid, {
          productId,
          quantity: nextQty,
          withReturnable: effectiveReturnable,
        }).catch(() => {});
      }

      showToast(
        effectiveReturnable
          ? `Agregado con retornable: ${product.name}`
          : `Agregado: ${product.name}`,
        effectiveReturnable ? 'mint' : 'electric'
      );
    },
    [showToast, remoteCartSyncActive, currentUid]
  );

  const updateCartQuantity = useCallback(
    (productId: string, withReturnable: boolean, delta: number) => {
      const snapshot = stateRef.current;
      const existingItem = snapshot.cart.find(
        (item) => item.productId === productId && item.withReturnable === withReturnable
      );
      if (!existingItem) return;
      const nextQty = Math.min(99, existingItem.quantity + delta);

      setState((prev) => {
        const nextCart = prev.cart
          .map((item) => {
            if (item.productId === productId && item.withReturnable === withReturnable) {
              return { ...item, quantity: Math.min(99, item.quantity + delta) };
            }
            return item;
          })
          .filter((item) => item.quantity > 0);
        return { ...prev, cart: nextCart };
      });

      if (remoteCartSyncActive && currentUid) {
        if (nextQty <= 0) {
          void removeCartItemInFirestore(currentUid, productId, withReturnable).catch(() => {});
        } else {
          void upsertCartItemInFirestore(currentUid, {
            productId,
            quantity: nextQty,
            withReturnable,
          }).catch(() => {});
        }
      }
    },
    [remoteCartSyncActive, currentUid]
  );

  const toggleCartItemReturnable = useCallback(
    (productId: string, currentWithReturnable: boolean) => {
      const nextFlag = !currentWithReturnable;
      const snapshot = stateRef.current;
      const target = snapshot.cart.find(
        (i) => i.productId === productId && i.withReturnable === currentWithReturnable
      );
      if (!target) return;
      const mergedTarget = snapshot.cart.find(
        (i) => i.productId === productId && i.withReturnable === nextFlag
      );
      const mergedQty = Math.min(99, (mergedTarget?.quantity ?? 0) + target.quantity);

      setState((prev) => {
        const currentTarget = prev.cart.find(
          (i) => i.productId === productId && i.withReturnable === currentWithReturnable
        );
        if (!currentTarget) return prev;
        const filtered = prev.cart.filter(
          (i) => !(i.productId === productId && i.withReturnable === currentWithReturnable)
        );
        const mergeIndex = filtered.findIndex(
          (i) => i.productId === productId && i.withReturnable === nextFlag
        );
        if (mergeIndex >= 0) {
          filtered[mergeIndex] = {
            ...filtered[mergeIndex],
            quantity: Math.min(99, filtered[mergeIndex].quantity + currentTarget.quantity),
          };
        } else {
          filtered.push({
            ...currentTarget,
            quantity: Math.min(99, currentTarget.quantity),
            withReturnable: nextFlag,
          });
        }
        return { ...prev, cart: filtered };
      });
      if (remoteCartSyncActive && currentUid) {
        void removeCartItemInFirestore(currentUid, productId, currentWithReturnable).catch(() => {});
        void upsertCartItemInFirestore(currentUid, {
          productId,
          quantity: mergedQty,
          withReturnable: nextFlag,
        }).catch(() => {});
      }
      showToast(
        nextFlag
          ? 'Envase retornable activado: ahorro aplicado'
          : 'Cambiado a precio sin envase retornable',
        nextFlag ? 'mint' : 'ice'
      );
    },
    [showToast, remoteCartSyncActive, currentUid]
  );

  const cartSummary = useMemo(() => {
    const detailed = state.cart
      .map((item) => {
        const product = state.products.find((p) => p.id === item.productId);
        if (!product) return null;
        const unitPrice = item.withReturnable
          ? Math.max(0, product.price - product.returnableDiscount)
          : product.price;
        const lineSavings = item.withReturnable
          ? product.returnableDiscount * item.quantity
          : 0;
        const emptyBottles = item.withReturnable
          ? product.emptyBottlesPerUnit * item.quantity
          : 0;
        return {
          ...item,
          product,
          unitPrice,
          lineTotal: unitPrice * item.quantity,
          lineSavings,
          emptyBottles,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const itemCount = detailed.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = detailed.reduce((sum, item) => sum + item.lineTotal, 0);
    const returnableSavings = detailed.reduce((sum, item) => sum + item.lineSavings, 0);
    const emptyBottlesTotal = detailed.reduce((sum, item) => sum + item.emptyBottles, 0);
    const qualifiesFreeDelivery = subtotal >= FREE_DELIVERY_THRESHOLD;
    const deliveryFee =
      itemCount === 0 ? 0 : qualifiesFreeDelivery ? 0 : selectedZone.deliveryFee;
    const total = subtotal + deliveryFee;
    const remainingForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);

    return {
      detailed,
      itemCount,
      subtotal,
      returnableSavings,
      emptyBottlesTotal,
      deliveryFee,
      total,
      qualifiesFreeDelivery,
      remainingForFreeDelivery,
    };
  }, [state.cart, state.products, selectedZone]);

  const createOrder = useCallback(
    (payload: CreateOrderPayload): Order | null => {
      if (cartSummary.detailed.length === 0) return null;

      const items: OrderItemSnapshot[] = cartSummary.detailed.map((entry) => ({
        productId: entry.product.id,
        name: entry.product.name,
        presentation: entry.product.presentation,
        quantity: entry.quantity,
        unitPrice: entry.unitPrice,
        withReturnable: entry.withReturnable,
        emptyBottles: entry.emptyBottles,
      }));

      const numericSuffix = 2043 + state.orders.length;
      const nowIso = new Date().toISOString();
      const couriers = ['Carlos M.', 'Mateo R.', 'Daniela V.', 'Jairo P.'];
      const courierName = couriers[state.orders.length % couriers.length];
      const estimatedMinutes = Math.round(
        (selectedZone.etaMin + selectedZone.etaMax) / 2
      );

      const newOrder: Order = {
        id: `FY-${numericSuffix}`,
        createdAt: nowIso,
        statusUpdatedAt: nowIso,
        customerName: payload.customerName.trim(),
        phone: payload.phone.trim(),
        zoneId: selectedZone.id,
        zoneName: selectedZone.name,
        address: payload.address.trim(),
        reference: payload.reference.trim(),
        paymentMethod: payload.paymentMethod,
        changeFor: payload.changeFor,
        items,
        subtotal: cartSummary.subtotal,
        returnableSavings: cartSummary.returnableSavings,
        emptyBottlesTotal: cartSummary.emptyBottlesTotal,
        deliveryFee: cartSummary.deliveryFee,
        total: cartSummary.total,
        etaLabel: `${selectedZone.etaMin}-${selectedZone.etaMax} min`,
        estimatedMinutes,
        status: 'recibido',
        pointOfSale: selectedZone.pointOfSale,
        courierName,
      };

      const cartSnapshot = [...state.cart];
      setState((prev) => ({
        ...prev,
        savedAddress: payload.address.trim(),
        cart: [],
        orders: [newOrder, ...prev.orders],
        activeOrderId: newOrder.id,
      }));

      if (remoteActive && currentUid) {
        void createOrderAtomicInFirestore(currentUid, newOrder, cartSnapshot)
          .then((result) => {
            setState((prev) => ({
              ...prev,
              orders: prev.orders.map((o) =>
                o.id === result.orderId
                  ? {
                      ...o,
                      subtotal: result.subtotal,
                      returnableSavings: result.returnableSavings,
                      returnableDepositTotalCOP: result.returnableDepositTotalCOP,
                      emptyBottlesTotal: result.emptyBottlesTotal,
                      total: result.total,
                    }
                  : o
              ),
            }));
            void saveUserPreferences(currentUid, {
              activeOrderId: newOrder.id,
              savedAddress: payload.address.trim(),
            }).catch(() => {});
          })
          .catch((err) => {
            const msg =
              err instanceof Error && err.message
                ? err.message
                : 'No pudimos confirmar el stock de tu pedido. Intenta nuevamente.';
            setState((prev) => ({
              ...prev,
              orders: prev.orders.filter((o) => o.id !== newOrder.id),
              cart: prev.cart.length === 0 ? cartSnapshot : prev.cart,
              activeOrderId:
                prev.activeOrderId === newOrder.id ? null : prev.activeOrderId,
            }));
            showToast(msg, 'coral');
          });
      }

      showToast(`Pedido ${newOrder.id} confirmado · Alistando frío`, 'mint');
      return newOrder;
    },
    [cartSummary, selectedZone, state.orders.length, state.cart, showToast, remoteActive, currentUid]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, nextStatus: OrderStatus) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((order) =>
          order.id === orderId
            ? {
                ...order,
                status: nextStatus,
                statusUpdatedAt: new Date().toISOString(),
              }
            : order
        ),
      }));
      if (remoteActive && isAdmin) {
        void updateOrderStatusInFirestore(orderId, nextStatus).catch(() => {});
      }
      const labels: Record<OrderStatus, string> = {
        recibido: 'Recibido',
        alistando: 'Alistando frío',
        en_camino: 'En camino',
        entregado: 'Entregado',
      };
      showToast(
        `${orderId} actualizado a ${labels[nextStatus]}`,
        nextStatus === 'entregado' ? 'mint' : 'ice'
      );
    },
    [showToast, remoteActive, isAdmin]
  );

  const toggleProductStock = useCallback(
    (productId: string) => {
      const target = state.products.find((p) => p.id === productId);
      setState((prev) => ({
        ...prev,
        products: prev.products.map((product) =>
          product.id === productId
            ? { ...product, inStock: !product.inStock }
            : product
        ),
      }));
      if (remoteActive && isAdmin && target) {
        void updateProductStockInFirestore(productId, !target.inStock).catch(() => {});
      }
      if (target) {
        showToast(
          target.inStock
            ? `${target.name} marcado agotado`
            : `${target.name} reactivado en stock`,
          target.inStock ? 'coral' : 'mint'
        );
      }
    },
    [state.products, showToast, remoteActive, isAdmin]
  );

  const updateProductPrice = useCallback(
    (productId: string, nextPrice: number) => {
      if (!Number.isFinite(nextPrice) || nextPrice < 1000) return;
      const rounded = Math.round(nextPrice);
      setState((prev) => ({
        ...prev,
        products: prev.products.map((product) =>
          product.id === productId
            ? { ...product, price: rounded }
            : product
        ),
      }));
      if (remoteActive && isAdmin) {
        void updateProductPriceInFirestore(productId, rounded).catch(() => {});
      }
      showToast('Precio actualizado en tiempo real', 'mint');
    },
    [showToast, remoteActive, isAdmin]
  );

  const setActiveOrderId = useCallback(
    (orderId: string | null) => {
      setState((prev) => ({ ...prev, activeOrderId: orderId }));
      if (remoteActive && currentUid && orderId) {
        void saveUserPreferences(currentUid, { activeOrderId: orderId }).catch(() => {});
      }
    },
    [remoteActive, currentUid]
  );

  const seedCatalog = useCallback(async () => {
    if (!remoteActive || !isAdmin) return;
    await seedCatalogInFirestore(INITIAL_PRODUCTS);
    setRemoteCatalogReady(true);
    showToast('Catálogo sincronizado con Firestore', 'mint');
  }, [remoteActive, isAdmin, showToast]);

  const resetDemo = useCallback(() => {
    setState(DEFAULT_STATE);
    showToast('Datos de demostración restablecidos', 'ice');
  }, [showToast]);

  const activeOrder = useMemo(
    () =>
      state.orders.find((o) => o.id === state.activeOrderId) ??
      state.orders[0] ??
      null,
    [state.orders, state.activeOrderId]
  );

  const pendingOrdersCount = useMemo(
    () => state.orders.filter((o) => o.status !== 'entregado').length,
    [state.orders]
  );

  const avgDeliveryMinutes = useMemo(() => {
    if (state.orders.length === 0) return 26;
    const sum = state.orders.reduce((acc, o) => acc + (o.estimatedMinutes || 26), 0);
    return Math.round(sum / state.orders.length);
  }, [state.orders]);

  return {
    ageVerified: state.ageVerified,
    selectedZone,
    savedAddress: state.savedAddress,
    products: state.products,
    cart: state.cart,
    orders: state.orders,
    activeOrder,
    pendingOrdersCount,
    avgDeliveryMinutes,
    cartSummary,
    toast,
    verifyAgeAndZone,
    setZone,
    addToCart,
    updateCartQuantity,
    toggleCartItemReturnable,
    createOrder,
    updateOrderStatus,
    toggleProductStock,
    updateProductPrice,
    setActiveOrderId,
    seedCatalog,
    resetDemo,
  };
}
