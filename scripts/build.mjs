import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { schreibeAdminInhalte, schreibeAdminKatalog } from "./admin-index.mjs";
import { root } from "./lib.mjs";

const issues = [];
for (const rel of ["index.html", "robots.txt", ".nojekyll", "site/brand.json"]) {
  if (!fs.existsSync(path.join(root, rel))) issues.push(`Build: ${rel} fehlt`);
}
if (fs.existsSync(path.join(root, "_config.yml"))) {
  issues.push("Build: _config.yml darf nicht liegen");
}

if (issues.length === 0) {
  const result = spawnSync(process.execPath, [path.join(root, "engine/build/build.mjs")], {
    cwd: root,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    issues.push((result.stderr || result.stdout || "engine/build/build.mjs fehlgeschlagen").trim());
  } else if (result.stdout) process.stdout.write(result.stdout);
}

for (const script of ["pruefe-produkte.mjs", "pruefe-produkt.mjs"]) {
  if (issues.length) break;
  const result = spawnSync(process.execPath, [path.join(root, "scripts", script)], {
    cwd: root,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    issues.push((result.stderr || result.stdout || `${script} fehlgeschlagen`).trim());
  }
}

if (issues.length === 0) {
  const dist = path.join(root, "dist");
  const distAdmin = path.join(dist, "admin");
  fs.mkdirSync(distAdmin, { recursive: true });
  const tokens = fs.readFileSync(path.join(root, "site/theme/tokens.css"), "utf8");
  const css = fs.readFileSync(path.join(root, "admin/admin.css"), "utf8");
  fs.writeFileSync(path.join(distAdmin, "admin.css"), `${tokens}\n${css}`);
  fs.copyFileSync(path.join(root, "admin/admin.js"), path.join(distAdmin, "admin.js"));
  for (const name of ["entwurf-kern.mjs", "bildeditor.mjs", "produkt-editor.mjs", "aktion-editor.mjs", "overlay.js", "overlay.css"]) {
    fs.copyFileSync(path.join(root, "admin", name), path.join(distAdmin, name));
  }
  fs.copyFileSync(path.join(root, "_headers"), path.join(dist, "_headers"));
  schreibeAdminKatalog(root, dist);
  schreibeAdminInhalte(root, dist);
}

if (issues.length > 0) {
  for (const issue of issues) console.error(issue);
  console.error("Build: fehlgeschlagen");
  process.exit(1);
}
console.log("Build: dist geschrieben, ohne Umgebungsvariablen und ohne Secrets");
