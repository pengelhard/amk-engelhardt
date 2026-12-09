import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { imZeitraum, ohneAbgelaufene } from "./angebote.mjs";
import { tragePfadeEin } from "./bilder-eingang.mjs";
import { hauptteil } from "./generate-produkte.mjs";
import {
  beschreibungHtml,
  pruefeProdukte,
  produktAusImport,
} from "./produkte-lib.mjs";
import { CMS_URL, feldNamen, pruefeRedaktion } from "./redaktion.mjs";
import { pagesCmsFehler, PAGESCMS_STAND } from "./pages-cms-konfiguration.mjs";
import { parseConfigurationSource } from "./vendor/pagescms-konfiguration.mjs";

test("Beschreibung bleibt Absatz, Markdown wird escaped", () => {
  const plain = "Ein Satz.\n\nZweiter Satz.";
  assert.equal(beschreibungHtml(plain), "        <p>Ein Satz.</p>\n        <p>Zweiter Satz.</p>");
  const html = beschreibungHtml("**<script>alert(1)</script>**\n\n- erstes\n- zweites");
  assert.match(html, /<strong>&lt;script&gt;alert\(1\)&lt;\/script&gt;<\/strong>/);
  assert.match(html, /<li>erstes<\/li>/);
  assert.doesNotMatch(html, /<script>/);
});

test("Fahrgestellnummer ist kein Feld und steht nicht in den Daten", () => {
  const namen = feldNamen(fs.readFileSync(".pages.yml", "utf8"));
  assert.equal(namen.includes("fahrgestellnummer"), false);
  assert.equal(namen.includes("vin"), false);
  const produkt = produktAusImport({
    slug: "vin-probe",
    name: "VIN",
    unterkategorie: "Hochlader",
    fahrgestellnummer: "WVWZZZ",
    technische_daten: [{ schluessel: "Fahrgestellnummer", wert: "WVWZZZ" }],
    bilder: [{ pfad: "images/produkte/vin.webp", alt: "VIN" }],
  }, 0);
  assert.equal(produkt.fahrgestellnummer, undefined);
  assert.equal(produkt.technische_daten.length, 0);
  const mitFeld = produktAusImport({
    slug: "vin-feld",
    name: "Feld",
    unterkategorie: "Hochlader",
    bilder: [{ pfad: "images/produkte/vin.webp", alt: "Feld" }],
  }, 0);
  mitFeld.vin = "WVWZZZ";
  const issues = pruefeProdukte([mitFeld]);
  assert.ok(issues.some((issue) => issue.includes("vin")));
});

test("Angebot läuft vom ersten bis zum letzten Tag und danach nicht mehr", () => {
  const eintrag = { von: "2026-12-01", bis: "2026-12-02", titel: "Test" };
  assert.equal(imZeitraum(eintrag, "2026-11-30"), false);
  assert.equal(imZeitraum(eintrag, "2026-12-01"), true);
  assert.equal(imZeitraum(eintrag, "2026-12-02"), true);
  assert.equal(imZeitraum(eintrag, "2026-12-03"), false);
  assert.equal(imZeitraum({ titel: "Offen" }, "2026-12-03"), true);
  const rest = ohneAbgelaufene([eintrag, { bis: "", titel: "Bleibt" }], "2026-12-03");
  assert.equal(rest.length, 1);
  assert.equal(rest[0].titel, "Bleibt");
});

test("Zubehör-Slug wird zum Link, Roh-HTML nicht", () => {
  const ziel = produktAusImport({
    slug: "fuss-probe",
    name: "Fuß <x>",
    unterkategorie: "Zaunzubehör",
    artikelnummer: "1",
    bilder: [{ pfad: "images/produkte/fuss.webp", alt: "Fuß" }],
  }, 0);
  const produkt = produktAusImport({
    slug: "zaun-probe",
    name: "Zaun",
    unterkategorie: "Bauzaun",
    artikelnummer: "2",
    zubehoer: ["fuss-probe", "1"],
    bilder: [{ pfad: "images/produkte/zaun.webp", alt: "Zaun" }],
  }, 1);
  const html = hauptteil(produkt, [produkt, ziel]);
  assert.match(html, /href="\.\.\/\.\.\/produkt\/fuss-probe\/"/);
  assert.match(html, /Fuß &lt;x&gt;/);
  assert.equal(html.match(/fuss-probe/g).length, 1);
  assert.doesNotMatch(html, /<x>/);
});

test("Rohbild wird im Produkt auf WebP gezeigt", () => {
  const daten = { bilder: [{ pfad: "images/produkte/neu.jpg", alt: "Neu", breite: 10, hoehe: 10 }] };
  const paare = new Map([["images/produkte/neu.jpg", { pfad: "images/produkte/neu.webp", klein: "images/produkte/neu-640.webp" }]]);
  assert.equal(tragePfadeEin(daten, paare), true);
  assert.equal(daten.bilder[0].pfad, "images/produkte/neu.webp");
  assert.equal(daten.bilder[0].breite, 1200);
  assert.equal(daten.bilder[0].hoehe, 900);
});

test("Editor versteckt Technikfelder und hält die Pflichtfelder", () => {
  const text = fs.readFileSync(".pages.yml", "utf8");
  const { configuration, diagnostics } = parseConfigurationSource(text);
  assert.deepEqual(diagnostics, []);
  assert.equal(configuration.settings.content.merge, true);
  const inhalt = (name) => configuration.content.find((eintrag) => eintrag.name === name);
  const feld = (felder, name) => felder.find((eintrag) => eintrag.name === name);

  const aktuell = inhalt("aktuelles").fields;
  const weg = feld(aktuell, "weg");
  assert.equal(weg.hidden, true);
  assert.notEqual(weg.required, true);
  for (const name of ["preis", "bildKlein", "breite", "hoehe"]) {
    assert.equal(feld(aktuell, name).hidden, true, name);
    assert.notEqual(feld(aktuell, name).required, true, name);
  }
  assert.deepEqual(
    aktuell.filter((eintrag) => eintrag.required === true).map((eintrag) => eintrag.name),
    ["titel", "text", "bild", "alt", "typ", "art", "gruppe"],
  );
  const art = feld(aktuell, "art");
  assert.notEqual(art.hidden, true);
  assert.deepEqual(art.options.values, [
    { value: "miete", label: "Nur Miete" },
    { value: "kauf", label: "Nur Kauf" },
    { value: "beides", label: "Miete und Kauf" },
  ]);
  for (const name of ["angebotspreis", "streichpreis", "von", "bis"]) {
    const eintrag = feld(aktuell, name);
    assert.notEqual(eintrag.hidden, true, name);
    assert.match(eintrag.description, /Nur bei Angebot ausfüllen/);
  }

  const produkte = inhalt("produkte").fields;
  for (const name of ["quelle", "liste", "seite", "layout", "bildzuschnitt", "bestellslug"]) {
    assert.equal(feld(produkte, name).hidden, true, name);
  }
  assert.equal(feld(produkte, "liste").default, true);
  assert.equal(feld(produkte, "seite").default, true);
  const bilder = feld(produkte, "bilder").fields;
  for (const name of ["breite", "hoehe", "klein"]) {
    assert.equal(feld(bilder, name).hidden, true, name);
    assert.notEqual(feld(bilder, name).required, true, name);
  }
  assert.equal(feld(bilder, "pfad").required, true);
  assert.notEqual(feld(bilder, "pfad").hidden, true);
  assert.equal(feld(bilder, "alt").required, true);
  assert.match(feld(bilder, "alt").description, /Was ist auf dem Bild zu sehen/);
  assert.deepEqual(
    produkte.filter((eintrag) => eintrag.required === true).map((eintrag) => eintrag.name),
    ["name", "slug", "kategorie", "unterkategorie", "status"],
  );
  const status = feld(produkte, "status");
  assert.equal(status.default, "ausgeblendet");
  assert.deepEqual(status.options.values.map((wert) => wert.value), ["verfuegbar", "verkauft", "ausgeblendet", "demnaechst"]);
  assert.equal(feld(produkte, "varianten").hidden, true);
  assert.equal(feld(produkte, "einzelstueck").hidden, true);
  assert.equal(feld(produkte, "slug").description, "Am besten kurzname-nummer, z. B. bauzaun-10075; nach dem ersten Speichern nicht ändern.");
  assert.equal(feld(produkte, "artikelnummer").description, "Nur Lieferantennummer eintragen, sonst leer lassen; nie selbst erfinden.");
  assert.equal(feld(produkte, "unterkategorie").description, "Gespeichert wird nur der Name hinter der Hauptkategorie.");
  assert.equal(feld(produkte, "technische_daten").label, "Angaben in der Tabelle");
  assert.equal(feld(produkte, "pdf").label, "Link zum PDF-Datenblatt");
  assert.equal(feld(produkte, "pdf").description, "PDF vom Hersteller, für alle Produktarten.");
  assert.equal(feld(produkte, "abschnitt").description, "Zwischenüberschrift auf der Seite Kaufen, unter der die Kachel steht.");
  assert.equal(feld(produkte, "sortierung").description, "Stelle auf der Seite Kaufen. Eine kleine Zahl steht weiter vorn.");
  const unter = feld(produkte, "unterkategorie").options.values;
  assert.deepEqual(unter.map((wert) => wert.value), [
    "Bauzaun", "Absperrgitter", "Bodenleitschwellen", "Schleusen", "Bühnen", "Zaunzubehör",
    "Türen & Tore", "Sichtschutz & Planen", "Verkehrsschilder", "Absperrschranken", "Leitbaken",
    "Schilder", "Gefahrzeichen", "Vorschriftzeichen", "Richtzeichen", "Verkehrseinrichtungen",
    "Hochlader", "Planenanhänger", "Kofferanhänger", "Fahrzeugtransporter", "Kühlanhänger",
  ]);
  assert.equal(unter.find((wert) => wert.value === "Kofferanhänger").label, "Anhänger › Kofferanhänger");
  const zustand = feld(produkte, "zustand");
  assert.equal(zustand.type, "select");
  assert.equal(zustand.hidden, undefined);
  assert.match(zustand.description, /Mieten und Kaufen regeln die Schalter oben/);
  assert.deepEqual(zustand.options.values, [
    { value: "neu", label: "neu" },
    { value: "gebraucht", label: "gebraucht" },
  ]);
  const zubehoer = feld(produkte, "zubehoer");
  assert.equal(zubehoer.options.label, "{fields.name} ({fields.artikelnummer}, {fields.unterkategorie})");
  assert.equal(zubehoer.options.value, "{fields.slug}");
  assert.match(String(zubehoer.options.search), /unterkategorie/);
  assert.match(String(zubehoer.options.search), /kategorie/);
  assert.deepEqual(
    produkte.filter((eintrag) => eintrag.hidden !== true).map((eintrag) => eintrag.name),
    [
      "name", "artikelnummer", "slug", "kategorie", "unterkategorie", "mieten", "kaufen", "status",
      "kurzbeschreibung", "kurzmass", "beschreibung", "technische_daten", "bilder",
      "preisAnzeigen", "preis", "zubehoer", "abschnitt", "sortierung", "pdf",
      "zustand", "zgg", "nutzlast", "ladeflaeche", "baujahr", "tuevBis",
    ],
  );
  for (const name of ["zgg", "nutzlast", "ladeflaeche", "baujahr", "tuevBis"]) {
    assert.match(feld(produkte, name).description, /Nur bei Anhängern ausfüllen, sonst leer lassen/);
  }
  assert.deepEqual(
    produkte.filter((eintrag) => eintrag.type === "object").map((eintrag) => eintrag.name),
    ["technische_daten", "bilder"],
  );
});

test("Pages-CMS-Schema von hunvreus/pagescms lässt .pages.yml durch", () => {
  assert.match(PAGESCMS_STAND, /^[0-9a-f]{40}$/);
  assert.deepEqual(pagesCmsFehler(fs.readFileSync(".pages.yml", "utf8")), []);
  const kaputt = "content:\n  - name: beitrag\n    type: collection\n    path: content/beitrag\n    view:\n      sort: datum\n";
  const fehler = pagesCmsFehler(kaputt);
  assert.ok(fehler.some((zeile) => zeile.includes("'sort' must be an array of strings.")), fehler.join("\n"));
});

test("Pages-CMS-Link enthält /github/", () => {
  assert.equal(CMS_URL, "https://app.pagescms.org/github/pengelhard/amk-engelhardt/main");
  for (const datei of ["admin/index.html", "docs/editor-anleitung.md", "README.md", "AGENTS.md"]) {
    const text = fs.readFileSync(datei, "utf8");
    assert.ok(text.includes(CMS_URL), datei);
    assert.equal(text.includes(["https://app.pagescms.org", "/pengelhard/"].join("")), false, datei);
  }
  assert.deepEqual(pruefeRedaktion().filter((issue) => issue.includes("Pages")), []);
});

test("Redaktion bleibt ohne VIN-Feld und mit einem Veröffentlichungs-Workflow", () => {
  const issues = pruefeRedaktion();
  assert.deepEqual(issues, []);
  const seite = fs.readFileSync(".github/workflows/site.yml", "utf8");
  assert.match(seite, /cron:/);
  assert.doesNotMatch(fs.readFileSync(".github/workflows/verify.yml", "utf8"), /deploy-pages/);
});
