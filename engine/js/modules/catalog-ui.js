(function () {
  function pfad() {
    var path = location.pathname || "";
    if (path.slice(-11) === "/index.html") path = path.slice(0, -10);
    if (path.charAt(path.length - 1) !== "/") path += "/";
    return path;
  }

  function weltJetzt() {
    var path = pfad();
    if (/\/mieten\//.test(path)) return "miete";
    if (/\/kaufen\//.test(path)) return "kauf";
    var suche = new URLSearchParams(location.search).get("modus");
    if (suche === "miete" || suche === "kauf") return suche;
    return "";
  }

  function merken(welt) {
    if (welt !== "miete" && welt !== "kauf") return;
    document.documentElement.setAttribute("data-welt", welt);
  }

  var welt = weltJetzt();
  if (welt) merken(welt);
  window.SITE_MODE = { merken: merken, welt: weltJetzt };
})();
