// checks/measure-pages.mjs — page facts the build cannot prove alone:
// every route answers 200, canonical/sitemap/robots agree on the site's own
// paths, the og:image is a real raster asset, the 404 page is a real page.
import fs from "node:fs";

const BASE = process.env.SHIPSITE_URL;
if (!BASE) { console.error("SHIPSITE_URL not set"); process.exit(2); }
const origin = new URL(BASE).origin;
const PAGES = ["/", "/about/", "/contact/", "/privacy/", "/terms/", "/cookies/"];
const out = [];
let bad = 0;
const measure = (name, ok, value, unit, detail) => {
  out.push({ name, ok: !!ok, value, unit, detail: String(detail).slice(0, 120) });
  console.log(`MEASURE ${JSON.stringify(out[out.length - 1])}`);
  if (!ok) bad += 1;
};
const get = async (p) => {
  const r = await fetch(BASE + p, { redirect: "follow" });
  const body = r.status < 500 ? await r.text() : "";
  return { status: r.status, body, headers: r.headers };
};

const results = {};
for (const p of PAGES) {
  const r = await get(p);
  results[p] = r;
  measure(`route 200 ${p}`, r.status === 200, r.status, "status", (r.body.match(/<title>([^<]*)<\/title>/) || [])[1] || "no title");
  const canonical = (r.body.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  const cPath = canonical ? new URL(canonical, BASE).pathname : null;
  measure(`canonical path ${p}`, cPath === p, cPath || "missing", "path", `host ${canonical ? new URL(canonical, BASE).host : "-"}`);
  const h1Text = (r.body.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || ["", ""])[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  measure(`h1 present ${p}`, h1Text.length > 0, h1Text.slice(0, 60), "text", "first heading names the page");
}

const home = results["/"].body;
const footerOk = ["/about/", "/contact/", "/privacy/", "/terms/", "/cookies/"].every((p) => home.includes(`href="${p}"`));
measure("footer links every page", footerOk, ["/about/", "/contact/", "/privacy/", "/terms/", "/cookies/"].filter((p) => home.includes(`href="${p}"`)).length, "links", "about/ contact/ privacy/ terms/ cookies/");

const robots = await get("/robots.txt");
const sitemapLine = (robots.body.match(/^Sitemap:\s*(\S+)$/m) || [])[1];
measure("robots.txt sitemap line", robots.status === 200 && /^Sitemap: https?:\/\//m.test(robots.body), sitemapLine || "missing", "url", "search engines are pointed at the sitemap");
const canHome = (results["/"].body.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
const pubHost = sitemapLine ? new URL(sitemapLine).host : null;
measure("sitemap host matches canonical host", !!pubHost && !!canHome && pubHost === new URL(canHome).host, pubHost || "missing", "host", "robots.txt, canonical and og share the site's one public address");

const sm = await get("/sitemap.xml");
const smUrls = [...sm.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1], BASE).pathname);
// PRD §6.7: indexable pages are listed; the 4 trust pages are noindex and stay out.
const INDEXABLE = ["/", "/about/"];
const NOINDEX = ["/contact/", "/privacy/", "/terms/", "/cookies/"];
const missingIdx = INDEXABLE.filter((p) => !smUrls.includes(p));
const wronglyListed = NOINDEX.filter((p) => smUrls.includes(p));
const noindexOk = NOINDEX.every((p) => /noindex/i.test(results[p].body || ""));
measure(
  "sitemap matches index policy",
  sm.status === 200 && missingIdx.length === 0 && wronglyListed.length === 0 && noindexOk,
  smUrls.length,
  "urls",
  missingIdx.length ? `not listed: ${missingIdx.join(",")}`
    : wronglyListed.length ? `noindex pages listed: ${wronglyListed.join(",")}`
    : noindexOk ? "2 indexable listed, 4 noindex absent + meta" : "trust pages missing noindex meta"
);

const og = (home.match(/<meta property="og:image" content="([^"]+)"/) || [])[1];
if (og) {
  const ogPath = new URL(og, BASE).pathname;
  measure("og:image set, not svg", !/\.svg($|\?)/i.test(ogPath), ogPath, "path", "shared links get a raster card");
  try {
    const r = await fetch(origin + ogPath);
    const type = r.headers.get("content-type") || "";
    const buf = Buffer.from(await r.arrayBuffer());
    const raster = type.startsWith("image/") && !type.includes("svg") && buf.length > 10000;
    measure("og:image asset loads", r.status === 200 && raster, `${buf.length}B`, "bytes", type);
  } catch (e) {
    measure("og:image asset loads", false, "fetch failed", "bytes", String(e).slice(0, 80));
  }
} else {
  measure("og:image set, not svg", false, "missing", "path", "no og:image meta on home");
}

const nf = await get("/nope-not-a-page/");
measure("unknown page 404 HTML", nf.status === 404 && /Page not found/.test(nf.body) && nf.body.includes('href="/"'), nf.status, "status", "404 page with a way home");

const sample = await fetch(origin + "/samples/listing-photo.jpg");
measure("sample photo asset", sample.status === 200 && (sample.headers.get("content-type") || "").startsWith("image/jpeg"), sample.status, "status", sample.headers.get("content-type") || "-");

const legal = await Promise.all(["/privacy/", "/terms/", "/cookies/"].map(async (p) => ({ p, body: results[p].body })));
const legalOk = legal.every((l) => l.body.includes("Marketplace Listing Photo Checker"));
measure("legal pages name the site", legalOk, legal.filter((l) => l.body.includes("Marketplace Listing Photo Checker")).length, "pages", "privacy/ terms/ cookies/");

process.exit(bad === 0 ? 0 : 1);
