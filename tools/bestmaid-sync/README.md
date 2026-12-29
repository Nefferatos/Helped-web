# BestMaid to Rinzin Maid List

Run BestMaid-Sync.cmd on this Windows PC. It uses Node, Chrome and the Playwright installation in frontend. Keep the repository in place. Use only with permission to automate the agency account and transfer its profiles and photographs.

1. Choose 1. Sign in directly in both Chrome tabs, using BestMaid account abel and the correct Rinzin agency administrator. Return to the terminal, press Enter and confirm the destination agency ID shown. Setup scans without writing to the Maid List.
2. Choose 3 to read the most recent report. Check the references and fields against both sites. Setup and preview show proposed actions. Apply logs actions as the website accepts them. A review entry skips the record. Check any missing counts before publishing new records. The website requires numeric values and defaults missing sibling and child counts to zero.
3. Choose 4 for one live run. It rescans both sites. Check public and hidden lists before enabling recurring writes with 5. Option 6 switches the daily task to preview. Option 7 removes the task.
4. After both accounts are verified, setup stores an encrypted preview checkpoint. Choose 2 to retry an interrupted scan. Run setup again if either login expires. A failed live run can leave earlier writes in place. Check the report before retrying.

## Scope

Only public listing pages linked under editmaid_public.php and numeric editthismaid.php profile links are followed. Layout and pagination are based on the supplied screenshots and page text. Compare the first live count with BestMaid. Changes are detected on each scan, including same-day edits. No deletions, hiding, reordering or publication is requested. The website may place new records first.

The first apply treats matched source fields as authoritative. Later runs preserve local changes when the source value is unchanged. Concurrent changes to a tracked field go to review. Destination updates use the existing full-profile PUT route after rereading the record. Avoid simultaneous edits during a run because that route has no conditional write. Matching uses agency, reference, name and birth date. Saved source IDs and dates guard later scans. Existing employment history is preserved unless empty or previously synchronized. Restricted introductions, private history, home address and icon-only answers are excluded. The public introduction and parsed six-column employment table can transfer. Only matching same-origin portraits on the card and detail page are considered. Repeated portraits are skipped. Photos are added only to hidden profiles without photos. Existing photos are never replaced.

## Operation

The RinzinBestMaid task runs daily at midnight Singapore time with the current Windows user signed in. Missed runs start when available. Without a saved session it stops before contacting either site. Windows Task Scheduler result 0 indicates completion, 2 indicates review entries and 1 indicates an error.

Local data is under %LOCALAPPDATA%\RinzinBestMaid. Keep this folder private. The session.bin and temporary preview-session.bin files contain browser sessions encrypted with Windows DPAPI for the current account. Delete both files to disconnect this runner and sign out on both services to revoke sessions. Keep the agency state JSON for conflict checks. The latest.jsonl report contains reference codes and source IDs. A hard interruption may leave running.lock behind. Only remove it after confirming no run is active.

From the repository root run node --test tools/bestmaid-preview/preview.test.cjs tools/bestmaid-sync/sync.test.cjs. The Chrome test uses fictional pages and intercepts requests locally.
