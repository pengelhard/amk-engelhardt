import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { aktionen, baueIndex, suchen } from "./suche-kern.mjs";
import { ladeProdukte } from "./produkte-lib.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("der Index enthält jedes verfügbare Produkt genau einmal", () => {
  const produkte = ladeProdukte(root);
  const index = JSON.parse(fs.readFileSync(path.join(root, "data/suche.json"), "utf8"));
  const soll = baueIndex(produkte).map((eintrag) => eintrag.slug).sort();
  const ist = index.map((eintrag) => eintrag.slug).sort();
  assert.deepEqual(ist, soll);
  assert.equal(new Set(ist).size, ist.length);
  const ausgeblendet = produkte.filter((produkt) => produkt.status !== "verfuegbar" && produkt.kategorie !== "Anhänger").map((produkt) => produkt.slug);
  for (const slug of ausgeblendet) assert.equal(ist.includes(slug), false, slug);
  assert.equal(ist.includes("hochlader"), true);
});

test("Mieten und Kaufen erscheinen nur, wenn der Artikel das anbietet", () => {
  const index = JSON.parse(fs.readFileSync(path.join(root, "data/suche.json"), "utf8"));
  const produkte = new Map(ladeProdukte(root).map((produkt) => [produkt.slug, produkt]));
  for (const eintrag of index) {
    const quelle = produkte.get(eintrag.slug);
    const knopf = aktionen(eintrag);
    assert.equal(Boolean(knopf.miete), quelle.mieten === true, eintrag.slug);
    assert.equal(Boolean(knopf.kauf), quelle.kaufen === true, eintrag.slug);
    if (knopf.miete) assert.match(knopf.miete, /^(?:mieten\/\?gruppe=|produkt\/[^/]+\/\?modus=miete$)/);
    if (knopf.kauf) assert.match(knopf.kauf, /^(produkt\/|kaufen\/\?gruppe=)/);
  }
  const nurKauf = aktionen({ mieten: false, kaufen: true, miete: "mieten/?gruppe=zaun", kauf: "produkt/x/" });
  assert.equal(nurKauf.miete, "");
  assert.equal(nurKauf.kauf, "produkt/x/");
  const nurMiete = aktionen({ mieten: true, kaufen: false, miete: "mieten/?gruppe=zaun", kauf: "produkt/x/" });
  assert.equal(nurMiete.miete, "mieten/?gruppe=zaun");
  assert.equal(nurMiete.kauf, "");
});

test("Bauzaun, Zeichen 123 und der Tippfehler Bauzuan treffen", () => {
  const index = baueIndex(ladeProdukte(root));
  const bauzaun = suchen(index, "Bauzaun", "alle").map((eintrag) => eintrag.slug);
  assert.ok(bauzaun.includes("bauzaun-10075"), bauzaun.slice(0, 5).join(","));
  const gitter = suchen(index, "Gitter", "alle").map((eintrag) => eintrag.slug);
  assert.ok(gitter.includes("bauzaun-10075"));
  const zeichen = suchen(index, "Zeichen 123", "alle").map((eintrag) => eintrag.slug);
  assert.equal(zeichen[0], "schild-z123");
  const tipp = suchen(index, "Bauzuan", "alle").map((eintrag) => eintrag.slug);
  assert.ok(tipp.includes("bauzaun-10075"), tipp.slice(0, 8).join(","));
  const bake = suchen(index, "Bake", "alle").map((eintrag) => eintrag.name);
  assert.ok(bake.some((name) => /leitbake/i.test(name)), bake.slice(0, 5).join(","));
  const zaun = suchen(index, "zaun", "alle");
  assert.match(zaun[0].name, /bauzaun/i);
  const z101 = suchen(index, "z101", "alle").map((eintrag) => eintrag.slug);
  assert.ok(z101.includes("schild-z101"), z101.slice(0, 5).join(","));
  const hochlader = suchen(index, "hochlader", "alle").map((eintrag) => eintrag.slug);
  assert.ok(hochlader.includes("hochlader"), hochlader.slice(0, 5).join(","));
  const tempo = suchen(index, "tempo 30", "alle").map((eintrag) => eintrag.name);
  assert.ok(tempo.some((name) => /tempo 30/i.test(name) && !name.includes("|")), tempo.slice(0, 3).join(","));
});
