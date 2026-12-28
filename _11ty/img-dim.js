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

const { JSDOM } = require("jsdom");
const { imageSizeFromFile: sizeOf } = require("image-size/fromFile");
const blurryPlaceholder = require("./blurry-placeholder");
const srcset = require("./srcset");
const sharp = require("sharp");
const sourcePath = require("./source-path");
const path = require("path");
const { gif2mp4 } = require("./video-gif");

const transparency = {};

/**
 * True when the image has any see-through pixels. The blurry placeholder is an
 * opaque background, so it would stay visible behind these images after load.
 */
function hasTransparency(filename) {
  if (!(filename in transparency)) {
    transparency[filename] = (async () => {
      const { hasAlpha } = await sharp(filename).metadata();
      return hasAlpha && !(await sharp(filename).stats()).isOpaque;
    })();
  }
  return transparency[filename];
}

/**
 * Sets `width` and `height` on each image, adds blurry placeholder
 * and generates a srcset if none present.
 * Note, that the static `sizes` string would need to change for a different
 * blog layout.
 */

const processImage = async (img, outputPath) => {
  let src = img.getAttribute("src");
  if (/^(https?\:\/\/|\/\/)/i.test(src)) {
    return;
  }
  // Strip query string and hash from src (added by addHash filter)
  if (src.includes("?")) {
    src = src.split("?")[0];
  }
  if (/^\.+\//.test(src)) {
    // resolve relative URL
    src =
      "/" +
      path.relative("./_site/", path.resolve(path.dirname(outputPath), src));
    if (path.sep == "\\") {
      src = src.replace(/\\/g, "/");
    }
  }
  let dimensions;
  try {
    dimensions = await sizeOf(sourcePath(src));
  } catch (e) {
    console.warn(e.message, src);
    return;
  }
  if (!img.getAttribute("width")) {
    img.setAttribute("width", dimensions.width);
    img.setAttribute("height", dimensions.height);
  }
  const inputType = dimensions.type;
  if (inputType == "svg") {
    return;
  }
  if (inputType == "gif") {
    const videoSrc = await gif2mp4(src);
    const video = img.ownerDocument.createElement(
      /AMP/i.test(img.tagName) ? "amp-video" : "video"
    );
    [...img.attributes].map(({ name, value }) => {
      video.setAttribute(name, value);
    });
    video.src = videoSrc;
    video.setAttribute("autoplay", "");
    video.setAttribute("muted", "");
    video.setAttribute("loop", "");
    if (!video.getAttribute("aria-label")) {
      video.setAttribute("aria-label", img.getAttribute("alt"));
      video.removeAttribute("alt");
    }
    img.parentElement.replaceChild(video, img);
    return;
  }
  // When the input is a PNG, we keep the fallback image a PNG because JPEG does
  // not support transparency. However, we still optimize to AVIF/WEBP in a lossy
  // fashion. It may be worth adding a feature to opt-out of lossy optimization.
  const fallbackType = inputType == "png" ? "png" : "jpeg";
  if (img.tagName == "IMG") {
    img.setAttribute("decoding", "async");
    img.setAttribute("loading", "lazy");
    if (!(await hasTransparency("_site/" + src))) {
      img.setAttribute(
        "style",
        `background-size:cover;` +
          `background-image:url("${await blurryPlaceholder(src)}")`
      );
    }
    const doc = img.ownerDocument;
    const picture = doc.createElement("picture");
    const avif = doc.createElement("source");
    const webp = doc.createElement("source");
    const jpeg = doc.createElement("source");
    const fallback = await setSrcset(jpeg, src, fallbackType);
    if (!fallback) {
      return;
    }
    const avifFallback = await setSrcset(avif, src, "avif");
    if (avifFallback) {
      avif.setAttribute("type", "image/avif");
      picture.appendChild(avif);
    }
    const webpFallback = await setSrcset(webp, src, "webp");
    if (webpFallback) {
      webp.setAttribute("type", "image/webp");
      picture.appendChild(webp);
    }
    jpeg.setAttribute("type", `image/${fallbackType}`);
    picture.appendChild(jpeg);
    img.parentElement.replaceChild(picture, img);
    picture.appendChild(img);
    img.setAttribute("src", fallback);
  } else if (!img.getAttribute("srcset")) {
    const fallback = await setSrcset(img, src, fallbackType);
    if (fallback) {
      img.setAttribute("src", fallback);
    }
  }
};

async function setSrcset(img, src, format) {
  const setInfo = await srcset(src, format);
  if (!setInfo) {
    return null;
  }
  img.setAttribute("srcset", setInfo.srcset);
  img.setAttribute(
    "sizes",
    img.getAttribute("align")
      ? "(max-width: 608px) 50vw, 187px"
      : "(max-width: 608px) 100vw, 608px"
  );
  return setInfo.fallback;
}

const dimImages = async (rawContent, outputPath) => {
  let content = rawContent;

  if (outputPath && outputPath.endsWith(".html")) {
    const dom = new JSDOM(content);
    const images = [...dom.window.document.querySelectorAll("img,amp-img")];

    if (images.length > 0) {
      await Promise.all(images.map((i) => processImage(i, outputPath)));
      content = dom.serialize();
    }
  }

  return content;
};

module.exports = {
  initArguments: {},
  configFunction: async (eleventyConfig, pluginOptions = {}) => {
    eleventyConfig.addTransform("imgDim", dimImages);
  },
};
