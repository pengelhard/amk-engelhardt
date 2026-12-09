import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { cookieBannerIssues, collectInvariantIssues, robotsIssues, root } from "./lib.mjs";

test("robots.txt bleibt die bewusste Sperre", () => {
  assert.deepEqual(robotsIssues(fs.readFileSync("robots.txt", "utf8")), []);
  assert.ok(robotsIssues("User-agent: *\nAllow: /").length > 0);
});

test("kein Cookie-Banner, noindex bleibt in der Prüfung", () => {
  assert.deepEqual(cookieBannerIssues("<p>Keine Werbung</p>", "probe"), []);
  assert.equal(cookieBannerIssues('<script src="https://cdn.example/cookieconsent.js"></script>').length, 1);
  const { issues } = collectInvariantIssues(path.join(root, "dist"));
  assert.equal(issues.some((issue) => /Cookie-Banner/.test(issue)), false);
  assert.equal(issues.some((issue) => /noindex/.test(issue)), false);
});
