/* Заявка в WhatsApp: после сборки текста открывает чат WhatsApp с готовым сообщением. */
(function () {
  'use strict';
  var doc = document;

  function waBase() {
    var b = (window.__CFG && window.__CFG.wa) || 'https://wa.me/79384399808';
    return String(b).split('?')[0];
  }
  function waUrl(text) {
    return waBase() + '?text=' + encodeURIComponent(text);
  }
  function val(id) {
    var e = doc.getElementById(id);
    return e && e.value ? String(e.value).trim() : '';
  }
  function getReqText() {
    var ta = doc.getElementById('reqText');
    return ta && ta.value ? String(ta.value).trim() : '';
  }
  function fallbackText() {
    var lines = ['Здравствуйте! Пишу с сайта «Паранойя».'];
    if (val('reqName')) lines.push('Меня зовут ' + val('reqName') + '.');
    if (val('reqDate')) lines.push('Желаемая дата: ' + val('reqDate') + '.');
    if (val('reqGuests')) lines.push('Гостей: ' + val('reqGuests') + '.');
    if (val('reqNote')) lines.push('Пожелания: ' + val('reqNote') + '.');
    lines.push('Подскажите, пожалуйста, свободное время и стоимость.');
    return lines.join('\n');
  }
  function openWA(url) {
    var w = null;
    try { w = window.open(url, '_blank', 'noopener'); } catch (e) {}
    if (!w) { try { window.location.href = url; } catch (e2) {} }
  }

  var build = doc.getElementById('reqBuild');
  if (build) {
    build.addEventListener('click', function () {
      var text = getReqText();
      if (!text) {
        text = fallbackText();
        var ta = doc.getElementById('reqText'), out = doc.getElementById('reqOut');
        if (ta) ta.value = text;
        if (out) out.hidden = false;
      }
      var url = waUrl(text);
      var wa = doc.getElementById('reqWa');
      if (wa) wa.href = url;
      openWA(url);
    });
  }

  var reqWa = doc.getElementById('reqWa');
  if (reqWa) {
    reqWa.addEventListener('click', function () {
      var t = getReqText();
      if (t) reqWa.href = waUrl(t);
    });
  }

  /* квиз на v6-сайте: подставить готовый текст в ссылку WhatsApp */
  var quizWa = doc.getElementById('quizWa');
  if (quizWa) {
    quizWa.addEventListener('click', function () {
      var t = val('quizText');
      if (t) quizWa.href = waUrl(t);
    });
  }
})();
