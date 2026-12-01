import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import sharp from "sharp";

// Runs against the built site (npm test builds first).
const dist = new URL("../dist/", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, dist));
const bordeaux = "#491e2a";

function icoFrames(ico: Buffer): Map<number, Buffer> {
  const frames = new Map<number, Buffer>();
  for (let i = 0; i < ico.readUInt16LE(4); i++) {
    const entry = 6 + i * 16;
    const start = ico.readUInt32LE(entry + 12);
    frames.set(ico[entry] || 256, ico.subarray(start, start + ico.readUInt32LE(entry + 8)));
  }
  return frames;
}

const pixels = (image: Buffer, size: number) =>
  sharp(image).flatten({ background: bordeaux }).resize(size, size).removeAlpha().raw().toBuffer();

// Mean per-channel difference from the header and footer seal, on a coarse grid
// so that framing and resampling differences do not count.
// The seal scores under 17 at every icon size; other marks score over 30.
async function distanceFromSeal(icon: Buffer) {
  const [a, b] = await Promise.all([pixels(icon, 24), pixels(read("media/brand/seal-640.png"), 24)]);
  return a.reduce((sum, value, i) => sum + Math.abs(value - b[i]), 0) / a.length;
}

// Colors the seal never contains: near-black, pure red, and bright yellow.
async function strayPixels(icon: Buffer) {
  const { data, info } = await sharp(icon).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let count = 0;
  for (let i = 0; i < data.length; i += info.channels) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    if ((r < 40 && g < 16) || (r > 235 && g < 60) || (r > 235 && g > 235 && b < 90)) count++;
  }
  return count;
}

test("the touch icon is the Gold Seal with a clean edge", async () => {
  const icon = read("apple-touch-icon.png");
  const distance = await distanceFromSeal(icon);
  assert.ok(distance < 22, `distance from seal ${distance.toFixed(1)}`);
  assert.equal(await strayPixels(icon), 0);
});

test("every favicon size is the Gold Seal, and the large sizes have a clean edge", async () => {
  const frames = icoFrames(read("favicon.ico"));
  assert.deepEqual([...frames.keys()].sort((a, b) => a - b), [16, 32, 48, 64, 128, 256]);
  for (const [size, frame] of frames) {
    const distance = await distanceFromSeal(frame);
    assert.ok(distance < 22, `${size}px distance from seal ${distance.toFixed(1)}`);
    if (size >= 128) assert.equal(await strayPixels(frame), 0, `${size}px stray pixels`);
  }
});
