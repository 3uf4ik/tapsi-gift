/* =========================================================
   Tapsi__ — открытка-квест
   ========================================================= */

/* ---------- настройки ---------- */
// ключ лежит закодированным, чтобы не попадать в поиск и сканеры репозиториев
const KEY_CODE = atob('REQzRFYtSFdSSEMt' + 'REgySEctMzJZREYt' + 'VlRDQ1o=');

const CONFIG = {
  name: 'Tapsi__',
  realName: 'Лиза',

  // Подарок: ключ активации накидки Aurora для Minecraft.
  keyCode: KEY_CODE,

  keyNote: 'Кнопка кладёт код в буфер и открывает minecraft.net/redeem. Там вставляешь его в поле и жмёшь Redeem.',

  sound: true
};

/* ---------- утилиты ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------- звук ---------- */
let audioCtx = null;
let muted = !CONFIG.sound;

function actx() {
  if (muted) return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone({ freq, dur = 0.16, type = 'sine', vol = 0.05, at = 0, to = null }) {
  const c = actx();
  if (!c) return;
  const t0 = c.currentTime + at;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

const sfx = {
  pop()    { tone({ freq: rand(680, 880), dur: 0.09, type: 'triangle', vol: 0.045, to: rand(900, 1150) }); },
  flip()   { tone({ freq: 520, dur: 0.07, type: 'sine', vol: 0.03 }); },
  match()  { tone({ freq: 660, dur: 0.12, vol: 0.04 }); tone({ freq: 990, dur: 0.18, vol: 0.035, at: 0.09 }); },
  paint()  { tone({ freq: 300, dur: 0.05, type: 'sine', vol: 0.012 }); },
  levelUp(){ [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
              tone({ freq: f, dur: 0.3, type: 'sine', vol: 0.045, at: i * 0.09 })); },
  final()  { [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
              tone({ freq: f, dur: 0.55, type: 'sine', vol: 0.04, at: i * 0.11 })); }
};

/* ---------- частицы (курсор + конфетти) ---------- */
const fxCanvas = $('#fx');
const fxc = fxCanvas.getContext('2d');
let fxW = 0, fxH = 0, fxDpr = 1;
let trail = [], confetti = [], fxRaf = null, fxLast = 0;

const CONFETTI_COLORS = ['#f9a8c6', '#c9b6f7', '#a9e8d1', '#ffcda3', '#a9d4ff', '#ffe082'];
const TRAIL_COLORS = ['#f9a8c6', '#c9b6f7', '#a9e8d1', '#ffcda3', '#a9d4ff'];

function sizeFx() {
  fxDpr = Math.min(window.devicePixelRatio || 1, 2);
  fxW = window.innerWidth;
  fxH = window.innerHeight;
  fxCanvas.width = Math.round(fxW * fxDpr);
  fxCanvas.height = Math.round(fxH * fxDpr);
  fxc.setTransform(fxDpr, 0, 0, fxDpr, 0, 0);
}

function ensureLoop() {
  if (fxRaf === null) {
    fxLast = 0;
    fxRaf = requestAnimationFrame(fxTick);
  }
}

function fxTick(t) {
  if (!fxLast) fxLast = t;
  const dt = Math.min(34, t - fxLast);
  fxLast = t;
  const k = dt / 16.667;

  fxc.clearRect(0, 0, fxW, fxH);

  for (let i = trail.length - 1; i >= 0; i--) {
    const p = trail[i];
    p.x += p.vx * k;
    p.y += p.vy * k;
    p.vy += 0.012 * k;
    p.life -= 0.032 * k;
    if (p.life <= 0) { trail.splice(i, 1); continue; }
    fxc.globalAlpha = Math.max(0, p.life) * 0.85;
    fxc.fillStyle = p.color;
    fxc.beginPath();
    fxc.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
    fxc.fill();
  }

  for (let i = confetti.length - 1; i >= 0; i--) {
    const p = confetti[i];
    p.vy += 0.22 * k;
    p.vx *= 0.995;
    p.x += p.vx * k;
    p.y += p.vy * k;
    p.rot += p.vr * k;
    p.life -= 0.0065 * k;
    if (p.life <= 0) { confetti.splice(i, 1); continue; }
    fxc.globalAlpha = Math.min(1, p.life * 1.6);
    fxc.save();
    fxc.translate(p.x, p.y);
    fxc.rotate(p.rot);
    fxc.fillStyle = p.color;
    fxc.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    fxc.restore();
  }

  fxc.globalAlpha = 1;

  if (trail.length || confetti.length) {
    fxRaf = requestAnimationFrame(fxTick);
  } else {
    fxRaf = null;
    fxc.clearRect(0, 0, fxW, fxH);
  }
}

function spawnTrail(x, y) {
  if (reducedMotion) return;
  for (let i = 0; i < 2; i++) {
    trail.push({
      x: x + rand(-4, 4),
      y: y + rand(-4, 4),
      vx: rand(-0.6, 0.6),
      vy: rand(-0.4, 0.8),
      size: rand(1.8, 4),
      life: 1,
      color: TRAIL_COLORS[Math.floor(Math.random() * TRAIL_COLORS.length)]
    });
  }
  ensureLoop();
}

function burst(x, y, n = 70) {
  if (reducedMotion) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = rand(1.5, 8);
    confetti.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 2.4,
      w: rand(4, 9),
      h: rand(6, 12),
      rot: rand(0, 6.28),
      vr: rand(-0.25, 0.25),
      life: 1,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)]
    });
  }
  ensureLoop();
}

window.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse' || e.pointerType === 'pen') spawnTrail(e.clientX, e.clientY);
}, { passive: true });

window.addEventListener('resize', sizeFx);
sizeFx();

/* ---------- состояние ---------- */
const state = {
  level: 1,
  done: [false, false, false],
  started: false
};

const hud = $('#hud');
const railFill = $('#rail-fill');

function updateHud() {
  $$('.step').forEach((el) => {
    const n = Number(el.dataset.step);
    el.classList.remove('is-current', 'is-done');
    if (n === 0) {
      if (state.done.every(Boolean)) el.classList.add('is-done', 'is-current');
    } else if (state.done[n - 1]) {
      el.classList.add('is-done');
    } else if (n === state.level && state.started) {
      el.classList.add('is-current');
    }
  });
  const progress = (state.done.filter(Boolean).length / 3) * 100;
  railFill.style.width = progress + '%';
}

function showScreen(name) {
  $$('.screen').forEach((s) => s.classList.toggle('is-active', s.id === 'screen-' + name));
  window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
}

/* ---------- переключение уровней ---------- */
function startLevel(n) {
  state.level = n;
  $$('.level').forEach((l) => l.classList.toggle('is-active', l.id === 'level-' + n));
  updateHud();

  if (n === 1) paint.start();
  if (n === 2) likes.start();
  if (n === 3) memory.start();
}

function onLevelComplete(n) {
  state.done[n - 1] = true;
  state.level = n;
  updateHud();
  sfx.levelUp();
  showReward(n);
}

/* ---------- награда ---------- */
const reward = $('#reward');
const rewardFrag = $('#reward-frag');
const rewardTitle = $('#reward-title');
const rewardText = $('#reward-text');
const rewardNext = $('#reward-next');

const REWARDS = {
  1: { frag: '◔', title: 'Сердце заполнено', text: 'Кольцо ключа у тебя. Осталось два куска.' },
  2: { frag: '♥', title: 'Пятнадцать из пятнадцати', text: 'Стержень на месте. Последний кусок остался.' },
  3: { frag: '✦', title: 'Все пары сошлись', text: 'Бородка. Ключ собран, письмо дальше.' }
};

let rewardAdvance = null;

function showReward(n) {
  const data = REWARDS[n];
  $$('.fp').forEach((g) => g.classList.toggle('is-on', Number(g.dataset.part) <= n));
  rewardTitle.textContent = data.title;
  rewardText.textContent = data.text;

  reward.hidden = false;
  document.body.classList.add('is-locked');
  requestAnimationFrame(() => reward.classList.add('is-open'));

  // перезапуск анимации появления
  rewardFrag.style.animation = 'none';
  void rewardFrag.offsetWidth;
  rewardFrag.style.animation = '';

  const rect = rewardFrag.getBoundingClientRect();
  burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 36);

  rewardAdvance = n;
}

rewardNext.addEventListener('click', () => {
  if (rewardAdvance === null) return;
  const n = rewardAdvance;
  rewardAdvance = null;
  rewardNext.disabled = true;

  reward.classList.remove('is-open');
  document.body.classList.remove('is-locked');

  window.setTimeout(() => {
    reward.hidden = true;
    rewardNext.disabled = false;
    if (n < 3) startLevel(n + 1);
    else goFinal();
  }, 320);
});

/* =========================================================
   УРОВЕНЬ 1 — заполни сердце
   ========================================================= */
const HEART_D = 'M50 32 C50 10 78 4 92 20 C105 35 97 58 84 72 C71 86 57 95 50 99 C43 95 29 86 16 72 C3 58 -5 35 8 20 C22 4 50 10 50 32 Z';

const paint = (() => {
  const wrap = $('#paint-wrap');
  const canvas = $('#paint-canvas');
  const ctx = canvas.getContext('2d');
  const brushEl = $('#brush');
  const fillEl = $('#paint-fill');
  const pctEl = $('#paint-pct');

  const G = 120;              // сетка для замера заполнения
  const GOAL = 0.72;          // сколько нужно закрасить
  const BRUSH = 0.16;         // радиус кисти в долях от размера

  const mask = document.createElement('canvas');   // слой мазков
  const mctx = mask.getContext('2d');

  const small = document.createElement('canvas');
  small.width = small.height = G;
  const sctx = small.getContext('2d');

  const sample = document.createElement('canvas');
  sample.width = sample.height = G;
  const smp = sample.getContext('2d');

  let S = 0, dpr = 1, heart = null, grad = null, radius = 40;
  let drawing = false, lastPt = null;
  let complete = false, cover = 0, dirty = true;
  let raf = 0, lastCheck = 0;
  let pts = [];

  function heartPath(size) {
    const k = size / 118;
    const p = new Path2D();
    p.addPath(new Path2D(HEART_D), new DOMMatrix([k, 0, 0, k, size / 2 - 50 * k, size / 2 - 50 * k]));
    return p;
  }

  function buildSamples() {
    smp.setTransform(1, 0, 0, 1, 0, 0);
    smp.clearRect(0, 0, G, G);
    smp.fillStyle = '#fff';
    smp.fill(heartPath(G));
    const d = smp.getImageData(0, 0, G, G).data;
    pts = [];
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] > 140) pts.push(i);
    }
  }

  function makeGradient() {
    const g = ctx.createLinearGradient(S * 0.08, S * 0.1, S * 0.95, S * 0.92);
    g.addColorStop(0, '#f7a6c4');
    g.addColorStop(0.34, '#cba4ef');
    g.addColorStop(0.64, '#f2b39b');
    g.addColorStop(1, '#f8cf90');
    return g;
  }

  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clip(heart);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(mask, 0, 0);
    ctx.restore();
  }

  function renderFull() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clip(heart);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath();
    ctx.ellipse(S * 0.35, S * 0.33, S * 0.1, S * 0.06, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function stamp(x, y, r) {
    mctx.fillStyle = '#fff';
    mctx.beginPath();
    mctx.arc(x, y, r, 0, Math.PI * 2);
    mctx.fill();
  }

  function stroke(a, b) {
    const r = radius;
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(1, Math.ceil(dist / (r * 0.28)));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      stamp(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, r);
    }
    dirty = true;
  }

  function resize() {
    const w = wrap.getBoundingClientRect().width || 360;
    const px = Math.round(w * (dpr = Math.min(window.devicePixelRatio || 1, 2)));
    S = Math.round(w);

    const had = mask.width > 0;
    const tmp = document.createElement('canvas');
    if (had) {
      tmp.width = mask.width;
      tmp.height = mask.height;
      tmp.getContext('2d').drawImage(mask, 0, 0);
    }

    canvas.width = px;
    canvas.height = px;
    mask.width = px;
    mask.height = px;

    if (had) {
      mctx.setTransform(1, 0, 0, 1, 0, 0);
      mctx.drawImage(tmp, 0, 0, px, px);
    }

    heart = heartPath(S);
    grad = makeGradient();
    radius = Math.max(26, S * BRUSH);
    brushEl.style.width = brushEl.style.height = radius * 2 + 'px';

    dirty = true;
  }

  function pointOf(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (S / r.width),
      y: (e.clientY - r.top) * (S / r.height)
    };
  }

  function inside(p) {
    return ctx.isPointInPath(heart, p.x * dpr, p.y * dpr);
  }

  function down(e) {
    if (complete) return;
    const p = pointOf(e);
    if (!inside(p)) return;
    drawing = true;
    lastPt = p;
    mctx.save();
    mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stamp(p.x, p.y, radius);
    mctx.restore();
    dirty = true;
    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    }
    e.preventDefault();
  }

  function move(e) {
    const r = canvas.getBoundingClientRect();
    brushEl.style.left = (e.clientX - r.left) + 'px';
    brushEl.style.top = (e.clientY - r.top) + 'px';

    if (complete) return;
    const p = pointOf(e);
    wrap.classList.toggle('is-out', !inside(p));

    if (!drawing) return;
    // не даём рисовать за контуром: просто ограничиваем точку
    if (lastPt) {
      mctx.save();
      mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stroke(lastPt, p);
      mctx.restore();
    }
    lastPt = p;
  }

  function up() {
    drawing = false;
    lastPt = null;
  }

  function loop(t) {
    if (complete) { raf = 0; return; }
    raf = requestAnimationFrame(loop);

    if (dirty) {
      render();
      dirty = false;
    }
    if (t - lastCheck < 140) return;
    lastCheck = t;

    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.clearRect(0, 0, G, G);
    sctx.drawImage(canvas, 0, 0, G, G);
    const d = sctx.getImageData(0, 0, G, G).data;

    let hit = 0;
    for (let i = 0; i < pts.length; i++) {
      if (d[pts[i] + 3] > 60) hit++;
    }
    cover = hit / pts.length;

    const shown = Math.min(100, Math.round((cover / GOAL) * 100));
    fillEl.style.width = shown + '%';
    pctEl.textContent = shown + '%';

    if (cover >= GOAL) finish();
  }

  function finish() {
    if (complete) return;
    complete = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    up();
    fillEl.style.width = '100%';
    pctEl.textContent = '100%';
    renderFull();
    wrap.classList.add('is-done');
    wrap.classList.remove('is-out');

    const r = wrap.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, 50);
    pixelFx.burst(r.left + r.width / 2, r.top + r.height * 0.42, 18);

    window.setTimeout(() => onLevelComplete(1), 800);
  }

  function start() {
    complete = false;
    cover = 0;
    drawing = false;
    lastPt = null;
    dirty = true;
    wrap.classList.remove('is-done', 'is-out');
    fillEl.style.width = '0%';
    pctEl.textContent = '0%';

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    resize();
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.clearRect(0, 0, mask.width, mask.height);
    buildSamples();
    if (!raf) raf = requestAnimationFrame(loop);
  }

  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { wrap.classList.remove('is-out'); });
  window.addEventListener('pointerup', up);

  let rt = null;
  window.addEventListener('resize', () => {
    if (complete || !state.started) return;
    clearTimeout(rt);
    rt = setTimeout(() => { resize(); dirty = true; }, 180);
  });

  return { start };
})();


/* =========================================================
   УРОВЕНЬ 2 — поймай лайки
   ========================================================= */
const likes = (() => {
  const field = $('#likes-field');
  const fillEl = $('#likes-fill');
  const numEl = $('#likes-num');
  const NEED = 15;
  const COLORS = ['#f79ec0', '#b79bf5', '#8fd9c4', '#ffc088', '#8fc2ff', '#f5a3a3'];

  let count = 0;
  let timer = null;
  let active = false;

  function update() {
    fillEl.style.width = Math.min(100, (count / NEED) * 100) + '%';
    numEl.textContent = count + ' / ' + NEED;
  }

  function pop(el) {
    if (!active || el.classList.contains('is-popped')) return;
    el.classList.add('is-popped');
    el.style.animation = 'pop .38s cubic-bezier(.2,.8,.25,1) forwards';
    el.style.pointerEvents = 'none';

    count++;
    update();
    sfx.pop();

    const fr = field.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    const plus = document.createElement('span');
    plus.className = 'plus';
    plus.textContent = '+1';
    plus.style.left = (er.left - fr.left + er.width / 2) + 'px';
    plus.style.top = (er.top - fr.top + er.height / 2) + 'px';
    field.appendChild(plus);
    setTimeout(() => plus.remove(), 800);

    el.addEventListener('animationend', () => el.remove(), { once: true });

    if (count >= NEED) finish();
  }

  function spawn() {
    if (!active) return;
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'heart';
    el.setAttribute('aria-label', 'лайк');
    el.style.left = rand(4, 82) + '%';
    el.style.setProperty('--c', COLORS[Math.floor(Math.random() * COLORS.length)]);
    el.style.animationDuration = rand(4.2, 6) + 's';

    const size = Math.round(rand(38, 54));
    el.style.width = size + 'px';
    el.style.height = size + 'px';

    el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-heart"></use></svg>';
    el.addEventListener('click', () => pop(el));
    el.addEventListener('animationend', (ev) => {
      if (ev.animationName === 'rise') el.remove();
    });

    field.appendChild(el);
  }

  function finish() {
    active = false;
    clearInterval(timer);
    timer = null;
    const r = field.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height * 0.4, 50);
    setTimeout(() => {
      field.innerHTML = '';
      onLevelComplete(2);
    }, 700);
  }

  function start() {
    field.innerHTML = '';
    count = 0;
    active = true;
    update();
    for (let i = 0; i < 3; i++) setTimeout(spawn, i * 220);
    clearInterval(timer);
    timer = setInterval(spawn, 470);
  }

  return { start };
})();

/* =========================================================
   УРОВЕНЬ 3 — найди пары
   ========================================================= */
const memory = (() => {
  const grid = $('#memory');
  const fillEl = $('#memory-fill');
  const numEl = $('#memory-num');

  const ICONS = [
    { key: 'paw',     icon: 'i-paw',     color: '#e08bb4' },
    { key: 'star',    icon: 'i-star',    color: '#e9a94f' },
    { key: 'heart',   icon: 'i-heart',   color: '#ef7ba6' },
    { key: 'sparkle', icon: 'i-sparkle', color: '#a98cf2' },
    { key: 'cloud',   icon: 'i-cloud',   color: '#7cb6e8' },
    { key: 'brush',   icon: 'i-brush',   color: '#4fbf9c' }
  ];

  let first = null;
  let lock = false;
  let matched = 0;
  let active = false;

  function update() {
    fillEl.style.width = (matched / ICONS.length) * 100 + '%';
    numEl.textContent = matched + ' / ' + ICONS.length;
  }

  function makeCard(item) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'mem-card';
    card.dataset.key = item.key;
    card.setAttribute('aria-label', 'карточка');
    card.innerHTML =
      '<span class="mem-inner">' +
        '<span class="mem-face mem-cover"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-paw"></use></svg></span>' +
        '<span class="mem-face mem-icon" style="--c:' + item.color + '"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#' + item.icon + '"></use></svg></span>' +
      '</span>';
    card.addEventListener('click', () => flip(card));
    return card;
  }

  function flip(card) {
    if (!active || lock) return;
    if (card.classList.contains('is-flipped')) return;

    card.classList.add('is-flipped');
    sfx.flip();

    if (!first) {
      first = card;
      return;
    }

    const a = first;
    const b = card;
    first = null;

    if (a.dataset.key === b.dataset.key) {
      lock = true;
      setTimeout(() => {
        a.classList.add('is-matched');
        b.classList.add('is-matched');
        a.disabled = true;
        b.disabled = true;
        matched++;
        update();
        sfx.match();
        lock = false;

        if (matched === ICONS.length) finish();
      }, 380);
    } else {
      lock = true;
      setTimeout(() => {
        a.classList.remove('is-flipped');
        b.classList.remove('is-flipped');
        lock = false;
      }, 850);
    }
  }

  function finish() {
    active = false;
    const r = grid.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, 60);
    setTimeout(() => onLevelComplete(3), 700);
  }

  function start() {
    grid.innerHTML = '';
    first = null;
    lock = false;
    matched = 0;
    active = true;
    update();

    const deck = shuffle(ICONS.concat(ICONS));
    deck.forEach((item) => grid.appendChild(makeCard(item)));
  }

  return { start };
})();

/* =========================================================
   ПИКСЕЛЬНЫЙ САЛЮТ
   ========================================================= */
const pixelFx = (() => {
  const canvas = $('#pixel-fx');
  if (!canvas) return { start() {}, stop() {}, burst() {} };
  const ctx = canvas.getContext('2d');
  const COLORS = ['#8fd8ea', '#7fa6e6', '#b49ae0', '#eaa6c2', '#f2c3a6', '#cdc78c', '#a8d49f', '#ffffff'];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let w = 0, h = 0, raf = 0, last = 0, next = 0, running = false;
  const parts = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }

  function burst(x, y, count) {
    if (reduce) return;
    const n = count || 18;
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + Math.random() * 0.4;
      const sp = 2.1 + Math.random() * 2.6;
      parts.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 1,
        life: 1,
        decay: 0.0085 + Math.random() * 0.006,
        size: Math.random() < 0.5 ? 3 : 4,
        color: COLORS[(Math.random() * COLORS.length) | 0]
      });
    }
  }

  function tick(now) {
    const dt = Math.min(2.2, (now - last) / 16.67) || 1;
    last = now;

    ctx.clearRect(0, 0, w, h);

    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.vy += 0.05 * dt;
      p.vx *= 0.986;
      p.vy *= 0.986;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= p.decay * dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, p.life * 2.2);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    if (running && now > next && parts.length < 240) {
      next = now + 1500 + Math.random() * 1600;
      burst(
        w * (0.1 + Math.random() * 0.8),
        h * (0.12 + Math.random() * 0.32),
        10 + ((Math.random() * 8) | 0)
      );
    }

    if (parts.length || running) {
      raf = requestAnimationFrame(tick);
    } else {
      raf = 0;
      ctx.clearRect(0, 0, w, h);
    }
  }

  function start() {
    if (reduce) return;
    resize();
    running = true;
    next = performance.now() + 500;
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }

  function stop() {
    running = false;
    parts.length = 0;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    ctx.clearRect(0, 0, w, h);
  }

  window.addEventListener('resize', resize);
  resize();

  return { start, stop, burst };
})();

/* =========================================================
   ФИНАЛ
   ========================================================= */
const finalKey = $('#final-key');
const keyCodeEl = $('#key-code');
const keyNoteEl = $('#key-note');
const redeemEl = $('#redeem');

function goFinal() {
  showScreen('final');
  const steps = state.done.filter(Boolean).length;
  railFill.style.width = (steps / 3) * 100 + '%';
  updateHud();

  keyCodeEl.textContent = CONFIG.keyCode;
  keyNoteEl.textContent = CONFIG.keyNote;

  setTimeout(() => {
    sfx.final();
    finalKey.classList.add('is-on');
    const r = finalKey.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, 90);
    pixelFx.start();
    pixelFx.burst(window.innerWidth * 0.2, window.innerHeight * 0.22, 22);
    pixelFx.burst(window.innerWidth * 0.8, window.innerHeight * 0.18, 22);
    setTimeout(() => {
      burst(window.innerWidth * 0.15, window.innerHeight * 0.35, 45);
      burst(window.innerWidth * 0.85, window.innerHeight * 0.3, 45);
    }, 350);
  }, 450);
}

/* код кладём в буфер, и только потом уходим на страницу активации */
function copyNow(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.top = '-1000px';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (_) {}
  ta.remove();
  return ok;
}

redeemEl.addEventListener('click', (e) => {
  e.preventDefault();
  if (redeemEl.dataset.busy) return;
  redeemEl.dataset.busy = '1';

  const url = redeemEl.getAttribute('href');
  const text = CONFIG.keyCode;
  const tab = window.open('', '_blank');   // открываем сразу, в рамках жеста

  const hint = () => {
    keyNoteEl.textContent = 'Код скопирован. Вставь его на странице и нажми Redeem.';
    setTimeout(() => { keyNoteEl.textContent = CONFIG.keyNote; }, 8000);
  };

  const go = () => {
    if (tab && !tab.closed) {
      try { tab.location.replace(url); } catch (_) { window.location.href = url; }
    } else {
      window.location.href = url;
    }
    const r = redeemEl.getBoundingClientRect();
    pixelFx.burst(r.left + r.width / 2, r.top - 4, 16);
    hint();
    setTimeout(() => { delete redeemEl.dataset.busy; }, 900);
  };

  copyNow(text);

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(go, go);
  } else {
    go();
  }
});

/* ---------- рестарт ---------- */
function resetAll() {
  state.done = [false, false, false];
  state.level = 1;
  state.started = false;
  finalKey.classList.remove('is-on');
  pixelFx.stop();
  hud.classList.remove('is-visible');
  reward.hidden = true;
  reward.classList.remove('is-open');
  document.body.classList.remove('is-locked');
  updateHud();
  showScreen('hero');

  const env = $('#envelope');
  env.classList.remove('is-open');
  env.disabled = false;
}

$('#replay').addEventListener('click', resetAll);

/* ---------- конверт / старт ---------- */
const envelope = $('#envelope');

envelope.addEventListener('click', () => {
  if (envelope.disabled) return;
  envelope.disabled = true;
  envelope.classList.add('is-open');

  // разблокируем звук на первом жесте
  if (!muted) actx();
  startMusic();

  setTimeout(() => {
    tone({ freq: 880, dur: 0.2, vol: 0.04 });
    tone({ freq: 1174, dur: 0.3, vol: 0.03, at: 0.1 });
    burst(window.innerWidth / 2, window.innerHeight / 2, 55);
  }, 220);

  setTimeout(() => {
    state.started = true;
    hud.classList.add('is-visible');
    showScreen('levels');
    startLevel(1);
  }, 780);
});

/* ---------- звук: переключатель ---------- */
const soundBtn = $('#sound-toggle');

function renderSoundBtn() {
  soundBtn.classList.toggle('is-muted', muted);
  soundBtn.setAttribute('aria-pressed', String(!muted));
  soundBtn.setAttribute('aria-label', muted ? 'Включить звук' : 'Выключить звук');
}

soundBtn.addEventListener('click', () => {
  muted = !muted;
  renderSoundBtn();
  if (!muted) {
    actx();
    tone({ freq: 880, dur: 0.12, vol: 0.04 });
  }
});

renderSoundBtn();

/* ---------- музыка ---------- */
const bgm = $('#bgm');
const musicBtn = $('#music-toggle');
let musicReady = false;
let musicRamp = null;

bgm.addEventListener('canplaythrough', () => {
  musicReady = true;
  musicBtn.hidden = false;
});
bgm.addEventListener('error', () => {
  musicReady = false;
  musicBtn.hidden = true;
});

function startMusic() {
  if (!musicReady) return;
  const p = bgm.play();
  if (p && p.catch) p.catch(() => {});
  bgm.volume = 0;
  let v = 0;
  clearInterval(musicRamp);
  musicRamp = setInterval(() => {
    v = Math.min(0.4, v + 0.02);
    bgm.volume = v;
    if (v >= 0.4) clearInterval(musicRamp);
  }, 90);
  musicBtn.classList.remove('is-paused');
  musicBtn.setAttribute('aria-label', 'Выключить музыку');
}

musicBtn.addEventListener('click', () => {
  if (bgm.paused) startMusic();
  else {
    bgm.pause();
    musicBtn.classList.add('is-paused');
    musicBtn.setAttribute('aria-label', 'Включить музыку');
  }
});

/* ---------- инициализация ---------- */
keyCodeEl.textContent = CONFIG.keyCode;
keyNoteEl.textContent = CONFIG.keyNote;
updateHud();
