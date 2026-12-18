export type BoundedJsonResult =
  | { ok: true; value: Record<string, unknown> }
  | { ok: false; tooLarge: boolean };

export async function readBoundedJson(request: Request, maxBytes: number): Promise<BoundedJsonResult> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 ||
      request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json" || !request.body) {
    return { ok: false, tooLarge: false };
  }
  const rawLength = request.headers.get("content-length");
  if (rawLength !== null && !/^\\d+$/.test(rawLength)) return { ok: false, tooLarge: false };
  const declaredLength = rawLength === null ? 0 : Number(rawLength);
  if (!Number.isSafeInteger(declaredLength)) return { ok: false, tooLarge: false };
  if (declaredLength > maxBytes) return { ok: false, tooLarge: true };
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return { ok: false, tooLarge: true };
      }
      chunks.push(value);
    }
  } catch {
    try { await reader.cancel(); } catch { /* The stream may already be errored. */ }
    return { ok: false, tooLarge: false };
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    const value: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (!value || typeof value !== "object" || Array.isArray(value)) return { ok: false, tooLarge: false };
    return { ok: true, value: value as Record<string, unknown> };
  } catch {
    return { ok: false, tooLarge: false };
  }
}
