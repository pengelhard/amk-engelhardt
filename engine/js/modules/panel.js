import { aktionOeffnen, aktionPop, naechsterSlug, navigationsSlugs, slugAusPfad, wischRichtung, wischZielErlaubt } from "./panel-state.mjs";
import { istPaket } from "./feld-paket.mjs";

(function () {
  function site() { return window.SITE || {}; }
  function texte(key) { return (site().texte || {})[key] || ""; }
  function esc(wert) {
    return String(wert ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function wurzelJetzt() {
    var knoten = document.querySelector("[data-root]");
    if (knoten) return new URL(knoten.getAttribute("data-root") || "./", location.href);
    var pfad = location.pathname || "/";
    var at = pfad.indexOf("/produkt/");
    if (at >= 0) return new URL(pfad.slice(0, at + 1), location.origin);
    return new URL("./", location.href);
  }
  var seitenwurzel = wurzelJetzt();
  function wurzel() { return seitenwurzel; }
  function prefixPfad() {
    var pfad = wurzel().pathname;
    return pfad.endsWith("/") ? pfad : pfad + "/";
  }

  var stand = { offen: false, slug: "", katalogUrl: "", fokus: null, modus: "", folge: null, karte: new Map() };
  var dialog = null;
  var reduziert = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function lade() {
    if (stand.karte.size) return Promise.resolve(stand.karte);
    return fetch(new URL("data/catalog.json", wurzel()).href)
      .then(function (antwort) { return antwort.json(); })
      .then(function (json) {
        (json.produkte || []).forEach(function (produkt) { stand.karte.set(produkt.slug, produkt); });
        return stand.karte;
      });
  }

  function geruest() {
    if (dialog) return dialog;
    var huelle = document.createElement("div");
    huelle.className = "produkt-panel";
    huelle.innerHTML = '<button type="button" class="produkt-panel-schleier" aria-label="' + esc(texte("schliessen") || "") + '"></button>'
      + '<div class="produkt-panel-blatt" role="dialog" aria-modal="true" aria-labelledby="panel-titel" tabindex="-1">'
      + '<div class="produkt-panel-kopf"><div class="produkt-panel-pfeile"><button type="button" class="btn btn-line" data-zurueck aria-label="' + esc(texte("vorheriges") || "") + '">‹</button>'
      + '<button type="button" class="btn btn-line" data-vor aria-label="' + esc(texte("naechstes") || "") + '">›</button></div>'
      + '<h2 id="panel-titel" class="produkt-panel-kopf-titel"></h2>'
      + '<button type="button" class="btn btn-line" data-zu aria-label="' + esc(texte("schliessen") || "") + '">×</button></div>'
      + '<div class="produkt-panel-scroll" data-scroll></div>'
      + '<button type="button" class="produkt-panel-sprung" data-mengen-sprung hidden>Menge wählen ↓</button>'
      + '<div class="produkt-panel-fuss" data-fuss></div></div>';
    document.body.appendChild(huelle);
    dialog = huelle;
    huelle.querySelector(".produkt-panel-schleier").addEventListener("click", function () { schliessen(false); });
    huelle.querySelector("[data-zu]").addEventListener("click", function () { schliessen(false); });
    huelle.querySelector("[data-zurueck]").addEventListener("click", function () { wechsel(-1); });
    huelle.querySelector("[data-vor]").addEventListener("click", function () { wechsel(1); });
    var blatt = huelle.querySelector(".produkt-panel-blatt");
    ziehe(blatt);
    bindeSprung(huelle);
    bindeWisch(blatt);
    return huelle;
  }

  function hrefsIn(knoten) {
    var adressen = [];
    if (!knoten) return adressen;
    knoten.querySelectorAll("a[href]").forEach(function (link) {
      adressen.push(link.getAttribute("href") || "");
    });
    return adressen;
  }

  function liste() {
    var bekannt = stand.karte.size ? stand.karte : null;
    var slugs = stand.folge
      ? stand.folge.filter(function (slug) { return !bekannt || bekannt.has(slug); })
      : navigationsSlugs(
        Array.prototype.map.call(document.querySelectorAll("[data-katalog] a[href]"), function (link) {
          return link.getAttribute("href") || "";
        }),
        location.href,
        bekannt
      );
    if (stand.slug && slugs.indexOf(stand.slug) < 0 && (!bekannt || bekannt.has(stand.slug))) slugs.unshift(stand.slug);
    return slugs;
  }

  function zeigePfeile() {
    var box = dialog;
    if (!box) return;
    var pfeile = box.querySelector(".produkt-panel-pfeile");
    if (!pfeile) return;
    pfeile.hidden = liste().length <= 1;
  }

  function fett(text) {
    return text.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
  }

  function beschreibung(text) {
    return String(text || "").split(/\n\n+/).filter(Boolean).map(function (teil) {
      var zeilen = teil.split("\n").map(function (zeile) { return zeile.trim(); }).filter(Boolean);
      if (zeilen.length && zeilen.every(function (zeile) { return /^[-*] /.test(zeile); })) {
        return "<ul>" + zeilen.map(function (zeile) {
          return "<li>" + fett(esc(zeile.replace(/^[-*] /, ""))) + "</li>";
        }).join("") + "</ul>";
      }
      return "<p>" + fett(esc(teil.trim())) + "</p>";
    }).join("");
  }

  function modiVon(produkt) {
    var liste = (produkt && produkt.modi) || [];
    var reihe = [];
    if (liste.indexOf("miete") >= 0) reihe.push("miete");
    if (liste.indexOf("kauf") >= 0) reihe.push("kauf");
    return reihe.length ? reihe : ["kauf"];
  }

  function wunschWelt(produkt) {
    var modi = modiVon(produkt);
    var wunsch = stand.modus || new URLSearchParams(location.search).get("modus") || "";
    if (wunsch !== "miete" && wunsch !== "kauf") {
      var seite = document.documentElement.getAttribute("data-welt") || "";
      wunsch = seite === "miete" || seite === "kauf" ? seite : "";
    }
    if (modi.indexOf(wunsch) < 0) wunsch = modi[0];
    return wunsch;
  }

  function sperre(an) {
    var html = document.documentElement;
    if (an) {
      if (!html.classList.contains("panel-offen")) {
        var breite = window.innerWidth - html.clientWidth;
        html.style.setProperty("--panel-sperre", (breite > 0 ? breite : 0) + "px");
      }
      html.classList.add("panel-offen");
      return;
    }
    html.classList.remove("panel-offen");
    html.style.removeProperty("--panel-sperre");
  }

  function galerieHtml(produkt) {
    var bilder = produkt.bilder && produkt.bilder.length ? produkt.bilder : (produkt.bild ? [{ src: produkt.bild, alt: produkt.alt || produkt.name }] : []);
    var galerie = bilder.map(function (bild) {
      var src = bild.src || bild.pfad || "";
      var adresse = src ? new URL(src, wurzel()).href : "";
      return '<img src="' + esc(adresse) + '" alt="' + esc(bild.alt || produkt.name || "") + '" width="640" height="480" decoding="async">';
    }).join("");
    var eins = bilder.length < 2;
    var punkte = eins ? "" : '<div class="galerie-punkte">' + bilder.map(function (_, i) {
      return '<button type="button" class="galerie-punkt" data-galerie-punkt="' + i + '" aria-label="Bild ' + (i + 1) + '"></button>';
    }).join("") + "</div>";
    var pfeile = eins ? "" : '<button type="button" class="galerie-pfeil galerie-pfeil--zurueck" data-galerie-zurueck aria-label="Vorheriges Bild">‹</button>'
      + '<button type="button" class="galerie-pfeil galerie-pfeil--vor" data-galerie-vor aria-label="Nächstes Bild">›</button>'
      + punkte
      + '<p class="galerie-stand" data-galerie-stand>1 / ' + bilder.length + "</p>";
    return '<div class="produkt-panel-buehne">'
      + '<div class="produkt-panel-galerie" data-galerie' + (eins ? ' data-eins="ja"' : "") + ">" + galerie + "</div>"
      + pfeile + "</div>";
  }

  function galerieBind(scroll) {
    var band = scroll.querySelector("[data-galerie]");
    if (!band || band.hasAttribute("data-eins")) return;
    var bilder = band.querySelectorAll("img");
    if (bilder.length < 2) return;
    var zurueck = scroll.querySelector("[data-galerie-zurueck]");
    var vor = scroll.querySelector("[data-galerie-vor]");
    var stand = scroll.querySelector("[data-galerie-stand]");
    function schritt() {
      var luecke = parseFloat(getComputedStyle(band).columnGap) || 0;
      return (band.clientWidth || 1) + luecke;
    }
    function index() {
      return Math.max(0, Math.min(bilder.length - 1, Math.round(band.scrollLeft / schritt())));
    }
    function malen() {
      var bei = index();
      if (stand) stand.textContent = (bei + 1) + " / " + bilder.length;
      if (zurueck) zurueck.disabled = bei <= 0;
      if (vor) vor.disabled = bei >= bilder.length - 1;
      scroll.querySelectorAll("[data-galerie-punkt]").forEach(function (punkt, i) {
        var an = i === bei;
        punkt.classList.toggle("ist-an", an);
        if (an) punkt.setAttribute("aria-current", "true");
        else punkt.removeAttribute("aria-current");
      });
    }
    function geh(richtung) {
      var ziel = Math.max(0, Math.min(bilder.length - 1, index() + richtung));
      band.scrollTo({ left: ziel * schritt(), behavior: reduziert ? "auto" : "smooth" });
    }
    if (zurueck) zurueck.addEventListener("click", function () { geh(-1); });
    if (vor) vor.addEventListener("click", function () { geh(1); });
    scroll.querySelectorAll("[data-galerie-punkt]").forEach(function (punkt) {
      punkt.addEventListener("click", function () {
        var ziel = Number(punkt.getAttribute("data-galerie-punkt")) || 0;
        band.scrollTo({ left: ziel * schritt(), behavior: reduziert ? "auto" : "smooth" });
      });
    });
    band.addEventListener("scroll", malen, { passive: true });
    malen();
  }

  function fuellen(produkt) {
    var box = geruest();
    var scroll = box.querySelector("[data-scroll]");
    var fuss = box.querySelector("[data-fuss]");
    var titel = box.querySelector("#panel-titel");
    if (titel) titel.textContent = produkt.name || "";
    var welt = wunschWelt(produkt);
    var miete = welt === "miete";
    var kontext = '<p class="badge produkt-panel-kontext ' + (miete ? "badge--miete" : "badge--kauf") + '" data-kontext>'
      + esc(miete ? (texte("mieten") || "Mieten") : (texte("kaufen") || "Kaufen")) + "</p>";
    var nummer = produkt.nr
      ? '<p class="produkt-panel-nr">' + esc((texte("artikelNr") || "Art. {nr}").replace("{nr}", produkt.nr)) + "</p>"
      : "";
    var mass = produkt.kurz ? '<p class="produkt-panel-mass">' + esc(produkt.kurz) + "</p>" : "";
    var lead = produkt.lead ? '<p class="produkt-panel-lead">' + esc(produkt.lead) + "</p>" : "";
    var specs = (produkt.specs || []).map(function (zeile) {
      return "<div><dt>" + esc(zeile[0] || "") + "</dt><dd>" + esc(zeile[1] || "") + "</dd></div>";
    }).join("");
    var text = produkt.text ? '<div class="produkt-panel-text" data-panel-text>' + beschreibung(produkt.text) + "</div>" : "";
    nachOben(box);
    scroll.innerHTML = '<div class="produkt-panel-textspalte" data-textspalte>'
      + galerieHtml(produkt)
      + kontext
      + nummer
      + mass
      + lead
      + text
      + (specs ? '<h3 class="produkt-panel-technik">' + esc(texte("technik") || "Technische Daten") + '</h3><dl class="produkt-panel-daten">' + specs + "</dl>" : "")
      + (istPaket(produkt) ? "" : '<p class="produkt-panel-preis">' + esc(texte("preis")) + "</p>")
      + '</div><div class="produkt-panel-wahl" id="panel-wahl" data-menge></div>';
    var wahl = scroll.querySelector("[data-menge]");
    fuss.innerHTML = "";
    if (window.AKTION) {
      window.AKTION.zeichne(fuss, produkt, {
        kompakt: false,
        panel: true,
        welt: welt,
        schalter: false,
        kontakte: false,
        badge: false,
        katalog: stand.karte,
        schliessen: function () { schliessen(false); },
        suchRoot: box,
        zubehoerZiel: wahl
      });
    }
    galerieBind(scroll);
    zeigePfeile();
    nachOben(box);
    beobachteGroesse(box);
    sprungAktualisieren();
  }

  function oeffne(slug, ausloeser, modus) {
    stand.modus = modus === "miete" || modus === "kauf" ? modus : "";
    return lade().then(function (karte) {
      if (!karte.has(slug)) {
        if (ausloeser && ausloeser.href) location.assign(ausloeser.href);
        return;
      }
      var entscheid = aktionOeffnen({
        offen: stand.offen,
        url: location.pathname + location.search,
        katalogUrl: stand.katalogUrl,
        fokus: ausloeser || stand.fokus
      }, slug, prefixPfad());
      stand.offen = true;
      stand.slug = slug;
      stand.katalogUrl = entscheid.katalogUrl;
      stand.fokus = entscheid.fokus;
      var status = { panel: true, slug: slug, katalog: entscheid.katalogUrl };
      if (entscheid.historie === "push") history.pushState(status, "", entscheid.url);
      else history.replaceState(status, "", entscheid.url);
      var huelle = geruest();
      huelle.classList.add("ist-offen");
      sperre(true);
      fuellen(karte.get(slug));
      var blatt = huelle.querySelector(".produkt-panel-blatt");
      if (blatt) blatt.focus();
    }).catch(function () {
      if (ausloeser && ausloeser.href) location.assign(ausloeser.href);
    });
  }

  function schliessen(ausHistorie) {
    if (!stand.offen) return;
    var zu = aktionPop(stand);
    stand.offen = false;
    stand.slug = "";
    var huelle = geruest();
    huelle.classList.remove("ist-offen");
    sperre(false);
    if (zu.fokus && typeof zu.fokus.focus === "function") zu.fokus.focus();
    if (!ausHistorie) history.back();
  }

  function wechsel(richtung) {
    if (!stand.offen) return;
    var slug = naechsterSlug(liste(), stand.slug, richtung);
    if (slug === stand.slug) return;
    stand.modus = "";
    nachOben(geruest());
    oeffne(slug, stand.fokus);
  }

  function nachOben(box) {
    if (!box) return;
    box.querySelectorAll("[data-scroll], [data-textspalte], [data-menge]").forEach(function (el) {
      el.scrollTop = 0;
    });
  }

  function wahlImBlick(box) {
    var scroll = box.querySelector("[data-scroll]");
    if (!scroll) return true;
    function hoehe(el) {
      if (!el) return 0;
      var rect = el.getBoundingClientRect();
      var clip = scroll.getBoundingClientRect();
      return Math.max(0, Math.min(rect.bottom, clip.bottom) - Math.max(rect.top, clip.top));
    }
    return hoehe(scroll.querySelector("[data-panel-zubehoer]")) >= 64
      || hoehe(scroll.querySelector("[data-legen]")) >= 32;
  }

  function sprungText(box) {
    return box.querySelector(".paket-optionen") ? "Menge & Zubehör wählen ↓" : "Menge wählen ↓";
  }

  function sprungAktualisieren() {
    var box = dialog;
    if (!box) return;
    var knopf = box.querySelector("[data-mengen-sprung]");
    if (!knopf) return;
    var schmal = window.matchMedia("(max-width: 799px)").matches;
    if (!schmal || !stand.offen) {
      knopf.hidden = true;
      return;
    }
    knopf.textContent = sprungText(box);
    knopf.hidden = wahlImBlick(box);
  }

  var groesse = window.ResizeObserver ? new ResizeObserver(function () { sprungAktualisieren(); }) : null;

  function beobachteGroesse(box) {
    if (!groesse) return;
    groesse.disconnect();
    box.querySelectorAll("[data-textspalte], [data-menge], [data-panel-zubehoer]").forEach(function (el) {
      groesse.observe(el);
    });
  }

  function bindeSprung(box) {
    var knopf = box.querySelector("[data-mengen-sprung]");
    var scroll = box.querySelector("[data-scroll]");
    knopf.addEventListener("click", function () {
      var ziel = scroll.querySelector("[data-panel-zubehoer]") || scroll.querySelector("[data-legen]");
      if (!ziel) return;
      var oben = ziel.getBoundingClientRect().top - scroll.getBoundingClientRect().top + scroll.scrollTop;
      scroll.scrollTo({ top: Math.max(0, oben - 8), behavior: reduziert ? "auto" : "smooth" });
    });
    scroll.addEventListener("scroll", sprungAktualisieren, { passive: true });
    window.matchMedia("(max-width: 799px)").addEventListener("change", sprungAktualisieren);
  }

  function bindeWisch(blatt) {
    var startX = 0;
    var startY = 0;
    var ziel = null;
    var aktiv = false;
    var schmal = window.matchMedia("(max-width: 799px)");
    blatt.addEventListener("pointerdown", function (event) {
      aktiv = false;
      if (!schmal.matches || !stand.offen || !event.isPrimary) return;
      if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
      if (!wischZielErlaubt(event.target, liste().length)) return;
      aktiv = true;
      startX = event.clientX;
      startY = event.clientY;
      ziel = event.target;
    });
    document.addEventListener("pointerup", function (event) {
      if (!aktiv || !event.isPrimary) return;
      aktiv = false;
      if (!wischZielErlaubt(ziel, liste().length)) return;
      var richtung = wischRichtung(event.clientX - startX, event.clientY - startY);
      if (!richtung) return;
      wechsel(richtung);
    });
    document.addEventListener("pointercancel", function () { aktiv = false; });
  }

  function ziehe(blatt) {
    var startY = 0;
    var aktiv = false;
    var schmal = window.matchMedia("(max-width: 799px)");
    blatt.addEventListener("pointerdown", function (event) {
      if (!schmal.matches || !stand.offen) return;
      if (!event.target.closest(".produkt-panel-kopf")) return;
      aktiv = true;
      startY = event.clientY;
    });
    blatt.addEventListener("pointerup", function (event) {
      if (!aktiv) return;
      aktiv = false;
      if (event.clientY - startY > 70) schliessen(false);
    });
  }

  document.addEventListener("click", function (event) {
    var link = event.target.closest("a[href]");
    if (!link) return;
    var katalog = link.closest("[data-katalog]");
    var aktuell = link.closest("[data-aktuelles]");
    if (!katalog && !aktuell) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    var slug = slugAusPfad(new URL(link.href, location.href).pathname);
    if (!slug) return;
    event.preventDefault();
    stand.folge = aktuell ? navigationsSlugs(hrefsIn(aktuell), location.href, null) : null;
    var modus = link.getAttribute("data-modus") || new URL(link.href, location.href).searchParams.get("modus") || "";
    oeffne(slug, link, modus);
  });

  document.addEventListener("keydown", function (event) {
    if (!stand.offen) return;
    if (event.key === "Escape") {
      event.preventDefault();
      schliessen(false);
      return;
    }
    if (event.key !== "Tab") return;
    var blatt = document.querySelector(".produkt-panel-blatt");
    if (!blatt) return;
    var knoten = blatt.querySelectorAll("a[href], button, input, select, textarea, [tabindex]");
    var listeFokus = Array.prototype.filter.call(knoten, function (el) {
      return !el.disabled && el.getAttribute("aria-hidden") !== "true" && el.offsetParent !== null;
    });
    if (!listeFokus.length) return;
    var erste = listeFokus[0];
    var letzte = listeFokus[listeFokus.length - 1];
    if (event.shiftKey && document.activeElement === erste) {
      event.preventDefault();
      letzte.focus();
    } else if (!event.shiftKey && document.activeElement === letzte) {
      event.preventDefault();
      erste.focus();
    }
  });

  window.addEventListener("popstate", function () {
    if (stand.offen) schliessen(true);
  });
})();
