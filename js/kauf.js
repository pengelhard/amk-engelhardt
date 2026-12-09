(function () {
  /* Navigation und Liste: Oberkacheln, Schriftzug-Leiste, Hover-Panel, Adresse. */
  var board = document.querySelector(".kauf-board");
  var liste = document.getElementById("kauf-liste");
  var empty = document.getElementById("kauf-empty");
  if (!board || !liste) return;

  var GRUPPEN = {};
  (window.AMK_GRUPPEN ? window.AMK_GRUPPEN.list : [
    { id: "zaun", shops: ["bauzaune", "zubehoer", "tore", "sichtschutz", "gitter"] },
    { id: "verkehr", shops: ["schilder", "verkehr"] },
    { id: "anhaenger", shops: ["anhaenger"] }
  ]).forEach(function (gruppe) { GRUPPEN[gruppe.id] = gruppe.shops.slice(); });
  var KAT_GRUPPE = {};
  Object.keys(GRUPPEN).forEach(function (gruppe) {
    GRUPPEN[gruppe].forEach(function (kat) { KAT_GRUPPE[kat] = gruppe; });
  });
  function canonGruppe(id) {
    if (window.AMK_GRUPPEN && typeof window.AMK_GRUPPEN.canon === "function") return window.AMK_GRUPPEN.canon(id);
    if (id === "schilder" || id === "absperrung") return "verkehr";
    return id || "";
  }
  var MERK = "amk-kauf-unter";
  function merkeUnter(id, value) {
    if (!id || !value) return;
    var all = {};
    try { all = JSON.parse(sessionStorage.getItem(MERK) || "{}"); } catch (error) { all = {}; }
    all[id] = value;
    try { sessionStorage.setItem(MERK, JSON.stringify(all)); } catch (error) { /* Speicher kann gesperrt sein */ }
  }
  function unterVon(link) {
    return { kat: link.getAttribute("data-kat") || "", teil: link.getAttribute("data-teil") || "" };
  }
  function ersteUnter(id) {
    var links = document.querySelectorAll('.kauf-ebene[data-fuer="' + id + '"] a');
    var i;
    for (i = 0; i < links.length; i++) if (!links[i].hidden) return unterVon(links[i]);
    return { kat: "", teil: "" };
  }
  function gemerkteUnter(id) {
    var saved = "";
    try { saved = (JSON.parse(sessionStorage.getItem(MERK) || "{}"))[id] || ""; } catch (error) { saved = ""; }
    if (saved) {
      var links = document.querySelectorAll('.kauf-ebene[data-fuer="' + id + '"] a');
      var i;
      for (i = 0; i < links.length; i++) {
        if (links[i].hidden) continue;
        if (links[i].getAttribute("data-kat") === saved || links[i].getAttribute("data-teil") === saved) return unterVon(links[i]);
      }
    }
    return ersteUnter(id);
  }
  var EBENE = { schwellen: 1, schleuse: 1, buehne: 1 };
  var ZAUN_STAPEL = { gitter: 1, schwellen: 1, schleuse: 1, buehne: 1 };
  var HASH = {
    bauzaun: { gruppe: "zaun", kat: "bauzaune" },
    verkehrssicherung: { gruppe: "verkehr", kat: "" },
    anhaenger: { gruppe: "anhaenger", kat: "" }
  };

  var vorlage = document.getElementById("kauf-vorlage");
  var nodes = Array.prototype.slice.call((vorlage ? vorlage.content : document).querySelectorAll(vorlage ? "article.tile" : "section.copy article.tile"));
  var items = nodes.map(function (el, index) {
    var order = el.querySelector("form[data-order]");
    return {
      el: el,
      index: index,
      slug: order ? order.getAttribute("data-slug") || "" : "",
      name: order ? order.getAttribute("data-name") || "" : "",
      code: "",
      shop: "",
      attr: {}
    };
  });
  var bySlug = {};
  items.forEach(function (item) { if (item.slug) bySlug[item.slug] = item; });
  nodes.forEach(function (el) {
    var form = el.querySelector("form.order");
    if (form) form.remove();
  });

  var state = { gruppe: "", kat: "", modus: "kauf" };
  var katalog = [];
  var SHOP_KAT = { bauzaune: 1, zubehoer: 1, tore: 1, sichtschutz: 1, gitter: 1 };
  var TEIL_ART = {
    schwellen: "Betonschwellen",
    schleuse: "Schleuse",
    buehne: "Bühne",
    schranken: "Schranken",
    baken: "Baken",
    schilderstand: "Schilder",
    hochlader: "Hochlader",
    plane: "Planenanhänger",
    koffer: "Kofferanhänger",
    transporter: "Fahrzeugtransporter",
    kuehl: "Kühlanhänger"
  };
  var ZEICHEN_TEIL = { gefahr: 1, vorschrift: 1, richt: 1, einrichtung: 1, zusatz: 1 };
  var schilder = document.getElementById("schilder-bereich");
  var wahl = document.getElementById("kauf-wahl");
  var spalte = document.getElementById("kauf-spalte");
  var verkehrSumme = document.getElementById("kauf-verkehr-summe");

  function readUrl() {
    var params = new URLSearchParams(location.search);
    var gruppe = canonGruppe(params.get("gruppe") || "");
    if (!GRUPPEN[gruppe]) gruppe = "";
    var kat = params.get("kat") || "";
    var teil = params.get("teil") || "";
    if (kat === "verkehr") kat = "";
    if (kat === "leit") {
      kat = EBENE[teil] ? teil : "schwellen";
      teil = "";
      if (!gruppe) gruppe = "zaun";
    }
    if (gruppe === "verkehr" && EBENE[teil]) {
      gruppe = "zaun";
      kat = teil;
      teil = "";
    }
    if (EBENE[kat]) {
      if (!gruppe) gruppe = "zaun";
      if (gruppe !== "zaun") kat = "";
    } else if (!KAT_GRUPPE[kat]) kat = "";
    if (!gruppe && location.hash && HASH[location.hash.slice(1)]) {
      var mapped = HASH[location.hash.slice(1)];
      gruppe = mapped.gruppe;
      if (!kat) kat = mapped.kat;
    }
    if (kat && !gruppe) gruppe = EBENE[kat] ? "zaun" : (KAT_GRUPPE[kat] || "");
    if (gruppe && kat && !EBENE[kat] && GRUPPEN[gruppe].indexOf(kat) === -1) kat = "";
    if (!gruppe) gruppe = "zaun";
    var ausAdresse = params.get("modus");
    var modus = ausAdresse === "miete" ? "miete" : "kauf";
    var signs = window.AMK_SCHILDER_TEILE || [];
    var zeichen = "";
    if (gruppe === "verkehr" && signs.indexOf(teil) !== -1) {
      zeichen = teil;
      if (window.AMK_SCHILDER_UI && window.AMK_SCHILDER_UI.open) window.AMK_SCHILDER_UI.open(teil);
      teil = "";
    }
    state = {
      gruppe: gruppe,
      kat: kat,
      teil: teil,
      zeichen: zeichen,
      modus: modus
    };
    window.AMK_MODUS = state.modus === "miete" ? "miete" : "kauf";
    if (state.gruppe === "verkehr" && !state.zeichen && !state.teil) state.teil = "schranken";
    if (state.gruppe === "anhaenger" && !state.teil) state.teil = "hochlader";
    if (state.gruppe === "zaun" && state.kat) merkeUnter("zaun", state.kat);
    if (state.gruppe === "verkehr" && (state.zeichen || state.teil)) merkeUnter("verkehr", state.zeichen || state.teil);
    if (state.gruppe === "anhaenger" && state.teil) merkeUnter("anhaenger", state.teil);
  }

  function teilList() {
    var map = window.AMK_AUSWAHL && window.AMK_AUSWAHL.teile;
    if (state.gruppe === "verkehr") return (map && map.absperrung) || [];
    if (state.gruppe === "zaun" && (state.kat === "gitter" || EBENE[state.kat])) return [];
    return (map && map[state.gruppe]) || [];
  }

  function writeUrl(mode) {
    var params = new URLSearchParams();
    if (state.gruppe) params.set("gruppe", state.gruppe);
    if (state.kat) params.set("kat", state.kat);
    if (state.gruppe === "verkehr" && state.zeichen) params.set("teil", state.zeichen);
    else if (state.teil && teilList().indexOf(state.teil) !== -1) params.set("teil", state.teil);
    if (state.modus === "miete") params.set("modus", "miete");
    var qs = params.toString();
    var url = location.pathname + (qs ? "?" + qs : "");
    if (mode === "push") history.pushState({ kauf: 1 }, "", url);
    else history.replaceState({ kauf: 1 }, "", url);
  }

  function inGruppe(item) {
    if (!state.gruppe) return false;
    if (item.shop === "gitter" || item.shop === "verkehr" || item.shop === "anhaenger") return false;
    if (item.slug === "verkehrsschilder") return false;
    var shops = GRUPPEN[state.gruppe] || [];
    if (shops.indexOf(item.shop) === -1) return false;
    return true;
  }

  function modusPasst(product) {
    if (state.modus !== "miete") return true;
    var modi = product && product.modi && product.modi.length ? product.modi : ["kauf"];
    return modi.indexOf("miete") !== -1;
  }

  function linkSichtbar(link) {
    if (state.modus !== "miete") return true;
    var kat = link.getAttribute("data-kat") || "";
    var teil = link.getAttribute("data-teil") || "";
    if (ZEICHEN_TEIL[teil]) return false;
    var artName = TEIL_ART[kat || teil] || "";
    if (artName === "Hochlader" || artName === "Planenanhänger" || artName === "Kofferanhänger" || artName === "Fahrzeugtransporter" || artName === "Kühlanhänger") return true;
    var art = TEIL_ART[kat || teil] || "";
    var i;
    for (i = 0; i < katalog.length; i++) {
      var product = katalog[i];
      if (!modusPasst(product)) continue;
      if (kat && SHOP_KAT[kat] && product.shop === kat) return true;
      if (art && ((product.attr || {}).art || "") === art) return true;
    }
    return false;
  }

  function maleNav() {
    document.querySelectorAll(".kauf-ebene a").forEach(function (link) {
      link.hidden = !linkSichtbar(link);
    });
    document.querySelectorAll("#kauf-gruppen a[data-gruppe], #kauf-schrift a[data-gruppe]").forEach(function (link) {
      var id = link.getAttribute("data-gruppe") || "";
      var nav = document.querySelector('.kauf-ebene[data-fuer="' + id + '"]');
      var any = false;
      if (nav) nav.querySelectorAll("a").forEach(function (sub) { if (!sub.hidden) any = true; });
      link.hidden = state.modus === "miete" && !any;
      var drop = link.closest(".kauf-drop");
      if (drop) drop.hidden = link.hidden;
    });
    ["gitter", "schwellen", "schleuse", "buehne"].forEach(function (id) {
      var section = document.getElementById("kauf-teil-" + id);
      var link = document.querySelector('#kauf-ebene a[data-kat="' + id + '"]');
      if (section) section.hidden = !!(link && link.hidden);
    });
  }

  function ersteSichtbare(nav) {
    if (!nav) return null;
    var links = nav.querySelectorAll("a");
    var i;
    for (i = 0; i < links.length; i++) if (!links[i].hidden) return links[i];
    return null;
  }

  function aktuelleLink() {
    var nav = document.querySelector('.kauf-ebene[data-fuer="' + state.gruppe + '"]');
    if (!nav) return null;
    var key = state.gruppe === "zaun" ? state.kat : (state.zeichen || state.teil);
    var attr = state.gruppe === "zaun" ? "data-kat" : "data-teil";
    if (!/^[a-z0-9-]+$/.test(key || "")) return null;
    return nav.querySelector("a[" + attr + '="' + key + '"]');
  }

  function sichereStelle() {
    var link = aktuelleLink();
    if (link && !link.hidden) return false;
    var nav = document.querySelector('.kauf-ebene[data-fuer="' + state.gruppe + '"]');
    var next = null;
    if (link && nav) {
      var all = nav.querySelectorAll("a");
      var seen = false;
      var i;
      for (i = 0; i < all.length; i++) {
        if (all[i] === link) { seen = true; continue; }
        if (seen && !all[i].hidden) { next = all[i]; break; }
      }
    }
    if (!next) next = ersteSichtbare(nav);
    if (!next) {
      var groups = document.querySelectorAll("#kauf-gruppen a[data-gruppe]");
      var g;
      for (g = 0; g < groups.length; g++) {
        if (groups[g].hidden) continue;
        var id = groups[g].getAttribute("data-gruppe") || "";
        var alt = ersteSichtbare(document.querySelector('.kauf-ebene[data-fuer="' + id + '"]'));
        if (!alt) continue;
        setzeUnter(id, unterVon(alt));
        return true;
      }
      return false;
    }
    setzeUnter(state.gruppe, unterVon(next));
    return true;
  }

  function renderSchalter() {
    var modus = state.modus === "miete" ? "miete" : "kauf";
    document.documentElement.setAttribute("data-welt", modus);
    document.querySelectorAll(".welt-schalter").forEach(function (schalter) {
      schalter.setAttribute("data-welt", modus);
    });
    document.querySelectorAll(".modus-schalter [data-modus]").forEach(function (link) {
      if (link.getAttribute("data-modus") === modus) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
    if (window.AMK_HAUPTNAV && window.AMK_HAUPTNAV.markiere) window.AMK_HAUPTNAV.markiere(modus);
    var name = modus === "miete" ? "Mieten" : "Kaufen";
    var titel = document.querySelector("main h1");
    if (titel) titel.textContent = name;
    var crumb = document.getElementById("crumb-kauf");
    if (crumb && !crumb.querySelector("a")) crumb.textContent = name;
    if (modus === "miete") document.title = "Mieten – AMK Engelhardt";
    else document.title = "Kaufen – AMK Engelhardt";
  }

  function modusLinks() {
    var suffix = state.modus === "miete" ? "?modus=miete" : "";
    document.querySelectorAll("#kauf-liste a[href*='/produkt/']").forEach(function (link) {
      var href = link.getAttribute("href") || "";
      link.setAttribute("href", href.split("?")[0] + suffix);
    });
  }

  function matches(item) {
    if (!inGruppe(item)) return false;
    if (!modusPasst(item)) return false;
    if (state.kat && item.shop !== state.kat) return false;
    return true;
  }

  function renderEbene() {
    var signs = window.AMK_SCHILDER_TEILE || [];
    document.querySelectorAll(".kauf-ebene").forEach(function (nav) {
      var fuer = nav.getAttribute("data-fuer") || "";
      nav.querySelectorAll("a").forEach(function (link) {
        var kat = link.getAttribute("data-kat") || "";
        var teil = link.getAttribute("data-teil") || "";
        var on = false;
        var nurEigene = window.matchMedia("(max-width: 767px)").matches && fuer !== state.gruppe;
        if (!nurEigene && fuer === "zaun") on = !!state.kat && kat === state.kat;
        else if (!nurEigene && signs.indexOf(teil) !== -1) on = state.zeichen === teil || (!state.zeichen && !state.teil && teil === signs[0]);
        else if (!nurEigene && teil) on = state.teil === teil || (!state.teil && !state.zeichen && teil === (teilList()[0] || ""));
        if (on) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
    });
  }

  function textOf(el) {
    var strong = el && el.querySelector("strong");
    return strong ? strong.textContent.replace(/\u00ad/g, "").replace(/\s+/g, " ").trim() : "";
  }

  function renderHinweis() {
    var hinweis = document.getElementById("kauf-hinweis");
    var crumbKauf = document.getElementById("crumb-kauf");
    var crumbWahl = document.getElementById("crumb-wahl");
    var gLink = document.querySelector('#kauf-gruppen a[data-gruppe="' + state.gruppe + '"]');
    var gName = textOf(gLink);
    var uName = "";
    var nav = document.querySelector('.kauf-ebene[data-fuer="' + state.gruppe + '"]');
    if (nav) {
      var sub = null;
      var key = state.gruppe === "zaun" ? state.kat : (state.zeichen || state.teil);
      var attr = state.gruppe === "zaun" ? "data-kat" : "data-teil";
      if (/^[a-z0-9-]+$/.test(key || "")) sub = nav.querySelector('a[' + attr + '="' + key + '"]');
      uName = textOf(sub);
    }
    if (hinweis) {
      hinweis.textContent = "";
      if (gName && uName) {
        hinweis.hidden = false;
        hinweis.appendChild(document.createTextNode(gName + " · "));
        var mark = document.createElement("strong");
        mark.textContent = uName;
        hinweis.appendChild(mark);
      } else hinweis.hidden = true;
    }
    if (crumbKauf) {
      if (gName) crumbKauf.removeAttribute("aria-current");
      else crumbKauf.setAttribute("aria-current", "page");
    }
    if (crumbWahl) {
      crumbWahl.textContent = "";
      if (gName) crumbWahl.appendChild(crumbSep(uName ? "" : "page", gName));
      if (uName) crumbWahl.appendChild(crumbSep("page", uName));
    }
  }

  function crumbSep(current, name) {
    var wrap = document.createDocumentFragment();
    var sep = document.createElement("span");
    sep.setAttribute("aria-hidden", "true");
    sep.textContent = " › ";
    var label = document.createElement("span");
    if (current) label.setAttribute("aria-current", current);
    label.textContent = name;
    wrap.appendChild(sep);
    wrap.appendChild(label);
    return wrap;
  }

  function renderGruppen() {
    document.querySelectorAll("[data-gruppe]").forEach(function (link) {
      var on = link.getAttribute("data-gruppe") === state.gruppe;
      if (on) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  }

  function ordered(list) {
    return list.slice().sort(function (a, b) { return a.index - b.index; });
  }

  var sprung = false;
  var pendingSprung = "";
  var beobachter = null;

  function stapelAn() {
    return state.gruppe === "verkehr" || state.gruppe === "anhaenger" || (state.gruppe === "zaun" && !!ZAUN_STAPEL[state.kat]);
  }

  function katalogAn() {
    return state.gruppe === "zaun" && state.kat === "bauzaune";
  }

  function zielId() {
    if (state.gruppe === "zaun") return ZAUN_STAPEL[state.kat] ? state.kat : "";
    if (state.gruppe === "verkehr") return state.zeichen || state.teil || "";
    if (state.gruppe === "anhaenger") return state.teil || "";
    return "";
  }

  function gruppenMass() {
    var el = document.getElementById("kauf-gruppen");
    if (!el) return;
    var sticky = getComputedStyle(el).position === "sticky";
    var wert = sticky ? el.offsetHeight + "px" : "0px";
    if (document.documentElement.style.getPropertyValue("--kauf-gruppen") !== wert) {
      document.documentElement.style.setProperty("--kauf-gruppen", wert);
    }
  }

  function kopfAbstand() {
    var kopf = document.querySelector(".top");
    var bar = document.getElementById("kauf-leiste");
    var gruppen = document.getElementById("kauf-gruppen");
    var schrift = document.getElementById("kauf-schrift");
    var hoch = kopf ? kopf.offsetHeight : 0;
    if (gruppen && getComputedStyle(gruppen).position === "sticky") hoch += gruppen.offsetHeight;
    if (bar && !bar.hidden && getComputedStyle(bar).position === "sticky") hoch += bar.offsetHeight;
    if (schrift && window.matchMedia("(min-width: 980px)").matches) hoch += schrift.offsetHeight;
    return hoch + 8;
  }

  function elternVersteckt(el) {
    var parent = el.parentElement;
    while (parent) {
      if (parent.hidden) return true;
      parent = parent.parentElement;
    }
    return false;
  }

  function unterAn(kat, teil) {
    return (kat && kat === state.kat) || (teil && (teil === state.teil || teil === state.zeichen));
  }

  function menuSchalter(auf) {
    var bar = document.getElementById("kauf-leiste");
    if (!bar) return;
    var menu = document.getElementById("kauf-leiste-menu");
    var knopf = bar.querySelector(".kauf-leiste-wahl");
    if (!menu || !knopf) return;
    if (menu.classList.contains("kat-chips")) {
      menu.hidden = false;
      knopf.setAttribute("aria-expanded", "true");
      return;
    }
    var next = typeof auf === "boolean" ? auf : !!menu.hidden;
    menu.hidden = !next;
    knopf.setAttribute("aria-expanded", next ? "true" : "false");
  }

  function maleLeiste() {
    var bar = document.getElementById("kauf-leiste");
    gruppenMass();
    if (!bar) return;
    if (!state.gruppe) { bar.hidden = true; return; }
    bar.hidden = false;
    var nav = document.querySelector('.kauf-ebene[data-fuer="' + state.gruppe + '"]');
    if (!nav) return;
    var stempel = state.gruppe + ":" + (state.modus === "miete" ? "miete" : "kauf");
    if (bar.getAttribute("data-fuer") !== stempel || !bar.querySelector(".kauf-leiste-wahl")) {
      bar.textContent = "";
      var knopf = document.createElement("button");
      knopf.type = "button";
      knopf.className = "kauf-leiste-wahl";
      knopf.setAttribute("aria-expanded", "false");
      knopf.setAttribute("aria-controls", "kauf-leiste-menu");
      var name = document.createElement("span");
      name.className = "kauf-leiste-name";
      var pfeil = document.createElement("span");
      pfeil.className = "kauf-leiste-pfeil";
      pfeil.setAttribute("aria-hidden", "true");
      pfeil.textContent = "▾";
      knopf.appendChild(name);
      knopf.appendChild(pfeil);
      var menu = document.createElement("div");
      menu.id = "kauf-leiste-menu";
      menu.className = "kauf-leiste-menu kat-chips";
      menu.hidden = false;
      nav.querySelectorAll("a").forEach(function (link) {
        if (link.hidden) return;
        var a = document.createElement("a");
        var kat = link.getAttribute("data-kat") || "";
        var teil = link.getAttribute("data-teil") || "";
        a.href = link.getAttribute("href") || "#";
        if (kat) a.setAttribute("data-kat", kat);
        if (teil) a.setAttribute("data-teil", teil);
        a.textContent = textOf(link);
        menu.appendChild(a);
      });
      bar.appendChild(knopf);
      bar.appendChild(menu);
      bar.setAttribute("data-fuer", stempel);
    }
    bar.querySelectorAll(".kauf-leiste-gruppe").forEach(function (link) {
      if (link.getAttribute("data-gruppe") === state.gruppe) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
    var key = state.gruppe === "zaun" ? state.kat : (state.zeichen || state.teil);
    var attr = state.gruppe === "zaun" ? "data-kat" : "data-teil";
    var sub = /^[a-z0-9-]+$/.test(key || "") ? nav.querySelector('a[' + attr + '="' + key + '"]') : null;
    var nameEl = bar.querySelector(".kauf-leiste-name");
    if (nameEl) nameEl.textContent = sub ? textOf(sub) : "";
    bar.querySelectorAll(".kauf-leiste-menu a").forEach(function (link) {
      if (unterAn(link.getAttribute("data-kat") || "", link.getAttribute("data-teil") || "")) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
    var leisteHoch = bar.offsetHeight + "px";
    if (document.documentElement.style.getPropertyValue("--kauf-leiste") !== leisteHoch) {
      document.documentElement.style.setProperty("--kauf-leiste", leisteHoch);
    }
    gruppenMass();
  }

  function aktuelle() {
    if (window.matchMedia("(max-width: 979px)").matches) return;
    if (sprung || pendingSprung || !stapelAn()) return;
    var nodes = [];
    document.querySelectorAll("#kauf-stapel .kauf-abschnitt, #schilder-bereich .kauf-abschnitt").forEach(function (section) {
      if (!section.hidden && !elternVersteckt(section)) nodes.push(section);
    });
    if (!nodes.length) return;
    var margin = parseFloat(getComputedStyle(nodes[0]).scrollMarginTop) || 0;
    var pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    var line = Math.max(margin + pad, kopfAbstand()) + 16;
    var best = null;
    var bestTop = -Infinity;
    nodes.forEach(function (node) {
      var top = node.getBoundingClientRect().top;
      if (top <= line && top > bestTop) {
        bestTop = top;
        best = node;
      }
    });
    if (best) markiere(best.getAttribute("data-abschnitt") || "");
  }

  function springe(id, mode) {
    var ziel = document.getElementById("kauf-teil-" + id);
    if (!ziel || ziel.hidden || elternVersteckt(ziel)) return false;
    sprung = true;
    var last = window.scrollY;
    var still = 0;
    var seen = false;
    var fertig = false;
    var ende = function () {
      if (fertig) return;
      fertig = true;
      var top = ziel.getBoundingClientRect().top;
      var line = kopfAbstand() + 24;
      if (Math.abs(top - line) > 90) {
        var root = document.documentElement;
        var previous = root.style.scrollBehavior;
        root.style.scrollBehavior = "auto";
        ziel.scrollIntoView({ behavior: "auto", block: "start" });
        root.style.scrollBehavior = previous;
      }
      sprung = false;
      aktuelle();
    };
    var watch = function () {
      if (fertig) return;
      var y = window.scrollY;
      if (Math.abs(y - last) > 1) {
        seen = true;
        last = y;
        still = 0;
      } else still += 1;
      if ((seen && still < 4) || (!seen && still < 8)) {
        window.requestAnimationFrame(watch);
        return;
      }
      ende();
    };
    var root = document.documentElement;
    var previous = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    ziel.scrollIntoView({ behavior: "auto", block: "start" });
    root.style.scrollBehavior = previous;
    window.requestAnimationFrame(watch);
    window.setTimeout(ende, 1500);
    return true;
  }

  function beobachte() {
    if (beobachter) beobachter.disconnect();
    beobachter = null;
    if (!stapelAn() || !window.IntersectionObserver) return;
    var nodes = [];
    document.querySelectorAll("#kauf-stapel .kauf-abschnitt, #schilder-bereich .kauf-abschnitt").forEach(function (section) {
      if (!section.hidden && !elternVersteckt(section)) nodes.push(section);
    });
    if (!nodes.length) return;
    var abstand = kopfAbstand();
    beobachter = new IntersectionObserver(function () {
      aktuelle();
    }, { rootMargin: "-" + abstand + "px 0px -40% 0px", threshold: [0, 0.25, 0.6] });
    nodes.forEach(function (node) { beobachter.observe(node); });
  }

  function markiere(id) {
    if (!id || sprung) return;
    if (state.gruppe === "zaun") {
      if (!ZAUN_STAPEL[id] || state.kat === id) return;
      state.kat = id;
    } else if (state.gruppe === "verkehr") {
      var signs = window.AMK_SCHILDER_TEILE || [];
      if (signs.indexOf(id) !== -1) {
        if (state.zeichen === id) return;
        state.zeichen = id;
        state.teil = "";
      } else if (state.teil === id && !state.zeichen) return;
      else {
        state.teil = id;
        state.zeichen = "";
      }
    } else if (state.gruppe === "anhaenger") {
      if (state.teil === id) return;
      state.teil = id;
    } else return;
    merkeUnter(state.gruppe, state.kat || state.zeichen || state.teil);
    writeUrl("replace");
    renderEbene();
    renderHinweis();
    maleLeiste();
  }

  var katalogMehr = {};

  function aktiverAbschnitt() {
    var id = zielId();
    if (id) return id;
    var kandidat = document.querySelector("#kauf-stapel .kauf-abschnitt:not([hidden]), #schilder-bereich .kauf-abschnitt:not([hidden])");
    return kandidat ? (kandidat.getAttribute("data-abschnitt") || "") : "";
  }

  function katalogSeite() {
    var mobil = window.matchMedia("(max-width: 979px)").matches;
    document.querySelectorAll(".mehr-laden").forEach(function (knopf) { knopf.remove(); });
    var abschnitt = mobil && stapelAn() ? aktiverAbschnitt() : "";
    document.querySelectorAll("#kauf-stapel .kauf-abschnitt, #schilder-bereich .kauf-abschnitt").forEach(function (section) {
      var key = section.getAttribute("data-abschnitt") || "";
      section.classList.toggle("katalog-weg", !!(mobil && abschnitt && key && key !== abschnitt));
    });
    if (!mobil) {
      document.querySelectorAll(".katalog-spaeter").forEach(function (el) { el.classList.remove("katalog-spaeter"); });
      document.querySelectorAll(".katalog-stand").forEach(function (el) { el.hidden = true; });
      return;
    }
    document.querySelectorAll("#kauf-liste, #kauf-stapel .tiles, #schilder-bereich .tiles").forEach(function (liste) {
      if (liste.closest(".katalog-weg") || liste.closest("[hidden]")) return;
      var karten = Array.prototype.filter.call(liste.children, function (el) {
        return el.tagName === "ARTICLE" || (el.classList && (el.classList.contains("tile") || el.classList.contains("kauf-produkt")));
      });
      var sichtbar = karten.filter(function (el) {
        return !el.hidden && !el.classList.contains("filter-aus");
      });
      var id = (liste.closest("[id]") && liste.closest("[id]").id) || "liste";
      var max = katalogMehr[id] || 24;
      var nummer = 0;
      sichtbar.forEach(function (el) {
        nummer += 1;
        el.classList.toggle("katalog-spaeter", nummer > max);
      });
      karten.forEach(function (el) {
        if (el.hidden || el.classList.contains("filter-aus")) el.classList.remove("katalog-spaeter");
      });
      var gezeigt = Math.min(max, sichtbar.length);
      var status = liste.previousElementSibling;
      if (!status || !status.classList.contains("katalog-stand")) {
        status = document.createElement("p");
        status.className = "katalog-stand";
        liste.insertAdjacentElement("beforebegin", status);
      }
      status.textContent = gezeigt + " von " + sichtbar.length;
      status.hidden = sichtbar.length <= 24;
      if (sichtbar.length > max) {
        var knopf = document.createElement("button");
        knopf.type = "button";
        knopf.className = "btn btn-ghost mehr-laden";
        knopf.textContent = "Mehr anzeigen";
        knopf.addEventListener("click", function () {
          katalogMehr[id] = max + 24;
          katalogSeite();
        });
        liste.insertAdjacentElement("afterend", knopf);
      }
    });
  }

  function nachPaint() {
    katalogSeite();
    if (stapelAn()) {
      var n = 0;
      document.querySelectorAll("#kauf-stapel article.kauf-produkt, #schilder-bereich article.kauf-produkt").forEach(function (el) {
        if (!el.hidden && !elternVersteckt(el)) n += 1;
      });
      var hinweis = document.querySelector("#kauf-stapel [data-gruppe-stapel]:not([hidden]) .sortiment-hinweis, #schilder-bereich:not([hidden]) .sortiment-hinweis");
      if (empty) empty.hidden = n !== 0 || !!hinweis;
    }
    maleLeiste();
    schriftSync();
    if (pendingSprung) {
      var id = pendingSprung.id;
      var mode = pendingSprung.mode;
      var ziel = id ? document.getElementById("kauf-teil-" + id) : null;
      if (ziel && !ziel.hidden && !elternVersteckt(ziel)) {
        pendingSprung = "";
        springe(id, mode);
      } else if (!id) {
        pendingSprung = "";
        if (mode === "smooth") zeigeAnsicht();
      }
    }
    beobachte();
    kaufLeiste();
  }

  window.AMK_KATALOG = { seite: katalogSeite };

  function render(opts) {
    maleNav();
    var bewegt = sichereStelle();
    if (bewegt) maleNav();
    renderSchalter();
    var overview = !state.gruppe;
    var verkehr = state.gruppe === "verkehr";
    var signs = verkehr;
    var stapel = stapelAn();
    var picker = stapel;
    if (opts && opts.sprung) pendingSprung = { mode: opts.sanft ? "smooth" : "auto", id: zielId() };
    var auswahl = document.getElementById("kauf-auswahl");
    var hinweis = document.getElementById("kauf-verkehr-hinweis");
    board.classList.toggle("is-gruppe", !overview);
    board.classList.toggle("is-schilder", false);
    board.classList.toggle("is-auswahl", false);
    board.classList.toggle("is-anhaenger", state.gruppe === "anhaenger");
    board.classList.toggle("is-verkehr", false);
    board.classList.toggle("is-stapel", stapel);
    if (hinweis) hinweis.hidden = !verkehr;
    var genehmigungZeile = document.getElementById("kauf-genehmigung-zeile");
    if (genehmigungZeile) genehmigungZeile.hidden = !(verkehr && state.modus === "miete");
    var staenderHinweis = document.getElementById("kauf-miete-staender");
    if (staenderHinweis) staenderHinweis.hidden = !(verkehr && state.modus === "miete");
    var bauHinweis = document.getElementById("kauf-miete-bauzaun");
    if (bauHinweis) bauHinweis.hidden = !(state.modus === "miete" && katalogAn());
    liesGenehmigung();
    document.querySelectorAll("#kauf-stapel [data-gleiche-kachel]").forEach(function (node) {
      node.setAttribute("data-vorgang", state.modus === "miete" ? "miete" : "kauf");
    });
    var auswahlOffen = stapel || katalogAn();
    if (wahl) wahl.classList.toggle("konfig-layout", auswahlOffen);
    if (spalte) spalte.classList.toggle("konfig-main", auswahlOffen);
    if (verkehrSumme) verkehrSumme.hidden = !auswahlOffen;
    renderGruppen();
    renderEbene();
    renderHinweis();
    schriftMarke();
    if (auswahl) auswahl.hidden = true;
    var stapelBox = document.getElementById("kauf-stapel");
    if (stapelBox) stapelBox.hidden = !stapel;
    ["zaun", "verkehr", "anhaenger"].forEach(function (name) {
      var block = document.getElementById("kauf-stapel-" + name);
      if (!block) return;
      var on = stapel && ((name === "zaun" && state.gruppe === "zaun") || (name === "verkehr" && verkehr) || (name === "anhaenger" && state.gruppe === "anhaenger"));
      block.hidden = !on;
    });
    var shown = 0;
    ordered(items).forEach(function (item) {
      var on = !overview && !signs && matches(item) && !picker;
      item.el.hidden = !on;
      liste.appendChild(item.el);
      if (on) shown += 1;
    });
    if (schilder) schilder.hidden = !verkehr || state.modus === "miete";
    empty.hidden = overview || stapel || shown !== 0;
    modusLinks();
    if (window.AMK_AUSWAHL) window.AMK_AUSWAHL.sync();
    if (bewegt) writeUrl("replace");
    document.querySelectorAll("main section.copy").forEach(function (section) {
      section.hidden = true;
    });
    board.hidden = false;
    liesSchnell();
    nachPaint();
  }

  function kaufZeilen() {
    var lines = [];
    var zeile = window.AMK_AUSWAHL && window.AMK_AUSWAHL.zeileVon;
    if (zeile) {
      document.querySelectorAll("#kauf-stapel [data-auswahl]").forEach(function (geraete) {
        if (geraete.hidden || elternVersteckt(geraete)) return;
        geraete.querySelectorAll('input[name="typ"]:checked').forEach(function (box) {
          lines.push(zeile(box));
        });
      });
    }
    document.querySelectorAll("#kauf-liste .kauf-schnell[data-slug]").forEach(function (block) {
      if (block.hidden || elternVersteckt(block)) return;
      var titel = block.parentElement ? block.parentElement.querySelector("h3") : null;
      var name = titel ? titel.textContent.replace(/\s+/g, " ").trim() : "";
      var details = block.querySelector(".kauf-schnell-details");
      var link = block.parentElement ? block.parentElement.querySelector("a[href*='/produkt/']") : null;
      var href = details ? details.getAttribute("href") : (link ? link.getAttribute("href") : "");
      var slug = block.getAttribute("data-slug") || "";
      if (block.getAttribute("data-art") === "menge") {
        var menge = schnellZahl(block, "menge");
        if (menge > 0) lines.push({ name: name, menge: String(menge), qty: menge, href: href, ziel: "menge:" + slug });
        return;
      }
      var felder = schnellZahl(block, "felder");
      if (state.modus === "miete") {
        if (felder > 0) {
          lines.push({ name: name, menge: String(felder), qty: felder, href: href, ziel: "felder:" + slug });
          if (slug === MIETE_ZAUN) {
            var schelle = produktVon(AUTO_SCHELLE, { name: "Verbindungsschelle 2,5 mm" });
            var fuss = produktVon(AUTO_FUSS, { name: "Kunststofffuß schwer 23 kg" });
            lines.push({ name: schelle.name, qty: felder, block: "Automatisch dazu", fest: true });
            lines.push({ name: fuss.name, qty: Math.min(9999, felder + 1), block: "Automatisch dazu", fest: true });
          }
        }
      } else {
        var stand = window.AMK_WUNSCH && window.AMK_WUNSCH.load ? zeileMenge(window.AMK_WUNSCH.load(), "kauf:" + slug + ":im:staender") : 0;
        if (stand > 0) lines.push({ name: name, menge: String(stand), qty: stand, block: "Im Komplett-Ständer enthalten", href: href, ziel: "staender:" + slug });
        if (felder > 0) lines.push({ name: name, menge: String(felder), qty: felder, block: "Zusätzlich", href: href, ziel: "felder:" + slug });
      }
    });
    var genehmigung = document.getElementById("kauf-genehmigung");
    var genehmigungZeile = document.getElementById("kauf-genehmigung-zeile");
    if (genehmigung && genehmigungZeile && !genehmigungZeile.hidden && genehmigung.checked) {
      lines.push({ name: "Anordnung durch AMK beantragen lassen", menge: "1", qty: 1, ziel: "genehmigung" });
    }
    if (schilder && zeile) {
      schilder.querySelectorAll('input[name="schild"]:checked').forEach(function (box) {
        lines.push(zeile(box));
      });
      var note = schilder.elements.hinweis;
      var text = note ? String(note.value || "").trim() : "";
      if (text) lines.push({ name: "Größe, Folie, Ständer: " + text, ziel: "hinweis:schilder" });
    }
    return lines;
  }

  function kaufLeiste() {
    if (!verkehrSumme || !window.AMK_AUSWAHL || !window.AMK_AUSWAHL.fillLeiste) return;
    window.AMK_AUSWAHL.fillLeiste(verkehrSumme, kaufZeilen());
  }

  function setzeUnter(id, spec) {
    var signs = window.AMK_SCHILDER_TEILE || [];
    var kat = spec.kat || "";
    var teil = spec.teil || "";
    state.gruppe = id || state.gruppe;
    if (kat) {
      state.kat = kat;
      state.teil = "";
      state.zeichen = "";
    } else if (signs.indexOf(teil) !== -1) {
      state.kat = "";
      state.teil = "";
      state.zeichen = teil;
      if (window.AMK_SCHILDER_UI && window.AMK_SCHILDER_UI.open) window.AMK_SCHILDER_UI.open(teil);
    } else {
      state.kat = "";
      state.zeichen = "";
      state.teil = teil;
    }
    merkeUnter(state.gruppe, kat || state.zeichen || state.teil);
  }

  var schalter = document.querySelector(".modus-schalter");
  if (schalter) {
    schalter.addEventListener("click", function (event) {
      var link = event.target.closest("a[data-modus]");
      if (!link || !schalter.contains(link)) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      var next = link.getAttribute("data-modus") === "miete" ? "miete" : "kauf";
      var ziel = new URL(link.href, location.href);
      var hier = location.pathname.replace(/\/index\.html$/, "/");
      var dort = ziel.pathname.replace(/\/index\.html$/, "/");
      if (dort !== hier) {
        if (next === "miete") streicheKaufFeldAutomatik();
        document.documentElement.setAttribute("data-welt", next);
        return;
      }
      event.preventDefault();
      if (state.modus === next) return;
      streicheKaufFeldAutomatik();
      state.modus = next;
      window.AMK_MODUS = next;
      var bar = document.getElementById("kauf-leiste");
      if (bar) bar.removeAttribute("data-fuer");
      closePanel();
      menuSchalter(false);
      writeUrl("push");
      render({ sprung: true, sanft: true });
    });
  }

  document.querySelectorAll(".kauf-ebene").forEach(function (nav) {
    nav.addEventListener("click", function (event) {
      var link = event.target.closest("a");
      if (!link || !nav.contains(link)) return;
      event.preventDefault();
      setzeUnter(nav.getAttribute("data-fuer") || state.gruppe, unterVon(link));
      haltSetzen(nav.getAttribute("data-fuer") || state.gruppe);
      closePanel();
      writeUrl("push");
      render({ sprung: true, sanft: true });
    });
  });

  var drops = document.getElementById("kauf-drops");
  var gruppen = document.getElementById("kauf-gruppen");
  var offen = "";
  var panelAnker = "kachel";
  var closeTimer = 0;
  var focusQuiet = false;
  var fromPointer = false;
  var auswahlHalt = false;
  var haltGruppe = "";

  function haltSetzen() {}

  var zeigerMaus = false;

  document.addEventListener("pointerover", function (event) {
    if (event.pointerType === "mouse") zeigerMaus = true;
    else if (event.pointerType) zeigerMaus = false;
  }, true);
  document.addEventListener("pointerdown", function (event) {
    zeigerMaus = event.pointerType === "mouse";
  }, true);

  function desktopBreit() {
    return window.matchMedia("(min-width: 768px)").matches;
  }

  function hoverFrei() {
    return hoverFein();
  }

  function hoverFein() {
    return desktopBreit() && zeigerMaus;
  }

  function placePanel(id) {
    if (!drops) return;
    var nav = document.querySelector('.kauf-ebene[data-fuer="' + id + '"]');
    if (!nav) return;
    var eng = window.matchMedia("(max-width: 767px)").matches;
    if (eng) {
      var bar = document.getElementById("kauf-gruppen");
      var link = document.querySelector('#kauf-gruppen a[data-gruppe="' + id + '"]');
      if (!bar || !link) return;
      var box = bar.getBoundingClientRect();
      var band = link.getBoundingClientRect();
      nav.style.position = "fixed";
      nav.style.top = Math.round(band.bottom) + "px";
      nav.style.left = Math.round(box.left) + "px";
      nav.style.right = "auto";
      nav.style.width = Math.round(box.width) + "px";
      nav.style.zIndex = "40";
      return;
    }
    if (panelAnker === "schrift") {
      var schrift = document.getElementById("kauf-schrift");
      var wrap = document.querySelector(".kauf-board .wrap");
      if (!schrift || !wrap) return;
      var sBand = schrift.getBoundingClientRect();
      var sBox = wrap.getBoundingClientRect();
      nav.style.position = "fixed";
      nav.style.top = Math.round(sBand.bottom) + "px";
      nav.style.left = Math.round(sBox.left) + "px";
      nav.style.right = "auto";
      nav.style.width = Math.round(sBox.width) + "px";
      nav.style.zIndex = "37";
      return;
    }
    var kachel = document.querySelector('#kauf-gruppen a[data-gruppe="' + id + '"]');
    if (!kachel) return;
    nav.style.position = "";
    nav.style.left = "";
    nav.style.right = "";
    nav.style.width = "";
    nav.style.zIndex = "";
    nav.style.top = (kachel.offsetTop + kachel.offsetHeight + 4) + "px";
  }

  function paintPanel() {
    document.querySelectorAll(".kauf-ebene").forEach(function (nav) {
      var on = nav.getAttribute("data-fuer") === offen;
      nav.hidden = !on;
      if (on) placePanel(offen);
    });
    document.querySelectorAll("#kauf-gruppen a[data-gruppe], #kauf-schrift a[data-gruppe]").forEach(function (link) {
      link.setAttribute("aria-expanded", link.getAttribute("data-gruppe") === offen ? "true" : "false");
    });
  }

  function openPanel(id, anker) {
    window.clearTimeout(closeTimer);
    if (anker) panelAnker = anker;
    else if (offen !== id) panelAnker = "kachel";
    offen = id;
    paintPanel();
  }

  function scheduleClose() {
    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(function () {
      offen = "";
      paintPanel();
    }, 250);
  }

  function markiereGruppe(id) {
    document.querySelectorAll("#kauf-gruppen a[data-gruppe]").forEach(function (link) {
      if (id && link.getAttribute("data-gruppe") === id) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  }

  function closePanel() {
    window.clearTimeout(closeTimer);
    if (!offen) return;
    offen = "";
    paintPanel();
    if (!desktopBreit()) markiereGruppe(state.gruppe);
  }

  function zeigeAnsicht() {
    var ziel = document.getElementById("kauf-wahl");
    if (!ziel) return;
    var root = document.documentElement;
    var previous = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, Math.max(0, ziel.getBoundingClientRect().top + window.scrollY - kopfAbstand()));
    root.style.scrollBehavior = previous;
  }

  if (gruppen) {
    gruppen.addEventListener("click", function (event) {
      var link = event.target.closest("a[data-gruppe]");
      if (!link) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      var id = canonGruppe(link.getAttribute("data-gruppe") || "");
      if (!hoverFein()) {
        if (!desktopBreit()) {
          setzeUnter(id, gemerkteUnter(id));
          closePanel();
          writeUrl("push");
          render({ sprung: true, sanft: false });
          return;
        }
        if (offen === id) closePanel();
        else openPanel(id);
        return;
      }
      setzeUnter(id, gemerkteUnter(id));
      haltSetzen(id);
      closePanel();
      writeUrl("push");
      render({ sprung: true, sanft: true });
    });
    gruppen.querySelectorAll("a[data-gruppe]").forEach(function (link) {
      var id = link.getAttribute("data-gruppe") || "";
      link.addEventListener("pointerdown", function () { fromPointer = true; });
      link.addEventListener("pointerup", function () { fromPointer = false; });
      link.addEventListener("pointercancel", function () { fromPointer = false; });
      link.addEventListener("pointerenter", function (event) {
        if (event.pointerType !== "mouse" || !desktopBreit()) return;
        zeigerMaus = true;
        openPanel(id);
      });
      link.addEventListener("pointerleave", function (event) {
        if (event.pointerType !== "mouse" || !desktopBreit()) return;
        scheduleClose();
      });
      link.addEventListener("focus", function () {
        if (focusQuiet || fromPointer || !desktopBreit()) return;
        openPanel(id);
      });
      link.addEventListener("keydown", function (event) {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        openPanel(id);
        var first = ersteSichtbare(document.querySelector('.kauf-ebene[data-fuer="' + id + '"]'));
        if (first) first.focus();
      });
    });
  }

  document.querySelectorAll(".kauf-ebene").forEach(function (nav) {
    var id = nav.getAttribute("data-fuer") || "";
    nav.addEventListener("pointerenter", function (event) {
      if (event.pointerType !== "mouse" || !desktopBreit()) return;
      zeigerMaus = true;
      openPanel(id);
    });
    nav.addEventListener("pointerleave", function (event) {
      if (event.pointerType !== "mouse" || !desktopBreit()) return;
      scheduleClose();
    });
  });

  if (drops) {
    drops.addEventListener("focusout", function (event) {
      var next = event.relatedTarget;
      if (next && drops.contains(next)) return;
      closePanel();
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    var menu = document.getElementById("kauf-leiste-menu");
    if (menu && menu.classList.contains("kat-chips")) menu = null;
    if (menu && !menu.hidden) {
      event.preventDefault();
      menuSchalter(false);
      var knopf = document.querySelector("#kauf-leiste .kauf-leiste-wahl");
      if (knopf) knopf.focus();
      return;
    }
    if (!offen) return;
    event.preventDefault();
    var id = offen;
    var trigger = document.querySelector((panelAnker === "schrift" ? "#kauf-schrift" : "#kauf-gruppen") + ' a[data-gruppe="' + id + '"]');
    focusQuiet = true;
    closePanel();
    if (trigger) trigger.focus();
    focusQuiet = false;
  });

  document.addEventListener("pointerdown", function (event) {
    var menu = document.getElementById("kauf-leiste-menu");
    var knopf = document.querySelector("#kauf-leiste .kauf-leiste-wahl");
    if (menu && !menu.classList.contains("kat-chips") && !menu.hidden && !menu.contains(event.target) && !(knopf && knopf.contains(event.target))) menuSchalter(false);
    if (!offen || !drops || drops.contains(event.target)) return;
    closePanel();
  });

  window.addEventListener("resize", function () {
    gruppenMass();
    if (offen) placePanel(offen);
  });

  document.addEventListener("amk-teil", function (event) {
    var teil = String(event.detail || "");
    if (teilList().indexOf(teil) === -1) return;
    state.zeichen = "";
    state.teil = teil;
    writeUrl("push");
    render();
  });

  function schriftMarke() {
    var bar = document.getElementById("kauf-schrift");
    if (!bar) return;
    bar.querySelectorAll("a[data-gruppe]").forEach(function (link) {
      if (link.getAttribute("data-gruppe") === state.gruppe) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  }

  function schriftSync() {
    var bar = document.getElementById("kauf-schrift");
    if (!bar) return;
    var desktop = window.matchMedia("(min-width: 980px)").matches;
    var tiles = document.getElementById("kauf-gruppen");
    var header = document.querySelector(".top");
    var limit = header ? header.getBoundingClientRect().bottom : 0;
    var show = !!(desktop && tiles && tiles.getBoundingClientRect().bottom <= limit + 1);
    bar.classList.toggle("is-weg", !show);
    bar.setAttribute("aria-hidden", show ? "false" : "true");
    bar.querySelectorAll("a").forEach(function (link) {
      if (show) link.removeAttribute("tabindex");
      else link.setAttribute("tabindex", "-1");
    });
    if (!show && panelAnker === "schrift" && offen) closePanel();
    var hoch = bar.offsetHeight;
    if (hoch && document.documentElement.style.getPropertyValue("--kauf-schrift") !== hoch + "px") {
      document.documentElement.style.setProperty("--kauf-schrift", hoch + "px");
    }
    if (show && offen && panelAnker === "schrift") placePanel(offen);
  }

  var schrift = document.getElementById("kauf-schrift");
  if (schrift) {
    schrift.addEventListener("click", function (event) {
      var link = event.target.closest("a[data-gruppe]");
      if (!link || !schrift.contains(link)) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      var id = canonGruppe(link.getAttribute("data-gruppe") || "");
      if (!hoverFein()) {
        if (offen === id) closePanel();
        else openPanel(id, "schrift");
        return;
      }
      setzeUnter(id, gemerkteUnter(id));
      haltSetzen(id);
      closePanel();
      writeUrl("push");
      render({ sprung: true, sanft: true });
    });
    schrift.querySelectorAll("a[data-gruppe]").forEach(function (link) {
      var id = link.getAttribute("data-gruppe") || "";
      link.addEventListener("pointerenter", function (event) {
        if (event.pointerType !== "mouse" || !desktopBreit()) return;
        zeigerMaus = true;
        openPanel(id, "schrift");
      });
      link.addEventListener("pointerleave", function (event) {
        if (event.pointerType !== "mouse" || !desktopBreit()) return;
        scheduleClose();
      });
      link.addEventListener("focus", function () {
        if (focusQuiet || fromPointer || !desktopBreit()) return;
        openPanel(id, "schrift");
      });
      link.addEventListener("keydown", function (event) {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        openPanel(id, "schrift");
        var first = ersteSichtbare(document.querySelector('.kauf-ebene[data-fuer="' + id + '"]'));
        if (first) first.focus();
      });
    });
  }
  window.addEventListener("scroll", function () {
    schriftSync();
    if (!offen) return;
    var eng = window.matchMedia("(max-width: 767px)").matches;
    if (eng || panelAnker === "schrift") placePanel(offen);
  }, { passive: true });
  window.addEventListener("resize", schriftSync);

  document.addEventListener("amk-wunsch-frisch", function () {
    if (window.AMK_AUSWAHL && window.AMK_AUSWAHL.lies) window.AMK_AUSWAHL.lies();
    if (window.AMK_SCHILDER_UI && window.AMK_SCHILDER_UI.lies) window.AMK_SCHILDER_UI.lies();
    liesSchnell();
    kaufLeiste();
  });

  window.addEventListener("popstate", function () {
    readUrl();
    render({ sprung: true, sanft: false });
  });

  if (wahl) {
    wahl.addEventListener("change", kaufLeiste);
    wahl.addEventListener("input", kaufLeiste);
  }
  document.addEventListener("amk-auswahl", nachPaint);
  var leiste = document.getElementById("kauf-leiste");
  if (leiste) {
    leiste.addEventListener("click", function (event) {
      var knopf = event.target.closest(".kauf-leiste-wahl");
      if (knopf && leiste.contains(knopf)) {
        menuSchalter();
        return;
      }
      var link = event.target.closest("a");
      if (!link || !leiste.contains(link)) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      menuSchalter(false);
      if (link.hasAttribute("data-gruppe")) {
        var gruppe = canonGruppe(link.getAttribute("data-gruppe") || "");
        setzeUnter(gruppe, gemerkteUnter(gruppe));
        haltSetzen(gruppe);
      } else {
        setzeUnter(state.gruppe, unterVon(link));
        haltSetzen(state.gruppe);
      }
      closePanel();
      writeUrl("push");
      render({ sprung: true, sanft: true });
    });
  }
  function zielWert(value) {
    return window.CSS && CSS.escape ? CSS.escape(value) : String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  }

  function boxSetzen(ziel, qty) {
    var cut = String(ziel || "").indexOf(":");
    if (cut < 0) return;
    var kind = ziel.slice(0, cut);
    var id = ziel.slice(cut + 1);
    var safe = zielWert(id);
    if (kind === "typ" || kind === "schild") {
      var root = kind === "schild" ? "#schilder-bereich" : "#kauf-stapel";
      var box = document.querySelector(root + ' input[name="' + kind + '"][value="' + safe + '"]');
      var card = box && box.closest(".kauf-produkt");
      var field = card && card.querySelector("[data-menge]");
      if (field) {
        field.value = String(qty);
        field.dispatchEvent(new Event("input", { bubbles: true }));
      } else if (box) {
        box.checked = qty > 0;
        box.dispatchEvent(new Event("change", { bubbles: true }));
      }
      return;
    }
    if (kind === "staender" || kind === "felder" || kind === "menge") {
      var block = document.querySelector('#kauf-liste .kauf-schnell[data-slug="' + safe + '"]');
      var field = block && block.querySelector('[data-schnell="' + kind + '"]');
      if (field) {
        field.value = String(qty);
        field.dispatchEvent(new Event("input", { bubbles: true }));
        return;
      }
      if (kind === "staender") setzeStandAusBox(id, qty);
      return;
    }
    if (kind === "hinweis") {
      var note = document.getElementById("hinweis-schilder");
      if (note) {
        note.value = "";
        note.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
  }

  if (verkehrSumme) {
    verkehrSumme.addEventListener("click", function (event) {
      var kurz = event.target.closest("[data-sum='kurz']");
      if (kurz && verkehrSumme.contains(kurz)) {
        var panel = document.getElementById("kauf-auswahl-panel");
        if (!panel) return;
        var open = !panel.classList.contains("is-offen");
        panel.classList.toggle("is-offen", open);
        kurz.setAttribute("aria-expanded", open ? "true" : "false");
        return;
      }
      var weg = event.target.closest("[data-weg]");
      if (weg && verkehrSumme.contains(weg)) {
        boxSetzen(weg.getAttribute("data-weg"), 0);
        return;
      }
      var button = event.target.closest(".beispiel-step [data-step]");
      if (!button || !verkehrSumme.contains(button)) return;
      var li = button.closest("[data-ziel]");
      var field = button.parentNode.querySelector("input");
      if (!li || !field) return;
      var step = parseInt(button.getAttribute("data-step"), 10) || 0;
      var next = Math.min(9999, Math.max(0, (parseInt(field.value, 10) || 0) + step));
      boxSetzen(li.getAttribute("data-ziel"), next);
    });
    verkehrSumme.addEventListener("change", function (event) {
      var field = event.target;
      if (!field || field.type !== "number" || !verkehrSumme.contains(field)) return;
      var li = field.closest("[data-ziel]");
      if (!li) return;
      var qty = parseInt(field.value, 10);
      if (isNaN(qty)) qty = 0;
      boxSetzen(li.getAttribute("data-ziel"), Math.min(9999, Math.max(0, qty)));
    });
  }

  document.addEventListener("amk-zeichen", function (event) {
    if (state.gruppe !== "verkehr") return;
    var id = String(event.detail || "");
    var signs = window.AMK_SCHILDER_TEILE || [];
    if (signs.indexOf(id) === -1) return;
    state.kat = "";
    state.zeichen = id;
    state.teil = "";
    merkeUnter("verkehr", id);
    writeUrl("push");
    render();
  });

  var IM = "im Komplett-Ständer";
  var ZU = "zusätzlich";
  var schnellStill = false;
  var staenderPaket = {
    felderJe: 30,
    stand: { slug: "transportstaender-10059", name: "Transportständer" },
    wahl: [
      { id: "fuss", je: 31, standard: "fuss-10006" },
      { id: "schelle", je: 30, standard: "zubehoer-10002-1" }
    ]
  };

  function wahlEintrag(id) {
    var found = null;
    (staenderPaket.wahl || []).forEach(function (entry) { if (entry.id === id) found = entry; });
    return found || { id: id, je: 1, standard: "" };
  }

  function mal(je, n) {
    var qty = (je || 1) * n;
    return qty > 9999 ? 9999 : qty;
  }

  function schnellFeld(block, merk) {
    return block ? block.querySelector('[data-schnell="' + merk + '"]') : null;
  }

  function schnellZahl(block, merk) {
    var field = schnellFeld(block, merk);
    var qty = field ? parseInt(field.value, 10) : 0;
    if (!qty || qty < 0) return 0;
    return qty > 9999 ? 9999 : qty;
  }

  function mengeAus(field) {
    if (!field || field.value === "") return null;
    var qty = parseInt(field.value, 10);
    if (!qty || qty < 0) qty = 0;
    if (qty > 9999) qty = 9999;
    if (String(qty) !== field.value) field.value = String(qty);
    return qty;
  }

  function zeigeHinweis(block, an) {
    var hint = block.querySelector(".kauf-schnell-hinweis");
    if (hint) hint.hidden = !an;
  }

  function zeigeZubehoer(block, felder) {
    var hint = block.querySelector(".kauf-schnell-hinweis");
    if (!hint) return;
    if (!felder) {
      hint.hidden = true;
      return;
    }
    var fuesse = felder + 1;
    var fussText = fuesse === 1 ? "1 Fuß" : fuesse + " Füße";
    var schelleText = felder === 1 ? "1 Schelle" : felder + " Schellen";
    hint.textContent = "inkl. " + fussText + " und " + schelleText;
    hint.hidden = false;
  }

  function wahlTreffer(items, prefix, id) {
    var mark = prefix + "im:" + id + ":";
    var found = "";
    items.forEach(function (line) {
      if (String(line.id || "").indexOf(mark) === 0) found = line.id;
    });
    return found;
  }

  function liesGenehmigung() {
    var box = document.getElementById("kauf-genehmigung");
    if (!box || !window.AMK_WUNSCH || !window.AMK_WUNSCH.load) return;
    box.checked = window.AMK_WUNSCH.load().some(function (line) { return line.id === "miete:genehmigung"; });
  }

  var genehmigung = document.getElementById("kauf-genehmigung");
  if (genehmigung) {
    genehmigung.addEventListener("change", function () {
      if (!window.AMK_WUNSCH || !window.AMK_WUNSCH.load) return;
      var items = window.AMK_WUNSCH.load().filter(function (line) { return line.id !== "miete:genehmigung"; });
      if (genehmigung.checked) items.push({ id: "miete:genehmigung", name: "Anordnung durch AMK beantragen lassen", qty: 1, kat: "verkehrssicherung" });
      speichere(items);
      kaufLeiste();
    });
  }

  function zeileMenge(items, id) {
    var qty = 0;
    items.forEach(function (line) { if (line.id === id) qty = line.qty; });
    return qty || 0;
  }

  function skaliere(items, id, qty) {
    items.forEach(function (line) { if (line.id === id && qty > 0) line.qty = qty; });
    return items;
  }

  function setzeZeile(items, id, name, qty, bild, kat) {
    var found = null;
    items.forEach(function (line) { if (line.id === id) found = line; });
    if (!qty) return items.filter(function (line) { return line.id !== id; });
    if (found) {
      found.qty = qty;
      found.name = name;
      found.bild = bild || "";
      found.kat = kat || "";
      found.note = id.indexOf(":zusatz:") !== -1 ? ZU : IM;
      return items;
    }
    items.push({ id: id, name: name, qty: qty, bild: bild || "", kat: kat || "", note: id.indexOf(":zusatz:") !== -1 ? ZU : IM });
    return items;
  }

  function produktVon(slug, fallback) {
    return bySlug[slug] || fallback || { name: slug, bild: "", kat: "bauzaun" };
  }

  var MIETE_ZAUN = "bauzaun-10075";
  var AUTO_SCHELLE = "zubehoer-10002-1";
  var AUTO_FUSS = "fuss-10006";

  function autoZeile(parentId, teilSlug, qty) {
    var item = produktVon(teilSlug, { name: teilSlug, bild: "", kat: "bauzaun" });
    return {
      id: parentId + ":auto:" + teilSlug,
      name: item.name || teilSlug,
      qty: qty,
      bild: item.bild || "",
      kat: item.kat || "bauzaun",
      note: "automatisch",
      herkunft: "auto"
    };
  }

  function mengeKachel(item) {
    var slug = item.slug || "";
    return '<div class="kauf-schnell kauf-schnell--menge" data-art="menge" data-slug="' + window.AMK_BAUSTEINE.esc(slug) + '">' +
      '<div class="kauf-schnell-zeile"><span>Anzahl</span>' +
      window.AMK_BAUSTEINE.mengeSchritt({
        id: "schnell-menge-" + slug,
        value: "0",
        label: "Anzahl " + (item.name || ""),
        min: 0,
        merk: "menge"
      }) + "</div></div>";
  }

  function schreibMenge(block) {
    var slug = block.getAttribute("data-slug") || "";
    var item = bySlug[slug];
    if (!item) return;
    var qty = mengeAus(schnellFeld(block, "menge"));
    if (qty == null) return;
    var id = (state.modus === "miete" ? "miete:" : "kauf:") + slug;
    var items = window.AMK_WUNSCH.load().filter(function (line) { return line.id !== id; });
    if (qty > 0) items.push({ id: id, name: item.name, qty: qty, bild: item.bild || "", kat: item.kat || "" });
    speichere(items);
    var kreis = block.parentElement ? block.parentElement.querySelector("[data-kreis]") : null;
    if (kreis) kreis.checked = qty > 0;
    kaufLeiste();
  }

  function schreibStand(items, item, stand) {
    var slug = item.slug;
    var prefix = "kauf:" + slug + ":";
    var fuss = wahlEintrag("fuss");
    var schelle = wahlEintrag("schelle");
    var fussId = wahlTreffer(items, prefix, "fuss");
    var schelleId = wahlTreffer(items, prefix, "schelle");
    if (stand > 0) {
      items = setzeZeile(items, prefix + "im:zaun", item.name, mal(staenderPaket.felderJe || 30, stand), item.bild, item.kat);
      var standItem = produktVon(staenderPaket.stand.slug, staenderPaket.stand);
      items = setzeZeile(items, prefix + "im:staender", standItem.name || staenderPaket.stand.name, stand, standItem.bild, standItem.kat || item.kat);
      if (fussId && fussId !== prefix + "im:fuss:" + fuss.standard) items = skaliere(items, fussId, mal(fuss.je, stand));
      else {
        items = items.filter(function (line) { return String(line.id).indexOf(prefix + "im:fuss:") !== 0; });
        var fussItem = produktVon(fuss.standard, { name: fuss.standard });
        items = setzeZeile(items, prefix + "im:fuss:" + fuss.standard, fussItem.name, mal(fuss.je, stand), fussItem.bild, fussItem.kat || item.kat);
      }
      if (schelleId && schelleId !== prefix + "im:schelle:" + schelle.standard) items = skaliere(items, schelleId, mal(schelle.je, stand));
      else {
        items = items.filter(function (line) { return String(line.id).indexOf(prefix + "im:schelle:") !== 0; });
        var schelleItem = produktVon(schelle.standard, { name: schelle.standard });
        items = setzeZeile(items, prefix + "im:schelle:" + schelle.standard, schelleItem.name, mal(schelle.je, stand), schelleItem.bild, schelleItem.kat || item.kat);
      }
    } else {
      items = items.filter(function (line) { return String(line.id).indexOf(prefix + "im:") !== 0; });
    }
    return items;
  }

  function speichere(items) {
    if (window.AMK_KAUF_STORE && window.AMK_KAUF_STORE.save) window.AMK_KAUF_STORE.save(items);
    else window.AMK_WUNSCH.save(items, true);
  }

  function streicheKaufFeldAutomatik() {
    if (!window.AMK_WUNSCH || !window.AMK_WUNSCH.load) return;
    var items = window.AMK_WUNSCH.load();
    var next = items.filter(function (line) {
      return String(line.id || "").indexOf(":zusatz:felder:auto:") === -1;
    });
    if (next.length !== items.length) speichere(next);
  }

  function setzeStandAusBox(slug, stand) {
    if (schnellStill || !window.AMK_WUNSCH || !window.AMK_WUNSCH.load) return;
    var item = bySlug[slug];
    if (!item) return;
    var items = schreibStand(window.AMK_WUNSCH.load(), item, stand);
    speichere(items);
    liesSchnell();
    kaufLeiste();
  }

  function schreibSchnell(block) {
    if (schnellStill || !block || !window.AMK_WUNSCH || !window.AMK_WUNSCH.load) return;
    if (block.getAttribute("data-art") === "menge") {
      schreibMenge(block);
      return;
    }
    var slug = block.getAttribute("data-slug") || "";
    var item = bySlug[slug];
    if (!item) return;
    var felder = mengeAus(schnellFeld(block, "felder"));
    if (felder == null) return;
    if (state.modus === "miete") {
      var mieteId = "miete:" + slug;
      var autoSchelle = mieteId + ":auto:" + AUTO_SCHELLE;
      var autoFuss = mieteId + ":auto:" + AUTO_FUSS;
      var mieteItems = window.AMK_WUNSCH.load().filter(function (line) {
        return line.id !== mieteId && line.id !== autoSchelle && line.id !== autoFuss;
      });
      if (felder > 0) {
        mieteItems.push({ id: mieteId, name: item.name, qty: felder, bild: item.bild || "", kat: item.kat || "bauzaun" });
        if (slug === MIETE_ZAUN) {
          mieteItems.push(autoZeile(mieteId, AUTO_SCHELLE, felder));
          mieteItems.push(autoZeile(mieteId, AUTO_FUSS, Math.min(9999, felder + 1)));
        }
      }
      speichere(mieteItems);
      var mieteKreis = block.parentElement ? block.parentElement.querySelector("[data-kreis='bauzaun']") : null;
      if (mieteKreis) mieteKreis.checked = felder > 0;
      zeigeZubehoer(block, slug === MIETE_ZAUN ? felder : 0);
      kaufLeiste();
      return;
    }
    var prefix = "kauf:" + slug + ":";
    var items = window.AMK_WUNSCH.load().filter(function (line) {
      return String(line.id || "").indexOf(":zusatz:felder:auto:") === -1;
    });
    var standField = schnellFeld(block, "staender");
    var stand = standField ? mengeAus(standField) : zeileMenge(items, prefix + "im:staender");
    if (standField) items = schreibStand(items, item, stand || 0);
    items = setzeZeile(items, prefix + "zusatz:felder", item.name, felder, item.bild, item.kat);
    items = items.filter(function (line) { return line.id !== "kauf:" + slug; });
    speichere(items);
    var fuss = wahlEintrag("fuss");
    var schelle = wahlEintrag("schelle");
    var fussId = wahlTreffer(items, prefix, "fuss");
    var schelleId = wahlTreffer(items, prefix, "schelle");
    zeigeHinweis(block, stand > 0 && ((fussId && fussId !== prefix + "im:fuss:" + fuss.standard) || (schelleId && schelleId !== prefix + "im:schelle:" + schelle.standard)));
    var kreis = block.parentElement ? block.parentElement.querySelector("[data-kreis='bauzaun']") : null;
    if (kreis) kreis.checked = stand > 0 || felder > 0;
    kaufLeiste();
  }

  function liesSchnell() {
    if (!window.AMK_WUNSCH || !window.AMK_WUNSCH.load) return;
    schnellStill = true;
    var items = window.AMK_WUNSCH.load();
    document.querySelectorAll(".kauf-schnell[data-slug]").forEach(function (block) {
      var slug = block.getAttribute("data-slug") || "";
      if (block.getAttribute("data-art") === "menge") {
        var mengeFeld = schnellFeld(block, "menge");
        var mengeId = (state.modus === "miete" ? "miete:" : "kauf:") + slug;
        if (mengeFeld) mengeFeld.value = String(zeileMenge(items, mengeId));
        var mengeKreis = block.parentElement ? block.parentElement.querySelector("[data-kreis]") : null;
        if (mengeKreis) mengeKreis.checked = (parseInt(mengeFeld && mengeFeld.value, 10) || 0) > 0;
        return;
      }
      if (state.modus === "miete") {
        var mieteFeld = schnellFeld(block, "felder");
        if (mieteFeld) mieteFeld.value = String(zeileMenge(items, "miete:" + slug));
        zeigeZubehoer(block, slug === MIETE_ZAUN ? zeileMenge(items, "miete:" + slug) : 0);
        var mieteKreis = block.parentElement ? block.parentElement.querySelector("[data-kreis='bauzaun']") : null;
        if (mieteKreis) mieteKreis.checked = (parseInt(mieteFeld && mieteFeld.value, 10) || 0) > 0;
        return;
      }
      var prefix = "kauf:" + slug + ":";
      var standField = schnellFeld(block, "staender");
      var feldField = schnellFeld(block, "felder");
      var stand = zeileMenge(items, prefix + "im:staender");
      if (standField) standField.value = String(stand);
      if (feldField) feldField.value = String(zeileMenge(items, prefix + "zusatz:felder"));
      var fuss = wahlEintrag("fuss");
      var schelle = wahlEintrag("schelle");
      var fussId = wahlTreffer(items, prefix, "fuss");
      var schelleId = wahlTreffer(items, prefix, "schelle");
      zeigeHinweis(block, stand > 0 && ((fussId && fussId !== prefix + "im:fuss:" + fuss.standard) || (schelleId && schelleId !== prefix + "im:schelle:" + schelle.standard)));
      var kreis = block.parentElement ? block.parentElement.querySelector("[data-kreis='bauzaun']") : null;
      if (kreis) kreis.checked = stand > 0 || (parseInt(feldField && feldField.value, 10) || 0) > 0;
    });
    schnellStill = false;
  }

  function schmuecke() {
    if (!window.AMK_BAUSTEINE || !window.AMK_BAUSTEINE.schnell) return;
    items.forEach(function (item) {
      if (item.el.querySelector(".kauf-schnell")) return;
      var art = item.shop === "bauzaune" ? "bauzaun" : "kachel";
      if (!item.el.querySelector("[data-kreis]")) {
        item.el.insertAdjacentHTML("afterbegin", '<label class="beispiel-wahl"><input type="checkbox" data-kreis="' + art + '" aria-label="' +
          String(item.name || "").replace(/"/g, "") + ' auswählen"><span class="beispiel-kreis kachel-kreis"></span></label>');
      }
      if (item.shop === "bauzaune") {
        item.el.insertAdjacentHTML("beforeend", window.AMK_BAUSTEINE.schnell({
          slug: item.slug,
          href: "../produkt/" + item.slug + "/"
        }));
      } else if (item.slug) {
        item.el.insertAdjacentHTML("beforeend", mengeKachel(item));
      } else {
        item.el.insertAdjacentHTML("beforeend", window.AMK_BAUSTEINE.schnellLeer());
      }
    });
    liesSchnell();
  }

  liste.addEventListener("click", function (event) {
    var button = event.target.closest(".kauf-schnell [data-step]");
    if (!button || !liste.contains(button)) return;
    var wrap = button.closest(".beispiel-step");
    var field = wrap ? wrap.querySelector("input[type='number']") : null;
    if (!field) return;
    var step = parseInt(button.getAttribute("data-step"), 10) || 0;
    var value = parseInt(field.value, 10);
    if (isNaN(value)) value = 0;
    field.value = String(Math.min(9999, Math.max(0, value + step)));
    schreibSchnell(button.closest(".kauf-schnell"));
  });

  liste.addEventListener("input", function (event) {
    var field = event.target;
    if (!field || !field.matches || !field.matches(".kauf-schnell [data-schnell]")) return;
    schreibSchnell(field.closest(".kauf-schnell"));
  });

  liste.addEventListener("change", function (event) {
    var box = event.target;
    if (box && box.matches && box.matches("[data-kreis]")) {
      var tile = box.closest("article");
      var block = tile ? tile.querySelector(".kauf-schnell") : null;
      var merk = block && block.getAttribute("data-art") === "menge" ? "menge" : "felder";
      var feldField = schnellFeld(block, merk);
      var slug = block ? block.getAttribute("data-slug") || "" : "";
      var standNow = merk === "menge" || state.modus === "miete" ? 0 : (window.AMK_WUNSCH && window.AMK_WUNSCH.load ? zeileMenge(window.AMK_WUNSCH.load(), "kauf:" + slug + ":im:staender") : 0);
      var feldNow = parseInt(feldField && feldField.value, 10) || 0;
      if (box.checked) {
        if (standNow < 1 && feldNow < 1 && feldField) feldField.value = "1";
      } else if (feldField) {
        feldField.value = "0";
      }
      schreibSchnell(block);
      return;
    }
    var field = event.target;
    if (!field || !field.matches || !field.matches(".kauf-schnell [data-schnell]")) return;
    if (field.value === "") field.value = "0";
    schreibSchnell(field.closest(".kauf-schnell"));
  });

  Promise.all([
    fetch("../data/katalog.json").then(function (response) { return response.json(); }),
    fetch("../data/kauf-auswahl.json").then(function (response) { return response.json(); }).catch(function () { return null; })
  ]).then(function (result) {
    var data = result[0];
    var config = result[1];
    if (config && config.staender && config.staender.paket) staenderPaket = config.staender.paket;
    katalog = data;
    data.forEach(function (product) {
      var item = bySlug[product.slug];
      if (!item) return;
      item.code = product.code || "";
      item.shop = product.shop || "";
      item.attr = product.attr || {};
      item.bild = product.bild || "";
      item.kat = product.kat || "";
      item.modi = product.modi && product.modi.length ? product.modi : ["kauf"];
      if (product.name) item.name = product.name;
    });
    schmuecke();
    readUrl();
    streicheKaufFeldAutomatik();
    document.dispatchEvent(new CustomEvent("amk-katalog", { detail: data }));
    render({ sprung: true, sanft: false });
    writeUrl("replace");
  }).catch(function () {
    board.hidden = true;
  });
})();
