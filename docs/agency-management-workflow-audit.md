# Agency management workflow audit

## Repository architecture

- Frontend: Vite, React, TypeScript, React Router and Tailwind in `frontend/`.
- API: Cloudflare Worker using Hono in `functions/api/[[...path]].ts`.
- Persisted application records: Supabase Postgres and private Supabase Storage, with the existing `app_data` and KV compatibility paths.
- PDF tooling already present: `pdf-lib`, `jspdf`, and `html2canvas`.
- There is no Next.js app in this repository.

## Existing modules

| Area | Existing implementation | Current connection |
| --- | --- | --- |
| Employer and placement contracts | `frontend/src/pages/EmploymentContracts.tsx`, `frontend/src/components/EmploymentContractFormPage.tsx` | Employer and maid details, contract snapshots and uploaded document references live in the existing employer record. |
| Contract documents | `EmploymentContractFormPage.tsx`, `frontend/src/lib/employerPdf.ts` | Supports document upload, view, print, download, merge and email sharing through the current backend. |
| Remote employer and helper e-sign | Worker `/api/employer-signing-requests` routes and public signing pages | Requires an approved exact-PDF field mapping, sends the private link through WaSender, verifies each signer by email OTP, applies saved signature/name/date coordinates to the final PDF, and exposes request status and signed-PDF download in the contract page. Employer WhatsApp uses the contract mobile number; helper WhatsApp uses the saved helper WhatsApp/contact number. WaSender API acceptance is not a delivery receipt. |
| In-person e-sign | Worker `/api/in-person-signing/*` routes and `functions/api/esignature-pdf.ts` | Uses approved exact-PDF mappings, staff-supervised identity check, consent, signatures and final PDF generation. |
| Template mapping | `frontend/src/components/InPersonTemplateEditor.tsx`; now exposed in Settings by `ContractSignatureMappingSettings.tsx` | Versioned, exact-source and approval-controlled. |
| Quotation, invoice, payment and receipt | Newly added finance page, Worker APIs and migration in this branch | The previous repository had no corresponding finance pages, finance API routes, or finance tables. New schema is not applied. |
| Email and WhatsApp | Existing employer document email route; manual `mailto:` and WhatsApp utilities in the app | The finance page opens manual drafts and explicitly does not claim delivery or attachment. Existing WhatsApp broadcast is not a private document-sharing workflow. |

## Existing e-sign data and API

The employer remote-sign migration adds `signing_requests`, `signing_request_documents`, `signing_request_signers`, `signature_submissions`, and `signing_audit_events` with service-role-only RLS policies and RPCs for request creation, OTP verification, signature submission, revocation and finalization.

The in-person migration adds `in_person_signing_templates`, `in_person_signing_sessions`, `in_person_signature_records`, and `in_person_signing_audit_events`. Worker routes cover template list/create/approval, session create/read, signature submit, finalization and signed-PDF download. The legal-review flag is enforced in the Worker.

## Bestmaid reference status

The requested Bestmaid backend page was inaccessible during the previous inspection. No screenshots or recording were supplied. This repository work follows the written requirements and existing Helped-web patterns; it does not claim to reproduce an observed Bestmaid workflow.

## Finance work added in this branch

- Integer-cent and basis-point calculations with validation in `shared/agency-finance.ts`.
- An additive schema in `supabase/20261223000100_financial_management.sql` for agency-scoped fee categories, quotations, invoices, payments, receipts, sequences and audit events.
- Database functions for quotation creation/issue/acceptance, accepted-quotation conversion, direct invoice creation, and atomic payment plus receipt creation.
- Authenticated Worker routes under `/api/agency-finance/*` with agency IDs taken from the authenticated admin context.
- A compact Quotation & Payments page with placement selection, quotation and direct invoice creation, issue/accept/convert actions, manual payment recording, admin-only refund/reversal controls, receipt history, search/status filters, basic PDF downloads and manual email/WhatsApp drafts.

## Not yet verified or implemented

- No isolated Supabase/Postgres service is installed or running on this workstation. `supabase/config.toml` is also absent. The finance migration has not been applied or syntax-checked by PostgreSQL.
- No end-to-end database test has exercised quote conversion, concurrent duplicate payments, balances or receipt generation.
- Draft editing, credit balances, quotation cancellation/rejection, invoice void workflows, full date filters, pagination and detailed financial audit views are not complete. Refund/reversal RPC and admin UI are implemented in code but not database-tested.
- Finance PDFs do not yet have the complete layout/preview/print and document-history coverage described in the brief.
- Generated financial documents link to the same employer contract reference in finance records, but are not automatically stored in Contract Documents & Forms.
- Screenshots and sample PDFs were not generated because the isolated database and complete workflow are unavailable.
- The local Worker configuration currently sets `ESIGN_LEGAL_REVIEW_APPROVED=true`. This source audit does not verify the live production Worker configuration.
