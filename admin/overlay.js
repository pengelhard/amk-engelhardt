import { erstelleAktionSteuerung, montiereAktionEditor } from "./aktion-editor.mjs";
import {
  BEARBEITEN,
  ENTWURF_KEY,
  LIVE_KEY,
  MODUS_KEY,
  SCHNELL,
  STUFE_KEY,
  entwurfBody,
  imEntwurf,
  leereStufe,
  overlayNachMe,
  setzeSchnell,
  zaehleAenderungen,
} from "./entwurf-kern.mjs";
import { erstelleProduktSteuerung, montiereProduktEditor } from "./produkt-editor.mjs";

var katalog = new Map();
var taxonomie = [];
var aktiv = true;
var beobachter = null;
var leistenBeobachter = null;
var masseGebunden = false;
var menuGebunden = false;
var aktionenLive = [];
var bildSpeicher = null;

function wurzel() {
  var tag = document.querySelector("script[src*='assets/shell.']");
  if (!tag) return "/";
  return tag.src.replace(/assets\/shell\.[^/?#]+\.js(?:[?#].*)?$/, "");
}

function bildUrl(pfad) {
  var text = String(pfad || "").replace(/^[/\\]+/, "");
  if (!text || text.indexOf("..") >= 0 || /^(?:[a-z]+:|\/\/)/i.test(text)) return "";
  return wurzel() + text;
}

function lese(key) {
  try { return JSON.parse(localStorage.getItem(key) || "null"); } catch { return null; }
}

function schreibe(key, wert) {
  localStorage.setItem(key, JSON.stringify(wert));
}

function stufeLesen() {
  var stufe = leereStufe(lese(STUFE_KEY));
  try { stufe.bilder = JSON.parse(sessionStorage.getItem(STUFE_KEY + "-bilder") || "{}") || {}; } catch { stufe.bilder = {}; }
  return stufe;
}

function stufeSchreiben(stufe) {
  var kopie = leereStufe(stufe);
  delete kopie.bilder;
  schreibe(STUFE_KEY, kopie);
  try {
    var bilder = bildSpeicher || (stufe && stufe.bilder) || {};
    if (bilder && Object.keys(bilder).length) sessionStorage.setItem(STUFE_KEY + "-bilder", JSON.stringify(bilder));
  } catch { /* Bilder bleiben im Speicher dieser Seite. */ }
}

function bilderHolen() {
  if (!bildSpeicher) bildSpeicher = stufeLesen().bilder;
  return bildSpeicher;
}

function slugAusHref(href) {
  var treffer = String(href || "").match(/(?:^|[/?])produkt\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?/);
  return treffer ? treffer[1] : "";
}

function slugAusPfad() {
  return slugAusHref(location.pathname);
}

async function anmeldung() {
  try {
    var res = await fetch(wurzel() + "api/admin/me", {
      credentials: "same-origin",
      cache: "no-store",
      redirect: "manual",
      headers: { accept: "application/json" },
    });
    if (res.type === "opaqueredirect" || res.status === 0) return overlayNachMe(0, null);
    var daten = null;
    try { daten = await res.json(); } catch { daten = null; }
    return overlayNachMe(res.status, daten);
  } catch {
    return overlayNachMe(0, null);
  }
}

function modusAus() {
  aktiv = false;
  try { sessionStorage.removeItem(MODUS_KEY); } catch { /* Flag bleibt nur im Tab. */ }
  if (beobachter) beobachter.disconnect();
  if (leistenBeobachter) leistenBeobachter.disconnect();
  document.documentElement.classList.remove("amk-admin-an");
  document.documentElement.classList.remove("amk-admin-offen");
  document.documentElement.style.removeProperty("--amk-admin-h");
  document.querySelectorAll(".amk-admin-leiste, .amk-admin-drawer, .amk-admin-schleier, .amk-admin-edit, .amk-admin-hinweis, .amk-admin-toast, .amk-admin-dialog").forEach(function (knoten) {
    knoten.remove();
  });
  document.querySelectorAll(".amk-admin-geaendert").forEach(function (knoten) {
    knoten.classList.remove("amk-admin-geaendert");
  });
}

function stand(slug) {
  var produkt = katalog.get(slug) || {};
  var live = (lese(LIVE_KEY) || {})[slug] || {};
  var stufe = stufeLesen();
  var extra = (stufe.felder && stufe.felder[slug]) || {};
  var patch = (lese(ENTWURF_KEY) || {})[slug] || {};
  var basis = {
    status: live.status || produkt.status || "ausgeblendet",
    mieten: Object.prototype.hasOwnProperty.call(live, "mieten") ? live.mieten === true : produkt.mieten === true,
    kaufen: Object.prototype.hasOwnProperty.call(live, "kaufen") ? live.kaufen === true : produkt.kaufen === true,
    kategorie: live.kategorie || produkt.kategorie || "",
    unterkategorie: live.unterkategorie || produkt.unterkategorie || "",
    name: produkt.name || slug,
    kurzbeschreibung: produkt.kurzbeschreibung || "",
  };
  return { basis: basis, ist: Object.assign({}, basis, patch, extra) };
}

function unterListe(label) {
  var gruppe = taxonomie.find(function (eintrag) { return eintrag.label === label; });
  var namen = [];
  ((gruppe && gruppe.kategorien) || []).forEach(function (kategorie) {
    (kategorie.unter || []).forEach(function (name) {
      if (namen.indexOf(name) < 0) namen.push(name);
    });
  });
  return namen;
}

function adminMobil() {
  return window.matchMedia("(max-width: 720px)").matches;
}

function setzeVar(name, wert) {
  if (document.documentElement.style.getPropertyValue(name) === wert) return;
  document.documentElement.style.setProperty(name, wert);
}

function messeLeiste() {
  var leiste = document.querySelector(".amk-admin-leiste");
  if (!leiste) return;
  var mobil = adminMobil();
  var h = mobil && !leiste.querySelector(".amk-admin-fehler") ? 44 : Math.ceil(leiste.getBoundingClientRect().height);
  setzeVar("--amk-admin-h", h + "px");
  var tab = document.querySelector(".tabbar");
  if (tab && getComputedStyle(tab).display !== "none") {
    setzeVar("--h-tabbar", Math.ceil(tab.getBoundingClientRect().height) + "px");
  }
}

function lesbareZeilen() {
  var entwurf = lese(ENTWURF_KEY) || {};
  var stufe = stufeLesen();
  var zeilen = [];
  Object.keys(entwurf).forEach(function (slug) {
    var produkt = katalog.get(slug);
    var teile = Object.keys(entwurf[slug] || {});
    zeilen.push(((produkt && produkt.name) || slug) + ": " + (teile.join(", ") || "Angaben") + " geändert");
  });
  Object.keys(stufe.felder || {}).forEach(function (slug) {
    var produkt = katalog.get(slug);
    var namen = Object.keys(stufe.felder[slug]).filter(function (key) { return key !== "loesen"; });
    if (!namen.length) return;
    zeilen.push(((stufe.felder[slug].name) || (produkt && produkt.name) || slug) + ": " + namen.join(", ") + " geändert");
  });
  Object.keys(stufe.neu || {}).forEach(function (slug) {
    var titel = (stufe.neu[slug].felder && stufe.neu[slug].felder.name) || slug;
    zeilen.push(titel + ": neu angelegt");
  });
  if (stufe.taxonomie && stufe.taxonomie.aktionen && stufe.taxonomie.aktionen.length) {
    zeilen.push("Kategorien: " + stufe.taxonomie.aktionen.length + " Änderungen");
  }
  if (stufe.aktuelles) zeilen.push("Aktuelles: Einträge geändert");
  if (stufe.texte && Object.keys(stufe.texte).length) zeilen.push("Beschriftungen geändert");
  if (stufe.bilder && Object.keys(stufe.bilder).length) zeilen.push("Bilder geändert");
  return zeilen;
}

function overlayToast(text) {
  var alt = document.querySelector(".amk-admin-toast");
  if (alt) alt.remove();
  var knoten = document.createElement("p");
  knoten.className = "amk-admin-toast";
  knoten.setAttribute("role", "status");
  knoten.textContent = text;
  document.body.appendChild(knoten);
  window.setTimeout(function () { knoten.remove(); }, 5000);
}

function overlayFrage(opts) {
  return new Promise(function (resolve) {
    var dialog = document.createElement("dialog");
    dialog.className = "amk-admin-dialog";
    if (dialog.closedBy !== undefined) dialog.closedBy = "closerequest";
    var titel = document.createElement("h2");
    titel.textContent = opts.titel || "";
    var text = document.createElement("p");
    text.textContent = opts.text || "";
    var liste = document.createElement("ul");
    (opts.liste || []).forEach(function (zeile) {
      var li = document.createElement("li");
      li.textContent = zeile;
      liste.appendChild(li);
    });
    var fehler = document.createElement("p");
    fehler.hidden = true;
    var aktionen = document.createElement("div");
    aktionen.className = "amk-admin-dialog-aktionen";
    var abbruch = document.createElement("button");
    abbruch.type = "button";
    abbruch.textContent = "Abbrechen";
    var ok = document.createElement("button");
    ok.type = "button";
    ok.className = "amk-admin-prim";
    ok.textContent = opts.ok || "Bestätigen";
    var erledigt = false;
    function fertig(wert) {
      if (erledigt) return;
      erledigt = true;
      dialog.remove();
      resolve(wert);
    }
    abbruch.addEventListener("click", function () { dialog.close(); });
    ok.addEventListener("click", async function () {
      if (opts.beiOk) {
        ok.disabled = true;
        ok.textContent = opts.warte || "Bitte warten …";
        var wert = await opts.beiOk(fehler);
        ok.disabled = false;
        ok.textContent = opts.ok || "Bestätigen";
        if (wert === false) return;
        dialog.removeEventListener("close", beiClose);
        dialog.close();
        fertig(wert);
        return;
      }
      dialog.removeEventListener("close", beiClose);
      dialog.close();
      fertig(true);
    });
    function beiClose() { fertig(false); }
    dialog.addEventListener("close", beiClose);
    aktionen.append(abbruch, ok);
    dialog.append(titel, text, liste, fehler, aktionen);
    document.body.appendChild(dialog);
    dialog.showModal();
    abbruch.focus();
  });
}

function leisteZeichnen(name) {
  var alt = document.querySelector(".amk-admin-leiste");
  if (alt) alt.remove();
  var stufe = stufeLesen();
  var entwurf = lese(ENTWURF_KEY) || {};
  var zahl = zaehleAenderungen(entwurf, stufe);
  var leiste = document.createElement("div");
  leiste.className = "amk-admin-leiste";
  var punkt = document.createElement("span");
  punkt.className = "amk-admin-punkt";
  punkt.setAttribute("aria-hidden", "true");
  var kurz = document.createElement("span");
  kurz.className = "amk-admin-kurz";
  kurz.textContent = zahl.aenderungen + (zahl.aenderungen === 1 ? " Änderung" : " Änderungen");
  var text = document.createElement("p");
  text.className = "amk-admin-lang";
  text.textContent = "Admin-Modus aktiv (" + name + "). " + kurz.textContent + " im Entwurf.";
  var publiziere = document.createElement("button");
  publiziere.type = "button";
  publiziere.className = zahl.aenderungen ? "amk-admin-prim" : "amk-admin-ruhig amk-admin-bereit";
  publiziere.textContent = "Veröffentlichen";
  publiziere.disabled = zahl.aenderungen === 0;
  publiziere.addEventListener("click", function () { veroeffentlichen(name, publiziere); });
  var verwerfen = document.createElement("button");
  verwerfen.type = "button";
  verwerfen.className = "amk-admin-ruhig amk-admin-desktop";
  verwerfen.textContent = "Alle verwerfen";
  verwerfen.disabled = zahl.aenderungen === 0;
  verwerfen.addEventListener("click", function () { allesVerwerfen(name); });
  var heim = document.createElement("a");
  heim.className = "amk-admin-desktop";
  heim.href = wurzel() + "admin/";
  heim.textContent = "Schaltzentrale";
  var aus = document.createElement("button");
  aus.type = "button";
  aus.className = "amk-admin-ruhig amk-admin-desktop";
  aus.textContent = "Admin-Modus beenden";
  aus.addEventListener("click", modusAus);
  var mehr = document.createElement("button");
  mehr.type = "button";
  mehr.className = "amk-admin-mehr";
  mehr.textContent = "⋯";
  mehr.setAttribute("aria-label", "Weitere Aktionen");
  mehr.setAttribute("aria-expanded", "false");
  var menu = document.createElement("div");
  menu.className = "amk-admin-menu";
  menu.hidden = true;
  var heimMobil = document.createElement("a");
  heimMobil.href = wurzel() + "admin/";
  heimMobil.textContent = "Schaltzentrale";
  var ausMobil = document.createElement("button");
  ausMobil.type = "button";
  ausMobil.textContent = "Admin-Modus beenden";
  ausMobil.addEventListener("click", modusAus);
  menu.append(heimMobil, ausMobil);
  mehr.addEventListener("click", function (event) {
    event.preventDefault();
    event.stopPropagation();
    menu.hidden = !menu.hidden;
    mehr.setAttribute("aria-expanded", menu.hidden ? "false" : "true");
  });
  if (!menuGebunden) {
    menuGebunden = true;
    document.addEventListener("click", function (event) {
      var offen = document.querySelector(".amk-admin-menu");
      var knopfMehr = document.querySelector(".amk-admin-mehr");
      if (!offen || offen.hidden) return;
      if (knopfMehr && (event.target === knopfMehr || knopfMehr.contains(event.target))) return;
      if (offen.contains(event.target)) return;
      offen.hidden = true;
      if (knopfMehr) knopfMehr.setAttribute("aria-expanded", "false");
    });
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape" || document.querySelector("dialog[open]")) return;
      var offen = document.querySelector(".amk-admin-menu");
      var knopfMehr = document.querySelector(".amk-admin-mehr");
      if (!offen || offen.hidden) return;
      offen.hidden = true;
      if (knopfMehr) knopfMehr.setAttribute("aria-expanded", "false");
    });
  }
  leiste.append(punkt, kurz, text, publiziere, verwerfen, heim, aus, mehr, menu);
  document.body.appendChild(leiste);
  document.documentElement.classList.add("amk-admin-an");
  messeLeiste();
  if (window.ResizeObserver) {
    if (leistenBeobachter) leistenBeobachter.disconnect();
    leistenBeobachter = new ResizeObserver(messeLeiste);
    leistenBeobachter.observe(leiste);
  }
  if (!masseGebunden) {
    masseGebunden = true;
    window.addEventListener("resize", messeLeiste);
  }
}

function fehlerZeigen(text) {
  var leiste = document.querySelector(".amk-admin-leiste");
  if (!leiste) return;
  var alt = leiste.querySelector(".amk-admin-fehler");
  if (alt) alt.remove();
  if (!text) return;
  var p = document.createElement("p");
  p.className = "amk-admin-fehler";
  p.setAttribute("role", "alert");
  p.textContent = text;
  leiste.appendChild(p);
}

async function allesVerwerfen(name) {
  var zeilen = lesbareZeilen();
  if (!zeilen.length) return;
  var menge = zeilen.length === 1 ? "1 Änderung" : zeilen.length + " Änderungen";
  var ja = await overlayFrage({
    titel: menge + " wirklich verwerfen?",
    text: "Die gesammelten Änderungen gehen verloren.",
    ok: "Änderungen verwerfen",
  });
  if (!ja) return;
  schreibe(ENTWURF_KEY, {});
  stufeSchreiben({ felder: {}, neu: {}, taxonomie: null, aktuelles: null, texte: null });
  try { sessionStorage.removeItem(STUFE_KEY + "-bilder"); } catch { /* leer */ }
  leisteZeichnen(name);
  markiere();
  overlayToast("Änderungen verworfen");
}

async function veroeffentlichen(name, knopf) {
  var zeilen = lesbareZeilen();
  if (!zeilen.length) return;
  var bestaetigt = await overlayFrage({
    titel: "Veröffentlichen?",
    text: "Diese Änderungen gehen live.",
    liste: zeilen,
    ok: "Jetzt veröffentlichen",
    warte: "Wird veröffentlicht …",
    beiOk: async function (fehlerFeld) {
      var entwurf = lese(ENTWURF_KEY) || {};
      var stufe = stufeLesen();
      var body = entwurfBody(entwurf, stufe, "Admin-Modus");
      var res;
      try {
        res = await fetch(wurzel() + "api/admin/publish", {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          redirect: "manual",
          headers: { "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify(body),
        });
      } catch {
        fehlerFeld.hidden = false;
        fehlerFeld.textContent = "Keine Verbindung. Bitte später erneut versuchen.";
        return false;
      }
      var daten = {};
      try { daten = await res.json(); } catch { daten = {}; }
      if (!res.ok) {
        fehlerFeld.hidden = false;
        fehlerFeld.textContent = daten.fehler || "Veröffentlichen ist fehlgeschlagen.";
        return false;
      }
      return { entwurf: entwurf };
    },
  });
  if (!bestaetigt) return;
  var entwurf = bestaetigt.entwurf || lese(ENTWURF_KEY) || {};
  knopf.disabled = true;
  var live = lese(LIVE_KEY) || {};
  Object.keys(entwurf).forEach(function (slug) { live[slug] = Object.assign({}, live[slug] || {}, entwurf[slug]); });
  schreibe(LIVE_KEY, live);
  schreibe(ENTWURF_KEY, {});
  stufeSchreiben({ felder: {}, neu: {}, taxonomie: null, aktuelles: null, texte: null });
  try { sessionStorage.removeItem(STUFE_KEY + "-bilder"); } catch { /* leer */ }
  leisteZeichnen(name);
  markiere();
  fehlerZeigen("");
  overlayToast("Veröffentlicht – live in ca. 1 Minute");
}

function knopf(text, klasse, klick) {
  var el = document.createElement("button");
  el.type = "button";
  el.className = klasse || "amk-admin-edit";
  el.textContent = text;
  el.addEventListener("click", function (event) {
    event.preventDefault();
    event.stopPropagation();
    klick(event);
  });
  return el;
}

var produktUi = null;
var aktionUi = null;

function produktSteuerung() {
  if (produktUi) return produktUi;
  var dialog = document.getElementById("editor");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "editor";
    dialog.className = "editor";
    document.body.appendChild(dialog);
  }
  montiereProduktEditor(dialog);
  produktUi = erstelleProduktSteuerung({
    gruppen: function () { return taxonomie; },
    produkte: function () { return Array.from(katalog.values()); },
    neu: function () { return stufeLesen().neu; },
    alleFelder: function () { return stufeLesen().felder; },
    felder: function (slug) { return (stufeLesen().felder || {})[slug] || null; },
    bilder: bilderHolen,
    belegt: function (slug) { return katalog.has(slug); },
    bildUrl: bildUrl,
    lade: async function (slug) {
      try {
        var res = await fetch(wurzel() + "api/admin/produkt?slug=" + encodeURIComponent(slug), {
          credentials: "same-origin",
          cache: "no-store",
          redirect: "manual",
          headers: { accept: "application/json" },
        });
        if (!res.ok) return null;
        var daten = await res.json();
        return daten && daten.produkt ? daten.produkt : null;
      } catch {
        return null;
      }
    },
    kurz: function (slug) { return katalog.get(slug) || {}; },
    frage: overlayFrage,
    persist: function () {
      var stufe = stufeLesen();
      stufe.bilder = bilderHolen();
      stufeSchreiben(stufe);
    },
    speichern: function (payload) {
      var stufe = stufeLesen();
      stufe.bilder = bilderHolen();
      if (payload.neu) {
        stufe.neu[payload.slug] = { felder: payload.felder };
      } else if (payload.diff && Object.keys(payload.diff).length) {
        stufe.felder[payload.slug] = Object.assign({}, stufe.felder[payload.slug] || {}, payload.diff);
        var basis = stand(payload.slug).basis;
        var entwurf = lese(ENTWURF_KEY) || {};
        SCHNELL.forEach(function (key) {
          entwurf = setzeSchnell(entwurf, basis, payload.slug, key, payload.felder[key]);
        });
        schreibe(ENTWURF_KEY, entwurf);
      }
      stufeSchreiben(stufe);
      leisteZeichnen(nameAusLeiste());
      markiere();
      overlayToast("Im Entwurf gespeichert");
    },
  });
  return produktUi;
}

function aktionSteuerung() {
  if (aktionUi) return aktionUi;
  var dialog = document.getElementById("aktion-editor");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "aktion-editor";
    dialog.className = "editor";
    document.body.appendChild(dialog);
  }
  montiereAktionEditor(dialog);
  aktionUi = erstelleAktionSteuerung({
    bilder: bilderHolen,
    bildUrl: bildUrl,
    frage: overlayFrage,
    speichern: function (daten, bilder) {
      var stufe = stufeLesen();
      stufe.aktuelles = daten;
      if (bilder) Object.assign(bilderHolen(), bilder);
      stufe.bilder = bilderHolen();
      stufeSchreiben(stufe);
      leisteZeichnen(nameAusLeiste());
      markiere();
      overlayToast("Im Entwurf gespeichert");
    },
  });
  return aktionUi;
}

function oeffneProdukt(slug) {
  if (!katalog.get(slug)) {
    overlayToast("Dieses Produkt steht nicht im Admin-Katalog.");
    return;
  }
  produktSteuerung().oeffne(slug, false);
}

function oeffneAktion(karte) {
  var titel = ((karte.querySelector("h3") || {}).textContent || "").trim();
  var stufe = stufeLesen();
  var liste = stufe.aktuelles ? stufe.aktuelles.map(function (eintrag) { return Object.assign({}, eintrag); }) : aktionenLive.map(function (eintrag) { return Object.assign({}, eintrag); });
  var index = liste.findIndex(function (eintrag) { return eintrag && eintrag.titel === titel; });
  if (index < 0) {
    overlayToast("Diese Aktion steht nicht im Entwurf.");
    return;
  }
  aktionSteuerung().oeffne(liste, index, false);
}

function nameAusLeiste() {
  var text = document.querySelector(".amk-admin-leiste p");
  var treffer = text && text.textContent.match(/\((.+)\)/);
  return treffer ? treffer[1] : "";
}

function hinweis(ziel) {
  if (ziel.querySelector(":scope > .amk-admin-hinweis")) return;
  var span = document.createElement("span");
  span.className = "amk-admin-hinweis";
  span.textContent = "Im Entwurf geändert";
  ziel.appendChild(span);
}

function setzeKnopf(ziel, slug, inline) {
  if (!aktiv || !slug) return;
  var karte = ziel.classList.contains("pkarte");
  var schon = karte
    ? Boolean(ziel.querySelector(":scope > .amk-admin-fuss .amk-admin-edit"))
    : inline
      ? Boolean(ziel.nextElementSibling && ziel.nextElementSibling.classList.contains("amk-admin-edit"))
      : Boolean(ziel.querySelector(":scope > .amk-admin-edit"));
  if (!schon) {
    var el = knopf("Bearbeiten", inline ? "amk-admin-edit amk-admin-edit--inline" : "amk-admin-edit", function (event) {
      oeffneProdukt(slug);
    });
    if (karte) {
      var fuss = document.createElement("div");
      fuss.className = "amk-admin-fuss";
      var details = document.createElement("button");
      details.type = "button";
      details.className = "amk-admin-details";
      details.textContent = "Details ›";
      details.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        var link = ziel.querySelector("a.pkarte-link, a[href*='produkt/']");
        if (link) link.click();
      });
      fuss.append(el, details);
      ziel.appendChild(fuss);
    } else if (inline) ziel.insertAdjacentElement("afterend", el);
    else ziel.appendChild(el);
  }
  var an = imEntwurf(lese(ENTWURF_KEY) || {}, stufeLesen(), slug);
  ziel.classList.toggle("amk-admin-geaendert", an);
  if (an) hinweis(ziel);
  else {
    var alt = ziel.querySelector(":scope > .amk-admin-hinweis");
    if (alt) alt.remove();
  }
}

function setzeAktionKnopf(karte) {
  if (karte.querySelector(":scope > .amk-admin-edit")) return;
  karte.appendChild(knopf("Bearbeiten", "amk-admin-edit", function () { oeffneAktion(karte); }));
}

function setzeKategorienKnopf() {
  document.querySelectorAll("[data-kat-leiste]").forEach(function (leiste) {
    if (leiste.querySelector(":scope > .amk-admin-kat")) return;
    var link = document.createElement("a");
    link.className = "amk-admin-kat";
    link.href = wurzel() + "admin/#kategorien";
    link.textContent = "Kategorien anpassen";
    leiste.insertBefore(link, leiste.firstChild);
  });
}

function markiere() {
  if (!aktiv) return;
  BEARBEITEN.karten.forEach(function (selektor) {
    document.querySelectorAll(selektor).forEach(function (karte) {
      if (karte.closest("dialog")) return;
      if (karte.closest("[data-aktuelles]")) {
        setzeAktionKnopf(karte);
        return;
      }
      var slug = karte.getAttribute("data-slug") || "";
      if (!slug) {
        var link = karte.querySelector("a[href*='produkt/']");
        slug = slugAusHref(link && link.getAttribute("href"));
      }
      setzeKnopf(karte, slug, false);
    });
  });
  setzeKategorienKnopf();
  document.querySelectorAll(".produkt-panel-kopf").forEach(function (panel) {
    if (panel.querySelector(".amk-admin-edit")) return;
    var ziel = panel.querySelector("h2, h1");
    if (!ziel) {
      setzeKnopf(panel, slugAusPfad(), true);
      return;
    }
    var el = knopf("Bearbeiten", "amk-admin-edit amk-admin-edit--kopf", function () {
      oeffneProdukt(slugAusPfad());
    });
    panel.appendChild(el);
  });
  document.querySelectorAll(BEARBEITEN.detail).forEach(function (titel) {
    setzeKnopf(titel, slugAusPfad(), true);
  });
}

async function start(name) {
  try {
    var res = await fetch(wurzel() + "admin/katalog-index.json", { cache: "no-store" });
    var daten = await res.json();
    taxonomie = (daten.taxonomie && daten.taxonomie.gruppen) || [];
    (daten.produkte || []).forEach(function (produkt) { katalog.set(produkt.slug, produkt); });
    try {
      var aktionRes = await fetch(wurzel() + "data/aktuelles.json", { cache: "no-store" });
      var aktionDaten = await aktionRes.json();
      aktionenLive = Array.isArray(aktionDaten) ? aktionDaten : [];
    } catch { aktionenLive = []; }
  } catch {
    modusAus();
    return;
  }
  leisteZeichnen(name);
  markiere();
  var timer = 0;
  beobachter = new MutationObserver(function () {
    if (!aktiv) return;
    window.clearTimeout(timer);
    timer = window.setTimeout(markiere, 40);
  });
  beobachter.observe(document.body, { childList: true, subtree: true });
}

var session = await anmeldung();
if (!session.zeigen) modusAus();
else start(session.name);
