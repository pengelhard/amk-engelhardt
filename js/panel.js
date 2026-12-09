import { aktionOeffnen, aktionPop, naechsterSlug, slugAusPfad } from "../scripts/panel-kern.mjs";

var wurzel = new URL("../", import.meta.url);
var stand = { offen: false, slug: "", katalogUrl: "", url: "", fokus: null };
var katalog = null;
var reduziert = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var schmal = window.matchMedia("(max-width: 799px)");

function esc(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function prefix() {
  return wurzel.pathname;
}

function lade() {
  if (!katalog) {
    katalog = fetch(new URL("data/katalog.json", wurzel))
      .then(function (antwort) { return antwort.json(); })
      .then(function (liste) {
        var map = new Map();
        (liste || []).forEach(function (produkt) {
          if (produkt && produkt.slug) map.set(produkt.slug, produkt);
        });
        return map;
      });
  }
  return katalog;
}

function sichtbar(link) {
  if (!link || link.closest(".panel") || link.hasAttribute("data-panel-voll")) return false;
  if (link.closest("[hidden]")) return false;
  var stil = window.getComputedStyle(link);
  if (stil.display === "none" || stil.visibility === "hidden") return false;
  return link.getClientRects().length > 0;
}

function produktListe() {
  var slugs = [];
  var gesehen = {};
  document.querySelectorAll("a[href*='/produkt/']").forEach(function (link) {
    if (!sichtbar(link)) return;
    var slug = slugAusPfad(new URL(link.href, location.href).pathname);
    if (!slug || gesehen[slug]) return;
    gesehen[slug] = true;
    slugs.push(slug);
  });
  return slugs;
}

function feld(produkt, teil) {
  var specs = produkt.specs || [];
  for (var i = 0; i < specs.length; i += 1) {
    if (String(specs[i][0] || "").toLowerCase().indexOf(teil) !== -1) return specs[i][1] || "";
  }
  return "";
}

function masse(produkt) {
  var attr = produkt.attr || {};
  if (attr.breite && attr.hoehe) return attr.breite + " × " + attr.hoehe;
  return produkt.kicker || "";
}

function material(produkt) {
  var attr = produkt.attr || {};
  return attr.oberflaeche || feld(produkt, "material") || feld(produkt, "oberfl") || "";
}

function vorgang(produkt) {
  var welt = document.documentElement.getAttribute("data-welt") || "";
  var modi = produkt.modi || [];
  if (welt === "miete" && modi.indexOf("miete") !== -1) return "miete";
  if (welt === "kauf" && modi.indexOf("kauf") !== -1) return "kauf";
  if (modi.indexOf("kauf") !== -1) return "kauf";
  if (modi.indexOf("miete") !== -1) return "miete";
  return "kauf";
}

function bildAdresse(pfad) {
  if (!pfad) return "";
  if (/^https?:/.test(pfad)) return pfad;
  return new URL(pfad, wurzel).href;
}

var wurzelDialog = null;

function geruest() {
  if (wurzelDialog) return wurzelDialog;
  var huelle = document.createElement("div");
  huelle.className = "panel";
  huelle.innerHTML = ''
    + '<button type="button" class="panel-schleier" aria-label="Schließen"></button>'
    + '<div class="panel-blatt" role="dialog" aria-modal="true" aria-labelledby="panel-titel" tabindex="-1">'
    + '<div class="panel-griff" aria-hidden="true"></div>'
    + '<div class="panel-kopf">'
    + '<button type="button" class="panel-zurueck" aria-label="Vorheriges Produkt">‹</button>'
    + '<button type="button" class="panel-vor" aria-label="Nächstes Produkt">›</button>'
    + '<button type="button" class="panel-x" aria-label="Schließen">×</button>'
    + "</div>"
    + '<div class="panel-inhalt" id="panel-inhalt"></div>'
    + '<div class="panel-fuss">'
    + '<a class="btn btn-line panel-icon" data-panel-wa target="_blank" rel="noopener noreferrer" href="https://wa.me/4915114803644" aria-label="WhatsApp">WhatsApp</a>'
    + '<button type="button" class="btn" data-panel-anfrage>Zur Anfrage</button>'
    + '<a class="btn btn-line panel-icon" data-panel-tel href="tel:+499082921777" aria-label="Anrufen">Anrufen</a>'
    + '<a data-panel-voll class="panel-seite" href="">Volle Produktseite</a>'
    + "</div></div>";
  document.body.appendChild(huelle);
  wurzelDialog = huelle;
  huelle.querySelector(".panel-schleier").addEventListener("click", function () { schliessen(false); });
  huelle.querySelector(".panel-x").addEventListener("click", function () { schliessen(false); });
  huelle.querySelector(".panel-zurueck").addEventListener("click", function () { wechsel(-1); });
  huelle.querySelector(".panel-vor").addEventListener("click", function () { wechsel(1); });
  huelle.querySelector("[data-panel-anfrage]").addEventListener("click", anfragen);
  ziehe(huelle.querySelector(".panel-blatt"));
  return huelle;
}

function fuellen(produkt) {
  var box = document.getElementById("panel-inhalt");
  var bilder = produkt.bilder && produkt.bilder.length ? produkt.bilder : (produkt.bild ? [{ src: produkt.bild, alt: produkt.alt || produkt.name }] : []);
  var galerie = bilder.map(function (bild) {
    return '<img src="' + esc(bildAdresse(bild.small || bild.src)) + '" alt="' + esc(bild.alt || produkt.name || "") + '" width="' + esc(bild.w || 1200) + '" height="' + esc(bild.h || 675) + '" decoding="async">';
  }).join("");
  var badges = "";
  (produkt.modi || []).forEach(function (modus) {
    if (modus === "miete") badges += '<span class="badge badge--miete">Miete</span> ';
    if (modus === "kauf") badges += '<span class="badge badge--kauf">Kauf</span> ';
  });
  var zeilen = "";
  var masseText = masse(produkt);
  var gewicht = feld(produkt, "gewicht");
  var stoff = material(produkt);
  if (masseText) zeilen += "<div><dt>Maße</dt><dd>" + esc(masseText) + "</dd></div>";
  if (gewicht) zeilen += "<div><dt>Gewicht</dt><dd>" + esc(gewicht) + "</dd></div>";
  if (stoff) zeilen += "<div><dt>Material</dt><dd>" + esc(stoff) + "</dd></div>";
  var modi = produkt.modi || [];
  var beides = modi.indexOf("miete") !== -1 && modi.indexOf("kauf") !== -1;
  var modus = vorgang(produkt);
  stand.modus = modus;
  var schalter = "";
  if (beides) {
    schalter = '<div class="panel-modus" role="group" aria-label="Mieten oder Kaufen">'
      + '<button type="button" data-panel-modus="miete"' + (modus === "miete" ? ' aria-pressed="true"' : ' aria-pressed="false"') + ">Mieten</button>"
      + '<button type="button" data-panel-modus="kauf"' + (modus === "kauf" ? ' aria-pressed="true"' : ' aria-pressed="false"') + ">Kaufen</button>"
      + "</div>";
  }
  box.innerHTML = ''
    + '<div class="panel-galerie">' + galerie + "</div>"
    + '<h2 id="panel-titel">' + esc(produkt.name || "") + "</h2>"
    + schalter
    + '<p class="badges">' + badges + "</p>"
    + '<p class="panel-preis">Preis auf Anfrage</p>'
    + (zeilen ? '<dl class="panel-daten">' + zeilen + "</dl>" : "");
  box.querySelectorAll("[data-panel-modus]").forEach(function (knopf) {
    knopf.addEventListener("click", function () {
      stand.modus = knopf.getAttribute("data-panel-modus") === "miete" ? "miete" : "kauf";
      box.querySelectorAll("[data-panel-modus]").forEach(function (el) {
        el.setAttribute("aria-pressed", el === knopf ? "true" : "false");
      });
      whatsapp(produkt);
    });
  });
  whatsapp(produkt);
  var voll = wurzelDialog.querySelector("[data-panel-voll]");
  voll.href = new URL(produktPfadLokal(produkt.slug), location.href).href;
  voll.setAttribute("data-slug", produkt.slug);
}

function produktPfadLokal(slug) {
  var pfad = prefix();
  if (pfad.charAt(pfad.length - 1) !== "/") pfad += "/";
  return pfad + "produkt/" + encodeURIComponent(slug) + "/";
}

function blaettern(streifen, richtung) {
  if (!streifen) return;
  streifen.scrollBy({ left: richtung * streifen.clientWidth, behavior: reduziert ? "auto" : "smooth" });
}

function whatsapp(produkt) {
  var link = wurzelDialog && wurzelDialog.querySelector("[data-panel-wa]");
  if (!link) return;
  var name = produkt && produkt.name ? produkt.name : "";
  var text = name
    ? "Guten Tag, ich habe eine Frage zu: " + name
    : "Guten Tag, ich habe eine Frage an AMK Engelhardt.";
  link.href = "https://wa.me/4915114803644?text=" + encodeURIComponent(text);
}

function schale() {
  var huelle = geruest();
  huelle.classList.add("ist-offen");
  huelle.classList.add("ist-voll");
  document.documentElement.classList.add("panel-offen");
  var blatt = huelle.querySelector(".panel-blatt");
  if (blatt && document.activeElement !== blatt) blatt.focus();
  return huelle;
}

var unterwegs = false;
function oeffne(slug, ausloeser) {
  if (unterwegs) return;
  unterwegs = true;
  lade().then(function (map) {
    if (!map.has(slug)) {
      window.location.assign(new URL(linkOderPfad(slug, ausloeser), location.href).href);
      return;
    }
    var entscheid = aktionOeffnen({
      offen: stand.offen,
      url: location.pathname + location.search,
      katalogUrl: stand.katalogUrl,
      fokus: ausloeser || stand.fokus
    }, slug, prefix());
    stand.offen = true;
    stand.slug = slug;
    stand.katalogUrl = entscheid.katalogUrl;
    stand.fokus = entscheid.fokus;
    var status = { panel: true, slug: slug, katalog: entscheid.katalogUrl };
    if (entscheid.historie === "push") history.pushState(status, "", entscheid.url);
    else history.replaceState(status, "", entscheid.url);
    schale();
    fuellen(map.get(slug));
  }).catch(function () {
    if (ausloeser && ausloeser.href) window.location.assign(ausloeser.href);
  }).then(function () {
    unterwegs = false;
  });
}

function linkOderPfad(slug, ausloeser) {
  if (ausloeser && ausloeser.getAttribute) return ausloeser.getAttribute("href") || produktPfadLokal(slug);
  return produktPfadLokal(slug);
}

function schliessen(ausHistorie) {
  if (!stand.offen) return;
  var zu = aktionPop(stand);
  stand.offen = false;
  stand.slug = "";
  var huelle = geruest();
  huelle.classList.remove("ist-offen");
  huelle.classList.remove("ist-voll");
  document.documentElement.classList.remove("panel-offen");
  var blatt = huelle.querySelector(".panel-blatt");
  if (blatt) blatt.style.transform = "";
  if (zu.fokus && typeof zu.fokus.focus === "function") zu.fokus.focus();
  if (!ausHistorie) history.back();
}

function wechsel(richtung) {
  if (!stand.offen) return;
  var liste = produktListe();
  if (liste.indexOf(stand.slug) === -1) liste.unshift(stand.slug);
  var slug = naechsterSlug(liste, stand.slug, richtung);
  if (slug === stand.slug) return;
  oeffne(slug, stand.fokus);
}

function anfragen() {
  if (!window.AMK_WUNSCH || typeof window.AMK_WUNSCH.add !== "function") return;
  lade().then(function (map) {
    var produkt = map.get(stand.slug);
    if (!produkt) return;
    var art = stand.modus || vorgang(produkt);
    window.AMK_WUNSCH.add({
      id: art + ":" + produkt.slug,
      name: produkt.name || produkt.slug,
      qty: 1,
      bild: produkt.bild || "",
      kat: produkt.kat || ""
    });
    var hinweis = document.getElementById("panel-toast");
    if (!hinweis) {
      hinweis = document.createElement("p");
      hinweis.id = "panel-toast";
      hinweis.className = "panel-toast";
      hinweis.setAttribute("role", "status");
      document.body.appendChild(hinweis);
    }
    hinweis.textContent = "Zur Anfrage hinzugefügt · Anfrage ansehen";
    hinweis.hidden = false;
    window.setTimeout(function () { hinweis.hidden = true; }, 3000);
  });
}

function ziehe(blatt) {
  var startY = 0;
  var aktiv = false;
  blatt.addEventListener("pointerdown", function (event) {
    if (!schmal.matches || !stand.offen) return;
    if (!event.target.closest(".panel-griff, .panel-kopf")) return;
    aktiv = true;
    startY = event.clientY;
    blatt.setPointerCapture(event.pointerId);
  });
  blatt.addEventListener("pointermove", function (event) {
    if (!aktiv) return;
    var delta = Math.max(0, event.clientY - startY);
    blatt.style.transform = "translateY(" + delta + "px)";
  });
  function los(event) {
    if (!aktiv) return;
    aktiv = false;
    var delta = event.clientY - startY;
    blatt.style.transform = "";
    if (delta > 70) schliessen(false);
    else if (delta < -40) blatt.closest(".panel").classList.add("ist-voll");
  }
  blatt.addEventListener("pointerup", los);
  blatt.addEventListener("pointercancel", los);
}

function falle(event) {
  var blatt = document.querySelector(".panel-blatt");
  if (!blatt) return;
  var knoten = blatt.querySelectorAll("a[href], button, input, select, textarea, [tabindex]");
  var liste = Array.prototype.filter.call(knoten, function (el) {
    return !el.disabled && el.getAttribute("aria-hidden") !== "true" && el.getClientRects().length > 0;
  });
  if (!liste.length) return;
  var erste = liste[0];
  var letzte = liste[liste.length - 1];
  if (event.shiftKey && document.activeElement === erste) {
    event.preventDefault();
    letzte.focus();
  } else if (!event.shiftKey && document.activeElement === letzte) {
    event.preventDefault();
    erste.focus();
  }
}

document.addEventListener("click", function (event) {
  var link = event.target && event.target.closest ? event.target.closest("a[href]") : null;
  if (!link || link.hasAttribute("data-panel-voll")) return;
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (link.target === "_blank") return;
  var adresse = new URL(link.href, location.href);
  if (adresse.origin !== location.origin) return;
  var slug = slugAusPfad(adresse.pathname);
  if (!slug) return;
  if (!stand.offen && slugAusPfad(location.pathname)) return;
  event.preventDefault();
  oeffne(slug, link);
}, true);

window.addEventListener("popstate", function () {
  if (!stand.offen) return;
  schliessen(true);
});

document.addEventListener("keydown", function (event) {
  if (!stand.offen) return;
  if (event.key === "Escape") {
    event.preventDefault();
    schliessen(false);
    return;
  }
  var feldAktiv = event.target && (event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA");
  if (!feldAktiv && event.key === "ArrowRight") {
    event.preventDefault();
    wechsel(1);
  } else if (!feldAktiv && event.key === "ArrowLeft") {
    event.preventDefault();
    wechsel(-1);
  } else if (event.key === "Tab") {
    falle(event);
  }
});

if (document.querySelector("link[href*='css/panel.css']") == null) {
  var stil = document.createElement("link");
  stil.rel = "stylesheet";
  stil.href = new URL("css/panel.css", wurzel).href;
  document.head.appendChild(stil);
}
