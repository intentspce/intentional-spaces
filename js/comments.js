// Public answers on Soft Sunday prompts. Storage: Firestore (config in /data/comments.json).
// Limits, the word filter and who can delete are enforced by firestore.rules, not by this file.
const V = 'https://www.gstatic.com/firebasejs/11.10.0/';
const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
const api = window.__commentsMock || await (async () => {
  const cfg = await fetch('/data/comments.json').then(r => r.json());
  const { initializeApp } = await import(V + 'firebase-app.js');
  const F = await import(V + 'firebase-firestore-lite.js');
  const db = F.getFirestore(initializeApp(cfg));
  return {
    isOpen: async () => { const s = await F.getDoc(F.doc(db, 'settings', 'comments')); return !!s.data()?.open; },
    list: async set => (await F.getDocs(F.query(F.collection(db, 'answers'), F.where('set', '==', set), F.limit(500)))).docs.map(d => ({ id: d.id, ...d.data(), at: d.data().at.toDate() })),
    add: async a => (await F.addDoc(F.collection(db, 'answers'), { ...a, at: F.serverTimestamp() })).id,
    report: id => F.setDoc(F.doc(db, 'reports', id), { at: F.serverTimestamp() }),
  };
})();
const open = await api.isOpen().catch(() => false);
const SKIP = '<input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="skip">';
// Posts one answer or reply. Returns the saved entry, or null if it didn't go through (the reason lands in msg).
const send = async (f, entry, msg, btn) => {
  if (f.elements.website.value || entry.text.length < 2) return null;
  let last = 0; try { last = +localStorage.lastAnswer || 0; } catch (x) { /* private mode */ }
  if (Date.now() - last < 30000) { msg.textContent = 'Give it a few seconds before posting again.'; return null; }
  btn.disabled = true; msg.textContent = 'Posting…';
  try {
    const id = await api.add(entry);
    try { localStorage.lastAnswer = Date.now(); } catch (x) { /* private mode */ }
    return { ...entry, id, at: new Date() };
  } catch (x) {
    msg.textContent = x.code === 'permission-denied' ? 'That couldn’t be posted. Take out any links, contact details or strong language and try again.' : 'That didn’t go through. Check your connection and try again.';
    return null;
  } finally { btn.disabled = false; }
};
// Replies sit one level deep under an answer. a.host marks Tay's own answers, which live in HOST below.
const row = (a, replies = []) => {
  const li = mk('li', a.host ? 'host' : ''), who = a.name || 'Anonymous';
  li.append(mk('p', 'atext', a.text));
  const f = mk('p', 'kind', [who + (a.host ? ', host' : ''), a.q ? 'on question ' + a.q : '', a.at.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })].filter(Boolean).join(' · ') + ' ');
  const ul = mk('ul', 'replies'); replies.forEach(x => ul.append(row(x)));
  if (open && !a.parent && a.replies !== false) {
    const b = mk('button', 'linkish', 'Reply'); b.type = 'button'; b.setAttribute('aria-label', 'Reply to ' + who); b.setAttribute('aria-expanded', 'false');
    let form;
    b.onclick = () => {
      if (!form) { form = replyForm(a, who, ul, b); f.after(form); } else form.hidden = !form.hidden;
      b.setAttribute('aria-expanded', String(!form.hidden)); if (!form.hidden) form.elements.text.focus();
    };
    f.append(b);
  }
  if (!a.host) {
    const r = mk('button', 'linkish', 'Report'); r.type = 'button'; r.setAttribute('aria-label', 'Report answer from ' + who);
    r.onclick = async () => { r.disabled = true; try { await api.report(a.id); } catch (e) { /* already reported */ } r.textContent = 'Reported, thank you'; };
    f.append(r);
  }
  li.append(f); if (!a.parent) li.append(ul); return li;
};
const replyForm = (a, who, ul, opener) => {
  const f = mk('form', 'aform rform'), k = 'r' + a.id;
  f.innerHTML = `<label for="${k}"></label><textarea id="${k}" name="text" rows="3" maxlength="600" required></textarea>
<label for="n${k}">First name</label><input id="n${k}" name="name" maxlength="40" autocomplete="off" required>${SKIP}
<p class="kind">Replies are public. Be kind, and leave out last names and contact details. By posting, you agree to our <a href="/terms/">Terms</a> and <a href="/privacy/">Privacy Policy</a>.</p>
<button class="btn solid">Post reply</button><p class="kind msg" role="status"></p>`;
  f.querySelector('label').textContent = 'Reply to ' + who;
  const msg = f.querySelector('.msg'), btn = f.querySelector('button'); btn.setAttribute('aria-label', 'Post reply to ' + who);
  f.onsubmit = async e => {
    e.preventDefault();
    if (!f.elements.name.value.trim()) { msg.textContent = 'Add your first name to reply.'; f.elements.name.focus(); return; }
    const x = await send(f, { set: a.set, q: 0, name: f.elements.name.value.trim(), text: f.elements.text.value.trim(), parent: a.id }, msg, btn);
    if (!x) return;
    const li = row(x); li.tabIndex = -1; ul.append(li); f.reset(); msg.textContent = ''; f.hidden = true; opener.setAttribute('aria-expanded', 'false'); li.focus();
  };
  return f;
};
// Sentence starters, one per question. Tapping one begins the visitor's own answer.
const STARTERS = {
  '2027-01-03': ['2026 taught me…', 'I’d make room for…', 'This week, I’m going to…'],
  '2026-12-06': ['By March, I want to…', 'I’d know it’s working if…', 'One small thing I can do today is…'],
  '2026-11-22': ['I didn’t used to appreciate…', 'What changed my mind was…', 'I want to say thank you to…'],
  '2026-11-01': ['Lately I’ve noticed that I…', 'I think it comes from…', 'This month I’m going to try…'],
  '2026-10-18': ['I could use more structure around…', 'Most of my energy goes to…', 'My week would feel better if…'],
  '2026-10-04': ['I’m ready to do this differently:', 'I’ve always handled it by…', 'Next time, I’ll choose…'],
  '2026-08-23': ['I’m giving too much energy to…', 'I keep asking other people about…', 'Choosing myself looks like…'],
  '2026-08-09': ['Right now, the hard thing is…', 'If I just kept going…', 'I’m not sure it’ll work, but this week I’ll…'],
};
// One example per set, always labeled as ours. Never stored with visitors' answers; steps aside once a set has 3 real ones.
const EXAMPLES = {
  '2026-12-06': 'By March, I want to have people over for dinner once a month. I’d know it’s working if I stop apologizing for the mess. Today I’m texting two friends a date.',
  '2026-11-22': 'I didn’t used to appreciate slow mornings. Then I had a year without any. Now I make the coffee before I look at my phone, and that’s the whole ritual.',
  '2026-11-01': 'Lately I’ve noticed that I say “I’m good” before I’ve checked. I think it comes from not wanting to be a lot. This month I’m going to try answering honestly with one person.',
  '2026-10-18': 'Most of my energy goes to other people’s deadlines. My week would feel better if one evening had nothing on it, so I’m guarding Tuesdays.',
  '2026-10-04': 'I’ve always handled conflict by going quiet. Next time, I’ll say “I need a day, but I do want to talk about this.”',
  '2026-08-23': 'I keep asking other people about a decision I already made. Choosing myself looks like not opening the group chat for this one.',
  '2026-08-09': 'I’m not sure it’ll work, but this week I’ll send the application before it feels ready.',
};
// Tay's own answers, one per question, shown as a single post. They show with their set and replace its example.
const HOST = {
  '2027-01-03': [
    '2026 taught me that the happiness I can create for myself is so much more valuable than the happiness I find externally. I am learning not to let the “good” or the “bad” in life affect the positivity, happiness and contentment I radiate on my own.',
    'I’d make room for me. I’d put more time and consideration into what I need/want mentally and physically and decide if something is deserving of my time and energy.',
    'Dedicate 1 hour a day to me-time. An hour where I don’t talk to anyone, do not look at my phone, and am able to completely align within myself to do exactly what I want.',
  ],
};
const hostRows = set => HOST[set] ? [{ id: `host-${set}-1`, host: true, set, name: 'Tay', ...combine(HOST[set]), at: new Date(set + 'T12:00:00') }] : [];
// Several answers become one numbered post. A single answer is saved plainly with its question number.
const MAX = 1500; // per post; replies stop at 600. The database rules enforce both.
function combine(list) {
  const a = list.map((t, i) => [i + 1, t.trim()]).filter(x => x[1]);
  return a.length === 1 ? { q: a[0][0], text: a[0][1] } : { q: 0, text: a.map(x => x.join('. ')).join('\n\n') };
}
const example = t => { const li = mk('li', 'example'); li.append(mk('p', 'tag', 'Example from Intentional Spaces'), mk('p', 'atext', t)); return li; };
const DEFAULT = ['Lately I’ve been thinking about…', 'Honestly…', 'This week I’m going to…'];
const mount = async box => {
  if (box.dataset.ready) return; box.dataset.ready = 1;
  const set = box.dataset.set, w = mk('div', 'answers'), ul = mk('ul'), n = mk('h3', '', 'answers');
  w.append(n, ul); box.append(w);
  const host = hostRows(set);
  try {
    const all = await api.list(set), kids = id => all.filter(a => a.parent === id).sort((a, b) => a.at - b.at);
    const tops = all.filter(a => !a.parent).sort((a, b) => b.at - a.at);
    [...host, ...tops].forEach(a => ul.append(row(a, kids(a.id))));
    if (!host.length) { if (!tops.length) ul.append(mk('li', 'none', 'This one’s wide open. Start us off?')); if (tops.length < 3 && EXAMPLES[set]) ul.append(example(EXAMPLES[set])); }
  }
  catch (e) { ul.append(mk('li', 'none', 'Answers aren’t loading right now. Try again in a bit.')); return; }
  if (!open) { w.append(mk('p', 'kind', 'New answers are paused right now.')); return; }
  const f = mk('form', 'aform'), boxes = [];
  f.append(mk('h4', '', 'Your turn'), mk('p', 'kind', 'Answer one, two or all three. They’ll go up together as one post.'));
  [...box.querySelectorAll('.qs > li')].forEach((li, i) => {
    const id = `t${set}-${i + 1}`, l = mk('label', '', `${i + 1}. ${li.firstChild.textContent.trim()}`), t = mk('textarea');
    l.htmlFor = t.id = id; t.rows = 3; t.maxLength = MAX; t.dataset.start = '';
    f.append(l);
    const x = (STARTERS[set] || DEFAULT)[i];
    if (x) {
      const b = mk('button', '', x), st = mk('div', 'starters'); b.type = 'button'; b.setAttribute('aria-label', 'Start with: ' + x);
      b.onclick = () => {
        const start = x.replace(/…$/, '') + ' ';
        if (!t.value.trim()) t.value = t.dataset.start = start; // never overwrite what they wrote
        t.focus(); t.setSelectionRange(t.value.length, t.value.length); count();
      };
      st.append(b); f.append(st);
    }
    t.oninput = () => count(); f.append(t); boxes.push(t);
  });
  const end = mk('div', 'aform');
  end.innerHTML = `<p class="kind count"></p><label for="n${set}">First name (optional)</label><input id="n${set}" name="name" maxlength="40" autocomplete="off">
<label class="check"><input type="checkbox" name="replies" checked> Let people reply to this</label>
${SKIP}
<p class="kind">This is public. Leave out last names, contact details and anything you’d rather keep in your journal. If you’re going through something heavy, you can call or text 988 any time. By posting, you agree to our <a href="/terms/">Terms</a> and <a href="/privacy/">Privacy Policy</a>. You must be 13 or older.</p>
<button class="btn solid">Post</button><p class="kind msg" role="status"></p>`;
  f.append(end); w.append(f);
  // A tapped starter with nothing after it counts as blank.
  const entry = () => combine(boxes.map(t => t.dataset.start && t.value.trim() === t.dataset.start.trim() ? '' : t.value));
  const left = f.querySelector('.count');
  const count = () => { const n = entry().text.length; left.textContent = `${n.toLocaleString('en-US')} of ${MAX.toLocaleString('en-US')} characters${n > MAX ? '. Trim it a little to post.' : ''}`; };
  count();
  const msg = f.querySelector('.msg'), btn = f.querySelector('.btn'); btn.setAttribute('aria-label', 'Post your answer');
  f.onsubmit = async e => {
    e.preventDefault();
    const a = entry();
    if (a.text.length < 2) { msg.textContent = 'Answer at least one question, then post.'; boxes[0].focus(); return; }
    if (a.text.length > MAX) { msg.textContent = `That’s ${a.text.length - MAX} characters too long. Trim it a little and try again.`; return; }
    const x = await send(f, { set, ...a, name: f.elements.name.value.trim(), replies: f.elements.replies.checked }, msg, btn);
    if (!x) return;
    ul.querySelector('.none')?.remove();
    const hosts = ul.querySelectorAll(':scope > .host'); if (hosts.length) hosts[hosts.length - 1].after(row(x)); else ul.prepend(row(x));
    f.reset(); boxes.forEach(t => { t.dataset.start = ''; }); count(); msg.textContent = 'Posted. Thank you for sharing.';
  };
};
document.querySelectorAll('[data-set]').forEach(b => { if (b.tagName !== 'DETAILS' || b.open) mount(b); else b.addEventListener('toggle', () => b.open && mount(b)); });
