#!/usr/bin/env node
/**
 * Fills in scripts/countdown-details.json (show notes and duration) from each
 * episode's YouTube watch page, and finds episodes missing from
 * _data/countdownVideos.json via the channel's uploads playlist (the RSS feed
 * used by countdown-sync.js only returns the latest 15 videos).
 *
 * No API key needed, but YouTube blocks cloud machines, so run it on a normal
 * one. It is throttled and only fetches episodes with no description yet,
 * unless --force.
 *
 * Usage:
 *   node scripts/countdown-fetch-details.js [--discover] [--force] [--dry-run] [--limit N]
 *
 * Then run `node scripts/countdown-posts.js` (add --update to rebuild posts
 * that were generated before their show notes existed).
 */

const fs = require("fs");
const path = require("path");
const { mergeEpisodes, serialize } = require("./countdown-sync.js");

const CHANNEL_ID = "UCFZ-J-ZNLPODQoNig6wJ_UA";
const UPLOADS_URL = `https://www.youtube.com/playlist?list=UU${CHANNEL_ID.slice(2)}`;
const DATA_FILE = path.join(__dirname, "..", "_data", "countdownVideos.json");
const DETAILS_FILE = path.join(__dirname, "countdown-details.json");
const DELAY_MS = 1500;

// SOCS=CAI answers the EU cookie consent prompt, which otherwise redirects
// the playlist page to consent.youtube.com.
const HEADERS = { "User-Agent": "Mozilla/5.0", "Accept-Language": "en-GB,en;q=0.9", Cookie: "SOCS=CAI" };

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchHtml(url) {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`${url}: ${res.status} ${res.statusText}`);
  return res.text();
}

// Pulls a JSON object assigned in an inline script (e.g. ytInitialData) by
// scanning for its balanced closing brace, skipping braces inside strings.
function extractJson(html, name) {
  const marker = html.search(new RegExp(`${name}\\s*=\\s*\\{`));
  if (marker < 0) return null;
  const start = html.indexOf("{", marker);
  let depth = 0;
  let inString = false;
  for (let i = start; i < html.length; i++) {
    const ch = html[i];
    if (inString) {
      if (ch === "\\") i++;
      else if (ch === '"') inString = false;
    } else if (ch === '"') inString = true;
    else if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) return JSON.parse(html.slice(start, i + 1));
  }
  return null;
}

// 327 -> "PT5M27S", the format countdown-posts.js reads.
function isoDuration(seconds) {
  const s = Number(seconds);
  if (!s) return undefined;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `PT${h ? `${h}H` : ""}${m ? `${m}M` : ""}${s % 60 ? `${s % 60}S` : ""}`;
}

async function fetchDetails(youtubeId) {
  const html = await fetchHtml(`https://www.youtube.com/watch?v=${youtubeId}`);
  const player = extractJson(html, "ytInitialPlayerResponse");
  const video = player && player.videoDetails;
  if (!video) throw new Error(`${youtubeId}: no video details on the watch page`);
  return { duration: isoDuration(video.lengthSeconds), description: video.shortDescription || "" };
}

// Every { youtubeId, title } in the uploads playlist's first page (up to 100).
async function fetchUploads() {
  const data = extractJson(await fetchHtml(UPLOADS_URL), "ytInitialData");
  const found = [];
  (function walk(node) {
    if (!node || typeof node !== "object") return;
    // Current layout: lockupViewModel. Older layout: playlistVideoRenderer.
    const lockup = node.lockupViewModel;
    if (lockup && lockup.contentId) {
      const title = lockup.metadata?.lockupMetadataViewModel?.title?.content;
      if (title) found.push({ youtubeId: lockup.contentId, title });
      return;
    }
    const item = node.playlistVideoRenderer;
    if (item && item.videoId) {
      const title = (item.title.runs || []).map((run) => run.text).join("") || item.title.simpleText;
      found.push({ youtubeId: item.videoId, title });
      return;
    }
    Object.values(node).forEach(walk);
  })(data);
  return found;
}

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const dryRun = args.includes("--dry-run");
  const limitIndex = args.indexOf("--limit");
  const limit = limitIndex > -1 ? Number(args[limitIndex + 1]) : Infinity;

  let episodes = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));

  if (args.includes("--discover")) {
    const uploads = await fetchUploads();
    const merged = mergeEpisodes(episodes, uploads);
    const added = merged.filter((e) => !episodes.some((old) => old.youtubeId === e.youtubeId));
    console.log(`Uploads playlist: ${uploads.length} videos, ${added.length} new episodes`);
    added.forEach((e) => console.log(`  + ${e.daysToGo}: ${e.title}`));
    if (added.length && !dryRun) fs.writeFileSync(DATA_FILE, serialize(merged));
    episodes = merged;
  }

  const details = fs.existsSync(DETAILS_FILE) ? JSON.parse(fs.readFileSync(DETAILS_FILE, "utf8")) : {};
  const todo = episodes.filter((e) => force || !(details[e.youtubeId] && details[e.youtubeId].description));
  const batch = todo.slice(0, limit);
  console.log(`Fetching details for ${batch.length} of ${todo.length} episodes without show notes`);

  const failed = [];
  for (const [index, episode] of batch.entries()) {
    if (index) await sleep(DELAY_MS);
    try {
      const fetched = await fetchDetails(episode.youtubeId);
      // Keeps any other fields already there, such as a transcript.
      details[episode.youtubeId] = { ...details[episode.youtubeId], ...fetched };
      console.log(`  ✓ ${episode.daysToGo}: ${fetched.description ? fetched.description.split("\n")[0].slice(0, 70) : "(no description)"}`);
    } catch (error) {
      failed.push(episode);
      console.log(`  ✗ ${episode.daysToGo}: ${error.message}`);
    }
    // Save as we go so an interrupted run can resume.
    if (!dryRun) fs.writeFileSync(DETAILS_FILE, `${JSON.stringify(details, null, 2)}\n`);
  }

  if (failed.length) console.log(`Failed: ${failed.map((e) => e.daysToGo).join(", ")} (re-run to retry)`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}

module.exports = { extractJson, isoDuration };
