export type BoundedBodyResult =
  | { ok: true; bytes: Uint8Array }
  | { ok: false; reason: "too_large" | "unreadable" };

/** Read a binary request body with a hard byte ceiling and fail closed on stream errors. */
export async function readBoundedBody(request: Request, maxBytes: number): Promise<BoundedBodyResult> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 || !request.body) {
    return { ok: false, reason: "unreadable" };
  }
  const rawLength = request.headers.get("content-length");
  if (rawLength !== null && !/^\d+$/.test(rawLength)) {
    return { ok: false, reason: "unreadable" };
  }
  const declaredLength = rawLength === null ? 0 : Number(rawLength);
  if (!Number.isSafeInteger(declaredLength)) {
    return { ok: false, reason: "unreadable" };
  }
  if (declaredLength > maxBytes) {
    return { ok: false, reason: "too_large" };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        try { await reader.cancel(); } catch { /* The stream may already be closed. */ }
        return { ok: false, reason: "too_large" };
      }
      chunks.push(value);
    }
  } catch {
    try { await reader.cancel(); } catch { /* The stream may already be errored. */ }
    return { ok: false, reason: "unreadable" };
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, bytes };
}
