# AI Command Center Architecture

## Target architecture

```mermaid
flowchart TD
  UI[Protected agency dashboard] --> API[Authoritative server API]
  API --> Auth[Supabase Auth and agency role checks]
  API --> Planner[Central planner and six scoped agents]
  Planner --> Data[Authorized live operational queries]
  Planner --> RAG[Agency policy retrieval]
  Planner --> Registry[Allowlisted typed tools]
  Registry --> Actions[(Commands and proposed actions)]
  Actions --> Approval[Owner approval bound to payload hash]
  Approval --> Gateway[Backend execution gate]
  Gateway --> Make[Dedicated Make scenarios]
  Make --> Callback[Signed, idempotent callback]
  Callback --> Ledger[(Execution and audit records)]
  Ledger --> UI
```

The dashboard must be an additional orchestration layer over existing agency features. Existing chatbot, ATS, operations, campaigns, and interview routes remain in place. During implementation, select either the Cloudflare Worker or Express service as the authoritative command API after confirming production deployment ownership; do not create competing orchestrators.

The Cloudflare Worker is selected for command planning because it serves the deployed dashboard and already has agency admin authentication, Workers AI, Supabase service-role access, and the RAG retrieval path. The Express service retains its Phase 3 approval and callback foundation; it does not plan commands.

The six agent definitions are static, server-side routing configurations. The planner validates each selected ID against the registry. The protected agent catalog reports planning-only status. Phase 7 adds one separately callable read-only policy knowledge tool; it does not connect operational records, write actions, or execution history.

Execution monitoring uses an authenticated Express server-sent event endpoint that reads minimal status rows under the owner’s agency scope. The browser does not subscribe to Supabase tables; Command Center tables remain service-role-only. The stream revalidates the owner session periodically and has a bounded lifetime.

## Current portal query and maid-edit behavior

The checked-in agency chat route is the Cloudflare Worker endpoint `POST /api/ai/command-center/chat`. Agency questions are routed to authenticated, agency-scoped records; casual chat can use the compact provider path. Maid counts and roster follow-ups use deterministic matching against recorded birthplace, agency origin category, and exact reference-code tokens, rather than substring matches in a maid's name. Specific profile questions should use the current `maidCatalog`; private fields are included only for an explicitly identified profile and a request that needs those fields.

Maid edits use the existing authenticated `PUT /api/maids/{referenceCode}` endpoint only after an in-chat confirmation. The Command Center sends a validated `{ updates: { ... } }` partial payload; the Worker loads the current record for the signed-in agency, merges requested fields while preserving unrelated values, then applies the normal profile validation and persistence path. The chat editor excludes reference/agency IDs, visibility, photos, videos, and employment-history replacement. Visibility has its own action. Repository support does not prove that the production Worker, provider, or database is configured or deployed with these changes.

## Agency portal coverage and data limits

`shared/agencyDashboard.ts` is the Command Center's navigation/workflow catalog for the protected agency routes in `frontend/src/App.tsx`. Keep it in sync when agency routes change. The assistant receives this catalog for navigation and page guidance, but that is not unrestricted browser or UI access and does not mean every page's live screen state is included in every request.

The Worker supplies authenticated agency-scoped records for the matching question. The complete compact maid roster is available for profile/count questions; applicant, enquiry, request, contract, employer, operations, chat, referral, and campaign sections use their documented record limits and coverage indicators. Finance, price-plan, work-permit, referral-conversation, and calendar/interview data are loaded only for relevant questions. Lists and source APIs may be capped; the assistant must report those limits rather than claim an exhaustive result. Applicant and work-permit document contents, private storage paths, and arbitrary page state are not sent to the model. A failed or unconfigured source must be described as unavailable, never as an empty collection.

## Data boundaries

- Live applicant, employer, campaign, interview, matching, arrival, and task facts come from their authorized source records.
- Initial vector retrieval is limited to approved agency policies and procedures. Personal operational records are not copied into a global vector index.
- Tools are explicit allowlisted server functions. Model output can propose a call but cannot authorize access or execution.
- Sensitive operations are stored as proposed actions, reviewed against the exact payload hash, and reauthorized at the execution gateway.
- Make is a third-party execution layer. A webhook response is not evidence of message delivery; per-recipient results and authenticated callbacks are required.

## Command lifecycle

Commands/actions use the states `draft`, `planning`, `awaiting_approval`, `approved`, `rejected`, `queued`, `running`, `succeeded`, `partially_succeeded`, `failed`, `cancelled`, and `expired`. Execution rows additionally support `unknown` to represent an uncertain provider outcome. The backend must implement legal transitions and reconcile `unknown` executions before any retry.

## Phase 2 schema decisions

The additive migration `supabase/20261120_ai_command_center_foundation.sql` introduces command/action/approval/execution records, a disabled-by-default tool registry, and ingestion job tracking. It does not recreate `ai_conversations`, `ai_messages`, or legacy `ai_agent_*` tables because the repository references these but does not include their actual DDL. Existing `ai_sessions`, `ai_actions`, knowledge tables, campaign tables, and outbox remain untouched. All new tables are service-role-only until dedicated read APIs and a reviewed RLS policy are implemented.

This is a proposed migration artifact. It has not been applied to Supabase; confirm the live schema before application.
