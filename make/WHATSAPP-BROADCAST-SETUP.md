# WhatsApp broadcast and AI replies

This setup uses WasenderAPI for WhatsApp sends. The dashboard talks only to the authenticated Cloudflare Worker; Make claims approved recipients and sends one message per recipient. Apply the SQL migrations in order before opening the page:

```text
supabase/20261123_whatsapp_broadcast.sql
supabase/20261125_whatsapp_campaign_media.sql
supabase/20261126_broadcast_scheduling.sql
supabase/20261217_whatsapp_scheduled_contact_ids.sql
supabase/20261214_whatsapp_group_rename.sql
supabase/20261215_whatsapp_contact_nationality.sql
supabase/20261226_whatsapp_daily_review_gate.sql
supabase/20261226_whatsapp_country_media_assets.sql
```

They create agency-scoped contacts, campaigns, recipients, message logs, webhook deduplication, AI reply settings, media fields, scheduled-send fields (`scheduled_at` and `contact_tags`), the secured group-tag rename function, and contact nationality storage. Tables have RLS enabled and deny browser roles; only the Worker's server-side Supabase service role can access them.

For installations that previously applied `supabase/20261124_whatsapp_campaigns_remove_scheduling.sql`, apply `supabase/20261126_broadcast_scheduling.sql` afterward. The latter restores the approved scheduling fields and status constraint. Do not leave the database at the intermediate 20261124 schema: campaign scheduling and group targeting depend on the 20261126 migration.

## Import the Make scenarios

Import each blueprint through **Make → Scenarios → Create a new scenario → Import blueprint**:

1. `helped-whatsapp-broadcast-delivery-tracking.blueprint.json` sends approved campaigns and test messages, then reports each successful campaign send to the website so campaign totals can complete. It contains placeholders; configure your website URL, WasenderAPI key, and WhatsApp automation secret after import.
2. `helped-whatsapp-ai-autoreply.blueprint.json` receives WasenderAPI `messages.received` events, handles opt-outs in the Worker, and sends an AI reply only when the workspace setting is enabled.
3. `helped-referral-whatsapp-welcome.blueprint.json` handles the one-time referral welcome separately. The Worker sends it only after the referral form records the submitter's confirmation that the referred person agreed to WhatsApp contact.

After import, create the custom webhook in the first scenario and copy its URL. Configure the Worker secrets (do not put secrets into frontend variables):

```powershell
npx wrangler secret put MAKE_WHATSAPP_BROADCAST_WEBHOOK_URL
npx wrangler secret put MAKE_WHATSAPP_REFERRAL_WELCOME_WEBHOOK_URL
npx wrangler secret put WHATSAPP_AUTOMATION_SECRET
```

Paste the broadcast scenario webhook URL for the first command and the dedicated referral welcome scenario webhook URL for the second. For the third, use a long random value and enter the same value in the `x-whatsapp-automation-secret` header fields in all three Make blueprints. Deploy the Worker after setting the secrets.

## Connect WasenderAPI

In each blueprint, replace `REPLACE_WITH_WASENDERAPI_API_KEY` in the `Authorization: Bearer` header with the API key for the connected WasenderAPI session. Sends use `POST https://www.wasenderapi.com/api/send-message`; text, image, and video payloads use `to`, `text`, `imageUrl`, and `videoUrl`. Media URLs must be publicly accessible to WasenderAPI. A successful API response returns `data.msgId`; this confirms API acceptance, not delivery or read status.

Configure the WasenderAPI session webhook with the AI auto-reply scenario's Make custom webhook URL and enable the incoming `messages.received` event. The message data uses `data.messages.key.id`, `data.messages.key.cleanedSenderPn`, and `data.messages.messageBody`. Make normalizes that event before forwarding it to the Worker. WasenderAPI can also set a webhook secret; use signature verification if your receiver supports it.

```json
{
  "event": "messages.received",
  "data": {
    "messages": {
      "key": { "id": "3EB0X123456789", "fromMe": false, "cleanedSenderPn": "639171234567" },
      "messageBody": "Can you tell me about your services?"
    }
  }
}
```

WasenderAPI details: [send text](https://api.wasenderapi.com/api-docs/messages/send-text-message), [send image](https://app.wasenderapi.com/api-docs/messages/send-image-message), [send video](https://app.wasenderapi.com/api-docs/messages/send-video-message), [incoming webhook payload](https://app.wasenderapi.com/api-docs/webhooks/webhook-message-received).

### Media sending requirements

For campaigns with an image or video, the blueprint sends the message text as the media caption. The campaign callback runs after WasenderAPI accepts the media and reaches `/automation/delivery-result`. WasenderAPI documents image URLs up to 5 MB and video URLs up to 50 MB; keep media URLs publicly accessible and within those limits.

## Run a safe first send

1. Open `/dashboard/whatsapp-broadcast` and import a CSV with `name,phone,email,company,tags,consent,consent_source` columns.
2. Mark a test contact `subscribed` only when you have permission documentation. The Worker requires a consent source and rechecks consent when sending.
3. Set Make's broadcast scenario to sequential processing and add a 1–2 second Sleep step between sends. Start with one contact.
4. Use the builder's **Send test**, then create a one-recipient campaign and confirm that the message log and campaign status update. For campaigns, confirm the new `/automation/delivery-result` callback module runs after each successful WasenderAPI send. Add a Make error handler to each WasenderAPI send module that reports `recipientId`, `campaignId`, `status: "failed"`, and the error to the same endpoint; otherwise failed sends remain pending.
5. Keep the WasenderAPI session webhook pointed at the Make auto-reply scenario with `messages.received` enabled. Confirm it forwards normalized events to `/automation/incoming` and saves AI replies through `/automation/auto-reply-result`.
6. In Settings, save the AI reply instructions and enable **AI auto-reply** only after Make's webhook is connected. Send a normal inbound test, then `STOP`, and verify that STOP produces no AI reply and opts the contact out.

The AI is restricted to a known contact, replies only after an inbound message, and cannot initiate marketing. Campaign sends are marked sent after WasenderAPI accepts the request. Provider acceptance does not confirm delivered/read status. WasenderAPI is an unofficial WhatsApp integration with account restriction risk; consider the official WhatsApp Business Platform for production.

## API routes

- Admin-authenticated Worker APIs: `/api/whatsapp-broadcast/status`, `/contacts`, `/campaigns`, `/messages`, `/settings`, and the corresponding campaign/contact detail routes.
- Make uses `x-whatsapp-automation-secret` for `/automation/claim/:recipientId`, `/automation/incoming`, `/automation/auto-reply-result`, `/automation/authorize-test`, `/automation/recipient-status/:id`, and `/automation/delivery-result` after each campaign send.
- Do not share the Supabase service-role credential or WasenderAPI key with the browser. Make only receives a minimal campaign recipient payload and uses its protected secret connection fields.
