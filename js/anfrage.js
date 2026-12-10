import { anfrageBetreff, anfrageWaText, themaVon } from "./anfrage-text.mjs";

(function () {
  var form = document.getElementById("anfrage-form");
  var leer = document.getElementById("anfrage-leer");
  if (!form || !leer || !window.CART) return;

  function texte(key) { return ((window.SITE || {}).texte || {})[key] || ""; }
  function esc(wert) {
    return String(wert ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function weltVon(item) {
    if (item.welt === "miete" || item.welt === "kauf") return item.welt;
    return String(item.id || "").indexOf("miete:") === 0 ? "miete" : "kauf";
  }
  function slugVon(item) {
    if (item.slug) return item.slug;
    var teile = String(item.id || "").split(":");
    return teile[1] || "";
  }
  function bildVon(item) {
    var pfad = String(item.bild || "");
    if (!pfad) return "";
    if (/^(https?:|\/)/.test(pfad)) return pfad;
    return "../" + pfad.replace(/^\/+/, "");
  }
  function istMiete(items) { return items.some(function (item) { return weltVon(item) === "miete"; }); }
  function istVerkehr(item) {
    return item.kat === "verkehrssicherung" || String(item.id || "").indexOf("verkehr") !== -1;
  }
  function metaKey() { return (window.SITE && window.SITE.legacyMetaKey) || ""; }
  function loadMeta() {
    if (!metaKey()) return {};
    try { return JSON.parse(localStorage.getItem(metaKey()) || "{}") || {}; } catch (error) { return {}; }
  }
  function saveMeta(daten) {
    if (metaKey()) localStorage.setItem(metaKey(), JSON.stringify(daten));
  }
  function readMeta() {
    var data = {};
    form.querySelectorAll("[name]").forEach(function (field) {
      if (field.type === "radio") { if (field.checked) data[field.name] = field.value; return; }
      if (field.type === "checkbox") { data[field.name] = field.checked ? "ja" : ""; return; }
      data[field.name] = field.value;
    });
    return data;
  }
  function fill(meta) {
    Object.keys(meta || {}).forEach(function (key) {
      form.querySelectorAll('[name="' + key + '"]').forEach(function (field) {
        if (field.type === "radio") field.checked = field.value === meta[key];
        else if (field.type === "checkbox") field.checked = meta[key] === "ja";
        else if (meta[key] != null) field.value = meta[key];
      });
    });
  }
  function clamp(wert) {
    var n = parseInt(wert, 10);
    if (!n || n < 1) n = 1;
    if (n > 9999) n = 9999;
    return n;
  }
  var laengen = {};
  var dreissig = {};
  function zahlDe(text) {
    var n = Number(String(text || "").replace(",", "."));
    return n > 0 ? n : 0;
  }
  function meterSatz(item) {
    var feld = laengen[slugVon(item)];
    if (!feld || String(item.variante || "") === "set") return "";
    var summe = Math.round(feld * item.qty * 10) / 10;
    if (!summe) return "";
    var text = Math.abs(summe - Math.round(summe)) < 0.001 ? String(Math.round(summe)) : summe.toFixed(1).replace(".", ",");
    return text + " m";
  }
  function holeLaengen() {
    var ziel = new URL("../data/catalog.json", document.baseURI);
    return fetch(ziel.href).then(function (antwort) {
      if (!antwort.ok) return;
      return antwort.json();
    }).then(function (json) {
      ((json && json.produkte) || []).forEach(function (produkt) {
        if (!produkt) return;
        if (produkt.dreissig) dreissig[produkt.slug] = true;
        if (produkt.kategorie !== "bauzaun" && produkt.kategorie !== "gitter") return;
        var n = zahlDe(produkt.feldLaenge || produkt.laenge);
        if (n) laengen[produkt.slug] = n;
      });
    }).catch(function () {});
  }
  function zeile(item) {
    var bild = bildVon(item);
    var href = "../produkt/" + encodeURIComponent(slugVon(item)) + "/";
    var bildHtml = bild ? '<img src="' + esc(bild) + '" alt="" width="56" height="56">' : "";
    var miete = weltVon(item) === "miete";
    var welt = miete ? texte("mieten") : texte("kaufen");
    var badge = miete ? "badge badge--miete" : "badge badge--kauf";
    var meter = meterSatz(item);
    var meterHtml = meter ? '<span class="korb-meter">' + esc(meter) + "</span>" : "";
    return '<li class="korb-zeile"><a class="korb-bild" href="' + esc(href) + '">' + bildHtml + '</a><div class="korb-haupt"><div class="korb-kopf"><a class="korb-name" href="' + esc(href) + '">' + esc(item.name) + '</a><span class="' + badge + '">' + esc(welt) + '</span><button type="button" class="korb-weg" data-weg="' + esc(item.id) + '" aria-label="' + esc(texte("entfernen") + " " + item.name) + '">×</button></div><div class="korb-werkzeug"><div class="stepper"><button type="button" data-step="-1" data-id="' + esc(item.id) + '" aria-label="' + esc(texte("weniger")) + '">−</button><input data-menge="' + esc(item.id) + '" inputmode="numeric" value="' + esc(item.qty) + '" aria-label="' + esc(texte("menge") + " " + item.name) + '"><button type="button" data-step="1" data-id="' + esc(item.id) + '" aria-label="' + esc(texte("mehrMenge")) + '">+</button></div>' + meterHtml + "</div></div></li>";
  }
  var schritt = 1;
  var warLeer = true;
  var themaId = "";
  function katVon(item) {
    var kat = String(item.kat || "");
    if (kat) return kat;
    var id = (String(item.id || "") + " " + String(item.slug || "")).toLowerCase();
    if (id.indexOf("verkehr") !== -1 || id.indexOf("schild") !== -1) return "verkehr";
    if (id.indexOf("anhaenger") !== -1) return "anhaenger";
    if (id.indexOf("absperr") !== -1 || id.indexOf("gitter") !== -1) return "gitter";
    if (id.indexOf("bauzaun") !== -1) return "bauzaun";
    return "";
  }
  function gemischteMiete(items) {
    var kats = {};
    items.forEach(function (item) {
      if (weltVon(item) !== "miete") return;
      var kat = katVon(item);
      if (kat) kats[kat] = true;
    });
    return Object.keys(kats).length > 1;
  }
  function summeText(miete, kauf) {
    var teile = [];
    if (miete.length) teile.push(miete.length + "× Mieten");
    if (kauf.length) teile.push(kauf.length + "× Kaufen");
    return teile.join(" · ");
  }
  function leistungWert() { return val("leistung") || "lieferung"; }
  function zeigeSchritt(nr, scrollen) {
    var leerKorb = !window.CART.all().length;
    if (leerKorb) nr = 2;
    schritt = nr === 2 ? 2 : 1;
    var eins = document.getElementById("anfrage-schritt-1");
    var zwei = document.getElementById("anfrage-schritt-2");
    if (eins) eins.hidden = schritt !== 1;
    if (zwei) zwei.hidden = schritt !== 2;
    document.querySelectorAll("#anfrage-schritte [data-schritt]").forEach(function (knopf) {
      if (knopf.getAttribute("data-schritt") === String(schritt)) knopf.setAttribute("aria-current", "step");
      else knopf.removeAttribute("aria-current");
    });
    form.classList.toggle("anfrage-form--text", leerKorb);
    var zurueckKnopf = document.getElementById("anfrage-zurueck");
    if (zurueckKnopf) zurueckKnopf.hidden = leerKorb;
    var auswahl = document.getElementById("anfrage-auswahl");
    if (auswahl) auswahl.hidden = leerKorb;
    var seiteKarte = document.getElementById("anfrage-seite-karte");
    if (seiteKarte) seiteKarte.hidden = leerKorb;
    if (scrollen) window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function syncAnsicht(daten) {
    var miete = daten.filter(function (item) { return weltVon(item) === "miete"; });
    var kauf = daten.filter(function (item) { return weltVon(item) !== "miete"; });
    var nurKauf = miete.length === 0 && kauf.length > 0;
    var kombiniert = miete.length > 0 && kauf.length > 0;
    var nur = document.querySelector("[data-leistung-nur]");
    if (nur) nur.hidden = nurKauf;
    if (nurKauf && leistungWert() === "nur") {
      var standard = form.querySelector('input[name="leistung"][value="lieferung"]');
      if (standard) standard.checked = true;
    }
    var abholung = leistungWert() === "abholung";
    var lieferText = document.querySelector("[data-leistung-lieferung]");
    if (lieferText) lieferText.textContent = miete.length ? "Lieferung, Aufbau & Abbau" : "Lieferung";
    var zeit = document.getElementById("anfrage-zeit");
    if (zeit) zeit.hidden = miete.length === 0;
    var zeitTitel = document.getElementById("anfrage-zeit-titel");
    if (zeitTitel) zeitTitel.textContent = kombiniert ? "Mietzeitraum" : "Zeitraum";
    var hinweis = document.getElementById("anfrage-zeit-hinweis");
    if (hinweis) hinweis.hidden = miete.length === 0 || !gemischteMiete(daten);
    var fahrtTitel = document.getElementById("anfrage-fahrt-titel");
    var fahrtLegende = document.getElementById("anfrage-fahrt-legende");
    var fahrtName = kombiniert ? "Lieferung & Aufbau" : (miete.length ? "Leistung" : "Lieferung");
    if (fahrtTitel) fahrtTitel.textContent = fahrtName;
    if (fahrtLegende) fahrtLegende.textContent = fahrtName;
    var fahrt = document.getElementById("anfrage-fahrt");
    if (fahrt) fahrt.hidden = daten.length === 0;
    var ortBox = document.getElementById("anfrage-ort");
    if (ortBox) ortBox.hidden = daten.length === 0 || abholung;
    var verkehr = document.getElementById("anfrage-verkehr");
    if (verkehr) verkehr.hidden = !daten.some(istVerkehr);
    var zaun = document.getElementById("anfrage-zaun");
    if (zaun) zaun.hidden = true;
    ["von", "bis"].forEach(function (id) {
      var feld = document.getElementById(id);
      if (feld) feld.required = miete.length > 0;
    });
    ["ort", "plz"].forEach(function (id) {
      var feld = document.getElementById(id);
      if (feld) feld.required = daten.length > 0 && !abholung;
    });
    schreibeAuswahl(daten, miete, kauf);
    var weitere = document.getElementById("anfrage-weitere");
    if (weitere) weitere.href = miete.length === 0 && kauf.length > 0 ? "../kaufen/" : "../mieten/";
  }
  function auswahlZeile(item) {
    var miete = weltVon(item) === "miete";
    var badge = miete ? "badge badge--miete" : "badge badge--kauf";
    var welt = miete ? "Mieten" : "Kaufen";
    return '<li class="korb-auswahl-zeile"><span class="korb-auswahl-name">' + esc(item.qty + "× " + item.name) + '</span><span class="' + badge + '">' + esc(welt) + "</span></li>";
  }
  function schreibeAuswahl(daten, miete, kauf) {
    var label = "Ihre Auswahl (" + summeText(miete, kauf) + ")";
    var summe = document.getElementById("anfrage-summe");
    if (summe) summe.textContent = label;
    var seiteSumme = document.getElementById("anfrage-seite-summe");
    if (seiteSumme) seiteSumme.textContent = label;
    var html = daten.map(auswahlZeile).join("");
    ["anfrage-auswahl-liste", "anfrage-seite-liste"].forEach(function (id) {
      var liste = document.getElementById(id);
      if (liste) liste.innerHTML = html;
    });
    var zahl = document.getElementById("anfrage-weiter-zahl");
    if (zahl) zahl.textContent = daten.length + " Artikel";
  }
  function mehrSync() {
    var details = document.getElementById("anfrage-mehr");
    if (details && val("firma")) details.open = true;
  }
  function aktuellesThema() { return themaVon(themaId); }
  function liesThema() {
    try { return new URLSearchParams(window.location.search).get("thema") || ""; }
    catch (error) { return ""; }
  }
  function syncThema() {
    var thema = aktuellesThema();
    var box = document.getElementById("anfrage-thema");
    var name = document.getElementById("anfrage-thema-name");
    if (name) name.textContent = thema ? "Thema: " + thema.label : "";
    if (box) box.hidden = !thema;
    var nachrichtFeld = document.getElementById("nachricht");
    if (nachrichtFeld) {
      if (thema) nachrichtFeld.setAttribute("placeholder", thema.platzhalter);
      else nachrichtFeld.removeAttribute("placeholder");
    }
    var label = form.querySelector('label[for="nachricht"]');
    var optional = window.CART.all().length > 0 || !!thema;
    if (label) label.textContent = optional ? "Nachricht (optional)" : "Nachricht";
    var mailHinweis = document.getElementById("anfrage-mail-hinweis");
    if (mailHinweis) {
      mailHinweis.textContent = window.CART.all().length
        ? "„Anfrage senden“ öffnet Ihr E-Mail-Programm mit fertiger Artikelliste."
        : "„Anfrage senden“ öffnet Ihr E-Mail-Programm mit Ihrer Nachricht.";
    }
  }
  function render(items) {
    var daten = items || window.CART.all();
    if (warLeer && daten.length) schritt = 1;
    if (!daten.length) schritt = 2;
    warLeer = daten.length === 0;
    leer.hidden = daten.length > 0;
    form.hidden = false;
    var schritte = document.getElementById("anfrage-schritte");
    if (schritte) schritte.hidden = daten.length === 0;
    var titel = document.getElementById("anfrage-titel");
    if (titel) titel.textContent = daten.length ? "Anfragekorb (" + daten.length + " Artikel)" : "Anfragekorb";
    var miete = daten.filter(function (item) { return weltVon(item) === "miete"; });
    var kauf = daten.filter(function (item) { return weltVon(item) !== "miete"; });
    var mieteListe = document.getElementById("anfrage-liste-miete");
    var kaufListe = document.getElementById("anfrage-liste-kauf");
    if (mieteListe) {
      mieteListe.classList.add("korb-liste");
      mieteListe.innerHTML = miete.map(zeile).join("");
    }
    if (kaufListe) {
      kaufListe.classList.add("korb-liste");
      kaufListe.innerHTML = kauf.map(zeile).join("");
    }
    var mieteBox = document.getElementById("anfrage-miete-bereich");
    var kaufBox = document.getElementById("anfrage-kauf-bereich");
    if (mieteBox) mieteBox.hidden = miete.length === 0;
    if (kaufBox) kaufBox.hidden = kauf.length === 0;
    var mieteTitel = document.getElementById("anfrage-miete-titel");
    var kaufTitel = document.getElementById("anfrage-kauf-titel");
    if (mieteTitel) mieteTitel.textContent = "Mieten (" + miete.length + ")";
    if (kaufTitel) kaufTitel.textContent = "Kaufen (" + kauf.length + ")";
    syncThema();
    syncAnsicht(daten);
    zeigeSchritt(schritt, false);
  }
  function fehler(feld, text) {
    var id = (feld.id || feld.name) + "-fehler";
    var knoten = document.getElementById(id);
    if (!knoten) {
      knoten = document.createElement("p");
      knoten.id = id;
      knoten.className = "field-error";
      var box = feld.closest(".field") || feld.parentNode;
      box.appendChild(knoten);
    }
    feld.setAttribute("aria-invalid", "true");
    feld.setAttribute("aria-describedby", id);
    knoten.hidden = !text;
    knoten.textContent = text || "";
    return knoten;
  }
  function klar(feld) {
    if (!feld) return;
    feld.removeAttribute("aria-invalid");
    var knoten = document.getElementById((feld.id || feld.name) + "-fehler");
    if (knoten) { knoten.hidden = true; knoten.textContent = ""; }
  }
  function val(name) { return String((readMeta()[name] || "")).trim(); }
  function nachricht() {
    var daten = readMeta();
    daten.leistung = leistungWert();
    var thema = aktuellesThema();
    return anfrageWaText({
      items: window.CART.all(),
      meta: daten,
      laengen: laengen,
      dreissig: dreissig,
      thema: thema ? thema.label : "",
    });
  }
  function betreffText() {
    var formular = (window.SITE && window.SITE.formular) || {};
    return anfrageBetreff(formular.betreff || texte("anfrage"), aktuellesThema());
  }
  function mailto() {
    var formular = (window.SITE && window.SITE.formular) || {};
    return "mailto:" + (formular.ziel || "") + "?subject=" + encodeURIComponent(betreffText()) + "&body=" + encodeURIComponent(nachricht());
  }
  function pruefeAngaben() {
    var name = form.elements.name;
    var telefon = form.elements.telefon;
    var email = form.elements.email;
    var datenschutz = form.elements.datenschutz;
    var nachrichtFeld = document.getElementById("nachricht");
    var erster = null;
    klar(name); klar(telefon); klar(email); klar(datenschutz); klar(nachrichtFeld);
    if (!val("name")) { fehler(name, texte("namePflicht")); erster = erster || name; }
    if (!val("telefon") && !val("email")) { fehler(telefon, texte("kontaktPflicht")); erster = erster || telefon; }
    if (val("email") && email.validity && email.validity.typeMismatch) { fehler(email, texte("mailPflicht")); erster = erster || email; }
    if (datenschutz && !datenschutz.checked) { fehler(datenschutz, texte("datenschutzPflicht")); erster = erster || datenschutz; }
    var posten = window.CART.all();
    if (!posten.length && !aktuellesThema() && !val("nachricht")) {
      fehler(nachrichtFeld, "Bitte eine Nachricht schreiben.");
      erster = erster || nachrichtFeld;
    }
    if (istMiete(posten)) {
      var von = document.getElementById("von");
      var bis = document.getElementById("bis");
      klar(von); klar(bis);
      if (!val("von") || !val("bis") || val("bis") < val("von")) {
        var ziel = !val("von") ? von : bis;
        fehler(ziel, texte("zeitPflicht"));
        erster = erster || ziel;
      }
    }
    if (posten.length && leistungWert() !== "abholung") {
      var ort = document.getElementById("ort");
      var plz = document.getElementById("plz");
      klar(ort); klar(plz);
      if (ort && !val("ort")) { fehler(ort, "Bitte den Einsatzort angeben."); erster = erster || ort; }
      if (plz && !val("plz")) { fehler(plz, "Bitte die PLZ angeben."); erster = erster || plz; }
    }
    if (erster) { erster.focus(); return false; }
    return true;
  }

  document.getElementById("anfrage-liste").addEventListener("click", function (event) {
    var weg = event.target.closest("[data-weg]");
    if (weg) { window.CART.remove(weg.getAttribute("data-weg")); return; }
    var schritt = event.target.closest("[data-step]");
    if (!schritt) return;
    var id = schritt.getAttribute("data-id");
    var feld = document.querySelector('[data-menge="' + id.replace(/"/g, "") + '"]');
    var aktuell = window.CART.all().filter(function (item) { return item.id === id; })[0];
    var n = clamp((aktuell ? aktuell.qty : 1) + (parseInt(schritt.getAttribute("data-step"), 10) || 0));
    if (feld) feld.value = String(n);
    window.CART.set(id, n);
  });
  document.getElementById("anfrage-liste").addEventListener("change", function (event) {
    var feld = event.target.closest("[data-menge]");
    if (!feld) return;
    var n = clamp(feld.value);
    feld.value = String(n);
    window.CART.set(feld.getAttribute("data-menge"), n);
  });

  form.addEventListener("input", function () {
    saveMeta(readMeta());
    mehrSync();
  });
  form.addEventListener("change", function (event) {
    saveMeta(readMeta());
    if (event.target && event.target.name === "leistung") syncAnsicht(window.CART.all());
  });
  var schritte = document.getElementById("anfrage-schritte");
  if (schritte) schritte.addEventListener("click", function (event) {
    var knopf = event.target.closest("[data-schritt]");
    if (!knopf || !window.CART.all().length) return;
    zeigeSchritt(Number(knopf.getAttribute("data-schritt")), true);
  });
  var weiter = document.getElementById("anfrage-weiter");
  if (weiter) weiter.addEventListener("click", function () { zeigeSchritt(2, true); });
  var zurueck = document.getElementById("anfrage-zurueck");
  if (zurueck) zurueck.addEventListener("click", function () { zeigeSchritt(1, true); });
  ["anfrage-aendern", "anfrage-seite-aendern"].forEach(function (id) {
    var knopf = document.getElementById(id);
    if (knopf) knopf.addEventListener("click", function () { zeigeSchritt(1, true); });
  });
  var status = document.getElementById("anfrage-status");
  var wa = document.getElementById("anfrage-wa");
  if (wa && window.SITE && window.SITE.whatsappUrl) {
    wa.href = window.SITE.whatsappUrl;
    wa.addEventListener("click", function (event) {
      if (!pruefeAngaben()) { event.preventDefault(); return; }
      var basis = window.SITE.whatsappUrl;
      var trenner = basis.indexOf("?") >= 0 ? "&" : "?";
      wa.href = basis + trenner + "text=" + encodeURIComponent(nachricht());
    });
  }
  var themaWeg = document.getElementById("anfrage-thema-weg");
  if (themaWeg) themaWeg.addEventListener("click", function () {
    themaId = "";
    try {
      var url = new URL(window.location.href);
      url.searchParams.delete("thema");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    } catch (error) {}
    syncThema();
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (window.CART.all().length && schritt !== 2) { zeigeSchritt(2, true); return; }
    if (!pruefeAngaben()) return;
    var falle = form.querySelector('[name="botcheck"]');
    var adapter = window.FORM_ADAPTER;
    if (falle && String(falle.value || "").trim()) {
      if (adapter) adapter.send({ honeypot: true, thanks: "danke/", status: status, mailto: mailto() });
      return;
    }
    if (!adapter) {
      if (status) status.textContent = texte("mailOeffnet");
      location.href = mailto();
      return;
    }
    adapter.send({
      status: status,
      mailto: mailto(),
      subject: betreffText(),
      name: val("name"),
      email: val("email"),
      message: nachricht()
    });
  });

  themaId = (themaVon(liesThema()) || {}).id || "";
  fill(loadMeta());
  mehrSync();
  syncThema();
  if (window.CART.subscribe) window.CART.subscribe(render);
  render(window.CART.all());
  holeLaengen().then(function () { render(window.CART.all()); });
})();
