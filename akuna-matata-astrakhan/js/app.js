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

/* ================= v6: максимум эффектов и функционала ================= */
(function () {
  'use strict';
  var d = document, w = window, b = d.body;
  var reduce = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = w.matchMedia && w.matchMedia('(hover: hover)').matches;

  /* ---------- тост ---------- */
  var toastEl = d.getElementById('toast'), toastT = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2200);
  }
  function copyText(txt, okMsg) {
    function done() { toast(okMsg || 'Скопировано'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, function () { fallbackCopy(txt, okMsg); });
    } else fallbackCopy(txt, okMsg);
  }
  function fallbackCopy(txt, okMsg) {
    var ta = d.createElement('textarea');
    ta.value = txt; ta.style.position = 'fixed'; ta.style.left = '-9999px';
    d.body.appendChild(ta); ta.select();
    try { d.execCommand('copy'); toast(okMsg || 'Скопировано'); } catch (e) { toast('Не удалось скопировать'); }
    d.body.removeChild(ta);
  }

  /* ---------- курсор-спутник ---------- */
  var curDot = d.getElementById('curDot'), curRing = d.getElementById('curRing');
  if (curDot && curRing && fine && !reduce) {
    var tx = 0, ty = 0, dx = 0, dy = 0, rx = 0, ry = 0, moving = false;
    w.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX; ty = e.clientY;
      if (!moving) {
        moving = true; b.classList.add('has-cursor');
        dx = rx = tx; dy = ry = ty;
        (function loop() {
          dx += (tx - dx) * 0.35; dy += (ty - dy) * 0.35;
          rx += (tx - rx) * 0.14; ry += (ty - ry) * 0.14;
          curDot.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0)';
          curRing.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';
          requestAnimationFrame(loop);
        })();
      }
    }, { passive: true });
    d.addEventListener('pointerover', function (e) {
      var hot = e.target.closest && e.target.closest('a,button,.svc,.gcard,summary,input,select,.quiz__opt');
      curRing.classList.toggle('is-hot', !!hot);
    });
  }

  /* ---------- ripple на кнопках ---------- */
  d.querySelectorAll('.btn, .gbtn').forEach(function (btn) {
    btn.addEventListener('pointerdown', function (e) {
      if (reduce) return;
      var r = btn.getBoundingClientRect();
      var sp = d.createElement('span');
      sp.className = 'ripple';
      var sz = Math.max(r.width, r.height) * 1.1;
      sp.style.width = sp.style.height = sz + 'px';
      sp.style.left = (e.clientX - r.left - sz / 2) + 'px';
      sp.style.top = (e.clientY - r.top - sz / 2) + 'px';
      btn.appendChild(sp);
      setTimeout(function () { if (sp.parentNode) sp.parentNode.removeChild(sp); }, 700);
    });
  });

  /* ---------- магнитные кнопки ---------- */
  if (fine && !reduce) {
    d.querySelectorAll('.btn').forEach(function (btn) {
      btn.addEventListener('pointermove', function (e) {
        var r = btn.getBoundingClientRect();
        var mx = (e.clientX - r.left) / r.width - 0.5;
        var my = (e.clientY - r.top) / r.height - 0.5;
        btn.style.transform = 'translate3d(' + (mx * 10).toFixed(1) + 'px,' + (my * 7 - 2).toFixed(1) + 'px,0)';
      });
      btn.addEventListener('pointerleave', function () { btn.style.transform = ''; });
    });
  }

  /* ---------- глянец на карточках услуг ---------- */
  d.querySelectorAll('.svc').forEach(function (card) {
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--gx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      card.style.setProperty('--gy', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    });
  });

  /* ---------- шапка: прячется при скролле вниз ---------- */
  var hd = d.getElementById('hd'), lastY = w.scrollY || 0;
  w.addEventListener('scroll', function () {
    var y = w.scrollY || d.documentElement.scrollTop || 0;
    if (!hd) return;
    if (y > 480 && y > lastY + 6) hd.classList.add('is-hide');
    else if (y < lastY - 6 || y < 200) hd.classList.remove('is-hide');
    lastY = y;
    /* прогресс-кольцо на кнопке «наверх» */
    var ring = d.getElementById('topRing');
    if (ring) {
      var h = d.documentElement.scrollHeight - w.innerHeight;
      var p = h > 0 ? Math.min(1, y / h) : 0;
      ring.style.strokeDashoffset = String(125.6 * (1 - p));
    }
  }, { passive: true });

  /* ---------- рельс разделов ---------- */
  var rail = d.getElementById('rail');
  if (rail) {
    var links = Array.prototype.slice.call(rail.querySelectorAll('a'));
    var ids = links.map(function (a) { return a.getAttribute('data-rail'); });
    var setActive = function (id) {
      links.forEach(function (a) { a.classList.toggle('is-on', a.getAttribute('data-rail') === id); });
    };
    var spy = function () {
      var mid = (w.scrollY || d.documentElement.scrollTop || 0) + w.innerHeight * 0.34;
      var cur = ids[0];
      ids.forEach(function (id) {
        var el = d.getElementById(id);
        if (el && el.offsetTop <= mid) cur = id;
      });
      if (w.scrollY + w.innerHeight >= d.documentElement.scrollHeight - 4) cur = ids[ids.length - 1];
      setActive(cur);
    };
    w.addEventListener('scroll', spy, { passive: true });
    w.addEventListener('resize', spy);
    spy();
  }

  /* ---------- галерея: точки и автоплей ---------- */
  var track = d.getElementById('galtrack');
  if (track) {
    var cards = Array.prototype.slice.call(track.querySelectorAll('.gcard'));
    if (cards.length > 1) {
      var dots = d.createElement('div');
      dots.className = 'galdots'; dots.id = 'galdots';
      cards.forEach(function (c, i) {
        var dot = d.createElement('i');
        dot.addEventListener('click', function () {
          var r = c.getBoundingClientRect(), tr = track.getBoundingClientRect();
          track.scrollTo({ left: track.scrollLeft + (r.left - tr.left), behavior: 'smooth' });
        });
        dots.appendChild(dot);
      });
      track.parentNode.appendChild(dots);
      var dotEls = Array.prototype.slice.call(dots.children);
      var setDot = function () {
        var sl = track.scrollLeft, sw = track.clientWidth || 1, step = cards[0].getBoundingClientRect().width + 14 || 1;
        var idx = Math.max(0, Math.min(cards.length - 1, Math.round(sl / step)));
        if (sl + sw >= track.scrollWidth - 4) idx = cards.length - 1;
        dotEls.forEach(function (el, i) { el.classList.toggle('is-on', i === idx); });
      };
      track.addEventListener('scroll', setDot, { passive: true });
      setDot();
      /* автоплей */
      var autoT = null, paused = false;
      var stepW = function () { var c = track.querySelector('.gcard'); return c ? c.getBoundingClientRect().width + 14 : 300; };
      var tickAuto = function () {
        if (paused) return;
        if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 6) track.scrollTo({ left: 0, behavior: 'smooth' });
        else track.scrollBy({ left: stepW(), behavior: 'smooth' });
      };
      var startAuto = function () { if (autoT) clearInterval(autoT); if (!reduce) autoT = setInterval(tickAuto, 4600); };
      startAuto();
      ['pointerenter', 'touchstart', 'focusin'].forEach(function (ev) { track.addEventListener(ev, function () { paused = true; }, { passive: true }); });
      track.addEventListener('pointerleave', function () { paused = false; });
      track.addEventListener('focusout', function () { paused = false; });
    }
  }

  /* ---------- подборка (localStorage) ---------- */
  var WKEY = 'wish:' + location.pathname;
  function getWish() {
    try { var a = JSON.parse(localStorage.getItem(WKEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function setWish(a) { try { localStorage.setItem(WKEY, JSON.stringify(a)); } catch (e) {} }
  var wishEl = d.getElementById('wish'), wishList = d.getElementById('wishList'), wishText = d.getElementById('wishText');
  var svcs = w.__SVC || [];
  function brandName() { return (d.title || '').split('—')[0].trim(); }
  function renderWish() {
    var a = getWish();
    d.querySelectorAll('[data-wish-n]').forEach(function (el) { el.textContent = String(a.length); });
    if (!wishList) return;
    wishList.innerHTML = '';
    if (!a.length) {
      var emp = d.createElement('div');
      emp.className = 'wish__empty';
      emp.textContent = 'Пока пусто. Откройте услугу и нажмите «Добавить в подборку».';
      wishList.appendChild(emp);
      if (wishText) wishText.value = '';
      return;
    }
    a.forEach(function (i, k) {
      var it = svcs[i]; if (!it) return;
      var row = d.createElement('div');
      row.className = 'wish__it';
      var nm = d.createElement('b'); nm.textContent = it.t || ('Услуга ' + (i + 1));
      var rm = d.createElement('button');
      rm.type = 'button'; rm.setAttribute('aria-label', 'Убрать'); rm.textContent = '×';
      rm.addEventListener('click', function () {
        var cur = getWish().filter(function (x) { return x !== i; });
        setWish(cur); renderWish(); toast('Убрано из подборки');
      });
      row.appendChild(nm); row.appendChild(rm);
      wishList.appendChild(row);
    });
    if (wishText) {
      var lines = ['Здравствуйте! Интересует ' + brandName() + '.', 'Выбрал(а):'];
      a.forEach(function (i, k) { var it = svcs[i]; if (it) lines.push((k + 1) + ') ' + it.t); });
      lines.push('Подскажите, пожалуйста, свободное время и стоимость.');
      wishText.value = lines.join('\n');
    }
  }
  function openWish() { if (!wishEl) return; renderWish(); wishEl.classList.add('is-open'); wishEl.setAttribute('aria-hidden', 'false'); }
  function closeWish() { if (!wishEl) return; wishEl.classList.remove('is-open'); wishEl.setAttribute('aria-hidden', 'true'); }
  d.querySelectorAll('[data-wish-open]').forEach(function (btn) { btn.addEventListener('click', openWish); });
  if (wishEl) {
    wishEl.querySelectorAll('[data-wclose]').forEach(function (x) { x.addEventListener('click', closeWish); });
    wishEl.addEventListener('click', function (e) { if (e.target === wishEl) closeWish(); });
  }
  var wishCopy = d.getElementById('wishCopy'), wishClear = d.getElementById('wishClear');
  if (wishCopy) wishCopy.addEventListener('click', function () {
    if (!getWish().length) { toast('Подборка пуста'); return; }
    copyText(wishText.value, 'Список скопирован');
  });
  if (wishClear) wishClear.addEventListener('click', function () { setWish([]); renderWish(); toast('Подборка очищена'); });
  renderWish();

  function addToWish(i) {
    if (!svcs[i]) return;
    var a = getWish();
    if (a.indexOf(i) >= 0) { toast('Уже в подборке'); return; }
    a.push(i); setWish(a); renderWish();
    toast('Добавлено в подборку');
    d.querySelectorAll('[data-wish-n]').forEach(function (el) {
      var p = el.closest('.wishbtn, .btn'); if (p) { p.classList.add('is-bump'); setTimeout(function () { p.classList.remove('is-bump'); }, 520); }
    });
    /* конфетти */
    var conf = d.getElementById('confetti');
    if (conf && !reduce) {
      var colors = ['#FF5A3C', '#FFC857', '#FF8A5B', '#E2372A', '#FFD166'];
      for (var k = 0; k < 14; k++) {
        var sp = d.createElement('i');
        var r = (d.querySelector('.wishbtn') || d.getElementById('modalWish') || d.body).getBoundingClientRect();
        sp.style.left = (r.left + r.width / 2) + 'px';
        sp.style.top = (r.top + r.height / 2) + 'px';
        sp.style.background = colors[k % colors.length];
        sp.style.setProperty('--dx', (Math.random() * 260 - 130).toFixed(0) + 'px');
        sp.style.setProperty('--dy', (Math.random() * -190 - 30).toFixed(0) + 'px');
        sp.style.setProperty('--rot', (Math.random() * 540 - 270).toFixed(0) + 'deg');
        conf.appendChild(sp);
        setTimeout(function (el) { return function () { if (el.parentNode) el.parentNode.removeChild(el); }; }(sp), 950);
      }
    }
  }
  var curModalSvc = -1;
  d.querySelectorAll('.svc').forEach(function (b) {
    b.addEventListener('click', function () { curModalSvc = parseInt(b.getAttribute('data-svc'), 10); });
  });
  var modalWish = d.getElementById('modalWish');
  if (modalWish) modalWish.addEventListener('click', function () { if (curModalSvc >= 0) addToWish(curModalSvc); });
  var modalShare = d.getElementById('modalShare');
  if (modalShare) modalShare.addEventListener('click', function () {
    var it = svcs[curModalSvc];
    shareIt(it ? (it.t + ' — ' + brandName() + ': ') : '');
  });

  /* ---------- поделиться ---------- */
  function shareIt(prefix) {
    var url = location.href;
    var txt = (prefix || '') + brandName();
    if (navigator.share) {
      navigator.share({ title: brandName(), text: txt, url: url }).catch(function () {});
    } else {
      copyText(url, 'Ссылка скопирована');
    }
  }
  var shareBtn = d.getElementById('shareBtn');
  if (shareBtn) shareBtn.addEventListener('click', function () { shareIt(''); });

  /* ---------- копировать телефон ---------- */
  function copyPhone() {
    var tel = '';
    d.querySelectorAll('a[href^="tel:"]').forEach(function (a) { if (!tel) tel = a.getAttribute('href').replace('tel:', ''); });
    if (tel) copyText(tel, 'Телефон скопирован');
  }
  var copyTel = d.getElementById('copyTel'); if (copyTel) copyTel.addEventListener('click', copyPhone);
  d.querySelectorAll('[data-copy-phone]').forEach(function (el) {
    el.addEventListener('click', function (e) { if (fine) { e.preventDefault(); copyPhone(); } });
  });

  /* ---------- квиз ---------- */
  var quizBox = d.getElementById('quizBox');
  if (quizBox) {
    var steps = Array.prototype.slice.call(quizBox.querySelectorAll('.quiz__step'));
    var dotsQ = Array.prototype.slice.call(quizBox.querySelectorAll('.quiz__dots i'));
    var backBtn = d.getElementById('quizBack');
    var answers = ['', '', ''];
    var cur = 0;
    var showStep = function (n) {
      cur = n;
      steps.forEach(function (s) { s.classList.toggle('is-on', +s.getAttribute('data-step') === n); });
      dotsQ.forEach(function (x, i) { x.classList.toggle('is-on', i <= Math.min(n, dotsQ.length - 1)); });
      if (backBtn) backBtn.hidden = !(n > 0 && n < 3);
    };
    var pickService = function (reason) {
      var want = null;
      if (/Корпоратив/i.test(reason)) want = /корпоратив/i;
      else if (/Детск/i.test(reason)) want = /детск/i;
      else if (/Компания/i.test(reason)) want = /компан|друз/i;
      else if (/День рождения/i.test(reason)) want = /день рожд|рожд/i;
      var found = -1;
      if (want) svcs.forEach(function (s, i) { if (found < 0 && want.test(s.t || '')) found = i; });
      if (found < 0) found = 0;
      return found;
    };
    var finishQuiz = function () {
      var idx = pickService(answers[0]);
      var it = svcs[idx] || { t: 'Праздник', d: 'Подберём формат под ваш повод.' };
      var h = d.getElementById('quizResH'), p = d.getElementById('quizResP'), ta = d.getElementById('quizText');
      if (h) h.textContent = 'Вам подойдёт: ' + (it.t || '');
      if (p) p.textContent = (it.d || '') + ' Повод: ' + answers[0] + ' · Гости: ' + answers[1] + ' · Когда: ' + answers[2] + '.';
      if (ta) ta.value = 'Здравствуйте! Интересует «' + (it.t || '') + '» в ' + brandName() + '.\nПовод: ' + answers[0] + '. Гостей: ' + answers[1] + '. Когда: ' + answers[2] + '.\nПодскажите, пожалуйста, свободное время и стоимость.';
      var mw = d.getElementById('modalWish');
      showStep(3);
    };
    quizBox.querySelectorAll('.quiz__opt').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var qi = +btn.getAttribute('data-qi');
        answers[qi] = btn.getAttribute('data-val');
        /* отметить выбор */
        btn.parentNode.querySelectorAll('.quiz__opt').forEach(function (o) { o.classList.remove('is-picked'); });
        btn.classList.add('is-picked');
        if (qi < 2) { showStep(qi + 1); }
        else finishQuiz();
      });
    });
    if (backBtn) backBtn.addEventListener('click', function () { if (cur > 0) showStep(cur - 1); });
    var qCopy = d.getElementById('quizCopy');
    if (qCopy) qCopy.addEventListener('click', function () { copyText(d.getElementById('quizText').value, 'Сообщение скопировано'); });
    var qAgain = d.getElementById('quizAgain');
    if (qAgain) qAgain.addEventListener('click', function () {
      answers = ['', '', '']; quizBox.querySelectorAll('.quiz__opt').forEach(function (o) { o.classList.remove('is-picked'); });
      showStep(0);
    });
    showStep(0);
  }

  /* ---------- форма заявки ---------- */
  var reqBuild = d.getElementById('reqBuild');
  if (reqBuild) {
    reqBuild.addEventListener('click', function () {
      var nm = (d.getElementById('reqName') || {}).value || '';
      var dt = (d.getElementById('reqDate') || {}).value || '';
      var gs = (d.getElementById('reqGuests') || {}).value || '';
      var nt = (d.getElementById('reqNote') || {}).value || '';
      var out = d.getElementById('reqOut'), ta = d.getElementById('reqText');
      var lines = ['Здравствуйте!'];
      if (nm.trim()) lines.push('Меня зовут ' + nm.trim() + '.');
      lines.push('Хочу уточнить по ' + brandName() + ':');
      if (dt.trim()) lines.push('— дата: ' + dt.trim());
      if (gs) lines.push('— гостей: ' + gs);
      if (nt.trim()) lines.push('— пожелания: ' + nt.trim());
      lines.push('Подскажите, пожалуйста, свободное время и стоимость.');
      if (ta) ta.value = lines.join('\n');
      if (out) out.hidden = false;
      toast('Сообщение собрано');
    });
    var reqCopy = d.getElementById('reqCopy');
    if (reqCopy) reqCopy.addEventListener('click', function () { copyText((d.getElementById('reqText') || {}).value || '', 'Сообщение скопировано'); });
  }

  /* ---------- клавиатура: закрыть всё по Esc ---------- */
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeWish(); });
})();
