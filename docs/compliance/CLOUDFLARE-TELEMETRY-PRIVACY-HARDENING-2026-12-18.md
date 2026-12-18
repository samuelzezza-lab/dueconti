# Cloudflare Worker telemetry privacy hardening

Date: 2026-12-18
Scope: repository configuration and source-code spot checks only. No Cloudflare account settings or deployed Worker were changed or verified in the Cloudflare dashboard.

## Change committed

`wrangler.toml` now explicitly disables persisted Worker observability logs, invocation logs, and traces. Query-string redaction is enabled as defense in depth. This is the deployment configuration source of truth; the setting takes effect only after a Worker deployment using this configuration.

## Why

Cloudflare documents that Workers Logs can collect invocation logs, custom logs, errors, and uncaught exceptions, and that observability can be disabled through Wrangler. The default sampling rate when logging is enabled is 1 (all requests). For an application that may process health information, persisted request telemetry should remain off until a documented necessity, minimization, access, retention, and transfer review is complete.

Official documentation:
- https://developers.cloudflare.com/workers/wrangler/configuration/
- https://developers.cloudflare.com/workers/observability/logs/workers-logs/

## Source review performed

A focused read of the following files found no explicit `console.*` or `logger.*` calls in the inspected sections:
- `src/app/api/assist/route.ts`
- `src/app/api/medora/ai/route.ts`
- `src/server/medora/ai-gateway.ts`
- `src/server/medora/document-ocr.ts`
- `src/server/medora/document-scanner.ts`
- `src/middleware.ts`

This is a focused review, not a repository-wide proof that no dependency, framework, platform, or other route emits telemetry.

## Still unverified — must not be represented as complete

1. Deploy the updated Worker configuration and verify the deployed Worker actually reports Workers Logs and Traces disabled.
2. Inspect Cloudflare dashboard account/zone settings for Logpush, HTTP request logs, security events, analytics, audit logs, support access, and any other data collection. Wrangler observability settings do not disable every Cloudflare product or account-level log.
3. Verify the Cloudflare account's accepted DPA, applicable subprocessors, data-location controls/Metadata Boundary, access controls, retention and deletion settings.
4. Review the complete deployed source and dependency behavior, including Next.js/OpenNext runtime errors and any external telemetry.
5. Confirm no request bodies, patient identifiers, document text, QR payloads, tokens, or authorization headers are sent to any logging destination.

## Release status

This change reduces one known exposure path in future deployments. It does not establish GDPR compliance, ACN qualification, hospital/ASL acceptance, or readiness for real patient data. Keep AI processing release gates closed until vendor and legal evidence is complete.
