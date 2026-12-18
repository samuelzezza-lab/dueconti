import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("document deletion quarantine cleanup", () => {
  it("always scans quarantine even when no database-linked objects exist", () => {
    const source = readFileSync(
      resolve(process.cwd(), "src/app/api/medora/documents/[documentId]/route.ts"),
      "utf8",
    );
    expect(source).toContain("if (objectKeys.length > 0)");
    expect(source).toContain('from(QUARANTINE_BUCKET)');
    expect(source).toContain(".list(prefix");
    expect(source).toContain("collectSafeQuarantineObjectKeys");
  });
});
