import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

// Runs against the built site (npm test builds first).
const dist = new URL("../dist/", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, dist), "utf8");
const pages = ["index.html", "links/index.html", "privacy/index.html", "404.html", "500.html", "thank-you/index.html"];
const css = readdirSync(new URL("_astro/", dist)).filter((f) => f.endsWith(".css")).map((f) => read(`_astro/${f}`)).join("\n");
const all = css + pages.map((p) => (read(p).match(/<style[^>]*>[\s\S]*?<\/style>/g) ?? []).join("\n")).join("\n");

test("no surface uses a solid offset shadow", () => {
  const offset = all.match(/(box-shadow:|--shadow[\w-]*:)\s*-?[1-9][\d.]*(px|rem) -?[1-9][\d.]*(px|rem)( 0)?[ ;}#]/g) ?? [];
  assert.deepEqual(offset, []);
});

test("controls and cards do not shift position or tilt", () => {
  assert.doesNotMatch(all, /translate\(-?\d+px,\s*-?\d+px\)/);
  assert.doesNotMatch(all, /rotate\(-?[4-9]deg\)/);
});

test("no page carries a sticker badge", () => {
  for (const page of pages) assert.doesNotMatch(read(page), /class="[^"]*sticker/, page);
});

test("structural lines are hairlines", () => {
  assert.doesNotMatch(all, /[23]\.5px solid/);
  assert.match(all, /--border-neo:\s*1px solid/);
});

test("the home page keeps its sections and actions", () => {
  const html = read("index.html");
  for (const id of ["home", "stats", "portfolio", "services", "process", "contact"]) assert.ok(html.includes(`id="${id}"`), id);
  const hero = html.match(/<section[^>]*id="home"[\s\S]*?<\/section>/)![0];
  assert.ok(hero.includes("Book Project") && hero.includes("View Work"));
  assert.match(html, /id="contact-form"[\s\S]*?type="submit"[\s\S]*?<\/form>/);
});

test("the large status numeral is centered with the rest of the page", () => {
  assert.match(all, /\.error-code(,[^{}]+)?\{[^}]*margin(-inline|-left)?:[^;}]*auto/);
});
