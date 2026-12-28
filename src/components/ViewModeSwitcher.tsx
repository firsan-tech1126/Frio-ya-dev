import React from 'react';
import { ArrowLeft, Lock } from 'lucide-react';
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
  if (viewMode === 'tienda') {
    return (
      <div className="inline-flex items-center self-start sm:self-auto shrink-0">
        <button
          type="button"
          aria-disabled={STATIC_PREVIEW_MODE || undefined}
          tabIndex={STATIC_PREVIEW_MODE ? -1 : undefined}
          onClick={() => {
            if (STATIC_PREVIEW_MODE) return;
            onChangeViewMode('cliente');
          }}
          className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-[11px] font-medium text-[#a0a0a7] transition-colors whitespace-nowrap shrink-0 ${
            STATIC_PREVIEW_MODE
              ? 'cursor-default'
              : 'hover:border-white/20 hover:text-[#f4f4f5] cursor-pointer'
          }`}
        >
          <ArrowLeft className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>Volver a tienda</span>
        </button>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center self-start sm:self-auto shrink-0">
      <button
        type="button"
        aria-label="Acceso administrativo"
        aria-disabled={STATIC_PREVIEW_MODE || undefined}
        tabIndex={STATIC_PREVIEW_MODE ? -1 : undefined}
        onClick={() => {
          if (STATIC_PREVIEW_MODE) return;
          onChangeViewMode('tienda');
        }}
        className={`group inline-flex min-h-[30px] items-center gap-1.5 rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 text-[11px] font-medium tracking-wide text-[#71717a] transition-all duration-200 whitespace-nowrap shrink-0 ${
          STATIC_PREVIEW_MODE
            ? 'cursor-default'
            : 'hover:border-[#30e9d4]/30 hover:bg-white/[0.05] hover:text-[#d4d4d8] cursor-pointer'
        }`}
      >
        <Lock
          className="h-3 w-3 text-[#71717a]/80 transition-colors group-hover:text-[#30e9d4]/80 shrink-0"
          aria-hidden="true"
        />
        <span>Admin</span>
        {!STATIC_PREVIEW_MODE && pendingOrdersCount > 0 && (
          <span
            className="h-1.5 w-1.5 rounded-full bg-[#30e9d4]/80 shrink-0"
            aria-hidden="true"
          />
        )}
      </button>
    </div>
  );
};
