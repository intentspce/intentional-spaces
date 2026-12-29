// Gallery: groups each event's photos into one card. The dates only show once a card is opened.
(function () {
  var secs = Array.prototype.slice.call(document.querySelectorAll('section.gsec'));
  if (!secs.length || !window.HTMLDialogElement) return;
  var grid = document.createElement('div'); grid.className = 'gcards';
  secs[0].before(grid);
  secs.forEach(function (s) {
    var h = s.querySelector('h2'), imgs = s.querySelectorAll('img'); if (!h || !imgs.length) return;
    var title = h.textContent, n = imgs.length;
    var dlg = document.createElement('dialog'); dlg.className = 'gdlg'; dlg.setAttribute('aria-labelledby', s.id + '-t');
    var top = document.createElement('div'); top.className = 'gtop';
    var t = document.createElement('h2'); t.id = s.id + '-t'; t.textContent = title;
    var x = document.createElement('button'); x.type = 'button'; x.className = 'gclose'; x.setAttribute('aria-label', 'Close ' + title + ' photos'); x.textContent = 'Close';
    top.append(t, x); dlg.append(top);
    Array.prototype.slice.call(s.children).forEach(function (el) { if (el !== h) dlg.append(el); });
    var card = document.createElement('button'); card.type = 'button'; card.className = 'gcard';
    var im = document.createElement('img'); im.src = imgs[0].getAttribute('src'); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
    var cap = document.createElement('span'); cap.className = 'gcap';
    var nm = document.createElement('span'); nm.className = 'gname'; nm.textContent = title;
    var ct = document.createElement('span'); ct.className = 'gct'; ct.textContent = n + ' photos';
    cap.append(nm, ct); card.append(im, cap);
    card.setAttribute('aria-label', title + ', ' + n + ' photos. Opens the gallery.'); card.setAttribute('aria-haspopup', 'dialog');
    card.onclick = function () { dlg.showModal(); dlg.scrollTop = 0; document.documentElement.classList.add('glock'); };
    x.onclick = function () { dlg.close(); };
    dlg.addEventListener('close', function () { document.documentElement.classList.remove('glock'); card.focus(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    grid.append(card); s.replaceWith(dlg);
    dlg.querySelectorAll('img[loading=lazy]').forEach(function (i) { i.loading = 'lazy'; });
  });
  // Deep link: /gallery/#soft-sunday opens that event.
  var id = location.hash.slice(1);
  if (id) { var d = document.querySelector('dialog[aria-labelledby="' + id + '-t"]'); if (d) d.showModal(); }
})();
