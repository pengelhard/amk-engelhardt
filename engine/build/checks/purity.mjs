import fs from "node:fs";
import path from "node:path";

const VERBOTEN = [
  ["a", "mk"],
  ["engel", "hardt"],
  ["bau", "zaun"],
  ["kessel", "weg"],
  ["bau", "zaun-mieten"],
  ["wa", "\\.me"],
  ["info", "@"],
  ["\\+", "49\\d"],
].map((teile) => new RegExp(teile.join(""), "i"));

export function reinheit(wurzel) {
  const probleme = [];
  function lauf(ordner) {
    for (const eintrag of fs.readdirSync(ordner, { withFileTypes: true })) {
      const abs = path.join(ordner, eintrag.name);
      if (eintrag.isDirectory()) {
        lauf(abs);
        continue;
      }
      if (!/\.(js|mjs|css|json|md)$/.test(eintrag.name)) continue;
      const text = fs.readFileSync(abs, "utf8");
      for (const regel of VERBOTEN) {
        if (regel.test(text)) probleme.push(`${path.relative(wurzel, abs)} enthält ${regel}`);
      }
    }
  }
  lauf(wurzel);
  return probleme;
}

export function cssProbleme(dateien) {
  const probleme = [];
  for (const datei of dateien) {
    const text = fs.readFileSync(datei, "utf8");
    const relativ = datei;
    if (text.includes("!important")) probleme.push(`${relativ}: !important`);
    if (/#[0-9a-fA-F]{3,8}\b/.test(text)) probleme.push(`${relativ}: Farbwert`);
    if (/#[\w-]+/.test(text.replace(/#[0-9a-fA-F]{3,8}\b/g, ""))) {
      // ID-Selektoren. Hex ist oben schon gemeldet.
    }
    if (/(^|[^\w-])#[a-zA-Z_][\w-]*/.test(text)) probleme.push(`${relativ}: ID-Selektor`);
    if (/\b(?:rgb|hsl)a?\(/.test(text)) probleme.push(`${relativ}: Farbfunktion`);
  }
  return probleme;
}
