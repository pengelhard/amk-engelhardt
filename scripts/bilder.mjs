import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { root } from "./lib.mjs";
import { ladeProdukte, schreibeJson } from "./produkte-lib.mjs";

const NEU = "images/produkte/";

function exif(buffer) {
  const text = buffer.toString("latin1");
  if (text.includes("Exif") || text.includes("EXIF") || buffer.includes(Buffer.from("eXIf"))) return true;
  if (text.includes("GPSLatitude") || text.includes("GPSLongitude") || text.includes("GPSInfo")) return true;
  return false;
}

function webpGroesse(buffer) {
  if (buffer.toString("ascii", 0, 4) !== "RIFF" || buffer.toString("ascii", 8, 12) !== "WEBP") return null;
  const art = buffer.toString("ascii", 12, 16);
  if (art === "VP8X" && buffer.length >= 30) {
    const breite = 1 + buffer.readUIntLE(24, 3);
    const hoehe = 1 + buffer.readUIntLE(27, 3);
    return { breite, hoehe };
  }
  if (art === "VP8 " && buffer.length >= 30) {
    const start = buffer.indexOf(Buffer.from([0x9d, 0x01, 0x2a]));
    if (start >= 0 && buffer.length >= start + 7) {
      return {
        breite: buffer.readUInt16LE(start + 3) & 0x3fff,
        hoehe: buffer.readUInt16LE(start + 5) & 0x3fff,
      };
    }
  }
  if (art === "VP8L" && buffer.length >= 25) {
    const b0 = buffer[21];
    const b1 = buffer[22];
    const b2 = buffer[23];
    const b3 = buffer[24];
    return {
      breite: 1 + (((b1 & 0x3f) << 8) | b0),
      hoehe: 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6)),
    };
  }
  return null;
}

export function bildProbleme(produkte, start = root) {
  const issues = [];
  for (const produkt of produkte) {
    for (const bild of produkt.bilder || []) {
      if (!bild.pfad || bild.pfad.includes("://")) continue;
      const abs = path.join(start, bild.pfad);
      if (!fs.existsSync(abs)) continue;
      const ext = path.extname(bild.pfad).toLowerCase();
      if (ext === ".svg") continue;
      if (ext !== ".webp") issues.push(`${produkt.slug}: ${bild.pfad} ist kein WebP`);
      const buffer = fs.readFileSync(abs);
      if (exif(buffer)) issues.push(`${produkt.slug}: ${bild.pfad} enthält EXIF oder GPS`);
      if (bild.pfad.startsWith(NEU)) {
        const masse = webpGroesse(buffer);
        if (!masse) issues.push(`${produkt.slug}: ${bild.pfad} hat keine lesbare WebP-Größe`);
        else if (Math.abs(masse.breite / masse.hoehe - 4 / 3) > 0.02) {
          issues.push(`${produkt.slug}: ${bild.pfad} ist nicht 4:3 (${masse.breite}×${masse.hoehe})`);
        }
      }
    }
  }
  return issues;
}

async function sharpLaden() {
  try {
    const modul = await import("sharp");
    return modul.default;
  } catch {
    console.error("Bildwandlung braucht sharp. Im Action-Ordner: npm install --no-save sharp");
    process.exit(1);
  }
}

export async function wandle(datei, zielStamm, sharp) {
  const gross = `${zielStamm}.webp`;
  const klein = `${zielStamm}-640.webp`;
  await sharp(datei).rotate().resize(1200, 900, { fit: "cover", position: "centre" }).webp({ quality: 82 }).toFile(gross);
  await sharp(datei).rotate().resize(640, 480, { fit: "cover", position: "centre" }).webp({ quality: 82 }).toFile(klein);
  return { pfad: path.relative(root, gross).split(path.sep).join("/"), klein: path.relative(root, klein).split(path.sep).join("/") };
}

async function main() {
  const wandeln = process.argv.includes("--wandeln");
  const produkte = ladeProdukte(root);
  if (!wandeln) {
    const issues = bildProbleme(produkte, root);
    if (issues.length) {
      for (const issue of issues) console.error(issue);
      console.error(`Bilder: ${issues.length} Problem(e)`);
      process.exit(1);
    }
    console.log("Bilder: WebP ohne EXIF, neue Produktbilder in 4:3");
    return;
  }
  const sharp = await sharpLaden();
  const quelle = process.argv.find((arg) => arg.startsWith("--datei="));
  const slugArg = process.argv.find((arg) => arg.startsWith("--slug="));
  if (!quelle || !slugArg) {
    console.error("Aufruf: node scripts/bilder.mjs --wandeln --slug=bauzaun-10075 --datei=roh/foto.jpg");
    process.exit(1);
  }
  const slug = slugArg.slice("--slug=".length);
  const datei = quelle.slice("--datei=".length);
  const produkt = produkte.find((eintrag) => eintrag.slug === slug);
  if (!produkt) {
    console.error(`Slug fehlt: ${slug}`);
    process.exit(1);
  }
  const ziel = path.join(root, NEU, slug);
  fs.mkdirSync(path.dirname(`${ziel}.webp`), { recursive: true });
  const bild = await wandle(datei, ziel, sharp);
  const alt = (produkt.bilder && produkt.bilder[0] && produkt.bilder[0].alt) || produkt.name;
  produkt.bilder = [
    { pfad: bild.pfad, alt, breite: 1200, hoehe: 900, klein: bild.klein },
    ...(produkt.bilder || []).slice(1),
  ];
  produkt.bildzuschnitt = "klein";
  delete produkt._datei;
  schreibeJson(path.join(root, "site/content/produkte", `${slug}.json`), produkt);
  console.log(`Bild geschrieben: ${bild.pfad} und ${bild.klein}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
