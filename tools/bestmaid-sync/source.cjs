"use strict";
const { parse } = require("../bestmaid-preview/preview");
const best = "https://bestmaid.com.sg";
const listUrl = best + "/editmaid_public.php";
const website = "https://rinzinagency.com";

function allowed(url, path) {
  const u = new URL(url);
  return u.origin === best && !u.username && !u.password && u.pathname === path;
}
async function visit(page, url, account, delay) {
  await page.waitForTimeout(delay);
  let response;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
      break;
    } catch (error) {
      if (attempt || page.isClosed() || !/timeout|net::ERR_(CONNECTION_RESET|NETWORK_CHANGED|TIMED_OUT)/i.test(error.message)) throw error;
      await page.waitForTimeout(2500);
    }
  }
  if (response && !response.ok()) throw Error("BestMaid returned HTTP " + response.status());
  if (
    !response?.ok() ||
    !allowed(page.url(), new URL(url).pathname) ||
    new URL(page.url()).search !== new URL(url).search
  )
    throw Error("BestMaid login or page unavailable");
  const text = await page.locator("body").innerText();
  if (
    !text
      .split(/\s+/)
      .join(" ")
      .includes("Welcome! " + account + " ")
  )
    throw Error("Check BestMaid agency login");
  return text;
}
async function collect(page, account, delay = 1200, progress = () => {}, verified = async () => {}) {
  const pages = new Set([listUrl]),
    profiles = new Map(),
    items = [];
  let pageNumber = 0;
  for (const url of pages) {
    progress("BestMaid listing page " + ++pageNumber);
    const text = await visit(page, url, account, delay);
    if (!/Maids in Public/i.test(text)) throw Error("Expected public agency listing");
    const links = await page.locator("a[href]").evaluateAll((nodes) =>
      nodes.map((a) => ({
        url: a.href,
        label: (a.innerText || a.querySelector("img")?.alt || "").trim(),
        image: a.querySelector("img")?.currentSrc || a.querySelector("img")?.src,
      })),
    );
    let found = 0;
    for (const link of links) {
      if (!URL.canParse(link.url)) continue;
      const u = new URL(link.url);
      u.hash = "";
      if (allowed(u, "/editthismaid.php") && /^\?id=\d+$/.test(u.search)) {
        const id = u.searchParams.get("id");
        if (!profiles.has(id) || link.image) profiles.set(id, { url: u.href, image: link.image });
        found++;
      } else if (
        allowed(u, "/editmaid_public.php") &&
        /^([0-9]+|next|previous|prev|>>|>)$/i.test(link.label)
      ) {
        pages.add(u.href);
      }
    }
    if (!found || pages.size > 200 || profiles.size > 2000) throw Error("Check listing format or page count");
    if (pageNumber === 1) await verified();
  }
  for (const [id, link] of profiles) {
    progress("BestMaid profile " + (items.length + 1) + " of " + profiles.size);
    const text = await visit(page, link.url, account, delay);
    let item;
    try {
      item = parse(text);
    } catch {
      items.push({ id, notes: ["Unrecognized profile layout"] });
      continue;
    }
    // Only accept an image linked from this exact card and repeated on its detail page.
    if (
      link.image && URL.canParse(link.image) &&
      new URL(link.image).origin === best &&
      !/placeholder|default|no[-_]?photo|blank/i.test(link.image)
    ) {
      // A slow third-party asset should not block an otherwise readable profile.
      await page.waitForLoadState("load", { timeout: 5000 }).catch(error => {
        if (error.name !== "TimeoutError") throw error;
      });
      const match = await page
        .locator("img")
        .evaluateAll(
          (nodes, src) =>
            nodes.some((img) => img.src === src && img.naturalWidth >= 80 && img.naturalHeight >= 100),
          link.image,
        );
      if (match) {
        item.photo = await page
          .evaluate(async (src) => {
            const response = await fetch(src, { redirect: "error", signal: AbortSignal.timeout(15000) });
            if (!response.ok) return;
            const blob = await response.blob();
            if (!/^image\/(jpeg|png|webp)$/.test(blob.type) || !blob.size || blob.size > 2 * 1024 * 1024)
              return;
            const bitmap = await createImageBitmap(blob);
            const valid = bitmap.width >= 80 && bitmap.height >= 100;
            bitmap.close();
            if (!valid) return;
            return new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result);
              reader.onerror = reject;
              reader.readAsDataURL(blob);
            });
          }, link.image)
          .catch(() => undefined);
      }
    }
    items.push({ ...item, id });
  }
  const seen = new Set(),
    duplicates = new Set();
  for (const item of items)
    if (item.photo) {
      if (seen.has(item.photo)) duplicates.add(item.photo);
      seen.add(item.photo);
    }
  for (const item of items) if (duplicates.has(item.photo)) delete item.photo;
  return items;
}
module.exports = { collect, listUrl, website };
