export const medoraUploadMediaTypes = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
  "text/rtf",
  "application/rtf",
  "application/vnd.oasis.opendocument.text",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "image/avif",
  "image/tiff",
] as const;

export type MedoraUploadMediaType = (typeof medoraUploadMediaTypes)[number];

const ZIP_BASED_TYPES = new Set<MedoraUploadMediaType>([
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.oasis.opendocument.text",
]);
const OLE_BASED_TYPES = new Set<MedoraUploadMediaType>([
  "application/msword",
  "application/vnd.ms-excel",
]);

function startsWith(bytes: Uint8Array, signature: number[]): boolean {
  return signature.every((value, index) => bytes[index] === value);
}

function ascii(bytes: Uint8Array, start: number, length: number): string {
  return String.fromCharCode(...bytes.slice(start, start + length));
}

/** Detect common file signatures; never trust a browser-supplied MIME type alone. */
export function detectMedoraUploadType(bytes: Uint8Array): MedoraUploadMediaType | null {
  if (bytes.length < 4) return null;
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "application/pdf";
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP") return "image/webp";
  if (startsWith(bytes, [0x49, 0x49, 0x2a, 0x00]) || startsWith(bytes, [0x4d, 0x4d, 0x00, 0x2a])) return "image/tiff";

  if (bytes.length >= 12 && ascii(bytes, 4, 4) === "ftyp") {
    const brand = ascii(bytes, 8, 4);
    if (["avif", "avis"].includes(brand)) return "image/avif";
    if (["heic", "heix", "hevc", "hevx"].includes(brand)) return "image/heic";
    if (["mif1", "msf1"].includes(brand)) return "image/heif";
  }

  if (startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])) {
    return "application/msword";
  }
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  if (ascii(bytes, 0, 5) === "{\\rtf") return "application/rtf";

  try {
    const decoded = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (!decoded.includes("\u0000") && decoded.trim().length > 0) return "text/plain";
  } catch {
    return null;
  }
  return null;
}

/**
 * ZIP/compound-file metadata extracted by a hardened, isolated parser.
 * That parser must cap expanded bytes, entry count and compression ratio.
 */
export type OfficePackageEntry = {
  path: string;
  /** First bytes of the ODT mimetype entry, when present. */
  contentPrefix?: string;
};

const MAX_OFFICE_ENTRIES = 10_000;

export function officePackageMatches(
  entries: readonly OfficePackageEntry[],
  claimedType: string,
): boolean {
  if (entries.length === 0 || entries.length > MAX_OFFICE_ENTRIES) return false;
  const paths = new Set<string>();
  for (const entry of entries) {
    if (
      !entry.path ||
      entry.path.startsWith("/") ||
      entry.path.includes("\\") ||
      entry.path.split("/").some((part) => part === ".." || part === "." || part === "")
    ) return false;
    if (paths.has(entry.path)) return false;
    paths.add(entry.path);
  }

  if (claimedType === "application/msword") {
    return paths.has("WordDocument") && !paths.has("Workbook") && !paths.has("Book");
  }
  if (claimedType === "application/vnd.ms-excel") {
    return (paths.has("Workbook") || paths.has("Book")) && !paths.has("WordDocument");
  }
  if (claimedType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    return paths.has("[Content_Types].xml") && paths.has("word/document.xml") && !paths.has("xl/workbook.xml");
  }
  if (claimedType === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet") {
    return paths.has("[Content_Types].xml") && paths.has("xl/workbook.xml") && !paths.has("word/document.xml");
  }
  if (claimedType === "application/vnd.oasis.opendocument.text") {
    return entries.some((entry) =>
      entry.path === "mimetype" &&
      entry.contentPrefix === "application/vnd.oasis.opendocument.text"
    );
  }
  return false;
}

/**
 * Check a claimed media type against bytes. ZIP/OLE signatures alone cannot
 * distinguish document subtypes; package metadata from a hardened parser is required.
 */
export function uploadSignatureMatches(
  bytes: Uint8Array,
  claimedType: string,
  officeEntries?: readonly OfficePackageEntry[],
): boolean {
  if (!medoraUploadMediaTypes.includes(claimedType as MedoraUploadMediaType)) return false;
  const detected = detectMedoraUploadType(bytes);
  if (!detected) return false;
  if (detected === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    return ZIP_BASED_TYPES.has(claimedType as MedoraUploadMediaType) &&
      officePackageMatches(officeEntries ?? [], claimedType);
  }
  if (detected === "application/msword") {
    return OLE_BASED_TYPES.has(claimedType as MedoraUploadMediaType) &&
      officePackageMatches(officeEntries ?? [], claimedType);
  }
  if (detected === "application/rtf") return claimedType === "application/rtf" || claimedType === "text/rtf";
  return detected === claimedType;
}
