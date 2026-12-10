(function () {
  var wurzel = document.querySelector("[data-katalog]");
  if (!wurzel) return;
  var site = window.SITE || {};
  var texte = site.texte || {};
  var tax = site.taxonomie || {};
  var prefix = wurzel.getAttribute("data-root") || "";
  var schritt = Number(tax.schritt) || 24;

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

  var stand = { l: [], h: [], mehr: 1 };
  var params = new URLSearchParams(location.search);
  if (params.get("l")) stand.l = params.get("l").split(",");
  if (params.get("h")) stand.h = params.get("h").split(",");
  if (params.get("mehr")) stand.mehr = Math.max(1, Number(params.get("mehr")) || 1);

  var daten = { produkte: [], facetten: {} };
  var gezeigt = schritt;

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

  function chips(liste) {
    var ziel = wurzel.querySelector("[data-unterchips]");
    if (!ziel || !gruppe) return;
    var sichtbarKat = (gruppe.kategorien || []).filter(function (kat) {
      return liste.some(function (produkt) { return produkt.kategorie === kat.id && produkt.gruppe === gruppe.id; });
    });
    var alleAktuell = kategorie ? "" : ' aria-current="page"';
    var html = '<a class="chip" href="' + esc(pfad(welt, gruppe, null)) + '"' + alleAktuell + ">" + esc(t("alleGruppe")) + "</a>";
    html += sichtbarKat.map(function (kat) {
      var aktuell = kategorie && kat.id === kategorie.id ? ' aria-current="page"' : "";
      return '<a class="chip" href="' + esc(pfad(welt, gruppe, kat)) + '"' + aktuell + ">" + esc(kat.label) + "</a>";
    }).join("");
    ziel.innerHTML = html;
    chipKante();
  }

  function chipKante() {
    var reihe = wurzel.querySelector(".chip-reihe");
    if (!reihe) return;
    var breit = window.matchMedia("(min-width: 800px)").matches;
    var ueber = !breit && reihe.scrollWidth > reihe.clientWidth + 1;
    if (ueber) reihe.setAttribute("data-overflow", "true");
    else reihe.removeAttribute("data-overflow");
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
        stand.mehr = 1;
        var query = new URLSearchParams(location.search);
        if (stand.l.length) query.set("l", stand.l.join(",")); else query.delete("l");
        if (stand.h.length) query.set("h", stand.h.join(",")); else query.delete("h");
        query.delete("mehr");
        history.replaceState(null, "", location.pathname + (query.toString() ? "?" + query : ""));
        zeichneListe();
      });
    };
  }

  function aktion(produkt) {
    if (produkt.status === "demnaechst" || (gruppe && gruppe.kontakt)) return "";
    return '<div class="pkarte-aktion" data-aktion-host data-slug="' + esc(produkt.slug) + '"></div>';
  }

  function karte(produkt) {
    var bild = produkt.bild ? '<a href="' + esc(prefix + "produkt/" + produkt.slug + "/") + '"><span class="pkarte-bild"><img src="' + esc(prefix + produkt.bild) + '" alt="' + esc(produkt.alt) + '" width="640" height="480" loading="lazy"></span></a>' : '<span class="pkarte-bild"></span>';
    var badge = produkt.status === "demnaechst" ? '<span class="badge">' + esc(t("demnaechst")) + "</span>" : "";
    var mass = '<p class="pkarte-mass">' + esc(produkt.kurz || "") + "</p>";
    var klasse = produkt.layout === "zeichen" ? " pkarte--zeichen" : "";
    var nr = produkt.layout === "zeichen" && produkt.nr && String(produkt.name || "").indexOf(produkt.nr) !== 0 ? '<p class="pkarte-nr">' + esc(produkt.nr) + "</p>" : "";
    return '<article class="pkarte' + klasse + '">' + bild + '<div class="pkarte-text">' + badge + nr + '<h3><a href="' + esc(prefix + "produkt/" + produkt.slug + "/") + '">' + esc(produkt.name) + "</a></h3>" + mass + "</div>" + aktion(produkt) + "</article>";
  }

  function zeichneListe() {
    var liste = passende(daten.produkte);
    chips(daten.produkte.filter(function (produkt) {
      return produkt.gruppe === (gruppe && gruppe.id) && (produkt.modi.indexOf(welt.id) >= 0 || produkt.status === "demnaechst");
    }));
    filterSichtbar();
    var ergebnis = wurzel.querySelector("[data-ergebnis]");
    var name = (kategorie && kategorie.label) || (gruppe && gruppe.label) || "";
    if (ergebnis) ergebnis.textContent = name ? name + " · " + liste.length + " " + t("artikel") : "";
    gezeigt = schritt * stand.mehr;
    var raster = wurzel.querySelector("[data-raster]");
    var sichtbar = liste.slice(0, gezeigt);
    if (raster) {
      raster.innerHTML = sichtbar.map(karte).join("");
      var versuche = 0;
      function male() {
        if (!window.AKTION) return false;
        window.AKTION.karten(raster, sichtbar, welt.id, prefix);
        return true;
      }
      if (!male()) {
        var timer = window.setInterval(function () {
          versuche += 1;
          if (male() || versuche > 40) window.clearInterval(timer);
        }, 25);
      }
    }
    var mehr = wurzel.querySelector("[data-mehr]");
    if (mehr) {
      mehr.hidden = liste.length <= gezeigt;
      mehr.textContent = t("mehr");
      mehr.onclick = function () {
        stand.mehr += 1;
        var query = new URLSearchParams(location.search);
        query.set("mehr", String(stand.mehr));
        history.replaceState(null, "", location.pathname + "?" + query);
        zeichneListe();
      };
    }
    var kontakt = wurzel.querySelector("[data-kontakt]");
    if (kontakt) {
      var mitKontakt = !!(gruppe && gruppe.kontakt);
      kontakt.hidden = !mitKontakt;
      if (mitKontakt) {
        var wa = site.whatsappUrl || "#";
        var tel = (site.telefon && site.telefon.tel) ? "tel:" + site.telefon.tel : "#";
        kontakt.innerHTML = '<a class="btn" href="' + esc(prefix + "anfrage/") + '">' + esc(t("anfragen")) + '</a><a class="btn btn-line" href="' + esc(wa) + '">' + esc(t("whatsapp")) + '</a><a class="btn btn-line" href="' + esc(tel) + '">' + esc(t("anrufen")) + "</a>";
      }
    }
    var rechner = wurzel.querySelector("[data-helfer]");
    var plan = tax.rechner || {};
    var zeigen = welt.id === "miete" && kategorie && kategorie.rechner && plan.kategorie === kategorie.id;
    if (rechner) {
      rechner.hidden = !zeigen;
      if (zeigen && window.RECHNER && !rechner.querySelector("form")) window.RECHNER.zeichne(rechner, welt.id);
    }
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
  window.addEventListener("resize", chipKante);
  fetch(prefix + "data/catalog.json").then(function (antwort) { return antwort.json(); }).then(function (json) {
    daten = json || daten;
    zeichneListe();
  }).catch(function () { zeichneListe(); });
})();
