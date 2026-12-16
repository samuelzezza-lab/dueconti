import { describe, expect, it } from "vitest";
import { detectMedoraUploadType, uploadSignatureMatches } from "../src/server/medora/file-validation";

describe("Medora upload signature validation", () => {
  it("recognizes PDF, JPEG, PNG, WebP and TIFF signatures", () => {
    expect(detectMedoraUploadType(new TextEncoder().encode("%PDF-1.7"))).toBe("application/pdf");
    expect(detectMedoraUploadType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(detectMedoraUploadType(new Uint8Array([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]))).toBe("image/png");
    expect(detectMedoraUploadType(new TextEncoder().encode("RIFF0000WEBP"))).toBe("image/webp");
    expect(detectMedoraUploadType(new Uint8Array([0x49,0x49,0x2a,0x00]))).toBe("image/tiff");
  });

  it("recognizes HEIF and AVIF brands in ISO-BMFF containers", () => {
    const heif = new Uint8Array(12);
    heif.set(new TextEncoder().encode("ftypmif1"), 4);
    const avif = new Uint8Array(12);
    avif.set(new TextEncoder().encode("ftypavif"), 4);
    expect(detectMedoraUploadType(heif)).toBe("image/heif");
    expect(detectMedoraUploadType(avif)).toBe("image/avif");
    expect(uploadSignatureMatches(heif, "image/heif")).toBe(true);
  });

  it("matches the declared type to the file signature", () => {
    expect(uploadSignatureMatches(new TextEncoder().encode("%PDF-1.7"), "application/pdf")).toBe(true);
    expect(uploadSignatureMatches(new TextEncoder().encode("%PDF-1.7"), "image/png")).toBe(false);
    expect(uploadSignatureMatches(new TextEncoder().encode("hello world"), "text/plain")).toBe(true);
    expect(uploadSignatureMatches(new TextEncoder().encode("hello world"), "application/pdf")).toBe(false);
  });

  it("accepts ZIP office containers only for supported package types", () => {
    const zip = new Uint8Array([0x50,0x4b,0x03,0x04,0,0,0,0]);
    expect(uploadSignatureMatches(zip, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")).toBe(true);
    expect(uploadSignatureMatches(zip, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")).toBe(true);
    expect(uploadSignatureMatches(zip, "image/jpeg")).toBe(false);
  });

  it("rejects empty, binary-unknown and unsupported payloads", () => {
    expect(detectMedoraUploadType(new Uint8Array([]))).toBeNull();
    expect(uploadSignatureMatches(new Uint8Array([0,1,2,3,4]), "application/pdf")).toBe(false);
    expect(uploadSignatureMatches(new TextEncoder().encode("text"), "application/x-msdownload")).toBe(false);
  });
});
