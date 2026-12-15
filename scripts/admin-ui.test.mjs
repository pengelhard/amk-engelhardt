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
  assert.match(overlay, /dialog\.editor \.schalt\.ist-an/);
  assert.match(overlay, /dialog\.editor \.schalt\.ist-kauf\.ist-an/);
  assert.match(overlay, /html\.amk-admin-an body \{ overflow-anchor: none; \}/);
  const seiteAdmin = readFileSync(path.join(root, "admin/index.html"), "utf8");
  assert.match(seiteAdmin, /Mehrere auswählen/);
  assert.match(seiteAdmin, /id="kat-tabs"/);
  assert.match(seiteAdmin, /id="editor"/);
  assert.match(seiteAdmin, /img-src 'self' blob:/);
  assert.equal(/img-src[^;]*\bdata:/.test(seiteAdmin), false);
  const maske = readFileSync(path.join(root, "admin/produkt-editor.mjs"), "utf8");
  assert.match(maske, /Nummer vorschlagen/);
  assert.match(maske, /Erweitert: Seitenadresse/);
  assert.match(maske, /Mehrfachbild-Galerie/);
  assert.match(maske, /passeInVierDrei/);
  assert.match(maske, /createObjectURL/);
  assert.match(maske, /addEventListener\("error"/);
  assert.equal(/vorschau:\s*`data:/.test(maske), false);
  assert.match(maske, /foto-leiste/);
  assert.equal(maske.includes("foto-name"), false);
  assert.equal(maske.includes('knoten(doc, "button", "btn foto-btn", "Nach vorn")'), false);
  const bildeditor = readFileSync(path.join(root, "admin/bildeditor.mjs"), "utf8");
  assert.match(bildeditor, /4:3 ist das ideale Bildformat/);
  assert.match(bildeditor, /Andere Formate bleiben möglich und werden mit Rand in 4:3 eingepasst/);
  assert.match(bildeditor, /data-ratio="1\.333"[^>]*>4:3 ideal/);
  assert.match(bildeditor, /data-ratio="0"/);
  assert.match(bildeditor, /data-ratio="1\.777"/);
  assert.match(readFileSync(path.join(root, "admin/admin.js"), "utf8"), /produkt-editor\.mjs/);
  assert.match(readFileSync(path.join(root, "admin/aktion-editor.mjs"), "utf8"), /Angebotspreis/);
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

const FOTO_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC",
  "base64",
);
const FOTO_PNG_2 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAGklEQVR42mP8z8DwHwMdwP8ZGBgYGEYwGgAAmg0E4p0e3wAAAABJRU5ErkJggg==",
  "base64",
);

async function knopfMass(knopf) {
  await knopf.scrollIntoViewIfNeeded();
  const box = await knopf.boundingBox();
  assert.ok(box && box.width >= 44 && box.height >= 44, `Tippfläche zu klein: ${JSON.stringify(box)}`);
}

async function vorhandenesHauptbild(seite) {
  await seite.waitForSelector("#editor[open] .foto-kachel img");
  await bildGeladen(seite, "#editor .foto-kachel img");
  const src = await seite.locator("#editor .foto-kachel img").first().getAttribute("src");
  assert.match(src, /images\/kk\/bauzaun-10075/);
  assert.equal(String(src).startsWith("data:"), false);
  assert.equal(String(src).startsWith("blob:"), false);
  const breite = await seite.locator("#editor .foto-kachel img").first().evaluate((img) => img.naturalWidth);
  assert.ok(breite > 0, `Vorhandenes Hauptbild bleibt leer: ${src}`);
  await bildGeladen(seite, "#live-karte img");
}

async function entwurfFotoSichtbar(seite) {
  await seite.waitForSelector("#editor[open] .foto-kachel img[src^='blob:']");
  await bildGeladen(seite, ".foto-kachel img[src^='blob:']");
  await bildGeladen(seite, "#live-karte img");
  const kachel = seite.locator(".foto-kachel").filter({ has: seite.locator("img[src^='blob:']") }).first();
  await kachel.getByRole("button", { name: "Zuschneiden" }).click();
  await seite.waitForSelector("#bild-editor[open] canvas");
  assert.equal(await seite.locator("#editor-fehler").isHidden(), true);
  await seite.locator("#bild-editor").getByRole("button", { name: "Abbrechen" }).click();
  await seite.waitForFunction(() => !document.getElementById("bild-editor")?.open);
}

async function bildGeladen(seite, selektor, index = 0) {
  await seite.waitForFunction(({ selektor, index }) => {
    const img = document.querySelectorAll(selektor)[index];
    return Boolean(img && img.complete && img.naturalWidth > 0);
  }, { selektor, index });
}

async function schalterSichtbar(seite) {
  await seite.locator(".pkarte .amk-admin-edit").first().click();
  await seite.waitForSelector("#editor[open] #ed-mieten");
  const kaufenVorher = await seite.locator("#ed-kaufen").getAttribute("aria-pressed");
  await seite.locator("#ed-mieten").click();
  await seite.locator("#ed-kaufen").click();
  const stil = await seite.evaluate(() => {
    const mieten = document.getElementById("ed-mieten");
    const kaufen = document.getElementById("ed-kaufen");
    return {
      mieten: mieten.getAttribute("aria-pressed"),
      kaufen: kaufen.getAttribute("aria-pressed"),
      radius: parseFloat(getComputedStyle(mieten).borderRadius),
      hoehe: Math.round(mieten.getBoundingClientRect().height),
      mietenBg: getComputedStyle(mieten).backgroundColor,
      kaufenBg: getComputedStyle(kaufen).backgroundColor,
    };
  });
  assert.equal(stil.mieten, "true");
  assert.equal(stil.kaufen, kaufenVorher === "true" ? "false" : "true");
  assert.ok(stil.hoehe >= 44, `Schalter sind zu niedrig: ${stil.hoehe}`);
  assert.ok(stil.radius >= 16, `Schalter bleiben eckig: ${stil.radius}`);
  assert.notEqual(stil.mietenBg, stil.kaufenBg, "Mieten und Kaufen sind nicht unterscheidbar");
  assert.notEqual(stil.mietenBg, "rgb(239, 239, 239)");
  await seite.locator("#ed-mieten").click();
  assert.equal(await seite.locator("#ed-mieten").getAttribute("aria-pressed"), "false");
  await seite.keyboard.press("Escape");
  const dialog = seite.locator("dialog.amk-admin-dialog");
  if (await dialog.count()) {
    const verwerfen = dialog.getByRole("button", { name: "Änderungen verwerfen" });
    if (await verwerfen.count()) await verwerfen.click();
  }
  await seite.waitForFunction(() => !document.getElementById("editor")?.open);
}

async function scrollOhneSprung(seite) {
  await seite.waitForTimeout(150);
  let y = await seite.evaluate(() => Math.round(window.scrollY));
  let rueck = 0;
  for (let i = 0; i < 28; i += 1) {
    await seite.mouse.wheel(0, 16);
    await seite.waitForTimeout(160);
    const jetzt = await seite.evaluate(() => Math.round(window.scrollY));
    if (jetzt < y - 8) rueck += 1;
    y = jetzt;
  }
  assert.equal(rueck, 0, `Die Seite springt ${rueck} mal beim langsamen Scrollen zurück`);
  assert.ok(y > 300, `Der langsame Scroll kommt nicht voran, Stand ${y}`);
}

async function seitenRichtlinie(seite) {
  return seite.evaluate(() => {
    const meta = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
    return meta ? meta.getAttribute("content") || "" : "";
  });
}

async function zuschnittSichtbar(seite) {
  await seite.waitForFunction(() => {
    const canvas = document.querySelector("#bild-editor[open] canvas");
    if (!canvas || !canvas.dataset.crop) return false;
    const teile = canvas.dataset.crop.split(",").map(Number);
    if (!(teile[2] > 40)) return false;
    const faktor = canvas.width / canvas.getBoundingClientRect().width;
    const x = Math.min(canvas.width - 1, Math.max(0, Math.floor((teile[0] + teile[2] / 2) * faktor)));
    const y = Math.min(canvas.height - 1, Math.max(0, Math.floor((teile[1] + teile[3] / 2) * faktor)));
    const px = canvas.getContext("2d").getImageData(x, y, 1, 1).data;
    return px[0] > 40 || px[1] > 40 || px[2] > 40;
  });
}

async function pruefeVierDrei(seite) {
  const editor = seite.locator("#bild-editor");
  await seite.waitForSelector("#bild-editor[open] canvas");
  const ideal = editor.getByRole("button", { name: "4:3 ideal" });
  assert.equal(await ideal.getAttribute("aria-pressed"), "true");
  assert.equal(await ideal.evaluate((el) => el.classList.contains("ist-an")), true);
  const hinweis = await editor.locator(".bild-editor-hinweis").innerText();
  assert.match(hinweis, /4:3 ist das ideale Bildformat/);
  assert.match(hinweis, /mit Rand in 4:3 eingepasst/);
  for (const name of ["Frei", "1:1", "16:9"]) {
    const knopf = editor.getByRole("button", { name, exact: true });
    assert.equal(await knopf.count(), 1, name);
    assert.equal(await knopf.isEnabled(), true, name);
    assert.equal(await knopf.getAttribute("aria-pressed"), "false", name);
  }
}

async function pruefeSofortGalerie(seite) {
  const editor = seite.locator("#editor");
  const vorher = await editor.locator(".foto-kachel").count();
  await seite.locator("#foto").setInputFiles({
    name: "REHEnergieGbR_Logo.png",
    mimeType: "image/png",
    buffer: FOTO_PNG,
  });
  await editor.locator(".foto-kachel").nth(vorher).waitFor();
  assert.equal(await seite.locator("#bild-editor[open]").count(), 0);
  assert.equal(await editor.getByText("REHEnergieGbR_Logo.png").count(), 0);
  const neu = editor.locator(".foto-kachel").nth(vorher);
  await neu.scrollIntoViewIfNeeded();
  const srcNeu = await neu.locator("img").getAttribute("src");
  assert.match(srcNeu, /^blob:/);
  await bildGeladen(seite, ".foto-kachel img", vorher);
  const texte = await editor.locator(".foto-kachel button").evaluateAll((liste) => liste.map((el) => el.textContent.trim()));
  assert.equal(texte.includes("Nach vorn"), false);
  assert.equal(texte.includes("Nach hinten"), false);
  if (vorher === 0) {
    assert.match(await neu.locator(".foto-haupt").innerText(), /Hauptbild/);
    assert.equal(await neu.locator(".foto-leiste").count(), 0);
    assert.equal(await seite.locator("#live-karte img").getAttribute("src"), srcNeu);
    await bildGeladen(seite, "#live-karte img");
  } else {
    const namen = await neu.locator(".foto-leiste button").evaluateAll((liste) => liste.map((el) => el.getAttribute("aria-label") || el.textContent.trim()));
    assert.deepEqual(namen, ["Nach vorn", "Als Hauptbild"]);
    assert.equal(await neu.locator(".foto-pfeil").innerText(), "←");
    const gruppen = await neu.evaluate((el) => [...el.querySelectorAll(".foto-leiste, .foto-werkzeug")].map((k) => k.className));
    assert.deepEqual(gruppen, ["foto-leiste", "foto-werkzeug"]);
    const erste = editor.locator(".foto-kachel").first();
    assert.equal(await erste.getByRole("button", { name: "Nach vorn" }).count(), 0);
    assert.equal(await erste.getByRole("button", { name: "Als Hauptbild" }).count(), 0);
    assert.equal(await erste.getByRole("button", { name: "Nach hinten" }).count(), 1);
    await knopfMass(neu.getByRole("button", { name: "Nach vorn" }));
    await knopfMass(erste.getByRole("button", { name: "Nach hinten" }));
    const srcVorher = await seite.locator("#live-karte img").getAttribute("src");
    await neu.getByRole("button", { name: "Als Hauptbild" }).click();
    assert.equal(await editor.locator(".foto-kachel img").first().getAttribute("src"), srcNeu);
    assert.equal(await seite.locator("#live-karte img").getAttribute("src"), srcNeu);
    assert.match(await editor.locator(".foto-haupt").first().innerText(), /Hauptbild/);
    await editor.locator(".foto-kachel").first().getByRole("button", { name: "Nach hinten" }).click();
    assert.equal(await seite.locator("#live-karte img").getAttribute("src"), srcVorher);
    await editor.locator(".foto-kachel").nth(1).getByRole("button", { name: "Nach vorn" }).click();
    assert.equal(await editor.locator(".foto-kachel img").first().getAttribute("src"), srcNeu);
    assert.equal(await seite.locator("#live-karte img").getAttribute("src"), srcNeu);
    await bildGeladen(seite, "#live-karte img");
  }
  const ersteJetzt = editor.locator(".foto-kachel").first();
  const werkzeug = await ersteJetzt.locator(".foto-werkzeug button").evaluateAll((liste) => liste.map((el) => el.textContent.trim()));
  assert.deepEqual(werkzeug, ["Zuschneiden", "Löschen"]);
  await knopfMass(ersteJetzt.getByRole("button", { name: "Zuschneiden" }));
  await knopfMass(ersteJetzt.getByRole("button", { name: "Löschen" }));
  const csp = await seitenRichtlinie(seite);
  if (csp) {
    assert.match(csp, /img-src 'self' blob:/);
    assert.equal(/img-src[^;]*\bdata:/.test(csp), false);
  }
  await ersteJetzt.getByRole("button", { name: "Zuschneiden" }).click();
  await pruefeVierDrei(seite);
  await zuschnittSichtbar(seite);
  await seite.locator("#bild-editor").getByRole("button", { name: "Zuschnitt übernehmen" }).click();
  await seite.waitForFunction(() => !document.getElementById("bild-editor")?.open);
  await bildGeladen(seite, ".foto-kachel img");
  await editor.locator(".foto-kachel").first().getByRole("button", { name: "Zuschneiden" }).click();
  await seite.waitForSelector("#bild-editor[open] canvas");
  await zuschnittSichtbar(seite);
  await seite.locator("#bild-editor").getByRole("button", { name: "Abbrechen" }).click();
  await seite.waitForFunction(() => !document.getElementById("bild-editor")?.open);
  await bildGeladen(seite, ".foto-kachel img");
  assert.equal(await editor.locator(".foto-kachel").count(), vorher + 1);
  assert.equal(await editor.locator(".foto-kachel img").first().getAttribute("src") !== "", true);
}

const chrome = chromePfad();
const playwrightPkg = ["/tmp/pw/node_modules/playwright-core/package.json", path.join(root, "node_modules/playwright-core/package.json")].find((file) => existsSync(file));
const skip = !chrome || !playwrightPkg || !existsSync(path.join(root, "dist/admin/index.html"))
  ? "Chrome, Playwright oder dist fehlt"
  : false;

test("Schaltzentrale und Admin-Leiste überdecken Kopf und Tabbar nicht", { skip, timeout: 240000 }, async () => {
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
      if ([1440, 390, 360].includes(viewport.width)) {
        if (await seite.locator(".produkt-panel.ist-offen").count()) {
          await seite.keyboard.press("Escape");
          await seite.waitForFunction(() => !document.querySelector(".produkt-panel.ist-offen"));
        }
        if (await seite.locator(".amk-admin-menu").isVisible()) await seite.locator(".amk-admin-mehr").click();
        await seite.locator(".amk-admin-mehr").click();
        await seite.waitForSelector(".amk-admin-menu:not([hidden])");
        const menu = await seite.locator(".amk-admin-menu").boundingBox();
        const bar = await seite.locator(".amk-admin-leiste").boundingBox();
        assert.ok(menu && menu.height > 20, "Menü unsichtbar");
        if (viewport.width <= 720) {
          assert.ok(menu.y + menu.height <= bar.y + 4, `Menü öffnet nicht nach oben: ${menu.y + menu.height} / ${bar.y}`);
        }
        await seite.locator(".amk-admin-mehr").click();
        await seite.waitForSelector(".amk-admin-menu", { state: "hidden" });
        await seite.locator(".amk-admin-mehr").click();
        await seite.locator(".amk-admin-punkt").click();
        await seite.waitForSelector(".amk-admin-menu", { state: "hidden" });
        await seite.locator(".amk-admin-mehr").click();
        await seite.keyboard.press("Escape");
        await seite.waitForSelector(".amk-admin-menu", { state: "hidden" });
        assert.equal(await seite.getByRole("link", { name: "Kategorien anpassen" }).count(), 0);
        assert.equal(await seite.locator(".amk-admin-kat").count(), 0);
        assert.equal(await seite.getByRole("button", { name: "Kategorien bearbeiten" }).count(), 0);
        assert.equal(await seite.getByRole("link", { name: "Kategorien bearbeiten" }).count(), 0);
        assert.equal(await seite.locator(".kat-kachel .amk-admin-edit, .katalog-abschnitt-titel .amk-admin-edit").count(), 0);
        await seite.evaluate(() => {
          localStorage.removeItem("amk-admin-entwurf");
          localStorage.removeItem("amk-admin-stufe2");
          sessionStorage.removeItem("amk-admin-stufe2-bilder");
        });
        await seite.locator(".pkarte .amk-admin-edit").first().click();
        await seite.waitForSelector("#editor[open] #ed-text");
        assert.equal(seite.url().includes("/admin/"), false);
        const felder = await seite.locator("#editor .editor-scroll").evaluate((el) => ({
          overflow: getComputedStyle(el).overflowY,
          scroll: el.scrollHeight,
          client: el.clientHeight,
          text: Boolean(el.querySelector("#ed-text")),
          technik: Boolean(el.querySelector("#ed-technik")),
          zubehoer: Boolean(el.querySelector("#ed-zubehoer")),
          galerie: Boolean(el.querySelector("#foto-liste")),
          datei: Boolean(el.querySelector("#foto")) && !el.querySelector("#foto").disabled,
        }));
        assert.ok(felder.overflow === "auto" || felder.overflow === "scroll", felder.overflow);
        assert.ok(felder.scroll > felder.client, `Maske scrollt nicht: ${JSON.stringify(felder)}`);
        assert.equal(felder.text && felder.technik && felder.zubehoer && felder.galerie && felder.datei, true);
        await seite.locator("#ed-technik").scrollIntoViewIfNeeded();
        const nameVorher = await seite.locator("#ed-name").inputValue();
        await seite.locator("#ed-name").fill(`${nameVorher} Test`);
        await seite.locator("#editor").getByRole("button", { name: "In den Entwurf", exact: true }).click();
        await seite.waitForSelector(".amk-admin-toast");
        assert.match(await seite.locator(".amk-admin-toast").innerText(), /Im Entwurf gespeichert/);
        assert.match(await seite.locator(".amk-admin-leiste").evaluate((el) => el.textContent), /1 Änderung/);
        assert.match(await seite.evaluate(() => localStorage.getItem("amk-admin-stufe2") || ""), /Test/);
        assert.equal(await seite.locator("#editor[open]").count(), 0);
        assert.equal(seite.url().includes("/admin/"), false);
        await seite.getByRole("button", { name: "Veröffentlichen", exact: true }).click();
        await seite.waitForSelector("dialog.amk-admin-dialog[open]");
        assert.match(await seite.locator("dialog.amk-admin-dialog h2").innerText(), /Veröffentlichen/);
        assert.ok((await seite.locator("dialog.amk-admin-dialog li").count()) >= 1);
        await seite.locator("dialog.amk-admin-dialog").getByRole("button", { name: "Abbrechen" }).click();
        await seite.locator(".pkarte-link").first().click();
        await seite.waitForSelector(".produkt-panel-kopf .amk-admin-edit");
        await seite.locator(".produkt-panel-kopf .amk-admin-edit").click();
        await seite.waitForSelector("#editor[open] #ed-zubehoer-suche");
        await seite.locator("#ed-zubehoer-suche").scrollIntoViewIfNeeded();
        assert.equal(await seite.locator("#ed-zubehoer-suche").isVisible(), true);
        assert.equal(seite.url().includes("/admin/"), false);
        await seite.locator("#editor-abbrechen").click();
        await seite.waitForFunction(() => !document.getElementById("editor")?.open);
        if (await seite.locator(".produkt-panel.ist-offen").count()) {
          await seite.keyboard.press("Escape");
          await seite.waitForFunction(() => !document.querySelector(".produkt-panel.ist-offen"));
        }
        await seite.locator(".pkarte .amk-admin-edit").first().click();
        await seite.waitForSelector("#editor[open] #foto");
        await pruefeSofortGalerie(seite);
        await seite.locator("#editor-abbrechen").click();
        await seite.locator("dialog.amk-admin-dialog").getByRole("button", { name: "Änderungen verwerfen" }).click();
        await seite.waitForFunction(() => !document.getElementById("editor")?.open);
        await seite.goto(`${base}/?admin=1`, { waitUntil: "domcontentloaded" });
        await seite.waitForSelector(".amk-admin-leiste");
        await seite.waitForSelector("[data-aktuelles] article.tile");
        await seite.waitForTimeout(120);
        assert.equal(await seite.locator("[data-aktuelles] .amk-admin-edit").count(), 0);
        assert.equal(await seite.locator("#aktion-editor").count(), 0);
        assert.equal(await seite.getByRole("link", { name: "Kategorien anpassen" }).count(), 0);
      }
      await seite.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});

test("Bildeditor, Kategorien, Drawer und Galerie", { skip, timeout: 180000 }, async () => {
  const { chromium } = createRequire(playwrightPkg)("playwright-core");
  const port = 8943;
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
    async function routeAdmin(route) {
      const url = route.request().url();
      if (url.includes("/api/admin/me")) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ authenticated: true, user: { id: "michael", name: "Michael Engelhardt", role: "redaktion" } }),
        });
        return;
      }
      if (url.includes("/api/admin/produkt")) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            produkt: {
              slug: "probe",
              name: "Probe",
              bilder: [{ pfad: "images/kk/bauzaun-10075.webp", alt: "Probe", breite: 1200, hoehe: 900, klein: "images/kk/bauzaun-10075-640.webp" }],
            },
          }),
        });
        return;
      }
      await route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    }
    async function seiteMit(viewport) {
      const fenster = await browser.newContext({ viewport, hasTouch: true });
      const seite = await fenster.newPage();
      await seite.route("**/api/admin/**", routeAdmin);
      return seite;
    }
    async function seiteImGleichenFenster(vorlage, viewport) {
      const seite = await vorlage.context().newPage();
      await seite.setViewportSize(viewport);
      await seite.route("**/api/admin/**", routeAdmin);
      return seite;
    }

    const mobil = await seiteMit({ width: 390, height: 844 });
    await mobil.goto(`${base}/mieten/?admin=1`, { waitUntil: "domcontentloaded" });
    await mobil.waitForSelector(".pkarte .amk-admin-edit");
    const rot = await mobil.locator(".pkarte .amk-admin-edit").first().evaluate((el) => {
      const stil = getComputedStyle(el);
      return { hintergrund: stil.backgroundColor, schrift: stil.color, icon: getComputedStyle(el, "::before").content };
    });
    assert.equal(rot.hintergrund, "rgb(198, 40, 40)");
    assert.equal(rot.schrift, "rgb(255, 255, 255)");
    assert.match(rot.icon, /✎/);
    assert.ok(kontrast("#c62828", "#ffffff") >= 5);
    await mobil.locator(".pkarte .amk-admin-edit").first().click();
    await mobil.waitForSelector("#editor[open] .editor-scroll");
    assert.equal(mobil.url().includes("/admin/"), false);
    const masse = await mobil.evaluate(() => {
      const scroll = document.querySelector("#editor .editor-scroll");
      return { sh: scroll.scrollHeight, ch: scroll.clientHeight };
    });
    assert.ok(masse.sh > masse.ch, `Maske scrollt nicht: ${masse.sh} / ${masse.ch}`);
    const fuss = await mobil.locator("#editor .editor-fuss").boundingBox();
    assert.ok(fuss && fuss.y + fuss.height <= 844 + 2, `Fußleiste abgeschnitten: ${fuss && fuss.y + fuss.height}`);
    await mobil.locator("#editor").getByRole("button", { name: "In den Entwurf", exact: true }).click({ trial: true });
    await mobil.keyboard.press("Escape");
    await mobil.waitForFunction(() => !document.getElementById("editor")?.open);
    await mobil.close();

    const schmal = await seiteMit({ width: 360, height: 800 });
    await schmal.goto(`${base}/mieten/?admin=1`, { waitUntil: "domcontentloaded" });
    await schmal.waitForSelector(".pkarte .amk-admin-edit");
    await schmal.locator(".pkarte .amk-admin-edit").first().click();
    await schmal.waitForSelector("#editor[open] .editor-scroll");
    assert.equal(schmal.url().includes("/admin/"), false);
    const masseSchmal = await schmal.evaluate(() => {
      const scroll = document.querySelector("#editor .editor-scroll");
      return { sh: scroll.scrollHeight, ch: scroll.clientHeight };
    });
    assert.ok(masseSchmal.sh > masseSchmal.ch, `Maske 360 scrollt nicht: ${masseSchmal.sh} / ${masseSchmal.ch}`);
    const fussSchmal = await schmal.locator("#editor .editor-fuss").boundingBox();
    assert.ok(fussSchmal && fussSchmal.y + fussSchmal.height <= 800 + 2, `Fußleiste 360 abgeschnitten`);
    await schmal.locator("#editor").getByRole("button", { name: "In den Entwurf", exact: true }).click({ trial: true });
    await schmal.keyboard.press("Escape");
    await schmal.waitForFunction(() => !document.getElementById("editor")?.open);
    await schmal.goto(`${base}/admin/`, { waitUntil: "domcontentloaded" });
    await schmal.waitForSelector("#liste .zeile");
    await schmal.getByRole("tab", { name: "Kategorien" }).click();
    await schmal.waitForSelector(".kat-zeile");
    const griffStil = await schmal.locator(".kat-griff").first().evaluate((el) => getComputedStyle(el).touchAction);
    assert.equal(griffStil, "none");
    assert.equal(await schmal.locator(".kat-kopf .btn", { hasText: "+ Neu" }).count() > 0, true);
    const kasten = await schmal.locator(".kat-zeile").first().evaluate((el) => {
      const kinder = [...el.children].map((kind) => kind.getBoundingClientRect());
      const parent = el.getBoundingClientRect();
      let ueber = false;
      kinder.forEach((rect, index) => {
        if (rect.right > parent.right + 1 || rect.left < parent.left - 1) ueber = true;
        kinder.slice(index + 1).forEach((andere) => {
          if (rect.left < andere.right - 1 && rect.right > andere.left + 1 && rect.top < andere.bottom - 1 && rect.bottom > andere.top + 1) ueber = true;
        });
      });
      return ueber;
    });
    assert.equal(kasten, false);
    const listen = schmal.locator(".kat-liste");
    let liste = listen.first();
    for (let i = 0; i < await listen.count(); i += 1) {
      if (await listen.nth(i).locator(".kat-zeile").count() >= 2) {
        liste = listen.nth(i);
        break;
      }
    }
    const vorher = await liste.locator(".kat-name").allInnerTexts();
    const griff = await liste.locator(".kat-griff").first().boundingBox();
    const ziel = await liste.locator(".kat-zeile").nth(1).boundingBox();
    await schmal.mouse.move(griff.x + 12, griff.y + 12);
    await schmal.mouse.down();
    await schmal.mouse.move(ziel.x + 30, ziel.y + ziel.height - 2, { steps: 10 });
    await schmal.mouse.up();
    await schmal.waitForTimeout(50);
    const nach = await liste.locator(".kat-name").allInnerTexts();
    assert.notDeepEqual(nach, vorher);
    await schmal.close();

    const desktop = await seiteMit({ width: 1440, height: 900 });
    await desktop.goto(`${base}/admin/`, { waitUntil: "domcontentloaded" });
    await desktop.waitForSelector("#neu-produkt");
    await desktop.locator("#neu-produkt").click();
    await desktop.waitForSelector("#editor[open] #foto");
    await desktop.locator("#ed-name").fill("Hofzaun Probe");
    await desktop.locator("#ed-slug").evaluate(async (feld) => {
      const start = Date.now();
      while (Date.now() - start < 3000) {
        if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(feld.value)) return;
        await new Promise((warten) => setTimeout(warten, 30));
      }
      throw new Error("Slug bleibt leer");
    });
    await desktop.locator("#foto").setInputFiles({ name: "REHEnergieGbR_Logo.png", mimeType: "image/png", buffer: FOTO_PNG });
    await desktop.locator(".foto-kachel").waitFor();
    assert.equal(await desktop.locator("#bild-editor[open]").count(), 0);
    assert.equal(await desktop.locator("#editor").getByText("REHEnergieGbR_Logo.png").count(), 0);
    assert.match(await desktop.locator(".foto-haupt").first().innerText(), /Hauptbild/);
    const ersteSrc = await desktop.locator(".foto-kachel img").first().getAttribute("src");
    assert.match(ersteSrc, /^blob:/);
    await bildGeladen(desktop, ".foto-kachel img");
    assert.equal(await desktop.locator("#live-karte img").getAttribute("src"), ersteSrc);
    await bildGeladen(desktop, "#live-karte img");
    const csp = await seitenRichtlinie(desktop);
    assert.match(csp, /img-src 'self' blob:/);
    assert.equal(/img-src[^;]*\bdata:/.test(csp), false);
    assert.equal(await desktop.locator(".foto-kachel .foto-leiste").count(), 0);
    assert.deepEqual(
      await desktop.locator(".foto-werkzeug button").evaluateAll((liste) => liste.map((el) => el.textContent.trim())),
      ["Zuschneiden", "Löschen"],
    );
    await desktop.getByRole("button", { name: "Zuschneiden" }).click();
    await pruefeVierDrei(desktop);
    await desktop.waitForSelector("#bild-editor[open] canvas");
    await desktop.locator("#bild-editor canvas").evaluate(async (canvas) => {
      const start = Date.now();
      while (Date.now() - start < 3000) {
        const breite = Number((canvas.dataset.crop || "0,0,0,0").split(",")[2]);
        if (breite > 40) return;
        await new Promise((warten) => setTimeout(warten, 30));
      }
      throw new Error("Zuschnitt-Rahmen bleibt leer");
    });
    const vor = await desktop.locator("#bild-editor canvas").getAttribute("data-crop");
    assert.match(vor, /^\d+,\d+,\d+,\d+$/);
    const teile = vor.split(",").map(Number);
    const canvasBox = await desktop.locator("#bild-editor canvas").boundingBox();
    await desktop.mouse.move(canvasBox.x + teile[0] + teile[2], canvasBox.y + teile[1] + teile[3]);
    await desktop.mouse.down();
    await desktop.mouse.move(canvasBox.x + teile[0] + teile[2] - 40, canvasBox.y + teile[1] + teile[3] - 30, { steps: 6 });
    await desktop.mouse.up();
    const nachCrop = await desktop.locator("#bild-editor canvas").getAttribute("data-crop");
    assert.notEqual(nachCrop, vor);
    await desktop.getByRole("button", { name: "90° rechts" }).click();
    assert.equal(await desktop.locator("#bild-editor").getAttribute("data-drehung"), "90");
    await desktop.getByRole("button", { name: "Zuschnitt übernehmen" }).click();
    await desktop.waitForFunction(() => !document.getElementById("bild-editor")?.open);
    await desktop.waitForSelector(".foto-kachel");
    assert.match(await desktop.locator(".foto-haupt").first().innerText(), /Hauptbild/);
    const nachSchnitt = await desktop.locator(".foto-kachel img").first().getAttribute("src");
    assert.match(nachSchnitt, /^blob:/);
    await bildGeladen(desktop, ".foto-kachel img");
    await desktop.waitForFunction(() => {
      const galerie = document.querySelector(".foto-kachel img");
      const live = document.querySelector("#live-karte img");
      return Boolean(galerie && live && galerie.naturalWidth > 0 && live.naturalWidth > 0 && galerie.src === live.src);
    });
    await desktop.getByRole("button", { name: "Zuschneiden" }).click();
    await desktop.waitForSelector("#bild-editor[open] canvas");
    await zuschnittSichtbar(desktop);
    await desktop.locator("#bild-editor").getByRole("button", { name: "Abbrechen" }).click();
    await desktop.waitForFunction(() => !document.getElementById("bild-editor")?.open);
    await bildGeladen(desktop, ".foto-kachel img");
    await desktop.locator("#foto").setInputFiles({ name: "hof-2.png", mimeType: "image/png", buffer: FOTO_PNG_2 });
    await desktop.locator(".foto-kachel").nth(1).waitFor();
    assert.equal(await desktop.locator("#bild-editor[open]").count(), 0);
    const zweites = await desktop.locator(".foto-kachel img").nth(1).getAttribute("src");
    const ersteJetzt = await desktop.locator(".foto-kachel img").first().getAttribute("src");
    const liveJetzt = await desktop.locator("#live-karte img").getAttribute("src");
    assert.notEqual(zweites, ersteJetzt);
    assert.equal(liveJetzt, ersteJetzt, `Vorschau folgt nicht dem ersten Foto (alt gleich ${ersteJetzt === nachSchnitt}, live ist zweites ${liveJetzt === zweites})`);
    assert.deepEqual(
      await desktop.locator(".foto-kachel").nth(1).locator(".foto-leiste button").evaluateAll((liste) => liste.map((el) => el.getAttribute("aria-label") || el.textContent.trim())),
      ["Nach vorn", "Als Hauptbild"],
    );
    await desktop.locator(".foto-kachel").nth(1).getByRole("button", { name: "Als Hauptbild" }).click();
    assert.equal(await desktop.locator(".foto-kachel img").first().getAttribute("src"), zweites);
    assert.equal(await desktop.locator("#live-karte img").getAttribute("src"), zweites);
    assert.match(await desktop.locator(".foto-haupt").first().innerText(), /Hauptbild/);
    assert.equal(await desktop.locator(".foto-kachel").count(), 2);
    await desktop.locator(".foto-kachel").first().getByRole("button", { name: "Nach hinten" }).click();
    const liveNachHinten = await desktop.locator("#live-karte img").getAttribute("src");
    const ersteNachHinten = await desktop.locator(".foto-kachel img").first().getAttribute("src");
    assert.equal(liveNachHinten, ersteNachHinten, "Vorschau nach Nach hinten");
    assert.notEqual(liveNachHinten, zweites, "Nach hinten lässt das Hauptbild unverändert");
    await desktop.locator(".foto-kachel").nth(1).getByRole("button", { name: "Nach vorn" }).click();
    assert.equal(await desktop.locator("#live-karte img").getAttribute("src"), zweites);
    await desktop.locator("#foto").setInputFiles({ name: "hof-3.png", mimeType: "image/png", buffer: FOTO_PNG });
    await desktop.locator(".foto-kachel").nth(2).waitFor();
    assert.deepEqual(
      await desktop.locator(".foto-kachel").nth(1).locator(".foto-leiste button").evaluateAll((liste) => liste.map((el) => el.getAttribute("aria-label") || el.textContent.trim())),
      ["Nach vorn", "Nach hinten", "Als Hauptbild"],
    );
    await knopfMass(desktop.locator(".foto-kachel").nth(1).getByRole("button", { name: "Nach vorn" }));
    await knopfMass(desktop.locator(".foto-kachel").nth(1).getByRole("button", { name: "Nach hinten" }));
    await knopfMass(desktop.locator(".foto-kachel").nth(1).getByRole("button", { name: "Als Hauptbild" }));
    await desktop.getByRole("button", { name: "Löschen" }).first().click();
    await desktop.locator(".foto-kachel").nth(2).waitFor({ state: "detached" });
    await desktop.close();

    for (const viewport of [{ width: 390, height: 844 }, { width: 360, height: 800 }]) {
      const seite = await seiteMit(viewport);
      await seite.goto(`${base}/admin/`, { waitUntil: "domcontentloaded" });
      await seite.waitForSelector("#liste .zeile");
      await seite.locator("#liste .zeile").first().getByRole("button", { name: "Bearbeiten" }).click();
      await seite.waitForSelector("#editor[open] #foto");
      await pruefeSofortGalerie(seite);
      await seite.close();
    }

    const erneut = await seiteMit({ width: 1440, height: 900 });
    await erneut.goto(`${base}/admin/`, { waitUntil: "domcontentloaded" });
    await erneut.waitForSelector("#liste .zeile");
    const slug = await erneut.locator("#liste .zeile").first().getAttribute("data-slug");
    await erneut.locator("#liste .zeile").first().getByRole("button", { name: "Bearbeiten" }).click();
    await erneut.waitForSelector("#editor[open] #foto");
    await vorhandenesHauptbild(erneut);
    await erneut.locator("#foto").setInputFiles({ name: "entwurf.png", mimeType: "image/png", buffer: FOTO_PNG });
    await erneut.locator(".foto-kachel").nth(1).waitFor();
    await erneut.locator(".foto-kachel").nth(1).getByRole("button", { name: "Als Hauptbild" }).click();
    await bildGeladen(erneut, ".foto-kachel img");
    await bildGeladen(erneut, "#live-karte img");
    await erneut.locator("#editor").getByRole("button", { name: "In den Entwurf", exact: true }).click();
    await erneut.waitForFunction(() => !document.getElementById("editor")?.open);
    await erneut.reload({ waitUntil: "domcontentloaded" });
    await erneut.waitForSelector(`#liste .zeile[data-slug="${slug}"]`);
    await erneut.locator(`#liste .zeile[data-slug="${slug}"]`).getByRole("button", { name: "Bearbeiten" }).click();
    await erneut.waitForSelector("#editor[open] .foto-kachel img");
    const entwurfBild = erneut.locator(".foto-kachel img[src^='blob:']").first();
    await entwurfBild.waitFor();
    assert.match(await entwurfBild.getAttribute("src"), /^blob:/);
    await bildGeladen(erneut, ".foto-kachel img[src^='blob:']");
    await bildGeladen(erneut, "#live-karte img");
    const entwurfKachel = erneut.locator(".foto-kachel").filter({ has: erneut.locator("img[src^='blob:']") }).first();
    await entwurfKachel.getByRole("button", { name: "Zuschneiden" }).click();
    await erneut.waitForSelector("#bild-editor[open] canvas");
    assert.equal(await erneut.locator("#editor-fehler").isHidden(), true);
    await erneut.locator("#bild-editor").getByRole("button", { name: "Abbrechen" }).click();
    await erneut.waitForFunction(() => !document.getElementById("bild-editor")?.open);
    const abgelegt = await erneut.evaluate(() => ({
      lokal: localStorage.getItem("amk-admin-stufe2-bilder") || "",
      sitzung: sessionStorage.getItem("amk-admin-stufe2-bilder"),
    }));
    assert.ok(abgelegt.lokal.length > 20);
    assert.equal(abgelegt.sitzung, null);
    await erneut.evaluate(() => {
      sessionStorage.setItem("amk-admin-stufe2-bilder", localStorage.getItem("amk-admin-stufe2-bilder"));
      localStorage.removeItem("amk-admin-stufe2-bilder");
    });
    await erneut.reload({ waitUntil: "domcontentloaded" });
    await erneut.waitForSelector(`#liste .zeile[data-slug="${slug}"]`);
    await erneut.locator(`#liste .zeile[data-slug="${slug}"]`).getByRole("button", { name: "Bearbeiten" }).click();
    await entwurfFotoSichtbar(erneut);
    const uebernommen = await erneut.evaluate(() => ({
      lokal: localStorage.getItem("amk-admin-stufe2-bilder") || "",
      sitzung: sessionStorage.getItem("amk-admin-stufe2-bilder"),
    }));
    assert.ok(uebernommen.lokal.length > 20);
    assert.equal(uebernommen.sitzung, null);
    const anderer = await seiteImGleichenFenster(erneut, { width: 1440, height: 900 });
    await anderer.goto(`${base}/admin/`, { waitUntil: "domcontentloaded" });
    await anderer.waitForSelector(`#liste .zeile[data-slug="${slug}"]`);
    await anderer.locator(`#liste .zeile[data-slug="${slug}"]`).getByRole("button", { name: "Bearbeiten" }).click();
    await entwurfFotoSichtbar(anderer);
    await anderer.reload({ waitUntil: "domcontentloaded" });
    await anderer.waitForSelector(`#liste .zeile[data-slug="${slug}"]`);
    await anderer.locator(`#liste .zeile[data-slug="${slug}"]`).getByRole("button", { name: "Bearbeiten" }).click();
    await entwurfFotoSichtbar(anderer);
    await anderer.evaluate(() => localStorage.removeItem("amk-admin-stufe2-bilder"));
    await anderer.reload({ waitUntil: "domcontentloaded" });
    await anderer.locator(`#liste .zeile[data-slug="${slug}"]`).getByRole("button", { name: "Bearbeiten" }).click();
    await anderer.waitForSelector("#editor[open] .foto-kachel img");
    assert.equal(await anderer.locator("#editor .foto-fehlt").count(), 0);
    await bildGeladen(anderer, "#editor .foto-kachel img");
    await bildGeladen(anderer, "#live-karte img");
    assert.match(await anderer.locator("#editor .foto-kachel img").first().getAttribute("src"), /images\/kk\/bauzaun-10075/);
    await anderer.close();

    async function toterEntwurf(seite, ziel) {
      await seite.route("**/api/admin/produkt**", (route) => route.fulfill({
        status: 404,
        contentType: "application/json",
        body: "{}",
      }));
      await seite.goto(ziel, { waitUntil: "domcontentloaded" });
      await seite.evaluate(() => {
        const stufe = JSON.parse(localStorage.getItem("amk-admin-stufe2") || "{}");
        stufe.felder = stufe.felder || {};
        stufe.neu = stufe.neu || {};
        stufe.felder["bauzaun-10075-1"] = Object.assign({}, stufe.felder["bauzaun-10075-1"] || {}, {
          bilder: [{ pfad: "images/produkte/nur-entwurf-weg.webp", alt: "Entwurf", breite: 1200, hoehe: 900 }],
        });
        localStorage.setItem("amk-admin-stufe2", JSON.stringify(stufe));
      });
      await seite.reload({ waitUntil: "domcontentloaded" });
    }
    const luecke = await seiteMit({ width: 1440, height: 900 });
    await toterEntwurf(luecke, `${base}/admin/`);
    await luecke.waitForSelector("#suche");
    await luecke.locator("#suche").fill("10075.1");
    await luecke.locator('#liste .zeile[data-slug="bauzaun-10075-1"]').getByRole("button", { name: "Bearbeiten" }).click();
    await luecke.waitForSelector("#editor[open] .foto-kachel img");
    assert.equal(await luecke.locator("#editor .foto-fehlt").count(), 0);
    assert.match(await luecke.locator("#editor-fehler").innerText(), /volle Produktdatei/);
    const pfade = await luecke.locator("#editor .foto-kachel img").evaluateAll((liste) => liste.map((img) => img.getAttribute("src")));
    assert.ok(pfade.some((src) => src.includes("images/kk/bauzaun-10075-1.webp")));
    assert.ok(pfade.some((src) => src.includes("images/produkte/bauzaun-10075-1-kk-1.webp")));
    await bildGeladen(luecke, "#editor .foto-kachel img", 0);
    await bildGeladen(luecke, "#editor .foto-kachel img", 1);
    await bildGeladen(luecke, "#live-karte img");
    await luecke.close();

    const lueckeWeb = await seiteMit({ width: 390, height: 844 });
    await toterEntwurf(lueckeWeb, `${base}/produkt/bauzaun-10075-1/?admin=1`);
    await lueckeWeb.locator("body.ist-produkt h1 .amk-admin-edit, body.ist-produkt .amk-admin-edit").first().click();
    await lueckeWeb.waitForSelector("#editor[open] .foto-kachel img");
    assert.equal(await lueckeWeb.locator("#editor .foto-fehlt").count(), 0);
    const webPfade = await lueckeWeb.locator("#editor .foto-kachel img").evaluateAll((liste) => liste.map((img) => img.getAttribute("src")));
    assert.ok(webPfade.some((src) => src.includes("images/kk/bauzaun-10075-1.webp")));
    assert.ok(webPfade.some((src) => src.includes("images/produkte/bauzaun-10075-1-kk-1.webp")));
    await bildGeladen(lueckeWeb, "#live-karte img");
    await lueckeWeb.close();

    const geloescht = await seiteMit({ width: 1440, height: 900 });
    await geloescht.route("**/api/admin/produkt**", (route) => route.fulfill({
      status: 404,
      contentType: "application/json",
      body: "{}",
    }));
    await geloescht.goto(`${base}/admin/`, { waitUntil: "domcontentloaded" });
    await geloescht.waitForSelector("#suche");
    await geloescht.locator("#suche").fill("10075.1");
    await geloescht.locator('#liste .zeile[data-slug="bauzaun-10075-1"]').getByRole("button", { name: "Bearbeiten" }).click();
    await geloescht.locator("#editor[open] .foto-kachel").nth(1).waitFor();
    await geloescht.locator("#editor .foto-kachel").nth(1).getByRole("button", { name: "Löschen" }).click();
    await geloescht.locator("#editor").getByRole("button", { name: "In den Entwurf", exact: true }).click();
    await geloescht.waitForFunction(() => !document.getElementById("editor")?.open);
    await geloescht.reload({ waitUntil: "domcontentloaded" });
    await geloescht.waitForSelector("#suche");
    await geloescht.locator("#suche").fill("10075.1");
    await geloescht.locator('#liste .zeile[data-slug="bauzaun-10075-1"]').getByRole("button", { name: "Bearbeiten" }).click();
    await geloescht.waitForSelector("#editor[open] .foto-kachel img");
    const nachLoeschen = await geloescht.locator("#editor .foto-kachel img").evaluateAll((liste) => liste.map((img) => img.getAttribute("src")));
    assert.equal(nachLoeschen.length, 1);
    assert.match(nachLoeschen[0], /images\/kk\/bauzaun-10075-1\.webp/);
    assert.equal(nachLoeschen.some((src) => src.includes("bauzaun-10075-1-kk-1")), false);
    assert.equal(await geloescht.locator("#editor .foto-fehlt").count(), 0);
    await geloescht.close();
    await erneut.close();
    const website = await seiteMit({ width: 1440, height: 900 });
    await website.goto(`${base}/mieten/?admin=1`, { waitUntil: "domcontentloaded" });
    await website.waitForSelector(".pkarte .amk-admin-edit");
    const produktHref = await website.locator(".pkarte a[href*='produkt/']").first().getAttribute("href");
    await website.locator(".pkarte").first().locator(".amk-admin-edit").click();
    await website.waitForSelector("#editor[open] #foto");
    await vorhandenesHauptbild(website);
    await website.locator("#foto").setInputFiles({ name: "entwurf-web.png", mimeType: "image/png", buffer: FOTO_PNG });
    await website.locator(".foto-kachel").nth(1).waitFor();
    await website.locator(".foto-kachel").nth(1).getByRole("button", { name: "Als Hauptbild" }).click();
    await bildGeladen(website, ".foto-kachel img");
    await website.locator("#editor").getByRole("button", { name: "In den Entwurf", exact: true }).click();
    await website.waitForFunction(() => !document.getElementById("editor")?.open);
    await website.reload({ waitUntil: "domcontentloaded" });
    await website.waitForSelector(".pkarte .amk-admin-edit");
    await website.locator(`.pkarte:has(a[href="${produktHref}"]) .amk-admin-edit`).click();
    await website.waitForSelector("#editor[open] .foto-kachel img");
    await entwurfFotoSichtbar(website);
    const webSpeicher = await website.evaluate(() => sessionStorage.getItem("amk-admin-stufe2-bilder"));
    assert.equal(webSpeicher, null);
    const webAnderer = await seiteImGleichenFenster(website, { width: 390, height: 844 });
    await webAnderer.goto(`${base}/mieten/?admin=1`, { waitUntil: "domcontentloaded" });
    await webAnderer.waitForSelector(".pkarte .amk-admin-edit");
    await webAnderer.locator(`.pkarte:has(a[href="${produktHref}"]) .amk-admin-edit`).click();
    await entwurfFotoSichtbar(webAnderer);
    await webAnderer.close();
    await website.evaluate(() => localStorage.removeItem("amk-admin-stufe2-bilder"));
    await website.close();

    const kaputt = await seiteMit({ width: 1440, height: 900 });
    await kaputt.addInitScript(() => {
      sessionStorage.setItem("amk-admin-stufe2-bilder", JSON.stringify({
        "images/kk/bauzaun-10075.webp": btoa("RIFF--------"),
      }));
    });
    await kaputt.goto(`${base}/admin/`, { waitUntil: "domcontentloaded" });
    await kaputt.waitForSelector("#liste .zeile");
    await kaputt.locator("#liste .zeile").first().getByRole("button", { name: "Bearbeiten" }).click();
    await vorhandenesHauptbild(kaputt);
    await kaputt.close();

    const kaputtWeb = await seiteMit({ width: 390, height: 844 });
    await kaputtWeb.addInitScript(() => {
      sessionStorage.setItem("amk-admin-stufe2-bilder", JSON.stringify({
        "images/kk/bauzaun-10075.webp": "aaaa",
      }));
    });
    await kaputtWeb.goto(`${base}/mieten/?admin=1`, { waitUntil: "domcontentloaded" });
    await kaputtWeb.waitForSelector(".pkarte .amk-admin-edit");
    await kaputtWeb.locator(".pkarte .amk-admin-edit").first().click();
    await vorhandenesHauptbild(kaputtWeb);
    await kaputtWeb.close();

    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      for (const pfad of ["/", "/mieten/", "/kaufen/"]) {
        const seite = await seiteMit(viewport);
        await seite.goto(`${base}${pfad}?admin=1`, { waitUntil: "domcontentloaded" });
        await seite.waitForSelector(".amk-admin-leiste");
        await scrollOhneSprung(seite);
        if (pfad !== "/") {
          await seite.waitForFunction(() => document.querySelector("[data-kat-leiste]")?.getAttribute("data-kompakt") === "true");
          assert.equal(await seite.locator(".amk-admin-kat").count(), 0);
          const bild = await seite.locator(".kat-leiste .kat-bild").first().evaluate((el) => el.getBoundingClientRect().height);
          assert.ok(bild < 2, `Gruppenbild bleibt sichtbar: ${bild}`);
        }
        if (pfad === "/mieten/") {
          await seite.evaluate(() => window.scrollTo(0, 0));
          await seite.waitForFunction(() => document.querySelector("[data-kat-leiste]")?.getAttribute("data-kompakt") !== "true");
          await schalterSichtbar(seite);
        }
        await seite.close();
      }
    }

    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      for (const pfad of ["/mieten/", "/kaufen/"]) {
        const seite = await browser.newPage({ viewport });
        await seite.goto(`${base}${pfad}`, { waitUntil: "domcontentloaded" });
        await seite.waitForSelector("[data-kat-leiste]");
        await scrollOhneSprung(seite);
        await seite.close();
      }
    }

    const galerie = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
    await galerie.goto(`${base}/produkt/absperrung-10025-0/`, { waitUntil: "domcontentloaded" });
    await galerie.waitForSelector("figure.produkt-galerie [data-galerie-vor]");
    assert.match(await galerie.locator("[data-galerie-stand]").innerText(), /1\s*\/\s*/);
    await galerie.locator("[data-galerie-vor]").click();
    await galerie.locator("[data-galerie-stand]").filter({ hasText: /2\s*\// }).waitFor();
    const links = await galerie.locator(".produkt-galerie-band").evaluate((el) => el.scrollLeft);
    assert.ok(links > 20, `Wischen/Weiter setzt scrollLeft, ist ${links}`);
    await galerie.locator("[data-galerie-punkt='0']").click();
    await galerie.locator("[data-galerie-stand]").filter({ hasText: /1\s*\// }).waitFor();
    await galerie.close();
  } finally {
    await browser.close();
    server.kill();
  }
});
