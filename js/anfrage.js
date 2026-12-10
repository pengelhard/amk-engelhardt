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
        if (!produkt || (produkt.kategorie !== "bauzaun" && produkt.kategorie !== "gitter")) return;
        var n = zahlDe(produkt.laenge);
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
  function render(items) {
    var daten = items || window.CART.all();
    leer.hidden = daten.length > 0;
    form.hidden = daten.length === 0;
    var titel = document.getElementById("anfrage-titel");
    if (titel) titel.textContent = (texte("ihreAnfrage") || "Ihre Anfrage") + " (" + daten.length + ")";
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
    var zeit = document.getElementById("anfrage-zeit");
    if (zeit) zeit.hidden = miete.length === 0;
    var verkehr = document.getElementById("anfrage-verkehr");
    if (verkehr) verkehr.hidden = !daten.some(istVerkehr);
    var zaun = document.getElementById("anfrage-zaun");
    if (zaun) zaun.hidden = true;
    ["von", "bis", "ort", "plz"].forEach(function (id) {
      var feld = document.getElementById(id);
      if (feld) feld.required = miete.length > 0 && (id === "von" || id === "bis" || id === "ort" || id === "plz");
    });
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
    var items = window.CART.all();
    var lines = ["Anfrage", ""];
    items.forEach(function (item) {
      var art = weltVon(item) === "miete" ? texte("mieten") : texte("kaufen");
      var meter = meterSatz(item);
      lines.push(art + " — " + item.name + " — " + texte("menge") + " " + item.qty + (meter ? " — " + meter : ""));
    });
    lines.push("");
    if (istMiete(items)) {
      if (val("von") || val("bis")) lines.push("Zeitraum: " + val("von") + " bis " + val("bis"));
      var leistung = val("leistung");
      var leistungText = leistung === "abholung" ? "Selbstabholung" : (leistung === "nur" ? "Nur Lieferung" : "Lieferung, Aufbau und Abbau");
      lines.push("Leistung: " + leistungText);
      if (val("ort")) lines.push("Einsatzort: " + val("ort"));
      if (val("plz")) lines.push("PLZ: " + val("plz"));
    }
    if (val("genehmigung") === "ja") lines.push("Genehmigung/Verkehrsrechtliche Anordnung");
    lines.push("");
    lines.push("Name: " + val("name"));
    if (val("firma")) lines.push("Firma: " + val("firma"));
    lines.push("Telefon: " + val("telefon"));
    lines.push("E-Mail: " + val("email"));
    if (val("nachricht")) lines.push("", "Nachricht:", val("nachricht"));
    lines.push("", texte("preis"));
    return lines.join("\n");
  }
  function mailto() {
    var formular = (window.SITE && window.SITE.formular) || {};
    return "mailto:" + (formular.ziel || "") + "?subject=" + encodeURIComponent(formular.betreff || texte("anfrage")) + "&body=" + encodeURIComponent(nachricht());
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

  form.addEventListener("input", function () { saveMeta(readMeta()); });
  var status = document.getElementById("anfrage-status");
  var wa = document.getElementById("anfrage-wa");
  if (wa && window.SITE && window.SITE.whatsappUrl) {
    wa.href = window.SITE.whatsappUrl;
    wa.addEventListener("click", function () {
      var basis = window.SITE.whatsappUrl;
      var trenner = basis.indexOf("?") >= 0 ? "&" : "?";
      wa.href = basis + trenner + "text=" + encodeURIComponent(nachricht());
    });
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!window.CART.all().length) return;
    var name = form.elements.name;
    var telefon = form.elements.telefon;
    var email = form.elements.email;
    var datenschutz = form.elements.datenschutz;
    var erster = null;
    klar(name); klar(telefon); klar(email); klar(datenschutz);
    if (!val("name")) { fehler(name, texte("namePflicht")); erster = erster || name; }
    if (!val("telefon") && !val("email")) { fehler(telefon, texte("kontaktPflicht")); erster = erster || telefon; }
    if (val("email") && email.validity && email.validity.typeMismatch) { fehler(email, texte("mailPflicht")); erster = erster || email; }
    if (datenschutz && !datenschutz.checked) { fehler(datenschutz, texte("datenschutzPflicht")); erster = erster || datenschutz; }
    if (istMiete(window.CART.all())) {
      var von = document.getElementById("von");
      var bis = document.getElementById("bis");
      klar(von); klar(bis);
      if (!val("von") || !val("bis") || val("bis") < val("von")) {
        var ziel = !val("von") ? von : bis;
        fehler(ziel, texte("zeitPflicht"));
        erster = erster || ziel;
      }
    }
    if (erster) { erster.focus(); return; }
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
      subject: (window.SITE.formular || {}).betreff || "",
      name: val("name"),
      email: val("email"),
      message: nachricht()
    });
  });

  fill(loadMeta());
  if (window.CART.subscribe) window.CART.subscribe(render);
  render(window.CART.all());
  holeLaengen().then(function () { render(window.CART.all()); });
})();
