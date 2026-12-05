// Builds the static site from src/i18n/*.json. No dependencies.
//
//   SITE_EMAIL=<contact address> node src/build.mjs     # the real build
//   node src/build.mjs --preview                        # placeholder address
//
// Writes index.html and privacy/index.html for English at the root, and the
// same pair under /<code>/ for every other language, plus 404.html,
// sitemap.xml and robots.txt. The output is committed: GitHub Pages serves
// it as is, with no build step on the server.
//
// The root page must keep showing the privacy policy: Google Play links to
// https://biyonik.github.io/cube2048-privacy/ as the app's privacy policy.
// That is why the home page carries the full policy, not only a link to it.
//
// The contact address is not kept in this repository's sources: it comes
// from SITE_EMAIL at build time and lands only in the generated pages.

import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = dirname(fileURLToPath(import.meta.url));
const OUT = join(SRC, "..");
const BASE = "https://biyonik.github.io/cube2048-privacy/";
const BASE_PATH = "/cube2048-privacy/";
const PLAY = "https://play.google.com/store/apps/details?id=com.ahmetaltun.cube2048";
const PREVIEW = process.argv.includes("--preview");
const EMAIL = process.env.SITE_EMAIL || (PREVIEW ? "contact@example.invalid" : "");
if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(EMAIL)) {
  console.error("Set SITE_EMAIL to the contact address (or pass --preview for a placeholder).");
  process.exit(1);
}
if (PREVIEW) console.warn("PREVIEW build: placeholder contact address. Do not publish.");
const YEAR = 2026;
const ORDER = ["en", "tr", "de", "es", "fr", "pt", "ru", "ar", "ja", "ko", "zh-tw"];

const captions = JSON.parse(readFileSync(join(SRC, "captions.json"), "utf8"));
const L = {};
for (const f of readdirSync(join(SRC, "i18n"))) {
  if (!f.endsWith(".json")) continue;
  const d = JSON.parse(readFileSync(join(SRC, "i18n", f), "utf8"));
  L[d.code] = d;
}
const langs = ORDER.filter((c) => L[c]);
const missing = ORDER.filter((c) => !L[c]);
if (missing.length) console.warn("missing languages:", missing.join(", "));

// ── helpers ────────────────────────────────────────────────────────────

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const html = (s) => String(s).replaceAll("{email}", EMAIL);
const dirOf = (code) => (code === "en" ? "" : `${code}/`);
const pagePath = (code, page) => dirOf(code) + (page === "privacy" ? "privacy/" : "");
const depth = (code, page) => (code === "en" ? 0 : 1) + (page === "privacy" ? 1 : 0);
const up = (n) => "../".repeat(n);

function cap(t, key) {
  const c = captions[key][t.captionKey];
  const join = ["ja", "zh"].includes(t.captionKey) ? "" : " ";
  return { kicker: c.kicker, caption: c.caption.replace(/\n/g, join) };
}

// ── icons ──────────────────────────────────────────────────────────────

const svg = (body, vb = "0 0 24 24", extra = "") =>
  `<svg viewBox="${vb}" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${extra}>${body}</svg>`;
const I = {
  globe: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>'),
  chev: svg('<path d="M6 9l6 6 6-6"/>', "0 0 24 24", ' class="chev"'),
  play: svg('<path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z" fill="currentColor" stroke="none"/>'),
  shield: svg('<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6L12 3z"/><path d="M8.8 12.2l2.2 2.2 4.3-4.5"/>'),
  left: svg('<path d="M15 5l-7 7 7 7"/>'),
  right: svg('<path d="M9 5l7 7-7 7"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  hand: svg('<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12m0-1.5v-2a1.5 1.5 0 0 1 3 0V12m0-1a1.5 1.5 0 0 1 3 0v4.5a5.5 5.5 0 0 1-5.5 5.5h-.8a5 5 0 0 1-3.9-1.9L4.6 16a1.6 1.6 0 0 1 2.3-2.2L8 15"/>'),
  mail: svg('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/>'),
  puzzle2048: svg('<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6" fill="currentColor"/>'),
  flow: svg('<path d="M12 3.5c3.2 4 5.5 7 5.5 10a5.5 5.5 0 0 1-11 0c0-3 2.3-6 5.5-10z"/><path d="M9.5 14.5a2.6 2.6 0 0 0 2.5 2.4"/>'),
  daily: svg('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><rect x="10" y="12.6" width="4" height="4" rx=".8" fill="currentColor"/>'),
  classic: svg('<path d="M12 2.8l8.2 4.6v9.2L12 21.2l-8.2-4.6V7.4L12 2.8z"/><path d="M3.8 7.4L12 12l8.2-4.6M12 12v9.2"/>'),
  pattern: svg('<rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="M3.5 9.2h17M3.5 14.8h17M9.2 3.5v17M14.8 3.5v17"/><path d="M3.8 3.8h5.4v5.4H3.8zM14.8 3.8h5.4v5.4h-5.4zM9.2 9.2h5.6v5.6H9.2zM3.8 14.8h5.4v5.4H3.8zM14.8 14.8h5.4v5.4h-5.4z" fill="currentColor" stroke="none"/>'),
  sprint: svg('<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M9.5 2.8h5M19 6.5l1.3-1.3"/>'),
  campaign: svg('<path d="M5 21V4M5 4.5c4-2 7 2 11 0v8.5c-4 2-7-2-11 0"/>'),
  zen: svg('<path d="M12 12c-2-2.6-3.6-4-5.5-4a4 4 0 0 0 0 8c1.9 0 3.5-1.4 5.5-4zm0 0c2 2.6 3.6 4 5.5 4a4 4 0 0 0 0-8c-1.9 0-3.5 1.4-5.5 4z"/>'),
  board: svg('<path d="M8 21V11h8v10M3 21v-6h5M16 21v-8h5v8M2 21h20"/><path d="M12 3l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2L8.8 5.3 11 5z" fill="currentColor" stroke="none"/>'),
  medal: svg('<path d="M8 3l2.5 6M16 3l-2.5 6"/><circle cx="12" cy="15" r="6"/><path d="M12 12.2l.9 1.8 2 .3-1.45 1.4.34 2-1.8-.95-1.8.95.35-2L9.1 14.3l2-.3z" fill="currentColor" stroke="none"/>'),
  cloud: svg('<path d="M7 18.5h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 9.1 4.7 4.7 0 0 0 7 18.5z"/><path d="M12 15.5v-5M9.8 12.6L12 10.4l2.2 2.2"/>'),
  noUser: svg('<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-3.6 3.9-6 7.5-6s6.7 2.4 7.5 6M3 3l18 18"/>'),
  noChart: svg('<path d="M4 20V10M10 20V4M16 20v-7M3 3l18 18"/>'),
  ad: svg('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M7 15l2.2-6 2.2 6M7.7 13h3M14 9v6h1.4a3 3 0 0 0 0-6H14z"/>'),
  target: svg('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>'),
  miss: svg('<path d="M12 3.5l9 15.5H3z"/><path d="M12 10v4"/><circle cx="12" cy="16.8" r=".9" fill="currentColor"/>'),
  route: svg('<circle cx="5.5" cy="18.5" r="2"/><circle cx="18.5" cy="5.5" r="2"/><path d="M7.5 18.5h6a3.5 3.5 0 0 0 0-7h-3a3.5 3.5 0 0 1 0-7h6"/>'),
  pad: svg('<path d="M7 8h10a4.5 4.5 0 0 1 4.4 5.4l-.8 3.8a2.3 2.3 0 0 1-4 .9L14.7 16H9.3l-1.9 2.1a2.3 2.3 0 0 1-4-.9l-.8-3.8A4.5 4.5 0 0 1 7 8z"/><path d="M8 11v3M6.5 12.5h3"/><circle cx="16" cy="11.5" r=".6" fill="currentColor"/><circle cx="17.5" cy="13.5" r=".6" fill="currentColor"/>'),
};

const MODES = [
  ["puzzle2048", "hue-gold"], ["flow", "hue-blue"], ["daily", "hue-orange"], ["classic", "hue-violet"],
  ["pattern", "hue-violet"], ["sprint", "hue-red"], ["campaign", "hue-orange"], ["zen", "hue-green"],
];
const STEP_HUES = ["hue-gold", "hue-blue", "hue-green"];
const SIZE_HUES = ["hue-violet", "hue-gold", "hue-blue", "hue-red", "hue-green", "hue-orange"];
const FACE = ["#f5f5f5", "#fdd835", "#43a047", "#1e88e5", "#e53935", "#fb8c00"];
const SHOTS = ["01_legends", "02_question", "03_shapes", "04_modes", "05_tutor", "06_sizes", "07_campaign", "08_daily"];
const SHOT_KEYS = ["legends", "question", "shapes", "modes", "tutor", "sizes", "campaign", "daily"];

// ── drawings ───────────────────────────────────────────────────────────

let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function faceGrid(n) {
  seed = 3 + n * 7;
  let cells = "";
  for (let i = 0; i < n * n; i++) cells += `<b style="--f:${FACE[Math.floor(rnd() * 6)]}"></b>`;
  return `<div class="face" style="--n:${n}" aria-hidden="true">${cells}</div>`;
}

const poly = (pts, fill) =>
  `<polygon points="${pts.map((p) => p.map((v) => v.toFixed(2)).join(",")).join(" ")}" fill="${fill}" stroke="#0f0f18" stroke-width="2.4" stroke-linejoin="round"/>`;
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const shade = (id) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient></defs>`;

function pyramid() {
  // One face of nine triangles.
  const A = [60, 8], B = [8, 104], C = [112, 104];
  const P = (i, j) => (i === 0 ? A : lerp(lerp(A, B, i / 3), lerp(A, C, i / 3), j / i));
  const pick = [2, 4, 1, 3, 0, 5];
  seed = 5; let out = "";
  for (let i = 0; i < 3; i++) for (let j = 0; j <= i; j++) {
    out += poly([P(i, j), P(i + 1, j), P(i + 1, j + 1)], FACE[pick[Math.floor(rnd() * 6)]]);
    if (j < i) out += poly([P(i, j), P(i + 1, j + 1), P(i, j + 1)], FACE[pick[Math.floor(rnd() * 6)]]);
  }
  return `<svg viewBox="0 0 120 112" aria-hidden="true">${shade("shp")}<polygon points="60,8 8,104 112,104" fill="#0f0f18" stroke="#0f0f18" stroke-width="8" stroke-linejoin="round"/>${out}<polygon points="60,8 8,104 112,104" fill="url(#shp)"/></svg>`;
}

function skewed() {
  // A face of five: a centre square on its point, four corner triangles.
  const s = [[10, 10], [110, 10], [110, 110], [10, 110]];
  const m = [[60, 10], [110, 60], [60, 110], [10, 60]];
  const cols = [FACE[4], FACE[3], FACE[1], FACE[2]];
  let out = poly(m, FACE[0]);
  for (let i = 0; i < 4; i++) out += poly([s[i], m[i], m[(i + 3) % 4]], cols[i]);
  return `<svg viewBox="0 0 120 120" aria-hidden="true">${shade("shs")}<rect x="6" y="6" width="108" height="108" rx="8" fill="#0f0f18"/>${out}<rect x="10" y="10" width="100" height="100" fill="url(#shs)"/></svg>`;
}

function dodeca() {
  // A face of eleven: a centre pentagon, five edges, five corners.
  const c = [60, 62], R = 54;
  const O = [...Array(5)].map((_, i) => { const a = (-90 + i * 72) * Math.PI / 180; return [c[0] + R * Math.cos(a), c[1] + R * Math.sin(a)]; });
  const In = O.map((p) => lerp(c, p, 0.42));
  const cols = [FACE[4], FACE[1], FACE[3], FACE[5], FACE[2]];
  let out = poly(In, FACE[0]);
  for (let i = 0; i < 5; i++) {
    const n = (i + 1) % 5, p = (i + 4) % 5;
    const a1 = lerp(O[i], O[n], 0.36), a2 = lerp(O[i], O[p], 0.36);
    const b1 = lerp(O[n], O[i], 0.36);
    out += poly([O[i], a1, In[i], a2], cols[i]);
    out += poly([a1, b1, In[n], In[i]], cols[(i + 2) % 5]);
  }
  const outline = O.map((p) => p.map((v) => v.toFixed(2)).join(",")).join(" ");
  return `<svg viewBox="0 0 120 120" aria-hidden="true">${shade("shd")}<polygon points="${outline}" fill="#0f0f18" stroke="#0f0f18" stroke-width="8" stroke-linejoin="round"/>${out}<polygon points="${outline}" fill="url(#shd)"/></svg>`;
}
function hyper() {
  // The two twin cubes: one 2x2 face of each, and the link a roll takes.
  const face = (x, y, cols) => {
    let out = `<rect x="${x - 4}" y="${y - 4}" width="54" height="54" rx="7" fill="#0f0f18"/>`;
    for (let i = 0; i < 4; i++) {
      const cx = x + (i % 2) * 23, cy = y + Math.floor(i / 2) * 23;
      out += poly([[cx, cy], [cx + 23, cy], [cx + 23, cy + 23], [cx, cy + 23]], cols[i]);
    }
    return out + `<rect x="${x}" y="${y}" width="46" height="46" fill="url(#shh)"/>`;
  };
  const link = `<path d="M60 22c26 0 38 12 38 38" fill="none" stroke="#b4a2ff" stroke-width="3" stroke-dasharray="5 5" stroke-linecap="round"/><path d="M92 54l6 7 5-8" fill="none" stroke="#b4a2ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<svg viewBox="0 0 120 120" aria-hidden="true">${shade("shh")}${face(8, 8, [FACE[4], FACE[1], FACE[3], FACE[2]])}${face(66, 66, [FACE[2], FACE[5], FACE[0], FACE[4]])}${link}</svg>`;
}

const SHAPES = [pyramid(), skewed(), dodeca(), hyper()];

// Each prism's glint and whether it is cursed, in the app's order.
const PRISMS = [
  ["#ff7a9c", false], ["#7cf29a", false], ["#ffd54f", false], ["#6fe3ff", false], ["#b4a2ff", false],
  ["#ffb347", false], ["#9cd0ff", false], ["#ff9ef0", false], ["#ff5d5d", true],
];

// ── page parts ─────────────────────────────────────────────────────────

function head(t, page, r) {
  const isPrivacy = page === "privacy";
  const title = isPrivacy ? t.meta.privacyTitle : t.meta.title;
  const desc = isPrivacy ? t.meta.privacyDescription : t.meta.description;
  const url = BASE + pagePath(t.code, page);
  const alts = langs.map((c) => `<link rel="alternate" hreflang="${L[c].htmlLang}" href="${BASE + pagePath(c, page)}">`).join("\n  ");
  const ld = isPrivacy ? "" : `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "MobileApplication",
    name: t.appName,
    alternateName: "2048 Cube: Twist & Merge",
    description: t.meta.description,
    operatingSystem: "Android",
    applicationCategory: "GameApplication",
    applicationSubCategory: "Puzzle",
    inLanguage: langs.map((c) => L[c].htmlLang),
    image: BASE + "assets/img/icon-512.png",
    screenshot: SHOTS.map((s) => `${BASE}assets/shots/${t.code}/${s}.webp`),
    installUrl: PLAY,
    url,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    softwareVersion: "1.4.0",
  }).replace(/</g, "\\u003c")}</script>`;
  const latin = !["ja", "ko", "zh-tw", "ar", "ru"].includes(t.code);
  return `<!doctype html>
<html lang="${t.htmlLang}" dir="${t.dir}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <meta name="theme-color" content="#07061a">
  <meta name="color-scheme" content="dark">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <link rel="canonical" href="${url}">
  ${alts}
  <link rel="alternate" hreflang="x-default" href="${BASE + pagePath("en", page)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="2048 Cube: Twist &amp; Merge">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${BASE}assets/og/${t.code}.jpg">
  <meta property="og:image:width" content="1024">
  <meta property="og:image:height" content="500">
  <meta property="og:locale" content="${t.shotDir.replace("-", "_")}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="${r}favicon.ico" sizes="48x48">
  <link rel="icon" type="image/png" sizes="32x32" href="${r}assets/img/favicon-32.png">
  <link rel="apple-touch-icon" href="${r}assets/img/apple-touch-icon.png">
  <link rel="preload" href="${r}assets/fonts/FredokaUI-Bold.woff" as="font" type="font/woff" crossorigin>
  ${latin ? `<link rel="preload" href="${r}assets/fonts/Lexend-Regular.woff" as="font" type="font/woff" crossorigin>` : ""}
  <link rel="stylesheet" href="${r}assets/site.css?v=${VERSION}">
  ${ld}
</head>`;
}

function langMenu(t, page, r) {
  const items = langs.map((c) => {
    const o = L[c];
    const cur = c === t.code ? ' aria-current="true"' : "";
    return `<li><a href="${r}${pagePath(c, page)}" hreflang="${o.htmlLang}" lang="${o.htmlLang}" data-lang="${c}"${cur}>${esc(o.native)}</a></li>`;
  }).join("");
  return `<details class="lang">
        <summary aria-label="${esc(t.ui.language)}: ${esc(t.native)}">${I.globe}<span>${esc(t.native)}</span>${I.chev}</summary>
        <ul>${items}</ul>
      </details>`;
}

function header(t, page, r) {
  const home = r + dirOf(t.code);
  const h = page === "home" ? "" : home || "./";
  const nav = [
    ["how", t.ui.navHow], ["modes", t.ui.navModes], ["shapes", t.ui.navShapes],
    ["screens", t.ui.navScreens], ["privacy", t.ui.navPrivacy],
  ].map(([id, label]) => {
    const here = id === "privacy" && page === "privacy";
    return `<a href="${here ? "#top" : `${h}#${id}`}"${here ? ' aria-current="page"' : ""}>${esc(label)}</a>`;
  }).join("");
  return `<a class="skip" href="#main">${esc(t.ui.skip)}</a>
<div class="sky" aria-hidden="true"></div>
<header class="top" id="top">
  <div class="wrap">
    <a class="brand" href="${home || "./"}" aria-label="${esc(t.appName)} · ${esc(t.ui.home)}">
      <img src="${r}assets/img/icon-160.webp" width="40" height="40" alt="">
      <b>${esc(t.appName)}</b>
    </a>
    <nav class="nav" aria-label="${esc(t.appName)}">${nav}</nav>
    <div class="top-actions">
      ${langMenu(t, page, r)}
      <a class="key key--sm" href="${PLAY}&amp;hl=${t.playLang}" rel="noopener"><span>${I.play}${esc(t.ui.getItShort)}</span></a>
    </div>
  </div>
</header>`;
}

function footer(t, page, r) {
  const home = r + dirOf(t.code);
  const langLinks = langs.map((c) => `<li><a href="${r}${pagePath(c, page)}" hreflang="${L[c].htmlLang}" lang="${L[c].htmlLang}" data-lang="${c}">${esc(L[c].native)}</a></li>`).join("");
  return `<footer class="foot">
  <div class="wrap">
    <div>
      <a class="brand" href="${home || "./"}"><img src="${r}assets/img/icon-160.webp" width="40" height="40" alt=""><b>${esc(t.appName)}</b></a>
      <p class="tag">${esc(t.footer.tagline)}</p>
      <a class="key key--sm" href="${PLAY}&amp;hl=${t.playLang}" rel="noopener"><span>${I.play}${esc(t.ui.getIt)}</span></a>
    </div>
    <div>
      <h2>${esc(t.footer.contact)}</h2>
      <ul>
        <li><a href="${home}privacy/">${esc(t.footer.privacy)}</a></li>
        <li><a href="mailto:${EMAIL}">${EMAIL}</a></li>
        <li><a href="${PLAY}&amp;hl=${t.playLang}" rel="noopener">Google Play</a></li>
      </ul>
    </div>
    <div>
      <h2>${esc(t.ui.language)}</h2>
      <ul class="langs">${langLinks}</ul>
    </div>
    <div class="legal">
      <p>© ${YEAR} ${esc(t.appName)}. ${esc(t.footer.rights)}</p>
      <p>${esc(t.footer.google)}</p>
    </div>
  </div>
</footer>`;
}

function langData(t, page, r) {
  const data = { current: t.code, langs: {} };
  for (const c of langs) {
    const o = L[c];
    data.langs[c] = { lang: o.htmlLang, dir: o.dir, native: o.native, suggest: o.ui.langSuggest, switch: o.ui.langSwitch, close: o.ui.close, href: r + pagePath(c, page) };
  }
  return `<script type="application/json" id="lang-data">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}

function policy(t, level) {
  // level 2: the policy is the page (h1 + h2 sections); 3: inside the home page.
  const p = t.policy;
  const H = level === 2 ? "h1" : "h2";
  const S = level === 2 ? "h2" : "h3";
  const toc = p.sections.map((s) => `<li><a href="#${s.id}">${esc(s.title)}</a></li>`).join("");
  const body = p.sections.map((s) => `<section id="${s.id}" aria-labelledby="${s.id}-h"><${S} id="${s.id}-h">${esc(s.title)}</${S}>${html(s.html)}</section>`).join("\n        ");
  return `<div class="policy">
      <div class="policy-head">
        <div>
          <${H} class="title-drop" id="privacy-policy">${esc(p.title)}</${H}>
          <p class="updated">${esc(p.updatedLabel)}: <time datetime="2026-12">${esc(p.updated)}</time></p>
        </div>
        <a class="key key--night key--sm" href="mailto:${EMAIL}"><span>${I.mail}${EMAIL}</span></a>
      </div>
      <nav class="toc slab" aria-label="${esc(t.ui.contents)}">
        <b>${esc(t.ui.contents)}</b>
        <ol>${toc}</ol>
      </nav>
      <article class="policy-body">
        <p class="intro">${html(p.intro)}</p>
        ${body}
        <p class="note socket">${esc(p.translationNote)}</p>
      </article>
    </div>`;
}

// ── pages ──────────────────────────────────────────────────────────────

function home(t) {
  const r = up(depth(t.code, "home"));
  const legends = cap(t, "legends");
  const hl = `&amp;hl=${t.playLang}`;
  const steps = t.how.steps.map((s, i) => `<li class="slab reveal ${STEP_HUES[i]}"><span class="num">${i + 1}</span><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join("");
  const modes = MODES.map(([k, hue]) => {
    const m = t.modes.items[k];
    return `<li class="mode slab hued reveal ${hue}"><span class="glyph">${I[k]}</span><h3>${esc(m.name)}</h3><p>${esc(m.text)}</p></li>`;
  }).join("");
  const sizes = [2, 3, 4, 5, 6, 7].map((n, i) => `<li class="size slab reveal ${SIZE_HUES[i]}">${faceGrid(n)}<span class="tag">${n}x${n}</span><small>${esc(t.sizes.stickers.replace("{n}", 6 * n * n))}</small></li>`).join("");
  const shapes = t.shapes.items.map((s, i) => `<li class="shape slab reveal">${SHAPES[i]}<div><h3>${esc(s.name)}</h3><p>${esc(s.text)}</p></div></li>`).join("");
  const cubes = t.shapes.cubes.map((c) => `<li class="socket"><b>${esc(c.name)}</b><span>${esc(c.text)}</span></li>`).join("");
  const shots = SHOTS.map((s, i) => {
    const c = cap(t, SHOT_KEYS[i]);
    const alt = `${c.kicker}: ${c.caption}`;
    return `<li><figure><button type="button" data-full="${r}assets/shots/${t.code}/${s}.webp" aria-label="${esc(alt)}"><div class="phone socket"><img src="${r}assets/shots/${t.code}/${s}.webp" width="540" height="960" alt="${esc(alt)}" loading="lazy" decoding="async"></div></button><figcaption>${esc(c.caption)}</figcaption></figure></li>`;
  }).join("");
  const pgsIcons = ["board", "medal", "cloud"];
  const pgsHues = ["hue-gold", "hue-violet", "hue-blue"];
  const pgs = t.games.items.map((g, i) => `<li class="slab hued reveal ${pgsHues[i]}"><span class="glyph">${I[pgsIcons[i]]}</span><h3>${esc(g.title)}</h3><p>${esc(g.text)}</p></li>`).join("");
  const prisms = t.prism.items.map((p, i) => {
    const [glint, cursed] = PRISMS[i];
    const tag = cursed ? ` <em class="curse">${esc(t.prism.cursed)}</em>` : "";
    return `<li class="socket" style="--pc:${glint}"><b>${esc(p.name)}${tag}</b><span>${esc(p.text)}</span></li>`;
  }).join("");
  const reviewIcons = ["target", "miss", "route"];
  const reviewHues = ["hue-gold", "hue-red", "hue-green"];
  const review = t.review.items.map((g, i) => `<li class="slab hued reveal ${reviewHues[i]}"><span class="glyph">${I[reviewIcons[i]]}</span><h3>${esc(g.title)}</h3><p>${esc(g.text)}</p></li>`).join("");
  const glanceIcons = ["noUser", "noChart", "ad", "pad"];
  const glanceHues = ["hue-green", "hue-blue", "hue-gold", "hue-violet"];
  const glance = t.glance.items.map((g, i) => `<li class="slab hued reveal ${glanceHues[i]}"><b>${I[glanceIcons[i]]}${esc(g.title)}</b><p>${esc(g.text)}</p></li>`).join("");
  const tutor = cap(t, "tutor"), campaign = cap(t, "campaign"), modesCap = cap(t, "modes"), sizesCap = cap(t, "sizes"), shapesCap = cap(t, "shapes");

  return `${head(t, "home", r)}
<body class="page-home">
${header(t, "home", r)}
<main id="main">
  <section class="hero" aria-labelledby="hero-title">
    <div class="pool" aria-hidden="true"></div>
    <div class="wrap">
      <div class="hero-text">
        <span class="kicker hue-gold">${esc(legends.kicker)}</span>
        <h1 class="title-drop" id="hero-title">${esc(legends.caption)}</h1>
        <p class="lede">${esc(t.hero.lede)}</p>
        <p class="sub">${esc(t.hero.sub)}</p>
        <div class="cta">
          <a class="key" href="${PLAY}${hl}" rel="noopener"><span>${I.play}${esc(t.ui.getIt)}</span></a>
          <a class="key key--night" href="#privacy-policy"><span>${I.shield}${esc(t.ui.navPrivacy)}</span></a>
        </div>
        <ul class="facts">${t.hero.facts.map((f, i) => `<li class="${["hue-gold", "hue-green", "hue-blue", "hue-violet"][i]}">${esc(f)}</li>`).join("")}</ul>
      </div>
      <div class="hero-cube">
        <div class="stage" aria-label="${esc(t.hero.cubeLabel)}">
          <img class="fallback" src="${r}assets/img/icon-512.png" width="512" height="512" alt="${esc(t.appName)}">
        </div>
        <p class="stage-hint">${I.hand}${esc(t.hero.cubeHint)}</p>
      </div>
    </div>
  </section>

  <hr class="seam">
  <section id="how" aria-labelledby="how-title">
    <div class="wrap">
      <div class="section-head center reveal">
        <span class="kicker hue-blue">${esc(t.how.kicker)}</span>
        <h2 class="title-drop" id="how-title">${esc(t.how.title)}</h2>
      </div>
      <ol class="steps">${steps}</ol>
    </div>
  </section>

  <section id="modes" aria-labelledby="modes-title">
    <div class="wrap">
      <div class="section-head reveal">
        <span class="kicker hue-violet">${esc(modesCap.kicker)}</span>
        <h2 class="title-drop" id="modes-title">${esc(modesCap.caption)}</h2>
        <p>${esc(t.modes.lede)}</p>
      </div>
      <ul class="modes">${modes}</ul>
    </div>
  </section>

  <section id="sizes" aria-labelledby="sizes-title">
    <div class="wrap">
      <div class="section-head center reveal">
        <span class="kicker hue-orange">${esc(sizesCap.kicker)}</span>
        <h2 class="title-drop" id="sizes-title">${esc(sizesCap.caption)}</h2>
        <p>${esc(t.sizes.text)}</p>
      </div>
      <ul class="sizes">${sizes}</ul>
    </div>
  </section>

  <section id="shapes" aria-labelledby="shapes-title">
    <div class="wrap">
      <div class="section-head reveal">
        <span class="kicker hue-red">${esc(shapesCap.kicker)}</span>
        <h2 class="title-drop" id="shapes-title">${esc(shapesCap.caption)}</h2>
        <p>${esc(t.shapes.text)}</p>
      </div>
      <ul class="shapes">${shapes}</ul>
      <div class="variants slab reveal">
        <h3>${esc(t.shapes.cubesTitle)}</h3>
        <ul>${cubes}</ul>
      </div>
    </div>
  </section>

  <section id="learn" aria-label="${esc(tutor.kicker)} · ${esc(campaign.kicker)}">
    <div class="wrap">
      <div class="feature reveal">
        <div class="feature-text">
          <span class="kicker hue-green">${esc(tutor.kicker)}</span>
          <h2 class="title-drop">${esc(tutor.caption)}</h2>
          <p>${esc(t.tutor.text)}</p>
        </div>
        <div class="feature-media"><div class="phone socket"><img src="${r}assets/shots/${t.code}/05_tutor.webp" width="540" height="960" alt="${esc(tutor.kicker)}: ${esc(tutor.caption)}" loading="lazy" decoding="async"></div></div>
      </div>
      <div class="feature flip reveal">
        <div class="feature-text">
          <span class="kicker hue-orange">${esc(campaign.kicker)}</span>
          <h2 class="title-drop">${esc(campaign.caption)}</h2>
          <p>${esc(t.campaign.text)}</p>
        </div>
        <div class="feature-media"><div class="phone socket"><img src="${r}assets/shots/${t.code}/07_campaign.webp" width="540" height="960" alt="${esc(campaign.kicker)}: ${esc(campaign.caption)}" loading="lazy" decoding="async"></div></div>
      </div>
    </div>
  </section>

  <section id="prism-run" aria-labelledby="prism-title">
    <div class="wrap">
      <div class="section-head reveal">
        <span class="kicker hue-violet">${esc(t.prism.kicker)}</span>
        <h2 class="title-drop" id="prism-title">${esc(t.prism.title)}</h2>
        <p>${esc(t.prism.text)}</p>
      </div>
      <div class="variants prisms slab reveal"><ul>${prisms}</ul></div>
    </div>
  </section>

  <section id="review" aria-labelledby="review-title">
    <div class="wrap">
      <div class="section-head center reveal">
        <span class="kicker hue-gold">${esc(t.review.kicker)}</span>
        <h2 class="title-drop" id="review-title">${esc(t.review.title)}</h2>
        <p>${esc(t.review.text)}</p>
      </div>
      <ul class="pgs">${review}</ul>
    </div>
  </section>

  <section id="screens" aria-labelledby="screens-title">
    <div class="wrap">
      <div class="gallery-head section-head reveal" style="max-width:none">
        <div>
          <span class="kicker hue-blue">${esc(t.screens.kicker)}</span>
          <h2 class="title-drop" id="screens-title">${esc(t.screens.title)}</h2>
        </div>
        <div class="gallery-ctrl">
          <button class="key key--night key--icon" type="button" data-scroll="-1" aria-label="${esc(t.ui.prev)}"><span>${I.left}</span></button>
          <button class="key key--night key--icon" type="button" data-scroll="1" aria-label="${esc(t.ui.next)}"><span>${I.right}</span></button>
        </div>
      </div>
      <ul class="shots">${shots}</ul>
    </div>
    <dialog class="lightbox" id="lightbox">
      <img src="data:," alt="">
      <form method="dialog"><button class="key key--night key--icon" aria-label="${esc(t.ui.close)}"><span>${I.close}</span></button></form>
    </dialog>
  </section>

  <section id="play-games" aria-labelledby="pgs-title">
    <div class="wrap">
      <div class="section-head center reveal">
        <span class="kicker hue-green">${esc(t.games.kicker)}</span>
        <h2 class="title-drop" id="pgs-title">${esc(t.games.title)}</h2>
        <p>${esc(t.games.text)}</p>
      </div>
      <ul class="pgs">${pgs}</ul>
    </div>
  </section>

  <hr class="seam">
  <section id="privacy" aria-labelledby="privacy-policy">
    <div class="wrap">
      <div class="section-head reveal">
        <span class="kicker hue-green">${esc(t.glance.kicker)}</span>
        <p class="display glance-title">${esc(t.glance.title)}</p>
      </div>
      <ul class="glance">${glance}</ul>
      ${policy(t, 3)}
      <div class="policy-foot"><a class="key key--night key--sm" href="${r}${pagePath(t.code, "privacy")}"><span>${I.shield}${esc(t.glance.standalone)}</span></a></div>
    </div>
  </section>
</main>
${footer(t, "home", r)}
${langData(t, "home", r)}
<script src="${r}assets/site.js?v=${VERSION}" defer></script>
</body>
</html>
`;
}

function privacyPage(t) {
  const r = up(depth(t.code, "privacy"));
  return `${head(t, "privacy", r)}
<body class="page-privacy">
${header(t, "privacy", r)}
<main id="main">
  <div class="wrap">
    <a class="crumb" href="${r}${dirOf(t.code) || ""}">${I.left}${esc(t.ui.backHome)}</a>
    ${policy(t, 2)}
  </div>
</main>
${footer(t, "privacy", r)}
${langData(t, "privacy", r)}
<script src="${r}assets/site.js?v=${VERSION}" defer></script>
</body>
</html>
`;
}

function notFound() {
  const t = L.en;
  const r = BASE_PATH; // a 404 is served at any depth: absolute paths only
  const h = head(t, "home", r)
    .replace(/  <link rel="canonical"[^\n]*\n/, "")
    .replace(/  <link rel="alternate"[^\n]*\n/g, "")
    .replace(/<script type="application\/ld\+json">.*<\/script>/, "")
    .replace(`<title>${esc(t.meta.title)}</title>`, `<title>404 · ${esc(t.appName)}</title>\n  <meta name="robots" content="noindex">`);
  return `${h}
<body>
<div class="sky" aria-hidden="true"></div>
<main id="main" class="lost">
  <div class="wrap">
    <p class="big title-drop">404</p>
    <h1 class="lost-title">${esc(t.ui.notFoundTitle)}</h1>
    <p class="lede lost-text">${esc(t.ui.notFoundText)}</p>
    <div class="cta">
      <a class="key" href="${r}"><span>${esc(t.ui.backHome)}</span></a>
      <a class="key key--night" href="${r}privacy/"><span>${I.shield}${esc(t.footer.privacy)}</span></a>
    </div>
  </div>
</main>
</body>
</html>
`;
}

// ── write ──────────────────────────────────────────────────────────────

const VERSION = "140-" + Math.floor(Date.now() / 1000).toString(36);

function write(rel, content) {
  const p = join(OUT, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content);
}

for (const c of langs) {
  const t = L[c];
  write(dirOf(c) + "index.html", home(t));
  write(dirOf(c) + "privacy/index.html", privacyPage(t));
}
write("404.html", notFound());
write(".nojekyll", "");
write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${BASE}sitemap.xml\n`);
const urls = langs.flatMap((c) => ["home", "privacy"].map((page) => {
  const alts = langs.map((a) => `    <xhtml:link rel="alternate" hreflang="${L[a].htmlLang}" href="${BASE + pagePath(a, page)}"/>`).join("\n");
  return `  <url>\n    <loc>${BASE + pagePath(c, page)}</loc>\n    <lastmod>2026-12-04</lastmod>\n${alts}\n    <xhtml:link rel="alternate" hreflang="x-default" href="${BASE + pagePath("en", page)}"/>\n  </url>`;
}));
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`);
console.log(`built ${langs.length} languages: ${langs.join(", ")}${PREVIEW ? " (PREVIEW)" : ""}`);
