import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

// Runs against the built site (npm test builds first).
const dist = new URL("../dist/", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, dist), "utf8");
const home = read("index.html");
const css = readdirSync(new URL("_astro/", dist)).filter((f) => f.endsWith(".css")).map((f) => read(`_astro/${f}`)).join("\n");
const section = home.match(/<section[^>]*id="testimonials"[\s\S]*?<\/section>/)?.[0] ?? "";
const cards = [...section.matchAll(/<figure class="testimonial-card"[\s\S]*?<\/figure>/g)].map((m) => m[0]);

test("each visible review is one card: mark, quote, then attribution", () => {
  assert.ok(cards.length >= 1, "no review cards rendered");
  for (const card of cards) {
    const order = ["quote-mark", "quote-text", "quote-attribution"].map((c) => card.indexOf(`class="${c}`));
    assert.ok(order.every((i) => i >= 0) && order[0] < order[1] && order[1] < order[2], order.join(","));
  }
});

test("a review with a brand logo shows it in the attribution mark", () => {
  const matt = cards.find((c) => c.includes("Matt Lindner"))!;
  assert.match(matt, /<img[^>]*class="attribution-logo"[^>]*src="\/media\/uploads\/crafthouse-cocktails-logo\.png"/);
  assert.match(matt, /<img[^>]*alt=""/); // decorative: the brand is named in the text beside it
  assert.doesNotMatch(matt, /attribution-avatar/);
  const text = matt.replace(/<[^>]+>/g, "").replace(/\s+/g, " ");
  assert.match(text, /Matt Lindner — Co-Founder, Crafthouse Cocktails/);
});

test("reviews stack in one full-width column, left-aligned", () => {
  const list = [...css.matchAll(/\.testimonials-grid\{([^}]*)\}/g)].map((m) => m[1]).join(";");
  assert.match(list, /grid-template-columns:1fr/);
  const card = [...css.matchAll(/\.testimonial-card\{([^}]*)\}/g)].map((m) => m[1]).join(";");
  assert.doesNotMatch(card, /text-align:center/);
});

test("reviews carry no dates", () => {
  assert.doesNotMatch(section, /<time\b/);
});
