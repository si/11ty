#!/usr/bin/env python3
"""Tag raw plays with genre and mood for the /listening page.

Usage: build_listening.py raw_plays.json genres.json out/plays.json
raw_plays.json: [[iso_timestamp, title, artist, duration_s, bpm, spotify_track_id?], ...] (already deduped, date-filtered)
genres.json: artist -> genre map plus Christmas settings. Add new artists there.
Prints artists that fell back to the tempo guess so they can be added to genres.json.
"""
import json, re, sys, collections
raw, cfgp, outp = sys.argv[1:4]
cfg = json.load(open(cfgp)); G = cfg["artists"]
XA = set(cfg["christmas_artists"]); XONLY = set(cfg["christmas_only_artists"])
XF = cfg["christmas_from"]; XD = set(cfg["christmas_days"])
XT = re.compile(r"underneath the tree|one more sleep|soul holidays|listen to the bells|my favorite things|this gift|feliz navidad|christmas|xmas|santa|snow|sleigh|rudolph|jingle|noel|mistletoe|holly|silent night|joy to the world|little drummer|winter wonderland|deck the hall|holy night|mary, did you know|herald angels|frosty|do they know|merry|man with the bag|o come|emmanuel|8 days|stay another day|hippopotamus|what christmas means|step into|wonderful christmastime|mele kalikimaka|baby please come home|last christmas|ave maria|santa baby|angel|bells|rockin'|the christmas song|carol|reindeer|fairytale|mary's boy child|driving home", re.I)
XSTRICT = re.compile(r"christmas|xmas|santa|snow|sleigh|rudolph|jingle|mistletoe|holly|silent night|joy to the world|little drummer|winter wonderland|deck the hall|holy night|herald angels|frosty|merry|man with the bag|stay another day|hippopotamus|baby please come home", re.I)
XM, H, PO = "Christmas", "House & Nu-disco", "Pop"
UKG = "UK Garage"
DAYS = cfg.get("genre_days", {})  # whole days spent on one genre, e.g. a UK garage session
SUFFIX = re.compile(r" - (Remaster(ed)?( \d{4})?|\d{4} Remaster(ed)?|Radio Edit|Single Version|Extended Mix|Original Mix|Edit|Mixed|Radio Mix|Single Remix|Main Mix|Studio Version|Radio Remix)$")
def genre(a, t, day, b):
    if day in XD: return XM
    if day in DAYS: return DAYS[day]
    if day >= XF:
        if XT.search(t) and not re.search(r"angel of mine|angel vision", t, re.I):
            if a in XA or XSTRICT.search(t): return XM
        if a in XONLY: return XM
    if a in G: return G[a]
    return H if 112 <= b <= 136 else PO
def mood(g, b):
    if g == XM: return "Festive"
    if g == "Chill & Classical": return "Mellow"
    if g in (H, UKG, "Disco & Funk"): return "Dancefloor" if b >= 118 else "Groove"
    if g in ("Soul & R&B", "Jazz & Swing"): return "Groove" if b >= 100 else "Mellow"
    if g in ("Singer-songwriter", "Indie & Alt"): return "Wistful" if b < 112 else "Feel-good"
    if g == PO: return "Wistful" if b < 95 else "Feel-good"
    if g == "Rock & Britpop": return "Throwback" if b >= 105 else "Wistful"
    if g == "Hip-Hop": return "Feel-good" if b >= 105 else "Groove"
    return "Feel-good"
out = []; fallback = collections.Counter()
for t, s, a, d, b, *rest in json.load(open(raw)):
    g = genre(a, s, t[:10], b)
    if a not in G and g != XM and t[:10] not in DAYS: fallback[a] += 1
    out.append({"t": t[:16], "s": SUFFIX.sub("", s), "a": a, "d": round(d), "b": round(b, 1), "g": g, "m": mood(g, b), **({"i": rest[0]} if rest and rest[0] else {})})
out.sort(key=lambda o: o["t"])
with open(outp, "w") as f:
    f.write("[\n" + ",\n".join(json.dumps(o, ensure_ascii=False, separators=(",", ":")) for o in out) + "\n]")
print(len(out), "plays;", out[0]["t"][:10], "to", out[-1]["t"][:10])
print("Unmapped artists (tempo guess):", len(fallback))
