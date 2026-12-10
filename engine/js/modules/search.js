import { aktionen, falte, suchen } from "./suche-kern.mjs";

const wurzel = new URL("../", import.meta.url);
const MAX_LISTE = 48;
const MAX_VORSCHLAG = 6;

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function seitenPfad() {
  var path = location.pathname || "";
  if (path.slice(-11) === "/index.html") path = path.slice(0, -10);
  if (path.charAt(path.length - 1) !== "/") path += "/";
  return path;
}

function modusVoraus() {
  var gesetzt = new URLSearchParams(location.search).get("modus") || "";
  if (gesetzt === "miete" || gesetzt === "kauf" || gesetzt === "alle") return gesetzt;
  var path = seitenPfad();
  if (/\/mieten\/$/.test(path)) return "miete";
  if (/\/kaufen\/$/.test(path)) return "kauf";
  return "alle";
}

function istErgebnis() {
  return /\/suche\/$/.test(seitenPfad());
}

var indexGeladen = null;
function ladeIndex() {
  if (!indexGeladen) {
    indexGeladen = fetch(new URL("data/suche.json", wurzel))
      .then(function (antwort) { return antwort.json(); })
      .then(function (daten) { return Array.isArray(daten) ? daten : []; });
  }
  return indexGeladen;
}

function style() {
  if (document.getElementById("suche-stil")) return;
  var link = document.createElement("link");
  link.id = "suche-stil";
  link.rel = "stylesheet";
  link.href = new URL("css/suche.css", wurzel).href;
  document.head.appendChild(link);
}

function t(key) {
  return (window.SITE && window.SITE.texte && window.SITE.texte[key]) || "";
}

function kopf() {
  var leiste = document.querySelector(".header-bar");
  if (!leiste) return null;
  var vorhanden = leiste.querySelector(".kopf-suche");
  if (vorhanden) return vorhanden;
  var schalter = leiste.querySelector(".nav-toggle");
  var block = document.createElement("div");
  block.className = "kopf-suche";
  block.innerHTML = ''
    + '<button type="button" class="suche-auf" aria-expanded="false" aria-controls="suche-feld" aria-label="' + t("suche") + '">'
    + '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.25" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.2 15.2 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
    + "</button>"
    + '<form class="kopf-suche-feld" id="suche-feld" role="search" hidden>'
    + '<label class="suche-label" for="suche-eingabe">' + t('artikelSuchen') + '</label>'
    + '<input id="suche-eingabe" type="text" inputmode="search" name="q" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="suche-vorschlaege" autocomplete="off" enterkeyhint="search" placeholder="' + t('platzhalterSuche') + '">'
    + '<button type="button" class="suche-zu" aria-label="' + t("sucheSchliessen") + '">×</button>'
    + '<ul id="suche-vorschlaege" role="listbox" hidden></ul>'
    + "</form>";
  if (schalter) leiste.insertBefore(block, schalter);
  else leiste.appendChild(block);
  return block;
}

function ergebnisRahmen() {
  var ziel = document.getElementById("suche-ergebnis");
  if (!ziel || ziel.dataset.fertig) return ziel;
  ziel.dataset.fertig = "1";
  ziel.insertAdjacentHTML("beforebegin", ''
    + '<div class="suche-schalter" role="group" aria-label="' + t('mieten') + ' ' + t('kaufen') + '">'
    + '<button type="button" data-suche-modus="alle" aria-pressed="false">' + t('alle') + '</button>'
    + '<button type="button" data-suche-modus="miete" aria-pressed="false">' + t('mieten') + '</button>'
    + '<button type="button" data-suche-modus="kauf" aria-pressed="false">' + t('kaufen') + '</button>'
    + "</div>"
    + '<p class="suche-status" role="status"></p>');
  return ziel;
}

function adresse(pfad) {
  return new URL(pfad, wurzel).href;
}

function karte(eintrag) {
  var knopf = aktionen(eintrag);
  var titelZiel = knopf.kauf || knopf.miete;
  var bild = eintrag.bild
    ? '<img src="' + esc(adresse(eintrag.bild)) + '" alt="" width="96" height="72" loading="lazy" decoding="async">'
    : "";
  var knoepfe = "";
  if (knopf.miete) knoepfe += '<a class="btn suche-welt ist-miete" href="' + esc(adresse(knopf.miete)) + '">' + t("mieten") + "</a>";
  if (knopf.kauf) knoepfe += '<a class="btn suche-welt ist-kauf" href="' + esc(adresse(knopf.kauf)) + '">' + t("kaufen") + "</a>";
  var meta = "";
  if (eintrag.nr) meta += '<span class="suche-nr">' + esc(eintrag.nr) + "</span>";
  if (eintrag.gruppe) meta += '<span class="suche-gruppe">' + esc(eintrag.gruppe) + "</span>";
  var badges = "";
  if (eintrag.mieten) badges += '<span class="welt-badge ist-miete">' + esc(t("mieten")) + "</span>";
  if (eintrag.kaufen) badges += '<span class="welt-badge ist-kauf">' + esc(t("kaufen")) + "</span>";
  var nummer = meta ? '<span class="suche-karte-meta">' + meta + "</span>" : "";
  var badgeZeile = badges ? '<span class="suche-badges">' + badges + "</span>" : "";
  return '<article class="suche-karte">'
    + '<a class="suche-karte-haupt" href="' + esc(adresse(titelZiel)) + '">' + bild
    + '<span class="suche-karte-text"><strong>' + esc(eintrag.name) + "</strong>" + badgeZeile + nummer + "</span></a>"
    + '<p class="suche-karte-aktion">' + knoepfe + "</p></article>";
}

var state = { modus: modusVoraus(), aktiv: -1, liste: [] };

function schalterMarkieren() {
  document.querySelectorAll("[data-suche-modus]").forEach(function (knopf) {
    var an = knopf.getAttribute("data-suche-modus") === state.modus;
    knopf.setAttribute("aria-pressed", an ? "true" : "false");
  });
}

function vorschlaege(liste, eingabe) {
  var box = document.getElementById("suche-vorschlaege");
  if (!box) return;
  state.liste = liste.slice(0, MAX_VORSCHLAG);
  state.aktiv = -1;
  if (istErgebnis() || !falte(eingabe.value)) {
    box.hidden = true;
    box.innerHTML = "";
    eingabe.setAttribute("aria-expanded", "false");
    return;
  }
  if (!state.liste.length) {
    var alle = t("alleTreffer");
    box.innerHTML = alle ? '<li><a href="' + esc(adresse("suche/?q=" + encodeURIComponent(eingabe.value))) + '">' + esc(alle) + "</a></li>" : "";
    box.hidden = !alle;
    eingabe.setAttribute("aria-expanded", alle ? "true" : "false");
    return;
  }
  box.innerHTML = state.liste.map(function (eintrag, index) {
    var bild = eintrag.bild
      ? '<img class="suche-thumb" src="' + esc(adresse(eintrag.bild)) + '" alt="" width="64" height="48">'
      : '<span class="suche-thumb"></span>';
    var welten = "";
    if (eintrag.mieten) welten += '<span class="welt-badge ist-miete">' + t('mieten') + '</span>';
    if (eintrag.kaufen) welten += '<span class="welt-badge ist-kauf">' + t('kaufen') + '</span>';
    var gruppe = eintrag.gruppe ? '<span>' + esc(eintrag.gruppe) + "</span>" : "";
    return '<li role="presentation"><button type="button" role="option" id="suche-opt-' + index + '" aria-selected="false">'
      + bild + '<span class="suche-opt-text"><strong>' + esc(eintrag.name) + "</strong>"
      + '<span class="suche-opt-meta">' + gruppe + welten + "</span></span></button></li>";
  }).join("");
  box.hidden = false;
  eingabe.setAttribute("aria-expanded", "true");
}

function markiere(eingabe) {
  var box = document.getElementById("suche-vorschlaege");
  if (!box) return;
  Array.prototype.forEach.call(box.querySelectorAll("[role='option']"), function (option, index) {
    var an = index === state.aktiv;
    option.setAttribute("aria-selected", an ? "true" : "false");
    if (an) eingabe.setAttribute("aria-activedescendant", option.id);
  });
  if (state.aktiv < 0) eingabe.removeAttribute("aria-activedescendant");
}

function ergebnisSchreiben(liste, begriff) {
  var ziel = document.getElementById("suche-ergebnis");
  var status = document.querySelector(".suche-status");
  if (!ziel) return;
  if (!falte(begriff)) {
    ziel.innerHTML = "";
    if (status) status.textContent = t("bitteBegriff");
    return;
  }
  var sichtbar = liste.slice(0, MAX_LISTE);
  if (status) {
    status.textContent = liste.length
      ? (liste.length > sichtbar.length
        ? sichtbar.length + " von " + liste.length + " Treffern. Bitte genauer suchen."
        : liste.length + (liste.length === 1 ? " Treffer." : " Treffer."))
      : "";
  }
  if (!liste.length && falte(begriff)) {
    var hinweise = (window.SITE && window.SITE.texte && window.SITE.texte.suchHinweise || []).join(", ");
    var satz = String(t("keineTreffer")).replace("{q}", begriff).replace("{hinweise}", hinweise);
    var alle = t("alleTreffer");
    ziel.innerHTML = '<p class="suche-leer">' + esc(satz) + (alle ? ' <a href="' + esc(adresse("suche/?q=" + encodeURIComponent(begriff))) + '">' + esc(alle) + "</a>" : "") + "</p>";
    return;
  }
  ziel.innerHTML = sichtbar.map(karte).join("");
}

function urlSchreiben(begriff) {
  if (!istErgebnis()) return;
  var params = new URLSearchParams();
  if (begriff) params.set("q", begriff);
  if (state.modus !== "alle") params.set("modus", state.modus);
  var suche = params.toString();
  history.replaceState(null, "", suche ? "?" + suche : location.pathname);
}

function geheZuSeite(begriff) {
  var params = new URLSearchParams();
  if (begriff) params.set("q", begriff);
  if (state.modus !== "alle") params.set("modus", state.modus);
  location.href = new URL("suche/?" + params.toString(), wurzel).href;
}

function zeichne(index, eingabe) {
  var liste = suchen(index, eingabe.value, state.modus);
  if (istErgebnis()) {
    ergebnisSchreiben(liste, eingabe.value);
    vorschlaege([], eingabe);
  } else {
    vorschlaege(liste, eingabe);
  }
  schalterMarkieren();
}

function start() {
  if (window.SITE_SUCHE) return;
  window.SITE_SUCHE = true;
  var block = kopf();
  if (!block) return;
  ergebnisRahmen();
  var form = block.querySelector("form");
  var eingabe = document.getElementById("suche-eingabe");
  var auf = block.querySelector(".suche-auf");
  var index = [];
  var bereit = false;

  function oeffne(an) {
    form.hidden = !an && window.matchMedia("(max-width: 979px)").matches;
    auf.setAttribute("aria-expanded", form.hidden ? "false" : "true");
    if (!form.hidden && an) eingabe.focus();
  }

  if (window.matchMedia("(min-width: 980px)").matches) form.hidden = false;
  auf.addEventListener("click", function () {
    if (istErgebnis()) { eingabe.focus(); return; }
    oeffne(form.hidden);
  });
  var zu = block.querySelector(".suche-zu");
  if (zu) zu.addEventListener("click", function () { oeffne(false); });
  document.addEventListener("keydown", function (event) {
    if (istErgebnis()) return;
    if (event.key === "Escape" && !form.hidden && window.matchMedia("(max-width: 979px)").matches) oeffne(false);
  });
  document.addEventListener("pointerdown", function (event) {
    if (istErgebnis()) return;
    if (form.hidden || window.matchMedia("(min-width: 980px)").matches) return;
    if (block.contains(event.target)) return;
    oeffne(false);
  });

  var ausAdresse = new URLSearchParams(location.search).get("q") || "";
  if (ausAdresse) eingabe.value = ausAdresse;
  schalterMarkieren();

  function nachladen() {
    if (bereit) return Promise.resolve(index);
    return ladeIndex().then(function (daten) {
      index = daten;
      bereit = true;
      return index;
    });
  }

  var timer = 0;
  eingabe.addEventListener("input", function () {
    window.clearTimeout(timer);
    timer = window.setTimeout(function () {
      nachladen().then(function () {
        zeichne(index, eingabe);
        if (istErgebnis()) urlSchreiben(eingabe.value);
      });
    }, 80);
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (state.aktiv >= 0 && state.liste[state.aktiv]) {
      geheZuSeite(state.liste[state.aktiv].name);
      return;
    }
    if (istErgebnis()) {
      nachladen().then(function () {
        zeichne(index, eingabe);
        urlSchreiben(eingabe.value);
      });
      return;
    }
    geheZuSeite(eingabe.value);
  });

  eingabe.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      document.getElementById("suche-vorschlaege").hidden = true;
      eingabe.setAttribute("aria-expanded", "false");
      state.aktiv = -1;
      if (!istErgebnis() && window.matchMedia("(max-width: 979px)").matches) {
        form.hidden = true;
        auf.setAttribute("aria-expanded", "false");
        auf.focus();
      }
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    var box = document.getElementById("suche-vorschlaege");
    if (!state.liste.length || box.hidden) return;
    event.preventDefault();
    if (event.key === "ArrowDown") state.aktiv = Math.min(state.liste.length - 1, state.aktiv + 1);
    else state.aktiv = Math.max(-1, state.aktiv - 1);
    markiere(eingabe);
  });

  document.getElementById("suche-vorschlaege").addEventListener("click", function (event) {
    var knopf = event.target.closest("[role='option']");
    if (!knopf) return;
    var indexOption = Number(knopf.id.replace("suche-opt-", ""));
    var eintrag = state.liste[indexOption];
    if (eintrag) geheZuSeite(eintrag.name);
  });

  document.addEventListener("click", function (event) {
    if (block.contains(event.target)) return;
    var box = document.getElementById("suche-vorschlaege");
    if (box) box.hidden = true;
    eingabe.setAttribute("aria-expanded", "false");
  });

  document.querySelectorAll("[data-suche-modus]").forEach(function (knopf) {
    knopf.addEventListener("click", function () {
      state.modus = knopf.getAttribute("data-suche-modus") || "alle";
      if ((state.modus === "miete" || state.modus === "kauf") && window.SITE_MODE && window.SITE_MODE.merken) {
        window.SITE_MODE.merken(state.modus);
      }
      schalterMarkieren();
      nachladen().then(function () {
        zeichne(index, eingabe);
        if (istErgebnis()) urlSchreiben(eingabe.value);
      });
    });
  });

  function formInSeite() {
    var ort = document.getElementById("suche-feld-ort");
    if (!ort || !form) return;
    if (form.parentElement !== ort) ort.appendChild(form);
    form.hidden = false;
    auf.setAttribute("aria-expanded", "true");
  }

  if (istErgebnis()) {
    formInSeite();
    nachladen().then(function () { zeichne(index, eingabe); });
  } else if (ausAdresse) {
    if (window.matchMedia("(max-width: 979px)").matches) oeffne(true);
    nachladen().then(function () { zeichne(index, eingabe); });
  }
}

start();
