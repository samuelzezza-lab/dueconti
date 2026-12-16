import { describe, expect, it } from "vitest";
import {
  configuredCalendarAdapters,
  getCalendarAdapter,
  medoraCalendarProviders,
  type MedoraCalendarAdapter,
} from "../src/server/medora/calendar-adapters";

describe("Medora calendar adapter registry", () => {
  it("contains only the four integrations selected for the product", () => {
    expect(medoraCalendarProviders).toEqual(["google", "outlook", "giponext", "alfadocs"]);
  });

  it("does not claim any integration is active before credentials and approval exist", () => {
    expect(Object.keys(configuredCalendarAdapters)).toHaveLength(0);
    expect(getCalendarAdapter(configuredCalendarAdapters, "google")).toBeNull();
  });

  it("returns only an adapter registered under its own provider identity", () => {
    const adapter: MedoraCalendarAdapter = {
      provider: "google",
      async createEvent() { return { externalEventId: "event-1" }; },
      async updateEvent() { return { externalEventId: "event-1" }; },
      async deleteEvent() {},
    };
    expect(getCalendarAdapter({ google: adapter }, "google")).toBe(adapter);
    expect(getCalendarAdapter({ outlook: adapter }, "outlook")).toBeNull();
  });
});
