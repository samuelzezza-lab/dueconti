import { createHash } from "node:crypto";

export type PatientNotice = {
  version: string;
  controllerName: string;
  contact: string;
  text: string;
  updatedAt?: string;
};

export function normalizePatientNotice(input: {
  version: unknown;
  controllerName: unknown;
  contact: unknown;
  text: unknown;
  updatedAt?: unknown;
}): PatientNotice | null {
  const updatedAtValid = input.updatedAt === undefined || (
    typeof input.updatedAt === "string" &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(input.updatedAt) &&
    Number.isFinite(Date.parse(input.updatedAt)) &&
    (() => {
      const normalized = input.updatedAt!.replace(/\.(\d{1,3})Z$/, (_, fraction: string) => `.${fraction.padEnd(3, "0")}Z`);
      const canonical = new Date(input.updatedAt!).toISOString();
      return canonical === normalized || (canonical.endsWith(".000Z") && canonical.slice(0, -5) + "Z" === input.updatedAt);
    })()
  );

  if (
    !updatedAtValid ||
    typeof input.version !== "string" || !/^[a-f0-9]{64}$/.test(input.version) ||
    typeof input.controllerName !== "string" || input.controllerName.trim().length < 2 || input.controllerName.trim().length > 200 ||
    typeof input.contact !== "string" || input.contact.trim().length < 5 || input.contact.trim().length > 300 ||
    typeof input.text !== "string" || input.text.trim().length < 100 || input.text.trim().length > 12_000
  ) return null;

  const controllerName = input.controllerName.trim();
  const contact = input.contact.trim();
  const text = input.text.trim();
  if (createPatientNoticeVersion(controllerName, contact, text) !== input.version) return null;

  return {
    version: input.version,
    controllerName,
    contact,
    text,
    ...(typeof input.updatedAt === "string" ? { updatedAt: input.updatedAt } : {}),
  };
}

export function createPatientNoticeVersion(controllerName: string, contact: string, text: string): string {
  return createHash("sha256")
    .update(JSON.stringify([controllerName.trim(), contact.trim(), text.trim()]), "utf8")
    .digest("hex");
}
