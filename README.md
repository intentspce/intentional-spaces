# Intentional Spaces website

A plain static site (no build step) at https://intentspce.com. Each page is its own real URL so Google can index it:
`index.html` (home), `events/`, `community/`, `inner-circle/`, `partner/`. `css/style.css` is the look,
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

**Wording, photos, other links**: edit that page's `index.html`. Photos live in `images/`.
The nav and footer are repeated in each of the five pages, so change them in all five.

**SEO**: each page has its own title, description, canonical URL and social preview in its `<head>`.
Event structured data is generated automatically from `data/events.json` (next two dates per series;
dates whose place says "to be announced" are skipped). When you add a page, add it to `sitemap.xml`.

## Publishing

The site is served by GitHub Pages from the `main` branch. Pushing a change publishes it in
about a minute. The custom domain is set by the `CNAME` file and the DNS records
at the domain registrar.

## Test locally

    python3 -m http.server 8000     # then open http://localhost:8000
