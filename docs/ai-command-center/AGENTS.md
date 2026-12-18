# Command Center Agent Registry

This is the routing registry for the six specialized agents exposed by the planner API. These registered specialists remain planning-only; they are separate from `/api/ai/command-center/chat`, which receives a bounded agency-scoped website data snapshot and may propose actions from a separate server-side API allowlist. The chat validates proposals, and staff must approve each proposed change before the frontend calls the existing authenticated website API. This does not grant arbitrary SQL, URL, table, or method access.

All agency-assistant chat, including ordinary questions, uses the dedicated `MAKE_AI_COMMAND_CENTER_WEBHOOK_URL` Make AI Agent scenario. The Worker supplies bounded conversation history, the current page, and agency-scoped records when relevant. The same Make gateway is preferred for the employer receptionist, public website receptionist, and FDW application-form chatbot; each channel still uses its own authenticated Worker route, prompt, and audience-approved context. Public and applicant channels never receive staff credentials or agency operational records, and channel replies do not gain website-action permissions. Dedicated channel webhooks remain fallbacks for deployments that have not configured the Command Center gateway. The staff assistant does not switch to a direct model API if Make is unavailable; it returns a visible error instead. General knowledge and current-events answers must not claim live verification unless the Make scenario actually supplies and cites current sources. Make proposals remain subject to the Worker action allowlist, agency scope checks, and explicit staff confirmation.

| Agent ID | Scope | Routing examples | Current execution state |
|---|---|---|---|
| `applicant_agent` | Applicant and recruitment intelligence | Applicant search, profile summary, missing information, screening summary | Planner may assign; no new Command Center tools execute. Existing ATS workflows remain authoritative. |
| `employer_agent` | Employer requirements and support | Employer search, requirement summary, follow-up draft, matching request | Planner may assign; no cross-employer disclosure. Existing portal authorization remains authoritative. |
| `marketing_agent` | Campaign preparation and audience eligibility | Draft copy, consent-aware audience preparation, preview | Planner may assign; no broadcast is sent. Existing consent/opt-out campaign routes remain authoritative. |
| `operations_agent` | Placements, arrivals, contractors, and tasks | Arrival status, incomplete tasks, daily operational summary | Planner may assign; live facts require later scoped tools. |
| `interview_agent` | Interview coordination | Interview status, schedule preparation, notification drafts | Planner may assign; bookings are not created or modified. |
| `analytics_agent` | Management reporting | Applicant, employer, interview, campaign, automation, and operations reports | Planner may assign; no statistics are generated until connected to authorized records. |

## Planner contract

The Worker accepts only these IDs in structured model output. It rejects unknown agent IDs, missing task/reason text, more than six steps, and dependencies that refer to the same or a future step. The plan contains an intent type, summary, ordered steps, approval-required flag, and optional clarification question.

The planner returns a draft and records `executed: false`. `GET /api/ai-command-center/agents` lists static agent configuration with `planning_only` status and each agent's registered read-only tools. It does not manufacture availability, recent activity, or execution history. An agent ID is a routing label, not a permission grant. `GET /api/ai-command-center/tools` returns the server-side allowlist; `POST /api/ai-command-center/tools/:toolName/execute` validates and dispatches a registered read-only tool under authenticated agency scope. The only registered planner tool is `search_approved_knowledge`; it does not search applicant or employer records. Operational reads and writes in the chat use distinct authenticated Worker paths. Chat context is bounded, and uploaded applicant document contents are not read. External messaging and other supported changes depend on the existing website authorization and still require staff confirmation in chat.

The staff chat may include sensitive structured fields from exactly one applicant or maid record only when the authenticated staff member explicitly asks for private details and supplies an exact name, application code, or maid reference. The Worker enforces agency scope, omits applicant access tokens, includes only the uniquely matched record, and logs agency/admin/record identifiers without logging personal content. The model is instructed to answer only the requested field and not make medical, identity, legal eligibility, or hiring decisions. Uploaded passport, work-permit, medical, and other file contents remain excluded from chat; staff must use the secure document review workflow. This on-demand record context is still subject to the agency's approved data-processing controls for the configured AI provider.

## Read-only automation diagnostics

When staff ask about automations, the authenticated Command Center can include the signed-in agency's recent Worker webhook-delivery metadata and live status for the website's registered Make scenario IDs. Worker delivery history is limited to the last seven days and excludes request payloads, event IDs, raw error text, secrets, and client contact details. Make checks request only scenario status/count metadata and limited recent failed-run metadata. They are read-only and do not inspect connections or execution data bundles.

Configure these as server-side Cloudflare Worker variables/secrets:

- `MAKE_API_BASE_URL`: the Make region API base, such as `https://eu1.make.com/api/v2`.
- `MAKE_API_TEAM_ID`: the numeric team ID containing the tracked scenarios.
- `MAKE_API_TOKEN`: a Make API token with the read-only `scenarios:read` scope, stored as a Worker secret.

If these values are missing or invalid, or the Make API cannot be reached, live scenario health is reported as unavailable; the assistant must not infer that a scenario is healthy from webhook configuration or old screenshots. A successful webhook response confirms only the HTTP handoff, not successful completion of the full Make scenario. Never paste the API token into chat or include it in prompts.
