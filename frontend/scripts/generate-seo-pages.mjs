import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const projectDir = dirname(dirname(fileURLToPath(import.meta.url)));
const distDir = join(projectDir, "dist");
const template = await readFile(join(distDir, "index.html"), "utf8");

const pages = [
  {
    path: "/",
    title: "North East Indian Maid Agency Singapore | AT The Agency",
    documentTitle: "At The Agency",
    description: "AT THE AGENCY is a Singapore employment agency helping households find domestic helpers, including North East Indian and Indian Nepali candidates.",
    heading: "Verified domestic helpers for Singapore families",
    copy: "AT The Agency, formerly Rinzin Agency, matches Singapore households with verified domestic helpers and provides recruitment, placement and after-placement support.",
  },
  {
    path: "/search-maids",
    title: "Indian Maid Agency in Singapore | AT The Agency",
    description: "Browse verified North East Indian, Indian Nepali, Filipino, Indonesian and Myanmar domestic helpers available through AT The Agency in Singapore.",
    heading: "Search verified domestic helpers in Singapore",
    copy: "Compare available helpers by nationality, experience and household-care skills. AT The Agency supports Singapore families through selection, placement and after-placement care.",
  },
  {
    path: "/maid-hiring-guide",
    title: "Domestic Helper Hiring Guide Singapore | AT The Agency",
    description: "Compare new, transfer and ex-Singapore helpers, learn what to check in profiles and prepare questions before choosing a domestic helper in Singapore.",
    heading: "A practical guide to choosing a domestic helper",
    copy: "Compare a household's needs with each candidate's recorded experience and current circumstances. This guide explains common placement categories and questions to ask; it is not a substitute for checking current Ministry of Manpower requirements.",
    sections: [
      {
        heading: "Compare placement categories",
        paragraphs: [
          "These labels describe a candidate's current or previous location, not her personality, ability or suitability. Review the individual profile and confirm details with the agency.",
        ],
        table: {
          headers: ["Factor", "New or fresh", "Transfer", "Ex-Singapore"],
          rows: [
            ["Current location", "Outside Singapore", "In Singapore", "Outside Singapore"],
            ["Experience to review", "Overseas work and references", "Recent duties and reason for transfer", "Previous Singapore work and references"],
            ["What to plan for", "Arrival and household orientation", "Transfer steps and current eligibility", "Return placement steps and updated availability"],
          ],
        },
      },
      {
        heading: "Questions to ask when comparing profiles",
        items: [
          "Which duties and care responsibilities has the candidate actually performed?",
          "What languages does the profile record, and how would you communicate day to day?",
          "What are the candidate's expectations, availability and preferred working arrangements?",
          "Which details or references should the agency confirm before an interview?",
        ],
      },
      {
        heading: "A considered selection process",
        orderedItems: [
          "Write down the household duties, schedule and care needs.",
          "Shortlist profiles using recorded experience and skills relevant to those needs.",
          "Ask the agency to confirm current availability and any important profile details.",
          "Discuss expectations directly during an interview and leave time for questions.",
          "Before deciding, review the written terms and confirm current official requirements.",
        ],
      },
    ],
    faq: [
      {
        question: "How do I choose between a new, transfer or ex-Singapore helper?",
        answer: "Start with the duties and care needs in your household. Compare each candidate's recorded experience, skills, communication preferences and current circumstances. The category alone does not determine suitability.",
      },
      {
        question: "Does a transfer helper always start sooner?",
        answer: "Not necessarily. Timing depends on the individual case, current eligibility, approvals and arrangements. Confirm the latest requirements and expected steps with the agency before making plans.",
      },
      {
        question: "Does a profile guarantee that a helper is available?",
        answer: "No. Profile details and availability can change. Ask the agency to confirm current availability and verify any important experience or reference before deciding.",
      },
      {
        question: "What should I ask before arranging an interview?",
        answer: "Explain the duties, schedule and care needs clearly. Ask about relevant experience, communication, expectations and any training needs, then confirm the interview time and format with the agency.",
      },
    ],
  },
  {
    path: "/darjeeling-maids-singapore",
    title: "Darjeeling Maid Agency Singapore | AT The Agency",
    description: "Looking for a Darjeeling or North East Indian domestic helper in Singapore? Ask AT The Agency about profiles from Darjeeling, Sikkim, Manipur, Mizoram, Arunachal Pradesh and Assam.",
    heading: "Darjeeling & North East Indian Helpers in Singapore",
    copy: "AT The Agency helps Singapore families explore domestic-helper profiles from Darjeeling and other North East Indian regions. Ask about suitable profiles and current availability.",
    image: "/darjeeling-domestic-helper-singapore.png",
    imageAlt: "Illustrative domestic helper portrait for Darjeeling and North East Indian recruitment enquiries in Singapore",
    imageWidth: 500,
    imageHeight: 500,
  },
  {
    path: "/about",
    title: "North East Indian Maid Specialists | AT The Agency Singapore",
    description: "Learn about AT The Agency, a Singapore employment agency specializing in verified North East Indian and Indian Nepali domestic helpers.",
    heading: "About AT The Agency",
    copy: "Formerly Rinzin Agency, AT The Agency helps Singapore employers find suitable domestic helpers, with specialist recruitment from Darjeeling, Manipur, Sikkim, Mizoram, Arunachal Pradesh and Assam.",
  },
  {
    path: "/agency",
    title: "Maid Agency Services in Singapore | AT The Agency",
    description: "Explore domestic-helper recruitment, matching, placement and support services from AT The Agency in Singapore.",
    heading: "Domestic-helper agency services in Singapore",
    copy: "Our team assists employers with helper selection, compatibility matching, placement administration and continued support throughout the employment journey.",
  },
  {
    path: "/faq",
    title: "Domestic Helper Hiring FAQ | AT The Agency Singapore",
    description: "Get answers about finding, hiring and supporting a domestic helper through AT The Agency in Singapore.",
    heading: "Domestic-helper hiring questions answered",
    copy: "Read practical answers about helper selection, eligibility, placement steps, interviews, documentation and support after placement.",
  },
  {
    path: "/enquiry2",
    title: "Maid Agency Enquiry | AT The Agency Singapore",
    description: "Send an enquiry to AT The Agency for help finding a suitable domestic helper in Singapore.",
    heading: "Tell us what kind of helper your household needs",
    copy: "Share your care needs, household preferences and preferred experience. Our placement team will review your enquiry and help identify suitable candidates.",
  },
  {
    path: "/apply-as-maid",
    title: "Apply as a Domestic Helper | AT The Agency Singapore",
    description: "Apply to join AT The Agency's domestic-helper recruitment network for placement opportunities in Singapore.",
    heading: "Apply as a domestic helper",
    copy: "Submit your experience, skills and employment information for review by the AT The Agency recruitment team.",
  },
  {
    path: "/services/housekeeping",
    title: "Housekeeping Helpers in Singapore | AT The Agency",
    description: "Find domestic helpers experienced in cleaning, laundry, cooking and everyday household organization in Singapore.",
    heading: "Housekeeping helpers for Singapore homes",
    copy: "Find helpers with experience in routine cleaning, laundry, meal preparation, household organization and maintaining a safe, comfortable home.",
  },
  {
    path: "/services/elderly-care",
    title: "Elderly Care Helpers in Singapore | AT The Agency",
    description: "Find compassionate domestic helpers experienced in elderly care, companionship and daily assistance in Singapore.",
    heading: "Domestic helpers experienced in elderly care",
    copy: "Explore candidates with relevant experience supporting seniors with daily routines, mobility, companionship, meal preparation and household needs.",
  },
  {
    path: "/services/infant-care",
    title: "Infant Care Helpers in Singapore | AT The Agency",
    description: "Find verified domestic helpers experienced in newborn, infant and toddler care for Singapore families.",
    heading: "Domestic helpers experienced in infant care",
    copy: "Find candidates familiar with feeding routines, bathing, sleep schedules, hygiene, safe supervision and everyday support for families with young children.",
  },
  {
    path: "/services/kid-care",
    title: "Child Care Helpers in Singapore | AT The Agency",
    description: "Find domestic helpers experienced in child care, school routines, meals and safe supervision in Singapore.",
    heading: "Domestic helpers experienced in child care",
    copy: "Explore helpers who can support school routines, meals, play, household organization and attentive supervision for growing children.",
  },
];

const escapeHtml = (value) => value
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

const navigation = `
  <nav aria-label="Public website pages">
    <a href="/">Home</a>
    <a href="/search-maids/">Search Maids</a>
    <a href="/maid-hiring-guide/">Hiring Guide</a>
    <a href="/darjeeling-maids-singapore/">Darjeeling &amp; Indian Helpers</a>
    <a href="/services/housekeeping/">Housekeeping</a>
    <a href="/services/elderly-care/">Elderly Care</a>
    <a href="/services/infant-care/">Infant Care</a>
    <a href="/services/kid-care/">Child Care</a>
    <a href="/about/">About</a>
    <a href="/faq/">FAQ</a>
    <a href="/enquiry2/">Enquire</a>
  </nav>`;

// The snapshot is a visible, useful fallback until the React route loads and
// remains usable for visitors who do not run client-side JavaScript.
const snapshotStyles = `<style id="seo-snapshot-styles">
  .seo-snapshot {
    max-width: 72rem;
    margin: 0 auto;
    padding: 2rem 1.25rem;
    color: #0f172a;
    font: 16px/1.65 system-ui, sans-serif;
  }
  .seo-snapshot h1 { margin: 0 0 1rem; font-size: clamp(2rem, 5vw, 3rem); line-height: 1.15; }
  .seo-snapshot h2 { margin: 2rem 0 0.75rem; font-size: 1.5rem; line-height: 1.3; }
  .seo-snapshot p { max-width: 68ch; }
  .seo-snapshot a { color: #0e4e5e; text-decoration: underline; text-underline-offset: 0.2em; }
  .seo-snapshot nav { display: flex; flex-wrap: wrap; gap: 0.75rem 1.25rem; margin-top: 2rem; }
  .seo-snapshot img { max-width: 100%; height: auto; }
  .seo-snapshot table { width: 100%; border-collapse: collapse; text-align: left; }
  .seo-snapshot th, .seo-snapshot td { border: 1px solid #cbd5e1; padding: 0.75rem; vertical-align: top; }
  .seo-snapshot-home {
    box-sizing: border-box;
    max-width: none;
    min-height: 100vh;
    margin: 0;
    padding: clamp(2.5rem, 7vw, 5.5rem) max(1.25rem, calc((100vw - 72rem) / 2 + 1.25rem));
    background: linear-gradient(135deg, #f8fbfa 0%, #eef5f3 68%, #ffffff 100%);
  }
  .seo-snapshot-home h1 {
    max-width: 22ch;
    color: #0b2024;
    font-size: clamp(2.5rem, 6vw, 4.5rem);
    font-weight: 700;
    letter-spacing: -0.035em;
  }
  .seo-snapshot-home > p {
    max-width: 58ch;
    color: #42545a;
    font-size: clamp(1rem, 2vw, 1.25rem);
    line-height: 1.7;
  }
  .seo-snapshot-home nav {
    max-width: 72rem;
    border-top: 1px solid #d7e3e1;
    padding-top: 1.25rem;
  }
  .seo-snapshot-home nav a {
    display: inline-flex;
    border: 1px solid #d8e3e1;
    border-radius: 999px;
    background: #ffffff;
    padding: 0.55rem 0.85rem;
    color: #0b2024;
    font-size: 0.9rem;
    font-weight: 600;
    text-decoration: none;
    transition: background-color 150ms ease, color 150ms ease, border-color 150ms ease;
  }
  .seo-snapshot-home nav a:hover {
    border-color: #0b2024;
    background: #0b2024;
    color: #ffffff;
  }
  .seo-snapshot-loading {
    box-sizing: border-box;
    display: grid;
    min-height: 100vh;
    margin: 0;
    padding: 1.5rem;
    place-items: center;
    background: linear-gradient(135deg, #f8fbfa 0%, #eef5f3 68%, #ffffff 100%);
  }
  .seo-snapshot-loading__mark {
    width: 2.5rem;
    height: 2.5rem;
    border: 3px solid #d7e3e1;
    border-top-color: #d0ad26;
    border-radius: 50%;
    animation: seo-snapshot-spin 900ms linear infinite;
  }
  .seo-snapshot-sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    clip-path: inset(50%);
  }
  @keyframes seo-snapshot-spin {
    to { transform: rotate(360deg); }
  }
  @media (prefers-reduced-motion: reduce) {
    .seo-snapshot-home nav a,
    .seo-snapshot-loading__mark { transition: none; animation: none; }
  }
</style>`;

for (const page of pages) {
  const canonicalPath = page.path === "/" ? "/" : `${page.path}/`;
  const canonical = `https://rinzinagency.com${canonicalPath}`;
  const image = page.image
    ? `<figure><img src="${escapeHtml(page.image)}" alt="${escapeHtml(page.imageAlt)}" width="500" height="500" /><figcaption>Illustrative portrait; candidate backgrounds and experience vary by profile.</figcaption></figure>`
    : "";
  const sections = (page.sections ?? []).map((section) => {
    const paragraphs = (section.paragraphs ?? []).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("");
    const list = (items, tag) => items?.length
      ? `<${tag}>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</${tag}>`
      : "";
    const table = section.table
      ? `<table><thead><tr>${section.table.headers.map((cell) => `<th>${escapeHtml(cell)}</th>`).join("")}</tr></thead><tbody>${section.table.rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table>`
      : "";
    return `<section><h2>${escapeHtml(section.heading)}</h2>${paragraphs}${list(section.items, "ul")}${list(section.orderedItems, "ol")}${table}</section>`;
  }).join("");
  const faqContent = (page.faq ?? []).length
    ? `<section><h2>Frequently asked questions</h2>${page.faq.map((item) => `<article><h3>${escapeHtml(item.question)}</h3><p>${escapeHtml(item.answer)}</p></article>`).join("")}</section>`
    : "";
  const snapshotClass = page.path === "/" ? "seo-snapshot seo-snapshot-home" : "seo-snapshot";
  const content = `<main class="${snapshotClass}"><h1>${escapeHtml(page.heading)}</h1><p>${escapeHtml(page.copy)}</p>${image}${sections}${faqContent}${navigation}</main>`;
  const initialContent = page.path === "/"
    ? `<main class="seo-snapshot-loading" role="status" aria-label="Loading AT The Agency"><span class="seo-snapshot-loading__mark" aria-hidden="true"></span><span class="seo-snapshot-sr-only">Loading AT The Agency</span></main>`
    : content;
  const webpageSchema = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${canonical}#webpage`,
    url: canonical,
    name: page.title,
    description: page.description,
    ...(page.image ? {
      primaryImageOfPage: {
        "@type": "ImageObject",
        url: `https://rinzinagency.com${page.image}`,
        caption: page.imageAlt,
      },
    } : {}),
    isPartOf: { "@id": "https://rinzinagency.com/#website" },
    about: { "@id": "https://rinzinagency.com/#agency" },
  }).replaceAll("<", "\\u003c");
  const faqSchema = (page.faq ?? []).length
    ? `<script type="application/ld+json">${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: page.faq.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      }).replaceAll("<", "\\u003c")}</script>`
    : "";
  let html = template
    .replace(/<title>.*?<\/title>/s, `<title>${escapeHtml(page.documentTitle ?? page.title)}</title>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*("\s*\/?>)/s, `$1${escapeHtml(page.description)}$2`)
    .replace(/(<meta\s+property="og:title"\s+content=")[^"]*("\s*\/?>)/s, `$1${escapeHtml(page.title)}$2`)
    .replace(/(<meta\s+property="og:description"\s+content=")[^"]*("\s*\/?>)/s, `$1${escapeHtml(page.description)}$2`)
    .replace(/(<meta\s+name="twitter:title"\s+content=")[^"]*("\s*\/?>)/s, `$1${escapeHtml(page.title)}$2`)
    .replace(/(<meta\s+name="twitter:description"\s+content=")[^"]*("\s*\/?>)/s, `$1${escapeHtml(page.description)}$2`)
    .replace(/(<meta\s+property="og:url"\s+content=")[^"]*("\s*\/?>)/s, `$1${canonical}$2`)
    .replace(/(<meta\s+property="og:image"\s+content=")[^"]*("\s*\/?>)/s, `$1${escapeHtml(page.image ? `https://rinzinagency.com${page.image}` : "https://rinzinagency.com/favicon.png")}$2`)
    .replace(/(<meta\s+property="og:image:alt"\s+content=")[^"]*("\s*\/?>)/s, `$1${escapeHtml(page.imageAlt ?? "AT The Agency brand emblem")}$2`)
    .replace(/(<meta\s+property="og:image:width"\s+content=")[^"]*("\s*\/?>)/s, `$1${page.imageWidth ?? 1254}$2`)
    .replace(/(<meta\s+property="og:image:height"\s+content=")[^"]*("\s*\/?>)/s, `$1${page.imageHeight ?? 1254}$2`)
    .replace(/(<meta\s+name="twitter:image"\s+content=")[^"]*("\s*\/?>)/s, `$1${escapeHtml(page.image ? `https://rinzinagency.com${page.image}` : "https://rinzinagency.com/favicon.png")}$2`)
    .replace(/(<meta\s+name="twitter:image:alt"\s+content=")[^"]*("\s*\/?>)/s, `$1${escapeHtml(page.imageAlt ?? "AT The Agency brand emblem")}$2`)
    .replace(/(<link\s+rel="canonical"\s+href=")[^"]*("\s*\/?>)/s, `$1${canonical}$2`)
    .replace("</head>", `<script type="application/ld+json">${webpageSchema}</script>\n${faqSchema}\n${snapshotStyles}\n</head>`)
    .replace('<div id="root"></div>', `<div id="root">${initialContent}</div>`);

  if (page.path === "/") {
    html = html.replace(
      /(<body>[\s\S]*?)<noscript>[\s\S]*?<\/noscript>/,
      (_match, bodyContent) =>
        `${bodyContent}<noscript><style>.seo-snapshot-loading { display: none !important; }</style>${content}</noscript>`,
    );
  }

  const outputPath = page.path === "/"
    ? join(distDir, "index.html")
    : join(distDir, page.path.slice(1), "index.html");
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, html, "utf8");
}

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${pages.map((page) => {
  const canonicalPath = page.path === "/" ? "/" : `${page.path}/`;
  const imageEntry = page.image
    ? `\n    <image:image><image:loc>https://rinzinagency.com${escapeHtml(page.image)}</image:loc><image:title>${escapeHtml(page.title)}</image:title><image:caption>${escapeHtml(page.imageAlt ?? page.title)}</image:caption></image:image>`
    : "";
  return `  <url>\n    <loc>https://rinzinagency.com${canonicalPath}</loc>${imageEntry}\n  </url>`;
}).join("\n")}\n</urlset>\n`;
await writeFile(join(distDir, "sitemap.xml"), sitemapXml, "utf8");
await writeFile(
  join(distDir, "sitemap.txt"),
  `${pages.map((page) => `https://rinzinagency.com${page.path === "/" ? "/" : `${page.path}/`}`).join("\n")}\n`,
  "utf8",
);

console.log(`Generated ${pages.length} crawlable public route snapshots.`);
