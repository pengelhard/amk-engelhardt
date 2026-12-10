function weltVon(item) {
  if (item && (item.welt === "miete" || item.welt === "kauf")) return item.welt;
  return String((item && item.id) || "").indexOf("miete:") === 0 ? "miete" : "kauf";
}

function slugVon(item) {
  if (item && item.slug) return item.slug;
  const teile = String((item && item.id) || "").split(":");
  return teile[1] || "";
}

function meterKurz(wert) {
  const rund = Math.round(Number(wert) * 10) / 10;
  if (!Number.isFinite(rund) || rund <= 0) return "";
  if (Math.abs(rund - Math.round(rund)) < 0.001) return String(Math.round(rund));
  return rund.toFixed(1).replace(".", ",");
}

export function datumKurz(iso) {
  const treffer = String(iso || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!treffer) return String(iso || "").trim();
  return `${treffer[3]}.${treffer[2]}.${treffer[1]}`;
}

export function zeitraumKurz(von, bis) {
  const start = datumKurz(von);
  const ende = datumKurz(bis);
  if (start && ende) {
    const jahr = String(bis || "").slice(0, 4);
    if (jahr && String(von || "").startsWith(jahr) && start.endsWith(`.${jahr}`)) {
      return `${start.slice(0, -4)} – ${ende}`;
    }
    return `${start} – ${ende}`;
  }
  return start || ende;
}

function klammer(item, laengen, dreissig) {
  const slug = slugVon(item);
  const feld = Number(laengen && laengen[slug]);
  const menge = Math.max(0, Math.round(Number(item && item.qty) || 0));
  if (!feld || !menge) return "";
  const meter = meterKurz(menge * feld);
  if (!meter) return "";
  if (dreissig && dreissig[slug] && menge >= 30) {
    const staender = Math.floor(menge / 30);
    const rest = menge % 30;
    if (!rest) return `${meter} m, inkl. Ständer`;
    const extra = rest === 1 ? "1 Feld" : `${rest} Felder`;
    return `${meter} m, ${staender} × Ständer + ${extra}`;
  }
  return `${meter} m`;
}

function zeile(name) {
  return String(name || "").trim();
}

export const ANFRAGE_THEMEN = {
  vde: {
    label: "VDE-zertifizierte Bauzäune",
    betreff: "Anfrage: VDE-zertifizierte Bauzäune",
    platzhalter: "Gewünschte Menge, Mietzeitraum oder Fragen zu VDE-zertifizierten Bauzäunen …",
  },
};

export function themaVon(wert) {
  const id = String(wert || "").trim().toLowerCase();
  const eintrag = ANFRAGE_THEMEN[id];
  if (!eintrag) return null;
  return { id, label: eintrag.label, betreff: eintrag.betreff, platzhalter: eintrag.platzhalter };
}

export function anfrageBetreff(basis, thema) {
  const gewaehlt = themaVon(thema) || (thema && thema.betreff ? thema : null);
  if (gewaehlt && gewaehlt.betreff) return gewaehlt.betreff;
  const text = String(basis || "").trim();
  return text || "Anfrage";
}

/** Kurze WhatsApp-Anfrage. Nur Zeilen mit Inhalt. */
export function anfrageWaText({ items, meta, laengen, dreissig, thema } = {}) {
  const liste = Array.isArray(items) ? items : [];
  const daten = meta || {};
  const hatMiete = liste.some((item) => weltVon(item) === "miete");
  const hatKauf = liste.some((item) => weltVon(item) !== "miete");
  const themaText = String((themaVon(thema) || {}).label || thema || "").trim();
  const titel = !liste.length
    ? "Freitext"
    : (hatMiete && hatKauf ? "Mieten & Kaufen" : (hatMiete ? "Mieten" : "Kaufen"));
  const zeilen = [`*Anfrage AMK – ${titel}*`];
  if (themaText) zeilen.push("", `Thema: ${themaText}`);
  if (liste.length) zeilen.push("");
  liste.forEach((item) => {
    const extra = klammer(item, laengen, dreissig);
    zeilen.push(`• ${item.qty}× ${item.name || slugVon(item)}${extra ? ` (${extra})` : ""}`);
  });
  if (liste.length) zeilen.push("");
  else if (zeilen[zeilen.length - 1] !== "") zeilen.push("");
  if (hatMiete) {
    const zeit = zeitraumKurz(daten.von, daten.bis);
    if (zeit) zeilen.push(`Zeitraum: ${zeit}`);
  }
  const abholung = daten.leistung === "abholung";
  let uebergabe = abholung ? "Selbstabholung" : (daten.leistung === "nur" ? "Nur Lieferung" : "Lieferung");
  if (!abholung) {
    const ort = [zeile(daten.plz), zeile(daten.ort)].filter(Boolean).join(" ");
    if (ort) uebergabe += `, ${ort}`;
  }
  if (liste.length) zeilen.push(`Übergabe: ${uebergabe}`);
  if (zeile(daten.firma)) zeilen.push(`Firma: ${zeile(daten.firma)}`);
  const kontakt = [zeile(daten.name), zeile(daten.telefon), zeile(daten.email)].filter(Boolean);
  if (kontakt.length) zeilen.push(`Kontakt: ${kontakt.join(" · ")}`);
  if (daten.genehmigung === "ja") zeilen.push("Genehmigung: ja");
  if (zeile(daten.nachricht)) zeilen.push(`Notiz: ${zeile(daten.nachricht)}`);
  return zeilen.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
