// New Year Monster School Arena (Canon b01-b08): Snowy Desert-Sand School, 2026 Sign,
// Potluck Party Classroom, Gifts, Indoor/Outdoor Snowball Fight, Barricades, Ice Golem & Pumpkin Snowmen
import * as THREE from '../vendor/three.module.js';

const BOX = new THREE.BoxGeometry(1, 1, 1);

function mat(hex, extra) {
  return new THREE.MeshLambertMaterial(Object.assign({ color: hex }, extra || {}));
}

function makeBrickTex() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const c = cv.getContext('2d');
  c.fillStyle = '#c8bfb3'; c.fillRect(0, 0, 64, 64);
  const cols = ['#a1472c', '#ae5134', '#923d24', '#b6593b'];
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
  c.fillStyle = '#f2f4f6'; c.fillRect(0, 0, 64, 64);
  c.fillStyle = '#e7eaee'; c.fillRect(0, 0, 32, 32); c.fillRect(32, 32, 32, 32);
  c.strokeStyle = '#cfd5dc'; c.lineWidth = 2; c.strokeRect(1, 1, 62, 62);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  return t;
}

function make2026SignTex() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const c = cv.getContext('2d');
  c.clearRect(0, 0, 512, 256);
  // Green holly wreath backing behind 2026
  const hollyPts = [[110,80],[185,58],[265,55],[340,68],[395,95],[380,175],[300,192],[210,192],[125,175],[95,125]];
  for (const [hx, hy] of hollyPts) {
    c.fillStyle = '#1b6e2d';
    c.beginPath(); c.ellipse(hx, hy, 36, 20, (hx % 5) * 0.4, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#2a913e';
    c.beginPath(); c.ellipse(hx + 6, hy - 4, 24, 12, (hx % 5) * 0.4, 0, Math.PI * 2); c.fill();
  }
  // Red holly berries
  for (const [bx, by] of [[130,74],[240,56],[355,178],[160,184],[395,120],[285,190]]) {
    c.fillStyle = '#e52525';
    c.beginPath(); c.arc(bx, by, 9, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(bx + 11, by + 4, 8, 0, Math.PI * 2); c.fill();
  }
  // Big bold red '2026' with crisp white outline
  c.font = '900 132px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = 18; c.strokeStyle = '#ffffff'; c.strokeText('2026', 256, 136);
  c.fillStyle = '#d91e24'; c.fillText('2026', 256, 136);
  // Santa hat perched on top of the '6'!
  c.fillStyle = '#d91e24';
  c.beginPath(); c.moveTo(300, 74); c.quadraticCurveTo(355, 8, 412, 58); c.lineTo(394, 78); c.closePath(); c.fill();
  c.fillStyle = '#ffffff';
  c.fillRect(294, 68, 102, 22);
  c.beginPath(); c.arc(414, 64, 14, 0, Math.PI * 2); c.fill();
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.LinearFilter;
  return t;
}

function makeChalkboardTex() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const c = cv.getContext('2d');
  c.fillStyle = '#1b4b2a'; c.fillRect(0, 0, 512, 256);
  c.strokeStyle = '#7c5329'; c.lineWidth = 14; c.strokeRect(7, 7, 498, 242);
  // Chalk text matching b03.jpg: MERRY CHRISTMAS / *2026* / potluck party!
  c.fillStyle = '#f8f9f0'; c.font = 'bold 40px sans-serif'; c.textAlign = 'center';
  c.fillText('MERRY CHRISTMAS', 256, 78);
  c.font = 'bold 48px sans-serif';
  c.fillText('*2026*', 256, 136);
  c.font = '28px sans-serif';
  c.fillText('potluck party!', 256, 186);
  // Chalk Christmas tree on the left
  c.strokeStyle = '#eef5ea'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(86, 70); c.lineTo(48, 182); c.lineTo(124, 182); c.closePath(); c.stroke();
  c.strokeRect(78, 182, 16, 22);
  // Chalk snowman on the right
  c.beginPath(); c.arc(426, 178, 26, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(426, 134, 18, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(426, 102, 12, 0, Math.PI * 2); c.stroke();
  return new THREE.CanvasTexture(cv);
}

function makeTableclothTex() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 512;
  const c = cv.getContext('2d');
  // Red cloth base
  c.fillStyle = '#b91c22'; c.fillRect(0, 0, 256, 512);
  // Green center stripe with gold borders (canon b02.jpg & b03.jpg)
  c.fillStyle = '#e5b83b'; c.fillRect(82, 0, 92, 512);
  c.fillStyle = '#1d6b34'; c.fillRect(88, 0, 80, 512);
  // White snowflakes along red sides and green center
  function drawFlake(x, y, r) {
    c.strokeStyle = '#f8fbff'; c.lineWidth = 2.5;
    for (let a = 0; a < 3; a++) {
      const ang = (a * Math.PI) / 3;
      c.beginPath();
      c.moveTo(x - Math.cos(ang) * r, y - Math.sin(ang) * r);
      c.lineTo(x + Math.cos(ang) * r, y + Math.sin(ang) * r);
      c.stroke();
    }
  }
  for (let y = 32; y < 512; y += 64) {
    drawFlake(40, y, 16);
    drawFlake(216, y, 16);
    drawFlake(128, y + 24, 18);
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function makeBookshelfTex() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = '#6d4723'; c.fillRect(0, 0, 64, 128);
  const bCols = ['#d92424','#2a9d8f','#266dd3','#ffb703','#8a2be2','#e76f51','#43aa8b'];
  for (let shelf = 0; shelf < 4; shelf++) {
    const sy = shelf * 32 + 4;
    c.fillStyle = '#2b1b0e'; c.fillRect(4, sy, 56, 22);
    for (let b = 0; b < 7; b++) {
      c.fillStyle = bCols[(shelf * 3 + b) % bCols.length];
      c.fillRect(6 + b * 7.5, sy + 2 + (b % 2) * 3, 6, 20 - (b % 2) * 3);
    }
  }
  const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; return t;
}

function makePumpkinFaceTex(angry) {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const c = cv.getContext('2d');
  c.fillStyle = '#d47318'; c.fillRect(0, 0, 64, 64);
  c.fillStyle = '#bf6210';
  for (let x = 0; x < 64; x += 16) c.fillRect(x, 0, 4, 64);
  if (angry) {
    // Angry white eyes + carved dark mouth (matching front-row snowmen in b04.jpg)
    c.fillStyle = '#ffffff'; c.fillRect(10, 18, 16, 12); c.fillRect(38, 18, 16, 12);
    c.fillStyle = '#141414'; c.fillRect(18, 22, 6, 8); c.fillRect(40, 22, 6, 8);
    c.fillStyle = '#6e3208'; c.fillRect(8, 14, 20, 5); c.fillRect(36, 14, 20, 5);
  } else {
    c.fillStyle = '#2e1504'; c.fillRect(12, 16, 12, 14); c.fillRect(40, 16, 12, 14);
  }
  // Jagged carved jack-o-lantern mouth
  c.fillStyle = '#2e1504';
  c.fillRect(10, 40, 44, 12);
  c.fillStyle = '#d47318';
  c.fillRect(18, 40, 6, 5); c.fillRect(32, 47, 6, 5); c.fillRect(44, 40, 6, 5);
  const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; return t;
}

function makeClockTex() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(64, 64, 60, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#222'; c.lineWidth = 6; c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    c.fillStyle = '#222'; c.fillRect(62 + Math.cos(a) * 46, 62 + Math.sin(a) * 46, 4, 4);
  }
  c.strokeStyle = '#111'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(64, 64); c.lineTo(64, 28); c.stroke();
  c.lineWidth = 4;
  c.beginPath(); c.moveTo(64, 64); c.lineTo(88, 72); c.stroke();
  return new THREE.CanvasTexture(cv);
}

const GIFT_REWARDS = [
  { id: 'coins30',  label: '+30 Coins!',          ico: '🪙', coins: 30, color: 0xffd426 },
  { id: 'coins50',  label: '+50 Bonus Coins!',    ico: '💰', coins: 50, color: 0xffe45c },
  { id: 'santa',    label: 'Santa Hat!',          ico: '🎅', coins: 15, equipNewYear: true, color: 0xe62929 },
  { id: 'candy',    label: 'Candy Cane (+20🪙)',  ico: '🍬', coins: 20, color: 0xff5a7a },
  { id: 'star',     label: 'Golden Star (+35🪙)', ico: '⭐', coins: 35, color: 0xffd94a },
  { id: 'snowman',  label: 'Mini Snowman (+25🪙)',ico: '☃️', coins: 25, color: 0x9be8ff },
  { id: 'cocoa',    label: 'Orange Cider (+20🪙)',ico: '🍊', coins: 20, color: 0xf4a236 }
];

class FestiveMusic {
  constructor() {
    this.playing = false; this.timer = null; this.step = 0; this.ctx = null;
    const E5 = 659.25, F5 = 698.46, G5 = 783.99, C5 = 523.25, D5 = 587.33, R = 0;
    this.melody = [
      [E5, 1], [E5, 1], [E5, 2], [E5, 1], [E5, 1], [E5, 2],
      [E5, 1], [G5, 1], [C5, 1.5], [D5, 0.5], [E5, 3], [R, 1],
      [F5, 1], [F5, 1], [F5, 1.5], [F5, 0.5], [F5, 1], [E5, 1], [E5, 1], [E5, 1],
      [E5, 1], [D5, 1], [D5, 1], [E5, 1], [D5, 2], [G5, 2]
    ];
  }
  start() {
    if (this.playing) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) { return; }
    this.playing = true; this.step = 0; this._next();
  }
  _next() {
    if (!this.playing || !this.ctx) return;
    const [freq, beats] = this.melody[this.step % this.melody.length];
    this.step++;
    const dur = beats * 0.24;
    if (freq > 0) {
      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
        osc.type = 'triangle'; osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.045, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.14, dur * 0.9));
        osc.connect(gain); gain.connect(this.ctx.destination);
        osc.start(now); osc.stop(now + dur);
      } catch (e) {}
    }
    this.timer = setTimeout(() => this._next(), dur * 1000);
  }
  stop() { this.playing = false; if (this.timer) { clearTimeout(this.timer); this.timer = null; } }
  toggle() { if (this.playing) this.stop(); else this.start(); return this.playing; }
}

export function createNewYearSystem(M, Coop, ctx) {
  const { scene, camera, playerRoot, G, W } = M;

  const state = {
    active: false,
    group: null,
    snowPoints: null,
    snowVel: null,
    twinkleLights: [],
    starMeshes: [],
    hangingFlakes: [],
    gifts: [],
    giftOpenedThisVisit: false,
    popItems: [],
    snowballs: [],
    snowballCd: 0,
    snowballHits: 0,
    snowmen: [],
    iceGolem: null,
    snowSplatTimer: 0,
    snowSplatMeshes: [],
    remoteSplatMap: new Map(),
    preSkin: {},
    suggestedThisVisit: false,
    music: new FestiveMusic()
  };

  if (!document.getElementById('msp-ny-style')) {
    const st = document.createElement('style');
    st.id = 'msp-ny-style';
    st.textContent =
      '#nyHudPill{position:fixed;top:54px;right:12px;z-index:26;display:flex;align-items:center;gap:8px;padding:6px 12px;border-radius:14px;background:rgba(16,32,58,.86);border:2px solid rgba(155,232,255,.55);color:#fff;font-weight:800;font-size:13px;box-shadow:0 4px 12px rgba(0,0,0,.35);}' +
      '#nyHudPill.hidden{display:none;}@media(max-height:460px){#nyHudPill{top:48px;right:10px;padding:3px 8px;font-size:11px;}}' +
      '#nyHudPill button{background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.35);color:#fff;border-radius:8px;padding:3px 8px;font-weight:800;font-size:12px;cursor:pointer;}' +
      '#nySuggest{position:fixed;top:98px;left:50%;transform:translateX(-50%);z-index:27;display:flex;align-items:center;gap:8px;padding:7px 14px;border-radius:14px;background:linear-gradient(135deg,#b81d24,#d93636);border:2px solid #fff;color:#fff;font-weight:800;font-size:13px;box-shadow:0 6px 18px rgba(0,0,0,.4);}' +
      '#nySuggest.hidden{display:none;}' +
      '#nySuggest button{background:#fff;color:#b81d24;border:none;border-radius:8px;padding:4px 10px;font-weight:900;font-size:12px;cursor:pointer;}' +
      '#nySuggest .ny-dismiss{background:rgba(0,0,0,.25);color:#fff;padding:4px 7px;}' +
      '#nySnowOverlay{position:fixed;inset:0;pointer-events:none;z-index:25;opacity:0;transition:opacity .25s ease;background:radial-gradient(circle at 22% 28%, rgba(255,255,255,.78) 0 38px, transparent 58px),radial-gradient(circle at 76% 24%, rgba(235,248,255,.75) 0 44px, transparent 66px),radial-gradient(circle at 66% 72%, rgba(255,255,255,.72) 0 36px, transparent 58px),radial-gradient(circle at 30% 78%, rgba(230,245,255,.68) 0 32px, transparent 54px),radial-gradient(circle at center, transparent 48%, rgba(215,240,255,.45) 100%);}' +
      '#nySnowOverlay.show{opacity:1;}' +
      '.ar-btn.snow{background:linear-gradient(135deg,#4fc3f7,#1976d2);color:#fff;border-color:#d8f6ff;}' +
      '.ar-btn.gift{background:linear-gradient(135deg,#e53935,#ffb300);color:#fff;border-color:#fff3b0;}' +
      '.ar-btn.santa{background:linear-gradient(135deg,#d32f2f,#b71c1c);color:#fff;border-color:#ffffff;}';
    document.head.appendChild(st);
  }

  let hudPillEl = document.getElementById('nyHudPill');
  if (!hudPillEl) { hudPillEl = document.createElement('div'); hudPillEl.id = 'nyHudPill'; hudPillEl.className = 'hidden'; document.body.appendChild(hudPillEl); }
  let suggestEl = document.getElementById('nySuggest');
  if (!suggestEl) { suggestEl = document.createElement('div'); suggestEl.id = 'nySuggest'; suggestEl.className = 'hidden'; document.body.appendChild(suggestEl); }
  let snowOverlayEl = document.getElementById('nySnowOverlay');
  if (!snowOverlayEl) { snowOverlayEl = document.createElement('div'); snowOverlayEl.id = 'nySnowOverlay'; document.body.appendChild(snowOverlayEl); }

  function addBox(parent, x, y, z, w, h, d, material, solid = false) {
    const m = new THREE.Mesh(BOX, material);
    m.scale.set(w, h, d);
    m.position.set(x, y + h / 2, z);
    parent.add(m);
    // Physics (game.js) collides with sx/sz and treats y as the TOP of the platform.
    // These boxes are built with y = bottom, so store the top and the sizes, otherwise the player falls through the floor.
    if (solid) W.platforms.push({ x, y: y + h, z, w, h, d, sx: w, sy: h, sz: d, type: 'arena' });
    return m;
  }

  function addClouds(g, yH, color, count) {
    const cm = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(BOX, cm);
      m.scale.set(8 + (i % 4) * 3, 1.1, 4 + (i % 3) * 2);
      m.position.set(((i * 29) % 120) - 60, yH + (i % 3) * 1.4, ((i * 37) % 120) - 60);
      g.add(m);
    }
  }

  function addGarlandLine(g, x1, y1, z1, x2, y2, z2, bulbs = 10, withBows = true) {
    const wire = mat(0x1b6b2d);
    const bowMat = mat(0xe52525);
    const cols = [0xff3b3b, 0xffd426, 0x39b8ff, 0x4dff6b, 0xff62d4];
    for (let i = 0; i <= bulbs; i++) {
      const t = i / bulbs;
      const x = x1 + (x2 - x1) * t;
      const z = z1 + (z2 - z1) * t;
      const sag = Math.sin(((i % 4) / 4) * Math.PI) * 0.28;
      const y = y1 + (y2 - y1) * t - sag;
      const tuft = new THREE.Mesh(BOX, wire); tuft.scale.set(0.32, 0.22, 0.22); tuft.position.set(x, y, z); g.add(tuft);
      const col = cols[i % cols.length];
      const bm = new THREE.MeshBasicMaterial({ color: col });
      const b = new THREE.Mesh(BOX, bm); b.scale.set(0.18, 0.22, 0.18); b.position.set(x, y - 0.16, z); g.add(b);
      state.twinkleLights.push({ mesh: b, mat: bm, baseColor: new THREE.Color(col), phase: i * 0.7 });
      if (withBows && i > 0 && i < bulbs && i % 4 === 0) {
        const bow = new THREE.Mesh(BOX, bowMat); bow.scale.set(0.34, 0.22, 0.26); bow.position.set(x, y + 0.06, z); g.add(bow);
      }
    }
  }

  function addHangingSnowflake(g, x, ceilY, z, drop) {
    const grp = new THREE.Group();
    grp.position.set(x, ceilY - drop, z);
    const wire = new THREE.Mesh(BOX, mat(0xdce6f0));
    wire.scale.set(0.03, drop, 0.03); wire.position.set(0, drop / 2, 0); grp.add(wire);
    const fm = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let a = 0; a < 3; a++) {
      const bar = new THREE.Mesh(BOX, fm);
      bar.scale.set(0.55, 0.07, 0.05);
      bar.rotation.z = (a * Math.PI) / 3;
      grp.add(bar);
    }
    g.add(grp);
    state.hangingFlakes.push({ mesh: grp, phase: x * 0.5 + z * 0.3 });
  }

  function buildGiftBox(g, id, x, y, z, boxHex, ribbonHex, yaw = 0, scale = 1.0) {
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    grp.rotation.y = yaw;
    grp.scale.setScalar(scale);
    const bMat = mat(boxHex), rMat = mat(ribbonHex);
    const base = new THREE.Mesh(BOX, bMat); base.scale.set(0.84, 0.64, 0.84); base.position.set(0, 0.32, 0); grp.add(base);
    const rv1 = new THREE.Mesh(BOX, rMat); rv1.scale.set(0.16, 0.65, 0.86); rv1.position.set(0, 0.32, 0); grp.add(rv1);
    const rv2 = new THREE.Mesh(BOX, rMat); rv2.scale.set(0.86, 0.65, 0.16); rv2.position.set(0, 0.32, 0); grp.add(rv2);
    const lid = new THREE.Group(); lid.position.set(0, 0.64, 0);
    const lidBox = new THREE.Mesh(BOX, bMat); lidBox.scale.set(0.92, 0.18, 0.92); lidBox.position.set(0, 0.09, 0); lid.add(lidBox);
    const lr1 = new THREE.Mesh(BOX, rMat); lr1.scale.set(0.18, 0.2, 0.94); lr1.position.set(0, 0.09, 0); lid.add(lr1);
    const lr2 = new THREE.Mesh(BOX, rMat); lr2.scale.set(0.94, 0.2, 0.18); lr2.position.set(0, 0.09, 0); lid.add(lr2);
    const bow1 = new THREE.Mesh(BOX, rMat); bow1.scale.set(0.28, 0.14, 0.14); bow1.position.set(-0.14, 0.24, 0); bow1.rotation.z = 0.28; lid.add(bow1);
    const bow2 = new THREE.Mesh(BOX, rMat); bow2.scale.set(0.28, 0.14, 0.14); bow2.position.set(0.14, 0.24, 0); bow2.rotation.z = -0.28; lid.add(bow2);
    grp.add(lid);
    g.add(grp);
    state.gifts.push({ id, x, y, z, group: grp, lid, opened: false, openAnim: 0 });
  }

  function buildChristmasTree(g, tx, ty, tz, scale = 1.0, giftIdOffset = 0, addSnowRim = true) {
    const trunk = mat(0x5b371e), pine = mat(0x1b632d), pineDark = mat(0x144f22), snow = mat(0xf6fbff);
    addBox(g, tx, ty, tz, 0.9 * scale, 1.4 * scale, 0.9 * scale, trunk, scale >= 0.9);
    const tiers = [
      { y: 1.1, w: 3.8, h: 0.95 }, { y: 1.95, w: 3.1, h: 0.9 }, { y: 2.75, w: 2.4, h: 0.85 },
      { y: 3.5, w: 1.75, h: 0.8 }, { y: 4.2, w: 1.15, h: 0.72 }, { y: 4.82, w: 0.58, h: 0.6 }
    ];
    const ornCols = [0xe62929, 0xffd426, 0x39b8ff, 0x4dff6b, 0xff62d4, 0xf2f6ff];
    tiers.forEach((t, ti) => {
      const y = ty + t.y * scale, w = t.w * scale, h = t.h * scale;
      addBox(g, tx, y, tz, w, h, w, ti % 2 === 0 ? pine : pineDark);
      if (addSnowRim) addBox(g, tx, y + h - 0.04, tz, w - 0.08, 0.1 * scale, w - 0.08, snow);
      const half = w / 2 + 0.06;
      const count = Math.max(2, Math.floor(t.w));
      for (let side = 0; side < 4; side++) {
        for (let k = 0; k < count; k++) {
          const u = ((k + 0.5) / count - 0.5) * (w - 0.35 * scale);
          const lx = side < 2 ? tx + u : (side === 2 ? tx + half : tx - half);
          const lz = side === 0 ? tz + half : side === 1 ? tz - half : tz + u;
          const ly = y + 0.25 * scale + ((k + ti) % 2) * 0.35 * scale;
          const col = ornCols[(ti * 5 + side * 3 + k) % ornCols.length];
          const lm = new THREE.MeshBasicMaterial({ color: col });
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13 * scale, 6, 6), lm);
          bulb.position.set(lx, ly, lz);
          g.add(bulb);
          state.twinkleLights.push({ mesh: bulb, mat: lm, baseColor: new THREE.Color(col), phase: (ti + side + k) * 0.8 });
        }
      }
    });
    const starGrp = new THREE.Group();
    starGrp.position.set(tx, ty + 5.75 * scale, tz);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffe44d });
    const s1 = new THREE.Mesh(BOX, starMat); s1.scale.set(0.68 * scale, 0.68 * scale, 0.18 * scale); starGrp.add(s1);
    const s2 = new THREE.Mesh(BOX, starMat); s2.scale.set(0.68 * scale, 0.68 * scale, 0.18 * scale); s2.rotation.z = Math.PI / 4; starGrp.add(s2);
    g.add(starGrp);
    state.starMeshes.push(starGrp);
    // Wrapped gifts underneath
    const giftSpecs = [
      [-1.2, 1.1, 0xc81d25, 0xffd426, 0.2],
      [ 0.1, 1.4, 0xf4f6fa, 0xffc83d, -0.15],
      [ 1.2, 1.0, 0x1e8a3c, 0xe63946, 0.28],
      [-1.3,-0.3, 0x266dd3, 0xffffff, -0.25],
      [ 1.3,-0.2, 0x8a2be2, 0xffd426, 0.12]
    ];
    giftSpecs.forEach(([dx, dz, bc, rc, yaw], i) => {
      buildGiftBox(g, giftIdOffset + i, tx + dx * scale, ty, tz + dz * scale, bc, rc, yaw, Math.min(1.0, scale * 0.92));
    });
  }

  // Canon b04.jpg: Pumpkin-head Minecraft Snow Golem (one wears a red-and-white Santa hat!)
  function buildPumpkinSnowman(g, sx, sz, yaw, opts = {}) {
    const sm = new THREE.Group();
    sm.position.set(sx, 0, sz);
    sm.rotation.y = yaw;
    const snow = mat(0xf5f9ff), coal = mat(0x1f2228), stick = mat(0x6b4423);
    const pSide = mat(0xd47318);
    const pFace = new THREE.MeshLambertMaterial({ map: makePumpkinFaceTex(!!opts.angry) });

    // 2 stacked snow cubes + 3 coal buttons
    const b1 = new THREE.Mesh(BOX, snow); b1.scale.set(0.95, 0.92, 0.95); b1.position.set(0, 0.46, 0); sm.add(b1);
    const b2 = new THREE.Mesh(BOX, snow); b2.scale.set(0.78, 0.78, 0.78); b2.position.set(0, 1.28, 0); sm.add(b2);
    for (const by of [1.05, 1.26, 1.47]) {
      const btn = new THREE.Mesh(BOX, coal); btn.scale.set(0.09, 0.09, 0.06); btn.position.set(0, by, 0.4); sm.add(btn);
    }
    // Carved orange pumpkin head
    const head = new THREE.Mesh(BOX, [pSide, pSide, pSide, pSide, pFace, pSide]);
    head.scale.set(0.74, 0.74, 0.74); head.position.set(0, 2.02, 0); sm.add(head);
    // Stick arms
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(BOX, stick);
      arm.scale.set(0.1, 0.72, 0.1);
      arm.position.set(side * 0.52, 1.24, 0);
      arm.rotation.z = side * 0.34;
      sm.add(arm);
    }
    // Optional Santa hat (canon b04.jpg front-left snowman!)
    if (opts.santaHat) {
      const white = mat(0xf8fbff), red = mat(0xd92424);
      const brim = new THREE.Mesh(BOX, white); brim.scale.set(0.84, 0.16, 0.84); brim.position.set(0, 2.46, 0); sm.add(brim);
      const t1 = new THREE.Mesh(BOX, red); t1.scale.set(0.68, 0.22, 0.68); t1.position.set(0.03, 2.64, 0); sm.add(t1);
      const t2 = new THREE.Mesh(BOX, red); t2.scale.set(0.46, 0.20, 0.46); t2.position.set(0.08, 2.82, 0); sm.add(t2);
      const pom = new THREE.Mesh(BOX, white); pom.scale.set(0.18, 0.18, 0.18); pom.position.set(0.14, 2.98, 0); sm.add(pom);
    }
    g.add(sm);
    state.snowmen.push({ mesh: sm, x: sx, y: 0, z: sz, radius: 0.9, wobble: 0, baseYaw: yaw });
    return sm;
  }

  // Canon b04.jpg: Giant Ice Golem (grey-blue stone blocks, glowing light-blue eyes, flanked by ice/stone spikes!)
  function buildIceGolem(g, gx, gz, yaw) {
    const root = new THREE.Group();
    root.position.set(gx, 0, gz);
    root.rotation.y = yaw;
    const stone = mat(0xa8b4c4);
    const stoneBlue = mat(0x7c92b0);
    const stoneDark = mat(0x63758f);
    const eyeFrame = mat(0x162230);
    const eyeGlow = new THREE.MeshBasicMaterial({ color: 0x7ce6ff });

    // Massive wide blocky legs/feet
    const lFoot = new THREE.Mesh(BOX, stone); lFoot.scale.set(1.65, 1.8, 1.5); lFoot.position.set(-1.15, 0.9, 0); root.add(lFoot);
    const rFoot = new THREE.Mesh(BOX, stone); rFoot.scale.set(1.65, 1.8, 1.5); rFoot.position.set( 1.15, 0.9, 0); root.add(rFoot);
    // Mid torso / waist blocks
    const waist = new THREE.Mesh(BOX, stoneBlue); waist.scale.set(2.1, 1.5, 1.4); waist.position.set(0, 2.4, 0); root.add(waist);
    const chest = new THREE.Mesh(BOX, stone); chest.scale.set(2.7, 1.35, 1.65); chest.position.set(0, 3.55, 0); root.add(chest);
    // Signature wide rectangular grey-blue head block (b04.jpg!)
    const headGrp = new THREE.Group();
    headGrp.position.set(0, 5.1, 0.1);
    const headTop = new THREE.Mesh(BOX, stone); headTop.scale.set(3.4, 1.55, 2.1); headTop.position.set(0, 0.25, 0); headGrp.add(headTop);
    const headJaw = new THREE.Mesh(BOX, stoneBlue); headJaw.scale.set(3.4, 0.55, 2.1); headJaw.position.set(0, -0.75, 0); headGrp.add(headJaw);
    // Glowing light-blue rectangular eyes with dark borders!
    for (const ex of [-0.72, 0.72]) {
      const ef = new THREE.Mesh(BOX, eyeFrame); ef.scale.set(0.84, 0.48, 0.12); ef.position.set(ex, 0.18, 1.04); headGrp.add(ef);
      const eg = new THREE.Mesh(BOX, eyeGlow);  eg.scale.set(0.68, 0.34, 0.14); eg.position.set(ex, 0.18, 1.06); headGrp.add(eg);
    }
    root.add(headGrp);

    // Heavy blocky arms on sides
    const lArm = new THREE.Group(); lArm.position.set(-2.3, 4.4, 0);
    const la1 = new THREE.Mesh(BOX, stone); la1.scale.set(0.95, 1.6, 0.95); la1.position.set(0, -0.6, 0); lArm.add(la1);
    const la2 = new THREE.Mesh(BOX, stoneDark); la2.scale.set(1.15, 1.5, 1.15); la2.position.set(-0.2, -2.0, 0.3); lArm.add(la2);
    root.add(lArm);

    const rArm = new THREE.Group(); rArm.position.set(2.3, 4.4, 0);
    const ra1 = new THREE.Mesh(BOX, stone); ra1.scale.set(0.95, 1.6, 0.95); ra1.position.set(0, -0.6, 0); rArm.add(ra1);
    const ra2 = new THREE.Mesh(BOX, stoneDark); ra2.scale.set(1.15, 1.5, 1.15); ra2.position.set(0.2, -2.0, 0.3); rArm.add(ra2);
    root.add(rArm);

    // Flanking jagged tall ice/stone pillars (just like b04.jpg!)
    const spikeL = new THREE.Mesh(BOX, stone); spikeL.scale.set(1.1, 3.8, 0.9); spikeL.position.set(-3.1, 1.9, 0.2); spikeL.rotation.z = 0.08; root.add(spikeL);
    const spikeR = new THREE.Mesh(BOX, stone); spikeR.scale.set(1.0, 3.2, 0.9); spikeR.position.set( 3.1, 1.6, 0.2); spikeR.rotation.z = -0.1; root.add(spikeR);

    // Solid collider for golem base
    W.platforms.push({ x: gx, y: 5.5, z: gz, w: 3.6, h: 5.5, d: 2.6, sx: 3.6, sy: 5.5, sz: 2.6, type: 'arena' });
    g.add(root);
    state.iceGolem = { mesh: root, headGrp, lArm, rArm, x: gx, z: gz, radius: 2.4, hits: 0, wobble: 0, baseYaw: yaw };
  }

  // Canon b02/b03/b05: Long Potluck Banquet Table with red snowflake tablecloth, green center stripe, strawberry cake, plates, orange mugs & chairs!
  // Built inside a pivot group so the students can flip it onto its side in the New Year cutscene.
  function buildPotluckTable(parent, cx, floorY, cz) {
    const g = new THREE.Group();
    g.position.set(cx, floorY, cz);
    parent.add(g);
    SC.tablePivot = g;
    SC.foods = [];
    const food = (grp) => { SC.foods.push({ mesh: grp, pos: grp.position.clone(), falling: false }); g.add(grp); return grp; };
    const wood = mat(0x9a6d3b), darkWood = mat(0x6d4723);
    const clothMat = new THREE.MeshLambertMaterial({ map: makeTableclothTex() });
    const plateMat = mat(0xf4f7fa), cakeBrown = mat(0x6b3a1e), cream = mat(0xfff6e5), berry = mat(0xe52525);
    const orangeDrink = mat(0xf49d2a), mugStripe = mat(0xe62929), white = mat(0xffffff);

    addBox(g, 0, 0, 0, 2.3, 0.88, 9.2, wood, false);
    SC.tablePlat = solidPlat(cx, floorY, cz, 2.3, 0.88, 9.2);
    addBox(g, 0, 0.84, 0, 2.44, 0.08, 9.36, clothMat);
    addBox(g, -1.21, 0.16, 0, 0.04, 0.72, 9.34, clothMat);
    addBox(g, 1.21, 0.16, 0, 0.04, 0.72, 9.34, clothMat);
    addBox(g, 0, 0.16, 4.66, 2.44, 0.72, 0.04, clothMat);
    addBox(g, 0, 0.16, -4.66, 2.44, 0.72, 0.04, clothMat);

    const topY = 0.92;
    const cakeZ = 0.6;
    const cakeGrp = new THREE.Group(); food(cakeGrp);
    addBox(cakeGrp, 0, topY, cakeZ, 1.05, 0.06, 1.05, plateMat);
    addBox(cakeGrp, 0, topY + 0.06, cakeZ, 0.82, 0.42, 0.82, cakeBrown);
    addBox(cakeGrp, 0, topY + 0.46, cakeZ, 0.86, 0.14, 0.86, cream);
    for (const [sx, sz] of [[-0.28,-0.28],[0.28,-0.28],[-0.28,0.28],[0.28,0.28],[0,-0.32],[0,0.32]]) {
      addBox(cakeGrp, sx, topY + 0.60, cakeZ + sz, 0.13, 0.13, 0.13, berry);
    }
    addBox(cakeGrp, 0, topY + 0.60, cakeZ, 0.06, 0.28, 0.06, mat(0xffe44d));

    const foodSpots = [
      [0, -2.6, 0xc8742a, 0.85, 0.42],
      [0, -0.9, 0x8a4e26, 0.78, 0.22],
      [0, 2.6, 0x6e3b1b, 0.88, 0.24],
    ];
    for (const [fx, fz, col, w, h] of foodSpots) {
      const fg = new THREE.Group(); fg.position.set(fx, 0, fz); food(fg);
      addBox(fg, 0, topY, 0, w + 0.2, 0.05, w + 0.2, plateMat);
      addBox(fg, 0, topY + 0.05, 0, w, h, w * 0.8, mat(col));
    }

    for (let mz = -3.4; mz <= 3.4; mz += 2.2) {
      for (const side of [-0.78, 0.78]) {
        const mg = new THREE.Group(); mg.position.set(side, 0, mz); food(mg);
        addBox(mg, 0, topY, 0, 0.26, 0.34, 0.26, orangeDrink);
        addBox(mg, 0, topY + 0.08, 0, 0.28, 0.08, 0.28, mugStripe);
        addBox(mg, 0, topY + 0.16, 0, 0.28, 0.06, 0.28, white);
      }
    }

    // Wooden chairs along both sides of the banquet table
    for (let chz = cz - 3.2; chz <= cz + 3.2; chz += 2.1) {
      for (const side of [-1, 1]) {
        const chx = cx + side * 1.85;
        addBox(parent, chx, floorY, chz, 0.72, 0.48, 0.72, darkWood, true);
        addBox(parent, chx + side * 0.32, floorY + 0.48, chz, 0.1, 0.78, 0.72, wood);
      }
    }
  }

  function buildFallingSnow(g) {
    const COUNT = 360;
    const pos = new Float32Array(COUNT * 3);
    const vel = new Float32Array(COUNT * 2);
    for (let i = 0; i < COUNT; i++) {
      pos[i * 3 + 0] = (Math.random() - 0.5) * 68;
      pos[i * 3 + 1] = 1 + Math.random() * 24;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 68;
      vel[i * 2 + 0] = 2.0 + Math.random() * 2.0;
      vel[i * 2 + 1] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const sfCv = document.createElement('canvas'); sfCv.width = 32; sfCv.height = 32;
    const sfC = sfCv.getContext('2d');
    const g2 = sfC.createRadialGradient(16, 16, 2, 16, 16, 15);
    g2.addColorStop(0, 'rgba(255,255,255,1)'); g2.addColorStop(0.6, 'rgba(240,250,255,0.85)'); g2.addColorStop(1, 'rgba(255,255,255,0)');
    sfC.fillStyle = g2; sfC.fillRect(0, 0, 32, 32);
    const pMat = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(sfCv), color: 0xffffff, size: 0.28, transparent: true, opacity: 0.92, depthWrite: false, alphaTest: 0.05 });
    const pts = new THREE.Points(geo, pMat);
    pts.frustumCulled = false;
    g.add(pts);
    state.snowPoints = pts;
    state.snowVel = vel;
  }

  function build(g) {
    unmount();
    state.active = true;
    state.group = g;
    state.giftOpenedThisVisit = false;
    state.suggestedThisVisit = false;
    state.snowballHits = 0;

    scene.background = new THREE.Color(0xaad8fa);
    scene.fog = new THREE.Fog(0xd4ecff, 50, 160);
    addClouds(g, 24, 0xf7fbff, 14);

    const snow = mat(0xf4f9ff);
    const sand = mat(0xe6d29b);
    const sandstone = mat(0xd8bf80);
    const cactusMat = mat(0x2e8b38);
    const quartz = mat(0xf5f7fa);
    const brickMat = new THREE.MeshLambertMaterial({ map: makeBrickTex() });
    const tileMat = new THREE.MeshLambertMaterial({ map: makeTileTex() });
    const shelfMat = new THREE.MeshLambertMaterial({ map: makeBookshelfTex() });
    const glass = mat(0x2c4257, { transparent: true, opacity: 0.62 });
    const wood = mat(0xa87640);
    const darkWood = mat(0x6d4723);

    // Wide snowy ground surrounding the desert-sand school hill (canon b01.jpg!)
    addBox(g, 0, -1, 0, 120, 1, 120, snow, true);

    // Desert sand terrace / stepped hill under the red-brick school (canon b01.jpg!)
    addBox(g, 0, 0, -11, 36, 1.2, 23, sandstone, true);
    addBox(g, -11.5, 0, 1.4, 15, 0.75, 4.2, sand, true);
    addBox(g,  11.5, 0, 1.4, 15, 0.75, 4.2, sand, true);
    // Cactus on the right sand slope (canon b01.jpg!)
    addBox(g, 15.2, 0.75, 1.6, 0.7, 2.2, 0.7, cactusMat, true);

    // Wide white quartz front staircase climbing up to the school entrance (canon b01.jpg)
    for (let i = 0; i < 4; i++) addBox(g, 0, 0, 2.4 - i * 0.8, 7.6, 0.3 * (i + 1), 0.9, quartz, true);

    // Interior white tile floor & white ceiling
    addBox(g, 0, 1.12, -11, 31, 0.14, 19, tileMat, true);
    addBox(g, 0, 7.22, -11, 30.8, 0.16, 18.8, tileMat);

    // Red-brick outer walls (wide open entrance at z = -1.5, x = -2.2..2.2)
    // Front classroom wall in pieces around the hole the Ice Golem breaks in the cutscene (hole filled with breakable bricks)
    addBox(g, -13.4, 1.2, -1.5, 4.6, 6.2, 0.7, brickMat, true);   // left of hole: x -15.7..-11.1
    addBox(g,  -5.3, 1.2, -1.5, 5.2, 6.2, 0.7, brickMat, true);   // right of hole: x -7.9..-2.7
    addBox(g,  -9.5, 1.2, -1.5, 3.2, 1.35, 0.7, brickMat, true);  // below hole
    addBox(g,  -9.5, 5.55, -1.5, 3.2, 1.85, 0.7, brickMat, true); // above hole
    buildBreakableWall(g, brickMat);
    addBox(g,  9.2, 1.2, -1.5, 13.0, 6.2, 0.7, brickMat, true);
    addBox(g, 0, 4.8, -1.5, 5.4, 2.6, 0.7, brickMat);
    addBox(g, 0, 1.2, -20.5, 31.4, 6.2, 0.7, brickMat, true);
    addBox(g, -15.5, 1.2, -11, 0.7, 6.2, 19.6, brickMat, true);
    addBox(g,  15.5, 1.2, -11, 0.7, 6.2, 19.6, brickMat, true);

    // Front windows with mullion bars
    for (const wx of [-12.2, -9.5, -6.8, 6.8, 10.6]) {
      const wStart = g.children.length;
      addBox(g, wx, 2.8, -1.1, 1.9, 1.7, 0.14, glass);
      addBox(g, wx, 2.8, -1.04, 0.08, 1.7, 0.08, quartz);
      addBox(g, wx, 3.6, -1.04, 1.9, 0.08, 0.08, quartz);
      if (wx === -9.5) for (let wi = wStart; wi < g.children.length; wi++) SC.wallWindows.push(g.children[wi]);
    }

    // Two-story left wing upper facade + white/snow roof slabs (canon b01.jpg!)
    addBox(g, -9.5, 7.4, -11, 12.6, 3.4, 19.6, brickMat);
    addBox(g, -9.5, 10.8, -11, 13.2, 0.55, 20.2, quartz);
    addBox(g, 3.2, 7.4, -11, 25.4, 0.5, 20.2, quartz);
    // Big canon '2026' sign with Santa hat & holly on the upper left facade (b01.jpg!)
    const sign2026 = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 3.4), new THREE.MeshBasicMaterial({ map: make2026SignTex(), transparent: true }));
    sign2026.position.set(-9.5, 8.85, -1.08);
    g.add(sign2026);

    // Colored-bulb string lights across the front facade (canon b01.jpg!)
    addGarlandLine(g, -15.4, 7.15, -0.95, -3.4, 7.15, -0.95, 12, false);
    addGarlandLine(g,   3.4, 7.15, -0.95, 15.2, 7.15, -0.95, 11, false);

    // ---- BRICK HALLWAY (Center: x = -3.2..3.2, z = -20..-1.5) (canon b08.jpg!) ----
    // Divider walls with wide doorways into Classroom (left) and Snowball Room (right)
    addBox(g, -3.2, 1.2, -16.2, 0.6, 6.0, 8.2, brickMat, true);
    addBox(g, -3.2, 1.2,  -4.4, 0.6, 6.0, 5.2, brickMat, true);
    addBox(g,  3.2, 1.2, -16.2, 0.6, 6.0, 8.2, brickMat, true);
    addBox(g,  3.2, 1.2,  -4.4, 0.6, 6.0, 5.2, brickMat, true);
    addGarlandLine(g, -2.8, 6.3, -19.5, -2.8, 6.3, -2.0, 10, true);
    addGarlandLine(g,  2.8, 6.3, -19.5,  2.8, 6.3, -2.0, 10, true);

    // ---- POTLUCK PARTY CLASSROOM (Left Wing: x = -15..-3.5, z = -20..-2) (canon b02/b03/b05!) ----
    // Green chalkboard 'MERRY CHRISTMAS *2026* potluck party!' + flanking colorful bookshelves
    const chalk = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ map: makeChalkboardTex() }));
    chalk.scale.set(5.4, 2.4, 0.16); chalk.position.set(-9.2, 3.85, -20.05); g.add(chalk);
    addBox(g, -13.4, 1.25, -19.75, 2.0, 3.4, 0.65, shelfMat, true);
    addBox(g,  -5.0, 1.25, -19.75, 2.0, 3.4, 0.65, shelfMat, true);
    // Round white wall clock on opposite wall (canon b02.jpg!)
    const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.1, 18), new THREE.MeshBasicMaterial({ map: makeClockTex() }));
    clock.rotation.x = Math.PI / 2; clock.position.set(-9.2, 5.65, -2.0); g.add(clock);
    // Garlands with colored bulbs & red bows along ALL 4 classroom walls!
    addGarlandLine(g, -15.0, 6.35, -19.9, -3.7, 6.35, -19.9, 10, true);
    addGarlandLine(g, -15.0, 6.35,  -2.0, -3.7, 6.35,  -2.0, 10, true);
    addGarlandLine(g, -15.0, 6.35, -19.8, -15.0, 6.35, -2.2, 12, true);
    addGarlandLine(g,  -3.6, 6.35, -19.8,  -3.6, 6.35, -2.2, 12, true);
    // Hanging white snowflakes from ceiling!
    for (const [fx, fz, drop] of [[-12.2,-15.5,1.2],[-9.2,-12.5,1.0],[-6.2,-15.5,1.3],[-11.5,-7.5,1.1],[-6.8,-7.5,1.2]]) {
      addHangingSnowflake(g, fx, 7.2, fz, drop);
    }
    // Long Potluck Banquet Table with red/green snowflake cloth, strawberry cake, plates, orange mugs & chairs!
    buildPotluckTable(g, -9.2, 1.25, -10.8);
    // Decorated Christmas Tree with gold star + wrapped gifts inside classroom corner (canon b02/b03!)
    buildChristmasTree(g, -13.3, 1.25, -4.4, 0.78, 0, false);

    // ---- INDOOR SNOWBALL FIGHT ROOM WITH WOODEN PLANK BARRICADES (Right Wing: x = 3.5..15, z = -20..-2) (canon b06/b07!) ----
    const clothMat = new THREE.MeshLambertMaterial({ map: makeTableclothTex() });
    addGarlandLine(g,  3.7, 6.35, -19.9, 15.0, 6.35, -19.9, 10, true);
    addGarlandLine(g,  3.7, 6.35,  -2.0, 15.0, 6.35,  -2.0, 10, true);
    addGarlandLine(g, 15.0, 6.35, -19.8, 15.0, 6.35,  -2.2, 12, true);
    for (const [fx, fz, drop] of [[6.8,-14.5,1.1],[11.5,-14.5,1.3],[9.2,-8.5,1.0]]) addHangingSnowflake(g, fx, 7.2, fz, drop);
    // (The old brown plank barricades were removed: in the episode the students flip their potluck table and hide behind it.)
    buildSceneActors(g);
    buildSceneProps(g);
    SC.built = true;
    SC.golemYaw0 = state.iceGolem ? state.iceGolem.mesh.rotation.y : 0;
    SC.coverPlat = null;
    SC.holePlat = SC.holePlat || null;
    resetSceneWorld();
    SC.autoStarted = false;
    SC.playing = false;

    // Warm bright interior lighting
    const inL1 = new THREE.PointLight(0xfff1d0, 1.3, 26, 1.1); inL1.position.set(-9.2, 6.2, -11); g.add(inL1);
    const inL2 = new THREE.PointLight(0xfff1d0, 1.2, 26, 1.1); inL2.position.set( 9.2, 6.2, -11); g.add(inL2);
    const inL3 = new THREE.PointLight(0xfff1d0, 1.0, 22, 1.2); inL3.position.set( 0.0, 6.2, -11); g.add(inL3);

    // ---- OUTDOOR BIG CHRISTMAS TREE + GIFTS IN THE SNOWY YARD ----
    buildChristmasTree(g, -9.2, 0, 8.6, 1.25, 10, true);
    const treeLight = new THREE.PointLight(0xffe199, 1.2, 18, 1.3); treeLight.position.set(-9.2, 5.2, 10.2); g.add(treeLight);

    // ---- CANON b04.jpg: ICE GOLEM + ARMY OF PUMPKIN-HEAD SNOWMEN (one with Santa hat!) ----
    buildIceGolem(g, 14.5, 11.2, -0.75);
    const armySpots = [
      [ 8.2, 10.5, -0.55, true,  true ], // front-left angry pumpkin snowman with Santa hat (canon b04.jpg!)
      [10.8, 12.2, -0.65, true,  false],
      [13.4, 14.2, -0.75, true,  false],
      [ 9.6,  8.4, -0.55, false, false],
      [12.2,  9.8, -0.65, false, false],
      [15.6, 15.2, -0.85, false, false],
      [ 6.8, 13.4, -0.45, false, false]
    ];
    for (const [sx, sz, yaw, angry, hat] of armySpots) {
      buildPumpkinSnowman(g, sx, sz, yaw, { angry, santaHat: hat });
    }

    buildFallingSnow(g);

    // Spawn in front of the snowy school facing the 2026 sign, entrance, tree & ice golem army!
    G.x = 0; G.y = 0.25; G.z = 14.5; G.facing = Math.PI;
    updateHudPill();
    maybeShowSkinSuggest();
  }

  function unmount() {
    if (SC.playing) { SC.playing = false; if (playerRoot) playerRoot.visible = SC.savedPlayerVisible; }
    showSceneUi(false);
    SC.built = false; SC.students = []; SC.zombie = null; SC.foods = []; SC.debris = []; SC.bubble = null; SC.bubbleOwner = null;
    SC.tablePivot = null; SC.tablePlat = null; SC.coverPlat = null; SC.holePlat = null; SC.done = false;
    state.active = false; state.group = null; state.snowPoints = null; state.snowVel = null;
    state.twinkleLights = []; state.starMeshes = []; state.hangingFlakes = [];
    state.gifts = []; state.popItems = []; state.snowballs = []; state.snowmen = []; state.iceGolem = null;
    clearLocalSnowSplat();
    for (const entry of state.remoteSplatMap.values()) for (const m of entry.meshes) if (m.parent) m.parent.remove(m);
    state.remoteSplatMap.clear();
    state.music.stop();
    hudPillEl.classList.add('hidden');
    suggestEl.classList.add('hidden');
    snowOverlayEl.classList.remove('show');
  }

  function updateHudPill() {
    if (!state.active || G.state !== 'playing') { hudPillEl.classList.add('hidden'); return; }
    hudPillEl.classList.remove('hidden');
    const musIco = state.music.playing ? '🔊' : '🔇';
    hudPillEl.innerHTML =
      '<span>❄️ Snowball hits: <b id="nyHitCount">' + state.snowballHits + '</b></span>' +
      '<button id="btnNyMusic" title="Toggle festive music">' + musIco + ' Music</button>';
    const bm = document.getElementById('btnNyMusic');
    if (bm) bm.onclick = (e) => { e.stopPropagation(); state.music.toggle(); updateHudPill(); };
  }

  function toggleNewYearSkin() {
    const p = M.playerMesh && M.playerMesh();
    const charName = (p && p.userData.name) || '';
    if (!charName || !M.equipFreeSkin) return;
    const cur = (p && p.userData.skinId) || 'classic';
    if (cur === 'newyear') {
      M.equipFreeSkin(charName, state.preSkin[charName] || 'classic');
      M.toast && M.toast('👕 Took off New Year Santa skin');
    } else {
      state.preSkin[charName] = cur;
      M.equipFreeSkin(charName, 'newyear');
      M.toast && M.toast('🎅 Put on New Year Santa skin!');
    }
    suggestEl.classList.add('hidden');
  }

  function maybeShowSkinSuggest() {
    if (!state.active || state.suggestedThisVisit) return;
    const p = M.playerMesh && M.playerMesh();
    if (p && p.userData.skinId === 'newyear') return;
    state.suggestedThisVisit = true;
    suggestEl.innerHTML =
      '<span>🎅 Try the New Year Santa skin!</span>' +
      '<button id="btnNyWearSanta">Wear Santa Hat</button>' +
      '<button class="ny-dismiss" id="btnNyDismissSanta">✕</button>';
    suggestEl.classList.remove('hidden');
    const wear = document.getElementById('btnNyWearSanta');
    if (wear) wear.onclick = (e) => { e.stopPropagation(); toggleNewYearSkin(); };
    const dis = document.getElementById('btnNyDismissSanta');
    if (dis) dis.onclick = (e) => { e.stopPropagation(); suggestEl.classList.add('hidden'); };
  }

  function findNearestUnopenedGift() {
    let best = null, bestD = 4.8;
    for (const gf of state.gifts) {
      if (gf.opened) continue;
      const d = Math.hypot(G.x - gf.x, G.z - gf.z);
      if (d < bestD) { bestD = d; best = gf; }
    }
    return best;
  }

  function spawnGiftPop(gf, reward) {
    if (!state.group) return;
    const pop = new THREE.Group(); pop.position.set(gf.x, gf.y + 0.85, gf.z);
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.32), new THREE.MeshBasicMaterial({ color: reward.color || 0xffd426 }));
    pop.add(mesh);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
    const c = cv.getContext('2d');
    c.fillStyle = 'rgba(20,30,52,0.88)'; c.fillRect(4, 8, 248, 48);
    c.strokeStyle = '#ffd426'; c.lineWidth = 4; c.strokeRect(4, 8, 248, 48);
    c.fillStyle = '#ffffff'; c.font = 'bold 20px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(reward.ico + ' ' + reward.label, 128, 32);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true }));
    sp.scale.set(2.8, 0.7, 1); sp.position.set(0, 0.85, 0); pop.add(sp);
    state.group.add(pop);
    state.popItems.push({ mesh: pop, spinObj: mesh, life: 3.4, maxLife: 3.4, startY: gf.y + 0.85 });
    if (M.spawnBurst) M.spawnBurst(gf.x, gf.y + 0.9, gf.z, reward.color || 0xffd426, 22, 6);
  }

  function openGift(forcedGiftId = null) {
    if (SC.playing) return;
    if (!state.active || state.giftOpenedThisVisit) {
      M.toast && M.toast('🎁 You already opened your gift this visit!');
      return;
    }
    const gf = forcedGiftId != null
      ? state.gifts.find(x => x.id === forcedGiftId && !x.opened)
      : findNearestUnopenedGift();
    if (!gf) return;
    const reward = GIFT_REWARDS[Math.floor(Math.random() * GIFT_REWARDS.length)];
    gf.opened = true; gf.openAnim = 0.01; state.giftOpenedThisVisit = true;
    spawnGiftPop(gf, reward);
    if (reward.coins && M.addLocalCoins) M.addLocalCoins(reward.coins);
    if (reward.equipNewYear) {
      const p = M.playerMesh && M.playerMesh();
      const charName = (p && p.userData.name) || '';
      if (charName && M.equipFreeSkin) M.equipFreeSkin(charName, 'newyear');
    }
    try { M.AudioSys && M.AudioSys.sfx('coin'); } catch (e) {}
    M.toast && M.toast('🎁 Gift opened: ' + reward.ico + ' ' + reward.label);
    if (Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'nyGift', id: Coop.id, name: Coop.name || 'Friend', gid: gf.id, rid: reward.id, eid: Coop.newEid() });
    }
  }

  function attachSnowPatches(charMesh) {
    if (!charMesh) return [];
    const created = [], sMat = new THREE.MeshLambertMaterial({ color: 0xf4fbff });
    const head = charMesh.userData && charMesh.userData.parts && charMesh.userData.parts.head;
    const hy = head ? head.position.y : 1.7;
    const hz = head ? head.position.z + head.scale.z / 2 + 0.03 : 0.3;
    const hs = head ? head.scale.x : 0.5;
    for (const [x, y, z, sx, sy, sz] of [
      [0.06 * hs, hy + 0.08 * hs, hz, 0.36 * hs, 0.28 * hs, 0.07],
      [-0.22 * hs, hy - 0.1 * hs, hz, 0.22 * hs, 0.2 * hs, 0.06],
      [0.12, hy - hs * 0.95, 0.22, 0.26, 0.22, 0.08],
      [-0.14, hy - hs * 1.25, 0.22, 0.2, 0.18, 0.08]
    ]) {
      const m = new THREE.Mesh(BOX, sMat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.userData.noSkin = true;
      charMesh.add(m); created.push(m);
    }
    return created;
  }

  function clearLocalSnowSplat() {
    state.snowSplatTimer = 0;
    for (const m of state.snowSplatMeshes) if (m.parent) m.parent.remove(m);
    state.snowSplatMeshes = [];
    snowOverlayEl.classList.remove('show');
  }

  function applyLocalSnowSplat(kx, kz, attackerName) {
    if (window.__mspAfk && window.__mspAfk.active) return;
    clearLocalSnowSplat();
    const p = M.playerMesh && M.playerMesh();
    state.snowSplatMeshes = attachSnowPatches(p);
    state.snowSplatTimer = 4.0;
    snowOverlayEl.classList.add('show');
    G.vx = kx; G.vz = kz; G.vy = Math.max(G.vy, 3.0);
    if (M.spawnBurst) M.spawnBurst(G.x, G.y + 1.4, G.z, 0xe8f7ff, 18, 5.5);
    try { M.AudioSys && M.AudioSys.sfx('bounce'); } catch (e) {}
    if (attackerName) M.toast && M.toast('❄️ ' + attackerName + ' hit you with a snowball!');
  }

  function applyRemoteSnowSplat(remoteId) {
    const r = Coop && Coop.remotes && Coop.remotes.get(remoteId);
    if (!r || !r.mesh) return;
    const old = state.remoteSplatMap.get(remoteId);
    if (old) for (const m of old.meshes) if (m.parent) m.parent.remove(m);
    state.remoteSplatMap.set(remoteId, { timer: 4.0, meshes: attachSnowPatches(r.mesh) });
  }

  function spawnSnowballMesh(start, vel, ownerId, isLocal) {
    if (!state.group) return;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshLambertMaterial({ color: 0xf6fbff, emissive: 0x335577 }));
    ball.position.copy(start);
    state.group.add(ball);
    state.snowballs.push({ mesh: ball, vel: vel.clone(), ownerId, isLocal, life: 2.6 });
  }

  // Snowballs work BOTH outdoors in the snowy yard AND indoors in the classroom/barricade room (canon b06/b07)!
  function throwSnowball() {
    if (!state.active || state.snowballCd > 0 || SC.playing) return;
    state.snowballCd = 0.32;
    const yaw = G.facing || 0;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    const start = new THREE.Vector3(G.x + fx * 0.65, G.y + 1.4, G.z + fz * 0.65);
    const speed = 18.5;
    const vel = new THREE.Vector3(fx * speed, 3.4, fz * speed);
    spawnSnowballMesh(start, vel, (Coop && Coop.id) || 'local', true);
    try { M.AudioSys && M.AudioSys.sfx('jump'); } catch (e) {}
    if (Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'nySnow', id: Coop.id, sx: +start.x.toFixed(2), sy: +start.y.toFixed(2), sz: +start.z.toFixed(2), vx: +vel.x.toFixed(2), vy: +vel.y.toFixed(2), vz: +vel.z.toFixed(2), eid: Coop.newEid() });
    }
  }

  function registerHit(label) {
    state.snowballHits++;
    updateHudPill();
    if (state.snowballHits % 5 === 0 && M.addLocalCoins) {
      M.addLocalCoins(5);
      M.toast && M.toast('❄️ ' + state.snowballHits + ' Snowball hits! +5 🪙');
    } else if (label) {
      M.toast && M.toast(label);
    }
  }

  function renderHudActions(actionsEl) {
    if (!state.active || G.state !== 'playing') return false;
    const nearGift = !state.giftOpenedThisVisit && findNearestUnopenedGift();
    const p = M.playerMesh && M.playerMesh();
    const wearingSanta = p && p.userData.skinId === 'newyear';
    let html = '';
    if (SC.playing) { actionsEl.innerHTML = ''; actionsEl.classList.add('hidden'); return true; }
    if (nearGift) html += '<button class="ar-btn gift" id="btnNyGift">🎁 OPEN GIFT</button>';
    html += '<button class="ar-btn snow" id="btnNySnowball">❄️ SNOWBALL</button>';
    html += '<button class="ar-btn santa" id="btnNySanta">' + (wearingSanta ? '👕 CLASSIC' : '🎅 SANTA SKIN') + '</button>';
    html += '<button class="ar-btn scene" id="btnNyScene">' + (SC.done ? '🔁 REPLAY SCENE' : '🎬 SCENE') + '</button>';
    actionsEl.innerHTML = html;
    actionsEl.classList.remove('hidden');
    const gb = document.getElementById('btnNyGift'); if (gb) gb.onclick = (e) => { e.stopPropagation(); openGift(); };
    const sb = document.getElementById('btnNySnowball'); if (sb) sb.onclick = (e) => { e.stopPropagation(); throwSnowball(); };
    const stb = document.getElementById('btnNySanta'); if (stb) stb.onclick = (e) => { e.stopPropagation(); toggleNewYearSkin(); };
    const scb = document.getElementById('btnNyScene'); if (scb) scb.onclick = (e) => { e.stopPropagation(); startScene(); };
    return true;
  }

  function update(dt, now) {
    if (!state.active) return;
    window.__nyDbg = { built: SC.built, playing: SC.playing, t: SC.t, active: state.active };
    if (SC.built) {
      if (SC.playing) updateScene(Math.min(dt, 0.1));
      else {
        // Auto-start once per visit when the player comes to the potluck table
        if (!SC.autoStarted && !SC.done && G.state === 'playing' && G.x < -3.5 && G.x > -15.2 && G.z < -1.8 && G.z > -20 && Math.hypot(G.x - TABLE.x, G.z - TABLE.z) < 4.2) startScene();
        coverPlayerAndSnowballs();
      }
      updateDebrisAndFood(dt);
    }
    const t = now / 1000;
    if (state.snowballCd > 0) state.snowballCd = Math.max(0, state.snowballCd - dt);
    if (state.snowPoints && state.snowVel) {
      const attr = state.snowPoints.geometry.getAttribute('position');
      const arr = attr.array;
      const count = state.snowVel.length / 2;
      for (let i = 0; i < count; i++) {
        const fs = state.snowVel[i * 2], ph = state.snowVel[i * 2 + 1];
        arr[i * 3 + 0] += Math.sin(t * 0.9 + ph) * 0.65 * dt;
        arr[i * 3 + 1] -= fs * dt;
        arr[i * 3 + 2] += Math.cos(t * 0.7 + ph) * 0.45 * dt;
        if (arr[i * 3 + 1] < 0.1) {
          arr[i * 3 + 1] = 22 + Math.random() * 4;
          arr[i * 3 + 0] = G.x + (Math.random() - 0.5) * 60;
          arr[i * 3 + 2] = G.z + (Math.random() - 0.5) * 60;
        }
      }
      attr.needsUpdate = true;
    }
    for (const tl of state.twinkleLights) {
      const b = 0.55 + 0.45 * Math.sin(t * 3.4 + tl.phase);
      tl.mat.color.copy(tl.baseColor).multiplyScalar(b);
    }
    for (const st of state.starMeshes) st.rotation.y += dt * 1.1;
    for (const fl of state.hangingFlakes) fl.mesh.rotation.y = Math.sin(t * 1.1 + fl.phase) * 0.5;
    for (const gf of state.gifts) {
      if (gf.opened && gf.openAnim < 1) {
        gf.openAnim = Math.min(1, gf.openAnim + dt * 3.5);
        gf.lid.position.y = 0.64 + Math.sin(gf.openAnim * Math.PI * 0.5) * 0.36;
        gf.lid.position.z = -gf.openAnim * 0.42;
        gf.lid.rotation.x = -gf.openAnim * 1.25;
      }
    }
    for (let i = state.popItems.length - 1; i >= 0; i--) {
      const pi = state.popItems[i]; pi.life -= dt;
      const p = 1 - Math.max(0, pi.life / pi.maxLife);
      pi.mesh.position.y = pi.startY + p * 1.65;
      if (pi.spinObj) pi.spinObj.rotation.y += dt * 3.2;
      if (pi.life <= 0) { if (pi.mesh.parent) pi.mesh.parent.remove(pi.mesh); state.popItems.splice(i, 1); }
    }
    for (const sm of state.snowmen) {
      if (sm.wobble > 0) {
        sm.wobble = Math.max(0, sm.wobble - dt * 2.4);
        sm.mesh.rotation.z = Math.sin(sm.wobble * 24) * 0.25 * sm.wobble;
        sm.mesh.rotation.y = sm.baseYaw + Math.sin(sm.wobble * 16) * 0.35 * sm.wobble;
      } else { sm.mesh.rotation.z = 0; sm.mesh.rotation.y = sm.baseYaw; }
    }
    if (state.iceGolem) {
      const ig = state.iceGolem;
      ig.lArm.rotation.x = Math.sin(t * 1.6) * 0.14;
      ig.rArm.rotation.x = -Math.sin(t * 1.6) * 0.14;
      if (ig.wobble > 0) {
        ig.wobble = Math.max(0, ig.wobble - dt * 2.2);
        ig.mesh.rotation.z = Math.sin(ig.wobble * 22) * 0.12 * ig.wobble;
      } else { ig.mesh.rotation.z = 0; }
    }
    if (state.snowSplatTimer > 0) { state.snowSplatTimer -= dt; if (state.snowSplatTimer <= 0) clearLocalSnowSplat(); }
    for (const [rid, entry] of state.remoteSplatMap.entries()) {
      entry.timer -= dt;
      if (entry.timer <= 0) { for (const m of entry.meshes) if (m.parent) m.parent.remove(m); state.remoteSplatMap.delete(rid); }
    }
    for (let i = state.snowballs.length - 1; i >= 0; i--) {
      const sb = state.snowballs[i]; sb.life -= dt; sb.vel.y -= 13.5 * dt;
      sb.mesh.position.addScaledVector(sb.vel, dt);
      let hit = false; const pos = sb.mesh.position;
      if (pos.y <= 0.12) { if (M.spawnBurst) M.spawnBurst(pos.x, 0.2, pos.z, 0xf0f8ff, 8, 3.5); hit = true; }
      if (!hit && snowballHitsCover(pos)) { if (M.spawnBurst) M.spawnBurst(pos.x, pos.y, pos.z, 0xf0f8ff, 8, 3.5); hit = true; }
      if (!hit && state.iceGolem) {
        const ig = state.iceGolem;
        if (Math.hypot(pos.x - ig.x, pos.z - ig.z) < ig.radius && pos.y >= 0.2 && pos.y <= 6.2) {
          ig.wobble = 1.0; ig.hits++;
          if (M.spawnBurst) M.spawnBurst(pos.x, pos.y, pos.z, 0x8be6ff, 20, 6.5);
          try { M.AudioSys && M.AudioSys.sfx('bounce'); } catch (e) {}
          if (sb.isLocal) {
            if (ig.hits % 5 === 0) {
              if (M.addLocalCoins) M.addLocalCoins(25);
              registerHit('🧊 Ice Golem stunned! +25 🪙');
            } else { registerHit('🧊 Ice Golem hit! +1 ❄️'); }
          }
          hit = true;
        }
      }
      if (!hit) {
        for (const sm of state.snowmen) {
          if (Math.hypot(pos.x - sm.x, pos.z - sm.z) < sm.radius && pos.y >= 0.1 && pos.y <= 2.95) {
            sm.wobble = 1.0;
            if (M.spawnBurst) M.spawnBurst(pos.x, pos.y, pos.z, 0xffffff, 16, 5.5);
            try { M.AudioSys && M.AudioSys.sfx('bounce'); } catch (e) {}
            if (sb.isLocal) registerHit('🎃 Snowman hit! +1 ❄️');
            hit = true; break;
          }
        }
      }
      if (!hit && sb.isLocal && Coop && Coop.remotes) {
        for (const [rid, r] of Coop.remotes.entries()) {
          if (!r || (!r.root && !r.mesh)) continue;
          const rp = (r.root || r.mesh).position;
          if (Math.hypot(pos.x - rp.x, pos.z - rp.z) < 1.35 && pos.y >= rp.y - 0.1 && pos.y <= rp.y + 2.9) {
            const dx = rp.x - pos.x, dz = rp.z - pos.z, len = Math.hypot(dx, dz) || 1;
            const kx = (dx / len) * 5.2, kz = (dz / len) * 5.2;
            if (M.spawnBurst) M.spawnBurst(pos.x, pos.y, pos.z, 0xe8f7ff, 18, 5.5);
            try { M.AudioSys && M.AudioSys.sfx('bounce'); } catch (e) {}
            applyRemoteSnowSplat(rid);
            registerHit('❄️ Hit ' + (r.name || 'Friend') + '!');
            if (Coop.active && Coop.send) {
              Coop.send({ t: 'nySnowHit', id: Coop.id, name: Coop.name || 'Friend', tid: rid, kx: +kx.toFixed(2), kz: +kz.toFixed(2), eid: Coop.newEid() });
            }
            hit = true; break;
          }
        }
      }
      if (hit || sb.life <= 0) { if (sb.mesh.parent) sb.mesh.parent.remove(sb.mesh); state.snowballs.splice(i, 1); }
    }
  }

  if (Coop && Coop.onPacketType) {
    Coop.onPacketType('nyGift', (m) => {
      if (!state.active) return;
      const gf = state.gifts.find(x => x.id === m.gid);
      const reward = GIFT_REWARDS.find(r => r.id === m.rid) || GIFT_REWARDS[0];
      if (gf && !gf.opened) { gf.opened = true; gf.openAnim = 0.01; spawnGiftPop(gf, reward); }
      M.toast && M.toast('🎁 ' + (m.name || 'Friend') + ' opened: ' + reward.ico + ' ' + reward.label);
    });
    Coop.onPacketType('nySnow', (m) => {
      if (!state.active) return;
      spawnSnowballMesh(new THREE.Vector3(m.sx || 0, m.sy || 1.5, m.sz || 0), new THREE.Vector3(m.vx || 0, m.vy || 3.4, m.vz || 0), m.id, false);
    });
    Coop.onPacketType('nySnowHit', (m) => {
      if (!state.active) return;
      if (m.tid === Coop.id) applyLocalSnowSplat(m.kx || 0, m.kz || 0, m.name || 'Friend');
      else if (m.tid) applyRemoteSnowSplat(m.tid);
    });
  }

  window.addEventListener('keydown', (e) => {
    if (!state.active || G.state !== 'playing') return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (SC.playing) { if (e.code === 'Escape') skipScene(); return; }
    if (e.code === 'KeyF') throwSnowball();
    else if (e.code === 'KeyE') {
      if (!state.giftOpenedThisVisit && findNearestUnopenedGift()) openGift();
      else throwSnowball();
    }
  });

  // Keep camera cleanly inside the school rooms when walking indoors (Potluck Classroom, Hallway, Snowball Room)
  function updateCamera() {
    if (!state.active || !camera) return;
    if (SC.playing && SC.built) { updateSceneCamera(0.016); return; }
    const inside = (G.x > -15.2 && G.x < 15.2 && G.z > -20.2 && G.z < -1.5);
    if (!inside) return;
    const c = camera.position;
    // Pull camera closer & clamp inside room bounds
    let minX = -14.8, maxX = 14.8;
    if (G.x < -3.3) { minX = -14.8; maxX = -3.7; }
    else if (G.x > 3.3) { minX = 3.7; maxX = 14.8; }
    else { minX = -2.7; maxX = 2.7; }
    const dx = c.x - G.x, dz = c.z - G.z, dist = Math.hypot(dx, dz) || 1;
    if (dist > 4.6) { c.x = G.x + (dx / dist) * 4.6; c.z = G.z + (dz / dist) * 4.6; }
    c.x = Math.max(minX, Math.min(maxX, c.x));
    c.z = Math.max(-19.8, Math.min(-2.1, c.z));
    c.y = Math.min(6.4, Math.max(G.y + 2.0, c.y));
    camera.lookAt(G.x, G.y + 1.5, G.z - 2.5);
  }


  /* ====================================================================== */
  /* NEW YEAR CUTSCENE: potluck dinner -> Zombie sees the snowman army ->     */
  /* ice golem throws a block -> wall breaks -> students flip the table.     */
  /* ====================================================================== */
  const SC = {
    built: false,
    playing: false,
    t: 0,
    done: false,          // aftermath (hole + flipped table) is showing
    autoStarted: false,
    tablePivot: null,
    tablePlat: null,
    foods: [],
    students: [],
    zombie: null,
    wallBricks: [],
    wallWindows: [],
    debris: [],
    thrown: null,
    coverPlat: null,
    coverBox: null,
    flipP: 0,
    foodDropped: false,
    broke: false,
    savedPlayerVisible: true,
    bubble: null,
    bubbleOwner: null,
    ui: null,
    skipBtn: null,
    fade: null,
    camPos: new THREE.Vector3(),
    camLook: new THREE.Vector3(),
    camShot: -1,
    golemYaw0: 0,
    hudTick: 0,
    lastLabel: ''
  };
  const FLOOR = 1.25;
  const TABLE = { x: -9.2, z: -10.8 };
  const HOLE = { x: -9.5, z: -1.5, x0: -11.1, x1: -7.9, y0: 2.55, y1: 5.55 };
  const FLIP_Z = -10.2; // center of flipped table (length along X)
  const SCENE_END = 27.0;

  function solidPlat(x, y, z, w, h, d) {
    const p = { x, y, z, w, h, d, sx: w, sy: h, sz: d, type: 'arena', nyScene: true };
    W.platforms.push(p);
    return p;
  }
  function dropPlat(p) {
    if (!p) return;
    const i = W.platforms.indexOf(p);
    if (i >= 0) W.platforms.splice(i, 1);
  }

  function makeBubble(text) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
    const c = cv.getContext('2d');
    c.fillStyle = '#ffffff';
    c.strokeStyle = '#222222'; c.lineWidth = 8;
    const r = 22, x = 6, y = 6, w = 500, h = 96;
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(280, y + h); c.lineTo(256, 124); c.lineTo(232, y + h);
    c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y);
    c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#111111'; c.font = 'bold 40px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, 256, 54, 480);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthTest: false }));
    sp.scale.set(4.4, 1.1, 1);
    sp.renderOrder = 999;
    return sp;
  }

  function setBubble(owner, text) {
    if (SC.bubble && SC.bubble.parent) SC.bubble.parent.remove(SC.bubble);
    SC.bubble = null; SC.bubbleOwner = null;
    if (!owner || !text || !state.group) return;
    SC.bubble = makeBubble(text);
    state.group.add(SC.bubble);
    SC.bubbleOwner = owner;
  }
  function placeBubble() {
    if (!SC.bubble || !SC.bubbleOwner) return;
    const o = SC.bubbleOwner;
    const tall = o.userData && o.userData.nyTall ? o.userData.nyTall : 2.1;
    SC.bubble.position.set(o.position.x, o.position.y + tall + 0.7, o.position.z);
  }

  function ensureSceneUi() {
    if (SC.ui) return;
    const st = document.createElement('style');
    st.id = 'msp-ny-scene-style';
    st.textContent =
      '#nyLetterTop,#nyLetterBot{position:fixed;left:0;right:0;height:9vh;background:#000;z-index:60;pointer-events:none;}' +
      '#nyLetterTop{top:0;}#nyLetterBot{bottom:0;}' +
      '#nySkip{position:fixed;right:18px;bottom:calc(9vh + 14px);z-index:62;padding:10px 20px;border-radius:14px;border:3px solid #fff;background:linear-gradient(135deg,#b81d24,#e23b3b);color:#fff;font-weight:900;font-size:17px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.45);touch-action:manipulation;}' +
      '#nySceneFade{position:fixed;inset:0;background:#000;z-index:61;pointer-events:none;opacity:0;transition:opacity .18s linear;}' +
      '#nySceneCap{position:fixed;left:50%;top:calc(9vh + 10px);transform:translateX(-50%);z-index:62;color:#fff;font-weight:900;font-size:clamp(14px,2.4vw,22px);text-shadow:2px 2px 0 #000;pointer-events:none;white-space:nowrap;}' +
      '.ar-btn.scene{background:linear-gradient(135deg,#7b3fe4,#b44be0);color:#fff;border-color:#f0dcff;}';
    document.head.appendChild(st);
    const mk = (id) => { const d = document.createElement('div'); d.id = id; document.body.appendChild(d); return d; };
    SC.ui = { top: mk('nyLetterTop'), bot: mk('nyLetterBot'), cap: mk('nySceneCap') };
    SC.fade = mk('nySceneFade');
    SC.skipBtn = document.createElement('button');
    SC.skipBtn.id = 'nySkip'; SC.skipBtn.textContent = 'SKIP ⏭';
    SC.skipBtn.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); skipScene(); });
    SC.skipBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
    SC.skipBtn.addEventListener('touchstart', (e) => { e.stopPropagation(); }, { passive: true });
    document.body.appendChild(SC.skipBtn);
    showSceneUi(false);
  }
  function showSceneUi(on) {
    if (!SC.ui) return;
    for (const el of [SC.ui.top, SC.ui.bot, SC.ui.cap, SC.skipBtn]) el.style.display = on ? '' : 'none';
    if (!on && SC.fade) SC.fade.style.opacity = '0';
  }

  function poseSit(s) {
    const p = s.mesh.userData.parts;
    if (p && p.legs) for (const l of p.legs) l.rotation.x = -Math.PI / 2;
    if (p && p.arms) for (const a of p.arms) a.rotation.x = -0.9;
    s.mesh.position.y = FLOOR + (s.slime ? 0.2 : -0.22);
    s.sitting = true;
  }
  function poseStand(s) {
    const p = s.mesh.userData.parts;
    if (p && p.legs) for (const l of p.legs) l.rotation.x = 0;
    if (p && p.arms) for (const a of p.arms) a.rotation.x = 0;
    s.mesh.position.y = FLOOR;
    s.sitting = false;
  }

  function buildSceneActors(g) {
    // Students in Santa hats sitting at the long potluck table
    const defs = [
      ['Creeper', -1, TABLE.z - 3.2], ['Skeleton', -1, TABLE.z - 1.1], ['Slime', -1, TABLE.z + 1.0], ['Enderman', -1, TABLE.z + 3.1],
      ['Zombie', 1, TABLE.z + 3.1], ['Wither Skeleton', 1, TABLE.z + 1.0], ['Zombie Pigman', 1, TABLE.z - 1.1], ['Herobrine', 1, TABLE.z - 3.2]
    ];
    SC.students = [];
    for (const [name, side, z] of defs) {
      let mesh = null;
      try { mesh = M.makeCharacterWithSkin ? M.makeCharacterWithSkin(name, 'newyear') : M.makeCharacter(name); } catch (e) { mesh = null; }
      if (!mesh) continue;
      const s = { name, side, mesh, seatX: TABLE.x + side * 1.85, seatZ: z, slime: name === 'Slime', sitting: true };
      mesh.position.set(s.seatX, FLOOR, z);
      mesh.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      mesh.userData.nyTall = name === 'Enderman' ? 2.9 : 1.9;
      g.add(mesh);
      poseSit(s);
      SC.students.push(s);
      if (name === 'Zombie') SC.zombie = s;
    }
  }

  function buildBreakableWall(g, brickMat) {
    // Front classroom wall rebuilt as pieces around a hole that is filled with breakable bricks.
    SC.wallBricks = []; SC.wallWindows = [];
    const cols = 4, rows = 4;
    const bw = (HOLE.x1 - HOLE.x0) / cols, bh = (HOLE.y1 - HOLE.y0) / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const m = new THREE.Mesh(BOX, brickMat);
      m.scale.set(bw * 0.98, bh * 0.98, 0.7);
      m.position.set(HOLE.x0 + bw * (i + 0.5), HOLE.y0 + bh * (j + 0.5), HOLE.z);
      g.add(m);
      SC.wallBricks.push(m);
    }
    SC.holePlat = solidPlat(HOLE.x, 1.2, HOLE.z, HOLE.x1 - HOLE.x0, 6.2, 0.7);
    // Window on the INSIDE face of the breakable wall, so the Zombie really looks out a window
    // (the outside window panes sit behind these bricks and cannot be seen from the classroom).
    const glassIn = mat(0x9fd8ff, { transparent: true, opacity: 0.55 });
    const frameIn = mat(0xf5f7fa);
    const wz = HOLE.z - 0.36 - 0.05;
    const wy = 3.2; // same height as the outside front windows
    const pane = new THREE.Mesh(BOX, glassIn); pane.scale.set(2.6, 2.3, 0.06); pane.position.set(HOLE.x, wy, wz); g.add(pane);
    const bars = [
      [HOLE.x, wy, 0.1, 2.3],
      [HOLE.x, wy, 2.6, 0.1],
      [HOLE.x, wy + 1.15, 2.8, 0.14],
      [HOLE.x, wy - 1.15, 2.8, 0.14],
      [HOLE.x - 1.33, wy, 0.14, 2.44],
      [HOLE.x + 1.33, wy, 0.14, 2.44]
    ];
    SC.wallWindows.push(pane);
    for (const [bx, by, bw, bh] of bars) {
      const m = new THREE.Mesh(BOX, frameIn); m.scale.set(bw, bh, 0.08); m.position.set(bx, by, wz - 0.03); g.add(m);
      SC.wallWindows.push(m);
    }
  }

  function buildSceneProps(g) {
    // Big ice/snow block that the golem throws
    const ice = new THREE.MeshLambertMaterial({ color: 0xcfeeff });
    const blk = new THREE.Group();
    const core = new THREE.Mesh(BOX, ice); core.scale.set(1.7, 1.5, 1.7); blk.add(core);
    const cap = new THREE.Mesh(BOX, mat(0xf6fcff)); cap.scale.set(1.76, 0.3, 1.76); cap.position.y = 0.65; blk.add(cap);
    blk.visible = false;
    g.add(blk);
    SC.thrown = blk;
    SC.debris = [];
  }

  function resetSceneWorld() {
    // Table upright with food
    if (SC.tablePivot) {
      SC.tablePivot.rotation.set(0, 0, 0);
      SC.tablePivot.position.set(TABLE.x, FLOOR, TABLE.z);
    }
    for (const f of SC.foods) {
      if (f.mesh.parent !== SC.tablePivot) SC.tablePivot.add(f.mesh);
      f.mesh.position.copy(f.pos); f.mesh.rotation.set(0, 0, 0);
      f.mesh.visible = true;
      f.falling = false;
    }
    SC.flipP = 0; SC.foodDropped = false;
    if (!SC.tablePlat && SC.tablePivot) SC.tablePlat = solidPlat(TABLE.x, FLOOR, TABLE.z, 2.3, 0.88, 9.2);
    dropPlat(SC.coverPlat); SC.coverPlat = null;
    // Wall intact
    for (const b of SC.wallBricks) { b.visible = true; b.rotation.set(0, 0, 0); }
    for (const d of SC.debris) if (d.mesh.parent) d.mesh.parent.remove(d.mesh);
    SC.debris = [];
    for (const w of SC.wallWindows) w.visible = true;
    if (SC.holePlat) SC.holePlat.taken = false;
    SC.broke = false;
    if (SC.thrown) SC.thrown.visible = false;
    // Students seated
    for (const s of SC.students) {
      s.mesh.position.set(s.seatX, FLOOR, s.seatZ);
      s.mesh.rotation.set(0, s.side < 0 ? Math.PI / 2 : -Math.PI / 2, 0);
      poseSit(s);
    }
    // Golem
    if (state.iceGolem) {
      const ig = state.iceGolem;
      ig.mesh.rotation.y = SC.golemYaw0;
      ig.lArm.rotation.x = 0; ig.rArm.rotation.x = 0;
    }
    setBubble(null);
    SC.done = false;
  }

  function applyAftermath() {
    // Wall broken
    for (const b of SC.wallBricks) b.visible = false;
    for (const w of SC.wallWindows) w.visible = false;
    if (SC.holePlat) SC.holePlat.taken = true;
    SC.broke = true;
    if (SC.thrown) SC.thrown.visible = false;
    // Table flipped on its side, length along X, tabletop facing the hole (+z)
    setFlip(1);
    dropFood();
    for (const f of SC.foods) { f.mesh.position.y = FLOOR + 0.03; f.falling = false; }
    settleFood();
    // Students hidden behind the flipped table (far side from the hole)
    SC.students.forEach((s, i) => {
      poseStand(s);
      const x = TABLE.x - 3.6 + i * 1.05;
      s.mesh.position.set(x, FLOOR - 0.35, FLIP_Z - 1.75 - (i % 2) * 0.3);
      s.mesh.rotation.set(0, 0, 0);
      const p = s.mesh.userData.parts;
      if (p && p.legs) for (const l of p.legs) l.rotation.x = -0.9;
      s.mesh.position.y = FLOOR - 0.3;
    });
    if (SC.zombie) { SC.zombie.mesh.position.set(TABLE.x + 0.4, FLOOR - 0.3, FLIP_Z - 1.8); }
    setBubble(null);
    SC.done = true;
  }

  function setFlip(p) {
    SC.flipP = p;
    const tp = SC.tablePivot;
    if (!tp) return;
    const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    // Turn the long side (local Z) onto world X, then tip the tabletop to face the hole (+Z).
    // Interpolate with a quaternion so the table does not stand up on its end.
    if (!SC.flipQ) {
      const m = new THREE.Matrix4().makeBasis(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(1, 0, 0)
      );
      SC.flipQ = new THREE.Quaternion().setFromRotationMatrix(m);
    }
    tp.quaternion.identity();
    tp.quaternion.slerp(SC.flipQ, e);
    // position: slide a bit toward the room middle and lift so it rests on its side
    tp.position.set(TABLE.x, FLOOR, TABLE.z + (FLIP_Z - TABLE.z) * e);
    tp.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(tp);
    if (isFinite(bb.min.y)) tp.position.y += (FLOOR - bb.min.y) * e;
    if (p >= 0.999) {
      dropPlat(SC.tablePlat); SC.tablePlat = null;
      if (!SC.coverPlat) SC.coverPlat = solidPlat(TABLE.x, FLOOR, FLIP_Z, 9.4, 2.4, 1.05);
    }
  }

  function dropFood() {
    if (SC.foodDropped || !state.group) return;
    SC.foodDropped = true;
    for (const f of SC.foods) {
      state.group.attach(f.mesh);
      f.falling = true;
      f.vy = 1.5;
      f.vx = (Math.random() - 0.5) * 2.2;
      f.vz = -1.2 - Math.random() * 1.8;
      f.spin = (Math.random() - 0.5) * 6;
    }
  }
  function settleFood() {
    for (const f of SC.foods) {
      // keep fallen food on the far side of the flipped table
      if (f.mesh.position.z > FLIP_Z - 1.2) f.mesh.position.z = FLIP_Z - 1.4 - Math.random() * 1.2;
      f.mesh.rotation.x = 0; f.mesh.rotation.z = 0;
    }
  }

  function breakWall() {
    if (SC.broke) return;
    SC.broke = true;
    for (const w of SC.wallWindows) w.visible = false;
    if (SC.holePlat) SC.holePlat.taken = true;
    for (const b of SC.wallBricks) {
      b.visible = false;
      const d = b.clone();
      d.visible = true;
      state.group.add(d);
      SC.debris.push({ mesh: d, vx: (Math.random() - 0.5) * 4, vy: 2 + Math.random() * 4, vz: 3 + Math.random() * 5, rx: (Math.random() - 0.5) * 8, ry: (Math.random() - 0.5) * 8, life: 3.2 });
      // some pieces fly into the room
      if (Math.random() < 0.35) SC.debris[SC.debris.length - 1].vz = -(2 + Math.random() * 3);
    }
    if (SC.thrown) SC.thrown.visible = false;
    if (M.spawnBurst) M.spawnBurst(HOLE.x, 4.0, HOLE.z, 0xb5654a, 40, 9);
    try { M.AudioSys && M.AudioSys.sfx('bounce'); } catch (e) {}
  }

  function startScene() {
    if (!state.active || !SC.built) return;
    ensureSceneUi();
    resetSceneWorld();
    SC.playing = true;
    SC.t = 0;
    SC.camShot = -1;
    SC.autoStarted = true;
    SC.savedPlayerVisible = playerRoot ? playerRoot.visible : true;
    if (playerRoot) playerRoot.visible = false;
    suggestEl.classList.add('hidden');
    showSceneUi(true);
    if (G.keys) G.keys.clear();
  }

  function endScene() {
    if (!SC.playing) return;
    SC.playing = false;
    applyAftermath();
    showSceneUi(false);
    if (playerRoot) playerRoot.visible = SC.savedPlayerVisible;
    // Put the player inside the classroom, behind the flipped table, ready for the snowball fight
    G.x = TABLE.x; G.z = FLIP_Z - 3.6; G.y = FLOOR + 0.02; G.vy = 0; G.vx = 0; G.vz = 0; G.facing = 0;
    if (G.keys) G.keys.clear();
    SC.lastLabel = '';
    M.toast && M.toast('❄️ The table is your cover! Throw snowballs!');
  }
  function skipScene() { endScene(); }

  function lerp(a, b, k) { return a + (b - a) * k; }
  function smooth(k) { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }

  function shotFor(t) {
    if (t < 5.0) return 0;
    if (t < 10.5) return 1;
    if (t < 15.0) return 2;
    if (t < 18.5) return 3;
    return 4;
  }

  function updateSceneCamera(dt) {
    const t = SC.t;
    const shot = shotFor(t);
    let px, py, pz, lx, ly, lz;
    if (shot === 0) {
      // Eating: slow glide along the long table
      const k = t / 5.0;
      px = lerp(-7.0, -11.4, k); py = 3.9; pz = lerp(-4.3, -5.2, k);
      lx = TABLE.x; ly = 2.1; lz = TABLE.z + 0.3;
    } else if (shot === 1) {
      // Zombie at the window
      px = -11.6; py = 3.3; pz = -6.6;
      lx = -9.3; ly = 3.0; lz = -1.6;
    } else if (shot === 2) {
      // Ice golem and the snowman army outside
      const k = (t - 10.5) / 4.5;
      px = lerp(4.5, 6.5, k); py = lerp(4.2, 5.0, k); pz = lerp(21.5, 20.0, k);
      lx = 12.5; ly = 3.2; lz = 10.5;
    } else if (shot === 3) {
      // Wall breaking, seen from inside
      px = -9.3; py = 3.6; pz = -8.6;
      lx = HOLE.x; ly = 4.0; lz = HOLE.z;
      if (SC.broke) { const sh = Math.max(0, 1 - (t - 15.6) * 1.2); px += (Math.random() - 0.5) * 0.25 * sh; py += (Math.random() - 0.5) * 0.25 * sh; }
    } else {
      // Students flip the table and hide behind it
      const k = Math.min(1, (t - 18.5) / 8.5);
      px = lerp(-13.6, -12.6, k); py = lerp(4.6, 4.0, k); pz = lerp(-17.8, -17.0, k);
      lx = -9.2; ly = 2.2; lz = -8.5;
    }
    if (shot !== SC.camShot) {
      SC.camShot = shot;
      SC.camPos.set(px, py, pz);
      SC.camLook.set(lx, ly, lz);
      if (SC.fade) { SC.fade.style.opacity = '1'; setTimeout(() => { if (SC.fade) SC.fade.style.opacity = '0'; }, 120); }
    } else {
      const a = Math.min(1, dt * 6);
      SC.camPos.lerp(new THREE.Vector3(px, py, pz), a);
      SC.camLook.lerp(new THREE.Vector3(lx, ly, lz), a);
    }
    camera.position.copy(SC.camPos);
    camera.lookAt(SC.camLook);
    // The renderer updates the camera matrix BEFORE scene.onBeforeRender, so refresh it here.
    camera.updateMatrixWorld(true);
    const caps = ['🎄 New Year potluck party!', '🧟 Zombie looks out the window...', '🧊 The Ice Golem and the snowman army!', '💥 The wall breaks!', '🛡️ Hide behind the table!'];
    if (SC.ui && SC.ui.cap.textContent !== caps[shot]) SC.ui.cap.textContent = caps[shot];
  }

  function moveStudent(s, tx, tz, dt, speed) {
    const dx = tx - s.mesh.position.x, dz = tz - s.mesh.position.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.05) return true;
    const step = Math.min(d, speed * dt);
    s.mesh.position.x += dx / d * step;
    s.mesh.position.z += dz / d * step;
    s.mesh.rotation.y = Math.atan2(dx, dz);
    const p = s.mesh.userData.parts;
    if (p && p.legs) p.legs.forEach((l, i) => { l.rotation.x = Math.sin(SC.t * 11 + i * Math.PI) * 0.6; });
    return false;
  }

  function updateScene(dt) {
    SC.t += dt;
    const t = SC.t;
    // Freeze the player
    if (G.keys) G.keys.clear();
    G.vx = 0; G.vz = 0; G.joyX = 0; G.joyY = 0;

    const eat = Math.sin(t * 7);
    // 1) Eating
    if (t < 5.0) {
      for (const s of SC.students) {
        const p = s.mesh.userData.parts;
        if (p && p.arms) for (const a of p.arms) a.rotation.x = -0.9 + eat * 0.25;
      }
    }
    // 2) Zombie walks to the window, looks out, warns everyone
    const zb = SC.zombie;
    if (zb) {
      if (t >= 5.0 && t < 7.2) {
        if (zb.sitting) poseStand(zb);
        moveStudent(zb, HOLE.x, -3.3, dt, 2.6);
      }
      if (t >= 7.2 && t < 10.5) {
        zb.mesh.rotation.y = 0; // looking out the window (+z)
        const p = zb.mesh.userData.parts;
        if (p && p.legs) for (const l of p.legs) l.rotation.x = 0;
        if (t >= 8.6 && SC.bubbleOwner !== zb.mesh) setBubble(zb.mesh, 'Look! The snowman army!');
      }
      if (t >= 10.5 && t < 11.6) {
        // turns around to warn everyone
        zb.mesh.rotation.y = Math.PI;
        if (SC.bubbleOwner === zb.mesh && SC.bubble && SC.bubble.userData.txt !== 'warn') { setBubble(zb.mesh, 'Guys! Hide!'); SC.bubble.userData.txt = 'warn'; }
      }
    }
    if (t >= 11.6 && SC.bubbleOwner && t < 15.4) setBubble(null);

    // 3) Golem picks up a big ice block and throws it
    const ig = state.iceGolem;
    if (ig && t >= 10.5) {
      const faceYaw = Math.atan2(HOLE.x - ig.x, HOLE.z - ig.z);
      ig.mesh.rotation.y = faceYaw;
      const gx = ig.x, gz = ig.z;
      const fx = Math.sin(faceYaw), fz = Math.cos(faceYaw);
      if (t < 12.0) {
        // block on the ground in front of the golem
        SC.thrown.visible = true;
        SC.thrown.position.set(gx + fx * 3.2, 0.75, gz + fz * 3.2);
        const k = smooth((t - 10.5) / 1.5);
        ig.lArm.rotation.x = -0.9 * k; ig.rArm.rotation.x = -0.9 * k;
      } else if (t < 13.2) {
        const k = smooth((t - 12.0) / 1.2);
        ig.lArm.rotation.x = lerp(-0.9, -2.7, k); ig.rArm.rotation.x = lerp(-0.9, -2.7, k);
        SC.thrown.visible = true;
        SC.thrown.position.set(gx + fx * lerp(3.2, 1.2, k), lerp(0.75, 7.4, k), gz + fz * lerp(3.2, 1.2, k));
      } else if (t < 15.6) {
        const k = smooth((t - 13.2) / 0.6);
        ig.lArm.rotation.x = lerp(-2.7, -1.3, k); ig.rArm.rotation.x = lerp(-2.7, -1.3, k);
        const f = Math.min(1, (t - 13.2) / 2.4);
        const sx = gx + fx * 1.2, sz = gz + fz * 1.2;
        SC.thrown.visible = true;
        SC.thrown.position.set(lerp(sx, HOLE.x, f), lerp(7.4, 4.0, f) + Math.sin(f * Math.PI) * 3.0, lerp(sz, HOLE.z + 0.2, f));
        SC.thrown.rotation.x += dt * 5; SC.thrown.rotation.z += dt * 3;
      }
    }
    // 4) Wall breaks
    if (t >= 15.6) breakWall();

    // 5) Students stand up, flip the table, hide behind it
    if (t >= 18.5) {
      const k = Math.min(1, (t - 19.2) / 2.2);
      if (t >= 19.2) setFlip(k);
      if (k > 0.25) dropFood();
      SC.students.forEach((s, i) => {
        if (s.sitting) poseStand(s);
        const hx = TABLE.x - 3.6 + i * 1.05;
        const hz = FLIP_Z - 1.75 - (i % 2) * 0.3;
        if (t < 19.4) {
          // stand up beside the chair
          s.mesh.position.y = FLOOR;
        } else if (t < 21.6) {
          // push the table: stand on the near side
          moveStudent(s, s.seatX + s.side * 0.2, s.seatZ, dt, 1.0);
        } else {
          const arrived = moveStudent(s, hx, hz, dt, 4.0);
          if (arrived) {
            s.mesh.rotation.y = 0;
            const p = s.mesh.userData.parts;
            if (p && p.legs) for (const l of p.legs) l.rotation.x = -0.9;
            s.mesh.position.y = FLOOR - 0.3;
          }
        }
      });
    } else if (t >= 16.4 && t < 18.5) {
      // scared: stand up
      for (const s of SC.students) if (s.sitting) { poseStand(s); }
    }

    if (t >= SCENE_END) endScene();
  }

  function updateDebrisAndFood(dt) {
    for (let i = SC.debris.length - 1; i >= 0; i--) {
      const d = SC.debris[i];
      d.life -= dt;
      d.vy -= 14 * dt;
      d.mesh.position.x += d.vx * dt; d.mesh.position.y += d.vy * dt; d.mesh.position.z += d.vz * dt;
      d.mesh.rotation.x += d.rx * dt; d.mesh.rotation.y += d.ry * dt;
      if (d.mesh.position.y < 0.25 && d.vz > 0) { d.mesh.position.y = 0.25; d.vy = 0; d.vx *= 0.8; d.vz *= 0.8; }
      if (d.mesh.position.y < FLOOR + 0.2 && d.vz <= 0) { d.mesh.position.y = FLOOR + 0.2; d.vy = 0; d.vx = 0; d.vz = 0; }
      if (d.life <= 0) { if (d.mesh.parent) d.mesh.parent.remove(d.mesh); SC.debris.splice(i, 1); }
    }
    for (const f of SC.foods) {
      if (!f.falling) continue;
      f.vy -= 16 * dt;
      f.mesh.position.x += f.vx * dt; f.mesh.position.y += f.vy * dt; f.mesh.position.z += f.vz * dt;
      f.mesh.rotation.z += f.spin * dt;
      if (f.mesh.position.y <= FLOOR + 0.03) {
        f.mesh.position.y = FLOOR + 0.03; f.falling = false;
        f.mesh.rotation.x = 0; f.mesh.rotation.z = (Math.random() - 0.5) * 0.6;
      }
    }
    placeBubble();
  }

  function coverPlayerAndSnowballs() {
    if (!SC.done) return;
    // Flipped table blocks the player (cover)
    const hx = 4.7 + 0.35, hz = 0.55 + 0.35;
    const dx = G.x - TABLE.x, dz = G.z - FLIP_Z;
    if (Math.abs(dx) < hx && Math.abs(dz) < hz && G.y < FLOOR + 2.3) {
      if (hx - Math.abs(dx) < hz - Math.abs(dz)) G.x = TABLE.x + Math.sign(dx || 1) * hx;
      else G.z = FLIP_Z + Math.sign(dz || -1) * hz;
    }
  }

  function snowballHitsCover(pos) {
    if (!SC.done) return false;
    return Math.abs(pos.x - TABLE.x) < 4.8 && Math.abs(pos.z - FLIP_Z) < 0.75 && pos.y < FLOOR + 2.45 && pos.y > FLOOR - 0.2;
  }

  // Public-ish helpers for tests
  function sceneInfo() {
    return { playing: SC.playing, t: SC.t, done: SC.done, flip: SC.flipP, broke: SC.broke, students: SC.students.length, built: SC.built };
  }

  return { state, build, unmount, update, updateCamera, renderHudActions, openGift, throwSnowball, toggleNewYearSkin, applyLocalSnowSplat, startScene, skipScene, sceneInfo, scene: SC };
}
