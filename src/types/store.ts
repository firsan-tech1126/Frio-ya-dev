export type CategoryId =
  | 'todos'
  | 'cervezas'
  | 'retornables'
  | 'licores'
  | 'combos'
  | 'hielo_snacks';

export type ViewMode = 'cliente' | 'tienda';

export type CustomerTab = 'inicio' | 'pedidos';

export type OrderStatus = 'recibido' | 'alistando' | 'en_camino' | 'entregado';

export type PaymentMethod =
  | 'en_linea'
  | 'contraentrega_efectivo'
  | 'contraentrega_datafono';

export interface Zone {
  id: string;
  name: string;
  sector: 'Norte' | 'Riomar';
  etaMin: number;
  etaMax: number;
  deliveryFee: number;
  covered: boolean;
  pointOfSale: string;
}

export interface Product {
  id: string;
  name: string;
  presentation: string;
  category: Exclude<CategoryId, 'todos'>;
  price: number;
  description: string;
  image: string;
  isCold: boolean;
  coldTemp?: string;
  isReturnable: boolean;
  returnableDiscount: number;
  emptyBottlesPerUnit: number;
  inStock: boolean;
  isStar?: boolean;
  lowStockUnits?: number;
  crossSell?: boolean;
  sku: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
  withReturnable: boolean;
}

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  presentation: string;
  quantity: number;
  unitPrice: number;
  withReturnable: boolean;
  emptyBottles: number;
}

export interface Order {
  id: string;
  createdAt: string;
  customerName: string;
  phone: string;
  zoneId: string;
  zoneName: string;
  address: string;
  reference: string;
  paymentMethod: PaymentMethod;
  changeFor?: number;
  items: OrderItemSnapshot[];
  subtotal: number;
  returnableSavings: number;
  emptyBottlesTotal: number;
  deliveryFee: number;
  total: number;
  etaLabel: string;
  estimatedMinutes: number;
  status: OrderStatus;
  pointOfSale: string;
  courierName: string;
  statusUpdatedAt: string;
}

export type ToastTone = 'electric' | 'mint' | 'ice' | 'coral';

export interface ToastMessage {
  id: number;
  text: string;
  tone: ToastTone;
}
