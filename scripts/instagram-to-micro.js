#!/usr/bin/env node
/**
 * Syncs your own Instagram posts to Eleventy micro posts.
 *
 * Required environment variables:
 *   INSTAGRAM_ACCESS_TOKEN - long-lived token (Instagram API with Instagram Login)
 *
 * Optional environment variables:
 *   INSTAGRAM_SINCE        - only sync posts from this date (default: 2026-12-27)
 *
 * Flags:
 *   --dry-run              - print the posts that would be created; writes nothing
 *   --since=YYYY-MM-DD     - overrides INSTAGRAM_SINCE
 *   --refresh-token        - print a refreshed token to stdout (for the workflow)
 */

const fs = require("fs");
const path = require("path");

const API = "https://graph.instagram.com";
const ROOT = path.join(__dirname, "..");
const DEFAULT_SINCE = "2026-12-27";
const MAX_IMAGE_SIZE = 1600;

async function fetchJson(url) {
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  // Never log the URL: it carries the access token.
  if (!res.ok) {
    throw new Error(
      `Instagram API error (${res.status}): ${data.error?.message || res.statusText}`
    );
  }
  return data;
}

async function fetchMedia(token, since) {
  const params = new URLSearchParams({
    fields:
      "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp," +
      "children{media_type,media_url,thumbnail_url}",
    limit: "50",
    access_token: token,
  });
  let url = `${API}/me/media?${params}`;
  const media = [];

  // Results are newest first, so stop at the first page that predates `since`.
  while (url) {
    const page = await fetchJson(url);
    const items = page.data ?? [];
    const recent = items.filter((item) => new Date(item.timestamp) >= since);
    media.push(...recent);
    url = recent.length === items.length ? page.paging?.next : null;
  }

  return media.reverse();
}

/** UK local date and time, matching the micro post file naming. */
function ukTime(timestamp) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/London",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
      timeZoneName: "longOffset",
    })
      .formatToParts(new Date(timestamp))
      .map((p) => [p.type, p.value])
  );
  const { year, month, day, hour, minute, second } = parts;
  const offset = parts.timeZoneName.replace("GMT", "") || "+00:00";
  return {
    year,
    month,
    stamp: `${year}-${month}-${day}-${hour}${minute}`,
    iso: `${year}-${month}-${day}T${hour}:${minute}:${second}${offset}`,
  };
}

/** Stops caption text being read as HTML or Liquid. */
function escapeText(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\{/g, "&#123;")
    .replace(/\}/g, "&#125;");
}

function captionToMarkdown(caption) {
  return escapeText(caption.trim())
    .split(/\n\s*\n/)
    .map((paragraph) =>
      paragraph
        .split("\n")
        .map((line) => line.trim())
        .join("\\\n")
    )
    .join("\n\n");
}

function summarise(caption) {
  const line = caption.trim().split("\n")[0].replace(/(\s*#\S+)+$/, "");
  return line.length > 70 ? `${line.slice(0, 69).trimEnd()}…` : line;
}

/** Images to save: videos (and video slides) use their cover frame. */
function imageSources(item) {
  const slides =
    item.media_type === "CAROUSEL_ALBUM" ? item.children?.data ?? [] : [item];
  return slides
    .map((s) => (s.media_type === "VIDEO" ? s.thumbnail_url : s.media_url))
    .filter(Boolean);
}

function buildPost(item, stamp = ukTime(item.timestamp).stamp) {
  const { year, month, iso } = ukTime(item.timestamp);
  const caption = item.caption ?? "";
  const summary = summarise(caption);
  const title = summary || "Photo from Instagram";
  const alt = (summary ? `Instagram photo: ${summary}` : "Instagram photo")
    .replace(/["{}<>[\]\\]/g, "");

  const images = imageSources(item).map((url, i) => ({
    url,
    file: path.join("img", "assets", year, month, `instagram-${item.id}-${i + 1}.jpg`),
  }));
  const src = (image) => `/${image.file.split(path.sep).join("/")}`;
  const altFor = (i) =>
    images.length > 1 ? `${alt} (${i + 1} of ${images.length})` : alt;

  let gallery = "";
  if (images.length === 1) {
    gallery = `![${altFor(0)}](${src(images[0])})`;
  } else if (images.length > 1) {
    const [open, close] =
      images.length === 2
        ? ["{% figureRow %}", "{% endfigureRow %}"]
        : ['{% carousel "Instagram photos" %}', "{% endcarousel %}"];
    gallery = [
      open,
      ...images.map((img, i) => `{% rowFigure "${src(img)}", "${altFor(i)}" %}`),
      close,
    ].join("\n");
  }

  const isVideo = item.media_type === "VIDEO";
  const content = [
    [
      "---",
      `title: ${JSON.stringify(title)}`,
      `date: ${iso}`,
      `permalink: /micro/${stamp}/`,
      "categories:",
      '  - "micro"',
      "tags:",
      '  - "instagram"',
      `instagramId: "${item.id}"`,
      "---",
    ].join("\n"),
    captionToMarkdown(caption),
    gallery,
    `[${isVideo ? "Watch" : "View"} on Instagram](${item.permalink})`,
  ]
    .filter(Boolean)
    .join("\n\n");

  return {
    file: path.join("posts", "micro", year, `${stamp}.md`),
    content: `${content}\n`,
    images,
  };
}

function existingIds() {
  const dir = path.join(ROOT, "posts", "micro");
  const ids = new Set();
  for (const name of fs.readdirSync(dir, { recursive: true })) {
    if (!name.endsWith(".md")) continue;
    const match = fs
      .readFileSync(path.join(dir, name), "utf8")
      .match(/^instagramId:\s*"?(\d+)"?/m);
    if (match) ids.add(match[1]);
  }
  return ids;
}

async function saveImage({ url, file }) {
  const sharp = require("sharp");
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Image download failed (${res.status}) for ${file}`);
  const target = path.join(ROOT, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  await sharp(Buffer.from(await res.arrayBuffer()))
    .rotate()
    .resize({
      width: MAX_IMAGE_SIZE,
      height: MAX_IMAGE_SIZE,
      fit: "inside",
      withoutEnlargement: true,
    })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(target);
}

/** Two posts in the same minute get a -2, -3... suffix. */
function freeStamp(item, taken) {
  const { year, stamp } = ukTime(item.timestamp);
  let candidate = stamp;
  for (let n = 2; ; n++) {
    const file = path.join(ROOT, "posts", "micro", year, `${candidate}.md`);
    if (!taken.has(candidate) && !fs.existsSync(file)) break;
    candidate = `${stamp}-${n}`;
  }
  taken.add(candidate);
  return candidate;
}

async function main() {
  const args = process.argv.slice(2);
  const unknown = args.find(
    (a) => !["--dry-run", "--refresh-token"].includes(a) && !a.startsWith("--since=")
  );
  // Fail on typos, so a mistyped --dry-run can't write files.
  if (unknown) throw new Error(`Unknown option: ${unknown}`);

  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  if (!token) throw new Error("INSTAGRAM_ACCESS_TOKEN environment variable is required");

  if (args.includes("--refresh-token")) {
    const params = new URLSearchParams({
      grant_type: "ig_refresh_token",
      access_token: token,
    });
    const data = await fetchJson(`${API}/refresh_access_token?${params}`);
    if (!data.access_token) throw new Error("No token in the refresh response");
    process.stdout.write(data.access_token);
    return;
  }

  const dryRun = args.includes("--dry-run");
  const sinceArg =
    args.find((a) => a.startsWith("--since="))?.slice(8) ||
    process.env.INSTAGRAM_SINCE ||
    DEFAULT_SINCE;
  const since = new Date(sinceArg);
  if (Number.isNaN(since.getTime())) throw new Error(`Invalid date: ${sinceArg}`);

  if (dryRun) console.log("Dry run: no files will be written.\n");

  const media = await fetchMedia(token, since);
  console.log(`Found ${media.length} post(s) since ${sinceArg}\n`);

  const existing = existingIds();
  const taken = new Set();
  let created = 0;

  for (const item of media) {
    if (existing.has(item.id)) {
      console.log(`  skip  ${item.id}`);
      continue;
    }

    const post = buildPost(item, freeStamp(item, taken));
    // media_url can be missing (e.g. copyrighted audio); try again next run.
    if (!post.images.length) {
      console.warn(`  warn  ${item.id} has no image yet: ${item.permalink}`);
      continue;
    }

    console.log(`  +     ${post.file} (${post.images.length} image(s))`);
    if (dryRun) {
      console.log(`\n${post.content.replace(/^/gm, "        ")}`);
    } else {
      // Images first: a failed download must not leave a post behind.
      for (const image of post.images) await saveImage(image);
      const target = path.join(ROOT, post.file);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, post.content, "utf8");
    }
    created++;
  }

  console.log(`\n${dryRun ? "Would create" : "Created"}: ${created}`);
}

main().catch((err) => {
  console.error("Fatal:", err.message);
  process.exit(1);
});
