import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { erzeuge } from "../../scripts/generate-produkte.mjs";
import { isRedirect, root } from "../../scripts/lib.mjs";
import { ladeProdukte, seiteImBau } from "../../scripts/produkte-lib.mjs";
import { kontrastProbleme } from "./checks/contrast.mjs";
import { cssProbleme, reinheit } from "./checks/purity.mjs";
import { ladeSchema, pruefeSchema } from "./checks/schema.mjs";
import { katalogDaten, schreibeKatalogSeiten } from "./catalog.mjs";
import { robotsText, sitemapXml } from "./robots.mjs";
import { jsonLd, shellHtml } from "./render/shell.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const engine = path.resolve(here, "..");

const CSS = [
  ["", path.join(engine, "css/layers.css")],
  ["tokens", path.join(root, "site/theme/tokens.css")],
  ["base", path.join(engine, "css/base.css")],
  ["layout", path.join(engine, "css/layout.css")],
  ["components", path.join(engine, "css/components/button.css")],
  ["components", path.join(engine, "css/components/chip.css")],
  ["components", path.join(engine, "css/components/card.css")],
  ["components", path.join(engine, "css/components/hero.css")],
  ["components", path.join(engine, "css/components/stepper.css")],
  ["components", path.join(engine, "css/components/panel.css")],
  ["patterns", path.join(engine, "css/patterns/katalog.css")],
  ["patterns", path.join(engine, "css/patterns/produkt.css")],
  ["patterns", path.join(engine, "css/patterns/korb.css")],
  ["patterns", path.join(engine, "css/patterns/suche.css")],
  ["pages", path.join(engine, "css/pages/start.css")],
  ["pages", path.join(engine, "css/pages/inhalt.css")],
  ["pages", path.join(engine, "css/pages/aktuelles.css")],
  ["pages", path.join(engine, "css/pages/fehler.css")],
];

const SHELL_JS = [
  path.join(engine, "js/core/cart.js"),
  path.join(engine, "js/form-adapter.js"),
  path.join(engine, "js/modules/catalog-ui.js"),
  path.join(engine, "js/modules/helper-calc.js"),
  path.join(engine, "js/modules/catalog.js"),
  path.join(engine, "js/modules/measure.js"),
  path.join(engine, "js/shell.js"),
];

function lies(datei) {
  return fs.readFileSync(datei, "utf8");
}

function schreib(datei, text) {
  fs.mkdirSync(path.dirname(datei), { recursive: true });
  fs.writeFileSync(datei, text);
}

function hash(text) {
  return crypto.createHash("sha256").update(text).digest("hex").slice(0, 10);
}

function cssPfad(css) {
  return css.replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/g, (all, quote, wert) => {
    const roh = String(wert).trim();
    if (!roh || /^(?:data:|https?:|\/\/|#)/.test(roh)) return all;
    const aufgeloest = path.posix.normalize(path.posix.join("css", roh));
    const relativ = path.posix.relative("assets", aufgeloest);
    return `url("${relativ}")`;
  });
}

function schicht(name, text) {
  if (!name) return text;
  return `@layer ${name} {\n${text}\n}`;
}

function bundelCss() {
  const teile = CSS.map(([name, datei]) => schicht(name, cssPfad(lies(datei))));
  return `${teile.join("\n")}\n`;
}

function bundelJs() {
  return `${SHELL_JS.map((datei) => lies(datei)).join("\n")}\n`;
}

function kopiere(von, nach) {
  if (!fs.existsSync(von)) return;
  fs.cpSync(von, nach, { recursive: true });
}

function walkHtml(start, rel = "") {
  const out = [];
  const abs = path.join(start, rel);
  if (!fs.existsSync(abs)) return out;
  for (const eintrag of fs.readdirSync(abs, { withFileTypes: true })) {
    if ([".git", "node_modules", "dist", "engine", "scripts", "docs", "site", ".github"].includes(eintrag.name)) continue;
    const kind = rel ? `${rel}/${eintrag.name}` : eintrag.name;
    if (eintrag.isDirectory()) out.push(...walkHtml(start, kind));
    else if (eintrag.name.endsWith(".html")) out.push(kind);
  }
  return out;
}

function prefixVon(rel) {
  const ordner = path.posix.dirname(rel);
  if (ordner === ".") return "";
  return "../".repeat(ordner.split("/").length);
}

function aktivVon(rel) {
  if (rel === "index.html") return "start";
  const ordner = rel.split("/")[0];
  if (ordner === "mieten") return "mieten";
  if (ordner === "kaufen" || ordner === "produkt") return "kaufen";
  if (ordner === "aktuelles") return "aktuelles";
  if (ordner === "service") return "service";
  if (ordner === "kontakt") return "kontakt";
  if (ordner === "anfrage") return "anfrage";
  if (ordner === "ueber-uns") return "ueber";
  if (ordner === "impressum") return "impressum";
  if (ordner === "datenschutz") return "datenschutz";
  return "";
}

function seitenSkript(prefix, cssHref, site, suche) {
  const katalog = site.modul?.katalog !== false
    ? `<script type="module" src="${prefix}js/product-actions.js"></script>\n<script type="module" src="${prefix}js/panel.js"></script>\n`
    : "";
  const kern = `<script src="${prefix}assets/shell.${hash(bundelJs())}.js"></script>\n${katalog}`;
  const sucheTag = suche ? `<script type="module" src="${prefix}js/search.js"></script>\n` : "";
  return kern + sucheTag;
}

function ohneAltlasten(html) {
  return html
    .replace(/<link\b[^>]*href=["'][^"']*css\/(?:styles|sofort|design|system|suche|entwurf-start|entwurf-katalog)\.css[^"']*["'][^>]*>\s*/gi, "")
    .replace(/<script\b[^>]*\bsrc=["'][^"']*(?:^|\/)(?:nav|merkzettel|design|masse|suche|formular)\.js(?:\?[^"']*)?["'][^>]*>\s*<\/script>\s*/gi, "");
}

function kopfErgaenzen(html, site, prefix, cssHref) {
  let next = ohneAltlasten(html);
  if (!site.indexieren) {
    if (/<meta\b[^>]*name=["']robots["']/i.test(next)) {
      next = next.replace(/<meta\b[^>]*name=["']robots["'][^>]*>/i, '<meta name="robots" content="noindex, nofollow">');
    } else {
      next = next.replace(/<\/head>/i, '<meta name="robots" content="noindex, nofollow">\n</head>');
    }
  }
  if (!/property=["']og:title["']/i.test(next)) {
    const titel = (next.match(/<title>([^<]*)<\/title>/i) || [, site.name || ""])[1];
    const beschreibung = site.name || "";
    const og = [
      `<meta property="og:title" content="${titel}">`,
      `<meta property="og:description" content="${beschreibung}">`,
      `<meta property="og:type" content="website">`,
      `<meta property="og:url" content="${site.basisUrl || ""}">`,
      `<meta property="og:locale" content="de_DE">`,
    ].join("\n");
    next = next.replace(/<\/head>/i, `${og}\n</head>`);
  }
  if (!/application\/ld\+json/i.test(next)) {
    const daten = JSON.stringify(jsonLd(site)).replace(/</g, "\\u003c");
    next = next.replace(/<\/head>/i, `<script type="application/ld+json">${daten}</script>\n</head>`);
  }
  const siteJson = JSON.stringify({ ...site }).replace(/</g, "\\u003c");
  next = next.replace(/<\/head>/i, `<link rel="stylesheet" href="${prefix}${cssHref}">\n<script>window.SITE=${siteJson};</script>\n</head>`);
  return next;
}

function tausche(html, rel, site, cssHref) {
  if (isRedirect(html)) return kopfErgaenzen(html, site, prefixVon(rel), cssHref);
  const prefix = prefixVon(rel);
  const shell = shellHtml({ prefix, site, aktiv: aktivVon(rel), cssHref });
  if (!/<div class="top">/i.test(html) || !/<footer class="site-footer">/i.test(html)) {
    throw new Error(`Shell fehlt in ${rel}`);
  }
  let next = html.replace(/<div class="top">[\s\S]*?<\/header>\s*<\/div>/i, shell.kopf);
  const skripte = seitenSkript(prefix, cssHref, site, site.modul?.suche !== false);
  next = next.replace(/<footer class="site-footer">[\s\S]*?(?=<script\b)/i, `${shell.fuss}\n${skripte}`);
  return kopfErgaenzen(next, site, prefix, cssHref);
}

function pruefeDaten(site, texte, taxonomie) {
  const probleme = [];
  probleme.push(...pruefeSchema(site, ladeSchema(path.join(engine, "schema/brand.schema.json")), "brand"));
  probleme.push(...pruefeSchema(texte, ladeSchema(path.join(engine, "schema/texte.schema.json")), "texte"));
  probleme.push(...pruefeSchema(taxonomie, ladeSchema(path.join(engine, "schema/taxonomie.schema.json")), "taxonomie"));
  const produktSchema = ladeSchema(path.join(engine, "schema/produkt.schema.json"));
  if (site.modul?.katalog !== false) {
    for (const produkt of ladeProdukte(root)) {
      probleme.push(...pruefeSchema(produkt, produktSchema, produkt.slug || "produkt"));
    }
  }
  const aktuell = JSON.parse(lies(path.join(root, "site/content/aktuelles.json")));
  probleme.push(...pruefeSchema(aktuell, ladeSchema(path.join(engine, "schema/aktuelles.schema.json")), "aktuelles"));
  probleme.push(...kontrastProbleme(lies(path.join(root, "site/theme/tokens.css"))));
  probleme.push(...reinheit(engine));
  const cssDateien = CSS.filter(([name]) => name && name !== "tokens").map(([, datei]) => datei);
  probleme.push(...cssProbleme(cssDateien));
  return probleme;
}

export function baue(start = root) {
  const brand = JSON.parse(lies(path.join(start, "site/brand.json")));
  const texte = JSON.parse(lies(path.join(start, "site/texte.json")));
  const taxonomie = JSON.parse(lies(path.join(start, "site/taxonomie.json")));
  const site = { ...brand, texte, taxonomie };
  const probleme = pruefeDaten(site, texte, taxonomie);
  if (probleme.length) {
    for (const problem of probleme.slice(0, 40)) console.error(problem);
    throw new Error(`Build: ${probleme.length} Prüfung(en) fehlgeschlagen`);
  }
  const dist = path.join(start, "dist");
  fs.rmSync(dist, { recursive: true, force: true });
  fs.mkdirSync(dist, { recursive: true });
  const css = bundelCss();
  const js = bundelJs();
  const cssHref = `assets/app.${hash(css)}.css`;
  const jsName = `shell.${hash(js)}.js`;
  kopiere(path.join(start, "assets"), path.join(dist, "assets"));
  kopiere(path.join(start, "images"), path.join(dist, "images"));
  kopiere(path.join(start, "data"), path.join(dist, "data"));
  kopiere(path.join(start, "js"), path.join(dist, "js"));
  schreib(path.join(dist, cssHref), css);
  schreib(path.join(dist, "assets", jsName), js);
  schreib(path.join(dist, "js/search.js"), lies(path.join(engine, "js/modules/search.js")));
  schreib(path.join(dist, "js/suche-kern.mjs"), lies(path.join(start, "scripts/suche-kern.mjs")));
  schreib(path.join(dist, "js/product-actions.js"), lies(path.join(engine, "js/modules/product-actions.js")));
  schreib(path.join(dist, "js/aktion-kern.mjs"), lies(path.join(engine, "js/modules/aktion-kern.mjs")));
  schreib(path.join(dist, "js/laufmeter.mjs"), lies(path.join(engine, "js/modules/laufmeter.mjs")));
  schreib(path.join(dist, "js/feld-paket.mjs"), lies(path.join(engine, "js/modules/feld-paket.mjs")));
  schreib(path.join(dist, "js/panel.js"), lies(path.join(engine, "js/modules/panel.js")));
  schreib(path.join(dist, "js/panel-state.mjs"), lies(path.join(engine, "js/modules/panel-state.mjs")));
  const slugs = new Set();
  if (site.modul?.katalog !== false) {
    erzeuge(start, { htmlWurzel: dist });
    for (const produkt of ladeProdukte(start)) {
      if (seiteImBau(produkt)) slugs.add(produkt.slug);
    }
  }
  schreibeKatalogSeiten(start, site, ladeProdukte(start));
  kopiere(path.join(start, "data"), path.join(dist, "data"));
  schreib(path.join(dist, "data/catalog.json"), `${JSON.stringify(katalogDaten(ladeProdukte(start), taxonomie))}\n`);
  schreib(path.join(dist, "data/aktuelles.json"), lies(path.join(start, "site/content/aktuelles.json")));
  for (const rel of walkHtml(start)) {
    if (rel.startsWith("produkt/")) {
      const slug = rel.split("/")[1];
      if (slugs.has(slug)) continue;
    }
    const html = lies(path.join(start, rel));
    if (rel === "admin/index.html") {
      if (!/noindex\s*,\s*nofollow/i.test(html)) {
        throw new Error("admin/index.html: noindex, nofollow fehlt");
      }
      schreib(path.join(dist, rel), html);
      continue;
    }
    schreib(path.join(dist, rel), tausche(html, rel, site, cssHref));
  }
  for (const rel of walkHtml(dist, "produkt")) {
    const datei = path.join(dist, rel);
    const html = lies(datei);
    if (isRedirect(html)) continue;
    if (html.includes("window.SITE=")) continue;
    schreib(datei, tausche(html, rel, site, cssHref));
  }
  schreib(path.join(dist, "robots.txt"), robotsText(site.indexieren === true));
  schreib(path.join(dist, ".nojekyll"), "");
  if (site.indexieren === true) {
    const pfade = walkHtml(dist)
      .filter((rel) => !rel.startsWith("admin/") && !isRedirect(lies(path.join(dist, rel))))
      .map((rel) => (rel === "index.html" ? "" : rel.replace(/index\.html$/, "")));
    schreib(path.join(dist, "sitemap.xml"), sitemapXml(site.basisUrl, pfade));
  }
  return { dist, cssHref, seiten: walkHtml(dist).length };
}

function main() {
  const ergebnis = baue(root);
  console.log(`Build: ${ergebnis.seiten} Seiten nach ${path.relative(root, ergebnis.dist)}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
