// Parkour Overhaul (js/parkour2.js) — Monster School Infinite Parkour
// Varied obstacles (moving X/Y, crumble, slime bounce, ladders & vines, slippery ice,
// rotating bars, lava pools, secret coin chests), 10-stage cycling themes
// (School -> Nether -> End -> Winter), New Year/Winter parkour elements with
// sliding garland ropes + balance meter, and 2-Phase Event Boss
// (Giant Snowman -> Christmas Tree + wearable Santa Hat reward).
import * as THREE from '../vendor/three.module.js';
import { initImmortal } from './immortal.js';
import { isWinter } from './winter.js';

const LS_SANTA_OWNED = 'msp_pk_santahat';
const LS_SANTA_ON = 'msp_pk_santahat_on';

/* =========================================================================
 * WINTER_SKIN_DEFS — Anisa's Approved Winter Skins (all 9 characters)
 * =========================================================================
 * Unlocked by defeating BOTH Winter Chase Bosses (Snowman + Christmas Tree).
 * Data-driven per-character definitions rendered by winterSkins.apply().
 * ========================================================================= */
export const WINTER_SKIN_DEFS = {
  'Ghast': {
    style: 'ghast_winter',
    crownColor: 0x8be9ff,
    bowColor: 0x1d5bd6,
    sockColor: 0xd62828,
    sockCuffColor: 0xffffff,
  },
  'Creeper': {
    style: 'creeper_snowman',
    snowColor: 0xf4f8fc,
    stripeBlue: 0x1f5fd1,
    stripeWhite: 0xffffff,
    twigColor: 0x6b3f1d,
    carrotColor: 0xff7a00,
  },
  'Slime': {
    style: 'slime_gift',
    giftGreen: 0x5cc94c,
    ribbonColor: 0xff3b6b,
  },
  'Wither Skeleton': {
    style: 'wither_pumpkin',
    pumpkinColor: 0x703b19,
    barkColor: 0x3f2414,
    coatColor: 0x4d2363,
    furColor: 0xe8dcc2,
    vineColor: 0x2d6b28,
  },
  'Skeleton': {
    style: 'skeleton_pumpkin',
    pumpkinColor: 0xf08218,
    branchColor: 0xa87646,
    sweaterColor: 0xb82222,
    scarfGreen: 0x267a36,
    scarfCream: 0xf5ecd6,
    vineColor: 0x3b8c32,
  },
  'Zombie Pigman': {
    style: 'pigman_winter',
    jacketColor: 0x1e7888,
    cuffColor: 0xeef5f7,
    sashColor: 0x784824,
    candyRed: 0xc92a2a,
    candyWhite: 0xf8fafc,
  },
  'Enderman': {
    style: 'enderman_winter',
    bodyWhite: 0xf4f8fc,
    shirtColor: 0x1c1e26,
    tieColor: 0xd62828,
    santaHat: true,
  },
  'Zombie': {
    style: 'zombie_winter',
    hatColor: 0xd62828,
    shirtColor: 0xf2c43d,
    heartColor: 0x2ea83b,
    pantsColor: 0x1e468a,
  },
  'Herobrine': {
    style: 'herobrine_winter',
    shirtColor: 0xf4f7fa,
    tieRed: 0xc92a2a,
    tieDark: 0x7a1616,
    pantsColor: 0x4a3222,
  },
};
const LS_WINTER_UNLOCKED = 'msp_winter_skins_unlocked';
const LS_WINTER_ON = 'msp_winter_skin_on';


const BOX = new THREE.BoxGeometry(1, 1, 1);
const SPH = new THREE.SphereGeometry(0.5, 10, 8);
const RING = new THREE.RingGeometry(0.75, 1.0, 20);

function makePixelTex(grid, palette, repeatX = 1, repeatY = 1) {
  const h = grid.length, w = grid[0].length;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = grid[y][x];
      if (!palette[ch]) continue;
      ctx.fillStyle = palette[ch];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

const MAT_CACHE = new Map();
function lambert(col, extra) {
  const key = col + '_' + (extra ? JSON.stringify(extra) : '');
  if (MAT_CACHE.has(key)) return MAT_CACHE.get(key);
  const m = new THREE.MeshLambertMaterial(Object.assign({ color: col }, extra || {}));
  MAT_CACHE.set(key, m);
  return m;
}
function basic(col, extra) {
  const key = 'b_' + col + '_' + (extra ? JSON.stringify(extra) : '');
  if (MAT_CACHE.has(key)) return MAT_CACHE.get(key);
  const m = new THREE.MeshBasicMaterial(Object.assign({ color: col }, extra || {}));
  MAT_CACHE.set(key, m);
  return m;
}

const SLIME_MAT = new THREE.MeshLambertMaterial({
  map: makePixelTex([
    'bbbbbbbb', 'bggggggb', 'bgGGGGgb', 'bgGccGgb',
    'bgGccGgb', 'bgGGGGgb', 'bggggggb', 'bbbbbbbb'
  ], { b: '#3fa334', g: '#65e858', G: '#8cff7a', c: '#2e8a26' }),
  transparent: true, opacity: 0.92
});

const ICE_MAT = new THREE.MeshLambertMaterial({
  map: makePixelTex([
    'iIiiiiiW', 'IiiiiiWi', 'iiiiiWii', 'iiiiWiii',
    'iiiWiiiI', 'iiWiiiIi', 'iWiiiIii', 'WiiiIiii'
  ], { i: '#7ad8ff', I: '#9ce6ff', W: '#e4f8ff' }),
  transparent: true, opacity: 0.90
});

const SNOW_MAT = new THREE.MeshLambertMaterial({
  map: makePixelTex([
    'ssssssss', 'sSssssSs', 'ssssssss', 'sssSssss',
    'ssssssss', 'sSssssss', 'sssssSss', 'bbbbbbbb'
  ], { s: '#f2f9ff', S: '#ffffff', b: '#cfe6f7' })
});

const CANDY_MAT = new THREE.MeshLambertMaterial({
  map: makePixelTex([
    'rrwwrrww', 'rwwrrwwr', 'wwrrwwrr', 'wrrwwrrw',
    'rrwwrrww', 'rwwrrwwr', 'wwrrwwrr', 'wrrwwrrw'
  ], { r: '#e62635', w: '#ffffff' })
});

const GIFT_MATS = [
  ['#e53935', '#ffd54f'],
  ['#2e7d32', '#ff5252'],
  ['#1e88e5', '#ffffff'],
  ['#8e24aa', '#ffd54f']
].map(([bg, rib]) => new THREE.MeshLambertMaterial({
  map: makePixelTex([
    'aaaRRaaa', 'aaaRRaaa', 'aaaRRaaa', 'RRRRRRRR',
    'RRRRRRRR', 'aaaRRaaa', 'aaaRRaaa', 'aaaRRaaa'
  ], { a: bg, R: rib })
}));

const LADDER_MAT = lambert(0xa66a38);
const VINE_MAT = lambert(0x3ca844);
const GARLAND_MAT = lambert(0x1f6e34);
const CHEST_WOOD = lambert(0x8a5224);
const CHEST_GOLD = lambert(0xffd23f, { emissive: 0x553a00 });

function box(parent, x, y, z, sx, sy, sz, m) {
  const mesh = new THREE.Mesh(BOX, m);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  parent.add(mesh);
  return mesh;
}

function buildCandyCane(parent, x, y, z, scale = 1, yaw = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  g.scale.setScalar(scale);
  box(g, 0, 1.15, 0, 0.24, 2.3, 0.24, CANDY_MAT);
  box(g, 0.22, 2.36, 0, 0.48, 0.22, 0.24, CANDY_MAT);
  box(g, 0.44, 2.15, 0, 0.22, 0.44, 0.24, CANDY_MAT);
  parent.add(g);
  return g;
}

function buildChristmasTree(parent, x, y, z, scale = 1) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  box(g, 0, 0.45, 0, 0.45, 0.9, 0.45, lambert(0x6b3f1d));
  const green = lambert(0x1f6e34);
  for (const [ty, tw, th] of [[1.1, 2.0, 0.95], [1.9, 1.55, 0.9], [2.65, 1.05, 0.85], [3.25, 0.55, 0.65]]) {
    box(g, 0, ty, 0, tw, th, tw, green);
  }
  const cols = [0xff3b3b, 0xffd54f, 0x4fc3f7, 0xff66cc];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tier = i % 3;
    const r = [0.95, 0.72, 0.48][tier];
    const ty = [1.1, 1.85, 2.55][tier];
    box(g, Math.cos(a) * r, ty, Math.sin(a) * r, 0.22, 0.22, 0.22, basic(cols[i % cols.length]));
  }
  const star = box(g, 0, 3.8, 0, 0.42, 0.42, 0.18, basic(0xffe14d));
  star.rotation.z = Math.PI / 4;
  g.userData.star = star;
  parent.add(g);
  return g;
}

function buildMiniSnowmanMesh(scale = 1) {
  const g = new THREE.Group();
  g.scale.setScalar(scale);
  box(g, 0, 0.45, 0, 0.95, 0.9, 0.95, SNOW_MAT);
  box(g, 0, 1.25, 0, 0.74, 0.7, 0.74, SNOW_MAT);
  box(g, 0, 1.88, 0, 0.56, 0.56, 0.56, SNOW_MAT);
  box(g, -0.12, 1.94, 0.29, 0.08, 0.08, 0.04, basic(0x111111));
  box(g, 0.12, 1.94, 0.29, 0.08, 0.08, 0.04, basic(0x111111));
  box(g, 0, 1.85, 0.38, 0.10, 0.10, 0.28, lambert(0xff7a1a));
  box(g, 0, 1.58, 0, 0.64, 0.14, 0.64, lambert(0xd92424));
  box(g, 0, 2.20, 0, 0.66, 0.10, 0.66, lambert(0x1c1c24));
  box(g, 0, 2.48, 0, 0.44, 0.46, 0.44, lambert(0x1c1c24));
  box(g, -0.58, 1.32, 0, 0.48, 0.09, 0.09, lambert(0x6b3f1d));
  box(g, 0.58, 1.32, 0, 0.48, 0.09, 0.09, lambert(0x6b3f1d));
  return g;
}

function buildSantaHatMesh(hs) {
  const g = new THREE.Group();
  g.userData.noSkin = true;
  box(g, 0, 0.04, 0, hs * 1.16, hs * 0.22, hs * 1.16, lambert(0xffffff));
  box(g, 0, hs * 0.28, -hs * 0.04, hs * 0.96, hs * 0.36, hs * 0.96, lambert(0xd92424));
  box(g, 0, hs * 0.56, -hs * 0.14, hs * 0.68, hs * 0.30, hs * 0.68, lambert(0xd92424));
  box(g, 0, hs * 0.78, -hs * 0.30, hs * 0.42, hs * 0.24, hs * 0.42, lambert(0xd92424));
  box(g, 0, hs * 0.80, -hs * 0.54, hs * 0.28, hs * 0.28, hs * 0.28, lambert(0xffffff));
  return g;
}

export function initParkour2(M) {
  if (!M || window.__mspParkour2) return window.__mspParkour2;
  const immortal = initImmortal(M);
  const { scene, G, W } = M;

  const state = {
    climbs: [],
    chests: [],
    snowmen: [],
    garlandBal: 0,
    garlandFallLock: 0,
    onGarland: false,
    inBossArena: false,
    santaOwned: false,
    santaOn: false,
    santaMesh: null,
  };
  try {
    state.santaOwned = localStorage.getItem(LS_SANTA_OWNED) === '1';
    state.santaOn = localStorage.getItem(LS_SANTA_ON) === '1';
  } catch (e) {}

  function toast(msg) { try { M.toast && M.toast(msg); } catch (e) {} }
  function sfx(name) { try { M.AudioSys && M.AudioSys.sfx && M.AudioSys.sfx(name); } catch (e) {} }
  function burst(x, y, z, col, n = 12, spd = 5) { try { M.spawnBurst && M.spawnBurst(x, y, z, col, n, spd); } catch (e) {} }
  function addCoins(n) { try { M.addLocalCoins && M.addLocalCoins(n); } catch (e) {} }
  function myChar() {
    const pm = M.playerMesh && M.playerMesh();
    return (pm && pm.userData && pm.userData.name) || 'Wither Skeleton';
  }
  function inParkour() {
    const C = window.Coop;
    const ar = (C && C.getArena) ? C.getArena() : 'parkour';
    return ar === 'parkour';
  }
  function isHost() {
    const C = window.Coop;
    return !C || !C.active || !!C.isHost;
  }
  function sendBossPkt(data) {
    const C = window.Coop;
    if (!C || !C.active || !C.send) return;
    C.send(Object.assign({ t: 'pkboss', id: C.id, eid: C.newEid ? C.newEid() : (Date.now() + '' + Math.random()) }, data));
  }


  // ---------------- WINTER SKINS SYSTEM (DATA-DRIVEN) ----------------
  const winterSkins = {
    unlocked: false,
    enabled: false,
    remoteMode: null,
    defs: WINTER_SKIN_DEFS,
    isActiveFor(charName) {
      if (this.remoteMode === 'winter') return true;
      if (this.remoteMode === 'normal') return false;
      return !!(this.unlocked && this.enabled && WINTER_SKIN_DEFS[charName]);
    },
    apply(ch, charName) {
      const def = WINTER_SKIN_DEFS[charName];
      if (!def) return;
      ch.userData.skinId = 'winter';
      const parts = (ch.userData && ch.userData.parts) || {};
      const head = parts.head || null;
      const arms = parts.arms || [];
      const legs = parts.legs || [];
      const tentacles = parts.tentacles || [];
      const torso = ch.children.find(o => o.isMesh && o !== head && !(o.userData && o.userData.noSkin)) || null;

      const wg = new THREE.Group();
      wg.userData.noSkin = true;

      const pixMat = (rows, pal, extra) => new THREE.MeshLambertMaterial(Object.assign({ map: makePixelTex(rows, pal, 1, 1) }, extra || {}));
      const setMeshMat = (obj, mat) => {
        if (!obj) return;
        obj.traverse(o => { if (o.isMesh && !(o.userData && o.userData.noSkin)) o.material = mat; });
      };
      const addPart = (parent, x, y, z, sx, sy, sz, mat, rx = 0, ry = 0, rz = 0) => {
        const m = new THREE.Mesh(BOX, mat);
        m.position.set(x, y, z);
        m.scale.set(sx, sy, sz);
        if (rx) m.rotation.x = rx;
        if (ry) m.rotation.y = ry;
        if (rz) m.rotation.z = rz;
        m.userData.noSkin = true;
        parent.add(m);
        return m;
      };
      const addVineTail = (parent, yBase, zBack, col) => {
        const vm = lambert(col);
        const leafM = lambert(0x4ea83b);
        const seg1 = new THREE.Group();
        seg1.position.set(0, yBase, zBack);
        seg1.userData.noSkin = true;
        addPart(seg1, 0, -0.04, -0.14, 0.085, 0.085, 0.30, vm, -0.25, 0, 0);

        const seg2 = new THREE.Group();
        seg2.position.set(0, -0.09, -0.28);
        seg2.userData.noSkin = true;
        addPart(seg2, 0, -0.04, -0.13, 0.075, 0.075, 0.28, vm, -0.15, 0, 0);
        // Little curly side tendril on segment 2
        addPart(seg2, 0.08, 0.04, -0.12, 0.12, 0.05, 0.05, vm, 0, 0.3, 0.45);
        seg1.add(seg2);

        const seg3 = new THREE.Group();
        seg3.position.set(0, -0.06, -0.26);
        seg3.userData.noSkin = true;
        addPart(seg3, 0, 0.02, -0.10, 0.065, 0.065, 0.22, vm, 0.2, 0, 0);
        // Green leaf at tip
        const leaf = new THREE.Group();
        leaf.position.set(0, 0.06, -0.21);
        leaf.userData.noSkin = true;
        addPart(leaf, 0, 0, -0.06, 0.18, 0.04, 0.24, leafM, 0.25, 0, 0.15);
        addPart(leaf, 0, 0.02, -0.16, 0.10, 0.035, 0.10, leafM, 0.3, 0, 0.15);
        seg3.add(leaf);
        seg2.add(seg3);

        parent.add(seg1);
        ch.userData.pkVineTail = { seg1, seg2, seg3, leaf, phase: Math.random() * 6 };
      };

      // ---- 1. GHAST: white cube, blue bow + long ribbons, icy spiky ICE CROWN, red Christmas socks on alternating tentacles ----
      if (def.style === 'ghast_winter') {
        const bb = head ? new THREE.Box3().setFromObject(head) : null;
        const hs = bb ? Math.max(1.4, bb.max.x - bb.min.x) : 2.2;
        const hy = bb ? (bb.min.y + bb.max.y) / 2 : 2.02;
        const topY = bb ? bb.max.y : (hy + hs / 2);
        const half = hs / 2;
        const bowM = lambert(def.bowColor);
        const bowDark = lambert(0x133e99);
        const iceM = lambert(def.crownColor, { emissive: 0x38bdf8, emissiveIntensity: 0.32 });
        const iceLight = basic(0xdcf6ff);

        // Happy smiling Winter Ghast face (closed happy eyes + light-blue cheeks + big smile!)
        if (head) {
          const gWhite = pixMat([
            'wwwwwwww','wWwwwwww','wwwwwwWw','wwwwwwww',
            'wwWwwwww','wwwwwwww','wwwwwWww','wwwwwwww'
          ], { w: '#f7fafc', W: '#e6eef5' });
          const gSmileFace = pixMat([
            'wwwwwwwwwwwwwwww','wwwwwwwwwwwwwwww','wwwwwwwwwwwwwwww','wwwwwwwwwwwwwwww',
            'wwwwwwwwwwwwwwww','wwkkkkwwwwkkkkww','wwkkkkwwwwkkkkww','wwbbbbwwwwbbbbww',
            'wwwwwwwwwwwwwwww','wwwwkwwwwwwkwwww','wwwwwkwwwwkwwwww','wwwwwwkkkkwwwwww',
            'wwwwwwwwwwwwwwww','wwwwwwwwwwwwwwww','wwwwwwwwwwwwwwww','wwwwwwwwwwwwwwww'
          ], { w: '#f7fafc', k: '#1c202e', b: '#8cd3ff' });
          head.material = [gWhite, gWhite, gWhite, gWhite, gSmileFace, gWhite];
        }

        // Royal blue bow on top-left corner + front ribbon notch + long hanging ribbons on both sides
        const bowG = new THREE.Group();
        bowG.position.set(-half + 0.12, topY + 0.18, half - 0.10);
        addPart(bowG, 0, 0, 0, 0.22, 0.20, 0.22, bowDark);
        addPart(bowG, -0.24, 0.06, 0, 0.34, 0.26, 0.18, bowM, 0, 0, 0.32);
        addPart(bowG,  0.24, 0.08, 0, 0.34, 0.24, 0.18, bowM, 0, 0, -0.28);
        wg.add(bowG);
        // Top-front blue ribbon V-notch + side long ribbons
        addPart(wg, 0, topY + 0.03, 0, hs * 0.98, 0.06, 0.22, bowM);
        addPart(wg, 0, topY - 0.18, half + 0.03, 0.22, 0.38, 0.06, bowM);
        addPart(wg, -half - 0.08, hy - 0.12, 0.08, 0.12, hs * 0.95, 0.22, bowM, 0, 0, -0.14);
        addPart(wg,  half + 0.08, hy - 0.12, 0.08, 0.12, hs * 0.95, 0.22, bowM, 0, 0,  0.14);

        // Icy-blue spiky ICE CROWN on top-right corner
        const crG = new THREE.Group();
        crG.position.set(half - 0.28, topY + 0.06, half - 0.24);
        addPart(crG, 0, 0.06, 0, 0.56, 0.14, 0.56, iceM);
        addPart(crG, -0.18, 0.24,  0.16, 0.12, 0.32, 0.12, iceLight, 0, 0,  0.22);
        addPart(crG,  0.00, 0.32,  0.18, 0.14, 0.46, 0.14, iceM);
        addPart(crG,  0.18, 0.24,  0.16, 0.12, 0.34, 0.12, iceLight, 0, 0, -0.22);
        addPart(crG, -0.16, 0.22, -0.16, 0.12, 0.28, 0.12, iceM, 0, 0, 0.15);
        addPart(crG,  0.16, 0.22, -0.16, 0.12, 0.28, 0.12, iceM, 0, 0, -0.15);
        wg.add(crG);

        // Red Christmas socks with white cuff on every other tentacle (0, 2, 4, 6, 8)
        const sockM = lambert(def.sockColor);
        const cuffM = lambert(def.sockCuffColor);
        tentacles.forEach((t, idx) => {
          if (idx % 2 !== 0) return;
          // Find lowest point of this tentacle mesh
          let minY = -0.85;
          t.traverse(o => {
            if (o.isMesh && o.geometry && o.geometry.parameters) {
              const h = o.geometry.parameters.height || 0.7;
              minY = Math.min(minY, o.position.y - h / 2);
            }
          });
          addPart(t, 0, minY + 0.36, 0, 0.27, 0.12, 0.27, cuffM);
          addPart(t, 0, minY + 0.15, 0, 0.25, 0.34, 0.25, sockM);
          addPart(t, 0, minY + 0.04, 0.10, 0.24, 0.16, 0.26, sockM); // cute sock toe!
        });
      }

      // ---- 2. CREEPER: Snowman (white body, coal buttons, carrot nose, blue-white striped beanie & scarf, twig feet) ----
      else if (def.style === 'creeper_snowman') {
        const snowBase = pixMat([
          'wwwwwwww','wWwwwwww','wwwwwwWw','wwwwwwww',
          'wwWwwwww','wwwwwwww','wwwwwWww','wwwwwwww'
        ], { w: '#f5f9fc', W: '#dce8f2' });
        const snowFace = pixMat([
          'wwwwwwww','wwwwwwww','wkkwwkkw','wkkwwkkw',
          'wwwwwwww','wwkwwkww','wwwkkwww','wwwwwwww'
        ], { w: '#f5f9fc', k: '#181a24' });
        const snowTorsoFront = pixMat([
          'wwwwwwww','wwwkkwww','wwwkkwww','wwwwwwww',
          'wwwkkwww','wwwkkwww','wwwwwwww','wwwkkwww',
          'wwwkkwww','wwwwwwww','wwwkkwww','wwwkkwww'
        ], { w: '#f5f9fc', k: '#181a24' });
        const twigM = lambert(def.twigColor);
        const blueM = lambert(def.stripeBlue);
        const whiteM = lambert(def.stripeWhite);

        if (head) head.material = [snowBase, snowBase, snowBase, snowBase, snowFace, snowBase];
        if (torso) torso.material = [snowBase, snowBase, snowBase, snowBase, snowTorsoFront, snowBase];
        const barkTex = pixMat([
          'bdbdbdbd','dbdbdbdb','bdbbdbdb','dbdbbdbd',
          'bdbdbdbd','dbbdbdbd','bdbdbdbd','dbdbdbdb'
        ], { b: '#6b3f1d', d: '#4a2911' });
        const twigDark = lambert(0x4a2911);
        legs.forEach((l, i) => {
          setMeshMat(l, barkTex);
          // Keep ONLY the 4 legs themselves as thin brown twig branches (white snowman torso stays 100% clean above!)
          l.scale.set(0.56, 1.0, 0.56);
          const dirZ = i < 2 ? 1 : -1;
          const dirX = (i % 2 === 0) ? -1 : 1;
          // Delicate thin twig toes at the very bottom of each branch leg (no bulky stump!)
          addPart(l, dirX * 0.14, -0.40, dirZ * 0.10, 0.24, 0.06, 0.07, twigM, 0, dirX * 0.4, 0);
          addPart(l, 0, -0.40, dirZ * 0.16, 0.07, 0.06, 0.24, twigDark, 0, 0, 0);
        });

        // 3D orange carrot nose sticking out front of face
        addPart(wg, 0, 1.48, 0.36, 0.11, 0.11, 0.26, lambert(def.carrotColor));

        // Blue-white striped beanie tilted on top of head + pom-pom
        const bG = new THREE.Group();
        bG.position.set(0.02, 1.80, 0);
        bG.rotation.z = -0.18;
        addPart(bG, 0, 0.05, 0, 0.62, 0.12, 0.62, blueM);
        addPart(bG, 0, 0.16, 0, 0.56, 0.10, 0.56, whiteM);
        addPart(bG, 0, 0.26, 0, 0.48, 0.10, 0.48, blueM);
        addPart(bG, 0.06, 0.35, 0, 0.36, 0.10, 0.36, whiteM);
        addPart(bG, 0.14, 0.42, 0, 0.24, 0.09, 0.24, blueM);
        addPart(bG, 0.24, 0.44, 0, 0.18, 0.18, 0.18, whiteM);
        wg.add(bG);

        // Blue-white striped scarf around neck + hanging tail on right
        addPart(wg, 0, 1.24, 0, 0.60, 0.13, 0.42, blueM);
        addPart(wg, 0, 1.24, 0.215, 0.18, 0.13, 0.03, whiteM);
        addPart(wg, -0.20, 1.24, 0.215, 0.12, 0.13, 0.03, whiteM);
        addPart(wg,  0.20, 1.24, 0.215, 0.12, 0.13, 0.03, whiteM);
        // Hanging scarf tail
        addPart(wg, 0.18, 1.09, 0.22, 0.15, 0.10, 0.08, blueM);
        addPart(wg, 0.18, 0.99, 0.22, 0.15, 0.10, 0.08, whiteM);
        addPart(wg, 0.18, 0.89, 0.22, 0.15, 0.10, 0.08, blueM);
        addPart(wg, 0.18, 0.79, 0.22, 0.15, 0.10, 0.08, whiteM);
      }

      // ---- 3. SLIME: Green gift cube with pink-red ribbon cross & big bow on top ----
      else if (def.style === 'slime_gift') {
        const ribM = lambert(def.ribbonColor, { emissive: 0x55081a, emissiveIntensity: 0.18 });
        const ribDark = lambert(0xc81e4b);
        // Vertical & horizontal pink-red ribbon bands hugging the 0.90 cube (keeping Slime's cute eyes visible!)
        addPart(wg, 0, 0.45, 0, 0.18, 0.93, 0.93, ribM);
        addPart(wg, 0, 0.30, 0, 0.93, 0.16, 0.93, ribM);
        addPart(wg, 0, 0.45, 0, 0.93, 0.93, 0.18, ribM);
        // Big festive bow on top (y = 0.92) with loops and flowing tails
        const bowG = new THREE.Group();
        bowG.position.set(0, 0.94, 0);
        addPart(bowG, 0, 0.04, 0, 0.20, 0.16, 0.20, ribDark);
        addPart(bowG, -0.24, 0.14, 0, 0.36, 0.24, 0.18, ribM, 0, 0,  0.35);
        addPart(bowG,  0.24, 0.14, 0, 0.36, 0.24, 0.18, ribM, 0, 0, -0.35);
        addPart(bowG, -0.44, -0.02, 0, 0.34, 0.10, 0.16, ribM, 0, 0, -0.45);
        addPart(bowG,  0.44, -0.02, 0, 0.34, 0.10, 0.16, ribM, 0, 0,  0.45);
        wg.add(bowG);
      }

      // ---- 4. WITHER SKELETON: Dark brown carved pumpkin head, dark branch limbs, open purple coat w/ fur cuffs, vine tail ----
      else if (def.style === 'wither_pumpkin') {
        const pSide = pixMat([
          'dppdpppdpppdppdp','dppdpppdpppdppdp','dppdpppdpppdppdp','dppdpppdpppdppdp',
          'dppdpppdpppdppdp','dppdpppdpppdppdp','dppdpppdpppdppdp','dppdpppdpppdppdp',
          'dppdpppdpppdppdp','dppdpppdpppdppdp','dppdpppdpppdppdp','dppdpppdpppdppdp',
          'dppdpppdpppdppdp','dppdpppdpppdppdp','dppdpppdpppdppdp','dppdpppdpppdppdp'
        ], { p: '#914215', d: '#522207' });
        const pFront = pixMat([
          'dppdpppdpppdppdp','dppdpppdpppdppdp','dppdpppdpppdppdp','dppdpppdpppdppdp',
          'dppdpppdpppdppdp','dpkkkkdppdkkkkdp','dpkkkkdppdkkkkdp','dpkkwkdppdkwkkdp',
          'dpkkkkdppdkkkkdp','dppdpppdpppdppdp','dppkppppppppkppd','dppkkttttttkkppd',
          'dpppktkttktkpppd','dppdpkkkkkkpdppd','dppdpppdpppdppdp','dppdpppdpppdppdp'
        ], { p: '#914215', d: '#522207', k: '#120a05', w: '#ece4d3', t: '#f2e8d0' });
        const barkM = lambert(def.barkColor);
        const coatM = lambert(def.coatColor);
        const furM = lambert(def.furColor);
        const coatFront = pixMat([
          'ccbbbbcc','ccbbbbcc','ccbbbbcc','ccbbbbcc',
          'ccbbbbcc','ccbbbbcc','ccbbbbcc','ccbbbbcc',
          'ccbbbbcc','ccbbbbcc','ccbbbbcc','ccbbbbcc'
        ], { c: '#4d2363', b: '#3f2414' });

        if (head) head.material = [pSide, pSide, pSide, pSide, pFront, pSide];
        if (torso) torso.material = [coatM, coatM, coatM, coatM, coatFront, coatM];
        legs.forEach(l => setMeshMat(l, barkM));
        arms.forEach(a => {
          setMeshMat(a, barkM);
          // Purple coat sleeve + cream fur cuff on upper/mid arm
          addPart(a, 0, -0.26, 0, 0.23, 0.56, 0.23, coatM);
          addPart(a, 0, -0.56, 0, 0.25, 0.11, 0.25, furM);
        });
        // Open purple coat lapels & lower coat skirts flaring out slightly
        addPart(wg, -0.22, 0.88, 0, 0.20, 0.44, 0.30, coatM, 0, 0, -0.08);
        addPart(wg,  0.22, 0.88, 0, 0.20, 0.44, 0.30, coatM, 0, 0,  0.08);
        // Stem + curly vine on top of dark pumpkin head (y = 2.34)
        addPart(wg, 0, 2.40, 0, 0.12, 0.18, 0.12, barkM, 0, 0, 0.15);
        addPart(wg, 0.12, 2.44, 0.04, 0.18, 0.06, 0.06, lambert(def.vineColor), 0, 0, 0.3);
        // Curly green vine tail with leaf
        addVineTail(wg, 1.0, -0.20, def.vineColor);
      }

      // ---- 5. SKELETON: Orange jack-o'-lantern w/ 2 vine curls, light branch limbs, red gingerbread sweater, green/cream scarf, vine tail ----
      else if (def.style === 'skeleton_pumpkin') {
        const jSide = pixMat([
          'doodooodooodoodo','doodooodooodoodo','doodooodooodoodo','doodooodooodoodo',
          'doodooodooodoodo','doodooodooodoodo','doodooodooodoodo','doodooodooodoodo',
          'doodooodooodoodo','doodooodooodoodo','doodooodooodoodo','doodooodooodoodo',
          'doodooodooodoodo','doodooodooodoodo','doodooodooodoodo','doodooodooodoodo'
        ], { o: '#ff9020', d: '#c45808' });
        const jFront = pixMat([
          'doodooodooodoodo','doodooodooodoodo','doodooodooodoodo','doodooodooodoodo',
          'dokkkkdoookkkkdo','dokkkkdoookkkkdo','dokkkkdoookkkkdo','dokookdoookookdo',
          'doodooodooodoodo','dookkdoooookkdoo','dookkkkookkkkdoo','doookkkkkkkkodoo',
          'doooookkkkooodoo','doodooodooodoodo','doodooodooodoodo','doodooodooodoodo'
        ], { o: '#ff9020', d: '#c45808', k: '#1a0d04' });
        const brM = lambert(def.branchColor);
        const swM = lambert(def.sweaterColor);
        const swFront = pixMat([
          'rrrrrrrr','rrrrrrrr','rrrgggrr','rrgwgwgr',
          'rrrgggrr','rrgggggr','rrrgggrr','rrgwwggr',
          'rrrgggrr','rrgwwggr','rrgwwggr','rrrrrrrr'
        ], { r: '#b82222', g: '#b86d2c', w: '#ffffff' });

        if (head) head.material = [jSide, jSide, jSide, jSide, jFront, jSide];
        if (torso) torso.material = [swM, swM, swM, swM, swFront, swM];
        legs.forEach(l => setMeshMat(l, brM));
        arms.forEach(a => {
          setMeshMat(a, brM);
          // Red knitted sweater sleeve leaving light branch hand exposed
          addPart(a, 0, -0.24, 0, 0.21, 0.48, 0.21, swM);
        });
        // Stem + TWO curly green vines on top of jack-o'-lantern (y = 1.96)
        const vM = lambert(def.vineColor);
        addPart(wg, 0, 2.02, 0, 0.11, 0.16, 0.11, vM);
        addPart(wg, -0.20, 2.04, 0, 0.26, 0.06, 0.06, vM, 0, 0, 0.4);
        addPart(wg, -0.32, 1.94, 0.04, 0.07, 0.18, 0.07, vM, 0, 0, -0.2);
        addPart(wg,  0.20, 2.04, 0, 0.26, 0.06, 0.06, vM, 0, 0, -0.4);
        addPart(wg,  0.32, 1.94, 0.04, 0.07, 0.18, 0.07, vM, 0, 0, 0.2);
        // Green/cream striped scarf around neck (y = 1.46) + hanging tail
        const sgM = lambert(def.scarfGreen), scM = lambert(def.scarfCream);
        addPart(wg, 0, 1.46, 0, 0.56, 0.12, 0.34, sgM);
        addPart(wg, -0.14, 1.46, 0.175, 0.10, 0.12, 0.03, scM);
        addPart(wg,  0.14, 1.46, 0.175, 0.10, 0.12, 0.03, scM);
        addPart(wg,  0.18, 1.30, 0.18, 0.13, 0.09, 0.07, scM);
        addPart(wg,  0.18, 1.21, 0.18, 0.13, 0.09, 0.07, sgM);
        addPart(wg,  0.18, 1.12, 0.18, 0.13, 0.09, 0.07, scM);
        // Vine tail with leaf
        addVineTail(wg, 0.80, -0.18, def.vineColor);
      }

      // ---- 6. ZOMBIE PIGMAN: Teal buttoned jacket w/ shoulder sash & cuffs, red-white candy-stripe pants ----
      else if (def.style === 'pigman_winter') {
        const jSide = lambert(def.jacketColor);
        const jFront = pixMat([
          'tttttddt','ttttddtt','tttddttt','ttddtbtt',
          'tddttttt','ddtttbtt','tttttttt','tttttbtt',
          'tddttddt','tddttddt','tttttttt','tttttttt'
        ], { t: '#1e7888', d: '#784824', b: '#103b45' });
        const candyPants = pixMat([
          'rrwwrrww','rwwrrwwr','wwrrwwrr','wrrwwrrw',
          'rrwwrrww','rwwrrwwr','wwrrwwrr','wrrwwrrw',
          'rrwwrrww','rwwrrwwr','kkkkkkkk','kkkkkkkk'
        ], { r: '#c92a2a', w: '#f8fafc', k: '#2d221c' });
        const cuffM = lambert(def.cuffColor);

        if (torso) torso.material = [jSide, jSide, jSide, jSide, jFront, jSide];
        legs.forEach(l => setMeshMat(l, candyPants));
        arms.forEach(a => {
          // Teal jacket sleeve + white fur cuff over upper/mid arm, leaving Pigman hand at bottom
          addPart(a, 0, -0.22, 0, 0.285, 0.48, 0.285, jSide);
          addPart(a, 0, -0.48, 0, 0.30, 0.10, 0.30, cuffM);
        });
        // 3D diagonal brown leather shoulder sash across chest
        addPart(wg, 0, 1.12, 0.155, 0.66, 0.11, 0.05, lambert(def.sashColor), 0, 0, 0.68);
      }

      // ---- 7. ENDERMAN: WHITE body/head/limbs, purple eyes, Santa hat, BLACK button-up shirt + contrasting red tie & buttons ----
      else if (def.style === 'enderman_winter') {
        const whiteBody = pixMat([
          'wwwwwwww','wWwwwwww','wwwwwwWw','wwwwwwww',
          'wwWwwwww','wwwwwwww','wwwwwWww','wwwwwwww'
        ], { w: '#f4f8fc', W: '#dce8f4' });
        const shSide = lambert(def.shirtColor);
        const shFront = pixMat([
          'kkgrrgkk','kkkrrkkk','kkkrrkkk','kkkrrkkk',
          'kkkrrkkk','kkkrrkkk','kkkrrkkk','kkkrrkkk',
          'kkkkrkkk','kkkkgkkk','kkkkkkkk','kkkkgkkk'
        ], { k: '#1c1e26', g: '#9aa4b2', r: '#d62828' });
        // Snow-white Enderman head, arms, and legs (glowing purple eyes stay purple!)
        if (head) head.material = whiteBody;
        legs.forEach(l => setMeshMat(l, whiteBody));
        arms.forEach(a => {
          setMeshMat(a, whiteBody);
          // Black button-up shirt sleeves on upper arm (white Enderman forearms/hands stay visible!)
          addPart(a, 0, -0.40, 0, 0.175, 0.80, 0.175, shSide);
        });
        if (torso) torso.material = [shSide, shSide, shSide, shSide, shFront, shSide];
        // Red & white Santa hat on top of head (y = 2.82)
        const hat = buildSantaHatMesh(0.56);
        hat.position.set(0, 2.80, 0);
        wg.add(hat);
      }

      // ---- 8. ZOMBIE: Tall red pointed party hat, yellow button-up shirt with green heart, blue pants ----
      else if (def.style === 'zombie_winter') {
        const shSide = lambert(def.shirtColor);
        const shFront = pixMat([
          'yywbbwyy','yyyybyyy','yyyybyyy','yyyybyyy',
          'yyyybgyg','yyyybggg','yyyybygy','yyyybyyy',
          'yyyybyyy','yyyybyyy','yyyybyyy','yyyybyyy'
        ], { y: '#f2c43d', w: '#fff3c4', b: '#b88a18', g: '#2ea83b' });
        const pantsM = lambert(def.pantsColor);
        if (torso) torso.material = [shSide, shSide, shSide, shSide, shFront, shSide];
        legs.forEach(l => setMeshMat(l, pantsM));
        arms.forEach(a => {
          // Yellow shirt sleeves leaving green Zombie hands at bottom
          addPart(a, 0, -0.25, 0, 0.285, 0.52, 0.285, shSide);
        });
        // Tall red pointed party hat with white fuzzy brim & white pom-pom (y = 1.94)
        const redM = lambert(def.hatColor), whiteM = lambert(0xffffff);
        addPart(wg, 0, 1.98, 0, 0.54, 0.10, 0.54, whiteM);
        addPart(wg, 0, 2.11, 0, 0.42, 0.16, 0.42, redM);
        addPart(wg, 0, 2.26, 0, 0.28, 0.16, 0.28, redM);
        addPart(wg, 0, 2.40, 0, 0.15, 0.14, 0.15, redM);
        addPart(wg, 0, 2.51, 0, 0.13, 0.13, 0.13, whiteM);
      }

      // ---- 9. HEROBRINE: WHITE button-up shirt with red striped tie, dark brown pants ----
      else if (def.style === 'herobrine_winter') {
        const shSide = lambert(def.shirtColor);
        const shFront = pixMat([
          'wwgrrgww','wwwrrwww','wwwddwww','wwwrrwww',
          'wwwddwww','wwwrrwww','wwwddwww','wwwrrwww',
          'wwwrrwww','wwwwdwww','wwwwwwww','wwwwwwww'
        ], { w: '#f4f7fa', g: '#d2dbe6', r: '#d62828', d: '#7a1616' });
        const pantsM = lambert(def.pantsColor);
        if (torso) torso.material = [shSide, shSide, shSide, shSide, shFront, shSide];
        legs.forEach(l => setMeshMat(l, pantsM));
        arms.forEach(a => {
          // Royal blue shirt sleeves leaving Herobrine hands at bottom
          addPart(a, 0, -0.25, 0, 0.285, 0.52, 0.285, shSide);
        });
      }

      ch.add(wg);
      ch.userData.pkWinterGroup = wg;
    },
    unlock() {
      this.unlocked = true;
      this.enabled = true;
      try {
        localStorage.setItem(LS_WINTER_UNLOCKED, '1');
        localStorage.setItem(LS_WINTER_ON, '1');
      } catch (e) {}
      updateWinterSkinToggleUi();
      if (M.refreshWinterSkin) M.refreshWinterSkin();
    },
    setEnabled(on) {
      if (!this.unlocked && on) {
        toast('🔒 Defeat both ⛄ Snowman & 🎄 Tree bosses to unlock Winter skins!');
        return false;
      }
      this.enabled = !!on;
      try { localStorage.setItem(LS_WINTER_ON, this.enabled ? '1' : '0'); } catch (e) {}
      updateWinterSkinToggleUi();
      if (M.refreshWinterSkin) M.refreshWinterSkin();
      toast(this.enabled ? '❄️ Winter Skin ON for all characters!' : '🌞 Normal Skin ON');
      return true;
    }
  };
  try {
    winterSkins.unlocked = localStorage.getItem(LS_WINTER_UNLOCKED) === '1';
    winterSkins.enabled = winterSkins.unlocked && localStorage.getItem(LS_WINTER_ON) === '1';
  } catch (e) {}
  window.__mspWinterSkins = winterSkins;

  // ---------------- WINTER SKIN ❄ SNOWFLAKE TRAIL (LOCAL + REMOTE CO-OP) ----------------
  function makeSnowflakeTex(coreHex, glowHex) {
    const cv = document.createElement('canvas');
    cv.width = 64; cv.height = 64;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 64, 64);
    ctx.translate(32, 32);
    // Soft icy halo
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
    grad.addColorStop(0, coreHex);
    grad.addColorStop(0.55, glowHex);
    grad.addColorStop(1, 'rgba(180,235,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
    // Crisp 6-pointed ❄ crystal arms
    ctx.strokeStyle = coreHex;
    ctx.lineCap = 'round';
    ctx.lineWidth = 3.6;
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -22); ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(-5.5, -16); ctx.moveTo(0, -11); ctx.lineTo(5.5, -16); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(-4, -20); ctx.moveTo(0, -16); ctx.lineTo(4, -20); ctx.stroke();
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.needsUpdate = true;
    return tex;
  }

  const FLAKE_TEX_WHITE = makeSnowflakeTex('#ffffff', 'rgba(220,245,255,0.45)');
  const FLAKE_TEX_ICE   = makeSnowflakeTex('#b8ecff', 'rgba(110,210,255,0.45)');
  const FLAKE_MAX_PER_PLAYER = 36;
  const trailPools = new Map(); // id -> { group, items: [...], acc, prevX, prevY, prevZ, hasPrev, lastSeen }

  function getOrCreateTrailPool(id) {
    let pool = trailPools.get(id);
    if (pool) return pool;
    const group = new THREE.Group();
    group.name = 'pkWinterTrail_' + id;
    scene.add(group);
    const items = [];
    for (let i = 0; i < FLAKE_MAX_PER_PLAYER; i++) {
      const mat = new THREE.SpriteMaterial({
        map: (i % 2 === 0) ? FLAKE_TEX_WHITE : FLAKE_TEX_ICE,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      sp.visible = false;
      group.add(sp);
      items.push({ sp, mat, active: false, life: 0, maxLife: 0.8, vx: 0, vy: 0, vz: 0, spin: 0, baseScale: 0.36 });
    }
    pool = { group, items, cursor: 0, acc: 0, prevX: 0, prevY: 0, prevZ: 0, hasPrev: false, lastSeen: 0 };
    trailPools.set(id, pool);
    return pool;
  }

  function spawnTrailFlake(pool, x, y, z, facing, isRunning) {
    const it = pool.items[pool.cursor];
    pool.cursor = (pool.cursor + 1) % pool.items.length;
    const backX = -Math.sin(facing);
    const backZ = -Math.cos(facing);
    const spread = isRunning ? 0.55 : 0.42;
    it.active = true;
    it.life = 0;
    it.maxLife = 0.65 + Math.random() * 0.35; // 0.65..1.0 s
    it.baseScale = (isRunning ? 0.34 : 0.28) + Math.random() * 0.16;
    it.vx = backX * (0.4 + Math.random() * 0.6) + (Math.random() - 0.5) * 0.6;
    it.vy = 0.28 + Math.random() * 0.45;
    it.vz = backZ * (0.4 + Math.random() * 0.6) + (Math.random() - 0.5) * 0.6;
    it.spin = (Math.random() < 0.5 ? -1 : 1) * (1.8 + Math.random() * 2.6);
    it.sp.position.set(
      x + backX * (0.35 + Math.random() * 0.3) + (Math.random() - 0.5) * spread,
      y + 0.22 + Math.random() * 0.95,
      z + backZ * (0.35 + Math.random() * 0.3) + (Math.random() - 0.5) * spread
    );
    it.sp.scale.set(it.baseScale, it.baseScale, 1);
    it.mat.opacity = 0.95;
    it.mat.rotation = Math.random() * Math.PI * 2;
    it.sp.visible = true;
  }

  function stepTrailPool(pool, dt, hasWinterSkin, x, y, z, facing, speedOverride) {
    let speed = 0;
    if (typeof speedOverride === 'number') {
      speed = speedOverride;
    } else if (pool.hasPrev && dt > 0.0001) {
      const dx = x - pool.prevX, dz = z - pool.prevZ;
      const dist = Math.hypot(dx, dz);
      // Ignore teleport jumps (> 6m in one frame)
      if (dist < 6) speed = dist / dt;
    }
    pool.prevX = x; pool.prevY = y; pool.prevZ = z; pool.hasPrev = true;

    if (hasWinterSkin && speed > 0.35) {
      const isRunning = speed > 6.5;
      const rate = isRunning ? 24 : 11; // more while running than walking!
      pool.acc += rate * dt;
      let spawned = 0;
      while (pool.acc >= 1 && spawned < 3) {
        pool.acc -= 1;
        spawnTrailFlake(pool, x, y, z, facing, isRunning);
        spawned++;
      }
    } else {
      pool.acc = 0;
    }

    for (const it of pool.items) {
      if (!it.active) continue;
      it.life += dt;
      if (it.life >= it.maxLife) {
        it.active = false;
        it.sp.visible = false;
        it.mat.opacity = 0;
        continue;
      }
      const t = it.life / it.maxLife;
      it.sp.position.x += it.vx * dt;
      it.sp.position.y += it.vy * dt;
      it.sp.position.z += it.vz * dt;
      it.mat.rotation += it.spin * dt;
      it.mat.opacity = Math.max(0, Math.pow(1 - t, 1.35) * 0.95);
      const sc = it.baseScale * (1 - t * 0.4);
      it.sp.scale.set(sc, sc, 1);
    }
    return speed;
  }

  function animateVineTail(mesh, time, speed) {
    const vt = mesh && mesh.userData && mesh.userData.pkVineTail;
    if (!vt) return;
    const moving = speed > 0.35;
    const freq = moving ? (speed > 6.5 ? 9.0 : 6.0) : 2.8;
    const amp = moving ? (speed > 6.5 ? 0.45 : 0.34) : 0.24;
    const t = time * freq + (vt.phase || 0);
    vt.seg1.rotation.y = Math.sin(t) * amp;
    vt.seg1.rotation.x = Math.cos(t * 0.7) * 0.08;
    vt.seg2.rotation.y = Math.sin(t - 0.85) * (amp * 1.15);
    vt.seg3.rotation.y = Math.sin(t - 1.7) * (amp * 1.25);
    if (vt.leaf) vt.leaf.rotation.z = Math.sin(t - 2.2) * (amp * 0.9);
  }

  function updateWinterTrails(dt, time) {
    if (G.state !== 'playing') return;
    const pm = M.playerMesh && M.playerMesh();
    const localWinter = !!(pm && pm.userData && pm.userData.skinId === 'winter');
    const localPool = getOrCreateTrailPool('local');
    localPool.lastSeen = time;
    // During boss chase, use boss.speed; otherwise measure actual displacement (plus G.vx/G.vz)
    const localSpd = boss.active ? (boss.caught || boss.phase === 3 ? 0 : boss.speed) : undefined;
    const localSpdNow = stepTrailPool(localPool, dt, localWinter, G.x, G.y, G.z, G.facing || 0, localSpd);
    animateVineTail(pm, time, localSpdNow);

    // Remote co-op players wearing the winter skin
    const C = window.Coop;
    if (C && C.remotes && C.remotes.forEach) {
      C.remotes.forEach((r, rid) => {
        if (!r || !r.root || !r.root.visible) return;
        const rWinter = (r.skin === 'winter') || !!(r.mesh && r.mesh.userData && r.mesh.userData.skinId === 'winter');
        if (!rWinter && !trailPools.has(rid)) return;
        const rPool = getOrCreateTrailPool(rid);
        rPool.lastSeen = time;
        const rp = r.root.position;
        const rSpdNow = stepTrailPool(rPool, dt, rWinter, rp.x, rp.y, rp.z, r.root.rotation.y || 0, undefined);
        animateVineTail(r.mesh, time, rSpdNow);
      });
    }

    // Prune stale remote pools
    for (const [id, pool] of trailPools.entries()) {
      if (id === 'local') continue;
      if (time - pool.lastSeen > 5.0) {
        if (pool.group.parent) pool.group.parent.remove(pool.group);
        trailPools.delete(id);
      }
    }
  }

  function winterTrailStats() {
    const out = {};
    for (const [id, pool] of trailPools.entries()) {
      let active = 0;
      for (const it of pool.items) if (it.active) active++;
      out[id] = { active, poolSize: pool.items.length };
    }
    return out;
  }


  // ---------------- STYLES & HUD ----------------
  const css = document.createElement('style');
  css.id = 'msp-pk2-css';
  css.textContent =
    '#pkGarlandBal{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 112px);z-index:33;width:min(260px,66vw);background:rgba(12,24,40,.9);border:2px solid #ffd54f;border-radius:12px;padding:6px 10px;color:#fff;font:800 12px system-ui,sans-serif;text-align:center;pointer-events:none;box-shadow:0 6px 18px rgba(0,0,0,.45);}' +
    '#pkGarlandBal.hidden{display:none!important;}' +
    '#pkGarlandBal .bar{height:10px;border-radius:999px;background:rgba(255,255,255,.18);margin-top:4px;overflow:hidden;}' +
    '#pkGarlandBal .fill{height:100%;width:0%;background:linear-gradient(90deg,#4ade80,#facc15,#ef4444);transition:width .05s linear;}' +
    '#pkGarlandBal.warn{border-color:#ff5252;animation:pkPulse .35s infinite alternate;}' +
    '@keyframes pkPulse{from{transform:translateX(-50%) scale(1);}to{transform:translateX(-50%) scale(1.04);}}' +
    '#pkBossBtn,#pkSantaBtn{position:fixed;z-index:26;top:calc(env(safe-area-inset-top) + 46px);right:calc(env(safe-area-inset-right) + 10px);padding:6px 10px;border-radius:12px;border:2px solid #7ce6ff;background:linear-gradient(135deg,#0f3557,#1b6ca8);color:#fff;font:900 12px system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.35);touch-action:manipulation;}' +
    '#pkSantaBtn{top:calc(env(safe-area-inset-top) + 84px);border-color:#ff8a8a;background:linear-gradient(135deg,#b71c1c,#e53935);}' +
    '#pkBossBtn.hidden,#pkSantaBtn.hidden{display:none!important;}' +
    /* Chase HUD (top center) */
    '#pkBossHud{position:fixed;top:calc(env(safe-area-inset-top) + 6px);left:50%;transform:translateX(-50%);z-index:35;width:min(400px,68vw);display:flex;flex-direction:column;align-items:center;gap:4px;pointer-events:none;}' +
    '#pkBossHud.hidden{display:none!important;}' +
    '#pkBossHud .card{width:100%;background:rgba(10,22,40,.9);border:2px solid #7ce6ff;border-radius:12px;padding:5px 10px;color:#fff;font:900 11px system-ui,sans-serif;box-shadow:0 5px 16px rgba(0,0,0,.5);box-sizing:border-box;}' +
    '#pkBossHud .card.tree{border-color:#ffd54f;background:rgba(14,34,20,.92);}' +
    '#pkBossHud .card.danger{border-color:#ff5252;box-shadow:0 0 18px rgba(255,60,60,.65);}' +
    '#pkBossHud .row{display:flex;justify-content:space-between;align-items:center;gap:6px;}' +
    '#pkBossHud .trk{height:7px;border-radius:999px;background:rgba(255,255,255,.18);margin-top:3px;overflow:hidden;}' +
    '#pkBossHud .fil{height:100%;background:linear-gradient(90deg,#38bdf8,#a5f3fc);transition:width .12s;}' +
    '#pkBossHud .card.tree .fil{background:linear-gradient(90deg,#22c55e,#facc15);}' +
    /* Distance Gauge */
    '#pkGaugeWrap{width:100%;margin-top:4px;position:relative;height:18px;border-radius:999px;background:linear-gradient(90deg,rgba(239,68,68,.55) 0%,rgba(250,204,21,.35) 35%,rgba(56,189,248,.35) 100%);border:1.5px solid rgba(255,255,255,.35);overflow:visible;}' +
    '#pkGaugeBoss{position:absolute;left:3px;top:50%;transform:translateY(-50%);font-size:14px;line-height:1;}' +
    '#pkGaugePlayer{position:absolute;top:50%;transform:translate(-50%,-50%);font-size:14px;line-height:1;transition:left .08s linear;filter:drop-shadow(0 1px 3px #000);}' +
    '#pkGaugePeers{position:absolute;inset:0;pointer-events:none;}' +
    '.pkPeerDot{position:absolute;top:50%;transform:translate(-50%,-50%);width:9px;height:9px;border-radius:50%;border:1.5px solid #fff;background:#38bdf8;box-shadow:0 0 5px #000;}' +
    '#pkBossHud .sub{font:800 10px system-ui,sans-serif;color:#ffe082;background:rgba(10,22,40,.85);padding:2px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.28);text-align:center;}' +
    /* Chase Action Buttons (Right side, phone-friendly) */
    '#pkBossActs{position:fixed;right:calc(env(safe-area-inset-right) + 12px);top:calc(env(safe-area-inset-top) + 46px);z-index:34;display:flex;flex-direction:column;gap:6px;align-items:flex-end;}' +
    '#pkBossActs.hidden{display:none!important;}' +
    '#pkBossActs button{min-width:92px;height:40px;padding:0 12px;border-radius:12px;border:2px solid #fff;font:900 12px system-ui,sans-serif;color:#fff;cursor:pointer;touch-action:manipulation;box-shadow:0 4px 14px rgba(0,0,0,.45);}' +
    'body.pk-chasing #btnRun,body.pk-chasing #btnFly,body.pk-chasing #btnBottle,body.pk-chasing #btnAbility{display:none!important;}' +'#pkBtnSlide{position:fixed;z-index:34;right:calc(env(safe-area-inset-right) + 124px);bottom:calc(env(safe-area-inset-bottom) + 16px);width:72px;height:72px;border-radius:50%;border:3px solid #fff;background:linear-gradient(135deg,#0288d1,#26c6da);color:#fff;font:900 12px system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;cursor:pointer;touch-action:none;box-shadow:0 5px 0 rgba(0,0,0,.35),0 6px 16px rgba(0,0,0,.45);text-shadow:1px 1px 0 #000;}' +'#pkBtnSlide span{font-size:22px;line-height:1;}#pkBtnSlide:active{transform:translateY(3px);filter:brightness(1.2);}' +'#pkBtnSlide.hidden{display:none!important;}' +'@media(max-height:460px){#pkBtnSlide{right:calc(env(safe-area-inset-right) + 118px);bottom:calc(env(safe-area-inset-bottom) + 10px);width:68px;height:68px;font-size:11px;}}' +
    '#pkBtnExit{background:rgba(40,40,56,.9);height:32px!important;min-width:78px!important;font-size:11px!important;}' +
    /* Hints & Banners & Caught Overlay */
    '#pkChaseHint{position:fixed;bottom:calc(env(safe-area-inset-bottom) + 10px);left:50%;transform:translateX(-50%);z-index:34;background:rgba(10,20,38,.86);color:#e0f7ff;border:1.5px solid rgba(124,230,255,.55);padding:5px 12px;border-radius:999px;font:800 11px system-ui,sans-serif;pointer-events:none;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,.4);}' +
    '#pkChaseHint.hidden{display:none!important;}' +
    '#pkBossBanner{position:fixed;bottom:calc(env(safe-area-inset-bottom) + 52px);left:50%;transform:translateX(-50%);z-index:36;background:rgba(12,26,44,.95);color:#ffe082;border:2px solid #ffd54f;padding:8px 16px;border-radius:12px;font:900 14px system-ui,sans-serif;text-align:center;pointer-events:none;max-width:88vw;box-shadow:0 8px 24px rgba(0,0,0,.55);}' +
    '#pkBossBanner.hidden{display:none!important;}' +
    '#pkCaughtBox{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:rgba(10,8,18,.68);backdrop-filter:blur(2px);}' +
    '#pkCaughtBox.hidden{display:none!important;}' +
    '#pkCaughtBox .box{background:linear-gradient(180deg,#1b1428,#111827);border:3px solid #ff5252;border-radius:18px;padding:18px 24px;text-align:center;color:#fff;font-family:system-ui,sans-serif;max-width:86vw;box-shadow:0 12px 36px rgba(0,0,0,.65);}' +
    '#pkCaughtBox h3{margin:0 0 6px;font-size:22px;color:#ff6b6b;}' +
    '#pkCaughtBox p{margin:0 0 14px;font-size:13px;color:#dbeafe;}' +
    '#pkCaughtBox .btns{display:flex;gap:10px;justify-content:center;}' +
    '#pkCaughtBox button{padding:10px 18px;border-radius:12px;border:2px solid #fff;font:900 14px system-ui,sans-serif;color:#fff;cursor:pointer;touch-action:manipulation;}' +
    '#pkBtnRetry{background:linear-gradient(135deg,#16a34a,#22c55e);}' +
    '#pkBtnCaughtExit{background:rgba(60,64,84,.95);}' +
    '#pkFlash{position:fixed;inset:0;z-index:32;pointer-events:none;background:rgba(255,40,40,0);transition:background .12s;}' +
    /* Winter Skin Toggle in Character Select */
    '#pkWinterSkinRow{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:6px;width:100%;}' +
    '#pkWinterSkinRow button{flex:1;padding:6px 8px;border-radius:10px;border:2px solid rgba(255,255,255,.35);background:rgba(20,30,48,.85);color:#cbd5e1;font:800 11px system-ui,sans-serif;cursor:pointer;touch-action:manipulation;}' +
    '#pkWinterSkinRow button.active{border-color:#7ce6ff;background:linear-gradient(135deg,#0f4c75,#1b9aaa);color:#fff;box-shadow:0 0 10px rgba(124,230,255,.45);}' +
    '#pkWinterSkinRow button.locked{opacity:.65;border-style:dashed;}' +
    '@media(max-height:460px){#pkBossBtn{top:40px;padding:4px 8px;font-size:11px;}#pkSantaBtn{top:72px;padding:4px 8px;font-size:11px;}#pkBossHud{top:4px;width:min(280px,44vw);}#pkBossHud .sub{font-size:9px;padding:1px 6px;}#pkBossHud .card{padding:4px 8px;font-size:10px;}#pkBossActs{top:40px;gap:4px;}#pkBossActs button{height:34px;min-width:80px;font-size:11px;padding:0 8px;}#pkGarlandBal{bottom:76px;}#pkChaseHint{font-size:10px;padding:3px 9px;bottom:6px;}}';
  document.head.appendChild(css);

  const balEl = document.createElement('div');
  balEl.id = 'pkGarlandBal';
  balEl.className = 'hidden';
  balEl.innerHTML = '<div id="pkBalTxt">🎄 GARLAND BALANCE — STOP TO STEADY!</div><div class="bar"><div class="fill" id="pkBalFill"></div></div>';
  document.body.appendChild(balEl);
  const balFill = balEl.querySelector('#pkBalFill');
  const balTxt = balEl.querySelector('#pkBalTxt');

  const bossBtn = document.createElement('button');
  bossBtn.id = 'pkBossBtn';
  bossBtn.className = 'hidden';
  bossBtn.textContent = '⛄🎄 BOSS EVENT';
  bossBtn.onclick = () => startBossFight(true);
  document.body.appendChild(bossBtn);

  const santaBtn = document.createElement('button');
  santaBtn.id = 'pkSantaBtn';
  santaBtn.className = 'hidden';
  santaBtn.onclick = () => toggleSantaHat();
  document.body.appendChild(santaBtn);

  const bossHud = document.createElement('div');
  bossHud.id = 'pkBossHud';
  bossHud.className = 'hidden';
  bossHud.innerHTML =
    '<div class="card" id="pkBossCard">' +
      '<div class="row"><span id="pkBossTitle">⛄ GIANT SNOWMAN CHASE</span><span id="pkBossDistTxt">0 / 800 m</span><span id="pkBossColTxt">🔥 0/5</span></div>' +
      '<div class="trk"><div class="fil" id="pkBossHpFill"></div></div>' +
      '<div id="pkGaugeWrap"><span id="pkGaugeBoss">⛄</span><div id="pkGaugePeers"></div><span id="pkGaugePlayer" style="left:65%">🏃</span></div>' +
    '</div>' +
    '<div class="sub" id="pkBossSub">Run! Collect 🔥 torches or reach 800m!</div>';
  document.body.appendChild(bossHud);
  const bossCard = bossHud.querySelector('#pkBossCard');
  const bossTitle = bossHud.querySelector('#pkBossTitle');
  const bossDistTxt = bossHud.querySelector('#pkBossDistTxt');
  const bossColTxt = bossHud.querySelector('#pkBossColTxt');
  const bossHpFill = bossHud.querySelector('#pkBossHpFill');
  const gaugeBoss = bossHud.querySelector('#pkGaugeBoss');
  const gaugePlayer = bossHud.querySelector('#pkGaugePlayer');
  const gaugePeers = bossHud.querySelector('#pkGaugePeers');
  const bossSub = bossHud.querySelector('#pkBossSub');

  const bossActs = document.createElement('div');
  bossActs.id = 'pkBossActs';
  bossActs.className = 'hidden';
  bossActs.innerHTML = '<button id="pkBtnExit">🏃 EXIT</button>';
  const slideBtn = document.createElement('button');
  slideBtn.id = 'pkBtnSlide';
  slideBtn.className = 'hidden';
  slideBtn.innerHTML = '<span>⬇</span><small>SLIDE</small>';
  document.body.appendChild(slideBtn);
  document.body.appendChild(bossActs);

  const chaseHint = document.createElement('div');
  chaseHint.id = 'pkChaseHint';
  chaseHint.className = 'hidden';
  chaseHint.textContent = 'Swipe ← → lanes · ⬆ JUMP · ⬇ SLIDE';
  document.body.appendChild(chaseHint);

  const flashEl = document.createElement('div');
  flashEl.id = 'pkFlash';
  document.body.appendChild(flashEl);

  const caughtBox = document.createElement('div');
  caughtBox.id = 'pkCaughtBox';
  caughtBox.className = 'hidden';
  caughtBox.innerHTML =
    '<div class="box">' +
      '<h3 id="pkCaughtTitle">💀 CAUGHT!</h3>' +
      '<p id="pkCaughtMsg">The boss caught up to you! Dodge obstacles and collect 🎁 gifts to stay ahead!</p>' +
      '<div class="btns"><button id="pkBtnRetry">🔄 RETRY</button><button id="pkBtnCaughtExit">🏃 EXIT</button></div>' +
    '</div>';
  document.body.appendChild(caughtBox);

  const bossBanner = document.createElement('div');
  bossBanner.id = 'pkBossBanner';
  bossBanner.className = 'hidden';
  document.body.appendChild(bossBanner);
  let bannerTimer = 0;
  function showBanner(msg, dur = 3.2) {
    bossBanner.textContent = msg;
    bossBanner.classList.remove('hidden');
    bannerTimer = dur;
  }

  // Inject Normal / Winter Skin Toggle into Character Select (#chars)
  let winterToggleNormal = null, winterToggleWinter = null;
  function ensureWinterSkinToggleUi() {
    if (document.getElementById('pkWinterSkinRow')) return;
    const host = document.querySelector('#chars .char-info');
    if (!host) return;
    const row = document.createElement('div');
    row.id = 'pkWinterSkinRow';
    row.innerHTML = '<button id="pkSkinNormal" type="button">🌞 Normal</button><button id="pkSkinWinter" type="button">❄️ Winter</button>';
    const preview = host.querySelector('#charPreview');
    if (preview && preview.nextSibling) host.insertBefore(row, preview.nextSibling);
    else host.insertBefore(row, host.firstChild);
    winterToggleNormal = row.querySelector('#pkSkinNormal');
    winterToggleWinter = row.querySelector('#pkSkinWinter');
    winterToggleNormal.onclick = () => winterSkins.setEnabled(false);
    winterToggleWinter.onclick = () => winterSkins.setEnabled(true);
    updateWinterSkinToggleUi();
  }
  function updateWinterSkinToggleUi() {
    ensureWinterSkinToggleUi();
    if (!winterToggleNormal || !winterToggleWinter) return;
    winterToggleNormal.classList.toggle('active', !winterSkins.enabled);
    winterToggleWinter.classList.toggle('active', winterSkins.unlocked && winterSkins.enabled);
    winterToggleWinter.classList.toggle('locked', !winterSkins.unlocked);
    winterToggleWinter.textContent = winterSkins.unlocked ? '❄️ Winter' : '🔒 ❄️ Winter';
  }
  setTimeout(ensureWinterSkinToggleUi, 150);

  // ---------------- WEARABLE SANTA HAT REWARD ----------------
  function applySantaHat() {
    const pm = M.playerMesh && M.playerMesh();
    if (!pm) return;
    if (pm.userData.pkSantaHat && pm.userData.pkSantaHat.parent) {
      pm.userData.pkSantaHat.parent.remove(pm.userData.pkSantaHat);
    }
    pm.userData.pkSantaHat = null;
    if (!state.santaOwned || !state.santaOn) return;
    const hi = M.headInfo ? M.headInfo(pm) : { x: 0, top: 1.95, s: 0.55 };
    const hs = Math.max(0.45, hi.s || 0.55);
    const hat = buildSantaHatMesh(hs);
    hat.position.set(hi.x || 0, hi.top - 0.02, 0);
    pm.add(hat);
    pm.userData.pkSantaHat = hat;
    state.santaMesh = hat;
  }

  function unlockSantaHat() {
    state.santaOwned = true;
    state.santaOn = true;
    try {
      localStorage.setItem(LS_SANTA_OWNED, '1');
      localStorage.setItem(LS_SANTA_ON, '1');
    } catch (e) {}
    applySantaHat();
    updateSantaBtn();
    sendBossPkt({ a: 'hat', on: 1 });
  }

  function toggleSantaHat() {
    if (!state.santaOwned) return;
    state.santaOn = !state.santaOn;
    try { localStorage.setItem(LS_SANTA_ON, state.santaOn ? '1' : '0'); } catch (e) {}
    applySantaHat();
    updateSantaBtn();
    toast(state.santaOn ? '🎅 Santa Hat ON!' : '🎅 Santa Hat OFF');
    sendBossPkt({ a: 'hat', on: state.santaOn ? 1 : 0 });
  }

  function updateSantaBtn() {
    const show = state.santaOwned && G.state === 'playing' && inParkour() && !state.inBossArena;
    santaBtn.classList.toggle('hidden', !show);
    if (show) santaBtn.textContent = state.santaOn ? '🎅 HAT: ON' : '🎅 HAT: OFF';
  }

  // ---------------- FALLING SNOW ----------------
  let snowPts = null, snowArr = null;
  const SNOW_N = 180;
  function ensureSnow() {
    if (snowPts) return snowPts;
    const geo = new THREE.BufferGeometry();
    snowArr = new Float32Array(SNOW_N * 3);
    for (let i = 0; i < SNOW_N; i++) {
      snowArr[i * 3] = (Math.random() - 0.5) * 56;
      snowArr[i * 3 + 1] = Math.random() * 22;
      snowArr[i * 3 + 2] = (Math.random() - 0.5) * 56;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(snowArr, 3));
    const m = new THREE.PointsMaterial({ color: 0xffffff, size: 0.24, transparent: true, opacity: 0.85, depthWrite: false });
    snowPts = new THREE.Points(geo, m);
    snowPts.frustumCulled = false;
    snowPts.visible = false;
    scene.add(snowPts);
    return snowPts;
  }
  function updateSnow(dt, time) {
    const want = G.state === 'playing' && inParkour() && ((G.biomeIdx === 4 && !isWinter()) || state.inBossArena);
    if (!want) { if (snowPts) snowPts.visible = false; return; }
    const pts = ensureSnow();
    pts.visible = true;
    const cx = G.x, cy = G.y, cz = G.z;
    for (let i = 0; i < SNOW_N; i++) {
      let x = snowArr[i * 3] + Math.sin(time * 1.1 + i) * 0.65 * dt;
      let y = snowArr[i * 3 + 1] - (2.6 + (i % 4) * 0.5) * dt;
      let z = snowArr[i * 3 + 2] + Math.cos(time * 0.9 + i) * 0.45 * dt;
      if (y < cy - 5 || y > cy + 20) y = cy + 16 + Math.random() * 4;
      if (Math.abs(x - cx) > 28) x = cx + (Math.random() - 0.5) * 52;
      if (Math.abs(z - cz) > 28) z = cz + (Math.random() - 0.5) * 52;
      snowArr[i * 3] = x; snowArr[i * 3 + 1] = y; snowArr[i * 3 + 2] = z;
    }
    pts.geometry.attributes.position.needsUpdate = true;
  }

  // ---------------- SECRET COIN CHEST ----------------
  function addSecretChest(group, stageId, x, y, z, coins = 20) {
    const cg = new THREE.Group();
    cg.position.set(x, y, z);
    box(cg, 0, 0.35, 0, 1.05, 0.68, 0.80, CHEST_WOOD);
    box(cg, 0, 0.35, 0.41, 1.07, 0.10, 0.04, CHEST_GOLD);
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.68, -0.40);
    box(lidPivot, 0, 0.14, 0.40, 1.07, 0.28, 0.82, CHEST_WOOD);
    box(lidPivot, 0, 0.08, 0.82, 0.20, 0.22, 0.06, CHEST_GOLD);
    cg.add(lidPivot);
    const star = box(cg, 0, 1.55, 0, 0.28, 0.28, 0.28, basic(0xffeb3b));
    star.rotation.set(0.5, 0.5, 0);
    group.add(cg);
    state.chests.push({ x, y, z, mesh: cg, lid: lidPivot, star, opened: false, openAnim: 0, stage: stageId, coins });
  }

  // ---------------- STAGE EXTENSION HOOK ----------------
  function extendStage(ctx) {
    const { group, stageId, biomeIdx, rnd, pickMat, addPlatform, addCoin, addHazardStrip, addSweeper } = ctx;
    let { x, y, z, colorIdx } = ctx;
    const winterStage = (biomeIdx === 4) || isWinter();
    const diff = Math.min(1, (stageId - 1) / 35);

    const pool = ['slime', 'ice', 'movingY', 'ladder', 'vines', 'lavaPit'];
    const winterPool = ['garland', 'giftBox', 'snowmanObs', 'ice', 'garland'];
    let picks;
    if (stageId === 1) picks = winterStage ? ['slime', 'garland'] : ['slime', 'ice'];
    else if (stageId === 2) picks = winterStage ? ['ladder', 'snowmanObs'] : ['ladder', 'movingY'];
    else if (stageId === 3) picks = winterStage ? ['giftBox', 'garland'] : ['vines', 'lavaPit'];
    else if (stageId === 4) picks = ['garland', 'movingY'];
    else {
      picks = [];
      if (winterStage) {
        picks.push(winterPool[Math.floor(rnd() * winterPool.length)]);
        picks.push(rnd() < 0.55 ? winterPool[Math.floor(rnd() * winterPool.length)] : pool[Math.floor(rnd() * pool.length)]);
      } else {
        picks.push(pool[Math.floor(rnd() * pool.length)]);
        if (rnd() < 0.45 + diff * 0.3) picks.push(pool[Math.floor(rnd() * pool.length)]);
      }
    }

    for (const pat of picks) {
      if (pat === 'slime') {
        z -= 2.0 + 1.4;
        addPlatform(group, stageId, x, y, z, 2.9, 0.75, 2.8, SLIME_MAT, 'bounce', { bouncePower: 19.2 + diff * 1.5, isSlime: true });
        addCoin(group, stageId, x, y + 3.4, z - 2.8);
        addCoin(group, stageId, x, y + 4.3, z - 4.7);
        z -= 1.4 + 5.5 + 1.8;
        y += 2.3;
        addPlatform(group, stageId, x, y, z, 3.8, 0.85, 3.5, winterStage ? SNOW_MAT : pickMat(colorIdx++));
        z -= 1.8;
      } else if (pat === 'ice') {
        for (let i = 0; i < 3; i++) {
          const gap = 1.9 + diff * 0.55;
          const sz = 3.2 - diff * 0.4;
          z -= gap + sz / 2;
          x += (i % 2 === 0 ? 1 : -1) * (0.9 + diff * 0.5);
          addPlatform(group, stageId, x, y, z, 2.8, 0.75, sz, ICE_MAT, 'ice');
          if (i === 1) addCoin(group, stageId, x, y + 1.05, z);
          z -= sz / 2;
        }
      } else if (pat === 'movingY') {
        for (let i = 0; i < 2; i++) {
          z -= 2.1 + 1.5;
          addPlatform(group, stageId, x, y + (i === 1 ? 1.2 : 0.4), z, 3.1, 0.7, 3.0, pickMat(colorIdx++), 'moving', {
            moveAxis: 'y', moveAmp: 1.7 + diff * 0.7, moveSpeed: 1.35 + diff * 0.6 + i * 0.25, movePhase: i * Math.PI
          });
          addCoin(group, stageId, x, y + 2.5, z);
          z -= 1.5;
        }
        y += 1.4;
      } else if (pat === 'ladder' || pat === 'vines') {
        const isVine = pat === 'vines';
        z -= 2.0 + 1.5;
        addPlatform(group, stageId, x, y, z, 3.6, 0.8, 3.0, pickMat(colorIdx++));
        const climbZ = z - 1.55;
        const h = 4.6 + diff * 1.4;
        const wallCol = isVine ? (biomeIdx === 6 ? 0x3b235a : 0x4b5e46) : (biomeIdx === 5 ? 0x6b2824 : 0x7d5836);
        box(group, x, y + h / 2, climbZ - 0.55, 2.4, h, 0.8, lambert(wallCol));
        if (isVine) {
          for (const vx of [-0.65, 0, 0.65]) {
            box(group, x + vx, y + h / 2, climbZ - 0.08, 0.22, h, 0.14, VINE_MAT);
            for (let vy = 0.6; vy < h; vy += 0.9) {
              box(group, x + vx + (vy % 1.8 < 0.9 ? 0.18 : -0.18), y + vy, climbZ - 0.02, 0.24, 0.18, 0.14, VINE_MAT);
            }
          }
        } else {
          box(group, x - 0.55, y + h / 2, climbZ - 0.06, 0.14, h, 0.14, LADDER_MAT);
          box(group, x + 0.55, y + h / 2, climbZ - 0.06, 0.14, h, 0.14, LADDER_MAT);
          for (let ry = 0.45; ry < h; ry += 0.55) {
            box(group, x, y + ry, climbZ - 0.06, 1.15, 0.11, 0.12, LADDER_MAT);
          }
        }
        state.climbs.push({ x, z: climbZ, yBot: y - 0.3, yTop: y + h + 0.2, r: 1.45, kind: isVine ? 'vine' : 'ladder', stage: stageId });
        y += h;
        z = climbZ - 2.1;
        addPlatform(group, stageId, x, y, z, 3.8, 0.85, 3.4, pickMat(colorIdx++));
        addCoin(group, stageId, x, y + 1.1, z);
        z -= 1.7;
      } else if (pat === 'lavaPit') {
        const poolLen = 11.5;
        const poolZ = z - 1.8 - poolLen / 2;
        addHazardStrip(group, stageId, x, y - 2.4, poolZ, 8.8, 0.35, poolLen);
        for (let i = 0; i < 3; i++) {
          z -= 2.1 + 1.15;
          const sx = 2.0 + (1 - diff) * 0.5;
          addPlatform(group, stageId, x + (i === 1 ? 1.1 : -0.6), y, z, sx, 0.7, 2.2, biomeIdx === 5 ? lambert(0x4a3638) : pickMat(colorIdx++));
          if (i === 1) addCoin(group, stageId, x + 1.1, y + 1.1, z);
          z -= 1.15;
        }
      } else if (pat === 'garland') {
        const ropeLen = 10.5 + diff * 2.5;
        z -= 1.8 + 1.4;
        addPlatform(group, stageId, x, y, z, 3.6, 0.8, 2.8, SNOW_MAT);
        buildCandyCane(group, x - 1.4, y, z - 1.0, 0.9, 0);
        buildCandyCane(group, x + 1.4, y, z - 1.0, 0.9, Math.PI);
        z -= 1.4;
        const rz = z - ropeLen / 2;
        addPlatform(group, stageId, x, y, rz, 1.15, 0.36, ropeLen, GARLAND_MAT, 'garland');
        const bulbCols = [0xff3b3b, 0xffd54f, 0x38bdf8, 0xff66cc, 0x4ade80];
        for (let bz = 0.6; bz < ropeLen - 0.5; bz += 0.9) {
          const side = (Math.floor(bz / 0.9) % 2 === 0) ? 0.52 : -0.52;
          box(group, x + side, y + 0.08, z - bz, 0.24, 0.24, 0.24, basic(bulbCols[Math.floor(bz) % bulbCols.length]));
        }
        addCoin(group, stageId, x, y + 1.1, rz + 2.0);
        addCoin(group, stageId, x, y + 1.1, rz - 2.0);
        z -= ropeLen + 1.4;
        addPlatform(group, stageId, x, y, z, 3.8, 0.8, 2.8, SNOW_MAT);
        buildCandyCane(group, x - 1.4, y, z + 1.0, 0.9, 0);
        buildCandyCane(group, x + 1.4, y, z + 1.0, 0.9, Math.PI);
        z -= 1.4;
      } else if (pat === 'giftBox') {
        for (let i = 0; i < 3; i++) {
          z -= 2.0 + 1.3;
          const gx = x + (i - 1) * 1.15;
          const gm = GIFT_MATS[(stageId + i) % GIFT_MATS.length];
          addPlatform(group, stageId, gx, y + i * 0.35, z, 2.6, 1.4, 2.6, gm);
          box(group, gx + 0.9, y + i * 0.35 + 0.16, z + 0.9, 0.45, 0.24, 0.22, basic(0xffd54f));
          box(group, gx + 0.9, y + i * 0.35 + 0.16, z + 0.9, 0.22, 0.24, 0.45, basic(0xffd54f));
          if (i === 1) addCoin(group, stageId, gx, y + i * 0.35 + 1.15, z);
          z -= 1.3;
        }
        y += 0.7;
      } else if (pat === 'snowmanObs') {
        z -= 2.0 + 4.4;
        addPlatform(group, stageId, x, y, z, 5.4, 0.85, 8.8, SNOW_MAT);
        for (const [sx, sz] of [[x - 1.2, z + 1.9], [x + 1.2, z - 1.6]]) {
          const sm = buildMiniSnowmanMesh(0.9);
          sm.position.set(sx, y, sz);
          group.add(sm);
          state.snowmen.push({ x: sx, y, z: sz, mesh: sm, r: 0.75, stage: stageId, cd: 0 });
        }
        addCoin(group, stageId, x + 1.3, y + 1.1, z + 1.9);
        addCoin(group, stageId, x - 1.3, y + 1.1, z - 1.6);
        if (diff > 0.25) {
          const sw = addSweeper(group, stageId, x, y + 0.58, z, 4.8, (rnd() < 0.5 ? 1 : -1) * (1.5 + diff * 0.8));
          if (sw && sw.bar) sw.bar.material = CANDY_MAT;
        }
        z -= 4.4;
      }
    }

    if (stageId === 1 || rnd() < 0.8) {
      const side = (stageId % 2 === 0) ? -1 : 1;
      const cx = x + side * 4.8;
      const cy = y + 0.35;
      const cz = z + 3.0;
      addPlatform(group, stageId, cx, cy, cz, 2.5, 0.7, 2.5, winterStage ? GIFT_MATS[0] : pickMat(colorIdx++));
      addSecretChest(group, stageId, cx, cy, cz, 15 + Math.min(25, Math.floor(stageId / 2) * 2));
    }

    if (biomeIdx === 5) {
      for (const sd of [-1, 1]) {
        box(group, x + sd * 7.5, y - 3, z + 6, 1.4, 8, 1.4, lambert(0x5c1a1a));
        box(group, x + sd * 7.5, y + 1.4, z + 6, 1.6, 1.0, 1.6, basic(0xffc94d));
      }
    } else if (biomeIdx === 6) {
      for (const sd of [-1, 1]) {
        box(group, x + sd * 8.0, y - 3, z + 6, 1.5, 9, 1.5, lambert(0x1f1433));
        const cr = box(group, x + sd * 8.0, y + 2.2, z + 6, 0.8, 0.8, 0.8, basic(0xff55ff));
        cr.rotation.set(0.6, 0.6, 0);
      }
    } else if (winterStage) {
      buildCandyCane(group, x - 5.2, y - 0.5, z + 5, 1.2, 0.4);
      buildCandyCane(group, x + 5.2, y - 0.5, z + 5, 1.2, -0.4);
    }

    return { x, y, z, colorIdx };
  }

  function decorateCheckpoint(group, cpPlat, stageId, biomeIdx) {
    if (!cpPlat) return;
    if (biomeIdx === 4 || isWinter() || stageId % 10 === 0) {
      const tree = buildChristmasTree(group, cpPlat.x - cpPlat.sx / 2 + 0.85, cpPlat.y, cpPlat.z - cpPlat.sz / 2 + 0.85, 0.88);
      cpPlat.xmasTree = tree;
    }
  }


  // =========================================================================
  // 2-PHASE ENDLESS CHASE BOSS RUNNER: GIANT SNOWMAN (P1) -> CHRISTMAS TREE (P2)
  // =========================================================================
  const CHASE_ORIGIN = { x: 260, y: 20, z: 1600 }; // positive Z -> -G.z < 0 so parkour bestDist is never polluted!
  const LANE_W = 2.65;
  const SEG_LEN = 10;
  const SEG_COUNT = 14;
  const MAX_GAP = 18.0;
  const P1_GOAL = 800;
  const P2_GOAL = 1000;
  const P1_MAX_HP = 220;
  const P2_MAX_HP = 300;
  const TARGET_COLLECT = 5;

  const boss = {
    active: false,
    phase: 0,           // 1 = Snowman, 2 = Tree, 3 = Transition/Victory
    caught: false,
    hp: P1_MAX_HP,
    maxHp: P1_MAX_HP,
    // Player runner state
    lane: 0,            // -1, 0, +1
    laneX: CHASE_ORIGIN.x,
    z: CHASE_ORIGIN.z,
    y: CHASE_ORIGIN.y,
    vy: 0,
    onGround: true,
    slideT: 0,
    stumbleT: 0,
    invulnT: 0,
    iceSlipT: 0,
    runDist: 0,
    goalDist: P1_GOAL,
    collected: 0,       // 🔥 torches (P1) or ⭐ stars (P2)
    gap: 11.5,          // distance between boss and player (0 = CAUGHT!)
    speed: 14.0,
    p1Rewarded: false,
    p2Rewarded: false,
    // Boss world position
    x: CHASE_ORIGIN.x,
    bossZ: CHASE_ORIGIN.z + 9.0,
    // Attack timers & pools
    atkT: 2.2,
    miniT: 4.5,
    stompT: 7.5,
    lashT: 5.5,
    laserT: 4.8,
    giftThrowT: 6.2,
    nextRowZ: CHASE_ORIGIN.z - 28,
    nextSpecialZ: CHASE_ORIGIN.z - 55,
    syncT: 0,
    transT: 0,
    // Three.js scene groups & pooled objects
    group: null,
    segments: [],
    snowmanMesh: null,
    treeMesh: null,
    starMesh: null,
    obstacles: [],      // snowpile, gate, ice, giftstack, log, minisnow, gift, torch, star
    hazards: [],        // rolling snowball, bomb, lash, laser, playerFireball, playerStarbeam
    peers: new Map(),   // co-op friends' progress { dist, gap, phase, at }
    savedPos: null,
    savedCp: null,
    joyLatch: 0,
    joyRepeatT: 0,
    flashT: 0,
  };

  const TRACK_ROAD_MAT = new THREE.MeshLambertMaterial({
    map: makePixelTex([
      'dddddddd', 'dccccccd', 'dcCCCCcd', 'dcCCCCcd',
      'dcCCCCcd', 'dcCCCCcd', 'dccccccd', 'dddddddd'
    ], { d: '#b7d7f0', c: '#d8eefc', C: '#eef8ff' }, 2, 2)
  });
  const TRACK_STRIPE_MAT = basic(0x38bdf8, { transparent: true, opacity: 0.72 });
  const LOG_MAT = lambert(0x6d4c3d);
  const WARN_RED_MAT = basic(0xff3b3b, { transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  const WARN_CYAN_MAT = basic(0x38bdf8, { transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  const FIRE_MAT = basic(0xff7a00);
  const STAR_GOLD_MAT = basic(0xffe14d);

  function laneToX(lane) { return CHASE_ORIGIN.x + lane * LANE_W; }

  function buildTrackSegment(segZ, idx) {
    const sg = new THREE.Group();
    sg.position.set(CHASE_ORIGIN.x, CHASE_ORIGIN.y, segZ);

    // Main snowy 3-lane track slab
    const road = new THREE.Mesh(BOX, TRACK_ROAD_MAT);
    road.position.set(0, -0.45, 0);
    road.scale.set(LANE_W * 3 + 1.0, 0.9, SEG_LEN);
    sg.add(road);

    // Crisp lane divider lines between lanes -1/0 and 0/+1
    for (const lx of [-LANE_W * 0.5, LANE_W * 0.5]) {
      const st = new THREE.Mesh(BOX, TRACK_STRIPE_MAT);
      st.position.set(lx, 0.02, 0);
      st.scale.set(0.14, 0.04, SEG_LEN - 1.2);
      sg.add(st);
    }

    // Snowy side banks
    box(sg, -(LANE_W * 1.5 + 1.5), 0.15, 0, 2.2, 1.2, SEG_LEN, SNOW_MAT);
    box(sg, +(LANE_W * 1.5 + 1.5), 0.15, 0, 2.2, 1.2, SEG_LEN, SNOW_MAT);

    // Festive winter scenery on sides (pines, candy canes, holiday lamp posts)
    for (const side of [-1, 1]) {
      const sx = side * (LANE_W * 1.5 + 1.9);
      if ((idx + (side > 0 ? 1 : 0)) % 2 === 0) {
        buildChristmasTree(sg, sx + side * 0.6, 0.5, -2.0, 0.95);
        buildCandyCane(sg, sx - side * 0.2, 0.5, 2.8, 0.95, side * 0.3);
      } else {
        // Holiday light post
        box(sg, sx, 2.1, 0, 0.22, 3.2, 0.22, lambert(0x3a2a1d));
        box(sg, sx - side * 0.45, 3.55, 0, 1.1, 0.18, 0.18, lambert(0x3a2a1d));
        box(sg, sx - side * 0.85, 3.25, 0, 0.45, 0.45, 0.45, basic(idx % 3 === 0 ? 0xffd54f : (idx % 3 === 1 ? 0x38bdf8 : 0xff5252)));
        buildChristmasTree(sg, sx + side * 1.3, 0.5, 3.2, 0.78);
      }
    }

    sg.userData.segZ = segZ;
    return sg;
  }

  function buildGiantSnowmanMesh() {
    const smG = new THREE.Group();
    const smSnow = lambert(0xeef8ff);
    const smShade = lambert(0xd2ebff);
    box(smG, 0, 1.5, 0, 4.2, 3.0, 4.2, smShade);
    box(smG, 0, 3.9, 0, 3.3, 2.5, 3.3, smSnow);
    box(smG, 0, 6.0, 0, 2.4, 2.1, 2.4, smSnow);
    box(smG, 0, 4.3, 1.68, 0.38, 0.38, 0.14, basic(0x161822));
    box(smG, 0, 3.5, 1.68, 0.38, 0.38, 0.14, basic(0x161822));
    box(smG, 0, 2.1, 2.14, 0.42, 0.42, 0.14, basic(0x161822));
    box(smG, -0.52, 6.3, 1.24, 0.42, 0.32, 0.12, basic(0x00e5ff));
    box(smG, 0.52, 6.3, 1.24, 0.42, 0.32, 0.12, basic(0x00e5ff));
    const bL = box(smG, -0.52, 6.6, 1.26, 0.54, 0.15, 0.12, basic(0x111118)); bL.rotation.z = -0.22;
    const bR = box(smG, 0.52, 6.6, 1.26, 0.54, 0.15, 0.12, basic(0x111118)); bR.rotation.z = 0.22;
    box(smG, 0, 5.88, 1.72, 0.4, 0.4, 1.15, lambert(0xff6d00));
    for (let m = -2; m <= 2; m++) {
      box(smG, m * 0.32, 5.38 + Math.abs(m) * 0.08, 1.24, 0.2, 0.2, 0.12, basic(0x161822));
    }
    box(smG, 0, 5.05, 0, 2.85, 0.5, 2.85, lambert(0xd91e2a));
    box(smG, 0.78, 4.15, 1.4, 0.56, 1.55, 0.24, lambert(0xd91e2a));
    box(smG, 0, 7.2, 0, 3.05, 0.34, 3.05, lambert(0x181924));
    box(smG, 0, 8.15, 0, 2.05, 1.65, 2.05, lambert(0x181924));
    box(smG, 0, 7.52, 0, 2.12, 0.35, 2.12, lambert(0xd91e2a));
    box(smG, 0, 7.52, 1.1, 0.48, 0.38, 0.1, basic(0xffd54f));
    const armL = new THREE.Group(); armL.position.set(-1.7, 4.3, 0);
    box(armL, -1.1, 0, 0, 2.3, 0.35, 0.35, lambert(0x6b3f1d));
    box(armL, -1.9, 0.42, 0, 0.75, 0.22, 0.22, lambert(0x6b3f1d));
    smG.add(armL);
    const armR = new THREE.Group(); armR.position.set(1.7, 4.3, 0);
    box(armR, 1.1, 0, 0, 2.3, 0.35, 0.35, lambert(0x6b3f1d));
    box(armR, 1.9, 0.42, 0, 0.75, 0.22, 0.22, lambert(0x6b3f1d));
    smG.add(armR);
    smG.userData.armL = armL; smG.userData.armR = armR;
    smG.rotation.y = Math.PI; // face -Z toward player!
    return smG;
  }

  function buildGiantTreeMesh() {
    const trG = new THREE.Group();
    box(trG, 0, 1.0, 0, 1.9, 2.0, 1.9, lambert(0x6b3f1d));
    const pineDark = lambert(0x145a28);
    const pineMid = lambert(0x1e7d38);
    box(trG, 0, 2.8, 0, 6.2, 2.1, 6.2, pineDark);
    box(trG, 0, 4.7, 0, 5.0, 2.0, 5.0, pineMid);
    box(trG, 0, 6.5, 0, 3.7, 1.9, 3.7, pineDark);
    box(trG, 0, 8.1, 0, 2.4, 1.6, 2.4, pineMid);
    box(trG, 0, 9.4, 0, 1.4, 1.2, 1.4, pineDark);
    box(trG, -0.88, 5.0, 2.54, 0.58, 0.4, 0.14, basic(0xffe14d));
    box(trG, 0.88, 5.0, 2.54, 0.58, 0.4, 0.14, basic(0xffe14d));
    box(trG, 0, 4.2, 2.54, 1.5, 0.32, 0.14, basic(0xff3b3b));
    const oCols = [0xff3b3b, 0xffd54f, 0x38bdf8, 0xff66cc];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const tier = i % 4;
      const r = [3.1, 2.5, 1.85, 1.2][tier];
      const ty = [2.7, 4.6, 6.4, 8.0][tier];
      box(trG, Math.cos(a) * r, ty, Math.sin(a) * r, 0.52, 0.52, 0.52, basic(oCols[i % oCols.length]));
    }
    const star = new THREE.Group();
    star.position.set(0, 10.9, 0);
    const s1 = box(star, 0, 0, 0, 1.75, 1.75, 0.5, basic(0xffd54f));
    s1.rotation.z = Math.PI / 4;
    box(star, 0, 0, 0, 1.75, 1.75, 0.5, basic(0xfff59d));
    box(star, 0, 0, 0, 2.3, 0.42, 0.32, basic(0xffffff));
    box(star, 0, 0, 0, 0.42, 2.3, 0.32, basic(0xffffff));
    trG.add(star);
    trG.userData.star = star;
    trG.rotation.y = Math.PI; // face -Z toward player!
    return trG;
  }

  function buildChaseWorld() {
    if (boss.group) { scene.remove(boss.group); boss.group = null; }
    boss.segments = [];
    boss.obstacles = [];
    boss.hazards = [];

    const g = new THREE.Group();
    boss.group = g;
    scene.add(g);

    for (let i = 0; i < SEG_COUNT; i++) {
      const sz = CHASE_ORIGIN.z + 20 - i * SEG_LEN;
      const seg = buildTrackSegment(sz, i);
      g.add(seg);
      boss.segments.push(seg);
    }

    boss.snowmanMesh = buildGiantSnowmanMesh();
    boss.snowmanMesh.position.set(CHASE_ORIGIN.x, CHASE_ORIGIN.y, CHASE_ORIGIN.z + 9);
    g.add(boss.snowmanMesh);

    boss.treeMesh = buildGiantTreeMesh();
    boss.treeMesh.position.set(CHASE_ORIGIN.x, CHASE_ORIGIN.y, CHASE_ORIGIN.z + 9);
    boss.treeMesh.visible = false;
    boss.starMesh = boss.treeMesh.userData.star;
    g.add(boss.treeMesh);
  }

  function clearChaseEntities() {
    for (const o of boss.obstacles) { if (o.mesh && o.mesh.parent) o.mesh.parent.remove(o.mesh); }
    for (const h of boss.hazards) {
      if (h.mesh && h.mesh.parent) h.mesh.parent.remove(h.mesh);
      if (h.warn && h.warn.parent) h.warn.parent.remove(h.warn);
    }
    boss.obstacles = [];
    boss.hazards = [];
  }

  // ---- OBSTACLE & PICKUP BUILDERS ----
  function addObstacle(kind, lane, zPos) {
    if (!boss.group) return null;
    const x = laneToX(lane);
    const y = CHASE_ORIGIN.y;
    const og = new THREE.Group();
    og.position.set(x, y, zPos);

    if (kind === 'snowpile') {
      box(og, 0, 0.42, 0, 2.05, 0.85, 1.35, SNOW_MAT);
      box(og, 0, 0.92, 0, 1.35, 0.42, 0.95, lambert(0xffffff));
    } else if (kind === 'gate') {
      // Low candy-cane gate — SLIDE underneath!
      box(og, -1.05, 1.15, 0, 0.26, 2.3, 0.26, CANDY_MAT);
      box(og, 1.05, 1.15, 0, 0.26, 2.3, 0.26, CANDY_MAT);
      box(og, 0, 1.72, 0, 2.35, 0.95, 0.36, CANDY_MAT);
      box(og, 0, 1.24, 0, 2.25, 0.14, 0.42, basic(0xffd54f));
    } else if (kind === 'ice') {
      const m = new THREE.Mesh(BOX, ICE_MAT);
      m.position.set(0, 0.05, 0);
      m.scale.set(2.3, 0.1, 4.4);
      og.add(m);
    } else if (kind === 'giftstack') {
      // Tall gift-box stack — CHANGE LANE!
      box(og, 0, 0.65, 0, 1.9, 1.3, 1.7, GIFT_MATS[0]);
      box(og, 0, 1.85, 0, 1.5, 1.1, 1.4, GIFT_MATS[1]);
      box(og, 0, 2.65, 0, 1.0, 0.6, 1.0, GIFT_MATS[2]);
    } else if (kind === 'log') {
      // Frozen log — JUMP over!
      box(og, 0, 0.48, 0, 2.25, 0.88, 0.95, LOG_MAT);
      box(og, 0, 0.95, 0, 2.1, 0.16, 0.85, SNOW_MAT);
    } else if (kind === 'icewall') {
      // Low crystalline ice wall — JUMP over!
      box(og, 0, 0.46, 0, 2.35, 0.92, 0.55, ICE_MAT);
      box(og, -0.75, 1.02, 0, 0.36, 0.28, 0.36, basic(0xb8f2ff));
      box(og, 0, 1.08, 0, 0.42, 0.36, 0.38, basic(0xffffff));
      box(og, 0.75, 1.02, 0, 0.36, 0.28, 0.36, basic(0xb8f2ff));
    } else if (kind === 'iciclebar') {
      // Hanging garland & icicle bar — SLIDE under!
      box(og, -1.12, 1.25, 0, 0.22, 2.5, 0.22, lambert(0x4e342e));
      box(og, 1.12, 1.25, 0, 0.22, 2.5, 0.22, lambert(0x4e342e));
      box(og, 0, 1.92, 0, 2.48, 0.45, 0.42, GARLAND_MAT);
      const cols = [0xff3b3b, 0xffd54f, 0x38bdf8, 0xff66cc];
      for (let k = -3; k <= 3; k++) {
        box(og, k * 0.32, 1.56, 0, 0.14, 0.44, 0.14, basic(k % 2 === 0 ? 0xb8f2ff : cols[Math.abs(k) % cols.length]));
      }
    } else if (kind === 'minisnow') {
      const sm = buildMiniSnowmanMesh(0.82);
      og.add(sm);
    } else if (kind === 'gift') {
      const gm = box(og, 0, 0.95, 0, 0.95, 0.95, 0.95, GIFT_MATS[Math.floor(Math.random() * GIFT_MATS.length)]);
      og.userData.spin = gm;
    } else if (kind === 'torch') {
      const tg = new THREE.Group(); tg.position.set(0, 1.05, 0);
      box(tg, 0, -0.35, 0, 0.24, 0.9, 0.24, lambert(0x6b3f1d));
      box(tg, 0, 0.28, 0, 0.56, 0.62, 0.56, FIRE_MAT);
      box(tg, 0, 0.62, 0, 0.34, 0.36, 0.34, basic(0xfff176));
      og.add(tg);
      og.userData.spin = tg;
    } else if (kind === 'star') {
      const sg = new THREE.Group(); sg.position.set(0, 1.15, 0);
      const a = box(sg, 0, 0, 0, 0.95, 0.95, 0.28, STAR_GOLD_MAT); a.rotation.z = Math.PI / 4;
      box(sg, 0, 0, 0, 0.95, 0.95, 0.28, basic(0xfff59d));
      og.add(sg);
      og.userData.spin = sg;
    }

    boss.group.add(og);
    const entry = { kind, lane, x, z: zPos, mesh: og, hit: false };
    boss.obstacles.push(entry);
    return entry;
  }

  function chaseDifficulty() {
    const span = boss.phase === 2 ? 680 : 580;
    return Math.max(0, Math.min(1, boss.runDist / span));
  }

  function validateRowBeatable(laneKinds) {
    // A lane is passable if empty/pickup/ice OR jumpable (icewall/log/snowpile) OR slideable (iciclebar/gate)
    const hardBlockers = new Set(['giftstack']);
    let passableCount = 0;
    for (const k of laneKinds) {
      if (!hardBlockers.has(k)) passableCount++;
    }
    return passableCount >= 1;
  }

  let lastSafeLane = 0;
  function spawnTrackRow(zPos) {
    const lanes = [-1, 0, 1];
    const diff = chaseDifficulty();
    const isTree = boss.phase === 2;
    const jumpTypes = ['icewall', 'log', 'snowpile'];
    const slideTypes = ['iciclebar', 'gate'];
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

    // Pick a guaranteed passable lane reachable within 1 lane step of previous safe lane!
    const reachable = lanes.filter(l => Math.abs(l - lastSafeLane) <= 1);
    const safeLane = pick(reachable);
    lastSafeLane = safeLane;

    // Decide how many OTHER lanes are blocked (1 early -> 2 mid/late & Phase 2!)
    const twoBlockedChance = isTree ? (0.52 + diff * 0.28) : (0.34 + diff * 0.34);
    const otherLanes = lanes.filter(l => l !== safeLane);
    const blockBoth = Math.random() < twoBlockedChance;
    const kindsByIdx = [null, null, null]; // idx 0..2 for lanes -1, 0, 1

    const assignLane = (l, k) => { kindsByIdx[l + 1] = k; if (k) addObstacle(k, l, zPos); };

    if (blockBoth) {
      // Up to 2 blocked lanes: mix tall blockers (giftstack) with jump-over / slide-under obstacles
      const hardRoll = isTree ? 0.55 : 0.45;
      for (const l of otherLanes) {
        const r = Math.random();
        if (r < hardRoll) assignLane(l, 'giftstack');
        else if (r < hardRoll + 0.25) assignLane(l, pick(jumpTypes));
        else assignLane(l, pick(slideTypes));
      }
      // On harder sections, even the safe lane can require a crisp JUMP or SLIDE (still 100% passable!)
      const actionSafeChance = isTree ? (0.34 + diff * 0.24) : (0.18 + diff * 0.24);
      if (Math.random() < actionSafeChance) {
        assignLane(safeLane, Math.random() < 0.52 ? pick(jumpTypes) : pick(slideTypes));
      } else if (Math.random() < 0.38) {
        assignLane(safeLane, 'gift');
      }
    } else {
      // 1 blocked lane + optional ice patch or jump/slide in second lane
      const bLane = pick(otherLanes);
      const r = Math.random();
      assignLane(bLane, r < 0.4 ? 'giftstack' : (r < 0.7 ? pick(jumpTypes) : pick(slideTypes)));
      const thirdLane = otherLanes.find(l => l !== bLane);
      if (Math.random() < 0.35 + diff * 0.25) assignLane(thirdLane, 'ice');
      else if (Math.random() < 0.4) assignLane(safeLane, 'gift');
    }

    // Safety invariant check: never allow all 3 lanes to be unpassable hard blockers
    if (!validateRowBeatable(kindsByIdx)) {
      kindsByIdx[safeLane + 1] = null;
    }
    return { lanes: kindsByIdx, safeLane, beatable: validateRowBeatable(kindsByIdx) };
  }

  // ---- BOSS ATTACKS ----
  function spawnBossSnowball(forceDouble = false) {
    if (!boss.group) return;
    const diff = chaseDifficulty();
    const warnDur = Math.max(0.72, 0.96 - diff * 0.24);
    const isDouble = forceDouble || (diff >= 0.55 && Math.random() < (0.28 + (diff - 0.55) * 0.45));
    const firstLane = Math.random() < 0.65 ? boss.lane : ([-1, 0, 1][Math.floor(Math.random() * 3)]);
    const targetLanes = [firstLane];
    if (isDouble) {
      const others = [-1, 0, 1].filter(l => l !== firstLane);
      targetLanes.push(others[Math.floor(Math.random() * others.length)]); // always leaves 1 safe lane!
    }
    for (const lane of targetLanes) {
      const x = laneToX(lane);
      const warn = new THREE.Mesh(BOX, WARN_RED_MAT);
      warn.position.set(x, CHASE_ORIGIN.y + 0.08, boss.z - 14);
      warn.scale.set(2.3, 0.06, 44);
      boss.group.add(warn);
      const sbG = new THREE.Group();
      const core = new THREE.Mesh(SPH, lambert(0xf2fbff, { emissive: 0x3b82a8, emissiveIntensity: 0.25 }));
      core.scale.setScalar(2.4);
      sbG.add(core);
      box(sbG, 0, 0, 0, 2.3, 0.45, 2.3, basic(0x7ce6ff));
      sbG.visible = false;
      const startZ = boss.z + 11.5;
      sbG.position.set(x, CHASE_ORIGIN.y + 1.25, startZ);
      boss.group.add(sbG);
      boss.hazards.push({ kind: 'snowball', lane, x, z: startZ, mesh: sbG, warn, warnT: warnDur, spd: boss.speed + 19.5 + diff * 4.5, life: 3.4, hit: false });
    }
    if (targetLanes.length === 2) {
      toast('❄️❄️ DOUBLE SNOWBALLS — LANES ' + (targetLanes[0] + 2) + ' & ' + (targetLanes[1] + 2) + '!');
    } else {
      toast('❄️ BIG SNOWBALL IN LANE ' + (firstLane + 2) + ' — SWITCH LANES!');
    }
  }

  function spawnMiniSnowman() {
    if (!boss.group) return;
    const lane = [-1, 0, 1][Math.floor(Math.random() * 3)];
    addObstacle('minisnow', lane, boss.z - 48);
  }

  function triggerSnowmanStomp() {
    G.shake = 0.55;
    sfx('explode');
    toast('⛄ SNOWMAN STOMP! SLIPPERY ICE AHEAD!');
    for (const l of [-1, 0, 1]) {
      if (Math.random() < 0.75) addObstacle('ice', l, boss.z - 34 - Math.random() * 14);
    }
  }

  function spawnOrnamentBombs() {
    if (!boss.group) return;
    const count = Math.random() < 0.55 ? 2 : 1;
    const chosen = new Set();
    for (let i = 0; i < count; i++) {
      const lane = i === 0 ? boss.lane : ([-1, 0, 1][Math.floor(Math.random() * 3)]);
      if (chosen.has(lane)) continue;
      chosen.add(lane);
      const x = laneToX(lane);
      const tz = boss.z - (26 + i * 7);
      const warn = new THREE.Mesh(RING, WARN_RED_MAT);
      warn.rotation.x = -Math.PI / 2;
      warn.scale.setScalar(1.35);
      warn.position.set(x, CHASE_ORIGIN.y + 0.09, tz);
      boss.group.add(warn);
      const mesh = new THREE.Mesh(SPH, basic(i === 0 ? 0xff3b3b : 0xffd54f));
      mesh.scale.setScalar(1.15);
      mesh.position.set(x, CHASE_ORIGIN.y + 11, tz);
      boss.group.add(mesh);
      const bDur = Math.max(0.85, 1.18 - chaseDifficulty() * 0.33);
      boss.hazards.push({ kind: 'bomb', lane, x, z: tz, mesh, warn, t: bDur, maxT: bDur, exploded: false, hit: false });
    }
    toast('💣 ORNAMENT BOMBS — DODGE THE RED CIRCLES!');
  }

  function spawnGarlandLash() {
    if (!boss.group) return;
    const lg = new THREE.Group();
    box(lg, 0, 0.58, 0, LANE_W * 3 + 0.6, 0.42, 0.45, GARLAND_MAT);
    const cols = [0xff3b3b, 0xffd54f, 0x38bdf8, 0xff66cc];
    for (let i = -4; i <= 4; i++) {
      box(lg, i * 0.9, 0.85, 0, 0.3, 0.3, 0.3, basic(cols[Math.abs(i) % cols.length]));
    }
    lg.position.set(CHASE_ORIGIN.x, CHASE_ORIGIN.y, boss.bossZ - 1);
    boss.group.add(lg);
    boss.hazards.push({ kind: 'lash', z: boss.bossZ - 1, mesh: lg, spd: boss.speed + 13.5, life: 3.0, hit: false });
    toast('🎄 GARLAND LASH — JUMP OVER IT!');
  }

  function spawnStarLaser(forceDouble = false) {
    if (!boss.group) return;
    const diff = chaseDifficulty();
    const warnDur = Math.max(0.72, 0.96 - diff * 0.24);
    const isDouble = forceDouble || (diff >= 0.55 && Math.random() < 0.38);
    const firstLane = boss.lane;
    const targetLanes = [firstLane];
    if (isDouble) {
      const others = [-1, 0, 1].filter(l => l !== firstLane);
      targetLanes.push(others[Math.floor(Math.random() * others.length)]); // always leaves 1 safe lane!
    }
    for (const lane of targetLanes) {
      const x = laneToX(lane);
      const warn = new THREE.Mesh(BOX, WARN_RED_MAT);
      warn.position.set(x, CHASE_ORIGIN.y + 0.1, boss.z - 10);
      warn.scale.set(2.1, 0.06, 44);
      boss.group.add(warn);
      const beam = new THREE.Mesh(BOX, basic(0xffe14d, { transparent: true, opacity: 0.92 }));
      beam.visible = false;
      boss.group.add(beam);
      boss.hazards.push({ kind: 'laser', lane, x, mesh: beam, warn, warnT: warnDur, fireT: 1.0, hit: false });
    }
    toast(targetLanes.length === 2 ? '⭐⭐ DOUBLE STAR LASER — FIND THE SAFE LANE!' : '⭐ STAR LASER — SWITCH LANES!');
  }

  function spawnThrownGift() {
    if (!boss.group) return;
    const lane = boss.lane;
    addObstacle('giftstack', lane, boss.z - 42);
    toast('🎁 TREE THREW A GIFT STACK!');
  }

  function launchCounterShot(isStar) {
    if (!boss.group) return;
    const mesh = new THREE.Mesh(isStar ? BOX : SPH, isStar ? STAR_GOLD_MAT : FIRE_MAT);
    if (isStar) mesh.scale.set(0.75, 0.75, 3.2);
    else mesh.scale.setScalar(1.3);
    mesh.position.set(boss.laneX, boss.y + 1.4, boss.z);
    boss.group.add(mesh);
    boss.hazards.push({ kind: isStar ? 'starbeam' : 'fireball', mesh, x: boss.laneX, y: boss.y + 1.4, z: boss.z, isStar });
  }

  // ---- INPUTS: SWIPE, JOYSTICK, KEYS, MULTI-TOUCH BUTTONS ----
  function switchLane(dir) {
    if (!boss.active || boss.caught || boss.phase === 3) return;
    if (boss.iceSlipT > 0) { toast('❄️ SLIPPERY ICE!'); return; }
    const next = Math.max(-1, Math.min(1, boss.lane + dir));
    if (next !== boss.lane) {
      boss.lane = next;
      sfx('click');
    }
  }
  function triggerChaseJump() {
    if (!boss.active || boss.caught || boss.phase === 3) return;
    if (boss.onGround) {
      boss.vy = 12.6;
      boss.onGround = false;
      boss.slideT = 0;
      sfx('jump');
    }
  }
  function triggerChaseSlide() {
    if (!boss.active || boss.caught || boss.phase === 3) return;
    boss.slideT = 0.7;
    if (!boss.onGround) boss.vy = Math.min(boss.vy, -22); // fast-drop!
    sfx('click');
  }

  let swStartX = 0, swStartY = 0, swActive = false, swPtrId = null;
  window.addEventListener('pointerdown', (e) => {
    if (!boss.active || boss.caught) return;
    if (e.target && e.target.closest && e.target.closest('button, #joyZone')) return;
    swStartX = e.clientX; swStartY = e.clientY; swActive = true; swPtrId = e.pointerId;
  }, { passive: true });
  window.addEventListener('pointermove', (e) => {
    if (!swActive || e.pointerId !== swPtrId || !boss.active || boss.caught) return;
    const dx = e.clientX - swStartX, dy = e.clientY - swStartY;
    if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) {
      switchLane(dx > 0 ? 1 : -1);
      swActive = false;
    } else if (Math.abs(dy) > 34 && Math.abs(dy) > Math.abs(dx)) {
      if (dy < 0) triggerChaseJump();
      else triggerChaseSlide();
      swActive = false;
    }
  }, { passive: true });
  window.addEventListener('pointerup', (e) => { if (e.pointerId === swPtrId) swActive = false; }, { passive: true });
  window.addEventListener('pointercancel', (e) => { if (e.pointerId === swPtrId) swActive = false; }, { passive: true });

  window.addEventListener('keydown', (e) => {
    if (!boss.active || boss.caught) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { switchLane(-1); e.preventDefault(); }
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') { switchLane(1); e.preventDefault(); }
    else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { triggerChaseJump(); e.preventDefault(); }
    else if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyC') { triggerChaseSlide(); e.preventDefault(); }
  }, true);

  // Capture #btnJump and #crouchBtn during chase so multi-touch (js/comfort.js) works instantaneously!
  function bindGameBtnsForChase() {
    const jb = document.getElementById('btnJump');
    if (jb && !jb._pkChaseBound) {
      jb._pkChaseBound = true;
      jb.addEventListener('pointerdown', (e) => {
        if (!boss.active || boss.caught) return;
        e.preventDefault(); e.stopPropagation();
        triggerChaseJump();
      }, true);
    }
    const cb = document.getElementById('crouchBtn');
    if (cb && !cb._pkChaseBound) {
      cb._pkChaseBound = true;
      cb.addEventListener('pointerdown', (e) => {
        if (!boss.active || boss.caught) return;
        e.preventDefault(); e.stopPropagation();
        triggerChaseSlide();
      }, true);
    }
  }
  setTimeout(bindGameBtnsForChase, 250);

  slideBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); triggerChaseSlide(); });
  bossActs.querySelector('#pkBtnExit').onclick = () => exitBossFight();
  caughtBox.querySelector('#pkBtnRetry').onclick = () => retryCurrentPhase();
  caughtBox.querySelector('#pkBtnCaughtExit').onclick = () => exitBossFight();

  // ---- HUD UPDATE ----
  function updateBossHud() {
    if (!boss.active) {
      bossHud.classList.add('hidden');
      bossActs.classList.add('hidden');
      slideBtn.classList.add('hidden');
      chaseHint.classList.add('hidden');
      document.body.classList.remove('pk-chasing');
      return;
    }
    bossHud.classList.remove('hidden');
    bossActs.classList.remove('hidden');
    slideBtn.classList.remove('hidden');
    chaseHint.classList.remove('hidden');
    document.body.classList.add('pk-chasing');
    const isP2 = boss.phase === 2;
    bossCard.classList.toggle('tree', isP2);
    bossCard.classList.toggle('danger', boss.gap < 4.5);
    bossTitle.textContent = isP2 ? '🎄 CHRISTMAS TREE CHASE' : '⛄ GIANT SNOWMAN CHASE';
    bossDistTxt.textContent = Math.floor(boss.runDist) + ' / ' + boss.goalDist + ' m';
    bossColTxt.textContent = (isP2 ? '⭐ ' : '🔥 ') + boss.collected + '/' + TARGET_COLLECT;
    const hpPct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
    bossHpFill.style.width = hpPct + '%';
    gaugeBoss.textContent = isP2 ? '🎄' : '⛄';
    const gapPct = Math.max(8, Math.min(94, 8 + (boss.gap / MAX_GAP) * 86));
    gaugePlayer.style.left = gapPct + '%';

    // Co-op friend dots on the gauge
    gaugePeers.innerHTML = '';
    const now = performance.now();
    for (const [pid, pr] of boss.peers.entries()) {
      if (now - pr.at > 8000) { boss.peers.delete(pid); continue; }
      const d = document.createElement('div');
      d.className = 'pkPeerDot';
      d.style.left = Math.max(8, Math.min(94, 8 + ((pr.gap || 8) / MAX_GAP) * 86)) + '%';
      d.title = pr.name || 'Friend';
      gaugePeers.appendChild(d);
    }

    if (boss.iceSlipT > 0) bossSub.textContent = '❄️ SLIPPERY ICE — can\'t switch lanes!';
    else if (boss.gap < 4.5) bossSub.textContent = '⚠️ TOO CLOSE! Don\'t crash — grab 🎁 gifts!';
    else bossSub.textContent = 'Lane ' + (boss.lane + 2) + '/3 · ' + (isP2
      ? '⭐ Grab 5 stars to blast its Star Weak Spot or reach ' + P2_GOAL + 'm!'
      : '🔥 Grab 5 torches or reach ' + P1_GOAL + 'm!');
  }

  // ---- PHASE FLOW: START, RETRY, CRASH, PHASE 2, VICTORY, EXIT ----
  function resetPhaseState(phaseNum) {
    clearChaseEntities();
    boss.phase = phaseNum;
    boss.caught = false;
    boss.transT = 0;
    boss.lane = 0;
    boss.laneX = CHASE_ORIGIN.x;
    boss.z = CHASE_ORIGIN.z;
    boss.y = CHASE_ORIGIN.y;
    boss.vy = 0;
    boss.onGround = true;
    boss.slideT = 0;
    boss.stumbleT = 0;
    boss.invulnT = 1.0;
    boss.iceSlipT = 0;
    boss.runDist = 0;
    boss.collected = 0;
    boss.gap = 11.5;
    boss.goalDist = phaseNum === 2 ? P2_GOAL : P1_GOAL;
    boss.maxHp = phaseNum === 2 ? P2_MAX_HP : P1_MAX_HP;
    boss.hp = boss.maxHp;
    boss.speed = phaseNum === 2 ? 15.8 : 13.8;
    boss.x = CHASE_ORIGIN.x;
    boss.bossZ = CHASE_ORIGIN.z + 9.2;
    boss.atkT = 2.4;
    boss.miniT = 4.2;
    boss.stompT = 7.8;
    boss.lashT = 5.4;
    boss.laserT = 4.6;
    boss.giftThrowT = 6.5;
    boss.nextRowZ = CHASE_ORIGIN.z - 26;
    boss.nextSpecialZ = CHASE_ORIGIN.z - 52;

    // Reset track segments cleanly around start
    for (let i = 0; i < boss.segments.length; i++) {
      const sz = CHASE_ORIGIN.z + 20 - i * SEG_LEN;
      boss.segments[i].position.z = sz;
      boss.segments[i].userData.segZ = sz;
    }

    if (boss.snowmanMesh) {
      boss.snowmanMesh.visible = (phaseNum === 1);
      boss.snowmanMesh.scale.set(0.72, 0.72, 0.72);
      boss.snowmanMesh.rotation.set(0, Math.PI, 0);
      boss.snowmanMesh.position.set(CHASE_ORIGIN.x - 1.1, CHASE_ORIGIN.y, boss.bossZ);
    }
    if (boss.treeMesh) {
      boss.treeMesh.position.set(CHASE_ORIGIN.x - 0.8, CHASE_ORIGIN.y, boss.bossZ);
    }
    // Snap centered runner camera immediately behind & above the player (3 clean lanes 1, 2, 3!)
    if (M.camera) {
      M.camera.position.set(CHASE_ORIGIN.x, CHASE_ORIGIN.y + 5.2, boss.z + 8.6);
      M.camera.lookAt(CHASE_ORIGIN.x, CHASE_ORIGIN.y + 1.6, boss.z - 16.0);
    }
    if (boss.treeMesh) {
      boss.treeMesh.visible = (phaseNum === 2);
      boss.treeMesh.scale.set(1, 1, 1);
      boss.treeMesh.rotation.set(0, Math.PI, 0);
    }
    caughtBox.classList.add('hidden');
    // Pre-populate a few rows ahead so the track looks lively immediately!
    for (let r = 0; r < 5; r++) {
      spawnTrackRow(boss.nextRowZ);
      boss.nextRowZ -= 24;
    }
    updateBossHud();
  }

  function startBossFight(broadcast = true) {
    if (boss.active) return;
    if (!inParkour() || G.state !== 'playing') { toast('Enter Parkour to start the Winter Chase!'); return; }
    bindGameBtnsForChase();
    boss.savedPos = { x: G.x, y: G.y, z: G.z, facing: G.facing };
    boss.savedCp = { x: G.cp.x, y: G.cp.y, z: G.cp.z };
    boss.p1Rewarded = false;
    boss.p2Rewarded = false;
    boss.peers.clear();
    buildChaseWorld();
    boss.active = true;
    state.inBossArena = true;
    resetPhaseState(1);

    G.x = boss.laneX; G.y = boss.y; G.z = boss.z;
    G.vx = 0; G.vy = 0; G.vz = 0; G.flyMode = false; G.facing = Math.PI;
    const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
    chaseHint.textContent = isTouch
      ? 'Swipe ← → lanes · ⬆ JUMP · ⬇ SLIDE'
      : '←/→ or A/D lanes · Space JUMP · S/Shift SLIDE';
    showBanner('⛄ PHASE 1: RUN FROM THE GIANT SNOWMAN! Grab 5 🔥 or reach 800m!', 3.8);
    sfx('checkpoint');
    if (broadcast) sendBossPkt({ a: 'start', v: 2 });
  }

  function retryCurrentPhase() {
    if (!boss.active) return;
    const ph = boss.phase === 2 ? 2 : 1;
    resetPhaseState(ph);
    showBanner(ph === 2 ? '🎄 RETRY PHASE 2: RUN FROM THE TREE!' : '⛄ RETRY PHASE 1: RUN FROM THE SNOWMAN!', 2.6);
    sfx('click');
  }

  function crashPlayer(reason) {
    if (!boss.active || boss.caught || boss.invulnT > 0 || boss.phase === 3) return;
    if (window.__mspImmortal && window.__mspImmortal.active) {
      boss.stumbleT = 0.28;
      boss.invulnT = 0.9;
      burst(boss.laneX, boss.y + 1.0, boss.z, 0x39ff5a, 14, 6);
      toast('♾ IMMORTAL! Boss cannot catch you!');
      return;
    }
    boss.stumbleT = 1.0;
    boss.invulnT = 1.35;
    boss.flashT = 0.25;
    boss.gap = Math.max(0, boss.gap - (boss.phase === 2 ? 3.9 : 3.6));
    G.shake = 0.45;
    sfx('crumble');
    burst(boss.laneX, boss.y + 1.0, boss.z, 0xff5252, 16, 6);
    toast(reason || '💥 CRASH! Boss is catching up!');
    if (boss.gap <= 0) {
      boss.caught = true;
      caughtBox.querySelector('#pkCaughtTitle').textContent =
        boss.phase === 2 ? '💀 CAUGHT BY 🎄 CHRISTMAS TREE!' : '💀 CAUGHT BY ⛄ GIANT SNOWMAN!';
      caughtBox.querySelector('#pkCaughtMsg').textContent =
        'Reached ' + Math.floor(boss.runDist) + 'm (' + (boss.phase === 2 ? '⭐ ' : '🔥 ') + boss.collected + '/' + TARGET_COLLECT + '). Try again from this phase!';
      caughtBox.classList.remove('hidden');
      sfx('explode');
    }
    updateBossHud();
  }

  function damageBoss(amount, opts = {}) {
    if (!boss.active || (boss.phase !== 1 && boss.phase !== 2)) return;
    const dmg = Math.max(1, Math.round(amount));
    boss.hp = Math.max(0, boss.hp - dmg);
    boss.gap = Math.min(MAX_GAP, boss.gap + (opts.star ? 2.4 : 2.0));
    sfx('checkpoint');
    burst(boss.x, CHASE_ORIGIN.y + (boss.phase === 2 ? 10.5 : 5.2), boss.bossZ, opts.star ? 0xffe14d : 0xff8c00, 22, 8);
    if (boss.hp <= 0) {
      if (boss.phase === 1) beginPhase2(true);
      else finishBossVictory(true);
    }
    updateBossHud();
  }

  function beginPhase2(broadcast = true) {
    if (!boss.active || boss.phase === 2) return;
    if (!boss.p1Rewarded) {
      boss.p1Rewarded = true;
      addCoins(50);
    }
    clearChaseEntities();
    boss.phase = 3;
    boss.transT = 2.4;
    if (boss.snowmanMesh) {
      burst(boss.x, CHASE_ORIGIN.y + 4, boss.bossZ, 0xccf2ff, 32, 9);
      boss.snowmanMesh.scale.set(1.2, 0.15, 1.2);
    }
    showBanner('⛄ SNOWMAN DEFEATED! +50 🪙 — 🎄 CHRISTMAS TREE AWAKENS!', 3.2);
    sfx('checkpoint');
    if (broadcast) sendBossPkt({ a: 'p2', v: 2 });
    setTimeout(() => {
      if (!boss.active) return;
      resetPhaseState(2);
      showBanner('🎄 PHASE 2: OUTRUN THE CHRISTMAS TREE! Grab 5 ⭐ or reach 1000m!', 3.8);
    }, 2400);
  }

  function finishBossVictory(broadcast = true) {
    if (!boss.active || boss.phase === 3) return;
    boss.phase = 3;
    clearChaseEntities();
    if (!boss.p1Rewarded) { boss.p1Rewarded = true; addCoins(50); }
    if (!boss.p2Rewarded) { boss.p2Rewarded = true; addCoins(50); }
    unlockSantaHat();
    winterSkins.unlock();
    if (boss.treeMesh) {
      burst(boss.x, CHASE_ORIGIN.y + 6, boss.bossZ, 0xffd54f, 40, 11);
      boss.treeMesh.rotation.z = 1.2;
    }
    sfx('checkpoint');
    showBanner('❄️ WINTER SKINS UNLOCKED FOR EVERYONE! ❄️ (+50 🪙 & 🎅 Santa Hat)', 5.5);
    if (broadcast) sendBossPkt({ a: 'win', v: 2 });
    setTimeout(() => { if (boss.active) exitBossFight(); }, 4200);
  }

  function exitBossFight() {
    if (!boss.active) return;
    boss.active = false;
    boss.phase = 0;
    boss.caught = false;
    state.inBossArena = false;
    clearChaseEntities();
    if (boss.group) { scene.remove(boss.group); boss.group = null; }
    boss.segments = [];
    bossHud.classList.add('hidden');
    bossActs.classList.add('hidden');
    slideBtn.classList.add('hidden');
    chaseHint.classList.add('hidden');
    document.body.classList.remove('pk-chasing');
    caughtBox.classList.add('hidden');
    flashEl.style.background = 'rgba(255,40,40,0)';
    if (M.playerRoot) { M.playerRoot.scale.set(1, 1, 1); M.playerRoot.rotation.x = 0; }
    if (boss.savedPos) {
      G.x = boss.savedPos.x; G.y = boss.savedPos.y + 0.3; G.z = boss.savedPos.z;
      G.facing = boss.savedPos.facing ?? Math.PI;
    }
    if (boss.savedCp) { G.cp.x = boss.savedCp.x; G.cp.y = boss.savedCp.y; G.cp.z = boss.savedCp.z; }
    G.vx = 0; G.vy = 0; G.vz = 0;
  }

  function onPlayerAbility(charName, kind) {
    // During chase, pressing ability gives a small jump/dodge boost if needed
    if (!boss.active || boss.caught) return;
  }

  // ---- PER-FRAME CHASE UPDATE ----
  function updateBoss(dt, time) {
    if (!boss.active) return;

    // Red crash flash fade
    if (boss.flashT > 0) {
      boss.flashT = Math.max(0, boss.flashT - dt);
      flashEl.style.background = 'rgba(255,40,40,' + (boss.flashT * 1.4).toFixed(2) + ')';
    } else {
      flashEl.style.background = 'rgba(255,40,40,0)';
    }

    // Joystick lane switch support
    const jx = G.joyX || 0;
    if (boss.joyRepeatT > 0) boss.joyRepeatT -= dt;
    if (Math.abs(jx) > 0.48) {
      const dir = jx > 0 ? 1 : -1;
      if (boss.joyLatch !== dir || boss.joyRepeatT <= 0) {
        switchLane(dir);
        boss.joyLatch = dir;
        boss.joyRepeatT = 0.28;
      }
    } else if (Math.abs(jx) < 0.22) {
      boss.joyLatch = 0;
    }

    if (boss.caught || boss.phase === 3) {
      // Keep player pinned in place during caught/transition
      G.x = boss.laneX; G.y = boss.y; G.z = boss.z; G.vx = 0; G.vz = 0; G.facing = Math.PI;
      if (M.playerRoot) {
        M.playerRoot.position.set(G.x, G.y, G.z);
        M.playerRoot.rotation.set(0, Math.PI, 0);
        M.playerRoot.scale.set(1, 1, 1);
      }
      return;
    }

    // Timers
    if (boss.stumbleT > 0) boss.stumbleT = Math.max(0, boss.stumbleT - dt);
    if (boss.invulnT > 0) boss.invulnT = Math.max(0, boss.invulnT - dt);
    if (boss.iceSlipT > 0) boss.iceSlipT = Math.max(0, boss.iceSlipT - dt);
    if (boss.slideT > 0) boss.slideT = Math.max(0, boss.slideT - dt);

    // Speed ramp & forward advance (ramps with distance; Tree phase faster & harder!)
    const diff = chaseDifficulty();
    const baseSpd = boss.phase === 2
      ? (15.5 + diff * 5.0)
      : (14.0 + diff * 4.5);
    const curSpd = boss.stumbleT > 0 ? baseSpd * 0.42 : baseSpd;
    boss.speed = curSpd;
    boss.z -= curSpd * dt;
    boss.runDist = CHASE_ORIGIN.z - boss.z;

    // Clean running slowly recovers gap
    if (boss.stumbleT <= 0) {
      boss.gap = Math.min(MAX_GAP, boss.gap + (boss.phase === 2 ? 0.55 : 0.62) * dt);
    }

    // Smooth lane X interpolation
    const wantX = laneToX(boss.lane);
    boss.laneX += (wantX - boss.laneX) * Math.min(1, dt * 15);

    // Jump vertical physics
    if (!boss.onGround) {
      boss.vy -= 30.0 * dt;
      boss.y += boss.vy * dt;
      if (boss.y <= CHASE_ORIGIN.y) {
        boss.y = CHASE_ORIGIN.y;
        boss.vy = 0;
        boss.onGround = true;
      }
    }

    // Sync to G & playerRoot (so animateCharacter pumps legs at running speed!)
    G.x = boss.laneX;
    G.y = boss.y;
    G.z = boss.z;
    G.vx = 0;
    G.vz = -curSpd * 0.55;
    G.onGround = boss.onGround;
    G.facing = Math.PI;
    if (M.playerRoot) {
      const floatOff = (M.playerMesh && M.playerMesh() && M.playerMesh().userData.floatOffset) || 0;
      M.playerRoot.position.set(G.x, G.y + floatOff, G.z);
      M.playerRoot.rotation.set(boss.slideT > 0 ? -0.55 : 0, Math.PI, boss.iceSlipT > 0 ? Math.sin(time * 20) * 0.14 : 0);
      M.playerRoot.scale.set(1, boss.slideT > 0 ? 0.52 : 1, 1);
    }

    // Recycle pooled track segments seamlessly!
    let frontZ = Infinity;
    for (const seg of boss.segments) {
      if (seg.userData.segZ < frontZ) frontZ = seg.userData.segZ;
    }
    for (const seg of boss.segments) {
      if (seg.userData.segZ > boss.z + 24) {
        frontZ -= SEG_LEN;
        seg.userData.segZ = frontZ;
        seg.position.z = frontZ;
      }
    }

    // Spawn upcoming obstacle rows & collectible 🔥 torches / ⭐ stars
    while (boss.nextRowZ > boss.z - 98) {
      spawnTrackRow(boss.nextRowZ);
      boss.nextRowZ -= (boss.phase === 2 ? (20.0 - diff * 6.2) : (23.0 - diff * 7.0));
    }
    if (boss.nextSpecialZ > boss.z - 88) {
      const lane = [-1, 0, 1][Math.floor(Math.random() * 3)];
      addObstacle(boss.phase === 2 ? 'star' : 'torch', lane, boss.nextSpecialZ);
      boss.nextSpecialZ -= (boss.phase === 2 ? 135 : 115);
    }

    // Keep Boss behind the runner camera (off-screen while running; distance shown on top gauge!)
    const visualBehind = 14.5 + boss.gap * 0.5;
    boss.bossZ = boss.z + visualBehind;
    boss.x += (boss.laneX - boss.x) * Math.min(1, dt * 3.5);

    if (boss.phase === 1 && boss.snowmanMesh) {
      const bob = Math.abs(Math.sin(time * 6.5)) * 0.55;
      boss.snowmanMesh.position.set(boss.x, CHASE_ORIGIN.y + bob, boss.bossZ);
      boss.snowmanMesh.rotation.z = Math.sin(time * 6.5) * 0.06;
      const aL = boss.snowmanMesh.userData.armL, aR = boss.snowmanMesh.userData.armR;
      if (aL) aL.rotation.x = Math.sin(time * 7.5) * 0.55;
      if (aR) aR.rotation.x = -Math.sin(time * 7.5) * 0.55;

      // Phase 1 boss attacks
      boss.atkT -= dt;
      if (boss.atkT <= 0) { boss.atkT = Math.max(1.75, 2.55 - diff * 0.8); spawnBossSnowball(); }
      boss.miniT -= dt;
      if (boss.miniT <= 0) { boss.miniT = 7.5; spawnMiniSnowman(); }
      boss.stompT -= dt;
      if (boss.stompT <= 0) { boss.stompT = 8.6; triggerSnowmanStomp(); }
    } else if (boss.phase === 2 && boss.treeMesh) {
      const bob = Math.abs(Math.sin(time * 7.8)) * 0.45;
      boss.treeMesh.position.set(boss.x, CHASE_ORIGIN.y + bob, boss.bossZ);
      boss.treeMesh.rotation.z = Math.sin(time * 7.8) * 0.05;
      if (boss.starMesh) boss.starMesh.rotation.y = time * 4.2;

      // Phase 2 boss attacks
      boss.atkT -= dt;
      if (boss.atkT <= 0) { boss.atkT = Math.max(1.9, 2.9 - diff * 1.0); spawnOrnamentBombs(); }
      boss.lashT -= dt;
      if (boss.lashT <= 0) { boss.lashT = Math.max(3.9, 5.6 - diff * 1.7); spawnGarlandLash(); }
      boss.laserT -= dt;
      if (boss.laserT <= 0) { boss.laserT = Math.max(3.0, 4.4 - diff * 1.4); spawnStarLaser(); }
      boss.giftThrowT -= dt;
      if (boss.giftThrowT <= 0) { boss.giftThrowT = 7.2; spawnThrownGift(); }
    }

    // Check collisions with obstacles & pickups + recycle passed ones
    const playerH = boss.y - CHASE_ORIGIN.y;
    for (let i = boss.obstacles.length - 1; i >= 0; i--) {
      const o = boss.obstacles[i];
      if (o.mesh && o.mesh.userData.spin) {
        o.mesh.userData.spin.rotation.y = time * 3.2;
      }
      if (!o.hit && Math.abs(o.z - boss.z) < (o.kind === 'ice' ? 2.2 : 1.05) && Math.abs(o.x - boss.laneX) < 1.15) {
        if (o.kind === 'gift') {
          o.hit = true;
          if (o.mesh && o.mesh.parent) o.mesh.parent.remove(o.mesh);
          boss.gap = Math.min(MAX_GAP, boss.gap + 2.2);
          addCoins(3);
          sfx('coin');
          burst(o.x, CHASE_ORIGIN.y + 1.0, o.z, 0xffd54f, 10, 5);
        } else if (o.kind === 'torch' && boss.phase === 1) {
          o.hit = true;
          if (o.mesh && o.mesh.parent) o.mesh.parent.remove(o.mesh);
          boss.collected = Math.min(TARGET_COLLECT, boss.collected + 1);
          launchCounterShot(false);
          toast('🔥 TORCH ' + boss.collected + '/' + TARGET_COLLECT + ' — FIREBALL LAUNCHED!');
          damageBoss(Math.ceil(P1_MAX_HP / TARGET_COLLECT), { fire: true });
        } else if (o.kind === 'star' && boss.phase === 2) {
          o.hit = true;
          if (o.mesh && o.mesh.parent) o.mesh.parent.remove(o.mesh);
          boss.collected = Math.min(TARGET_COLLECT, boss.collected + 1);
          launchCounterShot(true);
          toast('⭐ STAR ' + boss.collected + '/' + TARGET_COLLECT + ' — STAR BEAM AT WEAK SPOT!');
          damageBoss(Math.ceil(P2_MAX_HP / TARGET_COLLECT), { star: true });
        } else if (o.kind === 'ice') {
          if (playerH < 0.35) {
            o.hit = true;
            boss.iceSlipT = 0.8;
            sfx('bounce');
          }
        } else if (o.kind === 'snowpile' || o.kind === 'log' || o.kind === 'icewall' || o.kind === 'minisnow') {
          if (playerH < 0.95) {
            o.hit = true;
            crashPlayer(o.kind === 'minisnow' ? '⛄ Hit a Mini-Snowman!' : '💥 Tripped on obstacle! JUMP over it!');
          }
        } else if (o.kind === 'gate' || o.kind === 'iciclebar') {
          if (boss.slideT <= 0 && playerH < 2.2) {
            o.hit = true;
            crashPlayer(o.kind === 'iciclebar' ? '🧊 Hit hanging icicle bar! SLIDE under it!' : '🍬 Hit candy-cane gate! SLIDE under it!');
          }
        } else if (o.kind === 'giftstack') {
          if (playerH < 2.5) {
            o.hit = true;
            crashPlayer('🎁 Crashed into gift stack! SWITCH LANES!');
          }
        }
      }
      if (o.z > boss.z + 20) {
        if (o.mesh && o.mesh.parent) o.mesh.parent.remove(o.mesh);
        boss.obstacles.splice(i, 1);
      }
    }

    // Update hazards (rolling snowballs, ornament bombs, garland lash, star laser, counter-shots)
    for (let i = boss.hazards.length - 1; i >= 0; i--) {
      const h = boss.hazards[i];
      if (h.kind === 'snowball') {
        if (h.warnT > 0) {
          h.warnT -= dt;
          if (h.warn) h.warn.position.z = boss.z - 8;
          if (h.warnT <= 0) {
            if (h.warn && h.warn.parent) h.warn.parent.remove(h.warn);
            h.warn = null;
            h.z = boss.z + 9.5;
            if (h.mesh) { h.mesh.visible = true; h.mesh.position.z = h.z; }
          }
        } else {
          h.z -= h.spd * dt;
          h.life -= dt;
          if (h.mesh) { h.mesh.position.z = h.z; h.mesh.rotation.x -= dt * 8; }
          if (!h.hit && Math.abs(h.z - boss.z) < 1.35 && Math.abs(h.x - boss.laneX) < 1.25 && playerH < 1.7) {
            h.hit = true;
            crashPlayer('❄️ Hit by Giant Snowball!');
          }
          if (h.life <= 0) {
            if (h.mesh && h.mesh.parent) h.mesh.parent.remove(h.mesh);
            boss.hazards.splice(i, 1);
          }
        }
      } else if (h.kind === 'bomb') {
        h.t -= dt;
        const frac = Math.max(0, h.t / h.maxT);
        if (h.mesh) h.mesh.position.y = CHASE_ORIGIN.y + 0.6 + frac * 11;
        if (h.t <= 0) {
          if (!h.hit && Math.abs(h.z - boss.z) < 2.2 && Math.abs(h.x - boss.laneX) < 1.45) {
            h.hit = true;
            crashPlayer('💣 Ornament bomb exploded!');
          }
          burst(h.x, CHASE_ORIGIN.y + 0.8, h.z, 0xff5252, 14, 6);
          if (h.mesh && h.mesh.parent) h.mesh.parent.remove(h.mesh);
          if (h.warn && h.warn.parent) h.warn.parent.remove(h.warn);
          boss.hazards.splice(i, 1);
        }
      } else if (h.kind === 'lash') {
        h.z -= h.spd * dt;
        h.life -= dt;
        if (h.mesh) h.mesh.position.z = h.z;
        if (!h.hit && Math.abs(h.z - boss.z) < 0.85 && playerH < 1.05) {
          h.hit = true;
          crashPlayer('🎄 Hit by Garland Lash — JUMP!');
        }
        if (h.life <= 0) {
          if (h.mesh && h.mesh.parent) h.mesh.parent.remove(h.mesh);
          boss.hazards.splice(i, 1);
        }
      } else if (h.kind === 'laser') {
        if (h.warnT > 0) {
          h.warnT -= dt;
          if (h.warn) h.warn.position.z = boss.z - 10;
          if (h.warnT <= 0) {
            if (h.warn && h.warn.parent) h.warn.parent.remove(h.warn);
            h.warn = null;
            if (h.mesh) h.mesh.visible = true;
          }
        } else {
          h.fireT -= dt;
          if (h.mesh) {
            h.mesh.position.set(h.x, CHASE_ORIGIN.y + 1.2, boss.z - 10);
            h.mesh.scale.set(1.3, 1.3, 44);
          }
          if (!h.hit && Math.abs(h.x - boss.laneX) < 1.2) {
            h.hit = true;
            crashPlayer('⭐ Zapped by Star Laser! SWITCH LANES!');
          }
          if (h.fireT <= 0) {
            if (h.mesh && h.mesh.parent) h.mesh.parent.remove(h.mesh);
            boss.hazards.splice(i, 1);
          }
        }
      } else if (h.kind === 'fireball' || h.kind === 'starbeam') {
        h.z += 38 * dt;
        h.y += (h.isStar ? 16 : 6) * dt;
        if (h.mesh) h.mesh.position.set(h.x + (boss.x - h.x) * 0.25, h.y, h.z);
        if (h.z >= boss.bossZ) {
          if (h.mesh && h.mesh.parent) h.mesh.parent.remove(h.mesh);
          boss.hazards.splice(i, 1);
        }
      }
    }

    // Distance goal victory check!
    if (boss.runDist >= boss.goalDist) {
      if (boss.phase === 1) beginPhase2(true);
      else if (boss.phase === 2) finishBossVictory(true);
    }

    // Co-op progress broadcast (~0.6s)
    boss.syncT += dt;
    if (boss.syncT >= 0.6) {
      boss.syncT = 0;
      sendBossPkt({ a: 'prog', v: 2, ph: boss.phase, d: Math.round(boss.runDist), g: +boss.gap.toFixed(1), ch: myChar() });
    }

    updateBossHud();
  }

  // ---- DYNAMIC 3/4 CHASE CAMERA (shows BOTH track ahead AND Giant Boss looming behind!) ----
  function updateCamera(dt, time) {
    if (!boss.active || !M.camera) return false;
    const cam = M.camera;
    // Centered third-person runner camera: ONLY frames the player(s) and all 3 lanes (1, 2, 3)!
    const wantX = CHASE_ORIGIN.x + (boss.laneX - CHASE_ORIGIN.x) * 0.35;
    const wantY = CHASE_ORIGIN.y + 5.2;
    const wantZ = boss.z + 8.6;
    const k = Math.min(1, dt * 12);
    cam.position.x += (wantX - cam.position.x) * k;
    cam.position.y += (wantY - cam.position.y) * k;
    cam.position.z += (wantZ - cam.position.z) * k;
    let sx = 0, sy = 0;
    if (G.shake > 0) {
      sx = (Math.random() - 0.5) * G.shake;
      sy = (Math.random() - 0.5) * G.shake;
    }
    cam.lookAt(
      CHASE_ORIGIN.x + (boss.laneX - CHASE_ORIGIN.x) * 0.2 + sx,
      CHASE_ORIGIN.y + 1.6 + sy,
      boss.z - 16.0
    );
    return true;
  }

  let coopWired = false;
  function wireCoop() {
    if (coopWired || !window.Coop || !window.Coop.onPacketType) return;
    coopWired = true;
    window.Coop.onPacketType('pkboss', (pkt) => {
      if (!pkt || pkt.id === window.Coop.id) return;
      if (pkt.a === 'start' && !boss.active) startBossFight(false);
      else if (pkt.a === 'p2' && boss.active && boss.phase === 1) {
        toast('🎄 A friend reached Phase 2 (Christmas Tree)!');
      } else if (pkt.a === 'win' && boss.active) {
        toast('🎉 A friend defeated the Winter Chase Bosses!');
      } else if (pkt.a === 'prog' && boss.active) {
        boss.peers.set(pkt.id, { dist: pkt.d || 0, gap: pkt.g || 8, phase: pkt.ph || 1, name: pkt.ch || 'Friend', at: performance.now() });
      }
    });
  }


  // ---------------- BEFORE PHYSICS: LADDER & VINE CLIMBING + CHASE LOCK ----------------
  function beforePhysics(dt) {
    if (boss.active) {
      G.vx = 0; G.vy = 0; G.vz = 0;
      return;
    }
    if (G.state !== 'playing' || !inParkour()) return;
    for (const cl of state.climbs) {
      if (G.y >= cl.yBot && G.y <= cl.yTop && Math.hypot(G.x - cl.x, G.z - cl.z) <= cl.r) {
        const kb = M.keybinds || {};
        const pushingUp = G.keys.has(kb.forward || 'KeyW') || G.keys.has('ArrowUp') || G.keys.has(kb.jump || 'Space') || (G.joyY < -0.2) || G.flyUpHeld;
        const pushingDown = G.keys.has(kb.back || 'KeyS') || G.keys.has('ArrowDown') || (G.joyY > 0.25);
        if (pushingUp) {
          G.vy = 8.0;
          G.vz *= 0.25;
          G.vx *= 0.5;
          G.onGround = true;
          G.coyote = 0.14;
          G.jumpBuf = 0;
        } else if (pushingDown) {
          G.vy = -4.2;
        } else {
          G.vy = Math.max(G.vy, -0.5);
        }
        return;
      }
    }
  }

  // ---------------- PER-FRAME UPDATE ----------------
  let lastStageSeen = 1;
  function update(dt, time) {
    wireCoop();
    ensureWinterSkinToggleUi();
    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) bossBanner.classList.add('hidden');
    }

    const playingParkour = G.state === 'playing' && inParkour();
    bossBtn.classList.toggle('hidden', !playingParkour || state.inBossArena);
    updateSantaBtn();
    updateSnow(dt, time);
    updateWinterTrails(dt, time);
    if (immortal && immortal.update) immortal.update(dt, time);

    if (!playingParkour) {
      balEl.classList.add('hidden');
      return;
    }

    if (boss.active) {
      balEl.classList.add('hidden');
      updateBoss(dt, time);
      return;
    }

    if (G.stage !== lastStageSeen) {
      lastStageSeen = G.stage;
      if (G.stage > 1 && G.stage % 10 === 0 && !boss.active) {
        showBanner('⛄🎄 Winter Boss Chase ready! Tap ⛄🎄 BOSS EVENT!', 4.2);
      }
    }

    for (const ch of state.chests) {
      if (ch.star && !ch.opened) ch.star.rotation.y = time * 2.8;
      if (!ch.opened && Math.hypot(G.x - ch.x, G.z - ch.z) < 1.35 && Math.abs(G.y - ch.y) < 1.6) {
        ch.opened = true;
        if (ch.star) ch.star.visible = false;
        addCoins(ch.coins);
        sfx('checkpoint');
        burst(ch.x, ch.y + 0.9, ch.z, 0xffd83d, 22, 7);
        toast('🪙 SECRET CHEST! +' + ch.coins + ' COINS!');
      }
      if (ch.opened && ch.openAnim < 1) {
        ch.openAnim = Math.min(1, ch.openAnim + dt * 4.5);
        if (ch.lid) ch.lid.rotation.x = -ch.openAnim * 1.15;
      }
    }

    for (const sm of state.snowmen) {
      if (sm.cd > 0) sm.cd -= dt;
      if (sm.mesh) sm.mesh.rotation.z = Math.sin(time * 2.5 + sm.x) * 0.06;
      if (sm.cd <= 0 && Math.hypot(G.x - sm.x, G.z - sm.z) < sm.r + 0.35 && Math.abs(G.y - sm.y) < 1.6) {
        sm.cd = 0.85;
        const dx = G.x - sm.x, dz = G.z - sm.z;
        const d = Math.hypot(dx, dz) || 1;
        G.vx = (dx / d) * 8.5; G.vz = (dz / d) * 8.5; G.vy = Math.max(G.vy, 5.5);
        sfx('bounce');
        burst(sm.x, sm.y + 1.2, sm.z, 0xffffff, 10, 5);
        toast('⛄ Bumped a Snowman!');
      }
    }

    // GARLAND ROPE BALANCE MECHANIC (everyone including Wither!)
    if (state.garlandFallLock > 0) state.garlandFallLock -= dt;
    const onGarland = !!(G.onGround && G.groundPlat && G.groundPlat.type === 'garland');
    state.onGarland = onGarland;
    if (onGarland && state.garlandFallLock <= 0) {
      const kb = M.keybinds || {};
      const movingInput =
        G.keys.has(kb.forward || 'KeyW') || G.keys.has('ArrowUp') ||
        G.keys.has(kb.back || 'KeyS') || G.keys.has('ArrowDown') ||
        G.keys.has(kb.left || 'KeyA') || G.keys.has('ArrowLeft') ||
        G.keys.has(kb.right || 'KeyD') || G.keys.has('ArrowRight') ||
        Math.hypot(G.joyX || 0, G.joyY || 0) > 0.1;

      const horizSpd = Math.hypot(G.vx, G.vz);
      if (movingInput) {
        const rate = 0.56 + Math.min(0.28, horizSpd * 0.025);
        state.garlandBal = Math.min(1, state.garlandBal + rate * dt);
      } else {
        state.garlandBal = Math.max(0, state.garlandBal - 0.88 * dt);
      }

      balEl.classList.remove('hidden');
      balFill.style.width = Math.round(state.garlandBal * 100) + '%';
      balEl.classList.toggle('warn', state.garlandBal > 0.65);
      balTxt.textContent = state.garlandBal > 0.65
        ? '⚠️ STOP WALKING! Losing balance!'
        : (movingInput ? '🎄 Sliding on garland — STOP to steady!' : '✅ Steadying balance...');

      const pm = M.playerMesh && M.playerMesh();
      if (pm && state.garlandBal > 0.25) {
        pm.rotation.z = Math.sin(time * 16) * (state.garlandBal - 0.25) * 0.55;
      }

      if (state.garlandBal >= 1) {
        state.garlandBal = 0;
        state.garlandFallLock = 1.6;
        const side = (Math.random() < 0.5 ? -1 : 1);
        G.x += side * 1.45;
        G.vx = side * 6.5;
        G.vy = 2.8;
        G.onGround = false;
        G.groundPlat = null;
        balEl.classList.add('hidden');
        sfx('crumble');
        burst(G.x, G.y + 0.6, G.z, 0xffd54f, 14, 5);
        toast('🎄 Lost balance on the garland! Stop walking to steady!');
      }
    } else {
      if (state.garlandBal > 0) state.garlandBal = Math.max(0, state.garlandBal - 1.2 * dt);
      balEl.classList.add('hidden');
      const pm = M.playerMesh && M.playerMesh();
      if (pm && Math.abs(pm.rotation.z) > 0.001 && !pm.userData._nyFallPosed) pm.rotation.z *= 0.8;
    }
  }

  function prune(minStage) {
    state.climbs = state.climbs.filter(c => c.stage >= minStage);
    state.chests = state.chests.filter(c => c.stage >= minStage);
    state.snowmen = state.snowmen.filter(s => s.stage >= minStage);
  }

  function clearWorld() {
    state.climbs = [];
    state.chests = [];
    state.snowmen = [];
    state.garlandBal = 0;
    if (boss.active) exitBossFight();
  }

  function onCharacterChanged() { setTimeout(applySantaHat, 20); if (immortal && immortal.onCharacterChanged) immortal.onCharacterChanged(); }
  setTimeout(applySantaHat, 120);

  try {
    const sp = new URLSearchParams(location.search);
    if (sp.get('pkboss') === '1') {
      const iv = setInterval(() => {
        if (G.state === 'playing') { clearInterval(iv); startBossFight(false); }
      }, 250);
    }
  } catch (e) {}

  const api = {
    state, boss, winterSkins, WINTER_SKIN_DEFS, winterTrailStats, animateVineTail,
    get inBossArena() { return state.inBossArena; },
    extendStage, decorateCheckpoint, beforePhysics, update, updateCamera, prune, clearWorld,
    onPlayerAbility, onCharacterChanged,
    startBoss: () => startBossFight(true),
    exitBoss: exitBossFight,
    retryPhase: retryCurrentPhase,
    crashPlayer,
    damageBoss,
    beginPhase2: () => beginPhase2(true),
    finishVictory: () => finishBossVictory(true),
    switchLane, triggerChaseJump, triggerChaseSlide,
    unlockSantaHat, toggleSantaHat,
    spawnTrackRow, validateRowBeatable, chaseDifficulty, spawnBossSnowball, spawnMiniSnowman, triggerSnowmanStomp,
    spawnOrnamentBombs, spawnGarlandLash, spawnStarLaser, spawnThrownGift
  };
  window.__mspParkour2 = api;
  return api;
}
