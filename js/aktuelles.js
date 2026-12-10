(function () {
  var nodes = document.querySelectorAll("[data-aktuelles]");
  if (!nodes.length) return;

  var TYPES = { "Angebot": true, "Neu": true, "Neuheit": true, "Besonderes Produkt": true };
  var LABELS = { "Neuheit": "Neu", "Neu": "Neu", "Angebot": "Angebot", "Besonderes Produkt": "Besonderes Produkt" };
  var GRUPPEN = {
    "zaun": "zaun",
    "schilder": "schilder",
    "absperrung": "absperrung",
    "anhaenger": "anhaenger",
    "Bauzaun & Absperrgitter": "zaun",
    "Verkehrsschilder": "schilder",
    "Verkehrsabsperreinrichtungen": "absperrung",
    "Anhänger": "anhaenger",
    "Anhaenger": "anhaenger"
  };

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function localPath(value) {
    var path = String(value || "").trim();
    if (!path || /^[a-z]+:/i.test(path) || path.indexOf("..") !== -1) return "";
    return path.replace(/^\/+/, "");
  }

  function stillValid(entry, tag) {
    var von = String(entry.von || "").trim();
    var bis = String(entry.bis || "").trim();
    if (von && (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(von) || von > tag)) return false;
    if (bis && (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(bis) || bis < tag)) return false;
    return true;
  }

  function heute() {
    try {
      return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Europe/Berlin",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }).format(new Date());
    } catch (error) {
      return new Date().toISOString().slice(0, 10);
    }
  }

  function visible(entry) {
    return entry.sichtbar !== false && entry.sichtbar !== "false" && entry.sichtbar !== "nein";
  }

  function stamp(entry) {
    if (!entry.datum) return 0;
    var time = Date.parse(entry.datum);
    return isNaN(time) ? 0 : time;
  }

  function liveEntries(entries) {
    return entries.filter(function (entry) {
      return entry && entry.titel && visible(entry) && stillValid(entry, heute());
    }).sort(function (a, b) {
      return stamp(b) - stamp(a);
    });
  }

  function wegOf(entry) {
    var value = String(entry.weg || "").trim().toLowerCase();
    if (value === "miete" || value === "kauf" || value === "beides") return value;
    return "beides";
  }

  function artOf(entry) {
    var value = String(entry.art || "").trim().toLowerCase();
    if (value === "miete" || value === "kauf" || value === "beides") return value;
    return wegOf(entry);
  }

  function gruppeOf(entry) {
    var raw = String(entry.gruppe || "").trim();
    var id = GRUPPEN[raw] || GRUPPEN[raw.toLowerCase()] || "";
    if (id === "schilder" || id === "absperrung") return "verkehr";
    return id;
  }

  function ziel(entry, root) {
    var product = String(entry.slug || "").trim();
    var miete = artOf(entry) === "miete";
    if (/^[a-z0-9-]+$/.test(product)) {
      return root + "produkt/" + product + "/" + (miete ? "?modus=miete" : "");
    }
    var gruppe = gruppeOf(entry);
    var query = gruppe ? "?gruppe=" + encodeURIComponent(gruppe) : "";
    if (miete) query += (query ? "&" : "?") + "modus=miete";
    return root + "kaufen/" + query;
  }

  function etikett(entry) {
    if (!TYPES[entry.typ]) return "";
    return LABELS[entry.typ] || "";
  }

  function angebotPreis(entry) {
    if (String(entry.typ || "") !== "Angebot") return "";
    var preis = String(entry.angebotspreis || entry.preis || "").trim();
    var alt = String(entry.streichpreis || "").trim();
    if (!preis && !alt) return "";
    var html = '<p class="preis-zeile">';
    if (alt) html += "<s>" + esc(alt) + "</s> ";
    if (preis) html += "<strong>" + esc(preis) + "</strong>";
    return html + "</p>";
  }

  function modiVon(entry, katalog) {
    var ausKatalog = katalog && katalog[entry.slug];
    if (ausKatalog && ausKatalog.length) {
      var reihe = [];
      if (ausKatalog.indexOf("miete") >= 0) reihe.push("miete");
      if (ausKatalog.indexOf("kauf") >= 0) reihe.push("kauf");
      if (reihe.length) return reihe;
    }
    var art = artOf(entry);
    if (art === "beides") return ["miete", "kauf"];
    return [art === "miete" ? "miete" : "kauf"];
  }

  function aktionen(entry, root, katalog) {
    var product = String(entry.slug || "").trim();
    if (!/^[a-z0-9-]+$/.test(product)) return "";
    var knoepfe = modiVon(entry, katalog).map(function (modus) {
      var miete = modus === "miete";
      var label = miete ? "Mieten" : "Kaufen";
      var klasse = miete ? "btn tile-modus tile-modus--miete" : "btn tile-modus tile-modus--kauf";
      return '<a class="' + klasse + '" href="' + esc(root + "produkt/" + product + "/?modus=" + modus) + '" data-modus="' + modus + '">' + label + "</a>";
    }).join("");
    return '<div class="tile-aktionen">' + knoepfe + "</div>";
  }

  function card(entry, root, home, katalog) {
    var img = localPath(entry.bild);
    var small = localPath(entry.bildKlein);
    var title = String(entry.titel);
    var width = parseInt(entry.breite, 10) || 1200;
    var height = parseInt(entry.hoehe, 10) || 675;
    var srcset = img
      ? (small ? esc(root + small) + " 640w, " + esc(root + img) + " " + width + "w" : esc(root + img) + " " + width + "w")
      : "";
    var bild = img
      ? '<img loading="lazy" src="' + esc(root + img) + '" srcset="' + srcset + '" sizes="' + (home ? "80vw" : "(min-width: 1100px) 22vw, (min-width: 720px) 45vw, 100vw") + '" width="' + width + '" height="' + height + '" alt="' + esc(entry.alt || title) + '" decoding="async">'
      : "";
    var art = artOf(entry);
    var badges = [];
    if (etikett(entry)) badges.push(etikett(entry));
    if (art === "miete") badges.push("Miete");
    else if (art === "kauf") badges.push("Kauf");
    else if (art === "beides") badges.push("Miete und Kauf");
    var extra = String(entry.badge || "").trim();
    if (extra) badges.push(extra);
    var badge = badges.slice(0, 2).map(function (text) {
      var klasse = text === "Miete" || text === "Miete und Kauf" ? " badge--miete" : (text === "Kauf" ? " badge--kauf" : "");
      return '<span class="badge' + klasse + '">' + esc(text) + "</span> ";
    }).join("");
    var badgeHtml = badge ? '<span class="tile-badges">' + badge + "</span>" : "";
    if (home) {
      return (
        '<article class="tile" data-art="' + esc(art) + '"><a href="' + esc(ziel(entry, root)) + '">' +
        '<span class="frame">' + bild + badgeHtml + "</span>" +
        "<h3>" + esc(title) + "</h3><p>" + esc(entry.text || "") + "</p>" + angebotPreis(entry) + "</a>" + aktionen(entry, root, katalog) + "</article>"
      );
    }
    var picture = bild ? '<span class="frame">' + bild + "</span>" : "";
    return (
      '<article class="tile" data-art="' + esc(art) + '"><a href="' + esc(ziel(entry, root)) + '">' + picture +
      "<h3>" + esc(title) + "</h3></a>" +
      (badge ? '<p class="tile-badges">' + badge + "</p>" : "") +
      "<p>" + esc(entry.text || "") + "</p>" + angebotPreis(entry) + "</article>"
    );
  }

  function paint(node, entries, katalog) {
    var root = node.getAttribute("data-root") || "";
    var limit = parseInt(node.getAttribute("data-limit") || "", 10);
    var home = node.getAttribute("data-home") === "ja";
    var block = home ? document.getElementById("neuheiten") : null;
    var live = liveEntries(entries);
    var shown = limit > 0 ? live.slice(0, limit) : live;
    if (!shown.length) {
      if (home && block) block.hidden = true;
      else node.innerHTML = '<p class="offer-empty">Zurzeit keine Einträge.</p>';
      return;
    }
    if (block) block.hidden = false;
    node.innerHTML = shown.map(function (entry) {
      return card(entry, root, home, katalog);
    }).join("");
  }

  var root = nodes[0].getAttribute("data-root") || "";
  Promise.all([
    fetch(root + "data/aktuelles.json").then(function (response) {
      if (!response.ok) throw new Error("status");
      return response.json();
    }),
    fetch(root + "data/catalog.json").then(function (response) {
      return response.ok ? response.json() : { produkte: [] };
    }).catch(function () { return { produkte: [] }; })
  ])
    .then(function (paar) {
      var entries = paar[0];
      if (!Array.isArray(entries)) throw new Error("shape");
      var katalog = {};
      ((paar[1] && paar[1].produkte) || []).forEach(function (produkt) {
        if (produkt && produkt.slug) katalog[produkt.slug] = produkt.modi || [];
      });
      nodes.forEach(function (node) { paint(node, entries, katalog); });
      document.querySelectorAll("[data-aktuell-filter]").forEach(function (leiste) {
        var liste = document.querySelector(leiste.getAttribute("data-aktuell-filter"));
        if (!liste) return;
        leiste.addEventListener("click", function (event) {
          var knopf = event.target.closest("button");
          if (!knopf || !leiste.contains(knopf)) return;
          var wert = knopf.getAttribute("data-art") || "";
          leiste.querySelectorAll("button").forEach(function (el) {
            el.setAttribute("aria-pressed", el === knopf ? "true" : "false");
          });
          liste.querySelectorAll("article[data-art]").forEach(function (karte) {
            karte.hidden = !!(wert && karte.getAttribute("data-art") !== wert && !(wert === "beides" && karte.getAttribute("data-art") === "beides"));
            if (wert && karte.getAttribute("data-art") !== wert) karte.hidden = true;
          });
        });
      });
    })
    .catch(function () {
      nodes.forEach(function (node) {
        if (node.getAttribute("data-home") === "ja") {
          var block = document.getElementById("neuheiten");
          if (block) block.hidden = true;
          return;
        }
        node.innerHTML = '<p class="offer-empty">Die Einträge konnten nicht geladen werden.</p>';
      });
    });
})();
