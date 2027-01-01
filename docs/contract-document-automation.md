# Employment Contract document automation

The initial implementation and tests used isolated fixtures. See the production release entry below for subsequent deployment checks.

## Staff workflow

1. Choose the worker and employer in Employment Contracts. The existing authenticated pickers load the saved profile and household. Confirm the shared information, case and employment terms. The contract is a snapshot, so a later profile change does not silently renegotiate terms.
2. In Documents, use **On save** to choose applicable forms. All 12 start enabled for the agency with the existing review feature. Disable conditional documents that do not apply. In particular, generation of a quit notice is not authorization to serve one.
3. Save from any step. The browser prepares the current information once, renders changed documents one at a time and uploads new private copies. The case save records the revisions and failures. Leave the tab open until saving finishes. Review the date and status of each row before relying on an earlier copy.
4. Edit shared information on the contract. Use Edit on a supporting document for an exception. Apply the preview changes, then save. An override wins over the current mapped value and flags a conflict if that underlying value changes. Reset it to use the contract again. Identity fields stay central. Use the existing WP editor for WP-specific changes. Externally edited PDFs must be uploaded separately.
5. Use Regenerate to force a new revision. The next normal save retries failed documents. Failed updates keep the previous file available. Uploaded originals and version history remain separate from the current draft list. ZIP preserves individual files. Printing is for paper copies.
6. Select signing rows only where an independently approved reusable master matches the title or category exactly. Resolve draft overrides first. Review the shared fields and signer mapping in In-person signing, generate the selected approved copies, verify the exact documents, then collect signatures. Draft PDFs themselves remain unsigned review samples. Only the existing protected signing workflow may finalize them.

## Editing a saved PDF on the contract

1. Save any outstanding shared changes first. In Contract Documents & Forms, find the PDF in its category and click **Edit Fillable** between View and Download. Only saved contracts with the existing agency access and supported PDF categories expose this option.
2. Edit text and ticks directly on the page. Use Next page and Previous page on multipage forms. View original shows the starting PDF. Return to editing before continuing.
3. Choose **Save new revision**. A separate PDF named with the form title, case reference and fillable revision number appears in the same category. The original, automatic drafts, existing signing requests and shared contract details remain separate. Reopen the latest revision to continue working on that copy. Changes to shared information still belong on the contract.
4. Flattened or unsupported copies with no editable fields offer a new unsigned template populated from the current contract. This cannot recover handwriting, signatures or old PDF values from the flattened copy. Check the new content before saving. Digitally signed PDFs are excluded. A revision does not approve a template or transfer signature authorization.

## Agency templates

In Employment Contracts, open Contract Documents & Forms and expand **Agency templates**. Select the form and use Download blank, Download filled, or Add to contract. Save the contract after adding the copy. A template copy is an independent snapshot. Use the automatic draft list for synchronized revisions. The automatic set remains 12 documents.

- No. 1 uses the supplied WP artwork with the fixed labels, without sample answers, signatures or stamps. No. 5 uses the two-page Vintage Maid insurance proposal, with plan, period, bond and signing choices left for staff. No. 12 offers the original handover layout alongside the existing redesigned automatic version.
- The other matching PDFs reuse the existing cleaned review layouts and mappings. No. 6 uses the existing history form. Check employment periods against verified records. No. 13 uses the existing quit notice because this batch did not include a replacement.
- Biodata uses the existing worker profile renderer. Select a saved worker first. The blank version contains four reference pages. The profile export includes the agency contact sheet. Contract copies omit the import payload and private introduction. Correct the saved profile and export again to change this PDF.
- The editable Excel schedule reconstructs the 24 payment rows from the first worksheet in XLSX format. Review partial months, dates, repayments, allowances and any other adjustments. No loan amount, term or payment date is assumed. Other worksheets in the source workbook are excluded.
- For the 13 numbered PDF templates, change individual values using a compatible PDF viewer or Edit Fillable after saving. The blank slots do not grant signature authorization. No customer's PDF is an approved signing master.

## Template audit

The percentages describe mapped review fields, not legal completeness. Required signing bindings, positions and parties are controlled by authorized signing master records. See [the original checklist](contract-template-readiness.md). No official approvals were supplied for this release. No form is automatically marked approved.

| Form | Generation | Principal inputs and remaining checks |
|---|---|---|
| 1 WP application | Linked editable export or native WP review | Employer, worker, ID, passport, date of birth and salary. Verify application type and declarations. |
| 2 FDW authorisation | Existing PDF layout and editable fields | Employer, worker, contact, agency and IDs. Verify transaction and optional second worker. |
| 3 Service agreement | Existing PDF layout and editable fields | Agency, employer, address, date and charges. Check exceptions, periods, refund and payment terms. |
| 4 Pricing schedule | Existing PDF layout and editable fields | Worker, employer, salary, passport and itemized fees. Check unmatched charges. |
| 6 Employment history | Existing PDF layout and editable fields | Worker identity, date of birth, nationality. Check source evidence and history periods. |
| 7 Employment contract | Existing PDF layout and editable fields | Parties, salary, address and agency. Verify duties, accommodation and witness rules. |
| 8 Window safety | Existing PDF layout and editable fields | Parties, agency representative and identifiers. Confirm safety choices. |
| 9 Rest days | Existing PDF layout and editable fields | Parties, rest days and compensation. Confirm alternatives. |
| 10 Orientation | Existing PDF layout and editable fields | Parties, nationality, address and worker identifiers. Check actual event dates and checklist. |
| 11 Quit warning | Existing PDF layout and editable fields | Parties, employer address, representative. Confirm applicability, date and witness conditions. |
| 12 Handover | Native editable PDF and Word | Parties, passport, ID and address lines. Confirm placement, checklist and receipts. |
| 13 Quit notice | Existing PDF layout and editable fields | Parties, employer address, personnel. Confirm applicability, date, balances and witness conditions. |

Shared placeholder values use the existing contract bindings. Examples include {{maid_name}}, {{maid_nationality}}, {{passport_number}}, {{employer_name}}, {{employer_address}}, {{monthly_salary}}, {{rest_days}}, {{agency_name}}, {{agency_license}}, {{contract_date}} and {{commencement_date}}. Use them in text overrides on supporting forms. No placeholder adds a new legal field or changes the official background.

## Implementation

- EmploymentContractFormPage.tsx handles save, the generation progress overlay, scoped cache, retries, dirty state and attachment history. ContractDraftManager.tsx lists coverage, revisions, recovery actions and signing selection. ContractPackReview.tsx remains the optional preview and document edit panel. CaseSigning.tsx bridges approved mappings and handles the existing in-person flow.
- prepareContract.ts shares WP, agency, invoice and fee preparation. contractAutomation.ts handles the per-document inputs, SHA-256 comparison, overrides, status, immutable version filenames and upload reuse. contractPack.ts, scanAgreement.ts and HandoverDownload.tsx integrate the same values and keep saved reviews out of fee extraction.
- The Worker in functions/api/[[...path]].ts checks agency ownership and routes automated normalized saves to the new transactional wrapper. The state is stored under agency.documentAutomation in the existing employer JSON. No new table or ORM is required. The repository uses React/Vite, React Router and a Cloudflare Worker with Supabase REST/RPC for this path. There is no Next.js App Router or Prisma rewrite.
- Tests in contract-automation.test.ts and contract-flow.test.ts add checks for change detection, overrides, partial failure, retry, private file scope and signed revision integrity.

## Release checklist

- Apply [20270101_contract_draft_revision.sql](../supabase/20270101_contract_draft_revision.sql) after the 20261218 fast-save migration in an approved isolated environment. Confirm the normalized storage configuration, service-role-only RPC grant and private bucket policies. Verify duplicate case references against agency practice.
- Exercise two simultaneous staff saves, interrupted uploads, reload, missing fields, signing, archive and cross-agency denial with staging accounts. The normalized RPC serializes versioned commits. The older non-normalized fallback has a best-effort revision check only. Roll out the client and Worker together. Legacy writers do not participate in the version protocol.
- No new service or paid infrastructure. Rendering runs in the browser. Each private upload is a separate authenticated request. The Worker still handles and buffers an individual file. Validate CPU, memory, request limits, session lifetime and large documents on hosted Cloudflare. Uncommitted uploads may need reconciliation after a tab closes, a save conflict, or a lost upload response. Reuse of staged uploads is scoped to the open form.
- Check approved originals, template names, signer roles, evidence-only documents, conditional forms and manual witness decisions before release. Increment the template edition when layout, rules or mapping changes invalidate existing drafts. Verify every revision against the current contract. The authenticated standalone handover remains read-only.
- Require explicit deployment approval. No production rollout is authorized by this document.

## Local verification with fictional data

- Smart Autofill harness exercised text PDF, scanned PDF, JPG and PNG inputs with simulated extraction responses. A scanned passport correction was included. A mapped fictional profile was used for the browser creation check. Profile persistence was tested separately with the Worker fixture. This does not verify a hosted OCR provider.
- The built app ran in headless Microsoft Edge against isolated HTTP fixtures and an embedded PostgreSQL database (PGlite). The database executed the fast-save migration and revision wrapper. Selecting the saved worker and employer, setting salary to 755 and clicking Save Contract produced 12 attachments on the new record without clicking Auto-fill or invoking OCR. A second creation with the same case reference was rejected.
- On a separate existing fictional case, Save produced 12 PDFs alongside a manual attachment. Two fictional approved mappings were selected from the new dashboard and prepared for in-person signing through simulated signing endpoints. This caught a bug where publishing the saved file list immediately marked the case dirty. The corrected build passed without a refresh.
- Reload and unchanged save added no uploads. Changing salary from 700 to 800 revised only forms 1, 4 and 7. The downloaded form 7 contained 800 in its editable salary field. A document-only override of 820 persisted after the contract salary changed to 900 and the conflict warning survived reload. An agency mismatch was rejected. Of two submissions with the same predecessor token, exactly one committed. PGlite serializes queries, so this exercises stale-write rejection, not hosted multi-connection contention.
- Separate Worker tests with simulated Supabase exercised approval separation, incomplete and duplicate session rejection, three-party signatures, recovery, finalization, download and integrity checking. A salary revision produced a new file and the previous signed PDF was byte-for-byte unchanged. A different agency could not retrieve it. Draft tests cover failed uploads, disabled forms, retries, staged reuse and resetting overrides.
- The browser selection check and Worker signing checks are separate. A continuous hosted run from real OCR to signing multiple official forms is outstanding. Live Make, Supabase, Cloudflare performance and production storage were not exercised. No real documents were signed.

### Final checks

| Check | Local result |
|---|---|
| Vitest | 195 passed across 45 files |
| Node test runner | 12 passed across Telegram and BestMaid tests |
| TypeScript application check | Passed with no diagnostics |
| Frontend production build | Passed with bundle-size and CSS warnings |
| Wrangler dry run | Passed, Worker bundle 2996.48 KiB, gzip 670.10 KiB |

**Pre-deployment assessment (NO-GO at the time of local testing).** Apply the migration in authorized staging, complete hosted integration, concurrency and performance checks, and obtain the required master and witness approvals before release. No production changes were made.


## Production release on 1 January 2027

Following explicit deployment authorization, Cloudflare published Worker version `c9b09750-40b5-446e-a652-1be169237350` to rinzinagency.com and www.rinzinagency.com. The production Supabase service-role schema exposed both save functions with the expected arguments. No production contract was saved as part of verification.

The [Employment Contracts page](https://rinzinagency.com/agencyadmin/employment-contracts) returned HTTP 200. SHA-256 comparisons of the live entry script and EmploymentContractFormPage bundle matched the tested build. Anonymous requests to the employer and in-person template APIs returned HTTP 401.

Authenticated production saves, private file retrieval, live OCR, multi-party signing and hosted load remain unverified. The deployment grants no template approvals. Existing case 6690 was left untouched.

## Edit Fillable release

Cloudflare version `cfac4e25-3858-4384-8493-c97219b94538` includes the restored category list and direct Work Permit PDF editor. The application entry, contract page, contract editor and WP editor bundles on rinzinagency.com matched the tested build. Unauthenticated document, employer and signing template reads returned HTTP 401. No new migration was required.

Local verification passed 196 Vitest tests, application type checking and the production build. Edge with fictional data opened all 12 editable PDFs, navigated multipage documents, saved and reopened handover text and checkbox changes after reload and confirmed the flattened-copy prompt. Native PDF tests covered edit and reopen for all 12 forms. Production records were not modified to test authenticated saving.

## Agency template menu release

Cloudflare version `83770901-c999-475c-95cd-20cf8efb1cb9` published the menu to both domains. The live application entry and contracts script matched the local build. Requests without a session to the new WP and insurance page assets returned 401. No live case was saved during verification.

Local checks passed 198 tests across 46 suites, application TypeScript and the production build. Edge with fictional data downloaded all 15 blank and filled choices, attached the three optional documents to a test case, saved, refreshed and opened the insurance editor. The [blank archive](../output/agency-templates/Agency-blank-templates.zip) contains 14 PDFs and one XLSX file. All 472 PDF widgets were empty or off. Hosted signed-in downloads and persistence remain unverified.
