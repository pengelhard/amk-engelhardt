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
      return { ok: false, daten: { fehler: "Die Anmeldung ist hier nicht erreichbar. Die Schaltzentrale braucht Cloudflare Pages." } };
    }
    var daten = null;
    try {
      daten = await res.json();
    } catch {
      daten = { fehler: "Die Anmeldung ist hier nicht erreichbar. Die Schaltzentrale braucht Cloudflare Pages." };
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

  function setze(slug, key, wert) {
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
      if (haupt && produkt.kategorie !== haupt) return false;
      if (unter && produkt.unterkategorie !== unter) return false;
      var ist = standVon(produkt.slug).ist;
      if (pill === "sichtbar" && ist.status !== "verfuegbar") return false;
      if (pill === "ausgeblendet" && ist.status !== "ausgeblendet") return false;
      if (pill === "verkauft" && ist.status !== "verkauft") return false;
      if (pill === "demnaechst" && ist.status !== "demnaechst") return false;
      if (pill === "kauf" && !(ist.kaufen && !ist.mieten)) return false;
      if (pill === "foto" && produkt.hatFoto) return false;
      if (pill === "entwurf" && !entwurf[produkt.slug]) return false;
      if (!nadel) return true;
      var heu = falten(produkt.name + " " + produkt.artikelnummer + " " + produkt.slug);
      return heu.includes(nadel);
    });
  }

  function zeichneZahl() {
    var alle = katalog.produkte.filter(function (produkt) { return produkt.istKatalogkarte; }).length;
    var gesamt = katalog.produkte.length;
    document.getElementById("bereich-karten").textContent = "Katalogkarten (" + alle + ")";
    document.getElementById("bereich-alle").textContent = "Alle inkl. Verkehrszeichen (" + gesamt + ")";
    var treffer = gefiltert();
    zahl.textContent = treffer.length + (treffer.length === 1 ? " Produkt" : " Produkte");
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
    var karte = el("article", "zeile" + (entwurf[slug] ? " ist-entwurf" : ""));
    karte.dataset.slug = slug;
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
    var titel = el("h2", "", produkt.name || slug);
    var meta = el("div", "meta");
    if (produkt.artikelnummer) meta.appendChild(el("span", "badge", produkt.artikelnummer));
    if (produkt.kategorie) meta.appendChild(el("span", "badge", produkt.kategorie));
    if (produkt.unterkategorie) meta.appendChild(el("span", "badge", produkt.unterkategorie));
    meta.appendChild(el("span", "badge", statusName(ist.status)));
    if (entwurf[slug]) meta.appendChild(el("span", "badge badge-entwurf", "Im Entwurf"));
    text.appendChild(titel);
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
    schalterBox.appendChild(schalter("Sichtbar", ist.status === "verfuegbar", "", function () {
      setze(slug, "status", ist.status === "verfuegbar" ? "ausgeblendet" : "verfuegbar");
    }));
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
    treffer.slice(0, seite).forEach(function (produkt) {
      liste.appendChild(zeichneKarte(produkt.slug));
    });
    mehr.hidden = treffer.length <= seite;
    mehr.textContent = "Weitere anzeigen (" + Math.max(treffer.length - seite, 0) + ")";
    zeichneZahl();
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

  function zeichneLeiste() {
    var box = document.getElementById("entwurf");
    var zeilen = aenderungen();
    var slugs = new Set(zeilen.map(function (zeile) { return zeile.slug; }));
    var verletzt = Object.keys(entwurf).some(function (slug) { return regel(standVon(slug).ist); });
    box.hidden = zeilen.length === 0 && !document.getElementById("erfolg").textContent;
    var produkte = slugs.size;
    document.getElementById("entwurf-text").textContent = zeilen.length
      ? zeilen.length + (zeilen.length === 1 ? " Änderung in " : " Änderungen in ")
        + produkte + (produkte === 1 ? " Produkt im Entwurf" : " Produkten im Entwurf")
      : "";
    var diff = document.getElementById("entwurf-diff");
    diff.replaceChildren();
    zeilen.forEach(function (zeile) {
      diff.appendChild(el("li", "", zeile.name + " · " + zeile.text));
    });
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
    }
    zeichneListe();
    zeichneLeiste();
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
    var link = document.createElement("a");
    link.href = antwort.daten.commitUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Commit ansehen";
    var meldung = el("p", "erfolg", "Rückgängig ist veröffentlicht. Die Live-Seite aktualisiert sich in etwa 30–60 Sekunden. ");
    meldung.appendChild(link);
    document.getElementById("verlauf-liste").prepend(meldung);
  }

  document.getElementById("nutzer").addEventListener("change", function (event) {
    document.getElementById("nutzer-frei").hidden = event.target.value !== "";
  });

  document.getElementById("login-form").addEventListener("submit", async function (event) {
    event.preventDefault();
    var wahl = document.getElementById("nutzer").value;
    var userId = wahl || document.getElementById("nutzer-name").value.trim();
    var password = document.getElementById("passwort").value;
    var fehler = document.getElementById("login-fehler");
    if (!userId || !password) {
      fehler.hidden = false;
      fehler.textContent = "Bitte Nutzer und Passwort eintragen.";
      return;
    }
    var knopf = event.target.querySelector("button");
    knopf.disabled = true;
    var antwort = await api("login", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ userId: userId, password: password }),
    });
    knopf.disabled = false;
    if (!antwort.ok) {
      fehler.hidden = false;
      fehler.textContent = antwort.daten.fehler || "Anmeldung fehlgeschlagen.";
      return;
    }
    document.getElementById("passwort").value = "";
    zeigeApp(antwort.daten.user);
  });

  document.getElementById("abmelden").addEventListener("click", async function () {
    await api("logout", { method: "POST" });
    zeigeLogin("");
  });

  document.getElementById("tab-sortiment").addEventListener("click", function () {
    verlaufOffen = false;
    document.getElementById("sortiment").hidden = false;
    document.getElementById("verlauf").hidden = true;
    document.getElementById("tab-sortiment").setAttribute("aria-selected", "true");
    document.getElementById("tab-verlauf").setAttribute("aria-selected", "false");
  });

  document.getElementById("tab-verlauf").addEventListener("click", function () {
    verlaufOffen = true;
    document.getElementById("sortiment").hidden = true;
    document.getElementById("verlauf").hidden = false;
    document.getElementById("tab-sortiment").setAttribute("aria-selected", "false");
    document.getElementById("tab-verlauf").setAttribute("aria-selected", "true");
    verlaufLaden();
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
  });

  document.getElementById("entwurf-weg").addEventListener("click", function () {
    entwurf = {};
    schreibe(ENTWURF, entwurf);
    document.getElementById("erfolg").hidden = true;
    document.getElementById("erfolg").textContent = "";
    zeichneListe();
    zeichneLeiste();
  });

  document.getElementById("veroeffentlichen").addEventListener("click", async function () {
    var knopf = document.getElementById("veroeffentlichen");
    var zeilen = aenderungen();
    if (!zeilen.length) return;
    if (Object.keys(entwurf).some(function (slug) { return regel(standVon(slug).ist); })) return;
    var changes = Object.keys(entwurf).map(function (slug) {
      return { slug: slug, patch: entwurf[slug] };
    });
    knopf.disabled = true;
    knopf.dataset.wartet = "1";
    knopf.textContent = "Veröffentlicht …";
    var antwort = await api("publish", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ changes: changes }),
    });
    delete knopf.dataset.wartet;
    knopf.textContent = "Jetzt veröffentlichen";
    var fehler = document.getElementById("pub-fehler");
    var erfolg = document.getElementById("erfolg");
    if (!antwort.ok) {
      fehler.hidden = false;
      fehler.textContent = antwort.daten.fehler || "Veröffentlichen ist fehlgeschlagen.";
      zeichneLeiste();
      return;
    }
    Object.keys(entwurf).forEach(function (slug) {
      optimistisch[slug] = standVon(slug).ist;
    });
    entwurf = {};
    schreibe(ENTWURF, entwurf);
    schreibe(LIVE, optimistisch);
    erfolg.hidden = false;
    erfolg.textContent = "Veröffentlicht. Die Live-Seite aktualisiert sich in etwa 30–60 Sekunden. ";
    var link = document.createElement("a");
    link.href = antwort.daten.commitUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Commit ansehen";
    erfolg.appendChild(link);
    fehler.hidden = true;
    fehler.textContent = "";
    zeichneListe();
    zeichneLeiste();
  });

  api("me").then(function (antwort) {
    if (antwort.ok && antwort.daten.user) zeigeApp(antwort.daten.user);
    else zeigeLogin("");
  });
})();
