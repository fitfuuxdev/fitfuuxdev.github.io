(function () {
  'use strict';
  var doc = document.documentElement;
  var RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var FINE = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) && !RM;
  if (FINE) doc.classList.add('fine');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var fmt = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
  function plural(n, a, b, c) { n = Math.abs(n) % 100; var n1 = n % 10; if (n1 === 1 && n !== 11) return a; if (n1 >= 2 && n1 <= 4 && (n < 12 || n > 14)) return b; return c; }
  var PRICES = [
    { name: 'Баня', min: 4000, label: 'от 4 000 ₽' },
    { name: 'Номер', min: 3500, max: 4500, label: '3 500–4 500 ₽' },
    { name: 'Банкетный зал', min: 10000, label: 'от 10 000 ₽' }
  ];
  function fitFor(max) { return PRICES.filter(function (p) { return p.min <= max; }); }
  function fitText(list) { return list.map(function (p) { return p.name + ' (' + p.label + ')'; }).join(', '); }

  /* ---------- toast ---------- */
  var toastEl = $('[data-toast]'), toastT = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 2200);
  }

  /* ---------- preloader ---------- */
  var pl = $('#pl');
  function hidePl() { if (pl) pl.classList.add('is-off'); }
  (function () {
    var pct = $('[data-plpct]');
    if (!pct) return;
    var t0 = null, dur = RM ? 1 : 620;
    function step(ts) {
      if (!t0) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur);
      pct.textContent = Math.round(k * 100) + '%';
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  })();
  if (document.readyState === 'complete') setTimeout(hidePl, 150);
  window.addEventListener('load', function () { setTimeout(hidePl, 220); });
  setTimeout(hidePl, 900);

  /* ---------- header + menu ---------- */
  var hdr = $('[data-hdr]');
  function onScrollHdr() { if (hdr) hdr.classList.toggle('scrolled', (window.pageYOffset || 0) > 26); }
  window.addEventListener('scroll', onScrollHdr, { passive: true }); onScrollHdr();
  var mb = $('[data-menu]');
  if (mb) mb.addEventListener('click', function () {
    var open = doc.classList.toggle('menu-open');
    mb.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  $$('.mnav a').forEach(function (a) { a.addEventListener('click', function () { doc.classList.remove('menu-open'); mb && mb.setAttribute('aria-expanded', 'false'); }); });
  $$('[data-nav] a').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id && id.charAt(0) === '#' && $(id)) { e.preventDefault(); var t = $(id); window.scrollTo({ top: t.getBoundingClientRect().top + window.pageYOffset - 74, behavior: RM ? 'auto' : 'smooth' }); history.replaceState(null, '', id); }
    });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { doc.classList.remove('menu-open'); if (mb) mb.setAttribute('aria-expanded', 'false'); } });

  /* ---------- progress ---------- */
  var prog = $('#prog');
  function onProg() {
    if (!prog) return;
    var h = doc.scrollHeight - window.innerHeight;
    var y = window.pageYOffset || doc.scrollTop || 0;
    prog.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
  }
  window.addEventListener('scroll', onProg, { passive: true });
  window.addEventListener('resize', onProg); onProg();

  /* ---------- авто-появление блоков ---------- */
  (function () {
    var sel = '.quiz, .bud, .psearch, .tabs, .cont__grid > *, .ft__in, .bld__note, .price-note, .gal__bar, .bld__total, .how .step, .faq details';
    $$(sel).forEach(function (el, i) {
      if (el.hasAttribute('data-rv')) return;
      el.setAttribute('data-rv', '');
      if (!el.style.getPropertyValue('--d')) el.style.setProperty('--d', ((i % 6) * 70) + 'ms');
    });
  })();

  /* ---------- reveal ---------- */
  var rv = $$('[data-rv]');
  function rvCheck() {
    var vh = window.innerHeight || 800;
    for (var i = 0; i < rv.length; i++) {
      var el = rv[i];
      if (el.classList.contains('in')) continue;
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.92 && r.bottom > 0) el.classList.add('in');
    }
  }
  window.addEventListener('scroll', rvCheck, { passive: true });
  window.addEventListener('resize', rvCheck);
  window.addEventListener('load', rvCheck);
  rvCheck(); requestAnimationFrame(rvCheck); setTimeout(rvCheck, 400); setTimeout(rvCheck, 1200);
  setInterval(rvCheck, 900);

  /* ---------- counters ---------- */
  $$('[data-cnt]').forEach(function (el) {
    var to = parseFloat(el.getAttribute('data-cnt'));
    if (isNaN(to)) return;
    if (!('IntersectionObserver' in window) || RM) { el.textContent = fmt(to); return; }
    var started = false;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting || started) return;
        started = true; io.unobserve(el);
        var t0 = null;
        function step(ts) {
          if (!t0) t0 = ts;
          var k = Math.min(1, (ts - t0) / 1200);
          el.textContent = fmt(to * (1 - Math.pow(1 - k, 3)));
          if (k < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.3 });
    io.observe(el);
  });

  /* ---------- появление заголовков по словам ---------- */
  if (!RM) {
    var splitEls = [];
    var wrapWords = function (node, cnt) {
      [].slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          if (!/\S/.test(n.nodeValue)) return;
          var frag = document.createDocumentFragment();
          n.nodeValue.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            var w = document.createElement('span'); w.className = 'fxw';
            var i = document.createElement('span'); i.className = 'fxi'; i.textContent = p;
            w.style.setProperty('--wi', (cnt.n++ % 14));
            w.appendChild(i); frag.appendChild(w);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && !/^(BR|IMG|SVG)$/i.test(n.tagName)) {
          wrapWords(n, cnt);
        }
      });
    };
    $$('h1, h2').forEach(function (h) {
      if (h.hasAttribute('data-nosplit') || !/\S/.test(h.textContent)) return;
      var cnt = { n: 0 };
      wrapWords(h, cnt);
      if (!cnt.n) return;
      h.setAttribute('data-split', '');
      splitEls.push(h);
    });
    var splitShow = function () {
      var vh = window.innerHeight || 800;
      splitEls.forEach(function (h) {
        if (h.classList.contains('in')) return;
        var r = h.getBoundingClientRect();
        if (r.top < vh * 0.95 && r.bottom > 0) h.classList.add('in');
      });
    };
    window.addEventListener('scroll', splitShow, { passive: true });
    window.addEventListener('resize', splitShow);
    window.addEventListener('load', splitShow);
    splitShow(); requestAnimationFrame(splitShow); setTimeout(splitShow, 300); setTimeout(splitShow, 900);
    setInterval(splitShow, 900);
  }

  /* ---------- tabs ---------- */
  function clearPriceSearch() {
    var ps = $('[data-psearch]');
    if (!ps || !ps.value) return;
    ps.value = '';
    ps.dispatchEvent(new Event('input'));
  }
  $$('[data-tabs]').forEach(function (root) {
    var btns = $$('[data-tab]', root);
    var pans = $$('[data-panel]', root);
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-tab');
        btns.forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on ? 'true' : 'false'); });
        pans.forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-panel') === id); });
        clearPriceSearch();
      });
    });
  });

  /* ---------- price search ---------- */
  (function () {
    var inp = $('[data-psearch]');
    if (!inp) return;
    var sec = inp.closest('.price');
    var cntEl = $('[data-pcount]', sec);
    var empty = $('[data-pempty]', sec);
    var items = $$('.plist li', sec);
    var panels = $$('[data-panel]', sec);
    var timer = null;
    function apply() {
      var q = inp.value.replace(/\s+/g, ' ').trim().toLowerCase();
      if (q.length < 2) {
        sec.classList.remove('is-search');
        items.forEach(function (li) { li.classList.remove('is-hide'); });
        if (cntEl) cntEl.textContent = '';
        if (empty) empty.classList.remove('on');
        return;
      }
      sec.classList.add('is-search');
      panels.forEach(function (p) { p.classList.add('on'); });
      var n = 0;
      items.forEach(function (li) {
        var hit = li.textContent.toLowerCase().indexOf(q) >= 0;
        li.classList.toggle('is-hide', !hit);
        if (hit) n++;
      });
      if (cntEl) cntEl.textContent = n ? 'Найдено: ' + n : '';
      if (empty) empty.classList.toggle('on', n === 0);
    }
    inp.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(apply, 60); });
  })();

  /* ---------- lightbox ---------- */
  var groups = {};
  $$('[data-folio]').forEach(function (el) {
    var g = el.getAttribute('data-folio') || 'g';
    var src = el.getAttribute('data-src') || el.getAttribute('href') || el.getAttribute('src');
    if (!src) return;
    (groups[g] = groups[g] || []).push({ src: src, alt: el.getAttribute('data-alt') || '' });
    var gi = groups[g].length - 1;
    el.addEventListener('click', function (e) { e.preventDefault(); openLB(g, gi); });
  });
  var lb, lbImg, lbCap, cur = [], idxL = 0;
  function ensureLB() {
    if (lb) return;
    lb = document.createElement('div'); lb.className = 'lb';
    lb.innerHTML = '<button class="lb-x" type="button" aria-label="Закрыть">×</button><button class="lb-p" type="button" aria-label="Назад">‹</button><img alt=""><button class="lb-n" type="button" aria-label="Вперёд">›</button><div class="lb-c"></div>';
    document.body.appendChild(lb);
    lbImg = lb.querySelector('img'); lbCap = lb.querySelector('.lb-c');
    lb.querySelector('.lb-x').onclick = closeLB;
    lb.querySelector('.lb-p').onclick = function () { showLB(idxL - 1); };
    lb.querySelector('.lb-n').onclick = function () { showLB(idxL + 1); };
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLB(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('on')) return;
      if (e.key === 'Escape') closeLB();
      if (e.key === 'ArrowLeft') showLB(idxL - 1);
      if (e.key === 'ArrowRight') showLB(idxL + 1);
    });
    var sx = 0;
    lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 46) showLB(idxL + (dx < 0 ? 1 : -1)); }, { passive: true });
  }
  function showLB(i) {
    if (!cur.length) return;
    idxL = (i + cur.length) % cur.length;
    var item = cur[idxL];
    if (lbImg.src === new URL(item.src, location.href).href) return;
    lbImg.classList.add('is-sw');
    setTimeout(function () { lbImg.src = item.src; lbImg.alt = item.alt || ''; lbImg.classList.remove('is-sw'); }, RM ? 0 : 140);
    lbCap.textContent = (idxL + 1) + ' / ' + cur.length + (item.alt ? ' · ' + item.alt : '');
  }
  function openLB(g, i) { ensureLB(); cur = groups[g] || []; lbImg.classList.remove('is-sw'); lbImg.src = cur[i < 0 ? 0 : i].src; idxL = i < 0 ? 0 : i; lbCap.textContent = (idxL + 1) + ' / ' + cur.length + (cur[idxL].alt ? ' · ' + cur[idxL].alt : ''); lb.classList.add('on'); doc.classList.add('lb-open'); }
  function closeLB() { if (!lb) return; lb.classList.remove('on'); doc.classList.remove('lb-open'); }

  /* ---------- details accordion ---------- */
  $$('details.acc').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) $$('details.acc').forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  /* ---------- to top + year ---------- */
  var tt = $('#totop');
  if (tt) {
    tt.addEventListener('click', function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); });
    window.addEventListener('scroll', function () { tt.classList.toggle('on', (window.pageYOffset || 0) > 700); }, { passive: true });
  }
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- sheet modal ---------- */
  var sheet = $('#sheet');
  var sheetBody = sheet ? sheet.querySelector('.sheet__body') : null;
  var sheetOpen = false;
  function openSheet(card) {
    if (!sheet || !sheetBody) return;
    var src = card.querySelector('.rc__detail');
    sheetBody.innerHTML = src ? src.innerHTML : '';
    syncWishButtons();
    sheet.classList.add('is-on'); doc.classList.add('sheet-open'); sheetOpen = true;
    sheet.setAttribute('aria-hidden', 'false');
  }
  function closeSheet() {
    if (!sheet) return;
    sheet.classList.remove('is-on'); doc.classList.remove('sheet-open'); sheetOpen = false;
    sheet.setAttribute('aria-hidden', 'true');
  }
  if (sheet) {
    sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
    var sxBtn = $('[data-sheet-x]', sheet);
    if (sxBtn) sxBtn.addEventListener('click', closeSheet);
  }

  /* ---------- wishlist (подборка) ---------- */
  var WKEY = 'kr13w_' + location.pathname.replace(/[^a-z0-9]/gi, '');
  var wish = [];
  try { wish = JSON.parse(localStorage.getItem(WKEY) || '[]'); if (!Array.isArray(wish)) wish = []; } catch (e) { wish = []; }
  function wishSave() { try { localStorage.setItem(WKEY, JSON.stringify(wish)); } catch (e) {} }
  var brandName = (function () { var b = $('.lg__t b'); return b ? b.textContent.trim() : 'заведение'; })();
  var srcCfg = $('[data-bld]') || document.createElement('div');
  var cfgWa = srcCfg.getAttribute('data-wa') || '';
  var cfgChat = srcCfg.getAttribute('data-chat') || '#';
  var cfgQLabel = srcCfg.getAttribute('data-qlabel') || 'Открыть чат';

  function wishFind(id) { for (var i = 0; i < wish.length; i++) if (String(wish[i].id) === String(id)) return i; return -1; }
  function wishMessage() {
    var noteEl = $('[data-wl-note]');
    var note = noteEl ? noteEl.value.trim() : '';
    var lines = [];
    lines.push('Здравствуйте! Пишу с сайта «' + brandName + '».');
    if (wish.length) {
      lines.push('Меня заинтересовало:');
      wish.forEach(function (w, i) { lines.push((i + 1) + ') ' + w.name); });
    } else {
      lines.push('Хочу подобрать праздник — подскажите, пожалуйста.');
    }
    if (note) lines.push('Комментарий: ' + note);
    return lines.join('\n');
  }
  function renderWish() {
    $$('[data-wish-count]').forEach(function (b) { b.textContent = wish.length; });
    $$('.wfab').forEach(function (f) { f.classList.toggle('has', wish.length > 0); });
    syncWishButtons();
    var list = $('[data-wl-list]');
    var msgEl = $('[data-wl-msg]');
    var link = $('[data-wl-link]');
    var form = $('.wl__form');
    if (list) {
      if (!wish.length) {
        list.innerHTML = '<p class="wl__empty">Пока пусто. Нажмите «В подборку» на карточке услуги в каталоге.</p>';
        if (form) form.hidden = true;
      } else {
        list.innerHTML = wish.map(function (w, i) {
          return '<div class="wl__i"><b>' + escapeHtml(w.name) + '</b><button type="button" data-wl-rm="' + i + '" aria-label="Убрать">×</button></div>';
        }).join('');
        if (form) form.hidden = false;
      }
    }
    var sub = $('[data-wish-sub]');
    if (sub) sub.textContent = wish.length ? 'Проверьте список, добавьте комментарий — и отправляйте одним сообщением.' : 'Отметьте понравившиеся услуги в каталоге — отправим их одним сообщением.';
    var m = wishMessage();
    if (msgEl) msgEl.textContent = m;
    if (link) link.href = cfgWa ? 'https://wa.me/' + cfgWa + '?text=' + encodeURIComponent(m) : cfgChat;
  }
  function escapeHtml(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function syncWishButtons() {
    $$('[data-wish-add]').forEach(function (b) {
      var on = wishFind(b.getAttribute('data-id')) >= 0;
      b.textContent = on ? '✓ В подборке' : '＋ В подборку';
    });
  }
  var wishSheet = $('#wish');
  function openWish() { if (!wishSheet) return; renderWish(); wishSheet.classList.add('is-on'); wishSheet.setAttribute('aria-hidden', 'false'); doc.classList.add('sheet-open'); }
  function closeWish() { if (!wishSheet) return; wishSheet.classList.remove('is-on'); wishSheet.setAttribute('aria-hidden', 'true'); doc.classList.remove('sheet-open'); }
  $$('[data-wish-open]').forEach(function (b) { b.addEventListener('click', openWish); });
  if (wishSheet) {
    wishSheet.addEventListener('click', function (e) { if (e.target === wishSheet) closeWish(); });
    var wc = $('[data-wish-close]', wishSheet); if (wc) wc.addEventListener('click', closeWish);
    var cl = $('[data-wish-clear]', wishSheet);
    if (cl) cl.addEventListener('click', function () { wish = []; wishSave(); renderWish(); toast('Подборка очищена'); });
    var note = $('[data-wl-note]', wishSheet);
    if (note) note.addEventListener('input', function () { var msgEl = $('[data-wl-msg]'); var m = wishMessage(); if (msgEl) msgEl.textContent = m; var link = $('[data-wl-link]'); if (link) link.href = cfgWa ? 'https://wa.me/' + cfgWa + '?text=' + encodeURIComponent(m) : cfgChat; });
  }
  document.addEventListener('click', function (e) {
    var add = e.target && e.target.closest ? e.target.closest('[data-wish-add]') : null;
    if (add) {
      var id = add.getAttribute('data-id'), name = add.getAttribute('data-name') || 'Услуга';
      var i = wishFind(id);
      if (i >= 0) { wish.splice(i, 1); toast('Убрано из подборки'); }
      else { wish.push({ id: id, name: name }); toast('Добавлено в подборку'); }
      wishSave(); renderWish();
      return;
    }
    var rm = e.target && e.target.closest ? e.target.closest('[data-wl-rm]') : null;
    if (rm) { wish.splice(+rm.getAttribute('data-wl-rm'), 1); wishSave(); renderWish(); return; }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (sheetOpen) closeSheet();
    if (wishSheet && wishSheet.classList.contains('is-on')) closeWish();
  });
  renderWish();

  /* ---------- copy buttons ---------- */
  function copyText(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt);
    return new Promise(function (res, rej) {
      try {
        var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); res();
      } catch (er) { rej(er); }
    });
  }
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var sel = b.getAttribute('data-copy');
      var sc = b.closest('.sheet') || document;
      var el = sc.querySelector(sel) || document.querySelector(sel);
      if (!el) return;
      var txt = el.value || el.textContent || '';
      copyText(txt).then(function () {
        var t = b.textContent; b.textContent = 'Скопировано';
        toast('Текст скопирован — вставьте его в чат');
        setTimeout(function () { b.textContent = t; }, 1600);
      }, function () { toast('Не удалось скопировать — выделите текст вручную'); });
    });
  });

  /* ---------- vcard + share ---------- */
  $$('[data-vcard]').forEach(function (b) {
    b.addEventListener('click', function () {
      var tel = '';
      var tl = $('.hdr__tel'); if (tl) tel = tl.textContent.replace(/[^\d+]/g, '');
      var addr = '';
      var sc = $('.cont__map .scr'); if (sc) addr = sc.textContent.trim();
      var v = ['BEGIN:VCARD', 'VERSION:3.0', 'FN:' + brandName, 'ORG:' + brandName, tel ? 'TEL;TYPE=WORK,VOICE:' + tel : '', addr ? 'ADR;TYPE=WORK:;;' + addr + ';Самара;;;Россия' : '', 'URL:' + location.href, 'END:VCARD'].filter(Boolean).join('\r\n');
      try {
        var blob = new Blob([v], { type: 'text/vcard;charset=utf-8' });
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = brandName.replace(/[^\wа-яёА-ЯЁ-]+/g, '-') + '.vcf';
        document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
        toast('Контакт сохранён в файл .vcf');
      } catch (e) { toast('Не удалось сохранить контакт'); }
    });
  });
  $$('[data-share]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (navigator.share) {
        navigator.share({ title: document.title, url: location.href }).catch(function () {});
      } else {
        copyText(location.href).then(function () { toast('Ссылка на сайт скопирована'); }, function () { toast('Скопируйте адрес из строки браузера'); });
      }
    });
  });

  /* ---------- DECK: листание карточек (стопка + переворот) ---------- */
  $$('[data-deck]').forEach(function (root) {
    var stage = $('[data-deck-stage]', root);
    if (!stage) return;
    var cards = $$('.ring__card', stage);
    var N = cards.length;
    if (!N) return;
    var cur = 0, dotsBox = $('.deck__dots', root), dots = [];
    var curEl = $('[data-deck-cur]', root), totEl = $('[data-deck-tot]', root);
    if (totEl) totEl.textContent = String(N).padStart(2, '0');
    if (dotsBox) cards.forEach(function (c, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'deck__dot'; b.setAttribute('aria-label', 'Карточка ' + (i + 1));
      b.addEventListener('click', function () { go(i); });
      dotsBox.appendChild(b); dots.push(b);
    });
    function apply() {
      cards.forEach(function (c, i) {
        var d = ((i - cur) % N + N) % N;
        var tf, op = 1, z = 1, pe = 'none';
        if (d === 0) { tf = 'translate(-50%,-50%) rotate(0deg) scale(1)'; z = 30; pe = 'auto'; }
        else if (d === 1) { tf = 'translate(-50%,-50%) translate(54px,-30px) rotate(3.6deg) scale(.93)'; z = 20; op = .92; }
        else if (d === 2) { tf = 'translate(-50%,-50%) translate(98px,-54px) rotate(7.2deg) scale(.86)'; z = 10; op = .55; }
        else { tf = 'translate(-50%,-50%) translate(-135%,6%) rotate(-22deg) scale(.84)'; z = 5; op = 0; }
        c.style.transform = tf; c.style.zIndex = z; c.style.opacity = op; c.style.pointerEvents = pe;
        c.classList.toggle('is-active', d === 0);
        if (d !== 0) c.classList.remove('is-flip');
      });
      dots.forEach(function (dd, i) { dd.classList.toggle('is-on', i === cur); });
      if (curEl) curEl.textContent = String(cur + 1).padStart(2, '0');
    }
    function go(n) { cur = ((n % N) + N) % N; apply(); }
    var prev = $('[data-deck-prev]', root), next = $('[data-deck-next]', root);
    if (prev) prev.addEventListener('click', function () { go(cur - 1); });
    if (next) next.addEventListener('click', function () { go(cur + 1); });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
    });

    var down = false, sx = 0, moved = false, suppress = false, activeCard = null;
    stage.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      var c = e.target && e.target.closest ? e.target.closest('.ring__card') : null;
      if (!c || !c.classList.contains('is-active')) return;
      if (e.target.closest('a,button')) return;
      down = true; moved = false; sx = e.clientX; activeCard = c;
    });
    window.addEventListener('pointermove', function (e) {
      if (!down || !activeCard) return;
      var dx = e.clientX - sx;
      if (Math.abs(dx) > 8) moved = true;
      if (!moved) return;
      var rot = Math.max(-16, Math.min(16, dx * 0.06));
      activeCard.style.transition = 'none';
      activeCard.style.transform = 'translate(-50%,-50%) translate(' + dx + 'px,' + (-Math.min(30, Math.abs(dx) * 0.08)) + 'px) rotate(' + rot + 'deg) scale(1)';
      activeCard.style.opacity = String(Math.max(.45, 1 - Math.abs(dx) / 800));
    }, { passive: true });
    function up(e) {
      if (!down || !activeCard) return;
      down = false;
      var dx = (e && e.clientX != null ? e.clientX : sx) - sx;
      activeCard.style.transition = ''; activeCard.style.opacity = '';
      if (moved) {
        suppress = true; setTimeout(function () { suppress = false; }, 90);
        if (dx < -46) go(cur + 1); else if (dx > 46) go(cur - 1); else apply();
      } else apply();
      activeCard = null;
    }
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);

    cards.forEach(function (c, i) {
      c.addEventListener('click', function (e) {
        if (suppress) return;
        if (e.target && e.target.closest && e.target.closest('a,button')) return;
        if (c.classList.contains('is-active')) c.classList.toggle('is-flip');
        else go(i);
      });
      $$('.dc__more, .dc__flipback', c).forEach(function (b) {
        b.addEventListener('click', function (e) { e.stopPropagation(); if (c.classList.contains('is-active')) c.classList.toggle('is-flip'); });
      });
      c.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (c.classList.contains('is-active')) c.classList.toggle('is-flip'); }
      });
    });
    apply();
  });

  /* ---------- hero 3D tilt + sheen ---------- */
  var hero = $('.hero');
  var heroFrame = hero ? $('[data-hero-frame]', hero) : null;
  if (hero && heroFrame && FINE) {
    var hx = 0, hy = 0, hxT = 0, hyT = 0, hOn = false, hRaf = null;
    var hLoop = function () {
      hx += (hxT - hx) * 0.12; hy += (hyT - hy) * 0.12;
      heroFrame.style.transform = 'perspective(1200px) rotateY(' + (hx * 9).toFixed(2) + 'deg) rotateX(' + (-hy * 7).toFixed(2) + 'deg)';
      heroFrame.style.setProperty('--hx', (50 + hx * 110).toFixed(1) + '%');
      heroFrame.style.setProperty('--hy', (35 + hy * 80).toFixed(1) + '%');
      if (hOn || Math.abs(hxT - hx) > 0.001 || Math.abs(hyT - hy) > 0.001) hRaf = requestAnimationFrame(hLoop);
      else hRaf = null;
    };
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = hero.getBoundingClientRect();
      hxT = (e.clientX - r.left) / r.width - 0.5;
      hyT = (e.clientY - r.top) / r.height - 0.5;
      hOn = true;
      if (!hRaf) hRaf = requestAnimationFrame(hLoop);
    }, { passive: true });
    hero.addEventListener('pointerleave', function () { hOn = false; hxT = 0; hyT = 0; if (!hRaf) hRaf = requestAnimationFrame(hLoop); });
  }

  /* ---------- parallax ---------- */
  var pars = $$('[data-par]');
  if (pars.length && !RM) {
    var pTick = false;
    var parRun = function () {
      pTick = false;
      var vh = window.innerHeight || 800;
      pars.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 300) return;
        var sp = parseFloat(el.getAttribute('data-par')) || 0.1;
        var off = (r.top + r.height / 2 - vh / 2) * -sp;
        if (off > 40) off = 40; if (off < -60) off = -60;
        el.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0)';
      });
    };
    window.addEventListener('scroll', function () { if (!pTick) { pTick = true; requestAnimationFrame(parRun); } }, { passive: true });
    window.addEventListener('resize', parRun);
    parRun();
  }

  /* ---------- hero: сезонное боке ---------- */
  (function () {
    var SEASON = 'auto';
    function pick() {
      if (SEASON !== 'auto') return SEASON;
      var m = new Date().getMonth() + 1;
      if (m === 12 || m <= 2) return 'snow';
      if (m <= 5) return 'petals';
      if (m <= 8) return 'bokeh';
      return 'amber';
    }
    var kind = pick();
    if (RM || kind === 'off') return;
    var cv = document.getElementById('heroFx');
    var heroEl = $('.hero');
    if (!cv || !heroEl) return;
    var ctx = cv.getContext('2d');
    if (!ctx) return;
    var W = 0, H = 0, DPR = Math.min(2, window.devicePixelRatio || 1);
    var cs = getComputedStyle(document.documentElement);
    function rgb(v, fb) {
      var h = String(v || '').trim().replace('#', '');
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      if (!/^[0-9a-f]{6}$/i.test(h)) h = fb;
      var n = parseInt(h, 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    var C_AMBER = rgb(cs.getPropertyValue('--acc2-l'), 'ffc59c');
    var C_MINT = rgb(cs.getPropertyValue('--acc-l'), '6fe6be');
    var C_WHITE = [255, 255, 255];
    function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
    function sprite(color, soft, snow) {
      var s = document.createElement('canvas'); s.width = 64; s.height = 64;
      var g = s.getContext('2d');
      var grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grd.addColorStop(0, rgba(color, 1));
      grd.addColorStop(0.22, rgba(color, 0.85));
      grd.addColorStop(snow ? 0.5 : soft, rgba(color, snow ? 0.3 : 0.42));
      grd.addColorStop(1, rgba(color, 0));
      g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
      if (snow) {
        g.strokeStyle = rgba(color, 0.85); g.lineWidth = 2; g.lineCap = 'round';
        g.translate(32, 32);
        for (var k = 0; k < 3; k++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, -15); g.lineTo(0, 15); g.stroke(); }
      }
      return s;
    }
    var specs = {
      bokeh: { sprites: [sprite(C_AMBER, .62, false), sprite(C_MINT, .62, false)], w0: .7, rMin: 4, rMax: 14, dir: -1, durMin: 9000, durMax: 16000, opMin: .20, opMax: .40 },
      amber: { sprites: [sprite(C_AMBER, .62, false)], w0: 1, rMin: 4, rMax: 10, dir: -1, durMin: 9000, durMax: 16000, opMin: .20, opMax: .36 },
      snow: { sprites: [sprite(C_WHITE, .5, true)], w0: 1, rMin: 3, rMax: 6, dir: 1, durMin: 11000, durMax: 18000, opMin: .16, opMax: .34 },
      petals: { sprites: [sprite(C_AMBER, .6, false)], w0: 1, rMin: 4, rMax: 8, dir: 1, durMin: 10000, durMax: 16000, opMin: .22, opMax: .36 }
    };
    var spec = specs[kind] || specs.bokeh;
    var P = [], running = false, visible = true, last = 0, raf = 0;
    function make() {
      P = [];
      var count = Math.max(18, Math.min(28, Math.round(W / 80)));
      for (var i = 0; i < count; i++) {
        var dur = spec.durMin + Math.random() * (spec.durMax - spec.durMin);
        var depth = 0.55 + Math.random() * 0.9;
        P.push({
          x: Math.random() * W, y: Math.random() * H, r: (spec.rMin + Math.random() * (spec.rMax - spec.rMin)) * depth,
          vy: spec.dir * (H + 60) / dur * depth, vx: (Math.random() - .5) * 0.016 * depth,
          ph: Math.random() * Math.PI * 2, sw: 6 + Math.random() * 18 * depth, tw: 0.7 + Math.random() * 1.6, td: Math.random() * 6.28,
          rot: Math.random() * Math.PI * 2, vr: (Math.random() - .5) * 0.0009,
          a: spec.opMin + Math.random() * (spec.opMax - spec.opMin),
          sp: spec.sprites[(i % spec.sprites.length === 0 || Math.random() < spec.w0 / spec.sprites.length) ? 0 : spec.sprites.length - 1]
        });
      }
    }
    function size() {
      var r = heroEl.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      make();
    }
    function draw(ts) {
      raf = 0;
      if (!running) return;
      var dt = Math.min(48, ts - (last || ts)); last = ts;
      if (dt <= 0) { raf = requestAnimationFrame(draw); return; }
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < P.length; i++) {
        var p = P[i];
        p.ph += dt * 0.0006;
        p.x += p.vx * dt + Math.sin(p.ph) * p.sw * dt * 0.00008;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        if (spec.dir < 0 && p.y < -30) { p.y = H + 30; p.x = Math.random() * W; }
        if (spec.dir > 0 && p.y > H + 30) { p.y = -30; p.x = Math.random() * W; }
        if (p.x < -30) p.x = W + 20; else if (p.x > W + 30) p.x = -20;
        ctx.save();
        ctx.globalAlpha = p.a * (0.68 + 0.32 * Math.sin(ts * 0.001 * p.tw + p.td));
        ctx.translate(p.x, p.y);
        if (kind === 'petals') { ctx.rotate(p.rot); ctx.drawImage(p.sp, -p.r * 1.2, -p.r * 0.8, p.r * 2.4, p.r * 1.6); }
        else ctx.drawImage(p.sp, -p.r, -p.r, p.r * 2, p.r * 2);
        ctx.restore();
      }
      raf = requestAnimationFrame(draw);
    }
    function start() {
      if (running || RM || !visible || document.hidden) return;
      running = true; last = 0; raf = requestAnimationFrame(draw);
    }
    function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
    size();
    var rt = null;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(size, 150); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible) start(); else stop();
      }, { threshold: 0.01 }).observe(heroEl);
    } else start();
  })();

  /* ---------- объёмные 3D-снежинки и кристаллы по всему сайту ---------- */
  (function () {
    var cv = document.getElementById('flakes');
    if (!cv || RM) return;
    var ctx = cv.getContext('2d');
    if (!ctx) return;
    var W = 1, H = 1, DPR = Math.min(2, window.devicePixelRatio || 1);
    var SECTS = [], F = [], raf = 0, running = false, last = 0, tick = false;
    var PAL_DARK = [[237, 246, 241], [111, 230, 190], [255, 197, 156]];
    var PAL_LIGHT = [[30, 122, 91], [154, 91, 51], [39, 110, 122]];

    function buildFlake() {
      var pts = [], edges = [], map = {}, k;
      function id(x, y) {
        var key = x.toFixed(4) + ',' + y.toFixed(4);
        if (map[key] === undefined) { map[key] = pts.length; pts.push([x, y]); }
        return map[key];
      }
      function seg(ax, ay, bx, by) { edges.push(id(ax, ay), id(bx, by)); }
      function pt(a, r) { return [Math.cos(a) * r, Math.sin(a) * r]; }
      var arms = 6;
      for (k = 0; k < arms; k++) {
        var a = k * Math.PI / 3 - Math.PI / 2;
        var tip = pt(a, 1);
        seg(0, 0, tip[0], tip[1]);
        var br = [[0.5, 0.34], [0.78, 0.24]];
        for (var b = 0; b < 2; b++) {
          var base = pt(a, br[b][0]);
          for (var d = -1; d <= 1; d += 2) {
            var e = pt(a + d * Math.PI / 3, br[b][1]);
            seg(base[0], base[1], base[0] + e[0], base[1] + e[1]);
          }
        }
      }
      var rings = [0.36, 0.15];
      for (var ri = 0; ri < 2; ri++) {
        for (k = 0; k < arms; k++) {
          var a1 = k * Math.PI / 3 - Math.PI / 2, a2 = (k + 1) * Math.PI / 3 - Math.PI / 2;
          var p1 = pt(a1, rings[ri]), p2 = pt(a2, rings[ri]);
          seg(p1[0], p1[1], p2[0], p2[1]);
        }
      }
      var V = [], E = [], n = pts.length;
      for (k = 0; k < n; k++) V.push(pts[k][0], pts[k][1], 0);
      for (k = 0; k < n; k++) V.push(0, pts[k][0], pts[k][1]);
      for (k = 0; k < n; k++) V.push(pts[k][0], 0, pts[k][1]);
      for (k = 0; k < edges.length; k += 2) {
        E.push(edges[k], edges[k + 1], n + edges[k], n + edges[k + 1], 2 * n + edges[k], 2 * n + edges[k + 1]);
      }
      return { v: V, e: E, n: V.length / 3, faces: null };
    }
    var FLAKE = buildFlake();
    var GEM = {
      v: [1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1],
      e: [0, 2, 0, 3, 0, 4, 0, 5, 1, 2, 1, 3, 1, 4, 1, 5, 2, 4, 2, 5, 3, 4, 3, 5],
      faces: [0, 2, 4, 0, 4, 3, 0, 3, 5, 0, 5, 2, 1, 2, 4, 1, 4, 3, 1, 3, 5, 1, 5, 2],
      n: 6
    };

    function rgbOf(hex, fb) {
      var v = String(hex || '').trim().replace('#', '');
      if (v.length === 3) v = v[0] + v[0] + v[1] + v[1] + v[2] + v[2];
      if (!/^[0-9a-f]{6}$/i.test(v)) v = fb;
      var n = parseInt(v, 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    var cs = getComputedStyle(document.documentElement);
    PAL_DARK[1] = rgbOf(cs.getPropertyValue('--acc-l'), '6fe6be');
    PAL_DARK[2] = rgbOf(cs.getPropertyValue('--acc2-l'), 'ffc59c');

    var halos = {};
    function halo(col) {
      var key = col.join(',');
      if (halos[key]) return halos[key];
      var c = document.createElement('canvas'); c.width = c.height = 96;
      var g = c.getContext('2d');
      var gr = g.createRadialGradient(48, 48, 0, 48, 48, 48);
      gr.addColorStop(0, 'rgba(' + key + ',.5)');
      gr.addColorStop(0.4, 'rgba(' + key + ',.15)');
      gr.addColorStop(1, 'rgba(' + key + ',0)');
      g.fillStyle = gr; g.fillRect(0, 0, 96, 96);
      halos[key] = c; return c;
    }

    function make() {
      F = [];
      var count = Math.max(9, Math.min(16, Math.round(W * H / 52000)));
      for (var i = 0; i < count; i++) {
        var gem = i % 5 === 4;
        var g = gem ? GEM : FLAKE;
        F.push({
          gem: gem, g: g,
          px: new Float32Array(g.n), py: new Float32Array(g.n), pz: new Float32Array(g.n),
          x: Math.random() * W, y: Math.random() * H,
          r: gem ? 14 + Math.random() * 18 : 30 + Math.random() * 44,
          vy: (gem ? 7 : 10) + Math.random() * 14,
          vx: (Math.random() - .5) * 10,
          par: 0.25 + Math.random() * 0.9,
          ph: Math.random() * 6.28, sw: 8 + Math.random() * 16,
          rx: Math.random() * 6.28, ry: Math.random() * 6.28, rz: Math.random() * 6.28,
          vr: (0.25 + Math.random() * 0.5) * (Math.random() < .5 ? -1 : 1),
          vxr: (0.12 + Math.random() * 0.3) * (Math.random() < .5 ? -1 : 1),
          ci: i % 3, op: 0.30 + Math.random() * 0.25,
          sx: 0, sy: 0
        });
      }
      F.sort(function (a, b) { return a.par - b.par; });
    }
    function layout() {
      var sy = window.pageYOffset || 0, out = [];
      var els = document.querySelectorAll('.hero, .sec, .ft');
      for (var i = 0; i < els.length; i++) {
        var r = els[i].getBoundingClientRect();
        out.push({ top: r.top + sy, bottom: r.bottom + sy, light: els[i].classList.contains('sf-paper') });
      }
      SECTS = out;
    }
    function isLight(docY) {
      for (var i = 0; i < SECTS.length; i++) if (docY >= SECTS[i].top && docY < SECTS[i].bottom) return SECTS[i].light;
      return false;
    }
    function size() {
      W = Math.max(1, window.innerWidth); H = Math.max(1, window.innerHeight);
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      make(); layout();
    }
    function drawObj(f, col, op, haloOn) {
      var g = f.g, V = g.v, n = g.n, i;
      var cy = Math.cos(f.ry), sy = Math.sin(f.ry), cx = Math.cos(f.rx), sx = Math.sin(f.rx), cz = Math.cos(f.rz), sz = Math.sin(f.rz);
      var persp = f.r * 2.1;
      for (i = 0; i < n; i++) {
        var vx = V[i * 3], vy = V[i * 3 + 1], vz = V[i * 3 + 2];
        var x1 = vx * cy - vz * sy, z1 = vx * sy + vz * cy;
        var y1 = vy * cx - z1 * sx, z2 = vy * sx + z1 * cx;
        var x2 = x1 * cz - y1 * sz, y2 = x1 * sz + y1 * cz;
        var sc = persp / (3.2 - z2);
        f.px[i] = f.sx + x2 * sc; f.py[i] = f.sy + y2 * sc;
        var d = (z2 + 1.05) / 2.1; f.pz[i] = d < 0 ? 0 : (d > 1 ? 1 : d);
      }
      if (haloOn) {
        var hl = halo(col), hs = f.r * 4.2;
        ctx.globalAlpha = 0.14 + f.op * 0.22;
        ctx.drawImage(hl, f.sx - hs / 2, f.sy - hs / 2, hs, hs);
        ctx.globalAlpha = 1;
      }
      var r = col[0], gg = col[1], b = col[2];
      if (g.faces) {
        var F = g.faces;
        for (i = 0; i < F.length; i += 3) {
          var a = F[i], bb = F[i + 1], c = F[i + 2];
          var dz = (f.pz[a] + f.pz[bb] + f.pz[c]) / 3;
          ctx.beginPath();
          ctx.moveTo(f.px[a], f.py[a]); ctx.lineTo(f.px[bb], f.py[bb]); ctx.lineTo(f.px[c], f.py[c]);
          ctx.closePath();
          ctx.fillStyle = 'rgba(' + r + ',' + gg + ',' + b + ',' + (op * (0.06 + dz * 0.26)).toFixed(3) + ')';
          ctx.fill();
        }
      }
      var E = g.e, bk = [[], [], []];
      for (i = 0; i < E.length; i += 2) {
        var ia = E[i], ib = E[i + 1];
        var dd = (f.pz[ia] + f.pz[ib]) / 2;
        var bi = dd < 0.42 ? 0 : (dd < 0.72 ? 1 : 2);
        bk[bi].push(ia, ib);
      }
      var widths = [f.r * 0.026, f.r * 0.038, f.r * 0.052];
      var alphas = [0.42, 0.72, 1.0];
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (var k = 0; k < 3; k++) {
        var arr = bk[k]; if (!arr.length) continue;
        ctx.beginPath();
        for (i = 0; i < arr.length; i += 2) {
          ctx.moveTo(f.px[arr[i]], f.py[arr[i]]);
          ctx.lineTo(f.px[arr[i + 1]], f.py[arr[i + 1]]);
        }
        ctx.lineWidth = Math.max(0.7, widths[k]);
        ctx.strokeStyle = 'rgba(' + r + ',' + gg + ',' + b + ',' + (op * alphas[k]).toFixed(3) + ')';
        ctx.stroke();
      }
    }
    function draw(ts) {
      raf = 0;
      if (!running) return;
      var dt = Math.min(50, ts - (last || ts)); last = ts;
      if (dt <= 0) { raf = requestAnimationFrame(draw); return; }
      var dts = dt / 1000;
      ctx.clearRect(0, 0, W, H);
      var scY = window.pageYOffset || 0;
      for (var i = 0; i < F.length; i++) {
        var f = F[i];
        f.ph += dts * 0.9;
        f.x += (f.vx + Math.sin(f.ph) * f.sw * 0.25) * dts;
        f.y += f.vy * dts;
        f.rx += f.vxr * dts; f.ry += f.vr * dts; f.rz += f.vr * 0.35 * dts;
        if (f.y > H + 100) { f.y = -100; f.x = Math.random() * W; }
        if (f.x < -100) f.x = W + 70; else if (f.x > W + 100) f.x = -70;
        var span = H + 200;
        var py = ((f.y + scY * f.par) % span + span) % span - 100;
        f.sy = py; f.sx = f.x;
        var lightSec = isLight(scY + py);
        var pal = lightSec ? PAL_LIGHT : PAL_DARK;
        var col = pal[f.ci % 3];
        var op = lightSec ? f.op * 0.66 : f.op;
        drawObj(f, col, op, !lightSec);
      }
      raf = requestAnimationFrame(draw);
    }
    function start() { if (running || RM) return; running = true; last = 0; raf = requestAnimationFrame(draw); }
    function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
    size(); start();
    var rt = null;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(size, 150); });
    window.addEventListener('scroll', function () { if (tick) return; tick = true; requestAnimationFrame(function () { tick = false; layout(); }); }, { passive: true });
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
  })();

  /* ---------- эффекты: спотлайт, 3D-наклон, магнит, ripple ---------- */
  (function () {
    var spot = document.createElement('div');
    spot.className = 'spot'; spot.setAttribute('aria-hidden', 'true');
    document.body.appendChild(spot);
    if (!FINE) return;
    var sx = -2000, sy = -2000, cx = -2000, cy = -2000, sRaf = null;
    function sLoop() {
      cx += (sx - cx) * 0.14; cy += (sy - cy) * 0.14;
      spot.style.transform = 'translate3d(' + cx.toFixed(0) + 'px,' + cy.toFixed(0) + 'px,0)';
      if (Math.abs(sx - cx) > 1 || Math.abs(sy - cy) > 1) sRaf = requestAnimationFrame(sLoop); else sRaf = null;
    }
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      sx = e.clientX; sy = e.clientY; spot.classList.add('on');
      if (!sRaf) sRaf = requestAnimationFrame(sLoop);
      var sec = e.target && e.target.closest ? e.target.closest('.hero, .sec') : null;
      if (sec) {
        var r = sec.getBoundingClientRect();
        sec.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px');
        sec.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
      }
    }, { passive: true });
    document.addEventListener('pointerleave', function () { spot.classList.remove('on'); });

    var tiltSel = '[data-tilt], .stat, .rev, .gt, .step';
    var activeT = null;
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var t = e.target && e.target.closest ? e.target.closest(tiltSel) : null;
      if (t !== activeT) {
        if (activeT) { activeT.classList.remove('fx-tilt-on'); activeT.style.transform = ''; }
        activeT = t;
      }
      if (!t) return;
      var r = t.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - .5;
      var py = (e.clientY - r.top) / r.height - .5;
      t.classList.add('fx-tilt-on');
      t.style.transform = 'perspective(900px) rotateX(' + (-py * 5).toFixed(2) + 'deg) rotateY(' + (px * 6.5).toFixed(2) + 'deg) translateY(-2px)';
    }, { passive: true });
    document.addEventListener('pointerleave', function () { if (activeT) { activeT.classList.remove('fx-tilt-on'); activeT.style.transform = ''; activeT = null; } });

    $$('.btn, .cbtn, .hdr__cta, .hdr__wish, .qopt, .chip, .tb, .deck__btn').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = b.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        var dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        b.style.transform = 'translate3d(' + (dx * 5).toFixed(1) + 'px,' + (dy * 3.5).toFixed(1) + 'px,0)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });

    document.addEventListener('pointerdown', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('.btn, .cbtn, .hdr__cta, .hdr__wish, .qopt, .chip, .tb, .deck__btn, .dc__more') : null;
      if (!b) return;
      var cs = window.getComputedStyle(b);
      if (cs.position === 'static') b.style.position = 'relative';
      if (cs.overflow !== 'hidden') b.style.overflow = 'hidden';
      var r = b.getBoundingClientRect(); var d = Math.max(r.width, r.height) * 1.8;
      var s = document.createElement('span'); s.className = 'fx-rip';
      s.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (e.clientX - r.left - d / 2) + 'px;top:' + (e.clientY - r.top - d / 2) + 'px';
      b.appendChild(s);
      setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 700);
    });
  })();

  /* ---------- scroll spy (rail + nav) ---------- */
  (function () {
    var railLinks = $$('[data-rail] a');
    var navLinks = $$('[data-nav] a');
    var secs = [];
    railLinks.forEach(function (a) { var el = $('#' + a.getAttribute('data-spy')); if (el) secs.push({ id: a.getAttribute('data-spy'), el: el, a: a }); });
    navLinks.forEach(function (a) { var id = (a.getAttribute('href') || '').slice(1); var f = secs.filter(function (s) { return s.id === id; })[0]; if (!f) { var el = document.getElementById(id); if (el) secs.push({ id: id, el: el, a: a }); } });
    function spy() {
      var y = (window.pageYOffset || 0) + window.innerHeight * 0.36;
      var curId = '';
      secs.forEach(function (s) { var top = s.el.getBoundingClientRect().top + window.pageYOffset; if (top <= y) curId = s.id; });
      secs.forEach(function (s) { s.a.classList.toggle('on', s.id === curId); });
    }
    var sT = false;
    window.addEventListener('scroll', function () { if (!sT) { sT = true; requestAnimationFrame(function () { sT = false; spy(); }); } }, { passive: true });
    spy();
  })();

  /* ---------- quiz ---------- */
  $$('[data-quiz]').forEach(function (root) {
    var step1 = root.querySelector('[data-qstep="1"]');
    var step2 = root.querySelector('[data-qstep="2"]');
    var res = root.querySelector('[data-qres]');
    var msgEl = root.querySelector('[data-qmsg]');
    var link = root.querySelector('[data-qlink]');
    var copyBtn = root.querySelector('[data-qcopy]');
    var back = root.querySelector('[data-qback]');
    var wa = root.getAttribute('data-wa') || '';
    var chat = root.getAttribute('data-chat') || '#';
    var qlabel = root.getAttribute('data-qlabel') || 'Открыть чат';
    var fitEl = root.querySelector('[data-qfit]');
    var occ = '', bud = '', budMax = 0;
    function budMaxOf(v) {
      if (/^до/.test(v)) return parseInt(v.replace(/\D/g, ''), 10) || 0;
      if (/^от/.test(v)) return 1e9;
      var parts = v.replace(/[^\d–-]/g, '').split(/[–-]/);
      return parseInt(parts[1] || parts[0], 10) || 0;
    }
    function build() {
      var fit = budMax ? fitFor(budMax) : [];
      var fitTxt = fitText(fit);
      var m = 'Здравствуйте! Хочу подобрать праздник: повод — ' + occ + ', бюджет — ' + bud + '.'
        + (fitTxt ? ' Из прайса подходит: ' + fitTxt + '.' : '')
        + ' Подскажите, пожалуйста, свободные даты и варианты.';
      if (msgEl) msgEl.textContent = m;
      if (fitEl) {
        fitEl.hidden = !fitTxt;
        fitEl.innerHTML = fitTxt ? 'В прайс укладывается: <b>' + fitTxt + '</b>' : '';
      }
      if (link) link.href = wa ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent(m) : chat;
    }
    $$('.qopt', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var q = b.getAttribute('data-q'), v = b.getAttribute('data-v') || '';
        if (q === 'occ') {
          occ = v;
          $$('.qopt', step1).forEach(function (x) { x.classList.remove('is-on'); });
          b.classList.add('is-on');
          step1.hidden = true; step2.hidden = false;
        } else {
          bud = v; budMax = budMaxOf(v);
          $$('.qopt', step2).forEach(function (x) { x.classList.remove('is-on'); });
          b.classList.add('is-on');
          build();
          step2.hidden = true; res.hidden = false;
        }
      });
    });
    if (back) back.addEventListener('click', function () {
      occ = ''; bud = ''; budMax = 0;
      $$('.qopt', root).forEach(function (x) { x.classList.remove('is-on'); });
      step2.hidden = true; res.hidden = true; step1.hidden = false;
    });
    if (copyBtn) copyBtn.addEventListener('click', function () {
      var txt = msgEl ? msgEl.textContent : '';
      copyText(txt).then(function () { var t = copyBtn.textContent; copyBtn.textContent = 'Скопировано'; toast('Текст скопирован — вставьте его в чат'); setTimeout(function () { copyBtn.textContent = t; }, 1500); }, function () {});
    });
    if (link) { var sp = link.querySelector('span'); if (sp) sp.textContent = qlabel; }
  });

  /* ---------- budget calculator ---------- */
  $$('[data-budget]').forEach(function (root) {
    var rng = root.querySelector('input[type="range"]');
    var out = root.querySelector('[data-bout]');
    var res = root.querySelector('[data-bres]');
    var msgEl = root.querySelector('[data-bmsg]');
    var link = root.querySelector('[data-blink]');
    if (!rng) return;
    var wa = root.getAttribute('data-wa') || '';
    var chat = root.getAttribute('data-chat') || '#';
    var qlabel = root.getAttribute('data-qlabel') || 'Открыть чат';
    function upd() {
      var v = +rng.value;
      var mn = +rng.min, mx = +rng.max;
      rng.style.setProperty('--p', (((v - mn) / (mx - mn)) * 100).toFixed(1) + '%');
      if (out) out.textContent = fmt(v) + ' ₽';
      var fit = fitFor(v), fitTxt = fitText(fit);
      var msg = 'Здравствуйте! Бюджет до ' + fmt(v) + ' ₽ — подскажите, пожалуйста, какие варианты подойдут.'
        + (fitTxt ? ' Из прайса сюда укладывается: ' + fitTxt + '.' : '');
      if (res) {
        res.innerHTML = fit.length
          ? 'До ' + fmt(v) + ' ₽ в прайсе укладывается: <b>' + escapeHtml(fitTxt) + '</b>.'
          : 'Под эту сумму подберём программу индивидуально — напишите нам, и мы предложим варианты.';
      }
      if (msgEl) msgEl.textContent = msg;
      if (link) {
        link.href = wa ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent(msg) : chat;
        var sp = link.querySelector('span');
        if (sp) sp.textContent = qlabel;
      }
    }
    rng.addEventListener('input', upd);
    upd();
  });

  /* ---------- конструктор праздника ---------- */
  $$('[data-bld]').forEach(function (root) {
    var sel = root.querySelector('[data-bld-item]');
    var cardInp = root.querySelector('[data-bld-card]');
    var whenBox = root.querySelector('[data-bld-when]');
    var dateInp = root.querySelector('[data-bld-date]');
    var guestsBox = root.querySelector('[data-bld-guests]');
    var oItem = root.querySelector('[data-bo-item]');
    var oCard = root.querySelector('[data-bo-card]');
    var oWhen = root.querySelector('[data-bo-when]');
    var oGuests = root.querySelector('[data-bo-guests]');
    var oPrice = root.querySelector('[data-bo-price]');
    var msgEl = root.querySelector('[data-bld-msg]');
    var link = root.querySelector('[data-bld-link]');
    if (!msgEl) return;
    var wa = root.getAttribute('data-wa') || '';
    var chat = root.getAttribute('data-chat') || '#';
    var qlabel = root.getAttribute('data-qlabel') || 'Открыть чат';
    var MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
    var when = 'на этой неделе', guests = '';
    function iso(d) { var m = d.getMonth() + 1, dd = d.getDate(); return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (dd < 10 ? '0' : '') + dd; }
    function human(v) {
      var parts = String(v).split('-'); if (parts.length !== 3) return v;
      return parseInt(parts[2], 10) + ' ' + MONTHS[parseInt(parts[1], 10) - 1] + ' ' + parts[0];
    }
    if (dateInp) {
      dateInp.min = iso(new Date());
      dateInp.addEventListener('change', function () {
        if (dateInp.value && whenBox) $$('.chip', whenBox).forEach(function (x) { x.classList.remove('on'); });
        upd();
      });
    }
    function upd() {
      var opt = sel && sel.options[sel.selectedIndex];
      var name = opt && opt.value ? opt.value : '';
      var card = cardInp ? cardInp.value.trim() : '';
      var pr = null;
      for (var i = 0; i < PRICES.length; i++) if (PRICES[i].name === name) pr = PRICES[i];
      var whenTxt = dateInp && dateInp.value ? human(dateInp.value) : when;
      if (oItem) oItem.textContent = name || 'Подскажите, что подойдёт';
      if (oCard) oCard.textContent = card || '—';
      if (oWhen) oWhen.textContent = whenTxt;
      if (oGuests) oGuests.textContent = guests || '—';
      if (oPrice) oPrice.textContent = pr ? pr.label : 'по запросу';
      var lines = ['Здравствуйте! Хочу заказать праздник' + (name ? ': «' + name + '»' + (pr ? ' (' + pr.label + ')' : '') : ' — подскажите, что подойдёт') + '.'];
      if (card) lines.push('Пожелания: «' + card + '».');
      lines.push('Когда планирую: ' + whenTxt + '.');
      if (guests) lines.push('Гостей: ' + guests + '.');
      lines.push('Подскажите, пожалуйста, по наличию и стоимости.');
      var m = lines.join('\n');
      msgEl.textContent = m;
      if (link) link.href = wa ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent(m) : chat;
    }
    if (sel) sel.addEventListener('change', upd);
    if (cardInp) cardInp.addEventListener('input', upd);
    if (whenBox) whenBox.addEventListener('click', function (e) {
      var c = e.target && e.target.closest ? e.target.closest('.chip') : null;
      if (!c) return;
      $$('.chip', whenBox).forEach(function (x) { x.classList.toggle('on', x === c); });
      when = c.getAttribute('data-v') || 'на этой неделе';
      if (dateInp) dateInp.value = '';
      upd();
    });
    if (guestsBox) guestsBox.addEventListener('click', function (e) {
      var c = e.target && e.target.closest ? e.target.closest('.chip') : null;
      if (!c) return;
      var on = !c.classList.contains('on');
      $$('.chip', guestsBox).forEach(function (x) { x.classList.remove('on'); });
      if (on) c.classList.add('on');
      guests = on ? (c.getAttribute('data-v') || '') : '';
      upd();
    });
    if (link) { var sp = link.querySelector('span'); if (sp) sp.textContent = qlabel; }
    upd();
  });

  /* ---------- свайп мышкой: галерея, отзывы, шаги ---------- */
  function dragScroll(el) {
    if (!el) return;
    var down = false, sx = 0, sl = 0, moved = false, suppress = false, pid = null;
    el.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch') return;
      if (e.button !== undefined && e.button !== 0) return;
      if (e.target && e.target.closest && e.target.closest('button, input, select, textarea')) return;
      down = true; moved = false; sx = e.clientX; sl = el.scrollLeft; pid = e.pointerId;
      try { el.setPointerCapture(pid); } catch (er) {}
    });
    el.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - sx;
      if (Math.abs(dx) > 6) {
        if (!moved) { moved = true; el.classList.add('is-drag'); }
        e.preventDefault();
        el.scrollLeft = sl - dx;
      }
    });
    function up() {
      if (!down) return;
      down = false;
      try { el.releasePointerCapture(pid); } catch (er) {}
      if (moved) {
        el.classList.remove('is-drag');
        suppress = true; setTimeout(function () { suppress = false; }, 120);
      }
      moved = false;
    }
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
    el.addEventListener('click', function (e) { if (suppress) { e.preventDefault(); e.stopPropagation(); } }, true);
  }

  $$('[data-gal]').forEach(function (root) {
    var track = root.querySelector('[data-gal-track]');
    if (!track) return;
    var items = $$('.gt', track);
    var curEl = root.querySelector('[data-gal-cur]'), totEl = root.querySelector('[data-gal-tot]');
    if (totEl) totEl.textContent = String(items.length).padStart(2, '0');
    function step() { return items.length > 1 ? items[1].offsetLeft - items[0].offsetLeft : 320; }
    function index() { return Math.max(0, Math.min(items.length - 1, Math.round(track.scrollLeft / step()))); }
    function sync() { if (curEl) curEl.textContent = String(index() + 1).padStart(2, '0'); }
    function go(dir) { track.scrollBy({ left: dir * step(), behavior: RM ? 'auto' : 'smooth' }); }
    var prev = root.querySelector('[data-gal-prev]'), next = root.querySelector('[data-gal-next]');
    if (prev) prev.addEventListener('click', function () { go(-1); });
    if (next) next.addEventListener('click', function () { go(1); });
    var t = null;
    track.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(sync, 90); }, { passive: true });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    });
    track.setAttribute('tabindex', '0');
    track.setAttribute('role', 'region');
    track.setAttribute('aria-label', 'Фотографии гостевого дома — листайте стрелками');
    dragScroll(track);
    sync();
  });
  dragScroll($('[data-revs-vp]'));
  dragScroll($('.steps'));

  /* ---------- reviews slider ---------- */
  $$('[data-revs]').forEach(function (root) {
    var vp = root.querySelector('[data-revs-vp]');
    if (!vp) return;
    var card = vp.querySelector('.rev');
    function step() { return card ? card.getBoundingClientRect().width + 16 : 320; }
    var p = root.querySelector('[data-revs-prev]'), n = root.querySelector('[data-revs-next]');
    if (p) p.addEventListener('click', function () { vp.scrollBy({ left: -step(), behavior: RM ? 'auto' : 'smooth' }); });
    if (n) n.addEventListener('click', function () { vp.scrollBy({ left: step(), behavior: RM ? 'auto' : 'smooth' }); });
  });
})();
