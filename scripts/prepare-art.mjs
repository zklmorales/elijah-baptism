#!/usr/bin/env node
/**
 * Turns the original generated artwork in assets/art/source/ into the
 * transparent, web-sized WebP files used by the page.
 *
 *   npm install --no-save sharp
 *   node scripts/prepare-art.mjs
 *
 * The source files have a flat near-white background. We flood-fill that
 * background from the edges (so white paint inside the subject survives),
 * trim the empty margin, pad back to a square, and export at ~720px.
 * Replace any file in assets/art/ with your own painted version and rerun.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const SRC = "assets/art/source";
const OUT = "assets/art";
const SIZE = 720;
const PAD = 0.06;

const names = [
  "balloon", "carousel-horse", "teddy", "moon-stars",
  "cloud-a", "cloud-b", "booties", "rocking-horse",
  "blocks", "dove", "shell"
];

function backgroundMask(data, width, height) {
  const mask = new Uint8Array(width * height);
  const queue = [];
  const isWhite = (i) => {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const min = Math.min(r, g, b);
    const max = Math.max(r, g, b);
    return min >= 232 && max - min <= 22;
  };
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const i = (y * width + x) * 4;
    const p = y * width + x;
    if (mask[p] || !isWhite(i)) return;
    mask[p] = 1;
    queue.push(p);
  };
  for (let x = 0; x < width; x++) { push(x, 0); push(x, height - 1); }
  for (let y = 0; y < height; y++) { push(0, y); push(width - 1, y); }
  while (queue.length) {
    const p = queue.pop();
    const x = p % width, y = (p - x) / width;
    push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
  }
  return mask;
}

for (const name of names) {
  const input = path.join(SRC, `${name}.jpg`);
  if (!fs.existsSync(input)) { console.log("skip", name); continue; }

  const { data, info } = await sharp(input)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = info;
  const mask = backgroundMask(data, width, height);

  // Clear the background, then soften the outermost painted pixels so no
  // white fringe survives on the deep-blue sections.
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      const i = p * 4;
      if (mask[p]) { data[i + 3] = 0; continue; }
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const nearBg = Math.min(r, g, b) > 222 && Math.max(r, g, b) - Math.min(r, g, b) < 30;
      // Edge pixels that are still pale get partial alpha to kill halos.
      const edge = mask[p - 1] || mask[p + 1] || mask[p - width] || mask[p + width];
      if (edge && nearBg) data[i + 3] = 90;
      if (data[i + 3] > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) { console.log("empty", name); continue; }

  const pad = Math.round(Math.max(maxX - minX, maxY - minY) * PAD) + 8;
  const left = Math.max(0, minX - pad);
  const top = Math.max(0, minY - pad);
  const rawW = Math.min(width - left, maxX - left + 1 + pad);
  const rawH = Math.min(height - top, maxY - top + 1 + pad);

  const trimmed = await sharp(data, { raw: { width, height, channels: 4 } })
    .extract({ left, top, width: rawW, height: rawH })
    .png()
    .toBuffer();

  const side = Math.max(rawW, rawH);
  // Composite first, then resize: sharp resizes before compositing if chained.
  const square = await sharp({
    create: { width: side, height: side, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } }
  })
    .composite([{ input: trimmed, top: Math.round((side - rawH) / 2), left: Math.round((side - rawW) / 2) }])
    .png()
    .toBuffer();

  const out = await sharp(square)
    .resize(SIZE, SIZE, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 80, effort: 6 })
    .toBuffer();

  fs.writeFileSync(path.join(OUT, `${name}.webp`), out);
  console.log(name.padEnd(16), Math.round(out.length / 1024) + " KB");
}

// Painted paper surfaces for the envelope, generated from the blue swatch.
// The source has a cream border, so crop inside it before exporting.
const swatch = path.join(SRC, "envelope-blue.jpg");
if (fs.existsSync(swatch)) {
  const meta = await sharp(swatch).metadata();
  const inset = Math.round(meta.width * 0.16);
  const crop = await sharp(swatch)
    .extract({
      left: inset,
      top: inset,
      width: meta.width - inset * 2,
      height: meta.height - inset * 2
    })
    .png()
    .toBuffer();
  const blue = await sharp(crop)
    .resize(SIZE, SIZE, { fit: "cover" })
    .webp({ quality: 80, effort: 6 })
    .toBuffer();
  const pale = await sharp(crop)
    .modulate({ brightness: 1.22, saturation: 0.7 })
    .resize(SIZE, SIZE, { fit: "cover" })
    .webp({ quality: 80, effort: 6 })
    .toBuffer();
  fs.writeFileSync(path.join(OUT, "envelope-blue.webp"), blue);
  fs.writeFileSync(path.join(OUT, "envelope-pale.webp"), pale);
  console.log("envelope".padEnd(16), Math.round(blue.length / 1024) + " + " + Math.round(pale.length / 1024) + " KB");
}

// Open Graph image: gentle resize plus a simple name/date composite.
// Update these strings if the date or family details change.
const og = path.join(SRC, "og-nursery.jpg");
if (fs.existsSync(og)) {
  const text = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <text x="84" y="270" font-family="Georgia, 'Times New Roman', serif" font-size="72" font-weight="600" fill="#24334C">Elijah&#8217;s Baptism</text>
    <text x="86" y="335" font-family="Arial, sans-serif" font-size="28" font-weight="600" fill="#3F2C1B">08 December 2026 &#183; 3:00 PM</text>
    <text x="86" y="385" font-family="Georgia, serif" font-size="26" font-style="italic" fill="#3F2C1B">We would love you to be there.</text>
  </svg>`);
  const base = await sharp(og).resize(1200, 630, { fit: "cover" }).toBuffer();
  const out = await sharp(base)
    .composite([{ input: text }])
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
  fs.writeFileSync("assets/og-image.jpg", out);
  console.log("og-image".padEnd(16), Math.round(out.length / 1024) + " KB");
}
