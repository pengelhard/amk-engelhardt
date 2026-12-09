(function () {
  var katalog = null;

  function laden() {
    if (katalog) return katalog;
    var src = "";
    var skripte = document.getElementsByTagName("script");
    for (var i = 0; i < skripte.length; i += 1) {
      var quelle = skripte[i].getAttribute("src") || "";
      var bei = quelle.indexOf("js/katalog-liste.js");
      if (bei >= 0) src = quelle.slice(0, bei);
    }
    katalog = fetch(src + "data/katalog.json")
      .then(function (antwort) { return antwort.json(); })
      .then(function (liste) {
        var map = {};
        (liste || []).forEach(function (produkt) {
          if (produkt && produkt.slug) map[produkt.slug] = produkt;
        });
        return map;
      })
      .catch(function () { return {}; });
    return katalog;
  }

  function meter(roh) {
    var text = String(roh || "").trim().toLowerCase();
    if (!text) return null;
    var mm = /mm/.test(text);
    var einheitM = /m/.test(text) && !mm;
    var zahl = text.replace(/\s/g, "").replace(",", ".").replace(/[^\d.]/g, "");
    var n = Number(zahl);
    if (!isFinite(n) || n <= 0) return null;
    if (mm || (!einheitM && n > 20)) n = n / 1000;
    if (n > 20) return null;
    return Math.round(n * 1000) / 1000;
  }

  function deZahl(n) {
    var text = String(Math.round(n * 1000) / 1000);
    return text.replace(".", ",");
  }

  function slugVon(karte) {
    var link = karte.querySelector("a[href*='/produkt/']");
    if (!link) return "";
    var treffer = link.getAttribute("href").match(/\/produkt\/([^/?#]+)/);
    return treffer ? decodeURIComponent(treffer[1]) : "";
  }

  function massAus(karte, map, achse) {
    var produkt = map[slugVon(karte)];
    var attr = produkt && produkt.attr ? produkt.attr : {};
    var wert = meter(attr[achse]);
    if (wert != null) return wert;
    var kicker = karte.querySelector("p");
    var text = kicker ? kicker.textContent : "";
    var paar = String(text).match(/(\d+(?:[.,]\d+)?)\s*(mm|m)?\s*[×x]\s*(\d+(?:[.,]\d+)?)\s*(mm|m)?/i);
    if (!paar) return null;
    var roh = achse === "hoehe" ? paar[3] + (paar[4] || paar[2] || "") : paar[1] + (paar[2] || "");
    return meter(roh);
  }

  function katalogPfad() {
    var pfad = location.pathname || "";
    return /\/mieten\/$/.test(pfad) || /\/mieten\/index\.html$/.test(pfad)
      || /\/kaufen\/$/.test(pfad) || /\/kaufen\/index\.html$/.test(pfad);
  }

  function zaunOderGitter() {
    if (!katalogPfad()) return false;
    var params = new URLSearchParams(location.search);
    var gruppe = params.get("gruppe") || "";
    var kat = params.get("kat") || "";
    var teil = params.get("teil") || "";
    if (/\/mieten\/$/.test(location.pathname) || /\/mieten\/index\.html$/.test(location.pathname)) {
      if (gruppe && gruppe !== "zaun") return false;
      return !teil || teil === "zaun" || teil === "gitter";
    }
    if (gruppe && gruppe !== "zaun") return false;
    if (teil && teil !== "zaun" && teil !== "gitter") return false;
    return !kat || kat === "bauzaune" || kat === "gitter";
  }

  function optionen(werte) {
    return werte.slice().sort(function (a, b) { return a - b; }).map(function (wert) {
      return { wert: String(wert), text: deZahl(wert) + " m" };
    });
  }

  function zaehle(bar) {
    var n = 0;
    bar.querySelectorAll("select").forEach(function (feld) { if (feld.value) n += 1; });
    var knopf = bar.querySelector("[data-filter-auf]");
    if (knopf) knopf.textContent = n ? "Filter (" + n + ")" : "Filter";
  }

  function wende(map) {
    var bar = document.querySelector(".katalog-filter");
    if (!bar) return;
    var laenge = bar.querySelector('[data-filter="laenge"]').value;
    var hoehe = bar.querySelector('[data-filter="hoehe"]').value;
    document.querySelectorAll("#kauf-liste > .tile, #kauf-liste > article, .kauf-board .tiles > .tile, .kauf-board .tiles > article").forEach(function (karte) {
      var lang = massAus(karte, map, "breite");
      var hoch = massAus(karte, map, "hoehe");
      var weg = (laenge && String(lang) !== laenge) || (hoehe && String(hoch) !== hoehe);
      karte.classList.toggle("filter-aus", !!weg);
    });
    zaehle(bar);
    if (window.AMK_KATALOG && window.AMK_KATALOG.seite) window.AMK_KATALOG.seite();
  }

  function baue(map) {
    var alt = document.querySelector(".katalog-filter");
    if (!zaunOderGitter()) {
      if (alt) alt.remove();
      document.querySelectorAll(".filter-aus").forEach(function (karte) { karte.classList.remove("filter-aus"); });
      return;
    }
    var laengen = {};
    var hoehen = {};
    document.querySelectorAll("#kauf-liste > .tile, #kauf-liste > article, .tiles > .tile, .tiles > article").forEach(function (karte) {
      var lang = massAus(karte, map, "breite");
      var hoch = massAus(karte, map, "hoehe");
      if (lang != null) laengen[lang] = true;
      if (hoch != null) hoehen[hoch] = true;
    });
    var langListe = optionen(Object.keys(laengen).map(Number));
    var hochListe = optionen(Object.keys(hoehen).map(Number));
    if (!langListe.length && !hochListe.length) {
      if (alt) alt.remove();
      return;
    }
    var bar = alt || document.createElement("div");
    bar.className = "katalog-filter";
    var vorherL = bar.querySelector('[data-filter="laenge"]');
    var vorherH = bar.querySelector('[data-filter="hoehe"]');
    var merkL = vorherL ? vorherL.value : "";
    var merkH = vorherH ? vorherH.value : "";
    bar.innerHTML = "";
    var knopf = document.createElement("button");
    knopf.type = "button";
    knopf.className = "btn filter-auf";
    knopf.setAttribute("data-filter-auf", "");
    knopf.setAttribute("aria-expanded", "false");
    knopf.textContent = "Filter";
    var sheet = document.createElement("div");
    sheet.className = "filter-sheet";
    sheet.hidden = true;
    function select(name, label, liste, merk) {
      var wrap = document.createElement("label");
      wrap.appendChild(document.createTextNode(label));
      var feld = document.createElement("select");
      feld.setAttribute("data-filter", name);
      var alle = document.createElement("option");
      alle.value = "";
      alle.textContent = "Alle";
      feld.appendChild(alle);
      liste.forEach(function (eintrag) {
        var option = document.createElement("option");
        option.value = eintrag.wert;
        option.textContent = eintrag.text;
        if (eintrag.wert === merk) option.selected = true;
        feld.appendChild(option);
      });
      wrap.appendChild(feld);
      sheet.appendChild(wrap);
    }
    select("laenge", "Länge", langListe, merkL);
    select("hoehe", "Höhe", hochListe, merkH);
    var fuss = document.createElement("div");
    fuss.className = "filter-fuss";
    var zeigen = document.createElement("button");
    zeigen.type = "button";
    zeigen.className = "btn";
    zeigen.textContent = "Ergebnisse anzeigen";
    var zurueck = document.createElement("button");
    zurueck.type = "button";
    zurueck.className = "btn btn-line";
    zurueck.textContent = "Zurücksetzen";
    fuss.appendChild(zeigen);
    fuss.appendChild(zurueck);
    sheet.appendChild(fuss);
    function zaehlStand() {
      var n = 0;
      document.querySelectorAll("#kauf-liste > .tile, #kauf-stapel .tiles > article, #schilder-bereich .tiles > article").forEach(function (karte) {
        if (karte.classList.contains("filter-aus") || karte.hidden || karte.closest("[hidden]") || karte.closest(".katalog-weg")) return;
        n += 1;
      });
      zeigen.textContent = n + " Ergebnisse anzeigen";
    }
    zaehlStand();
    bar.appendChild(knopf);
    bar.appendChild(sheet);
    knopf.addEventListener("click", function () {
      sheet.hidden = !sheet.hidden;
      knopf.setAttribute("aria-expanded", sheet.hidden ? "false" : "true");
    });
    zeigen.addEventListener("click", function () {
      sheet.hidden = true;
      knopf.setAttribute("aria-expanded", "false");
    });
    zurueck.addEventListener("click", function () {
      sheet.querySelectorAll("select").forEach(function (feld) { feld.value = ""; });
      wende(map);
      zaehlStand();
    });
    bar.addEventListener("change", function () { wende(map); zaehlStand(); });
    if (!alt) {
      var leiste = document.getElementById("kauf-leiste");
      var ziel = document.getElementById("kauf-liste") || document.querySelector(".kauf-board .tiles");
      if (leiste) leiste.insertAdjacentElement("afterend", bar);
      else if (ziel && ziel.parentNode) ziel.parentNode.insertBefore(bar, ziel);
      else return;
    }
    wende(map);
  }

  function start() {
    laden().then(function (map) {
      baue(map);
      window.addEventListener("popstate", function () { baue(map); });
    });
  }

  if (document.readyState === "complete") start();
  else window.addEventListener("load", start);
})();
