# Vendor due diligence — evidence review
**Review date:** 18 December 2026  
**Scope:** Mistral AI, Supabase, Cloudflare Workers  
**Purpose:** Sanità360 healthcare readiness pre-check  
**Decision:** **NO-GO for real health data and production clinical AI** until account-specific evidence and customer-side approvals are complete.

This is an evidence register, not a legal opinion, certification, signed contract, or proof that a vendor account has accepted the current public DPA.

## Executive result

| Provider | Public legal material checked | Live project/account evidence | Decision |
|---|---|---|---|
| Supabase | Current DPA, residency/transfer FAQ, subprocessor list | Both connected projects checked directly: active, PostgreSQL 17, region `eu-west-1` (Ireland) | Core region verified; vendor-wide processing and exact account retention remain open |
| Mistral AI | DPA effective 27 July 2026, ZDR guide, training opt-out instructions, Trust Center subprocessor list | Runtime gateway configured for EU endpoint; no proof from Mistral tenant that training opt-out or ZDR is active | Not approved |
| Cloudflare | Customer DPA v6.4 effective 3 April 2026, Workers Logs and metadata-boundary documentation | Repository `wrangler.toml` inspected: `[observability] enabled = true`, sampling not specified; Cloudflare dashboard inspection could not start because browser automation wallet was below zero | Not approved; high-priority logging and metadata-location checks remain |

## 1. Supabase

### What is verified

- Connected project `eivmktaoxyynjhhwmeri`: `ACTIVE_HEALTHY`, region `eu-west-1`, PostgreSQL 17.
- Connected project `cetoufgylarhsvjbmbxb`: `ACTIVE_HEALTHY`, region `eu-west-1`, PostgreSQL 17.
- The region and status were read directly from the connected Supabase account on 18 December 2026.
- Supabase's published DPA says the primary database and its backups are stored in the selected project region. It separately allows project metadata, system logs, telemetry and support records to be processed in other locations.
- The DPA allows deletion of covered data, including copies in backups and subprocessors, within 30 days after a project/account deletion event, subject to exceptions. System logs may be retained under the standard schedule up to 365 days from the deletion event.
- The current published Subprocessor List page reports the Supabase services list updated 12 October 2026.

### What is not verified

- The exact Supabase plan, paid features, billing setup and customer-specific contract/DPA acceptance.
- Exact retention currently configured for project logs, database backups and support records in this account.
- Whether support or operational access to these specific projects has occurred, and from which country.
- A tenant-specific transfer impact assessment and the complete current list of subprocessors relevant to the selected services.
- Whether the account has subscribed to subprocessor-change notifications.

### Required evidence before healthcare use

1. Download/archive the DPA applicable to the account and confirm the agreement's effective date.
2. Archive the current Supabase-services subprocessor list and applicable TIA.
3. Record plan, backup retention, log retention, support access and deletion behavior from the dashboard or written vendor confirmation.
4. Subscribe to subprocessor-change notifications.
5. Confirm the customer/controller has authorized Supabase as subprocessor and has completed its transfer assessment.

**Status:** core project region verified; not a blanket EU-only guarantee and not approved for health data.

Official references:
- DPA: https://supabase.com/legal/customer-resources/data-processing-addendum
- Residency and transfers FAQ (version 1, 6 October 2026): https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq
- Subprocessor list: https://supabase.com/legal/customer-resources/subprocessor-list
- GDPR guidance: https://supabase.com/docs/guides/security/gdpr-compliance

## 2. Mistral AI

### What is verified publicly

- Published DPA effective 27 July 2026.
- The DPA describes Mistral as processor for customer data, but also allows specified controller-side processing, including model training unless the customer opts out; feedback and associated input/output may also be used for training.
- Training opt-out and Zero Data Retention (ZDR) are separate controls.
- ZDR is available only for approved eligible organizations on pay-as-you-go and supported stateless endpoints. It does not cover stateful products such as Agents, Conversations, Libraries, Files API or batch processing.
- The published Trust Center currently lists multiple subprocessors and locations. For Studio/API it lists infrastructure/inference suppliers in the EEA and also suppliers or functions with locations outside the EEA; Cloudflare is listed for security/traffic routing as worldwide, local to customer. The exact applicable suppliers depend on the product and feature used.
- Mistral's public residency guidance says EU hosting is the default, but some features may temporarily transfer data outside the EU.

### What is verified in our implementation

- The application gateway is configured to use the Mistral EU endpoint.
- Runtime release gates require explicit approval flags for general processing, training opt-out and ZDR. The flags do not change provider-side settings; they only prevent the app from calling the provider until evidence is supplied.
- No proof from the Mistral Admin privacy settings or written support approval has been collected in this review. The flags must remain unset.

### What is not verified

- That the specific Mistral organization has disabled API training/anonymous improvement.
- That ZDR has been requested, approved and is visible as active in that organization.
- Which precise subprocessors and locations apply to the exact API deployment and enabled features.
- The actual customer agreement, billing tier and whether the applicable DPA has been incorporated for this account.
- Operational retention, abuse-monitoring exceptions, support access and any tenant-specific configuration.

### Required evidence before healthcare use

1. Save dated proof of the API training opt-out setting in the Mistral Admin privacy settings.
2. Obtain written confirmation/visible tenant status showing ZDR approval; do not treat a request ticket as approval.
3. Confirm the exact API endpoint, model, organization and product scope covered by ZDR.
4. Archive the current Trust Center subprocessor list and DPA version used by the account.
5. Keep all Sanità360 runtime gates closed until these proofs and the controller's written authorization are reviewed.

**Status:** not approved for health data; no real patient data may be sent.

Official references:
- DPA (effective 27 July 2026): https://legal.mistral.ai/terms/data-processing-addendum/
- ZDR: https://docs.mistral.ai/admin/monitor-comply/zero-data-retention
- API training opt-out: https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training
- Data residency: https://help.mistral.ai/en/articles/347629-where-do-you-store-my-data-or-my-organization-s-data
- Subprocessors: https://trust.mistral.ai/subprocessors

## 3. Cloudflare Workers

### What is verified

- The repository deployment configuration for Worker `fudget` was read from `wrangler.toml` on 18 December 2026.
- It explicitly contains `[observability] enabled = true` and does not specify `head_sampling_rate`.
- Cloudflare's current Workers Logs documentation says the default sampling rate is 1 (100%) when omitted, and the maximum Workers Logs retention is 7 days.
- Cloudflare says Workers Logs follow the account's Customer Metadata Boundary when configured; without a boundary they may be stored in Cloudflare core data centers globally.
- Cloudflare's public Customer DPA is version 6.4, effective 3 April 2026. It anticipates that Cloudflare and subprocessors may process some personal data outside the EEA and provides transfer clauses/safeguards. The DPA also describes a 12-month retention period for certain infrastructure access logs; this is distinct from Workers Logs' 7-day maximum.
- The DPA is not proof that this account has accepted it or that its scope matches the actual plan and products.
- The Cloudflare DPA points to a public subprocessor list and provides an objection process. The applicable list must be archived for the customer's actual services.

### Important unresolved issue

The dashboard-level inspection of the signed-in Cloudflare account did not run: the browser automation wallet had a negative balance (-USD 0.16). Therefore this review did not verify the actual Cloudflare plan, deployed Worker settings, account-level Customer Metadata Boundary, zone log settings, accepted DPA or dashboard retention configuration.

The repository configuration is strong evidence of the intended Worker deployment configuration, but it does not prove what is currently deployed. The dashboard must be checked before release.

### Required actions

1. Review the deployed `fudget` Worker and account-level Observability settings. Until reviewed, assume logs may be captured at the documented default sampling rate.
2. For a healthcare data-minimization posture, disable Workers Logs for this Worker or set a documented, justified sampling policy after confirming logs cannot contain patient data. This requires a deliberate deployment and post-deploy verification; this report does not claim it has been changed.
3. Check Customer Metadata Boundary. If a regional boundary is required, verify that EU is configured and that all relevant products support it. An unset/global boundary does not keep metadata in the EU.
4. Check whether legacy Log Retention is enabled on any zone; Cloudflare's metadata-boundary documentation notes compatibility constraints.
5. Confirm the exact Cloudflare plan, DPA acceptance, subprocessor list, products in use, support access and log retention.
6. Ensure application logs never contain request bodies, OCR text, prompts, AI output, patient identifiers, QR tokens or authorization headers.

**Status:** not approved for health data until account-level checks and log minimization are complete.

Official references:
- Customer DPA v6.4: https://www.cloudflare.com/cloudflare-customer-dpa/
- Workers Logs: https://developers.cloudflare.com/workers/observability/logs/workers-logs/
- Customer Metadata Boundary: https://developers.cloudflare.com/data-localization/metadata-boundary/
- Workers localization: https://developers.cloudflare.com/data-localization/how-to/workers/
- Wrangler configuration: https://developers.cloudflare.com/workers/wrangler/configuration/
- Subprocessors: https://www.cloudflare.com/gdpr/subprocessors/

## 4. Consolidated release blockers

| Priority | Blocker | Owner/evidence needed | Release condition |
|---|---|---|---|
| Critical | Mistral training opt-out | Tenant Admin screenshot/export or written proof | Verified API opt-out |
| Critical | Mistral ZDR | Mistral approval and active tenant setting | Approved ZDR for exact stateless endpoints |
| Critical | Cloudflare log capture and metadata location | Cloudflare dashboard review and deployed config | Logs disabled or safely minimized; EU boundary verified if required |
| High | Supabase DPA and plan evidence | Account contract/DPA, plan, billing and settings | Customer-specific evidence archived |
| High | Supabase backups/logs/support retention | Dashboard evidence or vendor confirmation | Retention and transfers documented |
| High | Subprocessor authorization | Current lists, customer authorization and transfer analysis | Approved in controller's DPA/DPIA |
| High | Vendor deletion/restore | End-to-end test and vendor deletion terms | Successful documented test |

## 5. Safe operating rule

Until all critical blockers are closed:
- Do not upload, paste, photograph or transmit real patient records.
- Do not activate the Mistral runtime gates.
- Do not use Cloudflare Workers AI or any unapproved OCR/translation provider with health data.
- Use only invented test material.
- Keep the healthcare go-live status at **NO-GO**.

## 6. Review method and limits

- Supabase project metadata was checked through the connected account.
- Repository deployment configuration was read from GitHub.
- Public legal and technical documents were checked on 18 December 2026.
- Cloudflare dashboard inspection was attempted but did not start because the browser automation wallet was below zero. No setting was changed.
- No Mistral tenant setting was inspected or changed.
- No real personal or health data was accessed or transmitted.


## 7. Follow-up verification — 18 December 2026

### Cloudflare repository hardening

A follow-up repository change now explicitly disables Workers Logs, invocation logs, and traces in `wrangler.toml`, and enables query-string redaction. See `docs/compliance/CLOUDFLARE-TELEMETRY-PRIVACY-HARDENING-2026-12-18.md`.

This changes the deployment configuration only. It has not yet been deployed or verified in the Cloudflare dashboard. It does not disable every Cloudflare account/zone log, Logpush destination, security event, analytics product, or provider-side telemetry.

### Supabase Security Advisor

The connected Supabase security check completed for both projects:
- Main project `eivmktaoxyynjhhwmeri`: one warning reports `pg_net` installed in the `public` schema. The same check reports 18 informational RLS-without-policy findings, all in the archived schema `legacy_archive_20261216`.
- Staging project `cetoufgylarhsvjbmbxb`: no security findings returned by this check.

The main database metadata shows `pg_net` version `0.20.0`, installed in `public`, marked non-relocatable, with dependent objects. It was deliberately not moved or reinstalled: doing so without a dependency-aware migration could break database functions. This warning requires a reviewed Supabase-specific remediation plan, not an unsafe quick change.

The archived-schema informational findings do not establish that active application tables are unprotected; they refer to the named legacy archive. They should be assessed before removing or changing that archive.

### CI state

The GitHub Actions workflow `Portale Italia CI` for the latest commit was observed as `pending`; no job results were available at the time of this update. Do not treat the commit as CI-green until the run completes successfully.

### Remaining account-level blockers

No connected Cloudflare or Mistral tenant administration action was available in this session. Therefore:
- Cloudflare dashboard configuration, deployed Worker state, Metadata Boundary, zone logging, account plan, DPA acceptance and retention remain unverified.
- Mistral tenant training opt-out and ZDR activation remain unverified.
- No vendor setting was changed.
- Healthcare remains **NO-GO** for real patient data.
