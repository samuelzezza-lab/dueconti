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

  it("permanently retires all patient QR endpoints with HTTP 410", () => {
    const root = resolve(process.cwd(), "src/app/api");
    const retiredRoutes = [
      "patient/qr/claim/route.ts",
      "patient/qr/message/route.ts",
      "patient/qr/notice/route.ts",
      "medora/qr-shares/route.ts",
      "medora/qr-shares/versions/route.ts",
      "medora/qr-shares/revoke/route.ts",
    ];

    for (const route of retiredRoutes) {
      const source = readFileSync(resolve(root, route), "utf8");
      expect(source, route).toContain("status: 410");
      expect(source, route).toContain("flusso QR");
    }
  });
});
