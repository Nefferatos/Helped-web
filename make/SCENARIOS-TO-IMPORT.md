# Helped Make scenarios to import

Import each JSON file as its own Make scenario. Do not combine webhook-triggered scenarios with scheduled monitoring: each webhook needs its own URL, while the health check needs a fixed schedule.

| Scenario | Blueprint | Backend environment variable | Finish in Make |
|---|---|---|
| Applicant intake and AI screening | `helped-applicant-intake.blueprint.json` | `MAKE_WEBHOOK_URL_APPLICANT_INTAKE` | Import the updated event-driven blueprint, create the webhook, select Make AI Agent and Gmail connections; optionally configure Telegram. It includes document names and a protected ATS review link, not file attachments. |
| Applicant passport identity review | `helped-applicant-document-review.blueprint.json` | `MAKE_WEBHOOK_URL_APPLICANT_DOCUMENT_REVIEW`, `MAKE_APPLICANT_DOCUMENT_REVIEW_API_KEY` | Restrict the Custom Webhook with an API key and set the same value as Worker secret `MAKE_APPLICANT_DOCUMENT_REVIEW_API_KEY` (sent as `x-make-apikey`). Replace the website origin and `EVENT_INGEST_SECRET` placeholders, connect a Make AI Provider connection and an image/PDF-capable model, then run once and send a synthetic request to detect webhook fields before activation. The website creates the maid profile as hidden immediately on submission. Make extracts passport identity fields; the Worker compares exact values and may publish only when all fields match and the applicant separately consented. Unclear or mismatched documents remain hidden. |
| Workflow health check | `helped-event-health-check.blueprint.json` | none | Use `https://rinzinagency.com/api/events/health` and set the `x-event-secret` header to the exact `EVENT_INGEST_SECRET` configured on the deployed Worker (not the literal text `EVENT_INGEST_SECRET`); connect Gmail, then schedule every 60 minutes. It monitors `candidate.created` → `screening.completed`. |
| Unified AI gateway | `helped-ai-gateway.blueprint.json` | Express: `MAKE_WEBHOOK_URL_AI_ENGINE`; Worker: `MAKE_AI_ENGINE_WEBHOOK_URL` | Create one webhook, select a Make AI Agent connection/model, keep the scenario confidential, and leave the agent Conversation ID unmapped. The gateway request already contains the relevant prompt context; do not enable agent history for confidential runs. Set both variables to the same URL. Do not use the legacy generic `MAKE_WEBHOOK_URL` unless it points to this exact gateway. |
| Website AI Command center | `helped-command-center.blueprint.json` | Worker: `MAKE_AI_COMMAND_CENTER_WEBHOOK_URL` | Shared webhook for agency staff and authenticated employers. The Worker filters each role's data before sending it to Make; the Make agent thread ID is isolated by scenario and signed-in user. Import, reconnect the AI Agent, create the webhook, set the Worker secret, then activate the scenario. The final Webhook Response Body maps directly to Module 2 → Response. Plain text handles chat-only answers; proposed website actions must be returned as `{"reply":"...","actions":[...]}`. The Worker filters action methods/routes by role, then the signed-in user reviews and confirms before execution. |
| Telegram broadcast | `helped-telegram-broadcast.blueprint.json` | Worker: `MAKE_TELEGRAM_BROADCAST_WEBHOOK_URL` | Create the webhook, replace bot-token/domain/callback-secret placeholders, add 429-aware handling and delivery-error callbacks, then activate. Includes text, image, video, and document branches. Attachments are staged in a private Telegram chat and reused by file ID; no R2 bucket is needed. |
| Telegram applicant chatbot | `helped-telegram-chatbot.blueprint.json` | Worker: `MAKE_TELEGRAM_CHATBOT_WEBHOOK_URL` | Create the webhook, reconnect the existing Make AI Agent, attach Rinzin Agency's approved knowledge base, define the JSON Parse structure, replace callback placeholders, filter human handovers, then activate. |
| Contractor arrival alert | `helped-contractor-arrival-alert.blueprint.json` | `MAKE_WEBHOOK_URL_CONTRACTOR_ARRIVAL_ALERT` | Create webhook, reconnect Gmail, set internal recipient. |
| Placement milestone alert | `helped-placement-milestone-alert.blueprint.json` | `MAKE_WEBHOOK_URL_PLACEMENT_MILESTONE_ALERT` | Create webhook, reconnect Gmail, set the internal recipient. It receives Flight, Medical, SIP, and Handover updates from Operations Center. |
| Deployment task and integration events | `helped-deployment-task-events.blueprint.json` | `MAKE_WEBHOOK_URL_DEPLOYMENT_TASK_EVENTS` | Create webhook, reconnect Gmail, set the internal operations recipient, and deduplicate deliveries by `event_id`. It receives verified deployment task events and privacy-minimized Drive/media outcomes from the durable outbox. |
| Daily three-day operations report | `helped-rolling-arrival-report.blueprint.json` | `MAKE_WEBHOOK_URL_ROLLING_ARRIVAL_REPORT` | Create webhook, reconnect Gmail, set an authorized internal recipient, and add Make Data Store deduplication keyed by `event_id` before activation. Set `ROLLING_ARRIVAL_REPORT_AGENCY_ID` to the numeric `agency_id` for the agency being reported. |
| Marketing campaign events | `helped-marketing-campaign-events.blueprint.json` | `MAKE_WEBHOOK_URL_MARKETING_CAMPAIGN_EVENTS` | Create webhook, reconnect Gmail, set an internal marketing inbox, then copy the webhook URL to the Worker secret. It alerts on draft-created and email lifecycle events; payloads exclude recipient details and message text. |
| Interview scheduled staff alert | `helped-interview-scheduled-alert.blueprint.json` | `MAKE_WEBHOOK_URL_INTERVIEW_SCHEDULED_ALERT` | Create webhook, reconnect Gmail, set internal recipient. |
| Applicant List new interview invitations | `website-ai-workflow.applicant-list.blueprint.json` | Existing shared workflow URL: `MAKE_WEBHOOK_URL` (or configured inquiry/lead alias) | The deployed Worker routes new Applicant List invitations here. The route creates the Calendar event, sends the applicant email, and responds with `scenario=interview_pipeline`, `type=interview_invitation`, `interviewId`, `eventId`, `eventUrl`, and `meetLink`. It receives `scheduledAt` as ISO 8601; refresh the Make webhook data structure so `scheduledAt` and `durationMinutes` appear, then use `parseDate(1.scheduledAt; "YYYY-MM-DD[T]HH:mm:ss.SSSZ"; "UTC")` for start and `addMinutes(parseDate(1.scheduledAt; "YYYY-MM-DD[T]HH:mm:ss.SSSZ"; "UTC"); ifempty(1.durationMinutes; 30))` for end. Do not use `concat()`; Make reported that function as unavailable. This shared scenario does not write a sheet row; reschedules still update the Calendar event through the dedicated scenario, but won’t sync a sheet row unless one is added. |
| Applicant List interview reschedules and Calendar + Sheets sync | `helped-interview-calendar-sheet.blueprint.json` | `MAKE_WEBHOOK_URL_INTERVIEW_PIPELINE` | Existing Calendar events route here. The scenario updates the event and notifies its guest; when `sheetRowNumber` exists, it updates the linked sheet row. The no-sheet-row route updates the existing Calendar event without making a duplicate and returns `sheetRowNumber: null`. Reimport/update the active scenario, refresh the webhook structure so `calendarEventId` and `sheetRowNumber` are available, reconnect Google Calendar and Sheets, and select the agency Calendar and private `Interviews` tab. For the row-linked route set **Column range = A-Z**, **Table contains headers = Yes**, **Use column headers as IDs = No**, search column A by Interview ID, and leave **Order by** empty. The Worker sends `scheduledAt` as ISO 8601; map Calendar start/end using the formulas documented in the blueprint. Apply `supabase/20261118_interview_calendar_sheet_sync.sql` before deploying the Worker. |
| Private document to Google Drive | `helped-google-drive-sync.blueprint.json` | `MAKE_WEBHOOK_URL_GOOGLE_DRIVE_SYNC` | Create webhook, connect Google Drive, select destination folder. |
| Private media transcription (Make AI Content Extractor) | `helped-media-transcription.blueprint.json` | `MAKE_WEBHOOK_URL_MEDIA_TRANSCRIBE` | Import the scenario, reconnect/select the Make AI Content Extractor module if prompted, run once, and verify the response contains `transcript`. |
| Employment contract draft autofill | `helped-contract-autofill.blueprint.json` | Worker: `MAKE_CONTRACT_AUTOFILL_WEBHOOK_URL` | Import as a new scenario and create a new custom webhook. Select the Make AI Provider connection and a PDF/image-capable model in both AI Agent modules, test with a contract draft, then activate. The dedicated webhook URL is the only connection setting; keep it separate from the biodata webhook. |
| PDF biodata autofill | `helped-pdf-autofill.blueprint.json` | Worker: `MAKE_PDF_AUTOFILL_WEBHOOK_URL`; optional shared token: `MAKE_PDF_AUTOFILL_WEBHOOK_TOKEN` | Existing dedicated biodata scenario. Keep it active and separate from employment contract draft autofill. |
| FDW applicant assistant + application event sync | `helped-fdw-application-chatbot.blueprint.json` | Worker: `MAKE_WEBHOOK_URL_FDW_CHATBOT` | Create the webhook, reconnect the Make AI Agent, and select Google Sheets connections for completed application/referral event rows. The floating AI assistant answers applicant questions and carries referral details into the direct full form. See `docs/FDW_APPLICATION_CHATBOT.md`. |

### Finding the rolling report agency ID

`ROLLING_ARRIVAL_REPORT_AGENCY_ID` is the `agency_id` for the agency whose flights, interviews, and open deployment tasks should appear in the scheduled email. To look it up in the configured Supabase project, use the agency admin table and the app ID configured as `SUPABASE_APP_DATA_ID`:

```sql
select distinct agency_id, agency_name
from public.helped_agency_admins
where app_id = '<SUPABASE_APP_DATA_ID>'
order by agency_id;
```

Use the correct row's numeric `agency_id`. The scheduled job intentionally accepts one agency ID so a shared Make webhook does not receive every agency's dispatch details.

### Private media transcription with Make AI Content Extractor

The blueprint now contains **Make AI Content Extractor → Transcribe an audio file** as module 6 (`make-ai-extractors:transcribeAnAudio`). Its Audio source is URL, mapped to webhook module 1's short-lived `mediaUrl`; the webhook response maps module 6's `text` output into `transcript` and preserves `syncJobId`.

1. Import the blueprint and create/select the **Helped Media Transcription** custom webhook in module 1.
2. If Make asks to resolve module 2, select **Make AI Content Extractor → Transcribe an audio file** and confirm Audio source = URL, with URL mapped to module 1's `mediaUrl`.
3. Click **Run once** and test from the agency portal. Confirm module 2 emits `text` and module 3 returns `{ ok: true, syncJobId, transcript }`.
4. Activate the scenario and set its webhook URL as the Worker's `MAKE_WEBHOOK_URL_MEDIA_TRANSCRIBE` secret.

Make AI Content Extractor requires a paid Make plan and is currently priced at 20 Make credits per audio minute. Its audio transcription uses Microsoft Azure AI services in the EU data zone. Confirm the account's plan, credits, and data handling requirements before enabling it. See [Make AI Content Extractor docs](https://apps.make.com/make-ai-extractors) and [Make AI provider/data zone details](https://help.make.com/ai-providers-and-data-zones-in-make).

### Previous WhatsApp broadcast integration

The former phone-list broadcast UI and delivery endpoint are retired. Its old
blueprint is retained as an archive only; it is not part of the Telegram flow.
See `docs/TELEGRAM-INTEGRATION.md` for active setup instructions.

## Scenarios already in the repository

Existing blueprints for the public receptionist, applicant assistant, PDF autofill, content engine, command center, HR email notifications, and the legacy workflow dispatcher remain separate integrations. Import them only when you are enabling that feature.

### Transcription adapter — ready-to-use provider variant

`helped-media-transcription.deepgram.blueprint.json` is a drop-in replacement for the template above. It uses Deepgram's synchronous `listen` endpoint, which accepts an HTTPS audio URL directly, so the flow stays at three modules (webhook → HTTP → webhook response) and answers with `{ ok, syncJobId, transcript }` exactly as the backend expects.

1. Import it as its own scenario.
2. In the webhook module, select the existing **Helped Media Transcription** webhook, so `MAKE_WEBHOOK_URL_MEDIA_TRANSCRIBE` does not change.
3. Replace `YOUR_DEEPGRAM_API_KEY` with a real key (or move it into a Make connection/keychain).
4. Click **Run once**, then verify from the repo: `npm run test:media-transcribe`.

The variant sets `dlq: true`, so failed runs are kept under **Incomplete executions** instead of being discarded — that is what makes a `Scenario failed to complete.` response diagnosable afterwards. If the transcript comes back empty, open module 3 and click the transcript field in the mapping panel: Make writes the exact array path for you (Make's array indices are 1-based, so the first channel is `channels.1`).

## Important setup

- Paste generated webhook URLs only into `backend/.env`, never commit that file.
- Set `EVENT_INGEST_SECRET` before activating the applicant intake scenario; Make uses it when posting `screening.completed` back to the website.
- Every imported Gmail/Google Drive/AI module starts without your account connection. Select it in the Make editor, save, run once with a test payload, then activate the scenario.
- The transcription adapter has an intentional provider placeholder. A transcription vendor is required; Make AI Agent alone is not a guaranteed audio-transcription provider.
