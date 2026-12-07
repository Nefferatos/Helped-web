# Agency page and Postgres audit

Date: 2026-12-07

## Scope

Reviewed the Agency portal login at `/agency`, the public agency detail data flow, the agency authentication API, Postgres connection selection, and the supplied local server logs. This is a targeted reliability audit of the reported page and its database dependency, not a line-by-line audit of every unrelated site feature.

## Findings

### Critical: the configured Postgres credential is rejected

The local `server.log` repeatedly records PostgreSQL SQLSTATE `28P01` (`password authentication failed`) while connecting through `DATABASE_URL`. Both connection attempts in the log fail authentication. The app then enters local-store degraded mode. This is an environment credential problem; application code cannot recover the correct database password. Update the runtime `DATABASE_URL` with the current database password (URL-encode reserved characters), then restart/redeploy and verify the connection succeeds. Do not put the credential in source control or share it in chat.

### High: database-backed flows fail while the app claims to be healthy

`/api/health` reports that the server is running without checking Postgres. This can make an app with unavailable SQL look healthy to operators. SQL-dependent actions such as registering agency admins and synchronizing records can then fail or leave SQL and local-store data out of sync. The Agency login can still work when the admin is already present in the local store, so login behavior alone does not prove Postgres is healthy.

### Medium: configured URL failure caused an unrelated localhost retry

The pool builder added `DB_*` localhost defaults even when `DATABASE_URL` was configured. A failed Supabase connection therefore generated a second, unrelated authentication failure and obscured the actual cause. The connection selection now uses `DB_*` only when no `DATABASE_URL` is configured.

### Medium: the public agency detail loader has a broad failure boundary

`AgencyDetailsPage` loads agency information, company profile, and maid listings together. A failure of one required request reports the entire agency detail page as failed. This is separate from the `/agency` sign-in screen, but it can present a similar unavailable experience. The page currently provides no inline retry control.

### High: a maid profile can remain on its loading screen indefinitely

The live screenshot at `/maids/IND-DAR-MEE-9941` shows the shared site header, including the Agency navigation link, and a maid-profile loading message. `PublicMaidProfile` previously waited without a deadline for Supabase session refresh and for both the maid and company API requests. A stalled auth refresh or the optional company request could therefore leave the main profile loading forever. The Agency header item is shared navigation and is expected on this page; it is not the source of the loading state.

The same screenshot shows an authenticated employer account, but the loading and unavailable branches always rendered `PublicSiteNavbar`; only the completed-profile branch selected `ClientPortalNavbar` for signed-in employers. Those branches now use the same authenticated-header selection.

## Remediation made

- Updated `backend/src/db.ts` to stop attempting unrelated `DB_*` localhost defaults after a configured `DATABASE_URL` fails.
- Updated `frontend/src/pages/PublicMaidProfile.tsx` to continue after a slow auth refresh, fetch supplementary company details independently, and cap the maid request at 15 seconds.
- Updated the loading and unavailable states to select the employer portal header for authenticated employers.

## Required operational follow-up

- Refresh the configured Postgres password in the runtime environment and redeploy/restart.
- Confirm startup logs say the database connected using `DATABASE_URL`, then check an SQL-backed flow such as agency admin registration or profile persistence.
- Consider adding a database readiness check distinct from `/api/health` so monitoring distinguishes “HTTP process running” from “database ready.”

## Limitations

The supplied log is historical and the current production runtime was not available to query. This audit establishes what the checked-in code and log show; it does not claim the live site is currently fixed.
