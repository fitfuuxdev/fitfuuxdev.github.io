/* v8 «Паранойя» — 3D-призрак (WebGL), сочные скролл-анимации, слова, счётчики, модалки */
(function () {
  'use strict';
  var doc = document;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CFG = window.__CFG || {};
  var SVC = window.__SVC || [];

  /* ---------- прелоадер ---------- */
  function hideLoader() {
    doc.body.classList.remove('is-loading');
    var l = $('#loader');
    if (l) setTimeout(function () { l.classList.add('is-done'); }, 350);
  }
  if (doc.readyState === 'complete') hideLoader(); else window.addEventListener('load', hideLoader);
  setTimeout(function () { if (doc.body.classList.contains('is-loading')) hideLoader(); }, 3000);

  function toast(msg) {
    var t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('is-on');
    clearTimeout(t._tm); t._tm = setTimeout(function () { t.classList.remove('is-on'); }, 2200);
  }
  function copy(text, okMsg) {
    function done() { toast(okMsg || 'Скопировано'); confetti(); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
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
      var ang = Math.PI * (0.2 + Math.random() * 0.6) * (Math.random() < .5 ? -1 : 1);
      var vel = 180 + Math.random() * 260;
      var dx = Math.cos(ang) * vel, dy = -Math.abs(Math.sin(ang)) * vel - 60;
      var an = s.animate([
        { transform: 'translate(-50%,-50%) rotate(0deg)', opacity: 1 },
        { transform: 'translate(' + (dx - 50) + 'px,' + (dy + 320) + 'px) rotate(' + (Math.random() * 540 - 270) + 'deg)', opacity: 0 }
      ], { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
      an.onfinish = (function (el) { return function () { el.remove(); }; })(s);
    }
  }

  /* ---------- прогресс, шапка, наверх, параллакс ---------- */
  var prg = $('#prg'), hd = $('#hd'), top = $('#topbtn'), topRing = $('#topRing');
  var pxEls = $$('[data-px]');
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
      if (topRing) { var c = 2 * Math.PI * 20; topRing.style.strokeDasharray = c; topRing.style.strokeDashoffset = c * (1 - Math.min(1, y / max)); }
      if (!reduce) pxEls.forEach(function (el) {
        var off = (window.innerHeight / 2 - (el._top - y)) * (parseFloat(el.getAttribute('data-px')) || 0.1);
        el.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0)';
      });
    });
  }
  measure(); window.addEventListener('load', measure); window.addEventListener('resize', measure);
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- появление при скролле ---------- */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    $$('[data-rv], .split').forEach(function (el) { io.observe(el); });
  } else {
    $$('[data-rv], .split').forEach(function (el) { el.classList.add('in'); });
  }
  /* если заголовок в первом экране — сразу показать слова */
  var h1 = $('.split');
  if (h1) setTimeout(function () { if (h1.getBoundingClientRect().top < window.innerHeight) h1.classList.add('in'); }, 520);

  /* ---------- счётчики ---------- */
  function fmtNum(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function animNum(el) {
    var target = parseFloat(el.getAttribute('data-num')) || 0;
    if (reduce) { el.textContent = fmtNum(target); return; }
    var t0 = null, dur = 1400;
    function step(ts) { if (!t0) t0 = ts; var p = Math.min(1, (ts - t0) / dur); el.textContent = fmtNum(Math.round(target * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window) {
    var ioN = new IntersectionObserver(function (ents) { ents.forEach(function (e) { if (e.isIntersecting) { animNum(e.target); ioN.unobserve(e.target); } }); }, { threshold: 0.4 });
    $$('[data-num]').forEach(function (el) { ioN.observe(el); });
  } else $$('[data-num]').forEach(animNum);

  /* ---------- наклон карточек + подсветка за курсором ---------- */
  if (!reduce) {
    $$('[data-tilt]').forEach(function (el) {
      el.addEventListener('mousemove', function (ev) {
        var r = el.getBoundingClientRect();
        var nx = (ev.clientX - r.left) / r.width - .5, ny = (ev.clientY - r.top) / r.height - .5;
        el.style.transform = 'perspective(900px) rotateX(' + (-ny * 7).toFixed(2) + 'deg) rotateY(' + (nx * 8).toFixed(2) + 'deg) translateY(-4px)';
        el.style.setProperty('--mx', ((ev.clientX - r.left) / r.width * 100).toFixed(1) + '%');
        el.style.setProperty('--my', ((ev.clientY - r.top) / r.height * 100).toFixed(1) + '%');
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });

    /* ---------- курсор-свечение ---------- */
    var cg = $('#curglow');
    if (cg) {
      var gx = window.innerWidth / 2, gy = window.innerHeight / 3, tx = gx, ty = gy, gRaf = false;
      window.addEventListener('mousemove', function (e) {
        tx = e.clientX; ty = e.clientY;
        if (gRaf) return; gRaf = true;
        requestAnimationFrame(function () {
          gRaf = false;
          gx += (tx - gx) * .16; gy += (ty - gy) * .16;
          cg.style.transform = 'translate3d(' + gx.toFixed(1) + 'px,' + gy.toFixed(1) + 'px,0)';
        });
      }, { passive: true });
    }

    /* ---------- магнитные кнопки ---------- */
    $$('.btn').forEach(function (b) {
      b.addEventListener('mousemove', function (e) {
        var r = b.getBoundingClientRect();
        var dx = (e.clientX - r.left - r.width / 2) * .14, dy = (e.clientY - r.top - r.height / 2) * .24;
        b.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + (dy - 2).toFixed(1) + 'px)';
      });
      b.addEventListener('mouseleave', function () { b.style.transform = ''; });
    });
  }

  /* ---------- меню ---------- */
  var brg = $('#brg'), drawer = $('#drawer');
  if (brg && drawer) {
    brg.addEventListener('click', function () {
      var open = drawer.classList.toggle('is-open');
      brg.classList.toggle('is-open', open);
      brg.setAttribute('aria-expanded', open ? 'true' : 'false');
      doc.body.style.overflow = open ? 'hidden' : '';
    });
    $$('a', drawer).forEach(function (a) { a.addEventListener('click', function () { drawer.classList.remove('is-open'); brg.classList.remove('is-open'); doc.body.style.overflow = ''; }); });
  }

  /* ---------- модалка ---------- */
  var modal = $('#modal');
  function openModal(i) {
    var s = SVC[i]; if (!s || !modal) return;
    var img = $('#modalImg'), kick = $('#modalKick'), h = $('#modalH'), p = $('#modalP'), cta = $('#modalCta');
    if (img) { img.src = s.img || ''; img.alt = s.t || ''; }
    if (kick) kick.textContent = s.k || 'Квест';
    if (h) h.textContent = s.t || '';
    if (p) p.textContent = s.d || '';
    if (cta) cta.innerHTML = s.cta || '';
    modal.classList.add('is-open');
  }
  function closeModal() { if (modal) modal.classList.remove('is-open'); }
  $$('.svc').forEach(function (b) { b.addEventListener('click', function () { openModal(parseInt(b.getAttribute('data-svc'), 10) || 0); }); });
  if (modal) modal.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) closeModal(); });

  /* ---------- галерея и лайтбокс ---------- */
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
    track.addEventListener('click', function (e) { var c = e.target.closest('.gcard'); if (!c || moved > 8) return; var cards = $$('.gcard', track); openLb(cards.indexOf(c)); }, true);
  }
  var lb = $('#lb'), lbImg = $('#lbImg'), lbCnt = $('#lbcnt'), lbList = [], lbi = 0;
  function openLb(i) {
    if (!lb) return;
    lbList = $$('.gcard img').map(function (im) { return im.getAttribute('data-full') || im.currentSrc || im.src; });
    lbi = i; showLb(); lb.classList.add('is-open');
  }
  function showLb() { if (lbImg) lbImg.src = lbList[lbi] || ''; if (lbCnt) lbCnt.textContent = (lbi + 1) + ' / ' + lbList.length; }
  function closeLb() { if (lb) lb.classList.remove('is-open'); }
  if (lb) {
    var bl = $('#lbprev'), bn = $('#lbnext');
    if (bl) bl.addEventListener('click', function () { if (lbList.length) { lbi = (lbi - 1 + lbList.length) % lbList.length; showLb(); } });
    if (bn) bn.addEventListener('click', function () { if (lbList.length) { lbi = (lbi + 1) % lbList.length; showLb(); } });
    lb.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) closeLb(); });
  }
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeModal(); closeLb(); }
    if (lb && lb.classList.contains('is-open')) { if (e.key === 'ArrowLeft' && $('#lbprev')) $('#lbprev').click(); if (e.key === 'ArrowRight' && $('#lbnext')) $('#lbnext').click(); }
  });

  /* ---------- заявка ---------- */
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
  var ct = $('#copyTel');
  if (ct) ct.addEventListener('click', function () { copy(CFG.phone || '', 'Телефон скопирован'); });
  var sh = $('#shareBtn');
  if (sh) sh.addEventListener('click', function () {
    var data = { title: doc.title, url: location.href };
    if (navigator.share) { navigator.share(data).catch(function () {}); } else copy(location.href, 'Ссылка скопирована');
  });
  var yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();

  /* ================= 3D-ПРИЗРАК (WebGL) — на всех холстах .ghost3d ================= */
  function initGhost(cv) {
    if (!cv) return;
    var gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false }) || cv.getContext('experimental-webgl');
    if (!gl) { cv.style.display = 'none'; return; }
    var cs = getComputedStyle(doc.documentElement);
    function hex2rgb(h) { h = (h || '').trim().replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; return [parseInt(h.slice(0, 2), 16) / 255 || .6, parseInt(h.slice(2, 4), 16) / 255 || .4, parseInt(h.slice(4, 6), 16) / 255 || 1]; }
    var colA = hex2rgb(cs.getPropertyValue('--ghost')), colB = hex2rgb(cs.getPropertyValue('--acc2'));
    var light = [-0.35, 0.85, 0.55]; var ll = Math.hypot(light[0], light[1], light[2]); light = [light[0] / ll, light[1] / ll, light[2] / ll];

    function buildGhost() {
      var pos = [], nor = [], mat = [], idx = [];
      var U = 72, V = 64;
      var base = pos.length / 3;
      function pt(u, v) {
        var y, r;
        if (v <= 0.42) {
          var ang = (v / 0.42) * Math.PI / 2;
          y = 0.48 + 0.62 * Math.cos(ang); r = 0.62 * Math.sin(ang);
        } else {
          var t = (v - 0.42) / 0.58;
          var yb = -1.0 - 0.15 * Math.sin(u * 6 + 0.7) - 0.05 * Math.sin(u * 11 + 1.3);
          y = 0.48 + (yb - 0.48) * t;
          r = 0.62 + 0.07 * t + 0.035 * Math.sin(u * 5 + t * 3) * t;
        }
        return [r * Math.cos(u), y, r * Math.sin(u)];
      }
      for (var j = 0; j <= V; j++) for (var i = 0; i <= U; i++) { var p = pt(i / U * Math.PI * 2, j / V); pos.push(p[0], p[1], p[2]); mat.push(0); nor.push(0, 1, 0); }
      for (var j2 = 0; j2 < V; j2++) for (var i2 = 0; i2 < U; i2++) {
        var a = base + j2 * (U + 1) + i2, b = a + 1, c = a + (U + 1), d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
      // нормали по сетке
      function P(i, j) { var k = (base + j * (U + 1) + i) * 3; return [pos[k], pos[k + 1], pos[k + 2]]; }
      for (var j3 = 0; j3 <= V; j3++) for (var i3 = 0; i3 <= U; i3++) {
        var i1 = (i3 + 1) % (U + 1), i0 = (i3 - 1 + U + 1) % (U + 1), j1 = Math.min(V, j3 + 1), j0 = Math.max(0, j3 - 1);
        var pu = [P(i1, j3)[0] - P(i0, j3)[0], P(i1, j3)[1] - P(i0, j3)[1], P(i1, j3)[2] - P(i0, j3)[2]];
        var pv = [P(i3, j1)[0] - P(i3, j0)[0], P(i3, j1)[1] - P(i3, j0)[1], P(i3, j1)[2] - P(i3, j0)[2]];
        var nx = pv[1] * pu[2] - pv[2] * pu[1], ny = pv[2] * pu[0] - pv[0] * pu[2], nz = pv[0] * pu[1] - pv[1] * pu[0];
        var l = Math.hypot(nx, ny, nz) || 1;
        var k = (base + j3 * (U + 1) + i3) * 3;
        nor[k] = nx / l; nor[k + 1] = ny / l; nor[k + 2] = nz / l;
      }
      // сфероид для глаз и рта
      function blob(cx, cy, cz, rx, ry, rz) {
        var SU = 20, SV = 14, b0 = pos.length / 3;
        for (var j = 0; j <= SV; j++) { var th = j / SV * Math.PI; for (var i = 0; i <= SU; i++) { var ph = i / SU * Math.PI * 2; var nx = Math.sin(th) * Math.cos(ph), ny = Math.cos(th), nz = Math.sin(th) * Math.sin(ph); pos.push(cx + nx * rx, cy + ny * ry, cz + nz * rz); nor.push(nx / (rx || 1), ny / (ry || 1), nz / (rz || 1)); mat.push(1); } }
        for (var j2 = 0; j2 < SV; j2++) for (var i2 = 0; i2 < SU; i2++) { var a = b0 + j2 * (SU + 1) + i2, b = a + 1, c = a + (SU + 1), d = c + 1; idx.push(a, c, b, b, c, d); }
        // нормируем нормали blob-ов
        for (var k = b0 * 3; k < pos.length; k += 3) { var l = Math.hypot(nor[k], nor[k + 1], nor[k + 2]) || 1; nor[k] /= l; nor[k + 1] /= l; nor[k + 2] /= l; }
      }
      blob(-0.21, 0.64, 0.555, 0.085, 0.10, 0.06);
      blob(0.21, 0.64, 0.555, 0.085, 0.10, 0.06);
      blob(0, 0.40, 0.59, 0.075, 0.11, 0.05);
      return { pos: new Float32Array(pos), nor: new Float32Array(nor), mat: new Float32Array(mat), idx: new Uint16Array(idx) };
    }

    var geo = buildGhost();
    var vs = 'attribute vec3 aPos; attribute vec3 aNor; attribute float aMat; uniform mat4 uP; uniform mat4 uMV; uniform mat3 uN; varying vec3 vN; varying vec3 vP; varying float vM; void main(){ vN = normalize(uN * aNor); vec4 p = uMV * vec4(aPos,1.0); vP = p.xyz; vM = aMat; gl_Position = uP * p; }';
    var fs = 'precision mediump float; uniform vec3 uCol; uniform vec3 uRim; uniform vec3 uLight; varying vec3 vN; varying vec3 vP; varying float vM; void main(){ vec3 n = normalize(vN); vec3 v = normalize(-vP); float d = max(dot(n, normalize(uLight)), 0.0); float rim = pow(1.0 - max(dot(n, v), 0.0), 2.6); float isEye = step(0.5, vM); vec3 base = mix(uCol, vec3(0.02,0.02,0.04), isEye); vec3 col = base * (0.32 + 0.85 * d) + uRim * rim * (1.0 - isEye) * 0.9; gl_FragColor = vec4(col, 1.0); }';
    function sh(t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { cv.style.display = 'none'; return; }
    gl.useProgram(prog);
    function buf(data, loc, size, type) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); var l = gl.getAttribLocation(prog, loc); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, type || gl.FLOAT, false, 0, 0); } return b; }
    buf(geo.pos, 'aPos', 3); buf(geo.nor, 'aNor', 3); buf(geo.mat, 'aMat', 1);
    var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.idx, gl.STATIC_DRAW);
    var uP = gl.getUniformLocation(prog, 'uP'), uMV = gl.getUniformLocation(prog, 'uMV'), uN = gl.getUniformLocation(prog, 'uN');
    gl.uniform3fv(gl.getUniformLocation(prog, 'uCol'), colA);
    gl.uniform3fv(gl.getUniformLocation(prog, 'uRim'), colB);
    gl.uniform3fv(gl.getUniformLocation(prog, 'uLight'), light);
    gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);

    function mul(a, b) { var o = new Float32Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
    function persp(fovy, asp, n, f) { var t = 1 / Math.tan(fovy / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; }
    function tr(x, y, z) { var o = new Float32Array(16); o[0] = o[5] = o[10] = o[15] = 1; o[12] = x; o[13] = y; o[14] = z; return o; }
    function ry(a) { var o = new Float32Array(16); var c = Math.cos(a), s = Math.sin(a); o[0] = c; o[2] = -s; o[5] = 1; o[8] = s; o[10] = c; o[15] = 1; return o; }
    function rx(a) { var o = new Float32Array(16); var c = Math.cos(a), s = Math.sin(a); o[0] = 1; o[5] = c; o[6] = s; o[9] = -s; o[10] = c; o[15] = 1; return o; }

    var W = 1, H = 1, dpr = Math.min(2, window.devicePixelRatio || 1);
    function size() { var r = cv.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); gl.viewport(0, 0, cv.width, cv.height); }
    size(); window.addEventListener('resize', size);

    var mx = 0, my = 0;
    window.addEventListener('mousemove', function (e) { mx = (e.clientX / window.innerWidth - .5) * 2; my = (e.clientY / window.innerHeight - .5) * 2; });

    if (reduce) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(uP, false, persp(0.8, W / H, 0.1, 50));
      gl.uniformMatrix4fv(uMV, false, mul(tr(0, 0, -4.0), ry(0.4)));
      gl.uniformMatrix3fv(uN, false, [1, 0, 0, 0, 1, 0, 0, 0, 1]);
      gl.drawElements(gl.TRIANGLES, geo.idx.length, gl.UNSIGNED_SHORT, 0);
      return;
    }
    var t0 = performance.now();
    function frame(now) {
      var t = (now - t0) / 1000;
      var ay = t * 0.55 + mx * 0.55, ax = Math.sin(t * 0.45) * 0.16 + my * -0.18, bob = Math.sin(t * 1.5) * 0.06;
      var m = mul(ry(ay), rx(ax));
      var mv = mul(tr(0, bob, -4.05), m);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(uP, false, persp(0.82, W / H, 0.1, 50));
      gl.uniformMatrix4fv(uMV, false, mv);
      gl.uniformMatrix3fv(uN, false, new Float32Array([m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]]));
      gl.drawElements(gl.TRIANGLES, geo.idx.length, gl.UNSIGNED_SHORT, 0);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  $$('canvas.ghost3d').forEach(initGhost);
})();
