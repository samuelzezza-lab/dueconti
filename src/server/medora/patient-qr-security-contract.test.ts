import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(process.cwd(), "src/app/api");

describe("patient QR security contract", () => {
  it("permanently retires patient QR claim and message disclosure endpoints", () => {
    const claim = readFileSync(join(root, "patient/qr/claim/route.ts"), "utf8");
    const message = readFileSync(join(root, "patient/qr/message/route.ts"), "utf8");
    const notice = readFileSync(join(root, "patient/qr/notice/route.ts"), "utf8");
    for (const source of [claim, message, notice]) {
      expect(source).toContain("status: 410");
      expect(source).toContain("flusso QR paziente è stato ritirato");
    }
  });

  it("keeps the patient QR page inaccessible", () => {
    const page = readFileSync(resolve(process.cwd(), "src/app/patient/qr/page.tsx"), "utf8");
    expect(page).toContain("notFound()");
  });

  it("permanently retires the legacy QR version endpoint", () => {
    const source = readFileSync(join(root, "medora/qr-shares/versions/route.ts"), "utf8");
    expect(source).toContain("status: 410");
    expect(source).toContain("flusso QR è stato ritirato");
  });

  it("permanently retires legacy QR revocation", () => {
    const source = readFileSync(join(root, "medora/qr-shares/revoke/route.ts"), "utf8");
    expect(source).toContain("status: 410");
  });

  it("permanently retires legacy QR management", () => {
    const source = readFileSync(join(root, "medora/qr-shares/route.ts"), "utf8");
    expect(source).toContain("status: 410");
    expect(source).toContain("flusso QR è stato ritirato");
  });
});
