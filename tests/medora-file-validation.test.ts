import { describe, expect, it } from "vitest";
import {
  detectMedoraUploadType,
  officePackageMatches,
  uploadSignatureMatches,
} from "../src/server/medora/file-validation";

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

  it("matches simple declared media types to file signatures", () => {
    expect(uploadSignatureMatches(new TextEncoder().encode("%PDF-1.7"), "application/pdf")).toBe(true);
    expect(uploadSignatureMatches(new TextEncoder().encode("%PDF-1.7"), "image/png")).toBe(false);
    expect(uploadSignatureMatches(new TextEncoder().encode("hello world"), "text/plain")).toBe(true);
    expect(uploadSignatureMatches(new TextEncoder().encode("hello world"), "application/pdf")).toBe(false);
  });

  it("requires the actual DOCX or XLSX package structure, not only a ZIP signature", () => {
    const zip = new Uint8Array([0x50,0x4b,0x03,0x04,0,0,0,0]);
    const docx = [{ path: "[Content_Types].xml" }, { path: "word/document.xml" }];
    const xlsx = [{ path: "[Content_Types].xml" }, { path: "xl/workbook.xml" }];
    expect(uploadSignatureMatches(zip, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")).toBe(false);
    expect(uploadSignatureMatches(zip, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")).toBe(false);
    expect(uploadSignatureMatches(zip, "application/vnd.openxmlformats-officedocument.wordprocessingml.document", docx)).toBe(true);
    expect(uploadSignatureMatches(zip, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx)).toBe(true);
    expect(uploadSignatureMatches(zip, "application/vnd.openxmlformats-officedocument.wordprocessingml.document", xlsx)).toBe(false);
  });

  it("distinguishes legacy Word and Excel compound-document streams", () => {
    const ole = new Uint8Array([0xd0,0xcf,0x11,0xe0,0xa1,0xb1,0x1a,0xe1]);
    expect(uploadSignatureMatches(ole, "application/msword", [{ path: "WordDocument" }])).toBe(true);
    expect(uploadSignatureMatches(ole, "application/vnd.ms-excel", [{ path: "Workbook" }])).toBe(true);
    expect(uploadSignatureMatches(ole, "application/msword", [{ path: "Workbook" }])).toBe(false);
    expect(uploadSignatureMatches(ole, "application/vnd.ms-excel", [{ path: "WordDocument" }])).toBe(false);
  });

  it("checks ODT mimetype and rejects traversal or duplicate package entries", () => {
    expect(officePackageMatches([{ path: "mimetype", contentPrefix: "application/vnd.oasis.opendocument.text" }], "application/vnd.oasis.opendocument.text")).toBe(true);
    expect(officePackageMatches([{ path: "mimetype", contentPrefix: "application/vnd.oasis.opendocument.spreadsheet" }], "application/vnd.oasis.opendocument.text")).toBe(false);
    expect(officePackageMatches([{ path: "../word/document.xml" }], "application/vnd.openxmlformats-officedocument.wordprocessingml.document")).toBe(false);
    expect(officePackageMatches([{ path: "[Content_Types].xml" }, { path: "[Content_Types].xml" }, { path: "word/document.xml" }], "application/vnd.openxmlformats-officedocument.wordprocessingml.document")).toBe(false);
  });

  it("rejects empty, binary-unknown and unsupported payloads", () => {
    expect(detectMedoraUploadType(new Uint8Array([]))).toBeNull();
    expect(uploadSignatureMatches(new Uint8Array([0,1,2,3,4]), "application/pdf")).toBe(false);
    expect(uploadSignatureMatches(new TextEncoder().encode("text"), "application/x-msdownload")).toBe(false);
  });
  it("bounds Office package metadata and rejects unsafe entry path forms", () => {
    const tooMany = Array.from({ length: 10_001 }, (_, index) => ({ path: `entry-${index}` }));
    expect(officePackageMatches(tooMany, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")).toBe(false);
    for (const unsafePath of ["/word/document.xml", "word\\\\document.xml", "word//document.xml", "word/./document.xml", "word/../document.xml"]) {
      expect(officePackageMatches([
        { path: "[Content_Types].xml" },
        { path: "word/document.xml" },
        { path: unsafePath },
      ], "application/vnd.openxmlformats-officedocument.wordprocessingml.document")).toBe(false);
    }
  });

});
