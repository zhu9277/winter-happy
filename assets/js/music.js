/* ============================================================
   冬至 · 古风背景音乐（Web Audio 实时合成，无需音频文件）
   曲调：D 宫五声音阶，古筝式拨弦 + 柔和长音铺底 + 轻混响
   修改提示：BARS 是和弦进行与旋律，BEAT 控制速度
   ============================================================ */
(function () {
  'use strict';

  var doc = document;
  var STORAGE_KEY = 'winter-solstice-music';
  var BEAT = 60 / 62;          // 速度：每分钟 62 拍，越慢越舒缓
  var MASTER_LEVEL = 0.86;
  var buttons = Array.prototype.slice.call(doc.querySelectorAll('[data-music-toggle]'));
  if (!buttons.length) return;

  var ctx = null, master = null, dry = null, convolver = null, wet = null, pluckBus = null, padBus = null;
  var wantOn = false;          // 用户是否希望播放
  var running = false;         // 调度器是否正在运行
  var timer = null;
  var barIndex = 0;
  var nextBarTime = 0;

  /* ---------- 乐谱：D 宫五声（D E F# A B） ---------- */
  var D4 = 62, E4 = 64, Fs4 = 66, A4 = 69, B4 = 71;
  var D5 = 74, E5 = 76, Fs5 = 78, A5 = 81, B5 = 83;
  var CH_D = [50, 57, 66], CH_B = [47, 54, 62], CH_A = [45, 52, 64];

  // 每小节 4 拍，[音高, 拍数]；音高 0 表示休止
  var BARS = [
    { chord: CH_D, notes: [[Fs5, 1.5], [A5, .5], [Fs5, .5], [E5, .5], [D5, 1]] },
    { chord: CH_B, notes: [[E5, .5], [D5, .5], [B4, 1.5], [A4, 1.5]] },
    { chord: CH_D, notes: [[B4, .5], [D5, .5], [E5, 1], [Fs5, 1], [E5, 1]] },
    { chord: CH_A, notes: [[D5, .5], [B4, .5], [A4, 1.5], [Fs4, .5], [A4, 1]] },
    { chord: CH_D, notes: [[D5, .5], [E5, .5], [Fs5, 1], [A5, 1.5], [Fs5, .5]] },
    { chord: CH_B, notes: [[E5, .5], [D5, .5], [B4, 1], [A4, 1], [0, 1]] },
    { chord: CH_A, notes: [[B4, .5], [D5, .5], [E5, .5], [Fs5, .5], [E5, 1], [D5, 1]] },
    { chord: CH_D, notes: [[A4, .5], [Fs4, .5], [E4, 1], [D4, 2]] },
    { chord: CH_D, notes: [[A5, 1.5], [Fs5, .5], [E5, .5], [D5, .5], [E5, 1]] },
    { chord: CH_B, notes: [[Fs5, .5], [E5, .5], [D5, 1], [B4, 1.5], [A4, .5]] },
    { chord: CH_D, notes: [[B4, 1], [D5, .5], [E5, .5], [Fs5, 1], [E5, .5], [D5, .5]] },
    { chord: CH_A, notes: [[E5, .5], [D5, .5], [B4, 1.5], [A4, 1.5]] },
    { chord: CH_D, notes: [[D5, .5], [E5, .5], [Fs5, .5], [A5, .5], [B5, 1], [A5, 1]] },
    { chord: CH_B, notes: [[Fs5, .5], [E5, .5], [D5, 1], [E5, .5], [D5, .5], [B4, 1]] },
    { chord: CH_A, notes: [[A4, .5], [B4, .5], [D5, .5], [E5, .5], [Fs5, 1], [E5, 1]] },
    { chord: CH_D, notes: [[D5, .5], [B4, .5], [A4, .5], [Fs4, .5], [D4, 2]] }
  ];
  var PENTA = [50, 52, 54, 57, 59, 62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90];
  var rand = function (a, b) { return a + Math.random() * (b - a); };
  var midiToFreq = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };

  /* ---------- 初始化音频节点 ---------- */
  function buildGraph() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();

    master = ctx.createGain();
    master.gain.value = 0.0001;

    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 18;
    comp.ratio.value = 2.5;
    comp.attack.value = 0.02;
    comp.release.value = 0.35;
    master.connect(comp);
    comp.connect(ctx.destination);

    dry = ctx.createGain(); dry.gain.value = 0.9; dry.connect(master);

    // 用衰减噪声合成一段轻柔的混响脉冲
    var seconds = 2.8, rate = ctx.sampleRate, len = Math.floor(rate * seconds);
    var impulse = ctx.createBuffer(2, len, rate);
    for (var ch = 0; ch < 2; ch++) {
      var data = impulse.getChannelData(ch);
      for (var i = 0; i < len; i++) {
        var fade = Math.pow(1 - i / len, 2.6);
        var attack = i < rate * 0.012 ? i / (rate * 0.012) : 1;
        data[i] = (Math.random() * 2 - 1) * fade * attack;
      }
    }
    convolver = ctx.createConvolver();
    convolver.buffer = impulse;
    var wetTone = ctx.createBiquadFilter();
    wetTone.type = 'lowpass';
    wetTone.frequency.value = 2400;
    wet = ctx.createGain(); wet.gain.value = 0.32;
    convolver.connect(wetTone); wetTone.connect(wet); wet.connect(master);

    pluckBus = ctx.createGain(); pluckBus.gain.value = 1;
    pluckBus.connect(dry); pluckBus.connect(convolver);

    padBus = ctx.createGain(); padBus.gain.value = 1;
    padBus.connect(dry); padBus.connect(convolver);

    ctx.onstatechange = function () { syncUI(); };
    return true;
  }

  /* ---------- 音色 ---------- */
  function pluck(t, midi, beats, vel) {
    var freq = midiToFreq(midi);
    var dur = Math.min(4.4, Math.max(1.7, beats * BEAT + 1.5));
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vel, t + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    var tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.Q.value = 0.7;
    tone.frequency.setValueAtTime(Math.min(5200, 2400 + freq * 2.2), t);
    tone.frequency.exponentialRampToValueAtTime(Math.max(650, freq * 1.6), t + dur * 0.85);

    var o1 = ctx.createOscillator(); o1.type = 'triangle'; o1.frequency.value = freq;
    var o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 2.003;
    var o2g = ctx.createGain(); o2g.gain.value = 0.2;
    // 极轻的基音下方泛音，让拨弦更温润
    var o3 = ctx.createOscillator(); o3.type = 'sine'; o3.frequency.value = freq * 0.5;
    var o3g = ctx.createGain(); o3g.gain.value = 0.1;

    o1.connect(tone); o2.connect(o2g); o2g.connect(tone); o3.connect(o3g); o3g.connect(tone);
    tone.connect(gain); gain.connect(pluckBus);
    [o1, o2, o3].forEach(function (o) { o.start(t); o.stop(t + dur + 0.06); });
  }

  function pad(t, chord) {
    var dur = 4 * BEAT;
    chord.forEach(function (m, i) {
      var o = ctx.createOscillator();
      o.type = i === 0 ? 'sine' : 'triangle';
      o.frequency.value = midiToFreq(m);
      if (i > 0) o.detune.value = i === 1 ? 3 : -3;
      var g = ctx.createGain();
      var peak = i === 0 ? 0.05 : 0.021;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 1.5);
      g.gain.setValueAtTime(peak, t + dur);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 2.6);
      var f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = i === 0 ? 420 : 1000;
      o.connect(f); f.connect(g); g.connect(padBus);
      o.start(t); o.stop(t + dur + 2.7);
    });
  }

  function upperNeighbour(midi) {
    for (var i = 0; i < PENTA.length; i++) if (PENTA[i] > midi) return PENTA[i];
    return midi + 3;
  }

  /* ---------- 编曲调度 ---------- */
  function scheduleBar(index, startTime) {
    var bar = BARS[index];
    var t = startTime;
    pad(startTime, bar.chord);

    bar.notes.forEach(function (pair) {
      var midi = pair[0], beats = pair[1];
      var durBeats = beats * BEAT;
      if (midi) {
        var vel = rand(0.18, 0.24) * (beats >= 1.5 ? 1.06 : 1);
        var when = t + rand(-0.012, 0.012);
        // 长音前偶尔加一个轻巧的上方倚音，像古筝的滑音
        if (beats >= 1 && Math.random() < 0.38) {
          pluck(Math.max(ctx.currentTime, when - 0.085), upperNeighbour(midi), 0.2, vel * 0.34);
        }
        pluck(Math.max(ctx.currentTime, when), midi, beats, vel);
      }
      t += durBeats;
    });
  }

  function tick() {
    if (!running || !ctx || ctx.state !== 'running') return;
    while (nextBarTime < ctx.currentTime + 2.2) {
      scheduleBar(barIndex, nextBarTime);
      nextBarTime += 4 * BEAT;
      barIndex = (barIndex + 1) % BARS.length;
    }
  }

  function beginPlayback() {
    if (!ctx || running) return;
    running = true;
    var now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
    master.gain.linearRampToValueAtTime(MASTER_LEVEL, now + 1.1);
    barIndex = 0;
    nextBarTime = now + 0.22;
    clearInterval(timer);
    tick();
    timer = setInterval(tick, 240);
  }

  function stopPlayback() {
    if (!running && !ctx) return;
    running = false;
    clearInterval(timer);
    timer = null;
    if (ctx) {
      var now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
      master.gain.linearRampToValueAtTime(0.0001, now + 0.5);
    }
  }

  function ensureContext() {
    if (ctx) return true;
    try { return buildGraph(); } catch (err) { ctx = null; return false; }
  }

  function resumeContext() {
    if (!ensureContext()) return Promise.reject(new Error('AudioContext unavailable'));
    if (ctx.state === 'running') return Promise.resolve();
    try { return ctx.resume(); } catch (err) { return Promise.reject(err); }
  }

  /* ---------- 状态与界面 ---------- */
  function currentState() {
    if (!wantOn) return 'off';
    return (ctx && running && ctx.state === 'running') ? 'playing' : 'pending';
  }

  var LABELS = {
    off: ['听见冬至', '点击播放 · 古风轻音', '开启古风背景音乐'],
    pending: ['冬音待续', '轻触页面 · 继续播放', '继续播放古风背景音乐'],
    playing: ['冬音轻奏', '点击暂停 · 古风轻音', '暂停古风背景音乐']
  };

  function syncUI() {
    var state = currentState();
    var text = LABELS[state];
    buttons.forEach(function (btn) {
      btn.classList.toggle('is-on', state !== 'off');
      btn.classList.toggle('is-playing', state === 'playing');
      btn.setAttribute('aria-pressed', state !== 'off' ? 'true' : 'false');
      btn.setAttribute('aria-label', text[2]);
      btn.setAttribute('title', text[2]);
      var l = btn.querySelector('[data-music-label]');
      var s = btn.querySelector('[data-music-sub]');
      if (l) l.textContent = text[0];
      if (s) s.textContent = text[1];
    });
  }

  function turnOn() {
    wantOn = true;
    save(true);
    resumeContext().then(function () {
      if (wantOn) beginPlayback();
      syncUI();
    }).catch(function () { syncUI(); });
    syncUI();
  }

  function turnOff() {
    wantOn = false;
    save(false);
    stopPlayback();
    syncUI();
  }

  function save(on) {
    try { localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off'); } catch (err) {}
  }

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (wantOn) turnOff(); else turnOn();
    });
  });

  // 页面切换后：记住上次的选择；若浏览器暂未放行自动播放，轻触页面任意处即可续上
  var saved = false;
  try { saved = localStorage.getItem(STORAGE_KEY) === 'on'; } catch (err) {}
  if (saved) {
    wantOn = true;
    resumeContext().then(function () {
      if (wantOn) beginPlayback();
      syncUI();
    }).catch(function () {});
    var unlock = function () {
      if (!wantOn || running) return;
      resumeContext().then(function () {
        if (wantOn) beginPlayback();
        syncUI();
      }).catch(function () {});
    };
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
      window.addEventListener(ev, unlock, { passive: true });
    });
  }
  doc.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (doc.hidden) {
      if (ctx.state === 'running') ctx.suspend().catch(function () {});
    } else if (wantOn && running) {
      ctx.resume().then(function () { syncUI(); }).catch(function () {});
    }
  });
  syncUI();

  window.WinterMusic = {
    toggle: function () { if (wantOn) turnOff(); else turnOn(); },
    state: function () {
      return { ui: currentState(), wantOn: wantOn, running: running, context: ctx ? ctx.state : 'none', bar: barIndex };
    }
  };
})();
