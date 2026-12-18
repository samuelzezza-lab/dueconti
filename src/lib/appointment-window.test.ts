import { describe, expect, it } from "vitest";
import { isValidAppointmentWindow } from "./appointment-window";

describe("isValidAppointmentWindow", () => {
  it("accepts a positive window up to exactly 24 hours", () => {
    expect(isValidAppointmentWindow("2026-12-18T09:00:00.000Z", "2026-12-18T10:00:00.000Z")).toBe(true);
    expect(isValidAppointmentWindow("2026-12-18T09:00:00.000Z", "2026-12-19T09:00:00.000Z")).toBe(true);
  });

  it("rejects zero, reversed and overlong windows", () => {
    const start = "2026-12-18T09:00:00.000Z";
    expect(isValidAppointmentWindow(start, start)).toBe(false);
    expect(isValidAppointmentWindow("2026-12-18T10:00:00.000Z", start)).toBe(false);
    expect(isValidAppointmentWindow(start, "2026-12-19T09:00:00.001Z")).toBe(false);
  });

  it("rejects missing and non-canonical timestamp values", () => {
    expect(isValidAppointmentWindow(null, "2026-12-18T10:00:00.000Z")).toBe(false);
    expect(isValidAppointmentWindow("2026-12-18T09:00:00Z", "2026-12-18T10:00:00.000Z")).toBe(false);
  });

  it("honors a stricter caller-supplied duration limit", () => {
    const start = "2026-12-18T09:00:00.000Z";
    expect(isValidAppointmentWindow(start, "2026-12-18T09:30:00.000Z", 30 * 60 * 1000)).toBe(true);
    expect(isValidAppointmentWindow(start, "2026-12-18T09:30:00.001Z", 30 * 60 * 1000)).toBe(false);
  });

  it("rejects invalid custom duration limits", () => {
    expect(isValidAppointmentWindow("2026-12-18T09:00:00.000Z", "2026-12-18T10:00:00.000Z", 0)).toBe(false);
    expect(isValidAppointmentWindow("2026-12-18T09:00:00.000Z", "2026-12-18T10:00:00.000Z", Number.NaN)).toBe(false);
  });
});
