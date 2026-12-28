import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { DEFAULT_TENANT_ID } from '../config/tenant';
import { OperationType, db, handleFirestoreError } from '../firebase';
import type { CartItem, Order, OrderItemSnapshot, OrderStatus, Product } from '../types/store';
import { deriveReleaseChannel, makeReleaseId, type ReleaseEntry } from '../utils/versioning';

// Constants synchronized verbatim with firebase-blueprint.json
const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const MAX_ID_LEN = 64;
const MAX_UID_LEN = 128;
const MAX_NAME_LEN = 100;
const MAX_ADDRESS_LEN = 200;
const MAX_PHONE_LEN = 25;
const MAX_REF_LEN = 200;
const MAX_ZONE_NAME_LEN = 80;
const MAX_ETA_LEN = 40;
const MAX_POS_LEN = 80;
const MAX_COURIER_LEN = 80;
const MAX_PRODUCT_NAME_LEN = 120;
const MAX_PRESENTATION_LEN = 80;
const MAX_DESC_LEN = 400;
const MAX_IMAGE_LEN = 500;
const MAX_SKU_LEN = 40;
const LIST_LIMIT = 50;

function sanitizeId(raw: string, maxLen = MAX_ID_LEN): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, maxLen);
  return ID_PATTERN.test(cleaned) ? cleaned : 'default-id';
}

function clampText(raw: string, maxLen: number): string {
  return raw.trim().slice(0, maxLen);
}

function toIsoString(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && 'toDate' in value) {
    const ts = value as Timestamp;
    return ts.toDate().toISOString();
  }
  return new Date().toISOString();
}

export function getCartItemDocId(productId: string, withReturnable: boolean): string {
  const safeProductId = sanitizeId(productId, 52);
  return `${safeProductId}_${withReturnable ? 'ret' : 'std'}`;
}

export async function fetchProductsFromFirestore(isAdmin = false): Promise<Product[]> {
  const path = 'products';
  try {
    const q = isAdmin
      ? query(collection(db, path), limit(LIST_LIMIT))
      : query(collection(db, path), where('inStock', '==', true), limit(LIST_LIMIT));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: String(data.id ?? d.id),
        name: String(data.name ?? ''),
        presentation: String(data.presentation ?? ''),
        category: data.category as Product['category'],
        price: Number(data.price ?? 0),
        description: String(data.description ?? ''),
        image: String(data.image ?? ''),
        isCold: Boolean(data.isCold),
        coldTemp: typeof data.coldTemp === 'string' ? data.coldTemp : undefined,
        isReturnable: Boolean(data.isReturnable),
        returnableDiscount: Number(data.returnableDiscount ?? 0),
        emptyBottlesPerUnit: Number(data.emptyBottlesPerUnit ?? 0),
        inStock: Boolean(data.inStock),
        isStar: typeof data.isStar === 'boolean' ? data.isStar : undefined,
        lowStockUnits:
          typeof data.lowStockUnits === 'number' ? data.lowStockUnits : undefined,
        crossSell: typeof data.crossSell === 'boolean' ? data.crossSell : undefined,
        sku: String(data.sku ?? ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function seedCatalogInFirestore(products: Product[]): Promise<void> {
  const path = 'products';
  try {
    const batch = writeBatch(db);
    for (const product of products) {
      const productId = sanitizeId(product.id);
      const ref = doc(db, path, productId);
      const payload: Record<string, unknown> = {
        id: productId,
        name: clampText(product.name, MAX_PRODUCT_NAME_LEN),
        presentation: clampText(product.presentation, MAX_PRESENTATION_LEN),
        category: product.category,
        price: Math.max(1000, Math.min(5000000, Math.round(product.price))),
        description: clampText(product.description, MAX_DESC_LEN),
        image: clampText(product.image, MAX_IMAGE_LEN),
        isCold: Boolean(product.isCold),
        isReturnable: Boolean(product.isReturnable),
        returnableDiscount: Math.max(0, Math.min(500000, Math.round(product.returnableDiscount))),
        emptyBottlesPerUnit: Math.max(0, Math.min(100, Math.round(product.emptyBottlesPerUnit))),
        inStock: Boolean(product.inStock),
        sku: sanitizeId(product.sku, MAX_SKU_LEN),
        updatedAt: serverTimestamp(),
      };
      if (product.coldTemp !== undefined) payload.coldTemp = clampText(product.coldTemp, 20);
      if (product.isStar !== undefined) payload.isStar = Boolean(product.isStar);
      if (product.lowStockUnits !== undefined) {
        payload.lowStockUnits = Math.max(0, Math.min(10000, Math.round(product.lowStockUnits)));
      }
      if (product.crossSell !== undefined) payload.crossSell = Boolean(product.crossSell);
      batch.set(ref, payload);
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateProductStockInFirestore(
  productId: string,
  inStock: boolean
): Promise<void> {
  const safeId = sanitizeId(productId);
  const path = `products/${safeId}`;
  try {
    await updateDoc(doc(db, 'products', safeId), {
      inStock: Boolean(inStock),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateProductPriceInFirestore(
  productId: string,
  price: number
): Promise<void> {
  const safeId = sanitizeId(productId);
  const path = `products/${safeId}`;
  const clampedPrice = Math.max(1000, Math.min(5000000, Math.round(price)));
  try {
    await updateDoc(doc(db, 'products', safeId), {
      price: clampedPrice,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface RemoteUserState {
  ageVerified: boolean;
  selectedZoneId: string;
  savedAddress: string;
  activeOrderId: string | null;
  cart: CartItem[];
}

export async function ensureAndLoadUserState(
  uid: string,
  displayName: string,
  defaults: { selectedZoneId: string; savedAddress: string }
): Promise<RemoteUserState> {
  const safeUid = sanitizeId(uid, MAX_UID_LEN);
  const profilePath = `users/${safeUid}`;
  const privatePath = `users/${safeUid}/private/info`;
  const cartPath = `users/${safeUid}/cart`;

  let ageVerified = false;
  let selectedZoneId = defaults.selectedZoneId;
  let activeOrderId: string | null = null;
  let savedAddress = defaults.savedAddress;

  try {
    const profileRef = doc(db, 'users', safeUid);
    const profileSnap = await getDoc(profileRef);
    if (!profileSnap.exists()) {
      await setDoc(profileRef, {
        uid: safeUid,
        displayName: clampText(displayName || 'Cliente FrioYa', MAX_NAME_LEN) || 'Cliente FrioYa',
        ageVerified: false,
        selectedZoneId: sanitizeId(defaults.selectedZoneId),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = profileSnap.data();
      ageVerified = Boolean(data.ageVerified);
      selectedZoneId = typeof data.selectedZoneId === 'string' ? data.selectedZoneId : selectedZoneId;
      activeOrderId = typeof data.activeOrderId === 'string' ? data.activeOrderId : null;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  try {
    const privateRef = doc(db, 'users', safeUid, 'private', 'info');
    const privateSnap = await getDoc(privateRef);
    if (!privateSnap.exists()) {
      await setDoc(privateRef, {
        uid: safeUid,
        savedAddress: clampText(defaults.savedAddress, MAX_ADDRESS_LEN) || 'Cra. 51B # 79-110',
        phone: '',
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = privateSnap.data();
      if (typeof data.savedAddress === 'string' && data.savedAddress.trim().length >= 3) {
        savedAddress = data.savedAddress;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, privatePath);
  }

  try {
    const cartSnap = await getDocs(query(collection(db, cartPath), limit(LIST_LIMIT)));
    const cart: CartItem[] = cartSnap.docs.map((d) => {
      const data = d.data();
      return {
        productId: String(data.productId ?? ''),
        quantity: Number(data.quantity ?? 1),
        withReturnable: Boolean(data.withReturnable),
      };
    });
    return { ageVerified, selectedZoneId, savedAddress, activeOrderId, cart };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, cartPath);
  }
}

export async function saveUserPreferences(
  uid: string,
  updates: { ageVerified?: boolean; selectedZoneId?: string; savedAddress?: string; activeOrderId?: string }
): Promise<void> {
  const safeUid = sanitizeId(uid, MAX_UID_LEN);
  if (updates.ageVerified !== undefined && updates.selectedZoneId !== undefined) {
    const path = `users/${safeUid}`;
    try {
      await updateDoc(doc(db, 'users', safeUid), {
        ageVerified: Boolean(updates.ageVerified),
        selectedZoneId: sanitizeId(updates.selectedZoneId),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
  if (updates.activeOrderId !== undefined) {
    const path = `users/${safeUid}`;
    try {
      await updateDoc(doc(db, 'users', safeUid), {
        activeOrderId: sanitizeId(updates.activeOrderId),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
  if (updates.savedAddress !== undefined && updates.savedAddress.trim().length >= 3) {
    const path = `users/${safeUid}/private/info`;
    try {
      await updateDoc(doc(db, 'users', safeUid, 'private', 'info'), {
        savedAddress: clampText(updates.savedAddress, MAX_ADDRESS_LEN),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}

export async function upsertCartItemInFirestore(
  uid: string,
  item: CartItem
): Promise<void> {
  const safeUid = sanitizeId(uid, MAX_UID_LEN);
  const itemDocId = getCartItemDocId(item.productId, item.withReturnable);
  const path = `users/${safeUid}/cart/${itemDocId}`;
  try {
    await setDoc(doc(db, 'users', safeUid, 'cart', itemDocId), {
      productId: sanitizeId(item.productId),
      quantity: Math.max(1, Math.min(99, Math.round(item.quantity))),
      withReturnable: Boolean(item.withReturnable),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeCartItemInFirestore(
  uid: string,
  productId: string,
  withReturnable: boolean
): Promise<void> {
  const safeUid = sanitizeId(uid, MAX_UID_LEN);
  const itemDocId = getCartItemDocId(productId, withReturnable);
  const path = `users/${safeUid}/cart/${itemDocId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'cart', itemDocId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchOrdersFromFirestore(
  uid: string,
  isAdmin: boolean
): Promise<Order[]> {
  const safeUid = sanitizeId(uid, MAX_UID_LEN);
  const path = 'orders';
  try {
    const q = isAdmin
      ? query(collection(db, path), limit(LIST_LIMIT))
      : query(collection(db, path), where('ownerId', '==', safeUid), limit(LIST_LIMIT));
    const snapshot = await getDocs(q);
    const orders: Order[] = [];

    for (const orderDoc of snapshot.docs) {
      const data = orderDoc.data();
      const itemsSnap = await getDocs(
        query(collection(db, 'orders', orderDoc.id, 'items'), limit(LIST_LIMIT))
      );
      const items: OrderItemSnapshot[] = itemsSnap.docs.map((itemDoc) => {
        const i = itemDoc.data();
        return {
          productId: String(i.productId ?? ''),
          name: String(i.name ?? ''),
          presentation: String(i.presentation ?? ''),
          quantity: Number(i.quantity ?? 1),
          unitPrice: Number(i.unitPrice ?? 0),
          withReturnable: Boolean(i.withReturnable),
          emptyBottles: Number(i.emptyBottles ?? 0),
        };
      });

      orders.push({
        id: String(data.id ?? orderDoc.id),
        createdAt: toIsoString(data.createdAt),
        statusUpdatedAt: toIsoString(data.statusUpdatedAt),
        customerName: String(data.customerName ?? ''),
        phone: String(data.phone ?? ''),
        zoneId: String(data.zoneId ?? ''),
        zoneName: String(data.zoneName ?? ''),
        address: String(data.address ?? ''),
        reference: String(data.reference ?? ''),
        paymentMethod: data.paymentMethod as Order['paymentMethod'],
        changeFor: typeof data.changeFor === 'number' ? data.changeFor : undefined,
        items,
        subtotal: Number(data.subtotal ?? 0),
        returnableSavings: Number(data.returnableSavings ?? 0),
        emptyBottlesTotal: Number(data.emptyBottlesTotal ?? 0),
        deliveryFee: Number(data.deliveryFee ?? 0),
        total: Number(data.total ?? 0),
        etaLabel: String(data.etaLabel ?? ''),
        estimatedMinutes: Number(data.estimatedMinutes ?? 25),
        status: data.status as OrderStatus,
        pointOfSale: String(data.pointOfSale ?? ''),
        courierName: String(data.courierName ?? ''),
      });
    }

    return orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createOrderInFirestore(
  uid: string,
  order: Order,
  cartToClear: CartItem[]
): Promise<void> {
  const safeUid = sanitizeId(uid, MAX_UID_LEN);
  const safeOrderId = sanitizeId(order.id);
  const orderPath = `orders/${safeOrderId}`;
  try {
    const batch = writeBatch(db);
    const orderRef = doc(db, 'orders', safeOrderId);

    const payload: Record<string, unknown> = {
      id: safeOrderId,
      ownerId: safeUid,
      customerName: clampText(order.customerName, MAX_NAME_LEN),
      phone: clampText(order.phone, MAX_PHONE_LEN),
      zoneId: sanitizeId(order.zoneId),
      zoneName: clampText(order.zoneName, MAX_ZONE_NAME_LEN),
      address: clampText(order.address, MAX_ADDRESS_LEN),
      reference: clampText(order.reference, MAX_REF_LEN),
      paymentMethod: order.paymentMethod,
      subtotal: Math.max(0, Math.round(order.subtotal)),
      returnableSavings: Math.max(0, Math.round(order.returnableSavings)),
      emptyBottlesTotal: Math.max(0, Math.round(order.emptyBottlesTotal)),
      deliveryFee: Math.max(0, Math.round(order.deliveryFee)),
      total: Math.max(0, Math.round(order.subtotal)) + Math.max(0, Math.round(order.deliveryFee)),
      etaLabel: clampText(order.etaLabel, MAX_ETA_LEN),
      estimatedMinutes: Math.max(5, Math.min(180, Math.round(order.estimatedMinutes))),
      status: 'recibido',
      pointOfSale: clampText(order.pointOfSale, MAX_POS_LEN),
      courierName: clampText(order.courierName, MAX_COURIER_LEN),
      createdAt: serverTimestamp(),
      statusUpdatedAt: serverTimestamp(),
    };

    if (typeof order.changeFor === 'number' && Number.isFinite(order.changeFor)) {
      payload.changeFor = Math.max(0, Math.min(10000000, Math.round(order.changeFor)));
    }

    batch.set(orderRef, payload);

    order.items.forEach((item, index) => {
      const itemId = `item-${index + 1}`;
      const itemRef = doc(db, 'orders', safeOrderId, 'items', itemId);
      batch.set(itemRef, {
        productId: sanitizeId(item.productId),
        name: clampText(item.name, MAX_PRODUCT_NAME_LEN),
        presentation: clampText(item.presentation, MAX_PRESENTATION_LEN),
        quantity: Math.max(1, Math.min(99, Math.round(item.quantity))),
        unitPrice: Math.max(0, Math.min(5000000, Math.round(item.unitPrice))),
        withReturnable: Boolean(item.withReturnable),
        emptyBottles: Math.max(0, Math.min(1000, Math.round(item.emptyBottles))),
      });
    });

    for (const cartEntry of cartToClear) {
      const cartDocId = getCartItemDocId(cartEntry.productId, cartEntry.withReturnable);
      batch.delete(doc(db, 'users', safeUid, 'cart', cartDocId));
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, orderPath);
  }
}

export async function updateOrderStatusInFirestore(
  orderId: string,
  nextStatus: OrderStatus
): Promise<void> {
  const safeOrderId = sanitizeId(orderId);
  const path = `orders/${safeOrderId}`;
  try {
    await updateDoc(doc(db, 'orders', safeOrderId), {
      status: nextStatus,
      statusUpdatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createOrderAtomicInFirestore(
  uid: string,
  order: Order,
  cartToClear: CartItem[]
): Promise<void> {
  const safeUid = sanitizeId(uid, MAX_UID_LEN);
  const safeOrderId = sanitizeId(order.id);
  const orderPath = `orders/${safeOrderId}`;
  try {
    await runTransaction(db, async (tx) => {
      for (const item of order.items) {
        const productRef = doc(db, 'products', sanitizeId(item.productId));
        const snap = await tx.get(productRef);
        if (!snap.exists()) {
          throw new Error(`Producto no disponible: ${item.name}`);
        }
        const data = snap.data() as Record<string, unknown>;
        if (!data.inStock) {
          throw new Error(`Sin stock en este momento: ${item.name}`);
        }
        if (typeof data.lowStockUnits === 'number' && data.lowStockUnits < item.quantity) {
          throw new Error(`Stock insuficiente para ${item.name}`);
        }
      }

      const orderRef = doc(db, 'orders', safeOrderId);
      const payload: Record<string, unknown> = {
        id: safeOrderId,
        ownerId: safeUid,
        customerName: clampText(order.customerName, MAX_NAME_LEN),
        phone: clampText(order.phone, MAX_PHONE_LEN),
        zoneId: sanitizeId(order.zoneId),
        zoneName: clampText(order.zoneName, MAX_ZONE_NAME_LEN),
        address: clampText(order.address, MAX_ADDRESS_LEN),
        reference: clampText(order.reference, MAX_REF_LEN),
        paymentMethod: order.paymentMethod,
        subtotal: Math.max(0, Math.round(order.subtotal)),
        returnableSavings: Math.max(0, Math.round(order.returnableSavings)),
        emptyBottlesTotal: Math.max(0, Math.round(order.emptyBottlesTotal)),
        deliveryFee: Math.max(0, Math.round(order.deliveryFee)),
        total: Math.max(0, Math.round(order.subtotal)) + Math.max(0, Math.round(order.deliveryFee)),
        etaLabel: clampText(order.etaLabel, MAX_ETA_LEN),
        estimatedMinutes: Math.max(5, Math.min(180, Math.round(order.estimatedMinutes))),
        status: 'recibido',
        pointOfSale: clampText(order.pointOfSale, MAX_POS_LEN),
        courierName: clampText(order.courierName, MAX_COURIER_LEN),
        createdAt: serverTimestamp(),
        statusUpdatedAt: serverTimestamp(),
      };
      if (typeof order.changeFor === 'number' && Number.isFinite(order.changeFor)) {
        payload.changeFor = Math.max(0, Math.min(10000000, Math.round(order.changeFor)));
      }
      tx.set(orderRef, payload);

      order.items.forEach((item, index) => {
        const itemRef = doc(db, 'orders', safeOrderId, 'items', `item-${index + 1}`);
        tx.set(itemRef, {
          productId: sanitizeId(item.productId),
          name: clampText(item.name, MAX_PRODUCT_NAME_LEN),
          presentation: clampText(item.presentation, MAX_PRESENTATION_LEN),
          quantity: Math.max(1, Math.min(99, Math.round(item.quantity))),
          unitPrice: Math.max(0, Math.min(5000000, Math.round(item.unitPrice))),
          withReturnable: Boolean(item.withReturnable),
          emptyBottles: Math.max(0, Math.min(1000, Math.round(item.emptyBottles))),
        });
      });

      for (const cartEntry of cartToClear) {
        const cartDocId = getCartItemDocId(cartEntry.productId, cartEntry.withReturnable);
        tx.delete(doc(db, 'users', safeUid, 'cart', cartDocId));
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, orderPath);
  }
}

export async function fetchReleasesFromFirestore(): Promise<ReleaseEntry[]> {
  const path = 'releases';
  try {
    const q = query(
      collection(db, path),
      where('tenantId', '==', DEFAULT_TENANT_ID),
      limit(LIST_LIMIT)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const version = String(data.version ?? '0.0.1-dev');
      return {
        id: String(data.id ?? d.id),
        version,
        channel:
          data.channel === 'desarrollo' || data.channel === 'preview' || data.channel === 'estable'
            ? data.channel
            : deriveReleaseChannel(version),
        date: String(data.date ?? new Date().toISOString().slice(0, 10)),
        notes: String(data.notes ?? ''),
        tenantId: String(data.tenantId ?? DEFAULT_TENANT_ID),
        createdBy: typeof data.createdBy === 'string' ? data.createdBy : 'admin',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveReleaseInFirestore(entry: {
  version: string;
  date: string;
  notes: string;
  createdBy: string;
}): Promise<ReleaseEntry> {
  const version = clampText(entry.version, 32);
  const id = makeReleaseId(version);
  const channel = deriveReleaseChannel(version);
  const path = `releases/${id}`;
  const date = clampText(entry.date, 20);
  const notes = clampText(entry.notes, 400);
  const createdBy = clampText(entry.createdBy || 'admin', 120);

  try {
    await setDoc(doc(db, 'releases', id), {
      id,
      version,
      channel,
      date,
      notes,
      tenantId: DEFAULT_TENANT_ID,
      createdBy,
      createdAt: serverTimestamp(),
    });
    return {
      id,
      version,
      channel,
      date,
      notes,
      tenantId: DEFAULT_TENANT_ID,
      createdBy,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
