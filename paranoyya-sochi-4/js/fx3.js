/* fx3 — хоррор-слой и дополнительный функционал для сайтов «Паранойи» (v6 и v8).
   Самодостаточный слой: скрытая активность, кнопка «наверх», жуткий звук (WebAudio),
   подсветка активного пункта меню, проплывающая тень, глаза, глитч, параллакс героя. */
(function () {
  'use strict';
  var doc = document, body = doc.body, root = doc.documentElement, win = window;
  if (!body || root.classList.contains('fx3-on')) return;
  root.classList.add('fx3-on');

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
  var mobile = (win.innerWidth || 999) < 760;

  /* ---------- 1. Атмосферные слои: сканлайны, туман, красный пульс ---------- */
  if (!reduce) {
    var scan = mk('div', 'fx3-scan'); scan.setAttribute('aria-hidden', 'true'); body.appendChild(scan);
    var fog = mk('div', 'fx3-fog'); fog.setAttribute('aria-hidden', 'true'); body.appendChild(fog);
    var pulse = mk('div', 'fx3-pulse'); pulse.setAttribute('aria-hidden', 'true'); body.appendChild(pulse);
  }

  /* ---------- 2. Случайный глитч страницы ---------- */
  if (!reduce) {
    var glitchTimer = null;
    function glitch() {
      if (doc.hidden) return;
      body.classList.add('fx3-glitch');
      setTimeout(function () { body.classList.remove('fx3-glitch'); }, 240);
    }
    (function scheduleGlitch() {
      glitchTimer = setTimeout(function () { glitch(); scheduleGlitch(); }, rnd(10000, 28000));
    })();
  }

  /* ---------- 3. Глаза в темноте ---------- */
  if (!reduce) {
    var eyes = mk('div', 'fx3-eyes');
    eyes.setAttribute('aria-hidden', 'true');
    eyes.innerHTML = '<i></i><i></i>';
    body.appendChild(eyes);
    var eyePupils = $$('i', eyes);
    function blinkEyes() {
      eyePupils.forEach(function (e) { e.classList.remove('blink'); });
      void eyes.offsetWidth;
      eyePupils.forEach(function (e) { e.classList.add('blink'); });
    }
    function showEyes() {
      if (!doc.hidden) {
        var w = win.innerWidth || 1200, h = win.innerHeight || 800;
        var corner = Math.floor(Math.random() * 4);
        var x = corner === 3 || corner === 1 ? w * 0.7 + Math.random() * (w * 0.2) : 30 + Math.random() * (w * 0.22);
        var y = corner >= 2 ? h * 0.66 + Math.random() * (h * 0.18) : 60 + Math.random() * (h * 0.2);
        eyes.style.left = Math.max(24, Math.min(w - 80, x)).toFixed(0) + 'px';
        eyes.style.top = Math.max(56, Math.min(h - 70, y)).toFixed(0) + 'px';
        eyes.style.transform = 'rotate(' + rnd(-9, 9).toFixed(1) + 'deg)';
        blinkEyes();
        eyes.classList.add('on');
        setTimeout(function () { eyes.classList.remove('on'); }, rnd(2800, 4800));
      }
      setTimeout(showEyes, rnd(9000, 20000));
    }
    setTimeout(showEyes, 3800);
  }

  /* ---------- 4. Проплывающая тень (desktop) ---------- */
  if (!reduce && !mobile) {
    var sh = mk('div', 'fx3-shadow');
    sh.setAttribute('aria-hidden', 'true');
    body.appendChild(sh);
    function passShadow() {
      if (!doc.hidden && sh.animate) {
        var ltr = Math.random() < 0.5;
        var from = ltr ? 'translate3d(-42vw,0,0)' : 'translate3d(112vw,0,0)';
        var to = ltr ? 'translate3d(112vw,0,0)' : 'translate3d(-42vw,0,0)';
        sh.style.top = rnd(0, 34).toFixed(0) + 'vh';
        try {
          sh.animate([
            { transform: from, opacity: 0 },
            { transform: from, opacity: 0, offset: 0.08 },
            { opacity: 0.82, offset: 0.22 },
            { opacity: 0.75, offset: 0.8 },
            { transform: to, opacity: 0 }
          ], { duration: 7200, easing: 'ease-in-out' });
        } catch (e) {}
      }
      setTimeout(passShadow, rnd(18000, 36000));
    }
    setTimeout(passShadow, 7000);
  }

  /* ---------- 5. Кнопка «наверх» с кольцом прогресса ---------- */
  (function () {
    var btn = mk('button', 'fx3-top');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Наверх');
    btn.setAttribute('title', 'Наверх');
    btn.innerHTML = '<svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" class="fx3-top__bg"/><circle cx="22" cy="22" r="19" class="fx3-top__fg"/></svg><span aria-hidden="true">↑</span>';
    body.appendChild(btn);
    var ring = btn.querySelector('.fx3-top__fg');
    var C = 2 * Math.PI * 19;
    ring.style.strokeDasharray = C.toFixed(1);
    ring.style.strokeDashoffset = C.toFixed(1);
    btn.addEventListener('click', function () {
      try { win.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }
      catch (e) { win.scrollTo(0, 0); }
    });
    var traf = false;
    function onScroll() {
      if (traf) return;
      traf = true;
      requestAnimationFrame(function () {
        traf = false;
        var sy = win.scrollY || win.pageYOffset || 0;
        var h = (doc.documentElement.scrollHeight || 0) - (win.innerHeight || 0);
        var p = h > 0 ? Math.min(1, Math.max(0, sy / h)) : 0;
        ring.style.strokeDashoffset = (C * (1 - p)).toFixed(1);
        if (sy > 560) btn.classList.add('on'); else btn.classList.remove('on');
      });
    }
    win.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  })();

  /* ---------- 6. «Жуткий звук»: эмбиент на WebAudio (по клику) ---------- */
  (function () {
    var AC = win.AudioContext || win.webkitAudioContext;
    if (!AC) return;
    var btn = mk('button', 'fx3-snd');
    btn.type = 'button';
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', 'Включить жуткий звук');
    btn.setAttribute('title', 'Жуткий звук: фоновая атмосфера');
    btn.innerHTML = '<span class="fx3-snd__dot" aria-hidden="true"></span><span class="fx3-snd__t">звук</span>';
    body.appendChild(btn);

    var actx = null, master = null, started = false, on = false, nodes = [];
    function build() {
      actx = new AC();
      master = actx.createGain();
      master.gain.value = 0;
      master.connect(actx.destination);

      /* низкий гул */
      var lp = actx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 210; lp.Q.value = 0.8;
      lp.connect(master);
      var g1 = actx.createGain(); g1.gain.value = 0.26; g1.connect(lp);
      [46, 46.9, 92.4].forEach(function (f, i) {
        var o = actx.createOscillator();
        o.type = i === 2 ? 'triangle' : 'sawtooth';
        o.frequency.value = f;
        var og = actx.createGain();
        og.gain.value = i === 2 ? 0.12 : 0.5;
        o.connect(og); og.connect(g1); o.start(); nodes.push(o);
      });
      var lfo = actx.createOscillator(); lfo.frequency.value = 0.09;
      var lg = actx.createGain(); lg.gain.value = 70;
      lfo.connect(lg); lg.connect(lp.frequency); lfo.start(); nodes.push(lfo);

      /* ветер / шёпот: бурый шум */
      var len = Math.floor(actx.sampleRate * 2.5);
      var buf = actx.createBuffer(1, len, actx.sampleRate);
      var ch = buf.getChannelData(0), last = 0;
      for (var i = 0; i < len; i++) {
        var w = Math.random() * 2 - 1;
        last = (last + 0.02 * w) / 1.02;
        ch[i] = last * 3.2;
      }
      var ns = actx.createBufferSource(); ns.buffer = buf; ns.loop = true;
      var bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.7;
      var ng = actx.createGain(); ng.gain.value = 0.1;
      ns.connect(bp); bp.connect(ng); ng.connect(master); ns.start(); nodes.push(ns);
      var nl = actx.createOscillator(); nl.frequency.value = 0.06;
      var nlg = actx.createGain(); nlg.gain.value = 200;
      nl.connect(nlg); nlg.connect(bp.frequency); nl.start(); nodes.push(nl);

      /* тонкий высокий «писк» */
      var hi = actx.createOscillator(); hi.type = 'sine'; hi.frequency.value = 1170;
      var hg = actx.createGain(); hg.gain.value = 0.012;
      var hl = actx.createOscillator(); hl.frequency.value = 0.13;
      var hlg = actx.createGain(); hlg.gain.value = 0.011;
      hl.connect(hlg); hlg.connect(hg.gain); hl.start(); nodes.push(hl);
      hi.connect(hg); hg.connect(master); hi.start(); nodes.push(hi);
      started = true;
    }
    btn.addEventListener('click', function () {
      try {
        if (!started) build();
        if (actx.state === 'suspended' && actx.resume) actx.resume();
        on = !on;
        var t = actx.currentTime;
        master.gain.cancelScheduledValues(t);
        master.gain.setValueAtTime(master.gain.value, t);
        master.gain.linearRampToValueAtTime(on ? 0.5 : 0.0001, t + (on ? 1.4 : 0.5));
        btn.classList.toggle('is-on', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.setAttribute('aria-label', on ? 'Выключить жуткий звук' : 'Включить жуткий звук');
      } catch (e) {}
    });
  })();

  /* ---------- 7. Scroll-spy: подсветка активного пункта меню ---------- */
  (function () {
    var navLinks = $$('.nav a[href^="#"]');
    var secs = $$('section[id]');
    if (!navLinks.length || !secs.length) return;
    var lastId = '';
    function setAct(id) {
      if (id === lastId) return;
      lastId = id;
      navLinks.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + id;
        a.classList.toggle('is-act', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    }
    var traf = false;
    function spy() {
      if (traf) return;
      traf = true;
      requestAnimationFrame(function () {
        traf = false;
        var sy = win.scrollY || win.pageYOffset || 0;
        var line = sy + (win.innerHeight || 800) * 0.42;
        var cur = '';
        for (var i = 0; i < secs.length; i++) {
          var r = secs[i].getBoundingClientRect();
          var top = r.top + sy, bottom = top + r.height;
          if (line >= top && line < bottom) { cur = secs[i].id; break; }
        }
        if (!cur && (sy + (win.innerHeight || 800) >= (doc.documentElement.scrollHeight || 0) - 4)) {
          cur = secs[secs.length - 1].id;
        }
        if (cur) setAct(cur);
      });
    }
    win.addEventListener('scroll', spy, { passive: true });
    spy();
  })();

  /* ---------- 8. Параллакс текста первого экрана при скролле ---------- */
  (function () {
    var hc = doc.querySelector('.hero__copy');
    if (!hc || reduce) return;
    var raf = false;
    win.addEventListener('scroll', function () {
      if (raf) return;
      raf = true;
      requestAnimationFrame(function () {
        raf = false;
        var sy = win.scrollY || win.pageYOffset || 0;
        if (sy > (win.innerHeight || 800)) return;
        if (sy > 2) hc.style.transform = 'translate3d(0,' + (sy * 0.14).toFixed(1) + 'px,0)';
        else hc.style.transform = '';
      });
    }, { passive: true });
  })();

  win.__fx3 = 1;
})();
