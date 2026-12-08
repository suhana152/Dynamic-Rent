export function detectBrand(number = '') {
  const digits = number.replace(/\s+/g, '');
  if (/^4/.test(digits)) return 'Visa';
  if (/^5[1-5]/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  if (/^6(?:011|5)/.test(digits)) return 'Discover';
  return digits.length ? 'Card' : '';
}

export function luhnValid(number = '') {
  const digits = number.replace(/\s+/g, '');
  if (!/^\d{13,19}$/.test(digits)) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let d = parseInt(digits[i], 10);
    if (shouldDouble) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function expiryValid(value = '') {
  if (!/^\d{2}\s*\/\s*\d{2}$/.test(value)) return false;
  const [mm, yy] = value.split('/').map((s) => parseInt(s.trim(), 10));
  if (mm < 1 || mm > 12) return false;
  const now = new Date();
  const currentYY = now.getFullYear() % 100;
  const currentMM = now.getMonth() + 1;
  if (yy < currentYY) return false;
  if (yy === currentYY && mm < currentMM) return false;
  return true;
}

export function cvcValid(value = '', brand = '') {
  const len = brand === 'Amex' ? 4 : 3;
  return new RegExp(`^\\d{${len}}$`).test(value.trim());
}

export function formatCardNumber(value = '') {
  return value
    .replace(/\D/g, '')
    .slice(0, 19)
    .replace(/(.{4})/g, '$1 ')
    .trim();
}

export function formatExpiry(value = '') {
  const v = value.replace(/[^\d]/g, '').slice(0, 4);
  return v.length > 2 ? `${v.slice(0, 2)}/${v.slice(2)}` : v;
}

export async function processPayment({ cardNumber, expiry, cvc, amount }) {
  const brand = detectBrand(cardNumber);
  if (!luhnValid(cardNumber)) {
    return { ok: false, message: 'That card number does not look valid.' };
  }
  if (!expiryValid(expiry)) {
    return { ok: false, message: 'Enter a valid, unexpired MM/YY expiry date.' };
  }
  if (!cvcValid(cvc, brand)) {
    return { ok: false, message: 'Enter a valid security code.' };
  }

  await new Promise((resolve) => setTimeout(resolve, 900));

  const txn = `TXN_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`.toUpperCase();
  return {
    ok: true,
    transactionId: txn,
    brand,
    amount,
    last4: cardNumber.replace(/\s+/g, '').slice(-4),
  };
}
