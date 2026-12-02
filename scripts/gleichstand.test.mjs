import test from "node:test";
import assert from "node:assert/strict";
import { vergleiche } from "./gleichstand.mjs";

test("Kaufliste und Produktseiten bleiben am festgehaltenen Handstand", () => {
  const fund = vergleiche();
  assert.deepEqual(fund, []);
});
