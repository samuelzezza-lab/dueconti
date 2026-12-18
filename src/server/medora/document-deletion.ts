/**
 * Build a bounded list of private Storage objects belonging to one document.
 * Reject any key that escapes the tenant/document prefix before deletion.
 */
export function collectSafeDocumentObjectKeys(input: {
  organizationId: string;
  documentId: string;
  documentObjectKey: string;
  extractedTextKey: string | null;
  versionObjectKeys: readonly string[];
}): string[] | null {
  const prefix = input.organizationId + "/" + input.documentId + "/";
  const candidates = [
    input.documentObjectKey,
    ...(input.extractedTextKey ? [input.extractedTextKey] : []),
    ...input.versionObjectKeys,
  ];
  if (candidates.length > 502) return null;

  const unique = new Set<string>();
  for (const key of candidates) {
    if (
      typeof key !== "string" ||
      key.length < prefix.length + 1 ||
      key.length > 1_024 ||
      !key.startsWith(prefix) ||
      key.startsWith("/") ||
      key.includes("\\") ||
      key.includes("\u0000") ||
      key.split("/").some((part) => part === "." || part === ".." || part.length === 0)
    ) return null;
    unique.add(key);
  }
  return [...unique];
}


/** Convert one quarantine-folder listing page into bounded, tenant-scoped object keys. */
export function collectSafeQuarantineObjectKeys(input: {
  organizationId: string;
  documentId: string;
  entries: readonly { name: string; id: string | null }[];
}): string[] | null {
  if (input.entries.length > 500) return null;
  const prefix = input.organizationId + "/" + input.documentId + "/";
  const keys: string[] = [];
  for (const entry of input.entries) {
    if (
      !entry || typeof entry.name !== "string" || !entry.id ||
      entry.name.length < 1 || entry.name.length > 255 ||
      entry.name.includes("/") || entry.name.includes("\\\\") ||
      entry.name.includes("\\u0000") || entry.name === "." || entry.name === ".."
    ) return null;
    keys.push(prefix + entry.name);
  }
  return [...new Set(keys)];
}
