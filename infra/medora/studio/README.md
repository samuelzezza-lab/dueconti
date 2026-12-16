# Medora Studio backend foundation

**Status: implementation draft only — not deployed and not approved for real health data.**

This directory is intentionally separate from the legacy Samuel/Supabase setup.

## Contents
- `migrations/0001_medora_studio_foundation.sql`: PostgreSQL starting schema for organizations, memberships, appointment metadata, private document object references, revocable QR shares and append-only audit events.\n- `migrations/0002_prevent_last_owner_removal.sql`: draft trigger that prevents deleting or demoting the final active owner.\n- `migrations/0003_role_based_rls_policies.sql`: draft role-specific row-level policies for appointments, documents, QR shares and audit visibility.

## Deliberate limits
- No database has been provisioned or modified.
- No credentials, storage bucket, AI provider, OAuth client or calendar connection is configured.
- The schema stores no patient names, diagnoses, clinical notes, document text or AI prompts.
- QR shares are not publicly resolvable until a dedicated anonymous resolver, atomic single-use claim, short-lived patient session, rate limits, expiry/revocation checks and access logging are implemented. The one-time delivery flow is specified in `QR-DELIVERY-FLOW.md`.
- Row-level security is defense in depth. The API must authenticate users, derive tenant context from the verified identity, authorize every operation and set transaction-local database context.
- This is not a GDPR compliance certification, DPIA, DPA or production security review.

## Next engineering gates
1. Select and contract the EEA hosting/database/object-storage provider.
2. Select identity provider and configure OIDC/MFA, session revocation and account recovery.
3. Review this schema with the chosen provider and an independent security reviewer.
4. Implement server-only database access, authorization middleware and negative cross-tenant tests.
5. Implement encrypted private file storage, MIME/magic-byte validation, malware scanning and retention/deletion.
6. Implement AI gateway only after provider DPA, region, retention, subprocessor and no-training terms are verified.
7. Implement calendar OAuth adapters with least-privilege scopes and explicit user consent.
8. Keep Medora Public isolated in separate infrastructure and contracts; do not reuse this Studio database for an ASL deployment.
