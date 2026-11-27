export const PH_MOBILE_REGEX = /^09\d{9}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function sanitizePhMobileInput(value: string): string {
  return value.replace(/\D/g, '').slice(0, 11);
}

export function isValidPhMobile(value: string): boolean {
  return PH_MOBILE_REGEX.test(value.trim());
}

export function isValidEmail(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  return EMAIL_REGEX.test(trimmed);
}

