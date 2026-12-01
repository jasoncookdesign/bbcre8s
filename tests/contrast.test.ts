import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

// Runs against the built site (npm test builds first). Resolves what each rule
// paints, then checks it against the surface that rule sits on.
const dist = new URL("../dist/", import.meta.url);
// Astro splits styles between emitted files and inline <style> blocks; read both.
const bundled = readdirSync(new URL("_astro/", dist)).filter((f) => f.endsWith(".css"))
  .map((f) => readFileSync(new URL(`_astro/${f}`, dist), "utf8"));
const inline = ["index.html", "links/index.html", "privacy/index.html", "404.html", "thank-you/index.html"]
  .flatMap((page) => [...readFileSync(new URL(page, dist), "utf8").matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]));
const css = [...bundled, ...inline].join("\n");
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
  selectors: m[1].split(",").map((s) => s.trim()),
  body: m[2],
}));

function token(name: string): string {
  const found = css.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{3,6})`));
  assert.ok(found, name);
  return found[1];
}

/** Last value any rule gives this exact selector for a property. */
function declared(selector: string, property: string): string | undefined {
  let value: string | undefined;
  for (const rule of rules.filter((r) => r.selectors.includes(selector))) {
    const found = rule.body.match(new RegExp(`(?:^|;)\\s*${property}:\\s*([^;]+)`));
    if (found) value = found[1];
  }
  return value;
}

function color(value: string | undefined, what: string): string {
  assert.ok(value, what);
  const name = value.match(/var\((--[\w-]+)\)/)?.[1];
  return name ? token(name) : value.match(/#[0-9a-fA-F]{3,6}/)![0];
}

function ratio(a: string, b: string): number {
  const light = (hex: string) => {
    const full = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join("") : hex.slice(1);
    const [r, g, bl] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const background = (selector: string) => color(declared(selector, "background"), selector);

test("form errors are readable on the contact section", () => {
  const surface = background(".contact-section");
  assert.ok(ratio(color(declared(".form-error", "color"), "error text"), surface) >= 4.5);
  const outline = declared(".form-field.has-error .form-input:focus", "outline");
  assert.ok(ratio(color(outline, "error outline"), surface) >= 3);
});

test("the contact cards keep a visible focus ring on the contact section", () => {
  const ring = declared(".contact-channel:focus-visible", "outline-color")
    ?? declared(".contact-section :focus-visible", "outline-color");
  assert.ok(ratio(color(ring, "focus ring"), background(".contact-section")) >= 3);
});

test("text on blush surfaces meets 4.5:1", () => {
  const blush = token("--accent-blush");
  for (const selector of [".error-body", ".quicklink"]) {
    assert.ok(ratio(color(declared(selector, "color"), selector), blush) >= 4.5, selector);
  }
  const dated = color(declared(".doc-head .doc-updated", "color"), "last updated line");
  assert.ok(ratio(dated, background(".doc-head")) >= 4.5);
});

test("hover colors stay inside the palette", () => {
  assert.doesNotMatch(css, /#444\b/);
});

test("published source carries no private paths or working notes", () => {
  const files = ["src/styles/nb-tokens.css", "src/styles/nb-base.css", "src/layouts/TreatmentBLayout.astro",
    "src/components/nb/nav/NbFooter.astro", "src/content.config.ts"];
  for (const file of files) {
    const text = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    assert.doesNotMatch(text, /knowledge\/clients|Session \d|CEO decision|client-approved mockup/, file);
  }
});

test("phone hero text stays readable over the brightest possible photo", () => {
  const scrim = declared(".hero-bg", "background")!;
  // The minifier may write stops as rgba() or as 8-digit hex.
  const stops = [
    ...[...scrim.matchAll(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/g)].map((m) => [+m[1], +m[2], +m[3], +m[4]]),
    ...[...scrim.matchAll(/#([0-9a-fA-F]{8})\b/g)].map((m) => [0, 2, 4, 6].map((i) => parseInt(m[1].slice(i, i + 2), 16))).map(([r, g, b, a]) => [r, g, b, a / 255]),
  ];
  assert.ok(stops.length >= 2, scrim);
  for (const [r, g, b, a] of stops) {
    const over = "#" + [r, g, b].map((c) => Math.round(a * c + (1 - a) * 255).toString(16).padStart(2, "0")).join("");
    assert.ok(ratio(token("--accent-on-dark"), over) >= 4.5, `${scrim} gives ${over}`);
  }
});

test("the error sticker, where present, is readable", (t) => {
  if (!declared(".error-sticker", "color")) return t.skip("no sticker in this treatment");
  assert.ok(ratio(color(declared(".error-sticker", "color"), "sticker text"), token("--accent")) >= 4.5);
});

test("the send button stands out from the contact section", () => {
  assert.ok(ratio(background(".btn-primary-inv"), background(".contact-section")) >= 3);
});

test("secondary text is the brand ink at about 90 percent", () => {
  assert.equal(token("--ink-soft").toLowerCase(), "#5c343f");
});

test("focus rings stay visible on the dark links page", () => {
  const ring = color(declared(".bio-wrap :focus-visible", "outline-color"), "links focus ring");
  assert.ok(ratio(ring, token("--ink")) >= 3);
});

test("hovering a portfolio tile does not replace its focus ring", () => {
  assert.equal(declared(".portfolio-tile:hover", "outline"), undefined);
});

test("reduced motion has no leftover button overrides", () => {
  // Match only rules nested inside a reduced-motion block, not whatever follows it.
  assert.doesNotMatch(css, /prefers-reduced-motion:\s*reduce\)\s*\{(?:[^{}]*\{[^{}]*\})*?[^{}]*\.btn-primary-inv:hover/);
});
