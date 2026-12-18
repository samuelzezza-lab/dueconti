const auditMetadataKeys = new Set([
  "task", "extraction_method", "page_count", "text_characters",
  "appointment_type", "starts_at", "ends_at", "assigned_to",
  "operation", "unit_code", "provider", "model", "status",
  "target_language", "version_number", "document_count",
  "byte_size", "duration_ms", "success", "reason_code",
]);

export function isValidMedoraAuditLimit(value: string): boolean {
  if (!/^\\d{1,3}$/.test(value)) return false;
  const limit = Number(value);
  return Number.isInteger(limit) && limit >= 1 && limit <= 100;
}

export function isValidMedoraAuditCursor(value: string): boolean {
  return /^\\d{1,20}$/.test(value) && !/^0+$/.test(value);
}

export function sanitizeMedoraAuditMetadata(value: unknown): Record<string, string | number | boolean | null> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const safe: Record<string, string | number | boolean | null> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    if (!auditMetadataKeys.has(key)) continue;
    if (typeof item === "string") safe[key] = item.replace(/[\\r\\n\\t]/g, " ").slice(0, 120);
    else if (typeof item === "number" && Number.isFinite(item)) safe[key] = item;
    else if (typeof item === "boolean" || item === null) safe[key] = item;
  }
  return safe;
}
