# Read-only download page

[Open the production 2027 handover](https://rinzinagency.com/agencyadmin/employment-contracts/03149/handover-2027)

Released as Cloudflare version 23bc919b-8a87-4316-ab60-c32190689d90. Signed-in Edge generated the two files from the live contract on demand. Eleven API reads succeeded. No write request was issued by the page. Signed-out Chrome went to agency login with no contract read and no download control. The sign-in return path and an explicit access denial were exercised in isolated browser tests.

The [production link results](live-link.json) record the download fingerprints and the local edit checks for the exact files downloaded. The [post-deployment comparison](after-link.json) matched the original contract and attachment list and confirmed the same three stored PDF hashes. No new file was attached. There is no automatic upload of edited copies.

# Authenticated production verification

On 1 January 2027 (Singapore), Edge loaded [the production documents tab](https://rinzinagency.com/agencyadmin/employment-contracts/03149/edit?step=4) using an agency login. No production data was mocked for these checks. The test browser blocked record writes.

## Generation and download

![Production draft count](drafts.png)

![Production handover controls](handover-controls.png)

The application generated 12 review drafts and loaded 24 authenticated template images. The handover screen indicated 28 blank fields. The downloaded PDF had 35 widget placements, the expected worker, employer and reference, and the 2027 review caption. The first PDF and DOCX downloads were checked against the requested filenames. A second generation compared the preview blob and the download within that generation. They had identical bytes and PDF MIME type.

## Private storage and record integrity

The contract record and attachment list were retrieved before and after the first generation. Both hashes matched. Edge downloaded two files named for 2026 and the older handover review from authenticated storage before and after generation. Each download matched its HTTP response. All three files retained the same SHA-256 fingerprints. The test does not establish changes outside that interval. No new attachment was stored, and persistence of a new 2027 file was not exercised.

| Comparison | SHA-256 |
|---|---|
| Contract response | 1fe8c07eb9fe1358c8f4500c60f196412bce686de1c7458e789e68fff08e1137 |
| 15-file list | c8db77b1de4d53cc3fe8c0a755d5e9b97006e3cc3ff3763e35b1795f787384ef |
| Historical PDF A | d3e40b23bd6f952b072c9f9a186cc2a15bf475605a847a9f8732d149469dede2 |
| Historical PDF B | 4291c56f5f15f6609ed87f3cf550845084b566a5dcf67cfe3663cd46ede9eb4b |
| Existing handover | 293d36093e6ef69e6a75412e32f5cb9a96de985621d50963066651b417da3e9b |
| Second preview and download | c72f289ff0ba445afb50f60c316e8e24ed9c9870c5350e813afa3215334b178d |

## Tests on private local copies of production downloads

PyMuPDF changed a date and a checkbox. Both persisted after save, close and reopen. Python-docx edited an existing paragraph and reopened the saved file with the change intact. No Word editing restriction was detected. Neither source file changed. Desktop Acrobat and Word were not used.

The [checks](checks.json) and [preview comparison](preview-vs-download.json) contain measurements without document contents or session credentials. Timestamps use UTC.
