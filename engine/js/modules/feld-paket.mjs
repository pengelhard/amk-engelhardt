import { standardZeilen } from "./aktion-kern.mjs";

export const FELD_METER = 3.5;
export const STAENDER_FELDER = 30;

export const FUSS_ARTIKEL = [
  { slug: "fuss-10005", name: "Betonfuß 31 kg", kurz: "Betonfuß" },
  { slug: "fuss-10006", name: "Kunststofffuß schwer 23 kg", kurz: "Kunststofffuß" },
  { slug: "fuss-10004", name: "Kunststofffuß leicht", kurz: "Kunststofffuß leicht" },
];

export const SCHELLEN_ARTIKEL = [
  { slug: "zubehoer-10002-1", name: "Verbindungsschelle 2,5 mm", kurz: "Schelle" },
  { slug: "zubehoer-10002", name: "Verbindungsschelle 3 mm", kurz: "Schelle 3 mm" },
  { slug: "zubehoer-10003", name: "Sicherheitsschelle", kurz: "Sicherheitsschelle" },
];

export const SICHT_ARTIKEL = [
  { slug: "sichtschutznetz", name: "Sichtschutznetz", kurz: "Netz" },
  { slug: "sichtschutzfolie", name: "Sichtschutzfolie", kurz: "Folie" },
];

export function istPaket(produkt) {
  return Boolean(produkt && produkt.paket && Number(produkt.paket.felder) > 0);
}

export function setZeile(sets, paket) {
  const plan = paket && Number(paket.felder) > 0 ? paket : { felder: STAENDER_FELDER, meter: FELD_METER };
  const n = Math.max(0, Math.round(Number(sets) || 0));
  const felder = n * Math.round(Number(plan.felder));
  const meter = Math.round(felder * (Number(plan.meter) || FELD_METER) * 10) / 10;
  const wort = n === 1 ? "Set" : "Sets";
  const summe = Math.abs(meter - Math.round(meter)) < 0.001
    ? String(Math.round(meter))
    : meter.toFixed(1).replace(".", ",");
  return `${n} ${wort} = ${felder} Felder = ${summe} m`;
}

export function autoFuss(menge, set) {
  const n = Math.max(0, Math.round(Number(menge) || 0));
  if (set && typeof set === "object") return n * (Math.round(Number(set.fuss)) || 31);
  return set ? n * 31 : n + 1;
}

export function autoSchelle(menge, set) {
  const n = Math.max(0, Math.round(Number(menge) || 0));
  if (set && typeof set === "object") return n * (Math.round(Number(set.schellen)) || STAENDER_FELDER);
  return set ? n * STAENDER_FELDER : n;
}

/** Ein Sichtschutz je Feld. */
export function autoSicht(menge) {
  return Math.max(0, Math.round(Number(menge) || 0));
}

/** Startmenge 1 wird ein voller Ständer. Jede andere Menge zählt 30 dazu. */
export function plus30Menge(aktuell) {
  const n = parseInt(aktuell, 10);
  const wert = Number.isFinite(n) ? n : 0;
  if (wert === 1) return 30;
  return wert + 30;
}

export function zubehoerZeile(nachbar, welt, slug, name, qty, korb) {
  const menge = Math.round(Number(qty) || 0);
  if (!slug || menge < 1) return [];
  const gefunden = typeof nachbar === "function" ? nachbar(slug) : null;
  const quelle = gefunden || { slug, name: name || slug, korb: korb || "" };
  return standardZeilen(quelle, welt, { menge });
}
