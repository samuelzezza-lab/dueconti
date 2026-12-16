import { describe, expect, it } from "vitest";
import { medoraCalendarProviders, registeredCalendarAdapters } from "../src/server/medora/calendar-adapters";

describe("Medora calendar integration boundary", () => {
  it("keeps exactly the four providers selected for the product", () => {
    expect(medoraCalendarProviders).toEqual(["google", "outlook", "giponext", "alfadocs"]);
  });

  it("does not claim a provider is connected before a real adapter is configured", () => {
    expect(registeredCalendarAdapters).toEqual([]);
  });
});
