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
const skip = !chrome || !playwrightPkg || !existsSync(path.join(root, "dist/admin/index.html"))
  ? "Chrome, Playwright oder dist fehlt"
  : false;

test("Schaltzentrale und Admin-Leiste überdecken Kopf und Tabbar nicht", { skip, timeout: 120000 }, async () => {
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
    for (const viewport of [
      { width: 1440, height: 900 },
      { width: 1280, height: 800 },
      { width: 390, height: 844 },
      { width: 360, height: 800 },
    ]) {
      const seite = await browser.newPage({ viewport });
      await seite.goto(`${base}/admin/`, { waitUntil: "domcontentloaded" });
      await seite.evaluate(() => {
        document.getElementById("login").hidden = true;
        document.getElementById("app").hidden = false;
      });
      const login = await seite.locator("#login").boundingBox();
      assert.equal(login, null);
      const app = await seite.locator("#app").boundingBox();
      assert.ok(app && app.y < 8, `App startet oben, y=${app && app.y}`);
      await seite.goto(`${base}/mieten/?admin=1`, { waitUntil: "domcontentloaded" });
      await seite.evaluate(async () => {
        document.documentElement.classList.add("amk-admin-an");
        const stil = document.createElement("link");
        stil.rel = "stylesheet";
        stil.href = new URL("admin/overlay.css", document.querySelector("a.brand").href).href;
        const geladen = new Promise((resolve, reject) => {
          stil.onload = () => resolve();
          stil.onerror = () => reject(new Error("overlay.css"));
        });
        document.head.appendChild(stil);
        await geladen;
        const leiste = document.createElement("div");
        leiste.className = "amk-admin-leiste";
        leiste.textContent = "Admin";
        document.body.prepend(leiste);
        const h = Math.ceil(leiste.getBoundingClientRect().height);
        document.documentElement.style.setProperty("--amk-admin-h", `${h}px`);
        const tab = document.querySelector(".tabbar");
        if (tab && getComputedStyle(tab).display !== "none") {
          document.documentElement.style.setProperty("--h-tabbar", `${Math.ceil(tab.getBoundingClientRect().height)}px`);
        }
      });
      const kopf = await seite.locator(".site-header").boundingBox();
      const leiste = await seite.locator(".amk-admin-leiste").boundingBox();
      const tab = await seite.locator(".tabbar").boundingBox();
      assert.ok(kopf && leiste, "Kopf und Leiste sichtbar");
      if (viewport.width > 720) {
        assert.ok(kopf.y >= leiste.y + leiste.height - 1, `Kopf frei, kopf=${kopf.y} leiste=${leiste.height}`);
      } else if (tab) {
        assert.ok(leiste.y + leiste.height <= tab.y + 1, `Leiste über der Tabbar, leiste=${leiste.y + leiste.height} tab=${tab.y}`);
      }
      await seite.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});
