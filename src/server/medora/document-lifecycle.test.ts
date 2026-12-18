import { describe, expect, it, vi } from "vitest";
import { completeDocumentDeletion } from "./document-lifecycle";

describe("completeDocumentDeletion", () => {
  it("removes bytes, persists the tombstone, then deletes metadata", async () => {
    const order: string[] = [];
    const result = await completeDocumentDeletion({
      removeStorage: async () => { order.push("storage"); return true; },
      writeTombstone: async () => { order.push("ledger"); return true; },
      finalizeDatabase: async () => { order.push("database"); return true; },
    });
    expect(result).toBe("completed");
    expect(order).toEqual(["storage", "ledger", "database"]);
  });

  it("does not write a tombstone or delete metadata when Storage fails", async () => {
    const ledger = vi.fn(async () => true);
    const database = vi.fn(async () => true);
    const result = await completeDocumentDeletion({
      removeStorage: async () => false,
      writeTombstone: ledger,
      finalizeDatabase: database,
    });
    expect(result).toBe("storage_failed");
    expect(ledger).not.toHaveBeenCalled();
    expect(database).not.toHaveBeenCalled();
  });

  it("retains DB metadata when tombstone persistence fails so deletion can be retried", async () => {
    const database = vi.fn(async () => true);
    const result = await completeDocumentDeletion({
      removeStorage: async () => true,
      writeTombstone: async () => false,
      finalizeDatabase: database,
    });
    expect(result).toBe("ledger_failed");
    expect(database).not.toHaveBeenCalled();
  });

  it("leaves a durable tombstone when DB finalization fails and supports retry", async () => {
    let ledgerExists = false;
    let databaseAttempts = 0;
    const run = () => completeDocumentDeletion({
      removeStorage: async () => true, // Storage remove is safe to repeat for an already-removed object.
      writeTombstone: async () => { ledgerExists = true; return true; },
      finalizeDatabase: async () => { databaseAttempts += 1; return databaseAttempts > 1; },
    });
    expect(await run()).toBe("database_failed");
    expect(ledgerExists).toBe(true);
    expect(await run()).toBe("completed");
    expect(databaseAttempts).toBe(2);
  });
});
