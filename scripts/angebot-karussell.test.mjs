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

function warteAuf(base) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Server startet nicht")), 8000);
    const ask = () => {
      const req = http.get(base, (res) => {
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
}

test("Karussell-Rad und Angebotsseite", { skip, timeout: 120000 }, async () => {
  const { chromium } = createRequire(playwrightPkg)("playwright-core");
  const port = 8944;
  const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: path.join(root, "dist"), stdio: "ignore" });
  const base = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox"] });
  try {
    await warteAuf(`${base}/`);
    const seite = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await seite.goto(`${base}/`, { waitUntil: "networkidle" });
    await seite.waitForSelector(".start-neu .tile");
    const badges = await seite.$$eval(".start-neu .tile-badges .badge", (knoten) => knoten.map((el) => el.textContent.trim()));
    assert.ok(badges.includes("Neu") || badges.includes("Angebot"));
    assert.ok(badges.includes("VDE-zertifiziert"));
    for (const text of badges) assert.equal(["Miete", "Kauf", "Miete und Kauf"].includes(text), false, text);
    const kaufFarbe = await seite.locator(".start-neu a.tile-modus--kauf").first().evaluate((el) => getComputedStyle(el).color);
    assert.equal(kaufFarbe, "rgb(255, 255, 255)");

    await seite.locator(".start-neu .tiles").scrollIntoViewIfNeeded();
    await seite.waitForFunction(() => {
      const band = document.querySelector(".start-neu .tiles").getBoundingClientRect();
      return band.top > 40 && band.bottom < window.innerHeight - 8;
    });
    const vde = await seite.locator(".vde-hinweis").innerText();
    assert.match(vde, /Neu/);
    assert.match(vde, /VDE-zertifizierte Bauzäune/);
    assert.match(vde, /Auf Anfrage erhältlich/);
    assert.equal(await seite.locator(".vde-hinweis a").getAttribute("href"), "anfrage/?thema=vde");
    assert.doesNotMatch(vde, /€|Werktag/);
    await seite.evaluate(() => {
      document.querySelector(".start-neu .tiles").scrollLeft = 0;
      window.__rad = [];
      document.addEventListener("wheel", (event) => {
        window.__rad.push(event.defaultPrevented);
      });
    });
    async function zeigerAufKachel() {
      const kachel = await seite.locator(".start-neu .tile").first().boundingBox();
      assert.ok(kachel);
      await seite.mouse.move(kachel.x + kachel.width / 2, kachel.y + Math.min(90, kachel.height / 3));
    }
    async function zeigerAufBand() {
      const band = await seite.locator(".start-neu .tiles").boundingBox();
      assert.ok(band);
      await seite.mouse.move(band.x + band.width / 2, band.y + Math.min(90, band.height / 3));
    }
    await zeigerAufKachel();
    const yVorLauf = await seite.evaluate(() => window.scrollY);
    for (let i = 0; i < 5; i += 1) await seite.mouse.wheel(0, 40);
    await seite.waitForTimeout(80);
    const lauf = await seite.evaluate(() => ({
      left: document.querySelector(".start-neu .tiles").scrollLeft,
      y: window.scrollY,
      snap: getComputedStyle(document.querySelector(".start-neu .tiles")).scrollSnapType,
      events: window.__rad.slice(),
    }));
    assert.equal(lauf.events.length, 5);
    assert.ok(lauf.events.every((verhindert) => verhindert === true));
    assert.ok(lauf.left >= 160 && lauf.left <= 240, String(lauf.left));
    assert.equal(lauf.y, yVorLauf);
    assert.equal(lauf.snap, "none");

    await seite.evaluate(() => {
      document.querySelector(".start-neu .tiles").scrollLeft = 0;
      window.__rad = [];
    });
    await zeigerAufBand();
    const yVorAnfang = await seite.evaluate(() => window.scrollY);
    await seite.mouse.wheel(0, -120);
    await seite.waitForTimeout(80);
    const amAnfang = await seite.evaluate(() => ({
      prevented: window.__rad[0],
      y: window.scrollY,
      left: document.querySelector(".start-neu .tiles").scrollLeft,
    }));
    assert.equal(amAnfang.prevented, true);
    assert.equal(amAnfang.y, yVorAnfang);
    assert.equal(amAnfang.left, 0);

    const yVorAnschlag = await seite.evaluate(() => {
      const band = document.querySelector(".start-neu .tiles");
      band.scrollLeft = band.scrollWidth;
      window.__rad = [];
      return window.scrollY;
    });
    await zeigerAufBand();
    await seite.mouse.wheel(0, 180);
    await seite.waitForTimeout(80);
    const anschlag = await seite.evaluate(() => ({
      prevented: window.__rad[0],
      y: window.scrollY,
      left: document.querySelector(".start-neu .tiles").scrollLeft,
      max: document.querySelector(".start-neu .tiles").scrollWidth - document.querySelector(".start-neu .tiles").clientWidth,
    }));
    assert.equal(anschlag.prevented, true);
    assert.ok(anschlag.left >= anschlag.max - 2, String(anschlag.left));
    assert.equal(anschlag.y, yVorAnschlag);

    await seite.setViewportSize({ width: 390, height: 844 });
    await seite.goto(`${base}/mieten/bauzaun/`, { waitUntil: "networkidle" });
    await seite.waitForSelector(".katalog-schiene .pkarte");
    const schiene = await seite.locator(".katalog-schiene").first().boundingBox();
    assert.ok(schiene);
    await seite.mouse.move(schiene.x + 24, schiene.y + 40);
    await seite.evaluate(() => { document.querySelector(".katalog-schiene").scrollLeft = 0; });
    for (let i = 0; i < 6; i += 1) await seite.mouse.wheel(0, 40);
    await seite.waitForTimeout(80);
    const schienenStand = await seite.evaluate(() => document.querySelector(".katalog-schiene").scrollLeft);
    assert.ok(schienenStand >= 180 && schienenStand <= 300, String(schienenStand));

    await seite.setViewportSize({ width: 1440, height: 900 });
    await seite.goto(`${base}/aktuelles/`, { waitUntil: "networkidle" });
    await seite.waitForSelector(".offers .tile-modus--kauf");
    const angebot = await seite.evaluate(() => {
      const tiles = document.querySelector(".offers .tiles");
      const stil = getComputedStyle(tiles);
      const badges = [...document.querySelectorAll(".offers .tile-badges .badge")].map((el) => el.textContent.trim());
      const kauf = document.querySelector(".offers a.tile-modus--kauf");
      const karten = [...document.querySelectorAll(".offers article.tile")];
      return {
        display: stil.display,
        spalten: stil.gridTemplateColumns,
        badges,
        farbe: getComputedStyle(kauf).color,
        hintergrund: getComputedStyle(kauf).backgroundColor,
        mitKnopf: karten.filter((karte) => karte.querySelector(".tile-aktionen")).length,
        ohneKnopf: karten.filter((karte) => !karte.querySelector(".tile-aktionen")).length,
      };
    });
    assert.equal(angebot.display, "grid");
    assert.ok(angebot.spalten.split(" ").length >= 3, angebot.spalten);
    assert.equal(angebot.farbe, "rgb(255, 255, 255)");
    assert.equal(angebot.hintergrund, "rgb(46, 50, 54)");
    assert.equal(angebot.mitKnopf, 4);
    assert.equal(angebot.ohneKnopf, 0);
    for (const text of angebot.badges) assert.equal(["Miete", "Kauf", "Miete und Kauf"].includes(text), false, text);

    await seite.locator(".offers a[data-modus='kauf']").first().click();
    await seite.waitForSelector(".produkt-panel.ist-offen");
    assert.equal((await seite.locator(".produkt-panel [data-kontext]").innerText()).trim(), "Kaufen");
    assert.match(seite.url(), /\/produkt\/bauzaun-10075\//);
    assert.equal(await seite.locator(".offers .tile").count(), 4);
    await seite.keyboard.press("Escape");
    await seite.waitForFunction(() => !document.querySelector(".produkt-panel.ist-offen"));

    const bauzaun = seite.locator(".offers article.tile", { hasText: "Bauzaun Profi" });
    await bauzaun.locator("h3").click();
    await seite.waitForSelector(".produkt-panel.ist-offen [data-kontext]");
    assert.equal((await seite.locator(".produkt-panel [data-kontext]").innerText()).trim(), "Mieten");
    await seite.keyboard.press("Escape");
    await seite.waitForFunction(() => !document.querySelector(".produkt-panel.ist-offen"));

    await bauzaun.locator("[data-modus='miete']").click();
    await seite.waitForSelector(".produkt-panel.ist-offen [data-galerie-vor]");
    assert.equal((await seite.locator(".produkt-panel [data-kontext]").innerText()).trim(), "Mieten");
    assert.match(await seite.locator("[data-galerie-stand]").innerText(), /1\s*\/\s*2/);
    const yGesperrt = await seite.evaluate(() => window.scrollY);
    await seite.locator(".produkt-panel-text").scrollIntoViewIfNeeded();
    const textBox = await seite.locator(".produkt-panel-text").boundingBox();
    assert.ok(textBox);
    await seite.mouse.move(textBox.x + 20, textBox.y + 20);
    await seite.mouse.wheel(0, 240);
    const sperre = await seite.evaluate(() => ({
      y: window.scrollY,
      klasse: document.documentElement.classList.contains("panel-offen"),
      overflow: getComputedStyle(document.documentElement).overflowY,
    }));
    assert.equal(sperre.y, yGesperrt);
    assert.equal(sperre.klasse, true);
    assert.equal(sperre.overflow, "hidden");
    await seite.locator("[data-galerie-vor]").click();
    await seite.waitForFunction(() => /2\s*\/\s*2/.test(document.querySelector("[data-galerie-stand]")?.textContent || ""));
    await seite.evaluate(() => window.CART.clear());
    await seite.locator(".produkt-panel [data-legen]").click();
    await seite.waitForFunction(() => window.CART.all().some((zeile) => zeile.welt === "miete"));
    const titel = (await seite.locator("#panel-titel").innerText()).trim();
    await seite.locator(".produkt-panel-kopf [data-vor]").click();
    await seite.waitForFunction((alt) => (document.querySelector("#panel-titel")?.textContent || "").trim() !== alt, titel);
  } finally {
    await browser.close();
    server.kill();
  }
});
