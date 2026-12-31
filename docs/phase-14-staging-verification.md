# Phase 14 — Isolated staging verification

31 December 2026 • **NO-GO for production** • **Blocked before hosted access**

The repository audit and staging proposal are complete. No authorized staging target, staging-only credentials, migration approval or test allowance was identified. A separate environment may exist outside the accessible workspace. No hosted tests ran, no resources were created, no account credentials were used and no database, application, deployment or branch was changed. This report is the only Phase 14 edit.

## 1. Audit and identifiers

Reviewed [Phase 13](phase-13-production-readiness.md), the [staging checklist](contract-workflow-staging.md), [template register](contract-template-readiness.md), local infrastructure files, binding names and available branch and automation metadata. Initial checkout was `main` tracking `origin/main` at `d8d76a9` with 31 modified and 126 untracked entries, including tested code, SQL and temporary outputs. HEAD alone does not reproduce the reviewed implementation. Preserve this worktree. Before staging, prepare an approved source manifest or isolated review snapshot including the intended untracked code and migration. Exclude local environments, logs, generated outputs and personal samples. Do not upload this workspace wholesale.

| Resource | Audit finding | Authorized staging identifier |
|---|---|---|
| Website and Worker | No staging branch, named Wrangler staging environment or tracked deployment workflow found. Default configuration includes custom routes, assets, KV, AI and scheduled triggers. Local configuration and preview KV do not establish isolation. | Hostname, Worker name, account alias and plan unknown |
| Supabase | Generic environment keys and frontend production bindings exist. No confirmed separate project or staging database. | Organization, project reference, URL and bucket policy evidence unavailable |
| Make | Biodata and contract blueprints exist. No verified separate scenario or approved OCR connection. | Team, test scenario ID and agent alias unknown |
| Credentials and budget | No identified staging secret store, test account assignment or approved request or spending limit. | Owner and authorization pending |

Reuse the code, sanitized schema definitions and reviewed scenario logic only. Never infer permission from an existing login, generic key, preview ID or webhook. The 190 passing tests and local benchmarks belong to Phase 13. They were not rerun for this documentation-only audit.

## 2. Management handoff and isolated implementation

Management can approve the steps independently. Supply non-secret identifiers and access invitations through the organization's approved channels. Keep passwords, tokens, key values, connection strings, signed URLs and webhook URLs out of tickets, source control, chat and evidence.

1. **Infrastructure owner** — confirm an existing isolated site or authorize a new private staging hostname and separate Worker. Identify the account alias, plan, hostname, Worker name, staging access group and approved build snapshot. Restrict both UI and API to testers. Use an independent deployment configuration with the existing Worker entry point, asset routing and a fresh `APP_DATA` KV namespace. Disable alternate public endpoints, cron, autopilot, messaging, production routes, AI bindings and provider fallback keys. Use a clean build context without inherited root or frontend environment files. Verify that auth, redirects, API calls and generated assets cannot reach production before login.
2. **Database owner** — provide a dedicated Supabase project reference and project URL. Use a new project database, Auth tenant and private Storage with schema-only setup, no copied data. Configure normalized storage and a fictional app row. Verify project-specific policies and service-role scope. Isolate both `helped-private` and `helped-employer-contracts` within the staging project. Keep portrait storage separate. Give operators least-privilege access.
3. **Make owner** — provide the test team, scenario ID and test agent alias. Create a dedicated scenario from `make/helped-pdf-autofill.blueprint.json` with fresh webhook, agent, connections and token. Replace inherited references. Match both text and attachment filters. Require confidential execution, restricted history, disabled notifications and explicit billing controls. Keep contract draft extraction disconnected unless separately authorized.
4. **Test owner** — provision agencies A and B, two independent staff identities for template review in A, staff in B, a fictional employer already saved in A and synthetic signer identities. Use fictional data, test-only domains and no external delivery. Prepare two clearly labelled fictional PDFs with required fields and authorized test signing instructions. Keep the signing legal gate closed unless its owner specifically authorizes isolated fictional testing. Never use official forms for test signing.
5. **Budget owner** — confirm unused quotas, provider model rate, per-run cap, expiry and stop authority in writing. No chargeable action is authorized by this proposal.

### Configuration required before first connection

| Location | Staging-only configuration to verify |
|---|---|
| Worker settings | `STORAGE_BACKEND=supabase`, `SUPABASE_USE_NORMALIZED=true`, `SUPABASE_URL`, `SUPABASE_APP_DATA_TABLE`, `SUPABASE_APP_DATA_ID`, `SUPABASE_PRIVATE_STORAGE_BUCKET`, profile `SUPABASE_STORAGE_BUCKET` and any auth settings required by the selected login path |
| Worker secrets | `SUPABASE_SERVICE_ROLE_KEY`, `MAKE_PDF_AUTOFILL_WEBHOOK_URL`, `MAKE_PDF_AUTOFILL_WEBHOOK_TOKEN` and separate auth secrets. Set `SUPABASE_ANON_KEY` where required. Never inject privileged values into browser builds. |
| Frontend build | Set only the isolated project's `VITE_SUPABASE_URL` and public `VITE_SUPABASE_ANON_KEY` for Supabase browser access. Verify same-origin API traffic and check for hardcoded outbound links before testing. |
| Approval gates | Confirm `ESIGN_LEGAL_REVIEW_APPROVED` with the responsible owner. Leave external notifications, unrelated integrations and `MAKE_CONTRACT_AUTOFILL_WEBHOOK_URL` unset. |

These names identify required checks. None is certified staging-safe merely because it exists locally.

### Proposed pilot limits and costs

One supervised test window, maximum four one-page OCR fixtures, 12 total Make webhook attempts including failures and retries, 12 agent invocations, 2,000 Worker requests, 5,000 database/API operations, 100 generated PDFs including review and load runs, 250 MiB retained files, 1 GiB transfer and concurrency up to four. Use synthetic files for load testing without calling OCR. Count automatic retries and multi-pass extraction. Pause at an approaching limit or any unexpected cost. If usage cannot be bounded, wait for an approved metered budget.

**Proposed incremental spend ceiling USD 0**, subject to verified unused entitlements and explicit usage authorization. Hosted calls made in Phase 14 total zero. No provider quote is available for the selected agent. Estimate chargeable usage as extra platform subscriptions plus excess requests, compute, storage, transfer, Make credits and separately billed model tokens or pages. Confirm inclusions to avoid double counting.

- [Cloudflare pricing](https://developers.cloudflare.com/workers/platform/pricing/) lists a USD 5 monthly account minimum for Workers Paid. A new paid subscription requires separate approval. Check existing capacity first.
- [Supabase pricing](https://supabase.com/pricing) lists two active Free projects and inactivity pauses. Verify eligibility and availability before provisioning. Do not reuse a production project to avoid cost.
- [Make pricing](https://www.make.com/pricing) depends on plan and credits. A webhook attempt can run multiple modules. Obtain a scenario-specific estimate including the connected AI provider before activation.

## 3. Hosted verification register

| Acceptance gate | Phase 14 result | Evidence needed |
|---|---|---|
| Authorized staging | Blocked | Confirmed non-production identifiers and access |
| Supabase | Unverified, SQL unapplied | Persistence after fresh login, object policies, audit, replay and recovery results |
| Live Make OCR | Unverified, zero requests | Authentication, redacted run IDs, expected versus actual fields and recovery |
| Text PDF, scanned PDF, JPG, PNG | All four untested on staging | Separate signed-off run per format |
| Browser workflow | No hosted run | Two fictional outputs per run, recovery, download and print comparison |
| Security | No hosted checks | Cross-agency denials, grant expiry, private storage and log review |
| Cloudflare | No hosted measurements | CPU, elapsed time, memory evidence, errors and concurrency ceiling |
| Template blockers | Documented below | Current masters, role rulings and signed approval records outstanding |

### Supabase approval boundary

Reviewed `supabase/20261231_contract_workflow.sql` with SHA-256 `D2A44D822495F8D9053AD88C96863527D80AA3929D24D91F4672DEA615588A00`. It sets reusable defaults, adds fingerprints and finalizer identity, enforces one active session per agency, case and source, and replaces audit triggers. The matching Worker must supply finalizer identity. No SQL was executed.

After staging access is authorized, verify target identity and connectivity read-only first. Check the base schema, employer RPC, in-person signing, reusable template and archive prerequisites and secure-link migration. Run the [duplicate preflight](contract-workflow-staging.md#database-and-release) on staging. Stop for unexpected rows. Obtain restore evidence, pause signing writes and obtain separate written authorization naming the staging project reference, exact migration hash, operator and change window. Recheck the hash and project before execution. This authorization must exclude production. Test the matching Worker, trigger counts and simultaneous duplicate submissions before reopening staging writes.

Verify persistence after logout, new session and Worker restart. Check direct anonymous access, staff in the wrong agency, employer visibility, mismatched storage metadata and expired grants with fictional records. Verify the 900-second placement URL and separate ten-minute or earlier-expiring secure grant independently. Interrupt an upload and finalization, resume once and check for orphan objects, duplicate rows, repeated signatures and duplicate audit entries. Compare saved, downloaded and ZIP-extracted signed PDF hashes.

### OCR and browser acceptance procedure

Use one controlled fictional answer sheet for all four formats. Verify a rejected invalid test token, then the authorized text and file routes. Compare name, birth date, nationality, passport, FIN, work permit and salary against the sheet. Record incorrect and absent fields before correction. Preserve unknown terms as missing. Never infer employer fees from salary. Test malformed responses and controlled timeout recovery within budget. Check the 55-second Worker and 60-second browser timeout behavior, request counts and confidential provider history. Capture only sanitized metadata.

For each format, upload once, review and correct, save, sign out and back in, select the saved profile and existing fictional employer, verify identity, salary, agency and separately supplied fee fields. Generate multiple review PDFs. Inspect layout and pricing. Confirm missing required inputs block finalization. Test two authorized fictional documents with employer, helper and agency. Interrupt after the first signature, resume, refresh and retrieve both. Verify individual download, ZIP contents and print layout. Fail if a saved field must be entered again, a duplicate is created or another agency can read the record.

### Hosted performance and security

Measure on the authorized staging Worker only. Begin with single 1, 5 and 9 MiB synthetic PDFs, then two and four simultaneous uploads and generation requests if safe. Separate cold from warm runs. Track request bytes, output bytes, CPU, wall time, timeouts, errors, retries and document integrity. Check the application limits separately from edge limits. Do not submit large benchmark files to Make.

[Cloudflare limits](https://developers.cloudflare.com/workers/platform/limits/) specify **128 MB per isolate shared across concurrent requests**, 10 ms CPU on Free and 30 seconds default on Paid. Record the actual plan, configured CPU ceiling and [available telemetry](https://developers.cloudflare.com/workers/observability/metrics-and-analytics/). Flag memory-limit outcomes. If hosted peak memory is unavailable, mark it unknown and obtain an approved capacity assessment. Local process memory and an absence of crashes cannot establish hosted headroom. Stop on resource failures, data leakage, unexpected destinations or billing. Require repeatable success at the approved concurrency and a documented resource margin.

## 4. Official template register

No verified official blank original or written approval was identified for any of the 12 forms. Filename inventory of `output/Blank-forms` and its ZIP identified only forms 3 and 4. Provenance remains unverified. No personal sample was inspected. No management contact or signature request was sent. The [full worksheet](contract-template-readiness.md) lists field and role checks.

| Original pack number and form | Management decision or material still required |
|---|---|
| 1 WP Draft Application | Full current original including declarations and fixed representative block. Fallback is a summary. |
| 2 FDW Authorisation | Complete declarations and transaction-specific signers |
| 3 Service Agreement | Controlled blank, service and placement fee splits, balance and refund clauses |
| 4 Pricing Schedule | Clean price sheet without example charges, approved totals and options |
| 6 Employment History | Evidence-only designation or signing rules |
| 7 Standard Employment Contract | Written ruling for each witness line, independence, distinct people and annexes |
| 8 Window Cleaning Safety | Annex and designated representatives for sections B and D |
| 9 Rest Day Agreement | Compensation, conditional options and variation rules |
| 10 Orientation Checklist | Required milestones, dates and three roles |
| 11 Quit Warning | Written applicability, eligible witness, EA overlap, order and date |
| 12 Handover Form | Receipt, custody and signer responsibilities |
| 13 Quit Notice | Written witness independence, order, date, balance and transfer fee rules |

Management should place blank masters and dated decisions in a restricted document store and provide its non-secret reference. For each row identify owner, revision, effective date, file hash, mandatory fields, signer roles and approval evidence. Keep unsupported witness arrangements blocked. No template was approved.

## 5. Decision and next action

**NO-GO.** Management should first return the staging hostname and Worker alias, Supabase project reference, Make team and scenario ID, secure access location, named operators, approved usage caps and test window. If these resources do not exist, authorize the isolated setup and budget first. After read-only checks, obtain the migration and fictional signing decisions separately. Attach sanitized evidence for every acceptance gate before reconsidering production. A successful staging test would still require a separate production decision.
