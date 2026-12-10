/** Suchindex und Vergleich. Kein Netz, keine Bibliothek. */

export function falte(value) {
  return String(value ?? "")
    .toLocaleLowerCase("de")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const GRUPPE = {
  "Anhänger": "anhaenger",
  "Verkehrsabsicherung & Schilder": "verkehr",
  "Bauzaun & Absperrgitter": "bauzaun",
};

const TEIL = {
  Gefahrzeichen: "gefahr",
  Vorschriftzeichen: "vorschrift",
  Richtzeichen: "richt",
  Verkehrseinrichtungen: "einrichtung",
  Zusatzzeichen: "zusatz",
  Absperrschranken: "schranken",
  Leitbaken: "baken",
  Schilder: "schilder",
};

function suchtext(produkt) {
  const nr = String(produkt.artikelnummer || "").trim();
  const teile = [
    produkt.name,
    nr,
    produkt.kategorie,
    produkt.unterkategorie,
    produkt.kurzbeschreibung,
    String(produkt.beschreibung || "").slice(0, 400),
  ];
  if (/^zz\b/i.test(nr)) teile.push("zusatzzeichen", nr.replace(/^zz\s*/i, ""));
  else if (/^z\b/i.test(nr)) teile.push("zeichen", nr.replace(/^z\s*/i, ""));
  const kompakt = falte(nr).replace(/ /g, "");
  if (kompakt) teile.push(kompakt);
  const basis = falte(teile.join(" "));
  const extra = [];
  if (basis.includes("bauzaun")) extra.push("gitter");
  if (basis.includes("gitter")) extra.push("bauzaun");
  if (basis.includes("leitbake")) extra.push("bake");
  return extra.length ? `${basis} ${extra.join(" ")}` : basis;
}

function ziel(produkt) {
  const gruppe = GRUPPE[produkt.kategorie] || "bauzaun";
  const teil = gruppe === "verkehr" ? TEIL[produkt.unterkategorie] || "" : "";
  const liste = teil ? `/${teil}` : "";
  return {
    miete: produkt.seite === false ? `mieten/${gruppe}${liste}/` : `produkt/${produkt.slug}/?modus=miete`,
    kauf: produkt.seite === false ? `kaufen/${gruppe}${liste}/` : `produkt/${produkt.slug}/`,
  };
}

export function baueIndex(produkte) {
  const liste = [];
  for (const produkt of produkte) {
    if (!produkt) continue;
    if (produkt.status === "ausgeblendet" || produkt.status === "verkauft") continue;
    if (produkt.status !== "verfuegbar" && produkt.status !== "demnaechst") continue;
    const bild = produkt.bilder && produkt.bilder[0] ? produkt.bilder[0].pfad : "";
    const links = ziel(produkt);
    liste.push({
      slug: produkt.slug,
      name: produkt.name,
      nr: String(produkt.artikelnummer || "").trim(),
      bild: bild || "",
      gruppe: String(produkt.unterkategorie || produkt.kategorie || "").trim(),
      mieten: produkt.mieten === true,
      kaufen: produkt.kaufen === true,
      miete: links.miete,
      kauf: links.kauf,
      text: suchtext(produkt),
    });
  }
  liste.sort((a, b) => a.name.localeCompare(b.name, "de") || a.slug.localeCompare(b.slug));
  return liste;
}

export function distanz(a, b, max) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let vorvor = null;
  let vor = [];
  for (let j = 0; j <= b.length; j += 1) vor[j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    const cur = [i];
    let klein = i;
    for (let j = 1; j <= b.length; j += 1) {
      const kost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
      let wert = Math.min(vor[j] + 1, cur[j - 1] + 1, vor[j - 1] + kost);
      if (vorvor && i > 1 && j > 1 && a.charCodeAt(i - 1) === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === b.charCodeAt(j - 1)) {
        wert = Math.min(wert, vorvor[j - 2] + 1);
      }
      cur[j] = wert;
      if (wert < klein) klein = wert;
    }
    if (klein > max) return max + 1;
    vorvor = vor;
    vor = cur;
  }
  return vor[b.length];
}

function grenze(token) {
  if (/^\d+$/.test(token)) return 0;
  if (token.length >= 8) return 2;
  if (token.length >= 5) return 1;
  return 0;
}

function namePunkte(token, nameWorte) {
  if (nameWorte.includes(token)) return 36;
  if (token.length >= 3) {
    for (const wort of nameWorte) {
      if (wort.startsWith(token)) return 28;
      if (wort.endsWith(token) && wort !== token) return 44;
    }
  }
  return 0;
}

function tokenPunkte(token, worte) {
  for (const wort of worte) {
    if (wort === token) return 12;
  }
  if (token.length >= 3) {
    for (const wort of worte) {
      if (wort.startsWith(token)) return 8;
      if (token.length >= 4 && wort.endsWith(token) && wort.length > token.length) return 8;
    }
  }
  const max = grenze(token);
  if (!max) return 0;
  for (const wort of worte) {
    if (Math.abs(wort.length - token.length) > max) continue;
    if (distanz(token, wort, max) <= max) return 4;
  }
  return 0;
}

export function suchen(index, roh, modus) {
  const q = falte(roh);
  if (!q) return [];
  const tokens = q.split(" ");
  const treffer = [];
  for (const eintrag of index) {
    if (modus === "miete" && !eintrag.mieten) continue;
    if (modus === "kauf" && !eintrag.kaufen) continue;
    const worte = eintrag.text.split(" ");
    const nameWorte = falte(eintrag.name).split(" ");
    let score = 0;
    let passt = true;
    for (const token of tokens) {
      const punkte = tokenPunkte(token, worte);
      if (!punkte) {
        passt = false;
        break;
      }
      score += punkte;
      score += namePunkte(token, nameWorte);
      if (nameWorte[0] === token || (token.length >= 3 && nameWorte[0].endsWith(token) && nameWorte[0] !== token)) score += 30;
      const kompaktNr = falte(eintrag.nr).replace(/ /g, "");
      if (falte(eintrag.nr).split(" ").includes(token) || (kompaktNr && kompaktNr === token)) score += 14;
    }
    if (passt) {
      const nrWorte = falte(eintrag.nr).split(" ").filter((wort) => wort !== "z" && wort !== "zz");
      const zahlen = tokens.filter((token) => /^\d+$/.test(token));
      if (nrWorte.length && nrWorte.every((wort) => tokens.includes(wort)) && zahlen.every((zahl) => nrWorte.includes(zahl))) {
        score += 40;
      }
      const name = falte(eintrag.name);
      if (name === q) score += 240;
      else if (name.startsWith(`${q} `)) score += 80;
      if (eintrag.mieten && eintrag.kaufen && (name === q || name.startsWith(`${q} `))) score += 120;
      const variante = /\b(ausgleich\w*|mittelrohr|engmaschig|handlauf|exklusiv|komplett set|round|press)\b/;
      if (variante.test(name) && !variante.test(q)) score -= 30;
      if (/\b1,2\b/.test(String(eintrag.name)) && !q.includes("1 2")) score -= 30;
      treffer.push({ eintrag, score });
    }
  }
  treffer.sort((a, b) => b.score - a.score
    || Number(b.eintrag.mieten && b.eintrag.kaufen) - Number(a.eintrag.mieten && a.eintrag.kaufen)
    || a.eintrag.name.localeCompare(b.eintrag.name, "de"));
  return treffer.map((treffer) => treffer.eintrag);
}

export function aktionen(eintrag) {
  return {
    miete: eintrag && eintrag.mieten ? eintrag.miete : "",
    kauf: eintrag && eintrag.kaufen ? eintrag.kauf : "",
  };
}
