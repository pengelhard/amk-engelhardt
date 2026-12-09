import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { baueIndex, suchen } from "./suche-kern.mjs";
import { ladeProdukte } from "./produkte-lib.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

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

const SEITEN = [
  "/",
  "/mieten/",
  "/mieten/?gruppe=zaun",
  "/mieten/?gruppe=verkehr",
  "/mieten/?gruppe=anhaenger",
  "/kaufen/",
  "/kaufen/?gruppe=zaun",
  "/kaufen/?gruppe=verkehr",
  "/kaufen/?gruppe=anhaenger",
  "/suche/",
  "/anfrage/",
  "/kontakt/",
  "/impressum/",
  "/produkt/bauzaun-10075/",
  "/produkt/schild-z101/",
  "/produkt/schild-z274-2/",
  "/produkt/hochlader/",
  "/produkt/verkehrsschilder/",
];

test("Handy-Regression aus dem Audit", { skip, timeout: 180000 }, async () => {
  const { chromium } = createRequire(playwrightPkg)("playwright-core");
  const port = 8907;
  const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: path.join(root, "dist"), stdio: "ignore" });
  const base = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox"] });
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Server startet nicht")), 8000);
      const ask = () => {
        const req = http.get(base + "/", (res) => {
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

    const viewports = [
      { width: 360, height: 740 },
      { width: 390, height: 844 },
      { width: 1024, height: 800 },
      { width: 1280, height: 800 },
      { width: 1920, height: 1080 },
    ];

    for (const viewport of viewports) {
      const page = await browser.newPage({ viewport, hasTouch: viewport.width < 800, isMobile: viewport.width < 800 });
      const fehler = [];
      page.on("pageerror", (error) => fehler.push(String(error)));
      page.on("console", (msg) => { if (msg.type() === "error") fehler.push(msg.text()); });
      page.on("response", (res) => {
        const url = res.url();
        if (res.status() >= 400 && !/layers(-2x)?\.png/.test(url)) fehler.push(res.status() + " " + url);
      });
      for (const pfad of SEITEN) {
        await page.goto(base + pfad, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(250);
        const breit = await page.evaluate(() => ({
          scroll: document.documentElement.scrollWidth,
          view: window.visualViewport ? window.visualViewport.width : window.innerWidth,
          inner: window.innerWidth,
        }));
        assert.ok(breit.scroll <= breit.view + 1, pfad + " " + viewport.width + " scroll " + breit.scroll + " view " + breit.view);
        assert.equal(breit.inner, Math.round(breit.view), pfad + " innerWidth");
        const logo = await page.evaluate(() => {
          const img = document.querySelector(".site-header .brand img");
          const link = img ? img.closest("a") : null;
          const rect = img ? img.getBoundingClientRect() : { width: 0, height: 0 };
          const teile = Array.from(document.querySelectorAll(".header-bar > *")).flatMap((el) => {
            const stil = getComputedStyle(el);
            const box = el.getBoundingClientRect();
            if (stil.display === "none" || stil.visibility === "hidden" || box.width < 1 || box.height < 1) return [];
            return [{ name: String(el.className), x: box.x, y: box.y, r: box.right, b: box.bottom }];
          });
          const ueber = [];
          for (let i = 0; i < teile.length; i += 1) {
            for (let j = i + 1; j < teile.length; j += 1) {
              const a = teile[i];
              const c = teile[j];
              const kreuz = a.x < c.r - 1 && c.x < a.r - 1 && a.y < c.b - 1 && c.y < a.b - 1;
              if (kreuz) ueber.push(a.name + " / " + c.name);
            }
          }
          const href = link ? new URL(link.getAttribute("href") || "", location.href).pathname : "";
          return { w: rect.width, h: rect.height, href, ueber };
        });
        assert.ok(logo.h >= 32, pfad + " " + viewport.width + " Logo-Höhe " + logo.h);
        assert.ok(logo.w >= 80, pfad + " " + viewport.width + " Logo-Breite " + logo.w);
        assert.deepEqual(logo.ueber, [], pfad + " " + viewport.width + " Kopf-Überlappung " + logo.ueber.join(", "));
        assert.equal(logo.href.replace(/index\.html$/, ""), "/", pfad + " Logo-Ziel " + logo.href);
      }
      assert.deepEqual(fehler, [], viewport.width + " " + fehler.join(" | "));
      await page.close();
    }

    const handy = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await handy.goto(base + "/kaufen/?gruppe=zaun", { waitUntil: "domcontentloaded" });
    await handy.locator(".suche-auf").click();
    const feld = handy.locator(".kopf-suche-feld input");
    await feld.waitFor({ state: "visible" });
    const sucheBox = await feld.boundingBox();
    assert.ok(sucheBox.x >= 0, "Suchfeld links " + sucheBox.x);
    assert.ok(sucheBox.x + sucheBox.width <= 390 + 1, "Suchfeld rechts");
    assert.equal(await feld.evaluate((el) => el === document.activeElement), true);
    await handy.keyboard.press("Escape");

    await handy.locator("#kauf-liste .tile:visible a[href*='/produkt/']").first().click();
    const anfrage = handy.locator("[data-panel-anfrage]");
    await anfrage.waitFor({ state: "visible" });
    const cta = await anfrage.boundingBox();
    assert.ok(cta.y >= 0 && cta.y + cta.height <= 844, "CTA y " + cta.y);
    const punkt = await handy.evaluate(() => {
      const el = document.querySelector("[data-panel-anfrage]");
      const r = el.getBoundingClientRect();
      const oben = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return oben === el || el.contains(oben);
    });
    assert.equal(punkt, true);
    assert.match(handy.url(), /\/produkt\/[^/]+\/$/);
    await handy.keyboard.press("Escape");
    await handy.waitForFunction(() => !document.querySelector(".panel.ist-offen"));
    await handy.goBack();
    await handy.waitForFunction(() => !location.pathname.includes("/produkt/"));

    await handy.goto(base + "/mieten/", { waitUntil: "domcontentloaded" });
    await handy.goto(base + "/kaufen/", { waitUntil: "domcontentloaded" });
    await handy.waitForFunction(() => document.querySelector("h1") && /Kaufen/.test(document.querySelector("h1").textContent));
    assert.equal(await handy.locator("h1").innerText(), "Kaufen");
    assert.equal(await handy.evaluate(() => document.documentElement.getAttribute("data-welt")), "kauf");
    assert.equal(new URL(handy.url()).searchParams.get("modus"), null);

    await handy.goto(base + "/kaufen/?gruppe=zaun", { waitUntil: "networkidle" });
    await handy.locator("[data-filter-auf]").click();
    const filter = await handy.evaluate(() => {
      const felder = Array.from(document.querySelectorAll(".filter-sheet select"));
      return felder.map((feld) => Array.from(feld.options).map((option) => option.textContent));
    });
    assert.ok(filter.length >= 1, "Filter fehlt");
    for (const optionen of filter) {
      const werte = optionen.filter((text) => text !== "Alle");
      for (const text of werte) assert.match(text, /^\d+(,\d+)? m$/);
      const zahlen = werte.map((text) => Number(text.replace(" m", "").replace(",", ".")));
      const sortiert = zahlen.slice().sort((a, b) => a - b);
      assert.deepEqual(zahlen, sortiert);
      assert.ok(zahlen.every((zahl) => zahl <= 20));
    }
    await handy.goto(base + "/kaufen/?gruppe=verkehr", { waitUntil: "domcontentloaded" });
    await handy.waitForTimeout(300);
    assert.equal(await handy.locator("[data-filter-auf]").count(), 0);
    await handy.close();

    const sucheSeite = await browser.newPage({ viewport: { width: 390, height: 844 } });
    for (const [begriff, muster] of [["bauzaun", /bauzaun/i], ["10075", /10075/], ["hochlader", /hochlader/i], ["z101", /101/], ["tempo 30", /Tempo 30/]]) {
      await sucheSeite.goto(base + "/suche/?q=" + encodeURIComponent(begriff), { waitUntil: "networkidle" });
      const text = await sucheSeite.locator("#suche-ergebnis").innerText();
      assert.match(text, muster, begriff + " → " + text.slice(0, 180));
      assert.equal(text.includes("|"), false, begriff);
    }
    await sucheSeite.close();

    const index = baueIndex(ladeProdukte(root));
    assert.equal(suchen(index, "hochlader", "alle").some((eintrag) => eintrag.slug === "hochlader"), false);
    assert.ok(suchen(index, "z101", "alle").some((eintrag) => eintrag.slug === "schild-z101"));
    assert.match(suchen(index, "zaun", "alle")[0].name, /bauzaun/i);

    for (const pfad of ["/", "/produkt/bauzaun-10075/", "/anfrage/", "/produkt/hochlader/"]) {
      const seite = await browser.newPage({ viewport: { width: 390, height: 844 } });
      await seite.goto(base + pfad, { waitUntil: "domcontentloaded" });
      await seite.waitForTimeout(200);
      if (pfad.includes("bauzaun")) {
        await seite.locator("a[href*='/produkt/']").first().click().catch(() => {});
      }
      const html = await seite.content();
      assert.match(html, /wa\.me\/4915114803644/);
      assert.match(html, /tel:\+499082921777/);
      assert.match(html, /mailto:info@bauzaun-mieten\.net/);
      await seite.close();
    }

    const desktop = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await desktop.goto(base + "/", { waitUntil: "domcontentloaded" });
    const kopf = await desktop.evaluate(() => {
      function kasten(el) {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.x, y: r.y, r: r.right, b: r.bottom, w: el.scrollWidth, c: el.clientWidth };
      }
      const tel = document.querySelector(".kopf-telefon");
      const wa = document.querySelector(".kopf-wa");
      const suche = document.querySelector(".suche-auf");
      return { tel: kasten(tel), wa: kasten(wa), suche: kasten(suche) };
    });
    function getrennt(a, b) {
      if (!a || !b) return true;
      return a.r <= b.x + 1 || b.r <= a.x + 1 || a.b <= b.y + 1 || b.b <= a.y + 1;
    }
    assert.equal(getrennt(kopf.tel, kopf.wa), true, JSON.stringify(kopf));
    assert.equal(getrennt(kopf.wa, kopf.suche), true, JSON.stringify(kopf));
    if (kopf.tel) assert.ok(kopf.tel.w <= kopf.tel.c + 1);
    await desktop.close();

    const ruhig = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
    await ruhig.goto(base + "/", { waitUntil: "domcontentloaded" });
    const motion = await ruhig.evaluate(() => {
      const el = document.querySelector(".welt-schieber");
      if (!el) return "0s";
      return getComputedStyle(el).animationDuration || "0s";
    });
    assert.ok(parseFloat(motion) < 0.05, motion);

    const warnung = await handyWarnung(browser, base);
    if (warnung.length) console.warn("Touch/Schrift (nur Warnung):\n" + warnung.slice(0, 12).join("\n"));
  } finally {
    await browser.close();
    server.kill();
  }
});

async function handyWarnung(browser, base) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(base + "/kaufen/?gruppe=zaun", { waitUntil: "domcontentloaded" });
  const liste = await page.evaluate(() => {
    const hinweise = [];
    document.querySelectorAll("a, button, input, select, summary").forEach((el) => {
      const r = el.getBoundingClientRect();
      const stil = getComputedStyle(el);
      if (stil.visibility === "hidden" || stil.display === "none" || r.width === 0 || r.height === 0) return;
      if (r.width < 44 || r.height < 44) hinweise.push(el.tagName + " " + Math.round(r.width) + "x" + Math.round(r.height) + " " + (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 40));
      const groesse = parseFloat(stil.fontSize);
      if (groesse && groesse < 12) hinweise.push("Schrift " + groesse + " " + (el.textContent || "").trim().slice(0, 40));
    });
    return hinweise;
  });
  await page.close();
  return liste;
}
