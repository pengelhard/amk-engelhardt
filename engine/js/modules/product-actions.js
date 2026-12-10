import { artenVon, standardZeilen, startMengen } from "./aktion-kern.mjs";
import { meterText } from "./laufmeter.mjs";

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

    function stepper(artId, wert, min, name) {
      return '<div class="stepper"><button type="button" data-step="-1" aria-label="' + esc(texte("weniger") || "weniger") + '">−</button><input data-art="' + esc(artId) + '" inputmode="numeric" value="' + esc(wert) + '" data-min="' + min + '" aria-label="' + esc(name) + '"><button type="button" data-step="1" aria-label="' + esc(texte("mehrMenge") || "mehr") + '">+</button></div>';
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

    var varianteHtml = "";
    if (!demnaechst && arten.length && voll) {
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
    var knopf = '<button type="button" class="btn" data-legen>' + esc(demnaechst ? (texte("anfragen") || label) : label) + "</button>";
    var haupt = option.panel ? '<div class="aktion-haupt">' + varianteHtml + knopf + "</div>" : varianteHtml;

    host.innerHTML = '<div class="aktion' + (option.panel ? " aktion--panel" : "") + '">'
      + schalter
      + haupt
      + '<p class="aktion-meter" data-meter hidden></p>'
      + '<p class="aktion-auswahl" data-auswahl hidden></p>'
      + '<p class="aktion-status" data-aktion-status role="status" hidden></p>'
      + (option.panel ? "" : knopf)
      + kontakte
      + "</div>";

    function aktuelleMengen() {
      if (demnaechst) return { menge: 1 };
      if (arten.length && voll) {
        var map = {};
        arten.forEach(function (art) {
          var feld = host.querySelector('[data-art="' + art.id + '"]');
          map[art.id] = feld ? clamp(feld.value, 0) : 0;
        });
        return map;
      }
      var feldEinfach = host.querySelector("input");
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
      if (demnaechst || !arten.length || !voll) return "";
      var teile = arten.map(function (art) {
        var feld = host.querySelector('[data-art="' + art.id + '"]');
        var n = feld ? clamp(feld.value, 0) : 0;
        return n + " × " + art.name;
      });
      return (texte("ihreAuswahl") || "") + (texte("ihreAuswahl") ? ": " : "") + teile.join(", ");
    }

    function malenMeter() {
      var ziel = host.querySelector("[data-meter]");
      if (!ziel) return;
      var text = meterText(produkt, aktuelleMengen(), {
        einfach: texte("meterEinfach"),
        felder: texte("felder"),
      });
      ziel.hidden = !text;
      ziel.textContent = text;
    }

    function malenAuswahl() {
      var ziel = host.querySelector("[data-auswahl]");
      if (!ziel) return;
      var text = auswahlText();
      ziel.hidden = !text;
      ziel.textContent = text;
      malenMeter();
    }

    host.querySelectorAll(".stepper").forEach(function (kasten) {
      var feld = kasten.querySelector("input");
      var min = parseInt(feld.getAttribute("data-min"), 10);
      if (isNaN(min)) min = 0;
      kasten.querySelectorAll("button").forEach(function (knopf) {
        knopf.addEventListener("click", function () {
          feld.value = String(clamp((parseInt(feld.value, 10) || 0) + (parseInt(knopf.getAttribute("data-step"), 10) || 0), min));
          malenAuswahl();
        });
      });
      feld.addEventListener("change", function () {
        feld.value = String(clamp(feld.value, min));
        malenAuswahl();
      });
    });

    host.querySelectorAll("[data-modus]").forEach(function (knopf) {
      knopf.addEventListener("click", function () {
        welt = knopf.getAttribute("data-modus") === "miete" ? "miete" : "kauf";
        host.querySelectorAll("[data-modus]").forEach(function (el) {
          el.setAttribute("aria-pressed", el === knopf ? "true" : "false");
        });
        var wa = host.querySelector("[data-wa]");
        if (wa) wa.href = whatsapp(produkt.name);
      });
    });

    malenAuswahl();

    var legen = host.querySelector("[data-legen]");
    if (legen) legen.addEventListener("click", function () {
      if (!window.CART || typeof window.CART.putMany !== "function") return;
      var zeilen = demnaechst
        ? standardZeilen(Object.assign({}, produkt, { bestellarten: [] }), welt, { menge: 1 })
        : standardZeilen(produkt, welt, aktuelleMengen());
      if (!zeilen.length) {
        var leer = host.querySelector("[data-aktion-status]");
        leer.hidden = false;
        leer.textContent = texte("mengeWaehlen") || "";
        return;
      }
      window.CART.putMany(zeilen);
      var summe = zeilen.reduce(function (acc, zeile) { return acc + zeile.qty; }, 0);
      var status = host.querySelector("[data-aktion-status]");
      var vorlage = texte("hinzugefuegt") || "";
      status.hidden = false;
      status.textContent = vorlage.replace("{n}", String(summe));
      var alt = host.querySelector("[data-aktion-folge]");
      if (alt) alt.remove();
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
