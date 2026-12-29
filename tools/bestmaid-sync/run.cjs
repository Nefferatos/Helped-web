"use strict";
const { website, listUrl, collect } = require("./source.cjs");
const { sync } = require("./sync.cjs");
const path = require("node:path"),
  fs = require("node:fs");
const { spawnSync } = require("node:child_process");
const { chromium } = require(
  require.resolve("playwright", { paths: [path.resolve(__dirname, "../../frontend")] }),
);
const account = "abel";
const folder = path.join(process.env.LOCALAPPDATA || "", "RinzinBestMaid");
const file = (name) => path.join(folder, name);
function write(name, data) {
  fs.writeFileSync(file(name + ".tmp"), data);
  fs.renameSync(file(name + ".tmp"), file(name));
}
// Protect browser sessions with the signed-in Windows user's DPAPI key.
function protect(input, decode = false) {
  const command =
    "Add-Type -AssemblyName System.Security; $bytes=[Convert]::FromBase64String([Console]::In.ReadToEnd()); [Console]::Write([Convert]::ToBase64String([Security.Cryptography.ProtectedData]::" +
    (decode ? "Unprotect" : "Protect") +
    "($bytes,$null,'CurrentUser')))";
  const result = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", command], {
    input: Buffer.from(input).toString("base64"),
    encoding: "utf8",
    windowsHide: true,
    maxBuffer: 8 * 1024 * 1024,
  });
  if (result.status !== 0 || !result.stdout) throw Error("Windows session protection failed");
  return Buffer.from(result.stdout, "base64");
}
function websiteApi(page) {
  return async (route, method = "GET", body) => {
    const result = await page.evaluate(
      async ({ origin, route, method, body }) => {
        if (location.origin !== origin) return { status: 401 };
        const token = localStorage.getItem("agency_admin_token");
        if (!token) return { status: 401 };
        const response = await fetch("/api" + route, {
          method,
          redirect: "error",
          cache: "no-store",
          signal: AbortSignal.timeout(45000),
          headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        return { status: response.status, json: response.ok ? await response.json() : null };
      },
      { origin: website, route, method, body },
    );
    if (!result.json) throw Error("Rinzin API returned " + result.status + ". Check login and report.");
    return result.json;
  };
}
async function main(mode) {
  if (!["setup", "preview", "apply"].includes(mode) || !process.env.LOCALAPPDATA)
    throw Error("Use setup, preview or apply on Windows");
  fs.mkdirSync(folder, { recursive: true });
  const setup = mode === "setup";
  const log = (entry) => {
    console.log(entry);
    fs.appendFileSync(
      file("latest.jsonl"),
      JSON.stringify({ time: new Date().toISOString(), mode, entry }) + "\n",
    );
  };
  const lock = fs.openSync(file("running.lock"), "wx");
  let stage = "Opening browser";
  const progress = (value) => { stage = value; log(value); };
  const retryFile = "preview-session.bin";
  const retry = mode === "preview" && fs.existsSync(file(retryFile));
  try {
    fs.writeFileSync(file("latest.jsonl"), "");
    log("Starting " + mode);
    if (!setup && !retry && !fs.existsSync(file("session.bin"))) throw Error("Run setup first");
    const session = setup ? {} : JSON.parse(protect(fs.readFileSync(file(retry ? retryFile : "session.bin")), true));
    const browser = await chromium.launch({ channel: "chrome", headless: !setup });
    try {
      const context = await browser.newContext({ storageState: session.storage, serviceWorkers: "block" });
      const source = await context.newPage(),
        site = await context.newPage();
      await site.goto(website + "/agencyadmin/login", { waitUntil: "domcontentloaded" });
      if (setup) {
        await source.goto(listUrl, { waitUntil: "domcontentloaded" });
        const rl = require("node:readline/promises").createInterface({
          input: process.stdin,
          output: process.stdout,
        });
        try {
          await rl.question("Sign in to both tabs. Keep them open. Press Enter here to preview. ");
        } finally {
          rl.close();
        }
      }
      const request = websiteApi(site);
      const api = (route, method, body) => {
        stage = route.startsWith("/maids?") ? "Reading Rinzin Maid List" :
          route === "/agency-auth/me" ? "Checking Rinzin account" :
          method ? "Saving Rinzin profile" : "Reading Rinzin profile";
        return request(route, method, body);
      };
      const { admin } = await api("/agency-auth/me");
      if (
        !Number.isSafeInteger(admin?.agencyId) ||
        admin.agencyId < 1 ||
        !Number.isSafeInteger(admin.id) ||
        (!setup && (admin.agencyId !== session.agencyId || admin.id !== session.adminId))
      )
        throw Error("Check Rinzin agency account");
      const agencyId = admin.agencyId;
      log("Rinzin agency ID " + agencyId);
      if (setup) {
        const rl = require("node:readline/promises").createInterface({
          input: process.stdin,
          output: process.stdout,
        });
        try {
          if (
            (await rl.question(
              "Confirm destination " + admin.agencyName + " by entering its agency ID: ",
            )) !== String(agencyId)
          )
            throw Error("Destination not confirmed");
        } finally {
          rl.close();
        }
      }
      async function saveSession(name) {
        stage = "Saving encrypted session";
        const storage = await context.storageState();
        storage.origins = storage.origins.filter((o) => [website, new URL(listUrl).origin].includes(o.origin));
        storage.cookies = storage.cookies.filter((c) =>
          ["bestmaid.com.sg", "rinzinagency.com"].includes(c.domain.replace(/^\./, "")),
        );
        write(name, protect(JSON.stringify({ agencyId, adminId: admin.id, storage })));
      }
      const sourceTab = source.isClosed() ? await context.newPage() : source;
      const items = await collect(sourceTab, account, 1200, progress, async () => {
        if (setup) {
          await saveSession(retryFile);
          progress("Both accounts verified. If the scan stops, choose 2 to retry the preview.");
        }
      });
      progress("Comparing " + items.length + " profiles with Rinzin");
      const stateFile = "state-" + agencyId + ".json";
      const state = fs.existsSync(file(stateFile)) ? JSON.parse(fs.readFileSync(file(stateFile))) : {};
      const results = await sync({
        api,
        items,
        agencyId,
        state,
        apply: mode === "apply",
        save: (data) => write(stateFile, JSON.stringify(data)),
        report: log,
      });
      await saveSession("session.bin");
      if (setup || retry) fs.rmSync(file(retryFile), {force:true});
      const reviews = results.filter((r) => r.action === "Review").length;
      const counts = results.reduce((summary, row) => {
        summary[row.action] = (summary[row.action] || 0) + 1;
        return summary;
      }, {});
      log((mode === "apply" ? "Live run" : "Preview only, no changes saved") +
        " | New hidden " + (counts["Create hidden"] || 0) +
        " | Updates " + (counts.Update || 0) +
        " | Unchanged " + (counts.Unchanged || 0) +
        " | Review " + reviews);
      log("Completed " + results.length + " profiles, " + reviews + " for review.");
      if (reviews) process.exitCode = 2;
    } finally {
      await browser.close();
    }
  } catch (e) {
    const message =
      /^(Check |Expected |Rinzin API|BestMaid |Run setup|Windows session|Partial agency|Invalid agency|Destination not)/.test(
        e.message,
      )
        ? e.message
        : /closed/i.test(e.message) ? "Browser or tab closed. Keep both tabs open until the scan completes."
        : /timeout/i.test(e.message) ? "Page or request timed out."
        : /Each snapshot row|Choose a valid agency/.test(e.message) ? "Check the agency ID and reference codes in the Rinzin list."
        : e.message.match(/net::ERR_[A-Z_]+/)?.[0] || (e.name + " in " + (e.stack?.match(/(?:source|run|sync)\.cjs:\d+|preview\.js:\d+/)?.[0] || "browser"));
    log("Stopped during " + stage + ". " + message);
    process.exitCode = 1;
  } finally {
    fs.closeSync(lock);
    fs.unlinkSync(file("running.lock"));
  }
}
if (require.main === module)
  main(process.argv[2] || "preview").catch((e) => {
    console.error(e.code === "EEXIST" ? "Check running.lock and any active sync." : e.message);
    process.exitCode = 1;
  });
module.exports = { websiteApi, protect, chromium };
