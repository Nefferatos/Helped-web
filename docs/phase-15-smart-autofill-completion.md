# Phase 15 — Smart Autofill and contract generation

**Release update — deployed by explicit user request on 31 December 2026.** The earlier NO-GO assessment below describes the verification gaps before deployment. Live extraction, hosted persistence, authorized signing masters and shared staging capacity remain open. Deployment does not establish end-to-end readiness.

Cloudflare Worker `findmaid` version `4708f4db-fec1-4691-b219-7d40dc62ae2d` replaced `4ab40952-7c29-43c0-ab9c-71e48ed4a795` on both production domains. The release rerun passed 183 Vitest and 12 Node tests and built the frontend. No SQL, profile writes, official signing or OCR provider requests were performed. Zero-row schema checks confirmed the expected signing columns without verifying triggers or duplicate prevention.

Edge reached both protected staff pages and was redirected to login. Five deployed JavaScript bundles matched local SHA-256 hashes. Anonymous requests for the template list and a review background returned 401. The initial non-browser client received 403. The production Worker has a biodata webhook URL but no visible `MAKE_PDF_AUTOFILL_WEBHOOK_TOKEN` binding. Verify the active scenario's authentication requirements with its owner before relying on live OCR. No local credential was copied.

## Staff workflow

1. Use **Add Maid → Smart Autofill**. Upload one biodata document, correct the extraction and save. Check passport, FIN, permit and salary. A missing rest-day count should remain blank.
2. In **Employment Contracts**, select the saved worker and existing employer. Confirm the employer and household. Enter the case reference and only the agreed terms that are absent or differ from the profile. Expected salary and rest-day preferences need confirmation before becoming contract terms.
3. Under **Contract Documents & Forms**, prepare the review drafts together. Check the pricing warnings and choose the forms applicable to this employer. Where the system finds a matching fee in supporting evidence, use the existing confirmation action to copy it to empty case fields before saving. No additional biodata upload is needed.
4. For a saved case with approved reusable templates, choose the applicable forms in **Approved blank templates**. The shared review lists each mapped value once and names the documents requiring a missing value. Complete the missing case fields once, save and generate the selection. Unmapped signer inputs stay with the signer. A warning or notice needs an explicit selection and the appropriate authority.
5. To correct a worker across future contracts, open **Edit saved worker profile** from the worker step. Save in the authorized profile editor. Return to the case and use **Refresh from saved profile**. Verify and save. The refresh replaces identity and contact details, including blanks, and preserves already agreed pay, rest days and compensation. Case edits never silently overwrite a worker profile or another employer's historical case. Reopen or reselect employer details when the saved source has changed.

## Existing implementation and changes

Phases 8–14 supplied the OCR integration, reviewed profile save, employer picker, review PDF renderer, approved blank templates, server-side generation, signing sessions and recovery. This phase keeps those paths and the existing schema.

| File | Change |
|---|---|
| `shared/contract-bindings.ts` | Central worker mapping, refresh behavior, start date validation, case input destinations and grouping of required bindings across selected documents |
| `frontend/src/pages/EditMaidProfile.tsx` | Preserve FIN, permit number and helper email on edit. Keep zero values and stop assigning two rest days when missing |
| `frontend/src/components/EmploymentContractFormPage.tsx` | Use verified worker details without cached search fallback. Add authorized profile edit and refresh actions, clear previous party fees and WP links on confirmed replacement, reuse existing case setters |
| `frontend/src/components/CaseSigning.tsx` | Select multiple templates, review common values, show missing items once, block generation until required mapped fields are available, select the new generated version |
| `functions/api/[[...path]].ts` | Return mapped saved values only for the authorized case review and compare the reviewed case fingerprint on each generation request. Keep server-side template and signing checks |
| `frontend/src/lib/contractPack.ts`, `frontend/src/lib/agreementAmounts.ts`, `frontend/src/components/ContractPackReview.tsx` | Apply current case values to linked review copies, preserve the source, reconcile shared pricing and stop on conflicting linked identifiers |
| `frontend/src/test/contract-flow.test.ts`, `frontend/src/test/smart-contracts.test.tsx` | Exercise profile preservation, repeated generation, stale review rejection, shared prompts, optional fields and multi-template submission |

No new dependency, database migration or paid service was introduced. The [earlier migration](../supabase/20261231_contract_workflow.sql) remains unapplied here.

## What populates automatically

| Source | Available destinations |
|---|---|
| Reviewed worker | Name, reference, nationality, birth date, FIN, passport, work permit number, home address, worker contact, expected salary, off days and compensation. Helper email remains available on the case. A foreign agency's phone is not assumed to be the worker's. |
| Saved employer | Name, NRIC or FIN, address, phone, email and available WP household, occupation and personal details |
| Contract | Reference, case number, contract and employment start dates, duration, conditions, agreed pay, rest days and compensation |
| Agency and case representative | Company name, licence, address, phone, representative and registration where recorded |
| Pricing | Service and placement fees, deposit, balance, documentation, medical, transport, SIP and insurance. Explicit current case charges take precedence. Verify invoice and agreement discrepancies before use. |

A destination must exist on the selected template. The system cannot infer legally required fields that the master never declared. The application continues to distinguish optional boxes and signer actions from missing required bound text. An empty date, personal ID, disputed fee, witness or event cannot be invented.

## Review template coverage

All 12 review outputs retain their existing layouts. The [mapping worksheet](contract-template-readiness.md) covers their available fields. These unsigned review outputs are separate from the approved signing library.

| Form | Examples populated where mapped | Confirm separately |
|---|---|---|
| 1 WP draft | Identities, contact and employment details, salary and placement fee | Imported declarations and choices. Without a linked original the fallback remains a summary |
| 2 FDW authorisation | Employer, worker, permit and agency | Transactions and authorizations |
| 3 Service agreement | Case, employer, agency, fees and balances | Splits, special terms and refunds |
| 4 Pricing schedule | Worker, salary and mapped fee lines | Remaining charges, options and totals |
| 6 Employment history | Identity and permit details | Employment periods and evidence |
| 7 Standard contract | Parties, permit and salary | Duties, annexes and witness roles |
| 8 Window safety | Parties, ID suffixes and personnel | Safety choices and signers |
| 9 Rest day agreement | Parties, rest days and compensation | Agreed dates and variations |
| 10 Orientation | Identity and contact details | Actual milestones and checklist |
| 11 Quit warning | Parties, address and representative | Applicability, date, acknowledgement and witness |
| 12 Handover | Case, employer and worker identity | Actual receipts and custody signatures |
| 13 Quit notice | Parties and registered representative | Notice, balance, transfer fee and witness |

## Local verification

- Isolated Edge harness used the existing document extraction and profile mapping functions, fictional files and a simulated provider. Text PDF, scanned PDF, JPG and PNG each produced 12 review PDF blobs. The image and scan fixtures used previously captured fictional OCR text. The harness corrected the passport and FIN before reuse via browser session storage. It checked worker identity, permit, salary, rest days, fee mapping and output count and size. This did not measure live OCR accuracy or permanent database persistence.
- Worker tests exercised simulated Supabase profile persistence, private files, agency checks, case changes, template approval controls, signed download and replay handling. The shared review component test submitted two templates with one reviewed revision and a single salary input. The pack suite checked page counts and supporting backgrounds. No official master was used.
- The full Vitest rerun passed **183 tests across 44 files**. The first run under concurrent build load missed the Operations Board due-date control during its wait. The rerun passed without changing that test or its timeout. The Node Telegram and BestMaid suites passed 12 tests. **195 passed in total**, preserving the 190-test baseline and adding five tests. The Worker flow now also reopens the in-progress session after the employer signature, rejects premature finalization, completes the remaining signatures and verifies signed download integrity.
- TypeScript app check passed with zero errors. Vite production build passed with CSS and chunk-size warnings. Wrangler dry run passed at 2,994.46 KiB bundled and 669.61 KiB compressed. No deployment occurred.

## Remaining limitations and release gates

- The case is a saved snapshot. Refreshing a profile is explicit to protect agreed terms. The review fingerprint checks the saved case and agency bindings, not unrelated live edits to the source profiles. A conflicting linked WP identity must be verified or unlinked before generation. Review copies preserve unchecked options and unmapped original content, which staff must inspect. Automatic generation is per selected template. A partial batch can leave successful versions while failed selections need retry.
- The shared required-field review uses approved template mappings. Review-only blank counts also include optional or conditional fields. A staff correction to an individual preview is not a permanent profile update. Use the profile or case editor to retain it.
- **0 of 12 official forms verified.** Obtain original blank versions, compare wording and layout, and resolve witness decisions on 7, 11 and 13. No template was approved. No official signing or production record was used.
- Follow [Phase 14](phase-14-staging-verification.md) before release. Verify real Make authentication, accuracy and recovery, approved Supabase migration, persistence, private storage, isolation, concurrent sessions, resource limits and the uninterrupted four-format browser workflow on authorized staging. The complete hosted business objective remains unverified.
