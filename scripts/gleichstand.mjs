import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { root } from "./lib.mjs";
import { decode } from "./produkte-lib.mjs";

const FIXTUR = path.join(root, "scripts/fixtures/gleichstand.json");

function attr(tag, name) {
  const treffer = String(tag).match(new RegExp(`${name}="([^"]*)"`));
  return treffer ? decode(treffer[1]) : "";
}

function imgDaten(tag) {
  return {
    src: attr(tag, "src"),
    srcset: attr(tag, "srcset"),
    sizes: attr(tag, "sizes"),
    width: attr(tag, "width"),
    height: attr(tag, "height"),
    alt: attr(tag, "alt"),
  };
}

function specs(html) {
  return [...html.matchAll(/<tr><th scope="row">([^<]*)<\/th><td>([^<]*)<\/td><\/tr>/g)]
    .map((treffer) => [decode(treffer[1]), decode(treffer[2])]);
}

function beschreibung(html) {
  const block = html.match(/<summary>Beschreibung<\/summary>([\s\S]*?)<\/details>/);
  if (!block) return [];
  return [...block[1].matchAll(/<p>([^<]*)<\/p>/g)].map((treffer) => decode(treffer[1]));
}

function pdf(html) {
  return decode((html.match(/class="sheet-pdf"><a href="([^"]+)"/) || [])[1] || "");
}

function formular(html) {
  if (/<form class="schilder"/.test(html)) return { typ: "schilder" };
  const tag = (html.match(/<form class="order"([^>]*)>/) || [])[1];
  if (!tag) return null;
  return {
    typ: "order",
    slug: attr(tag, "data-slug"),
    name: attr(tag, "data-name"),
    bild: attr(tag, "data-bild"),
    kat: attr(tag, "data-kat"),
  };
}

function kachel(article) {
  return {
    href: attr(article, "href"),
    name: decode((article.match(/<h3>([^<]*)<\/h3>/) || [])[1] || ""),
    kicker: decode((article.match(/<\/a>\s*<p>([^<]*)<\/p>/) || [])[1] || ""),
    img: imgDaten((article.match(/<img\b([^>]*)>/) || [])[1] || ""),
    specs: specs(article),
    texte: beschreibung(article),
    pdf: pdf(article),
    form: formular(article),
  };
}

export function kaufStand(html) {
  const start = html.indexOf('<section class="copy">');
  const ende = html.indexOf("</main>", start);
  const body = html.slice(start, ende);
  const abschnitte = [];
  const re = /<h2([^>]*)>([^<]*)<\/h2>([\s\S]*?)(?=<h2|$)/g;
  let treffer;
  while ((treffer = re.exec(body))) {
    const artikel = treffer[3].split(/<article class="tile">/).slice(1).map((teil) => kachel(`<article class="tile">${teil}`));
    abschnitte.push({
      id: attr(treffer[1], "id"),
      titel: decode(treffer[2]),
      kacheln: artikel,
    });
  }
  return abschnitte;
}

function lead(main) {
  let rest = main
    .replace(/<details[\s\S]*?<\/details>/g, "")
    .replace(/<form[\s\S]*?<\/form>/g, "")
    .replace(/<ul class="specs"[\s\S]*?<\/ul>/g, "")
    .replace(/<figure[\s\S]*?<\/figure>/g, "")
    .replace(/<nav[\s\S]*?<\/nav>/g, "")
    .replace(/<h1[\s\S]*?<\/h1>/g, "");
  return [...rest.matchAll(/<p>([^<]*)<\/p>/g)].map((treffer) => decode(treffer[1].trim()));
}

function crumbs(main) {
  const nav = (main.match(/<nav class="crumbs"[\s\S]*?<\/nav>/) || [])[0] || "";
  const teile = [];
  for (const treffer of nav.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>|<span aria-current="page">([\s\S]*?)<\/span>/g)) {
    teile.push(decode((treffer[1] || treffer[2] || "").replace(/<[^>]+>/g, "").trim()));
  }
  return teile;
}

export function seitenStand(html) {
  const main = (html.match(/<main[\s\S]*?<\/main>/) || [])[0] || "";
  return {
    title: decode((html.match(/<title>([^<]*)<\/title>/) || [])[1] || ""),
    description: decode((html.match(/<meta name="description" content="([^"]*)">/) || [])[1] || ""),
    h1: decode((main.match(/<h1>([^<]*)<\/h1>/) || [])[1] || ""),
    lead: lead(main),
    preis: decode((main.match(/<ul class="specs">[\s\S]*?<strong>([^<]*)<\/strong>/) || [])[1] || ""),
    crumbs: crumbs(main),
    img: imgDaten((((main.match(/<figure class="scene[\s\S]*?<\/figure>/) || [])[0] || "").match(/<img([^>]*)>/) || [])[1] || ""),
    specs: specs(main),
    texte: beschreibung(main),
    pdf: pdf(main),
    form: formular(main),
    skripte: [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map((treffer) => treffer[1]),
  };
}

export function standAufnehmen(start = root) {
  const kaufen = fs.readFileSync(path.join(start, "kaufen/index.html"), "utf8");
  const seiten = {};
  const dir = path.join(start, "produkt");
  for (const name of fs.readdirSync(dir).sort()) {
    if (name === "beispiel") continue;
    const datei = path.join(dir, name, "index.html");
    if (!fs.existsSync(datei)) continue;
    const html = fs.readFileSync(datei, "utf8");
    if (/http-equiv="refresh"/i.test(html)) continue;
    seiten[`produkt/${name}/index.html`] = seitenStand(html);
  }
  return {
    herkunft: "Handstand der Kaufliste und der Produktseiten, aufgenommen vor dem Generator.",
    kaufen: kaufStand(kaufen),
    seiten,
  };
}

export function unterschied(ist, soll, pfad = "") {
  const fund = [];
  if (Array.isArray(soll) || Array.isArray(ist)) {
    const links = Array.isArray(ist) ? ist : [];
    const rechts = Array.isArray(soll) ? soll : [];
    if (links.length !== rechts.length) fund.push(`${pfad}: ${links.length} statt ${rechts.length}`);
    const menge = Math.max(links.length, rechts.length);
    for (let index = 0; index < menge; index += 1) fund.push(...unterschied(links[index], rechts[index], `${pfad}[${index}]`));
    return fund;
  }
  if (soll && typeof soll === "object") {
    const links = ist && typeof ist === "object" ? ist : {};
    for (const key of Object.keys(soll)) fund.push(...unterschied(links[key], soll[key], pfad ? `${pfad}.${key}` : key));
    return fund;
  }
  if (ist !== soll) fund.push(`${pfad}: ${JSON.stringify(ist)} ≠ ${JSON.stringify(soll)}`);
  return fund;
}

function ohneSkripte(stand) {
  const seiten = {};
  for (const [key, seite] of Object.entries(stand.seiten || {})) {
    const kopie = { ...seite };
    delete kopie.skripte;
    delete kopie.form;
    seiten[key] = kopie;
  }
  return { kaufen: stand.kaufen, seiten };
}

export function vergleiche(start = root, fixture = FIXTUR) {
  const basis = fs.existsSync(path.join(start, "dist/produkt")) ? path.join(start, "dist") : start;
  const soll = ohneSkripte(JSON.parse(fs.readFileSync(fixture, "utf8")));
  const ist = ohneSkripte(standAufnehmen(basis));
  return unterschied({ seiten: ist.seiten }, { seiten: soll.seiten });
}

function main() {
  if (process.argv.includes("--schreiben")) {
    fs.mkdirSync(path.dirname(FIXTUR), { recursive: true });
    fs.writeFileSync(FIXTUR, `${JSON.stringify(standAufnehmen(root), null, 2)}\n`);
    const stand = standAufnehmen(root);
    console.log(`Gleichstand festgehalten: ${stand.kaufen.reduce((summe, abschnitt) => summe + abschnitt.kacheln.length, 0)} Kacheln, ${Object.keys(stand.seiten).length} Seiten`);
    return;
  }
  const fund = vergleiche();
  if (fund.length) {
    console.error(`Gleichstand: ${fund.length} Abweichung(en)`);
    for (const zeile of fund.slice(0, 40)) console.error(`  ${zeile}`);
    process.exit(1);
  }
  console.log("Gleichstand: Kaufliste und Produktseiten entsprechen dem festgehaltenen Handstand");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
