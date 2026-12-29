# BestMaid local comparison

Open index.html in Chrome or Edge. Use "Try fictional example" to explore without personal information. Run node tools/bestmaid-preview/build.cjs path/to/preview.html from the repository root to make a standalone copy. Run node --test tools/bestmaid-preview/preview.test.cjs for the parser and matching tests.

## Test one update

1. Open a complete tab-separated profile text file, or paste a complete page from Maid Name through Historical Record. Only use records you are authorized to process.
2. Choose "Use current scan as baseline". This replaces the in-memory comparison list for the tab.
3. Change one field in a local copy and open that copy. The card shows changed field names. Loading two copies together instead flags a duplicate.
4. For automatic scans, select a dedicated local folder with one complete .txt file per profile. Keep the tab open. The 15-second interval may pause while the tab is inactive. Stop watching or close the tab when done.

For comparison with website records, use a trusted local JSON array of MaidProfile records (or an object with a maids array). Include numeric agencyId, referenceCode, fullName and dateOfBirth in YYYY-MM-DD format. Confirm the agency ID before comparing. The tool never connects to a server. Without a website snapshot, New means absent from the current in-memory comparison list only.

## Limits

The original input is page text, not a PDF or HTML file. The parser expects the section headings and tabular structure of the supplied example. It does not obtain images, infer answers from icons, or publish records. Missing fields are skipped, and unknown values require review. Neither the source update date nor a reference code alone establishes identity. Listings that disappear do not create deletion or visibility actions. Never submit the partial comparison objects as batch-import payloads.

No input or snapshot is stored by the tool after closing the page. Keep exported files in a private folder outside the repository. No real biodata is included in the example.
