import React, { useState } from 'react';
import { Check, CheckCircle2, Clock, MapPin, X } from 'lucide-react';
import { BARRANQUILLA_ZONES } from '../data/catalog';
import { formatCOP } from '../utils/format';

interface ZoneModalProps {
  currentZoneId: string;
  currentAddress: string;
  onSave: (zoneId: string, address: string) => void;
  onClose: () => void;
}

export const ZoneModal: React.FC<ZoneModalProps> = ({
  currentZoneId,
  currentAddress,
  onSave,
  onClose,
}) => {
  const [zoneId, setZoneId] = useState(currentZoneId);
  const [address, setAddress] = useState(currentAddress);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(zoneId, address.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-lg animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="zone-modal-title"
    >
      <div className="glass-surface-strong w-full max-w-lg rounded-t-3xl sm:rounded-3xl p-6 text-[#f4f4f5] animate-sheet-up max-h-[88vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 id="zone-modal-title" className="text-xl font-bold">
              Cobertura Barranquilla
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#23faa9]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#17b77a]" aria-hidden="true" />
              <span>Norte y Riomar con hubs refrigerados activos</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar selector de zona"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#a0a0a7] hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-5">
          <div>
            <label htmlFor="zone-address-edit" className="block text-xs font-medium text-[#a0a0a7] mb-1.5">
              Dirección de entrega
            </label>
            <div className="relative">
              <MapPin
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#30e9d4]"
                aria-hidden="true"
              />
              <input
                id="zone-address-edit"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Ej. Calle 96 # 49C-18, Casa 4"
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0f0f10]/90 pl-10 pr-3.5 text-sm text-[#f4f4f5] placeholder:text-zinc-500 focus:border-[#30e9d4] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#a0a0a7] mb-2">
              Elige tu barrio
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {BARRANQUILLA_ZONES.map((zone) => {
                const isSelected = zone.id === zoneId;
                return (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => setZoneId(zone.id)}
                    className={`flex items-start justify-between gap-2 rounded-2xl border p-3.5 text-left transition-all active:scale-[0.98] cursor-pointer ${
                      isSelected
                        ? 'border-[#17b77a]/70 bg-[#17b77a]/12 shadow-[inset_0_1px_0_0_rgba(35,250,169,0.2)]'
                        : 'border-white/10 bg-[#0f0f10]/70 hover:border-white/25'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-[#f4f4f5]">
                        <span className="truncate">{zone.name}</span>
                        <span className="text-[11px] font-medium text-[#a0a0a7]">
                          · {zone.sector}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-[#a0a0a7]">
                        <Clock className="h-3 w-3 text-[#30e9d4] shrink-0" aria-hidden="true" />
                        <span className="text-[#30e9d4] font-medium">{zone.etaMin}-{zone.etaMax} min</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatCOP(zone.deliveryFee)}</span>
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="h-4 w-4 text-[#23faa9] shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="cta-electric w-full min-h-[48px] rounded-xl text-sm font-bold cursor-pointer"
          >
            Guardar ubicación
          </button>
        </form>
      </div>
    </div>
  );
};
