export function artenVon(produkt) {
  const liste = produkt && Array.isArray(produkt.bestellarten) ? produkt.bestellarten : [];
  return liste.filter((art) => art && art.id && art.name);
}

export function startMengen(produkt) {
  const mengen = {};
  artenVon(produkt).forEach((art) => {
    const zahl = Number(art.standard);
    mengen[art.id] = Number.isFinite(zahl) && zahl > 0 ? Math.min(9999, Math.round(zahl)) : 0;
  });
  return mengen;
}

export function standardZeilen(produkt, welt, mengen) {
  const arten = artenVon(produkt);
  const modus = welt === "miete" ? "miete" : "kauf";
  const bild = (produkt && (produkt.bild || (produkt.bilder && produkt.bilder[0] && (produkt.bilder[0].src || produkt.bilder[0].pfad)))) || "";
  const kat = (produkt && (produkt.kat || produkt.korb)) || "";
  if (!arten.length) {
    const qty = mengen && Number(mengen.menge) > 0 ? Math.min(9999, Math.round(Number(mengen.menge))) : 1;
    return [{
      id: `${modus}:${produkt.slug}`,
      slug: produkt.slug,
      welt: modus,
      name: produkt.name || produkt.slug,
      qty,
      bild,
      kat,
      einheit: "stk",
    }];
  }
  return arten.map((art) => {
    const roh = mengen && Object.prototype.hasOwnProperty.call(mengen, art.id) ? Number(mengen[art.id]) : Number(art.standard) || 0;
    const qty = Number.isFinite(roh) && roh > 0 ? Math.min(9999, Math.round(roh)) : 0;
    return {
      id: `${modus}:${produkt.slug}:${art.id}`,
      slug: produkt.slug,
      welt: modus,
      variante: String(art.id),
      name: `${produkt.name || produkt.slug} · ${art.name}`,
      qty,
      bild,
      kat,
      einheit: art.einheit === "felder" || art.einheit === "m" ? art.einheit : "stk",
    };
  }).filter((zeile) => zeile.qty > 0);
}
