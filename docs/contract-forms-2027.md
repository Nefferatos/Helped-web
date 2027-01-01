## Handover template update

Cloudflare release 942b52dd-a50b-4ebe-9ece-1f5acb73eaa8 adds the navy-and-teal handover design to the editable contract pack and the authenticated handover page. The PDF uses native text and 35 widget placements. Word uses the same section labels and a two-column layout. The URL ending in /employment-contracts/{refCode}/handover-2027 reads the saved contract on every download. Employer address lines, postal code and ID reflect current contract values. Worker and case mismatches stop download. Prior copies remain snapshots and the link performs no contract writes.

16 targeted tests, TypeScript, frontend build and Wrangler dry run passed. Edge and Chrome tested a simulated employer update without refreshing the page. The deployed assets matched the local build. Edge also exercised the hosted UI with isolated authentication and fictional record responses. PDF and Word edits persisted in temporary copies. The live contract was not changed or used for the employer update test. Production verification of the previous layout is documented separately.

# Contract forms | 2027 review edition

Released 1 January 2027 on rinzinagency.com through Cloudflare Worker findmaid, version 6aef3f11-93f0-4d90-b33a-6c861a6148f0. Built with npm run frontend:build, checked with the Wrangler wrapper in dry-run mode and released with node scripts/wrangler-deploy.mjs. No database migration or production record edit.

## Staff workflow

Open the saved Employment Contract, review case, worker and employer, and choose Auto-fill all 12 documents in Contract Documents & Forms. Select the desired drafts. Use Edit fields on supporting forms for corrections before saving. Change the worker, employer or reference on the contract itself. Use Download on a generated draft, or Submit & Save and download the new file from its category. Form 12 is under Handing Taking Over Checklist and also offers Download Word draft before saving.

To retain interactive fields, download the PDF, fill it in a PDF reader and use Save As. Print to PDF can flatten fields. Changes in a downloaded copy stay local. Upload that copy separately to retain it with the case. Older uploads are unchanged. Regenerate an older flat draft to get the interactive version.

## Coverage

The 2027 review caption and case reference are printed on the generated pages. Preserved the existing review layouts and wording. No approved replacement originals were supplied. No new signing authority or legal terms are implied.

| Form | Output |
|---|---|
| 1 WP draft application | Editable linked draft or editable generated case summary |
| 2 FDW authorisation | Editable PDF |
| 3 Service agreement | Editable PDF |
| 4 Pricing schedule | Editable PDF |
| 6 Employment history | Editable PDF |
| 7 Standard employment contract | Editable PDF |
| 8 Window cleaning safety | Editable PDF |
| 9 Rest day agreement | Editable PDF |
| 10 Orientation checklist | Editable PDF |
| 11 Quit warning | Editable PDF |
| 12 Handover | Editable PDF and separate Word review export |
| 13 Quit notice | Editable PDF |

The supplied No. 5 file, biodata and salary workbook are outside this 12-form generator. The PDF backgrounds remain fixed. Dates use editable text, mapped checkboxes are interactive, derived values can be locked and signatures are not recreated. The Word copy is a working document, not a layout replica.

## Implementation

- frontend/src/components/ContractPackReview.tsx generates, names, downloads and saves editable drafts and provides Word export.
- frontend/src/components/EmploymentContractFormPage.tsx associates new copies with categories and provides direct saved downloads with inline errors.
- frontend/src/lib/contractPack.ts and workPermitDraftPdf.ts create fields, constrain case identity and mark the edition.
- frontend/src/lib/contractPermit.ts fixes the edition and filename at generation, including the requested spelling Handover from.
- frontend/src/lib/employerPdf.ts validates fetched PDFs, retains the original bytes for download and ZIP and opens a PDF print frame.
- frontend/src/lib/scanAgreement.ts excludes generated service agreement names from fee extraction. A manual upload using that exact generated name pattern is also excluded.
- frontend/src/lib/handoverWord.ts creates the editable Word draft.
- frontend/src/test/contract-pack.test.ts covers editing, signing exclusions, filename and identity checks.

## Validation and limits

TypeScript, frontend build and Worker dry run passed. Vitest passed 188 of 189 on the full run. The referral-page timeout passed on an isolated rerun of both tests in that file. All 12 Node tests passed.

The local application and hosted frontend were exercised with fictional existing records and intercepted API and storage calls. Anonymous hosted template requests returned 401, so the hosted browser checks used the matching build's template assets. The tests covered save, reload, category matching, byte-for-byte downloads, invalid file rejection, print frame navigation, retry and historical upload retention. PDF checks used PyMuPDF to change a text field in each file, save, close and reopen, plus a handover checkbox. DOCX checks covered archive and XML content only. No physical print, Acrobat desktop, Word desktop or live authenticated record and storage test. The release is deployed, with authenticated end-to-end verification still outstanding.
