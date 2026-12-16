# Intentional Spaces website

A plain static site (no build step). `index.html` holds the pages, `css/style.css` the look,
`js/site.js` the behavior, and the two files in `data/` hold what changes most often.

## The usual updates

**New event date** (edit `data/events.json`, or run the helper):

    python3 tools/add_event.py coffee "2027-02-13 10:00" "Venue, address" https://partiful.com/e/XXXX

Series keys: `coffee`, `admin`, `soft`. The site shows the next two upcoming dates for each,
hides a date 3 hours after it starts, and sends the RSVP button to the next date's link.
If every date has passed it says "Next date coming soon" and the button goes to Instagram.
Dates in `events.json` are ISO times with the Austin offset (-06:00 in winter, -05:00 during
daylight saving time); the helper script picks the right one for you.

**Community board post** (edit `data/board.json`, a list of posts):

    [{"type": "event", "title": "Name", "when": "Sat, Feb 7", "where": "Place",
      "blurb": "One or two sentences.", "by": "Name", "link": "https://..."}]

`type` is `event` or `business`. Only `title` is required. Links must start with `https://`.

**Wording, photos, other links**: edit `index.html`. Photos live in `images/`.

## Publishing

The site is served by GitHub Pages from the `main` branch. Pushing a change publishes it in
about a minute. The custom domain is set by the `CNAME` file (once added) and the DNS records
at the domain registrar.

## Test locally

    python3 -m http.server 8000     # then open http://localhost:8000
