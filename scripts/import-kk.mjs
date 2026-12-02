import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { root } from "./lib.mjs";
import { PRODUKT_DIR, UNTERKATEGORIE, produktAusImport, schreibeJson } from "./produkte-lib.mjs";
import { wandle } from "./bilder.mjs";

const QUELLE = "/cursor/stores/bot/amk-kk-katalog";
const RECHT_ALT = "Nutzungsrecht in Klärung";
const RECHT_NEU = "freigegeben (KK Service)";
const PREFIX = {
  "Bauzaun": "bauzaun",
  "Zaunzubehör": "zubehoer",
  "Absperrgitter": "absperrung",
  "Schleusen": "absperrung",
  "Bühnen": "absperrung",
  "Bodenleitschwellen": "schwelle",
  "Türen & Tore": "tor",
  "Sichtschutz & Planen": "sichtschutz",
  "Absperrschranken": "schranke",
  "Leitbaken": "schranke",
  "Schilder": "schilderstand",
};

function lesen(datei) {
  return JSON.parse(fs.readFileSync(datei, "utf8"));
}

function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

function datenListe(obj) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return [];
  return Object.entries(obj)
    .filter(([, wert]) => text(wert) && text(wert) !== "-" && text(wert) !== "–")
    .map(([schluessel, wert]) => ({ schluessel, wert: text(wert) }));
}

function kurzmass(daten) {
  const wollen = ["Länge", "Höhe", "Breite", "Gewicht"];
  return wollen
    .map((key) => daten.find((zeile) => zeile.schluessel === key))
    .filter(Boolean)
    .slice(0, 3)
    .map((zeile) => zeile.wert)
    .join(" · ");
}

function gesperrt(datei) {
  const basis = path.basename(datei).toLowerCase();
  return basis === "10077.0.jpg" || basis === "10050.jpg";
}

function abstand(a, b) {
  let wert = a ^ b;
  let n = 0;
  while (wert) {
    n += Number(wert & 1n);
    wert >>= 1n;
  }
  return n;
}

async function ahash(sharp, datei) {
  const buf = await sharp(datei).rotate().resize(8, 8, { fit: "fill" }).grayscale().raw().toBuffer();
  let summe = 0;
  for (const byte of buf) summe += byte;
  const mittel = summe / buf.length;
  let bits = 0n;
  buf.forEach((byte, index) => {
    if (byte >= mittel) bits |= 1n << BigInt(index);
  });
  return bits;
}

async function sharpLaden() {
  const kandidaten = [
    "/tmp/kk-sharp/node_modules/sharp/lib/index.js",
    "sharp",
  ];
  for (const ziel of kandidaten) {
    try {
      const modul = await import(ziel);
      return modul.default;
    } catch {
      /* nächster Kandidat */
    }
  }
  throw new Error("sharp fehlt. Unter /tmp/kk-sharp installieren.");
}

function slugNummer(nummer) {
  return String(nummer).trim().toLowerCase().replace(/\./g, "-").replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
}

function freierSlug(unter, nummer, belegt) {
  const prefix = PREFIX[unter] || "produkt";
  const basis = `${prefix}-${slugNummer(nummer)}`;
  if (!belegt.has(basis)) return basis;
  let n = 2;
  while (belegt.has(`${basis}-${n}`)) n += 1;
  return `${basis}-${n}`;
}

function rechteErsetzen(value) {
  if (typeof value === "string") return value.replaceAll(RECHT_ALT, RECHT_NEU);
  if (Array.isArray(value)) return value.map(rechteErsetzen);
  if (value && typeof value === "object") {
    for (const key of Object.keys(value)) value[key] = rechteErsetzen(value[key]);
  }
  return value;
}

function speichere(datei, produkt) {
  const textDatei = `${JSON.stringify(produkt, null, 2)}\n`;
  const alt = fs.existsSync(datei) ? fs.readFileSync(datei, "utf8") : "";
  if (alt !== textDatei) fs.writeFileSync(datei, textDatei);
}

function bekannteNummern(produkte, katalog) {
  const nummern = new Set();
  for (const produkt of produkte) {
    const nummer = text(produkt.artikelnummer);
    if (nummer) nummern.add(nummer);
  }
  for (const eintrag of katalog) nummern.add(text(eintrag.artikelnummer));
  return nummern;
}

export async function importiereKk(start = root, quelle = QUELLE) {
  const sharp = await sharpLaden();
  const katalog = lesen(path.join(quelle, "produkte.json"));
  const verzeichnis = path.join(start, PRODUKT_DIR);
  const dateien = fs.readdirSync(verzeichnis).filter((name) => name.endsWith(".json")).sort();
  const vorhandene = dateien.map((name) => ({
    datei: path.join(verzeichnis, name),
    produkt: lesen(path.join(verzeichnis, name)),
  }));
  for (const eintrag of vorhandene) {
    const roh = fs.readFileSync(eintrag.datei, "utf8").replaceAll("galerie.js?v=ae", "galerie.js?v=af");
    if (roh !== fs.readFileSync(eintrag.datei, "utf8")) fs.writeFileSync(eintrag.datei, roh);
    eintrag.produkt = lesen(eintrag.datei);
  }
  const nachNummer = new Map();
  for (const eintrag of vorhandene) {
    const nummer = text(eintrag.produkt.artikelnummer);
    if (nummer) nachNummer.set(nummer, eintrag);
  }
  const belegt = new Set(vorhandene.map((eintrag) => eintrag.produkt.slug));
  const nummern = bekannteNummern(vorhandene.map((eintrag) => eintrag.produkt), katalog);
  const bildCache = new Map();
  const hashCache = new Map();
  const bericht = {
    ergaenzt: [],
    neu: [],
    ausgeblendet: [],
    ohneFoto: [],
    uebersprungen: [],
    bilder: 0,
    dubletten: 0,
  };

  async function hashVon(abs) {
    if (!hashCache.has(abs)) hashCache.set(abs, await ahash(sharp, abs));
    return hashCache.get(abs);
  }

  async function bildAusQuelle(pfad, stamm, alt) {
    const abs = path.join(quelle, pfad);
    if (!fs.existsSync(abs) || gesperrt(pfad)) {
      if (pfad) bericht.uebersprungen.push(pfad);
      return null;
    }
    const hash = await hashVon(abs);
    if (!bildCache.has(abs)) {
      const ziel = path.join(start, "images/produkte", stamm);
      fs.mkdirSync(path.dirname(`${ziel}.webp`), { recursive: true });
      const gewandelt = await wandle(abs, ziel, sharp);
      bildCache.set(abs, { ...gewandelt, hash, breite: 1200, hoehe: 900 });
      bericht.bilder += 1;
    }
    const bild = bildCache.get(abs);
    return {
      pfad: bild.pfad,
      alt,
      breite: bild.breite,
      hoehe: bild.hoehe,
      klein: bild.klein,
      hash: bild.hash,
    };
  }

  async function hashesVorhanden(produkt) {
    const liste = [];
    for (const bild of produkt.bilder || []) {
      const abs = path.join(start, bild.pfad);
      if (!fs.existsSync(abs) || path.extname(bild.pfad).toLowerCase() === ".svg") continue;
      try {
        liste.push(await ahash(sharp, abs));
      } catch {
        /* Vergleich entfällt für dieses Bild */
      }
    }
    return liste;
  }

  function aehnlich(hash, liste) {
    return liste.some((bekannt) => abstand(hash, bekannt) <= 8);
  }

  let platzhalter = null;
  async function keinFoto(alt) {
    if (!platzhalter) {
      const stamm = path.join(start, "images/produkte/kein-foto");
      fs.mkdirSync(path.dirname(`${stamm}.webp`), { recursive: true });
      await sharp({ create: { width: 1200, height: 900, channels: 3, background: "#e6e4df" } }).webp({ quality: 82 }).toFile(`${stamm}.webp`);
      await sharp({ create: { width: 640, height: 480, channels: 3, background: "#e6e4df" } }).webp({ quality: 82 }).toFile(`${stamm}-640.webp`);
      platzhalter = {
        pfad: "images/produkte/kein-foto.webp",
        klein: "images/produkte/kein-foto-640.webp",
        breite: 1200,
        hoehe: 900,
      };
    }
    return { ...platzhalter, alt };
  }

  for (const [index, roh] of katalog.entries()) {
    const nummer = text(roh.artikelnummer);
    const nurFoto = text(roh.datenquelle).includes("nur Foto");
    const unklar = roh.kategorie === "unklar" || !text(roh.unterkategorie);
    const unter = unklar ? "Zaunzubehör" : text(roh.unterkategorie);
    if (!UNTERKATEGORIE[unter]) throw new Error(`Unterkategorie fehlt im Modell: ${unter} (${nummer})`);
    const altText = text(roh.name) || nummer;
    const treffer = nachNummer.get(nummer);
    const slug = treffer ? treffer.produkt.slug : freierSlug(unter, nummer, belegt);
    if (!treffer) belegt.add(slug);
    const hashes = treffer ? await hashesVorhanden(treffer.produkt) : [];
    const neueBilder = [];
    let lauf = 0;
    for (const bild of roh.bilder || []) {
      if (!bild || !bild.pfad || gesperrt(bild.pfad)) {
        if (bild && bild.pfad) bericht.uebersprungen.push(bild.pfad);
        continue;
      }
      const abs = path.join(quelle, bild.pfad);
      if (!fs.existsSync(abs)) {
        bericht.uebersprungen.push(bild.pfad);
        continue;
      }
      const hash = await hashVon(abs);
      if (aehnlich(hash, hashes)) {
        bericht.dubletten += 1;
        continue;
      }
      lauf += 1;
      const angenommen = neueBilder.length;
      const zielStamm = treffer
        ? `${slug}-kk-${lauf}`
        : (angenommen === 0 ? slug : `${slug}-${angenommen + 1}`);
      const gewandelt = await bildAusQuelle(bild.pfad, zielStamm, altText);
      if (!gewandelt) continue;
      hashes.push(gewandelt.hash);
      neueBilder.push(gewandelt);
    }

    if (treffer) {
      const produkt = rechteErsetzen(treffer.produkt);
      if (!produkt.technische_daten.length) {
        const daten = datenListe(roh.technische_daten);
        if (daten.length) produkt.technische_daten = daten;
      } else {
        const haben = new Set(produkt.technische_daten.map((zeile) => zeile.schluessel));
        for (const zeile of datenListe(roh.technische_daten)) {
          if (!haben.has(zeile.schluessel)) produkt.technische_daten.push(zeile);
        }
      }
      if (!text(produkt.beschreibung) && text(roh.beschreibung)) produkt.beschreibung = text(roh.beschreibung);
      if (!text(produkt.kurzbeschreibung) && text(roh.kurzbeschreibung)) produkt.kurzbeschreibung = text(roh.kurzbeschreibung);
      for (const bild of neueBilder) {
        const { hash, ...rest } = bild;
        produkt.bilder.push(rest);
      }
      if (!text(produkt.quelle) && text(roh.quelle_url)) produkt.quelle = text(roh.quelle_url);
      speichere(treffer.datei, produkt);
      bericht.ergaenzt.push({
        nummer,
        name: produkt.name,
        slug: produkt.slug,
        kategorie: produkt.kategorie,
        unterkategorie: produkt.unterkategorie,
        bilder: neueBilder.length,
        daten: produkt.technische_daten.length,
      });
      continue;
    }

    const bilder = neueBilder.map(({ hash, ...bild }) => bild);
    if (!bilder.length) {
      bilder.push(await keinFoto(altText || "Foto folgt"));
      bericht.ohneFoto.push(nummer);
    }
    const daten = datenListe(roh.technische_daten);
    const hinweis = [
      unklar ? "Kategorie unklar, Name unbestätigt" : "",
      nurFoto ? "Nur Foto" : "",
      !neueBilder.length ? "Foto folgt" : "",
    ].filter(Boolean).join(". ");
    const verweise = (liste) => (liste || []).map((item) => text(item)).filter((item) => item && nummern.has(item));
    const produkt = produktAusImport({
      artikelnummer: nummer,
      name: altText,
      slug,
      unterkategorie: unter,
      mieten: Boolean(roh.mieten),
      kaufen: roh.kaufen !== false,
      status: "ausgeblendet",
      kurzbeschreibung: text(roh.kurzbeschreibung),
      kurzmass: kurzmass(daten),
      beschreibung: text(roh.beschreibung),
      technische_daten: daten,
      bilder,
      zubehoer: verweise(roh.zubehoer),
      varianten: verweise(roh.varianten),
      sortierung: 2000 + index,
      quelle: text(roh.quelle_url),
      liste: !(unklar || nurFoto),
      seite: true,
      herkunft: "kk-katalog",
      hinweis,
    }, index);
    produkt.herkunft = "kk-katalog";
    if (hinweis) produkt.hinweis = hinweis;
    const datei = path.join(verzeichnis, `${slug}.json`);
    schreibeJson(datei, produkt);
    bericht.neu.push({
      nummer,
      name: produkt.name,
      slug,
      kategorie: produkt.kategorie,
      unterkategorie: produkt.unterkategorie,
      liste: produkt.liste,
      hinweis,
      bilder: bilder.length,
    });
  }

  const kkNummern = new Set(katalog.map((eintrag) => text(eintrag.artikelnummer)));
  for (const eintrag of vorhandene) {
    const produkt = rechteErsetzen(lesen(eintrag.datei));
    const nummer = text(produkt.artikelnummer);
    if (kkNummern.has(nummer)) {
      speichere(eintrag.datei, produkt);
      continue;
    }
    produkt.status = "ausgeblendet";
    speichere(eintrag.datei, produkt);
    bericht.ausgeblendet.push({
      nummer: nummer || "(ohne Nummer)",
      name: produkt.name,
      slug: produkt.slug,
      kategorie: produkt.kategorie,
      unterkategorie: produkt.unterkategorie,
    });
  }

  const texte = [
    path.join(start, "README.md"),
    path.join(start, "impressum/index.html"),
    ...fs.readdirSync(path.join(start, "docs")).filter((name) => name.endsWith(".md")).map((name) => path.join(start, "docs", name)),
  ];
  for (const datei of texte) {
    const alt = fs.readFileSync(datei, "utf8");
    const neu = alt.replaceAll(RECHT_ALT, RECHT_NEU);
    if (neu !== alt) fs.writeFileSync(datei, neu);
  }

  const zeilen = ["# KK-Import", ""];
  zeilen.push(`Ergänzt: ${bericht.ergaenzt.length}. Neu und ausgeblendet: ${bericht.neu.length}. Ohne KK-Nummer ausgeblendet: ${bericht.ausgeblendet.length}.`);
  zeilen.push(`Bilder gewandelt: ${bericht.bilder}. Dubletten ausgelassen: ${bericht.dubletten}. Ohne Foto: ${bericht.ohneFoto.join(", ") || "keine"}.`);
  zeilen.push("");
  zeilen.push("## Ohne KK-Nummer ausgeblendet");
  zeilen.push("");
  for (const eintrag of bericht.ausgeblendet) {
    zeilen.push(`- ${eintrag.nummer} ${eintrag.name} (\`${eintrag.slug}\`, ${eintrag.kategorie} / ${eintrag.unterkategorie})`);
  }
  zeilen.push("");
  zeilen.push("## Neu");
  zeilen.push("");
  for (const eintrag of bericht.neu) {
    zeilen.push(`- ${eintrag.nummer} ${eintrag.name} (\`${eintrag.slug}\`, ${eintrag.kategorie} / ${eintrag.unterkategorie}${eintrag.hinweis ? `, ${eintrag.hinweis}` : ""})`);
  }
  fs.writeFileSync(path.join(start, "docs/kk-import.md"), `${zeilen.join("\n")}\n`);
  return bericht;
}

async function main() {
  const bericht = await importiereKk();
  console.log(`KK-Import: ${bericht.ergaenzt.length} ergänzt, ${bericht.neu.length} neu, ${bericht.ausgeblendet.length} ohne KK-Nummer ausgeblendet, ${bericht.bilder} Bilder`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
