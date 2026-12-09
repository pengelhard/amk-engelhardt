import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { root } from "./lib.mjs";

function text(rel) {
  return fs.readFileSync(path.join(root, rel), "utf8");
}

test("WhatsApp, Telefon und die Anfrage-Mail bleiben die bekannten Adressen", () => {
  const nav = text("js/nav.js");
  const form = text("js/form-config.js");
  const anfrage = text("js/anfrage.js");
  const datenschutz = text("datenschutz/index.html");
  assert.match(nav, /wa\.me\/4915114803644/);
  assert.match(nav, /tel:\+499082921777/);
  assert.match(form, /endpoint: ""/);
  assert.match(anfrage, /mailto:info@bauzaun-mieten\.net/);
  assert.match(datenschutz, /WhatsApp/);
  assert.match(datenschutz, /Meta/);
  assert.match(text("kontakt/index.html"), /wa\.me\/4915114803644/);
  assert.match(text("anfrage/index.html"), /wa\.me\/4915114803644/);
  assert.match(text("anfrage/danke/index.html"), /wa\.me\/4915114803644/);
});

test("Mieten ist eine eigene Seite und der Rechner nimmt 3,5 m", () => {
  const mieten = text("mieten/index.html");
  assert.doesNotMatch(mieten, /location\.replace/);
  assert.match(mieten, /data-bauzaun-rechner/);
  assert.match(mieten, /rel="canonical"/);
  assert.match(text("js/rechner.js"), /FELD = 3\.5/);
  assert.match(text("js/rechner.js"), /AMK_WUNSCH\.add/);
  assert.match(text("js/mieten.js"), /document\.title/);
});

test("unbelegte Kennzahlen und der Beispielhinweis sind weg, die Sperre bleibt", () => {
  const home = text("index.html");
  assert.doesNotMatch(home, /Google 5,0/);
  assert.doesNotMatch(home, /1000\+/);
  assert.doesNotMatch(home, /200\+/);
  assert.doesNotMatch(home, /Beispiel aus dem Katalog/);
  assert.match(home, /data-produktzahl/);
  assert.match(home, /Seit 2011/);
  assert.match(home, /gegründet von Michael Engelhardt/);
  assert.doesNotMatch(home, /Antwortzeit|innerhalb von \d+|melden uns innerhalb/);
  for (const datei of ["index.html", "impressum/index.html", "kontakt/index.html", "datenschutz/index.html", "js/einwilligung.js"]) {
    assert.equal(text(datei).includes("Kesselweg 2"), false, datei);
    assert.match(text(datei), /Kesselweg 1/);
  }
  assert.match(text("impressum/index.html"), /freigegeben durch KK Service/);
  assert.doesNotMatch(text("impressum/index.html"), /Rechte in Klärung/);
  assert.match(home, /LocalBusiness/);
  assert.match(home, /noindex, nofollow/);
  assert.match(text("robots.txt"), /Disallow: \//);
  assert.match(text("sitemap.xml"), /amk-engelhardt\/mieten\//);
  assert.doesNotMatch(text("impressum/index.html"), /Quelle offen/);
  const sichtbar = JSON.parse(text("data/sichtbar.json"));
  assert.equal(typeof sichtbar.anzahl, "number");
  assert.ok(sichtbar.anzahl > 100);
});

test("automatisches Zubehör nennt Füße und Schelle", () => {
  assert.match(text("js/kauf.js"), /inkl\. /);
  assert.match(text("js/kauf.js"), /Füße/);
  assert.match(text("js/kauf.js"), /Schelle/);
});
