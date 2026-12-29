"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const { collect, listUrl, website } = require("./source.cjs");
const { websiteApi, chromium } = require("./run.cjs");
const { sync } = require("./sync.cjs");
const sourceText = [
  "Welcome! abel",
  "Maid Name\tSample Worker",
  "Ref. Code\tDEMO-001",
  "Type\tTransfer maid",
  "Nationality\tMyanmar maid",
  "Date of Birth\t12-Jan-1995",
  "Place of Birth\tExample City",
  "Height/Weight\t157cm / 50Kg",
  "Religion\tExample",
  "Marital Status\tSingle",
  "Number Of Siblings\t2",
  "Address in Home Country\tPrivate",
  "Education\tSecondary",
  "Language Skill\tEnglish (Fair)",
  "Other Information\tWilling to wash car?",
  "Number of off-days per month: 2 days(s)/month",
  "Maid Skills",
  "Employment History",
  "From\tTo\tCountry\tEmployer\tMaid Duties\tRemarks",
  "2023\t2024\tSingapore\tExample\tHousework\t1 year",
  "Public Introduction (Employer Login is not required)",
  "Sample profile for testing.",
  "Introduction",
  "(Employer login is required to view this Introduction)",
  "Private sample notes.",
  "Last updated On\t01-12-2026",
  "Historical Record",
  "Employer 1 01/01/2023 - 01/01/2024",
].join("\n");
test("Chrome crawls two pages and syncs through the agency API without live requests", async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const context = await browser.newContext({ serviceWorkers: "block" });
    let rows = [],
      writes = 0,
      expired = false;
    const page = await context.newPage();
    const portrait = await page.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = 100;
      canvas.height = 130;
      return canvas.toDataURL();
    });
    await context.route("**/*", async (route) => {
      const req = route.request(),
        url = new URL(req.url());
      const html = (body) => route.fulfill({ contentType: "text/html", body });
      if (url.origin === website) {
        if (url.pathname === "/agencyadmin/login")
          return html("<script>localStorage.setItem('agency_admin_token','test')</script>");
        if (req.headers().authorization !== "Bearer test") return route.fulfill({ status: 401 });
        if (req.method() === "GET") {
          if (url.pathname === "/api/maids")
            return route.fulfill({
              json: { maids: rows.map((r) => ({ ...r, photoDataUrls: [] })), total: rows.length },
            });
          return route.fulfill({ json: { maid: rows.find((m) => url.pathname.endsWith(m.referenceCode)) } });
        }
        const body = req.postDataJSON();
        const maid = { ...body, id: body.id || rows.length + 1, updatedAt: String(++writes) };
        rows[maid.id - 1] = maid;
        return route.fulfill({ json: { maid } });
      }
      if (url.origin !== new URL(listUrl).origin) return route.abort();
      if (expired) return html("Sign in");
      const id = url.searchParams.get("id");
      if (url.pathname === "/portrait.png")
        return route.fulfill({
          contentType: "image/png",
          body: Buffer.from(portrait.split(",")[1], "base64"),
        });
      if (id)
        return html("<img src=/portrait.png><pre>" + sourceText.replace("DEMO-001", "TEST-" + id) + "</pre>");
      const second = url.searchParams.has("page");
      return html(
        "Welcome! abel <h1>Maids in Public</h1><a href='editthismaid.php?id=" +
          (second ? 2 : 1) +
          "'>Worker" +
          (second ? "" : "<img src=/portrait.png>") +
          "</a>" +
          (second
            ? ""
            : "<a href='editmaid_public.php?page=2'>2</a><a href='editmaid_public.php?page=2'>Next</a><a href='delete.php'>Delete</a>"),
      );
    });
    const items = await collect(page, "abel", 0);
    assert.equal(items.length, 2);
    assert.equal(items[0].photo, portrait);
    assert.equal(items[1].photo, undefined);
    assert.equal(items[0].profile.languageSkills.English, "Fair");
    await page.goto(website + "/agencyadmin/login");
    const api = websiteApi(page),
      state = {};
    const run = (apply = true, source = items) => sync({ api, items: source, agencyId: 1, state, apply });
    assert.equal((await run(false))[0].action, "Create hidden");
    assert.equal(writes, 0);
    await run();
    assert.equal(writes, 2);
    assert.equal(rows[0].isPublic, false);
    assert.equal(rows[0].employmentHistory.length, 1);
    assert.ok(!JSON.stringify(rows).includes("Private"));
    rows[0].isPublic = true;
    rows[0].photoDataUrls = ["existing"];
    rows[0].hasPhoto = true;
    rows[0].languageSkills.Local = "Good";
    rows[0].religion = "Local";
    await run();
    assert.equal(writes, 2);
    items[0].profile.languageSkills.English = "Good";
    await run();
    assert.equal(writes, 3);
    assert.equal(rows[0].languageSkills.English, "Good");
    assert.equal(rows[0].languageSkills.Local, "Good");
    assert.equal(rows[0].religion, "Local");
    assert.equal(rows[0].isPublic, true);
    assert.deepEqual(rows[0].photoDataUrls, ["existing"]);
    items[0].profile.religion = "Changed";
    assert.equal((await run())[0].action, "Review");
    assert.equal((await run(true, [items[1], items[1]]))[0].action, "Review");
    items[1].updated = "2025-01-01";
    assert.equal((await run())[1].action, "Review");
    assert.equal(writes, 3);
    expired = true;
    await assert.rejects(collect(page, "abel", 0), /login/);
  } finally {
    await browser.close();
  }
});
test("equal UTC timestamps pass but a changed record still requires review", async () => {
  const item = { ...require("../bestmaid-preview/preview").parse(sourceText), id:"100" };
  const old = {...item.profile, id:1, agencyId:1, isPublic:false, updatedAt:"2026-12-29T12:34:56.123+00:00", photoDataUrls:[], videoDataUrl:""};
  const check = async updatedAt => {
    const api = async route => route.startsWith("/maids?") ? {maids:[old],total:1} : {maid:{...old,updatedAt}};
    return (await sync({ api, items:[item], agencyId:1, state:{} }))[0].action;
  };
  assert.equal(await check("2026-12-29T12:34:56.123000Z"), "Unchanged");
  assert.equal(await check("2026-12-29T12:34:56.123001Z"), "Review");
});
