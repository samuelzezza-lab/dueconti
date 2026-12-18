import { describe, expect, it } from "vitest";
import { isPatientQrReleaseEnabled, PATIENT_QR_RELEASE_ENABLED } from "../src/server/medora/patient-qr-release";

describe("patient QR release gate", () => {
  it("remains closed until independent recipient verification and legal release are implemented", () => {
    expect(PATIENT_QR_RELEASE_ENABLED).toBe(false);
    expect(isPatientQrReleaseEnabled()).toBe(false);
  });
});
