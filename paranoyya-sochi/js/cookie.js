/* Плашка о cookie и персональных данных: показывается один раз, согласие хранится в localStorage. */
(function () {
  'use strict';
  var doc = document;
  var KEY = 'paranoyya_cookie_ok';
  try {
    if (window.localStorage && localStorage.getItem(KEY) === '1') return;
  } catch (e) {}

  function show() {
    if (doc.getElementById('ck')) return;
    var d = doc.createElement('div');
    d.className = 'ck';
    d.id = 'ck';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-live', 'polite');
    d.setAttribute('aria-label', 'Уведомление об использовании cookie');
    d.innerHTML =
      '<div class="ck__box">' +
      '<p class="ck__t">Мы используем cookie-файлы и обрабатываем данные, чтобы сайт работал корректно. ' +
      'Оставаясь на сайте, вы соглашаетесь с <a href="privacy.html" target="_blank" rel="noopener">политикой конфиденциальности</a>.</p>' +
      '<button type="button" class="ck__ok" id="ckOk">Принять</button>' +
      '</div>';
    doc.body.appendChild(d);
    setTimeout(function () { d.classList.add('on'); }, 40);
    var ok = d.querySelector('#ckOk');
    ok.addEventListener('click', function () {
      try { localStorage.setItem(KEY, '1'); } catch (e2) {}
      d.classList.remove('on');
      setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 420);
    });
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', function () { setTimeout(show, 1300); });
  } else {
    setTimeout(show, 1300);
  }
})();
