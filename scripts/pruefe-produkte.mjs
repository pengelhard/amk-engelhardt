import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { root } from "./lib.mjs";
import { inDerListe, ladeProdukte, pruefeProdukte } from "./produkte-lib.mjs";
import { bildProbleme } from "./bilder.mjs";
import { pruefeRedaktion } from "./redaktion.mjs";

export function listenAbweichung(start, produkte) {
  const issues = [];
  const kaufen = fs.readFileSync(path.join(start, "kaufen/index.html"), "utf8");
  const startAt = kaufen.indexOf('<section class="copy">');
  const liste = kaufen.slice(startAt, kaufen.indexOf("</main>", startAt));
  const slugs = new Set([...liste.matchAll(/data-slug="([^"]+)"/g)].map((treffer) => treffer[1]));
  const hrefs = new Set([...liste.matchAll(/href="\.\.\/produkt\/([^"/]+)\//g)].map((treffer) => treffer[1]));
  for (const produkt of produkte) {
    if (produkt.status === "verkauft" || produkt.status === "ausgeblendet") {
      if (slugs.has(produkt.slug) || hrefs.has(produkt.slug)) {
        issues.push(`${produkt.slug}: ${produkt.status} steht in der Kaufliste`);
      }
    }
    const seitenWurzel = fs.existsSync(path.join(start, "dist/index.html")) ? path.join(start, "dist") : start;
    if (produkt.seite !== false && !fs.existsSync(path.join(seitenWurzel, "produkt", produkt.slug, "index.html"))) {
      issues.push(`${produkt.slug}: Produktseite fehlt`);
    }
    if (inDerListe(produkt) && !hrefs.has(produkt.slug)) {
      issues.push(`${produkt.slug}: fehlt in der Kaufliste`);
    }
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
