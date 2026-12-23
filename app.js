/* =========================================================
   Tapsi__ — сказка на ночь
   ========================================================= */

/* ---------- настройки ---------- */

const CONFIG = {
  name: 'Tapsi__',
  realName: 'Лиза',

  // Подарок. Пока заглушка: пусто = на странице нет ни кода, ни кнопки,
  // только строчка «напиши мне». Когда подарок будет — впиши сюда
  // code (например 'XXXX-XXXX-XXXX'), url и нужный текст.
  gift: {
    code: '',
    url: '',
    title: 'Твой подарок',
    kicker: 'подарок',
    subtitle: 'Спрятан, но не потерян. Он уже ждёт.',
    note: 'Дойди до этого экрана и напиши мне — отдам лично. Без повода, без срока годности.',
    button: 'забрать'
  },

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

function tone({ freq, dur = 0.18, type = 'sine', vol = 0.045, at = 0, to = null }) {
  const c = actx();
  if (!c) return;
  const t0 = c.currentTime + at;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

const sfx = {
  star()   { tone({ freq: rand(880, 1180), dur: 0.22, type: 'sine', vol: 0.04, to: rand(1400, 1700) }); },
  pop()    { tone({ freq: rand(900, 1250), dur: 0.16, type: 'triangle', vol: 0.04, to: rand(1500, 1900) }); },
  flip()   { tone({ freq: 560, dur: 0.09, type: 'sine', vol: 0.03, to: 700 }); },
  match()  { tone({ freq: 784, dur: 0.16, vol: 0.04 }); tone({ freq: 1174, dur: 0.24, vol: 0.03, at: 0.1 }); },
  levelUp(){ [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
              tone({ freq: f, dur: 0.34, type: 'sine', vol: 0.04, at: i * 0.1 })); },
  final()  { [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
              tone({ freq: f, dur: 0.6, type: 'sine', vol: 0.035, at: i * 0.12 })); }
};

/* ---------- небо: звёзды и тёплые огоньки ---------- */
(function makeSky() {
  const box = $('#sky-stars');
  if (box) {
    const n = window.innerWidth < 620 ? 80 : 140;
    let html = '';
    for (let i = 0; i < n; i++) {
      const size = rand(1, 2.5).toFixed(1);
      const x = rand(0, 100).toFixed(2);
      const y = rand(0, 78).toFixed(2);
      const dur = rand(3.5, 8).toFixed(1);
      const delay = rand(0, 8).toFixed(1);
      const op = rand(0.35, 0.9).toFixed(2);
      html += '<span class="star" style="left:' + x + '%;top:' + y + '%;width:' + size +
              'px;height:' + size + 'px;opacity:' + op + ';animation-duration:' + dur +
              's;animation-delay:-' + delay + 's"></span>';
    }
    box.innerHTML = html;
  }

  const bokeh = $('#bokeh');
  if (bokeh) {
    const total = window.innerWidth < 620 ? 10 : 18;
    let html = '';
    for (let i = 0; i < total; i++) {
      const size = rand(10, 38).toFixed(0);
      html += '<span style="left:' + rand(2, 96).toFixed(1) + '%;top:' + rand(30, 98).toFixed(1) +
              '%;width:' + size + 'px;height:' + size + 'px;animation-duration:' + rand(12, 26).toFixed(1) +
              's;animation-delay:-' + rand(0, 18).toFixed(1) + 's"></span>';
    }
    bokeh.innerHTML = html;
  }
})();

/* ---------- снег ---------- */
const snowCanvas = $('#snow');
const snc = snowCanvas.getContext('2d');
let snowW = 0, snowH = 0, snowDpr = 1, flakes = [];

function sizeSnow() {
  snowDpr = Math.min(window.devicePixelRatio || 1, 2);
  snowW = window.innerWidth;
  snowH = window.innerHeight;
  snowCanvas.width = Math.round(snowW * snowDpr);
  snowCanvas.height = Math.round(snowH * snowDpr);
  snc.setTransform(snowDpr, 0, 0, snowDpr, 0, 0);

  const total = snowW < 620 ? 54 : 96;
  flakes = [];
  for (let i = 0; i < total; i++) {
    flakes.push({
      x: rand(0, snowW),
      y: rand(0, snowH),
      r: rand(0.7, 2.3),
      vy: rand(0.22, 0.7),
      vx: rand(-0.16, 0.3),
      a: rand(0.25, 0.75),
      ph: rand(0, Math.PI * 2),
      sp: rand(0.006, 0.016)
    });
  }
}

function snowTick(t) {
  snc.clearRect(0, 0, snowW, snowH);
  for (const f of flakes) {
    f.ph += f.sp;
    f.x += f.vx + Math.sin(f.ph) * 0.22;
    f.y += f.vy;
    if (f.y > snowH + 6) { f.y = -6; f.x = rand(0, snowW); }
    if (f.x > snowW + 6) f.x = -6;
    if (f.x < -6) f.x = snowW + 6;
    snc.globalAlpha = f.a;
    snc.fillStyle = '#e8f1ff';
    snc.beginPath();
    snc.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    snc.fill();
  }
  snc.globalAlpha = 1;
  if (!reducedMotion) requestAnimationFrame(snowTick);
}

sizeSnow();
if (!reducedMotion) requestAnimationFrame(snowTick);

/* ---------- частицы: звёздная пыль + искры ---------- */
const fxCanvas = $('#fx');
const fxc = fxCanvas.getContext('2d');
let fxW = 0, fxH = 0, fxDpr = 1;
let trail = [], confetti = [], fxRaf = null, fxLast = 0;

const CONFETTI_COLORS = ['#f4d59c', '#ffeccd', '#b9ddff', '#f2a8bf', '#a8e6cf', '#fff6e2'];
const TRAIL_COLORS = ['#f4d59c', '#ffeccd', '#b9ddff', '#f2a8bf'];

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

function drawSparkle(ctx, size) {
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size * 0.16, -size * 0.16, size, 0);
  ctx.quadraticCurveTo(size * 0.16, size * 0.16, 0, size);
  ctx.quadraticCurveTo(-size * 0.16, size * 0.16, -size, 0);
  ctx.quadraticCurveTo(-size * 0.16, -size * 0.16, 0, -size);
  ctx.fill();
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
    p.vy += 0.008 * k;
    p.life -= 0.03 * k;
    if (p.life <= 0) { trail.splice(i, 1); continue; }
    fxc.globalAlpha = Math.max(0, p.life) * 0.8;
    fxc.fillStyle = p.color;
    fxc.beginPath();
    fxc.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
    fxc.fill();
  }

  for (let i = confetti.length - 1; i >= 0; i--) {
    const p = confetti[i];
    p.vy += 0.15 * k;
    p.vx *= 0.995;
    p.x += p.vx * k;
    p.y += p.vy * k;
    p.rot += p.vr * k;
    p.life -= 0.0105 * k;
    if (p.life <= 0) { confetti.splice(i, 1); continue; }
    fxc.globalAlpha = Math.min(1, p.life * 1.5);
    fxc.save();
    fxc.translate(p.x, p.y);
    fxc.rotate(p.rot);
    fxc.fillStyle = p.color;
    fxc.shadowColor = p.color;
    fxc.shadowBlur = 10;
    drawSparkle(fxc, p.size);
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
  if (trail.length > 200) return;
  trail.push({
    x: x + rand(-4, 4),
    y: y + rand(-4, 4),
    vx: rand(-0.5, 0.5),
    vy: rand(-0.2, 0.9),
    size: rand(1.2, 2.8),
    life: 1,
    color: TRAIL_COLORS[Math.floor(Math.random() * TRAIL_COLORS.length)]
  });
  ensureLoop();
}

function burst(x, y, n = 18) {
  if (reducedMotion) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = rand(1.2, 6.4);
    confetti.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 2,
      size: rand(2.4, 6),
      rot: rand(0, 6.28),
      vr: rand(-0.2, 0.2),
      life: 1,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)]
    });
  }
  ensureLoop();
}

window.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse' || e.pointerType === 'pen') spawnTrail(e.clientX, e.clientY);
}, { passive: true });

window.addEventListener('resize', () => { sizeFx(); sizeSnow(); });
sizeFx();

/* ---------- счётчики-звёздочки ---------- */
function makeTally(box, numEl, total, suffixWord) {
  box.innerHTML = '';
  const marks = [];
  for (let i = 0; i < total; i++) {
    const mark = document.createElement('i');
    box.appendChild(mark);
    marks.push(mark);
  }
  return {
    set(value) {
      marks.forEach((m, i) => m.classList.toggle('is-on', i < value));
      numEl.textContent = value + ' / ' + total;
      if (suffixWord) numEl.setAttribute('aria-label', value + ' из ' + total + ' ' + suffixWord);
    }
  };
}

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
  $$('.scene').forEach((s) => s.classList.toggle('is-active', s.id === 'screen-' + name));
  document.body.classList.toggle('is-letter', name === 'final');
  window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
}

function startLevel(n) {
  state.level = n;
  $$('.level').forEach((l) => l.classList.toggle('is-active', l.id === 'level-' + n));
  updateHud();

  if (n === 1) constellation.start();
  if (n === 2) starfall.start();
  if (n === 3) jigsaw.start();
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
  1: { title: 'Созвездие сошлось', text: 'Первая часть ключа у тебя. Осталось две.' },
  2: { title: 'Пятнадцать из пятнадцати', text: 'Стержень ключа на месте. Ещё один кусочек.' },
  3: { title: 'Картинка собрана', text: 'Бородка. Ключ собран — письмо дальше.' }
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

  rewardFrag.style.animation = 'none';
  void rewardFrag.offsetWidth;
  rewardFrag.style.animation = '';

  const rect = rewardFrag.getBoundingClientRect();
  burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 16);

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
  }, 340);
});

/* =========================================================
   УРОВЕНЬ 1 — созвездие-сердце
   ========================================================= */
const constellation = (() => {
  const board = $('#skyboard');
  const field = $('#const-field');
  const svg = $('#const-lines');
  const numEl = $('#const-num');

  const TOTAL = 12;
  const SAMPLES = 720;

  const heartXY = (t) => ({
    x: 16 * Math.pow(Math.sin(t), 3),
    y: 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)
  });

  // Обводим настоящую кривую сердца плотной ломаной, а звёзды ставим
  // через равные расстояния по дуге — так и фигура, и шаг звёзд плавные.
  const POINTS = (() => {
    const curve = [];
    for (let i = 0; i <= SAMPLES; i++) curve.push(heartXY((Math.PI * 2 * i) / SAMPLES));

    const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
    const cum = [0];
    for (let i = 1; i < curve.length; i++) cum.push(cum[i - 1] + dist(curve[i - 1], curve[i]));
    const total = cum[cum.length - 1];

    const idx = [];
    for (let k = 0; k < TOTAL; k++) {
      const target = (total * k) / TOTAL;
      let best = 0;
      for (let i = 1; i < cum.length; i++) {
        if (Math.abs(cum[i] - target) < Math.abs(cum[best] - target)) best = i;
      }
      idx.push(best);
    }

    const arcs = idx.map((start, k) => {
      const end = idx[(k + 1) % TOTAL];
      if (end > start) return curve.slice(start, end + 1);
      return curve.slice(start).concat(curve.slice(0, end + 1));
    });

    const flat = curve;
    const xs = flat.map((p) => p.x);
    const ys = flat.map((p) => p.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minY = Math.min(...ys), maxY = Math.max(...ys);

    // ширину задаём, высоту считаем по пропорциям кривой и центрируем
    const w = 72;
    const scale = w / (maxX - minX);
    const h = (maxY - minY) * scale;
    const map = (p) => ({
      x: 50 - w / 2 + (p.x - minX) * scale,
      y: 50 + h / 2 - (p.y - minY) * scale
    });

    return {
      arcs: arcs.map((arc) => arc.map(map)),
      stars: arcs.map((arc) => map(arc[0]))
    };
  })();

  let next = 0;
  let active = false;
  let complete = false;
  let stars = [];
  let lines = [];
  let tally = null;

  function build() {
    field.innerHTML = '';
    svg.innerHTML = '';
    stars = [];
    lines = [];

    POINTS.arcs.forEach((arc) => {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const d = arc
        .map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(2) + ' ' + p.y.toFixed(2))
        .join(' ');
      path.setAttribute('d', d);
      path.setAttribute('class', 'const-line');
      svg.appendChild(path);

      // линия «прорисовывается» по мере кликов
      const len = path.getTotalLength();
      path.style.strokeDasharray = len.toFixed(2);
      path.style.strokeDashoffset = len.toFixed(2);

      lines.push(path);
    });

    POINTS.stars.forEach((p, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'const-star';
      b.dataset.i = String(i);
      b.style.left = p.x + '%';
      b.style.top = p.y + '%';
      b.setAttribute('aria-label', 'звезда ' + (i + 1));
      b.innerHTML = '<i class="core"></i>';
      b.addEventListener('click', () => tap(i, b));
      field.appendChild(b);
      stars.push(b);
    });
  }

  function paint() {
    stars.forEach((el, i) => {
      el.classList.toggle('is-lit', i < next);
      el.classList.toggle('is-next', active && !complete && i === next);
    });
    lines.forEach((el, i) => el.classList.toggle('is-on', i < next - 1 || (complete && i === TOTAL - 1)));
    if (tally) tally.set(next);
  }

  function tap(i, el) {
    if (!active || complete) return;

    if (i !== next) {
      el.classList.remove('is-wrong');
      void el.offsetWidth;
      el.classList.add('is-wrong');
      tone({ freq: 220, dur: 0.12, type: 'sine', vol: 0.025, to: 180 });
      return;
    }

    next++;
    sfx.star();
    paint();

    const r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, 6);

    if (next >= TOTAL) finish();
  }

  function finish() {
    complete = true;
    board.classList.add('is-done');
    burst(window.innerWidth / 2, window.innerHeight * 0.44, 24);

    setTimeout(() => onLevelComplete(1), 1000);
  }

  function start() {
    next = 0;
    active = true;
    complete = false;
    board.classList.remove('is-done');
    tally = makeTally($('#const-tally'), numEl, TOTAL, 'звёзд');
    build();
    paint();
  }

  return { start };
})();

/* =========================================================
   УРОВЕНЬ 2 — звёздопад
   ========================================================= */
const starfall = (() => {
  const field = $('#stars-field');
  const numEl = $('#stars-num');
  const NEED = 15;
  const COLORS = ['#ffe6b0', '#cfe2ff', '#f0c4d8', '#f7c9a6', '#b9e8dd', '#ffd0e2'];

  let count = 0;
  let timer = null;
  let active = false;
  let tally = null;

  function catchStar(el) {
    if (!active || el.classList.contains('is-caught')) return;

    const fr = field.getBoundingClientRect();
    const er = el.getBoundingClientRect();

    // фиксируем звезду там, где её поймали, чтобы не прыгала
    el.style.animation = '';
    el.style.left = (er.left - fr.left) + 'px';
    el.style.top = (er.top - fr.top) + 'px';
    el.style.width = er.width + 'px';
    el.style.height = er.height + 'px';
    el.classList.add('is-caught');

    count++;
    if (tally) tally.set(count);
    sfx.pop();

    const plus = document.createElement('span');
    plus.className = 'plus';
    plus.textContent = '+1';
    plus.style.left = (er.left - fr.left + er.width / 2) + 'px';
    plus.style.top = (er.top - fr.top + er.height / 2) + 'px';
    field.appendChild(plus);
    setTimeout(() => plus.remove(), 860);

    burst(er.left + er.width / 2, er.top + er.height / 2, 5);

    setTimeout(() => el.remove(), 440);

    if (count >= NEED) finish();
  }

  function spawn() {
    if (!active) return;
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'fall-star';
    el.setAttribute('aria-label', 'звезда');

    const size = Math.round(rand(34, 54));
    el.style.left = rand(2, 82) + '%';
    el.style.width = size + 'px';
    el.style.height = size + 'px';
    el.style.setProperty('--c', COLORS[Math.floor(Math.random() * COLORS.length)]);
    el.style.setProperty('--dx', Math.round(rand(-70, 70)) + 'px');
    el.style.setProperty('--fall', (field.clientHeight + 150) + 'px');
    el.style.animationDuration = rand(3.8, 6).toFixed(2) + 's';

    el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-star"></use></svg>';
    el.addEventListener('click', () => catchStar(el));
    el.addEventListener('animationend', (ev) => {
      if (ev.animationName === 'fall') el.remove();
    });

    field.appendChild(el);
  }

  function finish() {
    active = false;
    clearInterval(timer);
    timer = null;
    const r = field.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height * 0.4, 26);
    setTimeout(() => {
      field.innerHTML = '';
      onLevelComplete(2);
    }, 760);
  }

  function start() {
    field.innerHTML = '';
    count = 0;
    active = true;
    tally = makeTally($('#stars-tally'), numEl, NEED, 'звёзд');
    tally.set(0);
    for (let i = 0; i < 3; i++) setTimeout(spawn, i * 260);
    clearInterval(timer);
    timer = setInterval(spawn, 500);
  }

  return { start };
})();

/* =========================================================
   УРОВЕНЬ 3 — собери картинку
   ========================================================= */
const jigsaw = (() => {
  const puzzle = $('#puzzle');
  const grid = $('#puzzle-grid');
  const numEl = $('#puzzle-num');

  const N = 3;
  const TOTAL = N * N;

  let pieces = [];
  let selected = null;
  let active = false;
  let done = false;
  let tally = null;

  function bgPos(piece) {
    const col = piece % N;
    const row = Math.floor(piece / N);
    return [col * 50, row * 50];
  }

  function apply(pieceEl, piece) {
    pieceEl.dataset.piece = String(piece);
    const [x, y] = bgPos(piece);
    pieceEl.style.backgroundPosition = x + '% ' + y + '%';
  }

  function correctCount() {
    return pieces.filter((el, i) => Number(el.dataset.piece) === i).length;
  }

  function update() {
    const n = correctCount();
    if (tally) tally.set(n);
  }

  function clearSelection() {
    if (selected) selected.classList.remove('is-selected');
    selected = null;
  }

  function tap(el) {
    if (!active || done) return;

    if (!selected) {
      selected = el;
      el.classList.add('is-selected');
      sfx.flip();
      return;
    }

    if (selected === el) {
      clearSelection();
      return;
    }

    const a = selected;
    const b = el;
    const pa = a.dataset.piece;
    const pb = b.dataset.piece;

    apply(a, Number(pb));
    apply(b, Number(pa));

    a.classList.add('is-hint');
    b.classList.add('is-hint');
    setTimeout(() => { a.classList.remove('is-hint'); b.classList.remove('is-hint'); }, 540);

    sfx.match();
    clearSelection();
    update();

    if (correctCount() === TOTAL) finish();
  }

  function build() {
    grid.innerHTML = '';
    pieces = [];
    selected = null;
    done = false;
    puzzle.classList.remove('is-done');

    let deck = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    while (deck.filter((v, i) => v === i).length > 2) deck = shuffle(deck);

    for (let i = 0; i < TOTAL; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'piece';
      b.setAttribute('aria-label', 'кусочек ' + (i + 1));
      apply(b, deck[i]);
      b.addEventListener('click', () => tap(b));
      grid.appendChild(b);
      pieces.push(b);
    }
  }

  function finish() {
    done = true;
    active = false;
    puzzle.classList.add('is-done');
    const r = grid.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, 34);
    setTimeout(() => onLevelComplete(3), 1050);
  }

  function start() {
    active = true;
    tally = makeTally($('#puzzle-tally'), numEl, TOTAL, 'кусочков');
    build();
    update();
  }

  return { start };
})();

/* =========================================================
   ФИНАЛ
   ========================================================= */
const finalKey = $('#final-key');

function goFinal() {
  showScreen('final');
  updateHud();

  setTimeout(() => {
    sfx.final();
    finalKey.classList.add('is-on');
    const r = finalKey.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, 40);
    burst(window.innerWidth * 0.16, window.innerHeight * 0.3, 20);
    burst(window.innerWidth * 0.84, window.innerHeight * 0.26, 20);
  }, 520);
}

/* ---------- подарок ---------- */
(function setupGift() {
  const g = CONFIG.gift;
  $('#gift-title').textContent = g.title;
  $('#gift-kicker').textContent = g.kicker;
  $('#gift-sub').textContent = g.subtitle;

  const codeEl = $('#gift-code');
  const cta = $('#redeem');
  const note = $('#gift-note');

  if (g.code) {
    codeEl.hidden = false;
    codeEl.textContent = g.code;
  } else {
    codeEl.hidden = true;
  }

  if (g.code && g.url) {
    cta.hidden = false;
    cta.href = g.url;
    cta.textContent = g.button || 'забрать';
  } else {
    cta.hidden = true;
  }

  note.textContent = g.note;

  function copyNow(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (_) {}
    ta.remove();
  }

  cta.addEventListener('click', (e) => {
    if (!g.code || !g.url) return;
    e.preventDefault();
    if (cta.dataset.busy) return;
    cta.dataset.busy = '1';

    const tab = window.open('', '_blank');
    const go = () => {
      if (tab && !tab.closed) {
        try { tab.location.replace(g.url); } catch (_) { window.location.href = g.url; }
      } else {
        window.location.href = g.url;
      }
      const r = cta.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top, 14);
      note.textContent = 'Код скопирован. Вставь его на странице и жми «забрать».';
      setTimeout(() => { note.textContent = g.note; }, 8000);
      setTimeout(() => { delete cta.dataset.busy; }, 900);
    };

    copyNow(g.code);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(g.code).then(go, go);
    } else {
      go();
    }
  });
})();

/* ---------- рестарт ---------- */
function resetAll() {
  state.done = [false, false, false];
  state.level = 1;
  state.started = false;
  finalKey.classList.remove('is-on');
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

  if (!muted) actx();
  startMusic();

  setTimeout(() => {
    tone({ freq: 880, dur: 0.24, vol: 0.04 });
    tone({ freq: 1318.5, dur: 0.4, vol: 0.028, at: 0.12 });
    burst(window.innerWidth / 2, window.innerHeight / 2, 26);
  }, 240);

  setTimeout(() => {
    state.started = true;
    hud.classList.add('is-visible');
    showScreen('levels');
    startLevel(1);
  }, 820);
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
  const target = 0.25; // «чуть потише»: фон, а не концерт
  const p = bgm.play();
  if (p && p.catch) p.catch(() => {});
  bgm.volume = 0;
  let v = 0;
  clearInterval(musicRamp);
  musicRamp = setInterval(() => {
    v = Math.min(target, v + 0.015);
    bgm.volume = v;
    if (v >= target) clearInterval(musicRamp);
  }, 110);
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
updateHud();
