import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { root } from "./lib.mjs";
import { KATEGORIEN, UNTERKATEGORIE, ladeProdukte } from "./produkte-lib.mjs";
import { MAX_BILD_BYTES, pruefeAgentProdukte } from "./pruefe-produkt.mjs";

const ALTLAST = [
  "content/produkte/schild-z454.json",
  "content/produkte/schild-z455.json",
  "content/produkte/schild-z457.json",
  "content/produkte/schild-z600.json",
  "content/produkte/schild-z605.json",
];

function webp(breite, hoehe, extra = "") {
  const buf = Buffer.alloc(30 + Buffer.byteLength(extra));
  buf.write("RIFF", 0);
  buf.writeUInt32LE(buf.length - 8, 4);
  buf.write("WEBP", 8);
  buf.write("VP8X", 12);
  buf.writeUIntLE(breite - 1, 24, 3);
  buf.writeUIntLE(hoehe - 1, 27, 3);
  if (extra) buf.write(extra, 30);
  return buf;
}

function ablage(start, slug) {
  const dir = path.join(start, "content/produkte");
  const img = path.join(start, "images/produkte");
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(img, { recursive: true });
  const pfad = `images/produkte/${slug}.webp`;
  const klein = `images/produkte/${slug}-640.webp`;
  fs.writeFileSync(path.join(start, pfad), webp(1200, 900));
  fs.writeFileSync(path.join(start, klein), webp(640, 480));
  return { pfad, klein };
}

function produkt(start, felder = {}) {
  const slug = felder.slug || "probe-90001";
  const bild = ablage(start, slug);
  const grund = {
    artikelnummer: "90001",
    name: "Probe",
    slug,
    kategorie: "Bauzaun & Absperrgitter",
    unterkategorie: "Bauzaun",
    mieten: false,
    kaufen: true,
    status: "ausgeblendet",
    einzelstueck: false,
    preis: null,
    bilder: [{ pfad: bild.pfad, alt: "Probe auf dem Hof", breite: 1200, hoehe: 900, klein: bild.klein }],
    zubehoer: [],
    varianten: [],
    sortierung: 1000,
    _datei: `content/produkte/${slug}.json`,
  };
  return {
    ...grund,
    ...felder,
    bilder: felder.bilder || grund.bilder,
    _datei: felder._datei || grund._datei,
  };
}

function meldungen(start, ...liste) {
  return pruefeAgentProdukte(liste, start);
}

test("alle 151 Produkte bestehen, fünf Schilder-Slugs bleiben Warnung", () => {
  const produkte = ladeProdukte(root);
  assert.equal(produkte.length, 151);
  const { fehler, warnungen } = pruefeAgentProdukte(produkte, root);
  assert.deepEqual(fehler, []);
  assert.deepEqual(warnungen.map((zeile) => zeile.split(": ")[0]).sort(), ALTLAST);
});

test("Aufruf ohne Argumente endet bei Warnungen mit Code 0", () => {
  const lauf = spawnSync(process.execPath, ["scripts/pruefe-produkt.mjs"], { cwd: root, encoding: "utf8" });
  assert.equal(lauf.status, 0);
  assert.match(lauf.stdout, /151 Dateien, 0 Fehler, 5 Warnungen/);
  assert.equal(lauf.stderr, "");
});

test("fehlende Datei ist ein Fehler", () => {
  const lauf = spawnSync(process.execPath, ["scripts/pruefe-produkt.mjs", "content/produkte/gibt-es-nicht.json"], {
    cwd: root,
    encoding: "utf8",
  });
  assert.notEqual(lauf.status, 0);
  assert.match(lauf.stderr, /Datei fehlt/);
});

test("gültiges Kaufprodukt und Mietanhänger bestehen", () => {
  const start = fs.mkdtempSync(path.join(os.tmpdir(), "amk-produkt-"));
  const kauf = produkt(start);
  const haenger = produkt(start, {
    slug: "hochlader-probe",
    artikelnummer: "",
    name: "Hochlader Probe",
    kategorie: "Anhänger",
    unterkategorie: "Hochlader",
    mieten: true,
    kaufen: false,
    einzelstueck: true,
    zustand: "gebraucht",
    zgg: "1.300 kg",
    nutzlast: "900 kg",
    ladeflaeche: "2,50 × 1,30 m",
    baujahr: "2018",
    tuevBis: "2026-05-31",
    preis: "1.200,00 €",
    preisAnzeigen: false,
  });
  const bericht = meldungen(start, kauf, haenger);
  assert.deepEqual(bericht.fehler, []);
  assert.deepEqual(bericht.warnungen, []);
  fs.rmSync(start, { recursive: true, force: true });
});

test("Pflicht, Kategorie, Slug, Nummer, Preis, Zubehör und Anhängerfelder", () => {
  const start = fs.mkdtempSync(path.join(os.tmpdir(), "amk-produkt-"));
  const ohneName = produkt(start, { name: "  " });
  const kombi = produkt(start, { slug: "kombi-90002", artikelnummer: "90002", kategorie: "Anhänger", unterkategorie: "Bauzaun" });
  const slug = produkt(start, { slug: "Bauzaun", artikelnummer: "90003", _datei: "content/produkte/Bauzaun.json" });
  const doppeltA = produkt(start, { slug: "doppel-a", artikelnummer: "90004" });
  const doppeltB = produkt(start, { slug: "doppel-b", artikelnummer: "90004" });
  const verweis = produkt(start, { slug: "verweis-90005", artikelnummer: "90005", zubehoer: ["fehlt-slug"] });
  const preis = produkt(start, { slug: "preis-90006", artikelnummer: "90006", preis: "12.50 EUR" });
  const fremd = produkt(start, { slug: "fremd-90007", artikelnummer: "90007", zgg: "750 kg" });
  const stueck = produkt(start, { slug: "stueck-90008", artikelnummer: "90008", einzelstueck: true });
  const bericht = meldungen(start, ohneName, kombi, slug, doppeltA, doppeltB, verweis, preis, fremd, stueck);
  const text = bericht.fehler.join("\n");
  assert.match(text, /name fehlt/);
  assert.match(text, /gehört zu „Bauzaun & Absperrgitter“/);
  assert.match(text, /slug fehlt oder ist ungültig/);
  assert.match(text, /Artikelnummer doppelt \(90004\)/);
  assert.match(text, /unbekanntes Produkt „fehlt-slug“/);
  assert.match(text, /129,00 €/);
  assert.match(text, /zgg ist nur bei Anhängern erlaubt/);
  assert.match(text, /einzelstueck ist nur für einen einzelnen gebrauchten Anhänger/);
  fs.rmSync(start, { recursive: true, force: true });
});

test("Bild, Beschreibung und verbotene Muster", () => {
  const start = fs.mkdtempSync(path.join(os.tmpdir(), "amk-produkt-"));
  const fehlt = produkt(start, {
    slug: "bild-90011",
    artikelnummer: "90011",
    bilder: [{ pfad: "images/produkte/fehlt.webp", alt: "", breite: 1200, hoehe: 900 }],
  });
  const grossPfad = "images/produkte/gross.webp";
  fs.mkdirSync(path.join(start, "images/produkte"), { recursive: true });
  fs.writeFileSync(path.join(start, grossPfad), Buffer.alloc(MAX_BILD_BYTES + 1));
  const gross = produkt(start, {
    slug: "gross-90012",
    artikelnummer: "90012",
    bilder: [{ pfad: grossPfad, alt: "Zu groß", breite: 1200, hoehe: 900, klein: grossPfad }],
  });
  const schiefPfad = "images/produkte/schief.webp";
  fs.writeFileSync(path.join(start, schiefPfad), webp(1200, 800));
  const schief = produkt(start, {
    slug: "schief-90013",
    artikelnummer: "90013",
    bilder: [{ pfad: schiefPfad, alt: "Schief", breite: 1200, hoehe: 800, klein: "images/produkte/schief-640.webp" }],
  });
  fs.writeFileSync(path.join(start, "images/produkte/schief-640.webp"), webp(640, 480));
  const exifPfad = "images/produkte/exif.webp";
  fs.writeFileSync(path.join(start, exifPfad), webp(1200, 900, "Exif"));
  const exif = produkt(start, {
    slug: "exif-90014",
    artikelnummer: "90014",
    bilder: [{ pfad: exifPfad, alt: "Mit Exif", breite: 1200, hoehe: 900, klein: "images/produkte/exif-640.webp" }],
  });
  fs.writeFileSync(path.join(start, "images/produkte/exif-640.webp"), webp(640, 480));
  const vin = produkt(start, { slug: "vin-90015", artikelnummer: "90015", beschreibung: "Code WVWZZZ1JZ3W386752 steht im Schein." });
  const ek = produkt(start, { slug: "ek-90016", artikelnummer: "90016", beschreibung: "Einkaufspreis 12 €" });
  const token = produkt(start, { slug: "token-90017", artikelnummer: "90017", beschreibung: "passwort: geheim" });
  const mail = produkt(start, { slug: "mail-90018", artikelnummer: "90018", beschreibung: "kunde@example.com" });
  const selbst = produkt(start, { slug: "selbst-90019", artikelnummer: "90019", zubehoer: ["selbst-90019"] });
  const zustand = produkt(start, {
    slug: "zustand-probe",
    artikelnummer: "",
    kategorie: "Anhänger",
    unterkategorie: "Hochlader",
    zustand: "defekt",
    tuevBis: "31.05.2026",
  });
  const bericht = meldungen(start, fehlt, gross, schief, exif, vin, ek, token, mail, selbst, zustand);
  const text = bericht.fehler.join("\n");
  assert.match(text, /Bildbeschreibung \(alt\) fehlt/);
  assert.match(text, /Bild fehlt/);
  assert.match(text, /größer als 500 KiB/);
  assert.match(text, /nicht 4:3/);
  assert.match(text, /EXIF oder GPS/);
  assert.match(text, /VIN-ähnlicher Code/);
  assert.match(text, /Einkaufspreis/);
  assert.match(text, /Zugangsdaten oder Token-Muster/);
  assert.match(text, /E-Mail-Adresse/);
  assert.match(text, /verweist auf das Produkt selbst/);
  assert.match(text, /zustand muss „neu“ oder „gebraucht“ sein/);
  assert.match(text, /tuevBis muss ein Datum/);
  fs.rmSync(start, { recursive: true, force: true });
});

test("gekürzte Schildernummer warnt und bricht nicht ab", () => {
  const start = fs.mkdtempSync(path.join(os.tmpdir(), "amk-produkt-"));
  const schild = produkt(start, {
    slug: "schild-z999",
    artikelnummer: "Z 999-10",
    kategorie: "Verkehrsabsicherung & Schilder",
    unterkategorie: "Gefahrzeichen",
    layout: "schild",
  });
  const bericht = meldungen(start, schild);
  assert.deepEqual(bericht.fehler, []);
  assert.equal(bericht.warnungen.length, 1);
  assert.match(bericht.warnungen[0], /z999-10/);
  fs.rmSync(start, { recursive: true, force: true });
});

test("Leitfaden und Build nennen Prüfskript und Kategorien", () => {
  const text = fs.readFileSync(path.join(root, "docs/agent-leitfaden.md"), "utf8");
  for (const name of KATEGORIEN) assert.ok(text.includes(name), name);
  for (const name of Object.keys(UNTERKATEGORIE)) assert.ok(text.includes(name), name);
  assert.match(text, /scripts\/pruefe-produkt\.mjs/);
  assert.match(text, /ausgeblendet/);
  assert.match(text, /500 KiB/);
  assert.match(text, /10002/);
  assert.match(text, /10077/);
  for (const datei of ALTLAST) assert.ok(text.includes(path.basename(datei, ".json")), datei);
  const build = fs.readFileSync(path.join(root, "scripts/build.mjs"), "utf8");
  assert.match(build, /pruefe-produkt\.mjs/);
});
