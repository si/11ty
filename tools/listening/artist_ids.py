#!/usr/bin/env python3
"""Look up Spotify artist IDs for artists the listening page doesn't have yet.

Usage: artist_ids.py listening/plays.json listening/artists.json
Reads each new artist's ID from the public page of one of their tracks (needs open.spotify.com).
Existing entries are kept. Anything it can't find stays out, and the page links to a search instead.
"""
import html, json, os, re, sys, time, urllib.request

playsp, outp = sys.argv[1:3]
ids = json.load(open(outp)) if os.path.exists(outp) else {}
todo = {}
for p in json.load(open(playsp)):
    if p["a"] not in ids and p.get("i"):
        todo[p["a"]] = p["i"]
missed, errors = [], 0
for name, track in todo.items():
    try:
        req = urllib.request.Request("https://open.spotify.com/track/" + track, headers={"User-Agent": "Mozilla/5.0 (compatible; listening-page)"})
        page = urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "replace")
        errors = 0
    except Exception as e:
        missed.append(f"{name} ({e})")
        errors += 1
        if errors == 5:
            print("Stopping after 5 failures in a row", file=sys.stderr)
            break
        time.sleep(5)
        continue
    urls = re.findall(r'<meta name="music:musician" content="https://open\.spotify\.com/artist/(\w+)"', page)
    m = re.search(r'<meta name="music:musician_description" content="([^"]*)"', page)
    names = html.unescape(m.group(1)) if m else ""
    # The sheet lists the lead artist, so take the first ID, and only if the names agree
    if urls and names.casefold().startswith(name.casefold()):
        ids[name] = urls[0]
    else:
        missed.append(name)
    time.sleep(0.3)
with open(outp, "w") as f:
    json.dump(dict(sorted(ids.items())), f, ensure_ascii=False, indent=0)
    f.write("\n")
print(len(ids), "artists with IDs;", len(missed), "not found", missed[:20])
