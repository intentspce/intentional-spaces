#!/usr/bin/env python3
"""Add (or replace) an event date in data/events.json.

  python3 tools/add_event.py coffee "2027-02-13 10:00" "Venue, address" https://partiful.com/e/XXXX
  python3 tools/add_event.py admin  "2027-02-18 18:30" "Simona's, 2510 S Congress Ave" https://partiful.com/e/XXXX
  python3 tools/add_event.py --prune          # drop dates older than 30 days

Series keys: coffee, admin, soft. Times are Austin local time; the script works out
whether the offset is -06:00 (winter) or -05:00 (daylight saving time).
"""
import json, sys, pathlib
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

path = pathlib.Path(__file__).resolve().parent.parent / "data" / "events.json"
data = json.loads(path.read_text())
tz = ZoneInfo(data.get("timezone", "America/Chicago"))

def save():
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")

if sys.argv[1:] == ["--prune"]:
    cutoff = datetime.now(timezone.utc) - timedelta(days=30)
    for s in data["series"].values():
        s["dates"] = [d for d in s["dates"] if datetime.fromisoformat(d["start"]) > cutoff]
    save(); print("pruned"); sys.exit()

if len(sys.argv) != 5:
    sys.exit(__doc__)
key, when, place, url = sys.argv[1:]
if key not in data["series"]:
    sys.exit(f"unknown series '{key}'; use one of: {', '.join(data['series'])}")
if not url.startswith("https://"):
    sys.exit("the RSVP link must start with https://")
start = datetime.strptime(when, "%Y-%m-%d %H:%M").replace(tzinfo=tz).isoformat()
dates = [d for d in data["series"][key]["dates"] if d["start"] != start]
dates.append({"start": start, "place": place, "rsvp": url})
data["series"][key]["dates"] = sorted(dates, key=lambda d: d["start"])
save(); print(f"{key}: {start} at {place}")
