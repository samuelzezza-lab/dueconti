-- Explicitly deny client-role access to service-only calendar and invitation tables.
-- service_role and postgres have BYPASSRLS; all application access is through guarded server routes.
BEGIN;

CREATE POLICY calendar_busy_slots_deny_client_access
  ON medora.calendar_busy_slots FOR ALL TO PUBLIC
  USING (false) WITH CHECK (false);

CREATE POLICY calendar_connections_deny_client_access
  ON medora.calendar_connections FOR ALL TO PUBLIC
  USING (false) WITH CHECK (false);

CREATE POLICY calendar_event_links_deny_client_access
  ON medora.calendar_event_links FOR ALL TO PUBLIC
  USING (false) WITH CHECK (false);

CREATE POLICY calendar_oauth_states_deny_client_access
  ON medora.calendar_oauth_states FOR ALL TO PUBLIC
  USING (false) WITH CHECK (false);

CREATE POLICY team_invitations_deny_client_access
  ON medora.team_invitations FOR ALL TO PUBLIC
  USING (false) WITH CHECK (false);

COMMIT;
