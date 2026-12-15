import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  BEARBEITEN,
  BILDER_KEY,
  aktuellBildId,
  entwurfBody,
  fuehreBilderZusammen,
  liesBildspeicher,
  modusAktiv,
  overlayNachMe,
  sammelAktion,
  schreibeBildspeicher,
  sortierungNachReihe,
  vereinigeBilder,
  zaehleAenderungen,
} from "../admin/entwurf-kern.mjs";
import { bildPfad, pruefeBilderListe } from "../functions/api/admin/stufe2.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("Besucher ohne Schalter laden kein Overlay und werden nicht umgeleitet", () => {
  assert.equal(modusAktiv("", ""), false);
  assert.equal(modusAktiv("?suche=bauzaun", ""), false);
  assert.equal(modusAktiv("?admin=1", ""), true);
  assert.equal(modusAktiv("", "1"), true);
  const anonym = overlayNachMe(401, { authenticated: false });
  assert.equal(anonym.zeigen, false);
  assert.equal(anonym.redirect, null);
  const weg = overlayNachMe(0, null);
  assert.equal(weg.zeigen, false);
  assert.equal(weg.redirect, null);
  const admin = overlayNachMe(200, { authenticated: true, user: { name: "Michael Engelhardt" } });
  assert.equal(admin.zeigen, true);
  assert.equal(admin.name, "Michael Engelhardt");
  assert.equal(admin.redirect, null);
  const index = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.equal(index.includes("overlay.js"), false);
  assert.equal(index.includes("overlay.css"), false);
  const shell = fs.readFileSync(path.join(root, "engine/js/shell.js"), "utf8");
  assert.match(shell, /schaltzentrale/);
  assert.match(shell, /api\/admin\/me/);
  assert.match(shell, /admin\/overlay\.js/);
  assert.equal(/location\.(assign|replace)\s*\(/.test(shell), false);
  assert.match(shell, /if \(!an\) return/);
  const overlay = fs.readFileSync(path.join(root, "admin/overlay.js"), "utf8");
  assert.match(overlay, /Admin-Modus beenden/);
  assert.match(overlay, /Veröffentlichen/);
  assert.match(overlay, /Schaltzentrale/);
  assert.equal(/Kategorien anpassen/.test(overlay), false);
  assert.match(overlay, /produkt-editor\.mjs/);
  assert.equal(/aktion-editor/.test(overlay), false);
  assert.equal(/Vollständig in Schaltzentrale/.test(overlay), false);
  assert.equal(/Kategorien bearbeiten/.test(overlay), false);
  assert.match(overlay, /Im Entwurf geändert/);
  assert.match(overlay, /redirect:\s*"manual"/);
  assert.equal(/location\.(assign|replace)\s*\(/.test(overlay), false);
  for (const selektor of [".pkarte", "article.tile", ".kat-kachel", ".katalog-abschnitt", ".produkt-panel-kopf"]) {
    assert.equal([...BEARBEITEN.karten, ...BEARBEITEN.panels].includes(selektor), true);
  }
  const seite = fs.readFileSync(path.join(root, "admin/index.html"), "utf8");
  assert.match(seite, /Website im Admin-Modus öffnen/);
  assert.match(seite, /Mehrere auswählen/);
  assert.match(seite, /Alle in dieser Ansicht auswählen/);
  assert.match(seite, /In Papierkorb/);
  assert.match(seite, /cms\//);
});

test("Website und Schaltzentrale teilen einen Entwurf für einen Commit", () => {
  const entwurf = { "bauzaun-10075": { status: "verfuegbar", mieten: true } };
  const stufe = {
    felder: { "plane-10012": { name: "Plane neu", kurzbeschreibung: "Kurz", loesen: true, papierkorb: true } },
    neu: {},
    bilder: { "images/aktuelles/aktuell-plane-10012.webp": "QQ==" },
    aktuelles: [{ slug: "plane-10012", titel: "Plane" }],
  };
  const body = entwurfBody(entwurf, stufe, "Admin-Modus");
  assert.equal(body.changes.length, 1);
  assert.equal(body.changes[0].slug, "bauzaun-10075");
  assert.equal(body.produkte.length, 1);
  assert.equal(body.produkte[0].felder.loesen, undefined);
  assert.equal(body.produkte[0].loesen, true);
  assert.equal(body.produkte[0].felder.papierkorb, true);
  assert.equal(body.bilder[0].ort, "aktuelles");
  assert.equal(body.aktuelles.length, 1);
  assert.equal(body.message, "Admin-Modus");
  const zahl = zaehleAenderungen(entwurf, stufe);
  assert.equal(zahl.aenderungen > 1, true);
  assert.equal(zahl.betroffen, 2);
});

test("Mehrfachauswahl und Sortierung landen im gemeinsamen Entwurf", () => {
  const basis = () => ({ status: "ausgeblendet", mieten: false, kaufen: false, kategorie: "Bauzaun & Absperrgitter", unterkategorie: "Bauzaun" });
  const sichtbar = sammelAktion({}, { felder: {}, neu: {} }, ["bauzaun-10075"], { typ: "sichtbar" }, { basis });
  assert.equal(sichtbar.entwurf["bauzaun-10075"].status, "verfuegbar");
  assert.equal(sichtbar.entwurf["bauzaun-10075"].kaufen, true);
  assert.equal(sichtbar.hinweise.length, 0);
  const block = sammelAktion({}, { felder: {} }, ["bauzaun-10075"], { typ: "papier" }, {
    basis,
    verweise: () => ["zubehoer-1"],
  });
  assert.equal(block.hinweise.length, 1);
  assert.equal(block.stufe.felder["bauzaun-10075"], undefined);
  const frei = sammelAktion({}, { felder: {} }, ["bauzaun-10075"], { typ: "papier", loesen: { "bauzaun-10075": true } }, {
    basis: () => ({ status: "verfuegbar", mieten: true, kaufen: false, kategorie: "Bauzaun & Absperrgitter", unterkategorie: "Bauzaun" }),
    verweise: () => ["zubehoer-1"],
  });
  assert.equal(frei.stufe.felder["bauzaun-10075"].papierkorb, true);
  assert.equal(frei.stufe.felder["bauzaun-10075"].loesen, true);
  assert.equal(frei.entwurf["bauzaun-10075"].status, "ausgeblendet");
  const kategorie = sammelAktion({}, { felder: {} }, ["bauzaun-10075", "plane-10012"], {
    typ: "kategorie",
    kategorie: "Anhänger",
    unterkategorie: "Hochlader",
  }, { basis });
  assert.equal(kategorie.entwurf["plane-10012"].unterkategorie, "Hochlader");
  const reihe = sortierungNachReihe({ a: 30, b: 10, c: 20 }, ["c", "a", "b"]);
  assert.deepEqual(reihe, { c: 10, a: 20, b: 30 });
  assert.equal(aktuellBildId("plane-10012", 4), "aktuell-plane-10012");
  assert.equal(aktuellBildId("", 4), "aktuell-eintrag-4");
});

test("Aktuelles-Zuschnitt bleibt in der Bildprüfung, die Sperre bleibt", () => {
  assert.equal(bildPfad("aktuell-plane-10012", "gross", "aktuelles"), "images/aktuelles/aktuell-plane-10012.webp");
  assert.equal(bildPfad("bauzaun-10075", "klein"), "images/produkte/bauzaun-10075-640.webp");
  const abgelehnt = pruefeBilderListe([{ slug: "aktuell-plane-10012", rolle: "gross", ort: "sonst", base64: "QQ==" }]);
  assert.equal(abgelehnt.ok, false);
  const brand = JSON.parse(fs.readFileSync(path.join(root, "site/brand.json"), "utf8"));
  assert.equal(brand.indexieren, false);
  assert.equal(brand.preiseAnzeigen, false);
  assert.equal(fs.existsSync(path.join(root, "vorschau/neue-produkte/index.html")), true);
  assert.match(fs.readFileSync(path.join(root, "admin/cms/index.html"), "utf8"), /pagescms\.org\/github\/pengelhard\/amk-engelhardt/);
  const headers = fs.readFileSync(path.join(root, "_headers"), "utf8");
  assert.match(headers, /X-Robots-Tag: noindex, nofollow/);
  assert.match(headers, /Cache-Control: no-store/);
  assert.equal(fs.readFileSync(path.join(root, "robots.txt"), "utf8").includes("Disallow: /"), true);
});

function bildSpeicher(werte) {
  const map = new Map(Object.entries(werte || {}));
  return {
    getItem(key) { return map.has(key) ? map.get(key) : null; },
    setItem(key, value) { map.set(key, String(value)); },
    removeItem(key) { map.delete(key); },
  };
}

test("Entwurf ohne Bilddaten gibt das veröffentlichte Foto frei", () => {
  const tot = { pfad: "images/produkte/nur-entwurf-weg.webp", alt: "Entwurf" };
  const erstes = { pfad: "images/kk/bauzaun-10075-1.webp", klein: "images/kk/bauzaun-10075-1-640.webp" };
  const zweites = { pfad: "images/produkte/bauzaun-10075-1-kk-1.webp", klein: "images/produkte/bauzaun-10075-1-kk-1-640.webp" };
  const ohne = vereinigeBilder([tot], [erstes, zweites], () => false);
  assert.deepEqual(ohne.map((bild) => bild.pfad), [erstes.pfad, zweites.pfad]);
  const mitDaten = vereinigeBilder([tot, erstes], [erstes, zweites], (bild) => bild.pfad === tot.pfad);
  assert.deepEqual(mitDaten.map((bild) => bild.pfad), [tot.pfad, erstes.pfad]);
  assert.deepEqual(vereinigeBilder(null, [erstes], () => false).map((bild) => bild.pfad), [erstes.pfad]);
  assert.deepEqual(vereinigeBilder([tot], [], () => false).map((bild) => bild.pfad), [tot.pfad]);
  assert.deepEqual(vereinigeBilder([], [erstes, zweites], () => false), []);
});

test("Gelöschtes veröffentlichtes Foto bleibt nach dem Öffnen weg", () => {
  const erstes = { pfad: "images/kk/bauzaun-10075-1.webp" };
  const zweites = { pfad: "images/produkte/bauzaun-10075-1-kk-1.webp" };
  const tot = { pfad: "images/produkte/nur-entwurf-weg.webp" };
  const geloescht = vereinigeBilder([erstes], [erstes, zweites], () => false);
  assert.deepEqual(geloescht.map((bild) => bild.pfad), [erstes.pfad]);
  const totUndEins = vereinigeBilder([tot, erstes], [erstes, zweites], () => false);
  assert.deepEqual(totUndEins.map((bild) => bild.pfad), [erstes.pfad]);
});

test("Entwurfsfotos liegen lokal und übernehmen alte Sitzungsbytes", () => {
  assert.equal(BILDER_KEY, "amk-admin-stufe2-bilder");
  const nurSitzung = bildSpeicher();
  const sitzung = bildSpeicher({ [BILDER_KEY]: JSON.stringify({ "images/produkte/a.webp": "SITZ" }) });
  const ueber = liesBildspeicher(nurSitzung, sitzung);
  assert.equal(ueber["images/produkte/a.webp"], "SITZ");
  assert.equal(sitzung.getItem(BILDER_KEY), null);
  assert.match(nurSitzung.getItem(BILDER_KEY), /SITZ/);
  const lokal = bildSpeicher({ [BILDER_KEY]: JSON.stringify({ "images/produkte/a.webp": "NEU", "images/produkte/b.webp": "B" }) });
  const alt = bildSpeicher({ [BILDER_KEY]: JSON.stringify({ "images/produkte/a.webp": "ALT", "images/produkte/c.webp": "C" }) });
  assert.equal(fuehreBilderZusammen(
    { "images/produkte/a.webp": "NEU", "images/produkte/b.webp": "B" },
    { "images/produkte/a.webp": "ALT", "images/produkte/c.webp": "C" },
  )["images/produkte/a.webp"], "NEU");
  const zusammen = liesBildspeicher(lokal, alt);
  assert.equal(zusammen["images/produkte/a.webp"], "NEU");
  assert.equal(zusammen["images/produkte/c.webp"], "C");
  assert.equal(alt.getItem(BILDER_KEY), null);
  assert.equal(schreibeBildspeicher(lokal, alt, {}), true);
  assert.equal(lokal.getItem(BILDER_KEY), null);
  const voll = bildSpeicher();
  const bleibt = bildSpeicher({ [BILDER_KEY]: JSON.stringify({ "images/produkte/a.webp": "BLEIBT" }) });
  voll.setItem = () => { throw new Error("voll"); };
  assert.equal(schreibeBildspeicher(voll, bleibt, { "images/produkte/a.webp": "NEU" }), false);
  assert.match(bleibt.getItem(BILDER_KEY), /BLEIBT/);
});
