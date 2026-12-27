# A1 Referral Agent

A1 is available in the agency admin portal at `/agencyadmin/a1`.

## Setup

1. Apply `supabase/20261226_a1_referral_agent.sql` to the Supabase project.
2. Set the Gemini credential as a Cloudflare Worker secret:

   ```sh
   npx wrangler secret put GEMINI_API_KEY
   ```

3. Confirm the existing `WASENDER_API_KEY` Worker secret is present.
4. To allow test sends, set `A1_TEST_PHONE_NUMBERS` as a Worker secret containing only dedicated test numbers, separated by commas. Leave it unset to disable WaSender test sends.

## Current behavior

- Language and knowledge configuration are stored per agency in Supabase.
- New knowledge starts as a draft and is excluded from generation until approved.
- Gemini generates poster copy/visual briefs, short video scripts/subtitle copy, and original jingle lyrics/audio briefs. Each proposal enters the approval queue.
- Approval adds a proposal to the A1 pool. A reviewer can reject it or request a revised proposal.
- Test sends require approved proposal text, configured WaSender credentials, and a phone number in the server-side allowlist. The test endpoint never reads campaign contacts.
- A1 does not dispatch live campaigns. The `sendingEnabled` status remains false.

## Not connected yet

Image, video, voice, and audio rendering services are not connected. A1 currently prepares the creative copy and production briefs. Reply detection, referral handoff, campaign analytics, and automated campaign scheduling are also future integration work.
