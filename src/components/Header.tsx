import React from 'react';
import { ShoppingBag } from 'lucide-react';
import { STATIC_PREVIEW_MODE } from '../config/appMode';
import type { ViewMode } from '../types/store';
import { formatCOP } from '../utils/format';

interface HeaderProps {
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  cartItemCount: number;
  cartTotal: number;
  onOpenCart: () => void;
  pendingOrdersCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  viewMode,
  onChangeViewMode,
  cartItemCount,
  cartTotal,
  onOpenCart,
  pendingOrdersCount,
}) => {
  return (
    <header className="glass-concert-header z-30 h-15">
      {/* Dynamic Concert-Lights Reflections Refracted Inside the Frosted Glass */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="concert-beam-a absolute -top-10 left-0 h-28 w-56 rounded-full blur-2xl"
          style={{
            background:
              'radial-gradient(circle, rgba(255,107,0,0.42) 0%, rgba(250,204,21,0.22) 50%, transparent 75%)',
          }}
        />
        <div
          className="concert-beam-b absolute -top-10 left-1/4 h-28 w-64 rounded-full blur-2xl"
          style={{
            background:
              'radial-gradient(circle, rgba(6,182,212,0.45) 0%, rgba(34,197,94,0.2) 55%, transparent 78%)',
          }}
        />
        <div
          className="concert-beam-c absolute -bottom-10 right-1/4 h-28 w-60 rounded-full blur-2xl"
          style={{
            background:
              'radial-gradient(circle, rgba(236,72,153,0.42) 0%, rgba(168,85,247,0.22) 55%, transparent 78%)',
          }}
        />
        {/* Subtle neon edge refraction along the bottom glass rim */}
        <div
          className="cta-carnaval-wrap absolute bottom-0 inset-x-0 h-[1.5px] opacity-65"
        />
      </div>

      <div className="relative z-10 mx-auto flex h-full max-w-7xl items-center justify-between gap-2 sm:gap-8 px-3 sm:px-6 lg:px-8">
        {/* Zone 1: Official FrioYa visual logo */}
        <button
          type="button"
          onClick={() => {
            if (STATIC_PREVIEW_MODE) return;
            onChangeViewMode('cliente');
          }}
          aria-disabled={STATIC_PREVIEW_MODE || undefined}
          tabIndex={STATIC_PREVIEW_MODE ? -1 : undefined}
          aria-label="FrioYa — Inicio"
          className={`group inline-flex items-center whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#30e9d4] rounded-xl transition-transform duration-200 ${
            STATIC_PREVIEW_MODE
              ? 'cursor-default'
              : 'cursor-pointer hover:scale-[1.04] active:scale-[0.96]'
          }`}
        >
          <img
            src="/assets/aistudio/frioya_logo_oficial_transparente_ead27db9.png"
            alt="FrioYa — Licorería y Punto Frío Exprés"
            className="h-9 sm:h-11 w-auto object-contain select-none drop-shadow-[0_0_14px_rgba(48,233,212,0.4)]"
          />
        </button>

        {/* Zone 2: Discrete Liquid Glass view switcher */}
        <div
          role="tablist"
          aria-label="Cambiar vista de demostración"
          className="glass-surface flex items-center rounded-xl p-1 shrink-0 border-white/15 bg-[#12151C]/55"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'cliente'}
            aria-disabled={STATIC_PREVIEW_MODE || undefined}
            tabIndex={STATIC_PREVIEW_MODE ? -1 : undefined}
            onClick={() => {
              if (STATIC_PREVIEW_MODE) return;
              onChangeViewMode('cliente');
            }}
            className={`min-h-[34px] rounded-lg px-2.5 sm:px-3.5 text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-200 ${
              STATIC_PREVIEW_MODE ? 'cursor-default' : 'active:scale-[0.98] cursor-pointer'
            } ${
              viewMode === 'cliente'
                ? 'bg-white/18 text-[#f4f4f5] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.28)]'
                : 'text-[#c2c2c9] hover:text-[#f4f4f5]'
            }`}
          >
            Vista Cliente
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'tienda'}
            aria-disabled={STATIC_PREVIEW_MODE || undefined}
            tabIndex={STATIC_PREVIEW_MODE ? -1 : undefined}
            onClick={() => {
              if (STATIC_PREVIEW_MODE) return;
              onChangeViewMode('tienda');
            }}
            className={`min-h-[34px] rounded-lg px-2.5 sm:px-3.5 text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-200 ${
              STATIC_PREVIEW_MODE ? 'cursor-default' : 'active:scale-[0.98] cursor-pointer'
            } ${
              viewMode === 'tienda'
                ? 'bg-white/18 text-[#f4f4f5] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.28)]'
                : 'text-[#c2c2c9] hover:text-[#f4f4f5]'
            }`}
          >
            Panel Tienda
            {pendingOrdersCount > 0 && (
              <span
                className={`ml-1 font-mono text-[11px] tabular-nums ${
                  viewMode === 'tienda' ? 'text-[#30e9d4]' : 'text-[#06B6D4]'
                }`}
              >
                ({pendingOrdersCount})
              </span>
            )}
          </button>
        </div>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          {viewMode === 'cliente' ? (
            <button
              type="button"
              onClick={() => {
                if (STATIC_PREVIEW_MODE) return;
                onOpenCart();
              }}
              aria-disabled={STATIC_PREVIEW_MODE || undefined}
              tabIndex={STATIC_PREVIEW_MODE ? -1 : undefined}
              aria-label={`Ver carrito con ${cartItemCount} productos`}
              className={`cta-electric inline-flex min-h-[40px] items-center justify-center gap-1.5 sm:gap-2 rounded-xl px-2.5 sm:px-4 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff6800] ${
                STATIC_PREVIEW_MODE ? 'cursor-default' : 'cursor-pointer'
              }`}
            >
              <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span key={cartItemCount} className="tabular-nums animate-pop-badge">
                {cartItemCount}
              </span>
              <span className="hidden sm:inline text-white/50" aria-hidden="true">
                ·
              </span>
              <span className="hidden sm:inline tabular-nums">
                {cartItemCount > 0 ? formatCOP(cartTotal) : 'Ver carrito'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (STATIC_PREVIEW_MODE) return;
                onChangeViewMode('cliente');
              }}
              aria-disabled={STATIC_PREVIEW_MODE || undefined}
              tabIndex={STATIC_PREVIEW_MODE ? -1 : undefined}
              className={`glass-surface hidden sm:inline-flex min-h-[40px] items-center justify-center rounded-xl px-4 text-xs font-semibold text-[#f4f4f5] hover:border-[#30e9d4]/50 transition-all whitespace-nowrap shrink-0 ${
                STATIC_PREVIEW_MODE ? 'cursor-default' : 'active:scale-[0.98] cursor-pointer'
              }`}
            >
              Ir a Vista Cliente
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
