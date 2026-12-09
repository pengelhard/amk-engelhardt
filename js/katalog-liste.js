(function () {
  var SCHRITT = 12;

  function kacheln(root) {
    return Array.prototype.slice.call(root.querySelectorAll(":scope > .tile, :scope > article, :scope > .kauf-produkt"));
  }

  function mass(text, achse) {
    var treffer = String(text || "").match(/(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)/);
    if (!treffer) return "";
    return (achse === "hoehe" ? treffer[2] : treffer[1]).replace(".", ",");
  }

  function werte() {
    var bar = document.querySelector(".katalog-filter");
    if (!bar) return { laenge: "", hoehe: "" };
    return {
      laenge: bar.querySelector('[data-filter="laenge"]').value,
      hoehe: bar.querySelector('[data-filter="hoehe"]').value
    };
  }

  function passt(karte, filter) {
    if (filter.laenge && mass(karte.textContent, "laenge") !== filter.laenge) return false;
    if (filter.hoehe && mass(karte.textContent, "hoehe") !== filter.hoehe) return false;
    return true;
  }

  function portion(liste) {
    var filter = werte();
    var alle = kacheln(liste);
    if (alle.length <= SCHRITT && !filter.laenge && !filter.hoehe) return;
    var treffer = alle.filter(function (karte) { return passt(karte, filter); });
    var grenze = Number(liste.dataset.zeige || SCHRITT);
    alle.forEach(function (karte) {
      var index = treffer.indexOf(karte);
      karte.hidden = index < 0 || index >= grenze;
    });
    var knopf = liste.nextElementSibling && liste.nextElementSibling.classList.contains("mehr-laden")
      ? liste.nextElementSibling
      : null;
    if (treffer.length <= grenze) {
      if (knopf) knopf.hidden = true;
      return;
    }
    if (!knopf) {
      knopf = document.createElement("button");
      knopf.type = "button";
      knopf.className = "btn mehr-laden";
      liste.insertAdjacentElement("afterend", knopf);
      knopf.addEventListener("click", function () {
        liste.dataset.zeige = String(Number(liste.dataset.zeige || SCHRITT) + SCHRITT);
        portion(liste);
      });
    }
    knopf.hidden = false;
    knopf.textContent = "Mehr laden (" + (treffer.length - grenze) + ")";
  }

  function filterLeiste() {
    if (document.querySelector(".katalog-filter")) return;
    var ziel = document.getElementById("kauf-liste") || document.querySelector(".kauf-board .tiles");
    if (!ziel || !kacheln(ziel).length && !document.querySelector(".tiles .tile")) return;
    var laengen = {};
    var hoehen = {};
    document.querySelectorAll(".tiles > .tile, .tiles > article, #kauf-liste > article, #kauf-liste > .tile").forEach(function (karte) {
      var lang = mass(karte.textContent, "laenge");
      var hoch = mass(karte.textContent, "hoehe");
      if (lang) laengen[lang] = true;
      if (hoch) hoehen[hoch] = true;
    });
    if (!Object.keys(laengen).length && !Object.keys(hoehen).length) return;
    var bar = document.createElement("div");
    bar.className = "katalog-filter";
    function select(name, label, werteMap) {
      var wrap = document.createElement("label");
      wrap.appendChild(document.createTextNode(label + " "));
      var feld = document.createElement("select");
      feld.setAttribute("data-filter", name);
      var alle = document.createElement("option");
      alle.value = "";
      alle.textContent = "Alle";
      feld.appendChild(alle);
      Object.keys(werteMap).sort().forEach(function (wert) {
        var option = document.createElement("option");
        option.value = wert;
        option.textContent = wert + " m";
        feld.appendChild(option);
      });
      wrap.appendChild(feld);
      bar.appendChild(wrap);
    }
    select("laenge", "Länge", laengen);
    select("hoehe", "Höhe", hoehen);
    ziel.parentNode.insertBefore(bar, ziel);
    bar.addEventListener("change", function () {
      document.querySelectorAll(".tiles, #kauf-liste").forEach(function (liste) {
        delete liste.dataset.zeige;
        portion(liste);
      });
    });
  }

  function start() {
    filterLeiste();
    document.querySelectorAll(".tiles, #kauf-liste").forEach(portion);
  }

  if (document.readyState === "complete") start();
  else window.addEventListener("load", start);
})();
