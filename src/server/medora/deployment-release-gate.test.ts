import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const workflow = readFileSync(
  resolve(process.cwd(), ".github/workflows/cloudflare-deploy.yml"),
  "utf8",
);

describe("Sanità360 production deployment release gate", () => {
  it("requires a separate explicit production approval variable", () => {
    expect(workflow).toContain(
      "SANITA360_PRODUCTION_RELEASE_APPROVED: ${{ vars.SANITA360_PRODUCTION_RELEASE_APPROVED }}",
    );
    expect(workflow).toContain(
      'test "${SANITA360_PRODUCTION_RELEASE_APPROVED}" = "true"',
    );
  });

  it("checks release approval before installing dependencies or deploying", () => {
    const approval = workflow.indexOf('test "${SANITA360_PRODUCTION_RELEASE_APPROVED}" = "true"');
    const install = workflow.indexOf("npm ci --no-audit --no-fund");
    const deploy = workflow.indexOf("npm run deploy");
    expect(approval).toBeGreaterThan(-1);
    expect(install).toBeGreaterThan(approval);
    expect(deploy).toBeGreaterThan(install);
  });
});
