import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { importiere } from "../tools/import-produkte.mjs";
import {
  inDerListe,
  katalogEintrag,
  preisText,
  produktAusImport,
  pruefeProdukte,
  seiteImBau,
} from "./produkte-lib.mjs";

function neu(felder) {
  return produktAusImport({
    slug: "probe-1",
    name: "Probe",
    unterkategorie: "Bauzaun",
    artikelnummer: "90001",
    bilder: [{ pfad: "images/produkte/probe.webp", alt: "Probe" }],
    ...felder,
  }, 0);
}

test("ausgeblendete Platzhalter bekommen keine öffentliche Seite", () => {
  assert.equal(seiteImBau({ slug: "hochlader", seite: true, status: "ausgeblendet" }), false);
  assert.equal(seiteImBau({ slug: "alt", seite: true, status: "verkauft" }), false);
  assert.equal(seiteImBau({ slug: "kk", seite: true, status: "ausgeblendet", herkunft: "kk-katalog" }), true);
  assert.equal(seiteImBau({ slug: "verkehrsschilder", seite: true, status: "ausgeblendet", layout: "sammel" }), true);
  assert.equal(seiteImBau({ slug: "zaun", seite: true, status: "verfuegbar" }), true);
  assert.equal(seiteImBau({ slug: "haenger", seite: true, status: "demnaechst" }), true);
  assert.equal(seiteImBau({ slug: "ohne", seite: false, status: "verfuegbar" }), false);
});

test("verkauft und ausgeblendet fehlen in Liste und Katalog", () => {
  for (const status of ["verkauft", "ausgeblendet"]) {
    const produkt = neu({ status, liste: true });
    assert.equal(inDerListe(produkt), false);
    assert.equal(katalogEintrag(produkt), null);
  }
  assert.equal(inDerListe(neu({ status: "verfuegbar", liste: true })), true);
});

test("Preis nur bei Angebot oder gebrauchtem Anhänger", () => {
  assert.equal(preisText(neu({ preis: "80 €" })), "Preis auf Anfrage");
  assert.equal(preisText(neu({ preis: "80 €", einzelstueck: true })), "Preis auf Anfrage");
  assert.equal(preisText(neu({ preis: "80 €", preisAnzeigen: true })), "80 €");
  assert.equal(preisText(neu({ einzelstueck: true })), "Preis auf Anfrage");
  const haenger = neu({
    slug: "haenger-probe",
    unterkategorie: "Hochlader",
    preis: "1.200 €",
    einzelstueck: true,
  });
  assert.equal(preisText(haenger), "1.200 €");
  assert.equal(preisText(neu({
    slug: "haenger-zustand",
    unterkategorie: "Hochlader",
    preis: "900 €",
    zustand: "gebraucht",
  })), "900 €");
});

test("doppelte Artikelnummer fällt auf", () => {
  const issues = pruefeProdukte([
    neu({ slug: "probe-1", artikelnummer: "90001" }),
    neu({ slug: "probe-2", artikelnummer: "90001" }),
  ]);
  assert.ok(issues.some((issue) => issue.includes("doppelt")));
});

test("Import verwirft Einkaufspreise und legt nichts ohne --schreiben an", () => {
  const datei = path.join(os.tmpdir(), `amk-import-${process.pid}.json`);
  fs.writeFileSync(datei, JSON.stringify([
    {
      slug: "import-probe",
      name: "Import",
      unterkategorie: "Bauzaun",
      artikelnummer: "90002",
      einkaufspreis: "12",
      fahrgestellnummer: "WVWZZZ",
      bilder: [{ pfad: "images/produkte/import.webp", alt: "Import" }],
    },
  ]));
  const bericht = importiere(datei, { schreiben: false });
  assert.equal(bericht[0].aktion, "würde schreiben");
  assert.ok(bericht[0].verboten.includes("einkaufspreis"));
  assert.ok(bericht[0].verboten.includes("fahrgestellnummer"));
  assert.equal(fs.existsSync(path.join("site/content/produkte", "import-probe.json")), false);
  fs.unlinkSync(datei);
});
