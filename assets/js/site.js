/* Paper Plane Creative - site behaviour (2027 redesign) */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Footer year
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // Mobile nav
  var nav = document.querySelector('.nav');
  var toggle = document.querySelector('.nav-toggle');
  if (nav && toggle) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Home story rail: progress dot
  var rail = document.querySelector('.rail');
  var dot = document.querySelector('.rail-progress span');
  if (rail && dot) {
    var moveDot = function () {
      var max = rail.scrollWidth - rail.clientWidth;
      var p = max > 0 ? rail.scrollLeft / max : 0;
      dot.style.left = 'calc(' + (p * 100) + '% - ' + (p * 11) + 'px)';
    };
    rail.addEventListener('scroll', moveDot, { passive: true });
    window.addEventListener('resize', moveDot);
    moveDot();
  }

  // Stories filters
  var filters = document.querySelectorAll('.filter');
  if (filters.length) {
    var cards = document.querySelectorAll('.story-card');
    var empty = document.querySelector('.empty');
    filters.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var f = btn.getAttribute('data-filter');
        filters.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
        var shown = 0;
        cards.forEach(function (c) {
          var ok = f === 'all' || c.getAttribute('data-cat') === f;
          c.hidden = !ok;
          if (ok) shown++;
        });
        if (empty) empty.hidden = shown > 0;
      });
    });
  }

  // Films: load YouTube only when asked
  document.querySelectorAll('.film[data-yt]').forEach(function (box) {
    var btn = box.querySelector('.play');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var id = box.getAttribute('data-yt');
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0';
      f.title = box.getAttribute('data-title') || 'Film';
      f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      f.allowFullscreen = true;
      box.innerHTML = '';
      box.appendChild(f);
    });
  });

  // Contact form (Web3Forms)
  var form = document.querySelector('.form');
  if (form) {
    var msg = form.querySelector('.form-msg');
    var send = form.querySelector('button[type="submit"]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      msg.className = 'form-msg';
      send.disabled = true;
      send.textContent = 'Sending...';
      fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok && d.success, d: d }; }); })
        .then(function (res) {
          if (!res.ok) throw new Error('send failed');
          form.reset();
          msg.textContent = form.getAttribute('data-ok');
          msg.className = 'form-msg ok';
        })
        .catch(function () {
          msg.textContent = form.getAttribute('data-err');
          msg.className = 'form-msg err';
        })
        .then(function () { send.disabled = false; send.textContent = 'Send'; msg.focus(); });
    });
  }

  // ---------- Paper plane: back-to-top button ----------
  var top = document.querySelector('.totop');
  if (top) {
    var showTop = function () { top.classList.toggle('show', window.scrollY > 600); };
    window.addEventListener('scroll', showTop, { passive: true });
    showTop();
    top.addEventListener('click', function () {
      if (reduce) { window.scrollTo(0, 0); return; }
      top.classList.add('launch');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(function () { top.classList.remove('launch'); }, 1100);
    });
  }

  // Fold-and-throw: once per visit, on the first page someone lands on.
  if (reduce) return;
  var header = document.querySelector('.site-header');
  var seen = false;
  try { seen = sessionStorage.getItem('ppcFold') === '1'; sessionStorage.setItem('ppcFold', '1'); } catch (e) { seen = true; }
  var sheet = header && header.querySelector('.fold-sheet');
  if (!seen && sheet && window.innerWidth > 600) {
    var br = sheet.getBoundingClientRect();
    sheet.style.setProperty('--tx', (window.innerWidth - br.left + 80).toFixed(0) + 'px');
    sheet.style.setProperty('--ty', (-br.top - 120).toFixed(0) + 'px');
    header.classList.add('folding');
    setTimeout(function () { header.classList.remove('folding'); }, 2700);
  }
})();
