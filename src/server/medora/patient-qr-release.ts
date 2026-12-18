/**
 * Release gate for patient-facing QR delivery of health-related instructions.
 *
 * The current recipient step is a self-declaration, not an independent identity
 * verification. Do not enable patient delivery until a verified recipient
 * mechanism (for example, a properly designed OTP flow), controller approval,
 * DPIA/legal review where required, and end-to-end security tests are complete.
 *
 * This is intentionally hard-disabled in code: an environment variable alone
 * must not be able to turn on disclosure of patient health information.
 */
export const PATIENT_QR_RELEASE_ENABLED = false;

export function isPatientQrReleaseEnabled(): boolean {
  return PATIENT_QR_RELEASE_ENABLED;
}
