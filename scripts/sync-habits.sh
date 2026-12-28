#!/usr/bin/env bash
#
# sync-habits.sh
#
# Copies Si's canonical habit data files (JSON, plus CSV where that is the
# source) from iCloud Drive into this repo for the weekly analysis that
# feeds weeknotes and the /habits/ pages. See docs/habits-sync.md.
#
# Usage:
#   scripts/sync-habits.sh [--dry-run] [--no-commit] [--help]
#
# Environment overrides:
#   HABITS_SRC   source folder (default: iCloud Drive > Projects > Habits)
#   HABITS_DEST  target folder (default: <repo>/habits-raw)
#   HABITS_ICLOUD_WAIT  seconds to wait for an iCloud download (default: 20)
#
# Exit codes: 0 success, 1 error, 2 synced but some files were skipped
# because they are iCloud placeholders that would not download.

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="${HABITS_SRC:-$HOME/Library/Mobile Documents/com~apple~CloudDocs/Projects/Habits}"
DEST="${HABITS_DEST:-$REPO_ROOT/habits-raw}"
ICLOUD_WAIT="${HABITS_ICLOUD_WAIT:-20}"

DRY_RUN=0
COMMIT=1

usage() {
  sed -n '3,17p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
}

for arg in "$@"; do
  case "$arg" in
    --dry-run|-n) DRY_RUN=1 ;;
    --no-commit)  COMMIT=0 ;;
    --help|-h)    usage; exit 0 ;;
    *) echo "Unknown option: $arg" >&2; usage >&2; exit 1 ;;
  esac
done

warn() { echo "WARNING: $*" >&2; }

# ---------------------------------------------------------------------------
# Manifest: "<source subfolder>|<target subfolder>|<filename glob>"
#
# Only canonical data files are listed. Everything else (screenshots, Done/,
# To sort/, archive/, backups, zips, PDFs, claude-context.md, Castro's raw
# .castrobackup) is excluded simply by not matching. Weekly globs are also
# checked to start on a Monday, which drops YouTube's legacy pull-window files.
# ---------------------------------------------------------------------------
manifest() {
  cat <<'EOF'
BBC iPlayer|bbc-iplayer|bbc_iplayer_viewing_history.json
CarPlay|carplay|Carplay.csv
Duolingo |duolingo|Duolingo_results.json
MapTap|maptap|MapTap_results.json
Netflix|netflix|netflix_viewing_history.json
Netflix|netflix|netflix_week_*_to_*.json
Podcasts|podcasts|castro_ids.json
Podcasts|podcasts|podcasts_summary.json
Podcasts|podcasts|podcasts_week_*_to_*.json
Solitaire|solitaire|solitaire_results.json
YouTube|youtube|youtube_week_*_to_*.json
Yudoku|yudoku|Yudoku_results.json
Yudoku|yudoku|Yudoku_results.csv
EOF
}

# True when a weekly filename's start date is a Monday.
starts_on_monday() {
  local name="$1" start
  start="$(echo "$name" | sed -nE 's/.*_week_([0-9]{4}-[0-9]{2}-[0-9]{2})_to_.*/\1/p')"
  [ -z "$start" ] && return 0 # not a weekly file
  [ "$(date -j -f %Y-%m-%d "$start" +%u 2>/dev/null)" = "1" ]
}

is_dataless() {
  # macOS marks evicted iCloud files with the "dataless" flag.
  [ -n "$(find "$1" -maxdepth 0 -flags +dataless 2>/dev/null)" ]
}

# Ask iCloud to download a placeholder and wait a little for it.
try_download() {
  local file="$1" waited=0
  brctl download "$file" >/dev/null 2>&1 || true
  while is_dataless "$file" && [ "$waited" -lt "$ICLOUD_WAIT" ]; do
    sleep 1
    waited=$((waited + 1))
  done
  ! is_dataless "$file"
}

[ -d "$SRC" ] || { echo "Source folder not found: $SRC" >&2; exit 1; }

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

# Real runs: ask iCloud to fetch every placeholder up front, so they download
# in parallel rather than one wait per file. Dry runs leave iCloud alone.
if [ "$DRY_RUN" = "0" ]; then
  requested=0
  while IFS='|' read -r src_sub _ pattern; do
    [ -d "$SRC/$src_sub" ] || continue
    while IFS= read -r -d '' file; do
      brctl download "$file" >/dev/null 2>&1 || true
      requested=$((requested + 1))
    done < <(find "$SRC/$src_sub" -maxdepth 1 -type f -name "$pattern" -flags +dataless -print0 2>/dev/null)
  done < <(manifest)
  [ "$requested" -gt 0 ] && echo "Requested $requested iCloud download(s)..."
fi

new_count=0; updated_count=0; unchanged_count=0; skipped_count=0
: > "$WORK/report"
: > "$WORK/expected"

while IFS='|' read -r src_sub dest_sub pattern; do
  [ -z "$src_sub" ] && continue
  src_dir="$SRC/$src_sub"
  if [ ! -d "$src_dir" ]; then
    warn "habit folder missing: $src_sub"
    continue
  fi

  # Also catch iCloud's older ".<name>.icloud" stub files for this pattern.
  while IFS= read -r -d '' stub; do
    warn "iCloud stub not downloaded, skipped: $src_sub/$(basename "$stub")"
    skipped_count=$((skipped_count + 1))
  done < <(find "$src_dir" -maxdepth 1 -type f -name ".${pattern}.icloud" -print0)

  while IFS= read -r -d '' file; do
    name="$(basename "$file")"
    case "$name" in *backup*|*Backup*) continue ;; esac
    starts_on_monday "$name" || continue

    rel="$dest_sub/$name"
    if is_dataless "$file"; then
      if [ "$DRY_RUN" = "1" ] || ! try_download "$file"; then
        warn "iCloud placeholder (not downloaded), skipped: $src_sub/$name"
        skipped_count=$((skipped_count + 1))
        continue
      fi
    fi

    echo "$rel" >> "$WORK/expected"
    target="$DEST/$rel"
    if [ ! -e "$target" ]; then
      status="new"; new_count=$((new_count + 1))
    elif cmp -s "$file" "$target"; then
      status="unchanged"; unchanged_count=$((unchanged_count + 1))
    else
      status="updated"; updated_count=$((updated_count + 1))
    fi
    printf '%s\t%s\n' "$status" "$rel" >> "$WORK/report"

    if [ "$status" != "unchanged" ] && [ "$DRY_RUN" = "0" ]; then
      mkdir -p "$DEST/$dest_sub"
      # --checksum: decide on content, not iCloud's often-touched mtimes.
      rsync -t --checksum "$file" "$target"
    fi
  done < <(find "$src_dir" -maxdepth 1 -type f -name "$pattern" -print0 | sort -z)
done < <(manifest)

# Files in the target that are no longer in the manifest (reported, not deleted).
orphans=""
if [ -d "$DEST" ]; then
  orphans="$(cd "$DEST" && find . -type f ! -name '.DS_Store' | sed 's|^\./||' | sort \
    | comm -23 - <(sort "$WORK/expected") || true)"
fi

# ---------------------------------------------------------------------------
# Summary
# ---------------------------------------------------------------------------
[ "$DRY_RUN" = "1" ] && echo "DRY RUN: nothing written."
echo "Source: $SRC"
echo "Target: $DEST"
echo
grep -v '^unchanged' "$WORK/report" | sed 's/^/  /' || true
echo
echo "Summary: $new_count new, $updated_count updated, $unchanged_count unchanged, $skipped_count skipped"
if [ -n "$orphans" ]; then
  echo "In target but no longer synced (left in place):"
  echo "$orphans" | sed 's/^/  /'
fi

changed=$((new_count + updated_count))

# ---------------------------------------------------------------------------
# Commit and push, only when something changed and it is safe to do so.
# ---------------------------------------------------------------------------
if [ "$DRY_RUN" = "1" ] || [ "$COMMIT" = "0" ] || [ "$changed" = "0" ]; then
  [ "$changed" = "0" ] && echo "No changes, nothing to commit."
elif [ "${DEST#"$REPO_ROOT"/}" = "$DEST" ]; then
  echo "Target is outside the repo: nothing to commit."
elif git -C "$REPO_ROOT" check-ignore -q "$DEST/"; then
  echo "Target is gitignored: data kept locally, not committed."
else
  visibility="$(cd "$REPO_ROOT" && gh repo view --json visibility -q .visibility 2>/dev/null || echo UNKNOWN)"
  if [ "$visibility" != "PRIVATE" ]; then
    warn "repo visibility is $visibility; refusing to commit personal habit data."
  else
    cd "$REPO_ROOT"
    git add -- "$DEST"
    if git diff --cached --quiet -- "$DEST"; then
      echo "Nothing staged, nothing to commit."
    else
      git commit -m "Habits data sync $(date +%Y-%m-%d)" -- "$DEST"
      git push
    fi
  fi
fi

[ "$skipped_count" -gt 0 ] && exit 2
exit 0
