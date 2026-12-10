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
    for (const relativ of ["chrome-linux64/chrome", "chrome-linux/chrome"]) {
      const kandidat = path.join(cache, name, relativ);
      if (existsSync(kandidat)) return kandidat;
    }
  }
  return "";
}

const chrome = chromePfad();
const playwrightPkg = ["/tmp/pw/node_modules/playwright-core/package.json", path.join(root, "node_modules/playwright-core/package.json")].find((file) => existsSync(file));
const skip = !chrome || !playwrightPkg ? "Chrome oder Playwright fehlt, Lauf übersprungen" : false;

test("Layout Runde 4", { skip, timeout: 240000 }, async () => {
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
        const req = http.get(`${base}/`, (res) => {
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
      return browser.newPage({ viewport });
    }

    async function hero(ansicht, breite, hoehe) {
      await ansicht.setViewportSize({ width: breite, height: hoehe });
      await ansicht.goto(`${base}/`, { waitUntil: "networkidle" });
      const bericht = await ansicht.evaluate(() => {
        const fund = [];
        const h1 = document.querySelector(".hero--start h1")?.getBoundingClientRect();
        const bild = document.querySelector(".hero--start .hero-media img")?.getBoundingClientRect();
        const knoepfe = [...document.querySelectorAll(".hero--start .welt-schalter a")].map((el) => el.getBoundingClientRect());
        if (!h1 || !bild) fund.push("Hero fehlt");
        else {
          if (h1.top < -1 || h1.bottom > window.innerHeight + 1) fund.push("H1 nicht vollständig sichtbar");
          const ueber = !(h1.bottom <= bild.top + 1 || bild.bottom <= h1.top + 1 || h1.right <= bild.left + 1 || bild.right <= h1.left + 1);
          if (ueber) fund.push("H1 überlappt das Hero-Bild");
        }
        if (knoepfe.length < 2) fund.push("Weltschalter fehlt");
        else if (Math.abs(knoepfe[0].y - knoepfe[1].y) > 1 || Math.abs(knoepfe[0].height - knoepfe[1].height) > 1) {
          fund.push("Mieten/Kaufen nicht auf einer Höhe");
        }
        document.querySelectorAll(".start-kat .kat-name").forEach((el) => {
          if (el.scrollWidth > el.clientWidth + 1) fund.push(`Kachel abgeschnitten: ${el.textContent}`);
        });
        return fund;
      });
      bericht.forEach((text) => fehler.push(`${breite} Start: ${text}`));
    }

    async function kopf(ansicht, breite) {
      await ansicht.setViewportSize({ width: breite, height: 900 });
      await ansicht.goto(`${base}/kaufen/`, { waitUntil: "networkidle" });
      const text = await ansicht.evaluate(() => {
        const logo = document.querySelector(".brand img")?.getBoundingClientRect();
        const nav = document.querySelector(".nav a")?.getBoundingClientRect();
        if (!logo || !nav) return "Header fehlt";
        if (logo.right > nav.left + 1) return `Logo ${Math.round(logo.right)} Nav ${Math.round(nav.left)}`;
        const bar = document.querySelector(".header-bar");
        if (bar && bar.scrollWidth > bar.clientWidth + 1) return `Header überbreit ${bar.scrollWidth}/${bar.clientWidth}`;
        const sichtbar = [...document.querySelectorAll(".header-bar > *")].filter((el) => {
          const box = el.getBoundingClientRect();
          return box.width > 2 && box.height > 2;
        });
        for (let i = 0; i < sichtbar.length - 1; i += 1) {
          const links = sichtbar[i].getBoundingClientRect();
          const rechts = sichtbar[i + 1].getBoundingClientRect();
          if (links.right > rechts.left + 1) return `${sichtbar[i].className} überlappt ${sichtbar[i + 1].className}`;
        }
        return "";
      });
      if (text) fehler.push(`${breite} Header: ${text}`);
    }

    async function stepperUndChips(ansicht, breite, hoehe, pfad = "/mieten/bauzaun/") {
      await ansicht.setViewportSize({ width: breite, height: hoehe });
      await ansicht.goto(`${base}${pfad}`, { waitUntil: "networkidle" });
      await ansicht.waitForSelector(".pkarte .stepper button");
      const text = await ansicht.evaluate(() => {
        const fund = [];
        const karte = document.querySelector(".pkarte");
        const plus = karte?.querySelector('.stepper button[data-step="1"]');
        if (!karte || !plus) fund.push("Stepper fehlt");
        else {
          const a = karte.getBoundingClientRect();
          const b = plus.getBoundingClientRect();
          if (b.right > a.right + 1) fund.push(`Plus ${Math.round(b.right)} Karte ${Math.round(a.right)}`);
        }
        const filter = document.querySelector("[data-filter-auf]");
        const reihe = document.querySelector(".chip-reihe")?.getBoundingClientRect();
        const filterBox = filter && !filter.hidden ? filter.getBoundingClientRect() : null;
        if (filterBox && reihe && filterBox.width > 0) {
          document.querySelectorAll(".chip-reihe .chip").forEach((chip) => {
            const roh = chip.getBoundingClientRect();
            const box = {
              left: Math.max(roh.left, reihe.left),
              right: Math.min(roh.right, reihe.right),
              top: Math.max(roh.top, reihe.top),
              bottom: Math.min(roh.bottom, reihe.bottom),
            };
            if (box.right <= box.left || box.bottom <= box.top) return;
            const unter = !(box.bottom <= filterBox.top + 1 || filterBox.bottom <= box.top + 1 || box.right <= filterBox.left + 1 || filterBox.right <= box.left + 1);
            if (unter) fund.push(`Chip unter Filter: ${chip.textContent}`);
          });
        }
        return fund;
      });
      text.forEach((eintrag) => fehler.push(`${breite} ${pfad} Katalog: ${eintrag}`));
    }

    async function panel(ansicht, pfad) {
      await ansicht.setViewportSize({ width: 390, height: 844 });
      const status = [];
      const zuhoerer = (res) => {
        if (res.status() === 404 && /\/images\//.test(res.url())) status.push(res.url());
      };
      ansicht.on("response", zuhoerer);
      await ansicht.goto(`${base}${pfad}`, { waitUntil: "networkidle" });
      await ansicht.waitForSelector(".pkarte h3 a");
      const menge = Math.min(20, await ansicht.locator(".pkarte h3 a").count());
      for (let index = 0; index < menge; index += 1) {
        const vorher = status.length;
        await ansicht.evaluate((nr) => document.querySelectorAll(".pkarte h3 a")[nr].click(), index);
        try {
          await ansicht.waitForFunction(() => {
            const img = document.querySelector(".produkt-panel.ist-offen .produkt-panel-galerie img");
            return !!(img && img.complete && img.naturalWidth > 0);
          }, null, { timeout: 8000 });
        } catch {
          const src = await ansicht.evaluate(() => document.querySelector(".produkt-panel-galerie img")?.currentSrc || document.querySelector(".produkt-panel-galerie img")?.src || "");
          fehler.push(`${pfad} Panel ${index} ohne Bild ${src}`);
        }
        if (status.length > vorher) fehler.push(`${pfad} Panel ${index} 404`);
      }
      ansicht.off("response", zuhoerer);
    }

    async function sucheUndAnfrage(ansicht, breite, hoehe) {
      await ansicht.setViewportSize({ width: breite, height: hoehe });
      await ansicht.goto(`${base}/suche/?q=Bauzaun`, { waitUntil: "networkidle" });
      await ansicht.waitForSelector(".suche-schalter button");
      const suche = await ansicht.evaluate(() => {
        const fund = [];
        document.querySelectorAll(".suche-schalter button").forEach((knopf) => {
          const box = knopf.getBoundingClientRect();
          const stil = getComputedStyle(knopf);
          if (box.height < 44 || box.width < 44) fund.push(`Suchknopf ${Math.round(box.width)}×${Math.round(box.height)}`);
          if (stil.backgroundColor === "rgb(239, 239, 239)" || stil.borderRadius === "0px") fund.push("Suchknopf ungestylt");
        });
        const liste = document.querySelector(".suche-karte");
        if (!liste) fund.push("Suchkarte fehlt");
        return fund;
      });
      suche.forEach((eintrag) => fehler.push(`${breite} Suche: ${eintrag}`));

      await ansicht.goto(`${base}/kaufen/`, { waitUntil: "domcontentloaded" });
      if (breite < 980) await ansicht.locator(".suche-auf").click();
      await ansicht.locator("#suche-eingabe").waitFor({ state: "visible" });
      await ansicht.locator("#suche-eingabe").fill("Bauzaun");
      await ansicht.waitForSelector("#suche-vorschlaege li", { timeout: 8000 });
      const vorschlag = await ansicht.evaluate(() => {
        const box = document.querySelector("#suche-vorschlaege")?.getBoundingClientRect();
        if (!box || box.width < 2) return "Vorschlagsliste fehlt";
        if (box.left < -1 || box.right > window.innerWidth + 1) return `Liste ${Math.round(box.left)}–${Math.round(box.right)}`;
        return "";
      });
      if (vorschlag) fehler.push(`${breite} Vorschläge: ${vorschlag}`);

      await ansicht.addInitScript(() => {
        localStorage.setItem("amk-wunsch", JSON.stringify([
          { id: "kauf:bauzaun-10075", name: "Bauzaun Profi", qty: 1, welt: "kauf", slug: "bauzaun-10075" },
          { id: "miete:bauzaun-10075", name: "Bauzaun Profi", qty: 2, welt: "miete", slug: "bauzaun-10075" },
        ]));
      });
      await ansicht.goto(`${base}/anfrage/`, { waitUntil: "networkidle" });
      await ansicht.waitForSelector("#telefon");
      const form = await ansicht.evaluate(() => {
        const fund = [];
        document.querySelectorAll('input[type="radio"], input[type="checkbox"]').forEach((feld) => {
          const box = feld.getBoundingClientRect();
          if (box.width > 32 || box.height > 32) fund.push(`${feld.name} ${Math.round(box.width)}×${Math.round(box.height)}`);
        });
        const tel = document.querySelector("#telefon")?.getBoundingClientRect();
        const mail = document.querySelector("#email")?.getBoundingClientRect();
        if (!tel || !mail) fund.push("Felder fehlen");
        else {
          if (Math.abs(tel.top - mail.top) > 1) fund.push(`Telefon/E-Mail Y ${Math.round(tel.top)}/${Math.round(mail.top)}`);
          if (Math.abs(tel.height - mail.height) > 1) fund.push(`Telefon/E-Mail Höhe ${Math.round(tel.height)}/${Math.round(mail.height)}`);
        }
        return fund;
      });
      form.forEach((eintrag) => fehler.push(`${breite} Anfrage: ${eintrag}`));
    }

    const ansicht = await seite({ width: 390, height: 844 });
    for (const [breite, hoehe] of [[360, 740], [390, 844], [1440, 900]]) {
      await hero(ansicht, breite, hoehe);
      if (breite < 800) await stepperUndChips(ansicht, breite, hoehe);
      await sucheUndAnfrage(ansicht, breite, hoehe);
    }
    await stepperUndChips(ansicht, 1440, 900);
    await stepperUndChips(ansicht, 1440, 900, "/kaufen/");
    await kopf(ansicht, 1024);
    await kopf(ansicht, 1280);
    await kopf(ansicht, 1440);
    await kopf(ansicht, 1920);
    await panel(ansicht, "/mieten/");
    await panel(ansicht, "/kaufen/");
    assert.deepEqual(fehler, []);
  } finally {
    await browser.close();
    server.kill();
  }
});
