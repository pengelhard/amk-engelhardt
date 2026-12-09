const PAAR = /\/\*\s*pair:\s*(--[\w-]+)\s+(--[\w-]+)\s+(text|large|ui)\s*\*\//g;

function kanal(wert) {
  const c = wert / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function hexVon(wert) {
  const text = String(wert).trim();
  const kurz = text.match(/^#([0-9a-f]{3})$/i);
  if (kurz) return `#${kurz[1].split("").map((c) => c + c).join("")}`;
  const lang = text.match(/^#([0-9a-f]{6})$/i);
  return lang ? `#${lang[1]}` : "";
}

function helligkeit(hex) {
  const wert = hex.replace("#", "");
  const r = parseInt(wert.slice(0, 2), 16);
  const g = parseInt(wert.slice(2, 4), 16);
  const b = parseInt(wert.slice(4, 6), 16);
  return 0.2126 * kanal(r) + 0.7152 * kanal(g) + 0.0722 * kanal(b);
}

function kontrast(a, b) {
  const hell = [helligkeit(a), helligkeit(b)].sort((x, y) => y - x);
  return (hell[0] + 0.05) / (hell[1] + 0.05);
}

export function tokenWerte(css) {
  const werte = new Map();
  for (const treffer of css.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    werte.set(treffer[1], treffer[2].trim());
  }
  function loese(name, gesehen = new Set()) {
    const roh = werte.get(name);
    if (!roh) return "";
    const bezug = roh.match(/^var\((--[\w-]+)\)$/);
    if (!bezug) return hexVon(roh);
    if (gesehen.has(name)) return "";
    gesehen.add(name);
    return loese(bezug[1], gesehen);
  }
  return { werte, loese };
}

export function kontrastProbleme(css) {
  const { loese } = tokenWerte(css);
  const probleme = [];
  for (const paar of css.matchAll(PAAR)) {
    const vorder = loese(paar[1]);
    const hinter = loese(paar[2]);
    const art = paar[3];
    const grenze = art === "text" ? 4.5 : 3;
    if (!vorder || !hinter) {
      probleme.push(`Kontrast: ${paar[1]} / ${paar[2]} ist keine Farbe`);
      continue;
    }
    const wert = kontrast(vorder, hinter);
    if (wert < grenze) probleme.push(`Kontrast ${paar[1]} auf ${paar[2]} ist ${wert.toFixed(2)}, Grenze ${grenze}`);
  }
  return probleme;
}
