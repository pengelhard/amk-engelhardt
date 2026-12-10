/**
 * Admin-API für Cloudflare Pages Functions.
 * Nur Web Crypto und fetch, keine Node-Imports.
 */

import {
  MAX_UMBENENNEN,
  bezuegeNachAenderung,
  jsonText,
  leereBezuege,
  mischeAktuelles,
  neuesProdukt,
  pruefeBilderListe,
  pruefeLoeschen,
  pruefeProduktAuftrag,
  pruefeProduktInhalt,
  pruefeTexte,
  trefferVerweise,
  wendeProduktFelder,
  wendeTaxonomie,
} from "./stufe2.js";

const COOKIE = "amk_admin_session";
const MAX_AGE = 604800;
const FELDER = ["status", "mieten", "kaufen", "kategorie", "unterkategorie"];
const STATUS = new Set(["verfuegbar", "ausgeblendet", "verkauft", "demnaechst"]);
export const SICHTBAR_OHNE_WELT = "Ein sichtbares Produkt braucht mindestens Mieten oder Kaufen.";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function timingSafeEqual(links, rechts) {
  const a = links instanceof Uint8Array ? links : new Uint8Array();
  const b = rechts instanceof Uint8Array ? rechts : new Uint8Array();
  const laenge = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < laenge; i += 1) diff |= (a[i] || 0) ^ (b[i] || 0);
  return diff === 0;
}

function bytesToHex(bytes) {
  let aus = "";
  for (const byte of bytes) aus += byte.toString(16).padStart(2, "0");
  return aus;
}

function hexToBytes(hex) {
  if (typeof hex !== "string" || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) return null;
  const aus = new Uint8Array(hex.length / 2);
  for (let i = 0; i < aus.length; i += 1) aus[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return aus;
}

function bytesToB64url(bytes) {
  let bin = "";
  for (const byte of bytes) bin += String.fromCharCode(byte);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function b64urlToBytes(text) {
  if (typeof text !== "string" || !/^[A-Za-z0-9_-]+$/.test(text)) return null;
  const rest = text.length % 4;
  const basis = text.replace(/-/g, "+").replace(/_/g, "/") + (rest === 0 ? "" : "=".repeat(4 - rest));
  try {
    const bin = atob(basis);
    const aus = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) aus[i] = bin.charCodeAt(i);
    return aus;
  } catch {
    return null;
  }
}

function decodeBase64(text) {
  const bytes = b64urlToBytes(String(text).replace(/\s+/g, "").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, ""));
  return bytes ? decoder.decode(bytes) : "";
}

async function pbkdf2(passwort, salt, iterations, length) {
  const key = await globalThis.crypto.subtle.importKey("raw", encoder.encode(String(passwort)), "PBKDF2", false, ["deriveBits"]);
  const bits = await globalThis.crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    key,
    length * 8,
  );
  return new Uint8Array(bits);
}

async function hmacSha256(secret, text) {
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return new Uint8Array(await globalThis.crypto.subtle.sign("HMAC", key, encoder.encode(text)));
}

function dummyHash() {
  return `pbkdf2$100000$${"0".repeat(32)}$${"1".repeat(64)}`;
}

function parseHash(wert) {
  const teile = String(wert || "").split("$");
  if (teile.length !== 4 || teile[0] !== "pbkdf2") return null;
  const iterations = Number(teile[1]);
  if (!Number.isInteger(iterations) || iterations < 10000 || iterations > 500000) return null;
  const salt = hexToBytes(teile[2]);
  const hash = hexToBytes(teile[3]);
  if (!salt || salt.length < 8 || !hash || hash.length < 16) return null;
  return { iterations, salt, hash };
}

export async function erstellePasswortHash(passwort, optionen = {}) {
  const iterations = optionen.iterations || 100000;
  const salt = optionen.salt || globalThis.crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(passwort, salt, iterations, 32);
  return `pbkdf2$${iterations}$${bytesToHex(salt)}$${bytesToHex(hash)}`;
}

export async function pruefePasswort(passwort, gespeichert) {
  const geparst = parseHash(gespeichert) || parseHash(dummyHash());
  const ist = await pbkdf2(String(passwort), geparst.salt, geparst.iterations, geparst.hash.length);
  return Boolean(parseHash(gespeichert)) && timingSafeEqual(ist, geparst.hash);
}

export function sichererName(name) {
  const text = String(name || "Admin").replace(/[\r\n()]/g, " ").replace(/\s+/g, " ").trim();
  return text.slice(0, 80) || "Admin";
}

export function commitNachricht(name, kurz) {
  const text = String(kurz || "Sortiment aktualisiert").replace(/[\r\n]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
  return `Admin: ${text || "Sortiment aktualisiert"} (${sichererName(name)})`;
}

export function bearbeiterName(message, fallback = "") {
  const zeile = String(message || "").split("\n")[0];
  const rueck = /^Admin: Rückgängig \([0-9a-f]{7}\) von (.+)$/.exec(zeile);
  if (rueck) return rueck[1].trim();
  const ende = /^Admin: .+\(([^)]+)\)\s*$/.exec(zeile);
  if (ende) return ende[1].trim();
  return fallback || "";
}

export async function signSession(secret, user, jetzt = Date.now()) {
  const payload = {
    v: 1,
    id: user.id,
    name: user.name,
    role: user.role,
    exp: Math.floor(jetzt / 1000) + MAX_AGE,
  };
  const payloadB64 = bytesToB64url(encoder.encode(JSON.stringify(payload)));
  const sig = await hmacSha256(secret, payloadB64);
  return `${payloadB64}.${bytesToB64url(sig)}`;
}

export async function verifySession(secret, token, jetzt = Date.now()) {
  const teile = String(token || "").split(".");
  if (teile.length !== 2 || !secret) return null;
  const sig = b64urlToBytes(teile[1]);
  if (!sig) return null;
  const erwartet = await hmacSha256(secret, teile[0]);
  if (!timingSafeEqual(sig, erwartet)) return null;
  const roh = b64urlToBytes(teile[0]);
  if (!roh) return null;
  let payload;
  try {
    payload = JSON.parse(decoder.decode(roh));
  } catch {
    return null;
  }
  if (!payload || payload.v !== 1) return null;
  if (payload.role !== "redaktion" && payload.role !== "admin") return null;
  if (typeof payload.id !== "string" || typeof payload.name !== "string") return null;
  if (!Number.isFinite(payload.exp) || payload.exp * 1000 <= jetzt) return null;
  return { id: payload.id, name: payload.name, role: payload.role };
}

export function sessionCookie(token, maxAge = MAX_AGE) {
  return `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`;
}

export function loeschCookie() {
  return `${COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;
}

export function liesCookie(header, name = COOKIE) {
  for (const teil of String(header || "").split(";")) {
    const eq = teil.indexOf("=");
    if (eq < 0) continue;
    if (teil.slice(0, eq).trim() === name) return teil.slice(eq + 1).trim();
  }
  return "";
}

export function produktPfad(slug) {
  if (typeof slug !== "string" || slug.length > 80 || !/^[a-z0-9-]+$/.test(slug)) return null;
  return `site/content/produkte/${slug}.json`;
}

export function istProduktDatei(pfad) {
  if (typeof pfad !== "string" || pfad.includes("\\") || pfad.includes("..")) return false;
  return /^site\/content\/produkte\/[a-z0-9-]+\.json$/.test(pfad);
}

export function normalisiereLabel(text) {
  return String(text || "").replace(/\u00AD/g, "").trim();
}

export function taxonomieKarten(taxonomie) {
  const gruppen = new Map();
  for (const gruppe of taxonomie?.gruppen || []) {
    const label = normalisiereLabel(gruppe.label);
    if (!label) continue;
    const unter = new Set();
    for (const kategorie of gruppe.kategorien || []) {
      for (const name of kategorie.unter || []) {
        const wert = normalisiereLabel(name);
        if (wert) unter.add(wert);
      }
    }
    gruppen.set(label, unter);
  }
  return gruppen;
}

export function pruefeFelder(patch) {
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) return "Die Änderung ist ungültig.";
  const keys = Object.keys(patch);
  if (!keys.length) return "Die Änderung ist leer.";
  for (const key of keys) {
    if (!FELDER.includes(key)) return `Das Feld „${key}“ darf hier nicht geändert werden.`;
  }
  if ("status" in patch && !STATUS.has(patch.status)) return "Der Status ist ungültig.";
  if ("mieten" in patch && typeof patch.mieten !== "boolean") return "Mieten muss ja oder nein sein.";
  if ("kaufen" in patch && typeof patch.kaufen !== "boolean") return "Kaufen muss ja oder nein sein.";
  if ("kategorie" in patch && !normalisiereLabel(patch.kategorie)) return "Die Hauptkategorie fehlt.";
  if ("unterkategorie" in patch && !normalisiereLabel(patch.unterkategorie)) return "Die Unterkategorie fehlt.";
  return "";
}

export function wendePatchAn(produkt, patch) {
  const next = { ...produkt };
  for (const key of FELDER) {
    if (!Object.prototype.hasOwnProperty.call(patch, key)) continue;
    next[key] = key === "kategorie" || key === "unterkategorie" ? normalisiereLabel(patch[key]) : patch[key];
  }
  return next;
}

export function schreibeProduktJson(produkt) {
  return `${JSON.stringify(produkt, null, 2)}\n`;
}

function auszug(produkt) {
  const aus = {};
  for (const key of FELDER) {
    if (Object.prototype.hasOwnProperty.call(produkt, key)) aus[key] = produkt[key];
  }
  return aus;
}

export function pruefeGeschaeft(produkt) {
  if (produkt.status === "verfuegbar" && produkt.mieten !== true && produkt.kaufen !== true) return SICHTBAR_OHNE_WELT;
  return "";
}

export function pruefeAenderung(dateiText, patch, taxonomie) {
  const feldFehler = pruefeFelder(patch);
  if (feldFehler) return { ok: false, fehler: feldFehler };
  let produkt;
  try {
    produkt = JSON.parse(dateiText);
  } catch {
    return { ok: false, fehler: "Die Produktdatei ist kein gültiges JSON." };
  }
  if (!produkt || typeof produkt !== "object" || Array.isArray(produkt)) {
    return { ok: false, fehler: "Die Produktdatei ist ungültig." };
  }
  const next = wendePatchAn(produkt, patch);
  if ("kategorie" in patch || "unterkategorie" in patch) {
    const unter = taxonomieKarten(taxonomie).get(normalisiereLabel(next.kategorie));
    if (!unter) return { ok: false, fehler: "Die Hauptkategorie gibt es in der Taxonomie nicht." };
    if (!unter.has(normalisiereLabel(next.unterkategorie))) {
      return { ok: false, fehler: "Die Unterkategorie gibt es in dieser Hauptkategorie nicht." };
    }
  }
  const geschaeft = pruefeGeschaeft(next);
  if (geschaeft) return { ok: false, fehler: geschaeft };
  const geaendert = JSON.stringify(auszug(produkt)) !== JSON.stringify(auszug(next));
  return { ok: true, geaendert, text: schreibeProduktJson(next), produkt: next };
}

export function pruefeChanges(body) {
  const changes = body?.changes;
  if (!Array.isArray(changes) || changes.length === 0) return { ok: false, fehler: "Es liegen keine Änderungen vor." };
  if (changes.length > 2000) return { ok: false, fehler: "Zu viele Änderungen auf einmal." };
  const gesehen = new Set();
  const sauber = [];
  for (const eintrag of changes) {
    const slug = eintrag?.slug;
    if (!produktPfad(slug)) return { ok: false, fehler: "Ein Produktpfad ist ungültig." };
    if (gesehen.has(slug)) return { ok: false, fehler: `„${slug}“ ist doppelt.` };
    gesehen.add(slug);
    const feld = pruefeFelder(eintrag.patch);
    if (feld) return { ok: false, fehler: `${slug}: ${feld}` };
    sauber.push({ slug, patch: eintrag.patch });
  }
  const message = typeof body?.message === "string" ? body.message : "";
  return { ok: true, changes: sauber, message };
}

export function antwort(daten, status = 200, extra = {}) {
  const headers = new Headers({
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-robots-tag": "noindex, nofollow",
    "x-content-type-options": "nosniff",
  });
  for (const [name, wert] of Object.entries(extra)) headers.set(name, wert);
  return new Response(JSON.stringify(daten), { status, headers });
}

export function methodeNichtErlaubt() {
  return antwort({ ok: false, fehler: "Methode nicht erlaubt." }, 405);
}

export function ursprungPasst(request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

async function leseJson(request) {
  const laenge = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(laenge) && laenge > 3_500_000) return { fehler: "Die Anfrage ist zu groß." };
  const text = await request.text();
  if (text.length > 3_500_000) return { fehler: "Die Anfrage ist zu groß." };
  try {
    return { wert: text ? JSON.parse(text) : {} };
  } catch {
    return { fehler: "Die Anfrage ist kein gültiges JSON." };
  }
}

function sitzungBereit(env) {
  return Boolean(env?.ADMIN_SESSION_SECRET && env.ADMIN_SESSION_SECRET.length >= 16 && env.ADMIN_USERS_JSON);
}

function ladeBenutzer(env) {
  if (!env?.ADMIN_USERS_JSON || env.ADMIN_USERS_JSON.length > 100000) return null;
  let liste;
  try {
    liste = JSON.parse(env.ADMIN_USERS_JSON);
  } catch {
    return null;
  }
  if (!Array.isArray(liste)) return null;
  return liste.filter((user) => user
    && typeof user.id === "string"
    && user.id
    && typeof user.name === "string"
    && user.name
    && typeof user.passwordHash === "string"
    && (user.role === "redaktion" || user.role === "admin"));
}

function oeffentlich(user) {
  return { id: user.id, name: user.name, role: user.role };
}

export async function benutzerAusAnfrage(request, env) {
  if (!sitzungBereit(env)) return null;
  const sitzung = await verifySession(env.ADMIN_SESSION_SECRET, liesCookie(request.headers.get("cookie")));
  if (!sitzung) return null;
  const liste = ladeBenutzer(env);
  if (!liste) return null;
  const aktuell = liste.find((user) => user.id === sitzung.id && user.role === sitzung.role);
  return aktuell ? oeffentlich(aktuell) : null;
}

export async function behandleLogin(request, env) {
  if (!ursprungPasst(request)) return antwort({ ok: false, fehler: "Die Anfrage kommt nicht von dieser Seite." }, 403);
  if (!sitzungBereit(env) || !ladeBenutzer(env)) {
    return antwort({ ok: false, fehler: "Die Anmeldung ist serverseitig nicht eingerichtet." }, 500);
  }
  const gelesen = await leseJson(request);
  if (gelesen.fehler) return antwort({ ok: false, fehler: gelesen.fehler }, 400);
  const userId = typeof gelesen.wert?.userId === "string" ? gelesen.wert.userId.trim() : "";
  const password = typeof gelesen.wert?.password === "string" ? gelesen.wert.password : "";
  if (!userId || userId.length > 80 || !password || password.length > 500) {
    await pruefePasswort("x", null);
    return antwort({ ok: false, fehler: "Anmeldung fehlgeschlagen." }, 401);
  }
  const benutzer = ladeBenutzer(env).find((user) => user.id === userId) || null;
  const ok = await pruefePasswort(password, benutzer?.passwordHash || null);
  if (!ok || !benutzer) return antwort({ ok: false, fehler: "Anmeldung fehlgeschlagen." }, 401);
  const token = await signSession(env.ADMIN_SESSION_SECRET, benutzer);
  return antwort({ ok: true, user: oeffentlich(benutzer) }, 200, { "set-cookie": sessionCookie(token) });
}

export async function behandleLogout(request) {
  if (!ursprungPasst(request)) return antwort({ ok: false, fehler: "Die Anfrage kommt nicht von dieser Seite." }, 403);
  return antwort({ ok: true }, 200, { "set-cookie": loeschCookie() });
}

export async function behandleMe(request, env) {
  const user = await benutzerAusAnfrage(request, env);
  if (!user) return antwort({ authenticated: false }, 401);
  return antwort({ authenticated: true, user });
}

export function repoName(env) {
  const repo = env?.GITHUB_REPO || "pengelhard/amk-engelhardt";
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) {
    const error = new Error("GITHUB_REPO ist ungültig");
    error.status = 500;
    throw error;
  }
  return repo;
}

export function branchName(env) {
  const branch = env?.GITHUB_BRANCH || "main";
  if (!/^[A-Za-z0-9._/-]+$/.test(branch) || branch.includes("..") || branch.startsWith("/") || branch.endsWith("/")) {
    const error = new Error("GITHUB_BRANCH ist ungültig");
    error.status = 500;
    throw error;
  }
  return branch;
}

function apiPfad(pfad) {
  return String(pfad).split("/").map((teil) => encodeURIComponent(teil)).join("/");
}

export function standardGithub(env) {
  const repo = repoName(env);
  const branch = branchName(env);
  const token = env.GITHUB_TOKEN;
  async function api(pathname, { method = "GET", body } = {}) {
    const res = await fetch(`https://api.github.com${pathname}`, {
      method,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "User-Agent": "amk-schaltzentrale",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = { message: text.slice(0, 180) };
      }
    }
    if (!res.ok) {
      const error = new Error(data?.message || `GitHub-Fehler ${res.status}`);
      error.status = res.status;
      throw error;
    }
    return data;
  }
  return {
    repo,
    branch,
    async liesText(pfad, ref) {
      const data = await api(`/repos/${repo}/contents/${apiPfad(pfad)}?ref=${encodeURIComponent(ref)}`);
      if (!data || typeof data.content !== "string" || data.encoding !== "base64") {
        const error = new Error("Dateiinhalt fehlt");
        error.status = 502;
        throw error;
      }
      return decodeBase64(data.content);
    },
    async liesRef() {
      const data = await api(`/repos/${repo}/git/ref/heads/${apiPfad(branch)}`);
      return data.object.sha;
    },
    async liesCommit(sha) {
      return api(`/repos/${repo}/git/commits/${sha}`);
    },
    async liesCommitMitDateien(sha) {
      return api(`/repos/${repo}/commits/${sha}`);
    },
    async commits(pfad, perPage) {
      return api(`/repos/${repo}/commits?sha=${encodeURIComponent(branch)}&path=${encodeURIComponent(pfad)}&per_page=${perPage}`);
    },
    async blob(content, encoding = "utf-8") {
      const data = await api(`/repos/${repo}/git/blobs`, { method: "POST", body: { content, encoding } });
      return data.sha;
    },
    async baum(base, tree) {
      const data = await api(`/repos/${repo}/git/trees`, { method: "POST", body: { base_tree: base, tree } });
      return data.sha;
    },
    async commit({ message, tree, parents }) {
      const data = await api(`/repos/${repo}/git/commits`, { method: "POST", body: { message, tree, parents } });
      return data.sha;
    },
    async setzeRef(sha) {
      await api(`/repos/${repo}/git/refs/heads/${apiPfad(branch)}`, { method: "PATCH", body: { sha } });
    },
  };
}

function gitFehler(error) {
  if (error?.status === 422 || error?.status === 409) {
    return { ok: false, status: 409, fehler: "Der Stand auf main hat sich geändert. Bitte erneut versuchen." };
  }
  console.error("github", error?.status || "", String(error?.message || "").slice(0, 180));
  return { ok: false, status: 502, fehler: "Der Speichervorgang ist fehlgeschlagen." };
}

async function liesOptional(github, pfad, ref) {
  try {
    return await github.liesText(pfad, ref);
  } catch (error) {
    if (error?.status === 404) return "";
    throw error;
  }
}

function stabilesJson(wert) {
  if (Array.isArray(wert)) return `[${wert.map((eintrag) => stabilesJson(eintrag)).join(",")}]`;
  if (wert && typeof wert === "object") {
    return `{${Object.keys(wert).sort().map((key) => `${JSON.stringify(key)}:${stabilesJson(wert[key])}`).join(",")}}`;
  }
  return JSON.stringify(wert);
}

function parseJsonText(text, fehler) {
  try {
    return { wert: text ? JSON.parse(text) : null };
  } catch {
    return { fehler };
  }
}

export function pruefeAuftrag(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { ok: false, fehler: "Die Änderung ist ungültig." };
  let changes = [];
  let message = typeof body.message === "string" ? body.message : "";
  if (Array.isArray(body.changes) && body.changes.length) {
    const geprueft = pruefeChanges({ changes: body.changes, message });
    if (!geprueft.ok) return geprueft;
    changes = geprueft.changes;
    message = geprueft.message;
  } else if (body.changes != null && !Array.isArray(body.changes)) {
    return { ok: false, fehler: "Es liegen keine Änderungen vor." };
  }
  const extra = {};
  if (body.produkte != null) {
    const geprueft = pruefeProduktAuftrag(body.produkte);
    if (!geprueft.ok) return geprueft;
    extra.produkte = geprueft.produkte;
  }
  if (body.bilder != null) {
    const geprueft = pruefeBilderListe(body.bilder);
    if (!geprueft.ok) return geprueft;
    extra.bilder = geprueft.bilder;
  }
  if (body.taxonomie != null) {
    if (!body.taxonomie || !Array.isArray(body.taxonomie.aktionen)) {
      return { ok: false, fehler: "Die Kategorie-Änderung ist ungültig." };
    }
    extra.taxonomie = { aktionen: body.taxonomie.aktionen };
  }
  if (body.aktuelles != null) extra.aktuelles = body.aktuelles;
  if (body.texte != null) extra.texte = body.texte;
  const hatExtra = Boolean(extra.produkte || extra.bilder || extra.taxonomie || extra.aktuelles || extra.texte);
  if (!changes.length && !hatExtra) return { ok: false, fehler: "Es liegen keine Änderungen vor." };
  return { ok: true, changes, message, extra: hatExtra ? extra : null };
}

async function wendeStufe2({ github, ref, taxonomie, dateiMap, extra }) {
  let tax = taxonomie;
  let umbenennen = [];
  if (extra.taxonomie) {
    const gewendet = wendeTaxonomie(tax, extra.taxonomie.aktionen);
    if (!gewendet.ok) return { ok: false, status: 400, fehler: gewendet.fehler };
    tax = gewendet.taxonomie;
    umbenennen = gewendet.umbenennen;
  }
  const karten = taxonomieKarten(tax);
  const bezuegeRoh = await liesOptional(github, "data/admin-bezuege.json", ref);
  const bezuegeParse = parseJsonText(bezuegeRoh, "Die Verknüpfungen auf main sind kein gültiges JSON.");
  if (bezuegeParse.fehler) return { ok: false, status: 502, fehler: bezuegeParse.fehler };
  let bezuege = bezuegeParse.wert && typeof bezuegeParse.wert === "object" ? bezuegeParse.wert : leereBezuege();
  const aktuellesRoh = await liesOptional(github, "site/content/aktuelles.json", ref);
  const aktuellesParse = parseJsonText(aktuellesRoh, "Aktuelles auf main ist kein gültiges JSON.");
  if (aktuellesParse.fehler) return { ok: false, status: 502, fehler: aktuellesParse.fehler };
  let aktuelles = Array.isArray(aktuellesParse.wert) ? aktuellesParse.wert : [];
  let aktuellesSchmutzig = false;
  const bilder = extra.bilder || [];
  const neuePfade = new Set(bilder.map((bild) => bild.pfad));
  const masse = new Map(bilder.map((bild) => [bild.pfad, bild.masse]));
  const geladen = new Map();

  async function rohtext(slug) {
    const pfad = produktPfad(slug);
    if (dateiMap.has(pfad)) return dateiMap.get(pfad);
    return liesOptional(github, pfad, ref);
  }

  async function produktVon(slug, frisch = false) {
    if (!frisch && geladen.has(slug)) return geladen.get(slug);
    const text = await rohtext(slug);
    if (!text) {
      geladen.set(slug, null);
      return null;
    }
    try {
      const produkt = JSON.parse(text);
      geladen.set(slug, produkt);
      return produkt;
    } catch {
      return { __kaputt: true };
    }
  }

  for (const [pfad, text] of dateiMap) {
    if (!istProduktDatei(pfad)) continue;
    let nachher;
    try {
      nachher = JSON.parse(text);
    } catch {
      return { ok: false, status: 400, fehler: "Eine Produktdatei im Entwurf ist kein gültiges JSON." };
    }
    const vorherText = await liesOptional(github, pfad, ref);
    const vorher = vorherText ? JSON.parse(vorherText) : null;
    bezuege = bezuegeNachAenderung(bezuege, vorher, nachher);
    geladen.set(nachher.slug, nachher);
  }

  for (const paar of umbenennen) {
    const slugs = (bezuege.unter?.[paar.von] || []).slice();
    if (slugs.length > MAX_UMBENENNEN) {
      return {
        ok: false,
        status: 400,
        fehler: `„${paar.von}“ hängt an ${slugs.length} Produkten. Umbenennen und Umhängen gehen hier bis ${MAX_UMBENENNEN}, damit ein Commit reicht.`,
      };
    }
    for (const slug of slugs) {
      const produkt = await produktVon(slug);
      if (!produkt || produkt.__kaputt) {
        return { ok: false, status: 400, fehler: `${slug}: Die Produktdatei ist kein gültiges JSON.` };
      }
      const nachher = { ...geladen.get(slug), unterkategorie: paar.nach };
      bezuege = bezuegeNachAenderung(bezuege, geladen.get(slug), nachher);
      geladen.set(slug, nachher);
      dateiMap.set(produktPfad(slug), schreibeProduktJson(nachher));
    }
  }

  if (extra.taxonomie) {
    for (const aktion of extra.taxonomie.aktionen) {
      if (aktion?.typ !== "loeschen") continue;
      const name = String(aktion.name || "").replace(/\u00AD/g, "").trim();
      const fehler = pruefeLoeschen(bezuege, name, new Set());
      if (fehler) return { ok: false, status: 400, fehler };
    }
    dateiMap.set("site/taxonomie.json", jsonText(tax));
  }

  if (extra.aktuelles) {
    const gemischt = mischeAktuelles(aktuelles, extra.aktuelles);
    if (!gemischt.ok) return { ok: false, status: 400, fehler: gemischt.fehler };
    aktuelles = gemischt.aktuelles;
    aktuellesSchmutzig = true;
  }

  const produkte = extra.produkte || [];
  const nummern = new Map(Object.entries(bezuege.nummern || {}));
  const slugs = new Set(produkte.map((eintrag) => eintrag.slug));
  for (const liste of Object.values(bezuege.unter || {})) {
    for (const slug of liste) slugs.add(slug);
  }
  for (const eintrag of produkte) {
    const nummer = String(eintrag.felder.artikelnummer || "").trim();
    if (!nummer) continue;
    const belegt = nummern.get(nummer);
    if (belegt && belegt !== eintrag.slug) {
      return { ok: false, status: 400, fehler: `${eintrag.slug}: Artikelnummer ${nummer} gehört schon zu ${belegt}.` };
    }
    nummern.set(nummer, eintrag.slug);
  }

  for (const eintrag of produkte) {
    const vorher = eintrag.neu ? null : await produktVon(eintrag.slug, true);
    if (vorher?.__kaputt) return { ok: false, status: 400, fehler: `${eintrag.slug}: Die Produktdatei ist kein gültiges JSON.` };
    if (!eintrag.neu && !vorher) return { ok: false, status: 400, fehler: `${eintrag.slug}: Das Produkt gibt es auf main nicht.` };
    if (eintrag.neu && vorher) return { ok: false, status: 400, fehler: `${eintrag.slug}: Diese Seitenadresse gibt es schon.` };
    const stand = eintrag.neu ? null : (geladen.get(eintrag.slug) || vorher);
    const nachher = eintrag.neu ? neuesProdukt(eintrag.slug, eintrag.felder) : wendeProduktFelder(stand, eintrag.felder);
    nachher.slug = eintrag.slug;
    const bekanntePfade = new Set();
    for (const bild of vorher?.bilder || []) {
      if (bild?.pfad) bekanntePfade.add(bild.pfad);
      if (bild?.klein) bekanntePfade.add(bild.klein);
    }
    const fehler = pruefeProduktInhalt(nachher, { taxonomie: karten, slugs, nummern, bekanntePfade, neuePfade, masse });
    if (fehler) return { ok: false, status: 400, fehler: `${eintrag.slug}: ${fehler}` };
    if (nachher.papierkorb === true && vorher?.papierkorb !== true) {
      const treffer = trefferVerweise(
        bezuege,
        aktuelles,
        nachher.slug,
        String(vorher?.artikelnummer || nachher.artikelnummer || ""),
      );
      if (treffer.length && !eintrag.loesen) {
        const text = treffer.slice(0, 6).map((trefferEintrag) => (
          trefferEintrag.art === "aktuelles" ? `Aktuelles „${trefferEintrag.titel || trefferEintrag.slug}“` : trefferEintrag.slug
        )).join(", ");
        return {
          ok: false,
          status: 400,
          fehler: `${eintrag.slug} ist noch verknüpft (${text}). Erst lösen, dann in den Papierkorb.`,
          details: treffer,
        };
      }
      if (treffer.length && eintrag.loesen) {
        for (const trefferEintrag of treffer) {
          if (trefferEintrag.art !== "zubehoer") continue;
          const fremd = await produktVon(trefferEintrag.slug);
          if (!fremd || fremd.__kaputt) continue;
          const nummer = String(vorher?.artikelnummer || nachher.artikelnummer || "");
          const ohne = (liste) => (liste || []).filter((wert) => wert !== nachher.slug && wert !== nummer);
          const nachherFremd = { ...fremd, zubehoer: ohne(fremd.zubehoer), varianten: ohne(fremd.varianten) };
          bezuege = bezuegeNachAenderung(bezuege, fremd, nachherFremd);
          geladen.set(trefferEintrag.slug, nachherFremd);
          dateiMap.set(produktPfad(trefferEintrag.slug), schreibeProduktJson(nachherFremd));
        }
        aktuelles = aktuelles.map((zeile) => (zeile && zeile.slug === nachher.slug ? { ...zeile, sichtbar: false } : zeile));
        aktuellesSchmutzig = true;
      }
    }
    bezuege = bezuegeNachAenderung(bezuege, stand, nachher);
    geladen.set(eintrag.slug, nachher);
    dateiMap.set(produktPfad(eintrag.slug), schreibeProduktJson(nachher));
  }

  if (aktuellesSchmutzig) dateiMap.set("site/content/aktuelles.json", jsonText(aktuelles));

  if (extra.texte) {
    const texteRoh = await liesOptional(github, "site/texte.json", ref);
    const texteParse = parseJsonText(texteRoh, "Die Beschriftungen auf main sind kein gültiges JSON.");
    if (texteParse.fehler || !texteParse.wert) return { ok: false, status: 502, fehler: texteParse.fehler || "Die Beschriftungen fehlen." };
    const geprueft = pruefeTexte(texteParse.wert, extra.texte);
    if (!geprueft.ok) return { ok: false, status: 400, fehler: geprueft.fehler };
    dateiMap.set("site/texte.json", jsonText(geprueft.texte));
  }

  const vorherBezuege = bezuegeParse.wert || leereBezuege();
  if (stabilesJson(vorherBezuege) !== stabilesJson(bezuege)) {
    dateiMap.set("data/admin-bezuege.json", jsonText(bezuege));
  }
  return { ok: true, bilder };
}

export async function verarbeitePublish({ user, changes, message, github, extra = null }) {
  const ref = await github.liesRef();
  const kopf = await github.liesCommit(ref);
  let taxonomie;
  try {
    taxonomie = JSON.parse(await github.liesText("site/taxonomie.json", ref));
  } catch (error) {
    if (error?.status) throw error;
    return { ok: false, status: 502, fehler: "Die Taxonomie auf main ist kein gültiges JSON." };
  }
  const details = [];
  const dateien = [];
  for (const change of changes) {
    const pfad = produktPfad(change.slug);
    let text;
    try {
      text = await github.liesText(pfad, ref);
    } catch (error) {
      if (error?.status === 404) {
        details.push({ slug: change.slug, fehler: "Das Produkt gibt es auf main nicht." });
        continue;
      }
      throw error;
    }
    const geprueft = pruefeAenderung(text, change.patch, taxonomie);
    if (!geprueft.ok) {
      details.push({ slug: change.slug, fehler: geprueft.fehler });
      continue;
    }
    if (geprueft.geaendert) dateien.push({ pfad, text: geprueft.text });
  }
  if (details.length) {
    return { ok: false, status: 400, fehler: `${details[0].slug}: ${details[0].fehler}`, details };
  }
  const dateiMap = new Map(dateien.map((datei) => [datei.pfad, datei.text]));
  let bilder = [];
  if (extra) {
    const angewandt = await wendeStufe2({ github, ref, taxonomie, dateiMap, extra });
    if (!angewandt.ok) return angewandt;
    bilder = angewandt.bilder || [];
  }
  if (!dateiMap.size && !bilder.length) return { ok: false, status: 400, fehler: "Nichts zu veröffentlichen." };
  const eintraege = [];
  for (const [pfad, text] of dateiMap) {
    eintraege.push({ path: pfad, mode: "100644", type: "blob", sha: await github.blob(text) });
  }
  for (const bild of bilder) {
    eintraege.push({ path: bild.pfad, mode: "100644", type: "blob", sha: await github.blob(bild.base64, "base64") });
  }
  const baum = await github.baum(kopf.tree.sha, eintraege);
  const anzahl = dateiMap.size + bilder.length;
  const kurz = String(message || "").trim() || (anzahl === 1 ? "1 Datei aktualisiert" : `${anzahl} Dateien aktualisiert`);
  const sha = await github.commit({
    message: commitNachricht(user.name, kurz),
    tree: baum,
    parents: [ref],
  });
  await github.setzeRef(sha);
  return {
    ok: true,
    commitSha: sha,
    commitUrl: `https://github.com/${github.repo}/commit/${sha}`,
    filesChanged: anzahl,
  };
}

export async function ladeVerlauf(github) {
  const liste = await github.commits("site/content/produkte", 100);
  const commits = (Array.isArray(liste) ? liste : [])
    .map((commit) => ({
      sha: commit.sha,
      shortSha: String(commit.sha || "").slice(0, 7),
      message: String(commit.commit?.message || "").split("\n")[0],
      date: commit.commit?.author?.date || "",
      author: bearbeiterName(commit.commit?.message || "", commit.commit?.author?.name || commit.author?.login || ""),
    }))
    .filter((commit) => commit.message.startsWith("Admin:") && /^[0-9a-f]{40}$/.test(commit.sha))
    .slice(0, 15);
  return commits;
}

export async function verarbeiteRevert({ user, commitSha, github }) {
  if (typeof commitSha !== "string" || !/^[0-9a-f]{40}$/.test(commitSha)) {
    return { ok: false, status: 400, fehler: "Die Commit-Kennung ist ungültig." };
  }
  const commit = await github.liesCommitMitDateien(commitSha);
  const parent = commit.parents?.[0]?.sha;
  if (!parent || !/^[0-9a-f]{40}$/.test(parent)) {
    return { ok: false, status: 400, fehler: "Dieser Commit hat keinen Vorgänger." };
  }
  const dateien = Array.isArray(commit.files) ? commit.files : [];
  if (dateien.length >= 300) {
    return { ok: false, status: 400, fehler: "Dieser Commit ändert zu viele Dateien für ein sicheres Rückgängig." };
  }
  const aktionen = new Map();
  for (const datei of dateien) {
    const namen = [datei?.filename, datei?.previous_filename].filter((name) => istProduktDatei(name));
    for (const name of namen) {
      try {
        aktionen.set(name, { typ: "schreiben", text: await github.liesText(name, parent) });
      } catch (error) {
        if (error?.status === 404) aktionen.set(name, { typ: "loeschen" });
        else throw error;
      }
    }
  }
  if (!aktionen.size) return { ok: false, status: 400, fehler: "In diesem Commit liegen keine Produktänderungen." };
  const ref = await github.liesRef();
  const kopf = await github.liesCommit(ref);
  const eintraege = [];
  for (const [pfad, aktion] of aktionen) {
    if (aktion.typ === "loeschen") eintraege.push({ path: pfad, mode: "100644", type: "blob", sha: null });
    else eintraege.push({ path: pfad, mode: "100644", type: "blob", sha: await github.blob(aktion.text) });
  }
  const baum = await github.baum(kopf.tree.sha, eintraege);
  const sha = await github.commit({
    message: `Admin: Rückgängig (${commitSha.slice(0, 7)}) von ${sichererName(user.name)}`,
    tree: baum,
    parents: [ref],
  });
  await github.setzeRef(sha);
  return {
    ok: true,
    commitSha: sha,
    commitUrl: `https://github.com/${github.repo}/commit/${sha}`,
    filesChanged: aktionen.size,
  };
}

async function mitGit(request, env, arbeit) {
  if (!ursprungPasst(request)) return antwort({ ok: false, fehler: "Die Anfrage kommt nicht von dieser Seite." }, 403);
  const user = await benutzerAusAnfrage(request, env);
  if (!user) return antwort({ ok: false, fehler: "Bitte zuerst anmelden." }, 401);
  if (!env?.GITHUB_TOKEN) return antwort({ ok: false, fehler: "Das Veröffentlichen ist serverseitig nicht eingerichtet." }, 500);
  try {
    const ergebnis = await arbeit(user, standardGithub(env));
    if (!ergebnis.ok) return antwort({ ok: false, fehler: ergebnis.fehler, details: ergebnis.details }, ergebnis.status || 400);
    return antwort({
      ok: true,
      commitSha: ergebnis.commitSha,
      commitUrl: ergebnis.commitUrl,
      filesChanged: ergebnis.filesChanged,
    });
  } catch (error) {
    const fehler = gitFehler(error);
    return antwort({ ok: false, fehler: fehler.fehler }, fehler.status || 502);
  }
}

export function behandlePublish(request, env) {
  return mitGit(request, env, async (user, github) => {
    const gelesen = await leseJson(request);
    if (gelesen.fehler) return { ok: false, status: 400, fehler: gelesen.fehler };
    const geprueft = pruefeAuftrag(gelesen.wert);
    if (!geprueft.ok) return { ok: false, status: 400, fehler: geprueft.fehler };
    return verarbeitePublish({
      user,
      changes: geprueft.changes,
      message: geprueft.message,
      github,
      extra: geprueft.extra,
    });
  });
}

export async function behandleHistory(request, env) {
  const user = await benutzerAusAnfrage(request, env);
  if (!user) return antwort({ ok: false, fehler: "Bitte zuerst anmelden." }, 401);
  if (!env?.GITHUB_TOKEN) return antwort({ ok: false, fehler: "Der Verlauf ist serverseitig nicht eingerichtet." }, 500);
  try {
    return antwort({ ok: true, commits: await ladeVerlauf(standardGithub(env)) });
  } catch (error) {
    console.error("history", error?.status || "");
    return antwort({ ok: false, fehler: "Der Verlauf ist nicht erreichbar." }, 502);
  }
}

export async function behandleProdukt(request, env) {
  const user = await benutzerAusAnfrage(request, env);
  if (!user) return antwort({ ok: false, fehler: "Bitte zuerst anmelden." }, 401);
  if (!env?.GITHUB_TOKEN) return antwort({ ok: false, fehler: "Das Lesen ist serverseitig nicht eingerichtet." }, 500);
  const slug = new URL(request.url).searchParams.get("slug") || "";
  const pfad = produktPfad(slug);
  if (!pfad) return antwort({ ok: false, fehler: "Die Seitenadresse ist ungültig." }, 400);
  try {
    const text = await standardGithub(env).liesText(pfad, branchName(env));
    return antwort({ ok: true, produkt: JSON.parse(text) });
  } catch (error) {
    if (error?.status === 404) return antwort({ ok: false, fehler: "Das Produkt gibt es nicht." }, 404);
    console.error("produkt", error?.status || "");
    return antwort({ ok: false, fehler: "Das Produkt ist nicht erreichbar." }, 502);
  }
}

export function behandleRevert(request, env) {
  return mitGit(request, env, async (user, github) => {
    const gelesen = await leseJson(request);
    if (gelesen.fehler) return { ok: false, status: 400, fehler: gelesen.fehler };
    return verarbeiteRevert({ user, commitSha: gelesen.wert?.commitSha, github });
  });
}
