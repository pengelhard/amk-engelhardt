import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function kanal(wert) {
  const c = wert / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function kontrast(hexA, hexB) {
  function lum(hex) {
    const n = hex.replace("#", "");
    const r = kanal(parseInt(n.slice(0, 2), 16));
    const g = kanal(parseInt(n.slice(2, 4), 16));
    const b = kanal(parseInt(n.slice(4, 6), 16));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  const werte = [lum(hexA), lum(hexB)].sort((a, b) => b - a);
  return (werte[0] + 0.05) / (werte[1] + 0.05);
}

test("Admin-Oberfläche versteckt hidden, ohne alert, mit Kontrast", () => {
  const css = readFileSync(path.join(root, "admin/admin.css"), "utf8");
  assert.match(css, /\[hidden\]\s*\{[^}]*display:\s*none\s*!important/);
  assert.match(css, /#fff1f1/);
  assert.match(css, /#8e1b1b/);
  assert.match(css, /#8a8578/);
  assert.ok(kontrast("#8e1b1b", "#fff1f1") >= 7, "Fehlertext auf hellem Grund");
  assert.ok(kontrast("#8a8578", "#ffffff") >= 3, "Eingaberand gegen Weiß");
  const overlay = readFileSync(path.join(root, "admin/overlay.css"), "utf8");
  assert.match(overlay, /html\.amk-admin-an body\s*\{[^}]*padding-top:\s*var\(--amk-admin-h/);
  assert.match(overlay, /\.site-header\s*\{[^}]*top:\s*var\(--amk-admin-h/);
  assert.match(overlay, /bottom:\s*var\(--h-tabbar,\s*49px\)/);
  assert.match(overlay, /padding-bottom:\s*calc\(var\(--h-tabbar,\s*49px\)/);
  assert.match(overlay, /max-width:\s*720px[\s\S]*padding-top:\s*0/);
  assert.match(overlay, /max-width:\s*720px[\s\S]*html\.amk-admin-an \.kat-leiste\s*\{[^}]*top:\s*calc\(var\(--h-header,\s*72px\) \+ 1px\)/);
  assert.match(overlay, /max-width:\s*720px[\s\S]*\.amk-admin-menu\s*\{[^}]*bottom:\s*calc\(100% \+ 8px\)/);
  const mobilBlock = overlay.slice(overlay.indexOf("@media (max-width: 720px)"));
  assert.equal(/kat-leiste\s*\{[^}]*--amk-admin-h/.test(mobilBlock), false);
  const seiteAdmin = readFileSync(path.join(root, "admin/index.html"), "utf8");
  assert.match(seiteAdmin, /Mehrere auswählen/);
  assert.match(seiteAdmin, /id="kat-tabs"/);
  assert.match(seiteAdmin, /Nummer vorschlagen/);
  assert.match(seiteAdmin, /Erweitert: Seitenadresse/);
  assert.match(readFileSync(path.join(root, "admin/admin.css"), "utf8"), /min-width:\s*9\.5rem/);
  const js = readdirSync(path.join(root, "admin")).filter((name) => name.endsWith(".js") || name.endsWith(".mjs"));
  for (const name of js) {
    const text = readFileSync(path.join(root, "admin", name), "utf8");
    assert.equal(/\bwindow\.(alert|confirm|prompt)\s*\(/.test(text), false, name);
    assert.equal(/(?<![\w$.])(?:alert|confirm|prompt)\s*\(/.test(text), false, name);
  }
  const overlayJs = readFileSync(path.join(root, "admin/overlay.js"), "utf8");
  assert.match(overlayJs, /--amk-admin-h/);
  assert.match(overlayJs, /ResizeObserver/);
  assert.equal(/location\.(assign|replace)\s*\(/.test(overlayJs), false);
});

function chromePfad() {
  const fest = ["/usr/bin/google-chrome", "/usr/local/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find((file) => existsSync(file));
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
const skip = !chrome || !playwrightPkg || !existsSync(path.join(root, "dist/admin/index.html"))
  ? "Chrome, Playwright oder dist fehlt"
  : false;

test("Schaltzentrale und Admin-Leiste überdecken Kopf und Tabbar nicht", { skip, timeout: 180000 }, async () => {
  const { chromium } = createRequire(playwrightPkg)("playwright-core");
  const port = 8941;
  const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], {
    cwd: path.join(root, "dist"),
    stdio: "ignore",
  });
  const base = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox"] });
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Server startet nicht")), 8000);
      const ask = () => {
        const req = http.get(`${base}/admin/`, (res) => {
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
    async function mitAnmeldung(viewport) {
      const seite = await browser.newPage({ viewport });
      await seite.route("**/api/admin/**", async (route) => {
        const url = route.request().url();
        if (url.includes("/api/admin/me")) {
          await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({ authenticated: true, user: { id: "peter", name: "Peter Engelhard", role: "admin" } }),
          });
          return;
        }
        await route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
      });
      return seite;
    }
    for (const viewport of [
      { width: 1440, height: 900 },
      { width: 1280, height: 800 },
      { width: 390, height: 844 },
      { width: 360, height: 800 },
    ]) {
      const seite = await mitAnmeldung(viewport);
      await seite.goto(`${base}/admin/`, { waitUntil: "domcontentloaded" });
      await seite.waitForSelector("#liste .zeile");
      const login = await seite.locator("#login").boundingBox();
      assert.equal(login, null);
      const app = await seite.locator("#app").boundingBox();
      assert.ok(app && app.y < 8, `App startet oben, y=${app && app.y}`);
      assert.equal(await seite.locator("#liste .wahl").first().isVisible(), false, "Checkboxen bleiben zu");
      await seite.getByRole("button", { name: "Mehrere auswählen" }).click();
      assert.equal(await seite.locator("#liste .wahl").first().isVisible(), true);
      assert.equal(await seite.getByRole("button", { name: "Alle in dieser Ansicht auswählen" }).isVisible(), true);
      assert.equal(await seite.locator("#sammel").isVisible(), true);
      const lesbar = await seite.evaluate(() => {
        const select = document.querySelector("#liste .schalter select");
        select.value = "ausgeblendet";
        const stil = getComputedStyle(select);
        const ctx = document.createElement("canvas").getContext("2d");
        ctx.font = `${stil.fontWeight} ${stil.fontSize} ${stil.fontFamily}`;
        const text = ctx.measureText("Ausgeblendet").width;
        const innen = select.clientWidth - parseFloat(stil.paddingLeft) - parseFloat(stil.paddingRight);
        return { text, innen, w: select.getBoundingClientRect().width };
      });
      assert.ok(lesbar.w >= 130, `Status zu schmal: ${lesbar.w} bei ${viewport.width}`);
      assert.ok(lesbar.innen + 1 >= lesbar.text, `Ausgeblendet passt nicht: ${lesbar.innen} < ${lesbar.text}`);
      const alle = await seite.getByRole("tab", { name: /^Alle \(/ }).innerText();
      assert.match(alle, /Alle \(129\)/);
      await seite.getByRole("tab", { name: /^Anhänger \(/ }).click();
      await seite.waitForFunction(() => document.getElementById("zahl").textContent.startsWith("6 "));
      assert.equal(await seite.locator("#unter-chips").isVisible(), true);
      if (viewport.width <= 720) {
        await seite.locator("#liste .zeile").first().evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
        const dichte = await seite.evaluate(() => [...document.querySelectorAll("#liste .zeile")].slice(0, 4).map((el) => {
          const r = el.getBoundingClientRect();
          return { y: r.y, h: r.height, bottom: r.bottom };
        }));
        assert.ok(dichte[0].h <= 140, `Karte zu hoch: ${dichte[0].h}`);
        const voll = dichte.filter((karte) => karte.bottom <= viewport.height - 48);
        assert.ok(voll.length >= 3, `Zu wenig Karten im Blick: ${JSON.stringify(dichte)}`);
      }
      if (viewport.width === 390) {
        await seite.getByRole("button", { name: "Auswahl beenden" }).first().click();
        await seite.locator("#neu-produkt").click();
        await seite.waitForSelector("#editor[open] #ed-nummer");
        const vorschlag = await seite.locator("#ed-nummer").inputValue();
        assert.match(vorschlag, /^\d+$/);
        const frei = await seite.evaluate(async (nr) => {
          const daten = await (await fetch("katalog-index.json")).json();
          const zahl = Number(nr);
          return !daten.produkte.some((produkt) => String(produkt.artikelnummer || "").trim() === nr)
            && (zahl < 10002 || zahl > 10077);
        }, vorschlag);
        assert.equal(frei, true, vorschlag);
        const slug = await seite.locator("#ed-slug").inputValue();
        assert.match(slug, new RegExp(`^bauzaun-${vorschlag}$`));
        assert.equal(await seite.locator("fieldset").filter({ hasText: "Grunddaten" }).locator("#ed-slug").count(), 0);
        assert.equal(await seite.locator("#slug-details #ed-slug").count(), 1);
        await seite.locator("#ed-name").fill("Testzaun Mobil");
        assert.match(await seite.locator("#ed-slug").inputValue(), new RegExp(`^bauzaun-testzaun-mobil-${vorschlag}$`));
        await seite.locator("#ed-kat").selectOption({ label: "Anhänger" });
        const danach = await seite.locator("#ed-nummer").inputValue();
        assert.notEqual(danach, vorschlag);
        assert.match(await seite.locator("#ed-slug").inputValue(), new RegExp(danach));
        await seite.locator("#nummer-vorschlag").click();
        assert.match(await seite.locator("#ed-nummer").inputValue(), /^\d+$/);
      }
      await seite.goto(`${base}/mieten/?admin=1`, { waitUntil: "domcontentloaded" });
      await seite.waitForSelector(".amk-admin-leiste");
      await seite.waitForSelector(".kat-leiste");
      await seite.waitForSelector(".pkarte .amk-admin-edit");
      const kopf = await seite.locator(".site-header").boundingBox();
      const leiste = await seite.locator(".amk-admin-leiste").boundingBox();
      const tab = await seite.locator(".tabbar").boundingBox();
      assert.ok(kopf && leiste, "Kopf und Leiste sichtbar");
      if (viewport.width > 720) {
        assert.ok(kopf.y >= leiste.y + leiste.height - 1, `Kopf frei, kopf=${kopf.y} leiste=${leiste.height}`);
      } else if (tab) {
        assert.ok(leiste.y + leiste.height <= tab.y + 1, `Leiste über der Tabbar, leiste=${leiste.y + leiste.height} tab=${tab.y}`);
        assert.ok(leiste.height <= 48, `Leiste zu hoch: ${leiste.height}`);
        const ruhe = await seite.locator(".amk-admin-bereit").evaluate((el) => getComputedStyle(el).backgroundColor);
        assert.notEqual(ruhe, "rgb(245, 180, 0)");
        const still = await seite.evaluate(async () => {
          const bar = document.querySelector("[data-kat-leiste]");
          const ys = [];
          for (const y of [500, 900, 1300, 900]) {
            window.scrollTo({ top: y, behavior: "instant" });
            await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            ys.push(Math.round(bar.getBoundingClientRect().top));
          }
          return {
            ys,
            pad: getComputedStyle(document.body).paddingTop,
            headerTop: getComputedStyle(document.querySelector(".site-header")).top,
            katTop: getComputedStyle(bar).top,
          };
        });
        assert.equal(still.pad, "0px");
        assert.equal(still.headerTop, "0px");
        assert.ok(Math.abs(parseFloat(still.katTop) - 73) <= 1, still.katTop);
        const min = Math.min(...still.ys);
        const max = Math.max(...still.ys);
        assert.ok(max - min <= 4, `Kategorien springen: ${still.ys.join(",")}`);
        await seite.locator(".amk-admin-mehr").click();
        const menu = await seite.locator(".amk-admin-menu").boundingBox();
        const bar = await seite.locator(".amk-admin-leiste").boundingBox();
        const tab2 = await seite.locator(".tabbar").boundingBox();
        assert.ok(menu && bar && menu.y + menu.height <= bar.y + 4, `Menü öffnet nicht nach oben: menu=${menu && menu.y + menu.height} bar=${bar && bar.y}`);
        assert.ok(tab2 && menu.y + menu.height <= tab2.y + 1, "Menü überdeckt die Tabbar");
        const bild = await seite.locator(".pkarte .pkarte-bild").first().boundingBox();
        const edit = await seite.locator(".pkarte .amk-admin-edit").first().boundingBox();
        assert.ok(bild && edit && edit.y >= bild.y + bild.height - 2, "Bearbeiten liegt über dem Foto");
        await seite.locator(".pkarte-link").first().click();
        await seite.waitForSelector(".produkt-panel-kopf-titel");
        const titel = await seite.locator(".produkt-panel-kopf-titel").boundingBox();
        const titelText = (await seite.locator(".produkt-panel-kopf-titel").innerText()).trim();
        assert.ok(titel && titel.width >= 100, `Titel zu schmal: ${titel && titel.width}`);
        assert.ok(titelText.length > 3 && titelText !== "m");
      }
      await seite.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});
