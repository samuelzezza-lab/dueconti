import { describe, expect, it } from "vitest";
import { readBoundedBody } from "../src/server/medora/bounded-body";

function requestWithStream(stream: ReadableStream<Uint8Array>): Request {
  return new Request("https://example.test/upload", {
    method: "POST",
    body: stream,
    // @ts-expect-error Node requires duplex for streaming request bodies.
    duplex: "half",
  });
}

describe("Sanità360 bounded binary request bodies", () => {
  it("reads a body exactly at the configured byte limit", async () => {
    const body = new Uint8Array([0, 1, 2, 255]);
    const request = new Request("https://example.test/upload", { method: "POST", body });
    await expect(readBoundedBody(request, body.byteLength)).resolves.toEqual({ ok: true, bytes: body });
  });

  it("rejects a body that exceeds the byte limit even without content-length", async () => {
    const request = new Request("https://example.test/upload", {
      method: "POST",
      body: new Uint8Array([1, 2, 3, 4]),
    });
    await expect(readBoundedBody(request, 3)).resolves.toEqual({ ok: false, reason: "too_large" });
  });

  it("rejects oversized declared uploads without consuming the request body", async () => {
    const request = new Request("https://example.test/upload", {
      method: "POST",
      headers: { "content-length": "100" },
      body: new Uint8Array([1]),
    });
    await expect(readBoundedBody(request, 10)).resolves.toEqual({ ok: false, reason: "too_large" });
  });

  it("rejects an oversized declared content-length before reading", async () => {
    const request = new Request("https://example.test/upload", {
      method: "POST",
      headers: { "content-length": "100" },
      body: new Uint8Array([1]),
    });
    await expect(readBoundedBody(request, 10)).resolves.toEqual({ ok: false, reason: "too_large" });
  });

  it("fails closed when the upload stream is interrupted", async () => {
    const request = requestWithStream(new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array([1, 2]));
        controller.error(new Error("client disconnected"));
      },
    }));
    await expect(readBoundedBody(request, 10)).resolves.toEqual({ ok: false, reason: "unreadable" });
  });

  it("rejects a stream whose later chunk crosses the byte ceiling", async () => {
    let cancelled = false;
    const request = requestWithStream(new ReadableStream<Uint8Array>({
      pull(controller) {
        controller.enqueue(new Uint8Array([1, 2, 3]));
        controller.enqueue(new Uint8Array([4, 5]));
      },
      cancel() { cancelled = true; },
    }));
    await expect(readBoundedBody(request, 4)).resolves.toEqual({ ok: false, reason: "too_large" });
    expect(cancelled).toBe(true);
  });

  it("rejects malformed or negative declared content lengths", async () => {
    for (const length of ["", "not-a-number", "-1", "1.5", "Infinity"]) {
      const request = new Request("https://example.test/upload", {
        method: "POST",
        headers: { "content-length": length },
        body: new Uint8Array([1]),
      });
      await expect(readBoundedBody(request, 10)).resolves.toEqual({ ok: false, reason: "unreadable" });
    }
  });

  it("rejects missing streams and invalid limits", async () => {
    const missing = new Request("https://example.test/upload", { method: "POST" });
    const body = new Request("https://example.test/upload", { method: "POST", body: "x" });
    await expect(readBoundedBody(missing, 10)).resolves.toEqual({ ok: false, reason: "unreadable" });
    await expect(readBoundedBody(body, 0)).resolves.toEqual({ ok: false, reason: "unreadable" });
  });
});
