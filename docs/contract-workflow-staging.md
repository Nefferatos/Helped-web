# Contract workflow staging checklist

## Phase 13 staging gate

**NO-GO.** See the [verification report](phase-13-production-readiness.md). No authorized staging site, Supabase project reference, staging secret store, live Make test scenario or spending allowance was identified. Treat external runs as unauthorized until confirmed. No database change was made.

1. Obtain the staging site and Worker names, isolated Supabase project reference and bucket names, staging Make scenario identifier and approved request, page, storage and spend caps. Record only non-secret identifiers. Have the owner configure secrets directly in the isolated Worker and scenario. Verify there are no production routes, fallback credentials, notifications or shared storage.
2. Review prerequisites, duplicate sessions, backup and restore with the database owner. Obtain explicit approval for that project and migration before running SQL. Use two fictional agencies, separate staff and employer accounts, a test signer per role and blank fictional templates. Keep live messaging disabled.
3. Match each extraction request ID to the test scenario. Verify authentication rejection, successful text and file routes, field corrections and timeout recovery. Inspect redacted application and provider logs. Confirm no biodata or secrets appear. Test with an expired session and check retry counts before repeating.
4. Run the acceptance test below for each format. Repeat after signing out and signing back in. Capture sanitized evidence per [report section 10](phase-13-production-readiness.md#10-staging-evidence). Measure parallel runs against the same isolated Worker and database. Test denied links before and after expiry and compare finalized hashes after restart.

## Phases 8–12 release assessment

**Hold for staging.** The local workflow reuses the confirmed maid profile. Real Make extraction, Supabase permissions and persistence, production-sized files and all official signing versions still need evidence. No production migration, template approval, merge or deployment was performed.

Read the [12-form approval worksheet](contract-template-readiness.md) before loading masters. A generated review pack and a set of signable instances are separate outputs. All 12 local reviews rendered as 25 pages. The 24 supporting pages retained the repository JPEG backgrounds and page dimensions in tests. This does not compare them with agency originals. Form 1 uses the existing fallback renderer unless there is a linked saved WP draft. Do not treat these reviews as approved originals.

### What changed

- Smart Autofill retains the source during the reviewed save. A failed profile upload can be retried without selecting the file again. Confirm any photo before publication. New profiles with pending gallery uploads start hidden. Check private archival separately from profile creation.
- The helper's FIN, work permit, own email and daily compensation can flow from extraction into the saved profile. Home-country contact is separate from verified messaging details. Selection requests the authenticated profile. Employer reuse prompts before replacing spouse and household data. Confirm any outdated contact, income, dates, assignment and terms.
- Signing operations read the current agency contract again to prevent reuse of stale cached terms. A change in mapped case values requires regeneration. Required bindings must be available at generation, and required signer fields are checked at submission and finalization. Automatic checks cannot detect a missing mapping a reviewer never declared.
- Marked review exports are rejected even when renamed. Reusable uploads are checked for populated form fields and common annotations. Inspect flattened text, embedded images, headers, stamps and signatures manually. Never approve confidential case content for reuse.
- Public profile projection excludes birthplace. Agency-specific media lookups and writes use the authenticated agency. New normalized inserts cannot merge over another profile if two writers allocate the same ID. Refresh and check the saved reference before retrying a conflict.
- Remote secure-link access verifies the newly issued database grant. The supervised flow does not send links, email, WhatsApp or OTP.

### Runtime and configuration

This checkout ships Vite/React and a Hono Worker. No Next.js runtime is involved in the tested path. The browser uses PDF.js for text, images and review rendering. The Worker uses pdf-lib for generation and finalization. Keep the existing Make scenarios separate. Never expose service-role keys, model credentials or webhook secrets in the frontend.

| Setting | Check in isolated staging |
|---|---|
| Storage | Set `STORAGE_BACKEND=supabase`, `SUPABASE_USE_NORMALIZED=true`, `SUPABASE_URL` and server-only `SUPABASE_SERVICE_ROLE_KEY`. Verify the correct app row and table overrides, auth configuration and `SUPABASE_ANON_KEY` where Supabase authentication is used. |
| Buckets | Verify private `helped-employer-contracts` and `SUPABASE_PRIVATE_STORAGE_BUCKET` (default `helped-private`). Inspect `SUPABASE_STORAGE_BUCKET` and the existing profile media policy separately. Public portraits and confidential documents must never share a public read policy. |
| Extraction | `MAKE_PDF_AUTOFILL_WEBHOOK_URL` handles biodata. The supplied blueprint requires a matching `MAKE_PDF_AUTOFILL_WEBHOOK_TOKEN` on both AI routes. The Worker omits it if unset. Configure the token privately on both sides. Use `MAKE_CONTRACT_AUTOFILL_WEBHOOK_URL` only for contract drafts. Check approved fallback settings, processor access, retention and billing before enabling real data. |
| Signing | Keep `ESIGN_LEGAL_REVIEW_APPROVED` disabled pending approval. Remote WhatsApp needs separate authorized delivery configuration. Do not invoke messaging during this test. |

The UI limits biodata to 10 MiB, prepares Make attachments up to 2,900,000 bytes, and the Worker rejects a file field over 4,000,000 base64 characters. Test oversized single pages, low-resolution scans and multipart retries. A 50 MiB contract bucket limit does not establish safe processing capacity. Avoid concurrent large jobs until measured. [Cloudflare Worker limits](https://developers.cloudflare.com/workers/platform/limits/) give 128 MB per isolate and 10 ms CPU per HTTP request on Free. Verify the actual plan and configured budget. Exercise cold and warm generation, signing, hash verification and largest supported downloads while measuring CPU, peak memory, subrequests, storage and timeouts. A dry run only proves bundling.

Verify [Supabase private bucket policies](https://supabase.com/docs/guides/storage/buckets/fundamentals) with anonymous, staff, employer and unrelated-agency sessions. Service-role requests depend on Worker authorization. Verify database isolation, object paths, metadata visibility and denials independently. Confirm that originals and finalized copies survive a new browser session, Worker restart and staging restore.

### Local verification record

| Input | Review | Saved profile | Review PDFs | Fictional signed PDFs | Refresh, download, ZIP and print preview |
|---|---|---|---|---|---|
| Text PDF | Text extracted | Hidden | 12 | 2 | Passed |
| Scanned PDF | Corrected passport and FIN | Hidden | 12 | 2 | Passed |
| JPG | Corrected passport and FIN | Hidden | 12 | 2 | Passed |
| PNG | Corrected passport and FIN | Hidden | 12 | 2 | Passed |

Each run simulated an initial profile-save failure, retried with the original file held in the form, selected the saved worker and an existing employer, and checked the name, salary, work permit and employer ID in the stored case. Signing was closed after the first signature and resumed. Each PDF received three separate fictional typed signatures. Some controls were invoked through the DOM in browser automation. These results do not certify every physical interaction or any official form.

- The frontend test run passed 175 tests in 42 files. The separate Telegram and BestMaid Node suites passed 12 tests. The app TypeScript check reported zero errors, down from 43. Root causes included older standard library declarations, tuple widening after filtering or sorting, missing finance and applicant fields, an obsolete employer type name, incompatible public and staff profile types, Worker-specific globals and an overloaded KV mock. The output target and compiler checks were preserved.
- Vite produced the frontend production bundle. Wrangler bundled the Worker without deploying it (2,992.60 KiB, 669.03 KiB compressed). A large document-tools chunk and existing Tailwind warnings remain. No live webhook, email, WhatsApp, event or production smoke test was sent.
- The automated tests check private bucket refusal, source metadata visibility, duplicate references, wrong worker IDs, agency-scoped gallery and signed downloads, repeated signing keys, wrong or missing signer details, missing salary, changed terms, tampered bytes, review export rejection, field locking and all review backgrounds. The date, ID and fee mapping assertions use fictional records. A simulated database denial does not prove hosted RLS settings.
- The browser checks use Chromium, fictional files and a local PostgreSQL engine. Browser text extraction runs in PDF.js. A local Windows OCR pass on the image fixtures and rendered scan supplies test results to an intercepted Make request. A fixture parser maps its output. This tests the integration boundary, not Make accuracy, cost, availability or retention. A scan initially produced a false portrait. Retesting verified that the image-only page remains hidden. Correct the OCR errors before confirming.
- The local browser used the Worker for extraction requests, profile creation, employer saving, both generated instances and signing. It ran the existing `20261218_employer_contract_save_fast_path.sql` function against isolated fixture tables. List, detail, archive, auth, storage and signing database responses were simulated. The saved test case used a fixture reference for signing. Profile and contract writes were read back locally. Server-side source archival was checked in a separate Worker test. Refresh verifies retrieval within the test session only. Print checks opened the browser PDF viewer, without printing paper.
- No new schema migration was added in Phases 8–12. The earlier local migration test recorded session creation, signer completion and finalization and rejected updates to a completed session. Repeat against the target staging schema with actual roles and policies. No live database was changed.

### Files touched in Phases 8–12

| Area | Files |
|---|---|
| Smart Autofill and save | `frontend/src/pages/PdfAutofill.tsx`, `frontend/src/pages/AddMaid.tsx`, `frontend/src/lib/maidSaveProgress.ts` |
| Contract details and rendering | `frontend/src/components/EmploymentContractFormPage.tsx`, `frontend/src/components/EmployerPicker.tsx`, `frontend/src/lib/workPermitDraftPdf.ts`, `shared/contract-bindings.ts` |
| Worker API, PDF checks and public data | `functions/api/[[...path]].ts`, `functions/api/esignature-pdf.ts`, `functions/api/publicMaid.ts` |
| Type compatibility | `frontend/tsconfig.app.json` and `frontend/src/pages/` files `AgencyFinancePage.tsx`, `MaidProfile.tsx`, `MaidProfileFullView.tsx`, `PublicMaidProfile.tsx` |
| Tests under `frontend/src/test/` | `agency-finance-page.test.tsx`, `client-review-request.test.tsx`, `contract-flow.test.ts`, `contract-pack.test.ts`, `esignature-route-flow.test.ts`, `esignature-worker-routes.test.ts`, `public-maid.test.ts`, `work-permit-sample-pdfs.test.ts` |
| Staff documentation | `docs/contract-workflow-staging.md`, `docs/contract-template-readiness.md` |

### Deployment gates

- [ ] Verify private buckets and RLS, existing normalized maid and employer tables, `helped_query_employers`, `save_helped_employer_contract_fast`, card ordering and `document_metadata.employer_visible`. Check that the remote secure-link migration `20261224000500_employer_esign_secure_link_access.sql` exists if remote signing is used.
- [ ] Apply the migration steps below in staging. Compare session, signer and finalization audit entries with actual signed files.
- [ ] Test representative scans and text PDFs with the authorized staging Make connection. Verify saved details from another login. Check invalid OCR, missing data, duplicate references, interrupted uploads and concurrent edits.
- [ ] Complete the approval worksheet. Verify role identity, all financial amounts and field positions against each approved revision. Run physical print and download checks. Resolve witness roles before releasing affected forms.
- [ ] Re-run tests and type checks, Vite build and Wrangler dry run. Review size warnings and staging traces. Confirm rollback, monitoring, data retention and recovery. Obtain explicit release authorization before production changes.

Use an isolated staging agency, fictional records, two staff logins with management access and private test storage. Keep live messaging disabled. Respect the existing `ESIGN_LEGAL_REVIEW_APPROVED` release gate. Only enable it after agency approval.

## Database and release

1. Confirm the three migrations for in-person signing, reusable templates and archival from 24 December are installed, in that order. Back up the staging database.
2. Run the query below. Resolve duplicates with the case owner before migration. Preserve the original audit trail.

```sql
select agency_id, contract_ref_code, source_storage_ref, count(*)
from public.in_person_signing_sessions
where status in ('IN_PROGRESS', 'FINALIZING', 'AWAITING_FINALIZATION')
group by agency_id, contract_ref_code, source_storage_ref
having count(*) > 1;
```

3. Pause signing writes. Apply `supabase/20261231_contract_workflow.sql` and release the matching Worker and frontend together. The database now records session creation, each signature and completion. Older Workers lack the staff identifier needed to finalize and may duplicate audit events. Keep writes paused if rollback is required.
4. Leave existing mappings case-specific. Register clean blank masters as new versions. Regenerate older unsigned instances that lack a case fingerprint. Preserve previously signed files.

## Staff acceptance test

1. Import a fictional biodata PDF in Smart Autofill. Review the extracted profile and photo, then save. Confirm the stored details and visibility. Repeat with an image and a scanned PDF using the staging extraction provider.
2. Open Employment Contracts, choose a maid and a prior employer, and confirm the names, contact details, dates, representative and registration. Check the case reference and salary. Save the case.
3. In Contract Documents & Forms choose **Auto-fill all 12 documents**. Check document 3 against the service agreement and document 4 against the pricing schedule. Review missing values and conflicts. Copy confirmed fees into empty fields, save and check the regenerated previews. Local review edits apply only to the drafts. Attach the desired drafts and save to retain them.
4. For signing, upload a clean, empty PDF and save. In e-signature setup mark it reusable, map the saved case fields and signature positions, and submit for review. A different staff member must inspect every page for personal data, annotations, signatures and correct placement before approving. Repeat for each required form. Never approve a filled case PDF as a reusable master.
5. Under **Approved blank templates** select two forms and choose **Generate selected**. Preview the actual generated files. Changing a saved amount should block signing the old generation. Generate again after changes.
6. Choose **Sign in person**. Check identity and consent separately for each required signer. Close midway, reopen, and verify the next role. Complete the queue, refresh, download, print and open the ZIP. Check page count, signature positions, non-editable fields, hash and audit entries. Test that a second agency cannot retrieve the documents.
7. Verify separately that the remote signing option stays outside the supervised flow. Never use a real phone number for this test.

Before production, verify all required master versions with actual staging storage, check Worker limits on large scans and long names, and obtain agency approval for signing. Session percentages count recorded sessions, not the entire 12-form pack.

## Case document library and incomplete drafts

### Local release scope

Changes are local on the existing main working tree. No live migration, signing, upload, merge or deployment was performed. Production recommendation is **NO-GO** pending staging.

The existing implementation uses React/Vite, a Cloudflare Worker, Supabase RPCs and private storage. No framework migration, new OCR service or paid dependency was introduced. The existing Smart Autofill profile pipeline, database selectors, document mappings, WP editor, approval checks, signer roles, signing history and editable PDF renderers remain in use.

### Staff workflow

1. Open **Add a New Employer**. Keep the generated reference or enter the correct agency number. Check the date and save. A draft can omit both people. The agency's existing revision RPC enforces uniqueness at save.
2. Open **Contract Documents & Forms**. Click any blue document name to preview a freshly populated unsigned PDF. The 30 sample subjects are grouped first, with the existing safety review under its safety heading and other review forms included. The [coverage table](agency-form-coverage.md) identifies the internal worksheets. The optional template menu still offers blank copies and Excel.
3. Select a saved worker by name or code and an employer from a previous case. Choose a plan to copy its available fees, then adjust contract fees and save. Plan values are snapshots. Changing the original plan does not update previously saved amounts. Arrival, deployment, branch and POEA information is stored with the case. Only existing mapped PDF fields receive data.
4. Reopen a name for a fresh copy. Use **Edit Fillable** to save document-specific edits separately. Uploaded files, manual revisions and signed outputs remain independent. The list flags manual revisions for comparison. It does not merge their PDF edits into the current shared copy. Existing override conflict detection continues for automated drafts. The biodata PDF is a static export from the linked profile or a blank background without a profile. It has no editable field definitions.
5. Tick forms and choose **Sign Selected Forms**. Review the matching approved versions in the in-person panel. An unsigned preview is not a signable master. Unapproved worksheets cannot be signed through this selection. Check an existing signature session in history before starting any new revision.

### Implementation

- `frontend/src/components/EmploymentContractFormPage.tsx` integrates the library with category rows, case creation, profile selection, plan snapshots, saved revisions and signing. Separate case keys prevent UI state carrying between references.
- `frontend/src/components/useCaseLibrary.tsx` manages previews, selection, sequential generation, print and downloads. `frontend/src/lib/caseLibrary.ts` maps names and uses the existing PDF generators. Each batch shares preparation within that request. No permanent PDF is created by opening a link.
- `frontend/src/lib/contractPack.ts` and `frontend/src/lib/prepareContract.ts` allow explicit unsigned previews with incomplete identities. Normal package validation stays enabled. The preview uses the currently loaded form values. Reload after another staff member saves changes. Existing optimistic concurrency checks guard versioned saves.
- `functions/api/[[...path]].ts` handles explicitly marked incomplete drafts with revision metadata. The existing agency restriction still applies. The separate legacy Express controller was not changed. Test using the Worker route.
- `supabase/20270102_contract_incomplete_drafts.sql` requires the December 18 fast-save function and January 1 revision migration. It adjusts the installed validation guard, preserves the save transaction and permissions, and stops if the prior function is unexpected. It does not rewrite existing records.
- `frontend/src/test/case-library.test.ts` and `frontend/src/test/contract-flow.test.ts` cover library identity, unsigned validation, preparation reuse, refreshed fields, cancellation and draft API restrictions.

### Evidence from fictional cases

- Local Edge used intercepted API fixtures, in-memory file storage and the actual SQL functions in PGlite. A blank case opened all 37 document links without uploading a PDF. Form B was edited, saved as a revision, reloaded and reopened with the changed text and checkbox.
- A second path selected a saved employee by reference and a previous employer with spouse and family. Saving synchronized 12 review documents. The linked biodata opened without a second upload. Both PDFs in the selected ZIP contained the expected fictional names, salary 820 and service fee 602. The selected plan also saved POEA 144 in the case.
- An all-forms ZIP contained 37 distinct readable PDFs. 36 had native widgets. A reloaded Form A reflected salary 905 after a change from 700. Preview and ZIP access produced no case writes. No physical printer output was verified.
- Local signing selection passed two matching fictional masters into the signing panel. Separate Worker fixture tests cover signing, recovery, repeat requests, unauthorized access, final download, locked fields and preservation across corrections. No official original was approved. Full hosted multi-document signing remains to be tested.
- PGlite rejected missing dates on unnamed drafts, invalid draft flags, duplicate case references, foreign-agency edits and stale revision tokens. The new migration ran twice successfully. This does not establish hosted Supabase permissions or actual concurrent network behavior.
- SHA-256 matched all 41 pre-change files tracked for this task, including the review backgrounds, biodata backgrounds, PDF generators, field definitions and field editor library. The protected master files were not edited. No pixel comparison against official originals was performed.

### Release checks and remaining work

The full local regression suite passed 225 tests in 48 suites using a 20-second test timeout. An earlier run hit the default five-second limit for the salary schedule. Frontend TypeScript, the production build, whitespace checks and the Wrangler dry run passed. The Worker bundle measured 2996.67 KiB before compression and 670.13 KiB gzip. These are bundle sizes, not runtime memory or CPU measurements. The browser renders documents sequentially, but ZIP and merged printing still hold multiple files in memory.

Before release, management and QA should complete the following.

- [ ] Provide an authorized isolated staging Worker, private Supabase project and test Make scenario with usage approval. Run the migration there after reviewing installed function definitions. Confirm rollback and agency-level permissions.
- [ ] Repeat the full upload, OCR, correction, profile save and case workflow with text and scanned PDFs, JPEG and PNG. Current tests cover the saved-profile path and mock provider behavior. No external OCR calls were made.
- [ ] Exercise hosted private downloads, signed URLs, failed uploads, concurrent writes, cross-agency denials, stale case changes and recovery. Verify Windows print dialogs and signed downloads with the target devices. Measure hosted Worker resource use and large browser ZIP performance.
- [ ] Obtain current approved originals, translations, signing field mappings and witness decisions. Compare actual approved documents with the review copies. Repeat supervised multi-document signing and verify history and integrity after a correction.
- [ ] Obtain explicit release approval. No change to production is authorized by these tests.
