import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { behandleProdukt, pruefeAuftrag, verarbeitePublish } from "../functions/api/admin/_lib.js";
import {
  baueBezuege,
  hatExif,
  mischeAktuelles,
  pruefeBildBytes,
  pruefeLoeschen,
  pruefeTexte,
  trefferVerweise,
  wendeTaxonomie,
  webpMasse,
} from "../functions/api/admin/stufe2.js";
import { ladeProdukte, zielFuerUnterkategorie } from "../scripts/produkte-lib.mjs";

function webp(breite, hoehe, extra = "") {
  const bytes = new Uint8Array(30 + extra.length);
  const setze = (offset, text) => {
    for (let i = 0; i < text.length; i += 1) bytes[offset + i] = text.charCodeAt(i);
  };
  setze(0, "RIFF");
  setze(8, "WEBP");
  setze(12, "VP8X");
  const w = breite - 1;
  const h = hoehe - 1;
  bytes[24] = w & 255;
  bytes[25] = (w >> 8) & 255;
  bytes[26] = (w >> 16) & 255;
  bytes[27] = h & 255;
  bytes[28] = (h >> 8) & 255;
  bytes[29] = (h >> 16) & 255;
  setze(30, extra);
  return bytes;
}

function b64(bytes) {
  return Buffer.from(bytes).toString("base64");
}

function fakeGithub(dateien) {
  const blobs = new Map();
  const protokoll = [];
  let ref = "a".repeat(40);
  return {
    repo: "pengelhard/amk-engelhardt",
    blobs,
    protokoll,
    async liesText(pfad) {
      if (!Object.prototype.hasOwnProperty.call(dateien, pfad)) {
        const error = new Error("Not Found");
        error.status = 404;
        throw error;
      }
      return dateien[pfad];
    },
    async liesRef() { return ref; },
    async liesCommit() { return { tree: { sha: "basisbaum" } }; },
    async blob(content) {
      const sha = `b${blobs.size}`;
      blobs.set(sha, content);
      return sha;
    },
    async baum() { return "neuerbaum"; },
    async commit(info) {
      const sha = `${protokoll.length}${"c".repeat(39)}`.slice(0, 40);
      protokoll.push({ ...info, sha });
      return sha;
    },
    async setzeRef(sha) { ref = sha; },
  };
}

const taxonomie = {
  gruppen: [
    {
      label: "Bauzaun & Absperrgitter",
      kategorien: [{ id: "bauzaun", unter: ["Bauzaun"], layout: "raster" }],
    },
  ],
};

const produkt = {
  name: "Zaun",
  slug: "bauzaun-10075",
  artikelnummer: "10075",
  kategorie: "Bauzaun & Absperrgitter",
  unterkategorie: "Bauzaun",
  status: "ausgeblendet",
  mieten: false,
  kaufen: true,
  einzelstueck: false,
  bilder: [{ pfad: "images/kk/bauzaun-10075.webp", alt: "Zaun", breite: 1200, hoehe: 900 }],
  zubehoer: [],
  technische_daten: [],
  seite: true,
};

test("WebP-Prüfung lehnt EXIF, Seitenverhältnis und Größe ab", () => {
  const gut = webp(1200, 900);
  assert.deepEqual(webpMasse(gut), { breite: 1200, hoehe: 900 });
  assert.equal(pruefeBildBytes(gut, "gross"), "");
  assert.equal(hatExif(webp(1200, 900, "Exif")), true);
  assert.match(pruefeBildBytes(webp(1200, 900, "Exif"), "gross"), /EXIF/);
  assert.match(pruefeBildBytes(webp(1000, 900), "gross"), /4:3/);
  const riesig = new Uint8Array(500 * 1024 + 1);
  riesig.set(gut);
  assert.match(pruefeBildBytes(riesig, "gross"), /500 KiB/);
});

test("Taxonomie löscht keine belegte Unterkategorie und Texte bleiben auf bekannten Schlüsseln", () => {
  const bezuege = { unter: { Bauzaun: ["bauzaun-10075"] }, verweise: {}, nummern: {} };
  assert.match(pruefeLoeschen(bezuege, "Bauzaun", new Set()), /hängt noch/);
  assert.equal(pruefeLoeschen(bezuege, "Bauzaun", new Set(["bauzaun-10075"])), "");
  const neu = wendeTaxonomie(taxonomie, [{ typ: "anlegen", gruppe: "Bauzaun & Absperrgitter", name: "Mobile Zäune" }]);
  assert.equal(neu.ok, true);
  assert.equal(neu.taxonomie.gruppen[0].kategorien[0].unter.includes("Mobile Zäune"), true);
  const weg = wendeTaxonomie(taxonomie, [{ typ: "loeschen", gruppe: "Bauzaun & Absperrgitter", name: "Bauzaun" }]);
  assert.equal(weg.ok, true);
  const namen = (weg.taxonomie.gruppen[0].kategorien || []).flatMap((kategorie) => kategorie.unter || []);
  assert.equal(namen.includes("Bauzaun"), false);
  const texte = pruefeTexte({ mieten: "Mieten", suchHinweise: ["Bauzaun"] }, { mieten: "Leihen", indexieren: "true" });
  assert.equal(texte.ok, false);
  const erlaubt = pruefeTexte({ mieten: "Mieten", suchHinweise: ["Bauzaun"] }, { mieten: "Mieten & Kaufen" });
  assert.equal(erlaubt.ok, true);
  assert.equal(erlaubt.texte.mieten, "Mieten & Kaufen");
  const aktuell = mischeAktuelles([], [{
    slug: "bauzaun-10075",
    titel: "Zaun",
    text: "Kurz",
    bild: "images/kk/bauzaun-10075.webp",
    alt: "Zaun",
    typ: "Angebot",
    art: "miete",
    gruppe: "Bauzaun & Absperrgitter",
    datum: "2026-12-10",
    von: "",
    bis: "",
    sichtbar: true,
    geheim: "nein",
  }]);
  assert.equal(aktuell.ok, false);
});

test("Papierkorb blockiert Verknüpfungen und löst sie nur auf Wunsch", async () => {
  const andere = {
    ...produkt,
    name: "Andere",
    slug: "andere-1",
    artikelnummer: "1",
    zubehoer: ["bauzaun-10075"],
  };
  const dateien = {
    "site/taxonomie.json": JSON.stringify(taxonomie),
    "site/content/aktuelles.json": JSON.stringify([{ slug: "bauzaun-10075", titel: "Hinweis", text: "x", sichtbar: true }]),
    "data/admin-bezuege.json": JSON.stringify({
      nummern: { 10075: "bauzaun-10075" },
      verweise: { "bauzaun-10075": ["andere-1"] },
      unter: { Bauzaun: ["bauzaun-10075", "andere-1"] },
    }),
    "site/content/produkte/bauzaun-10075.json": `${JSON.stringify(produkt, null, 2)}\n`,
    "site/content/produkte/andere-1.json": `${JSON.stringify(andere, null, 2)}\n`,
  };
  const user = { id: "peter", name: "Peter Engelhard", role: "admin" };
  const block = await verarbeitePublish({
    user,
    changes: [],
    message: "Papierkorb",
    github: fakeGithub(dateien),
    extra: { produkte: [{ slug: "bauzaun-10075", neu: false, felder: { papierkorb: true }, loesen: false }] },
  });
  assert.equal(block.ok, false);
  assert.match(block.fehler, /verknüpft/);
  const github = fakeGithub(dateien);
  const frei = await verarbeitePublish({
    user,
    changes: [],
    message: "Papierkorb",
    github,
    extra: { produkte: [{ slug: "bauzaun-10075", neu: false, felder: { papierkorb: true }, loesen: true }] },
  });
  assert.equal(frei.ok, true);
  assert.equal(github.protokoll.length, 1);
  const texte = [...github.blobs.values()];
  const zaun = JSON.parse(texte.find((text) => text.includes("\"slug\": \"bauzaun-10075\"")));
  const referenz = JSON.parse(texte.find((text) => text.includes("\"slug\": \"andere-1\"")));
  const aktuell = JSON.parse(texte.find((text) => text.trim().startsWith("[")));
  assert.equal(zaun.papierkorb, true);
  assert.equal(zaun.status, "ausgeblendet");
  assert.deepEqual(referenz.zubehoer, []);
  assert.equal(aktuell[0].sichtbar, false);
  assert.equal(trefferVerweise(baueBezuege([produkt, andere]), [], "bauzaun-10075", "10075").length > 0, true);
});

test("Neues Produkt und Bilder landen in einem Commit", async () => {
  const gross = webp(1200, 900);
  const klein = webp(640, 480);
  const github = fakeGithub({
    "site/taxonomie.json": JSON.stringify(taxonomie),
    "site/content/aktuelles.json": "[]",
    "data/admin-bezuege.json": JSON.stringify({ nummern: {}, verweise: {}, unter: { Bauzaun: [] } }),
  });
  const auftrag = pruefeAuftrag({
    message: "Holzzaun angelegt",
    produkte: [{
      slug: "holzzaun-20001",
      neu: true,
      felder: {
        name: "Holzzaun",
        artikelnummer: "20001",
        kategorie: "Bauzaun & Absperrgitter",
        unterkategorie: "Bauzaun",
        status: "ausgeblendet",
        mieten: true,
        kaufen: true,
        kurzbeschreibung: "Neu im Hof",
        kurzmass: "3,5 m",
        beschreibung: "Ein Satz.",
        technische_daten: [{ schluessel: "Gewicht", wert: "12 kg" }],
        zubehoer: [],
        bilder: [{
          pfad: "images/produkte/holzzaun-20001.webp",
          alt: "Holzzaun",
          breite: 1200,
          hoehe: 900,
          klein: "images/produkte/holzzaun-20001-640.webp",
        }],
      },
    }],
    bilder: [
      { slug: "holzzaun-20001", rolle: "gross", base64: b64(gross) },
      { slug: "holzzaun-20001", rolle: "klein", base64: b64(klein) },
    ],
  });
  assert.equal(auftrag.ok, true);
  const ergebnis = await verarbeitePublish({
    user: { id: "michael", name: "Michael Engelhardt", role: "redaktion" },
    changes: auftrag.changes,
    message: auftrag.message,
    github,
    extra: auftrag.extra,
  });
  assert.equal(ergebnis.ok, true);
  assert.equal(github.protokoll.length, 1);
  assert.equal(github.protokoll[0].message, "Admin: Holzzaun angelegt (Michael Engelhardt)");
  assert.equal(ergebnis.filesChanged >= 3, true);
  const geschrieben = [...github.blobs.values()];
  assert.equal(geschrieben.includes(b64(gross)), true);
  const datei = JSON.parse(geschrieben.find((text) => String(text).includes("Holzzaun")));
  assert.equal(datei.status, "ausgeblendet");
  assert.equal(datei.bilder[0].klein, "images/produkte/holzzaun-20001-640.webp");
});

test("Unbekannte Unterkategorie bleibt ungültig, Taxonomie-Namen gelten", () => {
  assert.equal(zielFuerUnterkategorie("Gibt es nicht", "Bauzaun & Absperrgitter"), null);
  const start = fs.mkdtempSync(path.join(os.tmpdir(), "amk-tax-"));
  fs.mkdirSync(path.join(start, "site"), { recursive: true });
  fs.writeFileSync(path.join(start, "site/taxonomie.json"), JSON.stringify({
    gruppen: [{ label: "Anhänger", kategorien: [{ unter: ["Sonderanhänger"] }] }],
  }));
  const ziel = zielFuerUnterkategorie("Sonderanhänger", "Anhänger", start);
  assert.equal(ziel.kat, "anhaenger");
  assert.equal(zielFuerUnterkategorie("Sonderanhänger", "Bauzaun & Absperrgitter", start), null);
  fs.rmSync(start, { recursive: true, force: true });
});

test("Bezogene Verweise und die Schaltzentrale bleiben noindex", async () => {
  const erwartet = `${JSON.stringify(baueBezuege(ladeProdukte()), null, 2)}\n`;
  assert.equal(fs.readFileSync("data/admin-bezuege.json", "utf8"), erwartet);
  const seite = fs.readFileSync("admin/index.html", "utf8");
  assert.match(seite, /noindex,\s*nofollow/);
  assert.match(seite, /id="filter-rest"/);
  assert.match(seite, /Neues Produkt/);
  assert.match(seite, /Freigabe-Inbox/);
  assert.match(seite, /Papierkorb/);
  assert.match(seite, /id="inhalte"/);
  assert.match(seite, /app\.pagescms\.org\/github\/pengelhard\/amk-engelhardt\/main/);
  const produkt = await behandleProdukt(new Request("https://amk.example/api/admin/produkt?slug=bauzaun-10075"), {
    ADMIN_SESSION_SECRET: "s".repeat(32),
    ADMIN_USERS_JSON: "[]",
    GITHUB_TOKEN: "x",
  });
  assert.equal(produkt.status, 401);
  assert.equal(produkt.headers.get("cache-control"), "no-store");
  assert.equal(produkt.headers.get("x-robots-tag"), "noindex, nofollow");
});
