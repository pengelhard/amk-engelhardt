import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { root } from "./lib.mjs";
import { ladeProdukte, pruefeProdukte, seiteImBau } from "./produkte-lib.mjs";
import { bildProbleme } from "./bilder.mjs";
import { pruefeRedaktion } from "./redaktion.mjs";

export function listenAbweichung(start, produkte) {
  const issues = [];
  const datei = path.join(start, "dist/data/catalog.json");
  const katalog = fs.existsSync(datei) ? JSON.parse(fs.readFileSync(datei, "utf8")) : { produkte: [] };
  const slugs = new Set((katalog.produkte || []).map((eintrag) => eintrag.slug));
  for (const produkt of produkte) {
    const seitenWurzel = fs.existsSync(path.join(start, "dist/index.html")) ? path.join(start, "dist") : start;
    if (seiteImBau(produkt) && !fs.existsSync(path.join(seitenWurzel, "produkt", produkt.slug, "index.html"))) {
      issues.push(`${produkt.slug}: Produktseite fehlt`);
    }
    const zeigen = produkt.status === "verfuegbar" || produkt.status === "demnaechst";
    if (zeigen && !slugs.has(produkt.slug)) issues.push(`${produkt.slug}: fehlt im Katalog`);
    if (!zeigen && slugs.has(produkt.slug)) issues.push(`${produkt.slug}: ${produkt.status} steht im Katalog`);
  }
  return issues;
}

export function alleProbleme(start = root) {
  const produkte = ladeProdukte(start);
  return [
    ...pruefeProdukte(produkte, start),
    ...listenAbweichung(start, produkte),
    ...bildProbleme(produkte, start),
    ...pruefeRedaktion(start),
  ];
}

function main() {
  const issues = alleProbleme(root);
  if (issues.length) {
    for (const issue of issues) console.error(issue);
    console.error(`Produktprüfung: ${issues.length} Problem(e)`);
    process.exit(1);
  }
  const produkte = ladeProdukte(root);
  console.log(`Produktprüfung: ok (${produkte.length} Dateien)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
