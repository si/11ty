const fs = require("fs");
const path = require("path");

// Passthrough copy runs alongside the transforms, so a file in _site may be
// missing or half written. Read originals from the repo instead. Anything not
// there (e.g. downloaded remote images) is read from _site.
const passthrough = [
  ["/assets/", "src/assets/"],
  ["/img/", "img/"],
];

module.exports = function sourcePath(src) {
  const url = "/" + src.replace(/^\/+/, "");
  for (const [prefix, dir] of passthrough) {
    if (url.startsWith(prefix)) {
      const file = path.join(dir, url.slice(prefix.length));
      if (fs.existsSync(file)) {
        return file;
      }
    }
  }
  return path.join("_site", url);
};
