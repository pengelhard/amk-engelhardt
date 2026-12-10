import { aktionOeffnen, aktionPop, naechsterSlug, navigationsSlugs, slugAusPfad } from "./panel-state.mjs";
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
      + '<div class="produkt-panel-fuss" data-fuss></div></div>';
    document.body.appendChild(huelle);
    dialog = huelle;
    huelle.querySelector(".produkt-panel-schleier").addEventListener("click", function () { schliessen(false); });
    huelle.querySelector("[data-zu]").addEventListener("click", function () { schliessen(false); });
    huelle.querySelector("[data-zurueck]").addEventListener("click", function () { wechsel(-1); });
    huelle.querySelector("[data-vor]").addEventListener("click", function () { wechsel(1); });
    ziehe(huelle.querySelector(".produkt-panel-blatt"));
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

  function fuellen(produkt) {
    var box = geruest();
    var scroll = box.querySelector("[data-scroll]");
    var fuss = box.querySelector("[data-fuss]");
    var bilder = produkt.bilder && produkt.bilder.length ? produkt.bilder : (produkt.bild ? [{ src: produkt.bild, alt: produkt.alt || produkt.name }] : []);
    var galerie = bilder.map(function (bild) {
      var src = bild.src || bild.pfad || "";
      var adresse = src ? new URL(src, wurzel()).href : "";
      return '<img src="' + esc(adresse) + '" alt="' + esc(bild.alt || produkt.name || "") + '" width="640" height="480" decoding="async">';
    }).join("");
    var titel = box.querySelector("#panel-titel");
    if (titel) titel.textContent = produkt.name || "";
    var modi = modiVon(produkt);
    var welt = wunschWelt(produkt);
    var beides = modi.indexOf("miete") >= 0 && modi.indexOf("kauf") >= 0;
    var kontext = beides
      ? '<div class="segment panel-modus" role="group" data-panel-modus-gruppe aria-label="' + esc((texte("mieten") || "Mieten") + " " + (texte("kaufen") || "Kaufen")) + '">'
        + modi.map(function (modus) {
          var name = modus === "miete" ? (texte("mieten") || "Mieten") : (texte("kaufen") || "Kaufen");
          return '<button type="button" data-panel-modus="' + modus + '" aria-pressed="' + (modus === welt ? "true" : "false") + '">' + esc(name) + "</button>";
        }).join("")
        + "</div>"
      : '<p class="badge produkt-panel-kontext" data-kontext>' + esc(welt === "miete" ? (texte("mieten") || "Mieten") : (texte("kaufen") || "Kaufen")) + "</p>";
    var nummer = produkt.nr
      ? '<p class="produkt-panel-nr">' + esc((texte("artikelNr") || "Art. {nr}").replace("{nr}", produkt.nr)) + "</p>"
      : "";
    var mass = produkt.kurz ? '<p class="produkt-panel-mass">' + esc(produkt.kurz) + "</p>" : "";
    var lead = produkt.lead ? '<p class="produkt-panel-lead">' + esc(produkt.lead) + "</p>" : "";
    var specs = (produkt.specs || []).map(function (zeile) {
      return "<div><dt>" + esc(zeile[0] || "") + "</dt><dd>" + esc(zeile[1] || "") + "</dd></div>";
    }).join("");
    var text = produkt.text ? '<div class="produkt-panel-text" data-panel-text>' + beschreibung(produkt.text) + "</div>" : "";
    scroll.innerHTML = '<div class="produkt-panel-galerie">' + galerie + "</div>"
      + kontext
      + nummer
      + mass
      + lead
      + text
      + (specs ? '<h3 class="produkt-panel-technik">' + esc(texte("technik") || "Technische Daten") + '</h3><dl class="produkt-panel-daten">' + specs + "</dl>" : "")
      + (istPaket(produkt) ? "" : '<p class="produkt-panel-preis">' + esc(texte("preis")) + "</p>");
    function fussZeichnen() {
      var gewaehlt = wunschWelt(produkt);
      scroll.querySelectorAll("[data-panel-modus]").forEach(function (knopf) {
        knopf.setAttribute("aria-pressed", knopf.getAttribute("data-panel-modus") === gewaehlt ? "true" : "false");
      });
      fuss.innerHTML = "";
      if (window.AKTION) {
        window.AKTION.zeichne(fuss, produkt, {
          kompakt: false,
          panel: true,
          welt: gewaehlt,
          schalter: false,
          kontakte: false,
          badge: false,
          katalog: stand.karte,
          schliessen: function () { schliessen(false); }
        });
      }
    }
    scroll.querySelectorAll("[data-panel-modus]").forEach(function (knopf) {
      knopf.addEventListener("click", function () {
        stand.modus = knopf.getAttribute("data-panel-modus") === "miete" ? "miete" : "kauf";
        fussZeichnen();
      });
    });
    fussZeichnen();
    zeigePfeile();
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
      document.documentElement.classList.add("panel-offen");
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
    document.documentElement.classList.remove("panel-offen");
    if (zu.fokus && typeof zu.fokus.focus === "function") zu.fokus.focus();
    if (!ausHistorie) history.back();
  }

  function wechsel(richtung) {
    if (!stand.offen) return;
    var slug = naechsterSlug(liste(), stand.slug, richtung);
    if (slug === stand.slug) return;
    stand.modus = "";
    oeffne(slug, stand.fokus);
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
