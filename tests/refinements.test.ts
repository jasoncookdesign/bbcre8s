import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

// Runs against the built site (npm test builds first).
const dist = new URL("../dist/", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, dist), "utf8");
const home = read("index.html");
const links = read("links/index.html");
const css = readdirSync(new URL("_astro/", dist)).filter((f) => f.endsWith(".css")).map((f) => read(`_astro/${f}`)).join("\n");
const pictograph = /(?![©®↗▶✓✔✕])\p{Extended_Pictographic}/u;
const visible = (html: string) => html.replace(/<(script|style)[\s\S]*?<\/\1>/g, "");

test("booking is the first and filled action in the hero", () => {
  const hero = home.match(/<section[^>]*id="home"[\s\S]*?<\/section>/)![0];
  const buttons = [...hero.matchAll(/<a[^>]*class="btn (btn-[\w-]+)"[^>]*>\s*([^<]+?)\s*<\/a>/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(buttons, [["btn-primary", "Book Project"], ["btn-ghost", "View Work"]]);
});

test("the portfolio keeps two columns on the narrowest phones", () => {
  assert.doesNotMatch(css, /\.portfolio-grid\{grid-template-columns:1fr[;}]/);
});

test("home and links pages draw icons as line art, with no emoji", () => {
  for (const html of [home, links]) assert.doesNotMatch(visible(html), pictograph);
});

test("each service shows its own line icon", () => {
  const icons = [...home.matchAll(/class="service-icon"[^>]*>\s*(<svg[\s\S]*?<\/svg>)/g)].map((m) => m[1]);
  assert.equal(icons.length, (home.match(/class="service-card"/g) ?? []).length);
  const names = icons.map((svg) => svg.match(/data-icon="([\w-]+)"/)![1]);
  assert.deepEqual(names, ["video", "camera", "calendar", "plane", "repeat"]);
});

test("every links-page button carries a line icon", () => {
  const buttons = [...links.matchAll(/<a class="bio-link[^>]*>([\s\S]*?)<\/a>/g)].map((m) => m[1]);
  assert.ok(buttons.length >= 4);
  for (const inner of buttons) assert.match(inner, /<svg[^>]*data-icon="[\w-]+"/);
});

test("the hero booking button is a light fill that stands out on the dark ground", () => {
  assert.match(css, /\.hero \.btn-primary\{[^}]*background:var\(--bg\)/);
});
