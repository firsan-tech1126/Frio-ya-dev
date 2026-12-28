import React from 'react';
import {
  ArrowLeft,
  Bike,
  CheckCircle2,
  ClipboardCheck,
  MapPin,
  Package,
  RotateCcw,
  Store,
} from 'lucide-react';
import { ORDER_STATUS_META, PAYMENT_METHOD_LABELS } from '../data/catalog';
import type { Order, OrderStatus } from '../types/store';
import { formatClockTime, formatCOP, formatRelativeTime } from '../utils/format';

interface OrderTrackingViewProps {
  orders: Order[];
  activeOrder: Order | null;
  onSelectOrder: (orderId: string) => void;
  onBackToCatalog: () => void;
  onOpenAdminPanel: () => void;
}

const STEPS: {
  id: OrderStatus;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'recibido', label: 'Recibido', icon: ClipboardCheck },
  { id: 'alistando', label: 'Alistando frío', icon: Package },
  { id: 'en_camino', label: 'En camino', icon: Bike },
  { id: 'entregado', label: 'Entregado', icon: CheckCircle2 },
];

export const OrderTrackingView: React.FC<OrderTrackingViewProps> = ({
  orders,
  activeOrder,
  onSelectOrder,
  onBackToCatalog,
  onOpenAdminPanel,
}) => {
  if (!activeOrder) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <Package className="mx-auto h-10 w-10 text-[#30e9d4]" aria-hidden="true" />
        <h2 className="mt-4 text-2xl font-extrabold text-[#f4f4f5]">
          Aún no tienes pedidos activos
        </h2>
        <p className="mt-2 text-sm text-[#a0a0a7]">
          Haz tu primer pedido en FríoYA para seguirlo en tiempo real.
        </p>
        <button
          type="button"
          onClick={onBackToCatalog}
          className="cta-electric mt-6 min-h-[48px] rounded-xl px-6 text-sm font-bold cursor-pointer"
        >
          Ver catálogo frío
        </button>
      </div>
    );
  }

  const currentMeta = ORDER_STATUS_META[activeOrder.status];
  const isDelivered = activeOrder.status === 'entregado';
  const progressWidth = `${(currentMeta.step / 3) * 100}%`;

  return (
    <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8 overflow-x-clip">
      {/* Ambient Ice halo */}
      <div
        className="pointer-events-none absolute -top-10 left-1/4 h-72 w-72 rounded-full opacity-12 blur-3xl"
        style={{ background: 'radial-gradient(circle, #14b8a6 0%, transparent 70%)' }}
        aria-hidden="true"
      />

      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToCatalog}
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#a0a0a7] hover:text-[#f4f4f5] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Volver al catálogo</span>
        </button>

        <button
          type="button"
          onClick={onOpenAdminPanel}
          className="glass-surface inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-xs font-semibold text-[#f4f4f5] hover:border-[#30e9d4]/50 transition-all active:scale-[0.98] cursor-pointer"
        >
          <Store className="h-4 w-4 text-[#30e9d4]" aria-hidden="true" />
          <span>Simular estado en Panel Tienda</span>
        </button>
      </div>

      {/* Main Liquid Glass Stepper Card */}
      <section className="glass-surface-strong relative rounded-3xl p-5 sm:p-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#a0a0a7]">
              <span className="font-mono font-semibold text-[#30e9d4]">{activeOrder.id}</span>
              <span aria-hidden="true">·</span>
              <span>{formatRelativeTime(activeOrder.createdAt)}</span>
              <span aria-hidden="true">·</span>
              <span>{activeOrder.pointOfSale}</span>
            </div>
            <h1
              className={`mt-2 text-2xl sm:text-3xl font-extrabold ${
                isDelivered ? 'text-[#23faa9]' : 'text-[#f4f4f5]'
              }`}
            >
              {currentMeta.label}
            </h1>
            <p className="mt-1 text-sm text-[#a0a0a7]">{currentMeta.description}</p>
          </div>

          <div className="text-left sm:text-right shrink-0">
            <div className="text-xs text-[#a0a0a7]">Tiempo estimado</div>
            <div
              className={`text-2xl font-extrabold tabular-nums ${
                isDelivered ? 'text-[#23faa9]' : 'text-[#30e9d4]'
              }`}
            >
              {isDelivered ? 'Entregado' : activeOrder.etaLabel}
            </div>
          </div>
        </div>

        {/* Liquid Stepper Progress Bar */}
        <div className="space-y-5">
          <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${
                isDelivered
                  ? 'bg-[#17b77a] shadow-[0_0_16px_rgba(35,250,169,0.55)]'
                  : 'bg-[#14b8a6] shadow-[0_0_16px_rgba(48,233,212,0.55)]'
              }`}
              style={{ width: progressWidth }}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              const isCompleted = index < currentMeta.step || isDelivered;
              const isCurrent = index === currentMeta.step && !isDelivered;
              return (
                <div
                  key={step.id}
                  className={`flex items-center gap-2.5 sm:flex-col sm:items-start ${
                    isCompleted || isCurrent ? 'text-[#f4f4f5]' : 'text-zinc-500'
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border transition-all ${
                      isCurrent
                        ? 'border-[#30e9d4] bg-[#14b8a6]/20 text-[#30e9d4] shadow-[0_0_20px_-4px_rgba(48,233,212,0.5)]'
                        : isDelivered
                        ? 'border-[#23faa9]/60 bg-[#17b77a]/25 text-[#23faa9]'
                        : isCompleted
                        ? 'border-[#14b8a6]/50 bg-[#14b8a6] text-[#020e0c]'
                        : 'border-white/10 bg-[#0f0f10]/70 text-zinc-500'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold">{step.label}</div>
                    {index === currentMeta.step && (
                      <div
                        className={`text-[11px] tabular-nums ${
                          isDelivered ? 'text-[#23faa9]' : 'text-[#30e9d4]'
                        }`}
                      >
                        Actualizado {formatClockTime(activeOrder.statusUpdatedAt)}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Details & Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-5 pt-2">
          <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0f0f10]/70 p-5">
            <h2 className="text-sm font-bold text-[#f4f4f5]">Datos de entrega</h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-[#30e9d4] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-semibold text-[#f4f4f5]">{activeOrder.address}</div>
                  <div className="text-xs text-[#a0a0a7]">
                    {activeOrder.zoneName}
                    {activeOrder.reference ? ` · ${activeOrder.reference}` : ''}
                  </div>
                </div>
              </div>
              <div className="border-t border-white/10 pt-3 flex items-center justify-between text-xs">
                <span className="text-[#a0a0a7]">Domiciliario</span>
                <span className="font-semibold text-[#f4f4f5]">{activeOrder.courierName}</span>
              </div>
              <div className="flex items-center justify-between text-xs gap-4">
                <span className="text-[#a0a0a7]">Pago</span>
                <span className="font-semibold text-[#f4f4f5] text-right">
                  {PAYMENT_METHOD_LABELS[activeOrder.paymentMethod]}
                </span>
              </div>
              {activeOrder.changeFor && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#a0a0a7]">Devuelta para billete de</span>
                  <span className="font-semibold text-[#f4f4f5] tabular-nums">
                    {formatCOP(activeOrder.changeFor)}
                  </span>
                </div>
              )}
            </div>

            {activeOrder.emptyBottlesTotal > 0 && (
              <div className="mt-2 flex items-start gap-2.5 rounded-xl border border-[#17b77a]/40 bg-[#17b77a]/10 p-3 text-xs text-[#f4f4f5]">
                <RotateCcw className="h-4 w-4 text-[#23faa9] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  El domiciliario recogerá{' '}
                  <strong className="tabular-nums text-[#23faa9]">
                    {activeOrder.emptyBottlesTotal} envases vacíos
                  </strong>{' '}
                  al entregar tu pedido.
                </span>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0f0f10]/70 p-5 flex flex-col">
            <h2 className="text-sm font-bold text-[#f4f4f5] mb-3">Resumen del pedido</h2>
            <ul className="divide-y divide-white/10 text-sm flex-1">
              {activeOrder.items.map((item, idx) => (
                <li
                  key={`${item.productId}-${idx}`}
                  className="flex items-start justify-between gap-3 py-2.5 first:pt-0"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[#f4f4f5]">
                      <span className="font-mono text-xs text-[#30e9d4] mr-1.5">
                        {item.quantity}x
                      </span>
                      {item.name}
                    </div>
                    <div className="text-xs text-[#a0a0a7]">
                      {item.presentation}
                      {item.withReturnable
                        ? ` · Retornable (${item.emptyBottles} vacías)`
                        : ''}
                    </div>
                  </div>
                  <span className="font-semibold text-[#f4f4f5] tabular-nums shrink-0">
                    {formatCOP(item.unitPrice * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1.5 border-t border-white/10 pt-3 text-xs">
              <div className="flex justify-between text-[#a0a0a7]">
                <dt>Subtotal</dt>
                <dd className="tabular-nums text-[#f4f4f5]">{formatCOP(activeOrder.subtotal)}</dd>
              </div>
              {activeOrder.returnableSavings > 0 && (
                <div className="flex justify-between text-[#23faa9] font-semibold">
                  <dt>Ahorro retornables</dt>
                  <dd className="tabular-nums">− {formatCOP(activeOrder.returnableSavings)}</dd>
                </div>
              )}
              <div className="flex justify-between text-[#a0a0a7]">
                <dt>Domicilio</dt>
                <dd className="tabular-nums text-[#f4f4f5]">
                  {activeOrder.deliveryFee === 0 ? 'Gratis' : formatCOP(activeOrder.deliveryFee)}
                </dd>
              </div>
              <div className="flex justify-between text-base font-extrabold text-[#f4f4f5] pt-1.5">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatCOP(activeOrder.total)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Order history */}
      {orders.length > 1 && (
        <section className="relative space-y-3">
          <h2 className="text-lg font-bold text-[#f4f4f5]">Historial de pedidos</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {orders.map((order) => {
              const isSelected = order.id === activeOrder.id;
              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => onSelectOrder(order.id)}
                  className={`glass-surface rounded-2xl p-4 text-left transition-all active:scale-[0.99] cursor-pointer ${
                    isSelected
                      ? 'border-[#30e9d4]/60 bg-[#14b8a6]/12'
                      : 'hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-[#30e9d4]">{order.id}</span>
                    <span
                      className={
                        order.status === 'entregado'
                          ? 'text-[#23faa9] font-semibold'
                          : 'text-[#a0a0a7]'
                      }
                    >
                      {ORDER_STATUS_META[order.status].label}
                    </span>
                  </div>
                  <div className="mt-1.5 text-sm font-bold text-[#f4f4f5] truncate">
                    {order.zoneName} · {order.items.reduce((s, i) => s + i.quantity, 0)} prod.
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-[#a0a0a7]">
                    <span>{formatRelativeTime(order.createdAt)}</span>
                    <span className="font-bold text-[#f4f4f5] tabular-nums">
                      {formatCOP(order.total)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
