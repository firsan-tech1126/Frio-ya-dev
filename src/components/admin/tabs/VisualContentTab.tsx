import React, { useMemo } from 'react';
import { CheckCircle2, ImageOff, Image as ImageIcon } from 'lucide-react';
import type { Product } from '../../../types/store';

interface VisualContentTabProps {
  products: Product[];
}

export const VisualContentTab: React.FC<VisualContentTabProps> = ({ products }) => {
  const audit = useMemo(() => {
    const withImage = products.filter((p) => Boolean(p.image && p.image.trim()));
    const missingImage = products.filter((p) => !p.image || !p.image.trim());
    const webpReady = withImage.filter((p) =>
      /\.(webp|avif)(\?|$)/i.test(p.image)
    );
    const localAssets = withImage.filter((p) => p.image.startsWith('/'));
    return { withImage, missingImage, webpReady, localAssets };
  }, [products]);

  const pct =
    products.length === 0 ? 100 : Math.round((audit.withImage.length / products.length) * 100);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-black tracking-tight">Contenido Visual</h1>
        <p className="text-xs text-zinc-500 dark:text-[#a0a0a7] mt-0.5">
          Auditoría de imágenes faltantes y preparación WebP/AVIF para carga instantánea PWA.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-4">
          <div className="text-[11px] font-bold uppercase text-zinc-500">Cobertura visual</div>
          <div className="mt-1 text-2xl font-black tabular-nums">{pct}%</div>
          <div className="text-xs text-zinc-500 mt-0.5">
            {audit.withImage.length} / {products.length} SKUs con foto
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-4">
          <div className="text-[11px] font-bold uppercase text-zinc-500">Sin imagen</div>
          <div className="mt-1 text-2xl font-black tabular-nums text-rose-600 dark:text-rose-400">
            {audit.missingImage.length}
          </div>
          <div className="text-xs text-zinc-500 mt-0.5">Prioridad alta en catálogo</div>
        </div>
        <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-4">
          <div className="text-[11px] font-bold uppercase text-zinc-500">Formato WebP/AVIF</div>
          <div className="mt-1 text-2xl font-black tabular-nums text-teal-600 dark:text-[#30e9d4]">
            {audit.webpReady.length}
          </div>
          <div className="text-xs text-zinc-500 mt-0.5">
            {audit.localAssets.length} en assets locales
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {products.map((product) => {
          const hasImg = Boolean(product.image?.trim());
          const isWebp = hasImg && /\.(webp|avif)(\?|$)/i.test(product.image);
          return (
            <div
              key={product.id}
              className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/10] bg-zinc-100 dark:bg-[#0f0f10] flex items-center justify-center overflow-hidden">
                {hasImg ? (
                  <img
                    src={product.image}
                    alt={product.name}
                    className="h-full w-full object-contain p-3"
                    loading="lazy"
                  />
                ) : (
                  <ImageOff className="h-8 w-8 text-zinc-400" />
                )}
              </div>
              <div className="p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{product.name}</div>
                    <div className="text-[11px] font-mono text-zinc-500">{product.sku}</div>
                  </div>
                  {hasImg ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  ) : (
                    <ImageIcon className="h-4 w-4 text-rose-500 shrink-0" />
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                  <span
                    className={`rounded-md px-1.5 py-0.5 ${
                      isWebp
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {isWebp ? 'WebP/AVIF OK' : 'Optimizar a WebP'}
                  </span>
                  <span className="rounded-md bg-zinc-200 dark:bg-white/10 px-1.5 py-0.5">
                    {product.image.startsWith('/') ? 'Asset local' : 'URL externa'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
