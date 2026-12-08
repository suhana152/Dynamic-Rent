export function isValidEmail(value = '') {
  return /^\S+@\S+\.\S+$/.test(String(value).trim());
}

export function isValidPhone(value = '') {
  const cleaned = String(value).trim();
  if (!cleaned) return false;
  if (!/^\+?[\d\s-]+$/.test(cleaned)) return false;
  const digits = cleaned.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function passwordStrength(pw = '') {
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score += 1;
  return score;
}
