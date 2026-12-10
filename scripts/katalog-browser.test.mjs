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
    await mieten.click("[data-filter-auf]");
    await mieten.waitForSelector("[data-filter-sheet] .pill");
    const pillen = await mieten.locator(".pill").allTextContents();
    assert.equal(pillen.some((text) => text.includes("0,001")), false);
    const pill = await box(mieten, ".pill");
    assert.ok(pill.height >= 48);
    await mieten.screenshot({ path: path.join(bilder, "filter.png"), fullPage: false });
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
    await seite.locator(".pkarte").filter({
      has: seite.locator("h3", { hasText: /^Bauzaun Profi 3,5 × 2,0 m$/ }),
    }).locator(".pkarte-link").click();
    await seite.waitForSelector(".produkt-panel.ist-offen [data-plus30]");
    assert.equal(await seite.locator(".produkt-panel [data-zubehoer-mit]").isChecked(), false);
    assert.equal(await seite.locator(".produkt-panel [data-paket-zubehoer]").isHidden(), true);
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
    assert.ok(ruhe.fuss < 180, "Fuß in Ruhe " + ruhe.fuss);
    assert.ok(ruhe.scroll > 400, "Scroll in Ruhe " + ruhe.scroll);
    await seite.locator(".produkt-panel [data-plus30]").click();
    assert.equal(await seite.locator(".produkt-panel [data-paket-menge]").inputValue(), "31");
    assert.match(await seite.locator(".produkt-panel [data-meter]").innerText(), /= 108,5 m Gesamtlänge \(1 Ständer \+ 1 Feld\)/);
    assert.doesNotMatch(await seite.locator(".produkt-panel-fuss").innerText(), /0 × Komplett-Ständer/);
    assert.doesNotMatch(await seite.locator(".produkt-panel-fuss").innerText(), /Einzelfeld/);
    assert.equal(await seite.locator(".produkt-panel [data-auswahl]").isHidden(), true);
    const nach30 = await fussMasse();
    assert.ok(nach30.fuss < 180, "Fuß nach +30 " + nach30.fuss);
    assert.ok(nach30.scroll > 400, "Scroll nach +30 " + nach30.scroll);
    await seite.evaluate(() => localStorage.clear());
    await seite.locator(".produkt-panel [data-legen]").click();
    await seite.waitForFunction(() => window.CART && window.CART.all().length === 1);
    const nurFeld = await seite.evaluate(() => window.CART.all());
    assert.equal(nurFeld.length, 1);
    assert.equal(nurFeld[0].slug, "bauzaun-10075");
    assert.equal(nurFeld[0].qty, 31);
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
    assert.ok(nachLegen.fuss < 230, "Fuß nach dem Legen " + nachLegen.fuss);
    assert.ok(nachLegen.scroll > 360, "Scroll nach dem Legen " + nachLegen.scroll);
    await seite.evaluate(() => localStorage.clear());
    await seite.locator(".produkt-panel [data-paket-menge]").fill("12");
    await seite.locator(".produkt-panel [data-paket-menge]").dispatchEvent("change");
    await seite.locator(".produkt-panel [data-plus30]").click();
    assert.equal(await seite.locator(".produkt-panel [data-paket-menge]").inputValue(), "42");
    assert.match(await seite.locator(".produkt-panel [data-meter]").innerText(), /= 147 m Gesamtlänge \(1 Ständer \+ 12 Felder\)/);
    await seite.locator(".produkt-panel [data-paket-menge]").fill("60");
    await seite.locator(".produkt-panel [data-paket-menge]").dispatchEvent("change");
    assert.match(await seite.locator(".produkt-panel [data-meter]").innerText(), /= 210 m Gesamtlänge \(2 Ständer\)/);
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="fuss"]').inputValue(), "61");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="schelle"]').inputValue(), "60");
    await seite.locator(".produkt-panel [data-zubehoer-mit]").check();
    await seite.waitForSelector(".produkt-panel [data-paket-zubehoer]:not([hidden])");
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
    await seite.locator(".produkt-panel [data-fuss-art]").selectOption("");
    await seite.locator(".produkt-panel [data-schelle-art]").selectOption("");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="fuss"]').inputValue(), "0");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="schelle"]').inputValue(), "0");
    await seite.locator(".produkt-panel [data-legen]").click();
    await seite.waitForFunction(() => window.CART && window.CART.all().length === 1);
    const nurZaun = await seite.evaluate(() => window.CART.all());
    assert.equal(nurZaun.length, 1);
    assert.equal(nurZaun[0].slug, "bauzaun-10075");
    await seite.goto(`${base}/kaufen/bauzaun/`, { waitUntil: "networkidle" });
    const setKarte = seite.locator(".pkarte h3", { hasText: "Bauzaun Profi Komplett-Set (30 Felder)" });
    assert.equal(await setKarte.count(), 1);
    await setKarte.first().click();
    await seite.waitForSelector(".produkt-panel.ist-offen [data-paket-menge]");
    assert.equal(await seite.locator(".produkt-panel [data-plus30]").count(), 0);
    assert.equal(await seite.locator(".produkt-panel [data-zubehoer-mit]").isChecked(), true);
    assert.equal(await seite.locator(".produkt-panel [data-paket-zubehoer]").isHidden(), false);
    assert.match(await seite.locator(".produkt-panel [data-meter]").innerText(), /1 Set = 30 Felder = 105 m/);
    assert.match(await seite.locator(".produkt-panel [data-paket-inkl]").innerText(), /Inkl\. 31× Betonfuß, 30× Schelle/);
    assert.equal(await seite.locator(".produkt-panel .produkt-panel-preis").count(), 0);
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="fuss"]').inputValue(), "31");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="schelle"]').inputValue(), "30");
    await seite.locator(".produkt-panel .aktion-haupt .stepper button[data-step='1']").click();
    assert.equal(await seite.locator(".produkt-panel [data-paket-menge]").inputValue(), "2");
    assert.match(await seite.locator(".produkt-panel [data-meter]").innerText(), /2 Sets = 60 Felder = 210 m/);
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="fuss"]').inputValue(), "62");
    assert.equal(await seite.locator('.produkt-panel [data-zubehoer="schelle"]').inputValue(), "60");
    await seite.evaluate(() => localStorage.clear());
    await seite.locator(".produkt-panel [data-legen]").click();
    await seite.waitForFunction(() => window.CART && window.CART.all().length === 3);
    const kauf = await seite.evaluate(() => window.CART.all());
    assert.equal(kauf.every((zeile) => zeile.welt === "kauf"), true);
    assert.equal(kauf[0].slug, "bauzaun-profi-set-30");
    assert.equal(kauf[0].qty, 2);
    assert.equal(kauf[1].qty, 62);
    assert.equal(kauf[2].qty, 60);
    assert.equal(await seite.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
  } finally {
    await browser.close();
    server.kill();
  }
});
