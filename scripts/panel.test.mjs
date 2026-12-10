import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { root } from "./lib.mjs";
import { plus30Menge } from "../engine/js/modules/feld-paket.mjs";
import { aktionOeffnen, aktionPop, naechsterSlug, navigationsSlugs, slugAusPfad, wischRichtung, wischZielErlaubt } from "../engine/js/modules/panel-state.mjs";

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

test("Highlight-Liste überspringt Infokacheln und blendet Pfeile bei einem Produkt aus", () => {
  const basis = "https://example.test/";
  const hrefs = [
    "produkt/bauzaun-10075/?modus=miete",
    "produkt/bauzaun-10075/?modus=kauf",
    "kaufen/?gruppe=zaun",
    "produkt/plane-10012/",
    "../aktuelles/",
  ];
  assert.deepEqual(navigationsSlugs(hrefs, basis, null), ["bauzaun-10075", "plane-10012"]);
  const bekannt = new Set(["bauzaun-10075"]);
  assert.deepEqual(navigationsSlugs(hrefs, "https://example.test/aktuelles/", bekannt), ["bauzaun-10075"]);
  assert.deepEqual(
    navigationsSlugs(["../produkt/schranke-10024-1/", "produkt/fehlt/"], "https://example.test/aktuelles/", null),
    ["schranke-10024-1", "fehlt"]
  );
  assert.equal(naechsterSlug(["bauzaun-10075"], "bauzaun-10075", 1), "bauzaun-10075");
  assert.equal(naechsterSlug(["bauzaun-10075", "plane-10012"], "bauzaun-10075", 1), "plane-10012");
  const quelle = fs.readFileSync(path.join(root, "engine/js/modules/panel.js"), "utf8");
  const stil = fs.readFileSync(path.join(root, "engine/css/components/panel.css"), "utf8");
  assert.match(quelle, /data-aktuelles/);
  assert.match(quelle, /stand\.folge/);
  assert.match(quelle, /pfeile\.hidden = liste\(\)\.length <= 1/);
  assert.match(stil, /\.produkt-panel-pfeile\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(stil, /min-width:\s*fit-content/);
  assert.match(stil, /flex-wrap:\s*wrap/);
  assert.match(stil, /overflow-wrap:\s*normal/);
  const katalog = fs.readFileSync(path.join(root, "engine/css/patterns/katalog.css"), "utf8");
  const script = fs.readFileSync(path.join(root, "engine/js/modules/catalog.js"), "utf8");
  assert.match(katalog, /--h-unter-top/);
  assert.match(script, /--h-unter-top/);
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
  assert.match(stil, /min\(960px, max\(720px, 64vw\)\)/);
  assert.match(stil, /\.produkt-panel-kopf-titel\s*\{[^}]*font-size:\s*var\(--fs-3\)/);
  assert.match(stil, /min-width:\s*800px\)\s*\{[^}]*\.produkt-panel-kopf-titel\s*\{[^}]*font-size:\s*var\(--fs-6\)/);
  assert.match(stil, /min-width:\s*800px\)[\s\S]*grid-template-columns:\s*minmax\(0,\s*1\.15fr\)\s*minmax\(22rem,\s*0\.9fr\)/);
  assert.match(stil, /\.produkt-panel-sprung\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(aktion, /zubehoerZiel/);
  assert.match(aktion, /dataset\.auto/);
  assert.match(quelle, /zubehoerZiel:\s*wahl/);
  assert.match(quelle, /el\.scrollTop = 0/);
  assert.match(quelle, /data-mengen-sprung/);
  assert.match(quelle, /Menge & Zubehör wählen ↓/);
  assert.match(quelle, /wischZielErlaubt\(event\.target, liste\(\)\.length\)/);
  assert.doesNotMatch(quelle, /preventDefault\(\)[\s\S]{0,80}href\s*=/);
});

test("Wisch wechselt nur bei klarem horizontalem Zug und nie auf Galerie oder Bedienelementen", () => {
  assert.equal(wischRichtung(59, 0), 0);
  assert.equal(wischRichtung(60, 0), -1);
  assert.equal(wischRichtung(-60, 0), 1);
  assert.equal(wischRichtung(-80, 60), 0);
  assert.equal(wischRichtung(-90, 60), 0);
  assert.equal(wischRichtung(-100, 60), 1);
  assert.equal(wischRichtung(100, -10), -1);
  function knoten(treffer) {
    return {
      closest(selektor) {
        return treffer.some((name) => selektor.split(",").some((teil) => teil.trim() === name)) ? this : null;
      },
    };
  }
  const text = knoten([]);
  const galerie = knoten([".produkt-panel-galerie"]);
  const buehne = knoten([".produkt-panel-buehne"]);
  const knopf = knoten(["button"]);
  const feld = knoten(["input"]);
  const label = knoten(["label"]);
  const link = knoten(["a"]);
  assert.equal(wischZielErlaubt(text, 2), true);
  assert.equal(wischZielErlaubt(text, 1), false);
  assert.equal(wischZielErlaubt(galerie, 3), false);
  assert.equal(wischZielErlaubt(buehne, 3), false);
  assert.equal(wischZielErlaubt(knopf, 3), false);
  assert.equal(wischZielErlaubt(feld, 3), false);
  assert.equal(wischZielErlaubt(label, 3), false);
  assert.equal(wischZielErlaubt(link, 3), false);
  assert.equal(wischZielErlaubt(null, 3), false);
});
