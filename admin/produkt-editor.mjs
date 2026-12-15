/**
 * Dieselbe Produktmaske für /admin/ und den Website-Admin (?admin=1).
 * Der Zuschnitt läuft über admin/bildeditor.mjs.
 */

import { vereinigeBilder } from "./entwurf-kern.mjs";
import { oeffneBildeditor } from "./bildeditor.mjs";

const STATUS = [
  ["verfuegbar", "Sichtbar"],
  ["ausgeblendet", "Ausgeblendet"],
  ["verkauft", "Verkauft"],
  ["demnaechst", "Demnächst"],
];

const SLUG_PREFIX = {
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
  "Verkehrsschilder": "schild",
  "Gefahrzeichen": "schild",
  "Vorschriftzeichen": "schild",
  "Richtzeichen": "schild",
  "Verkehrseinrichtungen": "schild",
  "Zusatzzeichen": "schild",
  "Hochlader": "hochlader",
  "Planenanhänger": "planenanhaenger",
  "Kofferanhänger": "kofferanhaenger",
  "Fahrzeugtransporter": "fahrzeugtransporter",
  "Kühlanhänger": "kuehlanhaenger",
};

const NUMMER_START = {
  "Bauzaun": 21001,
  "Zaunzubehör": 21701,
  "Absperrgitter": 21101,
  "Schleusen": 21401,
  "Bühnen": 21301,
  "Bodenleitschwellen": 21201,
  "Türen & Tore": 21601,
  "Sichtschutz & Planen": 21501,
  "Absperrschranken": 31001,
  "Leitbaken": 31101,
  "Schilder": 31201,
  "Verkehrsschilder": 31301,
  "Gefahrzeichen": 32001,
  "Vorschriftzeichen": 32101,
  "Richtzeichen": 32201,
  "Verkehrseinrichtungen": 32301,
  "Zusatzzeichen": 32401,
  "Hochlader": 41001,
  "Planenanhänger": 41101,
  "Kofferanhänger": 41201,
  "Fahrzeugtransporter": 41301,
  "Kühlanhänger": 41401,
};

export function produktFormularHtml() {
  return `
      <div class="editor-kopf">
        <h2 id="editor-titel">Produkt</h2>
        <button type="button" class="btn" id="editor-zu">Schließen</button>
      </div>
      <div class="editor-scroll">
      <div class="editor-layout">
        <div class="editor-felder">
          <fieldset>
          <legend>Grunddaten</legend>
          <label>Name <input id="ed-name" required maxlength="160"></label>
          <div class="nummer-zeile">
            <label>Artikelnummer <input id="ed-nummer" maxlength="40" aria-describedby="nummer-hinweis"></label>
            <button type="button" class="btn" id="nummer-vorschlag">Nummer vorschlagen</button>
          </div>
          <p class="lead" id="nummer-hinweis"></p>
          <label>Kurztext <textarea id="ed-kurz" rows="2" maxlength="400"></textarea></label>
          <label>Maßzeile auf der Karte <input id="ed-mass" maxlength="120"></label>
          <label>Beschreibung <textarea id="ed-text" rows="5" maxlength="8000"></textarea></label>
          </fieldset>
          <fieldset>
          <legend>Einordnung und Status</legend>
          <label>Hauptkategorie <select id="ed-kat"></select></label>
          <label>Unterkategorie <select id="ed-unter"></select></label>
          <label>Status <select id="ed-status"></select></label>
          <div class="schalter welt-gruppe" role="group" aria-labelledby="ed-welt-label">
            <span id="ed-welt-label">Verfügbar für</span>
            <button type="button" class="schalt" id="ed-mieten" aria-pressed="false">Mieten</button>
            <button type="button" class="schalt ist-kauf" id="ed-kaufen" aria-pressed="false">Kaufen</button>
          </div>
          </fieldset>
          <fieldset>
          <legend>Technik</legend>
          <label>Technische Daten, eine Zeile „Name: Wert“ <textarea id="ed-technik" rows="4"></textarea></label>
          <label>Zubehör suchen <input id="ed-zubehoer-suche" type="search" placeholder="Name oder Nummer" autocomplete="off"></label>
          <div id="ed-zubehoer" class="zubehoer" aria-label="Zubehör-Auswahl"></div>
          <div id="ed-anhaenger" hidden>
            <label>zGG <input id="ed-zgg" maxlength="40"></label>
            <label>Nutzlast <input id="ed-nutzlast" maxlength="40"></label>
            <label>Ladefläche <input id="ed-ladeflaeche" maxlength="80"></label>
            <label>Baujahr <input id="ed-baujahr" maxlength="12"></label>
            <label>TÜV bis <input id="ed-tuev" type="date"></label>
            <label>Zustand
              <select id="ed-zustand">
                <option value="">—</option>
                <option value="neu">neu</option>
                <option value="gebraucht">gebraucht</option>
              </select>
            </label>
            <label class="check"><input id="ed-einzel" type="checkbox"> Einzelstück</label>
          </div>
          </fieldset>
          <fieldset>
          <legend>Fotos</legend>
          <p>Fotos <span class="pflicht" id="foto-pflicht" hidden>mindestens eines</span></p>
          <div id="foto-liste" class="foto-liste" aria-label="Mehrfachbild-Galerie"></div>
          <button type="button" class="btn" id="foto-hinzu">+ Foto hinzufügen</button>
          <input id="foto" class="datei-input" type="file" accept="image/jpeg,image/png,image/webp">
          <p class="lead" id="foto-stand"></p>
          </fieldset>
          <details class="erweitert" id="slug-details">
            <summary>Erweitert: Seitenadresse</summary>
            <label>Seitenadresse <input id="ed-slug" maxlength="80" pattern="[a-z0-9]+(-[a-z0-9]+)*" autocomplete="off" aria-describedby="slug-fehler slug-hinweis"></label>
            <p class="fehler" id="slug-fehler" hidden></p>
            <p class="lead" id="slug-hinweis">Die Seitenadresse entsteht aus Name, Kategorie und Artikelnummer.</p>
          </details>
        </div>
        <div>
          <p class="lead">So wirkt die Karte</p>
          <div id="live-karte" class="live-karte"></div>
        </div>
      </div>
      <p class="fehler" id="editor-fehler" role="alert" hidden></p>
      </div>
      <div class="editor-fuss">
        <button type="submit" class="btn btn-prim">In den Entwurf</button>
        <button type="button" class="btn" id="editor-abbrechen">Abbrechen</button>
      </div>`;
}

export function montiereProduktEditor(dialog) {
  if (!dialog) return;
  dialog.classList.add("editor");
  if (dialog.closedBy !== undefined) dialog.closedBy = "closerequest";
  dialog.innerHTML = `<form id="editor-form">${produktFormularHtml()}</form>`;
}

function knoten(doc, name, klasse, text) {
  const node = doc.createElement(name);
  if (klasse) node.className = klasse;
  if (text) node.textContent = text;
  return node;
}

function falten(text) {
  return String(text || "")
    .toLocaleLowerCase("de")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss");
}

function slugToken(text) {
  return String(text || "").toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function nummerToken(nummer) {
  return slugToken(String(nummer || "").replace(/\./g, "-").replace(/\s+/g, ""));
}

function ganzzahl(text) {
  const treffer = String(text || "").trim().match(/^(\d+)(?:\.\d+)?$/);
  return treffer ? Number(treffer[1]) : 0;
}

export function ladeBildElement(src) {
  return new Promise((resolve, reject) => {
    const bild = new Image();
    bild.onload = () => resolve(bild);
    bild.onerror = () => reject(new Error("lesen"));
    bild.src = src;
  });
}

function blobZuBase64(blob) {
  return blob.arrayBuffer().then((puffer) => {
    const bytes = new Uint8Array(puffer);
    let bin = "";
    const schritt = 4096;
    for (let i = 0; i < bytes.length; i += schritt) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(i + schritt, bytes.length)));
    }
    return btoa(bin);
  });
}

function canvasBlob(canvas, typ, qualitaet) {
  return new Promise((resolve) => { canvas.toBlob(resolve, typ, qualitaet); });
}

export function passeInVierDrei(bild, breite = 1200, hoehe = 900) {
  const canvas = document.createElement("canvas");
  canvas.width = breite;
  canvas.height = hoehe;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f4f1ea";
  ctx.fillRect(0, 0, breite, hoehe);
  const skala = Math.min(breite / bild.width, hoehe / bild.height);
  const dw = bild.width * skala;
  const dh = bild.height * skala;
  ctx.drawImage(bild, (breite - dw) / 2, (hoehe - dh) / 2, dw, dh);
  return canvas;
}

export async function alsWebp(quellCanvas, breite, hoehe) {
  const canvas = document.createElement("canvas");
  canvas.width = breite;
  canvas.height = hoehe;
  canvas.getContext("2d").drawImage(quellCanvas, 0, 0, breite, hoehe);
  let qualitaet = 0.86;
  let blob = await canvasBlob(canvas, "image/webp", qualitaet);
  if (!blob || blob.type !== "image/webp") return { fehler: "Dieser Browser schreibt kein WebP." };
  while (blob.size > 500 * 1024 && qualitaet > 0.5) {
    qualitaet -= 0.08;
    blob = await canvasBlob(canvas, "image/webp", qualitaet);
  }
  if (blob.size > 500 * 1024) return { fehler: "Das Bild bleibt über 500 KiB." };
  return { base64: await blobZuBase64(blob), blob };
}

function blobUrlAusBase64(text) {
  try {
    const roh = String(text || "");
    const payload = (roh.includes(",") ? roh.slice(roh.indexOf(",") + 1) : roh).replace(/\s/g, "");
    const bin = atob(payload);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    if (bytes.length < 12) return "";
    const kopf = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
    if (kopf !== "RIFF") return "";
    return URL.createObjectURL(new Blob([bytes], { type: "image/webp" }));
  } catch {
    return "";
  }
}

function gibBlobFrei(url) {
  if (url && String(url).startsWith("blob:")) URL.revokeObjectURL(url);
}

export function erstelleProduktSteuerung(hooks) {
  const doc = hooks.dokument || document;
  const $ = (id) => doc.getElementById(id);
  let gebunden = false;
  let editorSlug = "";
  let editorNeu = false;
  let editorSnapshot = "";
  let editorZuErlaubt = false;
  let editorBasis = null;
  let zubehoerWahl = [];
  let cropUrl = "";
  let editorBilder = [];
  let bilderAngefasst = false;

  function bilder() {
    return hooks.bilder ? hooks.bilder() : {};
  }

  function produkte() {
    return hooks.produkte ? hooks.produkte() : [];
  }

  function gruppen() {
    return hooks.gruppen ? hooks.gruppen() : [];
  }

  function slugBelegt(slug) {
    if (!slug || slug === editorSlug) return false;
    if (hooks.belegt && hooks.belegt(slug)) return true;
    const neu = hooks.neu ? hooks.neu() : {};
    return Boolean(neu && neu[slug]);
  }

  function slugVorschlag(name, nummer, unter, kategorie) {
    const prefix = SLUG_PREFIX[unter] || slugToken(kategorie).split("-").filter(Boolean)[0] || "produkt";
    const namen = slugToken(name).split("-").filter(Boolean).filter((teil) => teil !== prefix).slice(0, 2);
    const nr = nummerToken(nummer);
    const teile = [prefix].concat(namen);
    if (nr) teile.push(nr);
    const basis = teile.join("-").replace(/-+/g, "-").replace(/^-|-$/g, "") || "produkt";
    let kandidat = basis;
    let i = 2;
    while (slugBelegt(kandidat) && i < 40) {
      kandidat = `${basis}-${i}`;
      i += 1;
    }
    return kandidat;
  }

  function nummernBelegt() {
    const set = new Set();
    produkte().forEach((produkt) => {
      const nr = String(produkt.artikelnummer || "").trim();
      if (nr) set.add(nr);
    });
    const neu = hooks.neu ? hooks.neu() : {};
    Object.keys(neu || {}).forEach((slug) => {
      const nr = String((neu[slug].felder || {}).artikelnummer || "").trim();
      if (nr) set.add(nr);
    });
    const felder = hooks.alleFelder ? hooks.alleFelder() : {};
    Object.keys(felder || {}).forEach((slug) => {
      const extra = felder[slug];
      if (extra && extra.artikelnummer) set.add(String(extra.artikelnummer).trim());
    });
    return set;
  }

  function nummerVorschlag(kategorie, unter) {
    const belegt = nummernBelegt();
    const start = NUMMER_START[unter] || NUMMER_START[kategorie] || 20001;
    const eigene = produkte().filter((produkt) => (
      unter ? produkt.unterkategorie === unter : produkt.kategorie === kategorie
    )).map((produkt) => ganzzahl(produkt.artikelnummer)).filter((n) => n >= start && (n < 10002 || n > 10077));
    let kandidat = eigene.length ? Math.max.apply(null, eigene) + 1 : start;
    if (kandidat < start) kandidat = start;
    let schutz = 0;
    while ((belegt.has(String(kandidat)) || (kandidat >= 10002 && kandidat <= 10077)) && schutz < 5000) {
      kandidat += 1;
      schutz += 1;
    }
    return String(kandidat);
  }

  function aktualisiereSlug(erzwingen) {
    if (!editorNeu) return;
    const slugFeld = $("ed-slug");
    if (!erzwingen && slugFeld.dataset.fest) return;
    slugFeld.value = slugVorschlag($("ed-name").value, $("ed-nummer").value, $("ed-unter").value, $("ed-kat").value);
  }

  function schlageNummerVor(erzwingen) {
    if (!editorNeu) return;
    const feld = $("ed-nummer");
    const hinweis = $("nummer-hinweis");
    const aktuell = feld.value.trim();
    const behalten = !erzwingen && aktuell && aktuell !== (feld.dataset.vorschlag || "");
    if (!behalten) {
      const vorschlag = nummerVorschlag($("ed-kat").value, $("ed-unter").value);
      feld.value = vorschlag;
      feld.dataset.vorschlag = vorschlag;
      hinweis.textContent = `Vorschlag ${vorschlag}, noch frei in dieser Kategorie. Lieferantennummern 10002–10077 bleiben unangetastet.`;
    }
    aktualisiereSlug(false);
  }

  function unterOptionen(label, aktuell) {
    const gruppe = gruppen().find((eintrag) => eintrag.label === label);
    const liste = [];
    ((gruppe && gruppe.kategorien) || []).forEach((kategorie) => {
      (kategorie.unter || []).forEach((name) => {
        if (!liste.includes(name)) liste.push(name);
      });
    });
    if (aktuell && !liste.includes(aktuell)) liste.unshift(aktuell);
    return liste;
  }

  function zeichneLive() {
    const box = $("live-karte");
    const name = $("ed-name").value.trim() || "Neues Produkt";
    const mass = $("ed-mass").value.trim();
    const kurz = $("ed-kurz").value.trim();
    const karte = knoten(doc, "article", "pkarte");
    const bild = knoten(doc, "span", "pkarte-bild");
    let src = editorBilder[0] && editorBilder[0].vorschau;
    if (!src) src = cropUrl;
    if (!src && editorBasis && editorBasis.bilder && editorBasis.bilder[0]) src = hooks.bildUrl(editorBasis.bilder[0].pfad);
    if (!src && editorSlug && hooks.kurz) {
      const kurzEintrag = hooks.kurz(editorSlug);
      if (kurzEintrag && kurzEintrag.bild) src = hooks.bildUrl(kurzEintrag.bild);
    }
    if (src || (editorBilder[0] && (editorBilder[0].pfad || editorBilder[0].vorschau))) {
      bild.appendChild(bildKnoten(editorBilder[0] || { vorschau: src, pfad: "", klein: "" }));
    }
    const text = knoten(doc, "div", "pkarte-text");
    if ($("ed-status").value === "demnaechst") text.appendChild(knoten(doc, "span", "badge", "Demnächst"));
    text.appendChild(knoten(doc, "h3", "", name));
    text.appendChild(knoten(doc, "p", "pkarte-mass", mass));
    text.appendChild(knoten(doc, "p", "pkarte-teaser", kurz));
    karte.append(bild, text, knoten(doc, "span", "pkarte-link"));
    box.replaceChildren(karte);
  }

  function fuelleEditorSelects(kat, unter) {
    const katWahl = $("ed-kat");
    const unterWahl = $("ed-unter");
    katWahl.replaceChildren();
    gruppen().forEach((gruppe) => {
      const option = knoten(doc, "option", "", gruppe.label);
      option.value = gruppe.label;
      katWahl.appendChild(option);
    });
    if (kat) katWahl.value = kat;
    function sync() {
      let basis = unterOptionen(katWahl.value, "");
      const vorher = unterWahl.value;
      let wert = basis.includes(vorher) ? vorher : "";
      if (!wert && !vorher && unter) {
        wert = unter;
        if (!basis.includes(unter)) basis = [unter].concat(basis);
      }
      if (!wert) wert = basis[0] || "";
      unterWahl.replaceChildren();
      basis.forEach((name) => {
        const option = knoten(doc, "option", "", name);
        option.value = name;
        unterWahl.appendChild(option);
      });
      if (wert) unterWahl.value = wert;
      $("ed-anhaenger").hidden = katWahl.value !== "Anhänger";
      if (editorNeu) schlageNummerVor(false);
      zeichneLive();
    }
    katWahl.onchange = sync;
    unterWahl.onchange = () => {
      if (editorNeu) schlageNummerVor(false);
      zeichneLive();
    };
    sync();
  }

  function setzeSchalter(id, an) {
    const knopf = $(id);
    knopf.classList.toggle("ist-an", an);
    knopf.setAttribute("aria-pressed", an ? "true" : "false");
  }

  function zeichneZubehoer() {
    const box = $("ed-zubehoer");
    box.replaceChildren();
    zubehoerWahl.forEach((wert) => {
      const chip = knoten(doc, "button", "pill ist-an", `${wert} ×`);
      chip.type = "button";
      chip.addEventListener("click", () => {
        zubehoerWahl = zubehoerWahl.filter((eintrag) => eintrag !== wert);
        zeichneZubehoer();
      });
      box.appendChild(chip);
    });
    const nadel = falten($("ed-zubehoer-suche").value).trim();
    if (nadel.length < 2) return;
    produkte().filter((produkt) => (
      produkt.slug !== editorSlug && falten(`${produkt.name} ${produkt.artikelnummer} ${produkt.slug}`).includes(nadel)
    )).slice(0, 6).forEach((produkt) => {
      if (zubehoerWahl.indexOf(produkt.slug) >= 0) return;
      const knopf = knoten(doc, "button", "pill", `${produkt.artikelnummer ? `${produkt.artikelnummer} ` : ""}${produkt.name}`);
      knopf.type = "button";
      knopf.addEventListener("click", () => {
        zubehoerWahl.push(produkt.slug);
        zeichneZubehoer();
      });
      box.appendChild(knopf);
    });
  }

  function technikLesen() {
    return $("ed-technik").value.split("\n").map((zeile) => {
      const teile = zeile.split(":");
      if (teile.length < 2) return null;
      return { schluessel: teile.shift().trim(), wert: teile.join(":").trim() };
    }).filter((zeile) => zeile && zeile.schluessel && zeile.wert);
  }

  function geaenderteFelder(felder) {
    const aus = {};
    Object.keys(felder).forEach((key) => {
      const vorher = editorBasis ? editorBasis[key] : undefined;
      const links = vorher == null ? "" : vorher;
      const rechts = felder[key] == null ? "" : felder[key];
      if (JSON.stringify(links) !== JSON.stringify(rechts)) aus[key] = felder[key];
    });
    return aus;
  }

  function bindeBildPfade(slug) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return;
    const map = bilder();
    let n = 0;
    editorBilder.forEach((bild) => {
      if (!bild.eigen) return;
      const teil = n === 0 ? slug : `${slug}-b${n + 1}`;
      n += 1;
      const pfad = `images/produkte/${teil}.webp`;
      const klein = `images/produkte/${teil}-640.webp`;
      if (bild.pfad && bild.pfad !== pfad && map[bild.pfad]) {
        map[pfad] = map[bild.pfad];
        delete map[bild.pfad];
      }
      if (bild.klein && bild.klein !== klein && map[bild.klein]) {
        map[klein] = map[bild.klein];
        delete map[bild.klein];
      }
      bild.pfad = pfad;
      bild.klein = klein;
    });
  }

  function editorFelder() {
    const slug = $("ed-slug").value.trim();
    const felder = {
      name: $("ed-name").value.trim(),
      artikelnummer: $("ed-nummer").value.trim(),
      kurzbeschreibung: $("ed-kurz").value.trim(),
      kurzmass: $("ed-mass").value.trim(),
      beschreibung: $("ed-text").value.trim(),
      kategorie: $("ed-kat").value,
      unterkategorie: $("ed-unter").value,
      status: $("ed-status").value,
      mieten: $("ed-mieten").getAttribute("aria-pressed") === "true",
      kaufen: $("ed-kaufen").getAttribute("aria-pressed") === "true",
      technische_daten: technikLesen(),
      zubehoer: zubehoerWahl.slice(),
    };
    if (felder.kategorie === "Anhänger") {
      felder.zgg = $("ed-zgg").value.trim();
      felder.nutzlast = $("ed-nutzlast").value.trim();
      felder.ladeflaeche = $("ed-ladeflaeche").value.trim();
      felder.baujahr = $("ed-baujahr").value.trim();
      felder.tuevBis = $("ed-tuev").value;
      felder.zustand = $("ed-zustand").value;
      felder.einzelstueck = $("ed-einzel").checked;
    }
    if (bilderAngefasst) sichereOffeneBilder();
    if (bilderAngefasst) {
      felder.bilder = editorBilder.map((bild) => {
        const eintrag = {
          pfad: bild.pfad,
          alt: felder.name || bild.alt || "Produkt",
          breite: bild.breite || 1200,
          hoehe: bild.hoehe || 900,
        };
        if (bild.klein) eintrag.klein = bild.klein;
        return eintrag;
      });
    }
    return { slug, felder };
  }

  function freierBildPfad(slug) {
    let n = 0;
    while (n < 24) {
      const teil = n === 0 ? slug : `${slug}-b${n + 1}`;
      const pfad = `images/produkte/${teil}.webp`;
      const belegt = editorBilder.some((bild) => bild.pfad === pfad);
      if (!belegt) return { pfad, klein: `images/produkte/${teil}-640.webp` };
      n += 1;
    }
    return null;
  }

  function fotoKnopf(label, text, klasse) {
    const knopf = knoten(doc, "button", `btn foto-btn${klasse ? ` ${klasse}` : ""}`, text || label);
    knopf.type = "button";
    if (text && text !== label) knopf.setAttribute("aria-label", label);
    return knopf;
  }

  function gibBildFrei(bild) {
    if (!bild) return;
    gibBlobFrei(bild.quelle);
    if (bild.vorschau !== bild.quelle) gibBlobFrei(bild.vorschau);
  }

  function dateiAdresse(pfad) {
    const text = String(pfad || "").trim();
    if (!text || /^(?:[a-z]+:|\/\/)/i.test(text) || text.includes("..")) return "";
    const url = hooks.bildUrl(text.replace(/^[/\\]+/, ""));
    return url && url !== hooks.bildUrl("") ? url : "";
  }

  function vorschauAusSpeicher(bild, map) {
    const roh = (bild.pfad && map[bild.pfad]) || (bild.klein && map[bild.klein]) || "";
    if (roh) {
      const url = blobUrlAusBase64(roh);
      if (url) return { vorschau: url, quelle: url };
    }
    const datei = dateiAdresse(bild.pfad) || dateiAdresse(bild.klein);
    return { vorschau: datei, quelle: datei };
  }

  function fehlHinweis() {
    return knoten(doc, "p", "lead foto-fehlt", "Dieses Foto liegt nur in dem Tab, in dem es hinzugefügt wurde.");
  }

  function bildKnoten(bild) {
    const quellen = [];
    const dazu = (url) => {
      if (url && !quellen.includes(url)) quellen.push(url);
    };
    dazu(bild.vorschau);
    dazu(dateiAdresse(bild.pfad));
    dazu(dateiAdresse(bild.klein));
    if (!quellen.length) return fehlHinweis();
    const img = doc.createElement("img");
    img.alt = "";
    let n = 0;
    const weiter = () => {
      if (n >= quellen.length) {
        if (img.isConnected) img.replaceWith(fehlHinweis());
        return;
      }
      img.src = quellen[n];
      n += 1;
    };
    img.addEventListener("error", weiter);
    weiter();
    return img;
  }

  function nachAenderung() {
    bilderAngefasst = true;
    zeichneFotoListe();
    zeichneLive();
  }

  function zeichneFotoListe() {
    const box = $("foto-liste");
    if (!box) return;
    box.replaceChildren();
    const letzte = editorBilder.length - 1;
    editorBilder.forEach((bild, index) => {
      const karte = knoten(doc, "article", "foto-kachel");
      const img = bildKnoten(bild);
      const kopf = knoten(doc, "p", "foto-haupt", index === 0 ? "Hauptbild" : `Bild ${index + 1}`);
      const aktionen = knoten(doc, "div", "foto-aktionen");
      const leiste = knoten(doc, "div", "foto-leiste");
      leiste.setAttribute("role", "group");
      leiste.setAttribute("aria-label", "Reihenfolge");
      if (index > 0) {
        const vor = fotoKnopf("Nach vorn", "←", "foto-pfeil");
        vor.addEventListener("click", () => {
          const tmp = editorBilder[index - 1];
          editorBilder[index - 1] = editorBilder[index];
          editorBilder[index] = tmp;
          nachAenderung();
        });
        leiste.appendChild(vor);
      }
      if (index < letzte) {
        const hinten = fotoKnopf("Nach hinten", "→", "foto-pfeil");
        hinten.addEventListener("click", () => {
          const tmp = editorBilder[index + 1];
          editorBilder[index + 1] = editorBilder[index];
          editorBilder[index] = tmp;
          nachAenderung();
        });
        leiste.appendChild(hinten);
      }
      if (index > 0) {
        const haupt = fotoKnopf("Als Hauptbild", "", "foto-haupt-btn");
        haupt.addEventListener("click", () => {
          const genommen = editorBilder.splice(index, 1)[0];
          editorBilder.unshift(genommen);
          nachAenderung();
        });
        leiste.appendChild(haupt);
      }
      if (leiste.childElementCount) aktionen.appendChild(leiste);
      const werkzeug = knoten(doc, "div", "foto-werkzeug");
      const schnitt = fotoKnopf("Zuschneiden");
      schnitt.addEventListener("click", () => {
        const blob = [bild.quelle, bild.vorschau].find((url) => String(url || "").startsWith("blob:"));
        dateiOderUrl(blob || bild.quelle || bild.vorschau, index);
      });
      const weg = fotoKnopf("Löschen");
      weg.addEventListener("click", () => {
        const alt = editorBilder.splice(index, 1)[0];
        gibBildFrei(alt);
        if (alt && alt.eigen) {
          const map = bilder();
          delete map[alt.pfad];
          delete map[alt.klein];
        }
        nachAenderung();
        if (hooks.persist) hooks.persist();
      });
      werkzeug.append(schnitt, weg);
      aktionen.appendChild(werkzeug);
      karte.append(img, kopf, aktionen);
      box.appendChild(karte);
    });
  }

  function sichereOffeneBilder() {
    const slug = $("ed-slug").value.trim();
    const slugOk = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
    if (editorNeu && slugOk) bindeBildPfade(slug);
    const map = bilder();
    editorBilder.forEach((bild) => {
      if (!bild.eigen) return;
      if (!bild.pfad && slugOk) {
        const ziel = freierBildPfad(slug);
        if (ziel) {
          bild.pfad = ziel.pfad;
          bild.klein = ziel.klein;
        }
      }
      if (bild.pfad && bild.gross) {
        map[bild.pfad] = bild.gross;
        if (bild.klein && bild.kleinBytes) map[bild.klein] = bild.kleinBytes;
      }
    });
  }

  async function uebernimmFlaeche(flaeche, index, quelle) {
    const fehler = $("editor-fehler");
    const gross = await alsWebp(flaeche, 1200, 900);
    const klein = await alsWebp(flaeche, 640, 480);
    if (gross.fehler || klein.fehler) {
      gibBlobFrei(quelle);
      fehler.hidden = false;
      fehler.textContent = gross.fehler || klein.fehler;
      return;
    }
    const alt = index == null ? null : editorBilder[index];
    const slug = $("ed-slug").value.trim();
    let ziel = alt && alt.pfad ? { pfad: alt.pfad, klein: alt.klein || "" } : null;
    if (!ziel && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) ziel = freierBildPfad(slug);
    if (ziel && ziel.pfad && /^images\/produkte\//.test(ziel.pfad)) {
      const map = bilder();
      map[ziel.pfad] = gross.base64;
      if (ziel.klein) map[ziel.klein] = klein.base64;
    }
    const vorschau = gross.blob ? URL.createObjectURL(gross.blob) : "";
    if (alt) gibBildFrei(alt);
    const url = vorschau || (quelle && String(quelle).startsWith("blob:") ? quelle : "");
    const eintrag = {
      pfad: ziel ? ziel.pfad : "",
      klein: ziel ? ziel.klein : "",
      alt: $("ed-name").value.trim(),
      breite: 1200,
      hoehe: 900,
      vorschau: url,
      quelle: (quelle && String(quelle).startsWith("blob:") ? quelle : "") || url,
      eigen: true,
      gross: gross.base64,
      kleinBytes: klein.base64,
    };
    if (index == null) editorBilder.push(eintrag);
    else editorBilder[index] = eintrag;
    bilderAngefasst = true;
    cropUrl = url;
    fehler.hidden = true;
    $("foto-stand").textContent = `${editorBilder.length} Foto${editorBilder.length === 1 ? "" : "s"} im Entwurf, WebP 4:3.`;
    zeichneFotoListe();
    zeichneLive();
    if (hooks.persist) hooks.persist();
  }

  async function dateiOderUrl(src, index) {
    const fehler = $("editor-fehler");
    try {
      const bild = await ladeBildElement(src);
      const flaeche = await oeffneBildeditor(bild);
      if (!flaeche) return;
      await uebernimmFlaeche(flaeche, index, "");
    } catch {
      fehler.hidden = false;
      fehler.textContent = "Das Bild lässt sich nicht lesen.";
    }
  }

  function editorSchmutzig() {
    try { return JSON.stringify(editorFelder()) !== editorSnapshot; } catch { return false; }
  }

  async function schliesseEditor() {
    if (!editorZuErlaubt && editorSchmutzig()) {
      const ja = await hooks.frage({
        titel: "Änderungen verwerfen?",
        text: "Es gibt ungespeicherte Änderungen in diesem Produkt.",
        ok: "Änderungen verwerfen",
      });
      if (!ja) return;
    }
    editorZuErlaubt = true;
    $("editor").close();
  }

  function binde() {
    if (gebunden) return;
    gebunden = true;
    $("ed-mieten").addEventListener("click", () => {
      setzeSchalter("ed-mieten", $("ed-mieten").getAttribute("aria-pressed") !== "true");
    });
    $("ed-kaufen").addEventListener("click", () => {
      setzeSchalter("ed-kaufen", $("ed-kaufen").getAttribute("aria-pressed") !== "true");
    });
    ["ed-name", "ed-mass", "ed-kurz", "ed-nummer"].forEach((id) => {
      $(id).addEventListener("input", () => {
        if (editorNeu && (id === "ed-name" || id === "ed-nummer")) aktualisiereSlug(false);
        zeichneLive();
      });
    });
    $("nummer-vorschlag").addEventListener("click", () => {
      schlageNummerVor(true);
      zeichneLive();
    });
    $("ed-slug").addEventListener("input", (event) => {
      event.target.dataset.fest = "1";
    });
    $("ed-zubehoer-suche").addEventListener("input", zeichneZubehoer);
    $("foto-hinzu").addEventListener("click", () => { $("foto").click(); });
    $("foto").addEventListener("change", async (event) => {
      const datei = event.target.files && event.target.files[0];
      event.target.value = "";
      const fehler = $("editor-fehler");
      if (!datei) return;
      if (!/^image\/(jpeg|png|webp)$/.test(datei.type) || datei.size > 8 * 1024 * 1024) {
        fehler.hidden = false;
        fehler.textContent = "Nur JPEG, PNG oder WebP bis 8 MB.";
        return;
      }
      const url = URL.createObjectURL(datei);
      try {
        const bild = await ladeBildElement(url);
        await uebernimmFlaeche(passeInVierDrei(bild), null, url);
      } catch {
        URL.revokeObjectURL(url);
        fehler.hidden = false;
        fehler.textContent = "Das Bild lässt sich nicht lesen.";
      }
    });
    $("editor-zu").addEventListener("click", () => { schliesseEditor(); });
    $("editor-abbrechen").addEventListener("click", () => { schliesseEditor(); });
    $("editor").addEventListener("cancel", (event) => {
      if (editorZuErlaubt || !editorSchmutzig()) return;
      event.preventDefault();
      schliesseEditor();
    });
    $("editor-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const fehler = $("editor-fehler");
      const gelesen = editorFelder();
      if (!gelesen.felder.name) {
        fehler.hidden = false;
        fehler.textContent = "Der Name fehlt.";
        return;
      }
      const diff = editorNeu ? gelesen.felder : geaenderteFelder(gelesen.felder);
      if (editorNeu) {
        const slugFeld = $("slug-fehler");
        if (!gelesen.slug) {
          fehler.hidden = false;
          fehler.textContent = "Die Seitenadresse fehlt.";
          slugFeld.hidden = false;
          slugFeld.textContent = "Die Seitenadresse fehlt.";
          return;
        }
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(gelesen.slug)) {
          fehler.hidden = false;
          fehler.textContent = "Nur Kleinbuchstaben, Zahlen und Bindestriche.";
          slugFeld.hidden = false;
          slugFeld.textContent = "Nur Kleinbuchstaben, Zahlen und Bindestriche.";
          return;
        }
        if (hooks.belegt && hooks.belegt(gelesen.slug)) {
          fehler.hidden = false;
          fehler.textContent = "Die Seitenadresse ist schon vergeben.";
          slugFeld.hidden = false;
          slugFeld.textContent = "Die Seitenadresse ist schon vergeben.";
          return;
        }
        if (!gelesen.felder.bilder) {
          fehler.hidden = false;
          fehler.textContent = "Ein neues Produkt braucht einen Foto-Zuschnitt.";
          return;
        }
      }
      editorZuErlaubt = true;
      editorSnapshot = JSON.stringify(editorFelder());
      $("editor").close();
      hooks.speichern({
        neu: editorNeu,
        slug: editorNeu ? gelesen.slug : editorSlug,
        felder: gelesen.felder,
        diff,
      });
    });
  }

  async function oeffne(slug, neu) {
    binde();
    editorSlug = slug || "";
    editorNeu = neu === true;
    editorBasis = null;
    cropUrl = "";
    bilderAngefasst = false;
    editorBilder.forEach((bild) => gibBildFrei(bild));
    editorBilder = [];
    zubehoerWahl = [];
    if (hooks.onOffen) hooks.onOffen(editorSlug);
    $("editor-fehler").hidden = true;
    $("foto-stand").textContent = "";
    $("editor-titel").textContent = neu ? "Neues Produkt" : "Produkt bearbeiten";
    let daten = neu ? {
      name: "",
      artikelnummer: "",
      slug: "",
      kurzbeschreibung: "",
      kurzmass: "",
      beschreibung: "",
      kategorie: (gruppen()[0] && gruppen()[0].label) || "",
      unterkategorie: "",
      status: "ausgeblendet",
      mieten: false,
      kaufen: true,
      technische_daten: [],
      zubehoer: [],
      einzelstueck: false,
    } : null;
    if (!neu) {
      const voll = hooks.lade ? await hooks.lade(slug) : null;
      const kurz = (hooks.kurz && hooks.kurz(slug)) || {};
      const extra = (hooks.felder && hooks.felder(slug)) || {};
      const ausKurz = Array.isArray(kurz.bilder) && kurz.bilder.some((bild) => bild && bild.pfad)
        ? kurz.bilder
        : (kurz.bild ? [{ pfad: kurz.bild, klein: kurz.bildSmall || "", alt: kurz.name || "", breite: kurz.width || 1200, hoehe: kurz.height || 900 }] : []);
      const veroeffentlicht = voll && Array.isArray(voll.bilder) ? voll.bilder : ausKurz;
      if (voll) daten = Object.assign({}, voll, extra);
      else {
        daten = Object.assign({
          slug,
          name: kurz.name || "",
          artikelnummer: kurz.artikelnummer || "",
          kurzbeschreibung: kurz.kurzbeschreibung || "",
          kurzmass: kurz.kurzmass || "",
          beschreibung: "",
          technische_daten: [],
          zubehoer: kurz.zubehoer || [],
          bilder: ausKurz,
          status: kurz.status || "ausgeblendet",
          mieten: kurz.mieten === true,
          kaufen: kurz.kaufen !== false,
          kategorie: kurz.kategorie || "",
          unterkategorie: kurz.unterkategorie || "",
        }, extra);
        $("editor-fehler").hidden = false;
        $("editor-fehler").textContent = "Die volle Produktdatei lädt über die Anmeldung. Es werden nur Felder gespeichert, die du hier änderst.";
      }
      const map = bilder();
      daten.bilder = vereinigeBilder(Array.isArray(extra.bilder) ? extra.bilder : null, veroeffentlicht, (bild) => {
        const roh = (bild.pfad && map[bild.pfad]) || (bild.klein && map[bild.klein]) || "";
        return Boolean(blobUrlAusBase64(roh));
      });
    }
    editorBasis = daten;
    $("ed-name").value = daten.name || "";
    $("ed-nummer").value = daten.artikelnummer || "";
    $("ed-nummer").dataset.vorschlag = "";
    $("nummer-hinweis").textContent = neu ? "" : "Die Artikelnummer bleibt.";
    $("nummer-vorschlag").hidden = !neu;
    const slugFeld = $("ed-slug");
    slugFeld.value = neu ? "" : slug;
    slugFeld.readOnly = !neu;
    delete slugFeld.dataset.fest;
    $("slug-hinweis").textContent = neu
      ? "Die Seitenadresse entsteht aus Name, Kategorie und Artikelnummer."
      : "Die Seitenadresse bestehender Produkte bleibt unverändert.";
    $("slug-fehler").hidden = true;
    $("slug-details").open = false;
    $("foto-pflicht").hidden = !neu;
    const map = bilder();
    editorBilder = (daten.bilder || []).filter((bild) => bild && bild.pfad).map((bild) => {
      const sichtbar = vorschauAusSpeicher(bild, map);
      return {
        pfad: bild.pfad,
        klein: bild.klein || "",
        alt: bild.alt || "",
        breite: bild.breite || 1200,
        hoehe: bild.hoehe || 900,
        vorschau: sichtbar.vorschau,
        quelle: sichtbar.quelle,
        eigen: Boolean(map[bild.pfad]),
        gross: map[bild.pfad] || "",
        kleinBytes: bild.klein ? (map[bild.klein] || "") : "",
      };
    });
    $("ed-kurz").value = daten.kurzbeschreibung || "";
    $("ed-mass").value = daten.kurzmass || "";
    $("ed-text").value = daten.beschreibung || "";
    $("ed-technik").value = (daten.technische_daten || []).map((zeile) => `${zeile.schluessel}: ${zeile.wert}`).join("\n");
    const status = $("ed-status");
    status.replaceChildren();
    STATUS.forEach((paar) => {
      const option = knoten(doc, "option", "", paar[1]);
      option.value = paar[0];
      status.appendChild(option);
    });
    status.value = daten.status || "ausgeblendet";
    setzeSchalter("ed-mieten", daten.mieten === true);
    setzeSchalter("ed-kaufen", daten.kaufen !== false);
    fuelleEditorSelects(daten.kategorie, daten.unterkategorie);
    zubehoerWahl = (daten.zubehoer || []).map((wert) => String(wert));
    zeichneZubehoer();
    $("ed-zgg").value = daten.zgg || "";
    $("ed-nutzlast").value = daten.nutzlast || "";
    $("ed-ladeflaeche").value = daten.ladeflaeche || "";
    $("ed-baujahr").value = daten.baujahr || "";
    $("ed-tuev").value = daten.tuevBis || "";
    $("ed-zustand").value = daten.zustand || "";
    $("ed-einzel").checked = daten.einzelstueck === true;
    const box = $("editor");
    if (box.closedBy !== undefined) box.closedBy = "closerequest";
    if (!box.open) box.showModal();
    zeichneFotoListe();
    zeichneLive();
    editorSnapshot = JSON.stringify(editorFelder());
    editorZuErlaubt = false;
    $("ed-name").focus();
  }

  return { oeffne, binde };
}
