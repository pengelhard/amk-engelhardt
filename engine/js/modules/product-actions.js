import { artenVon, standardZeilen, startMengen } from "./aktion-kern.mjs";
import { meterText } from "./laufmeter.mjs";
import {
  FUSS_ARTIKEL,
  SCHELLEN_ARTIKEL,
  SICHT_ARTIKEL,
  autoFuss,
  autoSchelle,
  autoSicht,
  istPaket,
  plus30Menge,
  setZeile,
  zubehoerZeile,
} from "./feld-paket.mjs";

(function () {
  function site() { return window.SITE || {}; }
  function texte(key) { return (site().texte || {})[key] || ""; }
  function esc(wert) {
    return String(wert ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function modiVon(produkt) {
    var liste = (produkt && produkt.modi) || [];
    if (liste.length) return liste.slice();
    var next = [];
    if (!produkt || produkt.mieten !== false) next.push("miete");
    if (!produkt || produkt.kaufen !== false) next.push("kauf");
    return next;
  }
  function wurzelJetzt() {
    var knoten = document.querySelector("[data-root]");
    if (knoten) return new URL(knoten.getAttribute("data-root") || "./", location.href);
    var pfad = location.pathname || "/";
    var at = pfad.indexOf("/produkt/");
    if (at >= 0) return new URL(pfad.slice(0, at + 1), location.origin);
    return new URL("./", location.href);
  }
  var seitenwurzel = wurzelJetzt();
  function wurzel() { return seitenwurzel; }
  function telefon() {
    var nummer = site().telefon && site().telefon.tel;
    return nummer ? "tel:" + nummer : "";
  }
  function whatsapp(name) {
    var basis = site().whatsappUrl || "";
    if (!basis) return "";
    var text = (texte("waText") || "").trim();
    if (name) text = (text ? text + " " : "") + name;
    var trenner = basis.indexOf("?") >= 0 ? "&" : "?";
    return basis + trenner + "text=" + encodeURIComponent(text);
  }
  function anfrageHref() {
    return new URL("anfrage/", wurzel()).href;
  }
  function clamp(wert, min) {
    var n = parseInt(wert, 10);
    if (!n && n !== 0) n = min;
    if (n < min) n = min;
    if (n > 9999) n = 9999;
    return n;
  }

  function zeichne(host, produkt, opts) {
    if (!host || !produkt) return;
    var option = opts || {};
    var voll = option.kompakt !== true;
    var arten = artenVon(produkt);
    var modi = modiVon(produkt);
    var welt = option.welt === "miete" || option.welt === "kauf" ? option.welt : (modi[0] || "kauf");
    if (modi.indexOf(welt) < 0) welt = modi[0] || welt;
    var mengen = startMengen(produkt);
    var einfach = !arten.length;
    var demnaechst = produkt.status === "demnaechst";
    var beides = modi.indexOf("miete") !== -1 && modi.indexOf("kauf") !== -1;
    var label = texte(voll ? "korbEins" : "inAnfrage") || texte("korbEins");

    function stepper(artId, wert, min, name, extra) {
      return '<div class="stepper"><button type="button" data-step="-1" aria-label="' + esc(texte("weniger") || "weniger") + '">−</button><input data-art="' + esc(artId) + '" inputmode="numeric" value="' + esc(wert) + '" data-min="' + min + '" aria-label="' + esc(name) + '"' + (extra || "") + '><button type="button" data-step="1" aria-label="' + esc(texte("mehrMenge") || "mehr") + '">+</button></div>';
    }
    function kleinStepper(art, wert, name) {
      return '<div class="stepper"><button type="button" data-step="-1" aria-label="' + esc(texte("weniger") || "weniger") + '">−</button><input data-zubehoer="' + esc(art) + '" data-min="0" inputmode="numeric" value="' + esc(wert) + '" aria-label="' + esc(name) + '"><button type="button" data-step="1" aria-label="' + esc(texte("mehrMenge") || "mehr") + '">+</button></div>';
    }
    function wahlZeile(label, art, liste) {
      var id = "paket-" + art;
      var optionen = liste.map(function (eintrag) {
        return '<option value="' + esc(eintrag.slug) + '">' + esc(eintrag.name) + "</option>";
      }).join("");
      return '<div class="paket-zeile"><label for="' + id + '">' + esc(label) + '</label><select id="' + id + '" data-' + art + '-art>' + optionen + "</select>" + kleinStepper(art, 0, label) + "</div>";
    }

    var schalter = "";
    var mitSchalter = option.schalter !== false;
    var mitKontakte = option.kontakte !== false;
    if (option.badge === false) {
      schalter = "";
    } else if (!mitSchalter && voll) {
      var nurFest = welt === "miete" ? texte("mieten") : texte("kaufen");
      schalter = '<p class="badge" data-kontext>' + esc(nurFest) + "</p>";
    } else if (beides && voll && !demnaechst) {
      schalter = '<div class="segment" role="group" aria-label="' + esc((texte("mieten") || "") + " " + (texte("kaufen") || "")) + '">'
        + modi.map(function (modus) {
          var name = modus === "miete" ? texte("mieten") : texte("kaufen");
          return '<button type="button" data-modus="' + modus + '" aria-pressed="' + (modus === welt ? "true" : "false") + '">' + esc(name) + "</button>";
        }).join("")
        + "</div>";
    } else if (!beides && voll) {
      var nur = modi[0] === "miete" ? texte("mieten") : texte("kaufen");
      schalter = '<p class="badge">' + esc(nur) + "</p>";
    }
    if (demnaechst) schalter = '<p class="badge">' + esc(texte("demnaechst")) + "</p>" + schalter;

    var zaunSet = option.panel === true && istPaket(produkt);
    var zaunFeld = option.panel === true && produkt.dreissig === true;
    var zaunPanel = zaunSet || zaunFeld;
    var panelArten = zaunFeld ? arten.filter(function (art) { return art.id !== "set"; }) : arten;
    var varianteHtml = "";
    if (zaunSet) {
      varianteHtml = stepper("menge", 1, 1, "Sets", " data-paket-menge");
    } else if (zaunFeld) {
      var zielArt = panelArten[0];
      var feldStepper = zielArt
        ? stepper(zielArt.id, mengen[zielArt.id] || 1, 1, zielArt.name, " data-paket-menge")
        : stepper("menge", 1, 1, texte("menge") || produkt.name || "", " data-paket-menge");
      varianteHtml = '<div class="paket-menge">' + feldStepper + '<button type="button" class="btn btn-line paket-plus30" data-plus30>+30 (1 Ständer)</button></div>';
    } else if (!demnaechst && arten.length && voll) {
      varianteHtml = arten.map(function (art) {
        var start = mengen[art.id] || 0;
        return '<div class="aktion-variante"><p class="aktion-auswahl">' + esc(art.name) + "</p>"
          + (art.hinweis ? '<p class="aktion-hinweis">' + esc(art.hinweis) + "</p>" : "")
          + stepper(art.id, start, 0, art.name) + "</div>";
      }).join("");
    } else if (!demnaechst) {
      var startMenge = einfach ? 1 : (arten.reduce(function (best, art) {
        return (mengen[art.id] || 0) > (mengen[best.id] || 0) ? art : best;
      }, arten[0]) && (mengen[arten[0].id] || 1));
      if (!einfach) {
        var gewaehlt = arten.filter(function (art) { return (mengen[art.id] || 0) > 0; })[0] || arten[0];
        host.setAttribute("data-variante", gewaehlt.id);
        startMenge = mengen[gewaehlt.id] || 1;
        varianteHtml = '<p class="aktion-hinweis">' + esc(gewaehlt.name) + "</p>" + stepper(gewaehlt.id, startMenge, 1, gewaehlt.name);
      } else {
        varianteHtml = '<p class="aktion-hinweis"></p>' + stepper("menge", 1, 1, texte("menge") || produkt.name || "");
      }
    }

    var kontakte = voll && mitKontakte
      ? '<div class="aktion-kontakte"><a class="btn btn-line" data-wa href="' + esc(whatsapp(produkt.name)) + '">' + esc(texte("whatsapp")) + '</a><a class="btn btn-line" data-tel href="' + esc(telefon()) + '">' + esc(texte("anrufen")) + "</a></div>"
      : "";
    var knopf = '<button type="button" class="btn" data-legen' + (option.panel ? ' aria-live="polite"' : "") + ">" + esc(demnaechst ? (texte("anfragen") || label) : label) + "</button>";
    var hauptKlasse = zaunPanel ? "aktion-haupt aktion-haupt--paket" : "aktion-haupt";
    var haupt = option.panel ? '<div class="' + hauptKlasse + '">' + varianteHtml + (zaunPanel ? "" : knopf) + "</div>" : varianteHtml;
    function haken(art, label, an) {
      return '<label class="paket-mit"><input type="checkbox" data-' + art + '-mit' + (an ? " checked" : "") + ' aria-controls="paket-' + art + '-wahl"> '
        + esc(label) + "</label>";
    }
    var zubehoerHtml = zaunPanel
      ? '<div class="paket-optionen">'
        + haken("fuss", "Füße dazulegen", zaunSet)
        + haken("schelle", "Schellen dazulegen", zaunSet)
        + haken("sicht", "Sichtschutz dazulegen", false)
        + "</div>"
        + '<p class="paket-inkl" data-paket-inkl hidden></p>'
        + '<div class="paket-wahl" id="paket-fuss-wahl" data-fuss-wahl' + (zaunSet ? "" : " hidden") + ">"
        + wahlZeile("Füße", "fuss", FUSS_ARTIKEL) + "</div>"
        + '<div class="paket-wahl" id="paket-schelle-wahl" data-schelle-wahl' + (zaunSet ? "" : " hidden") + ">"
        + wahlZeile("Schellen", "schelle", SCHELLEN_ARTIKEL) + "</div>"
        + '<div class="paket-wahl" id="paket-sicht-wahl" data-sicht-wahl hidden>'
        + wahlZeile("Sichtschutz", "sicht", SICHT_ARTIKEL) + "</div>"
      : "";

    var zubehoerAusgelagert = Boolean(option.panel && option.zubehoerZiel);
    if (zubehoerAusgelagert) {
      option.zubehoerZiel.querySelectorAll("[data-panel-zubehoer]").forEach(function (alt) { alt.remove(); });
      option.zubehoerZiel.insertAdjacentHTML("beforeend",
        '<div class="aktion aktion--panel' + (zaunPanel ? " aktion--zaun" : "") + ' panel-aktion-scroll" data-panel-zubehoer>'
        + schalter
        + '<div class="' + hauptKlasse + '">' + varianteHtml + "</div>"
        + '<p class="aktion-meter" data-meter hidden></p>'
        + zubehoerHtml
        + knopf
        + '<p class="aktion-auswahl" data-auswahl hidden></p>'
        + '<p class="aktion-status" data-aktion-status role="status" hidden></p>'
        + kontakte
        + "</div>");
      if (!host.contains(option.zubehoerZiel)) host.innerHTML = "";
    } else {
      host.innerHTML = '<div class="aktion' + (option.panel ? " aktion--panel" : "") + (zaunPanel ? " aktion--zaun" : "") + '">'
        + schalter
        + haupt
        + '<p class="aktion-meter" data-meter hidden></p>'
        + zubehoerHtml
        + (zaunPanel ? knopf : "")
        + '<p class="aktion-auswahl" data-auswahl hidden></p>'
        + '<p class="aktion-status" data-aktion-status role="status" hidden></p>'
        + (option.panel ? "" : knopf)
        + kontakte
        + "</div>";
    }

    function finde(sel) {
      return (option.suchRoot || host).querySelector(sel);
    }
    function findeAlle(sel) {
      return (option.suchRoot || host).querySelectorAll(sel);
    }
    function handMerken(feld) {
      if (!feld.hasAttribute("data-zubehoer")) return;
      feld.dataset.hand = feld.value !== (feld.dataset.auto || "") ? "1" : "";
    }

    function aktuelleMengen() {
      if (demnaechst) return { menge: 1 };
      if (arten.length && voll) {
        var map = {};
        arten.forEach(function (art) {
          var feld = finde('[data-art="' + art.id + '"]');
          map[art.id] = feld ? clamp(feld.value, 0) : 0;
        });
        return map;
      }
      var feldEinfach = finde("input");
      var menge = feldEinfach ? clamp(feldEinfach.value, 1) : 1;
      if (!einfach) {
        var id = host.getAttribute("data-variante");
        var mapKompakt = {};
        arten.forEach(function (art) { mapKompakt[art.id] = art.id === id ? menge : 0; });
        return mapKompakt;
      }
      return { menge: menge };
    }

    function auswahlText() {
      if (demnaechst || !arten.length || !voll || zaunPanel) return "";
      var teile = arten.map(function (art) {
        var feld = finde('[data-art="' + art.id + '"]');
        var n = feld ? clamp(feld.value, 0) : 0;
        return n + " × " + art.name;
      });
      return (texte("ihreAuswahl") || "") + (texte("ihreAuswahl") ? ": " : "") + teile.join(", ");
    }

    function basisMenge() {
      var feld = finde("[data-paket-menge]");
      return feld ? clamp(feld.value, 1) : 1;
    }

    function syncZubehoer() {
      if (!zaunPanel) return;
      var basis = basisMenge();
      [
        ["fuss", autoFuss(basis, zaunSet ? produkt.paket : false)],
        ["schelle", autoSchelle(basis, zaunSet ? produkt.paket : false)],
        ["sicht", autoSicht(basis)],
      ].forEach(function (paar) {
        var select = finde("[data-" + paar[0] + "-art]");
        var input = finde('[data-zubehoer="' + paar[0] + '"]');
        if (!select || !input) return;
        var kasten = input.closest(".stepper");
        var aus = !select.value;
        input.disabled = aus;
        if (kasten) kasten.querySelectorAll("button").forEach(function (knopf) { knopf.disabled = aus; });
        if (aus) {
          input.dataset.hand = "";
          input.dataset.auto = "0";
          if (input.value !== "0") input.value = "0";
          return;
        }
        if (input.dataset.hand === "1") return;
        var naechster = String(Math.min(9999, paar[1]));
        input.dataset.auto = naechster;
        if (input.value !== naechster) input.value = naechster;
      });
    }

    function optionAn(art) {
      var haken = finde("[data-" + art + "-mit]");
      return !!(haken && haken.checked);
    }

    function kurzVon(liste, slug) {
      var art = liste.filter(function (eintrag) { return eintrag.slug === slug; })[0];
      return art ? (art.kurz || art.name || "") : "";
    }

    function inklText() {
      var teile = [];
      [["fuss", FUSS_ARTIKEL], ["schelle", SCHELLEN_ARTIKEL], ["sicht", SICHT_ARTIKEL]].forEach(function (paar) {
        if (!optionAn(paar[0])) return;
        var select = finde("[data-" + paar[0] + "-art]");
        var input = finde('[data-zubehoer="' + paar[0] + '"]');
        if (!select || !input || !select.value) return;
        var menge = clamp(input.value, 0);
        if (menge < 1) return;
        var name = kurzVon(paar[1], select.value);
        if (name) teile.push(menge + "× " + name);
      });
      return teile.length ? "Inkl. " + teile.join(", ") : "";
    }

    function malInkl() {
      var ziel = finde("[data-paket-inkl]");
      if (!ziel) return;
      var text = inklText();
      ziel.hidden = !text;
      ziel.textContent = text;
    }

    function bestaetigungWeg() {
      var knopfEl = finde("[data-legen]");
      if (knopfEl && knopfEl.classList.contains("ist-im-korb")) {
        knopfEl.classList.remove("ist-im-korb");
        knopfEl.textContent = demnaechst ? (texte("anfragen") || label) : label;
      }
      var folge = finde("[data-aktion-folge]");
      if (folge) folge.remove();
    }

    function malenMeter() {
      var ziel = finde("[data-meter]");
      if (!ziel) return;
      var text = zaunSet
        ? setZeile(basisMenge(), produkt.paket)
        : meterText(produkt, aktuelleMengen(), {
          einfach: texte("meterEinfach"),
          felder: texte("felder"),
        });
      ziel.hidden = !text;
      ziel.textContent = text;
      syncZubehoer();
      malInkl();
    }

    var malt = false;
    function malenAuswahl() {
      if (malt) return;
      malt = true;
      try {
        bestaetigungWeg();
        var ziel = finde("[data-auswahl]");
        if (!ziel) return;
        var text = auswahlText();
        ziel.hidden = !text;
        ziel.textContent = text;
        malenMeter();
      } finally {
        malt = false;
      }
    }

    findeAlle(".stepper").forEach(function (kasten) {
      var feld = kasten.querySelector("input");
      var min = parseInt(feld.getAttribute("data-min"), 10);
      if (isNaN(min)) min = 0;
      kasten.querySelectorAll("button").forEach(function (knopf) {
        knopf.addEventListener("click", function () {
          feld.value = String(clamp((parseInt(feld.value, 10) || 0) + (parseInt(knopf.getAttribute("data-step"), 10) || 0), min));
          handMerken(feld);
          malenAuswahl();
        });
      });
      feld.addEventListener("input", function () {
        if (malt) return;
        if (feld.hasAttribute("data-zubehoer")) handMerken(feld);
        if (feld.hasAttribute("data-zubehoer") || feld.hasAttribute("data-paket-menge")) malenAuswahl();
      });
      feld.addEventListener("change", function () {
        feld.value = String(clamp(feld.value, min));
        handMerken(feld);
        malenAuswahl();
      });
    });

    var plus30 = finde("[data-plus30]");
    if (plus30) plus30.addEventListener("click", function () {
      var feld = finde("[data-paket-menge]");
      if (!feld) return;
      var min = parseInt(feld.getAttribute("data-min"), 10);
      if (isNaN(min)) min = 1;
      feld.value = String(clamp(plus30Menge(feld.value), min));
      malenAuswahl();
    });
    ["fuss", "schelle", "sicht"].forEach(function (art) {
      var haken = finde("[data-" + art + "-mit]");
      if (!haken) return;
      haken.addEventListener("change", function () {
        var box = finde("[data-" + art + "-wahl]");
        if (box) box.hidden = !haken.checked;
        malenAuswahl();
      });
    });
    findeAlle("[data-fuss-art], [data-schelle-art], [data-sicht-art]").forEach(function (select) {
      select.addEventListener("change", function () {
        var art = select.hasAttribute("data-fuss-art") ? "fuss" : (select.hasAttribute("data-schelle-art") ? "schelle" : "sicht");
        var input = finde('[data-zubehoer="' + art + '"]');
        if (input && !select.value) input.dataset.hand = "";
        malenAuswahl();
      });
    });

    findeAlle("[data-modus]").forEach(function (knopf) {
      knopf.addEventListener("click", function () {
        welt = knopf.getAttribute("data-modus") === "miete" ? "miete" : "kauf";
        findeAlle("[data-modus]").forEach(function (el) {
          el.setAttribute("aria-pressed", el === knopf ? "true" : "false");
        });
        var wa = finde("[data-wa]");
        if (wa) wa.href = whatsapp(produkt.name);
      });
    });

    malenAuswahl();

    var legen = finde("[data-legen]");
    if (legen) legen.addEventListener("click", function () {
      if (!window.CART || typeof window.CART.putMany !== "function") return;
      function nachbar(slug) {
        var karte = option.katalog;
        if (karte && typeof karte.get === "function") return karte.get(slug) || null;
        return null;
      }
      function extraZeilen() {
        var liste = [];
        [["fuss", FUSS_ARTIKEL], ["schelle", SCHELLEN_ARTIKEL], ["sicht", SICHT_ARTIKEL]].forEach(function (paar) {
          if (!optionAn(paar[0])) return;
          var select = finde("[data-" + paar[0] + "-art]");
          var input = finde('[data-zubehoer="' + paar[0] + '"]');
          if (!select || !input || !select.value) return;
          var art = paar[1].filter(function (eintrag) { return eintrag.slug === select.value; })[0];
          liste.push.apply(liste, zubehoerZeile(nachbar, welt, select.value, art && art.name, clamp(input.value, 0), produkt.korb));
        });
        return liste;
      }
      var zeilen = demnaechst
        ? standardZeilen(Object.assign({}, produkt, { bestellarten: [] }), welt, { menge: 1 })
        : standardZeilen(produkt, welt, aktuelleMengen());
      if (zaunPanel && !demnaechst) zeilen = zeilen.concat(extraZeilen());
      if (!zeilen.length) {
        var leer = finde("[data-aktion-status]");
        leer.hidden = false;
        leer.textContent = texte("mengeWaehlen") || "";
        return;
      }
      window.CART.putMany(zeilen);
      var summe = zeilen.reduce(function (acc, zeile) { return acc + zeile.qty; }, 0);
      var status = finde("[data-aktion-status]");
      var vorlage = texte("hinzugefuegt") || "";
      var alt = finde("[data-aktion-folge]");
      if (alt) alt.remove();
      if (option.panel) {
        status.hidden = true;
        status.textContent = "";
        legen.classList.add("ist-im-korb");
        legen.textContent = texte("imKorb") || "✓ Im Anfragekorb";
      } else {
        status.hidden = false;
        status.textContent = vorlage.replace("{n}", String(summe));
      }
      if (voll) {
        var folge = document.createElement("div");
        folge.className = "aktion-folge";
        folge.setAttribute("data-aktion-folge", "");
        var weiter = document.createElement("button");
        weiter.type = "button";
        weiter.className = "btn btn-line";
        weiter.textContent = texte("weiterStoebern") || "";
        weiter.addEventListener("click", function () {
          if (typeof option.schliessen === "function") option.schliessen();
          else { status.hidden = true; folge.remove(); }
        });
        var ansehen = document.createElement("a");
        ansehen.className = "btn btn-line";
        ansehen.href = anfrageHref();
        var zahl = window.CART.count ? window.CART.count() : zeilen.length;
        ansehen.textContent = (texte("anfrageAnsehen") || "").replace("{n}", String(zahl));
        folge.appendChild(weiter);
        folge.appendChild(ansehen);
        status.insertAdjacentElement("afterend", folge);
      }
      if (typeof option.nachlegen === "function") option.nachlegen(zeilen);
    });
  }

  function karten(raster, produkte, welt, prefix) {
    if (!raster) return;
    raster.querySelectorAll("[data-aktion-host]").forEach(function (host) {
      var slug = host.getAttribute("data-slug");
      var produkt = (produkte || []).filter(function (eintrag) { return eintrag.slug === slug; })[0];
      if (!produkt) return;
      zeichne(host, produkt, { kompakt: true, welt: welt, prefix: prefix });
    });
  }

  function seite() {
    var host = document.querySelector("[data-produkt-aktion]");
    var daten = document.getElementById("produkt-daten");
    if (!host || !daten || host.childElementCount) return;
    var produkt = {};
    try { produkt = JSON.parse(daten.textContent || "{}"); } catch (error) { produkt = {}; }
    var welt = window.SITE_MODE && window.SITE_MODE.welt ? window.SITE_MODE.welt() : "";
    zeichne(host, produkt, { kompakt: false, welt: welt || "kauf" });
  }

  window.AKTION = { zeichne: zeichne, karten: karten, seite: seite };
  seite();
})();
