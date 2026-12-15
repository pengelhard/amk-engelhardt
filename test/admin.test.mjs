import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { onRequest as middleware } from "../functions/_middleware.js";
import {
  SICHTBAR_OHNE_WELT,
  behandleLogin,
  behandleLogout,
  behandleMe,
  bearbeiterName,
  commitNachricht,
  erstellePasswortHash,
  istProduktDatei,
  pruefeAenderung,
  pruefeChanges,
  pruefeFelder,
  pruefePasswort,
  produktPfad,
  sessionCookie,
  signSession,
  timingSafeEqual,
  verarbeitePublish,
  verarbeiteRevert,
  verifySession,
  wendePatchAn,
  schreibeProduktJson,
} from "../functions/api/admin/_lib.js";
import { adminKatalog } from "../scripts/admin-index.mjs";
import { collectInvariantIssues } from "../scripts/lib.mjs";
import { ladeProdukte } from "../scripts/produkte-lib.mjs";

const geheim = "test";
const hash = await erstellePasswortHash(geheim);
const secret = "s".repeat(32);

function envMit(extra = {}) {
  return {
    ADMIN_SESSION_SECRET: secret,
    ADMIN_USERS_JSON: JSON.stringify([
      { id: "peter", name: "Peter Engelhard", role: "admin", passwordHash: hash },
      { id: "michael", name: "Michael Engelhardt", role: "redaktion", passwordHash: hash },
    ]),
    GITHUB_TOKEN: "test-token",
    ...extra,
  };
}

function anfrage(url, method, body, cookie) {
  return new Request(url, {
    method,
    headers: {
      origin: new URL(url).origin,
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: body == null ? undefined : JSON.stringify(body),
  });
}

function fakeGithub(dateien) {
  const blobs = new Map();
  const protokoll = [];
  const refs = [];
  let ref = "a".repeat(40);
  let naechste = 0;
  return {
    repo: "pengelhard/amk-engelhardt",
    branch: "main",
    blobs,
    protokoll,
    refs,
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
    async liesCommitMitDateien(sha) { return dateien[`commit:${sha}`]; },
    async commits() { return dateien.verlauf || []; },
    async blob(content) {
      const sha = `b${naechste}`;
      naechste += 1;
      blobs.set(sha, content);
      return sha;
    },
    async baum() { return "neuerbaum"; },
    async commit(info) {
      const sha = `${protokoll.length}${"c".repeat(39)}`.slice(0, 40);
      protokoll.push({ ...info, sha });
      return sha;
    },
    async setzeRef(sha) {
      refs.push(sha);
      ref = sha;
    },
  };
}

const taxonomie = {
  gruppen: [
    {
      label: "Verkehrs\u00adabsicherung & Schilder",
      kategorien: [{ unter: ["Schilder"], layout: "raster" }],
    },
    {
      label: "Bauzaun & Absperrgitter",
      kategorien: [{ unter: ["Bauzaun"], layout: "raster" }],
    },
  ],
};

const produktText = `${JSON.stringify({
  name: "Zaun",
  status: "ausgeblendet",
  mieten: false,
  kaufen: true,
  kategorie: "Bauzaun & Absperrgitter",
  unterkategorie: "Bauzaun",
  notiz: "bleibt",
  technische_daten: [{ schluessel: "Gewicht", wert: "14 kg" }],
}, null, 2)}\n`;

test("Passwort-Hash aus Web Crypto und dem CLI-Skript passen zusammen", async () => {
  assert.equal(await pruefePasswort(geheim, hash), true);
  assert.equal(await pruefePasswort("nein", hash), false);
  assert.equal(await pruefePasswort(geheim, "pbkdf2$1$aa$bb"), false);
  const salt = Buffer.from("0123456789abcdef0123456789abcdef", "hex");
  const nodeHash = crypto.pbkdf2Sync(geheim, salt, 100000, 32, "sha256").toString("hex");
  const web = await erstellePasswortHash(geheim, { salt: new Uint8Array(salt), iterations: 100000 });
  assert.equal(web, `pbkdf2$100000$${salt.toString("hex")}$${nodeHash}`);
  const cli = spawnSync(process.execPath, ["scripts/admin-hash-password.mjs", geheim], { encoding: "utf8" });
  assert.equal(cli.status, 0);
  assert.match(cli.stdout, /^pbkdf2\$100000\$[0-9a-f]{32}\$[0-9a-f]{64}\n$/);
  assert.equal(await pruefePasswort(geheim, cli.stdout.trim()), true);
  assert.equal(timingSafeEqual(new Uint8Array([1, 2]), new Uint8Array([1, 2])), true);
  assert.equal(timingSafeEqual(new Uint8Array([1]), new Uint8Array([1, 2])), false);
});

test("Session-Signatur, Ablauf und Cookie", async () => {
  const token = await signSession(secret, { id: "peter", name: "Peter Engelhard", role: "admin" }, 1_700_000_000_000);
  const user = await verifySession(secret, token, 1_700_000_000_000);
  assert.equal(user.id, "peter");
  assert.equal(user.role, "admin");
  assert.equal(await verifySession("andere-geheimnis-lang", token, 1_700_000_000_000), null);
  assert.equal(await verifySession(secret, `${token}x`, 1_700_000_000_000), null);
  const abgelaufen = await signSession(secret, { id: "peter", name: "Peter Engelhard", role: "admin" }, 1_000);
  assert.equal(await verifySession(secret, abgelaufen, Date.now()), null);
  assert.equal(
    sessionCookie(token),
    `amk_admin_session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=604800`,
  );
  assert.equal(commitNachricht("Michael Engelhardt", "2 Produkte aktualisiert"), "Admin: 2 Produkte aktualisiert (Michael Engelhardt)");
  assert.equal(bearbeiterName("Admin: Rückgängig (abc1234) von Michael Engelhardt", "Git"), "Michael Engelhardt");
});

test("Anmeldung setzt das Cookie und /me liest es", async () => {
  const env = envMit();
  const falsch = await behandleLogin(
    anfrage("https://amk.example/api/admin/login", "POST", { userId: "peter", password: "nein" }),
    env,
  );
  assert.equal(falsch.status, 401);
  assert.equal((await falsch.json()).fehler, "Anmeldung fehlgeschlagen.");
  const ohne = await behandleLogin(
    new Request("https://amk.example/api/admin/login", { method: "POST", body: "{}" }),
    env,
  );
  assert.equal(ohne.status, 403);
  const login = await behandleLogin(
    anfrage("https://amk.example/api/admin/login", "POST", { userId: "michael", password: geheim }),
    env,
  );
  assert.equal(login.status, 200);
  const cookie = login.headers.get("set-cookie");
  assert.match(cookie, /^amk_admin_session=.+; HttpOnly; Secure; SameSite=Strict; Path=\/; Max-Age=604800$/);
  assert.equal(login.headers.get("x-robots-tag"), "noindex, nofollow");
  const token = cookie.split(";")[0].slice("amk_admin_session=".length);
  const me = await behandleMe(anfrage("https://amk.example/api/admin/me", "GET", null, `amk_admin_session=${token}`), env);
  assert.deepEqual(await me.json(), {
    authenticated: true,
    user: { id: "michael", name: "Michael Engelhardt", role: "redaktion" },
  });
  const logout = await behandleLogout(anfrage("https://amk.example/api/admin/logout", "POST", {}));
  assert.match(logout.headers.get("set-cookie"), /Max-Age=0/);
});

test("Pfad, Felder, Taxonomie und die Sichtbarkeitsregel", () => {
  assert.equal(produktPfad("bauzaun-10075"), "site/content/produkte/bauzaun-10075.json");
  assert.equal(produktPfad("../geheim"), null);
  assert.equal(produktPfad("Bauzaun"), null);
  assert.equal(produktPfad("a/b"), null);
  assert.equal(istProduktDatei("site/content/produkte/schild-z101.json"), true);
  assert.equal(istProduktDatei("site/content/produkte/../brand.json"), false);
  assert.equal(istProduktDatei("README.md"), false);
  assert.match(pruefeFelder({ preis: 1, status: "verfuegbar" }), /darf hier nicht/);
  assert.equal(pruefeFelder({ mieten: "ja" }), "Mieten muss ja oder nein sein.");
  const sichtbar = pruefeAenderung(produktText, { status: "verfuegbar", mieten: false, kaufen: false }, taxonomie);
  assert.equal(sichtbar.ok, false);
  assert.equal(sichtbar.fehler, SICHTBAR_OHNE_WELT);
  const fremd = pruefeAenderung(produktText, { unterkategorie: "Gibt es nicht" }, taxonomie);
  assert.equal(fremd.ok, false);
  assert.match(fremd.fehler, /Unterkategorie/);
  const gueltig = pruefeAenderung(produktText, {
    status: "verfuegbar",
    kategorie: "Verkehrsabsicherung & Schilder",
    unterkategorie: "Schilder",
  }, taxonomie);
  assert.equal(gueltig.ok, true);
  assert.equal(gueltig.produkt.notiz, "bleibt");
  assert.deepEqual(gueltig.produkt.technische_daten, [{ schluessel: "Gewicht", wert: "14 kg" }]);
  assert.match(gueltig.text, /"notiz": "bleibt"/);
  assert.equal(gueltig.text.endsWith("\n"), true);
  assert.match(gueltig.text, /\n {2}"name": "Zaun"/);
  const unveraendert = wendePatchAn(JSON.parse(produktText), { status: "ausgeblendet" });
  assert.equal(schreibeProduktJson(unveraendert).includes("bleibt"), true);
  assert.match(pruefeChanges({ changes: [{ slug: "ok", patch: {} }] }).fehler, /leer/);
});

test("Veröffentlichen schreibt einen Commit und lässt die übrigen Felder stehen", async () => {
  const github = fakeGithub({
    "site/taxonomie.json": JSON.stringify(taxonomie),
    "site/content/produkte/bauzaun-10075.json": produktText,
  });
  const user = { id: "peter", name: "Peter Engelhard", role: "admin" };
  const abgelehnt = await verarbeitePublish({
    user,
    changes: [{ slug: "bauzaun-10075", patch: { status: "verfuegbar", mieten: false, kaufen: false } }],
    message: "",
    github,
  });
  assert.equal(abgelehnt.ok, false);
  assert.equal(abgelehnt.fehler.includes(SICHTBAR_OHNE_WELT), true);
  assert.equal(github.protokoll.length, 0);
  const ergebnis = await verarbeitePublish({
    user,
    changes: [{ slug: "bauzaun-10075", patch: { status: "verfuegbar", mieten: true } }],
    message: "Zaun sichtbar",
    github,
  });
  assert.equal(ergebnis.ok, true);
  assert.equal(ergebnis.filesChanged, 1);
  assert.equal(github.protokoll.length, 1);
  assert.equal(github.refs.length, 1);
  assert.equal(github.protokoll[0].message, "Admin: Zaun sichtbar (Peter Engelhard)");
  assert.equal(github.protokoll[0].parents[0], "a".repeat(40));
  const geschrieben = [...github.blobs.values()][0];
  const daten = JSON.parse(geschrieben);
  assert.equal(daten.status, "verfuegbar");
  assert.equal(daten.mieten, true);
  assert.equal(daten.notiz, "bleibt");
  assert.equal(geschrieben.endsWith("\n"), true);
});

test("Rückgängig holt den Parent-Stand nur für Produktdateien", async () => {
  const sha = "b".repeat(40);
  const parent = "c".repeat(40);
  const github = fakeGithub({
    "site/content/produkte/bauzaun-10075.json": produktText,
    [`commit:${sha}`]: {
      sha,
      parents: [{ sha: parent }],
      files: [
        { filename: "site/content/produkte/bauzaun-10075.json", status: "modified" },
        { filename: "README.md", status: "modified" },
        { filename: "site/content/produkte/neu.json", status: "added", previous_filename: undefined },
      ],
    },
  });
  const ergebnis = await verarbeiteRevert({
    user: { id: "peter", name: "Peter Engelhard", role: "admin" },
    commitSha: sha,
    github,
  });
  assert.equal(ergebnis.ok, true);
  assert.equal(ergebnis.filesChanged, 2);
  assert.equal(github.protokoll[0].message, `Admin: Rückgängig (${sha.slice(0, 7)}) von Peter Engelhard`);
  const baumAufruf = github.protokoll[0];
  assert.equal(baumAufruf.parents[0], "a".repeat(40));
  assert.equal(github.refs.length, 1);
  const texte = [...github.blobs.values()];
  assert.equal(texte.includes(produktText), true);
});

test("Middleware und die gebaute Schaltzentrale bleiben noindex", async () => {
  const admin = await middleware({
    request: new Request("https://amk.example/admin/"),
    async next() { return new Response("ok"); },
  });
  assert.equal(admin.headers.get("x-robots-tag"), "noindex, nofollow");
  const offen = await middleware({
    request: new Request("https://amk.example/mieten/"),
    async next() { return new Response("seite"); },
  });
  assert.equal(offen.headers.get("x-robots-tag"), null);
  assert.equal(offen.status, 200);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "amk-admin-"));
  const seite = `<!DOCTYPE html><html lang="de"><head><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex, nofollow"><title>Start</title></head><body>
<nav id="nav"><a href="./">Start</a></nav><nav class="menu-nav"><a href="./">Start</a></nav>
<ul class="footer-links"><li><a href="./">Start</a></li></ul><nav class="tabbar"><a href="tel:+499082921777">Anrufen</a></nav>
</body></html>`;
  fs.mkdirSync(path.join(dir, "admin"), { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), seite);
  fs.writeFileSync(path.join(dir, "robots.txt"), "User-agent: *\nDisallow: /\n");
  fs.writeFileSync(path.join(dir, ".nojekyll"), "");
  fs.writeFileSync(path.join(dir, "admin/index.html"), `<!DOCTYPE html><html lang="de"><head>
<meta name="viewport" content="width=device-width"><meta name="robots" content="noindex, nofollow"><title>Admin</title>
</head><body><h1>Schaltzentrale</h1></body></html>`);
  assert.deepEqual(collectInvariantIssues(dir).issues, []);
  fs.writeFileSync(path.join(dir, "admin/index.html"), seite.replace("noindex, nofollow", "index, follow"));
  assert.equal(collectInvariantIssues(dir).issues.some((issue) => issue.includes("admin/index.html") && issue.includes("noindex")), true);
});

test("Katalogindex ist schlank und wie der Katalog sortiert", () => {
  const daten = adminKatalog();
  assert.equal(Array.isArray(daten.produkte), true);
  assert.deepEqual(daten.produkte.map((produkt) => produkt.slug), ladeProdukte().map((produkt) => produkt.slug));
  const zaun = daten.produkte.find((produkt) => produkt.slug === "bauzaun-10075");
  const schild = daten.produkte.find((produkt) => produkt.slug === "schild-z101");
  assert.equal(zaun.istKatalogkarte, true);
  assert.equal(zaun.istVerkehrszeichen, false);
  assert.equal(zaun.hatFoto, true);
  const eng = daten.produkte.find((produkt) => produkt.slug === "bauzaun-10075-1");
  assert.deepEqual(eng.bilder.map((bild) => bild.pfad), [
    "images/kk/bauzaun-10075-1.webp",
    "images/produkte/bauzaun-10075-1-kk-1.webp",
  ]);
  assert.equal(zaun.status, "verfuegbar");
  assert.equal(schild.istVerkehrszeichen, true);
  assert.equal(schild.istKatalogkarte, false);
  assert.equal(daten.produkte.filter((produkt) => produkt.istKatalogkarte).length > 100, true);
  assert.equal(daten.produkte.filter((produkt) => produkt.istVerkehrszeichen).length > 900, true);
  assert.equal(daten.taxonomie.gruppen.some((gruppe) => gruppe.label === "Verkehrsabsicherung & Schilder"), true);
  for (const produkt of daten.produkte) {
    for (const key of ["slug", "name", "artikelnummer", "kategorie", "unterkategorie", "status", "mieten", "kaufen", "bild", "hatFoto", "istVerkehrszeichen", "istKatalogkarte"]) {
      assert.equal(Object.prototype.hasOwnProperty.call(produkt, key), true, key);
    }
  }
  const gebaut = JSON.parse(fs.readFileSync("dist/admin/katalog-index.json", "utf8"));
  assert.equal(gebaut.produkte.length, daten.produkte.length);
  assert.equal(gebaut.produkte[0].slug, daten.produkte[0].slug);
  assert.match(gebaut.generatedAt, /^\d{4}-\d{2}-\d{2}T/);
  const seite = fs.readFileSync("dist/admin/index.html", "utf8");
  assert.match(seite, /noindex,\s*nofollow/);
  assert.equal(seite.includes("window.SITE"), false);
  assert.equal(seite.includes("admin.js"), true);
  const start = fs.readFileSync("dist/index.html", "utf8");
  assert.equal(start.includes("admin.js"), false);
  assert.equal(start.includes("katalog-index.json"), false);
  const brand = JSON.parse(fs.readFileSync("site/brand.json", "utf8"));
  assert.equal(brand.indexieren, false);
  assert.equal(brand.preiseAnzeigen, false);
});
