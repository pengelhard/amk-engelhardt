import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { root } from "./lib.mjs";

function text(name) {
  return fs.readFileSync(path.join(root, name), "utf8");
}

test("Schalter verbindet die echten Seiten und die Welt bleibt gemerkt", () => {
  const css = text("css/design.css");
  const design = text("js/design.js");
  const suche = text("js/suche.js");
  const korb = text("js/merkzettel.js");
  const kauf = text("js/kauf.js");
  for (const datei of ["index.html", "mieten/index.html", "kaufen/index.html"]) {
    const seite = text(datei);
    assert.match(seite, /css\/design\.css/);
    assert.match(seite, /class="modus-schalter welt-schalter"/);
    assert.match(seite, /data-modus="miete"/);
    assert.match(seite, /data-modus="kauf"/);
    assert.match(seite, /role="group"/);
  }
  assert.match(text("mieten/index.html"), /href="\.\.\/kaufen\/"/);
  assert.match(text("kaufen/index.html"), /href="\.\.\/mieten\/"/);
  assert.match(text("index.html"), /href="mieten\/"/);
  assert.match(text("index.html"), /href="kaufen\/"/);
  assert.match(css, /@view-transition/);
  assert.match(css, /navigation:\s*none/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /-webkit-tap-highlight-color:\s*transparent/);
  assert.doesNotMatch(css, /navigation:\s*auto/);
  assert.match(css, /--welt-miete:\s*#f5b400/);
  assert.match(css, /--welt-kauf:\s*#2e3236/);
  assert.match(css, /translateY\(-4px\)/);
  assert.match(css, /scale\(1\.04\)/);
  assert.match(css, /mix-blend-mode:\s*multiply/);
  assert.match(css, /260ms/);
  assert.match(css, /repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(design, /Preis auf Anfrage/);
  assert.doesNotMatch(css, /animation:[^;]*blink|@keyframes blink/);
  assert.match(design, /IntersectionObserver/);
  assert.match(design, /Alle anzeigen/);
  assert.match(design, /mieten\\\/\$/);
  assert.doesNotMatch(design, /sessionStorage/);
  assert.match(design, /ArrowRight/);
  assert.doesNotMatch(suche, /sessionStorage/);
  assert.match(korb, /ist-puls/);
  assert.match(korb, /ist-gehakt/);
  assert.doesNotMatch(korb, /sessionStorage\.setItem\("amk-modus"/);
  assert.match(kauf, /dort !== hier/);
  assert.match(text("js/nav.js"), /css\/design\.css/);
  assert.match(text("js/nav.js"), /js\/design\.js/);
});
