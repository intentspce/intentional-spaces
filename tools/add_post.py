#!/usr/bin/env python3
"""Add, list or remove community board posts in data/board.json. See README."""
import argparse, json, pathlib, re, sys
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

ROOT = pathlib.Path(__file__).resolve().parent.parent
PATH = ROOT / "data" / "board.json"
KINDS = ["event", "business", "project", "win", "ask", "opportunity"]
today = datetime.now(ZoneInfo("America/Chicago")).date()

a = argparse.ArgumentParser(description=__doc__)
a.add_argument("type", nargs="?", choices=KINDS)
a.add_argument("title", nargs="?")
for f in ("by", "date", "end-date", "time", "where", "blurb", "support", "link", "image", "alt"):
    a.add_argument("--" + f)
a.add_argument("--list", action="store_true")
a.add_argument("--remove", metavar="ID")
a.add_argument("--prune", action="store_true")
o = a.parse_args()
posts = json.loads(PATH.read_text())

def expired(p):
    if p.get("date"):
        return date.fromisoformat(p.get("end_date") or p["date"]) < today
    return date.fromisoformat(p["posted"]) + timedelta(days=60) < today

def save(ps):
    PATH.write_text(json.dumps(ps, indent=2, ensure_ascii=False) + "\n")

if o.list:
    for p in posts:
        print(f"{p['id']}  [{p['type']}]  {p['title']}{'  (expired)' if expired(p) else ''}")
elif o.remove:
    keep = [p for p in posts if p["id"] != o.remove]
    if len(keep) == len(posts): sys.exit("no post with that id; try --list")
    save(keep); print("removed", o.remove)
elif o.prune:
    keep = [p for p in posts if not expired(p)]
    save(keep); print("removed", len(posts) - len(keep), "expired")
else:
    if not (o.type and o.title): sys.exit("need a type and a title, or --list / --remove / --prune")
    if o.type == "event" and not o.date: sys.exit("events need --date YYYY-MM-DD")
    if o.link and not o.link.startswith("https://"): sys.exit("--link must start with https://")
    for d in (o.date, o.end_date):
        if d: date.fromisoformat(d)
    if o.date and date.fromisoformat(o.end_date or o.date) < today: sys.exit("that date has already passed")
    if o.image and not (o.image.startswith("/images/board/") and (ROOT / o.image.lstrip("/")).is_file()):
        sys.exit("--image must be a file that exists in /images/board/")
    if o.image and not o.alt: sys.exit("--image needs --alt, a short description of the picture")
    text = " ".join(filter(None, (o.title, o.by, o.blurb, o.support, o.where)))
    if re.search(r"\S+@\S+\.\S+|\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}", text):
        sys.exit("that looks like an email or phone number; the board is public, so leave it out")
    base = re.sub(r"[^a-z0-9]+", "-", o.title.lower()).strip("-")[:50] or "post"
    if base in ("main", "next"): base += "-post"
    pid, n = base, 2
    while any(p["id"] == pid for p in posts): pid, n = f"{base}-{n}", n + 1
    p = {"id": pid, "type": o.type, "title": o.title, "by": o.by, "date": o.date, "end_date": o.end_date, "time": o.time,
         "where": o.where, "blurb": o.blurb, "support": o.support, "link": o.link, "image": o.image, "image_alt": o.alt,
         "posted": today.isoformat()}
    posts.append({k: v for k, v in p.items() if v}); save(posts)
    print(f"added: https://intentspce.com/community/#{pid}")
