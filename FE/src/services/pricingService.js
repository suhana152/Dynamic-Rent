import api from './api';

export async function getQuote({ listingId, startDate, endDate, couponCode }) {
  const { data } = await api.post('/pricing/quote', {
    listingId,
    startDate,
    endDate,
    couponCode: couponCode || '',
  });
  return data;
}

export async function simulateQuote({ basePrice, demandTier, startDate, endDate, couponCode }) {
  const { data } = await api.post('/pricing/simulate', {
    basePrice,
    demandTier,
    startDate,
    endDate,
    couponCode: couponCode || '',
  });
  return data;
}

export async function getCoupons() {
  const { data } = await api.get('/pricing/coupons');
  return data;
}

export async function createCoupon(payload) {
  const { data } = await api.post('/pricing/coupons', payload);
  return data;
}

export async function toggleCoupon(id, active) {
  const { data } = await api.patch(`/pricing/coupons/${encodeURIComponent(id)}`, { active });
  return data;
}
