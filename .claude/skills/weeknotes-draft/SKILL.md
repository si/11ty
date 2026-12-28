---
name: weeknotes-draft
description: Use when asked to assemble or draft a new WeekNotes post for sijobling.com (e.g. the weekly scheduled task). Gathers the week's data from Strava, habit logs, Spotify, Letterboxd and Si's repos, then opens a draft PR against main for Si to edit.
---

# WeekNotes draft

Assemble a first-pass `posts/weeknotes/<year>-<week>.md` covering the 7 days up to and including today. Open it as a **draft** pull request against `main`. Never merge it, mark it ready, or post it anywhere else - Si edits it line by line.

Use the most recent weeknotes post (e.g. `posts/weeknotes/2026-41.md`) as the template for tone, front matter and section order: intro line, the main topic of the week first, HF, PETALS, Countdown, Habits, Entertainment, "How this is made".

## Sources

- **Strava** - the "Weeknotes log" Google Sheets, `Sheet1`, rows where column D is `Strava` (columns: activity date, distance in metres and type such as `1050.0 Swim`, seconds, source, activity URL). The log is shared with other sources and rolls over to a new file about every 2,000 rows (`Weeknotes log (1)`, `Weeknotes log (2)` and so on), so search Drive for the title, start with the newest file and read the one before it too if it doesn't cover both weeks. Rows are in sync order, not date order, so filter on the activity date and count each activity URL once. Don't use the older "Strava log" sheet: it has no rows from 7 November to 26 December 2026 and can hold duplicates. (Interim source until Si tidies up the habit logs.) Compare this week with the previous 7 days. Show walking, running, swimming, total time and total distance as stat cards. If Google Drive isn't connected, skip the section and say so in the PR description.
- **Habits** - `_data/habits/*.json`. Always give week-on-week change, not just the current figure. Check the last entry date for each habit; if the log is behind, say so and flag it for Si rather than guessing. (Dec 2026: while Si refactors the habits, exercise and watching data, leave the Exercise and Habits sections and the Watching paragraph out of the post completely: no placeholder and no `TODO(Si)`. The one-line mention in "How this is made" covers it. The habits pipeline - an iPhone shortcut saves app screenshots to a "Habits to sort" iCloud folder, which syncs to Si's Mac Mini, where regular jobs process them into the JSON files. It's due to be working in December 2026, so until then a stale log is expected: mention the rebuild rather than asking Si to fix it.)
- **Spotify** - Google Drive sheets named `Spotify - Week <ISO week> <year>` (columns: time, track, artist, id, url, isrc, duration, tempo). A week can span two sheets. Note any gaps in the log rather than treating them as quiet listening.
- **Movies** - Si's Letterboxd feed: https://letterboxd.com/si/rss. Use it as the reference point for films watched in the week (title, watched date, rating, review text). If it can't be fetched from the session, say so in the PR and leave a `TODO(Si)`. (Paused while the habits refactor is under way: see Habits.)
- **TV** - Netflix and BBC iPlayer exports when Si provides them, otherwise ask. (Paused while the habits refactor is under way: see Habits.)
- **Countdown** - `_data/countdownVideos.json` and the episode posts in `posts/countdown/` (their `date` is the publish date). List the week's episodes linked to `/countdown/<slug>/`, with their YouTube thumbnails in a `{% figureRow %}` above the list. Save each thumbnail locally as `img/assets/<year>/<month>/countdown-<n>-days-to-go.jpg` (`https://i.ytimg.com/vi/<id>/maxresdefault.jpg`, falling back to `hqdefault.jpg`), because the site's CSP blocks remote images.
- **Side projects** - recent commits and merged PRs in `petals-team/app`, `petals-team/marketingsite`, `si/hf`, `si/rams` and any other repo attached to the session (for example `si/okr-habits`). For PETALS, link the published blog posts and content updates on https://usepetals.com, and say when app changes went to production.
- **House Finesse** - this week's episode post in `si/hf` (`src/posts/<year>/`) and any site changes. Don't call out contrasts with other residents in the copy. One Phat DJ is Si's own DJ name, so write about One Phat DJ mixes in the first person ("one of my old mixes").

## Components

Use the reusable shortcodes, not hand-written HTML:

- `{% statCards %}` / `{% statCard emoji, label, value, direction, deltaText %}` for habits and fitness (direction is `up`, `down` or `flat`).
- `{% ctaButtons %}` / `{% ctaButton label, href %}` for sponsor, listen and join links.
- `{% deviceFrame %}` / `{% deviceFrameScroll %}` for app screenshots, when there are screenshots to show.

## Preserve the history: images and links (standard for every update)

Si wants a lasting record of his work, so every update mentioned in a post needs a link and a visual, not just prose.

- **Link** the live page or post for each update (site pages, blog posts, banners, releases). Never link GitHub pull requests or commits in the post itself: describe the change in plain words instead. PR links belong in the PR description only.
- **Find an associated image first**: a blog post's `featuredImage`, a screenshot in the PR or repo, newsletter images. Reuse it rather than recreating it.
- **Otherwise take screenshots.** Build or serve the site locally and capture it with Playwright (Chromium is at `/opt/pw-browsers/chromium`; use `executablePath`, don't run `playwright install`). Take desktop (about 1280px) and mobile (about 390px) shots of the changed element or page, at 2x scale, and look at them before using them.
- Save under `img/assets/<year>/<month>/` with a descriptive name (for example `hf-patreon-banner-desktop.png`) and embed with meaningful alt text.
- **Be honest about gaps.** The sandbox blocks some hosts (the live HF site, Google Calendar, CDN fonts), so a local build can render a fallback state or fallback fonts. Don't fake data to fill a screenshot. Leave a `TODO(Si)` and say in the PR what's missing and why.

## Draft rules

- Write in Si's voice (first person, plain, warm). Use `TODO(Si)` for anything that needs his input rather than inventing it.
- Published PETALS blog URLs drop the date prefix from the filename (`src/content/blog/2026-10-23-foo.md` is `https://usepetals.com/blog/foo/`). `petals-team/marketingsite` is attached, so read the post itself and summarise what it says rather than just its description.
- Don't fabricate. If a value was read from a screenshot, flag it.
- Keep "How this is made" short: one or two sentences, not a description of the whole pipeline. Name only the sources this post actually used, and check them against the final post before finishing (including anything added while Si was editing), then one line on anything paused. For example: "This post was drafted by my weeknotes routine from my Spotify log and my repos, then edited by me. Exercise, habits and watching are taking a break while I rebuild how that data is collected."
- Keep the music commentary short: at most two sentences per listening session, after the stat cards.
- PR description: list sources used, what was skipped and why, and any data gaps.
- When asked for the todos (or when finishing a draft), list every `TODO(Si)` left in the post as a **numbered list** in chat, one line each, so Si can answer them item by item. Re-grep the post for `TODO(Si)` rather than working from memory, and give the line a short description of what is needed.
