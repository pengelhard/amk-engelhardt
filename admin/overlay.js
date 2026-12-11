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

var katalog = new Map();
var taxonomie = [];
var aktiv = true;
var beobachter = null;
var leistenBeobachter = null;
var masseGebunden = false;

function wurzel() {
  var tag = document.querySelector("script[src*='assets/shell.']");
  if (!tag) return "/";
  return tag.src.replace(/assets\/shell\.[^/?#]+\.js(?:[?#].*)?$/, "");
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
  mehr.addEventListener("click", function () {
    menu.hidden = !menu.hidden;
    mehr.setAttribute("aria-expanded", menu.hidden ? "false" : "true");
  });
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

function schublade(slug, ausloeser) {
  document.querySelectorAll(".amk-admin-drawer").forEach(function (el) { el.remove(); });
  var produkt = katalog.get(slug);
  var drawer = document.createElement("dialog");
  drawer.className = "amk-admin-drawer";
  drawer.setAttribute("aria-label", "Produkt bearbeiten");
  var aus = ausloeser && ausloeser.focus ? ausloeser : document.activeElement;
  function zu() {
    document.documentElement.classList.remove("amk-admin-offen");
    if (drawer.open) drawer.close();
    drawer.remove();
    if (aus && aus.focus) aus.focus();
  }
  drawer.addEventListener("cancel", function (event) {
    event.preventDefault();
    zu();
  });
  drawer.addEventListener("click", function (event) {
    var rect = drawer.getBoundingClientRect();
    var innen = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
    if (!innen) zu();
  });
  if (!produkt) {
    drawer.appendChild(document.createElement("h2")).textContent = "Produkt";
    var fehlend = document.createElement("p");
    fehlend.textContent = "Dieses Produkt steht nicht im Admin-Katalog.";
    var link = document.createElement("a");
    link.href = wurzel() + "admin/";
    link.className = "amk-admin-voll";
    link.textContent = "Vollständig in Schaltzentrale öffnen";
    drawer.append(fehlend, link, knopf("Schließen", "", zu));
    document.body.appendChild(drawer);
    document.documentElement.classList.add("amk-admin-offen");
    drawer.showModal();
    return;
  }
  var ist = stand(slug).ist;
  var titel = document.createElement("h2");
  titel.textContent = ist.name || slug;
  var kopf = document.createElement("div");
  kopf.className = "amk-admin-kopf";
  kopf.appendChild(titel);
  var status = document.createElement("select");
  [["verfuegbar", "Sichtbar"], ["ausgeblendet", "Ausgeblendet"], ["verkauft", "Verkauft"], ["demnaechst", "Demnächst"]].forEach(function (paar) {
    var option = document.createElement("option");
    option.value = paar[0];
    option.textContent = paar[1];
    if (paar[0] === ist.status) option.selected = true;
    status.appendChild(option);
  });
  var mieten = knopf("Mieten", "schalt", function () {
    var an = mieten.getAttribute("aria-pressed") !== "true";
    mieten.setAttribute("aria-pressed", an ? "true" : "false");
    mieten.classList.toggle("ist-an", an);
  });
  mieten.setAttribute("aria-pressed", ist.mieten ? "true" : "false");
  mieten.classList.toggle("ist-an", ist.mieten === true);
  var kaufen = knopf("Kaufen", "schalt ist-kauf", function () {
    var an = kaufen.getAttribute("aria-pressed") !== "true";
    kaufen.setAttribute("aria-pressed", an ? "true" : "false");
    kaufen.classList.toggle("ist-an", an);
  });
  kaufen.setAttribute("aria-pressed", ist.kaufen ? "true" : "false");
  kaufen.classList.toggle("ist-an", ist.kaufen === true);
  var schalter = document.createElement("div");
  schalter.className = "schalter welt-gruppe";
  schalter.setAttribute("role", "group");
  schalter.setAttribute("aria-labelledby", "drawer-welt");
  var welt = document.createElement("span");
  welt.id = "drawer-welt";
  welt.textContent = "Verfügbar für";
  schalter.append(welt, mieten, kaufen);
  var name = document.createElement("input");
  name.value = ist.name || "";
  name.maxLength = 160;
  name.setAttribute("aria-label", "Titel");
  var kurz = document.createElement("textarea");
  kurz.value = ist.kurzbeschreibung || "";
  kurz.rows = 3;
  kurz.maxLength = 400;
  kurz.setAttribute("aria-label", "Kurztext");
  var beschreibung = document.createElement("textarea");
  beschreibung.value = ist.beschreibung || "";
  beschreibung.rows = 4;
  beschreibung.maxLength = 8000;
  var beschreibungStart = beschreibung.value;
  beschreibung.setAttribute("aria-label", "Beschreibung");
  var kat = document.createElement("select");
  kat.setAttribute("aria-label", "Kategorie");
  taxonomie.forEach(function (gruppe) {
    var option = document.createElement("option");
    option.value = gruppe.label;
    option.textContent = gruppe.label;
    if (gruppe.label === ist.kategorie) option.selected = true;
    kat.appendChild(option);
  });
  var unter = document.createElement("select");
  unter.setAttribute("aria-label", "Unterkategorie");
  function fuelleUnter() {
    var wert = unter.value || ist.unterkategorie;
    unter.replaceChildren();
    unterListe(kat.value).forEach(function (eintrag) {
      var option = document.createElement("option");
      option.value = eintrag;
      option.textContent = eintrag;
      if (eintrag === wert) option.selected = true;
      unter.appendChild(option);
    });
  }
  kat.addEventListener("change", fuelleUnter);
  fuelleUnter();
  function label(text, feld) {
    var lab = document.createElement("label");
    lab.append(document.createTextNode(text), feld);
    return lab;
  }
  var voll = document.createElement("a");
  voll.className = "amk-admin-voll";
  voll.href = wurzel() + "admin/#produkt-" + slug;
  voll.textContent = "Vollständig in Schaltzentrale öffnen";
  var meldung = document.createElement("p");
  meldung.setAttribute("role", "alert");
  var speichern = knopf("In den Entwurf", "amk-admin-prim", function () {
    var basis = stand(slug).basis;
    var entwurf = lese(ENTWURF_KEY) || {};
    var werte = {
      status: status.value,
      mieten: mieten.getAttribute("aria-pressed") === "true",
      kaufen: kaufen.getAttribute("aria-pressed") === "true",
      kategorie: kat.value,
      unterkategorie: unter.value,
    };
    if (werte.status === "verfuegbar" && !werte.mieten && !werte.kaufen) {
      meldung.textContent = "Ein sichtbares Produkt braucht mindestens Mieten oder Kaufen.";
      return;
    }
    SCHNELL.forEach(function (key) { entwurf = setzeSchnell(entwurf, basis, slug, key, werte[key]); });
    schreibe(ENTWURF_KEY, entwurf);
    var stufe = stufeLesen();
    var extra = Object.assign({}, stufe.felder[slug] || {});
    if (name.value.trim() === basis.name) delete extra.name;
    else extra.name = name.value.trim();
    if (kurz.value.trim() === basis.kurzbeschreibung) delete extra.kurzbeschreibung;
    else extra.kurzbeschreibung = kurz.value.trim();
    if (beschreibung.value !== beschreibungStart) extra.beschreibung = beschreibung.value.trim();
    if (Object.keys(extra).length) stufe.felder[slug] = extra;
    else delete stufe.felder[slug];
    stufeSchreiben(stufe);
    document.querySelectorAll(".pkarte, article.tile").forEach(function (karte) {
      var linkKarte = karte.querySelector("a[href*='produkt/']");
      var treffer = slugAusHref(linkKarte && linkKarte.getAttribute("href"));
      if (treffer !== slug && karte.getAttribute("data-slug") !== slug) return;
      var h3 = karte.querySelector("h3");
      if (h3 && name.value.trim()) h3.textContent = name.value.trim();
      var teaser = karte.querySelector(".pkarte-teaser");
      if (teaser) teaser.textContent = kurz.value.trim();
    });
    zu();
    leisteZeichnen(nameAusLeiste());
    markiere();
    overlayToast("Im Entwurf gespeichert");
  });
  var schliessen = knopf("Schließen", "", zu);
  var aktionen = document.createElement("div");
  aktionen.className = "amk-admin-aktionen";
  aktionen.append(speichern, schliessen);
  function feldset(legend) {
    var satz = document.createElement("fieldset");
    satz.className = "amk-admin-feld";
    var nameLegende = document.createElement("legend");
    nameLegende.textContent = legend;
    satz.appendChild(nameLegende);
    return satz;
  }
  var grund = feldset("Grunddaten");
  grund.append(label("Titel", name), label("Kurztext", kurz), label("Beschreibung", beschreibung));
  var einordnung = feldset("Einordnung und Status");
  einordnung.append(label("Status", status), schalter, label("Kategorie", kat), label("Unterkategorie", unter), voll, meldung);
  var scroll = document.createElement("div");
  scroll.className = "amk-admin-scroll";
  scroll.append(grund, einordnung);
  var huelle = document.createElement("div");
  huelle.className = "amk-admin-innen";
  huelle.append(kopf, scroll, aktionen);
  drawer.appendChild(huelle);
  document.body.appendChild(drawer);
  document.documentElement.classList.add("amk-admin-offen");
  drawer.showModal();
  name.focus();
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
      schublade(slug, event.currentTarget);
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

function nebenTitel(titel, text, klick) {
  if (!titel || titel.parentElement.classList.contains("amk-admin-titelzeile")) return;
  var zeile = document.createElement("div");
  zeile.className = "amk-admin-titelzeile";
  titel.replaceWith(zeile);
  zeile.appendChild(titel);
  zeile.appendChild(knopf(text, "amk-admin-edit", klick));
}

function markiere() {
  if (!aktiv) return;
  BEARBEITEN.karten.forEach(function (selektor) {
    document.querySelectorAll(selektor).forEach(function (karte) {
      var slug = karte.getAttribute("data-slug") || "";
      if (!slug) {
        var link = karte.querySelector("a[href*='produkt/']");
        slug = slugAusHref(link && link.getAttribute("href"));
      }
      setzeKnopf(karte, slug, false);
    });
  });
  document.querySelectorAll(".katalog-abschnitt .katalog-abschnitt-titel").forEach(function (titel) {
    nebenTitel(titel, "Kategorien bearbeiten", function () {
      location.href = wurzel() + "admin/#kategorien";
    });
  });
  if (document.querySelector("[data-kat-kacheln]")) {
    var h1 = document.querySelector("h1");
    nebenTitel(h1, "Kategorien bearbeiten", function () {
      location.href = wurzel() + "admin/#kategorien";
    });
  }
  document.querySelectorAll(".produkt-panel-kopf").forEach(function (panel) {
    if (panel.querySelector(".amk-admin-edit")) return;
    var ziel = panel.querySelector("h2, h1");
    if (!ziel) {
      setzeKnopf(panel, slugAusPfad(), true);
      return;
    }
    var el = knopf("Bearbeiten", "amk-admin-edit amk-admin-edit--kopf", function (event) {
      schublade(slugAusPfad(), event.currentTarget);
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
