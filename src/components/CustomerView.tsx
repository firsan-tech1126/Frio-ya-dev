import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  MapPin,
  Package,
  Search,
  ShieldAlert,
  ShoppingBag,
  X,
} from 'lucide-react';
import { STATIC_PREVIEW_MODE } from '../config/appMode';
import { CATEGORIES, ORDER_STATUS_META } from '../data/catalog';
import type { CartItem, CategoryId, Order, Product, ViewMode, Zone } from '../types/store';
import { BUILD_VERSION_INFO } from '../generated/versionInfo';
import { formatCOP } from '../utils/format';
import { formatVersionBadge } from '../utils/versioning';
import { HeroCarnavalCarousel } from './HeroCarnavalCarousel';
import { ProductCard } from './ProductCard';
import { ViewModeSwitcher } from './ViewModeSwitcher';

interface CustomerViewProps {
  ageVerified: boolean;
  selectedZone: Zone;
  savedAddress: string;
  products: Product[];
  cart: CartItem[];
  cartItemCount: number;
  cartTotal: number;
  activeOrder: Order | null;
  onOpenAgeGate: () => void;
  onOpenZoneModal: () => void;
  onAddToCart: (productId: string, withReturnable: boolean) => void;
  onUpdateCartQty: (productId: string, withReturnable: boolean, delta: number) => void;
  onOpenCart: () => void;
  onOpenTracking: () => void;
  viewMode: ViewMode;
  pendingOrdersCount: number;
  onChangeViewMode: (mode: ViewMode) => void;
}

export const CustomerView: React.FC<CustomerViewProps> = ({
  ageVerified,
  selectedZone,
  savedAddress,
  products,
  cart,
  cartItemCount,
  cartTotal,
  activeOrder,
  onOpenAgeGate,
  onOpenZoneModal,
  onAddToCart,
  onUpdateCartQty,
  onOpenCart,
  onOpenTracking,
  viewMode,
  pendingOrdersCount,
  onChangeViewMode,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('todos');
  const [query, setQuery] = useState('');

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === 'todos' || product.category === selectedCategory;
      const matchesQuery =
        !normalizedQuery ||
        product.name.toLowerCase().includes(normalizedQuery) ||
        product.description.toLowerCase().includes(normalizedQuery) ||
        product.presentation.toLowerCase().includes(normalizedQuery);
      return matchesCategory && matchesQuery;
    });
  }, [products, selectedCategory, query]);

  const scrollToCatalog = () => {
    if (STATIC_PREVIEW_MODE) return;
    document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="relative pb-28 md:pb-16 overflow-x-clip">
      {/* Ambient Radial Halos behind Hero (non-invasive Liquid Glass atmosphere) */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[560px] overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="absolute -top-24 -left-20 h-[440px] w-[440px] rounded-full opacity-12 blur-3xl"
          style={{ background: 'radial-gradient(circle, #14b8a6 0%, transparent 70%)' }}
        />
        <div
          className="absolute top-10 -right-20 h-[420px] w-[420px] rounded-full opacity-10 blur-3xl"
          style={{ background: 'radial-gradient(circle, #ff6800 0%, transparent 70%)' }}
        />
      </div>

      {/* Discreet +18 & Coverage Sub-bar */}
      <div className="relative border-b border-white/10 bg-[#0f0f10]/70 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6 lg:px-8 py-2.5">
          <button
            type="button"
            onClick={() => {
              if (STATIC_PREVIEW_MODE) return;
              onOpenZoneModal();
            }}
            aria-disabled={STATIC_PREVIEW_MODE || undefined}
            tabIndex={STATIC_PREVIEW_MODE ? -1 : undefined}
            className={`flex min-w-0 items-center gap-2 text-left text-xs sm:text-sm text-[#f4f4f5] transition-colors ${
              STATIC_PREVIEW_MODE ? 'cursor-default' : 'hover:text-[#30e9d4] cursor-pointer'
            }`}
          >
            <MapPin className="h-4 w-4 text-[#30e9d4] shrink-0" aria-hidden="true" />
            <span className="truncate max-w-[195px] sm:max-w-md font-semibold">
              {selectedZone.name} · {savedAddress}
            </span>
            <span className="text-[#23faa9] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#17b77a]" aria-hidden="true" />
              <span className="hidden sm:inline">En cobertura</span>
            </span>
          </button>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#30e9d4] whitespace-nowrap">
              <Clock className="h-3.5 w-3.5 text-[#14b8a6]" aria-hidden="true" />
              Entrega helada en {selectedZone.etaMin}-{selectedZone.etaMax} min
            </span>
            <button
              type="button"
              onClick={() => {
                if (STATIC_PREVIEW_MODE) return;
                onOpenAgeGate();
              }}
              aria-disabled={STATIC_PREVIEW_MODE || undefined}
              tabIndex={STATIC_PREVIEW_MODE ? -1 : undefined}
              className={`inline-flex items-center gap-1.5 rounded-full border border-[#ef1a1a]/45 bg-[#ef1a1a]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#f4f4f5] transition-colors whitespace-nowrap shrink-0 ${
                STATIC_PREVIEW_MODE ? 'cursor-default' : 'hover:bg-[#ef1a1a]/20 cursor-pointer'
              }`}
            >
              <ShieldAlert className="h-3 w-3 text-[#ef1a1a]" aria-hidden="true" />
              <span className="text-[#ef1a1a]">+18</span>
              <span>{ageVerified ? 'Verificado' : 'Demo verificación'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Hero Carnaval de Barranquilla con carrusel animado */}
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7">
        <HeroCarnavalCarousel
          onOrderClick={scrollToCatalog}
          deliveryFeeLabel={formatCOP(selectedZone.deliveryFee)}
          etaLabel={`${selectedZone.etaMin}–${selectedZone.etaMax} min`}
        />
      </div>

      {/* Active Order Liquid Tracker Bar */}
      {activeOrder && activeOrder.status !== 'entregado' && (
        <section className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-5">
          <button
            type="button"
            onClick={() => {
              if (STATIC_PREVIEW_MODE) return;
              onOpenTracking();
            }}
            aria-disabled={STATIC_PREVIEW_MODE || undefined}
            tabIndex={STATIC_PREVIEW_MODE ? -1 : undefined}
            className={`glass-surface flex w-full items-center justify-between gap-4 rounded-2xl border-[#14b8a6]/40 bg-[#020e0c]/60 px-4 sm:px-5 py-3.5 text-left transition-all ${
              STATIC_PREVIEW_MODE
                ? 'cursor-default'
                : 'hover:border-[#30e9d4]/60 active:scale-[0.99] cursor-pointer'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#14b8a6]/15 border border-[#30e9d4]/30">
                <Package className="h-5 w-5 text-[#30e9d4]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-[#f4f4f5] truncate">
                  Pedido {activeOrder.id}:{' '}
                  <span className="text-[#30e9d4]">
                    {ORDER_STATUS_META[activeOrder.status].label}
                  </span>
                </div>
                <div className="text-xs text-[#a0a0a7] truncate">
                  {activeOrder.zoneName} · Estimado {activeOrder.etaLabel}
                </div>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#30e9d4] whitespace-nowrap shrink-0">
              Seguir
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </button>
        </section>
      )}

      {/* Search + Category Chips */}
      <section
        id="catalogo"
        className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 space-y-5"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative w-full md:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a0a0a7]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={STATIC_PREVIEW_MODE ? '' : query}
              readOnly={STATIC_PREVIEW_MODE}
              aria-readonly={STATIC_PREVIEW_MODE || undefined}
              tabIndex={STATIC_PREVIEW_MODE ? -1 : undefined}
              onChange={(e) => {
                if (STATIC_PREVIEW_MODE) return;
                setQuery(e.target.value);
              }}
              placeholder="Buscar cervezas, ron, hielo..."
              aria-label="Buscar productos"
              className={`glass-surface w-full min-h-[46px] rounded-2xl pl-10 pr-10 text-sm text-[#f4f4f5] placeholder:text-[#a0a0a7] focus:border-[#30e9d4]/60 focus:outline-none ${
                STATIC_PREVIEW_MODE ? 'cursor-default' : ''
              }`}
            />
            {!STATIC_PREVIEW_MODE && query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#a0a0a7] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Filtrar por categoría"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 md:pb-0"
          >
            {CATEGORIES.map((category) => {
              const active = selectedCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-disabled={STATIC_PREVIEW_MODE || undefined}
                  tabIndex={STATIC_PREVIEW_MODE ? -1 : undefined}
                  onClick={() => {
                    if (STATIC_PREVIEW_MODE) return;
                    setSelectedCategory(category.id);
                  }}
                  className={`min-h-[44px] rounded-full border px-4 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-all duration-200 ${
                    STATIC_PREVIEW_MODE ? 'cursor-default' : 'active:scale-[0.97] cursor-pointer'
                  } ${
                    active
                      ? category.id === 'combos'
                        ? 'border-[#f59e0b]/70 bg-[#f59e0b]/20 text-[#f59e0b]'
                        : category.id === 'retornables'
                        ? 'border-[#17b77a]/70 bg-[#17b77a]/20 text-[#23faa9]'
                        : 'border-[#30e9d4]/70 bg-[#14b8a6]/20 text-[#30e9d4]'
                      : 'border-white/10 bg-[#1d1d20]/50 text-[#a0a0a7] hover:border-white/25 hover:text-[#f4f4f5]'
                  }`}
                >
                  {category.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Section Heading */}
        <div className="flex items-baseline justify-between gap-4 border-b border-white/10 pb-3">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#f4f4f5]">
            {CATEGORIES.find((c) => c.id === selectedCategory)?.label ?? 'Catálogo frío'}
          </h2>
          <span className="text-xs text-[#a0a0a7] tabular-nums shrink-0">
            {filteredProducts.length}{' '}
            {filteredProducts.length === 1 ? 'referencia' : 'referencias'}
          </span>
        </div>

        {/* Uniform Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="glass-surface rounded-3xl py-16 text-center">
            <p className="text-sm text-[#a0a0a7]">
              No encontramos productos para «{query}».
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedCategory('todos');
              }}
              className="glass-surface mt-4 min-h-[44px] rounded-xl px-5 text-xs font-semibold text-[#f4f4f5] hover:border-white/25 cursor-pointer"
            >
              Ver todo el catálogo
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-5">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                cartItems={cart}
                onAdd={onAddToCart}
                onUpdateQty={onUpdateCartQty}
              />
            ))}
          </div>
        )}
      </section>

      {/* Clean Footer */}
      <footer className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-14 border-t border-white/10 pt-8 pb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 text-xs text-[#a0a0a7]">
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
          <span className="font-mono text-[10px] text-[#a0a0a7]">
            <span className="text-[#30e9d4]/90">
              {formatVersionBadge(BUILD_VERSION_INFO.version, BUILD_VERSION_INFO.channel)}
            </span>
          </span>
        </div>
        <ViewModeSwitcher
          viewMode={viewMode}
          onChangeViewMode={onChangeViewMode}
          pendingOrdersCount={pendingOrdersCount}
        />
        <p className="max-w-md leading-relaxed">
          <span className="font-bold text-[#ef1a1a]">+18</span> El exceso de alcohol es perjudicial para la salud. Prohíbese el expendio de bebidas embriagantes a menores de edad.
        </p>
      </footer>

      {/* Floating Pill Cart Bar in Mobile Thumb-Zone with Ambient Halo */}
      {cartItemCount > 0 && (
        <div className="fixed bottom-4 inset-x-4 md:left-auto md:right-8 md:bottom-6 z-30 flex justify-center md:justify-end pointer-events-none">
          <div className="relative pointer-events-auto w-full max-w-md md:w-auto">
            <div
              className="pointer-events-none absolute -inset-2 rounded-full opacity-25 blur-xl"
              style={{ background: 'radial-gradient(circle, #ff6800 0%, #14b8a6 70%, transparent 100%)' }}
              aria-hidden="true"
            />
            <div className="glass-surface-strong relative flex items-center justify-between gap-4 rounded-full p-2 pl-4">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  key={cartItemCount}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#14b8a6]/20 border border-[#30e9d4]/40 text-xs font-extrabold text-[#30e9d4] tabular-nums animate-pop-badge"
                >
                  {cartItemCount}
                </span>
                <div className="leading-tight min-w-0">
                  <div className="text-[11px] text-[#a0a0a7]">Total estimado</div>
                  <div className="text-sm font-extrabold text-[#f4f4f5] tabular-nums">
                    {formatCOP(cartTotal)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenCart}
                className="cta-electric inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                <span>Ver carrito</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
