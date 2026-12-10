import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { anfrageBetreff, themaVon } from "../js/anfrage-text.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("VDE-Kachel verlinkt auf die Anfrage mit Thema", () => {
  const home = readFileSync(path.join(root, "index.html"), "utf8");
  const start = home.indexOf('class="vde-hinweis"');
  assert.ok(start > 0);
  const stueck = home.slice(start, start + 700);
  assert.match(stueck, /href="anfrage\/\?thema=vde"/);
  assert.match(stueck, /Jetzt anfragen/);
  const gebaut = path.join(root, "dist/index.html");
  if (existsSync(gebaut)) {
    const dist = readFileSync(gebaut, "utf8");
    const distStart = dist.indexOf('class="vde-hinweis"');
    assert.match(dist.slice(distStart, distStart + 700), /href="anfrage\/\?thema=vde"/);
  }
});

test("Anfrage-Seite hält das Formular auch für den leeren Korb bereit", () => {
  const html = readFileSync(path.join(root, "anfrage/index.html"), "utf8");
  const leer = html.indexOf('id="anfrage-leer"');
  const form = html.indexOf('id="anfrage-form"');
  assert.ok(leer > 0 && form > leer);
  assert.match(html.slice(leer, form), /<\/div>/);
  assert.match(html, /freie Textanfrage/);
  assert.match(html, /href="\.\.\/mieten\/"/);
  assert.match(html, /href="\.\.\/kaufen\/"/);
  assert.match(html, /id="name"/);
  assert.match(html, /id="telefon"/);
  assert.match(html, /id="email"/);
  assert.match(html, /id="nachricht"/);
  assert.match(html, /Anfrage senden/);
  assert.match(html, /id="anfrage-thema"/);
  assert.match(html, /Thema entfernen/);
  assert.doesNotMatch(html, /Noch nichts ausgewählt/);
  const script = readFileSync(path.join(root, "js/anfrage.js"), "utf8");
  assert.match(script, /form\.hidden = false/);
  assert.match(script, /Bitte eine Nachricht schreiben/);
  assert.doesNotMatch(script, /if \(!window\.CART\.all\(\)\.length\) return/);
  assert.equal(themaVon("vde").platzhalter, "Gewünschte Menge, Mietzeitraum oder Fragen zu VDE-zertifizierten Bauzäunen …");
  assert.equal(anfrageBetreff("Anfrage", "vde"), "Anfrage: VDE-zertifizierte Bauzäune");
});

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

function sichtbar(seite, selector) {
  return seite.locator(selector).evaluate((el) => !el.closest("[hidden]") && el.getClientRects().length > 0);
}

test("Freitext und VDE-Thema sind im Browser absendbar", { skip, timeout: 120000 }, async () => {
  assert.equal(existsSync(path.join(root, "dist/anfrage/index.html")), true, "dist fehlt, zuerst node scripts/build.mjs");
  const { chromium } = createRequire(playwrightPkg)("playwright-core");
  const port = 8956;
  const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: path.join(root, "dist"), stdio: "ignore" });
  const base = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox"] });
  try {
    await warteAuf(`${base}/anfrage/`);
    const seite = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await seite.addInitScript(() => localStorage.clear());
    await seite.goto(`${base}/anfrage/`, { waitUntil: "networkidle" });
    await seite.waitForSelector("#name", { state: "visible" });
    assert.equal(await sichtbar(seite, "#anfrage-leer"), true);
    assert.match(await seite.locator("#anfrage-leer").innerText(), /freie Textanfrage/);
    assert.equal(await sichtbar(seite, "#name"), true);
    assert.equal(await sichtbar(seite, "#telefon"), true);
    assert.equal(await sichtbar(seite, "#email"), true);
    assert.equal(await sichtbar(seite, "#nachricht"), true);
    assert.equal(await sichtbar(seite, ".korb-senden"), true);
    assert.equal(await sichtbar(seite, "#anfrage-weiter"), false);
    assert.equal(await sichtbar(seite, "#anfrage-fahrt"), false);
    assert.equal(await sichtbar(seite, "#ort"), false);
    assert.match(await seite.locator('label[for="nachricht"]').innerText(), /^Nachricht$/);
    await seite.locator(".korb-senden").click();
    assert.match(await seite.locator("#name-fehler").innerText(), /Name/);
    await seite.locator("#name").fill("Ada");
    await seite.locator("#telefon").fill("09082");
    await seite.locator("#nachricht").fill("");
    await seite.locator('input[name="datenschutz"]').check();
    await seite.locator(".korb-senden").click();
    assert.match(await seite.locator("#nachricht-fehler").innerText(), /Nachricht/);

    await seite.locator("#nachricht").fill("Zwanzig Felder ab Montag.");
    const frei = await seite.evaluate(() => new Promise((resolve) => {
      window.FORM_ADAPTER.send = (opts) => resolve({ subject: opts.subject, message: opts.message, mailto: opts.mailto });
      document.getElementById("anfrage-form").requestSubmit();
    }));
    assert.equal(frei.subject, "Anfrage");
    assert.match(frei.message, /\*Anfrage AMK – Freitext\*/);
    assert.match(frei.message, /Kontakt: Ada · 09082/);
    assert.match(frei.message, /Notiz: Zwanzig Felder ab Montag\./);
    assert.doesNotMatch(frei.message, /•|Übergabe|Kaufen/);
    assert.match(decodeURIComponent(frei.mailto), /subject=Anfrage/);
    assert.match(decodeURIComponent(frei.mailto), /Freitext/);

    await seite.goto(`${base}/anfrage/?thema=vde`, { waitUntil: "networkidle" });
    await seite.waitForSelector("#anfrage-thema:not([hidden])");
    assert.match(await seite.locator("#anfrage-thema-name").innerText(), /^Thema: VDE-zertifizierte Bauzäune$/);
    assert.equal(
      await seite.locator("#nachricht").getAttribute("placeholder"),
      "Gewünschte Menge, Mietzeitraum oder Fragen zu VDE-zertifizierten Bauzäunen …",
    );
    assert.match(await seite.locator('label[for="nachricht"]').innerText(), /optional/);
    await seite.locator("#name").fill("Ada");
    await seite.locator("#email").fill("ada@example.com");
    await seite.locator("#nachricht").fill("");
    await seite.locator('input[name="datenschutz"]').check();
    const vde = await seite.evaluate(() => new Promise((resolve) => {
      window.FORM_ADAPTER.send = (opts) => resolve({ subject: opts.subject, message: opts.message });
      document.getElementById("anfrage-form").requestSubmit();
    }));
    assert.equal(vde.subject, "Anfrage: VDE-zertifizierte Bauzäune");
    assert.match(vde.message, /Thema: VDE-zertifizierte Bauzäune/);
    assert.match(vde.message, /Kontakt: Ada · ada@example.com/);
    assert.doesNotMatch(vde.message, /Notiz:|•|Übergabe/);

    await seite.locator("#anfrage-thema-weg").click();
    assert.equal(await sichtbar(seite, "#anfrage-thema"), false);
    assert.equal(await seite.locator("#nachricht").getAttribute("placeholder"), null);
    assert.equal(new URL(seite.url()).searchParams.get("thema"), null);
    assert.match(await seite.locator('label[for="nachricht"]').innerText(), /^Nachricht$/);

    await seite.addInitScript(() => {
      localStorage.setItem("amk-wunsch", JSON.stringify([
        { id: "kauf:fuss", name: "Betonfuß", qty: 2, welt: "kauf", slug: "fuss" },
      ]));
    });
    await seite.goto(`${base}/anfrage/?thema=vde`, { waitUntil: "networkidle" });
    await seite.waitForSelector(".korb-zeile");
    assert.match(await seite.locator("#anfrage-thema-name").innerText(), /VDE-zertifizierte Bauzäune/);
    assert.match(await seite.locator("#anfrage-liste").innerText(), /Betonfuß/);
    assert.equal(await sichtbar(seite, "#name"), false);
    await seite.locator("#anfrage-weiter").click();
    await seite.waitForSelector("#name", { state: "visible" });
    assert.match(await seite.locator("#anfrage-summe").innerText(), /1× Kaufen/);
    await seite.locator("#name").fill("Ada");
    await seite.locator("#telefon").fill("0151");
    await seite.locator("#ort").fill("Hainsfarth");
    await seite.locator("#plz").fill("86744");
    await seite.locator("#nachricht").fill("Bitte mit dem VDE-Zaun zusammen.");
    await seite.locator('input[name="datenschutz"]').check();
    const gemischt = await seite.evaluate(() => new Promise((resolve) => {
      window.FORM_ADAPTER.send = (opts) => resolve({ subject: opts.subject, message: opts.message });
      document.getElementById("anfrage-form").requestSubmit();
    }));
    assert.equal(gemischt.subject, "Anfrage: VDE-zertifizierte Bauzäune");
    assert.match(gemischt.message, /Thema: VDE-zertifizierte Bauzäune/);
    assert.match(gemischt.message, /• 2× Betonfuß/);
    assert.match(gemischt.message, /Übergabe: Lieferung, 86744 Hainsfarth/);
    assert.match(gemischt.message, /Notiz: Bitte mit dem VDE-Zaun zusammen\./);
    await seite.close();
  } finally {
    await browser.close();
    server.kill();
  }
});
