import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { root as repoRoot } from "./lib.mjs";
import {
  KATEGORIEN,
  STATUS,
  ladeProdukte,
  verweisZiel,
  zielFuerUnterkategorie,
} from "./produkte-lib.mjs";

/** Obergrenze für eine Bilddatei. Das größte bestehende Produktbild liegt darunter. */
export const MAX_BILD_BYTES = 500 * 1024;

const ANHAENGER_FELDER = ["zgg", "nutzlast", "ladeflaeche", "baujahr", "tuevBis", "zustand"];
const SCHLUESSEL_VERBOTEN = /einkauf|fahrgestell|fahrgestellnummer|vin|geheimnis|passwort|api[_-]?key/i;
const PREIS_MUSTER = /^(?:\d{1,3}(?:\.\d{3})*|\d+)(?:,\d{2})?(?:\s?€)?$/;
const TOKEN_MUSTER = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
  /\bxox[baprs]-[A-Za-z0-9-]{10,}/,
  /\bsk_live_[A-Za-z0-9]{10,}\b/,
  /\bAIza[0-9A-Za-z\-_]{35}\b/,
  /\bsk-[A-Za-z0-9]{20,}\b/,
  /\bnpm_[A-Za-z0-9]{36}\b/,
  /\bBearer\s+[A-Za-z0-9\-._~+/]{20,}/,
  /\b(?:api[_-]?key|apikey|secret|token|password|passwd|passwort)\b\s*[:=]\s*\S+/i,
];
const EMAIL = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;

/**
 * Artikelnummer für den Slug: Kleinbuchstaben, Leerzeichen weg, Punkt wird Bindestrich.
 * „10002.1“ → „10002-1“, „Z 120“ → „z120“, „Z 454-20“ → „z454-20“.
 */
export function nummerToken(nummer) {
  return String(nummer ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/\./g, "-")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function ortVon(produkt) {
  return produkt._datei || produkt.slug || "Produkt";
}

function istDatum(wert) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(wert)) return false;
  const [jahr, monat, tag] = wert.split("-").map(Number);
  const datum = new Date(Date.UTC(jahr, monat - 1, tag));
  return datum.getUTCFullYear() === jahr && datum.getUTCMonth() === monat - 1 && datum.getUTCDate() === tag;
}

function vinTreffer(text) {
  const re = /(?<![A-Z0-9])[A-HJ-NPR-Z0-9]{17}(?![A-Z0-9])/g;
  for (const treffer of text.matchAll(re)) {
    const wert = treffer[0];
    if (/[A-Z]/.test(wert) && /\d/.test(wert)) return wert;
  }
  return "";
}

function texteSammeln(value, fund = []) {
  if (typeof value === "string") fund.push(value);
  else if (Array.isArray(value)) {
    for (const item of value) texteSammeln(item, fund);
  } else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      if (key === "_datei") continue;
      fund.push(key);
      texteSammeln(item, fund);
    }
  }
  return fund;
}

function schluesselSammeln(value, fund = []) {
  if (!value || typeof value !== "object") return fund;
  if (Array.isArray(value)) {
    for (const item of value) schluesselSammeln(item, fund);
    return fund;
  }
  for (const key of Object.keys(value)) {
    if (key === "_datei") continue;
    fund.push(key);
    schluesselSammeln(value[key], fund);
  }
  return fund;
}

function webpGroesse(buffer) {
  if (buffer.toString("ascii", 0, 4) !== "RIFF" || buffer.toString("ascii", 8, 12) !== "WEBP") return null;
  const art = buffer.toString("ascii", 12, 16);
  if (art === "VP8X" && buffer.length >= 30) {
    return { breite: 1 + buffer.readUIntLE(24, 3), hoehe: 1 + buffer.readUIntLE(27, 3) };
  }
  if (art === "VP8 " && buffer.length >= 30) {
    const start = buffer.indexOf(Buffer.from([0x9d, 0x01, 0x2a]));
    if (start >= 0 && buffer.length >= start + 7) {
      return {
        breite: buffer.readUInt16LE(start + 3) & 0x3fff,
        hoehe: buffer.readUInt16LE(start + 5) & 0x3fff,
      };
    }
  }
  if (art === "VP8L" && buffer.length >= 25) {
    const b0 = buffer[21];
    const b1 = buffer[22];
    const b2 = buffer[23];
    const b3 = buffer[24];
    return {
      breite: 1 + (((b1 & 0x3f) << 8) | b0),
      hoehe: 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6)),
    };
  }
  return null;
}

function hatExif(buffer) {
  const text = buffer.toString("latin1");
  return text.includes("Exif") || text.includes("EXIF") || buffer.includes(Buffer.from("eXIf"))
    || text.includes("GPSLatitude") || text.includes("GPSLongitude") || text.includes("GPSInfo");
}

function bildDatei(start, pfad) {
  if (!pfad || pfad.includes("://")) return null;
  return path.join(start, pfad);
}

function pruefeBilddatei(ort, pfad, start, fehler, { seitenverhaeltnis }) {
  const abs = bildDatei(start, pfad);
  if (!abs) {
    fehler.push(`${ort}: Bildpfad muss im Repo liegen (${pfad})`);
    return;
  }
  if (!fs.existsSync(abs)) {
    fehler.push(`${ort}: Bild fehlt (${pfad})`);
    return;
  }
  const groesse = fs.statSync(abs).size;
  if (groesse > MAX_BILD_BYTES) {
    fehler.push(`${ort}: Bild ist größer als 500 KiB (${pfad}, ${groesse} Bytes)`);
  }
  const ext = path.extname(pfad).toLowerCase();
  if (ext === ".svg") return;
  if (ext !== ".webp") {
    fehler.push(`${ort}: Bild ist kein WebP (${pfad})`);
    return;
  }
  const buffer = fs.readFileSync(abs);
  if (hatExif(buffer)) fehler.push(`${ort}: Bild enthält EXIF oder GPS (${pfad})`);
  if (seitenverhaeltnis && pfad.startsWith("images/produkte/") && !pfad.endsWith("-640.webp")) {
    const masse = webpGroesse(buffer);
    if (!masse) fehler.push(`${ort}: Bild hat keine lesbare WebP-Größe (${pfad})`);
    else if (Math.abs(masse.breite / masse.hoehe - 4 / 3) > 0.02) {
      fehler.push(`${ort}: Bild unter images/produkte/ ist nicht 4:3 (${pfad}, ${masse.breite}×${masse.hoehe})`);
    }
  }
}

function pruefeVerboten(produkt, ort, fehler) {
  for (const key of schluesselSammeln(produkt)) {
    if (SCHLUESSEL_VERBOTEN.test(key)) {
      fehler.push(`${ort}: Feld „${key}“ darf nicht im Repo stehen`);
    }
  }
  for (const text of texteSammeln(produkt)) {
    const ohneUrl = text.replace(/https?:\/\/\S+/g, " ");
    const vin = vinTreffer(ohneUrl);
    if (vin) fehler.push(`${ort}: VIN-ähnlicher Code „${vin}“ ist verboten`);
    if (/\bEinkaufspreise?\b/i.test(text) || /\bEinkauf\b/i.test(text) || /\bEK\b/.test(text)) {
      fehler.push(`${ort}: Einkaufspreis oder „EK“ darf nicht in der Datei stehen`);
    }
    if (/fahrgestell/i.test(text)) {
      fehler.push(`${ort}: Fahrgestellnummer darf nicht in der Datei stehen`);
    }
    if (TOKEN_MUSTER.some((muster) => muster.test(text))) {
      fehler.push(`${ort}: Zugangsdaten oder Token-Muster sind verboten`);
    }
    if (EMAIL.test(text)) fehler.push(`${ort}: E-Mail-Adresse ist personenbezogen und verboten`);
  }
}

function pruefePreis(produkt, ort, fehler) {
  if (!Object.prototype.hasOwnProperty.call(produkt, "preis") || produkt.preis == null || produkt.preis === "") return;
  if (typeof produkt.preis !== "string" || !PREIS_MUSTER.test(produkt.preis.trim())) {
    fehler.push(`${ort}: Preis muss leer sein oder wie „129,00 €“ geschrieben werden`);
  }
}

function pruefeAnhaenger(produkt, ort, fehler) {
  const istAnhaenger = produkt.kategorie === "Anhänger";
  for (const feld of ANHAENGER_FELDER) {
    const wert = produkt[feld] == null ? "" : String(produkt[feld]).trim();
    if (!wert) continue;
    if (!istAnhaenger) {
      fehler.push(`${ort}: ${feld} ist nur bei Anhängern erlaubt`);
    }
  }
  if (produkt.einzelstueck === true && !istAnhaenger) {
    fehler.push(`${ort}: einzelstueck ist nur für einen einzelnen gebrauchten Anhänger wahr`);
  }
  if (!istAnhaenger) return;
  const zustand = produkt.zustand == null ? "" : String(produkt.zustand).trim();
  if (zustand && zustand !== "neu" && zustand !== "gebraucht") {
    fehler.push(`${ort}: zustand muss „neu“ oder „gebraucht“ sein`);
  }
  const tuev = produkt.tuevBis == null ? "" : String(produkt.tuevBis).trim();
  if (tuev && !istDatum(tuev)) fehler.push(`${ort}: tuevBis muss ein Datum JJJJ-MM-TT sein`);
}

/**
 * Prüft ein Produkt gegen den geladenen Bestand.
 * Fehler brechen ab. Warnungen markieren bekannte Altlasten und brechen nicht ab.
 */
export function pruefeAgentProdukt(produkt, { produkte, start, slugDateien, nummerDateien }) {
  const fehler = [];
  const warnungen = [];
  const ort = ortVon(produkt);
  const slug = String(produkt.slug ?? "").trim();

  if (!String(produkt.name ?? "").trim()) fehler.push(`${ort}: name fehlt`);
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    fehler.push(`${ort}: slug fehlt oder ist ungültig (nur a-z, 0-9 und Bindestrich)`);
  } else if (slugDateien.get(slug) !== produkt._datei) {
    fehler.push(`${ort}: slug doppelt (${slug})`);
  }
  if (slug && produkt._datei && produkt._datei !== `site/content/produkte/${slug}.json`) {
    fehler.push(`${ort}: Datei muss site/content/produkte/${slug}.json heißen`);
  }

  const nummer = String(produkt.artikelnummer ?? "").trim();
  if (nummer && nummerDateien.get(nummer) !== produkt._datei) {
    fehler.push(`${ort}: Artikelnummer doppelt (${nummer})`);
  }
  if (nummer && slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    const token = nummerToken(nummer);
    if (token && !slug.includes(token)) {
      warnungen.push(`${ort}: Seitenadresse „${slug}“ enthält die Artikelnummer nicht als „${token}“`);
    }
  }

  if (!KATEGORIEN.includes(produkt.kategorie)) fehler.push(`${ort}: kategorie fehlt oder ist unbekannt`);
  const unter = zielFuerUnterkategorie(produkt.unterkategorie, produkt.kategorie, start);
  if (!unter) fehler.push(`${ort}: unterkategorie fehlt oder ist unbekannt`);
  else if (produkt.kategorie && unter.kategorie !== produkt.kategorie) {
    fehler.push(`${ort}: unterkategorie „${produkt.unterkategorie}“ gehört zu „${unter.kategorie}“, nicht zu „${produkt.kategorie}“`);
  }
  if (!STATUS.includes(produkt.status)) fehler.push(`${ort}: status muss verfuegbar, verkauft oder ausgeblendet sein`);
  if (typeof produkt.mieten !== "boolean" || typeof produkt.kaufen !== "boolean") {
    fehler.push(`${ort}: mieten und kaufen müssen wahr oder falsch sein`);
  }
  if (typeof produkt.einzelstueck !== "boolean") fehler.push(`${ort}: einzelstueck muss wahr oder falsch sein`);

  if (produkt.seite !== false && (!Array.isArray(produkt.bilder) || produkt.bilder.length === 0)) {
    fehler.push(`${ort}: mindestens ein Bild, solange eine Produktseite erzeugt wird`);
  }
  for (const bild of produkt.bilder || []) {
    if (!bild || typeof bild !== "object") {
      fehler.push(`${ort}: Bild ist kein Objekt`);
      continue;
    }
    if (!String(bild.alt ?? "").trim()) fehler.push(`${ort}: Bildbeschreibung (alt) fehlt`);
    if (!String(bild.pfad ?? "").trim()) fehler.push(`${ort}: Bildpfad fehlt`);
    else pruefeBilddatei(ort, String(bild.pfad), start, fehler, { seitenverhaeltnis: true });
    if (!Number.isInteger(bild.breite) || bild.breite <= 0 || !Number.isInteger(bild.hoehe) || bild.hoehe <= 0) {
      fehler.push(`${ort}: Bild braucht breite und hoehe als positive ganze Zahlen`);
    }
    if (bild.klein) pruefeBilddatei(ort, String(bild.klein), start, fehler, { seitenverhaeltnis: false });
    else if (String(bild.pfad || "").startsWith("images/produkte/") && String(bild.pfad).endsWith(".webp") && !String(bild.pfad).endsWith("-640.webp")) {
      fehler.push(`${ort}: zu images/produkte/ fehlt die kleine Datei (klein)`);
    }
  }

  pruefePreis(produkt, ort, fehler);
  if (Object.prototype.hasOwnProperty.call(produkt, "preisAnzeigen") && typeof produkt.preisAnzeigen !== "boolean") {
    fehler.push(`${ort}: preisAnzeigen muss wahr oder falsch sein`);
  }
  const pdf = produkt.pdf == null ? "" : String(produkt.pdf).trim();
  if (pdf && !/^https:\/\/\S+$/i.test(pdf)) fehler.push(`${ort}: Datenblatt (pdf) muss eine https-Adresse sein oder leer`);

  for (const [liste, titel] of [[produkt.zubehoer, "Zubehör"], [produkt.varianten, "Variante"]]) {
    if (liste == null) continue;
    if (!Array.isArray(liste)) {
      fehler.push(`${ort}: ${titel} muss eine Liste sein`);
      continue;
    }
    for (const wert of liste) {
      const roh = String(wert ?? "").trim();
      if (!roh) {
        fehler.push(`${ort}: leerer Verweis bei ${titel}`);
        continue;
      }
      const ziel = verweisZiel(produkte, roh);
      if (!ziel) fehler.push(`${ort}: ${titel} verweist auf unbekanntes Produkt „${roh}“`);
      else if (ziel.slug === slug) fehler.push(`${ort}: ${titel} verweist auf das Produkt selbst`);
    }
  }

  if (produkt.sortierung != null && !Number.isFinite(produkt.sortierung)) {
    fehler.push(`${ort}: sortierung muss eine Zahl sein`);
  }
  pruefeAnhaenger(produkt, ort, fehler);
  pruefeVerboten(produkt, ort, fehler);
  return { fehler, warnungen };
}

export function indexDerProdukte(produkte) {
  const slugDateien = new Map();
  const nummerDateien = new Map();
  for (const produkt of produkte) {
    const slug = String(produkt.slug ?? "").trim();
    if (slug && !slugDateien.has(slug)) slugDateien.set(slug, produkt._datei);
    const nummer = String(produkt.artikelnummer ?? "").trim();
    if (nummer && !nummerDateien.has(nummer)) nummerDateien.set(nummer, produkt._datei);
  }
  return { slugDateien, nummerDateien };
}

export function pruefeAgentProdukte(produkte, start = repoRoot) {
  const fehler = [];
  const warnungen = [];
  const index = indexDerProdukte(produkte);
  for (const produkt of produkte) {
    const bericht = pruefeAgentProdukt(produkt, { produkte, start, ...index });
    fehler.push(...bericht.fehler);
    warnungen.push(...bericht.warnungen);
  }
  return { fehler, warnungen };
}

export function aufloesen(start, angabe) {
  const kandidaten = [
    path.resolve(angabe),
    path.resolve(start, angabe),
    path.resolve(start, "site/content/produkte", angabe),
  ];
  return kandidaten.find((kandidat) => fs.existsSync(kandidat)) || path.resolve(start, angabe);
}

export function ladeZurPruefung(start, angaben) {
  const alle = ladeProdukte(start);
  if (!angaben.length) return { produkte: alle, hinweise: [] };
  const hinweise = [];
  const auswahl = [];
  for (const angabe of angaben) {
    const abs = aufloesen(start, angabe);
    if (!fs.existsSync(abs)) {
      hinweise.push(`${angabe}: Datei fehlt`);
      continue;
    }
    let produkt;
    try {
      produkt = JSON.parse(fs.readFileSync(abs, "utf8"));
    } catch {
      hinweise.push(`${angabe}: kein gültiges JSON`);
      continue;
    }
    const rel = path.relative(start, abs).split(path.sep).join("/");
    produkt._datei = rel.startsWith("..") ? abs : rel;
    const bekannt = alle.find((eintrag) => eintrag._datei === produkt._datei);
    if (bekannt) auswahl.push(bekannt);
    else {
      alle.push(produkt);
      auswahl.push(produkt);
    }
  }
  return { produkte: auswahl, bestand: alle, hinweise };
}

function main() {
  const angaben = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
  const { produkte, bestand, hinweise } = ladeZurPruefung(repoRoot, angaben);
  const gebraucht = bestand || produkte;
  const index = indexDerProdukte(gebraucht);
  const fehler = [...hinweise];
  const warnungen = [];
  for (const produkt of produkte) {
    const bericht = pruefeAgentProdukt(produkt, { produkte: gebraucht, start: repoRoot, ...index });
    fehler.push(...bericht.fehler);
    warnungen.push(...bericht.warnungen);
  }
  for (const zeile of warnungen) console.log(`Warnung: ${zeile}`);
  for (const zeile of fehler) console.error(`Fehler: ${zeile}`);
  const n = angaben.length ? produkte.length : ladeProdukte(repoRoot).length;
  console.log(`Produktprüfung: ${n} Dateien, ${fehler.length} Fehler, ${warnungen.length} Warnungen`);
  if (fehler.length) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
