(function () {
  function site() { return window.SITE || {}; }
  function texte(key) { return (site().texte || {})[key] || ""; }
  if (/\/produkt\//.test(location.pathname)) document.body.classList.add("ist-produkt");

  function waHref() {
    var basis = site().whatsappUrl || "";
    if (!basis) return "";
    var name = "";
    if (/\/produkt\//.test(location.pathname)) {
      var titel = document.querySelector("h1");
      name = titel ? titel.textContent.replace(/\s+/g, " ").trim() : "";
    }
    var text = name ? "Guten Tag, ich habe eine Frage zu: " + name : texte("waText");
    if (!text) return basis;
    var trenner = basis.indexOf("?") >= 0 ? "&" : "?";
    return basis + trenner + "text=" + encodeURIComponent(text);
  }
  document.querySelectorAll(".kopf-wa, .tab-wa").forEach(function (link) {
    var href = waHref();
    if (href) link.setAttribute("href", href);
  });

  var radSelektor = ".start-neu .tiles, .katalog-schiene, .produkt-panel-galerie";
  var radHuelle = ".start-neu .kauf-board, .katalog-karussell";

  function radZiel(knoten) {
    var ziel = knoten && knoten.closest ? knoten.closest(radSelektor) : null;
    if (!ziel || ziel.scrollWidth <= ziel.clientWidth + 1) return null;
    var stil = window.getComputedStyle(ziel);
    if (stil.overflowX !== "auto" && stil.overflowX !== "scroll") return null;
    return ziel;
  }

  function radVon(knoten) {
    var start = knoten && knoten.nodeType === 1 ? knoten : (knoten && knoten.parentElement);
    if (!start || !start.closest) return null;
    var direkt = radZiel(start);
    if (direkt) return direkt;
    var huelle = start.closest(radHuelle);
    if (!huelle) return null;
    return radZiel(huelle.querySelector(radSelektor));
  }

  function radLos(ziel) {
    ziel.style.scrollSnapType = "";
    ziel.style.scrollBehavior = "";
  }

  var radTimer = 0;
  function seiteOhneRuck() {
    document.documentElement.style.scrollBehavior = "auto";
    window.clearTimeout(radTimer);
    radTimer = window.setTimeout(function () {
      document.documentElement.style.scrollBehavior = "";
    }, 160);
  }

  document.addEventListener("pointerdown", function (event) {
    if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
    var ziel = radZiel(event.target);
    if (ziel) radLos(ziel);
  }, { passive: true });

  document.addEventListener("wheel", function (event) {
    var ziel = radVon(event.target);
    if (!ziel) return;
    var dy = event.deltaY;
    var dx = event.deltaX;
    if (event.deltaMode === 1) { dy *= 16; dx *= 16; }
    else if (event.deltaMode === 2) { dy *= ziel.clientHeight; dx *= ziel.clientWidth; }
    var seitlich = Math.abs(dy) <= Math.abs(dx);
    var max = ziel.scrollWidth - ziel.clientWidth;
    var galerie = ziel.classList.contains("produkt-panel-galerie");
    if (galerie && seitlich) return;
    if (galerie && ((dy < 0 && ziel.scrollLeft <= 0) || (dy > 0 && ziel.scrollLeft >= max - 1))) {
      seiteOhneRuck();
      return;
    }
    if (event.cancelable) event.preventDefault();
    seiteOhneRuck();
    ziel.style.scrollSnapType = "none";
    ziel.style.scrollBehavior = "auto";
    var naechst = ziel.scrollLeft + (seitlich ? dx : dy);
    if (naechst < 0) naechst = 0;
    if (naechst > max) naechst = max;
    ziel.scrollLeft = naechst;
  }, { passive: false, capture: true });

  function eineLeiste() {
    var tabJetzt = document.querySelector(".tabbar");
    if (!tabJetzt) return;
    var fest = document.querySelector(".beispiel-leiste");
    if (document.body.classList.contains("ist-produkt")) {
      var form = document.getElementById("kauf-auswahl-form");
      if (fest && form && fest.parentElement !== form) form.appendChild(fest);
      return;
    }
    if (fest && fest.parentElement !== tabJetzt) tabJetzt.appendChild(fest);
    var kurz = document.querySelector(".beispiel-korb [data-sum='kurz']");
    var korb = kurz ? kurz.closest(".beispiel-korb") : null;
    var leer = !korb || korb.hidden || korb.classList.contains("is-leer");
    if (!kurz) return;
    if (leer) {
      if (kurz.parentElement === tabJetzt && korb) {
        var senden = korb.querySelector(".beispiel-senden");
        if (senden) korb.insertBefore(kurz, senden);
        else korb.appendChild(kurz);
      }
      return;
    }
    if (kurz.parentElement !== tabJetzt) tabJetzt.insertBefore(kurz, tabJetzt.firstChild);
  }
  eineLeiste();
  if (window.MutationObserver) {
    var beobachter = new MutationObserver(eineLeiste);
    beobachter.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["class", "hidden"], childList: true });
  }

  var tab = document.querySelector(".tabbar");

  function pinTab() {
    if (!tab || getComputedStyle(tab).display === "none") {
      document.documentElement.style.removeProperty("--tabbar");
      return;
    }
    document.documentElement.style.setProperty("--tabbar", tab.offsetHeight + "px");
  }

  pinTab();
  window.addEventListener("resize", pinTab);
  if (tab && window.ResizeObserver) new ResizeObserver(pinTab).observe(tab);

  var bar = document.querySelector(".top");

  function pinTop() {
    if (!bar) return;
    document.documentElement.style.setProperty("--top", bar.offsetHeight + "px");
  }

  pinTop();
  window.addEventListener("scroll", pinTop, { passive: true });
  window.addEventListener("resize", pinTop);
  if (bar && window.ResizeObserver) new ResizeObserver(pinTop).observe(bar);

  function navZiel(href) {
    var probe = document.createElement("a");
    probe.href = href || "";
    var path = probe.pathname || "";
    if (path.slice(-11) === "/index.html") path = path.slice(0, -10);
    if (path.charAt(path.length - 1) !== "/") path += "/";
    if (/\/mieten\//.test(path)) return "miete";
    if (/\/kaufen\//.test(path)) return "kauf";
    return "";
  }

  function seitenModus() {
    var path = location.pathname || "";
    if (/\/mieten\//.test(path)) return "miete";
    if (/\/kaufen\//.test(path)) return "kauf";
    var produkt = path.indexOf("/produkt/") !== -1;
    if (!produkt) return "";
    return new URLSearchParams(location.search).get("modus") === "miete" ? "miete" : "kauf";
  }

  function markiereHauptnav(modus) {
    if (modus !== "miete" && modus !== "kauf") return;
    Array.prototype.forEach.call(document.querySelectorAll("#nav a, .menu-nav a, .footer-links a"), function (link) {
      var rolle = navZiel(link.getAttribute("href") || "");
      if (!rolle) return;
      if (rolle === modus) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  window.SITE_NAV = { markiere: markiereHauptnav };
  markiereHauptnav(seitenModus());
  window.addEventListener("popstate", function () {
    markiereHauptnav(seitenModus());
  });
  if (bar && bar.classList.contains("top--overlay")) {
    function solidTop() {
      bar.classList.toggle("is-solid", window.scrollY > 24);
    }
    solidTop();
    window.addEventListener("scroll", solidTop, { passive: true });
  }

  var buttons = Array.prototype.slice.call(document.querySelectorAll(".nav-toggle"));
  var button = document.querySelector(".header-bar .nav-toggle") || buttons[0];
  var menu = document.getElementById("menue");
  if (!button || !menu) return;

  var panel = menu.querySelector(".menu-panel");
  var open = false;
  var returnFocus = null;

  function focusables() {
    return Array.prototype.filter.call(panel.querySelectorAll("a[href], button:not([disabled])"), function (el) {
      return el.tabIndex >= 0;
    });
  }

  function background() {
    return [
      document.querySelector(".skip"),
      document.querySelector(".site-header"),
      document.querySelector("main"),
      document.querySelector(".site-footer"),
      document.querySelector(".tabbar")
    ];
  }

  function setInert(on) {
    background().forEach(function (node) {
      if (!node) return;
      if (on) node.setAttribute("inert", "");
      else node.removeAttribute("inert");
    });
  }

  function lock(on) {
    if (on) {
      var gap = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
      document.documentElement.style.setProperty("--menu-gap", gap + "px");
      document.documentElement.classList.add("menu-open");
      document.body.classList.add("menu-open");
      return;
    }
    document.documentElement.classList.remove("menu-open");
    document.body.classList.remove("menu-open");
    document.documentElement.style.removeProperty("--menu-gap");
  }

  function mark(on) {
    buttons.forEach(function (el) {
      el.setAttribute("aria-expanded", on ? "true" : "false");
      el.setAttribute("aria-label", on ? texte("menuSchliessen") : texte("menuOeffnen"));
    });
  }

  function close() {
    if (!open) return;
    open = false;
    menu.classList.remove("is-open");
    menu.setAttribute("aria-hidden", "true");
    mark(false);
    lock(false);
    setInert(false);
    if (returnFocus && returnFocus.focus) returnFocus.focus();
  }

  function show() {
    returnFocus = document.activeElement;
    open = true;
    menu.classList.add("is-open");
    menu.setAttribute("aria-hidden", "false");
    mark(true);
    lock(true);
    setInert(true);
    var closeButton = menu.querySelector(".menu-close");
    if (closeButton) closeButton.focus();
  }

  buttons.forEach(function (el) {
    el.addEventListener("click", function () {
      if (open) close();
      else show();
    });
  });

  menu.addEventListener("click", function (event) {
    if (event.target.closest("[data-menu-close]")) close();
    else if (event.target.closest("a")) close();
  });

  document.addEventListener("keydown", function (event) {
    if (!open) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== "Tab" || !panel) return;
    var items = focusables();
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  window.addEventListener("resize", function () {
    if (open && button && getComputedStyle(button).display === "none") close();
  });
})();

(function produktGalerie() {
  document.querySelectorAll("figure.produkt-galerie").forEach(function (figur) {
    var band = figur.querySelector("[data-galerie]");
    if (!band) return;
    var bilder = band.querySelectorAll("img");
    if (bilder.length < 2) return;
    var zurueck = figur.querySelector("[data-galerie-zurueck]");
    var vor = figur.querySelector("[data-galerie-vor]");
    var stand = figur.querySelector("[data-galerie-stand]");
    var reduziert = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function schritt() {
      return band.clientWidth || 1;
    }
    function index() {
      return Math.max(0, Math.min(bilder.length - 1, Math.round(band.scrollLeft / schritt())));
    }
    function malen() {
      var bei = index();
      if (stand) stand.textContent = (bei + 1) + " / " + bilder.length;
      if (zurueck) zurueck.disabled = bei <= 0;
      if (vor) vor.disabled = bei >= bilder.length - 1;
      figur.querySelectorAll("[data-galerie-punkt]").forEach(function (punkt, i) {
        punkt.classList.toggle("ist-an", i === bei);
      });
    }
    function geh(richtung) {
      var ziel = Math.max(0, Math.min(bilder.length - 1, index() + richtung));
      band.scrollTo({ left: ziel * schritt(), behavior: reduziert ? "auto" : "smooth" });
    }
    if (zurueck) zurueck.addEventListener("click", function () { geh(-1); });
    if (vor) vor.addEventListener("click", function () { geh(1); });
    figur.querySelectorAll("[data-galerie-punkt]").forEach(function (punkt) {
      punkt.addEventListener("click", function () {
        band.scrollTo({ left: (Number(punkt.getAttribute("data-galerie-punkt")) || 0) * schritt(), behavior: reduziert ? "auto" : "smooth" });
      });
    });
    band.addEventListener("scroll", malen, { passive: true });
    malen();
  });
})();

(function adminModusTor() {
  var suche = location.search || "";
  var flag = "";
  try { flag = sessionStorage.getItem("schaltzentrale") || ""; } catch (error) { flag = ""; }
  var an = /(?:^|[?&])admin=1(?:&|$)/.test(suche) || flag === "1";
  if (!an) return;
  try { sessionStorage.setItem("schaltzentrale", "1"); } catch (error) { /* Der Modus bleibt für diesen Aufruf aus. */ }
  if (/(?:^|[?&])admin=1(?:&|$)/.test(suche)) {
    try {
      var url = new URL(location.href);
      url.searchParams.delete("admin");
      history.replaceState(null, "", url.pathname + url.search + url.hash);
    } catch (error) { /* Die Adresse bleibt mit admin=1. */ }
  }
  var tag = document.querySelector("script[src*='assets/shell.']");
  if (!tag) return;
  var basis = tag.src.replace(/assets\/shell\.[^/?#]+\.js(?:[?#].*)?$/, "");
  fetch(basis + "api/admin/me", {
    credentials: "same-origin",
    cache: "no-store",
    redirect: "manual",
    headers: { accept: "application/json" },
  }).then(function (res) {
    if (res.type === "opaqueredirect" || res.status !== 200) return null;
    return res.json();
  }).then(function (daten) {
    if (!daten || daten.authenticated !== true || !daten.user || !daten.user.name) {
      try { sessionStorage.removeItem("schaltzentrale"); } catch (error) { /* nichts sichtbar */ }
      return;
    }
    var stil = document.createElement("link");
    stil.rel = "stylesheet";
    stil.href = basis + "admin/overlay.css";
    document.head.appendChild(stil);
    var skript = document.createElement("script");
    skript.type = "module";
    skript.src = basis + "admin/overlay.js";
    document.body.appendChild(skript);
  }).catch(function () {
    try { sessionStorage.removeItem("schaltzentrale"); } catch (error) { /* GitHub Pages ohne API */ }
  });
})();
