import fs from "node:fs";
import path from "node:path";
import { validateConfigurationSource } from "./vendor/pagescms-konfiguration.mjs";
import { root } from "./lib.mjs";

/** Stand von hunvreus/pagescms, aus dem der Validator gebaut ist. */
export const PAGESCMS_STAND = "ece554914e9ecb3b70263cd84bf78448ed738b87";

export function pagesCmsDiagnosen(text) {
  return validateConfigurationSource(text).diagnostics.map((eintrag) => ({
    schwere: eintrag.severity,
    code: eintrag.code,
    meldung: eintrag.message,
  }));
}

export function pagesCmsFehler(text) {
  return pagesCmsDiagnosen(text)
    .filter((eintrag) => eintrag.schwere === "error")
    .map((eintrag) => `.pages.yml: ${eintrag.meldung}`);
}

export function pruefePagesCms(start = root) {
  const datei = path.join(start, ".pages.yml");
  if (!fs.existsSync(datei)) return [".pages.yml fehlt"];
  return pagesCmsFehler(fs.readFileSync(datei, "utf8"));
}
