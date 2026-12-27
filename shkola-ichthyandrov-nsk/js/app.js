/* Часть 28 · v4: загрузчик, появление текста по словам, скролл-анимации, 3D, свайпы */
(function () {
  'use strict';
  var d = document, w = window, b = d.body;
  var reduce = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- загрузчик ---------- */
  function hideLoader() {
    b.classList.remove('loading');
    var l = d.getElementById('loader');
    if (l) { l.setAttribute('aria-hidden', 'true'); setTimeout(function () { if (l && l.parentNode) l.parentNode.removeChild(l); }, 700); }
  }
  /* показ сайта: сразу как только документ готов (не ждём картинок) + страховки */
  setTimeout(hideLoader, 500);
  if (d.readyState === 'complete') setTimeout(hideLoader, 500);
  else w.addEventListener('load', function () { setTimeout(hideLoader, 300); });
  setTimeout(hideLoader, 2200);

  /* ---------- прогресс + шапка + наверх ---------- */
  var prg = d.getElementById('prg'), hd = d.getElementById('hd'), topbtn = d.getElementById('topbtn');
  function onScroll() {
    var y = w.scrollY || d.documentElement.scrollTop;
    var h = d.documentElement.scrollHeight - w.innerHeight;
    if (prg) prg.style.width = (h > 0 ? Math.min(100, (y / h) * 100) : 0) + '%';
    if (hd) hd.classList.toggle('is-stuck', y > 40);
    if (topbtn) topbtn.classList.toggle('is-on', y > 700);
  }
  w.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- бургер ---------- */
  var brg = d.getElementById('brg'), drawer = d.getElementById('drawer');
  if (brg && drawer) {
    brg.addEventListener('click', function () {
      var open = drawer.classList.toggle('is-open');
      brg.setAttribute('aria-expanded', open ? 'true' : 'false');
      drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    });
    drawer.addEventListener('click', function (e) {
      if (e.target.closest('a')) { drawer.classList.remove('is-open'); brg.setAttribute('aria-expanded', 'false'); }
    });
  }

  /* ---------- появление текста по словам ---------- */
  function splitEl(el) {
    var walker = d.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    var idx = 0;
    nodes.forEach(function (tn) {
      var t = tn.textContent;
      if (!t || !/\S/.test(t)) return;
      var parts = t.split(/(\s+)/);
      var frag = d.createDocumentFragment();
      parts.forEach(function (p) {
        if (!p) return;
        if (/^\s+$/.test(p)) { frag.appendChild(d.createTextNode(p)); return; }
        var sp = d.createElement('span'); sp.className = 'w';
        var inner = d.createElement('i'); inner.textContent = p;
        inner.style.setProperty('--i', idx++);
        sp.appendChild(inner); frag.appendChild(sp);
      });
      tn.parentNode.replaceChild(frag, tn);
    });
    el.classList.add('split');
  }
  var splitTargets = d.querySelectorAll('.hero__h, .hero__sub, .sec__h');
  splitTargets.forEach(function (el) { if (!reduce) splitEl(el); else el.classList.add('split', 'is-in'); });

  /* ---------- появление блоков ---------- */
  var rvAll = function () { return d.querySelectorAll('[data-rv], .split'); };
  function revealInView() {
    var vh = w.innerHeight || d.documentElement.clientHeight || 800;
    rvAll().forEach(function (x) {
      if (x.classList.contains('is-in')) return;
      var r = x.getBoundingClientRect();
      if (r.top < vh * 0.93 && r.bottom > -40) x.classList.add('is-in');
    });
  }
  if ('IntersectionObserver' in w) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
    rvAll().forEach(function (x) { io.observe(x); });
  } else {
    rvAll().forEach(function (x) { x.classList.add('is-in'); });
  }
  /* страховка: что уже в экране — показываем сразу, остальное — по скроллу */
  var rvTick = false;
  w.addEventListener('scroll', function () {
    if (rvTick) return; rvTick = true;
    requestAnimationFrame(function () { rvTick = false; revealInView(); });
  }, { passive: true });
  w.addEventListener('resize', revealInView);
  setTimeout(revealInView, 60);
  setTimeout(revealInView, 500);
  setTimeout(function () {
    var eps = rvAll(), n = 0;
    eps.forEach(function (x) { if (x.classList.contains('is-in')) n++; });
    if (n === 0) eps.forEach(function (x) { x.classList.add('is-in'); });
  }, 1500);

  /* ---------- счётчики ---------- */
  var nums = d.querySelectorAll('[data-num]');
  function animNum(el) {
    var to = parseInt(el.getAttribute('data-num'), 10) || 0;
    if (reduce) { el.textContent = to.toLocaleString('ru-RU'); return; }
    var t0 = null, dur = 1300;
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))).toLocaleString('ru-RU');
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in w) {
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { animNum(e.target); io2.unobserve(e.target); } });
    }, { threshold: 0.4 });
    nums.forEach(function (x) { io2.observe(x); });
  } else nums.forEach(animNum);

  /* ---------- параллакс + 3D-наклон ---------- */
  var orbs = d.querySelectorAll('.hero__orbs i');
  var tiltEls = Array.prototype.slice.call(d.querySelectorAll('[data-tilt]'));
  var cx = 0, cy = 0, ticking = false;
  function apply() {
    ticking = false;
    if (!reduce) orbs.forEach(function (o, i) { var k = (i + 1) * 10; o.style.transform = 'translate3d(' + (cx * k).toFixed(1) + 'px,' + (cy * k).toFixed(1) + 'px,0)'; });
  }
  w.addEventListener('pointermove', function (e) {
    if (reduce) return;
    cx = (e.clientX / (w.innerWidth || 1) - 0.5) * 2; cy = (e.clientY / (w.innerHeight || 1) - 0.5) * 2;
    if (!ticking) { ticking = true; requestAnimationFrame(apply); }
  }, { passive: true });
  if (!reduce) {
    tiltEls.forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        var k = parseFloat(el.getAttribute('data-tilt')) || 5;
        el.style.transform = 'perspective(700px) rotateX(' + (-py * k).toFixed(2) + 'deg) rotateY(' + (px * k).toFixed(2) + 'deg) translateZ(0)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* ---------- галерея-свайп ---------- */
  var track = d.getElementById('galtrack'), prev = d.getElementById('gprev'), next = d.getElementById('gnext');
  if (track) {
    var stepW = function () { var c = track.querySelector('.gcard'); return c ? c.getBoundingClientRect().width + 14 : 300; };
    var upd = function () {
      if (!prev || !next) return;
      prev.disabled = track.scrollLeft <= 4;
      next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    };
    if (prev) prev.addEventListener('click', function () { track.scrollBy({ left: -stepW(), behavior: 'smooth' }); });
    if (next) next.addEventListener('click', function () { track.scrollBy({ left: stepW(), behavior: 'smooth' }); });
    track.addEventListener('scroll', upd, { passive: true });
    upd();
    var down = false, sx = 0, sl = 0;
    track.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') { down = true; sx = e.clientX; sl = track.scrollLeft; track.classList.add('is-drag'); } });
    w.addEventListener('pointermove', function (e) { if (down) track.scrollLeft = sl - (e.clientX - sx); });
    w.addEventListener('pointerup', function () { if (down) { down = false; track.classList.remove('is-drag'); } });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') track.scrollBy({ left: stepW(), behavior: 'smooth' });
      if (e.key === 'ArrowLeft') track.scrollBy({ left: -stepW(), behavior: 'smooth' });
    });
  }

  /* ---------- лайтбокс ---------- */
  var lb = d.getElementById('lb'), lbImg = d.getElementById('lbImg'), lbCnt = d.getElementById('lbcnt');
  var gcards = Array.prototype.slice.call(d.querySelectorAll('.gcard'));
  var lbIndex = 0;
  function lbOpen(i) {
    if (!lb || !gcards.length) return;
    lbIndex = (i + gcards.length) % gcards.length;
    var img = gcards[lbIndex].querySelector('img');
    lbImg.src = img.getAttribute('srcset') ? img.getAttribute('srcset').split(',')[0].trim().split(' ')[0] : img.src;
    lbImg.alt = img.alt;
    lbCnt.textContent = (lbIndex + 1) + ' / ' + gcards.length;
    lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false');
  }
  function lbClose() { if (lb) { lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true'); } }
  gcards.forEach(function (g, i) { g.addEventListener('click', function () { lbOpen(i); }); });
  var lbp = d.getElementById('lbprev'), lbn = d.getElementById('lbnext'), lbx = lb ? lb.querySelector('.lb__x') : null;
  if (lbp) lbp.addEventListener('click', function () { lbOpen(lbIndex - 1); });
  if (lbn) lbn.addEventListener('click', function () { lbOpen(lbIndex + 1); });
  if (lbx) lbx.addEventListener('click', lbClose);
  if (lb) lb.addEventListener('click', function (e) { if (e.target === lb) lbClose(); });

  /* ---------- модалка услуги ---------- */
  var modal = d.getElementById('modal');
  var svcData = w.__SVC || [];
  function modalOpen(i) {
    var x = svcData[i]; if (!x || !modal) return;
    var mi = d.getElementById('modalImg'), mh = d.getElementById('modalH'), mp = d.getElementById('modalP'), mk = d.getElementById('modalKick'), mc = d.getElementById('modalCta');
    if (mi) { mi.src = x.img || ''; mi.alt = x.t || ''; }
    if (mh) mh.textContent = x.t || '';
    if (mp) mp.textContent = x.d || '';
    if (mk) mk.textContent = x.k || 'Услуга';
    if (mc) mc.innerHTML = x.cta || '';
    modal.classList.add('is-open'); modal.setAttribute('aria-hidden', 'false');
    d.body.style.overflow = 'hidden';
  }
  function modalClose() {
    if (!modal) return;
    modal.classList.remove('is-open'); modal.setAttribute('aria-hidden', 'true');
    d.body.style.overflow = '';
  }
  d.querySelectorAll('.svc').forEach(function (btn) {
    btn.addEventListener('click', function () { modalOpen(parseInt(btn.getAttribute('data-svc'), 10)); });
    btn.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); modalOpen(parseInt(btn.getAttribute('data-svc'), 10)); } });
  });
  if (modal) modal.querySelectorAll('[data-close]').forEach(function (x) { x.addEventListener('click', modalClose); });
  d.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { modalClose(); lbClose(); }
    if (lb && lb.classList.contains('is-open')) {
      if (e.key === 'ArrowRight') lbOpen(lbIndex + 1);
      if (e.key === 'ArrowLeft') lbOpen(lbIndex - 1);
    }
  });

  /* ---------- лепестки/искры на canvas ---------- */
  var cv = d.getElementById('fx');
  if (cv && !reduce) {
    var ctx = cv.getContext('2d'), W = 0, H = 0, parts = [];
    var COLORS = ['#FF5A3C', '#FFC857', '#E2372A', '#FFB347'];
    function size() { W = cv.width = Math.floor(w.innerWidth); H = cv.height = Math.floor(w.innerHeight); }
    size(); w.addEventListener('resize', size);
    var N = w.innerWidth < 700 ? 12 : 24;
    for (var i = 0; i < N; i++) parts.push({ x: Math.random() * W, y: Math.random() * H, r: 2.5 + Math.random() * 6, vy: 0.35 + Math.random() * 0.85, vx: -0.35 + Math.random() * 0.7, a: Math.random() * Math.PI * 2, va: (Math.random() - 0.5) * 0.05, c: COLORS[(Math.random() * COLORS.length) | 0] });
    var raf;
    function tick() {
      ctx.clearRect(0, 0, W, H);
      for (var j = 0; j < parts.length; j++) {
        var p = parts[j];
        p.x += p.vx + Math.sin(p.a) * 0.8; p.y += p.vy; p.a += p.va;
        if (p.y > H + 20) { p.y = -20; p.x = Math.random() * W; }
        if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
        ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.45, 0, 0, Math.PI * 2);
        ctx.fillStyle = p.c; ctx.globalAlpha = 0.38; ctx.fill(); ctx.restore();
      }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    d.addEventListener('visibilitychange', function () { if (d.hidden) cancelAnimationFrame(raf); else raf = requestAnimationFrame(tick); });
  }
})();
