/* =========================================================
   Tapsi__ — открытка-квест под звёздами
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
    kicker: 'сюрприз',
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

/* ---------- небо: звёзды ---------- */
(function makeSky() {
  const box = $('#sky-stars');
  if (!box) return;
  const n = window.innerWidth < 620 ? 70 : 120;
  let html = '';
  for (let i = 0; i < n; i++) {
    const size = rand(1, 2.6).toFixed(1);
    const x = rand(0, 100).toFixed(2);
    const y = rand(0, 100).toFixed(2);
    const dur = rand(3.5, 8).toFixed(1);
    const delay = rand(0, 8).toFixed(1);
    const op = rand(0.35, 0.9).toFixed(2);
    html += '<span class="star" style="left:' + x + '%;top:' + y + '%;width:' + size +
            'px;height:' + size + 'px;opacity:' + op + ';animation-duration:' + dur +
            's;animation-delay:-' + delay + 's"></span>';
  }
  box.innerHTML = html;
})();

/* ---------- частицы: звёздная пыль + искры ---------- */
const fxCanvas = $('#fx');
const fxc = fxCanvas.getContext('2d');
let fxW = 0, fxH = 0, fxDpr = 1;
let trail = [], confetti = [], fxRaf = null, fxLast = 0;

const CONFETTI_COLORS = ['#f7d9a0', '#ffeccd', '#a9c9ff', '#c9b8f7', '#fff6e2', '#8fd2e6'];
const TRAIL_COLORS = ['#f7d9a0', '#ffeccd', '#a9c9ff', '#c9b8f7'];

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
    p.vy += 0.008 * k;
    p.life -= 0.028 * k;
    if (p.life <= 0) { trail.splice(i, 1); continue; }
    fxc.globalAlpha = Math.max(0, p.life) * 0.8;
    fxc.fillStyle = p.color;
    fxc.beginPath();
    fxc.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
    fxc.fill();
  }

  for (let i = confetti.length - 1; i >= 0; i--) {
    const p = confetti[i];
    p.vy += 0.16 * k;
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
    fxc.shadowBlur = 8;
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
  if (trail.length > 220) return;
  trail.push({
    x: x + rand(-4, 4),
    y: y + rand(-4, 4),
    vx: rand(-0.5, 0.5),
    vy: rand(-0.2, 0.9),
    size: rand(1.4, 3.2),
    life: 1,
    color: TRAIL_COLORS[Math.floor(Math.random() * TRAIL_COLORS.length)]
  });
  ensureLoop();
}

function burst(x, y, n = 70) {
  if (reducedMotion) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = rand(1.4, 7.5);
    confetti.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 2.2,
      w: rand(3, 8),
      h: rand(5, 11),
      rot: rand(0, 6.28),
      vr: rand(-0.24, 0.24),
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
  burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 18);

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
   УРОВЕНЬ 1 — созвездие
   ========================================================= */
const constellation = (() => {
  const board = $('#skyboard');
  const field = $('#const-field');
  const svg = $('#const-lines');
  const fillEl = $('#const-fill');
  const numEl = $('#const-num');

  const TOTAL = 12;

  const POINTS = [];
  for (let i = 0; i < TOTAL; i++) {
    const t = (Math.PI * 2 * i) / TOTAL + Math.PI / 12;
    POINTS.push({
      x: 50 + 32 * Math.cos(t),
      y: 50 + 24 * Math.sin(t) * Math.cos(t)
    });
  }

  let next = 0;
  let active = false;
  let complete = false;
  let stars = [];
  let lines = [];

  function build() {
    field.innerHTML = '';
    svg.innerHTML = '';
    stars = [];
    lines = [];

    for (let i = 0; i < TOTAL; i++) {
      const p = POINTS[i];

      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      const to = POINTS[(i + 1) % TOTAL];
      line.setAttribute('x1', p.x);
      line.setAttribute('y1', p.y);
      line.setAttribute('x2', to.x);
      line.setAttribute('y2', to.y);
      line.setAttribute('vector-effect', 'non-scaling-stroke');
      line.setAttribute('class', 'const-line');
      svg.appendChild(line);
      lines.push(line);
    }

    for (let i = 0; i < TOTAL; i++) {
      const p = POINTS[i];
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
    }
  }

  function paint() {
    stars.forEach((el, i) => {
      el.classList.toggle('is-lit', i < next);
      el.classList.toggle('is-next', active && !complete && i === next);
    });
    lines.forEach((el, i) => el.classList.toggle('is-on', i < next - 1 || (complete && i === TOTAL - 1)));

    fillEl.style.width = (next / TOTAL) * 100 + '%';
    numEl.textContent = next + ' / ' + TOTAL;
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
    burst(r.left + r.width / 2, r.top + r.height / 2, 8);

    if (next >= TOTAL) finish();
  }

  function finish() {
    complete = true;
    board.classList.add('is-done');
    burst(window.innerWidth / 2, window.innerHeight * 0.46, 26);

    setTimeout(() => onLevelComplete(1), 900);
  }

  function start() {
    next = 0;
    active = true;
    complete = false;
    board.classList.remove('is-done');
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
  const fillEl = $('#stars-fill');
  const numEl = $('#stars-num');
  const NEED = 15;
  const COLORS = ['#ffe6b0', '#cfe2ff', '#c9b8f7', '#f7c9a6', '#a9e4ff', '#ffd0e2'];

  let count = 0;
  let timer = null;
  let active = false;

  function update() {
    fillEl.style.width = Math.min(100, (count / NEED) * 100) + '%';
    numEl.textContent = count + ' / ' + NEED;
  }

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
    update();
    sfx.pop();

    const plus = document.createElement('span');
    plus.className = 'plus';
    plus.textContent = '+1';
    plus.style.left = (er.left - fr.left + er.width / 2) + 'px';
    plus.style.top = (er.top - fr.top + er.height / 2) + 'px';
    field.appendChild(plus);
    setTimeout(() => plus.remove(), 800);

    burst(er.left + er.width / 2, er.top + er.height / 2, 6);

    setTimeout(() => el.remove(), 420);

    if (count >= NEED) finish();
  }

  function spawn() {
    if (!active) return;
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'fall-star';
    el.setAttribute('aria-label', 'звезда');

    const size = Math.round(rand(34, 52));
    el.style.left = rand(2, 84) + '%';
    el.style.width = size + 'px';
    el.style.height = size + 'px';
    el.style.setProperty('--c', COLORS[Math.floor(Math.random() * COLORS.length)]);
    el.style.setProperty('--dx', Math.round(rand(-60, 60)) + 'px');
    el.style.animationDuration = rand(3.6, 5.6).toFixed(2) + 's';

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
    burst(r.left + r.width / 2, r.top + r.height * 0.4, 30);
    setTimeout(() => {
      field.innerHTML = '';
      onLevelComplete(2);
    }, 720);
  }

  function start() {
    field.innerHTML = '';
    count = 0;
    active = true;
    update();
    for (let i = 0; i < 3; i++) setTimeout(spawn, i * 240);
    clearInterval(timer);
    timer = setInterval(spawn, 460);
  }

  return { start };
})();

/* =========================================================
   УРОВЕНЬ 3 — собери картинку
   ========================================================= */
const jigsaw = (() => {
  const puzzle = $('#puzzle');
  const grid = $('#puzzle-grid');
  const fillEl = $('#puzzle-fill');
  const numEl = $('#puzzle-num');

  const N = 3;
  const TOTAL = N * N;

  let pieces = [];
  let selected = null;
  let active = false;
  let done = false;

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
    fillEl.style.width = (n / TOTAL) * 100 + '%';
    numEl.textContent = n + ' / ' + TOTAL;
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
    setTimeout(() => { a.classList.remove('is-hint'); b.classList.remove('is-hint'); }, 520);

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
    burst(r.left + r.width / 2, r.top + r.height / 2, 36);
    setTimeout(() => onLevelComplete(3), 950);
  }

  function start() {
    active = true;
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
  const steps = state.done.filter(Boolean).length;
  railFill.style.width = (steps / 3) * 100 + '%';
  updateHud();

  setTimeout(() => {
    sfx.final();
    finalKey.classList.add('is-on');
    const r = finalKey.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, 46);
    burst(window.innerWidth * 0.16, window.innerHeight * 0.3, 22);
    burst(window.innerWidth * 0.84, window.innerHeight * 0.26, 22);
  }, 500);
}

/* ---------- подарок ---------- */
(function setupGift() {
  const g = CONFIG.gift;
  $('#gift-title').textContent = g.title;
  $('#gift-kicker').textContent = g.kicker;
  $('#gift-sub').textContent = g.subtitle;

  const row = $('#gift-code-row');
  const codeEl = $('#gift-code');
  const cta = $('#redeem');
  const note = $('#gift-note');

  if (g.code) {
    row.hidden = false;
    codeEl.textContent = g.code;
  } else {
    row.hidden = true;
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
    burst(window.innerWidth / 2, window.innerHeight / 2, 28);
  }, 220);

  setTimeout(() => {
    state.started = true;
    hud.classList.add('is-visible');
    showScreen('levels');
    startLevel(1);
  }, 800);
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
updateHud();
