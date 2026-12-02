import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { root } from "../scripts/lib.mjs";
import { PRODUKT_DIR, produktAusImport, schreibeJson } from "../scripts/produkte-lib.mjs";

function lesen(datei) {
  const roh = JSON.parse(fs.readFileSync(datei, "utf8"));
  if (Array.isArray(roh)) return roh;
  if (Array.isArray(roh.produkte)) return roh.produkte;
  throw new Error("Die Liste ist weder ein Array noch ein Objekt mit „produkte“.");
}

function bereinigen(eintrag) {
  const verboten = [];
  for (const key of Object.keys(eintrag)) {
    if (/einkauf|fahrgestell|vin|geheimnis|passwort|api[_-]?key/i.test(key)) {
      verboten.push(key);
      delete eintrag[key];
    }
  }
  return verboten;
}

export function importiere(datei, { schreiben = false, ersetzen = false, start = root } = {}) {
  const liste = lesen(datei);
  const dir = path.join(start, PRODUKT_DIR);
  const bericht = [];
  liste.forEach((roh, index) => {
    const kopie = { ...roh };
    const verboten = bereinigen(kopie);
    const produkt = produktAusImport(kopie, index);
    const ziel = path.join(dir, `${produkt.slug}.json`);
    const da = fs.existsSync(ziel);
    const aktion = da && !ersetzen ? "übersprungen" : (schreiben ? "geschrieben" : "würde schreiben");
    if (schreiben && (!da || ersetzen)) schreibeJson(ziel, produkt);
    bericht.push({ slug: produkt.slug, aktion, verboten });
  });
  return bericht;
}

function main() {
  const datei = process.argv.find((arg) => !arg.startsWith("--") && arg.endsWith(".json"));
  if (!datei) {
    console.error("Aufruf: node tools/import-produkte.mjs liste.json [--schreiben] [--ersetzen]");
    process.exit(1);
  }
  const bericht = importiere(path.resolve(datei), {
    schreiben: process.argv.includes("--schreiben"),
    ersetzen: process.argv.includes("--ersetzen"),
  });
  for (const zeile of bericht) {
    const hinweis = zeile.verboten.length ? `, verworfen: ${zeile.verboten.join(", ")}` : "";
    console.log(`${zeile.aktion}: ${zeile.slug}${hinweis}`);
  }
  if (!process.argv.includes("--schreiben")) console.log("Probelauf. Mit --schreiben werden neue Dateien angelegt.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
