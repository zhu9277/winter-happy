/* ============================================================
   冬至寄愿 · 互动脚本
   普通祝福：随机抽取（一轮内不重复，换轮也不连着重复）+ 饺子/汤圆装饰随机切换
   隐藏款：昵称 trim 后等于「呆鱼」触发，暖金背景 + 连续烟花 + 大量金雪 + 全屏游鱼
   ============================================================ */
(function () {
  'use strict';

  var doc = document;
  var body = doc.body;
  var stage = doc.getElementById('wishStage');
  var form = doc.getElementById('wishForm');
  var input = doc.getElementById('wishName');
  var inputWrap = doc.getElementById('wishInputWrap');
  var toast = doc.getElementById('toast');
  var toastText = doc.getElementById('toastText');
  if (!stage || !form || !input) return;

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var TAU = Math.PI * 2;
  var rand = function (a, b) { return a + Math.random() * (b - a); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ============================================================
     可修改配置：祝福文案 / 触发昵称 / 装饰主题
     {name} 会自动替换为输入的昵称
     ============================================================ */
  var SECRET_NAME = '呆鱼';
  var NORMAL_WISHES = [
    '祝{name}：冬至安康，长夜有暖，三餐有味；年年有余，岁岁无忧，所想皆如愿。',
    '祝{name}：冬至寒深，愿你身边有暖，心头有光，冬日皆安。',
    '祝{name}：冬至至长，愿你所求皆如愿，所行皆坦途，暖意常伴。',
    '祝{name}：一碗热汤，一宵好梦，愿你冬至喜乐，日日是好日。',
    '祝{name}：冬夜渐长，愿你被温柔以待，平安喜乐，万事顺遂。',
    '祝{name}：饺子暖胃，汤圆暖心，愿你冬至安康，福气满满。'
  ];
  var SECRET_WISH = '祝{name}：冬至安康，长夜有暖，三餐有味；年年有余，岁岁无忧，所想皆如愿。';
  var THEMES = [
    { key: 'dumpling', label: '饺子暖胃 · 北' },
    { key: 'tangyuan', label: '汤圆暖心 · 南' }
  ];

  /* ============================================================
     工具
     ============================================================ */
  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function normalizeName(value) {
    return String(value == null ? '' : value).replace(/^[\s\u3000]+|[\s\u3000]+$/g, '');
  }
  function shuffle(list) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = list[i]; list[i] = list[j]; list[j] = tmp;
    }
    return list;
  }
  function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }

  /* 随机抽取器：抽完一轮再洗牌，新一轮开头也避开上一张 */
  var wishBag = [], lastWish = -1, themeBag = [], lastTheme = -1;
  function drawFromBag(kind) {
    var bag = kind === 'wish' ? wishBag : themeBag;
    var last = kind === 'wish' ? lastWish : lastTheme;
    var size = kind === 'wish' ? NORMAL_WISHES.length : THEMES.length;
    if (!bag.length) {
      bag = shuffle(range(size));
      if (bag.length > 1 && bag[bag.length - 1] === last) {
        var tmp = bag[bag.length - 1]; bag[bag.length - 1] = bag[0]; bag[0] = tmp;
      }
    }
    var picked = bag.pop();
    if (kind === 'wish') { wishBag = bag; lastWish = picked; } else { themeBag = bag; lastTheme = picked; }
    return picked;
  }

  /* ============================================================
     提示条与表单状态
     ============================================================ */
  var toastTimer = 0, shakeTimer = 0;
  function showToast(msg) {
    toastText.textContent = msg;
    toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-show'); }, 3200);
  }
  function hideToast() { clearTimeout(toastTimer); toast.classList.remove('is-show'); }
  function rejectEmpty() {
    showToast('请先写下你的昵称，再生成冬至祝福');
    form.classList.remove('is-shaking');
    void form.offsetWidth;
    form.classList.add('is-shaking');
    inputWrap.classList.add('is-error');
    clearTimeout(shakeTimer);
    shakeTimer = setTimeout(function () {
      form.classList.remove('is-shaking');
      inputWrap.classList.remove('is-error');
    }, 3000);
    try { input.focus({ preventScroll: true }); } catch (err) { input.focus(); }
  }

  /* ============================================================
     普通祝福卡
     ============================================================ */
  var DECO_MARKUP =
    '<div class="normal-deco" aria-hidden="true">' +
      '<svg class="deco deco--dumpling" viewBox="0 0 180 130">' +
        '<defs><g id="decoDumpling">' +
          '<path d="M-38 6C-36-14-19-28 0-28 19-28 36-14 38 6 28 24 12 29-2 29-17 29-31 22-38 6Z" fill="#fff8ea" stroke="#d3ad7d" stroke-width="2.6"/>' +
          '<path d="M-31 5C-27-9-15-18 0-19 15-18 27-9 32 5 21-2 10-5 0-5-10-5-21-2-31 5Z" fill="#fffdf7"/>' +
          '<path d="M-29 6C-22-8-10-17 2-18 14-17 26-8 33 6" fill="none" stroke="#c79d6d" stroke-width="2.4" stroke-linecap="round"/>' +
          '<path d="M-19-11c2 4 3 8 3 12M-8-17c2 4 4 8 4 12M4-19c1 4 1 8 0 12M16-15c-1 5-3 8-5 12" fill="none" stroke="#c79d6d" stroke-width="2.2" stroke-linecap="round"/>' +
        '</g></defs>' +
        '<ellipse cx="90" cy="108" rx="62" ry="12" fill="#d9a97f" opacity=".28"/>' +
        '<ellipse cx="90" cy="94" rx="66" ry="21" fill="#ffffff" stroke="#c7deea" stroke-width="3"/>' +
        '<ellipse cx="90" cy="92" rx="52" ry="14" fill="#edf5f9"/>' +
        '<use href="#decoDumpling" transform="translate(60 84) rotate(-9) scale(.6)"/>' +
        '<use href="#decoDumpling" transform="translate(120 84) rotate(9) scale(.6)"/>' +
        '<use href="#decoDumpling" transform="translate(90 74) rotate(0) scale(.68)"/>' +
        '<use href="#decoDumpling" transform="translate(90 101) rotate(0) scale(.6)"/>' +
        '<g class="deco-steam" fill="none" stroke="#eeb389" stroke-width="3.4" stroke-linecap="round"><path d="M76 46c-5-8 5-12 0-21"/><path d="M92 40c-5-9 5-13 0-22"/><path d="M108 46c-5-8 5-12 0-21"/></g>' +
      '</svg>' +
      '<svg class="deco deco--tangyuan" viewBox="0 0 180 130">' +
        '<ellipse cx="90" cy="108" rx="56" ry="11" fill="#8aa9b8" opacity=".26"/>' +
        '<ellipse cx="90" cy="100" rx="38" ry="7" fill="#bad3df" opacity=".55"/>' +
        '<path d="M44 68C46 92 66 106 90 106 114 106 134 92 136 68Z" fill="#f7fbfd" stroke="#a9c9d9" stroke-width="3"/>' +
        '<path d="M47 76C66 88 114 88 133 76" fill="none" stroke="#7ca7bb" stroke-width="3.5" opacity=".75"/>' +
        '<ellipse cx="90" cy="68" rx="46" ry="13" fill="#f8dca6" stroke="#a9c9d9" stroke-width="3"/>' +
        '<circle cx="74" cy="66" r="11" fill="#fffaf0" stroke="#ead8bd" stroke-width="2"/>' +
        '<circle cx="94" cy="63" r="12" fill="#fffcf6" stroke="#ead8bd" stroke-width="2"/>' +
        '<circle cx="110" cy="68" r="10" fill="#fffaf0" stroke="#ead8bd" stroke-width="2"/>' +
        '<circle cx="86" cy="73" r="10" fill="#fffdf8" stroke="#ead8bd" stroke-width="2"/>' +
        '<g fill="#e2a03f"><circle cx="82" cy="68" r="1.8"/><circle cx="102" cy="74" r="1.7"/><circle cx="68" cy="73" r="1.5"/></g>' +
        '<g class="deco-steam" fill="none" stroke="#eeb389" stroke-width="3.4" stroke-linecap="round"><path d="M78 46c-5-8 5-12 0-21"/><path d="M94 40c-5-9 5-13 0-22"/><path d="M110 46c-5-8 5-12 0-21"/></g>' +
      '</svg>' +
    '</div>';

  var KICKER_FLAKE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8v18.4M4 7.4l16 9.2M20 7.4 4 16.6"/></svg>';

  function normalCardMarkup(name, wishIdx, themeIdx) {
    var theme = THEMES[themeIdx];
    var safeName = escapeHtml(name);
    var copy = NORMAL_WISHES[wishIdx].split('{name}').join('<span class="normal-name">' + safeName + '</span>');
    return '' +
      '<div class="wish-card-wrap wish-card-wrap--normal">' +
        '<span class="card-halo" aria-hidden="true"></span>' +
        '<div class="normal-motes" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
        '<article class="wish-card wish-card--normal theme-' + theme.key + '" role="group" aria-label="给' + safeName + '的冬至祝福卡">' +
          DECO_MARKUP +
          '<header class="normal-head">' +
            '<span class="normal-kicker">' + KICKER_FLAKE + '冬至 · 寄愿</span>' +
            '<span class="normal-theme"><i></i>' + escapeHtml(theme.label) + '</span>' +
          '</header>' +
          '<div class="normal-body"><p class="normal-copy">' + copy + '</p></div>' +
          '<footer class="normal-foot">' +
            '<span class="normal-from">来自冬至的问候</span>' +
            '<span class="normal-seal" aria-hidden="true">冬至</span>' +
          '</footer>' +
        '</article>' +
      '</div>';
  }

  /* ============================================================
     隐藏款卡片
     ============================================================ */
  var SPARK_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5c.9 5.6 3.4 8.1 9 9-5.6.9-8.1 3.4-9 9-.9-5.6-3.4-8.1-9-9 5.6-.9 8.1-3.4 9-9Z" fill="currentColor"/></svg>';
  var SECRET_LANTERN =
    '<svg viewBox="0 0 60 92" aria-hidden="true">' +
      '<line x1="30" y1="0" x2="30" y2="18" stroke="#f6cf88" stroke-width="1.8" opacity=".75"/>' +
      '<rect x="21" y="16" width="18" height="7" rx="3" fill="#e7b268"/>' +
      '<path class="lantern-body" d="M19 25C9 37 9 52 19 64 24 68 36 68 41 64 51 52 51 37 41 25Z"/>' +
      '<path d="M41 25C51 37 51 52 41 64 36 68 30 68 30 67 41 55 42 38 30 24Z" fill="rgba(110,45,18,.22)"/>' +
      '<path d="M26 26C21 38 21 52 26 63M34 26C39 38 39 52 34 63" stroke="#ffe4ae" stroke-width="1.5" fill="none" opacity=".62"/>' +
      '<path d="M30 35l4 6-4 6-4-6Z" fill="#fff0c4" opacity=".92"/>' +
      '<rect x="21" y="64" width="18" height="7" rx="3" fill="#e7b268"/>' +
      '<path d="M30 71v10M24 80c1.5 8 10.5 8 12 0M27 74l-2 9M33 74l2 9" stroke="#f08a56" stroke-width="2" stroke-linecap="round" fill="none"/>' +
    '</svg>';

  function fishMarkup(classes) {
    return '' +
      '<svg class="' + classes + '" viewBox="0 0 100 54" aria-hidden="true">' +
        '<path class="fish-tail" d="M34 27C24 16 12 7 3 10c5 8 8 13 11 17-3 4-6 9-11 17 9 3 21-6 31-17Z"/>' +
        '<path class="fish-fin" d="M52 13c5-8 15-9 19-7-3 6-6 10-8 13ZM54 41c5 8 14 9 18 7-3-6-6-9-8-12Z"/>' +
        '<path class="fish-body" d="M27 27C40 10 72 8 92 25c2 1.5 4 2 6 2-2 0-4 .5-6 2C72 46 40 44 27 27Z"/>' +
        '<path class="fish-gill" d="M45 18c4 5 4 13 0 18"/>' +
        '<circle class="fish-eye" cx="76" cy="24" r="3.2"/><circle class="fish-glint" cx="77" cy="23" r="1.1"/>' +
        '<path class="fish-scale" d="M54 22c3 3 3 7 0 10M63 20c3 4 3 10 0 14"/>' +
      '</svg>';
  }

  var CARD_STARS = [[9, 14, 3.5, 0], [18, 72, 3, 1.1], [27, 26, 2.5, 2.2], [73, 20, 3, .6], [82, 66, 3.5, 1.7], [91, 36, 3, 2.6], [64, 82, 2.5, 1.2], [36, 88, 2.5, 2], [14, 46, 2.5, 2.9], [86, 84, 2.5, .4]];
  var CARD_FLAKES = [[5, 22, 24, 7.6, 0], [11, 58, 18, 6.8, -1.5], [15, 83, 20, 8.2, -3], [25, 12, 14, 6.2, -2.2], [72, 6, 15, 7, -.8], [81, 20, 24, 8.4, -2.6], [89, 55, 18, 7.2, -4], [86, 82, 20, 6.6, -1.2]];

  function secretSkyMarkup() {
    var html = '<div class="secret-sky" aria-hidden="true">';
    CARD_STARS.forEach(function (s) {
      html += '<i class="secret-star" style="left:' + s[0] + '%;top:' + s[1] + '%;--s:' + s[2] + 'px;--d:' + s[3] + 's"></i>';
    });
    CARD_FLAKES.forEach(function (f) {
      html += '<svg class="secret-flake" viewBox="0 0 24 24" style="left:' + f[0] + '%;top:' + f[1] + '%;width:' + f[2] + 'px;height:' + f[2] + 'px;--dur:' + f[3] + 's;--delay:' + f[4] + 's"><use href="#i-flake"/></svg>';
    });
    return html + '</div>';
  }

  function secretCardMarkup() {
    var safeSecretName = escapeHtml(SECRET_NAME);
    // 以分号为界拆成两段独立平衡换行的块，避免窄屏末行只剩一两个字
    var copySegs = escapeHtml(SECRET_WISH)
      .split('{name}').join('<span class="secret-name">' + safeSecretName + '</span>')
      .split('；');
    var copy = '<span class="secret-seg">' + copySegs[0] + '；</span><span class="secret-seg">' + copySegs[1] + '</span>';
    return '' +
      '<div class="wish-card-wrap wish-card-wrap--secret">' +
        '<span class="card-halo" aria-hidden="true"></span>' +
        '<article class="wish-card wish-card--secret" role="group" aria-label="' + safeSecretName + '的专属隐藏冬至祝福卡">' +
          secretSkyMarkup() +
          '<span class="secret-lantern secret-lantern--left" aria-hidden="true">' + SECRET_LANTERN + '</span>' +
          '<span class="secret-lantern secret-lantern--right" aria-hidden="true">' + SECRET_LANTERN + '</span>' +
          '<header class="secret-head">' +
            '<span class="secret-badge">' + SPARK_ICON + '隐藏款 · 冬至限定' + SPARK_ICON + '</span>' +
          '</header>' +
          '<p class="secret-copy">' + copy + '</p>' +
          '<div class="secret-rule" aria-hidden="true"><span></span><svg viewBox="0 0 24 24"><use href="#i-flake"/></svg><span></span></div>' +
          '<footer class="secret-foot">' +
            fishMarkup('secret-fish secret-fish--left') +
            '<div class="secret-foot__text"><span>长夜有鱼，岁岁有暖</span><small>专属隐藏祝福 · 只此一张</small></div>' +
            fishMarkup('secret-fish secret-fish--right') +
          '</footer>' +
          '<button class="secret-dismiss" type="button" data-dismiss-secret aria-pressed="true">' + SPARK_ICON + '<span data-dismiss-label>收起金光，留住祝福</span></button>' +
        '</article>' +
      '</div>';
  }

  /* ============================================================
     全屏特效 A：金色烟花
     ============================================================ */
  var Fireworks = (function () {
    var canvas = doc.getElementById('fireworksCanvas');
    if (!canvas) return { start: function () {}, stop: function () {}, resize: function () {}, count: function () { return 0; } };
    var ctx = canvas.getContext('2d');
    var active = false, raf = 0, W = 0, H = 0, last = 0, nextLaunch = 0;
    var rockets = [], sparks = [];
    var COLORS = ['#ffd978', '#ffbe55', '#ffe7ad', '#ff9f52', '#fff3d0', '#f6c35f'];

    function resize() {
      W = window.innerWidth; H = window.innerHeight;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function launch() {
      var tx = rand(W * 0.1, W * 0.9), ty = rand(H * 0.13, H * 0.46);
      var sx = clamp(tx + rand(-90, 90), W * 0.06, W * 0.94), sy = H + 12;
      var dur = rand(0.72, 1.02), g = 26;
      rockets.push({
        sx: sx, sy: sy, x: sx, y: sy, px: sx, py: sy,
        vx: (tx - sx) / dur, vy: (ty - sy - 0.5 * g * dur * dur) / dur, g: g,
        t: 0, dur: dur, color: COLORS[(Math.random() * COLORS.length) | 0]
      });
    }
    function explode(x, y, baseColor) {
      if (sparks.length > 1250) return;
      var kind = Math.random();
      var ring = kind > 0.66;
      var willow = kind < 0.2;
      var count = Math.round(rand(54, 78) * (W < 600 ? 0.72 : 1));
      var scale = clamp(Math.min(W, H) / 900, 0.62, 1.18);
      var palette = [baseColor, COLORS[(Math.random() * COLORS.length) | 0], '#fff2cc'];
      palette.push(COLORS[(Math.random() * COLORS.length) | 0]);
      for (var i = 0; i < count; i++) {
        var ang = (i / count) * TAU + rand(-0.07, 0.07);
        var speed;
        if (ring) speed = (i % 2 ? rand(62, 96) : rand(158, 206)) * scale;
        else if (willow) speed = rand(96, 218) * scale;
        else speed = rand(74, 228) * scale * (0.55 + 0.45 * Math.random());
        var life = willow ? rand(1.8, 2.5) : rand(1.05, 1.65);
        sparks.push({
          x: x, y: y, px: x, py: y,
          vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed,
          life: life, max: life, color: palette[i % palette.length], size: rand(1.3, 2.4),
          gravity: willow ? 108 : 62, drag: willow ? 1.15 : 1.95, flick: rand(0, TAU)
        });
      }
    }

    function frame(now) {
      if (!active) return;
      var dt = Math.min((now - last) / 1000 || 0.016, 0.05);
      last = now;
      if (now >= nextLaunch) {
        launch();
        if (Math.random() < 0.24) launch();
        nextLaunch = now + rand(280, 600);
      }
      // 用逐帧擦除制造拖尾，再叠加发光粒子
      var fade = 1 - Math.pow(1 - 0.15, dt * 60);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,' + fade.toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';

      var i, r, s;
      for (i = rockets.length - 1; i >= 0; i--) {
        r = rockets[i];
        r.t += dt;
        r.px = r.x; r.py = r.y;
        r.x = r.sx + r.vx * r.t;
        r.y = r.sy + r.vy * r.t + 0.5 * r.g * r.t * r.t;
        ctx.globalAlpha = 0.88;
        ctx.strokeStyle = '#fff0c2';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(r.px, r.py); ctx.lineTo(r.x, r.y); ctx.stroke();
        if (r.t >= r.dur) {
          explode(r.x, r.y, r.color);
          rockets.splice(i, 1);
        }
      }
      for (i = sparks.length - 1; i >= 0; i--) {
        s = sparks[i];
        s.life -= dt;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        s.px = s.x; s.py = s.y;
        var damp = Math.exp(-s.drag * dt);
        s.vx *= damp;
        s.vy = s.vy * damp + s.gravity * dt;
        s.x += s.vx * dt; s.y += s.vy * dt;
        var a = s.life / s.max;
        ctx.globalAlpha = Math.max(0, a * (0.72 + 0.28 * Math.sin(s.flick + s.life * 24)));
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size;
        ctx.beginPath(); ctx.moveTo(s.px, s.py); ctx.lineTo(s.x, s.y); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (active) return;
      active = true;
      resize();
      rockets = []; sparks = [];
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      resize();
      last = performance.now();
      nextLaunch = last + 80;
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      active = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0; rockets = []; sparks = [];
      if (ctx) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); resize(); resize(); }
    }
    return { start: start, stop: stop, resize: function () { if (active) { resize(); } }, count: function () { return sparks.length + rockets.length; } };
  })();

  /* ============================================================
     全屏特效 B：大量金色雪花
     ============================================================ */
  var GoldSnow = (function () {
    var canvas = doc.getElementById('goldSnowCanvas');
    if (!canvas) return { start: function () {}, stop: function () {}, resize: function () {}, count: function () { return 0; } };
    var ctx = canvas.getContext('2d');
    var active = false, raf = 0, W = 0, H = 0, last = 0, flakes = [];
    var COLORS = ['#ffe7ad', '#ffd073', '#ffc45a', '#fff0c8', '#f8b84e'];
    var dpr = 1;

    function desiredCount() { return Math.round(clamp((W * H) / 8500, 62, 165)); }
    function makeFlake(initial) {
      var roll = Math.random();
      var type = roll < 0.6 ? 'flake' : (roll < 0.82 ? 'star' : 'dot');
      var scale = clamp(Math.min(W, H) / 800, 0.78, 1.2);
      var size = type === 'dot' ? rand(1.8, 4) * scale : (type === 'star' ? rand(4, 9) * scale : rand(6.5, 14.5) * scale);
      return {
        type: type, size: size, x: rand(0, W), y: initial ? rand(-H * 0.12, H) : rand(-60, -12),
        vx: rand(-12, 14), vy: rand(24, 62) * (type === 'dot' ? 1.1 : 1),
        sway: rand(16, 46), swf: rand(0.22, 0.6), phase: rand(0, TAU),
        rot: rand(0, TAU), rotSp: rand(-0.85, 0.85), alpha: rand(0.5, 0.92),
        color: COLORS[(Math.random() * COLORS.length) | 0], pulse: rand(0, TAU)
      };
    }
    function resizeCanvas() {
      W = window.innerWidth; H = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function resize() {
      resizeCanvas();
      var n = desiredCount();
      if (flakes.length !== n) {
        flakes = [];
        for (var i = 0; i < n; i++) flakes.push(makeFlake(true));
      } else {
        flakes.forEach(function (f) { f.x = clamp(f.x, 0, W); f.y = clamp(f.y, -20, H + 20); });
      }
    }
    function traceFlake(ctx, size) {
      ctx.beginPath();
      for (var i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate(i * TAU / 6);
        ctx.moveTo(0, 0); ctx.lineTo(0, -size);
        ctx.moveTo(0, -size * 0.55); ctx.lineTo(size * 0.24, -size * 0.78);
        ctx.moveTo(0, -size * 0.55); ctx.lineTo(-size * 0.24, -size * 0.78);
        ctx.moveTo(0, -size * 0.82); ctx.lineTo(size * 0.16, -size * 0.98);
        ctx.moveTo(0, -size * 0.82); ctx.lineTo(-size * 0.16, -size * 0.98);
        ctx.restore();
      }
    }
    function drawStar(ctx, r) {
      ctx.beginPath();
      for (var i = 0; i < 8; i++) {
        var rad = (i % 2 === 0) ? r : r * 0.3;
        var ang = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath();
    }
    function drawFlake(f, t) {
      var x = f.x + Math.sin(t * f.swf * TAU + f.phase) * f.sway;
      var y = f.y;
      if (x < -40 || x > W + 40 || y < -40 || y > H + 40) return;
      var a = f.alpha * (0.74 + 0.26 * Math.sin(t * 1.7 + f.pulse));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(f.rot);
      ctx.fillStyle = f.color;
      ctx.strokeStyle = f.color;
      ctx.lineCap = 'round';
      if (f.type === 'dot') {
        ctx.globalAlpha = a * 0.18;
        ctx.beginPath(); ctx.arc(0, 0, f.size * 3.2, 0, TAU); ctx.fill();
        ctx.globalAlpha = a;
        ctx.beginPath(); ctx.arc(0, 0, f.size, 0, TAU); ctx.fill();
      } else if (f.type === 'star') {
        ctx.globalAlpha = a * 0.16;
        drawStar(ctx, f.size * 1.7); ctx.fill();
        ctx.globalAlpha = a;
        drawStar(ctx, f.size); ctx.fill();
      } else {
        traceFlake(ctx, f.size);
        ctx.globalAlpha = a * 0.16;
        ctx.lineWidth = f.size * 0.38;
        ctx.stroke();
        ctx.globalAlpha = a;
        ctx.lineWidth = Math.max(1, f.size * 0.105);
        ctx.stroke();
      }
      ctx.restore();
    }
    function frame(now) {
      if (!active) return;
      var dt = Math.min((now - last) / 1000 || 0.016, 0.05);
      last = now;
      var t = now / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.vy * dt;
        f.x += f.vx * dt;
        f.rot += f.rotSp * dt;
        if (f.y > H + 34) flakes[i] = makeFlake(false);
        else if (f.x < -50) f.x = W + 40; else if (f.x > W + 50) f.x = -40;
        drawFlake(flakes[i], t);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }
    function start() {
      if (active) return;
      active = true;
      resize();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      resize();
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      active = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0; flakes = [];
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    return { start: start, stop: stop, resize: function () { if (active) resize(); }, count: function () { return flakes.length; }, active: function () { return active; } };
  })();

  /* ============================================================
     全屏特效 C：多条小鱼在整个屏幕游动
     ============================================================ */
  var FishSwarm = (function () {
    var layer = doc.getElementById('fishLayer');
    if (!layer) return { start: function () {}, stop: function () {}, reset: function () {}, count: function () { return 0; } };
    var active = false, raf = 0, last = 0, W = 0, H = 0, fishes = [], clearTimer = 0;
    var TONES = ['a', 'b', 'c', 'd'];

    function spawn() {
      W = window.innerWidth; H = window.innerHeight;
      var count = W < 520 ? 5 : (W < 900 ? 7 : 9);
      layer.innerHTML = '';
      fishes = [];
      for (var i = 0; i < count; i++) {
        var dir = Math.random() < 0.5 ? 1 : -1;
        var lane = (i + 0.5) / count;
        var amp = rand(22, 54) * clamp(H / 900, 0.72, 1.2);
        var baseY = (0.12 + lane * 0.76) * H + rand(-0.03, 0.03) * H;
        baseY = clamp(baseY, 78 + amp, Math.max(78 + amp, H - 56 - amp));
        var size = (W < 600 ? 0.64 : 0.8) + rand(0, 0.4);
        if (W < 380) size *= 0.86;
        var el = doc.createElement('div');
        el.innerHTML = fishMarkup('gold-fish fish-tone-' + TONES[i % TONES.length]);
        var svg = el.firstElementChild;
        svg.querySelector('.fish-tail').style.animationDelay = (-Math.random() * 0.6).toFixed(2) + 's';
        layer.appendChild(svg);
        fishes.push({
          el: svg, dir: dir, size: size, speed: rand(34, 66) * (W < 600 ? 0.8 : 1),
          baseY: baseY, amp: amp, freq: rand(0.035, 0.085), phase: rand(0, TAU),
          x: dir > 0 ? rand(-W * 0.4, W * 0.95) : rand(W * 0.05, W * 1.4)
        });
      }
    }

    function frame(now) {
      if (!active) return;
      var dt = Math.min((now - last) / 1000 || 0.016, 0.05);
      last = now;
      var t = now / 1000;
      for (var i = 0; i < fishes.length; i++) {
        var f = fishes[i];
        f.x += f.dir * f.speed * dt;
        if (f.dir > 0 && f.x > W + 40) f.x = -170;
        if (f.dir < 0 && f.x < -170) f.x = W + 40;
        var arg = t * TAU * f.freq + f.phase;
        var cy = f.baseY + Math.sin(arg) * f.amp + Math.sin(arg * 2.3 + 1.1) * f.amp * 0.18;
        var dy = f.amp * TAU * f.freq * Math.cos(arg) + f.amp * 0.18 * TAU * f.freq * 2.3 * Math.cos(arg * 2.3 + 1.1);
        var tilt = Math.atan2(dy, f.speed);
        var rot = (f.dir > 0 ? tilt : -tilt) * 0.72 * 180 / Math.PI;
        f.el.style.transform = 'translate3d(' + f.x.toFixed(1) + 'px,' + (cy - 30 * f.size).toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg) scale(' + f.size.toFixed(3) + ') scaleX(' + f.dir + ')';
      }
      raf = requestAnimationFrame(frame);
    }

    function start() {
      clearTimeout(clearTimer);
      if (active) return;
      active = true;
      spawn();
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      active = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      clearTimeout(clearTimer);
      clearTimer = setTimeout(function () { if (!active) { layer.innerHTML = ''; fishes = []; } }, 900);
    }
    function reset() { if (active) { spawn(); last = performance.now(); } }
    return { start: start, stop: stop, reset: reset, count: function () { return fishes.length; } };
  })();

  /* ============================================================
     隐藏款总控
     ============================================================ */
  var fxActive = false;
  function startFx() {
    if (fxActive) return;
    fxActive = true;
    if (reduceMotion.matches) return;   // 减少动态效果：保留暖金背景与卡片，不启动粒子
    Fireworks.start();
    GoldSnow.start();
    FishSwarm.start();
  }
  function stopFx() {
    fxActive = false;
    Fireworks.stop();
    GoldSnow.stop();
    FishSwarm.stop();
  }
  function syncDismiss() {
    var btn = stage.querySelector('[data-dismiss-secret]');
    if (!btn) return;
    var on = body.classList.contains('is-secret');
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    var label = btn.querySelector('[data-dismiss-label]');
    if (label) label.textContent = on ? '收起金光，留住祝福' : '再放一场金色烟花';
  }

  var scrollTimer = 0;
  function bringCardIntoView() {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(function () {
      var card = stage.querySelector('.wish-card');
      if (!card) return;
      var r = card.getBoundingClientRect();
      var vh = window.innerHeight || doc.documentElement.clientHeight;
      if (r.bottom > vh - 14) {
        var target = Math.max(0, window.scrollY + r.top - 88);
        try { window.scrollTo({ top: target, behavior: reduceMotion.matches ? 'auto' : 'smooth' }); }
        catch (err) { window.scrollTo(0, target); }
      }
    }, 80);
  }

  function showNormal(name) {
    if (fxActive) stopFx();
    body.classList.remove('is-secret');
    var wishIdx = drawFromBag('wish');
    var themeIdx = drawFromBag('theme');
    stage.innerHTML = normalCardMarkup(name, wishIdx, themeIdx);
    bringCardIntoView();
  }

  function showSecret() {
    if (fxActive) stopFx();
    body.classList.remove('is-secret');
    stage.innerHTML = secretCardMarkup();
    body.classList.add('is-secret');
    startFx();
    syncDismiss();
    bringCardIntoView();
  }

  /* ============================================================
     事件绑定
     ============================================================ */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = normalizeName(input.value);
    if (!name) {
      input.value = '';
      rejectEmpty();
      return;
    }
    clearTimeout(shakeTimer);
    form.classList.remove('is-shaking');
    inputWrap.classList.remove('is-error');
    hideToast();
    input.value = name;
    input.blur();
    if (name === SECRET_NAME) showSecret();
    else showNormal(name);
  });
  input.addEventListener('input', function () {
    inputWrap.classList.remove('is-error');
    form.classList.remove('is-shaking');
  });

  stage.addEventListener('click', function (e) {
    var target = e.target;
    var btn = target && target.closest ? target.closest('[data-dismiss-secret]') : null;
    if (!btn || !stage.contains(btn)) return;
    if (body.classList.contains('is-secret')) {
      body.classList.remove('is-secret');
      stopFx();
    } else {
      body.classList.add('is-secret');
      startFx();
    }
    syncDismiss();
  });

  doc.addEventListener('keydown', function (e) {
    if ((e.key === 'Escape' || e.key === 'Esc') && body.classList.contains('is-secret')) {
      body.classList.remove('is-secret');
      stopFx();
      syncDismiss();
    }
  });

  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    if (!fxActive || reduceMotion.matches) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (!fxActive) return;
      Fireworks.resize();
      GoldSnow.resize();
      FishSwarm.reset();
    }, 180);
  });

  window.WinterWish = {
    state: function () {
      return {
        secret: body.classList.contains('is-secret'),
        fx: fxActive,
        fish: FishSwarm.count(),
        sparks: Fireworks.count(),
        gold: GoldSnow.count()
      };
    },
    particles: function () {
      return { fish: FishSwarm.count(), sparks: Fireworks.count(), gold: GoldSnow.count() };
    }
  };
})();
