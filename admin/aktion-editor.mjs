/**
 * Dieselbe Aktionsmaske für /admin/ und den Website-Admin (?admin=1).
 */

import { aktuellBildId } from "./entwurf-kern.mjs";
import { oeffneBildeditor } from "./bildeditor.mjs";
import { alsWebp, ladeBildElement } from "./produkt-editor.mjs";

export function aktionFormularHtml() {
  return `
      <div class="editor-kopf">
        <h2 id="aktion-titel">Aktion</h2>
        <button type="button" class="btn" id="aktion-zu">Schließen</button>
      </div>
      <div class="editor-scroll">
        <fieldset>
          <legend>Grunddaten</legend>
          <label>Titel <input id="ak-titel" required maxlength="160"></label>
          <label>Text <textarea id="ak-text" rows="4" maxlength="2000"></textarea></label>
        </fieldset>
        <fieldset>
          <legend>Foto</legend>
          <div id="ak-foto" class="foto-liste"></div>
          <button type="button" class="btn" id="ak-foto-neu">+ Foto hinzufügen</button>
          <input id="ak-datei" class="datei-input" type="file" accept="image/jpeg,image/png,image/webp">
        </fieldset>
        <fieldset>
          <legend>Angebot</legend>
          <label class="check"><input id="ak-sichtbar" type="checkbox"> Sichtbar</label>
          <label>Angebotspreis <input id="ak-angebot" maxlength="40"></label>
          <label>Streichpreis <input id="ak-streich" maxlength="40"></label>
          <label>Gültig von <input id="ak-von" type="date"></label>
          <label>Gültig bis <input id="ak-bis" type="date"></label>
        </fieldset>
        <p class="fehler" id="aktion-fehler" role="alert" hidden></p>
      </div>
      <div class="editor-fuss">
        <button type="submit" class="btn btn-prim">In den Entwurf</button>
        <button type="button" class="btn" id="aktion-abbrechen">Abbrechen</button>
      </div>`;
}

export function montiereAktionEditor(dialog) {
  if (!dialog) return;
  dialog.classList.add("editor");
  if (dialog.closedBy !== undefined) dialog.closedBy = "closerequest";
  dialog.innerHTML = `<form id="aktion-form">${aktionFormularHtml()}</form>`;
}

export function erstelleAktionSteuerung(hooks) {
  const doc = hooks.dokument || document;
  const $ = (id) => doc.getElementById(id);
  let gebunden = false;
  let aktionFoto = null;
  let aktuellDaten = null;
  let aktuellIndex = -1;
  let snapshot = "";
  let zuErlaubt = false;

  function el(name, klasse, text) {
    const node = doc.createElement(name);
    if (klasse) node.className = klasse;
    if (text) node.textContent = text;
    return node;
  }

  function zustand() {
    return JSON.stringify({
      titel: $("ak-titel").value,
      text: $("ak-text").value,
      sichtbar: $("ak-sichtbar").checked,
      angebot: $("ak-angebot").value,
      streich: $("ak-streich").value,
      von: $("ak-von").value,
      bis: $("ak-bis").value,
      foto: aktionFoto ? aktionFoto.pfad : "",
    });
  }

  function zeichneAktionFoto() {
    const box = $("ak-foto");
    box.replaceChildren();
    if (!aktionFoto || !aktionFoto.vorschau) return;
    const karte = el("article", "foto-kachel");
    const img = doc.createElement("img");
    img.src = aktionFoto.vorschau;
    img.alt = "";
    const weg = el("button", "btn", "Löschen");
    weg.type = "button";
    weg.addEventListener("click", () => {
      aktionFoto = null;
      zeichneAktionFoto();
    });
    karte.append(img, weg);
    box.appendChild(karte);
  }

  async function schliesse() {
    if (!zuErlaubt && zustand() !== snapshot) {
      const ja = await hooks.frage({
        titel: "Änderungen verwerfen?",
        text: "Es gibt ungespeicherte Änderungen an dieser Aktion.",
        ok: "Änderungen verwerfen",
      });
      if (!ja) return;
    }
    zuErlaubt = true;
    $("aktion-editor").close();
  }

  function binde() {
    if (gebunden) return;
    gebunden = true;
    $("ak-foto-neu").addEventListener("click", () => { $("ak-datei").click(); });
    $("ak-datei").addEventListener("change", async (event) => {
      const datei = event.target.files && event.target.files[0];
      event.target.value = "";
      const fehler = $("aktion-fehler");
      if (!datei || !/^image\/(jpeg|png|webp)$/.test(datei.type) || datei.size > 8 * 1024 * 1024) {
        fehler.hidden = false;
        fehler.textContent = "Nur JPEG, PNG oder WebP bis 8 MB.";
        return;
      }
      try {
        const bild = await ladeBildElement(URL.createObjectURL(datei));
        const flaeche = await oeffneBildeditor(bild);
        if (!flaeche) return;
        const gross = await alsWebp(flaeche, 1200, 900);
        const klein = await alsWebp(flaeche, 640, 480);
        if (gross.fehler || klein.fehler) {
          fehler.hidden = false;
          fehler.textContent = gross.fehler || klein.fehler;
          return;
        }
        const eintrag = aktuellDaten && aktuellDaten[aktuellIndex];
        const id = aktuellBildId(eintrag && eintrag.slug, aktuellIndex);
        aktionFoto = {
          vorschau: `data:image/webp;base64,${gross.base64}`,
          pfad: `images/aktuelles/${id}.webp`,
          klein: `images/aktuelles/${id}-640.webp`,
          gross: gross.base64,
          kleinBytes: klein.base64,
          neu: true,
        };
        fehler.hidden = true;
        zeichneAktionFoto();
      } catch {
        fehler.hidden = false;
        fehler.textContent = "Das Bild lässt sich nicht lesen.";
      }
    });
    $("aktion-zu").addEventListener("click", () => { schliesse(); });
    $("aktion-abbrechen").addEventListener("click", () => { schliesse(); });
    $("aktion-editor").addEventListener("cancel", (event) => {
      if (zuErlaubt || zustand() === snapshot) return;
      event.preventDefault();
      schliesse();
    });
    $("aktion-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const fehler = $("aktion-fehler");
      const eintrag = aktuellDaten && aktuellDaten[aktuellIndex];
      if (!eintrag) return;
      const titel = $("ak-titel").value.trim();
      if (!titel) {
        fehler.hidden = false;
        fehler.textContent = "Der Titel fehlt.";
        return;
      }
      eintrag.titel = titel;
      eintrag.text = $("ak-text").value.trim();
      eintrag.sichtbar = $("ak-sichtbar").checked;
      eintrag.angebotspreis = $("ak-angebot").value.trim();
      eintrag.streichpreis = $("ak-streich").value.trim();
      eintrag.von = $("ak-von").value;
      eintrag.bis = $("ak-bis").value;
      const bilder = {};
      if (aktionFoto && aktionFoto.neu) {
        bilder[aktionFoto.pfad] = aktionFoto.gross;
        bilder[aktionFoto.klein] = aktionFoto.kleinBytes;
        eintrag.bild = aktionFoto.pfad;
        eintrag.bildKlein = aktionFoto.klein;
        eintrag.alt = titel;
        eintrag.breite = 1200;
        eintrag.hoehe = 900;
      } else if (!aktionFoto) {
        eintrag.bild = "";
        eintrag.bildKlein = "";
      }
      zuErlaubt = true;
      snapshot = zustand();
      $("aktion-editor").close();
      hooks.speichern(aktuellDaten, bilder);
    });
  }

  function oeffne(daten, index, istNeu) {
    binde();
    const eintrag = daten[index];
    $("aktion-titel").textContent = istNeu ? "Neue Aktion" : "Aktion bearbeiten";
    $("ak-titel").value = eintrag.titel || "";
    $("ak-text").value = eintrag.text || "";
    $("ak-sichtbar").checked = eintrag.sichtbar !== false;
    $("ak-angebot").value = eintrag.angebotspreis || "";
    $("ak-streich").value = eintrag.streichpreis || "";
    $("ak-von").value = eintrag.von || "";
    $("ak-bis").value = eintrag.bis || "";
    $("aktion-fehler").hidden = true;
    let vorschau = "";
    const map = hooks.bilder ? hooks.bilder() : {};
    if (eintrag.bild && map[eintrag.bild]) vorschau = `data:image/webp;base64,${map[eintrag.bild]}`;
    else if (eintrag.bild) vorschau = hooks.bildUrl(eintrag.bildKlein || eintrag.bild);
    aktionFoto = vorschau ? { vorschau, pfad: eintrag.bild || "", klein: eintrag.bildKlein || "", neu: false } : null;
    aktuellDaten = daten;
    aktuellIndex = index;
    zeichneAktionFoto();
    const box = $("aktion-editor");
    if (box.closedBy !== undefined) box.closedBy = "closerequest";
    if (!box.open) box.showModal();
    snapshot = zustand();
    zuErlaubt = false;
    $("ak-titel").focus();
  }

  return { oeffne };
}
