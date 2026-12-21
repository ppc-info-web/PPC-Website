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
  // Home hero: plane follows the cursor behind the headline, with gentle depth
  var hf = document.querySelector('.hero-flight');
  if (hf && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var plane = hf.querySelector('.hf-plane'), shadow = hf.querySelector('.hf-shadow'), title = hf.querySelector('.hf-title');
    var cv = hf.querySelector('.hf-trail'), ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2), W, H;
    var size = function () { W = hf.clientWidth; H = hf.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); window.addEventListener('resize', size);
    var tx = W * 0.72, ty = H * 0.28, x = W * 0.2, y = H * 0.75, ang = -20, idle = true, idleT, t0 = performance.now(), trail = [], visible = true;
    var aim = function (cx, cy) { var r = hf.getBoundingClientRect(); tx = cx - r.left; ty = cy - r.top; idle = false; clearTimeout(idleT); idleT = setTimeout(function () { idle = true; }, 2500); };
    hf.addEventListener('pointermove', function (e) { aim(e.clientX, e.clientY); });
    hf.addEventListener('touchmove', function (e) { aim(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    new IntersectionObserver(function (en) { var was = visible; visible = en[0].isIntersecting; if (visible && !was) requestAnimationFrame(tick); }).observe(hf);
    var tick = function (now) {
      if (!visible) return;
      if (idle) { var s = (now - t0) / 1000; tx = W * (0.5 + 0.36 * Math.cos(s * 0.35)); ty = H * (0.5 + 0.32 * Math.sin(s * 0.7)); }
      var dx = tx - x, dy = ty - y; x += dx * 0.045; y += dy * 0.045;
      if (Math.hypot(dx, dy) > 2) { var a = Math.atan2(dy, dx) * 180 / Math.PI, d = ((a - ang + 540) % 360) - 180; ang += d * 0.08; }
      trail.push({ x: x, y: y - 10, life: 1 }); if (trail.length > 90) trail.shift();
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < trail.length; i++) { var p = trail[i]; p.life -= 0.011; if (i % 3) continue; ctx.fillStyle = 'rgba(81,166,167,' + (Math.max(p.life, 0) * 0.55) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, 7); ctx.fill(); }
      var z = 0.5 + 0.5 * Math.sin(now / 1000 * 0.55), sc = 0.6 + 0.4 * z, lift = 14 + 46 * z;
      plane.style.transform = 'translate(' + (x - 40) + 'px,' + (y - 25 - lift) + 'px) rotate(' + (ang + 20) + 'deg) scale(' + sc + ')';
      plane.style.filter = 'blur(' + ((1 - z) * 0.8) + 'px)'; plane.style.opacity = 0.9 + 0.1 * z;
      shadow.style.transform = 'translate(' + (x - 40) + 'px,' + (y - 10) + 'px) scale(' + (0.5 + 0.5 * sc) + ',' + (0.6 + 0.4 * sc) + ')';
      shadow.style.opacity = 0.9 - 0.55 * z;
      title.style.transform = 'translate(' + ((W / 2 - x) * 0.012) + 'px,' + ((H / 2 - y) * 0.012) + 'px)';
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
})();
