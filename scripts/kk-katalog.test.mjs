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
  const produkte = dateien(path.join(root, "site/content/produkte"), ".json").map((file) => JSON.parse(fs.readFileSync(file, "utf8")));
  const katalog = JSON.parse(fs.readFileSync(path.join(root, "data/katalog.json"), "utf8"));
  const slugs = new Set(katalog.map((eintrag) => eintrag.slug));
  const katalogDatei = path.join(root, "dist/data/catalog.json");
  const kaufen = fs.existsSync(katalogDatei) ? fs.readFileSync(katalogDatei, "utf8") : "";
  const neu = produkte.filter((produkt) => produkt.herkunft === "kk-katalog");
  const verfuegbar = produkte.filter((produkt) => produkt.status === "verfuegbar");
  assert.equal(neu.length, 54);
  assert.equal(neu.filter((produkt) => produkt.status === "ausgeblendet").length, 17);
  const zeichen = verfuegbar.filter((produkt) => produkt.layout === "schild");
  assert.equal(verfuegbar.filter((produkt) => produkt.liste === true).length, 106);
  assert.equal(zeichen.length, 989);
  assert.equal(zeichen.every((produkt) => produkt.liste === false && produkt.preis == null), true);
  for (const produkt of produkte) {
    if (produkt.status !== "ausgeblendet") continue;
    assert.equal(slugs.has(produkt.slug), false, produkt.slug);
    assert.equal(kaufen.includes(`"slug":"${produkt.slug}"`) || kaufen.includes(`"slug": "${produkt.slug}"`), false, produkt.slug);
  }
  for (const slug of ["hochlader", "verkehrsschilder"]) {
    const produkt = produkte.find((eintrag) => eintrag.slug === slug);
    assert.equal(produkt.status, "ausgeblendet", slug);
  }
  for (const slug of ["planenanhaenger", "kofferanhaenger", "fahrzeugtransporter", "kuehlanhaenger", "kuehlanhaenger-events"]) {
    const produkt = produkte.find((eintrag) => eintrag.slug === slug);
    assert.equal(produkt.status, "demnaechst", slug);
  }
  assert.equal(produkte.find((eintrag) => eintrag.slug === "schild-z123").status, "verfuegbar");
});

test("Vorschau ist noindex und nicht im Menü", () => {
  const seite = fs.readFileSync(path.join(root, "vorschau/neue-produkte/index.html"), "utf8");
  assert.match(seite, /noindex,\s*nofollow/);
  assert.match(seite, /Neue Produkte/);
  assert.match(seite, /Block 1 · Zaunzubehör, Kleinteile \(3\)/);
  assert.match(seite, /Block 2 · Zaunzubehör, Paletten \(1\)/);
  assert.match(seite, /Block 4 · Zaunzubehör, Zuordnung unklar \(4\)/);
  assert.match(seite, /Block 7 · Verkehrsabsicherung \(1\)/);
  assert.match(seite, /Offen: Kategorie unklar, Name unbestätigt\. Nur Foto/);
  assert.match(seite, /10050/);
  assert.match(seite, /Foto folgt/);
  assert.equal(seite.includes("Text falsch: beschreibt Modell 10023"), false);
  assert.match(seite, /Tragegriff für Zäune/);
  assert.match(seite, /Transportpalette für geschlossene Paneele/);
  assert.match(seite, /Geschlossenes Lauftor 1,2 × 2,0 m/);
  assert.equal(seite.includes("Text falsch: der Platzhalter"), false);
  assert.equal(seite.includes("produkt/transportstaender-10059/"), false);
  assert.equal(seite.includes("10077.0"), false);
  assert.equal(seite.includes("Ohne Block"), false);
  const start = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.equal(start.includes("vorschau/neue-produkte"), false);
  const mieten = fs.readFileSync(path.join(root, "mieten/anhaenger/index.html"), "utf8");
  assert.match(mieten, /data-gruppe="anhaenger"/);
  assert.match(start, /kaufen\/anhaenger\//);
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
