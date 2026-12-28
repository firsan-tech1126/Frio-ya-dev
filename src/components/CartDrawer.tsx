import React, { useEffect } from 'react';
import { Minus, Plus, RotateCcw, ShoppingBag, Truck, X } from 'lucide-react';
import { FREE_DELIVERY_THRESHOLD } from '../data/catalog';
import type { Product, Zone } from '../types/store';
import { formatCOP } from '../utils/format';
import { SafeImage } from './SafeImage';

interface CartDetailedItem {
  productId: string;
  quantity: number;
  withReturnable: boolean;
  product: Product;
  unitPrice: number;
  lineTotal: number;
  lineSavings: number;
  emptyBottles: number;
}

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  detailed: CartDetailedItem[];
  allProducts: Product[];
  subtotal: number;
  returnableSavings: number;
  emptyBottlesTotal: number;
  deliveryFee: number;
  total: number;
  qualifiesFreeDelivery: boolean;
  remainingForFreeDelivery: number;
  selectedZone: Zone;
  onUpdateQty: (productId: string, withReturnable: boolean, delta: number) => void;
  onToggleReturnable: (productId: string, currentWithReturnable: boolean) => void;
  onQuickAdd: (productId: string) => void;
  onProceedCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  detailed,
  allProducts,
  subtotal,
  returnableSavings,
  emptyBottlesTotal,
  deliveryFee,
  total,
  qualifiesFreeDelivery,
  remainingForFreeDelivery,
  selectedZone,
  onUpdateQty,
  onToggleReturnable,
  onQuickAdd,
  onProceedCheckout,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const cartIds = new Set(detailed.map((item) => item.productId));
  const crossSellProducts = allProducts.filter(
    (product) => product.crossSell && product.inStock && !cartIds.has(product.id)
  );

  const progressPct =
    FREE_DELIVERY_THRESHOLD > 0
      ? Math.max(0, Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100))
      : 100;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-end sm:flex-row sm:items-stretch sm:justify-end bg-black/75 backdrop-blur-md animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      <div
        className="flex-1 cursor-pointer"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="glass-surface-strong relative flex max-h-[88dvh] sm:max-h-none sm:h-full w-full sm:max-w-md flex-col rounded-t-3xl sm:rounded-none sm:border-y-0 sm:border-r-0 text-[#f4f4f5] animate-sheet-up sm:animate-drawer-left overflow-hidden">
        {/* Grab handle on mobile */}
        <div className="flex justify-center pt-2.5 sm:hidden shrink-0" aria-hidden="true">
          <span className="h-1.5 w-10 rounded-full bg-white/20" />
        </div>

        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 shrink-0">
          <div>
            <h2 id="cart-drawer-title" className="text-lg font-extrabold">
              Tu carrito
            </h2>
            <p className="text-xs text-[#30e9d4] font-medium">
              {selectedZone.name} · Entrega helada en {selectedZone.etaMin}-{selectedZone.etaMax} min
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar carrito"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[#a0a0a7] hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 space-y-6">
          {detailed.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <div className="glass-surface mb-4 flex h-14 w-14 items-center justify-center rounded-2xl">
                <ShoppingBag className="h-6 w-6 text-[#30e9d4]" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-[#f4f4f5]">
                Tu carrito está vacío
              </h3>
              <p className="mt-1 max-w-xs text-sm text-[#a0a0a7]">
                Agrega cervezas bien frías, retornables o combos de ocasión y recíbelos en menos de 35 minutos.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="cta-electric mt-6 min-h-[46px] rounded-xl px-6 text-sm font-bold cursor-pointer"
              >
                Explorar catálogo frío
              </button>
            </div>
          ) : (
            <>
              {/* Free delivery progress bar in Ice Turquoise */}
              <div className="rounded-2xl border border-[#14b8a6]/30 bg-[#020e0c]/75 p-3.5">
                <div className="flex items-center gap-2 text-xs text-[#f4f4f5]">
                  <Truck className="h-4 w-4 text-[#30e9d4] shrink-0" aria-hidden="true" />
                  {qualifiesFreeDelivery ? (
                    <span className="font-semibold text-[#23faa9]">
                      ¡Domicilio gratis desbloqueado en este pedido!
                    </span>
                  ) : (
                    <span>
                      Faltan{' '}
                      <strong className="font-bold text-[#30e9d4] tabular-nums">
                        {formatCOP(remainingForFreeDelivery)}
                      </strong>{' '}
                      para domicilio gratis
                    </span>
                  )}
                </div>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      qualifiesFreeDelivery ? 'bg-[#17b77a]' : 'bg-[#14b8a6]'
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              {/* Cart line items */}
              <ul className="divide-y divide-white/10">
                {detailed.map((item) => (
                  <li
                    key={`${item.productId}-${item.withReturnable ? 'ret' : 'std'}`}
                    className="py-4 first:pt-0"
                  >
                    <div className="flex gap-3.5">
                      <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-[#0f0f10]">
                        <SafeImage
                          src={item.product.image}
                          alt={item.product.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-[#f4f4f5] leading-snug">
                            {item.product.name}
                          </h3>
                          <span className="text-sm font-bold text-[#f4f4f5] tabular-nums shrink-0">
                            {formatCOP(item.lineTotal)}
                          </span>
                        </div>
                        <p className="text-xs text-[#a0a0a7] mt-0.5">
                          {item.product.presentation}
                        </p>

                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center rounded-xl border border-white/15 bg-[#0f0f10]/80">
                            <button
                              type="button"
                              aria-label={`Reducir cantidad de ${item.product.name}`}
                              onClick={() =>
                                onUpdateQty(item.productId, item.withReturnable, -1)
                              }
                              className="flex h-10 w-10 items-center justify-center text-[#a0a0a7] hover:text-white cursor-pointer"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-[24px] text-center text-xs font-bold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={item.quantity >= 99}
                              aria-label={`Aumentar cantidad de ${item.product.name}`}
                              onClick={() =>
                                onUpdateQty(item.productId, item.withReturnable, 1)
                              }
                              className="flex h-10 w-10 items-center justify-center text-[#a0a0a7] hover:text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {item.product.isReturnable && (
                            <button
                              type="button"
                              onClick={() =>
                                onToggleReturnable(item.productId, item.withReturnable)
                              }
                              className={`inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                                item.withReturnable
                                  ? 'text-[#23faa9]'
                                  : 'text-[#a0a0a7] hover:text-[#f4f4f5]'
                              }`}
                            >
                              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>
                                {item.withReturnable
                                  ? 'Con retornable'
                                  : 'Usar retornable'}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Emerald Mint returnable collection notice */}
              {emptyBottlesTotal > 0 && (
                <div className="rounded-2xl border border-[#17b77a]/40 bg-[#17b77a]/10 p-3.5 text-xs leading-relaxed text-[#f4f4f5]">
                  <div className="flex items-start gap-2.5">
                    <RotateCcw className="h-4 w-4 text-[#23faa9] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <strong className="font-bold text-[#23faa9]">
                        Envases retornables:
                      </strong>{' '}
                      Ten listos{' '}
                      <strong className="tabular-nums text-white">
                        {emptyBottlesTotal} envases vacíos
                      </strong>{' '}
                      para el domiciliario y conserva tu ahorro de{' '}
                      <strong className="tabular-nums text-[#23faa9]">
                        {formatCOP(returnableSavings)}
                      </strong>
                      .
                    </div>
                  </div>
                </div>
              )}

              {/* Automatic Cross-Sell Section */}
              {crossSellProducts.length > 0 && (
                <div className="border-t border-white/10 pt-5">
                  <h3 className="text-sm font-bold text-[#f4f4f5]">
                    Completa tu parche
                  </h3>
                  <p className="text-xs text-[#a0a0a7] mt-0.5">
                    Hielo en cubos, pasabocas y vasos en un toque
                  </p>
                  <div className="mt-3 space-y-2.5">
                    {crossSellProducts.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0f0f10]/70 p-2.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-12 w-14 shrink-0 overflow-hidden rounded-xl">
                            <SafeImage
                              src={item.image}
                              alt={item.name}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#f4f4f5] truncate">
                              {item.name}
                            </div>
                            <div className="text-xs text-[#a0a0a7] tabular-nums">
                              {formatCOP(item.price)}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onQuickAdd(item.id)}
                          className="cta-electric min-h-[40px] rounded-xl px-3.5 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          + Agregar
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Sticky Footer Summary with subtle radial halo */}
        {detailed.length > 0 && (
          <div className="relative shrink-0 border-t border-white/10 bg-[#0f0f10]/90 px-5 py-4 pb-safe space-y-3 overflow-hidden">
            <div
              className="pointer-events-none absolute -bottom-10 right-0 h-28 w-56 rounded-full opacity-25 blur-2xl"
              style={{ background: 'radial-gradient(circle, #ff6800 0%, transparent 70%)' }}
              aria-hidden="true"
            />
            <dl className="relative space-y-1.5 text-sm">
              <div className="flex justify-between text-[#a0a0a7]">
                <dt>Subtotal</dt>
                <dd className="tabular-nums text-[#f4f4f5]">{formatCOP(subtotal)}</dd>
              </div>
              {returnableSavings > 0 && (
                <div className="flex justify-between text-[#23faa9] text-xs font-semibold">
                  <dt>Ahorro por retornables</dt>
                  <dd className="tabular-nums">− {formatCOP(returnableSavings)}</dd>
                </div>
              )}
              <div className="flex justify-between text-[#a0a0a7]">
                <dt>Domicilio ({selectedZone.name})</dt>
                <dd className="tabular-nums text-[#f4f4f5]">
                  {deliveryFee === 0 ? (
                    <span className="text-[#23faa9] font-semibold">Gratis</span>
                  ) : (
                    formatCOP(deliveryFee)
                  )}
                </dd>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-2 text-base font-extrabold text-[#f4f4f5]">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatCOP(total)}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={onProceedCheckout}
              className="cta-electric relative w-full min-h-[50px] rounded-xl text-sm font-bold cursor-pointer"
            >
              Confirmar pedido · {formatCOP(total)}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
