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
    list: async set => (await F.getDocs(F.query(F.collection(db, 'answers'), F.where('set', '==', set), F.limit(200)))).docs.map(d => ({ id: d.id, ...d.data(), at: d.data().at.toDate() })),
    add: async a => (await F.addDoc(F.collection(db, 'answers'), { ...a, at: F.serverTimestamp() })).id,
    report: id => F.setDoc(F.doc(db, 'reports', id), { at: F.serverTimestamp() }),
  };
})();
const open = await api.isOpen().catch(() => false);
const row = a => {
  const li = mk('li');
  li.append(mk('p', 'atext', a.text));
  const f = mk('p', 'kind', [a.name || 'Anonymous', a.q ? 'on question ' + a.q : '', a.at.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })].filter(Boolean).join(' · ') + ' ');
  const r = mk('button', 'linkish', 'Report'); r.type = 'button';
  r.onclick = async () => { r.disabled = true; try { await api.report(a.id); } catch (e) { /* already reported */ } r.textContent = 'Reported, thank you'; };
  f.append(r); li.append(f); return li;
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
  '2027-01-03': '2026 taught me that rest counts as doing something. I’d make room for long walks with no podcast. This week, I’m going to walk for 20 minutes on Tuesday and Thursday.',
  '2026-12-06': 'By March, I want to have people over for dinner once a month. I’d know it’s working if I stop apologizing for the mess. Today I’m texting two friends a date.',
  '2026-11-22': 'I didn’t used to appreciate slow mornings. Then I had a year without any. Now I make the coffee before I look at my phone, and that’s the whole ritual.',
  '2026-11-01': 'Lately I’ve noticed that I say “I’m good” before I’ve checked. I think it comes from not wanting to be a lot. This month I’m going to try answering honestly with one person.',
  '2026-10-18': 'Most of my energy goes to other people’s deadlines. My week would feel better if one evening had nothing on it, so I’m guarding Tuesdays.',
  '2026-10-04': 'I’ve always handled conflict by going quiet. Next time, I’ll say “I need a day, but I do want to talk about this.”',
  '2026-08-23': 'I keep asking other people about a decision I already made. Choosing myself looks like not opening the group chat for this one.',
  '2026-08-09': 'I’m not sure it’ll work, but this week I’ll send the application before it feels ready.',
};
const example = t => { const li = mk('li', 'example'); li.append(mk('p', 'tag', 'Example from Intentional Spaces'), mk('p', 'atext', t)); return li; };
const DEFAULT = ['Lately I’ve been thinking about…', 'Honestly…', 'This week I’m going to…'];
const mount = async box => {
  if (box.dataset.ready) return; box.dataset.ready = 1;
  const set = box.dataset.set, w = mk('div', 'answers'), ul = mk('ul'), n = mk('h3', '', 'answers');
  w.append(n, ul); box.append(w);
  try { const all = (await api.list(set)).sort((a, b) => b.at - a.at); all.forEach(a => ul.append(row(a))); if (!all.length) ul.append(mk('li', 'none', 'This one’s wide open. Start us off?')); if (all.length < 3 && EXAMPLES[set]) ul.append(example(EXAMPLES[set])); }
  catch (e) { ul.append(mk('li', 'none', 'Answers aren’t loading right now. Try again in a bit.')); return; }
  if (!open) { w.append(mk('p', 'kind', 'New answers are paused right now.')); return; }
  const f = mk('form', 'aform');
  f.innerHTML = `<label for="t${set}">Your answer or comment</label><textarea id="t${set}" name="text" rows="4" maxlength="600" required></textarea>
<div class="arow"><div><label for="q${set}">Which question?</label><select id="q${set}" name="q"><option value="0">All of it</option><option value="1">Question 1</option><option value="2">Question 2</option><option value="3">Question 3</option></select></div>
<div><label for="n${set}">First name (optional)</label><input id="n${set}" name="name" maxlength="40" autocomplete="off"></div></div>
<input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="skip">
<p class="kind">This is public. Leave out last names, contact details and anything you’d rather keep in your journal. If you’re going through something heavy, you can call or text 988 any time.</p>
<button class="btn solid">Post</button><p class="kind msg" role="status"></p>`;
  const st = mk('div', 'starters'); st.append(mk('p', 'kind', 'Not sure where to begin? Tap one and keep going.'));
  let used = '';
  (STARTERS[set] || DEFAULT).forEach((x, i) => {
    const b = mk('button', '', x); b.type = 'button';
    b.onclick = () => {
      const ta = f.elements.text, start = x.replace(/…$/, '') + ' ', cur = ta.value;
      ta.value = !cur.trim() || cur === used ? start : cur.trimEnd() + '\n' + start; // never overwrite what they wrote
      used = cur.trim() && cur !== used ? '' : start;
      f.elements.q.value = STARTERS[set] && ta.value === start ? i + 1 : 0; // more than one starter = all of it
      ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
    };
    st.append(b);
  });
  f.querySelector('textarea').before(st);
  w.append(f);
  const msg = f.querySelector('.msg'), btn = f.querySelector('button');
  f.onsubmit = async e => {
    e.preventDefault();
    const text = f.elements.text.value.trim(), name = f.elements.name.value.trim(), q = +f.elements.q.value;
    if (f.elements.website.value || text.length < 2) return;
    if (f.elements.text.value === used) { msg.textContent = 'Good start. Finish the sentence, then post.'; f.elements.text.focus(); return; }
    let last = 0; try { last = +localStorage.lastAnswer || 0; } catch (x) { /* private mode */ }
    if (Date.now() - last < 30000) { msg.textContent = 'Give it a few seconds before posting again.'; return; }
    btn.disabled = true; msg.textContent = 'Posting…';
    try {
      const id = await api.add({ set, q, name, text });
      ul.querySelector('.none')?.remove(); ul.prepend(row({ id, q, name, text, at: new Date() }));
      f.reset(); msg.textContent = 'Posted. Thank you for sharing.';
      try { localStorage.lastAnswer = Date.now(); } catch (x) { /* private mode */ }
    } catch (x) {
      msg.textContent = x.code === 'permission-denied' ? 'That couldn’t be posted. Take out any links, contact details or strong language and try again.' : 'That didn’t go through. Check your connection and try again.';
    }
    btn.disabled = false;
  };
};
document.querySelectorAll('[data-set]').forEach(b => { if (b.tagName !== 'DETAILS' || b.open) mount(b); else b.addEventListener('toggle', () => b.open && mount(b)); });
