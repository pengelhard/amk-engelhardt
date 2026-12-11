import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ladeFreigabe, offenePunkte } from "./freigabe-block.mjs";
import { root } from "./lib.mjs";
import { baueIndex } from "./suche-kern.mjs";
import {
  ABSCHNITTE,
  UNTERKATEGORIE,
  anhaengerZeilen,
  beschreibungHtml,
  esc,
  hauptbild,
  inDerListe,
  katalogListe,
  ladeProdukte,
  preisText,
  seiteImBau,
  schreibeJson,
  srcsetWert,
  zubehoerZiele,
} from "./produkte-lib.mjs";

function metaBeschreibung(produkt) {
  if (produkt.layout === "schild") return produkt.kurzbeschreibung || produkt.name;
  if (produkt.kurzmass) return produkt.kurzmass;
  return produkt.name;
}

function produktdaten(produkt) {
  const bild = hauptbild(produkt);
  const modi = [];
  if (produkt.mieten === true) modi.push("miete");
  if (produkt.kaufen !== false) modi.push("kauf");
  const arten = Array.isArray(produkt.bestellarten)
    ? produkt.bestellarten.filter((art) => art && typeof art === "object" && art.id && art.name)
    : [];
  return {
    slug: produkt.slug,
    name: produkt.name,
    bild: bild.pfad || "",
    alt: bild.alt || produkt.name || "",
    bilder: (produkt.bilder || []).filter((eintrag) => eintrag && eintrag.pfad).map((eintrag) => ({
      src: eintrag.pfad,
      alt: eintrag.alt || produkt.name || "",
    })),
    kurz: produkt.kurzmass || "",
    modi,
    status: produkt.status,
    kat: kategorieKat(produkt),
    bestellarten: arten.map((art) => ({
      id: String(art.id),
      name: String(art.name),
      standard: Number(art.standard) || 0,
      einheit: art.einheit || "stk",
      hinweis: art.hinweis || "",
    })),
  };
}

function skripteVon(produkt) {
  return [`<script type="application/json" id="produkt-daten">${JSON.stringify(produktdaten(produkt)).replace(/</g, "\\u003c")}</script>`];
}

function kategorieKat(produkt) {
  if (produkt.katalog && produkt.katalog.kat) return produkt.katalog.kat;
  return (UNTERKATEGORIE[produkt.unterkategorie] || {}).kat || "";
}

function figure(produkt) {
  const bilder = (produkt.bilder || []).filter((eintrag) => eintrag && eintrag.pfad);
  const bild = bilder[0] || hauptbild(produkt);
  const srcset = srcsetWert(produkt, "../../");
  const set = srcset ? ` srcset="${esc(srcset)}"` : "";
  const sizes = srcset ? ' sizes="(min-width: 800px) 46vw, 100vw"' : "";
  const haupt = `<img src="../../${esc(bild.pfad)}"${set}${sizes} width="${bild.breite}" height="${bild.hoehe}" alt="${esc(bild.alt)}" decoding="async">`;
  if (bilder.length < 2) {
    return `<figure class="scene">${haupt}</figure>`;
  }
  const imgs = haupt + bilder.slice(1).map((eintrag) => (
    `<img src="../../${esc(eintrag.pfad)}" alt="${esc(eintrag.alt || produkt.name)}" width="${eintrag.breite}" height="${eintrag.hoehe}" decoding="async">`
  )).join("");
  const punkte = bilder.map((_, index) => (
    `<button type="button" class="galerie-punkt" data-galerie-punkt="${index}" aria-label="Bild ${index + 1}"></button>`
  )).join("");
  return `<figure class="scene produkt-galerie"><div class="produkt-galerie-band" data-galerie>${imgs}</div><button type="button" class="galerie-pfeil galerie-pfeil--zurueck" data-galerie-zurueck aria-label="Vorheriges Bild">‹</button><button type="button" class="galerie-pfeil galerie-pfeil--vor" data-galerie-vor aria-label="Nächstes Bild">›</button><div class="galerie-punkte">${punkte}</div><p class="galerie-stand" data-galerie-stand>1 / ${bilder.length}</p></figure>`;
}

function crumbs(produkt) {
  const name = esc(produkt.name);
  const mitte = produkt.layout === "schild"
    ? ' <span aria-hidden="true">›</span> <a href="../../kaufen/?gruppe=verkehr">Verkehrsabsicherung &amp; Schilder</a>'
    : "";
  return `<nav class="crumbs" aria-label="Brotkrumen"><a href="../../">Start</a> <span aria-hidden="true">›</span> <a href="../../kaufen/">Kaufen</a>${mitte} <span aria-hidden="true">›</span> <span aria-current="page">${name}</span></nav>`;
}

function datenHtml(produkt) {
  const zeilen = [...(produkt.technische_daten || []), ...anhaengerZeilen(produkt)];
  const absatz = beschreibungHtml(produkt.beschreibung);
  const pdf = produkt.pdf || "";
  let html = "";
  if (zeilen.length || pdf) {
    const rows = zeilen.map((zeile) => `            <tr><th scope="row">${esc(zeile.schluessel)}</th><td>${esc(zeile.wert)}</td></tr>`).join("\n");
    const table = zeilen.length
      ? `<table class="spec-table">\n          <tbody>\n${rows}\n          </tbody>\n        </table>`
      : "";
    const pdfHtml = pdf ? `\n        <p class="sheet-pdf"><a href="${esc(pdf)}">Datenblatt (PDF)</a></p>` : "";
    html += `<details class="daten-block" open>\n        <summary>Technische Daten</summary>\n        ${table}${pdfHtml}\n      </details>\n`;
  }
  if (absatz) {
    html += `<details class="daten-block" open>\n        <summary>Beschreibung</summary>\n${absatz}\n      </details>\n`;
  }
  return html;
}

function zubehoerBlock(produkt, produkte) {
  const ziele = zubehoerZiele(produkt, produkte || []);
  if (!ziele.length) return "";
  const items = ziele.map((ziel) => `        <li><a href="../../produkt/${esc(ziel.slug)}/">${esc(ziel.name)}</a></li>`).join("\n");
  return `<section class="detail-block">\n        <h2>Zubehör</h2>\n        <ul class="detail-links">\n${items}\n        </ul>\n      </section>\n`;
}

function formular(produkt) {
  if (produkt.layout === "sammel") {
    return `<form class="schilder" data-schilder>
            <div class="schild-liste" data-schild-liste></div>
            <div class="field"><label for="hinweis-schilder-seite">Größe, Folie, Ständer</label><textarea id="hinweis-schilder-seite" name="hinweis"></textarea></div>
            <button class="btn" type="submit">In den Anfragekorb</button>
          </form>`;
  }
  const bild = hauptbild(produkt);
  const slug = produkt.bestellslug || produkt.slug;
  return `<form class="order" data-order data-slug="${esc(slug)}" data-name="${esc(produkt.name)}" data-bild="${esc(bild.pfad)}" data-kat="${esc(kategorieKat(produkt))}">
      <div class="field order-qty"><label for="menge-${esc(produkt.slug)}">Menge</label><input id="menge-${esc(produkt.slug)}" name="menge" type="number" min="1" max="9999" value="1" inputmode="numeric" required></div>
      <button class="btn" type="submit">In den Anfragekorb</button>
    </form>`;
}

export function hauptteil(produkt, produkte = []) {
  const lead = produkt.layout === "sammel" ? "" : (produkt.kurzbeschreibung || "");
  const leadHtml = lead ? `\n          <p>${esc(lead)}</p>` : "";
  const daten = produkt.layout === "sammel" ? "" : datenHtml(produkt);
  return `  <main id="inhalt">
    <section>
      <div class="wrap detail">
        <div class="detail-spalte">
          ${figure(produkt)}
          ${daten}
        </div>
        <div class="detail-kauf">
          ${crumbs(produkt)}
          <h1>${esc(produkt.name)}</h1>${leadHtml}
          <ul class="specs"><li><span>Preis</span><strong>${esc(preisText(produkt))}</strong></li></ul>
          <div data-produkt-aktion></div>
          ${zubehoerBlock(produkt, produkte)}
        </div>
      </div>
    </section>
  </main>`;
}

export function seitenHtml(produkt, vorlage, produkte = []) {
  return vorlage
    .replaceAll("{{TITEL}}", `${esc(produkt.name)} – AMK Engelhardt`)
    .replaceAll("{{BESCHREIBUNG}}", esc(metaBeschreibung(produkt)))
    .replaceAll("{{MAIN}}", hauptteil(produkt, produkte))
    .replaceAll("{{SKRIPTE}}", skripteVon(produkt).map((src) => (
      src.startsWith("<script") ? `  ${src}` : `  <script src="${esc(src)}"></script>`
    )).join("\n"));
}

function kachelHtml(produkt) {
  const bild = hauptbild(produkt);
  const srcset = srcsetWert(produkt, "../");
  const set = srcset ? ` srcset="${esc(srcset)}"` : "";
  const sizes = srcset ? ' sizes="(min-width: 800px) 30vw, 100vw"' : "";
  const kicker = produkt.kurzmass ? `\n      <p>${esc(produkt.kurzmass)}</p>` : "\n";
  const form = produkt.layout === "sammel" ? "" : `${formular(produkt)}\n    `;
  return `<article class="tile">
      <a href="../produkt/${esc(produkt.slug)}/">
        <span class="frame"><img loading="lazy" src="../${esc(bild.pfad)}"${set}${sizes} width="${bild.breite}" height="${bild.hoehe}" alt="${esc(bild.alt)}" decoding="async"></span>
        <h3>${esc(produkt.name)}</h3>
      </a>${kicker}
      ${datenHtml(produkt)}${form}</article>`;
}

export function kaufAbschnitte(produkte) {
  const bekannt = new Set(ABSCHNITTE.map((abschnitt) => abschnitt.titel));
  const extra = [];
  for (const produkt of produkte) {
    if (!inDerListe(produkt) || !produkt.abschnitt || bekannt.has(produkt.abschnitt)) continue;
    bekannt.add(produkt.abschnitt);
    extra.push({ titel: produkt.abschnitt });
  }
  let kopf = null;
  const bloecke = [];
  const schiebe = (abschnitt) => {
    if (abschnitt.nurTitel) {
      kopf = abschnitt;
      return;
    }
    const kacheln = produkte.filter((produkt) => produkt.abschnitt === abschnitt.titel && inDerListe(produkt));
    if (!kacheln.length) return;
    if (kopf) {
      bloecke.push(kopf);
      kopf = null;
    }
    bloecke.push({ ...abschnitt, kacheln });
  };
  for (const abschnitt of [...ABSCHNITTE, ...extra]) schiebe(abschnitt);
  return bloecke.map((abschnitt) => {
    const id = abschnitt.id ? ` id="${esc(abschnitt.id)}"` : "";
    const titel = `<h2${id}>${esc(abschnitt.titel)}</h2>`;
    if (abschnitt.nurTitel) return `<section class="copy"><div class="wrap">${titel}</div></section>`;
    return `<section class="copy"><div class="wrap">${titel}<div class="tiles">${abschnitt.kacheln.map(kachelHtml).join("")}</div></div></section>`;
  }).join("\n");
}

export function kaufenHtml(bisher, produkte) {
  const start = bisher.indexOf('<section class="copy">');
  const ende = bisher.indexOf("</main>", start);
  if (start < 0 || ende < 0) throw new Error("kaufen/index.html: Produktliste nicht gefunden");
  return `${bisher.slice(0, start)}${kaufAbschnitte(produkte)}\n${bisher.slice(ende)}`;
}

function ziel(datei, text, pruefen, abweichungen) {
  const vorhanden = fs.existsSync(datei) ? fs.readFileSync(datei, "utf8") : "";
  if (pruefen) {
    if (vorhanden !== text) abweichungen.push(path.relative(root, datei).split(path.sep).join("/"));
    return;
  }
  if (vorhanden === text) return;
  fs.mkdirSync(path.dirname(datei), { recursive: true });
  fs.writeFileSync(datei, text);
}

function vorschauKachel(produkt, punkte) {
  const bild = hauptbild(produkt);
  const offen = punkte.length ? `\n      <p class="offen">Offen: ${esc(punkte.join(" · "))}</p>` : "";
  const bildHtml = bild
    ? `<span class="frame"><img loading="lazy" src="../../${esc(bild.pfad)}" width="${bild.breite}" height="${bild.hoehe}" alt="${esc(bild.alt || produkt.name)}" decoding="async"></span>`
    : "";
  return `<article class="tile">
      <a href="../../produkt/${esc(produkt.slug)}/">
        ${bildHtml}
        <h3>${esc(produkt.name)}</h3>
      </a>
      <p>${esc(produkt.artikelnummer || "")}</p>${offen}
    </article>`;
}

export function vorschauHtml(produkte, vorlage, definition = null) {
  const freigabe = definition || ladeFreigabe();
  const nachSlug = new Map(produkte.map((produkt) => [produkt.slug, produkt]));
  const imBlock = new Set((freigabe.bloecke || []).flatMap((block) => block.slugs || []));
  const abschnitt = (titel, kacheln) => (
    `<section class="copy"><div class="wrap"><h2>${titel}</h2>${kacheln ? `<div class="tiles">${kacheln}</div>` : ""}</div></section>`
  );
  const bloecke = (freigabe.bloecke || []).map((block) => {
    const liste = (block.slugs || [])
      .map((slug) => nachSlug.get(slug))
      .filter((produkt) => produkt && produkt.herkunft === "kk-katalog" && produkt.status !== "verfuegbar");
    const kacheln = liste.map((produkt) => vorschauKachel(
      produkt,
      offenePunkte(produkt, freigabe.offen?.[produkt.slug]),
    )).join("");
    const titel = `Block ${esc(block.nummer)} · ${esc(block.name)} (${liste.length})`;
    return abschnitt(titel, kacheln);
  }).join("\n");
  const rest = produkte.filter((produkt) => (
    produkt.herkunft === "kk-katalog" && produkt.status !== "verfuegbar" && !imBlock.has(produkt.slug)
  ));
  const restHtml = rest.length
    ? abschnitt(`Ohne Block (${rest.length})`, rest.map((produkt) => vorschauKachel(produkt, offenePunkte(produkt, freigabe.offen?.[produkt.slug]))).join(""))
    : "";
  const aussen = Object.entries(freigabe.offen || {})
    .filter(([slug]) => !imBlock.has(slug))
    .map(([slug, text]) => {
      const produkt = nachSlug.get(slug);
      if (!produkt) return "";
      const name = `${produkt.artikelnummer || slug} ${produkt.name}`;
      const ziel = produkt.seite === false
        ? esc(name)
        : `<a href="../../produkt/${esc(slug)}/">${esc(name)}</a>`;
      return `<p class="offen">Offen: ${ziel} — ${esc(text)}. Steht in keinem Freigabe-Block und bleibt, wie es ist.</p>`;
    })
    .filter(Boolean)
    .join("\n      ");
  const main = `  <main id="inhalt">
    <section class="copy"><div class="wrap">
      <h1>Neue Produkte</h1>
      <p>Vorschau in Freigabe-Blöcken. Diese Artikel sind ausgeblendet und nicht im Menü verlinkt.</p>
      ${aussen}
    </div></section>
${bloecke || restHtml || '    <section class="copy"><div class="wrap"><p class="sortiment-hinweis">Demnächst</p></div></section>'}
${restHtml && bloecke ? restHtml : ""}
  </main>`;
  return vorlage
    .replaceAll("{{TITEL}}", "Neue Produkte – AMK Engelhardt")
    .replaceAll("{{BESCHREIBUNG}}", "Vorschau der noch ausgeblendeten Produkte.")
    .replaceAll("{{MAIN}}", main)
    .replaceAll("{{SKRIPTE}}", "  <script type=\"application/json\" id=\"vorschau-meta\">{}</script>");
}

export function erzeuge(start, { pruefen = false, htmlWurzel = null } = {}) {
  const produkte = ladeProdukte(start);
  const vorlage = fs.readFileSync(path.join(start, "scripts/vorlagen/produkt.html"), "utf8");
  const abweichungen = [];
  const katalogText = `${JSON.stringify(katalogListe(produkte), null, 2)}\n`;
  const sucheText = `${JSON.stringify(baueIndex(produkte))}\n`;
  ziel(path.join(start, "data/katalog.json"), katalogText, pruefen, abweichungen);
  ziel(path.join(start, "data/suche.json"), sucheText, pruefen, abweichungen);
  ziel(path.join(start, "vorschau/neue-produkte/index.html"), vorschauHtml(produkte, vorlage), pruefen, abweichungen);
  const seitenWurzel = htmlWurzel || start;
  for (const produkt of produkte) {
    if (!seiteImBau(produkt)) continue;
    const datei = path.join(seitenWurzel, "produkt", produkt.slug, "index.html");
    ziel(datei, seitenHtml(produkt, vorlage, produkte), pruefen, abweichungen);
  }
  return abweichungen;
}

function main() {
  const pruefen = process.argv.includes("--check");
  const abweichungen = erzeuge(root, { pruefen });
  if (pruefen && abweichungen.length) {
    console.error(`Generator: ${abweichungen.length} Datei(en) weichen von site/content/produkte ab`);
    for (const datei of abweichungen.slice(0, 40)) console.error(`  ${datei}`);
    if (abweichungen.length > 40) console.error(`  … ${abweichungen.length - 40} weitere`);
    process.exit(1);
  }
  console.log(pruefen ? "Generator: Ausgabe stimmt mit site/content/produkte überein" : "Generator: Kaufliste, Produktseiten und data/katalog.json geschrieben");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
