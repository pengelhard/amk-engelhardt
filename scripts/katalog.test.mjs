import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { root } from "./lib.mjs";
import { katalogDaten, massAus } from "../engine/build/catalog.mjs";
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
});
