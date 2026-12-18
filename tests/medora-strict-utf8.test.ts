import { describe, expect, it } from "vitest";
import { decodeStrictUtf8 } from "../src/server/medora/strict-utf8";

describe("Sanità360 strict extracted-text decoding", () => {
  it("decodes valid UTF-8 without changing Italian characters", () => {
    expect(decodeStrictUtf8(new TextEncoder().encode("Istruzioni: attività, mobilità e fisioterapia.")))
      .toBe("Istruzioni: attività, mobilità e fisioterapia.");
  });

  it("rejects malformed UTF-8 instead of silently inserting replacement characters", () => {
    expect(decodeStrictUtf8(new Uint8Array([0xff, 0xfe, 0x61]))).toBeNull();
    expect(decodeStrictUtf8(new Uint8Array([0xc3, 0x28]))).toBeNull();
  });

  it("accepts an ArrayBuffer input", () => {
    const bytes = new TextEncoder().encode("Documento");
    expect(decodeStrictUtf8(bytes.buffer)).toBe("Documento");
  });
});
