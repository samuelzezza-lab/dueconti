import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(process.cwd());
const retentionMigration = readFileSync(join(root, "infra/medora/studio/migrations/0030_sanita360_ephemeral_retention_cleanup.sql"), "utf8");
const ledgerMigration = readFileSync(join(root, "supabase/migrations/20261218160000_sanita360_deletion_ledger.sql"), "utf8");
const exportStorage = readFileSync(join(root, "infra/medora/backup/export-storage.mjs"), "utf8");
const createBackup = readFileSync(join(root, "infra/medora/backup/create-encrypted-backup.sh"), "utf8");
const restoreBackup = readFileSync(join(root, "infra/medora/backup/restore-encrypted-backup.sh"), "utf8");
const reconcileLedger = readFileSync(join(root, "infra/medora/backup/reconcile-deletion-ledger.mjs"), "utf8");

describe("Sanità360 retention and disaster-recovery security contract", () => {
  it("limits scheduled cleanup to ephemeral OAuth and QR data with explicit grace periods", () => {
    expect(retentionMigration).toContain("calendar_oauth_states");
    expect(retentionMigration).toContain("interval '24 hours'");
    expect(retentionMigration).toContain("qr_shares");
    expect(retentionMigration).toContain("interval '30 days'");
    expect(retentionMigration).toContain("patient_session_expires_at");
    expect(retentionMigration).toContain("30 3 * * *");
    expect(retentionMigration).not.toMatch(/DELETE\s+FROM\s+medora\.(documents|patient_message_versions|audit_events)/i);
    expect(retentionMigration).toContain("TO service_role");
  });

  it("keeps the restore-resistant deletion ledger private and outside ordinary Storage exports", () => {
    expect(ledgerMigration).toContain("values ('sanita360-deletion-ledger', 'sanita360-deletion-ledger', false");
    expect(exportStorage).toContain('new Set(["sanita360-deletion-ledger"])');
    expect(exportStorage).toContain("if (excludedBuckets.has(bucket.name)) continue");
    expect(ledgerMigration).toContain("to service_role");
  });

  it("requires a quiesced source, encrypted archive, and a project-bound isolated restore", () => {
    expect(createBackup).toContain('BACKUP_QUIESCED');
    expect(createBackup).toContain('BACKUP_QUIESCED" != "YES"');
    expect(createBackup).toContain("SANITA360_SECURE_TMPDIR");
    expect(createBackup).toContain('[[ "$temporary_fs" != "tmpfs"');
    expect(createBackup).toContain('temporary_options," != *",noswap,"*');
    expect(createBackup).toContain('mktemp -d "$SANITA360_SECURE_TMPDIR/sanita360-backup.XXXXXX"');
    expect(createBackup).toContain('age -r "$AGE_RECIPIENT"');
    expect(restoreBackup).toContain("SANITA360_SECURE_TMPDIR");
    expect(restoreBackup).toContain('[[ "$temporary_fs" != "tmpfs"');
    expect(restoreBackup).toContain('temporary_options," != *",noswap,"*');
    expect(restoreBackup).toContain('mktemp -d "$SANITA360_SECURE_TMPDIR/sanita360-restore.XXXXXX"');
    expect(createBackup).toContain("export-storage.mjs");
    expect(restoreBackup).toContain('RESTORE_TARGET_ENV" != "isolated"');
    expect(restoreBackup).toContain('RESTORE_TO_${target_url}');
    expect(restoreBackup).toContain("restore-target-empty.sql");
    expect(restoreBackup).toContain("reconcile-deletion-ledger.mjs");
  });

  it("replays tombstones from the source project only after validating the exact destination and deleting restored objects", () => {
    expect(reconcileLedger).toContain("sourceRef === targetRef");
    expect(reconcileLedger).toContain("expectedSourceProjectRef");
    expect(reconcileLedger).toContain("RECONCILE_DELETIONS_TO_");
    expect(reconcileLedger.indexOf('method: "DELETE"')).toBeLessThan(reconcileLedger.indexOf('"/rest/v1/rpc/apply_document_deletion_tombstone"'));
    expect(reconcileLedger).toContain("keys.length > 100_000");
  });
});
