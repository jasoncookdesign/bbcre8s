import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";

// Runs against the built site (npm test builds first).
const dist = new URL("../dist/", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, dist), "utf8");
const pages = ["index.html", "links/index.html", "privacy/index.html", "404.html", "500.html", "thank-you/index.html"];
const css = readdirSync(new URL("_astro/", dist)).filter((f) => f.endsWith(".css")).map((f) => read(`_astro/${f}`));
const styles = (page: string) =>
  [...(read(page).match(/<style[^>]*>[\s\S]*?<\/style>/g) ?? []), ...css].join("\n");

function pngSize(path: string): [number, number] {
  const bytes = readFileSync(new URL(path, dist));
  assert.equal(bytes.subarray(1, 4).toString(), "PNG");
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
}

for (const page of pages) {
  test(`${page} loads Cinzel and Jost and no earlier typefaces`, () => {
    const html = read(page);
    assert.match(html, /family=Cinzel:wght@700&(amp;)?family=Jost:wght@400;500;600/);
    assert.doesNotMatch(html + styles(page), /Space[ +]Grotesk|Manrope/);
  });

  test(`${page} links the favicon, touch icon, and share image`, () => {
    const html = read(page);
    assert.match(html, /<link rel="icon" href="\/favicon\.ico"/);
    assert.match(html, /<link rel="apple-touch-icon" href="\/apple-touch-icon\.png"/);
    assert.match(html, /property="og:image" content="https:\/\/bbcre8s\.com\/media\/brand\/share-card\.png"/);
    assert.match(html, /name="twitter:image" content="https:\/\/bbcre8s\.com\/media\/brand\/share-card\.png"/);
  });

  test(`${page} names the brand BB Cre8s and shows the seal with the wordmark`, () => {
    const html = read(page);
    assert.doesNotMatch(html, /Bella B Creates/);
    assert.doesNotMatch(html, /bb<span[^>]*>cre8s/);
    assert.match(html, /class="brand-mark[^"]*"[\s\S]{0,400}?seal-192\.png[\s\S]{0,400}?>BB Cre8s</);
  });
}

test("icon and share image files are published at the declared sizes", () => {
  assert.ok(existsSync(new URL("favicon.ico", dist)));
  assert.deepEqual(pngSize("apple-touch-icon.png"), [180, 180]);
  assert.deepEqual(pngSize("media/brand/share-card.png"), [1200, 630]);
  assert.deepEqual(pngSize("media/brand/seal-192.png"), [192, 192]);
  assert.deepEqual(pngSize("media/brand/seal-640.png"), [640, 640]);
});

test("the home footer carries the stacked lockup", () => {
  const footer = read("index.html").match(/<footer[\s\S]*?<\/footer>/)![0];
  for (const part of ["seal-640.png", "BB Cre8s", "Production House", "Immersive Experiences"]) {
    assert.ok(footer.includes(part), part);
  }
});

test("the stylesheet uses the brand palette and none of the retired colors", () => {
  const all = styles("index.html").toLowerCase();
  for (const hex of ["#faf3ee", "#4a1f2b", "#7a2238", "#e3acb4", "#c6a15b"]) assert.ok(all.includes(hex), hex);
  for (const hex of ["#fffbf7", "#3a202b", "#f6dee0", "#333333", "#333;"]) assert.ok(!all.includes(hex), hex);
});

test("body-face rules never ask for a weight Jost does not load", () => {
  for (const page of pages) {
    const heavy = [...styles(page).matchAll(/\{[^{}]*\}/g)]
      .map((m) => m[0])
      .filter((rule) => rule.includes("var(--font-body)") && /font-weight:\s*(700|800|bold)/.test(rule));
    assert.deepEqual(heavy, [], page);
  }
});
