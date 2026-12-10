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
    function menueText(abschnitt) {
      var n = abschnitt.menge != null ? abschnitt.menge : abschnitt.produkte.length;
      return esc(abschnitt.label) + " (" + n + ")";
    }
    var wahl = '<label class="unter-wahl"><span class="unter-wahl-label">' + esc(t("unterkategorie") || "Unterkategorie") + '</span><select data-unter-wahl>'
      + abschnitte.map(function (abschnitt) {
        var wert = "abschnitt-" + abschnitt.id;
        return '<option value="' + esc(wert) + '">' + menueText(abschnitt) + "</option>";
      }).join("")
      + "</select></label>";
    var knoepfe = '<div class="unter-spruenge" data-unter-spruenge>'
      + abschnitte.map(function (abschnitt) {
        var wert = "abschnitt-" + abschnitt.id;
        return '<button type="button" class="chip" data-sprung="' + esc(wert) + '">' + menueText(abschnitt) + "</button>";
      }).join("")
      + "</div>";
    ziel.innerHTML = wahl + knoepfe;
    var select = ziel.querySelector("select");
    if (select) select.addEventListener("change", function () { springe(select.value, false); });
    ziel.querySelectorAll("[data-sprung]").forEach(function (knopf) {
      knopf.addEventListener("click", function () { springe(knopf.getAttribute("data-sprung"), false); });
    });
  }

  var SCHILDER_TOP = [
    "schild-z123", "schild-z283", "schild-z286", "schild-z274-30", "schild-z274-50",
    "schild-z120", "schild-z454", "schild-z239", "schild-z205", "schild-z206",
    "schild-z220-10", "schild-z222"
  ];
  var schilderOffen = false;
  var schilderQuery = "";

  function sprungZiele(abschnitte) {
    if (!zeichenSeite()) return abschnitte;
    var extra = [];
    ((gruppe && gruppe.kategorien) || []).forEach(function (kat) {
      if (kat.layout !== "zeichen") return;
      var menge = alleZeichen().filter(function (produkt) { return produkt.kategorie === kat.id; }).length;
      if (!menge) return;
      extra.push({
        id: "verkehrsschilder",
        label: kat.label,
        menge: menge,
        produkte: [],
        kategorie: kat.id
      });
    });
    if (!extra.length) return abschnitte;
    return abschnitte.filter(function (abschnitt) { return !abschnitt.schilder; }).concat(extra);
  }

  function zeichenSeite() {
    if (kategorie && kategorie.layout === "zeichen") return true;
    if (!kategorie && gruppe && (gruppe.kategorien || []).some(function (kat) { return kat.layout === "zeichen"; })) return true;
    return false;
  }

  function alleZeichen() {
    return daten.produkte.filter(function (produkt) {
      if (produkt.layout !== "zeichen") return false;
      if (produkt.modi.indexOf(welt.id) < 0 && produkt.status !== "demnaechst") return false;
      return true;
    });
  }

  function falteSchild(wert) {
    return String(wert || "")
      .toLocaleLowerCase("de")
      .replace(/ä/g, "ae")
      .replace(/ö/g, "oe")
      .replace(/ü/g, "ue")
      .replace(/ß/g, "ss")
      .replace(/halteverbot/g, "haltverbot");
  }

  function schilderSuche(liste, roh) {
    var q = falteSchild(roh).replace(/zeichen/g, " ").replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
    if (!q) return null;
    var tokens = q.split(" ");
    return liste.filter(function (produkt) {
      var nr = falteSchild(produkt.nr || "");
      var name = falteSchild(produkt.name || "");
      var extra = name.indexOf("arbeitsstelle") >= 0 ? " baustelle" : "";
      var hay = nr + " " + nr.replace(/ /g, "") + " " + name + extra;
      return tokens.every(function (token) { return hay.indexOf(token) !== -1; });
    });
  }

  function vzZahl(produkt) {
    var treffer = String(produkt.nr || produkt.name || "").match(/(\d{3,4})/);
    return treffer ? Number(treffer[1]) : 0;
  }

  function schilderFolge(liste, query, offen) {
    var treffer = schilderSuche(liste, query);
    if (treffer) return treffer;
    var top = [];
    var gesehen = {};
    SCHILDER_TOP.forEach(function (slug) {
      var fund = null;
      for (var i = 0; i < liste.length; i += 1) {
        if (liste[i].slug === slug) { fund = liste[i]; break; }
      }
      if (fund) {
        top.push(fund);
        gesehen[slug] = true;
      }
    });
    if (!offen) return top;
    var rest = liste.filter(function (produkt) { return !gesehen[produkt.slug]; });
    rest.sort(function (a, b) { return vzZahl(a) - vzZahl(b) || a.name.localeCompare(b.name, "de"); });
    return top.concat(rest);
  }

  function schildKarte(produkt) {
    var href = prefix + "produkt/" + produkt.slug + "/";
    var bild = produkt.bild
      ? '<span class="pkarte-bild"><img src="' + esc(prefix + produkt.bild) + '" alt="' + esc(produkt.alt || produkt.name) + '" width="200" height="200" loading="lazy" decoding="async"></span>'
      : '<span class="pkarte-bild"></span>';
    var nr = produkt.nr ? '<p class="pkarte-nr">' + esc(produkt.nr) + "</p>" : "";
    return '<article class="pkarte pkarte--zeichen"><a class="pkarte-link" href="' + esc(href) + '">' + bild
      + '<div class="pkarte-text">' + nr + "<h3>" + esc(produkt.name) + "</h3></div></a></article>";
  }

  function schilderAbschnitt(id) {
    return '<section class="katalog-abschnitt schilder-block" id="' + esc(id) + '" data-schilder>'
      + '<h2 class="katalog-abschnitt-titel">Verkehrsschilder</h2>'
      + '<form class="schilder-suche" role="search" data-schilder-form>'
      + '<label class="schilder-suche-label" for="schilder-suche">Schilder suchen</label>'
      + '<input id="schilder-suche" data-schilder-suche type="search" enterkeyhint="search" autocomplete="off" placeholder="Zeichen-Nr. oder Begriff (z. B. 283, Halteverbot, Baustelle)">'
      + "</form>"
      + '<div class="schilder-raster" data-schilder-raster></div>'
      + '<p class="schilder-leer" data-schilder-leer hidden>Kein Schild zu diesem Begriff.</p>'
      + '<p class="schilder-mehr"><button type="button" class="btn" data-schilder-alle aria-expanded="false"></button></p>'
      + "</section>";
  }

  function zeichneSchilder() {
    var raster = wurzel.querySelector("[data-schilder-raster]");
    var knopf = wurzel.querySelector("[data-schilder-alle]");
    var leer = wurzel.querySelector("[data-schilder-leer]");
    if (!raster) return;
    var alle = alleZeichen();
    var sucht = schilderSuche(alle, schilderQuery) !== null;
    var sichtbar = schilderFolge(alle, schilderQuery, schilderOffen);
    raster.innerHTML = sichtbar.map(schildKarte).join("");
    if (leer) leer.hidden = sichtbar.length > 0;
    if (!knopf) return;
    if (sucht || alle.length <= topGrenze(alle)) {
      knopf.hidden = true;
    } else {
      knopf.hidden = false;
      knopf.setAttribute("aria-expanded", schilderOffen ? "true" : "false");
      knopf.textContent = schilderOffen ? "Weniger Schilder" : "Alle Schilder anzeigen (" + alle.length + ")";
    }
  }

  function topGrenze(liste) {
    var n = 0;
    SCHILDER_TOP.forEach(function (slug) {
      if (liste.some(function (produkt) { return produkt.slug === slug; })) n += 1;
    });
    return n || 12;
  }

  function bindeSchilder() {
    var form = wurzel.querySelector("[data-schilder-form]");
    var feld = wurzel.querySelector("[data-schilder-suche]");
    var knopf = wurzel.querySelector("[data-schilder-alle]");
    if (feld) feld.value = schilderQuery;
    if (form) form.addEventListener("submit", function (event) { event.preventDefault(); });
    if (feld) feld.addEventListener("input", function () {
      schilderQuery = feld.value;
      schilderOffen = false;
      zeichneSchilder();
    });
    if (knopf) knopf.addEventListener("click", function () {
      schilderOffen = !schilderOffen;
      zeichneSchilder();
    });
    zeichneSchilder();
  }

  function oeffneKategorien(abschnitte) {
    var knoten = document.querySelector("[data-kat-sheet]");
    if (!knoten) {
      knoten = document.createElement("div");
      knoten.className = "sheet";
      knoten.setAttribute("data-kat-sheet", "");
      knoten.hidden = true;
      knoten.innerHTML = '<button type="button" class="sheet-hinter" data-kat-zu aria-label="Schließen"></button>'
        + '<div class="sheet-karte" role="dialog" aria-modal="true" aria-labelledby="kat-sheet-titel">'
        + '<div class="sheet-kopf"><h2 id="kat-sheet-titel">Kategorien</h2>'
        + '<button type="button" class="btn btn-line" data-kat-zu>Schließen</button></div>'
        + '<div class="kat-sprung-liste" data-kat-sprung-liste></div></div>';
      document.body.appendChild(knoten);
      knoten.addEventListener("click", function (event) {
        if (event.target.closest("[data-kat-zu]")) knoten.hidden = true;
        var sprung = event.target.closest("[data-kat-sprung]");
        if (!sprung) return;
        knoten.hidden = true;
        springe(sprung.getAttribute("data-kat-sprung"), false);
      });
      knoten.addEventListener("keydown", function (event) {
        if (event.key === "Escape") knoten.hidden = true;
      });
    }
    var liste = knoten.querySelector("[data-kat-sprung-liste]");
    liste.innerHTML = abschnitte.map(function (abschnitt) {
      var wert = "abschnitt-" + abschnitt.id;
      var n = abschnitt.menge != null ? abschnitt.menge : abschnitt.produkte.length;
      return '<button type="button" data-kat-sprung="' + esc(wert) + '">' + esc(abschnitt.label) + " (" + n + ")</button>";
    }).join("");
    knoten.hidden = false;
    var erster = liste.querySelector("button");
    if (erster) erster.focus();
  }

  function orientierung(abschnitte) {
    var box = document.querySelector("[data-katalog-orientierung]");
    if (!box) {
      box = document.createElement("div");
      box.className = "katalog-orientierung";
      box.setAttribute("data-katalog-orientierung", "");
      box.innerHTML = '<button type="button" class="btn btn-line" data-nach-oben hidden>↑ Nach oben</button>'
        + '<button type="button" class="btn" data-kategorien-auf>Kategorien</button>';
      document.body.appendChild(box);
      var oben = box.querySelector("[data-nach-oben]");
      var sync = function () { oben.hidden = window.scrollY < 480; };
      window.addEventListener("scroll", sync, { passive: true });
      oben.addEventListener("click", function () {
        var reduziert = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduziert ? "auto" : "smooth" });
      });
      sync();
    }
    box.querySelector("[data-kategorien-auf]").onclick = function () { oeffneKategorien(abschnitte); };
  }

  function karussellStand(schiene) {
    var stand = schiene.parentElement && schiene.parentElement.querySelector(".karussell-stand");
    var karten = schiene.querySelectorAll(".pkarte");
    if (!stand) return;
    if (karten.length < 2) {
      stand.hidden = true;
      stand.textContent = "";
      return;
    }
    stand.hidden = false;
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
    var schilderAktiv = zeichenSeite() && alleZeichen().length > 0;
    var normal = schilderAktiv ? liste.filter(function (produkt) { return produkt.layout !== "zeichen"; }) : liste;
    var abschnitte = abschnitteVon(normal);
    if (schilderAktiv) {
      abschnitte.push({
        id: "verkehrsschilder",
        label: "Verkehrsschilder",
        kategorie: kategorie && kategorie.layout === "zeichen" ? kategorie.id : "zeichen",
        rang: 10000,
        produkte: [],
        menge: alleZeichen().length,
        schilder: true
      });
      abschnitte.sort(function (a, b) { return a.rang - b.rang; });
    }
    var spruenge = sprungZiele(abschnitte);
    sprungNav(spruenge);
    filterSichtbar();
    var ergebnis = wurzel.querySelector("[data-ergebnis]");
    var name = (gruppe && gruppe.label) || "";
    if (ergebnis) ergebnis.textContent = name ? name + " · " + liste.length + " " + t("artikel") : "";
    var raster = wurzel.querySelector("[data-raster]");
    if (raster) {
      raster.innerHTML = abschnitte.map(function (abschnitt) {
        var id = "abschnitt-" + abschnitt.id;
        if (abschnitt.schilder) return schilderAbschnitt(id);
        var titel = esc(abschnitt.label) + " · " + abschnitt.produkte.length + " " + esc(t("artikel"));
        var highlights = abschnitt.produkte.filter(istHighlight);
        var karten = abschnitt.produkte.filter(function (produkt) { return !istHighlight(produkt); });
        var stand = karten.length > 1
          ? '<p class="karussell-stand" aria-live="polite">1 / ' + karten.length + "</p>"
          : "";
        var karussell = karten.length
          ? '<div class="katalog-karussell"><div class="katalog-schiene" tabindex="0">' + karten.map(karte).join("") + "</div>"
            + stand + "</div>"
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
      if (schilderAktiv) bindeSchilder();
    }
    orientierung(spruenge);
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
