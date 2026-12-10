export function slugAusPfad(pathname) {
  const treffer = String(pathname || "").match(/\/produkt\/([^/]+)\/?$/);
  if (!treffer) return "";
  try {
    return decodeURIComponent(treffer[1]);
  } catch (error) {
    return treffer[1];
  }
}

export function produktPfad(slug, prefix) {
  const basis = String(prefix || "/");
  const stamm = basis.endsWith("/") ? basis : `${basis}/`;
  return `${stamm}produkt/${encodeURIComponent(slug)}/`;
}

export function aktionOeffnen(aktuell, slug, prefix) {
  const katalogUrl = aktuell && aktuell.offen ? aktuell.katalogUrl : (aktuell && aktuell.url) || "";
  return {
    historie: aktuell && aktuell.offen ? "replace" : "push",
    url: produktPfad(slug, prefix),
    katalogUrl,
    offen: true,
    slug,
    fokus: (aktuell && aktuell.fokus) || null,
  };
}

export function aktionPop(aktuell) {
  return {
    offen: false,
    url: (aktuell && aktuell.katalogUrl) || "",
    fokus: (aktuell && aktuell.fokus) || null,
  };
}

export const WISCH_GALERIE = ".produkt-panel-buehne, .produkt-panel-galerie, .galerie-pfeil";
export const WISCH_BEDIENUNG = "input, select, textarea, button, label, a";

export function wischRichtung(dx, dy) {
  const x = Number(dx) || 0;
  const y = Number(dy) || 0;
  if (Math.abs(x) < 60) return 0;
  if (!(Math.abs(x) > 1.5 * Math.abs(y))) return 0;
  return x < 0 ? 1 : -1;
}

export function wischZielErlaubt(el, listeLaenge) {
  if (!(Number(listeLaenge) > 1) || !el || typeof el.closest !== "function") return false;
  if (el.closest(WISCH_GALERIE) || el.closest(WISCH_BEDIENUNG)) return false;
  return true;
}

export function naechsterSlug(liste, slug, richtung) {
  const index = Array.isArray(liste) ? liste.indexOf(slug) : -1;
  if (index < 0) return slug;
  const ziel = index + richtung;
  if (ziel < 0 || ziel >= liste.length) return slug;
  return liste[ziel];
}

export function navigationsSlugs(hrefs, basis, bekannt) {
  const slugs = [];
  const basisUrl = basis || "https://example.test/";
  for (const href of hrefs || []) {
    let slug = "";
    try {
      slug = slugAusPfad(new URL(String(href || ""), basisUrl).pathname);
    } catch (error) {
      slug = "";
    }
    if (!slug || slugs.includes(slug)) continue;
    if (bekannt && typeof bekannt.has === "function" && !bekannt.has(slug)) continue;
    slugs.push(slug);
  }
  return slugs;
}
