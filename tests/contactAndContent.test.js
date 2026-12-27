import test from "node:test";
import assert from "node:assert/strict";
import { createRateLimiter, validateContact } from "../server/functions/contact.js";
import { validateSiteContent } from "../server/functions/content.js";
import { validateContactForm } from "../src/services/contactService.js";
import { DEFAULT_SITE_CONTENT, mergeSiteContent } from "../src/config/defaultContent.js";

test("validateContact accepts valid briefs and rejects invalid or honeypot submissions", () => {
  const valid = validateContact({
    name: "Jane Doe",
    email: "jane@example.com",
    projectType: "Commercial editing",
    message: "We need a 60-second campaign film edit for Q1.",
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.data.email, "jane@example.com");

  const bot = validateContact({
    name: "Spam Bot",
    email: "spam@example.com",
    message: "This is a bot message with enough length.",
    website: "https://spam.example",
  });
  assert.equal(bot.ok, false);
  assert.equal(bot.status, 400);

  const badEmail = validateContact({
    name: "Jane",
    email: "not-an-email",
    message: "Valid message body text.",
  });
  assert.equal(badEmail.ok, false);
});

test("createRateLimiter blocks requests exceeding limit within window", () => {
  let time = 1000;
  const allow = createRateLimiter({ limit: 2, windowMs: 10000, now: () => time });

  assert.equal(allow("1.2.3.4"), true);
  assert.equal(allow("1.2.3.4"), true);
  assert.equal(allow("1.2.3.4"), false);
  assert.equal(allow("5.6.7.8"), true);

  time += 10001;
  assert.equal(allow("1.2.3.4"), true);
});

test("client validateContactForm flags missing required fields", () => {
  const errors = validateContactForm({ name: "A", email: "bad", projectType: "", message: "short" });
  assert.ok(errors.name);
  assert.ok(errors.email);
  assert.ok(errors.projectType);
  assert.ok(errors.message);

  const okErrors = validateContactForm({
    name: "Alex Morgan",
    email: "alex@studio.com",
    projectType: "Commercial editing",
    message: "Looking for an edit on a 90s launch film.",
  });
  assert.deepEqual(okErrors, {});
});

test("validateSiteContent sanitizes allowed CMS sections and rejects malformed payloads", () => {
  assert.equal(validateSiteContent(null).ok, false);
  assert.equal(validateSiteContent({ services: "invalid" }).ok, false);

  const result = validateSiteContent({
    home: { kicker: "  Updated kicker  ", injected: 123 },
    services: [{ id: "s1", name: "  Film Editing ", summary: "Tight cuts", includes: ["Edit", ""] }],
  });
  assert.equal(result.ok, true);
  assert.equal(result.data.home.kicker, "Updated kicker");
  assert.equal("injected" in result.data.home, false);
  assert.deepEqual(result.data.services[0].includes, ["Edit"]);
});

test("mergeSiteContent preserves defaults for omitted fields", () => {
  const merged = mergeSiteContent({ home: { kicker: "Custom kicker" } });
  assert.equal(merged.home.kicker, "Custom kicker");
  assert.equal(merged.home.headlineEmphasis, DEFAULT_SITE_CONTENT.home.headlineEmphasis);
  assert.equal(merged.services.length, DEFAULT_SITE_CONTENT.services.length);
});
