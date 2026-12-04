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
