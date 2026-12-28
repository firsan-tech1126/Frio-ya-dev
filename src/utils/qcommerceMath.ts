export type SlaHealth = 'ok' | 'warning' | 'critical';

export interface SlaStatus {
  elapsedMinutes: number;
  remainingMinutes: number;
  limitMinutes: number;
  health: SlaHealth;
  label: string;
}

export function calculateQCommerceSla(
  createdAtIso: string,
  limitMinutes = 30,
  nowMs = Date.now()
): SlaStatus {
  const createdMs = Date.parse(createdAtIso);
  const safeCreatedMs = Number.isFinite(createdMs) ? createdMs : nowMs;
  const elapsedMinutes = Math.max(0, Math.floor((nowMs - safeCreatedMs) / 60000));
  const remainingMinutes = limitMinutes - elapsedMinutes;

  let health: SlaHealth = 'ok';
  if (remainingMinutes <= 5) {
    health = 'critical';
  } else if (remainingMinutes <= 12) {
    health = 'warning';
  }

  const label =
    remainingMinutes >= 0
      ? `${remainingMinutes} min restantes`
      : `+${Math.abs(remainingMinutes)} min atraso`;

  return {
    elapsedMinutes,
    remainingMinutes,
    limitMinutes,
    health,
    label,
  };
}

export type TariffSurgeMode = 'normal' | 'lluvia' | 'hora_pico' | 'noche';

const SURGE_SURCHARGE: Record<TariffSurgeMode, number> = {
  normal: 0,
  lluvia: 1500,
  hora_pico: 1000,
  noche: 2000,
};

export function calculateDynamicDeliveryFee(options: {
  baseFee: number;
  distanceKm: number;
  surgeMode: TariffSurgeMode;
  subtotal: number;
  freeThreshold?: number;
}): number {
  const freeThreshold = options.freeThreshold ?? 80000;
  if (options.subtotal >= freeThreshold) {
    return 0;
  }
  const extraKm = Math.max(0, Math.ceil(options.distanceKm - 2.5));
  const distanceCharge = extraKm * 500;
  const surge = SURGE_SURCHARGE[options.surgeMode] ?? 0;
  return Math.max(0, Math.round(options.baseFee + distanceCharge + surge));
}

export interface ReturnableBalanceInput {
  deliveredEmpty: number;
  recoveredEmpty: number;
  depositPerBottleCOP: number;
}

export interface ReturnableBalanceResult {
  pendingEmpty: number;
  pendingDepositCOP: number;
  recoveryRatePct: number;
}

export function calculateReturnableBalance(
  input: ReturnableBalanceInput
): ReturnableBalanceResult {
  const delivered = Math.max(0, Math.floor(input.deliveredEmpty));
  const recovered = Math.max(0, Math.floor(input.recoveredEmpty));
  const pendingEmpty = Math.max(0, delivered - recovered);
  const deposit = Math.max(0, Math.round(input.depositPerBottleCOP));
  const recoveryRatePct =
    delivered === 0 ? 100 : Math.min(100, Math.round((recovered / delivered) * 100));

  return {
    pendingEmpty,
    pendingDepositCOP: pendingEmpty * deposit,
    recoveryRatePct,
  };
}
