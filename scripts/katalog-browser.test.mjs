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

function kontrast(cssA, cssB) {
  function kanal(wert) {
    const c = wert / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }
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
    await mieten.waitForSelector(".pkarte-link");
    await kaufen.waitForSelector(".pkarte-link");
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
    const bildMiete = await box(mieten, ".pkarte-bild");
    const bildKauf = await box(kaufen, ".pkarte-bild");
    assert.ok(Math.abs(bildMiete.width - bildKauf.width) <= 1);
    assert.ok(Math.abs(bildMiete.height - bildKauf.height) <= 1);
    const schalter = await box(mieten, ".welt-schalter");
    const kaufSchalter = await box(kaufen, ".welt-schalter");
    assert.ok(Math.abs(schalter.y - kaufSchalter.y) <= 1);
    await mieten.evaluate(() => window.scrollTo(0, 700));
    await mieten.waitForFunction(() => document.querySelector("[data-kat-leiste]")?.getAttribute("data-kompakt") === "true");
    await mieten.waitForFunction(() => {
      const bild = document.querySelector(".kat-leiste .kat-bild");
      return !!bild && bild.getBoundingClientRect().height < 2;
    });
    const kompakt = await box(mieten, "[data-kat-leiste]");
    const kopf = await box(mieten, ".site-header");
    assert.ok(kompakt.y >= kopf.y && kompakt.y < 140, String(kompakt.y));
    assert.ok(kompakt.height > 40 && kompakt.height < 180, String(kompakt.height));
    const spalten = await mieten.evaluate(() => {
      const kacheln = [...document.querySelectorAll(".kat-leiste .kat-kachel")];
      const tops = kacheln.map((el) => Math.round(el.getBoundingClientRect().top));
      const texte = kacheln.map((el) => el.querySelector(".kat-lang")?.innerText || "");
      const pillen = kacheln.some((el) => getComputedStyle(el).borderRadius === "999px" || getComputedStyle(el.querySelector(".kat-kurz")).display !== "none");
      return { anzahl: kacheln.length, zeile: Math.max(...tops) - Math.min(...tops), texte, pillen };
    });
    assert.equal(spalten.anzahl, 3);
    assert.ok(spalten.zeile <= 2, String(spalten.zeile));
    assert.equal(spalten.pillen, false);
    assert.ok(spalten.texte.some((text) => text.includes("Bauzaun")));
    assert.ok(spalten.texte.some((text) => text.includes("Verkehrs")));
    assert.ok(spalten.texte.some((text) => text.includes("Anhänger")));
    await mieten.screenshot({ path: path.join(bilder, "mieten-kompakt.png"), fullPage: false });
    await mieten.goto(`${base}/mieten/bauzaun/bauzaun/`, { waitUntil: "networkidle" });
    assert.equal(await mieten.locator("[data-filter-auf], [data-filter-sheet]").count(), 0);
    const auswahl = await box(mieten, "[data-unter-wahl]");
    assert.ok(auswahl.height >= 44, String(auswahl.height));
    await mieten.screenshot({ path: path.join(bilder, "unterkategorie.png"), fullPage: false });
    const klein = await browser.newPage({ viewport: { width: 360, height: 740, isMobile: true, hasTouch: true } });
    await klein.goto(`${base}/mieten/bauzaun/bauzaun/`, { waitUntil: "networkidle" });
    assert.equal(await klein.locator("[data-helfer], .bauzaun-rechner").count(), 0);
    assert.equal(await klein.locator("[data-unter-wahl]").count(), 1);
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
    async function fussNachlegen(seite) {
      return seite.evaluate(() => {
        const status = document.querySelector(".produkt-panel [data-aktion-status]");
        if (status && !status.hidden && status.getBoundingClientRect().height > 2) return "Statusbox sichtbar";
        const legen = document.querySelector(".produkt-panel [data-legen]");
        const folge = document.querySelector(".produkt-panel [data-aktion-folge]");
        if (!legen || !folge) return "Folge fehlt";
        const knoepfe = [...folge.querySelectorAll("a, button")];
        if (knoepfe.length < 2) return "Aktionszeile unvollständig";
        const a = knoepfe[0].getBoundingClientRect();
        const b = knoepfe[1].getBoundingClientRect();
        if (Math.abs(a.top - b.top) > 4) return "Aktionszeile nicht nebeneinander";
        const legenBox = legen.getBoundingClientRect();
        const folgeBox = folge.getBoundingClientRect();
        const frei = legenBox.bottom <= folgeBox.top + 1 || folgeBox.bottom <= legenBox.top + 1;
        return frei ? "" : "Überlappung";
      });
    }
    await mieten.evaluate(() => localStorage.clear());
    await mieten.goto(`${base}/anfrage/`, { waitUntil: "networkidle" });
    await mieten.screenshot({ path: path.join(bilder, "anfrage-leer-390.png"), fullPage: false });
    await mieten.goto(`${base}/kaufen/bauzaun/bauzaun/`, { waitUntil: "networkidle" });
    await mieten.waitForSelector(".pkarte-link");
    await mieten.locator(".pkarte-link").first().click();
    await mieten.waitForSelector(".produkt-panel.ist-offen [data-legen]");
    await mieten.screenshot({ path: path.join(bilder, "panel-vorher-390.png"), fullPage: false });
    await mieten.locator(".produkt-panel.ist-offen [data-legen]").click();
    await mieten.waitForFunction(() => /Im Anfragekorb/.test(document.querySelector(".produkt-panel [data-legen]")?.textContent || ""));
    assert.equal(await fussNachlegen(mieten), "");
    const zaehler = await mieten.locator(".tabbar [data-wunsch-count]").innerText();
    const haken = mieten.locator(".produkt-panel [data-zubehoer-mit]");
    const mitZubehoer = (await haken.count()) > 0 && await haken.isChecked();
    assert.equal(zaehler.trim(), mitZubehoer ? "3" : "1");
    await mieten.screenshot({ path: path.join(bilder, "panel-nachher-390.png"), fullPage: false });
    await mieten.goto(`${base}/anfrage/`, { waitUntil: "networkidle" });
    await mieten.waitForSelector(".korb-zeile");
    assert.match(await mieten.locator("#anfrage-liste").innerText(), /Bauzaun|Feld|Gitter|Zaun/);
    assert.equal(await mieten.locator("#telefon").isVisible(), false);
    assert.equal(await mieten.locator("#von").isVisible(), false);
    assert.equal(await mieten.locator("#name").isVisible(), false);
    assert.equal(await mieten.locator("#anfrage-weitere").isVisible(), true);
    assert.match(await mieten.locator("#anfrage-weitere").innerText(), /Weitere Artikel ansehen/);
    assert.equal(await mieten.locator("#anfrage-weitere").getAttribute("href"), "../kaufen/");
    await mieten.locator("#anfrage-weiter").click();
    await mieten.waitForSelector("#telefon", { state: "visible" });
    assert.equal(await mieten.locator("#nachricht").isVisible(), true);
    assert.equal(await mieten.locator("#firma").isVisible(), false);
    assert.equal(await mieten.locator("#anfrage-zeit").isVisible(), false);
    await mieten.locator(".korb-pill", { hasText: "Selbstabholung" }).click();
    assert.equal(await mieten.locator("#ort").isVisible(), false);
    assert.equal(await mieten.locator("#plz").isVisible(), false);
    assert.equal(await mieten.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
    await mieten.locator("#anfrage-zurueck").click();
    await mieten.waitForSelector(".korb-zeile", { state: "visible" });
    assert.equal(await mieten.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
    await mieten.screenshot({ path: path.join(bilder, "anfrage-voll-390.png"), fullPage: false });
    await mieten.evaluate(() => localStorage.clear());
    await mieten.goto(`${base}/produkt/bauzaun-10075/`, { waitUntil: "networkidle" });
    await mieten.waitForSelector('[data-art="einzelfeld"]');
    assert.equal(await mieten.locator('[data-art="einzelfeld"]').inputValue(), "1");
    assert.equal(await mieten.locator('[data-art="set"]').inputValue(), "0");
    await mieten.screenshot({ path: path.join(bilder, "bauzaun-390.png"), fullPage: false });
    await mieten.locator("[data-produkt-aktion] [data-legen]").click();
    await mieten.waitForSelector("[data-produkt-aktion] [data-aktion-status]:not([hidden])");
    const korb = await mieten.evaluate(() => window.CART.all());
    assert.equal(korb.length, 1);
    assert.equal(korb[0].qty, 1);
    assert.match(korb[0].id, /einzelfeld/);
    assert.equal(korb.some((zeile) => zeile.qty >= 5), false);
    await mieten.goto(`${base}/produkt/kofferanhaenger/`, { waitUntil: "networkidle" });
    await mieten.screenshot({ path: path.join(bilder, "anhaenger-seite-390.png"), fullPage: false });
    await klein.goto(`${base}/kaufen/bauzaun/bauzaun/`, { waitUntil: "networkidle" });
    await klein.locator(".pkarte-link").first().click();
    await klein.waitForSelector(".produkt-panel.ist-offen");
    const blatt = await box(klein, ".produkt-panel-blatt");
    assert.ok(blatt.height <= 740 * 0.88 + 8, String(blatt.height));
    await klein.screenshot({ path: path.join(bilder, "panel-360.png"), fullPage: false });
    await desktop.goto(`${base}/kaufen/bauzaun/bauzaun/`, { waitUntil: "networkidle" });
    await desktop.locator(".pkarte-link").first().click();
    await desktop.waitForSelector(".produkt-panel.ist-offen");
    await desktop.screenshot({ path: path.join(bilder, "panel-1280.png"), fullPage: false });
    const titelSchrift = await Promise.all([
      klein.evaluate(() => parseFloat(getComputedStyle(document.querySelector("#panel-titel")).fontSize)),
      desktop.evaluate(() => parseFloat(getComputedStyle(document.querySelector("#panel-titel")).fontSize)),
    ]);
    assert.ok(titelSchrift[0] <= 18, "Mobil " + titelSchrift[0]);
    assert.ok(titelSchrift[1] >= 30, "Desktop " + titelSchrift[1]);
    assert.ok(titelSchrift[1] >= titelSchrift[0] + 12, titelSchrift.join(" < "));
    await desktop.goto(`${base}/produkt/bauzaun-10075/`, { waitUntil: "networkidle" });
    const seitenTitel = await desktop.evaluate(() => parseFloat(getComputedStyle(document.querySelector("main h1")).fontSize));
    assert.ok(seitenTitel >= 32, "Produktseite " + seitenTitel);
    await kaufen.goto(`${base}/kaufen/verkehr/richt/`, { waitUntil: "networkidle" });
    await kaufen.waitForSelector(".pkarte");
    const ueberlauf = await kaufen.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
    assert.equal(ueberlauf, true);
    await kaufen.screenshot({ path: path.join(bilder, "zeichen.png"), fullPage: false });
  } finally {
    await browser.close();
    server.kill();
  }
});

test("Bauzaun-Set, +30-Chip und Füße/Schellen", { skip, timeout: 180000 }, async () => {
  const { chromium } = createRequire(playwrightPkg)("playwright-core");
  const port = 8918;
  const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: path.join(root, "dist"), stdio: "ignore" });
  const base = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox"] });
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Server startet nicht")), 8000);
      const ask = () => {
        const req = http.get(`${base}/mieten/bauzaun/`, (res) => {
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
    const seite = await browser.newPage({ viewport: { width: 390, height: 844, isMobile: true, hasTouch: true } });
    await seite.goto(`${base}/mieten/bauzaun/`, { waitUntil: "networkidle" });
    assert.equal(await seite.locator(".pkarte h3", { hasText: "Komplett-Set" }).count(), 0);
    assert.equal(await seite.locator(".katalog-highlight").count(), 0);
    await seite.locator(".pkarte").filter({
      has: seite.locator("h3", { hasText: /^Bauzaun Profi 3,5 × 2,0 m$/ }),
    }).locator(".pkarte-link").click();
    await seite.waitForSelector(".produkt-panel.ist-offen [data-plus30]");
    assert.equal(await seite.locator(".produkt-panel [data-fuss-mit]").isChecked(), false);
    assert.equal(await seite.locator(".produkt-panel [data-schelle-mit]").isChecked(), false);
    assert.equal(await seite.locator(".produkt-panel [data-sicht-mit]").isChecked(), false);
    assert.equal(await seite.locator(".produkt-panel [data-fuss-wahl]").isHidden(), true);
    assert.equal(await seite.locator(".produkt-panel [data-schelle-wahl]").isHidden(), true);
    assert.equal(await seite.locator(".produkt-panel [data-sicht-wahl]").isHidden(), true);
    assert.equal(await seite.locator(".produkt-panel [data-paket-menge]").inputValue(), "1");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="fuss"]').inputValue(), "2");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="schelle"]').inputValue(), "1");
    async function fussMasse() {
      return seite.evaluate(() => {
        const fuss = document.querySelector(".produkt-panel-fuss").getBoundingClientRect();
        const scroll = document.querySelector(".produkt-panel-scroll");
        return { fuss: Math.round(fuss.height), scroll: scroll.clientHeight };
      });
    }
    const ruhe = await fussMasse();
    assert.ok(ruhe.fuss < 260, "Fuß in Ruhe " + ruhe.fuss);
    assert.ok(ruhe.scroll > 400, "Scroll in Ruhe " + ruhe.scroll);
    await seite.locator(".produkt-panel [data-plus30]").click();
    assert.equal(await seite.locator(".produkt-panel [data-paket-menge]").inputValue(), "30");
    assert.match(await seite.locator(".produkt-panel [data-meter]").innerText(), /= 105 m Gesamtlänge · 1 × Ständer inklusive/);
    assert.doesNotMatch(await seite.locator(".produkt-panel [data-meter]").innerText(), /\+ 1 Feld/);
    assert.doesNotMatch(await seite.locator(".produkt-panel-fuss").innerText(), /0 × Ständer/);
    assert.doesNotMatch(await seite.locator(".produkt-panel-fuss").innerText(), /Einzelfeld/);
    assert.equal(await seite.locator(".produkt-panel [data-auswahl]").isHidden(), true);
    const nach30 = await fussMasse();
    assert.ok(nach30.fuss < 260, "Fuß nach +30 " + nach30.fuss);
    assert.ok(nach30.scroll > 400, "Scroll nach +30 " + nach30.scroll);
    await seite.evaluate(() => localStorage.clear());
    await seite.locator(".produkt-panel [data-legen]").click();
    await seite.waitForFunction(() => window.CART && window.CART.all().length === 1);
    const nurFeld = await seite.evaluate(() => window.CART.all());
    assert.equal(nurFeld.length, 1);
    assert.equal(nurFeld[0].slug, "bauzaun-10075");
    assert.equal(nurFeld[0].qty, 30);
    assert.match(await seite.locator(".produkt-panel [data-legen]").innerText(), /Im Anfragekorb/);
    assert.equal(await seite.locator(".produkt-panel [data-aktion-status]").isHidden(), true);
    const folge = await seite.evaluate(() => {
      const kasten = document.querySelector(".produkt-panel [data-aktion-folge]");
      const knoepfe = [...(kasten ? kasten.querySelectorAll("a, button") : [])];
      if (knoepfe.length < 2) return { text: "", nebeneinander: false, hoehe: 0 };
      const a = knoepfe[0].getBoundingClientRect();
      const b = knoepfe[1].getBoundingClientRect();
      return {
        text: kasten.innerText,
        nebeneinander: Math.abs(a.top - b.top) < 4 && a.right <= b.left + 2,
        hoehe: Math.round(kasten.getBoundingClientRect().height),
      };
    });
    assert.match(folge.text, /Weiter stöbern/);
    assert.match(folge.text, /Anfrage ansehen \(1\)/);
    assert.equal(folge.nebeneinander, true);
    assert.ok(folge.hoehe < 56, String(folge.hoehe));
    const nachLegen = await fussMasse();
    assert.ok(nachLegen.fuss < 300, "Fuß nach dem Legen " + nachLegen.fuss);
    assert.ok(nachLegen.scroll > 360, "Scroll nach dem Legen " + nachLegen.scroll);
    await seite.evaluate(() => localStorage.clear());
    await seite.locator(".produkt-panel [data-paket-menge]").fill("12");
    await seite.locator(".produkt-panel [data-paket-menge]").dispatchEvent("change");
    await seite.locator(".produkt-panel [data-plus30]").click();
    assert.equal(await seite.locator(".produkt-panel [data-paket-menge]").inputValue(), "42");
    assert.match(await seite.locator(".produkt-panel [data-meter]").innerText(), /= 147 m Gesamtlänge · 1 × Ständer inklusive \+ 12 Felder/);
    await seite.locator(".produkt-panel [data-paket-menge]").fill("60");
    await seite.locator(".produkt-panel [data-paket-menge]").dispatchEvent("change");
    assert.match(await seite.locator(".produkt-panel [data-meter]").innerText(), /= 210 m Gesamtlänge · 2 × Ständer inklusive/);
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="fuss"]').inputValue(), "61");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="schelle"]').inputValue(), "60");
    await seite.locator(".produkt-panel [data-fuss-mit]").check();
    await seite.locator(".produkt-panel [data-schelle-mit]").check();
    await seite.waitForSelector(".produkt-panel [data-fuss-wahl]:not([hidden])");
    await seite.waitForSelector(".produkt-panel [data-schelle-wahl]:not([hidden])");
    assert.equal(await seite.locator(".produkt-panel [data-sicht-wahl]").isHidden(), true);
    assert.match(await seite.locator(".produkt-panel [data-paket-inkl]").innerText(), /Inkl\. 61× Betonfuß, 60× Schelle/);
    const touch = await seite.evaluate(() => {
      function mass(el) {
        const box = el.getBoundingClientRect();
        return { h: box.height, f: parseFloat(getComputedStyle(el).fontSize), w: box.width };
      }
      const fuss = document.querySelector(".produkt-panel [data-fuss-art]");
      const schelle = document.querySelector(".produkt-panel [data-schelle-art]");
      const knopf = document.querySelector(".produkt-panel .paket-zeile .stepper button");
      const eingabe = document.querySelector('.produkt-panel [data-zubehoer="fuss"]');
      const menge = document.querySelector(".produkt-panel .paket-menge .stepper button");
      return {
        fuss: mass(fuss),
        schelle: mass(schelle),
        knopf: mass(knopf),
        eingabe: mass(eingabe),
        menge: mass(menge),
        fussText: fuss.selectedOptions[0].textContent,
        schelleText: schelle.selectedOptions[0].textContent,
      };
    });
    for (const teil of [touch.fuss, touch.schelle, touch.knopf, touch.eingabe, touch.menge]) {
      assert.ok(teil.h >= 44, JSON.stringify(teil));
      assert.ok(teil.f >= 16, JSON.stringify(teil));
    }
    assert.equal(touch.fussText, "Betonfuß 31 kg");
    assert.equal(touch.schelleText, "Verbindungsschelle 2,5 mm");
    const kreuz = await seite.evaluate(() => {
      const wurzel = document.querySelector(".produkt-panel-blatt");
      function imBlick(el) {
        const rect = el.getBoundingClientRect();
        let node = el.parentElement;
        while (node && node !== document.body) {
          const stil = getComputedStyle(node);
          if (/(auto|scroll|hidden|clip)/.test(`${stil.overflow} ${stil.overflowY} ${stil.overflowX}`)) {
            const clip = node.getBoundingClientRect();
            const x = Math.min(rect.right, clip.right) - Math.max(rect.left, clip.left);
            const y = Math.min(rect.bottom, clip.bottom) - Math.max(rect.top, clip.top);
            if (x < 8 || y < 8) return false;
          }
          node = node.parentElement;
        }
        return true;
      }
      const nodes = [...wurzel.querySelectorAll("button, a, input, select, label, h2, h3, p, dt, dd")].filter((el) => {
        if (el.closest("[hidden]")) return false;
        const stil = getComputedStyle(el);
        if (stil.display === "none" || stil.visibility === "hidden") return false;
        const box = el.getBoundingClientRect();
        return box.width > 8 && box.height > 8 && imBlick(el);
      });
      const fund = [];
      for (let i = 0; i < nodes.length; i += 1) {
        for (let j = i + 1; j < nodes.length; j += 1) {
          const a = nodes[i];
          const b = nodes[j];
          if (a.contains(b) || b.contains(a)) continue;
          if (a.closest(".produkt-panel-buehne") && b.closest(".produkt-panel-buehne")) continue;
          const ra = a.getBoundingClientRect();
          const rb = b.getBoundingClientRect();
          const x = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
          const y = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
          if (x > 6 && y > 6) fund.push(`${a.className} ∩ ${b.className}`.slice(0, 140));
        }
      }
      return fund.slice(0, 6);
    });
    assert.deepEqual(kreuz, []);
    assert.ok(touch.fuss.w >= 280, String(touch.fuss.w));
    assert.ok(touch.schelle.w >= 280, String(touch.schelle.w));
    await seite.locator('.produkt-panel [data-zubehoer="fuss"]').fill("7");
    await seite.locator('.produkt-panel [data-zubehoer="fuss"]').dispatchEvent("change");
    await seite.locator(".produkt-panel [data-paket-menge]").fill("4");
    await seite.locator(".produkt-panel [data-paket-menge]").dispatchEvent("change");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="fuss"]').inputValue(), "7");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="schelle"]').inputValue(), "4");
    const ueber = await seite.evaluate(() => {
      const blatt = document.querySelector(".produkt-panel-blatt");
      return document.documentElement.scrollWidth <= window.innerWidth + 1
        && blatt.scrollWidth <= blatt.clientWidth + 1;
    });
    assert.equal(ueber, true);
    await seite.evaluate(() => localStorage.clear());
    await seite.locator(".produkt-panel [data-legen]").click();
    await seite.waitForFunction(() => window.CART && window.CART.all().length === 3);
    const korb = await seite.evaluate(() => window.CART.all());
    assert.equal(korb.every((zeile) => zeile.welt === "miete"), true);
    assert.equal(korb[0].slug, "bauzaun-10075");
    assert.equal(korb[0].qty, 4);
    assert.equal(korb[1].slug, "fuss-10005");
    assert.equal(korb[1].qty, 7);
    assert.equal(korb[2].slug, "zubehoer-10002-1");
    assert.equal(korb[2].qty, 4);
    assert.match(await seite.locator(".produkt-panel [data-legen]").innerText(), /Im Anfragekorb/);
    assert.match(await seite.locator(".produkt-panel [data-paket-inkl]").innerText(), /Inkl\. 7× Betonfuß, 4× Schelle/);
    assert.equal(await seite.locator(".produkt-panel [data-aktion-status]").isHidden(), true);
    await seite.evaluate(() => localStorage.clear());
    await seite.locator(".produkt-panel [data-fuss-mit]").uncheck();
    await seite.locator(".produkt-panel [data-schelle-mit]").uncheck();
    assert.equal(await seite.locator("[data-fuss-art] option", { hasText: "Keine Füße" }).count(), 0);
    assert.equal(await seite.locator("[data-schelle-art] option", { hasText: "Keine Schellen" }).count(), 0);
    await seite.locator(".produkt-panel [data-legen]").click();
    await seite.waitForFunction(() => window.CART && window.CART.all().length === 1);
    const nurZaun = await seite.evaluate(() => window.CART.all());
    assert.equal(nurZaun.length, 1);
    assert.equal(nurZaun[0].slug, "bauzaun-10075");
    await seite.setViewportSize({ width: 360, height: 740 });
    await seite.goto(`${base}/mieten/bauzaun/`, { waitUntil: "networkidle" });
    await seite.locator(".pkarte").filter({
      has: seite.locator("h3", { hasText: /^Bauzaun Profi 3,5 × 2,0 m$/ }),
    }).locator(".pkarte-link").click();
    await seite.waitForSelector(".produkt-panel.ist-offen [data-plus30]");
    await seite.locator(".produkt-panel [data-fuss-mit]").check();
    await seite.locator(".produkt-panel [data-schelle-mit]").check();
    await seite.locator(".produkt-panel [data-sicht-mit]").check();
    await seite.waitForSelector(".produkt-panel [data-sicht-wahl]:not([hidden])");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="fuss"]').inputValue(), "2");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="schelle"]').inputValue(), "1");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="sicht"]').inputValue(), "1");
    await seite.locator(".produkt-panel .paket-menge [data-step='1']").click();
    assert.equal(await seite.locator(".produkt-panel [data-paket-menge]").inputValue(), "2");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="fuss"]').inputValue(), "3");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="schelle"]').inputValue(), "2");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="sicht"]').inputValue(), "2");
    assert.match(await seite.locator(".produkt-panel [data-paket-inkl]").innerText(), /Inkl\. 3× Betonfuß, 2× Schelle, 2× Netz/);
    await seite.locator(".produkt-panel [data-plus30]").click();
    assert.equal(await seite.locator(".produkt-panel [data-paket-menge]").inputValue(), "32");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="fuss"]').inputValue(), "33");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="schelle"]').inputValue(), "32");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="sicht"]').inputValue(), "32");
    await seite.locator(".produkt-panel .paket-menge [data-step='-1']").click();
    assert.equal(await seite.locator(".produkt-panel [data-paket-menge]").inputValue(), "31");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="fuss"]').inputValue(), "32");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="schelle"]').inputValue(), "31");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="sicht"]').inputValue(), "31");
    const mengenFeld = seite.locator(".produkt-panel [data-paket-menge]");
    await mengenFeld.fill("10");
    await mengenFeld.dispatchEvent("input");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="fuss"]').inputValue(), "11");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="schelle"]').inputValue(), "10");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="sicht"]').inputValue(), "10");
    await mengenFeld.dispatchEvent("change");
    assert.match(await seite.locator(".produkt-panel [data-paket-inkl]").innerText(), /Inkl\. 11× Betonfuß, 10× Schelle, 10× Netz/);
    await seite.locator('.produkt-panel [data-zubehoer="schelle"]').fill("5");
    await seite.locator('.produkt-panel [data-zubehoer="schelle"]').dispatchEvent("change");
    await mengenFeld.fill("8");
    await mengenFeld.dispatchEvent("change");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="fuss"]').inputValue(), "9");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="schelle"]').inputValue(), "5");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="sicht"]').inputValue(), "8");
    assert.match(await seite.locator(".produkt-panel [data-paket-inkl]").innerText(), /Inkl\. 9× Betonfuß, 5× Schelle, 8× Netz/);
    for (const breite of [360, 400, 430]) {
      await seite.setViewportSize({ width: breite, height: 740 });
      await seite.evaluate(() => { document.querySelector(".produkt-panel-scroll").scrollTop = 0; });
      await seite.waitForFunction(() => {
        const sprung = document.querySelector("[data-mengen-sprung]");
        return sprung && !sprung.hidden && /Menge & Zubehör wählen/.test(sprung.textContent);
      });
      const oben = await seite.evaluate(() => {
        const scroll = document.querySelector(".produkt-panel-scroll");
        const fuss = document.querySelector(".produkt-panel-fuss");
        const blatt = document.querySelector(".produkt-panel-blatt");
        const galerie = document.querySelector(".produkt-panel-galerie");
        const block = document.querySelector("[data-panel-zubehoer]");
        const knopf = document.querySelector(".produkt-panel [data-legen]");
        const sprung = document.querySelector("[data-mengen-sprung]");
        const scrollBox = scroll.getBoundingClientRect();
        const galerieBox = galerie.getBoundingClientRect();
        const sprungBox = sprung.getBoundingClientRect();
        const fussBox = fuss.getBoundingClientRect();
        return {
          zubehoerImScroll: !!(block && scroll.contains(block) && !fuss.contains(block)),
          mengeImScroll: scroll.contains(document.querySelector("[data-paket-menge]")),
          knopfImScroll: !!(knopf && scroll.contains(knopf) && !fuss.contains(knopf)),
          knopfImFuss: !!(knopf && fuss.contains(knopf)),
          fussHoehe: Math.round(fussBox.height),
          scrollClient: scroll.clientHeight,
          kannScrollen: scroll.scrollHeight > scroll.clientHeight + 40,
          oben: galerieBox.height > 20 && galerieBox.top >= scrollBox.top - 2 && galerieBox.bottom <= scrollBox.bottom + 2,
          sprungOben: sprungBox.top >= scrollBox.bottom - 2,
          blattClip: blatt.scrollHeight <= blatt.clientHeight + 2,
        };
      });
      assert.equal(oben.zubehoerImScroll, true, String(breite));
      assert.equal(oben.mengeImScroll, true, String(breite));
      assert.equal(oben.knopfImScroll, true, String(breite));
      assert.equal(oben.knopfImFuss, false, String(breite));
      assert.ok(oben.fussHoehe < 160, breite + " Fuß " + oben.fussHoehe);
      assert.ok(oben.scrollClient > 200, breite + " Scroll " + oben.scrollClient);
      assert.equal(oben.kannScrollen, true, String(breite));
      assert.equal(oben.oben, true, String(breite));
      assert.equal(oben.sprungOben, true, JSON.stringify(oben));
      assert.equal(oben.blattClip, true, String(breite));
      await seite.evaluate(() => {
        const scroll = document.querySelector(".produkt-panel-scroll");
        const sicht = document.querySelector("[data-sicht-wahl]");
        const box = sicht.getBoundingClientRect();
        const clip = scroll.getBoundingClientRect();
        scroll.scrollTop += box.top - clip.top;
      });
      const sichtSichtbar = await seite.evaluate(() => {
        const scroll = document.querySelector(".produkt-panel-scroll").getBoundingClientRect();
        const box = document.querySelector("[data-sicht-wahl]").getBoundingClientRect();
        return box.height > 20 && box.top >= scroll.top - 2 && box.bottom <= scroll.bottom + 2;
      });
      assert.equal(sichtSichtbar, true, String(breite));
      await seite.evaluate(() => {
        const scroll = document.querySelector(".produkt-panel-scroll");
        const knopf = document.querySelector(".produkt-panel [data-legen]");
        const box = knopf.getBoundingClientRect();
        const clip = scroll.getBoundingClientRect();
        scroll.scrollTop += box.top - clip.top;
      });
      await seite.waitForFunction(() => document.querySelector("[data-mengen-sprung]").hidden);
      const knopfSichtbar = await seite.evaluate(() => {
        const scroll = document.querySelector(".produkt-panel-scroll").getBoundingClientRect();
        const box = document.querySelector(".produkt-panel [data-legen]").getBoundingClientRect();
        return box.height >= 44 && box.top >= scroll.top - 2 && box.bottom <= scroll.bottom + 8;
      });
      assert.equal(knopfSichtbar, true, String(breite));
    }
    await seite.setViewportSize({ width: 390, height: 844 });
    await seite.goto(`${base}/kaufen/bauzaun/`, { waitUntil: "networkidle" });
    assert.equal(await seite.locator(".katalog-highlight").count(), 0);
    assert.equal(await seite.locator(".pkarte h3, .katalog-highlight h3", { hasText: "Komplett-Set" }).count(), 0);
    assert.equal(await seite.locator("[data-kategorien-auf], .katalog-orientierung").count(), 0);
    const sprungLeiste = await seite.evaluate(() => {
      const werk = document.querySelector(".kat-werkzeug").getBoundingClientRect();
      const wahl = document.querySelector("[data-unter-wahl]").getBoundingClientRect();
      const chips = getComputedStyle(document.querySelector(".unter-spruenge")).display;
      return {
        chips,
        wahl: getComputedStyle(document.querySelector(".unter-wahl")).display,
        filter: document.querySelector("[data-filter-auf], [data-filter-sheet]") !== null,
        anteil: wahl.width / werk.width,
        hoehe: werk.height,
        overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
      };
    });
    assert.equal(sprungLeiste.chips, "none");
    assert.notEqual(sprungLeiste.wahl, "none");
    assert.equal(sprungLeiste.filter, false);
    assert.ok(sprungLeiste.anteil > 0.9, String(sprungLeiste.anteil));
    assert.ok(sprungLeiste.hoehe < 80, String(sprungLeiste.hoehe));
    assert.equal(sprungLeiste.overflow, true);
    await seite.locator('.pkarte-link[href$="bauzaun-10029/"]').click();
    await seite.waitForSelector(".produkt-panel.ist-offen [data-plus30]");
    assert.equal((await seite.locator(".produkt-panel [data-plus30]").innerText()).trim(), "+30 (1 Ständer)");
    assert.doesNotMatch(await seite.locator(".produkt-panel [data-meter]").innerText(), /Ständer/);
    await seite.locator(".produkt-panel [data-plus30]").click();
    assert.match(await seite.locator(".produkt-panel [data-meter]").innerText(), /= 66 m Gesamtlänge · 1 × Ständer inklusive/);
    await seite.locator(".produkt-panel [data-fuss-mit]").check();
    assert.equal(await seite.locator(".produkt-panel [data-schelle-wahl]").isHidden(), true);
    await seite.evaluate(() => localStorage.clear());
    await seite.locator(".produkt-panel [data-legen]").click();
    await seite.waitForFunction(() => window.CART && window.CART.all().length === 2);
    const nurFuesse = await seite.evaluate(() => window.CART.all());
    assert.equal(nurFuesse[0].welt, "kauf");
    assert.equal(nurFuesse[0].qty, 30);
    assert.equal(nurFuesse[1].slug, "fuss-10005");
    assert.equal(nurFuesse.some((zeile) => /schelle|sicht/i.test(zeile.slug)), false);
    await seite.goto(`${base}/mieten/bauzaun/absperrgitter/`, { waitUntil: "networkidle" });
    await seite.locator(".pkarte").filter({
      has: seite.locator("h3", { hasText: /^Absperrgitter leicht$/ }),
    }).locator(".pkarte-link").click();
    await seite.waitForSelector(".produkt-panel.ist-offen [data-plus30]");
    await seite.locator(".produkt-panel [data-paket-menge]").fill("30");
    await seite.locator(".produkt-panel [data-paket-menge]").dispatchEvent("change");
    assert.match(await seite.locator(".produkt-panel [data-meter]").innerText(), /= 75 m Gesamtlänge · 1 × Ständer inklusive/);
    await seite.locator(".produkt-panel [data-sicht-mit]").check();
    await seite.locator(".produkt-panel [data-sicht-art]").selectOption("sichtschutzfolie");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="sicht"]').inputValue(), "30");
    await seite.evaluate(() => localStorage.clear());
    await seite.locator(".produkt-panel [data-legen]").click();
    await seite.waitForFunction(() => window.CART && window.CART.all().length === 2);
    const mitFolie = await seite.evaluate(() => window.CART.all());
    assert.equal(mitFolie.every((zeile) => zeile.welt === "miete"), true);
    assert.equal(mitFolie[0].slug, "absperrung-10026");
    assert.equal(mitFolie[0].qty, 30);
    assert.equal(mitFolie[1].slug, "sichtschutzfolie");
    assert.equal(mitFolie[1].name, "Sichtschutzfolie");
    assert.equal(mitFolie[1].qty, 30);
    assert.equal((await seite.locator(".korb-toast").innerText()).trim(), "✓ Im Anfragekorb");
    assert.equal(await seite.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
    await seite.evaluate(() => {
      const posten = [1, 2, 3, 4, 5, 6].map((n) => ({
        id: `kauf:artikel-${n}`,
        name: `Artikel ${n}`,
        qty: 1,
        welt: "kauf",
        slug: `artikel-${n}`,
      }));
      localStorage.setItem("amk-wunsch", JSON.stringify(posten));
    });
    await seite.goto(`${base}/anfrage/`, { waitUntil: "networkidle" });
    await seite.waitForSelector(".korb-zeile");
    const leiste = await seite.evaluate(() => {
      const bar = document.querySelector(".korb-weiter-leiste");
      const tab = document.querySelector(".tabbar");
      const barBox = bar.getBoundingClientRect();
      const tabBox = tab.getBoundingClientRect();
      const stil = getComputedStyle(bar);
      return {
        fixed: stil.position === "fixed",
        sichtbar: barBox.top >= 0 && barBox.bottom <= window.innerHeight + 1 && barBox.width > 200,
        ueber: Math.abs(barBox.bottom - tabBox.top) <= 1,
        zahl: document.querySelector("#anfrage-weiter-zahl").textContent,
        text: document.querySelector("#anfrage-weiter").textContent,
        overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
        bg: getComputedStyle(document.querySelector("#anfrage-weiter")).backgroundColor,
        fg: getComputedStyle(document.querySelector("#anfrage-weiter")).color,
      };
    });
    assert.equal(leiste.fixed, true);
    assert.equal(leiste.sichtbar, true);
    assert.equal(leiste.ueber, true);
    assert.equal(leiste.zahl, "6 Artikel");
    assert.match(leiste.text, /Weiter zu Ihren Angaben/);
    assert.equal(leiste.overflow, true);
    assert.equal(leiste.bg, "rgb(31, 77, 58)");
    assert.equal(leiste.fg, "rgb(255, 255, 255)");
    await seite.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    assert.equal(await seite.evaluate(() => {
      const link = document.querySelector("#anfrage-weitere").getBoundingClientRect();
      const bar = document.querySelector(".korb-weiter-leiste").getBoundingClientRect();
      return link.height > 20 && link.bottom <= bar.top + 1 && link.top >= 0;
    }), true);
    await seite.locator("#anfrage-weiter").click();
    await seite.waitForSelector("#anfrage-auswahl");
    const details = seite.locator("#anfrage-auswahl");
    assert.equal(await details.evaluate((el) => el.open), false);
    assert.match(await seite.locator("#anfrage-summe").innerText(), /Ihre Auswahl \(6× Kaufen\)/);
    await details.locator("summary").click();
    assert.match(await details.innerText(), /1× Artikel 1/);
    assert.equal(await seite.locator("#anfrage-aendern").isVisible(), true);
    assert.equal(await seite.evaluate(() => {
      const hinweis = document.querySelector(".form-hinweis");
      const senden = document.querySelector(".korb-senden");
      return !!(hinweis && senden && (hinweis.compareDocumentPosition(senden) & Node.DOCUMENT_POSITION_FOLLOWING));
    }), true);
    assert.match(await seite.locator(".form-hinweis").innerText(), /öffnet Ihr E-Mail-Programm mit fertiger Artikelliste/);
    const sendenFarbe = await seite.evaluate(() => {
      const stil = getComputedStyle(document.querySelector(".korb-senden"));
      return { bg: stil.backgroundColor, fg: stil.color };
    });
    assert.equal(sendenFarbe.bg, "rgb(31, 77, 58)");
    assert.equal(sendenFarbe.fg, "rgb(255, 255, 255)");
    assert.equal(await seite.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
    await seite.locator("#anfrage-aendern").click();
    await seite.waitForSelector("#anfrage-weiter", { state: "visible" });
    await seite.locator("#anfrage-weiter").click();
    await seite.setViewportSize({ width: 1440, height: 900 });
    await seite.waitForSelector(".korb-seite-karte");
    const spalten = await seite.evaluate(() => {
      const form = document.querySelector(".korb-formular").getBoundingClientRect();
      const karte = document.querySelector(".korb-seite-karte").getBoundingClientRect();
      const senden = document.querySelector(".korb-senden").getBoundingClientRect();
      const wa = document.querySelector("#anfrage-wa").getBoundingClientRect();
      return {
        nebeneinander: karte.left >= form.right - 2 && Math.abs(karte.top - form.top) < 80,
        formBreit: form.width <= 700 && form.width >= 400,
        karte: karte.width > 180 && karte.height > 40,
        detailsWeg: getComputedStyle(document.querySelector(".korb-auswahl")).display === "none",
        aendern: document.querySelector("#anfrage-seite-aendern").getClientRects().length > 0,
        zeile: /1× Artikel 1/.test(document.querySelector("#anfrage-seite-liste").innerText),
        overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
        knoepfe: Math.abs(senden.top - wa.top) < 4 && wa.left >= senden.right - 2,
      };
    });
    assert.equal(spalten.nebeneinander, true);
    assert.equal(spalten.formBreit, true);
    assert.equal(spalten.karte, true);
    assert.equal(spalten.detailsWeg, true);
    assert.equal(spalten.aendern, true);
    assert.equal(spalten.zeile, true);
    assert.equal(spalten.overflow, true);
    assert.equal(spalten.knoepfe, true);
    await seite.setViewportSize({ width: 390, height: 844 });
    assert.equal(await seite.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
  } finally {
    await browser.close();
    server.kill();
  }
});

test("Schilder-Raster, Relevanz und Orientierung", { skip, timeout: 180000 }, async () => {
  const { chromium } = createRequire(playwrightPkg)("playwright-core");
  const port = 8931;
  const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: path.join(root, "dist"), stdio: "ignore" });
  const base = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox"] });
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Server startet nicht")), 8000);
      const ask = () => {
        const req = http.get(`${base}/kaufen/verkehr/`, (res) => {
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
    const seite = await browser.newPage({ viewport: { width: 390, height: 844, isMobile: true, hasTouch: true } });
    await seite.goto(`${base}/kaufen/verkehr/richt/`, { waitUntil: "networkidle" });
    await seite.waitForSelector(".schilder-raster .pkarte");
    const anfang = await seite.locator(".schilder-raster .pkarte").count();
    assert.ok(anfang >= 10 && anfang <= 12, String(anfang));
    const haupt = await seite.locator("main").innerText();
    assert.doesNotMatch(haupt, /Schilder nach Plan/);
    assert.match(haupt, /Alle Schilder anzeigen \(\d+\)/);
    assert.equal(await seite.locator(".karussell-stand").filter({ hasText: /1\s*\/\s*1/ }).count(), 0);
    await seite.locator("[data-schilder-suche]").fill("283");
    await seite.waitForFunction(() => /Haltverbot/.test(document.querySelector(".schilder-raster")?.innerText || ""));
    const zu283 = await seite.locator(".schilder-raster .pkarte").count();
    assert.ok(zu283 >= 1 && zu283 < 40, String(zu283));
    await seite.locator("[data-schilder-suche]").fill("Halteverbot");
    await seite.waitForFunction(() => /Z 283/.test(document.querySelector(".schilder-raster")?.innerText || ""));
    await seite.locator("[data-schilder-suche]").fill("");
    await seite.locator("[data-schilder-alle]").click();
    await seite.waitForFunction(() => document.querySelectorAll(".schilder-raster .pkarte").length > 40);
    assert.equal(await seite.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
    await seite.goto(`${base}/kaufen/verkehr/schilder/`, { waitUntil: "networkidle" });
    await seite.waitForSelector(".pkarte");
    assert.match(await seite.locator("main").innerText(), /K1 Bakenfuß/);
    assert.equal(await seite.locator(".karussell-stand").filter({ hasText: /1\s*\/\s*1/ }).count(), 0);
    await seite.goto(`${base}/suche/?q=Bauzaun`, { waitUntil: "networkidle" });
    await seite.waitForSelector(".suche-karte");
    const erste = seite.locator(".suche-karte").first();
    assert.match(await erste.innerText(), /Bauzaun Profi 3,5 × 2,0 m/);
    assert.equal(await erste.locator(".welt-badge.ist-miete").count(), 1);
    assert.equal(await erste.locator(".welt-badge.ist-kauf").count(), 1);
    await seite.setViewportSize({ width: 1440, height: 900 });
    await seite.goto(`${base}/`, { waitUntil: "networkidle" });
    const kante = await seite.evaluate(() => {
      const hero = document.querySelector(".hero--start .hero-copy")?.getBoundingClientRect();
      const kachel = document.querySelector(".start-kat .wrap")?.getBoundingClientRect();
      if (!hero || !kachel) return 99;
      return Math.abs(hero.left - kachel.left);
    });
    assert.ok(kante <= 1, String(kante));
    await seite.goto(`${base}/kaufen/bauzaun/`, { waitUntil: "networkidle" });
    assert.equal(await seite.locator("[data-filter-auf], [data-filter-sheet]").count(), 0);
    assert.equal(await seite.locator("[data-kategorien-auf], .katalog-orientierung").count(), 0);
    const kopf = await seite.evaluate(() => {
      const link = document.querySelector(".nav a");
      const liste = document.querySelector(".nav ul");
      const korb = document.querySelector(".header-bar .inquiry");
      return {
        schrift: parseFloat(getComputedStyle(link).fontSize),
        abstand: parseFloat(getComputedStyle(liste).columnGap || getComputedStyle(liste).gap),
        rahmen: getComputedStyle(korb).textDecorationLine,
        text: korb.innerText.replace(/\s+/g, " ").trim(),
      };
    });
    assert.ok(kopf.schrift >= 15 && kopf.schrift <= 17, String(kopf.schrift));
    assert.ok(kopf.abstand >= 16, String(kopf.abstand));
    assert.equal(kopf.rahmen, "none");
    assert.match(kopf.text, /^Anfrage$/);
    await seite.goto(`${base}/`, { waitUntil: "networkidle" });
    await seite.waitForSelector("#neuheiten a[data-modus='miete']");
    await seite.waitForSelector("#neuheiten a[data-modus='kauf']");
    const kaufFarbe = await seite.locator("#neuheiten a.tile-modus--kauf").first().evaluate((el) => ({
      schrift: getComputedStyle(el).color,
      hintergrund: getComputedStyle(el).backgroundColor,
    }));
    assert.equal(kaufFarbe.schrift, "rgb(255, 255, 255)");
    assert.ok(kontrast(kaufFarbe.schrift, kaufFarbe.hintergrund) >= 7, JSON.stringify(kaufFarbe));
    await seite.locator("#neuheiten a[data-modus='kauf']").first().click();
    await seite.waitForSelector(".produkt-panel.ist-offen [data-kontext]");
    assert.equal(await seite.locator("[data-panel-modus], .produkt-panel .segment").count(), 0);
    assert.equal((await seite.locator(".produkt-panel [data-kontext]").innerText()).trim(), "Kaufen");
    const fuss = await seite.evaluate(() => {
      const wahl = document.querySelector(".produkt-panel-wahl");
      const stil = getComputedStyle(wahl);
      const aktion = getComputedStyle(document.querySelector(".panel-aktion-scroll"));
      const spalten = getComputedStyle(document.querySelector(".produkt-panel-scroll")).gridTemplateColumns;
      return {
        unten: parseFloat(stil.paddingBottom),
        luecke: parseFloat(aktion.gap) || parseFloat(aktion.rowGap),
        spalten,
        titel: parseFloat(getComputedStyle(document.querySelector("#panel-titel")).fontSize),
      };
    });
    assert.ok(fuss.unten >= 16, String(fuss.unten));
    assert.ok(fuss.luecke >= 12, String(fuss.luecke));
    assert.ok(fuss.titel >= 32, String(fuss.titel));
    assert.match(fuss.spalten, /\d+(\.\d+)?px \d+(\.\d+)?px/);
    await seite.evaluate(() => localStorage.clear());
    await seite.locator(".produkt-panel [data-legen]").click();
    await seite.waitForFunction(() => window.CART && window.CART.all().some((zeile) => zeile.welt === "kauf"));
    assert.equal(await seite.evaluate(() => window.CART.all().every((zeile) => zeile.welt === "kauf")), true);
    const korbText = await seite.evaluate(() => {
      const korb = document.querySelector(".header-bar .inquiry");
      const zahl = korb.querySelector(".inquiry-count");
      const vor = getComputedStyle(zahl, "::before").content;
      const nach = getComputedStyle(zahl, "::after").content;
      return `${korb.innerText} ${vor} ${zahl.textContent} ${nach}`;
    });
    assert.match(korbText, /Anfrage/);
    assert.match(korbText, /["']?\s*\(?\d+\)?/);
    assert.match(korbText, /\(/);
    assert.match(korbText, /\)/);
    await seite.keyboard.press("Escape");
    await seite.setViewportSize({ width: 390, height: 844 });
    await seite.goto(`${base}/`, { waitUntil: "networkidle" });
    await seite.waitForSelector(".start-neu .tile");
    const rad = await seite.evaluate(() => {
      const band = document.querySelector(".start-neu .tiles");
      band.scrollLeft = 0;
      window.scrollTo(0, 0);
      const event = new WheelEvent("wheel", { deltaY: 140, deltaX: 0, bubbles: true, cancelable: true });
      const ziel = band.querySelector(".tile") || band;
      const durch = ziel.dispatchEvent(event);
      return { links: band.scrollLeft, abgefangen: durch === false, seite: window.scrollY };
    });
    assert.equal(rad.abgefangen, true);
    assert.ok(rad.links > 0, String(rad.links));
    assert.equal(rad.seite, 0);
    await seite.setViewportSize({ width: 1440, height: 900 });
    await seite.goto(`${base}/mieten/bauzaun/`, { waitUntil: "networkidle" });
    const sortiment = await seite.locator("main").innerText();
    for (const name of ["engmaschig", "Mittelrohr", "Ausgleich", "1,2 m", "Paneel", "Lauftor", "Bühne", "Schwelle", "Stützstrebe", "Aushebesicherung"]) {
      assert.match(sortiment, new RegExp(name, "i"));
    }
    assert.doesNotMatch(sortiment, /Palette|Lagergestell|Stacheldraht/);
    const unter = await seite.locator("[data-unter-wahl] option").allTextContents();
    assert.equal(unter.some((text) => /Sichtschutz/i.test(text)), false);
    const paneelAbschnitt = seite.locator("section", { has: seite.locator("h3", { hasText: "Geschlossenes Paneel 2,8 × 2,0 m" }) });
    assert.equal(await paneelAbschnitt.count(), 1);
    assert.match(await paneelAbschnitt.locator("h2").innerText(), /Bauzäune 2,0 m Höhe/);
    await seite.setViewportSize({ width: 390, height: 844 });
    await seite.locator(".pkarte-link[href$='sichtschutz-10037-2/']").evaluate((el) => el.click());
    await seite.waitForSelector(".produkt-panel.ist-offen");
    assert.equal(await seite.locator(".galerie-pfeil").count(), 0);
    assert.equal(await seite.locator(".produkt-panel-galerie").evaluate((el) => getComputedStyle(el).scrollbarWidth), "none");
    const vorher = await seite.evaluate(() => window.scrollY);
    const feld = await seite.locator(".produkt-panel-scroll").boundingBox();
    await seite.mouse.move(feld.x + 24, feld.y + 40);
    await seite.mouse.wheel(0, 400);
    assert.equal(await seite.evaluate(() => window.scrollY), vorher);
    assert.equal(await seite.evaluate(() => getComputedStyle(document.body).overflowY), "hidden");
    await seite.goto(`${base}/mieten/verkehr/schilder/`, { waitUntil: "networkidle" });
    await seite.waitForSelector(".pkarte");
    assert.match(await seite.locator("main").innerText(), /K1 Bakenfuß/);
    assert.equal(await seite.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
    await seite.setViewportSize({ width: 390, height: 844 });
    for (const pfad of ["/kaufen/verkehr/", "/suche/?q=Bauzaun", "/kontakt/", "/service/"]) {
      await seite.goto(`${base}${pfad}`, { waitUntil: "networkidle" });
      assert.equal(await seite.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true, pfad);
    }
    await seite.setViewportSize({ width: 1440, height: 900 });
    for (const pfad of ["/kaufen/verkehr/", "/kontakt/", "/service/"]) {
      await seite.goto(`${base}${pfad}`, { waitUntil: "networkidle" });
      assert.equal(await seite.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true, pfad);
    }
  } finally {
    await browser.close();
    server.kill();
  }
});
