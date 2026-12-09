import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { root } from "./lib.mjs";

const DATEI = "site/content/aktuelles.json";
const TAG = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

export function heuteInBerlin(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Dieselbe Zeitregel wie js/aktuelles.js. Der genannte Endtag zählt noch. */
export function imZeitraum(eintrag, tag) {
  if (!eintrag || typeof eintrag !== "object") return false;
  const von = String(eintrag.von || "").trim();
  const bis = String(eintrag.bis || "").trim();
  if (von && (!TAG.test(von) || von > tag)) return false;
  if (bis && (!TAG.test(bis) || bis < tag)) return false;
  return true;
}

export function angeboteDatei(start = root) {
  const paket = path.join(start, "data/aktuelles.json");
  if (fs.existsSync(paket)) return paket;
  return path.join(start, DATEI);
}

export function ladeAngebote(start = root) {
  const datei = angeboteDatei(start);
  const roh = JSON.parse(fs.readFileSync(datei, "utf8"));
  if (!Array.isArray(roh)) throw new Error(`${datei} ist keine Liste`);
  return roh;
}

/** Nimmt abgelaufene und noch nicht begonnene Einträge aus der Liste. */
export function ohneAbgelaufene(eintraege, tag = heuteInBerlin()) {
  return eintraege.filter((eintrag) => imZeitraum(eintrag, tag));
}

export function schreibePaket(start = root, tag = heuteInBerlin()) {
  const datei = angeboteDatei(start);
  const eintraege = ladeAngebote(start);
  const rest = ohneAbgelaufene(eintraege, tag);
  if (rest.length === eintraege.length) return { entfernt: 0, datei };
  fs.writeFileSync(datei, `${JSON.stringify(rest, null, 2)}\n`);
  return { entfernt: eintraege.length - rest.length, datei };
}

function main() {
  const tag = heuteInBerlin();
  const start = process.argv[2] ? path.resolve(root, process.argv[2]) : root;
  const bericht = schreibePaket(start, tag);
  console.log(bericht.entfernt
    ? `Angebote: ${bericht.entfernt} abgelaufene Einträge aus dem Paket genommen (${tag})`
    : `Angebote: nichts abgelaufen (${tag})`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
