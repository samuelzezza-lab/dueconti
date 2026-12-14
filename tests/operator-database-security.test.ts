import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync("supabase/migrations/202612140001_operator_core.sql", "utf8");
const hardening = readFileSync("supabase/migrations/202612140002_operator_force_rls.sql", "utf8");

describe("Operator database security baseline", () => {
  const tables = [
    "operator_workspaces", "operator_memberships", "operator_knowledge_sources",
    "operator_tasks", "operator_approvals", "operator_agent_runs", "operator_audit_events",
  ];
  it("enables RLS on every tenant data table", () => {
    for (const table of tables) {
      expect(migration).toMatch(new RegExp(`alter table public\\.${table} enable row level security`, "i"));
    }
  });
  it("forces RLS on every tenant table in the follow-up hardening migration", () => {
    for (const table of tables) {
      expect(hardening).toMatch(new RegExp(`alter table public\\.${table} force row level security`, "i"));
    }
  });
  it("keeps SECURITY DEFINER helpers in the private schema with a fixed search path", () => {
    expect(migration).toContain("create schema if not exists private");
    expect(migration).not.toMatch(/function public\.operator_/i);
    expect(migration.match(/security definer set search_path = pg_catalog/gi)?.length).toBe(4);
    expect(migration).toContain("revoke all on function private.operator_bootstrap_owner() from public, anon, authenticated");
  });
  it("bootstraps the workspace creator as owner without allowing self-assigned owner roles", () => {
    expect(migration).toContain("after insert on public.operator_workspaces");
    expect(migration).toContain("values (new.id,new.created_by,'owner')");
    expect(migration).toContain("and role <> 'owner'");
  });
  it("keeps approval payload immutable for authenticated users", () => {
    expect(migration).toContain("grant update (status,decided_by,decided_at) on public.operator_approvals to authenticated");
    expect(migration).toContain("requested_by <> (select auth.uid())");
  });
  it("does not allow unreviewed knowledge to enter as approved", () => {
    expect(migration).toContain("trust_level = 'unverified' and status = 'draft'");
  });
});
