(function () {
  var WELT = "amk-modus";

  function pfad() {
    var path = location.pathname || "";
    if (path.slice(-11) === "/index.html") path = path.slice(0, -10);
    if (path.charAt(path.length - 1) !== "/") path += "/";
    return path;
  }

  function merkmal() {
    try {
      var wert = sessionStorage.getItem(WELT);
      if (wert === "miete" || wert === "kauf") return wert;
    } catch (error) { /* Speicher kann gesperrt sein */ }
    return "";
  }

  function merken(welt) {
    if (welt !== "miete" && welt !== "kauf") return;
    try { sessionStorage.setItem(WELT, welt); } catch (error) { /* Speicher kann gesperrt sein */ }
    document.documentElement.setAttribute("data-welt", welt);
    document.querySelectorAll(".welt-schalter").forEach(function (schalter) {
      schalter.setAttribute("data-welt", welt);
    });
  }

  function weltJetzt() {
    var path = pfad();
    if (/\/kaufen\/$/.test(path) && (window.AMK_MODUS === "miete" || window.AMK_MODUS === "kauf")) {
      return window.AMK_MODUS;
    }
    if (/\/mieten\/$/.test(path)) return "miete";
    if (/\/kaufen\/$/.test(path)) return "kauf";
    return merkmal();
  }

  var welt = weltJetzt();
  if (welt) merken(welt);

  document.querySelectorAll(".welt-schalter").forEach(function (gruppe) {
    var links = Array.prototype.slice.call(gruppe.querySelectorAll("a[data-modus]"));
    links.forEach(function (link) {
      var modus = link.getAttribute("data-modus");
      if (welt && modus === welt && !link.getAttribute("aria-current")) link.setAttribute("aria-current", "true");
    });
    gruppe.addEventListener("keydown", function (event) {
      var taste = event.key;
      if (taste !== "ArrowRight" && taste !== "ArrowLeft" && taste !== "ArrowDown" && taste !== "ArrowUp") return;
      var index = links.indexOf(document.activeElement);
      if (index < 0) return;
      event.preventDefault();
      var schritt = (taste === "ArrowRight" || taste === "ArrowDown") ? 1 : -1;
      links[(index + schritt + links.length) % links.length].focus();
    });
  });

  function eckdaten() {
    document.querySelectorAll(".kauf-board .tile, .kachel--produkt").forEach(function (karte) {
      if (karte.querySelector(".eck-leiste") || karte.closest("[data-aktuelles]")) return;
      var frame = karte.querySelector(".frame");
      var zeile = karte.querySelector(":scope > p");
      if (!frame || !zeile) return;
      var klon = zeile.cloneNode(true);
      klon.querySelectorAll(".badge").forEach(function (badge) { badge.remove(); });
      var text = klon.textContent.replace(/\s+/g, " ").trim();
      if (!text) return;
      var leiste = document.createElement("span");
      leiste.className = "eck-leiste";
      var mass = document.createElement("span");
      mass.textContent = text;
      var preis = document.createElement("span");
      preis.className = "eck-preis";
      preis.textContent = "Preis auf Anfrage";
      leiste.appendChild(mass);
      leiste.appendChild(preis);
      frame.appendChild(leiste);
    });
  }

  function bilder() {
    document.querySelectorAll(".frame img, .kauf-karte img").forEach(function (img) {
      function fertig() { img.classList.add("ist-geladen"); }
      if (img.complete && img.naturalWidth) fertig();
      else img.addEventListener("load", fertig, { once: true });
    });
  }

  var sichtbarBeobachter = null;
  function einblenden() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var sicht = window.innerHeight || 0;
    var ziele = Array.prototype.slice.call(document.querySelectorAll(".kauf-board .tile, .kachel--produkt, .start-block"));
    var spaeter = [];
    ziele.forEach(function (knoten) {
      if (knoten.classList.contains("einblend") || knoten.classList.contains("ist-sichtbar")) return;
      if (knoten.getBoundingClientRect().top < sicht) return;
      knoten.classList.add("einblend");
      spaeter.push(knoten);
    });
    if (!spaeter.length) return;
    if (!("IntersectionObserver" in window)) {
      spaeter.forEach(function (knoten) { knoten.classList.add("ist-sichtbar"); });
      return;
    }
    if (!sichtbarBeobachter) {
      sichtbarBeobachter = new IntersectionObserver(function (eintraege) {
        eintraege.forEach(function (eintrag) {
          if (!eintrag.isIntersecting) return;
          eintrag.target.classList.add("ist-sichtbar");
          sichtbarBeobachter.unobserve(eintrag.target);
        });
      }, { threshold: 0.15 });
    }
    spaeter.forEach(function (knoten) { sichtbarBeobachter.observe(knoten); });
  }

  function reihen() {
    document.querySelectorAll(".kauf-ebene, .kauf-board .tiles").forEach(function (reihe) {
      if (reihe.querySelector(":scope > .alle-anzeigen")) return;
      var kinder = reihe.querySelectorAll(":scope > .kauf-karte, :scope > .tile");
      if (kinder.length < 2) return;
      var knopf = document.createElement("button");
      knopf.type = "button";
      knopf.className = "alle-anzeigen";
      knopf.textContent = "Alle anzeigen";
      knopf.addEventListener("click", function () {
        reihe.classList.add("ist-alle");
        knopf.hidden = true;
      });
      reihe.appendChild(knopf);
    });
  }

  function start() {
    eckdaten();
    bilder();
    reihen();
    einblenden();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
  window.addEventListener("load", start);
  if ("MutationObserver" in window && document.body) {
    var lauf = false;
    var dom = new MutationObserver(function () {
      if (lauf) return;
      lauf = true;
      window.requestAnimationFrame(function () {
        lauf = false;
        eckdaten();
        bilder();
        reihen();
        einblenden();
      });
    });
    dom.observe(document.body, { childList: true, subtree: true });
  }
  window.AMK_DESIGN = { merken: merken, welt: weltJetzt };
})();
