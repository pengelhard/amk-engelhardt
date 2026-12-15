import fs from "node:fs";
import path from "node:path";
import { baueBezuege } from "../functions/api/admin/stufe2.js";
import { root as repoRoot } from "./lib.mjs";
import { ladeProdukte } from "./produkte-lib.mjs";

export function normalisiereLabel(text) {
  return String(text || "").replace(/\u00AD/g, "").trim();
}

export function zeichenUnter(taxonomie) {
  const set = new Set();
  for (const gruppe of taxonomie?.gruppen || []) {
    for (const kategorie of gruppe.kategorien || []) {
      if (kategorie.layout !== "zeichen") continue;
      for (const name of kategorie.unter || []) set.add(name);
    }
  }
  return set;
}

export function istVerkehrszeichen(produkt, zeichen) {
  if (String(produkt.slug || "").startsWith("schild-")) return true;
  return zeichen.has(produkt.unterkategorie);
}

export function adminTaxonomie(taxonomie) {
  return {
    gruppen: (taxonomie.gruppen || []).map((gruppe) => ({
      id: gruppe.id,
      label: normalisiereLabel(gruppe.label),
      slug: gruppe.slug,
      kategorien: (gruppe.kategorien || []).map((kategorie) => ({
        id: kategorie.id,
        label: kategorie.label,
        slug: kategorie.slug,
        layout: kategorie.layout || "raster",
        unter: (kategorie.unter || []).map((name) => normalisiereLabel(name)),
      })),
    })),
  };
}

function bildPfad(produkt) {
  const bild = (produkt.bilder || []).find((eintrag) => eintrag && typeof eintrag.pfad === "string" && eintrag.pfad);
  return bild ? bild.pfad : "";
}

function bilderFuerEditor(produkt) {
  return (produkt.bilder || []).filter((eintrag) => eintrag && typeof eintrag.pfad === "string" && eintrag.pfad).map((eintrag) => ({
    pfad: eintrag.pfad,
    klein: eintrag.klein || "",
    alt: eintrag.alt || "",
    breite: eintrag.breite || 0,
    hoehe: eintrag.hoehe || 0,
  }));
}

export function adminEintrag(produkt, zeichen) {
  const bild = bildPfad(produkt);
  const zeichenIst = istVerkehrszeichen(produkt, zeichen);
  return {
    slug: produkt.slug,
    name: produkt.name || "",
    artikelnummer: String(produkt.artikelnummer || ""),
    kategorie: normalisiereLabel(produkt.kategorie),
    unterkategorie: produkt.unterkategorie || "",
    status: produkt.status || "",
    mieten: produkt.mieten === true,
    kaufen: produkt.kaufen === true,
    bild,
    bilder: bilderFuerEditor(produkt),
    hatFoto: Boolean(bild),
    istVerkehrszeichen: zeichenIst,
    istKatalogkarte: !zeichenIst,
    kurzmass: produkt.kurzmass || "",
    kurzbeschreibung: produkt.kurzbeschreibung || "",
    sortierung: Number.isFinite(produkt.sortierung) ? produkt.sortierung : 1000,
    herkunft: produkt.herkunft || "",
    papierkorb: produkt.papierkorb === true,
    zubehoer: (produkt.zubehoer || []).map((wert) => String(wert)),
  };
}

export function adminInhalte(start = repoRoot) {
  return {
    aktuelles: JSON.parse(fs.readFileSync(path.join(start, "site/content/aktuelles.json"), "utf8")),
    texte: JSON.parse(fs.readFileSync(path.join(start, "site/texte.json"), "utf8")),
  };
}

export function schreibeAdminInhalte(start = repoRoot, dist = path.join(start, "dist")) {
  const datei = path.join(dist, "admin", "inhalte.json");
  fs.mkdirSync(path.dirname(datei), { recursive: true });
  fs.writeFileSync(datei, `${JSON.stringify(adminInhalte(start))}\n`);
}

export function schreibeBezuege(start = repoRoot) {
  const datei = path.join(start, "data/admin-bezuege.json");
  const text = `${JSON.stringify(baueBezuege(ladeProdukte(start)), null, 2)}\n`;
  fs.mkdirSync(path.dirname(datei), { recursive: true });
  fs.writeFileSync(datei, text);
  return text;
}

export function adminKatalog(start = repoRoot) {
  const taxonomie = JSON.parse(fs.readFileSync(path.join(start, "site/taxonomie.json"), "utf8"));
  const zeichen = zeichenUnter(taxonomie);
  return {
    generatedAt: new Date().toISOString(),
    taxonomie: adminTaxonomie(taxonomie),
    produkte: ladeProdukte(start).map((produkt) => adminEintrag(produkt, zeichen)),
  };
}

export function schreibeAdminKatalog(start = repoRoot, dist = path.join(start, "dist")) {
  const daten = adminKatalog(start);
  const datei = path.join(dist, "admin", "katalog-index.json");
  fs.mkdirSync(path.dirname(datei), { recursive: true });
  fs.writeFileSync(datei, `${JSON.stringify(daten)}\n`);
  return daten;
}
