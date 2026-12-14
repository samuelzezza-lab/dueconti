# AI Business Operator — compliance baseline

## Scope of this repository version

This branch contains an interactive demonstration interface only. It does not authenticate users, persist business records, send email, access bank/payment systems, issue invoices, place orders, or process patient information. All visible records are fictional and exist only in browser memory.

Do not use this demo with real customer, employee, supplier, accounting, or health data.

## Release gates before production

A production release must not be enabled until all applicable gates below are completed and documented.

### 1. Controller/processor and privacy
- Identify the controller(s), processor(s), sub-processors, purposes, lawful bases, data categories, recipients, retention periods, and international transfers for each workflow.
- Complete and publish accurate privacy information; execute Article 28 GDPR data-processing agreements where applicable.
- Maintain records of processing, data-subject request handling, deletion/export procedures, and a breach-response process.
- Determine whether a DPIA is required before processing likely to create high risk. Do not start that processing while the assessment is pending.
- Minimize data; define retention and deletion by data category; do not reuse customer data to train models.
- Verify provider terms, data location, transfer safeguards, subprocessors, and model retention settings.

### 2. Security and tenant isolation
- Implement server-side authentication and authorization; never trust client-supplied organization IDs or roles.
- Enforce tenant isolation in every database query and storage operation; test cross-tenant access denial.
- Encrypt data in transit and at rest; use managed secrets; rotate credentials; never expose secrets to browser code.
- Apply rate limits, input validation, upload limits, malware scanning, safe file parsing, audit logging, backups, and tested recovery.
- Protect agent workflows against prompt injection and untrusted instructions embedded in email, web pages, and uploaded files.
- Use idempotency keys, bounded retries, timeouts, dead-letter queues, and human-visible failure states.

### 3. Human authorization and financial controls
- Default-deny external actions. No email, payment, invoice issuance, purchase order, contract, debt-collection escalation, or change to accounting records without explicit, scoped authorization.
- Define per-organization permissions, monetary thresholds, allowed recipients, approved templates, and revocation.
- Record the requesting user, proposed action, data used, approval, execution result, and timestamp.
- Never let the model fabricate payment status, supplier identity, legal status, or completion evidence. Verify against the authoritative connected system.
- Provide cancellation, correction, and incident escalation procedures.

### 4. Clinic Ops boundaries
- Keep the first production scope administrative only. Exclude diagnosis, triage, treatment recommendations, clinical decision support, and medical-device functionality.
- Do not collect clinical notes, diagnoses, prescriptions, examination results, or other health data in the demo.
- Before any health-data processing, establish the applicable GDPR Article 9 condition and Article 6 basis, professional secrecy constraints, controller/processor roles, security controls, retention, and DPIA where required.
- Do not assume patient consent alone makes every health-data workflow lawful.

### 5. AI governance and transparency
- Inform users when they interact with AI and clearly identify AI-generated drafts.
- Document intended purpose, foreseeable misuse, limitations, human oversight, evaluation, monitoring, and incident handling.
- Classify each intended use under the AI Act before release; assess obligations by role (provider/deployer) and actual use, not by product label.
- Provide appropriate AI literacy for staff and keep model/provider versions and changes traceable.

## Launch policy

The demo may be shown with fictional data. Production integrations and real personal data remain disabled until a documented legal, privacy, security, and operational review has approved the specific workflow. This checklist is an engineering baseline, not a legal opinion or a certification of compliance.
