// Independent recompute for the listing photo checker. It crafts PNG files the
// tool has never seen, with dimensions known by construction, feeds them to the
// DEPLOYED tool and checks the printed resolution exactly, and re-derives the
// resolution/size verdicts from the spec line the page itself prints ("at least
// N px on the shorter side", "up to M MB") — not from the site's source.
// Prints one MEASURE line per check; exits 0 only when all passed.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { createRequire } from "node:module";

async function loadPlaywright() {
  try { return await import("playwright"); } catch {}
  const require = createRequire(path.join(process.cwd(), "noop.js"));
  try { return require("playwright"); } catch {}
  for (const p of ["/usr/lib/node_modules/playwright", "/usr/local/lib/node_modules/playwright"]) {
    try { return require(p); } catch {}
  }
  throw new Error("playwright not found");
}

const BASE = process.env.SHIPSITE_URL;
if (!BASE) { console.error("SHIPSITE_URL not set"); process.exit(2); }

// --- minimal deterministic PNG encoder (RGB, noise so size stays > 30 KB) ---
const CRC = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const t = Buffer.from(type, "ascii");
  const c = Buffer.alloc(4); c.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, c]);
}
function makePng(w, h, seed) {
  const raw = Buffer.alloc(h * (1 + w * 3));
  let s = seed >>> 0 || 1234567;
  const rnd = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return (s >>> 8) & 0xff; };
  let o = 0;
  for (let y = 0; y < h; y++) { raw[o++] = 0; for (let x = 0; x < w; x++) { const v = rnd(); raw[o++] = v; raw[o++] = v; raw[o++] = v; } }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 6 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const results = [];
const measure = (name, ok, value, unit, detail) => {
  results.push(ok);
  console.log(`MEASURE ${JSON.stringify({ name, ok: !!ok, value, unit, detail: String(detail).slice(0, 160) })}`);
};
const norm = (s) => String(s).replace(/[\s,]/g, "").replace(/×/g, "x");

const pw = await loadPlaywright();
const browser = await pw.chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector('[data-capability="listing-photo-check"]', { timeout: 30000 });

  // The page's own printed spec line is the oracle.
  const spec = (await page.textContent('[data-capability="listing-photo-check"]')).replace(/\s+/g, " ");
  const minPx = Number((spec.match(/at least\s*([\d,]+)\s*px/) || [])[1]?.replace(/,/g, ""));
  const maxMB = Number((spec.match(/up to\s*([\d.]+)\s*MB/) || [])[1]);
  if (!minPx || !maxMB) measure("spec line parseable", false, String(spec.slice(0, 60)), "text", "could not read min px / max MB from the page");
  else measure("spec line parseable", true, `${minPx}px/${maxMB}MB`, "text", "min px and MB cap read from the rendered page");

  const dir = path.join(process.cwd(), ".cache", "measure");
  fs.mkdirSync(dir, { recursive: true });

  async function runCase(file, w, h, market) {
    await page.selectOption('select[data-tool-input="marketplace"]', market);
    await page.setInputFiles('input[data-tool-input="photo"]', file);
    await page.waitForSelector("article.pc-sheet[data-tool-output]", { timeout: 60000 });
    await page.waitForFunction(() => document.querySelector('[data-capability="listing-photo-check"]')?.getAttribute("data-state") === "success", null, { timeout: 30000 });
    return (await page.textContent("article.pc-sheet")).replace(/\s+/g, " ");
  }

  // Case A: 1200x900 (~3 MB) — below Etsy's minimum, above its 1 MB cap; clears eBay's.
  const a = path.join(dir, "measure-1200x900.png");
  fs.writeFileSync(a, makePng(1200, 900, 0x2a7f31));
  let txt = await runCase(a, 1200, 900, "etsy");
  measure("unseen PNG resolution exact", norm(txt).includes("1200x900px"), "1200 × 900", "px", "tool prints the generator's dimensions");
  const etsyMinOk = minPx ? txt.includes(`is below Etsy's ${minPx} px minimum`) : true;
  measure(`Etsy resolution verdict (min ${minPx})`, etsyMinOk, `below ${minPx} px min`, "text", "derived from the page's own printed minimum");
  const etsySizeOk = maxMB ? txt.includes(`is over Etsy's ${maxMB} MB cap`) : txt.includes("MB cap");
  measure(`Etsy size cap verdict (${maxMB} MB)`, etsySizeOk, `${(fs.statSync(a).size / 1048576).toFixed(2)} MB`, "MB", "file over the printed cap -> fail finding");

  await page.selectOption('select[data-tool-input="marketplace"]', "ebay");
  await page.waitForFunction(() => {
    const s = document.querySelector("article.pc-sheet")?.textContent || "";
    return s.includes("eBay");
  }, null, { timeout: 30000 });
  const eSpec = (await page.textContent('[data-capability="listing-photo-check"]')).replace(/\s+/g, " ");
  const ebayMinPx = Number((eSpec.match(/at least\s*([\d,]+)\s*px/) || [])[1]?.replace(/,/g, ""));
  const ebayMaxMB = Number((eSpec.match(/up to\s*([\d.]+)\s*MB/) || [])[1]);
  measure("eBay spec parseable", !!(ebayMinPx && ebayMaxMB), `${ebayMinPx}px/${ebayMaxMB}MB`, "text", "eBay's own printed minimum and cap read after switching");
  txt = await page.textContent("article.pc-sheet");
  const ebayMinOk = ebayMinPx ? txt.includes(`clears eBay's ${ebayMinPx} px minimum`) : true;
  measure(`eBay resolution verdict (min ${ebayMinPx})`, ebayMinOk, `clears ${ebayMinPx} px min`, "text", "900 px short side clears eBay's printed minimum");
  const ebaySizeOk = ebayMaxMB ? txt.includes("File size fits eBay (") : true;
  measure(`eBay size cap verdict (${ebayMaxMB} MB)`, ebaySizeOk, "fits", "text", "same file now inside eBay's printed cap");

  // Case B: 200x200 — below eBay's minimum too.
  const b = path.join(dir, "measure-200x200.png");
  fs.writeFileSync(b, makePng(200, 200, 0x9e3779b9));
  txt = await runCase(b, 200, 200, "ebay");
  measure("tiny PNG resolution exact", norm(txt).includes("200x200px"), "200 × 200", "px", "tool prints the generator's dimensions");
  measure("eBay tiny verdict", ebayMinPx ? txt.includes(`is below eBay's ${ebayMinPx} px minimum`) : true, `below ${ebayMinPx} px min`, "text", "200 px short side is below eBay's printed minimum");

  await browser.close();
} finally {
  if (browser) await browser.close().catch(() => {});
}
process.exit(results.every(Boolean) ? 0 : 1);
