/**
 * Gemeinsamer Entwurf für /admin/ und den Admin-Modus auf der Website.
 * Ein localStorage-Stand, ein Commit. Kein DOM.
 */

export const ENTWURF_KEY = "amk-admin-entwurf";
export const STUFE_KEY = "amk-admin-stufe2";
export const BILDER_KEY = `${STUFE_KEY}-bilder`;
export const LIVE_KEY = "amk-admin-optimistisch";
export const MODUS_KEY = "schaltzentrale";
export const SCHNELL = ["status", "mieten", "kaufen", "kategorie", "unterkategorie"];
export const VOLL = [
  "name", "artikelnummer", "kurzbeschreibung", "kurzmass", "beschreibung",
  "kategorie", "unterkategorie", "status", "mieten", "kaufen", "einzelstueck",
  "preis", "preisAnzeigen", "technische_daten", "zubehoer", "bilder",
  "zgg", "nutzlast", "ladeflaeche", "baujahr", "tuevBis", "zustand",
  "sortierung", "papierkorb", "abschnitt",
];

export const BEARBEITEN = {
  karten: [".pkarte", "article.tile"],
  panels: [".kat-kachel", ".katalog-abschnitt", ".produkt-panel-kopf"],
  detail: "body.ist-produkt h1",
};

function istObjekt(wert) {
  return Boolean(wert) && typeof wert === "object" && !Array.isArray(wert);
}

export function modusAktiv(search, flag) {
  if (/(?:^|[?&])admin=1(?:&|$)/.test(String(search || ""))) return true;
  return flag === "1";
}

export function overlayNachMe(status, daten) {
  const user = daten && daten.user;
  const zeigen = status === 200 && Boolean(daten && daten.authenticated === true && user && typeof user.name === "string" && user.name);
  return { zeigen, redirect: null, name: zeigen ? user.name : "" };
}

export function leereStufe(roh) {
  const stufe = istObjekt(roh) ? roh : {};
  return {
    felder: istObjekt(stufe.felder) ? stufe.felder : {},
    neu: istObjekt(stufe.neu) ? stufe.neu : {},
    bilder: istObjekt(stufe.bilder) ? stufe.bilder : {},
    taxonomie: stufe.taxonomie || null,
    aktuelles: Array.isArray(stufe.aktuelles) ? stufe.aktuelles : null,
    texte: istObjekt(stufe.texte) ? stufe.texte : null,
  };
}

function bildMap(roh) {
  if (!istObjekt(roh)) return {};
  const aus = {};
  for (const key of Object.keys(roh)) {
    if (typeof roh[key] === "string" && roh[key]) aus[key] = roh[key];
  }
  return aus;
}

function leseBildJson(speicher) {
  if (!speicher || typeof speicher.getItem !== "function") return {};
  try {
    return bildMap(JSON.parse(speicher.getItem(BILDER_KEY) || "null"));
  } catch {
    return {};
  }
}

export function fuehreBilderZusammen(lokal, sitzung) {
  return { ...bildMap(sitzung), ...bildMap(lokal) };
}

export function schreibeBildspeicher(lokal, sitzung, bilder) {
  const map = bildMap(bilder);
  if (!Object.keys(map).length) {
    try { lokal.removeItem(BILDER_KEY); } catch { /* Der Stand bleibt, wenn der Speicher gesperrt ist. */ }
    try { if (sitzung) sitzung.removeItem(BILDER_KEY); } catch { /* Altbestand. */ }
    return true;
  }
  try {
    lokal.setItem(BILDER_KEY, JSON.stringify(map));
  } catch {
    return false;
  }
  try { if (sitzung) sitzung.removeItem(BILDER_KEY); } catch { /* Der lokale Stand gilt. */ }
  return true;
}

export function liesBildspeicher(lokal, sitzung) {
  const ausLokal = leseBildJson(lokal);
  const ausSitzung = leseBildJson(sitzung);
  const bilder = fuehreBilderZusammen(ausLokal, ausSitzung);
  const sitzungHat = Object.keys(ausSitzung).length > 0;
  const lokalGleich = Object.keys(ausLokal).length === Object.keys(bilder).length
    && Object.keys(bilder).every((key) => ausLokal[key] === bilder[key]);
  if (sitzungHat || !lokalGleich) schreibeBildspeicher(lokal, sitzung, bilder);
  return bilder;
}

function bildListe(roh) {
  return (Array.isArray(roh) ? roh : []).filter((bild) => bild && typeof bild.pfad === "string" && bild.pfad);
}

function einzig(liste) {
  const gesehen = new Set();
  const aus = [];
  for (const bild of liste) {
    if (gesehen.has(bild.pfad)) continue;
    gesehen.add(bild.pfad);
    aus.push(bild);
  }
  return aus;
}

export function vereinigeBilder(entwurf, veroeffentlicht, hatDaten) {
  const pub = einzig(bildListe(veroeffentlicht));
  if (!Array.isArray(entwurf)) return pub;
  const ent = einzig(bildListe(entwurf));
  const pubPfade = new Set(pub.map((bild) => bild.pfad));
  const pruefe = typeof hatDaten === "function" ? hatDaten : () => false;
  const tragend = ent.filter((bild) => pubPfade.has(bild.pfad) || pruefe(bild));
  if (tragend.length || !ent.length) return tragend;
  return pub.length ? pub : ent;
}

export function imEntwurf(entwurf, stufeRoh, slug) {
  const stufe = leereStufe(stufeRoh);
  const patch = entwurf && entwurf[slug];
  if (istObjekt(patch) && Object.keys(patch).length) return true;
  if (stufe.neu[slug]) return true;
  const extra = stufe.felder[slug];
  if (!istObjekt(extra)) return false;
  return Object.keys(extra).some((key) => key !== "loesen");
}

export function zaehleAenderungen(entwurf, stufeRoh) {
  const stufe = leereStufe(stufeRoh);
  const map = istObjekt(entwurf) ? entwurf : {};
  const slugs = new Set();
  let n = 0;
  for (const slug of Object.keys(map)) {
    if (!istObjekt(map[slug]) || !Object.keys(map[slug]).length) continue;
    n += Object.keys(map[slug]).length;
    slugs.add(slug);
  }
  for (const slug of Object.keys(stufe.neu)) {
    n += 1;
    slugs.add(slug);
  }
  for (const slug of Object.keys(stufe.felder)) {
    if (!imEntwurf({}, stufe, slug)) continue;
    n += 1;
    slugs.add(slug);
  }
  const aktionen = stufe.taxonomie && Array.isArray(stufe.taxonomie.aktionen) ? stufe.taxonomie.aktionen.length : 0;
  if (aktionen) n += aktionen;
  if (stufe.aktuelles) n += 1;
  if (stufe.texte && Object.keys(stufe.texte).length) n += 1;
  const bilder = Object.keys(stufe.bilder).length ? 1 : 0;
  n += bilder;
  return { aenderungen: n, betroffen: slugs.size };
}

export function setzeSchnell(entwurf, basis, slug, key, wert) {
  const patch = { ...((entwurf && entwurf[slug]) || {}) };
  if (basis && basis[key] === wert) delete patch[key];
  else patch[key] = wert;
  const next = { ...(entwurf || {}) };
  if (Object.keys(patch).length) next[slug] = patch;
  else delete next[slug];
  return next;
}

export function sammelAktion(entwurf, stufeRoh, slugs, aktion, kontext = {}) {
  const stufe = leereStufe(stufeRoh);
  const neu = { ...stufe.neu };
  const felder = { ...stufe.felder };
  let next = { ...(istObjekt(entwurf) ? entwurf : {}) };
  const hinweise = [];
  const basisVon = typeof kontext.basis === "function" ? kontext.basis : () => ({});
  const verweiseVon = typeof kontext.verweise === "function" ? kontext.verweise : () => [];
  for (const slug of Array.isArray(slugs) ? slugs : []) {
    if (typeof slug !== "string" || !slug) continue;
    const server = basisVon(slug) || {};
    if (neu[slug]) {
      const ziel = { ...(neu[slug].felder || {}) };
      if (aktion?.typ === "sichtbar") {
        if (ziel.mieten !== true && ziel.kaufen !== true) ziel.kaufen = true;
        ziel.status = "verfuegbar";
      } else if (aktion?.typ === "ausblenden") ziel.status = "ausgeblendet";
      else if (aktion?.typ === "kategorie") {
        ziel.kategorie = aktion.kategorie;
        ziel.unterkategorie = aktion.unterkategorie;
      } else if (aktion?.typ === "papier") {
        const fund = verweiseVon(slug) || [];
        if (fund.length && !(aktion.loesen && aktion.loesen[slug])) {
          hinweise.push({ slug, fund });
          continue;
        }
        ziel.papierkorb = true;
        ziel.loesen = fund.length > 0;
        ziel.status = "ausgeblendet";
      } else continue;
      neu[slug] = { ...neu[slug], felder: ziel };
      continue;
    }
    if (aktion?.typ === "sichtbar") {
      const ist = { ...server, ...(next[slug] || {}), ...(felder[slug] || {}) };
      if (ist.mieten !== true && ist.kaufen !== true) next = setzeSchnell(next, server, slug, "kaufen", true);
      next = setzeSchnell(next, server, slug, "status", "verfuegbar");
    } else if (aktion?.typ === "ausblenden") {
      next = setzeSchnell(next, server, slug, "status", "ausgeblendet");
    } else if (aktion?.typ === "kategorie") {
      next = setzeSchnell(next, server, slug, "kategorie", aktion.kategorie);
      next = setzeSchnell(next, server, slug, "unterkategorie", aktion.unterkategorie);
    } else if (aktion?.typ === "papier") {
      const fund = verweiseVon(slug) || [];
      if (fund.length && !(aktion.loesen && aktion.loesen[slug])) {
        hinweise.push({ slug, fund });
        continue;
      }
      felder[slug] = { ...(felder[slug] || {}), papierkorb: true, loesen: fund.length > 0 };
      next = setzeSchnell(next, server, slug, "status", "ausgeblendet");
    }
  }
  return { entwurf: next, stufe: { ...stufe, felder, neu }, hinweise };
}

export function sortierungNachReihe(werte, reihe) {
  const map = istObjekt(werte) ? werte : {};
  const liste = Array.isArray(reihe) ? reihe : [];
  const zahlen = liste.map((slug) => map[slug]).filter((zahl) => Number.isFinite(zahl)).sort((a, b) => a - b);
  let letzte = -1;
  const ziele = zahlen.map((zahl) => {
    const ziel = zahl <= letzte ? letzte + 1 : zahl;
    letzte = ziel;
    return ziel > 100000 ? 100000 : ziel;
  });
  const aus = {};
  liste.forEach((slug, index) => {
    const ziel = Number.isFinite(ziele[index]) ? ziele[index] : (index + 1) * 10;
    if (map[slug] !== ziel) aus[slug] = ziel;
  });
  return aus;
}

export function aktuellBildId(slug, index) {
  if (typeof slug === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return `aktuell-${slug}`;
  const n = Number.isInteger(index) && index >= 0 ? index : 0;
  return `aktuell-eintrag-${n}`;
}

function saubereFelder(roh) {
  const aus = {};
  for (const key of Object.keys(roh || {})) {
    if (key === "loesen") continue;
    if (VOLL.includes(key)) aus[key] = roh[key];
  }
  return aus;
}

export function entwurfBody(entwurf, stufeRoh, message) {
  const stufe = leereStufe(stufeRoh);
  const map = istObjekt(entwurf) ? entwurf : {};
  const changes = [];
  const produkte = [];
  const bilder = [];
  for (const slug of Object.keys(map)) {
    if (stufe.neu[slug] || stufe.felder[slug]) continue;
    const patch = {};
    for (const key of SCHNELL) {
      if (Object.prototype.hasOwnProperty.call(map[slug] || {}, key)) patch[key] = map[slug][key];
    }
    if (Object.keys(patch).length) changes.push({ slug, patch });
  }
  function uebernehme(slug, neuFlag, felder, loesen) {
    const gemischt = saubereFelder({ ...(felder || {}), ...(map[slug] || {}) });
    if (!Object.keys(gemischt).length) return;
    produkte.push({ slug, neu: neuFlag === true, felder: gemischt, loesen: loesen === true });
  }
  for (const slug of Object.keys(stufe.neu)) {
    const hulle = stufe.neu[slug] || {};
    uebernehme(slug, true, hulle.felder, hulle.loesen === true || (hulle.felder && hulle.felder.loesen === true));
  }
  for (const slug of Object.keys(stufe.felder)) {
    uebernehme(slug, false, stufe.felder[slug], stufe.felder[slug] && stufe.felder[slug].loesen === true);
  }
  for (const pfad of Object.keys(stufe.bilder)) {
    const treffer = /^images\/(produkte|aktuelles)\/([a-z0-9]+(?:-[a-z0-9]+)*)(-640)?\.webp$/.exec(pfad);
    if (!treffer) continue;
    const eintrag = { slug: treffer[2], rolle: treffer[3] ? "klein" : "gross", base64: stufe.bilder[pfad] };
    if (treffer[1] === "aktuelles") eintrag.ort = "aktuelles";
    bilder.push(eintrag);
  }
  const body = { message: String(message || "Schaltzentrale") };
  if (changes.length) body.changes = changes;
  if (produkte.length) body.produkte = produkte;
  if (bilder.length) body.bilder = bilder;
  if (stufe.taxonomie && Array.isArray(stufe.taxonomie.aktionen) && stufe.taxonomie.aktionen.length) body.taxonomie = stufe.taxonomie;
  if (stufe.aktuelles) body.aktuelles = stufe.aktuelles;
  if (stufe.texte && Object.keys(stufe.texte).length) body.texte = stufe.texte;
  return body;
}
