import type { medoraCalendarProviderSchema } from "./contracts";
import type { z } from "zod";

export type MedoraCalendarProvider = z.infer<typeof medoraCalendarProviderSchema>;

export type CalendarEventInput = {
  /** Opaque internal appointment ID; no patient name or clinical notes. */
  appointmentId: string;
  startsAt: string;
  endsAt: string;
  /** Generic label only, for example "Appuntamento". */
  title: string;
};

export type CalendarEventReference = {
  provider: MedoraCalendarProvider;
  externalEventId: string;
  calendarId: string;
};

export type CalendarConnectionContext = {
  organizationId: string;
  userSubject: string;
  accessToken: string;
  refreshToken?: string;
};

/**
 * Provider adapter boundary. Each implementation must use official APIs,
 * OAuth authorization-code flow, server-side secrets, least-privilege scopes,
 * state/nonce validation, token encryption and revocation support.
 *
 * No adapter is registered in production until its provider credentials,
 * contracts, scopes and security review are complete.
 */
export interface MedoraCalendarAdapter {
  readonly provider: MedoraCalendarProvider;
  listCalendars(context: CalendarConnectionContext): Promise<Array<{ id: string; name: string }>>;
  createEvent(context: CalendarConnectionContext, event: CalendarEventInput): Promise<CalendarEventReference>;
  updateEvent(context: CalendarConnectionContext, reference: CalendarEventReference, event: CalendarEventInput): Promise<void>;
  deleteEvent(context: CalendarConnectionContext, reference: CalendarEventReference): Promise<void>;
  revoke(context: CalendarConnectionContext): Promise<void>;
}

export const medoraCalendarProviders = [
  "google",
  "outlook",
  "giponext",
  "alfadocs",
] as const;

/** Explicitly empty until real, reviewed adapters are implemented and registered. */
export const registeredCalendarAdapters: readonly MedoraCalendarAdapter[] = [];
