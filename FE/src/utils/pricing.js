import { daysBetween, daysFromToday, countWeekendDays } from './dates';

export const DEMAND_MULTIPLIERS = {
  low: { value: 0.85, label: 'Low demand', tone: 'success' },
  medium: { value: 1.0, label: 'Medium demand', tone: 'info' },
  high: { value: 1.2, label: 'High demand', tone: 'warning' },
  peak: { value: 1.45, label: 'Peak demand', tone: 'error' },
};

const WEEKEND_PREMIUM_RATE = 0.12;
const EARLY_BIRD_MIN_DAYS = 14;
const EARLY_BIRD_DISCOUNT = 0.1;
const LAST_MINUTE_MAX_DAYS = 2;
const LAST_MINUTE_SURCHARGE = 0.15;

const DURATION_DISCOUNTS = [
  { minDays: 14, rate: 0.12, label: '14+ day discount' },
  { minDays: 7, rate: 0.05, label: '7+ day discount' },
];

const LOCAL_COUPONS = {
  WELCOME10: { rate: 0.1, label: 'WELCOME10 (10% off)' },
  SAVE20: { rate: 0.2, label: 'SAVE20 (20% off)' },
  FIRSTRENT: { rate: 0.15, label: 'FIRSTRENT (15% off)' },
};

export function getDemandInfo(tier) {
  return DEMAND_MULTIPLIERS[tier] || DEMAND_MULTIPLIERS.medium;
}

export function getDurationDiscount(days) {
  return DURATION_DISCOUNTS.find((d) => days >= d.minDays) || null;
}

export function validateLocalCoupon(code) {
  if (!code || !code.trim()) return null;
  const clean = code.trim().toUpperCase();
  const found = LOCAL_COUPONS[clean];
  return found ? { code: clean, ...found } : false;
}

const round2 = (n) => Math.round(n * 100) / 100;

export function calculatePrice({ basePrice, demandTier, startDate, endDate, couponCode, bookedOnOffsetDays = 0 }) {
  const days = daysBetween(startDate, endDate);
  const leadDays = Math.max(daysFromToday(startDate) - bookedOnOffsetDays, 0);
  const weekendDays = countWeekendDays(startDate, endDate);
  const demand = getDemandInfo(demandTier);
  const steps = [];

  const subtotal = basePrice * days;
  steps.push({
    key: 'subtotal',
    label: `Base price × ${days} day${days > 1 ? 's' : ''}`,
    amount: round2(subtotal),
    type: 'base',
  });

  const afterDemand = subtotal * demand.value;
  const demandDelta = afterDemand - subtotal;
  steps.push({
    key: 'demand',
    label: `${demand.label} (×${demand.value.toFixed(2)})`,
    amount: round2(demandDelta),
    type: demandDelta >= 0 ? 'charge' : 'discount',
  });

  let leadAmount = 0;
  let leadLabel = null;
  if (leadDays >= EARLY_BIRD_MIN_DAYS) {
    leadAmount = -afterDemand * EARLY_BIRD_DISCOUNT;
    leadLabel = `Early-bird discount (booked ${leadDays} days ahead)`;
  } else if (leadDays <= LAST_MINUTE_MAX_DAYS) {
    leadAmount = afterDemand * LAST_MINUTE_SURCHARGE;
    leadLabel = 'Last-minute charge (booked within 48h)';
  }
  if (leadLabel) {
    steps.push({
      key: 'lead',
      label: leadLabel,
      amount: round2(leadAmount),
      type: leadAmount >= 0 ? 'charge' : 'discount',
    });
  }
  const afterLead = afterDemand + leadAmount;

  const weekendAmount = weekendDays > 0 ? basePrice * WEEKEND_PREMIUM_RATE * weekendDays : 0;
  if (weekendDays > 0) {
    steps.push({
      key: 'weekend',
      label: `Weekend pricing (${weekendDays} day${weekendDays > 1 ? 's' : ''})`,
      amount: round2(weekendAmount),
      type: 'charge',
    });
  }
  const afterWeekend = afterLead + weekendAmount;

  const durationDiscount = getDurationDiscount(days);
  const durationAmount = durationDiscount ? -afterWeekend * durationDiscount.rate : 0;
  if (durationDiscount) {
    steps.push({
      key: 'duration',
      label: durationDiscount.label,
      amount: round2(durationAmount),
      type: 'discount',
    });
  }
  const afterDuration = afterWeekend + durationAmount;

  const coupon = validateLocalCoupon(couponCode);
  const couponAmount = coupon ? -afterDuration * coupon.rate : 0;
  if (coupon) {
    steps.push({
      key: 'coupon',
      label: coupon.label,
      amount: round2(couponAmount),
      type: 'discount',
    });
  }

  const finalTotal = round2(Math.max(afterDuration + couponAmount, 0));

  return {
    days,
    leadDays,
    weekendDays,
    demand,
    subtotal: round2(subtotal),
    steps,
    finalTotal,
    couponValid: coupon === false ? false : !!coupon,
    couponApplied: coupon || null,
    perDayEffective: round2(finalTotal / days),
  };
}
