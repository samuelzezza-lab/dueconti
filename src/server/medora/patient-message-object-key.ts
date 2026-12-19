const canonicalUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isSafePatientMessageObjectKey(value: unknown, language: unknown): value is string {
  if (typeof value !== "string" || typeof language !== "string" || !/^[a-z]{2,3}$/.test(language)) return false;
  const parts = value.split("/");
  return parts.length === 5 &&
    canonicalUuid.test(parts[0]) &&
    canonicalUuid.test(parts[1]) &&
    parts[2] === "patient-messages" &&
    parts[3] === language &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.txt$/i.test(parts[4]);
}
