export const medoraCalendarProviders = ["google", "outlook", "giponext", "alfadocs"] as const;
export type MedoraCalendarProvider = (typeof medoraCalendarProviders)[number];

export type CalendarEventInput = {
  startsAt: string;
  endsAt: string;
  externalReference?: string;
};

export type CalendarEventResult = {
  externalEventId: string;
};

/**
 * Contract for official provider integrations. Implementations must obtain
 * credentials from a secret manager and use the minimum approved OAuth scopes.
 * Patient names, diagnoses and clinical notes must never be sent as event data.
 */
export interface MedoraCalendarAdapter {
  readonly provider: MedoraCalendarProvider;
  createEvent(input: CalendarEventInput): Promise<CalendarEventResult>;
  updateEvent(externalEventId: string, input: CalendarEventInput): Promise<CalendarEventResult>;
  deleteEvent(externalEventId: string): Promise<void>;
}

export type MedoraCalendarRegistry = Partial<Record<MedoraCalendarProvider, MedoraCalendarAdapter>>;

/** No provider is configured until OAuth/API credentials and vendor approval exist. */
export const configuredCalendarAdapters: Readonly<MedoraCalendarRegistry> = Object.freeze({});

export function getCalendarAdapter(
  registry: MedoraCalendarRegistry,
  provider: MedoraCalendarProvider,
): MedoraCalendarAdapter | null {
  const adapter = registry[provider];
  return adapter?.provider === provider ? adapter : null;
}
