// Intentional Spaces site script.
// Page content lives in index.html; event dates live in data/events.json; community posts live in data/board.json.
(() => {
  // ---------- pages (#events, #community, #inner, #partner) ----------
  const PAGES = ['home', 'events', 'community', 'inner', 'partner'];
  const show = () => {
    const k = location.hash.slice(1);
    const v = PAGES.includes(k) ? k : 'home';
    PAGES.forEach(n => { document.getElementById('v-' + n).hidden = n !== v; });
    const t = k && document.getElementById(k);
    if (t) t.scrollIntoView(); else scrollTo(0, 0);
  };
  addEventListener('hashchange', show);
  show();

  // ---------- photo gallery ----------
  const g = document.querySelector('.photos'), pauseBtn = document.querySelector('.pause');
  let on = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const label = () => { pauseBtn.textContent = on ? 'Pause photos' : 'Play photos'; };
  label();
  pauseBtn.onclick = () => { on = !on; label(); };
  setInterval(() => {
    if (!on || !g.clientWidth) return;
    const end = g.scrollLeft + g.clientWidth >= g.scrollWidth - 5;
    g.scrollTo({ left: end ? 0 : g.scrollLeft + g.firstElementChild.clientWidth, behavior: 'smooth' });
  }, 3000);

  const getJSON = url => fetch(url, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(url); return r.json(); });
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };

  // ---------- events (data/events.json) ----------
  const IG = 'https://www.instagram.com/intentspce/';
  getJSON('data/events.json').then(data => {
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
  }).catch(() => {
    document.querySelectorAll('[data-s]').forEach(el => { el.textContent = 'Dates are posted on Instagram'; });
  });

  // ---------- community board (data/board.json) ----------
  const list = document.getElementById('board-list'), tabs = document.getElementById('board-tabs');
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
  getJSON('data/board.json').then(d => { posts = Array.isArray(d) ? d : []; }).catch(() => {}).then(() => { tabs.hidden = !posts.length; render(); });
})();
