"use strict";
const $ = (id) => document.getElementById(id);
const example = [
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
  "Address in Home Country\tExample",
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
const { parse, compare } = BestMaidPreview;
let items = [],
  baseline = [],
  timer,
  version = 0,
  mode = "",
  scanned = "";
function node(tag, text, cls = "") {
  const n = document.createElement(tag);
  n.textContent = text;
  n.className = cls;
  return n;
}
function stop() {
  version++;
  clearInterval(timer);
  timer = null;
  $("stop").hidden = true;
}
function view() {
  const agency = Number($("agency").value);
  const results = $("results"),
    stats = $("stats");
  results.replaceChildren();
  stats.replaceChildren();
  $("error").textContent = "";
  $("remember").disabled = true;
  let rows;
  try {
    rows = compare(items, baseline, agency);
  } catch (e) {
    $("error").textContent = e.message;
    return;
  }
  const count = baseline.filter((r) => (r.profile || r).agencyId === agency).length;
  $("base").textContent = count
    ? count + " baseline profiles for agency " + agency + " • " + mode
    : "No baseline for this agency. “New” means unseen in this preview, not confirmed absent from the website.";
  $("remember").disabled = !rows.length || rows.some((r) => r.status === "Review");
  $("status").textContent =
    (timer ? "Watching folder • " : "") +
    (scanned ? "Last scan " + scanned + " • " + rows.length + " profiles" : "Ready for a local export");
  for (const status of ["New", "Changed", "Unchanged", "Review"]) {
    const cell = node("div", status);
    cell.prepend(node("strong", rows.filter((r) => r.status === status).length));
    stats.append(cell);
  }
  rows.forEach((r, i) => {
    const card = node("article", ""),
      p = r.profile;
    const title = node("div", "", "row");
    title.append(
      node("span", r.status, "badge " + r.status),
      node("b", p ? p.fullName + " · " + p.referenceCode : "File " + (i + 1)),
    );
    card.append(title);
    if (p) {
      card.append(
        node("p", [p.type, p.nationality, r.updated && "Updated " + r.updated].filter(Boolean).join(" · ")),
      );
      card.append(
        node(
          "p",
          Object.keys(p.languageSkills || {}).length +
            " languages · " +
            (p.employmentHistory?.length || 0) +
            " jobs · " +
            r.historyRows +
            " private history entries",
        ),
      );
      if (r.diff?.length) card.append(node("p", "Changed fields · " + r.diff.join(", "), "Changed"));
      const details = node("details", "");
      details.append(node("summary", "Review mapped fields"));
      for (const k of [
        "fullName",
        "referenceCode",
        "type",
        "nationality",
        "height",
        "weight",
        "educationLevel",
        "numberOfSiblings",
      ])
        if (p[k] != null) details.append(node("p", k + " — " + p[k]));
      details.append(
        node("p", "Rest days per month — " + (p.skillsPreferences.offDaysPerMonth ?? "unknown")),
      );
      for (const [k, v] of Object.entries(p.languageSkills || {})) details.append(node("p", k + " — " + v));
      for (const [i, j] of (p.employmentHistory || []).entries())
        details.append(node("p", "Job " + (i + 1) + " — " + j.from + "–" + j.to + " · " + j.country));
      details.append(
        node(
          "p",
          "Public introduction " +
            (p.introduction.publicIntro ? "detected" : "withheld") +
            " · Private text hidden",
        ),
      );
      card.append(details);
    }
    const list = node("ul", "");
    for (const note of r.notes) list.append(node("li", note));
    card.append(list);
    results.append(card);
  });
}
function scan(texts) {
  items = texts.map((text) => {
    try {
      return parse(text);
    } catch (e) {
      return { notes: [e.message] };
    }
  });
  scanned = new Date().toLocaleTimeString();
  view();
}
async function read(files, id) {
  try {
    const texts = [];
    for (const file of files) {
      if (file.size > 2000000) throw Error("Choose text files under 2 MB each.");
      texts.push(await file.text());
    }
    if (id === version) scan(texts);
  } catch (e) {
    if (id === version) {
      stop();
      $("error").textContent = "Scan stopped. " + e.message;
    }
  }
}
$("choose").onclick = () => $("files").click();
$("files").onchange = (e) => {
  stop();
  read([...e.target.files], version);
  e.target.value = "";
};
$("paste").onclick = () => {
  stop();
  scan([$("text").value]);
  $("text").value = "";
};
$("demo").onclick = () => {
  stop();
  scan([example]);
};
$("agency").onchange = view;
$("load").onclick = () => $("snapshot").click();
$("snapshot").onchange = async (e) => {
  try {
    const file = e.target.files[0];
    if (!file) return;
    const json = JSON.parse(await file.text()),
      rows = Array.isArray(json) ? json : json.maids;
    if (!Array.isArray(rows)) throw Error();
    compare([], rows, Number($("agency").value));
    baseline = rows;
    mode = "Maid List JSON";
    view();
  } catch {
    $("error").textContent = "Could not load the snapshot. Check the format under How matching works.";
  } finally {
    e.target.value = "";
  }
};
$("remember").onclick = () => {
  baseline = items.map((i) => ({
    profile: { ...i.profile, agencyId: Number($("agency").value) },
    sourceDate: i.updated,
  }));
  mode = "current scan, held in this tab";
  view();
};
$("stop").onclick = () => {
  stop();
  view();
};
$("watch").onclick = async () => {
  if (!window.showDirectoryPicker) {
    $("error").textContent = "Folder watching requires Chrome or Edge. You can still open text files.";
    return;
  }
  try {
    const folder = await window.showDirectoryPicker({ mode: "read" });
    stop();
    const id = version;
    let busy = false;
    async function tick() {
      if (busy || version !== id) return;
      busy = true;
      try {
        const files = [];
        for await (const handle of folder.values())
          if (handle.kind === "file" && /\.txt$/i.test(handle.name)) files.push(await handle.getFile());
        files.sort((a, b) => a.name.localeCompare(b.name));
        await read(files, id);
      } catch {
        if (id === version) {
          stop();
          $("error").textContent = "Folder access stopped. Choose the folder again.";
        }
      } finally {
        busy = false;
      }
    }
    $("stop").hidden = false;
    timer = setInterval(tick, 15000);
    await tick();
  } catch (e) {
    if (e.name !== "AbortError")
      $("error").textContent = "Cannot watch that folder. Open local text files instead.";
  }
};
$("clear").onclick = () => {
  stop();
  items = [];
  baseline = [];
  scanned = "";
  $("text").value = "";
  view();
};
view();
