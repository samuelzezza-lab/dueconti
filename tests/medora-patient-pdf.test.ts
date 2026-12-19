import { describe, expect, it } from "vitest";
import { buildPatientPdfPrintHtml, escapePatientPdfHtml } from "../src/server/medora/patient-pdf";

describe("patient PDF print document", () => {
  it("escapes untrusted content instead of interpreting markup", () => {
    expect(escapePatientPdfHtml("<script>alert('x')</script> & note"))
      .toBe("&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt; &amp; note");
  });

  it("creates a self-contained printable HTML document without external resources", () => {
    const html = buildPatientPdfPrintHtml({
      text: "Indicazioni: mantenere la terapia prescritta.\nControllo: lunedì.",
      language: "it",
      versionNumber: 3,
    });
    expect(html).toContain("<meta charset=\"utf-8\">");
    expect(html).toContain("Versione 3");
    expect(html).toContain("Indicazioni: mantenere la terapia prescritta.");
    expect(html).not.toMatch(/https?:\/\//i);
    expect(html).not.toContain("<script");
  });

  it("sets right-to-left layout for Arabic and Persian", () => {
    expect(buildPatientPdfPrintHtml({ text: "مرحبا", language: "ar", versionNumber: 1 }))
      .toContain('<html lang="ar" dir="rtl">');
    expect(buildPatientPdfPrintHtml({ text: "سلام", language: "fa", versionNumber: 1 }))
      .toContain('<html lang="fa" dir="rtl">');
  });

  it("falls back to Italian metadata for invalid language codes", () => {
    expect(buildPatientPdfPrintHtml({ text: "Test", language: "bad code", versionNumber: 0 }))
      .toContain('<html lang="it" dir="auto">');
  });
});
