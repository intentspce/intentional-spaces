(function(){
  var m=document.querySelector('nav.topnav details.menu'); if(!m) return;
  var s=m.querySelector('summary');
  document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&m.open){ m.open=false; s.focus(); } });
  document.addEventListener('click',function(e){ if(m.open&&!m.contains(e.target)) m.open=false; });
  m.addEventListener('click',function(e){ var a=e.target.closest('a'); if(a&&a.getAttribute('href').indexOf('#')>-1) m.open=false; });
  m.addEventListener('toggle',function(){ s.setAttribute('aria-expanded',m.open?'true':'false'); });
  s.setAttribute('aria-expanded','false');
  var nav=document.querySelector('nav.topnav'),last=window.scrollY,tick=false;
  window.addEventListener('scroll',function(){ if(tick) return; tick=true; requestAnimationFrame(function(){
    var y=window.scrollY; if(y>last+6&&y>90&&!m.open) nav.classList.add('tuck'); else if(y<last-6||y<=90) nav.classList.remove('tuck'); last=y; tick=false; }); },{passive:true});
})();
