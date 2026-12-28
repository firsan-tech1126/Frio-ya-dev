import React, { useEffect, useState } from 'react';
import { Banknote, CreditCard, MapPin, RotateCcw, Smartphone, X } from 'lucide-react';
import { PAYMENT_METHOD_LABELS } from '../data/catalog';
import type { CreateOrderPayload } from '../hooks/useStoreState';
import type { PaymentMethod, Zone } from '../types/store';
import { formatCOP } from '../utils/format';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedZone: Zone;
  initialAddress: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  returnableSavings: number;
  emptyBottlesTotal: number;
  itemCount: number;
  onConfirmOrder: (payload: CreateOrderPayload) => void;
}

const PAYMENT_OPTIONS: {
  id: PaymentMethod;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'en_linea',
    title: PAYMENT_METHOD_LABELS.en_linea,
    subtitle: 'Simulación de pago digital instantáneo',
    icon: Smartphone,
  },
  {
    id: 'contraentrega_efectivo',
    title: PAYMENT_METHOD_LABELS.contraentrega_efectivo,
    subtitle: 'Pagas en efectivo al recibir tus bebidas',
    icon: Banknote,
  },
  {
    id: 'contraentrega_datafono',
    title: PAYMENT_METHOD_LABELS.contraentrega_datafono,
    subtitle: 'El domiciliario lleva datáfono inalámbrico',
    icon: CreditCard,
  },
];

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  selectedZone,
  initialAddress,
  subtotal,
  deliveryFee,
  total,
  returnableSavings,
  emptyBottlesTotal,
  itemCount,
  onConfirmOrder,
}) => {
  const [customerName, setCustomerName] = useState('Carlos Rosanía');
  const [phone, setPhone] = useState('301 555 0192');
  const [address, setAddress] = useState(initialAddress);
  const [reference, setReference] = useState('Portería principal');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('en_linea');
  const [changeFor, setChangeFor] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setAddress(initialAddress);
    setError(null);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, initialAddress, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !phone.trim() || !address.trim()) {
      setError('Completa nombre, celular y dirección de entrega para continuar.');
      return;
    }
    setError(null);
    const parsedChange = Number(changeFor.replace(/[^\d]/g, ''));
    onConfirmOrder({
      customerName,
      phone,
      address,
      reference,
      paymentMethod,
      changeFor:
        paymentMethod === 'contraentrega_efectivo' && parsedChange >= total
          ? parsedChange
          : undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4 backdrop-blur-lg animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-title"
    >
      <div className="glass-surface-strong flex max-h-[94vh] w-full max-w-xl flex-col rounded-t-3xl sm:rounded-3xl text-[#f4f4f5] animate-sheet-up">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h2 id="checkout-title" className="text-xl font-extrabold">
              Confirmar pedido
            </h2>
            <p className="text-xs text-[#30e9d4] mt-0.5 font-medium">
              {itemCount} {itemCount === 1 ? 'producto' : 'productos'} · {selectedZone.pointOfSale}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar checkout"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[#a0a0a7] hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Address Block */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs text-[#a0a0a7]">
              <MapPin className="h-3.5 w-3.5 text-[#30e9d4]" aria-hidden="true" />
              <span>
                Entrega en <strong className="text-[#f4f4f5]">{selectedZone.name}</strong> ({selectedZone.etaMin}-{selectedZone.etaMax} min)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="chk-name" className="block text-xs text-[#a0a0a7] mb-1">
                  Nombre completo
                </label>
                <input
                  id="chk-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0f0f10]/85 px-3.5 text-sm text-[#f4f4f5] focus:border-[#30e9d4] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="chk-phone" className="block text-xs text-[#a0a0a7] mb-1">
                  Celular (WhatsApp)
                </label>
                <input
                  id="chk-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0f0f10]/85 px-3.5 text-sm text-[#f4f4f5] focus:border-[#30e9d4] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="chk-address" className="block text-xs text-[#a0a0a7] mb-1">
                Dirección exacta
              </label>
              <input
                id="chk-address"
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Cra. 51B # 79-110, Apto 402"
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0f0f10]/85 px-3.5 text-sm text-[#f4f4f5] placeholder:text-zinc-500 focus:border-[#30e9d4] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="chk-ref" className="block text-xs text-[#a0a0a7] mb-1">
                Referencia / instrucciones
              </label>
              <input
                id="chk-ref"
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="Torre, apartamento o indicaciones"
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0f0f10]/85 px-3.5 text-sm text-[#f4f4f5] placeholder:text-zinc-500 focus:border-[#30e9d4] focus:outline-none"
              />
            </div>
          </div>

          {/* Payment Method */}
          <div className="space-y-2.5">
            <span className="block text-xs font-semibold text-[#f4f4f5]">
              Método de pago
            </span>
            {PAYMENT_OPTIONS.map((option) => {
              const Icon = option.icon;
              const selected = paymentMethod === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setPaymentMethod(option.id)}
                  className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-all active:scale-[0.99] cursor-pointer ${
                    selected
                      ? 'border-[#30e9d4]/70 bg-[#14b8a6]/12 shadow-[inset_0_1px_0_0_rgba(48,233,212,0.2)]'
                      : 'border-white/10 bg-[#0f0f10]/70 hover:border-white/25'
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 shrink-0 mt-0.5 ${
                      selected ? 'text-[#30e9d4]' : 'text-[#a0a0a7]'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-[#f4f4f5]">{option.title}</div>
                    <div className="text-xs text-[#a0a0a7] mt-0.5">{option.subtitle}</div>
                  </div>
                </button>
              );
            })}

            {paymentMethod === 'contraentrega_efectivo' && (
              <div className="pt-1">
                <label htmlFor="chk-change" className="block text-xs text-[#a0a0a7] mb-1">
                  ¿Necesitas devuelta? ¿Con cuánto pagas? (opcional)
                </label>
                <input
                  id="chk-change"
                  type="text"
                  inputMode="numeric"
                  value={changeFor}
                  onChange={(e) => setChangeFor(e.target.value)}
                  placeholder={`Ej. ${formatCOP(Math.ceil(total / 50000) * 50000)}`}
                  className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0f0f10]/85 px-3.5 text-sm text-[#f4f4f5] placeholder:text-zinc-500 focus:border-[#30e9d4] focus:outline-none tabular-nums"
                />
              </div>
            )}
          </div>

          {/* Returnable notice */}
          {emptyBottlesTotal > 0 && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#17b77a]/40 bg-[#17b77a]/10 p-3.5 text-xs text-[#f4f4f5]">
              <RotateCcw className="h-4 w-4 text-[#23faa9] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Recuerda entregar{' '}
                <strong className="tabular-nums text-white">{emptyBottlesTotal} envases vacíos</strong>{' '}
                al domiciliario. Tu ahorro aplicado es de{' '}
                <strong className="tabular-nums text-[#23faa9]">{formatCOP(returnableSavings)}</strong>.
              </span>
            </div>
          )}

          {error && (
            <p className="text-xs font-semibold text-[#ef1a1a]" role="alert">
              {error}
            </p>
          )}

          {/* Summary */}
          <dl className="space-y-1.5 border-t border-white/10 pt-4 text-sm">
            <div className="flex justify-between text-[#a0a0a7]">
              <dt>Subtotal productos</dt>
              <dd className="tabular-nums text-[#f4f4f5]">{formatCOP(subtotal)}</dd>
            </div>
            <div className="flex justify-between text-[#a0a0a7]">
              <dt>Domicilio</dt>
              <dd className="tabular-nums text-[#f4f4f5]">
                {deliveryFee === 0 ? (
                  <span className="text-[#23faa9] font-semibold">Gratis</span>
                ) : (
                  formatCOP(deliveryFee)
                )}
              </dd>
            </div>
            <div className="flex justify-between text-base font-extrabold text-[#f4f4f5] pt-1">
              <dt>Total a pagar</dt>
              <dd className="tabular-nums">{formatCOP(total)}</dd>
            </div>
          </dl>

          <button
            type="submit"
            className="cta-electric w-full min-h-[52px] rounded-xl text-sm font-bold cursor-pointer"
          >
            Confirmar pedido · {formatCOP(total)}
          </button>
        </form>
      </div>
    </div>
  );
};
