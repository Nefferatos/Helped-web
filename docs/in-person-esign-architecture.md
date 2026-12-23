# In-person e-signature implementation

## Existing contract flow

`frontend/src/components/EmploymentContractFormPage.tsx` edits the agency contract data and stores uploaded document references through `POST /api/employers`. Contract PDFs are uploaded through `POST /api/employer-files` into private Supabase Storage. Helped-web does not generate the employment contract PDF.

Existing remote signing is preserved. Its UI posts to `POST /api/employer-signing-requests`, the Worker sends a Resend link, `frontend/src/pages/PublicSigningPage.tsx` uses OTP/portal identity, and `functions/api/esignature-pdf.ts:createSignedPdf` appends a certificate page. Remote helper signing remains rejected.

## New in-person path

`InPersonTemplateEditor.tsx` previews a staff-authorized uploaded PDF, lets staff add, drag, resize, remove, and mark template fields, and stores normalized page coordinates. Saving calls `POST /api/in-person-signing/templates`; a different authorized staff account must approve the pending mapping with `POST /api/in-person-signing/templates/:templateId/approve`. Template source PDFs are hashed at save and approval.

The placement validator lives in `shared/in-person-esignature.ts`. It checks field IDs, page bounds, coordinate bounds, and presence of a required signature field. The Worker verifies that the PDF belongs to the agency contract and verifies its SHA-256 again at approval, session start, signature submission, and finalization.

The separate `InPersonSigningPanel.tsx` lists selected PDFs, filters for approved mappings, requires a staff content-review confirmation, previews each complete PDF, and walks required signer roles through per-document consent, identity-check confirmation, and drawn or typed signatures. It does not use email, Resend, public tokens, or OTP. The existing Worker legal gate is checked at session creation, signature submission, and finalization; missing or invalid values remain disabled.

Worker endpoints:

- `GET /api/in-person-signing/templates`
- `POST /api/in-person-signing/templates`
- `POST /api/in-person-signing/templates/:templateId/approve`
- `POST /api/in-person-signing/sessions`
- `GET /api/in-person-signing/sessions/:sessionId`
- `GET /api/in-person-signing/sessions?contractRefCode=...`
- `POST /api/in-person-signing/sessions/:sessionId/signatures`
- `POST /api/in-person-signing/sessions/:sessionId/finalize`
- `GET /api/in-person-signing/sessions/:sessionId/download`

Every route requires authenticated agency staff. Contract and template queries are scoped by agency ID, private file references are checked against the current agency, and final downloads recalculate and compare the stored final PDF hash. Identity records contain the check method/result and verifying staff, without an ID number. Signature rows have a unique session/role constraint. Session idempotency keys are unique per agency. Finalization claims the session by conditional status update to reject concurrent attempts; a stale claim can be retried after five minutes.

`supabase/20261224_in_person_esignature.sql` adds template versions, signing sessions, signer evidence, and audit tables with service-role-only RLS. Approved template versions, completed sessions, signatures, and audit events have mutation guards. The migration has not been applied to any database.

`createMappedInPersonSignedPdf` embeds mapped signatures, names, dates, required text values, and checkboxes into the original PDF and appends an in-person audit page. It rejects pages with non-zero rotation instead of guessing how to transform field and text orientation. Normalize rotated PDFs before mapping for now.

## Important current limits

- The migration and new API paths have not been integration-tested against a local/staging Supabase instance. No such isolated database is configured in the workspace context, so the migration was not applied and no real or production data was accessed.
- The sample PDFs requested for the original prompt were not generated. They must be created through a real isolated Supabase-backed session to exercise the actual route and private storage path.
- Template creation records a new version, and approval is separated from creation. The interface does not yet provide a workflow to edit an existing draft in place; create a new version instead.
- Rotation is safely blocked during PDF finalization and needs a reviewed coordinate/orientation transform before rotated templates can be approved for production use.
- Template validation is limited to configured field mappings. Flattened/scanned contract body content is not automatically validated; staff content-review confirmation is required by default.
- The legal wording and this implementation require agency legal review. Production stays disabled in `wrangler.toml`.

## Local checks

Run the focused regression tests:

```powershell
npm test --prefix frontend -- --run src/test/esignature.test.ts src/test/esignature-worker-routes.test.ts src/test/esignature-route-flow.test.ts
```

On this Windows environment, SWC's native package fails to use the sandbox cache because the process cannot validate the user cache ACL. Focused signing tests and the production frontend build passed when run with user-level access. `frontend/src/test/setup.ts` includes a test-only in-memory `localStorage` fallback for Node 26/jsdom. The full suite is being rerun after that fix. Frontend TypeScript checking passed with `frontend/node_modules/.bin/tsc.cmd -p frontend/tsconfig.json --noEmit`.
