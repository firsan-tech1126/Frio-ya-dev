import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Pencil,
  Recycle,
  Snowflake,
  X,
} from 'lucide-react';
import type { Product } from '../../../types/store';
import { formatCOP } from '../../../utils/format';
import { HUB_LIST } from '../../../utils/rbac';
import { useAdminShell } from '../shell/AdminShellContext';

interface InventoryTabProps {
  products: Product[];
  onToggleProductStock: (productId: string) => void;
  onUpdateProductPrice: (productId: string, price: number) => void;
  onRecordAdjustment?: (product: Product, delta: number, reason: string) => void;
}

export const InventoryTab: React.FC<InventoryTabProps> = ({
  products,
  onToggleProductStock,
  onUpdateProductPrice,
  onRecordAdjustment,
}) => {
  const { selectedItemId } = useAdminShell();
  const [hubFilter, setHubFilter] = useState<string>('todos');
  const [onlyOutOfStock, setOnlyOutOfStock] = useState(false);
  const [adjustTarget, setAdjustTarget] = useState<Product | null>(null);
  const [adjustDelta, setAdjustDelta] = useState('10');
  const [adjustReason, setAdjustReason] = useState('Reposición proveedor');
  const [csvPreview, setCsvPreview] = useState<string | null>(null);

  const visibleProducts = useMemo(() => {
    const filtered = products.filter((p) => {
      if (onlyOutOfStock && p.inStock) return false;
      return true;
    });
    if (!selectedItemId) return filtered;
    return [...filtered].sort((a, b) =>
      a.id === selectedItemId ? -1 : b.id === selectedItemId ? 1 : 0
    );
  }, [products, onlyOutOfStock, selectedItemId]);

  const handleAdjustSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const delta = Number(adjustDelta);
    if (!Number.isFinite(delta) || delta === 0) return;
    onRecordAdjustment?.(adjustTarget, Math.round(delta), adjustReason);
    setAdjustTarget(null);
    setAdjustDelta('10');
  };

  const handleCsvExportPreview = () => {
    const header = 'SKU,Nombre,Categoria,PrecioCOP,Stock,Retornable,Frio';
    const rows = products.map(
      (p) =>
        `${p.sku},"${p.name}",${p.category},${p.price},${p.inStock ? 'OK' : 'AGOTADO'},${
          p.isReturnable ? 'SI' : 'NO'
        },${p.isCold ? 'SI' : 'NO'}`
    );
    setCsvPreview([header, ...rows].join('\n'));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-black tracking-tight">Inventario Multi-Hub</h1>
          <p className="text-xs text-zinc-500 dark:text-[#a0a0a7] mt-0.5">
            Control de quiebres, cadena de frío, depósito retornable y ajuste con motivo.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Seleccionar dark store"
            value={hubFilter}
            onChange={(e) => setHubFilter(e.target.value)}
            className="min-h-[38px] rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#12151C] px-3 text-xs font-semibold"
          >
            <option value="todos">Todos los Hubs</option>
            {HUB_LIST.map((hub) => (
              <option key={hub.id} value={hub.id}>
                {hub.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setOnlyOutOfStock((v) => !v)}
            className={`min-h-[38px] rounded-xl border px-3 text-xs font-bold cursor-pointer ${
              onlyOutOfStock
                ? 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-400'
                : 'border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C]'
            }`}
          >
            Solo agotados
          </button>
          <button
            type="button"
            onClick={handleCsvExportPreview}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#12151C] px-3 text-xs font-semibold cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Vista CSV</span>
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-xs">
          <thead className="border-b border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.03] text-[10px] font-bold uppercase tracking-wider text-zinc-500">
            <tr>
              <th className="px-4 py-3">SKU / Producto</th>
              <th className="px-4 py-3">Atributos</th>
              <th className="px-4 py-3">Precio (COP)</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200/70 dark:divide-white/5">
            {visibleProducts.map((product) => {
              const isSelected = selectedItemId === product.id;
              return (
                <tr
                  key={product.id}
                  className={isSelected ? 'bg-teal-500/8 dark:bg-teal-500/12' : ''}
                >
                  <td className="px-4 py-3">
                    <div className="font-bold">{product.name}</div>
                    <div className="text-[11px] font-mono text-zinc-500">
                      {product.sku} · {product.presentation}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {product.isCold && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-bold text-cyan-700 dark:text-cyan-300">
                          <Snowflake className="h-3 w-3" />
                          {product.coldTemp ?? '2–4°C'}
                        </span>
                      )}
                      {product.isReturnable && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          <Recycle className="h-3 w-3" />
                          Dep. {formatCOP(product.returnableDiscount)}
                        </span>
                      )}
                      {product.category === 'combos' && (
                        <span className="rounded-md bg-orange-500/15 px-1.5 py-0.5 text-[10px] font-bold text-orange-600 dark:text-orange-300">
                          Combo
                        </span>
                      )}
                      {(product.category === 'cervezas' || product.category === 'licores') && (
                        <span className="rounded-md bg-zinc-200 dark:bg-white/10 px-1.5 py-0.5 text-[10px] font-bold">
                          +18
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min={1000}
                      step={500}
                      defaultValue={product.price}
                      aria-label={`Precio de ${product.name}`}
                      onBlur={(e) => {
                        const next = Number(e.target.value);
                        if (Number.isFinite(next) && next > 0 && next !== product.price) {
                          onUpdateProductPrice(product.id, Math.round(next));
                        }
                      }}
                      className="w-28 min-h-[34px] rounded-lg border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#0f0f10] px-2 text-xs font-bold tabular-nums"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => onToggleProductStock(product.id)}
                      className={`min-h-[32px] rounded-lg px-2.5 text-[11px] font-bold cursor-pointer ${
                        product.inStock
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {product.inStock ? 'Disponible' : 'Agotado'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setAdjustTarget(product)}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-zinc-200 dark:border-white/15 px-2.5 text-[11px] font-semibold hover:bg-zinc-100 dark:hover:bg-white/10 cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Ajustar</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Adjust Stock Modal */}
      {adjustTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setAdjustTarget(null)}
        >
          <form
            onSubmit={handleAdjustSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#12151C] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">Ajustar stock · {adjustTarget.sku}</h2>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setAdjustTarget(null)}
                className="p-1 text-zinc-400 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-zinc-500">{adjustTarget.name}</p>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold">Cantidad (+/- unidades)</span>
              <input
                type="number"
                required
                value={adjustDelta}
                onChange={(e) => setAdjustDelta(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#0f0f10] px-3 text-xs tabular-nums"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold">Motivo de auditoría</span>
              <select
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#0f0f10] px-3 text-xs"
              >
                <option value="Reposición proveedor">Reposición proveedor</option>
                <option value="Merma / rotura frío">Merma / rotura frío</option>
                <option value="Transferencia entre hubs">Transferencia entre hubs</option>
                <option value="Conteo cíclico">Conteo cíclico</option>
              </select>
            </label>
            <button
              type="submit"
              className="w-full min-h-[42px] rounded-xl bg-teal-500 hover:bg-teal-400 text-xs font-bold text-zinc-950 cursor-pointer"
            >
              Registrar en Kardex
            </button>
          </form>
        </div>
      )}

      {/* CSV Preview Modal */}
      {csvPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setCsvPreview(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#12151C] p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">Previsualización CSV de catálogo</h2>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setCsvPreview(null)}
                className="p-1 text-zinc-400 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <pre className="max-h-72 overflow-auto rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0f0f10] p-3 text-[11px] font-mono">
              {csvPreview}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
