function esc(wert) {
  return String(wert ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const ICON_PHONE = '<svg viewBox="0 0 24 24" aria-hidden="true" width="22" height="22"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" d="M8 3.8h3.1l1.1 3.7-1.9 1.1a10.2 10.2 0 0 0 4.9 4.9l1.1-1.9 3.7 1.1V16a2 2 0 0 1-2.1 2A14.2 14.2 0 0 1 6 6.1 2 2 0 0 1 8 3.8z"/></svg>';
const ICON_WA = '<svg viewBox="0 0 24 24" aria-hidden="true" width="22" height="22"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M5 18.5 6.2 15A7.2 7.2 0 1 1 8.5 18L5 18.5z"/></svg>';
const ICON_DOC = '<svg viewBox="0 0 24 24" aria-hidden="true" width="22" height="22"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" d="M6.2 7h14.2l-1.4 8.2H8.1z"/><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" d="M6.2 7 5.2 4H2.5"/><circle cx="9.2" cy="19.2" r="1.35" fill="currentColor"/><circle cx="17.2" cy="19.2" r="1.35" fill="currentColor"/></svg>';
const ICON_MENU = '<svg viewBox="0 0 24 24" aria-hidden="true" width="24" height="24"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M4 7h16M4 12h16M4 17h16"/></svg>';
const ICON_CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true" width="22" height="22"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M6 6l12 12M18 6 6 18"/></svg>';
const ICON_SEARCH = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.25" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.2 15.2 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

function an(aktiv, key) {
  return aktiv === key ? ' aria-current="page"' : "";
}

function link(prefix, href, label, key, aktiv) {
  const ziel = href ? `${prefix}${href}` : (prefix || "./");
  return `<li><a href="${esc(ziel)}"${an(aktiv, key)}>${esc(label)}</a></li>`;
}

export function navigationsZiele(site) {
  const modul = site.modul || {};
  const texte = site.texte || {};
  const ziele = [];
  if (modul.mieten !== false) ziele.push({ href: "mieten/", label: texte.mieten, key: "mieten" });
  if (modul.kaufen !== false) ziele.push({ href: "kaufen/", label: texte.kaufen, key: "kaufen" });
  if (modul.aktuelles !== false) ziele.push({ href: "aktuelles/", label: texte.aktuelles, key: "aktuelles" });
  ziele.push({ href: "service/", label: texte.leistungen, key: "service" });
  ziele.push({ href: "kontakt/", label: texte.kontakt, key: "kontakt" });
  return ziele;
}

export function shellHtml({ prefix = "", site, aktiv = "", cssHref = "" }) {
  const texte = site.texte || {};
  const modul = site.modul || {};
  const anschrift = site.anschrift || {};
  const telefon = site.telefon || {};
  const ziele = navigationsZiele(site);
  const home = prefix || "./";
  const suche = modul.suche !== false;
  const korb = modul.anfragekorb !== false;
  const anfrage = korb
    ? `<a class="inquiry" href="${esc(prefix)}anfrage/" aria-label="${esc(texte.anfrageLeer)}">${ICON_DOC}<span>${esc(texte.anfrage)}</span><span class="inquiry-count" data-wunsch-count data-empty="true" aria-live="polite">0</span></a>`
    : "";
  const kopfSuche = suche
    ? `<div class="kopf-suche"><button type="button" class="suche-auf" aria-expanded="false" aria-controls="suche-feld" aria-label="${esc(texte.suche)}">${ICON_SEARCH}</button><form class="kopf-suche-feld" id="suche-feld" role="search" hidden><label class="suche-label" for="suche-eingabe">${esc(texte.artikelSuchen)}</label><input id="suche-eingabe" type="text" inputmode="search" name="q" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="suche-vorschlaege" autocomplete="off" enterkeyhint="search" placeholder="${esc(texte.platzhalterSuche)}"><button type="button" class="suche-zu" aria-label="${esc(texte.sucheSchliessen)}">×</button><ul id="suche-vorschlaege" role="listbox" hidden></ul></form></div>`
    : "";
  const telefonLink = telefon.tel
    ? `<a class="kopf-telefon" href="${esc(`tel:${telefon.tel}`)}" aria-label="${esc(texte.anrufen)} ${esc(telefon.anzeige || "")}">${ICON_PHONE}<span class="kopf-nr">${esc(telefon.anzeige || "")}</span></a>`
    : "";
  const wa = site.whatsappUrl
    ? `<a class="kopf-wa" href="${esc(site.whatsappUrl)}" target="_blank" rel="noopener noreferrer">${ICON_WA}<span>${esc(texte.whatsapp)}</span></a>`
    : "";
  const seitenLinks = [
    modul.mieten !== false ? link(prefix, "mieten/", texte.mieten, "mieten", aktiv) : "",
    modul.kaufen !== false ? link(prefix, "kaufen/", texte.kaufen, "kaufen", aktiv) : "",
    modul.aktuelles !== false ? link(prefix, "aktuelles/", texte.aktuellesKurz || texte.aktuelles, "aktuelles", aktiv) : "",
    link(prefix, "kontakt/", texte.kontakt, "kontakt", aktiv),
    korb ? link(prefix, "anfrage/", texte.anfrage, "anfrage", aktiv) : "",
    link(prefix, "service/", texte.leistungen, "service", aktiv),
    link(prefix, "ueber-uns/", texte.ueber, "ueber", aktiv),
  ].filter(Boolean).join("\n");
  const rechtLinks = [
    link(prefix, "impressum/", texte.impressum, "impressum", aktiv),
    link(prefix, "datenschutz/", texte.datenschutz, "datenschutz", aktiv),
  ].join("\n");
  const kopf = `<div class="top">
    <header class="site-header">
      <div class="wrap header-bar">
        <a class="brand" href="${esc(home)}"><img src="${esc(prefix)}${esc(site.logo || "assets/logo.png")}" width="401" height="120" alt="${esc(site.logoAlt || site.name || "")}"></a>
        <nav id="nav" class="nav" aria-label="Hauptnavigation"><ul>
          ${ziele.map((ziel) => link(prefix, ziel.href, ziel.label, ziel.key, aktiv)).join("\n")}
        </ul></nav>
        ${telefonLink}
        ${wa}
        ${kopfSuche}
        ${anfrage}
        <button type="button" class="nav-toggle" aria-expanded="false" aria-controls="menue" aria-label="${esc(texte.menuOeffnen)}">${ICON_MENU}</button>
      </div>
    </header>
  </div>`;
  const tabWa = site.whatsappUrl
    ? `<a class="tab-wa" href="${esc(site.whatsappUrl)}" target="_blank" rel="noopener noreferrer">${ICON_WA}<span>${esc(texte.whatsapp)}</span></a>`
    : "";
  const tabTel = telefon.tel
    ? `<a href="${esc(`tel:${telefon.tel}`)}">${ICON_PHONE}<span>${esc(texte.anrufen)}</span></a>`
    : "";
  const fuss = `<footer class="site-footer">
    <div class="wrap">
      <div class="footer-firma">
        <p class="footer-name">${esc(site.name || "")}</p>
        <p>${esc(anschrift.strasse || "")}<br>${esc(anschrift.plz || "")} ${esc(anschrift.ort || "")}</p>
        <p>${esc(site.oeffnungszeit || "")}</p>
        <p class="footer-kontakt">${telefon.tel ? `<a href="${esc(`tel:${telefon.tel}`)}">${esc(telefon.anzeige || "")}</a><br>` : ""}${site.email ? `<a href="${esc(`mailto:${site.email}`)}">${esc(site.email)}</a>` : ""}</p>
      </div>
      <nav class="footer-seiten" aria-label="${esc(texte.angebot || "Angebot")}">
        <h2>${esc(texte.angebot)}</h2>
        <ul class="footer-links">
          ${seitenLinks}
        </ul>
      </nav>
      <nav class="footer-recht" aria-label="${esc(texte.recht || "Recht")}">
        <h2>${esc(texte.recht || "Recht")}</h2>
        <ul class="footer-recht-links">
          ${rechtLinks}
        </ul>
      </nav>
    </div>
  </footer>
  <nav class="tabbar" aria-label="Schnellnavigation">
    ${tabWa}
    ${tabTel}
    ${anfrage}
    <button type="button" class="tab-menu nav-toggle" aria-expanded="false" aria-controls="menue" aria-label="${esc(texte.menuOeffnen)}">${ICON_MENU}<span>${esc(texte.menu)}</span></button>
  </nav>
  <div class="menu" id="menue" aria-hidden="true">
    <button type="button" class="menu-backdrop" data-menu-close tabindex="-1" aria-label="${esc(texte.menuSchliessen)}"></button>
    <div class="menu-panel" role="dialog" aria-modal="true" aria-labelledby="menue-titel">
      <div class="menu-bar">
        <p class="menu-title" id="menue-titel">${esc(texte.menu)}</p>
        <button type="button" class="menu-close" data-menu-close aria-label="${esc(texte.menuSchliessen)}">${ICON_CLOSE}</button>
      </div>
      <nav class="menu-nav" aria-label="Seiten"><ul>
        ${link(prefix, "", texte.start, "start", aktiv)}
        ${ziele.map((ziel) => link(prefix, ziel.href, ziel.label, ziel.key, aktiv)).join("\n")}
      </ul></nav>
      <div class="menu-actions">
        ${telefon.tel ? `<a class="btn btn-line" href="${esc(`tel:${telefon.tel}`)}">${esc(texte.anrufen)}</a>` : ""}
        ${korb ? `<a class="btn menu-korb" href="${esc(prefix)}anfrage/">${esc(texte.anfrageStart)}<span class="inquiry-count menu-korb-zahl" data-wunsch-count data-empty="true">0</span></a>` : ""}
      </div>
    </div>
  </div>`;
  return { kopf, fuss, cssHref };
}

export function jsonLd(site) {
  const anschrift = site.anschrift || {};
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: site.name || "",
    address: {
      "@type": "PostalAddress",
      streetAddress: anschrift.strasse || "",
      postalCode: anschrift.plz || "",
      addressLocality: anschrift.ort || "",
      addressCountry: anschrift.land || "",
    },
    telephone: (site.telefon || {}).tel || "",
    email: site.email || "",
    url: site.basisUrl || "",
  };
}
