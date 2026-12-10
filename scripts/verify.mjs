import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

function run(label, script) {
  console.log(`\n== ${label} ==`);
  const result = spawnSync(process.execPath, [path.join(here, script)], {
    cwd: root,
    stdio: "inherit",
  });
  return result.status === 0;
}

function runTests() {
  console.log("\n== Tests ==");
  const files = fs.readdirSync(here)
    .filter((name) => name.endsWith(".test.mjs"))
    .sort()
    .map((name) => path.join(here, name));
  const testDir = path.join(root, "test");
  if (fs.existsSync(testDir)) {
    for (const name of fs.readdirSync(testDir).filter((eintrag) => eintrag.endsWith(".test.mjs")).sort()) {
      files.push(path.join(testDir, name));
    }
  }
  const result = spawnSync(process.execPath, ["--test", ...files], {
    cwd: root,
    stdio: "inherit",
  });
  if (result.status !== 0) {
    console.error("Tests: fehlgeschlagen");
    return false;
  }
  console.log("Tests: ok");
  return true;
}

const lintOk = run("Lint", "lint.mjs");
console.log("\n== Typecheck ==");
console.log("Typecheck: entfällt (kein TypeScript im Repo)");
const buildOk = run("Build", "build.mjs");
const testsOk = runTests();
const invariantsOk = run("Invarianten", "check-invariants.mjs");
const scopeOk = run("Umfang", "check-scope.mjs");

console.log("\n---");
console.log(`Lint: ${lintOk ? "ok" : "fehlgeschlagen"}`);
console.log("Typecheck: entfällt (kein TypeScript im Repo)");
console.log(`Tests: ${testsOk ? "ok" : "fehlgeschlagen"}`);
console.log(`Build: ${buildOk ? "ok" : "fehlgeschlagen"}`);
console.log(`Invarianten: ${invariantsOk ? "ok" : "fehlgeschlagen"}`);
console.log(`Umfang: ${scopeOk ? "ok" : "fehlgeschlagen"}`);

if (!lintOk || !testsOk || !buildOk || !invariantsOk || !scopeOk) {
  console.error("Ergebnis: rot");
  process.exit(1);
}
console.log("Ergebnis: grün");
