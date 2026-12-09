(function () {
  var FELD = 3.5;
  var forms = document.querySelectorAll("[data-bauzaun-rechner]");
  if (!forms.length) return;

  function zahl(feld) {
    var value = Number(String(feld.value || "").replace(",", "."));
    if (!value || value < 0) return 0;
    return value;
  }

  function rechne(form) {
    var meter = zahl(form.querySelector("[data-rechner-meter]"));
    var tore = Math.round(zahl(form.querySelector("[data-rechner-tore]")));
    var out = form.querySelector("[data-rechner-ergebnis]");
    if (!out) return null;
    if (!meter) {
      out.textContent = "Bitte eine Länge über 0 m eintragen.";
      return null;
    }
    var felder = Math.ceil(meter / FELD - 1e-9);
    var fuesse = felder + 1;
    var schellen = felder;
    var meterText = String(meter).replace(".", ",");
    var torText = tore === 1 ? "1 Tor" : tore + " Tore";
    out.textContent = felder + " Felder · " + fuesse + " Füße · " + schellen +
      (schellen === 1 ? " Schelle" : " Schellen") +
      (tore ? " · " + torText : "") +
      ". Für " + meterText + " m, Feldlänge " + String(FELD).replace(".", ",") + " m.";
    return { felder: felder, fuesse: fuesse, schellen: schellen, tore: tore };
  }

  function uebernehmen(werte) {
    if (!werte || !window.AMK_WUNSCH || typeof window.AMK_WUNSCH.add !== "function") return;
    var zeilen = [
      { id: "miete:bauzaun-10075", name: "Bauzaun Profi 3,5 × 2,0 m", qty: werte.felder, kat: "bauzaun" },
      { id: "miete:bauzaun-10075:auto:fuss-10006", name: "Kunststofffuß", qty: werte.fuesse, kat: "bauzaun" },
      { id: "miete:bauzaun-10075:auto:zubehoer-10002-1", name: "Verbindungsschelle", qty: werte.schellen, kat: "bauzaun" }
    ];
    if (werte.tore) zeilen.push({ id: "miete:tor-10028", name: "Tor", qty: werte.tore, kat: "bauzaun" });
    window.AMK_WUNSCH.add(zeilen);
  }

  forms.forEach(function (form) {
    form.addEventListener("input", function () { rechne(form); });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var werte = rechne(form);
      if (event.submitter && event.submitter.hasAttribute("data-rechner-korb")) uebernehmen(werte);
    });
    rechne(form);
  });
})();
