const fs = require("fs-extra");
const path = require("path");
const { JSDOM } = require("jsdom");
const { fileTypeFromBuffer } = require("file-type");
const sh = require("shorthash");
const metadata = require("../../_data/metadata.json");

let config = { distPath: "_site", verbose: false, attribute: "src" };

const downloadImage = async (url) => {
  if (config.verbose) {
    console.log("eleventy-plugin-local-images: Attempting to copy " + url);
  }

  try {
    const imgBuffer = await fetch(url, { redirect: "follow" })
      .then((res) => {
        if (!res.ok) {
          console.warn(
            `[local-images] Skipping remote image ${url} — HTTP ${res.status}`
          );
          return null;
        } else if (res.status == 200) {
          return res;
        } else {
          throw new Error(`File "${url}" not found`);
        }
      })
      .then((res) => res.arrayBuffer())
      .then((buf) => Buffer.from(buf));
    return imgBuffer;
  } catch (error) {
    console.log(error);
  }
};

const getFileType = (filename, buffer) => {
  // infer the file ext from the buffer
  const type = fileType(buffer);

  if (type.ext) {
    // return the filename with extension
    return `${filename}.${type.ext}`;
  } else {
    throw new Error(`Couldn't infer file extension for "${path}"`);
  }
};

const urlJoin = (a, b) => `${a.replace(/\/$/, "")}/${b.replace(/^\//, "")}`;

const processImage = async (img) => {
  await Promise.all([
    processImageAttr(img, "src"),
    processImageAttr(img, "poster"),
    processImageAttr(img, "content"),
    processImageAttr(img, "publisher-logo-src"),
    processImageAttr(img, "poster-portrait-src"),
    processImageAttr(img, "poster-square-src"),
    processImageAttr(img, "poster-landscape-src"),
  ]);
};

const downloads = new Map();

// Returns the local file name for a remote image, or null if it can't be fetched.
const saveImage = async (url, filename, hash) => {
  const { distPath, assetPath } = config;
  const extension = path.extname(filename);

  if (extension) {
    const cached = `${hash}${extension}`;
    if (fs.existsSync(path.join(distPath, assetPath, cached))) {
      return cached;
    }
  }

  const imgBuffer = await downloadImage(url);
  if (!imgBuffer) {
    return null;
  }

  // check if the remote image has a file extension and then hash the filename
  const hashedFilename = extension
    ? `${hash}${extension}`
    : `${hash}-${getFileType(filename, imgBuffer)}`;
  const outputFilePath = path.join(distPath, assetPath, hashedFilename);

  // save the file out, and log it to the console
  await fs.outputFile(outputFilePath, imgBuffer);
  if (config.verbose) {
    console.log(
      `eleventy-plugin-local-images: Saving ${filename} to ${outputFilePath}`
    );
  }
  return hashedFilename;
};

const processImageAttr = async (img, attribute) => {
  const { assetPath } = config;

  const external = /https?:\/\/((?:[\w\d-]+\.)+[\w\d]{2,})/i;
  const imgPath = img.getAttribute(attribute);

  if (external.test(imgPath)) {
    try {
      // get the filname from the path
      const pathComponents = imgPath.split("/");

      // break off cache busting string if there is one
      let filename = pathComponents[pathComponents.length - 1].split("?");
      filename = filename[0];

      // generate a unique short hash based on the original file path
      // this will prevent filename clashes
      const hash = sh.unique(imgPath);

      // Many pages share the same remote image, so share one download per URL.
      // The entry must be checked before the file system: a file that is
      // still being written exists but is incomplete.
      if (!downloads.has(imgPath)) {
        downloads.set(imgPath, saveImage(imgPath, filename, hash));
      }
      const hashedFilename = await downloads.get(imgPath);

      if (hashedFilename) {
        // Update the image with the new file path
        let href = urlJoin(assetPath, hashedFilename);
        if (attribute == "content") {
          href = `${metadata.url}${href}`;
        }
        img.setAttribute(attribute, href);
      }
    } catch (error) {
      console.log(error);
    }
  }
};

const grabRemoteImages = async (rawContent, outputPath) => {
  let { selector = "img" } = config;
  let content = rawContent;

  if (outputPath && outputPath.endsWith(".html")) {
    const dom = new JSDOM(content);
    const images = [...dom.window.document.querySelectorAll(selector)];

    if (images.length > 0) {
      await Promise.all(images.map((i) => processImage(i)));
      content = dom.serialize();
    }
  }

  return content;
};

module.exports = {
  initArguments: {},
  configFunction: async (eleventyConfig, pluginOptions = {}) => {
    config = Object.assign({}, config, pluginOptions);

    // check the required config is present
    if (!config.assetPath || !config.distPath) {
      throw new Error(
        "eleventy-plugin-local-images requires that assetPath and distPath are set"
      );
    }

    eleventyConfig.addTransform("localimages", grabRemoteImages);
  },
};
