/**
 * Normalize a phone number into a canonical comparison key so variations like
 * "077 123 4567", "077-123-4567", "+94771234567", and "94771234567" match as one customer.
 */
export function normalizePhoneKey(phone?: string | null): string {
  if (!phone) return "";
  const trimmed = phone.trim();
  if (!trimmed) return "";

  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return trimmed.toLowerCase();

  // Canonicalize Sri Lankan numbers (+94XXXXXXXXX / 94XXXXXXXXX / 9-digit XXXXXXXXX -> 0XXXXXXXXX)
  if (digits.startsWith("94") && digits.length === 11) {
    return `0${digits.slice(2)}`;
  }
  if (digits.startsWith("0094") && digits.length === 13) {
    return `0${digits.slice(4)}`;
  }
  if (!digits.startsWith("0") && digits.length === 9) {
    return `0${digits}`;
  }
  return digits;
}

/**
 * Sanitize live phone input: digits only, max 10 digits (or 9 if not starting with 0).
 */
export function sanitizePhoneInput(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  return digits.startsWith("0") ? digits.slice(0, 10) : digits.slice(0, 9);
}

/**
 * Validates Sri Lankan phone numbers:
 * - 10 digits starting with 0 (e.g. 0711415147)
 * - 9 digits without leading 0 (e.g. 711415147)
 */
export function isValidSriLankanPhone(phone?: string | null): boolean {
  if (!phone) return false;
  const cleaned = phone.trim().replace(/\D/g, "");
  return /^0\d{9}$/.test(cleaned) || /^[1-9]\d{8}$/.test(cleaned);
}

/**
 * Returns a user-friendly validation error message for Sri Lankan phone numbers, or null if valid.
 */
export function getSriLankanPhoneError(
  phone?: string | null,
  required = true,
): string | null {
  const trimmed = (phone || "").trim();
  if (!trimmed) {
    return required ? "Phone number is required." : null;
  }
  if (!isValidSriLankanPhone(trimmed)) {
    return "Enter a valid Sri Lankan number (e.g. 0711415147 or 711415147).";
  }
  return null;
}

/**
 * Clean user-entered phone number before submitting to backend APIs
 * so duplicate customer records are not created from spacing/format differences.
 */
export function formatCleanPhone(phone?: string | null): string {
  if (!phone) return "";
  const key = normalizePhoneKey(phone);
  return key || phone.trim();
}
