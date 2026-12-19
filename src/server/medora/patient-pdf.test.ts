import { describe, expect, it } from "vitest";
import { buildPatientPdfPrintHtml, escapePatientPdfHtml } from "./patient-pdf";

describe("patient PDF print document", () => {
  it("escapes HTML and script payloads instead of interpreting them", () => {
    const source = '<script>alert("x")</script><img src=x onerror=alert(1)>&';
    const html = buildPatientPdfPrintHtml({ text: source, language: "it", versionNumber: 1 });

    expect(html).toContain("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
    expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;&amp;");
    expect(html).not.toContain("<script>alert");
    expect(html).not.toContain("<img src=x");
  });

  it("uses right-to-left layout only for supported RTL languages", () => {
    const arabic = buildPatientPdfPrintHtml({ text: "تعليمات", language: "ar", versionNumber: 2 });
    const italian = buildPatientPdfPrintHtml({ text: "Istruzioni", language: "it", versionNumber: 2 });

    expect(arabic).toContain('<html lang="ar" dir="rtl">');
    expect(italian).toContain('<html lang="it" dir="auto">');
  });

  it("falls back to Italian for malformed language tags and version numbers", () => {
    const html = buildPatientPdfPrintHtml({
      text: "Test",
      language: 'it"><script>',
      versionNumber: Number.NaN,
    });

    expect(html).toContain('<html lang="it" dir="auto">');
    expect(html).toContain("Versione 1");
    expect(html).not.toContain("<script>");
  });

  it("contains no remote resources, external scripts, or external fonts", () => {
    const html = buildPatientPdfPrintHtml({ text: "Test", language: "en", versionNumber: 3 });

    expect(html).toContain("default-src 'none'");
    expect(html).not.toMatch(/<script\b/i);
    expect(html).not.toMatch(/https?:\/\//i);
    expect(html).not.toMatch(/@import\s+url/i);
  });

  it("escapes all HTML metacharacters in the approved text", () => {
    expect(escapePatientPdfHtml("& < > \" '")).toBe("&amp; &lt; &gt; &quot; &#39;");
  });
});
