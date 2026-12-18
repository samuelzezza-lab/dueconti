import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * service_role bypasses Supabase RLS. Every route using it to access a
 * department-scoped resource must call this guard before the resource query
 * or mutation. Database errors fail closed.
 */
export async function canAccessMedoraResourceDepartment(
  admin: SupabaseClient<any, any, any>,
  organizationId: string,
  departmentId: string | null,
  userSubject: string,
): Promise<boolean> {
  if (!organizationId || !userSubject) return false;
  const { data, error } = await admin.rpc("can_access_resource_department", {
    p_organization_id: organizationId,
    p_department_id: departmentId,
    p_user_subject: userSubject,
  });
  return !error && data === true;
}

export async function requireMedoraResourceDepartmentAccess(
  admin: SupabaseClient<any, any, any>,
  organizationId: string,
  departmentId: string | null,
  userSubject: string,
): Promise<{ allowed: true } | { allowed: false }> {
  return (await canAccessMedoraResourceDepartment(admin, organizationId, departmentId, userSubject))
    ? { allowed: true }
    : { allowed: false };
}
