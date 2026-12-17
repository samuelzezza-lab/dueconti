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
