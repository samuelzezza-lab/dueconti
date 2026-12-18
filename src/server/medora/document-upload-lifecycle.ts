export type MedoraUploadBucket = "sanita360-document-quarantine" | "sanita360-private-documents";

/**
 * Best-effort rollback for an upload that has not been committed as usable.
 * Returns false if any object removal fails; callers must never report cleanup
 * as complete in that case. Repeating the operation is safe.
 */
export async function cleanupMedoraUploadArtifacts(input: {
  quarantineKeys?: readonly string[];
  privateKeys?: readonly string[];
  remove: (bucket: MedoraUploadBucket, keys: readonly string[]) => Promise<boolean>;
}): Promise<boolean> {
  const groups: readonly [MedoraUploadBucket, readonly string[]][] = [
    ["sanita360-document-quarantine", input.quarantineKeys ?? []],
    ["sanita360-private-documents", input.privateKeys ?? []],
  ];
  let complete = true;
  for (const [bucket, keys] of groups) {
    if (keys.length === 0) continue;
    try {
      if (!(await input.remove(bucket, keys))) complete = false;
    } catch {
      complete = false;
    }
  }
  return complete;
}
