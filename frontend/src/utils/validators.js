/**
 * Shared email / mobile validation used by the entry forms.
 *
 * Mobile policy: a valid Indian mobile number is exactly 10 digits and
 * starts with 6-9. Spaces, dashes, a leading +91 or a leading 0 are
 * tolerated on input and stripped before checking.
 */

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const MOBILE_PATTERN = /^[6-9]\d{9}$/

export function normalizeEmail(value) {
  return (value || '').trim()
}

export function normalizeMobile(value) {
  let digits = String(value || '').replace(/\D/g, '')
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2)
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1)
  return digits
}

export function validateEmail(value, { required = false } = {}) {
  const email = normalizeEmail(value)
  if (!email) return required ? 'Email is required' : ''
  return EMAIL_PATTERN.test(email) ? '' : 'Enter a valid email address'
}

export function validateMobile(value, { required = false } = {}) {
  const raw = String(value || '').trim()
  if (!raw) return required ? 'Mobile number is required' : ''
  const digits = normalizeMobile(raw)
  return MOBILE_PATTERN.test(digits) ? '' : 'Enter a valid 10-digit mobile number'
}

export function isValidEmail(value) {
  return !validateEmail(value)
}

export function isValidMobile(value) {
  return !validateMobile(value)
}

/** True when at least one field in an errors object has a message. */
export function hasErrors(errors) {
  return Object.values(errors || {}).some(Boolean)
}

/** First non-empty error message, handy for a toast. */
export function firstError(errors) {
  return Object.values(errors || {}).find(Boolean) || ''
}
