import fs from "node:fs";

export function pruefeSchema(daten, schema, pfad = "daten") {
  const issues = [];
  if (!schema || typeof schema !== "object") return issues;
  if (schema.enum) {
    if (!schema.enum.includes(daten)) issues.push(`${pfad}: Wert nicht erlaubt`);
    return issues;
  }
  const types = schema.type ? (Array.isArray(schema.type) ? schema.type : [schema.type]) : [];
  if (types.includes("array") || schema.type === "array") {
    if (!Array.isArray(daten)) {
      issues.push(`${pfad}: Liste erwartet`);
      return issues;
    }
    if (schema.items) {
      daten.forEach((item, index) => issues.push(...pruefeSchema(item, schema.items, `${pfad}[${index}]`)));
    }
    return issues;
  }
  if (types.includes("object") || schema.properties || schema.required) {
    if (!daten || typeof daten !== "object" || Array.isArray(daten)) {
      issues.push(`${pfad}: Objekt erwartet`);
      return issues;
    }
    for (const key of schema.required || []) {
      if (daten[key] === undefined || daten[key] === null && !(schema.properties?.[key]?.type || []).includes?.("null")) {
        if (daten[key] === undefined) issues.push(`${pfad}.${key} fehlt`);
      }
    }
    for (const [key, sub] of Object.entries(schema.properties || {})) {
      if (daten[key] === undefined) continue;
      issues.push(...pruefeSchema(daten[key], sub, `${pfad}.${key}`));
    }
    return issues;
  }
  if (types.length) {
    const ok = types.some((typ) => {
      if (typ === "null") return daten === null;
      if (typ === "array") return Array.isArray(daten);
      return typeof daten === typ;
    });
    if (!ok) issues.push(`${pfad}: Typ`);
  }
  if (typeof schema.minLength === "number" && String(daten).length < schema.minLength) {
    issues.push(`${pfad}: zu kurz`);
  }
  return issues;
}

export function ladeSchema(datei) {
  return JSON.parse(fs.readFileSync(datei, "utf8"));
}
