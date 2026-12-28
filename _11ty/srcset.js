/**
 * Copyright (c) 2020 Google Inc
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of
 * this software and associated documentation files (the "Software"), to deal in
 * the Software without restriction, including without limitation the rights to
 * use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
 * the Software, and to permit persons to whom the Software is furnished to do so,
 * subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
 * FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
 * COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
 * IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
 * CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */

const { promisify } = require("util");
const exists = promisify(require("fs").exists);
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");
const sourcePath = require("./source-path");

/**
 * Generates sensible sizes for each image for use in a srcset.
 */

const widths = [1920, 1280, 640, 320];

const extension = {
  jpeg: "jpg",
  webp: "webp",
  avif: "avif",
  png: "png",
};

const quality = {
  avif: 40,
  default: 60,
};

const optionalFormats = new Set(["avif", "webp"]);

// On Cloudflare Pages preview deployments (non-main branches), skip AVIF
// (slowest format, not needed for correctness). Locally (no CF_PAGES_BRANCH
// env var) treat as production.
const isProduction = !process.env.CF_PAGES_BRANCH || process.env.CF_PAGES_BRANCH === "main";

function supportsOutputFormat(format) {
  const info = sharp.format[format];
  return Boolean(info && info.output);
}

module.exports = async function srcset(filename, format) {
  if (format === "avif" && !isProduction) {
    return null;
  }
  if (!supportsOutputFormat(format)) {
    if (optionalFormats.has(format)) {
      return null;
    }
    throw new Error(`sharp does not support ${format} output`);
  }
  try {
    const sizes = await targetWidths(filename);
    const names = await Promise.all(
      sizes.map((w) => resize(filename, w, format))
    );
    return {
      srcset: names.map((n, i) => `${n} ${sizes[i]}w`).join(", "),
      fallback: names[0],
    };
  } catch (error) {
    if (optionalFormats.has(format)) {
      console.warn(
        `[srcset] Skipping ${format} for ${filename}: ${error.message}`
      );
      return null;
    }
    throw error;
  }
};

// The standard widths, never wider than the original: an image narrower than the
// largest one is offered at its own width instead.
async function targetWidths(filename) {
  const { autoOrient } = await sharp(sourcePath(filename)).metadata();
  const largest = Math.min(autoOrient.width, widths[0]);
  return [largest, ...widths.filter((w) => w < largest)];
}

// Many pages share an image, so share each resize too. The map is checked before
// the file system, as a file still being written exists but is incomplete.
const resizes = new Map();

function resize(filename, width, format) {
  const out = sizedName(filename, width, format);
  if (!resizes.has(out)) {
    resizes.set(out, write(filename, out, width, format));
  }
  return resizes.get(out);
}

async function write(filename, out, width, format) {
  if (await exists("_site" + out)) {
    return out;
  }
  await fs.promises.mkdir(path.dirname("_site" + out), { recursive: true });
  await sharp(sourcePath(filename))
    .rotate() // Manifest rotation from metadata
    .resize(width)
    [format]({
      quality: quality[format] || quality.default,
      reductionEffort: 4,
    })
    .toFile("_site" + out);

  return out;
}

function sizedName(filename, width, format) {
  const ext = extension[format];
  if (!ext) {
    throw new Error(`Unknown format ${format}`);
  }
  return filename.replace(/\.\w+$/, (_) => "-" + width + "w" + "." + ext);
}
