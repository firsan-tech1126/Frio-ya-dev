import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BARRANQUILLA_ZONES,
  FREE_DELIVERY_THRESHOLD,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
} from '../data/catalog';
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
      cart: Array.isArray(parsed.cart) ? parsed.cart : [],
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
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimer = useRef<number | null>(null);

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
      showToast(`Cobertura activa en ${zone.name} · ${zone.etaMin}-${zone.etaMax} min`, 'mint');
    },
    [showToast]
  );

  const setZone = useCallback(
    (zoneId: string, address?: string) => {
      const zone = BARRANQUILLA_ZONES.find((z) => z.id === zoneId) ?? BARRANQUILLA_ZONES[0];
      setState((prev) => ({
        ...prev,
        selectedZoneId: zoneId,
        savedAddress: address !== undefined && address.trim() ? address.trim() : prev.savedAddress,
      }));
      showToast(`Zona actualizada: ${zone.name}`, 'ice');
    },
    [showToast]
  );

  const addToCart = useCallback(
    (productId: string, withReturnable = false) => {
      const product = state.products.find((p) => p.id === productId);
      if (!product || !product.inStock) return;
      const effectiveReturnable = product.isReturnable ? withReturnable : false;

      setState((prev) => {
        const existingIndex = prev.cart.findIndex(
          (item) =>
            item.productId === productId && item.withReturnable === effectiveReturnable
        );
        if (existingIndex >= 0) {
          const nextCart = [...prev.cart];
          nextCart[existingIndex] = {
            ...nextCart[existingIndex],
            quantity: nextCart[existingIndex].quantity + 1,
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

      showToast(
        effectiveReturnable
          ? `Agregado con retornable: ${product.name}`
          : `Agregado: ${product.name}`,
        effectiveReturnable ? 'mint' : 'electric'
      );
    },
    [state.products, showToast]
  );

  const updateCartQuantity = useCallback(
    (productId: string, withReturnable: boolean, delta: number) => {
      setState((prev) => {
        const nextCart = prev.cart
          .map((item) => {
            if (item.productId === productId && item.withReturnable === withReturnable) {
              return { ...item, quantity: item.quantity + delta };
            }
            return item;
          })
          .filter((item) => item.quantity > 0);
        return { ...prev, cart: nextCart };
      });
    },
    []
  );

  const toggleCartItemReturnable = useCallback(
    (productId: string, currentWithReturnable: boolean) => {
      const nextFlag = !currentWithReturnable;
      setState((prev) => {
        const target = prev.cart.find(
          (i) => i.productId === productId && i.withReturnable === currentWithReturnable
        );
        if (!target) return prev;
        const filtered = prev.cart.filter(
          (i) => !(i.productId === productId && i.withReturnable === currentWithReturnable)
        );
        const mergeIndex = filtered.findIndex(
          (i) => i.productId === productId && i.withReturnable === nextFlag
        );
        if (mergeIndex >= 0) {
          filtered[mergeIndex] = {
            ...filtered[mergeIndex],
            quantity: filtered[mergeIndex].quantity + target.quantity,
          };
        } else {
          filtered.push({ ...target, withReturnable: nextFlag });
        }
        return { ...prev, cart: filtered };
      });
      showToast(
        nextFlag
          ? 'Envase retornable activado: ahorro aplicado'
          : 'Cambiado a precio sin envase retornable',
        nextFlag ? 'mint' : 'ice'
      );
    },
    [showToast]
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

      setState((prev) => ({
        ...prev,
        savedAddress: payload.address.trim(),
        cart: [],
        orders: [newOrder, ...prev.orders],
        activeOrderId: newOrder.id,
      }));

      showToast(`Pedido ${newOrder.id} confirmado · Alistando frío`, 'mint');
      return newOrder;
    },
    [cartSummary, selectedZone, state.orders.length, showToast]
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
    [showToast]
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
      if (target) {
        showToast(
          target.inStock
            ? `${target.name} marcado agotado`
            : `${target.name} reactivado en stock`,
          target.inStock ? 'coral' : 'mint'
        );
      }
    },
    [state.products, showToast]
  );

  const updateProductPrice = useCallback(
    (productId: string, nextPrice: number) => {
      if (!Number.isFinite(nextPrice) || nextPrice < 1000) return;
      setState((prev) => ({
        ...prev,
        products: prev.products.map((product) =>
          product.id === productId
            ? { ...product, price: Math.round(nextPrice) }
            : product
        ),
      }));
      showToast('Precio actualizado en tiempo real', 'mint');
    },
    [showToast]
  );

  const setActiveOrderId = useCallback((orderId: string | null) => {
    setState((prev) => ({ ...prev, activeOrderId: orderId }));
  }, []);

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
    resetDemo,
  };
}
