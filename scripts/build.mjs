import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { root } from "./lib.mjs";

const issues = [];
for (const rel of ["index.html", "robots.txt", ".nojekyll"]) {
  if (!fs.existsSync(path.join(root, rel))) issues.push(`Build: ${rel} fehlt`);
}
if (fs.existsSync(path.join(root, "_config.yml"))) {
  issues.push("Build: _config.yml darf nicht liegen");
}

for (const script of ["generate-produkte.mjs", "pruefe-produkte.mjs", "pruefe-produkt.mjs"]) {
  const result = spawnSync(process.execPath, [path.join(root, "scripts", script), ...(script.startsWith("generate") ? ["--check"] : [])], {
    cwd: root,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    issues.push((result.stderr || result.stdout || `${script} fehlgeschlagen`).trim());
  }
}

if (issues.length > 0) {
  for (const issue of issues) console.error(issue);
  console.error("Build: fehlgeschlagen");
  process.exit(1);
}
console.log("Build: ok (statische Seiten, nichts zu kompilieren, ohne Umgebungsvariablen und ohne Secrets)");
