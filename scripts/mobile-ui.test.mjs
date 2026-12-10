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

function messung() {
  const wahl = document.querySelector("[data-unter-wahl]");
  const leiste = document.querySelector("[data-kat-leiste]");
  if (!wahl || !leiste) return { fehlt: true };
  const wr = wahl.getBoundingClientRect();
  const lr = leiste.getBoundingClientRect();
  const punkte = [
    [wr.left + wr.width / 2, wr.top + 3],
    [wr.left + wr.width / 2, wr.bottom - 3],
    [wr.left + 12, wr.top + wr.height / 2],
    [wr.right - 12, wr.top + wr.height / 2],
  ];
  const treffer = punkte.map(([x, y]) => {
    if (y < 0 || y > window.innerHeight || x < 0 || x > window.innerWidth) return false;
    const hit = document.elementFromPoint(x, y);
    return !!(hit && (hit === wahl || wahl.contains(hit)));
  });
  return {
    hoehe: Math.round(wr.height),
    ueber: wr.top < lr.bottom - 1 && wr.bottom > lr.top + 1,
    leisteUnten: Math.round(lr.bottom),
    wahlOben: Math.round(wr.top),
    treffer,
    imBild: wr.top >= -1 && wr.bottom <= window.innerHeight + 1 && wr.height > 0,
    breit: document.documentElement.scrollWidth <= window.innerWidth + 1,
    kompakt: leiste.getAttribute("data-kompakt"),
  };
}

function textImRahmen(selector) {
  const el = document.querySelector(selector);
  if (!el) return { fehlt: true };
  const range = document.createRange();
  range.selectNodeContents(el);
  const text = range.getBoundingClientRect();
  const box = el.getBoundingClientRect();
  const stil = getComputedStyle(el);
  const links = box.left + parseFloat(stil.borderLeftWidth);
  const rechts = box.right - parseFloat(stil.borderRightWidth);
  const oben = box.top + parseFloat(stil.borderTopWidth);
  const unten = box.bottom - parseFloat(stil.borderBottomWidth);
  return {
    drin: text.width === 0 || (text.left >= links - 0.6 && text.right <= rechts + 0.6 && text.top >= oben - 0.6 && text.bottom <= unten + 0.6),
    scroll: el.scrollWidth <= el.clientWidth + 1,
    box: Math.round(box.width),
    text: Math.round(text.width),
  };
}

function wortbruch() {
  const fehler = [];
  document.querySelectorAll(".produkt-panel .paket-mit").forEach((label) => {
    const roh = [...label.childNodes].find((knoten) => knoten.nodeType === Node.TEXT_NODE && knoten.textContent.trim());
    if (!roh) return;
    const inhalt = roh.textContent;
    const woerter = inhalt.trim().split(/\s+/);
    let offset = 0;
    for (const wort of woerter) {
      const start = inhalt.indexOf(wort, offset);
      if (start < 0) continue;
      const range = document.createRange();
      range.setStart(roh, start);
      range.setEnd(roh, start + wort.length);
      const zeilen = new Set([...range.getClientRects()].filter((rect) => rect.width > 0).map((rect) => Math.round(rect.top)));
      if (zeilen.size > 1) fehler.push(wort);
      offset = start + wort.length;
    }
  });
  return fehler;
}

test("Mobile: Unterkategorie, Mengen-Pille, Zubehör und Panel-Pfeile", { skip, timeout: 180000 }, async () => {
  const { chromium } = createRequire(playwrightPkg)("playwright-core");
  const port = 8933;
  const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: path.join(root, "dist"), stdio: "ignore" });
  const base = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox"] });
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Server startet nicht")), 8000);
      const ask = () => {
        const req = http.get(`${base}/kaufen/anhaenger/`, (res) => {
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

    const breiten = [360, 375, 390, 412, 430];
    const seiten = ["/kaufen/bauzaun/", "/kaufen/verkehr/", "/kaufen/anhaenger/"];
    for (const breite of breiten) {
      const page = await browser.newPage({ viewport: { width: breite, height: 780, isMobile: true, hasTouch: true } });
      for (const pfad of seiten) {
        await page.goto(`${base}${pfad}`, { waitUntil: "networkidle" });
        await page.waitForSelector("[data-unter-wahl]");
        await page.waitForFunction(() => {
          const leiste = document.querySelector("[data-kat-leiste]");
          const top = getComputedStyle(document.documentElement).getPropertyValue("--h-unter-top").trim();
          return leiste && leiste.getBoundingClientRect().height > 40 && top.endsWith("px");
        });
        const ruhe = await page.evaluate(messung);
        assert.equal(ruhe.ueber, false, `${pfad} ${breite} Ruhe ${JSON.stringify(ruhe)}`);
        assert.equal(ruhe.breit, true, `${pfad} ${breite} Ruhe breit`);
        await page.locator("[data-unter-wahl]").evaluate((el) => el.scrollIntoView({ block: "center" }));
        await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 80)));
        const mitte = await page.evaluate(messung);
        if (mitte.imBild) {
          assert.equal(mitte.ueber, false, `${pfad} ${breite} Mitte ${JSON.stringify(mitte)}`);
          assert.deepEqual(mitte.treffer, [true, true, true, true], `${pfad} ${breite} Mitte ${JSON.stringify(mitte)}`);
        }
        await page.evaluate(() => window.scrollTo(0, 900));
        await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 280)));
        const tief = await page.evaluate(messung);
        assert.equal(tief.ueber, false, `${pfad} ${breite} Scroll ${JSON.stringify(tief)}`);
        assert.equal(tief.imBild, true, `${pfad} ${breite} Scroll sichtbar ${JSON.stringify(tief)}`);
        assert.ok(tief.hoehe >= 44, `${pfad} ${breite} Höhe ${tief.hoehe}`);
        assert.deepEqual(tief.treffer, [true, true, true, true], `${pfad} ${breite} Scroll ${JSON.stringify(tief)}`);
        assert.equal(tief.breit, true, `${pfad} ${breite} Scroll breit`);
      }
      await page.close();
    }

    const handy = await browser.newPage({ viewport: { width: 360, height: 780, isMobile: true, hasTouch: true } });
    await handy.goto(`${base}/kaufen/bauzaun/`, { waitUntil: "networkidle" });
    await handy.locator(".pkarte").filter({
      has: handy.locator("h3", { hasText: /^Bauzaun Profi 3,5 × 2,0 m$/ }),
    }).locator(".pkarte-link").click();
    await handy.waitForSelector(".produkt-panel.ist-offen [data-plus30]");
    const pill = await handy.evaluate(textImRahmen, "[data-plus30]");
    assert.equal(pill.drin, true, JSON.stringify(pill));
    assert.equal(pill.scroll, true, JSON.stringify(pill));
    const bruch = await handy.evaluate(wortbruch);
    assert.deepEqual(bruch, []);
    const haken = await handy.evaluate(() => {
      const labels = [...document.querySelectorAll(".produkt-panel .paket-mit")];
      return {
        n: labels.length,
        nowrap: labels.every((el) => getComputedStyle(el).whiteSpace === "nowrap"),
        tap: labels.every((el) => el.getBoundingClientRect().height >= 44),
        texte: labels.map((el) => el.textContent.trim()),
      };
    });
    assert.equal(haken.n, 3);
    assert.equal(haken.nowrap, true);
    assert.equal(haken.tap, true);
    assert.deepEqual(haken.texte, ["Füße dazulegen", "Schellen dazulegen", "Sichtschutz dazulegen"]);
    assert.equal(await handy.evaluate(() => {
      const blatt = document.querySelector(".produkt-panel-blatt");
      return document.documentElement.scrollWidth <= window.innerWidth + 1
        && blatt.scrollWidth <= blatt.clientWidth + 1;
    }), true);
    const katalogPfeile = await handy.locator(".produkt-panel-pfeile").evaluate((el) => getComputedStyle(el).display);
    assert.equal(katalogPfeile, "flex");
    const katalogTitel = await handy.locator("#panel-titel").innerText();
    await handy.locator("[data-vor]").click();
    await handy.waitForFunction((alt) => document.querySelector("#panel-titel")?.textContent !== alt, katalogTitel);
    await handy.locator("[data-zu]").click();
    await handy.waitForFunction(() => !document.querySelector(".produkt-panel.ist-offen"));

    await handy.goto(`${base}/`, { waitUntil: "networkidle" });
    await handy.waitForSelector("[data-aktuelles] article a[href*='produkt/']");
    await handy.evaluate(() => {
      const liste = document.querySelector("[data-aktuelles]");
      liste.insertAdjacentHTML("afterbegin", '<article class="tile"><a href="kaufen/?gruppe=zaun"><h3>Nur Hinweis</h3></a></article>');
    });
    await handy.locator("[data-aktuelles] article").nth(1).locator("a").first().click();
    await handy.waitForSelector(".produkt-panel.ist-offen #panel-titel");
    assert.equal(await handy.locator(".produkt-panel-pfeile").evaluate((el) => getComputedStyle(el).display), "flex");
    const startTitel = await handy.locator("#panel-titel").innerText();
    assert.notEqual(startTitel, "Nur Hinweis");
    await handy.locator("[data-vor]").click();
    await handy.waitForFunction((alt) => {
      const titel = document.querySelector("#panel-titel")?.textContent || "";
      return titel && titel !== alt;
    }, startTitel);
    assert.notEqual(await handy.locator("#panel-titel").innerText(), "Nur Hinweis");
    await handy.locator("[data-zurueck]").click();
    await handy.waitForFunction((alt) => document.querySelector("#panel-titel")?.textContent === alt, startTitel);
    await handy.locator("[data-zu]").click();
    await handy.waitForFunction(() => !document.querySelector(".produkt-panel.ist-offen"));
    await handy.evaluate(() => {
      const liste = document.querySelector("[data-aktuelles]");
      [...liste.querySelectorAll("article")].forEach((karte) => {
        if (/Nur Hinweis/.test(karte.textContent)) karte.remove();
      });
      const karten = [...liste.querySelectorAll("article")];
      karten.slice(1).forEach((karte) => karte.remove());
    });
    await handy.locator("[data-aktuelles] article a[href*='produkt/']").first().click();
    await handy.waitForSelector(".produkt-panel.ist-offen");
    assert.equal(await handy.locator(".produkt-panel-pfeile").evaluate((el) => {
      return el.hidden && getComputedStyle(el).display === "none";
    }), true);

    await handy.goto(`${base}/aktuelles/`, { waitUntil: "networkidle" });
    await handy.waitForSelector("[data-aktuelles] article a[href*='produkt/']");
    await handy.evaluate(() => {
      const liste = document.querySelector("[data-aktuelles]");
      liste.insertAdjacentHTML("beforeend", '<article class="tile"><a href="../kaufen/?gruppe=anhaenger"><h3>Nur Hinweis</h3></a></article>');
    });
    const zahl = await handy.locator("[data-aktuelles] article a[href*='produkt/']").count();
    assert.ok(zahl > 1);
    await handy.locator("[data-aktuelles] article a[href*='produkt/']").nth(0).click();
    await handy.waitForSelector(".produkt-panel.ist-offen #panel-titel");
    assert.equal(await handy.locator(".produkt-panel-pfeile").evaluate((el) => getComputedStyle(el).display), "flex");
    const aktuell = await handy.locator("#panel-titel").innerText();
    await handy.locator("[data-vor]").click();
    await handy.waitForFunction((alt) => document.querySelector("#panel-titel")?.textContent !== alt, aktuell);
    assert.notEqual(await handy.locator("#panel-titel").innerText(), "Nur Hinweis");
    await handy.close();

    const schmal = await browser.newPage({ viewport: { width: 390, height: 844, isMobile: true, hasTouch: true } });
    await schmal.goto(`${base}/kaufen/bauzaun/`, { waitUntil: "networkidle" });
    await schmal.locator(".pkarte").filter({
      has: schmal.locator("h3", { hasText: /^Bauzaun Profi 3,5 × 2,0 m$/ }),
    }).locator(".pkarte-link").click();
    await schmal.waitForSelector(".produkt-panel.ist-offen [data-plus30]");
    const pill390 = await schmal.evaluate(textImRahmen, "[data-plus30]");
    assert.equal(pill390.drin, true, JSON.stringify(pill390));
    assert.deepEqual(await schmal.evaluate(wortbruch), []);
    const stepper = await schmal.evaluate(() => {
      const teile = [...document.querySelectorAll(".produkt-panel .paket-menge .stepper button, .produkt-panel .paket-menge .stepper input")];
      return teile.map((el) => {
        const box = el.getBoundingClientRect();
        return { h: box.height, w: box.width };
      });
    });
    assert.ok(stepper.length >= 3);
    for (const teil of stepper) {
      assert.ok(teil.h >= 44 && teil.w >= 32, JSON.stringify(teil));
    }
    await schmal.close();
  } finally {
    await browser.close();
    server.kill();
  }
});
