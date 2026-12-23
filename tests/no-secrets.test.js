import test from "node:test";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import fs from "node:fs";

// This repository is public. Fail loudly if a credential is ever staged or tracked.
const PATTERNS = [
  [/-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----(\\n|\s)*[A-Za-z0-9+/]{40,}/, "private key with key material"],
  [/"private_key"\s*:\s*"-----BEGIN/, "service-account JSON"],
  [/^\s*(PUBLITIO_API_SECRET|PUBLITIO_API_KEY|VIMEO_ACCESS_TOKEN|RESEND_API_KEY|FIREBASE_PRIVATE_KEY)\s*=\s*\S{8,}/m, "secret env assignment with a value"],
  [/AIza[0-9A-Za-z_-]{35}/, "Google API key"],
];

test("no tracked or staged file contains credentials", () => {
  const files = execSync("git ls-files --cached --others --exclude-standard", { encoding: "utf8" })
    .split("\n").filter(Boolean)
    .filter((f) => !/\.(png|jpe?g|webp|webm|mp4|ico|svg|woff2?|lock)$/i.test(f) && !f.endsWith("package-lock.json") && f !== "tests/no-secrets.test.js");
  const hits = [];
  for (const f of files) {
    if (!fs.existsSync(f)) continue;
    const text = fs.readFileSync(f, "utf8");
    for (const [re, label] of PATTERNS) if (re.test(text)) hits.push(`${f}: ${label}`);
  }
  assert.deepEqual(hits, []);
});
