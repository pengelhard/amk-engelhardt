(function () {
  function site() { return window.SITE || {}; }
  function texte(key) { return (site().texte || {})[key] || ""; }
  function konfig() { return (site().taxonomie || {}).rechner || null; }

  function zahl(feld) {
    var value = Number(String(feld && feld.value || "").replace(",", "."));
    if (!value || value < 0) return 0;
    return value;
  }

  function nText(n, eins, mehr) {
    return n + " " + (n === 1 ? texte(eins) : texte(mehr));
  }

  function rechne(meter, tore) {
    var plan = konfig();
    if (!plan) return null;
    if (!meter) return { leer: true };
    var felder = Math.ceil(meter / Number(plan.feldLaenge) - 1e-9);
    if (felder > Number(plan.maxFelder || 0)) return { grenze: true, felder: felder };
    return {
      felder: felder,
      fuesse: felder + 1,
      schellen: felder,
      tore: Math.round(tore),
      meter: meter
    };
  }

  function satz(werte) {
    var plan = konfig();
    if (!werte) return "";
    if (werte.leer) return texte("rechnerLeer");
    if (werte.grenze) return texte("rechnerGrenze");
    var teile = [
      nText(werte.felder, "feld", "felder"),
      nText(werte.fuesse, "fuss", "fuesse"),
      nText(werte.schellen, "schelle", "schellen")
    ];
    if (werte.tore) teile.push(nText(werte.tore, "tor", "tore"));
    var meterText = String(werte.meter).replace(".", ",");
    var feld = String(plan.feldLaenge).replace(".", ",");
    return teile.join(" · ") + ". " + texte("fuer") + " " + meterText + " m, " + texte("feldlaenge") + " " + feld + " m.";
  }

  function menge(rolle, werte) {
    if (rolle === "feld") return werte.felder;
    if (rolle === "fuss") return werte.fuesse;
    if (rolle === "schelle") return werte.schellen;
    if (rolle === "tor") return werte.tore;
    return 0;
  }

  function uebernehmen(werte, welt) {
    var plan = konfig();
    if (!werte || werte.leer || werte.grenze || !plan || !window.CART) return;
    var zeilen = [];
    (plan.zeilen || []).forEach(function (zeile) {
      var qty = menge(zeile.rolle, werte);
      if (!qty) return;
      zeilen.push({
        id: welt + ":" + zeile.slug,
        name: zeile.name,
        qty: qty,
        kat: plan.korb || ""
      });
    });
    if (zeilen.length) window.CART.add(zeilen);
  }

  function bind(form, welt) {
    if (!form || form.getAttribute("data-helfer-bereit")) return;
    form.setAttribute("data-helfer-bereit", "1");
    var aus = form.querySelector("[data-rechner-ergebnis]");
    function malen() {
      if (aus) aus.textContent = satz(rechne(zahl(form.querySelector("[data-rechner-meter]")), zahl(form.querySelector("[data-rechner-tore]"))));
    }
    form.addEventListener("input", malen);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var werte = rechne(zahl(form.querySelector("[data-rechner-meter]")), zahl(form.querySelector("[data-rechner-tore]")));
      if (aus) aus.textContent = satz(werte);
      if (event.submitter && event.submitter.hasAttribute("data-rechner-korb")) uebernehmen(werte, welt || "miete");
    });
    malen();
  }

  function zeichne(knoten, welt) {
    var plan = konfig();
    if (!knoten || !plan) return;
    knoten.hidden = false;
    knoten.innerHTML = '<h2>' + texte("rechnerTitel") + '</h2><form data-helfer-form><label>' + texte("rechnerMeter") + ' <input data-rechner-meter inputmode="decimal" value="3,5" aria-describedby="rechner-aus"></label><label>' + texte("rechnerTore") + ' <input data-rechner-tore inputmode="numeric" value="0"></label><p id="rechner-aus" data-rechner-ergebnis></p><button class="btn" type="submit" data-rechner-korb>' + texte("rechnerUebernehmen") + "</button></form>";
    bind(knoten.querySelector("form"), welt);
  }

  document.querySelectorAll("[data-helfer]").forEach(function (knoten) {
    var form = knoten.matches && knoten.matches("form") ? knoten : knoten.querySelector("form");
    if (form) bind(form, document.documentElement.getAttribute("data-welt") || "miete");
  });

  window.RECHNER = { zeichne: zeichne, rechne: rechne, satz: satz };
})();
