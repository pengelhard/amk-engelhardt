import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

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

function kanal(wert) {
  const c = wert / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function kontrast(cssA, cssB) {
  function rgb(text) {
    const treffer = String(text).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!treffer) return null;
    const [r, g, b] = treffer.slice(1).map(Number);
    return 0.2126 * kanal(r) + 0.7152 * kanal(g) + 0.0722 * kanal(b);
  }
  const hell = [rgb(cssA), rgb(cssB)].filter((wert) => wert != null).sort((a, b) => b - a);
  if (hell.length < 2) return 0;
  return (hell[0] + 0.05) / (hell[1] + 0.05);
}

test("Katalog, Panel und Footer folgen dem neuen UX", { skip, timeout: 180000 }, async () => {
  const { chromium } = createRequire(playwrightPkg)("playwright-core");
  const port = 8924;
  const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: path.join(root, "dist"), stdio: "ignore" });
  const base = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox"] });
  const fehler = [];
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Server startet nicht")), 8000);
      const ask = () => {
        const req = http.get(`${base}/kaufen/bauzaun/`, (res) => {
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

    async function seite(viewport) {
      const page = await browser.newPage({ viewport });
      const status = [];
      page.on("pageerror", (error) => fehler.push(String(error)));
      page.on("response", (res) => {
        if (res.status() === 404 && res.url().startsWith(base)) status.push(res.url());
      });
      return { page, status };
    }

    const klein = await seite({ width: 360, height: 740, isMobile: true, hasTouch: true });
    await klein.page.goto(`${base}/kaufen/bauzaun/`, { waitUntil: "networkidle" });
    assert.equal(await klein.page.locator("[data-helfer], .bauzaun-rechner").count(), 0);
    assert.equal(await klein.page.locator(".pkarte .stepper, .pkarte [data-legen]").count(), 0);
    assert.equal(await klein.page.locator("[data-unter-wahl]").count(), 1);
    const karte = await klein.page.locator(".pkarte").first().boundingBox();
    assert.ok(karte);
    assert.ok(karte.width / 360 >= 0.75 && karte.width / 360 <= 0.85, String(karte.width));
    const peek = await klein.page.evaluate(() => {
      const schiene = document.querySelector(".katalog-schiene");
      const karten = [...document.querySelectorAll(".katalog-schiene .pkarte")];
      if (!schiene || karten.length < 2) return false;
      const sicht = schiene.getBoundingClientRect();
      const zweite = karten[1].getBoundingClientRect();
      return zweite.left < sicht.right - 4 && zweite.right > sicht.right;
    });
    assert.equal(peek, true);
    assert.equal(await klein.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
    const ziel = await klein.page.locator("[data-unter-wahl] option").nth(1).getAttribute("value");
    await klein.page.selectOption("[data-unter-wahl]", ziel);
    await klein.page.waitForFunction((id) => {
      const el = document.getElementById(id);
      if (!el) return false;
      const oben = el.getBoundingClientRect().top;
      return oben > 40 && oben < 280;
    }, ziel);

    await klein.page.locator(".pkarte").filter({
      has: klein.page.locator("h3", { hasText: /^Bauzaun Profi 3,5 × 2,0 m$/ }),
    }).locator(".pkarte-link").click();
    await klein.page.waitForSelector(".produkt-panel.ist-offen");
    const bild = klein.page.locator(".produkt-panel-galerie img").first();
    await klein.page.waitForFunction(() => {
      const img = document.querySelector(".produkt-panel-galerie img");
      return img && img.naturalWidth > 0;
    });
    assert.ok(await bild.getAttribute("src"));
    const panel = klein.page.locator(".produkt-panel");
    assert.equal(await panel.locator(".segment, [data-wa], [data-tel], [data-panel-voll]").count(), 0);
    assert.match(await panel.locator("[data-panel-text]").innerText(), /10075|feuerverzinkt|Gitterfeld|Mobilität/i);
    const scroll = await klein.page.locator(".produkt-panel-scroll").evaluate((el) => getComputedStyle(el).overflowY);
    assert.match(scroll, /auto|scroll/);
    const feld = klein.page.locator('.produkt-panel [data-art="einzelfeld"]');
    await feld.fill("10");
    await feld.dispatchEvent("change");
    await klein.page.waitForFunction(() => /= 35,0 m Gesamtlänge \(10 × 3,5 m\)/.test(document.querySelector("[data-meter]")?.textContent || ""));
    await feld.fill("1");
    await feld.dispatchEvent("change");
    const set = klein.page.locator('.produkt-panel [data-art="set"]');
    await set.fill("1");
    await set.dispatchEvent("change");
    await klein.page.waitForFunction(() => /108,5 m/.test(document.querySelector("[data-meter]")?.textContent || ""));

    await klein.page.goto(`${base}/mieten/anhaenger/`, { waitUntil: "networkidle" });
    const anhaenger = await klein.page.locator("main").innerText();
    assert.doesNotMatch(anhaenger, /WhatsApp/);
    assert.doesNotMatch(anhaenger, /Anrufen/);
    assert.equal(await klein.page.locator("main .katalog-kontakt a, main .katalog-kontakt button").count(), 0);

    await klein.page.goto(`${base}/`, { waitUntil: "networkidle" });
    await klein.page.locator(".nav-toggle").first().click();
    await klein.page.waitForSelector(".menu.is-open .menu-korb");
    assert.match(await klein.page.locator(".menu-korb").innerText(), /Anfragekorb/);
    assert.doesNotMatch(await klein.page.locator(".menu-korb").innerText(), /Anfrage starten/);
    const fussKlein = await klein.page.evaluate(() => {
      const footer = document.querySelector(".site-footer");
      const link = footer.querySelector(".footer-recht a");
      const seiten = document.querySelector(".footer-seiten");
      return {
        seiten: getComputedStyle(seiten).display,
        recht: link.textContent,
        hintergrund: getComputedStyle(footer).backgroundColor,
        schrift: getComputedStyle(link).color,
      };
    });
    assert.equal(fussKlein.seiten, "none");
    assert.match(fussKlein.recht, /Impressum|Datenschutz/);
    assert.ok(kontrast(fussKlein.schrift, fussKlein.hintergrund) >= 7, String(kontrast(fussKlein.schrift, fussKlein.hintergrund)));

    const handy = await seite({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await handy.page.goto(`${base}/kaufen/verkehr/`, { waitUntil: "networkidle" });
    assert.equal(await handy.page.locator("[data-unter-wahl]").count(), 1);
    const breit = await handy.page.locator(".pkarte").first().boundingBox();
    assert.ok(breit.width / 390 >= 0.75 && breit.width / 390 <= 0.85, String(breit.width));
    assert.equal(await handy.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);

    const desktop = await seite({ width: 1440, height: 900 });
    await desktop.page.goto(`${base}/kaufen/verkehr/`, { waitUntil: "networkidle" });
    assert.ok(await desktop.page.locator("[data-unter-spruenge] button").count() > 3);
    assert.equal(await desktop.page.locator("[data-unter-wahl]").count(), 1);
    assert.equal(await desktop.page.evaluate(() => getComputedStyle(document.querySelector(".unter-wahl")).display), "none");
    const logoFrei = await desktop.page.evaluate(() => {
      const logo = document.querySelector(".brand").getBoundingClientRect();
      return [...document.querySelectorAll("#nav a")].every((link) => {
        const box = link.getBoundingClientRect();
        return logo.right <= box.left + 1 || box.right <= logo.left + 1 || logo.bottom <= box.top + 1 || box.bottom <= logo.top + 1;
      });
    });
    assert.equal(logoFrei, true);
    assert.equal(await desktop.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
    const fussGross = await desktop.page.evaluate(() => getComputedStyle(document.querySelector(".footer-seiten")).display);
    assert.notEqual(fussGross, "none");
    await desktop.page.goto(`${base}/produkt/bauzaun-10075/`, { waitUntil: "networkidle" });
    assert.equal(await desktop.page.locator(".crumbs").count(), 1);

    assert.deepEqual(fehler, []);
    assert.deepEqual([...klein.status, ...handy.status, ...desktop.status], []);
  } finally {
    await browser.close();
    server.kill();
  }
});
