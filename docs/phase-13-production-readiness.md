# Phase 13 production readiness

**31 December 2026 · NO-GO**

Staff reused one reviewed biodata upload to generate two fictional contracts in each local browser run. Hosted reliability, official form accuracy and permanent storage remain unverified. No deployment, merge, migration, paid integration call, real signature request or official approval occurred.

## 1. Work completed

Reviewed the existing Git worktree, both workflow reports, Worker, Make blueprint, migration and available template inventory. Kept the existing Vite/React, Hono, Supabase and Make design. Reduced sensitive diagnostics, restricted placement links and repeated local regression, browser and PDF load tests with fictional data.

## 2. Files changed

| Phase 13 path | Change |
|---|---|
| `frontend/src/pages/PdfAutofill.tsx` | Removed OCR excerpts and raw parser, model and portrait errors from diagnostics. |
| `frontend/src/pages/AddMaid.tsx` | Removed raw save and reference setup errors from console output. |
| `functions/api/[[...path]].ts` | Reduced logging of request paths, exceptions and provider bodies. Added private no-store responses and agency path checks for staff and client placement links. |
| `frontend/src/test/phase13-contract.test.ts` | Three Worker regressions for access, payload limits, provider errors, retry and link scope. |
| `docs/contract-workflow-staging.md`, `docs/contract-template-readiness.md`, `docs/phase-13-production-readiness.md` | Updated the staging procedure and template checklist and added this assessment. |

Earlier uncommitted workflow changes remain separate from this inventory. Build, benchmark and browser outputs under `tmp/` are local diagnostics. No schema or dependency changes in this phase.

## 3. Live integration results

**No hosted integration was exercised.** No designated staging configuration was identified in the available project settings, environment labels, deployment files or connected tools. Existence outside the accessible workspace is unknown.

| Required item | Confirmed status |
|---|---|
| Authorized site and Worker | No approved staging URL or Worker environment identified. |
| Supabase | No authorized staging project reference, project URL or test accounts identified. |
| Credentials | No verified staging-only binding location. Generic environment settings were excluded. |
| Make | `make/helped-pdf-autofill.blueprint.json` defines the flow. No authorized test scenario ID, webhook binding or live run history identified. |
| Usage | No approved OCR pages, API requests, generated documents or spend cap identified. Zero hosted test calls made. |

The authenticated Worker posts a request ID, scenario, prompts, optional file metadata and base64 data to the biodata webhook. The supplied blueprint expects a matching token on both text and file routes. The Worker sends it only when configured. Keep the contract scenario separate. Verify confidential execution settings, AI route filters, provider retention and 401 handling before enabling staging.

Locally a mocked Make 401, malformed response and simulated timeout produced 502 errors without the test marker. A fresh request succeeded. The Worker timeout is 55 seconds and the browser budget is 60 seconds per attempt. Text retries and model fallback can create additional requests. Even Make-only text requests may use a configured fallback. Disable unapproved provider bindings in staging and count attempts, including image and text passes from one upload. Actual latency, rate limits, provider accuracy and automatic retry billing remain unknown.

## 4. Supabase verification

Reviewed `supabase/20261231_contract_workflow.sql`. It adds reusable-template controls, case fingerprints, finalizer identity, an active-session unique index and audit triggers. **Migration unapplied.** Follow the [prerequisites and duplicate query](contract-workflow-staging.md#database-and-release). Obtain project-specific approval, back up, rehearse restoration, pause signing writes and coordinate the matching Worker. An older Worker can omit finalizer identity or duplicate audit events.

Local PGlite exercised the existing employer save function against fictional tables. Profile and contract values survived local readback. PostgREST, Storage and session behavior used fixtures. No hosted connectivity, durable restart, RLS, migration triggers, race handling, backup recovery or bucket permissions were established. Verify [private bucket policies](https://supabase.com/docs/guides/storage/buckets/fundamentals) separately with anonymous, staff, employer and second-agency accounts.

## 5. Official template status

**0 of 12 verified approved.** The pack skips number 5. Local sources include a generated WP sample and 24 supporting review pages. Two files labelled blank for 3 and 4 lack a verified approval trail. No personal examples were used. For every row the current official original, version, approval and comparison remain outstanding. Check page boxes, print scale, fonts, positions, checkmarks, overflow, clauses, annexes, required fields, reusable blank state and signature blocks side by side. See the [field and role worksheet](contract-template-readiness.md).

| Form | Status | Management evidence still required |
|---|---|---|
| 1 WP Draft Application | Blocked | Full original and declaration pages, salary and ID fields, employer date and fixed representative block. Generated fallback cannot establish fidelity. |
| 2 FDW Authorisation | Blocked | Complete declarations, worker and employer IDs and transaction-specific signing rules. |
| 3 Service Agreement | Blocked | Blank current terms, employer and agency blocks, deposit, placement, balance and refund terms. |
| 4 Pricing Schedule | Blocked | Clean fee schedule, line totals and payment options without sample charges. |
| 6 Employment History | Blocked | Confirm evidence-only status or supply signing instructions and source. |
| 7 Standard Employment Contract | Blocked | Salary, duties, annexes, two witness lines and whether distinct witnesses are mandatory. |
| 8 Window Cleaning Safety | Blocked | Approval of choices, annex and responsible EA signers for B and D. |
| 9 Rest Day Agreement | Blocked | Rest-day and compensation selections, conditional variation and dates. |
| 10 Orientation Checklist | Blocked | Arrival, orientation and handover dates, checklist and three roles. |
| 11 Quit Warning | Blocked | Applicable event, acknowledgement, witness eligibility and EA role. |
| 12 Handover Form | Blocked | Document custody, dated receipts and identity of each signer. |
| 13 Quit Notice | Blocked | Notice date, outstanding loan, transfer fee and witness independence. |

No documented witness decisions located for 7, 11 or 13. Obtain written role, independence, order and date rules. Keep unsupported roles blocked. Do not substitute existing participants or derive signature coordinates from samples.

## 6. Security verification

- Staff authentication and oversized Make attachments were tested locally. The private source flow checks file type and signature. Test malformed and interrupted multipart uploads and orphan cleanup on staging.
- Staff placement link regression rejected foreign-agency, unrelated source and nested paths before signing. Both staff and client handlers enforce the placement prefix. Recheck legacy references and client visibility against staging. A valid fixture requested a 900-second link. Verify real expiry, revocation behavior and the separate secure-link grant cap of ten minutes or earlier token expiry.
- Worker tests exercised duplicate and signing protections with simulated persistence. Recheck simultaneous submissions, repeated signatures, interrupted finalization, audit cardinality and independent signed-file hashes on hosted storage. A browser refresh alone cannot establish durability.
- A fictional marker and webhook token were absent from captured Worker console output on tested failures. Inspect browser, Worker, provider and Make histories under staging controls before clearance. No blanket security clearance is implied.

## 7. Cloudflare performance

Local Miniflare/workerd ran the existing PDF generator with one required salary field and repeated fictional JPEG objects across 1, 5 and 10 pages. Each input was posted and each response fully read and reopened to check page count. All 21 requests completed. Values are single observations under local machine load. Columns list batches of **1 / 2 / 4** simultaneous requests in order.

| Input → output bytes per request | Batch wall ms | Process CPU delta ms per batch | Cumulative peak working set MiB |
|---|---|---|---|
| 1,021,638 → 1,023,269 | 404 / 251 / 875 | 313 / 203 / 359 | 65 / 77 / 96 |
| 5,105,637 → 5,109,595 | 885 / 1,695 / 2,790 | 391 / 703 / 1,609 | 118 / 126 / 147 |
| 9,445,029 → 9,451,659 | 826 / 2,036 / 3,755 | 594 / 1,531 / 2,922 | 147 / 153 / 179 |

These Windows workerd process readings include runtime overhead. They cannot establish per-invocation CPU or isolate heap usage. The first request includes warm-up. The benchmark omits hosted networking, OCR, signing and Storage. Treat CPU and memory as release risks. [Cloudflare limits](https://developers.cloudflare.com/workers/platform/limits/) specify 128 MB per isolate shared by concurrent requests, 10 ms CPU on Free and 30 seconds by default on Paid, configurable up to five minutes. Edge request limits start at 100 MB on Free/Pro. Verify actual plan and [Worker metrics](https://developers.cloudflare.com/workers/observability/metrics-and-analytics/) before setting safe concurrency.

The UI accepts up to 10 MiB biodata, with a 2,900,000-byte prepared Make attachment budget and a 4,000,000-character Worker base64 limit. The oversize test returned 413. A 50 MiB contract bucket setting gives no processing guarantee. Hosted maximum upload, streaming download, ZIP, signing and timeout boundaries remain unmeasured.

## 8. Automated tests

| Local check | Result |
|---|---|
| Full Vitest run including Worker and integration fixtures | 178 passed across 43 files, zero failures |
| Telegram and BestMaid Node suites | 12 passed, zero failures |
| Total | 190 passed, including three new regressions |
| TypeScript app configuration, no emit | Passed, zero errors |
| Vite production build | Passed in 34.28 seconds, CSS and chunk-size warnings remain |
| Wrangler dry run | Passed, 2,992.85 KiB bundled and 669.12 KiB compressed |

## 9. Outstanding blockers and proposed isolated setup

1. The infrastructure owner should designate a separate access-restricted staging hostname and Worker with isolated bindings and logging. Use a separate Supabase project with private buckets, synthetic accounts and no production data, shared secrets or outbound notifications.
2. The Make owner should clone the blueprint into an isolated test scenario with fresh credentials stored privately in Make and the staging Worker secret store. Approve numeric page, call, generation and cost limits including retries. Stop at the authorized cap. No new paid infrastructure is assumed.
3. The database owner must authorize the reviewed migration against the confirmed project. Complete recovery, access, duplicate and persistence tests.
4. Management must supply the controlled originals, witness decisions and dated per-version approvals. Verify missing-field blocking and visual accuracy on each applicable form.
5. Run the shared hosted workflow and measure limits before any production decision.

## 10. Staging evidence

**Zero hosted workflows verified.** The following is local Chromium evidence only. The browser used the production build, PDF.js, locally prepared OCR text for image fixtures, a simulated Make response, local Worker handlers, PGlite and mock service endpoints. One fictional example per format cannot establish general OCR accuracy.

| Local input | Review | Individual signed download after refresh | ZIP bytes | Print view |
|---|---|---:|---:|---|
| Text PDF | Text extraction succeeded after an unhelpful image pass | 3,319 bytes | 7,096 | Opened |
| Scanned PDF | Corrected passport transcription | 3,320 bytes | 7,097 | Opened |
| JPG | Corrected passport transcription | 3,322 bytes | 7,095 | Opened |
| PNG | Corrected passport transcription | 3,318 bytes | 7,093 | Opened |

Each run recovered from a simulated failed profile save, reused the hidden profile with an existing employer, checked salary, work permit and employer ID, generated two fictional documents and completed employer, helper and agency signatures on both. Signing resumed after interruption. Each run showed 12 review download controls. Opening the PDF print view does not verify a printer or visual fidelity. PNG and scanned PDF also passed in parallel with separate local databases. Shared database races remain untested.

For each hosted run record the build identifier, environment, time, format, sanitized request and scenario IDs, correction counts, saved record readback after a new session, template hashes and versions, audit counts, denial and expiry results, final PDF and extracted ZIP member hashes, print comparison and resource metrics. Keep evidence restricted and omit secrets, links and personal data.

## 11. Production deployment checklist

- [ ] Confirm isolated target, permissions, billing caps, log retention and test identities.
- [ ] Approve staging migration, check prerequisites and duplicates, rehearse backup and rollback.
- [ ] Pass live extraction and retry tests on all four formats with redacted logs.
- [ ] Confirm private storage, agency isolation, secure grants, replay prevention and restart recovery.
- [ ] Obtain official approvals and witness rulings. Verify required fields, pricing and print layout.
- [ ] Complete four hosted browser runs and concurrent shared-service tests with signed hash comparisons.
- [ ] Confirm Worker limits, storage limits and operational monitoring. Resolve security findings.
- [ ] Repeat regression checks on the release commit. Obtain separate explicit production authorization for the coordinated release.

## 12. Recommendation

**NO-GO.** The single-upload workflow worked locally with fictional templates. No evidence yet establishes reliable live extraction, hosted durability, approved document accuracy or safe production capacity. Keep the release on hold.
