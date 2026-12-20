/* ============================================================
   冬至 · 全站公共脚本
   1) 顶部导航滑块  2) 随机形态飘雪  3) 滚动淡入
   修改提示：雪花数量、速度、大小等参数集中在 initSnow 中
   ============================================================ */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var TAU = Math.PI * 2;
  var rand = function (a, b) { return a + Math.random() * (b - a); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ---------------- 1. 顶部导航 ---------------- */
  function initNav() {
    var header = doc.querySelector('.site-header');
    var nav = doc.querySelector('.main-nav');
    if (!nav) return;
    var links = Array.prototype.slice.call(nav.querySelectorAll('.nav-link'));
    var indicator = nav.querySelector('.nav-indicator');
    var page = doc.body.getAttribute('data-page');
    var activeLink = null;

    links.forEach(function (link) {
      var isActive = link.getAttribute('data-nav') === page;
      link.classList.toggle('is-active', isActive);
      if (isActive) { link.setAttribute('aria-current', 'page'); activeLink = link; }
      else link.removeAttribute('aria-current');
    });
    if (!activeLink) activeLink = nav.querySelector('.nav-link.is-active');

    function moveTo(link, withOpacity) {
      if (!indicator || !link) return;
      indicator.style.width = link.offsetWidth + 'px';
      indicator.style.transform = 'translateX(' + link.offsetLeft + 'px)';
      nav.classList.add('has-indicator');
      if (withOpacity !== false) requestAnimationFrame(function () { indicator.classList.add('is-ready'); });
    }
    if (links.length) moveTo(activeLink);

    // 鼠标 / 键盘经过时，选中底轻轻跟过去；移开后回到当前页面
    links.forEach(function (link) {
      link.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') moveTo(link, false); });
      link.addEventListener('focus', function () { moveTo(link, false); });
    });
    nav.addEventListener('pointerleave', function () { moveTo(activeLink, false); });
    nav.addEventListener('focusout', function () { setTimeout(function () { moveTo(activeLink, false); }, 0); });

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { moveTo(activeLink); }, 120);
    });
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { moveTo(activeLink); });

    if (header) {
      var ticking = false;
      var update = function () {
        header.classList.toggle('is-scrolled', window.scrollY > 16);
        ticking = false;
      };
      window.addEventListener('scroll', function () {
        if (!ticking) { ticking = true; requestAnimationFrame(update); }
      }, { passive: true });
      update();
    }
  }

  /* ---------------- 2. 全站随机飘雪 ---------------- */
  function initSnow() {
    var canvas = doc.querySelector('.snow-canvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, flakes = [], rafId = 0, lastTime = 0;

    function makeFlake(initial) {
      var roll = Math.random();
      var type = roll < 0.5 ? 'dot' : (roll < 0.84 ? 'crystal' : 'star');
      var scale = clamp(W / 1440, 0.72, 1);
      var size = type === 'dot' ? rand(0.9, 2.3) * scale
        : type === 'crystal' ? rand(3.4, 6.8) * scale
        : rand(2.1, 4.4) * scale;
      var palette = ['#ffffff', '#ffffff', '#f4fbfe', '#e8f5fc', '#fff4e6'];
      return {
        type: type,
        size: size,
        x: rand(-20, W + 20),
        y: initial ? rand(-H * 0.1, H) : rand(-40, -8),
        vx: rand(-7, 9),
        vy: rand(15, 36) * (type === 'dot' ? 1.12 : 0.92),
        sway: rand(8, 26),
        swaySpeed: rand(0.18, 0.5),
        phase: rand(0, TAU),
        rot: rand(0, TAU),
        rotSpeed: rand(-0.32, 0.32),
        alpha: rand(0.34, 0.78),
        twinkle: rand(0, TAU),
        color: palette[Math.floor(Math.random() * palette.length)],
        branches: Math.random() > 0.25
      };
    }

    function countForArea() {
      return Math.round(clamp((W * H) / 17000, 42, 118));
    }

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = countForArea();
      if (flakes.length !== count) {
        flakes = [];
        for (var i = 0; i < count; i++) flakes.push(makeFlake(true));
      } else {
        flakes.forEach(function (f) { f.x = clamp(f.x, -20, W + 20); f.y = clamp(f.y, -20, H + 20); });
      }
      if (reduceMotion.matches) drawStatic();
    }

    function drawFlake(f, time) {
      var x = f.x + Math.sin(time * f.swaySpeed * TAU + f.phase) * f.sway;
      var y = f.y;
      if (y < -30 || y > H + 30) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = f.alpha * (0.76 + 0.24 * Math.sin(time * 0.9 + f.twinkle));
      ctx.fillStyle = f.color;
      ctx.strokeStyle = f.color;
      ctx.lineCap = 'round';

      if (f.type === 'dot') {
        // 柔光小圆点
        ctx.beginPath();
        ctx.arc(0, 0, f.size * 2.1, 0, TAU);
        ctx.globalAlpha *= 0.22;
        ctx.fill();
        ctx.globalAlpha /= 0.22;
        ctx.beginPath();
        ctx.arc(0, 0, f.size, 0, TAU);
        ctx.fill();
      } else {
        // 六角雪花：随机长短臂与分叉
        ctx.rotate(f.rot);
        ctx.lineWidth = Math.max(0.65, f.size * (f.type === 'crystal' ? 0.14 : 0.17));
        for (var i = 0; i < 6; i++) {
          var armLen = f.size * (f.type === 'star' && i % 2 ? 0.72 : 1);
          ctx.save();
          ctx.rotate(i * TAU / 6);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -armLen);
          if (f.branches && f.type === 'crystal') {
            var b1 = armLen * 0.52, b2 = armLen * 0.78, bl = armLen * 0.3;
            ctx.moveTo(0, -b1); ctx.lineTo(bl * 0.86, -b1 - bl * 0.62);
            ctx.moveTo(0, -b1); ctx.lineTo(-bl * 0.86, -b1 - bl * 0.62);
            ctx.moveTo(0, -b2); ctx.lineTo(bl * 0.6, -b2 - bl * 0.46);
            ctx.moveTo(0, -b2); ctx.lineTo(-bl * 0.6, -b2 - bl * 0.46);
          }
          ctx.stroke();
          ctx.restore();
        }
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(0.7, f.size * 0.16), 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawStatic() {
      ctx.clearRect(0, 0, W, H);
      flakes.forEach(function (f) { drawFlake(f, f.phase); });
    }

    function step(now) {
      if (!rafId) return;
      var dt = Math.min((now - lastTime) / 1000 || 0.016, 0.05);
      lastTime = now;
      var t = now / 1000;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.vy * dt;
        f.x += f.vx * dt;
        f.rot += f.rotSpeed * dt;
        if (f.y > H + 24 || f.x < -60 || f.x > W + 60) flakes[i] = makeFlake(false);
        drawFlake(f, t);
      }
      rafId = requestAnimationFrame(step);
    }

    function start() {
      if (rafId || reduceMotion.matches) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(step);
    }
    function stop() { if (rafId) cancelAnimationFrame(rafId); rafId = 0; }

    resize();
    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        resize();
        if (reduceMotion.matches) drawStatic();
      }, 160);
    });
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) stop();
      else if (!reduceMotion.matches) start(); else drawStatic();
    });
    if (typeof reduceMotion.addEventListener === 'function') {
      reduceMotion.addEventListener('change', function () {
        if (reduceMotion.matches) { stop(); drawStatic(); } else start();
      });
    }
    if (reduceMotion.matches) drawStatic(); else start();
    window.WinterSite = window.WinterSite || {};
    window.WinterSite.snowCount = function () { return flakes.length; };
    window.WinterSite.snowRunning = function () { return !!rafId; };
  }

  /* ---------------- 3. 滚动淡入 ---------------- */
  function initReveal() {
    var els = Array.prototype.slice.call(doc.querySelectorAll('[data-reveal]'));
    if (!els.length) return;
    if (!('IntersectionObserver' in window) || reduceMotion.matches) {
      els.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    root.classList.add('reveal-ready');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (el) { io.observe(el); });
  }

  function init() { initNav(); initReveal(); initSnow(); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})();
