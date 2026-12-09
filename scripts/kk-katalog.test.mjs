import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function dateien(dir, endung) {
  return fs.readdirSync(dir).filter((name) => name.endsWith(endung)).map((name) => path.join(dir, name));
}

test("ausgeblendete Artikel fehlen in Katalog und Kaufliste", () => {
  const produkte = dateien(path.join(root, "content/produkte"), ".json").map((file) => JSON.parse(fs.readFileSync(file, "utf8")));
  const katalog = JSON.parse(fs.readFileSync(path.join(root, "data/katalog.json"), "utf8"));
  const slugs = new Set(katalog.map((eintrag) => eintrag.slug));
  const kaufen = fs.readFileSync(path.join(root, "kaufen/index.html"), "utf8");
  const neu = produkte.filter((produkt) => produkt.herkunft === "kk-katalog");
  const verfuegbar = produkte.filter((produkt) => produkt.status === "verfuegbar");
  assert.equal(neu.length, 54);
  assert.equal(neu.filter((produkt) => produkt.status === "ausgeblendet").length, 53);
  assert.deepEqual(neu.filter((produkt) => produkt.status === "verfuegbar").map((produkt) => produkt.slug), ["transportstaender-10059"]);
  assert.equal(verfuegbar.length, 69);
  for (const produkt of produkte) {
    if (produkt.status !== "ausgeblendet") continue;
    assert.equal(slugs.has(produkt.slug), false, produkt.slug);
    assert.equal(kaufen.includes(`data-slug="${produkt.slug}"`), false, produkt.slug);
  }
  const hochlader = produkte.find((produkt) => produkt.slug === "hochlader");
  assert.equal(hochlader.status, "ausgeblendet");
  assert.equal(kaufen.includes('id="anhaenger"'), true);
  assert.match(kaufen.slice(kaufen.indexOf('id="anhaenger"'), kaufen.indexOf('id="anhaenger"') + 400), /Demnächst/);
});

test("Vorschau ist noindex und nicht im Menü", () => {
  const seite = fs.readFileSync(path.join(root, "vorschau/neue-produkte/index.html"), "utf8");
  assert.match(seite, /noindex,\s*nofollow/);
  assert.match(seite, /Neue Produkte/);
  assert.match(seite, /Block 1 · Zaunzubehör, Kleinteile \(14\)/);
  assert.match(seite, /Block 2 · Zaunzubehör, Paletten \(10\)/);
  assert.match(seite, /Block 4 · Zaunzubehör, Zuordnung unklar \(4\)/);
  assert.match(seite, /Block 7 · Verkehrsabsicherung \(3\)/);
  assert.match(seite, /Offen: Kategorie unklar, Name unbestätigt\. Nur Foto/);
  assert.match(seite, /10050/);
  assert.match(seite, /Foto folgt/);
  assert.match(seite, /Text falsch: beschreibt Modell 10023/);
  assert.match(seite, /Tragegriff für Zäune/);
  assert.match(seite, /Transportpalette für geschlossene Paneele/);
  assert.match(seite, /Geschlossenes Lauftor 1,2 × 2,0 m/);
  assert.equal(seite.includes("Text falsch: der Platzhalter"), false);
  assert.equal(seite.includes("produkt/transportstaender-10059/"), false);
  assert.equal(seite.includes("10077.0"), false);
  assert.equal(seite.includes("Ohne Block"), false);
  const start = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.equal(start.includes("vorschau/neue-produkte"), false);
  const mieten = fs.readFileSync(path.join(root, "mieten/index.html"), "utf8");
  assert.match(mieten, /id="miete-anhaenger"[^>]*data-leer-ok/);
});

test("Rechtehinweis und gesperrte Fotos", () => {
  const wurzeln = ["content", "docs", "impressum", "data", "README.md"];
  const treffer = [];
  function lauf(ziel) {
    const abs = path.join(root, ziel);
    if (!fs.existsSync(abs)) return;
    if (fs.statSync(abs).isDirectory()) {
      for (const name of fs.readdirSync(abs)) lauf(path.join(ziel, name));
      return;
    }
    if (!/\.(html|md|json|js)$/.test(abs)) return;
    const text = fs.readFileSync(abs, "utf8");
    if (text.includes("Nutzungsrecht in Klärung")) treffer.push(ziel);
    if (text.includes("10077.0") || text.includes("10050.jpg")) treffer.push(`${ziel}: gesperrtes Foto`);
  }
  for (const ziel of wurzeln) lauf(ziel);
  assert.deepEqual(treffer, []);
});
