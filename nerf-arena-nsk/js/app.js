/* Часть 28 · Китайский стиль v3: параллакс, 3D-наклон, счётчики, свайп-галерея, модалка, дождь из лепестков */
(function () {
  'use strict';
  var d = document, w = window;
  var reduce = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* прогресс + шапка + наверх */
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

  /* бургер */
  var brg = d.getElementById('brg'), drawer = d.getElementById('drawer');
  if (brg && drawer) {
    brg.addEventListener('click', function () {
      var open = drawer.classList.toggle('is-open');
      brg.setAttribute('aria-expanded', open ? 'true' : 'false');
      drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    });
    drawer.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        drawer.classList.remove('is-open');
        brg.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* появление блоков */
  var rv = d.querySelectorAll('[data-rv]');
  if ('IntersectionObserver' in w) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    rv.forEach(function (x) { io.observe(x); });
  } else {
    rv.forEach(function (x) { x.classList.add('is-in'); });
  }

  /* счётчики */
  var nums = d.querySelectorAll('[data-num]');
  function animNum(el) {
    var to = parseInt(el.getAttribute('data-num'), 10) || 0;
    if (reduce) { el.textContent = to.toLocaleString('ru-RU'); return; }
    var t0 = null, dur = 1200;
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
  } else {
    nums.forEach(animNum);
  }

  /* параллакс фона + 3D-наклон */
  var heroBg = d.querySelector('.hero__bg'), glow = d.querySelector('.hero__glow');
  var tiltEls = Array.prototype.slice.call(d.querySelectorAll('[data-tilt]'));
  var cx = 0, cy = 0, ticking = false;

  function apply() {
    ticking = false;
    if (heroBg && !reduce) heroBg.style.transform = 'translate3d(' + (cx * -14).toFixed(1) + 'px,' + (cy * -10).toFixed(1) + 'px,0) scale(1.04)';
    if (glow && !reduce) glow.style.transform = 'translate3d(' + (cx * 22).toFixed(1) + 'px,' + (cy * 16).toFixed(1) + 'px,0)';
  }
  function onMove(e) {
    if (reduce) return;
    var W = w.innerWidth || 1, H = w.innerHeight || 1;
    cx = (e.clientX / W - 0.5) * 2; cy = (e.clientY / H - 0.5) * 2;
    if (!ticking) { ticking = true; requestAnimationFrame(apply); }
  }
  w.addEventListener('pointermove', onMove, { passive: true });

  if (!reduce) {
    tiltEls.forEach(function (el) {
      el.style.willChange = 'transform';
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        var k = parseFloat(el.getAttribute('data-tilt')) || 5;
        el.style.transform = 'perspective(700px) rotateX(' + (-py * k).toFixed(2) + 'deg) rotateY(' + (px * k).toFixed(2) + 'deg) translateZ(0)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* галерея-свайп */
  var track = d.getElementById('galtrack'), prev = d.getElementById('gprev'), next = d.getElementById('gnext');
  if (track) {
    var stepW = function () {
      var c = track.querySelector('.gcard');
      return c ? c.getBoundingClientRect().width + 14 : 300;
    };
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
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse') { down = true; sx = e.clientX; sl = track.scrollLeft; track.classList.add('is-drag'); }
    });
    w.addEventListener('pointermove', function (e) { if (down) track.scrollLeft = sl - (e.clientX - sx); });
    w.addEventListener('pointerup', function () { if (down) { down = false; track.classList.remove('is-drag'); } });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') track.scrollBy({ left: stepW(), behavior: 'smooth' });
      if (e.key === 'ArrowLeft') track.scrollBy({ left: -stepW(), behavior: 'smooth' });
    });
  }

  /* лайтбокс */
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

  /* модалка услуги */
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
    document.body.style.overflow = 'hidden';
  }
  function modalClose() {
    if (!modal) return;
    modal.classList.remove('is-open'); modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  d.querySelectorAll('.svc').forEach(function (b) {
    b.addEventListener('click', function () { modalOpen(parseInt(b.getAttribute('data-svc'), 10)); });
    b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); modalOpen(parseInt(b.getAttribute('data-svc'), 10)); } });
  });
  if (modal) modal.querySelectorAll('[data-close]').forEach(function (x) { x.addEventListener('click', modalClose); });
  d.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { modalClose(); lbClose(); }
    if (lb && lb.classList.contains('is-open')) {
      if (e.key === 'ArrowRight') lbOpen(lbIndex + 1);
      if (e.key === 'ArrowLeft') lbOpen(lbIndex - 1);
    }
  });

  /* дождь из лепестков/искр на canvas (китайский стиль) */
  var cv = d.getElementById('fx');
  if (cv && !reduce) {
    var ctx = cv.getContext('2d'), W = 0, H = 0, parts = [];
    var COLORS = ['#E3B04B', '#C0392B', '#F2D7A0', '#E77A5C'];
    function size() {
      W = cv.width = Math.floor(w.innerWidth);
      H = cv.height = Math.floor(w.innerHeight);
    }
    size();
    w.addEventListener('resize', size);
    var N = w.innerWidth < 700 ? 14 : 26;
    for (var i = 0; i < N; i++) {
      parts.push({
        x: Math.random() * W, y: Math.random() * H, r: 3 + Math.random() * 6,
        vy: 0.4 + Math.random() * 0.9, vx: -0.4 + Math.random() * 0.8,
        a: Math.random() * Math.PI * 2, va: (Math.random() - 0.5) * 0.05,
        c: COLORS[(Math.random() * COLORS.length) | 0]
      });
    }
    var raf;
    function tick() {
      ctx.clearRect(0, 0, W, H);
      for (var j = 0; j < parts.length; j++) {
        var p = parts[j];
        p.x += p.vx + Math.sin(p.a) * 0.8; p.y += p.vy; p.a += p.va;
        if (p.y > H + 20) { p.y = -20; p.x = Math.random() * W; }
        if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20;
        ctx.save();
        ctx.translate(p.x, p.y); ctx.rotate(p.a);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r, p.r * 0.45, 0, 0, Math.PI * 2);
        ctx.fillStyle = p.c; ctx.globalAlpha = 0.4;
        ctx.fill();
        ctx.restore();
      }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    d.addEventListener('visibilitychange', function () {
      if (d.hidden) cancelAnimationFrame(raf); else raf = requestAnimationFrame(tick);
    });
  }
})();
