/* fx2 — дополнительные анимации и эффекты для сайтов «Паранойи» (v6 и v8).
   Самодостаточный слой: не зависит от движка, работает поверх app.js. */
(function () {
  'use strict';
  var doc = document, body = doc.body, root = doc.documentElement, win = window;
  if (!body || root.classList.contains('fx2-on')) return;
  root.classList.add('fx2-on');

  function mq(s) { return win.matchMedia ? win.matchMedia(s).matches : false; }
  var reduce = mq('(prefers-reduced-motion: reduce)');
  var fine = mq('(hover: hover) and (pointer: fine)');

  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  function mk(tag, cls, parent) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }
  function readVar(name, fb) {
    var v = '';
    try { v = getComputedStyle(body).getPropertyValue(name) || getComputedStyle(root).getPropertyValue(name); } catch (e) {}
    v = (v || '').trim();
    return v || fb;
  }
  function rgb(str) {
    str = (str || '').trim();
    var m;
    if ((m = str.match(/^#([0-9a-f]{3})$/i))) {
      return [parseInt(m[1][0] + m[1][0], 16), parseInt(m[1][1] + m[1][1], 16), parseInt(m[1][2] + m[1][2], 16)];
    }
    if ((m = str.match(/^#([0-9a-f]{6})$/i))) {
      return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)];
    }
    if ((m = str.match(/rgba?\(([^)]+)\)/))) {
      var p = m[1].split(',').map(Number);
      return [p[0] | 0, p[1] | 0, p[2] | 0];
    }
    return [255, 90, 60];
  }
  var ACC = readVar('--acc', '#ff5a3c');
  var ACC2 = readVar('--acc2', ACC);
  var RGB_ACC = rgb(ACC), RGB_ACC2 = rgb(ACC2), RGB_WARM = [255, 198, 120];

  /* ---------- зерно плёнки ---------- */
  if (!reduce) {
    try {
      var gc = doc.createElement('canvas'); gc.width = gc.height = 128;
      var gx = gc.getContext('2d');
      var id = gx.createImageData(128, 128), gd = id.data;
      for (var i = 0; i < gd.length; i += 4) {
        var v = (Math.random() * 255) | 0;
        gd[i] = gd[i + 1] = gd[i + 2] = v; gd[i + 3] = 255;
      }
      gx.putImageData(id, 0, 0);
      var grain = mk('div', 'fx2-grain');
      grain.setAttribute('aria-hidden', 'true');
      grain.style.backgroundImage = 'url(' + gc.toDataURL('image/png') + ')';
      body.appendChild(grain);
    } catch (e) {}
  }

  /* ---------- дышащая виньетка ---------- */
  if (!reduce) {
    var vig = mk('div', 'fx2-vig');
    vig.setAttribute('aria-hidden', 'true');
    body.appendChild(vig);
  }

  /* ---------- курсорная подсветка (desktop) ---------- */
  if (fine && !reduce) {
    (function () {
      var spot = mk('div', 'fx2-spot');
      spot.setAttribute('aria-hidden', 'true');
      body.appendChild(spot);
      var tx = win.innerWidth / 2, ty = win.innerHeight / 3, cx = tx, cy = ty, seen = false;
      win.addEventListener('pointermove', function (e) {
        tx = e.clientX; ty = e.clientY;
        if (!seen) { seen = true; cx = tx; cy = ty; spot.classList.add('on'); }
      }, { passive: true });
      (function loop() {
        requestAnimationFrame(loop);
        if (doc.hidden || !seen) return;
        cx += (tx - cx) * 0.14; cy += (ty - cy) * 0.14;
        spot.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      })();
    })();
  }

  /* ---------- угли и туман на canvas ---------- */
  if (!reduce) {
    (function () {
      var cv = mk('canvas', 'fx2-amb');
      cv.setAttribute('aria-hidden', 'true');
      body.appendChild(cv);
      var ctx = cv.getContext('2d');
      if (!ctx) return;
      var W = 0, H = 0, DPR = Math.min(win.devicePixelRatio || 1, 2);
      var mobile = (win.innerWidth || 999) < 760;
      var N = mobile ? 16 : 34, NF = mobile ? 2 : 4;

      function spawn(e, init) {
        e.x = Math.random() * (W || 1);
        e.y = init ? Math.random() * (H || 1) : (H || 1) + 10 + Math.random() * 40;
        e.r = 0.7 + Math.random() * 1.9;
        e.vy = 0.22 + Math.random() * 0.7;
        e.vx = (Math.random() - 0.5) * 0.3;
        e.ph = Math.random() * 6.28;
        e.amp = 0.4 + Math.random() * 1.2;
        e.a = 0.25 + Math.random() * 0.55;
        e.c = Math.random() < 0.7 ? RGB_ACC : (Math.random() < 0.55 ? RGB_WARM : RGB_ACC2);
        return e;
      }
      var embers = [];
      for (var k = 0; k < N; k++) embers.push(spawn({}, true));

      /* мягкое облако тумана */
      var sp = doc.createElement('canvas'); sp.width = sp.height = 128;
      var spx = sp.getContext('2d');
      var grd = spx.createRadialGradient(64, 64, 0, 64, 64, 64);
      grd.addColorStop(0, 'rgba(' + RGB_ACC2[0] + ',' + RGB_ACC2[1] + ',' + RGB_ACC2[2] + ',0.85)');
      grd.addColorStop(1, 'rgba(' + RGB_ACC2[0] + ',' + RGB_ACC2[1] + ',' + RGB_ACC2[2] + ',0)');
      spx.fillStyle = grd; spx.fillRect(0, 0, 128, 128);

      var fogs = [];
      for (var j = 0; j < NF; j++) {
        fogs.push({
          x: Math.random() * 1.2 - 0.1, y: Math.random() * 1.2 - 0.1,
          s: 0.55 + Math.random() * 0.55,
          vx: (Math.random() - 0.5) * 0.00045, vy: (Math.random() - 0.5) * 0.00035,
          ph: Math.random() * 6.28
        });
      }
      function size() {
        W = win.innerWidth || 1000; H = win.innerHeight || 800;
        cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
        cv.style.width = W + 'px'; cv.style.height = H + 'px';
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      }
      size();
      win.addEventListener('resize', size);

      var t = 0;
      (function frame() {
        requestAnimationFrame(frame);
        if (doc.hidden || !W) return;
        t += 0.016;
        ctx.clearRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'lighter';
        for (var fi = 0; fi < fogs.length; fi++) {
          var f = fogs[fi];
          f.x += f.vx; f.y += f.vy;
          if (f.x < -0.3) f.x = 1.3; else if (f.x > 1.3) f.x = -0.3;
          if (f.y < -0.3) f.y = 1.3; else if (f.y > 1.3) f.y = -0.3;
          var rad = Math.max(W, H) * 0.55 * f.s;
          var fx = f.x * W + Math.sin(t * 0.12 + f.ph) * 40;
          var fy = f.y * H + Math.cos(t * 0.1 + f.ph) * 30;
          ctx.globalAlpha = 0.05 + 0.02 * Math.sin(t * 0.3 + f.ph);
          ctx.drawImage(sp, fx - rad, fy - rad, rad * 2, rad * 2);
        }
        for (var i2 = 0; i2 < embers.length; i2++) {
          var e = embers[i2];
          e.ph += 0.012 + e.vy * 0.004;
          e.y -= e.vy;
          e.x += e.vx + Math.sin(e.ph) * 0.32 * e.amp;
          if (e.y < -12) spawn(e, false);
          if (e.x < -15) e.x = W + 15; else if (e.x > W + 15) e.x = -15;
          ctx.globalAlpha = e.a * (0.45 + 0.55 * Math.abs(Math.sin(e.ph * 1.3)));
          ctx.fillStyle = 'rgb(' + e.c[0] + ',' + e.c[1] + ',' + e.c[2] + ')';
          ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, 6.2832); ctx.fill();
        }
        ctx.globalAlpha = 1;
      })();
    })();
  }

  /* ---------- магнитные кнопки + блик при наведении ---------- */
  if (fine && !reduce) {
    $$('.btn, .pq-btn, .gbtn').forEach(function (el) {
      if (el.classList.contains('fx2-mag')) return;
      el.classList.add('fx2-mag');
      var hasAfter = false;
      try {
        var ac = win.getComputedStyle(el, '::after').content;
        hasAfter = !!(ac && ac !== 'none' && ac !== 'normal');
      } catch (err) {}
      if (!hasAfter) mk('div', 'fx2-sheen', el);
      var raf = 0, gx2 = 0, gy2 = 0;
      el.addEventListener('pointermove', function (ev) {
        var r = el.getBoundingClientRect();
        gx2 = ((ev.clientX - (r.left + r.width / 2)) / r.width) * 12;
        gy2 = ((ev.clientY - (r.top + r.height / 2)) / r.height) * 10;
        gx2 = Math.max(-6, Math.min(6, gx2)); gy2 = Math.max(-5, Math.min(5, gy2));
        if (!raf) {
          raf = requestAnimationFrame(function () {
            raf = 0;
            el.style.transform = 'translate3d(' + gx2.toFixed(1) + 'px,' + gy2.toFixed(1) + 'px,0)';
          });
        }
      }, { passive: true });
      el.addEventListener('pointerleave', function () {
        el.style.transform = '';
      });
    });
  }

  /* ---------- 3D-наклон карточек квестов + блик за курсором ---------- */
  if (fine && !reduce) {
    $$('.pq-card').forEach(function (el) {
      if (el.classList.contains('fx2-tilt')) return;
      el.classList.add('fx2-tilt');
      mk('div', 'fx2-glare', el).setAttribute('aria-hidden', 'true');
      el.addEventListener('pointermove', function (ev) {
        var r = el.getBoundingClientRect();
        var nx = (ev.clientX - r.left) / r.width - 0.5;
        var ny = (ev.clientY - r.top) / r.height - 0.5;
        el.classList.add('is-t');
        el.style.setProperty('--fx2-ry', (nx * 9).toFixed(2) + 'deg');
        el.style.setProperty('--fx2-rx', (-ny * 7).toFixed(2) + 'deg');
        el.style.setProperty('--fx2-ty', '-5px');
        el.style.setProperty('--fx2-gx', ((nx + 0.5) * 100).toFixed(1) + '%');
        el.style.setProperty('--fx2-gy', ((ny + 0.5) * 100).toFixed(1) + '%');
      }, { passive: true });
      el.addEventListener('pointerleave', function () {
        el.classList.remove('is-t');
        el.style.setProperty('--fx2-rx', '0deg');
        el.style.setProperty('--fx2-ry', '0deg');
        el.style.setProperty('--fx2-ty', '0px');
      });
    });
  }

  /* ---------- искры за курсором (desktop) ---------- */
  if (fine && !reduce) {
    var lastSp = 0, liveSp = 0;
    win.addEventListener('pointermove', function (ev) {
      var now = Date.now();
      if (now - lastSp < 55 || liveSp > 22) return;
      lastSp = now;
      var s = mk('div', 'fx2-spk');
      var sz = 2.5 + Math.random() * 3.5;
      s.style.left = (ev.clientX + (Math.random() * 14 - 7)).toFixed(0) + 'px';
      s.style.top = (ev.clientY + (Math.random() * 14 - 7)).toFixed(0) + 'px';
      s.style.width = s.style.height = sz.toFixed(1) + 'px';
      s.style.setProperty('--dx', ((Math.random() - 0.5) * 34).toFixed(0) + 'px');
      s.style.setProperty('--dy', (-10 - Math.random() * 26).toFixed(0) + 'px');
      body.appendChild(s); liveSp++;
      setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); liveSp--; }, 860);
    }, { passive: true });
  }

  /* ---------- волна по клику ---------- */
  doc.addEventListener('pointerdown', function (ev) {
    if (reduce || !ev.target || !ev.target.closest) return;
    if (!ev.target.closest('.btn, .pq-btn, .gcard, .quiz__opt, .gbtn, .faq__it')) return;
    var r = mk('div', 'fx2-rip');
    r.style.left = ev.clientX + 'px';
    r.style.top = ev.clientY + 'px';
    body.appendChild(r);
    setTimeout(function () { if (r.parentNode) r.parentNode.removeChild(r); }, 760);
  }, { passive: true });

  /* ---------- параллакс орбов героя при скролле (v8) ---------- */
  var orbs = $$('.hero .orb');
  if (orbs.length && !reduce) {
    var oraf = false;
    win.addEventListener('scroll', function () {
      if (oraf) return;
      oraf = true;
      requestAnimationFrame(function () {
        oraf = false;
        var sy = win.scrollY || win.pageYOffset || 0;
        if (sy > (win.innerHeight || 800) * 1.3) return;
        for (var i = 0; i < orbs.length; i++) orbs[i].style.marginTop = (sy * (0.05 + i * 0.04)).toFixed(1) + 'px';
      });
    }, { passive: true });
  }

  win.__fx2 = 1;
})();
