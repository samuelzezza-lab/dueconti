export type ProfessionalDocumentMeta = {
  sector: string;
  profession: string;
  title?: string;
  createdAt?: Date;
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

export function professionalDocumentTitle(content: string): string {
  const firstHeading = content.split("\n").map((line) => line.trim())
    .find((line) => line.length > 0);
  const cleaned = (firstHeading ?? "Documento professionale")
    .replace(/^#{1,6}\s*/, "")
    .replace(/[*_`]/g, "")
    .replace(/[^\p{L}\p{N} ._'-]/gu, "")
    .trim()
    .slice(0, 72);
  return cleaned || "Documento professionale";
}

export function professionalDocumentFilename(title: string): string {
  const safe = title.normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)
    .replace(/-+$/g, "");
  return safe || "documento-professionale";
}

export function buildProfessionalTextDocument(
  content: string,
  meta: ProfessionalDocumentMeta,
): string {
  const createdAt = meta.createdAt ?? new Date();
  const date = createdAt.toLocaleDateString("it-IT", {
    day: "2-digit", month: "2-digit", year: "numeric",
  });
  const title = meta.title?.trim() || professionalDocumentTitle(content);
  return [
    title,
    "",
    "Settore: " + meta.sector,
    "Professione: " + meta.profession,
    "Data: " + date,
    "",
    content.trim(),
    "",
    "---",
    "Bozza generata con assistenza AI. Verificare dati, calcoli, norme e contenuti prima dell'utilizzo.",
    "Il documento non costituisce certificazione, parere professionale o attestazione di conformità.",
    "",
  ].join("\n");
}

export function buildProfessionalPrintHtml(
  content: string,
  meta: ProfessionalDocumentMeta,
): string {
  const title = meta.title?.trim() || professionalDocumentTitle(content);
  const createdAt = meta.createdAt ?? new Date();
  const date = createdAt.toLocaleDateString("it-IT", {
    day: "2-digit", month: "long", year: "numeric",
  });
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
*{box-sizing:border-box}body{margin:0;padding:40px;color:#1d3448;font:14px/1.65 Arial, sans-serif}
header{border-bottom:2px solid #dce5ec;padding-bottom:18px;margin-bottom:26px}
.brand{font-size:10px;font-weight:700;letter-spacing:1.5px;color:#55738b;text-transform:uppercase}
h1{font-size:25px;line-height:1.25;margin:12px 0;color:#163a59}
.meta{font-size:11px;color:#61788b;display:flex;gap:18px;flex-wrap:wrap}
.content{white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.75 Arial,sans-serif}
footer{margin-top:34px;padding-top:12px;border-top:1px solid #dce5ec;color:#6b7f90;font-size:10px}
@page{size:A4;margin:18mm}
@media print{body{padding:0}header{break-after:avoid}}
</style>
</head>
<body>
<header>
<div class="brand">Assistente Lavoro · Documento di lavoro</div>
<h1>${escapeHtml(title)}</h1>
<div class="meta"><span>Settore: ${escapeHtml(meta.sector)}</span><span>Professione: ${escapeHtml(meta.profession)}</span><span>Data: ${escapeHtml(date)}</span></div>
</header>
<main class="content">${escapeHtml(content.trim())}</main>
<footer>Bozza generata con assistenza AI. Verificare dati, calcoli, norme e contenuti prima dell'utilizzo. Non costituisce certificazione, parere professionale o attestazione di conformità.</footer>
</body>
</html>`;
}
