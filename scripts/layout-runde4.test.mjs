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
    await klein.page.locator("[data-unter-wahl]").selectOption(ziel);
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
    assert.equal(await panel.locator("[data-wa], [data-tel], [data-panel-voll]").count(), 0);
    assert.equal(await panel.locator("[data-panel-modus], .segment").count(), 0);
    assert.equal((await panel.locator("[data-kontext]").innerText()).trim(), "Kaufen");
    assert.equal(await panel.locator("[data-kontext]").evaluate((el) => getComputedStyle(el).textDecorationLine), "none");
    const sperre = await klein.page.evaluate(() => ({
      html: getComputedStyle(document.documentElement).overflowY,
      body: getComputedStyle(document.body).overflowY,
      over: getComputedStyle(document.querySelector(".produkt-panel-scroll")).overscrollBehavior,
      scrollbar: getComputedStyle(document.querySelector(".produkt-panel-galerie")).scrollbarWidth,
    }));
    assert.equal(sperre.html, "hidden");
    assert.equal(sperre.body, "hidden");
    assert.match(sperre.over, /contain/);
    assert.equal(sperre.scrollbar, "none");
    assert.equal(await panel.locator(".galerie-pfeil").count(), 2);
    assert.equal(await panel.locator("[data-fuss-art] option", { hasText: "Keine Füße" }).count(), 0);
    assert.equal(await panel.locator("[data-schelle-art] option", { hasText: "Keine Schellen" }).count(), 0);
    assert.match(await panel.locator("[data-panel-text]").innerText(), /10075|feuerverzinkt|Gitterfeld|Mobilität/i);
    const scroll = await klein.page.locator(".produkt-panel-scroll").evaluate((el) => getComputedStyle(el).overflowY);
    assert.match(scroll, /auto|scroll/);
    const feld = klein.page.locator('.produkt-panel [data-art="einzelfeld"]');
    await feld.fill("10");
    await feld.dispatchEvent("change");
    await klein.page.waitForFunction(() => /= 35,0 m Gesamtlänge \(10 × 3,5 m\)/.test(document.querySelector("[data-meter]")?.textContent || ""));
    assert.equal(await panel.locator('[data-art="set"]').count(), 0);
    assert.equal((await panel.locator("[data-plus30]").innerText()).trim(), "+30 (1 Ständer)");
    await feld.fill("1");
    await feld.dispatchEvent("change");
    await panel.locator("[data-plus30]").click();
    await klein.page.waitForFunction(() => /= 108,5 m Gesamtlänge · 1 × Ständer inklusive \+ 1 Feld/.test(document.querySelector("[data-meter]")?.textContent || ""));
    assert.doesNotMatch(await panel.locator(".produkt-panel-fuss").innerText(), /0 × Ständer/);
    assert.equal(await panel.locator("[data-auswahl]").isHidden(), true);
    assert.equal(await panel.locator("[data-fuss-mit]").isChecked(), false);
    assert.equal(await panel.locator("[data-schelle-mit]").isChecked(), false);
    assert.equal(await panel.locator("[data-sicht-mit]").isChecked(), false);
    assert.equal(await panel.locator("[data-paket-menge]").inputValue(), "31");
    assert.equal(await panel.locator('[data-zubehoer="fuss"]').inputValue(), "32");
    assert.equal(await panel.locator('[data-zubehoer="schelle"]').inputValue(), "31");
    assert.equal(await klein.page.evaluate(() => {
      const blatt = document.querySelector(".produkt-panel-blatt");
      return document.documentElement.scrollWidth <= window.innerWidth + 1
        && blatt.scrollWidth <= blatt.clientWidth + 1;
    }), true);
    await klein.page.goto(`${base}/mieten/bauzaun/`, { waitUntil: "networkidle" });
    assert.equal(await klein.page.locator(".pkarte h3", { hasText: "Komplett-Set" }).count(), 0);
    assert.equal(await klein.page.locator(".katalog-highlight").count(), 0);
    await klein.page.goto(`${base}/kaufen/bauzaun/`, { waitUntil: "networkidle" });
    assert.equal(await klein.page.locator(".katalog-highlight").count(), 0);
    assert.equal(await klein.page.locator(".pkarte h3", { hasText: "Komplett-Set" }).count(), 0);
    assert.equal(await klein.page.locator("[data-kategorien-auf]").count(), 0);
    assert.equal(await klein.page.locator(".unter-spruenge").evaluate((el) => getComputedStyle(el).display), "none");
    assert.equal(await klein.page.locator(".unter-wahl").evaluate((el) => getComputedStyle(el).display), "block");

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

test("Layout Runde 4: Hero, Kopf, Suche und Formular", { skip, timeout: 240000 }, async () => {
  const { chromium } = createRequire(playwrightPkg)("playwright-core");
  const port = 8926;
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
      const page = await browser.newPage({ viewport });
      page.on("pageerror", (error) => fehler.push(String(error)));
      return page;
    }

    function rgb(wert) {
      const treffer = String(wert || "").match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      return treffer ? treffer.slice(1, 4).map(Number) : null;
    }

    function nahe(ist, soll) {
      return !!ist && ist.every((kanal, index) => Math.abs(kanal - soll[index]) <= 8);
    }

    async function hero(ansicht, breite, hoehe) {
      await ansicht.setViewportSize({ width: breite, height: hoehe });
      await ansicht.goto(`${base}/`, { waitUntil: "networkidle" });
      await ansicht.waitForSelector(".start-neu .tile", { timeout: 8000 });
      const bericht = await ansicht.evaluate((schmal) => {
        const fund = [];
        const h1 = document.querySelector(".hero--start h1");
        const bild = document.querySelector(".hero--start .hero-media img");
        const buehne = document.querySelector(".hero--start .hero-buehne");
        const schatten = document.querySelector(".hero--start .hero-schatten");
        const knopfEls = [...document.querySelectorAll(".hero--start .welt-schalter a")];
        const h1Box = h1?.getBoundingClientRect();
        const bildBox = bild?.getBoundingClientRect();
        const buehneBox = buehne?.getBoundingClientRect();
        if (!h1Box || !bildBox || !buehneBox || !schatten) fund.push("Hero fehlt");
        else {
          if (h1Box.top < -1 || h1Box.bottom > window.innerHeight + 1) fund.push("H1 nicht vollständig sichtbar");
          const imBild = !(h1Box.bottom <= bildBox.top + 1 || bildBox.bottom <= h1Box.top + 1 || h1Box.right <= bildBox.left + 1 || bildBox.right <= h1Box.left + 1);
          if (!imBild) fund.push("H1 steht nicht im Foto");
          const farbe = getComputedStyle(h1).color;
          if (farbe !== "rgb(255, 255, 255)") fund.push(`H1-Farbe ${farbe}`);
          const anteil = buehneBox.height / window.innerHeight;
          if (schmal) {
            if (anteil < 0.58 || anteil > 0.66) fund.push(`Hero-Höhe ${anteil.toFixed(2)}`);
          } else if (buehneBox.height < 520 || buehneBox.height > 600) {
            fund.push(`Hero-Höhe ${Math.round(buehneBox.height)}`);
          }
        }
        if (knopfEls.length < 2) fund.push("Weltschalter fehlt");
        else {
          const knoepfe = knopfEls.map((el) => el.getBoundingClientRect());
          if (Math.abs(knoepfe[0].y - knoepfe[1].y) > 1 || Math.abs(knoepfe[0].height - knoepfe[1].height) > 1) {
            fund.push("Mieten/Kaufen nicht auf einer Höhe");
          }
          if (knoepfe[1].bottom > window.innerHeight + 1) fund.push("Knöpfe unter dem ersten Bildschirm");
          knopfEls.forEach((el) => {
            const stil = getComputedStyle(el);
            fund.push(`farbe:${el.getAttribute("data-modus")}:${stil.backgroundColor}:${stil.color}`);
          });
        }
        const kacheln = [...document.querySelectorAll(".start-kat .kat-kachel")];
        if (kacheln.length < 3) fund.push("Foto-Kacheln fehlen");
        kacheln.forEach((el, index) => {
          const box = el.getBoundingClientRect();
          const name = el.querySelector(".kat-name");
          const unter = el.querySelector(".kat-unter");
          if (!name || !unter || !unter.textContent.trim()) fund.push("Kachel ohne Untertitel");
          if (name && (name.scrollWidth > name.clientWidth + 1 || name.scrollHeight > name.clientHeight + 1)) {
            fund.push(`Kachel abgeschnitten: ${name.textContent}`);
          }
          if (name) {
            const text = name.getBoundingClientRect();
            if (text.bottom > box.bottom + 1 || text.right > box.right + 1 || text.left < box.left - 1) {
              fund.push(`Kacheltext außerhalb: ${name.textContent}`);
            }
          }
          if (schmal) {
            if (box.width < window.innerWidth * 0.7) fund.push("Kachel zu schmal");
            if (index > 0 && box.top < kacheln[index - 1].getBoundingClientRect().bottom - 1) fund.push("Kacheln stehen nebeneinander");
          }
        });
        if (!schmal && kacheln.length >= 3) {
          const tops = kacheln.map((el) => el.getBoundingClientRect().top);
          if (Math.max(...tops) - Math.min(...tops) > 2) fund.push("Desktop-Kacheln nicht nebeneinander");
        }
        const scroller = document.querySelector(".start-neu .tiles");
        const karte = document.querySelector(".start-neu .tile");
        if (!scroller || !karte) fund.push("Karussell fehlt");
        else if (schmal) {
          const ratio = karte.getBoundingClientRect().width / scroller.getBoundingClientRect().width;
          if (ratio < 0.76 || ratio > 0.84) fund.push(`Peek ${ratio.toFixed(2)}`);
          const snap = getComputedStyle(scroller).scrollSnapType;
          if (!snap.includes("mandatory")) fund.push(`Snap ${snap}`);
          if (scroller.scrollWidth <= scroller.clientWidth + 8) fund.push("Karussell ohne Peek");
        } else {
          const sichtbar = Math.round(scroller.clientWidth / karte.getBoundingClientRect().width);
          if (sichtbar < 3) fund.push(`Desktop-Karten ${sichtbar}`);
        }
        const vertrauen = document.querySelector(".vertrauen");
        if (!vertrauen || vertrauen.getBoundingClientRect().width < 20) fund.push("Vertrauensblock fehlt");
        else if (!/Seit 2011/.test(vertrauen.textContent) || !/Alle Leistungen ansehen/.test(vertrauen.textContent)) {
          fund.push("Vertrauensblock unvollständig");
        }
        if (document.querySelector(".start-schritte")) fund.push("Schritte-Textwand noch da");
        if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) fund.push("Overflow");
        return fund;
      }, breite < 768);
      bericht.forEach((text) => {
        if (!text.startsWith("farbe:")) {
          fehler.push(`${breite} Start: ${text}`);
          return;
        }
        const [, modus, hintergrund, schrift] = text.split(":");
        if (modus === "miete" && (!nahe(rgb(hintergrund), [245, 180, 0]) || !nahe(rgb(schrift), [26, 26, 24]))) {
          fehler.push(`${breite} Start: Mieten-Knopf ${hintergrund} ${schrift}`);
        }
        if (modus === "kauf" && (!nahe(rgb(hintergrund), [46, 50, 54]) || !nahe(rgb(schrift), [255, 255, 255]))) {
          fehler.push(`${breite} Start: Kaufen-Knopf ${hintergrund} ${schrift}`);
        }
      });
      const neuKauf = ansicht.locator("#neuheiten a.tile-modus--kauf").first();
      await neuKauf.waitFor({ state: "visible" });
      const neuStil = await neuKauf.evaluate((el) => {
        const normal = getComputedStyle(el);
        el.focus();
        const fokus = getComputedStyle(el).color;
        return { hintergrund: normal.backgroundColor, schrift: normal.color, fokus };
      });
      await neuKauf.hover();
      const hoverSchrift = await neuKauf.evaluate((el) => getComputedStyle(el).color);
      for (const schrift of [neuStil.schrift, neuStil.fokus, hoverSchrift]) {
        if (!nahe(rgb(schrift), [255, 255, 255]) || kontrast(schrift, neuStil.hintergrund) < 7) {
          fehler.push(`${breite} Neuheiten: Kaufen-Schrift ${schrift} auf ${neuStil.hintergrund}`);
        }
      }
      if (breite === 390) {
        await ansicht.locator(".start-neu .tile a").first().click();
        try {
          await ansicht.waitForSelector(".produkt-panel.ist-offen", { timeout: 8000 });
        } catch {
          fehler.push("390 Start: Produktkarte öffnet kein Panel");
        }
        await ansicht.keyboard.press("Escape");
      }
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

    async function werkzeug(ansicht, breite, hoehe, pfad = "/mieten/bauzaun/") {
      await ansicht.setViewportSize({ width: breite, height: hoehe });
      await ansicht.goto(`${base}${pfad}`, { waitUntil: "networkidle" });
      await ansicht.waitForSelector(".pkarte-link");
      const text = await ansicht.evaluate(() => {
        const fund = [];
        if (document.querySelector(".pkarte .stepper, .pkarte [data-legen]")) fund.push("Stepper auf der Karte");
        const filter = document.querySelector("[data-filter-auf]");
        const filterBox = filter && !filter.hidden ? filter.getBoundingClientRect() : null;
        if (filterBox && filterBox.width > 0) {
          document.querySelectorAll(".unter-wahl select, .unter-spruenge button").forEach((el) => {
            const stil = getComputedStyle(el);
            if (stil.display === "none") return;
            const box = el.getBoundingClientRect();
            if (box.width < 2 || box.height < 2) return;
            const unter = !(box.bottom <= filterBox.top + 1 || filterBox.bottom <= box.top + 1 || box.right <= filterBox.left + 1 || filterBox.right <= box.left + 1);
            if (unter) fund.push(`Sprung unter Filter: ${el.textContent || el.className}`);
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
      await ansicht.waitForSelector(".pkarte-link");
      const menge = Math.min(20, await ansicht.locator(".pkarte-link").count());
      for (let index = 0; index < menge; index += 1) {
        const vorher = status.length;
        await ansicht.evaluate((nr) => document.querySelectorAll(".pkarte-link")[nr].click(), index);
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
      await ansicht.waitForSelector(".korb-zeile");
      await ansicht.waitForSelector(".korb-meter", { timeout: 8000 });
      const form = await ansicht.evaluate(() => {
        const fund = [];
        const haupt = document.querySelector("main")?.innerText || "";
        const offen = (sel) => {
          const el = document.querySelector(sel);
          return !!(el && !el.closest("[hidden]") && el.getClientRects().length);
        };
        if (/Per WhatsApp schreiben/.test(haupt)) fund.push("WhatsApp-Knopf oben");
        if (/Text kopieren/.test(haupt)) fund.push("Text kopieren noch da");
        if (/Ihre Anfrage/.test(haupt)) fund.push("doppelte Überschrift");
        if (!/Anfragekorb \(2 Artikel\)/.test(haupt)) fund.push("Kopf ohne Artikelzahl");
        if (!/1\. Artikel/.test(haupt) || !/2\. Angaben/.test(haupt)) fund.push("Schritte fehlen");
        if (offen("#telefon") || offen("#name") || offen("#von") || offen("#email")) fund.push("Felder in Schritt 1");
        if (!offen("#anfrage-weiter")) fund.push("Weiter-Knopf fehlt");
        if (!offen("#anfrage-weitere")) fund.push("Weitere Artikel fehlt");
        const weitere = document.querySelector("#anfrage-weitere");
        if (!weitere || weitere.getAttribute("href") !== "../mieten/") fund.push(`Weitere Artikel ${weitere ? weitere.getAttribute("href") : "fehlt"}`);
        document.querySelectorAll(".korb-zeile").forEach((zeile) => {
          const box = zeile.getBoundingClientRect();
          if (box.height > 150) fund.push(`Position ${Math.round(box.height)} px`);
          const weg = zeile.querySelector(".korb-weg");
          const wegBox = weg?.getBoundingClientRect();
          if (!wegBox || wegBox.width < 44 || wegBox.height < 44) fund.push("Entfernen zu klein");
          const badge = zeile.querySelector(".badge");
          if (!badge) fund.push("Badge fehlt");
          else fund.push(`badge:${getComputedStyle(badge).backgroundColor}:${getComputedStyle(badge).color}:${badge.textContent}`);
        });
        if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) fund.push("Overflow");
        return fund;
      });
      await ansicht.locator("#anfrage-weiter").click();
      await ansicht.waitForSelector("#telefon", { state: "visible" });
      const angaben = await ansicht.evaluate((schmal) => {
        const fund = [];
        const haupt = document.querySelector("main")?.innerText || "";
        if (!/Anfrage senden/.test(haupt) || !/Per WhatsApp senden/.test(haupt)) fund.push("Senden-Knöpfe fehlen");
        if (!/Mietzeitraum/.test(haupt) || !/1× Mieten · 1× Kaufen/.test(haupt)) fund.push("Zusammenfassung fehlt");
        document.querySelectorAll('input[type="radio"], input[type="checkbox"]').forEach((feld) => {
          const box = feld.getBoundingClientRect();
          if (box.width > 32 || box.height > 32) fund.push(`${feld.name} ${Math.round(box.width)}×${Math.round(box.height)}`);
        });
        const felder = ["#name", "#telefon", "#email"].map((sel) => document.querySelector(sel));
        if (felder.some((feld) => !feld)) fund.push("Felder fehlen");
        else {
          const formBox = document.querySelector("#anfrage-form")?.getBoundingClientRect();
          felder.forEach((feld, index) => {
            const box = feld.getBoundingClientRect();
            if (schmal && formBox && box.width < formBox.width * 0.9) fund.push(`${feld.id} schmal ${Math.round(box.width)}`);
            if (index > 0 && box.top < felder[index - 1].getBoundingClientRect().bottom - 1) fund.push(`${feld.id} nicht untereinander`);
            if (Math.abs(box.left - felder[0].getBoundingClientRect().left) > 1) fund.push(`${feld.id} verrutscht`);
          });
        }
        const nachricht = document.querySelector("#nachricht");
        const nachrichtLabel = document.querySelector('label[for="nachricht"]');
        if (!nachricht || !nachricht.getClientRects().length) fund.push("Nachricht versteckt");
        else if (nachricht.getAttribute("rows") !== "3") fund.push("Nachricht nicht 3 Zeilen");
        if (!/Nachricht \(optional\)/.test(nachrichtLabel?.textContent || "")) fund.push("Nachricht-Label");
        const firma = document.querySelector("#firma");
        if (firma && firma.getClientRects().length) fund.push("Firma steht offen");
        const summary = document.querySelector("#anfrage-mehr summary");
        if (!summary || summary.textContent.trim() !== "+ Firma hinzufügen") fund.push("Firma-Toggle");
        if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) fund.push("Overflow");
        return fund;
      }, breite < 768);
      angaben.forEach((eintrag) => fehler.push(`${breite} Angaben: ${eintrag}`));
      form.forEach((eintrag) => {
        if (!eintrag.startsWith("badge:")) {
          fehler.push(`${breite} Anfrage: ${eintrag}`);
          return;
        }
        const [, hintergrund, schrift, name] = eintrag.split(":");
        const miete = /Mieten/.test(name || "");
        const hinter = miete ? [245, 180, 0] : [46, 50, 54];
        const vorder = miete ? [26, 26, 24] : [255, 255, 255];
        if (!nahe(rgb(hintergrund), hinter) || !nahe(rgb(schrift), vorder)) {
          fehler.push(`${breite} Anfrage: Badge ${name} ${hintergrund} ${schrift}`);
        }
      });
    }

    async function katalogBildUndLeiste(ansicht, breite, hoehe) {
      await ansicht.setViewportSize({ width: breite, height: hoehe });
      await ansicht.goto(`${base}/kaufen/verkehr/baken/`, { waitUntil: "networkidle" });
      await ansicht.waitForSelector(".pkarte");
      const karten = await ansicht.evaluate(() => {
        const fund = [];
        const karten = [...document.querySelectorAll(".pkarte")];
        if (!karten.length) fund.push("Karten fehlen");
        let bake = false;
        karten.forEach((karte) => {
          const box = karte.getBoundingClientRect();
          if (box.height > 460) fund.push(`Karte ${Math.round(box.height)} px: ${karte.querySelector("h3")?.textContent || ""}`);
          const bild = karte.querySelector(".pkarte-bild");
          const img = bild?.querySelector("img");
          if (bild) {
            const bildBox = bild.getBoundingClientRect();
            if (bildBox.height > 221) fund.push(`Bild ${Math.round(bildBox.height)} px`);
            if (img && getComputedStyle(img).objectFit !== "contain") fund.push("Bild nicht contain");
          }
          if (/bake|Bake|Leitbake/i.test(karte.textContent || "")) bake = true;
        });
        if (!bake) fund.push("Warnbake fehlt");
        if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) fund.push("Overflow");
        return fund;
      });
      karten.forEach((text) => fehler.push(`${breite} Baken: ${text}`));

      await ansicht.goto(`${base}/mieten/bauzaun/`, { waitUntil: "networkidle" });
      await ansicht.waitForSelector(".kat-leiste .kat-kachel");
      await ansicht.evaluate(() => window.scrollTo(0, 900));
      await ansicht.waitForFunction(() => document.querySelector("[data-kat-leiste]")?.getAttribute("data-kompakt") === "true");
      await ansicht.waitForFunction(() => {
        const bild = document.querySelector(".kat-leiste .kat-bild");
        return !!bild && bild.getBoundingClientRect().height < 2;
      });
      const leiste = await ansicht.evaluate(() => {
        const fund = [];
        const kacheln = [...document.querySelectorAll(".kat-leiste .kat-kachel")];
        if (kacheln.length !== 3) fund.push(`Kacheln ${kacheln.length}`);
        const tops = kacheln.map((el) => Math.round(el.getBoundingClientRect().top));
        if (Math.max(...tops) - Math.min(...tops) > 2) fund.push("nicht eine Zeile");
        const breiten = kacheln.map((el) => el.getBoundingClientRect().width);
        if (Math.max(...breiten) - Math.min(...breiten) > 2) fund.push("Spalten ungleich");
        const texte = kacheln.map((el) => el.querySelector(".kat-lang")?.innerText || "");
        if (!texte.some((text) => text.includes("Bauzaun")) || !texte.some((text) => text.includes("Verkehrs")) || !texte.some((text) => text.includes("Anhänger"))) {
          fund.push(`Beschriftung ${texte.join(" | ")}`);
        }
        kacheln.forEach((el) => {
          const kurz = el.querySelector(".kat-kurz");
          if (kurz && getComputedStyle(kurz).display !== "none") fund.push("Kurz-Pille sichtbar");
          const radius = getComputedStyle(el).borderRadius;
          if (radius === "999px") fund.push("Pillenform");
          const bild = el.querySelector(".kat-bild");
          if (bild && bild.getBoundingClientRect().height > 2) fund.push("Bild noch sichtbar");
        });
        const aktiv = document.querySelector('.kat-leiste .kat-kachel[aria-current="page"]');
        const rahmen = aktiv ? getComputedStyle(aktiv).borderTopColor : "";
        if (!aktiv) fund.push("aktive Kachel fehlt");
        else fund.push(`rahmen:${rahmen}`);
        return fund;
      });
      leiste.forEach((text) => {
        if (!text.startsWith("rahmen:")) {
          fehler.push(`${breite} Sticky: ${text}`);
          return;
        }
        const farbe = text.slice("rahmen:".length);
        if (!nahe(rgb(farbe), [245, 180, 0])) fehler.push(`${breite} Sticky: Rahmen ${farbe}`);
      });
    }

    const ansicht = await seite({ width: 390, height: 844 });
    for (const [breite, hoehe] of [[360, 740], [390, 844], [1440, 900]]) {
      await hero(ansicht, breite, hoehe);
      if (breite < 800) await werkzeug(ansicht, breite, hoehe);
      await sucheUndAnfrage(ansicht, breite, hoehe);
      if (breite === 390 || breite === 1440) await katalogBildUndLeiste(ansicht, breite, hoehe);
    }
    await werkzeug(ansicht, 1440, 900);
    await werkzeug(ansicht, 1440, 900, "/kaufen/");
    await kopf(ansicht, 1024);
    await kopf(ansicht, 1280);
    await kopf(ansicht, 1440);
    await kopf(ansicht, 1920);
    await panel(ansicht, "/mieten/");
    await panel(ansicht, "/kaufen/");

    async function korb(posten) {
      const seite = await browser.newPage({ viewport: { width: 390, height: 844 } });
      await seite.addInitScript(`localStorage.setItem("amk-wunsch", ${JSON.stringify(JSON.stringify(posten))});`);
      await seite.goto(`${base}/anfrage/`, { waitUntil: "networkidle" });
      await seite.waitForSelector(".korb-zeile");
      return seite;
    }
    function sichtbar(seite, selector) {
      return seite.locator(selector).evaluate((el) => !el.closest("[hidden]") && el.getClientRects().length > 0);
    }

    const kauf = await korb([
      { id: "kauf:bauzaun-10075", name: "Bauzaun Profi", qty: 2, welt: "kauf", slug: "bauzaun-10075" },
      { id: "kauf:fuss", name: "Betonfuß", qty: 1, welt: "kauf", slug: "fuss" },
    ]);
    assert.equal(await sichtbar(kauf, "#von"), false);
    assert.equal(await sichtbar(kauf, "#telefon"), false);
    assert.equal(await sichtbar(kauf, "#anfrage-weitere"), true);
    assert.equal(await kauf.locator("#anfrage-weitere").getAttribute("href"), "../kaufen/");
    assert.match(await kauf.locator("#anfrage-liste").innerText(), /Bauzaun Profi/);
    await kauf.locator("#anfrage-schritte [data-schritt='2']").click();
    await kauf.waitForSelector("#telefon", { state: "visible" });
    assert.equal(await sichtbar(kauf, "#anfrage-zeit"), false);
    assert.equal(await kauf.locator("#von").evaluate((el) => el.required), false);
    assert.equal(await sichtbar(kauf, "[data-leistung-nur]"), false);
    assert.match(await kauf.locator("#anfrage-summe").innerText(), /Ihre Auswahl \(2× Kaufen\)/);
    const weiterFarbe = await kauf.evaluate(() => {
      const stil = getComputedStyle(document.querySelector("#anfrage-weiter"));
      return [stil.backgroundColor, stil.color];
    });
    assert.deepEqual(weiterFarbe, ["rgb(31, 77, 58)", "rgb(255, 255, 255)"]);
    await kauf.locator(".korb-pill", { hasText: "Selbstabholung" }).click();
    assert.equal(await sichtbar(kauf, "#ort"), false);
    assert.equal(await sichtbar(kauf, "#plz"), false);
    assert.equal(await kauf.locator("#ort").evaluate((el) => el.required), false);
    assert.equal(await kauf.locator("#plz").evaluate((el) => el.required), false);
    await kauf.locator(".korb-pill").filter({ hasText: /^\s*Lieferung\s*$/ }).click();
    assert.equal(await sichtbar(kauf, "#ort"), true);
    assert.equal(await kauf.locator("#ort").evaluate((el) => el.required), true);
    assert.equal(await sichtbar(kauf, "#nachricht"), true);
    assert.equal(await sichtbar(kauf, "#firma"), false);
    assert.equal(await kauf.locator("#nachricht").getAttribute("rows"), "3");
    assert.equal(await kauf.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
    await kauf.close();

    const miete = await korb([
      { id: "miete:bauzaun-10075", name: "Bauzaun Profi", qty: 4, welt: "miete", slug: "bauzaun-10075", kat: "bauzaun" },
    ]);
    assert.equal(await sichtbar(miete, "#anfrage-weitere"), true);
    assert.equal(await miete.locator("#anfrage-weitere").getAttribute("href"), "../mieten/");
    await miete.locator("#anfrage-weiter").click();
    await miete.waitForSelector("#von", { state: "visible" });
    assert.match(await miete.locator("#anfrage-zeit-titel").innerText(), /^Zeitraum$/);
    assert.equal(await miete.locator("#von").evaluate((el) => el.required), true);
    assert.equal(await sichtbar(miete, "#anfrage-zeit-hinweis"), false);
    assert.equal(await sichtbar(miete, "#anfrage-verkehr"), false);
    assert.match(await miete.locator("#anfrage-summe").innerText(), /Ihre Auswahl \(1× Mieten\)/);
    assert.equal(await miete.locator("#anfrage-auswahl").evaluate((el) => el.open), false);
    const vonBis = await miete.evaluate(() => {
      const von = document.querySelector("#von").getBoundingClientRect();
      const bis = document.querySelector("#bis").getBoundingClientRect();
      return Math.abs(von.top - bis.top) < 2 && von.right <= bis.left + 1;
    });
    assert.equal(vonBis, true);
    await miete.locator(".korb-pill", { hasText: "Selbstabholung" }).click();
    assert.equal(await sichtbar(miete, "#ort"), false);
    assert.equal(await sichtbar(miete, "#plz"), false);
    assert.equal(await miete.locator("#plz").evaluate((el) => el.required), false);
    await miete.locator("#anfrage-zurueck").click();
    await miete.waitForSelector("#anfrage-weiter", { state: "visible" });
    assert.equal(await sichtbar(miete, "#telefon"), false);
    assert.equal(await sichtbar(miete, ".korb-zeile"), true);
    assert.equal(await miete.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
    await miete.close();

    const mix = await korb([
      { id: "miete:bauzaun-10075", name: "Bauzaun Profi", qty: 1, welt: "miete", slug: "bauzaun-10075", kat: "bauzaun" },
      { id: "miete:leitbake", name: "Leitbake", qty: 1, welt: "miete", slug: "leitbake", kat: "verkehrssicherung" },
      { id: "miete:schild", name: "Umleitung", qty: 1, welt: "miete", slug: "schild", kat: "verkehrssicherung" },
      { id: "kauf:fuss", name: "Betonfuß", qty: 1, welt: "kauf", slug: "fuss" },
      { id: "kauf:schelle", name: "Schelle", qty: 1, welt: "kauf", slug: "schelle" },
    ]);
    assert.equal(await sichtbar(mix, "#name"), false);
    assert.equal(await sichtbar(mix, "#anfrage-weitere"), true);
    assert.equal(await mix.locator("#anfrage-weitere").getAttribute("href"), "../mieten/");
    assert.match(await mix.locator("h1").innerText(), /Anfragekorb \(5 Artikel\)/);
    await mix.locator("#anfrage-weiter").click();
    await mix.waitForSelector("#anfrage-zeit-titel", { state: "visible" });
    assert.match(await mix.locator("#anfrage-zeit-titel").innerText(), /Mietzeitraum/);
    assert.match(await mix.locator("#anfrage-fahrt-titel").innerText(), /Lieferung & Aufbau/);
    assert.match(await mix.locator("#anfrage-summe").innerText(), /Ihre Auswahl \(3× Mieten · 2× Kaufen\)/);
    assert.equal(await sichtbar(mix, "#anfrage-verkehr"), true);
    assert.equal(await sichtbar(mix, "#anfrage-zeit-hinweis"), true);
    assert.equal(await mix.locator("#anfrage-auswahl").evaluate((el) => el.open), false);
    await mix.locator("#anfrage-auswahl summary").click();
    assert.match(await mix.locator("#anfrage-auswahl-liste").innerText(), /1× Bauzaun Profi/);
    assert.equal(await sichtbar(mix, "#anfrage-aendern"), true);
    await mix.locator("#anfrage-aendern").click();
    assert.equal(await sichtbar(mix, "#anfrage-schritt-1"), true);
    assert.equal(await sichtbar(mix, "#anfrage-schritt-2"), false);
    assert.equal(await mix.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
    await mix.close();

    const firmaSeite = await korb([
      { id: "kauf:fuss", name: "Betonfuß", qty: 1, welt: "kauf", slug: "fuss" },
    ]);
    await firmaSeite.evaluate(() => localStorage.setItem("amk-anfrage-meta", JSON.stringify({ firma: "Musterbau", nachricht: "Bitte anrufen" })));
    await firmaSeite.reload({ waitUntil: "networkidle" });
    await firmaSeite.locator("#anfrage-weiter").click();
    await firmaSeite.waitForSelector("#nachricht", { state: "visible" });
    assert.equal(await sichtbar(firmaSeite, "#nachricht"), true);
    assert.equal(await sichtbar(firmaSeite, "#firma"), true);
    assert.equal(await firmaSeite.locator("#anfrage-mehr").evaluate((el) => el.open), true);
    assert.equal(await firmaSeite.locator("#firma").inputValue(), "Musterbau");
    assert.equal(await firmaSeite.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
    await firmaSeite.close();

    const sechs = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await sechs.addInitScript(`localStorage.setItem("amk-wunsch", ${JSON.stringify(JSON.stringify([1, 2, 3, 4, 5, 6].map((n) => ({
      id: `kauf:posten-${n}`,
      name: `Posten ${n}`,
      qty: 1,
      welt: "kauf",
      slug: `posten-${n}`,
    }))))});`);
    await sechs.goto(`${base}/anfrage/`, { waitUntil: "networkidle" });
    await sechs.waitForSelector(".korb-zeile");
    const bar = await sechs.evaluate(() => {
      const leiste = document.querySelector(".korb-weiter-leiste");
      const tab = document.querySelector(".tabbar");
      const leisteBox = leiste.getBoundingClientRect();
      const tabBox = tab.getBoundingClientRect();
      return {
        fixed: getComputedStyle(leiste).position === "fixed",
        sichtbar: leisteBox.bottom <= window.innerHeight + 1 && leisteBox.top >= 0,
        ueber: Math.abs(leisteBox.bottom - tabBox.top) <= 1,
        zahl: document.querySelector("#anfrage-weiter-zahl").textContent,
        overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
      };
    });
    assert.equal(bar.fixed, true);
    assert.equal(bar.sichtbar, true);
    assert.equal(bar.ueber, true);
    assert.equal(bar.zahl, "6 Artikel");
    assert.equal(bar.overflow, true);
    await sechs.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    assert.equal(await sechs.evaluate(() => {
      const link = document.querySelector("#anfrage-weitere").getBoundingClientRect();
      const leiste = document.querySelector(".korb-weiter-leiste").getBoundingClientRect();
      return link.bottom <= leiste.top + 1 && link.height > 20;
    }), true);
    await sechs.locator("#anfrage-weiter").click();
    await sechs.waitForSelector("#anfrage-auswahl summary");
    assert.match(await sechs.locator("#anfrage-summe").innerText(), /Ihre Auswahl \(6× Kaufen\)/);
    assert.equal(await sechs.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
    await sechs.setViewportSize({ width: 1440, height: 900 });
    const desktop = await sechs.evaluate(() => {
      const form = document.querySelector(".korb-formular").getBoundingClientRect();
      const karte = document.querySelector(".korb-seite-karte").getBoundingClientRect();
      return {
        nebeneinander: karte.left >= form.right - 2,
        formBreit: form.width <= 700,
        detailsWeg: getComputedStyle(document.querySelector(".korb-auswahl")).display === "none",
        aendern: document.querySelector("#anfrage-seite-aendern").getClientRects().length > 0,
        overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
      };
    });
    assert.equal(desktop.nebeneinander, true);
    assert.equal(desktop.formBreit, true);
    assert.equal(desktop.detailsWeg, true);
    assert.equal(desktop.aendern, true);
    assert.equal(desktop.overflow, true);
    await sechs.close();

    assert.deepEqual(fehler, []);
  } finally {
    await browser.close();
    server.kill();
  }
});

test("Layout Runde 5: Schilder, Suche und Kanten", { skip, timeout: 180000 }, async () => {
  const { chromium } = createRequire(playwrightPkg)("playwright-core");
  const port = 8932;
  const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: path.join(root, "dist"), stdio: "ignore" });
  const base = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox"] });
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Server startet nicht")), 8000);
      const ask = () => {
        const req = http.get(`${base}/kaufen/verkehr/gefahr/`, (res) => {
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
    await seite.goto(`${base}/kaufen/verkehr/gefahr/`, { waitUntil: "networkidle" });
    await seite.waitForSelector(".schilder-raster .pkarte");
    const anfang = await seite.locator(".schilder-raster .pkarte").count();
    assert.ok(anfang >= 10 && anfang <= 12, String(anfang));
    assert.doesNotMatch(await seite.locator("main").innerText(), /Schilder nach Plan/);
    assert.equal(await seite.locator(".unter-spruenge").evaluate((el) => getComputedStyle(el).display), "none");
    assert.equal(await seite.locator("[data-unter-wahl]").evaluate((el) => getComputedStyle(el).display !== "none"), true);
    assert.equal(await seite.locator("[data-kategorien-auf]").count(), 0);
    await seite.locator("[data-schilder-suche]").fill("Baustelle");
    await seite.waitForFunction(() => /123/.test(document.querySelector(".schilder-raster")?.innerText || ""));
    await seite.locator("[data-schilder-suche]").fill("");
    await seite.locator("[data-schilder-alle]").click();
    await seite.waitForFunction(() => document.querySelectorAll(".schilder-raster .pkarte").length > 12);
    assert.equal(await seite.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
    await seite.goto(`${base}/mieten/anhaenger/planenanhaenger/`, { waitUntil: "networkidle" });
    await seite.waitForSelector(".pkarte, .katalog-abschnitt");
    assert.equal(await seite.locator("text=/1\\s*\\/\\s*1/").count(), 0);
    await seite.setViewportSize({ width: 1440, height: 900 });
    await seite.goto(`${base}/suche/?q=Bauzaun`, { waitUntil: "networkidle" });
    await seite.waitForSelector(".suche-karte .welt-badge");
    assert.match(await seite.locator(".suche-karte").first().innerText(), /Bauzaun Profi 3,5 × 2,0 m/);
    assert.equal(await seite.locator(".suche-karte").first().locator(".welt-badge").count(), 2);
    assert.equal(await seite.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
    await seite.goto(`${base}/service/`, { waitUntil: "networkidle" });
    assert.equal(await seite.locator(".eyebrow", { hasText: "Hainsfarth" }).count(), 0);
    assert.equal(await seite.locator("h2", { hasText: "Straßensperrung & Verkehrssicherung" }).count(), 0);
    await seite.goto(`${base}/kontakt/`, { waitUntil: "networkidle" });
    const ueber = await seite.evaluate(() => {
      const bild = document.querySelector(".map-fallback img")?.getBoundingClientRect();
      const knopf = document.querySelector("[data-map-load]")?.getBoundingClientRect();
      if (!bild || !knopf) return true;
      return knopf.top >= bild.bottom - 1;
    });
    assert.equal(ueber, true);
  } finally {
    await browser.close();
    server.kill();
  }
});
