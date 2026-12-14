/* ===== Global Constants & Utilities ===== */
const $ = id => document.getElementById(id);
const C = $('c'), g = C.getContext('2d');
const F = document.createElement('canvas'), f = F.getContext('2d');

const TAU = Math.PI * 2;
const WW = 2080, WH = 1560, CS = 40, COLS = 52, ROWS = 39;
const KEY = 'nightfall3d';
const K = 1 / 20;

const R = (a = 1, b = 0) => b + Math.random() * (a - b);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const pickOne = a => a[Math.random() * a.length | 0];

/* ===== Characters, Abilities & Shop ===== */
const SURV = [
  ['Runner', 0, 'Blink and decoys', '#2a7a9a'],
  ['Medic', 0, 'Healing and syringes', '#3d8a58'],
  ['Brawler', 300, 'Slam and grapple', '#a8621f'],
  ['Engineer', 450, 'Turrets and repairs', '#a89a22'],
  ['Shadow', 600, 'Cloak and mines', '#5d3f8a']
];

const KIT = [
  ['dash', 'surge', 'decoy'],
  ['beacon', 'stim', 'defib'],
  ['slam', 'grapple', 'guard'],
  ['emp', 'overclock', 'tripwire'],
  ['cloak', 'shadowstep', 'smokebomb']
];

const AB = {};
[
  ['Phase Dash', 'Smooth forward dash', 12],
  ['Adrenaline Surge', 'Full stamina and 4s burst', 16],
  ['Decoy Hologram', 'Runner clone baits the killer', 18],
  ['Healing Beacon', 'Drone heals nearby, slows bleed-out', 18],
  ['Nano-Stim Dart', 'Fired heal +1 HP and speed', 11],
  ['Defibrillator', 'Downed ally revives twice as fast', 20],
  ['Shockwave Slam', 'Stun and knockback', 18],
  ['Grapple Hook', 'Tether pull to an anchor', 13],
  ['Iron Guard', '1.5s parry stuns the killer', 15],
  ['EMP Turret', 'Zaps and slows the killer', 16],
  ['Overclock Wrench', '+18% on nearest generator', 18],
  ['Arc Tripwire', 'Slows and reveals the killer', 14],
  ['Cloak Veil', 'Near-invisible 5s', 16],
  ['Shadow Step', 'Blink through thin obstacles', 14],
  ['Eclipse Smoke', 'Dark cloud hides survivors', 17]
].forEach((a, i) => {
  AB[KIT[i / 3 | 0][i % 3]] = [a[0], a[1], i / 3 | 0, a[2]];
});

const KILL = [
  ['Stalker', 0, 150, ['Lunge', 5], ['Blood Tracker', 18], '#3a1a1a', ['Dread Howl', 20]],
  ['Phantom', 500, 152, ['Teleport', 12], ['Hallucinate', 20], '#2c2244', ['Wraith Rush', 18]],
  ['Warden', 800, 142, ['Bear Trap', 10], ['Rage', 25], '#3a2c1a', ['Ground Quake', 22]]
];

const PRICE = [0, 150, 250, 400, 500, 650];

const SHOP = {
  s0: [['Cyber Neon', '#101828', '#00f0ff'], ['Spring Runner', '#3f7d4a', '#ff9ecb'], ['Ghost Runner', '#c9d6e8', '#8fffe0'], ['SolarFlare', '#b86a00', '#ffd23a'], ['Street Racer', '#17191d', '#22e5ff']],
  s1: [['Night Shift', '#18222e', '#39ff6a'], ['Biohazard', '#3f4f12', '#b6ff00'], ['Crimson Cross', '#5a0b12', '#ff5566'], ['Valkyrie', '#e9e4d2', '#ffd75a'], ['Deep Sea Diver', '#24505a', '#8fe8ff']],
  s2: [['Iron Fist', '#4b5563', '#f59e0b'], ['Frostbite', '#1e3a5f', '#9be8ff'], ['Lava Breaker', '#1a1214', '#ff6a00'], ['Mecha Heavy', '#d8a800', '#ffe66b'], ['Stone Golem', '#6d6a66', '#55ffd0']],
  s3: [['Stealth Ops', '#141a14', '#66ff88'], ['Hazard Crew', '#b8860b', '#ffcc00'], ['Blueprint', '#0b2a66', '#7ab8ff'], ['Cyberpunk Tech', '#1b1030', '#ff2bd6'], ['Steampunk Tinker', '#5a3a1c', '#ffb35a']],
  s4: [['Void Walker', '#0c0716', '#a855f7'], ['Blood Moon', '#2a050a', '#ff2244'], ['Snow Wraith', '#c9d6df', '#38bdf8'], ['Samurai Ronin', '#2b1c1c', '#e0243a'], ['Astral Eclipse', '#101040', '#c8b6ff']],
  k0: [['Crimson Reaper', '#3c0509', '#ff2233'], ['Butcher Neon', '#20201c', '#39ff14'], ['Winter Stalker', '#20344a', '#9be8ff'], ['Scarecrow', '#6b5327', '#ffae2b'], ['Cyber Executioner', '#0c0c10', '#ff1030']],
  k1: [['Frost Spirit', '#12324a', '#7df9ff'], ['Ember Ghost', '#3a1206', '#ff7a18'], ['Toxic Shade', '#10260f', '#8cff3a'], ['Banshee Queen', '#46506a', '#e6f0ff'], ['Void Anomaly', '#08040f', '#ff3df2']],
  k2: [['Gilded Jailer', '#4a3308', '#ffd75a'], ['Plague Warden', '#27340f', '#c6ff33'], ['Abyss Warden', '#10303a', '#35e0c0'], ['Clockwork Automaton', '#4a3416', '#ffb000'], ['Frost Titan', '#2a4a66', '#bff4ff']]
};

const DEF = {
  s0: ['#1c6f8c', '#4df3ff'], s1: ['#e8eef2', '#22d3ee'], s2: ['#8a4b1c', '#ffb347'],
  s3: ['#8c7d1e', '#ffe14d'], s4: ['#2a1f3d', '#b58cff'], k0: ['#3a2a22', '#ff2a1a'],
  k1: ['#2a2350', '#59f3ff'], k2: ['#3b332c', '#ff8a1e']
};

const skinName = (key, n) => n == 0 ? 'Default' : n < 6 ? SHOP[key][n - 1][0] : 'Milestone ' + ['I', 'II', 'III', 'IV'][n - 6];

/* ===== Maps & Wall Colors ===== */
const MAPS = [
  ['Whispering Woods', 'Pines, cabins, fallen logs', '#16251a', '150,170,160'],
  ['Abandoned Asylum', 'Tight halls, flickering lights', '#24262b', '110,120,140'],
  ['Misty Docks', 'Containers, piers, coastal fog', '#17242e', '130,160,180'],
  ['Abyssal Reactor', 'Catwalks, pipes, coolant pools'],
  ['Frostbound Ruins', 'Stone pillars, broken walls, snow']
];

const WC = {
  cabin: '#6b4527', log: '#6a4a2a', ward: '#8a949a', bed: '#c8d0d8',
  warehouse: '#56606a', box0: '#8a382c', box1: '#2c5a88', box2: '#5c7030',
  crate: '#8a6a3a', edge: '#14181a', core: '#18342c', reactor: '#3c4650',
  pipe: '#8a6a20', pillar: '#8d9aa6', ruin: '#66727e', ice: '#a8d8ee'
};

const DEFEAT_AUDIO_URI = ""; /* paste your data:audio/mpeg;base64,... string here */

/* ===== Persistent Save State ===== */
let save = {
  coins: 0, surv: [0, 1], kill: [0], s: 0, k: 0,
  load: ['dash', 'decoy'], chance: 10, force: false,
  skins: {}, eq: {}, lv: {}
};

try {
  Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {});
} catch (e) {}

if (!save.v2) {
  for (const k in save.eq) if (save.eq[k] >= 4 && save.eq[k] <= 7) save.eq[k] += 2;
  save.v2 = 1;
}

const store = () => {
  if (!window.SANDBOX) {
    try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {}
  }
  $('coins').textContent = 'Coins: ' + save.coins;
};

const level = key => save.lv[key] || (save.lv[key] = [1, 0]);
const need = L => 10 + (L - 1) * 2;
const eq = key => save.eq[key] || 0;
const owned = key => save.skins[key] || [0];
const unlocked = (key, n) => n == 0 || (n < 6 ? owned(key).includes(n) : level(key)[0] >= (n - 5) * 25);