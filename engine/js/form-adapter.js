(function () {
  function site() {
    return window.SITE || {};
  }

  function texte(key) {
    var map = site().texte || {};
    return map[key] || "";
  }

  function formular() {
    return site().formular || {};
  }

  function offen(href, status, text) {
    if (status) {
      status.classList.remove("is-error");
      status.textContent = text || texte("mailOeffnet");
    }
    if (href) window.location.href = href;
  }

  function sende(opts) {
    var status = opts && opts.status;
    var art = String((opts && opts.typ) || formular().typ || "mailto");
    if (status) status.classList.remove("is-error");
    if (opts && opts.honeypot) {
      if (opts.thanks) window.location.href = opts.thanks;
      return;
    }
    if (art === "api" || art === "webhook") {
      var ziel = (opts && opts.endpoint) || formular().ziel || "";
      if (ziel && !/^mailto:/i.test(ziel)) {
        if (status) status.textContent = texte("wirdGesendet");
        fetch(ziel, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            subject: opts.subject,
            name: opts.name,
            email: opts.email,
            message: opts.message
          })
        }).then(function (response) {
          return response.json().catch(function () { return {}; }).then(function (data) {
            if (!response.ok || data.success === false) throw new Error("send");
            if (typeof opts.onSuccess === "function") opts.onSuccess();
            if (opts.thanks) window.location.href = opts.thanks;
          });
        }).catch(function () {
          if (status) status.classList.add("is-error");
          offen(opts.mailto, status, texte("versandFehler"));
        });
        return;
      }
    }
    offen(opts && opts.mailto, status, texte("mailOeffnet"));
  }

  window.FORM_ADAPTER = { send: sende };
})();
