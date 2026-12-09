import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const bilder = "/tmp/katalog-screens";

function chromePfad() {
  const fest = ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find((file) => existsSync(file));
  if (fest) return fest;
  const cache = path.join(process.env.HOME || "", ".cache/ms-playwright");
  if (!existsSync(cache)) return "";
  for (const name of readdirSync(cache)) {
    if (!name.startsWith("chromium")) continue;
    const kandidat = path.join(cache, name, "chrome-linux", "chrome");
    if (existsSync(kandidat)) return kandidat;
  }
  return "";
}

const chrome = chromePfad();
const playwrightPkg = ["/tmp/pw/node_modules/playwright-core/package.json", path.join(root, "node_modules/playwright-core/package.json")].find((file) => existsSync(file));
const skip = !chrome || !playwrightPkg ? "Chrome oder Playwright fehlt, Lauf übersprungen" : false;

function box(seite, selector) {
  return seite.locator(selector).first().boundingBox();
}

test("Mieten und Kaufen haben dieselben Maße", { skip, timeout: 180000 }, async () => {
  const { chromium } = createRequire(playwrightPkg)("playwright-core");
  const port = 8917;
  mkdirSync(bilder, { recursive: true });
  const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: path.join(root, "dist"), stdio: "ignore" });
  const base = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox"] });
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Server startet nicht")), 8000);
      const ask = () => {
        const req = http.get(`${base}/mieten/`, (res) => {
          res.resume();
          if (res.statusCode === 200) {
            clearTimeout(timer);
            resolve();
          } else setTimeout(ask, 150);
        });
        req.on("error", () => setTimeout(ask, 150));
      };
      ask();
    });
    const handy = { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
    const mieten = await browser.newPage({ viewport: handy });
    const kaufen = await browser.newPage({ viewport: handy });
    await mieten.goto(`${base}/mieten/bauzaun/`, { waitUntil: "networkidle" });
    await kaufen.goto(`${base}/kaufen/bauzaun/`, { waitUntil: "networkidle" });
    await mieten.waitForSelector(".pkarte .btn");
    await kaufen.waitForSelector(".pkarte .btn");
    await mieten.screenshot({ path: path.join(bilder, "mieten-390.png"), fullPage: false });
    await kaufen.screenshot({ path: path.join(bilder, "kaufen-390.png"), fullPage: false });
    for (const selector of [".welt-schalter a", ".kat-leiste"]) {
      const links = await box(mieten, selector);
      const rechts = await box(kaufen, selector);
      assert.ok(links && rechts, selector);
      assert.ok(Math.abs(links.width - rechts.width) <= 1, `${selector} breite`);
      assert.ok(Math.abs(links.height - rechts.height) <= 1, `${selector} höhe`);
      assert.ok(Math.abs(links.y - rechts.y) <= 1, `${selector} y`);
    }
    const knopfMiete = await box(mieten, ".pkarte .btn");
    const knopfKauf = await box(kaufen, ".pkarte .btn");
    assert.ok(Math.abs(knopfMiete.width - knopfKauf.width) <= 1);
    assert.ok(Math.abs(knopfMiete.height - knopfKauf.height) <= 1);
    const schalter = await box(mieten, ".welt-schalter");
    const kaufSchalter = await box(kaufen, ".welt-schalter");
    assert.ok(Math.abs(schalter.y - kaufSchalter.y) <= 1);
    await mieten.evaluate(() => window.scrollTo(0, 700));
    await mieten.waitForFunction(() => document.querySelector("[data-kat-leiste]")?.getAttribute("data-kompakt") === "true");
    const kompakt = await box(mieten, "[data-kat-leiste]");
    assert.ok(Math.abs(kompakt.height - 48) <= 2, String(kompakt.height));
    const kopf = await box(mieten, ".site-header");
    const tab = await box(mieten, ".tabbar");
    assert.ok(kopf.height + kompakt.height + tab.height <= 844 * 0.22);
    await mieten.screenshot({ path: path.join(bilder, "mieten-kompakt.png"), fullPage: false });
    await mieten.goto(`${base}/mieten/bauzaun/bauzaun/`, { waitUntil: "networkidle" });
    await mieten.click("[data-filter-auf]");
    await mieten.waitForSelector("[data-filter-sheet] .pill");
    const pillen = await mieten.locator(".pill").allTextContents();
    assert.equal(pillen.some((text) => text.includes("0,001")), false);
    const pill = await box(mieten, ".pill");
    assert.ok(pill.height >= 48);
    await mieten.screenshot({ path: path.join(bilder, "filter.png"), fullPage: false });
    const klein = await browser.newPage({ viewport: { width: 360, height: 740, isMobile: true, hasTouch: true } });
    await klein.goto(`${base}/mieten/bauzaun/bauzaun/`, { waitUntil: "networkidle" });
    const feld = await box(klein, "[data-rechner-meter]");
    const inhalt = await klein.evaluate(() => document.documentElement.clientWidth);
    assert.ok(feld.width >= inhalt - 80);
    await klein.locator("[data-rechner-meter]").fill("3,5");
    await klein.locator("[data-helfer]").locator("input").first().dispatchEvent("input");
    await klein.waitForFunction(() => /1 Feld/.test(document.querySelector("[data-rechner-ergebnis]")?.textContent || ""));
    await klein.locator("[data-rechner-meter]").fill("7");
    await klein.locator("[data-helfer] input").first().dispatchEvent("input");
    await klein.waitForFunction(() => /2 Felder/.test(document.querySelector("[data-rechner-ergebnis]")?.textContent || ""));
    await klein.locator("[data-rechner-ergebnis]").evaluate((el) => {
      document.documentElement.style.scrollBehavior = "auto";
      const ziel = el.getBoundingClientRect().top + window.scrollY - 220;
      window.scrollTo(0, Math.max(0, ziel));
    });
    await klein.screenshot({ path: path.join(bilder, "rechner-360.png"), fullPage: false });
    const desktop = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await desktop.goto(`${base}/kaufen/verkehr/`, { waitUntil: "networkidle" });
    await desktop.screenshot({ path: path.join(bilder, "verkehr-1280.png"), fullPage: false });
    await mieten.goto(`${base}/mieten/anhaenger/`, { waitUntil: "networkidle" });
    await mieten.waitForSelector(".badge");
    const text = await mieten.locator("main").innerText();
    assert.match(text, /Demnächst/);
    assert.doesNotMatch(text, /im Verkauf/);
    assert.equal(await mieten.locator("main .pkarte").filter({ hasText: "Hochlader" }).count(), 0);
    await mieten.screenshot({ path: path.join(bilder, "anhaenger.png"), fullPage: false });
    await kaufen.goto(`${base}/kaufen/verkehr/richt/`, { waitUntil: "networkidle" });
    await kaufen.waitForSelector(".pkarte");
    const hoehe = await kaufen.evaluate(() => document.body.scrollHeight);
    assert.ok(hoehe < 8000, String(hoehe));
    await kaufen.screenshot({ path: path.join(bilder, "zeichen.png"), fullPage: false });
  } finally {
    await browser.close();
    server.kill();
  }
});
