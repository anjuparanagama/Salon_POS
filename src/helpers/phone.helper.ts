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

  // Canonicalize Sri Lankan numbers (+94XXXXXXXXX / 94XXXXXXXXX -> 0XXXXXXXXX)
  if (digits.startsWith("94") && digits.length === 11) {
    return `0${digits.slice(2)}`;
  }
  if (digits.startsWith("0094") && digits.length === 13) {
    return `0${digits.slice(4)}`;
  }
  return digits;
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
