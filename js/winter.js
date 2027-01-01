// Winter Mode for Monster School Infinite Parkour (v56)
// Mode toggle (Normal / Winter), snowy world (parkour, school, village),
// path with candy canes & snowmen, Winter Town Square extras, 5 Fair Stalls
// with Minecraft-villager NPC sellers, Star Bean Cafe, wearable winter clothes,
// placeable MS figurines in village houses, held food/drink eat/drink animation,
// Town Square Ice Golem boss fight, and Wither Skeleton snow BUILD helper.
import * as THREE from '../vendor/three.module.js';
import { createSelfBuildHelper } from './marsbot.js';

const LS_MODE = 'msp_winter_mode';
const LS_CLOTHES = 'msp_winter_clothes';
const LS_FIGS = 'msp_winter_figs';

const BOX = new THREE.BoxGeometry(1, 1, 1);
const MATS = new Map();
function mat(hex, extra) {
  const key = hex + '|' + (extra ? JSON.stringify(extra) : '');
  let m = MATS.get(key);
  if (!m) { m = new THREE.MeshLambertMaterial(Object.assign({ color: hex }, extra || {})); MATS.set(key, m); }
  return m;
}
function basic(hex, extra) {
  return new THREE.MeshBasicMaterial(Object.assign({ color: hex }, extra || {}));
}
function box(parent, x, y, z, sx, sy, sz, m) {
  const b = new THREE.Mesh(BOX, m);
  b.scale.set(sx, sy, sz);
  b.position.set(x, y + sy / 2, z);
  parent.add(b);
  return b;
}

function makeSignTex(lines, bg = '#153b2b', fg = '#ffffff', border = '#ffd23a', w = 512, h = 128) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.strokeStyle = border; c.lineWidth = 8; c.strokeRect(5, 5, w - 10, h - 10);
  c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
  const arr = Array.isArray(lines) ? lines : [lines];
  const step = h / (arr.length + 1);
  arr.forEach((ln, i) => {
    let fs = arr.length === 1 ? 42 : 32;
    do { c.font = '900 ' + fs + 'px system-ui,sans-serif'; fs -= 2; } while (c.measureText(ln).width > w - 34 && fs > 14);
    c.fillText(ln, w / 2, step * (i + 1));
  });
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------- MODE STATE ----------------
let winterOn = false;
try { winterOn = localStorage.getItem(LS_MODE) === '1'; } catch (e) {}
const changeListeners = new Set();

export function isWinter() { return !!winterOn; }
export function onWinterChange(fn) { changeListeners.add(fn); return () => changeListeners.delete(fn); }

// ---------------- PERSISTENT DATA ----------------
function loadJSON(key, fallback) {
  try {
    const s = localStorage.getItem(key);
    if (!s) return fallback;
    const p = JSON.parse(s);
    return p && typeof p === 'object' ? p : fallback;
  } catch (e) { return fallback; }
}
function saveJSON(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
}

// ---------------- FAIR STALL CATALOG ----------------
export const STALLS = [
  {
    id: 'sweets', ico: '🍪', name: 'Sweets Stall', sign: ['🍪 SWEETS & TREATS', 'Cookies · Cocoa · Candy'],
    x: 88, z: -32, rot: 0, roofCol: 0xd7263d, robeCol: 0x9b2c2c,
    items: [
      { id: 'cookies', ico: '🍪', name: 'Cookies', price: 5, kind: 'food', drink: false, col: 0xc68642, acc: 0x3b2314 },
      { id: 'cocoa', ico: '☕', name: 'Hot Cocoa', price: 6, kind: 'food', drink: true, col: 0x6b3e1d, acc: 0xffffff },
      { id: 'hotchoc', ico: '🍫', name: 'Hot Chocolate', price: 6, kind: 'food', drink: true, col: 0x4a2511, acc: 0xffd2a6 },
      { id: 'gingerbread', ico: '🍪', name: 'Gingerbread', price: 5, kind: 'food', drink: false, col: 0xb5651d, acc: 0xffffff },
      { id: 'candycane', ico: '🍬', name: 'Candy Cane', price: 4, kind: 'food', drink: false, col: 0xe63946, acc: 0xffffff }
    ]
  },
  {
    id: 'starbean', ico: '☕', name: 'Star Bean Cafe', sign: ['☕ STAR BEAN', 'Winter Coffee & Milkshakes'],
    x: 104, z: -35, rot: 0, roofCol: 0x1b6b3a, robeCol: 0x14532d, isCafe: true,
    items: [
      { id: 'winter_latte', ico: '☕', name: 'Winter Latte', price: 8, kind: 'food', drink: true, col: 0xdcb48c, acc: 0x1b6b3a },
      { id: 'peppermint_mocha', ico: '🥤', name: 'Peppermint Mocha', price: 9, kind: 'food', drink: true, col: 0x5c2e16, acc: 0xe63946 },
      { id: 'berry_milkshake', ico: '🥤', name: 'Berry Milkshake', price: 8, kind: 'food', drink: true, col: 0xff9ec7, acc: 0xffffff },
      { id: 'cinnamon_roll', ico: '🥐', name: 'Cinnamon Roll', price: 6, kind: 'food', drink: false, col: 0xc98a4b, acc: 0xfff5e6 },
      { id: 'caramel_macchiato', ico: '☕', name: 'Caramel Drink', price: 9, kind: 'food', drink: true, col: 0xe0a153, acc: 0x1b6b3a }
    ]
  },
  {
    id: 'souvenirs', ico: '🎁', name: 'Souvenirs', sign: ['🎁 SOUVENIRS', 'Snow Globes · 2027'],
    x: 120, z: -32, rot: 0, roofCol: 0x2a6fdb, robeCol: 0x1e40af,
    items: [
      { id: 'snow_globe', ico: '🔮', name: 'Snow Globe', price: 10, kind: 'souvenir', col: 0xb8ecff, acc: 0x6b4226 },
      { id: 'ornament', ico: '🪩', name: 'Tree Ornament', price: 6, kind: 'souvenir', col: 0xffd23a, acc: 0xe63946 },
      { id: 'magnet_2027', ico: '🧲', name: '2027 Magnet', price: 5, kind: 'souvenir', col: 0xe63946, acc: 0xffd23a },
      { id: 'mini_lantern', ico: '🏮', name: 'Winter Lantern', price: 8, kind: 'souvenir', col: 0xffb703, acc: 0x3b2a1a }
    ]
  },
  {
    id: 'clothes', ico: '🧣', name: 'Winter Clothes', sign: ['🧣 WINTER CLOTHES', 'Wearable Gear!'],
    x: 86, z: -2, rot: Math.PI / 2, roofCol: 0x8e44ad, robeCol: 0x6b21a8,
    items: [
      { id: 'scarf', ico: '🧣', name: 'Cozy Scarf', price: 12, kind: 'cloth' },
      { id: 'mittens', ico: '🧤', name: 'Warm Mittens', price: 10, kind: 'cloth' },
      { id: 'hat', ico: '🧶', name: 'Winter Hat', price: 12, kind: 'cloth' },
      { id: 'earmuffs', ico: '🎧', name: 'Fluffy Earmuffs', price: 10, kind: 'cloth' }
    ]
  },
  {
    id: 'figurines', ico: '🧸', name: 'MS Figurines', sign: ['🧸 MS FIGURINES', 'Collect & Put in House!'],
    x: 106, z: 8, rot: Math.PI, roofCol: 0xe67e22, robeCol: 0x9a3412,
    items: [
      { id: 'wither', ico: '🖤', name: 'Wither Skeleton', price: 15, kind: 'fig', body: 0x222226, head: 0x1a1a1e, eye: 0x55ff77 },
      { id: 'skeleton', ico: '💀', name: 'Skeleton', price: 12, kind: 'fig', body: 0xd8d8d8, head: 0xe8e8e8, eye: 0x1a1a1a },
      { id: 'zombie', ico: '🧟', name: 'Zombie', price: 12, kind: 'fig', body: 0x2a8f9d, head: 0x4b9441, eye: 0x1a1a1a },
      { id: 'creeper', ico: '💚', name: 'Creeper', price: 12, kind: 'fig', body: 0x3ba832, head: 0x47bf3c, eye: 0x111111 },
      { id: 'enderman', ico: '🟣', name: 'Enderman', price: 15, kind: 'fig', body: 0x141418, head: 0x141418, eye: 0xd65aff },
      { id: 'slime', ico: '🟢', name: 'Slime', price: 10, kind: 'fig', body: 0x62d84e, head: 0x73e65c, eye: 0x1b3a17 },
      { id: 'ghast', ico: '👻', name: 'Ghast', price: 15, kind: 'fig', body: 0xf0f4f8, head: 0xf8fbff, eye: 0x222222 },
      { id: 'herobrine', ico: '⚡', name: 'Herobrine', price: 20, kind: 'fig', body: 0x1e88a8, head: 0xd4a373, eye: 0xffffff },
      { id: 'pigman', ico: '🐷', name: 'Zombie Pigman', price: 12, kind: 'fig', body: 0x7b563c, head: 0xe89eb0, eye: 0x222222 }
    ]
  }
];

const FIG_MAP = new Map(STALLS.find(s => s.id === 'figurines').items.map(f => [f.id, f]));

// ---------------- 3D BUILDERS ----------------
function buildVillagerSeller(robeHex) {
  const g = new THREE.Group();
  // Legs / robe
  box(g, 0, 0, 0, 0.56, 0.92, 0.42, mat(robeHex));
  // Apron trim
  box(g, 0, 0.1, 0.22, 0.36, 0.65, 0.04, mat(0xf4efe4));
  // Folded arms
  box(g, 0, 0.52, 0.26, 0.64, 0.22, 0.22, mat(robeHex));
  // Tall classic villager head
  const head = new THREE.Group();
  head.position.set(0, 0.92, 0);
  box(head, 0, 0, 0, 0.5, 0.66, 0.5, mat(0xc7926a));
  // Unibrow + emerald eyes + signature villager nose
  box(head, 0, 0.38, 0.26, 0.42, 0.07, 0.04, mat(0x3a2416));
  box(head, -0.11, 0.28, 0.26, 0.09, 0.08, 0.04, mat(0x2ecc71));
  box(head,  0.11, 0.28, 0.26, 0.09, 0.08, 0.04, mat(0x2ecc71));
  box(head, 0, 0.06, 0.31, 0.14, 0.24, 0.16, mat(0xb57d56));
  // Cozy winter hat on seller
  box(head, 0, 0.64, 0, 0.56, 0.12, 0.56, mat(0xffffff));
  box(head, 0, 0.76, 0, 0.44, 0.22, 0.44, mat(robeHex));
  g.add(head);
  g.userData.head = head;
  return g;
}

function buildCandyCane(parent, x, z, h = 2.6, yaw = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  const segs = 7;
  const sh = h / segs;
  for (let i = 0; i < segs; i++) {
    box(g, 0, i * sh, 0, 0.34, sh + 0.01, 0.34, mat(i % 2 ? 0xe63946 : 0xffffff));
  }
  // Curved top hook
  box(g, 0.24, h, 0, 0.48, 0.32, 0.34, mat(0xe63946));
  box(g, 0.54, h - 0.14, 0, 0.32, 0.44, 0.34, mat(0xffffff));
  box(g, 0.54, h - 0.46, 0, 0.32, 0.28, 0.34, mat(0xe63946));
  parent.add(g);
  return g;
}

function buildPathSnowman(parent, x, z, yaw = 0, scale = 0.85) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  g.scale.setScalar(scale);
  const snowM = mat(0xf6fbff);
  box(g, 0, 0, 0, 1.05, 0.9, 1.05, snowM);
  box(g, 0, 0.9, 0, 0.82, 0.72, 0.82, snowM);
  box(g, 0, 1.62, 0, 0.62, 0.6, 0.62, snowM);
  // Scarf
  box(g, 0, 1.54, 0, 0.68, 0.12, 0.68, mat(0xd7263d));
  // Eyes & carrot nose
  box(g, -0.13, 1.92, 0.32, 0.08, 0.08, 0.05, mat(0x111111));
  box(g,  0.13, 1.92, 0.32, 0.08, 0.08, 0.05, mat(0x111111));
  box(g, 0, 1.80, 0.42, 0.1, 0.1, 0.28, mat(0xff7b00));
  // Top hat
  box(g, 0, 2.22, 0, 0.72, 0.08, 0.72, mat(0x1c1e24));
  box(g, 0, 2.30, 0, 0.48, 0.34, 0.48, mat(0x1c1e24));
  // Stick arms
  box(g, -0.62, 1.25, 0, 0.52, 0.08, 0.08, mat(0x5c3a1d));
  box(g,  0.62, 1.25, 0, 0.52, 0.08, 0.08, mat(0x5c3a1d));
  parent.add(g);
  return g;
}

export function buildFigurineMesh(figId) {
  const f = FIG_MAP.get(figId) || FIG_MAP.get('wither');
  const g = new THREE.Group();
  // Golden display stand
  box(g, 0, 0, 0, 0.32, 0.05, 0.32, mat(0xffd23a));
  if (f.id === 'slime') {
    box(g, 0, 0.05, 0, 0.26, 0.24, 0.26, mat(f.body));
    box(g, -0.06, 0.16, 0.14, 0.05, 0.05, 0.02, mat(f.eye));
    box(g,  0.06, 0.16, 0.14, 0.05, 0.05, 0.02, mat(f.eye));
    return g;
  }
  if (f.id === 'ghast') {
    box(g, 0, 0.14, 0, 0.28, 0.26, 0.28, mat(f.body));
    for (const tx of [-0.08, 0, 0.08]) box(g, tx, 0.05, 0, 0.04, 0.1, 0.04, mat(0xdce6f2));
    box(g, -0.07, 0.27, 0.15, 0.06, 0.03, 0.02, mat(f.eye));
    box(g,  0.07, 0.27, 0.15, 0.06, 0.03, 0.02, mat(f.eye));
    return g;
  }
  // Classic blocky MS student mini figure
  const tall = f.id === 'enderman' || f.id === 'wither';
  const lh = tall ? 0.18 : 0.13;
  box(g, -0.05, 0.05, 0, 0.07, lh, 0.07, mat(f.body));
  box(g,  0.05, 0.05, 0, 0.07, lh, 0.07, mat(f.body));
  box(g, 0, 0.05 + lh, 0, 0.18, 0.16, 0.1, mat(f.body));
  box(g, -0.12, 0.07 + lh, 0, 0.06, 0.14, 0.06, mat(f.body));
  box(g,  0.12, 0.07 + lh, 0, 0.06, 0.14, 0.06, mat(f.body));
  const hy = 0.05 + lh + 0.16;
  box(g, 0, hy, 0, 0.18, 0.18, 0.18, mat(f.head));
  const eyeM = (f.id === 'herobrine' || f.id === 'enderman' || f.id === 'wither') ? basic(f.eye) : mat(f.eye);
  box(g, -0.05, hy + 0.08, 0.095, 0.04, 0.03, 0.02, eyeM);
  box(g,  0.05, hy + 0.08, 0.095, 0.04, 0.03, 0.02, eyeM);
  return g;
}

function buildHandItemMesh(item) {
  const g = new THREE.Group();
  const col = item.col || 0xe68a5c;
  const acc = item.acc || 0xffffff;
  if (item.drink) {
    // Cup / milkshake with whipped cream + straw
    box(g, 0, 0, 0, 0.22, 0.30, 0.22, mat(col));
    box(g, 0, 0.10, 0, 0.24, 0.08, 0.24, mat(acc)); // sleeve/stripe
    box(g, 0, 0.30, 0, 0.20, 0.08, 0.20, mat(0xfff9f0)); // cream
    box(g, 0.04, 0.34, 0.02, 0.04, 0.18, 0.04, mat(0xe63946)); // straw
  } else if (item.id === 'candycane') {
    for (let i = 0; i < 4; i++) box(g, 0, i * 0.09, 0, 0.07, 0.09, 0.07, mat(i % 2 ? 0xe63946 : 0xffffff));
    box(g, 0.05, 0.36, 0, 0.12, 0.07, 0.07, mat(0xe63946));
  } else if (item.id === 'snow_globe') {
    box(g, 0, 0, 0, 0.22, 0.08, 0.22, mat(0x6b4226));
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), mat(0xcff4ff, { transparent: true, opacity: 0.72 }));
    dome.position.y = 0.20; g.add(dome);
    box(g, 0, 0.09, 0, 0.07, 0.12, 0.07, mat(0x1f7a3a));
  } else if (item.kind === 'souvenir') {
    box(g, 0, 0, 0, 0.22, 0.22, 0.14, mat(col));
    box(g, 0, 0.08, 0.08, 0.12, 0.08, 0.03, basic(acc));
  } else {
    // Food (cookies, gingerbread, cake, pizza, etc.)
    box(g, 0, 0, 0, 0.28, 0.06, 0.28, mat(0xf4f6f8)); // small plate/napkin
    box(g, 0, 0.06, 0, 0.20, 0.12, 0.20, mat(col));
    box(g, 0, 0.18, 0, 0.12, 0.04, 0.12, mat(acc));
  }
  return g;
}

// ---------------- WEARABLE CLOTHES ATTACHMENT ----------------
function applyClothesToMesh(pm, equippedIds) {
  if (!pm) return;
  if (pm.userData.winterClothGroup && pm.userData.winterClothGroup.parent) {
    pm.userData.winterClothGroup.parent.remove(pm.userData.winterClothGroup);
  }
  if (pm.userData.winterMittens) {
    pm.userData.winterMittens.forEach(m => { if (m.parent) m.parent.remove(m); });
  }
  pm.userData.winterClothGroup = null;
  pm.userData.winterMittens = [];
  if (!equippedIds || !equippedIds.length) return;

  const set = new Set(equippedIds);
  const M = window.__msp;
  const hi = (M && M.headInfo) ? M.headInfo(pm) : { x: 0, top: 1.95, s: 0.55 };
  const hs = Math.max(0.45, hi.s || 0.55);
  const grp = new THREE.Group();
  grp.userData.noSkin = true;

  if (set.has('scarf')) {
    const ny = hi.top - hs - 0.04;
    box(grp, hi.x, ny, 0, hs * 1.15, 0.15, hs * 1.12, mat(0xd7263d));
    box(grp, hi.x, ny + 0.02, hs * 0.52, hs * 0.35, 0.13, 0.10, mat(0xffffff));
    box(grp, hi.x + hs * 0.25, ny - 0.32, hs * 0.52, 0.16, 0.36, 0.08, mat(0xd7263d));
    box(grp, hi.x + hs * 0.25, ny - 0.36, hs * 0.52, 0.16, 0.08, 0.08, mat(0xffffff));
  }
  if (set.has('hat')) {
    box(grp, hi.x, hi.top - 0.02, 0, hs * 1.14, hs * 0.22, hs * 1.14, mat(0xffffff));
    box(grp, hi.x, hi.top + hs * 0.18, 0, hs * 0.96, hs * 0.48, hs * 0.96, mat(0x2a6fdb));
    box(grp, hi.x, hi.top + hs * 0.66, 0, hs * 0.28, hs * 0.28, hs * 0.28, mat(0xffffff));
  }
  if (set.has('earmuffs')) {
    const ey = hi.top - hs * 0.52;
    box(grp, hi.x - hs * 0.58, ey, 0, 0.16, 0.24, 0.24, mat(0x72efdd));
    box(grp, hi.x + hs * 0.58, ey, 0, 0.16, 0.24, 0.24, mat(0x72efdd));
    box(grp, hi.x, hi.top + 0.02, 0, hs * 1.18, 0.08, 0.10, mat(0x2b2d42));
  }
  pm.add(grp);
  pm.userData.winterClothGroup = grp;

  if (set.has('mittens')) {
    const arms = pm.userData && pm.userData.parts && pm.userData.parts.arms;
    if (arms && arms.length) {
      arms.forEach(arm => {
        const mt = new THREE.Group();
        mt.userData.noSkin = true;
        box(mt, 0, -0.58, 0, 0.28, 0.22, 0.28, mat(0xd7263d));
        box(mt, 0, -0.38, 0, 0.30, 0.08, 0.30, mat(0xffffff));
        arm.add(mt);
        pm.userData.winterMittens.push(mt);
      });
    }
  }
}

// ---------------- SCHOOL WINTER OVERLAY ----------------
export function applySchoolWinter(g) {
  if (!isWinter() || !g) return;
  const wg = new THREE.Group();
  wg.name = 'schoolWinterDecor';
  const snowM = mat(0xf4f9ff);
  const iceM = mat(0xb8ecff, { transparent: true, opacity: 0.85 });

  // Snow blanket on main school roof & upper wing
  box(wg, 0, 7.42, -11, 32.0, 0.32, 20.2, snowM);
  box(wg, -7.8, 12.1, -11, 15.8, 0.28, 14.5, snowM);

  // Icicles along front eaves
  for (let x = -14.5; x <= 14.5; x += 2.2) {
    box(wg, x, 6.85, -1.0, 0.14, 0.55 + ((Math.abs(x) * 3) % 0.4), 0.14, iceM);
  }

  // Colorful garlands across the front of the school
  const cols = [0xff3b3b, 0x3bff6a, 0x3b8bff, 0xffe03b, 0xff6ad5];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    const x = -14.5 + t * 29;
    const sag = Math.sin(t * Math.PI) * 0.65;
    box(wg, x, 6.7 - sag, -0.95, 0.24, 0.24, 0.24, basic(cols[i % cols.length]));
  }
  // Indoor hallway garland
  for (let i = 0; i <= 10; i++) {
    const x = -6 + i * 1.2;
    box(wg, x, 5.2 - Math.sin((i / 10) * Math.PI) * 0.4, -4.5, 0.2, 0.2, 0.2, basic(cols[(i + 2) % cols.length]));
  }

  // Christmas tree INSIDE the school hallway (right by the entrance!)
  const tree = new THREE.Group();
  tree.position.set(-4.2, 1.25, -4.8);
  box(tree, 0, 0, 0, 0.55, 0.9, 0.55, mat(0x6b4226));
  for (let i = 0; i < 4; i++) {
    const r = 1.65 - i * 0.34;
    const c = new THREE.Mesh(new THREE.ConeGeometry(r, 1.15, 8), mat(0x1f7a3a));
    c.position.y = 1.3 + i * 0.78;
    tree.add(c);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.5, 0.35, 8), snowM);
    cap.position.y = 1.72 + i * 0.78;
    tree.add(cap);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + i;
      box(tree, Math.cos(a) * r * 0.78, 1.0 + i * 0.78, Math.sin(a) * r * 0.78, 0.16, 0.16, 0.16, basic(cols[(k + i) % cols.length]));
    }
  }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.32), basic(0xffe066));
  star.position.y = 4.65;
  tree.add(star);
  wg.add(tree);

  // Snowy pines in the courtyard
  for (const [px, pz] of [[-14, 7], [14, 7], [-19, -3], [19, -3]]) {
    const p = new THREE.Group(); p.position.set(px, 0, pz);
    box(p, 0, 0, 0, 0.55, 1.2, 0.55, mat(0x5c3a1d));
    for (let i = 0; i < 3; i++) {
      const r = 1.8 - i * 0.4;
      const c = new THREE.Mesh(new THREE.ConeGeometry(r, 1.6, 8), mat(0x1b6633));
      c.position.y = 1.7 + i * 1.1; p.add(c);
      const sc = new THREE.Mesh(new THREE.ConeGeometry(r * 0.6, 0.55, 8), snowM);
      sc.position.y = 2.25 + i * 1.1; p.add(sc);
    }
    wg.add(p);
  }
  // Cute snowmen greeting at the front steps
  buildPathSnowman(wg, -5.2, 3.2, 0.35, 0.85);
  buildPathSnowman(wg,  5.2, 3.2, -0.35, 0.85);

  g.add(wg);
}

// ---------------- MAIN WINTER SYSTEM ----------------
let singleton = null;

export function initWinterMode(M, Coop, ctx, hooks = {}) {
  if (singleton) return singleton;

  const { scene, G, W } = M;
  const toast = (msg) => { if (M.toast) M.toast(msg); };
  const sfx = (n) => { try { M.AudioSys && M.AudioSys.sfx(n); } catch (e) {} };
  const burst = (x, y, z, col, n = 16) => { if (M.spawnBurst) M.spawnBurst(x, y, z, col, n, 4.5); };
  const myChar = () => { const p = M.playerMesh && M.playerMesh(); return (p && p.userData && p.userData.name) || 'Wither Skeleton'; };
  const newEid = () => (Coop && Coop.id ? Coop.id : 'loc') + '-w-' + Math.random().toString(36).slice(2, 8);

  // Persistent collections
  const clothesState = loadJSON(LS_CLOTHES, { owned: [], equipped: [] });
  if (!Array.isArray(clothesState.owned)) clothesState.owned = [];
  if (!Array.isArray(clothesState.equipped)) clothesState.equipped = [];

  const figState = loadJSON(LS_FIGS, { owned: [], placed: {} });
  if (!Array.isArray(figState.owned)) figState.owned = [];
  if (!figState.placed || typeof figState.placed !== 'object') figState.placed = {};

  const remoteClothes = new Map(); // peerId -> string[]
  let lastLocalChar = '';

  function getCoins() { return Math.max(0, Number(G.totalCoins) || 0); }
  function spendCoins(price) {
    if (getCoins() < price) return false;
    G.totalCoins = getCoins() - price;
    G.coins = Math.max(0, (G.coins || 0) - price);
    try { localStorage.setItem('msp_totalCoins', JSON.stringify(G.totalCoins)); } catch (e) {}
    if (M.updateHud) M.updateHud();
    return true;
  }

  // ---------------- INJECT CSS ----------------
  const css = document.createElement('style');
  css.textContent = `
    .wmode-btn{background:linear-gradient(135deg,#2a6fdb,#4cc9f0);color:#fff;border:2px solid rgba(255,255,255,.35);font-weight:900;}
    .wmode-btn.normal{background:linear-gradient(135deg,#e09f3e,#f4a261);color:#1a1208;}
    #wShopOverlay{position:fixed;inset:0;z-index:72;background:rgba(6,12,26,.76);display:flex;align-items:center;justify-content:center;padding:10px;}
    #wShopOverlay.hidden{display:none;}
    .w-shop{width:min(540px,96vw);max-height:88vh;display:flex;flex-direction:column;background:#101b30;border:2px solid #7dd3fc;border-radius:16px;color:#fff;font-family:system-ui,sans-serif;overflow:hidden;box-shadow:0 12px 36px rgba(0,0,0,.6);}
    .w-shop-head{display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:rgba(255,255,255,.07);border-bottom:1px solid rgba(255,255,255,.14);gap:8px;}
    .w-shop-head h3{margin:0;font-size:16px;}
    .w-shop-coins{background:rgba(255,212,59,.2);border:1px solid #ffd43b;color:#ffe066;padding:3px 9px;border-radius:999px;font-weight:900;font-size:13px;}
    .w-shop-close{border:none;border-radius:10px;padding:5px 11px;background:#e03131;color:#fff;font-weight:900;cursor:pointer;}
    .w-shop-grid{padding:10px;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(138px,1fr));gap:8px;}
    .w-card{background:rgba(255,255,255,.06);border:2px solid rgba(255,255,255,.14);border-radius:12px;padding:8px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;}
    .w-card.owned{border-color:#5eff7a;background:rgba(94,255,122,.1);}
    .w-card .ico{font-size:26px;line-height:1.1;}
    .w-card .nm{font-size:12px;font-weight:800;}
    .w-card button{width:100%;border:none;border-radius:8px;padding:6px 8px;font-weight:900;font-size:12px;cursor:pointer;background:#ffd43b;color:#1a1208;}
    .w-card button.eq{background:#38d9a9;color:#082018;}
    .w-card button.uneq{background:#495057;color:#fff;}
    #wBuildBtn{position:fixed;left:104px;top:154px;z-index:44;border:2px solid #7dd3fc;border-radius:14px;padding:9px 14px;background:linear-gradient(135deg,#0f3d5e,#1d70a2);color:#fff;font:900 13px system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.45);}
    #wBuildBtn.hidden{display:none;}
    #wBuildMenu{position:fixed;left:104px;top:198px;z-index:55;width:236px;background:rgba(12,24,44,.95);border:2px solid #7dd3fc;border-radius:14px;padding:8px;color:#fff;font-family:system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.55);}
    #wBuildMenu.hidden{display:none;}
    #wBuildMenu .wb-head{display:flex;justify-content:space-between;align-items:center;font-weight:900;font-size:13px;margin-bottom:6px;}
    #wBuildMenu .wb-close{border:none;background:#e03131;color:#fff;border-radius:8px;padding:2px 8px;font-weight:900;cursor:pointer;}
    #wBuildMenu .wb-grid{display:grid;grid-template-columns:1fr;gap:5px;}
    #wBuildMenu .wb-item{border:1px solid rgba(125,211,252,.4);background:rgba(255,255,255,.08);color:#fff;border-radius:9px;padding:7px 9px;font:800 12px system-ui,sans-serif;text-align:left;cursor:pointer;}
    #wBuildMenu .wb-item:hover{background:rgba(125,211,252,.22);}
    #wGolemHud{position:fixed;top:62px;left:50%;transform:translateX(-50%);z-index:46;background:rgba(10,24,44,.9);border:2px solid #7ce6ff;border-radius:12px;padding:6px 14px;color:#fff;font:800 12px system-ui,sans-serif;min-width:220px;text-align:center;}
    #wGolemHud.hidden{display:none;}
    #wGolemHud .bar{height:9px;border-radius:999px;background:rgba(255,255,255,.15);margin-top:4px;overflow:hidden;}
    #wGolemHud .fill{height:100%;background:linear-gradient(90deg,#38bdf8,#a5f3fc);transition:width .15s;}
    @media (max-height:460px){
      #wBuildBtn{left:98px;top:148px;padding:6px 11px;font-size:12px;}
      #wBuildMenu{left:98px;top:186px;}
    }
  `;
  document.head.appendChild(css);

  // ---------------- MODE TOGGLE UI (Pause + Main Menu) ----------------
  const shopOverlay = document.createElement('div');
  shopOverlay.id = 'wShopOverlay';
  shopOverlay.className = 'hidden';
  document.body.appendChild(shopOverlay);

  const wBuildBtn = document.createElement('button');
  wBuildBtn.id = 'wBuildBtn';
  wBuildBtn.className = 'hidden';
  wBuildBtn.innerHTML = '🔨 BUILD';
  document.body.appendChild(wBuildBtn);

  const wBuildMenu = document.createElement('div');
  wBuildMenu.id = 'wBuildMenu';
  wBuildMenu.className = 'hidden';
  document.body.appendChild(wBuildMenu);

  const wGolemHud = document.createElement('div');
  wGolemHud.id = 'wGolemHud';
  wGolemHud.className = 'hidden';
  document.body.appendChild(wGolemHud);

  const modeBtns = [];
  function updateModeButtons() {
    const label = winterOn ? '❄️ Mode: WINTER' : '🌞 Mode: NORMAL';
    const locked = !!(Coop && Coop.active && !Coop.isHost);
    for (const b of modeBtns) {
      b.textContent = locked ? (label + ' (Host)') : label;
      b.classList.toggle('normal', !winterOn);
      b.style.opacity = locked ? '0.7' : '1';
    }
  }
  function onModeButtonClick() {
    if (Coop && Coop.active && !Coop.isHost) {
      toast('👑 Only the room host can switch Normal / Winter mode!');
      return;
    }
    setWinterMode(!winterOn, { fromNet: false, rebuild: true });
  }
  function injectModeButtons() {
    const pausePanel = document.querySelector('#pause .panel');
    if (pausePanel && !document.getElementById('btnPauseWinterMode')) {
      const b = document.createElement('button');
      b.id = 'btnPauseWinterMode';
      b.className = 'btn wmode-btn';
      b.onclick = onModeButtonClick;
      const resume = document.getElementById('btnResume');
      if (resume && resume.nextSibling) pausePanel.insertBefore(b, resume.nextSibling);
      else pausePanel.appendChild(b);
      modeBtns.push(b);
    }
    const menuBtns = document.querySelector('#menu .menu-buttons');
    if (menuBtns && !document.getElementById('btnMenuWinterMode')) {
      const b = document.createElement('button');
      b.id = 'btnMenuWinterMode';
      b.className = 'btn wmode-btn';
      b.onclick = onModeButtonClick;
      const play = document.getElementById('btnPlay');
      if (play && play.nextSibling) menuBtns.insertBefore(b, play.nextSibling);
      else menuBtns.appendChild(b);
      modeBtns.push(b);
    }
    updateModeButtons();
  }
  injectModeButtons();

  // ---------------- FALLING SNOW PARTICLES (THREE.Points) ----------------
  let snowPts = null;
  let snowPos = null;
  const SNOW_COUNT = 420;
  function ensureSnowParticles() {
    if (snowPts) return snowPts;
    const geo = new THREE.BufferGeometry();
    snowPos = new Float32Array(SNOW_COUNT * 3);
    for (let i = 0; i < SNOW_COUNT; i++) {
      snowPos[i * 3]     = (Math.random() - 0.5) * 68;
      snowPos[i * 3 + 1] = Math.random() * 26;
      snowPos[i * 3 + 2] = (Math.random() - 0.5) * 68;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    const m = new THREE.PointsMaterial({ color: 0xffffff, size: 0.24, transparent: true, opacity: 0.88, depthWrite: false });
    snowPts = new THREE.Points(geo, m);
    snowPts.frustumCulled = false;
    snowPts.visible = false;
    scene.add(snowPts);
    return snowPts;
  }

  function updateFallingSnow(dt) {
    const show = winterOn && (ctx.current === 'parkour' || ctx.current === 'school');
    if (!show) {
      if (snowPts) snowPts.visible = false;
      return;
    }
    const pts = ensureSnowParticles();
    pts.visible = true;
    const cx = G.x || 0, cy = G.y || 0, cz = G.z || 0;
    const t = performance.now() / 1000;
    for (let i = 0; i < SNOW_COUNT; i++) {
      let x = snowPos[i * 3];
      let y = snowPos[i * 3 + 1] - (2.4 + (i % 4) * 0.45) * dt;
      let z = snowPos[i * 3 + 2] + Math.sin(t + i) * 0.6 * dt;
      if (y < cy - 4) y = cy + 20 + Math.random() * 6;
      if (x < cx - 34) x += 68; else if (x > cx + 34) x -= 68;
      if (z < cz - 34) z += 68; else if (z > cz + 34) z -= 68;
      snowPos[i * 3] = x; snowPos[i * 3 + 1] = y; snowPos[i * 3 + 2] = z;
    }
    pts.geometry.attributes.position.needsUpdate = true;
  }

  // ---------------- PARKOUR SNOWY / ICY TOPS ----------------
  const snowCapMat = mat(0xf4f9ff);
  const iceCapMat = mat(0xb8ecff, { transparent: true, opacity: 0.88 });
  function syncParkourFrost() {
    if (!W || !W.stages) return;
    const want = winterOn && ctx.current === 'parkour';
    if (want) {
      if (!scene.background || scene.background.getHex() !== 0x9ad4f5) {
        scene.background = new THREE.Color(0x9ad4f5);
        if (scene.fog) scene.fog.color.setHex(0xb8ddf0);
      }
    }
    for (const st of W.stages) {
      if (!st || !st.group) continue;
      let caps = st.group.getObjectByName('winterParkourCaps');
      if (!want) {
        if (caps) st.group.remove(caps);
        continue;
      }
      if (caps) continue;
      caps = new THREE.Group();
      caps.name = 'winterParkourCaps';
      const meshes = [];
      st.group.traverse(o => {
        if (o.isMesh && o.geometry && o.scale && o.scale.x >= 1.2 && o.scale.z >= 1.2 && o.scale.y <= 3.5 && o.position.y > -20) {
          meshes.push(o);
        }
      });
      let idx = 0;
      for (const o of meshes) {
        if (idx > 65) break;
        const m = (idx % 3 === 0) ? iceCapMat : snowCapMat;
        const cap = new THREE.Mesh(BOX, m);
        cap.scale.set(o.scale.x * 1.01, 0.10, o.scale.z * 1.01);
        cap.position.set(o.position.x, o.position.y + o.scale.y * 0.5 + 0.05, o.position.z);
        caps.add(cap);
        idx++;
      }
      st.group.add(caps);
    }
  }

  // ---------------- HELD ITEM (FOOD / DRINK / SOUVENIR) ----------------
  const hand = { item: null, mesh: null, anim: 0 };
  function clearHandItem() {
    if (hand.mesh && hand.mesh.parent) hand.mesh.parent.remove(hand.mesh);
    hand.item = null; hand.mesh = null; hand.anim = 0;
  }
  function giveHandItem(item) {
    clearHandItem();
    if (!item) return;
    const pm = M.playerMesh && M.playerMesh();
    const arm = pm && pm.userData && pm.userData.parts && pm.userData.parts.arms && pm.userData.parts.arms[1];
    const mesh = buildHandItemMesh(item);
    if (arm) {
      mesh.position.set(0, -0.52, 0.22);
      arm.add(mesh);
    }
    hand.item = item;
    hand.mesh = mesh;
    hand.anim = 0;
    toast((item.ico || '🎁') + ' Holding ' + item.name + (item.kind === 'food' ? (item.drink ? '! Press 🥤 DRINK' : '! Press 🍽️ EAT') : '!'));
  }
  function consumeHandItem() {
    if (!hand.item) return;
    const it = hand.item;
    if (it.kind !== 'food') { clearHandItem(); toast('⬇️ Put away ' + it.name); return; }
    hand.anim = 0.9;
    sfx('coin');
    burst(G.x, G.y + 1.5, G.z, it.col || 0xffe066, 14);
    toast((it.drink ? '🥤 Drank ' : '😋 Ate ') + (it.ico || '') + ' ' + it.name + '! Yum!');
    setTimeout(() => { if (hand.item === it) clearHandItem(); }, 850);
  }
  function updateHandAnim(dt) {
    if (hand.anim > 0) {
      hand.anim = Math.max(0, hand.anim - dt);
      const pm = M.playerMesh && M.playerMesh();
      const arm = pm && pm.userData && pm.userData.parts && pm.userData.parts.arms && pm.userData.parts.arms[1];
      if (arm) arm.rotation.x = -1.6 + Math.sin(hand.anim * 18) * 0.35;
    }
  }

  // ---------------- TOWN SQUARE EXTRAS (PATH, STALLS, SCULPTURES, BENCHES, ICE GOLEM, WITHER BUILD) ----------------
  const tsq = {
    V: null,
    root: null,
    sellers: [],
    stalls: [],
    figMeshes: new Map(), // spotKey -> mesh
    nearStall: null,
    nearFigSpot: null,
    builds: [],
    buildMenuOpen: false,
    golem: null
  };

  function l2w(lx, lz) {
    return tsq.V ? tsq.V.localToWorld(lx, lz) : { x: lx, z: lz };
  }
  function w2l(wx, wz) {
    return tsq.V ? tsq.V.worldToLocal(wx, wz) : { x: wx, z: wz };
  }

  // ---- ICE GOLEM BOSS IN TOWN SQUARE ----
  const GOLEM_POS = { x: 140, z: 18 };
  const gBoss = {
    active: false, phase: 'idle', hp: 260, maxHp: 260,
    x: GOLEM_POS.x, z: GOLEM_POS.z, vx: 0, vz: 0, atkT: 2.0, meltT: 0,
    mesh: null, puddle: null, lArm: null, rArm: null, balls: [], hitCd: 0
  };

  function buildTownSquareIceGolem(d) {
    const root = new THREE.Group();
    root.position.set(GOLEM_POS.x, 0, GOLEM_POS.z);
    root.rotation.y = -Math.PI * 0.75;
    const stone = mat(0xa8b4c4), stoneBlue = mat(0x7c92b0), stoneDark = mat(0x63758f);
    box(root, -1.0, 0, 0, 1.4, 1.6, 1.3, stone);
    box(root,  1.0, 0, 0, 1.4, 1.6, 1.3, stone);
    box(root, 0, 1.6, 0, 2.0, 1.4, 1.3, stoneBlue);
    box(root, 0, 3.0, 0, 2.5, 1.3, 1.5, stone);
    box(root, 0, 4.3, 0.05, 3.0, 1.6, 1.8, stone);
    for (const ex of [-0.65, 0.65]) {
      box(root, ex, 5.0, 0.96, 0.65, 0.34, 0.1, basic(0x7ce6ff));
    }
    const lArm = new THREE.Group(); lArm.position.set(-2.0, 4.0, 0);
    box(lArm, 0, -2.1, 0, 0.9, 2.4, 0.9, stoneDark); root.add(lArm);
    const rArm = new THREE.Group(); rArm.position.set( 2.0, 4.0, 0);
    box(rArm, 0, -2.1, 0, 0.9, 2.4, 0.9, stoneDark); root.add(rArm);
    d.add(root);

    // Arena ring & sign
    const ring = new THREE.Mesh(new THREE.RingGeometry(8.5, 9.2, 28), basic(0x7ce6ff, { side: THREE.DoubleSide, transparent: true, opacity: 0.5 }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(GOLEM_POS.x, 0.08, GOLEM_POS.z); d.add(ring);
    const sign = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ map: makeSignTex(['🧊 ICE GOLEM BOSS', '260 HP · Fire 2x!'], '#0f2a4a', '#ffffff', '#7ce6ff') }));
    sign.scale.set(4.2, 1.1, 0.14); sign.position.set(GOLEM_POS.x - 9.5, 2.2, GOLEM_POS.z - 6.5); sign.rotation.y = Math.PI / 4; d.add(sign);
    box(d, GOLEM_POS.x - 9.5, 0, GOLEM_POS.z - 6.5, 0.2, 1.8, 0.2, mat(0x5c3a1d));

    // Melt puddle
    const puddle = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.9, 0.08, 20), mat(0x3bc8ff, { transparent: true, opacity: 0.78 }));
    disc.position.y = 0.04; puddle.add(disc);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      box(puddle, Math.cos(a) * 1.6, 0.08, Math.sin(a) * 1.6, 0.5, 0.28, 0.5, mat(0xd8f6ff));
    }
    puddle.position.set(GOLEM_POS.x, 0.02, GOLEM_POS.z);
    puddle.visible = false;
    d.add(puddle);

    gBoss.mesh = root; gBoss.puddle = puddle; gBoss.lArm = lArm; gBoss.rArm = rArm;
    gBoss.phase = 'idle'; gBoss.hp = gBoss.maxHp; gBoss.x = GOLEM_POS.x; gBoss.z = GOLEM_POS.z;
    gBoss.balls = [];
    tsq.golem = gBoss;
  }

  function startIceGolemFight(fromNet = false) {
    if (!gBoss.mesh || gBoss.phase === 'fighting') return;
    gBoss.phase = 'fighting'; gBoss.hp = gBoss.maxHp; gBoss.meltT = 0;
    gBoss.x = GOLEM_POS.x; gBoss.z = GOLEM_POS.z;
    gBoss.mesh.visible = true; gBoss.mesh.scale.set(1, 1, 1); gBoss.mesh.position.set(gBoss.x, 0, gBoss.z);
    if (gBoss.puddle) gBoss.puddle.visible = false;
    toast('🧊 ICE GOLEM AWAKENED! Use ⚔️ HIT or 🔥 FIRE (2x)!');
    sfx('checkpoint');
    if (!fromNet && Coop && Coop.active && Coop.send) Coop.send({ t: 'wgboss', a: 'start', id: Coop.id, eid: newEid() });
  }

  function hitIceGolem(dmg, isFire = false, fromNet = false) {
    if (!gBoss.mesh || gBoss.phase !== 'fighting') return;
    const total = isFire ? dmg * 2 : dmg;
    gBoss.hp = Math.max(0, gBoss.hp - total);
    const w = l2w(gBoss.x, gBoss.z);
    burst(w.x, 3.2, w.z, isFire ? 0xff7b00 : 0x7ce6ff, 14);
    sfx('bounce');
    if (!fromNet && Coop && Coop.active && Coop.send) Coop.send({ t: 'wgboss', a: 'hit', dmg: total, fire: isFire ? 1 : 0, id: Coop.id, eid: newEid() });
    if (gBoss.hp <= 0) {
      gBoss.phase = 'melting'; gBoss.meltT = 0;
      if (gBoss.puddle) { gBoss.puddle.position.set(gBoss.x, 0.02, gBoss.z); gBoss.puddle.visible = true; gBoss.puddle.scale.set(0.2, 1, 0.2); }
      if (M.addLocalCoins) M.addLocalCoins(50);
      toast('💧 ICE GOLEM MELTED! +50 🪙!');
      sfx('checkpoint');
    }
  }

  function updateIceGolem(dt) {
    if (!gBoss.mesh || !winterOn || ctx.current !== 'school') { wGolemHud.classList.add('hidden'); return; }
    if (gBoss.hitCd > 0) gBoss.hitCd -= dt;
    const lp = w2l(G.x, G.z);
    const dist = Math.hypot(lp.x - gBoss.x, lp.z - gBoss.z);
    if (gBoss.phase === 'fighting') {
      wGolemHud.classList.remove('hidden');
      const pct = Math.max(0, Math.round((gBoss.hp / gBoss.maxHp) * 100));
      wGolemHud.innerHTML = `🧊 ICE GOLEM BOSS — ${gBoss.hp} / ${gBoss.maxHp} HP<div class="bar"><div class="fill" style="width:${pct}%"></div></div>`;
      // Chase slowly within arena
      const ang = Math.atan2(lp.x - gBoss.x, lp.z - gBoss.z);
      gBoss.mesh.rotation.y = ang;
      if (dist > 3.2 && dist < 24) {
        gBoss.x += Math.sin(ang) * 3.1 * dt;
        gBoss.z += Math.cos(ang) * 3.1 * dt;
      }
      // Keep inside arena radius 12
      const hd = Math.hypot(gBoss.x - GOLEM_POS.x, gBoss.z - GOLEM_POS.z);
      if (hd > 12) { gBoss.x = GOLEM_POS.x + ((gBoss.x - GOLEM_POS.x) / hd) * 12; gBoss.z = GOLEM_POS.z + ((gBoss.z - GOLEM_POS.z) / hd) * 12; }
      gBoss.mesh.position.set(gBoss.x, 0, gBoss.z);
      const t = performance.now() / 1000;
      if (gBoss.lArm) gBoss.lArm.rotation.x = Math.sin(t * 5) * 0.45;
      if (gBoss.rArm) gBoss.rArm.rotation.x = -Math.sin(t * 5) * 0.45;
      // Periodic stomp knockback if too close
      gBoss.atkT -= dt;
      if (gBoss.atkT <= 0 && dist < 4.5) {
        gBoss.atkT = 2.6;
        G.vy = 6.5;
        toast('💥 Ice Golem stomp! Dodge!');
        sfx('bounce');
      }
    } else if (gBoss.phase === 'melting') {
      wGolemHud.classList.add('hidden');
      gBoss.meltT += dt;
      const k = Math.min(1, gBoss.meltT / 1.8);
      gBoss.mesh.scale.set(1 + k * 0.25, Math.max(0.04, 1 - k), 1 + k * 0.25);
      if (gBoss.puddle) gBoss.puddle.scale.set(0.2 + k * 0.9, 1, 0.2 + k * 0.9);
      if (k >= 1) { gBoss.mesh.visible = false; gBoss.phase = 'defeated'; }
    } else {
      wGolemHud.classList.add('hidden');
    }
  }

  // ---------------- WITHER SKELETON SNOW BUILD (Reusing createSelfBuildHelper!) ----------------
  const SNOW_BUILD_KINDS = [
    { id: 'snowman', label: '⛄ Snowman' },
    { id: 'castle',  label: '🏰 Snow Castle' },
    { id: 'igloo',   label: '🧊 Igloo' },
    { id: 'fort',    label: '🛡️ Snow Fort' },
    { id: 'bench',   label: '🪑 Snow Bench' }
  ];

  function buildSnowStructureMesh(kind) {
    const g = new THREE.Group();
    const snowM = mat(0xf4f9ff), iceM = mat(0xb8ecff), woodM = mat(0x7c4f28);
    if (kind === 'snowman') {
      buildPathSnowman(g, 0, 0, 0, 1.15);
    } else if (kind === 'castle') {
      box(g, 0, 0, 0, 4.4, 2.2, 4.4, snowM);
      for (const sx of [-2.0, 2.0]) for (const sz of [-2.0, 2.0]) {
        box(g, sx, 0, sz, 1.1, 3.6, 1.1, snowM);
        box(g, sx, 3.6, sz, 1.25, 0.3, 1.25, iceM);
      }
      box(g, 0, 0, 2.22, 1.2, 1.5, 0.14, mat(0x2a4563));
    } else if (kind === 'igloo') {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2), snowM);
      g.add(dome);
      box(g, 0, 0, 2.1, 1.4, 1.3, 1.2, snowM);
      box(g, 0, 0, 2.72, 0.85, 0.95, 0.1, mat(0x1d3557));
    } else if (kind === 'fort') {
      box(g, 0, 0, -1.6, 4.6, 1.5, 0.65, snowM);
      box(g, -2.1, 0, 0, 0.65, 1.5, 3.4, snowM);
      box(g,  2.1, 0, 0, 0.65, 1.5, 3.4, snowM);
      for (let x = -1.8; x <= 1.8; x += 0.9) box(g, x, 1.5, -1.6, 0.45, 0.45, 0.68, iceM);
    } else {
      // bench
      box(g, 0, 0.45, 0, 2.4, 0.16, 0.8, woodM);
      box(g, 0, 0.61, 0, 2.42, 0.08, 0.82, snowM);
      box(g, 0, 0.62, -0.34, 2.4, 0.6, 0.14, woodM);
      box(g, -0.95, 0, 0, 0.22, 0.45, 0.72, mat(0x5c3a1d));
      box(g,  0.95, 0, 0, 0.22, 0.45, 0.72, mat(0x5c3a1d));
    }
    return g;
  }

  function spawnSnowBuild(kind, wx, wz, ry, sendNet = true) {
    if (!ctx.arenaGroup) return;
    if (tsq.builds.length >= 8) {
      const old = tsq.builds.shift();
      if (old && old.mesh && old.mesh.parent) old.mesh.parent.remove(old.mesh);
    }
    const mesh = buildSnowStructureMesh(kind);
    mesh.position.set(wx, 0, wz);
    mesh.rotation.y = ry || 0;
    mesh.scale.set(0.1, 0.1, 0.1);
    ctx.arenaGroup.add(mesh);
    tsq.builds.push({ kind, mesh, t: 0, dur: 0.3 });
    burst(wx, 1.2, wz, 0xe8f7ff, 18);
    sfx('checkpoint');
    toast('🔨 Wither built ' + (SNOW_BUILD_KINDS.find(k => k.id === kind)?.label || kind) + '!');
    if (sendNet && Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'wbuild', id: Coop.id, kind, x: +wx.toFixed(2), z: +wz.toFixed(2), ry: +(ry || 0).toFixed(2), eid: newEid() });
    }
  }

  const witherSnowBuild = createSelfBuildHelper({
    canBuild: () => winterOn && ctx.current === 'school' && G.state === 'playing' && myChar() === 'Wither Skeleton',
    kinds: SNOW_BUILD_KINDS,
    onBuild: (kind, send) => {
      const f = G.facing || 0;
      const dist = (kind === 'castle' || kind === 'igloo') ? 5.2 : 3.4;
      spawnSnowBuild(kind, G.x + Math.sin(f) * dist, G.z + Math.cos(f) * dist, f + Math.PI, send);
    }
  });

  function renderWitherBuildMenu() {
    if (!tsq.buildMenuOpen || !witherSnowBuild.allowed()) {
      wBuildMenu.classList.add('hidden');
      tsq.buildMenuOpen = false;
      return;
    }
    wBuildMenu.classList.remove('hidden');
    wBuildMenu.innerHTML = `<div class="wb-head"><span>🔨 WITHER SNOW BUILD</span><button class="wb-close">✕</button></div>
      <div class="wb-grid">${SNOW_BUILD_KINDS.map(k => `<button class="wb-item" data-kind="${k.id}">${k.label}</button>`).join('')}</div>`;
    wBuildMenu.querySelector('.wb-close').onclick = (e) => { e.stopPropagation(); tsq.buildMenuOpen = false; renderWitherBuildMenu(); };
    wBuildMenu.querySelectorAll('.wb-item').forEach(b => {
      b.onclick = (e) => {
        e.stopPropagation();
        witherSnowBuild.build(b.dataset.kind, true);
        tsq.buildMenuOpen = false;
        renderWitherBuildMenu();
      };
    });
  }
  wBuildBtn.onclick = (e) => { e.stopPropagation(); tsq.buildMenuOpen = !tsq.buildMenuOpen; renderWitherBuildMenu(); };

  // ---------------- BUILD TOWN SQUARE EXTRAS (called by nyvillage.js) ----------------
  function buildTownSquareExtras(d, V) {
    tsq.V = V;
    tsq.root = d;
    tsq.sellers = [];
    tsq.stalls = [];
    tsq.builds = [];
    tsq.figMeshes.clear();

    // 1) PATH from Village (x=26, z=-16) to Town Square Entrance Arch (x=78, z=-16)
    const pathLen = 52;
    const pathCx = 52, pathZ = -16;
    box(d, pathCx, 0.01, pathZ, pathLen, 0.08, 6.4, mat(0x7c8794));
    box(d, pathCx, 0.02, pathZ - 3.45, pathLen, 0.14, 0.55, mat(0xf4f9ff));
    box(d, pathCx, 0.02, pathZ + 3.45, pathLen, 0.14, 0.55, mat(0xf4f9ff));
    // Stepping stones along the path
    for (let x = 28; x <= 76; x += 3.2) {
      box(d, x, 0.09, pathZ + ((x % 2) ? 0.5 : -0.5), 1.5, 0.02, 1.3, mat(0x98a4b3));
    }
    // Signpost at village end of path
    const pSign = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ map: makeSignTex(['🎄 WINTER TOWN SQUARE →', 'Stalls · Rink · Hill · Boss'], '#0f3d2e', '#ffffff', '#ffd23a') }));
    pSign.scale.set(4.0, 1.15, 0.14); pSign.position.set(27.5, 2.3, pathZ - 4.4); pSign.rotation.y = Math.PI / 4; d.add(pSign);
    box(d, 27.5, 0, pathZ - 4.4, 0.22, 1.9, 0.22, mat(0x5c3a1d));

    // Candy canes + snowmen + warm lanterns lining BOTH sides of the path
    for (let i = 0; i < 7; i++) {
      const px = 31 + i * 7.2;
      if (i % 2 === 0) {
        buildCandyCane(d, px, pathZ - 4.3, 2.6, 0.2);
        buildPathSnowman(d, px, pathZ + 4.4, Math.PI, 0.85);
      } else {
        buildPathSnowman(d, px, pathZ - 4.4, 0, 0.85);
        buildCandyCane(d, px, pathZ + 4.3, 2.6, Math.PI - 0.2);
      }
      // Small lantern posts
      if (i % 2 === 0) {
        for (const sz of [pathZ - 3.6, pathZ + 3.6]) {
          box(d, px + 3.4, 0, sz, 0.18, 2.1, 0.18, mat(0x5c3a1d));
          box(d, px + 3.4, 2.1, sz, 0.32, 0.34, 0.32, basic(0xffdf7a));
        }
      }
    }

    // 2) ICE SCULPTURES near the rink (x ~ 156, z ~ -24..-6)
    const iceM = mat(0xb8ecff, { transparent: true, opacity: 0.86 });
    const iceDark = mat(0x7dd3fc, { transparent: true, opacity: 0.9 });
    // Ice Crystal Tree
    const sc1 = new THREE.Group(); sc1.position.set(156.5, 0, -22);
    box(sc1, 0, 0, 0, 2.4, 0.4, 2.4, iceDark);
    box(sc1, 0, 0.4, 0, 0.7, 1.4, 0.7, iceM);
    for (let i = 0; i < 3; i++) box(sc1, 0, 1.5 + i * 1.1, 0, 2.4 - i * 0.65, 1.0, 2.4 - i * 0.65, iceM);
    box(sc1, 0, 4.8, 0, 0.55, 0.55, 0.55, basic(0xe0f7ff));
    d.add(sc1);
    // Ice Snowman Sculpture
    const sc2 = new THREE.Group(); sc2.position.set(156.5, 0, -14);
    box(sc2, 0, 0, 0, 2.2, 0.35, 2.2, iceDark);
    box(sc2, 0, 0.35, 0, 1.4, 1.2, 1.4, iceM);
    box(sc2, 0, 1.55, 0, 1.05, 0.95, 1.05, iceM);
    box(sc2, 0, 2.50, 0, 0.78, 0.75, 0.78, iceM);
    d.add(sc2);
    // Ice Star Pedestal
    const sc3 = new THREE.Group(); sc3.position.set(156.5, 0, -6);
    box(sc3, 0, 0, 0, 2.0, 1.6, 2.0, iceDark);
    const iStar = new THREE.Mesh(new THREE.OctahedronGeometry(1.1), basic(0xcffafe));
    iStar.position.y = 2.9; sc3.add(iStar);
    d.add(sc3);

    // 3) WOODEN BENCHES around the huge tree plaza
    for (const [bx, bz, ry] of [[95, -22, 0.4], [113, -22, -0.4], [95, -10, -0.4], [113, -10, 0.4]]) {
      const bm = buildSnowStructureMesh('bench');
      bm.position.set(bx, 0, bz); bm.rotation.y = ry; d.add(bm);
    }

    // 4) 5 FAIR STALLS with Minecraft-villager NPC sellers
    const postM = mat(0x5c3a1d), snowM = mat(0xf6fbff);
    for (const st of STALLS) {
      const g = new THREE.Group();
      g.position.set(st.x, 0, st.z);
      g.rotation.y = st.rot;
      const w = st.isCafe ? 6.4 : 4.8;
      const dp = st.isCafe ? 3.4 : 2.8;
      // Base counter & wooden cabin back
      box(g, 0, 0, 0, w, 1.25, dp, mat(st.isCafe ? 0x1b4332 : 0x8a5a30));
      box(g, 0, 1.25, dp / 2 - 0.1, w + 0.3, 0.14, 0.9, mat(st.isCafe ? 0xf4f7f5 : 0xc08a50));
      // Back wall
      box(g, 0, 0, -dp / 2, w, 3.2, 0.25, mat(st.isCafe ? 0x2d6a4f : 0x6b4226));
      // 4 corner posts
      for (const sx of [-w / 2 + 0.18, w / 2 - 0.18]) {
        box(g, sx, 0, -dp / 2 + 0.18, 0.22, 3.4, 0.22, postM);
        box(g, sx, 0,  dp / 2 - 0.18, 0.22, 3.2, 0.22, postM);
      }
      // Striped festive roof + snow layer on top
      const stripes = st.isCafe ? 8 : 6;
      const sw = (w + 0.6) / stripes;
      for (let i = 0; i < stripes; i++) {
        box(g, -(w + 0.6) / 2 + (i + 0.5) * sw, 3.2, 0, sw, 0.22, dp + 1.0, mat(i % 2 ? 0xffffff : st.roofCol));
      }
      box(g, 0, 3.42, 0, w + 0.7, 0.18, dp + 1.05, snowM);
      // Signboard
      const signTex = makeSignTex(st.sign, st.isCafe ? '#14532d' : '#1b263b', '#ffffff', st.isCafe ? '#d8f3dc' : '#ffd23a');
      const sign = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ map: signTex }));
      sign.scale.set(w - 0.4, 0.95, 0.12);
      sign.position.set(0, 2.55, dp / 2 + 0.16);
      g.add(sign);
      // Display goods on counter
      for (let i = 0; i < Math.min(4, st.items.length); i++) {
        const it = st.items[i];
        const gx = -w / 2 + 0.9 + i * ((w - 1.8) / 3);
        if (st.id === 'figurines') {
          const fm = buildFigurineMesh(it.id); fm.position.set(gx, 1.39, dp / 2 - 0.1); g.add(fm);
        } else {
          box(g, gx, 1.39, dp / 2 - 0.1, 0.36, 0.32, 0.36, mat(it.col || st.roofCol));
        }
      }
      // Minecraft-villager NPC seller standing behind the counter
      const npc = buildVillagerSeller(st.robeCol);
      npc.position.set(0, 0.35, -0.2);
      g.add(npc);
      tsq.sellers.push({ npc, ph: st.x * 0.17 });

      // Star Bean Cafe: 3 cute outdoor cafe tables + stools in front!
      if (st.isCafe) {
        for (const tx of [-2.4, 0, 2.4]) {
          box(g, tx, 0, 3.6, 0.24, 0.9, 0.24, mat(0x4a3520));
          box(g, tx, 0.9, 3.6, 1.25, 0.12, 1.25, mat(0xf4f7f5));
          box(g, tx, 1.02, 3.6, 0.22, 0.26, 0.22, mat(0x1b6b3a)); // green cup on table
          for (const sz of [-0.95, 0.95]) box(g, tx, 0, 3.6 + sz, 0.55, 0.55, 0.55, mat(0x6b4226));
        }
      }
      d.add(g);
      // Interact point in front of counter
      const fx = st.x + Math.sin(st.rot) * (dp / 2 + 1.6);
      const fz = st.z + Math.cos(st.rot) * (dp / 2 + 1.6);
      tsq.stalls.push({ def: st, ix: fx, iz: fz });
    }

    // 5) Ice Golem Boss in Town Square
    buildTownSquareIceGolem(d);

    // 6) Render any saved placed figurines in village houses!
    rebuildAllPlacedFigurines();
  }

  // ---------------- FAIR STALL SHOP MODAL ----------------
  function openStallModal(stDef) {
    shopOverlay.classList.remove('hidden');
    const render = () => {
      const coins = getCoins();
      const cards = stDef.items.map(it => {
        if (it.kind === 'cloth') {
          const owned = clothesState.owned.includes(it.id);
          const eq = clothesState.equipped.includes(it.id);
          const btn = owned
            ? `<button class="${eq ? 'uneq' : 'eq'}" data-act="toggle" data-id="${it.id}">${eq ? '✓ WEARING (Remove)' : '👕 WEAR'}</button>`
            : `<button data-act="buy" data-id="${it.id}">🪙 ${it.price}</button>`;
          return `<div class="w-card ${owned ? 'owned' : ''}"><div class="ico">${it.ico}</div><div class="nm">${it.name}</div>${btn}</div>`;
        }
        if (it.kind === 'fig') {
          const owned = figState.owned.includes(it.id);
          const btn = owned
            ? `<button class="eq" disabled>✓ OWNED (Place in house!)</button>`
            : `<button data-act="buy" data-id="${it.id}">🪙 ${it.price}</button>`;
          return `<div class="w-card ${owned ? 'owned' : ''}"><div class="ico">${it.ico}</div><div class="nm">${it.name}</div>${btn}</div>`;
        }
        return `<div class="w-card"><div class="ico">${it.ico}</div><div class="nm">${it.name}</div><button data-act="buy" data-id="${it.id}">🪙 ${it.price}</button></div>`;
      }).join('');
      shopOverlay.innerHTML = `<div class="w-shop">
        <div class="w-shop-head">
          <h3>${stDef.ico} ${stDef.name}</h3>
          <span class="w-shop-coins">🪙 ${coins}</span>
          <button class="w-shop-close">✕</button>
        </div>
        <div class="w-shop-grid">${cards}</div>
      </div>`;
      shopOverlay.querySelector('.w-shop-close').onclick = () => shopOverlay.classList.add('hidden');
      shopOverlay.querySelectorAll('button[data-act]').forEach(btn => {
        btn.onclick = () => {
          const id = btn.dataset.id;
          const act = btn.dataset.act;
          const it = stDef.items.find(x => x.id === id);
          if (!it) return;
          if (act === 'buy') {
            if (!spendCoins(it.price)) { toast('🪙 Need ' + it.price + ' coins! (You have ' + getCoins() + ')'); sfx('bounce'); return; }
            sfx('coin');
            if (it.kind === 'cloth') {
              if (!clothesState.owned.includes(it.id)) clothesState.owned.push(it.id);
              if (!clothesState.equipped.includes(it.id)) clothesState.equipped.push(it.id);
              saveJSON(LS_CLOTHES, clothesState);
              syncLocalClothes(true);
              toast('🧣 Bought & put on ' + it.name + '!');
            } else if (it.kind === 'fig') {
              if (!figState.owned.includes(it.id)) figState.owned.push(it.id);
              saveJSON(LS_FIGS, figState);
              toast('🧸 Bought ' + it.name + ' figurine! Place it on a table, shelf, or nightstand in your house!');
            } else {
              giveHandItem(it);
              shopOverlay.classList.add('hidden');
              return;
            }
            render();
          } else if (act === 'toggle') {
            const idx = clothesState.equipped.indexOf(it.id);
            if (idx >= 0) clothesState.equipped.splice(idx, 1);
            else clothesState.equipped.push(it.id);
            saveJSON(LS_CLOTHES, clothesState);
            syncLocalClothes(true);
            render();
          }
        };
      });
    };
    render();
  }

  function syncLocalClothes(broadcast = false) {
    const pm = M.playerMesh && M.playerMesh();
    if (pm) applyClothesToMesh(pm, clothesState.equipped);
    if (broadcast && Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'wcloth', id: Coop.id, items: clothesState.equipped.slice(), eid: newEid() });
    }
  }

  // ---------------- FIGURINE PLACEMENT IN VILLAGE HOUSES ----------------
  function rebuildAllPlacedFigurines(VOverride) {
    if (VOverride) tsq.V = VOverride;
    if (!tsq.V || !tsq.V.getHouses || !tsq.V.getRoot) return;
    const root = tsq.V.getRoot();
    if (!root) return;
    tsq.figMeshes.forEach(m => { if (m.parent) m.parent.remove(m); });
    tsq.figMeshes.clear();
    const houses = tsq.V.getHouses() || [];
    for (const h of houses) {
      if (!h.figSpots) continue;
      for (const sp of h.figSpots) {
        const fid = figState.placed[sp.key];
        if (!fid) continue;
        const m = buildFigurineMesh(fid);
        m.position.set(sp.lx, sp.y, sp.lz);
        m.rotation.y = sp.yaw || 0;
        root.add(m);
        tsq.figMeshes.set(sp.key, m);
      }
    }
  }

  function placeFigurineAt(spot, figId, sendNet = true) {
    if (!spot) return;
    if (figId) figState.placed[spot.key] = figId;
    else delete figState.placed[spot.key];
    saveJSON(LS_FIGS, figState);
    rebuildAllPlacedFigurines();
    sfx('checkpoint');
    if (figId) {
      const f = FIG_MAP.get(figId);
      toast('🧸 Placed ' + (f ? f.name : figId) + ' on ' + spot.label + '!');
    } else {
      toast('🧸 Picked up figurine from ' + spot.label + '!');
    }
    if (sendNet && Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'wfig', id: Coop.id, key: spot.key, fig: figId || '', eid: newEid() });
    }
  }

  function openFigurinePicker(spot) {
    shopOverlay.classList.remove('hidden');
    const owned = figState.owned;
    const cur = figState.placed[spot.key];
    const cards = owned.map(fid => {
      const f = FIG_MAP.get(fid);
      if (!f) return '';
      return `<div class="w-card ${cur === fid ? 'owned' : ''}"><div class="ico">${f.ico}</div><div class="nm">${f.name}</div><button data-fid="${fid}">${cur === fid ? '✓ PLACED' : '🧸 PLACE'}</button></div>`;
    }).join('');
    shopOverlay.innerHTML = `<div class="w-shop">
      <div class="w-shop-head">
        <h3>🧸 Place Figurine (${spot.label})</h3>
        <button class="w-shop-close">✕</button>
      </div>
      <div class="w-shop-grid">
        ${cur ? '<div class="w-card"><div class="ico">✋</div><div class="nm">Remove</div><button class="uneq" data-fid="">PICK UP</button></div>' : ''}
        ${cards || '<div style="grid-column:1/-1;padding:12px;color:#cbd5e1">Buy figurines at the 🧸 MS Figurines stall in Winter Town Square!</div>'}
      </div>
    </div>`;
    shopOverlay.querySelector('.w-shop-close').onclick = () => shopOverlay.classList.add('hidden');
    shopOverlay.querySelectorAll('button[data-fid]').forEach(b => {
      b.onclick = () => {
        placeFigurineAt(spot, b.dataset.fid || null, true);
        shopOverlay.classList.add('hidden');
      };
    });
  }

  // ---------------- SET WINTER MODE ----------------
  function setWinterMode(on, opts = {}) {
    const next = !!on;
    const changed = winterOn !== next;
    winterOn = next;
    try { localStorage.setItem(LS_MODE, winterOn ? '1' : '0'); } catch (e) {}
    updateModeButtons();
    if (!opts.fromNet && Coop && Coop.active && Coop.isHost && Coop.send) {
      Coop.send({ t: 'wmode', on: winterOn ? 1 : 0, id: Coop.id, eid: newEid() });
    }
    if (changed) {
      toast(winterOn ? '❄️ Winter Mode ON!' : '🌞 Normal Mode ON!');
      sfx('checkpoint');
      changeListeners.forEach(fn => { try { fn(winterOn); } catch (e) {} });
      if (opts.rebuild !== false && hooks.rebuildCurrent) {
        hooks.rebuildCurrent();
      }
      syncParkourFrost();
    }
  }

  // ---------------- CO-OP PACKETS ----------------
  if (Coop && Coop.onPacketType) {
    Coop.onPacketType('wmode', (m) => {
      if (!m || m.id === Coop.id) return;
      const want = !!m.on;
      if (want !== winterOn) {
        setWinterMode(want, { fromNet: true, rebuild: true });
        toast(want ? '❄️ Host switched to Winter Mode!' : '🌞 Host switched to Normal Mode!');
      }
    });
    Coop.onPacketType('hi', (m) => {
      if (!m || m.id === Coop.id) return;
      if (Coop.isHost && Coop.send) {
        Coop.send({ t: 'wmode', on: winterOn ? 1 : 0, id: Coop.id, eid: newEid() });
      }
      if (clothesState.equipped.length && Coop.send) {
        Coop.send({ t: 'wcloth', id: Coop.id, items: clothesState.equipped.slice(), eid: newEid() });
      }
    });
    Coop.onPacketType('wcloth', (m) => {
      if (!m || m.id === Coop.id) return;
      const items = Array.isArray(m.items) ? m.items : [];
      remoteClothes.set(m.id, items);
      const r = Coop.remotes && Coop.remotes.get(m.id);
      if (r && r.mesh) applyClothesToMesh(r.mesh, items);
    });
    Coop.onPacketType('wfig', (m) => {
      if (!m || m.id === Coop.id || !m.key) return;
      if (m.fig) figState.placed[m.key] = m.fig;
      else delete figState.placed[m.key];
      rebuildAllPlacedFigurines();
    });
    Coop.onPacketType('wbuild', (m) => {
      if (!m || m.id === Coop.id || !m.kind) return;
      if (ctx.current === 'school' && winterOn) spawnSnowBuild(m.kind, Number(m.x) || 0, Number(m.z) || 0, Number(m.ry) || 0, false);
    });
    Coop.onPacketType('wgboss', (m) => {
      if (!m || m.id === Coop.id) return;
      if (m.a === 'start') startIceGolemFight(true);
      else if (m.a === 'hit') hitIceGolem(Number(m.dmg) || 15, !!m.fire, true);
    });
  }

  // ---------------- UPDATE & HUD ACTIONS ----------------
  function update(dt) {
    updateModeButtons();
    updateFallingSnow(dt);
    syncParkourFrost();
    updateHandAnim(dt);

    // Re-apply wearable clothes if character changed
    const curChar = myChar();
    if (curChar !== lastLocalChar) {
      lastLocalChar = curChar;
      syncLocalClothes(false);
    }
    // Apply remote clothes if newly spawned
    if (Coop && Coop.remotes && remoteClothes.size) {
      remoteClothes.forEach((items, id) => {
        const r = Coop.remotes.get(id);
        if (r && r.mesh && !r.mesh.userData.winterClothGroup && items.length) {
          applyClothesToMesh(r.mesh, items);
        }
      });
    }

    // Animate villager sellers gently
    const t = performance.now() / 1000;
    for (const s of tsq.sellers) {
      if (s.npc && s.npc.userData.head) {
        s.npc.userData.head.rotation.y = Math.sin(t * 1.4 + s.ph) * 0.25;
      }
    }

    // Animate Wither snow builds pop-in
    for (const b of tsq.builds) {
      if (b.t < b.dur) {
        b.t = Math.min(b.dur, b.t + dt);
        const k = b.t / b.dur;
        const s = 0.1 + 0.9 * (1 - Math.pow(1 - k, 3));
        b.mesh.scale.set(s, s, s);
      }
    }

    // Wither BUILD button visibility
    const showBuild = witherSnowBuild.allowed();
    wBuildBtn.classList.toggle('hidden', !showBuild);
    if (!showBuild && tsq.buildMenuOpen) { tsq.buildMenuOpen = false; wBuildMenu.classList.add('hidden'); }

    // Detect nearest fair stall & nearest figurine spot in village houses
    tsq.nearStall = null;
    tsq.nearFigSpot = null;
    if (ctx.current === 'school' && tsq.V) {
      const lp = w2l(G.x, G.z);
      if (winterOn) {
        let bestD = 4.6;
        for (const st of tsq.stalls) {
          const d = Math.hypot(lp.x - st.ix, lp.z - st.iz);
          if (d < bestD) { bestD = d; tsq.nearStall = st.def; }
        }
      }
      const houses = tsq.V.getHouses ? tsq.V.getHouses() : [];
      let bestFd = 2.9;
      for (const h of houses) {
        if (!h.figSpots) continue;
        for (const sp of h.figSpots) {
          const d = Math.hypot(lp.x - sp.lx, lp.z - sp.lz);
          const dy = Math.abs((G.y || 0) - sp.floorY);
          if (d < bestFd && dy < 1.8) {
            if (figState.owned.length > 0 || figState.placed[sp.key]) {
              bestFd = d; tsq.nearFigSpot = sp;
            }
          }
        }
      }
    }

    updateIceGolem(dt);
  }

  function renderHudActions(actionsEl) {
    if (!actionsEl || G.state !== 'playing') return false;
    const btns = [];
    if (hand.item) {
      const lbl = hand.item.kind === 'food'
        ? (hand.item.drink ? '🥤 DRINK ' : '🍽️ EAT ') + hand.item.name
        : '⬇️ PUT AWAY ' + hand.item.name;
      btns.push({ id: 'wHandAct', label: lbl, cls: 'ar-btn food', fn: consumeHandItem });
    }
    if (tsq.nearStall) {
      const st = tsq.nearStall;
      btns.push({ id: 'wStallAct', label: st.ico + ' ' + st.name.toUpperCase(), cls: 'ar-btn food', fn: () => openStallModal(st) });
    }
    if (tsq.nearFigSpot) {
      const sp = tsq.nearFigSpot;
      const placed = figState.placed[sp.key];
      btns.push({
        id: 'wFigAct',
        label: placed ? '🧸 FIGURINE (' + sp.label + ')' : '🧸 PLACE FIGURINE',
        cls: 'ar-btn food',
        fn: () => openFigurinePicker(sp)
      });
    }
    if (winterOn && ctx.current === 'school' && gBoss.mesh) {
      const lp = w2l(G.x, G.z);
      const gd = Math.hypot(lp.x - gBoss.x, lp.z - gBoss.z);
      if (gBoss.phase === 'idle' && gd < 11) {
        btns.push({ id: 'wGolemStart', label: '⚔️ FIGHT ICE GOLEM', cls: 'ar-btn food', fn: () => startIceGolemFight(false) });
      } else if (gBoss.phase === 'fighting' && gd < 14) {
        btns.push({ id: 'wGolemHit', label: '⚔️ HIT GOLEM', cls: 'ar-btn food', fn: () => { if (gBoss.hitCd <= 0) { gBoss.hitCd = 0.35; hitIceGolem(22, false, false); } } });
        btns.push({ id: 'wGolemFire', label: '🔥 FIRE (2x)', cls: 'ar-btn food', fn: () => { if (gBoss.hitCd <= 0) { gBoss.hitCd = 0.55; hitIceGolem(24, true, false); } } });
      } else if (gBoss.phase === 'defeated' && gd < 10) {
        btns.push({ id: 'wGolemRespawn', label: '🧊 REMATCH ICE GOLEM', cls: 'ar-btn food', fn: () => startIceGolemFight(false) });
      }
    }
    if (!btns.length) { actionsEl.dataset.wKey = ''; return false; }
    actionsEl.classList.remove('hidden');
    const key = btns.map(b => b.id + ':' + b.label).join('|');
    if (actionsEl.dataset.wKey !== key) {
      actionsEl.dataset.wKey = key;
      actionsEl.innerHTML = btns.map(b => `<button class="${b.cls}" id="${b.id}">${b.label}</button>`).join('');
      btns.forEach(b => {
        const el = document.getElementById(b.id);
        if (el) el.onclick = (e) => { e.stopPropagation(); b.fn(); };
      });
    }
    return true;
  }

  function cleanup() {
    tsq.sellers = [];
    tsq.stalls = [];
    tsq.builds = [];
    tsq.figMeshes.clear();
    tsq.nearStall = null;
    tsq.nearFigSpot = null;
    tsq.buildMenuOpen = false;
    gBoss.mesh = null; gBoss.puddle = null; gBoss.phase = 'idle';
    wBuildBtn.classList.add('hidden');
    wBuildMenu.classList.add('hidden');
    wGolemHud.classList.add('hidden');
    shopOverlay.classList.add('hidden');
  }

  singleton = {
    isWinter,
    setWinterMode,
    buildTownSquareExtras,
    rebuildAllPlacedFigurines,
    giveHandItem,
    consumeHandItem,
    clearHandItem,
    openStallModal,
    openFigurinePicker,
    placeFigurineAt,
    startIceGolemFight,
    hitIceGolem,
    witherSnowBuild,
    spawnSnowBuild,
    update,
    renderHudActions,
    cleanup,
    STALLS,
    GOLEM_POS,
    getState: () => ({ winterOn, clothesState, figState, hand, tsq, gBoss })
  };
  window.__mspWinter = singleton;
  return singleton;
}
