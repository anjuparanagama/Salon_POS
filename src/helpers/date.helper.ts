/**
 * Returns today's local date in YYYY-MM-DD format.
 */
export function getLocalTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Returns true if an appointment date (YYYY-MM-DD) is strictly in the future compared to today.
 */
export function isFutureAppointmentDate(dateStr?: string | null): boolean {
  if (!dateStr) return false;
  const clean = dateStr.trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return false;
  return clean > getLocalTodayDateStr();
}

/**
 * Returns true if an appointment date (YYYY-MM-DD) is strictly in the past compared to today.
 */
export function isPastAppointmentDate(dateStr?: string | null): boolean {
  if (!dateStr) return false;
  const clean = dateStr.trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return false;
  return clean < getLocalTodayDateStr();
}
