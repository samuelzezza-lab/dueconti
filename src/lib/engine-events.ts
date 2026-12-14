export type EngineEvent = {
  id: string;
  title: string;
  message: string;
  payload: Record<string, unknown>;
  created_at: string;
  read_at: string | null;
};

/** Validate persisted/API event data before it reaches notifications or the UI. */
export function normalizeEngineEvents(value: unknown): EngineEvent[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry): EngineEvent[] => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return [];
    const item = entry as Record<string, unknown>;
    if (typeof item.id !== "string" || !item.id.trim() || item.id.length > 128) return [];
    if (typeof item.title !== "string" || !item.title.trim() || typeof item.message !== "string") return [];
    if (typeof item.created_at !== "string" || !Number.isFinite(Date.parse(item.created_at))) return [];
    const payload = item.payload && typeof item.payload === "object" && !Array.isArray(item.payload)
      ? item.payload as Record<string, unknown>
      : {};
    return [{
      id: item.id,
      title: item.title.trim().slice(0, 160),
      message: item.message.trim().slice(0, 600),
      payload,
      created_at: item.created_at,
      read_at: typeof item.read_at === "string" ? item.read_at : null,
    }];
  }).slice(0, 50);
}
