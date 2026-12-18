import { isCanonicalIsoInstant } from "./iso-instant";

/** Validate a complete appointment window, capped at one calendar workday. */
export function isValidAppointmentWindow(
  start: unknown,
  end: unknown,
  maxDurationMs = 24 * 60 * 60 * 1000,
): start is string {
  if (!isCanonicalIsoInstant(start) || !isCanonicalIsoInstant(end)) return false;
  const duration = Date.parse(end) - Date.parse(start);
  return Number.isFinite(maxDurationMs) && maxDurationMs > 0 &&
    duration > 0 && duration <= maxDurationMs;
}
