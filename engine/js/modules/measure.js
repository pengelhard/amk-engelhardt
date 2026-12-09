(function () {
  function tausender(wert) {
    return String(wert).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  function satz(text) {
    return String(text)
      .replace(/Mobilzaun-\s+Palette/g, "Mobilzaun-Palette")
      .replace(/(\d+(?:[.,]\d+)?)(\s*)(mm|kg)\b/gi, function (_treffer, zahl, _leer, einheit) {
        var roh = String(zahl).replace(/\./g, "").replace(",", ".");
        var ganz = roh.indexOf(".") === -1;
        return (ganz ? tausender(roh) : zahl) + " " + einheit.toLowerCase();
      });
  }

  function lauf(wurzel) {
    if (!wurzel || !window.NodeFilter) return;
    var walker = document.createTreeWalker(wurzel, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        var el = node.parentElement;
        if (!el || el.closest("script, style, textarea, input, noscript")) return NodeFilter.FILTER_REJECT;
        if (!/\d+\s*(mm|kg)\b|Mobilzaun-\s+Palette/i.test(node.nodeValue || "")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var knoten = [];
    while (walker.nextNode()) knoten.push(walker.currentNode);
    knoten.forEach(function (node) {
      var neu = satz(node.nodeValue);
      if (neu !== node.nodeValue) node.nodeValue = neu;
    });
  }

  var geplant = false;
  function plan() {
    if (geplant || !document.body) return;
    geplant = true;
    requestAnimationFrame(function () {
      geplant = false;
      lauf(document.body);
    });
  }
  plan();
  if (document.body) new MutationObserver(plan).observe(document.body, { childList: true, subtree: true });
})();
