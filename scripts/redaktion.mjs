import fs from "node:fs";
import path from "node:path";
import { root } from "./lib.mjs";
import { pruefePagesCms } from "./pages-cms-konfiguration.mjs";

const VERBOTEN = /einkauf|fahrgestell|fahrgestellnummer|vin|geheimnis|passwort|api[_-]?key/i;

export const CMS_URL = "https://app.pagescms.org/github/pengelhard/amk-engelhardt/main";
const CMS_OHNE_GITHUB = ["https://app.pagescms.org", "/pengelhard/"].join("");

function textDateien(start) {
  const aus = new Set([".git", "node_modules"]);
  const liste = [];
  const geh = (dir) => {
    for (const name of fs.readdirSync(dir)) {
      if (aus.has(name)) continue;
      const abs = path.join(dir, name);
      if (fs.statSync(abs).isDirectory()) geh(abs);
      else liste.push(abs);
    }
  };
  geh(start);
  return liste;
}

export function feldNamen(text) {
  return [...String(text).matchAll(/^\s*- name:\s*([A-Za-z0-9_-]+)\s*$/gm)].map((treffer) => treffer[1]);
}

export function pruefeRedaktion(start = root) {
  const issues = [];
  issues.push(...pruefePagesCms(start));
  const yml = fs.readFileSync(path.join(start, ".pages.yml"), "utf8");
  for (const name of feldNamen(yml)) {
    if (VERBOTEN.test(name)) issues.push(`.pages.yml: Feld „${name}“ ist verboten`);
  }
  if (!yml.includes("type: reference") || !yml.includes("collection: produkte")) {
    issues.push(".pages.yml: Zubehör braucht ein Referenzfeld auf Produkte");
  }
  for (const feld of ["angebotspreis", "streichpreis", "zgg", "nutzlast", "ladeflaeche", "baujahr", "tuevBis", "zustand"]) {
    if (!feldNamen(yml).includes(feld)) issues.push(`.pages.yml: Feld „${feld}“ fehlt`);
  }
  if (!/^\s*- name: von\s*$/m.test(yml)) issues.push(".pages.yml: Feld „von“ fehlt");
  const seite = fs.readFileSync(path.join(start, ".github/workflows/site.yml"), "utf8");
  const pruefung = fs.readFileSync(path.join(start, ".github/workflows/verify.yml"), "utf8");
  if (!seite.includes("actions/deploy-pages@")) issues.push("site.yml veröffentlicht nicht über die Action");
  if (!/schedule:/.test(seite) || !/cron:/.test(seite)) issues.push("site.yml hat keinen täglichen Lauf");
  if (pruefung.includes("deploy-pages") || pruefung.includes("upload-pages-artifact")) {
    issues.push("verify.yml darf nicht veröffentlichen");
  }
  if (seite.includes("${{ secrets.") || pruefung.includes("${{ secrets.")) {
    issues.push("Workflows dürfen keine Secrets lesen");
  }
  const admin = path.join(start, "admin/index.html");
  if (!fs.existsSync(admin)) issues.push("admin/index.html fehlt");
  else {
    const html = fs.readFileSync(admin, "utf8");
    if (!html.includes(CMS_URL)) issues.push("admin/index.html verlinkt Pages CMS nicht");
    if (!/noindex\s*,\s*nofollow/i.test(html)) issues.push("admin/index.html ohne noindex");
    if (!html.includes("Produkte") || !html.includes("Aktuelles")) {
      issues.push("admin/index.html nennt die Bereiche nicht");
    }
  }
  const cms = path.join(start, "admin/cms/index.html");
  if (!fs.existsSync(cms) || !fs.readFileSync(cms, "utf8").includes(CMS_URL)) {
    issues.push("admin/cms/index.html fehlt als Pages-CMS-Notausgang");
  }
  const setup = path.join(start, "docs/admin-setup.md");
  if (!fs.existsSync(setup)) issues.push("docs/admin-setup.md fehlt");
  else {
    const text = fs.readFileSync(setup, "utf8");
    for (const name of ["ADMIN_SESSION_SECRET", "ADMIN_USERS_JSON", "GITHUB_TOKEN"]) {
      if (!text.includes(name)) issues.push(`docs/admin-setup.md nennt ${name} nicht`);
    }
  }
  const headers = path.join(start, "_headers");
  if (!fs.existsSync(headers) || !fs.readFileSync(headers, "utf8").includes("X-Robots-Tag: noindex, nofollow")) {
    issues.push("_headers setzt X-Robots-Tag nicht");
  }
  for (const rel of ["functions/api/admin/_lib.js", "functions/api/admin/login.js", "functions/api/admin/publish.js", "functions/_middleware.js"]) {
    if (!fs.existsSync(path.join(start, rel))) issues.push(`${rel} fehlt`);
  }
  for (const datei of textDateien(start)) {
    if (path.extname(datei).toLowerCase().match(/\.(webp|png|jpg|jpeg|gif|avif|woff2|ico)$/)) continue;
    let text;
    try {
      const buf = fs.readFileSync(datei);
      if (buf.includes(0)) continue;
      text = buf.toString("utf8");
    } catch {
      continue;
    }
    const relativ = path.relative(start, datei).split(path.sep).join("/");
    if (text.includes(CMS_OHNE_GITHUB)) {
      issues.push(`${relativ}: Pages-CMS-Adresse ohne /github/`);
    }
    if (!relativ.startsWith("scripts/vendor/") && /pbkdf2\$\d+\$[0-9a-fA-F]{16,}\$[0-9a-fA-F]{32,}/.test(text)) {
      issues.push(`${relativ}: Passwort-Hash im Repo`);
    }
  }
  return issues;
}
