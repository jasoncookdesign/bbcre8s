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
  const buttons = [...hero.matchAll(/<a href="([^"]+)" class="btn (btn-[\w-]+)"[^>]*>\s*([^<]+?)\s*<\/a>/g)].map((m) => [m[2], m[3], m[1]]);
  assert.deepEqual(buttons, [["btn-primary", "Book Project", "#contact"], ["btn-ghost", "View Work", "#portfolio"]]);
});

test("the portfolio keeps two shrinkable columns down to the narrowest phones", () => {
  const columns = [...css.matchAll(/\.portfolio-grid\{[^}]*?grid-template-columns:([^;}]+)/g)].map((m) => m[1]);
  assert.equal(columns.at(-1), "repeat(2,minmax(0,1fr))", columns.join(" | "));
});

test("long unbroken captions wrap inside their tile", () => {
  for (const name of ["tile-caption", "tile-category-chip"]) {
    assert.match(css, new RegExp(`\\.${name}[^{}]*\\{[^}]*overflow-wrap:anywhere`), name);
  }
});

test("the hero subheadline is sized to fit one phone line", () => {
  assert.match(css, /\.hero-subheadline\{font-size:clamp\([^}]*letter-spacing:\.1em/);
});

test("home and links pages draw icons as line art, with no emoji", () => {
  for (const html of [home, links]) assert.doesNotMatch(visible(html), pictograph);
});

test("each service shows its own line icon", () => {
  const icons = [...home.matchAll(/class="service-icon"[^>]*>\s*(<svg[\s\S]*?<\/svg>)/g)].map((m) => m[1]);
  assert.equal(icons.length, (home.match(/class="service-card"/g) ?? []).length);
  for (const svg of icons) assert.match(svg, /<(path|rect|circle)\b/);
  const names = icons.map((svg) => svg.match(/data-icon="([\w-]+)"/)![1]);
  assert.deepEqual(names, ["video", "camera", "calendar", "plane", "repeat"]);
});

test("every links-page button carries a line icon", () => {
  const buttons = [...links.matchAll(/<a class="bio-link[^>]*>([\s\S]*?)<\/a>/g)].map((m) => m[1]);
  assert.ok(buttons.length >= 4);
  for (const inner of buttons) assert.match(inner, /<svg[^>]*data-icon="[\w-]+"[^>]*>\s*<(path|rect|circle)\b/);
});

test("the hero booking button is a light fill that stands out on the dark ground", () => {
  assert.match(css, /\.hero \.btn-primary\{[^}]*background:var\(--bg\)/);
});

const source = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("the editor guide and hint name every icon the site can draw", () => {
  const block = source("src/components/brand/Icon.astro").match(/const shapes = \{([\s\S]*?)\n\};/)![1];
  const names = [...block.matchAll(/^\s+([\w-]+):/gm)].map((m) => m[1]);
  assert.ok(names.length >= 8);
  const guide = source("docs/CONTENT_EDITOR_GUIDE.md");
  const hint = source("public/admin/config.yml").match(/name: icon,[^\n]*hint: "([^"]+)"/)![1];
  for (const name of names) {
    assert.ok(guide.includes(`\`${name}\``), `guide: ${name}`);
    assert.ok(hint.includes(name), `hint: ${name}`);
  }
});

test("the editor's link examples match what each hero button does", () => {
  const config = source("public/admin/config.yml");
  const examples = [...config.matchAll(/label: "(Primary|Secondary) button"[\s\S]*?Link \(e\.g\. (#\w+)\)/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(examples, [["Primary", "#contact"], ["Secondary", "#portfolio"]]);
});
