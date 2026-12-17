export type DocumentDeletionPlan =
  | { ok: true; prefix: string; objectKeys: string[] }
  | { ok: false; reason: "invalid_original_key" | "invalid_version_key" | "too_many_objects" };

function isSafeObjectKey(key: unknown, prefix: string): key is string {
  if (typeof key !== "string" || key.length === 0 || key.length > 1024) return false;
  if (!key.startsWith(prefix) || key.startsWith("/") || key.includes("\\") || key.includes("..")) return false;
  const segments = key.split("/");
  return segments.every((segment) => segment.length > 0 && segment !== "." && segment !== "..");
}

/**
 * Builds a bounded, tenant-scoped Storage deletion plan from database-owned
 * keys. Never accepts browser-supplied paths and never broadens to a folder.
 */
export function buildDocumentDeletionPlan(input: {
  organizationId: string;
  documentId: string;
  originalObjectKey: unknown;
  versionObjectKeys: unknown[];
}): DocumentDeletionPlan {
  const prefix = `${input.organizationId}/${input.documentId}/`;
  if (!isSafeObjectKey(input.originalObjectKey, prefix)) {
    return { ok: false, reason: "invalid_original_key" };
  }
  if (input.versionObjectKeys.some((key) => !isSafeObjectKey(key, prefix))) {
    return { ok: false, reason: "invalid_version_key" };
  }
  const objectKeys = [...new Set([input.originalObjectKey as string, ...(input.versionObjectKeys as string[])])];
  if (objectKeys.length > 501) return { ok: false, reason: "too_many_objects" };
  return { ok: true, prefix, objectKeys };
}
