import test from "node:test";
import assert from "node:assert/strict";
import { standardZeilen, startMengen } from "../engine/js/modules/aktion-kern.mjs";

const zaun = {
  slug: "bauzaun-10075",
  name: "Bauzaun Profi",
  bestellarten: [
    { id: "einzelfeld", name: "Einzelfeld", standard: 1, einheit: "felder" },
    { id: "set", name: "Komplett-Ständer", standard: 0, einheit: "stk" },
  ],
};

test("Bauzaun startet mit einem Einzelfeld und ohne Set", () => {
  const mengen = startMengen(zaun);
  assert.equal(mengen.einzelfeld, 1);
  assert.equal(mengen.set, 0);
  const zeilen = standardZeilen(zaun, "kauf", mengen);
  assert.equal(zeilen.length, 1);
  assert.equal(zeilen[0].qty, 1);
  assert.equal(zeilen[0].id, "kauf:bauzaun-10075:einzelfeld");
  assert.equal(zeilen.some((zeile) => zeile.qty === 30 || String(zeile.id).includes("set")), false);
});
