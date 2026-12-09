import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { root as repoRoot } from "./lib.mjs";
import { ladeProdukte } from "./produkte-lib.mjs";

const DATEI = "data/freigabe-bloecke.json";

export function ladeFreigabe(start = repoRoot) {
  return JSON.parse(fs.readFileSync(path.join(start, DATEI), "utf8"));
}

export function offenePunkte(produkt, zusatz = "") {
  const punkte = [];
  const hinweis = String(produkt?.hinweis || "").trim();
  if (hinweis) punkte.push(hinweis);
  const extra = String(zusatz || "").trim();
  if (extra) punkte.push(extra);
  const pfad = String(produkt?.bilder?.[0]?.pfad || "");
  const ohneFoto = !pfad || pfad.endsWith("kein-foto.webp");
  if (ohneFoto && !punkte.some((punkt) => /foto/i.test(punkt))) punkte.push("Ohne Foto");
  const text = `${produkt?.kurzbeschreibung || ""} ${produkt?.beschreibung || ""}`.trim();
  const daten = Array.isArray(produkt?.technische_daten) ? produkt.technische_daten.length : 0;
  if (!text && daten === 0 && !punkte.some((punkt) => /foto|text|daten/i.test(punkt))) {
    punkte.push("Kein Text und keine technischen Daten");
  }
  return punkte;
}

export function pruefeFreigabe(produkte, definition) {
  const fehler = [];
  const bloecke = definition?.bloecke;
  if (!Array.isArray(bloecke) || bloecke.length === 0) fehler.push("freigabe: keine Blöcke");
  const gesehen = new Map();
  for (const block of bloecke || []) {
    if (!Number.isInteger(block.nummer) || block.nummer < 1) fehler.push("freigabe: Blocknummer fehlt");
    if (!String(block.name || "").trim()) fehler.push(`freigabe: Block ${block.nummer} ohne Namen`);
    if (!Array.isArray(block.slugs) || block.slugs.length < 3 || block.slugs.length > 15) {
      fehler.push(`freigabe: Block ${block.nummer} hat ${block.slugs?.length ?? 0} Produkte, sinnvoll sind 3 bis 15`);
    }
    for (const slug of block.slugs || []) {
      if (gesehen.has(slug)) fehler.push(`freigabe: ${slug} steht in Block ${gesehen.get(slug)} und ${block.nummer}`);
      gesehen.set(slug, block.nummer);
      const produkt = produkte.find((eintrag) => eintrag.slug === slug);
      if (!produkt) {
        fehler.push(`freigabe: ${slug} fehlt`);
        continue;
      }
      if (produkt.herkunft !== "kk-katalog") fehler.push(`freigabe: ${slug} ist kein KK-Neuimport`);
      if (String(produkt.artikelnummer) === "10077.0") fehler.push("freigabe: 10077.0 bleibt draußen");
    }
  }
  const nummern = (bloecke || []).map((block) => block.nummer);
  for (let i = 1; i <= nummern.length; i += 1) {
    if (!nummern.includes(i)) fehler.push(`freigabe: Block ${i} fehlt`);
  }
  for (const produkt of produkte) {
    if (produkt.herkunft !== "kk-katalog") continue;
    if (!gesehen.has(produkt.slug)) fehler.push(`freigabe: ${produkt.slug} liegt in keinem Block`);
  }
  for (const slug of Object.keys(definition?.offen || {})) {
    if (!produkte.some((eintrag) => eintrag.slug === slug)) fehler.push(`freigabe: offener Punkt ohne Produkt ${slug}`);
  }
  return fehler;
}

export function blockNachNummer(definition, nummer) {
  return (definition.bloecke || []).find((block) => block.nummer === nummer) || null;
}

/**
 * Setzt die Produkte eines Blocks auf verfuegbar.
 * Ohne schreiben bleibt jede Datei unverändert.
 * liste false bleibt, dadurch erscheint der Artikel weiter nicht in der Kaufliste.
 */
export function schalteBlock(start, nummer, { schreiben = false, produkte = null } = {}) {
  const definition = ladeFreigabe(start);
  const bestand = produkte || ladeProdukte(start);
  const block = blockNachNummer(definition, nummer);
  if (!block) {
    return { ok: false, fehler: [`Block ${nummer} gibt es nicht`], geplant: [] };
  }
  const fehler = [];
  const geplant = [];
  for (const slug of block.slugs) {
    const produkt = bestand.find((eintrag) => eintrag.slug === slug);
    if (!produkt) {
      fehler.push(`${slug}: Datei fehlt`);
      continue;
    }
    if (produkt.herkunft !== "kk-katalog") fehler.push(`${slug}: kein KK-Neuimport, bleibt unverändert`);
    if (String(produkt.artikelnummer) === "10077.0") fehler.push(`${slug}: 10077.0 bleibt weg`);
    if (produkt.status === "verkauft") fehler.push(`${slug}: verkauft, wird nicht angefasst`);
    const datei = path.join(start, produkt._datei || `site/content/produkte/${slug}.json`);
    geplant.push({
      slug,
      artikelnummer: produkt.artikelnummer,
      status: produkt.status,
      liste: produkt.liste,
      datei,
    });
  }
  if (fehler.length || !schreiben) return { ok: fehler.length === 0, fehler, geplant, block };
  for (const eintrag of geplant) {
    if (eintrag.status === "verfuegbar") continue;
    const text = fs.readFileSync(eintrag.datei, "utf8");
    const ziel = text.replace('"status": "ausgeblendet"', '"status": "verfuegbar"');
    if (ziel === text) {
      fehler.push(`${eintrag.slug}: status ist nicht ausgeblendet`);
      continue;
    }
    fs.writeFileSync(eintrag.datei, ziel);
  }
  return { ok: fehler.length === 0, fehler, geplant, block, geschrieben: true };
}

function main() {
  const args = process.argv.slice(2).filter((arg) => arg !== "--");
  const schreiben = args.includes("--schreiben");
  const nummerArg = args.find((arg) => /^\d+$/.test(arg));
  const definition = ladeFreigabe(repoRoot);
  const produkte = ladeProdukte(repoRoot);
  const fehler = pruefeFreigabe(produkte, definition);
  if (fehler.length) {
    for (const zeile of fehler) console.error(zeile);
    process.exit(1);
  }
  if (!nummerArg) {
    for (const block of definition.bloecke) {
      const offen = block.slugs.filter((slug) => offenePunkte(
        produkte.find((eintrag) => eintrag.slug === slug),
        definition.offen?.[slug],
      ).length).length;
      console.log(`Block ${block.nummer}: ${block.name} (${block.slugs.length}, offen ${offen})`);
    }
    console.log("Anzeigen: npm run freigabe -- <nummer>");
    console.log("Sichtbarkeit setzen: npm run freigabe -- <nummer> --schreiben");
    console.log("liste false bleibt aus der Kaufliste. 10077.0 und Nicht-KK-Artikel fasst der Befehl nicht an.");
    return;
  }
  const bericht = schalteBlock(repoRoot, Number(nummerArg), { schreiben, produkte });
  if (!bericht.ok) {
    for (const zeile of bericht.fehler) console.error(zeile);
    process.exit(1);
  }
  console.log(`${schreiben ? "Geschrieben" : "Nur Anzeige"}: Block ${bericht.block.nummer} ${bericht.block.name}`);
  for (const eintrag of bericht.geplant) {
    const liste = eintrag.liste === false ? ", bleibt aus der Kaufliste" : "";
    console.log(`- ${eintrag.artikelnummer} ${eintrag.slug} (${eintrag.status}${liste})`);
  }
  if (!schreiben) {
    console.log("Keine Datei geändert. Zum Umschalten dieselbe Nummer mit --schreiben.");
    return;
  }
  const lauf = spawnSync(process.execPath, [path.join(repoRoot, "scripts/generate-produkte.mjs")], {
    cwd: repoRoot,
    stdio: "inherit",
  });
  if (lauf.status !== 0) process.exit(lauf.status || 1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
