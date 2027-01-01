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
  c.lineWidth = 18; c.strokeStyle = '#ffffff'; c.strokeText('2027', 256, 136);
  c.fillStyle = '#d91e24'; c.fillText('2027', 256, 136);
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
  c.fillText('*2027*', 256, 136);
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
      '#nyHudPill.hidden{display:none;}@media(max-height:460px){#nyHudPill{top:48px;left:12px;right:auto;padding:3px 8px;font-size:11px;}}' +
      '#nyHudPill button{background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.35);color:#fff;border-radius:8px;padding:3px 8px;font-weight:800;font-size:12px;cursor:pointer;}' +
      '#nySuggest{position:fixed;top:98px;left:50%;transform:translateX(-50%);z-index:27;display:flex;align-items:center;gap:8px;padding:7px 14px;border-radius:14px;background:linear-gradient(135deg,#b81d24,#d93636);border:2px solid #fff;color:#fff;font-weight:800;font-size:13px;box-shadow:0 6px 18px rgba(0,0,0,.4);}' +
      '#nySuggest.hidden{display:none;}' +
      '#nySuggest button{background:#fff;color:#b81d24;border:none;border-radius:8px;padding:4px 10px;font-weight:900;font-size:12px;cursor:pointer;}' +
      '#nySuggest .ny-dismiss{background:rgba(0,0,0,.25);color:#fff;padding:4px 7px;}' +
      '#nySnowOverlay{position:fixed;inset:0;pointer-events:none;z-index:25;opacity:0;transition:opacity .25s ease;background:radial-gradient(circle at 22% 28%, rgba(255,255,255,.78) 0 38px, transparent 58px),radial-gradient(circle at 76% 24%, rgba(235,248,255,.75) 0 44px, transparent 66px),radial-gradient(circle at 66% 72%, rgba(255,255,255,.72) 0 36px, transparent 58px),radial-gradient(circle at 30% 78%, rgba(230,245,255,.68) 0 32px, transparent 54px),radial-gradient(circle at center, transparent 48%, rgba(215,240,255,.45) 100%);}' +
      '#nySnowOverlay.show{opacity:1;}' +
      '.ar-btn.snow{background:linear-gradient(135deg,#4fc3f7,#1976d2);color:#fff;border-color:#d8f6ff;}' +
      '.ar-btn.gift{background:linear-gradient(135deg,#e53935,#ffb300);color:#fff;border-color:#fff3b0;}' +
      '.ar-btn.santa{background:linear-gradient(135deg,#d32f2f,#b71c1c);color:#fff;border-color:#ffffff;}' +
      '.ar-btn.boss{background:linear-gradient(135deg,#0288d1,#26c6da);color:#fff;border-color:#e0f7fa;}' +
      '#nyBossHud{position:fixed;top:46px;left:50%;transform:translateX(-50%);z-index:29;display:flex;flex-direction:column;align-items:center;gap:4px;pointer-events:none;width:min(310px,74vw);}' +
      '#nyBossHud.hidden{display:none!important;}' +
      '.nyb-wrap{width:100%;background:rgba(10,24,42,.86);border:2px solid #7ce6ff;border-radius:10px;padding:4px 9px;box-shadow:0 5px 16px rgba(0,0,0,.42);}' +
      '.nyb-wrap.player{border-color:#ff5b6e;width:76%;}' +
      '.nyb-head{display:flex;justify-content:space-between;font-size:10px;font-weight:900;color:#fff;letter-spacing:.3px;margin-bottom:3px;}' +
      '.nyb-track{width:100%;height:8px;border-radius:6px;background:rgba(255,255,255,.15);overflow:hidden;}' +
      '.nyb-fill{height:100%;width:100%;border-radius:6px;transition:width .16s ease;background:linear-gradient(90deg,#29b6f6,#80deea,#e0f7fa);}' +
      '.nyb-fill.player{background:linear-gradient(90deg,#ff3b5c,#ff7a8f);}' +
      '#nyBossSub{padding:2px 10px;border-radius:999px;font-size:10px;font-weight:900;color:#e0f7fa;background:rgba(8,36,64,.88);border:1.5px solid #7ce6ff;}' +
      '#nyBossSub.hacked{color:#041f0b;background:linear-gradient(90deg,#39ff5a,#9affaa);border-color:#d8ffe0;}' +
      '#nyBossBanner{position:fixed;bottom:76px;left:50%;transform:translateX(-50%);z-index:34;background:rgba(10,26,46,.93);color:#9be8ff;border:2px solid #7ce6ff;padding:8px 16px;border-radius:12px;font-weight:900;font-size:14px;text-align:center;box-shadow:0 10px 28px rgba(0,0,0,.5);pointer-events:none;max-width:86vw;}' +
      '#nyBossBanner.hidden{display:none!important;}' +
      '#btnNyAttack{position:fixed;right:calc(env(safe-area-inset-right) + 124px);bottom:calc(env(safe-area-inset-bottom) + 132px);z-index:32;min-width:104px;height:54px;padding:0 16px;border-radius:16px;border:3px solid #b3f0ff;font-size:15px;font-weight:900;color:#fff;cursor:pointer;background:linear-gradient(135deg,#0277bd,#00bcd4);box-shadow:0 0 18px rgba(0,188,212,.72),0 5px 16px rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;gap:6px;user-select:none;touch-action:manipulation;}' +
      '#btnNyAttack:active{transform:scale(.93);}' +
      '#btnNyAttack.hidden{display:none!important;}' +
      '.ny-dmg-pop{position:fixed;z-index:33;pointer-events:none;font-weight:900;font-size:17px;color:#9be8ff;text-shadow:0 2px 6px rgba(0,0,0,.9);white-space:nowrap;animation:nyPop .85s ease-out forwards;}' +
      '.ny-dmg-pop.crit{font-size:21px;color:#ff9e3d;text-shadow:0 0 12px rgba(255,110,0,.95),0 2px 6px #000;}' +
      '@keyframes nyPop{0%{opacity:1;transform:translate(-50%,-50%) scale(.9);}100%{opacity:0;transform:translate(-50%,-150%) scale(1.25);}}' +
      '@media(max-height:460px){#nyBossHud{top:38px;width:min(280px,56vw);}#btnNyAttack{right:calc(env(safe-area-inset-right) + 14px);bottom:calc(env(safe-area-inset-bottom) + 148px);height:48px;min-width:96px;font-size:14px;}#nyBossBanner{bottom:64px;font-size:12px;padding:6px 12px;}}';
    document.head.appendChild(st);
  }

  let hudPillEl = document.getElementById('nyHudPill');
  if (!hudPillEl) { hudPillEl = document.createElement('div'); hudPillEl.id = 'nyHudPill'; hudPillEl.className = 'hidden'; document.body.appendChild(hudPillEl); }
  let suggestEl = document.getElementById('nySuggest');
  if (!suggestEl) { suggestEl = document.createElement('div'); suggestEl.id = 'nySuggest'; suggestEl.className = 'hidden'; document.body.appendChild(suggestEl); }
  let snowOverlayEl = document.getElementById('nySnowOverlay');
  if (!snowOverlayEl) { snowOverlayEl = document.createElement('div'); snowOverlayEl.id = 'nySnowOverlay'; document.body.appendChild(snowOverlayEl); }
  let bossHudEl = document.getElementById('nyBossHud');
  if (!bossHudEl) {
    bossHudEl = document.createElement('div');
    bossHudEl.id = 'nyBossHud';
    bossHudEl.className = 'hidden';
    bossHudEl.innerHTML =
      '<div class="nyb-wrap"><div class="nyb-head"><span>🧊 ICE GOLEM</span><span id="nyBossHpTxt">260 / 260</span></div><div class="nyb-track"><div class="nyb-fill" id="nyBossHpFill"></div></div></div>' +
      '<div class="nyb-wrap player" id="nyPlayerBarWrap"><div class="nyb-head"><span id="nyPlayerLbl">❤️ YOUR HP</span><span id="nyPlayerHpTxt">2 / 2</span></div><div class="nyb-track"><div class="nyb-fill player" id="nyPlayerHpFill"></div></div></div>' +
      '<div id="nyBossSub">🔥 Weak to Fire! • Snowballs, ⚔️ ATTACK & powers!</div>';
    document.body.appendChild(bossHudEl);
  }
  const nyBossHpTxt = bossHudEl.querySelector('#nyBossHpTxt');
  const nyBossHpFill = bossHudEl.querySelector('#nyBossHpFill');
  const nyPlayerLbl = bossHudEl.querySelector('#nyPlayerLbl');
  const nyPlayerHpTxt = bossHudEl.querySelector('#nyPlayerHpTxt');
  const nyPlayerHpFill = bossHudEl.querySelector('#nyPlayerHpFill');
  const nyBossSub = bossHudEl.querySelector('#nyBossSub');

  let bossBannerEl = document.getElementById('nyBossBanner');
  if (!bossBannerEl) {
    bossBannerEl = document.createElement('div');
    bossBannerEl.id = 'nyBossBanner';
    bossBannerEl.className = 'hidden';
    document.body.appendChild(bossBannerEl);
  }
  let btnNyAttack = document.getElementById('btnNyAttack');
  if (!btnNyAttack) {
    btnNyAttack = document.createElement('button');
    btnNyAttack.id = 'btnNyAttack';
    btnNyAttack.type = 'button';
    btnNyAttack.className = 'hidden';
    btnNyAttack.textContent = '⚔️ ATTACK';
    document.body.appendChild(btnNyAttack);
  }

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
    const smObj = { id: opts.id || (++BOSS.nextSnowmanId), mesh: sm, x: sx, y: 0, z: sz, homeX: sx, homeZ: sz, radius: 1.0, wobble: 0, baseYaw: yaw, hp: 3, maxHp: 3, alive: true, shootCd: 1.6 + Math.random() * 2.4, isWave: !!opts.isWave };
    state.snowmen.push(smObj);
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

    // Solid collider for golem base (disabled while walking in boss fight)
    const plat = { x: gx, y: 5.5, z: gz, w: 3.6, h: 5.5, d: 2.6, sx: 3.6, sy: 5.5, sz: 2.6, type: 'arena', taken: false };
    W.platforms.push(plat);
    g.add(root);
    // Melted water puddle + floating ice cubes (hidden until Ice Golem melts on victory!)
    const puddle = new THREE.Group();
    const pDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 4.1, 0.08, 22),
      new THREE.MeshLambertMaterial({ color: 0x3bc8ff, emissive: 0x0b4b6b, transparent: true, opacity: 0.78 })
    );
    pDisc.position.y = 0.04;
    puddle.add(pDisc);
    const pRing = new THREE.Mesh(
      new THREE.RingGeometry(3.6, 4.2, 22),
      new THREE.MeshBasicMaterial({ color: 0xb8f3ff, transparent: true, opacity: 0.6, side: THREE.DoubleSide })
    );
    pRing.rotation.x = -Math.PI / 2;
    pRing.position.y = 0.06;
    puddle.add(pRing);
    const cubeMat = new THREE.MeshLambertMaterial({ color: 0xd8f6ff, transparent: true, opacity: 0.85 });
    for (let k = 0; k < 5; k++) {
      const ang = (k / 5) * Math.PI * 2 + 0.4;
      const cube = new THREE.Mesh(BOX, cubeMat);
      cube.scale.set(0.55, 0.32, 0.55);
      cube.position.set(Math.cos(ang) * (1.2 + (k % 2) * 1.1), 0.16, Math.sin(ang) * (1.2 + (k % 2) * 1.1));
      cube.rotation.y = k * 0.9;
      puddle.add(cube);
    }
    puddle.position.set(gx, 0.01, gz);
    puddle.scale.set(0.1, 1, 0.1);
    puddle.visible = false;
    g.add(puddle);
    state.iceGolem = { mesh: root, headGrp, lArm, rArm, x: gx, z: gz, homeX: gx, homeZ: gz, radius: 2.6, hits: 0, wobble: 0, baseYaw: yaw, plat, hitMaterials: [stone, stoneBlue, stoneDark], puddle };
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

    // Wooden chairs along both sides of the banquet table (free seats for the players)
    SC.chairs = [];
    for (let chz = cz - 3.2; chz <= cz + 3.2; chz += 2.1) {
      for (const side of [-1, 1]) {
        const chx = cx + side * 1.85;
        addBox(parent, chx, floorY, chz, 0.72, 0.48, 0.72, darkWood, true);
        addBox(parent, chx + side * 0.32, floorY + 0.48, chz, 0.1, 0.78, 0.72, wood);
        SC.chairs.push({ x: chx, z: chz, side, top: floorY + 0.48 });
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
    standUp();
    if (SIT.btn) SIT.btn.classList.add('hidden');
    showBanner(false);
    SC.sceneSit = false;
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
    bossHudEl.classList.add('hidden');
    bossBannerEl.classList.add('hidden');
    btnNyAttack.classList.add('hidden');
    clearBossFx();
    BOSS.phase = 'idle';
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
    if ((window.__mspAfk && window.__mspAfk.active) || (window.__mspImmortal && window.__mspImmortal.active)) return;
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
    if (BOSS.phase === 'idle' || BOSS.phase === 'defeated') {
      html += '<button class="ar-btn boss" id="btnNyFight">' + (BOSS.phase === 'defeated' ? '🧊 FIGHT AGAIN' : '🧊 FIGHT ICE GOLEM') + '</button>';
    }
    html += '<button class="ar-btn scene" id="btnNyScene">' + (SC.done ? '🔁 REPLAY SCENE' : '🎬 SCENE') + '</button>';
    actionsEl.innerHTML = html;
    actionsEl.classList.remove('hidden');
    const gb = document.getElementById('btnNyGift'); if (gb) gb.onclick = (e) => { e.stopPropagation(); openGift(); };
    const sb = document.getElementById('btnNySnowball'); if (sb) sb.onclick = (e) => { e.stopPropagation(); throwSnowball(); };
    const stb = document.getElementById('btnNySanta'); if (stb) stb.onclick = (e) => { e.stopPropagation(); toggleNewYearSkin(); };
    const scb = document.getElementById('btnNyScene'); if (scb) scb.onclick = (e) => { e.stopPropagation(); startScene(); };
    const fb = document.getElementById('btnNyFight'); if (fb) fb.onclick = (e) => { e.stopPropagation(); if (BOSS.phase === 'defeated') resetGolemFight(true); startGolemFight(true); };
    return true;
  }

  function update(dt, now) {
    if (!state.active) return;
    window.__nyDbg = { built: SC.built, playing: SC.playing, t: SC.t, active: state.active };
    if (SC.built) {
      updateSit(dt);
      if (SC.playing) updateScene(Math.min(dt, 0.1));
      else {
        // No auto-start any more: players walk around and sit on the free chairs first;
        // the scene starts with the SCENE / REPLAY SCENE button.
        if (false && !SC.autoStarted && !SC.done && G.state === 'playing' && G.x < -3.5 && G.x > -15.2 && G.z < -1.8 && G.z > -20 && Math.hypot(G.x - TABLE.x, G.z - TABLE.z) < 4.2) startScene();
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
    if (state.iceGolem && BOSS.phase === 'idle') {
      const ig = state.iceGolem;
      ig.lArm.rotation.x = Math.sin(t * 1.6) * 0.14;
      ig.rArm.rotation.x = -Math.sin(t * 1.6) * 0.14;
      if (ig.wobble > 0) {
        ig.wobble = Math.max(0, ig.wobble - dt * 2.2);
        ig.mesh.rotation.z = Math.sin(ig.wobble * 22) * 0.12 * ig.wobble;
      } else { ig.mesh.rotation.z = 0; }
    }
    updateGolemBoss(dt, t);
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
      if (!hit && state.iceGolem && BOSS.phase !== 'melting' && BOSS.phase !== 'defeated') {
        const ig = state.iceGolem;
        if (Math.hypot(pos.x - ig.x, pos.z - ig.z) < ig.radius + 0.4 && pos.y >= 0.2 && pos.y <= 6.5) {
          ig.wobble = 1.0; ig.hits++;
          if (M.spawnBurst) M.spawnBurst(pos.x, pos.y, pos.z, 0x8be6ff, 20, 6.5);
          try { M.AudioSys && M.AudioSys.sfx('bounce'); } catch (e) {}
          if (sb.isLocal) {
            if (BOSS.phase === 'fighting') {
              requestBossDamage(10, { tag: '❄️ -10', color: '#9be8ff' });
            } else {
              registerHit('🧊 Ice Golem hit! Press FIGHT ICE GOLEM!');
            }
          }
          hit = true;
        }
      }
      if (!hit) {
        for (const sm of state.snowmen) {
          if (!sm.alive) continue;
          if (Math.hypot(pos.x - sm.x, pos.z - sm.z) < sm.radius + 0.2 && pos.y >= 0.1 && pos.y <= 2.95) {
            sm.wobble = 1.0;
            if (M.spawnBurst) M.spawnBurst(pos.x, pos.y, pos.z, 0xffffff, 16, 5.5);
            try { M.AudioSys && M.AudioSys.sfx('bounce'); } catch (e) {}
            if (sb.isLocal) {
              if (BOSS.phase === 'fighting') requestSnowmanDamage(sm, 1);
              else registerHit('🎃 Snowman hit! +1 ❄️');
            }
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
    Coop.onPacketType('nyScene', (m) => {
      if (!state.active || !SC.built || SC.playing) return;
      if (Coop.sameArena) { const r = Coop.remotes && Coop.remotes.get(m.id); if (r && !Coop.sameArena(r)) return; }
      startScene(true);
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

  const SEAT_TOP = FLOOR + 0.48;   // top of the wooden chair seats
  const SEAT_BACK = 0.2;           // sit a bit toward the chair back so bent knees stay off the table

  // Proper sitting pose: thighs forward on the seat, knees bent so the shins hang down
  // in front of the chair, body resting ON the seat (not sunk into it or floating above).
  function poseSit(s) {
    const p = s.mesh.userData.parts;
    const legs = (p && p.legs) || [];
    for (const l of legs) {
      l.rotation.x = -Math.PI / 2;
      if (l.userData.knee) l.userData.knee.rotation.x = Math.PI / 2;
    }
    // arms rest forward on the lap/table edge, less raised for tall characters so they don't poke into the table
    if (p && p.arms) for (const a of p.arms) a.rotation.x = s.name === 'Enderman' ? -0.45 : -0.8;
    // seat the character a little back on the chair
    s.mesh.position.x = s.seatX + s.side * SEAT_BACK;
    s.mesh.position.z = s.seatZ;
    s.mesh.rotation.set(0, s.side < 0 ? Math.PI / 2 : -Math.PI / 2, 0);
    if (legs.length) {
      // underside of the forward-pointing thigh = hip height - half the leg thickness
      const hip = legs[0].position.y;
      const thick = legs[0].userData.legThick || 0.25;
      s.mesh.position.y = SEAT_TOP - hip + thick / 2;
    } else {
      // Slime: no legs, put the bottom of its jelly body on the seat
      s.mesh.position.y = SEAT_TOP;
    }
    s.sitting = true;
  }
  function poseStand(s) {
    const p = s.mesh.userData.parts;
    if (p && p.legs) for (const l of p.legs) { l.rotation.x = 0; if (l.userData.knee) l.userData.knee.rotation.x = 0; }
    if (p && p.arms) for (const a of p.arms) a.rotation.x = 0;
    s.mesh.position.y = FLOOR;
    s.sitting = false;
  }


  /* ====================================================================== */
  /* FREE CHAIRS: players can sit on the potluck chairs (SIT prompt / E key) */
  /* ====================================================================== */
  const SIT = { chair: null, since: 0, btn: null, banner: null, hooked: false, near: null };

  function pickSceneChair() {
    const chairs = SC.chairs || [];
    if (!chairs.length) return { x: TABLE.x + 1.85, z: TABLE.z + 1.0, side: 1 };
    // prefer the chair the player is sitting on, otherwise the closest free-looking one on the right side
    if (SIT.chair) return SIT.chair;
    let best = null, bd = 1e9;
    for (const c of chairs) { const d = Math.hypot(G.x - c.x, G.z - c.z) + (c.side > 0 ? 0 : 0.5); if (d < bd) { bd = d; best = c; } }
    return best;
  }

  function nearestChair() {
    if (SC.flipP > 0.01) return null; // chairs are only for the upright potluck table
    let best = null, bd = 1.5;
    for (const c of (SC.chairs || [])) {
      const d = Math.hypot(G.x - c.x, G.z - c.z);
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }

  function sitDown(ch) {
    if (!ch) return;
    SIT.chair = ch; SIT.since = performance.now();
    G.x = ch.x + ch.side * 0.2; G.z = ch.z;
    G.vx = 0; G.vz = 0;
    G.facing = ch.side < 0 ? Math.PI / 2 : -Math.PI / 2;
    if (G.keys) G.keys.clear();
  }
  function standUp() {
    if (!SIT.chair) return;
    const ch = SIT.chair;
    SIT.chair = null;
    // step back out of the chair
    G.x = ch.x + ch.side * 0.9;
  }

  function ensureSitUi() {
    if (SIT.btn) return;
    const st = document.createElement('style');
    st.id = 'msp-ny-sit-style';
    st.textContent =
      '#nySitBtn{position:fixed;right:18px;bottom:236px;z-index:27;padding:10px 22px;border-radius:16px;border:3px solid #fff;background:linear-gradient(135deg,#2e8b57,#3cb371);color:#fff;font-weight:900;font-size:18px;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.25);}' +
      '#nySitBtn.hidden{display:none;}' +
      '#nyBanner{position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:63;padding:10px 22px;border-radius:16px;background:rgba(20,30,60,.88);border:3px solid #fff;color:#fff;font-weight:900;font-size:clamp(18px,3.2vw,30px);text-shadow:2px 2px 0 #000;pointer-events:none;white-space:nowrap;}';
    document.head.appendChild(st);
    SIT.btn = document.createElement('button');
    SIT.btn.id = 'nySitBtn'; SIT.btn.className = 'hidden';
    SIT.btn.textContent = '🪑 SIT';
    const press = (e) => { e.stopPropagation(); e.preventDefault(); if (SIT.chair) standUp(); else if (SIT.near) sitDown(SIT.near); };
    SIT.btn.addEventListener('click', press);
    document.body.appendChild(SIT.btn);
    SIT.banner = document.createElement('div');
    SIT.banner.id = 'nyBanner'; SIT.banner.style.display = 'none';
    document.body.appendChild(SIT.banner);
    window.addEventListener('keydown', (e) => {
      if (!state.active || !SC.built || SC.playing || G.state !== 'playing') return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.code !== 'KeyE') return;
      if (SIT.chair) standUp();
      else if (SIT.near) sitDown(SIT.near);
    });
    hookSitRender();
  }

  function showBanner(on, text) {
    ensureSitUi();
    if (!SIT.banner) return;
    if (text) SIT.banner.textContent = text;
    SIT.banner.style.display = on ? '' : 'none';
  }

  // Sitting pose on the local player (and on friends who sit), applied only while rendering,
  // like the village seats: thighs forward on the seat, knees bent, shins down in front of the chair.
  function applyChairPose(mesh, seatTop, groundY) {
    if (!mesh) return null;
    const p = mesh.userData && mesh.userData.parts;
    const saved = { py: mesh.position.y, legs: [], knees: [], arms: [] };
    const legs = (p && p.legs) || [];
    legs.forEach(l => { saved.legs.push(l.rotation.x); saved.knees.push(l.userData.knee ? l.userData.knee.rotation.x : 0); });
    if (p && p.arms) p.arms.forEach(a => saved.arms.push(a.rotation.x));
    for (const l of legs) { l.rotation.x = -Math.PI / 2; if (l.userData.knee) l.userData.knee.rotation.x = Math.PI / 2; }
    const ender = mesh.userData && mesh.userData.name === 'Enderman';
    if (p && p.arms) for (const a of p.arms) a.rotation.x = ender ? -0.45 : -0.8;
    let want;
    if (legs.length) {
      const hip = legs[0].position.y;
      const thick = legs[0].userData.legThick || 0.25;
      want = seatTop - hip + thick / 2;
    } else {
      want = seatTop; // Slime / Ghast: body bottom on the seat
    }
    mesh.position.y = saved.py + (want - groundY);
    mesh.updateMatrixWorld(true);
    return () => {
      mesh.position.y = saved.py;
      legs.forEach((l, i) => { l.rotation.x = saved.legs[i]; if (l.userData.knee) l.userData.knee.rotation.x = saved.knees[i]; });
      if (p && p.arms) p.arms.forEach((a, i) => { a.rotation.x = saved.arms[i]; });
    };
  }

  function hookSitRender() {
    if (SIT.hooked) return;
    SIT.hooked = true;
    const prev = scene.onBeforeRender;
    scene.onBeforeRender = function (...args) {
      if (prev) prev.apply(this, args);
      if (!state.active || !SC.built) return;
      const restores = [];
      const pm = M.playerMesh && M.playerMesh();
      const localSit = SC.playing ? (SC.sceneSit && SC.sceneChair) : SIT.chair;
      if (localSit && pm) {
        const r = applyChairPose(pm, localSit.top || (FLOOR + 0.48), G.y);
        if (r) restores.push(r);
      }
      if (restores.length) {
        const prevAfter = scene.onAfterRender;
        scene.onAfterRender = function (...a2) {
          restores.forEach(f => f());
          scene.onAfterRender = prevAfter;
          if (prevAfter) prevAfter.apply(this, a2);
        };
      }
    };
  }

  function updateSit(dt) {
    ensureSitUi();
    if (SIT.chair) {
      const ch = SIT.chair;
      const moving = Math.hypot(G.vx || 0, G.vz || 0) > 0.6 || Math.abs(G.joyX || 0) > 0.25 || Math.abs(G.joyY || 0) > 0.25;
      const keyMove = G.keys && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].some(c => G.keys.has(c));
      if (SC.playing || SC.flipP > 0.01) { SIT.chair = null; }
      else if ((moving || keyMove || !G.onGround) && performance.now() - SIT.since > 350) standUp();
      else { G.x = ch.x + ch.side * 0.2; G.z = ch.z; G.vx = 0; G.vz = 0; G.facing = ch.side < 0 ? Math.PI / 2 : -Math.PI / 2; }
    }
    SIT.near = (SC.playing || SIT.chair) ? null : nearestChair();
    const show = !SC.playing && G.state === 'playing' && (!!SIT.chair || !!SIT.near);
    SIT.btn.classList.toggle('hidden', !show);
    const label = SIT.chair ? '🧍 STAND UP' : '🪑 SIT';
    if (SIT.btn.textContent !== label) SIT.btn.textContent = label;
  }

  function buildSceneActors(g) {
    // No NPC students any more: the players themselves sit at the potluck table,
    // watch the scene and defend the classroom.
    SC.students = [];
    SC.zombie = null;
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
    // Golem + Boss Fight full reset
    resetGolemFight(false);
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
    settleFood();
    // The players hide behind the flipped table (placed in endScene)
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

  // Lowest point of a food item relative to its group origin (the food meshes sit ~0.9 above the origin).
  function foodBottom(f) {
    f.mesh.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(f.mesh);
    return isFinite(bb.min.y) ? bb.min.y : f.mesh.position.y;
  }
  function landFood(f) {
    f.mesh.rotation.x = 0; f.mesh.rotation.z = (Math.random() - 0.5) * 0.6;
    f.mesh.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(f.mesh);
    if (isFinite(bb.min.y)) f.mesh.position.y += FLOOR + 0.01 - bb.min.y;
    // don't leave food inside the flipped table: push it out to the nearer long side
    const tz0 = FLIP_Z - 0.75, tz1 = FLIP_Z + 0.75;
    f.mesh.updateMatrixWorld(true);
    const b2 = new THREE.Box3().setFromObject(f.mesh);
    if (Math.abs(f.mesh.position.x - TABLE.x) < 4.9 && b2.max.z > tz0 && b2.min.z < tz1) {
      const c = (b2.min.z + b2.max.z) / 2;
      if (c < FLIP_Z) f.mesh.position.z -= (b2.max.z - tz0) + 0.05;
      else f.mesh.position.z += (tz1 - b2.min.z) + 0.05;
    }
    f.falling = false; f.vy = 0; f.vx = 0; f.vz = 0;
  }
  function dropFood() {
    if (SC.foodDropped || !state.group) return;
    SC.foodDropped = true;
    // The table is flipped: food scatters, flying off in different directions with spin.
    SC.foods.forEach((f, i) => {
      state.group.attach(f.mesh);
      f.falling = true;
      const ang = (i / SC.foods.length) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
      const spd = 1.8 + Math.random() * 2.2;
      f.vx = Math.cos(ang) * spd;
      f.vz = Math.sin(ang) * spd;
      f.vy = 2.6 + Math.random() * 1.8;
      f.spin = (Math.random() - 0.5) * 8;
      f.spinX = (Math.random() - 0.5) * 6;
      f.bounces = 0;
    });
  }
  function settleFood() {
    // Scene skipped or ended while food was still in the air: put it down on the floor, scattered.
    for (const f of SC.foods) {
      if (f.mesh.parent !== state.group) state.group.attach(f.mesh);
      landFood(f);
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

  function startScene(fromRemote = false) {
    if (!state.active || !SC.built) return;
    ensureSceneUi();
    standUp();
    resetSceneWorld();
    SC.playing = true;
    SC.bannerShown = false;
    // co-op: friends in this arena watch the scene too (each client plays it for its own player)
    if (fromRemote !== true && Coop && Coop.active && Coop.send) {
      try { Coop.send({ t: 'nyScene', id: Coop.id, eid: Coop.newEid ? Coop.newEid() : 0 }); } catch (e) {}
    }
    // Put the local player on a free chair at the potluck table, facing the table
    const ch = pickSceneChair();
    SC.sceneChair = ch;
    G.x = ch.x + ch.side * 0.2; G.z = ch.z; G.y = FLOOR + 0.02; G.vy = 0;
    G.facing = ch.side < 0 ? Math.PI / 2 : -Math.PI / 2;
    SC.sceneSit = true;
    SC.t = 0;
    SC.camShot = -1;
    SC.autoStarted = true;
    suggestEl.classList.add('hidden');
    showSceneUi(true);
    if (G.keys) G.keys.clear();
  }

  function endScene() {
    if (!SC.playing) return;
    SC.playing = false;
    applyAftermath();
    showSceneUi(false);
    SC.sceneSit = false;
    showBanner(false);
    // Put the player inside the classroom, behind the flipped table, ready for the snowball fight
    G.x = TABLE.x + ((SC.sceneChair && SC.sceneChair.side) || 0) * 1.2; G.z = FLIP_Z - 3.6; G.y = FLOOR + 0.02; G.vy = 0; G.vx = 0; G.vz = 0; G.facing = 0;
    if (G.keys) G.keys.clear();
    SC.lastLabel = '';
    M.toast && M.toast('❄️ The table is your cover! Defeat the Ice Golem!');
    startGolemFight(!Coop || !Coop.active || Coop.isHost);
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
    const caps = ['🎄 New Year potluck party!', '👀 Look out the window...', '🧊 The Ice Golem and the snowman army!', '💥 The wall breaks!', '🛡️ Flip the table and hide behind it!'];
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

    // 1) The players sit at the potluck table (real players, no NPCs)
    SC.sceneSit = t < 16.4;
    if (SC.sceneChair && t < 16.4) {
      G.x = SC.sceneChair.x + SC.sceneChair.side * 0.2; G.z = SC.sceneChair.z;
      G.facing = SC.sceneChair.side < 0 ? Math.PI / 2 : -Math.PI / 2;
    }
    // 2) Someone spots the snowman army through the window: banner instead of the NPC Zombie line
    if (t >= 7.2 && t < 11.6) {
      if (!SC.bannerShown) {
        SC.bannerShown = true;
        showBanner(true, '👀 Look! The snowman army!');
        try { M.AudioSys && M.AudioSys.sfx('bounce'); } catch (e) {}
      }
      if (t < 10.5) G.facing = 0; // look toward the window (+z)
    } else if (SC.bannerShown && t >= 11.6) {
      showBanner(false);
    }
    // scared: stand up from the chair
    if (t >= 16.4 && SC.sceneChair && t < 18.5) {
      G.x = SC.sceneChair.x + SC.sceneChair.side * 0.8;
    }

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

    // 5) The table flips, the food scatters onto the floor, the players run behind the table
    if (t >= 18.5) {
      const k = Math.min(1, (t - 19.2) / 2.2);
      if (t >= 19.2) setFlip(k);
      if (k > 0.25) dropFood();
      if (t >= 21.6) {
        const tx = TABLE.x + ((SC.sceneChair && SC.sceneChair.side) || 0) * 1.2, tz = FLIP_Z - 3.2;
        const dx = tx - G.x, dz = tz - G.z, d = Math.hypot(dx, dz);
        if (d > 0.05) { const step = Math.min(d, 4.0 * dt); G.x += dx / d * step; G.z += dz / d * step; G.facing = Math.atan2(dx, dz); }
        else G.facing = 0;
      }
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
      f.mesh.rotation.x += (f.spinX || 0) * dt;
      // keep scattered food inside the classroom
      f.mesh.position.x = Math.max(-14.6, Math.min(-3.9, f.mesh.position.x));
      f.mesh.position.z = Math.max(-19.2, Math.min(-2.6, f.mesh.position.z));
      if (f.vy < 0 && foodBottom(f) <= FLOOR + 0.01) {
        if ((f.bounces || 0) < 1 && f.vy < -2.5) {
          // one small bounce
          f.bounces = (f.bounces || 0) + 1;
          const b = foodBottom(f);
          f.mesh.position.y += FLOOR + 0.01 - b;
          f.vy = -f.vy * 0.32; f.vx *= 0.6; f.vz *= 0.6;
        } else {
          landFood(f);
        }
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


  /* ====================================================================== */
  /* ICE GOLEM BOSS FIGHT (HP bar, ice blocks w/ telegraph shadow, stomp    */
  /* slippery ice patches, pumpkin snowman waves, fire 2x weakness, melting */
  /* puddle victory, co-op host-authoritative sync, REPLAY SCENE reset)     */
  /* ====================================================================== */
  const GOLEM_MAX_HP = 260;
  const BOSS = {
    phase: 'idle',        // 'idle' | 'fighting' | 'melting' | 'defeated'
    hp: GOLEM_MAX_HP,
    maxHp: GOLEM_MAX_HP,
    playerHp: 100,
    playerMaxHp: 100,
    playerHits: 0,
    playerIframes: 0,
    atkCd: 2.0,
    atkType: null,        // null | 'throw' | 'stomp' | 'summon'
    atkT: 0,
    atkDone: false,
    atkTarget: null,
    telegraphMesh: null,
    stompRing: null,
    iceBlocks: [],
    icePatches: [],
    enemySnowballs: [],
    hitFlash: 0,
    hackStunT: 0,
    meltT: 0,
    attackCd: 0,
    bannerTimer: 0,
    waveCount: 0,
    nextSnowmanId: 10,
    syncT: 0,
    slipVx: 0,
    slipVz: 0,
    seenProj: new WeakSet(),
    abPrev: { explode: null, lastHackMs: 0, sizeMode: 0, wasOnGround: true, prevX: 0, prevZ: 0, hasPrev: false, lastSlamMs: 0, lastTpMs: 0, lastSuperMs: 0, lastBottleMs: 0 }
  };

  function bossMyChar() { const p = M.playerMesh && M.playerMesh(); return (p && p.userData && p.userData.name) || 'Wither Skeleton'; }
  function bossMyName() { return (Coop && Coop.nick) || (Coop && Coop.name) || bossMyChar(); }
  function isBossHero(ch = bossMyChar()) { return ch === 'Wither Skeleton' || ch === 'Herobrine'; }
  function isBossHost() { return !Coop || !Coop.active || !!Coop.isHost; }
  function sendNyBoss(payload) {
    if (Coop && Coop.active && Coop.send) {
      Coop.send(Object.assign({ t: 'ny_boss', id: Coop.id, eid: Coop.newEid ? Coop.newEid() : String(Math.random()) }, payload));
    }
  }
  function showBossBanner(msg, dur = 3.2) {
    bossBannerEl.textContent = msg;
    bossBannerEl.classList.remove('hidden');
    BOSS.bannerTimer = dur;
  }
  function spawnBossDmgPop(wx, wy, wz, text, color = '#9be8ff', crit = false) {
    if (!camera) return;
    const v = new THREE.Vector3(wx, wy, wz).project(camera);
    if (v.z > 1) return;
    const el = document.createElement('div');
    el.className = crit ? 'ny-dmg-pop crit' : 'ny-dmg-pop';
    el.textContent = text;
    el.style.color = color;
    el.style.left = Math.round((v.x * 0.5 + 0.5) * window.innerWidth) + 'px';
    el.style.top = Math.round((-v.y * 0.5 + 0.5) * window.innerHeight) + 'px';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 860);
  }
  function refreshBossHud() {
    const ch = bossMyChar();
    BOSS.playerMaxHp = isBossHero(ch) ? 150 : 100;
    nyBossHpTxt.textContent = Math.max(0, Math.ceil(BOSS.hp)) + ' / ' + BOSS.maxHp;
    nyBossHpFill.style.width = Math.max(0, Math.min(100, (BOSS.hp / BOSS.maxHp) * 100)) + '%';
    if (isBossHero(ch)) {
      nyPlayerLbl.textContent = ch === 'Wither Skeleton' ? '🖤 WITHER HP' : '⚡ HEROBRINE HP';
      nyPlayerHpTxt.textContent = Math.max(0, Math.ceil(BOSS.playerHp)) + ' / ' + BOSS.playerMaxHp;
      nyPlayerHpFill.style.width = Math.max(0, Math.min(100, (BOSS.playerHp / BOSS.playerMaxHp) * 100)) + '%';
    } else {
      const left = Math.max(0, 2 - BOSS.playerHits);
      nyPlayerLbl.textContent = '❤️ ' + ch.toUpperCase() + ' (' + left + '/2 hits)';
      nyPlayerHpTxt.textContent = left + ' / 2';
      nyPlayerHpFill.style.width = (left * 50) + '%';
    }
    const aliveSm = state.snowmen.filter(s => s.alive).length;
    if (BOSS.hackStunT > 0) {
      nyBossSub.textContent = '💻 HACKED & FROZEN! (' + BOSS.hackStunT.toFixed(1) + 's)';
      nyBossSub.className = 'hacked';
    } else {
      nyBossSub.textContent = '🔥 Weak to Fire (2×)! • Snowmen: ' + aliveSm;
      nyBossSub.className = '';
    }
  }
  function clearBossFx() {
    for (const b of BOSS.iceBlocks) {
      if (b.mesh && b.mesh.parent) b.mesh.parent.remove(b.mesh);
      if (b.shadow && b.shadow.parent) b.shadow.parent.remove(b.shadow);
    }
    for (const p of BOSS.icePatches) if (p.mesh && p.mesh.parent) p.mesh.parent.remove(p.mesh);
    for (const sb of BOSS.enemySnowballs) if (sb.mesh && sb.mesh.parent) sb.mesh.parent.remove(sb.mesh);
    if (BOSS.telegraphMesh && BOSS.telegraphMesh.parent) BOSS.telegraphMesh.parent.remove(BOSS.telegraphMesh);
    if (BOSS.stompRing && BOSS.stompRing.parent) BOSS.stompRing.parent.remove(BOSS.stompRing);
    BOSS.iceBlocks = [];
    BOSS.icePatches = [];
    BOSS.enemySnowballs = [];
    BOSS.telegraphMesh = null;
    BOSS.stompRing = null;
    BOSS.slipVx = 0; BOSS.slipVz = 0;
  }

  function resetGolemFight(send = false) {
    clearBossFx();
    BOSS.phase = 'idle';
    BOSS.hp = GOLEM_MAX_HP;
    BOSS.playerMaxHp = isBossHero() ? 150 : 100;
    BOSS.playerHp = BOSS.playerMaxHp;
    BOSS.playerHits = 0;
    BOSS.playerIframes = 0;
    BOSS.atkType = null;
    BOSS.atkCd = 2.0;
    BOSS.hitFlash = 0;
    BOSS.hackStunT = 0;
    BOSS.meltT = 0;
    BOSS.waveCount = 0;
    if (state.iceGolem) {
      const ig = state.iceGolem;
      ig.x = ig.homeX; ig.z = ig.homeZ;
      ig.mesh.visible = true;
      ig.mesh.position.set(ig.homeX, 0, ig.homeZ);
      ig.mesh.scale.set(1, 1, 1);
      ig.mesh.rotation.set(0, ig.baseYaw, 0);
      ig.lArm.rotation.set(0, 0, 0);
      ig.rArm.rotation.set(0, 0, 0);
      if (ig.plat) ig.plat.taken = false;
      if (ig.puddle) { ig.puddle.visible = false; ig.puddle.scale.set(0.1, 1, 0.1); }
      for (const m of (ig.hitMaterials || [])) if (m && m.emissive) m.emissive.setRGB(0, 0, 0);
    }
    // Remove extra wave snowmen and restore initial army snowmen
    for (let i = state.snowmen.length - 1; i >= 0; i--) {
      const sm = state.snowmen[i];
      if (sm.isWave) {
        if (sm.mesh && sm.mesh.parent) sm.mesh.parent.remove(sm.mesh);
        state.snowmen.splice(i, 1);
      } else {
        sm.alive = true; sm.hp = sm.maxHp;
        sm.x = sm.homeX; sm.z = sm.homeZ;
        sm.mesh.visible = true;
        sm.mesh.position.set(sm.homeX, 0, sm.homeZ);
        sm.mesh.scale.set(1, 1, 1);
        sm.mesh.rotation.set(0, sm.baseYaw, 0);
      }
    }
    bossHudEl.classList.add('hidden');
    btnNyAttack.classList.add('hidden');
    bossBannerEl.classList.add('hidden');
    refreshBossHud();
    if (send) sendNyBoss({ act: 'reset' });
  }

  function startGolemFight(send = true) {
    if (!state.active || !state.iceGolem || BOSS.phase === 'fighting') return;
    clearBossFx();
    BOSS.phase = 'fighting';
    BOSS.hp = GOLEM_MAX_HP;
    BOSS.playerMaxHp = isBossHero() ? 150 : 100;
    BOSS.playerHp = BOSS.playerMaxHp;
    BOSS.playerHits = 0;
    BOSS.playerIframes = 0;
    BOSS.atkType = null;
    BOSS.atkCd = 1.8;
    BOSS.hitFlash = 0;
    BOSS.hackStunT = 0;
    BOSS.meltT = 0;
    if (state.iceGolem.plat) state.iceGolem.plat.taken = true;
    if (state.iceGolem.puddle) state.iceGolem.puddle.visible = false;
    state.iceGolem.mesh.visible = true;
    state.iceGolem.mesh.scale.set(1, 1, 1);
    for (const sm of state.snowmen) {
      if (!sm.isWave) { sm.alive = true; sm.hp = sm.maxHp; sm.mesh.visible = true; }
    }
    refreshBossHud();
    showBossBanner('🧊 ICE GOLEM ATTACKS! Use Snowballs, ⚔️ ATTACK & powers! (🔥 Fire = 2×!)', 4.5);
    try { M.AudioSys && M.AudioSys.sfx('boom'); } catch (e) {}
    if (send) sendNyBoss({ act: 'start' });
  }

  function hurtPlayerFromBoss(amt, kx = 0, kz = 0, reason = 'Frozen by ICE GOLEM!') {
    if (BOSS.phase !== 'fighting' || BOSS.playerIframes > 0) return;
    if (window.__mspAfk && window.__mspAfk.active) return;
    BOSS.playerIframes = 0.9;
    const ch = bossMyChar();
    if (!isBossHero(ch)) {
      BOSS.playerHits++;
      refreshBossHud();
      G.shake = 0.48;
      spawnBossDmgPop(G.x, G.y + 2.2, G.z, 'HIT ' + BOSS.playerHits + '/2 🧊', '#ff5b6e');
      if (BOSS.playerHits >= 2) {
        BOSS.playerHits = 0;
        BOSS.playerHp = BOSS.playerMaxHp;
        refreshBossHud();
        if (M.triggerWasted) {
          M.triggerWasted('hit');
          const wr = document.getElementById('wastedReason');
          if (wr) wr.textContent = reason;
        }
        return;
      }
      G.vx = kx; G.vy = Math.max(G.vy, 6); G.vz = kz;
      try { M.AudioSys && M.AudioSys.sfx('hit'); } catch (e) {}
      showBossBanner('❄️ HIT! (1 more hit = WASTED!)', 1.8);
      return;
    }
    // Wither Skeleton & Herobrine: 150 HP & 0.75x damage (tougher, same as Mars!)
    const scaled = Math.max(8, Math.round(amt * 0.75));
    BOSS.playerHp = Math.max(0, BOSS.playerHp - scaled);
    refreshBossHud();
    G.vx = kx; G.vy = Math.max(G.vy, 6); G.vz = kz;
    G.shake = 0.3;
    spawnBossDmgPop(G.x, G.y + 2.2, G.z, '-' + scaled + ' ❤️', '#ff5b6e');
    try { M.AudioSys && M.AudioSys.sfx('hit'); } catch (e) {}
    if (BOSS.playerHp <= 0) {
      BOSS.playerHp = Math.round(BOSS.playerMaxHp * 0.5);
      refreshBossHud();
      showBossBanner('❄️ FROZEN! Shook off the ice!', 2.2);
    }
  }

  function applyGolemDamage(amt, attackerName, opts = {}, broadcastResult = true) {
    if (!state.active || BOSS.phase !== 'fighting' || !state.iceGolem) return;
    const ig = state.iceGolem;
    BOSS.hp = Math.max(0, BOSS.hp - amt);
    BOSS.hitFlash = 0.24;
    ig.wobble = 1.0;
    refreshBossHud();
    const label = opts.tag || ('-' + amt + ' 🧊');
    const col = opts.color || '#9be8ff';
    spawnBossDmgPop(ig.x, 6.2, ig.z, label, col, !!opts.crit);
    if (M.spawnBurst) M.spawnBurst(ig.x, 3.5, ig.z, opts.burstCol || 0x8be6ff, opts.crit ? 26 : 16, 7.5);
    try { M.AudioSys && M.AudioSys.sfx(opts.crit ? 'checkpoint' : 'hit'); } catch (e) {}
    if (broadcastResult) sendNyBoss({ act: 'dmg', hp: BOSS.hp, amt, by: attackerName, tag: label, color: col, crit: !!opts.crit });
    if (BOSS.hp <= 0) triggerGolemMelt(attackerName, broadcastResult);
  }

  function requestBossDamage(amt, opts = {}) {
    if (!state.active || BOSS.phase !== 'fighting') return;
    if (isBossHost()) {
      applyGolemDamage(amt, bossMyName(), opts, true);
    } else {
      sendNyBoss({ act: 'hit', amt, by: bossMyName(), tag: opts.tag || ('-' + amt + ' 🧊'), color: opts.color || '#9be8ff', crit: !!opts.crit });
    }
  }

  function killSnowman(sm, broadcastKill = true) {
    if (!sm || !sm.alive) return;
    sm.alive = false; sm.hp = 0;
    sm.mesh.visible = false;
    if (M.spawnBurst) M.spawnBurst(sm.x, 1.2, sm.z, 0xffffff, 22, 6.5);
    spawnBossDmgPop(sm.x, 2.2, sm.z, '⛄ POOF!', '#ffffff');
    try { M.AudioSys && M.AudioSys.sfx('bounce'); } catch (e) {}
    refreshBossHud();
    if (broadcastKill) sendNyBoss({ act: 'sm_die', sid: sm.id });
  }

  function requestSnowmanDamage(sm, dmg = 1) {
    if (!sm || !sm.alive) return;
    if (isBossHost()) {
      sm.hp -= dmg;
      sm.wobble = 1.0;
      spawnBossDmgPop(sm.x, 2.1, sm.z, '-' + dmg + ' ⛄', '#e0f7fa');
      if (sm.hp <= 0) killSnowman(sm, true);
    } else {
      sendNyBoss({ act: 'sm_hit', sid: sm.id, dmg });
    }
  }

  function hackStunGolem(dur = 3.0, dmg = 26, by = bossMyName(), send = true) {
    if (!state.active || BOSS.phase !== 'fighting') return;
    BOSS.hackStunT = Math.max(BOSS.hackStunT, dur);
    BOSS.atkType = null;
    if (BOSS.telegraphMesh && BOSS.telegraphMesh.parent) { BOSS.telegraphMesh.parent.remove(BOSS.telegraphMesh); BOSS.telegraphMesh = null; }
    showBossBanner('💻 WITHER HACK! ICE GOLEM FROZEN!', 2.4);
    if (M.spawnBurst && state.iceGolem) M.spawnBurst(state.iceGolem.x, 3.5, state.iceGolem.z, 0x39ff5a, 28, 8);
    if (send) sendNyBoss({ act: 'hack_stun', dur, by });
    if (dmg > 0) requestBossDamage(dmg, { tag: '💻 HACK! -' + dmg, color: '#39ff5a', burstCol: 0x39ff5a });
  }

  function triggerGolemMelt(winnerName, send = true) {
    if (BOSS.phase === 'melting' || BOSS.phase === 'defeated') return;
    clearBossFx();
    BOSS.phase = 'melting';
    BOSS.meltT = 0;
    BOSS.hp = 0;
    refreshBossHud();
    // Poof all remaining snowmen
    for (const sm of state.snowmen) if (sm.alive) killSnowman(sm, false);
    if (state.iceGolem && state.iceGolem.puddle) {
      state.iceGolem.puddle.position.set(state.iceGolem.x, 0.01, state.iceGolem.z);
      state.iceGolem.puddle.scale.set(0.1, 1, 0.1);
      state.iceGolem.puddle.visible = true;
    }
    if (M.spawnBurst && state.iceGolem) {
      M.spawnBurst(state.iceGolem.x, 3.0, state.iceGolem.z, 0x4fc3f7, 40, 10);
      M.spawnBurst(state.iceGolem.x, 2.0, state.iceGolem.z, 0xe0f7fa, 24, 8);
    }
    try { M.AudioSys && M.AudioSys.sfx('checkpoint'); } catch (e) {}
    if (M.addLocalCoins) M.addLocalCoins(50);
    showBossBanner('🏆 ICE GOLEM MELTED! +50 🪙', 5.0);
    M.toast && M.toast('🏆 ' + winnerName + ' melted the Ice Golem! +50 🪙');
    if (send) sendNyBoss({ act: 'win', by: winnerName });
  }

  function playerMeleeGolem() {
    if (!state.active || BOSS.phase !== 'fighting' || BOSS.attackCd > 0 || SC.playing) return;
    const ig = state.iceGolem;
    if (!ig) return;
    BOSS.attackCd = 0.58;
    const ch = bossMyChar();
    // Cleave any nearby pumpkin snowmen
    for (const sm of state.snowmen) {
      if (sm.alive && Math.hypot(G.x - sm.x, G.z - sm.z) < 5.5) requestSnowmanDamage(sm, 3);
    }
    const dist = Math.hypot(G.x - ig.x, G.z - ig.z);
    if (dist > 14) {
      M.toast && M.toast('Move closer to melee (or throw ❄️ Snowballs)!');
      return;
    }
    G.facing = Math.atan2(ig.x - G.x, ig.z - G.z);
    let dmg = 16, opts = { tag: '⚔️ -16', color: '#9be8ff' };
    if (ch === 'Zombie Pigman') { dmg = 24; opts = { tag: '🗡️ GOLD SLASH! -24', color: '#ffd84d', burstCol: 0xffd84d, crit: true }; }
    else if (ch === 'Wither Skeleton' || ch === 'Herobrine') { dmg = 24; opts = { tag: (ch === 'Herobrine' ? '⚡' : '🖤') + ' -24', color: '#ffe45c' }; }
    requestBossDamage(dmg, opts);
  }

  btnNyAttack.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); playerMeleeGolem(); };
  btnNyAttack.onclick = (e) => { e.stopPropagation(); playerMeleeGolem(); };

  function spawnTelegraphedIceBlock(tx, tz) {
    if (!state.group || !state.iceGolem) return;
    const ig = state.iceGolem;
    const sh = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 2.3, 20),
      new THREE.MeshBasicMaterial({ color: 0x0b3b66, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(tx, 0.08, tz);
    state.group.add(sh);
    const blk = new THREE.Mesh(BOX, mat(0x9be8ff, { emissive: 0x1b6688, emissiveIntensity: 0.35 }));
    blk.scale.set(1.35, 1.35, 1.35);
    blk.position.set(ig.x, 5.2, ig.z);
    state.group.add(blk);
    BOSS.iceBlocks.push({
      mesh: blk, shadow: sh,
      sx: ig.x, sy: 5.2, sz: ig.z,
      tx, tz, t: 0, dur: 0.95
    });
  }

  function spawnIcePatch(px, pz) {
    if (!state.group) return;
    if (BOSS.icePatches.length >= 3) {
      const old = BOSS.icePatches.shift();
      if (old.mesh && old.mesh.parent) old.mesh.parent.remove(old.mesh);
    }
    const patch = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.6, 0.07, 20),
      new THREE.MeshLambertMaterial({ color: 0xaeeeff, emissive: 0x1a6a99, transparent: true, opacity: 0.74 })
    );
    patch.position.set(px, 0.04, pz);
    state.group.add(patch);
    BOSS.icePatches.push({ mesh: patch, x: px, z: pz, r: 4.4, life: 11.0 });
    if (M.spawnBurst) M.spawnBurst(px, 0.5, pz, 0x9be8ff, 26, 8);
    try { M.AudioSys && M.AudioSys.sfx('boom'); } catch (e) {}
  }

  function spawnSnowmanWave(list, broadcastWave = true) {
    if (!state.group) return;
    BOSS.waveCount++;
    const spawned = [];
    for (const item of list) {
      const sm = buildPumpkinSnowman(state.group, item.x, item.z, 0, { angry: true, santaHat: item.hat, isWave: true, id: item.id });
      const obj = state.snowmen[state.snowmen.length - 1];
      if (obj) spawned.push({ id: obj.id, x: obj.x, z: obj.z, hat: !!item.hat });
      if (M.spawnBurst) M.spawnBurst(item.x, 1.0, item.z, 0xffffff, 14, 5);
    }
    showBossBanner('⛄ ICE GOLEM SUMMONED PUMPKIN SNOWMEN!', 2.6);
    refreshBossHud();
    if (broadcastWave) sendNyBoss({ act: 'wave', list: spawned });
  }

  function checkBossPlayerAbilities() {
    if (BOSS.phase !== 'fighting' || !state.iceGolem) return;
    const ig = state.iceGolem;
    const ch = bossMyChar();
    const nowMs = performance.now();
    const dist = Math.hypot(G.x - ig.x, G.z - ig.z);
    const ap = BOSS.abPrev;

    // 1. Ghast FIREBALL (WEAK TO FIRE = 2x DAMAGE = 44!) & Skeleton ARROW (18)
    for (const pr of (W.projectiles || [])) {
      if (!pr || !pr.mesh || BOSS.seenProj.has(pr)) continue;
      const p = pr.mesh.position;
      // Check snowmen first
      let hitSm = false;
      for (const sm of state.snowmen) {
        if (!sm.alive) continue;
        if (Math.hypot(p.x - sm.x, p.z - sm.z) < 1.8 && p.y < 3.2) {
          BOSS.seenProj.add(pr); pr.life = 0;
          requestSnowmanDamage(sm, 3);
          hitSm = true; break;
        }
      }
      if (hitSm) continue;
      if (Math.hypot(p.x - ig.x, p.z - ig.z) < 4.5 && p.y > -0.5 && p.y < 7.5) {
        BOSS.seenProj.add(pr); pr.life = 0;
        if (pr.kind === 'fire') {
          requestBossDamage(44, { tag: '🔥 FIRE 2×! -44', color: '#ff8a2b', burstCol: 0xff5500, crit: true });
        } else {
          requestBossDamage(18, { tag: '🏹 ARROW! -18', color: '#8ef8ff', burstCol: 0x8ef8ff });
        }
      }
    }
    for (const s of (ctx && ctx.arrows ? ctx.arrows : [])) {
      if (!s || !s.mesh || s.mine === false || BOSS.seenProj.has(s)) continue;
      const p = s.mesh.position;
      if (Math.hypot(p.x - ig.x, p.z - ig.z) < 4.5 && p.y > -0.5 && p.y < 7.5) {
        BOSS.seenProj.add(s); s.life = 0;
        requestBossDamage(18, { tag: '🏹 ARROW! -18', color: '#8ef8ff', burstCol: 0x8ef8ff });
      }
    }

    // 2. Creeper EXPLODE
    if (G.explode && G.explode !== ap.explode) {
      ap.explode = G.explode;
      for (const sm of state.snowmen) if (sm.alive && Math.hypot(G.x - sm.x, G.z - sm.z) < 8) requestSnowmanDamage(sm, 3);
      if (dist < 16) requestBossDamage(26, { tag: '💥 EXPLODE! -26', color: '#a6ff5c', burstCol: 0xffaa22, crit: true });
    }
    if (!G.explode) ap.explode = null;

    // 3. Wither HACK -> freezes/stuns Ice Golem + damage!
    if (G.hackTimer > 5.3 && nowMs - ap.lastHackMs > 2800 && dist < 28) {
      ap.lastHackMs = nowMs;
      hackStunGolem(3.0, 26, bossMyName(), true);
    }

    // 4. Slime SIZE BIG slam
    const sz = G.sizeMode || 0;
    if (((sz === 1 && ap.sizeMode !== 1) || (sz === 1 && !ap.wasOnGround && G.onGround)) && dist < 15 && nowMs - ap.lastSlamMs > 1200) {
      ap.lastSlamMs = nowMs;
      G.shake = 0.4;
      for (const sm of state.snowmen) if (sm.alive && Math.hypot(G.x - sm.x, G.z - sm.z) < 7) requestSnowmanDamage(sm, 3);
      requestBossDamage(24, { tag: '🟢 BIG SLAM! -24', color: '#74ff58', burstCol: 0x55ee44 });
    }
    ap.sizeMode = sz; ap.wasOnGround = !!G.onGround;

    // 5. Enderman / Herobrine TELEPORT STRIKE
    if (ap.hasPrev && (ch === 'Enderman' || ch === 'Herobrine')) {
      const jumpD = Math.hypot(G.x - ap.prevX, G.z - ap.prevZ);
      if (jumpD > 3.5 && dist < 15 && nowMs - ap.lastTpMs > 1200) {
        ap.lastTpMs = nowMs;
        requestBossDamage(24, { tag: '🟣 TP STRIKE! -24', color: '#e08cff', burstCol: 0xd85aff });
      }
    }
    ap.prevX = G.x; ap.prevZ = G.z; ap.hasPrev = true;

    // 6. Herobrine Super Jump Lightning
    if (ch === 'Herobrine' && G.vy > 19 && dist < 16 && nowMs - ap.lastSuperMs > 2000) {
      ap.lastSuperMs = nowMs;
      requestBossDamage(26, { tag: '⚡ LIGHTNING! -26', color: '#ffffff', burstCol: 0xfff3a0 });
    }

    // 7. Zombie Bottle Flip
    if (M.Flip && M.Flip.active && M.Flip.t > 0.25 && dist < 16 && nowMs - ap.lastBottleMs > 2200) {
      ap.lastBottleMs = nowMs;
      requestBossDamage(18, { tag: '🍾 BOTTLE HIT! -18', color: '#7ee6ff', burstCol: 0x55ddff });
    }
  }

  function pickGolemTarget() {
    const ig = state.iceGolem;
    const list = [{ x: G.x, y: G.y, z: G.z, d: Math.hypot(G.x - ig.x, G.z - ig.z) }];
    if (Coop && Coop.remotes) {
      for (const r of Coop.remotes.values()) {
        if (!r || !r.root || (Coop.sameArena && !Coop.sameArena(r))) continue;
        const p = r.root.position;
        list.push({ x: p.x, y: p.y, z: p.z, d: Math.hypot(p.x - ig.x, p.z - ig.z) });
      }
    }
    list.sort((a, b) => a.d - b.d);
    return list[0];
  }

  function updateGolemBoss(dt, t) {
    if (!state.active || !state.iceGolem) return;
    const ig = state.iceGolem;
    const playing = G.state === 'playing' && !SC.playing;

    if (BOSS.bannerTimer > 0) {
      BOSS.bannerTimer -= dt;
      if (BOSS.bannerTimer <= 0) bossBannerEl.classList.add('hidden');
    }
    if (BOSS.attackCd > 0) BOSS.attackCd = Math.max(0, BOSS.attackCd - dt);
    if (BOSS.playerIframes > 0) BOSS.playerIframes = Math.max(0, BOSS.playerIframes - dt);

    const showUi = playing && (BOSS.phase === 'fighting' || BOSS.phase === 'melting');
    bossHudEl.classList.toggle('hidden', !showUi);
    if (showUi && suggestEl) suggestEl.classList.add('hidden');
    btnNyAttack.classList.toggle('hidden', !(playing && BOSS.phase === 'fighting'));

    // Melting animation on victory!
    if (BOSS.phase === 'melting') {
      BOSS.meltT += dt;
      const p = Math.min(1, BOSS.meltT / 2.6);
      const ease = p * p * (3 - 2 * p);
      ig.mesh.scale.set(1 + ease * 0.48, Math.max(0.04, 1 - ease * 0.96), 1 + ease * 0.48);
      if (ig.puddle) {
        ig.puddle.visible = true;
        ig.puddle.scale.set(0.15 + ease * 0.85, 1, 0.15 + ease * 0.85);
      }
      if (Math.random() < 0.35 && M.spawnBurst) M.spawnBurst(ig.x + (Math.random() - 0.5) * 3, 0.6 + (1 - ease) * 3, ig.z + (Math.random() - 0.5) * 3, 0x80deea, 3, 3);
      if (p >= 1) {
        ig.mesh.visible = false;
        BOSS.phase = 'defeated';
        bossHudEl.classList.add('hidden');
      }
      return;
    }

    if (BOSS.phase !== 'fighting' || !playing) return;

    checkBossPlayerAbilities();

    // Hit flash & Hack stun visuals
    if (BOSS.hitFlash > 0) BOSS.hitFlash = Math.max(0, BOSS.hitFlash - dt);
    if (BOSS.hackStunT > 0) { BOSS.hackStunT = Math.max(0, BOSS.hackStunT - dt); refreshBossHud(); }
    for (const m of (ig.hitMaterials || [])) {
      if (!m || !m.emissive) continue;
      if (BOSS.hitFlash > 0) {
        const k = Math.min(1, BOSS.hitFlash / 0.24);
        m.emissive.setRGB(0.65 * k, 0.85 * k, 1.0 * k);
      } else if (BOSS.hackStunT > 0) {
        m.emissive.setRGB(0.06, 0.35 + Math.sin(t * 12) * 0.12, 0.12);
      } else {
        m.emissive.setRGB(0, 0, 0);
      }
    }

    // Update flying ice blocks with ground telegraph shadows
    for (let i = BOSS.iceBlocks.length - 1; i >= 0; i--) {
      const b = BOSS.iceBlocks[i];
      b.t += dt;
      const u = Math.min(1, b.t / b.dur);
      b.mesh.position.set(
        b.sx + (b.tx - b.sx) * u,
        b.sy * (1 - u) + 0.6 * u + Math.sin(u * Math.PI) * 5.2,
        b.sz + (b.tz - b.sz) * u
      );
      b.mesh.rotation.x += dt * 5; b.mesh.rotation.z += dt * 4;
      if (b.shadow) {
        const s = 0.65 + u * 0.5;
        b.shadow.scale.setScalar(s);
        b.shadow.material.opacity = 0.45 + 0.4 * Math.sin(t * 18);
      }
      if (u >= 1) {
        if (M.spawnBurst) M.spawnBurst(b.tx, 0.5, b.tz, 0x9be8ff, 22, 7.5);
        try { M.AudioSys && M.AudioSys.sfx('boom'); } catch (e) {}
        if (Math.hypot(G.x - b.tx, G.z - b.tz) < 2.7 && G.y < 3.0) {
          const ang = Math.atan2(G.x - b.tx, G.z - b.tz);
          hurtPlayerFromBoss(24, Math.sin(ang) * 10, Math.cos(ang) * 10, 'Hit by Ice Golem block!');
        }
        if (b.mesh.parent) b.mesh.parent.remove(b.mesh);
        if (b.shadow && b.shadow.parent) b.shadow.parent.remove(b.shadow);
        BOSS.iceBlocks.splice(i, 1);
      }
    }

    // Update slippery ice patches + apply icy sliding to player when standing on one!
    let onIce = false;
    for (let i = BOSS.icePatches.length - 1; i >= 0; i--) {
      const p = BOSS.icePatches[i];
      p.life -= dt;
      if (p.life < 2.0) p.mesh.material.opacity = Math.max(0, (p.life / 2.0) * 0.74);
      if (Math.hypot(G.x - p.x, G.z - p.z) < p.r && G.y < 0.8) onIce = true;
      if (p.life <= 0) {
        if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
        BOSS.icePatches.splice(i, 1);
      }
    }
    if (onIce && bossMyChar() !== 'Wither Skeleton') {
      BOSS.slipVx = BOSS.slipVx * 0.92 + (G.vx || 0) * 0.14;
      BOSS.slipVz = BOSS.slipVz * 0.92 + (G.vz || 0) * 0.14;
      G.x += BOSS.slipVx * dt * 0.75;
      G.z += BOSS.slipVz * dt * 0.75;
    } else {
      BOSS.slipVx *= 0.8; BOSS.slipVz *= 0.8;
    }

    // Update enemy snowballs thrown by pumpkin-head snowmen
    for (let i = BOSS.enemySnowballs.length - 1; i >= 0; i--) {
      const sb = BOSS.enemySnowballs[i];
      sb.life -= dt;
      sb.vy -= 11.5 * dt;
      sb.mesh.position.x += sb.vx * dt;
      sb.mesh.position.y += sb.vy * dt;
      sb.mesh.position.z += sb.vz * dt;
      const pos = sb.mesh.position;
      let rm = sb.life <= 0 || pos.y <= 0.12 || snowballHitsCover(pos);
      if (!rm && Math.hypot(pos.x - G.x, pos.z - G.z) < 1.25 && pos.y >= G.y - 0.1 && pos.y <= G.y + 2.4) {
        applyLocalSnowSplat(sb.vx * 0.35, sb.vz * 0.35, 'Pumpkin Snowman');
        hurtPlayerFromBoss(14, sb.vx * 0.35, sb.vz * 0.35, 'Snowballed by Pumpkin Snowmen!');
        rm = true;
      }
      if (rm) {
        if (sb.mesh.parent) sb.mesh.parent.remove(sb.mesh);
        BOSS.enemySnowballs.splice(i, 1);
      }
    }

    // Pumpkin-head snowmen AI: face players, hop slightly, throw snowballs!
    const target = pickGolemTarget();
    for (const sm of state.snowmen) {
      if (!sm.alive) continue;
      if (sm.wobble > 0) sm.wobble = Math.max(0, sm.wobble - dt * 2.4);
      const dx = target.x - sm.x, dz = target.z - sm.z;
      const d = Math.hypot(dx, dz) || 1;
      const yaw = Math.atan2(dx, dz);
      sm.mesh.rotation.y = yaw;
      sm.mesh.rotation.z = sm.wobble > 0 ? Math.sin(sm.wobble * 24) * 0.25 * sm.wobble : 0;
      if (isBossHost() && d > 7.5 && d < 26) {
        sm.x += (dx / d) * 1.4 * dt;
        sm.z += (dz / d) * 1.4 * dt;
        sm.x = Math.max(-16, Math.min(20, sm.x));
        sm.z = Math.max(3.0, Math.min(24, sm.z));
      }
      sm.mesh.position.set(sm.x, Math.abs(Math.sin(t * 4 + sm.id)) * 0.18, sm.z);
      sm.shootCd -= dt;
      if (sm.shootCd <= 0 && d < 24 && BOSS.enemySnowballs.length < 10) {
        sm.shootCd = 2.6 + Math.random() * 1.8;
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), mat(0xf4fbff));
        ball.position.set(sm.x, 1.5, sm.z);
        state.group.add(ball);
        const spd = 13.5;
        const tf = Math.max(0.35, d / spd);
        BOSS.enemySnowballs.push({
          mesh: ball,
          vx: dx / tf,
          vy: (target.y + 1.1 - 1.5) / tf + 0.5 * 11.5 * tf,
          vz: dz / tf,
          life: 2.5
        });
      }
    }

    // Host-authoritative Ice Golem movement & attacks
    if (isBossHost() && BOSS.hackStunT <= 0) {
      const dx = target.x - ig.x, dz = target.z - ig.z;
      const dist = Math.hypot(dx, dz) || 1;
      const yaw = Math.atan2(dx, dz);
      ig.mesh.rotation.y = yaw;

      if (!BOSS.atkType) {
        if (dist > 6.5) {
          const spd = 3.2;
          ig.x = Math.max(-16, Math.min(20, ig.x + (dx / dist) * spd * dt));
          ig.z = Math.max(3.8, Math.min(24, ig.z + (dz / dist) * spd * dt));
          ig.lArm.rotation.x = Math.sin(t * 4.5) * 0.45;
          ig.rArm.rotation.x = -Math.sin(t * 4.5) * 0.45;
        } else {
          ig.lArm.rotation.x *= 0.85; ig.rArm.rotation.x *= 0.85;
        }
        BOSS.atkCd -= dt;
        if (BOSS.atkCd <= 0) {
          const aliveSm = state.snowmen.filter(s => s.alive).length;
          if (aliveSm < 3 && Math.random() < 0.45) BOSS.atkType = 'summon';
          else if (dist < 10 && Math.random() < 0.55) BOSS.atkType = 'stomp';
          else BOSS.atkType = 'throw';
          BOSS.atkT = 0; BOSS.atkDone = false;
          BOSS.atkTarget = { x: target.x, z: target.z };
        }
      } else if (BOSS.atkType === 'throw') {
        BOSS.atkT += dt;
        if (BOSS.atkT < 0.65) {
          ig.rArm.rotation.x = -2.2 * (BOSS.atkT / 0.65);
          if (!BOSS.telegraphMesh && state.group) {
            BOSS.telegraphMesh = new THREE.Mesh(
              new THREE.RingGeometry(0.6, 2.4, 20),
              new THREE.MeshBasicMaterial({ color: 0x3bc8ff, transparent: true, opacity: 0.7, side: THREE.DoubleSide })
            );
            BOSS.telegraphMesh.rotation.x = -Math.PI / 2;
            BOSS.telegraphMesh.position.set(BOSS.atkTarget.x, 0.08, BOSS.atkTarget.z);
            state.group.add(BOSS.telegraphMesh);
          }
        } else {
          ig.rArm.rotation.x = 0.8;
          if (!BOSS.atkDone) {
            BOSS.atkDone = true;
            if (BOSS.telegraphMesh && BOSS.telegraphMesh.parent) { BOSS.telegraphMesh.parent.remove(BOSS.telegraphMesh); BOSS.telegraphMesh = null; }
            spawnTelegraphedIceBlock(BOSS.atkTarget.x, BOSS.atkTarget.z);
            sendNyBoss({ act: 'ice_throw', tx: +BOSS.atkTarget.x.toFixed(2), tz: +BOSS.atkTarget.z.toFixed(2) });
          }
          if (BOSS.atkT > 1.1) { ig.rArm.rotation.x = 0; BOSS.atkType = null; BOSS.atkCd = 2.4; }
        }
      } else if (BOSS.atkType === 'stomp') {
        BOSS.atkT += dt;
        if (BOSS.atkT < 0.55) {
          const p = BOSS.atkT / 0.55;
          ig.lArm.rotation.x = -2.0 * p; ig.rArm.rotation.x = -2.0 * p;
        } else {
          ig.lArm.rotation.x = 0.65; ig.rArm.rotation.x = 0.65;
          if (!BOSS.atkDone) {
            BOSS.atkDone = true;
            spawnIcePatch(ig.x, ig.z);
            sendNyBoss({ act: 'stomp', x: +ig.x.toFixed(2), z: +ig.z.toFixed(2) });
            if (Math.hypot(G.x - ig.x, G.z - ig.z) < 7.5 && G.y < 3.0) {
              const ang = Math.atan2(G.x - ig.x, G.z - ig.z);
              hurtPlayerFromBoss(22, Math.sin(ang) * 11, Math.cos(ang) * 11, 'Stomped by ICE GOLEM!');
            }
          }
          if (BOSS.atkT > 1.2) { ig.lArm.rotation.x = 0; ig.rArm.rotation.x = 0; BOSS.atkType = null; BOSS.atkCd = 2.8; }
        }
      } else if (BOSS.atkType === 'summon') {
        BOSS.atkT += dt;
        ig.lArm.rotation.x = -2.2; ig.rArm.rotation.x = -2.2;
        if (!BOSS.atkDone && BOSS.atkT > 0.5) {
          BOSS.atkDone = true;
          const list = [];
          for (let k = 0; k < 3; k++) {
            const a = (k / 3) * Math.PI * 2 + Math.random();
            list.push({
              id: ++BOSS.nextSnowmanId,
              x: Math.max(-14, Math.min(18, ig.x + Math.cos(a) * 5.2)),
              z: Math.max(4.5, Math.min(22, ig.z + Math.sin(a) * 5.2)),
              hat: k === 0
            });
          }
          spawnSnowmanWave(list, true);
        }
        if (BOSS.atkT > 1.1) { ig.lArm.rotation.x = 0; ig.rArm.rotation.x = 0; BOSS.atkType = null; BOSS.atkCd = 2.8; }
      }

      // Periodic co-op state sync from host
      BOSS.syncT += dt;
      if (BOSS.syncT >= 0.28) {
        BOSS.syncT = 0;
        sendNyBoss({ act: 'state', x: +ig.x.toFixed(2), z: +ig.z.toFixed(2), yaw: +ig.mesh.rotation.y.toFixed(2), hp: BOSS.hp });
      }
    }

    ig.mesh.position.set(ig.x + (BOSS.hackStunT > 0 ? Math.sin(t * 36) * 0.12 : 0), BOSS.hitFlash > 0 ? Math.sin(BOSS.hitFlash * 45) * 0.18 : 0, ig.z);
  }

  // Co-op packet handler for Ice Golem Boss Fight (same arena!)
  if (Coop && Coop.onPacketType) {
    Coop.onPacketType('ny_boss', (m) => {
      if (!state.active || !m) return;
      if (Coop.sameArena && m.id) { const r = Coop.remotes && Coop.remotes.get(m.id); if (r && !Coop.sameArena(r)) return; }
      if (m.act === 'start') {
        if (BOSS.phase !== 'fighting') startGolemFight(false);
      } else if (m.act === 'reset') {
        resetGolemFight(false);
      } else if (m.act === 'hit') {
        if (isBossHost() && BOSS.phase === 'fighting') {
          applyGolemDamage(Number(m.amt) || 10, m.by || 'Friend', { tag: m.tag, color: m.color, crit: !!m.crit }, true);
        }
      } else if (m.act === 'dmg') {
        if (BOSS.phase === 'fighting' && state.iceGolem) {
          BOSS.hp = Math.max(0, Math.min(BOSS.hp, Number(m.hp)));
          BOSS.hitFlash = 0.24;
          state.iceGolem.wobble = 1.0;
          refreshBossHud();
          spawnBossDmgPop(state.iceGolem.x, 6.2, state.iceGolem.z, m.tag || ('-' + (m.amt || 10) + ' 🧊'), m.color || '#9be8ff', !!m.crit);
          if (BOSS.hp <= 0) triggerGolemMelt(m.by || 'Friend', false);
        }
      } else if (m.act === 'state') {
        if (!isBossHost() && BOSS.phase === 'fighting' && state.iceGolem) {
          state.iceGolem.x = Number(m.x) || state.iceGolem.x;
          state.iceGolem.z = Number(m.z) || state.iceGolem.z;
          state.iceGolem.mesh.rotation.y = Number(m.yaw) || 0;
          if (typeof m.hp === 'number') { BOSS.hp = Math.max(0, Math.min(BOSS.hp, m.hp)); refreshBossHud(); }
        }
      } else if (m.act === 'ice_throw') {
        if (BOSS.phase === 'fighting') spawnTelegraphedIceBlock(Number(m.tx) || 0, Number(m.tz) || 10);
      } else if (m.act === 'stomp') {
        if (BOSS.phase === 'fighting') spawnIcePatch(Number(m.x) || 10, Number(m.z) || 10);
      } else if (m.act === 'wave' && Array.isArray(m.list)) {
        if (BOSS.phase === 'fighting') spawnSnowmanWave(m.list, false);
      } else if (m.act === 'sm_hit') {
        if (isBossHost()) {
          const sm = state.snowmen.find(s => s.id === m.sid);
          if (sm && sm.alive) requestSnowmanDamage(sm, Number(m.dmg) || 1);
        }
      } else if (m.act === 'sm_die') {
        const sm = state.snowmen.find(s => s.id === m.sid);
        if (sm && sm.alive) killSnowman(sm, false);
      } else if (m.act === 'hack_stun') {
        if (BOSS.phase === 'fighting') hackStunGolem(Number(m.dur) || 3.0, 0, m.by || 'Wither', false);
      } else if (m.act === 'win') {
        if (BOSS.phase === 'fighting') triggerGolemMelt(m.by || 'Friend', false);
      }
    });
  }

  return { state, build, unmount, update, updateCamera, renderHudActions, openGift, throwSnowball, toggleNewYearSkin, applyLocalSnowSplat, startScene, skipScene, sceneInfo, scene: SC, boss: BOSS, startGolemFight, resetGolemFight, playerMeleeGolem, requestBossDamage, hackStunGolem, spawnIcePatch };
}
