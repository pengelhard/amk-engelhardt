import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ladeProdukte } from "./produkte-lib.mjs";
import { ladeFreigabe, offenePunkte, pruefeFreigabe, schalteBlock } from "./freigabe-block.mjs";

test("Freigabe-Blöcke decken genau die KK-Neuimporte", () => {
  const produkte = ladeProdukte();
  const definition = ladeFreigabe();
  assert.deepEqual(pruefeFreigabe(produkte, definition), []);
  const neu = produkte.filter((produkt) => produkt.herkunft === "kk-katalog");
  assert.equal(neu.length, 54);
  assert.equal(neu.filter((produkt) => produkt.status === "ausgeblendet").length, 17);
  assert.equal(produkte.some((produkt) => produkt.artikelnummer === "10077.0"), false);
  assert.equal(definition.bloecke.some((block) => block.slugs.includes("hochlader")), false);
  const paletten = definition.bloecke.find((block) => block.nummer === 2);
  assert.equal(paletten.slugs.includes("transportstaender-10059"), true);
  assert.equal(paletten.slugs.includes("zubehoer-10067"), true);
  assert.equal(definition.bloecke.find((block) => block.nummer === 1).slugs.includes("zubehoer-10036"), true);
});

test("Offene Punkte markieren Foto, Text und die bekannten Widersprüche", () => {
  const produkte = ladeProdukte();
  const definition = ladeFreigabe();
  const von = (nummer) => produkte.find((produkt) => produkt.artikelnummer === nummer);
  const punkte = (nummer) => offenePunkte(von(nummer), definition.offen[von(nummer).slug]).join(" | ");
  assert.equal(punkte("10059"), "");
  assert.match(punkte("10019"), /Kategorie unklar/);
  assert.match(punkte("10032"), /Kategorie unklar/);
  assert.match(punkte("10035"), /Kategorie unklar/);
  assert.match(punkte("10036"), /Kein Text und keine technischen Daten/);
  assert.match(punkte("10067"), /Kein Text und keine technischen Daten/);
  for (const nummer of ["10022", "10033", "10046", "10049", "10049.1", "10069"]) {
    assert.match(punkte(nummer), /Nur Foto/, nummer);
  }
  assert.match(punkte("10050"), /Foto folgt/);
  assert.equal(punkte("10051.1"), "");
  assert.match(punkte("10023.2"), /Text falsch/);
  assert.equal(punkte("10072.1"), "");
  for (const nummer of ["10027.2", "10045", "10056", "10066.2"]) {
    assert.match(punkte(nummer), /Kein Text und keine technischen Daten/, nummer);
  }
  assert.equal(offenePunkte(von("10075.4")).length, 0);
});

test("Freischalten schreibt nur mit dem Schalter und lässt liste stehen", () => {
  const start = fs.mkdtempSync(path.join(os.tmpdir(), "amk-freigabe-"));
  const dir = path.join(start, "content/produkte");
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(path.join(start, "data"), { recursive: true });
  const slug = "zubehoer-probe";
  const datei = path.join(dir, `${slug}.json`);
  const produkt = {
    artikelnummer: "90077",
    name: "Probe",
    slug,
    herkunft: "kk-katalog",
    status: "ausgeblendet",
    liste: false,
    kurzbeschreibung: "Satz",
    beschreibung: "Satz",
    technische_daten: [],
    bilder: [{ pfad: "images/produkte/probe.webp", alt: "Probe" }],
  };
  fs.writeFileSync(datei, `${JSON.stringify(produkt, null, 2)}\n`);
  fs.writeFileSync(path.join(start, "data/freigabe-bloecke.json"), JSON.stringify({
    bloecke: [{ nummer: 1, name: "Probe", slugs: [slug] }],
    offen: {},
  }));
  const geladen = [{ ...produkt, _datei: `content/produkte/${slug}.json` }];
  const anzeige = schalteBlock(start, 1, { schreiben: false, produkte: geladen });
  assert.equal(anzeige.ok, true);
  assert.match(fs.readFileSync(datei, "utf8"), /ausgeblendet/);
  const geschrieben = schalteBlock(start, 1, { schreiben: true, produkte: geladen });
  assert.equal(geschrieben.ok, true);
  const nachher = JSON.parse(fs.readFileSync(datei, "utf8"));
  assert.equal(nachher.status, "verfuegbar");
  assert.equal(nachher.liste, false);
  assert.equal(nachher.name, "Probe");
});
