import fs from "node:fs";
import path from "node:path";

const MASS = /(\d+(?:[.,]\d+)?)\s*[×xX*]\s*(\d+(?:[.,]\d+)?)\s*m(?!m)/i;

export function zahlAus(text) {
  const wert = Number(String(text || "").replace(",", "."));
  return Number.isFinite(wert) ? wert : NaN;
}

export function meterText(zahl) {
  const rund = Math.round(zahl * 10) / 10;
  if (!Number.isFinite(rund)) return "";
  if (Math.abs(rund - Math.round(rund)) < 0.05) return String(Math.round(rund));
  return rund.toFixed(1).replace(".", ",");
}

export function massAus(text) {
  const treffer = MASS.exec(String(text || ""));
  if (!treffer) return null;
  const laenge = zahlAus(treffer[1]);
  const hoehe = zahlAus(treffer[2]);
  if (laenge < 0.2 || laenge > 40 || hoehe < 0.2 || hoehe > 40) return null;
  return { laenge: meterText(laenge), hoehe: meterText(hoehe) };
}

function zuordnung(taxonomie) {
  const map = new Map();
  for (const gruppe of taxonomie.gruppen || []) {
    for (const kategorie of gruppe.kategorien || []) {
      for (const unter of kategorie.unter || []) map.set(unter, { gruppe, kategorie });
    }
  }
  return map;
}

function sichtbar(produkt) {
  return produkt && (produkt.status === "verfuegbar" || produkt.status === "demnaechst");
}

export function katalogDaten(produkte, taxonomie) {
  const orte = zuordnung(taxonomie);
  const liste = [];
  const facetten = {};
  for (const produkt of produkte) {
    if (!sichtbar(produkt)) continue;
    const ort = orte.get(produkt.unterkategorie);
    if (!ort) continue;
    const bild = (produkt.bilder || [])[0] || {};
    const mass = massAus(produkt.kurzmass || "");
    const modi = [];
    if (produkt.mieten === true) modi.push("miete");
    if (produkt.kaufen !== false) modi.push("kauf");
    const eintrag = {
      slug: produkt.slug,
      name: produkt.name,
      bild: bild.pfad || "",
      alt: bild.alt || produkt.name || "",
      kurz: produkt.kurzmass || "",
      nr: String(produkt.artikelnummer || "").trim(),
      modi,
      gruppe: ort.gruppe.id,
      kategorie: ort.kategorie.id,
      layout: ort.kategorie.layout || "raster",
      status: produkt.status,
      korb: ort.gruppe.korb || "",
    };
    const arten = Array.isArray(produkt.bestellarten)
      ? produkt.bestellarten.filter((art) => art && typeof art === "object" && art.id && art.name).map((art) => ({
        id: String(art.id),
        name: String(art.name),
        standard: Number(art.standard) || 0,
        einheit: art.einheit || "stk",
        hinweis: art.hinweis || "",
      }))
      : [];
    if (arten.length) eintrag.bestellarten = arten;
    const bilder = (produkt.bilder || []).slice(0, 6).filter((bild) => bild && bild.pfad).map((bild) => ({
      src: bild.pfad,
      alt: bild.alt || produkt.name || "",
    }));
    if (bilder.length) eintrag.bilder = bilder;
    if (mass) {
      eintrag.laenge = mass.laenge;
      eintrag.hoehe = mass.hoehe;
      if (ort.kategorie.filter === "mass") {
        const facet = facetten[ort.kategorie.id] || { laenge: [], hoehe: [] };
        if (!facet.laenge.includes(mass.laenge)) facet.laenge.push(mass.laenge);
        if (!facet.hoehe.includes(mass.hoehe)) facet.hoehe.push(mass.hoehe);
        facetten[ort.kategorie.id] = facet;
      }
    }
    liste.push(eintrag);
  }
  const sortMeter = (a, b) => zahlAus(a) - zahlAus(b);
  for (const facet of Object.values(facetten)) {
    facet.laenge.sort(sortMeter);
    facet.hoehe.sort(sortMeter);
  }
  return { produkte: liste, facetten };
}

function esc(wert) {
  return String(wert ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function katalogPfade(taxonomie) {
  const pfade = [];
  for (const welt of taxonomie.welten || []) {
    pfade.push({ welt, gruppe: null, kategorie: null, teile: [welt.pfad] });
    for (const gruppe of taxonomie.gruppen || []) {
      pfade.push({ welt, gruppe, kategorie: null, teile: [welt.pfad, gruppe.slug] });
      for (const kategorie of gruppe.kategorien || []) {
        pfade.push({
          welt,
          gruppe,
          kategorie,
          teile: [welt.pfad, gruppe.slug, kategorie.slug],
        });
        if (kategorie.slug !== gruppe.slug) {
          pfade.push({
            welt,
            gruppe,
            kategorie,
            teile: [welt.pfad, kategorie.slug],
          });
        }
      }
    }
  }
  return pfade;
}

export function katalogHtml(site, eintrag) {
  const texte = site.texte || {};
  const weltLabel = texte[eintrag.welt.labelKey] || "";
  const titel = [weltLabel, eintrag.gruppe && eintrag.gruppe.label, eintrag.kategorie && eintrag.kategorie.label, site.name || ""]
    .filter(Boolean)
    .join(" – ");
  const tiefe = eintrag.teile.length;
  const prefix = "../".repeat(tiefe);
  const ebene = eintrag.kategorie ? "kategorie" : (eintrag.gruppe ? "gruppe" : "welt");
  return `<!DOCTYPE html>
<html lang="de" data-welt="${esc(eintrag.welt.id)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>${esc(titel)}</title>
  <link rel="icon" href="${esc(prefix)}assets/logo.png" type="image/png">
</head>
<body>
  <a class="skip" href="#inhalt">Zum Inhalt</a>
  <div class="top"><header class="site-header"><div class="wrap header-bar"></div></header></div>
  <main id="inhalt" data-katalog data-root="${esc(prefix)}" data-welt="${esc(eintrag.welt.id)}" data-ebene="${esc(ebene)}" data-gruppe="${esc(eintrag.gruppe ? eintrag.gruppe.id : "")}" data-kategorie="${esc(eintrag.kategorie ? eintrag.kategorie.id : "")}">
    <div class="wrap katalog">
      <h1></h1>
      <p class="katalog-lead"></p>
      <div class="welt-schalter" role="group"></div>
      <div class="kat-sentinel" data-kat-sentinel></div>
      <div class="kat-leiste" data-kat-leiste><div class="kat-kacheln" data-kat-kacheln></div></div>
      <div class="kat-werkzeug">
        <div class="chip-reihe" data-unterchips></div>
        <button type="button" class="btn btn-line" data-filter-auf hidden></button>
      </div>
      <p class="katalog-ergebnis" data-ergebnis></p>
      <section class="katalog-rechner" data-helfer hidden></section>
      <p class="katalog-kontakt" data-kontakt hidden></p>
      <div class="katalog-raster" data-raster></div>
      <p class="katalog-mehr"><button type="button" class="btn" data-mehr hidden></button></p>
    </div>
  </main>
  <footer class="site-footer"><ul class="footer-links"></ul></footer>
  <nav class="tabbar" aria-label="Schnellnavigation"></nav>
  <div class="menu" id="menue"></div>
  <script></script>
</body>
</html>
`;
}

export function schreibeKatalogSeiten(start, site) {
  const taxonomie = site.taxonomie || {};
  for (const eintrag of katalogPfade(taxonomie)) {
    const datei = path.join(start, ...eintrag.teile, "index.html");
    fs.mkdirSync(path.dirname(datei), { recursive: true });
    fs.writeFileSync(datei, katalogHtml(site, eintrag));
  }
}
