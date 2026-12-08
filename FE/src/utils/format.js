export const CURRENCY_RATES = {
  USD: { rate: 1, name: 'US Dollar' },
  EUR: { rate: 0.92, name: 'Euro' },
  GBP: { rate: 0.79, name: 'British Pound' },
  INR: { rate: 83.1, name: 'Indian Rupee' },
  JPY: { rate: 149.5, name: 'Japanese Yen' },
};

export function formatCurrency(amountUSD, currency = 'USD') {
  const code = CURRENCY_RATES[currency] ? currency : 'USD';
  const info = CURRENCY_RATES[code];
  const numeric = Number(amountUSD);
  const value = (Number.isFinite(numeric) ? numeric : 0) * info.rate;
  const isWhole = code === 'JPY';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: code,
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: isWhole ? 0 : 2,
  }).format(value);
}

export function formatNumber(num) {
  return new Intl.NumberFormat('en-US').format(Number(num) || 0);
}

export function categoryLabel(id = '') {
  return String(id)
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function assetUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path;
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';
  const base = apiUrl.replace(/\/api\/?$/, '');
  return `${base}${path.startsWith('/') ? '' : '/'}${path}`;
}

export function normalizeListing(l) {
  if (!l) return null;
  return {
    ...l,
    id: l.legacyId || l._id,
    mongoId: l._id,
  };
}
