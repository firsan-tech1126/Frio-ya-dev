import React from 'react';
import { AlertCircle, CheckCircle2, Snowflake, Zap } from 'lucide-react';
import type { ToastMessage } from '../types/store';

interface ToastBannerProps {
  toast: ToastMessage | null;
}

export const ToastBanner: React.FC<ToastBannerProps> = ({ toast }) => {
  if (!toast) return null;

  const toneClasses = {
    electric: 'border-[#ff6800]/40 text-[#f4f4f5]',
    mint: 'border-[#17b77a]/45 text-[#23faa9]',
    ice: 'border-[#14b8a6]/45 text-[#30e9d4]',
    coral: 'border-[#ef1a1a]/45 text-[#f4f4f5]',
  }[toast.tone];

  const Icon =
    toast.tone === 'mint'
      ? CheckCircle2
      : toast.tone === 'ice'
      ? Snowflake
      : toast.tone === 'coral'
      ? AlertCircle
      : Zap;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed top-16 left-1/2 z-50 -translate-x-1/2 px-4 w-full max-w-sm flex justify-center animate-sheet-up"
    >
      <div
        className={`glass-surface-strong flex items-center gap-2.5 rounded-full px-4 py-2.5 text-xs font-semibold shadow-2xl ${toneClasses}`}
      >
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="truncate">{toast.text}</span>
      </div>
    </div>
  );
};
