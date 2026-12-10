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

function normName(text) {
  return String(text || "").toLocaleLowerCase("de");
}

export function vzNummer(text) {
  const treffer = String(text || "").match(/(\d{3,4})/);
  return treffer ? Number(treffer[1]) : 0;
}

export function feldLaengeVon(text) {
  const quelle = String(text || "");
  const mm = quelle.match(/(\d+(?:[.,]\d+)?)\s*[×xX*]\s*(\d+(?:[.,]\d+)?)\s*mm\b/i);
  const meter = quelle.match(/(\d+(?:[.,]\d+)?)\s*[×xX*]\s*(\d+(?:[.,]\d+)?)\s*m(?!m)/i);
  const nurMm = quelle.match(/(\d+(?:[.,]\d+)?)\s*mm\b/i);
  const roh = mm ? zahlAus(mm[1]) : (meter ? zahlAus(meter[1]) : (nurMm ? zahlAus(nurMm[1]) : NaN));
  if (!Number.isFinite(roh) || roh < 0.2 || roh > 40) return null;
  return Math.round(roh * 10) / 10;
}

function felderVon(art) {
  const treffer = String(art.hinweis || "").match(/(\d+)\s*Feld/i);
  if (treffer) return Number(treffer[1]);
  return 1;
}

function teilPasst(regel, produkt, mass) {
  const woerter = Array.isArray(regel.woerter) ? regel.woerter : [];
  if (woerter.length) {
    const name = normName(produkt.name);
    if (!woerter.some((wort) => name.includes(normName(wort)))) return false;
  } else if (!regel.hoehe && !regel.laenge) {
    return false;
  }
  if (regel.hoehe && (!mass || mass.hoehe !== regel.hoehe)) return false;
  if (regel.laenge && (!mass || mass.laenge !== regel.laenge)) return false;
  return true;
}

function staffelGruppen(items, label, groesse) {
  const map = new Map();
  const basen = [];
  for (const item of items) {
    const basis = item.vz || 0;
    if (!map.has(basis)) {
      map.set(basis, []);
      basen.push(basis);
    }
    map.get(basis).push(item);
  }
  basen.sort((a, b) => a - b);
  const gruppen = [];
  let aktuell = [];
  let zahl = 0;
  function flush() {
    if (!aktuell.length) return;
    const von = aktuell[0];
    const bis = aktuell[aktuell.length - 1];
    const name = von === bis ? `${label} Vz ${von}` : `${label} Vz ${von}–${bis}`;
    gruppen.push({ id: `vz-${von}-${bis}`, label: name, basen: aktuell.slice() });
    aktuell = [];
    zahl = 0;
  }
  for (const basis of basen) {
    const menge = map.get(basis).length;
    if (menge > groesse) {
      flush();
      gruppen.push({ id: `vz-${basis}-${basis}`, label: `${label} Vz ${basis}`, basen: [basis] });
      continue;
    }
    if (zahl && zahl + menge > groesse) flush();
    aktuell.push(basis);
    zahl += menge;
  }
  flush();
  const bloecke = gruppen.map((gruppe) => {
    const von = gruppe.basen[0];
    const bis = gruppe.basen[gruppe.basen.length - 1];
    return {
      von,
      bis,
      items: gruppe.basen.flatMap((basis) => map.get(basis)),
    };
  });
  const min = 4;
  const max = groesse + 3;
  let weiter = true;
  while (weiter) {
    weiter = false;
    for (let index = 0; index < bloecke.length; index += 1) {
      if (bloecke[index].items.length >= min) continue;
      const nachbarn = [bloecke[index - 1], bloecke[index + 1]].filter((nachbar) => (
        nachbar && nachbar.items.length <= groesse && nachbar.items.length + bloecke[index].items.length <= max
      ));
      nachbarn.sort((a, b) => a.items.length - b.items.length);
      const ziel = nachbarn[0];
      if (!ziel) continue;
      if (ziel === bloecke[index - 1]) {
        ziel.items.push(...bloecke[index].items);
        ziel.bis = bloecke[index].bis;
      } else {
        ziel.items.unshift(...bloecke[index].items);
        ziel.von = bloecke[index].von;
      }
      bloecke.splice(index, 1);
      weiter = true;
      break;
    }
  }
  return bloecke.map((block) => ({
    id: `vz-${block.von}-${block.bis}`,
    label: block.von === block.bis ? `${label} Vz ${block.von}` : `${label} Vz ${block.von}–${block.bis}`,
    items: block.items,
  }));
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
    if (arten.length) {
      eintrag.bestellarten = arten.map((art) => ({ ...art, felder: felderVon(art) }));
    }
    eintrag.lead = produkt.kurzbeschreibung || "";
    eintrag.text = String(produkt.beschreibung || "");
    eintrag.specs = (produkt.technische_daten || [])
      .filter((zeile) => zeile && zeile.schluessel && zeile.wert)
      .map((zeile) => [String(zeile.schluessel), String(zeile.wert)]);
    if (ort.kategorie.laufmeter) {
      const laenge = feldLaengeVon(produkt.kurzmass || "") || feldLaengeVon(produkt.name || "");
      if (laenge) eintrag.feldLaenge = laenge;
    }
    if (produkt.paket && Number(produkt.paket.felder) > 0) {
      eintrag.paket = {
        felder: Math.round(Number(produkt.paket.felder)),
        meter: Number(produkt.paket.meter) || 3.5,
        fuss: Math.round(Number(produkt.paket.fuss) || 31),
        schellen: Math.round(Number(produkt.paket.schellen) || 30),
      };
    } else if (ort.kategorie.dreissig) {
      eintrag.dreissig = true;
    }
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
    liste.push({ eintrag, ort, mass, vz: vzNummer(produkt.artikelnummer || produkt.name || "") });
  }
  const nachKategorie = new Map();
  for (const item of liste) {
    const key = `${item.ort.gruppe.id}/${item.ort.kategorie.id}`;
    if (!nachKategorie.has(key)) nachKategorie.set(key, []);
    nachKategorie.get(key).push(item);
  }
  let rang = 0;
  const navRang = new Map();
  function naechsterRang(id) {
    if (!navRang.has(id)) {
      rang += 1;
      navRang.set(id, rang);
    }
    return navRang.get(id);
  }
  for (const gruppe of taxonomie.gruppen || []) {
    for (const kategorie of gruppe.kategorien || []) {
      const items = nachKategorie.get(`${gruppe.id}/${kategorie.id}`) || [];
      if (!items.length) continue;
      const navId = kategorie.nav || kategorie.id;
      const navLabel = kategorie.navLabel || kategorie.label;
      if (kategorie.staffel) {
        const gruppen = staffelGruppen(items, kategorie.label, Number(kategorie.staffel) || 12);
        for (const block of gruppen) {
          const blockRang = naechsterRang(`${navId}-${block.id}`);
          for (const item of block.items) {
            item.eintrag.abschnittId = `${navId}-${block.id}`;
            item.eintrag.abschnittLabel = block.label;
            item.eintrag.abschnittRang = blockRang;
            item.eintrag.abschnittKategorie = kategorie.id;
          }
        }
        continue;
      }
      const teile = Array.isArray(kategorie.teile) ? kategorie.teile : [];
      for (const teil of teile) naechsterRang(`${kategorie.id}-${teil.id}`);
      for (const item of items) {
        const mass = item.mass || massAus(item.eintrag.name);
        const teil = teile.find((regel) => teilPasst(regel, { name: item.eintrag.name }, mass));
        if (teil) {
          item.eintrag.abschnittId = `${kategorie.id}-${teil.id}`;
          item.eintrag.abschnittLabel = teil.label;
          item.eintrag.abschnittRang = naechsterRang(`${kategorie.id}-${teil.id}`);
        } else if (teile.length) {
          item.eintrag.abschnittId = `${kategorie.id}-rest`;
          item.eintrag.abschnittLabel = kategorie.rest || navLabel;
          item.eintrag.abschnittRang = naechsterRang(`${kategorie.id}-rest`);
        } else {
          item.eintrag.abschnittId = navId;
          item.eintrag.abschnittLabel = navLabel;
          item.eintrag.abschnittRang = naechsterRang(navId);
        }
        item.eintrag.abschnittKategorie = kategorie.id;
      }
    }
  }
  const produkteListe = liste.map((item) => item.eintrag);
  const sortMeter = (a, b) => zahlAus(a) - zahlAus(b);
  for (const facet of Object.values(facetten)) {
    facet.laenge.sort(sortMeter);
    facet.hoehe.sort(sortMeter);
  }
  return { produkte: produkteListe, facetten };
}

function esc(wert) {
  return String(wert ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function kategorieHat(produkte, weltId, gruppeId, kategorieId) {
  return produkte.some((produkt) => {
    if (produkt.gruppe !== gruppeId || produkt.kategorie !== kategorieId) return false;
    if (produkt.status === "demnaechst") return true;
    return (produkt.modi || []).includes(weltId);
  });
}

export function katalogPfade(taxonomie, katalog = null) {
  const liste = katalog && Array.isArray(katalog.produkte) ? katalog.produkte : null;
  const pfade = [];
  for (const welt of taxonomie.welten || []) {
    pfade.push({ welt, gruppe: null, kategorie: null, teile: [welt.pfad] });
    for (const gruppe of taxonomie.gruppen || []) {
      pfade.push({ welt, gruppe, kategorie: null, teile: [welt.pfad, gruppe.slug] });
      for (const kategorie of gruppe.kategorien || []) {
        if (liste && !kategorieHat(liste, welt.id, gruppe.id, kategorie.id)) continue;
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

export function schreibeKatalogSeiten(start, site, produkte) {
  const taxonomie = site.taxonomie || {};
  const katalog = Array.isArray(produkte) ? katalogDaten(produkte, taxonomie) : null;
  for (const eintrag of katalogPfade(taxonomie, katalog)) {
    const datei = path.join(start, ...eintrag.teile, "index.html");
    fs.mkdirSync(path.dirname(datei), { recursive: true });
    fs.writeFileSync(datei, katalogHtml(site, eintrag));
  }
}
