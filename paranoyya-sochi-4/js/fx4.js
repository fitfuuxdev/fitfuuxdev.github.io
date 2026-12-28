/* fx4 — усиление «страха» и дополнительные анимации для сайтов «Паранойи» (v6 и v8).
   Мигание света, вспышки, RGB-полосы на глитче, тёмная дымка, «расшифровка» подписей,
   точки-навигация по разделам и дополнительные жуткие звуки к кнопке fx3. */
(function () {
  'use strict';
  var doc = document, body = doc.body, root = doc.documentElement, win = window;
  if (!body || root.classList.contains('fx4-on')) return;
  root.classList.add('fx4-on');

  function mq(s) { return win.matchMedia ? win.matchMedia(s).matches : false; }
  var reduce = mq('(prefers-reduced-motion: reduce)');
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  function mk(tag, cls, parent) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ---------- 1. Атмосферные оверлеи: затемнение, вспышка, RGB-полосы, дымка ---------- */
  if (!reduce) {
    var dim = mk('div', 'fx4-dim'); dim.setAttribute('aria-hidden', 'true'); body.appendChild(dim);
    var flash = mk('div', 'fx4-flash'); flash.setAttribute('aria-hidden', 'true'); body.appendChild(flash);
    var burst = mk('div', 'fx4-burst'); burst.setAttribute('aria-hidden', 'true'); body.appendChild(burst);
    var veil = mk('div', 'fx4-veil'); veil.setAttribute('aria-hidden', 'true'); body.appendChild(veil);

    /* мигание света */
    function powerFlicker() {
      if (!doc.hidden) {
        dim.classList.remove('on');
        void dim.offsetWidth;
        dim.classList.add('on');
        setTimeout(function () { dim.classList.remove('on'); }, 1050);
      }
      setTimeout(powerFlicker, rnd(11000, 24000));
    }
    setTimeout(powerFlicker, rnd(6000, 12000));

    /* короткие световые вспышки */
    function flashOnce() {
      if (!doc.hidden) {
        flash.classList.remove('on');
        void flash.offsetWidth;
        flash.classList.add('on');
      }
      setTimeout(flashOnce, rnd(22000, 42000));
    }
    setTimeout(flashOnce, rnd(12000, 20000));
  }

  /* ---------- 2. «Расшифровка» подписей-надзаголовков при появлении ---------- */
  if (!reduce && 'IntersectionObserver' in win) {
    var GLYPHS = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЩЫЬЭЮЯ#%<>/*_+';
    var kickers = $$('.kicker, .hero .eyebrow, .hero .kick').filter(function (el) {
      return el.textContent && el.textContent.trim().length > 2 && !el.children.length;
    });
    function scramble(el) {
      if (el.getAttribute('data-fx4sc')) return;
      el.setAttribute('data-fx4sc', '1');
      var text = el.textContent, chars = Array.from(text);
      var start = 0, dur = 700;
      function frame(ts) {
        if (!start) start = ts;
        var p = Math.min(1, (ts - start) / dur);
        var solid = Math.floor(p * chars.length), out = '';
        for (var i = 0; i < chars.length; i++) {
          var c = chars[i];
          if (c === ' ' || c === '\u00a0') { out += c; continue; }
          if (i < solid) out += c;
          else out += (p < 0.97 ? GLYPHS[Math.floor(Math.random() * GLYPHS.length)] : c);
        }
        el.textContent = out;
        if (p < 1) requestAnimationFrame(frame);
        else el.textContent = text;
      }
      requestAnimationFrame(frame);
    }
    if (kickers.length) {
      var kio = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) { scramble(e.target); kio.unobserve(e.target); }
        });
      }, { threshold: 0.55, rootMargin: '0px 0px -8% 0px' });
      kickers.forEach(function (k) { kio.observe(k); });
    }
  }

  /* ---------- 3. Точки-навигация по разделам ---------- */
  (function () {
    var secs = $$('section[id]');
    if (secs.length < 2) return;
    var box = mk('nav', 'fx4-dots');
    box.setAttribute('aria-label', 'Разделы страницы');
    var links = [];
    secs.forEach(function (s) {
      if (s.id === 'top') return;
      var nv = doc.querySelector('.nav a[href="#' + s.id + '"]');
      var h2 = s.querySelector('.sec__h');
      var label = (nv && nv.textContent.trim()) || (h2 && h2.textContent.trim()) || s.id;
      var a = doc.createElement('a');
      a.href = '#' + s.id;
      a.setAttribute('data-t', label);
      a.setAttribute('aria-label', label);
      a.addEventListener('click', function (ev) {
        ev.preventDefault();
        try { s.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }
        catch (e) { s.scrollIntoView(); }
      });
      box.appendChild(a);
      links.push({ a: a, s: s });
    });
    if (!links.length) return;
    body.appendChild(box);

    var last = -1, traf = false;
    function upd() {
      if (traf) return;
      traf = true;
      requestAnimationFrame(function () {
        traf = false;
        var sy = win.scrollY || win.pageYOffset || 0;
        var line = sy + (win.innerHeight || 800) * 0.42;
        var idx = 0;
        for (var i = 0; i < links.length; i++) {
          var r = links[i].s.getBoundingClientRect();
          var top = r.top + sy, bottom = top + r.height;
          if (line >= top && line < bottom) { idx = i; break; }
        }
        if (sy + (win.innerHeight || 800) >= (doc.documentElement.scrollHeight || 0) - 4) idx = links.length - 1;
        if (idx !== last) {
          last = idx;
          links.forEach(function (o, i) { o.a.classList.toggle('is-on', i === idx); });
        }
      });
    }
    win.addEventListener('scroll', upd, { passive: true });
    win.addEventListener('resize', upd);
    upd();
  })();

  /* ---------- 4. Дополнительные жуткие звуки (работают, когда включён «звук» fx3) ---------- */
  (function () {
    var btn = doc.querySelector('.fx3-snd');
    var AC = win.AudioContext || win.webkitAudioContext;
    if (!btn || !AC) return;
    var actx = null, on = false, timer = null;

    function noiseBuf(ctx) {
      var len = Math.floor(ctx.sampleRate * 1.2);
      var b = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = b.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return b;
    }
    function knock() {
      [0, 0.32].forEach(function (dt) {
        var t = actx.currentTime + dt + 0.03;
        var o = actx.createOscillator(), g = actx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(78, t);
        o.frequency.exponentialRampToValueAtTime(38, t + 0.22);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.12, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
        o.connect(g); g.connect(actx.destination);
        o.start(t); o.stop(t + 0.4);
      });
    }
    function creak() {
      var t = actx.currentTime + 0.02;
      var src = actx.createBufferSource(); src.buffer = noiseBuf(actx);
      var bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.4;
      bp.frequency.setValueAtTime(520, t);
      bp.frequency.exponentialRampToValueAtTime(160, t + 0.9);
      var g = actx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.07, t + 0.25);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
      src.connect(bp); bp.connect(g); g.connect(actx.destination);
      src.start(t); src.stop(t + 1.1);
    }
    function shimmer() {
      var t = actx.currentTime + 0.02;
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(1480, t);
      o.frequency.linearRampToValueAtTime(1120, t + 1.4);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.025, t + 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
      o.connect(g); g.connect(actx.destination);
      o.start(t); o.stop(t + 1.6);
    }
    function eerie() {
      if (!on) return;
      if (!doc.hidden && actx) {
        try {
          var r = Math.random();
          if (r < 0.38) knock();
          else if (r < 0.74) creak();
          else shimmer();
        } catch (e) {}
      }
      timer = setTimeout(eerie, rnd(6500, 15000));
    }
    btn.addEventListener('click', function () {
      /* fx3.js подключён раньше, поэтому класс is-on уже переключён */
      var nowOn = btn.classList.contains('is-on');
      if (nowOn && !on) {
        on = true;
        try {
          if (!actx) actx = new AC();
          if (actx.state === 'suspended' && actx.resume) actx.resume();
        } catch (e) {}
        clearTimeout(timer);
        timer = setTimeout(eerie, rnd(2500, 5000));
      } else if (!nowOn && on) {
        on = false;
        clearTimeout(timer);
      }
    });
  })();

  win.__fx4 = 1;
})();
