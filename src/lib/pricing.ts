import type {
  AppSettings,
  Booking,
  Coupon,
  GardenerPartner,
  GardenSize,
  PriceBreakdown,
  ServiceItem,
} from '../types';

export const SIZE_MULTIPLIERS: Record<GardenSize, { label: string; desc: string; factor: number }> = {
  compact: { label: 'Compact', desc: 'Up to 60 sq ft', factor: 1 },
  standard: { label: 'Standard', desc: '60 – 180 sq ft', factor: 1.4 },
  large: { label: 'Large', desc: '180+ sq ft / Villa', factor: 1.9 },
};

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function getEffectiveCommissionPercent(
  service: Pick<ServiceItem, 'gardenerPayoutPercent'>,
  settings: Pick<AppSettings, 'defaultCommissionPercent'>,
  gardener?: Pick<GardenerPartner, 'payoutPercentOverride'>
): number {
  if (gardener?.payoutPercentOverride !== undefined) {
    return clampPercent(100 - gardener.payoutPercentOverride);
  }
  if (service.gardenerPayoutPercent !== undefined) {
    return clampPercent(100 - service.gardenerPayoutPercent);
  }
  return clampPercent(settings.defaultCommissionPercent);
}

export function clampPercent(val: number): number {
  if (!Number.isFinite(val)) return 25;
  return Math.max(0, Math.min(80, Math.round(val)));
}

export function computePriceBreakdown(params: {
  service: ServiceItem;
  size: GardenSize;
  settings: AppSettings;
  coupons: Coupon[];
  couponCode?: string;
  gardener?: GardenerPartner;
}): PriceBreakdown {
  const { service, size, settings, coupons, couponCode, gardener } = params;
  const basePrice = Math.max(0, Math.round(service.price));
  const multiplier = SIZE_MULTIPLIERS[size].factor;
  const subtotal = Math.round(basePrice * multiplier);
  const sizeAdjustment = subtotal - basePrice;

  const cleanCode = (couponCode ?? '').trim().toUpperCase();
  const matched = cleanCode
    ? coupons.find((c) => c.active && c.code.toUpperCase() === cleanCode && subtotal >= c.minOrder)
    : undefined;

  let discount = 0;
  if (matched) {
    discount =
      matched.type === 'percent'
        ? Math.round((subtotal * Math.min(60, matched.value)) / 100)
        : Math.round(matched.value);
    discount = Math.min(discount, Math.max(0, subtotal - 199));
  }

  const totalPrice = Math.max(0, subtotal - discount);
  const commissionPercent = getEffectiveCommissionPercent(service, settings, gardener);
  const commissionAmount = Math.round((totalPrice * commissionPercent) / 100);
  const gardenerPayout = Math.max(0, totalPrice - commissionAmount);

  return {
    basePrice,
    sizeAdjustment,
    subtotal,
    discount,
    totalPrice,
    commissionPercent,
    commissionAmount,
    gardenerPayout,
    appliedCoupon: matched,
  };
}

export function computeSplitForAmount(
  totalPrice: number,
  commissionPercent: number
): { commissionAmount: number; gardenerPayout: number } {
  const pct = clampPercent(commissionPercent);
  const commissionAmount = Math.round((Math.max(0, totalPrice) * pct) / 100);
  return {
    commissionAmount,
    gardenerPayout: Math.max(0, Math.round(totalPrice) - commissionAmount),
  };
}

export function bookingStatusLabel(status: Booking['status']): string {
  switch (status) {
    case 'pending':
      return 'Pending Review';
    case 'assigned':
      return 'Gardener Assigned';
    case 'on_the_way':
      return 'On the Way';
    case 'in_progress':
      return 'Work in Progress';
    case 'completed':
      return 'Completed';
    case 'cancelled':
      return 'Cancelled';
  }
}

export function generateOrderId(prefix = 'PE'): string {
  const ts = Date.now().toString(36).toUpperCase().slice(-5);
  const rand = Math.floor(100 + Math.random() * 900);
  return `${prefix}-${ts}${rand}`;
}
