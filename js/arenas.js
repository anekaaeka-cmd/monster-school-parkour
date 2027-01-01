// Co-op Hub Arenas for Monster School Infinite Parkour
// Arenas: Parkour (default), Monster School (+ Walk-in Classroom & Villager Cafeteria),
// Mars (low-G + Walk-in Crashed Rocket + Mars Bot + Rocks + Teacher Squish),
// PvP Arena (cartoon POW! hits, 5 hearts, Best-of-3), Archery Range (bullseye +50 coins).
import * as THREE from '../vendor/three.module.js';
import { createMarsBotSystem } from './marsbot.js';
import { createMarsBunkerSystem } from './bunker.js';
import { createMarsBossSystem } from './marsboss.js';
import { createMarsWorld } from './marsworld.js';
import { createClassroomSystem } from './classroom.js';
import { createDayNightSystem } from './daynight.js';
import { createVillageSystem } from './village.js';
import { createNewYearSystem } from './newyear.js';
import { createEndWorld } from './endworld.js';
import { initWinterMode, isWinter, applySchoolWinter } from './winter.js';

export const ARENA_LIST = [
  { id: 'parkour', ico: '🏃', name: 'Parkour',        desc: 'Endless obby + bosses' },
  { id: 'school',  ico: '🏫', name: 'Monster School', desc: 'Desert school + classroom + cafeteria' },
  { id: 'newyear', ico: '🎄', name: 'New Year School', desc: 'Snowy school, gifts & snowballs' },
  { id: 'village', ico: '🏘️', name: 'Village',        desc: 'Go to the village next to Monster School' },
  { id: 'mars',    ico: '🚀', name: 'Mars',           desc: 'Low-G, Mars Bot, rocket & rocks' },
  { id: 'pvp',     ico: '⚔️', name: 'PvP Arena',      desc: 'Cartoon POW! fights (Best of 3)' },
  { id: 'archery', ico: '🏹', name: 'Archery Range',  desc: 'Red/white target (+50 bullseye)' },
  { id: 'end',     ico: '🟣', name: 'The End',          desc: 'End stone island, obsidian pillars & the Ender Dragon' }
];

const FOODS = [
  { id: 'chicken', ico: '🍗', name: 'Chicken Leg', color: 0xc9732e, accent: 0xf4efe4 },
  { id: 'apple',   ico: '🍎', name: 'Red Apple',   color: 0xe02828, accent: 0x3ba832 },
  { id: 'pizza',   ico: '🍕', name: 'Pizza Slice', color: 0xf4b63c, accent: 0xd93025 },
  { id: 'steak',   ico: '🥩', name: 'Cooked Steak',color: 0x7c361a, accent: 0xb55a34 },
  { id: 'bread',   ico: '🍞', name: 'Warm Bread',  color: 0xd19446, accent: 0x8f591f },
  { id: 'cake',    ico: '🍰', name: 'Cake Slice',  color: 0xfff4e8, accent: 0xe63946 }
];

const BOX = new THREE.BoxGeometry(1, 1, 1);

function mat(hex, extra) {
  return new THREE.MeshLambertMaterial(Object.assign({ color: hex }, extra || {}));
}

function makeBrickTex() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const c = cv.getContext('2d');
  c.fillStyle = '#c8c0b4'; c.fillRect(0, 0, 64, 64);
  const cols = ['#9c3c2a', '#a84430', '#8d3222', '#b04b35'];
  for (let row = 0; row < 4; row++) {
    const off = (row % 2) * 16;
    for (let col = -1; col < 3; col++) {
      c.fillStyle = cols[(row * 3 + col + 4) % cols.length];
      c.fillRect(col * 32 + off + 2, row * 16 + 2, 28, 12);
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  return t;
}

function makeTileTex() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const c = cv.getContext('2d');
  c.fillStyle = '#e8ecf0'; c.fillRect(0, 0, 64, 64);
  c.fillStyle = '#d8dee4'; c.fillRect(0, 0, 32, 32); c.fillRect(32, 32, 32, 32);
  c.strokeStyle = '#c2cad2'; c.lineWidth = 2; c.strokeRect(1, 1, 62, 62);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  return t;
}

function makeTargetTex() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const c = cv.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256);
  const rings = [
    [124, '#e52525'], [100, '#ffffff'], [78, '#e52525'],
    [56, '#ffffff'], [36, '#e52525'], [18, '#ffd426']
  ];
  for (const [r, col] of rings) {
    c.beginPath(); c.arc(128, 128, r, 0, Math.PI * 2);
    c.fillStyle = col; c.fill();
  }
  c.strokeStyle = '#222'; c.lineWidth = 4;
  c.beginPath(); c.arc(128, 128, 124, 0, Math.PI * 2); c.stroke();
  return new THREE.CanvasTexture(cv);
}

function makeSignTex(text, bg = '#223344', fg = '#ffffff') {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
  const c = cv.getContext('2d');
  c.fillStyle = bg; c.fillRect(0, 0, 256, 64);
  c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.strokeRect(3, 3, 250, 58);
  c.fillStyle = fg; c.font = 'bold 24px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, 128, 34);
  return new THREE.CanvasTexture(cv);
}

function makeScreenTex(mode) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = '#0a1014'; c.fillRect(0, 0, 256, 128);
  if (mode === 'lowbat') {
    c.strokeStyle = '#ff2c2c'; c.lineWidth = 6; c.strokeRect(6, 6, 244, 116);
    c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.strokeRect(108, 22, 40, 62);
    c.fillStyle = '#ff2c2c'; c.fillRect(113, 66, 30, 14);
    c.fillStyle = '#ff4444'; c.font = 'bold 16px monospace'; c.textAlign = 'center';
    c.fillText('LOW BATTERY - RECHARGE', 128, 108);
  } else {
    c.strokeStyle = '#2cf05c'; c.lineWidth = 6; c.strokeRect(6, 6, 244, 116);
    c.fillStyle = '#2cf05c'; c.fillRect(48, 44, 140, 26);
    c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.strokeRect(46, 42, 164, 30);
    c.fillStyle = '#7dff9c'; c.font = 'bold 18px monospace'; c.textAlign = 'center';
    c.fillText('CONNECTING...', 128, 98);
  }
  return new THREE.CanvasTexture(cv);
}

function buildVillagerMesh() {
  const g = new THREE.Group();
  const skin = mat(0xbd8b6c);
  const robe = mat(0x6e472b);
  const apron = mat(0xede8dc);
  const dark = mat(0x2e1f14);
  const eyeG = mat(0x2fb33c);
  const white = mat(0xffffff);

  // Head (tall classic Minecraft villager head)
  const head = new THREE.Group();
  head.position.set(0, 1.52, 0);
  const hBox = new THREE.Mesh(BOX, skin); hBox.scale.set(0.48, 0.58, 0.48); head.add(hBox);
  // Unibrow
  const brow = new THREE.Mesh(BOX, dark); brow.scale.set(0.42, 0.07, 0.05); brow.position.set(0, 0.11, 0.245); head.add(brow);
  // Green eyes
  for (const sx of [-0.11, 0.11]) {
    const ew = new THREE.Mesh(BOX, white); ew.scale.set(0.11, 0.07, 0.04); ew.position.set(sx, 0.03, 0.242); head.add(ew);
    const eg = new THREE.Mesh(BOX, eyeG); eg.scale.set(0.06, 0.07, 0.05); eg.position.set(sx, 0.03, 0.246); head.add(eg);
  }
  // Iconic big Villager nose
  const nose = new THREE.Mesh(BOX, skin); nose.scale.set(0.13, 0.24, 0.16); nose.position.set(0, -0.07, 0.29); head.add(nose);
  // Chef / lunch server hat
  const hat = new THREE.Mesh(BOX, white); hat.scale.set(0.50, 0.16, 0.50); hat.position.set(0, 0.34, 0); head.add(hat);
  g.add(head);

  // Body (brown robe + white cafeteria apron)
  const body = new THREE.Mesh(BOX, robe); body.scale.set(0.52, 0.92, 0.34); body.position.set(0, 0.78, 0); g.add(body);
  const apr = new THREE.Mesh(BOX, apron); apr.scale.set(0.44, 0.68, 0.04); apr.position.set(0, 0.74, 0.175); g.add(apr);
  // Folded arms
  const arms = new THREE.Mesh(BOX, robe); arms.scale.set(0.62, 0.22, 0.24); arms.position.set(0, 0.92, 0.22); g.add(arms);
  // Legs
  const legs = new THREE.Mesh(BOX, dark); legs.scale.set(0.42, 0.34, 0.28); legs.position.set(0, 0.17, 0); g.add(legs);

  g.userData = { head };
  return g;
}

function buildFoodMesh(foodDef) {
  const g = new THREE.Group();
  if (foodDef.id === 'chicken') {
    const meat = new THREE.Mesh(BOX, mat(foodDef.color));
    meat.scale.set(0.24, 0.18, 0.30); meat.position.set(0, 0, 0.08); g.add(meat);
    const bone = new THREE.Mesh(BOX, mat(foodDef.accent));
    bone.scale.set(0.09, 0.09, 0.22); bone.position.set(0, 0, -0.14); g.add(bone);
  } else if (foodDef.id === 'apple') {
    const body = new THREE.Mesh(BOX, mat(foodDef.color)); body.scale.set(0.22, 0.22, 0.22); g.add(body);
    const leaf = new THREE.Mesh(BOX, mat(foodDef.accent)); leaf.scale.set(0.08, 0.08, 0.08); leaf.position.set(0.04, 0.14, 0); g.add(leaf);
  } else {
    const main = new THREE.Mesh(BOX, mat(foodDef.color)); main.scale.set(0.28, 0.12, 0.28); g.add(main);
    const top = new THREE.Mesh(BOX, mat(foodDef.accent)); top.scale.set(0.20, 0.06, 0.20); top.position.y = 0.08; g.add(top);
  }
  return g;
}


function buildStudentNpc(kind) {
  const g = new THREE.Group();
  const box = (parent, x, y, z, sx, sy, sz, m) => {
    const b = new THREE.Mesh(BOX, m); b.scale.set(sx, sy, sz); b.position.set(x, y, z); parent.add(b); return b;
  };
  const black = mat(0x141414);
  const white = mat(0xf4f4f4);
  const body = new THREE.Group();
  g.add(body);
  if (kind === 'zombie') {
    const skin = mat(0x4c8a3a), shirt = mat(0x2a9d9a), pants = mat(0x3b3f8f);
    box(body, 0, 1.28, 0, 0.5, 0.5, 0.5, skin);
    box(body, -0.12, 1.33, 0.255, 0.1, 0.08, 0.02, black);
    box(body, 0.12, 1.33, 0.255, 0.1, 0.08, 0.02, black);
    box(body, 0, 1.14, 0.255, 0.2, 0.04, 0.02, mat(0x2b4d20));
    box(body, 0, 0.66, 0, 0.52, 0.74, 0.28, shirt);
    for (const s of [-1, 1]) box(body, s * 0.2, 0.72, 0.42, 0.18, 0.18, 0.62, skin); // arms forward
    for (const s of [-1, 1]) {
      box(body, s * 0.14, 0.2, 0.36, 0.22, 0.22, 0.62, pants); // thigh forward
      box(body, s * 0.14, -0.2, 0.62, 0.22, 0.62, 0.22, pants); // shin down
    }
  } else if (kind === 'creeper') {
    const skin = mat(0x4fbf3a), dark = mat(0x2f8a24);
    box(body, 0, 1.28, 0, 0.5, 0.5, 0.5, skin);
    box(body, -0.12, 1.36, 0.255, 0.12, 0.12, 0.02, black);
    box(body, 0.12, 1.36, 0.255, 0.12, 0.12, 0.02, black);
    box(body, 0, 1.2, 0.255, 0.1, 0.16, 0.02, black);
    box(body, -0.07, 1.12, 0.255, 0.08, 0.12, 0.02, black);
    box(body, 0.07, 1.12, 0.255, 0.08, 0.12, 0.02, black);
    box(body, 0, 0.66, 0, 0.5, 0.74, 0.28, skin);
    box(body, 0.1, 0.6, 0.145, 0.14, 0.2, 0.02, dark);
    for (const s of [-1, 1]) for (const f of [-1, 1]) {
      box(body, s * 0.14, 0.14, f * 0.2, 0.22, 0.3, 0.24, skin);
    }
    body.position.y = -0.1;
  } else {
    const slime = new THREE.MeshLambertMaterial({ color: 0x6fdc5a, transparent: true, opacity: 0.82 });
    box(body, 0, 0.62, 0, 1.0, 0.9, 0.95, slime);
    const core = mat(0x3f9a34);
    box(body, 0, 0.6, 0, 0.55, 0.5, 0.5, core);
    box(body, -0.2, 0.74, 0.48, 0.14, 0.16, 0.02, white);
    box(body, 0.2, 0.74, 0.48, 0.14, 0.16, 0.02, white);
    box(body, -0.2, 0.72, 0.49, 0.07, 0.09, 0.02, black);
    box(body, 0.2, 0.72, 0.49, 0.07, 0.09, 0.02, black);
    box(body, 0, 0.5, 0.485, 0.26, 0.06, 0.02, black);
  }
  g.userData = { body };
  return g;
}

export function initArenas(M, Coop) {
  const { scene, camera, G, W, playerRoot } = M;

  const ctx = {
    current: 'parkour',
    arenaGroup: null,
    skyBackup: null,
    fogBackup: null,
    savedPlatforms: null,
    // School cafeteria state
    villager: null,
    villagerPos: new THREE.Vector3(10.5, 0, -14.5),
    heldFood: null,         // { def, mesh }
    droppedFoods: [],       // { mesh, vy, life }
    eatAnimTimer: 0,
    remoteFoods: new Map(), // peerId -> { def, mesh }
    // Mars rocket screen
    rocketScreenMat: null,
    rocketLowBat: false,
    rocketParts: null,      // v21: wall/ceiling meshes faded when they block the camera
    cafeNpcs: [],
    // Archery state
    targetCenter: new THREE.Vector3(0, 2.8, -22),
    targetRadius: 2.35,
    arrows: [],
    bowCooldown: 0,
    // PvP state
    pvpHp: 5,
    pvpMaxHp: 5,
    pvpHitCd: 0,
    pvpWins: {},        // id -> round wins (Best of 3 = first to 2)
    pvpMatchOver: false,
    pvpSpawns: [
      { x: -7, z: -7 }, { x: 7, z: 7 }, { x: -7, z: 7 }, { x: 7, z: -7 },
      { x: 0, z: -9 }, { x: 0, z: 9 }, { x: -9, z: 0 }, { x: 9, z: 0 }
    ],
    // Astronaut suit toggle state
    preSuitSkin: {}
  };

  const marsBot = createMarsBotSystem(M, Coop, ctx);
  const marsBunker = createMarsBunkerSystem(M, Coop, ctx, marsBot);
  const marsBoss = createMarsBossSystem(M, Coop, ctx, marsBot);
  const marsWorld = createMarsWorld(M, Coop, ctx, marsBunker, marsBoss);
  const classroom = createClassroomSystem(M, Coop, ctx);
  const dayNight = createDayNightSystem(M, Coop, ctx);
  const village = createVillageSystem(M, Coop, ctx, dayNight);
  const newYear = createNewYearSystem(M, Coop, ctx);
  const winter = initWinterMode(M, Coop, ctx, {
    rebuildCurrent: () => {
      if (ctx.current === 'school') {
        const sx = G.x, sy = G.y, sz = G.z, sf = G.facing;
        setArena('school');
        G.x = sx; G.y = Math.max(0.25, sy); G.z = sz; G.facing = sf;
      }
    }
  });

  // Inject Arena UI CSS
  if (!document.getElementById('msp-arena-style')) {
    const st = document.createElement('style');
    st.id = 'msp-arena-style';
    st.textContent = `
.arena-picker{margin:10px 0 8px;padding:10px;border-radius:14px;background:rgba(255,255,255,.06);border:1.5px solid rgba(255,255,255,.15);}
.arena-picker-title{font-size:12px;font-weight:900;opacity:.85;margin-bottom:7px;display:flex;justify-content:space-between;align-items:center;}
.arena-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(112px,1fr));gap:6px;}
.arena-opt{
  display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 6px;
  border-radius:11px;border:2px solid rgba(255,255,255,.14);background:rgba(15,20,34,.75);
  color:#fff;cursor:pointer;font-weight:800;font-size:12px;text-align:center;
}
.arena-opt span{font-size:20px;line-height:1.1;}
.arena-opt small{font-size:10px;opacity:.7;font-weight:600;line-height:1.15;}
.arena-opt.on{border-color:#5eff7a;background:rgba(70,220,100,.22);box-shadow:0 0 12px rgba(94,255,122,.3);}
.arena-opt:disabled{opacity:.65;cursor:default;}
#arenaBadge{
  position:static;z-index:22;pointer-events:auto;white-space:nowrap;
  padding:5px 12px;border-radius:8px;background:rgba(12,18,30,.84);
  border:2px solid rgba(255,255,255,.28);color:#fff;font-weight:900;font-size:13px;
  display:flex;align-items:center;gap:8px;box-shadow:0 4px 14px rgba(0,0,0,.35);
}
#arenaBadge button{
  background:#38c858;color:#05200b;border:none;border-radius:999px;
  padding:3px 9px;font-weight:900;font-size:11px;cursor:pointer;
}
#arenaActions{
  position:fixed;right:14px;bottom:14px;z-index:25;display:flex;flex-direction:column;gap:8px;align-items:flex-end;
}
#arenaActions.in-touch{bottom:206px;}
@media (max-height:460px){#arenaActions.in-touch{bottom:144px;gap:4px;}#arenaActions .ar-btn{padding:5px 10px;font-size:11px;border-radius:10px;}}
.ar-btn{
  padding:10px 15px;border-radius:14px;border:2px solid rgba(255,255,255,.35);
  font-weight:900;font-size:13px;cursor:pointer;color:#fff;
  box-shadow:0 4px 14px rgba(0,0,0,.4);user-select:none;
}
.ar-btn.food{background:linear-gradient(180deg,#ff9f33,#d96b10);color:#1f0e00;}
.ar-btn.eat{background:linear-gradient(180deg,#4ee870,#1aa83a);color:#04200a;}
.ar-btn.pvp{background:linear-gradient(180deg,#ff4d4d,#b81414);color:#fff;font-size:15px;}
.ar-btn.bow{background:linear-gradient(180deg,#ffca3a,#d68808);color:#1f1200;font-size:15px;}
#pvpHud{
  position:fixed;left:50%;top:50px;transform:translateX(-50%);z-index:22;
  display:flex;align-items:center;gap:12px;padding:6px 14px;border-radius:14px;
  background:rgba(16,12,24,.86);border:2px solid #ff6b6b;color:#fff;font-weight:900;font-size:14px;
}
#pvpWinner{
  position:fixed;left:50%;top:42%;transform:translate(-50%,-50%);z-index:35;
  padding:18px 26px;border-radius:20px;background:rgba(14,18,32,.95);
  border:3px solid #ffd43b;color:#fff;text-align:center;box-shadow:0 16px 40px rgba(0,0,0,.6);
}
#pvpWinner h2{margin:0 0 6px;font-size:24px;color:#ffe066;}
#pvpWinner p{margin:0 0 12px;font-size:14px;opacity:.9;}
#pvpWinner button{
  padding:10px 20px;border-radius:12px;border:none;background:#38d960;color:#05200b;
  font-weight:900;font-size:15px;cursor:pointer;
}
#archeryCrosshair{
  position:fixed;left:50%;top:46%;transform:translate(-50%,-50%);z-index:20;
  width:28px;height:28px;pointer-events:none;
}
#archeryCrosshair::before,#archeryCrosshair::after{
  content:'';position:absolute;background:rgba(255,255,255,.9);box-shadow:0 0 4px #000;
}
#archeryCrosshair::before{left:13px;top:0;width:2px;height:28px;}
#archeryCrosshair::after{left:0;top:13px;width:28px;height:2px;}
.pow-pop{
  position:fixed;left:50%;top:36%;transform:translate(-50%,-50%) scale(1);z-index:32;
  padding:8px 18px;border-radius:16px;font-weight:900;font-size:26px;
  color:#fff200;background:#e62222;border:3px solid #fff;pointer-events:none;
  box-shadow:0 6px 20px rgba(0,0,0,.5);text-shadow:2px 2px 0 #000;
  animation:powPop .75s ease-out forwards;
}
@keyframes powPop{
  0%{transform:translate(-50%,-50%) scale(.5) rotate(-8deg);opacity:1;}
  40%{transform:translate(-50%,-62%) scale(1.18) rotate(5deg);opacity:1;}
  100%{transform:translate(-50%,-85%) scale(.95) rotate(0deg);opacity:0;}
}

/* v21: arena mode hides parkour-only HUD */
body.msp-arena-mode #hudStage,body.msp-arena-mode #hudDist,body.msp-arena-mode #biomeChip,
body.msp-arena-mode #hint,body.msp-arena-mode #biomeBanner{display:none!important;}
#arenaBadge.chip-arena{border-color:#ffd35a;background:rgba(60,42,10,.78);font-size:15px;}
@media (max-height:480px){#arenaBadge.chip-arena{font-size:13px;padding:3px 9px;}}
@media (orientation:portrait) and (max-width:600px){#arenaBadge.chip-arena{font-size:12px;padding:3px 6px;}}
#foodReveal{
  position:fixed;left:50%;top:22%;transform:translate(-50%,-50%);z-index:32;
  padding:10px 20px;border-radius:16px;background:rgba(16,22,34,.92);
  border:2px solid #ffb833;color:#fff;font-weight:900;font-size:16px;
  pointer-events:none;box-shadow:0 8px 24px rgba(0,0,0,.5);
}
`;
    document.head.appendChild(st);
  }

  // HUD elements
  const badgeEl = document.createElement('div');
  badgeEl.id = 'arenaBadge';
  badgeEl.className = 'chip chip-arena hidden';
  const hudLeftEl = document.querySelector('.hud-left');
  if (hudLeftEl) hudLeftEl.appendChild(badgeEl); else document.body.appendChild(badgeEl);

  const actionsEl = document.createElement('div');
  actionsEl.id = 'arenaActions';
  actionsEl.className = 'hidden';
  document.body.appendChild(actionsEl);

  const pvpHudEl = document.createElement('div');
  pvpHudEl.id = 'pvpHud';
  pvpHudEl.className = 'hidden';
  document.body.appendChild(pvpHudEl);

  const pvpWinnerEl = document.createElement('div');
  pvpWinnerEl.id = 'pvpWinner';
  pvpWinnerEl.className = 'hidden';
  document.body.appendChild(pvpWinnerEl);

  const crosshairEl = document.createElement('div');
  crosshairEl.id = 'archeryCrosshair';
  crosshairEl.className = 'hidden';
  document.body.appendChild(crosshairEl);

  const foodRevealEl = document.createElement('div');
  foodRevealEl.id = 'foodReveal';
  foodRevealEl.className = 'hidden';
  document.body.appendChild(foodRevealEl);

  // Helper: award coins ONLY to local player's own device save
  function awardLocalCoins(n, label) {
    if (!n || n <= 0) return;
    if (M.addLocalCoins) M.addLocalCoins(n);
    else {
      G.coins = (G.coins || 0) + n;
      G.totalCoins = (G.totalCoins || 0) + n;
      M.updateHud && M.updateHud();
    }
    if (label) M.toast && M.toast(label);
  }

  function showPow(text, bg = '#e62222') {
    const el = document.createElement('div');
    el.className = 'pow-pop';
    el.style.background = bg;
    el.textContent = text;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }

  let revealTimer = null;
  function showFoodBanner(text) {
    foodRevealEl.textContent = text;
    foodRevealEl.classList.remove('hidden');
    clearTimeout(revealTimer);
    revealTimer = setTimeout(() => foodRevealEl.classList.add('hidden'), 2400);
  }

  /* ================================================================== */
  /* ROOM MODAL ARENA PICKER                                             */
  /* ================================================================== */
  function injectArenaPicker() {
    const roomEl = document.getElementById('coopRoom');
    if (!roomEl || document.getElementById('coopArenaPicker')) return;
    const wrap = document.createElement('div');
    wrap.id = 'coopArenaPicker';
    wrap.className = 'arena-picker';
    wrap.innerHTML = `
      <div class="arena-picker-title">
        <span>🗺️ ARENA</span>
        <small id="coopArenaRole">Host picks arena</small>
      </div>
      <div class="arena-grid" id="coopArenaGrid"></div>
    `;
    const playersList = document.getElementById('coopPlayers');
    if (playersList && playersList.parentNode) {
      playersList.parentNode.insertBefore(wrap, playersList.nextSibling);
    } else {
      roomEl.appendChild(wrap);
    }
    refreshArenaPicker();
  }

  function refreshArenaPicker() {
    const grid = document.getElementById('coopArenaGrid');
    const role = document.getElementById('coopArenaRole');
    if (!grid) return;
    const canPick = true; // v53: every player picks their own arena
    if (role) role.textContent = '📍 Pick where YOU go';
    grid.innerHTML = '';
    ARENA_LIST.forEach(a => {
      const b = document.createElement('button');
      b.className = 'arena-opt' + (ctx.current === a.id ? ' on' : '');
      b.dataset.arena = a.id;
      b.disabled = !canPick;
      b.innerHTML = `<span>${a.ico}</span><b>${a.name}</b><small>${a.desc}</small>`;
      b.onclick = () => {
        if (!canPick) return;
        setArena(a.id, true);
      };
      grid.appendChild(b);
    });
  }

  /* ================================================================== */
  /* ARENA WORLD BUILDERS                                                */
  /* ================================================================== */
  function addBox(g, x, y, z, sx, sy, sz, material, solid = false) {
    const m = new THREE.Mesh(BOX, material);
    m.scale.set(sx, sy, sz);
    m.position.set(x, y + sy / 2, z);
    g.add(m);
    if (solid) {
      W.platforms.push({ x, y: y + sy, z, sx, sy, sz, type: 'solid' });
    }
    return m;
  }

  function addClouds(g, yH, color, count) {
    const cm = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const cx = ((i * 29) % 120) - 60;
      const cz = ((i * 37) % 120) - 60;
      const m = new THREE.Mesh(BOX, cm);
      m.scale.set(8 + (i % 4) * 3, 1.1, 4 + (i % 3) * 2);
      m.position.set(cx, yH + (i % 3) * 1.4, cz);
      g.add(m);
    }
  }

  // ---- 1. PLATABUSH MONSTER SCHOOL (Exterior + Walk-In Classroom & Villager Cafeteria) ----
  function buildMonsterSchool(g) {
    scene.background = new THREE.Color(0x6ec3ff);
    scene.fog = new THREE.Fog(0x6ec3ff, 55, 165);
    addClouds(g, 24, 0xffffff, 14);

    const sand = mat(isWinter() ? 0xf0f6fc : 0xe6d29b);
    const sandstone = mat(isWinter() ? 0xdce8f4 : 0xd8bf80);
    const quartz = mat(0xf2f4f7);
    const brickMat = new THREE.MeshLambertMaterial({ map: makeBrickTex() });
    const tileMat = new THREE.MeshLambertMaterial({ map: makeTileTex() });
    const glass = mat(0x23384c, { transparent: true, opacity: 0.65 });
    const oak = mat(0xa87640);
    const darkOak = mat(0x6d4723);
    const cactusMat = mat(0x2e8b38);

    // Wide desert floor
    addBox(g, 0, -1, 0, 110, 1, 110, sand, true);

    // Cacti around desert (Normal mode only; Winter mode puts snowy pines + snowmen + garlands + indoor tree)
    if (isWinter()) applySchoolWinter(g);
    else [[-16, 8], [18, 10], [-22, -6], [24, -8], [-12, 18], [14, 19]].forEach(([cx, cz], i) => {
      const h = 2.6 + (i % 3) * 0.7;
      addBox(g, cx, 0, cz, 0.7, h, 0.7, cactusMat, true);
      addBox(g, cx + 0.6, h * 0.55, cz, 0.5, 0.45, 0.45, cactusMat);
      addBox(g, cx + 0.8, h * 0.55, cz, 0.45, 0.9, 0.45, cactusMat);
    });

    // Raised sandstone school terrace (y = 0 -> 1.2)
    addBox(g, 0, 0, -11, 34, 1.2, 22, sandstone, true);

    // Wide white quartz front staircase climbing up to the school entrance!
    for (let i = 0; i < 4; i++) {
      addBox(g, 0, 0, 1.8 - i * 0.75, 7.2, 0.3 * (i + 1), 0.85, quartz, true);
    }

    // Interior white stone-tile floor (y = 1.22) spanning Classroom (left) + Hallway (center) + Cafeteria (right)
    addBox(g, 0, 1.12, -11, 31, 0.14, 19, tileMat, true);

    // Outer Red-Brick Walls (leave wide 4.4m open front entrance at z = -1.5, x = -2.2..2.2!)
    // Front wall left & right of entrance
    addBox(g, -9.2, 1.2, -1.5, 13.0, 6.2, 0.7, brickMat, true);
    addBox(g,  9.2, 1.2, -1.5, 13.0, 6.2, 0.7, brickMat, true);
    // Entrance header + white trim + sign
    addBox(g, 0, 4.8, -1.5, 5.4, 2.6, 0.7, brickMat);
    const schoolSign = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ map: makeSignTex('MONSTER SCHOOL', '#7c2418', '#fff4cc') }));
    schoolSign.scale.set(5.2, 1.0, 0.12);
    schoolSign.position.set(0, 5.8, -1.08);
    g.add(schoolSign);
    // Front dark-glass window strips
    addBox(g, -9.5, 3.0, -1.08, 7.5, 1.8, 0.14, glass);
    addBox(g,  9.5, 3.0, -1.08, 7.5, 1.8, 0.14, glass);

    // Back, Left, Right walls
    addBox(g, 0, 1.2, -20.5, 31.4, 6.2, 0.7, brickMat, true);
    addBox(g, -15.5, 1.2, -11, 0.7, 6.2, 19.6, brickMat, true);
    addBox(g,  15.5, 1.2, -11, 0.7, 6.2, 19.6, brickMat, true);

    // Two-story left wing upper facade (classic Platabush silhouette)
    addBox(g, -9.5, 7.4, -11, 12.6, 3.4, 19.6, brickMat);
    addBox(g, -9.5, 10.8, -11, 13.2, 0.5, 20.2, quartz);
    // Main flat white quartz roof + crisp horizontal trim band
    addBox(g, 3.2, 7.4, -11, 25.4, 0.45, 20.2, quartz);
    addBox(g, 0, 7.1, -1.1, 31.8, 0.35, 0.4, quartz);

    // Divider wall between Classroom (x < -2.5) and Cafeteria (x > 2.5) with wide open doorways
    addBox(g, -3.2, 1.2, -15.5, 0.5, 6.0, 9.5, brickMat, true);
    addBox(g,  3.2, 1.2, -15.5, 0.5, 6.0, 9.5, brickMat, true);

    // ---- CLASSROOM (Left Wing: x = -14..-4, z = -19..-3) ----
    const classSign = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ map: makeSignTex('CLASSROOM', '#1d4d2b', '#ffffff') }));
    classSign.scale.set(3.2, 0.65, 0.1);
    classSign.position.set(-9, 5.2, -20.05);
    g.add(classSign);
    // Green chalkboard framed in oak
    addBox(g, -9, 2.5, -20.0, 5.4, 2.2, 0.16, mat(0x1b4b2a));
    addBox(g, -9, 2.35, -19.95, 5.6, 0.18, 0.22, darkOak);
    // Bookshelves flanking chalkboard
    addBox(g, -13.2, 1.25, -19.7, 2.0, 3.2, 0.7, darkOak, true);
    addBox(g,  -4.8, 1.25, -19.7, 2.0, 3.2, 0.7, darkOak, true);
    // Round white wall clock
    const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 14), quartz);
    clock.rotation.x = Math.PI / 2; clock.position.set(-9, 5.9, -20.0); g.add(clock);
    // Teacher desk + 6 student desks
    addBox(g, -9, 1.25, -16.8, 2.4, 0.9, 1.1, darkOak, true);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        addBox(g, -12.6 + c * 3.4, 1.25, -12.5 + r * 3.6, 1.8, 0.82, 1.0, oak, true);
        addBox(g, -12.6 + c * 3.4, 1.25, -11.4 + r * 3.6, 1.4, 0.46, 0.55, darkOak, true);
      }
    }
    classroom.build(g);

    // ---- CAFETERIA (Right Wing: x = 4..15, z = -19..-3) ---- (v21 polish: lively Monster School lunch room)
    const cafeSign = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ map: makeSignTex('CAFETERIA', '#b85014', '#fff7d6') }));
    cafeSign.scale.set(3.4, 0.7, 0.1);
    cafeSign.position.set(9.5, 5.9, -20.05);
    g.add(cafeSign);

    // Ceiling (underside of the roof) + warm ceiling light panels
    const ceilMat = mat(0xf4f1ea);
    addBox(g, 9.4, 7.22, -11, 11.6, 0.16, 18.4, ceilMat);
    const lightMat = new THREE.MeshBasicMaterial({ color: 0xfffbe0 });
    const lightFrame = mat(0xbfc6cc);
    for (const lx of [6.6, 12.2]) {
      for (const lz of [-16.2, -11.2, -6.2]) {
        addBox(g, lx, 7.08, lz, 1.9, 0.14, 0.8, lightFrame);
        addBox(g, lx + 0.08, 7.02, lz, 1.7, 0.07, 0.62, lightMat);
      }
    }
    // Warm fill light so the lunch room feels bright
    const cafeLight = new THREE.PointLight(0xfff1cc, 1.1, 22, 1.2);
    cafeLight.position.set(9.4, 6.4, -11);
    g.add(cafeLight);

    // Windows on the right brick wall (x = 15.5): sky-blue glass with white frames
    const winGlass = new THREE.MeshBasicMaterial({ color: 0x9fdcff });
    const winFrame = quartz;
    for (const wz of [-16.5, -11.0, -5.5]) {
      addBox(g, 15.1, 3.0, wz, 0.12, 2.9, 3.6, winFrame);
      addBox(g, 15.02, 3.12, wz, 0.1, 2.64, 3.34, winGlass);
      addBox(g, 14.98, 3.12, wz, 0.08, 2.64, 0.1, winFrame);
      addBox(g, 14.98, 4.38, wz, 0.08, 0.1, 3.34, winFrame);
      addBox(g, 14.9, 2.9, wz, 0.5, 0.14, 3.8, quartz); // sill
    }

    // Menu board on the back wall, above the counter
    const menuTex = (() => {
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
      const c = cv.getContext('2d');
      c.fillStyle = '#1f3b2a'; c.fillRect(0, 0, 256, 128);
      c.strokeStyle = '#c9a36a'; c.lineWidth = 8; c.strokeRect(4, 4, 248, 120);
      c.fillStyle = '#ffffff'; c.font = 'bold 26px sans-serif'; c.textAlign = 'center';
      c.fillText("TODAY'S MENU", 128, 36);
      c.font = 'bold 18px sans-serif'; c.textAlign = 'left'; c.fillStyle = '#ffe9a8';
      c.fillText('🍗 Chicken   🍎 Apple', 22, 68);
      c.fillText('🍕 Pizza     🍞 Bread', 22, 92);
      c.fillText('🥩 Steak     🍰 Cake', 22, 116);
      const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; return t;
    })();
    addBox(g, 9.5, 3.55, -20.1, 5.4, 2.5, 0.12, darkOak);
    const menuBoard = new THREE.Mesh(new THREE.PlaneGeometry(5.1, 2.25), new THREE.MeshBasicMaterial({ map: menuTex }));
    menuBoard.position.set(9.5, 4.8, -20.02);
    g.add(menuBoard);

    // Serving counter (white) with steel top
    addBox(g, 9.5, 1.25, -17.2, 9.2, 1.05, 1.3, quartz, true);
    addBox(g, 9.5, 2.3, -17.2, 9.4, 0.1, 1.5, mat(0xc9d2dc));
    addBox(g, 9.5, 1.32, -16.53, 9.2, 0.12, 0.04, mat(0xb85014)); // orange front stripe
    // Glass sneeze guard on steel posts, tilted toward the students
    const guardGlass = new THREE.MeshLambertMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.32, depthWrite: false });
    const steel = mat(0x9aa5b1);
    for (const px of [5.1, 7.3, 9.5, 11.7, 13.9]) {
      addBox(g, px, 2.4, -16.62, 0.08, 1.25, 0.08, steel);
      addBox(g, px, 3.55, -16.95, 0.08, 0.08, 0.75, steel);
    }
    const guard = new THREE.Mesh(BOX, guardGlass);
    guard.scale.set(9.2, 1.15, 0.05);
    guard.position.set(9.5, 3.05, -16.6);
    guard.rotation.x = -0.18;
    g.add(guard);
    const guardTop = new THREE.Mesh(BOX, guardGlass);
    guardTop.scale.set(9.2, 0.05, 0.8);
    guardTop.position.set(9.5, 3.66, -16.98);
    g.add(guardTop);
    // Food trays in steel gastronorm pans on the counter
    const panMat = mat(0x8d99a6);
    for (let i = 0; i < 5; i++) {
      const tx = 5.9 + i * 1.8;
      addBox(g, tx, 2.4, -17.15, 1.25, 0.16, 0.85, panMat);
      addBox(g, tx, 2.5, -17.15, 1.05, 0.08, 0.66, mat(0x5d6b7a));
      for (let k = 0; k < 2; k++) {
        const fMesh = buildFoodMesh(FOODS[(i + k * 2) % FOODS.length]);
        fMesh.position.set(tx - 0.24 + k * 0.48, 2.66, -17.15);
        fMesh.scale.setScalar(1.15);
        g.add(fMesh);
      }
    }
    // Stack of clean trays at the left end of the counter
    for (let i = 0; i < 4; i++) addBox(g, 5.0, 2.4 + i * 0.06, -17.2, 0.7, 0.05, 0.55, mat(i % 2 ? 0xd9534f : 0x4a90d9));

    // Villager lunch server behind the counter!
    ctx.villager = buildVillagerMesh();
    ctx.villagerPos.set(9.5, 1.26, -18.6);
    ctx.villager.position.copy(ctx.villagerPos);
    g.add(ctx.villager);
    // Kitchen shelf behind the villager with pots
    addBox(g, 12.6, 2.6, -20.0, 2.6, 0.12, 0.5, darkOak);
    addBox(g, 12.2, 2.72, -20.0, 0.6, 0.45, 0.4, steel);
    addBox(g, 13.1, 2.72, -20.0, 0.5, 0.55, 0.4, mat(0xd9534f));

    // Three long lunch tables with benches on both sides + trays with food
    const trayCols = [0xd9534f, 0x4a90d9, 0xf0ad2c];
    const tableZs = [-13.9, -9.9, -5.9];
    const putTray = (x, z, col, foodIdx) => {
      addBox(g, x, 2.11, z, 0.78, 0.05, 0.56, mat(col));
      const f = buildFoodMesh(FOODS[foodIdx % FOODS.length]);
      f.position.set(x - 0.12, 2.24, z);
      g.add(f);
      addBox(g, x + 0.24, 2.16, z + 0.05, 0.14, 0.16, 0.14, mat(0xf7f7f7)); // milk cup
    };
    tableZs.forEach((tz, row) => {
      addBox(g, 9.6, 1.25, tz, 7.4, 0.86, 1.35, oak, true);
      addBox(g, 9.6, 2.11, tz, 7.5, 0.05, 1.42, mat(0xb9854d)); // lighter table top
      addBox(g, 9.6, 1.25, tz - 1.12, 7.2, 0.46, 0.5, darkOak, true);
      addBox(g, 9.6, 1.25, tz + 1.12, 7.2, 0.46, 0.5, darkOak, true);
      // bench legs
      for (const bx of [6.4, 12.8]) for (const bs of [-1.12, 1.12]) addBox(g, bx, 1.25, tz + bs, 0.14, 0.44, 0.4, mat(0x3b3b3b));
      [-2.6, -0.9, 0.9, 2.6].forEach((dx, i) => {
        if ((row + i) % 3 === 2) return; // leave a couple of empty spots
        putTray(9.6 + dx, tz + ((i % 2) ? 0.3 : -0.3), trayCols[(row + i) % 3], row * 2 + i);
      });
    });

    // NPC students sitting at the tables: Zombie, Creeper, Slime
    const npcDefs = [
      { kind: 'zombie',  x: 7.0,  z: -13.9 - 1.12, face: 0 },
      { kind: 'creeper', x: 12.2, z: -9.9 + 1.12,  face: Math.PI },
      { kind: 'slime',   x: 10.5, z: -5.9 - 1.12,  face: 0 }
    ];
    ctx.cafeNpcs = [];
    npcDefs.forEach((n, i) => {
      const npc = buildStudentNpc(n.kind);
      npc.position.set(n.x, 1.71, n.z);
      npc.rotation.y = n.face;
      g.add(npc);
      npc.userData.baseYaw = n.face; npc.userData.baseBodyY = npc.userData.body.position.y;
      ctx.cafeNpcs.push({ mesh: npc, phase: i * 2.1 });
    });
    // Spawn outside on front staircase courtyard looking straight at the school
    G.x = 0; G.y = 0.2; G.z = 8.5; G.facing = Math.PI;
  }

  // ---- 2. MARS ARENA (Low-G + Walk-In Crashed Rocket + Mars Bot + Rocks) ----
  function buildMars(g) {
    scene.background = new THREE.Color(0xe88838);
    scene.fog = new THREE.Fog(0xe88838, 170, 540);

    const marsSand = mat(0xb84e20);
    const marsDark = mat(0x8a3412);
    const mesaMat = mat(0x9e3d18);
    const metal = mat(0xd8dde4);
    const metalDark = mat(0x7c8794);
    const beige = mat(0xd7ccb4);

    // Mars terrain floor (4 solid slabs with clean hatch cutout at X: 12.9..16.1, Z: -3.7..+0.7 for underground bunker)
    const hx1 = marsBunker.HX - marsBunker.HATCH_W / 2; // 12.9
    const hx2 = marsBunker.HX + marsBunker.HATCH_W / 2; // 16.1
    const hz1 = marsBunker.HZ - marsBunker.HATCH_D / 2; // -3.7
    const hz2 = marsBunker.HZ + marsBunker.HATCH_D / 2; // +0.7
    const MH = 240; // BIG MARS: playable desert -240..240 (was -60..60)
    addBox(g, (-MH + hx1) / 2, -1, 0, hx1 - (-MH), 1, MH * 2, marsSand, true);          // West slab
    addBox(g, (hx2 + MH) / 2, -1, 0, MH - hx2, 1, MH * 2, marsSand, true);              // East slab
    addBox(g, (hx1 + hx2) / 2, -1, (-MH + hz1) / 2, hx2 - hx1, 1, hz1 - (-MH), marsSand, true); // North strip
    addBox(g, (hx1 + hx2) / 2, -1, (hz2 + MH) / 2, hx2 - hx1, 1, MH - hz2, marsSand, true);     // South strip
    marsWorld.build(g);

    // Mars Camp: Enterable Mars Bunker (with satellite dish, auto doors, disco & screen) + Solar umbrellas
    marsBunker.build(g);
    marsBoss.build(g);
    // (Old blue solar umbrellas replaced by the wooden loungers + fan umbrellas in marsworld.js)

    // ---- v21: TALL UPRIGHT SILVER RESCUE ROCKET (Starship-like) with ROUND interior, 2 floors + ladder ----
    // Reference: STRANDED ON MARS 15:35 / 27:30 (upright silver rocket, pointed nose, fins),
    // 16:30 / 23:50 (round ribbed light-grey interior, ring lights, curved control panels, seats).
    const RX = -9, RZ = -14.5;
    const RR = 4.0;            // outer radius
    const RI = 3.75;           // inner radius
    const BODY_H = 15.0;       // cylinder height
    const F2 = 5.6;            // second floor height
    ctx.rocketShape = { x: RX, z: RZ, r: RI, h: BODY_H, doorHalf: 0.42 };
    const silver = new THREE.MeshLambertMaterial({ color: 0xdfe4ea });
    const silverDark = new THREE.MeshLambertMaterial({ color: 0x9aa3ad });
    const bandMat = new THREE.MeshLambertMaterial({ color: 0x2b2f36 });
    const innerWall = new THREE.MeshLambertMaterial({ color: 0xe9edf1, side: THREE.BackSide });
    const ribMat = new THREE.MeshLambertMaterial({ color: 0xb9c1ca });
    const floorMat = new THREE.MeshLambertMaterial({ color: 0x8d97a3 });
    const panelDark = new THREE.MeshLambertMaterial({ color: 0x2a3140 });

    // Launch pad
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.5, 0.3, 32), new THREE.MeshLambertMaterial({ color: 0x6f7780 }));
    pad.position.set(RX, 0.15, RZ); g.add(pad);
    W.platforms.push({ x: RX, y: 0.3, z: RZ, sx: 11, sy: 0.3, sz: 11, type: 'solid' });

    // Outer hull: cylinder with a door gap facing +Z (toward the spawn)
    const doorHalf = 0.42;
    // The door is only at the bottom (height DOOR_H); above it the hull is a closed cylinder,
    // otherwise the doorway gap becomes a full-height slit that makes the rocket look cut open.
    const DOOR_H = 3.6;
    const hullMat = new THREE.MeshLambertMaterial({ color: 0xdfe4ea, side: THREE.DoubleSide });
    const hull = new THREE.Mesh(
      new THREE.CylinderGeometry(RR, RR, DOOR_H, 40, 1, true, doorHalf, Math.PI * 2 - doorHalf * 2),
      hullMat
    );
    hull.position.set(RX, 0.3 + DOOR_H / 2, RZ); g.add(hull);
    const hullUp = new THREE.Mesh(new THREE.CylinderGeometry(RR, RR, BODY_H - DOOR_H, 40, 1, true), hullMat);
    hullUp.position.set(RX, 0.3 + DOOR_H + (BODY_H - DOOR_H) / 2, RZ); g.add(hullUp);
    // Inner wall (seen from inside)
    const inner = new THREE.Mesh(
      new THREE.CylinderGeometry(RI, RI, DOOR_H, 40, 1, true, doorHalf, Math.PI * 2 - doorHalf * 2),
      innerWall
    );
    inner.position.set(RX, 0.3 + DOOR_H / 2, RZ); g.add(inner);
    const innerUp = new THREE.Mesh(new THREE.CylinderGeometry(RI, RI, BODY_H - 0.2 - DOOR_H, 40, 1, true), innerWall);
    innerUp.position.set(RX, 0.3 + DOOR_H + (BODY_H - 0.2 - DOOR_H) / 2, RZ); g.add(innerUp);
    // Black bands near the nose & bottom (27:30 look) + panel seam lines
    for (const [by, bh] of [[0.3 + BODY_H - 1.2, 0.7], [1.0, 0.5]]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(RR + 0.04, RR + 0.04, bh, 40, 1, true, doorHalf, Math.PI * 2 - doorHalf * 2), bandMat);
      band.material.side = THREE.DoubleSide;
      band.position.set(RX, by, RZ); g.add(band);
    }
    // Nose cone (silver with dark tip)
    const noseC = new THREE.Mesh(new THREE.ConeGeometry(RR, 5.2, 40), silver);
    noseC.position.set(RX, 0.3 + BODY_H + 2.6, RZ); g.add(noseC);
    const noseTip = new THREE.Mesh(new THREE.ConeGeometry(RR * 0.32, 1.7, 40), silverDark);
    noseTip.position.set(RX, 0.3 + BODY_H + 4.35, RZ); g.add(noseTip);
    // Flaps / fins: two small top flaps and two larger bottom fins
    for (const s of [-1, 1]) {
      const finB = new THREE.Mesh(BOX, silverDark);
      finB.scale.set(0.25, 3.2, 2.2); finB.position.set(RX + s * (RR + 0.9), 1.9, RZ); g.add(finB);
      const finT = new THREE.Mesh(BOX, silverDark);
      finT.scale.set(0.22, 2.0, 1.5); finT.position.set(RX + s * (RR + 0.6), 0.3 + BODY_H - 1.6, RZ - 0.4); g.add(finT);
    }
    // Door frame around the bottom door + small ramp
    const doorW = 2 * RR * Math.sin(doorHalf);
    for (const s of [-1, 1]) {
      const fr = new THREE.Mesh(BOX, bandMat);
      fr.scale.set(0.22, 3.4, 0.5);
      fr.position.set(RX + s * (doorW / 2 + 0.05), 0.3 + 1.7, RZ + RR * Math.cos(doorHalf) - 0.05);
      g.add(fr);
      fr.userData.rocketDoor = true;
    }
    const lintel = new THREE.Mesh(BOX, bandMat);
    lintel.scale.set(doorW + 0.5, 0.25, 0.5);
    lintel.position.set(RX, 0.3 + 3.5, RZ + RR * Math.cos(doorHalf) - 0.05);
    g.add(lintel);
    lintel.userData.rocketDoor = true;
    addBox(g, RX, 0, RZ + RR + 1.0, doorW + 0.4, 0.3, 2.0, silverDark, true);
    const doorSign = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ map: makeSignTex('ROCKET', '#2b2f36', '#ffffff') }));
    doorSign.scale.set(2.4, 0.55, 0.08);
    doorSign.position.set(RX, 0.3 + 4.1, RZ + RR + 0.05);
    g.add(doorSign);
    doorSign.userData.rocketDoor = true;

    // Solid collision ring for the hull (segments, leaving the door open)
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      let d = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(d) < doorHalf + 0.12) continue;
      const wx = RX + Math.sin(a) * (RR - 0.1), wz = RZ + Math.cos(a) * (RR - 0.1);
      // tall thin invisible collider: use a platform whose top is high so player can't step on it
      W.platforms.push({ x: wx, y: 0.3 + BODY_H + 6, z: wz, sx: 1.0, sy: BODY_H + 6, sz: 1.0, type: 'solid', rocketWall: true });
    }

    // ---- INTERIOR ----
    // Ground floor
    const fl1 = new THREE.Mesh(new THREE.CylinderGeometry(RI, RI, 0.12, 40), floorMat);
    fl1.position.set(RX, 0.36, RZ); g.add(fl1);
    W.platforms.push({ x: RX, y: 0.42, z: RZ, sx: RI * 1.9, sy: 0.12, sz: RI * 1.9, type: 'solid' });
    // Second floor (ring deck with a ladder hole at the back)
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(RI, RI, 0.18, 40), floorMat);
    deck.position.set(RX, F2 - 0.09, RZ); g.add(deck);
    W.platforms.push({ x: RX, y: F2, z: RZ, sx: RI * 1.9, sy: 0.18, sz: RI * 1.9, type: 'solid', rocketDeck: true });
    // Ladder from ground floor to deck (back-left)
    const ladX = RX - 2.2, ladZ = RZ - 2.0;
    const railMat = new THREE.MeshLambertMaterial({ color: 0xf2c230 });
    for (const s of [-1, 1]) {
      const rail = new THREE.Mesh(BOX, railMat);
      rail.scale.set(0.1, F2 - 0.3, 0.1); rail.position.set(ladX + s * 0.38, 0.42 + (F2 - 0.3) / 2, ladZ); g.add(rail);
    }
    for (let i = 0; i < 9; i++) {
      const rung = new THREE.Mesh(BOX, railMat);
      rung.scale.set(0.8, 0.08, 0.08); rung.position.set(ladX, 0.8 + i * 0.58, ladZ); g.add(rung);
    }
    ctx.rocketLadder = { x: ladX, z: ladZ, top: F2 };

    // Curved ribbed walls: vertical ribs + horizontal ring ribs on both floors
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < doorHalf + 0.05) continue;
      const rib = new THREE.Mesh(BOX, ribMat);
      rib.scale.set(0.16, BODY_H - 0.6, 0.12);
      rib.position.set(RX + Math.sin(a) * (RI - 0.06), 0.3 + BODY_H / 2, RZ + Math.cos(a) * (RI - 0.06));
      rib.rotation.y = a;
      g.add(rib);
    }
    for (const ry of [3.2, F2 + 2.6, F2 + 5.6, BODY_H - 0.6]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(RI - 0.08, 0.07, 6, 40), ribMat);
      ring.rotation.x = Math.PI / 2; ring.position.set(RX, ry, RZ); g.add(ring);
    }
    // Ceiling ring lights on each floor
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfffbe6 });
    for (const ly of [F2 - 0.35, 0.3 + BODY_H - 0.3]) {
      const lamp = new THREE.Mesh(new THREE.TorusGeometry(RI - 0.7, 0.12, 8, 40), lampMat);
      lamp.rotation.x = Math.PI / 2; lamp.position.set(RX, ly, RZ); g.add(lamp);
      const pl = new THREE.PointLight(0xfff4d6, 1.0, 14, 1.2);
      pl.position.set(RX, ly - 0.4, RZ); g.add(pl);
    }
    // Top ceiling disc
    const ceilD = new THREE.Mesh(new THREE.CylinderGeometry(RI, RI, 0.15, 40), ribMat);
    ceilD.position.set(RX, 0.3 + BODY_H - 0.05, RZ); g.add(ceilD);

    // Control panels with many buttons & screens around the curved wall (both floors)
    const screenCols = [0x39e06a, 0x2fb7ff, 0xffb02e, 0xff4d4d];
    const btnCols = [0xff3b3b, 0x3bff6a, 0xffe23b, 0x3ba0ff, 0xffffff];
    const makePanel = (a, y, big) => {
      const grp = new THREE.Group();
      const w = big ? 2.2 : 1.6, h = big ? 1.6 : 1.2;
      const base = new THREE.Mesh(BOX, panelDark); base.scale.set(w, h, 0.18); grp.add(base);
      const scr = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: screenCols[Math.floor(Math.abs(a) * 3) % screenCols.length] }));
      scr.scale.set(w * 0.55, h * 0.45, 0.04); scr.position.set(-w * 0.15, h * 0.2, 0.1); grp.add(scr);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        const b = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: btnCols[(r * 3 + c + Math.floor(a * 5) + 9) % btnCols.length] }));
        b.scale.set(0.14, 0.14, 0.05);
        b.position.set(w * 0.22 + c * 0.2, h * 0.32 - r * 0.22, 0.1);
        grp.add(b);
      }
      const desk = new THREE.Mesh(BOX, silverDark); desk.scale.set(w, 0.12, 0.7); desk.position.set(0, -h / 2 - 0.05, 0.35); grp.add(desk);
      grp.position.set(RX + Math.sin(a) * (RI - 0.2), y, RZ + Math.cos(a) * (RI - 0.2));
      grp.rotation.y = a + Math.PI; // face inward
      g.add(grp);
    };
    // big central monitor on ground floor (CONNECTING...)
    ctx.rocketScreenMat = new THREE.MeshBasicMaterial({ map: makeScreenTex('connect') });
    const monitor = new THREE.Mesh(BOX, ctx.rocketScreenMat);
    monitor.scale.set(3.0, 1.5, 0.12);
    monitor.position.set(RX, 2.9, RZ - RI + 0.25);
    g.add(monitor);
    [-2.3, -1.35, 1.35, 2.3].forEach((a, i) => makePanel(a, 2.2, false));
    [1.0, 1.9, -1.0, -1.9, Math.PI].forEach((a) => makePanel(a, F2 + 1.8, true));

    // Seats: pilot seats facing the panels
    const seatMat = new THREE.MeshLambertMaterial({ color: 0x3a4454 });
    const makeSeat = (x, y, z, face) => {
      const s = new THREE.Group();
      const base = new THREE.Mesh(BOX, seatMat); base.scale.set(0.9, 0.25, 0.9); base.position.y = 0.55; s.add(base);
      const back = new THREE.Mesh(BOX, seatMat); back.scale.set(0.9, 1.0, 0.2); back.position.set(0, 1.1, -0.38); s.add(back);
      const post = new THREE.Mesh(BOX, silverDark); post.scale.set(0.18, 0.45, 0.18); post.position.y = 0.22; s.add(post);
      s.position.set(x, y, z); s.rotation.y = face; g.add(s);
    };
    makeSeat(RX - 1.2, 0.42, RZ - 1.6, Math.PI);
    makeSeat(RX + 1.2, 0.42, RZ - 1.6, Math.PI);
    makeSeat(RX + 1.6, F2, RZ + 1.4, 0.6);
    makeSeat(RX - 0.2, F2, RZ + 1.9, 0.1);
    // Storage crates
    addBox(g, RX + 2.6, F2, RZ - 1.8, 0.9, 0.9, 0.9, new THREE.MeshLambertMaterial({ color: 0xc9a36a }));
    addBox(g, RX + 2.6, F2 + 0.9, RZ - 1.8, 0.7, 0.6, 0.7, new THREE.MeshLambertMaterial({ color: 0xb08a52 }));

    // Enable low gravity & mount Mars Bot!
    if (M.setGravityMul) M.setGravityMul(0.38);
    marsBot.mount();

    G.x = 0; G.y = 0.2; G.z = 3.5; G.facing = Math.PI;
  }

  // ---- 3. PvP ARENA (Cartoon POW! Coliseum) ----
  function buildPvp(g) {
    scene.background = new THREE.Color(0x5bb2ff);
    scene.fog = new THREE.Fog(0x5bb2ff, 48, 130);
    addClouds(g, 22, 0xffffff, 10);

    const sandstone = mat(0xdcc288);
    const sandDark = mat(0xc2a366);
    const brickMat = new THREE.MeshLambertMaterial({ map: makeBrickTex() });
    const gold = mat(0xf4c430);

    // Coliseum floor
    addBox(g, 0, -1, 0, 32, 1, 32, sandstone, true);
    addBox(g, 0, 0, 0, 16, 0.06, 16, sandDark);
    addBox(g, 0, 0.03, 0, 4, 0.05, 4, gold);

    // Outer low walls + corner pillars with torches
    addBox(g, 0, 0, -15.5, 32, 3.2, 1.2, brickMat, true);
    addBox(g, 0, 0,  15.5, 32, 3.2, 1.2, brickMat, true);
    addBox(g, -15.5, 0, 0, 1.2, 3.2, 32, brickMat, true);
    addBox(g,  15.5, 0, 0, 1.2, 3.2, 32, brickMat, true);
    [[-14, -14], [14, -14], [-14, 14], [14, 14]].forEach(([px, pz]) => {
      addBox(g, px, 0, pz, 2.2, 5.2, 2.2, sandstone, true);
      const flame = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: 0xffa629 }));
      flame.scale.set(0.9, 1.1, 0.9); flame.position.set(px, 5.8, pz); g.add(flame);
    });
    // 2 cover blocks + 2 bounce pads
    addBox(g, -5.5, 0, 0, 2.0, 1.4, 2.0, brickMat, true);
    addBox(g,  5.5, 0, 0, 2.0, 1.4, 2.0, brickMat, true);
    const b1 = addBox(g, 0, 0, -7, 2.2, 0.25, 2.2, mat(0xff42d4));
    W.platforms.push({ x: 0, y: 0.25, z: -7, sx: 2.2, sy: 0.25, sz: 2.2, type: 'bounce', bouncePower: 16 });
    const b2 = addBox(g, 0, 0, 7, 2.2, 0.25, 2.2, mat(0xff42d4));
    W.platforms.push({ x: 0, y: 0.25, z: 7, sx: 2.2, sy: 0.25, sz: 2.2, type: 'bounce', bouncePower: 16 });
    void b1; void b2;

    ctx.pvpHp = ctx.pvpMaxHp;
    ctx.pvpWins = {};
    ctx.pvpMatchOver = false;
    pvpWinnerEl.classList.add('hidden');
    const sp = ctx.pvpSpawns[Math.floor(Math.random() * 4)];
    G.x = sp.x; G.y = 0.2; G.z = sp.z; G.facing = Math.atan2(-sp.x, -sp.z);
  }

  // ---- 4. SKELETON ARCHERY RANGE ----
  function buildArchery(g) {
    scene.background = new THREE.Color(0x6ec3ff);
    scene.fog = new THREE.Fog(0x6ec3ff, 50, 140);
    addClouds(g, 22, 0xffffff, 10);

    const grass = mat(0x5aa83b);
    const wood = mat(0x8e5c2e);
    const oak = mat(0xb8844c);
    const brickMat = new THREE.MeshLambertMaterial({ map: makeBrickTex() });

    // Range field
    addBox(g, 0, -1, -6, 36, 1, 52, grass, true);
    // Wooden firing line deck
    addBox(g, 0, 0, 2, 16, 0.22, 6, oak, true);
    addBox(g, 0, 0.22, -1.1, 16, 0.85, 0.35, wood, true); // low rail
    // Side brick walls
    addBox(g, -11, 0, -10, 1.0, 4.2, 34, brickMat, true);
    addBox(g,  11, 0, -10, 1.0, 4.2, 34, brickMat, true);
    // Backstop wall
    addBox(g, 0, 0, -25, 23, 6.2, 1.2, brickMat, true);

    // v55: four targets at different distances and heights, one slowly moving
    ctx.targetCenter.set(0, 3.0, -22.6);
    ctx.targetRadius = 2.0;
    ARCH.targets = [];
    ARCH.targets.push(archMakeTarget(g, -6.2, 2.3, -11.5, 1.25, false));  // near, left, low
    const mv = archMakeTarget(g, 5.8, 2.6, -15.5, 1.3, true); mv.amp = 1.6; mv.spd = 0.55; ARCH.targets.push(mv); // moving, slowly
    ARCH.targets.push(archMakeTarget(g, -4.6, 4.3, -19.0, 1.45, false));  // far-ish, left, high
    ARCH.targets.push(archMakeTarget(g, 0.4, 3.0, -22.6, 2.0, false));    // far, middle
    {
      const bs = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ map: makeSignTex('MOVING +3', '#1d5fbf', '#ffe45c') }));
      bs.scale.set(2.6, 0.6, 0.1); bs.position.set(5.8, 5.3, -22.6); g.add(bs);
    }

    const sign = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ map: makeSignTex('BULLSEYE = 10!', '#a81c1c', '#ffe45c') }));
    sign.scale.set(6.4, 1.1, 0.14);
    sign.position.set(0, 6.2, -24.2);
    g.add(sign);

    ctx.arrows = [];
    G.x = 0; G.y = 0.35; G.z = 1.8; G.facing = Math.PI;
  }

  /* v21: Rocket interior camera — when the player is inside the crashed rocket, any hull wall
     (or the roof) that stands between the camera and the player fades out so the interior stays visible. */
  function setRocketFade(mesh, faded) {
    if (!mesh || !mesh.material) return;
    if (mesh.userData.rocketBaseOpacity === undefined) {
      mesh.userData.rocketBaseOpacity = mesh.material.opacity;
      mesh.userData.rocketBaseTransparent = mesh.material.transparent;
      mesh.userData.rocketBaseDepth = mesh.material.depthWrite;
    }
    if (mesh.userData.rocketFaded === !!faded) return;
    mesh.userData.rocketFaded = !!faded;
    if (!mesh.userData.rocketMatOwned) { mesh.material = mesh.material.clone(); mesh.userData.rocketMatOwned = true; }
    const mm = mesh.material;
    mm.transparent = faded ? true : mesh.userData.rocketBaseTransparent;
    mm.opacity = faded ? 0.1 : mesh.userData.rocketBaseOpacity;
    mm.depthWrite = faded ? false : mesh.userData.rocketBaseDepth;
    mm.needsUpdate = true;
  }
  function updateRocketCamera() {
    const rs = ctx.rocketShape;
    if (!rs || ctx.current !== 'mars') return;
    const pd = Math.hypot(G.x - rs.x, G.z - rs.z);
    const inside = pd < rs.r + 0.1 && G.y > -0.5 && G.y < rs.h;
    // Door frame / ROCKET sign sit right at the doorway; hide them while the player is inside
    // so they never fill the camera when it stands near the door.
    if (ctx.arenaGroup) ctx.arenaGroup.traverse(o => { if (o.userData && o.userData.rocketDoor) o.visible = !inside; });
    if (!inside) return;
    const c = camera.position;
    // Stay close to the player inside the rocket so the doorway frame / sign never fills the view
    {
      const px = c.x - G.x, pz = c.z - G.z;
      const pd2 = Math.hypot(px, pz);
      const want = 2.8;
      if (pd2 > want) {
        c.x = G.x + px / pd2 * want;
        c.z = G.z + pz / pd2 * want;
        if (c.y > G.y + 3.0) c.y = G.y + 3.0;
        camera.lookAt(G.x, G.y + 1.25, G.z);
      }
    }
    let dx = c.x - rs.x, dz = c.z - rs.z;
    const cd = Math.hypot(dx, dz);
    const maxR = rs.r - 0.45;
    let changed = false;
    if (cd > maxR) {
      c.x = rs.x + dx / cd * maxR;
      c.z = rs.z + dz / cd * maxR;
      changed = true;
    }
    const maxY = rs.h - 0.6;
    if (c.y > maxY) { c.y = maxY; changed = true; }
    if (changed) camera.lookAt(G.x, G.y + 1.25, G.z);
  }

  // Keep players from walking through the round hull (door gap on the +Z side stays open)
  function constrainRocketWalls() {
    const rs = ctx.rocketShape;
    if (!rs || ctx.current !== 'mars') return;
    const dx = G.x - rs.x, dz = G.z - rs.z;
    const d = Math.hypot(dx, dz);
    if (G.y > rs.h - 0.5 || G.y < -0.5) return;
    const ang = Math.atan2(dx, dz);
    const inDoor = Math.abs(ang) < rs.doorHalf + 0.05;
    const limit = rs.r - 0.35;
    if (d > limit && d < rs.r + 0.6 && !inDoor) {
      G.x = rs.x + dx / d * limit;
      G.z = rs.z + dz / d * limit;
    }
    // Ladder: stand next to it and hold jump / move forward to climb up to the 2nd floor
    const L = ctx.rocketLadder;
    if (L && Math.hypot(G.x - L.x, G.z - L.z) < 1.1 && G.y < L.top - 0.05) {
      const K = G.keys || new Set();
      const up = K.has('Space') || K.has('KeyW') || K.has('ArrowUp') || (G.joyY || 0) < -0.3 || !!G.jumpHeld;
      if (up || G.vy > 1) { G.vy = 0; G.y = Math.min(L.top, G.y + 0.09); }
      else if (G.y > 0.45 && !G.onGround) { G.vy = 0; }
    }
  }

  /* ================================================================== */
  /* ARENA SWITCHING                                                     */
  /* ================================================================== */

  function clearArena() {
    marsBot.unmount();
    marsBunker.unmount();
    marsBoss.unmount();
    marsWorld.unmount();
    classroom.unmount();
    newYear.unmount();
    if (M.setGravityMul) M.setGravityMul(1.0);
    if (ctx.heldFood && ctx.heldFood.mesh && ctx.heldFood.mesh.parent) {
      ctx.heldFood.mesh.parent.remove(ctx.heldFood.mesh);
    }
    ctx.heldFood = null;
    ctx.droppedFoods = [];
    ctx.arrows = [];
    if (typeof archLeave === 'function') archLeave();
    ctx.villager = null;
    ctx.rocketParts = null;
    ctx.cafeNpcs = [];
    if (ctx.arenaGroup) {
      scene.remove(ctx.arenaGroup);
      ctx.arenaGroup = null;
    }
    pvpHudEl.classList.add('hidden');
    pvpWinnerEl.classList.add('hidden');
    crosshairEl.classList.add('hidden');
    actionsEl.classList.add('hidden');
    badgeEl.classList.add('hidden');
    village.cleanup();
    winter.cleanup();
    endWorld.unmount();
    dayNight.clearArenaBindings();
  }

  const endWorld = createEndWorld(M, Coop, ctx);
  ctx.setArena = (id, b) => setArena(id, b);

  function setArena(id, broadcast = false) {
    const wantVillage = id === 'village';
    if (wantVillage) id = 'school'; // Village lives next to the school now
    const def = ARENA_LIST.find(a => a.id === id) || ARENA_LIST[0];
    const prev = ctx.current;
    ctx.current = def.id;

    clearArena();

    if (def.id === 'parkour') {
      if (M.setWorldVisible) M.setWorldVisible(true);
      if (ctx.skyBackup) scene.background = ctx.skyBackup;
      if (ctx.fogBackup) scene.fog = ctx.fogBackup;
      if (prev !== 'parkour') M.resetRun && M.resetRun();
    } else {
      if (!ctx.skyBackup) ctx.skyBackup = scene.background ? scene.background.clone() : new THREE.Color(0x6ec3ff);
      if (!ctx.fogBackup) ctx.fogBackup = scene.fog;
      if (M.setWorldVisible) M.setWorldVisible(false);
      // Clear parkour hazards/sweepers/platforms for clean arena physics
      W.platforms.length = 0;
      W.hazards.length = 0;
      W.sweepers.length = 0;
      W.coins.length = 0;
      ctx.arenaGroup = new THREE.Group();
      scene.add(ctx.arenaGroup);

      if (def.id === 'school') {
        buildMonsterSchool(ctx.arenaGroup);
        village.buildVillage(ctx.arenaGroup, { attached: true, ox: 30, oz: 8 });
        if (wantVillage) {
          const spot = village.teleportSpot();
          G.x = spot.x; G.y = 0.25; G.z = spot.z; G.facing = spot.yaw;
        }
      }
      else if (def.id === 'newyear') newYear.build(ctx.arenaGroup);
      else if (def.id === 'mars') buildMars(ctx.arenaGroup);
      else if (def.id === 'pvp') buildPvp(ctx.arenaGroup);
      else if (def.id === 'archery') buildArchery(ctx.arenaGroup);
      else if (def.id === 'end') endWorld.build(ctx.arenaGroup);

      G.vx = 0; G.vy = 0; G.vz = 0;
      G.cp = { x: G.x, y: G.y, z: G.z };
      playerRoot.position.set(G.x, G.y, G.z);
      dayNight.scanArenaClouds();
      M.toast && M.toast(`${def.ico} Loaded ${def.name}!`);
    }

    refreshArenaPicker();
    updateArenaHud();

    // v53: arenas are separate per player; the MAP picker only moves the player who uses it.
    void broadcast;
  }

  /* ================================================================== */
  /* SCHOOL CAFETERIA: VILLAGER RANDOM FOOD & SKELETON RIB-FALL GAG     */
  /* ================================================================== */
  function attachFoodToMesh(mesh, foodDef) {
    if (!mesh) return null;
    const parts = mesh.userData && mesh.userData.parts;
    const arm = parts && parts.arms && parts.arms[1];
    if (!arm) return null;
    const fm = buildFoodMesh(foodDef);
    fm.position.set(0, -0.52, 0.16);
    arm.add(fm);
    return fm;
  }

  function takeRandomFood(forcedId = null) {
    if (ctx.heldFood && ctx.heldFood.mesh && ctx.heldFood.mesh.parent) {
      ctx.heldFood.mesh.parent.remove(ctx.heldFood.mesh);
    }
    const def = (forcedId && FOODS.find(f => f.id === forcedId)) ||
                FOODS[Math.floor(Math.random() * FOODS.length)];
    const mesh = attachFoodToMesh(M.playerMesh && M.playerMesh(), def);
    ctx.heldFood = { def, mesh };
    showFoodBanner(`👨‍🍳 Villager gave you: ${def.ico} ${def.name}!`);
    try { M.AudioSys && M.AudioSys.sfx('coin'); } catch (e) {}
    if (Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'food', id: Coop.id, act: 'take', fid: def.id, eid: Coop.newEid() });
    }
    updateArenaHud();
  }

  function eatHeldFood() {
    if (!ctx.heldFood) return;
    const def = ctx.heldFood.def;
    if (ctx.heldFood.mesh && ctx.heldFood.mesh.parent) {
      ctx.heldFood.mesh.parent.remove(ctx.heldFood.mesh);
    }
    ctx.heldFood = null;
    const charName = (M.playerMesh && M.playerMesh()?.userData?.name) || '';
    if (charName === 'Skeleton') {
      // CANON GAG: Food falls straight through Skeleton's ribs to the cafeteria floor!
      if (ctx.arenaGroup) {
        const drop = buildFoodMesh(def);
        drop.position.set(G.x, G.y + 1.05, G.z);
        ctx.arenaGroup.add(drop);
        ctx.droppedFoods.push({ mesh: drop, vy: -1.5, floorY: 1.38, life: 7.0 });
      }
      showFoodBanner(`💀 ${def.ico} fell right through Skeleton's ribs! (No stomach!)`);
      if (M.spawnBurst) M.spawnBurst(G.x, G.y + 0.9, G.z, 0xe8e4d8, 10, 4);
      try { M.AudioSys && M.AudioSys.sfx('bounce'); } catch (e) {}
    } else {
      ctx.eatAnimTimer = 1.2;
      showFoodBanner(`😋 Nom nom! Ate ${def.ico} ${def.name}!`);
      if (M.spawnBurst) M.spawnBurst(G.x, G.y + 1.45, G.z, def.color, 12, 4);
      try { M.AudioSys && M.AudioSys.sfx('coin'); } catch (e) {}
    }
    if (Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'food', id: Coop.id, act: 'eat', fid: def.id, char: charName, x: G.x, y: G.y, z: G.z, eid: Coop.newEid() });
    }
    updateArenaHud();
  }


  /* ================================================================== */
  /* ARCHERY RANGE v55: first-person bow, hold-to-draw, real aiming      */
  /* ================================================================== */
  const ARCH = {
    on: false, saved: null, vm: null, vmArrow: null, vmString: null, vmPull: null,
    drawing: false, drawT: 0, drawPid: null, keyDraw: false, cd: 0,
    score: 0, shots: 0, hits: 0, time: 60, over: false, best: 0,
    targets: [], remoteBows: new Map(), hudT: 0, lastPop: '', ui: null, round: 1
  };
  const ARCH_ROUND = 60;
  const ARCH_GRAV = 3.0; // light gravity so arrows land near the tapped spot
  try { ARCH.best = +(localStorage.getItem('msp-archery-best') || 0) || 0; } catch (e) {}

  // UI
  const archUi = document.createElement('div');
  archUi.id = 'archeryUi';
  archUi.className = 'hidden';
  archUi.innerHTML = '<div id="archHud"><div class="ah-score">🎯 <b id="archScore">0</b></div><div class="ah-time">⏱️ <b id="archTime">60</b></div><div class="ah-best">🏆 <b id="archBest">0</b></div></div>' +
    '<div id="archPower"><div id="archPowerFill"></div></div>' +
    '<button id="archShoot" type="button">🏹<span>SHOOT</span><small>hold = power</small></button>' +
    '<div id="archHint">Tap a spot to shoot there 🎯 · hold 🏹 SHOOT to draw stronger, release to fire at the crosshair</div>' +
    '<div id="archScores" class="hidden"></div>' +
    '<div id="archOver" class="hidden"><h2>⏱️ TIME\'S UP!</h2><p id="archOverTxt"></p><button id="archAgain" type="button">🏹 PLAY AGAIN</button></div>';
  document.body.appendChild(archUi);
  {
    const st = document.createElement('style');
    st.id = 'msp-archery-style';
    st.textContent = [
      '#archTapMark{position:fixed;z-index:28;width:46px;height:46px;margin:-23px 0 0 -23px;border:3px solid #ffe066;border-radius:50%;pointer-events:none;box-shadow:0 0 0 2px rgba(0,0,0,.5), inset 0 0 0 2px rgba(0,0,0,.4);animation:archMark .7s ease-out forwards}\n#archTapMark::after{content:\'\';position:absolute;left:18px;top:18px;width:6px;height:6px;border-radius:50%;background:#ffe066}\n@keyframes archMark{0%{transform:scale(1.6);opacity:1}100%{transform:scale(.8);opacity:0}}\n#archeryUi{position:fixed;inset:0;z-index:26;pointer-events:none;font-family:inherit}',
      '#archeryUi.hidden{display:none}',
      '#archeryCrosshair{left:50%;top:50%;width:44px;height:44px;z-index:27}',
      '#archeryCrosshair::before{left:21px;top:0;width:2px;height:14px;box-shadow:0 30px 0 rgba(255,255,255,.9),0 0 3px #000,0 30px 3px #000}',
      '#archeryCrosshair::after{left:0;top:21px;width:14px;height:2px;box-shadow:30px 0 0 rgba(255,255,255,.9),0 0 3px #000,30px 0 3px #000}',
      '#archeryCrosshair .ch-ring{position:absolute;left:9px;top:9px;width:26px;height:26px;border:2px solid rgba(255,255,255,.85);border-radius:50%;box-shadow:0 0 3px #000,inset 0 0 3px #000}',
      '#archeryCrosshair .ch-dot{position:absolute;left:19px;top:19px;width:6px;height:6px;border-radius:50%;background:#ff3b3b;box-shadow:0 0 3px #000}',
      '#archeryCrosshair.drawing .ch-ring{border-color:#ffe066;transform:scale(.82)}',
      '#archeryCrosshair.full .ch-dot{background:#5eff7a}',
      '#archHud{position:absolute;left:50%;top:52px;transform:translateX(-50%);display:flex;gap:10px;padding:5px 12px;border-radius:12px;background:rgba(12,18,30,.84);border:2px solid #ffd35a;color:#fff;font-weight:900;font-size:15px;white-space:nowrap}',
      '#archHud .ah-time b{color:#ffe066}',
      '#archShoot{position:absolute;pointer-events:auto;right:calc(env(safe-area-inset-right) + 22px);bottom:150px;width:104px;height:104px;border-radius:50%;border:4px solid #fff;background:radial-gradient(circle at 35% 30%,#ffd95e,#e08a0a);color:#2a1500;font-weight:900;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 6px 0 #7a4a00,0 8px 20px rgba(0,0,0,.45);touch-action:none;user-select:none;-webkit-user-select:none;cursor:pointer;font-size:34px;line-height:1;padding:0}',
      '#archShoot span{font-size:16px;margin-top:2px}',
      '#archShoot small{font-size:9px;opacity:.8}',
      '#archShoot.drawing{transform:scale(.94);background:radial-gradient(circle at 35% 30%,#fff1a8,#ff9d1a)}',
      '#archPower{position:absolute;right:calc(env(safe-area-inset-right) + 136px);bottom:150px;width:16px;height:104px;border-radius:9px;border:2px solid #fff;background:rgba(0,0,0,.45);overflow:hidden;display:flex;align-items:flex-end}',
      '#archPowerFill{width:100%;height:0%;background:linear-gradient(0deg,#5eff7a,#ffe066,#ff4d4d)}',
      '#archHint{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);padding:4px 10px;border-radius:9px;background:rgba(12,18,30,.7);color:#fff;font-weight:800;font-size:12px;white-space:nowrap;transition:opacity .6s}',
      '#archScores{position:absolute;left:calc(env(safe-area-inset-left) + 10px);top:96px;padding:6px 10px;border-radius:10px;background:rgba(12,18,30,.78);color:#fff;font-weight:800;font-size:12px;line-height:1.45}',
      '#archScores.hidden,#archOver.hidden{display:none}',
      '#archOver{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);pointer-events:auto;padding:16px 26px;border-radius:18px;background:rgba(14,18,32,.95);border:3px solid #ffd43b;color:#fff;text-align:center;box-shadow:0 16px 40px rgba(0,0,0,.6)}',
      '#archOver h2{margin:0 0 6px;font-size:24px;color:#ffe066}',
      '#archOver p{margin:0 0 12px;font-size:15px;white-space:pre-line}',
      '#archOver button{padding:10px 20px;border-radius:12px;border:none;background:#38d960;color:#05200b;font-weight:900;font-size:15px;cursor:pointer}',
      '.arch-pop{position:fixed;z-index:33;pointer-events:none;font-weight:900;font-size:30px;color:#fff200;text-shadow:2px 2px 0 #000,-2px -2px 0 #000,2px -2px 0 #000,-2px 2px 0 #000;animation:archPop .9s ease-out forwards;transform:translate(-50%,-50%)}',
      '@keyframes archPop{0%{opacity:1;transform:translate(-50%,-50%) scale(.5)}30%{transform:translate(-50%,-80%) scale(1.25)}100%{opacity:0;transform:translate(-50%,-170%) scale(1)}}',
      '@media (max-height:460px){#archShoot{width:84px;height:84px;bottom:128px;right:calc(env(safe-area-inset-right) + 16px);font-size:28px}#archShoot span{font-size:13px}#archPower{bottom:128px;height:84px;right:calc(env(safe-area-inset-right) + 108px)}#archHud{top:46px;font-size:13px;padding:3px 9px}#archHint{font-size:10px;bottom:4px}#archScores{top:84px}}',
      '@media (orientation:portrait) and (max-width:600px){#archShoot{bottom:190px}#archPower{bottom:190px}#archHint{white-space:normal;width:80%;text-align:center}}'
    ].join('\n');
    document.head.appendChild(st);
  }
  crosshairEl.innerHTML = '<div class="ch-ring"></div><div class="ch-dot"></div>';
  const archShootBtn = archUi.querySelector('#archShoot');
  const archPowerFill = archUi.querySelector('#archPowerFill');
  archUi.querySelector('#archAgain').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); archNewRound(); });

  function archPower() { return Math.min(1, ARCH.drawT / 0.9); }
  function archStartDraw(pid) {
    if (!ARCH.on || ARCH.over || ARCH.cd > 0 || ARCH.drawing) return;
    ARCH.drawing = true; ARCH.drawT = 0; ARCH.drawPid = pid;
    crosshairEl.classList.add('drawing');
    archShootBtn.classList.add('drawing');
    try { M.AudioSys && M.AudioSys.sfx('click'); } catch (e) {}
  }
  function archRelease(pid) {
    if (!ARCH.drawing) return;
    if (pid !== undefined && ARCH.drawPid !== null && pid !== ARCH.drawPid) return;
    const p = archPower();
    ARCH.drawing = false; ARCH.drawPid = null;
    crosshairEl.classList.remove('drawing', 'full');
    archShootBtn.classList.remove('drawing');
    archPowerFill.style.height = '0%';
    shootArcheryArrow(p);
  }
  archShootBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    try { archShootBtn.setPointerCapture(e.pointerId); } catch (_) {}
    archStartDraw(e.pointerId);
  });
  const archBtnUp = (e) => { e.preventDefault(); e.stopPropagation(); archRelease(e.pointerId); };
  archShootBtn.addEventListener('pointerup', archBtnUp);
  archShootBtn.addEventListener('pointercancel', (e) => { if (ARCH.drawing && e.pointerId === ARCH.drawPid) { ARCH.drawing = false; ARCH.drawPid = null; archShootBtn.classList.remove('drawing'); crosshairEl.classList.remove('drawing', 'full'); } });
  archShootBtn.addEventListener('contextmenu', (e) => e.preventDefault());

  // Keyboard: hold the bottle-flip key (F) to draw, release to fire. Capture phase so the
  // bottle-flip minigame does not open on top of the archery range.
  window.addEventListener('keydown', (e) => {
    if (!ARCH.on || G.state !== 'playing') return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const kb = (M.keybinds && M.keybinds.bottle) || 'KeyF';
    if (e.code === kb || e.code === 'KeyF') {
      e.preventDefault(); e.stopImmediatePropagation();
      if (!e.repeat) { ARCH.keyDraw = true; archStartDraw('key'); }
    }
  }, true);
  window.addEventListener('keyup', (e) => {
    if (!ARCH.on) return;
    const kb = (M.keybinds && M.keybinds.bottle) || 'KeyF';
    if ((e.code === kb || e.code === 'KeyF') && ARCH.keyDraw) {
      e.preventDefault(); e.stopImmediatePropagation();
      ARCH.keyDraw = false; archRelease('key');
    }
  }, true);

  // Touch aiming only on the right half (left half belongs to the joystick). Uses pointer ids:
  // a left-half touch that is not the joystick is swallowed before the camera-drag sees it.
  const archCanvas = M.renderer.domElement;
  archCanvas.addEventListener('pointerdown', (e) => {
    if (!ARCH.on || e.pointerType !== 'touch') return;
    // (v55 tap-to-aim: left-half taps are allowed too; the joystick is its own element)
  }, true);

  function archAimDir(out) {
    // Aim = where the first-person view looks. Computed from yaw/pitch (not the camera matrix,
    // which can still be the 3rd-person camera for a frame while the view is switching).
    const C = window.__mspCam;
    const pitch = C && C.state ? (C.state.fpPitch || 0) : 0;
    const yaw = G.camYaw || 0;
    const cp = Math.cos(pitch);
    out.set(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp).normalize();
    return out;
  }
  const _archDir = new THREE.Vector3();

  function makeArchBowMesh() {
    const bow = new THREE.Group();
    const wood = new THREE.MeshLambertMaterial({ color: 0x8a5a2b });
    const woodDark = new THREE.MeshLambertMaterial({ color: 0x6b4320 });
    const grip = new THREE.Mesh(BOX, woodDark); grip.scale.set(0.05, 0.16, 0.06); bow.add(grip);
    for (const s of [-1, 1]) {
      const limb = new THREE.Mesh(BOX, wood); limb.scale.set(0.045, 0.28, 0.05);
      limb.position.set(0, s * 0.2, -0.05); limb.rotation.x = -s * 0.38; bow.add(limb);
      const tip = new THREE.Mesh(BOX, woodDark); tip.scale.set(0.04, 0.13, 0.045);
      tip.position.set(0, s * 0.36, -0.13); tip.rotation.x = -s * 0.73; bow.add(tip);
    }
    const mk = (y0) => { const m = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: 0xeeeeee })); bow.add(m); return m; };
    const s1 = mk(), s2 = mk();
    bow.userData.strings = [s1, s2];
    archSetString(bow, 0);
    return bow;
  }
  // string: two segments from the tips to the nock, pulled back by k (0..1)
  function archSetString(bow, k) {
    const [s1, s2] = bow.userData.strings;
    const tipY = 0.42, tipZ = -0.16, nockZ = -0.02 + k * 0.26;
    for (const [m, s] of [[s1, 1], [s2, -1]]) {
      const dy = tipY, dz = nockZ - tipZ;
      const len = Math.hypot(dy, dz);
      m.scale.set(0.012, len, 0.012);
      m.position.set(0, s * tipY / 2, (tipZ + nockZ) / 2);
      m.rotation.x = -s * Math.atan2(dz, dy);
    }
  }
  function makeArchArrowMesh(len = 0.9) {
    const arrow = new THREE.Group();
    const shaft = new THREE.Mesh(BOX, mat(0xc8a46a)); shaft.scale.set(0.035, 0.035, len); arrow.add(shaft);
    const tip = new THREE.Mesh(BOX, mat(0xb8bcc4)); tip.scale.set(0.075, 0.075, 0.09); tip.position.z = -len / 2 - 0.03; arrow.add(tip);
    const f1 = new THREE.Mesh(BOX, mat(0xf2f2f2)); f1.scale.set(0.012, 0.1, 0.13); f1.position.z = len / 2 - 0.07; arrow.add(f1);
    const f2 = new THREE.Mesh(BOX, mat(0xe23b3b)); f2.scale.set(0.1, 0.012, 0.13); f2.position.z = len / 2 - 0.07; arrow.add(f2);
    return arrow;
  }

  function archBuildViewModel() {
    if (ARCH.vm) return;
    if (!camera.parent) scene.add(camera);
    const vm = new THREE.Group();
    vm.name = 'archeryViewModel';
    const p = M.playerMesh && M.playerMesh();
    const nm = (p && p.userData && p.userData.name) || '';
    const skinCol = nm === 'Skeleton' || nm === 'Wither Skeleton' ? 0xd8d8d8 : nm === 'Zombie' ? 0x4f8a3c : nm === 'Creeper' ? 0x4fbf3a : nm === 'Enderman' ? 0x1a1a1a : nm === 'Slime' ? 0x6ccf5a : nm === 'Ghast' ? 0xf0f0f0 : nm === 'Zombie Pigman' ? 0xe39aa0 : 0xb8845c;
    const sleeve = nm === 'Skeleton' || nm === 'Wither Skeleton' ? 0xd8d8d8 : 0x3a8fd6;
    const armMat = new THREE.MeshLambertMaterial({ color: skinCol });
    const sleeveMat = new THREE.MeshLambertMaterial({ color: sleeve });
    // right arm (lower right) holding the bow
    const rArm = new THREE.Group();
    const rFore = new THREE.Mesh(BOX, sleeveMat); rFore.scale.set(0.2, 0.62, 0.2); rFore.position.set(0.05, -0.36, 0.04); rFore.rotation.z = -0.12; rArm.add(rFore);
    const rHand = new THREE.Mesh(BOX, armMat); rHand.scale.set(0.18, 0.18, 0.18); rHand.position.set(0, 0, 0); rArm.add(rHand);
    rArm.position.set(0.5, -0.5, -1.75);
    rArm.rotation.set(0, 0, 0);
    vm.add(rArm);
    const bow = makeArchBowMesh();
    bow.position.set(0.5, -0.42, -1.75);
    bow.rotation.y = 0.5;
    bow.scale.setScalar(1.35);
    vm.add(bow);
    // left arm pulling the string
    const lArm = new THREE.Group();
    const lFore = new THREE.Mesh(BOX, sleeveMat); lFore.scale.set(0.17, 0.17, 0.42); lFore.position.set(-0.05, -0.1, 0.24); lArm.add(lFore);
    const lHand = new THREE.Mesh(BOX, armMat); lHand.scale.set(0.16, 0.16, 0.16); lHand.position.set(0, 0, -0.06); lArm.add(lHand);
    vm.add(lArm);
    const arrow = makeArchArrowMesh(0.8);
    vm.add(arrow);
    camera.add(vm);
    ARCH.vm = vm; ARCH.vmArrow = arrow; ARCH.vmBow = bow; ARCH.vmPull = lArm;
    archPoseViewModel(0, false);
  }
  function archPoseViewModel(k, drawing) {
    if (!ARCH.vm) return;
    archSetString(ARCH.vmBow, drawing ? k : 0);
    const a = ARCH.vmArrow;
    a.visible = drawing;
    // arrow lies along -z (tip forward), nock follows the string
    a.position.set(0.5, -0.42, -1.75 - 0.3 + (drawing ? k * 0.3 : 0));
    const l = ARCH.vmPull;
    l.visible = drawing;
    l.position.set(0.5, -0.44, -1.42 + k * 0.3);
    l.rotation.set(0.1, 0.05, 0);
    // slight sway
    const t = performance.now() / 1000;
    ARCH.vm.position.set(Math.sin(t * 1.3) * 0.004, Math.sin(t * 2.1) * 0.004 - (drawing ? 0.0 : 0.03), 0);
  }
  function archRemoveViewModel() {
    if (ARCH.vm && ARCH.vm.parent) ARCH.vm.parent.remove(ARCH.vm);
    ARCH.vm = null;
  }

  // Give non-Skeleton characters a bow while they are on the range (Skeleton keeps its own).
  function archGiveBow(mesh, key, store) {
    if (!mesh || !mesh.userData) return;
    const parts = mesh.userData.parts;
    if (!parts) return;
    if (mesh.userData.name === 'Skeleton') return;
    if (parts.extra && parts.extra.bow) { if (parts.extra.bow.userData.archAdded) return; if (mesh.userData.name === 'Herobrine') { parts.extra.bow.visible = true; parts.extra.bow.userData.archShown = true; } return; }
    const bow = makeArchBowMesh();
    bow.userData.archAdded = true;
    const arm = parts.arms && parts.arms[1];
    if (arm) { bow.position.set(0, -0.62, -0.08); bow.rotation.x = -Math.PI / 2; arm.add(bow); }
    else { bow.position.set(0.9, 0.9, -0.9); bow.rotation.x = -Math.PI / 2; mesh.add(bow); }
    if (parts.extra) parts.extra.bow = bow;
    store.set(key, { mesh, bow });
  }
  function archTakeBow(store) {
    store.forEach(({ mesh, bow }) => {
      if (bow.parent) bow.parent.remove(bow);
      const parts = mesh.userData && mesh.userData.parts;
      if (parts && parts.extra && parts.extra.bow === bow) delete parts.extra.bow;
    });
    store.clear();
    const p = M.playerMesh && M.playerMesh();
    const b = p && p.userData.parts && p.userData.parts.extra && p.userData.parts.extra.bow;
    if (b && b.userData.archShown) { b.visible = false; delete b.userData.archShown; }
  }

  function archTargetTex() {
    if (ARCH.tex) return ARCH.tex;
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
    const c = cv.getContext('2d');
    c.fillStyle = '#f8f4ea'; c.fillRect(0, 0, 512, 512);
    const rings = [[246, '#d8201f'], [196, '#f8f4ea'], [146, '#d8201f'], [98, '#f8f4ea'], [52, '#ffd21f']];
    for (const [rr, col] of rings) { c.beginPath(); c.arc(256, 256, rr, 0, Math.PI * 2); c.fillStyle = col; c.fill(); }
    c.strokeStyle = '#5a2d0c'; c.lineWidth = 10; c.beginPath(); c.arc(256, 256, 248, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 3;
    for (const rr of [196, 146, 98, 52]) { c.beginPath(); c.arc(256, 256, rr, 0, Math.PI * 2); c.stroke(); }
    c.fillStyle = '#d8201f'; c.beginPath(); c.arc(256, 256, 16, 0, Math.PI * 2); c.fill();
    const t = new THREE.CanvasTexture(cv);
    ARCH.tex = t;
    return t;
  }
  function archMakeTarget(g, x, y, z, r, moving) {
    const grp = new THREE.Group();
    const wood = mat(0x9a6432);
    const woodDark = mat(0x6e4520);
    const disk = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.28, 40), [woodDark, new THREE.MeshBasicMaterial({ map: archTargetTex() }), woodDark]);
    disk.rotation.x = Math.PI / 2;
    grp.add(disk);
    // straw-bale look rim
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.99, r * 0.06, 8, 40), mat(0xd8b25a));
    rim.position.z = 0.02; grp.add(rim);
    // wooden A-frame stand
    const legTop = -r * 0.55;
    const legH = Math.max(0.5, y + legTop);
    for (const sx of [-1, 1]) {
      const leg = new THREE.Mesh(BOX, wood);
      leg.scale.set(0.18, legH / Math.cos(0.18), 0.18);
      leg.position.set(sx * (r * 0.45 + legH * 0.12), legTop - legH / 2, -0.32);
      leg.rotation.z = -sx * 0.18;
      grp.add(leg);
    }
    const cross = new THREE.Mesh(BOX, woodDark);
    cross.scale.set(r * 1.5, 0.14, 0.14);
    cross.position.set(0, Math.max(0.25, (legTop) * 0.45 + 0.1), -0.32);
    grp.add(cross);
    const foot = new THREE.Mesh(BOX, woodDark);
    foot.scale.set(r * 1.9, 0.12, 0.9);
    foot.position.set(0, -y + 0.06, -0.32);
    grp.add(foot);
    if (moving) {
      // rail under the moving target
      const rail = new THREE.Mesh(BOX, mat(0x555a66));
      rail.scale.set(2 * 1.6 + r * 2.2, 0.1, 0.25);
      rail.position.set(0, -y + 0.05, -0.32);
      g.add(rail); rail.position.x = x;
    }
    // hit flash ring
    const flash = new THREE.Mesh(new THREE.RingGeometry(r * 0.9, r * 1.12, 40), new THREE.MeshBasicMaterial({ color: 0xfff27a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    flash.position.z = 0.2;
    grp.add(flash);
    grp.position.set(x, y, z);
    g.add(grp);
    return { grp, disk, flash, flashT: 0, x0: x, y, z, r, moving: !!moving, phase: Math.random() * 6, amp: 1.5, spd: 0.6, cx: x, cy: y };
  }

  function archEnter() {
    if (ARCH.on) return;
    ARCH.on = true;
    const C = window.__mspCam;
    let stored = null;
    try { stored = localStorage.getItem('msp-cam-view-v1'); } catch (e) {}
    ARCH.saved = { fp: C ? C.isFirstPerson() : false, stored };
    if (C) C.setFirstPerson(true);
    try { if (stored === null) localStorage.removeItem('msp-cam-view-v1'); else localStorage.setItem('msp-cam-view-v1', stored); } catch (e) {}
    // look straight at the targets
    G.camYaw = Math.PI; // camera looks toward -Z when yaw is 0? see below
    G.camYaw = 0;
    if (C && C.state) C.state.fpPitch = 0.02;
    archBuildViewModel();
    ARCH.localBows = ARCH.localBows || new Map();
    archGiveBow(M.playerMesh && M.playerMesh(), 'me', ARCH.localBows);
    archUi.classList.remove('hidden');
    ARCH.hintT = 7;
    archNewRound();
  }
  function archLeave() {
    if (!ARCH.on) return;
    ARCH.on = false;
    ARCH.drawing = false; ARCH.keyDraw = false;
    archRemoveViewModel();
    if (ARCH.localBows) archTakeBow(ARCH.localBows);
    archTakeBow(ARCH.remoteBows);
    archUi.classList.add('hidden');
    archUi.querySelector('#archOver').classList.add('hidden');
    crosshairEl.classList.add('hidden');
    const C = window.__mspCam;
    if (ARCH.saved) {
      if (C) C.setFirstPerson(!!ARCH.saved.fp);
      try { if (ARCH.saved.stored === null) localStorage.removeItem('msp-cam-view-v1'); else localStorage.setItem('msp-cam-view-v1', ARCH.saved.stored); } catch (e) {}
      ARCH.saved = null;
    }
  }
  function archNewRound() {
    ARCH.score = 0; ARCH.shots = 0; ARCH.hits = 0; ARCH.time = ARCH_ROUND; ARCH.over = false;
    archUi.querySelector('#archOver').classList.add('hidden');
    for (let i = ctx.arrows.length - 1; i >= 0; i--) { const a = ctx.arrows[i]; if (a.mesh && a.mesh.parent) a.mesh.parent.remove(a.mesh); if (a.trail && a.trail.parent) a.trail.parent.remove(a.trail); }
    ctx.arrows = [];
    archSendScore();
    archUpdateHud(true);
  }

  function archUpdateHud(force) {
    const s = archUi.querySelector('#archScore'), t = archUi.querySelector('#archTime'), b = archUi.querySelector('#archBest');
    s.textContent = String(ARCH.score);
    t.textContent = String(Math.ceil(Math.max(0, ARCH.time)));
    b.textContent = String(ARCH.best);
    // room scores
    const box = archUi.querySelector('#archScores');
    if (Coop && Coop.active && Coop.remotes && Coop.remotes.size) {
      const rows = ['🏹 Scores'];
      const me = 'You';
      const list = [{ n: me, s: ARCH.score }];
      Coop.remotes.forEach((r) => { if (r.archScore !== undefined && (!Coop.sameArena || Coop.sameArena(r))) list.push({ n: r.name || 'Friend', s: r.archScore }); });
      list.sort((a, c) => c.s - a.s);
      list.forEach(x => rows.push(x.n + ': ' + x.s));
      box.innerHTML = rows.map(x => '<div></div>').join('');
      [...box.children].forEach((d, i) => { d.textContent = rows[i]; });
      box.classList.remove('hidden');
    } else box.classList.add('hidden');
  }
  function archSendScore() {
    if (Coop && Coop.active && Coop.send) Coop.send({ t: 'arrow', id: Coop.id, act: 'score', sc: ARCH.score, eid: Coop.newEid() });
  }

  function archPopup(text, color, worldPos) {
    const el = document.createElement('div');
    el.className = 'arch-pop';
    el.textContent = text;
    el.style.color = color || '#fff200';
    let x = window.innerWidth / 2, y = window.innerHeight * 0.42;
    if (worldPos) {
      const v = worldPos.clone().project(camera);
      if (v.z < 1) { x = (v.x * 0.5 + 0.5) * window.innerWidth; y = (-v.y * 0.5 + 0.5) * window.innerHeight; }
    }
    el.style.left = x + 'px'; el.style.top = y + 'px';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }

  function archRingScore(dist, r) {
    const k = dist / r;
    if (k <= 0.2) return 10;
    if (k <= 0.4) return 8;
    if (k <= 0.6) return 6;
    if (k <= 0.8) return 4;
    if (k <= 1.04) return 2;
    return 0;
  }

  function makeArchFlyingArrow(start, dir, speed, mine, owner) {
    const arrow = makeArchArrowMesh(0.9);
    arrow.position.copy(start);
    arrow.lookAt(start.clone().add(dir));
    arrow.rotateY(Math.PI); // lookAt points +z at target; our tip is -z
    ctx.arenaGroup.add(arrow);
    const tGeo = new THREE.BufferGeometry();
    const N = 14;
    const arr = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { arr[i * 3] = start.x; arr[i * 3 + 1] = start.y; arr[i * 3 + 2] = start.z; }
    tGeo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const trail = new THREE.Line(tGeo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 }));
    trail.frustumCulled = false;
    ctx.arenaGroup.add(trail);
    const a = { mesh: arrow, trail, tpts: [], pos: start.clone(), vel: dir.clone().multiplyScalar(speed), stuck: false, life: 7.0, mine, owner };
    ctx.arrows.push(a);
    return a;
  }

  // Eye position + orientation of the first-person view (independent of the camera matrix).
  function archEye(out) {
    const eh = camera.position.distanceTo(playerRoot.position) < 2.5 ? camera.position.y - G.y : 1.62;
    out.set(G.x, G.y + (eh > 0.5 && eh < 3 ? eh : 1.62), G.z);
    return out;
  }
  const _archEye = new THREE.Vector3();
  function archBasis(fwd, right, up) {
    archAimDir(fwd);
    right.set(-fwd.z, 0, fwd.x); right.y = 0;
    if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
    right.normalize();
    up.crossVectors(right, fwd).normalize();
  }
  // Screen point -> world point the player tapped (ray vs targets, walls, ground)
  function archTapPoint(cx, cy, out) {
    const fwd = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
    archBasis(fwd, right, up);
    const w = window.innerWidth, h = window.innerHeight;
    const nx = (cx / w) * 2 - 1, ny = -((cy / h) * 2 - 1);
    const th = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const dir = fwd.clone().addScaledVector(right, nx * th * (w / h)).addScaledVector(up, ny * th).normalize();
    const o = archEye(_archEye).clone();
    let bestT = Infinity, best = null, bestTarget = null;
    const consider = (t, p, tgt) => { if (t > 0.3 && t < bestT) { bestT = t; best = p; bestTarget = tgt || null; } };
    // target discs (plane z = tz, facing +z)
    for (const tg of ARCH.targets) {
      const tz = tg.grp.position.z + 0.16;
      if (Math.abs(dir.z) < 1e-6) continue;
      const t = (tz - o.z) / dir.z;
      if (t <= 0) continue;
      const p = o.clone().addScaledVector(dir, t);
      const c = tg.grp.position;
      if (Math.hypot(p.x - c.x, p.y - c.y) <= tg.r) consider(t, p, tg);
    }
    if (dir.z < -1e-6) { const t = (-24.4 - o.z) / dir.z; consider(t, o.clone().addScaledVector(dir, t)); }
    if (Math.abs(dir.x) > 1e-6) for (const sx of [-10.5, 10.5]) { const t = (sx - o.x) / dir.x; if (t > 0) { const p = o.clone().addScaledVector(dir, t); if (p.z < 0 && p.z > -25 && p.y > 0 && p.y < 4.2) consider(t, p); } }
    if (dir.y < -1e-6) { const t = (0.05 - o.y) / dir.y; if (t > 0) { const p = o.clone().addScaledVector(dir, t); if (p.z < 2 && p.z > -25) consider(t, p); } }
    if (!best) { best = o.clone().addScaledVector(dir, 30); }
    out.copy(best);
    return { target: bestTarget, point: out };
  }

  // Low-arc ballistic launch direction from start to target with light gravity.
  function archBallistic(start, target, speed) {
    const dx = target.x - start.x, dz = target.z - start.z;
    const d = Math.hypot(dx, dz);
    const h = target.y - start.y;
    const g = ARCH_GRAV;
    const v2 = speed * speed;
    const disc = v2 * v2 - g * (g * d * d + 2 * h * v2);
    if (d < 0.3 || disc < 0) return target.clone().sub(start).normalize();
    const tan = (v2 - Math.sqrt(disc)) / (g * d);
    const cos = 1 / Math.sqrt(1 + tan * tan);
    const sin = tan * cos;
    return new THREE.Vector3((dx / d) * cos, sin, (dz / d) * cos);
  }

  function archShowMark(cx, cy) {
    const m = document.createElement('div');
    m.id = 'archTapMark';
    m.style.left = cx + 'px'; m.style.top = cy + 'px';
    document.body.appendChild(m);
    setTimeout(() => m.remove(), 720);
  }

  // power: 0..1, aim: optional world point (tap). Without aim, shoot at the crosshair.
  function shootArcheryArrow(power, aim) {
    if (ctx.current !== 'archery' || !ctx.arenaGroup || ARCH.over) return;
    if (power === undefined || typeof power !== 'number') power = 1; // legacy callers: full shot
    if (ARCH.cd > 0) return;
    ARCH.cd = 0.3;
    power = Math.max(0.12, Math.min(1, power));
    // tap shots are always strong enough to reach; weak power only from a quick SHOOT-button tap
    const speed = aim ? (34 + 14 * power) : (17 + 33 * power);
    let aimPt;
    if (aim) aimPt = aim.clone();
    else {
      archAimDir(_archDir);
      const o = archEye(_archEye);
      aimPt = o.clone().addScaledVector(_archDir, 60);
    }
    let start;
    if (ARCH.vm) {
      ARCH.vm.updateMatrixWorld(true);
      start = ARCH.vmBow.localToWorld(new THREE.Vector3(0, 0, -0.5));
    } else start = new THREE.Vector3(G.x, G.y + 1.45, G.z);
    // weak shots fly slower and drop more: aim solution uses the real speed, so full shots land on the spot
    const dir = archBallistic(start, aimPt, speed);
    makeArchFlyingArrow(start, dir, speed, true, (Coop && Coop.id) || 'local');
    ARCH.shots++;
    try { M.AudioSys && M.AudioSys.sfx('bow'); } catch (e) {}
    if (Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'arrow', id: Coop.id, sx: start.x, sy: start.y, sz: start.z, dx: dir.x, dy: dir.y, dz: dir.z, sp: speed, eid: Coop.newEid() });
    }
  }

  // Tap / click on the view: shoot toward that spot. Tracked per pointer id so the joystick
  // finger (a different pointer) keeps working at the same time. A drag still turns the view.
  const archTaps = new Map();
  function archTapDown(e) {
    if (!ARCH.on || G.state !== 'playing') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.pointerId === G.joyPointerId) return;
    archTaps.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 });
  }
  function archTapMove(e) {
    const p = archTaps.get(e.pointerId);
    if (!p) return;
    p.moved = Math.max(p.moved, Math.hypot(e.clientX - p.x, e.clientY - p.y));
  }
  function archTapUp(e) {
    const p = archTaps.get(e.pointerId);
    if (!p) return;
    archTaps.delete(e.pointerId);
    if (!ARCH.on || ARCH.over) return;
    if (p.moved > 14 || performance.now() - p.t > 600) return; // was a look-drag
    const aim = new THREE.Vector3();
    archTapPoint(e.clientX, e.clientY, aim);
    ARCH.lastTap = aim.clone();
    archShowMark(e.clientX, e.clientY);
    // if the SHOOT button is being held, the tap only sets the aim; otherwise fire now
    if (ARCH.drawing) return;
    shootArcheryArrow(1, aim);
  }
  archCanvas.addEventListener('pointerdown', archTapDown, false);
  window.addEventListener('pointermove', archTapMove, true);
  window.addEventListener('pointerup', archTapUp, true);
  window.addEventListener('pointercancel', (e) => archTaps.delete(e.pointerId), true);

  function scoreArcheryHit(hitPos, mine, target) {
    const c = target.grp.position;
    const dist = Math.hypot(hitPos.x - c.x, hitPos.y - c.y);
    let pts = archRingScore(dist, target.r);
    if (pts > 0 && target.moving) pts += 3;
    if (pts > 0) {
      if (M.spawnBurst) M.spawnBurst(hitPos.x, hitPos.y, hitPos.z + 0.2, pts >= 10 ? 0xffd426 : 0xff4444, pts >= 10 ? 24 : 10, 5);
      if (mine && !ARCH.over) {
        ARCH.score += pts; ARCH.hits++;
        if (ARCH.score > ARCH.best) { ARCH.best = ARCH.score; try { localStorage.setItem('msp-archery-best', String(ARCH.best)); } catch (e) {} }
        awardLocalCoins(pts, '');
        const label = (pts >= 10 && !target.moving) || pts >= 13 ? '🎯 ' + pts + '!' : '+' + pts;
        archPopup(target.moving ? label + ' BONUS' : label, pts >= 10 ? '#ffe066' : '#ffffff', hitPos);
        try { M.AudioSys && M.AudioSys.sfx(pts >= 10 ? 'checkpoint' : 'coin'); } catch (e) {}
        archSendScore();
        archUpdateHud(true);
      } else if (!mine) {
        archPopup('+' + pts, '#9ad0ff', hitPos);
      }
    } else if (mine) {
      archPopup('MISS', '#dddddd', hitPos);
    }
    return pts;
  }

  function archStick(a, p, normalZ) {
    a.stuck = true;
    a.pos.copy(p);
    a.mesh.position.copy(p);
    a.life = Math.min(a.life, 6);
    if (a.trail && a.trail.parent) { a.trail.parent.remove(a.trail); a.trail = null; }
  }

  function archStepArrow(a, dt) {
    const prev = a.pos.clone();
    a.vel.y -= ARCH_GRAV * dt;
    a.pos.addScaledVector(a.vel, dt);
    let hit = null;
    // targets (discs facing +z)
    for (const t of ARCH.targets) {
      const tz = t.grp.position.z + 0.16;
      if (prev.z > tz && a.pos.z <= tz) {
        const k = (prev.z - tz) / Math.max(1e-6, prev.z - a.pos.z);
        const hp = prev.clone().lerp(a.pos, k);
        const c = t.grp.position;
        if (Math.hypot(hp.x - c.x, hp.y - c.y) <= t.r + 0.06) { hit = { p: hp, t }; break; }
      }
    }
    if (hit) {
      a.mesh.position.copy(hit.p);
      archStick(a, hit.p);
      scoreArcheryHit(hit.p, a.mine, hit.t);
      hit.t.flashT = 0.45;
      hit.t.grp.userData.shake = 0.35;
      return;
    }
    // back wall (front face z = -24.4), side walls (|x| = 10.5), ground
    let wp = null;
    const backZ = -24.4;
    if (prev.z > backZ && a.pos.z <= backZ) {
      const k = (prev.z - backZ) / Math.max(1e-6, prev.z - a.pos.z);
      wp = prev.clone().lerp(a.pos, k);
    } else if (Math.abs(a.pos.x) >= 10.5 && Math.abs(prev.x) < 10.5) {
      const sx = Math.sign(a.pos.x) * 10.5;
      const k = (sx - prev.x) / (a.pos.x - prev.x);
      wp = prev.clone().lerp(a.pos, k);
    } else if (a.pos.y <= 0.06 && prev.y > 0.06) {
      const k = (prev.y - 0.06) / (prev.y - a.pos.y);
      wp = prev.clone().lerp(a.pos, k);
    } else if (a.pos.y <= 0.06) wp = a.pos.clone();
    if (wp && wp.z > -26 && Math.abs(wp.x) < 18) {
      const d = a.vel.clone().normalize();
      a.mesh.lookAt(wp.clone().add(d)); a.mesh.rotateY(Math.PI);
      archStick(a, wp);
      if (a.mine && wp.y > 0.1) archPopup('MISS', '#dddddd', wp);
      try { if (a.mine) M.AudioSys && M.AudioSys.sfx('bounce'); } catch (e) {}
      return;
    }
    a.mesh.position.copy(a.pos);
    const d = a.vel.clone().normalize();
    a.mesh.lookAt(a.pos.clone().add(d)); a.mesh.rotateY(Math.PI);
    if (a.trail) {
      a.tpts.unshift(a.pos.clone());
      if (a.tpts.length > 14) a.tpts.length = 14;
      const at = a.trail.geometry.attributes.position;
      for (let i = 0; i < 14; i++) { const q = a.tpts[Math.min(i, a.tpts.length - 1)]; at.setXYZ(i, q.x, q.y, q.z); }
      at.needsUpdate = true;
    }
    if (a.pos.y < -3 || a.pos.z < -40) a.life = 0;
  }

  function archUpdate(dt) {
    if (ctx.current !== 'archery') { if (ARCH.on) archLeave(); return; }
    if (!ARCH.on) archEnter();
    const C = window.__mspCam;
    if (C && !C.isFirstPerson() && G.state === 'playing') C.setFirstPerson(true);
    if (ARCH.cd > 0) ARCH.cd = Math.max(0, ARCH.cd - dt);
    if (!ARCH.vm) archBuildViewModel();
    if (ARCH.drawing) {
      ARCH.drawT += dt;
      const p = archPower();
      archPowerFill.style.height = (p * 100).toFixed(0) + '%';
      crosshairEl.classList.toggle('full', p >= 1);
    }
    archPoseViewModel(ARCH.drawing ? archPower() : 0, ARCH.drawing);
    // character may change while on the range
    if (ARCH.localBows) archGiveBow(M.playerMesh && M.playerMesh(), 'me', ARCH.localBows);
    if (Coop && Coop.remotes) Coop.remotes.forEach((r, id) => { if (r.mesh && (!Coop.sameArena || Coop.sameArena(r))) archGiveBow(r.mesh, id, ARCH.remoteBows); });

    // hit effects
    for (const t of ARCH.targets) {
      if (t.flashT > 0) {
        t.flashT = Math.max(0, t.flashT - dt);
        const k = t.flashT / 0.45;
        t.flash.material.opacity = k * 0.9;
        t.flash.scale.setScalar(1 + (1 - k) * 0.35);
      } else if (t.flash.material.opacity !== 0) t.flash.material.opacity = 0;
      const sh = t.grp.userData.shake || 0;
      if (sh > 0) { t.grp.userData.shake = Math.max(0, sh - dt); t.disk.position.z = -Math.sin(sh * 40) * 0.06 * sh; }
    }
    // moving targets
    const tt = performance.now() / 1000;
    for (const t of ARCH.targets) {
      if (!t.moving) continue;
      t.grp.position.x = t.x0 + Math.sin(tt * t.spd + t.phase) * t.amp;
    }
    if (!ARCH.over) {
      ARCH.time -= dt;
      if (ARCH.time <= 0) {
        ARCH.time = 0; ARCH.over = true;
        ARCH.drawing = false;
        const ov = archUi.querySelector('#archOver');
        archUi.querySelector('#archOverTxt').textContent = 'Score: ' + ARCH.score + '\nHits: ' + ARCH.hits + ' / ' + ARCH.shots + ' shots\nBest: ' + ARCH.best;
        ov.classList.remove('hidden');
      }
    }
    if (ARCH.hintT > 0) { ARCH.hintT -= dt; archUi.querySelector('#archHint').style.opacity = ARCH.hintT < 1 ? String(Math.max(0, ARCH.hintT)) : '1'; }
    ARCH.hudT += dt;
    if (ARCH.hudT > 0.2) { ARCH.hudT = 0; archUpdateHud(); }

    for (let i = ctx.arrows.length - 1; i >= 0; i--) {
      const a = ctx.arrows[i];
      a.life -= dt;
      if (!a.stuck) {
        if (a.vel && a.tpts) archStepArrow(a, dt);
        else { // legacy arrow safety
          a.stuck = true;
        }
      } else if (a.stuckOn && a.stuckOn.moving) {
        // keep stuck arrows riding on moving targets
      }
      if (a.life <= 0) {
        if (a.mesh && a.mesh.parent) a.mesh.parent.remove(a.mesh);
        if (a.trail && a.trail.parent) a.trail.parent.remove(a.trail);
        ctx.arrows.splice(i, 1);
      }
    }
  }

  window.__mspArchery = {
    state: ARCH,
    shoot: (p) => shootArcheryArrow(p === undefined ? 1 : p),
    draw: () => archStartDraw('test'),
    release: () => archRelease(),
    newRound: () => archNewRound(),
    info: () => ({ on: ARCH.on, fp: window.__mspCam ? window.__mspCam.isFirstPerson() : null, score: ARCH.score, time: +ARCH.time.toFixed(1), over: ARCH.over, shots: ARCH.shots, hits: ARCH.hits, drawing: ARCH.drawing, power: +archPower().toFixed(2), arrows: ctx.arrows.map(a => ({ stuck: a.stuck, mine: a.mine, p: a.pos.toArray().map(v => +v.toFixed(2)) })), targets: ARCH.targets.map(t => ({ x: +t.grp.position.x.toFixed(2), y: +t.grp.position.y.toFixed(2), z: t.z, r: t.r, moving: t.moving })) })
  };

  /* ================================================================== */
  /* ARCHERY RANGE: BOW SHOOTING & RING SCORING                         */
  /* ================================================================== */
  function pvpSwing() {
    if (ctx.pvpHitCd > 0 || ctx.pvpMatchOver) return;
    ctx.pvpHitCd = 0.55;
    showPow('POW! 💥', '#e62222');
    try { M.AudioSys && M.AudioSys.sfx('bounce'); } catch (e) {}
    if (M.spawnBurst) M.spawnBurst(G.x + Math.sin(G.facing) * 1.1, G.y + 1.1, G.z + Math.cos(G.facing) * 1.1, 0xffe066, 12, 5);
    if (!Coop || !Coop.remotes) return;
    Coop.remotes.forEach(r => {
      const dx = r.root.position.x - G.x;
      const dz = r.root.position.z - G.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= 3.1) {
        const kx = (dx / Math.max(0.2, dist)) * 11;
        const kz = (dz / Math.max(0.2, dist)) * 11;
        Coop.send({ t: 'pvpHit', id: Coop.id, tid: r.id, kx, kz, eid: Coop.newEid() });
      }
    });
  }

  function pvpTakeHit(attackerId, attackerName, kx, kz) {
    if (window.__mspAfk && window.__mspAfk.active) return; // AFK players are safe
    if (ctx.pvpMatchOver) return;
    ctx.pvpHp = Math.max(0, ctx.pvpHp - 1);
    G.vx = kx; G.vz = kz; G.vy = 8.5;
    showPow('BONK! ⭐', '#ff6b00');
    if (M.spawnBurst) M.spawnBurst(G.x, G.y + 1.1, G.z, 0xfff36a, 16, 6);
    try { M.AudioSys && M.AudioSys.sfx('bounce'); } catch (e) {}
    if (ctx.pvpHp <= 0) {
      ctx.pvpHp = ctx.pvpMaxHp;
      const sp = ctx.pvpSpawns[Math.floor(Math.random() * ctx.pvpSpawns.length)];
      G.x = sp.x; G.y = 0.4; G.z = sp.z; G.vx = 0; G.vy = 0; G.vz = 0;
      playerRoot.position.set(G.x, G.y, G.z);
      pvpAddRoundWin(attackerId, attackerName, true);
    }
    updatePvpHud();
  }

  function pvpAddRoundWin(winnerId, winnerName, broadcast) {
    ctx.pvpWins[winnerId] = (ctx.pvpWins[winnerId] || 0) + 1;
    if (broadcast && Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'pvpRound', id: Coop.id, wid: winnerId, wname: winnerName, wins: ctx.pvpWins[winnerId], eid: Coop.newEid() });
    }
    if (ctx.pvpWins[winnerId] >= 2) {
      ctx.pvpMatchOver = true;
      const iWon = winnerId === ((Coop && Coop.id) || 'local');
      if (iWon) awardLocalCoins(30, '🏆 PvP Winner! +30 🪙');
      if (iWon) { try { const w = Number(JSON.parse(localStorage.getItem('msp_pvpWins') || '0')) || 0; localStorage.setItem('msp_pvpWins', JSON.stringify(w + 1)); } catch (e) {} }
      pvpWinnerEl.innerHTML = `
        <h2>🏆 ${winnerName} WINS!</h2>
        <p>Best of 3 Champion! ${iWon ? '+30 🪙 added to your coins!' : 'Great match!'}</p>
        <button id="btnPvpRematch">🔄 REMATCH</button>
      `;
      pvpWinnerEl.classList.remove('hidden');
      document.getElementById('btnPvpRematch').onclick = () => pvpRematch(true);
    }
    updatePvpHud();
  }

  function pvpRematch(broadcast) {
    ctx.pvpHp = ctx.pvpMaxHp;
    ctx.pvpWins = {};
    ctx.pvpMatchOver = false;
    pvpWinnerEl.classList.add('hidden');
    const sp = ctx.pvpSpawns[Math.floor(Math.random() * ctx.pvpSpawns.length)];
    G.x = sp.x; G.y = 0.4; G.z = sp.z; G.vx = 0; G.vy = 0; G.vz = 0;
    if (broadcast && Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'pvpRematch', id: Coop.id, eid: Coop.newEid() });
    }
    updatePvpHud();
  }

  function updatePvpHud() {
    if (ctx.current !== 'pvp' || G.state !== 'playing') { pvpHudEl.classList.add('hidden'); return; }
    pvpHudEl.classList.remove('hidden');
    const hearts = '❤️'.repeat(ctx.pvpHp) + '🖤'.repeat(Math.max(0, ctx.pvpMaxHp - ctx.pvpHp));
    const myWins = ctx.pvpWins[(Coop && Coop.id) || 'local'] || 0;
    pvpHudEl.innerHTML = `<span>${hearts}</span><span>·</span><span>🏆 ${myWins}/2</span>`;
  }

  const suitBtn = document.getElementById('btnMarsSuit');
  if (suitBtn) {
    suitBtn.onclick = (e) => {
      e.stopPropagation();
      const p = M.playerMesh && M.playerMesh();
      const charName = (p && p.userData.name) || '';
      const targetSkin = charName === 'Zombie' ? 'spacehelmet' : 'astronaut';
      if (!M.equipFreeSkin) return;
      const cur = (p && p.userData.skinId) || 'classic';
      if (cur === targetSkin) {
        M.equipFreeSkin(charName, ctx.preSuitSkin[charName] || 'classic');
        M.toast && M.toast('👕 Took off Mars space suit!');
      } else {
        ctx.preSuitSkin[charName] = cur;
        M.equipFreeSkin(charName, targetSkin);
        M.toast && M.toast('👩‍🚀 Put on Mars Space Suit!');
      }
    };
  }

  function updateArenaHud() {
    const playing = G.state === 'playing';
    document.body.classList.toggle('msp-arena-mode', playing && ctx.current !== 'parkour');
    if (!playing || ctx.current === 'parkour') {
      badgeEl.classList.add('hidden');
      actionsEl.classList.add('hidden');
      pvpHudEl.classList.add('hidden');
      crosshairEl.classList.add('hidden');
      return;
    }
    const def = ARENA_LIST.find(a => a.id === ctx.current);
    const canPick = !Coop || !Coop.active || Coop.isHost;
    badgeEl.classList.remove('hidden');
    badgeEl.innerHTML = `<span>${def.ico} ${def.name}</span>` +
      (canPick ? `<button id="btnQuickMap">🗺️ MAP</button>` : '');
    const qm = document.getElementById('btnQuickMap');
    if (qm) qm.onclick = () => {
      const m = document.getElementById('coopModal');
      if (m) { m.classList.remove('hidden'); refreshArenaPicker(); }
    };

    const isTouch = !document.getElementById('touch')?.classList.contains('hidden');
    actionsEl.classList.toggle('in-touch', isTouch);

    if (ctx.current === 'school') {
      if (winter.renderHudActions(actionsEl)) return;
      if (village.renderHudActions(actionsEl)) return;
      const nearVillager = Math.hypot(G.x - ctx.villagerPos.x, G.z - ctx.villagerPos.z) < 5.2;
      let html = '';
      if (nearVillager) html += `<button class="ar-btn food" id="btnTakeFood">🍽️ TAKE FOOD</button>`;
      if (ctx.heldFood) html += `<button class="ar-btn eat" id="btnEatFood">😋 EAT ${ctx.heldFood.def.ico}</button>`;
      actionsEl.innerHTML = html;
      actionsEl.classList.toggle('hidden', !html);
      const tf = document.getElementById('btnTakeFood');
      if (tf) tf.onclick = (e) => { e.stopPropagation(); takeRandomFood(); };
      const ef = document.getElementById('btnEatFood');
      if (ef) ef.onclick = (e) => { e.stopPropagation(); eatHeldFood(); };
    } else if (ctx.current === 'pvp') {
      actionsEl.classList.remove('hidden');
      actionsEl.innerHTML = `<button class="ar-btn pvp" id="btnPvpHit">👊 HIT (POW!)</button>`;
      document.getElementById('btnPvpHit').onclick = (e) => { e.stopPropagation(); pvpSwing(); };
      updatePvpHud();
    } else if (ctx.current === 'village') {
      village.renderHudActions(actionsEl);
    } else if (ctx.current === 'newyear') {
      newYear.renderHudActions(actionsEl);
    } else if (ctx.current === 'archery') {
      actionsEl.innerHTML = '';
      actionsEl.classList.add('hidden');
      crosshairEl.classList.remove('hidden');
    } else {
      actionsEl.classList.add('hidden');
    }
  }

  if (Coop && Coop.onPacketType) {
    // v53: players move between arenas separately, so arena switches are no longer applied to others.
    Coop.onPacketType('arena', () => {});
    Coop.onPacketType('hi', () => {});
    Coop.onPacketType('food', (m) => {
      if (ctx.current !== 'school') return;
      const r = Coop.remotes && Coop.remotes.get(m.id);
      const def = FOODS.find(f => f.id === m.fid) || FOODS[0];
      if (m.act === 'take' && r && r.mesh) {
        const old = ctx.remoteFoods.get(m.id);
        if (old && old.mesh && old.mesh.parent) old.mesh.parent.remove(old.mesh);
        ctx.remoteFoods.set(m.id, { def, mesh: attachFoodToMesh(r.mesh, def) });
      } else if (m.act === 'eat') {
        const old = ctx.remoteFoods.get(m.id);
        if (old && old.mesh && old.mesh.parent) old.mesh.parent.remove(old.mesh);
        ctx.remoteFoods.delete(m.id);
        if (m.char === 'Skeleton' && ctx.arenaGroup) {
          const drop = buildFoodMesh(def);
          drop.position.set(m.x || 0, (m.y || 1.3) + 1.0, m.z || 0);
          ctx.arenaGroup.add(drop);
          ctx.droppedFoods.push({ mesh: drop, vy: -1.5, floorY: 1.38, life: 7.0 });
        }
      }
    });
    Coop.onPacketType('arrow', (m) => {
      if (m.act === 'score') { const r = Coop.remotes && Coop.remotes.get(m.id); if (r) r.archScore = +m.sc || 0; return; }
      if (ctx.current !== 'archery' || !ctx.arenaGroup) return;
      const start = new THREE.Vector3(m.sx, m.sy, m.sz);
      const dir = new THREE.Vector3(m.dx, m.dy, m.dz);
      if (!isFinite(start.x + dir.x)) return;
      makeArchFlyingArrow(start, dir.normalize(), +m.sp || 40, false, m.id);
    });
    Coop.onPacketType('pvpHit', (m) => {
      if (ctx.current !== 'pvp') return;
      if (m.tid === Coop.id) {
        const r = Coop.remotes && Coop.remotes.get(m.id);
        pvpTakeHit(m.id, (r && r.name) || 'Friend', m.kx || 0, m.kz || 0);
      }
    });
    Coop.onPacketType('pvpRound', (m) => {
      if (ctx.current !== 'pvp') return;
      ctx.pvpWins[m.wid] = Math.max(ctx.pvpWins[m.wid] || 0, (m.wins || 1) - 1);
      pvpAddRoundWin(m.wid, m.wname || 'Player', false);
    });
    Coop.onPacketType('pvpRematch', () => { if (ctx.current === 'pvp') pvpRematch(false); });
  }

  if (Coop) Coop.getArena = () => ctx.current;

  window.addEventListener('keydown', (e) => {
    if (G.state !== 'playing') return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.code === 'KeyF') {
      if (ctx.current === 'pvp') pvpSwing();
      else if (ctx.current === 'mars') marsBot.playerThrowRock();
    }
  });

  let lastT = performance.now();
  let hudTick = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    let dt = (now - lastT) / 1000;
    lastT = now;
    if (!(dt > 0)) dt = 0.016;
    dt = Math.min(dt, 0.08);
    injectArenaPicker();
    hudTick += dt;
    if (hudTick > 0.25) { hudTick = 0; updateArenaHud(); }
    dayNight.update(dt);
    if (G.state !== 'playing' || ctx.current === 'parkour') return;
    const minSafeY = ctx.current === 'mars' ? -10 : ctx.current === 'end' ? -12 : -4;
    if (G.y < minSafeY) { G.x = G.cp.x; G.y = G.cp.y + 0.5; G.z = G.cp.z; G.vy = 0; }
    if (ctx.current === 'mars') {
      if (scene.background) scene.background.setHex(0xe88838);
      if (scene.fog) scene.fog.color.setHex(0xe88838);
      marsBot.update(dt);
      marsBunker.update(dt);
      marsBoss.update(dt);
      marsWorld.update(dt);
      updateRocketCamera();
      constrainRocketWalls();
    }
    if (ctx.current === 'school' || ctx.current === 'village') {
      village.update(dt);
      village.updateCamera();
    }
    if (ctx.current === 'school') {
      classroom.update(dt);
      if (ctx.villager) {
        ctx.villager.rotation.y = Math.atan2(G.x - ctx.villagerPos.x, G.z - ctx.villagerPos.z);
      }
      for (let i = ctx.droppedFoods.length - 1; i >= 0; i--) {
        const df = ctx.droppedFoods[i];
        df.life -= dt;
        if (df.mesh.position.y > df.floorY) {
          df.vy -= 18 * dt;
          df.mesh.position.y = Math.max(df.floorY, df.mesh.position.y + df.vy * dt);
          df.mesh.rotation.x += dt * 6;
        }
        if (df.life <= 0) { if (ctx.arenaGroup) ctx.arenaGroup.remove(df.mesh); ctx.droppedFoods.splice(i, 1); }
      }
      if (ctx.cafeNpcs && ctx.cafeNpcs.length) {
        const t = now / 1000;
        for (const n of ctx.cafeNpcs) {
          const b = n.mesh.userData.body;
          if (b) b.position.y = (n.mesh.userData.baseBodyY || 0) + Math.abs(Math.sin(t * 2.2 + n.phase)) * 0.05;
          n.mesh.rotation.y = n.mesh.userData.baseYaw + Math.sin(t * 0.8 + n.phase) * 0.18;
        }
      }
      if (ctx.eatAnimTimer > 0) {
        ctx.eatAnimTimer = Math.max(0, ctx.eatAnimTimer - dt);
        const p = M.playerMesh && M.playerMesh();
        if (p && p.userData.parts && p.userData.parts.head) p.userData.parts.head.rotation.x = Math.sin(ctx.eatAnimTimer * 26) * 0.22;
      }
    }
    if (ctx.current === 'newyear') {
      newYear.update(dt, now);
    }
    if (ctx.current === 'end' || ctx.current === 'school' || ctx.current === 'village') {
      endWorld.update(dt);
    }
    if (ctx.current === 'pvp') {
      if (ctx.pvpHitCd > 0) ctx.pvpHitCd = Math.max(0, ctx.pvpHitCd - dt);
    }
    archUpdate(dt);
    winter.update(dt);
  }
  // The arena tick runs in its own rAF, which may run AFTER the game rendered the frame.
  // Re-apply the rocket camera constraint right before rendering so the camera is never
  // left outside the hull for a frame.
  scene.onBeforeRender = function () {
    if (G.state === 'playing' && ctx.current !== 'parkour') dayNight.applyBeforeRender();
    if (G.state === 'playing' && ctx.current === 'mars') { updateRocketCamera(); marsBunker.updateCamera(); }
    if (G.state === 'playing' && (ctx.current === 'school' || ctx.current === 'village')) { village.updateCamera(); }
    if (G.state === 'playing' && ctx.current === 'newyear') { newYear.updateCamera(); }
  };
  requestAnimationFrame(tick);

  const api = { winter, endWorld, ARENA_LIST, FOODS, ctx, marsBot, marsBunker, marsBoss, marsWorld, classroom, dayNight, village, newYear, setArena, refreshArenaPicker, takeRandomFood, eatHeldFood, shootArcheryArrow, pvpSwing, pvpTakeHit, pvpRematch };
  window.__mspArenas = api;
  return api;
}
