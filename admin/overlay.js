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
  document.documentElement.classList.remove("amk-admin-an");
  document.querySelectorAll(".amk-admin-leiste, .amk-admin-drawer, .amk-admin-schleier, .amk-admin-edit, .amk-admin-hinweis").forEach(function (knoten) {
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

function leisteZeichnen(name) {
  var alt = document.querySelector(".amk-admin-leiste");
  if (alt) alt.remove();
  var stufe = stufeLesen();
  var entwurf = lese(ENTWURF_KEY) || {};
  var zahl = zaehleAenderungen(entwurf, stufe);
  var leiste = document.createElement("div");
  leiste.className = "amk-admin-leiste";
  var text = document.createElement("p");
  text.textContent = "Admin-Modus aktiv (" + name + "). " + zahl.aenderungen + (zahl.aenderungen === 1 ? " Änderung" : " Änderungen") + " im Entwurf.";
  var publiziere = document.createElement("button");
  publiziere.type = "button";
  publiziere.className = "amk-admin-prim";
  publiziere.textContent = "Veröffentlichen";
  publiziere.disabled = zahl.aenderungen === 0;
  publiziere.addEventListener("click", function () { veroeffentlichen(name, publiziere); });
  var heim = document.createElement("a");
  heim.href = wurzel() + "admin/";
  heim.textContent = "Schaltzentrale";
  var aus = document.createElement("button");
  aus.type = "button";
  aus.className = "amk-admin-ruhig";
  aus.textContent = "Admin-Modus beenden";
  aus.addEventListener("click", modusAus);
  leiste.append(text, publiziere, heim, aus);
  document.body.appendChild(leiste);
  document.documentElement.classList.add("amk-admin-an");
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

async function veroeffentlichen(name, knopf) {
  var entwurf = lese(ENTWURF_KEY) || {};
  var stufe = stufeLesen();
  var body = entwurfBody(entwurf, stufe, "Admin-Modus");
  knopf.disabled = true;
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
    fehlerZeigen("Veröffentlichen ist hier nicht erreichbar.");
    knopf.disabled = false;
    return;
  }
  var daten = {};
  try { daten = await res.json(); } catch { daten = {}; }
  if (!res.ok) {
    fehlerZeigen(daten.fehler || "Veröffentlichen ist fehlgeschlagen.");
    knopf.disabled = false;
    return;
  }
  var live = lese(LIVE_KEY) || {};
  Object.keys(entwurf).forEach(function (slug) { live[slug] = Object.assign({}, live[slug] || {}, entwurf[slug]); });
  schreibe(LIVE_KEY, live);
  schreibe(ENTWURF_KEY, {});
  stufeSchreiben({ felder: {}, neu: {}, taxonomie: null, aktuelles: null, texte: null });
  try { sessionStorage.removeItem(STUFE_KEY + "-bilder"); } catch { /* leer */ }
  leisteZeichnen(name);
  markiere();
  fehlerZeigen("");
  var leiste = document.querySelector(".amk-admin-leiste p");
  if (leiste) leiste.textContent = "Veröffentlicht. Die Live-Seite zieht den Stand in etwa 30–60 Sekunden nach.";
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

function schublade(slug) {
  document.querySelectorAll(".amk-admin-drawer, .amk-admin-schleier").forEach(function (el) { el.remove(); });
  var produkt = katalog.get(slug);
  var schleier = document.createElement("div");
  schleier.className = "amk-admin-schleier";
  var drawer = document.createElement("aside");
  drawer.className = "amk-admin-drawer";
  drawer.setAttribute("role", "dialog");
  drawer.setAttribute("aria-modal", "true");
  drawer.setAttribute("aria-label", "Produkt bearbeiten");
  function zu() {
    drawer.remove();
    schleier.remove();
  }
  schleier.addEventListener("click", zu);
  if (!produkt) {
    drawer.appendChild(document.createElement("h2")).textContent = "Produkt";
    var fehlend = document.createElement("p");
    fehlend.textContent = "Dieses Produkt steht nicht im Admin-Katalog.";
    var link = document.createElement("a");
    link.href = wurzel() + "admin/";
    link.textContent = "Vollständig in Schaltzentrale öffnen";
    drawer.append(fehlend, link, knopf("Schließen", "", zu));
    document.body.append(schleier, drawer);
    return;
  }
  var ist = stand(slug).ist;
  var titel = document.createElement("h2");
  titel.textContent = ist.name || slug;
  var status = document.createElement("select");
  [["verfuegbar", "Sichtbar"], ["ausgeblendet", "Ausgeblendet"], ["verkauft", "Verkauft"], ["demnaechst", "Demnächst"]].forEach(function (paar) {
    var option = document.createElement("option");
    option.value = paar[0];
    option.textContent = paar[1];
    if (paar[0] === ist.status) option.selected = true;
    status.appendChild(option);
  });
  var mieten = knopf("Mieten", "", function () {
    var an = mieten.getAttribute("aria-pressed") !== "true";
    mieten.setAttribute("aria-pressed", an ? "true" : "false");
  });
  mieten.setAttribute("aria-pressed", ist.mieten ? "true" : "false");
  var kaufen = knopf("Kaufen", "", function () {
    var an = kaufen.getAttribute("aria-pressed") !== "true";
    kaufen.setAttribute("aria-pressed", an ? "true" : "false");
  });
  kaufen.setAttribute("aria-pressed", ist.kaufen ? "true" : "false");
  var schalter = document.createElement("div");
  schalter.className = "amk-admin-schalter";
  schalter.append(mieten, kaufen);
  var name = document.createElement("input");
  name.value = ist.name || "";
  name.maxLength = 160;
  name.setAttribute("aria-label", "Titel");
  var kurz = document.createElement("textarea");
  kurz.value = ist.kurzbeschreibung || "";
  kurz.rows = 3;
  kurz.maxLength = 400;
  kurz.setAttribute("aria-label", "Kurztext");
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
    if (Object.keys(extra).length) stufe.felder[slug] = extra;
    else delete stufe.felder[slug];
    stufeSchreiben(stufe);
    zu();
    leisteZeichnen(document.querySelector(".amk-admin-leiste p") ? nameAusLeiste() : "");
    markiere();
  });
  var schliessen = knopf("Schließen", "", zu);
  var aktionen = document.createElement("div");
  aktionen.className = "amk-admin-aktionen";
  aktionen.append(speichern, schliessen);
  drawer.append(
    titel,
    label("Sichtbar / Status", status),
    schalter,
    label("Titel", name),
    label("Kurztext", kurz),
    label("Kategorie", kat),
    label("Unterkategorie", unter),
    voll,
    meldung,
    aktionen,
  );
  document.body.append(schleier, drawer);
  status.focus();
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
  var schon = inline
    ? Boolean(ziel.nextElementSibling && ziel.nextElementSibling.classList.contains("amk-admin-edit"))
    : Boolean(ziel.querySelector(":scope > .amk-admin-edit"));
  if (!schon) {
    var el = knopf("Bearbeiten", inline ? "amk-admin-edit amk-admin-edit--inline" : "amk-admin-edit", function () {
      schublade(slug);
    });
    if (inline) ziel.insertAdjacentElement("afterend", el);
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
  BEARBEITEN.panels.forEach(function (selektor) {
    document.querySelectorAll(selektor).forEach(function (panel) {
      if (panel.querySelector(":scope > .amk-admin-edit")) return;
      if (selektor === ".produkt-panel-kopf") {
        setzeKnopf(panel, slugAusPfad(), false);
        return;
      }
      var el = knopf("Bearbeiten", "amk-admin-edit", function () {
        location.href = wurzel() + "admin/#kategorien";
      });
      panel.appendChild(el);
    });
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
