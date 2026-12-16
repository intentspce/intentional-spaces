// Intentional Spaces site script.
// Every page loads this file. Event dates come from /data/events.json and community posts from /data/board.json.
(() => {
  const $ = s => document.querySelector(s);
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  const getJSON = url => fetch(url, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(url); return r.json(); });
  const SITE = 'https://intentspce.com';
  const IG = 'https://www.instagram.com/intentspce/';

  // ---------- photo gallery (home page) ----------
  const g = $('.photos'), pauseBtn = $('.pause');
  if (g && pauseBtn) {
    let on = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const label = () => { pauseBtn.textContent = on ? 'Pause photos' : 'Play photos'; };
    label();
    pauseBtn.onclick = () => { on = !on; label(); };
    setInterval(() => {
      if (!on || !g.clientWidth) return;
      const end = g.scrollLeft + g.clientWidth >= g.scrollWidth - 5;
      g.scrollTo({ left: end ? 0 : g.scrollLeft + g.firstElementChild.clientWidth, behavior: 'smooth' });
    }, 3000);
  }

  // ---------- events (data/events.json): dates on the page + event structured data for Google ----------
  if (document.querySelector('[data-s], [data-rsvp]')) {
    getJSON('/data/events.json').then(data => {
      const tz = { timeZone: data.timezone || 'America/Chicago' };
      const fmt = (iso, tm) => {
        const d = new Date(iso);
        const day = d.toLocaleDateString('en-US', { ...tz, weekday: 'short', month: 'short', day: 'numeric' });
        const time = tm || d.toLocaleTimeString('en-US', { ...tz, hour: 'numeric', minute: '2-digit' }).replace(':00', '').replace(' ', '').toLowerCase();
        return day + ', ' + time;
      };
      // a date stays "upcoming" until 3 hours after it starts
      const upcoming = s => s.dates.filter(x => new Date(x.start).getTime() + 3 * 36e5 > Date.now())
                                   .sort((a, b) => new Date(a.start) - new Date(b.start));
      document.querySelectorAll('[data-s]').forEach(el => {
        const s = data.series[el.dataset.s], up = upcoming(s);
        el.textContent = '';
        const add = t => { if (el.firstChild) el.appendChild(document.createElement('br')); el.appendChild(document.createTextNode(t)); };
        add(s.frequency);
        if (!up.length) { add('Next date coming soon'); return; }
        add('Next: ' + fmt(up[0].start, s.time_text) + ' · ' + up[0].place);
        if (up[1]) add('Then: ' + fmt(up[1].start, s.time_text) + ' · ' + up[1].place);
      });
      document.querySelectorAll('[data-rsvp]').forEach(a => {
        const up = upcoming(data.series[a.dataset.rsvp]);
        if (up.length && /^https:\/\//.test(up[0].rsvp || '')) a.href = up[0].rsvp;
        else { a.href = IG; a.textContent = 'Follow for dates'; }
      });

      // Event structured data (schema.org) for the next two dates of each series that have a real place
      const events = [];
      Object.values(data.series).forEach(s => {
        upcoming(s).slice(0, 2).forEach(d => {
          if (/to be announced|tbd/i.test(d.place)) return;
          const ev = {
            '@type': 'Event', name: s.name || s.label, description: s.description || undefined,
            startDate: d.start, eventStatus: 'https://schema.org/EventScheduled',
            eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
            location: { '@type': 'Place', name: d.place.split(',')[0], address: d.place + ', Austin, TX' },
            image: SITE + '/images/social.jpg',
            isAccessibleForFree: true,
            organizer: { '@type': 'Organization', name: 'Intentional Spaces', url: SITE + '/' }
          };
          if (s.duration_minutes) ev.endDate = new Date(new Date(d.start).getTime() + s.duration_minutes * 60000).toISOString();
          if (/^https:\/\//.test(d.rsvp || '')) ev.offers = { '@type': 'Offer', url: d.rsvp, price: 0, priceCurrency: 'USD', availability: 'https://schema.org/InStock' };
          events.push(ev);
        });
      });
      if (events.length) {
        const ld = document.createElement('script');
        ld.type = 'application/ld+json';
        ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': events });
        document.head.appendChild(ld);
      }
    }).catch(() => {
      document.querySelectorAll('[data-s]').forEach(el => { el.textContent = 'Dates are posted on Instagram'; });
    });
  }

  // ---------- community board (data/board.json) ----------
  const list = $('#board-list'), tabs = $('#board-tabs');
  if (list && tabs) {
    let posts = [], f = 'all';
    const render = () => {
      list.textContent = '';
      const v = posts.filter(p => f === 'all' || p.type === f);
      if (!v.length) { list.appendChild(mk('p', '', posts.length ? 'Nothing here yet.' : 'The first posts land here soon. Be one of them.')); return; }
      v.forEach(p => {
        const a = mk('article');
        a.appendChild(mk('h3', '', p.title || ''));
        const m = [p.when, p.where].filter(Boolean).join(' · ');
        if (m) a.appendChild(mk('p', 'when', m));
        if (p.blurb) a.appendChild(mk('p', '', p.blurb));
        if (p.by) a.appendChild(mk('p', 'when', 'Shared by ' + p.by));
        if (/^https:\/\//.test(p.link || '')) { const l = mk('a', 'btn', 'Learn more'); l.href = p.link; l.target = '_blank'; l.rel = 'noopener'; a.appendChild(l); }
        list.appendChild(a);
      });
    };
    tabs.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      f = b.dataset.f;
      tabs.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      render();
    });
    getJSON('/data/board.json').then(d => { posts = Array.isArray(d) ? d : []; }).catch(() => {}).then(() => { tabs.hidden = !posts.length; render(); });
  }
})();
