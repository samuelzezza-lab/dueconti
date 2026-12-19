import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isPatientQrReleaseEnabled, PATIENT_QR_RELEASE_ENABLED } from "../src/server/medora/patient-qr-release";

describe("patient QR release gate", () => {
  it("remains closed until independent recipient verification and legal release are implemented", () => {
    expect(PATIENT_QR_RELEASE_ENABLED).toBe(false);
    expect(isPatientQrReleaseEnabled()).toBe(false);
  });
});


describe("patient QR release visibility", () => {
  it("keeps the legacy QR endpoint permanently retired", () => {
    const route = readFileSync(new URL("../src/app/api/medora/qr-shares/route.ts", import.meta.url), "utf8");
    expect(route).toContain("status: 410");
    expect(route).toContain("flusso QR è stato ritirato");
  });
});
