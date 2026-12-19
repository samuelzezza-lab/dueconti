import { describe, expect, it } from "vitest";
import { isSafePatientMessageObjectKey } from "./patient-message-object-key";

const org = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const doc = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const version = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

describe("isSafePatientMessageObjectKey", () => {
  it("accepts only the expected tenant/document/language/version path", () => {
    expect(isSafePatientMessageObjectKey(
      `${org}/${doc}/patient-messages/it/${version}.txt`, "it",
    )).toBe(true);
  });

  it("rejects cross-language, traversal, extra path segments and malformed UUIDs", () => {
    expect(isSafePatientMessageObjectKey(`${org}/${doc}/patient-messages/en/${version}.txt`, "it")).toBe(false);
    expect(isSafePatientMessageObjectKey(`${org}/${doc}/patient-messages/it/../${version}.txt`, "it")).toBe(false);
    expect(isSafePatientMessageObjectKey(`${org}/${doc}/patient-messages/it/sub/${version}.txt`, "it")).toBe(false);
    expect(isSafePatientMessageObjectKey(`../${doc}/patient-messages/it/${version}.txt`, "it")).toBe(false);
    expect(isSafePatientMessageObjectKey(`${org}/${doc}/patient-messages/it/${version}.txt?download=1`, "it")).toBe(false);
  });

  it("rejects URLs and non-string values", () => {
    expect(isSafePatientMessageObjectKey("https://example.com/message.txt", "it")).toBe(false);
    expect(isSafePatientMessageObjectKey(null, "it")).toBe(false);
    expect(isSafePatientMessageObjectKey(`${org}/${doc}/patient-messages/it/${version}.txt`, null)).toBe(false);
  });
});
