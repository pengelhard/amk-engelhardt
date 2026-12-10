(function () {
  var wurzel = document.querySelector("[data-katalog]");
  if (!wurzel) return;
  var site = window.SITE || {};
  var texte = site.texte || {};
  var tax = site.taxonomie || {};
  var prefix = wurzel.getAttribute("data-root") || "";
  function t(key) { return texte[key] || ""; }
  function esc(wert) {
    return String(wert ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function weltVon(id) {
    return (tax.welten || []).filter(function (welt) { return welt.id === id; })[0] || null;
  }
  function gruppeVon(id) {
    return (tax.gruppen || []).filter(function (gruppe) { return gruppe.id === id; })[0] || null;
  }
  function kategorieVon(gruppe, id) {
    if (!gruppe || !id) return null;
    return (gruppe.kategorien || []).filter(function (kat) { return kat.id === id; })[0] || null;
  }
  function pfad(welt, gruppe, kategorie) {
    var teile = [welt.pfad];
    if (gruppe) teile.push(gruppe.slug);
    if (kategorie) teile.push(kategorie.slug);
    return prefix + teile.join("/") + "/";
  }

  var welt = weltVon(wurzel.getAttribute("data-welt"));
  if (!welt) return;
  var ebene = wurzel.getAttribute("data-ebene") || "welt";
  var gruppe = gruppeVon(wurzel.getAttribute("data-gruppe"));
  if (!gruppe && ebene === "welt") gruppe = (tax.gruppen || [])[0] || null;
  var kategorie = kategorieVon(gruppe, wurzel.getAttribute("data-kategorie"));

  function alteAdresse() {
    var suche = new URLSearchParams(location.search);
    var roh = suche.get("gruppe") || suche.get("kat") || "";
    var alias = (tax.aliase || {})[roh] || roh;
    var teil = suche.get("teil") || "";
    var teilAlias = (tax.aliase || {})[teil] || teil;
    var zielWelt = suche.get("modus") === "miete" ? weltVon("miete") : (suche.get("modus") === "kauf" ? weltVon("kauf") : welt);
    if (!roh && !teil && suche.get("modus") !== "miete" && suche.get("modus") !== "kauf") return "";
    if (!zielWelt) zielWelt = welt;
    var zielGruppe = null;
    var zielKat = null;
    (tax.gruppen || []).forEach(function (kandidat) {
      if (alias && (kandidat.slug === alias || kandidat.id === alias)) zielGruppe = kandidat;
      (kandidat.kategorien || []).forEach(function (kat) {
        if (alias && kandidat.slug !== alias && (kat.slug === alias || kat.id === alias)) {
          zielGruppe = kandidat;
          zielKat = kat;
        }
        if (teilAlias && (kat.slug === teilAlias || kat.id === teilAlias)) {
          zielGruppe = kandidat;
          zielKat = kat;
        }
      });
    });
    if (!zielGruppe && alias) return "";
    var basis = location.pathname.replace(/index\.html$/, "");
    var neu = pfad(zielWelt, zielGruppe, zielKat);
    if (basis.replace(/\/+$/, "/") === neu.replace(prefix, "").replace(/\/+$/, "/") && !suche.get("modus")) return "";
    return neu;
  }

  var sprung = alteAdresse();
  if (sprung) {
    location.replace(sprung);
    return;
  }

  var stand = { l: [], h: [] };
  var params = new URLSearchParams(location.search);
  if (params.get("l")) stand.l = params.get("l").split(",");
  if (params.get("h")) stand.h = params.get("h").split(",");

  var daten = { produkte: [], facetten: {} };

  function passende(liste) {
    return liste.filter(function (produkt) {
      if (produkt.modi.indexOf(welt.id) < 0 && produkt.status !== "demnaechst") return false;
      if (gruppe && produkt.gruppe !== gruppe.id) return false;
      if (kategorie && produkt.kategorie !== kategorie.id) return false;
      if (stand.l.length && stand.l.indexOf(produkt.laenge) < 0) return false;
      if (stand.h.length && stand.h.indexOf(produkt.hoehe) < 0) return false;
      return true;
    });
  }

  function kopf() {
    var h1 = wurzel.querySelector("h1");
    var lead = wurzel.querySelector(".katalog-lead");
    if (h1) {
      if (ebene === "kategorie" && kategorie) h1.textContent = kategorie.label;
      else if (ebene === "gruppe" && gruppe) h1.textContent = gruppe.label;
      else h1.textContent = t(welt.labelKey);
    }
    if (lead) lead.textContent = t("preis");
    var schalter = wurzel.querySelector(".welt-schalter");
    if (!schalter) return;
    schalter.setAttribute("aria-label", t("mieten") + " " + t("kaufen"));
    schalter.innerHTML = (tax.welten || []).map(function (eintrag) {
      var zielGruppe = ebene === "welt" ? null : gruppe;
      var zielKat = ebene === "kategorie" ? kategorie : null;
      var aktuell = eintrag.id === welt.id ? ' aria-current="page"' : "";
      return '<a href="' + esc(pfad(eintrag, zielGruppe, zielKat)) + '" data-modus="' + esc(eintrag.id) + '"' + aktuell + ">" + esc(t(eintrag.labelKey)) + "</a>";
    }).join("");
  }

  function leiste() {
    var ziel = wurzel.querySelector("[data-kat-kacheln]");
    if (!ziel) return;
    ziel.innerHTML = (tax.gruppen || []).map(function (eintrag) {
      var aktuell = gruppe && eintrag.id === gruppe.id ? ' aria-current="page"' : "";
      var bild = eintrag.bild ? '<span class="kat-bild"><img src="' + esc(prefix + eintrag.bild) + '" alt="" width="640" height="360"></span>' : "";
      var text = String(eintrag.label || "");
      var bruch = text.indexOf(" & ");
      var lang = bruch < 0 ? esc(text) : esc(text.slice(0, bruch)) + "<br>" + esc(text.slice(bruch + 1));
      return '<a class="kat-kachel" href="' + esc(pfad(welt, eintrag, null)) + '"' + aktuell + ">" + bild + '<span class="kat-name"><span class="kat-lang">' + lang + '</span><span class="kat-kurz">' + esc(eintrag.kurz || eintrag.label) + "</span></span></a>";
    }).join("");
  }

  function filterSichtbar() {
    var knopf = wurzel.querySelector("[data-filter-auf]");
    if (!knopf) return;
    var kats = kategorie ? [kategorie] : ((gruppe && gruppe.kategorien) || []);
    var hat = kats.some(function (kat) { return kat.filter === "mass" && daten.facetten[kat.id]; });
    knopf.hidden = !hat;
    var zahl = stand.l.length + stand.h.length;
    knopf.textContent = t("filter") + (zahl ? " (" + zahl + ")" : "");
    knopf.onclick = function () {
      var facet = { laenge: [], hoehe: [] };
      kats.forEach(function (kat) {
        var quelle = daten.facetten[kat.id];
        if (!quelle) return;
        quelle.laenge.forEach(function (wert) { if (facet.laenge.indexOf(wert) < 0) facet.laenge.push(wert); });
        quelle.hoehe.forEach(function (wert) { if (facet.hoehe.indexOf(wert) < 0) facet.hoehe.push(wert); });
      });
      if (window.KATALOG_FILTER) window.KATALOG_FILTER.oeffne(facet, stand, function (neu) {
        stand.l = neu.l;
        stand.h = neu.h;
        var query = new URLSearchParams(location.search);
        if (stand.l.length) query.set("l", stand.l.join(",")); else query.delete("l");
        if (stand.h.length) query.set("h", stand.h.join(",")); else query.delete("h");
        query.delete("mehr");
        history.replaceState(null, "", location.pathname + (query.toString() ? "?" + query : ""));
        zeichneListe();
      });
    };
  }

  function karte(produkt) {
    var href = prefix + "produkt/" + produkt.slug + "/";
    var bild = produkt.bild
      ? '<span class="pkarte-bild"><img src="' + esc(prefix + produkt.bild) + '" alt="' + esc(produkt.alt) + '" width="640" height="480" loading="lazy" decoding="async"></span>'
      : '<span class="pkarte-bild"></span>';
    var badge = produkt.status === "demnaechst" ? '<span class="badge">' + esc(t("demnaechst")) + "</span>" : "";
    var mass = '<p class="pkarte-mass">' + esc(produkt.kurz || "") + "</p>";
    var teaser = produkt.lead ? '<p class="pkarte-teaser">' + esc(produkt.lead) + "</p>" : "";
    var klasse = produkt.layout === "zeichen" ? " pkarte--zeichen" : "";
    var nr = produkt.layout === "zeichen" && produkt.nr && String(produkt.name || "").indexOf(produkt.nr) !== 0 ? '<p class="pkarte-nr">' + esc(produkt.nr) + "</p>" : "";
    return '<article class="pkarte' + klasse + '"><a class="pkarte-link" href="' + esc(href) + '">' + bild + '<div class="pkarte-text">' + badge + nr + "<h3>" + esc(produkt.name) + "</h3>" + mass + teaser + "</div></a></article>";
  }

  function istHighlight(produkt) {
    return welt.id === "kauf" && produkt.paket && Number(produkt.paket.felder) > 0;
  }

  function highlightKarte(produkt) {
    var href = prefix + "produkt/" + produkt.slug + "/";
    var bild = produkt.bild
      ? '<span class="katalog-highlight-bild"><img src="' + esc(prefix + produkt.bild) + '" alt="' + esc(produkt.alt) + '" width="640" height="480" loading="lazy" decoding="async"></span>'
      : '<span class="katalog-highlight-bild"></span>';
    var zeile = (produkt.kurz ? produkt.kurz + " · " : "") + "Palette, Füße, Schellen inklusive";
    return '<article class="katalog-highlight"><a class="katalog-highlight-link" href="' + esc(href) + '">' + bild
      + '<div class="katalog-highlight-text"><span class="badge katalog-highlight-badge">Komplett-Set</span><h3>'
      + esc(produkt.name) + '</h3><p class="katalog-highlight-zeile">' + esc(zeile) + "</p></div></a></article>";
  }

  function abschnitteVon(liste) {
    var map = new Map();
    liste.forEach(function (produkt) {
      var id = produkt.abschnittId || produkt.kategorie || "alle";
      if (!map.has(id)) {
        map.set(id, {
          id: id,
          label: produkt.abschnittLabel || id,
          kategorie: produkt.abschnittKategorie || produkt.kategorie || "",
          rang: Number(produkt.abschnittRang) || 0,
          produkte: []
        });
      }
      map.get(id).produkte.push(produkt);
    });
    return Array.from(map.values()).sort(function (a, b) { return a.rang - b.rang; });
  }

  function springe(id, sofort) {
    var ziel = document.getElementById(id);
    if (!ziel) return;
    var reduziert = sofort || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ziel.scrollIntoView({ behavior: reduziert ? "auto" : "smooth", block: "start" });
    var select = wurzel.querySelector("[data-unter-wahl]");
    if (select) select.value = id;
    wurzel.querySelectorAll("[data-sprung]").forEach(function (knopf) {
      if (knopf.getAttribute("data-sprung") === id) knopf.setAttribute("aria-current", "true");
      else knopf.removeAttribute("aria-current");
    });
  }

  function sprungNav(abschnitte) {
    var ziel = wurzel.querySelector("[data-unterchips]");
    if (!ziel) return;
    if (!abschnitte.length) {
      ziel.innerHTML = "";
      return;
    }
    var wahl = '<label class="unter-wahl"><span class="unter-wahl-label">' + esc(t("unterkategorie") || "Unterkategorie") + '</span><select data-unter-wahl>'
      + abschnitte.map(function (abschnitt) {
        var wert = "abschnitt-" + abschnitt.id;
        return '<option value="' + esc(wert) + '">' + esc(abschnitt.label) + " (" + abschnitt.produkte.length + ")</option>";
      }).join("")
      + "</select></label>";
    var knoepfe = '<div class="unter-spruenge" data-unter-spruenge>'
      + abschnitte.map(function (abschnitt) {
        var wert = "abschnitt-" + abschnitt.id;
        return '<button type="button" class="chip" data-sprung="' + esc(wert) + '">' + esc(abschnitt.label) + " (" + abschnitt.produkte.length + ")</button>";
      }).join("")
      + "</div>";
    ziel.innerHTML = wahl + knoepfe;
    var select = ziel.querySelector("select");
    if (select) select.addEventListener("change", function () { springe(select.value, false); });
    ziel.querySelectorAll("[data-sprung]").forEach(function (knopf) {
      knopf.addEventListener("click", function () { springe(knopf.getAttribute("data-sprung"), false); });
    });
  }

  function karussellStand(schiene) {
    var stand = schiene.parentElement && schiene.parentElement.querySelector(".karussell-stand");
    var karten = schiene.querySelectorAll(".pkarte");
    if (!stand || !karten.length) return;
    var mitte = schiene.scrollLeft + schiene.clientWidth / 2;
    var index = 0;
    var best = Infinity;
    Array.prototype.forEach.call(karten, function (karte, i) {
      var zentrum = karte.offsetLeft + karte.offsetWidth / 2;
      var abstand = Math.abs(zentrum - mitte);
      if (abstand < best) {
        best = abstand;
        index = i;
      }
    });
    stand.textContent = (index + 1) + " / " + karten.length;
  }

  function zeichneListe() {
    var rechner = wurzel.querySelector("[data-helfer]");
    if (rechner) rechner.remove();
    var kontakt = wurzel.querySelector("[data-kontakt]");
    if (kontakt) {
      kontakt.hidden = true;
      kontakt.textContent = "";
    }
    var liste = passende(daten.produkte);
    var abschnitte = abschnitteVon(liste);
    sprungNav(abschnitte);
    filterSichtbar();
    var ergebnis = wurzel.querySelector("[data-ergebnis]");
    var name = (gruppe && gruppe.label) || "";
    if (ergebnis) ergebnis.textContent = name ? name + " · " + liste.length + " " + t("artikel") : "";
    var raster = wurzel.querySelector("[data-raster]");
    if (raster) {
      raster.innerHTML = abschnitte.map(function (abschnitt) {
        var id = "abschnitt-" + abschnitt.id;
        var titel = esc(abschnitt.label) + " · " + abschnitt.produkte.length + " " + esc(t("artikel"));
        var highlights = abschnitt.produkte.filter(istHighlight);
        var karten = abschnitt.produkte.filter(function (produkt) { return !istHighlight(produkt); });
        var karussell = karten.length
          ? '<div class="katalog-karussell"><div class="katalog-schiene" tabindex="0">' + karten.map(karte).join("") + "</div>"
            + '<p class="karussell-stand" aria-live="polite">1 / ' + karten.length + "</p></div>"
          : "";
        return '<section class="katalog-abschnitt" id="' + esc(id) + '" data-kategorie="' + esc(abschnitt.kategorie) + '">'
          + '<h2 class="katalog-abschnitt-titel">' + titel + "</h2>"
          + highlights.map(highlightKarte).join("")
          + karussell + "</section>";
      }).join("");
      raster.querySelectorAll(".katalog-schiene").forEach(function (schiene) {
        karussellStand(schiene);
        schiene.addEventListener("scroll", function () { karussellStand(schiene); }, { passive: true });
      });
    }
    var mehr = wurzel.querySelector("[data-mehr]");
    if (mehr) mehr.hidden = true;
    var zielId = "";
    if (location.hash && document.getElementById(location.hash.slice(1))) zielId = location.hash.slice(1);
    else if (kategorie) {
      var passend = abschnitte.filter(function (abschnitt) { return abschnitt.kategorie === kategorie.id; })[0];
      if (passend) zielId = "abschnitt-" + passend.id;
    }
    if (zielId) window.requestAnimationFrame(function () { springe(zielId, true); });
  }

  function beobachte() {
    var marker = wurzel.querySelector("[data-kat-sentinel]");
    var leiste = wurzel.querySelector("[data-kat-leiste]");
    if (!marker || !leiste || !("IntersectionObserver" in window)) return;
    var kopfHoehe = getComputedStyle(document.documentElement).getPropertyValue("--h-header") || "72px";
    var beobachter = new IntersectionObserver(function (eintraege) {
      leiste.setAttribute("data-kompakt", eintraege[0].isIntersecting ? "false" : "true");
    }, { rootMargin: "-" + kopfHoehe.trim() + " 0px 0px 0px", threshold: 0 });
    beobachter.observe(marker);
  }

  kopf();
  leiste();
  beobachte();
  fetch(prefix + "data/catalog.json").then(function (antwort) { return antwort.json(); }).then(function (json) {
    daten = json || daten;
    zeichneListe();
  }).catch(function () { zeichneListe(); });
})();
