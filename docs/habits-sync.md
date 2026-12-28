# Habits data sync

`scripts/sync-habits.sh` copies the canonical habit data files from iCloud Drive (`Projects/Habits`) into `habits-raw/` in this repo, ready for the Monday morning habits and weeknotes analysis.

```bash
npm run habits-sync:dry   # show what would change, write nothing
npm run habits-sync       # copy changed files
```

Flags: `--dry-run` (or `-n`), `--no-commit`, `--help`. Environment overrides: `HABITS_SRC`, `HABITS_DEST`, `HABITS_ICLOUD_WAIT` (seconds, default 20).

## What gets copied

One file list (the `manifest` function in the script) names the files to copy. Everything else is left out: screenshots, `Done/`, `To sort/`, `archive/`, backups, zips, PDFs, `claude-context.md` and the raw Castro backup.

| Source folder | Target | Files |
|---|---|---|
| `BBC iPlayer/` | `bbc-iplayer/` | `bbc_iplayer_viewing_history.json` |
| `CarPlay/` | `carplay/` | `Carplay.csv` |
| `Duolingo /` | `duolingo/` | `Duolingo_results.json` |
| `MapTap/` | `maptap/` | `MapTap_results.json` |
| `Netflix/` | `netflix/` | `netflix_viewing_history.json`, `netflix_week_*.json` |
| `Podcasts/` | `podcasts/` | `castro_ids.json`, `podcasts_summary.json`, `podcasts_week_*.json` |
| `Solitaire/` | `solitaire/` | `solitaire_results.json` |
| `YouTube/` | `youtube/` | `youtube_week_*.json` |
| `Yudoku/` | `yudoku/` | `Yudoku_results.json`, `Yudoku_results.csv` (legacy copy) |

Deliberately not synced: `Mood/` (YuLife mood log) and the weight CSV in the Habits root.

Any filename containing "backup" is skipped. Weekly files must start on a Monday, which drops YouTube's old pull-window files. Files that have since dropped off the list stay in the target and are listed in the summary.

## iCloud placeholders

Files that iCloud has offloaded (the macOS "dataless" flag) can't be read. A real run asks iCloud to download them all first, then waits up to `HABITS_ICLOUD_WAIT` seconds for each. Anything still not downloaded is skipped with a warning, and the script exits with code 2. A dry run doesn't trigger downloads, so it lists placeholders as skipped. To fetch them by hand, use Finder > right-click > Download Now.

## Committing

The script only commits when something changed, with the message `Habits data sync YYYY-MM-DD`, and then pushes. It refuses to commit if:

- the target is gitignored (the current setup, see below)
- `gh repo view` doesn't report the repo as `PRIVATE`

This repo is public, so `habits-raw/` is in `.gitignore` and `.eleventyignore`. The data stays local and is never published or built into the site. The published `/habits/` pages still read the curated files in `_data/habits/`.
