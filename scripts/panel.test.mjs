import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { root } from "./lib.mjs";
import { plus30Menge } from "../engine/js/modules/feld-paket.mjs";
import { aktionOeffnen, aktionPop, naechsterSlug, slugAusPfad } from "../engine/js/modules/panel-state.mjs";

test("Öffnen stellt die Produktadresse, Zurück die Katalogadresse und den Fokus", () => {
  const katalog = "/amk-engelhardt/kaufen/?gruppe=zaun&kat=bauzaune";
  const auf = aktionOeffnen({ offen: false, url: katalog, katalogUrl: "", fokus: "karte-bauzaun" }, "bauzaun-10075", "/amk-engelhardt/");
  assert.equal(auf.historie, "push");
  assert.equal(auf.url, "/amk-engelhardt/produkt/bauzaun-10075/");
  assert.equal(auf.katalogUrl, katalog);
  assert.equal(auf.fokus, "karte-bauzaun");
  const weiter = aktionOeffnen({ offen: true, url: auf.url, katalogUrl: auf.katalogUrl, fokus: auf.fokus }, "bauzaun-10075-1", "/amk-engelhardt/");
  assert.equal(weiter.historie, "replace");
  assert.equal(weiter.katalogUrl, katalog);
  assert.equal(weiter.url, "/amk-engelhardt/produkt/bauzaun-10075-1/");
  const zu = aktionPop(weiter);
  assert.equal(zu.offen, false);
  assert.equal(zu.url, katalog);
  assert.equal(zu.fokus, "karte-bauzaun");
  assert.equal(naechsterSlug(["bauzaun-10075", "bauzaun-10075-1"], "bauzaun-10075", 1), "bauzaun-10075-1");
  assert.equal(naechsterSlug(["bauzaun-10075"], "bauzaun-10075", 1), "bauzaun-10075");
  assert.equal(slugAusPfad("/amk-engelhardt/produkt/bauzaun-10075/"), "bauzaun-10075");
  assert.equal(slugAusPfad("/amk-engelhardt/kaufen/"), "");
});

test("der Ständer-Knopf springt von der Startmenge 1 auf 30 und zählt danach in 30er-Schritten", () => {
  assert.equal(plus30Menge(1), 30);
  assert.equal(plus30Menge("1"), 30);
  assert.equal(plus30Menge(30), 60);
  assert.equal(plus30Menge(60), 90);
  assert.equal(plus30Menge(5), 35);
  const aktion = fs.readFileSync(path.join(root, "engine/js/modules/product-actions.js"), "utf8");
  assert.match(aktion, /plus30Menge\(feld\.value\)/);
});

test("das Panel bleibt ein Dialog und lässt Links ohne Skript in Ruhe", () => {
  const quelle = fs.readFileSync(path.join(root, "engine/js/modules/panel.js"), "utf8");
  const stil = fs.readFileSync(path.join(root, "engine/css/components/panel.css"), "utf8");
  assert.match(quelle, /role="dialog"/);
  assert.match(quelle, /aria-modal="true"/);
  assert.match(quelle, /aria-labelledby="panel-titel"/);
  assert.match(quelle, /popstate/);
  assert.match(quelle, /pushState/);
  assert.match(quelle, /replaceState/);
  assert.match(quelle, /Escape/);
  assert.doesNotMatch(quelle, /data-panel-voll/);
  assert.doesNotMatch(quelle, /data-panel-modus/);
  assert.match(quelle, /data-galerie-vor/);
  assert.match(quelle, /data-panel-text/);
  assert.match(stil, /scrollbar-width:\s*none/);
  assert.match(stil, /overscroll-behavior:\s*contain/);
  assert.match(stil, /html\.panel-offen/);
  const aktion = fs.readFileSync(path.join(root, "engine/js/modules/product-actions.js"), "utf8");
  assert.doesNotMatch(aktion, /Keine Füße|Keine Schellen|Kein Sichtschutz/);
  assert.doesNotMatch(quelle, /data-wa|data-tel/);
  assert.match(quelle, /prefers-reduced-motion/);
  assert.match(stil, /translateX\(100%\)/);
  assert.match(stil, /max-height:\s*88dvh/);
  assert.match(stil, /translateY\(0\)/);
  assert.match(stil, /max\(480px, 40vw\)/);
  assert.doesNotMatch(quelle, /preventDefault\(\)[\s\S]{0,80}href\s*=/);
});
