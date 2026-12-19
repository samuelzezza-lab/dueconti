import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(process.cwd());
const route = readFileSync(join(root, "src/app/api/medora/documents/[documentId]/text/route.ts"), "utf8");
const limiter = readFileSync(join(root, "src/server/medora/rate-limit.ts"), "utf8");
const migration = readFileSync(join(root, "infra/medora/studio/migrations/20261219093000_sanita360_document_read_rate_limit.sql"), "utf8");

describe("document text read rate-limit contract", () => {
  it("uses a dedicated server-side scope and fails closed before reading Storage", () => {
    expect(limiter).toContain('"professional_document_read"');
    expect(route).toContain('"professional_document_read"');
    expect(route).toContain('consumeMedoraRateLimit');
    expect(route).toContain('"unavailable"');
    expect(route).toContain('"limited"');
    expect(route.indexOf("consumeMedoraRateLimit")).toBeLessThan(route.indexOf(".download(document.extracted_text_key)"));
  });

  it("limits the per-professional budget independently to 120 reads per hour", () => {
    expect(route).toContain('3600, 120');
    expect(route).toContain('"Retry-After": "3600"');
    expect(migration).toContain("'professional_document_read'");
    expect(migration).toContain("p_window_seconds NOT BETWEEN 1 AND 86400");
  });

  it("keeps the existing rate-limit RPC server-only", () => {
    expect(migration).toContain("SECURITY DEFINER");
    expect(migration).toContain("SET search_path = pg_catalog, medora");
  });
});
