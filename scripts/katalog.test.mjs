import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { root } from "./lib.mjs";
import { katalogDaten, massAus, feldLaengeVon } from "../engine/build/catalog.mjs";
import { meterText, staenderText } from "../engine/js/modules/laufmeter.mjs";
import { ladeProdukte } from "./produkte-lib.mjs";

test("Maße bleiben in Metern und lassen Unsinn weg", () => {
  assert.deepEqual(massAus("3,5 × 2,0 m · 14 kg"), { laenge: "3,5", hoehe: "2" });
  assert.equal(massAus("1.1 mm"), null);
  assert.equal(massAus("0,001 m × 2 m"), null);
});

test("der Katalog zeigt Demnächst und blendet Verstecktes aus", () => {
  const taxonomie = JSON.parse(fs.readFileSync(path.join(root, "site/taxonomie.json"), "utf8"));
  const daten = katalogDaten(ladeProdukte(root), taxonomie);
  const slugs = daten.produkte.map((eintrag) => eintrag.slug);
  assert.equal(slugs.includes("hochlader"), false);
  assert.equal(slugs.includes("planenanhaenger"), true);
  assert.equal(daten.produkte.find((eintrag) => eintrag.slug === "planenanhaenger").status, "demnaechst");
  const text = JSON.stringify(daten.facetten);
  assert.equal(text.includes("0,001"), false);
  assert.equal(text.includes("0.001"), false);
  assert.ok(daten.facetten.bauzaun.laenge.includes("3,5"));
  assert.equal(daten.produkte.every((eintrag) => eintrag.abschnittId && eintrag.abschnittLabel), true);
  const felder = daten.produkte.find((eintrag) => eintrag.slug === "bauzaun-10075");
  assert.equal(felder.feldLaenge, 3.5);
  assert.equal(felder.bestellarten.find((art) => art.id === "set").felder, 30);
  assert.equal(meterText(felder, { einzelfeld: 10, set: 0 }), "= 35,0 m Gesamtlänge (10 × 3,5 m)");
  assert.equal(meterText(felder, { einzelfeld: 1, set: 1 }), "1 × Einzelfeld + 1 × Komplett-Ständer (30 Felder) = 108,5 m");
  assert.equal(staenderText(30), "= 105 m Gesamtlänge · 1 × Ständer inklusive");
  assert.equal(staenderText(42), "= 147 m Gesamtlänge · 1 × Ständer inklusive + 12 Felder");
  assert.equal(staenderText(60), "= 210 m Gesamtlänge · 2 × Ständer inklusive");
  assert.equal(staenderText(12), "");
  assert.equal(meterText(felder, { einzelfeld: 31, set: 0 }), "= 108,5 m Gesamtlänge · 1 × Ständer inklusive + 1 Feld");
  assert.equal(daten.produkte.some((eintrag) => eintrag.slug === "bauzaun-profi-set-30"), false);
  assert.equal(felder.dreissig, true);
  assert.equal(daten.produkte.filter((eintrag) => eintrag.feldLaenge && Math.abs(eintrag.feldLaenge - 2.2) < 0.05).every((eintrag) => eintrag.dreissig), true);
  const ausgleich = daten.produkte.find((eintrag) => eintrag.slug === "bauzaun-10029");
  assert.equal(meterText(ausgleich, { menge: 30 }), "= 66 m Gesamtlänge · 1 × Ständer inklusive");
  const gitter = daten.produkte.find((eintrag) => eintrag.slug === "absperrung-10026");
  assert.equal(gitter.dreissig, true);
  assert.equal(meterText(gitter, { menge: 30 }), "= 75 m Gesamtlänge · 1 × Ständer inklusive");
  assert.equal(meterText(gitter, { menge: 12 }), "= 30,0 m Gesamtlänge (12 × 2,5 m)");
  assert.equal(meterText({ feldLaenge: null, bestellarten: [] }, { menge: 4 }), "");
  const gruppen = new Map();
  for (const eintrag of daten.produkte) {
    gruppen.set(eintrag.abschnittId, (gruppen.get(eintrag.abschnittId) || 0) + 1);
  }
  assert.equal([...gruppen.values()].includes(0), false);
  assert.equal(feldLaengeVon("2.500 × 1.100 mm"), 2.5);
  assert.equal(daten.produkte.find((eintrag) => eintrag.slug === "absperrgitter-diagonal" || eintrag.name.includes("diagonal")).feldLaenge, undefined);
});
