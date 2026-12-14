/* ==========================================================================
   model.js — Nightfall 3D Data Model, State, Physics, Persistence & 3D Rigs
   ========================================================================== */
const T3 = THREE;

/* --------------------------------------------------------------------------
   1. CONSTANTS, ROSTER & SHOP METADATA
   -------------------------------------------------------------------------- */
const SAVE_KEY = 'nightfall3d_v2';
const MW = 1600, MH = 1600; // Default arena bounds
const MS_REQ = [250, 750, 1750, 3500];

const DEF = {
  s0: ['#1c6f8c', '#4df3ff'], s1: ['#e8eef2', '#22d3ee'], s2: ['#8a4b1c', '#ffb347'],
  s3: ['#8c7d1e', '#ffe14d'], s4: ['#2a1f3d', '#b58cff'], k0: ['#3a2a22', '#ff2a1a'],
  k1: ['#2a2350', '#59f3ff'], k2: ['#3b332c', '#ff8a1e']
};

const SHOP = {
  s0: [['Neon Striker', '#103b52', '#00f5d4'], ['Sakura Runner', '#3a5a40', '#ff9ecb'], ['Astral Phantom', '#1d1e4e', '#7b2cbf'], ['Solar Sovereign', '#7c4d00', '#ffb020'], ['Cyber Shadow', '#1c1e22', '#22e5ff']],
  s1: [['Biohazard', '#2b3a2e', '#39ff6a'], ['Toxic Alchemist', '#333d29', '#b6ff00'], ['Crimson Medic', '#590d14', '#ff2233'], ['Seraphim', '#e8e2d2', '#ffd75a'], ['Deep Diver', '#2c3e50', '#8fe8ff']],
  s2: [['Ironclad', '#4a4e54', '#3aa8ff'], ['Glacier Wall', '#2c5364', '#bff4ff'], ['Magma Core', '#1f1518', '#ff6a00'], ['Hazard Brute', '#8a6d00', '#ffcc00'], ['Runic Golem', '#4a4843', '#55ffd0']],
  s3: [['Night Vision', '#1b262c', '#66ff88'], ['Hazard Foreman', '#6b5300', '#ff8800'], ['Hologram', '#162447', '#5aa0ff'], ['Synthwave', '#2b1055', '#ff2bd6'], ['Clockwork', '#4a3520', '#ffb000']],
  s4: [['Void Walker', '#0c0716', '#a855f7'], ['Blood Moon', '#2b0912', '#ff2244'], ['Frost Wraith', '#3a506b', '#bff4ff'], ['Ronin Shade', '#3d1c1c', '#d4af37'], ['Celestial', '#14104a', '#c8b6ff']],
  k0: [['Crimson Reaper', '#2b0508', '#ff1a2b'], ['Plague Butcher', '#2d3326', '#39ff14'], ['Frostbite', '#1e3c52', '#bff4ff'], ['Scarecrow', '#4a3b22', '#ffaa00'], ['Cyber Slasher', '#18181f', '#ff1030']],
  k1: [['Banshee', '#1d2d44', '#bff4ff'], ['Cinder Spectre', '#2a0e06', '#ff7a18'], ['Swamp Hag', '#1f2e16', '#8cff3a'], ['Pale Monarch', '#2c3545', '#cfe4ff'], ['Glitch Entity', '#12031c', '#ff3df2']],
  k2: [['Gilded Warden', '#3d3014', '#ffd75a'], ['Swamp Ogre', '#23291c', '#c6ff33'], ['Abyssal Brute', '#122e33', '#ff7a6a'], ['Steam Juggernaut', '#3d2c14', '#ffb000'], ['Permafrost', '#233d52', '#bff4ff']]
};

/* --------------------------------------------------------------------------
   2. SAVE / LOAD & PROGRESSION PERSISTENCE
   -------------------------------------------------------------------------- */
const defSave = () => ({
  c: 120,
  un: { s0: 1, s1: 0, s2: 0, s3: 0, s4: 0, k0: 1, k1: 0, k2: 0 },
  eq: { s: 's0', k: 'k0' },
  sk: {},
  ms: {},
  st: { gp: 0, w: 0, e: 0, k: 0, g: 0 },
  set: { sens: 1, fov: 65, gfx: 1, snd: 1, aim: 1, fps: 0 }
});

let SV = (() => {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (s) {
      const d = defSave();
      return {
        ...d, ...s,
        un: { ...d.un, ...s.un },
        eq: { ...d.eq, ...s.eq },
        sk: s.sk || {},
        ms: s.ms || {},
        st: { ...d.st, ...s.st },
        set: { ...d.set, ...s.set }
      };
    }
  } catch (e) {}
  return defSave();
})();

const save = () => {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(SV)); } catch (e) {}
};

function skinOf(k) { return ((SV.sk[k] || { e: 0 }).e) || 0; }

function msLv(k) {
  const x = (SV.ms[k] || { x: 0 }).x;
  let l = 0;
  for (let i = 0; i < MS_REQ.length; i++) if (x >= MS_REQ[i]) l = i + 1;
  return l;
}

function addXP(k, n) {
  if (!k) return;
  SV.ms[k] = SV.ms[k] || { x: 0 };
  SV.ms[k].x += n;
  save();
}

/* --------------------------------------------------------------------------
   3. MATH, COLLISION & PHYSICS HELPERS
   -------------------------------------------------------------------------- */
const V2 = (x = 0, y = 0) => ({ x, y });
const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const L = (a, b, t) => a + (b - a) * t;
const CL = (v, a, b) => Math.max(a, Math.min(b, v));
const R = (a, b = 0) => Math.random() * (a - b) + b;
const RI = (a, b = 0) => Math.floor(R(a + 1, b));
const PICK = a => a[RI(a.length - 1)];
const ANG = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const AD = (a, b) => {
  let d = (b - a + Math.PI) % (Math.PI * 2) - Math.PI;
  return d < -Math.PI ? d + Math.PI * 2 : d;
};

let WALLS = [], HIDE = [], REND = [], PADS = [], DOORS = [], GENS = [], GATES = [], CHESTS = [], ITEMS = [];

function rectHit(x, y, r, b) {
  const cx = CL(x, b.x, b.x + b.w);
  const cy = CL(y, b.y, b.y + b.h);
  const dx = x - cx, dy = y - cy;
  return dx * dx + dy * dy < r * r;
}

function segRect(x1, y1, x2, y2, b) {
  let t0 = 0, t1 = 1;
  const dx = x2 - x1, dy = y2 - y1;
  const p = [-dx, dx, -dy, dy];
  const q = [x1 - b.x, b.x + b.w - x1, y1 - b.y, b.y + b.h - y1];
  for (let i = 0; i < 4; i++) {
    if (p[i] == 0) { if (q[i] < 0) return false; }
    else {
      const t = q[i] / p[i];
      if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
      else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
  }
  return t0 <= t1;
}

const LOS = (a, b) => {
  for (const w of WALLS) if (w.b && segRect(a.x, a.y, b.x, b.y, w)) return false;
  return true;
};

function moveEnt(e, vx, vy, dt) {
  const r = e.r || 15;
  e.x = CL(e.x + vx * dt, 34, MW - 34);
  for (const w of WALLS) {
    if (w.s && rectHit(e.x, e.y, r, w)) {
      e.x = vx > 0 ? w.x - r : w.x + w.w + r;
    }
  }
  e.y = CL(e.y + vy * dt, 34, MH - 34);
  for (const w of WALLS) {
    if (w.s && rectHit(e.x, e.y, r, w)) {
      e.y = vy > 0 ? w.y - r : w.y + w.h + r;
    }
  }
}

/* --------------------------------------------------------------------------
   4. STATE MANAGEMENT & ENTITY CONSTRUCTORS
   -------------------------------------------------------------------------- */
let S = null;

function mkActor(o) {
  return {
    x: 0, y: 0, vx: 0, vy: 0, r: 15, ang: 0,
    hp: 100, mhp: 100, sta: 100, msta: 100,
    spd: 145, cd: [0, 0, 0], stun: 0, slow: 0, invuln: 0,
    hid: false, esc: false, dead: false,
    inv: null, anim: 0, swing: 0, hit: 0, mesh: null,
    ai: { st: 'patrol', tx: 0, ty: 0, t: 0, stuck: 0, lx: 0, ly: 0 },
    ...o
  };
}

function mkGen(id, x, y) {
  return { id, x, y, w: 46, h: 46, p: 0, max: 100, done: false, brk: 0, sparks: 0, mesh: null };
}

function mkGate(id, x, y, dir) {
  return { id, x, y, dir, p: 0, open: false, mesh: null };
}

function mkChest(id, x, y) {
  return { id, x, y, open: false, mesh: null };
}

function mkTrap(type, x, y, owner, ang = 0) {
  return {
    type, x, y, owner, ang,
    hp: type === 'emp' ? 60 : 40,
    life: type === 'wire' ? 45 : 35,
    cd: 0, active: true, mesh: null
  };
}

function mkProj(type, x, y, ang, owner) {
  const spd = type === 'hook' ? 540 : 620;
  return {
    type, x, y,
    vx: Math.cos(ang) * spd,
    vy: Math.sin(ang) * spd,
    owner, life: type === 'hook' ? 0.55 : 0.75,
    hit: false, mesh: null
  };
}

function getSpawnPoint(role, idx) {
  const margins = 140;
  const fallback = role === 'k'
    ? { x: MW * 0.5, y: MH * 0.5 }
    : [
        { x: margins, y: margins },
        { x: MW - margins, y: margins },
        { x: margins, y: MH - margins },
        { x: MW - margins, y: MH - margins }
      ][idx % 4];

  for (let tries = 0; tries < 40; tries++) {
    const pt = { x: R(MW - margins, margins), y: R(MH - margins, margins) };
    const blocked = WALLS.some(w => w.s && rectHit(pt.x, pt.y, 26, w));
    if (!blocked) return pt;
  }
  return fallback;
}

function initMatch(mode, role, charKey, mapBuilderFn) {
  WALLS = []; HIDE = []; REND = []; PADS = [];
  DOORS = []; GENS = []; GATES = []; CHESTS = []; ITEMS = [];

  S = {
    mode,
    role,
    t: 0,
    maxT: 480,
    phase: 'play',
    gensDone: 0,
    gensReq: 5,
    survs: [],
    k: null,
    me: null,
    traps: [],
    projs: [],
    fx: [],
    pings: [],
    stats: { gens: 0, saves: 0, stuns: 0, hits: 0, kills: 0, escapes: 0 }
  };

  if (typeof mapBuilderFn === 'function') mapBuilderFn();
  else if (typeof buildMap === 'function') buildMap();

  const sKeys = ['s0', 's1', 's2', 's3', 's4'];
  const pickedS = role === 's'
    ? [charKey, ...sKeys.filter(k => k !== charKey).slice(0, 3)]
    : sKeys.slice(0, 4);

  pickedS.forEach((key, idx) => {
    const sp = getSpawnPoint('s', idx);
    const isMe = role === 's' && idx === 0;
    const actor = mkActor({
      id: 's_' + idx,
      key,
      isBot: !isMe,
      x: sp.x,
      y: sp.y,
      skin: isMe ? skinOf(key) : 0,
      ms: isMe ? msLv(key) : 0
    });
    S.survs.push(actor);
    if (isMe) S.me = actor;
  });

  const kKey = role === 'k' ? charKey : PICK(['k0', 'k1', 'k2']);
  const kSp = getSpawnPoint('k', 0);
  S.k = mkActor({
    id: 'k_0',
    key: kKey,
    killer: true,
    isBot: role !== 'k',
    x: kSp.x,
    y: kSp.y,
    r: 18,
    spd: 162,
    skin: role === 'k' ? skinOf(kKey) : 0,
    ms: role === 'k' ? msLv(kKey) : 0
  });
  if (role === 'k') S.me = S.k;

  return S;
}

function damageActor(target, amt) {
  if (!target || target.dead || target.esc || target.invuln > 0) return false;
  target.hp = Math.max(0, target.hp - amt);
  target.hit = 0.25;
  target.invuln = 0.6;
  target.hid = false;

  if (target.hp <= 0 && !target.killer) {
    target.dead = true;
    if (S) S.stats.kills++;
    checkMatchEnd();
  }
  return true;
}

function healActor(target, amt) {
  if (!target || target.dead || target.esc) return;
  target.hp = Math.min(target.mhp, target.hp + amt);
}

function checkMatchEnd() {
  if (!S || S.phase === 'over') return;
  const alive = S.survs.filter(s => !s.dead && !s.esc).length;
  if (alive === 0 || S.t >= S.maxT) {
    S.phase = 'over';
    finalizeMatchRewards();
  }
}

function finalizeMatchRewards() {
  if (!S || !S.me) return;
  const won = S.role === 's' ? S.me.esc : S.survs.every(s => s.dead);
  const coins = (won ? 80 : 25) + S.stats.gens * 15 + S.stats.kills * 20;
  const xp = (won ? 120 : 45) + S.stats.gens * 25 + S.stats.hits * 15;

  SV.c += coins;
  SV.st.gp++;
  if (won) SV.st.w++;
  if (S.role === 's' && S.me.esc) SV.st.e++;
  SV.st.k += S.stats.kills;
  SV.st.g += S.stats.gens;

  addXP(S.me.key, xp);
  save();
}

/* --------------------------------------------------------------------------
   5. 3D PRIMITIVES, CHARACTER RIGS & GADGET MODELS
   -------------------------------------------------------------------------- */
const mats = {};
const M = (c, o) => mats[c + JSON.stringify(o || 0)] || (mats[c + JSON.stringify(o || 0)] = new T3.MeshStandardMaterial({ color: c, roughness: .75, metalness: .1, ...o }));
const BOX = new T3.BoxGeometry(1, 1, 1);
const CYL = new T3.CylinderGeometry(.5, .5, 1, 12);
const CONE = new T3.ConeGeometry(.5, 1, 10);
const BALL = new T3.SphereGeometry(.5, 14, 10);
const RING = new T3.TorusGeometry(.5, .08, 6, 20);

function P(parent, geo, mat, x, y, z, sx, sy, sz) {
  const o = new T3.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.scale.set(sx, sy, sz);
  o.castShadow = o.receiveShadow = true;
  parent.add(o);
  return o;
}

function rig(key, skin) {
  const killer = key[0] == 'k', id = +key[1],
    shop = skin > 0 && skin < 6 ? SHOP[key][skin - 1] : 0, tier = skin > 5 ? skin - 5 : 0,
    base = shop ? shop[1] : DEF[key][0], acc = shop ? shop[2] : DEF[key][1],
    body = M(base, { roughness: .75, metalness: .15 }), armor = M(base, { roughness: .35, metalness: .75 }),
    dk = M('#15141a'), steel = M('#c8d0d8', { metalness: .9, roughness: .25 }), skinM = M('#d9a878'),
    bone = M('#e8e2d2', { roughness: .5 }), glowM = M(acc, { emissive: acc, emissiveIntensity: .8 }),
    prestige = M(id % 2 ? '#241040' : '#e8b838', { metalness: .95, roughness: .22, emissive: id % 2 ? '#3a1470' : '#3a2800' });

  const g = new T3.Group, hips = new T3.Group;
  g.add(hips);
  const u = { anim: [], ult: [], hips, legs: [], arms: [], flow: [], tend: [], killer, lean: 0, float: 0, drone: null, always: false, rate: .25, trail: skin ? acc : null };
  const B = (m, x, y, z, a, b, c, par = hips) => P(par, BOX, m, x, y, z, a, b, c),
    C3 = (m, x, y, z, a, b, c, par = hips) => P(par, CYL, m, x, y, z, a, b, c),
    S3 = (m, x, y, z, a, b, c, par = hips) => P(par, BALL, m, x, y, z, a, b, c),
    N = (m, x, y, z, a, b, c, par = hips) => P(par, CONE, m, x, y, z, a, b, c);

  const limb = (x, y, z, m, len, w, end, ew) => {
    const l = new T3.Group;
    l.position.set(x, y, z);
    C3(m, 0, -len * .25, 0, w, len * .5, w, l);
    C3(m, 0, -len * .73, 0, w * .85, len * .46, w * .85, l);
    S3(armor, 0, -len * .5, 0, w, w, w, l);
    B(end, .04, -len, 0, ew, ew * .7, ew * .85, l);
    hips.add(l);
    return l;
  };

  const wide = [.46, .54, .82, .54, .48, .56, .5, .86][killer ? 5 + id : id],
    tall = killer && id != 1 ? 1.12 : 1,
    end = killer ? (id == 1 ? bone : dk) : skinM;

  if (!(killer && id == 1)) u.legs = [-1, 1].map(n => limb(0, .95, n * wide * .3, dk, .9, wide * .36, id == 2 ? armor : dk, !killer && id == 2 ? .38 : .28));
  u.arms = [-1, 1].map(n => limb(0, 1.75 * tall, n * (wide * .5 + .14), body, .84 * tall, id == 2 ? .27 : .17, end, .2));
  C3(body, 0, 1.42 * tall, 0, .42, .76 * tall, wide);
  B(armor, .07, 1.55 * tall, 0, .34, .4, wide * .82);
  C3(dk, 0, 1.02, 0, .44, .14, wide * 1.02);

  const hy = 2.14 * tall;
  S3(killer ? dk : skinM, .02, hy, 0, .44, .48, .42);
  const eyes = (y, w, h) => [-.09, .09].forEach(z => B(glowM, .23, y, z, .03, h, w));

  if (key == 's0') {
    B(glowM, .22, hy + .03, 0, .06, .11, .4);
    S3(body, -.05, hy + .1, 0, .5, .36, .48);
    for (const n of [-.14, .14]) {
      const t = new T3.Group;
      t.position.set(-.2, 1.82, n);
      B(glowM, -.35, 0, 0, .7, .04, .12, t);
      hips.add(t);
      u.flow.push(t);
    }
    for (const l of u.legs) {
      B(steel, -.02, -.78, 0, .26, .22, .24, l);
      N(glowM, -.18, -.86, 0, .12, .22, .12, l).rotation.z = 1.9;
    }
    P(u.arms[1], RING, glowM, 0, -.68, 0, .34, .34, .3).rotation.x = 1.57;
  }
  if (key == 's1') {
    B(M('#f4f7f8'), -.36, 1.48, 0, .32, .68, .56);
    B(glowM, -.54, 1.48, 0, .03, .4, .12);
    B(glowM, -.54, 1.48, 0, .03, .12, .4);
    for (const a of u.arms) {
      S3(M('#f4f7f8'), 0, 0, 0, .36, .24, .36, a);
      B(glowM, 0, .12, 0, .2, .03, .06, a);
      B(glowM, 0, .12, 0, .06, .03, .2, a);
    }
    B(glowM, .22, hy + .04, 0, .05, .08, .34);
    B(M('#f4f7f8'), .2, hy - .1, 0, .08, .18, .3);
    S3(M('#f4f7f8'), 0, hy + .14, 0, .48, .3, .46);
    u.drone = new T3.Group;
    S3(steel, 0, 0, 0, .24, .16, .24, u.drone);
    S3(glowM, .11, 0, 0, .07, .07, .07, u.drone);
    B(dk, 0, .1, 0, .42, .02, .05, u.drone);
    g.add(u.drone);
  }
  if (key == 's2') {
    for (const n of [-1, 1]) {
      S3(armor, 0, 1.86, n * .55, .54, .38, .46);
      N(steel, 0, 2.1, n * .55, .14, .26, .14);
    }
    for (const a of u.arms) {
      C3(armor, 0, -.66, 0, .38, .44, .38, a);
      B(steel, .1, -.86, 0, .34, .26, .34, a);
      B(glowM, .28, -.86, 0, .03, .06, .26, a);
    }
    for (let n = 0; n < 9; n++) {
      const a = n * .7;
      N(steel, Math.cos(a) * .28, 1.02, Math.sin(a) * .46, .09, .18, .09).rotation.set(Math.sin(a) * 1.57, 0, -Math.cos(a) * 1.57);
    }
    for (let n = 0; n < 4; n++) B(M('#3a1a0a'), -.14 + n * .1, hy + .3, 0, .09, .18 - n * .02, .07);
  }
  if (key == 's3') {
    for (const n of [-.17, .17]) {
      B(M('#4a3018'), .25, 1.5, n, .04, .66, .07);
      P(hips, RING, steel, .22, hy + .18, n * .65, .2, .2, .3).rotation.y = 1.57;
      S3(glowM, .23, hy + .18, n * .65, .04, .13, .13);
    }
    S3(M('#e8c020', { metalness: .4 }), -.02, hy + .2, 0, .5, .3, .5);
    B(armor, -.36, 1.45, 0, .3, .6, .52);
    for (const n of [-.2, .2]) {
      C3(steel, -.42, 2.1, n, .04, .8, .04);
      S3(glowM, -.42, 2.52, n, .09, .09, .09);
    }
    C3(steel, -.54, 1.4, 0, .12, .55, .12);
    B(dk, .02, -.62, .11, .26, .3, .06, u.arms[0]);
    B(glowM, .02, -.62, .145, .2, .22, .01, u.arms[0]);
  }
  if (key == 's4') {
    N(body, -.05, hy + .16, 0, .72, .7, .68);
    S3(dk, .08, hy, 0, .4, .42, .38);
    eyes(hy + .03, .1, .025);
    for (let n = 0; n < 6; n++) {
      const t = new T3.Group;
      t.position.set(-.22, 1.82, -.3 + n * .12);
      B(body, -.05, -.55 - (n % 2) * .14, 0, .04, 1.1 + (n % 2) * .28, .12, t);
      hips.add(t);
      u.flow.push(t);
    }
    for (const n of [-.3, 0, .3]) B(M('#3a2a1a'), .2, .98, n, .14, .18, .16);
    u.trail = u.trail || '#3a2a55';
    u.always = true;
  }
  if (key == 'k0') {
    u.lean = -.32;
    S3(bone, .14, hy, 0, .3, .46, .36);
    eyes(hy + .05, .08, .06);
    B(dk, .3, hy + .1, .04, .01, .3, .015).rotation.x = .4;
    for (let n = 0; n < 4; n++) B(dk, .29, hy - .13, -.09 + n * .06, .02, .09, .015);
    for (let n = 0; n < 11; n++) {
      const t = new T3.Group;
      t.position.set(n < 7 ? -.22 : .2, 1.3, n < 7 ? -.3 + n * .1 : (n < 9 ? -.3 : .3) + (n % 2) * .08);
      B(body, 0, -.45, 0, .05, .9 + (n % 3) * .16, .1, t);
      hips.add(t);
      u.flow.push(t);
    }
    for (const n of [-1, 1]) N(body, -.06, 2.12, n * .24, .2, .4, .2);
    const a = u.wpn = new T3.Group;
    u.arms[1].add(a);
    C3(dk, .08, -.98, 0, .09, .3, .09, a).rotation.z = 1.57;
    B(steel, .76, -.98, 0, 1.2, .22, .05, a);
    for (let n = 0; n < 6; n++) N(steel, .35 + n * .18, -.82, 0, .1, .16, .05, a);
    u.trail = u.trail || '#2a0508';
    u.always = true;
  }
  if (key == 'k1') {
    u.float = .45;
    N(body, -.04, hy + .18, 0, .8, .8, .74);
    eyes(hy, .09, .05);
    N(body, 0, 1.15, 0, .75, .9, .75).rotation.x = Math.PI;
    S3(glowM, .2, 1.55, 0, .16, .3, .26);
    for (let n = 0; n < 8; n++) {
      const t = new T3.Group, a = n * .785;
      t.position.set(Math.cos(a) * .2, 1, Math.sin(a) * .2);
      N(M(base, { transparent: true, opacity: .75 }), 0, -.55, 0, .17, 1.2 + (n % 3) * .2, .17, t).rotation.x = Math.PI;
      hips.add(t);
      u.tend.push(t);
    }
    for (const a of u.arms) for (const n of [-.09, 0, .09]) N(bone, .12, -1.08, n, .05, .34, .05, a).rotation.z = 2.4;
    u.trail = acc;
    u.always = true;
  }
  if (key == 'k2') {
    const iron = M('#3a3a40', { metalness: .9, roughness: .45 });
    for (let n = 0; n < 10; n++) {
      const a = n * .628;
      C3(iron, Math.cos(a) * .3, hy, Math.sin(a) * .3, .035, .68, .035);
    }
    for (const y of [-.34, .34]) P(hips, RING, iron, 0, hy + y, 0, .62, .62, .7).rotation.x = 1.57;
    eyes(hy, .1, .05);
    for (const n of [-1, 1]) {
      B(armor, 0, 2.08, n * .58, .62, .3, .46);
      for (let c = 0; c < 4; c++) P(hips, RING, iron, .24, 1.9 - c * .14, n * (.5 - c * .11), .16, .16, .3).rotation.y = c % 2 * 1.57;
    }
    for (let n = 0; n < 3; n++) B(M('#ff7a10', { emissive: '#ff5500' }), .25, 1.62 - n * .13, 0, .03, .06, .44);
    const a = u.wpn = new T3.Group;
    u.arms[1].add(a);
    C3(dk, .55, -.94, 0, .1, 1.5, .1, a).rotation.z = 1.57;
    B(iron, 1.3, -.94, 0, .5, .6, .55, a);
    for (const [x, y, z, rx, rz] of [[1.3, -.54, 0, 0, 0], [1.3, -1.34, 0, 0, 3.14], [1.65, -.94, 0, 0, -1.57], [1.3, -.94, .37, 1.57, 0], [1.3, -.94, -.37, -1.57, 0]])
      N(steel, x, y, z, .18, .3, .18, a).rotation.set(rx, 0, rz);
  }

  dress3d({ key, skin, tier, u, g, hips, B, C3, S3, N, hy, tall, wide, acc, body, armor, dk, steel, bone, glowM, prestige });
  if (killer) g.scale.setScalar(id == 2 ? 1.32 : 1.18);
  g.userData = u;
  return g;
}

function dress3d(c) {
  const { key, skin, tier, u, hips, B, C3, S3, N, hy, tall, acc, body, armor, dk, steel, bone, prestige } = c,
    col = h => M(h, { metalness: .35, roughness: .5 }), lit = h => M(h, { emissive: h, emissiveIntensity: .8 }), see = h => M(h, { emissive: h, transparent: true, opacity: .4 }), gold = M('#e8b838', { metalness: .95, roughness: .25 }),
    T = (m, x, y, z, d, flat = true, par = hips) => { const o = P(par, RING, m, x, y, z, d, d, d * .6); if (flat) o.rotation.x = 1.57; else o.rotation.y = 1.57; return o; },
    grp = (x, y, z, par = hips) => { const q = new T3.Group; q.position.set(x, y, z); par.add(q); return q; },
    orbit = (n, rad, y, make, sp = 1.4, par = hips) => { const q = grp(0, y, 0, par); for (let i = 0; i < n; i++) { const h = grp(Math.cos(i * 6.283 / n) * rad, 0, Math.sin(i * 6.283 / n) * rad, q); make(h, i); } u.anim.push(t => q.rotation.y = t * sp); return q; },
    both = f => [-1, 1].forEach(f), pads = f => u.arms.forEach(f), boots = f => u.legs.forEach(f),
    trail = (h, rate = .35) => { u.trail = h; u.always = true; u.rate = rate; },
    weapon = () => { if (u.wpn) u.wpn.visible = false; const a = grp(0, 0, 0, u.arms[1]); u.wpn = a; return a; },
    blade = (m, len, w, h = dk) => { const a = weapon(); C3(h, .12, -.96 * tall, 0, .09, .35, .09, a).rotation.z = 1.57; B(m, .3 + len / 2, -.96 * tall, 0, len, w, .06, a); return a; },
    pole = (len) => { const a = weapon(); C3(dk, len / 2 - .2, -.94 * tall, 0, .1, len, .1, a).rotation.z = 1.57; return [a, len - .2, -.94 * tall]; },
    crown = (m, n, h, y = hy + .34) => { for (let i = 0; i < n; i++) N(m, Math.cos(i * 6.283 / n) * .22, y, Math.sin(i * 6.283 / n) * .22, .1, h, .1); },
    horns = (m, h) => both(n => { N(m, 0, hy + .36, n * .22, .14, h, .14).rotation.x = n * .6; }),
    cape = (m, n = 5, len = 1.2, deco) => { for (let i = 0; i < n; i++) { const q = grp(-.3, 1.82 * tall, -.28 + i * .14); B(m, -.04, -len / 2, 0, .03, len, .13, q); if (deco) S3(deco, -.07, -.2 - ((i * 7) % 5) * .18, 0, .04, .04, .04, q); u.flow.push(q); } },
    tubes = (m, h = .6, z = .17) => both(n => C3(m, -.45, 1.5, n * z, .2, h, .2));

  const SKIN = {
    s0: [
      () => { B(lit(acc), .25, hy + .03, 0, .05, .16, .46); boots(l => B(lit(acc), -.17, -.6, 0, .16, .45, .04, l)); },
      () => { T(col('#4f8a3a'), 0, hy + .24, 0, .52); for (let i = 0; i < 7; i++) S3(lit(i % 2 ? '#ff9ecb' : '#fff0f6'), Math.cos(i * .9) * .26, hy + .27, Math.sin(i * .9) * .26, .1, .08, .1); T(col('#2f6a2a'), 0, 1.86, 0, .56); cape(col('#4f8a3a'), 2, .8, lit('#ff9ecb')); trail('#ff9ecb'); },
      () => { N(see(acc), -.04, hy + .14, 0, .72, .62, .68); orbit(5, .7, 1.5, (h, i) => S3(see(acc), 0, Math.sin(i * 2) * .4, 0, .14, .22, .14, h)); trail(acc); },
      () => { S3(gold, -.03, hy + .1, 0, .54, .34, .54); B(gold, .24, hy + .14, 0, .22, .04, .46); for (let i = -2; i < 3; i++) N(gold, -.1, hy + .42, i * .11, .07, .28, .07); boots(l => N(gold, -.2, -.8, 0, .1, .4, .06, l).rotation.z = 1.2); trail('#ffb020', .4); },
      () => { S3(col('#1c1e22'), -.01, hy + .04, 0, .6, .58, .6); B(M('#0af0ff', { metalness: .9, roughness: .1 }), .27, hy + .04, 0, .06, .18, .42); B(dk, -.42, 1.6, 0, .2, .34, .4); B(col('#1c1e22'), -.62, 1.86, 0, .24, .05, .86); both(n => B(lit(acc), -.54, 1.72, n * .22, .05, .3, .05)); trail('#22e5ff', .5); }
    ],
    s1: [
      () => { both(n => { C3(dk, .3, hy + .09, n * .1, .13, .2, .13).rotation.z = 1.57; S3(lit('#39ff6a'), .41, hy + .09, n * .1, .1, .1, .1); }); C3(dk, -.05, 2, .5, .12, .2, .12); const b = S3(lit('#39ff6a'), -.05, 2.14, .5, .14, .14, .14); u.anim.push(t => b.scale.setScalar(.12 + Math.abs(Math.sin(t * 4)) * .08)); },
      () => { S3(dk, .16, hy - .08, 0, .3, .26, .34); both(n => { C3(col('#555555'), .3, hy - .13, n * .14, .15, .12, .15).rotation.z = 1.57; C3(lit('#b6ff00'), -.58, 1.5, n * .18, .18, .62, .18); }); trail('#8fd400', .2); },
      () => { S3(col('#7a1018'), -.02, hy + .16, 0, .56, .38, .56); B(bone, .27, hy + .22, 0, .02, .16, .05); B(bone, .27, hy + .22, 0, .02, .05, .16); if (u.drone) { S3(lit('#ff2233'), 0, 0, 0, .3, .2, .3, u.drone); B(bone, .17, 0, 0, .02, .14, .04, u.drone); B(bone, .17, 0, 0, .02, .04, .14, u.drone); } },
      () => { S3(bone, -.03, hy + .13, 0, .52, .32, .52); both(n => { for (let i = 0; i < 3; i++) B(gold, -.06 - i * .07, hy + .2 + i * .1, n * (.29 + i * .02), .14, .3 - i * .05, .03).rotation.z = .6; }); T(lit('#ffd75a'), 0, hy + .58, 0, .54); B(gold, -.57, 1.48, 0, .04, .44, .1); B(gold, -.57, 1.56, 0, .04, .1, .34); },
      () => { const brass = col('#b08430'); S3(brass, .01, hy, 0, .66, .66, .66); T(gold, .32, hy, 0, .32, false); S3(see('#8fe8ff'), .31, hy, 0, .08, .26, .26); T(brass, 0, hy - .3, 0, .62); tubes(brass, .8, .2); trail('#cdf6ff', .3); }
    ],
    s2: [
      () => pads(a => { B(steel, .08, -.82, 0, .44, .4, .44, a); for (const z of [-.16, .16]) C3(steel, -.05, -.5, z, .09, .4, .09, a); for (const y of [-.7, -.94]) S3(dk, .31, y, 0, .07, .07, .07, a); }),
      () => { both(n => { for (let i = 0; i < 4; i++) N(see('#bff4ff'), -.2 + i * .13, 2.16 + (i % 2) * .1, n * (.56 + i % 2 * .08), .13, .5 + (i % 2) * .2, .13).rotation.x = n * .4; }); trail('#eaffff', .45); },
      () => { B(M('#141012', { roughness: .3 }), .25, 1.55, 0, .14, .56, .72); for (let i = 0; i < 5; i++) B(lit('#ff6a00'), .33, 1.36 + i * .11, (i % 2 - .5) * .22, .02, .04, .26).rotation.x = i % 2 ? .6 : -.6; pads(a => T(lit('#ff6a00'), 0, -.5, 0, .34, true, a)); trail('#ff7a10', .45); },
      () => { B(col('#d8a800'), .24, 1.56, 0, .14, .54, .74); for (let i = -1; i < 2; i++) B(dk, .32, 1.56, i * .22, .02, .6, .07).rotation.x = .6; both(n => { B(col('#d8a800'), 0, 2.02, n * .58, .5, .26, .44); C3(steel, -.22, 2.24, n * .5, .1, .45, .1); C3(dk, -.22, 2.46, n * .5, .14, .08, .14); }); boots(l => B(col('#d8a800'), .08, -.66, 0, .34, .42, .34, l)); },
      () => { const gr = col('#7a756f'); B(gr, .2, 1.6, 0, .2, .6, .8); both(n => B(gr, 0, 2, n * .56, .55, .36, .5).rotation.y = n * .3); pads(a => B(gr, .03, -.72, 0, .42, .42, .42, a)); S3(lit('#55ffd0'), .34, 1.58, 0, .08, .24, .2); orbit(5, .85, 1.3, (h, i) => B(gr, 0, Math.sin(i) * .4, 0, .13, .11, .12, h), 1); }
    ],
    s3: [
      () => { B(dk, .2, hy + .08, 0, .16, .14, .44); for (const z of [-.14, 0, .14]) S3(lit('#66ff88'), .32, hy + (z ? .06 : .13), z, .09, .09, .09); B(M('#101214', { roughness: .9 }), .2, 1.5, 0, .14, .6, .54); },
      () => { S3(col('#ffcc00'), 0, hy + .2, 0, .62, .36, .62); for (let i = -1; i < 2; i++) B(dk, 0, hy + .38, i * .14, .5, .03, .05); C3(steel, -.56, 1.5, 0, .08, .9, .08).rotation.x = .6; T(steel, -.56, 1.9, -.27, .2, false); const b = S3(lit('#ff8800'), 0, hy + .46, 0, .13, .13, .13); u.anim.push(t => b.visible = Math.sin(t * 7) > -.2); },
      () => { S3(M('#7ab8ff', { wireframe: true, emissive: '#3a78ff' }), .02, hy, 0, .56, .58, .56); const q = grp(.55, 1.55, .6); B(see('#5aa0ff'), 0, 0, 0, .03, .4, .55, q); for (const y of [-.1, 0, .1]) B(lit('#cfe4ff'), .02, y, 0, .01, .015, .4, q); u.anim.push(t => q.position.y = 1.55 + Math.sin(t * 2) * .1); },
      () => { T(lit('#ff2bd6'), .29, hy + .05, .11, .19, false); B(see('#ff2bd6'), .29, hy + .05, .11, .02, .13, .13); both(n => { C3(steel, -.42, 2.2, n * .24, .05, 1, .05).rotation.x = n * .3; S3(lit('#ff2bd6'), -.42, 2.7, n * .39, .14, .14, .14); }); },
      () => { const br = col('#b08430'); C3(br, 0, hy + .26, 0, .66, .05, .66); C3(dk, 0, hy + .48, 0, .4, .44, .4); C3(br, 0, hy + .33, 0, .42, .08, .42); both(n => T(br, .25, hy + .05, n * .11, .19, false)); both(n => { const q = grp(-.58, 1.55 + n * .18, n * .16); T(br, 0, 0, 0, .38, false, q); for (let i = 0; i < 4; i++) B(br, 0, 0, 0, .05, .48, .06, q).rotation.x = i * .785; u.anim.push(t => q.rotation.x = t * n * 2); }); }
    ],
    s4: [
      () => { T(lit('#a855f7'), 0, hy + .65, 0, .7); orbit(4, .36, hy + .65, h => S3(M('#050008'), 0, 0, 0, .1, .1, .1, h)); cape(M('#0c0716'), 6, 1.35, lit('#ffffff')); },
      () => { for (let i = 0; i < 9; i++) { const a = -1.6 + i * .4; S3(lit('#ff2244'), -.05, hy + .45 + Math.sin(a) * .3, Math.cos(a) * .3 * (a > 0 ? 1 : .9), .07, .09 - Math.abs(i - 4) * .012, .09); } trail('#aa0022', .45); },
      () => { N(col('#eef4f8'), -.05, hy + .2, 0, .78, .72, .74); T(M('#ffffff', { roughness: 1 }), .1, hy + .02, 0, .55, false); for (const z of [-.32, -.14, .14, .32]) N(see('#bff4ff'), .24, .82, z, .07, .36, .07).rotation.x = 3.14; },
      () => { N(col('#a8843c'), 0, hy + .34, 0, 1.15, .32, 1.15); B(col('#a01020'), .22, hy - .12, 0, .08, .18, .34); both(n => { const q = grp(-.4, 1.75, 0); q.rotation.x = n * .6; C3(dk, 0, 0, 0, .07, 1.3, .07, q); C3(col('#8a1018'), 0, .72, 0, .09, .3, .09, q); C3(gold, 0, .55, 0, .15, .03, .15, q); }); },
      () => { cape(M('#14104a'), 6, 1.35, lit('#c8b6ff')); crown(lit('#e8e0ff'), 6, .22, hy + .55); orbit(3, .85, 1.9, (h, i) => S3(lit(['#c8b6ff', '#ffd9a0', '#9be8ff'][i]), 0, Math.sin(i * 2) * .25, 0, .2, .2, .2, h), .9); }
    ],
    k0: [
      () => { N(col('#3c0509'), -.06, hy + .2, 0, .72, .66, .7); const [a, x, y] = pole(2); for (let i = 0; i < 5; i++) B(M('#c01020', { metalness: .9 }), x - i * .06 - .02 * i * i, y + .14 + i * .17, 0, .16 - i * .02, .22, .05, a).rotation.z = .25 * i; },
      () => { B(col('#d8d4c0'), .26, 1.15, 0, .06, 1, .6); for (let i = 0; i < 6; i++) T(steel, .32, 1.75 - Math.abs(i - 2.5) * .06, -.25 + i * .1, .11, i % 2); blade(lit('#39ff14'), .8, .5); },
      () => { S3(col('#cfe8f4'), .14, hy, 0, .34, .5, .4); for (let i = 0; i < 5; i++) N(see('#bff4ff'), .26, hy - .3, -.14 + i * .07, .06, .2 + (i % 2) * .12, .06).rotation.x = 3.14; const a = blade(see('#bff4ff'), 1.3, .24); for (let i = 0; i < 5; i++) N(see('#bff4ff'), .5 + i * .24, -.96 * tall + .18, 0, .1, .24, .08, a); },
      () => { S3(col('#a88a52'), .04, hy, 0, .56, .6, .54); for (const z of [-.1, .1]) S3(dk, .3, hy + .06, z, .04, .09, .09); for (let i = 0; i < 5; i++) B(dk, .31, hy - .14, -.12 + i * .06, .02, .1, .012).rotation.x = i % 2 ? .5 : -.5; both(n => { for (let i = 0; i < 6; i++) N(col('#d8b450'), -.12 + i * .05, 2.12, n * (.55 + i % 2 * .06), .05, .4, .05).rotation.x = n * (.7 + i * .1); }); const a = weapon(); C3(col('#5a3a1c'), .25, -.96 * tall, 0, .09, .5, .09, a).rotation.z = 1.57; for (let i = 0; i < 6; i++) { const q = i * .45; B(steel, .55 + Math.sin(q) * .42, -.96 * tall + .42 - Math.cos(q) * .42, 0, .22, .09, .04, a).rotation.z = q; } },
      () => { B(dk, .2, hy + .06, 0, .24, .2, .48); B(lit('#ff1030'), .33, hy + .06, 0, .03, .06, .42); B(col('#8a0818'), -.04, hy + .4, 0, .34, .24, .05); const a = blade(col('#222228'), 1.7, .4); for (const d of [-.22, .22]) B(lit('#ff1030'), 1.15, -.96 * tall + d, 0, 1.7, .05, .07, a); }
    ],
    k1: [
      () => { orbit(7, .42, hy + .5, (h, i) => N(see('#bff4ff'), 0, i % 2 * .1, 0, .11, .38, .11, h), .8); trail('#dffcff', .45); },
      () => { N(col('#2a0e06'), -.05, hy + .22, 0, .9, .86, .84); T(lit('#ff7a18'), .02, hy - .12, 0, .66); trail('#6a5a52', .5); orbit(6, .5, .9, (h, i) => S3(lit('#ff7a18'), 0, i % 3 * .3, 0, .06, .06, .06, h)); },
      () => { S3(M('#c8ff9a', { emissive: '#305a10' }), .13, hy, 0, .36, .44, .38); for (const z of [-.08, .08]) S3(dk, .31, hy + .04, z, .05, .1, .1); for (let i = 0; i < 3; i++) B(dk, .3, hy - .15, -.06 + i * .06, .02, .09, .02); u.tend.forEach((q, i) => S3(lit('#8cff3a'), 0, -1.15 - (i % 3) * .2, 0, .12, .16, .12, q)); },
      () => { T(steel, 0, hy + .33, 0, .46); crown(steel, 7, .3, hy + .48); S3(lit('#cfe4ff'), .23, hy + .42, 0, .09, .11, .09); cape(see('#dbe8ff'), 6, 1.4); orbit(3, .9, 1.7, h => { S3(see('#e6f0ff'), 0, 0, 0, .24, .28, .24, h); for (const z of [-.05, .05]) S3(dk, .11, .02, z, .04, .06, .05, h); }, 1.1); },
      () => { const q = grp(.02, hy, 0); B(M('#ff3df2', { wireframe: true, emissive: '#ff3df2' }), 0, 0, 0, .62, .62, .62, q); B(M('#05000a'), 0, 0, 0, .4, .4, .4, q); u.anim.push(t => { q.rotation.y = t; q.position.z = Math.sin(t * 23) > .93 ? .12 : 0; }); orbit(9, .8, 1.5, (h, i) => B(lit(i % 2 ? '#ff3df2' : '#3df0ff'), 0, Math.sin(i * 5) * .6, 0, .11, .11, .11, h), .7); }
    ],
    k2: [
      () => { for (let i = 0; i < 10; i++) C3(gold, Math.cos(i * .628) * .34, hy, Math.sin(i * .628) * .34, .05, .74, .05); for (const y of [-.37, .37]) T(gold, 0, hy + y, 0, .7); const [a, x, y] = pole(1.6); B(gold, x, y, 0, .55, .66, .6, a); },
      () => { S3(col('#2a2a20'), .02, hy + .02, 0, .6, .6, .58); N(col('#cbbf9a'), .55, hy - .08, 0, .22, .66, .2).rotation.z = -1.75; for (const z of [-.13, .13]) S3(lit('#c6ff33'), .3, hy + .1, z, .1, .1, .1); C3(dk, 0, hy + .3, 0, .86, .04, .86); const [a, x, y] = pole(1.5); C3(col('#7a3a1a'), x, y, 0, .34, .6, .34, a).rotation.z = 1.57; },
      () => { const cor = col('#ff7a6a'); B(col('#1c4a52'), .24, 1.6 * tall, 0, .16, .7, .92); both(n => { for (let i = 0; i < 5; i++) N(cor, -.15 + i * .1, 2.2 + (i % 2) * .14, n * (.55 + i % 3 * .07), .09, .34, .09).rotation.x = n * (i - 2) * .3; }); const [a, x, y] = pole(1.7); C3(steel, x, y, 0, .12, .9, .12, a); for (const n of [-1, 1]) { B(steel, x - .14, y + n * .5, 0, .45, .14, .14, a).rotation.z = -n * .5; N(steel, x - .4, y + n * .4, 0, .18, .3, .14, a).rotation.z = 1.9 * n; } T(steel, .02, y, 0, .26, false, a); },
      () => { const br = col('#b08430'); S3(br, .12, hy, 0, .46, .56, .5); for (let i = -2; i < 3; i++) B(lit('#ffb000'), .36, hy - .14, i * .07, .02, .14, .03); const q = grp(-.62, 1.75, 0); C3(br, .14, 0, 0, .09, .3, .09, q).rotation.z = 1.57; both(n => T(br, -.05, n * .24, 0, .36, false, q)); u.anim.push(t => q.rotation.x = t * 2); const [a, x, y] = pole(1.5), w = grp(x, y, 0, a); C3(br, 0, 0, 0, .6, .24, .6, w).rotation.x = 1.57; for (let i = 0; i < 8; i++) B(br, Math.cos(i * .785) * .36, Math.sin(i * .785) * .36, 0, .16, .16, .22, w).rotation.z = i * .785; u.anim.push(t => w.rotation.z = t); },
      () => { const ice = see('#bff4ff'); crown(ice, 7, .8, hy + .6); B(M('#6aa8d0', { metalness: .6, roughness: .15 }), .26, 1.6 * tall, 0, .14, .66, .9); both(n => { for (let i = 0; i < 3; i++) N(ice, 0, 2.4 + i * .05, n * (.5 + i * .13), .2, .8 - i * .14, .2).rotation.x = n * i * .3; }); const [a, x, y] = pole(1.6); B(ice, x, y, 0, .42, 1.1, .42, a); for (const n of [-1, 1]) N(ice, x, y + n * .72, 0, .4, .4, .4, a).rotation.z = n < 0 ? 3.14 : 0; trail('#dffcff', .3); }
    ]
  };

  if (skin > 0 && skin < 6) SKIN[key][skin - 1]();
  if (!tier) return;

  const flame = (x, y, z, h, par = hips) => { const f = N(lit(h), x, y, z, .18, .36, .18, par); u.anim.push(t => f.scale.y = .36 + Math.sin(t * 13 + z * 9) * .12); },
    ult = () => { const q = grp(0, 0, 0); u.ult.push(q); return q; },
    chains = (par, y, rad, n = 10) => orbit(n, rad, y, (h, i) => T(steel, 0, Math.sin(i * 1.7) * .12, 0, .15, i % 2, h), .8, par);

  const MS = {
    s0: [
      () => boots(l => { C3(steel, -.14, -.78, 0, .12, .2, .12, l); S3(lit(acc), -.14, -.92, 0, .1, .12, .1, l); }),
      () => both(n => { C3(steel, -.46, 1.62, n * .2, .2, .62, .2); flame(-.46, 1.14, n * .2, '#3ab8ff'); }),
      () => { S3(armor, -.02, hy + .1, 0, .56, .4, .56); B(lit(acc), .27, hy + .04, 0, .05, .13, .46); cape(see(acc), 4, 1.3); },
      () => { const q = ult(); for (const [d, sp] of [[1.5, 2], [1.8, -1.5]]) { const h = grp(0, 1.4, 0, q), o = T(lit('#ffd75a'), 0, 0, 0, d, true, h); o.scale.z = .2; u.anim.push(t => { h.rotation.x = Math.sin(t * sp) * .5; h.rotation.z = Math.cos(t * sp) * .5; }); } both(n => { B(prestige, -.55, 1.75, n * .48, .08, .14, .6).rotation.x = -n * .4; flame(-.55, 1.62, n * .75, '#3ab8ff'); }); }
    ],
    s1: [
      () => { pads(a => { B(lit('#8ff6ff'), .05, -.84, 0, .25, .2, .25, a); }); B(bone, .26, hy + .04, 0, .02, .18, .05); B(bone, .26, hy + .04, 0, .02, .05, .18); },
      () => both(n => { C3(see('#55ffc8'), -.5, 1.55, n * .36, .18, .55, .18); C3(steel, -.5, 1.86, n * .36, .2, .08, .2); }),
      () => { orbit(2, .9, 2, h => { S3(steel, 0, 0, 0, .2, .13, .2, h); S3(lit(acc), .1, 0, 0, .07, .07, .07, h); }, 2); C3(see('#55e8ff'), .22, -.6, 0, .62, .03, .62, u.arms[0]).rotation.z = 1.57; },
      () => { const q = ult(), h = grp(0, hy + .7, 0, q); T(lit('#ffe08a'), 0, 0, 0, .9, true, h); for (let i = 0; i < 4; i++) { const a = i * 1.571; B(lit('#ffffff'), Math.cos(a) * .45, 0, Math.sin(a) * .45, .14, .04, .14, h); } u.anim.push(t => h.rotation.y = t); B(prestige, .26, 1.56, 0, .08, .5, .56); both(n => B(M('#ffffff'), 0, 2, n * .5, .4, .14, .36)); boots(l => B(prestige, .1, -.6, 0, .14, .5, .22, l)); }
    ],
    s2: [
      () => { pads(a => { for (const z of [-.1, 0, .1]) N(steel, .26, -.86, z, .08, .2, .08, a).rotation.z = -1.57; }); boots(l => B(steel, .12, -.45, 0, .14, .24, .24, l)); },
      () => both(n => { S3(col('#8a6a3a'), 0, 2, n * .58, .62, .4, .55); for (let i = 0; i < 4; i++) T(steel, .3, 1.86 - i * .1, n * (.46 - i * .11), .12, i % 2); }),
      () => { S3(armor, 0, hy + .1, 0, .58, .44, .56); horns(bone, .5); pads(a => { B(lit('#ff5a10'), .1, -.86, 0, .36, .28, .36, a); }); },
      () => { const q = ult(); both(n => { C3(dk, -.45, 2.3, n * .42, .22, .8, .22, q); T(gold, -.45, 2.7, n * .42, .26, true, q); flame(-.45, 2.9, n * .42, '#ff8a20', q); }); B(gold, .27, 1.55, 0, .1, .55, .7); boots(l => B(gold, .1, -.62, 0, .2, .45, .3, l)); T(gold, 0, 1.04, 0, .95); }
    ],
    s3: [
      () => { C3(steel, .26, hy + .2, .12, .12, .22, .12).rotation.z = 1.57; S3(lit('#ff4040'), .38, hy + .2, .12, .07, .07, .07); for (const z of [-.3, 0, .3]) B(col('#6a4a20'), .2, .98, z, .14, .2, .18); },
      () => both(n => { C3(steel, 0, 2.2, n * .5, .07, .5, .07); for (let i = 0; i < 3; i++) T(col('#c87830'), 0, 2.08 + i * .13, n * .5, .22 - i * .04); const z = S3(lit('#7adfff'), 0, 2.52, n * .5, .16, .16, .16); u.anim.push(t => z.scale.setScalar(.14 + Math.random() * .06)); }),
      () => { B(steel, -.55, 2, .1, .09, .9, .09).rotation.x = -.3; B(steel, -.55, 2.55, .3, .08, .08, .4); const q = grp(-.55, 2.68, .5); C3(col('#aaaaaa'), 0, 0, 0, .45, .07, .45, q).rotation.z = 1.1; S3(lit('#66ff88'), .12, .06, 0, .08, .08, .08, q); u.anim.push(t => q.rotation.y = t * 2.5); },
      () => { const q = ult(); orbit(6, .55, hy + .62, (h, i) => B(M(i % 2 ? '#4df3ff' : '#ffd75a', { wireframe: true, emissive: i % 2 ? '#4df3ff' : '#ffd75a' }), 0, 0, 0, .17, .17, .17, h), 1.5, q); T(gold, .3, 1.52, 0, .4, false); S3(lit('#4df3ff'), .3, 1.52, 0, .1, .22, .22); both(n => B(gold, .02, 2, n * .45, .4, .12, .3)); }
    ],
    s4: [
      () => both(n => { const q = grp(.05, .95, n * .36); q.rotation.x = -n * .25; C3(dk, 0, .08, 0, .06, .2, .06, q); N(see('#b58cff'), 0, -.24, 0, .1, .44, .06, q).rotation.x = 3.14; }),
      () => { T(body, 0, 1.88, 0, .62); cape(body, 2, 1.1); horns(dk, .34); },
      () => orbit(4, .75, 1.7, (h, i) => { N(see('#b58cff'), 0, .1, 0, .1, .7, .05, h).rotation.x = 3.14; B(dk, 0, .5, 0, .05, .14, .05, h); }, 1.6),
      () => { const q = ult(); for (let i = 0; i < 10; i++) { const h = grp(-.3, 1.8, -.45 + i * .1, q); N(see(i % 2 ? '#1a0828' : '#4a2080'), -.1, -.7, 0, .16, 1.4 + (i % 3) * .2, .16, h).rotation.x = 3.14; u.anim.push(t => { h.rotation.z = -.35 + Math.sin(t * 2.5 + i) * .25; h.rotation.x = Math.cos(t * 2 + i) * .18; }); } both(n => { N(lit('#8a3aff'), 0, hy + .55, n * .3, .14, .75, .14).rotation.x = n * .8; }); }
    ],
    k0: [
      () => { const a = blade(steel, .95, .4); for (let i = 0; i < 5; i++) N(steel, .45 + i * .17, -.96 * tall + .26, 0, .09, .14, .05, a); pads(x => { for (const y of [-.55, -.68]) T(dk, 0, y, 0, .28, true, x); }); },
      () => { S3(col('#a81820'), .16, hy, 0, .34, .52, .5); horns(bone, .45); B(dk, .34, hy + .06, .05, .01, .42, .02).rotation.x = .45; for (const z of [-.09, .09]) S3(lit('#ffd030'), .33, hy + .07, z, .04, .07, .09); for (const z of [-.08, .08]) N(bone, .34, hy - .14, z, .05, .14, .05); },
      () => { B(armor, -.05, 2.02 * tall, 0, .5, .18, 1); cape(col('#2a0408'), 6, 1.4); chains(hips, 1.3, .8); },
      () => { const q = ult(); for (let i = 0; i < 4; i++) both(n => B(lit('#ff2a10'), .27, 1.3 + i * .17, n * .16, .04, .05, .28, q).rotation.x = n * .35); const a = blade(col('#1a0604'), 1.9, .46); B(lit('#ff5a00'), 1.25, -.96 * tall, 0, 1.8, .11, .09, a); for (let i = 0; i < 6; i++) flame(.5 + i * .3, -.96 * tall + .36, 0, '#ff5a00', a); }
    ],
    k1: [
      () => { pads(a => { for (const z of [-.12, 0, .12]) N(see(acc), .18, -1.3, z, .07, .55, .07, a).rotation.z = -2.4; }); T(lit(acc), .08, hy + .02, 0, .62, false); },
      () => orbit(3, .95, 1.4, h => { S3(see('#9bffea'), 0, 0, 0, .26, .3, .26, h); for (const y of [-.17, .17]) T(dk, 0, y, 0, .22, true, h); }, 1.2),
      () => { crown(dk, 6, .55, hy + .55); for (let i = -2; i < 3; i++) S3(lit('#ff3adf'), .24, hy + .28 - Math.abs(i) * .03, i * .09, .06, .08, .06); },
      () => { const q = ult(); orbit(9, .75, hy + .55, (h, i) => N(M('#0a0614', { metalness: .9, roughness: .15 }), 0, Math.sin(i * 3) * .14, 0, .13, .5, .1, h), .6, q); S3(lit('#e8dcff'), .22, 1.55, 0, .22, .34, .34, q); T(lit('#b58cff'), .22, 1.55, 0, .55, false, q); }
    ],
    k2: [
      () => { T(dk, 0, 1.92 * tall, 0, .7); for (let i = 0; i < 8; i++) N(steel, Math.cos(i * .785) * .36, 2.02 * tall, Math.sin(i * .785) * .36, .09, .24, .09); if (u.wpn) for (const y of [-.34, .34]) T(gold, 1.1, -.94, 0, .5, false, u.wpn); },
      () => both(n => { C3(dk, -.1, 2.28, n * .62, .36, .18, .36); flame(-.1, 2.55, n * .62, '#ff7a10'); }),
      () => { for (let i = 0; i < 8; i++) { N(col('#2a2a30'), Math.cos(i * .785) * .3, hy + .55, Math.sin(i * .785) * .3, .11, .62, .11); } T(dk, 0, hy + .3, 0, .72); },
      () => { const q = ult(), ob = M('#141018', { metalness: .95, roughness: .2 }); B(ob, .27, 1.6 * tall, 0, .18, .72, .98, q); for (const z of [-.3, 0, .3]) B(gold, .38, 1.6 * tall, z, .02, .72, .05, q); both(n => B(ob, 0, 2.14, n * .62, .62, .3, .5, q)); const a = weapon(); C3(dk, .55, -.94 * tall, 0, .11, 1.7, .11, a).rotation.z = 1.57; B(ob, 1.4, -.94 * tall, 0, .6, .72, .66, a); B(lit('#ff8a10'), 1.4, -.94 * tall, 0, .64, .22, .7, a); }
    ]
  };

  for (let i = 0; i < tier; i++) MS[key][i]();
  if (tier >= 3) trail(acc, tier > 3 ? .8 : .45);
}

/* Ability & Gadget 3D Constructors */
const met = (c, o) => M(c, { metalness: .85, roughness: .3, ...o });
const glo = c => M(c, { emissive: c, emissiveIntensity: .9 });
const holo = c => M(c, { emissive: c, transparent: true, opacity: .45 });
const steelMat = () => met('#c8d0d8');
const darkMat = () => met('#2a2e36');
const giltMat = () => met('#e8b838', { emissive: '#3a2800' });
const sub = (par, x = 0, y = 0, z = 0) => { const q = new T3.Group; q.position.set(x, y, z); par.add(q); return q; };
const bx = (g, m, x, y, z, a, b, c) => P(g, BOX, m, x, y, z, a, b, c);
const cy = (g, m, x, y, z, a, b, c) => P(g, CYL, m, x, y, z, a, b, c);
const sp = (g, m, x, y, z, d) => P(g, BALL, m, x, y, z, d, d, d);
const cn = (g, m, x, y, z, a, b, c) => P(g, CONE, m, x, y, z, a, b, c);
const tor = (g, m, x, y, z, d, flat) => { const o = P(g, RING, m, x, y, z, d, d, d * .6); if (flat) o.rotation.x = 1.5708; else o.rotation.y = 1.5708; return o; };

function empModel(n) {
  const g = new T3.Group, leg = n >= 4 ? met('#3a2060') : n ? steelMat() : darkMat(), head = sub(g, 0, 1.02, 0);
  for (let i = 0; i < 3; i++) { const q = sub(g); q.rotation.y = i * 2.094; cy(q, leg, .28, .3, 0, n ? .14 : .09, .75, n ? .14 : .09).rotation.z = .65; bx(q, leg, .52, .05, 0, .2, .1, .2); }
  cy(g, n >= 4 ? giltMat() : darkMat(), 0, .65, 0, n >= 4 ? .42 : .28, .4, n >= 4 ? .42 : .28);
  bx(head, n >= 4 ? met('#4a2a80') : darkMat(), 0, 0, 0, .5, .3, .42);
  const barrel = n >= 4 ? giltMat() : n ? met('#b8903a') : steelMat();
  for (const z of n >= 2 ? [-.13, .13] : [0]) { cy(head, barrel, .42, 0, z, .13, .45, .13).rotation.z = 1.5708; sp(head, glo('#44eeff'), .68, 0, z, .1); }
  const core = sp(head, glo('#44eeff'), 0, .24, 0, .26), coil = n >= 2 ? sub(head, .45, 0, 0) : null;
  if (coil) tor(coil, met('#c87830'), 0, 0, 0, .5);
  const sat = n >= 3 ? sub(g, 0, 1.55, 0) : null;
  if (sat) { sp(sat, steelMat(), .5, 0, 0, .16); bx(sat, glo('#4488ff'), .5, 0, 0, .04, .04, .42); }
  const prism = n >= 4 ? cn(head, holo('#c890ff'), 0, .95, 0, .34, .5, .34) : null;
  g.userData.anim = (t, q) => {
    const k = S && S.k;
    head.rotation.y = (k && D(q, k) < 220) ? -Math.atan2(k.y - q.y, k.x - q.x) : t * 1.2;
    core.scale.setScalar(.24 + Math.sin(t * 7) * .05);
    if (coil) coil.rotation.x = t * 9;
    if (sat) sat.rotation.y = t * 2.5;
    if (prism) prism.rotation.y = t * 3;
  };
  return g;
}

function wireModel(n) {
  const g = new T3.Group, L = 1.7, post = n >= 4 ? giltMat() : steelMat(), beams = [], fx = [], beam = (y, c) => { const b = bx(g, glo(c), 0, y, 0, .04, .04, L * 2); beams.push(b); return b; };
  for (const z of [-L, L]) {
    if (n >= 4) { cy(g, darkMat(), 0, .45, z, .3, .9, .3); cn(g, post, 0, 1.05, z, .34, .35, .34); const d = sp(g, glo('#ff44dd'), 0, 1.45, z, .22); d.scale.y = .34; fx.push(d); }
    else { cy(g, post, 0, .32, z, .14, .64, .14); cn(g, darkMat(), 0, .02, z, .24, .2, .24); if (n) for (const y of [.16, .36]) cy(g, M('#e8c020'), 0, y, z, .17, .08, .17); }
    const lamp = sp(g, glo(n ? '#ffaa00' : '#ff2244'), 0, n >= 4 ? .95 : .7, z, n ? .19 : .12);
    fx.push(lamp);
  }
  beam(.45, '#ff33dd');
  if (n >= 2) beam(.18, '#ff33dd');
  const braid = n >= 4 ? [...Array(24)].map((_, i) => sp(g, glo(i % 2 ? '#44eeff' : '#ffd75a'), 0, .45, 0, .09)) : [],
    arcs = n >= 3 ? [0, 1, 2].map(() => sp(g, glo('#cfffff'), 0, .45, 0, .13)) : [];
  g.userData.anim = t => {
    fx.forEach((o, i) => { o.visible = i > 1 && n < 4 ? Math.sin(t * 6 + i * 3) > -.3 : true; if (n >= 4 && o.position.y > 1.3) o.rotation.y = t * 4; });
    arcs.forEach((o, i) => o.position.set(R(.12, -.12), .45 + R(.14, -.14), (i - 1) * .7 + R(.25, -.25)));
    braid.forEach((o, i) => { const z = -L + i * L * 2 / 23, a = z * 5 + t * 8 + (i % 2) * 3.14; o.position.set(Math.cos(a) * .15, .45 + Math.sin(a) * .15, z); });
  };
  return g;
}

function wrenchOne(par, m, edge, teeth) {
  const w = sub(par);
  bx(w, m, 0, 0, 0, .14, .9, .1);
  for (const d of [-1, 1]) {
    const h = sub(w, 0, d * .55, 0);
    tor(h, m, 0, 0, 0, .3).rotation.y = 0;
    for (const x of [-.11, .11]) {
      bx(h, m, x, d * .14, 0, .1, .2, .11);
      if (edge) bx(h, edge, x, d * .26, 0, .11, .04, .12);
      if (teeth) for (let i = 0; i < 2; i++) bx(h, edge, x * .55, d * (.1 + i * .08), 0, .05, .04, .06);
    }
  }
  return w;
}

function wrenchModel(n) {
  const g = new T3.Group, m = n >= 4 ? giltMat() : n ? met('#eef4ff', { roughness: .12 }) : steelMat(), a = wrenchOne(g, m, n >= 2 ? glo('#3aa8ff') : null, n >= 2), b = n >= 3 ? wrenchOne(g, m, glo('#3aa8ff'), true) : null, ring = n >= 4 ? sub(g) : null;
  if (n) g.scale.setScalar(1.2);
  if (ring) { tor(ring, holo('#6ab8ff'), 0, 0, 0, 2, true); for (let i = 0; i < 8; i++) bx(ring, holo('#6ab8ff'), Math.cos(i * .785) * 1, 0, Math.sin(i * .785) * 1, .18, .18, .04).rotation.y = -i * .785; }
  g.userData.anim = t => { a.rotation.z = .7; a.rotation.y = t * 4; if (b) { b.rotation.z = -.7; b.rotation.y = -t * 4; } if (ring) ring.rotation.y = t; };
  return g;
}

function droneModel(n, base, acc) {
  const g = new T3.Group, hull = met(base, { metalness: .4 }), light = glo(acc), spin = [], body = sp(g, hull, 0, 0, 0, .62);
  body.scale.y = .34;
  bx(g, light, 0, .2, 0, .34, .06, .1);
  bx(g, light, 0, .2, 0, .1, .06, .34);
  sp(g, light, .3, 0, 0, .14);
  const area = tor(g, light, 0, -1.9, 0, 7, true);
  area.scale.z = .4;
  area.castShadow = false;
  if (n) {
    bx(g, hull, -.3, .18, 0, .22, .32, .05);
    bx(g, light, -.3, .38, 0, .16, .05, .06);
    for (const z of [-.45, .45]) { bx(g, hull, 0, 0, z * .8, .1, .06, .2); cy(g, light, 0, 0, z, .1, .3, .1).rotation.z = 1.5708; }
  }
  if (n >= 2) for (let i = 0; i < 4; i++) {
    const a = .785 + i * 1.5708, x = Math.cos(a) * .6, z = Math.sin(a) * .6;
    bx(g, darkMat(), x / 2, 0, z / 2, .6, .05, .07).rotation.y = -a;
    const r = sub(g, x, .1, z);
    bx(r, steelMat(), 0, 0, 0, .4, .015, .05);
    tor(g, light, x, .08, z, .4, true);
    spin.push(r);
  }
  const wave = n >= 2 ? tor(g, holo(acc), 0, -1.92, 0, 1, true) : null, esc = n >= 3 ? sub(g) : null;
  if (esc) for (const x of [-1.1, 1.1]) { const e = sp(esc, hull, x, .15, 0, .24); e.scale.y = .16; sp(esc, light, x, .26, 0, .1); }
  if (n >= 4) {
    for (const z of [-1, 1]) for (let i = 0; i < 4; i++) bx(g, giltMat(), -.1 - i * .05, .1 + i * .11, z * (.55 + i * .14), .14, .05, .45 - i * .07).rotation.x = -z * (.35 + i * .12);
    tor(g, glo('#ffe08a'), 0, .62, 0, .55, true);
  }
  g.userData.anim = t => { spin.forEach(r => r.rotation.y = t * 25); if (esc) esc.rotation.y = t * 2.2; if (wave) { const f = t * .8 % 1, d = 1 + f * 6; wave.scale.set(d, d, .3); wave.material.opacity = .5 * (1 - f); } };
  return g;
}

function dartModel(n) {
  const g = new T3.Group, serum = glo(n ? '#7dffb0' : '#3ddc6a'), tip = n >= 4 ? giltMat() : steelMat(), twist = sub(g);
  if (n >= 2) {
    for (const z of [-.08, .08]) cy(twist, serum, 0, 0, z, .11, .45, .11).rotation.z = 1.5708;
    for (const x of [-.22, .22]) cy(twist, tip, x, 0, 0, .3, .07, .3).rotation.z = 1.5708;
  } else {
    cy(g, serum, 0, 0, 0, n ? .19 : .15, .45, n ? .19 : .15).rotation.z = 1.5708;
    cy(g, tip, -.24, 0, 0, .22, .06, .22).rotation.z = 1.5708;
  }
  cy(g, tip, .38, 0, 0, .035, .34, .035).rotation.z = 1.5708;
  if (n >= 3) cn(g, n >= 4 ? giltMat() : glo('#c8ffee'), .62, 0, 0, .17, .3, .17).rotation.z = -1.5708;
  if (n) for (let i = 0; i < 4; i++) { const f = sub(g, -.3, 0, 0); f.rotation.x = i * 1.5708; bx(f, tip, 0, .12, 0, .18, .16, .02); }
  const wake = sub(g), dots = [...Array(n >= 4 ? 1 : 8)].map((_, i) => n >= 4 ? bx(wake, holo('#ffe08a'), -1.15, 0, 0, 1.7, .16, .015) : sp(wake, serum, -.4 - i * .16, 0, 0, .11 - i * .01));
  g.userData.anim = t => {
    twist.rotation.x = t * 14;
    if (n == 2 || n == 3) dots.forEach((d, i) => { const a = t * 16 - i * .9; d.position.y = Math.sin(a) * (n == 2 ? .16 : R(.1, -.1)); d.position.z = Math.cos(a) * (n == 2 ? .16 : R(.1, -.1)); });
    if (n >= 4) dots[0].rotation.x = Math.sin(t * 10) * .4;
  };
  return g;
}

function hookModel(n) {
  const g = new T3.Group, m = n >= 4 ? giltMat() : n ? steelMat() : darkMat();
  sp(g, m, 0, 0, 0, n ? .26 : .18);
  for (let i = 0; i < 3; i++) { const q = sub(g); q.rotation.x = i * 2.094; bx(q, m, .14, .14, 0, .3, .06, .06).rotation.z = .6; cn(q, m, .32, .22, 0, .08, .22, .08).rotation.z = -2.2; }
  if (n >= 4) cn(g, m, .34, 0, 0, .16, .45, .16).rotation.z = -1.5708;
  const winch = n >= 3 ? sub(g, -.15, 0, 0) : null;
  if (winch) { tor(winch, steelMat(), 0, 0, 0, .55); for (let i = 0; i < 6; i++) bx(winch, steelMat(), 0, Math.cos(i * 1.047) * .3, Math.sin(i * 1.047) * .3, .1, .09, .09); }
  const flare = n >= 4 ? sub(g, .15, 0, 0) : null;
  if (flare) for (let i = 0; i < 6; i++) { const q = sub(flare); q.rotation.x = i * 1.047; bx(q, holo('#fff0a0'), 0, .45, 0, .04, .45, .04); }
  g.userData.anim = t => { if (winch) winch.rotation.x = t * 12; if (flare) flare.scale.setScalar(.8 + Math.abs(Math.sin(t * 14)) * .5); };
  return g;
}

function bearModel(n) {
  const g = new T3.Group, m = n >= 4 ? met('#14101a', { roughness: .2 }) : met('#99a0a8'), rim = n >= 4 ? giltMat() : darkMat();
  tor(g, rim, 0, .08, 0, n >= 2 ? 1.2 : 1.05, true);
  cy(g, n >= 4 ? glo('#ff6a10') : darkMat(), 0, .05, 0, .4, .08, .4);
  for (const side of [-1, 1]) for (let row = 0; row < (n ? 2 : 1); row++) for (let i = 0; i < 6; i++) {
    const a = (i + .5) * .524 + (side < 0 ? 3.14 : 0), d = .52 - row * .17;
    cn(g, n >= 4 ? (i % 2 ? giltMat() : m) : m, Math.cos(a) * d, .2, Math.sin(a) * d, .13 - row * .03, .34 - row * .1, .13 - row * .03);
    if (n >= 2 && !row) sp(g, glo('#ff7a20'), Math.cos(a) * d, .38, Math.sin(a) * d, .07);
  }
  if (n >= 2) for (let i = 0; i < 8; i++) cn(g, rim, Math.cos(i * .785) * .72, .1, Math.sin(i * .785) * .72, .14, .3, .14).rotation.set(Math.sin(i * .785) * 1.57, 0, -Math.cos(i * .785) * 1.57);
  if (n >= 3) for (let c = 0; c < 3; c++) { const q = sub(g); q.rotation.y = c * 2.094 + .4; for (let i = 0; i < 4; i++) tor(q, steelMat(), .82 + i * .14, .06, 0, .17, i % 2 == 0); }
  return g;
}