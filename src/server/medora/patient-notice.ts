export const PATIENT_NOTICE_VERSION = "sanita360-patient-notice-v1";

export type PatientNotice = {
  version: string;
  controllerName: string;
  contact: string;
  text: string;
};

export function getConfiguredPatientNotice(
  env: Record<string, string | undefined>,
): PatientNotice | null {
  const controllerName = env.MEDORA_PATIENT_CONTROLLER_NAME?.trim() ?? "";
  const contact = env.MEDORA_PATIENT_CONTACT?.trim() ?? "";
  const text = env.MEDORA_PATIENT_NOTICE_TEXT?.trim() ?? "";
  const version = env.MEDORA_PATIENT_NOTICE_VERSION?.trim() ?? "";
  if (
    version !== PATIENT_NOTICE_VERSION ||
    controllerName.length < 2 || controllerName.length > 200 ||
    contact.length < 5 || contact.length > 300 ||
    text.length < 100 || text.length > 12_000
  ) return null;
  return { version, controllerName, contact, text };
}
