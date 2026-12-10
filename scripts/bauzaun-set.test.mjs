import test from "node:test";
import assert from "node:assert/strict";
import { autoFuss, autoSchelle, setZeile, zubehoerZeile } from "../engine/js/modules/feld-paket.mjs";

test("Füße und Schellen rechnen mit, das Set in Dreißigerschritten", () => {
  assert.equal(autoFuss(1, false), 2);
  assert.equal(autoSchelle(1, false), 1);
  assert.equal(autoFuss(31, false), 32);
  assert.equal(autoSchelle(42, false), 42);
  assert.equal(autoFuss(2, true), 62);
  assert.equal(autoSchelle(2, true), 60);
  assert.equal(setZeile(1), "1 Set = 30 Felder = 105 m");
  assert.equal(setZeile(2), "2 Sets = 60 Felder = 210 m");
  const zeilen = zubehoerZeile(() => ({
    slug: "fuss-10005",
    name: "Betonfuß 31 kg",
    bild: "images/kk/fuss-10005.webp",
    korb: "bauzaun",
  }), "miete", "fuss-10005", "Betonfuß 31 kg", 2);
  assert.equal(zeilen.length, 1);
  assert.equal(zeilen[0].id, "miete:fuss-10005");
  assert.equal(zeilen[0].welt, "miete");
  assert.equal(zeilen[0].qty, 2);
  assert.equal(zubehoerZeile(null, "kauf", "", "Fuß", 0).length, 0);
});
