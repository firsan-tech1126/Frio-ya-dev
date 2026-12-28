import React, { useMemo, useState } from 'react';
import { Bike, CloudRain, MapPin, Navigation, WifiOff, Zap } from 'lucide-react';
import { STORAGE_KEYS } from '../../../config/tenant';
import type { Order, OrderStatus } from '../../../types/store';
import { formatCOP } from '../../../utils/format';
import {
  calculateDynamicDeliveryFee,
  calculateQCommerceSla,
  type TariffSurgeMode,
} from '../../../utils/qcommerceMath';
import { HUB_LIST } from '../../../utils/rbac';

interface RiderInfo {
  id: string;
  name: string;
  hub: string;
  vehicle: 'Moto eléctrica' | 'Moto gasolina';
  online: boolean;
}

const RIDERS: RiderInfo[] = [
  { id: 'r1', name: 'Carlos Mendoza', hub: 'Hub Alto Prado', vehicle: 'Moto eléctrica', online: true },
  { id: 'r2', name: 'Brayan Ospino', hub: 'Hub Buenavista', vehicle: 'Moto gasolina', online: true },
  { id: 'r3', name: 'Keiner Barrios', hub: 'Hub Riomar', vehicle: 'Moto eléctrica', online: true },
  { id: 'r4', name: 'Andrés Polo', hub: 'Hub Alto Prado', vehicle: 'Moto gasolina', online: false },
];

const SURGE_LABELS: Record<TariffSurgeMode, string> = {
  normal: 'Normal',
  lluvia: 'Lluvia (+$1.500)',
  hora_pico: 'Hora Pico (+$1.000)',
  noche: 'Noche (+$2.000)',
};

interface DispatchTabProps {
  orders: Order[];
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
}

export const DispatchTab: React.FC<DispatchTabProps> = ({
  orders,
  onUpdateOrderStatus,
}) => {
  const [surgeMode, setSurgeMode] = useState<TariffSurgeMode>('normal');
  const [assignedRiders, setAssignedRiders] = useState<Record<string, string>>({});
  const [selectedBatchIds, setSelectedBatchIds] = useState<string[]>([]);
  const [gpsBufferedCount, setGpsBufferedCount] = useState<number>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.gpsBuffer);
      const parsed = raw ? (JSON.parse(raw) as unknown[]) : [];
      return Array.isArray(parsed) ? parsed.length : 0;
    } catch {
      return 0;
    }
  });

  const activeOrders = useMemo(
    () => orders.filter((o) => o.status !== 'entregado'),
    [orders]
  );

  const toggleBatch = (id: string) => {
    setSelectedBatchIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const dispatchBatch = (riderName: string) => {
    const nextAssignments: Record<string, string> = { ...assignedRiders };
    selectedBatchIds.forEach((orderId) => {
      nextAssignments[orderId] = riderName;
      onUpdateOrderStatus(orderId, 'en_camino');
    });
    setAssignedRiders(nextAssignments);
    setSelectedBatchIds([]);
  };

  const simulateOfflineGpsPing = () => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.gpsBuffer);
      const list = raw ? (JSON.parse(raw) as unknown[]) : [];
      list.push({ ts: Date.now(), hub: 'hub-alto-prado', lat: 11.004, lng: -74.806 });
      window.localStorage.setItem(STORAGE_KEYS.gpsBuffer, JSON.stringify(list));
      setGpsBufferedCount(list.length);
    } catch {
      // ignore quota errors
    }
  };

  const clearGpsBuffer = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEYS.gpsBuffer);
    } catch {
      // ignore
    }
    setGpsBufferedCount(0);
  };

  const sampleFee = calculateDynamicDeliveryFee({
    baseFee: 4500,
    distanceKm: 3.2,
    surgeMode,
    subtotal: 42000,
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-black tracking-tight">Despachos, Riders & Tarifas</h1>
          <p className="text-xs text-zinc-500 dark:text-[#a0a0a7] mt-0.5">
            Agrupa hasta 3 pedidos por ruta corta y ajusta el recargo dinámico por zona.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] px-3 py-2 text-xs">
          <WifiOff className="h-3.5 w-3.5 text-amber-500" />
          <span className="tabular-nums font-semibold">Buffer GPS: {gpsBufferedCount}</span>
          {gpsBufferedCount > 0 ? (
            <button
              type="button"
              onClick={clearGpsBuffer}
              className="text-teal-600 dark:text-[#30e9d4] font-bold hover:underline cursor-pointer"
            >
              Vaciar
            </button>
          ) : (
            <button
              type="button"
              onClick={simulateOfflineGpsPing}
              className="text-zinc-500 hover:text-zinc-900 dark:hover:text-white font-semibold cursor-pointer"
            >
              Probar ping
            </button>
          )}
        </div>
      </div>

      {/* Dynamic Tariff Control */}
      <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CloudRain className="h-4 w-4 text-cyan-500" />
            <h2 className="text-sm font-extrabold">Tarifa dinámica por demanda</h2>
          </div>
          <div className="text-xs font-bold tabular-nums text-teal-600 dark:text-[#30e9d4]">
            Ej. 3.2 km → {formatCOP(sampleFee)} (envío gratis ≥ $80.000)
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(SURGE_LABELS) as TariffSurgeMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setSurgeMode(mode)}
              className={`min-h-[40px] rounded-xl border px-3 text-xs font-bold cursor-pointer ${
                surgeMode === mode
                  ? 'border-orange-500 bg-orange-500/15 text-orange-600 dark:text-orange-300'
                  : 'border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-white/5'
              }`}
            >
              {SURGE_LABELS[mode]}
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Batch Queue */}
        <section className="xl:col-span-2 rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3.5 border-b border-zinc-200 dark:border-white/10">
            <h2 className="text-sm font-extrabold">
              Asignación rápida (Lote: {selectedBatchIds.length}/3)
            </h2>
            {selectedBatchIds.length > 0 && (
              <button
                type="button"
                onClick={() => dispatchBatch('Carlos Mendoza')}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-teal-500 px-3 text-xs font-bold text-zinc-950 cursor-pointer"
              >
                <Zap className="h-3.5 w-3.5" />
                <span>Despachar lote</span>
              </button>
            )}
          </div>
          <div className="divide-y divide-zinc-200/70 dark:divide-white/5">
            {activeOrders.length === 0 ? (
              <p className="p-6 text-xs text-zinc-500 text-center">
                Todos los pedidos están entregados.
              </p>
            ) : (
              activeOrders.map((order) => {
                const sla = calculateQCommerceSla(order.createdAt, 30);
                const checked = selectedBatchIds.includes(order.id);
                const rider = assignedRiders[order.id] ?? order.courierName;
                return (
                  <div
                    key={order.id}
                    className="p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <label className="flex items-center gap-3 min-w-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleBatch(order.id)}
                        className="h-4 w-4 accent-teal-500"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black font-mono">{order.id}</span>
                          <span className="text-xs font-semibold truncate">{order.zoneName}</span>
                        </div>
                        <div className="text-[11px] text-zinc-500 dark:text-[#a0a0a7] truncate">
                          {order.address} · Rider: {rider}
                        </div>
                      </div>
                    </label>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                          sla.health === 'critical'
                            ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                            : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {sla.label}
                      </span>
                      <select
                        aria-label={`Asignar rider para ${order.id}`}
                        value={rider}
                        onChange={(e) =>
                          setAssignedRiders((prev) => ({
                            ...prev,
                            [order.id]: e.target.value,
                          }))
                        }
                        className="min-h-[34px] rounded-lg border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#0f0f10] px-2 text-[11px] font-semibold"
                      >
                        {RIDERS.map((r) => (
                          <option key={r.id} value={r.name}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Riders & Hubs */}
        <section className="space-y-4">
          <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-4 space-y-2.5">
            <h2 className="text-sm font-extrabold flex items-center gap-1.5">
              <Bike className="h-4 w-4 text-teal-500" />
              <span>Flota Barranquilla</span>
            </h2>
            {RIDERS.map((rider) => (
              <div
                key={rider.id}
                className="flex items-center justify-between rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.03] px-3 py-2.5 text-xs"
              >
                <div>
                  <div className="font-bold">{rider.name}</div>
                  <div className="text-[11px] text-zinc-500">{rider.hub} · {rider.vehicle}</div>
                </div>
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    rider.online ? 'bg-emerald-500' : 'bg-zinc-400'
                  }`}
                  title={rider.online ? 'En línea' : 'Fuera de turno'}
                />
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-4 space-y-2">
            <h2 className="text-sm font-extrabold flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-orange-500" />
              <span>Radios de cobertura</span>
            </h2>
            {HUB_LIST.map((hub) => (
              <div key={hub.id} className="flex items-center justify-between text-xs py-1">
                <span className="font-semibold flex items-center gap-1.5">
                  <Navigation className="h-3 w-3 text-zinc-400" />
                  {hub.name}
                </span>
                <span className="tabular-nums text-zinc-500">{hub.radiusKm} km</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
