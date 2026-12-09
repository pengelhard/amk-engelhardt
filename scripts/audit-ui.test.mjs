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

test("Audit Mobil: Kontrast, Sticky, Kataloghöhe, Aktionsleiste", { skip, timeout: 300000 }, async () => {
  const { chromium } = createRequire(playwrightPkg)("playwright-core");
  const port = 8917;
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
    const brot = await produkt.locator(".crumbs span[aria-hidden='true']").evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().width)));
    const brotText = await produkt.locator(".crumbs").innerText();
    assert.ok(brot.length >= 2 && brot.every((breite) => breite >= 8), "Trenner " + brot.join(",") + " " + brotText);
    assert.match(brotText, /Bauzäune/);
    assert.match(brotText, /Bauzäune\s+›\s+Bauzaun/);
    await produkt.close();

    const anfrageLeer = await seite("/anfrage/");
    await anfrageLeer.waitForSelector("#anfrage-leer:not([hidden])");
    for (const name of ["Kaufen", "Individuelle Beratung anfragen"]) {
      const knopf = anfrageLeer.locator("#anfrage-leer a.btn-line", { hasText: name });
      const probe = await knopf.evaluate((el) => {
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
        return { farbe: stil.color, hintergrund, rand: stil.borderTopColor, randBreite: parseFloat(stil.borderTopWidth) };
      });
      const vorn = linie(probe.farbe);
      const hinten = linie(probe.hintergrund);
      const hell = Math.max(vorn, hinten);
      const dunkel = Math.min(vorn, hinten);
      const ratio = (hell + 0.05) / (dunkel + 0.05);
      assert.ok(ratio >= 4.5, name + " " + ratio.toFixed(2) + " " + JSON.stringify(probe));
      assert.ok(probe.randBreite >= 1, name + " Rand");
      const randHell = Math.max(linie(probe.rand), hinten);
      const randDunkel = Math.min(linie(probe.rand), hinten);
      assert.ok((randHell + 0.05) / (randDunkel + 0.05) >= 3, name + " Randkontrast");
    }
    await anfrageLeer.close();

    const filterSeite = await seite("/kaufen/?gruppe=zaun");
    await filterSeite.locator("[data-filter-auf]").click();
    await filterSeite.locator(".filter-fuss .btn-line").waitFor({ state: "visible" });
    const reset = await filterSeite.locator(".filter-fuss .btn-line").evaluate((el) => {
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
      return { farbe: stil.color, hintergrund, rand: stil.borderTopWidth };
    });
    const resetRatio = (Math.max(linie(reset.farbe), linie(reset.hintergrund)) + 0.05) / (Math.min(linie(reset.farbe), linie(reset.hintergrund)) + 0.05);
    assert.ok(resetRatio >= 4.5, "Zurücksetzen " + resetRatio.toFixed(2) + " " + JSON.stringify(reset));
    assert.ok(parseFloat(reset.rand) >= 1, "Zurücksetzen Rand");
    const ergebnis = await filterSeite.locator(".filter-fuss .btn").first().evaluate((el) => {
      const box = el.getBoundingClientRect();
      return { h: box.height, w: box.width, zeilen: el.scrollHeight <= el.clientHeight + 1, text: el.textContent.trim() };
    });
    assert.ok(ergebnis.h <= 56, "Ergebnis-Höhe " + JSON.stringify(ergebnis));
    assert.ok(ergebnis.h >= 44, "Ergebnis-Höhe klein " + JSON.stringify(ergebnis));
    assert.equal(ergebnis.zeilen, true, JSON.stringify(ergebnis));
    await filterSeite.close();

    for (const pfad of ["/", "/aktuelles/"]) {
      const liste = await seite(pfad);
      await liste.waitForTimeout(400);
      const filter = await liste.evaluate(() => ({
        knopf: document.querySelectorAll(".katalog-filter, [data-filter-auf]").length,
        text: document.body.innerText.includes("0 Ergebnisse anzeigen")
      }));
      assert.equal(filter.knopf, 0, pfad + " Filter");
      assert.equal(filter.text, false, pfad + " 0 Ergebnisse");
      await liste.close();
    }

    const anhaenger = await seite("/mieten/?gruppe=anhaenger");
    await anhaenger.waitForSelector("#miete-anhaenger .kontakt-block a");
    const cta = await anhaenger.locator("#miete-anhaenger .kontakt-block").innerText();
    assert.match(cta, /Anfrage senden/);
    assert.match(cta, /WhatsApp/);
    assert.match(cta, /Anrufen/);
    const ctaBox = await anhaenger.locator("#miete-anhaenger .kontakt-block a").first().boundingBox();
    assert.ok(ctaBox && ctaBox.height >= 44 && ctaBox.width > 40, JSON.stringify(ctaBox));
    assert.equal(await anhaenger.locator("#miete-anhaenger [data-menge]").count(), 0);
    await anhaenger.close();

    const verkehrCrumb = await seite("/kaufen/?gruppe=verkehr");
    await verkehrCrumb.waitForFunction(() => /Verkehrsabsicherung/.test(document.querySelector(".crumbs").innerText));
    const verkehrText = (await verkehrCrumb.locator(".crumbs").innerText()).replace(/\s+/g, " ");
    assert.match(verkehrText, /Kaufen\s+›\s+Verkehrsabsicherung/);
    const verkehrSep = await verkehrCrumb.locator(".crumbs span[aria-hidden='true']").evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().width)));
    assert.ok(verkehrSep.length >= 1 && verkehrSep.every((breite) => breite >= 8), verkehrSep.join(","));
    await verkehrCrumb.close();

    const sucheSeite = await seite("/suche/?q=bauzaun");
    await sucheSeite.waitForSelector(".suche-karte");
    const klar = await sucheSeite.evaluate(() => {
      const feld = document.getElementById("suche-eingabe");
      const eigen = [...document.querySelectorAll(".suche-zu")].filter((el) => {
        const box = el.getBoundingClientRect();
        const stil = getComputedStyle(el);
        return box.width > 8 && stil.display !== "none" && stil.visibility !== "hidden";
      });
      return { typ: feld.type, eigen: eigen.length, offen: !feld.closest("form").hidden };
    });
    assert.equal(klar.offen, true, JSON.stringify(klar));
    assert.equal(klar.typ, "text");
    assert.equal(klar.eigen, 1, JSON.stringify(klar));
    await sucheSeite.locator("[data-suche-modus='alle']").click();
    await sucheSeite.waitForSelector(".suche-karte .ist-miete");
    const sucheKarte = sucheSeite.locator(".suche-karte", { hasText: "10075" }).first();
    const aktion = await sucheKarte.locator(".suche-karte-aktion a").evaluateAll((els) => els.map((el) => ({
      text: el.textContent.trim(),
      bg: getComputedStyle(el).backgroundColor
    })));
    assert.deepEqual(aktion.map((eintrag) => eintrag.text), ["Mieten", "Kaufen"]);
    assert.equal(aktion[0].bg, "rgb(245, 180, 0)");
    assert.equal(aktion[1].bg, "rgb(46, 50, 54)");
    const meta = await sucheKarte.locator(".suche-karte-meta").innerText();
    assert.match(meta, /10075/);
    assert.match(meta, /Bauzaun/);
    await sucheSeite.close();
  } finally {
    await browser.close();
    server.kill();
  }
});
