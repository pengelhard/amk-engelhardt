import fs from "node:fs";
import path from "node:path";
import { root as repoRoot } from "./lib.mjs";

export const PRODUKT_DIR = "site/content/produkte";

export const KATEGORIEN = [
  "Bauzaun & Absperrgitter",
  "Verkehrsabsicherung & Schilder",
  "Anhänger",
];

export const STATUS = ["verfuegbar", "demnaechst", "verkauft", "ausgeblendet"];

/**
 * Ob der Build eine Seite unter produkt/<slug>/ schreibt.
 * Ausgeblendete und verkaufte Artikel bleiben ohne öffentliche Seite.
 * Ausnahme: die KK-Vorschau verlinkt ausgeblendete KK-Artikel,
 * und die Sammelseite (layout sammel) bleibt erreichbar.
 */
export function seiteImBau(produkt) {
  if (!produkt || produkt.seite === false || !produkt.slug) return false;
  if (produkt.status === "ausgeblendet" || produkt.status === "verkauft") {
    if (produkt.herkunft === "kk-katalog") return true;
    if (produkt.layout === "sammel") return true;
    return false;
  }
  return true;
}

/** Fachliche Unterkategorie → Katalogfelder für neue Produkte. */
export const UNTERKATEGORIE = {
  "Bauzaun": { kategorie: "Bauzaun & Absperrgitter", shop: "bauzaune", kat: "bauzaun", abschnitt: "2,0 m" },
  "Absperrgitter": { kategorie: "Bauzaun & Absperrgitter", shop: "gitter", kat: "verkehrssicherung", abschnitt: "Gitter" },
  "Bodenleitschwellen": { kategorie: "Bauzaun & Absperrgitter", shop: "verkehr", kat: "verkehrssicherung", art: "Betonschwellen", abschnitt: "Bodenleitschwellen" },
  "Schleusen": { kategorie: "Bauzaun & Absperrgitter", shop: "verkehr", kat: "verkehrssicherung", art: "Schleuse", abschnitt: "Schleusen" },
  "Bühnen": { kategorie: "Bauzaun & Absperrgitter", shop: "verkehr", kat: "verkehrssicherung", art: "Bühne", abschnitt: "Bühnen" },
  "Zaunzubehör": { kategorie: "Bauzaun & Absperrgitter", shop: "zubehoer", kat: "bauzaun", abschnitt: "Zubehör" },
  "Türen & Tore": { kategorie: "Bauzaun & Absperrgitter", shop: "tore", kat: "bauzaun", abschnitt: "Tore" },
  "Sichtschutz & Planen": { kategorie: "Bauzaun & Absperrgitter", shop: "sichtschutz", kat: "bauzaun", abschnitt: "Sichtschutz" },
  "Verkehrsschilder": { kategorie: "Verkehrsabsicherung & Schilder", shop: "schilder", kat: "verkehrssicherung", abschnitt: "Schilder" },
  "Absperrschranken": { kategorie: "Verkehrsabsicherung & Schilder", shop: "verkehr", kat: "verkehrssicherung", art: "Schranken", abschnitt: "Schranken" },
  "Leitbaken": { kategorie: "Verkehrsabsicherung & Schilder", shop: "verkehr", kat: "verkehrssicherung", art: "Baken", abschnitt: "Schranken" },
  "Schilder": { kategorie: "Verkehrsabsicherung & Schilder", shop: "verkehr", kat: "verkehrssicherung", art: "Schilder", abschnitt: "Schilder" },
  "Gefahrzeichen": { kategorie: "Verkehrsabsicherung & Schilder", shop: "schilder", kat: "verkehrssicherung", zeichen: true },
  "Vorschriftzeichen": { kategorie: "Verkehrsabsicherung & Schilder", shop: "schilder", kat: "verkehrssicherung", zeichen: true },
  "Richtzeichen": { kategorie: "Verkehrsabsicherung & Schilder", shop: "schilder", kat: "verkehrssicherung", zeichen: true },
  "Verkehrseinrichtungen": { kategorie: "Verkehrsabsicherung & Schilder", shop: "schilder", kat: "verkehrssicherung", zeichen: true },
  "Zusatzzeichen": { kategorie: "Verkehrsabsicherung & Schilder", shop: "schilder", kat: "verkehrssicherung", zeichen: true },
  "Hochlader": { kategorie: "Anhänger", shop: "anhaenger", kat: "anhaenger", art: "Hochlader", abschnitt: "Anhänger" },
  "Planenanhänger": { kategorie: "Anhänger", shop: "anhaenger", kat: "anhaenger", art: "Planenanhänger", abschnitt: "Anhänger" },
  "Kofferanhänger": { kategorie: "Anhänger", shop: "anhaenger", kat: "anhaenger", art: "Kofferanhänger", abschnitt: "Anhänger" },
  "Fahrzeugtransporter": { kategorie: "Anhänger", shop: "anhaenger", kat: "anhaenger", art: "Fahrzeugtransporter", abschnitt: "Anhänger" },
  "Kühlanhänger": { kategorie: "Anhänger", shop: "anhaenger", kat: "anhaenger", art: "Kühlanhänger", abschnitt: "Anhänger" },
};

export const ABSCHNITTE = [
  { id: "bauzaun", titel: "Bauzaun", nurTitel: true },
  { titel: "2,0 m" },
  { titel: "2,5 m" },
  { titel: "Vorverzinkt" },
  { titel: "Sichtschutz" },
  { titel: "Tore" },
  { titel: "Füße" },
  { titel: "Zubehör" },
  { titel: "1,2 m" },
  { id: "verkehrssicherung", titel: "Verkehrssicherung", nurTitel: true },
  { titel: "Schilder" },
  { titel: "Schranken" },
  { titel: "Gitter" },
  { titel: "Bodenleitschwellen" },
  { titel: "Schleusen" },
  { titel: "Bühnen" },
];

export const STANDARD_SKRIPTE = [
  "../../js/nav.js?v=an",
  "../../js/merkzettel.js",
  "../../js/zeitraum.js",
  "../../js/galerie.js?v=af",
  "../../js/produkt.js?v=ag",
  "../../js/bestellen.js",
];

const VERBOTENE_SCHLUESSEL = /einkauf|fahrgestell|fahrgestellnummer|vin|geheimnis|passwort|api[_-]?key/i;

export function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function decode(value) {
  return String(value ?? "")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

export function absatzListe(value) {
  if (Array.isArray(value)) return value.map((item) => String(item));
  const text = String(value ?? "").replace(/\r\n/g, "\n").trim();
  if (!text) return [];
  return text.split(/\n\n+/).map((item) => item.trim()).filter(Boolean);
}

export function absatzText(value) {
  return absatzListe(value).join("\n\n");
}

/** Fett, Listen und Absätze. Roh-HTML wird escaped und nicht ausgeführt. */
export function inlineEinfach(text) {
  return esc(text).replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
}

export function beschreibungHtml(value) {
  return absatzListe(value).map((teil) => {
    const zeilen = String(teil).split("\n").map((zeile) => zeile.trim()).filter(Boolean);
    if (zeilen.length && zeilen.every((zeile) => /^[-*] /.test(zeile))) {
      const items = zeilen.map((zeile) => `        <li>${inlineEinfach(zeile.replace(/^[-*] /, ""))}</li>`).join("\n");
      return `        <ul>\n${items}\n        </ul>`;
    }
    return `        <p>${inlineEinfach(teil)}</p>`;
  }).join("\n");
}

export function produktDateien(start = repoRoot) {
  const dir = path.join(start, PRODUKT_DIR);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => path.join(dir, name));
}

export function ladeProdukte(start = repoRoot) {
  return produktDateien(start).map((file) => {
    const produkt = JSON.parse(fs.readFileSync(file, "utf8"));
    produkt._datei = path.relative(start, file).split(path.sep).join("/");
    return produkt;
  }).sort((a, b) => (a.sortierung ?? 0) - (b.sortierung ?? 0) || String(a.slug).localeCompare(String(b.slug), "de"));
}

export function inDerListe(produkt) {
  return produkt.liste === true && produkt.status === "verfuegbar";
}

export function preisSichtbar(produkt) {
  const preis = produkt.preis == null ? "" : String(produkt.preis).trim();
  if (!preis) return false;
  if (produkt.preisAnzeigen === true) return true;
  const gebraucht = produkt.einzelstueck === true || String(produkt.zustand || "").trim().toLowerCase() === "gebraucht";
  return gebraucht && produkt.kategorie === "Anhänger";
}

export function preisText(produkt) {
  return preisSichtbar(produkt) ? String(produkt.preis).trim() : "Preis auf Anfrage";
}

export function modiVon(produkt) {
  const modi = [];
  if (produkt.kaufen !== false) modi.push("kauf");
  if (produkt.mieten === true) modi.push("miete");
  return modi;
}

export function hauptbild(produkt) {
  return (produkt.bilder || [])[0] || null;
}

export function bildzuschnitt(produkt) {
  if (produkt.bildzuschnitt) return produkt.bildzuschnitt;
  const bild = hauptbild(produkt);
  if (bild && bild.klein) return "klein";
  return "keins";
}

export function srcsetWert(produkt, prefix) {
  const bild = hauptbild(produkt);
  if (!bild) return "";
  const art = bildzuschnitt(produkt);
  if (art === "klein" && bild.klein) return `${prefix}${bild.klein} 640w, ${prefix}${bild.pfad} ${bild.breite}w`;
  if (art === "einzeln") return `${prefix}${bild.pfad} ${bild.breite}w`;
  return "";
}

function galleryEintrag(bild) {
  const eintrag = { src: bild.pfad };
  if (bild.klein) eintrag.small = bild.klein;
  eintrag.w = bild.breite;
  eintrag.h = bild.hoehe;
  eintrag.alt = bild.alt || "";
  return eintrag;
}

const STANDARD_ZIEL = {
  "Bauzaun & Absperrgitter": { kat: "bauzaun", shop: "zubehoer" },
  "Verkehrsabsicherung & Schilder": { kat: "verkehrssicherung", shop: "verkehr" },
  "Anhänger": { kat: "anhaenger", shop: "anhaenger" },
};

const taxonomieCache = new Map();

/** Name → Hauptkategorie, gelesen aus site/taxonomie.json. */
export function unterAusTaxonomie(start = repoRoot) {
  const key = String(start);
  if (taxonomieCache.has(key)) return taxonomieCache.get(key);
  const map = new Map();
  const datei = path.join(start, "site/taxonomie.json");
  if (fs.existsSync(datei)) {
    try {
      const taxonomie = JSON.parse(fs.readFileSync(datei, "utf8"));
      for (const gruppe of taxonomie.gruppen || []) {
        const label = String(gruppe.label || "").replace(/\u00AD/g, "").trim();
        for (const kategorie of gruppe.kategorien || []) {
          for (const name of kategorie.unter || []) {
            const wert = String(name || "").replace(/\u00AD/g, "").trim();
            if (wert && !map.has(wert)) map.set(wert, label);
          }
        }
      }
    } catch {
      /* Unlesbare Taxonomie zählt nicht als zusätzliche Unterkategorie. */
    }
  }
  taxonomieCache.set(key, map);
  return map;
}

/**
 * Feste Zuordnung aus UNTERKATEGORIE, sonst ein Eintrag, der in der Taxonomie steht.
 * Beliebige Freitexte bleiben unbekannt.
 */
export function zielFuerUnterkategorie(name, kategorie, start = repoRoot) {
  const fest = UNTERKATEGORIE[name];
  if (fest) return fest;
  const label = unterAusTaxonomie(start).get(name);
  if (!label || (kategorie && label !== kategorie)) return null;
  const standard = STANDARD_ZIEL[label];
  if (!standard) return null;
  return { ...standard, kategorie: label, abschnitt: name };
}

function katalogAusUnterkategorie(produkt) {
  const ziel = zielFuerUnterkategorie(produkt.unterkategorie, produkt.kategorie, produkt._start || repoRoot);
  if (!ziel) return null;
  const bild = hauptbild(produkt);
  const eintrag = {
    slug: produkt.slug,
    name: produkt.name,
    kat: ziel.kat,
    gruppe: produkt.abschnitt || ziel.abschnitt || produkt.unterkategorie,
    lead: produkt.kurzbeschreibung || "",
    bild: bild ? bild.pfad : "",
    bildSmall: bild && bild.klein ? bild.klein : "",
    width: bild ? bild.breite : 0,
    height: bild ? bild.hoehe : 0,
    alt: bild ? bild.alt || produkt.name : produkt.name,
    kicker: produkt.kurzmass || "",
    specs: (produkt.technische_daten || []).map((zeile) => [zeile.schluessel, zeile.wert]),
    quelle: "",
    seite: produkt.quelle || "",
    code: produkt.artikelnummer || "",
    rechte: "",
    preis: produkt.preis == null || produkt.preis === "" ? null : produkt.preis,
    bestand: null,
    shop: ziel.shop,
    attr: ziel.art ? { art: ziel.art } : {},
    text: absatzListe(produkt.beschreibung),
    pdf: produkt.pdf || null,
    modi: modiVon(produkt),
  };
  if ((produkt.bilder || []).length > 1) eintrag.bilder = produkt.bilder.map(galleryEintrag);
  return eintrag;
}

/** Katalogeintrag für data/katalog.json. Verkaufte und ausgeblendete Artikel fehlen. */
export function katalogEintrag(produkt) {
  if (produkt.status !== "verfuegbar") return null;
  const basis = produkt.katalog ? structuredClone(produkt.katalog) : katalogAusUnterkategorie(produkt);
  if (!basis) return null;
  basis.slug = produkt.slug;
  basis.name = produkt.name;
  if (produkt.artikelnummer) basis.code = produkt.artikelnummer;
  basis.lead = produkt.kurzbeschreibung || "";
  basis.kicker = produkt.kurzmass || "";
  basis.text = absatzListe(produkt.beschreibung);
  basis.specs = (produkt.technische_daten || []).map((zeile) => [zeile.schluessel, zeile.wert]);
  basis.preis = produkt.preis == null || produkt.preis === "" ? null : produkt.preis;
  basis.modi = modiVon(produkt);
  basis.pdf = produkt.pdf ? produkt.pdf : null;
  const bild = hauptbild(produkt);
  if (bild) {
    basis.bild = bild.pfad;
    basis.bildSmall = bild.klein || "";
    basis.width = bild.breite;
    basis.height = bild.hoehe;
    basis.alt = bild.alt || produkt.name;
  }
  if (Array.isArray(basis.bilder) || (produkt.bilder || []).length > 1) {
    basis.bilder = (produkt.bilder || []).map(galleryEintrag);
  }
  if (produkt.quelle && produkt.quelle !== basis.quelle && produkt.quelle !== basis.seite) {
    basis.seite = produkt.quelle;
  }
  return basis;
}

export function katalogListe(produkte) {
  const liste = [];
  for (const produkt of produkte) {
    const eintrag = katalogEintrag(produkt);
    if (eintrag) liste.push(eintrag);
  }
  return liste;
}

export function schreibeJson(file, value) {
  const text = `${JSON.stringify(value, null, 2)}\n`;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  return text;
}

function verboteneSchluessel(value, fund = []) {
  if (!value || typeof value !== "object") return fund;
  if (Array.isArray(value)) {
    for (const item of value) verboteneSchluessel(item, fund);
    return fund;
  }
  for (const key of Object.keys(value)) {
    if (key === "_datei") continue;
    if (VERBOTENE_SCHLUESSEL.test(key)) fund.push(key);
    verboteneSchluessel(value[key], fund);
  }
  return fund;
}

export function verweisZiel(produkte, wert) {
  const roh = String(wert ?? "").trim();
  if (!roh) return null;
  const ausPfad = roh.replace(/^\/+/, "").replace(/^content\/produkte\//, "").replace(/\.json$/, "");
  return produkte.find((produkt) => produkt.slug === roh || produkt.slug === ausPfad)
    || produkte.find((produkt) => String(produkt.artikelnummer ?? "").trim() === roh)
    || null;
}

export function zubehoerZiele(produkt, produkte) {
  const gesehen = new Set();
  const ziele = [];
  for (const wert of produkt.zubehoer || []) {
    const ziel = verweisZiel(produkte, wert);
    if (!ziel || ziel.slug === produkt.slug || ziel.seite === false) continue;
    if (gesehen.has(ziel.slug)) continue;
    gesehen.add(ziel.slug);
    ziele.push(ziel);
  }
  return ziele;
}

const ANHAENGER_FELDER = [
  ["zgg", "zGG"],
  ["nutzlast", "Nutzlast"],
  ["ladeflaeche", "Ladefläche"],
  ["baujahr", "Baujahr"],
  ["tuevBis", "TÜV bis"],
  ["zustand", "Zustand"],
];

export function anhaengerZeilen(produkt) {
  if (produkt.kategorie !== "Anhänger") return [];
  const vorhanden = new Set((produkt.technische_daten || []).map((zeile) => String(zeile.schluessel || "").trim().toLowerCase()));
  const zeilen = [];
  for (const [key, label] of ANHAENGER_FELDER) {
    const wert = produkt[key] == null ? "" : String(produkt[key]).trim();
    if (!wert || vorhanden.has(label.toLowerCase())) continue;
    zeilen.push({ schluessel: label, wert });
  }
  return zeilen;
}

export function pruefeProdukt(produkt, index, gesehen) {
  const issues = [];
  const ort = produkt._datei || produkt.slug || `Eintrag ${index + 1}`;
  for (const key of verboteneSchluessel(produkt)) {
    issues.push(`${ort}: Feld „${key}“ darf nicht im Repo stehen`);
  }
  for (const zeile of produkt.technische_daten || []) {
    const name = String(zeile.schluessel || "");
    if (VERBOTENE_SCHLUESSEL.test(name) || /fahrgestell/i.test(String(zeile.wert || ""))) {
      issues.push(`${ort}: Technische Daten dürfen keine Fahrgestellnummer nennen`);
    }
  }
  if (!produkt.slug || !/^[a-z0-9-]+$/.test(produkt.slug)) issues.push(`${ort}: slug fehlt oder ist ungültig`);
  if (produkt.slug && gesehen.slug.has(produkt.slug)) issues.push(`${ort}: slug doppelt (${produkt.slug})`);
  if (produkt.slug) gesehen.slug.add(produkt.slug);
  if (!produkt.name) issues.push(`${ort}: name fehlt`);
  if (!KATEGORIEN.includes(produkt.kategorie)) issues.push(`${ort}: kategorie fehlt oder ist unbekannt`);
  if (!zielFuerUnterkategorie(produkt.unterkategorie, produkt.kategorie)) {
    issues.push(`${ort}: unterkategorie fehlt oder ist unbekannt`);
  }
  if (!STATUS.includes(produkt.status)) issues.push(`${ort}: status muss verfuegbar, demnaechst, verkauft oder ausgeblendet sein`);
  if (typeof produkt.mieten !== "boolean" || typeof produkt.kaufen !== "boolean") {
    issues.push(`${ort}: mieten und kaufen müssen wahr oder falsch sein`);
  }
  if (typeof produkt.einzelstueck !== "boolean") issues.push(`${ort}: einzelstueck muss wahr oder falsch sein`);
  const nummer = String(produkt.artikelnummer ?? "").trim();
  if (nummer) {
    if (gesehen.nummer.has(nummer)) issues.push(`${ort}: Artikelnummer doppelt (${nummer})`);
    gesehen.nummer.add(nummer);
  }
  if (produkt.seite !== false && (!produkt.bilder || !produkt.bilder.length)) {
    issues.push(`${ort}: mindestens ein Bild`);
  }
  for (const bild of produkt.bilder || []) {
    if (!bild.pfad || !bild.alt) issues.push(`${ort}: Bild braucht pfad und alt`);
  }
  for (const ziel of [...(produkt.zubehoer || []), ...(produkt.varianten || [])]) {
    const wert = String(ziel || "").trim();
    if (!wert) issues.push(`${ort}: leerer Verweis bei Zubehör oder Variante`);
    else gesehen.verweise.push({ ort, nummer: wert });
  }
  return issues;
}

export function pruefeProdukte(produkte, start = repoRoot) {
  const issues = [];
  const gesehen = { slug: new Set(), nummer: new Set(), verweise: [] };
  produkte.forEach((produkt, index) => issues.push(...pruefeProdukt(produkt, index, gesehen)));
  for (const verweis of gesehen.verweise) {
    if (!verweisZiel(produkte, verweis.nummer)) issues.push(`${verweis.ort}: Verweis auf unbekanntes Produkt ${verweis.nummer}`);
  }
  for (const produkt of produkte) {
    for (const bild of produkt.bilder || []) {
      if (!bild.pfad || bild.pfad.includes("://")) continue;
      const abs = path.join(start, bild.pfad);
      if (!fs.existsSync(abs)) issues.push(`${produkt.slug}: Bild fehlt (${bild.pfad})`);
    }
  }
  return issues;
}

export function produktAusImport(roh, index) {
  const unter = UNTERKATEGORIE[roh.unterkategorie];
  if (!unter) throw new Error(`Unbekannte Unterkategorie: ${roh.unterkategorie || "(leer)"}`);
  const bilder = (roh.bilder || []).map((bild) => ({
    pfad: bild.pfad || bild.src || "",
    alt: bild.alt || roh.name || "",
    breite: bild.breite || bild.w || bild.width || 1200,
    hoehe: bild.hoehe || bild.h || bild.height || 900,
    ...(bild.klein || bild.small ? { klein: bild.klein || bild.small } : {}),
  }));
  const produkt = {
    artikelnummer: String(roh.artikelnummer ?? roh.code ?? "").trim(),
    name: String(roh.name ?? "").trim(),
    slug: String(roh.slug ?? "").trim(),
    kategorie: unter.kategorie,
    unterkategorie: roh.unterkategorie,
    mieten: Boolean(roh.mieten),
    kaufen: roh.kaufen !== false,
    status: roh.status || "verfuegbar",
    einzelstueck: Boolean(roh.einzelstueck),
    preis: roh.preis == null || roh.preis === "" ? null : String(roh.preis),
    kurzbeschreibung: String(roh.kurzbeschreibung ?? roh.lead ?? ""),
    kurzmass: String(roh.kurzmass ?? roh.kicker ?? ""),
    beschreibung: absatzText(roh.beschreibung ?? roh.text ?? ""),
    technische_daten: (roh.technische_daten || roh.specs || []).map((zeile) => (
      Array.isArray(zeile)
        ? { schluessel: String(zeile[0]), wert: String(zeile[1]) }
        : { schluessel: String(zeile.schluessel ?? zeile.key ?? ""), wert: String(zeile.wert ?? zeile.value ?? "") }
    )),
    bilder,
    zubehoer: (roh.zubehoer || []).map((item) => String(item)),
    varianten: (roh.varianten || []).map((item) => String(item)),
    sortierung: Number.isFinite(roh.sortierung) ? roh.sortierung : 1000 + index,
    quelle: String(roh.quelle ?? roh.seite ?? ""),
    abschnitt: roh.abschnitt || unter.abschnitt || "",
    liste: roh.liste !== false && !unter.zeichen,
    seite: roh.seite !== false,
    layout: unter.zeichen ? "schild" : (roh.layout || "standard"),
    bildzuschnitt: roh.bildzuschnitt || (bilder[0] && bilder[0].klein ? "klein" : "keins"),
  };
  if (roh.preisAnzeigen === true) produkt.preisAnzeigen = true;
  for (const key of ["zgg", "nutzlast", "ladeflaeche", "baujahr", "tuevBis", "zustand"]) {
    if (roh[key] != null && String(roh[key]).trim()) produkt[key] = String(roh[key]).trim();
  }
  produkt.technische_daten = produkt.technische_daten.filter((zeile) => (
    !VERBOTENE_SCHLUESSEL.test(zeile.schluessel) && !/fahrgestell/i.test(zeile.wert)
  ));
  if (roh.pdf) produkt.pdf = String(roh.pdf);
  if (roh.bestellslug) produkt.bestellslug = String(roh.bestellslug);
  if (Array.isArray(roh.skripte) && roh.skripte.length) produkt.skripte = roh.skripte;
  return produkt;
}
