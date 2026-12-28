import React from 'react';
import { Recycle, ScrollText } from 'lucide-react';
import { formatCOP, formatClockTime } from '../../../utils/format';
import { calculateReturnableBalance } from '../../../utils/qcommerceMath';

export interface KardexEntry {
  id: string;
  ts: string;
  sku: string;
  productName: string;
  delta: number;
  reason: string;
  actor: string;
}

interface KardexTabProps {
  entries: KardexEntry[];
  deliveredEmptyBottles: number;
  recoveredEmptyBottles: number;
}

export const KardexTab: React.FC<KardexTabProps> = ({
  entries,
  deliveredEmptyBottles,
  recoveredEmptyBottles,
}) => {
  const balance = calculateReturnableBalance({
    deliveredEmpty: deliveredEmptyBottles,
    recoveredEmpty: recoveredEmptyBottles,
    depositPerBottleCOP: 1000,
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-black tracking-tight">Kardex & Retornables</h1>
        <p className="text-xs text-zinc-500 dark:text-[#a0a0a7] mt-0.5">
          Bitácora inmutable de movimientos y saldo de envases / canastas en la calle.
        </p>
      </div>

      {/* Returnable Balance Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-zinc-500">
            <Recycle className="h-3.5 w-3.5 text-emerald-500" />
            <span>Envases pendientes</span>
          </div>
          <div className="mt-1 text-2xl font-black tabular-nums">{balance.pendingEmpty} u</div>
          <div className="text-xs text-zinc-500 mt-0.5">
            Entregados: {deliveredEmptyBottles} · Recuperados: {recoveredEmptyBottles}
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-4">
          <div className="text-[11px] font-bold uppercase text-zinc-500">Depósito en riesgo</div>
          <div className="mt-1 text-2xl font-black tabular-nums text-amber-600 dark:text-amber-400">
            {formatCOP(balance.pendingDepositCOP)}
          </div>
          <div className="text-xs text-zinc-500 mt-0.5">Base $1.000 COP / envase</div>
        </div>
        <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-4">
          <div className="text-[11px] font-bold uppercase text-zinc-500">Tasa de recuperación</div>
          <div className="mt-1 text-2xl font-black tabular-nums text-teal-600 dark:text-[#30e9d4]">
            {balance.recoveryRatePct}%
          </div>
          <div className="text-xs text-zinc-500 mt-0.5">Meta circular FrioYa ≥ 88%</div>
        </div>
      </div>

      {/* Ledger */}
      <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] overflow-x-auto">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-zinc-200 dark:border-white/10">
          <ScrollText className="h-4 w-4 text-teal-500" />
          <h2 className="text-sm font-extrabold">Movimientos registrados ({entries.length})</h2>
        </div>
        <table className="w-full min-w-[560px] text-left text-xs">
          <thead className="border-b border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.03] text-[10px] font-bold uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-2.5">Hora</th>
              <th className="px-4 py-2.5">SKU / Producto</th>
              <th className="px-4 py-2.5">Variación</th>
              <th className="px-4 py-2.5">Motivo</th>
              <th className="px-4 py-2.5">Responsable</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200/70 dark:divide-white/5">
            {entries.map((entry) => (
              <tr key={entry.id}>
                <td className="px-4 py-3 tabular-nums text-zinc-500">
                  {formatClockTime(entry.ts)}
                </td>
                <td className="px-4 py-3">
                  <div className="font-bold">{entry.productName}</div>
                  <div className="text-[11px] font-mono text-zinc-500">{entry.sku}</div>
                </td>
                <td className="px-4 py-3 tabular-nums font-black">
                  <span
                    className={
                      entry.delta >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }
                  >
                    {entry.delta >= 0 ? `+${entry.delta}` : entry.delta}
                  </span>
                </td>
                <td className="px-4 py-3">{entry.reason}</td>
                <td className="px-4 py-3 text-zinc-500 truncate max-w-[160px]">{entry.actor}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
