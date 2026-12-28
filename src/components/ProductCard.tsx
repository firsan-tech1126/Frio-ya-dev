import React, { useState } from 'react';
import { AlertTriangle, Minus, Plus, RotateCcw, Snowflake, Star } from 'lucide-react';
import { STATIC_PREVIEW_MODE } from '../config/appMode';
import type { CartItem, Product } from '../types/store';
import { formatCOP } from '../utils/format';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
  cartItems: CartItem[];
  onAdd: (productId: string, withReturnable: boolean) => void;
  onUpdateQty: (productId: string, withReturnable: boolean, delta: number) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  cartItems,
  onAdd,
  onUpdateQty,
}) => {
  const [withReturnable, setWithReturnable] = useState(product.isReturnable);

  const effectiveReturnable = product.isReturnable ? withReturnable : false;
  const displayPrice = effectiveReturnable
    ? Math.max(0, product.price - product.returnableDiscount)
    : product.price;

  const returnablePct =
    product.isReturnable && product.price > 0
      ? Math.round((product.returnableDiscount / product.price) * 100)
      : 0;

  const matchingCartItem = cartItems.find(
    (item) =>
      item.productId === product.id && item.withReturnable === effectiveReturnable
  );
  const otherVariantQty =
    cartItems.find(
      (item) =>
        item.productId === product.id && item.withReturnable !== effectiveReturnable
    )?.quantity ?? 0;
  const qtyInCart = matchingCartItem?.quantity ?? 0;

  const handleIncrement = () => {
    if (STATIC_PREVIEW_MODE || !product.inStock || qtyInCart >= 99) return;
    if (qtyInCart === 0) {
      onAdd(product.id, effectiveReturnable);
    } else {
      onUpdateQty(product.id, effectiveReturnable, 1);
    }
  };

  const handleDecrement = () => {
    if (STATIC_PREVIEW_MODE || !product.inStock || qtyInCart <= 0) return;
    onUpdateQty(product.id, effectiveReturnable, -1);
  };

  return (
    <article
      className={`glass-product-card group flex items-stretch gap-3.5 sm:gap-4 rounded-3xl p-3 sm:p-3.5 ${
        product.inStock ? '' : 'opacity-60'
      }`}
    >
      {/* Left: Square Rounded Thumbnail (inspired by reference card) */}
      <div className="relative h-28 w-28 sm:h-32 sm:w-32 shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-[#0f0f10]">
        <SafeImage
          src={product.image}
          alt={product.name}
          fallbackTitle={product.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.06]"
        />

        {/* Subtle inner gradient for badge legibility */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15"
          aria-hidden="true"
        />

        {/* Top-right Emerald Discount Badge (like reference "25%" capsule) */}
        {product.inStock && effectiveReturnable && returnablePct > 0 ? (
          <span className="absolute top-2 right-2 rounded-full bg-[#17b77a] px-2.5 py-0.5 text-[11px] font-extrabold text-[#051810] shadow-md tabular-nums">
            -{returnablePct}%
          </span>
        ) : product.inStock && product.isStar ? (
          <span className="absolute top-2 right-2 inline-flex items-center gap-0.5 rounded-full bg-[#f59e0b] px-2 py-0.5 text-[10px] font-extrabold text-[#0f0f10] shadow-md">
            <Star className="h-2.5 w-2.5 fill-[#0f0f10]" aria-hidden="true" />
            <span>Top</span>
          </span>
        ) : null}

        {/* Bottom-left Cold 2°C Badge */}
        {product.isCold && product.inStock && (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full border border-[#30e9d4]/35 bg-[#020e0c]/85 px-2 py-0.5 text-[10px] font-bold text-[#30e9d4] backdrop-blur-md">
            <Snowflake className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
            <span>{product.coldTemp ?? '2°C'}</span>
          </span>
        )}

        {!product.inStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0f0f10]/75 backdrop-blur-xs">
            <span className="text-[11px] font-bold text-[#f4f4f5]">Agotado</span>
          </div>
        )}
      </div>

      {/* Right: Info, Price & Compact Stepper */}
      <div className="flex flex-1 min-w-0 flex-col justify-between py-0.5">
        <div>
          <h3 className="text-[15px] sm:text-base font-extrabold leading-snug text-[#f4f4f5] line-clamp-2">
            {product.name}
          </h3>

          {/* Single clean metadata line: Presentation - Discount / Urgency */}
          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
            <span className="text-[#a0a0a7] truncate">{product.presentation}</span>
            {product.isReturnable && (
              <>
                <span aria-hidden="true" className="text-zinc-600">
                  -
                </span>
                <span className="font-bold text-[#23faa9] whitespace-nowrap">
                  {effectiveReturnable
                    ? `${returnablePct}% Off Ret.`
                    : `Ahorra ${formatCOP(product.returnableDiscount)}`}
                </span>
              </>
            )}
          </div>

          {/* Low stock alert */}
          {product.inStock && product.lowStockUnits && product.lowStockUnits <= 3 && (
            <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#ef1a1a]">
              <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Últimas {product.lowStockUnits} unid.</span>
            </div>
          )}

          {/* Compact Returnable Toggle Pill */}
          {product.isReturnable && (
            <button
              type="button"
              disabled={!product.inStock}
              aria-disabled={STATIC_PREVIEW_MODE || !product.inStock || undefined}
              tabIndex={STATIC_PREVIEW_MODE ? -1 : undefined}
              onClick={() => {
                if (STATIC_PREVIEW_MODE) return;
                setWithReturnable((prev) => !prev);
              }}
              aria-pressed={withReturnable}
              className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors disabled:cursor-not-allowed ${
                STATIC_PREVIEW_MODE ? 'cursor-default' : 'cursor-pointer'
              } ${
                withReturnable
                  ? 'border-[#17b77a]/55 bg-[#17b77a]/15 text-[#23faa9]'
                  : 'border-white/15 bg-white/5 text-[#a0a0a7] hover:text-[#f4f4f5]'
              }`}
            >
              <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{withReturnable ? 'Con retornable' : 'Sin retornable'}</span>
            </button>
          )}
          {product.isReturnable && otherVariantQty > 0 && (
            <span className="ml-2 inline-block text-[10px] font-semibold text-[#30e9d4]/90 tabular-nums">
              +{otherVariantQty} {withReturnable ? 'sin ret.' : 'con ret.'}
            </span>
          )}
        </div>

        {/* Price + Circular Stepper (- [0] +) */}
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-lg sm:text-xl font-extrabold text-[#f4f4f5] tabular-nums leading-none">
                {formatCOP(displayPrice)}
              </span>
              {effectiveReturnable && (
                <span className="text-[11px] text-[#a0a0a7] line-through tabular-nums">
                  {formatCOP(product.price)}
                </span>
              )}
            </div>
          </div>

          {!product.inStock ? (
            <span className="rounded-xl border border-white/10 px-3 py-1.5 text-xs font-semibold text-zinc-500 shrink-0">
              Agotado
            </span>
          ) : (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={!STATIC_PREVIEW_MODE && qtyInCart === 0}
                aria-disabled={STATIC_PREVIEW_MODE || qtyInCart === 0 || undefined}
                tabIndex={STATIC_PREVIEW_MODE ? -1 : undefined}
                aria-label={`Quitar una unidad de ${product.name}`}
                onClick={handleDecrement}
                className={`flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/5 text-[#f4f4f5] transition-all ${
                  STATIC_PREVIEW_MODE
                    ? 'opacity-50 cursor-default'
                    : 'hover:border-[#ff8f42]/70 hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed active:scale-90 cursor-pointer'
                }`}
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <span
                aria-live="polite"
                className={`flex h-9 min-w-[40px] items-center justify-center rounded-xl border px-2 text-sm font-extrabold tabular-nums transition-colors ${
                  qtyInCart > 0
                    ? 'border-[#30e9d4]/50 bg-[#14b8a6]/20 text-[#30e9d4]'
                    : 'border-white/15 bg-white/8 text-[#f4f4f5]'
                }`}
              >
                {qtyInCart}
              </span>

              <button
                type="button"
                disabled={!STATIC_PREVIEW_MODE && qtyInCart >= 99}
                aria-disabled={STATIC_PREVIEW_MODE || qtyInCart >= 99 || undefined}
                tabIndex={STATIC_PREVIEW_MODE ? -1 : undefined}
                aria-label={`Agregar una unidad de ${product.name}`}
                onClick={handleIncrement}
                className={`flex h-9 w-9 items-center justify-center rounded-full border border-[#ff8f42] bg-[#ff6800]/15 text-[#ff8f42] transition-all shadow-[0_0_12px_rgba(255,104,0,0.22)] ${
                  STATIC_PREVIEW_MODE
                    ? 'cursor-default'
                    : 'hover:bg-[#ff6800] hover:text-[#0f0f10] disabled:opacity-40 disabled:cursor-not-allowed active:scale-90 cursor-pointer'
                }`}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};
