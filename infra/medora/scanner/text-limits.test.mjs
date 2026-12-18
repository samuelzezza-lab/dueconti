import test from "node:test";
import assert from "node:assert/strict";
import { assertExtractedTextLimit } from "./text-limits.mjs";

test("preserves complete text within the configured limit", () => {
  const text = "Indicazioni cliniche complete.";
  assert.equal(assertExtractedTextLimit(text, 100), text);
});

test("rejects oversized text instead of silently truncating it", () => {
  const text = "x".repeat(101);
  assert.throws(() => assertExtractedTextLimit(text, 100), /text_limit/);
});

test("accepts text exactly at the configured limit", () => {
  const text = "x".repeat(100);
  assert.equal(assertExtractedTextLimit(text, 100), text);
});

test("rejects invalid limits and non-text values", () => {
  assert.throws(() => assertExtractedTextLimit("text", 0), /invalid_text_limit/);
  assert.throws(() => assertExtractedTextLimit("text", 1.5), /invalid_text_limit/);
  assert.throws(() => assertExtractedTextLimit(null, 10), /invalid_text_limit/);
});
