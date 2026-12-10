/**
 * Stufe 2: Produkt anlegen, Bilder, Taxonomie, Papierkorb, Aktuelles, Beschriftungen.
 * Nur Web-APIs, damit dieselbe Datei in Pages Functions und in Node-Tests läuft.
 */

const encoder = new TextEncoder();

export const KATEGORIEN = [
  "Bauzaun & Absperrgitter",
  "Verkehrsabsicherung & Schilder",
  "Anhänger",
];

export const STATUS = ["verfuegbar", "demnaechst", "verkauft", "ausgeblendet"];
export const MAX_BILD_BYTES = 500 * 1024;
export const MAX_UMBENENNEN = 40;

export const FELDER_VOLL = [
  "name",
  "artikelnummer",
  "kurzbeschreibung",
  "kurzmass",
  "beschreibung",
  "kategorie",
  "unterkategorie",
  "status",
  "mieten",
  "kaufen",
  "einzelstueck",
  "preis",
  "preisAnzeigen",
  "technische_daten",
  "zubehoer",
  "bilder",
  "zgg",
  "nutzlast",
  "ladeflaeche",
  "baujahr",
  "tuevBis",
  "zustand",
  "sortierung",
  "papierkorb",
  "abschnitt",
];

const ANHAENGER = ["zgg", "nutzlast", "ladeflaeche", "baujahr", "tuevBis", "zustand"];
const AKTUELLES_FELDER = [
  "slug", "titel", "text", "bild", "alt", "typ", "art", "badge", "gruppe",
  "angebotspreis", "streichpreis", "datum", "von", "bis", "sichtbar",
];
const AKTUELLES_BEHALTEN = ["weg", "preis", "bildKlein", "breite", "hoehe"];
const AKTUELLES_TYP = new Set(["Angebot", "Neu", "Neuheit", "Besonderes Produkt"]);
const AKTUELLES_ART = new Set(["miete", "kauf", "beides"]);
const AKTUELLES_GRUPPE = new Set([
  "Bauzaun & Absperrgitter",
  "Verkehrsschilder",
  "Verkehrsabsperreinrichtungen",
  "Anhänger",
]);

const PREIS = /^(?:\d{1,3}(?:\.\d{3})*|\d+)(?:,\d{2})?(?:\s?€)?$/;
const DATUM = /^(\d{4})-(\d{2})-(\d{2})$/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SCHLUESSEL_VERBOTEN = /einkauf|fahrgestell|fahrgestellnummer|vin|geheimnis|passwort|api[_-]?key/i;
const EMAIL = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
const TOKEN_MUSTER = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
  /\bxox[baprs]-[A-Za-z0-9-]{10,}/,
  /\bsk_live_[A-Za-z0-9]{10,}\b/,
  /\bAIza[0-9A-Za-z\-_]{35}\b/,
  /\bsk-[A-Za-z0-9]{20,}\b/,
  /\bBearer\s+[A-Za-z0-9\-._~+/]{20,}/,
];

export function normalisiereLabel(text) {
  return String(text || "").replace(/\u00AD/g, "").trim();
}

export function istDatum(wert) {
  const treffer = DATUM.exec(String(wert || ""));
  if (!treffer) return false;
  const jahr = Number(treffer[1]);
  const monat = Number(treffer[2]);
  const tag = Number(treffer[3]);
  const datum = new Date(Date.UTC(jahr, monat - 1, tag));
  return datum.getUTCFullYear() === jahr && datum.getUTCMonth() === monat - 1 && datum.getUTCDate() === tag;
}

function textAusBytes(bytes) {
  let aus = "";
  const schritt = 4096;
  for (let i = 0; i < bytes.length; i += schritt) {
    aus += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(i + schritt, bytes.length)));
  }
  return aus;
}

export function decodeBase64Bytes(text) {
  if (typeof text !== "string" || text.length > 800_000) return null;
  const basis = text.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(basis)) return null;
  const rest = basis.length % 4;
  const voll = rest === 0 ? basis : basis + "=".repeat(4 - rest);
  try {
    const bin = atob(voll);
    const aus = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) aus[i] = bin.charCodeAt(i);
    return aus;
  } catch {
    return null;
  }
}

export function webpMasse(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 30) return null;
  if (textAusBytes(bytes.subarray(0, 4)) !== "RIFF" || textAusBytes(bytes.subarray(8, 12)) !== "WEBP") return null;
  const art = textAusBytes(bytes.subarray(12, 16));
  if (art === "VP8X") {
    return {
      breite: 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16)),
      hoehe: 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16)),
    };
  }
  if (art === "VP8 ") {
    const marker = [0x9d, 0x01, 0x2a];
    let start = -1;
    for (let i = 20; i < bytes.length - 6; i += 1) {
      if (bytes[i] === marker[0] && bytes[i + 1] === marker[1] && bytes[i + 2] === marker[2]) {
        start = i;
        break;
      }
    }
    if (start < 0) return null;
    return {
      breite: (bytes[start + 3] | (bytes[start + 4] << 8)) & 0x3fff,
      hoehe: (bytes[start + 5] | (bytes[start + 6] << 8)) & 0x3fff,
    };
  }
  if (art === "VP8L" && bytes.length >= 25) {
    const b0 = bytes[21];
    const b1 = bytes[22];
    const b2 = bytes[23];
    const b3 = bytes[24];
    return {
      breite: 1 + (((b1 & 0x3f) << 8) | b0),
      hoehe: 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6)),
    };
  }
  return null;
}

export function hatExif(bytes) {
  const text = textAusBytes(bytes);
  return text.includes("Exif") || text.includes("EXIF") || text.includes("eXIf")
    || text.includes("GPSLatitude") || text.includes("GPSLongitude") || text.includes("GPSInfo");
}

export function vierZuDrei(masse) {
  if (!masse || !masse.breite || !masse.hoehe) return false;
  return Math.abs(masse.breite / masse.hoehe - 4 / 3) <= 0.02;
}

export function pruefeBildBytes(bytes, rolle) {
  if (!(bytes instanceof Uint8Array) || !bytes.length) return "Das Bild fehlt.";
  if (bytes.length > MAX_BILD_BYTES) return "Das Bild ist größer als 500 KiB.";
  if (hatExif(bytes)) return "Das Bild enthält EXIF oder GPS.";
  const masse = webpMasse(bytes);
  if (!masse) return "Das Bild ist kein lesbares WebP.";
  if (!vierZuDrei(masse)) return `Das Bild ist nicht 4:3 (${masse.breite}×${masse.hoehe}).`;
  if (rolle === "klein") {
    if (masse.breite < 320 || masse.breite > 800) return "Das kleine Bild muss zwischen 320 und 800 Pixeln breit sein.";
  } else if (masse.breite < 640 || masse.breite > 1600) {
    return "Das große Bild muss zwischen 640 und 1600 Pixeln breit sein.";
  }
  return "";
}

export function bildPfad(slug, rolle, ort = "produkte") {
  if (typeof slug !== "string" || !SLUG.test(slug)) return "";
  if (ort !== "produkte" && ort !== "aktuelles") return "";
  const ordner = ort === "aktuelles" ? "aktuelles" : "produkte";
  return rolle === "klein" ? `images/${ordner}/${slug}-640.webp` : `images/${ordner}/${slug}.webp`;
}

function vinTreffer(text) {
  const re = /(?<![A-Z0-9])[A-HJ-NPR-Z0-9]{17}(?![A-Z0-9])/g;
  for (const treffer of String(text).matchAll(re)) {
    if (/[A-Z]/.test(treffer[0]) && /\d/.test(treffer[0])) return treffer[0];
  }
  return "";
}

export function textVerboten(text) {
  const roh = String(text || "");
  const ohneUrl = roh.replace(/https?:\/\/\S+/g, " ");
  if (vinTreffer(ohneUrl)) return "Ein VIN-ähnlicher Code ist verboten.";
  if (/\bEinkaufspreise?\b/i.test(roh) || /\bEinkauf\b/i.test(roh) || /\bEK\b/.test(roh)) {
    return "Einkaufspreis oder „EK“ darf nicht in der Datei stehen.";
  }
  if (/fahrgestell/i.test(roh)) return "Eine Fahrgestellnummer darf nicht in der Datei stehen.";
  if (TOKEN_MUSTER.some((muster) => muster.test(roh))) return "Zugangsdaten oder Token-Muster sind verboten.";
  if (EMAIL.test(roh)) return "Eine E-Mail-Adresse ist hier verboten.";
  return "";
}

function texteSammeln(value, fund = []) {
  if (typeof value === "string") fund.push(value);
  else if (Array.isArray(value)) value.forEach((item) => texteSammeln(item, fund));
  else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      fund.push(key);
      texteSammeln(item, fund);
    }
  }
  return fund;
}

export function produktTextVerboten(produkt) {
  for (const key of Object.keys(produkt || {})) {
    if (SCHLUESSEL_VERBOTEN.test(key)) return `Das Feld „${key}“ darf nicht stehen.`;
  }
  for (const text of texteSammeln(produkt)) {
    const fehler = textVerboten(text);
    if (fehler) return fehler;
  }
  return "";
}

export function taxonomieKarten(taxonomie) {
  const gruppen = new Map();
  for (const gruppe of taxonomie?.gruppen || []) {
    const label = normalisiereLabel(gruppe.label);
    if (!label) continue;
    const unter = new Set();
    for (const kategorie of gruppe.kategorien || []) {
      for (const name of kategorie.unter || []) {
        const wert = normalisiereLabel(name);
        if (wert) unter.add(wert);
      }
    }
    gruppen.set(label, unter);
  }
  return gruppen;
}

function pfadSicher(pfad) {
  return typeof pfad === "string"
    && pfad.length < 180
    && !pfad.includes("..")
    && !pfad.includes("\\")
    && /^images\/[a-z0-9][a-z0-9./_-]*\.(webp|svg)$/.test(pfad);
}

function kurzerText(wert, max) {
  const text = String(wert ?? "").replace(/\r\n/g, "\n");
  if (text.length > max) return null;
  const verboten = textVerboten(text);
  if (verboten) return null;
  return text;
}

export function filterFelder(roh) {
  if (!roh || typeof roh !== "object" || Array.isArray(roh)) return null;
  const aus = {};
  for (const key of Object.keys(roh)) {
    if (!FELDER_VOLL.includes(key)) return null;
    aus[key] = roh[key];
  }
  return aus;
}

function technischeDaten(liste) {
  if (!Array.isArray(liste) || liste.length > 40) return { fehler: "Technische Daten sind keine gültige Liste." };
  const zeilen = [];
  for (const zeile of liste) {
    const schluessel = String(zeile?.schluessel ?? "").trim();
    const wert = String(zeile?.wert ?? "").trim();
    if (!schluessel && !wert) continue;
    if (!schluessel || !wert || schluessel.length > 80 || wert.length > 200) {
      return { fehler: "Eine Zeile der technischen Daten ist zu lang oder leer." };
    }
    if (SCHLUESSEL_VERBOTEN.test(schluessel) || /fahrgestell/i.test(wert)) {
      return { fehler: "Technische Daten dürfen keine Fahrgestellnummer nennen." };
    }
    const verb = textVerboten(`${schluessel} ${wert}`);
    if (verb) return { fehler: verb };
    zeilen.push({ schluessel, wert });
  }
  return { zeilen };
}

function bildObjekt(bild, altFallback) {
  if (!bild || typeof bild !== "object") return { fehler: "Ein Bild ist ungültig." };
  const pfad = String(bild.pfad || "").trim();
  const alt = String(bild.alt || altFallback || "").trim();
  if (!pfadSicher(pfad)) return { fehler: "Ein Bildpfad ist ungültig." };
  if (!alt || alt.length > 180) return { fehler: "Die Bildbeschreibung fehlt." };
  const breite = Number(bild.breite);
  const hoehe = Number(bild.hoehe);
  if (!Number.isInteger(breite) || breite <= 0 || !Number.isInteger(hoehe) || hoehe <= 0) {
    return { fehler: "Ein Bild braucht Breite und Höhe." };
  }
  const aus = { pfad, alt, breite, hoehe };
  if (bild.klein) {
    const klein = String(bild.klein).trim();
    if (!pfadSicher(klein)) return { fehler: "Der Pfad zum kleinen Bild ist ungültig." };
    aus.klein = klein;
  } else if (pfad.startsWith("images/produkte/") && pfad.endsWith(".webp") && !pfad.endsWith("-640.webp")) {
    return { fehler: "Zum Bild unter images/produkte/ fehlt die kleine Datei." };
  }
  return { bild: aus };
}

export function wendeProduktFelder(basis, felder) {
  const next = basis && typeof basis === "object" ? { ...basis } : {};
  for (const key of FELDER_VOLL) {
    if (!Object.prototype.hasOwnProperty.call(felder, key)) continue;
    if (key === "kategorie" || key === "unterkategorie" || key === "abschnitt") next[key] = normalisiereLabel(felder[key]);
    else if (key === "name" || key === "artikelnummer" || key === "kurzbeschreibung" || key === "kurzmass" || key === "beschreibung") {
      next[key] = String(felder[key] ?? "");
    } else if (key === "preis") {
      next[key] = felder[key] == null || felder[key] === "" ? null : String(felder[key]).trim();
    } else if (ANHAENGER.includes(key)) {
      const wert = String(felder[key] ?? "").trim();
      if (wert) next[key] = wert;
      else delete next[key];
    } else next[key] = felder[key];
  }
  if (next.papierkorb === true) next.status = "ausgeblendet";
  return next;
}

export function neuesProdukt(slug, felder) {
  const name = String(felder.name || "").trim();
  return wendeProduktFelder({
    artikelnummer: "",
    name,
    slug,
    kategorie: "",
    unterkategorie: "",
    mieten: false,
    kaufen: true,
    status: "ausgeblendet",
    einzelstueck: false,
    preis: null,
    kurzbeschreibung: "",
    kurzmass: "",
    beschreibung: "",
    technische_daten: [],
    bilder: [],
    zubehoer: [],
    varianten: [],
    sortierung: 1000,
    quelle: "",
    abschnitt: "",
    liste: true,
    seite: true,
    layout: "standard",
    bildzuschnitt: "klein",
  }, felder);
}

export function pruefeProduktInhalt(produkt, kontext) {
  const slug = String(produkt.slug || "");
  if (!String(produkt.name || "").trim()) return "Der Name fehlt.";
  if (produkt.name.length > 160) return "Der Name ist zu lang.";
  if (!SLUG.test(slug) || slug.length > 80) return "Die Seitenadresse ist ungültig.";
  const kategorie = normalisiereLabel(produkt.kategorie);
  if (!KATEGORIEN.includes(kategorie)) return "Die Hauptkategorie fehlt oder ist unbekannt.";
  const unterName = normalisiereLabel(produkt.unterkategorie);
  const unter = kontext.taxonomie.get(kategorie);
  if (!unter || !unter.has(unterName)) return "Die Unterkategorie gibt es in dieser Hauptkategorie nicht.";
  if (!STATUS.includes(produkt.status)) return "Der Status ist ungültig.";
  if (typeof produkt.mieten !== "boolean" || typeof produkt.kaufen !== "boolean") return "Mieten und Kaufen müssen ja oder nein sein.";
  if (produkt.status === "verfuegbar" && produkt.mieten !== true && produkt.kaufen !== true) {
    return "Ein sichtbares Produkt braucht mindestens Mieten oder Kaufen.";
  }
  if (typeof produkt.einzelstueck !== "boolean") return "Einzelstück muss ja oder nein sein.";
  if (produkt.einzelstueck === true && kategorie !== "Anhänger") return "Einzelstück gilt nur für einen Anhänger.";
  if (produkt.preis != null && produkt.preis !== "" && (typeof produkt.preis !== "string" || !PREIS.test(produkt.preis))) {
    return "Der Preis muss leer sein oder wie „129,00 €“ geschrieben werden.";
  }
  if (Object.prototype.hasOwnProperty.call(produkt, "preisAnzeigen") && typeof produkt.preisAnzeigen !== "boolean") {
    return "Die Preisanzeige muss ja oder nein sein.";
  }
  for (const feld of ANHAENGER) {
    if (produkt[feld] == null || produkt[feld] === "") continue;
    if (kategorie !== "Anhänger") return `${feld} ist nur bei Anhängern erlaubt.`;
  }
  if (produkt.zustand && produkt.zustand !== "neu" && produkt.zustand !== "gebraucht") {
    return "Der Zustand muss „neu“ oder „gebraucht“ sein.";
  }
  if (produkt.tuevBis && !istDatum(produkt.tuevBis)) return "TÜV bis muss ein Datum JJJJ-MM-TT sein.";
  if (produkt.sortierung != null && (!Number.isFinite(produkt.sortierung) || produkt.sortierung < 0 || produkt.sortierung > 100000)) {
    return "Die Sortierung muss eine Zahl sein.";
  }
  const daten = technischeDaten(produkt.technische_daten || []);
  if (daten.fehler) return daten.fehler;
  if (produkt.seite !== false && (!Array.isArray(produkt.bilder) || !produkt.bilder.length)) {
    return "Mindestens ein Bild, solange eine Produktseite erzeugt wird.";
  }
  const bekanntePfade = kontext.bekanntePfade || new Set();
  const neuePfade = kontext.neuePfade || new Set();
  for (const roh of produkt.bilder || []) {
    const gebaut = bildObjekt(roh, produkt.name);
    if (gebaut.fehler) return gebaut.fehler;
    for (const pfad of [gebaut.bild.pfad, gebaut.bild.klein].filter(Boolean)) {
      if (!bekanntePfade.has(pfad) && !neuePfade.has(pfad)) return `Das Bild liegt nicht im Repo und nicht in diesem Entwurf (${pfad}).`;
      const masse = kontext.masse?.get(pfad);
      if (masse && pfad === gebaut.bild.pfad && (masse.breite !== gebaut.bild.breite || masse.hoehe !== gebaut.bild.hoehe)) {
        return "Breite und Höhe passen nicht zum hochgeladenen Bild.";
      }
    }
  }
  if (!Array.isArray(produkt.zubehoer)) return "Zubehör muss eine Liste sein.";
  if (produkt.zubehoer.length > 30) return "Zu viele Zubehör-Verweise.";
  for (const wert of produkt.zubehoer) {
    const roh = String(wert ?? "").trim();
    if (!roh || roh.length > 80) return "Ein Zubehör-Verweis ist leer oder zu lang.";
    if (roh === slug) return "Zubehör darf nicht auf das Produkt selbst zeigen.";
    const ziel = kontext.slugs.has(roh) || kontext.nummern.has(roh);
    if (!ziel) return `Zubehör verweist auf ein unbekanntes Produkt „${roh}“.`;
  }
  if (typeof produkt.papierkorb !== "undefined" && typeof produkt.papierkorb !== "boolean") {
    return "Papierkorb muss ja oder nein sein.";
  }
  const verboten = produktTextVerboten(produkt);
  if (verboten) return verboten;
  return "";
}

export function leereBezuege() {
  return { nummern: {}, verweise: {}, unter: {} };
}

export function baueBezuege(produkte) {
  const nummern = {};
  const verweise = {};
  const unter = {};
  for (const produkt of produkte) {
    const slug = String(produkt.slug || "");
    if (!slug) continue;
    const nummer = String(produkt.artikelnummer || "").trim();
    if (nummer && !nummern[nummer]) nummern[nummer] = slug;
    const name = normalisiereLabel(produkt.unterkategorie);
    if (name) {
      if (!unter[name]) unter[name] = [];
      unter[name].push(slug);
    }
  }
  for (const produkt of produkte) {
    const slug = String(produkt.slug || "");
    for (const liste of [produkt.zubehoer, produkt.varianten]) {
      for (const wert of liste || []) {
        const ziel = String(wert || "").trim();
        if (!ziel) continue;
        if (!verweise[ziel]) verweise[ziel] = [];
        if (!verweise[ziel].includes(slug)) verweise[ziel].push(slug);
      }
    }
  }
  for (const liste of Object.values(unter)) liste.sort();
  for (const liste of Object.values(verweise)) liste.sort();
  return { nummern, verweise, unter };
}

function listeOhne(liste, slug) {
  return (liste || []).filter((eintrag) => eintrag !== slug);
}

export function bezuegeNachAenderung(bezuege, vorher, nachher) {
  const next = {
    nummern: { ...bezuege.nummern },
    verweise: Object.fromEntries(Object.entries(bezuege.verweise || {}).map(([key, liste]) => [key, liste.slice()])),
    unter: Object.fromEntries(Object.entries(bezuege.unter || {}).map(([key, liste]) => [key, liste.slice()])),
  };
  const slug = String((nachher || vorher)?.slug || "");
  if (!slug) return next;
  if (vorher) {
    const altNummer = String(vorher.artikelnummer || "").trim();
    if (altNummer && next.nummern[altNummer] === slug) delete next.nummern[altNummer];
    const altUnter = normalisiereLabel(vorher.unterkategorie);
    if (altUnter && next.unter[altUnter]) next.unter[altUnter] = listeOhne(next.unter[altUnter], slug);
    for (const liste of [vorher.zubehoer, vorher.varianten]) {
      for (const wert of liste || []) {
        const ziel = String(wert || "").trim();
        if (next.verweise[ziel]) next.verweise[ziel] = listeOhne(next.verweise[ziel], slug);
      }
    }
  }
  if (nachher) {
    const nummer = String(nachher.artikelnummer || "").trim();
    if (nummer && !next.nummern[nummer]) next.nummern[nummer] = slug;
    const name = normalisiereLabel(nachher.unterkategorie);
    if (name) {
      if (!next.unter[name]) next.unter[name] = [];
      if (!next.unter[name].includes(slug)) next.unter[name].push(slug);
      next.unter[name].sort();
    }
    for (const liste of [nachher.zubehoer, nachher.varianten]) {
      for (const wert of liste || []) {
        const ziel = String(wert || "").trim();
        if (!ziel) continue;
        if (!next.verweise[ziel]) next.verweise[ziel] = [];
        if (!next.verweise[ziel].includes(slug)) next.verweise[ziel].push(slug);
        next.verweise[ziel].sort();
      }
    }
  }
  return next;
}

export function trefferVerweise(bezuege, aktuelles, slug, nummer) {
  const fund = [];
  const gesehen = new Set();
  for (const key of [slug, nummer].filter(Boolean)) {
    for (const von of bezuege.verweise?.[key] || []) {
      if (von === slug || gesehen.has(von)) continue;
      gesehen.add(von);
      fund.push({ art: "zubehoer", slug: von });
    }
  }
  for (const eintrag of aktuelles || []) {
    if (eintrag && eintrag.slug === slug) {
      fund.push({ art: "aktuelles", slug: eintrag.slug, titel: String(eintrag.titel || "") });
    }
  }
  return fund;
}

function nameOk(name) {
  const text = normalisiereLabel(name);
  if (text.length < 2 || text.length > 60) return "";
  if (/[\r\n<>]/.test(text)) return "";
  return text;
}

function findeGruppe(taxonomie, label) {
  const ziel = normalisiereLabel(label);
  return (taxonomie.gruppen || []).find((gruppe) => normalisiereLabel(gruppe.label) === ziel) || null;
}

function unterNamen(gruppe) {
  const namen = [];
  for (const kategorie of gruppe.kategorien || []) {
    for (const name of kategorie.unter || []) {
      const wert = normalisiereLabel(name);
      if (wert && !namen.includes(wert)) namen.push(wert);
    }
  }
  return namen;
}

export function wendeTaxonomie(taxonomie, aktionen) {
  if (!taxonomie || !Array.isArray(taxonomie.gruppen)) return { ok: false, fehler: "Die Taxonomie ist ungültig." };
  if (!Array.isArray(aktionen) || !aktionen.length || aktionen.length > 40) {
    return { ok: false, fehler: "Die Kategorie-Änderung ist ungültig." };
  }
  const next = JSON.parse(JSON.stringify(taxonomie));
  const umbenennen = [];
  for (const aktion of aktionen) {
    const typ = aktion?.typ;
    const gruppe = findeGruppe(next, aktion?.gruppe);
    if (!gruppe) return { ok: false, fehler: "Die Hauptkategorie gibt es nicht." };
    const namen = unterNamen(gruppe);
    if (typ === "anlegen") {
      const name = nameOk(aktion.name);
      if (!name) return { ok: false, fehler: "Der Name der Unterkategorie ist ungültig." };
      if (namen.includes(name)) return { ok: false, fehler: `„${name}“ gibt es schon.` };
      const ziel = (gruppe.kategorien || []).find((kategorie) => kategorie.layout !== "zeichen") || gruppe.kategorien?.[0];
      if (!ziel) return { ok: false, fehler: "In dieser Hauptkategorie fehlt eine Liste." };
      ziel.unter = [...(ziel.unter || []), name];
    } else if (typ === "umbenennen" || typ === "umhaengen") {
      const von = normalisiereLabel(aktion.von);
      const nach = nameOk(aktion.nach);
      if (!von || !namen.includes(von)) return { ok: false, fehler: "Die Unterkategorie gibt es nicht." };
      if (!nach) return { ok: false, fehler: "Der neue Name ist ungültig." };
      if (von === nach) continue;
      if (typ === "umbenennen" && namen.includes(nach)) return { ok: false, fehler: `„${nach}“ gibt es schon.` };
      if (typ === "umhaengen" && !namen.includes(nach)) return { ok: false, fehler: "Das Umhängen braucht eine vorhandene Unterkategorie." };
      for (const kategorie of gruppe.kategorien || []) {
        kategorie.unter = (kategorie.unter || []).map((eintrag) => (normalisiereLabel(eintrag) === von ? nach : eintrag));
        if (typ === "umhaengen") {
          const gesehen = new Set();
          kategorie.unter = kategorie.unter.filter((eintrag) => {
            const wert = normalisiereLabel(eintrag);
            if (wert !== nach) return true;
            if (gesehen.has(wert)) return false;
            gesehen.add(wert);
            return true;
          });
        }
      }
      umbenennen.push({ von, nach, gruppe: normalisiereLabel(gruppe.label) });
    } else if (typ === "sortieren") {
      const reihe = Array.isArray(aktion.namen) ? aktion.namen.map((name) => normalisiereLabel(name)) : [];
      if (reihe.length !== namen.length || reihe.some((name) => !namen.includes(name))) {
        return { ok: false, fehler: "Die Sortierung muss dieselben Unterkategorien enthalten." };
      }
      const rang = new Map(reihe.map((name, index) => [name, index]));
      for (const kategorie of gruppe.kategorien || []) {
        kategorie.unter = [...(kategorie.unter || [])].sort((a, b) => {
          const links = rang.has(normalisiereLabel(a)) ? rang.get(normalisiereLabel(a)) : 999;
          const rechts = rang.has(normalisiereLabel(b)) ? rang.get(normalisiereLabel(b)) : 999;
          return links - rechts;
        });
      }
    } else if (typ === "loeschen") {
      const name = normalisiereLabel(aktion.name);
      if (!namen.includes(name)) return { ok: false, fehler: "Die Unterkategorie gibt es nicht." };
      for (const kategorie of gruppe.kategorien || []) {
        kategorie.unter = (kategorie.unter || []).filter((eintrag) => normalisiereLabel(eintrag) !== name);
      }
      gruppe.kategorien = (gruppe.kategorien || []).filter((kategorie) => (kategorie.unter || []).length || kategorie.teile || kategorie.nav);
    } else {
      return { ok: false, fehler: "Diese Kategorie-Aktion gibt es nicht." };
    }
  }
  return { ok: true, taxonomie: next, umbenennen };
}

export function pruefeLoeschen(bezuege, name, ausnahmen) {
  const slugs = (bezuege.unter?.[name] || []).filter((slug) => !ausnahmen.has(slug));
  if (!slugs.length) return "";
  const probe = slugs.slice(0, 8).join(", ");
  const rest = slugs.length > 8 ? ` und ${slugs.length - 8} weitere` : "";
  return `„${name}“ hängt noch an ${slugs.length} Produkten (${probe}${rest}). Erst umhängen, dann löschen.`;
}

function bildPfadOk(pfad) {
  return typeof pfad === "string"
    && pfad.length < 180
    && !pfad.includes("..")
    && /^images\/[a-z0-9][a-z0-9./_-]*\.(webp|jpg|jpeg|png|svg)$/.test(pfad);
}

export function mischeAktuelles(vorher, liste) {
  if (!Array.isArray(liste) || liste.length > 40) return { ok: false, fehler: "Aktuelles ist keine gültige Liste." };
  const alt = new Map();
  for (const eintrag of Array.isArray(vorher) ? vorher : []) {
    if (eintrag && eintrag.slug) alt.set(eintrag.slug, eintrag);
  }
  const slugs = new Set();
  const aus = [];
  for (const roh of liste) {
    if (!roh || typeof roh !== "object" || Array.isArray(roh)) return { ok: false, fehler: "Ein Aktuelles-Eintrag ist ungültig." };
    for (const key of Object.keys(roh)) {
      if (!AKTUELLES_FELDER.includes(key) && !AKTUELLES_BEHALTEN.includes(key)) {
        return { ok: false, fehler: `Das Feld „${key}“ darf in Aktuelles nicht geändert werden.` };
      }
    }
    const slug = String(roh.slug || "").trim();
    if (slug && !SLUG.test(slug)) return { ok: false, fehler: "Die Produktadresse in Aktuelles ist ungültig." };
    if (slug && slugs.has(slug)) return { ok: false, fehler: `„${slug}“ steht doppelt in Aktuelles.` };
    if (slug) slugs.add(slug);
    const titel = String(roh.titel || "").trim();
    const text = String(roh.text || "").trim();
    const altText = String(roh.alt || "").trim();
    if (!titel || titel.length > 160) return { ok: false, fehler: "Ein Titel in Aktuelles fehlt oder ist zu lang." };
    if (!text || text.length > 500) return { ok: false, fehler: "Ein Kurztext in Aktuelles fehlt oder ist zu lang." };
    if (!altText || altText.length > 180) return { ok: false, fehler: "Eine Bildbeschreibung in Aktuelles fehlt." };
    if (!AKTUELLES_TYP.has(roh.typ)) return { ok: false, fehler: "Der Typ in Aktuelles ist ungültig." };
    if (!AKTUELLES_ART.has(roh.art)) return { ok: false, fehler: "Die Kennzeichnung in Aktuelles muss Miete, Kauf oder beides sein." };
    if (!AKTUELLES_GRUPPE.has(roh.gruppe)) return { ok: false, fehler: "Die Gruppe in Aktuelles ist unbekannt." };
    if (!bildPfadOk(roh.bild)) return { ok: false, fehler: "Das Bild in Aktuelles hat einen ungültigen Pfad." };
    if (!istDatum(roh.datum)) return { ok: false, fehler: "Das Datum in Aktuelles muss JJJJ-MM-TT sein." };
    if (roh.von && !istDatum(roh.von)) return { ok: false, fehler: "„Gültig von“ muss leer oder ein Datum sein." };
    if (roh.bis && !istDatum(roh.bis)) return { ok: false, fehler: "„Gültig bis“ muss leer oder ein Datum sein." };
    if (typeof roh.sichtbar !== "boolean") return { ok: false, fehler: "Sichtbar muss ja oder nein sein." };
    for (const feld of ["badge", "angebotspreis", "streichpreis"]) {
      if (roh[feld] != null && (typeof roh[feld] !== "string" || roh[feld].length > 80)) {
        return { ok: false, fehler: `„${feld}“ ist zu lang.` };
      }
    }
    const verb = textVerboten([titel, text, altText, roh.badge, roh.angebotspreis, roh.streichpreis].join(" "));
    if (verb) return { ok: false, fehler: verb };
    const basis = alt.get(slug) || {};
    const eintrag = {};
    for (const key of AKTUELLES_FELDER) {
      if (roh[key] == null) eintrag[key] = key === "sichtbar" ? true : "";
      else eintrag[key] = roh[key];
    }
    for (const key of AKTUELLES_BEHALTEN) {
      if (Object.prototype.hasOwnProperty.call(roh, key)) eintrag[key] = roh[key];
      else if (Object.prototype.hasOwnProperty.call(basis, key)) eintrag[key] = basis[key];
    }
    if (eintrag.bildKlein != null && eintrag.bildKlein !== "" && !bildPfadOk(String(eintrag.bildKlein))) {
      return { ok: false, fehler: "Das kleine Bild in Aktuelles hat einen ungültigen Pfad." };
    }
    aus.push(eintrag);
  }
  return { ok: true, aktuelles: aus };
}

export function pruefeTexte(alt, patch) {
  if (!alt || typeof alt !== "object" || Array.isArray(alt)) return { ok: false, fehler: "Die Beschriftungen sind ungültig." };
  if (!patch || typeof patch !== "object" || Array.isArray(patch) || !Object.keys(patch).length) {
    return { ok: false, fehler: "Die Beschriftung ist leer." };
  }
  const next = { ...alt };
  for (const [key, wert] of Object.entries(patch)) {
    if (!Object.prototype.hasOwnProperty.call(alt, key)) return { ok: false, fehler: `Die Beschriftung „${key}“ gibt es nicht.` };
    const vorher = alt[key];
    if (typeof vorher === "string") {
      if (typeof wert !== "string" || wert.length > 400) return { ok: false, fehler: `„${key}“ muss ein kurzer Text sein.` };
      const verb = textVerboten(wert);
      if (verb) return { ok: false, fehler: verb };
      next[key] = wert;
    } else if (Array.isArray(vorher)) {
      if (!Array.isArray(wert) || wert.length > 12 || wert.some((eintrag) => typeof eintrag !== "string" || eintrag.length > 80)) {
        return { ok: false, fehler: `„${key}“ muss eine kurze Liste bleiben.` };
      }
      const verb = textVerboten(wert.join(" "));
      if (verb) return { ok: false, fehler: verb };
      next[key] = wert.slice();
    } else {
      return { ok: false, fehler: `„${key}“ hat eine Form, die hier nicht geändert wird.` };
    }
  }
  return { ok: true, texte: next };
}

export function pruefeBilderListe(bilder) {
  if (!Array.isArray(bilder) || bilder.length > 16) return { ok: false, fehler: "Zu viele Bilder auf einmal." };
  const gesehen = new Set();
  const aus = [];
  for (const bild of bilder) {
    const slug = bild?.slug;
    const rolle = bild?.rolle === "klein" ? "klein" : bild?.rolle === "gross" ? "gross" : "";
    const ort = bild?.ort === "aktuelles" ? "aktuelles" : bild?.ort == null || bild?.ort === "produkte" ? "produkte" : "";
    const pfad = bildPfad(slug, rolle, ort);
    if (!pfad) return { ok: false, fehler: "Ein Bildpfad ist ungültig." };
    if (gesehen.has(pfad)) return { ok: false, fehler: "Dasselbe Bild liegt doppelt im Entwurf." };
    gesehen.add(pfad);
    const bytes = decodeBase64Bytes(bild.base64);
    const fehler = bytes ? pruefeBildBytes(bytes, rolle) : "Das Bild ist kein gültiges WebP.";
    if (fehler) return { ok: false, fehler: `${pfad}: ${fehler}` };
    aus.push({
      pfad,
      base64: bild.base64.replace(/\s+/g, ""),
      rolle,
      slug,
      masse: webpMasse(bytes),
    });
  }
  return { ok: true, bilder: aus };
}

export function pruefeProduktAuftrag(liste) {
  if (!Array.isArray(liste) || !liste.length || liste.length > 40) {
    return { ok: false, fehler: "Die Produktänderung ist ungültig." };
  }
  const gesehen = new Set();
  const aus = [];
  for (const eintrag of liste) {
    const slug = eintrag?.slug;
    if (typeof slug !== "string" || !SLUG.test(slug) || slug.length > 80) {
      return { ok: false, fehler: "Eine Seitenadresse ist ungültig." };
    }
    if (gesehen.has(slug)) return { ok: false, fehler: `„${slug}“ ist doppelt.` };
    gesehen.add(slug);
    const felder = filterFelder(eintrag.felder);
    if (!felder || !Object.keys(felder).length) return { ok: false, fehler: `${slug}: Die Änderung ist leer oder enthält unbekannte Felder.` };
    aus.push({ slug, neu: eintrag.neu === true, felder, loesen: eintrag.loesen === true });
  }
  return { ok: true, produkte: aus };
}

export function jsonText(wert) {
  return `${JSON.stringify(wert, null, 2)}\n`;
}

export function bytesGleich(links, rechts) {
  void encoder;
  return JSON.stringify(links) === JSON.stringify(rechts);
}
