import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { root } from "./lib.mjs";
import { wandle } from "./bilder.mjs";

const ORDNER = ["images/produkte", "images/aktuelles"];
const ROH = new Set([".jpg", ".jpeg", ".png"]);

export function rohBilder(start = root) {
  const fund = [];
  for (const rel of ORDNER) {
    const dir = path.join(start, rel);
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      const ext = path.extname(name).toLowerCase();
      if (!ROH.has(ext) || /-640\.(jpg|jpeg|png)$/i.test(name)) continue;
      fund.push(path.join(rel, name).split(path.sep).join("/"));
    }
  }
  return fund.sort();
}

function zielPfad(wert, paare) {
  const normal = String(wert || "").replace(/^\/+/, "");
  return paare.get(normal) || paare.get(wert) || null;
}

/** Tauscht Rohpfade gegen die zugeschnittenen WebP-Dateien. */
export function tragePfadeEin(daten, paare) {
  let geaendert = false;
  const walk = (knoten) => {
    if (Array.isArray(knoten)) {
      knoten.forEach(walk);
      return;
    }
    if (!knoten || typeof knoten !== "object") return;
    if (typeof knoten.pfad === "string") {
      const neu = zielPfad(knoten.pfad, paare);
      if (neu) {
        knoten.pfad = neu.pfad;
        knoten.klein = neu.klein;
        knoten.breite = 1200;
        knoten.hoehe = 900;
        geaendert = true;
      }
    }
    if (typeof knoten.bild === "string") {
      const neu = zielPfad(knoten.bild, paare);
      if (neu) {
        knoten.bild = neu.pfad;
        knoten.bildKlein = neu.klein;
        knoten.breite = 1200;
        knoten.hoehe = 900;
        geaendert = true;
      }
    }
    for (const wert of Object.values(knoten)) {
      if (wert && typeof wert === "object") walk(wert);
    }
  };
  walk(daten);
  return geaendert;
}

export async function wandleEingang(start = root) {
  const liste = rohBilder(start);
  if (!liste.length) return [];
  const sharpModul = await import("sharp");
  const sharp = sharpModul.default;
  const paare = new Map();
  for (const rel of liste) {
    const abs = path.join(start, rel);
    const stamm = abs.slice(0, -path.extname(abs).length);
    const bild = await wandle(abs, stamm, sharp);
    paare.set(rel, bild);
    fs.unlinkSync(abs);
    const kleinRoh = `${stamm}-640${path.extname(abs)}`;
    if (fs.existsSync(kleinRoh)) fs.unlinkSync(kleinRoh);
  }
  const ziele = [
    ...fs.readdirSync(path.join(start, "site/content/produkte")).filter((name) => name.endsWith(".json")).map((name) => path.join(start, "site/content/produkte", name)),
    path.join(start, "site/content/aktuelles.json"),
  ];
  for (const datei of ziele) {
    if (!fs.existsSync(datei)) continue;
    const daten = JSON.parse(fs.readFileSync(datei, "utf8"));
    if (!tragePfadeEin(daten, paare)) continue;
    fs.writeFileSync(datei, `${JSON.stringify(daten, null, 2)}\n`);
  }
  return liste;
}

async function main() {
  const liste = rohBilder(root);
  if (process.argv.includes("--liste")) {
    for (const rel of liste) console.log(rel);
    return;
  }
  if (!process.argv.includes("--schreiben")) {
    console.log(liste.length ? `Bilder-Eingang: ${liste.length} Datei(en)` : "Bilder-Eingang: nichts zu wandeln");
    for (const rel of liste) console.log(rel);
    return;
  }
  const gewandelt = await wandleEingang(root);
  console.log(gewandelt.length ? `Bilder-Eingang: ${gewandelt.length} zugeschnitten` : "Bilder-Eingang: nichts zu wandeln");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
