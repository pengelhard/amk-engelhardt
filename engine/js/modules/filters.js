(function () {
  function site() { return window.SITE || {}; }
  function texte(key) { return (site().texte || {})[key] || ""; }

  function sheet() {
    var vorhand = document.querySelector("[data-filter-sheet]");
    if (vorhand) return vorhand;
    var knoten = document.createElement("div");
    knoten.className = "sheet";
    knoten.setAttribute("data-filter-sheet", "");
    knoten.hidden = true;
    knoten.innerHTML = '<button type="button" class="sheet-hinter" data-filter-zu></button><div class="sheet-karte" role="dialog" aria-modal="true"><div class="sheet-kopf"><h2></h2><button type="button" class="btn btn-line" data-filter-zu></button></div><div data-filter-felder></div><div class="sheet-fuss"><button type="button" class="btn" data-filter-anwenden></button></div></div>';
    knoten.querySelector("h2").textContent = texte("filter");
    knoten.querySelectorAll("[data-filter-zu]").forEach(function (knopf) {
      knopf.textContent = knopf.classList.contains("btn") ? texte("filterZu") : "";
      knopf.setAttribute("aria-label", texte("filterZu"));
    });
    knoten.querySelector("[data-filter-anwenden]").textContent = texte("filterAnwenden") || texte("filter");
    document.body.appendChild(knoten);
    return knoten;
  }

  function pills(name, werte, aktiv) {
    return werte.map(function (wert) {
      var an = aktiv.indexOf(wert) >= 0 ? "true" : "false";
      return '<button type="button" class="pill" data-facet="' + name + '" data-wert="' + wert + '" aria-pressed="' + an + '">' + wert + " m</button>";
    }).join("");
  }

  function oeffne(facetten, stand, onApply) {
    var knoten = sheet();
    var felder = knoten.querySelector("[data-filter-felder]");
    var html = "";
    if ((facetten.laenge || []).length) {
      html += "<p>" + texte("laenge") + '</p><div class="filter-pills">' + pills("l", facetten.laenge, stand.l) + "</div>";
    }
    if ((facetten.hoehe || []).length) {
      html += "<p>" + texte("hoehe") + '</p><div class="filter-pills">' + pills("h", facetten.hoehe, stand.h) + "</div>";
    }
    felder.innerHTML = html;
    knoten.hidden = false;
    var erster = knoten.querySelector(".pill, [data-filter-zu].btn");
    if (erster) erster.focus();
    function zu() { knoten.hidden = true; }
    knoten.querySelectorAll("[data-filter-zu]").forEach(function (knopf) {
      knopf.onclick = zu;
    });
    knoten.querySelector("[data-filter-anwenden]").onclick = function () {
      var neu = { l: [], h: [] };
      knoten.querySelectorAll(".pill[aria-pressed='true']").forEach(function (pill) {
        neu[pill.getAttribute("data-facet")].push(pill.getAttribute("data-wert"));
      });
      zu();
      onApply(neu);
    };
    felder.onclick = function (event) {
      var pill = event.target.closest(".pill");
      if (!pill) return;
      pill.setAttribute("aria-pressed", pill.getAttribute("aria-pressed") === "true" ? "false" : "true");
    };
    knoten.onkeydown = function (event) {
      if (event.key === "Escape") zu();
    };
  }

  window.KATALOG_FILTER = { oeffne: oeffne };
})();
