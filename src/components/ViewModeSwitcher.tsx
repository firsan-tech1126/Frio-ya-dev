import React from 'react';
import { STATIC_PREVIEW_MODE } from '../config/appMode';
import type { ViewMode } from '../types/store';

interface ViewModeSwitcherProps {
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  pendingOrdersCount: number;
}

export const ViewModeSwitcher: React.FC<ViewModeSwitcherProps> = ({
  viewMode,
  onChangeViewMode,
  pendingOrdersCount,
}) => {
  return (
    <div
      role="tablist"
      aria-label="Cambiar vista de demostración"
      className="glass-surface inline-flex items-center self-start sm:self-auto rounded-xl p-1 shrink-0 border-white/15 bg-[#12151C]/55"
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
  );
};
