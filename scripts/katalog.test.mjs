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
  const mieteZaun = [
    "bauzaun-10075", "bauzaun-10075-1", "bauzaun-10075-3",
    "bauzaun-10029", "bauzaun-10029-1", "bauzaun-10020",
    "bauzaun-10042-0", "bauzaun-10074-0", "bauzaun-10038-0", "bauzaun-10031",
    "sichtschutz-10037-2",
    "tor-10028", "tor-10028-0", "tor-10028-1", "tor-10028-2", "tor-10028-3",
    "absperrung-10026", "absperrung-10025-0", "absperrung-10041", "absperrung-10023", "absperrung-10064",
    "absperrung-10025-4",
    "absperrung-10047", "absperrung-10047-1", "absperrung-10048",
    "schwelle-10005-4", "schwelle-10005-2", "schwelle-10005-3",
    "zubehoer-10008", "zubehoer-10008-1", "zubehoer-10008-2", "zubehoer-10008-3",
    "zubehoer-10011",
  ];
  const zaunMiete = daten.produkte.filter((eintrag) => eintrag.gruppe === "zaun" && eintrag.modi.includes("miete")).map((eintrag) => eintrag.slug).sort();
  assert.deepEqual(zaunMiete, [...mieteZaun].sort());
  const weg = [
    "zubehoer-10015", "zubehoer-10015-1", "zubehoer-10024-6", "zubehoer-10024-7", "zubehoer-10057", "zubehoer-10058",
    "zubehoer-10058-3", "zubehoer-10059-5", "zubehoer-10059-7", "zubehoer-10062", "zubehoer-10063", "zubehoer-10072",
    "zubehoer-10072-1", "zubehoer-10072-2", "zubehoer-10072-3", "zubehoer-10077", "transportstaender-10059",
    "zubehoer-10009", "zubehoer-10009-1", "zubehoer-10009-2", "zubehoer-10007-1", "zubehoer-10010-1",
    "zubehoer-10022-3", "zubehoer-10022-5", "zubehoer-10034-2", "zubehoer-10066", "sichtschutz-10017",
    "fuss-10006", "zubehoer-10005-1", "zubehoer-10002-1", "plane-10012", "bauzaun-10069-7", "bauzaun-10075-4",
  ];
  for (const slug of weg) {
    const eintrag = daten.produkte.find((produkt) => produkt.slug === slug);
    assert.ok(eintrag, slug);
    assert.equal(eintrag.modi.includes("kauf"), true, slug);
    assert.equal(eintrag.modi.includes("miete"), false, slug);
  }
  assert.equal(daten.produkte.some((eintrag) => eintrag.modi.includes("miete") && /Palette|Lagergestell|Stacheldraht/i.test(eintrag.name)), false);
  const k1 = daten.produkte.find((eintrag) => eintrag.slug === "fuss-10006-2");
  assert.equal(k1.gruppe, "verkehr");
  assert.equal(k1.kategorie, "schilder");
  assert.deepEqual(k1.modi, ["miete", "kauf"]);
  assert.equal(k1.lead, "Fußplatte (K1) für Baken und Verkehrsschilder.");
  const paneel = daten.produkte.find((eintrag) => eintrag.slug === "sichtschutz-10037-2");
  assert.equal(paneel.kategorie, "bauzaun");
  assert.equal(paneel.abschnittLabel, "Bauzäune 2,0 m Höhe");
  assert.equal(paneel.modi.includes("miete"), true);
  assert.equal(daten.produkte.some((eintrag) => eintrag.kategorie === "sichtschutz" && eintrag.modi.includes("miete")), false);
});

function abschnittReihe(produkte, kategorie) {
  const gesehen = new Set();
  const reihe = [];
  const sortiert = produkte
    .filter((eintrag) => eintrag.kategorie === kategorie)
    .slice()
    .sort((a, b) => a.abschnittRang - b.abschnittRang || a.slug.localeCompare(b.slug, "de"));
  for (const eintrag of sortiert) {
    if (gesehen.has(eintrag.abschnittId)) continue;
    gesehen.add(eintrag.abschnittId);
    reihe.push(eintrag.abschnittLabel);
  }
  return reihe;
}

test("Bauzaun- und Zubehörabschnitte folgen der Taxonomie", () => {
  const taxonomie = JSON.parse(fs.readFileSync(path.join(root, "site/taxonomie.json"), "utf8"));
  const vorwaerts = katalogDaten(ladeProdukte(root), taxonomie);
  const rueckwaerts = katalogDaten(ladeProdukte(root).slice().reverse(), taxonomie);
  assert.deepEqual(abschnittReihe(vorwaerts.produkte, "bauzaun"), [
    "Bauzäune 2,0 m Höhe",
    "Bauzäune 1,2 m Höhe",
    "Bauzäune 2,5 m Höhe",
  ]);
  assert.deepEqual(abschnittReihe(rueckwaerts.produkte, "bauzaun"), abschnittReihe(vorwaerts.produkte, "bauzaun"));
  const label = (daten, slug) => daten.produkte.find((eintrag) => eintrag.slug === slug).abschnittLabel;
  for (const slug of ["bauzaun-10075", "bauzaun-10029", "bauzaun-10020", "sichtschutz-10037-2", "bauzaun-10075-4"]) {
    assert.equal(label(vorwaerts, slug), "Bauzäune 2,0 m Höhe", slug);
  }
  for (const slug of ["bauzaun-10042-0", "bauzaun-10031", "bauzaun-10074-0", "bauzaun-10069-7"]) {
    assert.equal(label(vorwaerts, slug), "Bauzäune 1,2 m Höhe", slug);
  }
  assert.equal(label(vorwaerts, "bauzaun-10044-2"), "Bauzäune 2,5 m Höhe");
  assert.equal(vorwaerts.produkte.some((eintrag) => eintrag.abschnittLabel === "Mobilzäune"), false);
  assert.equal(vorwaerts.produkte.some((eintrag) => /3,5 × 2,0 m$/.test(eintrag.abschnittLabel)), false);
  assert.deepEqual(abschnittReihe(vorwaerts.produkte, "zubehoer"), [
    "Füße & Bodenplatten",
    "Schellen",
    "Erdspieße & Erdnägel",
    "Streben & Sicherung",
    "Paletten & Lagergestelle",
    "Laufräder & Kupplungen",
    "Tor-Beschläge & Halter",
  ]);
  assert.deepEqual(abschnittReihe(rueckwaerts.produkte, "zubehoer"), abschnittReihe(vorwaerts.produkte, "zubehoer"));
  const laufrad = vorwaerts.produkte.filter((eintrag) => eintrag.abschnittLabel === "Laufräder & Kupplungen").map((eintrag) => eintrag.name).sort();
  const halter = vorwaerts.produkte.filter((eintrag) => eintrag.abschnittLabel === "Tor-Beschläge & Halter").map((eintrag) => eintrag.name).sort();
  assert.deepEqual(laufrad, [
    "Adapter",
    "Kupplung für 3 m Zaun",
    "Kupplung spezial Profi PRESS",
    "Laufrad",
    "Laufrad (Gummirad)",
  ]);
  assert.deepEqual(halter, [
    "Drehgelenk SPEZIAL (Torscharnier)",
    "Drehtorlaufring",
    "Stacheldrahthalter",
    "Stacheldrahthalter 45°",
    "Stacheldrahthalter V",
    "Ständer Holzbauzaun",
  ]);
  const paletten = vorwaerts.produkte.filter((eintrag) => eintrag.abschnittLabel === "Paletten & Lagergestelle").map((eintrag) => eintrag.name);
  assert.equal(paletten.some((name) => /Schrankenzaun|Leitbake/i.test(name)), false);
  for (const slug of ["zubehoer-10024-6", "zubehoer-10024-7"]) {
    const eintrag = vorwaerts.produkte.find((produkt) => produkt.slug === slug);
    assert.equal(eintrag.gruppe, "verkehr", slug);
    assert.equal(eintrag.kategorie, "schilder", slug);
    assert.equal(eintrag.abschnittLabel, "Schilder-Zubehör", slug);
  }
  assert.equal(vorwaerts.produkte.some((eintrag) => eintrag.gruppe === "zaun" && /Lagergestell für (Kunststoff-Schrankenzäune|Leitbaken)/.test(eintrag.name)), false);
});
