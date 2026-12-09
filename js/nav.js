(function () {
  var navQuelle = "";
  var skripte = document.getElementsByTagName("script");
  for (var i = skripte.length - 1; i >= 0; i -= 1) {
    var quelle = skripte[i].getAttribute("src") || "";
    if (quelle.indexOf("js/nav.js") !== -1) {
      navQuelle = quelle;
      break;
    }
  }
  var navSchnitt = navQuelle.indexOf("js/nav.js");
  if (navSchnitt >= 0 && !document.querySelector("script[src*='js/suche.js']")) {
    var sucheSkript = document.createElement("script");
    sucheSkript.type = "module";
    sucheSkript.src = navQuelle.slice(0, navSchnitt) + "js/suche.js";
    document.head.appendChild(sucheSkript);
  }
  if (navSchnitt >= 0 && !document.getElementById("sofort-stil")) {
    var sofortStil = document.createElement("link");
    sofortStil.id = "sofort-stil";
    sofortStil.rel = "stylesheet";
    sofortStil.href = navQuelle.slice(0, navSchnitt) + "css/sofort.css";
    document.head.appendChild(sofortStil);
  }
  if (navSchnitt >= 0 && !document.querySelector("link[href*='css/design.css']")) {
    var designStil = document.createElement("link");
    designStil.rel = "stylesheet";
    designStil.href = navQuelle.slice(0, navSchnitt) + "css/design.css";
    document.head.appendChild(designStil);
  }
  if (navSchnitt >= 0 && !document.querySelector("script[src*='js/design.js']")) {
    var designSkript = document.createElement("script");
    designSkript.src = navQuelle.slice(0, navSchnitt) + "js/design.js";
    document.body.appendChild(designSkript);
  }
  if (navSchnitt >= 0 && !document.querySelector("script[src*='js/panel.js']")) {
    var panelSkript = document.createElement("script");
    panelSkript.type = "module";
    panelSkript.src = navQuelle.slice(0, navSchnitt) + "js/panel.js";
    document.head.appendChild(panelSkript);
  }
  if (navSchnitt >= 0 && !document.querySelector("script[src*='js/katalog-liste.js']")) {
    var listeSkript = document.createElement("script");
    listeSkript.src = navQuelle.slice(0, navSchnitt) + "js/katalog-liste.js";
    document.body.appendChild(listeSkript);
  }
  if (navSchnitt >= 0) {
    var systemStil = document.getElementById("system-stil");
    if (!systemStil) {
      systemStil = document.createElement("link");
      systemStil.id = "system-stil";
      systemStil.rel = "stylesheet";
      systemStil.href = navQuelle.slice(0, navSchnitt) + "css/system.css";
    }
    document.head.appendChild(systemStil);
  }
  if (navSchnitt >= 0 && !document.querySelector("script[data-masse]")) {
    var masse = document.createElement("script");
    masse.src = navQuelle.slice(0, navSchnitt) + "js/masse.js";
    masse.setAttribute("data-masse", "");
    document.body.appendChild(masse);
  }
  if (/\/produkt\//.test(location.pathname)) document.body.classList.add("ist-produkt");

  var kopfLeiste = document.querySelector(".header-bar");
  if (kopfLeiste && !kopfLeiste.querySelector(".kopf-telefon")) {
    var telefon = document.createElement("a");
    telefon.className = "kopf-telefon";
    telefon.href = "tel:+499082921777";
    telefon.setAttribute("aria-label", "Anrufen 09082 921777");
    telefon.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" width="22" height="22"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" d="M8 3.8h3.1l1.1 3.7-1.9 1.1a10.2 10.2 0 0 0 4.9 4.9l1.1-1.9 3.7 1.1V16a2 2 0 0 1-2.1 2A14.2 14.2 0 0 1 6 6.1 2 2 0 0 1 8 3.8z"/></svg><span class="kopf-nr">09082 921777</span>';
    var schalter = kopfLeiste.querySelector(".nav-toggle");
    if (schalter) kopfLeiste.insertBefore(telefon, schalter);
    else kopfLeiste.appendChild(telefon);
  }
  function whatsappHref() {
    var name = "";
    if (/\/produkt\//.test(location.pathname)) {
      var titel = document.querySelector("h1");
      name = titel ? titel.textContent.replace(/\s+/g, " ").trim() : "";
    }
    var text = name
      ? "Guten Tag, ich habe eine Frage zu: " + name
      : "Guten Tag, ich habe eine Frage an AMK Engelhardt.";
    return "https://wa.me/4915114803644?text=" + encodeURIComponent(text);
  }
  function whatsappLink(klasse) {
    var link = document.createElement("a");
    link.className = klasse;
    link.href = whatsappHref();
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" width="22" height="22"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M5 18.5 6.2 15A7.2 7.2 0 1 1 8.5 18L5 18.5z"/></svg><span>WhatsApp</span>';
    return link;
  }
  if (kopfLeiste && !kopfLeiste.querySelector(".kopf-wa")) {
    var wa = whatsappLink("kopf-wa");
    var nachTelefon = kopfLeiste.querySelector(".kopf-telefon");
    if (nachTelefon && nachTelefon.nextSibling) kopfLeiste.insertBefore(wa, nachTelefon.nextSibling);
    else if (nachTelefon) kopfLeiste.appendChild(wa);
    else kopfLeiste.appendChild(wa);
  }
  var tabLeiste = document.querySelector(".tabbar");
  if (tabLeiste && !tabLeiste.querySelector(".tab-wa")) {
    tabLeiste.insertBefore(whatsappLink("tab-wa"), tabLeiste.firstChild);
  }
  document.querySelectorAll(".menu-actions a").forEach(function (knopf) {
    var href = knopf.getAttribute("href") || "";
    if (href.indexOf("tel:") === 0) {
      knopf.className = "btn btn-line";
      knopf.textContent = "Anrufen";
      return;
    }
    if (href.indexOf("anfrage") !== -1) {
      knopf.className = "btn";
      knopf.textContent = "Anfrage starten";
    }
  });
  document.querySelectorAll("form.order button.btn").forEach(function (knopf) {
    var text = knopf.textContent.replace(/\s+/g, " ").trim();
    if (text === "In den Anfragekorb" || text === "Anfrage stellen") knopf.textContent = "Angebot anfordern";
  });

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
    if (/\/mieten\/$/.test(path)) return "miete";
    if (/\/kaufen\/$/.test(path)) return "kauf";
    return "";
  }

  function seitenModus() {
    var path = location.pathname || "";
    var katalog = /\/kaufen\/$/.test(path) || /\/kaufen\/index\.html$/.test(path);
    var produkt = path.indexOf("/produkt/") !== -1;
    if (!katalog && !produkt) return "";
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

  window.AMK_HAUPTNAV = { markiere: markiereHauptnav };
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
      el.setAttribute("aria-label", on ? "Menü schließen" : "Menü öffnen");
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
