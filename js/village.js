// Character Village Arena (9 Character Houses + 25-Dish Kitchen + Bottomless Fridge)
// Modular add-on for Monster School Infinite Parkour (zero edits to game.js)
import * as THREE from '../vendor/three.module.js';
import { createNyVillage } from './nyvillage.js';
import { isWinter } from './winter.js';

const BOX = new THREE.BoxGeometry(1, 1, 1);

const MAT_CACHE = new Map();
function mat(hex, extra) {
  const key = hex + "|" + (extra ? JSON.stringify(extra) : "");
  let m = MAT_CACHE.get(key);
  if (!m) { m = new THREE.MeshLambertMaterial(Object.assign({ color: hex }, extra || {})); MAT_CACHE.set(key, m); }
  return m;
}

function makeSignTex(title, sub, bg = '#223042', border = '#ffffff', fg = '#ffffff') {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = bg; c.fillRect(0, 0, 512, 128);
  c.strokeStyle = border; c.lineWidth = 8; c.strokeRect(6, 6, 500, 116);
  c.fillStyle = fg; c.font = '900 34px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(title, 256, sub ? 48 : 64);
  if (sub) {
    c.fillStyle = 'rgba(255,255,255,0.82)'; c.font = '700 22px system-ui, sans-serif';
    c.fillText(sub, 256, 92);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeWelcomeTex() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = '#1e3a5f'; c.fillRect(0, 0, 512, 128);
  c.strokeStyle = '#ffe066'; c.lineWidth = 10; c.strokeRect(7, 7, 498, 114);
  c.fillStyle = '#ffffff'; c.font = '900 92px system-ui, sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('WELCOME', 256, 68);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeFaceTex(kind) {
  const cv = document.createElement('canvas'); cv.width = 16; cv.height = 16;
  const c = cv.getContext('2d');
  if (kind === 'creeper') {
    c.fillStyle = '#4fbf3a'; c.fillRect(0, 0, 16, 16);
    c.fillStyle = '#3ca12b'; c.fillRect(0, 0, 4, 4); c.fillRect(12, 10, 4, 6);
    c.fillStyle = '#111111';
    c.fillRect(3, 3, 3, 3); c.fillRect(10, 3, 3, 3);
    c.fillRect(6, 6, 4, 3); c.fillRect(5, 8, 6, 4);
    c.fillRect(5, 11, 2, 3); c.fillRect(9, 11, 2, 3);
  } else if (kind === 'ghast') {
    c.fillStyle = '#f2f2f2'; c.fillRect(0, 0, 16, 16);
    c.fillStyle = '#d6d6d6'; c.fillRect(1, 7, 3, 4); c.fillRect(12, 7, 3, 4);
    c.fillStyle = '#3d3d3d';
    c.fillRect(3, 5, 3, 2); c.fillRect(10, 5, 3, 2); // two clearly separate dark eyes
    c.fillRect(6, 11, 4, 2); // mouth
  } else if (kind === 'slime') {
    c.fillStyle = '#75e05e'; c.fillRect(0, 0, 16, 16);
    c.fillStyle = '#53b842'; c.fillRect(2, 2, 12, 12);
    c.fillStyle = '#161616';
    c.fillRect(4, 5, 2, 2); c.fillRect(10, 5, 2, 2);
    c.fillRect(7, 9, 2, 2);
  } else if (kind === 'enderman') {
    c.fillStyle = '#141418'; c.fillRect(0, 0, 16, 16);
    c.fillStyle = '#e056ff'; c.fillRect(2, 7, 4, 2); c.fillRect(10, 7, 4, 2);
    c.fillStyle = '#f9b5ff'; c.fillRect(3, 7, 2, 2); c.fillRect(11, 7, 2, 2);
  } else if (kind === 'herobrine') {
    c.fillStyle = '#9c7256'; c.fillRect(0, 0, 16, 16);
    c.fillStyle = '#3b2416'; c.fillRect(0, 0, 16, 4); c.fillRect(0, 4, 2, 2); c.fillRect(14, 4, 2, 2);
    c.fillStyle = '#ffffff'; c.fillRect(3, 7, 4, 2); c.fillRect(9, 7, 4, 2); // glowing white eyes
    c.fillStyle = '#6c4936'; c.fillRect(6, 11, 4, 2);
  } else {
    c.fillStyle = '#888'; c.fillRect(0, 0, 16, 16);
  }
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeHeadSpriteTex(emoji, label, bg = '#1a2338', border = '#ffe066') {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96;
  const c = cv.getContext('2d');
  c.fillStyle = bg;
  c.beginPath(); c.roundRect(8, 8, 240, 80, 18); c.fill();
  c.strokeStyle = border; c.lineWidth = 6; c.stroke();
  c.font = 'bold 38px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#ffffff';
  c.fillText(emoji, 50, 50);
  c.font = '900 22px system-ui, sans-serif'; c.textAlign = 'left';
  c.fillText(String(label).slice(0, 14), 84, 50);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---- 22 BOTTOMLESS FRIDGE INGREDIENTS ----
export const INGREDIENTS = [
  { id: 'egg',      ico: '🥚', name: 'Egg',      color: 0xfff3d6 },
  { id: 'milk',     ico: '🥛', name: 'Milk',     color: 0xf4f8ff },
  { id: 'flour',    ico: '🌾', name: 'Flour',    color: 0xf2e3c6 },
  { id: 'sugar',    ico: '🍬', name: 'Sugar',    color: 0xffe0f0 },
  { id: 'cheese',   ico: '🧀', name: 'Cheese',   color: 0xffcf40 },
  { id: 'tomato',   ico: '🍅', name: 'Tomato',   color: 0xe63946 },
  { id: 'potato',   ico: '🥔', name: 'Potato',   color: 0xc9965b },
  { id: 'meat',     ico: '🥩', name: 'Meat',     color: 0x9e3623 },
  { id: 'fish',     ico: '🐟', name: 'Fish',     color: 0x6ba8d6 },
  { id: 'apple',    ico: '🍎', name: 'Apple',    color: 0xd92626 },
  { id: 'berries',  ico: '🫐', name: 'Berries',  color: 0x5c47c9 },
  { id: 'cocoa',    ico: '🍫', name: 'Cocoa',    color: 0x5c3317 },
  { id: 'ice',      ico: '🧊', name: 'Ice',      color: 0x9be7ff },
  { id: 'lemon',    ico: '🍋', name: 'Lemon',    color: 0xffe84d },
  { id: 'rice',     ico: '🍚', name: 'Rice',     color: 0xf7f7f0 },
  { id: 'pasta',    ico: '🍝', name: 'Pasta',    color: 0xf5cc6c },
  { id: 'bread',    ico: '🍞', name: 'Bread',    color: 0xd49b54 },
  { id: 'butter',   ico: '🧈', name: 'Butter',   color: 0xffe57f },
  { id: 'lettuce',  ico: '🥬', name: 'Lettuce',  color: 0x5bc248 },
  { id: 'mushroom', ico: '🍄', name: 'Mushroom', color: 0xb87a56 },
  { id: 'chicken',  ico: '🍗', name: 'Chicken',  color: 0xcf7b36 },
  { id: 'corn',     ico: '🌽', name: 'Corn',     color: 0xf7d13b }
];

const ING_MAP = new Map(INGREDIENTS.map(i => [i.id, i]));

// ---- 25 KITCHEN DISHES ----
export const DISHES = [
  { id: 'omelet',        ico: '🍳', name: 'Omelet',        ing: ['egg', 'cheese', 'butter'],           color: 0xffd94a, accent: 0xf08c00 },
  { id: 'pancakes',      ico: '🥞', name: 'Pancakes',      ing: ['egg', 'milk', 'flour'],              color: 0xd99b4e, accent: 0xffdf7a },
  { id: 'cake',          ico: '🎂', name: 'Cake',          ing: ['egg', 'milk', 'flour', 'sugar'],     color: 0xfff4eb, accent: 0xe63946 },
  { id: 'cookies',       ico: '🍪', name: 'Cookies',       ing: ['flour', 'sugar', 'cocoa'],           color: 0xc28748, accent: 0x472814 },
  { id: 'pizza',         ico: '🍕', name: 'Pizza',         ing: ['flour', 'cheese', 'tomato'],         color: 0xf4b63c, accent: 0xd93025 },
  { id: 'burger',        ico: '🍔', name: 'Burger',        ing: ['bread', 'meat', 'cheese', 'lettuce'],color: 0xd49248, accent: 0x5bc248 },
  { id: 'soup',          ico: '🍲', name: 'Soup',          ing: ['tomato', 'potato', 'mushroom'],      color: 0xd6512d, accent: 0xf5d08a },
  { id: 'salad',         ico: '🥗', name: 'Salad',         ing: ['lettuce', 'tomato', 'cheese'],       color: 0x5bc248, accent: 0xe63946 },
  { id: 'ice_cream',     ico: '🍨', name: 'Ice Cream',     ing: ['milk', 'sugar', 'ice'],              color: 0xfff5fa, accent: 0xff9ec7 },
  { id: 'lemonade',      ico: '🍋', name: 'Lemonade',      ing: ['lemon', 'sugar', 'ice'],             color: 0xffe84d, accent: 0xa5f3fc },
  { id: 'hot_chocolate', ico: '☕', name: 'Hot Chocolate', ing: ['milk', 'cocoa', 'sugar'],            color: 0x5c3317, accent: 0xffffff },
  { id: 'sushi',         ico: '🍣', name: 'Sushi',         ing: ['rice', 'fish', 'lettuce'],           color: 0xffffff, accent: 0xff6b4a },
  { id: 'spaghetti',     ico: '🍝', name: 'Spaghetti',     ing: ['pasta', 'tomato', 'meat'],           color: 0xf5cc6c, accent: 0xc92a2a },
  { id: 'fried_egg',     ico: '🍳', name: 'Fried Egg',     ing: ['egg', 'butter'],                     color: 0xffffff, accent: 0xffb703 },
  { id: 'toast',         ico: '🍞', name: 'Toast',         ing: ['bread', 'butter'],                   color: 0xc98a42, accent: 0xffe57f },
  { id: 'apple_pie',     ico: '🥧', name: 'Apple Pie',     ing: ['apple', 'flour', 'sugar'],           color: 0xd49650, accent: 0xd92626 },
  { id: 'mushroom_stew', ico: '🍄', name: 'Mushroom Stew', ing: ['mushroom', 'milk', 'butter'],        color: 0x9c6b4e, accent: 0xf0e2cf },
  { id: 'baked_potato',  ico: '🥔', name: 'Baked Potato',  ing: ['potato', 'butter', 'cheese'],        color: 0xb88044, accent: 0xffd94a },
  { id: 'steak',         ico: '🥩', name: 'Steak',         ing: ['meat', 'butter'],                    color: 0x7c361a, accent: 0xc96b40 },
  { id: 'chicken',       ico: '🍗', name: 'Roast Chicken', ing: ['chicken', 'butter', 'potato'],       color: 0xcf7b36, accent: 0xf4efe4 },
  { id: 'fish_chips',    ico: '🐟', name: 'Fish & Chips',  ing: ['fish', 'potato'],                    color: 0xdca54b, accent: 0xffe066 },
  { id: 'milkshake',     ico: '🥤', name: 'Milkshake',     ing: ['milk', 'ice', 'berries'],            color: 0xe599f7, accent: 0xffffff },
  { id: 'smoothie',      ico: '🫐', name: 'Smoothie',      ing: ['berries', 'apple', 'ice'],           color: 0x7048e8, accent: 0xff6b6b },
  { id: 'popcorn',       ico: '🍿', name: 'Popcorn',       ing: ['corn', 'butter'],                    color: 0xfff3b0, accent: 0xe63946 },
  { id: 'cooked_fish',   ico: '🐟', name: 'Cooked Fish',   ing: ['fish', 'lemon'],                   color: 0xe0b070, accent: 0xffe066 },
  { id: 'cupcake',       ico: '🧁', name: 'Cupcake',       ing: ['flour', 'sugar', 'egg', 'berries'],  color: 0xff9ec7, accent: 0x7048e8 }
];

const DISH_MAP = new Map(DISHES.map(d => [d.id, d]));

// ---- 9 CHARACTER HOUSES (4 left, 4 right, 1 Herobrine at end of road) ----
export const HOUSE_DEFS = [
  // Left side (facing +X toward road)
  {
    id: 'creeper', char: 'Creeper', title: "CREEPER'S HOUSE", sub: '2 Floors · Creeper Green',
    side: 'left', cx: -15.5, cz: -4, yaw: Math.PI / 2, w: 13, d: 13, floors: 2, floorH: 4.0, doorW: 2.4, doorH: 3.1,
    wallCol: 0x4fbf3a, trimCol: 0x2e8222, roofCol: 0x246b1b, floorCol: 0x6b9e56,
    bedCol: 0x3ba832, rugCol: 0x2d6a4f, winGlow: 0xa9ff70, signBg: '#1e5c1a', face: 'creeper'
  },
  {
    id: 'zombie', char: 'Zombie', title: "ZOMBIE'S HOUSE", sub: '2 Floors · Teal & Moss',
    side: 'left', cx: -15.5, cz: -24, yaw: Math.PI / 2, w: 13, d: 13, floors: 2, floorH: 4.0, doorW: 2.4, doorH: 3.1,
    wallCol: 0x2a9d9a, trimCol: 0x4c8a3a, roofCol: 0x3b3f8f, floorCol: 0x8d6e4e,
    bedCol: 0x2a9d9a, rugCol: 0x3b3f8f, winGlow: 0xffe082, signBg: '#1b6361', face: null
  },
  {
    id: 'skeleton', char: 'Skeleton', title: "SKELETON'S HOUSE", sub: '2 Floors · Bone Quartz',
    side: 'left', cx: -15.5, cz: -44, yaw: Math.PI / 2, w: 13, d: 13, floors: 2, floorH: 4.0, doorW: 2.4, doorH: 3.1,
    wallCol: 0xe2dfd7, trimCol: 0x9e9a91, roofCol: 0x6d6a64, floorCol: 0xc4bfb4,
    bedCol: 0xd9d4c7, rugCol: 0x7a756c, winGlow: 0xfff0b3, signBg: '#4a4843', face: null
  },
  {
    id: 'slime', char: 'Slime', title: "SLIME'S HOUSE", sub: '2 Floors · Bouncy Slime',
    side: 'left', cx: -15.5, cz: -64, yaw: Math.PI / 2, w: 13, d: 13, floors: 2, floorH: 4.0, doorW: 2.4, doorH: 3.1,
    wallCol: 0x6fdc5a, trimCol: 0x44a836, roofCol: 0x88f073, floorCol: 0x5bc248,
    bedCol: 0x88f073, rugCol: 0x3f9a34, winGlow: 0xb8ff99, signBg: '#2b7a24', face: 'slime'
  },

  // Right side (facing -X toward road)
  {
    id: 'wither', char: 'Wither Skeleton', title: "WITHER SKELETON'S HOUSE", sub: '3 Floors · Dark Fortress',
    side: 'right', cx: 15.5, cz: -4, yaw: -Math.PI / 2, w: 13, d: 13, floors: 3, floorH: 4.0, doorW: 2.4, doorH: 3.1,
    wallCol: 0x303036, trimCol: 0x1c1c20, roofCol: 0x4a2024, floorCol: 0x3f3d42,
    bedCol: 0x6e2323, rugCol: 0x264d2c, winGlow: 0x69ff8a, signBg: '#1a1a1f', face: null
  },
  {
    id: 'enderman', char: 'Enderman', title: "ENDERMAN'S HOUSE", sub: '3 Floors · Tall Obsidian',
    side: 'right', cx: 15.5, cz: -24, yaw: -Math.PI / 2, w: 13, d: 13, floors: 3, floorH: 4.2, doorW: 2.4, doorH: 3.3,
    wallCol: 0x1b1626, trimCol: 0x9c36b5, roofCol: 0x2b1942, floorCol: 0x2d243b,
    bedCol: 0xae3ec9, rugCol: 0x5f2c82, winGlow: 0xe599f7, signBg: '#2a123d', face: 'enderman'
  },
  {
    id: 'pigman', char: 'Zombie Pigman', title: "ZOMBIE PIGMAN'S HOUSE", sub: '2 Floors · Nether & Gold',
    side: 'right', cx: 15.5, cz: -44, yaw: -Math.PI / 2, w: 13, d: 13, floors: 2, floorH: 4.0, doorW: 2.4, doorH: 3.1,
    wallCol: 0x7d3238, trimCol: 0xf0c435, roofCol: 0x591e24, floorCol: 0x6e433c,
    bedCol: 0xe89eb0, rugCol: 0xd4a428, winGlow: 0xffb84d, signBg: '#5e1e24', face: null
  },
  {
    // BIG WHITE GHAST MANSION! Extra huge rooms, doorways & stairs so Ghast never gets stuck!
    id: 'ghast', char: 'Ghast', title: "GHAST'S HOUSE", sub: '2 XL Floors · Ghast-Sized!',
    side: 'right', cx: 19.5, cz: -68, yaw: -Math.PI / 2, w: 21, d: 21, floors: 2, floorH: 5.8, doorW: 4.6, doorH: 4.9,
    wallCol: 0xf2f4f7, trimCol: 0xd2d8e0, roofCol: 0xe3e8ef, floorCol: 0xe6ebf0,
    bedCol: 0xffffff, rugCol: 0x9cc3ee, winGlow: 0xfff5d6, signBg: '#5a6370', face: 'ghast', isGhastHouse: true
  },

  // End of road (facing +Z straight down the road)
  {
    id: 'herobrine', char: 'Herobrine', title: "HEROBRINE'S HOUSE", sub: '3 Floors · Teacher Manor',
    side: 'end', cx: 0, cz: -96.8, yaw: 0, w: 15.6, d: 15.6, floors: 3, floorH: 4.2, doorW: 2.8, doorH: 3.3,
    wallCol: 0x787e8a, trimCol: 0xf2c94c, roofCol: 0x263859, floorCol: 0x8f8a80,
    bedCol: 0x1d4ed8, rugCol: 0xd9a426, winGlow: 0xffffff, signBg: '#1c2a45', face: 'herobrine'
  }
];

function buildMysteryMessMesh() {
  const mess = new THREE.Group();
  const cols = [0xe599f7, 0x82c91e, 0xffd43b, 0xff6b6b, 0x74c0fc];
  [[0, 0.14, 0, 0.50, 0.26, 0.50], [0.15, 0.26, 0.09, 0.26, 0.20, 0.26], [-0.14, 0.24, -0.11, 0.28, 0.18, 0.24], [0.04, 0.33, -0.04, 0.20, 0.16, 0.20]]
    .forEach(([x, y, z, sx, sy, sz], i) => {
      const b = new THREE.Mesh(BOX, mat(cols[i % cols.length]));
      b.scale.set(sx, sy, sz); b.position.set(x, y, z); mess.add(b);
    });
  for (let i = 0; i < 4; i++) {
    const bit = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: cols[(i + 2) % cols.length] }));
    bit.scale.set(0.10, 0.24, 0.10);
    bit.position.set(i % 2 ? 0.19 : -0.19, 0.36 + (i >= 2 ? 0.15 : 0), i < 2 ? 0.15 : -0.15);
    bit.rotation.z = i % 2 ? -0.45 : 0.45;
    mess.add(bit);
  }
  return mess;
}

function buildDishMesh(dish) {
  const g = new THREE.Group();
  const plate = new THREE.Mesh(BOX, mat(0xf4f6f8));
  plate.scale.set(0.56, 0.06, 0.56); plate.position.y = 0.03; g.add(plate);
  const main = new THREE.Mesh(BOX, mat(dish.color));
  main.scale.set(0.40, 0.18, 0.40); main.position.y = 0.15; g.add(main);
  const top = new THREE.Mesh(BOX, mat(dish.accent));
  top.scale.set(0.28, 0.10, 0.28); top.position.y = 0.28; g.add(top);
  return g;
}

export function createVillageSystem(M, Coop, ctx, dayNight) {
  const { scene, camera, G, W } = M;

  const st = {
    houses: [],         // runtime house descriptors
    wallBoxes: [],      // { x0, x1, y0, y1, z0, z1 } solid world AABBs
    ceilBoxes: [],      // { x0, x1, y, z0, z1 } upward ceiling AABBs
    heldIngs: [],       // string[] of ingredient ids (max 4)
    heldDish: null,     // { dish, isMess, mesh }
    headSprite: null,
    headSpriteTimer: 0,
    remoteHeadSprites: new Map(), // peerId -> { sprite, timer }
    cooking: null,      // { dish, house, t, dur }
    nearFridge: null,
    nearStove: null,
    interiorLight: null,
    modalOpen: null,    // 'fridge' | 'stove' | null
    ox: 0, oz: 0, rot: false, // village placement inside the school arena
    lamps: [],          // street lamp local positions
    lampLights: [],     // few shared PointLights that follow the player
    glowSprites: [],    // lamp halo sprites (fade in at night)
    poolMats: [],       // fake light-pool decals on the road
    nearBell: null,
    bellAnims: [],
    lastBellAt: 0,
    built: false
  };
  const inVillageWorld = () => ctx.current === 'village' || ctx.current === 'school';
  // Village local <-> world. Attached village is rotated -90 deg so its entrance faces the school.
  // rot -90: world = (ox - lz, oz + lx);  inverse: local = (wz - oz, ox - wx)
  const PLX = () => st.rot ? (G.z - st.oz) : (G.x - st.ox);
  const PLZ = () => st.rot ? (st.ox - G.x) : (G.z - st.oz);
  function camToLocal(c) {
    if (st.rot) { const wx = c.x, wz = c.z; c.x = wz - st.oz; c.z = st.ox - wx; }
    else { c.x -= st.ox; c.z -= st.oz; }
  }
  function camToWorld(c) {
    if (st.rot) { const lx = c.x, lz = c.z; c.x = st.ox - lz; c.z = st.oz + lx; }
    else { c.x += st.ox; c.z += st.oz; }
  }

  // ---- INJECT VILLAGE UI CSS ----
  if (!document.getElementById('msp-village-style')) {
    const css = document.createElement('style');
    css.id = 'msp-village-style';
    css.textContent = `
#vBasketHud{
  position:fixed;top:46px;left:50%;transform:translateX(-50%);z-index:25;
  display:flex;align-items:center;gap:6px;padding:5px 10px;border-radius:12px;
  background:rgba(14,20,36,.84);border:2px solid rgba(255,255,255,.22);
  color:#fff;font:800 12px/1.1 system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.35);
}
#vBasketHud.hidden{display:none!important;}
#vBasketHud button{
  border:none;border-radius:8px;padding:3px 7px;background:#e03131;color:#fff;
  font:900 11px system-ui,sans-serif;cursor:pointer;
}
#vCookBar{
  position:fixed;bottom:140px;left:50%;transform:translateX(-50%);z-index:28;
  width:240px;padding:8px 12px;border-radius:14px;background:rgba(14,20,36,.92);
  border:2px solid #ffd43b;color:#fff;text-align:center;font:900 13px system-ui,sans-serif;
}
#vCookBar.hidden{display:none!important;}
#vCookBar .bar-bg{height:10px;border-radius:999px;background:rgba(255,255,255,.15);margin-top:6px;overflow:hidden;}
#vCookBar .bar-fill{height:100%;width:0%;background:linear-gradient(90deg,#ffd43b,#5eff7a);transition:width .08s linear;}
#vModalOverlay{
  position:fixed;inset:0;z-index:60;background:rgba(5,8,18,.72);
  display:flex;align-items:center;justify-content:center;padding:10px;
}
#vModalOverlay.hidden{display:none!important;}
.v-modal{
  width:min(560px,96vw);max-height:84vh;overflow:hidden;display:flex;flex-direction:column;
  background:#111829;border:2px solid rgba(255,255,255,.22);border-radius:18px;
  color:#fff;font-family:system-ui,sans-serif;box-shadow:0 16px 40px rgba(0,0,0,.55);
}
.v-modal-head{
  display:flex;align-items:center;justify-content:space-between;padding:10px 14px;
  background:rgba(255,255,255,.06);border-bottom:1px solid rgba(255,255,255,.12);
}
.v-modal-head h3{margin:0;font-size:15px;font-weight:900;}
.v-modal-close{
  border:none;border-radius:10px;padding:6px 12px;background:#e03131;color:#fff;
  font:900 12px system-ui,sans-serif;cursor:pointer;
}
.v-modal-sub{padding:7px 14px;font-size:12px;color:#d0dcf0;background:rgba(255,255,255,.03);border-bottom:1px solid rgba(255,255,255,.08);}
.v-modal-body{padding:10px;overflow-y:auto;display:grid;gap:7px;}
.v-ing-grid{grid-template-columns:repeat(auto-fill,minmax(92px,1fr));}
.v-dish-grid{grid-template-columns:repeat(auto-fill,minmax(160px,1fr));}
.v-card{
  display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 6px;
  border-radius:12px;border:2px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);
  color:#fff;cursor:pointer;text-align:center;font:800 12px/1.15 system-ui,sans-serif;
}
.v-card:hover{border-color:#ffd43b;background:rgba(255,212,59,.14);}
.v-card.ready{border-color:#5eff7a;background:rgba(94,255,122,.16);}
.v-card .ico{font-size:22px;line-height:1.1;}
.v-card .reqs{display:flex;flex-wrap:wrap;justify-content:center;gap:3px;margin-top:3px;font-size:10px;font-weight:700;}
.v-req{padding:2px 5px;border-radius:6px;background:rgba(255,255,255,.1);}
.v-req.have{background:rgba(94,255,122,.28);color:#b2ffc2;}
.v-req.miss{background:rgba(255,107,107,.22);color:#ffc9c9;}
@media (max-width:900px) and (max-height:460px){
  #vBasketHud{top:32px;font-size:11px;padding:3px 8px;}
  .v-modal{max-height:90vh;}
  .v-dish-grid{grid-template-columns:repeat(auto-fill,minmax(136px,1fr));}
}
`;
    document.head.appendChild(css);
  }

  let basketEl = document.getElementById('vBasketHud');
  if (!basketEl) {
    basketEl = document.createElement('div');
    basketEl.id = 'vBasketHud';
    basketEl.className = 'hidden';
    document.body.appendChild(basketEl);
  }

  let cookBarEl = document.getElementById('vCookBar');
  if (!cookBarEl) {
    cookBarEl = document.createElement('div');
    cookBarEl.id = 'vCookBar';
    cookBarEl.className = 'hidden';
    cookBarEl.innerHTML = '<div id="vCookText">🍳 Cooking...</div><div class="bar-bg"><div class="bar-fill" id="vCookFill"></div></div>';
    document.body.appendChild(cookBarEl);
  }

  let modalEl = document.getElementById('vModalOverlay');
  if (!modalEl) {
    modalEl = document.createElement('div');
    modalEl.id = 'vModalOverlay';
    modalEl.className = 'hidden';
    document.body.appendChild(modalEl);
  }
  modalEl.onclick = (e) => { if (e.target === modalEl) closeModal(); };

  function closeModal() {
    st.modalOpen = null;
    modalEl.classList.add('hidden');
  }

  function updateBasketHud() {
    if (!inVillageWorld() || G.state !== 'playing' || (st.heldIngs.length === 0 && !st.heldDish)) {
      basketEl.classList.add('hidden');
      return;
    }
    if (st.heldIngs.length === 0 && st.heldDish) {
      const hd = st.heldDish;
      basketEl.innerHTML = `<span>🍽️ In hand: ${hd.isMess ? '🫠 Mystery Mess' : hd.dish.ico + ' ' + hd.dish.name}</span>`;
      basketEl.classList.remove('hidden');
      return;
    }
    const items = st.heldIngs.map(id => {
      const ing = ING_MAP.get(id);
      return ing ? `${ing.ico} ${ing.name}` : id;
    }).join(' · ');
    basketEl.innerHTML = `<span>🧺 Holding: ${items}</span><button id="vClearBasket">CLEAR</button>`;
    basketEl.classList.remove('hidden');
    const cb = document.getElementById('vClearBasket');
    if (cb) cb.onclick = (e) => { e.stopPropagation(); clearHeldIngredients(true); };
  }

  function setLocalHeadSprite(emoji, label, duration = 6.0, border = '#ffe066') {
    const pm = M.playerMesh && M.playerMesh();
    if (!pm) return;
    if (st.headSprite && st.headSprite.parent) st.headSprite.parent.remove(st.headSprite);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeHeadSpriteTex(emoji, label, '#141e33', border),
      transparent: true, depthTest: false
    }));
    const isGhast = pm.userData && pm.userData.name === 'Ghast';
    sp.position.set(0, isGhast ? 3.55 : 2.55, 0);
    sp.scale.set(2.3, 0.86, 1);
    pm.add(sp);
    st.headSprite = sp;
    st.headSpriteTimer = duration;
  }

  function setRemoteHeadSprite(peerId, emoji, label, border = '#74c0fc') {
    if (!Coop || !Coop.remotes) return;
    const r = Coop.remotes.get(peerId);
    if (!r || !r.mesh) return;
    const old = st.remoteHeadSprites.get(peerId);
    if (old && old.sprite && old.sprite.parent) old.sprite.parent.remove(old.sprite);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeHeadSpriteTex(emoji, label, '#141e33', border),
      transparent: true, depthTest: false
    }));
    sp.position.set(0, r.char === 'Ghast' ? 3.55 : 2.55, 0);
    sp.scale.set(2.3, 0.86, 1);
    r.mesh.add(sp);
    st.remoteHeadSprites.set(peerId, { sprite: sp, timer: 6.5 });
  }

  function clearHeldIngredients(broadcast = false) {
    st.heldIngs = [];
    if (st.headSprite && st.headSprite.parent) st.headSprite.parent.remove(st.headSprite);
    st.headSprite = null;
    refreshHandItem();
    updateBasketHud();
    if (broadcast && Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'vcook', id: Coop.id, act: 'clear' });
    }
  }

  function pickIngredient(ingId) {
    const ing = ING_MAP.get(ingId);
    if (!ing) return;
    if (st.heldIngs.length >= 4) st.heldIngs.shift();
    st.heldIngs.push(ing.id);
    setLocalHeadSprite(ing.ico, ing.name, 9.0, '#74c0fc');
    try { M.AudioSys && M.AudioSys.sfx('coin'); } catch (e) {}
    if (M.toast) M.toast(`🧊 Took ${ing.ico} ${ing.name} from fridge!`);
    updateBasketHud();
    if (Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'vcook', id: Coop.id, act: 'ing', item: ing.id });
    }
    refreshHandItem();
    if (st.modalOpen === 'fridge') openFridgeModal();
  }

  function hasExactIngredients(dish) {
    if (st.heldIngs.length !== dish.ing.length) return false;
    const held = [...st.heldIngs].sort();
    const need = [...dish.ing].sort();
    return held.every((v, i) => v === need[i]);
  }

  function placeDishOnHouseTable(house, dish, isMess) {
    if (!house || !house.tableTop) return;
    while (house.tableTop.children.length > 0) house.tableTop.remove(house.tableTop.children[0]);
    const mesh = isMess ? buildMysteryMessMesh() : buildDishMesh(dish);
    house.tableTop.add(mesh);
    house.tableDish = { dish, isMess };
  }

  function attachDishToHand(dish, isMess) {
    if (st.heldDish && st.heldDish.mesh && st.heldDish.mesh.parent) {
      st.heldDish.mesh.parent.remove(st.heldDish.mesh);
    }
    const pm = M.playerMesh && M.playerMesh();
    const arm = pm && pm.userData && pm.userData.parts && pm.userData.parts.arms && pm.userData.parts.arms[1];
    let mesh = null;
    if (arm) {
      mesh = isMess ? buildMysteryMessMesh() : buildDishMesh(dish);
      mesh.scale.setScalar(0.65);
      mesh.position.set(0, -0.5, 0.22);
      arm.add(mesh);
    }
    st.heldDish = { dish, isMess, mesh };
    refreshHandItem();
  }

  function startCooking(dishId) {
    const dish = DISH_MAP.get(dishId);
    if (!dish || !st.nearStove) return;
    closeModal();
    const ok = hasExactIngredients(dish);
    st.cooking = { dish, house: st.nearStove, ok, t: 0, dur: 1.65 };
    cookBarEl.classList.remove('hidden');
    const txt = document.getElementById('vCookText');
    if (txt) txt.textContent = `🍳 Cooking ${dish.ico} ${dish.name}...`;
    try { M.AudioSys && M.AudioSys.sfx('jump'); } catch (e) {}
  }

  function finishCooking() {
    const c = st.cooking;
    st.cooking = null;
    cookBarEl.classList.add('hidden');
    if (!c) return;

    const isMess = !c.ok;
    // v53: the dish goes into your hand; use PLACE ON TABLE to put it on the table
    attachDishToHand(c.dish, isMess);
    puffSteam(c.house);

    if (isMess) {
      setLocalHeadSprite('🫠', 'Mystery Mess!', 7.5, '#ff6b6b');
      if (M.toast) M.toast(`🫠 Wrong ingredients for ${c.dish.name} — made a Mystery Mess!`);
      if (M.spawnBurst) M.spawnBurst(G.x, G.y + 1.3, G.z, 0xe599f7, 16, 4.5);
      try { M.AudioSys && M.AudioSys.sfx('bounce'); } catch (e) {}
    } else {
      setLocalHeadSprite(c.dish.ico, c.dish.name + '!', 7.5, '#5eff7a');
      if (M.toast) M.toast(`🍳 Cooked ${c.dish.ico} ${c.dish.name}! It's in your hand: EAT it or PLACE it on the table.`);
      if (M.spawnBurst) M.spawnBurst(G.x, G.y + 1.3, G.z, 0xffe066, 20, 5);
      try { M.AudioSys && M.AudioSys.sfx('checkpoint'); } catch (e) {}
    }

    st.heldIngs = [];
    refreshHandItem();
    updateBasketHud();

    if (Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'vcook', id: Coop.id, act: 'dish', item: c.dish.id, isMess, hid: c.house.def.id });
    }
  }

  function openFridgeModal() {
    st.modalOpen = 'fridge';
    const heldText = st.heldIngs.length
      ? st.heldIngs.map(id => { const i = ING_MAP.get(id); return i ? `${i.ico} ${i.name}` : id; }).join(' + ')
      : 'Empty — tap any ingredient below!';
    modalEl.innerHTML = `
      <div class="v-modal">
        <div class="v-modal-head">
          <h3>🧊 Bottomless Fridge</h3>
          <div style="display:flex;gap:6px;">
            <button class="v-modal-close" style="background:#495057;" id="vFridgeClear">CLEAR</button>
            <button class="v-modal-close" id="vModalClose">DONE</button>
          </div>
        </div>
        <div class="v-modal-sub">🧺 Holding (max 4): <b>${heldText}</b> · Ingredients never run out!</div>
        <div class="v-modal-body v-ing-grid" id="vFridgeGrid"></div>
      </div>
    `;
    const grid = document.getElementById('vFridgeGrid');
    INGREDIENTS.forEach(ing => {
      const b = document.createElement('button');
      b.className = 'v-card' + (st.heldIngs.includes(ing.id) ? ' ready' : '');
      b.innerHTML = `<span class="ico">${ing.ico}</span><span>${ing.name}</span>`;
      b.onclick = (e) => { e.stopPropagation(); pickIngredient(ing.id); };
      grid.appendChild(b);
    });
    document.getElementById('vModalClose').onclick = (e) => { e.stopPropagation(); closeModal(); };
    document.getElementById('vFridgeClear').onclick = (e) => { e.stopPropagation(); clearHeldIngredients(true); openFridgeModal(); };
    modalEl.classList.remove('hidden');
  }

  function openStoveModal() {
    st.modalOpen = 'stove';
    const heldSet = new Set(st.heldIngs);
    const heldText = st.heldIngs.length
      ? st.heldIngs.map(id => { const i = ING_MAP.get(id); return i ? `${i.ico} ${i.name}` : id; }).join(' + ')
      : 'Nothing yet! Grab ingredients from the 🧊 Fridge first.';
    modalEl.innerHTML = `
      <div class="v-modal">
        <div class="v-modal-head">
          <h3>🍳 Kitchen Stove — 25 Dishes</h3>
          <button class="v-modal-close" id="vModalClose">CLOSE</button>
        </div>
        <div class="v-modal-sub">🧺 Holding: <b>${heldText}</b> · Green = ready to cook! Wrong mix = Mystery Mess!</div>
        <div class="v-modal-body v-dish-grid" id="vStoveGrid"></div>
      </div>
    `;
    const grid = document.getElementById('vStoveGrid');
    DISHES.forEach(dish => {
      const exact = hasExactIngredients(dish);
      const b = document.createElement('button');
      b.className = 'v-card' + (exact ? ' ready' : '');
      const reqs = dish.ing.map(id => {
        const i = ING_MAP.get(id);
        const have = heldSet.has(id);
        return `<span class="v-req ${have ? 'have' : 'miss'}">${i ? i.ico + ' ' + i.name : id}</span>`;
      }).join('');
      b.innerHTML = `<span class="ico">${dish.ico}</span><span>${dish.name}</span><div class="reqs">${reqs}</div>`;
      b.onclick = (e) => { e.stopPropagation(); startCooking(dish.id); };
      grid.appendChild(b);
    });
    document.getElementById('vModalClose').onclick = (e) => { e.stopPropagation(); closeModal(); };
    modalEl.classList.remove('hidden');
  }


  // ---------- v53: FRIDGE WITH A SWINGING DOOR ----------
  function buildFridge(g, def, lx, lz, fridgeM) {
    const W_ = 1.35, D_ = 1.1, H_ = 2.45;
    const innerM = mat(0xbfe3f2, { emissive: 0x6fb8d8, emissiveIntensity: 0.35 });
    // back + sides + top + bottom shell (front is open, closed by the door)
    addHouseBox(g, def, lx, 0, lz - D_ / 2 + 0.06, W_, H_, 0.12, fridgeM);
    addHouseBox(g, def, lx - W_ / 2 + 0.06, 0, lz, 0.12, H_, D_, fridgeM);
    addHouseBox(g, def, lx + W_ / 2 - 0.06, 0, lz, 0.12, H_, D_, fridgeM);
    addHouseBox(g, def, lx, H_ - 0.1, lz, W_, 0.1, D_, fridgeM);
    addHouseBox(g, def, lx, 0, lz, W_, 0.1, D_, fridgeM);
    addHouseBox(g, def, lx, 0.1, lz - 0.05, W_ - 0.24, H_ - 0.2, D_ - 0.2, innerM); // lit inside
    // shelves + food
    const foodCols = [0xe63946, 0xffcf40, 0x5bc248, 0xf4f8ff, 0xd49b54, 0x6ba8d6];
    [0.62, 1.22, 1.82].forEach((sy, r) => {
      addHouseBox(g, def, lx, sy, lz - 0.04, W_ - 0.26, 0.05, D_ - 0.3, mat(0xe6f4fb));
      for (let i = 0; i < 3; i++) {
        addHouseBox(g, def, lx - 0.38 + i * 0.38, sy + 0.05, lz - 0.02, 0.26, 0.3, 0.26, mat(foodCols[(r * 3 + i) % foodCols.length]));
      }
    });
    // door pivot on the left edge of the front face (local +z)
    const pivot = new THREE.Group();
    const hp = localToWorld(def, lx - W_ / 2, lz + D_ / 2);
    pivot.position.set(hp.x, 0, hp.z);
    pivot.rotation.y = def.yaw;
    pivot.userData.noMerge = true;
    const doorM = mat(0xf2f7fb);
    const leaf = new THREE.Mesh(BOX, doorM);
    leaf.scale.set(W_, H_, 0.1);
    leaf.position.set(W_ / 2, H_ / 2, 0.05);
    pivot.add(leaf);
    const handle = new THREE.Mesh(BOX, mat(0x708090));
    handle.scale.set(0.1, 0.7, 0.08);
    handle.position.set(W_ - 0.2, 1.45, 0.14);
    pivot.add(handle);
    const band = new THREE.Mesh(BOX, mat(0xc9d6e0));
    band.scale.set(W_ - 0.1, 0.06, 0.02);
    band.position.set(W_ / 2, 1.62, 0.11);
    pivot.add(band);
    g.add(pivot);
    return { pivot, open: 0, want: 0 };
  }

  // ---------- v53: COOKING HELPERS (ingredient in hand, steam, dish actions) ----------
  function buildIngredientMesh(ing) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(BOX, mat(ing.color));
    b.scale.set(0.34, 0.3, 0.34); b.position.y = 0.15; g.add(b);
    const t = new THREE.Mesh(BOX, mat(0xffffff));
    t.scale.set(0.2, 0.04, 0.2); t.position.y = 0.32; g.add(t);
    return g;
  }
  function handAnchor() {
    const pm = M.playerMesh && M.playerMesh();
    const arm = pm && pm.userData && pm.userData.parts && pm.userData.parts.arms && pm.userData.parts.arms[1];
    return arm || null;
  }
  function refreshHandItem() {
    if (st.heldIngMesh && st.heldIngMesh.parent) st.heldIngMesh.parent.remove(st.heldIngMesh);
    st.heldIngMesh = null;
    if (st.heldDish || !st.heldIngs.length) return;
    const arm = handAnchor();
    if (!arm) return;
    const grp = new THREE.Group();
    st.heldIngs.forEach((id, i) => {
      const ing = ING_MAP.get(id);
      if (!ing) return;
      const m = buildIngredientMesh(ing);
      m.position.set((i - (st.heldIngs.length - 1) / 2) * 0.3, -0.5, 0.22);
      grp.add(m);
    });
    grp.scale.setScalar(0.8);
    arm.add(grp);
    st.heldIngMesh = grp;
  }
  const steam = [];
  function puffSteam(house) {
    if (!house) return;
    const parent = house.tableTop && house.tableTop.parent;
    if (!parent) return;
    const sp = house.stoveWorld;
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: 0xf4f7fa, transparent: true, opacity: 0.8, depthWrite: false }));
      const sz = 0.22 + Math.random() * 0.18;
      m.scale.setScalar(sz);
      m.position.set(sp.x + (Math.random() - 0.5) * 0.9, 1.2 + Math.random() * 0.3, sp.z + (Math.random() - 0.5) * 0.5);
      m.userData.noMerge = true;
      parent.add(m);
      steam.push({ m, t: -i * 0.12, life: 1.6, vx: (Math.random() - 0.5) * 0.3, vz: (Math.random() - 0.5) * 0.3 });
    }
  }
  function updateSteam(dt) {
    for (let i = steam.length - 1; i >= 0; i--) {
      const p = steam[i];
      p.t += dt;
      if (p.t < 0) { p.m.visible = false; continue; }
      p.m.visible = true;
      if (p.t >= p.life) { if (p.m.parent) p.m.parent.remove(p.m); steam.splice(i, 1); continue; }
      p.m.position.y += dt * 0.9;
      p.m.position.x += p.vx * dt; p.m.position.z += p.vz * dt;
      const k = 1 + p.t * 0.8;
      p.m.scale.setScalar((0.25) * k);
      p.m.material.opacity = 0.8 * (1 - p.t / p.life);
    }
  }
  // Which dish do the held ingredients make?
  const SINGLE_DISH = {
    meat: 'steak', potato: 'baked_potato', fish: 'cooked_fish', apple: 'apple_pie', egg: 'fried_egg',
    bread: 'toast', chicken: 'chicken', corn: 'popcorn', milk: 'hot_chocolate', cheese: 'toast',
    tomato: 'soup', mushroom: 'mushroom_stew', berries: 'smoothie', cocoa: 'hot_chocolate', ice: 'ice_cream',
    lemon: 'lemonade', rice: 'sushi', pasta: 'spaghetti', flour: 'pancakes', sugar: 'cookies',
    butter: 'toast', lettuce: 'salad'
  };
  function dishForHeld() {
    const held = st.heldIngs;
    if (!held.length) return null;
    const exact = DISHES.find(d => hasExactIngredients(d));
    if (exact) return { dish: exact, ok: true };
    const key = [...held].sort().join('+');
    if (key === 'milk+sugar') return { dish: DISH_MAP.get('cake'), ok: true };
    if (held.length === 1) {
      const d = DISH_MAP.get(SINGLE_DISH[held[0]]);
      if (d) return { dish: d, ok: true };
    }
    // several ingredients that are part of one recipe -> that recipe
    const set = new Set(held);
    const cand = DISHES.filter(d => [...set].every(i => d.ing.includes(i))).sort((a, b) => a.ing.length - b.ing.length);
    if (cand.length) return { dish: cand[0], ok: true };
    return { dish: DISHES[0], ok: false };
  }
  function cookHeld() {
    if (!st.nearStove || st.cooking) return;
    const r = dishForHeld();
    if (!r) {
      if (M.toast) M.toast('🧊 Take something from the fridge first!');
      openStoveModal();
      return;
    }
    closeModal();
    st.cooking = { dish: r.dish, house: st.nearStove, ok: r.ok, t: 0, dur: 1.8 };
    cookBarEl.classList.remove('hidden');
    const txt = document.getElementById('vCookText');
    if (txt) txt.textContent = '🍳 Cooking ' + r.dish.ico + ' ' + r.dish.name + '...';
    puffSteam(st.nearStove);
    try { M.AudioSys && M.AudioSys.sfx('fire'); } catch (e) {}
  }
  function eatHeldDish() {
    const hd = st.heldDish;
    if (!hd) return;
    if (hd.mesh && hd.mesh.parent) hd.mesh.parent.remove(hd.mesh);
    st.heldDish = null;
    const nm = hd.isMess ? '🫠 Mystery Mess' : hd.dish.ico + ' ' + hd.dish.name;
    if (M.toast) M.toast(hd.isMess ? '🫠 You ate the Mystery Mess... weird taste!' : '😋 Yum! You ate ' + nm + '!');
    setLocalHeadSprite(hd.isMess ? '🫠' : '😋', hd.isMess ? 'Weird...' : 'Yum!', 4.0, '#5eff7a');
    try { M.AudioSys && M.AudioSys.sfx('crumble'); } catch (e) {}
    setTimeout(() => { try { M.AudioSys && M.AudioSys.sfx('crumble'); } catch (e) {} }, 180);
    updateBasketHud();
  }
  function placeHeldDishOnTable() {
    const hd = st.heldDish;
    if (!hd) return;
    const px = PLX(), pz = PLZ();
    let house = findHouseContaining(px, pz, 0.2);
    if (!house) {
      let bd = 1e9;
      for (const h of st.houses) { const d = Math.hypot(px - h.tableWorld.x, pz - h.tableWorld.z); if (d < bd) { bd = d; house = h; } }
    }
    if (!house) return;
    placeDishOnHouseTable(house, hd.dish, hd.isMess);
    if (hd.mesh && hd.mesh.parent) hd.mesh.parent.remove(hd.mesh);
    st.heldDish = null;
    if (M.toast) M.toast('🍽️ Put ' + (hd.isMess ? 'the Mystery Mess' : hd.dish.ico + ' ' + hd.dish.name) + ' on the table!');
    try { M.AudioSys && M.AudioSys.sfx('click'); } catch (e) {}
    updateBasketHud();
  }
  function openFridge() {
    const h = st.nearFridge;
    if (h && h.fridgeDoor) { h.fridgeDoor.want = 1; st.openFridgeHouse = h; }
    try { M.AudioSys && M.AudioSys.sfx('bounce'); } catch (e) {}
    openFridgeModal();
  }
  function updateFridgeDoors(dt) {
    for (const h of st.houses) {
      const fd = h.fridgeDoor;
      if (!fd) continue;
      if (fd.want && (st.nearFridge !== h || st.modalOpen !== 'fridge' && fd.away !== undefined && false)) { /* keep */ }
      if (fd.want && st.nearFridge !== h) fd.want = 0;
      if (fd.want) fd.openedOnce = true; else if (st.modalOpen !== 'fridge') fd.openedOnce = false;
      fd.open += ((fd.want ? 1 : 0) - fd.open) * Math.min(1, dt * 6);
      fd.pivot.rotation.y = def_yaw(h) - fd.open * 1.9;
    }
  }
  function def_yaw(h) { return h.def.yaw; }

  // ---- COORDINATE HELPER FOR ROTATED HOUSES (yaw is 0, +PI/2, or -PI/2) ----
  function localToWorld(def, lx, lz) {
    const c = Math.round(Math.cos(def.yaw));
    const s = Math.round(Math.sin(def.yaw));
    return {
      x: def.cx + lx * c + lz * s,
      z: def.cz - lx * s + lz * c
    };
  }

  function addHouseBox(g, def, lx, y0, lz, sx, sy, sz, material, opts = {}) {
    const p = localToWorld(def, lx, lz);
    const rot90 = Math.abs(Math.round(Math.sin(def.yaw))) === 1;
    const wsx = rot90 ? sz : sx;
    const wsz = rot90 ? sx : sz;
    const m = new THREE.Mesh(BOX, material);
    m.scale.set(wsx, sy, wsz);
    m.position.set(p.x, y0 + sy / 2, p.z);
    g.add(m);
    if (opts.platform) {
      W.platforms.push({ x: p.x, y: y0 + sy, z: p.z, sx: wsx, sy, sz: wsz, type: 'solid' });
    }
    if (opts.wall) {
      st.wallBoxes.push({
        x0: p.x - wsx / 2, x1: p.x + wsx / 2,
        y0, y1: y0 + sy,
        z0: p.z - wsz / 2, z1: p.z + wsz / 2
      });
    }
    if (opts.ceil) {
      st.ceilBoxes.push({
        x0: p.x - wsx / 2, x1: p.x + wsx / 2,
        y: y0,
        z0: p.z - wsz / 2, z1: p.z + wsz / 2
      });
    }
    return m;
  }


  // ---- WINDOWS: openings cut into the walls + transparent glass + blocky frame ----
  const GLASS_MAT = new THREE.MeshLambertMaterial({
    color: 0xc8ecff, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide
  });
  const GLASS_SHINE = new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide
  });

  // Window positions are the same on every floor so they line up on the outside.
  // u = position along the wall (x for back/front, z for left/right)
  function windowLayout(def, fl) {
    const big = !!def.isGhastHouse;
    const ww = big ? 2.6 : 1.7;
    const side = big ? 3.9 : 2.45;
    const backU = big ? 4.3 : 2.55;
    const left = [{ wall: 'left', u: -side, w: ww }, { wall: 'left', u: side, w: ww }];
    const right = [{ wall: 'right', u: -side, w: ww }, { wall: 'right', u: side, w: ww }];
    const back = [{ wall: 'back', u: -backU, w: ww }, { wall: 'back', u: backU, w: ww }];
    let front;
    if (fl === 0) {
      const sideW = (def.w - def.doorW) / 2;
      const fwX = def.doorW / 2 + sideW / 2;
      const fw = Math.min(ww, sideW - 0.9);
      front = [{ wall: 'front', u: -fwX, w: fw }, { wall: 'front', u: fwX, w: fw }];
    } else {
      const sideW = (def.w - def.doorW) / 2;
      const fwX = def.doorW / 2 + sideW / 2;
      front = [{ wall: 'front', u: -fwX, w: Math.min(ww, sideW - 0.9) }, { wall: 'front', u: fwX, w: Math.min(ww, sideW - 0.9) }];
    }
    return { left, right, back, front, all: [...left, ...right, ...back, ...front] };
  }

  function winVertical(def, flH) {
    const big = !!def.isGhastHouse;
    const y0 = big ? 1.7 : 1.2;
    const h = big ? 2.3 : 1.5;
    return { y0, y1: Math.min(y0 + h, flH - 0.55) };
  }

  function wallFixed(def, wall) {
    const hw = def.w / 2, hd = def.d / 2, wt = 0.55;
    return wall === 'back' ? -hd + wt / 2 : wall === 'front' ? hd - wt / 2 : wall === 'left' ? -hw + wt / 2 : hw - wt / 2;
  }

  // Build one wall as pieces around its window holes (and the front door).
  function buildWallWithWindows(g, def, wall, yBase, flH, wins, wallM, trimM, opts = {}) {
    const hw = def.w / 2, hd = def.d / 2, wt = 0.55;
    const alongX = wall === 'back' || wall === 'front';
    const fixed = wallFixed(def, wall);
    const u0 = alongX ? -hw : -hd + wt;
    const u1 = alongX ? hw : hd - wt;
    const piece = (a, b, ya, yb, m) => {
      if (b - a < 0.01 || yb - ya < 0.01) return;
      const mid = (a + b) / 2, len = b - a;
      if (alongX) addHouseBox(g, def, mid, yBase + ya, fixed, len, yb - ya, wt, m);
      else addHouseBox(g, def, fixed, yBase + ya, mid, wt, yb - ya, len, m);
    };
    const holes = wins.map(wd => ({ a: wd.u - wd.w / 2, b: wd.u + wd.w / 2, ...winVertical(def, flH) }));
    if (opts.door) holes.push({ a: -def.doorW / 2, b: def.doorW / 2, y0: 0, y1: Math.min(def.doorH, flH), door: true });
    holes.sort((p, q) => p.a - q.a);
    let cur = u0;
    for (const h of holes) {
      piece(cur, h.a, 0, flH, wallM);
      if (h.y0 > 0.01) piece(h.a, h.b, 0, h.y0, wallM);
      if (h.y1 < flH - 0.01) piece(h.a, h.b, h.y1, flH, h.door ? trimM : wallM);
      cur = h.b;
    }
    piece(cur, u1, 0, flH, wallM);
    // Collision: the whole wall stays solid (nobody walks through glass); the doorway stays open.
    const solid = (a, b) => {
      if (b - a < 0.01) return;
      const mid = (a + b) / 2, len = b - a;
      let lx, lz, sx, sz;
      if (alongX) { lx = mid; lz = fixed; sx = len; sz = wt; } else { lx = fixed; lz = mid; sx = wt; sz = len; }
      const p = localToWorld(def, lx, lz);
      const rot90 = Math.abs(Math.round(Math.sin(def.yaw))) === 1;
      const wsx = rot90 ? sz : sx, wsz = rot90 ? sx : sz;
      st.wallBoxes.push({ x0: p.x - wsx / 2, x1: p.x + wsx / 2, y0: yBase, y1: yBase + flH, z0: p.z - wsz / 2, z1: p.z + wsz / 2 });
    };
    if (opts.door) { solid(u0, -def.doorW / 2); solid(def.doorW / 2, u1); }
    else solid(u0, u1);
  }

  // Glass pane in the opening + Minecraft-style frame (outer bars + cross bars) + trim on both faces.
  function addGlassWindow(g, def, wd, yBase, flH, trimM) {
    const wt = 0.55;
    const wall = wd.wall;
    const alongX = wall === 'back' || wall === 'front';
    const fixed = wallFixed(def, wall);
    const v = winVertical(def, flH);
    const hgt = v.y1 - v.y0;
    const yc = (v.y0 + v.y1) / 2;
    const frameM = mat(0x6b4a2b);
    const put = (u, y, sx, sy, depth, m, out = 0) => {
      let lx, lz, wsx, wsz;
      if (alongX) { lx = u; lz = fixed + out; wsx = sx; wsz = depth; }
      else { lx = fixed + out; lz = u; wsx = depth; wsz = sx; }
      return addHouseBox(g, def, lx, y, lz, wsx, sy, wsz, m);
    };
    const glass = put(wd.u, yBase + v.y0, wd.w, hgt, 0.06, GLASS_MAT);
    glass.userData.noMerge = true;
    glass.renderOrder = 2;
    const shine = put(wd.u - wd.w * 0.22, yBase + v.y0 + hgt * 0.12, wd.w * 0.12, hgt * 0.7, 0.07, GLASS_SHINE);
    shine.userData.noMerge = true;
    shine.renderOrder = 3;
    const t = 0.14;
    put(wd.u - wd.w / 2 + t / 2, yBase + v.y0, t, hgt, wt * 0.7, frameM);
    put(wd.u + wd.w / 2 - t / 2, yBase + v.y0, t, hgt, wt * 0.7, frameM);
    put(wd.u, yBase + v.y0, wd.w, t, wt * 0.7, frameM);
    put(wd.u, yBase + v.y1 - t, wd.w, t, wt * 0.7, frameM);
    put(wd.u, yBase + v.y0, 0.08, hgt, wt * 0.6, frameM);
    put(wd.u, yBase + yc - 0.04, wd.w, 0.08, wt * 0.6, frameM);
    for (const out of [-(wt / 2 + 0.03), wt / 2 + 0.03]) {
      const d = 0.08;
      put(wd.u - wd.w / 2 - 0.07, yBase + v.y0 - 0.14, 0.14, hgt + 0.28, d, trimM, out);
      put(wd.u + wd.w / 2 + 0.07, yBase + v.y0 - 0.14, 0.14, hgt + 0.28, d, trimM, out);
      put(wd.u, yBase + v.y1, wd.w + 0.28, 0.14, d, trimM, out);
      put(wd.u, yBase + v.y0 - 0.16, wd.w + 0.36, 0.12, d + 0.1, trimM, out);
    }
  }


  // ================= ROOM DECOR + ANISA'S STICKERS AS FRAMED PICTURES =================
  const STICKER_ASPECT = {
    afk: 384 / 310, christmas: 334 / 384, creeper_lets: 261 / 384, faaa: 262 / 384, face_hat: 384 / 304,
    ghast_careful: 1, hello: 310 / 384, herobrine_study: 384 / 311, kaboom: 378 / 384, omg: 372 / 384,
    peak: 269 / 384, proud: 287 / 384, science: 384 / 370, skeleton_drink: 297 / 384, skelly_lol: 298 / 384,
    slime_santa: 325 / 384, slime_yum: 373 / 384, wait_for_me: 305 / 384, what_da: 354 / 384,
    what_did_you_say: 216 / 384, wither_sword: 384 / 304, zombie_best: 336 / 384
  };
  const ROOM_STICKERS = {
    wither: ['wither_sword', 'afk', 'skeleton_drink'],
    herobrine: ['herobrine_study', 'proud'],
    ghast: ['ghast_careful'],
    creeper: ['creeper_lets', 'kaboom'],
    zombie: ['zombie_best'],
    slime: ['slime_yum', 'slime_santa', 'face_hat'],
    skeleton: ['skelly_lol', 'hello', 'what_da'],
    enderman: ['faaa', 'peak'],
    pigman: ['wait_for_me', 'what_did_you_say', 'science']
  };
  function ownSticker(def, i) { const l = [...(ROOM_STICKERS[def.id] || []), 'christmas']; return l[i % l.length]; }
  const stickerTexCache = new Map();
  const stickerLoader = new THREE.TextureLoader();
  function getStickerTex(name) {
    if (stickerTexCache.has(name)) return stickerTexCache.get(name);
    const tex = stickerLoader.load('stickers/' + name + '.png');
    tex.colorSpace = THREE.SRGBColorSpace;
    // mipmaps keep the hand-drawn lines smooth when the picture is small on screen; full res up close
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 4;
    stickerTexCache.set(name, tex);
    return tex;
  }
  const stickerPlaneMats = new Map();
  function stickerMat(name) {
    if (!stickerPlaneMats.has(name)) {
      stickerPlaneMats.set(name, new THREE.MeshBasicMaterial({ map: getStickerTex(name), transparent: true, alphaTest: 0.04, side: THREE.DoubleSide }));
    }
    return stickerPlaneMats.get(name);
  }
  const BACKING_MAT = new THREE.MeshBasicMaterial({ color: 0xfff8e6, side: THREE.DoubleSide });

  // Wall frame helpers: wall is 'left' | 'right' | 'back' | 'front'. u = position along the wall.
  function wallFace(def, wall) {
    const hw = def.w / 2, hd = def.d / 2, wt = 0.55;
    if (wall === 'left') return { alongX: false, inner: -hw + wt, dir: 1, faceYaw: Math.PI / 2 };
    if (wall === 'right') return { alongX: false, inner: hw - wt, dir: -1, faceYaw: -Math.PI / 2 };
    if (wall === 'back') return { alongX: true, inner: -hd + wt, dir: 1, faceYaw: 0 };
    return { alongX: true, inner: hd - wt, dir: -1, faceYaw: Math.PI };
  }
  // a flat box on a wall: off = distance from inner wall face, du = shift along wall
  function wallBox(g, def, wall, u, y0, du, off, thick, sy, len, m) {
    const f = wallFace(def, wall);
    const n = f.inner + f.dir * (off + thick / 2);
    if (f.alongX) return addHouseBox(g, def, u + du, y0, n, len, sy, thick, m);
    return addHouseBox(g, def, n, y0, u + du, thick, sy, len, m);
  }
  function wallPlane(g, def, wall, u, y, du, off, w, h, m) {
    const f = wallFace(def, wall);
    const n = f.inner + f.dir * off;
    if (f.alongX) return addLocalPlane(g, def, u + du, y, n, w, h, m, f.faceYaw);
    return addLocalPlane(g, def, n, y, u + du, w, h, m, f.faceYaw);
  }

  // Framed sticker: wooden frame, light backing, sticker with its own aspect ratio.
  function addStickerFrame(g, def, wall, u, cy, name, h, frameHex) {
    const asp = STICKER_ASPECT[name] || 1;
    const w = h * asp;
    const frameM = mat(frameHex || 0x6b4a2b);
    const b = 0.12;
    // backing board (light) slightly bigger than the sticker
    wallBox(g, def, wall, u, cy - h / 2 - 0.05, 0, 0.05, 0.04, h + 0.1, w + 0.1, mat(0xfff8e6));
    wallPlane(g, def, wall, u, cy, 0, 0.095, w + 0.1, h + 0.1, BACKING_MAT);
    const pic = wallPlane(g, def, wall, u, cy, 0, 0.105, w, h, stickerMat(name));
    pic.userData.sticker = name;
    // frame bars
    wallBox(g, def, wall, u, cy - h / 2 - b - 0.05, -(w / 2 + b / 2 + 0.05), 0.05, 0.09, h + 2 * b + 0.1, b, frameM);
    wallBox(g, def, wall, u, cy - h / 2 - b - 0.05, (w / 2 + b / 2 + 0.05), 0.05, 0.09, h + 2 * b + 0.1, b, frameM);
    wallBox(g, def, wall, u, cy + h / 2 + 0.05, 0, 0.05, 0.09, b, w + 0.1, frameM);
    wallBox(g, def, wall, u, cy - h / 2 - b - 0.05, 0, 0.05, 0.09, b, w + 0.1, frameM);
    return w;
  }

  // Curtains on both sides of a window + curtain rod
  function addCurtains(g, def, wall, u, yBase, col) {
    const v = winVertical(def, def.floorH);
    const big = !!def.isGhastHouse;
    const ww = big ? 2.6 : 1.7;
    const hgt = v.y1 - v.y0;
    const cm = mat(col);
    const cw = big ? 0.5 : 0.34;
    for (const s of [-1, 1]) {
      wallBox(g, def, wall, u, yBase + v.y0 - 0.25, s * (ww / 2 + cw / 2 - 0.05), 0.004, 0.035, hgt + 0.45, cw, cm);
      wallBox(g, def, wall, u, yBase + v.y0 + hgt * 0.35, s * (ww / 2 + cw / 2 - 0.05), 0.04, 0.02, 0.12, cw + 0.04, mat(0xf2c94c));
    }
    wallBox(g, def, wall, u, yBase + v.y1 + 0.2, 0, 0.004, 0.045, 0.08, ww + 2 * cw + 0.2, mat(0x5c3a1d));
  }

  // ---------- furniture pieces (floor items, lx/lz local) ----------
  const BOOK_COLS = [0xd94f4f, 0x4f7fd9, 0xe0c040, 0x3f9a34, 0x9c36b5, 0xf08c2e];
  function addBookshelf(g, def, lx, yBase, lz, k, axis, woodHex = 0x8e5c2e) {
    // axis 'x': shelf faces +-Z (wide along x). axis 'z': wide along z
    const Wd = 1.9 * k, D = 0.6 * k, H = 2.1 * k;
    const sx = axis === 'x' ? Wd : D, sz = axis === 'x' ? D : Wd;
    addHouseBox(g, def, lx, yBase, lz, sx, H, sz, mat(woodHex));
    for (let row = 0; row < 2; row++) {
      const y = yBase + (0.25 + row * 0.95) * k;
      for (let i = 0; i < 5; i++) {
        const off = (-0.72 + i * 0.34) * k;
        const bh = (0.55 + ((i + row) % 3) * 0.08) * k;
        const bm = mat(BOOK_COLS[(i + row * 2) % BOOK_COLS.length]);
        if (axis === 'x') addHouseBox(g, def, lx + off, y, lz, 0.24 * k, bh, D + 0.04, bm);
        else addHouseBox(g, def, lx, y, lz + off, D + 0.04, bh, 0.24 * k, bm);
      }
      // shelf board in front
    }
    addHouseBox(g, def, lx, yBase + 1.12 * k, lz, sx + 0.02, 0.08 * k, sz + 0.02, mat(0x5c3a1d));
  }
  function addWardrobe(g, def, lx, yBase, lz, k, axis, col = 0x7a4b26) {
    const Wd = 1.7 * k, D = 0.9 * k, H = 2.6 * k;
    const sx = axis === 'x' ? Wd : D, sz = axis === 'x' ? D : Wd;
    addHouseBox(g, def, lx, yBase, lz, sx, H, sz, mat(col));
    addHouseBox(g, def, lx, yBase + H - 0.12 * k, lz, sx + 0.12, 0.12 * k, sz + 0.12, mat(0x5c3a1d));
    const line = mat(0x3e2614);
    if (axis === 'x') {
      addHouseBox(g, def, lx, yBase + 0.2 * k, lz + D / 2 + 0.01, 0.04, H - 0.4 * k, 0.03, line);
      for (const s of [-1, 1]) addHouseBox(g, def, lx + s * 0.14 * k, yBase + H * 0.5, lz + D / 2 + 0.03, 0.07, 0.22 * k, 0.06, mat(0xf2c94c));
    } else {
      addHouseBox(g, def, lx + D / 2 + 0.01, yBase + 0.2 * k, lz, 0.03, H - 0.4 * k, 0.04, line);
      for (const s of [-1, 1]) addHouseBox(g, def, lx + D / 2 + 0.03, yBase + H * 0.5, lz + s * 0.14 * k, 0.06, 0.22 * k, 0.07, mat(0xf2c94c));
    }
  }
  function addChest(g, def, lx, yBase, lz, k, col = 0x9a6532) {
    addHouseBox(g, def, lx, yBase, lz, 1.2 * k, 0.62 * k, 0.75 * k, mat(col));
    addHouseBox(g, def, lx, yBase + 0.62 * k, lz, 1.24 * k, 0.22 * k, 0.79 * k, mat(0x7a4b26));
    addHouseBox(g, def, lx, yBase + 0.48 * k, lz + 0.4 * k, 0.18 * k, 0.24 * k, 0.05, mat(0xb8bcc4));
  }
  function addDesk(g, def, lx, yBase, lz, k, axis) {
    const Wd = 2.0 * k, D = 0.9 * k;
    const sx = axis === 'x' ? Wd : D, sz = axis === 'x' ? D : Wd;
    const wood = mat(0x9a6532);
    addHouseBox(g, def, lx, yBase + 0.86 * k, lz, sx, 0.1 * k, sz, wood);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const px = axis === 'x' ? lx + a * (Wd / 2 - 0.1 * k) : lx + b * (D / 2 - 0.1 * k);
      const pz = axis === 'x' ? lz + b * (D / 2 - 0.1 * k) : lz + a * (Wd / 2 - 0.1 * k);
      addHouseBox(g, def, px, yBase, pz, 0.12 * k, 0.86 * k, 0.12 * k, mat(0x6b4423));
    }
    return yBase + 0.96 * k;
  }
  function addDeskLamp(g, def, lx, y, lz, k, winM) {
    addHouseBox(g, def, lx, y, lz, 0.22 * k, 0.05, 0.22 * k, mat(0x333740));
    addHouseBox(g, def, lx, y + 0.05, lz, 0.06, 0.42 * k, 0.06, mat(0x333740));
    addHouseBox(g, def, lx, y + 0.44 * k, lz, 0.36 * k, 0.22 * k, 0.36 * k, winM);
  }
  function addPlantPot(g, def, lx, yBase, lz, k, leaf = 0x3f9a34, pot = 0xb5651d) {
    addHouseBox(g, def, lx, yBase, lz, 0.5 * k, 0.45 * k, 0.5 * k, mat(pot));
    addHouseBox(g, def, lx, yBase + 0.45 * k, lz, 0.8 * k, 0.55 * k, 0.8 * k, mat(leaf));
    addHouseBox(g, def, lx + 0.1 * k, yBase + 1.0 * k, lz - 0.05 * k, 0.45 * k, 0.35 * k, 0.45 * k, mat(leaf));
  }
  function addRugBorder(g, def, lx, y, lz, sx, sz, col) {
    addHouseBox(g, def, lx, y, lz, sx, 0.025, sz, mat(col));
  }

  // pixel poster from a small string map
  function makePixelTex(rows, pal) {
    const h = rows.length, w = rows[0].length, S = 16;
    const cv = document.createElement('canvas'); cv.width = w * S; cv.height = h * S;
    const c = cv.getContext('2d');
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (pal[ch]) { c.fillStyle = pal[ch]; c.fillRect(x * S, y * S, S, S); } }));
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    return t;
  }
  let eyePosterTex = null, tntTex = null;
  function getEyePosterTex() {
    if (eyePosterTex) return eyePosterTex;
    eyePosterTex = makePixelTex([
      'KKKKKKKKKKKK',
      'KSSSSSSSSSSK',
      'KSSSSSSSSSSK',
      'KSSSSSSSSSSK',
      'KSWWSSSSWWSK',
      'KSWWSSSSWWSK',
      'KSSSSSSSSSSK',
      'KSSSSSSSSSSK',
      'KSSSSSSSSSSK',
      'KSSSSSSSSSSK',
      'KKKKKKKKKKKK'
    ], { K: '#1b1b22', S: '#b98a62', W: '#ffffff' });
    return eyePosterTex;
  }
  function getTntTex() {
    if (tntTex) return tntTex;
    tntTex = makePixelTex([
      'RRDRRDRR',
      'RRRRRRDR',
      'WWWWWWWW',
      'WTWTTWTW',
      'WTWTWTTW',
      'WWWWWWWW',
      'DRRRRDRR',
      'RRDRRRRD'
    ], { R: '#c8322a', D: '#8e1f1a', W: '#efe6d2', T: '#1a1a1a' });
    return tntTex;
  }

  // wall-mounted item: a flat pixel poster
  function addPoster(g, def, wall, u, cy, w, h, tex, frameHex) {
    wallBox(g, def, wall, u, cy - h / 2 - 0.08, 0, 0.01, 0.07, h + 0.16, w + 0.16, mat(frameHex || 0x3a2a1c));
    wallPlane(g, def, wall, u, cy, 0, 0.09, w, h, new THREE.MeshBasicMaterial({ map: tex }));
  }

  // ---------- BEDROOM DECOR ----------
  function decorateBedroom(g, def, yBase, winM) {
    const th = ROOM_THEME[def.id] || ROOM_THEME.skeleton;
    const hw = def.w / 2, hd = def.d / 2, wt = 0.55;
    const big = !!def.isGhastHouse;
    const k = big ? 1.7 : 1.0;
    const id = def.id;
    const leftIn = -hw + wt, rightIn = hw - wt, backIn = -hd + wt, frontIn = hd - wt;
    const side = big ? 3.9 : 2.45;       // left/right window positions (z)
    const backU = big ? 4.3 : 2.55;      // back/front window positions (x)
    const stick = ROOM_STICKERS[id] || [];
    const picH = big ? 2.0 : 1.35;
    const frameHex = th.frame;

    // Curtains: bedroom window on the left wall (front one) and the back-right window
    const curtainCol = { creeper: 0x1f6b1a, zombie: 0x3b3f8f, skeleton: 0x8a857c, slime: 0x2b7a24, wither: 0x6e2323,
      enderman: 0x9c36b5, pigman: 0xf0c435, ghast: 0xd6dde8, herobrine: 0x1d4ed8 }[id] || 0x8a4b2a;
    addCurtains(g, def, 'left', -side, yBase, curtainCol);
    addCurtains(g, def, 'right', side, yBase, curtainCol);
    addCurtains(g, def, 'back', backU, yBase, curtainCol);

    // Stickers of this character, framed on the walls
    if (stick[0]) addStickerFrame(g, def, 'back', 0.1 * k, yBase + (big ? 3.5 : 2.55), stick[0], picH, frameHex);
    if (stick[1]) addStickerFrame(g, def, 'right', -0.2, yBase + (big ? 3.6 : 2.6), stick[1], picH, frameHex);
    if (stick[2]) addStickerFrame(g, def, 'front', backU, yBase + (big ? 3.6 : 2.6), stick[2], picH * 0.9, frameHex);

    // Bookshelf against the front wall, left of the bedroom door
    addBookshelf(g, def, -(big ? 4.6 : 2.9), yBase, frontIn - 0.32 * k, k, 'x', id === 'ghast' ? 0x9a6a45 : 0x8e5c2e);
    // Wardrobe against the right wall, toward the back (clear of the stairwell hole at the front-right)
    addWardrobe(g, def, rightIn - 0.48 * k, yBase, -(big ? 5.6 : 3.55) + 0.0, k, 'z', id === 'ghast' ? 0x8fb8e8 : id === 'wither' ? 0x23232a : 0x7a4b26);
    // Chest near the front-left corner
    addChest(g, def, leftIn + 0.7 * k, yBase, frontIn - 2.0 * k, k, id === 'ghast' ? 0xc98a5a : 0x9a6532);

    // Desk with items against the right wall (middle), with a chair
    const deskLz = big ? 4.6 : 2.9;
    const deskLx = rightIn - 0.5 * k;
    const top = addDesk(g, def, deskLx, yBase, deskLz, k, 'z');
    addHouseBox(g, def, deskLx - 0.1 * k, top, deskLz - 0.45 * k, 0.5 * k, 0.08 * k, 0.4 * k, mat(0xf7f1dc)); // paper
    addHouseBox(g, def, deskLx + 0.05 * k, top, deskLz + 0.1 * k, 0.3 * k, 0.22 * k, 0.24 * k, mat(BOOK_COLS[1])); // book
    addDeskLamp(g, def, deskLx + 0.1 * k, top, deskLz + 0.6 * k, k, winM);
    addHouseBox(g, def, deskLx - 1.0 * k, yBase, deskLz, 0.55 * k, 0.5 * k, 0.55 * k, mat(0x6b4423)); // chair
    addHouseBox(g, def, deskLx - 1.22 * k, yBase + 0.5 * k, deskLz, 0.1 * k, 0.6 * k, 0.55 * k, mat(0x6b4423));

    // Extra rug border under the existing rug
    // Themed props
    const propLx = leftIn + 1.0 * k, propLz = frontIn - 1.0 * k; // existing decor spot (front-left)
    if (id === 'creeper') {
      // TNT block beside the old decor
      const tnt = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ map: getTntTex() }));
      const p = localToWorld(def, propLx + 1.9, propLz - 0.2);
      tnt.scale.set(0.95, 0.95, 0.95); tnt.position.set(p.x, yBase + 0.475, p.z); tnt.rotation.y = def.yaw;
      tnt.userData.noMerge = true; g.add(tnt);
      const tnt2 = tnt.clone(); tnt2.scale.set(0.7, 0.7, 0.7); const p2 = localToWorld(def, propLx + 1.9, propLz - 0.2);
      tnt2.position.set(p2.x, yBase + 0.95 + 0.35, p2.z); g.add(tnt2);
    } else if (id === 'wither') {
      // wither rose in a pot
      addHouseBox(g, def, propLx + 1.4, yBase, propLz + 0.2, 0.45, 0.4, 0.45, mat(0x2a2a30));
      addHouseBox(g, def, propLx + 1.4, yBase + 0.4, propLz + 0.2, 0.08, 0.55, 0.08, mat(0x1d2b1d));
      addHouseBox(g, def, propLx + 1.4, yBase + 0.9, propLz + 0.2, 0.42, 0.3, 0.42, mat(0x141418));
      addHouseBox(g, def, propLx + 1.4, yBase + 1.2, propLz + 0.2, 0.22, 0.12, 0.22, mat(0x2c2c33));
      // stone sword mounted on the back wall (between the windows)
      const sw = 0.0;
      wallBox(g, def, 'back', sw + 1.35, yBase + 1.55, 0, 0.06, 0.08, 1.25, 0.2, mat(0x8a8f99));
      wallBox(g, def, 'back', sw + 1.35, yBase + 2.8, 0, 0.06, 0.08, 0.22, 0.1, mat(0x9aa0aa));
      wallBox(g, def, 'back', sw + 1.35, yBase + 1.42, 0, 0.06, 0.1, 0.12, 0.7, mat(0x4a3520));
      wallBox(g, def, 'back', sw + 1.35, yBase + 0.95, 0, 0.06, 0.08, 0.47, 0.16, mat(0x5c3a1d));
    } else if (id === 'herobrine') {
      // glowing-eye poster on the right wall, diamond pickaxe on the back wall
      addPoster(g, def, 'right', -2.2, yBase + 2.55, 1.3, 1.2, getEyePosterTex(), 0xf2c94c);
      const dia = mat(0x3fe0d8, { emissive: 0x1aa8a0, emissiveIntensity: 0.35 });
      const bx = -1.25;
      wallBox(g, def, 'back', bx, yBase + 1.2, 0, 0.06, 0.08, 1.5, 0.14, mat(0x8e5c2e)); // handle
      wallBox(g, def, 'back', bx, yBase + 2.62, 0, 0.06, 0.1, 0.2, 1.3, dia); // head
      wallBox(g, def, 'back', bx - 0.62, yBase + 2.3, 0, 0.06, 0.1, 0.34, 0.2, dia);
      wallBox(g, def, 'back', bx + 0.62, yBase + 2.3, 0, 0.06, 0.1, 0.34, 0.2, dia);
    } else if (id === 'ghast') {
      // big soft white bed: extra pillows + fluffy blanket already white; add cushions and a white lamp
      const bedLx = -hw + wt + (2.4 * k) / 2 + 0.3;
      const bedLz = -hd + wt + (3.4 * k) / 2 + 0.2;
      addHouseBox(g, def, bedLx - 0.55 * k, yBase + 0.92 * k, bedLz - 3.4 * k * 0.36, 0.8 * k, 0.32 * k, 0.5 * k, mat(0xffffff));
      addHouseBox(g, def, bedLx + 0.55 * k, yBase + 0.92 * k, bedLz - 3.4 * k * 0.36, 0.8 * k, 0.32 * k, 0.5 * k, mat(0xf1f4fa));
      addHouseBox(g, def, bedLx, yBase + 0.82 * k, bedLz + 3.4 * k * 0.3, 2.0 * k, 0.3 * k, 0.7 * k, mat(0xffffff)); // folded blanket
      addPlantPot(g, def, rightIn - 1.0 * k, yBase, backIn + 0.9 * k, k * 0.9, 0xdfe6f0, 0xffffff);
    } else if (id === 'enderman') {
      // ender pearls in a bowl + flower pot
      addHouseBox(g, def, propLx + 1.8, yBase, propLz, 0.9, 0.3, 0.9, mat(0x3a2a1c));
      for (const [dx, dz] of [[-0.18, -0.1], [0.18, 0.05], [0.0, 0.22]]) {
        addHouseBox(g, def, propLx + 1.8 + dx, yBase + 0.3, propLz + dz, 0.28, 0.28, 0.28, mat(0x1f8f7a, { emissive: 0x2fd6b0, emissiveIntensity: 0.6 }));
      }
      addPlantPot(g, def, rightIn - 1.0, yBase, backIn + 0.9, 1.0, 0x9c36b5, 0xb5651d);
    } else if (id === 'zombie') {
      // carrot / potato plant in a planter
      addHouseBox(g, def, propLx + 1.9, yBase, propLz, 1.3, 0.5, 0.9, mat(0x6b4423));
      addHouseBox(g, def, propLx + 1.9, yBase + 0.5, propLz, 1.2, 0.1, 0.8, mat(0x4a3018));
      for (let i = 0; i < 3; i++) {
        const px = propLx + 1.55 + i * 0.35;
        addHouseBox(g, def, px, yBase + 0.6, propLz, 0.08, 0.35, 0.08, mat(0x3f9a34));
        addHouseBox(g, def, px, yBase + 0.9, propLz, 0.3, 0.3, 0.3, mat(0x4caf3a));
        addHouseBox(g, def, px, yBase + 0.52, propLz + 0.25, 0.16, 0.12, 0.16, mat(i === 1 ? 0xd9b36c : 0xf08c2e));
      }
    } else if (id === 'slime') {
      // green jelly blocks (bouncy)
      const jelly = mat(0x6fdc5a, { transparent: true, opacity: 0.7 });
      addHouseBox(g, def, propLx + 2.0, yBase, propLz - 0.1, 0.9, 0.9, 0.9, jelly).userData.noMerge = true;
      addHouseBox(g, def, propLx + 2.0, yBase + 0.9, propLz - 0.1, 0.6, 0.6, 0.6, jelly).userData.noMerge = true;
      addHouseBox(g, def, propLx + 2.9, yBase, propLz + 0.3, 0.55, 0.55, 0.55, jelly).userData.noMerge = true;
    } else if (id === 'skeleton') {
      // bow rack on the right wall + bones on the floor
      const bu = -2.3;
      wallBox(g, def, 'right', bu, yBase + 1.3, 0, 0.06, 0.08, 1.6, 0.12, mat(0x8e5c2e));
      wallBox(g, def, 'right', bu + 0.18, yBase + 1.55, 0, 0.06, 0.06, 1.1, 0.05, mat(0xf1efe8));
      wallBox(g, def, 'right', bu - 0.25, yBase + 2.05, 0, 0.06, 0.08, 0.12, 0.6, mat(0x8e5c2e));
      wallBox(g, def, 'right', bu - 0.25, yBase + 1.3, 0, 0.06, 0.08, 0.12, 0.6, mat(0x8e5c2e));
      for (let i = 0; i < 3; i++) {
        const b = addHouseBox(g, def, leftIn + 1.2 + i * 0.5, yBase + 0.05, frontIn - 2.6 + (i % 2) * 0.3, 0.7, 0.1, 0.12, mat(0xf1efe8));
        b.rotation.y = i * 0.6;
      }
    } else if (id === 'pigman') {
      addHouseBox(g, def, propLx + 1.9, yBase, propLz, 0.8, 0.8, 0.8, mat(0xf0c435, { emissive: 0x8a6a10, emissiveIntensity: 0.25 }));
      addPlantPot(g, def, rightIn - 1.0, yBase, backIn + 0.9, 1.0, 0x8a3b2a, 0x591e24);
    }
    // small plant for everyone else near the back-right corner
    if (!['ghast', 'enderman', 'pigman'].includes(id)) addPlantPot(g, def, rightIn - 0.9 * k, yBase, backIn + 0.8 * k, 0.8 * k, id === 'wither' ? 0x2b3a2b : 0x3f9a34);
  }

  // ---------- OTHER ROOMS ----------
  function decorateGroundFloor(g, def) {
    const hw = def.w / 2, hd = def.d / 2, wt = 0.55;
    const big = !!def.isGhastHouse;
    const k = big ? 1.6 : 1.0;
    const idx = HOUSE_DEFS.findIndex(d => d.id === def.id);
    const generic = [...(ROOM_STICKERS[def.id] || []), 'christmas'];
    const a = generic[idx % generic.length];
    const b = generic[(idx + 1) % generic.length];
    const c = generic[(idx + 2) % generic.length];
    const picH = big ? 1.9 : 1.25;
    // Living room (front-left): stickers on the left wall above the sofa and on the front wall
    addStickerFrame(g, def, 'left', big ? 4.6 : 2.9, big ? 3.9 : 2.75, a, picH, 0x6b4a2b);
    addStickerFrame(g, def, 'front', -(def.doorW / 2) - (big ? 4.6 : 3.3), big ? 3.9 : 2.9, b, picH * 0.9, 0x6b4a2b);
    // Hallway near the stairs (right wall, front part): one more generic sticker
    addStickerFrame(g, def, 'right', big ? 5.6 : 3.6, big ? 3.8 : 2.7, c, picH * 0.9, 0x6b4a2b);
    // Living room extras: cushions on sofa, small lamp, plant already there
    const leftIn = -hw + wt;
    const sofaLz = big ? 4.6 : 2.9, sofaLx = leftIn + 0.55 * k;
    addHouseBox(g, def, sofaLx, 0.5 * k, sofaLz - 0.8 * k, 0.7 * k, 0.25 * k, 0.6 * k, mat(0xffe066));
    addHouseBox(g, def, sofaLx, 0.5 * k, sofaLz + 0.8 * k, 0.7 * k, 0.25 * k, 0.6 * k, mat(def.trimCol));
    addHouseBox(g, def, leftIn + 0.5 * k, 0, sofaLz + 2.2 * k, 0.4 * k, 1.4 * k, 0.4 * k, mat(0x5c3a1d));
    addHouseBox(g, def, leftIn + 0.5 * k, 1.4 * k, sofaLz + 2.2 * k, 0.6 * k, 0.45 * k, 0.6 * k, mat(0xffe7a8, { emissive: 0xffc966, emissiveIntensity: 0.5 }));
    // Kitchen (back-left): wall shelf with pots on the back wall, fruit bowl on the dining table
    const backIn = -hd + wt;
    wallBox(g, def, 'back', 0.0, 2.0, 0, 0.02, 0.45, 0.08, big ? 3.0 : 2.0, mat(0x8e5c2e));
    for (let i = 0; i < 3; i++) wallBox(g, def, 'back', (i - 1) * 0.6 * k, 2.08, 0, 0.06, 0.34, 0.34 * k, 0.34 * k, mat([0xd94f4f, 0x4f7fd9, 0xe0c040][i]));
    const tabLx = -hw + wt + 2.4, tabLz = 0.6;
    addHouseBox(g, def, tabLx, 0.92, tabLz, 0.6, 0.1, 0.6, mat(0xf4f6f8));
    addHouseBox(g, def, tabLx - 0.12, 1.02, tabLz, 0.2, 0.2, 0.2, mat(0xe63946));
    addHouseBox(g, def, tabLx + 0.14, 1.02, tabLz + 0.08, 0.2, 0.2, 0.2, mat(0x8bc34a));
    // Curtains on the living-room window (left wall, front)
    addCurtains(g, def, 'left', big ? 3.9 : 2.45, 0, def.rugCol);
    // Small bathroom (2-floor houses): towel + soap
    if (def.floors === 2) {
      const cx = big ? 1.8 : 1.32;
      wallBox(g, def, 'back', cx + 2.0 * k, 1.2 * k, 0, 0.03, 0.06, 0.8 * k, 0.5 * k, mat(0x74c0fc));
      wallBox(g, def, 'back', cx + 2.0 * k, 1.95 * k, 0, 0.03, 0.08, 0.06, 0.7 * k, mat(0xb0b8c0));
    }
  }

  function decorateBathroom(g, def, yBase) {
    const hw = def.w / 2, hd = def.d / 2, wt = 0.55;
    const big = !!def.isGhastHouse;
    const k = big ? 1.6 : 1.0;
    const leftIn = -hw + wt;
    // towels on the back wall, bath mat, soap
    wallBox(g, def, 'back', leftIn + 3.0 * k, yBase + 1.3 * k, 0, 0.03, 0.06, 0.9 * k, 0.55 * k, mat(def.bedCol));
    wallBox(g, def, 'back', leftIn + 3.7 * k, yBase + 1.3 * k, 0, 0.03, 0.06, 0.9 * k, 0.55 * k, mat(0xffffff));
    addHouseBox(g, def, leftIn + 2.0 * k, yBase + 0.02, -hd + wt + 2.2 * k, 1.6 * k, 0.03, 0.9 * k, mat(def.rugCol));
    addPlantPot(g, def, leftIn + 0.6 * k, yBase, hd - wt - 0.7 * k, 0.8 * k);
    // a fun sticker in the bathroom hallway side (right wall)
    const idx = HOUSE_DEFS.findIndex(d => d.id === def.id);
    const generic = [...(ROOM_STICKERS[def.id] || []), 'christmas'];
    addStickerFrame(g, def, 'right', big ? -5.6 : -3.6, yBase + (big ? 3.8 : 2.7), generic[(idx + 3) % generic.length], big ? 1.7 : 1.15, 0x6b4a2b);
  }


  // ---------- extra wall decor so every wall has something ----------
  function addWallShelf(g, def, wall, u, y, len, items) {
    wallBox(g, def, wall, u, y, 0, 0.02, 0.42, 0.08, len, mat(0x8e5c2e));
    (items || [0xd94f4f, 0x4f7fd9, 0xe0c040]).forEach((c, i, arr) => {
      const du = (i - (arr.length - 1) / 2) * (len / arr.length);
      wallBox(g, def, wall, u, y + 0.08, du, 0.06, 0.3, 0.32, 0.3, mat(c));
    });
  }
  let clockTex = null;
  function getClockTex() {
    if (clockTex) return clockTex;
    clockTex = makePixelTex([
      '..KKKK..',
      '.KWWWWK.',
      'KWWWKWWK',
      'KWWWKWWK',
      'KWWWKKWK',
      'KWWWWWWK',
      '.KWWWWK.',
      '..KKKK..'
    ], { K: '#2b2b33', W: '#fffbe8' });
    return clockTex;
  }
  function addClock(g, def, wall, u, y) {
    wallPlane(g, def, wall, u, y, 0, 0.075, 0.7, 0.7, new THREE.MeshBasicMaterial({ map: getClockTex(), transparent: true, alphaTest: 0.1 }));
  }
  function addBanner(g, def, wall, u, y, col, h = 1.1) {
    wallBox(g, def, wall, u, y + h / 2, 0, 0.06, 0.06, 0.07, 1.0, mat(0x5c3a1d));
    wallBox(g, def, wall, u, y - h / 2, 0, 0.06, 0.05, h, 0.8, mat(col));
    wallBox(g, def, wall, u, y - h / 2 + 0.12, 0, 0.12, 0.02, 0.14, 0.5, mat(0xf2c94c));
  }
  function addFloorLamp(g, def, lx, yBase, lz, k, winM) {
    addHouseBox(g, def, lx, yBase, lz, 0.45 * k, 0.08, 0.45 * k, mat(0x3a2a1c));
    addHouseBox(g, def, lx, yBase + 0.08, lz, 0.09, 1.5 * k, 0.09, mat(0x3a2a1d));
    addHouseBox(g, def, lx, yBase + 1.5 * k, lz, 0.6 * k, 0.45 * k, 0.6 * k, winM);
  }

  function decorateBedroomMore(g, def, yBase, winM) {
    const th = ROOM_THEME[def.id] || ROOM_THEME.skeleton;
    const hw = def.w / 2, hd = def.d / 2, wt = 0.55;
    const big = !!def.isGhastHouse;
    const k = big ? 1.7 : 1.0;
    const id = def.id;
    const side = big ? 3.9 : 2.45;
    const backU = big ? 4.3 : 2.55;
    const hi = yBase + (big ? 4.6 : 3.35); // high on the wall, above windows/frames
    // LEFT wall: shelf low near the back window side? keep high banner between windows, and a shelf
    addBanner(g, def, 'left', -0.1, yBase + (big ? 4.7 : 3.45), th.accent === 0xffffff ? def.rugCol : th.accent, big ? 0.9 : 0.7);
    // BACK wall: clock high between windows (stickers are centered lower) + shelf
    addClock(g, def, 'back', big ? 0.0 : 0.0, yBase + (big ? 5.0 : 3.62));
    // RIGHT wall: banner high, shelf
    addBanner(g, def, 'right', big ? 0.2 : 0.25, yBase + (big ? 5.0 : 3.55), def.rugCol, big ? 0.8 : 0.55);
    // FRONT wall: clock / shelf above the door sides
    addClock(g, def, 'front', -(big ? 4.6 : 2.9), yBase + (big ? 4.9 : 3.5));
    addWallShelf(g, def, 'front', big ? 4.6 : 2.9, yBase + (big ? 3.2 : 2.75), big ? 2.2 : 1.5, [0xe0c040, 0xd94f4f, 0x4f7fd9]);
    // floor lamp in the back-right corner area (not ghast corner plant)
    addFloorLamp(g, def, hw - wt - 0.8 * k, yBase, -hd + wt + 2.3 * k, k * 0.9, winM);
    // little rug in front of the wardrobe side
    addHouseBox(g, def, 0.2, yBase + 0.012, hd - wt - 1.6 * k, 1.6 * k, 0.02, 1.0 * k, mat(th.accent));
    void side; void backU; void hi; void id;
  }

  function decorateGroundMore(g, def) {
    const hw = def.w / 2, hd = def.d / 2, wt = 0.55;
    const big = !!def.isGhastHouse;
    const k = big ? 1.6 : 1.0;
    // kitchen wall: clock high on back wall right part, shelf already
    addClock(g, def, 'back', big ? 2.2 : 1.2, big ? 4.6 : 3.35);
    // right wall near stairs: banner
    addBanner(g, def, 'right', big ? -1.0 : -0.6, big ? 4.4 : 3.3, def.bedCol, big ? 1.0 : 0.7);
    // front wall right of door: shelf
    addWallShelf(g, def, 'front', def.doorW / 2 + (big ? 2.6 : 1.9), big ? 4.2 : 3.25, big ? 2.0 : 1.3);
    // living room: floor lamp already added; add a small side table with plant near sofa
    addPlantPot(g, def, -hw + wt + 0.6 * k, 0, (big ? 4.6 : 2.9) - 2.3 * k, 0.8 * k);
  }

  function decorateBathMore(g, def, yBase) {
    const big = !!def.isGhastHouse;
    addClock(g, def, 'left', big ? 3.2 : 2.2, yBase + (big ? 4.4 : 3.2));
    addBanner(g, def, 'front', big ? -4.3 : -2.55, yBase + (big ? 4.4 : 3.3), 0x74c0fc, big ? 0.9 : 0.6);
    addWallShelf(g, def, 'right', big ? 3.0 : 2.0, yBase + (big ? 3.0 : 2.2), big ? 1.8 : 1.2, [0xffffff, 0x74c0fc, 0xffe066]);
  }

  // ================= SIT / LIE DOWN =================
  // st.seats: { kind: 'sit'|'lie'|'toilet', x, z (village-local), y (seat top), face (village-local yaw), label }
  function seatWorldFromLocal(def, lx, lz) { return localToWorld(def, lx, lz); }
  function addSeat(def, lx, y, lz, kind, faceLocal, label) {
    if (!st.seats) st.seats = [];
    const p = seatWorldFromLocal(def, lx, lz);
    st.seats.push({ kind, x: p.x, z: p.z, y, face: faceLocal + def.yaw, label: label || kind, house: def.id });
  }
  function registerHouseSeats(def) {
    const hw = def.w / 2, hd = def.d / 2, wt = 0.55;
    const big = !!def.isGhastHouse;
    const k = big ? 1.6 : 1.0;
    const kb = big ? 1.7 : 1.0;
    // dining chairs (ground floor)
    const tabLx = -hw + wt + 2.4, tabLz = 0.6;
    addSeat(def, tabLx - 1.35, 0.55, tabLz, 'sit', Math.PI / 2, 'chair');
    addSeat(def, tabLx + 1.35, 0.55, tabLz, 'sit', -Math.PI / 2, 'chair');
    // sofa (living room, faces +X)
    const sofaLz = big ? 4.6 : 2.9, sofaLx = -hw + wt + 0.55 * k;
    addSeat(def, sofaLx, 0.5 * k, sofaLz - 0.6 * k, 'sit', Math.PI / 2, 'sofa');
    addSeat(def, sofaLx, 0.5 * k, sofaLz + 0.6 * k, 'sit', Math.PI / 2, 'sofa');
    // small bathroom toilet (2-floor houses), ground floor
    if (def.floors === 2) {
      const kk = big ? 1.5 : 0.9;
      const cx = big ? 1.8 : 1.32;
      const cz = -hd + wt + 0.9 * kk;
      addSeat(def, cx + 0.7 * kk, 0.58 * kk, cz + 0.2 * kk, 'toilet', 0, 'toilet');
    }
    // middle-floor bathroom toilet (3-floor houses)
    for (let fl = 1; fl < def.floors - 1; fl++) {
      const kb2 = big ? 1.6 : 1.0;
      const toLx = -hw + wt + 3.7 * kb2, toLz = -hd + wt + 0.75 * kb2;
      addSeat(def, toLx, fl * def.floorH + 0.63 * kb2, toLz + 0.25 * kb2, 'toilet', 0, 'toilet');
    }
    // bedroom
    const top = def.floors - 1;
    const yBase = top * def.floorH;
    const bedW = 2.4 * kb, bedL = 3.4 * kb;
    const bedLx = -hw + wt + bedW / 2 + 0.3;
    const bedLz = -hd + wt + bedL / 2 + 0.2;
    // lie: head toward headboard (-Z), so body lies along Z; player placed toward the foot
    const lie = { kind: 'lie', bedLx, bedLz, bedL, topY: yBase + 0.82 * kb };
    addSeat(def, bedLx, lie.topY, bedLz + bedL * 0.5 - 0.25, 'lie', 0, 'bed');
    st.seats[st.seats.length - 1].bed = { lx: bedLx, lz: bedLz, len: bedL, y: lie.topY, def };
    // desk chair faces +X toward desk
    const deskLz = big ? 4.6 : 2.9;
    const deskLx = hw - wt - 0.5 * kb;
    addSeat(def, deskLx - 1.0 * kb, yBase + 0.5 * kb, deskLz, 'sit', Math.PI / 2, 'chair');
  }

  const rest = { seat: null, since: 0, zzz: [], remote: new Map(), btnShown: '' };

  function nearestSeat() {
    if (!st.seats || !st.seats.length) return null;
    const px = PLX(), pz = PLZ();
    let best = null, bd = 1.45;
    for (const s of st.seats) {
      if (Math.abs(G.y - (s.y - 0.55)) > 1.6 && Math.abs(G.y - s.y) > 1.8) continue;
      const d = Math.hypot(px - s.x, pz - s.z);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }

  function sendRest(pose, s) {
    if (Coop && Coop.active && Coop.send) {
      try { Coop.send({ t: 'vrest', id: Coop.id, p: pose || '', x: s ? s.x : 0, z: s ? s.z : 0, y: s ? s.y : 0, f: s ? s.face : 0, top: s ? seatTopOf(s) : 0, fl: s ? restFloorOf(s) : 0 }); } catch (e) {}
    }
  }

  function startRest(s) {
    if (!s) return;
    rest.seat = s;
    rest.since = performance.now();
    // snap player onto the seat (village local -> world)
    let lx = s.x, lz = s.z;
    if (s.kind === 'lie' && s.bed) {
      // stand point near the foot; the lying body extends back toward the headboard
      lx = s.bed.lx; lz = s.bed.lz;
      const p = localToWorld(s.bed.def, lx, lz);
      lx = p.x; lz = p.z;
    }
    if (st.rot) { G.x = st.ox - lz; G.z = st.oz + lx; }
    else { G.x = lx + st.ox; G.z = lz + st.oz; }
    if (s.kind !== 'lie') G.y = Math.max(0, s.y - 0.55);
    G.vx = 0; G.vz = 0;
    const worldFace = s.face + (st.rot ? -Math.PI / 2 : 0);
    G.facing = worldFace;
    sendRest(s.kind, s);
  }
  function endRest() {
    if (!rest.seat) return;
    rest.seat = null;
    clearZzz();
    sendRest('', null);
  }

  function makeZzz() {
    if (rest.zzz.length) return;
    for (let i = 0; i < 3; i++) {
      const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
      const c = cv.getContext('2d');
      c.font = '900 ' + (30 + i * 8) + 'px system-ui, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 6; c.strokeStyle = '#1b2a4a'; c.strokeText('Z', 32, 34);
      c.fillStyle = '#bcdcff'; c.fillText('Z', 32, 34);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false }));
      sp.scale.set(0.5, 0.5, 1);
      sp.renderOrder = 20;
      sp.userData.noMerge = true;
      scene.add(sp);
      rest.zzz.push(sp);
    }
  }
  function clearZzz() {
    for (const s of rest.zzz) { scene.remove(s); if (s.material.map) s.material.map.dispose(); s.material.dispose(); }
    rest.zzz = [];
  }

  // ---- Sitting / lying poses (v55) -------------------------------------------------
  // Applied right before the WebGL draw (renderer.render wrapper), AFTER game.js animateCharacter()
  // and after every scene.onBeforeRender hook, and NOT restored afterwards: the next frame's
  // animation starts from the posed limbs, so when standing up we reset the limbs explicitly.
  const restPosed = new Map(); // mesh -> true while a rest pose is applied
  const _rv = new THREE.Vector3();

  function seatTopOf(s) {
    // registered y is close to the cushion top; small per-furniture correction
    if (!s) return 0.5;
    if (s.kind === 'lie') return s.bed ? s.bed.y : s.y;
    const lab = s.label || '';
    if (lab === 'chair' && s.house !== 'wither') return s.y;
    if (lab === 'chair') return s.y + 0.09;      // balcony armchair: cushion top
    if (lab === 'armchair') return s.y + 0.1;
    if (lab === 'sofa') return s.y + 0.06;
    if (lab === 'bench') return s.y + 0.05;
    if (s.kind === 'toilet') return s.y;
    return s.y;
  }

  function saveRestState(mesh) {
    const p = mesh.userData.parts || {};
    const limbs = [];
    for (const l of [...(p.legs || []), ...(p.arms || []), ...(p.tentacles || [])]) {
      limbs.push([l, l.rotation.x, l.rotation.y, l.rotation.z]);
      if (l.userData.knee) limbs.push([l.userData.knee, l.userData.knee.rotation.x, 0, 0]);
    }
    if (p.head && p.head !== mesh) limbs.push([p.head, p.head.rotation.x, p.head.rotation.y, p.head.rotation.z]);
    return { px: mesh.position.x, py: mesh.position.y, pz: mesh.position.z, rx: mesh.rotation.x, rz: mesh.rotation.z, sx: mesh.scale.x, sy: mesh.scale.y, sz: mesh.scale.z, limbs };
  }
  function resetRestMesh(mesh) {
    const st0 = mesh.userData._restSaved;
    if (!st0) return;
    mesh.position.set(st0.px, st0.py, st0.pz);
    mesh.rotation.x = st0.rx; mesh.rotation.z = st0.rz;
    mesh.scale.set(st0.sx, st0.sy, st0.sz);
    for (const [o, x, y, z] of st0.limbs) o.rotation.set(x, y, z);
    mesh.userData._restSaved = null;
    restPosed.delete(mesh);
  }

  // Lowest world-space point of the mesh (feet / body bottom), used to place the body exactly.
  function lowestY(mesh) {
    mesh.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(mesh);
    return bb.min.y;
  }

  // Sit: thighs forward (horizontal), knees bent so shins go down to the floor.
  // seatTop / floorY are world heights. rootY = world y of the mesh parent (playerRoot).
  function applySitPose(mesh, seatTop, floorY, rootY) {
    const p = mesh.userData.parts || {};
    const name = mesh.userData.name || '';
    const legs = p.legs || [], arms = p.arms || [], tent = p.tentacles || [];
    const sc = mesh.scale.y || 1;
    const seatLocal = (seatTop - rootY) / sc;   // seat height above the feet-origin, in mesh units
    const floorLocal = (floorY - rootY) / sc;
    mesh.rotation.x = 0; mesh.rotation.z = 0;

    if (name === 'Ghast') {
      applyGhastSitPose(mesh, seatTop, rootY, seatDepthFor(mesh));
      return;
    }
    if (!legs.length) {
      // Slime: squish down onto the seat like a jelly cushion
      mesh.scale.set(sc * 1.12, sc * 0.82, sc * 1.12);
      mesh.position.y = seatTop - rootY;
      return;
    }
    const hip = legs[0].position.y;
    const thick = legs[0].userData.legThick || 0.25;
    const len = legs[0].userData.legLen || hip;
    const shin = len / 2;
    // underside of the horizontal thigh rests on the seat
    mesh.position.y = seatLocal - hip + thick / 2;
    // knee height above floor (mesh units)
    const kneeAboveFloor = seatLocal + thick / 2 - floorLocal;
    let kneeBend = Math.PI / 2;
    if (shin > kneeAboveFloor + 0.02) {
      // long legs (Enderman, Wither): shins slant forward so the feet land on the floor
      kneeBend = Math.asin(Math.max(0.15, kneeAboveFloor / shin));
    }
    if (name === 'Creeper') {
      // four short legs: front pair forward + bent down, back pair tucked back under the body
      legs.forEach((l) => {
        const front = l.position.z > 0;
        l.rotation.set(front ? -Math.PI / 2 : 0.9, 0, 0);
        if (l.userData.knee) l.userData.knee.rotation.x = front ? kneeBend : -0.9;
      });
    } else {
      legs.forEach((l, i) => {
        const spread = legs.length === 2 ? (i === 0 ? -0.08 : 0.08) : 0;
        l.rotation.set(-Math.PI / 2, 0, spread);
        if (l.userData.knee) l.userData.knee.rotation.x = kneeBend;
      });
    }
    arms.forEach((a, i) => {
      // arms rest forward on the lap
      a.rotation.set(name === 'Enderman' ? -0.55 : -0.8, 0, i === 0 ? -0.12 : 0.12);
    });
  }

  // Ghast (v58): sits upright ON the seat cushion, cleanly IN FRONT of the backrest (never sinking into it),
  // with tentacles hanging down over the front edge of the seat.
  const ghastSeatHint = new WeakMap(); // mesh -> { backClear, frontEdge } or number
  function seatDepthFor(mesh) { return ghastSeatHint.get(mesh) || 0; }
  function applyGhastSitPose(mesh, seatTop, rootY, hint) {
    const p = mesh.userData.parts || {};
    const tent = p.tentacles || [];
    const st0 = mesh.userData._restSaved;
    const base = st0 ? st0.sy : (mesh.userData.gameplayScale || mesh.scale.y || 1);
    const bodyD = 1.92;                 // cube size (local units)
    const bodyBottom = 1.96 - 1.92 / 2; // cube bottom above mesh origin (local units)
    const info = (hint && typeof hint === 'object')
      ? hint
      : (typeof hint === 'number' && hint > 0
          ? { backClear: Math.min(0.38, hint * 0.4), frontEdge: hint * 0.5 }
          : { backClear: 0.22, frontEdge: 0.48 });
    const usable = Math.max(0.55, info.backClear + info.frontEdge - 0.04);
    const k = Math.max(0.36, Math.min(1, usable / (bodyD * base)));
    const sc = base * k;
    const half = (bodyD * sc) / 2;
    mesh.scale.set(sc, sc, sc);
    mesh.rotation.x = 0; mesh.rotation.z = 0;
    // Cube bottom rests on top of the seat cushion
    mesh.position.y = (seatTop - rootY) - bodyBottom * sc + 0.015;
    // Shift forward so the cube's back face sits cleanly in front of the backrest (local +Z = forward)
    const zCenter = -info.backClear + 0.03 + half;
    mesh.position.z = (st0 ? st0.pz : 0) + zCenter;
    mesh.position.x = st0 ? st0.px : 0;
    const t = performance.now() / 1000;
    tent.forEach((tt, i) => {
      // Front tentacles hang down over the front edge; middle/back ones angle forward so they drape past the edge
      const tz = tt.position.z;
      const baseAng = tz > 0.2 ? -0.32 : (tz > -0.2 ? -0.72 : -1.05);
      tt.rotation.x = baseAng + Math.sin(t * 2.1 + i * 0.8) * 0.08;
      tt.rotation.z = Math.sin(t * 1.6 + i * 1.1) * 0.06;
    });
  }

  function applyLiePose(mesh, bedTop, rootY) {
    const p = mesh.userData.parts || {};
    mesh.rotation.x = -Math.PI / 2; // on the back, head toward the headboard (-Z local of root)
    mesh.rotation.z = 0;
    (p.legs || []).forEach(l => { l.rotation.set(0, 0, 0); if (l.userData.knee) l.userData.knee.rotation.x = 0; });
    (p.arms || []).forEach((a, i) => { a.rotation.set(0, 0, i === 0 ? -0.25 : 0.25); });
    (p.tentacles || []).forEach(t => { t.rotation.x = 0; });
    mesh.position.y = 0;
    // put the lowest point of the lying body on the mattress
    const low = lowestY(mesh);
    mesh.position.y += (bedTop + 0.02 - low);
  }

  function poseRestMesh(mesh, info, rootY) {
    if (!mesh) return;
    if (!mesh.userData._restSaved) mesh.userData._restSaved = saveRestState(mesh);
    else {
      // start from the saved defaults each frame (scale etc.)
      const st0 = mesh.userData._restSaved;
      mesh.scale.set(st0.sx, st0.sy, st0.sz);
    }
    restPosed.set(mesh, true);
    if (info.p === 'lie') applyLiePose(mesh, info.top, rootY);
    else applySitPose(mesh, info.top, info.floor, rootY);
    mesh.updateMatrixWorld(true);
  }

  function applyRestPoses() {
    const want = new Map();
    const pm = M.playerMesh && M.playerMesh();
    if (rest.seat && pm && inVillageWorld()) {
      const s = rest.seat;
      ghastSeatHint.set(pm, ghastDepthOfSeat(s));
      const floor = s.kind === 'lie' ? (s.bed ? s.bed.y - 0.82 : 0) : (s.y - (s.y >= 1 ? (s.y % 4) : s.y));
      want.set(pm, { p: s.kind, top: seatTopOf(s), floor: restFloorOf(s), root: pm.parent });
    }
    if (Coop && Coop.remotes && rest.remote.size) {
      rest.remote.forEach((info, id) => {
        const rr = Coop.remotes.get(id);
        if (rr && rr.mesh && info && info.p) { want.set(rr.mesh, { p: info.p, top: info.top, floor: info.floor, root: rr.root }); if (!ghastSeatHint.has(rr.mesh)) ghastSeatHint.set(rr.mesh, 1.3); }
      });
    }
    // reset meshes that stopped resting
    for (const mesh of [...restPosed.keys()]) {
      if (!want.has(mesh)) {
        resetRestMesh(mesh);
        // limbs back to defaults; animation takes over from here
        const p = mesh.userData.parts || {};
        for (const l of [...(p.legs || []), ...(p.arms || []), ...(p.tentacles || [])]) { l.rotation.set(0, 0, 0); if (l.userData.knee) l.userData.knee.rotation.x = 0; }
        mesh.rotation.x = 0; mesh.rotation.z = 0;
        mesh.position.y = 0;
      }
    }
    want.forEach((info, mesh) => {
      const rootY = info.root ? info.root.position.y : 0;
      poseRestMesh(mesh, info, rootY);
    });
  }
  // seat geometry (distance from seat center to backrest front face & to front cushion edge)
  function ghastDepthOfSeat(s) {
    if (!s) return { backClear: 0.22, frontEdge: 0.48 };
    const big = s.house === 'ghast';
    const lab = s.label || '';
    if (lab === 'sofa') return big ? { backClear: 0.32, frontEdge: 0.80 } : { backClear: 0.20, frontEdge: 0.50 };
    if (lab === 'bench') return { backClear: 0.35, frontEdge: 0.45 };
    if (lab === 'armchair') return big ? { backClear: 0.34, frontEdge: 0.65 } : { backClear: 0.24, frontEdge: 0.48 };
    if (s.kind === 'toilet') return { backClear: 0.22, frontEdge: 0.40 };
    return big ? { backClear: 0.30, frontEdge: 0.55 } : { backClear: 0.24, frontEdge: 0.44 };
  }

  function restFloorOf(s) {
    // floor under the seat: seat y minus its height above the floor
    if (s.kind === 'lie' && s.bed) return s.bed.y - 0.82;
    const def = (typeof HOUSE_DEFS !== 'undefined') ? HOUSE_DEFS.find(d => d.id === s.house) : null;
    const fh = def ? def.floorH : 4.0;
    return Math.max(0, Math.floor((s.y - 0.2) / fh) * fh);
  }

  if (M.renderer && !M.renderer.__restWrapped) {
    M.renderer.__restWrapped = true;
    const prevRender = M.renderer.render.bind(M.renderer);
    M.renderer.render = function (sc, cam, ...args) {
      if (sc === scene) { try { applyRestPoses(); } catch (e) { if (!rest.err) { rest.err = String(e && e.stack || e); console.warn('rest pose', e); } } }
      return prevRender(sc, cam, ...args);
    };
  }

  function hookRestRender() { /* poses are applied in the renderer.render wrapper (applyRestPoses) */ }

  function updateRest(dt) {
    hookRestRender();
    if (rest.seat) {
      // any movement gets up
      const moving = Math.hypot(G.vx || 0, G.vz || 0) > 0.6 || Math.abs(G.joyX || 0) > 0.25 || Math.abs(G.joyY || 0) > 0.25;
      const keyMove = G.keys && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].some(c => G.keys.has(c));
      if ((moving || keyMove) && performance.now() - rest.since > 350) endRest();
      else {
        // keep snapped
        G.vx = 0; G.vz = 0;
      }
    }
    st.nearSeat = rest.seat ? null : nearestSeat();
    // zzz
    if (rest.seat && rest.seat.kind === 'lie') {
      makeZzz();
      const t = performance.now() / 1000;
      const pm = M.playerMesh && M.playerMesh();
      rest.zzz.forEach((sp, i) => {
        const ph = (t * 0.45 + i / 3) % 1;
        const base = pm ? pm.parent : null;
        const bx = G.x, bz = G.z;
        sp.position.set(bx + 0.3 + ph * 0.5, G.y + 1.2 + ph * 1.3, bz - 0.6 - ph * 0.3);
        sp.material.opacity = ph < 0.15 ? ph / 0.15 : 1 - (ph - 0.15) / 0.85;
        const s = 0.35 + ph * 0.35;
        sp.scale.set(s, s, 1);
        void base;
      });
    } else if (rest.zzz.length) clearZzz();
  }

  window.addEventListener('keydown', (e) => {
    if (!inVillageWorld() || !st.built || G.state !== 'playing') return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.code !== 'KeyE') return;
    if (rest.seat) { endRest(); e.stopImmediatePropagation(); e.preventDefault(); return; }
    const s = nearestSeat();
    if (s) { startRest(s); e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);

  if (Coop && Coop.onPacketType) {
    Coop.onPacketType('vrest', (m) => {
      if (m.id === Coop.id) return;
      if (m.p) rest.remote.set(m.id, { p: m.p, top: (typeof m.top === 'number') ? m.top : m.y, floor: (typeof m.fl === 'number') ? m.fl : 0 }); else rest.remote.delete(m.id);
    });
  }

  // ---------- INTERIOR WALLS + BATHROOM DOORS ----------
  // axis 'x': wall runs along x at fixed z. axis 'z': wall runs along z at fixed x.
  function addInnerWall(g, def, axis, fixed, a, b, yBase, h, m, collide = true) {
    if (b - a < 0.05) return;
    const mid = (a + b) / 2, len = b - a, t = 0.22;
    let lx, lz, sx, sz;
    if (axis === 'x') { lx = mid; lz = fixed; sx = len; sz = t; } else { lx = fixed; lz = mid; sx = t; sz = len; }
    addHouseBox(g, def, lx, yBase, lz, sx, h, sz, m);
    if (collide) {
      const p = localToWorld(def, lx, lz);
      const rot90 = Math.abs(Math.round(Math.sin(def.yaw))) === 1;
      const wsx = rot90 ? sz : sx, wsz = rot90 ? sx : sz;
      st.wallBoxes.push({ x0: p.x - wsx / 2, x1: p.x + wsx / 2, y0: yBase, y1: yBase + h, z0: p.z - wsz / 2, z1: p.z + wsz / 2, inner: true });
    }
  }

  function addBathDoor(g, def, axis, fixed, a, b, yBase, h, hingeAtA = true) {
    // hinged door panel filling [a,b] along the wall, swings open when the player is near
    const len = b - a;
    const pivot = new THREE.Group();
    const hu = hingeAtA ? a : b;
    const p = axis === 'x' ? localToWorld(def, hu, fixed) : localToWorld(def, fixed, hu);
    pivot.position.set(p.x, yBase, p.z);
    pivot.rotation.y = def.yaw;
    const doorM = mat(def.isGhastHouse ? 0xc9d3df : 0x8a5a30);
    const leaf = new THREE.Mesh(BOX, doorM);
    leaf.scale.set(axis === 'x' ? len - 0.04 : 0.12, h - 0.05, axis === 'x' ? 0.12 : len - 0.04);
    const dir = hingeAtA ? 1 : -1;
    if (axis === 'x') leaf.position.set(dir * len / 2, h / 2, 0);
    else leaf.position.set(0, h / 2, dir * len / 2);
    pivot.add(leaf);
    const knob = new THREE.Mesh(BOX, mat(0xf2c94c));
    knob.scale.set(0.1, 0.1, 0.1);
    if (axis === 'x') knob.position.set(dir * (len - 0.2), h * 0.5, 0.1);
    else knob.position.set(0.1, h * 0.5, dir * (len - 0.2));
    pivot.add(knob);
    pivot.userData.noMerge = true;
    g.add(pivot);
    // frame posts
    const fm = mat(0x5c3a1d);
    if (axis === 'x') {
      addHouseBox(g, def, a, yBase, fixed, 0.12, h + 0.1, 0.3, fm);
      addHouseBox(g, def, b, yBase, fixed, 0.12, h + 0.1, 0.3, fm);
      addHouseBox(g, def, (a + b) / 2, yBase + h, fixed, b - a + 0.12, 0.12, 0.3, fm);
    } else {
      addHouseBox(g, def, fixed, yBase, a, 0.3, h + 0.1, 0.12, fm);
      addHouseBox(g, def, fixed, yBase, b, 0.3, h + 0.1, 0.12, fm);
      addHouseBox(g, def, fixed, yBase + h, (a + b) / 2, 0.3, 0.12, b - a + 0.12, fm);
    }
    const c = axis === 'x' ? localToWorld(def, (a + b) / 2, fixed) : localToWorld(def, fixed, (a + b) / 2);
    if (!st.bathDoors) st.bathDoors = [];
    st.bathDoors.push({ pivot, open: 0, x: c.x, z: c.z, y: yBase, sign: hingeAtA ? 1 : -1 });
  }

  // ---------- FILL PASS: make every room feel lived-in ----------
  function addArmchair(g, def, lx, yBase, lz, k, col, face) {
    // face: 'px' faces +X, 'nx' faces -X, 'pz' faces +Z, 'nz' faces -Z
    const m = mat(col), mm = mat(col, {});
    const along = face === 'px' || face === 'nx';
    const w = along ? 0.95 * k : 1.15 * k, d = along ? 1.15 * k : 0.95 * k;
    addHouseBox(g, def, lx, yBase, lz, w, 0.48 * k, d, m);
    addHouseBox(g, def, lx, yBase + 0.48 * k, lz, w * 0.9, 0.12 * k, d * 0.9, mat(0xfff1c9));
    const back = 0.22 * k;
    if (face === 'px') addHouseBox(g, def, lx - w / 2 + back / 2, yBase + 0.48 * k, lz, back, 0.85 * k, d, m);
    if (face === 'nx') addHouseBox(g, def, lx + w / 2 - back / 2, yBase + 0.48 * k, lz, back, 0.85 * k, d, m);
    if (face === 'pz') addHouseBox(g, def, lx, yBase + 0.48 * k, lz - d / 2 + back / 2, w, 0.85 * k, back, m);
    if (face === 'nz') addHouseBox(g, def, lx, yBase + 0.48 * k, lz + d / 2 - back / 2, w, 0.85 * k, back, m);
    void mm;
  }
  function addSideTable(g, def, lx, yBase, lz, k) {
    addHouseBox(g, def, lx, yBase, lz, 0.8 * k, 0.62 * k, 0.8 * k, mat(0x8e5c2e));
    addHouseBox(g, def, lx, yBase + 0.62 * k, lz, 0.22 * k, 0.3 * k, 0.22 * k, mat(0xffe7a8, { emissive: 0xffc966, emissiveIntensity: 0.45 }));
    addHouseBox(g, def, lx + 0.25 * k, yBase + 0.62 * k, lz - 0.2 * k, 0.3 * k, 0.08 * k, 0.22 * k, mat(0xd94f4f));
  }
  function addBigRug(g, def, lx, yBase, lz, sx, sz, col, border) {
    addHouseBox(g, def, lx, yBase + 0.006, lz, sx, 0.02, sz, mat(border));
    addHouseBox(g, def, lx, yBase + 0.014, lz, sx - 0.35, 0.02, sz - 0.35, mat(col));
    addHouseBox(g, def, lx, yBase + 0.022, lz, sx * 0.45, 0.02, sz * 0.45, mat(border));
  }
  function addCushion(g, def, lx, yBase, lz, k, col) {
    addHouseBox(g, def, lx, yBase, lz, 0.7 * k, 0.22 * k, 0.7 * k, mat(col));
  }
  function addToyBlocks(g, def, lx, yBase, lz, k, cols) {
    cols.forEach((c, i) => {
      addHouseBox(g, def, lx + (i % 2) * 0.45 * k, yBase + Math.floor(i / 3) * 0.42 * k, lz + (Math.floor(i / 2) % 2) * 0.4 * k, 0.4 * k, 0.4 * k, 0.4 * k, mat(c));
    });
  }
  const FILL_CURTAIN = { creeper: 0x1f6b1a, zombie: 0x3b3f8f, skeleton: 0x6f6a62, slime: 0x2b7a24, wither: 0x8e2f2f,
    enderman: 0x9c36b5, pigman: 0xf0c435, ghast: 0x8fb8e8, herobrine: 0x1d4ed8 };

  function decorateFillBedroom(g, def, yBase) {
    const hw = def.w / 2, hd = def.d / 2, wt = 0.55;
    const big = !!def.isGhastHouse;
    const k = big ? 1.7 : 1.0;
    const th = ROOM_THEME[def.id] || ROOM_THEME.skeleton;
    const cc = FILL_CURTAIN[def.id] || 0x8a4b2a;
    const L = windowLayout(def, def.floors - 1);
    // curtains on every bedroom window (thin, close to the wall, behind frames)
    for (const wd of L.all) addCurtains(g, def, wd.wall, wd.u, yBase, cc);
    // big rug in the middle of the room
    addBigRug(g, def, -0.3 * k, yBase, 0.2 * k, 3.4 * k, 3.0 * k, def.rugCol, th.accent === def.rugCol ? 0xf2c94c : th.accent);
    // reading corner: armchair + side table near the front-left, clear of the stairs (right side)
    const ax = -hw + wt + 1.3 * k, az = hd - wt - 2.6 * k;
    addArmchair(g, def, ax, yBase, az, k, def.id === 'ghast' ? 0xb9cbe6 : th.accent === 0xffffff ? def.bedCol : th.accent, 'px');
    addSideTable(g, def, ax + 0.1 * k, yBase, az - 1.35 * k, k);
    addSeat(def, ax, yBase + 0.5 * k, az, 'sit', Math.PI / 2, 'armchair');
    // cushions on the rug
    addCushion(g, def, 0.9 * k, yBase + 0.03, 1.0 * k, k, 0xffe066);
    addCushion(g, def, -1.4 * k, yBase + 0.03, -0.6 * k, k, def.bedCol);
    // toy / theme blocks near the front wall
    addToyBlocks(g, def, 0.6 * k, yBase, hd - wt - 0.7 * k, k, [0xd94f4f, 0x4f7fd9, 0xe0c040, def.bedCol]);
    // plant near the front-left corner
    addPlantPot(g, def, -hw + wt + 0.6 * k, yBase, hd - wt - 0.6 * k, 0.9 * k, def.id === 'ghast' ? 0xdfe6f0 : 0xb5651d, def.id === 'wither' ? 0x2b3a2b : 0x3f9a34);
    // extra wall decor: banner on the front wall right side, shelf on left wall front part
    addBanner(g, def, 'front', (big ? 4.4 : 2.6), yBase + (big ? 3.6 : 2.7), cc, big ? 1.2 : 0.9);
    addWallShelf(g, def, 'left', (big ? 6.2 : 3.9), yBase + (big ? 3.0 : 2.25), big ? 1.8 : 1.2, [0xe0c040, 0x3f9a34, 0xd94f4f]);
    if (big) {
      // Ghast: a second big rug, a white sofa-like bench and more plants so the huge room is not bare
      addBigRug(g, def, 2.6 * k, yBase, -2.4 * k, 2.6 * k, 2.2 * k, 0xf6c6d8, 0x8fb8e8);
      addArmchair(g, def, 1.2 * k, yBase, -hd + wt + 1.0 * k + 6.2 * k, k * 0.9, 0xf3d9e6, 'nz');
      addSeat(def, 1.2 * k, yBase + 0.5 * k, -hd + wt + 1.0 * k + 6.2 * k, 'sit', 0, 'armchair');
      addPlantPot(g, def, hw - wt - 5.6 * k, yBase, hd - wt - 0.7 * k, 1.1 * k, 0xdfe6f0, 0x9fd3a8);
      addPlantPot(g, def, -hw + wt + 0.7 * k, yBase, -0.2, 1.1 * k, 0xdfe6f0, 0x9fd3a8);
      const idx = 0; void idx;
      addStickerFrame(g, def, 'front', -(big ? 4.6 : 2.9), yBase + 3.4, ownSticker(def, 0), 1.7, 0x8fb8e8);
      addStickerFrame(g, def, 'left', 0.2, yBase + 3.4, ownSticker(def, 1), 1.7, 0x8fb8e8);
    }
  }

  function decorateFillGround(g, def) {
    const hw = def.w / 2, hd = def.d / 2, wt = 0.55;
    const big = !!def.isGhastHouse;
    const k = big ? 1.6 : 1.0;
    const cc = FILL_CURTAIN[def.id] || 0x8a4b2a;
    const L = windowLayout(def, 0);
    for (const wd of L.all) addCurtains(g, def, wd.wall, wd.u, 0, cc);
    // armchair opposite the sofa, next to the TV side, facing the sofa
    const tvSide = -hw + wt + 4.6 * k;
    addArmchair(g, def, Math.min(tvSide + 1.2 * k, hw - wt - 3.2 * k), 0, (big ? 4.6 : 2.9) + 1.9 * k, k * 0.9, def.id === 'ghast' ? 0xb9cbe6 : def.trimCol, 'nz');
    addSeat(def, Math.min(tvSide + 1.2 * k, hw - wt - 3.2 * k), 0.5 * k, (big ? 4.6 : 2.9) + 1.9 * k, 'sit', 0, 'armchair');
    // plants and a basket near the front door right side
    addPlantPot(g, def, def.doorW / 2 + (big ? 1.6 : 1.0), 0, hd - wt - 0.6 * k, 0.9 * k);
    addHouseBox(g, def, def.doorW / 2 + (big ? 3.4 : 2.3), 0, hd - wt - 0.6 * k, 0.7 * k, 0.5 * k, 0.6 * k, mat(0xb58b52));
    // kitchen: barrels / crates beside fridge side, pots
    addHouseBox(g, def, -hw + wt + 0.6 * k, 0, 0.6 - 1.6 * k, 0.7 * k, 0.8 * k, 0.7 * k, mat(0x9a6a3a));
    addHouseBox(g, def, -hw + wt + 0.6 * k, 0.8 * k, 0.6 - 1.6 * k, 0.5 * k, 0.3 * k, 0.5 * k, mat(0xd94f4f));
    // wall decor on kitchen side walls
    addBanner(g, def, 'left', -(big ? 5.6 : 3.4), big ? 4.2 : 3.1, cc, big ? 1.1 : 0.8);
    addWallShelf(g, def, 'right', (big ? 1.2 : 0.8), big ? 4.2 : 3.1, big ? 1.8 : 1.2);
    if (big) {
      addBigRug(g, def, 2.5, 0, -3.5, 4.0, 3.2, 0xf6c6d8, 0x8fb8e8);
      addArmchair(g, def, 3.6, 0, -4.6, k, 0xf3d9e6, 'pz');
      addSeat(def, 3.6, 0.5 * k, -4.6, 'sit', Math.PI, 'armchair');
      addSideTable(g, def, 5.2, 0, -4.6, k);
      addPlantPot(g, def, hw - wt - 5.4, 0, -hd + wt + 0.7, 1.2, 0xdfe6f0, 0x9fd3a8);
      addStickerFrame(g, def, 'back', -5.6, 3.6, 'christmas', 1.7, 0x8fb8e8);
    }
  }

  function decorateFillMiddle(g, def, yBase) {
    const hw = def.w / 2, hd = def.d / 2, wt = 0.55;
    const cc = FILL_CURTAIN[def.id] || 0x8a4b2a;
    const L = windowLayout(def, 1);
    for (const wd of L.all) addCurtains(g, def, wd.wall, wd.u, yBase, cc);
    // hallway outside the bathroom: rug, bench, plant, shelf, sticker
    addBigRug(g, def, -0.6, yBase, 1.6, 3.0, 2.4, def.rugCol, 0xf2c94c);
    addHouseBox(g, def, hw - wt - 3.4, yBase, hd - wt - 0.6, 1.8, 0.5, 0.6, mat(0x8e5c2e));
    addSeat(def, hw - wt - 3.4, yBase + 0.5, hd - wt - 0.6, 'sit', Math.PI, 'bench');
    addPlantPot(g, def, -hw + wt + 0.6, yBase, hd - wt - 0.6, 0.9);
    addPlantPot(g, def, 0.8, yBase, hd - wt - 0.6, 0.8);
    addWallShelf(g, def, 'front', -2.6, yBase + 2.6, 1.4, [0xffffff, 0x74c0fc, 0xffe066]);
    addBanner(g, def, 'right', 0.2, yBase + 3.2, cc, 0.8);
    addStickerFrame(g, def, 'front', 2.4, yBase + 2.6, ownSticker(def, 2), 1.1, 0x6b4a2b);
    addSideTable(g, def, hw - wt - 3.4 + 1.5, yBase, hd - wt - 0.6, 1.0);
  }

  // ---------- FINAL PASS: fill Ghast's big rooms, middle floors and small bathrooms ----------
  function addSofaZ(g, def, lx, yBase, lz, len, k, col, face) {
    // sofa whose long side runs along X; face 'pz' = seat faces +Z, 'nz' = faces -Z
    const m = mat(col);
    const d = 1.05 * k;
    addHouseBox(g, def, lx, yBase, lz, len, 0.46 * k, d, m);
    addHouseBox(g, def, lx, yBase + 0.46 * k, lz, len * 0.92, 0.1 * k, d * 0.8, mat(0xfff4dc));
    const bz = face === 'pz' ? lz - d / 2 + 0.12 * k : lz + d / 2 - 0.12 * k;
    addHouseBox(g, def, lx, yBase + 0.46 * k, bz, len, 0.8 * k, 0.24 * k, m);
    for (const s of [-1, 1]) addHouseBox(g, def, lx + s * (len / 2 - 0.12 * k), yBase + 0.46 * k, lz, 0.24 * k, 0.42 * k, d, m);
    // cushions
    addHouseBox(g, def, lx - len * 0.25, yBase + 0.56 * k, lz, 0.55 * k, 0.18 * k, 0.5 * k, mat(0xffe066));
    addHouseBox(g, def, lx + len * 0.25, yBase + 0.56 * k, lz, 0.55 * k, 0.18 * k, 0.5 * k, mat(0x8fb8e8));
  }
  function addCoffeeTable(g, def, lx, yBase, lz, sx, sz, wood = 0x8e5c2e) {
    addHouseBox(g, def, lx, yBase, lz, sx, 0.42, sz, mat(wood));
    addHouseBox(g, def, lx, yBase + 0.42, lz, sx + 0.12, 0.08, sz + 0.12, mat(0xa9713c));
    addHouseBox(g, def, lx - sx * 0.2, yBase + 0.5, lz, 0.42, 0.1, 0.32, mat(0xd94f4f));
    addHouseBox(g, def, lx + sx * 0.22, yBase + 0.5, lz + sz * 0.15, 0.26, 0.22, 0.26, mat(0x74c0fc));
  }
  function addInnerPicture(g, def, lx, y, lz, faceYaw, name, h, frameHex) {
    // framed sticker on an interior partition; faceYaw is the local facing
    const asp = STICKER_ASPECT[name] || 1;
    const w = h * asp;
    const alongX = Math.abs(Math.sin(faceYaw)) < 0.5; // faces +-Z => picture spans X
    const fr = mat(frameHex || 0x6b4a2b);
    const put = (du, dy, off, su, sy, m) => {
      const c = Math.cos(faceYaw), s = Math.sin(faceYaw);
      const px = lx + (alongX ? du : 0) + s * off * (alongX ? 0 : 1);
      const pz = lz + (alongX ? 0 : du) + c * off * (alongX ? 1 : 0);
      return addHouseBox(g, def, px, y + dy - sy / 2, pz, alongX ? su : 0.06, sy, alongX ? 0.06 : su, m);
    };
    put(0, 0, 0.03, w + 0.3, h + 0.3, fr);
    put(0, 0, 0.065, w + 0.1, h + 0.1, mat(0xfff8e6));
    const c = Math.cos(faceYaw), s = Math.sin(faceYaw);
    const pic = addLocalPlane(g, def, lx + s * 0.1, y, lz + c * 0.1, w, h, stickerMat(name), faceYaw);
    pic.userData.sticker = name;
  }

  function decorateFinalGhast(g, def) {
    const hw = def.w / 2, hd = def.d / 2, wt = 0.55;
    const yBed = def.floorH;
    // contrast: warm wooden floors and a soft blue lower wall band on both floors
    const inW = def.w - 2 * wt, inD = def.d - 2 * wt;
    for (const yb of [0, yBed]) {
      if (yb === 0) {
        addHouseBox(g, def, 0, 0.061, 0, inW, 0.004, inD, mat(0xb98a5e));
        for (let i = -7; i <= 7; i++) addHouseBox(g, def, 0, 0.0652, i * 1.0, inW, 0.002, 0.05, mat(0x9c6f48));
      } else {
        // bedroom floor: leave the stairwell hole on the right open (landing at the back)
        const holeW = 4.8, landLen = 3.6;
        const leftW = inW - holeW;
        const lx = -hw + wt + leftW / 2;
        addHouseBox(g, def, lx, yb + 0.0005, 0, leftW, 0.004, inD, mat(0xb98a5e));
        addHouseBox(g, def, hw - wt - holeW / 2, yb + 0.0005, -hd + wt + landLen / 2, holeW, 0.004, landLen, mat(0xb98a5e));
        for (let i = -7; i <= 7; i++) addHouseBox(g, def, lx, yb + 0.0045, i * 1.0, leftW, 0.002, 0.05, mat(0x9c6f48));
      }
      const band = 1.25;
      addHouseBox(g, def, 0, yb, -hd + wt + 0.03, inW, band, 0.05, mat(0xa9c7ea));
      if (yb === 0) {
        const seg = inW / 2 - def.doorW / 2;
        for (const sg of [-1, 1]) addHouseBox(g, def, sg * (def.doorW / 2 + seg / 2), yb, hd - wt - 0.03, seg, band, 0.05, mat(0xa9c7ea));
      } else addHouseBox(g, def, 0, yb, hd - wt - 0.03, inW, band, 0.05, mat(0xa9c7ea));
      addHouseBox(g, def, -hw + wt + 0.03, yb, 0, 0.05, band, inD, mat(0xa9c7ea));
      addHouseBox(g, def, hw - wt - 0.03, yb, 0, 0.05, band, inD, mat(0xa9c7ea));
      addHouseBox(g, def, 0, yb + band, -hd + wt + 0.04, inW, 0.1, 0.06, mat(0xf4b6cf));
      if (yb === 0) {
        const seg = inW / 2 - def.doorW / 2;
        for (const sg of [-1, 1]) addHouseBox(g, def, sg * (def.doorW / 2 + seg / 2), yb + band, hd - wt - 0.04, seg, 0.1, 0.06, mat(0xf4b6cf));
      } else addHouseBox(g, def, 0, yb + band, hd - wt - 0.04, inW, 0.1, 0.06, mat(0xf4b6cf));
      addHouseBox(g, def, -hw + wt + 0.04, yb + band, 0, 0.06, 0.1, inD, mat(0xf4b6cf));
      addHouseBox(g, def, hw - wt - 0.04, yb + band, 0, 0.06, 0.1, inD, mat(0xf4b6cf));
    }
    // ===== GHAST BEDROOM (top floor, 16x16, very tall) =====
    // lounge in the open middle-right, clear of the stairs (x > 3.4)
    addBigRug(g, def, 0.4, yBed, 1.2, 6.2, 5.2, 0xf7c9dc, 0x8fb8e8);
    addSofaZ(g, def, 0.2, yBed, -1.3, 3.6, 1.5, 0x9cc3ee, 'pz');
    addSeat(def, -0.6, yBed + 0.7, -1.3, 'sit', 0, 'sofa');
    addSeat(def, 1.0, yBed + 0.7, -1.3, 'sit', 0, 'sofa');
    addCoffeeTable(g, def, 0.2, yBed, 1.3, 1.8, 1.2, 0xd8c3a5);
    addArmchair(g, def, 2.9, yBed, 1.6, 1.4, 0xf4b6cf, 'nx');
    addSeat(def, 2.9, yBed + 0.7, 1.6, 'sit', -Math.PI / 2, 'armchair');
    addArmchair(g, def, -2.6, yBed, 1.6, 1.4, 0xf4b6cf, 'px');
    addSeat(def, -2.6, yBed + 0.7, 1.6, 'sit', Math.PI / 2, 'armchair');
    addFloorLamp(g, def, 3.0, yBed, -1.6, 1.5, mat(0xffe7a8, { emissive: 0xffc966, emissiveIntensity: 0.5 }));
    // tea corner near the front-right, before the stairwell
    addSideTable(g, def, 2.6, yBed, 4.6, 1.5);
    addCushion(g, def, 1.4, yBed + 0.03, 4.4, 1.5, 0x9cc3ee);
    addCushion(g, def, 2.6, yBed + 0.03, 5.6, 1.5, 0xf4b6cf);
    // wall decor: more stickers and shelves high on the tall walls
    addStickerFrame(g, def, 'back', -1.6, yBed + 3.6, 'proud', 1.8, 0x8fb8e8);
    addStickerFrame(g, def, 'right', 1.2, yBed + 3.7, 'peak', 1.7, 0x8fb8e8);
    addStickerFrame(g, def, 'right', -2.6, yBed + 3.7, 'christmas', 1.7, 0x8fb8e8);
    addWallShelf(g, def, 'back', 2.2, yBed + 3.0, 2.2, [0xf4b6cf, 0x8fb8e8, 0xffe066]);
    addBanner(g, def, 'left', -5.6, yBed + 3.8, 0xf4b6cf, 1.4);
    addBanner(g, def, 'left', 5.8, yBed + 3.8, 0x8fb8e8, 1.4);
    addClock(g, def, 'front', 2.6, yBed + 4.9);

    // ===== GHAST GROUND FLOOR =====
    addBigRug(g, def, -0.6, 0, 1.4, 6.4, 5.4, 0xd6e8fb, 0xf4b6cf);
    addSofaZ(g, def, -0.6, 0, -1.2, 3.8, 1.5, 0xf4b6cf, 'pz');
    addSeat(def, -1.4, 0.7, -1.2, 'sit', 0, 'sofa');
    addSeat(def, 0.2, 0.7, -1.2, 'sit', 0, 'sofa');
    addCoffeeTable(g, def, -0.6, 0, 1.2, 1.9, 1.3, 0xd8c3a5);
    addSofaZ(g, def, -0.6, 0, 3.6, 3.4, 1.4, 0x9cc3ee, 'nz');
    addSeat(def, -1.3, 0.65, 3.6, 'sit', Math.PI, 'sofa');
    addSeat(def, 0.1, 0.65, 3.6, 'sit', Math.PI, 'sofa');
    addArmchair(g, def, -3.6, 0, 1.2, 1.4, 0xfff1c9, 'px');
    addSeat(def, -3.6, 0.7, 1.2, 'sit', Math.PI / 2, 'armchair');
    addFloorLamp(g, def, 2.6, 0, -1.4, 1.5, mat(0xffe7a8, { emissive: 0xffc966, emissiveIntensity: 0.5 }));
    addPlantPot(g, def, 2.7, 0, 3.4, 1.5, 0xdfe6f0, 0x9fd3a8);
    addBookshelf(g, def, -hw + wt + 0.4, 0, -1.6, 1.3, 'z', 0xc9d6e8);
    addStickerFrame(g, def, 'back', -2.4, 3.8, 'proud', 1.8, 0x8fb8e8);
    addStickerFrame(g, def, 'front', 5.6, 3.9, 'peak', 1.7, 0x8fb8e8);
    addBanner(g, def, 'left', 0.6, 4.2, 0xf4b6cf, 1.3);
    addBanner(g, def, 'right', -4.6, 4.2, 0x8fb8e8, 1.3);
    addClock(g, def, 'front', -5.8, 4.8);
  }

  function decorateFinalMiddle(g, def, yBase) {
    const hw = def.w / 2, hd = def.d / 2, wt = 0.55;
    const wide = def.w >= 12;
    const cc = FILL_CURTAIN[def.id] || 0x8a4b2a;
    // lounge in the open part of the middle floor (right of the bathroom, left of the stairs)
    const sx = wide ? 1.5 : 1.3;
    addBigRug(g, def, sx, yBase, 1.2, wide ? 4.2 : 3.2, 3.6, def.rugCol, 0xf2c94c);
    addSofaZ(g, def, sx, yBase, -0.6, wide ? 2.8 : 2.2, 1.0, def.bedCol, 'pz');
    addSeat(def, sx - 0.5, yBase + 0.46, -0.6, 'sit', 0, 'sofa');
    addSeat(def, sx + 0.5, yBase + 0.46, -0.6, 'sit', 0, 'sofa');
    addCoffeeTable(g, def, sx, yBase, 1.2, 1.2, 0.8);
    addArmchair(g, def, sx, yBase, 2.9, 1.0, def.trimCol, 'nz');
    addSeat(def, sx, yBase + 0.48, 2.9, 'sit', 0, 'armchair');
    addFloorLamp(g, def, sx + (wide ? 2.2 : 1.6), yBase, -0.8, 1.0, mat(0xffe7a8, { emissive: 0xffc966, emissiveIntensity: 0.5 }));
    // bookshelf against the back wall, right of the bathroom partition
    addBookshelf(g, def, wide ? 2.2 : 2.4, yBase, -hd + wt + 0.35, 1.0, 'x', def.id === 'wither' ? 0x23232a : 0x8e5c2e);
    addPlantPot(g, def, hw - wt - 0.7, yBase, -hd + wt + 0.7, 0.9);
    addChest(g, def, sx - (wide ? 2.6 : 1.9), yBase, hd - wt - 0.6, 1.0, 0x9a6532);
    // wall decor
    addStickerFrame(g, def, 'back', wide ? 4.4 : 4.0, yBase + 2.7, 'proud', 1.15, 0x6b4a2b);
    addStickerFrame(g, def, 'right', -2.6, yBase + 2.7, 'peak', 1.1, 0x6b4a2b);
    addBanner(g, def, 'left', 3.4, yBase + 3.1, cc, 0.8);
    addClock(g, def, 'front', 0.0, yBase + 3.4);
    addWallShelf(g, def, 'right', 2.6, yBase + 2.4, 1.3, [0xd94f4f, 0x4f7fd9, 0xffe066]);
    // bathroom itself: towels already; add a plant and a shelf inside
    const leftIn = -hw + wt;
    addPlantPot(g, def, leftIn + 4.4, yBase, -hd + wt + 3.0, 0.7);
  }

  function decorateFinalSmallBath(g, def) {
    const hd = def.d / 2, wt = 0.55;
    const big = !!def.isGhastHouse;
    const k = big ? 1.5 : 0.9;
    const cx = big ? 1.8 : 1.32;
    const backIn = -hd + wt;
    const x0 = cx - 1.5 * k - 0.25, x1 = cx + 1.5 * k + 0.25;
    const zf = backIn + 1.8 * k + 0.35;
    const cc = FILL_CURTAIN[def.id] || 0x74c0fc;
    // bath mat
    addHouseBox(g, def, cx, 0.03, backIn + 1.9 * k, 1.4 * k, 0.02, 0.8 * k, mat(cc));
    // little cabinet with towels in the front-left corner of the bathroom
    addHouseBox(g, def, x0 + 0.45 * k, 0, zf - 0.45 * k, 0.7 * k, 0.8 * k, 0.6 * k, mat(0xf7f9fb));
    addHouseBox(g, def, x0 + 0.45 * k, 0.8 * k, zf - 0.45 * k, 0.55 * k, 0.12 * k, 0.45 * k, mat(0x74c0fc));
    addHouseBox(g, def, x0 + 0.45 * k, 0.92 * k, zf - 0.45 * k, 0.5 * k, 0.1 * k, 0.4 * k, mat(0xffffff));
    // plant in the front-right corner
    addPlantPot(g, def, x1 - 0.4 * k, 0, zf - 0.4 * k, 0.7 * k, 0xb5651d, 0x3f9a34);
    // framed sticker on the inside of the left partition, facing into the bathroom (+X)
    addInnerPicture(g, def, x0 + 0.12, big ? 3.4 : 2.35, backIn + 0.9 * k, Math.PI / 2, ownSticker(def, 1), big ? 1.3 : 0.8, 0x6b4a2b);
    // shelf with bottles on the inside of the right partition
    addHouseBox(g, def, x1 - 0.2, big ? 2.6 : 1.8, backIn + 0.9 * k, 0.3, 0.07, 1.2 * k, mat(0x8e5c2e));
    for (let i = 0; i < 3; i++) addHouseBox(g, def, x1 - 0.2, (big ? 2.67 : 1.87), backIn + (0.5 + i * 0.4) * k, 0.18, 0.3 * k, 0.18, mat([0xffe066, 0x74c0fc, 0xf4b6cf][i]));
    // towel rail on the front partition inside, beside the door
    addHouseBox(g, def, x0 + 0.5 * k, big ? 2.2 : 1.5, zf - 0.16, 0.8 * k, 0.5 * k, 0.06, mat(def.bedCol === 0xffffff ? 0x8fb8e8 : def.bedCol));
  }

  // ---------- WITHER SKELETON: bedroom door opens onto a balcony ----------
  function addWallBoxWorld(def, lx, lz, sx, sz, y0, y1) {
    const p = localToWorld(def, lx, lz);
    const rot90 = Math.abs(Math.round(Math.sin(def.yaw))) === 1;
    const wsx = rot90 ? sz : sx, wsz = rot90 ? sx : sz;
    st.wallBoxes.push({ x0: p.x - wsx / 2, x1: p.x + wsx / 2, y0, y1, z0: p.z - wsz / 2, z1: p.z + wsz / 2 });
  }
  function buildWitherBalcony(g, def, yBase) {
    const hd = def.d / 2;
    const doorW = 1.7, doorH = 2.7;
    const fixed = wallFixed(def, 'front');
    const wood = mat(0x6b4423), dark = mat(0x3a2a1c), rail = mat(0x2a2a30), trim = mat(0x6e2323);
    // swinging door in the opening (opens when the player walks up, like the bathroom doors)
    addBathDoor(g, def, 'x', fixed, -doorW / 2, doorW / 2, yBase, doorH, true);
    // the wall opening uses the house door width; fill the sides so it matches this door
    const openW = def.doorW, flH = def.floorH, wallM = mat(def.wallCol);
    if (openW > doorW + 0.02) {
      for (const sg of [-1, 1]) {
        const a = doorW / 2, b = openW / 2;
        addHouseBox(g, def, sg * (a + b) / 2, yBase, fixed, b - a, flH, 0.56, wallM);
        addWallBoxWorld(def, sg * (a + b) / 2, fixed, b - a, 0.56, yBase, yBase + flH);
      }
    }
    if (def.doorH < flH) { /* lintel already built above the opening */ }
    // balcony floor slab sticking out of the front wall
    const bz0 = hd - 0.1, depth = 3.0, bz1 = hd + depth, bw = 4.6;
    const bzc = (bz0 + bz1) / 2;
    addHouseBox(g, def, 0, yBase - 0.24, bzc, bw, 0.24, bz1 - bz0, wood, { platform: true });
    // plank lines
    for (let i = 0; i < 5; i++) addHouseBox(g, def, 0, yBase - 0.005, bz0 + 0.3 + i * 0.58, bw - 0.1, 0.012, 0.05, dark);
    // support beams under the slab
    for (const s of [-1, 1]) {
      addHouseBox(g, def, s * (bw / 2 - 0.3), yBase - 1.5, bz1 - 0.3, 0.22, 1.3, 0.22, dark);
      addHouseBox(g, def, s * (bw / 2 - 0.3), yBase - 0.62, hd + depth / 2, 0.18, 0.38, depth, dark);
    }
    // railings: front and both sides, with posts; collision is tall so nobody falls through
    const rh = 1.15;
    const railRun = (axis, fixedC, a, b) => {
      const len = b - a, mid = (a + b) / 2;
      if (axis === 'x') {
        addHouseBox(g, def, mid, yBase + rh - 0.12, fixedC, len, 0.12, 0.14, rail);
        addHouseBox(g, def, mid, yBase + 0.42, fixedC, len, 0.08, 0.08, rail);
        addWallBoxWorld(def, mid, fixedC, len, 0.16, yBase, yBase + 2.4);
      } else {
        addHouseBox(g, def, fixedC, yBase + rh - 0.12, mid, 0.14, 0.12, len, rail);
        addHouseBox(g, def, fixedC, yBase + 0.42, mid, 0.08, 0.08, len, rail);
        addWallBoxWorld(def, fixedC, mid, 0.16, len, yBase, yBase + 2.4);
      }
      const n = Math.max(2, Math.round(len / 0.55));
      for (let i = 0; i <= n; i++) {
        const u = a + (len * i) / n;
        if (axis === 'x') addHouseBox(g, def, u, yBase, fixedC, 0.08, rh - 0.1, 0.08, rail);
        else addHouseBox(g, def, fixedC, yBase, u, 0.08, rh - 0.1, 0.08, rail);
      }
    };
    railRun('x', bz1 - 0.1, -bw / 2, bw / 2);
    railRun('z', -bw / 2 + 0.08, hd, bz1);
    railRun('z', bw / 2 - 0.08, hd, bz1);
    // corner posts
    for (const s of [-1, 1]) addHouseBox(g, def, s * (bw / 2 - 0.08), yBase, bz1 - 0.1, 0.2, rh + 0.12, 0.2, trim);
    // small chair, side table and plant
    addArmchair(g, def, -1.2, yBase, hd + 1.6, 0.9, 0x6e2323, 'pz');
    addSeat(def, -1.2, yBase + 0.45, hd + 1.6, 'sit', Math.PI, 'chair');
    addSideTable(g, def, 0.0, yBase, hd + 1.9, 0.9);
    addPlantPot(g, def, 1.5, yBase, hd + 2.2, 0.9, 0x3a2a1c, 0x2b3a2b);
    // little rug
    addHouseBox(g, def, 0.2, yBase + 0.004, hd + 1.2, 2.2, 0.02, 1.4, mat(0x264d2c));
    // lantern on the outside wall beside the door
    addHouseBox(g, def, doorW / 2 + 0.55, yBase + 2.2, hd + 0.12, 0.3, 0.42, 0.22, mat(0xffe7a8, { emissive: 0xffc966, emissiveIntensity: 0.6 }));
  }

  function buildInteriorWalls(g, def) {
    const hw = def.w / 2, hd = def.d / 2, wt = 0.55;
    const big = !!def.isGhastHouse;
    const wallM = mat(def.wallCol);
    const H = def.floorH - 0.24;
    const doorW = big ? 2.6 : 1.5;
    const doorH = big ? 4.0 : 2.6;
    const leftIn = -hw + wt, rightIn = hw - wt, backIn = -hd + wt;

    if (def.floors === 2) {
      // small bathroom at the back, right of the kitchen
      const k = big ? 1.5 : 0.9;
      const cx = big ? 1.8 : 1.32;
      const x0 = cx - 1.5 * k - 0.25, x1 = cx + 1.5 * k + 0.25;
      const zf = backIn + 1.8 * k + 0.35;
      // left partition between kitchen and bathroom
      addInnerWall(g, def, 'z', x0, backIn, zf, 0, H, wallM);
      // front partition with a door
      const dA = cx - doorW / 2, dB = cx + doorW / 2;
      addInnerWall(g, def, 'x', zf, x0, dA, 0, H, wallM);
      addInnerWall(g, def, 'x', zf, dB, x1, 0, H, wallM);
      addInnerWall(g, def, 'x', zf, dA, dB, doorH, H - doorH, wallM, false);
      addBathDoor(g, def, 'x', zf, dA, dB, 0, doorH, true);
      // right partition (toward the stairs)
      addInnerWall(g, def, 'z', x1, backIn, zf, 0, H, wallM);
    } else {
      // middle floor bathroom on the left/back side
      for (let fl = 1; fl < def.floors - 1; fl++) {
        const yBase = fl * def.floorH;
        const k = big ? 1.6 : 1.0;
        const xr = leftIn + 5.0 * k;
        const zf = backIn + 3.9 * k;
        const dA = leftIn + 2.2 * k, dB = dA + doorW;
        addInnerWall(g, def, 'x', zf, leftIn, dA, yBase, H, wallM);
        addInnerWall(g, def, 'x', zf, dB, xr, yBase, H, wallM);
        addInnerWall(g, def, 'x', zf, dA, dB, yBase + doorH, H - doorH, wallM, false);
        addBathDoor(g, def, 'x', zf, dA, dB, yBase, doorH, true);
        addInnerWall(g, def, 'z', xr, backIn, zf, yBase, H, wallM);
      }
    }
  }
  function buildHouse(g, def) {
    const wallM = mat(def.wallCol);
    const trimM = mat(def.trimCol);
    const roofM = mat(def.roofCol);
    const floorM = mat(def.floorCol);
    const woodM = mat(0x8e5c2e);
    const darkWoodM = mat(0x5c3a1d);
    const stairM = mat(def.isGhastHouse ? 0xdbe2eb : 0xa67644);
    const fridgeM = mat(0xeaf2f8);
    const stoveM = mat(0x3a404a);

    const winM = new THREE.MeshLambertMaterial({
      color: 0x9ec5e8, emissive: def.winGlow, emissiveIntensity: 0.05
    });
    if (dayNight) {
      dayNight.registerNightLight({ mat: winM, emissiveHex: def.winGlow, dayEmissive: 0.05, nightEmissive: 1.25 });
    }

    const hw = def.w / 2;
    const hd = def.d / 2;
    const wt = 0.55; // wall thickness
    const totalH = def.floors * def.floorH;

    // Foundation slab
    addHouseBox(g, def, 0, -0.29, 0, def.w + 0.6, 0.35, def.d + 0.6, floorM, { platform: true });

    // Corner decorative pillars
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addHouseBox(g, def, sx * (hw + 0.08), 0, sz * (hd + 0.08), 0.72, totalH + 0.3, 0.72, trimM);
      }
    }

    // ---- BUILD EACH FLOOR ----
    let fridgeDoor = null;
    const stairW = def.isGhastHouse ? 3.8 : 1.9;
    const stairX = hw - wt - stairW / 2 - 0.1;

    for (let fl = 0; fl < def.floors; fl++) {
      const yBase = fl * def.floorH;
      const flH = def.floorH;

      // Upper floor slab with clean stairwell hole so player/Ghast walks or flies up without hitting head!
      if (fl > 0) {
        const holeW = def.isGhastHouse ? 4.8 : 2.5;
        const leftSlabW = def.w - wt * 2 - holeW;
        const leftSlabX = -hw + wt + leftSlabW / 2;
        addHouseBox(g, def, leftSlabX, yBase - 0.24, 0, leftSlabW, 0.24, def.d - wt * 2, floorM, { platform: true, ceil: true });

        // Landing strip at front or back of stairwell (depending on stair direction)
        const dirUpToBack = (fl % 2 === 1); // fl=1 climbed from front(+z) to back(-z)
        const landLen = def.isGhastHouse ? 3.6 : 2.2;
        const landZ = dirUpToBack ? (-hd + wt + landLen / 2) : (hd - wt - landLen / 2);
        addHouseBox(g, def, hw - wt - holeW / 2, yBase - 0.24, landZ, holeW, 0.24, landLen, floorM, { platform: true, ceil: true });
      }

      // ---- WALLS WITH REAL WINDOW OPENINGS (see-through glass) ----
      const wins = windowLayout(def, fl);
      buildWallWithWindows(g, def, 'back', yBase, flH, wins.back, wallM, trimM);
      buildWallWithWindows(g, def, 'left', yBase, flH, wins.left, wallM, trimM);
      buildWallWithWindows(g, def, 'right', yBase, flH, wins.right, wallM, trimM);
      if (fl === 0) buildWallWithWindows(g, def, 'front', yBase, flH, wins.front, wallM, trimM, { door: true });
      else buildWallWithWindows(g, def, 'front', yBase, flH, wins.front, wallM, trimM, (def.id === 'wither' && fl === def.floors - 1) ? { door: true } : {});
      wins.all.forEach(wd => addGlassWindow(g, def, wd, yBase, flH, trimM));

      // Ceiling warm lantern block inside each floor
      addHouseBox(g, def, 0, yBase + flH - 0.36, 0, 1.1, 0.22, 1.1, winM);

      // ---- WORKING STAIRCASE TO NEXT FLOOR ----
      if (fl < def.floors - 1) {
        const steps = Math.ceil(flH / 0.29); // <= 0.29 rise per step -> smooth auto step-up!
        const stepH = flH / steps;
        const dirToBack = (fl % 2 === 0);
        const startZ = dirToBack ? (hd - wt - (def.isGhastHouse ? 2.6 : 1.8)) : (-hd + wt + (def.isGhastHouse ? 3.8 : 2.4));
        const endZ   = dirToBack ? (-hd + wt + (def.isGhastHouse ? 3.6 : 2.2)) : (hd - wt - (def.isGhastHouse ? 2.6 : 1.8));
        const stepSpan = Math.abs(endZ - startZ) / steps;
        for (let i = 0; i < steps; i++) {
          const t = (i + 0.5) / steps;
          const szPos = startZ + (endZ - startZ) * t;
          const syTop = yBase + (i + 1) * stepH;
          addHouseBox(g, def, stairX, syTop - 0.22, szPos, stairW, 0.22, stepSpan + 0.16, stairM, { platform: true });
        }
      }

      // ---- FURNITURE ON EACH FLOOR ----
      if (fl === 0) {
        // Rug in center
        addHouseBox(g, def, -0.8, 0.065, 0.5, def.isGhastHouse ? 4.8 : 3.2, 0.04, def.isGhastHouse ? 4.2 : 2.8, mat(def.rugCol));
        // KITCHEN (back-left)
        const fridgeLx = -hw + wt + 1.1;
        const fridgeLz = -hd + wt + 0.9;
        // v53: fridge with a real swinging door (opens when you press OPEN FRIDGE)
        fridgeDoor = buildFridge(g, def, fridgeLx, fridgeLz, fridgeM);
        const fridgeSign = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ map: makeSignTex('FRIDGE', 'Bottomless!', '#1b4965', '#9be7ff') }));
        const fp = localToWorld(def, fridgeLx, fridgeLz + 0.6);
        fridgeSign.scale.set(1.2, 0.34, 0.06);
        fridgeSign.position.set(fp.x, 2.75, fp.z);
        fridgeSign.rotation.y = def.yaw;
        g.add(fridgeSign);

        const stoveLx = fridgeLx + 2.2;
        const stoveLz = -hd + wt + 0.9;
        addHouseBox(g, def, stoveLx, 0, stoveLz, 2.1, 1.05, 1.1, stoveM);
        addHouseBox(g, def, stoveLx - 0.45, 1.06, stoveLz, 0.55, 0.06, 0.55, mat(0xff6b35, { emissive: 0xff4500, emissiveIntensity: 0.45 }));
        addHouseBox(g, def, stoveLx + 0.45, 1.06, stoveLz, 0.55, 0.06, 0.55, mat(0xff6b35, { emissive: 0xff4500, emissiveIntensity: 0.45 }));
        const stoveSign = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ map: makeSignTex('STOVE', '25 Dishes', '#7f1d1d', '#ffd43b') }));
        const sp = localToWorld(def, stoveLx, stoveLz + 0.6);
        stoveSign.scale.set(1.5, 0.38, 0.06);
        stoveSign.position.set(sp.x, 2.25, sp.z);
        stoveSign.rotation.y = def.yaw;
        g.add(stoveSign);

        // Dining table (where cooked dishes appear!)
        const tabLx = -hw + wt + 2.4;
        const tabLz = 0.6;
        addHouseBox(g, def, tabLx, 0, tabLz, 2.0, 0.92, 1.4, woodM);
        addHouseBox(g, def, tabLx - 1.35, 0, tabLz, 0.65, 0.55, 0.65, darkWoodM); // chair 1
        addHouseBox(g, def, tabLx + 1.35, 0, tabLz, 0.65, 0.55, 0.65, darkWoodM); // chair 2
        buildLivingRoom(g, def);
        if (def.floors === 2) buildSmallBathroom(g, def);
        decorateGroundFloor(g, def);
        decorateGroundMore(g, def);
        decorateFillGround(g, def);
        if (def.isGhastHouse) decorateFinalGhast(g, def);
        if (def.floors === 2) decorateFinalSmallBath(g, def);
        registerHouseSeats(def);
      } else if (fl === def.floors - 1) {
        buildBedroom(g, def, yBase, winM);
      } else {
        buildBathroom(g, def, yBase);
        decorateBathroom(g, def, yBase);
        decorateBathMore(g, def, yBase);
        decorateFillMiddle(g, def, yBase);
        decorateFinalMiddle(g, def, yBase);
      }
      if (false) {
        // Middle floor: themed Bed + Nightstand + Desk/Bookshelf
        const bedLx = -hw + wt + 2.0;
        const bedLz = -hd + wt + 1.5;
        addHouseBox(g, def, bedLx, yBase, bedLz, 2.6, 0.58, 1.6, mat(def.bedCol));
        addHouseBox(g, def, bedLx - 0.9, yBase + 0.58, bedLz, 0.65, 0.22, 1.35, mat(0xffffff)); // pillow
        // Nightstand + glowing lamp
        addHouseBox(g, def, bedLx + 1.9, yBase, bedLz, 0.85, 0.72, 0.85, darkWoodM);
        addHouseBox(g, def, bedLx + 1.9, yBase + 0.72, bedLz, 0.45, 0.55, 0.45, winM);
        // Bookshelf / desk on opposite corner
        addHouseBox(g, def, -hw + wt + 1.2, yBase, hd - wt - 1.2, 2.0, 1.7, 0.75, woodM);
        addHouseBox(g, def, -0.8, yBase + 0.01, 0.2, 2.8, 0.05, 2.2, mat(def.rugCol));
      }
    }

    // ---- ROOF ----
    addHouseBox(g, def, 0, totalH, 0, def.w + 1.2, 0.55, def.d + 1.2, roofM, { platform: true, ceil: true });
    addHouseBox(g, def, 0, totalH + 0.55, 0, def.w - 1.6, 0.7, def.d - 1.6, trimM, { platform: true });

    // ---- CHARACTER FACE EMBLEM ON FACADE (if applicable) ----
    if (def.face) {
      const fSize = def.isGhastHouse ? 3.8 : 2.5;
      const fMesh = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ map: makeFaceTex(def.face) }));
      const fp = localToWorld(def, 0, hd + 0.14);
      fMesh.scale.set(fSize, fSize, 0.16);
      fMesh.position.set(fp.x, totalH - fSize / 2 - 0.55, fp.z);
      fMesh.rotation.y = def.yaw;
      g.add(fMesh);
    }

    // ---- NAME SIGN ABOVE DOOR ----
    const signW = def.isGhastHouse ? 6.6 : 5.4;
    const signMesh = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({
      map: makeSignTex(def.title, def.sub, def.signBg, '#ffe066', '#ffffff')
    }));
    const spPos = localToWorld(def, 0, hd + 0.18);
    signMesh.scale.set(signW, 1.25, 0.16);
    signMesh.position.set(spPos.x, def.doorH + 0.85, spPos.z);
    signMesh.rotation.y = def.yaw;
    g.add(signMesh);

    // ---- AUTOMATIC DOUBLE SLIDING DOORS ----
    const doorGroup = new THREE.Group();
    const dp = localToWorld(def, 0, hd - wt / 2);
    doorGroup.position.set(dp.x, 0, dp.z);
    doorGroup.rotation.y = def.yaw;
    const leafW = def.doorW / 2 - 0.04;
    const doorMat = mat(def.isGhastHouse ? 0xdbe2eb : 0x7c4d25);
    const leftLeaf = new THREE.Mesh(BOX, doorMat);
    leftLeaf.scale.set(leafW, def.doorH - 0.06, 0.18);
    leftLeaf.position.set(-leafW / 2, def.doorH / 2, 0);
    const rightLeaf = new THREE.Mesh(BOX, doorMat);
    rightLeaf.scale.set(leafW, def.doorH - 0.06, 0.18);
    rightLeaf.position.set(leafW / 2, def.doorH / 2, 0);
    doorGroup.add(leftLeaf, rightLeaf);
    doorGroup.userData.noMerge = true;
    g.add(doorGroup);

    // World positions of fridge, stove, table top, and house bounding box
    const fridgeW = localToWorld(def, -hw + wt + 1.1, -hd + wt + 0.9);
    const stoveW  = localToWorld(def, -hw + wt + 3.3, -hd + wt + 0.9);
    const tableW  = localToWorld(def, -hw + wt + 2.4, 0.6);
    const tableTop = new THREE.Group();
    tableTop.position.set(tableW.x, 0.94, tableW.z);
    g.add(tableTop);

    const rot90 = Math.abs(Math.round(Math.sin(def.yaw))) === 1;
    const halfWx = (rot90 ? def.d : def.w) / 2;
    const halfWz = (rot90 ? def.w : def.d) / 2;

    // ---- PEEPHOLE panel inside, next to the front door ----
    const peekLx = -(def.doorW / 2) - (def.isGhastHouse ? 0.8 : 0.55);
    const peekY = def.isGhastHouse ? 2.5 : 1.7;
    addHouseBox(g, def, peekLx, peekY - 0.3, hd - wt - 0.08, 0.5, 0.66, 0.1, mat(0x2b2f38));
    addHouseBox(g, def, peekLx, peekY, hd - wt - 0.14, 0.26, 0.26, 0.06, new THREE.MeshBasicMaterial({ color: 0x9fd8ff }));
    const peekW = localToWorld(def, peekLx, hd - wt - 0.8);

    // ---- CAMERA monitor in the living room (front wall, left of door) ----
    ensurePeekRT();
    const monLx = -(def.doorW / 2) - (def.isGhastHouse ? 2.2 : 1.5);
    const monY = def.isGhastHouse ? 2.6 : 2.75;
    const monS = def.isGhastHouse ? 1.6 : 1.05;
    addHouseBox(g, def, monLx, monY - monS * 0.42, hd - wt - 0.62, monS * 1.15, monS * 0.95, 0.08, mat(0x1b1e26));
    const monitor = addLocalPlane(g, def, monLx, monY, hd - wt - 0.68, monS, monS * 0.8,
      new THREE.MeshBasicMaterial({ map: peek.rt.texture }), Math.PI);
    addLocalPlane(g, def, monLx, monY + monS * 0.55, hd - wt - 0.66, monS * 1.1, monS * 0.22,
      new THREE.MeshBasicMaterial({ map: makeRoomPlateTex('📹 CAMERA', '#1b1e26') }), Math.PI);

    // ---- DOORBELL next to the front door ----
    const bellLx = def.doorW / 2 + (def.isGhastHouse ? 0.9 : 0.65);
    const bellLz = hd + 0.12;
    const bellY = def.isGhastHouse ? 2.6 : 1.75;
    addHouseBox(g, def, bellLx, bellY - 0.28, bellLz, 0.42, 0.62, 0.16, mat(0x2b2f38));
    addHouseBox(g, def, bellLx, bellY - 0.08, bellLz + 0.1, 0.2, 0.2, 0.08, new THREE.MeshBasicMaterial({ color: 0xffd84a }));
    const bellPivot = new THREE.Group();
    const bp = localToWorld(def, bellLx, bellLz + 0.1);
    bellPivot.position.set(bp.x, bellY + 0.62, bp.z);
    const bellMesh = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: 0xf2c230, emissive: 0x6b4e00, emissiveIntensity: 0.3 }));
    bellMesh.scale.set(0.46, 0.4, 0.3);
    bellMesh.position.y = -0.2;
    bellPivot.add(bellMesh);
    const bellTop = new THREE.Mesh(BOX, mat(0x8a6a12));
    bellTop.scale.set(0.12, 0.14, 0.12); bellTop.position.y = 0.06;
    bellPivot.add(bellTop);
    bellPivot.userData.noMerge = true;
    bellMesh.userData.noMerge = true; bellTop.userData.noMerge = true;
    g.add(bellPivot);
    const bellW = localToWorld(def, bellLx, hd + 0.6);

    buildInteriorWalls(g, def);

    st.houses.push({
      def,
      bellPivot,
      bellWorld: new THREE.Vector3(bellW.x, 0, bellW.z),
      peekWorld: new THREE.Vector3(peekW.x, 0, peekW.z),
      monitor,
      doorWorld: new THREE.Vector3(dp.x, 0, dp.z),
      fridgeWorld: new THREE.Vector3(fridgeW.x, 0, fridgeW.z),
      fridgeDoor,
      stoveWorld: new THREE.Vector3(stoveW.x, 0, stoveW.z),
      tableTop,
      tableWorld: new THREE.Vector3(tableW.x, 0, tableW.z),
      figSpots: (() => {
        const big = !!def.isGhastHouse;
        const k = big ? 1.7 : 1.0;
        const shelfW = localToWorld(def, -(big ? 4.6 : 2.9), hd - wt - 0.55 * k);
        const nightW = localToWorld(def, -hw + wt + 2.4 * k + 0.9, -hd + wt + 0.9);
        const topFloorY = (def.floors - 1) * def.floorH;
        return [
          { key: def.id + ':table',      label: 'Dining Table', lx: tableW.x + 0.45, y: 0.94,             lz: tableW.z + 0.25, floorY: 0,         yaw: def.yaw },
          { key: def.id + ':shelf',      label: 'Bookshelf',    lx: shelfW.x,        y: 1.45,             lz: shelfW.z,        floorY: 0,         yaw: def.yaw + Math.PI },
          { key: def.id + ':nightstand', label: 'Nightstand',   lx: nightW.x,        y: topFloorY + 0.85, lz: nightW.z,        floorY: topFloorY, yaw: def.yaw }
        ];
      })(),
      leftLeaf, rightLeaf, leafW,
      doorOpen: 0,
      bounds: {
        x0: def.cx - halfWx, x1: def.cx + halfWx,
        z0: def.cz - halfWz, z1: def.cz + halfWz,
        yTop: totalH
      }
    });
  }

  function makeRadialTex(inner, mid) {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
    const c = cv.getContext('2d');
    const grd = c.createRadialGradient(64, 64, 2, 64, 64, 62);
    grd.addColorStop(0, inner);
    grd.addColorStop(0.35, mid);
    grd.addColorStop(1, 'rgba(255,170,60,0)');
    c.fillStyle = grd; c.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  let glowTex = null, poolTex = null;

  // ---- PORTRAITS: render each character's ORIGINAL blocky model into a canvas texture ----
  const portraitCache = new Map();
  function getPortraitTex(charName) {
    if (portraitCache.has(charName)) return portraitCache.get(charName);
    let tex = null;
    try {
      if (M.makeCharacter) {
        const RW = 256, RH = 256;
        const rr = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        rr.setSize(RW, RH, false);
        rr.outputColorSpace = THREE.SRGBColorSpace;
        const sc = new THREE.Scene();
        sc.add(new THREE.HemisphereLight(0xffffff, 0x8a7a6a, 1.8));
        const dl = new THREE.DirectionalLight(0xfff6e0, 2.0); dl.position.set(3, 5, 5); sc.add(dl);
        const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
        const ch = M.makeCharacterWithSkin ? M.makeCharacterWithSkin(charName, 'classic') : M.makeCharacter(charName);
        ch.rotation.y = 0.28;
        sc.add(ch);
        const box = new THREE.Box3().setFromObject(ch);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        const distMul = charName === 'Ghast' ? 2.2 : 2.05;
        cam.position.set(0, center.y + maxDim * 0.06, maxDim * distMul);
        cam.lookAt(0, center.y, 0);
        rr.render(sc, cam);
        const cv = document.createElement('canvas'); cv.width = RW; cv.height = RH;
        const c = cv.getContext('2d');
        // painted backdrop in soft character-neutral tones
        const bg = c.createLinearGradient(0, 0, 0, RH);
        bg.addColorStop(0, '#8fd0ff'); bg.addColorStop(1, '#d9f0c8');
        c.fillStyle = bg; c.fillRect(0, 0, RW, RH);
        c.drawImage(rr.domElement, 0, 0, RW, RH);
        rr.dispose();
        if (rr.forceContextLoss) rr.forceContextLoss();
        tex = new THREE.CanvasTexture(cv);
        tex.colorSpace = THREE.SRGBColorSpace;
      }
    } catch (e) { tex = null; }
    if (!tex) {
      const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
      const c = cv.getContext('2d');
      c.fillStyle = '#9fd3ff'; c.fillRect(0, 0, 64, 64);
      c.fillStyle = '#ffffff'; c.font = '900 12px sans-serif'; c.textAlign = 'center';
      c.fillText(charName.slice(0, 10), 32, 34);
      tex = new THREE.CanvasTexture(cv);
    }
    portraitCache.set(charName, tex);
    return tex;
  }

  function makeRoomPlateTex(text, bg) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
    const c = cv.getContext('2d');
    c.fillStyle = bg; c.fillRect(0, 0, 512, 96);
    c.strokeStyle = '#ffe066'; c.lineWidth = 7; c.strokeRect(5, 5, 502, 86);
    c.fillStyle = '#ffffff';
    let fs = 40;
    do { c.font = '900 ' + fs + 'px system-ui, sans-serif'; fs -= 2; } while (c.measureText(text).width > 480 && fs > 16);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, 256, 50);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // local-space plane facing +Z in house local coords (rotated with the house)
  function addLocalPlane(g, def, lx, y, lz, w, h, material, faceYaw = 0) {
    const p = localToWorld(def, lx, lz);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    m.position.set(p.x, y, p.z);
    m.rotation.y = def.yaw + faceYaw;
    g.add(m);
    return m;
  }

  const ROOM_THEME = {
    creeper:   { blanket: 0x1f6b1a, accent: 0x8dff6a, frame: 0x3b2a1a, plate: '#1e5c1a' },
    zombie:    { blanket: 0x1f6f7a, accent: 0x6cc24a, frame: 0x4a3520, plate: '#1b6361' },
    skeleton:  { blanket: 0xbdb7aa, accent: 0xffffff, frame: 0x6d6a64, plate: '#4a4843' },
    slime:     { blanket: 0x3f9a34, accent: 0xb8ff99, frame: 0x2b7a24, plate: '#2b7a24' },
    wither:    { blanket: 0x1a1a1e, accent: 0x6e2323, frame: 0x2a2a30, plate: '#1a1a1f' },
    enderman:  { blanket: 0x5f2c82, accent: 0xe056ff, frame: 0x120c1c, plate: '#2a123d' },
    pigman:    { blanket: 0xe89eb0, accent: 0xf0c435, frame: 0x7a5a12, plate: '#5e1e24' },
    ghast:     { blanket: 0x6fa8dc, accent: 0xffffff, frame: 0xb8c2cf, plate: '#5a6370' },
    herobrine: { blanket: 0x1d4ed8, accent: 0xf2c94c, frame: 0xf2c94c, plate: '#1c2a45' }
  };

  function buildBedroom(g, def, yBase, winM) {
    const th = ROOM_THEME[def.id] || ROOM_THEME.skeleton;
    const hw = def.w / 2, hd = def.d / 2, wt = 0.55;
    const big = !!def.isGhastHouse;
    const k = big ? 1.7 : 1.0; // Ghast-sized furniture
    const woodM = mat(0x8e5c2e);
    const darkWoodM = mat(0x5c3a1d);

    // Big themed bed against the back-left corner, headboard at the back wall
    const bedW = 2.4 * k, bedL = 3.4 * k;
    const bedLx = -hw + wt + bedW / 2 + 0.3;
    const bedLz = -hd + wt + bedL / 2 + 0.2;
    addHouseBox(g, def, bedLx, yBase, bedLz, bedW + 0.2, 0.42 * k, bedL + 0.2, darkWoodM);
    addHouseBox(g, def, bedLx, yBase + 0.42 * k, bedLz, bedW, 0.3 * k, bedL, mat(0xf4f1ea)); // mattress
    addHouseBox(g, def, bedLx, yBase + 0.70 * k, bedLz + bedL * 0.16, bedW + 0.04, 0.12 * k, bedL * 0.66, mat(th.blanket)); // blanket
    addHouseBox(g, def, bedLx, yBase + 0.72 * k, bedLz - bedL * 0.36, bedW * 0.7, 0.2 * k, bedL * 0.2, mat(0xffffff)); // pillow
    addHouseBox(g, def, bedLx, yBase, bedLz - bedL / 2 - 0.12, bedW + 0.3, 1.5 * k, 0.18, mat(def.trimCol)); // headboard

    // Nightstand + lamp
    const nsLx = bedLx + bedW / 2 + 0.75 * k;
    addHouseBox(g, def, nsLx, yBase, bedLz - bedL * 0.3, 0.85 * k, 0.75 * k, 0.85 * k, darkWoodM);
    addHouseBox(g, def, nsLx, yBase + 0.75 * k, bedLz - bedL * 0.3, 0.42 * k, 0.5 * k, 0.42 * k, winM);

    // Rug
    addHouseBox(g, def, bedLx + 0.6, yBase + 0.01, bedLz + bedL * 0.75, 3.2 * k, 0.04, 2.2 * k, mat(def.rugCol));

    // Themed decor
    const decLx = -hw + wt + 1.0 * k;
    const decLz = hd - wt - 1.0 * k;
    if (def.id === 'creeper') {
      addHouseBox(g, def, decLx, yBase, decLz, 0.9, 1.1, 0.9, mat(0x2e8222));
      addHouseBox(g, def, decLx + 1.0, yBase, decLz, 0.8, 0.8, 0.8, mat(0x3f9a34));
      addHouseBox(g, def, decLx, yBase + 1.1, decLz, 0.5, 0.3, 0.5, mat(0x1d1d1d));
    } else if (def.id === 'zombie') {
      addHouseBox(g, def, decLx, yBase, decLz, 1.0, 0.9, 1.0, mat(0x5a3b22));
      addHouseBox(g, def, decLx, yBase + 0.9, decLz, 1.2, 0.9, 1.2, mat(0x4c8a3a));
    } else if (def.id === 'skeleton') {
      addHouseBox(g, def, decLx, yBase, decLz, 2.0, 1.7, 0.7, woodM); // bookshelf
      for (let i = 0; i < 3; i++) addHouseBox(g, def, decLx - 0.6 + i * 0.6, yBase + 0.95, decLz + 0.05, 0.4, 0.55, 0.62, mat([0xd94f4f, 0x4f7fd9, 0xe0c040][i]));
      addHouseBox(g, def, decLx + 0.2, yBase + 1.72, decLz, 0.5, 0.45, 0.45, mat(0xf1efe8)); // skull
    } else if (def.id === 'slime') {
      addHouseBox(g, def, decLx, yBase, decLz, 1.3, 1.3, 1.3, mat(0x88f073, { transparent: true, opacity: 0.85 }));
      addHouseBox(g, def, decLx + 1.5, yBase, decLz + 0.2, 0.8, 0.8, 0.8, mat(0x6fdc5a, { transparent: true, opacity: 0.85 }));
    } else if (def.id === 'wither') {
      addHouseBox(g, def, decLx, yBase, decLz, 0.7, 1.4, 0.7, mat(0x15151a));
      addHouseBox(g, def, decLx, yBase + 1.4, decLz, 0.55, 0.55, 0.55, mat(0x2b2b31));
      addHouseBox(g, def, decLx + 1.1, yBase, decLz, 1.6, 0.25, 0.5, mat(0x8a8f99)); // stone sword on stand
      addHouseBox(g, def, decLx + 1.1, yBase + 0.25, decLz, 0.2, 0.6, 0.2, darkWoodM);
    } else if (def.id === 'enderman') {
      addHouseBox(g, def, decLx, yBase, decLz, 1.1, 1.1, 1.1, mat(0x1b1626));
      addHouseBox(g, def, decLx, yBase + 1.1, decLz, 0.6, 0.6, 0.6, mat(0x9c36b5, { emissive: 0xc04cff, emissiveIntensity: 0.8 }));
    } else if (def.id === 'pigman') {
      addHouseBox(g, def, decLx, yBase, decLz, 1.0, 1.0, 1.0, mat(0xf0c435, { emissive: 0x8a6a10, emissiveIntensity: 0.25 }));
      addHouseBox(g, def, decLx + 1.1, yBase, decLz, 0.8, 0.6, 0.8, mat(0xf0c435, { emissive: 0x8a6a10, emissiveIntensity: 0.25 }));
      addHouseBox(g, def, decLx + 2.4, yBase, decLz, 0.25, 1.8, 0.25, mat(0xf0c435)); // gold sword
    } else if (def.id === 'ghast') {
      addHouseBox(g, def, decLx, yBase, decLz, 2.6, 1.2, 1.6, mat(0xf4a6c8));
      addHouseBox(g, def, decLx, yBase + 1.2, decLz - 0.6, 2.6, 1.0, 0.4, mat(0xe58ab4));
    } else if (def.id === 'herobrine') {
      addHouseBox(g, def, decLx, yBase, decLz, 2.4, 0.9, 1.1, woodM); // teacher's desk
      addHouseBox(g, def, decLx + 0.3, yBase + 0.9, decLz, 0.7, 0.12, 0.5, mat(0xf7f1dc));
      addHouseBox(g, def, decLx - 0.7, yBase + 0.9, decLz, 0.25, 0.5, 0.25, mat(0xf2c94c, { emissive: 0xffd966, emissiveIntensity: 0.4 }));
    }

    // ---- Bedroom NAME PLATE on the front wall (inside); the fake door that used to be here is gone (v53) ----
    const doorLx = 0; // between the two front windows
    const doorW = big ? 3.2 : 1.7;
    const doorH = big ? 4.2 : 2.7;
    const frontIn = hd - wt;
    if (def.id === 'wither') {
      buildWitherBalcony(g, def, yBase);
    } else {
    // v53: the fake brown bedroom door (nothing behind it) is removed; only the name plate stays.
    st.removedFakeDoors = (st.removedFakeDoors || 0) + 1;
    }
    const plateW = big ? 4.6 : 3.2;
    const plate = addLocalPlane(g, def, doorLx, yBase + doorH + 0.55, frontIn - 0.16, plateW, plateW * 96 / 512,
      new THREE.MeshBasicMaterial({ map: makeRoomPlateTex(def.char.toUpperCase() + "'S ROOM", th.plate) }), Math.PI);

    // ---- Framed PORTRAIT on the left wall (-X), facing into the room ----
    const porSize = big ? 3.2 : 1.9;
    const porLz = big ? 0.35 : 0.35;
    const porY = yBase + (big ? 3.4 : 2.45);
    const leftIn = -hw + wt;
    const frameM = mat(th.frame);
    const mk = (lz, y, sz, sy, thick, off, m) => addHouseBox(g, def, leftIn + off + 0.05, y, lz, thick, sy, sz, m);
    mk(porLz, porY - porSize / 2 - 0.16, porSize + 0.32, porSize + 0.32, 0.1, 0.05, frameM);
    mk(porLz, porY - porSize / 2 - 0.08, porSize + 0.14, porSize + 0.14, 0.08, 0.09, mat(0xfff4cc));
    addLocalPlane(g, def, leftIn + 0.21, porY, porLz, porSize, porSize,
      new THREE.MeshBasicMaterial({ map: getPortraitTex(def.char) }), Math.PI / 2);
    addLocalPlane(g, def, leftIn + 0.22, porY - porSize / 2 - 0.44, porLz, porSize * 1.05, porSize * 1.05 * 96 / 512,
      new THREE.MeshBasicMaterial({ map: makeRoomPlateTex(def.char.toUpperCase(), th.plate) }), Math.PI / 2);
    decorateBedroom(g, def, yBase, winM);
    decorateBedroomMore(g, def, yBase, winM);
    decorateFillBedroom(g, def, yBase);
  }

  // ---- Merge static box meshes by material (fewer draw calls on phones) ----
  function mergeStaticMeshes(root) {
    root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const groups = new Map();
    const remove = [];
    root.traverse(o => {
      if (!o.isMesh || o.userData.noMerge) return;
      if (o.geometry !== BOX) return;
      const m = o.material;
      if (!m || Array.isArray(m) || m.transparent || m.map) return;
      if (!(m.isMeshLambertMaterial || m.isMeshBasicMaterial)) return;
      let p = o.parent, skip = false;
      while (p && p !== root) { if (p.userData && p.userData.noMerge) skip = true; p = p.parent; }
      if (skip) return;
      const key = m.uuid;
      if (!groups.has(key)) groups.set(key, { mat: m, geos: [] });
      const geo = o.geometry.clone();
      geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      groups.get(key).geos.push(geo);
      remove.push(o);
    });
    for (const o of remove) o.parent.remove(o);
    let merged = 0;
    for (const { mat: m, geos } of groups.values()) {
      if (geos.length < 2) {
        // put single ones back as-is (keep simple)
      }
      const geo = mergeGeoms(geos);
      if (!geo) continue;
      const mesh = new THREE.Mesh(geo, m);
      mesh.userData.noMerge = true;
      mesh.frustumCulled = false;
      if (m.side !== THREE.DoubleSide) { m.side = THREE.DoubleSide; m.needsUpdate = true; } // merged boxes must be visible from inside houses too
      root.add(mesh);
      merged += geos.length;
    }
    st.mergeInfo = { removed: remove.length, groups: groups.size };
  }
  function mergeGeoms(geos) {
    if (!geos.length) return null;
    const names = ['position', 'normal', 'uv'];
    const out = new THREE.BufferGeometry();
    for (const n of names) {
      if (!geos[0].attributes[n]) continue;
      const size = geos[0].attributes[n].itemSize;
      let total = 0;
      for (const g of geos) total += g.attributes[n].count;
      const arr = new Float32Array(total * size);
      let off = 0;
      for (const g of geos) { arr.set(g.attributes[n].array, off); off += g.attributes[n].array.length; }
      out.setAttribute(n, new THREE.BufferAttribute(arr, size));
    }
    if (geos[0].index) {
      let total = 0, vOff = 0;
      for (const g of geos) total += g.index.count;
      const idx = total > 65535 ? new Uint32Array(total) : new Uint16Array(total);
      let off = 0;
      for (const g of geos) {
        for (let i = 0; i < g.index.count; i++) idx[off + i] = g.index.array[i] + vOff;
        off += g.index.count;
        vOff += g.attributes.position.count;
      }
      out.setIndex(new THREE.BufferAttribute(idx, 1));
    }
    for (const g of geos) g.dispose();
    return out;
  }

  // ---- DOORBELL "ding-dong" ----
  function playDingDong() {
    try {
      const A = M.AudioSys;
      if (!A) return;
      if (A.init) A.init();
      const ac = A.ctx;
      if (!ac) return;
      if (ac.state === 'suspended') ac.resume();
      const dest = A.sfxGain || ac.destination;
      const t0 = ac.currentTime + 0.01;
      const note = (freq, start, dur, vol) => {
        [[1, 1], [2, 0.28], [3, 0.08]].forEach(([mult, amp]) => {
          const o = ac.createOscillator();
          const gn = ac.createGain();
          o.type = 'sine';
          o.frequency.value = freq * mult;
          gn.gain.setValueAtTime(0.0001, start);
          gn.gain.exponentialRampToValueAtTime(vol * amp, start + 0.015);
          gn.gain.exponentialRampToValueAtTime(0.0001, start + dur);
          o.connect(gn); gn.connect(dest);
          o.start(start); o.stop(start + dur + 0.05);
        });
      };
      note(659.25, t0, 0.9, 0.32);        // DING (E5)
      note(523.25, t0 + 0.55, 1.3, 0.32); // DONG (C5)
    } catch (e) {}
  }

  function localCharName() {
    const pm = M.playerMesh && M.playerMesh();
    return (pm && pm.userData && pm.userData.name) || '';
  }

  function ringDoorbell(houseId, fromRemote = false, ringerName = '') {
    const h = st.houses.find(x => x.def.id === houseId);
    if (!h) return;
    const now = performance.now();
    if (!fromRemote && now - st.lastBellAt < 1500) return;
    if (!fromRemote) st.lastBellAt = now;
    st.bellAnims.push({ pivot: h.bellPivot, t: 0 });
    const def = h.def;
    // distance from local player to this house door (world)
    const dwx = st.rot ? st.ox - h.doorWorld.z : h.doorWorld.x + st.ox;
    const dwz = st.rot ? st.oz + h.doorWorld.x : h.doorWorld.z + st.oz;
    const dist = Math.hypot(G.x - dwx, G.z - dwz);
    const isOwner = localCharName() === def.char;
    const nearby = inVillageWorld() && dist < 34;
    if (nearby || isOwner) {
      playDingDong();
      const who = ringerName ? ` (${ringerName})` : '';
      if (M.toast) M.toast(isOwner && !nearby ? `🔔 Ding-dong! Someone is at your house: ${def.title}!${who}` : `🔔 Ding-dong at ${def.title}!${who}`);
    }
    if (!fromRemote && Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'vbell', id: Coop.id, hid: houseId, n: '' });
    }
  }

  function addRoomLabel(g, def, lx, y, lz, text, bg, faceYaw) {
    return addLocalPlane(g, def, lx, y, lz, def.isGhastHouse ? 3.2 : 2.2, (def.isGhastHouse ? 3.2 : 2.2) * 96 / 512,
      new THREE.MeshBasicMaterial({ map: makeRoomPlateTex(text, bg) }), faceYaw);
  }

  // ---- LIVING ROOM (ground floor, front-left side) ----
  function buildLivingRoom(g, def) {
    const hw = def.w / 2, hd = def.d / 2, wt = 0.55;
    const big = !!def.isGhastHouse;
    const k = big ? 1.6 : 1.0;
    const sofaCol = def.id === 'ghast' ? 0x8fb8e8 : def.bedCol;
    const leftIn = -hw + wt;
    // Sofa against the left wall, facing +X into the room
    const sofaLz = big ? 4.6 : 2.9;
    const sofaLx = leftIn + 0.55 * k;
    addHouseBox(g, def, sofaLx, 0, sofaLz, 1.0 * k, 0.5 * k, 2.6 * k, mat(sofaCol));
    addHouseBox(g, def, leftIn + 0.2 * k, 0.5 * k, sofaLz, 0.3 * k, 0.75 * k, 2.6 * k, mat(sofaCol));
    addHouseBox(g, def, sofaLx, 0.5 * k, sofaLz - 1.3 * k, 1.0 * k, 0.45 * k, 0.25 * k, mat(def.trimCol));
    addHouseBox(g, def, sofaLx, 0.5 * k, sofaLz + 1.3 * k, 1.0 * k, 0.45 * k, 0.25 * k, mat(def.trimCol));
    // Coffee table + rug
    const ctLx = sofaLx + 1.7 * k;
    addHouseBox(g, def, ctLx - 0.3, 0.012, sofaLz, 3.4 * k, 0.03, 3.0 * k, mat(def.rugCol));
    addHouseBox(g, def, ctLx, 0, sofaLz, 1.1 * k, 0.45 * k, 1.3 * k, mat(0x8e5c2e));
    // TV on a stand, facing the sofa (-X)
    const tvLx = ctLx + 1.6 * k;
    addHouseBox(g, def, tvLx, 0, sofaLz, 0.6 * k, 0.55 * k, 1.8 * k, mat(0x3a2a1c));
    addHouseBox(g, def, tvLx, 0.55 * k, sofaLz, 0.16, 1.15 * k, 2.0 * k, mat(0x111318));
    addHouseBox(g, def, tvLx - 0.1, 0.62 * k, sofaLz, 0.04, 1.0 * k, 1.84 * k, new THREE.MeshBasicMaterial({ color: 0x5fb8ff }));
    // Plant in the corner
    const plLx = leftIn + 0.6 * k, plLz = hd - wt - 0.6 * k;
    addHouseBox(g, def, plLx, 0, plLz, 0.55 * k, 0.5 * k, 0.55 * k, mat(0xb5651d));
    addHouseBox(g, def, plLx, 0.5 * k, plLz, 0.9 * k, 0.9 * k, 0.9 * k, mat(0x3f9a34));
    // Bookshelf against the front wall, left of the door
    const bsLx = -(def.doorW / 2) - (big ? 2.2 : 1.5);
    addHouseBox(g, def, bsLx, 0, hd - wt - 0.35 * k, 1.6 * k, 1.8 * k, 0.55 * k, mat(0x8e5c2e));
    for (let i = 0; i < 3; i++) addHouseBox(g, def, bsLx - 0.5 * k + i * 0.5 * k, 0.95 * k, hd - wt - 0.35 * k, 0.36 * k, 0.6 * k, 0.5 * k, mat([0xd94f4f, 0x4f7fd9, 0xe0c040][i]));
    addRoomLabel(g, def, bsLx, (big ? 3.4 : 2.35), hd - wt - 0.05, 'LIVING ROOM', '#3b4a2a', Math.PI);
  }

  // ---- BATHROOM ----
  function buildBathroom(g, def, yBase) {
    const hw = def.w / 2, hd = def.d / 2, wt = 0.55;
    const big = !!def.isGhastHouse;
    const k = big ? 1.6 : 1.0;
    const leftIn = -hw + wt;
    const white = mat(0xf7f9fb);
    const tile = mat(0xbfe3f2);
    // tiled floor patch
    addHouseBox(g, def, leftIn + 2.2 * k, yBase + 0.005, -hd + wt + 2.0 * k, 4.2 * k, 0.02, 3.6 * k, tile);
    // Bathtub along the back wall
    const tubLx = leftIn + 1.5 * k, tubLz = -hd + wt + 0.8 * k;
    addHouseBox(g, def, tubLx, yBase, tubLz, 2.6 * k, 0.75 * k, 1.3 * k, white);
    addHouseBox(g, def, tubLx, yBase + 0.55 * k, tubLz, 2.2 * k, 0.22 * k, 0.95 * k, mat(0x6cc6f0)); // water
    addHouseBox(g, def, tubLx - 1.1 * k, yBase + 0.75 * k, tubLz - 0.45 * k, 0.1, 0.7 * k, 0.1, mat(0xb0b8c0)); // shower pipe
    addHouseBox(g, def, tubLx - 1.1 * k, yBase + 1.4 * k, tubLz - 0.2 * k, 0.1, 0.1, 0.55 * k, mat(0xb0b8c0));
    addHouseBox(g, def, tubLx - 1.1 * k, yBase + 1.32 * k, tubLz + 0.05 * k, 0.3 * k, 0.1, 0.3 * k, mat(0xc8d0d8)); // shower head
    // Toilet
    const toLx = leftIn + 3.7 * k, toLz = -hd + wt + 0.75 * k;
    addHouseBox(g, def, toLx, yBase, toLz + 0.15 * k, 0.7 * k, 0.55 * k, 0.85 * k, white);
    addHouseBox(g, def, toLx, yBase + 0.55 * k, toLz - 0.35 * k, 0.75 * k, 0.9 * k, 0.3 * k, white); // tank
    addHouseBox(g, def, toLx, yBase + 0.55 * k, toLz + 0.2 * k, 0.76 * k, 0.08 * k, 0.8 * k, mat(0xe3e8ee)); // seat
    // Sink with mirror on the left wall
    const siLz = 0.4;
    addHouseBox(g, def, leftIn + 0.45 * k, yBase, siLz, 0.8 * k, 0.95 * k, 1.1 * k, white);
    addHouseBox(g, def, leftIn + 0.45 * k, yBase + 0.95 * k, siLz, 0.6 * k, 0.06, 0.8 * k, mat(0x9fd8f5));
    addLocalPlane(g, def, leftIn + 0.06, yBase + 1.75 * k, siLz, 1.0 * k, 1.2 * k, new THREE.MeshBasicMaterial({ color: 0xcfefff }), Math.PI / 2);
    addHouseBox(g, def, leftIn + 0.04, yBase + 1.75 * k - 0.65 * k, siLz, 0.05, 1.3 * k, 1.1 * k, mat(0x8e5c2e));
    addRoomLabel(g, def, leftIn + 0.06, yBase + (big ? 4.3 : 3.0), siLz, 'BATHROOM', '#1f5f7a', Math.PI / 2);
  }

  // Small bathroom on the ground floor for 2-floor houses (front-right corner)
  function buildSmallBathroom(g, def) {
    const hw = def.w / 2, hd = def.d / 2, wt = 0.55;
    const big = !!def.isGhastHouse;
    const k = big ? 1.5 : 0.9;
    const white = mat(0xf7f9fb);
    // Put it in the front-left? Living room is front-left. Use back-right is stairs. Use right side front area near door right side.
    const bx = hw - wt - 1.0 * k;
    const bz = hd - wt - 1.2 * k;
    // stairs occupy right side; place bathroom at back... kitchen is back-left. Use area right of dining but left of stairs.
    // Shifted left so the toilet/sink stay clear of the staircase on the right wall.
    const cx = big ? 1.8 : 1.32;
    const cz = -hd + wt + 0.9 * k;
    addHouseBox(g, def, cx, 0.005, cz, 3.0 * k, 0.02, 1.8 * k, mat(0xbfe3f2));
    // tub
    addHouseBox(g, def, cx - 0.9 * k, 0, cz, 1.5 * k, 0.6 * k, 1.1 * k, white);
    addHouseBox(g, def, cx - 0.9 * k, 0.45 * k, cz, 1.2 * k, 0.16 * k, 0.8 * k, mat(0x6cc6f0));
    // toilet
    addHouseBox(g, def, cx + 0.7 * k, 0, cz, 0.6 * k, 0.5 * k, 0.75 * k, white);
    addHouseBox(g, def, cx + 0.7 * k, 0.5 * k, cz - 0.32 * k, 0.64 * k, 0.7 * k, 0.25 * k, white);
    // sink
    addHouseBox(g, def, cx + 0.7 * k, 0, cz + 1.3 * k, 0.7 * k, 0.85 * k, 0.55 * k, white);
    addLocalPlane(g, def, cx + 0.7 * k, 1.55 * k, -hd + wt + 0.05, 0.8 * k, 0.9 * k, new THREE.MeshBasicMaterial({ color: 0xcfefff }), 0);
    addRoomLabel(g, def, cx, (big ? 3.2 : 2.3), -hd + wt + 0.06, 'BATHROOM', '#1f5f7a', 0);
    void bx; void bz;
  }

  // ---- DOOR PEEPHOLE + CAMERA MONITOR ----
  const peek = { rt: null, cam: null, house: null, open: false, lastRender: 0, el: null, cv: null };
  function ensurePeekRT() {
    if (peek.rt) return;
    peek.rt = new THREE.WebGLRenderTarget(192, 192, { depthBuffer: true });
    peek.rt.texture.colorSpace = THREE.SRGBColorSpace;
    peek.cam = new THREE.PerspectiveCamera(95, 1, 0.1, 60);
  }
  function vLocalToWorld(lx, lz) {
    return st.rot ? { x: st.ox - lz, z: st.oz + lx } : { x: lx + st.ox, z: lz + st.oz };
  }
  function renderPeek(h) {
    const renderer = M.renderer;
    if (!renderer || !h) return;
    ensurePeekRT();
    const def = h.def;
    const hd = def.d / 2;
    const eye = localToWorld(def, 0, hd + 0.45);
    const look = localToWorld(def, 0, hd + 9);
    const ew = vLocalToWorld(eye.x, eye.z);
    const lw = vLocalToWorld(look.x, look.z);
    const y = def.isGhastHouse ? 2.6 : 1.65;
    peek.cam.position.set(ew.x, y, ew.z);
    peek.cam.lookAt(lw.x, y - 0.35, lw.z);
    const hidden = [];
    for (const hh of st.houses) {
      if (hh.monitor && hh.monitor.visible) { hh.monitor.visible = false; hidden.push(hh.monitor); }
    }
    const prevTarget = renderer.getRenderTarget();
    renderer.setRenderTarget(peek.rt);
    renderer.render(scene, peek.cam);
    renderer.setRenderTarget(prevTarget);
    hidden.forEach(m => { m.visible = true; });
    peek.house = h;
  }
  function drawFisheye() {
    if (!peek.cv || !peek.rt) return;
    const renderer = M.renderer;
    const N = 192;
    const buf = new Uint8Array(N * N * 4);
    renderer.readRenderTargetPixels(peek.rt, 0, 0, N, N, buf);
    const c = peek.cv.getContext('2d');
    const img = c.createImageData(N, N);
    const R = N / 2;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const dx = (x + 0.5 - R) / R, dy = (y + 0.5 - R) / R;
        const r = Math.hypot(dx, dy);
        const o = (y * N + x) * 4;
        if (r > 1) { img.data[o + 3] = 255; continue; }
        // slight barrel distortion
        const rr = r * (0.78 + 0.22 * r * r);
        const sx = dx / (r || 1) * rr, sy = dy / (r || 1) * rr;
        const tx = Math.min(N - 1, Math.max(0, Math.floor((sx * 0.5 + 0.5) * N)));
        const ty = Math.min(N - 1, Math.max(0, Math.floor((0.5 - sy * 0.5) * N))); // flip Y
        const si = (ty * N + tx) * 4;
        const vig = r > 0.82 ? Math.max(0, 1 - (r - 0.82) / 0.18) : 1;
        img.data[o] = buf[si] * vig;
        img.data[o + 1] = buf[si + 1] * vig;
        img.data[o + 2] = buf[si + 2] * vig;
        img.data[o + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
  }
  function ensurePeekEl() {
    if (peek.el) return;
    const el = document.createElement('div');
    el.id = 'vPeekOverlay';
    el.className = 'hidden';
    el.innerHTML = '<div class="vpeek-wrap"><canvas id="vPeekCanvas" width="192" height="192"></canvas><div class="vpeek-label">👁️ PEEPHOLE</div><button id="vPeekClose">✖ CLOSE</button></div>';
    document.body.appendChild(el);
    const css = document.createElement('style');
    css.textContent = `
#vPeekOverlay{position:fixed;inset:0;z-index:58;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;}
#vPeekOverlay.hidden{display:none!important;}
.vpeek-wrap{display:flex;flex-direction:column;align-items:center;gap:8px;}
#vPeekCanvas{width:min(72vmin,420px);height:min(72vmin,420px);border-radius:50%;border:8px solid #2b2f38;box-shadow:0 0 0 4px #8a8f99, 0 10px 40px rgba(0,0,0,.6);background:#000;image-rendering:auto;}
.vpeek-label{color:#fff;font:900 16px system-ui,sans-serif;}
#vPeekClose{border:none;border-radius:12px;padding:8px 18px;background:#e03131;color:#fff;font:900 14px system-ui,sans-serif;cursor:pointer;}
`;
    document.head.appendChild(css);
    el.querySelector('#vPeekClose').onclick = (e) => { e.stopPropagation(); closePeek(); };
    el.onclick = (e) => { if (e.target === el) closePeek(); };
    peek.el = el;
    peek.cv = el.querySelector('#vPeekCanvas');
  }
  function openPeek(h) {
    ensurePeekEl();
    peek.open = true;
    peek.house = h;
    peek.el.classList.remove('hidden');
    renderPeek(h);
    drawFisheye();
  }
  function closePeek() {
    peek.open = false;
    if (peek.el) peek.el.classList.add('hidden');
  }

  function buildStreetLamp(g, x, z) {
    const poleM = mat(0x3a404a);
    // Bright warm lamp head (unlit material so it stays bright at night)
    const lampM = new THREE.MeshBasicMaterial({ color: 0xffe8a3 });
    if (dayNight) {
      dayNight.registerNightLight({ mat: lampM, dayHex: 0xd9c58a, nightHex: 0xfff7d0 });
    }
    const pole = new THREE.Mesh(BOX, poleM); pole.scale.set(0.32, 4.6, 0.32); pole.position.set(x, 2.3, z); g.add(pole);
    const cap  = new THREE.Mesh(BOX, poleM); cap.scale.set(0.95, 0.22, 0.95); cap.position.set(x, 4.78, z); g.add(cap);
    const glow = new THREE.Mesh(BOX, lampM); glow.scale.set(0.78, 0.74, 0.78); glow.position.set(x, 4.3, z); g.add(glow);

    // Bloom-like halo sprite around the lamp head
    if (!glowTex) glowTex = makeRadialTex('rgba(255,250,220,1)', 'rgba(255,205,110,0.55)');
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, transparent: true, opacity: 0, depthWrite: false,
      blending: THREE.AdditiveBlending
    }));
    halo.scale.set(4.2, 4.2, 1);
    halo.position.set(x, 4.3, z);
    g.add(halo);
    st.glowSprites.push(halo);

    // Fake warm light pool on the ground / road (cheap on phones, no extra lights)
    if (!poolTex) poolTex = makeRadialTex('rgba(255,226,150,0.95)', 'rgba(255,190,90,0.55)');
    const poolMat = new THREE.MeshBasicMaterial({
      map: poolTex, transparent: true, opacity: 0, depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), poolMat);
    pool.rotation.x = -Math.PI / 2;
    // stretch toward the road (road is at local x = 0)
    pool.scale.set(11.5, 9.5, 1);
    pool.position.set(x + (x < 0 ? 1.6 : -1.6), 0.1, z);
    g.add(pool);
    st.poolMats.push(poolMat);
    st.lamps.push({ x, z });
  }

  // Desert decor instead of trees: the Monster School is in a desert.
  const DESERT_CACTUS_MAT = mat(0x2e8b38); // same cactus green as the school arena cacti
  function buildTree(g, x, z, i = 0) {
    if (i % 3 === 2) { buildDeadBush(g, x, z); return; }
    const cactusMat = DESERT_CACTUS_MAT;
    const h = 2.6 + (i % 3) * 0.7;
    const a = new THREE.Mesh(BOX, cactusMat); a.scale.set(0.7, h, 0.7); a.position.set(x, h / 2, z); g.add(a);
    const b = new THREE.Mesh(BOX, cactusMat); b.scale.set(0.5, 0.45, 0.45); b.position.set(x + 0.6, h * 0.55, z); g.add(b);
    const c = new THREE.Mesh(BOX, cactusMat); c.scale.set(0.45, 0.9, 0.45); c.position.set(x + 0.8, h * 0.55 + 0.25, z); g.add(c);
    const d = new THREE.Mesh(BOX, cactusMat); d.scale.set(0.5, 0.4, 0.45); d.position.set(x - 0.6, h * 0.4, z); g.add(d);
    const e = new THREE.Mesh(BOX, cactusMat); e.scale.set(0.45, 0.8, 0.45); e.position.set(x - 0.8, h * 0.4 + 0.2, z); g.add(e);
  }
  function buildDeadBush(g, x, z) {
    const m = mat(0x8a6a3c);
    const a = new THREE.Mesh(BOX, m); a.scale.set(0.9, 0.7, 0.9); a.position.set(x, 0.35, z); g.add(a);
    const b = new THREE.Mesh(BOX, m); b.scale.set(0.18, 0.9, 0.18); b.position.set(x + 0.35, 0.8, z + 0.1); b.rotation.z = -0.5; g.add(b);
    const c = new THREE.Mesh(BOX, m); c.scale.set(0.18, 0.8, 0.18); c.position.set(x - 0.35, 0.75, z - 0.1); c.rotation.z = 0.5; g.add(c);
  }

  // Village ground material. Desert sand matching the school ground (arenas.js sand = 0xe6d29b).
  // Swap point for seasonal variants (e.g. snow): change the colours here only.
  function villageGroundColors() {
    return isWinter()
      ? { ground: 0xf0f6fc, accent: 0xddeaf7, edge: 0xc8dcf0 }
      : { ground: 0xe6d29b, accent: 0xd8bf80, edge: 0xd8bf80 };
  }
  function makeVillageGroundMaterial() {
    return mat(villageGroundColors().ground);
  }

  // ---- MAIN VILLAGE ARENA BUILDER ----
  function buildVillage(g, opts = {}) {
    const attached = !!opts.attached;
    st.ox = attached ? (opts.ox != null ? opts.ox : 30) : 0;
    st.oz = attached ? (opts.oz != null ? opts.oz : 8) : 0;
    st.rot = attached;
    st.built = true;
    st.seats = []; st.bathDoors = [];
    if (typeof rest !== 'undefined') rest.seat = null;
    st.lamps = []; st.glowSprites = []; st.poolMats = []; st.lampLights = [];
    st.bellAnims = []; st.nearBell = null;
    const platStart = W.platforms.length;
    const root = new THREE.Group();
    st.root = root;
    root.position.set(st.ox, 0, st.oz);
    if (st.rot) root.rotation.y = -Math.PI / 2;
    g.add(root);
    g = root;
    st.houses = [];
    st.wallBoxes = [];
    st.ceilBoxes = [];
    st.cooking = null;
    st.nearFridge = null;
    st.nearStove = null;
    if (st.headSprite && st.headSprite.parent) st.headSprite.parent.remove(st.headSprite);
    st.headSprite = null;
    if (st.heldDish && st.heldDish.mesh && st.heldDish.mesh.parent) st.heldDish.mesh.parent.remove(st.heldDish.mesh);
    st.heldDish = null;
    st.heldIngs = [];
    closeModal();

    // Desert terrain (sand, same colour as the school desert)
    const grassM = makeVillageGroundMaterial();
    const ground = new THREE.Mesh(BOX, grassM);
    if (attached) {
      // Only the village side: local x from -22 (world x ~ 22, just past the school) outward.
      // Top sits 3 cm below the desert floor so there is no z-fighting where they overlap.
      ground.scale.set(112, 1.0, 170);
      ground.position.set(34, -0.53, -46);
    } else {
      ground.scale.set(140, 1.0, 160);
      ground.position.set(0, -0.5, -48);
    }
    g.add(ground);
    W.platforms.push({ x: 0, y: 0, z: -48, sx: 140, sy: 1.0, sz: 160, type: 'solid' });

    // Straight Village Road with stone curbs and dashed center line!
    const roadM = mat(0x464b54);
    const curbM = mat(villageGroundColors().edge); // sandstone or snow path edges
    const lineM = mat(0xffe066);
    const road = new THREE.Mesh(BOX, roadM);
    road.scale.set(7.6, 0.08, 102);
    road.position.set(0, 0.04, -38);
    g.add(road);
    for (const sx of [-4.05, 4.05]) {
      const curb = new THREE.Mesh(BOX, curbM);
      curb.scale.set(0.5, 0.14, 102);
      curb.position.set(sx, 0.07, -38);
      g.add(curb);
    }
    // Dashed center line
    for (let z = 9; z >= -86; z -= 4.2) {
      const dash = new THREE.Mesh(BOX, lineM);
      dash.scale.set(0.32, 0.09, 2.2);
      dash.position.set(0, 0.055, z);
      g.add(dash);
    }

    // Welcome arch sign at village entrance
    const archPoleL = new THREE.Mesh(BOX, mat(0x6e472b)); archPoleL.scale.set(0.5, 5.2, 0.5); archPoleL.position.set(-4.3, 2.6, 9); g.add(archPoleL);
    const archPoleR = new THREE.Mesh(BOX, mat(0x6e472b)); archPoleR.scale.set(0.5, 5.2, 0.5); archPoleR.position.set( 4.3, 2.6, 9); g.add(archPoleR);
    const archSign = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({
      map: makeWelcomeTex()
    }));
    archSign.scale.set(9.2, 1.6, 0.25);
    archSign.position.set(0, 5.4, 9);
    g.add(archSign);

    // Streetlamps along both sides of the road
    for (let z = 4; z >= -82; z -= 14) {
      buildStreetLamp(g, -4.8, z);
      buildStreetLamp(g,  4.8, z);
    }

    // Sandstone accent patches on the desert floor
    const accentM = mat(villageGroundColors().accent);
    for (let i = 0; i < 16; i++) {
      const ax = (i % 2 ? 1 : -1) * (8 + ((i * 7) % 14));
      const az = 4 - i * 6.3;
      if (Math.abs(ax) < 6) continue;
      const patch = new THREE.Mesh(BOX, accentM);
      patch.scale.set(2.2 + (i % 3), 0.05, 1.8 + (i % 2));
      patch.position.set(ax + (ax < 0 ? -14 : 14), 0.0, az);
      g.add(patch);
    }

    // Decorative trees around village perimeter (kept clear of every house wall, incl. Ghast's XL house)
    function placeSafeTree(tx, tz, variant) {
      for (const def of HOUSE_DEFS) {
        const pad = 3.2;
        if (Math.abs(tx - def.cx) < def.w / 2 + pad && Math.abs(tz - def.cz) < def.d / 2 + pad) {
          tx = tx >= def.cx ? (def.cx + def.w / 2 + pad + 0.6) : (def.cx - def.w / 2 - pad - 0.6);
        }
      }
      buildTree(g, tx, tz, variant);
    }
    for (let z = 6; z >= -98; z -= 18) {
      placeSafeTree(-26, z, Math.round(-z / 18));
      placeSafeTree( 30, z, Math.round(-z / 18) + 1);
    }
    buildTree(g, -13, -104, 2);
    buildTree(g,  13, -104, 0);

    // Fluffy blocky clouds high up (tinted by day/night!)
    const cloudM = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let i = 0; i < 14; i++) {
      const cm = new THREE.Mesh(BOX, cloudM);
      cm.scale.set(9 + (i % 4) * 3, 1.2, 4.5 + (i % 3) * 2);
      cm.position.set(((i * 31) % 120) - 60, 26 + (i % 3) * 2.2, ((i * 23) % 120) - 96);
      g.add(cm);
    }

    // Build all 9 character houses!
    HOUSE_DEFS.forEach(def => buildHouse(g, def));

    // Single reusable warm interior light (follows whichever house the player is inside -> fast on phones!)
    st.interiorLight = new THREE.PointLight(0xffe0a3, 0, 18);
    g.add(st.interiorLight);

    if (attached) {
      // Connector road from the schoolyard (in front of the school entrance) to the village entrance
      const connM = mat(0x464b54);
      // local coords: entrance arch at z=9; schoolyard is toward local +z... compute in world then convert
      // world connector: from (6, 8) to village entrance world (ox - 9, oz) = (21, 8)
      const c0 = 5.5, c1 = st.ox - 9.2; // world x range
      const cw = Math.max(1, c1 - c0);
      const conn = new THREE.Mesh(BOX, connM);
      // convert world center to local: local = (wz - oz, ox - wx)
      const wcx = (c0 + c1) / 2, wcz = st.oz;
      conn.scale.set(7.6, 0.08, cw + 0.4); // local z axis == world x axis after rotation
      conn.position.set(wcz - st.oz, 0.04, st.ox - wcx);
      root.add(conn);
      for (const s of [-1, 1]) {
        const curb = new THREE.Mesh(BOX, curbM);
        curb.scale.set(0.5, 0.14, cw + 0.4);
        curb.position.set(wcz - st.oz + s * 4.05, 0.07, st.ox - wcx);
        root.add(curb);
      }
      if (scene.fog) { scene.fog.near = Math.max(scene.fog.near, 90); scene.fog.far = Math.max(scene.fog.far, 280); }
    }

    // Shared lamp lights (only 3 PointLights, moved to the lamps nearest the player)
    for (let i = 0; i < 3; i++) {
      const pl = new THREE.PointLight(0xffc978, 0, 17, 1.4);
      root.add(pl);
      st.lampLights.push(pl);
    }

    mergeStaticMeshes(root);

    // Move village platforms into world space
    for (let i = platStart; i < W.platforms.length; i++) {
      const p = W.platforms[i];
      if (st.rot) {
        const lx = p.x, lz = p.z;
        p.x = st.ox - lz; p.z = st.oz + lx;
        const t = p.sx; p.sx = p.sz; p.sz = t;
      } else { p.x += st.ox; p.z += st.oz; }
    }

    // New Year / Winter Town Square (only in Winter mode!)
    if (!ny) ny = createNyVillage(M, Coop, ctx, dayNight, api);
    if (isWinter()) ny.build(g);
    else ny.cleanup();
    if (window.__mspWinter && window.__mspWinter.rebuildAllPlacedFigurines) {
      window.__mspWinter.rebuildAllPlacedFigurines(api);
    }

    // Spawn player at start of the village road looking down the line of houses
    if (!attached) {
    G.x = 0; G.y = 0.25; G.z = 5.5; G.facing = Math.PI;
    G.cp = { x: 0, y: 0.25, z: 5.5 };
    }
    updateBasketHud();
  }

  // ---- HORIZONTAL WALL & CEILING COLLISION (Ghast-safe!) ----
  function resolveCollisions() {
    const pm = M.playerMesh && M.playerMesh();
    const isGhast = pm && pm.userData && pm.userData.name === 'Ghast';
    const r = isGhast ? 0.88 : 0.42;
    const h = isGhast ? 2.85 : 1.75;
    // Compute both local coords BEFORE writing either (PLZ depends on G.x!)
    const lx0 = PLX(), lz0 = PLZ();
    G.x = lx0; G.z = lz0;
    try {
      resolveCollisionsLocal(r, h);
    } finally {
      if (st.rot) { const lx = G.x, lz = G.z; G.x = st.ox - lz; G.z = st.oz + lx; }
      else { G.x += st.ox; G.z += st.oz; }
    }
  }
  function resolveCollisionsLocal(r, h) {

    for (const b of st.wallBoxes) {
      // Vertical overlap check
      if (G.y + h <= b.y0 + 0.08 || G.y >= b.y1 - 0.12) continue;
      const cx = Math.max(b.x0, Math.min(G.x, b.x1));
      const cz = Math.max(b.z0, Math.min(G.z, b.z1));
      const dx = G.x - cx;
      const dz = G.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        if (d2 > 1e-6) {
          const d = Math.sqrt(d2);
          G.x += (dx / d) * (r - d);
          G.z += (dz / d) * (r - d);
        } else {
          // Inside AABB: push out along shallowest axis
          const penL = Math.abs(G.x - b.x0);
          const penR = Math.abs(b.x1 - G.x);
          const penF = Math.abs(b.z1 - G.z);
          const penB = Math.abs(G.z - b.z0);
          const m = Math.min(penL, penR, penF, penB);
          if (m === penL) G.x = b.x0 - r;
          else if (m === penR) G.x = b.x1 + r;
          else if (m === penB) G.z = b.z0 - r;
          else G.z = b.z1 + r;
        }
      }
    }

    // Ceiling upward block (prevents flying through solid floor slabs outside stairwell holes)
    if (G.vy > 0) {
      for (const c of st.ceilBoxes) {
        if (G.x + r * 0.7 > c.x0 && G.x - r * 0.7 < c.x1 && G.z + r * 0.7 > c.z0 && G.z - r * 0.7 < c.z1) {
          if (G.y + h > c.y && G.y + h < c.y + 0.65) {
            G.y = c.y - h;
            G.vy = 0;
          }
        }
      }
    }
  }

  function findHouseContaining(x, z, pad = 0) {
    for (const h of st.houses) {
      const b = h.bounds;
      if (x >= b.x0 - pad && x <= b.x1 + pad && z >= b.z0 - pad && z <= b.z1 + pad) return h;
    }
    return null;
  }

  // Keep camera inside the house when player walks indoors so walls never block view!
  function updateCamera() {
    if (!inVillageWorld() || !st.built) return;
    const h = findHouseContaining(PLX(), PLZ(), -0.1);
    if (!h) return;
    const c = camera.position;
    camToLocal(c);
    const wantDist = h.def.isGhastHouse ? 5.6 : 3.9;
    const dx = c.x - PLX(), dz = c.z - PLZ();
    const dist = Math.hypot(dx, dz);
    if (dist > wantDist) {
      c.x = PLX() + (dx / dist) * wantDist;
      c.z = PLZ() + (dz / dist) * wantDist;
    }
    const pad = 0.75;
    c.x = Math.max(h.bounds.x0 + pad, Math.min(h.bounds.x1 - pad, c.x));
    c.z = Math.max(h.bounds.z0 + pad, Math.min(h.bounds.z1 - pad, c.z));
    const curFloor = Math.max(0, Math.min(h.def.floors - 1, Math.floor((G.y + 0.5) / h.def.floorH)));
    const ceilY = (curFloor + 1) * h.def.floorH - 0.55;
    if (c.y > ceilY) c.y = ceilY;
    // Camera position is still in village-local space here; move it back to world
    // BEFORE lookAt, and aim at the player's WORLD position (attached village is rotated).
    camToWorld(c);
    const tgt = { x: PLX(), z: PLZ() };
    camToWorld(tgt);
    camera.lookAt(tgt.x, G.y + (h.def.isGhastHouse ? 1.8 : 1.3), tgt.z);
  }

  function updateBathDoors(dt) {
    if (!st.bathDoors) return;
    const px = PLX(), pz = PLZ();
    for (const d of st.bathDoors) {
      const near = Math.hypot(px - d.x, pz - d.z) < (3.0) && Math.abs(G.y - d.y) < 3.2;
      d.open += ((near ? 1 : 0) - d.open) * Math.min(1, dt * 6);
      d.pivot.rotation.y = d.baseYaw === undefined ? (d.baseYaw = d.pivot.rotation.y) + d.sign * d.open * 1.75 : d.baseYaw + d.sign * d.open * 1.75;
    }
  }

  function update(dt) {
    if (!inVillageWorld() || !st.built) return;
    updateRest(dt);
    updateBathDoors(dt);
    updateFridgeDoors(dt);
    updateSteam(dt);

    resolveCollisions();
    if (ny) ny.update(dt);

    // Update automatic doors & nearest fridge/stove
    let bestF = null, bestFD = 999;
    let bestS = null, bestSD = 999;
    const px = PLX(), pz = PLZ();
    const inHouse = findHouseContaining(px, pz, 0.2);

    if (st.interiorLight) {
      if (inHouse) {
        const nf = dayNight ? dayNight.getNightFactor() : 0;
        st.interiorLight.position.set(inHouse.def.cx, G.y + 2.6, inHouse.def.cz);
        st.interiorLight.intensity = 0.8 + nf * 1.4;
      } else {
        st.interiorLight.intensity = 0;
      }
    }

    for (const h of st.houses) {
      const openDist = h.def.isGhastHouse ? 7.0 : 4.4;
      const dDoor = Math.hypot(px - h.doorWorld.x, pz - h.doorWorld.z);
      const target = dDoor < openDist ? 1 : 0;
      h.doorOpen += (target - h.doorOpen) * Math.min(1, dt * 7);
      const slide = h.doorOpen * (h.leafW + 0.08);
      h.leftLeaf.position.x = -h.leafW / 2 - slide;
      h.rightLeaf.position.x = h.leafW / 2 + slide;

      if (G.y < 2.2) {
        const maxReach = h.def.isGhastHouse ? 4.8 : 3.4;
        const df = Math.hypot(px - h.fridgeWorld.x, pz - h.fridgeWorld.z);
        if (df < maxReach && df < bestFD) { bestFD = df; bestF = h; }
        const ds = Math.hypot(px - h.stoveWorld.x, pz - h.stoveWorld.z);
        if (ds < maxReach && ds < bestSD) { bestSD = ds; bestS = h; }
      }
    }
    st.nearFridge = bestF;
    st.nearStove = bestS;

    // Doorbell (outside, near the button) & peephole (inside, ground floor)
    let bestB = null, bestBD = 999, bestP = null, bestPD = 999;
    for (const h of st.houses) {
      if (h.bellWorld && G.y < 2.4) {
        const db = Math.hypot(px - h.bellWorld.x, pz - h.bellWorld.z);
        const outside = !findHouseContaining(px, pz, -0.3);
        if (outside && db < (h.def.isGhastHouse ? 4.2 : 3.0) && db < bestBD) { bestBD = db; bestB = h; }
      }
      if (h.peekWorld && G.y < 2.4) {
        const dp = Math.hypot(px - h.peekWorld.x, pz - h.peekWorld.z);
        if (dp < (h.def.isGhastHouse ? 3.6 : 2.4) && dp < bestPD) { bestPD = dp; bestP = h; }
      }
    }
    st.nearBell = bestB;
    st.nearPeek = bestP;
    if (peek.open && peek.house) {
      if (!bestP || bestP !== peek.house) closePeek();
    }

    // Bell wiggle animation
    for (let i = st.bellAnims.length - 1; i >= 0; i--) {
      const b = st.bellAnims[i];
      b.t += dt;
      if (!b.pivot) { st.bellAnims.splice(i, 1); continue; }
      if (b.t >= 1.4) { b.pivot.rotation.z = 0; st.bellAnims.splice(i, 1); continue; }
      b.pivot.rotation.z = Math.sin(b.t * 28) * 0.45 * (1 - b.t / 1.4);
    }

    // Street lamp glow + light pools + shared point lights follow the night
    const nf = dayNight ? dayNight.getNightFactor() : 0;
    for (const sp of st.glowSprites) sp.material.opacity = nf * 0.95;
    for (const pm of st.poolMats) pm.opacity = nf * 0.85;
    if (st.lampLights.length && st.lamps.length) {
      const near = st.lamps.map(l => ({ l, d: Math.hypot(px - l.x, pz - l.z) })).sort((a, b) => a.d - b.d);
      st.lampLights.forEach((pl, i) => {
        const n = near[i];
        if (!n) { pl.intensity = 0; return; }
        pl.position.set(n.l.x, 3.9, n.l.z);
        pl.intensity = nf * 28;
      });
    }

    // Camera monitors: refresh the view of the house the player is inside (low rate, low-res)
    if (inHouse && M.renderer) {
      const now = performance.now();
      if (peek.open || now - peek.lastRender > 220) {
        peek.lastRender = now;
        renderPeek(inHouse);
        if (peek.open) drawFisheye();
      }
    }

    // Cooking progress bar
    if (st.cooking) {
      st.cooking.t += dt;
      st.cooking.puffT = (st.cooking.puffT || 0) + dt;
      if (st.cooking.puffT > 0.45) { st.cooking.puffT = 0; puffSteam(st.cooking.house); }

      const pct = Math.min(100, (st.cooking.t / st.cooking.dur) * 100);
      const fill = document.getElementById('vCookFill');
      if (fill) fill.style.width = pct + '%';
      if (st.cooking.t >= st.cooking.dur) finishCooking();
    }

    // Head sprite fade timer
    if (st.headSprite && st.headSpriteTimer > 0) {
      st.headSpriteTimer -= dt;
      if (st.headSpriteTimer <= 0 && st.heldIngs.length === 0) {
        if (st.headSprite.parent) st.headSprite.parent.remove(st.headSprite);
        st.headSprite = null;
      }
    }
    st.remoteHeadSprites.forEach((v, id) => {
      v.timer -= dt;
      if (v.timer <= 0) {
        if (v.sprite && v.sprite.parent) v.sprite.parent.remove(v.sprite);
        st.remoteHeadSprites.delete(id);
      }
    });
  }

  function renderHudActions(actionsEl) {
    if (!inVillageWorld() || !st.built) return false;
    const btns = [];
    if (st.nearFridge) btns.push('<button class="ar-btn food" id="btnVFridge">🧊 OPEN FRIDGE</button>');
    if (st.nearStove)  btns.push('<button class="ar-btn bow" id="btnVStove">🍳 COOK</button>');
    if (st.heldDish) {
      btns.push('<button class="ar-btn food" id="btnVEat">😋 EAT</button>');
      const px = PLX(), pz = PLZ();
      let nearTable = false;
      for (const h of st.houses) {
        if (h.tableWorld && Math.hypot(px - h.tableWorld.x, pz - h.tableWorld.z) < (h.def.isGhastHouse ? 5.0 : 3.6) && G.y < 2.2) nearTable = true;
      }
      if (nearTable) btns.push('<button class="ar-btn bow" id="btnVPlace">🍽️ PLACE ON TABLE</button>');
    }
    if (st.nearBell)   btns.push('<button class="ar-btn food" id="btnVBell">🔔 RING</button>');
    if (st.nearPeek)   btns.push('<button class="ar-btn bow" id="btnVPeek">👁️ PEEK</button>');
    if (rest.seat) btns.push('<button class="ar-btn food" id="btnVStand">🧍 STAND UP</button>');
    else if (st.nearSeat) btns.push(st.nearSeat.kind === 'lie' ? '<button class="ar-btn bow" id="btnVRest">🛏️ LIE DOWN</button>' : '<button class="ar-btn bow" id="btnVRest">🪑 SIT</button>');
    if (btns.length === 0) return false;
    actionsEl.classList.remove('hidden');
    actionsEl.innerHTML = btns.join('');
    const fb = document.getElementById('btnVFridge');
    if (fb) fb.onclick = (e) => { e.stopPropagation(); openFridge(); };
    const sb = document.getElementById('btnVStove');
    if (sb) sb.onclick = (e) => { e.stopPropagation(); cookHeld(); };
    const eb = document.getElementById('btnVEat');
    if (eb) eb.onclick = (e) => { e.stopPropagation(); eatHeldDish(); };
    const tb = document.getElementById('btnVPlace');
    if (tb) tb.onclick = (e) => { e.stopPropagation(); placeHeldDishOnTable(); };
    const bb = document.getElementById('btnVBell');
    if (bb) bb.onclick = (e) => { e.stopPropagation(); if (st.nearBell) ringDoorbell(st.nearBell.def.id, false); };
    const pb = document.getElementById('btnVPeek');
    if (pb) pb.onclick = (e) => { e.stopPropagation(); if (st.nearPeek) openPeek(st.nearPeek); };
    const rb = document.getElementById('btnVRest');
    if (rb) rb.onclick = (e) => { e.stopPropagation(); const s = nearestSeat(); if (s) startRest(s); };
    const ub = document.getElementById('btnVStand');
    if (ub) ub.onclick = (e) => { e.stopPropagation(); endRest(); };
    return true;
  }

  let ny = null;
  function cleanup() {
    if (ny) ny.cleanup();
    closeModal();
    basketEl.classList.add('hidden');
    cookBarEl.classList.add('hidden');
    st.cooking = null;
    st.nearFridge = null;
    st.nearStove = null;
    st.houses = [];
    st.wallBoxes = [];
    st.ceilBoxes = [];
    st.built = false;
    st.nearBell = null;
    st.nearPeek = null;
    closePeek();
  }

  if (Coop && Coop.onPacketType) {
    Coop.onPacketType('vbell', (m) => {
      if (m.id === Coop.id) return;
      ringDoorbell(m.hid, true, m.n || '');
    });
  }

  // Co-op cooking broadcast listener
  if (Coop && Coop.onPacketType) {
    Coop.onPacketType('vcook', (m) => {
      if (!inVillageWorld() || m.id === Coop.id) return;
      if (m.act === 'ing') {
        const ing = ING_MAP.get(m.item);
        if (ing) setRemoteHeadSprite(m.id, ing.ico, ing.name, '#74c0fc');
      } else if (m.act === 'dish') {
        const dish = DISH_MAP.get(m.item);
        if (m.isMess) {
          setRemoteHeadSprite(m.id, '🫠', 'Mystery Mess!', '#ff6b6b');
        } else if (dish) {
          setRemoteHeadSprite(m.id, dish.ico, dish.name + '!', '#5eff7a');
        }
        const h = st.houses.find(x => x.def.id === m.hid);
        if (h && dish) placeDishOnHouseTable(h, dish, !!m.isMess);
      } else if (m.act === 'clear') {
        const old = st.remoteHeadSprites.get(m.id);
        if (old && old.sprite && old.sprite.parent) old.sprite.parent.remove(old.sprite);
        st.remoteHeadSprites.delete(m.id);
      }
    });
  }

  const api = {
    HOUSE_DEFS,
    INGREDIENTS,
    DISHES,
    buildVillage,
    update,
    updateCamera,
    renderHudActions,
    cleanup,
    openFridgeModal,
    openStoveModal,
    pickIngredient,
    startCooking,
    closeModal,
    getState: () => st,
    // v56: shared sitting pose (used by the chairlift in nyvillage.js)
    applySitPose: (mesh, seatTop, floorY, rootY, seatDepth) => {
      if (!mesh.userData._restSaved) mesh.userData._restSaved = saveRestState(mesh);
      else { const s0 = mesh.userData._restSaved; mesh.scale.set(s0.sx, s0.sy, s0.sz); }
      if (seatDepth) ghastSeatHint.set(mesh, seatDepth);
      applySitPose(mesh, seatTop, floorY, rootY);
      mesh.updateMatrixWorld(true);
    },
    clearSitPose: (mesh) => {
      if (!mesh || !mesh.userData._restSaved) return;
      resetRestMesh(mesh);
      const p = mesh.userData.parts || {};
      for (const l of [...(p.legs || []), ...(p.arms || []), ...(p.tentacles || [])]) { l.rotation.set(0, 0, 0); if (l.userData.knee) l.userData.knee.rotation.x = 0; }
      mesh.rotation.x = 0; mesh.rotation.z = 0;
    },
    getHouses: () => st.houses,
    getRoot: () => st.root,
    localToWorld: (lx, lz) => (st.rot ? { x: st.ox - lz, z: st.oz + lx } : { x: st.ox + lx, z: st.oz + lz }),
    worldToLocal: (wx, wz) => (st.rot ? { x: wz - st.oz, z: st.ox - wx } : { x: wx - st.ox, z: wz - st.oz }),
    ringDoorbell,
    openPeek,
    closePeek,
    teleportSpot: () => (st.rot ? { x: st.ox - 13, z: st.oz, yaw: Math.PI / 2 } : { x: 0, z: 5.5, yaw: Math.PI })
  };
  window.__mspVillage = api;
  return api;
}
