export function assertExtractedTextLimit(text, limit) {
  if (typeof text !== "string" || !Number.isSafeInteger(limit) || limit < 1) {
    throw new TypeError("invalid_text_limit");
  }
  if (text.length > limit) throw new Error("text_limit");
  return text;
}
