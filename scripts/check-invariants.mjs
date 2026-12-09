import fs from "node:fs";
import path from "node:path";
import { collectInvariantIssues, forbiddenFilename, root, secretHits, walkFiles } from "./lib.mjs";

const dist = path.join(root, "dist");
const start = fs.existsSync(path.join(dist, "index.html")) ? dist : root;
const { issues, exceptions } = collectInvariantIssues(start);

if (start !== root) {
  for (const file of walkFiles(root)) {
    if (forbiddenFilename(file.name)) {
      issues.push(`${file.rel}: Dateiname sieht nach Zugangsdaten aus`);
      continue;
    }
    const buf = fs.readFileSync(file.abs);
    if (buf.includes(0)) continue;
    const text = buf.toString("utf8");
    for (const hit of secretHits(text)) issues.push(`${file.rel}: mögliches Geheimnis (${hit})`);
  }
}

for (const exception of exceptions) {
  console.log(`Bekannte Ausnahme, nicht geändert: ${exception}`);
}
if (issues.length > 0) {
  for (const issue of issues) console.error(issue);
  console.error(`Invarianten: ${issues.length} Problem(e)`);
  process.exit(1);
}
console.log("Invarianten: ok");
