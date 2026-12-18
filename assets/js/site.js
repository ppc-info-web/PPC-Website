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

  // ---------- Paper plane ----------
  var flight = document.querySelector('.flight');
  var header = document.querySelector('.site-header');
  if (!flight || reduce) return;

  var plane = flight.querySelector('.plane');
  var trail = flight.querySelector('.trail-path');
  var trailMask = flight.querySelector('.trail-mask');
  var landing = flight.querySelector('.trail-end');
  var ns = 'http://www.w3.org/2000/svg';
  var probe = document.createElementNS(ns, 'path');
  var probeSvg = document.createElementNS(ns, 'svg');
  probeSvg.setAttribute('width', '0'); probeSvg.setAttribute('height', '0');
  probeSvg.style.position = 'absolute'; probeSvg.style.left = '-9999px';
  probeSvg.appendChild(probe); document.body.appendChild(probeSvg);
  var len = 0, W = 0, H = 0, ticking = false;

  // Same flight line as the design sketch (drawn on a 1360x720 frame), scaled to the window.
  var PTS = [[1240, 60], [900, 30], [300, 110], [170, 300], [520, 600], [900, 430], [960, 560], [1090, 600]];
  function build() {
    W = window.innerWidth; H = window.innerHeight;
    var sx = W / 1360, sy = H / 720;
    var p = PTS.map(function (q) { return (q[0] * sx).toFixed(1) + ' ' + (q[1] * sy).toFixed(1); });
    var d = 'M ' + p[0] + ' C ' + p[1] + ', ' + p[2] + ', ' + p[3] + ' S ' + p[4] + ', ' + p[5] + ' S ' + p[6] + ', ' + p[7];
    probe.setAttribute('d', d);
    trail.setAttribute('d', d);
    trailMask.setAttribute('d', d);
    len = probe.getTotalLength();
    trailMask.style.strokeDasharray = len + ' ' + len;
    var end = probe.getPointAtLength(len);
    landing.setAttribute('cx', end.x); landing.setAttribute('cy', end.y);
    update();
  }
  function progress() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  }
  function update() {
    ticking = false;
    var p = progress();
    var d = p * len;
    var a = probe.getPointAtLength(Math.max(0, d - 3));
    var b = probe.getPointAtLength(Math.min(len, d + 3));
    var c = probe.getPointAtLength(d);
    var ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    var left = Math.cos(ang * Math.PI / 180) < 0;
    var r = left ? ang - 180 : ang;
    while (r > 180) r -= 360;
    while (r <= -180) r += 360;
    // Keep the plane upright: mirror it when it heads left instead of flipping it over.
    plane.style.transform = 'translate(' + c.x + 'px,' + c.y + 'px) rotate(' + r + 'deg)' + (left ? ' scaleX(-1)' : '');
    trailMask.style.strokeDashoffset = (len - d);
    flight.classList.toggle('landed', p > 0.97);
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }

  function startFlight() {
    build();
    flight.classList.add('on');
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', build);
  }

  // Fold-and-throw: once per visit, on the first page someone lands on.
  var seen = false;
  try { seen = sessionStorage.getItem('ppcFold') === '1'; sessionStorage.setItem('ppcFold', '1'); } catch (e) { seen = true; }
  var brand = header && header.querySelector('.brand');
  var sheet = brand && brand.querySelector('.fold-sheet');
  if (!seen && sheet && window.innerWidth > 600) {
    var br = sheet.getBoundingClientRect();
    var sx0 = br.left + br.width / 2, sy0 = br.top + br.height / 2;
    var tx = (1240 / 1360) * window.innerWidth - sx0, ty = (60 / 720) * window.innerHeight - sy0;
    sheet.style.setProperty('--tx', tx.toFixed(0) + 'px');
    sheet.style.setProperty('--ty', ty.toFixed(0) + 'px');
    header.classList.add('folding');
    setTimeout(startFlight, 2150);
    setTimeout(function () { header.classList.remove('folding'); }, 2700);
  } else {
    startFlight();
  }
})();
