// Shows the next Soft Sunday set at its start time. The new set waits in <template data-show-at="...">.
// Before then, the page says when it's coming and refreshes itself at that moment.
const t = document.querySelector('template[data-show-at]');
if (t) {
  const at = new Date(t.dataset.showAt), wait = at - Date.now(), old = document.querySelector('article.latest');
  if (wait <= 0) {
    const past = document.querySelector('.past');
    if (past) { // prompts page: the current set moves to the top of past prompts
      const d = document.createElement('details'), s = document.createElement('summary'), a = document.createElement('span'), b = document.createElement('span');
      d.className = 'set'; d.id = old.id; d.dataset.set = old.dataset.set;
      a.textContent = old.querySelector('h2').textContent; b.className = 'kind'; b.textContent = old.querySelector('.kind').textContent.replace('Latest · ', '');
      s.append(a, b); d.append(s, old.querySelector('.qs')); past.after(d);
    }
    old.replaceWith(t.content.cloneNode(true));
  } else {
    if (t.dataset.soon) { const p = document.createElement('p'); p.className = 'when'; p.style.marginBottom = '1rem'; p.textContent = t.dataset.soon; old.before(p); }
    if (wait < 864e5) setTimeout(() => location.reload(), wait + 1000);
  }
}
