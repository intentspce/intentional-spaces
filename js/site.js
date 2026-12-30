// Intentional Spaces site script.
// Every page loads this file. Event dates come from /data/events.json and community posts from /data/board.json.
(() => {
  const $ = s => document.querySelector(s);
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  const getJSON = url => fetch(url, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(url); return r.json(); });
  const SITE = 'https://intentspce.com';
  const IG = 'https://www.instagram.com/intentspce/';

  // ---------- photo gallery (home page) ----------
  const g = $('.photos'), pauseBtn = $('.pause:not(.ppause)');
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

  // ---------- partner strip ----------
  const pp = $('.ppause');
  if (pp) pp.onclick = () => { pp.textContent = pp.parentElement.classList.toggle('still') ? 'Play partners' : 'Pause partners'; };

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
        if (up[1]) {
          add('Then: ' + fmt(up[1].start, s.time_text) + ' · ' + up[1].place);
          // the button covers the next date, so the one after it gets its own RSVP link
          if (/^https:\/\//.test(up[1].rsvp || '')) {
            const a = document.createElement('a'); a.href = up[1].rsvp; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'RSVP';
            a.setAttribute('aria-label', 'RSVP for ' + (s.name || s.label) + ', ' + fmt(up[1].start, s.time_text));
            el.append(' · ', a);
          }
        }
      });
      document.querySelectorAll('[data-rsvp]').forEach(a => {
        const up = upcoming(data.series[a.dataset.rsvp]);
        if (up.length && /^https:\/\//.test(up[0].rsvp || '')) a.href = up[0].rsvp;
        else if (up.length && up[0].virtual) { a.href = '/prompts/'; a.removeAttribute('target'); a.textContent = 'Join online'; }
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
            eventAttendanceMode: 'https://schema.org/' + (d.virtual ? 'Online' : 'Offline') + 'EventAttendanceMode',
            location: d.virtual ? { '@type': 'VirtualLocation', url: SITE + '/prompts/' } : { '@type': 'Place', name: d.place.split(',')[0], address: d.place + ', Austin, TX' },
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

  // ---------- community hub: next dates across every series ----------
  const next = $('#next-list');
  if (next) getJSON('/data/events.json').then(data => {
    const tz = { timeZone: data.timezone || 'America/Chicago' }, now = Date.now();
    const all = Object.values(data.series).flatMap(s => s.dates.map(d => ({ ...d, s })))
      .filter(d => new Date(d.start).getTime() + 3 * 36e5 > now)
      .sort((a, b) => new Date(a.start) - new Date(b.start)).slice(0, 5);
    if (!all.length) return;
    next.textContent = '';
    all.forEach(d => {
      const t = new Date(d.start), li = mk('li'), mid = mk('div');
      li.appendChild(mk('span', 'd', t.toLocaleDateString('en-US', { ...tz, weekday: 'short', month: 'short', day: 'numeric' })));
      mid.appendChild(mk('p', 'n', d.s.name));
      const time = d.s.time_text || t.toLocaleTimeString('en-US', { ...tz, hour: 'numeric', minute: '2-digit' }).replace(':00', '').replace(/\s/g, '').toLowerCase();
      mid.appendChild(mk('p', '', time + ' · ' + d.place));
      li.appendChild(mid);
      if (/^https:\/\//.test(d.rsvp || '')) { const a = mk('a', 'btn', 'RSVP free'); a.href = d.rsvp; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-label', 'RSVP free for ' + d.s.name); const r = mk('div', 'row'); r.appendChild(a); li.appendChild(r); }
      else if (d.virtual) { const a = mk('a', 'btn', 'Join online'); a.href = '/prompts/'; a.setAttribute('aria-label', 'Join ' + d.s.name + ' online'); const r = mk('div', 'row'); r.appendChild(a); li.appendChild(r); }
      next.appendChild(li);
    });
  }).catch(() => {});

  // ---------- community board (data/board.json) ----------
  // Types match the choices on the Tally form. See README for the fields.
  const KINDS = { event: ['Event', 'Events'], business: ['Business', 'Businesses'], project: ['Creative project', 'Projects'],
                  win: ['Good news', 'Good news'], ask: ['Looking for', 'Looking for'], opportunity: ['Opportunity', 'Opportunities'] };
  const list = $('#board-list'), tabs = $('#board-tabs');
  if (list && tabs) {
    let posts = [], f = 'all';
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' }); // YYYY-MM-DD
    const nice = iso => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    const plus = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
    // events leave after their (last) day; everything else 60 days after it was posted
    const live = p => p && p.title && KINDS[p.type] && (p.date ? (p.end_date || p.date) >= today : !p.posted || plus(p.posted, 60) >= today);
    const card = p => {
      const a = mk('article'); if (p.id) a.id = p.id;
      if (/^\/images\/board\//.test(p.image || '')) { const im = mk('img'); im.src = p.image; im.alt = p.image_alt || ''; im.loading = 'lazy'; a.appendChild(im); }
      a.appendChild(mk('p', 'kind', KINDS[p.type][0]));
      a.appendChild(mk('h3', '', p.title));
      const m = [p.date && nice(p.date) + (p.end_date ? ' to ' + nice(p.end_date) : ''), p.time, p.where].filter(Boolean).join(' · ');
      if (m) a.appendChild(mk('p', 'when', m));
      if (p.blurb) a.appendChild(mk('p', '', p.blurb));
      if (p.support) { const h = mk('p', 'help'); h.appendChild(mk('b', '', 'How to show up')); h.appendChild(document.createTextNode(p.support)); a.appendChild(h); }
      if (p.by) a.appendChild(mk('p', 'kind', 'Shared by ' + p.by));
      const row = mk('div', 'row');
      if (/^https:\/\//.test(p.link || '')) { const l = mk('a', 'btn', 'Learn more'); l.href = p.link; l.target = '_blank'; l.rel = 'noopener nofollow'; l.setAttribute('aria-label', 'Learn more about ' + p.title); row.appendChild(l); }
      if (p.id) {
        const s = mk('button', 'btn', 'Share'); s.type = 'button'; s.setAttribute('aria-label', 'Share ' + p.title);
        s.onclick = async () => {
          const url = SITE + '/community/#' + p.id;
          try { if (navigator.share) await navigator.share({ title: p.title, url }); else { await navigator.clipboard.writeText(url); s.textContent = 'Link copied'; setTimeout(() => { s.textContent = 'Share'; }, 2000); } } catch (e) { /* closed the share sheet */ }
        };
        row.appendChild(s);
      }
      if (row.firstChild) a.appendChild(row);
      return a;
    };
    const render = () => {
      list.textContent = '';
      if (!posts.length) {
        const e = mk('div', 'empty'); e.appendChild(mk('h3', '', 'the first posts land here soon'));
        e.appendChild(mk('p', '', 'Launching something, hosting something, or proud of something? Be one of the first.')); list.appendChild(e); return;
      }
      posts.filter(p => f === 'all' || p.type === f).forEach(p => list.appendChild(card(p)));
    };
    const tab = (k, label) => {
      const b = mk('button', '', label); b.type = 'button'; b.setAttribute('aria-pressed', k === f);
      b.onclick = () => { f = k; tabs.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); render(); };
      tabs.appendChild(b);
    };
    getJSON('/data/board.json').then(d => { posts = (Array.isArray(d) ? d : []).filter(live); }).catch(() => {}).then(() => {
      // dated posts first, soonest at the top; then newest posts
      posts.sort((a, b) => (a.date && b.date) ? a.date.localeCompare(b.date) : a.date ? -1 : b.date ? 1 : (b.posted || '').localeCompare(a.posted || ''));
      const kinds = Object.keys(KINDS).filter(k => posts.some(p => p.type === k));
      if (kinds.length > 1) { tab('all', 'All'); kinds.forEach(k => tab(k, KINDS[k][1])); tabs.hidden = false; }
      render();
      if (location.hash) { const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t && list.contains(t)) { t.scrollIntoView(); t.style.outline = '2px solid'; } }
    });
  }

  // prompts page: a link to one set (/prompts/#2026-11-01) opens it
  const setOpen = () => { const t = document.getElementById(location.hash.slice(1)); if (t && t.tagName === 'DETAILS') { t.open = true; t.scrollIntoView(); } };
  if ($('.set')) { setOpen(); addEventListener('hashchange', setOpen); }

  // Home Screen clip: plays once when it scrolls into view
  const clip = $('.save video');
  if (clip && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); clip.play().catch(() => {}); } }, { threshold: .6 });
    io.observe(clip);
  }
})();
