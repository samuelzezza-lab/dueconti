import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { isPatientQrReleaseEnabled, PATIENT_QR_RELEASE_ENABLED } from "./patient-qr-release";

const originalFlag = process.env.PATIENT_QR_RELEASE_ENABLED;

afterEach(() => {
  if (originalFlag === undefined) delete process.env.PATIENT_QR_RELEASE_ENABLED;
  else process.env.PATIENT_QR_RELEASE_ENABLED = originalFlag;
});

describe("patient QR release gate", () => {
  it("cannot be enabled by an environment variable", () => {
    process.env.PATIENT_QR_RELEASE_ENABLED = "true";
    expect(PATIENT_QR_RELEASE_ENABLED).toBe(false);
    expect(isPatientQrReleaseEnabled()).toBe(false);
  });

  it("keeps every patient-content disclosure and QR creation endpoint gated", () => {
    const root = resolve(process.cwd(), "src/app/api");
    const gatedRoutes = [
      "patient/qr/claim/route.ts",
      "patient/qr/message/route.ts",
      "medora/qr-shares/route.ts",
    ];

    for (const route of gatedRoutes) {
      const source = readFileSync(resolve(root, route), "utf8");
      expect(source, route).toContain("isPatientQrReleaseEnabled");
    }
  });
});
