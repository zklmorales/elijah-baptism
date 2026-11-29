#!/usr/bin/env node
/**
 * OPTIONAL photo optimizer for the six photographs.
 *
 *   npm install --no-save sharp
 *   node optimize-photos.mjs
 *
 * Drop the client's originals in assets/photos/ using the names from the
 * README (baby-01.jpg … baby-05.jpg, church.jpg), then run this once. It
 * writes 480 / 900 / 1600 px WebP versions beside each original, which are
 * the files referenced by `srcset` in js/config.js.
 *
 * The site works without this step: the <img> falls back to the original
 * JPEG if a size variant is missing.
 */
import fs from "node:fs";
import path from "node:path";

let sharp;
try {
  ({ default: sharp } = await import("sharp"));
} catch (err) {
  console.error(
    "\nThis script needs the optional `sharp` package.\n" +
    "Install it once, then run the script again:\n\n" +
    "  npm install --no-save sharp\n  node optimize-photos.mjs\n"
  );
  process.exit(1);
}

const DIR = "assets/photos";
const WIDTHS = [480, 900, 1600];
const EXT = /\.(jpe?g|png)$/i;

if (!fs.existsSync(DIR)) {
  console.log("No assets/photos folder yet — nothing to do.");
  process.exit(0);
}

const sources = fs.readdirSync(DIR)
  .filter((name) => EXT.test(name) && !/-(480|900|1600)\.(jpe?g|png|webp)$/i.test(name));

if (!sources.length) {
  console.log(
    "No photographs found in assets/photos/.\n" +
    "Add baby-01.jpg … baby-05.jpg and church.jpg, then run this again."
  );
  process.exit(0);
}

for (const name of sources) {
  const input = path.join(DIR, name);
  const base = path.parse(name).name;
  const meta = await sharp(input).metadata();
  for (const width of WIDTHS) {
    if (meta.width && meta.width < width) continue;
    const out = path.join(DIR, `${base}-${width}.webp`);
    await sharp(input)
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 78, effort: 5 })
      .toFile(out);
    console.log(`${out}  ${Math.round(fs.statSync(out).size / 1024)} KB`);
  }
}

console.log("\nDone. The srcset entries in js/config.js now resolve.");
