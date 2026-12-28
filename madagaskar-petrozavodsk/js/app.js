/* v7 — интерактив: прелоадер, скролл-эффекты, 3D-наклон, квиз, галерея, формы */
(function () {
  'use strict';
  var doc = document;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CFG = window.__CFG || {};
  var SVC = window.__SVC || [];

  function toast(msg) {
    var t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('is-on');
    clearTimeout(t._tm); t._tm = setTimeout(function () { t.classList.remove('is-on'); }, 2200);
  }
  function copy(text, okMsg) {
    function done() { toast(okMsg || 'Скопировано'); confetti(); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(); });
    } else fallback();
    function fallback() {
      var ta = doc.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px';
      doc.body.appendChild(ta); ta.select();
      try { doc.execCommand('copy'); done(); } catch (e) {}
      doc.body.removeChild(ta);
    }
  }
  function confetti() {
    var host = $('#confetti'); if (!host || reduce) return;
    var cs = getComputedStyle(doc.documentElement);
    var cols = [cs.getPropertyValue('--acc').trim(), cs.getPropertyValue('--acc2').trim(), cs.getPropertyValue('--acc3').trim()];
    for (var i = 0; i < 26; i++) {
      var s = doc.createElement('i');
      var sz = 6 + Math.random() * 8;
      s.style.cssText = 'position:absolute;left:50%;top:55%;width:' + sz + 'px;height:' + (sz * .45) + 'px;background:' + cols[i % 3] + ';border-radius:2px';
      host.appendChild(s);
      var ang = (Math.PI * (0.2 + Math.random() * 0.6)) * (Math.random() < .5 ? -1 : 1);
      var vel = 180 + Math.random() * 260;
      var dx = Math.cos(ang) * vel, dy = -Math.abs(Math.sin(ang)) * vel - 60;
      var an = s.animate([
        { transform: 'translate(-50%,-50%) rotate(0deg)', opacity: 1 },
        { transform: 'translate(' + (dx - 50) + 'px,' + (dy + 320) + 'px) rotate(' + (Math.random() * 540 - 270) + 'deg)', opacity: 0 }
      ], { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
      an.onfinish = (function (el) { return function () { el.remove(); }; })(s);
    }
  }

  /* прелоадер */
  function hideLoader() {
    doc.body.classList.remove('is-loading');
    var l = $('#loader');
    if (l) setTimeout(function () { l.classList.add('is-done'); }, 380);
  }
  if (doc.readyState === 'complete') hideLoader(); else window.addEventListener('load', hideLoader);
  setTimeout(function () { if (doc.body.classList.contains('is-loading')) hideLoader(); }, 3500);

  /* прогресс + шапка + кнопка наверх + параллакс */
  var prg = $('#prg'), hd = $('#hd'), top = $('#topbtn'), topRing = $('#topRing');
  var pxEls = $$('[data-px]');
  pxEls.forEach(function (el) { el._top = 0; });
  function measure() { pxEls.forEach(function (el) { var r = el.getBoundingClientRect(); el._top = r.top + window.pageYOffset + r.height / 2; }); }
  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var y = window.pageYOffset || 0;
      var max = Math.max(1, doc.documentElement.scrollHeight - window.innerHeight);
      if (prg) prg.style.transform = 'scaleX(' + Math.min(1, y / max) + ')';
      if (hd) hd.classList.toggle('is-stuck', y > 30);
      if (top) top.classList.toggle('is-on', y > 600);
      if (topRing) {
        var c = 2 * Math.PI * 20;
        topRing.style.strokeDasharray = c;
        topRing.style.strokeDashoffset = c * (1 - Math.min(1, y / max));
      }
      if (!reduce) pxEls.forEach(function (el) {
        var off = (window.innerHeight / 2 - (el._top - y)) * (parseFloat(el.getAttribute('data-px')) || 0.1);
        el.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0)';
      });
    });
  }
  measure();
  window.addEventListener('load', measure);
  window.addEventListener('resize', measure);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* появление при скролле */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    $$('[data-rv]').forEach(function (el) { io.observe(el); });
  } else {
    $$('[data-rv]').forEach(function (el) { el.classList.add('in'); });
  }

  /* счётчики */
  function animNum(el) {
    var target = parseFloat(el.getAttribute('data-num')) || 0;
    if (reduce) { el.textContent = fmtNum(target); return; }
    var t0 = null, dur = 1300;
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmtNum(Math.round(target * e));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function fmtNum(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  var nums = $$('[data-num]');
  if ('IntersectionObserver' in window) {
    var ioN = new IntersectionObserver(function (ents) {
      ents.forEach(function (e) { if (e.isIntersecting) { animNum(e.target); ioN.unobserve(e.target); } });
    }, { threshold: 0.4 });
    nums.forEach(function (el) { ioN.observe(el); });
  } else nums.forEach(animNum);

  /* 3D-наклон героя */
  var hero = $('.hero'), stack = $('#stack');
  if (hero && stack && !reduce) {
    hero.addEventListener('mousemove', function (ev) {
      var r = hero.getBoundingClientRect();
      var nx = (ev.clientX - r.left) / r.width - .5;
      var ny = (ev.clientY - r.top) / r.height - .5;
      stack.style.setProperty('--ry', (nx * 14).toFixed(2) + 'deg');
      stack.style.setProperty('--rx', (-ny * 12).toFixed(2) + 'deg');
      var bg = hero.querySelector('.hero__bg');
      if (bg) { bg.style.setProperty('--bx', (nx * 26).toFixed(1) + 'px'); bg.style.setProperty('--by', (ny * 18).toFixed(1) + 'px'); }
    });
    hero.addEventListener('mouseleave', function () {
      stack.style.setProperty('--ry', '0deg'); stack.style.setProperty('--rx', '0deg');
    });
  }

  /* наклон карточек */
  if (!reduce) {
    $$('[data-tilt]').forEach(function (el) {
      el.addEventListener('mousemove', function (ev) {
        var r = el.getBoundingClientRect();
        var nx = (ev.clientX - r.left) / r.width - .5;
        var ny = (ev.clientY - r.top) / r.height - .5;
        el.style.transform = 'perspective(900px) rotateX(' + (-ny * 6).toFixed(2) + 'deg) rotateY(' + (nx * 7).toFixed(2) + 'deg) translateY(-4px)';
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
  }

  /* меню */
  var brg = $('#brg'), drawer = $('#drawer');
  if (brg && drawer) {
    brg.addEventListener('click', function () {
      var open = drawer.classList.toggle('is-open');
      brg.classList.toggle('is-open', open);
      brg.setAttribute('aria-expanded', open ? 'true' : 'false');
      doc.body.style.overflow = open ? 'hidden' : '';
    });
    $$('a', drawer).forEach(function (a) {
      a.addEventListener('click', function () {
        drawer.classList.remove('is-open'); brg.classList.remove('is-open');
        brg.setAttribute('aria-expanded', 'false'); doc.body.style.overflow = '';
      });
    });
  }

  /* модалка услуги */
  var modal = $('#modal');
  function openModal(i) {
    var s = SVC[i]; if (!s || !modal) return;
    var img = $('#modalImg'), kick = $('#modalKick'), h = $('#modalH'), p = $('#modalP'), cta = $('#modalCta');
    if (img) { img.src = s.img || ''; img.alt = s.t || ''; }
    if (kick) kick.textContent = s.k || 'Услуга';
    if (h) h.textContent = s.t || '';
    if (p) p.textContent = s.d || '';
    if (cta) cta.innerHTML = s.cta || '';
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
  }
  function closeModal() { if (modal) { modal.classList.remove('is-open'); modal.setAttribute('aria-hidden', 'true'); } }
  $$('.svc').forEach(function (b) {
    b.addEventListener('click', function () { openModal(parseInt(b.getAttribute('data-svc'), 10) || 0); });
  });
  if (modal) {
    modal.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) closeModal(); });
  }

  /* галерея */
  var track = $('#galtrack');
  if (track) {
    var cardW = function () { var c = track.querySelector('.gcard'); return c ? c.getBoundingClientRect().width + 18 : 340; };
    var gp = $('#gprev'), gn = $('#gnext');
    if (gp) gp.addEventListener('click', function () { track.scrollBy({ left: -cardW(), behavior: 'smooth' }); });
    if (gn) gn.addEventListener('click', function () { track.scrollBy({ left: cardW(), behavior: 'smooth' }); });
    var down = false, sx = 0, sl = 0, moved = 0;
    track.addEventListener('pointerdown', function (e) { down = true; sx = e.clientX; sl = track.scrollLeft; moved = 0; track.style.cursor = 'grabbing'; });
    window.addEventListener('pointermove', function (e) { if (!down) return; var d = e.clientX - sx; moved = Math.max(moved, Math.abs(d)); track.scrollLeft = sl - d; });
    window.addEventListener('pointerup', function () { if (down) { down = false; track.style.cursor = ''; } });
    track.addEventListener('click', function (e) {
      var c = e.target.closest('.gcard'); if (!c || moved > 8) return;
      var cards = $$('.gcard', track);
      openLb(cards.indexOf(c));
    }, true);
  }
  /* лайтбокс */
  var lb = $('#lb'), lbImg = $('#lbImg'), lbCnt = $('#lbcnt');
  var lbList = [], lbi = 0;
  function openLb(i) {
    if (!lb) return;
    lbList = $$('.gcard img').map(function (im) { return im.getAttribute('data-full') || im.currentSrc || im.src; });
    lbi = i; showLb();
    lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false');
  }
  function showLb() {
    if (lbImg) lbImg.src = lbList[lbi] || '';
    if (lbCnt) lbCnt.textContent = (lbi + 1) + ' / ' + lbList.length;
  }
  function closeLb() { if (lb) { lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true'); } }
  if (lb) {
    var bl = $('#lbprev'), bn = $('#lbnext');
    if (bl) bl.addEventListener('click', function () { if (!lbList.length) return; lbi = (lbi - 1 + lbList.length) % lbList.length; showLb(); });
    if (bn) bn.addEventListener('click', function () { if (!lbList.length) return; lbi = (lbi + 1) % lbList.length; showLb(); });
    lb.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) closeLb(); });
  }
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeModal(); closeLb(); if (drawer && drawer.classList.contains('is-open') && brg) brg.click(); }
    if (lb && lb.classList.contains('is-open')) {
      if (e.key === 'ArrowLeft' && $('#lbprev')) $('#lbprev').click();
      if (e.key === 'ArrowRight' && $('#lbnext')) $('#lbnext').click();
    }
  });

  /* квиз */
  var quiz = $('#quizBox');
  if (quiz) {
    var steps = $$('.quiz__step', quiz);
    var dots = $$('#quizDots i');
    var answers = [];
    var cur = 0;
    function showStep(n) {
      cur = n;
      steps.forEach(function (s, i) { s.classList.toggle('is-on', i === n); });
      dots.forEach(function (d, i) { d.classList.toggle('is-on', i === n); });
      var back = $('#quizBack');
      if (back) back.hidden = n === 0;
      if (steps[n] && steps[n].classList.contains('quiz__res')) buildResult();
    }
    function buildResult() {
      var txt = 'Здравствуйте! Пишу с сайта «' + (CFG.name || '') + '». Хочу подобрать формат: ' + answers.filter(Boolean).join('; ') + '. Подскажите, пожалуйста, свободное время и стоимость.';
      var ta = $('#quizText'); if (ta) ta.value = txt;
      var h = $('#quizResH'); if (h) h.textContent = answers[0] ? ('Ваш выбор: ' + answers[0]) : 'Готово';
      var p = $('#quizResP'); if (p) p.textContent = 'Сообщение уже составлено — скопируйте его или отправьте нам в мессенджер.';
      var wa = $('#quizWa'), mx = $('#quizMax'), tl = $('#quizTel');
      if (wa) wa.href = CFG.wa || CFG.tel || '#';
      if (mx) mx.href = CFG.max || CFG.wa || CFG.tel || '#';
      if (tl) tl.href = CFG.tel || '#';
    }
    $$('.quiz__opt', quiz).forEach(function (b) {
      b.addEventListener('click', function () {
        var qi = parseInt(b.getAttribute('data-qi'), 10) || 0;
        answers[qi] = b.getAttribute('data-val') || b.textContent.trim();
        var grp = b.parentNode ? $$('.quiz__opt', b.parentNode) : [];
        grp.forEach(function (x) { x.classList.remove('is-on'); });
        b.classList.add('is-on');
        showStep(Math.min(qi + 1, steps.length - 1));
      });
    });
    var qb = $('#quizBack');
    if (qb) qb.addEventListener('click', function () { if (cur > 0) showStep(cur - 1); });
    var qa = $('#quizAgain');
    if (qa) qa.addEventListener('click', function () { answers = []; $$('.quiz__opt', quiz).forEach(function (x) { x.classList.remove('is-on'); }); showStep(0); });
    var qc = $('#quizCopy');
    if (qc) qc.addEventListener('click', function () { var ta = $('#quizText'); if (ta) copy(ta.value, 'Сообщение скопировано'); });
    showStep(0);
  }

  /* заявка */
  var reqBuild = $('#reqBuild');
  if (reqBuild) {
    reqBuild.addEventListener('click', function () {
      var nm = ($('#reqName') || {}).value || '', dt = ($('#reqDate') || {}).value || '', gs = ($('#reqGuests') || {}).value || '', nt = ($('#reqNote') || {}).value || '';
      var lines = ['Здравствуйте! Пишу с сайта «' + (CFG.name || '') + '».'];
      if (nm) lines.push('Меня зовут ' + nm + '.');
      if (dt) lines.push('Дата: ' + dt + '.');
      if (gs) lines.push('Гостей: ' + gs + '.');
      if (nt) lines.push('Пожелания: ' + nt + '.');
      lines.push('Подскажите, пожалуйста, свободное время и стоимость.');
      var out = $('#reqOut'), ta = $('#reqText');
      if (ta) ta.value = lines.join('\n');
      if (out) out.hidden = false;
      var wa = $('#reqWa'), mx = $('#reqMax'), tl = $('#reqTel');
      if (wa) wa.href = CFG.wa || CFG.tel || '#';
      if (mx) mx.href = CFG.max || CFG.wa || CFG.tel || '#';
      if (tl) tl.href = CFG.tel || '#';
    });
    var rc = $('#reqCopy');
    if (rc) rc.addEventListener('click', function () { var ta = $('#reqText'); if (ta) copy(ta.value, 'Сообщение скопировано'); });
  }

  /* телефон и поделиться */
  var ct = $('#copyTel');
  if (ct) ct.addEventListener('click', function () { copy(CFG.phone || (ct.getAttribute('data-phone') || ''), 'Телефон скопирован'); });
  var sh = $('#shareBtn');
  if (sh) sh.addEventListener('click', function () {
    var data = { title: doc.title, url: location.href };
    if (navigator.share) { navigator.share(data).catch(function () {}); }
    else copy(location.href, 'Ссылка скопирована');
  });

  /* пылинки на канвасе */
  var fx = $('#fx');
  if (fx && !reduce) {
    var ctx = fx.getContext('2d');
    var ps = [], W = 0, H = 0, dpr = Math.min(2, window.devicePixelRatio || 1);
    var cs2 = getComputedStyle(doc.documentElement);
    var colA = cs2.getPropertyValue('--acc').trim() || '#ff5a2b', colB = cs2.getPropertyValue('--acc2').trim() || '#ffb100';
    function sizeFx() {
      var r = fx.getBoundingClientRect();
      W = r.width; H = r.height;
      fx.width = W * dpr; fx.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(46, W / 26));
      ps = [];
      for (var i = 0; i < n; i++) ps.push({ x: Math.random() * W, y: Math.random() * H, r: .8 + Math.random() * 2.4, vx: (Math.random() - .5) * .18, vy: -.08 - Math.random() * .22, a: .12 + Math.random() * .5, c: Math.random() < .5 ? colA : colB, ph: Math.random() * 6.28 });
    }
    sizeFx();
    window.addEventListener('resize', sizeFx);
    var tt = 0;
    (function loop() {
      tt += .006;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < ps.length; i++) {
        var p = ps[i];
        p.x += p.vx + Math.sin(tt + p.ph) * .06; p.y += p.vy;
        if (p.y < -6) { p.y = H + 4; p.x = Math.random() * W; }
        if (p.x < -6) p.x = W + 4; if (p.x > W + 6) p.x = -4;
        ctx.globalAlpha = p.a * (0.65 + Math.sin(tt * 2 + p.ph) * .35);
        ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(loop);
    })();
  }

  /* год в подвале */
  var yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();
})();
