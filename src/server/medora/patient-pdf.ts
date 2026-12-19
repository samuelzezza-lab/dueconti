const rtlLanguages = new Set(["ar", "fa", "ur"]);

export function escapePatientPdfHtml(value: string): string {
  const entities: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };
  return value.replace(/[&<>"']/g, (character) => entities[character] ?? character);
}

/**
 * Builds a self-contained, offline print document. The browser's native print
 * dialog is used so system fonts can render all 30 supported languages.
 * No external fonts, scripts, images, analytics, or remote resources are used.
 */
export function buildPatientPdfPrintHtml(input: {
  text: string;
  language: string;
  versionNumber: number;
}): string {
  const language = /^[a-z]{2,3}$/.test(input.language) ? input.language : "it";
  const direction = rtlLanguages.has(language) ? "rtl" : "auto";
  const content = escapePatientPdfHtml(input.text);
  const version = Number.isSafeInteger(input.versionNumber) && input.versionNumber > 0
    ? String(input.versionNumber)
    : "1";

  return `<!doctype html>
<html lang="${language}" dir="${direction}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">
<title>Istruzioni per il paziente</title>
<style>
@page { size: A4; margin: 20mm 18mm; }
* { box-sizing: border-box; }
html { color: #111827; background: #fff; font-family: Arial, "Noto Sans", sans-serif; }
body { margin: 0; font-size: 12pt; line-height: 1.65; }
header { border-bottom: 2px solid #1d4f73; padding-bottom: 12px; margin-bottom: 24px; }
h1 { margin: 0 0 5px; font-size: 20pt; line-height: 1.2; }
.subtitle { margin: 0; color: #475569; font-size: 9pt; }
main { white-space: pre-wrap; overflow-wrap: anywhere; word-break: normal; }
footer { border-top: 1px solid #cbd5e1; margin-top: 28px; padding-top: 10px; color: #475569; font-size: 8pt; }
@media screen { body { max-width: 820px; margin: 32px auto; padding: 32px 42px; box-shadow: 0 2px 20px #0002; } }
@media print { body { max-width: none; margin: 0; padding: 0; } }
</style>
</head>
<body>
<header>
<h1>Istruzioni per il paziente</h1>
<p class="subtitle">Copia revisionata e approvata dal professionista sanitario · Versione ${version}</p>
</header>
<main dir="${direction}">${content}</main>
<footer>Documento preparato con supporto digitale e revisionato dal professionista sanitario. In caso di dubbi, chiedere chiarimenti al professionista che lo ha consegnato.</footer>
</body>
</html>`;
}
