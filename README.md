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

**Community board post**: use the helper, which checks the post before saving it to `data/board.json`:

    python3 tools/add_post.py event "Post title" --by "First name" --date 2027-02-06 --time "2-5pm" \
        --where "Place" --blurb "One or two sentences." --support "How people can help" --link https://...
    python3 tools/add_post.py --list
    python3 tools/add_post.py --remove post-id
    python3 tools/add_post.py --prune      # delete posts that have already expired

Types: `event`, `business`, `project`, `win`, `ask`, `opportunity`. Events need `--date` and leave the page
the day after they happen. Everything else leaves 60 days after it was posted. Photos go in `images/board/`
(`--image /images/board/name.jpg --alt "What it shows"`). This repository is public: never put emails,
phone numbers or private notes in it.

**Virtual dates**: add `"virtual": true` to a date in `data/events.json`. With no `rsvp` link, its button says "Join online" and opens `/prompts/`.

**New Soft Sunday prompt**: in `prompts/index.html`, move the current "Latest" set into the top of the past list as a
`<details class="set">`, then put the new set in the `latest` card. Update the card under "from the journal" in `community/index.html` too.

**Schedule a set ahead of time**: put it in `<template data-show-at="...">` above the `latest` card on `/prompts/` and `/community/`
(`js/scheduled.js` swaps it in at that time). Afterward, make the swap permanent in the HTML and delete the template.

**Prompt answers**: visitors post on `/prompts/` (`js/comments.js`); answers live in Firebase (project intentional-spaces-5905d,
Intentional Spaces Google account). Review, delete or pause at `/moderate/`. The word filter and permissions are in the Firebase console
under Firestore, Rules. `data/comments.json` is the public web config, not a secret.

**Wording, photos, other links**: edit that page's `index.html`. Photos live in `images/`.
The nav and footer are repeated in each of the five pages, so change them in all five.

**SEO**: each page has its own title, description, canonical URL and social preview in its `<head>`.
Event structured data is generated automatically from `data/events.json` (next two dates per series;
dates whose place says "to be announced" are skipped). When you add a page, add it to `sitemap.xml`.

**Section colors**: add `band` plus `sand`, `taupe` or `dark` to a section for a full-width color. Colors are set at the
bottom of `css/style.css`. After changing the CSS or JS, bump the `?v=` date on every page so visitors get the new version.

## Publishing

The site is served by GitHub Pages from the `main` branch. Pushing a change publishes it in
about a minute. The custom domain is set by the `CNAME` file and the DNS records
at the domain registrar.

## Test locally

    python3 -m http.server 8000     # then open http://localhost:8000

**Replies**: one level deep, name required. Posters can untick "Let people reply to this". Tay's own answers are in `HOST` in `js/comments.js` (set date, then one answer per question, shown as one post); they show with their set.

## Legal pages, privacy and accessibility (added Dec 27, 2026)

`privacy/`, `terms/`, `cookies/`, `refunds/` and `accessibility/` are plain pages linked from every footer. Their wording describes what the site
does today, so **update them before you change how the site collects data**:

- Adding analytics, ads, a pixel, an embed (YouTube, Instagram feed, maps) or a new form: update `privacy/` and `cookies/` first, and add a consent banner if the tool sets non-essential cookies.
- Taking payments or selling tickets: update `refunds/` and `terms/`.
- Changing the Firebase prompts feature: update `privacy/` (what is stored and for how long).
- When you change a policy, change the "Last updated" date on that page.
- Fonts are hosted in `fonts/` (Newsreader and Figtree, SIL Open Font License). Do not add Google Fonts links; that would send visitors' IP addresses to Google.
- New photos need alt text. The gallery builder writes it; for other images add an `alt` that says what is in the picture.
- Test accessibility after big changes: run axe-core on every page (`/home/claude/work/axe_run.py` in the build sandbox).
