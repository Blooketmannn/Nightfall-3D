/* ===== Audio ===== */
let A, noiseBuf;
function audio() {
  if (!A) {
    const X = window.AudioContext || window.webkitAudioContext;
    if (!X) return;
    A = new X;
    noiseBuf = A.createBuffer(1, A.sampleRate / 2, A.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = R(1, -1);
  }
  A.resume();
}
function env(src, d, v, at) {
  const n = A.createGain(), t = A.currentTime + at;
  n.gain.setValueAtTime(v, t);
  n.gain.exponentialRampToValueAtTime(.001, t + d);
  src.connect(n); n.connect(A.destination);
  src.start(t); src.stop(t + d);
}
function tone(a, b, d, v = .1, at = 0, type = 'sine') {
  if (!A) return;
  const o = A.createOscillator(), t = A.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(a, t);
  o.frequency.exponentialRampToValueAtTime(b, t + d);
  env(o, d, v, at);
}
function hiss(d, v) {
  if (!A) return;
  const s = A.createBufferSource();
  s.buffer = noiseBuf;
  env(s, d, v, 0);
}
function playDefeatSfx() {
  const groan = () => {
    if (!A) return;
    const o = A.createOscillator(), f = A.createBiquadFilter(), v = A.createGain(), t = A.currentTime;
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(260, t);
    o.frequency.exponentialRampToValueAtTime(95, t + 1.1);
    f.type = 'bandpass'; f.frequency.value = 550; f.Q.value = 4;
    v.gain.setValueAtTime(.6, t);
    v.gain.exponentialRampToValueAtTime(.001, t + 1.2);
    o.connect(f); f.connect(v); v.connect(A.destination);
    o.start(t); o.stop(t + 1.2);
  };
  if (!DEFEAT_AUDIO_URI) return groan();
  try { const p = new Audio(DEFEAT_AUDIO_URI).play(); if (p) p.catch(groan); } catch (e) { groan(); }
}

/* ===== Maps & Collision ===== */
let walls, lights, hazards = [], mapId, grid;
const wall = (x, y, w, h, type, low) => walls.push({ x, y, w, h, type, low });

function buildMap(id) {
  mapId = id; walls = []; lights = []; hazards = [];
  wall(-40, -40, WW + 80, 40, 'edge');
  wall(-40, WH, WW + 80, 40, 'edge');
  wall(-40, 0, 40, WH, 'edge');
  wall(WW, 0, 40, WH, 'edge');

  const house = (x, y, w, h, type) => {
    const gap = 80;
    wall(x, y, (w - gap) / 2, 16, type);
    wall(x + (w + gap) / 2, y, (w - gap) / 2, 16, type);
    wall(x, y + h - 16, (w - gap) / 2, 16, type);
    wall(x + (w + gap) / 2, y + h - 16, (w - gap) / 2, 16, type);
    wall(x, y + 16, 16, (h - gap) / 2 - 16, type);
    wall(x, y + (h + gap) / 2, 16, (h - gap) / 2 - 16, type);
    wall(x + w - 16, y + 16, 16, h - 32, type);
  };

  if (id == 0) {
    house(280, 200, 240, 200, 'cabin');
    house(1040, 760, 260, 200, 'cabin');
    for (let i = 0; i < 90; i++) wall(R(WW - 120, 80) | 0, R(WH - 100, 60) | 0, 28, 28, 'tree');
    for (let i = 0; i < 10; i++) wall(R(1300, 200), R(950, 150), 110, 18, 'log', true);
    for (const p of [[800, 600], [350, 900], [1250, 300]]) lights.push({ x: p[0], y: p[1], r: 130, col: '255,140,50', fire: 1 });
  }
  if (id == 1) {
    /* Clean non-overlapping Asylum wards & doorways (eliminates Z-fighting flicker) */
    for (const x of [320, 640, 960, 1280]) {
      wall(x, 40, 18, 170, 'ward');
      wall(x, 290, 18, 110, 'ward');
      wall(x, 418, 18, 170, 'ward');
      wall(x, 670, 18, 130, 'ward');
      wall(x, 818, 18, 170, 'ward');
      wall(x, 1070, 18, 90, 'ward');
    }
    for (const y of [400, 800]) {
      for (const x of [40, 338, 658, 978, 1298]) {
        const span = x == 40 ? 280 : 302;
        wall(x, y, span * 0.36, 18, 'ward');
        wall(x + span * 0.64, y, span * 0.36, 18, 'ward');
      }
    }
    for (let i = 0; i < 18; i++) {
      const bx = 110 + (i % 5) * 320, by = 110 + ((i / 5 | 0) * 400);
      if (by < 1120) wall(bx, by, 56, 26, 'bed', true);
    }
    for (let i = 0; i < 12; i++) lights.push({ x: 180 + (i % 4) * 380, y: 200 + (i / 4 | 0) * 400, r: 130, col: '190,220,255', flick: 1 });
  }
  if (id == 2) {
    house(620, 430, 360, 300, 'warehouse');
    for (let i = 0; i < 26; i++) {
      const v = i % 3 == 0, x = 110 + (i % 7) * 215 + R(30, -30), y = 90 + (i / 7 | 0) * 290 + R(40, -40);
      if (x > 520 && x < 1000 && y > 300 && y < 760) continue;
      wall(x, y, v ? 60 : 130, v ? 130 : 60, 'box' + i % 3);
    }
    for (let i = 0; i < 8; i++) wall(R(1350, 120), R(1000, 100), 90, 20, 'crate', true);
    for (const p of [[200, 600], [800, 580], [1420, 600], [800, 150], [800, 1050]]) lights.push({ x: p[0], y: p[1], r: 120, col: '255,200,120' });
  }

  const OX = (WW - 1600) / 2, OY = (WH - 1200) / 2;
  if (id < 3) {
    walls = walls.filter(w => w.type == 'edge' || (w.x += OX, w.y += OY, w.x + w.w < WW - 60 && w.y + w.h < WH - 60));
    for (const l of lights) { l.x += OX; l.y += OY; }
  }
  const fits = (x, y, w, h, gap = 55) => x > 130 && y > 130 && x + w < WW - 130 && y + h < WH - 130 && !walls.some(o => x < o.x + o.w + gap && x + w > o.x - gap && y < o.y + o.h + gap && y + h > o.y - gap);
  const add = (x, y, w, h, type, low) => { if (fits(x, y, w, h)) wall(x, y, w, h, type, low); };
  const scatter = (n, w, h, type, low, outer) => {
    for (let i = 0, k = 0; i < n && k < 600; k++) {
      const x = R(WW - 260, 130) | 0, y = R(WH - 260, 130) | 0, v = Math.random() < .5 && w != h, a = v ? h : w, b = v ? w : h;
      if (outer && x > OX + 100 && x < WW - OX - 100 && y > OY + 100 && y < WH - OY - 100) continue;
      if (fits(x, y, a, b)) { wall(x, y, a, b, type, low); i++; }
    }
  };
  if (id == 0) { scatter(60, 28, 28, 'tree', false, true); scatter(10, 110, 18, 'log', true); }
  if (id == 1) { scatter(10, 160, 18, 'ward', false, true); scatter(12, 56, 26, 'bed', true); }
  if (id == 2) { scatter(12, 130, 60, 'box1', false, true); scatter(12, 90, 20, 'crate', true); }
  if (id == 3) {
    const cx = WW / 2, cy = WH / 2;
    add(cx - 110, cy - 110, 220, 220, 'core');
    for (const s of [-1, 1]) for (const o of [-430, -90, 250]) { add(cx + o, cy + s * 330, 180, 26, 'reactor'); add(cx + s * 560, cy + o * .8, 26, 160, 'reactor'); }
    scatter(18, 150, 24, 'reactor'); scatter(14, 110, 20, 'pipe', true); scatter(10, 60, 60, 'reactor');
    for (const [x, y] of [[-330, -170], [330, 170], [-330, 190], [330, -190], [0, -520], [0, 520], [-760, 0], [760, 0]]) hazards.push({ x: cx + x, y: cy + y, r: 62 });
    for (const h of hazards) lights.push({ x: h.x, y: h.y, r: 120, col: '60,255,140' });
    lights.push({ x: cx, y: cy - 150, r: 200, col: '80,220,255' }, { x: cx, y: cy + 150, r: 200, col: '80,220,255' });
  }
  if (id == 4) {
    for (let x = 300; x < WW - 300; x += 300) for (let y = 270; y < WH - 270; y += 330) add(x + R(40, -40), y + R(40, -40), 54, 54, 'pillar');
    scatter(14, 170, 22, 'ruin'); scatter(10, 22, 150, 'ruin'); scatter(14, 100, 20, 'ruin', true); scatter(8, 44, 44, 'ice');
    for (const [x, y] of [[400, 380], [1680, 380], [1040, 780], [400, 1180], [1680, 1180], [1040, 250], [1040, 1310]]) lights.push({ x, y, r: 140, col: '120,190,255', fire: 0 });
  }
  grid = [...Array(COLS * ROWS)].map((_, i) => {
    const x = i % COLS * CS + 20, y = (i / COLS | 0) * CS + 20;
    return walls.some(w => x > w.x - 12 && x < w.x + w.w + 12 && y > w.y - 12 && y < w.y + w.h + 12) ? 1 : 0;
  });
}

const cellOf = p => clamp(p.y / CS | 0, 0, ROWS - 1) * COLS + clamp(p.x / CS | 0, 0, COLS - 1),
  center = i => ({ x: i % COLS * CS + 20, y: (i / COLS | 0) * CS + 20 });

function bfs(a, b) {
  const s = cellOf(a), t = cellOf(b), prev = new Int32Array(COLS * ROWS).fill(-1), q = [t];
  prev[t] = t;
  for (let h = 0; h < q.length && prev[s] < 0; h++) {
    const c = q[h], x = c % COLS;
    for (const n of [x > 0 ? c - 1 : -1, x < COLS - 1 ? c + 1 : -1, c - COLS, c + COLS])
      if (n >= 0 && n < grid.length && prev[n] < 0 && (!grid[n] || n == s)) { prev[n] = c; q.push(n); }
  }
  return prev[s] < 0 || s == t ? b : center(prev[s]);
}
function reachable() {
  const seen = new Set([COLS + 1]), q = [COLS + 1];
  for (const c of q) for (const n of [c - 1, c + 1, c - COLS, c + COLS]) if (n >= 0 && n < grid.length && !grid[n] && !seen.has(n)) { seen.add(n); q.push(n); }
  return q;
}
function collide(e, r = 12) {
  for (const w of walls) {
    if (e.phase > 0 && w.type != 'edge') continue;
    const x = clamp(e.x, w.x, w.x + w.w), y = clamp(e.y, w.y, w.y + w.h), dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy);
    if (d >= r) continue;
    if (d > 0) { e.x += dx / d * (r - d); e.y += dy / d * (r - d); }
    else {
      const o = [[e.x - w.x + r, -1, 0], [w.x + w.w - e.x + r, 1, 0], [e.y - w.y + r, 0, -1], [w.y + w.h - e.y + r, 0, 1]].sort((a, b) => a[0] - b[0])[0];
      e.x += o[1] * o[0]; e.y += o[2] * o[0];
    }
  }
}
function move(e, dx, dy) {
  const n = Math.ceil(Math.hypot(dx, dy) / 6) || 1;
  for (let i = 0; i < n; i++) { e.x += dx / n; e.y += dy / n; collide(e); }
}
const free = (x, y) => x > 15 && y > 15 && x < WW - 15 && y < WH - 15 && !walls.some(w => x > w.x - 13 && x < w.x + w.w + 13 && y > w.y - 13 && y < w.y + w.h + 13);
function ray(x, y, a, max) {
  const dx = Math.cos(a) || 1e-6, dy = Math.sin(a) || 1e-6;
  let best = max;
  for (const w of near) {
    const x1 = (w.x - x) / dx, x2 = (w.x + w.w - x) / dx, y1 = (w.y - y) / dy, y2 = (w.y + w.h - y) / dy,
      t0 = Math.max(Math.min(x1, x2), Math.min(y1, y2)), t1 = Math.min(Math.max(x1, x2), Math.max(y1, y2));
    if (t1 >= t0 && t0 > 0 && t0 < best) best = t0;
  }
  return best;
}
let near = [];
function los(a, b) { near = walls.filter(w => !w.low); const d = D(a, b); return ray(a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), d) >= d - 1; }

/* ===== Match & Gameplay ===== */
let S, state = 'lobby', keys = {}, stick = { x: 0, y: 0 }, held = {}, touch = matchMedia('(pointer:coarse)').matches;
let extra = [], flash = 0, prompt = '', chk = null, nextChk = 3, clockT = 0, test = null, cut = null;

const actor = (p, o) => ({ x: p.x, y: p.y, a: 0, cd: [0, 0, 0], stun: 0, root: 0, phase: 0, boost: 0, confuse: 0, path: p, think: 0, st: 100, cloak: 0, shield: 0, clock: 0, ...o });
const pop = (p, text, big) => S.pops.push({ x: p.x, y: p.y - 24, text, t: big ? 3 : 1.6, big });
const inCloud = s => S.clouds && S.clouds.some(c => D(c, s) < c.r);
const done = () => S.gens.filter(o => o.p >= 1).length;
const myKey = () => S.me == S.k ? 'k' + S.k.type : 's' + S.me.type;
const skinOf = u => u && u.me ? eq((u == S.k ? 'k' : 's') + u.type) : 0;
const tierOf = u => { const n = skinOf(u); return n > 5 ? n - 5 : 0; };

function gain(key, xp) {
  const l = level(key), old = l[0];
  l[1] += xp;
  while (l[1] >= need(l[0])) { l[1] -= need(l[0]); l[0]++; }
  return l[0] > old ? (Math.floor(l[0] / 25) > Math.floor(old / 25) && l[0] <= 100 ? 'Level ' + l[0] + '! Milestone skin unlocked' : 'Level ' + l[0] + '!') : '';
}
function reward() {
  save.coins += 10; S.moves = (S.moves || 0) + 1;
  const up = gain(myKey(), 5);
  pop(S.me, '+10 Coins | +5 XP');
  if (up) pop(S.me, up, true);
  store();
}
function stun(sec, by) {
  const k = S.k;
  if (k.unstop > 0) return pop(k, 'Unstoppable');
  S.shake = .4; k.stun = sec; k.phase = 0; k.wind = 0;
  tone(900, 100, .4, .2, 0, 'square');
  if (by && by.me) { save.coins += 25; S.stuns++; store(); pop(k, '+25 Coins! Stun Bonus', true); }
  if (by && by.type == 2 && k.stun > 0) { by.punch = .65; by.a = Math.atan2(k.y - by.y, k.x - by.x); by.hit = false; }
}
function hurt(u) {
  if (u.dummy) { spark(u, '#ffd257', 25); tone(300, 90, .2, .2, 0, 'square'); pop(u, 'Hit!'); return; }
  const k = S.k;
  if (u.hp <= 0 || u.out || u.dead || u.shield > 0 || u.iframe > 0) return;
  if (u.guard > 0 && D(u, k) < 90) { u.guard = 0; u.iframe = 1; pop(u, 'Countered!', true); stun(2.5, u); return; }
  u.hp--; u.iframe = 1.2; u.boost = 1.2; S.shake = .3;
  hiss(.3, .25); tone(500, 120, .35, .15, 0, 'sawtooth');
  if (u.hp == 0) {
    if (u.downs > 0) { u.dead = true; pop(u, u.name + ': Eliminated (2nd Down)', true); playDefeatSfx(); }
    else { u.downs = 1; u.bleed = 45; u.help = 0; pop(u, u.name + ' is down', true); }
  }
}
function blink(e, x, y) { e.blink = { sx: e.x, sy: e.y, x, y, t: 0 }; }

function cast(u, i) {
  const id = u.ab[i], k = S.k, cx = Math.cos(u.a), cy = Math.sin(u.a);
  u.cd[i] = AB[id][3]; u.cast = .45; u.pose = [1.2, 1.2];
  if (id == 'dash') { u.dashT = .18; tone(300, 1200, .2); }
  if (id == 'surge') { u.st = 100; u.boost = u.ribbon = 4; tone(200, 900, .4); }
  if (id == 'decoy') {
    const a = Math.atan2(u.y - k.y, u.x - k.x);
    S.decoys.push(actor(u, { t: 7, a, hp: 1, type: u.type, decoy: true, skin: skinOf(u) }));
  }
  if (id == 'beacon') S.auras.push({ x: u.x, y: u.y, t: 12, by: u });
  if (id == 'stim') { u.pose = [0, 1.6]; S.darts.push({ x: u.x, y: u.y, a: u.a, t: .8, by: u }); tone(900, 1400, .12); }
  if (id == 'defib') { u.pose = [1.6, 1.6]; for (const o of S.surv) if (o != u && o.hp <= 0 && !o.dead && D(o, u) < 130) { o.defib = 8; spark(o, '#8ef', 30); } tone(80, 900, .5, .15, 0, 'square'); }
  if (id == 'slam') { u.pose = [2.8, 2.8]; spark(u, '#fa4', 60); hiss(.4, .3); if (D(u, k) < 95) { const a = Math.atan2(k.y - u.y, k.x - u.x); stun(3, u); if (k.unstop <= 0) move(k, Math.cos(a) * 60, Math.sin(a) * 60); } }
  if (id == 'grapple') { u.pose = [0, 1.6]; near = walls.filter(w => !w.low); const d = Math.max(0, ray(u.x, u.y, u.a, 320) - 20); u.pull = { x: u.x + cx * d, y: u.y + cy * d, t: .6 }; hiss(.2, .15); }
  if (id == 'guard') { u.guard = u.cast = 1.5; u.pose = [1.9, 1.5]; tone(160, 120, .3, .1, 0, 'square'); }
  if (id == 'emp' || id == 'tripwire') { S.gadgets.push({ x: u.x, y: u.y, by: u, kind: id, r: id == 'emp' ? 110 : 34, a: u.a }); tone(600, 200, .2); }
  if (id == 'overclock') {
    const q = S.gens.filter(o => o.p < 1).sort((a, b) => D(a, u) - D(b, u))[0];
    if (q && D(q, u) < 260) { q.p = Math.min(1, q.p + .18); u.quiet = 8; u.wrench = q; spark(q, '#fd4', 40); }
    else { u.cd[i] = 0; return false; }
  }
  if (id == 'cloak') { u.cloak = 5; tone(900, 200, .6); }
  if (id == 'shadowstep') { for (let d = 140; d > 0; d -= 10) if (free(u.x + cx * d, u.y + cy * d)) { spark(u, '#526', 30); blink(u, u.x + cx * d, u.y + cy * d); break; } }
  if (id == 'smokebomb') { S.clouds.push({ x: u.x, y: u.y, r: 100, t: 6 }); hiss(1, .15); }
  return true;
}

function killerPower(i) {
  const k = S.k, type = k.type;
  k.cd[i] = KILL[type][i < 2 ? 3 + i : 6][1];
  if (i == 2) {
    if (type == 1) { k.rush = 3; tone(200, 900, .6, .2, 0, 'sawtooth'); spark(k, '#7df9ff', 50); return; }
    const quake = type == 2, range = quake ? 180 : 220;
    for (const u of S.surv) if (!u.out && !u.dead && D(u, k) < range) u.slow = quake ? 2.5 : 3;
    if (quake) { for (const q of S.gens) if (q.p < 1 && D(q, k) < 250) q.p = Math.max(0, q.p - .1); S.shake = .5; }
    tone(quake ? 70 : 400, quake ? 30 : 80, 1, .3, 0, 'sawtooth');
    S.fx.push({ x: k.x, y: k.y, t: .8, r: range, col: '255,60,60' });
    for (let n = 0; n < 40; n++) spark({ x: k.x + Math.cos(n * .157) * range * .6, y: k.y + Math.sin(n * .157) * range * .6 }, quake ? '#ffaa33' : '#ff2233', 1, .3);
    return;
  }
  if (type == 0) { if (i == 0) { k.lunge = .28; k.wind = .28; hiss(.3, .2); } else { k.sense = 4; tone(100, 300, .8, .2); } }
  if (type == 1) {
    if (i == 0) {
      spark(k, '#636', 50);
      for (let d = 240; d > 0; d -= 20) {
        const p = { x: k.x + Math.cos(k.a) * d, y: k.y + Math.sin(k.a) * d };
        if (free(p.x, p.y)) { k.x = p.x; k.y = p.y; k.think = 0; break; }
      }
      spark(k, '#636', 50); tone(600, 100, .5);
    } else {
      tone(1500, 300, .9, .2, 0, 'sawtooth');
      for (const t of S.surv) if (!t.out && !t.dead && D(t, k) < 400) { S.fakes.push({ x: t.x + R(70, -70), y: t.y + R(70, -70), a: R(TAU), t: 5, skin: skinOf(k) }); t.confuse = 1.5; }
    }
  }
  if (type == 2) {
    if (i == 0) { S.traps.push({ x: k.x, y: k.y, kind: 'bear' }); tone(200, 90, .15, .15, 0, 'square'); }
    else { k.unstop = 6; k.stun = 0; tone(80, 200, .7, .3, 0, 'sawtooth'); }
  }
}

function ability(i) {
  const m = S.me;
  if (i > 2 || !(m.cd[i] <= 0) || m.stun > 0 || m.root > 0 || m.vault) return;
  if (m == S.k) {
    if (m.blind > 0) return;
    const x = m.x, y = m.y;
    killerPower(i);
    if (m.type == 1 && i == 0) { const nx = m.x, ny = m.y; m.x = x; m.y = y; blink(m, nx, ny); }
    return reward();
  }
  if (m.hp > 0 && !m.out && cast(m, i)) reward();
}

function swing() {
  const k = S.k;
  if (k.atk > 0 || k.stun > 0 || k.blind > 0) return;
  if (k.phase > 0) { k.phase = 0; collide(k); k.atk = .6; return; }
  k.atk = 1.6; k.wind = .3; hiss(.12, .15);
}
function strike(wide) {
  const k = S.k;
  for (const s of S.surv) {
    const a = Math.atan2(s.y - k.y, s.x - k.x) - k.a;
    if (s.hp > 0 && !s.out && D(s, k) < (wide ? 60 : 52) && Math.cos(a) > (wide ? -.1 : .4) && los(k, s)) { hurt(s); k.atk = 2; return true; }
  }
}

function go(e, target, speed, dt) {
  e.think -= dt;
  if (e.think <= 0 || D(e, e.path) < 8) { e.path = bfs(e, target); e.think = .3; }
  const t = D(e, target) < 60 && los(e, target) ? target : e.path, d = D(e, t);
  if (d >= 4) { e.a = Math.atan2(t.y - e.y, t.x - e.x); const v = Math.min(speed * dt, d); move(e, Math.cos(e.a) * v, Math.sin(e.a) * v); }
  if (e.me || !S.surv.includes(e)) return;
  let px = 0, py = 0;
  for (const o of S.surv) {
    if (o == e || o.out || o.dead) continue;
    const dist = D(o, e);
    if (dist < 28) { const a = dist > .1 ? Math.atan2(e.y - o.y, e.x - o.x) : S.surv.indexOf(e) * 1.26; px += Math.cos(a) * (28 - dist) / 28; py += Math.sin(a) * (28 - dist) / 28; }
  }
  if (px || py) move(e, px * 45 * dt, py * 45 * dt);
  let k = e.stk;
  if (!k || clockT - k.last > .15) k = e.stk = { t: 0, x: e.x, y: e.y, side: 1 };
  k.last = clockT; k.t += dt;
  if (k.t >= .6) {
    if (Math.hypot(e.x - k.x, e.y - k.y) < 5 && D(e, target) > 20) {
      const a = e.a + 1.5708 * k.side; k.side = -k.side;
      move(e, Math.cos(a) * 16, Math.sin(a) * 16);
      e.path = bfs(e, target); e.think = .4;
    }
    k.t = 0; k.x = e.x; k.y = e.y;
  }
}

function pickGen(s) {
  const open = S.gens.filter(o => o.p < 1), last = 4 - done() <= 1;
  const score = o => D(o, s) + (last ? 0 : 300 * S.surv.filter(b => b != s && !b.me && !b.out && !b.dead && b.hp > 0 && !b.flee && b.gen == o).length) - (s.gen == o ? 90 : 0);
  return s.gen = open.sort((a, b) => score(a) - score(b))[0];
}
function atGen(s, q, spd, dt) {
  const a = S.surv.indexOf(s) * 1.2566, p = { x: q.x + Math.cos(a) * 34, y: q.y + Math.sin(a) * 34 }, dest = free(p.x, p.y) ? p : q;
  if (D(s, q) > 46) return go(s, dest, spd, dt);
  if (dest != q && D(s, dest) > 8 && los(s, dest)) { const b = Math.atan2(dest.y - s.y, dest.x - s.x), v = Math.min(spd * .6 * dt, D(s, dest)); move(s, Math.cos(b) * v, Math.sin(b) * v); }
  work(s, dt);
}
function work(s, dt) {
  const rate = s.clock > 0 ? 2.2 : 1;
  const ally = S.surv.find(o => o != s && !o.dead && !o.out && o.hp < 4 && D(o, s) < 40);
  if (ally) {
    ally.help += dt * (s.type == 1 ? 1.6 : 1) * (ally.defib > 0 ? 2 : 1) / (ally.hp ? 7 : 4);
    if (ally.help >= 1) { const was = ally.hp; ally.hp = was ? was + 1 : 2; ally.help = 0; if (!was) ally.iframe = ally.defib > 0 ? 3 : 1.2; pop(ally, was ? 'Healed +1' : 'Revived'); }
    return ally.help;
  }
  const gen = S.gens.find(o => o.p < 1 && D(o, s) < 48);
  if (gen && done() < 4) {
    const n = gen.prevN || 1; gen.n = (gen.n || 0) + 1;
    gen.p = Math.min(1, gen.p + dt / 26 * rate * (s.me ? 1 : .7) * (n > 2 ? 2.1 : n > 1 ? 1.65 : 1) / n);
    if (Math.random() < dt * 5) tone(90, 60, .08, s.me && !(s.quiet > 0) ? .05 : 0);
    if (gen.p >= 1) { pop(gen, 'Generator repaired ' + done() + '/4', true); tone(220, 880, .8, .15); if (done() >= 4) pop(S.me, 'Exit gates powered!', true); }
    return gen.p;
  }
  const gate = S.gates.find(o => !o.open && D(o, s) < 55);
  if (gate && done() >= 4) { gate.p += dt / 4; if (gate.p >= 1) { gate.open = true; tone(150, 600, 1, .2); } return gate.p; }
  return null;
}
function vaultSpot(m) {
  for (const w of walls) {
    if (!w.low || Math.hypot(m.x - clamp(m.x, w.x, w.x + w.w), m.y - clamp(m.y, w.y, w.y + w.h)) > 22) continue;
    const wide = w.w > w.h, p = wide ? { x: clamp(m.x, w.x + 10, w.x + w.w - 10), y: m.y < w.y + w.h / 2 ? w.y + w.h + 16 : w.y - 16 } : { x: m.x < w.x + w.w / 2 ? w.x + w.w + 16 : w.x - 16, y: clamp(m.y, w.y + 10, w.y + w.h - 10) };
    if (wide ? (m.x < w.x || m.x > w.x + w.w) : (m.y < w.y || m.y > w.y + w.h)) continue;
    const q = { ...p, phase: 0 }; collide(q);
    if (Math.hypot(q.x - p.x, q.y - p.y) < 1) return p;
  }
  return null;
}
function botUse(u) {
  const k = S.k, d = D(u, k), away = Math.atan2(u.y - k.y, u.x - k.x), hurtBy = S.surv.find(o => o != u && !o.dead && !o.out && o.hp > 0 && o.hp < 4 && D(o, u) < 200);
  u.ab.forEach((id, i) => {
    if (u.cd[i] > 0 || u.cast > 0) return;
    const flee = ['dash', 'surge', 'decoy', 'shadowstep', 'grapple'].includes(id);
    const want = flee ? d < 150 : id == 'cloak' || id == 'smokebomb' ? d < 130 : id == 'slam' ? d < 90 : id == 'guard' ? d < 60 : id == 'emp' || id == 'tripwire' ? d < 240 : id == 'beacon' ? !!hurtBy || u.hp < 3 : id == 'stim' ? hurtBy && los(u, hurtBy) : id == 'defib' ? S.surv.some(o => o != u && o.hp <= 0 && !o.dead && D(o, u) < 120) : S.gens.some(q => q.p < 1 && D(q, u) < 60);
    if (!want) return;
    if (flee) u.a = away;
    if (id == 'stim') u.a = Math.atan2(hurtBy.y - u.y, hurtBy.x - u.x);
    cast(u, i);
  });
}

function start(map) {
  for (const o of extra) scene.remove(o);
  extra = []; chk = null; nextChk = 3; hit.style.display = 'none';
  audio(); buildMap(map);
  const reach = reachable(), spot = (from, min) => { let p; for (let i = 0; i < 200; i++) { p = center(pickOne(reach)); if (from.every(o => D(o, p) > min)) break; } return p; };
  const isK = save.force || Math.random() * 100 < save.chance;
  save.chance = isK ? 10 : Math.min(100, save.chance + 15);
  store();
  const gens = []; for (let i = 0; i < 5; i++) gens.push({ ...spot(gens, 560), p: 0 });
  const gates = [30, WW - 30].map(x => { const c = reach.map(center).reduce((a, b) => Math.hypot(b.x - x, b.y - WH / 2) < Math.hypot(a.x - x, a.y - WH / 2) ? b : a); return { ...c, p: 0, open: false }; });
  const home = spot(gens, 100), surv = [];
  for (let i = 0; i < 5; i++) {
    const me = !isK && i == 0, type = me ? save.s : pickOne([0, 1, 2, 3, 4]);
    surv.push(actor(spot([], 0), { me, type, hp: 4, downs: 0, st: 100, bleed: 0, help: 0, out: false, dead: false, ab: KIT[type], name: me ? 'You' : SURV[type][0] }));
    const s = surv[i]; s.x = home.x + R(30, -30); s.y = home.y + R(30, -30); collide(s);
  }
  const kt = isK ? save.k : pickOne([0, 1, 2]), k = actor(spot([home], 800), { me: isK, type: kt, atk: 0, wind: 0, sense: 0, unstop: 0, blind: 0, lunge: 0, rush: 0 });
  S = { surv, k, me: isK ? k : surv[0], gens, gates, t: 210, deadN: 0, blood: [], traps: [], fx: [], shots: [], auras: [], decoys: [], fakes: [], pops: [], darts: [], gadgets: [], clouds: [], beat: 0, music: 0, stuns: 0, smoke: 0, shake: 0, lms: false, lmsBanner: 0, made: 0 };
  keys = {}; held = {}; stick = { x: 0, y: 0 }; state = 'play'; $('ui').hidden = true; $('pad').hidden = false;
  yaw = Math.atan2(WH / 2 - S.me.y, WW / 2 - S.me.x);
  build3D();
  for (const q of S.gens) {
    const h = new T3.Group; h.position.set(q.x * K, 1.6, q.y * K);
    for (let n = 0; n < 4; n++) P(h, BOX, M('#b0a060', { metalness: .8 }), 0, 0, 0, .9, .1, .14).rotation.y = n * .785;
    const pist = P(h, CYL, M('#aaaaaa', { metalness: .9 }), .45, 0, 0, .18, .5, .18);
    q.fx = { h, pist, a: 0 }; scene.add(h); extra.push(h);
  }
  flash = 0; clockT = 0;
  pop(S.me, isK ? 'You are the KILLER' : 'Survive. Repair 4 generators', true);
}

function finish(win) {
  if (test || state != 'play') return;
  const w = win == 'killer' ? S.k : win == 'surv' ? (S.me != S.k && S.me.out ? S.me : S.surv.find(u => u.out)) : null;
  if (!w) return finishScreen(win);
  const killer = w == S.k, key = (killer ? 'k' : 's') + w.type, skin = w.me ? eq(key) : 0, q = { x: clamp(w.x, 140, WW - 140), y: clamp(w.y, 140, WH - 140), phase: 0 };
  collide(q, 40);
  const stage = new T3.Group, hero = rig(key, skin), fxMesh = (geo, m) => { const o = P(stage, geo, m, 0, -9, 0, 1, 1, 1); o.visible = false; return o; };
  stage.position.set(q.x * K, 0, q.y * K); stage.add(hero); scene.add(stage);
  hero.userData.boost = skin == 9 ? 4 : 1; state = 'cut'; S.winCutscene = 3.2; $('pad').hidden = true; $('gl').style.transform = '';
  cut = {
    win, key, killer, id: w.type, ult: skin == 9, hero, stage, q,
    name: (w.me ? (killer ? KILL[w.type][0] : SURV[w.type][0]) : w.name),
    ring: fxMesh(RING, G(killer ? '#ff5533' : '#66ffcc')),
    beam: fxMesh(CYL, new T3.MeshBasicMaterial({ color: '#cbb8ff', transparent: true, opacity: .3, blending: T3.AdditiveBlending, depthWrite: false })),
    prop: fxMesh(BOX, M('#ffd75a', { emissive: '#aa7700' })),
    chains: [...Array(8)].map(() => fxMesh(RING, M('#888890', { metalness: .9 })))
  };
  tone(220, 440, 1.2, .12, 0, 'sawtooth'); tone(330, 660, 1.4, .08, .2, 'triangle');
}

function finishScreen(win) {
  state = 'end'; $('pad').hidden = true;
  const won = S.me == S.k ? win == 'killer' : win == 'surv';
  if (won) { save.coins += 100; gain(myKey(), 50); }
  store(); tone(won ? 300 : 200, won ? 900 : 50, 1.2, .15);
  screen(`<h1>${won ? 'Victory' : win == 'draw' ? 'Time is up' : 'Defeat'}</h1><p>${win == 'killer' ? 'The killer caught everyone.' : win == 'surv' ? 'Survivors escaped through the gate.' : 'Nobody won this one.'}</p><p>Win bonus: +${won ? 100 : 0} coins<br>Win XP: +${won ? 50 : 0}<br>Move rewards: ${S.moves || 0} × (+10 coins, +5 XP)<br>Level: ${level(myKey())[0]}<br>Stun bonuses: ${S.stuns} × 25 = +${S.stuns * 25} coins<br>Killer chance next round: ${save.force ? 'forced' : save.chance + '%'}</p><button data-a="tab:play" class="on">Back to lobby</button>`);
}

function update(dt) {
  clockT += dt;
  const k = S.k, m = S.me;
  for (const q of S.gens) { q.prevN = q.n; q.n = 0; }
  for (const u of [k, ...S.surv]) {
    if (hazards.some(h => D(h, u) < h.r)) u.slow = Math.max(u.slow || 0, .15);
    for (const n of ['iframe', 'guard', 'cast', 'quiet', 'defib', 'slow', 'reveal', 'ribbon', 'punch']) u[n] = (u[n] || 0) - dt;
    u.cd[0] -= dt; u.cd[1] -= dt; u.cd[2] -= dt;
    u.stun -= dt; u.root -= dt; u.boost -= dt; u.confuse -= dt; u.cloak -= dt; u.shield -= dt; u.clock -= dt;
    if (u.phase > 0) { u.phase -= dt; if (u.phase <= 0) collide(u); }
    if (u.dashT > 0) { u.dashT -= dt; move(u, Math.cos(u.a) * 620 * dt, Math.sin(u.a) * 620 * dt); spark(u, '#4df', 3); }
    if (u.blink) { const b = u.blink; b.t = Math.min(1, b.t + dt / .18); u.x = b.x * b.t + b.sx * (1 - b.t); u.y = b.y * b.t + b.sy * (1 - b.t); spark(u, '#647', 2); if (b.t >= 1) u.blink = null; }
    if (u.ribbon > 0) spark(u, '#ff5', 1, R(1.5));
  }
  S.t -= dt; S.smoke -= dt; S.shake -= dt;
  k.atk -= dt; if (!k.me) k.st = Math.min(100, k.st + dt * 9);
  k.sense -= dt; k.unstop -= dt; k.blind -= dt; k.rush = (k.rush || 0) - dt;

  const active = S.surv.filter(u => !u.out && !u.dead);
  if (!S.lms && active.length == 1 && S.surv.some(u => u.out || u.dead) && active[0].hp > 0) {
    S.lms = true; S.lmsBanner = 2.8; S.t = 75;
    [55, 82, 110].forEach(f => tone(f, f * .97, 2.2, .18, 0, 'sawtooth'));
  }
  S.lmsBanner -= dt; flash -= dt; const lastSurv = active[0];
  if (S.lms && lastSurv && !k.me) k.goal = { x: lastSurv.x, y: lastSurv.y };

  let ix = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + stick.x, iy = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + stick.y;
  if (keys.ArrowLeft) yaw -= dt * 2.4;
  if (keys.ArrowRight) yaw += dt * 2.4;
  const il = Math.max(1, Math.hypot(ix, iy)); ix /= il; iy /= il;
  if (m.confuse > 0) { ix = -ix; iy = -iy; }
  const act = keys.Space || held.act, run = keys.ShiftLeft || keys.ShiftRight || held.run, moving = Math.hypot(ix, iy) > .1;
  { const c = Math.cos(yaw), n = Math.sin(yaw), fw = -iy, rt = ix; ix = c * fw - n * rt; iy = n * fw + c * rt; }
  const sprint = run && moving && m.st > 1 && m.hp !== 0;
  m.st = clamp(m.st + (sprint ? -22 : (m == k ? 14 : 12)) * dt, 0, 100);

  if (m.vault) { const v = m.vault; v.t = Math.min(1, v.t + dt / .55); m.x = v.sx + (v.x - v.sx) * v.t; m.y = v.sy + (v.y - v.sy) * v.t; if (v.t >= 1) m.vault = null; }
  else if (m.pull) { const q = m.pull; q.t -= dt; m.a = Math.atan2(q.y - m.y, q.x - m.x); const d = Math.min(D(m, q), 520 * dt); move(m, Math.cos(m.a) * d, Math.sin(m.a) * d); if (q.t <= 0 || D(m, q) < 6) m.pull = null; }
  else if (!m.out && !m.dead && m.stun <= 0 && m.root <= 0 && !(m == k && k.lunge > 0)) {
    if (moving) m.a = Math.atan2(iy, ix);
    let v;
    if (m == k) { v = KILL[k.type][2] * (sprint ? 1.25 : 1) * (k.slow > 0 ? .55 : 1) * (k.rush > 0 ? 1.35 : 1); if (act) { if (!moving) m.a = yaw; swing(); } }
    else v = m.hp <= 0 ? 28 : (sprint ? 178 : 115) * (m.boost > 0 ? 1.35 : 1) * (m.slow > 0 ? .55 : 1);
    move(m, ix * v * dt, iy * v * dt);
    if (m != k && act && m.hp > 0) { const spot = vaultSpot(m); if (spot) { m.vault = { sx: m.x, sy: m.y, ...spot, t: 0 }; m.a = Math.atan2(spot.y - m.y, spot.x - m.x); hiss(.15, .1); } }
  }
  S.bar = null;
  if (m != k && m.hp > 0 && act && !moving && !m.out) S.bar = work(m, dt);

  for (const s of S.surv) {
    if (s.out || s.dead) continue;
    if (s.hp <= 0) { s.bleed -= dt; if (s.bleed <= 0) { s.dead = true; playDefeatSfx(); pop(s, s.name + ' was lost', true); continue; } }
    else if (s.hp < 4 && !(s.cloak > 0) && moving && Math.random() < dt * 3) S.blood.push({ x: s.x + R(8, -8), y: s.y + R(8, -8), t: 9 });
    if (!window.SANDBOX && S.gates.some(o => o.open && D(o, s) < 45) && s.hp > 0) { s.out = true; pop(s, s.name + ' escaped', true); continue; }
    if (s.me || s.dummy || s.hp <= 0 || s.root > 0) continue;
    if (s.stun <= 0) botUse(s);
    const spd = (s.confuse > 0 ? 60 : 105) * (s.boost > 0 ? 1.35 : 1) * (s.slow > 0 ? .55 : 1);
    if (D(s, k) < 190 && k.blind <= 0 && (los(s, k) || D(s, k) < 90)) {
      if (!s.flee || D(s, s.flee) < 50 || D(s.flee, k) < 200) {
        let best = null, score = -1e9;
        for (let i = 0; i < 14; i++) { const c = Math.random() * grid.length | 0; if (grid[c]) continue; const p = center(c), v = D(p, k) - D(p, s) * .8; if (v > score) { score = v; best = p; } }
        s.flee = best; s.think = 0;
      }
      go(s, s.flee || k, D(s, k) < 130 ? spd * 1.3 : spd, dt); continue;
    }
    s.flee = null;
    const fallen = S.surv.find(o => o != s && o.hp <= 0 && !o.dead && D(o, k) > 160);
    let t = fallen;
    if (!t) t = done() < 4 ? pickGen(s) : S.gates.find(o => o.open) || [...S.gates].sort((a, b) => D(a, s) - D(b, s))[0];
    if (S.gens.includes(t)) atGen(s, t, spd, dt);
    else if (D(t, s) > 34) go(s, t, spd, dt);
    else work(s, dt);
  }

  if (!k.me && !k.dummy && k.stun <= 0 && k.lunge <= 0) {
    if (k.blind <= 0 && k.cd[2] <= 0 && S.surv.some(u => u.hp > 0 && !u.out && !u.dead && D(u, k) < 170 && los(k, u))) killerPower(2);
    const seen = k.blind > 0 ? [] : [...S.surv, ...S.decoys].filter(s => s.hp > 0 && !s.out && !s.dead && D(s, k) < 330 && !((s.cloak > 0 || inCloud(s)) && D(s, k) > 30) && los(k, s)).sort((a, b) => D(a, k) - D(b, k));
    if (seen[0]) {
      k.goal = { x: seen[0].x, y: seen[0].y }; const d = D(k, seen[0]);
      go(k, seen[0], KILL[k.type][2] * (k.st > 10 ? (k.st -= dt * 15, 1.04) : .88) * (k.slow > 0 ? .55 : 1) * (k.rush > 0 ? 1.35 : 1), dt);
      if (d < 46) { k.a = Math.atan2(seen[0].y - k.y, seen[0].x - k.x); swing(); }
      if (k.type == 0 && d > 60 && d < 130 && k.cd[0] <= 0 && k.atk <= 0) killerPower(0);
      if (k.type == 1 && d < 200 && k.cd[1] <= 0) killerPower(1);
      if (k.type == 2 && d < 150 && k.cd[1] <= 0) killerPower(1);
    } else {
      if (!k.goal || D(k, k.goal) < 50) {
        const alive = S.surv.filter(s => s.hp > 0 && !s.out && !s.dead);
        k.goal = Math.random() < .45 && alive.length ? { ...center(cellOf(pickOne(alive))) } : { ...pickOne(S.gens) };
        if (k.type == 2 && k.cd[0] <= 0) killerPower(0);
      }
      go(k, k.goal, KILL[k.type][2] * (S.lms ? 1 : .8) * (k.slow > 0 ? .55 : 1) * (k.rush > 0 ? 1.35 : 1), dt);
      if (k.type == 1 && k.cd[0] <= 0 && Math.random() < dt * .2) killerPower(0);
      if (k.type == 0 && k.cd[1] <= 0) killerPower(1);
    }
  }

  if (k.lunge > 0) { k.lunge -= dt; move(k, Math.cos(k.a) * 360 * dt, Math.sin(k.a) * 360 * dt); if (strike(true)) { k.lunge = 0; k.wind = 0; } }
  if (k.wind > 0) { k.wind -= dt; if (k.wind <= 0 && k.lunge <= 0) strike(k.type == 0); }

  S.traps = S.traps.filter(t => {
    if (t.kind == 'bear') {
      const v = S.surv.find(v => v.hp > 0 && !v.out && D(v, t) < 20);
      if (v) { v.root = 2.5; hurt(v); tone(150, 50, .3, .3, 0, 'square'); return false; }
    } else if (D(k, t) < (t.kind == 'emp' ? 110 : 30) && los(k, t)) {
      stun(t.kind == 'emp' ? 2.5 : 3, t.by); if (t.kind == 'mine') k.blind = 3; spark(t, '#8ef', 60); return false;
    }
    return true;
  });
  S.gadgets = S.gadgets.filter(t => {
    spark(t, t.kind == 'emp' ? '#4ef' : '#f4f', Math.random() < .2 ? 1 : 0, .4);
    if (D(k, t) >= t.r || !los(k, t)) return true;
    if (k.unstop <= 0) {
      k.slow = 3.5; if (t.kind == 'tripwire') k.reveal = 5;
      if (t.by.me) { save.coins += 25; S.stuns++; pop(k, '+25 Coins! Stun Bonus', true); store(); }
    }
    spark(t, '#8ef', 60); tone(1200, 80, .4, .2, 0, 'square'); S.shake = .3; return false;
  });
  for (const d of S.decoys) { d.t -= dt; move(d, Math.cos(d.a) * 150 * dt, Math.sin(d.a) * 150 * dt); if (D(d, k) < 40) d.t = 0; }
  S.decoys = S.decoys.filter(d => d.t > 0);
  S.fakes = S.fakes.filter(o => (o.t -= dt) > 0);
  for (const d of S.darts) {
    d.t -= dt; d.x += Math.cos(d.a) * 420 * dt; d.y += Math.sin(d.a) * 420 * dt; spark(d, '#4f8', 1, 1.2);
    const o = S.surv.find(o => o != d.by && o.hp > 0 && o.hp < 4 && !o.dead && !o.out && D(o, d) < 24);
    if (o) { o.hp++; o.boost = 2; d.t = 0; pop(o, 'Healed +1'); } else if (!free(d.x, d.y)) d.t = 0;
  }
  S.darts = S.darts.filter(d => d.t > 0);
  for (const c of S.clouds) { c.t -= dt; spark({ x: c.x + R(c.r, -c.r) * .7, y: c.y + R(c.r, -c.r) * .7 }, '#181522', 3, R(1.8)); }
  S.clouds = S.clouds.filter(c => c.t > 0);
  for (const a of S.auras) {
    a.t -= dt;
    for (const s of S.surv) {
      if (s.hp <= 0 && D(s, a) < 70) s.bleed += dt * .5;
      if (s.hp > 0 && s.hp < 4 && !s.dead && D(s, a) < 70) { s.help += dt / 5; if (s.help >= 1) { s.hp++; s.help = 0; pop(s, 'Healed'); } }
    }
  }
  for (const l of ['shots', 'auras', 'fx', 'blood', 'pops']) { for (const o of S[l]) if (l == 'blood' || l == 'fx' || l == 'pops') o.t -= dt; S[l] = S[l].filter(o => o.t > 0); }

  const made = done();
  if (made > S.made) { if (!S.lms) { S.t = Math.max(10, S.t - 15 * (made - S.made)); flash = 2; tone(1000, 200, .5, .15); } S.made = made; }
  const deadN = S.surv.filter(u => u.dead).length;
  if (deadN > S.deadN) { if (!S.lms) { S.t += 30 * (deadN - S.deadN); pop(S.me, '+30s elimination', true); } S.deadN = deadN; }

  const q = m != k && m.hp > 0 && !m.out && !m.dead && S.bar != null && done() < 4 && S.gens.find(g => g.p < 1 && D(g, m) < 48);
  if (chk) { chk.t += dt; if (m.hp <= 0 || D(m, chk.gen) > 60 || chk.t >= chk.dur) resolveChk(false); }
  else if (q && q.p < .95 && (nextChk -= dt) <= 0) { chk = { gen: q, t: 0, dur: 1.4, a: R(.7, .42) }; tone(1200, 1200, .09, .15); tone(1600, 1600, .09, .15, .12); }
  for (const gen of S.gens) if (gen.p > .6 && gen.p < 1 && Math.random() < dt * (gen.p - .6) * 25) { spark(gen, '#ffcc33', 2, 1.2); spark({ x: gen.x + R(12, -12), y: gen.y }, '#555560', 1, 1.8); }

  const dist = m == k || k.dummy ? 999 : D(m, k);
  if (dist < 420 && !m.dead && !m.out) { S.beat -= dt; if (S.beat <= 0) { S.beat = .3 + dist / 500; tone(70, 35, .14, .35); tone(60, 30, .14, .25, .14); } }
  if (dist < 230 || (m == k && S.surv.some(s => s.hp > 0 && !s.out && D(s, k) < 230))) {
    S.music -= dt;
    if (S.music <= 0) { S.music = .22; S.n = (S.n || 0) + 1; const f0 = [55, 55, 65, 55, 73, 55, 65, 52][S.n % 8]; tone(f0, f0, .2, .07, 0, 'sawtooth'); if (S.n % 4 == 0) tone(f0 * 8, f0 * 7.5, .3, .025, 0, 'square'); }
  }

  for (const gen of S.gens) { const f = gen.fx, v = gen.p >= 1 ? 14 : gen.p * 10 + (gen.n ? 3 : 0); f.a += v * dt; f.h.rotation.y = f.a; f.pist.position.y = Math.sin(f.a * 2) * .2; }
  auraK.visible = (S.lms && k.me !== true) || k.reveal > 0; if (S.lms && k.me) auraK.visible = false; auraK.position.set(k.x * K, 1.2, k.y * K);
  auraS.visible = S.lms && !!lastSurv && !!k.me; if (lastSurv) auraS.position.set(lastSurv.x * K, 1.2, lastSurv.y * K);
  stain.intensity = !k.me && !inCloud(k) ? 3 : 0; stain.position.set(k.x * K, 2.6, k.y * K); stain.target.position.set(k.x * K + Math.cos(k.a) * 5, 0, k.y * K + Math.sin(k.a) * 5);
  rim.position.set(m.x * K + Math.cos(yaw) * 8, 6, m.y * K + Math.sin(yaw) * 8); rim.target.position.set(m.x * K, 1, m.y * K);
  tether.visible = !!m.pull;
  if (m.pull) { const a = V.set(m.x * K, 1.4, m.y * K).clone(), b = V.set(m.pull.x * K, 1.8, m.pull.y * K), d = b.clone().sub(a); tether.position.copy(a).addScaledVector(d, .5); tether.scale.set(.07, d.length() || .01, .07); tether.quaternion.setFromUnitVectors(new T3.Vector3(0, 1, 0), d.normalize()); }

  prompt = '';
  if (m != k && m.hp > 0 && !m.out) {
    const o = S.surv.find(o => o != m && !o.dead && !o.out && o.hp < 4 && D(o, m) < 40);
    prompt = vaultSpot(m) ? 'Vault' : o ? (o.hp ? 'Heal Ally' : 'Rescue') : done() < 4 && S.gens.some(q => q.p < 1 && D(q, m) < 48) ? 'Repair' : done() >= 4 && S.gates.some(q => !q.open && D(q, m) < 55) ? 'Open Gate' : '';
  }

  if (test) {
    const d = test.role == 's' ? S.k : S.surv[0];
    if (test.freeze) S.t = test.t; else { S.t = Math.max(0, S.t); test.t = S.t; if (S.t <= 15 && S.t > 0 && (test.tick -= dt) <= 0) { test.tick = 1; tone(880, 880, .08, .15, 0, 'square'); } }
    if (test.nocd) { m.cd = [0, 0, 0]; m.st = 100; }
    if (d.stun <= 0 && d.root <= 0) { d.x = test.home.x; d.y = test.home.y; }
    d.hp = 4; d.dead = d.out = false;
    if (test.role == 's') for (const q of S.darts) if (q.t > 0 && D(q, d) < 28) { q.t = 0; pop(d, 'Dart hit'); spark(d, '#4f8', 30); }
    for (const key of ['gadgets', 'traps', 'auras']) if (S[key].length > 10) S[key].splice(0, S[key].length - 10);
    return;
  }

  if (m.out) return finish('surv');
  const left = S.surv.filter(s => !s.out && !s.dead), escaped = S.surv.filter(s => s.out).length;
  if (!left.some(s => s.hp > 0)) finish(escaped ? 'surv' : 'killer');
  else if (S.t <= 0) finish(escaped ? 'surv' : 'draw');
}

/* ===== Skill Checks ===== */
const hit = document.createElement('button'); hit.id = 'skill-hit'; hit.style.display = 'none'; document.body.appendChild(hit);
function resolveChk(ok) {
  if (!chk) return;
  const q = chk.gen, m = S.me; chk = null; hit.style.display = 'none'; nextChk = R(5, 2.5);
  if (ok) { q.p = Math.min(.995, q.p + .04); tone(700, 1400, .15, .12); pop(q, 'Great! +4%'); spark(q, '#66ff88', 20); }
  else if (q.p < 1) { q.p = Math.max(0, q.p - .07); spark(q, '#ffaa22', 50); spark(q, '#222222', 20, 1.4); tone(1100, 180, .45, .3, 0, 'square'); tone(150, 60, .4, .25, 0, 'sawtooth'); pop(q, 'Missed! -7%', true); S.shake = .3; if (!(m.quiet > 0) && !S.lms) S.k.goal = { x: q.x, y: q.y }; }
}
function pressChk() { if (state == 'play' && chk && chk.t > .15) { const f = chk.t / chk.dur; resolveChk(f >= chk.a && f <= chk.a + .17); } }
hit.onpointerdown = e => { e.preventDefault(); audio(); pressChk(); };
addEventListener('keydown', e => { if (!e.repeat && (e.code == 'KeyE' || e.code == 'Space')) pressChk(); });

/* ===== Lobby & Testing UI ===== */
let tab = 'play', votes = null, prev = null;
const thumbs = [];
function thumb(id) {
  if (thumbs[id]) return thumbs[id];
  buildMap(id);
  const c = document.createElement('canvas'); c.width = 104; c.height = 78;
  const x = c.getContext('2d'), f = 104 / WW;
  x.fillStyle = ['#24361f', '#4a4d52', '#4a3a2a', '#20262c', '#8ea3b5'][id]; x.fillRect(0, 0, 104, 78);
  for (const h of hazards) { x.fillStyle = '#1aff7a'; x.beginPath(); x.arc(h.x * f, h.y * f, h.r * f, 0, TAU); x.fill(); }
  for (const w of walls) { if (w.type == 'edge') continue; x.fillStyle = w.low ? '#ffd257' : w.type == 'tree' ? '#0c2a14' : w.type == 'pillar' ? '#eef6ff' : WC[w.type]; x.fillRect(w.x * f, w.y * f, Math.max(2, w.w * f), Math.max(2, w.h * f)); }
  for (const l of lights) { x.fillStyle = `rgb(${l.col})`; x.beginPath(); x.arc(l.x * f, l.y * f, 2, 0, TAU); x.fill(); }
  return thumbs[id] = c.toDataURL();
}
const card = (id, w) => `<img src="${thumb(id)}" width="${w}" class="map-thumb" alt="${MAPS[id][0]} layout">`;
function screen(h) { $('ui').innerHTML = h; $('ui').hidden = false; }

function lobby() {
  state = 'lobby';
  const btn = (a, t, on, off) => `<button data-a="${a}" class="${on ? 'on' : ''}" ${off ? 'disabled' : ''}>${t}</button>`;
  prev = prev || { key: 's' + save.s, skin: eq('s' + save.s) };
  const key = prev.key, isS = key[0] == 's', i = +key[1], list = isS ? SURV : KILL, have = save[isS ? 'surv' : 'kill'].includes(i), [L, xp] = level(key);
  let h = `<div><b>${list[i][0]}</b> · Level ${L} · XP ${xp}/${need(L)} <progress value="${xp}" max="${need(L)}"></progress></div><div>` + ['play', 'load', 'shop'].map((t, n) => btn('tab:' + t, ['Play / Vote', 'Loadout & Skins', 'Shop'][n], tab == t)).join('') + '</div>';
  if (tab == 'play') h += `<p>Killer chance: <b>${save.chance}%</b></p><div class="row">${MAPS.map((m, n) => btn('vote:' + n, `<b>${m[0]}</b><br>${m[1]}${votes ? '<br>Votes: ' + votes[n] : ''}`)).join('')}</div>${btn('force', 'Test as Killer: ' + (save.force ? 'on' : 'off'), save.force)}${btn('touch', 'Touch: ' + (touch ? 'on' : 'off'), touch)}<p>WASD move, drag or arrows for camera, Shift sprint, Space vault or interact, 1, 2 and 3 abilities. Each ability use pays 10 coins and 5 XP.</p>`;
  if (tab == 'load') h += '<p>Survivor ' + save.surv.map(n => btn('s:' + n, SURV[n][0], save.s == n)).join('') + '<br>Killer ' + save.kill.map(n => btn('k:' + n, KILL[n][0], save.k == n)).join('') + `</p><p>${SURV[save.s][0]} kit: all three are equipped (keys 1, 2, 3)</p>` + Object.keys(AB).filter(a => AB[a][2] == save.s).map(a => btn('ab:' + a, `<b>${AB[a][0]}</b><br>${AB[a][1]}`, 1)).join('') + `<p>Skins for ${list[i][0]}</p>` + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => { const ok = unlocked(key, n); return btn('wear:' + n, skinName(key, n) + (ok ? '' : n < 6 ? ' (shop)' : ' (Lv ' + (n - 5) * 25 + ')'), eq(key) == n, !ok); }).join('');
  if (tab == 'shop') {
    h += '<p>' + SURV.map((c, n) => btn('see:s' + n, c[0], key == 's' + n)).join('') + KILL.map((c, n) => btn('see:k' + n, c[0], key == 'k' + n)).join('') + '</p>';
    if (!have) h += btn('buy', `Unlock ${list[i][0]}: ${list[i][1]} coins`, 0, save.coins < list[i][1]);
    h += '<p>Skins (tap to preview)</p>' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => btn('skin:' + n, skinName(key, n) + (n > 0 && n < 6 && !unlocked(key, n) ? ': ' + PRICE[n] : ''), prev.skin == n)).join('');
    if (have) h += '<p>' + (unlocked(key, prev.skin) ? btn('equip', 'Equip skin', 0, eq(key) == prev.skin) : prev.skin < 6 ? btn('getskin', `Buy for ${PRICE[prev.skin]} coins`, 0, save.coins < PRICE[prev.skin]) : `Unlocks free at level ${(prev.skin - 5) * 25}`) + '</p>';
  }
  screen(h); showHero();
  if (tab == 'play') {
    const row = $('ui').querySelector('.row'), view = document.createElement('div');
    const show = id => { view.innerHTML = card(id, 156) + `<b>${MAPS[id][0]}</b>`; };
    show(0); row.before(view);
    row.querySelectorAll('button').forEach((b, idx) => { b.insertAdjacentHTML('afterbegin', card(idx, 62)); for (const n of ['pointerenter', 'focus', 'pointerdown']) b.addEventListener(n, () => show(idx)); });
    const tb = document.createElement('button'); tb.textContent = '🧪 TESTING MODE'; tb.style.borderColor = '#7df9ff';
    tb.onclick = e => {
      e.stopPropagation(); audio();
      screen('<h1>Testing Mode</h1><p>Pick a map. No bots, and nothing you try here is saved.</p><div class="row"></div>');
      const r = $('ui').querySelector('.row');
      MAPS.forEach((m, idx) => { const c = document.createElement('button'); c.innerHTML = card(idx, 62) + m[0]; c.onclick = v => { v.stopPropagation(); startTest(idx); }; r.appendChild(c); });
      const back = document.createElement('button'); back.textContent = 'Back'; back.onclick = v => { v.stopPropagation(); lobby(); }; $('ui').appendChild(back);
    };
    const tabs = $('ui').querySelector('[data-a="tab:play"]'); if (tabs) tabs.after(tb);
  }
}

$('ui').onclick = e => {
  const b = e.target.closest('button'); if (!b || state == 'voting' || !b.dataset.a) return; audio();
  const [a, x] = b.dataset.a.split(':'), see = k => prev = { key: k, skin: eq(k) };
  if (a == 'tab') { tab = x; votes = null; } if (a == 'force') save.force = !save.force; if (a == 'touch') touch = !touch; if (a == 's') { save.s = +x; see('s' + x); } if (a == 'k') { save.k = +x; see('k' + x); }
  if (a == 'ab' && !save.load.includes(x)) save.load = [save.load[1], x];
  if (a == 'see') see(x); if (a == 'skin') prev.skin = +x; if (a == 'wear' && unlocked(prev.key, +x)) save.eq[prev.key] = prev.skin = +x; if (a == 'equip') save.eq[prev.key] = prev.skin;
  if (a == 'getskin') { const c = PRICE[prev.skin]; if (save.coins >= c) { save.coins -= c; save.skins[prev.key] = [...owned(prev.key), prev.skin]; save.eq[prev.key] = prev.skin; tone(988, 1319, .3); } }
  if (a == 'buy') { const t = prev.key[0] == 's', i = +prev.key[1], c = (t ? SURV : KILL)[i][1], l = save[t ? 'surv' : 'kill']; if (save.coins >= c && !l.includes(i)) { save.coins -= c; l.push(i); tone(988, 1319, .3); } }
  if (a == 'vote') { votes = MAPS.map(() => 0); votes[x]++; for (let i = 0; i < 5; i++) votes[Math.random() * MAPS.length | 0]++; lobby(); state = 'voting'; const top = Math.max(...votes), win = pickOne([...MAPS.keys()].filter(i => votes[i] == top)); $('ui').insertAdjacentHTML('afterbegin', `<h1>${MAPS[win][0]}</h1>`); $('ui').scrollTop = 0; setTimeout(() => { votes = null; prev = null; start(win); }, 1800); return; }
  store(); lobby();
};

const xbtn = document.createElement('button'), panel = document.createElement('div');
xbtn.id = 'xbtn'; xbtn.textContent = 'X'; xbtn.setAttribute('aria-label', 'Exit Testing Mode'); panel.id = 'cmd'; xbtn.hidden = panel.hidden = true; document.body.append(xbtn, panel);
const nearestFree = (x, y) => reachable().map(center).reduce((a, b) => Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a);
function dummyRig(key) {
  const o = rig(key, 0), straw = M('#c9a060'), wood = M('#6a4525'); let n = 0;
  o.traverse(c => { if (c.isMesh) c.material = n++ % 4 ? straw : wood; });
  if (o.userData.wpn) o.userData.wpn.visible = false;
  for (let i = 0; i < 3; i++) { const t = P(o.userData.hips, CYL, M(i % 2 ? '#eeeeee' : '#cc2222'), .27 + i * .012, 1.5, 0, .5 - i * .16, .02, .5 - i * .16); t.rotation.z = 1.5708; }
  return o;
}
function wipe() { for (const k of ['gadgets', 'traps', 'darts', 'auras', 'decoys', 'fakes', 'clouds', 'shots', 'fx', 'pops']) S[k] = []; for (const o of dyn.values()) scene.remove(o); dyn.clear(); }
function become(role, type) {
  const at = { x: S.me.x, y: S.me.y }, h = test.home, me = actor(at, { me: true, type, cd: [0, 0, 0], hp: 4, downs: 0, bleed: 0, help: 0, out: false, dead: false, name: 'You', atk: 0, wind: 0, sense: 0, unstop: 0, blind: 0, lunge: 0, rush: 0, slow: 0, ab: KIT[type] || [] });
  const dm = actor(h, { me: false, dummy: true, type: role == 's' ? 0 : 2, cd: [9, 9, 9], hp: 4, downs: 0, bleed: 0, help: 0, out: false, dead: false, name: 'Training Dummy', atk: 0, wind: 0, sense: 0, unstop: 0, blind: 0, lunge: 0, rush: 0, ab: [] });
  wipe(); for (const g of S.gens) g.n = 0;
  if (role == 's') { S.surv = [me]; S.me = me; S.k = dm; save.s = type; } else { S.surv = [dm]; S.me = S.k = me; save.k = type; }
  dyn.set(dm, dummyRig(role == 's' ? 'k0' : 's2')); scene.add(dyn.get(dm)); test.role = role; renderPanel();
}
function startTest(map) {
  audio(); test = { snap: JSON.stringify(save), freeze: true, nocd: true, t: 210, role: 's', open: !touch, tick: 0 }; window.SANDBOX = true; save.force = false; start(map);
  test.home = nearestFree(WW / 2, WH / 2); const p = nearestFree(test.home.x - 140, test.home.y); S.me.x = p.x; S.me.y = p.y; yaw = Math.atan2(test.home.y - p.y, test.home.x - p.x);
  become('s', save.s); S.pops = []; pop(S.me, 'Testing Mode: no bots, no match end', true); xbtn.hidden = panel.hidden = false;
}
function exitTest() {
  if (!test) return; const snap = JSON.parse(test.snap); for (const k in save) delete save[k]; Object.assign(save, snap); test = null; window.SANDBOX = false;
  xbtn.hidden = panel.hidden = true; $('pad').hidden = true; hit.style.display = 'none'; chk = null; keys = {}; held = {}; stick = { x: 0, y: 0 }; joy = null; wipe(); state = 'lobby'; prev = null; store(); lobby();
}
xbtn.onclick = () => { audio(); exitTest(); }; addEventListener('keydown', e => { if (e.code == 'Escape' && test) exitTest(); });
function renderPanel() {
  if (!test) return; const killer = test.role == 'k', key = test.role + S.me.type;
  const row = (title, list) => { const h = document.createElement('h4'); h.textContent = title; body.appendChild(h); for (const [label, on, fn] of list) { const b = document.createElement('button'); b.textContent = label; if (on) b.className = 'on'; b.onclick = () => { b.blur(); audio(); fn(); renderPanel(); }; body.appendChild(b); } };
  const top = panel.querySelector('#cmdb'), scroll = top ? top.scrollTop : 0; panel.innerHTML = '';
  const head = document.createElement('button'); head.textContent = 'COMMAND PANEL ' + (test.open ? '▲' : '▼'); head.onclick = () => { head.blur(); test.open = !test.open; renderPanel(); }; panel.appendChild(head);
  const body = document.createElement('div'); body.id = 'cmdb'; body.hidden = !test.open; panel.appendChild(body);
  const time = v => { S.t = test.t = v; };
  row('Clock', [['Freeze / Infinite: ' + (test.freeze ? 'ON' : 'OFF'), test.freeze, () => { test.freeze = !test.freeze; test.t = S.t; }], ['3:30', 0, () => time(210)], ['1:00', 0, () => time(60)], ['0:15', 0, () => time(15)], ['+30s', 0, () => time(S.t + 30)], ['LMS cue', S.lms, () => { S.lms = !S.lms; S.lmsBanner = S.lms ? 2.8 : 0; if (S.lms) [55, 82, 110].forEach(f => tone(f, f * .97, 2.2, .18, 0, 'sawtooth')); }]]);
  row('Survivor', SURV.map((c, i) => [c[0], !killer && S.me.type == i, () => become('s', i)]));
  row('Killer', KILL.map((c, i) => [c[0], killer && S.me.type == i, () => become('k', i)]));
  row('Skin / Milestone', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => [skinName(key, n), eq(key) == n, () => { save.eq[key] = n; wipe(); dyn.set(killer ? S.surv[0] : S.k, dummyRig(killer ? 's2' : 'k0')); scene.add(dyn.get(killer ? S.surv[0] : S.k)); }]));
  row('Tools', [['Zero cooldown: ' + (test.nocd ? 'ON' : 'OFF'), test.nocd, () => test.nocd = !test.nocd], ['Clear Gadgets / Reset Dummy', 0, () => { const m = S.me; wipe(); const d = killer ? S.surv[0] : S.k; Object.assign(d, { x: test.home.x, y: test.home.y, hp: 4, stun: 0, slow: 0, root: 0 }); dyn.set(d, dummyRig(killer ? 's2' : 'k0')); scene.add(dyn.get(d)); Object.assign(m, { hp: 4, downs: 0, stun: 0, root: 0, slow: 0, cd: [0, 0, 0] }); for (const g of S.gens) g.p = 0; S.made = 0; for (const g of S.gates) { g.p = 0; g.open = false; } }], ...(killer ? [] : [['Dummy hits me', 0, () => { const m = S.me, d = S.k, x = d.x, y = d.y; d.x = m.x + 30; d.y = m.y; m.iframe = 0; hurt(m); d.x = x; d.y = y; }]])]);
  body.scrollTop = scroll;
}

/* ===== Input ===== */
for (const id of ['act', 'run', 'a1', 'a2', 'a3']) {
  const e = document.createElement('button'); e.id = id;
  e.onpointerdown = v => { v.preventDefault(); audio(); e.setPointerCapture(v.pointerId); if (state != 'play') return; if (id == 'a1') ability(0); else if (id == 'a2') ability(1); else if (id == 'a3') ability(2); else { if (id == 'act') pressChk(); held[id] = true; } };
  e.onpointerup = e.onpointercancel = () => held[id] = false;
  $('pad').appendChild(e);
}
let joy = null, look = null, yaw = 0;
C.addEventListener('pointerdown', e => { C.setPointerCapture(e.pointerId); if (touch && !joy && e.clientX < innerWidth / 2) joy = { id: e.pointerId, x: e.clientX, y: e.clientY }; else look = { id: e.pointerId, x: e.clientX }; });
C.addEventListener('pointermove', e => { if (look && look.id == e.pointerId) { yaw += (e.clientX - look.x) * .008; look.x = e.clientX; } if (!joy || joy.id != e.pointerId) return; const x = (e.clientX - joy.x) / 50, y = (e.clientY - joy.y) / 50, l = Math.max(1, Math.hypot(x, y)); stick = { x: x / l, y: y / l }; });
for (const n of ['pointerup', 'pointercancel']) C.addEventListener(n, e => { if (look && look.id == e.pointerId) look = null; if (joy && joy.id == e.pointerId) { joy = null; stick = { x: 0, y: 0 }; } });
for (const n of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault());
addEventListener('keydown', e => { if (state != 'play') return; e.preventDefault(); audio(); keys[e.code] = true; if (!e.repeat) { if (e.code == 'Digit1') ability(0); if (e.code == 'Digit2') ability(1); if (e.code == 'Digit3') ability(2); } });
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('blur', () => { keys = {}; held = {}; joy = null; stick = { x: 0, y: 0 }; });

/* ===== 3D Engine & Smooth Pose Animation ===== */
const T3 = THREE, ren = new T3.WebGLRenderer({ canvas: $('gl'), antialias: true }), scene = new T3.Scene(), cam = new T3.PerspectiveCamera(65, 1, .1, 120), V = new T3.Vector3;
ren.shadowMap.enabled = true; ren.shadowMap.type = T3.PCFSoftShadowMap;
scene.fog = new T3.FogExp2(0x101820, .035); scene.background = scene.fog.color;
function resize() { const d = Math.min(devicePixelRatio || 1, 2); ren.setPixelRatio(d); ren.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); C.width = innerWidth * d; C.height = innerHeight * d; g.setTransform(d, 0, 0, d, 0, 0); }
addEventListener('resize', resize); resize();

const mats = {}, M = (c, o) => mats[c + JSON.stringify(o || 0)] || (mats[c + JSON.stringify(o || 0)] = new T3.MeshStandardMaterial({ color: c, roughness: .75, metalness: .1, ...o }));
const BOX = new T3.BoxGeometry(1, 1, 1), CYL = new T3.CylinderGeometry(.5, .5, 1, 12), CONE = new T3.ConeGeometry(.5, 1, 10), BALL = new T3.SphereGeometry(.5, 14, 10), RING = new T3.TorusGeometry(.5, .08, 6, 20);
function P(parent, geo, mat, x, y, z, sx, sy, sz) { const o = new T3.Mesh(geo, mat); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = true; parent.add(o); return o; }

function rig(key, skin) {
  const killer = key[0] == 'k', id = +key[1], shop = skin > 0 && skin < 6 ? SHOP[key][skin - 1] : 0, tier = skin > 5 ? skin - 5 : 0, base = shop ? shop[1] : DEF[key][0], acc = shop ? shop[2] : DEF[key][1],
    body = M(base, { roughness: .75, metalness: .15 }), armor = M(base, { roughness: .35, metalness: .75 }), dk = M('#15141a'), steel = M('#c8d0d8', { metalness: .9, roughness: .25 }), skinM = M('#d9a878'), bone = M('#e8e2d2', { roughness: .5 }),
    glowM = M(acc, { emissive: acc, emissiveIntensity: .8 }), prestige = M(id % 2 ? '#241040' : '#e8b838', { metalness: .95, roughness: .22, emissive: id % 2 ? '#3a1470' : '#3a2800' });
  const g = new T3.Group, hips = new T3.Group; g.add(hips);
  const u = { anim: [], ult: [], hips, legs: [], arms: [], flow: [], tend: [], killer, lean: 0, float: 0, drone: null, always: false, rate: .25, trail: skin ? acc : null, gait: 0 };
  const B = (m, x, y, z, a, b, c, par = hips) => P(par, BOX, m, x, y, z, a, b, c), C3 = (m, x, y, z, a, b, c, par = hips) => P(par, CYL, m, x, y, z, a, b, c), S3 = (m, x, y, z, a, b, c, par = hips) => P(par, BALL, m, x, y, z, a, b, c), N = (m, x, y, z, a, b, c, par = hips) => P(par, CONE, m, x, y, z, a, b, c);
  const limb = (x, y, z, m, len, w, end, ew) => { const l = new T3.Group; l.position.set(x, y, z); C3(m, 0, -len * .25, 0, w, len * .5, w, l); C3(m, 0, -len * .73, 0, w * .85, len * .46, w * .85, l); S3(armor, 0, -len * .5, 0, w, w, w, l); B(end, .04, -len, 0, ew, ew * .7, ew * .85, l); hips.add(l); return l; };
  const wide = [.46, .54, .82, .54, .48, .56, .5, .86][killer ? 5 + id : id], tall = killer && id != 1 ? 1.12 : 1, end = killer ? (id == 1 ? bone : dk) : skinM;
  if (!(killer && id == 1)) u.legs = [-1, 1].map(n => limb(0, .95, n * wide * .3, dk, .9, wide * .36, id == 2 ? armor : dk, !killer && id == 2 ? .38 : .28));
  u.arms = [-1, 1].map(n => limb(0, 1.75 * tall, n * (wide * .5 + .14), body, .84 * tall, id == 2 ? .27 : .17, end, .2));
  C3(body, 0, 1.42 * tall, 0, .42, .76 * tall, wide); B(armor, .07, 1.55 * tall, 0, .34, .4, wide * .82); C3(dk, 0, 1.02, 0, .44, .14, wide * 1.02);
  const hy = 2.14 * tall; S3(killer ? dk : skinM, .02, hy, 0, .44, .48, .42);
  const eyes = (y, w, h) => [-.09, .09].forEach(z => B(glowM, .23, y, z, .03, h, w));
  if (key == 's0') { B(glowM, .22, hy + .03, 0, .06, .11, .4); S3(body, -.05, hy + .1, 0, .5, .36, .48); for (const n of [-.14, .14]) { const t = new T3.Group; t.position.set(-.2, 1.82, n); B(glowM, -.35, 0, 0, .7, .04, .12, t); hips.add(t); u.flow.push(t); } for (const l of u.legs) { B(steel, -.02, -.78, 0, .26, .22, .24, l); N(glowM, -.18, -.86, 0, .12, .22, .12, l).rotation.z = 1.9; } P(u.arms[1], RING, glowM, 0, -.68, 0, .34, .34, .3).rotation.x = 1.57; }
  if (key == 's1') { B(M('#f4f7f8'), -.36, 1.48, 0, .32, .68, .56); B(glowM, -.54, 1.48, 0, .03, .4, .12); B(glowM, -.54, 1.48, 0, .03, .12, .4); for (const a of u.arms) { S3(M('#f4f7f8'), 0, 0, 0, .36, .24, .36, a); B(glowM, 0, .12, 0, .2, .03, .06, a); B(glowM, 0, .12, 0, .06, .03, .2, a); } B(glowM, .22, hy + .04, 0, .05, .08, .34); B(M('#f4f7f8'), .2, hy - .1, 0, .08, .18, .3); S3(M('#f4f7f8'), 0, hy + .14, 0, .48, .3, .46); u.drone = new T3.Group; S3(steel, 0, 0, 0, .24, .16, .24, u.drone); S3(glowM, .11, 0, 0, .07, .07, .07, u.drone); B(dk, 0, .1, 0, .42, .02, .05, u.drone); g.add(u.drone); }
  if (key == 's2') { for (const n of [-1, 1]) { S3(armor, 0, 1.86, n * .55, .54, .38, .46); N(steel, 0, 2.1, n * .55, .14, .26, .14); } for (const a of u.arms) { C3(armor, 0, -.66, 0, .38, .44, .38, a); B(steel, .1, -.86, 0, .34, .26, .34, a); B(glowM, .28, -.86, 0, .03, .06, .26, a); } for (let n = 0; n < 9; n++) { const a = n * .7; N(steel, Math.cos(a) * .28, 1.02, Math.sin(a) * .46, .09, .18, .09).rotation.set(Math.sin(a) * 1.57, 0, -Math.cos(a) * 1.57); } for (let n = 0; n < 4; n++) B(M('#3a1a0a'), -.14 + n * .1, hy + .3, 0, .09, .18 - n * .02, .07); }
  if (key == 's3') { for (const n of [-.17, .17]) { B(M('#4a3018'), .25, 1.5, n, .04, .66, .07); P(hips, RING, steel, .22, hy + .18, n * .65, .2, .2, .3).rotation.y = 1.57; S3(glowM, .23, hy + .18, n * .65, .04, .13, .13); } S3(M('#e8c020', { metalness: .4 }), -.02, hy + .2, 0, .5, .3, .5); B(armor, -.36, 1.45, 0, .3, .6, .52); for (const n of [-.2, .2]) { C3(steel, -.42, 2.1, n, .04, .8, .04); S3(glowM, -.42, 2.52, n, .09, .09, .09); } C3(steel, -.54, 1.4, 0, .12, .55, .12); B(dk, .02, -.62, .11, .26, .3, .06, u.arms[0]); B(glowM, .02, -.62, .145, .2, .22, .01, u.arms[0]); }
  if (key == 's4') { N(body, -.05, hy + .16, 0, .72, .7, .68); S3(dk, .08, hy, 0, .4, .42, .38); eyes(hy + .03, .1, .025); for (let n = 0; n < 6; n++) { const t = new T3.Group; t.position.set(-.22, 1.82, -.3 + n * .12); B(body, -.05, -.55 - (n % 2) * .14, 0, .04, 1.1 + (n % 2) * .28, .12, t); hips.add(t); u.flow.push(t); } for (const n of [-.3, 0, .3]) B(M('#3a2a1a'), .2, .98, n, .14, .18, .16); u.trail = u.trail || '#3a2a55'; u.always = true; }
  if (key == 'k0') { u.lean = -.32; S3(bone, .14, hy, 0, .3, .46, .36); eyes(hy + .05, .08, .06); B(dk, .3, hy + .1, .04, .01, .3, .015).rotation.x = .4; for (let n = 0; n < 4; n++) B(dk, .29, hy - .13, -.09 + n * .06, .02, .09, .015); for (let n = 0; n < 11; n++) { const t = new T3.Group; t.position.set(n < 7 ? -.22 : .2, 1.3, n < 7 ? -.3 + n * .1 : (n < 9 ? -.3 : .3) + (n % 2) * .08); B(body, 0, -.45, 0, .05, .9 + (n % 3) * .16, .1, t); hips.add(t); u.flow.push(t); } for (const n of [-1, 1]) N(body, -.06, 2.12, n * .24, .2, .4, .2); const a = u.wpn = new T3.Group; u.arms[1].add(a); C3(dk, .08, -.98, 0, .09, .3, .09, a).rotation.z = 1.57; B(steel, .76, -.98, 0, 1.2, .22, .05, a); for (let n = 0; n < 6; n++) N(steel, .35 + n * .18, -.82, 0, .1, .16, .05, a); u.trail = u.trail || '#2a0508'; u.always = true; }
  if (key == 'k1') { u.float = .45; N(body, -.04, hy + .18, 0, .8, .8, .74); eyes(hy, .09, .05); N(body, 0, 1.15, 0, .75, .9, .75).rotation.x = Math.PI; S3(glowM, .2, 1.55, 0, .16, .3, .26); for (let n = 0; n < 8; n++) { const t = new T3.Group, a = n * .785; t.position.set(Math.cos(a) * .2, 1, Math.sin(a) * .2); N(M(base, { transparent: true, opacity: .75 }), 0, -.55, 0, .17, 1.2 + (n % 3) * .2, .17, t).rotation.x = Math.PI; hips.add(t); u.tend.push(t); } for (const a of u.arms) for (const n of [-.09, 0, .09]) N(bone, .12, -1.08, n, .05, .34, .05, a).rotation.z = 2.4; u.trail = acc; u.always = true; }
  if (key == 'k2') { const iron = M('#3a3a40', { metalness: .9, roughness: .45 }); for (let n = 0; n < 10; n++) { const a = n * .628; C3(iron, Math.cos(a) * .3, hy, Math.sin(a) * .3, .035, .68, .035); } for (const y of [-.34, .34]) P(hips, RING, iron, 0, hy + y, 0, .62, .62, .7).rotation.x = 1.57; eyes(hy, .1, .05); for (const n of [-1, 1]) { B(armor, 0, 2.08, n * .58, .62, .3, .46); for (let c = 0; c < 4; c++) P(hips, RING, iron, .24, 1.9 - c * .14, n * (.5 - c * .11), .16, .16, .3).rotation.y = c % 2 * 1.57; } for (let n = 0; n < 3; n++) B(M('#ff7a10', { emissive: '#ff5500' }), .25, 1.62 - n * .13, 0, .03, .06, .44); const a = u.wpn = new T3.Group; u.arms[1].add(a); C3(dk, .55, -.94, 0, .1, 1.5, .1, a).rotation.z = 1.57; B(iron, 1.3, -.94, 0, .5, .6, .55, a); for (const [x, y, z, rx, rz] of [[1.3, -.54, 0, 0, 0], [1.3, -1.34, 0, 0, 3.14], [1.65, -.94, 0, 0, -1.57], [1.3, -.94, .37, 1.57, 0], [1.3, -.94, -.37, -1.57, 0]]) N(steel, x, y, z, .18, .3, .18, a).rotation.set(rx, 0, rz); }
  dress3d({ key, skin, tier, u, g, hips, B, C3, S3, N, hy, tall, wide, acc, body, armor, dk, steel, bone, glowM, prestige });
  if (killer) g.scale.setScalar(id == 2 ? 1.32 : 1.18);
  g.userData = u; return g;
}

const lerp = (a, b, t) => a + (b - a) * t;
function pose(o, t, move, e, dt = .016) {
  const u = o.userData;
  if (e) { u.hips.rotation.x = u.hips.rotation.y = 0; }
  u.anim.forEach(f => f(t * (u.boost || 1)));
  const blend = 1 - Math.exp(-16 * Math.min(.05, dt || .016));
  u.gait = lerp(u.gait || 0, move ? 1 : 0, blend);
  const w = u.gait, s = Math.sin(t * 11) * .78 * w;
  u.legs.forEach((l, n) => { l.rotation.z = lerp(l.rotation.z, n ? -s : s, blend); });
  let arm0Tgt = -s * .7 + u.lean * -.6, arm1Tgt = s * .7 + (u.killer ? .35 : 0);
  if (e) {
    if (e.wind > 0) arm1Tgt = 2.7;
    else if (e.atk > 1.1) arm1Tgt = .15;
    if (e.help > 0 || (S && S.bar != null && e == S.me)) arm0Tgt = arm1Tgt = 1.2 + Math.sin(t * 14) * .2;
    if (e.cast > 0) { arm0Tgt = e.pose[0]; arm1Tgt = e.pose[1]; }
  }
  u.arms[0].rotation.z = lerp(u.arms[0].rotation.z, arm0Tgt, blend);
  u.arms[1].rotation.z = lerp(u.arms[1].rotation.z, arm1Tgt, blend);
  const bobY = Math.abs(s) * .09 + (u.float ? u.float * .5 + Math.sin(t * 2.4) * .12 : Math.sin(t * 2.4) * .015);
  u.hips.position.y = lerp(u.hips.position.y, bobY, blend);
  u.hips.scale.y = 1 + Math.sin(t * 2.4) * .012;
  u.hips.rotation.z = lerp(u.hips.rotation.z, u.lean - w * .14, blend);
  u.flow.forEach((f, n) => { f.rotation.z = lerp(f.rotation.z, -(w * .85 + .08) - Math.sin(t * (w > .3 ? 9 : 2.2) + n) * .12, blend); });
  u.tend.forEach((f, n) => { f.rotation.z = lerp(f.rotation.z, -(w * .5) + Math.sin(t * 3 + n) * .3, blend); f.rotation.x = lerp(f.rotation.x, Math.cos(t * 2.3 + n) * .3, blend); });
  if (u.drone) { u.drone.position.set(-.1 + Math.sin(t * 1.7) * .15, 2.55 + Math.sin(t * 3) * .1, .65); u.drone.rotation.y = t; }
  if (!e) return;
  const arm = u.arms[1].rotation, off = u.arms[0].rotation;
  if (e.punch > 0) {
    const p = 1 - e.punch / .65, ease = (a, b, f) => a + (b - a) * Math.min(1, Math.max(0, f));
    if (p < .4) { const f = p / .4; u.hips.rotation.y = ease(0, -.9, f); arm.z = ease(arm.z, -1, f); off.z = ease(off.z, 1.2, f); u.hips.position.y -= .12 * f; }
    else if (p < .65) {
      const f = (p - .4) / .12; u.hips.rotation.y = ease(-.9, .8, f); arm.z = ease(-1, 2.1, f); off.z = -.4; u.hips.position.y += ease(-.12, .16, f);
      if (!e.hit && f >= 1) { e.hit = true; ring.position.set((e.x + Math.cos(e.a) * 22) * K, 1.9, (e.y + Math.sin(e.a) * 22) * K); ring.rotation.y = Math.PI / 2 - e.a; ring.userData.t = .35; spark({ x: e.x + Math.cos(e.a) * 22, y: e.y + Math.sin(e.a) * 22 }, '#ffcc33', 35, 1.8); hiss(.2, .4); S.shake = .35; }
    } else { const f = (p - .65) / .35; u.hips.rotation.y = ease(.8, 0, f); arm.z = ease(2.1, arm.z, f); }
  }
  if (e == S.k && e.stun > 0) { u.hips.rotation.x = Math.sin(t * 6) * .3; u.hips.rotation.z = u.lean + Math.cos(t * 4.5) * .25; o.rotation.y += Math.sin(t * 3) * .35; arm.z = .5 + Math.sin(t * 8) * .5; arm.x = -.7; off.z = .5 + Math.cos(t * 7) * .5; off.x = .7; }
  else if (e == S.k) { arm.x = off.x = 0; }
}

const bits = [...Array(160)].map(() => { const o = P(scene, BOX, M('#ffffff'), 0, -9, 0, .09, .09, .09); o.castShadow = false; return { o, l: 0, vx: 0, vy: 0, vz: 0 }; }); let bi = 0;
const glow = {}, G = c => glow[c] || (glow[c] = new T3.MeshBasicMaterial({ color: c }));
function spark(e, c, n, y = 1) { while (n--) { const b = bits[bi = (bi + 1) % 160]; b.o.material = G(c); b.o.position.set(e.x * K + R(.4, -.4), y + R(.5), e.y * K + R(.4, -.4)); b.vx = R(2, -2); b.vy = R(2.5); b.vz = R(2, -2); b.l = R(.9, .3); } }

const hemi = new T3.HemisphereLight(0x8899cc, 0x221a14, .55), moon = new T3.DirectionalLight(0xaabbee, .55), torch = new T3.SpotLight(0xfff0cc, 1.6, 26, .5, .5), pl = [...Array(6)].map(() => new T3.PointLight(0xffaa66, 0, 14));
const stain = new T3.SpotLight(0xff1111, 0, 13, .45, .6), rim = new T3.DirectionalLight(0x5588ff, .5);
moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); Object.assign(moon.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, far: 90 }); moon.shadow.bias = -.001;
scene.add(hemi, moon, moon.target, torch, torch.target, stain, stain.target, rim, rim.target, ...pl);

const aura = c => { const o = new T3.Mesh(CYL, new T3.MeshBasicMaterial({ color: c, transparent: true, opacity: .45, depthTest: false })); o.scale.set(.8, 2.2, .8); o.renderOrder = 9; o.visible = false; scene.add(o); return o; };
const auraK = aura('#ff1133'), auraS = aura('#44eeff'), tether = new T3.Mesh(CYL, G('#ffcc55')); scene.add(tether);
const ring = new T3.Mesh(RING, new T3.MeshBasicMaterial({ color: '#ffd257', transparent: true, depthWrite: false })); ring.visible = false; scene.add(ring);
const dizzy = new T3.Group, dizzyGold = new T3.MeshBasicMaterial({ color: '#ffe033' }), stars = [0, 1, 2, 3, 4].map(i => { const q = new T3.Group; for (let n = 0; n < 5; n++) { const a = n * 1.2566, c = new T3.Mesh(CONE, dizzyGold); c.scale.set(.13, .24, .06); c.position.set(Math.sin(a) * .15, Math.cos(a) * .15, 0); c.rotation.z = -a; q.add(c); } const mid = new T3.Mesh(BALL, dizzyGold); mid.scale.set(.2, .2, .08); q.add(mid); q.position.set(Math.cos(i * 1.2566) * .75, 0, Math.sin(i * 1.2566) * .75); dizzy.add(q); return q; });
const swirl = new T3.Group; for (let i = 0; i < 26; i++) { const d = new T3.Mesh(BALL, G('#ffffff')), a = i * .55; d.scale.setScalar(.04 + i * .0025); d.position.set(Math.cos(a) * i * .018, 0, Math.sin(a) * i * .018); swirl.add(d); } swirl.position.y = .28; dizzy.add(swirl); dizzy.visible = false; scene.add(dizzy);

let world = new T3.Group, dyn = new Map, fxMap = new Map, fixed = [], snow = null, pools = [], camPos = new T3.Vector3, camLook = new T3.Vector3, camInit = false;
scene.add(world);
const putFx = (key, make) => { let o = fxMap.get(key); if (!o) { o = make(); fxMap.set(key, o); scene.add(o); } o.userData.seen = true; return o; };
const hideFx = () => { for (const o of fxMap.values()) scene.remove(o); fxMap = new Map; };
const upVec = new T3.Vector3(0, 1, 0), stretch = (o, a, b, w) => { const d = b.clone().sub(a), l = d.length() || .01; o.position.copy(a).addScaledVector(d, .5); o.scale.set(w, l, w); o.quaternion.setFromUnitVectors(upVec, d.normalize()); };

function clear() { scene.remove(world); for (const o of dyn.values()) scene.remove(o); dyn = new Map; hideFx(); world = new T3.Group; scene.add(world); fixed = []; heroObj = null; camInit = false; }
function floorTex(col, tile) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.fillStyle = col; x.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 500; i++) { x.fillStyle = i % 2 ? '#ffffff14' : '#00000022'; x.fillRect(R(64), R(64), 2, 2); }
  x.strokeStyle = '#0006'; if (tile == 1) x.strokeRect(0, 0, 64, 64); if (tile == 2) for (let y = 0; y < 64; y += 16) x.strokeRect(-1, y, 66, 16);
  const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.repeat.set(24, 18); return t;
}
function build3D() {
  clear(); snow = null; pools = [];
  scene.fog.color.set(['#101c18', '#14151c', '#1a2630', '#07140f', '#27384a'][mapId]);
  scene.fog.density = [.045, .035, .042, .032, .045][mapId];
  const fm = new T3.MeshStandardMaterial({ map: floorTex(['#24361f', '#4a4d52', '#4a3a2a', '#262b30', '#8ea3b5'][mapId], mapId), roughness: .95 });
  P(world, BOX, fm, WW * K / 2, -.25, WH * K / 2, WW * K, .5, WH * K).castShadow = false;
  for (const w of walls) {
    const x = (w.x + w.w / 2) * K, z = (w.y + w.h / 2) * K, sx = w.w * K, sz = w.h * K;
    if (w.type == 'pillar') { P(world, CYL, M(WC.pillar), x, 2.2, z, sx, 4.4, sz); P(world, BOX, M('#eef6ff'), x, 4.5, z, sx * 1.3, .3, sz * 1.3); continue; }
    if (w.type == 'tree') { P(world, CYL, M('#4a3020'), x, 1.2, z, .6, 2.4, .6); for (let n = 0; n < 3; n++) P(world, CONE, M(n % 2 ? '#1f4a2a' : '#173a22'), x, 2.6 + n * .95, z, 2.8 - n * .6, 1.8, 2.8 - n * .6); continue; }
    const h = w.low ? .9 : w.type == 'edge' ? 2.5 : 3.2;
    P(world, BOX, M(WC[w.type]), x, h / 2, z, sx, h, sz);
    if (w.low) { const wide = w.w > w.h; for (const n of [-.5, .5]) P(world, BOX, M('#e8c040', { emissive: '#554400' }), x + (wide ? n * sx : 0), .85, z + (wide ? 0 : n * sz), .14, 1.7, .14); if (w.type == 'bed') P(world, BOX, M('#eeeeee'), x - sx * .36, 1, z, sx * .2, .14, sz * .8); }
    else if (w.type.startsWith('box')) { const wide = w.w > w.h, n = Math.floor((wide ? sx : sz) / .55); for (let k = 1; k < n; k++) { const d = k * .55 - (wide ? sx : sz) / 2; P(world, BOX, M(WC[w.type], { metalness: .5 }), x + (wide ? d : 0), h / 2, z + (wide ? 0 : d), wide ? .14 : sx + .12, h - .2, wide ? sz + .12 : .14); } }
    else if (w.type == 'cabin') P(world, BOX, M('#2a1a10'), x, h + .15, z, sx + .3, .3, sz + .3);
  }
  if (mapId == 2) for (const [x, z] of [[10, 8], [70, 50]]) { P(world, BOX, M('#d0a020'), x, 6, z, .6, 12, .6); P(world, BOX, M('#d0a020'), x + 3, 12, z, 8, .5, .5); P(world, CYL, M('#222222'), x + 6, 9.5, z, .08, 5, .08); }
  const W2 = WW * K, H2 = WH * K;
  if (mapId == 3) {
    for (const h of hazards) { const o = P(world, CYL, M('#1aff7a', { emissive: '#10cc55', transparent: true, opacity: .75 }), h.x * K, .04, h.y * K, h.r * K * 2, .06, h.r * K * 2); o.castShadow = false; pools.push(o); P(world, RING, M('#d0b020'), h.x * K, .1, h.y * K, h.r * K * 2, h.r * K * 2, 1).rotation.x = 1.57; }
    for (const z of [H2 * .22, H2 * .78]) { P(world, BOX, M('#4a545c', { metalness: .8 }), W2 / 2, 5.6, z, W2 * .9, .2, 1.6); for (const d of [-.75, .75]) P(world, BOX, M('#c8a020'), W2 / 2, 6.1, z + d, W2 * .9, .08, .08); }
    for (let n = 0; n < 4; n++) P(world, RING, G('#33ffcc'), W2 / 2, 3.6 + n * .7, H2 / 2, 12 - n, 12 - n, 1).rotation.x = 1.57;
  }
  if (mapId == 4) {
    for (const [x, y] of [[520, 520], [1560, 1040]]) for (let n = 0; n < 3; n++) P(world, CYL, M('#788694'), x * K, .03 + n * .03, y * K, 9 - n * 2.2, .06, 9 - n * 2.2).castShadow = false;
    const geo = new T3.BufferGeometry, a = new Float32Array(1500); for (let i = 0; i < 1500; i += 3) { a[i] = R(20, -20); a[i + 1] = R(9); a[i + 2] = R(20, -20); }
    geo.setAttribute('position', new T3.BufferAttribute(a, 3)); snow = new T3.Points(geo, new T3.PointsMaterial({ color: '#ffffff', size: .09 })); snow.frustumCulled = false; world.add(snow);
  }
  for (const l of lights) {
    const x = l.x * K, z = l.y * K;
    if (l.fire) { for (let n = 0; n < 4; n++) P(world, CYL, M('#4a2a18'), x, .15, z, .2, 1.4, .2).rotation.set(1.57, n * .8, 0); fixed.push(P(world, CONE, G('#ff8822'), x, .7, z, .8, 1.2, .8)); }
    else { if (mapId == 2) P(world, CYL, M('#222222'), x, 2, z, .15, 4, .15); P(world, BOX, G('#ddeeff'), x, mapId == 2 ? 4 : 3.3, z, .9, .12, .3); }
  }
}

function sync(key, x, y, make) { let o = dyn.get(key); if (!o) { o = make(); dyn.set(key, o); scene.add(o); } o.position.x = x * K; o.position.z = y * K; o.visible = true; return o; }
const group = fn => () => { const q = new T3.Group; fn(q); return q; };
let heroObj = null, heroKey = '';
function showHero() {
  const key = prev ? prev.key : 's' + save.s, skin = prev ? prev.skin : eq(key);
  if (heroKey !== key + skin || !heroObj || !heroObj.parent) {
    if (state != 'lobby') return;
    clear(); scene.fog.color.set('#0c0a12'); scene.fog.density = .05;
    P(world, CYL, M('#3a2c20'), 0, -.3, 0, 14, .3, 14); P(world, CYL, M('#55505a', { metalness: .5 }), 0, 0, 0, 2.2, .3, 2.2); P(world, RING, G('#aa2233'), 0, .17, 0, 4.4, 4.4, 1).rotation.x = 1.57;
    for (let n = 0; n < 9; n++) { const a = n * .7 + 2.6, x = Math.cos(a) * 7, z = Math.sin(a) * 7; if (z > 2) continue; P(world, CYL, M('#3a2418'), x, 1, z, .5, 2, .5); P(world, CONE, M('#163422'), x, 3.4, z, 2.6, 4, 2.6); }
    for (let n = 0; n < 4; n++) P(world, CYL, M('#4a2a18'), 2.8, 0, -1, .2, 1.3, .2).rotation.set(1.57, n * .8, 0);
    fixed.push(P(world, CONE, G('#ff8822'), 2.8, .4, -1, .6, 1, .6));
    heroObj = rig(key, skin); heroObj.position.y = .15; world.add(heroObj); heroKey = key + skin;
  }
}

const text = (t, x, y, size = 14, col = '#fff') => { g.font = `700 ${size}px system-ui`; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#000b'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function project(x, y, h) { V.set(x * K, h, y * K).project(cam); return V.z < 1 && { x: (V.x + 1) * innerWidth / 2, y: (1 - V.y) * innerHeight / 2 }; }

function victory(t, dt) {
  S.winCutscene -= dt; const { hero: o, id, killer, ult, q, stage } = cut, u = o.userData, p = 3.2 - S.winCutscene, e = Math.min(1, p), A0 = u.arms[0].rotation, A1 = () => u.arms[1].rotation;
  for (const d of dyn.values()) d.visible = false;
  tether.visible = auraK.visible = auraS.visible = false; stain.intensity = 0;
  o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.visible = true; pose(o, t, false, null, dt);
  const burst = (n, c, rad, y) => { const a = R(TAU); spark({ x: q.x + Math.cos(a) * rad * 20, y: q.y + Math.sin(a) * rad * 20 }, c, n, y); };
  if (killer && id == 0) { A1().z = 2.9 * e; u.hips.rotation.x = Math.sin(p * 1.6) * .14; if (ult) { burst(4, '#ff2a10', 1.6, .2); if (u.wpn) u.wpn.rotation.z = p < 2.2 ? p * 13 : 0; if (p > 2.2) { A1().z = .5; u.hips.rotation.z = -.45; } } }
  if (killer && id == 1) { o.position.y = e * (ult ? 2 : 1.1); A0.set(1.5 * e, 0, .4); A1().set(-1.5 * e, 0, .4); burst(2, ult ? '#b58cff' : '#59f3ff', 1.1, 1 + o.position.y); if (ult) { cut.beam.visible = true; cut.beam.position.set(0, 6, 0); cut.beam.scale.set(1.4 + Math.sin(t * 9) * .15, 14, 1.4 + Math.sin(t * 9) * .15); } }
  if (killer && id == 2) { const h = ult ? 2.6 : 1.3; A1().z = p < h ? 2.9 * Math.min(1, p / .9) : .25; if (p > h) { const c = cut.ring, d = 1 + (p - h) * 9; c.visible = true; c.position.set(0, .1, 0); c.rotation.x = 1.57; c.scale.set(d, d, .6); S.shake = 1; } if (ult) { burst(3, '#ffb020', .7, 2.8); cut.chains.forEach((c, i) => { c.visible = true; const a = i * .785; c.position.set(Math.cos(a) * 1.7, Math.min(2.6, p * 1.2 + (i % 3) * .3) - .2, Math.sin(a) * 1.7); c.scale.set(.4, .6, .4); c.rotation.y = a + (i % 2) * 1.57; }); } }
  if (!killer) {
    if (ult) { burst(3, SHOP[cut.key][0][2], 1, R(2.5)); const d = 1 + Math.min(.45, p * .3); u.ult.forEach(x => x.scale.set(d, 1, d)); }
    if (id == 0) { const a = p * 3.2; o.position.set(Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3); o.rotation.y = -a - 1.57; pose(o, t, true, null, dt); A0.z = A1().z = 2.7; if (ult) burst(5, '#ffd75a', 1.3, 1); }
    if (id == 1) { A1().z = 2.5 * e; A0.z = .9 * e; const c = cut.prop; c.visible = true; c.material = G('#44ff88'); c.position.set(0, 3.1, 0); c.scale.set(.18, .18, .8 * e); c.rotation.y = t * 2; const h = cut.chains[0]; h.visible = true; h.position.set(0, 3.1, 0); h.scale.set(1.3 * e, 1.3 * e, .5); h.rotation.y = t * 2 + 1.57; }
    if (id == 2) { const pump = Math.max(0, Math.sin(p * 7)); A0.set(.7, 0, 1.9); A1().set(-.7, 0, 1.9 + pump); u.hips.position.y = pump * .12; if (ult) burst(3, '#ff8a20', .5, 2.7); }
    if (id == 3) { A1().z = p < .6 ? p * 4 : 2.4; const c = cut.prop, f = Math.max(0, p - .5) % 1.3 / 1.3; c.visible = true; c.position.set(.5, 1.9 + Math.sin(f * Math.PI) * 2, .55); c.scale.set(.12, .7, .12); c.rotation.z = t * 11; }
    if (id == 4) { o.visible = p > 1.1; if (p < 1.7) burst(8, '#2a1845', .6, R(2)); u.hips.rotation.z = -Math.min(.8, Math.max(0, p - 1.8)); A0.z = A1().z = -.6; if (ult) u.flow.forEach((f, i) => f.rotation.x = Math.sin(t * 5 + i) * .6); }
  }
  if (u.trail && Math.random() < .6) burst(1, u.trail, .5, R(2));
  for (const b of bits) if (b.l > 0) { b.l -= dt; b.vy -= 3 * dt; b.o.position.x += b.vx * dt; b.o.position.y += b.vy * dt; b.o.position.z += b.vz * dt; if (b.l <= 0) b.o.position.y = -9; }
  const a = -.9 + p * .55, d = 6.6 - e * 1.6 + (killer && id == 1 ? 1 : 0), x = q.x * K, z = q.y * K;
  cam.fov = 60; cam.updateProjectionMatrix(); cam.position.set(x + Math.cos(a) * d, 3.4, z + Math.sin(a) * d); cam.lookAt(x, 1.6 + (killer && id == 1 ? e : 0), z);
  o.rotation.y += killer || id != 0 ? -a : 0;
  pl[0].position.set(x + Math.cos(a) * 2, 3.5, z + Math.sin(a) * 2); pl[0].color.set(killer ? '#ff2233' : '#ffe0a0'); pl[0].intensity = 2 + Math.sin(t * 6);
  ren.render(scene, cam); g.clearRect(0, 0, innerWidth, innerHeight);
  text(`${cut.name} ${cut.name == 'You' ? 'win' : 'wins'}${ult ? ' · Level 100' : ''}`, innerWidth / 2, innerHeight * .14, 24, killer ? '#ff5566' : '#ffd257');
  if (S.winCutscene <= 0) { const w = cut.win; scene.remove(stage); cut = null; finishScreen(w); }
}

function draw(t, dt) {
  if (state == 'cut') return victory(t, dt);
  const W = innerWidth, H = innerHeight, play = state == 'play', gl = $('gl');
  g.clearRect(0, 0, W, H);
  for (const b of bits) if (b.l > 0) { b.l -= dt; b.vy -= 3 * dt; b.o.position.x += b.vx * dt; b.o.position.y += b.vy * dt; b.o.position.z += b.vz * dt; if (b.l <= 0) b.o.position.y = -9; }
  for (const f of fixed) f.scale.y = 1 + Math.sin(t * 14) * .25;

  if (!play) {
    tether.visible = auraK.visible = auraS.visible = dizzy.visible = ring.visible = false; stain.intensity = 0;
    if (fxMap.size) hideFx();
    if (heroObj) {
      heroObj.rotation.y = -1.57 + Math.sin(t * .5) * 1.2;
      pose(heroObj, t, false, null, dt);
      if (heroObj.userData.trail && Math.random() < heroObj.userData.rate) spark({ x: 0, y: 0 }, heroObj.userData.trail, 1, R(2));
    }
    cam.position.set(0, 2.6, cam.aspect < 1 ? 8 : 6); cam.lookAt(0, cam.aspect < 1 ? -.8 : -.2, 0);
    pl[0].position.set(2.8, 1.5, -1); pl[0].color.set('#ff8833'); pl[0].intensity = 2;
    pl[1].position.set(-3, 3, 3); pl[1].color.set('#6688ff'); pl[1].intensity = 1;
    for (let i = 2; i < 6; i++) pl[i].intensity = 0;
    torch.intensity = .8; torch.position.set(0, 6, 3); torch.target.position.set(0, 0, 0);
    moon.position.set(5, 15, 8); moon.target.position.set(0, 0, 0);
    ren.render(scene, cam); return;
  }

  const me = S.me, m = (me.out || me.dead) && S.surv.find(v => !v.out && !v.dead) || me, k = S.k;
  const fov = m.dashT > 0 || m.boost > 0 || keys.ShiftLeft || held.run ? 73 : 65;
  cam.fov += (fov - cam.fov) * .1; cam.updateProjectionMatrix();
  gl.style.transform = S.shake > 0 ? `translate(${R(8, -8)}px,${R(8, -8)}px) scale(1.03)` : '';

  for (const o of dyn.values()) o.visible = false;
  for (const o of fxMap.values()) o.userData.seen = false;

  const actors = (e, key, skin, moving) => {
    const o = sync(e, e.x, e.y, () => rig(key, skin)), u = o.userData;
    let da = (-e.a - o.rotation.y + Math.PI) % TAU - Math.PI; if (da < -Math.PI) da += TAU;
    o.rotation.y += da * (1 - Math.exp(-18 * Math.min(.05, dt || .016)));
    o.position.y = e.vault ? Math.sin(e.vault.t * Math.PI) * 1.3 : 0;
    pose(o, t, moving, e, dt);
    if ((moving || u.always) && u.trail && !(e.cloak > 0) && Math.random() < u.rate * .6) spark(e, u.trail, 1, R(1.8));
    return o;
  };
  const moved = e => { const spd = e.last ? D(e, e.last) / Math.max(.004, dt) : 0; e.last = { x: e.x, y: e.y }; return spd > 18; };

  for (const e of S.surv) {
    if (e.out || e.dead) continue;
    const o = actors(e, 's' + e.type, e.me ? eq('s' + e.type) : 0, moved(e));
    o.rotation.x = e.hp <= 0 ? 1.45 : 0; if (e.hp <= 0) o.position.y = .35;
    const hide = e.cloak > 0;
    if (hide != !!o.userData.hidden) { o.userData.hidden = hide; o.traverse(c => { if (c.isMesh) { c.userData.m = c.userData.m || c.material; c.material = hide ? G('#557799') : c.userData.m; if (hide) c.material.wireframe = true; } }); }
    if (hide && k.me) o.visible = false;
    if (e.hp > 0 && e.hp < 4 && Math.random() < dt * (4 - e.hp)) spark(e, '#aa0011', 1, .3);
  }
  actors(k, 'k' + k.type, k.me ? eq('k' + k.type) : 0, moved(k));
  if (k.unstop > 0) spark(k, '#ff5511', 3);
  for (const d of S.decoys) actors(d, 's' + d.type, d.skin || 0, true);
  for (const f of S.fakes) actors(f, 'k' + k.type, f.skin || 0, false);

  for (const q of S.gens) { const o = sync(q, q.x, q.y, group(p => { P(p, BOX, M('#4a4e50', { metalness: .7 }), 0, .5, 0, 1.5, 1, 1); P(p, CYL, M('#8a8a90', { metalness: .8 }), -.4, 1.3, 0, .35, .8, .35); p.userData.bulb = P(p, BALL, G('#882222'), .4, 1.25, 0, .4, .4, .4); })); o.userData.bulb.material = G(q.p >= 1 ? '#ffee66' : '#882222'); if (q.p > 0 && q.p < 1 && Math.random() < dt * 8) spark(q, '#ffcc44', 1, 1); }
  for (const q of S.gates) { const o = sync(q, q.x, q.y, group(p => { for (const z of [-1.3, 1.3]) P(p, BOX, M('#333333', { metalness: .6 }), 0, 1.8, z, .4, 3.6, .4); P(p, BOX, M('#c9a227'), 0, 3.7, 0, .4, .3, 3); p.userData.door = P(p, BOX, M('#555a60', { metalness: .7 }), 0, 1.6, 0, .2, 3.2, 2.2); })); o.userData.door.visible = !q.open; if (q.open) spark(q, '#ccddff', 1, R(2)); }
  for (const q of S.traps) {
    if (q.kind == 'bear' && !dyn.has(q)) { const d = bearModel(tierOf(S.k)); dyn.set(q, d); scene.add(d); }
    const o = sync(q, q.x, q.y, group(p => { if (q.kind == 'emp') { P(p, CYL, M('#33404a', { metalness: .8 }), 0, .45, 0, .3, .9, .3); P(p, BALL, G('#44eeff'), 0, 1, 0, .4, .4, .4); } else { P(p, CYL, M('#222222'), 0, .08, 0, .8, .16, .8); P(p, BALL, G('#ffffaa'), 0, .2, 0, .2, .2, .2); } }));
    o.visible = q.kind != 'bear' || !!k.me || D(q, m) < 90;
  }
  for (const q of S.auras) {
    if (!dyn.has(q)) { const n = skinOf(q.by), sk = n > 0 && n < 6 ? SHOP.s1[n - 1] : 0, d = droneModel(n > 5 ? n - 5 : 0, sk ? sk[1] : '#e8eef2', sk ? sk[2] : DEF.s1[1]); dyn.set(q, d); scene.add(d); }
    const d = sync(q, q.x, q.y, () => new T3.Group); d.position.y = 2 + Math.sin(t * 3) * .2; if (d.userData.anim) d.userData.anim(t, q);
  }
  for (const q of S.gadgets) { const o = putFx(q, () => q.kind == 'emp' ? empModel(tierOf(q.by)) : wireModel(tierOf(q.by))); o.position.set(q.x * K, 0, q.y * K); if (o.userData.anim) o.userData.anim(t, q); if (q.kind == 'tripwire') o.rotation.y = -(q.a || 0); }
  for (const q of S.darts) { const o = putFx(q, () => dartModel(tierOf(q.by))); o.position.set(q.x * K, 1.2, q.y * K); if (o.userData.anim) o.userData.anim(t, q); o.rotation.y = -q.a; }
  for (const u of S.surv) {
    if (u.wrench && u.quiet > 0 && u.wrench.p < 1) { const o = putFx('w' + S.surv.indexOf(u), () => wrenchModel(tierOf(u))); o.position.set(u.wrench.x * K, 2.9 + Math.sin(t * 3) * .12, u.wrench.y * K); if (o.userData.anim) o.userData.anim(t, u.wrench); }
    if (u.pull && !u.out && !u.dead) {
      const n = tierOf(u), i = S.surv.indexOf(u), a = new T3.Vector3(u.x * K, 1.4, u.y * K), b = new T3.Vector3(u.pull.x * K, 1.8, u.pull.y * K), h = putFx('h' + i, () => hookModel(n));
      h.position.copy(b); h.userData.anim(t); h.rotation.y = -Math.atan2(u.pull.y - u.y, u.pull.x - u.x);
      if (u != S.me) stretch(putFx('c' + i, () => new T3.Mesh(CYL, G('#ffcc55'))), a, b, .07);
      if (n >= 2) for (let j = 0; j < 7; j++) { const bead = putFx('b' + i + '_' + j, () => new T3.Mesh(BALL, G(n >= 4 ? '#ffe08a' : '#66e8ff'))); bead.position.copy(a).lerp(b, (j + (t * 3 % 1)) / 7); bead.scale.setScalar(j % 2 ? .13 : .2); }
    }
  }
  for (const [key, o] of fxMap) if (!o.userData.seen) { scene.remove(o); fxMap.delete(key); }
  for (const e of S.surv) { if (!k.me || k.sense <= 0 || e.out || e.dead) continue; const o = sync('x' + e.type + S.surv.indexOf(e), e.x, e.y, () => { const q = new T3.Mesh(CYL, new T3.MeshBasicMaterial({ color: '#ff1122', transparent: true, opacity: .55, depthTest: false })); q.scale.set(.6, 1.8, .6); q.renderOrder = 9; return q; }); o.position.y = 1; }

  for (const o of pools) o.material.emissiveIntensity = .7 + Math.sin(t * 3) * .3;
  if (snow) snow.position.set(m.x * K, -((t * 1.2) % 3), m.y * K);
  const dizzyOn = S.k.stun > 0; dizzy.visible = dizzyOn;
  if (dizzyOn) { dizzy.position.set(k.x * K, k.type == 2 ? 3.75 : 3.35, k.y * K); dizzy.rotation.y = t * 4; swirl.rotation.y = t * 6; stars.forEach((q, i) => { q.position.y = Math.sin(t * 7 + i * 2) * .13; q.rotation.y = -t * 4; q.rotation.z = t * 3 + i; }); }
  const life = ring.userData.t -= dt; ring.visible = life > 0; if (ring.visible) { const d = .4 + (.35 - life) * 6; ring.scale.set(d, d, .6); ring.material.opacity = life / .35; }

  near = walls.filter(w => !w.low && w.type != 'edge');
  const want = 170, back = Math.max(25, Math.min(want, ray(m.x, m.y, yaw + Math.PI, want) - 12)), bx = m.x - Math.cos(yaw) * back, by = m.y - Math.sin(yaw) * back;
  const tgtPos = new T3.Vector3(bx * K, 3.3 + back / want * 1.8, by * K), tgtLook = new T3.Vector3(m.x * K + Math.cos(yaw) * 2, 1.6, m.y * K + Math.sin(yaw) * 2);
  if (!camInit) { camPos.copy(tgtPos); camLook.copy(tgtLook); camInit = true; } else { const cf = 1 - Math.exp(-22 * Math.min(.05, dt || .016)); camPos.lerp(tgtPos, cf); camLook.lerp(tgtLook, cf); }
  cam.position.copy(camPos); if (m.confuse > 0) cam.position.x += Math.sin(t * 20) * .25; cam.lookAt(camLook);

  const lit = [...lights].sort((a, b) => D(a, m) - D(b, m));
  pl.forEach((l, i) => { const q = lit[i]; if (!q) return l.intensity = 0; l.position.set(q.x * K, q.fire ? 1.5 : 3, q.y * K); l.color.set(`rgb(${q.col})`); l.intensity = q.flick && Math.sin(t * 23 + q.x) * Math.sin(t * 7 + q.y) > .5 ? .2 : 1.5; });
  torch.intensity = 1.5; torch.position.set(m.x * K, 2.4, m.y * K); torch.target.position.set(m.x * K + Math.cos(m.a) * 8, .5, m.y * K + Math.sin(m.a) * 8);
  moon.position.set(m.x * K + 12, 28, m.y * K + 8); moon.target.position.set(m.x * K, 0, m.y * K);
  ren.render(scene, cam);

  /* HUD & Pad Labels */
  $('pad').classList.toggle('desk', !touch); $('act').textContent = m == k ? 'Attack' : prompt || 'Interact'; $('run').textContent = 'Sprint';
  ['a1', 'a2', 'a3'].forEach((id, i) => {
    const b = $(id), name = m == k ? KILL[k.type][i < 2 ? 3 + i : 6][0] : AB[m.ab[i]][0], max = m == k ? KILL[k.type][i < 2 ? 3 + i : 6][1] : AB[m.ab[i]][3], c = m.cd[i];
    b.textContent = (touch ? '' : i + 1 + ': ') + name + (c > 0 ? ' ' + Math.ceil(c) + 's' : '');
    b.style.background = c > 0 ? `conic-gradient(#000d ${c / max}turn,#3a2a33cc 0)` : '#000a';
  });

  if (m.blind > 0 && k.me) rect(0, 0, W, H, '#fff8');
  const dist = k.me || k.dummy ? 999 : D(m, k);
  if (dist < 300) { const q = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .25, W / 2, H / 2, Math.max(W, H) * .65); q.addColorStop(0, '#a000'); q.addColorStop(1, `rgba(170,0,10,${(1 - dist / 300) * (.7 + Math.sin(t * 9) * .15)})`); g.fillStyle = q; g.fillRect(0, 0, W, H); }
  for (const e of S.surv) { if (e == me || e.out || e.dead || k.me) continue; const p = project(e.x, e.y, 2.9); if (p && (D(e, m) < 250 || e.hp <= 0)) text(e.name + (e.hp <= 0 ? ' ' + Math.ceil(e.bleed) + 's' : e.hp < 4 ? ' ' + e.hp + '/4' : ''), p.x, p.y, 12, e.hp <= 0 ? '#f66' : '#fff'); }
  if (k.stun > 0) { const p = project(k.x, k.y, 3.4); if (p) text('STUNNED', p.x, p.y, 15, '#ff6'); }
  const goals = done() < 4 ? S.gens.filter(q => q.p < 1) : S.gates;
  for (const q of goals) { const a = Math.atan2(q.y - m.y, q.x - m.x) - yaw, x = W / 2 + clamp(Math.atan2(Math.sin(a), Math.cos(a)) / Math.PI, -1, 1) * (W / 2 - 16); text('◆', x, 82, 12, '#fc3'); }
  for (const q of S.pops) { const p = project(q.x, q.y, 2.5), big = q.big; text(q.text, big || !p ? W / 2 : p.x, big || !p ? H * .3 + S.pops.indexOf(q) * 20 : p.y, big ? 17 : 13, q.text[0] == '+' ? '#ffd257' : '#fff'); }
  const time = Math.max(0, S.t | 0); text(`${time / 60 | 0}:${String(time % 60).padStart(2, '0')}   Generators ${done()}/4`, W / 2, 60, 15);
  rect(10, 92, 110, 8, '#000a'); rect(10, 92, me.st * 1.1, 8, '#5cf');
  text(k.me ? 'Killer' : me.dead ? 'Spectating' : me.hp ? me.hp + '/4 HP' : 'DOWNED' + (me.downs ? ' (Last Chance)' : ''), 65, 118);
  if (m != S.k) for (let i = 0; i < 4; i++) rect(10 + i * 23, 126, 19, 9, i < m.hp ? '#e8394a' : '#fff2');
  if (prompt) text((touch ? '' : '[SPACE] ') + prompt, W / 2, H * .72, 15, '#ffe9a0');
  if (S.bar != null && S.gens.some(q => q.prevN > 1 && D(q, m) < 48)) text('CO-OP BOOST', W / 2, H * .66 - 8, 12, '#6f8');
  if (flash > 0) text('-15s', W / 2 + (touch ? 0 : 110), 88 + flash * 8, 24, '#ff5566');
  if (S.lms) { const sec = Math.max(0, Math.ceil(S.t)); text(`${sec / 60 | 0}:${String(sec % 60).padStart(2, '0')}`, W / 2, 40, 22, '#ff2233'); }
  if (S.lmsBanner > 0) { g.globalAlpha = Math.min(1, S.lmsBanner); g.strokeStyle = '#a0001a'; g.lineWidth = 18; g.strokeRect(0, 0, W, H); rect(0, H * .34, W, 90, '#12000acc'); text('LAST MAN STANDING', W / 2, H * .34 + 40, Math.min(34, W / 13), '#ff4455'); text(S.k.me ? 'Hunt the Final Survivor.' : '1:15 — Auras Revealed. Survive the Hunt.', W / 2, H * .34 + 68, Math.min(14, W / 28)); g.globalAlpha = 1; }
  if (joy) for (const [x, y, r, c] of [[joy.x, joy.y, 50, '#fff2'], [joy.x + stick.x * 50, joy.y + stick.y * 50, 20, '#fff6']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  if (S.bar != null) { rect(W / 2 - 70, H * .66, 140, 10, '#000b'); rect(W / 2 - 70, H * .66, 140 * Math.min(1, S.bar), 10, '#fc3'); }
  if (chk) {
    const y = H * .5, w = Math.min(280, W - 40), x = W / 2 - w / 2;
    rect(x - 4, y - 4, w + 8, 26, '#000d'); rect(x, y, w, 18, '#333'); rect(x + w * chk.a, y, w * .17, 18, '#3ddc6a'); rect(x + w * Math.min(1, chk.t / chk.dur) - 3, y - 7, 6, 32, '#fff');
    text('SKILL CHECK', W / 2, y - 14, 15, '#ffd257'); hit.style.display = ''; hit.textContent = touch ? 'HIT' : 'HIT (E or Space)';
  } else hit.style.display = 'none';
  if (test) { const d = test.role == 's' ? S.k : S.surv[0], p = project(d.x, d.y, 3.1); if (p) text('Training Dummy', p.x, p.y, 12, '#ffd257'); stain.intensity = 0; text('TESTING MODE' + (test.freeze ? ' · clock frozen' : ''), W / 2, 78, 12, '#7df9ff'); }
}

let last = performance.now();
function loop(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; if (state == 'play') update(dt); draw(now / 1000, dt); requestAnimationFrame(loop); }
store(); lobby(); requestAnimationFrame(loop);
