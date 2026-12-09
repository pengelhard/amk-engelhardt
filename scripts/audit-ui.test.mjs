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

function linie(farbe) {
  const werte = String(farbe).match(/[\d.]+/g);
  if (!werte || werte.length < 3) return null;
  const kanal = werte.slice(0, 3).map(Number).map((wert) => {
    const c = wert / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * kanal[0] + 0.7152 * kanal[1] + 0.0722 * kanal[2];
}

test("Audit Mobil: Kontrast, Sticky, Kataloghöhe, Aktionsleiste", { skip, timeout: 180000 }, async () => {
  const { chromium } = createRequire(playwrightPkg)("playwright-core");
  const port = 8917;
  const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: root, stdio: "ignore" });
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

    async function seite(pfad) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
      const client = await page.context().newCDPSession(page);
      await client.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
      await client.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
      await page.goto(base + pfad, { waitUntil: "networkidle" });
      return page;
    }

    async function kontrast(page, selector) {
      return page.evaluate((sel) => {
        const el = document.querySelector(sel);
        if (!el) return { fehlt: true };
        const stil = getComputedStyle(el);
        let knoten = el;
        let hintergrund = "rgba(0, 0, 0, 0)";
        while (knoten) {
          const farbe = getComputedStyle(knoten).backgroundColor;
          if (farbe && farbe !== "rgba(0, 0, 0, 0)" && farbe !== "transparent") {
            hintergrund = farbe;
            break;
          }
          knoten = knoten.parentElement;
        }
        const rect = el.getBoundingClientRect();
        return {
          text: (el.innerText || "").replace(/\s+/g, " ").trim().slice(0, 80),
          farbe: stil.color,
          hintergrund,
          sichtbar: rect.width > 0 && rect.height > 0 && stil.visibility !== "hidden" && stil.display !== "none"
        };
      }, selector);
    }

    function verhaeltnis(probe) {
      const vorn = linie(probe.farbe);
      const hinten = linie(probe.hintergrund);
      if (vorn == null || hinten == null) return 0;
      const hell = Math.max(vorn, hinten);
      const dunkel = Math.min(vorn, hinten);
      return (hell + 0.05) / (dunkel + 0.05);
    }

    const mieten = await seite("/mieten/");
    const summary = await kontrast(mieten, ".hero .more-fold summary");
    assert.equal(summary.sichtbar, true, JSON.stringify(summary));
    assert.ok(verhaeltnis(summary) >= 4.5, "Mieten-Hinweis " + verhaeltnis(summary).toFixed(2) + " " + JSON.stringify(summary));
    await mieten.locator(".hero .more-fold summary").click();
    const hinweis = await kontrast(mieten, ".hero .more-fold p");
    assert.ok(verhaeltnis(hinweis) >= 4.5, "Mieten-Text " + JSON.stringify(hinweis));
    const groesse = await mieten.locator(".hero .more-fold p").evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    assert.ok(groesse <= 18, "Hinweis-Schrift " + groesse);
    await mieten.close();

    const anfrage = await seite("/anfrage/");
    await anfrage.waitForSelector("#anfrage-leer:not([hidden])");
    const titel = await kontrast(anfrage, ".hero h1");
    assert.equal(titel.sichtbar, true);
    assert.ok(verhaeltnis(titel) >= 4.5, "Anfrage-H1 " + JSON.stringify(titel));
    const wa = await kontrast(anfrage, ".hero .btn-line");
    assert.ok(verhaeltnis(wa) >= 4.5, "WhatsApp " + JSON.stringify(wa));
    const waBox = await anfrage.locator(".hero .btn-line").boundingBox();
    assert.ok(waBox.height >= 48, "WhatsApp-Höhe " + waBox.height);
    await anfrage.close();

    const kaufen = await seite("/kaufen/?gruppe=zaun");
    const steuer = await kaufen.evaluate(() => {
      const bild = [...document.querySelectorAll("#kauf-gruppen img")].filter((img) => img.getBoundingClientRect().height > 0);
      const wahl = document.querySelector(".kauf-leiste-wahl");
      const drop = wahl ? getComputedStyle(wahl).display !== "none" && wahl.getBoundingClientRect().height > 0 : false;
      const sticky = [document.querySelector(".top"), document.getElementById("kauf-gruppen"), document.getElementById("kauf-leiste")]
        .filter((el) => el && (getComputedStyle(el).position === "sticky" || getComputedStyle(el).position === "fixed"))
        .reduce((sum, el) => sum + el.getBoundingClientRect().height, 0);
      const crumb = document.querySelector(".crumbs");
      return {
        bilder: bild.length,
        drop,
        anteil: sticky / window.innerHeight,
        crumb: crumb ? crumb.innerText.replace(/\s+/g, " ").trim() : ""
      };
    });
    assert.equal(steuer.bilder, 0, "Thumbnail-Leiste sichtbar");
    assert.equal(steuer.drop, false, "Dropdown sichtbar");
    assert.ok(steuer.anteil <= 0.25, "Sticky-Budget " + steuer.anteil);
    assert.match(steuer.crumb, /^Start\s+›\s+Kaufen/);
    assert.doesNotMatch(steuer.crumb, /›\S/);
    await kaufen.close();

    const verkehr = await seite("/kaufen/?gruppe=verkehr");
    const hoehe = await verkehr.evaluate(() => document.documentElement.scrollHeight);
    assert.ok(hoehe < 15000, "Verkehr-Höhe " + hoehe);
    const stand = await verkehr.locator(".katalog-stand").first().innerText();
    assert.match(stand, /\d+ von \d+/);
    await verkehr.close();

    const produkt = await seite("/produkt/bauzaun-10075/");
    await produkt.waitForSelector(".beispiel-leiste .btn");
    const leiste = await produkt.evaluate(() => {
      const bar = document.querySelector(".beispiel-leiste");
      const knopf = bar.querySelector(".btn");
      const tab = document.querySelector(".tabbar");
      const br = bar.getBoundingClientRect();
      const kr = knopf.getBoundingClientRect();
      return {
        text: knopf.textContent.replace(/\s+/g, " ").trim(),
        tab: tab ? getComputedStyle(tab).display : "none",
        unten: Math.round(br.bottom),
        knopfUnten: Math.round(kr.bottom),
        knopfLinks: Math.round(kr.left),
        knopfRechts: Math.round(kr.right),
        hoehe: Math.round(br.height),
        zeile: knopf.scrollHeight <= knopf.clientHeight + 2
      };
    });
    assert.equal(leiste.text, "Zur Anfrage hinzufügen");
    assert.equal(leiste.tab, "none");
    assert.ok(leiste.knopfUnten <= 844 + 1, "Button unten " + leiste.knopfUnten);
    assert.ok(leiste.knopfLinks >= 0 && leiste.knopfRechts <= 391, JSON.stringify(leiste));
    assert.ok(leiste.hoehe >= 48 && leiste.hoehe <= 96, "Leistenhöhe " + leiste.hoehe);
    assert.equal(leiste.zeile, true, "Button umbricht");
    await produkt.close();
  } finally {
    await browser.close();
    server.kill();
  }
});
