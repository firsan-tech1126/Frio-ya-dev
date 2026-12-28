import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { STATIC_PREVIEW_MODE } from '../config/appMode';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (STATIC_PREVIEW_MODE || isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`glass-surface inline-flex items-center justify-center gap-2 rounded-xl text-[#f4f4f5] hover:border-[#30e9d4]/50 hover:text-[#30e9d4] transition-all duration-200 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#30e9d4] ${
          compact ? 'min-h-[40px] px-3 text-xs font-medium' : 'min-h-[46px] px-4 text-sm font-medium'
        }`}
      >
        <Download className="h-4 w-4 text-[#30e9d4]" aria-hidden="true" />
        <span>Instalar FríoYA</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`glass-surface inline-flex items-center justify-center gap-2 rounded-xl text-[#f4f4f5] hover:border-[#30e9d4]/50 transition-all duration-200 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#30e9d4] ${
            compact ? 'min-h-[40px] px-3 text-xs font-medium' : 'min-h-[46px] px-4 text-sm font-medium'
          }`}
        >
          <Download className="h-4 w-4 text-[#30e9d4]" aria-hidden="true" />
          <span>Instalar en iPhone</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-4 backdrop-blur-md animate-fade-in">
            <div className="glass-surface-strong w-full max-w-sm rounded-3xl p-6 text-[#f4f4f5] animate-sheet-up">
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-lg font-bold">Instalar FríoYA</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Cerrar guía de instalación"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#a0a0a7] hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-3 text-sm text-zinc-300 leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#30e9d4] mt-0.5">01</span>
                  <span>
                    Toca <strong className="inline-flex items-center gap-1 text-white">Compartir <Share className="h-3.5 w-3.5" /></strong> en la barra de Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#30e9d4] mt-0.5">02</span>
                  <span>
                    Elige <strong className="text-white">Agregar a inicio</strong> para abrir FríoYA como app.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="cta-electric mt-6 w-full min-h-[46px] rounded-xl text-sm font-semibold cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
