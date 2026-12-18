import type { SupabaseClient } from "@supabase/supabase-js";

export const workPilotSectorIds = [
  "health", "finance", "electric", "plumbing",
  "legal", "construction", "automotive", "real_estate",
  "logistics", "hospitality", "hr", "other",
] as const;
export type WorkPilotSectorId = (typeof workPilotSectorIds)[number];

export function isWorkPilotSectorId(value: unknown): value is WorkPilotSectorId {
  return typeof value === "string" && (workPilotSectorIds as readonly string[]).includes(value);
}

export function organizationSectorMatches(organizationSectorId: unknown, requestedSectorId: unknown): organizationSectorId is WorkPilotSectorId {
  return isWorkPilotSectorId(organizationSectorId) &&
    isWorkPilotSectorId(requestedSectorId) &&
    organizationSectorId === requestedSectorId;
}

export async function getWorkPilotOrganizationSector(
  admin: SupabaseClient<any, any, any>,
  organizationId: string,
): Promise<{ ok: true; sectorId: WorkPilotSectorId } | { ok: false }> {
  if (!organizationId) return { ok: false };
  const { data, error } = await admin.from("organizations").select("sector_id").eq("id", organizationId).maybeSingle();
  if (error || !data || !isWorkPilotSectorId(data.sector_id)) return { ok: false };
  return { ok: true, sectorId: data.sector_id };
}

export async function isHealthcareWorkPilotOrganization(
  admin: SupabaseClient<any, any, any>,
  organizationId: string,
): Promise<boolean> {
  const result = await getWorkPilotOrganizationSector(admin, organizationId);
  return result.ok && result.sectorId === "health";
}
