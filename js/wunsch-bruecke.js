(function () {
  var quelle = window.SITE || {};
  var texte = quelle.texte || {};

  function wert(key) {
    return texte[key] || "";
  }

  Object.defineProperty(window, "SITE_MODUS", {
    configurable: true,
    get: function () { return window.AMK_MODUS; },
    set: function (next) { window.AMK_MODUS = next; }
  });

  window.AMK_WUNSCH = window.CART;
  window.AMK_FORMULAR = window.FORM_ADAPTER;
  window.AMK_DESIGN = window.SITE_MODE;
  window.AMK_HAUPTNAV = window.SITE_NAV;

  document.querySelectorAll("form.order button.btn").forEach(function (knopf) {
    var text = knopf.textContent.replace(/\s+/g, " ").trim();
    if (text === wert("korbEins") || text === wert("korbZwei")) knopf.textContent = wert("angebotAnfordern");
  });
})();
