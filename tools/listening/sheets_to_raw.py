#!/usr/bin/env python3
"""Merge 'Spotify - Week NN' sheet dumps into raw_plays.json.

Usage: sheets_to_raw.py raw_plays.json dump [dump ...]
Each dump is the JSON from the Sheets get_spreadsheet call with includeGridData=true.
Sheet columns: time, title, artist, id, url, isrc, duration_s, bpm.
Existing plays are kept; exact repeats (same minute, title and artist) are dropped.
"""
import json, os, sys, datetime

rawp, dumps = sys.argv[1], sys.argv[2:]
START = "2026-10-01"  # the page covers plays from this date
plays = {}
if os.path.exists(rawp):
    for p in json.load(open(rawp)):
        if p[0] >= START:
            plays[tuple(p[:3])] = p
before = len(plays)
for path in dumps:
    d = json.load(open(path))
    d = d.get("content", d)
    n = 0
    for sheet in d["sheets"]:
        for data in sheet.get("data", []):
            for row in data.get("rowData", []):
                v = [c.get("formattedValue", "") for c in row.get("values", [])]
                if len(v) < 3 or not v[1]:
                    continue
                try:
                    t = datetime.datetime.strptime(v[0], "%B %d, %Y at %I:%M%p").isoformat(timespec="minutes")
                except ValueError:
                    print("Skipped row:", v[:3], file=sys.stderr)
                    continue
                dur, bpm = (float(v[i]) if len(v) > i and v[i] else 0 for i in (6, 7))
                if t < START:
                    continue
                plays[(t, v[1], v[2])] = [t, v[1], v[2], dur, bpm, v[3] if len(v) > 3 else ""]
                n += 1
    print(d["properties"]["title"], n, "rows")
with open(rawp, "w") as f:
    f.write("[\n" + ",\n".join(json.dumps(p, ensure_ascii=False, separators=(",", ":")) for p in sorted(plays.values(), key=lambda p: p[:3])) + "\n]\n")
print(len(plays), "plays,", len(plays) - before, "new")
