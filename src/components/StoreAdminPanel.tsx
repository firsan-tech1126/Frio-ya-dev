import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CloudUpload,
  LogOut,
  MapPin,
  Package,
  RefreshCw,
  RotateCcw,
  Snowflake,
  Truck,
} from 'lucide-react';
import { ORDER_STATUS_META, PAYMENT_METHOD_LABELS } from '../data/catalog';
import type { Order, OrderStatus, Product } from '../types/store';
import { formatClockTime, formatCOP, formatRelativeTime } from '../utils/format';
import { SafeImage } from './SafeImage';

interface StoreAdminPanelProps {
  orders: Order[];
  products: Product[];
  avgDeliveryMinutes: number;
  onUpdateOrderStatus: (orderId: string, nextStatus: OrderStatus) => void;
  onToggleProductStock: (productId: string) => void;
  onUpdateProductPrice: (productId: string, nextPrice: number) => void;
  onInspectOrderInClient: (orderId: string) => void;
  onResetDemo: () => void;
  onSeedCatalog?: () => Promise<void>;
  adminEmail?: string | null;
  onSignOut?: () => Promise<void>;
}

type AdminTab = 'pedidos' | 'inventario';

export const StoreAdminPanel: React.FC<StoreAdminPanelProps> = ({
  orders,
  products,
  avgDeliveryMinutes,
  onUpdateOrderStatus,
  onToggleProductStock,
  onUpdateProductPrice,
  onInspectOrderInClient,
  onResetDemo,
  onSeedCatalog,
  adminEmail,
  onSignOut,
}) => {
  const [tab, setTab] = useState<AdminTab>('pedidos');
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [savedNoticeId, setSavedNoticeId] = useState<string | null>(null);
  const [syncingCatalog, setSyncingCatalog] = useState(false);

  const activeOrdersCount = orders.filter((o) => o.status !== 'entregado').length;
  const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);
  const returnableOrdersCount = orders.filter(
    (o) => o.emptyBottlesTotal > 0 && o.status !== 'entregado'
  ).length;

  const handleSavePrice = (product: Product) => {
    const raw = priceDrafts[product.id];
    if (raw === undefined) return;
    const numeric = Number(raw.replace(/[^\d]/g, ''));
    if (!Number.isFinite(numeric) || numeric < 1000) return;
    onUpdateProductPrice(product.id, numeric);
    setSavedNoticeId(product.id);
    window.setTimeout(() => {
      setSavedNoticeId((prev) => (prev === product.id ? null : prev));
    }, 1800);
  };

  return (
    <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8 overflow-x-clip">
      {/* Subtle Obsidian ambient glow */}
      <div
        className="pointer-events-none absolute -top-20 right-0 h-80 w-80 rounded-full opacity-10 blur-3xl"
        style={{ background: 'radial-gradient(circle, #14b8a6 0%, transparent 70%)' }}
        aria-hidden="true"
      />

      {/* Header Row */}
      <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-semibold text-[#30e9d4]">
            Operación en vivo · Barranquilla Norte y Riomar
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f4f4f5]">
            Panel Tienda Frío<span className="text-[#30e9d4]">YA</span>
          </h1>
          <p className="mt-1 text-sm text-[#a0a0a7]">
            Gestiona pedidos entrantes, recolección de envases e inventario rápido en COP.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="glass-surface flex items-center rounded-xl p-1">
            <button
              type="button"
              onClick={() => setTab('pedidos')}
              className={`min-h-[42px] rounded-lg px-4 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                tab === 'pedidos'
                  ? 'bg-white/15 text-[#f4f4f5] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)]'
                  : 'text-[#a0a0a7] hover:text-[#f4f4f5]'
              }`}
            >
              Pedidos ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('inventario')}
              className={`min-h-[42px] rounded-lg px-4 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                tab === 'inventario'
                  ? 'bg-white/15 text-[#f4f4f5] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)]'
                  : 'text-[#a0a0a7] hover:text-[#f4f4f5]'
              }`}
            >
              Inventario ({products.length})
            </button>
          </div>

          {onSeedCatalog && (
            <button
              type="button"
              disabled={syncingCatalog}
              onClick={() => {
                setSyncingCatalog(true);
                void onSeedCatalog().finally(() => setSyncingCatalog(false));
              }}
              className="glass-surface inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#30e9d4]/30 px-3.5 text-xs font-semibold text-[#30e9d4] hover:border-[#30e9d4]/60 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              <CloudUpload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{syncingCatalog ? 'Sincronizando...' : 'Sincronizar Firestore'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onResetDemo}
            className="glass-surface inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 text-xs font-semibold text-[#a0a0a7] hover:text-[#f4f4f5] hover:border-white/25 transition-colors whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Restablecer demo</span>
          </button>

          {onSignOut && (
            <button
              type="button"
              onClick={() => void onSignOut()}
              title={adminEmail ? `Sesión: ${adminEmail}` : 'Cerrar sesión'}
              className="glass-surface inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 text-xs font-semibold text-[#a0a0a7] hover:text-white hover:border-white/25 transition-colors whitespace-nowrap cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Salir</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip — 3 core KPIs requested + compact operational returnable cue */}
      <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-surface rounded-2xl p-5">
          <div className="text-xs font-medium text-[#a0a0a7]">Pedidos activos</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-extrabold text-[#f4f4f5] tabular-nums">
              {activeOrdersCount}
            </span>
            {returnableOrdersCount > 0 && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#23faa9]">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                {returnableOrdersCount} con retornables
              </span>
            )}
          </div>
          <div className="mt-1 text-xs text-[#a0a0a7]">
            Sincronizados con Vista Cliente
          </div>
        </div>

        <div className="glass-surface rounded-2xl p-5">
          <div className="text-xs font-medium text-[#a0a0a7]">Tiempo promedio estimado</div>
          <div className="mt-2 text-3xl font-extrabold text-[#30e9d4] tabular-nums">
            {avgDeliveryMinutes} min
          </div>
          <div className="mt-1 text-xs text-[#a0a0a7]">Promesa de entrega &lt;35 min</div>
        </div>

        <div className="glass-surface rounded-2xl p-5">
          <div className="text-xs font-medium text-[#a0a0a7]">Ventas del día</div>
          <div className="mt-2 text-3xl font-extrabold text-[#f59e0b] tabular-nums truncate">
            {formatCOP(totalRevenue)}
          </div>
          <div className="mt-1 text-xs text-[#a0a0a7] tabular-nums">
            {orders.length} {orders.length === 1 ? 'pedido registrado' : 'pedidos registrados'}
          </div>
        </div>
      </div>

      {tab === 'pedidos' ? (
        <div className="relative space-y-4">
          {orders.length === 0 ? (
            <div className="glass-surface rounded-3xl py-16 text-center">
              <Package className="mx-auto h-9 w-9 text-[#a0a0a7]" aria-hidden="true" />
              <p className="mt-3 text-sm text-[#a0a0a7]">
                No hay pedidos entrantes en este momento.
              </p>
            </div>
          ) : (
            orders.map((order) => {
              const meta = ORDER_STATUS_META[order.status];
              return (
                <article
                  key={order.id}
                  className="glass-surface rounded-3xl p-5 sm:p-6 transition-colors hover:border-white/20"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#a0a0a7]">
                        <span className="font-mono text-sm font-bold text-[#30e9d4]">
                          {order.id}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-bold ${
                            order.status === 'entregado'
                              ? 'text-[#23faa9]'
                              : order.status === 'recibido'
                              ? 'text-[#f59e0b]'
                              : 'text-[#30e9d4]'
                          }`}
                        >
                          {meta.label}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeTime(order.createdAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatClockTime(order.createdAt)}</span>
                      </div>

                      <div>
                        <h2 className="text-lg font-extrabold text-[#f4f4f5]">
                          {order.customerName}
                          <span className="ml-2 text-xs font-normal text-[#a0a0a7] tabular-nums">
                            {order.phone}
                          </span>
                        </h2>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#a0a0a7]">
                          <MapPin className="h-3.5 w-3.5 text-[#30e9d4] shrink-0" aria-hidden="true" />
                          <span className="text-[#f4f4f5]">{order.address}</span>
                          <span aria-hidden="true">·</span>
                          <span>{order.zoneName}</span>
                          {order.reference && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{order.reference}</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Returnable alert strip */}
                      {order.emptyBottlesTotal > 0 && (
                        <div className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-[#17b77a]/45 bg-[#17b77a]/12 px-3 py-2 text-xs font-semibold text-[#23faa9]">
                          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>
                            Requiere recolección de {order.emptyBottlesTotal} envases retornables
                          </span>
                        </div>
                      )}

                      <ul className="space-y-1.5 border-t border-white/10 pt-3 text-sm">
                        {order.items.map((item, idx) => (
                          <li
                            key={`${order.id}-${idx}`}
                            className="flex items-center justify-between gap-4"
                          >
                            <span className="text-[#f4f4f5] truncate">
                              <strong className="font-mono text-xs text-[#30e9d4] mr-2">
                                {item.quantity}x
                              </strong>
                              {item.name}
                              {item.withReturnable && (
                                <span className="ml-2 text-xs font-medium text-[#23faa9]">
                                  (Retornable)
                                </span>
                              )}
                            </span>
                            <span className="text-[#a0a0a7] tabular-nums shrink-0">
                              {formatCOP(item.unitPrice * item.quantity)}
                            </span>
                          </li>
                        ))}
                      </ul>

                      <div className="text-xs text-[#a0a0a7]">
                        {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                      </div>
                    </div>

                    {/* Right Actions */}
                    <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-between gap-3 shrink-0 lg:min-w-[235px] border-t lg:border-t-0 lg:border-l border-white/10 pt-4 lg:pt-0 lg:pl-6">
                      <div className="text-left lg:text-right">
                        <div className="text-xs text-[#a0a0a7]">Total pedido</div>
                        <div className="text-2xl font-extrabold text-[#f4f4f5] tabular-nums">
                          {formatCOP(order.total)}
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 w-full sm:w-auto lg:w-full">
                        {meta.nextStatus && meta.actionLabel ? (
                          <button
                            type="button"
                            onClick={() => onUpdateOrderStatus(order.id, meta.nextStatus)}
                            className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 text-xs sm:text-sm font-bold transition-all active:scale-[0.98] whitespace-nowrap cursor-pointer ${
                              meta.nextStatus === 'entregado'
                                ? 'bg-[#17b77a] text-[#020e0c] hover:bg-[#23faa9]'
                                : 'bg-[#14b8a6] text-[#020e0c] hover:bg-[#30e9d4]'
                            }`}
                          >
                            {meta.nextStatus === 'alistando' && <Snowflake className="h-4 w-4" />}
                            {meta.nextStatus === 'en_camino' && <Truck className="h-4 w-4" />}
                            {meta.nextStatus === 'entregado' && <Check className="h-4 w-4" />}
                            <span>{meta.actionLabel}</span>
                          </button>
                        ) : (
                          <div className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#17b77a]/45 bg-[#17b77a]/12 px-4 text-xs font-bold text-[#23faa9]">
                            <Check className="h-4 w-4" />
                            <span>Entregado</span>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => onInspectOrderInClient(order.id)}
                          className="glass-surface min-h-[40px] rounded-xl px-3 text-xs font-semibold text-[#a0a0a7] hover:text-[#f4f4f5] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Ver seguimiento cliente
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      ) : (
        /* Fast Inventory Management */
        <div className="glass-surface relative overflow-hidden rounded-3xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-[#0f0f10]/60 text-xs font-semibold text-[#a0a0a7]">
                  <th className="py-3.5 pl-5 pr-3">Producto</th>
                  <th className="px-3 py-3.5">SKU</th>
                  <th className="px-3 py-3.5">Precio actual (COP)</th>
                  <th className="px-3 py-3.5">Editar precio</th>
                  <th className="py-3.5 pl-3 pr-5 text-right">Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {products.map((product) => {
                  const draftValue = priceDrafts[product.id] ?? String(product.price);
                  const numericDraft = Number(draftValue.replace(/[^\d]/g, ''));
                  const hasChanged = numericDraft !== product.price && numericDraft >= 1000;
                  const justSaved = savedNoticeId === product.id;

                  return (
                    <tr key={product.id} className="hover:bg-white/[0.03] transition-colors">
                      <td className="py-3.5 pl-5 pr-3">
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-14 shrink-0 overflow-hidden rounded-xl bg-[#0f0f10]">
                            <SafeImage
                              src={product.image}
                              alt={product.name}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-[#f4f4f5] truncate max-w-[230px]">
                              {product.name}
                            </div>
                            <div className="flex items-center gap-2 text-xs text-[#a0a0a7]">
                              <span>{product.presentation}</span>
                              {product.lowStockUnits && product.inStock && (
                                <span className="inline-flex items-center gap-1 font-semibold text-[#ef1a1a]">
                                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                                  Quedan {product.lowStockUnits}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5 font-mono text-xs text-[#a0a0a7]">
                        {product.sku}
                      </td>
                      <td className="px-3 py-3.5 font-bold text-[#f4f4f5] tabular-nums">
                        {formatCOP(product.price)}
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            aria-label={`Precio para ${product.name}`}
                            value={draftValue}
                            onChange={(e) =>
                              setPriceDrafts((prev) => ({
                                ...prev,
                                [product.id]: e.target.value,
                              }))
                            }
                            className="w-28 min-h-[40px] rounded-xl border border-white/15 bg-[#0f0f10]/85 px-2.5 text-xs text-[#f4f4f5] tabular-nums focus:border-[#30e9d4] focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={!hasChanged && !justSaved}
                            onClick={() => handleSavePrice(product)}
                            className={`min-h-[40px] rounded-xl px-3.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed ${
                              justSaved
                                ? 'bg-[#17b77a]/25 text-[#23faa9]'
                                : hasChanged
                                ? 'bg-[#14b8a6] text-[#020e0c] hover:bg-[#30e9d4]'
                                : 'bg-white/5 text-zinc-500'
                            }`}
                          >
                            {justSaved ? 'Guardado' : 'Aplicar'}
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right">
                        <button
                          type="button"
                          onClick={() => onToggleProductStock(product.id)}
                          className={`inline-flex min-h-[40px] items-center justify-center rounded-xl border px-3.5 text-xs font-bold transition-all active:scale-[0.97] whitespace-nowrap cursor-pointer ${
                            product.inStock
                              ? 'border-[#17b77a]/45 bg-[#17b77a]/15 text-[#23faa9] hover:bg-[#17b77a]/25'
                              : 'border-[#ef1a1a]/45 bg-[#ef1a1a]/15 text-[#ef1a1a] hover:bg-[#ef1a1a]/25'
                          }`}
                        >
                          {product.inStock ? 'En stock' : 'Agotado'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
