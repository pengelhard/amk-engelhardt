import {
  aktuellBildId,
  entwurfBody as baueEntwurf,
  imEntwurf as kernImEntwurf,
  sammelAktion,
  sortierungNachReihe,
} from "./entwurf-kern.mjs";

(function () {
  var ENTWURF = "amk-admin-entwurf";
  var LIVE = "amk-admin-optimistisch";
  var FELDER = ["status", "mieten", "kaufen", "kategorie", "unterkategorie"];
  var STATUS = [
    ["verfuegbar", "Sichtbar"],
    ["ausgeblendet", "Ausgeblendet"],
    ["verkauft", "Verkauft"],
    ["demnaechst", "Demnächst"],
  ];
  var PILLS = [
    ["alle", "Alle"],
    ["sichtbar", "Sichtbar"],
    ["ausgeblendet", "Ausgeblendet"],
    ["verkauft", "Verkauft"],
    ["demnaechst", "Demnächst"],
    ["kauf", "Nur Kaufen"],
    ["foto", "Ohne Foto"],
    ["entwurf", "Im Entwurf"],
  ];

  var katalog = null;
  var nachSlug = new Map();
  var entwurf = lese(ENTWURF) || {};
  var optimistisch = lese(LIVE) || {};
  var bereich = "karten";
  var pill = "alle";
  var seite = 60;
  var suchtext = "";
  var verlaufOffen = false;
  var fraglich = "";
  var STUFE = "amk-admin-stufe2";
  var stufe = lese(STUFE) || { felder: {}, neu: {}, bilder: {}, taxonomie: null, aktuelles: null, texte: null };
  if (!stufe.felder) stufe.felder = {};
  if (!stufe.neu) stufe.neu = {};
  stufe.bilder = {};
  try { stufe.bilder = JSON.parse(sessionStorage.getItem(STUFE + "-bilder") || "{}") || {}; } catch { stufe.bilder = {}; }
  var inhalte = null;
  var bereichName = "sortiment";
  var editorSlug = "";
  var editorNeu = false;
  var editorSnapshot = "";
  var editorZuErlaubt = false;
  var editorBasis = null;
  var zubehoerWahl = [];
  var cropBild = null;
  var cropUrl = "";
  var auswahl = new Set();
  var auswahlModus = false;
  var ziehSlug = "";
  var aktuellDaten = null;
  var aktuellIndex = -1;
  var BEREICHE = ["sortiment", "freigabe", "kategorien", "papier", "inhalte", "verlauf"];

  var login = document.getElementById("login");
  var app = document.getElementById("app");
  var liste = document.getElementById("liste");
  var zahl = document.getElementById("zahl");
  var mehr = document.getElementById("mehr");

  function lese(key) {
    try {
      return JSON.parse(localStorage.getItem(key) || "null");
    } catch {
      return null;
    }
  }

  function schreibe(key, wert) {
    try {
      localStorage.setItem(key, JSON.stringify(wert));
    } catch {
      /* Entwurf bleibt im Speicher dieser Seite. */
    }
  }

  function falten(text) {
    return String(text || "")
      .toLocaleLowerCase("de")
      .replace(/ä/g, "ae")
      .replace(/ö/g, "oe")
      .replace(/ü/g, "ue")
      .replace(/ß/g, "ss");
  }

  function statusName(wert) {
    for (var i = 0; i < STATUS.length; i += 1) {
      if (STATUS[i][0] === wert) return STATUS[i][1];
    }
    return wert || "Unbekannt";
  }

  function feldName(key) {
    if (key === "status") return "Status";
    if (key === "mieten") return "Mieten";
    if (key === "kaufen") return "Kaufen";
    if (key === "kategorie") return "Hauptkategorie";
    return "Unterkategorie";
  }

  function wertText(key, wert) {
    if (key === "status") return statusName(wert);
    if (key === "mieten" || key === "kaufen") return wert ? "an" : "aus";
    return String(wert || "leer");
  }

  function rolleName(rolle) {
    return rolle === "admin" ? "Admin" : "Redaktion";
  }

  function el(name, klasse, text) {
    var knoten = document.createElement(name);
    if (klasse) knoten.className = klasse;
    if (text != null) knoten.textContent = text;
    return knoten;
  }

  function menschlich(text) {
    return String(text || "")
      .replace(/Cloudflare Pages/gi, "den Server")
      .replace(/damit ein Commit reicht/gi, "auf einmal")
      .replace(/\bCommit\b/g, "Veröffentlichung")
      .replace(/\bRepo\b/g, "Bestand")
      .replace(/inhalte\.json/gi, "die Inhalte")
      .replace(/KK-Import/g, "Katalog")
      .replace(/Pages CMS/g, "den weiteren Editor");
  }

  function toast(text) {
    var knoten = document.getElementById("toast");
    if (!knoten) return;
    knoten.hidden = !text;
    knoten.textContent = text || "";
    if (!text) return;
    window.clearTimeout(toast._timer);
    toast._timer = window.setTimeout(function () {
      knoten.hidden = true;
      knoten.textContent = "";
    }, 5000);
  }

  function userIdVon(roh) {
    var text = falten(roh).replace(/\s+/g, " ").trim();
    if (text === "michael" || text === "michael engelhardt") return "michael";
    if (text === "peter" || text === "peter engelhard") return "peter";
    return String(roh || "").trim();
  }

  function frage(opts) {
    return new Promise(function (resolve) {
      var dialog = document.getElementById("dialog");
      var ok = document.getElementById("dialog-ok");
      var abbruch = document.getElementById("dialog-abbruch");
      var fehler = document.getElementById("dialog-fehler");
      var erledigt = false;
      document.getElementById("dialog-titel").textContent = opts.titel || "";
      document.getElementById("dialog-text").textContent = opts.text || "";
      var liste = document.getElementById("dialog-liste");
      liste.replaceChildren();
      (opts.liste || []).forEach(function (zeile) { liste.appendChild(el("li", "", zeile)); });
      var extra = document.getElementById("dialog-extra");
      extra.replaceChildren();
      if (opts.extra) extra.appendChild(opts.extra);
      fehler.hidden = true;
      fehler.textContent = "";
      ok.textContent = opts.ok || "Bestätigen";
      abbruch.hidden = opts.nurHinweis === true;
      abbruch.textContent = opts.abbruch || "Abbrechen";
      ok.disabled = false;
      function fertig(wert) {
        if (erledigt) return;
        erledigt = true;
        ok.removeEventListener("click", beiOk);
        abbruch.removeEventListener("click", beiAb);
        dialog.removeEventListener("close", beiClose);
        resolve(wert);
      }
      function beiAb() { dialog.close(); }
      function beiClose() { fertig(false); }
      async function beiOk() {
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
        var aus = opts.wert ? opts.wert() : true;
        dialog.removeEventListener("close", beiClose);
        dialog.close();
        fertig(aus);
      }
      ok.addEventListener("click", beiOk);
      abbruch.addEventListener("click", beiAb);
      dialog.addEventListener("close", beiClose);
      dialog.showModal();
      (opts.fokus || abbruch).focus();
    });
  }

  function rasterZeichnen(ctx, breite, hoehe) {
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,.72)";
    ctx.lineWidth = 1;
    var i;
    for (i = 1; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo((breite * i) / 3, 0);
      ctx.lineTo((breite * i) / 3, hoehe);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, (hoehe * i) / 3);
      ctx.lineTo(breite, (hoehe * i) / 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  function cropZiehen(canvasId, xId, yId, zeichnen) {
    var canvas = document.getElementById(canvasId);
    if (!canvas) return;
    var drag = null;
    canvas.addEventListener("pointerdown", function (event) {
      canvas.setPointerCapture(event.pointerId);
      drag = {
        x: event.clientX,
        y: event.clientY,
        px: Number(document.getElementById(xId).value),
        py: Number(document.getElementById(yId).value),
      };
    });
    canvas.addEventListener("pointermove", function (event) {
      if (!drag) return;
      var rect = canvas.getBoundingClientRect();
      var x = drag.px - ((event.clientX - drag.x) / Math.max(rect.width, 1)) * 1000;
      var y = drag.py - ((event.clientY - drag.y) / Math.max(rect.height, 1)) * 1000;
      document.getElementById(xId).value = String(Math.max(0, Math.min(1000, x)));
      document.getElementById(yId).value = String(Math.max(0, Math.min(1000, y)));
      zeichnen();
    });
    function los(event) {
      drag = null;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    }
    canvas.addEventListener("pointerup", los);
    canvas.addEventListener("pointercancel", los);
  }

  var TEXT_LABEL = {
    mieten: "Mieten", kaufen: "Kaufen", aktuelles: "Aktuelles und Angebote", aktuellesKurz: "Aktuelles, kurz",
    leistungen: "Leistungen", kontakt: "Kontakt", anfrage: "Anfrage", anfrageStart: "Anfragekorb",
    start: "Startseite", ueber: "Über uns", impressum: "Impressum", datenschutz: "Datenschutz",
    anrufen: "Anrufen", whatsapp: "WhatsApp", waText: "WhatsApp-Text", menu: "Menü",
    menuOeffnen: "Menü öffnen", menuSchliessen: "Menü schließen", suche: "Suche",
    sucheSchliessen: "Suche schließen", artikelSuchen: "Artikel suchen", platzhalterSuche: "Suchfeld",
    alle: "Alle", alleTreffer: "Alle Treffer", alleAnzeigen: "Alle anzeigen", keineTreffer: "Keine Treffer",
    preis: "Preis-Hinweis", firma: "Firma", angebot: "Angebot", recht: "Recht",
    mailOeffnet: "Hinweis E-Mail", versandFehler: "Hinweis Versand", wirdGesendet: "Hinweis Senden",
    angebotAnfordern: "Angebot anfordern", korbEins: "In den Anfragekorb", korbZwei: "Anfrage stellen",
  };

  function bildUrl(pfad) {
    if (!pfad || /^(?:[a-z]+:|\/\/)/i.test(pfad) || pfad.includes("..") || pfad.startsWith("/") || pfad.startsWith("\\")) return "";
    return "../" + pfad;
  }

  async function api(pfad, optionen) {
    var res;
    try {
      res = await fetch("../api/admin/" + pfad, Object.assign({
        credentials: "same-origin",
        cache: "no-store",
        headers: { accept: "application/json" },
      }, optionen || {}));
    } catch {
      return { ok: false, netz: true, daten: { fehler: "Keine Verbindung. Bitte später erneut versuchen." } };
    }
    var daten = null;
    try {
      daten = await res.json();
    } catch {
      daten = { fehler: "Die Antwort war nicht lesbar. Bitte später erneut versuchen." };
    }
    return { ok: res.ok, status: res.status, daten: daten || {} };
  }

  function serverFelder(produkt) {
    return {
      status: produkt.status,
      mieten: produkt.mieten === true,
      kaufen: produkt.kaufen === true,
      kategorie: produkt.kategorie || "",
      unterkategorie: produkt.unterkategorie || "",
    };
  }

  function basisFelder(produkt) {
    var felder = serverFelder(produkt);
    var opt = optimistisch[produkt.slug];
    if (!opt) return felder;
    var gleich = FELDER.every(function (key) {
      return !Object.prototype.hasOwnProperty.call(opt, key) || opt[key] === felder[key];
    });
    if (gleich) {
      delete optimistisch[produkt.slug];
      schreibe(LIVE, optimistisch);
      return felder;
    }
    FELDER.forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(opt, key)) felder[key] = opt[key];
    });
    return felder;
  }

  function standVon(slug) {
    var produkt = nachSlug.get(slug);
    var basis = basisFelder(produkt);
    var patch = entwurf[slug] || {};
    var ist = Object.assign({}, basis);
    FELDER.forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(patch, key)) ist[key] = patch[key];
    });
    return { basis: basis, ist: ist, patch: patch };
  }

  function regel(ist) {
    return ist.status === "verfuegbar" && !ist.mieten && !ist.kaufen;
  }

  function speichereStufe() {
    var kopie = {
      felder: stufe.felder,
      neu: stufe.neu,
      taxonomie: stufe.taxonomie,
      aktuelles: stufe.aktuelles,
      texte: stufe.texte,
    };
    try {
      localStorage.setItem(STUFE, JSON.stringify(kopie));
      if (stufe.bilder && Object.keys(stufe.bilder).length) {
        sessionStorage.setItem(STUFE + "-bilder", JSON.stringify(stufe.bilder));
      }
    } catch {
      /* Bilder bleiben im Speicher dieser Seite. */
    }
  }

  function istPapierkorb(slug) {
    var extra = (stufe.neu[slug] && stufe.neu[slug].felder) || stufe.felder[slug] || {};
    if (Object.prototype.hasOwnProperty.call(extra, "papierkorb")) return extra.papierkorb === true;
    var produkt = nachSlug.get(slug);
    return !!(produkt && produkt.papierkorb);
  }

  function setze(slug, key, wert) {
    if (stufe.neu[slug]) {
      stufe.neu[slug].felder[key] = wert;
      var karteNeu = nachSlug.get(slug);
      if (karteNeu && ["status", "mieten", "kaufen", "kategorie", "unterkategorie", "name"].indexOf(key) >= 0) {
        karteNeu[key] = wert;
      }
      speichereStufe();
      zeichneKarte(slug);
      zeichneLeiste();
      zeichneZahl();
      return;
    }
    var stand = standVon(slug);
    var patch = Object.assign({}, stand.patch);
    if (stand.basis[key] === wert) delete patch[key];
    else patch[key] = wert;
    if (Object.keys(patch).length) entwurf[slug] = patch;
    else delete entwurf[slug];
    schreibe(ENTWURF, entwurf);
    zeichneKarte(slug);
    zeichneLeiste();
    zeichneZahl();
  }

  function unterListe(label, aktuell) {
    var gruppe = (katalog.taxonomie.gruppen || []).find(function (eintrag) { return eintrag.label === label; });
    var listeUnter = [];
    ((gruppe && gruppe.kategorien) || []).forEach(function (kategorie) {
      (kategorie.unter || []).forEach(function (name) {
        if (!listeUnter.includes(name)) listeUnter.push(name);
      });
    });
    if (aktuell && !listeUnter.includes(aktuell)) listeUnter.unshift(aktuell);
    return listeUnter;
  }

  function gefiltert() {
    var haupt = document.getElementById("haupt").value;
    var unter = document.getElementById("unter").value;
    var nadel = falten(suchtext).trim();
    return katalog.produkte.filter(function (produkt) {
      if (bereich === "karten" && !produkt.istKatalogkarte) return false;
      if (istPapierkorb(produkt.slug)) return false;
      var ist = standVon(produkt.slug).ist;
      if (haupt && ist.kategorie !== haupt) return false;
      if (unter && ist.unterkategorie !== unter) return false;
      if (pill === "sichtbar" && ist.status !== "verfuegbar") return false;
      if (pill === "ausgeblendet" && ist.status !== "ausgeblendet") return false;
      if (pill === "verkauft" && ist.status !== "verkauft") return false;
      if (pill === "demnaechst" && ist.status !== "demnaechst") return false;
      if (pill === "kauf" && !(ist.kaufen && !ist.mieten)) return false;
      if (pill === "foto" && produkt.hatFoto) return false;
      if (pill === "entwurf" && !imEntwurf(produkt.slug)) return false;
      if (!nadel) return true;
      var heu = falten(produkt.name + " " + produkt.artikelnummer + " " + produkt.slug);
      return heu.includes(nadel);
    }).sort(function (a, b) {
      var delta = sortWert(a.slug) - sortWert(b.slug);
      if (delta) return delta;
      return String(a.name || a.slug).localeCompare(String(b.name || b.slug), "de");
    });
  }

  function imEntwurf(slug) {
    return kernImEntwurf(entwurf, stufe, slug);
  }

  function sortWert(slug) {
    var neu = stufe.neu[slug] && stufe.neu[slug].felder;
    if (neu && Number.isFinite(neu.sortierung)) return neu.sortierung;
    var extra = stufe.felder[slug];
    if (extra && Number.isFinite(extra.sortierung)) return extra.sortierung;
    var produkt = nachSlug.get(slug);
    return produkt && Number.isFinite(produkt.sortierung) ? produkt.sortierung : 1000;
  }

  function zeichneZahl() {
    var alle = katalog.produkte.filter(function (produkt) { return produkt.istKatalogkarte; }).length;
    var gesamt = katalog.produkte.length;
    document.getElementById("bereich-karten").textContent = "Katalogkarten (" + alle + ")";
    document.getElementById("bereich-alle").textContent = "Alle inkl. Verkehrszeichen (" + gesamt + ")";
    var treffer = gefiltert();
    zahl.textContent = treffer.length + (treffer.length === 1 ? " Produkt" : " Produkte");
    var filterN = 0;
    if (document.getElementById("haupt").value) filterN += 1;
    if (document.getElementById("unter").value) filterN += 1;
    if (pill !== "alle") filterN += 1;
    if (bereich !== "karten") filterN += 1;
    document.getElementById("filter-zahl").textContent = filterN ? "(" + filterN + ")" : "";
    var frei = katalog.produkte.filter(function (produkt) {
      return produkt.istKatalogkarte && !istPapierkorb(produkt.slug) && standVon(produkt.slug).ist.status === "ausgeblendet";
    }).length;
    document.getElementById("freigabe-zahl").textContent = String(frei);
    document.getElementById("tab-freigabe-zahl").textContent = String(frei);
  }

  function schalter(text, an, klasse, klick) {
    var knopf = el("button", "schalt" + (klasse ? " " + klasse : "") + (an ? " ist-an" : ""), text);
    knopf.type = "button";
    knopf.setAttribute("aria-pressed", an ? "true" : "false");
    knopf.addEventListener("click", klick);
    return knopf;
  }

  function zeichneKarte(slug) {
    var produkt = nachSlug.get(slug);
    var alt = liste.querySelector('[data-slug="' + slug + '"]');
    var stand = standVon(slug);
    var ist = stand.ist;
    var karte = el("article", "zeile" + (imEntwurf(slug) ? " ist-entwurf" : ""));
    karte.dataset.slug = slug;
    var werk = el("div", "zeile-werk");
    var wahl = document.createElement("input");
    wahl.type = "checkbox";
    wahl.className = "wahl";
    wahl.checked = auswahl.has(slug);
    wahl.setAttribute("aria-label", "Auswählen: " + (produkt.name || slug));
    wahl.addEventListener("change", function () {
      if (wahl.checked) auswahl.add(slug);
      else auswahl.delete(slug);
      zeichneSammel();
    });
    var zieh = el("button", "zieh", "Ziehen");
    zieh.type = "button";
    zieh.draggable = true;
    zieh.setAttribute("aria-label", "Reihenfolge von " + (produkt.name || slug) + " ziehen");
    zieh.addEventListener("dragstart", function (event) {
      ziehSlug = slug;
      event.dataTransfer.setData("text/plain", slug);
      event.dataTransfer.effectAllowed = "move";
    });
    zieh.addEventListener("dragend", function () { ziehSlug = ""; });
    var hoch = el("button", "text-btn hoch", "Hoch");
    hoch.type = "button";
    hoch.addEventListener("click", function () { schritt(slug, -1); });
    var runter = el("button", "text-btn runter", "Runter");
    runter.type = "button";
    runter.addEventListener("click", function () { schritt(slug, 1); });
    werk.append(wahl, zieh, hoch, runter);
    karte.appendChild(werk);
    var vorschau = el("div", "vorschau");
    var url = bildUrl(produkt.bild);
    if (produkt.hatFoto && url) {
      var img = document.createElement("img");
      img.src = url;
      img.alt = "";
      img.width = 160;
      img.height = 120;
      img.loading = "lazy";
      img.decoding = "async";
      img.addEventListener("error", function () {
        vorschau.textContent = "Kein Foto";
        img.remove();
      });
      vorschau.appendChild(img);
    } else {
      vorschau.textContent = "Kein Foto";
    }
    var text = el("div", "text");
    var titelName = (stufe.felder[slug] && stufe.felder[slug].name) || produkt.name || slug;
    var titel = el("h2", "", titelName);
    var bearbeiten = el("button", "text-btn", "Bearbeiten");
    bearbeiten.type = "button";
    bearbeiten.addEventListener("click", function () { oeffneEditor(slug, false); });
    var meta = el("div", "meta");
    if (produkt.artikelnummer) meta.appendChild(el("span", "badge badge-nr", produkt.artikelnummer));
    if (produkt.kategorie) meta.appendChild(el("span", "badge", produkt.kategorie));
    if (produkt.unterkategorie) meta.appendChild(el("span", "badge", produkt.unterkategorie));
    if (imEntwurf(slug)) meta.appendChild(el("span", "badge badge-entwurf", "Im Entwurf"));
    text.appendChild(titel);
    text.appendChild(bearbeiten);
    text.appendChild(meta);
    var kats = el("div", "kategorien");
    var haupt = document.createElement("select");
    haupt.setAttribute("aria-label", "Hauptkategorie für " + (produkt.name || slug));
    var leerHaupt = el("option", "", "Hauptkategorie");
    leerHaupt.value = "";
    haupt.appendChild(leerHaupt);
    (katalog.taxonomie.gruppen || []).forEach(function (gruppe) {
      var option = el("option", "", gruppe.label);
      option.value = gruppe.label;
      if (gruppe.label === ist.kategorie) option.selected = true;
      haupt.appendChild(option);
    });
    if (ist.kategorie && ![].some.call(haupt.options, function (option) { return option.value === ist.kategorie; })) {
      var extra = el("option", "", ist.kategorie);
      extra.value = ist.kategorie;
      extra.selected = true;
      haupt.appendChild(extra);
    }
    var unter = document.createElement("select");
    unter.setAttribute("aria-label", "Unterkategorie für " + (produkt.name || slug));
    unterListe(ist.kategorie, ist.unterkategorie).forEach(function (name) {
      var option = el("option", "", name);
      option.value = name;
      if (name === ist.unterkategorie) option.selected = true;
      unter.appendChild(option);
    });
    haupt.addEventListener("change", function () {
      var naechste = unterListe(haupt.value, "")[0] || "";
      setze(slug, "kategorie", haupt.value);
      if (naechste) setze(slug, "unterkategorie", naechste);
    });
    unter.addEventListener("change", function () { setze(slug, "unterkategorie", unter.value); });
    kats.appendChild(haupt);
    kats.appendChild(unter);
    text.appendChild(kats);
    if (regel(ist)) {
      var hinweis = el("div", "hinweis");
      hinweis.appendChild(el("p", "", "Ohne Mieten und Kaufen ist das Produkt nirgends sichtbar – direkt ausblenden?"));
      var aus = el("button", "btn", "Direkt ausblenden");
      aus.type = "button";
      aus.addEventListener("click", function () { setze(slug, "status", "ausgeblendet"); });
      hinweis.appendChild(aus);
      text.appendChild(hinweis);
    }
    if (entwurf[slug]) {
      var weg = el("button", "text-btn", "Verwerfen");
      weg.type = "button";
      weg.addEventListener("click", function () {
        delete entwurf[slug];
        schreibe(ENTWURF, entwurf);
        zeichneListe();
        zeichneLeiste();
      });
      text.appendChild(weg);
    }
    var schalterBox = el("div", "schalter");
    var statusWahl = document.createElement("select");
    statusWahl.setAttribute("aria-label", "Status für " + (produkt.name || slug));
    STATUS.forEach(function (paar) {
      var option = el("option", "", paar[1]);
      option.value = paar[0];
      if (paar[0] === ist.status) option.selected = true;
      statusWahl.appendChild(option);
    });
    statusWahl.addEventListener("change", function () { setze(slug, "status", statusWahl.value); });
    schalterBox.appendChild(statusWahl);
    schalterBox.appendChild(schalter("Mieten", ist.mieten, "", function () { setze(slug, "mieten", !ist.mieten); }));
    schalterBox.appendChild(schalter("Kaufen", ist.kaufen, "ist-kauf", function () { setze(slug, "kaufen", !ist.kaufen); }));
    karte.appendChild(vorschau);
    karte.appendChild(text);
    karte.appendChild(schalterBox);
    if (alt) alt.replaceWith(karte);
    return karte;
  }

  function zeichneListe() {
    var treffer = gefiltert();
    liste.replaceChildren();
    if (!treffer.length) {
      var leer = el("div", "leer");
      leer.appendChild(el("p", "", "Keine Produkte gefunden"));
      var reset = el("button", "btn", "Filter zurücksetzen");
      reset.type = "button";
      reset.addEventListener("click", filterZurueck);
      leer.appendChild(reset);
      liste.appendChild(leer);
    }
    treffer.slice(0, seite).forEach(function (produkt) {
      liste.appendChild(zeichneKarte(produkt.slug));
    });
    mehr.hidden = treffer.length <= seite;
    mehr.textContent = "Weitere anzeigen (" + Math.max(treffer.length - seite, 0) + ")";
    zeichneZahl();
    zeichneKatTabs();
    zeichneSammel();
  }

  function passtOhneKategorie(produkt) {
    if (bereich === "karten" && !produkt.istKatalogkarte) return false;
    if (istPapierkorb(produkt.slug)) return false;
    var ist = standVon(produkt.slug).ist;
    if (pill === "sichtbar" && ist.status !== "verfuegbar") return false;
    if (pill === "ausgeblendet" && ist.status !== "ausgeblendet") return false;
    if (pill === "verkauft" && ist.status !== "verkauft") return false;
    if (pill === "demnaechst" && ist.status !== "demnaechst") return false;
    if (pill === "kauf" && !(ist.kaufen && !ist.mieten)) return false;
    if (pill === "foto" && produkt.hatFoto) return false;
    if (pill === "entwurf" && !imEntwurf(produkt.slug)) return false;
    var nadel = falten(suchtext).trim();
    if (!nadel) return true;
    return falten(produkt.name + " " + produkt.artikelnummer + " " + produkt.slug).includes(nadel);
  }

  function zeichneKatTabs() {
    var box = document.getElementById("kat-tabs");
    var chips = document.getElementById("unter-chips");
    if (!box || !chips || !katalog) return;
    var hauptWert = document.getElementById("haupt").value;
    var unterWert = document.getElementById("unter").value;
    function anzahl(haupt, unter) {
      return katalog.produkte.filter(function (produkt) {
        if (!passtOhneKategorie(produkt)) return false;
        var ist = standVon(produkt.slug).ist;
        if (haupt && ist.kategorie !== haupt) return false;
        if (unter && ist.unterkategorie !== unter) return false;
        return true;
      }).length;
    }
    box.replaceChildren();
    var alle = el("button", "kat-tab", "Alle (" + anzahl("", "") + ")");
    alle.type = "button";
    alle.setAttribute("role", "tab");
    alle.setAttribute("aria-selected", hauptWert ? "false" : "true");
    if (!hauptWert) alle.classList.add("ist-an");
    alle.addEventListener("click", function () {
      var haupt = document.getElementById("haupt");
      if (!haupt.value) return;
      haupt.value = "";
      haupt.dispatchEvent(new Event("change"));
    });
    box.appendChild(alle);
    (katalog.taxonomie.gruppen || []).forEach(function (gruppe) {
      var knopf = el("button", "kat-tab", gruppe.label + " (" + anzahl(gruppe.label, "") + ")");
      knopf.type = "button";
      knopf.setAttribute("role", "tab");
      var an = gruppe.label === hauptWert;
      knopf.setAttribute("aria-selected", an ? "true" : "false");
      knopf.classList.toggle("ist-an", an);
      knopf.addEventListener("click", function () {
        var haupt = document.getElementById("haupt");
        if (haupt.value === gruppe.label) return;
        haupt.value = gruppe.label;
        haupt.dispatchEvent(new Event("change"));
      });
      box.appendChild(knopf);
    });
    chips.replaceChildren();
    if (!hauptWert) {
      chips.hidden = true;
      return;
    }
    chips.hidden = false;
    unterListe(hauptWert, "").forEach(function (name) {
      var chip = el("button", "unter-chip" + (name === unterWert ? " ist-an" : ""), name + " (" + anzahl(hauptWert, name) + ")");
      chip.type = "button";
      chip.setAttribute("aria-pressed", name === unterWert ? "true" : "false");
      chip.addEventListener("click", function () {
        var unter = document.getElementById("unter");
        unter.value = unter.value === name ? "" : name;
        seite = 60;
        zeichneListe();
      });
      chips.appendChild(chip);
    });
  }

  function zeichneSammel() {
    var box = document.getElementById("sammel");
    if (!box) return;
    var zahlWahl = document.getElementById("sammel-zahl");
    var n = auswahl.size;
    box.hidden = !auswahlModus;
    var text;
    if (n === 1) text = "1 Produkt ausgewählt";
    else text = n + " Produkte ausgewählt";
    zahlWahl.textContent = text;
    ["sammel-sichtbar", "sammel-aus", "sammel-kat-btn", "sammel-papier"].forEach(function (id) {
      var knopf = document.getElementById(id);
      if (knopf) knopf.disabled = auswahl.size === 0;
    });
    aktualisiereWebsiteLink();
  }

  function wendeReihe(slugs) {
    var werte = {};
    slugs.forEach(function (slug) { werte[slug] = sortWert(slug); });
    var neu = sortierungNachReihe(werte, slugs);
    Object.keys(neu).forEach(function (slug) {
      if (stufe.neu[slug]) {
        stufe.neu[slug].felder.sortierung = neu[slug];
        return;
      }
      if (!stufe.felder[slug]) stufe.felder[slug] = {};
      var produkt = nachSlug.get(slug);
      if (produkt && produkt.sortierung === neu[slug]) delete stufe.felder[slug].sortierung;
      else stufe.felder[slug].sortierung = neu[slug];
      if (!Object.keys(stufe.felder[slug]).length) delete stufe.felder[slug];
    });
    speichereStufe();
    zeichneListe();
    zeichneLeiste();
  }

  function schritt(slug, delta) {
    var slugs = gefiltert().map(function (produkt) { return produkt.slug; });
    var von = slugs.indexOf(slug);
    var nach = von + delta;
    if (von < 0 || nach < 0 || nach >= slugs.length) return;
    var tmp = slugs[von];
    slugs[von] = slugs[nach];
    slugs[nach] = tmp;
    wendeReihe(slugs);
    window.requestAnimationFrame(function () {
      var karte = liste.querySelector('[data-slug="' + slug + '"]');
      if (karte) karte.scrollIntoView({ block: "nearest" });
    });
  }

  function verschiebe(slug, zielSlug, hinter) {
    if (!slug || slug === zielSlug) return;
    var slugs = gefiltert().map(function (produkt) { return produkt.slug; });
    var von = slugs.indexOf(slug);
    var nach = slugs.indexOf(zielSlug);
    if (von < 0 || nach < 0) return;
    slugs.splice(von, 1);
    var ziel = slugs.indexOf(zielSlug);
    slugs.splice(hinter ? ziel + 1 : ziel, 0, slug);
    wendeReihe(slugs);
    window.requestAnimationFrame(function () {
      var karte = liste.querySelector('[data-slug="' + slug + '"]');
      if (karte) karte.scrollIntoView({ block: "nearest" });
    });
  }

  function filterZurueck() {
    suchtext = "";
    document.getElementById("suche").value = "";
    document.getElementById("haupt").value = "";
    document.getElementById("unter").value = "";
    pill = "alle";
    bereich = "karten";
    document.querySelectorAll("#pills .pill").forEach(function (knopf, index) {
      var an = index === 0;
      knopf.classList.toggle("ist-an", an);
      knopf.setAttribute("aria-pressed", an ? "true" : "false");
    });
    document.getElementById("bereich-karten").classList.add("ist-an");
    document.getElementById("bereich-karten").setAttribute("aria-pressed", "true");
    document.getElementById("bereich-alle").classList.remove("ist-an");
    document.getElementById("bereich-alle").setAttribute("aria-pressed", "false");
    seite = 60;
    zeichneListe();
  }

  async function sammelAnwenden(typ) {
    var slugs = Array.from(auswahl);
    if (!slugs.length) return;
    var aktion = { typ: typ };
    if (typ === "kategorie") {
      aktion.kategorie = document.getElementById("sammel-kat").value;
      aktion.unterkategorie = document.getElementById("sammel-unter").value;
      if (!aktion.kategorie || !aktion.unterkategorie) return;
    }
    if (typ === "papier") {
      var mit = slugs.filter(function (slug) { return verweiseAuf(slug).length; });
      aktion.loesen = {};
      if (mit.length) {
        var text = mit.map(function (slug) {
          var produkt = nachSlug.get(slug);
          return ((produkt && produkt.name) || slug) + ": " + verweiseAuf(slug).join(", ");
        }).join("\n");
        var ja = await frage({
          titel: "In den Papierkorb legen?",
          text: text + "\n\nDiese Verknüpfungen lösen und die Auswahl in den Papierkorb legen?",
          ok: "In Papierkorb",
        });
        if (!ja) return;
        mit.forEach(function (slug) { aktion.loesen[slug] = true; });
      }
    }
    var ergebnis = sammelAktion(entwurf, stufe, slugs, aktion, {
      basis: function (slug) { return standVon(slug).basis; },
      verweise: verweiseAuf,
    });
    entwurf = ergebnis.entwurf;
    stufe.felder = ergebnis.stufe.felder;
    stufe.neu = ergebnis.stufe.neu;
    schreibe(ENTWURF, entwurf);
    speichereStufe();
    zeichneListe();
    zeichneLeiste();
  }

  function aenderungen() {
    var zeilen = [];
    Object.keys(entwurf).forEach(function (slug) {
      var produkt = nachSlug.get(slug);
      if (!produkt) return;
      var stand = standVon(slug);
      FELDER.forEach(function (key) {
        if (!Object.prototype.hasOwnProperty.call(stand.patch, key)) return;
        zeilen.push({
          slug: slug,
          name: produkt.name || slug,
          text: feldName(key) + ": " + wertText(key, stand.basis[key]) + " → " + wertText(key, stand.ist[key]),
        });
      });
    });
    return zeilen;
  }

  function feldEtikett(key) {
    var map = {
      name: "Name", kurzbeschreibung: "Kurztext", kurzmass: "Maßzeile", beschreibung: "Beschreibung",
      status: "Status", mieten: "Mieten", kaufen: "Kaufen", kategorie: "Kategorie", unterkategorie: "Unterkategorie",
      sortierung: "Reihenfolge", papierkorb: "Papierkorb", technische_daten: "Technik", zubehoer: "Zubehör",
      bilder: "Foto", artikelnummer: "Artikelnummer", einzelstueck: "Einzelstück",
    };
    return map[key] || key;
  }

  function aktionText(aktion) {
    if (aktion.typ === "umbenennen") return "„" + (aktion.von || "") + "“ heißt jetzt „" + (aktion.nach || "") + "“";
    if (aktion.typ === "anlegen") return "„" + (aktion.name || "") + "“ angelegt";
    if (aktion.typ === "loeschen") return "„" + (aktion.name || "") + "“ gelöscht";
    if (aktion.typ === "umhaengen") return "Produkte von „" + (aktion.von || "") + "“ nach „" + (aktion.nach || "") + "“";
    if (aktion.typ === "sortieren") return "Reihenfolge geändert";
    return aktion.typ || "geändert";
  }

  function stufeZeilen() {
    var zeilen = [];
    Object.keys(stufe.neu).forEach(function (slug) {
      zeilen.push({ slug: slug, name: stufe.neu[slug].felder.name || slug, text: "neu angelegt" });
    });
    Object.keys(stufe.felder).forEach(function (slug) {
      var produkt = nachSlug.get(slug);
      var namen = Object.keys(stufe.felder[slug]).filter(function (key) { return key !== "loesen"; }).map(feldEtikett);
      var name = (stufe.felder[slug] && stufe.felder[slug].name) || (produkt && produkt.name) || slug;
      zeilen.push({ slug: slug, name: name, text: (namen.join(", ") || "Angaben") + " geändert" });
    });
    if (stufe.taxonomie && stufe.taxonomie.aktionen) {
      stufe.taxonomie.aktionen.forEach(function (aktion) {
        zeilen.push({ slug: "taxonomie", name: aktion.gruppe || "Kategorie", text: aktionText(aktion) });
      });
    }
    if (stufe.aktuelles) zeilen.push({ slug: "aktuelles", name: "Aktuelles", text: stufe.aktuelles.length + " Einträge geändert" });
    if (stufe.texte && Object.keys(stufe.texte).length) {
      zeilen.push({ slug: "texte", name: "Beschriftungen", text: Object.keys(stufe.texte).length + " Texte geändert" });
    }
    return zeilen;
  }

  function diffGruppen(zeilen) {
    var map = new Map();
    zeilen.forEach(function (zeile) {
      var key = zeile.slug + "\0" + zeile.name;
      if (!map.has(key)) map.set(key, { name: zeile.name, teile: [] });
      map.get(key).teile.push(zeile.text);
    });
    return Array.from(map.values()).map(function (eintrag) {
      return eintrag.name + ": " + eintrag.teile.join("; ");
    });
  }

  function zeichneLeiste() {
    var box = document.getElementById("entwurf");
    var zeilen = aenderungen().concat(stufeZeilen());
    var slugs = new Set(zeilen.map(function (zeile) { return zeile.slug; }));
    var verletzt = Object.keys(entwurf).some(function (slug) { return regel(standVon(slug).ist); });
    var hat = zeilen.length > 0 && !app.hidden;
    box.hidden = !hat;
    document.documentElement.classList.toggle("hat-entwurf", hat);
    var produkte = slugs.size;
    var menge;
    if (zeilen.length === 1) menge = "1 Änderung";
    else menge = zeilen.length + " Änderungen";
    document.getElementById("entwurf-text").textContent = hat
      ? menge + " · " + produkte + (produkte === 1 ? " betroffen" : " betroffen")
      : "";
    var live = document.getElementById("hinweis-live");
    if (live && !app.hidden) live.textContent = hat ? document.getElementById("entwurf-text").textContent : "";
    var diff = document.getElementById("entwurf-diff");
    diff.replaceChildren();
    diffGruppen(zeilen).forEach(function (zeile) {
      diff.appendChild(el("li", "", zeile));
    });
    if (hat) document.documentElement.style.setProperty("--entwurf-h", box.offsetHeight + "px");
    else document.documentElement.style.setProperty("--entwurf-h", "0px");
    var knopf = document.getElementById("veroeffentlichen");
    var fehler = document.getElementById("pub-fehler");
    knopf.disabled = !zeilen.length || verletzt;
    if (verletzt) {
      fehler.hidden = false;
      fehler.textContent = "Ein sichtbares Produkt braucht mindestens Mieten oder Kaufen.";
    } else if (fehler.textContent === "Ein sichtbares Produkt braucht mindestens Mieten oder Kaufen.") {
      fehler.hidden = true;
      fehler.textContent = "";
    } else {
      fehler.hidden = !fehler.textContent;
    }
  }

  function fuelleFilter() {
    var haupt = document.getElementById("haupt");
    var unter = document.getElementById("unter");
    haupt.replaceChildren(el("option", "", "Alle Hauptkategorien"));
    haupt.firstChild.value = "";
    (katalog.taxonomie.gruppen || []).forEach(function (gruppe) {
      var option = el("option", "", gruppe.label);
      option.value = gruppe.label;
      haupt.appendChild(option);
    });
    function syncUnter() {
      var wert = unter.value;
      unter.replaceChildren(el("option", "", "Alle Unterkategorien"));
      unter.firstChild.value = "";
      unterListe(haupt.value, "").forEach(function (name) {
        var option = el("option", "", name);
        option.value = name;
        unter.appendChild(option);
      });
      if ([].some.call(unter.options, function (option) { return option.value === wert; })) unter.value = wert;
    }
    haupt.addEventListener("change", function () {
      syncUnter();
      seite = 60;
      zeichneListe();
    });
    unter.addEventListener("change", function () {
      seite = 60;
      zeichneListe();
    });
    syncUnter();
    var pills = document.getElementById("pills");
    PILLS.forEach(function (paar) {
      var knopf = el("button", "pill" + (paar[0] === "alle" ? " ist-an" : ""), paar[1]);
      knopf.type = "button";
      knopf.setAttribute("aria-pressed", paar[0] === "alle" ? "true" : "false");
      knopf.addEventListener("click", function () {
        pill = paar[0];
        pills.querySelectorAll(".pill").forEach(function (andere) {
          var an = andere === knopf;
          andere.classList.toggle("ist-an", an);
          andere.setAttribute("aria-pressed", an ? "true" : "false");
        });
        seite = 60;
        zeichneListe();
      });
      pills.appendChild(knopf);
    });
  }

  async function zeigeApp(user) {
    login.hidden = true;
    app.hidden = false;
    document.getElementById("wer").textContent = user.name + " · " + rolleName(user.role);
    if (!katalog) {
      var res = await fetch("katalog-index.json", { cache: "no-store" });
      katalog = await res.json();
      katalog.produkte.forEach(function (produkt) { nachSlug.set(produkt.slug, produkt); });
      fuelleFilter();
      stufeNachKatalog();
      document.getElementById("filter-rest").open = !window.matchMedia("(max-width: 768px)").matches;
      fuelleSammelKategorien();
    }
    zeichneListe();
    zeichneLeiste();
    var fund = /^#produkt-([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(location.hash || "");
    if (fund && nachSlug.has(fund[1])) oeffneEditor(fund[1], false);
    else {
      var tab = document.getElementById("tab-" + bereichName);
      if (tab) tab.focus();
    }
    if (location.hash === "#kategorien") zeigeBereich("kategorien");
  }

  function zeigeLogin(text) {
    app.hidden = true;
    login.hidden = false;
    var fehler = document.getElementById("login-fehler");
    fehler.hidden = !text;
    fehler.textContent = text || "";
  }

  async function verlaufLaden() {
    var box = document.getElementById("verlauf-liste");
    box.replaceChildren(el("p", "lead", "Verlauf wird geladen …"));
    var antwort = await api("history");
    box.replaceChildren();
    if (!antwort.ok) {
      box.appendChild(el("p", "fehler", antwort.daten.fehler || "Der Verlauf ist nicht erreichbar."));
      return;
    }
    var commits = antwort.daten.commits || [];
    if (!commits.length) {
      box.appendChild(el("p", "lead", "Noch keine Veröffentlichung aus der Schaltzentrale."));
      return;
    }
    commits.forEach(function (commit) {
      var karte = el("article", "verlauf-karte");
      var wann = "";
      var date = new Date(commit.date);
      if (!Number.isNaN(date.getTime())) {
        wann = new Intl.DateTimeFormat("de-DE", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Europe/Berlin",
        }).format(date);
      }
      karte.appendChild(el("h2", "", commit.message || commit.shortSha));
      karte.appendChild(el("p", "lead", [wann, commit.author].filter(Boolean).join(" · ")));
      if (fraglich === commit.sha) {
        var frage = el("p", "", "Diese Veröffentlichung wirklich rückgängig machen?");
        var ja = el("button", "btn", "Wirklich rückgängig");
        ja.type = "button";
        var nein = el("button", "text-btn", "Abbrechen");
        nein.type = "button";
        ja.addEventListener("click", function () { rueckgaengig(commit.sha, ja); });
        nein.addEventListener("click", function () {
          fraglich = "";
          verlaufLaden();
        });
        karte.appendChild(frage);
        karte.appendChild(ja);
        karte.appendChild(nein);
      } else {
        var knopf = el("button", "btn", "Rückgängig");
        knopf.type = "button";
        knopf.addEventListener("click", function () {
          fraglich = commit.sha;
          verlaufLaden();
        });
        karte.appendChild(knopf);
      }
      box.appendChild(karte);
    });
  }

  async function rueckgaengig(sha, knopf) {
    knopf.disabled = true;
    var antwort = await api("revert", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ commitSha: sha }),
    });
    fraglich = "";
    if (!antwort.ok) {
      await verlaufLaden();
      var box = document.getElementById("verlauf-liste");
      box.prepend(el("p", "fehler", antwort.daten.fehler || "Rückgängig ist fehlgeschlagen."));
      return;
    }
    await verlaufLaden();
    document.getElementById("verlauf-liste").prepend(el("p", "erfolg", "Rückgängig ist veröffentlicht. Die Seite aktualisiert sich in etwa einer Minute."));
    toast("Rückgängig – live in ca. 1 Minute");
  }

  document.getElementById("passwort-zeigen").addEventListener("click", function () {
    var feld = document.getElementById("passwort");
    var an = feld.type === "password";
    feld.type = an ? "text" : "password";
    this.setAttribute("aria-pressed", an ? "true" : "false");
    this.textContent = an ? "Passwort verbergen" : "Passwort anzeigen";
  });

  document.getElementById("login-form").addEventListener("submit", async function (event) {
    event.preventDefault();
    var userId = userIdVon(document.getElementById("nutzer-name").value);
    var password = document.getElementById("passwort").value;
    var fehler = document.getElementById("login-fehler");
    if (!userId || !password) {
      fehler.hidden = false;
      fehler.textContent = "Bitte Benutzername und Passwort eintragen.";
      document.getElementById(userId ? "passwort" : "nutzer-name").focus();
      return;
    }
    var knopf = event.target.querySelector("button.btn");
    knopf.disabled = true;
    var antwort = await api("login", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ userId: userId, password: password }),
    });
    knopf.disabled = false;
    if (!antwort.ok) {
      fehler.hidden = false;
      if (antwort.netz) fehler.textContent = "Keine Verbindung. Bitte später erneut versuchen.";
      else if (antwort.status === 401) fehler.textContent = "Das Passwort ist falsch.";
      else fehler.textContent = menschlich(antwort.daten.fehler) || "Anmeldung fehlgeschlagen.";
      document.getElementById("passwort").focus();
      return;
    }
    document.getElementById("passwort").value = "";
    zeigeApp(antwort.daten.user);
  });

  document.getElementById("abmelden").addEventListener("click", async function () {
    await api("logout", { method: "POST" });
    zeigeLogin("");
  });

  function zeigeBereich(name) {
    bereichName = name;
    verlaufOffen = name === "verlauf";
    BEREICHE.forEach(function (id) {
      document.getElementById(id).hidden = id !== name;
      var tab = document.getElementById("tab-" + id);
      if (!tab) return;
      var an = id === name;
      tab.setAttribute("aria-selected", an ? "true" : "false");
      tab.tabIndex = an ? 0 : -1;
    });
    if (name === "verlauf") verlaufLaden();
    if (name === "freigabe") zeichneFreigabe();
    if (name === "kategorien") zeichneKategorien();
    if (name === "papier") zeichnePapier();
    if (name === "inhalte") zeichneInhalte();
  }

  BEREICHE.forEach(function (id) {
    document.getElementById("tab-" + id).addEventListener("click", function () { zeigeBereich(id); });
  });

  document.getElementById("bereich-karten").addEventListener("click", function () {
    bereich = "karten";
    seite = 60;
    document.getElementById("bereich-karten").classList.add("ist-an");
    document.getElementById("bereich-karten").setAttribute("aria-pressed", "true");
    document.getElementById("bereich-alle").classList.remove("ist-an");
    document.getElementById("bereich-alle").setAttribute("aria-pressed", "false");
    zeichneListe();
  });

  document.getElementById("bereich-alle").addEventListener("click", function () {
    bereich = "alle";
    seite = 60;
    document.getElementById("bereich-alle").classList.add("ist-an");
    document.getElementById("bereich-alle").setAttribute("aria-pressed", "true");
    document.getElementById("bereich-karten").classList.remove("ist-an");
    document.getElementById("bereich-karten").setAttribute("aria-pressed", "false");
    zeichneListe();
  });

  document.getElementById("suche").addEventListener("input", function (event) {
    suchtext = event.target.value;
    seite = 60;
    zeichneListe();
  });

  mehr.addEventListener("click", function () {
    seite += 60;
    zeichneListe();
  });

  document.getElementById("entwurf-liste").addEventListener("click", function () {
    var diff = document.getElementById("entwurf-diff");
    diff.hidden = !diff.hidden;
    this.setAttribute("aria-expanded", diff.hidden ? "false" : "true");
  });

  document.getElementById("entwurf-weg").addEventListener("click", async function () {
    var zeilen = aenderungen().concat(stufeZeilen());
    if (!zeilen.length) return;
    var menge = zeilen.length === 1 ? "1 Änderung" : zeilen.length + " Änderungen";
    var ja = await frage({
      titel: menge + " wirklich verwerfen?",
      text: "Die gesammelten Änderungen gehen verloren.",
      ok: "Änderungen verwerfen",
    });
    if (!ja) return;
    entwurf = {};
    stufe = { felder: {}, neu: {}, bilder: {}, taxonomie: null, aktuelles: null, texte: null };
    schreibe(ENTWURF, entwurf);
    speichereStufe();
    sessionStorage.removeItem(STUFE + "-bilder");
    document.getElementById("erfolg").hidden = true;
    document.getElementById("erfolg").textContent = "";
    zeichneListe();
    zeichneLeiste();
    toast("Änderungen verworfen");
  });

  document.getElementById("veroeffentlichen").addEventListener("click", async function () {
    var knopf = document.getElementById("veroeffentlichen");
    var zeilen = aenderungen().concat(stufeZeilen());
    if (!zeilen.length) return;
    if (Object.keys(entwurf).some(function (slug) { return regel(standVon(slug).ist); })) return;
    var antwort = await frage({
      titel: "Veröffentlichen?",
      text: "Diese Änderungen gehen live.",
      liste: diffGruppen(zeilen),
      ok: "Jetzt veröffentlichen",
      warte: "Wird veröffentlicht …",
      beiOk: async function (fehlerFeld) {
        var body = entwurfBody();
        knopf.disabled = true;
        var ergebnis = await api("publish", {
          method: "POST",
          headers: { "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify(body),
        });
        knopf.disabled = false;
        if (!ergebnis.ok) {
          fehlerFeld.hidden = false;
          fehlerFeld.textContent = menschlich(ergebnis.daten.fehler) || "Veröffentlichen ist fehlgeschlagen.";
          return false;
        }
        return ergebnis;
      },
    });
    if (!antwort) return;
    var fehler = document.getElementById("pub-fehler");
    var erfolg = document.getElementById("erfolg");
    Object.keys(stufe.felder).forEach(function (slug) {
      var ziel = nachSlug.get(slug);
      if (ziel) Object.assign(ziel, stufe.felder[slug]);
    });
    Object.keys(stufe.neu).forEach(function (slug) {
      var ziel = nachSlug.get(slug);
      if (ziel) Object.assign(ziel, stufe.neu[slug].felder);
    });
    Object.keys(entwurf).forEach(function (slug) {
      if (nachSlug.has(slug)) optimistisch[slug] = standVon(slug).ist;
    });
    entwurf = {};
    stufe = { felder: {}, neu: {}, bilder: {}, taxonomie: null, aktuelles: null, texte: null };
    schreibe(ENTWURF, entwurf);
    schreibe(LIVE, optimistisch);
    speichereStufe();
    sessionStorage.removeItem(STUFE + "-bilder");
    erfolg.hidden = true;
    erfolg.textContent = "";
    fehler.hidden = true;
    fehler.textContent = "";
    toast("Veröffentlicht – live in ca. 1 Minute");
    zeichneListe();
    zeichneLeiste();
  });

  function entwurfBody() {
    return baueEntwurf(entwurf, stufe, "Schaltzentrale");
  }

  function stufeNachKatalog() {
    Object.keys(stufe.neu).forEach(function (slug) {
      if (!nachSlug.has(slug)) merkeNeu(stufe.neu[slug].felder);
    });
  }

  function merkeNeu(felder) {
    var eintrag = {
      slug: felder.slug,
      name: felder.name || felder.slug,
      artikelnummer: felder.artikelnummer || "",
      kategorie: felder.kategorie || "",
      unterkategorie: felder.unterkategorie || "",
      status: felder.status || "ausgeblendet",
      mieten: felder.mieten === true,
      kaufen: felder.kaufen !== false,
      bild: felder.bilder && felder.bilder[0] ? felder.bilder[0].pfad : "",
      hatFoto: Boolean(felder.bilder && felder.bilder[0]),
      istVerkehrszeichen: false,
      istKatalogkarte: true,
      kurzmass: felder.kurzmass || "",
      herkunft: "",
      papierkorb: felder.papierkorb === true,
      zubehoer: felder.zubehoer || [],
      neu: true,
      sortierung: Number.isFinite(felder.sortierung) ? felder.sortierung : 1000,
      kurzbeschreibung: felder.kurzbeschreibung || "",
    };
    nachSlug.set(felder.slug, eintrag);
    katalog.produkte.unshift(eintrag);
  }

  var SLUG_PREFIX = {
    "Bauzaun": "bauzaun",
    "Zaunzubehör": "zubehoer",
    "Absperrgitter": "absperrung",
    "Schleusen": "absperrung",
    "Bühnen": "absperrung",
    "Bodenleitschwellen": "schwelle",
    "Türen & Tore": "tor",
    "Sichtschutz & Planen": "sichtschutz",
    "Absperrschranken": "schranke",
    "Leitbaken": "schranke",
    "Schilder": "schilderstand",
    "Verkehrsschilder": "schild",
    "Gefahrzeichen": "schild",
    "Vorschriftzeichen": "schild",
    "Richtzeichen": "schild",
    "Verkehrseinrichtungen": "schild",
    "Zusatzzeichen": "schild",
    "Hochlader": "hochlader",
    "Planenanhänger": "planenanhaenger",
    "Kofferanhänger": "kofferanhaenger",
    "Fahrzeugtransporter": "fahrzeugtransporter",
    "Kühlanhänger": "kuehlanhaenger",
  };
  var NUMMER_START = {
    "Bauzaun": 21001,
    "Zaunzubehör": 21701,
    "Absperrgitter": 21101,
    "Schleusen": 21401,
    "Bühnen": 21301,
    "Bodenleitschwellen": 21201,
    "Türen & Tore": 21601,
    "Sichtschutz & Planen": 21501,
    "Absperrschranken": 31001,
    "Leitbaken": 31101,
    "Schilder": 31201,
    "Verkehrsschilder": 31301,
    "Gefahrzeichen": 32001,
    "Vorschriftzeichen": 32101,
    "Richtzeichen": 32201,
    "Verkehrseinrichtungen": 32301,
    "Zusatzzeichen": 32401,
    "Hochlader": 41001,
    "Planenanhänger": 41101,
    "Kofferanhänger": 41201,
    "Fahrzeugtransporter": 41301,
    "Kühlanhänger": 41401,
  };

  function slugToken(text) {
    return String(text || "").toLowerCase()
      .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  function nummerToken(nummer) {
    return slugToken(String(nummer || "").replace(/\./g, "-").replace(/\s+/g, ""));
  }

  function slugBelegt(slug) {
    if (!slug || slug === editorSlug) return false;
    if (nachSlug.has(slug)) return true;
    return Boolean(stufe.neu[slug]);
  }

  function slugVorschlag(name, nummer, unter, kategorie) {
    var prefix = SLUG_PREFIX[unter] || slugToken(kategorie).split("-").filter(Boolean)[0] || "produkt";
    var namen = slugToken(name).split("-").filter(Boolean).filter(function (teil) { return teil !== prefix; }).slice(0, 2);
    var nr = nummerToken(nummer);
    var teile = [prefix].concat(namen);
    if (nr) teile.push(nr);
    var basis = teile.join("-").replace(/-+/g, "-").replace(/^-|-$/g, "") || "produkt";
    var kandidat = basis;
    var i = 2;
    while (slugBelegt(kandidat) && i < 40) {
      kandidat = basis + "-" + i;
      i += 1;
    }
    return kandidat;
  }

  function ganzzahl(text) {
    var treffer = String(text || "").trim().match(/^(\d+)(?:\.\d+)?$/);
    return treffer ? Number(treffer[1]) : 0;
  }

  function nummernBelegt() {
    var set = new Set();
    katalog.produkte.forEach(function (produkt) {
      var nr = String(produkt.artikelnummer || "").trim();
      if (nr) set.add(nr);
    });
    Object.keys(stufe.neu || {}).forEach(function (slug) {
      var nr = String((stufe.neu[slug].felder || {}).artikelnummer || "").trim();
      if (nr) set.add(nr);
    });
    Object.keys(stufe.felder || {}).forEach(function (slug) {
      var extra = stufe.felder[slug];
      if (extra && extra.artikelnummer) set.add(String(extra.artikelnummer).trim());
    });
    return set;
  }

  function nummerVorschlag(kategorie, unter) {
    var belegt = nummernBelegt();
    var start = NUMMER_START[unter] || NUMMER_START[kategorie] || 20001;
    var eigene = katalog.produkte.filter(function (produkt) {
      return unter ? produkt.unterkategorie === unter : produkt.kategorie === kategorie;
    }).map(function (produkt) {
      return ganzzahl(produkt.artikelnummer);
    }).filter(function (n) { return n >= start && (n < 10002 || n > 10077); });
    var kandidat = eigene.length ? Math.max.apply(null, eigene) + 1 : start;
    if (kandidat < start) kandidat = start;
    var schutz = 0;
    while ((belegt.has(String(kandidat)) || (kandidat >= 10002 && kandidat <= 10077)) && schutz < 5000) {
      kandidat += 1;
      schutz += 1;
    }
    return String(kandidat);
  }

  function aktualisiereSlug(erzwingen) {
    if (!editorNeu) return;
    var slugFeld = document.getElementById("ed-slug");
    if (!erzwingen && slugFeld.dataset.fest) return;
    slugFeld.value = slugVorschlag(
      document.getElementById("ed-name").value,
      document.getElementById("ed-nummer").value,
      document.getElementById("ed-unter").value,
      document.getElementById("ed-kat").value
    );
  }

  function schlageNummerVor(erzwingen) {
    if (!editorNeu) return;
    var feld = document.getElementById("ed-nummer");
    var hinweis = document.getElementById("nummer-hinweis");
    var aktuell = feld.value.trim();
    var behalten = !erzwingen && aktuell && aktuell !== (feld.dataset.vorschlag || "");
    if (!behalten) {
      var vorschlag = nummerVorschlag(document.getElementById("ed-kat").value, document.getElementById("ed-unter").value);
      feld.value = vorschlag;
      feld.dataset.vorschlag = vorschlag;
      hinweis.textContent = "Vorschlag " + vorschlag + ", noch frei in dieser Kategorie. Lieferantennummern 10002–10077 bleiben unangetastet.";
    }
    aktualisiereSlug(false);
  }

  function unterOptionen(label, aktuell) {
    return unterListe(label, aktuell);
  }

  function zeichneLive() {
    var box = document.getElementById("live-karte");
    var name = document.getElementById("ed-name").value.trim() || "Neues Produkt";
    var mass = document.getElementById("ed-mass").value.trim();
    var kurz = document.getElementById("ed-kurz").value.trim();
    var karte = el("article", "pkarte");
    var bild = el("span", "pkarte-bild");
    var src = cropUrl;
    if (!src && editorBasis && editorBasis.bilder && editorBasis.bilder[0]) src = bildUrl(editorBasis.bilder[0].pfad);
    if (!src && editorSlug && nachSlug.get(editorSlug)) src = bildUrl(nachSlug.get(editorSlug).bild);
    if (src) {
      var img = document.createElement("img");
      img.src = src;
      img.alt = "";
      bild.appendChild(img);
    }
    var text = el("div", "pkarte-text");
    if (document.getElementById("ed-status").value === "demnaechst") text.appendChild(el("span", "badge", "Demnächst"));
    text.appendChild(el("h3", "", name));
    text.appendChild(el("p", "pkarte-mass", mass));
    text.appendChild(el("p", "pkarte-teaser", kurz));
    var fuss = el("span", "pkarte-link");
    karte.appendChild(bild);
    karte.appendChild(text);
    karte.appendChild(fuss);
    box.replaceChildren(karte);
  }

  function fuelleEditorSelects(kat, unter) {
    var katWahl = document.getElementById("ed-kat");
    var unterWahl = document.getElementById("ed-unter");
    katWahl.replaceChildren();
    (katalog.taxonomie.gruppen || []).forEach(function (gruppe) {
      var option = el("option", "", gruppe.label);
      option.value = gruppe.label;
      katWahl.appendChild(option);
    });
    if (kat) katWahl.value = kat;
    function sync() {
      var basis = unterOptionen(katWahl.value, "");
      var vorher = unterWahl.value;
      var wert = basis.includes(vorher) ? vorher : "";
      if (!wert && !vorher && unter) {
        wert = unter;
        if (!basis.includes(unter)) basis = [unter].concat(basis);
      }
      if (!wert) wert = basis[0] || "";
      unterWahl.replaceChildren();
      basis.forEach(function (name) {
        var option = el("option", "", name);
        option.value = name;
        unterWahl.appendChild(option);
      });
      if (wert) unterWahl.value = wert;
      document.getElementById("ed-anhaenger").hidden = katWahl.value !== "Anhänger";
      if (editorNeu) schlageNummerVor(false);
      zeichneLive();
    }
    katWahl.onchange = sync;
    unterWahl.onchange = function () {
      if (editorNeu) schlageNummerVor(false);
      zeichneLive();
    };
    sync();
  }

  function setzeSchalter(id, an) {
    var knopf = document.getElementById(id);
    knopf.classList.toggle("ist-an", an);
    knopf.setAttribute("aria-pressed", an ? "true" : "false");
  }

  function aktualisiereWebsiteLink() {
    var link = document.getElementById("website-admin");
    if (!link) return;
    var slug = "";
    if (editorSlug && nachSlug.has(editorSlug)) slug = editorSlug;
    else if (auswahl.size === 1) slug = Array.from(auswahl)[0];
    link.href = slug ? "../produkt/" + slug + "/?admin=1" : "../?admin=1";
  }

  function fuelleSammelKategorien() {
    var kat = document.getElementById("sammel-kat");
    var unter = document.getElementById("sammel-unter");
    if (!kat || !unter) return;
    kat.replaceChildren();
    (katalog.taxonomie.gruppen || []).forEach(function (gruppe) {
      var option = el("option", "", gruppe.label);
      option.value = gruppe.label;
      kat.appendChild(option);
    });
    function sync() {
      var wert = unter.value;
      unter.replaceChildren();
      unterListe(kat.value, "").forEach(function (name) {
        var option = el("option", "", name);
        option.value = name;
        unter.appendChild(option);
      });
      if ([].some.call(unter.options, function (option) { return option.value === wert; })) unter.value = wert;
    }
    kat.onchange = sync;
    sync();
  }

  async function oeffneEditor(slug, neu) {
    editorSlug = slug;
    aktualisiereWebsiteLink();
    editorNeu = neu;
    editorBasis = null;
    cropUrl = "";
    zubehoerWahl = [];
    document.getElementById("editor-fehler").hidden = true;
    document.getElementById("foto-stand").textContent = "";
    document.getElementById("zuschnitt").hidden = true;
    document.getElementById("editor-titel").textContent = neu ? "Neues Produkt" : "Produkt bearbeiten";
    var daten = neu ? {
      name: "", artikelnummer: "", slug: "", kurzbeschreibung: "", kurzmass: "", beschreibung: "",
      kategorie: katalog.taxonomie.gruppen[0].label, unterkategorie: "", status: "ausgeblendet",
      mieten: false, kaufen: true, technische_daten: [], zubehoer: [], einzelstueck: false,
    } : null;
    if (!neu) {
      var antwort = await api("produkt?slug=" + encodeURIComponent(slug));
      if (antwort.ok && antwort.daten.produkt) daten = antwort.daten.produkt;
      else {
        var kurz = nachSlug.get(slug) || {};
        daten = Object.assign({
          slug: slug, name: kurz.name || "", artikelnummer: kurz.artikelnummer || "",
          kurzbeschreibung: "", kurzmass: kurz.kurzmass || "", beschreibung: "",
          technische_daten: [], zubehoer: kurz.zubehoer || [], status: "ausgeblendet",
          mieten: false, kaufen: true, kategorie: kurz.kategorie || "", unterkategorie: kurz.unterkategorie || "",
        }, stufe.felder[slug] || {});
        document.getElementById("editor-fehler").hidden = false;
        document.getElementById("editor-fehler").textContent = "Die volle Produktdatei lädt über die Anmeldung. Es werden nur Felder gespeichert, die du hier änderst.";
      }
      if (stufe.felder[slug]) daten = Object.assign({}, daten, stufe.felder[slug]);
    }
    editorBasis = daten;
    document.getElementById("ed-name").value = daten.name || "";
    document.getElementById("ed-nummer").value = daten.artikelnummer || "";
    document.getElementById("ed-nummer").dataset.vorschlag = "";
    document.getElementById("nummer-hinweis").textContent = neu ? "" : "Die Artikelnummer bleibt.";
    document.getElementById("nummer-vorschlag").hidden = !neu;
    var slugFeld = document.getElementById("ed-slug");
    slugFeld.value = neu ? "" : slug;
    slugFeld.readOnly = !neu;
    delete slugFeld.dataset.fest;
    document.getElementById("slug-hinweis").textContent = neu
      ? "Die Seitenadresse entsteht aus Name, Kategorie und Artikelnummer."
      : "Die Seitenadresse bestehender Produkte bleibt unverändert.";
    document.getElementById("slug-fehler").hidden = true;
    document.getElementById("slug-details").open = false;
    document.getElementById("foto-pflicht").hidden = !neu;
    document.getElementById("foto-name").textContent = "Keine Datei ausgewählt";
    document.getElementById("ed-kurz").value = daten.kurzbeschreibung || "";
    document.getElementById("ed-mass").value = daten.kurzmass || "";
    document.getElementById("ed-text").value = daten.beschreibung || "";
    document.getElementById("ed-technik").value = (daten.technische_daten || []).map(function (zeile) {
      return zeile.schluessel + ": " + zeile.wert;
    }).join("\n");
    var status = document.getElementById("ed-status");
    status.replaceChildren();
    STATUS.forEach(function (paar) {
      var option = el("option", "", paar[1]);
      option.value = paar[0];
      status.appendChild(option);
    });
    status.value = daten.status || "ausgeblendet";
    setzeSchalter("ed-mieten", daten.mieten === true);
    setzeSchalter("ed-kaufen", daten.kaufen !== false);
    fuelleEditorSelects(daten.kategorie, daten.unterkategorie);
    zubehoerWahl = (daten.zubehoer || []).map(function (wert) { return String(wert); });
    zeichneZubehoer();
    document.getElementById("ed-zgg").value = daten.zgg || "";
    document.getElementById("ed-nutzlast").value = daten.nutzlast || "";
    document.getElementById("ed-ladeflaeche").value = daten.ladeflaeche || "";
    document.getElementById("ed-baujahr").value = daten.baujahr || "";
    document.getElementById("ed-tuev").value = daten.tuevBis || "";
    document.getElementById("ed-zustand").value = daten.zustand || "";
    document.getElementById("ed-einzel").checked = daten.einzelstueck === true;
    document.getElementById("editor").showModal();
    zeichneLive();
    editorSnapshot = JSON.stringify(editorFelder());
    editorZuErlaubt = false;
    document.getElementById("ed-name").focus();
  }

  function editorSchmutzig() {
    try { return JSON.stringify(editorFelder()) !== editorSnapshot; } catch { return false; }
  }

  async function schliesseEditor() {
    if (!editorZuErlaubt && editorSchmutzig()) {
      var ja = await frage({
        titel: "Änderungen verwerfen?",
        text: "Es gibt ungespeicherte Änderungen in diesem Produkt.",
        ok: "Änderungen verwerfen",
      });
      if (!ja) return;
    }
    editorZuErlaubt = true;
    document.getElementById("editor").close();
  }

  function zeichneZubehoer() {
    var box = document.getElementById("ed-zubehoer");
    box.replaceChildren();
    zubehoerWahl.forEach(function (wert) {
      var chip = el("button", "pill ist-an", wert + " ×");
      chip.type = "button";
      chip.addEventListener("click", function () {
        zubehoerWahl = zubehoerWahl.filter(function (eintrag) { return eintrag !== wert; });
        zeichneZubehoer();
      });
      box.appendChild(chip);
    });
    var nadel = falten(document.getElementById("ed-zubehoer-suche").value).trim();
    if (nadel.length < 2) return;
    katalog.produkte.filter(function (produkt) {
      return produkt.slug !== editorSlug && falten(produkt.name + " " + produkt.artikelnummer + " " + produkt.slug).includes(nadel);
    }).slice(0, 6).forEach(function (produkt) {
      if (zubehoerWahl.indexOf(produkt.slug) >= 0) return;
      var knopf = el("button", "pill", (produkt.artikelnummer ? produkt.artikelnummer + " " : "") + produkt.name);
      knopf.type = "button";
      knopf.addEventListener("click", function () {
        zubehoerWahl.push(produkt.slug);
        zeichneZubehoer();
      });
      box.appendChild(knopf);
    });
  }

  function technikLesen() {
    return document.getElementById("ed-technik").value.split("\n").map(function (zeile) {
      var teile = zeile.split(":");
      if (teile.length < 2) return null;
      return { schluessel: teile.shift().trim(), wert: teile.join(":").trim() };
    }).filter(function (zeile) { return zeile && zeile.schluessel && zeile.wert; });
  }

  function geaenderteFelder(felder) {
    var aus = {};
    Object.keys(felder).forEach(function (key) {
      var vorher = editorBasis ? editorBasis[key] : undefined;
      var links = vorher == null ? "" : vorher;
      var rechts = felder[key] == null ? "" : felder[key];
      if (JSON.stringify(links) !== JSON.stringify(rechts)) aus[key] = felder[key];
    });
    return aus;
  }

  function editorFelder() {
    var slug = document.getElementById("ed-slug").value.trim();
    var felder = {
      name: document.getElementById("ed-name").value.trim(),
      artikelnummer: document.getElementById("ed-nummer").value.trim(),
      kurzbeschreibung: document.getElementById("ed-kurz").value.trim(),
      kurzmass: document.getElementById("ed-mass").value.trim(),
      beschreibung: document.getElementById("ed-text").value.trim(),
      kategorie: document.getElementById("ed-kat").value,
      unterkategorie: document.getElementById("ed-unter").value,
      status: document.getElementById("ed-status").value,
      mieten: document.getElementById("ed-mieten").getAttribute("aria-pressed") === "true",
      kaufen: document.getElementById("ed-kaufen").getAttribute("aria-pressed") === "true",
      technische_daten: technikLesen(),
      zubehoer: zubehoerWahl.slice(),
    };
    if (felder.kategorie === "Anhänger") {
      felder.zgg = document.getElementById("ed-zgg").value.trim();
      felder.nutzlast = document.getElementById("ed-nutzlast").value.trim();
      felder.ladeflaeche = document.getElementById("ed-ladeflaeche").value.trim();
      felder.baujahr = document.getElementById("ed-baujahr").value.trim();
      felder.tuevBis = document.getElementById("ed-tuev").value;
      felder.zustand = document.getElementById("ed-zustand").value;
      felder.einzelstueck = document.getElementById("ed-einzel").checked;
    }
    var gross = "images/produkte/" + slug + ".webp";
    var klein = "images/produkte/" + slug + "-640.webp";
    if (stufe.bilder[gross] && stufe.bilder[klein]) {
      felder.bilder = [{ pfad: gross, alt: felder.name, breite: 1200, hoehe: 900, klein: klein }];
    }
    return { slug: slug, felder: felder };
  }

  function zeichneFreigabe() {
    var box = document.getElementById("freigabe-liste");
    box.replaceChildren();
    var liste = katalog.produkte.filter(function (produkt) {
      return produkt.istKatalogkarte && !istPapierkorb(produkt.slug) && standVon(produkt.slug).ist.status === "ausgeblendet";
    });
    if (!liste.length) {
      box.appendChild(el("p", "lead", "Keine ausgeblendeten Katalogprodukte."));
      return;
    }
    liste.slice(0, 80).forEach(function (produkt) {
      var karte = el("article", "inhalt-karte");
      karte.appendChild(el("h2", "", produkt.name || produkt.slug));
      var herkunft = produkt.herkunft === "kk-katalog" ? "Aus dem Katalog" : "Ausgeblendet";
      karte.appendChild(el("p", "lead", herkunft + (produkt.artikelnummer ? " · " + produkt.artikelnummer : "")));
      var zeile = el("div", "schalter");
      zeile.appendChild(schalter("Freigeben", false, "", function () {
        if (!standVon(produkt.slug).ist.mieten && !standVon(produkt.slug).ist.kaufen) setze(produkt.slug, "kaufen", true);
        setze(produkt.slug, "status", "verfuegbar");
        zeichneFreigabe();
      }));
      zeile.appendChild(schalter("Bearbeiten", false, "", function () { oeffneEditor(produkt.slug, false); }));
      zeile.appendChild(schalter("In Papierkorb", false, "", function () { inPapierkorb(produkt.slug); }));
      karte.appendChild(zeile);
      box.appendChild(karte);
    });
  }

  function verweiseAuf(slug) {
    var produkt = nachSlug.get(slug);
    var nummer = produkt && String(produkt.artikelnummer || "");
    var fund = [];
    katalog.produkte.forEach(function (eintrag) {
      if (eintrag.slug === slug) return;
      var liste = (stufe.felder[eintrag.slug] && stufe.felder[eintrag.slug].zubehoer) || eintrag.zubehoer || [];
      if (liste.indexOf(slug) >= 0 || (nummer && liste.indexOf(nummer) >= 0)) fund.push(eintrag.name || eintrag.slug);
    });
    var aktuell = stufe.aktuelles || (inhalte && inhalte.aktuelles) || [];
    aktuell.forEach(function (eintrag) {
      if (eintrag && eintrag.slug === slug && eintrag.sichtbar !== false) fund.push("Aktuelles: " + (eintrag.titel || slug));
    });
    return fund;
  }

  async function inPapierkorb(slug) {
    var fund = verweiseAuf(slug);
    var loesen = false;
    if (fund.length) {
      loesen = await frage({
        titel: "In den Papierkorb legen?",
        text: fund.slice(0, 8).join("\n") + "\n\nDiese Verknüpfungen lösen und das Produkt in den Papierkorb legen?",
        ok: "In Papierkorb",
      });
      if (!loesen) return;
    }
    if (!stufe.felder[slug]) stufe.felder[slug] = {};
    stufe.felder[slug].papierkorb = true;
    stufe.felder[slug].loesen = loesen;
    setze(slug, "status", "ausgeblendet");
    speichereStufe();
    zeichneFreigabe();
    zeichnePapier();
    zeichneLeiste();
  }

  function zeichnePapier() {
    var box = document.getElementById("papier-liste");
    box.replaceChildren();
    var liste = katalog.produkte.filter(function (produkt) { return istPapierkorb(produkt.slug); });
    if (!liste.length) {
      box.appendChild(el("p", "lead", "Der Papierkorb ist leer."));
      return;
    }
    liste.forEach(function (produkt) {
      var karte = el("article", "inhalt-karte");
      karte.appendChild(el("h2", "", produkt.name || produkt.slug));
      karte.appendChild(schalter("Wiederherstellen", false, "", function () {
        if (!stufe.felder[produkt.slug]) stufe.felder[produkt.slug] = {};
        stufe.felder[produkt.slug].papierkorb = false;
        delete stufe.felder[produkt.slug].loesen;
        setze(produkt.slug, "status", "ausgeblendet");
        zeichnePapier();
      }));
      box.appendChild(karte);
    });
  }

  function gruppenJetzt() {
    return (katalog.taxonomie.gruppen || []).map(function (gruppe) { return gruppe.label; });
  }

  function aktionen() {
    return (stufe.taxonomie && stufe.taxonomie.aktionen) || [];
  }

  function merkeAktion(aktion) {
    if (!stufe.taxonomie) stufe.taxonomie = { aktionen: [] };
    stufe.taxonomie.aktionen.push(aktion);
    speichereStufe();
    zeichneKategorien();
    zeichneLeiste();
  }

  function namenDerGruppe(label) {
    var namen = unterListe(label, "");
    aktionen().forEach(function (aktion) {
      if (aktion.gruppe !== label) return;
      if (aktion.typ === "anlegen" && namen.indexOf(aktion.name) < 0) namen.push(aktion.name);
      if ((aktion.typ === "umbenennen" || aktion.typ === "umhaengen") && aktion.von) {
        namen = namen.map(function (name) { return name === aktion.von ? aktion.nach : name; });
        namen = namen.filter(function (name, index) { return namen.indexOf(name) === index; });
      }
      if (aktion.typ === "loeschen") namen = namen.filter(function (name) { return name !== aktion.name; });
      if (aktion.typ === "sortieren" && Array.isArray(aktion.namen)) namen = aktion.namen.slice();
    });
    return namen;
  }

  function produkteMitUnter(name) {
    return katalog.produkte.filter(function (produkt) {
      var extra = (stufe.neu[produkt.slug] && stufe.neu[produkt.slug].felder) || stufe.felder[produkt.slug] || {};
      var unter = extra.unterkategorie || standVon(produkt.slug).ist.unterkategorie;
      return unter === name;
    });
  }

  function zeichneKategorien() {
    var box = document.getElementById("kategorien-liste");
    box.replaceChildren();
    gruppenJetzt().forEach(function (label) {
      var block = el("section", "kat-block");
      block.appendChild(el("h2", "", label));
      var namen = namenDerGruppe(label);
      namen.forEach(function (name, index) {
        var zeile = el("div", "kat-zeile");
        zeile.appendChild(el("strong", "", name + " (" + produkteMitUnter(name).length + ")"));
        var aktionenZeile = el("div", "kat-aktionen");
        var hoch = schalter("Hoch", false, "", function () {
          var reihe = namen.slice();
          var tmp = reihe[index - 1];
          reihe[index - 1] = reihe[index];
          reihe[index] = tmp;
          merkeAktion({ typ: "sortieren", gruppe: label, namen: reihe });
        });
        hoch.disabled = index === 0;
        var runter = schalter("Runter", false, "", function () {
          var reihe = namen.slice();
          var tmp = reihe[index + 1];
          reihe[index + 1] = reihe[index];
          reihe[index] = tmp;
          merkeAktion({ typ: "sortieren", gruppe: label, namen: reihe });
        });
        runter.disabled = index === namen.length - 1;
        var umbenennen = document.createElement("input");
        umbenennen.value = name;
        umbenennen.setAttribute("aria-label", "Neuer Name für " + name);
        var knopf = schalter("Umbenennen", false, "", async function () {
          var nach = umbenennen.value.trim();
          if (!nach || nach === name) return;
          if (namen.indexOf(nach) >= 0) {
            await frage({ titel: "Name schon vorhanden", text: "„" + nach + "“ gibt es in dieser Gruppe schon.", ok: "Verstanden", nurHinweis: true });
            return;
          }
          var betroffen = produkteMitUnter(name);
          if (betroffen.length > 40) {
            await frage({
              titel: "Zu viele Produkte",
              text: "„" + name + "“ hängt an " + betroffen.length + " Produkten. Umbenennen geht hier bis 40 auf einmal.",
              ok: "Verstanden",
              nurHinweis: true,
            });
            return;
          }
          merkeAktion({ typ: "umbenennen", gruppe: label, von: name, nach: nach });
        });
        var loeschen = schalter("Löschen", false, "", async function () {
          var betroffen = produkteMitUnter(name);
          if (!betroffen.length) {
            var leerOk = await frage({
              titel: "Unterkategorie löschen?",
              text: "„" + name + "“ wirklich löschen?",
              ok: "Löschen",
            });
            if (leerOk) merkeAktion({ typ: "loeschen", gruppe: label, name: name });
            return;
          }
          if (betroffen.length > 40) {
            await frage({
              titel: "Zu viele Produkte",
              text: "„" + name + "“ hängt an " + betroffen.length + " Produkten (" + betroffen.slice(0, 6).map(function (produkt) { return produkt.name; }).join(", ") + "). Erst umhängen, höchstens 40 auf einmal.",
              ok: "Verstanden",
              nurHinweis: true,
            });
            return;
          }
          var select = document.createElement("select");
          select.setAttribute("aria-label", "Zielkategorie");
          namen.filter(function (eintrag) { return eintrag !== name; }).forEach(function (eintrag) {
            var option = el("option", "", eintrag);
            option.value = eintrag;
            select.appendChild(option);
          });
          var ziel = await frage({
            titel: "Unterkategorie löschen?",
            text: "Diese Produkte hängen noch daran:\n" + betroffen.slice(0, 8).map(function (produkt) { return produkt.name; }).join("\n"),
            extra: select,
            ok: "Umhängen und löschen",
            wert: function () { return select.value.trim(); },
          });
          if (!ziel) return;
          betroffen.forEach(function (produkt) {
            if (!stufe.felder[produkt.slug]) stufe.felder[produkt.slug] = {};
            stufe.felder[produkt.slug].unterkategorie = ziel;
            stufe.felder[produkt.slug].kategorie = label;
          });
          merkeAktion({ typ: "umhaengen", gruppe: label, von: name, nach: ziel });
        });
        aktionenZeile.append(hoch, runter, umbenennen, knopf, loeschen);
        zeile.appendChild(aktionenZeile);
        block.appendChild(zeile);
      });
      var neuName = document.createElement("input");
      neuName.placeholder = "Neue Unterkategorie";
      neuName.setAttribute("aria-label", "Neue Unterkategorie in " + label);
      var anlegen = schalter("Anlegen", false, "", function () {
        var name = neuName.value.trim();
        if (!name || namen.indexOf(name) >= 0) return;
        merkeAktion({ typ: "anlegen", gruppe: label, name: name });
      });
      var fuss = el("div", "schalter");
      fuss.appendChild(neuName);
      fuss.appendChild(anlegen);
      block.appendChild(fuss);
      box.appendChild(block);
    });
  }

  async function ladeInhalte() {
    if (inhalte) return inhalte;
    var res = await fetch("inhalte.json", { cache: "no-store" });
    inhalte = await res.json();
    return inhalte;
  }

  async function zeichneInhalte() {
    var box = document.getElementById("inhalte-liste");
    box.replaceChildren(el("p", "lead", "Inhalte werden geladen …"));
    try {
      await ladeInhalte();
    } catch {
      box.replaceChildren(el("p", "fehler", "Die Inhalte konnten nicht geladen werden."));
      return;
    }
    var daten = stufe.aktuelles ? stufe.aktuelles.map(function (eintrag) { return Object.assign({}, eintrag); }) : inhalte.aktuelles.map(function (eintrag) { return Object.assign({}, eintrag); });
    box.replaceChildren();
    daten.forEach(function (eintrag, index) {
      var karte = el("article", "inhalt-karte");
      var ueberschrift = el("h2", "", eintrag.titel || "Ohne Titel");
      karte.appendChild(ueberschrift);
      var felderAktuell = [
        ["titel", "Titel", "text"],
        ["text", "Text", "area"],
        ["angebotspreis", "Angebotspreis (€)", "text"],
        ["streichpreis", "Streichpreis (€)", "text"],
        ["von", "Gültig von", "date"],
        ["bis", "Gültig bis", "date"],
      ];
      felderAktuell.forEach(function (paar) {
        var input = document.createElement(paar[2] === "area" ? "textarea" : "input");
        if (paar[2] === "date") input.type = "date";
        else if (paar[2] !== "area") input.type = "text";
        input.value = eintrag[paar[0]] || "";
        input.addEventListener("input", function () {
          daten[index][paar[0]] = input.value;
          if (paar[0] === "titel") ueberschrift.textContent = input.value || "Ohne Titel";
          stufe.aktuelles = daten;
          speichereStufe();
          zeichneLeiste();
        });
        var lab = el("label", "", paar[1]);
        lab.appendChild(input);
        karte.appendChild(lab);
      });
      var sichtbar = document.createElement("input");
      sichtbar.type = "checkbox";
      sichtbar.checked = eintrag.sichtbar !== false;
      sichtbar.addEventListener("change", function () {
        daten[index].sichtbar = sichtbar.checked;
        stufe.aktuelles = daten;
        speichereStufe();
        zeichneLeiste();
      });
      var label = el("label", "check", "Sichtbar");
      label.prepend(sichtbar);
      karte.appendChild(label);
      var foto = document.createElement("input");
      foto.type = "file";
      foto.className = "datei-input";
      foto.accept = "image/jpeg,image/png,image/webp";
      foto.addEventListener("change", function () {
        var datei = foto.files && foto.files[0];
        if (!datei) return;
        aktuellDaten = daten;
        aktuellIndex = index;
        ladeAktuellCrop(datei);
      });
      var fotoLabel = el("label", "datei-wahl", "");
      var fotoText = el("span", "btn", "Foto auswählen");
      fotoLabel.append(foto, fotoText);
      karte.appendChild(fotoLabel);
      box.appendChild(karte);
    });
    box.appendChild(schalter("Angebot hinzufügen", false, "", function () {
      daten.push({
        slug: "", titel: "Neues Angebot", text: "Kurztext", bild: "",
        alt: "Angebot", typ: "Angebot", art: "beides", badge: "", gruppe: "Bauzaun & Absperrgitter",
        angebotspreis: "", streichpreis: "", datum: new Date().toISOString().slice(0, 10), von: "", bis: "", sichtbar: false,
      });
      stufe.aktuelles = daten;
      speichereStufe();
      zeichneInhalte();
      zeichneLeiste();
    }));
    var texte = el("details", "kat-block");
    texte.appendChild(el("summary", "", "Beschriftungen"));
    var quelle = inhalte.texte || {};
    Object.keys(quelle).forEach(function (key) {
      if (typeof quelle[key] !== "string") return;
      var input = document.createElement("input");
      input.value = (stufe.texte && stufe.texte[key]) || quelle[key];
      input.addEventListener("input", function () {
        if (!stufe.texte) stufe.texte = {};
        if (input.value === quelle[key]) delete stufe.texte[key];
        else stufe.texte[key] = input.value;
        speichereStufe();
        zeichneLeiste();
      });
      var zeile = el("label", "", TEXT_LABEL[key] || key.replace(/([A-Z])/g, " $1"));
      zeile.appendChild(input);
      texte.appendChild(zeile);
    });
    box.appendChild(texte);
  }

  function cropZeichnen() {
    if (!cropBild) return;
    var canvas = document.getElementById("crop");
    var ctx = canvas.getContext("2d");
    var zoom = Number(document.getElementById("crop-zoom").value);
    var px = Number(document.getElementById("crop-x").value) / 1000;
    var py = Number(document.getElementById("crop-y").value) / 1000;
    var seiten = cropBild.width / cropBild.height;
    var sichtW = cropBild.width / zoom;
    var sichtH = sichtW / (4 / 3);
    if (sichtH > cropBild.height) {
      sichtH = cropBild.height / zoom;
      sichtW = sichtH * (4 / 3);
    }
    var maxX = Math.max(cropBild.width - sichtW, 0);
    var maxY = Math.max(cropBild.height - sichtH, 0);
    var sx = maxX * px;
    var sy = maxY * py;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(cropBild, sx, sy, sichtW, sichtH, 0, 0, canvas.width, canvas.height);
    rasterZeichnen(ctx, canvas.width, canvas.height);
    cropBild._sx = sx;
    cropBild._sy = sy;
    cropBild._sw = sichtW;
    cropBild._sh = sichtH;
    void seiten;
  }

  function blobZuBase64(blob) {
    return blob.arrayBuffer().then(function (puffer) {
      var bytes = new Uint8Array(puffer);
      var bin = "";
      var schritt = 4096;
      for (var i = 0; i < bytes.length; i += schritt) {
        bin += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(i + schritt, bytes.length)));
      }
      return btoa(bin);
    });
  }

  function canvasBlob(canvas, typ, qualitaet) {
    return new Promise(function (resolve) { canvas.toBlob(resolve, typ, qualitaet); });
  }

  async function alsWebp(quellCanvas, breite, hoehe) {
    var canvas = document.createElement("canvas");
    canvas.width = breite;
    canvas.height = hoehe;
    canvas.getContext("2d").drawImage(quellCanvas, 0, 0, breite, hoehe);
    var qualitaet = 0.86;
    var blob = await canvasBlob(canvas, "image/webp", qualitaet);
    if (!blob || blob.type !== "image/webp") return { fehler: "Dieser Browser schreibt kein WebP." };
    while (blob.size > 500 * 1024 && qualitaet > 0.5) {
      qualitaet -= 0.08;
      blob = await canvasBlob(canvas, "image/webp", qualitaet);
    }
    if (blob.size > 500 * 1024) return { fehler: "Das Bild bleibt über 500 KiB." };
    return { base64: await blobZuBase64(blob) };
  }

  document.getElementById("kopf-mehr").addEventListener("click", function () {
    var links = document.getElementById("kopf-links");
    var offen = !links.classList.contains("ist-offen");
    links.classList.toggle("ist-offen", offen);
    document.getElementById("kopf-mehr").setAttribute("aria-expanded", offen ? "true" : "false");
  });
  document.getElementById("neu-produkt").addEventListener("click", function () { oeffneEditor("", true); });
  document.getElementById("zur-freigabe").addEventListener("click", function () { zeigeBereich("freigabe"); });
  document.getElementById("editor-zu").addEventListener("click", function () { schliesseEditor(); });
  document.getElementById("editor-abbrechen").addEventListener("click", function () { schliesseEditor(); });
  document.getElementById("aktuell-abbrechen").addEventListener("click", function () {
    document.getElementById("aktuell-dialog").close();
  });
  document.getElementById("editor").addEventListener("cancel", function (event) {
    if (editorZuErlaubt || !editorSchmutzig()) return;
    event.preventDefault();
    schliesseEditor();
  });
  cropZiehen("crop", "crop-x", "crop-y", cropZeichnen);
  cropZiehen("aktuell-crop", "aktuell-x", "aktuell-y", aktuellCropZeichnen);
  var tabKnoten = BEREICHE.map(function (id) { return document.getElementById("tab-" + id); });
  tabKnoten.forEach(function (tab, index) {
    tab.addEventListener("keydown", function (event) {
      var next = index;
      if (event.key === "ArrowRight") next = (index + 1) % tabKnoten.length;
      else if (event.key === "ArrowLeft") next = (index - 1 + tabKnoten.length) % tabKnoten.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = tabKnoten.length - 1;
      else return;
      event.preventDefault();
      zeigeBereich(BEREICHE[next]);
      tabKnoten[next].focus();
    });
  });
  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    var links = document.getElementById("kopf-links");
    if (!links.classList.contains("ist-offen")) return;
    links.classList.remove("ist-offen");
    document.getElementById("kopf-mehr").setAttribute("aria-expanded", "false");
  });
  document.addEventListener("click", function (event) {
    var links = document.getElementById("kopf-links");
    if (!links.classList.contains("ist-offen")) return;
    if (event.target.closest("#kopf-links") || event.target.closest("#kopf-mehr")) return;
    links.classList.remove("ist-offen");
    document.getElementById("kopf-mehr").setAttribute("aria-expanded", "false");
  });
  var tabLeiste = document.querySelector(".tabs");
  function tabFade() {
    var rahmen = document.querySelector(".tabs-rahmen");
    if (!rahmen || !tabLeiste) return;
    rahmen.classList.toggle("kann-scrollen", tabLeiste.scrollWidth > tabLeiste.clientWidth + 8);
  }
  if (tabLeiste) {
    tabLeiste.addEventListener("scroll", tabFade);
    window.addEventListener("resize", tabFade);
    tabFade();
  }
  function auswahlAn(an) {
    auswahlModus = an;
    if (!an) auswahl.clear();
    liste.classList.toggle("ist-auswahl", an);
    document.getElementById("auswahl-starten").hidden = an;
    document.getElementById("auswahl-ende").hidden = !an;
    document.getElementById("sammel-alle").hidden = !an;
    zeichneListe();
  }
  document.getElementById("auswahl-starten").addEventListener("click", function () { auswahlAn(true); });
  document.getElementById("auswahl-ende").addEventListener("click", function () { auswahlAn(false); });
  document.getElementById("auswahl-ende-bar").addEventListener("click", function () { auswahlAn(false); });
  document.getElementById("sammel-alle").addEventListener("click", function () {
    gefiltert().forEach(function (produkt) { auswahl.add(produkt.slug); });
    zeichneListe();
  });
  document.getElementById("sammel-keine").addEventListener("click", function () {
    auswahl.clear();
    zeichneListe();
  });
  document.getElementById("sammel-sichtbar").addEventListener("click", function () { sammelAnwenden("sichtbar"); });
  document.getElementById("sammel-aus").addEventListener("click", function () { sammelAnwenden("ausblenden"); });
  document.getElementById("sammel-kat-btn").addEventListener("click", function () { sammelAnwenden("kategorie"); });
  document.getElementById("sammel-papier").addEventListener("click", function () { sammelAnwenden("papier"); });
  liste.addEventListener("dragover", function (event) {
    var karte = event.target.closest && event.target.closest(".zeile");
    liste.querySelectorAll(".ist-ziel").forEach(function (knoten) {
      if (knoten !== karte) knoten.classList.remove("ist-ziel");
    });
    if (!karte || !ziehSlug) return;
    event.preventDefault();
    var rect = karte.getBoundingClientRect();
    var hinter = event.clientY > rect.top + rect.height / 2;
    karte.classList.add("ist-ziel");
    karte.dataset.drop = hinter ? "nach" : "vor";
  });
  liste.addEventListener("drop", function (event) {
    var karte = event.target.closest && event.target.closest(".zeile");
    if (!karte || !ziehSlug) return;
    event.preventDefault();
    var hinter = karte.dataset.drop === "nach";
    karte.classList.remove("ist-ziel");
    verschiebe(ziehSlug, karte.dataset.slug, hinter);
    ziehSlug = "";
  });
  document.getElementById("reihenfolge").addEventListener("click", function () {
    var an = !liste.classList.contains("ist-reihenfolge");
    liste.classList.toggle("ist-reihenfolge", an);
    this.setAttribute("aria-pressed", an ? "true" : "false");
    this.textContent = an ? "Reihenfolge fertig" : "Reihenfolge ändern";
  });
  document.getElementById("ed-mieten").addEventListener("click", function () {
    setzeSchalter("ed-mieten", document.getElementById("ed-mieten").getAttribute("aria-pressed") !== "true");
  });
  document.getElementById("ed-kaufen").addEventListener("click", function () {
    setzeSchalter("ed-kaufen", document.getElementById("ed-kaufen").getAttribute("aria-pressed") !== "true");
  });
  ["ed-name", "ed-mass", "ed-kurz", "ed-nummer"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", function () {
      if (editorNeu && (id === "ed-name" || id === "ed-nummer")) aktualisiereSlug(false);
      zeichneLive();
    });
  });
  document.getElementById("nummer-vorschlag").addEventListener("click", function () {
    schlageNummerVor(true);
    zeichneLive();
  });
  document.getElementById("ed-slug").addEventListener("input", function (event) {
    event.target.dataset.fest = "1";
  });
  document.getElementById("ed-zubehoer-suche").addEventListener("input", zeichneZubehoer);
  document.getElementById("foto").addEventListener("change", function (event) {
    var datei = event.target.files && event.target.files[0];
    var fehler = document.getElementById("editor-fehler");
    document.getElementById("foto-name").textContent = datei ? datei.name : "Keine Datei ausgewählt";
    if (!datei) return;
    if (!/^image\/(jpeg|png|webp)$/.test(datei.type)) {
      fehler.hidden = false;
      fehler.textContent = "Nur JPEG, PNG oder WebP.";
      return;
    }
    if (datei.size > 8 * 1024 * 1024) {
      fehler.hidden = false;
      fehler.textContent = "Die Datei ist größer als 8 MB.";
      return;
    }
    var url = URL.createObjectURL(datei);
    var bild = new Image();
    bild.onload = function () {
      cropBild = bild;
      document.getElementById("zuschnitt").hidden = false;
      cropZeichnen();
    };
    bild.src = url;
  });
  ["crop-zoom", "crop-x", "crop-y"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", cropZeichnen);
  });
  document.getElementById("crop-uebernehmen").addEventListener("click", async function () {
    var fehler = document.getElementById("editor-fehler");
    var slug = document.getElementById("ed-slug").value.trim();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      fehler.hidden = false;
      fehler.textContent = "Nur Kleinbuchstaben, Zahlen und Bindestriche.";
      document.getElementById("slug-fehler").hidden = false;
      document.getElementById("slug-fehler").textContent = "Nur Kleinbuchstaben, Zahlen und Bindestriche.";
      return;
    }
    var vorschau = document.createElement("canvas");
    vorschau.width = 1200;
    vorschau.height = 900;
    vorschau.getContext("2d").drawImage(cropBild, cropBild._sx, cropBild._sy, cropBild._sw, cropBild._sh, 0, 0, 1200, 900);
    var gross = await alsWebp(vorschau, 1200, 900);
    var klein = await alsWebp(vorschau, 640, 480);
    if (gross.fehler || klein.fehler) {
      fehler.hidden = false;
      fehler.textContent = gross.fehler || klein.fehler;
      return;
    }
    stufe.bilder["images/produkte/" + slug + ".webp"] = gross.base64;
    stufe.bilder["images/produkte/" + slug + "-640.webp"] = klein.base64;
    if (cropUrl) URL.revokeObjectURL(cropUrl);
    var roh = atob(gross.base64);
    var bytes = new Uint8Array(roh.length);
    for (var i = 0; i < roh.length; i += 1) bytes[i] = roh.charCodeAt(i);
    cropUrl = URL.createObjectURL(new Blob([bytes], { type: "image/webp" }));
    document.getElementById("foto-stand").textContent = "Zuschnitt liegt im Entwurf (1200×900 und 640×480, WebP).";
    fehler.hidden = true;
    zeichneLive();
    speichereStufe();
  });
  document.getElementById("editor-form").addEventListener("submit", function (event) {
    event.preventDefault();
    var fehler = document.getElementById("editor-fehler");
    var gelesen = editorFelder();
    if (!gelesen.felder.name) {
      fehler.hidden = false;
      fehler.textContent = "Der Name fehlt.";
      return;
    }
    var diff = editorNeu ? gelesen.felder : geaenderteFelder(gelesen.felder);
    if (editorNeu) {
      var slugFeld = document.getElementById("slug-fehler");
      if (!gelesen.slug) {
        fehler.hidden = false;
        fehler.textContent = "Die Seitenadresse fehlt.";
        slugFeld.hidden = false;
        slugFeld.textContent = "Die Seitenadresse fehlt.";
        return;
      }
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(gelesen.slug)) {
        fehler.hidden = false;
        fehler.textContent = "Nur Kleinbuchstaben, Zahlen und Bindestriche.";
        slugFeld.hidden = false;
        slugFeld.textContent = "Nur Kleinbuchstaben, Zahlen und Bindestriche.";
        return;
      }
      if (nachSlug.has(gelesen.slug)) {
        fehler.hidden = false;
        fehler.textContent = "Die Seitenadresse ist schon vergeben.";
        slugFeld.hidden = false;
        slugFeld.textContent = "Die Seitenadresse ist schon vergeben.";
        return;
      }
      if (!gelesen.felder.bilder) {
        fehler.hidden = false;
        fehler.textContent = "Ein neues Produkt braucht einen Foto-Zuschnitt.";
        return;
      }
      stufe.neu[gelesen.slug] = { felder: gelesen.felder };
      merkeNeu(gelesen.felder);
    } else if (Object.keys(diff).length) {
      if (!stufe.felder[editorSlug]) stufe.felder[editorSlug] = diff;
      else Object.assign(stufe.felder[editorSlug], diff);
    }
    if (!editorNeu) {
      setze(editorSlug, "status", gelesen.felder.status);
      setze(editorSlug, "mieten", gelesen.felder.mieten);
      setze(editorSlug, "kaufen", gelesen.felder.kaufen);
      setze(editorSlug, "kategorie", gelesen.felder.kategorie);
      setze(editorSlug, "unterkategorie", gelesen.felder.unterkategorie);
    }
    speichereStufe();
    editorZuErlaubt = true;
    editorSnapshot = JSON.stringify(editorFelder());
    document.getElementById("editor").close();
    zeichneListe();
    zeichneLeiste();
    document.getElementById("hinweis-live").textContent = "Im Entwurf: " + gelesen.felder.name;
  });

  function ausschnitt(bild, zoom, px, py) {
    var sichtW = bild.width / zoom;
    var sichtH = sichtW / (4 / 3);
    if (sichtH > bild.height) {
      sichtH = bild.height / zoom;
      sichtW = sichtH * (4 / 3);
    }
    var maxX = Math.max(bild.width - sichtW, 0);
    var maxY = Math.max(bild.height - sichtH, 0);
    return { sx: maxX * px, sy: maxY * py, sw: sichtW, sh: sichtH };
  }

  function aktuellCropZeichnen() {
    if (!cropBild) return;
    var canvas = document.getElementById("aktuell-crop");
    var box = ausschnitt(
      cropBild,
      Number(document.getElementById("aktuell-zoom").value),
      Number(document.getElementById("aktuell-x").value) / 1000,
      Number(document.getElementById("aktuell-y").value) / 1000,
    );
    var ctx = canvas.getContext("2d");
    ctx.drawImage(cropBild, box.sx, box.sy, box.sw, box.sh, 0, 0, canvas.width, canvas.height);
    rasterZeichnen(ctx, canvas.width, canvas.height);
    cropBild._sx = box.sx;
    cropBild._sy = box.sy;
    cropBild._sw = box.sw;
    cropBild._sh = box.sh;
  }

  function ladeAktuellCrop(datei) {
    var fehler = document.getElementById("aktuell-fehler");
    fehler.hidden = true;
    if (!/^image\/(jpeg|png|webp)$/.test(datei.type) || datei.size > 8 * 1024 * 1024) {
      fehler.hidden = false;
      fehler.textContent = "Nur JPEG, PNG oder WebP bis 8 MB.";
      return;
    }
    var bild = new Image();
    bild.onload = function () {
      cropBild = bild;
      document.getElementById("aktuell-dialog").showModal();
      aktuellCropZeichnen();
    };
    bild.onerror = function () {
      fehler.hidden = false;
      fehler.textContent = "Das Bild lässt sich nicht lesen.";
      document.getElementById("aktuell-dialog").showModal();
    };
    bild.src = URL.createObjectURL(datei);
  }

  ["aktuell-zoom", "aktuell-x", "aktuell-y"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", aktuellCropZeichnen);
  });
  document.getElementById("aktuell-zu").addEventListener("click", function () {
    document.getElementById("aktuell-dialog").close();
  });
  document.getElementById("aktuell-uebernehmen").addEventListener("click", async function () {
    var fehler = document.getElementById("aktuell-fehler");
    var eintrag = aktuellDaten && aktuellDaten[aktuellIndex];
    if (!eintrag || !cropBild) return;
    var id = aktuellBildId(eintrag.slug, aktuellIndex);
    var vorschau = document.createElement("canvas");
    vorschau.width = 1200;
    vorschau.height = 900;
    vorschau.getContext("2d").drawImage(cropBild, cropBild._sx, cropBild._sy, cropBild._sw, cropBild._sh, 0, 0, 1200, 900);
    var gross = await alsWebp(vorschau, 1200, 900);
    var klein = await alsWebp(vorschau, 640, 480);
    if (gross.fehler || klein.fehler) {
      fehler.hidden = false;
      fehler.textContent = gross.fehler || klein.fehler;
      return;
    }
    stufe.bilder["images/aktuelles/" + id + ".webp"] = gross.base64;
    stufe.bilder["images/aktuelles/" + id + "-640.webp"] = klein.base64;
    eintrag.bild = "images/aktuelles/" + id + ".webp";
    eintrag.bildKlein = "images/aktuelles/" + id + "-640.webp";
    eintrag.breite = 1200;
    eintrag.hoehe = 900;
    stufe.aktuelles = aktuellDaten;
    speichereStufe();
    document.getElementById("aktuell-dialog").close();
    zeichneInhalte();
    zeichneLeiste();
  });

  api("me").then(function (antwort) {
    if (antwort.ok && antwort.daten.user) zeigeApp(antwort.daten.user);
    else zeigeLogin("");
  });
})();
