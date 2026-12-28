import React, { useState } from 'react';
import { CheckCircle2, Clock, MapPin, ShieldAlert, X } from 'lucide-react';
import { BARRANQUILLA_ZONES } from '../data/catalog';
import { formatCOP } from '../utils/format';

interface AgeGateModalProps {
  initialZoneId: string;
  initialAddress: string;
  onConfirm: (zoneId: string, address: string) => void;
  onClose?: () => void;
}

export const AgeGateModal: React.FC<AgeGateModalProps> = ({
  initialZoneId,
  initialAddress,
  onConfirm,
  onClose,
}) => {
  const [selectedZoneId, setSelectedZoneId] = useState(initialZoneId);
  const [address, setAddress] = useState(initialAddress);
  const [denied, setDenied] = useState(false);

  const selectedZone =
    BARRANQUILLA_ZONES.find((z) => z.id === selectedZoneId) ?? BARRANQUILLA_ZONES[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(selectedZoneId, address.trim() || `${selectedZone.name}, Barranquilla`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0f0f10]/88 p-0 sm:p-6 backdrop-blur-xl animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-gate-title"
    >
      {/* Subtle radial ambient glow behind modal */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="absolute -top-24 left-1/4 h-80 w-80 rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #14b8a6 0%, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-24 right-1/4 h-72 w-72 rounded-full opacity-15 blur-3xl"
          style={{ background: 'radial-gradient(circle, #ff6800 0%, transparent 70%)' }}
        />
      </div>

      <div className="glass-surface-strong relative w-full max-w-lg rounded-t-3xl sm:rounded-3xl p-6 sm:p-8 text-[#f4f4f5] animate-sheet-up max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#ef1a1a]/45 bg-[#ef1a1a]/15 px-3 py-1 text-xs font-bold text-[#f4f4f5]">
            <ShieldAlert className="h-3.5 w-3.5 text-[#ef1a1a]" aria-hidden="true" />
            <span className="text-[#ef1a1a]">+18</span>
            <span>Control legal Colombia</span>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar verificación"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#a0a0a7] hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <h1
          id="age-gate-title"
          className="mt-4 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f4f4f5]"
        >
          Bienvenido a Frío<span className="text-[#30e9d4]">YA</span>
        </h1>

        {denied ? (
          <div className="mt-5 space-y-5">
            <p className="text-sm leading-relaxed text-[#a0a0a7]">
              Lo sentimos. En Colombia la venta y entrega de bebidas embriagantes está permitida únicamente a personas mayores de 18 años.
            </p>
            <button
              type="button"
              onClick={() => setDenied(false)}
              className="glass-surface w-full min-h-[48px] rounded-xl text-sm font-semibold text-[#f4f4f5] hover:border-white/25 transition-colors cursor-pointer"
            >
              Volver a verificar edad
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-3 space-y-5">
            <p className="text-sm leading-relaxed text-[#a0a0a7]">
              Confirma que tienes 18 años o más y elige tu barrio en{' '}
              <strong className="text-[#f4f4f5]">Barranquilla Norte o Riomar</strong> para ver disponibilidad y entrega helada.
            </p>

            <div className="space-y-3">
              <label
                htmlFor="age-zone-select"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#f4f4f5]"
              >
                <MapPin className="h-3.5 w-3.5 text-[#30e9d4]" aria-hidden="true" />
                <span>Barrio o sector</span>
              </label>
              <select
                id="age-zone-select"
                value={selectedZoneId}
                onChange={(e) => setSelectedZoneId(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0f0f10]/90 px-3.5 text-sm text-[#f4f4f5] focus:border-[#30e9d4] focus:outline-none"
              >
                {BARRANQUILLA_ZONES.map((zone) => (
                  <option key={zone.id} value={zone.id}>
                    {zone.name} ({zone.sector}) — {zone.etaMin}-{zone.etaMax} min · {formatCOP(zone.deliveryFee)}
                  </option>
                ))}
              </select>

              <div>
                <label
                  htmlFor="age-address-input"
                  className="block text-xs font-medium text-[#a0a0a7] mb-1.5"
                >
                  Dirección exacta (opcional)
                </label>
                <input
                  id="age-address-input"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Ej. Cra. 51B # 79-110, Apto 402"
                  className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0f0f10]/90 px-3.5 text-sm text-[#f4f4f5] placeholder:text-zinc-500 focus:border-[#30e9d4] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#23faa9]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#17b77a]" aria-hidden="true" />
                  En cobertura ({selectedZone.sector})
                </span>
                <span aria-hidden="true" className="text-zinc-600">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#30e9d4]">
                  <Clock className="h-3.5 w-3.5 text-[#14b8a6]" aria-hidden="true" />
                  Entrega helada en {selectedZone.etaMin}-{selectedZone.etaMax} min
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 pt-1">
              <button
                type="submit"
                className="cta-electric min-h-[48px] rounded-xl px-5 text-sm font-bold cursor-pointer"
              >
                Soy mayor de 18, entrar
              </button>
              <button
                type="button"
                onClick={() => setDenied(true)}
                className="glass-surface min-h-[48px] rounded-xl px-5 text-sm font-medium text-[#a0a0a7] hover:text-[#f4f4f5] transition-colors cursor-pointer"
              >
                No, salir
              </button>
            </div>

            <p className="text-[11px] leading-relaxed text-zinc-500">
              El exceso de alcohol es perjudicial para la salud. Prohíbese el expendio de bebidas embriagantes a menores de edad.
            </p>
          </form>
        )}
      </div>
    </div>
  );
};
