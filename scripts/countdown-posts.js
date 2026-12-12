#!/usr/bin/env node
/**
 * Creates one post per countdown episode at posts/countdown/<slug>.md, which
 * publishes at /countdown/<slug>/ (see posts/countdown/countdown.11tydata.js).
 *
 *   - Episodes and slugs come from _data/countdownVideos.json.
 *   - YouTube show notes, duration and transcript come from
 *     scripts/countdown-details.json (keyed by youtubeId; every field optional),
 *     filled in from YouTube by scripts/countdown-fetch-details.js.
 *   - Existing posts are left alone so hand edits survive; pass --update to
 *     rebuild them from the data instead.
 *
 * Usage:
 *   node scripts/countdown-posts.js [--update] [--dry-run]
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const POSTS_DIR = path.join(ROOT, "posts", "countdown");
const DETAILS_FILE = path.join(__dirname, "countdown-details.json");

// Hashtags that only describe the series itself, so they add nothing as tags.
const IGNORED_HASHTAGS = new Set(["countdownseries", "daystogo"]);

function secondsOf(stamp) {
  return stamp.split(":").reduce((total, part) => total * 60 + Number(part), 0);
}

function link(url, stamp) {
  return `[${stamp}](${url}&t=${secondsOf(stamp)}s)`;
}

// "PT5M27S" -> 327
function isoSeconds(iso) {
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso || "");
  return m ? Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0) : null;
}

function yaml(value) {
  return JSON.stringify(value);
}

// YouTube descriptions are plain text. This keeps their wording and turns the
// three patterns that matter into Markdown: a CHAPTERS block (timestamps
// become deep links), a trailing hashtag line (becomes tags) and unmarked
// lists after a paragraph ending in a colon.
function convertDescription(text, url) {
  const blocks = String(text || "")
    .replace(/\r\n/g, "\n")
    .trim()
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  const hashtags = [];
  while (blocks.length && /^(#\w+\s*)+$/.test(blocks[blocks.length - 1])) {
    hashtags.unshift(...blocks.pop().match(/#\w+/g).map((tag) => tag.slice(1)));
  }

  const out = [];
  let previous = "";
  for (let i = 0; i < blocks.length; i++) {
    let block = blocks[i];
    if (/^chapters$/i.test(block) && blocks[i + 1]) {
      // "CHAPTERS" on its own line, the timestamps in the next block.
      const lines = blocks[++i].split("\n");
      out.push("## Chapters", lines.map((l) => chapterLine(l, url)).join("\n"));
    } else if (/^chapters\n/i.test(block)) {
      const lines = block.split("\n").slice(1);
      out.push("## Chapters", lines.map((l) => chapterLine(l, url)).join("\n"));
    } else if (isChapterList(block)) {
      // Timestamps with no "CHAPTERS" heading above them.
      out.push("## Chapters", block.split("\n").map((l) => chapterLine(l, url)).join("\n"));
    } else if (/:$/.test(previous) && block.includes("\n")) {
      out.push(block.split("\n").map((line) => `- ${line.trim()}`).join("\n"));
    } else {
      out.push(block);
    }
    previous = block;
  }

  return { body: out.join("\n\n"), hashtags };
}

const CHAPTER_LINE = /^\s*((?:\d+:)?\d{1,2}:\d{2})\s+(.+?)\s*$/;

// Two or more lines, every one "m:ss Title". A lone "00:00 Title" line is
// just the video's title, so it stays as text.
function isChapterList(block) {
  const lines = block.split("\n");
  return lines.length > 1 && lines.every((line) => CHAPTER_LINE.test(line));
}

function chapterLine(line, url) {
  const m = CHAPTER_LINE.exec(line);
  return m ? `- ${link(url, m[1])} ${m[2]}` : `- ${line.trim()}`;
}

function convertTranscript(text, url) {
  return String(text || "")
    .split("\n")
    .map((line) => {
      const m = /^\[((?:\d+:)?\d{1,2}:\d{2})\]\s*(.*)$/.exec(line);
      return m ? `${link(url, m[1])} ${m[2]}` : line;
    })
    .filter((line) => line.trim())
    .join("\n\n");
}

function summary(episode, bodyText) {
  const first = (bodyText || "").split("\n\n")[0] || "";
  if (first && !first.startsWith("##") && !first.startsWith("- ")) {
    const flat = first.replace(/\s+/g, " ").trim();
    if (flat.length <= 160) return flat;
    const cut = flat.slice(0, 160);
    const sentence = cut.lastIndexOf(". ");
    return sentence > 60 ? cut.slice(0, sentence + 1) : `${cut.replace(/\s+\S*$/, "")}…`;
  }
  const lastDay = new Date(`${require("../_data/countdown.js")().lastDay}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return `Day ${episode.daysToGo} of my countdown to leaving Rightmove on ${lastDay}.`;
}

// YouTube only makes the 1280x720 maxresdefault for some uploads (and not
// straight away); hqdefault always exists. Without a checked image, use it.
function thumbnailUrl(youtubeId, size = "hqdefault") {
  return `https://i.ytimg.com/vi/${youtubeId}/${size}.jpg`;
}

// maxresdefault if YouTube has made it, else hqdefault. A missing one is a
// 404 (with a grey placeholder body), so a HEAD request is enough.
async function bestThumbnail(youtubeId) {
  try {
    const res = await fetch(thumbnailUrl(youtubeId, "maxresdefault"), { method: "HEAD" });
    if (res.ok) return thumbnailUrl(youtubeId, "maxresdefault");
  } catch (error) {
    // Offline: fall back to the image that always exists.
  }
  return thumbnailUrl(youtubeId);
}

// Two episodes with the same title would share one post file, so one of them
// would silently never get a page.
function assertUniqueSlugs(list) {
  const seen = new Map();
  for (const episode of list) {
    if (seen.has(episode.slug)) {
      throw new Error(`Duplicate slug "${episode.slug}" (${seen.get(episode.slug)} and ${episode.youtubeId}); give one a different slug in _data/countdownVideos.json`);
    }
    seen.set(episode.slug, episode.youtubeId);
  }
}

function buildPost(episode, details = {}, { image = thumbnailUrl(episode.youtubeId) } = {}) {
  const { body, hashtags } = convertDescription(details.description, episode.url);
  // Lower case, like every other tag on the site: "Leadership" and "leadership"
  // both publish /tags/leadership/, and Eleventy fails the build on the clash.
  // A Set, as descriptions often end with #Countdown too.
  const tags = [
    ...new Set(["countdown", ...hashtags.map((tag) => tag.toLowerCase()).filter((tag) => !IGNORED_HASHTAGS.has(tag))]),
  ];
  const seconds = isoSeconds(details.duration);

  const front = [
    "---",
    `title: ${yaml(episode.title)}`,
    `date: ${episode.recorded}`,
    `description: ${yaml(summary(episode, body))}`,
    `image: ${yaml(image)}`,
    `imageAlt: ${yaml(`Thumbnail for "${episode.title}"`)}`,
    "tags:",
    ...tags.map((tag) => `  - ${yaml(tag)}`),
    `youtubeId: ${yaml(episode.youtubeId)}`,
    `daysToGo: ${episode.daysToGo}`,
    ...(seconds ? [`durationSeconds: ${seconds}`] : []),
    "---",
  ].join("\n");

  const parts = [front, ""];
  if (body) parts.push(body, "");
  if (details.transcript) {
    parts.push(
      '<details class="episode-transcript">',
      "<summary>Transcript</summary>",
      "",
      convertTranscript(details.transcript, episode.url),
      "",
      "</details>",
      ""
    );
  }
  return parts.join("\n");
}

async function main() {
  const args = process.argv.slice(2);
  const update = args.includes("--update");
  const dryRun = args.includes("--dry-run");

  const { list } = require("../_data/countdown.js")();
  const details = fs.existsSync(DETAILS_FILE) ? JSON.parse(fs.readFileSync(DETAILS_FILE, "utf8")) : {};
  assertUniqueSlugs(list);
  fs.mkdirSync(POSTS_DIR, { recursive: true });

  let created = 0;
  let updated = 0;
  for (const episode of list) {
    const file = path.join(POSTS_DIR, `${episode.slug}.md`);
    const exists = fs.existsSync(file);
    if (exists && !update) continue;
    const image = await bestThumbnail(episode.youtubeId);
    const next = buildPost(episode, details[episode.youtubeId], { image });
    if (exists && fs.readFileSync(file, "utf8") === next) continue;
    if (!dryRun) fs.writeFileSync(file, next);
    exists ? updated++ : created++;
  }
  console.log(`${dryRun ? "Would create" : "Created"} ${created}, ${dryRun ? "would update" : "updated"} ${updated}`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}

module.exports = { convertDescription, convertTranscript, buildPost, isoSeconds, assertUniqueSlugs };
