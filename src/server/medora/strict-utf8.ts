/** Decode extracted clinical document text without silently replacing invalid UTF-8 bytes. */
export function decodeStrictUtf8(bytes: ArrayBuffer | Uint8Array): string | null {
  try {
    const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    return new TextDecoder("utf-8", { fatal: true }).decode(view);
  } catch {
    return null;
  }
}
