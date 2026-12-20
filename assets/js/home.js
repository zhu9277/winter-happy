/* 首页 · 数九消寒小互动：点击梅花点亮 / 熄灭 */
(function () {
  'use strict';
  var doc = document;
  var plums = Array.prototype.slice.call(doc.querySelectorAll('[data-jiu]'));
  var status = doc.querySelector('[data-jiu-status]');
  if (!plums.length || !status) return;

  function update() {
    var lit = 0;
    plums.forEach(function (btn) {
      var on = btn.getAttribute('aria-pressed') === 'true';
      btn.classList.toggle('is-lit', on);
      if (on) lit++;
    });
    if (lit === 0) status.textContent = '点一点梅花，从一九数到九九';
    else if (lit === plums.length) status.textContent = '九朵皆亮 · 九九尽，春已归';
    else status.textContent = '已点亮 ' + lit + ' 朵 · 再数 ' + (plums.length - lit) + ' 朵，春意更近';
    status.classList.toggle('is-done', lit === plums.length);
  }

  plums.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var on = btn.getAttribute('aria-pressed') === 'true';
      btn.setAttribute('aria-pressed', on ? 'false' : 'true');
      update();
    });
  });
  update();
})();
