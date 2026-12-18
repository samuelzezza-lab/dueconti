export type DocumentDeletionStage = "storage_failed" | "ledger_failed" | "database_failed" | "completed";

/**
 * Enforces the irreversible deletion order:
 * remove object bytes, persist a restore-resistant tombstone, then remove DB metadata.
 * A failed stage leaves enough metadata/ledger state for a safe retry.
 */
export async function completeDocumentDeletion(input: {
  removeStorage: () => Promise<boolean>;
  writeTombstone: () => Promise<boolean>;
  finalizeDatabase: () => Promise<boolean>;
}): Promise<DocumentDeletionStage> {
  if (!(await input.removeStorage())) return "storage_failed";
  if (!(await input.writeTombstone())) return "ledger_failed";
  if (!(await input.finalizeDatabase())) return "database_failed";
  return "completed";
}
