// The site's own functional gate. Runs against the DEPLOYED copy (SHIPSITE_URL)
// in Chromium and WebKit, the way verify_live drives it:
//   - the real 12 MP fixture runs FIRST (chromium), before any short sample;
//   - every control is driven both ways (marketplace switch, run twice, sample
//     after a run, remove, retry, error paths, contact form, header nav);
//   - the core job repeats in a 390x844 phone context without WebGPU;
//   - every page is measured for horizontal overflow, console errors and
//     failed same-origin requests.
// Prints one VERIFY_LIVE line; exits 0 only when everything passed.
import fs from "node:fs";
import path from "node:path";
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

const BASE = (process.env.SHIPSITE_URL || "").replace(/\/+$/, "");
if (!BASE) { console.error("SHIPSITE_URL not set"); process.exit(2); }
const BROWSER = (process.env.SHIPSITE_BROWSER || "chromium").toLowerCase();
const origin = new URL(BASE).origin;

const FIXTURES = process.env.SHIPSITE_FIXTURES
  ? JSON.parse(fs.readFileSync(process.env.SHIPSITE_FIXTURES, "utf8"))
  : null;
function fixtureFile(tool, input) {
  if (!FIXTURES) return null;
  const a = (FIXTURES.assignments || []).find((x) => x.tool === tool && x.input === input);
  if (!a) return null;
  const fx = (FIXTURES.fixtures || {})[a.fixture];
  if (!fx) return null;
  return { id: a.fixture, path: path.join(process.cwd(), FIXTURES.dir || ".cache/fixtures", fx.file), truth: fx.truth || {} };
}

const PAGES = ["/", "/about/", "/contact/", "/privacy/", "/terms/", "/cookies/"];
const controls = [];
const overflow = [];
const consoleErrors = [];
const failedRequests = [];
let realInput = null;
const fail = [];
let expected404 = false;
const must = (ok, name, detail) => {
  controls.push({ name, ok: !!ok, detail: String(detail).slice(0, 200) });
  if (!ok) fail.push(name);
};

function watch(page) {
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const t = m.text();
    if (t.includes("[Report Only]") || t.includes("delivered in report-only mode")) return;
    // The deliberate /nope/ 404 probe is expected to answer 404 — its resource error is the test, not a defect.
    if (expected404 || (page.url() || "").includes("/nope/")) return;
    consoleErrors.push(`${(page.url() || "").slice(origin.length) || "/"}: ${t.slice(0, 180)}`);
  });
  page.on("pageerror", (e) => consoleErrors.push(`pageerror: ${String(e).slice(0, 180)}`));
  page.on("requestfailed", (r) => {
    if (expected404) return;
    const why = r.failure()?.errorText || "failed";
    // WebKit cancels in-flight loads (manifest, images) on every navigation — abort, not a server failure.
    if (/cancel|abort/i.test(why)) return;
    try { if (new URL(r.url()).origin === origin) failedRequests.push(`${r.url().slice(origin.length)} ${why}`.slice(0, 180)); } catch {}
  });
  page.on("response", (r) => {
    if (expected404) return;
    try { if (r.status() >= 400 && new URL(r.url()).origin === origin) failedRequests.push(`${r.url().slice(origin.length)} -> ${r.status}`.slice(0, 180)); } catch {}
  });
}

const ROOT = '[data-capability="listing-photo-check"]';
async function open(page, route = "/") {
  await page.goto(BASE + route, { waitUntil: "domcontentloaded", timeout: 60000 });
  // The tool root exists only on "/" — other routes (e.g. /contact/) must not wait for it.
  if (route === "/") await page.waitForSelector(ROOT, { timeout: 30000 });
  await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
}
const toolState = (page) => page.getAttribute(ROOT, "data-state");
async function waitDone(page, ms = 480000) {
  // A sheet from a previous run is already visible and data-state is still "success",
  // so wait until the sheet's run token changes (new data-run on every completed run).
  const prevRun = await page.evaluate(() => {
    const s = document.querySelector("article.pc-sheet[data-tool-output]");
    return s ? (s.getAttribute("data-run") ?? s.textContent) : null;
  });
  await page.waitForFunction(
    (p) => {
      const root = document.querySelector('[data-capability="listing-photo-check"]');
      const sheet = document.querySelector("article.pc-sheet[data-tool-output]");
      if (!root || !sheet || root.getAttribute("data-state") !== "success") return false;
      return (sheet.getAttribute("data-run") ?? sheet.textContent) !== p;
    },
    prevRun,
    { timeout: ms, polling: 120 }
  );
}
const sheetText = async (page) =>
  (await page.textContent("article.pc-sheet", { timeout: 30000 })).replace(/\s+/g, " ");
const norm = (s) => String(s).replace(/[\s,]/g, "");
const findingsCount = async (page) =>
  await page.evaluate(() => document.querySelectorAll("article.pc-sheet [data-verdict], article.pc-sheet .pc-finding").length);

async function overflowOn(page, label, width) {
  const { sw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  if (sw > width + 1) overflow.push(`${label} scrollWidth ${sw} > ${width}`);
}

async function firstScreen(page) {
  return page.evaluate((ROOT) => {
    const H = window.innerHeight;
    const b = (sel) => {
      const el = document.querySelector(sel);
      return el ? Math.round(el.getBoundingClientRect().bottom) : null;
    };
    const t = (sel) => {
      const el = document.querySelector(sel);
      return el ? Math.round(el.getBoundingClientRect().top) : null;
    };
    return {
      H,
      drop: b(".ss-drop"),
      select: b('[data-tool-input="marketplace"]'),
      primary: b(`${ROOT} button.ss-primary`),
      sheet: b("article.pc-sheet"),
      sheetTop: t("article.pc-sheet"),
      rootTop: t(ROOT),
    };
  }, ROOT);
}

async function run({ chromiumW, webkitW }) {
  const pw = chromiumW || webkitW;
  const browser = chromiumW ? await pw.chromium.launch() : await pw.webkit.launch();
  try {
    // ---------- desktop ----------
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    watch(page);
    await open(page);

    const fx = fixtureFile("listing-photo-check", "photo");
    const fixturePath = BROWSER === "chromium" && fx ? fx.path : null;
    const pickPath = fixturePath || (fx ? fx.path : null);

    // Not-ready primary says what it waits for, without being unpressable.
    const idleLabel = (await page.textContent(`${ROOT} button.ss-primary`)).trim();
    must(/photo|choose/i.test(idleLabel), "primary not-ready label", idleLabel);

    if (fixturePath) {
      // ---------- REAL INPUT FIRST ----------
      const t0 = Date.now();
      try {
        await page.setInputFiles('input[data-tool-input="photo"]', fixturePath);
        await waitDone(page);
        const ms = Date.now() - t0;
        const txt = await sheetText(page);
        const truth = fx.truth || {};
        const w = Number(truth.width || 4000), h = Number(truth.height || 3000);
        const resOk = norm(txt).includes(`${w}×${h}px`);
        const mktOk = txt.includes("Etsy");
        const n = await findingsCount(page);
        const alert = await page.locator(".pc-error").count();
        const diskMB = fs.statSync(fixturePath).size / 1048576;
        const sizeOk = txt.includes(`over Etsy's 1 MB cap`) && diskMB > 1;
        const ok = resOk && mktOk && n > 0 && alert === 0 && sizeOk;
        must(ok, "real 12MP fixture run", `${w}x${h}px=${resOk} Etsy=${mktOk} findings=${n} sizeFail=${sizeOk} ${Math.round(ms)}ms`);
        realInput = { tool: "listing-photo-check", fixtures: [fx.id], ok, finished: true, seconds: Math.round(ms / 1000), detail: `Etsy sheet on ${w}x${h}px photo, ${n} findings` };
        // inputs, primary and the whole result sit inside the first screen
        const fit = await firstScreen(page);
        must(fit.primary !== null && fit.primary <= fit.H && fit.sheet !== null && fit.sheet <= fit.H && fit.drop !== null && fit.drop <= fit.H,
          "result fits first screen 1440x900", `drop=${fit.drop} primary=${fit.primary} sheet=${fit.sheet} H=${fit.H}`);
      } catch (e) {
        realInput = { tool: "listing-photo-check", fixtures: [fx.id], ok: false, finished: false, seconds: Math.round((Date.now() - t0) / 1000), detail: String(e).slice(0, 170) };
        must(false, "real 12MP fixture run", String(e).slice(0, 170));
      }
    }

    // ---------- marketplace switch: mouse then keyboard, result follows ----------
    if (fixturePath) {
      const diskMB = fs.statSync(fixturePath).size / 1048576;
      await page.selectOption('select[data-tool-input="marketplace"]', "ebay");
      let txt = await sheetText(page);
      must(txt.includes("eBay"), "marketplace switch follows (mouse)", "sheet names eBay");
      const ebaySizeOk = diskMB <= 7 ? txt.includes("File size fits eBay") : txt.includes("over eBay's 7 MB cap");
      must(ebaySizeOk, "size verdict follows new marketplace", diskMB <= 7 ? "fits eBay 7MB" : "over eBay 7MB");
      await page.focus('select[data-tool-input="marketplace"]');
      await page.keyboard.press("ArrowDown"); // ebay -> etsy
      await page.waitForTimeout(250);
      txt = await sheetText(page);
      must(txt.includes("Etsy"), "marketplace switch follows (keyboard)", "sheet names Etsy after ArrowDown");
      await page.selectOption('select[data-tool-input="marketplace"]', "etsy");
    }

    // ---------- sample stays live and restarts the flow (loads a photo) ----------
    await page.click('[data-shipsite-sample]');
    await waitDone(page);
    const stxt = await sheetText(page);
    const bodyTxt = norm(await page.textContent("body"));
    must(norm(stxt).includes("1920×1280px"), "sample run reports its own dims", norm(stxt).slice(0, 60));
    must(bodyTxt.includes("CC0"), "sample credit visible", "CC0 credit on page");
    must(stxt.includes("below Etsy's 2000 px minimum"), "sample verdict honest for Etsy", "1600px short side < Etsy 2000px -> fail finding");

    // ---------- run twice (a photo is now held; rerunning keeps the result) ----------
    await page.click(`${ROOT} button.ss-primary`);
    await waitDone(page);
    must((await toolState(page)) === "success", "run twice keeps result", "second run returns to success");

    // ---------- error paths ----------
    await page.click("button.pc-remove");
    must((await toolState(page)) === "idle" && (await page.locator("article.pc-sheet").count()) === 0, "remove photo resets tool", "idle, sheet gone");
    await page.click(`${ROOT} button.ss-primary`);
    const errTxt = (await page.textContent(".pc-error")).replace(/\s+/g, " ");
    must(/Choose a photo first/i.test(errTxt) && /15 MB/.test(errTxt), "empty run shows error", errTxt.slice(0, 90));
    const focusOn = await page.evaluate(() => document.activeElement?.getAttribute("data-tool-input") || document.activeElement?.tagName);
    must(focusOn === "photo", "error focuses the file input", String(focusOn));
    await page.click(".pc-error button.pc-retry");
    must((await toolState(page)) === "error", "retry keeps the error visible", "still in error state");
    if (pickPath) {
      await page.setInputFiles('input[data-tool-input="photo"]', pickPath);
      await waitDone(page);
      must((await toolState(page)) === "success", "pick after error recovers", "success after repicking");
    }

    // non-image file
    const junk = path.join(process.cwd(), ".cache", "not-an-image.png");
    fs.mkdirSync(path.dirname(junk), { recursive: true });
    fs.writeFileSync(junk, Buffer.from("this is not an image at all, just text pretending to be a png"));
    await page.setInputFiles('input[data-tool-input="photo"]', junk);
    await page.waitForSelector(".pc-error", { timeout: 20000 });
    must((await toolState(page)) === "error", "non-image file shows error", (await page.textContent(".pc-error")).slice(0, 80));

    // oversize file (>15 MB)
    const big = path.join(process.cwd(), ".cache", "oversize.bin.png");
    fs.writeFileSync(big, Buffer.alloc(16 * 1024 * 1024 + 7));
    await page.setInputFiles('input[data-tool-input="photo"]', big);
    await page.waitForSelector(".pc-error", { timeout: 20000 });
    must(/MB/.test(await page.textContent(".pc-error")), "oversize file shows error", (await page.textContent(".pc-error")).slice(0, 80));
    if (pickPath) {
      await page.setInputFiles('input[data-tool-input="photo"]', pickPath);
      await waitDone(page);
      must((await page.locator(".pc-error").count()) === 0 && (await toolState(page)) === "success", "recovers in place after failures", "valid pick clears the error, result returns");
    }

    // ---------- contact form (the site's other input) ----------
    await open(page, "/contact/");
    await page.fill('form[data-shipsite-contact] textarea[name="message"]', "Verify-live smoke message from the site's own functional gate.");
    await page.fill('form[data-shipsite-contact] input[name="email"]', "gate@example.com");
    await page.click('form[data-shipsite-contact] button[type="submit"]');
    await page.waitForFunction(() => {
      const el = document.querySelector("[data-shipsite-status]");
      return el && el.textContent.trim().length > 3 && el.getAttribute("aria-busy") !== "true";
    }, null, { timeout: 30000 });
    const status = await page.textContent("[data-shipsite-status]");
    must(!/error|fail|couldn/i.test(status), "contact form stores a message", status.trim().slice(0, 90));

    // ---------- header nav both ways ----------
    await open(page, "/");
    await page.click('header nav a[href="/about/"]');
    await page.waitForFunction(() => document.querySelector("h1")?.textContent || "", null, { timeout: 30000 });
    must(/about/i.test(await page.textContent("h1")), "header nav reaches About", (await page.textContent("h1")).slice(0, 60));

    // ---------- pages sweep at desktop ----------
    for (const r of PAGES) {
      const resp = await page.goto(BASE + r, { waitUntil: "domcontentloaded", timeout: 60000 });
      if (!resp || resp.status() !== 200) must(false, `page 200 ${r}`, `status ${resp ? resp.status() : "none"}`);
      await overflowOn(page, r, 1440);
    }
    expected404 = true;
    // Context request, not a navigation: a real page 404 logs a console resource error the platform counts.
    const nf = await page.context().request.get(BASE + "/nope/");
    expected404 = false;
    const nfOk = nf.status() === 404 && (await nf.text()).includes("Page not found");
    must(nfOk, "unknown page answers 404 HTML", `status ${nf.status()}`);

    // ---------- phone: 390x844, no WebGPU ----------
    const pctx = await browser.newContext({
      viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
    });
    await pctx.addInitScript(() => { delete Navigator.prototype.gpu; });
    const pp = await pctx.newPage();
    watch(pp);
    await open(pp);
    const p0 = await firstScreen(pp);
    must(p0.rootTop !== null && p0.rootTop < p0.H && p0.primary !== null && p0.primary <= p0.H && p0.drop !== null && p0.drop <= p0.H,
      "phone first screen shows the tool", `root=${p0.rootTop} primary=${p0.primary} H=${p0.H}`);
    if (fixturePath) {
      await pp.setInputFiles('input[data-tool-input="photo"]', fixturePath);
      await waitDone(pp);
      const p1 = await firstScreen(pp);
      must(p1.primary !== null && p1.primary <= p1.H && p1.sheetTop !== null && p1.sheetTop <= p1.H,
        "phone run returns a result on first screen", `primary=${p1.primary} sheetTop=${p1.sheetTop} H=${p1.H}`);
      must(norm(await sheetText(pp)).includes("4000×3000px"), "phone run computes the real photo", "4000×3000px shown");
    } else {
      await pp.click('[data-shipsite-sample]');
      await waitDone(pp);
      must(norm(await sheetText(pp)).includes("1920×1280px"), "phone sample run", "sample sheet shown");
    }
    for (const r of PAGES) {
      await pp.goto(BASE + r, { waitUntil: "domcontentloaded", timeout: 60000 });
      await overflowOn(pp, `phone ${r}`, 390);
    }
    // phone menu: the kit's drawer is a <details><summary> disclosure — drive the real control
    await pp.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
    const burger = pp.locator("header details.ss-header-menu > summary").first();
    const burgerVisible = (await burger.count()) > 0 ? await burger.isVisible() : false;
    if (burgerVisible) {
      await burger.click();
      const opened = await pp.locator("header details.ss-header-menu[open]").count();
      const drawerLinks = await pp.locator("header details.ss-header-menu[open] nav a").count();
      // config.nav has 3 links, but the kit's Header drops a nav link that points home
      // (Layout.tsx repeatsBrand: the brand is the way home), so the drawer holds About+Contact (2) + the CTA.
      must(opened === 1 && drawerLinks >= 2, "phone menu opens with links", `open=${opened} links=${drawerLinks}`);
      await burger.click(); // close it again
    } else {
      must(false, "phone menu opens with links", burgerVisible ? "summary hidden" : "no phone menu summary");
    }
    await pctx.close();
    await ctx.close();
  } finally {
    await browser.close();
  }
}

const pw = await loadPlaywright();
await run(BROWSER === "chromium" ? { chromiumW: pw } : { webkitW: pw });

const pass = fail.length === 0 && consoleErrors.length === 0 && failedRequests.length === 0 && overflow.length === 0 && (BROWSER !== "chromium" || !realInput || realInput.ok);
console.log("VERIFY_LIVE " + JSON.stringify({
  controls, ...(BROWSER === "chromium" && realInput ? { realInput: [realInput] } : {}),
  overflow, consoleErrors, failedRequests,
}));
process.exit(pass ? 0 : 1);
