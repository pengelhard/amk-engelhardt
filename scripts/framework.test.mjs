import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { root } from "./lib.mjs";
import { kontrastProbleme } from "../engine/build/checks/contrast.mjs";
import { reinheit } from "../engine/build/checks/purity.mjs";
import { pruefeSchema, ladeSchema } from "../engine/build/checks/schema.mjs";
import { robotsText } from "../engine/build/robots.mjs";
import { navigationsZiele, shellHtml } from "../engine/build/render/shell.mjs";

test("Farbpaare halten WCAG AA", () => {
  const css = fs.readFileSync(path.join(root, "site/theme/tokens.css"), "utf8");
  assert.deepEqual(kontrastProbleme(css), []);
});

test("die Engine enthält keine Marke", () => {
  assert.deepEqual(reinheit(path.join(root, "engine")), []);
});

test("Robots folgt der Indexierung", () => {
  assert.equal(robotsText(false), "User-agent: *\nDisallow: /\n");
  assert.match(robotsText(true), /Disallow: \/admin\//);
  assert.equal(fs.readFileSync(path.join(root, "robots.txt"), "utf8").includes("Disallow: /"), true);
});

test("Marke und Preis bleiben aus, Module schalten die Navigation", () => {
  const brand = JSON.parse(fs.readFileSync(path.join(root, "site/brand.json"), "utf8"));
  const texte = JSON.parse(fs.readFileSync(path.join(root, "site/texte.json"), "utf8"));
  assert.equal(brand.indexieren, false);
  assert.equal(brand.preiseAnzeigen, false);
  assert.equal(brand.formular.typ, "mailto");
  assert.deepEqual(pruefeSchema(brand, ladeSchema(path.join(root, "engine/schema/brand.schema.json"))), []);
  const ohneMiete = navigationsZiele({ ...brand, texte, modul: { ...brand.modul, mieten: false } });
  assert.equal(ohneMiete.some((ziel) => ziel.href === "mieten/"), false);
  const html = shellHtml({ site: { ...brand, texte, modul: { ...brand.modul, suche: false } } }).kopf;
  assert.equal(html.includes("kopf-suche"), false);
});

test("der Katalog-Stand darf nicht wachsen", () => {
  const zeilen = fs.readFileSync(path.join(root, "css/legacy-katalog.css"), "utf8").split("\n").length;
  assert.ok(zeilen <= 5054, String(zeilen));
});

test("alter Korb wandert in den neuen Speicher", () => {
  const store = { "alt-korb": JSON.stringify([{ id: "kauf:probe:im:staender:3", name: "Feld", qty: 2, kat: "bauzaun" }]) };
  const knoten = () => ({
    className: "",
    hidden: true,
    textContent: "",
    innerHTML: "",
    setAttribute() {},
    addEventListener() {},
    focus() {},
    classList: { add() {}, remove() {} },
    querySelector() { return knoten(); },
  });
  const context = {
    localStorage: {
      getItem(key) { return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null; },
      setItem(key, value) { store[key] = String(value); },
    },
    document: {
      querySelectorAll() { return []; },
      createElement() { return knoten(); },
      body: { appendChild() {} },
      addEventListener() {},
    },
  };
  context.window = {
    SITE: {
      legacyCartKey: "alt-korb",
      legacyMetaKey: "alt-meta",
      cartKey: "neu-korb",
      texte: { anfrageLeer: "leer", anfrageZahl: "{n}", gelegt: "gelegt", liegt: "liegt", liegen: "liegen", und: "und", weitere: "weitere", weiter: "weiter", zurAnfrage: "zur" },
    },
    document: context.document,
    localStorage: context.localStorage,
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(root, "engine/js/core/cart.js"), "utf8"), context);
  const geladen = context.window.CART.load();
  assert.equal(geladen[0].id, "kauf:probe:im:staender:3");
  assert.equal(geladen[0].qty, 2);
  context.window.CART.save(geladen, true);
  const spiegel = JSON.parse(store["neu-korb"]);
  assert.equal(spiegel.schema, 2);
  assert.equal(spiegel.items[0].legacy.id, "kauf:probe:im:staender:3");
  store["alt-korb"] = "[]";
  const zurueck = context.window.CART.load();
  assert.equal(zurueck[0].id, "kauf:probe:im:staender:3");
});

test("Danke sagt nicht, die Mail sei angekommen", () => {
  const text = fs.readFileSync(path.join(root, "anfrage/danke/index.html"), "utf8");
  assert.equal(/angekommen/i.test(text), false);
  const impressum = fs.readFileSync(path.join(root, "impressum/index.html"), "utf8");
  assert.match(impressum, /Oberer Kesselweg 1/);
  assert.equal(impressum.includes("site/content/produkte"), false);
});
