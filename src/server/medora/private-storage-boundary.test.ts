import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(process.cwd(), "src/app/api/medora");

describe("private document storage boundaries", () => {
  it.each([
    ["ai/route.ts", ".download("],
    ["documents/[documentId]/text/route.ts", ".download("],
    ["documents/[documentId]/route.ts", ".remove("],
    ["documents/route.ts", ".upload("],
    ["qr-shares/versions/route.ts", ".upload("],
  ])("authorizes department access before storage operations in %s", (path, operation) => {
    const source = readFileSync(join(root, path), "utf8");
    const guard = source.indexOf("if (!departmentAccess.allowed)");
    const storage = source.indexOf(operation);
    expect(guard, `${path} must have an explicit department denial`).toBeGreaterThanOrEqual(0);
    expect(storage, `${path} must contain the expected private storage operation`).toBeGreaterThan(guard);
  });
});
