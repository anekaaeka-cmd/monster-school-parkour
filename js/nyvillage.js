// New Year in the Character Village (same village next to Monster School):
// decorations, ice rink with skates + Santa hat, snow field (snowmen + snow castle),
// timed events, and gifts. Loaded by js/village.js (no edits to other files).
import * as THREE from '../vendor/three.module.js';
import { isWinter } from './winter.js';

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

// ---- areas in village-local coordinates (right side, behind the right-hand houses) ----
export const RINK = { x0: 126, x1: 154, z0: -28, z1: 0.5 };   // 28 x 28.5 ice (2x size, in Winter Town Square)
export const FIELD = { x0: 80, x1: 116, z0: -78, z1: -44 };   // snow field (in Winter Town Square)
const inside = (a, x, z, pad = 0) => x > a.x0 - pad && x < a.x1 + pad && z > a.z0 - pad && z < a.z1 + pad;

const LIGHT_COLS = [0xff3b3b, 0x3bff6a, 0x3b8bff, 0xffe03b, 0xff6ad5, 0x6af0ff];
const GIFT_COLS = [0xd7263d, 0x2a9d8f, 0xf4a261, 0x6a4c93, 0x1d4ed8, 0xe63946];

const STICKERS = ['christmas', 'slime_santa', 'hello', 'omg', 'proud', 'peak', 'kaboom', 'zombie_best', 'creeper_lets', 'skelly_lol', 'ghast_careful', 'wither_sword'];
const HATS = [
  { id: 'santa', ico: '🎅', name: 'Santa hat' },
  { id: 'beanie', ico: '🧢', name: 'Winter beanie' },
  { id: 'crown', ico: '👑', name: 'Party crown' },
  { id: 'elf', ico: '🧝', name: 'Elf hat' }
];
const SKIN_COLORS = [
  { id: 'red', ico: '🟥', name: 'Red', hex: 0xd7263d },
  { id: 'green', ico: '🟩', name: 'Green', hex: 0x2e9e44 },
  { id: 'blue', ico: '🟦', name: 'Blue', hex: 0x2a6fdb },
  { id: 'gold', ico: '🟨', name: 'Gold', hex: 0xf2c230 },
  { id: 'pink', ico: '🩷', name: 'Pink', hex: 0xff8fc7 },
  { id: 'white', ico: '⬜', name: 'Snow white', hex: 0xf4f7fb }
];
const BOX_COLORS = [
  { id: 'red', hex: 0xd7263d }, { id: 'green', hex: 0x2e9e44 }, { id: 'blue', hex: 0x2a6fdb },
  { id: 'gold', hex: 0xf2c230 }, { id: 'purple', hex: 0x8e44ad }, { id: 'white', hex: 0xf4f7fb }
];
const BOWS = [
  { id: 'gold', hex: 0xffd23a }, { id: 'red', hex: 0xff3b3b }, { id: 'white', hex: 0xffffff },
  { id: 'blue', hex: 0x4dabf7 }, { id: 'green', hex: 0x51cf66 }
];

const EVENTS = [
  { id: 'santa', at: 10, dur: 60, ico: '🎅', name: 'SANTA GIFT DROP' },
  { id: 'battle', at: 13, dur: 60, ico: '❄️', name: 'SNOWBALL BATTLE' },
  { id: 'contest', at: 17, dur: 60, ico: '⛄', name: 'SNOWMAN CONTEST' }
];

function makeTextTex(lines, bg = '#0f2a4a', fg = '#ffffff', border = '#ffd23a', w = 512, h = 128) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.strokeStyle = border; c.lineWidth = 10; c.strokeRect(6, 6, w - 12, h - 12);
  c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
  const arr = Array.isArray(lines) ? lines : [lines];
  const fs = Math.floor(h / (arr.length + 0.6));
  c.font = '900 ' + fs + 'px system-ui, sans-serif';
  arr.forEach((t, i) => c.fillText(t, w / 2, h * (i + 1) / (arr.length + 1) + h * 0.04));
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeWelcomeNyTex() {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = '#7a1f1f'; c.fillRect(0, 0, 512, 128);
  c.strokeStyle = '#ffe066'; c.lineWidth = 8; c.strokeRect(5, 5, 502, 118);
  c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '900 50px system-ui, sans-serif';
  c.fillText('Welcome', 256, 44);
  c.font = '900 34px system-ui, sans-serif';
  c.fillStyle = '#ffe066';
  c.fillText('🎄 Happy New Year 2027! 🎄', 256, 96);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createNyVillage(M, Coop, ctx, dayNight, V) {
  const { scene, camera, G, W } = M;
  const st = V.getState();
  const HOUSE_DEFS = V.HOUSE_DEFS;
  const DISHES = V.DISHES;

  const ny = {
    built: false,
    root: null,
    group: null,
    decor: null,
    on: false,             // rink skin active
    vx: 0, vz: 0,          // skate velocity (village local)
    prevFacing: 0,
    fall: null,            // { t, getup, cause }
    fallen: 0,
    hat: null, skates: [],
    remoteGear: new Map(),
    balls: [],             // snowballs { mesh, x, z, r, stacked }
    snowmen: [],
    heldBall: null,
    castle: { progress: 0, pieces: [], builders: new Map(), done: false },
    snowballsThrown: [],
    giftsDropped: [],
    wrapped: null,         // wrapped gift in hand
    inbox: [],
    seenGifts: new Set(),
    seenHits: new Set(),
    remoteFalls: new Map(),
    remoteTricks: new Map(),
    ev: null,              // active event
    evDone: {},            // event id -> day index started
    banner: null,
    scores: {},
    santa: null,
    teams: null,
    race: null,
    lastHour: null,
    dayIdx: 0,
    npc: null,
    lights: [],
    toastQ: []
  };

  const inVillageWorld = () => ctx.current === 'village' || ctx.current === 'school';
  const PLX = () => st.rot ? (G.z - st.oz) : (G.x - st.ox);
  const PLZ = () => st.rot ? (st.ox - G.x) : (G.z - st.oz);
  function l2w(lx, lz) { return st.rot ? { x: st.ox - lz, z: st.oz + lx } : { x: lx + st.ox, z: lz + st.oz }; }
  function w2l(wx, wz) { return st.rot ? { x: wz - st.oz, z: st.ox - wx } : { x: wx - st.ox, z: wz - st.oz }; }
  // local velocity <-> world velocity (rot -90: world = (-lz, lx))
  function velToLocal(vx, vz) { return st.rot ? { x: vz, z: -vx } : { x: vx, z: vz }; }
  function velToWorld(vx, vz) { return st.rot ? { x: -vz, z: vx } : { x: vx, z: vz }; }
  const myChar = () => { const p = M.playerMesh && M.playerMesh(); return (p && p.userData && p.userData.name) || 'Wither Skeleton'; };
  const myName = () => (Coop && Coop.nick) || myChar();
  const myId = () => (Coop && Coop.id) || 'me';
  const isWither = (c) => c === 'Wither Skeleton';
  const hours = () => (dayNight && dayNight.getTimeHours ? dayNight.getTimeHours() : 12);
  const coopOn = () => !!(Coop && Coop.active && Coop.send);
  function send(obj) { if (coopOn()) { try { Coop.send(Object.assign({ id: Coop.id }, obj)); } catch (e) {} } }
  function toast(t) { try { M.toast && M.toast(t); } catch (e) {} }
  function sfx(n) { try { M.AudioSys && M.AudioSys.sfx(n); } catch (e) {} }
  function burst(x, y, z, col, n = 14) { try { M.spawnBurst && M.spawnBurst(x, y, z, col, n, 5); } catch (e) {} }

  // ---------------- UI ----------------
  function ensureCss() {
    if (document.getElementById('msp-nyvillage-style')) return;
    const css = document.createElement('style');
    css.id = 'msp-nyvillage-style';
    css.textContent = [
      '#nyBar{position:fixed;right:8px;top:44%;z-index:26;display:flex;flex-direction:column;gap:6px;align-items:flex-end;pointer-events:none;}',
      '#nyBar.hidden{display:none!important;}',
      '#nyBar button{pointer-events:auto;border:2px solid rgba(255,255,255,.55);border-radius:14px;padding:8px 12px;min-height:40px;',
      'background:rgba(20,40,80,.86);color:#fff;font:900 13px system-ui,sans-serif;box-shadow:0 3px 10px rgba(0,0,0,.35);cursor:pointer;}',
      '#nyBar button.red{background:rgba(170,30,40,.9);}',
      '#nyvBanner{position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:40;padding:6px 16px;border-radius:14px;',
      'background:rgba(140,20,30,.92);border:2px solid #ffe066;color:#fff;font:900 15px system-ui,sans-serif;text-align:center;pointer-events:none;max-width:70vw;}',
      '#nyvBanner.hidden{display:none!important;}',
      '#nyvBanner small{display:block;font-size:12px;color:#ffe066;}',
      '#nyScore{position:fixed;left:8px;top:118px;z-index:30;min-width:120px;padding:6px 9px;border-radius:12px;background:rgba(10,20,40,.82);',
      'border:2px solid rgba(255,255,255,.3);color:#fff;font:800 12px/1.35 system-ui,sans-serif;pointer-events:none;}',
      '#nyScore.hidden{display:none!important;}',
      '#nyScore b{color:#ffe066;}',
      '#nyProg{position:fixed;left:50%;bottom:118px;transform:translateX(-50%);z-index:27;width:220px;padding:5px 10px;border-radius:12px;',
      'background:rgba(10,20,40,.85);border:2px solid #bfe3ff;color:#fff;font:900 12px system-ui,sans-serif;text-align:center;pointer-events:none;}',
      '#nyProg.hidden{display:none!important;}',
      '#nyProg .bg{height:9px;border-radius:9px;background:rgba(255,255,255,.18);margin-top:4px;overflow:hidden;}',
      '#nyProg .fl{height:100%;width:0;background:linear-gradient(90deg,#bfe3ff,#fff);}',
      '#nyModal{position:fixed;inset:0;z-index:62;background:rgba(5,8,18,.72);display:flex;align-items:center;justify-content:center;padding:8px;}',
      '#nyModal.hidden{display:none!important;}',
      '.ny-modal{width:min(600px,96vw);max-height:92vh;overflow:auto;background:#111829;border:2px solid rgba(255,255,255,.22);border-radius:16px;color:#fff;font-family:system-ui,sans-serif;}',
      '.ny-head{display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:rgba(255,255,255,.06);font-weight:900;}',
      '.ny-head button{border:none;border-radius:10px;padding:6px 12px;background:#e03131;color:#fff;font:900 12px system-ui;}',
      '.ny-sec{padding:6px 12px 2px;font:900 12px system-ui;color:#ffe066;}',
      '.ny-row{display:flex;flex-wrap:wrap;gap:6px;padding:4px 12px;}',
      '.ny-opt{border:2px solid rgba(255,255,255,.18);border-radius:10px;background:rgba(255,255,255,.06);color:#fff;padding:6px 9px;font:800 12px system-ui;cursor:pointer;min-height:36px;}',
      '.ny-opt.sel{border-color:#5eff7a;background:rgba(94,255,122,.18);}',
      '.ny-sw{width:36px;height:36px;border-radius:10px;border:3px solid rgba(255,255,255,.25);cursor:pointer;}',
      '.ny-sw.sel{border-color:#5eff7a;box-shadow:0 0 0 2px #5eff7a;}',
      '.ny-foot{display:flex;gap:8px;justify-content:flex-end;padding:10px 12px;}',
      '.ny-foot button{border:none;border-radius:12px;padding:9px 14px;font:900 13px system-ui;background:#2f9e44;color:#fff;cursor:pointer;}',
      '#nyGiftPop{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);z-index:63;padding:14px 20px;border-radius:16px;background:rgba(20,20,40,.94);',
      'border:3px solid #ffe066;color:#fff;font:900 16px system-ui;text-align:center;}',
      '#nyGiftPop.hidden{display:none!important;}',
      '@media (max-height:460px){#nyBar{top:40%;}#nyBar button{padding:6px 10px;min-height:36px;font-size:12px;}#nyvBanner{top:58px;font-size:13px;}#nyScore{top:104px;}}'
    ].join('\n');
    document.head.appendChild(css);
  }
  function mkEl(id, html) {
    let el = document.getElementById(id);
    if (!el) { el = document.createElement('div'); el.id = id; el.className = 'hidden'; document.body.appendChild(el); }
    if (html != null) el.innerHTML = html;
    return el;
  }
  ensureCss();
  const barEl = mkEl('nyBar');
  const bannerEl = mkEl('nyvBanner');
  const scoreEl = mkEl('nyScore');
  const progEl = mkEl('nyProg', '<div id="nyProgTxt"></div><div class="bg"><div class="fl" id="nyProgFill"></div></div>');
  const modalEl = mkEl('nyModal');
  const popEl = mkEl('nyGiftPop');
  modalEl.onclick = (e) => { if (e.target === modalEl) closeModal(); };
  let modalKind = null;
  function closeModal() { modalKind = null; modalEl.classList.add('hidden'); }

  // ---------------- BUILD ----------------
  function addSnowCap(parent, x, y, z, sx, sz) {
    box(parent, x, y, z, sx, 0.22, sz, mat(0xf6fbff));
  }

  function garland(parent, pts, sag = 0.35) {
    // pts: array of [x,y,z] corners; bulbs along segments
    let k = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const n = Math.max(2, Math.round(len / 0.9));
      for (let j = 0; j < n; j++) {
        const t = j / n;
        const x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t;
        const y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag;
        const m = basic(LIGHT_COLS[k % LIGHT_COLS.length]);
        const bulb = box(parent, x, y - 0.18, z, 0.2, 0.26, 0.2, m);
        ny.lights.push({ m, base: LIGHT_COLS[k % LIGHT_COLS.length], ph: k * 0.7 });
        k++;
      }
      // wire
      const wire = box(parent, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag * 0.4, (a[2] + b[2]) / 2, 0.05, 0.05, 0.05, mat(0x1d3b1d));
      wire.scale.set(Math.abs(b[0] - a[0]) || 0.05, 0.05, Math.abs(b[2] - a[2]) || 0.05);
    }
  }

  function giftBox(parent, x, y, z, col, bow, s = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    box(g, 0, 0, 0, 0.9 * s, 0.75 * s, 0.9 * s, mat(col));
    box(g, 0, 0, 0, 0.18 * s, 0.77 * s, 0.92 * s, mat(bow));
    box(g, 0, 0, 0, 0.92 * s, 0.77 * s, 0.18 * s, mat(bow));
    box(g, -0.14 * s, 0.75 * s, 0, 0.26 * s, 0.16 * s, 0.12 * s, mat(bow));
    box(g, 0.14 * s, 0.75 * s, 0, 0.26 * s, 0.16 * s, 0.12 * s, mat(bow));
    parent.add(g);
    return g;
  }

  function pineTree(parent, x, z, s = 1, deco = true) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    box(g, 0, 0, 0, 0.7 * s, 1.2 * s, 0.7 * s, mat(0x6b4423));
    const greens = [0x1f7a34, 0x268c3c, 0x2e9e44];
    for (let i = 0; i < 4; i++) {
      const w = (4.2 - i * 0.85) * s;
      box(g, 0, (1.0 + i * 1.15) * s, 0, w, 1.25 * s, w, mat(greens[i % 3]));
      box(g, 0, (2.1 + i * 1.15) * s, 0, w * 0.82, 0.14 * s, w * 0.82, mat(0xf6fbff));
    }
    if (deco) {
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4, r = (1.9 - (i % 4) * 0.38) * s;
        const m = basic(LIGHT_COLS[i % LIGHT_COLS.length]);
        box(g, Math.cos(a) * r, (1.3 + (i % 4) * 1.05) * s, Math.sin(a) * r, 0.26 * s, 0.26 * s, 0.26 * s, m);
        ny.lights.push({ m, base: LIGHT_COLS[i % LIGHT_COLS.length], ph: i });
      }
      const star = box(g, 0, 5.7 * s, 0, 0.7 * s, 0.7 * s, 0.25 * s, basic(0xffe066));
      star.rotation.z = Math.PI / 4;
    }
    parent.add(g);
    return g;
  }

  function snowmanMesh(s = 1) {
    const g = new THREE.Group();
    const snow = mat(0xf8fcff);
    const b1 = new THREE.Mesh(BOX, snow); b1.scale.set(1.3 * s, 1.1 * s, 1.3 * s); b1.position.y = 0.55 * s; g.add(b1);
    const b2 = new THREE.Mesh(BOX, snow); b2.scale.set(0.95 * s, 0.85 * s, 0.95 * s); b2.position.y = 1.5 * s; g.add(b2);
    const b3 = new THREE.Mesh(BOX, snow); b3.scale.set(0.7 * s, 0.65 * s, 0.7 * s); b3.position.y = 2.22 * s; g.add(b3);
    for (const sx of [-0.14, 0.14]) box(g, sx * s, 2.3 * s, 0.36 * s, 0.1 * s, 0.1 * s, 0.04 * s, mat(0x111111));
    box(g, 0, 2.12 * s, 0.36 * s, 0.1 * s, 0.1 * s, 0.5 * s, mat(0xff8c1a));
    box(g, 0, 2.52 * s, 0, 0.76 * s, 0.12 * s, 0.76 * s, mat(0x1b1b22));
    box(g, 0, 2.62 * s, 0, 0.5 * s, 0.45 * s, 0.5 * s, mat(0x1b1b22));
    box(g, 0, 1.55 * s, 0.48 * s, 0.12 * s, 0.12 * s, 0.05 * s, mat(0x222222));
    box(g, 0, 1.3 * s, 0.48 * s, 0.12 * s, 0.12 * s, 0.05 * s, mat(0x222222));
    g.userData.parts3 = [b1, b2, b3];
    return g;
  }

  function buildDecor(root) {
    const d = new THREE.Group();
    d.name = 'NyDecor';
    root.add(d);
    ny.decor = d;
    ny.lights = [];

    // Snow patches on the ground along the street and around houses
    const snowM = mat(0xf3f8ff);
    const patches = [];
    for (let z = 6; z >= -86; z -= 5.5) {
      patches.push([-6.6 - ((Math.abs(z) * 7) % 3) * 0.4, z, 2.2, 3.0]);
      patches.push([6.6 + ((Math.abs(z) * 5) % 3) * 0.4, z + 2.4, 2.4, 2.6]);
    }
    patches.push([-24, -14, 3, 4], [-24, -36, 4, 3], [-24, -56, 3, 4], [24, -14, 3, 3], [25, -36, 3, 4], [-8, -86, 4, 3], [8, -86, 4, 3]);
    for (const [x, z, sx, sz] of patches) box(d, x, 0.0, z, sx, 0.05, sz, snowM);

    // Houses: snow on roofs, icicles, garlands, gifts by the door
    HOUSE_DEFS.forEach((def, hi) => {
      const g = new THREE.Group();
      g.position.set(def.cx, 0, def.cz);
      g.rotation.y = def.yaw;
      d.add(g);
      const totalH = def.floors * def.floorH;
      const roofTop = totalH + 0.55;
      // roof snow (on the top step roof and the lower roof slab edges)
      addSnowCap(g, 0, roofTop + 0.7, 0, def.w - 1.4, def.d - 1.4);
      addSnowCap(g, 0, totalH + 0.55, 0, def.w + 1.3, def.d + 1.3);
      // icicles hanging from the roof edge on the front and sides
      const icM = new THREE.MeshLambertMaterial({ color: 0xc8f0ff, transparent: true, opacity: 0.85 });
      const hw = def.w / 2 + 0.6, hd = def.d / 2 + 0.6;
      for (let u = -hw + 0.6; u <= hw - 0.6; u += 1.1) {
        const hgt = 0.45 + ((Math.round(u * 10) % 3) + 3) % 3 * 0.22;
        box(g, u, totalH + 0.55 - hgt, hd - 0.05, 0.16, hgt, 0.16, icM);
        box(g, u, totalH + 0.55 - hgt * 0.8, -hd + 0.05, 0.16, hgt * 0.8, 0.16, icM);
      }
      for (let u = -hd + 0.8; u <= hd - 0.8; u += 1.3) {
        const hgt = 0.4 + (Math.abs(Math.round(u)) % 3) * 0.2;
        box(g, hw - 0.05, totalH + 0.55 - hgt, u, 0.16, hgt, 0.16, icM);
        box(g, -hw + 0.05, totalH + 0.55 - hgt, u, 0.16, hgt, 0.16, icM);
      }
      // garland around the front wall under the roof line + along the sides
      const gy = Math.min(def.doorH + 1.7, totalH - 0.3);
      const fz = def.d / 2 + 0.12;
      garland(g, [[-def.w / 2, gy, fz], [def.w / 2, gy, fz], [def.w / 2 + 0.1, gy, -def.d / 2], [-def.w / 2 - 0.1, gy, -def.d / 2]], 0.3);
      // wreath above the door (under the name sign)
      const wr = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.16, 6, 12), mat(0x1f7a34));
      wr.position.set(0, def.doorH + 0.1, def.d / 2 + 0.32);
      wr.userData.nyWreath = true;
      // sign is at doorH+0.85 height 1.25 -> covers doorH+0.22..+1.47; put wreath beside instead
      wr.position.set(def.doorW / 2 + 1.7, def.doorH * 0.55, def.d / 2 + 0.3);
      g.add(wr);
      box(g, def.doorW / 2 + 1.7, def.doorH * 0.55 + 0.42, def.d / 2 + 0.36, 0.18, 0.18, 0.1, mat(0xd7263d));
      // gifts beside the front door
      const side = hi % 2 ? -1 : 1;
      giftBox(g, side * (def.doorW / 2 + 1.0), 0, def.d / 2 + 1.3, GIFT_COLS[hi % GIFT_COLS.length], 0xffe066, 1.0);
      giftBox(g, side * (def.doorW / 2 + 2.1), 0, def.d / 2 + 1.1, GIFT_COLS[(hi + 2) % GIFT_COLS.length], 0xffffff, 0.75);
      giftBox(g, side * (def.doorW / 2 + 1.5), 0, def.d / 2 + 2.1, GIFT_COLS[(hi + 4) % GIFT_COLS.length], 0xff6ad5, 0.6);
      // snow piles at the front corners
      box(g, -def.w / 2 - 0.4, 0, def.d / 2 + 0.8, 1.6, 0.5, 1.4, snowM);
      box(g, def.w / 2 + 0.4, 0, def.d / 2 + 0.8, 1.6, 0.5, 1.4, snowM);
    });

    // Decorated trees (the desert cacti/trees around the village): snow + lights + little pines next to them
    const treeSpots = [];
    for (let z = 6; z >= -98; z -= 18) { treeSpots.push([-26, z]); treeSpots.push([30, z]); }
    treeSpots.push([-13, -104], [13, -104]);
    treeSpots.forEach(([x, z], i) => {
      if (x > 31 && inside(FIELD, x, z, 4)) return;
      const px = x + (x < 0 ? 3.2 : -3.2);
      if (px > 31 && (inside(RINK, px, z, 3) || inside(FIELD, px, z, 3))) return;
      pineTree(d, px, z + 4, 0.8, true);
    });

    // Welcome arch with lights + New Year text
    const archZ = 9;
    const welcome = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ map: makeWelcomeNyTex() }));
    welcome.scale.set(9.2, 1.6, 0.27);
    welcome.position.set(0, 5.4, archZ + 0.0);
    d.add(welcome);
    box(d, 0, 6.2, archZ, 9.4, 0.25, 0.5, snowM);
    garland(d, [[-4.3, 5.0, archZ + 0.3], [4.3, 5.0, archZ + 0.3]], 0.6);
    garland(d, [[-4.3, 4.4, archZ - 0.3], [-4.3, 0.3, archZ - 0.3]], 0.0);
    garland(d, [[4.3, 4.4, archZ - 0.3], [4.3, 0.3, archZ - 0.3]], 0.0);
    for (const sx of [-4.3, 4.3]) {
      box(d, sx, 0, archZ + 1.2, 1.0, 0.9, 1.0, mat(0xd7263d));
      box(d, sx, 0.9, archZ + 1.2, 1.05, 0.12, 1.05, mat(0xffffff));
    }

    // Gift-Wrapping Table + Solo Snowman Pal inside the Winter Town Square (front plaza)
    const wt = new THREE.Group();
    wt.position.set(92, 0, 2);
    d.add(wt);
    box(wt, 0, 0, 0, 3.2, 1.0, 1.6, mat(0x8e5c2e));
    box(wt, 0, 1.0, 0, 3.3, 0.08, 1.7, mat(0xd7263d));
    giftBox(wt, -0.85, 1.08, 0, 0x2a9d8f, 0xffe066, 0.65);
    giftBox(wt, 0.75, 1.08, 0.1, 0xf4a261, 0xffffff, 0.55);
    const wtSign = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ map: makeTextTex('🎁 WRAPPING TABLE', '#7a1f1f') }));
    wtSign.scale.set(3.2, 0.75, 0.12);
    wtSign.position.set(0, 2.6, -0.65);
    wt.add(wtSign);
    box(wt, -1.35, 1.08, -0.65, 0.12, 1.35, 0.12, mat(0x6b4423));
    box(wt, 1.35, 1.08, -0.65, 0.12, 1.35, 0.12, mat(0x6b4423));
    ny.wrapTable = { x: 92, z: 2 };

    // Solo NPC friend: a snowman pal next to the wrapping table in Town Square
    const npc = snowmanMesh(0.95);
    npc.position.set(89.2, 0, 3.8);
    d.add(npc);
    ny.npc = { x: 89.2, z: 3.8, mesh: npc, name: 'Snowman Pal' };

    buildRink(d);
    buildField(d);
  }

  function buildRink(d) {
    const g = new THREE.Group();
    d.add(g);
    const cx = (RINK.x0 + RINK.x1) / 2, cz = (RINK.z0 + RINK.z1) / 2;
    const w = RINK.x1 - RINK.x0, dd = RINK.z1 - RINK.z0;
    box(g, cx, 0.0, cz, w + 1.2, 0.08, dd + 1.2, mat(0xdcefff));
    const ice = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: 0x9fd8ff, emissive: 0x1a4a70, emissiveIntensity: 0.25 }));
    ice.scale.set(w, 0.06, dd); ice.position.set(cx, 0.08, cz); g.add(ice);
    // skate marks
    for (let i = 0; i < 10; i++) {
      const m = box(g, RINK.x0 + 2 + (i * 3.1) % (w - 4), 0.11, RINK.z0 + 2 + (i * 5.3) % (dd - 4), 1.6, 0.01, 0.08, basic(0xe8f7ff, { transparent: true, opacity: 0.7 }));
      m.rotation.y = i * 0.7;
    }
    // boards around the rink (low walls), with a gap on the street side (x0) to enter
    const boardM = mat(0xf4f7fb), redM = mat(0xd7263d);
    const bh = 1.0;
    const wall = (x, z, sx, sz) => {
      box(g, x, 0, z, sx, bh, sz, boardM);
      box(g, x, bh, z, sx + 0.04, 0.12, sz + 0.04, redM);
      st.wallBoxes.push({ x0: x - sx / 2 - 0.05, x1: x + sx / 2 + 0.05, y0: 0, y1: bh + 0.2, z0: z - sz / 2 - 0.05, z1: z + sz / 2 + 0.05, ny: true });
      ny.rinkWalls.push({ x, z, sx, sz });
    };
    ny.rinkWalls = [];
    wall(cx, RINK.z0 - 0.3, w + 1.2, 0.4);
    wall(cx, RINK.z1 + 0.3, w + 1.2, 0.4);
    wall(RINK.x1 + 0.3, cz, 0.4, dd + 1.2);
    // street side: two boards with a 4-wide entrance in the middle
    const gap = 4.0;
    const seg = (dd + 1.2 - gap) / 2;
    wall(RINK.x0 - 0.3, RINK.z0 - 0.6 + seg / 2, 0.4, seg);
    wall(RINK.x0 - 0.3, RINK.z1 + 0.6 - seg / 2, 0.4, seg);
    // some icy obstacles in the rink (you can crash into them)
    for (const [ox, oz] of [[cx - 4, cz - 4], [cx + 4, cz + 4]]) {
      box(g, ox, 0.1, oz, 1.2, 1.1, 1.2, new THREE.MeshLambertMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.85 }));
      st.wallBoxes.push({ x0: ox - 0.65, x1: ox + 0.65, y0: 0, y1: 1.2, z0: oz - 0.65, z1: oz + 0.65, ny: true });
      ny.rinkWalls.push({ x: ox, z: oz, sx: 1.2, sz: 1.2 });
    }
    // sign
    const sign = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ map: makeTextTex(['⛸️ ICE RINK ⛸️', 'Skates + Santa hat!'], '#0f2a4a') }));
    sign.scale.set(4.4, 1.2, 0.16);
    sign.position.set(RINK.x0 - 0.9, 2.6, cz);
    sign.rotation.y = Math.PI / 2;
    g.add(sign);
    for (const sz of [cz - 2.6, cz + 2.6]) box(g, RINK.x0 - 0.9, 0, sz, 0.2, 2.2, 0.2, mat(0x6b4423));
    box(g, RINK.x0 - 0.9, 3.2, cz, 0.2, 0.2, 5.4, mat(0x6b4423));
    garland(g, [[RINK.x0 - 0.9, 3.2, cz - 2.6], [RINK.x0 - 0.9, 3.2, cz + 2.6]], 0.4);
  }

  function buildField(d) {
    const g = new THREE.Group();
    d.add(g);
    ny.fieldGroup = g;
    const cx = (FIELD.x0 + FIELD.x1) / 2, cz = (FIELD.z0 + FIELD.z1) / 2;
    box(g, cx, 0.0, cz, FIELD.x1 - FIELD.x0 + 2, 0.07, FIELD.z1 - FIELD.z0 + 2, mat(0xf4f9ff));
    // snow piles
    for (let i = 0; i < 7; i++) {
      const x = FIELD.x0 + 2 + (i * 3.7) % (FIELD.x1 - FIELD.x0 - 4);
      const z = i % 2 ? FIELD.z0 + 1.5 : FIELD.z1 - 1.5;
      box(g, x, 0.05, z, 2.2, 0.7, 1.8, mat(0xffffff));
    }
    const sign = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ map: makeTextTex(['⛄ SNOW FIELD ❄️', 'Roll snowballs · Build the castle'], '#1b4965', '#ffffff', '#bfe3ff', 512, 160) }));
    sign.scale.set(5.2, 1.4, 0.16);
    sign.position.set(FIELD.x0 - 0.8, 2.6, cz);
    sign.rotation.y = Math.PI / 2;
    g.add(sign);
    for (const sz of [cz - 3, cz + 3]) box(g, FIELD.x0 - 0.8, 0, sz, 0.2, 2.0, 0.2, mat(0x6b4423));
    pineTree(g, FIELD.x1 - 1.5, FIELD.z0 + 1.5, 0.9, true);
    pineTree(g, FIELD.x1 - 1.5, FIELD.z1 - 1.5, 0.8, true);

    // 3 snowballs to roll & stack into a real snowman
    ny.balls = [];
    ny.partialStacks = [];
    ny.liftedBall = null;
    [[86, -50], [86, -58], [86, -66]].forEach(([x, z], i) => ny.balls.push(makeBall(g, x, z, i)));
    ny.snowmen = [];

    // castle plot
    ny.castleGroup = new THREE.Group();
    ny.castleGroup.position.set(106, 0, -62);
    g.add(ny.castleGroup);
    buildCastlePieces();
    ny.castle.progress = 0;
    updateCastleVisual();
  }

  function makeBall(parent, x, z, i) {
    const m = new THREE.Mesh(BOX, mat(0xfbfdff));
    const r = 0.45;
    m.scale.set(r * 2, r * 2, r * 2);
    m.position.set(x, r, z);
    parent.add(m);
    return { mesh: m, x, z, r, home: { x, z }, i, stacked: false, roll: 0 };
  }

  // castle pieces, bottom-up: walls, towers, gate
  function buildCastlePieces() {
    const g = ny.castleGroup;
    const snow = mat(0xf3f9ff), snow2 = mat(0xe3f0fb);
    const pieces = [];
    const add = (kind, fn) => { const grp = new THREE.Group(); fn(grp); grp.visible = false; g.add(grp); pieces.push({ kind, grp }); };
    const wallSeg = (grp, x, z, sx, sz) => {
      box(grp, x, 0, z, sx, 2.2, sz, snow);
      const along = sx > sz;
      const len = along ? sx : sz;
      for (let u = -len / 2 + 0.4; u < len / 2; u += 0.9) box(grp, along ? x + u : x, 2.2, along ? z : z + u, along ? 0.5 : sx + 0.05, 0.45, along ? sz + 0.05 : 0.5, snow2);
    };
    // back wall
    add('wall', (grp) => wallSeg(grp, 0, -4, 9, 1.0));
    // side walls
    add('wall', (grp) => wallSeg(grp, -4, 0, 1.0, 8));
    add('wall', (grp) => wallSeg(grp, 4, 0, 1.0, 8));
    // front wall left/right of gate
    add('wall', (grp) => wallSeg(grp, -2.6, 4, 3.0, 1.0));
    add('wall', (grp) => wallSeg(grp, 2.6, 4, 3.0, 1.0));
    const tower = (grp, x, z) => {
      box(grp, x, 0, z, 2.2, 4.2, 2.2, snow);
      for (const [dx, dz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) box(grp, x + dx, 4.2, z + dz, 0.55, 0.55, 0.55, snow2);
      box(grp, x, 4.75, z, 0.1, 1.2, 0.1, mat(0x6b4423));
      box(grp, x + 0.4, 5.35, z, 0.8, 0.5, 0.05, mat(0xd7263d));
    };
    add('tower', (grp) => tower(grp, -4, -4));
    add('tower', (grp) => tower(grp, 4, -4));
    add('tower', (grp) => tower(grp, -4, 4));
    add('tower', (grp) => tower(grp, 4, 4));
    add('gate', (grp) => {
      box(grp, -1.0, 0, 4, 0.5, 2.6, 1.1, snow2);
      box(grp, 1.0, 0, 4, 0.5, 2.6, 1.1, snow2);
      box(grp, 0, 2.2, 4, 2.5, 0.6, 1.1, snow2);
      box(grp, 0, 2.8, 4, 2.6, 0.4, 1.15, snow);
    });
    ny.castle.pieces = pieces;
    // plot marker
    box(g, 0, 0.07, 0, 10.5, 0.03, 10.5, mat(0xe6f1fb));
  }

  function updateCastleVisual() {
    const p = ny.castle.pieces;
    const n = Math.floor(ny.castle.progress * p.length + 1e-6);
    p.forEach((pc, i) => {
      pc.grp.visible = i < n || (ny.castle.progress >= 1);
      if (i === n && ny.castle.progress < 1) {
        // piece under construction: grows with partial progress
        const frac = ny.castle.progress * p.length - n;
        pc.grp.visible = frac > 0.05;
        pc.grp.scale.y = Math.max(0.08, frac);
      } else pc.grp.scale.y = 1;
    });
    ny.castle.done = ny.castle.progress >= 1;
  }

  // ---------------- RINK: SKIN + PHYSICS ----------------
  function addGear(mesh, char) {
    if (!mesh) return null;
    const hi = M.headInfo ? M.headInfo(mesh) : { x: 0, top: 2, s: 0.6, sz: 0.6 };
    const hat = new THREE.Group();
    const hs = Math.max(0.5, hi.s || 0.6);
    const red = mat(0xd7263d), white = mat(0xffffff);
    const brim = new THREE.Mesh(BOX, white); brim.scale.set(hs * 1.15, hs * 0.2, (hi.sz || hs) * 1.15); brim.position.set(hi.x, hi.top + hs * 0.08, 0); hat.add(brim);
    const c1 = new THREE.Mesh(BOX, red); c1.scale.set(hs * 0.95, hs * 0.45, (hi.sz || hs) * 0.95); c1.position.set(hi.x, hi.top + hs * 0.38, -hs * 0.05); hat.add(c1);
    const c2 = new THREE.Mesh(BOX, red); c2.scale.set(hs * 0.6, hs * 0.4, (hi.sz || hs) * 0.6); c2.position.set(hi.x, hi.top + hs * 0.72, -hs * 0.3); c2.rotation.x = -0.5; hat.add(c2);
    const pom = new THREE.Mesh(BOX, white); pom.scale.set(hs * 0.3, hs * 0.3, hs * 0.3); pom.position.set(hi.x, hi.top + hs * 0.85, -hs * 0.62); hat.add(pom);
    hat.userData.noSkin = true;
    mesh.add(hat);
    // the red Santa hat replaces crowns / other hats while on the rink; restored on exit
    const hidden = [];
    const hide = (o) => { if (o && o !== hat && o.visible) { o.visible = false; hidden.push(o); } };
    hide(mesh.userData.skinAcc);
    if (giftHat && giftHat.parent === mesh) hide(giftHat);
    for (const ch of mesh.children) {
      if (ch !== hat && ch.userData && ch.userData.nyGiftHat) hide(ch);
    }
    const skates = [];
    const parts = mesh.userData.parts || {};
    const legs = parts.legs || [];
    const mkSkate = (k) => {
      const sk = new THREE.Group();
      const boot = new THREE.Mesh(BOX, mat(0xf4f7fb)); boot.scale.set(0.3 * k, 0.16 * k, 0.46 * k); boot.position.set(0, 0.1 * k, 0.05 * k); sk.add(boot);
      const blade = new THREE.Mesh(BOX, mat(0xb8c4d0)); blade.scale.set(0.05 * k, 0.1 * k, 0.6 * k); blade.position.set(0, -0.03 * k, 0.05 * k); sk.add(blade);
      const toe = new THREE.Mesh(BOX, mat(0xb8c4d0)); toe.scale.set(0.05 * k, 0.08 * k, 0.06 * k); toe.position.set(0, 0.0, 0.33 * k); sk.add(toe);
      sk.userData.noSkin = true;
      return sk;
    };
    if (legs.length) {
      // attach to the FEET: bottom of the leg (the knee group holds the shin)
      for (const leg of legs) {
        const len = leg.userData.legLen || 0.72;
        const thick = leg.userData.legThick || 0.25;
        const k = Math.max(0.55, Math.min(1.25, thick / 0.25));
        const sk = mkSkate(k);
        if (leg.userData.knee) { sk.position.set(0, -len / 2 + 0.02, 0); leg.userData.knee.add(sk); }
        else { sk.position.set(0, -len + 0.02, 0); leg.add(sk); }
        skates.push(sk);
      }
    } else if (char === 'Ghast') {
      // tiny skates on the tips of two front tentacles
      const tent = parts.tentacles || [];
      for (const t of [tent[0], tent[2]].filter(Boolean)) {
        const sk = mkSkate(0.6);
        sk.position.set(0, -0.9, 0);
        t.add(sk); skates.push(sk);
      }
    } else {
      // Slime: two little skates under the jelly body
      const sk = new THREE.Group();
      for (const sx of [-0.3, 0.3]) {
        const one = mkSkate(0.9); one.position.set(sx, 0.06, 0); sk.add(one);
      }
      sk.position.y = 0;
      mesh.add(sk);
      skates.push(sk);
    }
    return { hat, skates, hidden };
  }
  function removeGear(mesh, gear) {
    if (!gear) return;
    if (gear.hat && gear.hat.parent) gear.hat.parent.remove(gear.hat);
    gear.skates.forEach(s => { if (s.parent) s.parent.remove(s); });
    (gear.hidden || []).forEach(o => { o.visible = true; });
    gear.hidden = [];
  }

  function enterRink() {
    if (ny.on) return;
    ny.on = true;
    const pm = M.playerMesh && M.playerMesh();
    if (ny.gear) removeGear(pm, ny.gear);
    ny.gear = addGear(pm, myChar());
    const v = velToLocal(G.vx, G.vz);
    ny.vx = v.x; ny.vz = v.z;
    ny.prevFacing = G.facing;
    toast('⛸️ Ice rink! You got skates and a Santa hat 🎅');
    sfx('coin');
    send({ t: 'nyr', a: 'gear', on: 1 });
  }
  function exitRink() {
    if (!ny.on) return;
    ny.on = false;
    const pm = M.playerMesh && M.playerMesh();
    removeGear(pm, ny.gear);
    ny.gear = null;
    if (ny.fall) endFall(true);
    resetPose();
    send({ t: 'nyr', a: 'gear', on: 0 });
  }

  function inputLocal() {
    // desired direction from keys / joystick, rotated by camera yaw (same as game.js getMoveVector)
    const kb = M.keybinds || {};
    let mx = 0, mz = 0;
    if (G.keys && (G.keys.has(kb.forward || 'KeyW') || G.keys.has('ArrowUp'))) mz -= 1;
    if (G.keys && (G.keys.has(kb.back || 'KeyS') || G.keys.has('ArrowDown'))) mz += 1;
    if (G.keys && (G.keys.has(kb.left || 'KeyA') || G.keys.has('ArrowLeft'))) mx -= 1;
    if (G.keys && (G.keys.has(kb.right || 'KeyD') || G.keys.has('ArrowRight'))) mx += 1;
    if (Math.hypot(G.joyX || 0, G.joyY || 0) > 0.08) { mx += G.joyX; mz += G.joyY; }
    const len = Math.hypot(mx, mz);
    if (len > 1) { mx /= len; mz /= len; }
    const sin = Math.sin(G.camYaw || 0), cos = Math.cos(G.camYaw || 0);
    const wx = mx * cos + mz * sin;
    const wz = -mx * sin + mz * cos;
    const l = velToLocal(wx, wz);
    const mag = Math.min(1, len);
    const target = 10.6;
    return { x: l.x * target, z: l.z * target, mag };
  }

  let savedPose = null;
  function applyFallPoseToMesh(pm, k) {
    if (!pm) return;
    pm.userData._nyFallPosed = true;
    pm.rotation.x = -Math.PI / 2 * k; // lie flat on the back on the ice!
    pm.rotation.z = 0.12 * k;
    pm.position.y = 0.24 * k;
    const p = pm.userData && pm.userData.parts;
    if (p) {
      if (p.arms && p.arms.length >= 2) {
        p.arms[0].rotation.set(-0.4 * k, 0, -1.15 * k);
        p.arms[1].rotation.set(-0.4 * k, 0,  1.15 * k);
      }
      if (p.legs && p.legs.length >= 2) {
        p.legs[0].rotation.set(0.35 * k, 0, -0.22 * k);
        p.legs[1].rotation.set(0.25 * k, 0,  0.22 * k);
      }
      if (p.head && p.head !== pm) {
        p.head.rotation.x = 0.3 * k;
      }
    }
  }
  function applyFallPose(k) {
    const pm = M.playerMesh && M.playerMesh();
    if (!pm) return;
    if (!savedPose) savedPose = { rx: pm.rotation.x, rz: pm.rotation.z, py: pm.position.y };
    applyFallPoseToMesh(pm, k);
  }
  function resetPose() {
    const pm = M.playerMesh && M.playerMesh();
    if (pm) {
      resetAllLimbs(pm);
      if (savedPose) { pm.rotation.x = savedPose.rx; pm.rotation.z = savedPose.rz || 0; pm.position.y = savedPose.py; }
      pm.userData._nyFallPosed = false;
    }
    savedPose = null;
  }

  // Per-character sitting poses on sledding tubes (bent legs, every character distinct!)
  function applyTubeSitPose(pm, charName, t, sliding) {
    if (!pm) return;
    const name = charName || (pm.userData && pm.userData.name) || '';
    const p = (pm.userData && pm.userData.parts) || {};
    const arms = p.arms || [], legs = p.legs || [], tent = p.tentacles || [];
    const headOk = p.head && p.head !== pm;
    const w = sliding ? Math.sin(t * 7.5) : Math.sin(t * 2.2);
    const w2 = sliding ? Math.cos(t * 5.5) : Math.cos(t * 1.8);
    pm.userData._nyTubePosed = true;

    // Default scale (Slime overrides and resets on exit)
    if (name !== 'Slime' && pm.userData._nySlimeSquash) {
      pm.scale.set(1, 1, 1);
      pm.userData._nySlimeSquash = false;
    }

    if (name === 'Wither Skeleton') {
      // Cross-legged cool pose
      pm.position.y = -0.46;
      pm.rotation.set(-0.1 + w * 0.03, 0, w2 * 0.04);
      if (legs[0]) legs[0].rotation.set(-1.38, 0.25, 0.44);
      if (legs[1]) legs[1].rotation.set(-1.38, -0.25, -0.44);
      if (arms[0]) arms[0].rotation.set(-0.68, 0, 0.28);
      if (arms[1]) arms[1].rotation.set(-0.68, 0, -0.28);
      if (headOk) p.head.rotation.set(0.06, w2 * 0.08, -0.06);
    } else if (name === 'Skeleton') {
      // Leaning way back with both arms thrown UP in excitement!
      pm.position.y = -0.42;
      pm.rotation.set(-0.34 + w * 0.05, 0, w2 * 0.06);
      if (legs[0]) legs[0].rotation.set(-1.22, 0, -0.22);
      if (legs[1]) legs[1].rotation.set(-1.22, 0, 0.22);
      if (arms[0]) arms[0].rotation.set(-2.45 + w * 0.25, 0, -0.35 + w2 * 0.12);
      if (arms[1]) arms[1].rotation.set(-2.45 - w * 0.25, 0, 0.35 - w2 * 0.12);
      if (headOk) p.head.rotation.set(-0.18, 0, w2 * 0.12);
    } else if (name === 'Creeper') {
      // Cute squat on the tube (no arms)
      pm.position.y = -0.22;
      pm.rotation.set(0.14 + w * 0.04, 0, w2 * 0.05);
      if (legs[0]) legs[0].rotation.set(-1.18, 0, -0.14);
      if (legs[1]) legs[1].rotation.set(-1.18, 0, 0.14);
      if (legs[2]) legs[2].rotation.set(0.95, 0, -0.12);
      if (legs[3]) legs[3].rotation.set(0.95, 0, 0.12);
      if (headOk) p.head.rotation.set(0.16, w2 * 0.14, 0);
    } else if (name === 'Enderman') {
      // Super long legs folded high up, gripping tube sides
      pm.position.y = -0.62;
      pm.rotation.set(-0.08 + w * 0.03, 0, w2 * 0.04);
      if (legs[0]) legs[0].rotation.set(-1.68, 0, -0.2);
      if (legs[1]) legs[1].rotation.set(-1.68, 0, 0.2);
      if (arms[0]) arms[0].rotation.set(-0.48, 0, -0.42);
      if (arms[1]) arms[1].rotation.set(-0.48, 0, 0.42);
      if (headOk) p.head.rotation.set(0.12, w2 * 0.1, 0);
    } else if (name === 'Ghast') {
      // Floating-sit over the tube with tentacles trailing behind in the wind!
      pm.position.y = -0.28 + Math.sin(t * 4.2) * 0.09;
      pm.rotation.set(-0.18 + w * 0.05, 0, w2 * 0.06);
      for (let i = 0; i < tent.length; i++) {
        tent[i].rotation.x = (sliding ? 1.05 : 0.65) + Math.sin(t * 6.5 + i * 0.7) * 0.26;
        tent[i].rotation.z = Math.cos(t * 4.0 + i) * 0.12;
      }
    } else if (name === 'Slime') {
      // Flattened squishy pancake hugging the tube!
      pm.userData._nySlimeSquash = true;
      const sq = 1 + (sliding ? Math.sin(t * 9) * 0.06 : Math.sin(t * 3) * 0.03);
      pm.scale.set(1.24 * sq, 0.60 / sq, 1.18 * sq);
      pm.position.y = -0.14;
      pm.rotation.set(0.06, 0, w2 * 0.08);
    } else if (name === 'Zombie') {
      // Hugging knees tight!
      pm.position.y = -0.44;
      pm.rotation.set(0.22 + w * 0.04, 0, w2 * 0.04);
      if (legs[0]) legs[0].rotation.set(-1.46, 0, -0.08);
      if (legs[1]) legs[1].rotation.set(-1.46, 0, 0.08);
      if (arms[0]) arms[0].rotation.set(-1.18, 0.22, 0.44);
      if (arms[1]) arms[1].rotation.set(-1.18, -0.22, -0.44);
      if (headOk) p.head.rotation.set(-0.1, 0, w2 * 0.08);
    } else if (name === 'Zombie Pigman') {
      // Hugging one knee + gripping the tube rim eagerly
      pm.position.y = -0.44;
      pm.rotation.set(0.18 + w * 0.04, 0, w2 * 0.05);
      if (legs[0]) legs[0].rotation.set(-1.42, 0, -0.12);
      if (legs[1]) legs[1].rotation.set(-1.32, 0, 0.18);
      if (arms[0]) arms[0].rotation.set(-1.12, 0.18, 0.38);
      if (arms[1]) arms[1].rotation.set(-0.55, 0, 0.45);
      if (headOk) p.head.rotation.set(0.04, w2 * 0.12, 0.05);
    } else {
      // Herobrine (and any fallback): upright boss pose with arms crossed!
      pm.position.y = -0.44;
      pm.rotation.set(-0.04 + w * 0.02, 0, w2 * 0.03);
      if (legs[0]) legs[0].rotation.set(-1.30, 0, -0.14);
      if (legs[1]) legs[1].rotation.set(-1.30, 0, 0.14);
      if (arms[0]) arms[0].rotation.set(-1.05, 0.25, 0.62);
      if (arms[1]) arms[1].rotation.set(-1.05, -0.25, -0.62);
      if (headOk) p.head.rotation.set(0.04, 0, 0);
    }
  }
  // Full reset of every limb a custom pose may have touched (legs incl. knees, arms, tentacles, head).
  function resetAllLimbs(pm) {
    if (!pm) return;
    const p = pm.userData && pm.userData.parts;
    if (p) {
      for (const l of [...(p.legs || []), ...(p.arms || []), ...(p.tentacles || [])]) {
        l.rotation.set(0, 0, 0);
        if (l.userData.knee) l.userData.knee.rotation.set(0, 0, 0);
      }
      if (p.head && p.head !== pm) p.head.rotation.set(0, 0, 0);
    }
    if (pm.userData && pm.userData._nySlimeSquash) {
      const sc = pm.userData.gameplayScale || 1;
      pm.scale.set(sc, sc, sc);
      pm.userData._nySlimeSquash = false;
    }
    pm.rotation.x = 0; pm.rotation.z = 0;
    pm.position.y = 0;
  }
  function clearTubeSitPose(pm) {
    if (!pm || !pm.userData || !pm.userData._nyTubePosed) return;
    pm.userData._nyTubePosed = false;
    resetAllLimbs(pm);
  }

  // ---- skating animation (v55) ----
  // Lean forward, alternating push-glide leg strokes, arm swing; gentle sway while gliding idle.
  const skatePhase = new WeakMap();
  function applySkatePose(pm, char, speed, dt, t, balance) {
    if (!pm) return;
    const p = (pm.userData && pm.userData.parts) || {};
    const legs = p.legs || [], arms = p.arms || [], tent = p.tentacles || [];
    let ph = skatePhase.get(pm) || 0;
    const moving = speed > 0.35;
    ph += dt * (moving ? 3.2 + speed * 0.55 : 1.6);
    skatePhase.set(pm, ph);
    pm.userData._nySkatePosed = true;
    const amp = moving ? Math.min(1, 0.35 + speed / 9) : 0;
    const wob = balance > 0.55 ? Math.sin(t * 13) * (balance - 0.55) * 0.35 : 0;
    const sway = Math.sin(t * 1.8) * 0.05;
    if (char === 'Ghast') {
      pm.rotation.x = 0.22 * amp + sway * 0.5;
      pm.rotation.z = Math.sin(ph) * 0.12 * amp + wob;
      tent.forEach((tt, i) => { tt.rotation.x = -0.35 * amp + Math.sin(ph + i) * 0.2; });
      return;
    }
    if (!legs.length) {
      // Slime: bouncy side-to-side squish glide
      pm.rotation.z = Math.sin(ph) * 0.16 * Math.max(amp, 0.3) + wob;
      pm.rotation.x = 0.12 * amp;
      pm.position.y = Math.abs(Math.sin(ph)) * 0.08 * amp;
      return;
    }
    pm.rotation.x = (char === 'Wither Skeleton' ? 0.2 : 0.28) * Math.max(amp, moving ? 0 : 0.25) + (moving ? 0 : 0);
    if (!moving) pm.rotation.x = 0.06;
    pm.rotation.z = Math.sin(ph) * 0.07 * amp + sway * (moving ? 0.3 : 1) + wob;
    const sw = Math.sin(ph);
    if (char === 'Creeper') {
      // four legs: diagonal pairs push alternately
      legs.forEach((l, i) => {
        const sgn = (i === 0 || i === 3) ? 1 : -1;
        l.rotation.set(sgn * sw * 0.55 * amp - 0.1, 0, 0);
        if (l.userData.knee) l.userData.knee.rotation.x = Math.max(0, -sgn * sw) * 0.5 * amp;
      });
      return;
    }
    if (legs[0]) {
      legs[0].rotation.set(-0.12 + sw * 0.55 * amp - (sw < 0 ? 0.25 * amp : 0), 0, -0.04);
      if (legs[0].userData.knee) legs[0].userData.knee.rotation.x = Math.max(0, sw) * 0.7 * amp;
    }
    if (legs[1]) {
      legs[1].rotation.set(-0.12 - sw * 0.55 * amp - (sw > 0 ? 0.25 * amp : 0), 0, 0.04);
      if (legs[1].userData.knee) legs[1].userData.knee.rotation.x = Math.max(0, -sw) * 0.7 * amp;
    }
    if (arms.length >= 2) {
      const armAmp = char === 'Zombie' ? 0.25 : 0.6;
      arms[0].rotation.set(-0.35 - sw * armAmp * amp, 0, -0.35 - 0.15 * amp);
      arms[1].rotation.set(-0.35 + sw * armAmp * amp, 0, 0.35 + 0.15 * amp);
      if (char === 'Wither Skeleton') { arms[0].rotation.z = -0.55; arms[1].rotation.z = 0.55; } // graceful
    }
  }
  function clearSkatePose(pm) {
    if (!pm || !pm.userData || !pm.userData._nySkatePosed) return;
    pm.userData._nySkatePosed = false;
    resetAllLimbs(pm);
  }


  // ---- skating tricks (v55) ----
  const TRICKS = [
    { id: 'spin', name: '🌀 SPIN 360!', dur: 1.0 },
    { id: 'axel', name: '💫 AXEL JUMP!', dur: 1.1 },
    { id: 'arabesque', name: '🦩 ARABESQUE!', dur: 1.6 },
    { id: 'crouch', name: '🦆 CROUCH GLIDE!', dur: 1.5 },
    { id: 'pose', name: '⭐ STAR POSE!', dur: 1.3 }
  ];
  let trickBtn = null, trickPop = null;
  function ensureTrickUi() {
    if (trickBtn) return;
    const stl = document.createElement('style');
    stl.textContent = '#nyTrickBtn{position:fixed;right:18px;bottom:300px;z-index:27;padding:9px 16px;border-radius:16px;border:3px solid #fff;background:linear-gradient(135deg,#7b2ff7,#f107a3);color:#fff;font-weight:900;font-size:16px;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.25);touch-action:manipulation;}' +
      '#nyTrickBtn.hidden{display:none;}' +
      '#nyTrickPop{position:fixed;left:50%;top:118px;transform:translateX(-50%);z-index:26;padding:6px 16px;border-radius:14px;background:rgba(123,47,247,.85);border:2px solid #fff;color:#fff;font:900 18px system-ui,sans-serif;text-align:center;pointer-events:none;transition:opacity .25s;white-space:nowrap;}' +
      '#nyTrickPop.hidden{opacity:0;}';
    document.head.appendChild(stl);
    trickBtn = document.createElement('button');
    trickBtn.id = 'nyTrickBtn'; trickBtn.className = 'hidden';
    trickBtn.textContent = '🌀 TRICK';
    const press = (e) => { e.stopPropagation(); e.preventDefault(); doTrick(); };
    trickBtn.addEventListener('pointerdown', press);
    document.body.appendChild(trickBtn);
    trickPop = document.createElement('div');
    trickPop.id = 'nyTrickPop'; trickPop.className = 'hidden';
    document.body.appendChild(trickPop);
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'KeyY' || e.repeat) return;
      if (!ny.built || !inVillageWorld() || !ny.on) return;
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      doTrick();
    });
  }
  function showTrickPop(text) {
    ensureTrickUi();
    trickPop.textContent = text;
    trickPop.classList.remove('hidden');
    clearTimeout(showTrickPop.t);
    showTrickPop.t = setTimeout(() => trickPop.classList.add('hidden'), 1600);
  }
  function doTrick() {
    if (!ny.on || ny.fall || ny.trick || ny.liftRide || ny.sled) return;
    const now = performance.now() / 1000;
    const k = (ny.trickIdx || 0) % TRICKS.length;
    ny.trickIdx = k + 1;
    const def = TRICKS[k];
    ny.trick = { k, t: 0, dur: def.dur };
    ny.combo = (ny.comboAt && now - ny.comboAt < 4.5) ? (ny.combo || 0) + 1 : 1;
    ny.comboAt = now + def.dur;
    const coins = 2 + Math.min(4, ny.combo - 1);
    try { if (window.__msp && window.__msp.addLocalCoins) window.__msp.addLocalCoins(coins); } catch (e) {}
    showTrickPop(def.name + '  +' + coins + ' 🪙' + (ny.combo > 1 ? '  COMBO x' + ny.combo : ''));
    sfx('coin');
    // fast tricks wobble the balance a bit
    const sp = Math.hypot(ny.vx || 0, ny.vz || 0);
    if (sp > 4) {
      ny.balance = Math.min(1, (ny.balance || 0) + 0.06 + Math.min(0.14, (sp - 4) * 0.02));
      if (ny.balance >= 1 && !isWither(myChar())) { ny.trick = null; if (startFall('balance')) { ny.balance = 0; ny.combo = 0; toast('💫 Lost balance during a trick!'); } }
      if (isWither(myChar()) && ny.balance > 0.92) ny.balance = 0.92;
    }
    send({ t: 'nyr', a: 'trick', k });
  }
  function updateTrick(dt) {
    ensureTrickUi();
    const show = ny.on && !ny.fall && !ny.liftRide && !ny.sled;
    trickBtn.classList.toggle('hidden', !show);
    if (ny.trick) {
      ny.trick.t += dt;
      if (ny.trick.t >= ny.trick.dur || !ny.on || ny.fall) {
        ny.trick = null;
        const pm = M.playerMesh && M.playerMesh();
        if (pm && pm.userData._nyTrickPosed) { pm.userData._nyTrickPosed = false; pm.rotation.y = 0; pm.position.y = 0; resetAllLimbs(pm); }
      }
    }
  }
  function applyTrickPose(pm, char, k, u) {
    if (!pm) return;
    const p = (pm.userData && pm.userData.parts) || {};
    const legs = p.legs || [], arms = p.arms || [], tent = p.tentacles || [];
    const ease = Math.sin(Math.min(1, Math.max(0, u)) * Math.PI); // 0 -> 1 -> 0
    pm.userData._nyTrickPosed = true;
    pm.rotation.y = 0;
    const id = TRICKS[k] ? TRICKS[k].id : 'spin';
    const setArms = (x, z) => { if (arms.length >= 2) { arms[0].rotation.set(x, 0, -z); arms[1].rotation.set(x, 0, z); } };
    if (id === 'spin') {
      pm.rotation.y = u * Math.PI * 2;
      pm.rotation.x = 0.05;
      setArms(-0.2, 0.15);
      legs.forEach(l => { l.rotation.set(0, 0, 0); if (l.userData.knee) l.userData.knee.rotation.x = 0; });
    } else if (id === 'axel') {
      pm.position.y = Math.sin(Math.min(1, u) * Math.PI) * 1.3;
      pm.rotation.y = u * Math.PI * 2;
      pm.rotation.x = 0.1;
      legs.forEach((l, i) => { l.rotation.set(-0.5 * ease, 0, 0); if (l.userData.knee) l.userData.knee.rotation.x = 1.0 * ease; });
      setArms(-0.6, 0.3);
    } else if (id === 'arabesque') {
      pm.rotation.x = 0.55 * ease;
      if (legs.length >= 2 && char !== 'Creeper') {
        legs[0].rotation.set(-0.1, 0, 0);
        legs[1].rotation.set(1.35 * ease, 0, 0.1);
        if (legs[1].userData.knee) legs[1].userData.knee.rotation.x = 0;
      } else legs.forEach((l, i) => { l.rotation.set((i >= 2 ? 0.9 : -0.3) * ease, 0, 0); });
      setArms(-0.3, 1.35 * ease + 0.1);
      tent.forEach((t, i) => { t.rotation.x = (i % 2 ? 0.8 : -0.5) * ease; });
    } else if (id === 'crouch') {
      pm.position.y = -0.45 * ease;
      pm.rotation.x = 0.35 * ease;
      legs.forEach(l => { l.rotation.set(-1.25 * ease, 0, 0); if (l.userData.knee) l.userData.knee.rotation.x = 2.1 * ease; });
      setArms(-1.2 * ease, 0.1);
      if (!legs.length) pm.scale.y = 1 - 0.4 * ease;
    } else {
      // star pose: arms up wide, legs apart
      pm.rotation.x = -0.08 * ease;
      setArms(-2.6 * ease, 0.55 * ease + 0.1);
      if (legs.length >= 2) { legs[0].rotation.set(0, 0, -0.45 * ease); legs[1].rotation.set(0, 0, 0.45 * ease); }
      tent.forEach((t, i) => { t.rotation.z = (i % 2 ? 0.6 : -0.6) * ease; });
    }
  }
  function clearTrickPose(pm) {
    if (!pm || !pm.userData || !pm.userData._nyTrickPosed) return;
    pm.userData._nyTrickPosed = false;
    pm.rotation.y = 0;
    pm.position.y = 0;
    if (!pm.userData._nySlimeSquash) { const sc = pm.userData.gameplayScale || 1; pm.scale.y = sc; }
    resetAllLimbs(pm);
  }

  // ---- chairlift sitting pose (v56): the same sitting pose as the village chairs ----
  // Rider faces the travel direction (uphill), hips on the seat, thighs forward, shins hanging
  // down in front of the seat edge, hands on the lap / safety bar. Ghast rests on the seat.
  function applyLiftSitPose(mesh, root) {
    const V = window.__mspVillage;
    if (!mesh || !V || !V.applySitPose) return;
    const r = root || mesh.parent;
    const rootY = r ? r.position.y : 0;
    // local player root is placed AT the seat top; remote roots likewise (chair seat = root y)
    const seatTop = rootY;
    mesh.userData._nyLiftPosed = true;
    V.applySitPose(mesh, seatTop, seatTop - 3.0, rootY, { backClear: 0.38, frontEdge: 0.45 });
    // sit a little back so the back rests against the backrest (backrest is at -Z in rider local space)
    const name = mesh.userData.name || '';
    if (name !== 'Ghast') mesh.position.z = -0.10;
  }
  function clearLiftSitPose(mesh) {
    if (!mesh || !mesh.userData || !mesh.userData._nyLiftPosed) return;
    mesh.userData._nyLiftPosed = false;
    const V = window.__mspVillage;
    if (V && V.clearSitPose) V.clearSitPose(mesh);
    mesh.position.z = 0;
    resetAllLimbs(mesh);
  }

  // Apply rink fall & tube sitting poses directly before WebGL render (AFTER game.js animateCharacter()!)
  function applyNyPoses() {
    if (!ny.built || !inVillageWorld()) return;
    const tnow = performance.now() / 1000;
    const pm = M.playerMesh && M.playerMesh();
    if (pm) {
      if (ny.sled) {
        applyTubeSitPose(pm, myChar(), tnow, !!ny.sled.started && !ny.sled.done);
      } else {
        if (pm.userData && pm.userData._nyTubePosed) clearTubeSitPose(pm);
        if (ny.liftRide) {
          if (pm.userData && pm.userData._nyTubePosed) clearTubeSitPose(pm);
          applyLiftSitPose(pm);
        } else if (pm.userData && pm.userData._nyLiftPosed) {
          clearLiftSitPose(pm);
        }
        if (ny.fall) {
          const f = ny.fall;
          const k = f.t < 0.25 ? f.t / 0.25 : (f.t > f.down ? Math.max(0, 1 - (f.t - f.down) / f.getup) : 1);
          applyFallPoseToMesh(pm, k);
        } else if (pm.userData && pm.userData._nyFallPosed) {
          pm.userData._nyFallPosed = false;
          resetAllLimbs(pm);
        }
        if (ny.on && !ny.fall && !ny.liftRide && !ny.sled) {
          applySkatePose(pm, myChar(), Math.hypot(ny.vx, ny.vz), ny.frameDt || 0.016, tnow, ny.balance || 0);
          if (ny.trick) applyTrickPose(pm, myChar(), ny.trick.k, ny.trick.t / ny.trick.dur);
          else clearTrickPose(pm);
        } else {
          if (pm.userData && pm.userData._nySkatePosed) clearSkatePose(pm);
          clearTrickPose(pm);
        }
      }
    }
    if (Coop && Coop.remotes) {
      Coop.remotes.forEach((r, id) => {
        if (!r || !r.mesh) return;
        const ride = ny.remoteRide && ny.remoteRide.get(id);
        if (ride !== undefined) {
          const rChar = (typeof ride === 'object' && ride.char) ? ride.char : (r.char || '');
          const lp = w2l(r.root.position.x, r.root.position.z);
          const sliding = lp.z > HILL.top - 1.5 && lp.z < HILL.bot + 2.0;
          applyTubeSitPose(r.mesh, rChar, tnow, sliding);
        } else if (ny.remoteLift && ny.remoteLift.has(id)) {
          if (r.mesh.userData && r.mesh.userData._nyTubePosed) clearTubeSitPose(r.mesh);
          applyLiftSitPose(r.mesh, r.root);
        } else if (r.mesh.userData && r.mesh.userData._nyLiftPosed && !(ny.remoteRide && ny.remoteRide.get(id) !== undefined)) {
          clearLiftSitPose(r.mesh);
        } else if (r.mesh.userData && r.mesh.userData._nyTubePosed) {
          clearTubeSitPose(r.mesh);
        }
        const rf = ny.remoteFalls && ny.remoteFalls.get(id);
        const rlp = w2l(r.root.position.x, r.root.position.z);
        const rOnIce = inside(RINK, rlp.x, rlp.z, 0.3) && r.root.position.y < 3;
        if (!rf && rOnIce && ride === undefined && !(ny.remoteLift && ny.remoteLift.has(id))) {
          const prev = r.mesh.userData._nyLastPos;
          const cur = { x: r.root.position.x, z: r.root.position.z };
          const sp = prev ? Math.hypot(cur.x - prev.x, cur.z - prev.z) / Math.max(0.001, ny.frameDt || 0.016) : 0;
          r.mesh.userData._nyLastPos = cur;
          r.mesh.userData._nySp = (r.mesh.userData._nySp || 0) * 0.8 + Math.min(sp, 14) * 0.2;
          applySkatePose(r.mesh, r.char || '', r.mesh.userData._nySp, ny.frameDt || 0.016, tnow, 0);
        } else if (r.mesh.userData && r.mesh.userData._nySkatePosed) {
          clearSkatePose(r.mesh);
        }
        const rt = ny.remoteTricks && ny.remoteTricks.get(id);
        if (rt && rOnIce && !rf) {
          const u = (tnow - rt.at) / TRICKS[rt.k].dur;
          if (u >= 1) { ny.remoteTricks.delete(id); clearTrickPose(r.mesh); }
          else applyTrickPose(r.mesh, r.char || '', rt.k, u);
        } else if (rt) { ny.remoteTricks.delete(id); clearTrickPose(r.mesh); }
        else clearTrickPose(r.mesh);
        if (rf) {
          const el = tnow - rf.at;
          if (el >= 1.7) { ny.remoteFalls.delete(id); resetAllLimbs(r.mesh); }
          else {
            const k = el < 0.25 ? el / 0.25 : (el > 1.1 ? Math.max(0, 1 - (el - 1.1) / 0.6) : 1);
            applyFallPoseToMesh(r.mesh, k);
          }
        }
      });
    }
  }
  if (M.renderer) {
    const prevRender = M.renderer.render.bind(M.renderer);
    M.renderer.render = function (sc, cam, ...args) {
      if (sc === scene) { try { applyNyPoses(); } catch (e) {} }
      return prevRender(sc, cam, ...args);
    };
  }

  function startFall(cause, fromRemote = false) {
    if (ny.fall) return false;
    if (isWither(myChar())) {
      if (!fromRemote) toast('😎 Wither Skeleton never falls!');
      return false;
    }
    ny.fall = { t: 0, cause, down: 1.1, getup: 0.6 };
    ny.fallen++;
    sfx('fall');
    toast(cause === 'snowball' ? '❄️ Hit by a snowball! You fell!' : '💫 You slipped and fell!');
    send({ t: 'nyr', a: 'fell', c: cause });
    return true;
  }
  function endFall() {
    ny.fall = null;
    resetPose();
  }

  // ---- balance meter (v55) ----
  let balEl = null, balFill = null, balHint = null;
  function ensureBalanceUi() {
    if (balEl) return;
    const stl = document.createElement('style');
    stl.textContent = '#nyBalance{position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:25;width:170px;padding:5px 8px 6px;border-radius:12px;background:rgba(15,30,60,.72);border:2px solid rgba(255,255,255,.7);color:#fff;font:900 12px system-ui,sans-serif;text-align:center;pointer-events:none;}' +
      '#nyBalance.hidden{display:none;}#nyBalance .trk{height:9px;border-radius:6px;background:rgba(255,255,255,.25);overflow:hidden;margin-top:3px;}' +
      '#nyBalance .fil{height:100%;width:0%;background:linear-gradient(90deg,#5eff7a,#ffe066,#ff4d4d);transition:width .08s linear;}';
    document.head.appendChild(stl);
    balEl = document.createElement('div'); balEl.id = 'nyBalance'; balEl.className = 'hidden';
    balEl.innerHTML = '<span class="lbl">⛸️ Balance</span><div class="trk"><div class="fil"></div></div><div class="hint"></div>';
    document.body.appendChild(balEl);
    balFill = balEl.querySelector('.fil'); balHint = balEl.querySelector('.hint');
  }
  function updateBalanceUi() {
    ensureBalanceUi();
    const show = ny.on && inVillageWorld() && G.state === 'playing';
    balEl.classList.toggle('hidden', !show);
    if (!show) return;
    const b = ny.fall ? 1 : (ny.balance || 0);
    balFill.style.width = Math.round(b * 100) + '%';
    const hint = ny.fall ? '🧍 Stop moving to stand up!' : (b > 0.45 ? '⚠️ Stop to keep balance!' : '');
    if (balHint.textContent !== hint) balHint.textContent = hint;
    balEl.querySelector('.lbl').textContent = isWither(myChar()) ? '⛸️ Balance: Wither never falls 😎' : '⛸️ Balance';
  }

  function updateRink(dt) {
    ny.frameDt = dt;
    updateBalanceUi();
    const px = PLX(), pz = PLZ();
    const onIce = inside(RINK, px, pz, 0.3) && G.y < 3;
    if (onIce && !ny.on) enterRink();
    if (!onIce && ny.on) exitRink();
    updateTrick(dt);

    // remote gear visuals
    if (Coop && Coop.remotes) {
      Coop.remotes.forEach((r, id) => {
        const lp = w2l(r.root.position.x, r.root.position.z);
        const want = inside(RINK, lp.x, lp.z, 0.3) && r.root.position.y < 3;
        const cur = ny.remoteGear.get(id);
        if (want && (!cur || cur.mesh !== r.mesh)) {
          if (cur) removeGear(cur.mesh, cur.gear);
          ny.remoteGear.set(id, { mesh: r.mesh, gear: addGear(r.mesh, r.char) });
        } else if (!want && cur) {
          removeGear(cur.mesh, cur.gear);
          ny.remoteGear.delete(id);
        }
      });
    }

    if (ny.fall) {
      const f = ny.fall;
      f.t += dt;
      const k = f.t < 0.25 ? f.t / 0.25 : (f.t > f.down ? Math.max(0, 1 - (f.t - f.down) / f.getup) : 1);
      applyFallPose(k);
      // slide while fallen
      ny.vx *= Math.max(0, 1 - 1.2 * dt);
      ny.vz *= Math.max(0, 1 - 1.2 * dt);
      const wv = velToWorld(ny.vx, ny.vz);
      G.vx = wv.x; G.vz = wv.z;
      // domino: knock down players in front
      dominoCheck();
      // v55: after falling you must hold still for ~1 s to stand back up
      const inpF = inputLocal();
      if (inpF.mag < 0.08) f.still = (f.still || 0) + dt; else f.still = 0;
      if (f.t >= f.down && f.still >= 1.0) endFall();
      else if (f.t >= f.down && !f.hinted) { f.hinted = true; toast('🧍 Stop moving for 1 second to stand up!'); }
      return;
    }

    if (!ny.on) { ny.balance = 0; return; }
    // slippery physics: our own velocity follows input slowly (momentum), keeps gliding
    const inp = inputLocal();
    const inSpeed = inp.mag * 10.6;
    const grip = G.onGround ? 1.6 : 0.6; // low = slippery
    // sharp turn detection at high speed
    const sp = Math.hypot(ny.vx, ny.vz);
    if (inSpeed > 1.0 && sp > 6.5) {
      const dot = (ny.vx * inp.x + ny.vz * inp.z) / (sp * inSpeed);
      if (dot < -0.35) startFall('turn');
    }
    ny.vx += (inp.x - ny.vx) * Math.min(1, grip * dt);
    ny.vz += (inp.z - ny.vz) * Math.min(1, grip * dt);
    if (inp.mag < 0.05) { // glide to a stop slowly
      ny.vx *= Math.max(0, 1 - 0.35 * dt);
      ny.vz *= Math.max(0, 1 - 0.35 * dt);
    }
    const maxS = 12.5;
    const ns = Math.hypot(ny.vx, ny.vz);
    if (ns > maxS) { ny.vx *= maxS / ns; ny.vz *= maxS / ns; }
    const wv = velToWorld(ny.vx, ny.vz);
    G.vx = wv.x; G.vz = wv.z;

    // balance: builds while you keep moving (faster with RUN); release the joystick / keys to steady yourself
    {
      const inpNow = inputLocal();
      const trying = inpNow.mag > 0.08;
      const sprint = !!(G.running || G.touchSprint);
      ny.balance = ny.balance || 0;
      if (trying) ny.balance += dt * (sprint ? 0.2 : 0.11) * (0.6 + 0.4 * inpNow.mag);
      else ny.balance -= dt * 0.55;
      ny.balance = Math.max(0, Math.min(1, ny.balance));
      if (ny.balance >= 1 && !isWither(myChar())) {
        if (startFall('balance')) { ny.balance = 0; toast('💫 Lost balance! Stop moving to stand up.'); }
      }
      if (isWither(myChar()) && ny.balance > 0.92) ny.balance = 0.92; // wobbles but never falls
    }

    // crash into boards/obstacles at speed
    const speed = Math.hypot(ny.vx, ny.vz);
    if (speed > 4.5 && ny.rinkWalls) {
      for (const w of ny.rinkWalls) {
        const dx = Math.max(Math.abs(px - w.x) - w.sx / 2, 0);
        const dz = Math.max(Math.abs(pz - w.z) - w.sz / 2, 0);
        if (Math.hypot(dx, dz) < 0.75) {
          if (startFall('crash')) { ny.vx *= -0.25; ny.vz *= -0.25; }
          break;
        }
      }
    }
  }

  function dominoCheck() {
    if (!Coop || !Coop.remotes || !ny.fall) return;
    const sp = Math.hypot(ny.vx, ny.vz);
    const px = PLX(), pz = PLZ();
    let fx, fz;
    if (sp > 0.4) { fx = ny.vx / sp; fz = ny.vz / sp; }
    else { const fl = velToLocal(Math.sin(G.facing), Math.cos(G.facing)); fx = fl.x; fz = fl.z; }
    Coop.remotes.forEach((r, id) => {
      const lp = w2l(r.root.position.x, r.root.position.z);
      const dx = lp.x - px, dz = lp.z - pz;
      const d = Math.hypot(dx, dz);
      if (d > 2.0 || d < 0.01) return;
      const front = (dx * fx + dz * fz) / d;
      if (front < 0.35) return;
      ny.dominoSent = ny.dominoSent || new Map();
      const last = ny.dominoSent.get(id) || 0;
      if (performance.now() - last < 2500) return;
      ny.dominoSent.set(id, performance.now());
      send({ t: 'nyr', a: 'domino', to: id });
    });
  }

  // ---------------- SNOW FIELD ----------------
  function fieldActive() { return inside(FIELD, PLX(), PLZ(), 0.5); }

  function nearestBall(exclude) {
    const px = PLX(), pz = PLZ();
    let best = null, bd = 1e9;
    for (const b of ny.balls) {
      if (b.stacked || b === exclude) continue;
      const d = Math.hypot(px - b.x, pz - b.z) - b.r;
      if (d < 1.8 && d < bd) { bd = d; best = b; }
    }
    return best;
  }

  function pickupBall(b) {
    if (!b || b.stacked) return;
    ny.heldBall = null;
    ny.liftedBall = b;
    sfx('jump');
    toast('✋ Carrying snowball! Walk near a bigger ball and press ⬆️ PUT ON TOP.');
  }

  function dropLiftedBall() {
    const b = ny.liftedBall;
    if (!b) return;
    const f = G.facing;
    const fl = velToLocal(Math.sin(f), Math.cos(f));
    b.x = Math.max(FIELD.x0 + b.r, Math.min(FIELD.x1 - b.r, PLX() + fl.x * (b.r + 0.8)));
    b.z = Math.max(FIELD.z0 + b.r, Math.min(FIELD.z1 - b.r, PLZ() + fl.z * (b.r + 0.8)));
    b.mesh.position.set(b.x, b.r + 0.05, b.z);
    send({ t: 'nyr', a: 'ball', i: b.i, x: +b.x.toFixed(2), z: +b.z.toFixed(2), r: +b.r.toFixed(2) });
    ny.liftedBall = null;
  }

  function findStackTarget(held) {
    if (!held) return null;
    const px = PLX(), pz = PLZ();
    let best = null, bd = 3.6;
    for (const ps of (ny.partialStacks || [])) {
      const topR = ps.balls[ps.balls.length - 1].r;
      if (held.r > topR + 0.04) continue;
      const d = Math.hypot(px - ps.x, pz - ps.z);
      if (d < bd) { bd = d; best = { kind: 'partial', ps, topR, topY: ps.topY, x: ps.x, z: ps.z }; }
    }
    for (const b of ny.balls) {
      if (b.stacked || b === held) continue;
      if (held.r > b.r + 0.04) continue;
      const d = Math.hypot(px - b.x, pz - b.z);
      if (d < bd) { bd = d; best = { kind: 'ball', ball: b, topR: b.r, topY: b.r * 2 + 0.05, x: b.x, z: b.z }; }
    }
    return best;
  }

  function applyStackOnTop(held, target, sendNet = true) {
    if (!held || !target) return false;
    if (held.r > target.topR + 0.04) {
      toast('⛄ Top snowball must be smaller than the bottom ball! Roll the bottom one bigger.');
      sfx('bounce');
      return false;
    }
    if (target.kind === 'ball') {
      const base = target.ball;
      base.stacked = true;
      held.stacked = true;
      const y2 = base.r * 2 + held.r * 0.88 + 0.05;
      held.x = base.x; held.z = base.z;
      held.mesh.position.set(base.x, y2, base.z);
      held.mesh.rotation.set(0, 0, 0);
      const ps = { x: base.x, z: base.z, balls: [base, held], topY: y2 + held.r };
      ny.partialStacks = ny.partialStacks || [];
      ny.partialStacks.push(ps);
      ny.liftedBall = null;
      sfx('checkpoint');
      const w = l2w(base.x, base.z);
      burst(w.x, y2, w.z, 0xffffff, 12);
      toast('⛄ 2 balls stacked! Put 1 smaller ball on top to finish the snowman!');
      if (sendNet) send({ t: 'nyr', a: 'stack2', hi: held.i, bi: base.i, x: +base.x.toFixed(2), z: +base.z.toFixed(2), hr: +held.r.toFixed(2), br: +base.r.toFixed(2) });
      return true;
    } else if (target.kind === 'partial') {
      const ps = target.ps;
      held.stacked = true;
      const balls3 = [...ps.balls, held];
      ny.partialStacks = (ny.partialStacks || []).filter(p => p !== ps);
      ny.liftedBall = null;
      finishStackedSnowman(ps.x, ps.z, balls3, myId(), myName(), true);
      if (sendNet) send({ t: 'nyr', a: 'snowman', x: +ps.x.toFixed(2), z: +ps.z.toFixed(2), rs: balls3.map(b => +b.r.toFixed(2)), by: myName() });
      return true;
    }
    return false;
  }

  function finishStackedSnowman(x, z, balls, owner, ownerName, awardSelf = false) {
    const sizes = balls.map(b => b.r || 0.5).sort((a, b) => b - a);
    const s = Math.max(0.75, Math.min(1.55, (sizes[0] || 0.7) / 0.78));
    balls.forEach(b => { if (b && b.mesh) { b.stacked = true; b.mesh.visible = false; } });
    const m = snowmanMesh(s);
    m.position.set(x, 0.05, z);
    ny.fieldGroup.add(m);
    const size = sizes.reduce((a, b) => a + b, 0) * s;
    ny.snowmen.push({ mesh: m, x, z, size, owner, ownerName, balls });
    ny.heldBall = null;
    ny.liftedBall = null;
    toast('⛄ Snowman complete! Face, arms & hat added! Size ' + size.toFixed(1));
    sfx('checkpoint');
    const w = l2w(x, z);
    burst(w.x, 1.8, w.z, 0xffffff, 22);
    if (awardSelf && ny.ev && ny.ev.id === 'contest') addScore(myId(), myName(), size, true);
    const freeCnt = ny.balls.filter(b => !b.stacked).length;
    if (freeCnt < 3 && ny.fieldGroup) {
      const baseIdx = ny.balls.length;
      [[86, -50], [86, -58], [86, -66]].forEach(([bx, bz], k) => {
        ny.balls.push(makeBall(ny.fieldGroup, bx + (ny.snowmen.length % 3) * 2.5, bz, baseIdx + k));
      });
    }
  }

  function putBallOnTop() {
    if (!ny.liftedBall) return false;
    const target = findStackTarget(ny.liftedBall);
    if (!target) { toast('⛄ Walk closer to a bigger snowball!'); return false; }
    return applyStackOnTop(ny.liftedBall, target, true);
  }

  function stackSnowman() {
    if (ny.liftedBall) return putBallOnTop();
    toast('⛄ Pick up a smaller snowball and press ⬆️ PUT ON TOP near a bigger ball!');
  }

  function makeSnowman(x, z, balls, owner, ownerName) {
    finishStackedSnowman(x, z, balls || [{ r: 0.9 }, { r: 0.65 }, { r: 0.45 }], owner, ownerName, false);
  }

  function updateBalls(dt) {
    const px = PLX(), pz = PLZ();
    if (ny.liftedBall) {
      const b = ny.liftedBall;
      const f = G.facing;
      const fl = velToLocal(Math.sin(f), Math.cos(f));
      b.x = px + fl.x * (b.r + 0.55);
      b.z = pz + fl.z * (b.r + 0.55);
      b.mesh.position.set(b.x, Math.max(1.25, (G.y || 0) + 1.25), b.z);
      b.mesh.scale.set(b.r * 2, b.r * 2, b.r * 2);
      return;
    }
    if (ny.heldBall) {
      const b = ny.heldBall;
      const f = G.facing;
      const fw = { x: Math.sin(f), z: Math.cos(f) };
      const fl = velToLocal(fw.x, fw.z);
      const tx = px + fl.x * (b.r + 0.7), tz = pz + fl.z * (b.r + 0.7);
      const dx = tx - b.x, dz = tz - b.z;
      b.x += dx * Math.min(1, 10 * dt);
      b.z += dz * Math.min(1, 10 * dt);
      b.x = Math.max(FIELD.x0 + b.r, Math.min(FIELD.x1 - b.r, b.x));
      b.z = Math.max(FIELD.z0 + b.r, Math.min(FIELD.z1 - b.r, b.z));
      const sp = Math.hypot(G.vx, G.vz);
      if (sp > 0.5) {
        b.roll += sp * dt;
        b.r = Math.min(1.25, b.r + sp * dt * 0.045);
      }
      b.mesh.position.set(b.x, b.r + 0.05, b.z);
      b.mesh.scale.set(b.r * 2, b.r * 2, b.r * 2);
      b.mesh.rotation.x = b.roll;
      if (Math.hypot(px - b.x, pz - b.z) > b.r + 2.6 || !fieldActive()) ny.heldBall = null;
      ny.syncT = (ny.syncT || 0) + dt;
      if (ny.syncT > 0.25) { ny.syncT = 0; send({ t: 'nyr', a: 'ball', i: b.i, x: +b.x.toFixed(2), z: +b.z.toFixed(2), r: +b.r.toFixed(2) }); }
    }
  }

  // castle building
  function nearCastle() {
    return Math.hypot(PLX() - 106, PLZ() + 62) < 8.5 && fieldActive();
  }
  function builderRate(char) {
    // progress per game hour
    if (isWither(char)) return 1 / 0.5;        // Wither: half an in-game hour
    return 1 / 8;                               // others: ~8 in-game hours (morning until evening)
  }
  function updateCastle(dt) {
    if (ny.castle.done) { ny.building = false; return; }
    const h = hours();
    let dh = 0;
    if (ny.lastBuildHour != null) {
      dh = h - ny.lastBuildHour;
      if (dh < -12) dh += 24;
      if (dh < 0 || dh > 3) dh = 0;
    }
    ny.lastBuildHour = h;
    // clock paused (or frozen): keep building at the normal clock rate, 1 game hour = 25 s
    if (dh === 0 && h === ny.prevClockH) { ny.frozenT = (ny.frozenT || 0) + dt; if (ny.frozenT > 0.5) dh = dt * 24 / 600; }
    else ny.frozenT = 0;
    ny.prevClockH = h;
    // helpers: remote players building (recent)
    const now = performance.now();
    let helpers = 0;
    ny.castle.builders.forEach((t) => { if (now - t < 1500) helpers++; });
    let rate = 0;
    if (ny.building && nearCastle()) rate += builderRate(myChar());
    // remote builders: assume normal speed unless wither (sent)
    ny.castle.builders.forEach((t, id) => { if (now - t < 1500) rate += (ny.castle.builderChar.get(id) && isWither(ny.castle.builderChar.get(id))) ? 2 : 1 / 8; });
    const workers = (ny.building && nearCastle() ? 1 : 0) + helpers;
    if (workers >= 2) rate *= 1 + 0.6 * (workers - 1); // together is much faster
    if (rate > 0 && dh > 0) {
      ny.castle.progress = Math.min(1, ny.castle.progress + rate * dh);
      updateCastleVisual();
      if (ny.castle.done) { toast('🏰 The snow castle is finished!'); sfx('checkpoint'); ny.building = false; }
      ny.castleSyncT = (ny.castleSyncT || 0) + dt;
      if (ny.castleSyncT > 0.4 || ny.castle.done) { ny.castleSyncT = 0; send({ t: 'nyr', a: 'castle', p: +ny.castle.progress.toFixed(4) }); }
    }
    if (ny.building && !nearCastle()) ny.building = false;
  }
  ny.castle.builderChar = new Map();

  // snowball throwing
  function throwSnowball() {
    const f = G.facing;
    const w = l2w(PLX(), PLZ());
    const m = new THREE.Mesh(BOX, mat(0xffffff));
    m.scale.set(0.35, 0.35, 0.35);
    m.position.set(G.x + Math.sin(f) * 0.8, G.y + 1.5, G.z + Math.cos(f) * 0.8);
    scene.add(m);
    ny.snowballsThrown.push({ m, vx: Math.sin(f) * 16, vz: Math.cos(f) * 16, vy: 3.5, t: 0, mine: true });
    sfx('bounce');
    send({ t: 'nyr', a: 'throw', x: m.position.x, y: m.position.y, z: m.position.z, vx: Math.sin(f) * 16, vz: Math.cos(f) * 16 });
  }
  function updateThrown(dt) {
    for (let i = ny.snowballsThrown.length - 1; i >= 0; i--) {
      const s = ny.snowballsThrown[i];
      s.t += dt;
      s.vy -= 9 * dt;
      s.m.position.x += s.vx * dt; s.m.position.y += s.vy * dt; s.m.position.z += s.vz * dt;
      let dead = s.t > 3 || s.m.position.y < 0.1;
      if (s.mine && Coop && Coop.remotes) {
        Coop.remotes.forEach((r, id) => {
          if (dead) return;
          const rp = r.root.position;
          if (Math.hypot(rp.x - s.m.position.x, rp.z - s.m.position.z) < 1.0 && Math.abs(rp.y + 1 - s.m.position.y) < 1.8) {
            dead = true;
            send({ t: 'nyr', a: 'snowhit', to: id });
            onSnowHitRemote(id, r);
          }
        });
      }
      if (!s.mine) {
        if (Math.hypot(G.x - s.m.position.x, G.z - s.m.position.z) < 0.9 && Math.abs(G.y + 1 - s.m.position.y) < 1.8) {
          dead = true;
          hitBySnowball();
        }
      }
      if (dead) {
        burst(s.m.position.x, Math.max(0.3, s.m.position.y), s.m.position.z, 0xffffff, 8);
        scene.remove(s.m);
        ny.snowballsThrown.splice(i, 1);
      }
    }
  }
  function hitBySnowball() {
    if (ny.on || inside(RINK, PLX(), PLZ(), 0.3)) startFall('snowball');
    else toast('❄️ You got hit by a snowball!');
    if (ny.ev && ny.ev.id === 'battle') { /* score handled by thrower */ }
  }
  const isHost = () => !Coop || !Coop.active || !!Coop.isHost;
  function hostAwardBattleHit(team, hid) {
    if (hid && ny.seenHits.has(hid)) return;
    if (hid) ny.seenHits.add(hid);
    const k = 'team' + team;
    const n = team === 0 ? '🔴 Red team' : '🔵 Blue team';
    addScore(k, n, 1, false);
    send({ t: 'nyr', a: 'scoreSync', scores: ny.scores });
  }
  function onSnowHitRemote(id, r) {
    burst(r.root.position.x, r.root.position.y + 1.2, r.root.position.z, 0xffffff, 10);
    if (ny.ev && ny.ev.id === 'battle') {
      const myTeam = ny.teams && ny.teams[myId()];
      const theirTeam = ny.teams && ny.teams[id];
      if (myTeam !== undefined && myTeam !== theirTeam) {
        const hid = myId() + ':' + Date.now() + ':' + Math.random().toString(36).slice(2, 6);
        if (isHost()) hostAwardBattleHit(myTeam, hid);
        else send({ t: 'nyr', a: 'battleHit', team: myTeam, hid });
        toast('🎯 Hit! +1 for your team');
      }
    }
  }

  // ---------------- EVENTS ----------------
  function fmtCountdown(sec) {
    sec = Math.max(0, Math.ceil(sec));
    return sec + 's';
  }
  function setBanner(title, sub) {
    if (!title) { bannerEl.classList.add('hidden'); return; }
    bannerEl.innerHTML = title + (sub ? '<small>' + sub + '</small>' : '');
    bannerEl.classList.remove('hidden');
  }
  function renderScore() {
    if (!ny.ev) { scoreEl.classList.add('hidden'); return; }
    const rows = Object.entries(ny.scores).sort((a, b) => b[1].v - a[1].v).slice(0, 6);
    scoreEl.innerHTML = '<b>' + ny.ev.def.ico + ' ' + ny.ev.def.name + '</b><br>' + (rows.length ? rows.map(([k, s], i) => (i + 1) + '. ' + s.n + ': ' + (Math.round(s.v * 10) / 10)).join('<br>') : 'No score yet');
    scoreEl.classList.remove('hidden');
  }
  function addScore(key, name, v, best) {
    const cur = ny.scores[key];
    if (!cur) ny.scores[key] = { n: name, v };
    else if (best) cur.v = Math.max(cur.v, v);
    else cur.v += v;
    renderScore();
  }

  function startEvent(id, fromRemote = false) {
    const def = EVENTS.find(e => e.id === id);
    if (!def) return;
    if (ny.ev) endEvent(true);
    ny.ev = { id, def, t: 0, phase: 'countdown', cd: 5 };
    ny.scores = {};
    ny.evDone[id] = ny.dayIdx;
    setBanner(def.ico + ' ' + def.name, 'Starts in 5...');
    toast(def.ico + ' ' + def.name + ' is starting!');
    sfx('checkpoint');
    if (!fromRemote) send({ t: 'nyr', a: 'ev', eid: id }); // 'eid', not 'id': 'id' is the sender id in co-op packets
    if (id === 'santa') startSanta();
    if (id === 'battle') startBattle();
    if (id === 'contest') startContest();
    renderScore();
  }

  function beginEventPlay() {
    const ev = ny.ev;
    ev.phase = 'play';
    ev.t = 0;
  }

  function endEvent(silent = false) {
    const ev = ny.ev;
    if (!ev) return;
    ny.ev = null;
    if (ev.id === 'santa') stopSanta();
    if (ev.id === 'contest') stopContest();
    setBanner(null);
    scoreEl.classList.add('hidden');
    if (silent) return;
    const rows = Object.entries(ny.scores).sort((a, b) => b[1].v - a[1].v);
    if (rows.length) toast('🏆 ' + ev.def.name + ' winner: ' + rows[0][1].n + ' (' + Math.round(rows[0][1].v * 10) / 10 + ')');
    else toast(ev.def.ico + ' ' + ev.def.name + ' is over — nobody scored.');
    sfx('checkpoint');
  }

  function updateEvents(dt) {
    const h = hours();
    if (ny.lastHour == null) ny.lastHour = h;
    if (h < ny.lastHour - 12) { ny.dayIdx++; ny.evDone = {}; }
    for (const def of EVENTS) {
      const crossed = (ny.lastHour < def.at && h >= def.at) || (h < ny.lastHour - 12 && h >= def.at);
      if (crossed && ny.evDone[def.id] !== ny.dayIdx && inVillageWorld()) startEvent(def.id);
    }
    // countdown banner for the next event (within 0.5 game hour ~ 12.5 s)
    if (!ny.ev) {
      let next = null, bestD = 99;
      for (const def of EVENTS) { let d = def.at - h; if (d < 0) d += 24; if (d < bestD) { bestD = d; next = def; } }
      if (next && bestD < 0.5 && inVillageWorld() && isNearVillageArea()) {
        setBanner(next.ico + ' Coming soon: ' + next.name, 'at ' + String(Math.floor(next.at)).padStart(2, '0') + ':' + String(Math.round((next.at % 1) * 60)).padStart(2, '0'));
      } else if (bannerEl.dataset.soft !== 'x') setBanner(null);
    }
    ny.lastHour = h;

    const ev = ny.ev;
    if (!ev) return;
    if (ev.phase === 'countdown') {
      ev.cd -= dt;
      setBanner(ev.def.ico + ' ' + ev.def.name, 'Starts in ' + fmtCountdown(ev.cd));
      if (ev.cd <= 0) beginEventPlay();
      return;
    }
    ev.t += dt;
    setBanner(ev.def.ico + ' ' + ev.def.name, 'Time left: ' + fmtCountdown(ev.def.dur - ev.t));
    if (ev.id === 'santa') updateSanta(dt);
    if (ev.t >= ev.def.dur) endEvent();
  }
  function isNearVillageArea() {
    const x = PLX(), z = PLZ();
    return x > -40 && x < 80 && z > -120 && z < 20;
  }

  // Santa
  function startSanta() {
    const g = new THREE.Group();
    box(g, 0, 0, 0, 1.6, 0.8, 2.6, mat(0xd7263d));
    box(g, 0, 0.8, -0.4, 1.2, 0.9, 1.0, mat(0xd7263d));
    box(g, 0, 1.7, -0.4, 0.7, 0.7, 0.7, mat(0xffd7b5));
    box(g, 0, 2.3, -0.4, 0.8, 0.3, 0.8, mat(0xd7263d));
    box(g, 0, 0.0, 1.8, 0.8, 0.9, 1.2, mat(0x8e5c2e)); // reindeer
    box(g, 0, 0.9, 2.3, 0.5, 0.5, 0.5, mat(0x8e5c2e));
    ny.root.add(g);
    ny.santa = { g, t: 0, drop: 0 };
    ny.giftsDropped.forEach(x => x.mesh.parent && x.mesh.parent.remove(x.mesh));
    ny.giftsDropped = [];
  }
  function stopSanta() {
    if (ny.santa) { ny.root.remove(ny.santa.g); ny.santa = null; }
    ny.giftsDropped.forEach(x => x.mesh.parent && x.mesh.parent.remove(x.mesh));
    ny.giftsDropped = [];
  }
  function updateSanta(dt) {
    const s = ny.santa;
    if (!s) return;
    s.t += dt;
    const z = 14 - s.t * 1.4;
    s.g.position.set(104 + Math.sin(s.t * 0.6) * 8, 15 + Math.sin(s.t * 1.3) * 0.6, z);
    s.g.rotation.y = Math.PI;
    s.drop += dt;
    if (s.drop > 1.6 && z > -46 && (!coopOn() || Coop.isHost)) {
      s.drop = 0;
      const lx = 90 + Math.random() * 28, lz = z - 3 - Math.random() * 6;
      dropGift(lx, lz, ny.giftsDropped.length);
      send({ t: 'nyr', a: 'drop', x: +lx.toFixed(2), z: +lz.toFixed(2), i: ny.giftsDropped.length - 1 });
    }
    // falling gifts
    for (const gf of ny.giftsDropped) {
      if (gf.taken) continue;
      if (gf.y > 0) { gf.y = Math.max(0, gf.y - dt * 4); gf.mesh.position.y = gf.y; }
      gf.mesh.rotation.y += dt;
      if (Math.hypot(PLX() - gf.x, PLZ() - gf.z) < 1.5 && gf.y < 1.5) {
        gf.taken = true;
        gf.mesh.visible = false;
        addScore(myId(), myName(), 1, false);
        send({ t: 'nyr', a: 'got', i: gf.i, k: myId(), n: myName() });
        sfx('coin');
        toast('🎁 Gift collected!');
      }
    }
  }
  function dropGift(lx, lz, i) {
    const mesh = giftBox(ny.root, lx, 12, lz, GIFT_COLS[i % GIFT_COLS.length], 0xffe066, 0.9);
    ny.giftsDropped.push({ mesh, x: lx, z: lz, y: 12, i, taken: false });
  }

  // Snowball battle with random teams
  function startBattle() {
    const ids = [myId()];
    const chars = { [myId()]: myChar() };
    if (Coop && Coop.remotes) Coop.remotes.forEach((r, id) => { ids.push(id); chars[id] = r.char; });
    ids.sort();
    // seed from day + ids so all clients agree
    let seed = 1234 + ny.dayIdx * 77;
    ids.forEach(s => { for (const ch of String(s)) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0; });
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const shuffled = ids.slice();
    for (let i = shuffled.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; }
    const teams = {};
    shuffled.forEach((id, i) => { teams[id] = i % 2; });
    if (ids.length === 1) {
      // solo: you + Snowman Pal vs NPC team
      teams[myId()] = 0;
    }
    ny.teams = teams;
    const mine = teams[myId()];
    const withId = ids.find(id => isWither(chars[id]));
    let msg = (mine === 0 ? '🔴 You are on the RED team!' : '🔵 You are on the BLUE team!');
    if (withId !== undefined) msg += teams[withId] === mine ? ' 😎 Wither is on your team!' : ' Wither is on the other team.';
    setTimeout(() => toast(msg), 300);
    ny.seenHits.clear();
    ny.scores = { team0: { n: '🔴 Red team', v: 0 }, team1: { n: '🔵 Blue team', v: 0 } };
  }

  // Snowman contest
  let contestBackup = null;
  function startContest() {
    toast('⛄ Build the biggest snowman in the snow field in 60 seconds!');
  }
  function stopContest() {}

  // ---------------- GIFTS ----------------
  const wrap = { item: null, box: 'red', bow: 'gold' };
  function itemList() {
    const list = [];
    DISHES.forEach(d => list.push({ kind: 'food', id: d.id, ico: d.ico, name: d.name }));
    HATS.forEach(h => list.push({ kind: 'hat', id: h.id, ico: h.ico, name: h.name }));
    STICKERS.forEach(s => list.push({ kind: 'sticker', id: s, ico: '🖼️', name: s.replace(/_/g, ' ') }));
    SKIN_COLORS.forEach(c => list.push({ kind: 'color', id: c.id, ico: c.ico, name: c.name }));
    return list;
  }
  function openWrapModal() {
    modalKind = 'wrap';
    const items = itemList();
    if (!wrap.item) wrap.item = items[0];
    const groups = [['food', '🍽️ Food'], ['hat', '🎩 Hats'], ['sticker', '🖼️ Stickers'], ['color', '🎨 Skin colors']];
    let html = '<div class="ny-modal"><div class="ny-head"><span>🎁 Wrapping table</span><button id="nyWrapClose">CLOSE</button></div>';
    for (const [k, label] of groups) {
      html += '<div class="ny-sec">' + label + '</div><div class="ny-row">';
      items.filter(i => i.kind === k).forEach(i => {
        const sel = wrap.item && wrap.item.kind === i.kind && wrap.item.id === i.id;
        html += '<button class="ny-opt' + (sel ? ' sel' : '') + '" data-kind="' + i.kind + '" data-id="' + i.id + '">' +
          (i.kind === 'sticker' ? '<img src="stickers/' + i.id + '.png" style="height:28px;vertical-align:middle;image-rendering:pixelated"> ' : i.ico + ' ') + i.name + '</button>';
      });
      html += '</div>';
    }
    html += '<div class="ny-sec">📦 Box color</div><div class="ny-row">' + BOX_COLORS.map(c => '<button class="ny-sw' + (wrap.box === c.id ? ' sel' : '') + '" data-box="' + c.id + '" style="background:#' + c.hex.toString(16).padStart(6, '0') + '"></button>').join('') + '</div>';
    html += '<div class="ny-sec">🎀 Bow</div><div class="ny-row">' + BOWS.map(c => '<button class="ny-sw' + (wrap.bow === c.id ? ' sel' : '') + '" data-bow="' + c.id + '" style="background:#' + c.hex.toString(16).padStart(6, '0') + '"></button>').join('') + '</div>';
    html += '<div class="ny-foot"><button id="nyWrapDone">🎁 WRAP IT!</button></div></div>';
    modalEl.innerHTML = html;
    modalEl.classList.remove('hidden');
    modalEl.querySelector('#nyWrapClose').onclick = (e) => { e.stopPropagation(); closeModal(); };
    modalEl.querySelectorAll('[data-kind]').forEach(b => b.onclick = (e) => {
      e.stopPropagation();
      wrap.item = items.find(i => i.kind === b.dataset.kind && i.id === b.dataset.id);
      openWrapModal();
    });
    modalEl.querySelectorAll('[data-box]').forEach(b => b.onclick = (e) => { e.stopPropagation(); wrap.box = b.dataset.box; openWrapModal(); });
    modalEl.querySelectorAll('[data-bow]').forEach(b => b.onclick = (e) => { e.stopPropagation(); wrap.bow = b.dataset.bow; openWrapModal(); });
    modalEl.querySelector('#nyWrapDone').onclick = (e) => {
      e.stopPropagation();
      ny.wrapped = { item: wrap.item, box: wrap.box, bow: wrap.bow };
      closeModal();
      sfx('coin');
      toast(coopOn() ? '🎁 Wrapped ' + wrap.item.name + '! Walk up to a friend and press 🎁 GIFT.' : '🎁 Wrapped ' + wrap.item.name + '! Give it to Snowman Pal, or to yourself.');
    };
  }

  function nearestGiftTarget() {
    const px = PLX(), pz = PLZ();
    let best = null, bd = 4.0;
    if (coopOn() && Coop.remotes) {
      Coop.remotes.forEach((r, id) => {
        if (r.hasPos === false) return; // position not received yet
        const lp = w2l(r.root.position.x, r.root.position.z);
        const d = Math.hypot(px - lp.x, pz - lp.z);
        if (d < bd) { bd = d; best = { id, name: r.name, remote: r }; }
      });
    }
    if (!best && ny.npc && Math.hypot(px - ny.npc.x, pz - ny.npc.z) < 3.5) best = { id: 'npc', name: ny.npc.name };
    return best;
  }

  function giveGift() {
    if (!ny.wrapped) { toast('🎁 Wrap a gift at the 🎁 wrapping table first!'); return; }
    const t = nearestGiftTarget();
    if (!t) {
      if (!coopOn()) { receiveGift({ from: myName(), item: ny.wrapped.item, box: ny.wrapped.box, bow: ny.wrapped.bow, self: true }); ny.wrapped = null; return; }
      toast('🎁 Walk closer to a friend to give the gift.');
      return;
    }
    if (t.id === 'npc') {
      toast('⛄ ' + t.name + ' says: Thank you, ' + myName() + '! 🎁');
      receiveGift({ from: myName(), item: ny.wrapped.item, box: ny.wrapped.box, bow: ny.wrapped.bow, npc: true });
    } else {
      const gid = myId() + '-g-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      send({ t: 'nyr', a: 'gift', gid, to: t.id, from: myName(), item: ny.wrapped.item, box: ny.wrapped.box, bow: ny.wrapped.bow });
      toast('🎁 You gave a gift to ' + t.name + '!');
    }
    ny.wrapped = null;
    sfx('coin');
  }

  function receiveGift(gf) {
    if (gf && gf.gid) {
      if (ny.seenGifts.has(gf.gid)) return;
      ny.seenGifts.add(gf.gid);
    }
    ny.inbox.push(gf);
    toast('🎁 ' + (gf.self ? 'A gift for yourself' : 'Gift from ' + gf.from) + '! Press 🎁 OPEN GIFT');
    sfx('checkpoint');
  }

  function openGift() {
    const gf = ny.inbox.shift();
    if (!gf) return;
    const boxCol = (BOX_COLORS.find(c => c.id === gf.box) || BOX_COLORS[0]).hex;
    const w = l2w(PLX(), PLZ());
    const g = giftBox(scene, G.x, G.y + 0.2, G.z, boxCol, (BOWS.find(b => b.id === gf.bow) || BOWS[0]).hex, 1.1);
    // label with the sender's name on the box
    {
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
      const c = cv.getContext('2d');
      c.fillStyle = '#fffbe8'; c.fillRect(0, 0, 256, 64);
      c.strokeStyle = '#d7263d'; c.lineWidth = 6; c.strokeRect(3, 3, 250, 58);
      c.fillStyle = '#7a1f1f'; c.font = 'bold 30px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(('From ' + (gf.from || 'Friend')).slice(0, 18), 128, 34);
      const tex = new THREE.CanvasTexture(cv);
      const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.24), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
      tag.position.set(0, 0.42, 0.51);
      g.add(tag);
      const tag2 = tag.clone(); tag2.position.set(0, 0.42, -0.51); g.add(tag2);
    }
    setTimeout(() => { scene.remove(g); }, 1400);
    for (let i = 0; i < 5; i++) setTimeout(() => burst(G.x + (Math.random() - 0.5) * 2, G.y + 1.5 + Math.random(), G.z + (Math.random() - 0.5) * 2, LIGHT_COLS[i % LIGHT_COLS.length], 16), i * 120);
    sfx('checkpoint');
    const it = gf.item || {};
    let desc = (it.ico || '🎁') + ' ' + (it.name || 'Gift');
    if (it.kind === 'hat') applyGiftHat(it.id);
    if (it.kind === 'color') applyGiftColor(it.id);
    if (it.kind === 'food' && window.__mspWinter && window.__mspWinter.giveHandItem) {
      const isDrink = /milkshake|smoothie|lemonade|chocolate|cocoa|latte|mocha|tea|coffee|juice/i.test((it.name || '') + ' ' + (it.id || ''));
      window.__mspWinter.giveHandItem({ id: it.id, ico: it.ico || '🍽️', name: it.name || 'Treat', kind: 'food', drink: isDrink, col: isDrink ? 0xff9ec7 : 0xe68a5c, acc: 0xffffff });
    }
    if (it.kind === 'sticker' && Coop && Coop.showSticker) {
      try { Coop.showSticker('d_' + it.id); } catch (e) {}
    }
    popEl.innerHTML = '🎉 From ' + gf.from + ' 🎉<br>' + (it.kind === 'sticker' ? '<img src="stickers/' + it.id + '.png" style="height:70px;image-rendering:pixelated"><br>' : '') + desc + (ny.inbox.length ? '<br><small>' + ny.inbox.length + ' more gift(s)</small>' : '');
    popEl.classList.remove('hidden');
    clearTimeout(popEl._t);
    popEl._t = setTimeout(() => popEl.classList.add('hidden'), 3500);
  }

  let giftHat = null;
  function applyGiftHat(id) {
    const pm = M.playerMesh && M.playerMesh();
    if (!pm) return;
    if (giftHat && giftHat.parent) giftHat.parent.remove(giftHat);
    const hi = M.headInfo ? M.headInfo(pm) : { x: 0, top: 2, s: 0.6 };
    const hs = Math.max(0.5, hi.s || 0.6);
    const hat = new THREE.Group();
    if (id === 'santa') {
      box(hat, hi.x, hi.top, 0, hs * 1.1, hs * 0.18, hs * 1.1, mat(0xffffff));
      box(hat, hi.x, hi.top + hs * 0.18, -hs * 0.1, hs * 0.9, hs * 0.6, hs * 0.9, mat(0xd7263d));
    } else if (id === 'crown') {
      box(hat, hi.x, hi.top, 0, hs * 1.0, hs * 0.35, hs * 1.0, mat(0xffd23a));
    } else if (id === 'elf') {
      box(hat, hi.x, hi.top, 0, hs * 0.9, hs * 0.7, hs * 0.9, mat(0x2e9e44));
    } else {
      box(hat, hi.x, hi.top, 0, hs * 1.05, hs * 0.45, hs * 1.05, mat(0x3b6fd8));
    }
    pm.add(hat);
    giftHat = hat;
  }
  function applyGiftColor(id) {
    const pm = M.playerMesh && M.playerMesh();
    const c = SKIN_COLORS.find(s => s.id === id);
    if (!pm || !c) return;
    pm.traverse(o => {
      if (o.isMesh && o.material && o.material.color && !o.userData.noSkin && o !== giftHat) {
        if (!o.userData.nyOrigCol) o.userData.nyOrigCol = o.material.color.getHex();
        o.material = o.material.clone();
        o.material.color.setHex(c.hex);
      }
    });
  }

  // ---------------- CO-OP ----------------
  if (Coop && Coop.onPacketType) {
    Coop.onPacketType('nyr', (m) => {
      if (!m || m.id === Coop.id) return;
      switch (m.a) {
        case 'fell': ny.remoteFalls.set(m.id, { at: performance.now() / 1000, c: m.c }); break;
        case 'trick': if (ny.remoteTricks && typeof m.k === 'number' && TRICKS[m.k]) ny.remoteTricks.set(m.id, { k: m.k, at: performance.now() / 1000 }); break;
        case 'xlf': {
          if (m.on) ny.remoteLift.set(m.id, true);
          else {
            ny.remoteLift.delete(m.id);
            const ch = ny.remoteLiftChairs.get(m.id); if (ch) ch.visible = false;
            const rr = Coop.remotes.get(m.id); if (rr && rr.mesh) { clearLiftSitPose(rr.mesh); clearTubeSitPose(rr.mesh); }
          }
          break;
        }
        case 'xpk': case 'xth': case 'xld': case 'xgv': case 'xbn': case 'xsl': case 'xsr': case 'xsf': xPacket(m); break;
        case 'domino':
          if (m.to === Coop.id && ny.on) { if (startFall('domino', true)) toast('💥 Knocked down by a falling friend!'); }
          break;
        case 'ball': { const b = ny.balls[m.i]; if (b && !b.stacked) { b.x = m.x; b.z = m.z; b.r = m.r; b.mesh.position.set(b.x, b.r + 0.05, b.z); b.mesh.scale.set(b.r * 2, b.r * 2, b.r * 2); } break; }
        case 'snowman': {
          const free = ny.balls.filter(b => !b.stacked);
          if (free.length >= 3) makeSnowman(m.x, m.z, free.slice(0, 3), m.id, m.by);
          break;
        }
        case 'stack2': {
          const hb = ny.balls[m.hi], bb = ny.balls[m.bi];
          if (hb && bb && !hb.stacked && !bb.stacked) {
            hb.r = Number(m.hr) || hb.r; bb.r = Number(m.br) || bb.r;
            bb.x = Number(m.x) || bb.x; bb.z = Number(m.z) || bb.z;
            applyStackOnTop(hb, { kind: 'ball', ball: bb, topR: bb.r, topY: bb.r * 2 + 0.05, x: bb.x, z: bb.z }, false);
          }
          break;
        }
        case 'castle': if (typeof m.p === 'number' && m.p > ny.castle.progress) { const wasDone = ny.castle.done; ny.castle.progress = Math.min(1, m.p); updateCastleVisual(); if (!wasDone && ny.castle.done) { toast('🏰 The snow castle is finished!'); sfx('checkpoint'); ny.building = false; } } break;
        case 'build': ny.castle.builders.set(m.id, m.on ? performance.now() : 0); ny.castle.builderChar.set(m.id, m.c); break;
        case 'throw': {
          const mm = new THREE.Mesh(BOX, mat(0xffffff));
          mm.scale.set(0.35, 0.35, 0.35); mm.position.set(m.x, m.y, m.z);
          scene.add(mm);
          ny.snowballsThrown.push({ m: mm, vx: m.vx, vz: m.vz, vy: 3.5, t: 0, mine: false });
          break;
        }
        case 'snowhit': if (m.to === Coop.id) hitBySnowball(); break;
        case 'ev': { const eid = m.eid || m.id; if (!ny.ev || ny.ev.id !== eid) startEvent(eid, true); } break;
        case 'drop': if (ny.santa) dropGift(m.x, m.z, m.i); break;
        case 'got': { const gf = ny.giftsDropped.find(x => x.i === m.i); if (gf) { gf.taken = true; gf.mesh.visible = false; } addScore(m.k, m.n, 1, false); break; }
        case 'battleHit':
          if (isHost() && ny.ev && ny.ev.id === 'battle' && (m.team === 0 || m.team === 1)) hostAwardBattleHit(m.team, m.hid);
          break;
        case 'scoreSync':
          if (m.scores && typeof m.scores === 'object') { ny.scores = m.scores; renderScore(); }
          break;
        case 'score':
          if (m.set != null) { ny.scores[m.k] = { n: m.n, v: m.set }; renderScore(); }
          else addScore(m.k, m.n, m.add || 1, false);
          break;
        case 'gift': if (m.to === Coop.id) receiveGift({ gid: m.gid, from: m.from || 'Friend', item: m.item, box: m.box, bow: m.bow }); break;
      }
    });
  }

  // ---------------- BUTTONS ----------------
  function nearWrap() { return ny.wrapTable && Math.hypot(PLX() - ny.wrapTable.x, PLZ() - ny.wrapTable.z) < 3.6; }
  let lastBar = '';
  function renderBar() {
    if (!ny.built || !inVillageWorld() || G.state !== 'playing') { barEl.classList.add('hidden'); lastBar = ''; return; }
    const b = [];
    const inField = fieldActive();
    if (ny.on && !ny.fall) b.push(['jump', '⛸️ JUMP', '']);
    if (inField || ny.on) b.push(['throw', '❄️ THROW', '']);
    if (inField) {
      if (ny.liftedBall) {
        const tgt = findStackTarget(ny.liftedBall);
        if (tgt) b.push(['puttop', '⬆️ PUT ON TOP', 'red']);
        b.push(['droplift', '⬇️ DROP BALL', '']);
      } else if (ny.heldBall) {
        b.push(['liftball', '✋ LIFT BALL', 'red']);
        b.push(['drop', '⚪ LET GO', '']);
      } else {
        const nb = nearestBall();
        if (nb) {
          b.push(['push', '⚪ ROLL BALL', '']);
          b.push(['pickup', '✋ PICK UP', '']);
        }
      }
      const free = ny.balls.filter(x => !x.stacked);
      if (free.length < 3 && ny.snowmen.length) b.push(['reset', '🔄 NEW SNOWBALLS', '']);
      if (nearCastle() && !ny.castle.done) b.push(['build', ny.building ? '🏰 BUILDING… (tap to stop)' : '🏰 BUILD CASTLE', '']);
    }
    if (nearWrap()) b.push(['wrap', '🎁 WRAP GIFT', 'red']);
    if (ny.wrapped) {
      const t = nearestGiftTarget();
      if (t) b.push(['give', '🎁 GIFT → ' + t.name, 'red']);
      else if (!coopOn()) b.push(['give', '🎁 GIFT TO MYSELF', 'red']);
    }
    if (ny.inbox.length) b.push(['open', '🎁 OPEN GIFT (' + ny.inbox.length + ')', 'red']);
    xBarButtons(b);
    const key = b.map(x => x.join('|')).join(';');
    if (key === lastBar) return;
    lastBar = key;
    if (!b.length) { barEl.classList.add('hidden'); return; }
    barEl.innerHTML = b.map(([id, label, cls]) => '<button data-ny="' + id + '" class="' + cls + '">' + label + '</button>').join('');
    barEl.classList.remove('hidden');
    barEl.querySelectorAll('button').forEach(btn => {
      btn.onclick = (e) => { e.stopPropagation(); doAction(btn.dataset.ny); };
      btn.ontouchstart = (e) => { e.stopPropagation(); };
    });
  }
  function doAction(a) {
    if (a === 'jump') { if (G.onGround && !ny.fall) { G.vy = 11.5; G.onGround = false; sfx('jump'); } }
    else if (a === 'throw') throwSnowball();
    else if (a === 'push') { ny.heldBall = nearestBall(); }
    else if (a === 'drop') ny.heldBall = null;
    else if (a === 'pickup') { pickupBall(nearestBall()); }
    else if (a === 'liftball') { pickupBall(ny.heldBall); }
    else if (a === 'droplift') { dropLiftedBall(); }
    else if (a === 'puttop') { putBallOnTop(); }
    else if (a === 'stack') stackSnowman();
    else if (a === 'reset') { ny.balls.forEach(b => { b.stacked = false; b.mesh.visible = true; b.r = 0.45; b.x = b.home.x; b.z = b.home.z; b.mesh.position.set(b.x, b.r, b.z); b.mesh.scale.set(0.9, 0.9, 0.9); }); }
    else if (a === 'build') { ny.building = !ny.building; send({ t: 'nyr', a: 'build', on: ny.building ? 1 : 0, c: myChar() }); }
    else if (a === 'wrap') openWrapModal();
    else if (a === 'give') giveGift();
    else if (a === 'open') openGift();
    else xAction(a);
    lastBar = '';
  }
  window.addEventListener('keydown', (e) => {
    if (!ny.built || !inVillageWorld()) return;
    if (e.code === 'KeyT' && (fieldActive() || ny.on)) throwSnowball();
  });

  function updateProgressHud() {
    if (ny.building && !ny.castle.done) {
      progEl.classList.remove('hidden');
      const t = document.getElementById('nyProgTxt');
      if (t) t.textContent = '🏰 Snow castle: ' + Math.floor(ny.castle.progress * 100) + '%' + (isWither(myChar()) ? ' (Wither builds fast!)' : '');
      const f = document.getElementById('nyProgFill');
      if (f) f.style.width = Math.floor(ny.castle.progress * 100) + '%';
    } else if (ny.heldBall) {
      progEl.classList.remove('hidden');
      const t = document.getElementById('nyProgTxt');
      if (t) t.textContent = '⚪ Snowball size: ' + ny.heldBall.r.toFixed(2);
      const f = document.getElementById('nyProgFill');
      if (f) f.style.width = Math.floor((ny.heldBall.r / 1.25) * 100) + '%';
    } else progEl.classList.add('hidden');
  }


  // ================= BIG CHRISTMAS TREE + GIFTS, SLEDDING HILL (added later) =================
  const XTREE = { x: 104, z: -16 };          // v56: centre of the Winter Town Square (yolochny gorodok)
  const XFIRE = { x: 118, z: 4 };            // v56: fire pit moved to a side corner of the square
  const TREE_SCALE = 3.2;                    // v56: giant town-square tree
  const XGIFT_COLS = [0xe03131, 0x2f9e44, 0x1c7ed6, 0xf59f00, 0xae3ec9, 0xf06595, 0x1098ad, 0xffd43b];
  const HILL = { x0: 122, x1: 144, top: -98, bot: -44, H: 9, lanes: 4, laneW: 4.2, lx0: 123.6 };
  const hillY = (z) => { const t = Math.max(0, Math.min(1, (HILL.bot - z) / (HILL.bot - HILL.top))); return t * HILL.H; };
  const laneX = (i) => HILL.lx0 + HILL.laneW * (i + 0.5);
  const laneOf = (x) => Math.max(0, Math.min(3, Math.floor((x - HILL.lx0) / HILL.laneW)));

  function xGiftMesh(col) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(BOX, mat(col)); b.scale.set(0.7, 0.6, 0.7); b.position.y = 0.3; g.add(b);
    const r1 = new THREE.Mesh(BOX, mat(0xfff3bf)); r1.scale.set(0.14, 0.62, 0.72); r1.position.y = 0.3; g.add(r1);
    const r2 = new THREE.Mesh(BOX, mat(0xfff3bf)); r2.scale.set(0.72, 0.62, 0.14); r2.position.y = 0.3; g.add(r2);
    const bow = new THREE.Mesh(BOX, mat(0xfff3bf)); bow.scale.set(0.3, 0.16, 0.3); bow.position.y = 0.66; g.add(bow);
    return g;
  }
  function tubeMesh(col) {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.32, 10, 22), mat(col));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.32; g.add(ring);
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 16), mat(0x222222));
    seat.position.y = 0.3; g.add(seat);
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.1, 6, 22), mat(0xffffff));
    stripe.rotation.x = Math.PI / 2; stripe.position.y = 0.5; g.add(stripe);
    return g;
  }

  function buildTreeAndHill(root) {
    const d = ny.decor;
    ny.xplats = [];
    // v56: snowy ground covering the whole Winter Town Square + path + rink + hill + snow field + boss area
    {
      const w = l2w(118, -36);
      const gp = st.rot ? { x: w.x, y: 0, z: w.z, sx: 148, sy: 1, sz: 102, type: 'solid', nyHill: true }
                        : { x: w.x, y: 0, z: w.z, sx: 102, sy: 1, sz: 148, type: 'solid', nyHill: true };
      W.platforms.push(gp); ny.xplats.push(gp);
      const gm = new THREE.Mesh(BOX, mat(0xf0f6fc));
      gm.scale.set(102, 1.0, 148); gm.position.set(118, -0.53, -36); d.add(gm);
    }
    const addPlat = (lx, ly, lz, sx, sy, sz) => {
      const w = l2w(lx, lz);
      const p = st.rot ? { x: w.x, y: ly, z: w.z, sx: sz, sy, sz: sx, type: 'solid', nyHill: true }
                       : { x: w.x, y: ly, z: w.z, sx, sy, sz, type: 'solid', nyHill: true };
      W.platforms.push(p); ny.xplats.push(p);
    };

    // ---- BIG decorated Christmas tree ----
    const tree = new THREE.Group(); tree.position.set(XTREE.x, 0, XTREE.z); tree.scale.setScalar(TREE_SCALE); d.add(tree); ny.xtree = tree;
    box(tree, 0, 0, 0, 1.4, 2.2, 1.4, mat(0x6b4226));
    const greens = [0x1f7a3a, 0x238b41, 0x2aa34c, 0x31b856];
    for (let i = 0; i < 5; i++) {
      const r = 5.2 - i * 0.85, h = 2.6;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 12), mat(greens[i % 4]));
      cone.position.y = 2.0 + i * 1.9 + h / 2; tree.add(cone);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.55, h * 0.4, 12), mat(0xf6fbff));
      cap.position.y = 2.0 + i * 1.9 + h - h * 0.2 + 0.02; tree.add(cap);
      // ornaments + lights around each tier
      const n = 10 - i;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + i * 0.5;
        const rr = r * 0.82;
        const o = new THREE.Mesh(BOX, mat([0xe03131, 0xffd43b, 0x4dabf7, 0xf06595][(k + i) % 4]));
        o.scale.set(0.42, 0.42, 0.42);
        o.position.set(Math.cos(a) * rr, 2.0 + i * 1.9 + 0.45, Math.sin(a) * rr); tree.add(o);
        const lm = basic(LIGHT_COLS[(k + i) % LIGHT_COLS.length]);
        const lb = box(tree, Math.cos(a + 0.3) * (rr + 0.1), 2.0 + i * 1.9 + 1.1, Math.sin(a + 0.3) * (rr + 0.1), 0.22, 0.26, 0.22, lm);
        ny.lights.push({ m: lm, base: LIGHT_COLS[(k + i) % LIGHT_COLS.length], ph: k + i });
      }
    }
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.9), basic(0xffe066));
    star.position.y = 2.0 + 5 * 1.9 + 2.4; tree.add(star);
    // garland spiral suggestion: ring of tinsel
    const tinsel = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.12, 6, 30), mat(0xffd43b));
    tinsel.rotation.x = Math.PI / 2; tinsel.position.y = 4.2; tree.add(tinsel);
    // snow skirt
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.4, 0.08, 24), mat(0xf3f8ff));
    skirt.position.y = 0.04; tree.add(skirt);
    // sign


    // small gifts under the tree
    ny.xgifts = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      const gx = XTREE.x + Math.cos(a) * 4.3 * TREE_SCALE * 0.8, gz = XTREE.z + Math.sin(a) * 4.3 * TREE_SCALE * 0.8;
      const m = xGiftMesh(XGIFT_COLS[i]); m.position.set(gx, 0.06, gz); m.rotation.y = a; d.add(m);
      ny.xgifts.push({ i, home: { x: gx, z: gz }, x: gx, z: gz, state: 'tree', mesh: m, holder: null, respawn: 0 });
    }
    ny.xheld = null; ny.xfly = []; ny.xpuffs = [];

    // campfire / fire pit
    const fire = new THREE.Group(); fire.position.set(XFIRE.x, 0, XFIRE.z); d.add(fire);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      const s = new THREE.Mesh(BOX, mat(0x8d8d8d)); s.scale.set(0.55, 0.4, 0.45);
      s.position.set(Math.cos(a) * 1.25, 0.2, Math.sin(a) * 1.25); s.rotation.y = -a; fire.add(s);
    }
    for (let k = 0; k < 3; k++) {
      const log = new THREE.Mesh(BOX, mat(0x5a3418)); log.scale.set(1.6, 0.3, 0.3);
      log.position.y = 0.2 + k * 0.12; log.rotation.y = k * 1.05; fire.add(log);
    }
    const fl1 = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.6, 8), basic(0xff922b)); fl1.position.y = 1.2; fire.add(fl1);
    const fl2 = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.0, 8), basic(0xffe066)); fl2.position.y = 1.05; fire.add(fl2);
    ny.xflame = [fl1, fl2];
    ny.xfireLight = new THREE.PointLight(0xffa040, 1.2, 12); ny.xfireLight.position.set(XFIRE.x, 1.6, XFIRE.z); d.add(ny.xfireLight);

    // ================= WINTER TOWN SQUARE (yolochny gorodok) =================
    {
      const SQ = { x0: 78, x1: 158, z0: -42, z1: 14 };
      const sq = new THREE.Group(); d.add(sq); ny.square = sq;
      // snow floor of the plaza
      box(sq, (SQ.x0 + SQ.x1) / 2, 0.0, (SQ.z0 + SQ.z1) / 2, SQ.x1 - SQ.x0, 0.05, SQ.z1 - SQ.z0, mat(0xf1f7ff));
      // wooden fence around, with a gap for the entrance arch on the west side (toward the village)
      const fenceM = mat(0x8a5a30), postM = mat(0x6b4226);
      const fence = (x, z, sx, sz) => {
        box(sq, x, 0.35, z, sx, 0.12, sz, fenceM);
        box(sq, x, 0.85, z, sx, 0.12, sz, fenceM);
      };
      // Wide open gap on the north fence (z = SQ.z0) leading straight to the chairlift (x=120) & hill bottom
      const nGap0 = 113, nGap1 = 132;
      fence((SQ.x0 + nGap0) / 2, SQ.z0, nGap0 - SQ.x0, 0.14);
      fence((nGap1 + SQ.x1) / 2, SQ.z0, SQ.x1 - nGap1, 0.14);
      fence((SQ.x0 + SQ.x1) / 2, SQ.z1, SQ.x1 - SQ.x0, 0.14);
      fence(SQ.x1, (SQ.z0 + SQ.z1) / 2, 0.14, SQ.z1 - SQ.z0);
      const gap = 7;
      const segL = (SQ.z1 - SQ.z0 - gap) / 2;
      fence(SQ.x0, SQ.z0 + segL / 2, 0.14, segL);
      fence(SQ.x0, SQ.z1 - segL / 2, 0.14, segL);
      for (let x = SQ.x0; x <= SQ.x1 + 0.01; x += 3.8) {
        if (x <= nGap0 + 0.2 || x >= nGap1 - 0.2) box(sq, x, 0, SQ.z0, 0.28, 1.25, 0.28, postM);
        box(sq, x, 0, SQ.z1, 0.28, 1.25, 0.28, postM);
      }
      // Clean gate posts at edges of the north opening
      box(sq, nGap0, 0, SQ.z0, 0.34, 1.5, 0.34, postM);
      box(sq, nGap1, 0, SQ.z0, 0.34, 1.5, 0.34, postM);
      for (let z = SQ.z0; z <= SQ.z1 + 0.01; z += 3.8) { box(sq, SQ.x1, 0, z, 0.28, 1.25, 0.28, postM); if (Math.abs(z - XTREE.z) > gap / 2) box(sq, SQ.x0, 0, z, 0.28, 1.25, 0.28, postM); }
      // entrance arch "Happy New Year 2027"
      const ax = SQ.x0;
      for (const dz of [-gap / 2, gap / 2]) box(sq, ax, 0, XTREE.z + dz, 0.6, 5.2, 0.6, mat(0xd7263d));
      box(sq, ax, 5.2, XTREE.z, 0.7, 1.5, gap + 0.8, mat(0xd7263d));
      const archTex = makeTextTex(['С Новым 2027 годом!', 'Happy New Year 2027'], '#b71c2b', '#fff4c2', '#ffd23a', 768, 160);
      for (const sxx of [-0.37, 0.37]) {
        const t = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ map: archTex }));
        t.scale.set(0.04, 1.3, gap + 0.6); t.position.set(ax + sxx, 5.95, XTREE.z); sq.add(t);
      }
      // garlands strung between posts around the square
      const posts = [];
      for (let x = SQ.x0; x <= SQ.x1 + 0.01; x += 7.6) posts.push([x, SQ.z0]);
      const gp = [];
      for (let x = SQ.x0; x <= SQ.x1 + 0.01; x += 7.6) {
        if (x > nGap0 + 0.2 && x < nGap1 - 0.2) continue;
        box(sq, x, 0, SQ.z0, 0.3, 4.6, 0.3, postM); gp.push([x, 4.5, SQ.z0]);
      }
      box(sq, nGap0, 0, SQ.z0, 0.32, 4.6, 0.32, postM);
      box(sq, nGap1, 0, SQ.z0, 0.32, 4.6, 0.32, postM);
      gp.push([nGap0, 4.5, SQ.z0], [nGap1, 4.5, SQ.z0]);
      gp.sort((a, b) => a[0] - b[0]);
      garland(sq, gp, 0.6);
      const gp2 = [];
      for (let x = SQ.x0; x <= SQ.x1 + 0.01; x += 7.6) { box(sq, x, 0, SQ.z1, 0.3, 4.6, 0.3, postM); gp2.push([x, 4.5, SQ.z1]); }
      garland(sq, gp2, 0.6);
      // garlands from the tree top area to the corner posts
      const topY = 15;
      for (const [cxp, czp] of [[SQ.x0, SQ.z0], [SQ.x1, SQ.z0], [SQ.x0, SQ.z1], [SQ.x1, SQ.z1]]) {
        garland(sq, [[XTREE.x, topY, XTREE.z], [cxp, 4.5, czp]], 1.2);
      }

      // v56: Real interactive Fair Stalls, Path with Candy Canes & Snowmen, Ice Sculptures, Benches & Ice Golem Boss
      if (window.__mspWinter && window.__mspWinter.buildTownSquareExtras) {
        window.__mspWinter.buildTownSquareExtras(d, V);
      }
    }

    // ---- sledding hill with 4 lanes ----
    const hill = new THREE.Group(); d.add(hill); ny.xhill = hill;
    const len = HILL.bot - HILL.top;
    const slopeLen = Math.hypot(len, HILL.H);
    const ang = Math.atan2(HILL.H, len);
    const width = HILL.x1 - HILL.x0;
    const cx = (HILL.x0 + HILL.x1) / 2;
    // solid snow body under the slope (visual wedge approximated by steps) + slope surface
    const surf = new THREE.Mesh(BOX, mat(0xf3f8ff));
    surf.scale.set(width, 0.5, slopeLen + 0.5);
    surf.rotation.x = ang;
    surf.position.set(cx, HILL.H / 2 - 0.2, (HILL.top + HILL.bot) / 2);
    hill.add(surf);
    const steps = 30;
    for (let s = 0; s < steps; s++) {
      const z0 = HILL.top + (len * s) / steps, z1 = HILL.top + (len * (s + 1)) / steps;
      const h = hillY(z0);
      if (h > 0.05) box(hill, cx, 0, (z0 + z1) / 2, width, h, z1 - z0 + 0.02, mat(0xdfeaf5));
      addPlat(cx, Math.max(0.02, hillY((z0 + z1) / 2) + 0.05), (z0 + z1) / 2, width, 0.3, z1 - z0 + 0.05);
    }
    // top platform
    box(hill, cx, 0, HILL.top - 3, width, HILL.H, 6, mat(0xdfeaf5));
    box(hill, cx, HILL.H, HILL.top - 3, width, 0.08, 6, mat(0xf8fcff));
    addPlat(cx, HILL.H, HILL.top - 3, width, 0.3, 6);
    // lane dividers (low snow ridges) and lane colours at the start
    const laneCols = [0xe03131, 0x2f9e44, 0x1c7ed6, 0xf59f00];
    for (let k = 0; k <= 4; k++) {
      const x = HILL.lx0 + HILL.laneW * k;
      const dv = new THREE.Mesh(BOX, mat(0xffffff));
      dv.scale.set(0.35, 0.45, slopeLen);
      dv.rotation.x = ang; dv.position.set(x, HILL.H / 2 + 0.2, (HILL.top + HILL.bot) / 2);
      hill.add(dv);
    }
    ny.xtubes = [];
    for (let i = 0; i < 4; i++) {
      const x = laneX(i);
      const pad = new THREE.Mesh(BOX, mat(laneCols[i])); pad.scale.set(3.2, 0.06, 2.2);
      pad.position.set(x, HILL.H + 0.1, HILL.top - 1.2); hill.add(pad);
      const t = tubeMesh(laneCols[i]); t.position.set(x, HILL.H + 0.08, HILL.top - 2.6); hill.add(t);
      ny.xtubes.push({ mesh: t, lane: i, home: { x, y: HILL.H + 0.08, z: HILL.top - 2.6 } });
      // finish marker colour
      const fm = new THREE.Mesh(BOX, mat(laneCols[i])); fm.scale.set(3.6, 0.05, 0.8);
      fm.position.set(x, 0.08, HILL.bot + 1.5); hill.add(fm);
    }
    // finish line: checkered
    for (let k = 0; k < 16; k++) {
      const c = new THREE.Mesh(BOX, mat(k % 2 ? 0x111111 : 0xffffff));
      c.scale.set(HILL.laneW * 4 / 16, 0.06, 0.6);
      c.position.set(HILL.lx0 + (k + 0.5) * (HILL.laneW * 4 / 16), 0.07, HILL.bot + 2.6);
      hill.add(c);
    }
    // side walk-up path with stairs (right side, x ~ 84.5)
    const px = HILL.x1 - 0.9;
    const nst = 30;
    for (let s = 0; s < nst; s++) {
      const z1 = HILL.bot - (len * s) / nst, z0 = HILL.bot - (len * (s + 1)) / nst;
      const h = hillY((z0 + z1) / 2) + 0.05;
      box(hill, px, 0, (z0 + z1) / 2, 1.6, h + 0.02, z1 - z0 + 0.02, mat(s % 2 ? 0xc9a36b : 0xb98f55));
    }
    // chairlift on the LEFT side of the hill (as seen from the Town Square looking north at the hill)
    const lx = HILL.x0 - 2.0; // x = 120.0 (left of HILL.x0=122, clear of FIELD.x1=116)
    for (const z of [HILL.bot + 3, (HILL.top + HILL.bot) / 2, HILL.top - 3]) {
      box(hill, lx, 0, z, 0.42, hillY(z) + 4.5, 0.42, mat(0x555555));
      // cross-arm supporting the cable
      box(hill, lx, hillY(z) + 4.35, z, 1.4, 0.22, 0.24, mat(0x444444));
    }
    const cable = new THREE.Mesh(BOX, mat(0x333333));
    cable.scale.set(0.08, 0.08, slopeLen + 6); cable.rotation.x = ang;
    cable.position.set(lx, HILL.H / 2 + 4.3, (HILL.top + HILL.bot) / 2); hill.add(cable);
    // Empty circulating chair (backrest at +0.4 behind rider, faces -z uphill)
    ny.xliftChair = new THREE.Group();
    box(ny.xliftChair, 0, -1.75, 0, 1.35, 0.14, 0.85, mat(0xe03131));
    box(ny.xliftChair, 0, -1.25, 0.42, 1.35, 0.9, 0.1, mat(0xe03131));
    box(ny.xliftChair, 0, -0.75, 0.42, 0.08, 1.5, 0.08, mat(0x333333));
    ny.xliftChair.position.set(lx, 4.3, HILL.bot + 2); hill.add(ny.xliftChair);
    // Top station platform connected to the top of the hill
    box(hill, lx, 0, HILL.top - 3, 3.6, HILL.H, 5.2, mat(0xdfeaf5));
    box(hill, lx, HILL.H, HILL.top - 3, 3.6, 0.12, 5.2, mat(0x9c6b3b));
    addPlat(lx, HILL.H + 0.06, HILL.top - 3, 3.6, 0.3, 5.2);
    // Boarding platform at the bottom (left side, right through the north fence opening)
    box(hill, lx, 0, HILL.bot + 3.2, 4.4, 0.18, 4.2, mat(0x9c6b3b));
    box(hill, lx, 0.18, HILL.bot + 3.2, 4.0, 0.04, 3.8, mat(0xb8844f));
    // Clear walkway from Town Square plaza (between Cafe & Souvenirs, curving to the boarding deck)
    box(hill, 114.5, 0.02, -31.5, 3.4, 0.08, 15.0, mat(0x8c9aa8)); // north-south corridor from square plaza (z=-24..-39)
    box(hill, 117.5, 0.02, -38.8, 9.0, 0.08, 3.4, mat(0x8c9aa8));  // connects corridor right to boarding deck (x=113..122)
    box(hill, 120.0, 0.02, -40.2, 4.0, 0.08, 3.2, mat(0x8c9aa8));  // straight into the boarding platform
    // Warm walkway lanterns flanking the entrance
    for (const wx of [116.8, 123.2]) {
      box(hill, wx, 0, -40.8, 0.2, 2.2, 0.2, mat(0x5c3a1d));
      box(hill, wx, 2.2, -40.8, 0.38, 0.38, 0.38, basic(0xffdf7a));
    }
    // Bright "🚡 LIFT" sign at the boarding spot facing +Z toward the Town Square
    const liftSignTex = makeTextTex(['🚡 LIFT', 'Ride to top!'], '#b71c2b', '#ffffff', '#ffd23a', 512, 160);
    const liftSign = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ map: liftSignTex }));
    liftSign.scale.set(3.4, 1.1, 0.16);
    liftSign.position.set(lx - 2.3, 2.65, HILL.bot + 4.4);
    hill.add(liftSign);
    box(hill, lx - 2.3, 0, HILL.bot + 4.4, 0.22, 2.2, 0.22, mat(0x5c3a1d));
    // start banner at the top
    box(hill, HILL.x0 + 0.3, HILL.H, HILL.top - 5.5, 0.3, 4, 0.3, mat(0x6b4226));
    box(hill, HILL.x1 - 0.3, HILL.H, HILL.top - 5.5, 0.3, 4, 0.3, mat(0x6b4226));
    box(hill, cx, HILL.H + 3.2, HILL.top - 5.5, width, 1.2, 0.2, mat(0xd7263d));

    ny.sled = null; ny.xlift = null; ny.sledRace = null; ny.sledTimes = []; ny.remoteRide = new Map(); ny.remoteLift = new Map(); ny.remoteLiftChairs = new Map();
    ny.sledBest = null;
  }

  // ---------- tree gifts ----------
  function xNearGift() {
    if (ny.xheld) return null;
    const px = PLX(), pz = PLZ();
    let best = null, bd = 2.2;
    for (const g of ny.xgifts) {
      if (g.state !== 'tree' && g.state !== 'ground') continue;
      const dd = Math.hypot(px - g.x, pz - g.z);
      if (dd < bd) { bd = dd; best = g; }
    }
    return best;
  }
  const xNearFire = () => Math.hypot(PLX() - XFIRE.x, PLZ() - XFIRE.z) < 3.0;
  function xPickup() {
    const g = xNearGift(); if (!g) return false;
    g.state = 'held'; g.holder = 'me'; g.mesh.visible = false;
    ny.xheld = g;
    if (!ny.xheldMesh) { ny.xheldMesh = xGiftMesh(XGIFT_COLS[g.i]); scene.add(ny.xheldMesh); }
    ny.xheldMesh.visible = true;
    toast('🎁 You picked up a gift! Throw it, give it, or burn it 😈');
    sfx('coin');
    send({ t: 'nyr', a: 'xpk', i: g.i });
    return true;
  }
  function xPlaceHeld(state, lx, lz) {
    const g = ny.xheld; if (!g) return null;
    g.state = state; g.holder = null; g.x = lx; g.z = lz;
    g.mesh.position.set(lx, 0.06, lz); g.mesh.visible = true;
    ny.xheld = null; if (ny.xheldMesh) ny.xheldMesh.visible = false;
    return g;
  }
  function xThrow() {
    const g = ny.xheld; if (!g) return false;
    const f = G.facing;
    const w = l2w(PLX(), PLZ());
    const m = xGiftMesh(XGIFT_COLS[g.i]);
    m.position.set(G.x + Math.sin(f) * 0.8, G.y + 1.6, G.z + Math.cos(f) * 0.8);
    scene.add(m);
    const fl = { i: g.i, m, vx: Math.sin(f) * 13, vy: 6.5, vz: Math.cos(f) * 13, bounces: 0, t: 0 };
    ny.xfly.push(fl);
    g.state = 'flying'; g.holder = null; g.mesh.visible = false;
    ny.xheld = null; if (ny.xheldMesh) ny.xheldMesh.visible = false;
    sfx('bounce');
    send({ t: 'nyr', a: 'xth', i: g.i, x: m.position.x, y: m.position.y, z: m.position.z, vx: fl.vx, vy: fl.vy, vz: fl.vz });
    return true;
  }
  function xGiveTarget() {
    const px = PLX(), pz = PLZ();
    let best = null, bd = 4.0;
    if (coopOn() && Coop.remotes) {
      Coop.remotes.forEach((r, id) => {
        if (r.hasPos === false) return;
        const lp = w2l(r.root.position.x, r.root.position.z);
        const dd = Math.hypot(px - lp.x, pz - lp.z);
        if (dd < bd) { bd = dd; best = { id, name: r.name || 'friend' }; }
      });
    }
    return best;
  }
  function xGive() {
    const g = ny.xheld; if (!g) return false;
    const t = xGiveTarget();
    if (t) {
      send({ t: 'nyr', a: 'xgv', i: g.i, to: t.id, from: myName() });
      toast('🎁 You gave the gift to ' + t.name + '!');
      ny.xheld = null; if (ny.xheldMesh) ny.xheldMesh.visible = false;
      g.state = 'held'; g.holder = t.id;
    } else if (!coopOn()) {
      toast('🎁 Snowman Pal takes the gift: Thank you! 🎁');
      const gg = xPlaceHeld('ground', XTREE.x, XTREE.z + 5.5 * TREE_SCALE * 0.8);
      gg.respawn = 6;
    } else { toast('🎁 Walk closer to a friend to give the gift.'); return false; }
    sfx('coin');
    return true;
  }
  function xPuff(wx, wy, wz) {
    const grp = new THREE.Group();
    const cols = [0xff922b, 0xffe066, 0xff6b6b, 0xffa94d];
    for (let k = 0; k < 12; k++) {
      const p = new THREE.Mesh(BOX, basic(cols[k % 4], { transparent: true, opacity: 0.95 }));
      const s = 0.3 + Math.random() * 0.4;
      p.scale.set(s, s, s);
      p.position.set((Math.random() - 0.5) * 1.2, Math.random() * 0.6, (Math.random() - 0.5) * 1.2);
      p.userData.v = { x: (Math.random() - 0.5) * 2, y: 2 + Math.random() * 3, z: (Math.random() - 0.5) * 2 };
      grp.add(p);
    }
    grp.position.set(wx, wy, wz);
    scene.add(grp);
    ny.xpuffs.push({ grp, t: 0 });
    // smoke
    burst(wx, wy + 0.5, wz, 0xffa94d, 14);
  }
  function xBurn(g, lx, lz) {
    g.state = 'burned'; g.holder = null; g.mesh.visible = false; g.respawn = 8;
    const w = l2w(lx, lz);
    xPuff(w.x, 0.6, w.z);
    sfx('bounce');
  }
  function xBurnHeld() {
    const g = ny.xheld; if (!g || !xNearFire()) return false;
    ny.xheld = null; if (ny.xheldMesh) ny.xheldMesh.visible = false;
    xBurn(g, XFIRE.x, XFIRE.z);
    toast('😈🔥 Nom nom! The gift burned in the campfire!');
    send({ t: 'nyr', a: 'xbn', i: g.i });
    return true;
  }
  function xRespawn(g) {
    g.state = 'tree'; g.holder = null; g.x = g.home.x; g.z = g.home.z; g.respawn = 0;
    g.mesh.position.set(g.x, 0.06, g.z); g.mesh.visible = true;
  }
  function updateXGifts(dt) {
    const tnow = performance.now() / 1000;
    if (ny.xflame) { ny.xflame[0].scale.y = 1 + Math.sin(tnow * 9) * 0.15; ny.xflame[1].scale.y = 1 + Math.sin(tnow * 12 + 1) * 0.2; }
    if (ny.xheld && ny.xheldMesh) {
      const f = G.facing;
      ny.xheldMesh.position.set(G.x + Math.sin(f) * 0.9, G.y + 1.35 + Math.sin(tnow * 4) * 0.05, G.z + Math.cos(f) * 0.9);
      ny.xheldMesh.rotation.y = f;
    }
    for (const g of ny.xgifts) {
      if ((g.state === 'burned' || (g.state === 'ground' && g.respawn > 0)) && g.respawn > 0) {
        g.respawn -= dt;
        if (g.respawn <= 0) xRespawn(g);
      }
    }
    for (let k = ny.xfly.length - 1; k >= 0; k--) {
      const fl = ny.xfly[k];
      fl.t += dt;
      fl.vy -= 18 * dt;
      fl.m.position.x += fl.vx * dt; fl.m.position.y += fl.vy * dt; fl.m.position.z += fl.vz * dt;
      fl.m.rotation.x += dt * 6; fl.m.rotation.y += dt * 4;
      const lp = w2l(fl.m.position.x, fl.m.position.z);
      const groundH = (lp.x > HILL.x0 && lp.x < HILL.x1 && lp.z > HILL.top && lp.z < HILL.bot) ? hillY(lp.z) : 0;
      let done = false;
      if (fl.m.position.y <= groundH + 0.3 && fl.vy < 0) {
        fl.m.position.y = groundH + 0.3;
        if (Math.hypot(lp.x - XFIRE.x, lp.z - XFIRE.z) < 1.6) {
          const g = ny.xgifts[fl.i];
          scene.remove(fl.m); ny.xfly.splice(k, 1);
          xBurn(g, XFIRE.x, XFIRE.z);
          if (fl.mine !== false) { toast('😈🔥 The gift landed in the fire and burned!'); send({ t: 'nyr', a: 'xbn', i: fl.i }); }
          continue;
        }
        fl.bounces++;
        if (fl.bounces >= 3 || Math.abs(fl.vy) < 2.2) done = true;
        else { fl.vy = -fl.vy * 0.55; fl.vx *= 0.75; fl.vz *= 0.75; sfx('bounce'); }
      }
      if (fl.t > 6) done = true;
      if (done) {
        const g = ny.xgifts[fl.i];
        scene.remove(fl.m); ny.xfly.splice(k, 1);
        g.state = 'ground'; g.x = lp.x; g.z = lp.z; g.respawn = 0;
        g.mesh.position.set(lp.x, groundH + 0.06, lp.z); g.mesh.visible = true;
        if (fl.mine !== false) send({ t: 'nyr', a: 'xld', i: fl.i, x: lp.x, z: lp.z });
      }
    }
    for (let k = ny.xpuffs.length - 1; k >= 0; k--) {
      const p = ny.xpuffs[k];
      p.t += dt;
      for (const c of p.grp.children) {
        c.position.x += c.userData.v.x * dt; c.position.y += c.userData.v.y * dt; c.position.z += c.userData.v.z * dt;
        c.userData.v.y -= 2 * dt;
        c.material.opacity = Math.max(0, 1 - p.t / 1.2);
        c.rotation.x += dt * 5;
      }
      if (p.t > 1.2) { scene.remove(p.grp); ny.xpuffs.splice(k, 1); }
    }
  }

  // ---------- sledding hill ----------
  const nearHillTop = () => { const x = PLX(), z = PLZ(); return x > HILL.x0 - 5 && x < HILL.x1 + 3 && z > HILL.top - 6.5 && z < HILL.top + 3; };
  const nearHillBottom = () => { const x = PLX(), z = PLZ(); return x > HILL.x0 - 6 && x < HILL.x1 + 4 && z >= HILL.bot - 0.5 && z < HILL.bot + 10; };
  const onHillArea = () => { const x = PLX(), z = PLZ(); return x > HILL.x0 - 6 && x < HILL.x1 + 4 && z > HILL.top - 7 && z < HILL.bot + 10; };
  function placeLocal(lx, y, lz) {
    const w = l2w(lx, lz);
    G.x = w.x; G.z = w.z; G.y = y; G.vx = 0; G.vy = 0; G.vz = 0;
  }
  function sledSit() {
    if (ny.sled) return false;
    const lane = laneOf(PLX());
    const tb = ny.xtubes[lane];
    ny.sled = { lane, z: HILL.top - 2.6, x: laneX(lane), v: 0, t: 0, started: false, done: false, time: null, tube: tb, waitRace: false };
    tb.mesh.visible = true;
    placeLocal(ny.sled.x, HILL.H + 0.45, ny.sled.z);
    toast('🛷 You sit on the tube (lane ' + (lane + 1) + ')! Press 🛷 GO to slide.');
    send({ t: 'nyr', a: 'xsl', on: 1, lane, char: myChar() });
    return true;
  }
  function sledGo() {
    if (!ny.sled || ny.sled.started) return;
    if (ny.sledRace && ny.sledRace.phase === 'count') return;
    ny.sled.started = true; ny.sled.t = 0;
    sfx('jump');
  }
  function sledFinish() {
    const s = ny.sled;
    s.done = true; s.time = s.t;
    ny.sledTimes.push({ name: myName(), lane: s.lane, time: s.time });
    if (ny.sledBest == null || s.time < ny.sledBest) ny.sledBest = s.time;
    toast('🏁 Finish! Lane ' + (s.lane + 1) + ': ' + s.time.toFixed(2) + ' s');
    sfx('checkpoint');
    send({ t: 'nyr', a: 'xsf', lane: s.lane, time: +s.time.toFixed(2), name: myName() });
  }
  function sledOff() {
    const s = ny.sled; if (!s) return;
    ny.sled = null;
    clearTubeSitPose(M.playerMesh && M.playerMesh());
    send({ t: 'nyr', a: 'xsl', on: 0 });
    const tb = s.tube;
    // tube goes back to the top
    tb.mesh.position.set(tb.home.x, tb.home.y, tb.home.z); tb.mesh.rotation.set(0, 0, 0);
    placeLocal(s.x + 0.0, 0.05, Math.min(HILL.bot + 4, s.z + 2));
  }
  // ---- chairlift (v55): a real ski chair that carries the player (sitting) + their tube ----
  const LIFT_X = HILL.x0 - 2.0;
  const LIFT_SEAT = 2.55;          // chair seat height above the slope surface
  function makeRideChair() {
    const c = new THREE.Group();
    box(c, 0, LIFT_SEAT - 0.08, 0, 1.5, 0.14, 0.9, mat(0xe03131));
    box(c, 0, LIFT_SEAT + 0.45, 0.45, 1.5, 0.95, 0.1, mat(0xe03131)); // backrest behind the rider (rider faces -z = uphill)
    for (const sx of [-0.78, 0.78]) box(c, sx, LIFT_SEAT + 0.25, 0, 0.08, 0.08, 0.9, mat(0x8d1b1b));
    box(c, 0, LIFT_SEAT + 0.2, -0.5, 1.5, 0.07, 0.07, mat(0xcccccc)); // safety bar in front
    for (const sx of [-0.72, 0.72]) box(c, sx, LIFT_SEAT + 0.2, -0.25, 0.06, 0.06, 0.55, mat(0xcccccc)); // bar arms
    box(c, 0, (LIFT_SEAT + 4.3) / 2 + 0.4, 0.45, 0.08, 4.3 - LIFT_SEAT + 0.2, 0.08, mat(0x333333));
    box(c, 0, 4.25, 0.45, 0.3, 0.18, 0.3, mat(0x222222)); // grip on cable
    // tube carried under the chair
    const tb = tubeMesh(0x2f9e44); tb.position.set(0, LIFT_SEAT - 0.95, 0.1); tb.scale.setScalar(0.8); c.add(tb);
    box(c, 0, LIFT_SEAT - 0.5, 0.1, 0.06, 0.8, 0.06, mat(0x333333));
    c.userData.tube = tb;
    return c;
  }
  const liftZ = (k) => (HILL.bot + 3) + (HILL.top - 3 - (HILL.bot + 3)) * k;
  function liftUp() {
    if (ny.xlift || ny.sled) return;
    ny.xlift = { t: 0, dur: 7 };
    ny.liftRide = true;
    if (!ny.rideChair) { ny.rideChair = makeRideChair(); ny.decor.add(ny.rideChair); }
    ny.rideChair.visible = true;
    toast('🚡 Chairlift to the top! Sit back and enjoy the ride.');
    send({ t: 'nyr', a: 'xlf', on: 1 });
  }
  function sledRaceStart(remote) {
    ny.sledRace = { phase: 'count', t: 3 };
    if (!remote) send({ t: 'nyr', a: 'xsr' });
    toast('🏁 Tube race! Get ready…');
  }
  function updateSled(dt) {
    const s = ny.sled;
    if (s) {
      if (ny.sledRace && ny.sledRace.phase === 'count') { /* wait for GO */ }
      if (s.started && !s.done) {
        s.t += dt;
        const slope = HILL.H / (HILL.bot - HILL.top);
        s.v += (7.5 + slope * 6) * dt;
        s.v = Math.min(s.v, 17);
        s.z += s.v * dt;
        // steering between lanes with left/right input
        const steer = (G.inputX || 0);
        s.x += steer * 3 * dt;
        s.x = Math.max(HILL.lx0 + 0.8, Math.min(HILL.lx0 + HILL.laneW * 4 - 0.8, s.x));
        if (s.z >= HILL.bot + 2.6) { s.z = HILL.bot + 2.6; sledFinish(); }
      } else if (s.done) {
        s.v = Math.max(0, s.v - 8 * dt);
        s.z = Math.min(HILL.bot + 7, s.z + s.v * dt);
      }
      const bump = s.started ? Math.abs(Math.sin(s.z * 0.9)) * 0.28 * Math.min(1, s.v / 8) : 0;
      const y = hillY(s.z) + 0.45 + bump;
      placeLocal(s.x, y, s.z);
      // face downhill (+z local). local +z -> world: rot ? -x : +z
      G.facing = st.rot ? -Math.PI / 2 : 0;
      const tb = s.tube.mesh;
      tb.position.set(s.x, y - 0.4, s.z);
      tb.rotation.z = Math.sin(s.z * 0.9) * 0.08;
      /* tube sitting pose is applied in scene.onBeforeRender via applyTubeSitPose */
    }
    if (ny.xlift) {
      const L = ny.xlift;
      L.t += dt;
      const k = Math.min(1, L.t / L.dur);
      const z = liftZ(k);
      const surf = hillY(z);
      // sit on the chair: root at the chair seat (the sit pose folds the legs)
      placeLocal(LIFT_X, surf + LIFT_SEAT, z);
      G.vy = 0;
      G.facing = st.rot ? Math.PI / 2 : Math.PI; // face uphill (-z local)
      const pr = M.playerMesh && M.playerMesh()?.parent;
      if (pr) { pr.position.set(G.x, G.y, G.z); pr.rotation.y = G.facing; }
      if (ny.rideChair) ny.rideChair.position.set(LIFT_X, surf, z);
      if (k >= 1) {
        ny.xlift = null; ny.liftRide = false;
        if (ny.rideChair) ny.rideChair.visible = false;
        const pm = M.playerMesh && M.playerMesh();
        if (pm) { clearLiftSitPose(pm); clearTubeSitPose(pm); }
        placeLocal(laneX(0), HILL.H, HILL.top - 3);
        toast('🚡 You are at the top!');
        send({ t: 'nyr', a: 'xlf', on: 0 });
      }
    }
    // remote riders on the chairlift: chair follows the remote player, who is drawn sitting
    if (ny.remoteLift && ny.remoteLift.size && Coop && Coop.remotes) {
      for (const id of [...ny.remoteLift.keys()]) {
        const r = Coop.remotes.get(id);
        let ch = ny.remoteLiftChairs.get(id);
        if (!r) { if (ch) ch.visible = false; continue; }
        if (!ch) { ch = makeRideChair(); ny.decor.add(ch); ny.remoteLiftChairs.set(id, ch); }
        const lp = w2l(r.root.position.x, r.root.position.z);
        ch.visible = true;
        ch.position.set(lp.x, r.root.position.y - LIFT_SEAT, lp.z);
        r.root.rotation.y = st.rot ? Math.PI / 2 : Math.PI; // face uphill
      }
    }
    if (ny.xliftChair) {
      ny.xliftChair.visible = !ny.liftRide;
      // empty chairs keep circulating on the cable
      const tt = (performance.now() / 4000) % 2;
      const k = tt < 1 ? tt : 2 - tt;
      const z = (HILL.bot + 2) + (HILL.top - 2 - (HILL.bot + 2)) * k;
      ny.xliftChair.position.set(LIFT_X, hillY(z) + 4.3, z);
    }
    if (ny.sledRace) {
      const R = ny.sledRace;
      if (R.phase === 'count') {
        const before = Math.ceil(R.t);
        R.t -= dt;
        if (Math.ceil(R.t) !== before && R.t > 0) toast('🏁 ' + Math.ceil(R.t) + '…');
        if (R.t <= 0) {
          R.phase = 'go'; R.t = 0;
          toast('🏁 GO!');
          if (ny.sled && !ny.sled.started) { ny.sled.started = true; ny.sled.t = 0; }
        }
      } else { R.t += dt; if (R.t > 40) ny.sledRace = null; }
    }
    // remote riders: tube follows the remote player
    if (Coop && Coop.remotes && ny.remoteRide) {
      const used = new Set(ny.sled ? [ny.sled.lane] : []);
      ny.remoteRide.forEach((info, id) => {
        const lane = typeof info === 'object' ? info.lane : info;
        const r = Coop.remotes.get(id);
        const tb = ny.xtubes[lane];
        if (!r || !tb || used.has(lane)) return;
        used.add(lane);
        const lp = w2l(r.root.position.x, r.root.position.z);
        if (lp.z > HILL.top - 6 && lp.z < HILL.bot + 8) tb.mesh.position.set(lp.x, r.root.position.y - 0.35, lp.z);
      });
      const activeRemoteLanes = new Set([...ny.remoteRide.values()].map(v => typeof v === 'object' ? v.lane : v));
      for (let i = 0; i < 4; i++) {
        if (used.has(i)) continue;
        const tb = ny.xtubes[i];
        if (!activeRemoteLanes.has(i)) tb.mesh.position.set(tb.home.x, tb.home.y, tb.home.z);
      }
    }
  }

  function xBarButtons(b) {
    if (ny.sled) {
      if (!ny.sled.started) { b.push(['sgo', '🛷 GO!', 'red']); b.push(['srace', '🏁 TUBE RACE', '']); }
      if (ny.sled.done || !ny.sled.started) b.push(['soff', '🧍 GET OFF TUBE', '']);
      return;
    }
    if (ny.xheld) {
      b.push(['xthrow', '🎁 THROW GIFT', 'red']);
      const t = xGiveTarget();
      if (t) b.push(['xgive', '🎁 GIVE TO ' + t.name, 'red']);
      else if (!coopOn()) b.push(['xgive', '🎁 GIVE TO SNOWMAN PAL', '']);
      if (xNearFire()) b.push(['xburn', '🔥😈 BURN GIFT', 'red']);
      b.push(['xdrop', '⬇ PUT DOWN', '']);
    } else if (xNearGift()) b.push(['xpick', '🎁 PICK UP GIFT', 'red']);
    if (nearHillTop()) {
      b.push(['sit', '🛷 SIT ON TUBE', 'red']);
      b.push(['srace', '🏁 TUBE RACE', '']);
    } else if (nearHillBottom()) b.push(['lift', '🚡 LIFT TO TOP', 'red']);
  }
  function xAction(a) {
    if (a === 'xpick') return xPickup();
    if (a === 'xthrow') return xThrow();
    if (a === 'xgive') return xGive();
    if (a === 'xburn') return xBurnHeld();
    if (a === 'xdrop') { const g = xPlaceHeld('ground', PLX(), PLZ()); if (g) send({ t: 'nyr', a: 'xld', i: g.i, x: g.x, z: g.z }); return true; }
    if (a === 'sit') return sledSit();
    if (a === 'sgo') { sledGo(); return true; }
    if (a === 'soff') { sledOff(); return true; }
    if (a === 'lift') { liftUp(); return true; }
    if (a === 'srace') { sledRaceStart(false); return true; }
    return false;
  }
  function xPacket(m) {
    const g = typeof m.i === 'number' ? ny.xgifts[m.i] : null;
    switch (m.a) {
      case 'xpk': if (g && g !== ny.xheld) { g.state = 'held'; g.holder = m.id; g.mesh.visible = false; } break;
      case 'xth': {
        if (!g) break;
        g.state = 'flying'; g.mesh.visible = false;
        const mm = xGiftMesh(XGIFT_COLS[g.i]); mm.position.set(m.x, m.y, m.z); scene.add(mm);
        ny.xfly.push({ i: g.i, m: mm, vx: m.vx, vy: m.vy, vz: m.vz, bounces: 0, t: 0, mine: false });
        break;
      }
      case 'xld': if (g) { g.state = 'ground'; g.x = m.x; g.z = m.z; g.mesh.position.set(m.x, 0.06, m.z); g.mesh.visible = true; } break;
      case 'xgv':
        if (!g) break;
        if (m.to === Coop.id) {
          if (ny.xheld && ny.xheld !== g) { const h = ny.xheld; h.state = 'ground'; h.mesh.visible = true; }
          g.state = 'held'; g.holder = 'me'; g.mesh.visible = false; ny.xheld = g;
          if (!ny.xheldMesh) { ny.xheldMesh = xGiftMesh(XGIFT_COLS[g.i]); scene.add(ny.xheldMesh); }
          ny.xheldMesh.visible = true;
          toast('🎁 ' + (m.from || 'A friend') + ' gave you a gift from the Christmas tree!');
          sfx('checkpoint');
        } else { g.state = 'held'; g.holder = m.to; g.mesh.visible = false; }
        break;
      case 'xbn': if (g) { if (ny.xheld === g) { ny.xheld = null; if (ny.xheldMesh) ny.xheldMesh.visible = false; } xBurn(g, XFIRE.x, XFIRE.z); toast('😈🔥 A gift burned in the campfire!'); } break;
      case 'xsl': if (m.on) ny.remoteRide.set(m.id, { lane: m.lane | 0, char: m.char || '' }); else ny.remoteRide.delete(m.id); break;
      case 'xsr': sledRaceStart(true); break;
      case 'xsf': ny.sledTimes.push({ name: m.name || 'friend', lane: m.lane, time: m.time }); toast('🏁 ' + (m.name || 'A friend') + ' finished lane ' + ((m.lane | 0) + 1) + ': ' + m.time + ' s'); break;
    }
  }


  // ---------------- LIFECYCLE ----------------
  function build(root) {
    ny.root = root;
    if (!isWinter()) { cleanup(); return; }
    ny.built = true;
    ny.on = false; ny.fall = null; ny.gear = null;
    ny.heldBall = null; ny.building = false; ny.wrapped = null; ny.inbox = [];
    ny.ev = null; ny.lastHour = null;
    ny.castle.builders = new Map(); ny.castle.builderChar = new Map();
    buildDecor(root);
    buildTreeAndHill(root);
  }

  function update(dt) {
    if (!ny.built || !inVillageWorld() || !st.built) return;
    if (G.state === 'playing') {
      updateRink(dt);
      updateBalls(dt);
      updateCastle(dt);
      updateThrown(dt);
      updateXGifts(dt);
      updateSled(dt);
      updateEvents(dt);
      // build broadcast
      if (ny.building) { ny.bT = (ny.bT || 0) + dt; if (ny.bT > 0.6) { ny.bT = 0; send({ t: 'nyr', a: 'build', on: 1, c: myChar() }); } }
    }
    // twinkle lights
    const t = performance.now() / 1000;
    for (const l of ny.lights) {
      const on = Math.sin(t * 3 + l.ph) > -0.2;
      l.m.color.setHex(on ? l.base : 0x333333);
    }
    renderBar();
    updateProgressHud();
  }

  function cleanup() {
    ny.built = false;
    if (ny.gear) { removeGear(M.playerMesh && M.playerMesh(), ny.gear); ny.gear = null; }
    ny.remoteGear.forEach(c => removeGear(c.mesh, c.gear));
    ny.remoteGear.clear();
    ny.on = false;
    resetPose();
    barEl.classList.add('hidden');
    bannerEl.classList.add('hidden');
    scoreEl.classList.add('hidden');
    progEl.classList.add('hidden');
    closeModal();
  }

  const api = {
    build, update, cleanup,
    RINK, FIELD,
    debug: ny,
    startEvent, endEvent,
    startFall,
    enterRink, exitRink,
    stackSnowman, pickupBall, putBallOnTop, dropLiftedBall, findStackTarget,
    throwSnowball,
    openWrapModal, giveGift, openGift,
    localOf: () => ({ x: PLX(), z: PLZ() }),
    toWorld: l2w,
    isOnRink: () => ny.on,
    XTREE, XFIRE, HILL, hillY, laneX,
    xPickup, xThrow, xGive, xBurnHeld, sledSit, sledGo, sledOff, liftUp, sledRaceStart: () => sledRaceStart(false)
  };
  window.__mspNyVillage = api;
  return api;
}
