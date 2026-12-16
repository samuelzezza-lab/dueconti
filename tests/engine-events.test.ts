import { describe, expect, it } from "vitest";
import { normalizeEngineEvents } from "../src/lib/engine-events";

describe("normalizeEngineEvents", () => {
  it("keeps valid events and bounds text fields", () => {
    const events = normalizeEngineEvents([{ id: "evt-1", title: " Prezzo sceso ", message: " Avviso ", payload: { url: "https://example.com" }, created_at: "2026-12-14T12:00:00Z", read_at: null }]);
    expect(events).toHaveLength(1);
    expect(events[0].title).toBe("Prezzo sceso");
    expect(events[0].message).toBe("Avviso");
  });

  it("drops malformed records and invalid timestamps", () => {
    expect(normalizeEngineEvents([null, {}, { id: "x", title: "Bad date", message: "x", created_at: "not-a-date" }])).toEqual([]);
  });

  it("does not accept array payloads and limits the number of events", () => {
    const input = Array.from({ length: 60 }, (_, i) => ({ id: String(i), title: "Event", message: "Message", payload: [], created_at: "2026-12-14T12:00:00Z" }));
    const events = normalizeEngineEvents(input);
    expect(events).toHaveLength(50);
    expect(events[0].payload).toEqual({});
  });
});
