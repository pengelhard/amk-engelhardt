import test from "node:test";
import assert from "node:assert/strict";
import { anfrageBetreff, anfrageWaText, themaVon } from "../js/anfrage-text.mjs";

test("WhatsApp-Anfrage bleibt knapp und lässt leere Zeilen weg", () => {
  const text = anfrageWaText({
    items: [
      { id: "miete:bauzaun-10075", slug: "bauzaun-10075", name: "Bauzaun Profi 3,5 × 2,0 m", qty: 30, welt: "miete" },
      { id: "miete:fuss-10005", slug: "fuss-10005", name: "Betonfuß 31 kg", qty: 30, welt: "miete" },
      { id: "miete:zubehoer-10002-1", slug: "zubehoer-10002-1", name: "Verbindungsschelle 2,5 mm", qty: 30, welt: "miete" },
    ],
    laengen: { "bauzaun-10075": 3.5 },
    dreissig: { "bauzaun-10075": true },
    meta: {
      von: "2026-12-15",
      bis: "2026-12-20",
      leistung: "lieferung",
      plz: "91522",
      ort: "Ansbach",
      name: "Max Mustermann",
      telefon: "0171 123456",
      email: "",
      firma: "",
      nachricht: "Bitte vormittags.",
      genehmigung: "",
    },
  });
  assert.equal(text, [
    "*Anfrage AMK – Mieten*",
    "",
    "• 30× Bauzaun Profi 3,5 × 2,0 m (105 m, inkl. Ständer)",
    "• 30× Betonfuß 31 kg",
    "• 30× Verbindungsschelle 2,5 mm",
    "",
    "Zeitraum: 15.12. – 20.12.2026",
    "Übergabe: Lieferung, 91522 Ansbach",
    "Kontakt: Max Mustermann · 0171 123456",
    "Notiz: Bitte vormittags.",
  ].join("\n"));
  assert.doesNotMatch(text, /Guten Tag|Preis auf Anfrage|E-Mail:/);
});

test("gemischter Korb und Selbstabholung ohne leere Kontaktfelder", () => {
  const text = anfrageWaText({
    items: [
      { id: "miete:tor-10028", slug: "tor-10028", name: "Tor", qty: 42, welt: "miete" },
      { id: "kauf:plane-10012", slug: "plane-10012", name: "Plane", qty: 2, welt: "kauf" },
    ],
    laengen: { "tor-10028": 3.5 },
    dreissig: { "tor-10028": true },
    meta: { leistung: "abholung", name: "", telefon: "", email: "a@b.de", firma: "AMK", genehmigung: "ja", nachricht: "" },
  });
  assert.match(text, /^\*Anfrage AMK – Mieten & Kaufen\*/);
  assert.match(text, /• 42× Tor \(147 m, 1 × Ständer \+ 12 Felder\)/);
  assert.match(text, /Übergabe: Selbstabholung/);
  assert.match(text, /Firma: AMK/);
  assert.match(text, /Kontakt: a@b.de/);
  assert.match(text, /Genehmigung: ja/);
  assert.doesNotMatch(text, /Zeitraum:|Notiz:|PLZ|Einsatzort/);
});

test("Freitext ohne Artikel nennt Kontakt und Nachricht, keine leere Liste", () => {
  const text = anfrageWaText({
    items: [],
    meta: { name: "Ada", telefon: "09082", email: "", nachricht: "Zwanzig Felder ab Montag.", leistung: "lieferung", ort: "Hainsfarth", plz: "86744" },
  });
  assert.equal(text, [
    "*Anfrage AMK – Freitext*",
    "",
    "Kontakt: Ada · 09082",
    "Notiz: Zwanzig Felder ab Montag.",
  ].join("\n"));
  assert.doesNotMatch(text, /Kaufen|•|Übergabe|Zeitraum/);
});

test("Thema VDE steht in Betreff und Text, mit und ohne Artikel", () => {
  const thema = themaVon("VDE");
  assert.equal(thema.id, "vde");
  assert.equal(thema.label, "VDE-zertifizierte Bauzäune");
  assert.equal(anfrageBetreff("Anfrage", thema), "Anfrage: VDE-zertifizierte Bauzäune");
  assert.equal(anfrageBetreff("Anfrage", null), "Anfrage");
  assert.equal(themaVon("sonst"), null);

  const frei = anfrageWaText({
    items: [],
    thema: "vde",
    meta: { name: "Ada", email: "ada@example.com", nachricht: "" },
  });
  assert.match(frei, /^\*Anfrage AMK – Freitext\*/);
  assert.match(frei, /Thema: VDE-zertifizierte Bauzäune/);
  assert.match(frei, /Kontakt: Ada · ada@example.com/);
  assert.doesNotMatch(frei, /Notiz:|•|Übergabe|Kaufen/);

  const mitKorb = anfrageWaText({
    items: [{ id: "kauf:fuss", slug: "fuss", name: "Betonfuß", qty: 2, welt: "kauf" }],
    thema: thema.label,
    meta: { leistung: "abholung", name: "Ada", telefon: "1" },
  });
  assert.match(mitKorb, /^\*Anfrage AMK – Kaufen\*/);
  assert.match(mitKorb, /Thema: VDE-zertifizierte Bauzäune/);
  assert.match(mitKorb, /• 2× Betonfuß/);
  assert.match(mitKorb, /Übergabe: Selbstabholung/);
  assert.equal(mitKorb.split("Thema:").length, 2);
});
