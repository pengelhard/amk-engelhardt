import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { root } from "./lib.mjs";
import {
  PRODUKT_DIR,
  STANDARD_SKRIPTE,
  UNTERKATEGORIE,
  schreibeJson,
} from "./produkte-lib.mjs";

function decode(value) {
  return String(value ?? "")
    .replace(/&quot;/g, "\"")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function texte(html, summary) {
  const block = html.match(new RegExp(`<summary>${summary}</summary>([\\s\\S]*?)</details>`));
  if (!block) return [];
  return [...block[1].matchAll(/<p>([^<]*)<\/p>/g)].map((treffer) => decode(treffer[1]));
}

function zeilen(html) {
  return [...html.matchAll(/<tr><th scope="row">([^<]*)<\/th><td>([^<]*)<\/td><\/tr>/g)]
    .map((treffer) => ({ schluessel: decode(treffer[1]), wert: decode(treffer[2]) }));
}

function skripte(html) {
  return [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map((treffer) => treffer[1]);
}

function gleich(a, b) {
  return a.length === b.length && a.every((wert, index) => wert === b[index]);
}

function unterVon(eintrag) {
  const art = eintrag.attr && eintrag.attr.art ? eintrag.attr.art : "";
  if (eintrag.shop === "bauzaune") return "Bauzaun";
  if (eintrag.shop === "zubehoer") return "Zaunzubehör";
  if (eintrag.shop === "tore") return "Türen & Tore";
  if (eintrag.shop === "sichtschutz") return "Sichtschutz & Planen";
  if (eintrag.shop === "gitter") return "Absperrgitter";
  if (eintrag.shop === "schilder") return "Verkehrsschilder";
  if (eintrag.shop === "anhaenger") return art || "Hochlader";
  if (eintrag.shop === "verkehr") {
    const zuordnung = {
      Betonschwellen: "Bodenleitschwellen",
      Schleuse: "Schleusen",
      "Bühne": "Bühnen",
      Schranken: "Absperrschranken",
      Baken: "Leitbaken",
    };
    return zuordnung[art] || "Absperrschranken";
  }
  return "Zaunzubehör";
}

function bilderVon(eintrag) {
  if (Array.isArray(eintrag.bilder) && eintrag.bilder.length) {
    return eintrag.bilder.map((bild) => ({
      pfad: bild.src,
      alt: bild.alt || eintrag.alt || eintrag.name,
      breite: bild.w,
      hoehe: bild.h,
      ...(bild.small ? { klein: bild.small } : {}),
    }));
  }
  if (!eintrag.bild) return [];
  return [{
    pfad: eintrag.bild,
    alt: eintrag.alt || eintrag.name,
    breite: eintrag.width,
    hoehe: eintrag.height,
    ...(eintrag.bildSmall ? { klein: eintrag.bildSmall } : {}),
  }];
}

function abschnitte(html) {
  const start = html.indexOf('<section class="copy">');
  const body = html.slice(start, html.indexOf("</main>", start));
  const map = new Map();
  const re = /<h2(?:\s+id="[^"]*")?>([^<]*)<\/h2>([\s\S]*?)(?=<h2|$)/g;
  let treffer;
  while ((treffer = re.exec(body))) {
    const titel = treffer[1];
    for (const slug of treffer[2].matchAll(/data-slug="([^"]+)"/g)) map.set(slug[1], titel);
    for (const href of treffer[2].matchAll(/href="\.\.\/produkt\/([^"/]+)\/"/g)) {
      if (!map.has(href[1])) map.set(href[1], titel);
    }
  }
  return map;
}

function zuschnitt(html, eintrag) {
  const img = (html.match(/<figure class="scene"><img([^>]*)>/) || [])[1] || "";
  if (eintrag.bildSmall) return "klein";
  if (/srcset="/.test(img)) return "einzeln";
  return "keins";
}

function produktAusKatalog(eintrag, index, orte, seitenHtml) {
  const unter = unterVon(eintrag);
  const ziel = UNTERKATEGORIE[unter];
  const html = seitenHtml.get(eintrag.slug) || "";
  const seite = Boolean(html) && !/http-equiv="refresh"/i.test(html);
  const produkt = {
    artikelnummer: String(eintrag.code || ""),
    name: eintrag.name,
    slug: eintrag.slug,
    kategorie: ziel.kategorie,
    unterkategorie: unter,
    mieten: (eintrag.modi || []).includes("miete"),
    kaufen: (eintrag.modi || []).includes("kauf") || !(eintrag.modi || []).length,
    status: "verfuegbar",
    einzelstueck: false,
    preis: eintrag.preis == null || eintrag.preis === "" ? null : String(eintrag.preis),
    kurzbeschreibung: eintrag.lead || "",
    kurzmass: eintrag.kicker || "",
    beschreibung: (eintrag.text || []).join("\n\n"),
    technische_daten: (eintrag.specs || []).map((zeile) => ({ schluessel: zeile[0], wert: zeile[1] })),
    bilder: bilderVon(eintrag),
    zubehoer: [],
    varianten: [],
    sortierung: index,
    quelle: eintrag.seite || eintrag.quelle || "",
    abschnitt: orte.get(eintrag.slug) || "",
    liste: orte.has(eintrag.slug),
    seite,
    layout: eintrag.sammel ? "sammel" : "standard",
    bildzuschnitt: seite ? zuschnitt(html, eintrag) : (eintrag.bildSmall ? "klein" : "keins"),
    katalog: eintrag,
  };
  if (eintrag.pdf) produkt.pdf = eintrag.pdf;
  if (seite) {
    const verwendet = skripte(html);
    if (verwendet.length && !gleich(verwendet, STANDARD_SKRIPTE)) produkt.skripte = verwendet;
  }
  return produkt;
}

function produktAusSchild(slug, html, index) {
  const name = decode((html.match(/<h1>([^<]*)<\/h1>/) || [])[1] || slug);
  const lead = decode((html.match(/<h1>[^<]*<\/h1>\s*<p>([^<]*)<\/p>/) || [])[1] || "");
  const img = (html.match(/<figure class="scene"><img([^>]*)>/) || [])[1] || "";
  const attr = (nameKey) => decode((img.match(new RegExp(`${nameKey}="([^"]*)"`)) || [])[1] || "");
  const bestell = decode((html.match(/data-slug="([^"]*)"/) || [])[1] || `schild:${slug.replace(/^schild-/, "")}`);
  const unter = lead || "Gefahrzeichen";
  const ziel = UNTERKATEGORIE[unter];
  const produkt = {
    artikelnummer: name.split(" ").slice(0, name.includes("-") ? 2 : 2).join(" "),
    name,
    slug,
    kategorie: ziel ? ziel.kategorie : "Verkehrsabsicherung & Schilder",
    unterkategorie: ziel ? unter : "Gefahrzeichen",
    mieten: true,
    kaufen: true,
    status: "verfuegbar",
    einzelstueck: false,
    preis: null,
    kurzbeschreibung: lead,
    kurzmass: "",
    beschreibung: "",
    technische_daten: [],
    bilder: [{
      pfad: attr("src").replace(/^(\.\.\/)+/, ""),
      alt: attr("alt") || name,
      breite: Number(attr("width") || 200),
      hoehe: Number(attr("height") || 200),
    }],
    zubehoer: [],
    varianten: [],
    sortierung: 10000 + index,
    quelle: "",
    abschnitt: "",
    liste: false,
    seite: true,
    layout: "schild",
    bildzuschnitt: "keins",
    bestellslug: bestell,
  };
  const nummer = name.match(/^(Z\s+[0-9][0-9A-Za-z.-]*)/);
  produkt.artikelnummer = nummer ? nummer[1] : name;
  const verwendet = skripte(html);
  if (verwendet.length && !gleich(verwendet, STANDARD_SKRIPTE)) produkt.skripte = verwendet;
  return produkt;
}

export function migriere(start, { force = false } = {}) {
  const dir = path.join(start, PRODUKT_DIR);
  if (fs.existsSync(dir) && fs.readdirSync(dir).some((name) => name.endsWith(".json")) && !force) {
    throw new Error("site/content/produkte ist schon gefüllt. --force überschreibt.");
  }
  const katalog = JSON.parse(fs.readFileSync(path.join(start, "data/katalog.json"), "utf8"));
  const kaufen = fs.readFileSync(path.join(start, "kaufen/index.html"), "utf8");
  const orte = abschnitte(kaufen);
  const seiten = new Map();
  const produktRoot = path.join(start, "produkt");
  for (const name of fs.readdirSync(produktRoot)) {
    const datei = path.join(produktRoot, name, "index.html");
    if (fs.existsSync(datei)) seiten.set(name, fs.readFileSync(datei, "utf8"));
  }
  const produkte = katalog.map((eintrag, index) => produktAusKatalog(eintrag, index, orte, seiten));
  const schilder = [...seiten.keys()].filter((name) => name.startsWith("schild-")).sort();
  schilder.forEach((slug, index) => produkte.push(produktAusSchild(slug, seiten.get(slug), index)));
  fs.mkdirSync(dir, { recursive: true });
  for (const produkt of produkte) {
    const datei = path.join(dir, `${produkt.slug}.json`);
    const { katalog: bestand, ...rest } = produkt;
    const ausgabe = bestand ? { ...rest, katalog: bestand } : rest;
    schreibeJson(datei, ausgabe);
  }
  return produkte.length;
}

function main() {
  const anzahl = migriere(root, { force: process.argv.includes("--force") });
  console.log(`Migration: ${anzahl} Produktdateien in ${PRODUKT_DIR}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
