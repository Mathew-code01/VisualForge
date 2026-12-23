import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : e.name.endsWith(".css") ? [path.join(dir, e.name)] : []
  );
}

// Strip comments and strings, then require { and } to balance at the end of every stylesheet.
// An unclosed @media block silently swallows every rule after it.
test("every stylesheet has balanced braces and never nests @media inside an unclosed block", () => {
  const problems = [];
  for (const file of walk("src/styles")) {
    const css = fs.readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/"[^"]*"|'[^']*'/g, '""');
    let depth = 0;
    for (const ch of css) {
      if (ch === "{") depth += 1;
      if (ch === "}") depth -= 1;
      if (depth < 0) break;
    }
    if (depth !== 0) problems.push(`${file}: unbalanced (${depth > 0 ? depth + " unclosed" : "extra }"})`);
    if (/@media[^{]*\{\s*@media/.test(css)) problems.push(`${file}: @media nested directly inside @media (likely a missing brace)`);
  }
  assert.deepEqual(problems, []);
});
