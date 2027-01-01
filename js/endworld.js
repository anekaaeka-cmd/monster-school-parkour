// 🟣 THE END for Monster School Infinite Parkour (js/endworld.js)
// - End portal near Monster School (12 end-portal-frame blocks with eyes of ender, starry surface).
//   Stepping in takes you to The End. The TP menu and the room arena picker also go there.
// - The End: black starry void sky, pale yellow end-stone island, obsidian pillars with end crystals
//   (some in iron cages), wandering Endermen, the Ender Dragon boss, exit portal + dragon egg after the win.
// - Falling into the void puts you back on the island (no Wasted).
// - Damage rules follow the Mars boss: everyone has HP; Wither Skeleton & Herobrine have 150 HP and
//   never get WASTED; other characters get WASTED after 2 hits.
// - Co-op: the host in The End is authoritative for dragon HP, crystals and win; packets 'end'.
import * as THREE from '../vendor/three.module.js';

const ISLAND_R = 34;
const VOID_Y = -14;
const PILLAR_RING = 21;
const DRAGON_MAX_HP = 200;
const BASE_HP = 100, HERO_HP = 150;
const DEBUG = (() => { try { return new URLSearchParams(location.search).get('enddebug') === '1'; } catch (e) { return false; } })();

export function createEndWorld(M, Coop, ctx) {
  const { G, scene, camera, W, playerRoot } = M;
  const box = new THREE.BoxGeometry(1, 1, 1);
  const mats = new Map();
  function mat(color, opts = {}) {
    const key = color + '|' + (opts.emissive || 0) + '|' + (opts.opacity == null ? 1 : opts.opacity);
    if (!mats.has(key)) mats.set(key, new THREE.MeshLambertMaterial({ color, emissive: opts.emissive || 0x000000, transparent: opts.opacity != null, opacity: opts.opacity == null ? 1 : opts.opacity }));
    return mats.get(key);
  }
  function cube(parent, x, y, z, sx, sy, sz, color, opts) {
    const m = new THREE.Mesh(box, mat(color, opts));
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  function solid(x, top, z, sx, sy, sz) { const p = { x, y: top, z, sx, sy, sz, type: 'solid', endWorld: true }; W.platforms.push(p); return p; }
  const toast = (t) => { try { M.toast && M.toast(t); } catch (e) {} };
  const sfx = (n) => { try { M.AudioSys && M.AudioSys.sfx && M.AudioSys.sfx(n); } catch (e) {} };
  const inRoom = () => !!(Coop && Coop.active);
  const isHost = () => !inRoom() || !!Coop.isHost;
  const myChar = () => { const p = M.playerMesh && M.playerMesh(); return (p && p.userData && p.userData.name) || ''; };
  const durable = () => { const c = myChar(); return c === 'Wither Skeleton' || c === 'Herobrine'; };

  const S = {
    built: false, group: null, sky: null, stars: null,
    pillars: [], crystals: [], endermen: [], clouds: [], shots: [],
    dragon: null, exit: null, egg: null,
    won: false, php: BASE_HP, pmax: BASE_HP, hits: 0, hurtCd: 0,
    portalGroup: null, portalBuiltFor: null, portalCd: 0,
    syncT: 0, hudT: 0, attackCd: 0, t: 0,
    spawn: { x: 0, y: 1.2, z: 26 }
  };

  /* ======================= UI ======================= */
  const style = document.createElement('style');
  style.textContent = [
    '#endHud{position:fixed;z-index:23;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 86px);width:min(220px,32vw);display:none;flex-direction:column;gap:3px;pointer-events:none;font-weight:900;color:#fff;text-shadow:1px 1px 0 #000}',
    '#endHud .eh-title{font-size:13px;text-align:center;color:#e3b8ff}',
    '#endHud .eh-bar{height:14px;border:2px solid #111;border-radius:8px;background:#1a0a24;overflow:hidden}',
    '#endHud .eh-fill{height:100%;width:100%;background:linear-gradient(180deg,#d27bff,#8a2bd6);transition:width .2s}',
    '#endHud .eh-sub{font-size:11px;text-align:center}',
    '#endHud .eh-php{height:9px;border:2px solid #111;border-radius:6px;background:#2a0a0a;overflow:hidden;width:60%;align-self:center}',
    '#endHud .eh-pfill{height:100%;background:linear-gradient(180deg,#ff7a7a,#d62828)}',
    '#endAttack{position:fixed;z-index:26;display:none;align-items:center;justify-content:center;flex-direction:column;width:70px;height:62px;border-radius:16px;border:3px solid #111;background:linear-gradient(180deg,#c58cff,#6d28c9);color:#fff;font-weight:900;font-size:12px;box-shadow:0 4px 0 #111;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-user-select:none;text-shadow:1px 1px 0 #000}',
    '#endAttack span{font-size:22px;line-height:1}',
    '#endAttack{right:calc(env(safe-area-inset-right) + 150px);bottom:calc(env(safe-area-inset-bottom) + 118px)}',
    'body.end-touch #endAttack{right:calc(env(safe-area-inset-right) + 150px);bottom:calc(env(safe-area-inset-bottom) + 118px)}',
    '@media (orientation:portrait){#endAttack{right:calc(env(safe-area-inset-right) + 14px);bottom:calc(env(safe-area-inset-bottom) + 236px);width:64px;height:56px}#endHud{top:calc(env(safe-area-inset-top) + 196px);width:78vw}}',
    '#endBanner{position:fixed;z-index:40;left:50%;top:34%;transform:translate(-50%,-50%);display:none;padding:14px 22px;border-radius:16px;border:4px solid #111;background:linear-gradient(180deg,#3b1260,#1a0630);color:#ffe680;font-weight:900;font-size:clamp(18px,4vw,34px);text-align:center;box-shadow:0 0 30px rgba(190,90,255,.8);text-shadow:2px 2px 0 #000}',
    '#endDebug{position:fixed;z-index:60;left:8px;bottom:120px;display:none;flex-direction:column;gap:4px}',
    '#endDebug button{font-size:11px;padding:4px 6px}'
  ].join('\n');
  document.head.appendChild(style);
  const hud = document.createElement('div');
  hud.id = 'endHud';
  hud.innerHTML = '<div class="eh-title">🐉 ENDER DRAGON</div><div class="eh-bar"><div class="eh-fill" id="endDragonFill"></div></div><div class="eh-sub" id="endCrystalTxt">💎 Crystals: 0</div><div class="eh-php"><div class="eh-pfill" id="endPhpFill"></div></div><div class="eh-sub" id="endPhpTxt"></div>';
  document.body.appendChild(hud);
  const atk = document.createElement('button');
  atk.id = 'endAttack'; atk.type = 'button'; atk.innerHTML = '<span>⚔️</span>ATTACK';
  document.body.appendChild(atk);
  atk.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); attack(); });
  const banner = document.createElement('div');
  banner.id = 'endBanner';
  document.body.appendChild(banner);
  let bannerTimer = null;
  function showBanner(text, sec = 4) {
    banner.innerHTML = text; banner.style.display = 'block';
    clearTimeout(bannerTimer); bannerTimer = setTimeout(() => { banner.style.display = 'none'; }, sec * 1000);
  }
  const dbg = document.createElement('div');
  dbg.id = 'endDebug';
  if (DEBUG) {
    dbg.style.display = 'flex';
    dbg.innerHTML = '<button data-d="crystals">dbg: break crystals</button><button data-d="dragon">dbg: dragon 1 hp</button><button data-d="perch">dbg: perch</button>';
    dbg.addEventListener('click', (e) => {
      const d = e.target && e.target.dataset && e.target.dataset.d;
      if (!S.built) return;
      if (d === 'crystals') S.crystals.forEach(c => { if (c.alive) breakCrystal(c, true); });
      if (d === 'dragon' && S.dragon) { S.dragon.hp = Math.min(S.dragon.hp, 1); }
      if (d === 'perch' && S.dragon) startPerch();
    });
    document.body.appendChild(dbg);
  }

  /* ======================= overworld portal ======================= */
  // Placed on the school side of the connector road to the village.
  const PORTAL = { x: 11, z: 15.5 };
  function buildOverworldPortal(group) {
    if (!group) return;
    const g = new THREE.Group();
    g.name = 'endPortal';
    const frameCol = 0x2d4a3e, eyeCol = 0x7dffb0;
    const spots = [];
    for (let i = -1; i <= 1; i++) { spots.push([i, -2]); spots.push([i, 2]); }
    for (let i = -1; i <= 1; i++) { spots.push([-2, i]); spots.push([2, i]); }
    cube(g, 0, 0.1, 0, 5.2, 0.2, 5.2, 0x1d332b);
    for (const [sx, sz] of spots) {
      cube(g, sx, 0.55, sz, 0.95, 0.7, 0.95, frameCol);
      cube(g, sx, 0.98, sz, 0.42, 0.18, 0.42, eyeCol, { emissive: 0x2fbf70 });
    }
    const surf = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.0), new THREE.MeshBasicMaterial({ color: 0x0a0414 }));
    surf.rotation.x = -Math.PI / 2; surf.position.y = 0.24; g.add(surf);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xd8b4ff });
    for (let i = 0; i < 26; i++) {
      const s = new THREE.Mesh(box, i % 3 ? starMat : new THREE.MeshBasicMaterial({ color: 0xffffff }));
      s.scale.set(0.07, 0.02, 0.07);
      s.position.set(((i * 37) % 28) / 10 - 1.4, 0.26, ((i * 53) % 28) / 10 - 1.4);
      g.add(s);
    }
    // little sign
    cube(g, 0, 1.2, -3.1, 0.18, 2.2, 0.18, 0x5a3a1a);
    cube(g, 0, 2.3, -3.1, 2.6, 0.8, 0.12, 0x2a0f3d);
    g.position.set(PORTAL.x, 0, PORTAL.z);
    group.add(g);
    S.portalGroup = g;
    solid(PORTAL.x, 0.2, PORTAL.z, 5.2, 0.2, 5.2);
  }

  /* ======================= The End ======================= */
  function buildSky(group) {
    const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 16, 12), new THREE.MeshBasicMaterial({ color: 0x05030a, side: THREE.BackSide, fog: false }));
    group.add(sky); S.sky = sky;
    const n = 700, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u);
      pos[i * 3] = Math.cos(a) * r * 380; pos[i * 3 + 1] = u * 380; pos[i * 3 + 2] = Math.sin(a) * r * 380;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const stars = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xe8dcff, size: 2.2, sizeAttenuation: false, fog: false }));
    group.add(stars); S.stars = stars;
  }

  function buildIsland(group) {
    // uneven end-stone surface: grid of columns with varying top heights
    const cell = 3;
    const cols = [0xe8e4a6, 0xdedb98, 0xf0ecb4, 0xd6d391];
    let k = 0;
    for (let x = -ISLAND_R; x <= ISLAND_R; x += cell) {
      for (let z = -ISLAND_R; z <= ISLAND_R; z += cell) {
        const d = Math.hypot(x, z);
        const edge = ISLAND_R - d;
        if (edge < -1) continue;
        if (edge < 4 && ((Math.abs(x * 7 + z * 3) | 0) % 5 === 0)) continue; // ragged edge
        const bump = (Math.sin(x * 0.37) + Math.cos(z * 0.41) + Math.sin((x + z) * 0.23)) * 0.22;
        const top = Math.max(0.4, 1.0 + bump - (edge < 3 ? 0.3 : 0));
        const depth = 4 + Math.max(0, 10 - d * 0.25) + ((k * 7) % 3);
        cube(group, x, top - depth / 2, z, cell, depth, cell, cols[k % cols.length]);
        solid(x, top, z, cell, depth, cell);
        k++;
      }
    }
  }

  function buildPillars(group) {
    S.pillars = []; S.crystals = [];
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.3;
      const x = Math.cos(a) * PILLAR_RING, z = Math.sin(a) * PILLAR_RING;
      const h = 9 + ((i * 5) % 4) * 2.5;
      const w = 3;
      cube(group, x, h / 2 + 0.8, z, w, h, w, 0x2a1848);
      cube(group, x, h / 2 + 0.8, z, w + 0.08, h, 0.35, 0x4a2a78);
      cube(group, x, h / 2 + 0.8, z, w + 0.05, h, w * 0.3, 0x1d1628);
      solid(x, h + 0.8, z, w, h, w);
      const cy = h + 0.8 + 1.4;
      const caged = i % 3 === 1;
      const cr = new THREE.Group();
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.35, 0), new THREE.MeshLambertMaterial({ color: 0xf08cff, emissive: 0xb030d0 }));
      cr.add(core);
      const inner = cube(cr, 0, 0, 0, 1.0, 1.0, 1.0, 0xffffff, { emissive: 0xffffff });
      cr.position.set(x, cy, z);
      group.add(cr);
      const base = cube(group, x, h + 0.8 + 0.2, z, 1.6, 0.4, 1.6, 0x2a2035);
      let cage = null;
      if (caged) {
        cage = new THREE.Group();
        const bar = 0x9a9a9a;
        for (const [bx, bz] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) cube(cage, bx, 0, bz, 0.18, 3.2, 0.18, bar);
        for (const yy of [-1.5, 1.5]) { cube(cage, 0, yy, -1.3, 2.8, 0.18, 0.18, bar); cube(cage, 0, yy, 1.3, 2.8, 0.18, 0.18, bar); cube(cage, -1.3, yy, 0, 0.18, 0.18, 2.8, bar); cube(cage, 1.3, yy, 0, 0.18, 0.18, 2.8, bar); }
        cage.position.set(x, cy, z);
        group.add(cage);
      }
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1, 4), new THREE.MeshBasicMaterial({ color: 0xf0a0ff, transparent: true, opacity: 0.55 }));
      beam.visible = false;
      group.add(beam);
      S.pillars.push({ x, z, h });
      S.crystals.push({ i, x, y: cy, z, alive: true, caged, group: cr, cage, beam, base });
    }
  }

  function buildFountain(group, exit) {
    const g = new THREE.Group();
    const c = 0x2b2b2b;
    cube(g, 0, 1.3, 0, 3, 1, 3, c);
    for (const [x, z] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) cube(g, x, 1.6, z, 1, 1.6, 1, c);
    if (exit) {
      const surf = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ color: 0x050208 }));
      surf.rotation.x = -Math.PI / 2; surf.position.y = 1.82; g.add(surf);
      for (let i = 0; i < 14; i++) { const s = cube(g, ((i * 7) % 10) / 4 - 1.2, 1.84, ((i * 3) % 10) / 4 - 1.2, 0.08, 0.02, 0.08, 0xffffff, { emissive: 0xffffff }); }
    }
    group.add(g);
    return g;
  }

  let dragonGlow = null;
  function makeDragon() {
    const g = new THREE.Group();
    const black = 0x2a2038, dark = 0x3a2c4c, purple = 0xd060ff;
    cube(g, 0, 0, 0, 3.2, 2.2, 6.5, black);
    cube(g, 0, 0.9, -4.6, 1.2, 1.2, 3.2, black); // neck
    const head = new THREE.Group();
    cube(head, 0, 0, 0, 2.2, 1.6, 2.6, black);
    cube(head, 0, -0.35, 1.9, 1.6, 0.8, 1.6, dark); // snout
    cube(head, -0.6, 0.35, 1.25, 0.45, 0.35, 0.12, purple, { emissive: purple });
    cube(head, 0.6, 0.35, 1.25, 0.45, 0.35, 0.12, purple, { emissive: purple });
    cube(head, -0.6, 1.0, -0.6, 0.35, 0.7, 0.35, 0x555555);
    cube(head, 0.6, 1.0, -0.6, 0.35, 0.7, 0.35, 0x555555);
    head.position.set(0, 1.4, -6.6);
    g.add(head);
    for (let i = 0; i < 6; i++) cube(g, 0, 0.2 - i * 0.05, 4 + i * 1.3, 1.4 - i * 0.18, 1.2 - i * 0.15, 1.3, black);
    const wings = [];
    for (const side of [-1, 1]) {
      const w = new THREE.Group();
      cube(w, side * 3.2, 0, 0.3, 5.2, 0.25, 3.6, 0x5a3a78);
      cube(w, side * 7.2, 0, 0.6, 3.2, 0.2, 2.6, 0x4a2e66);
      cube(w, side * 3.5, 0.1, -1.5, 6.5, 0.3, 0.35, 0x3a3044);
      w.position.set(side * 1.4, 0.9, 0);
      g.add(w); wings.push(w);
    }
    for (const [x, z] of [[-1.2, 1.8], [1.2, 1.8], [-1.2, -1.8], [1.2, -1.8]]) cube(g, x, -1.6, z, 0.7, 1.2, 0.7, dark);
    // Visibility in the dark End: keep the dark body, with a purple glow along the block edges.
    // All boxes share a few materials and need no extra outline meshes.
    if (!dragonGlow) {
      const eye = new THREE.MeshLambertMaterial({ color: 0xff5cf5, emissive: 0xff35e8, emissiveIntensity: 1.6 });
      const c = document.createElement('canvas');
      c.width = c.height = 32;
      const x = c.getContext('2d');
      const grad = x.createRadialGradient(16, 16, 0, 16, 16, 16);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.35, 'rgba(255,255,255,0.55)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = grad; x.fillRect(0, 0, 32, 32);
      dragonGlow = { materials: new Map(), eye, texture: new THREE.CanvasTexture(c) };
    }
    const bodyParts = [];
    g.traverse((o) => { if (o.isMesh) bodyParts.push(o); });
    for (const o of bodyParts) {
      const base = o.material;
      if (base.color.getHex() === purple) { o.material = dragonGlow.eye; continue; }
      if (!dragonGlow.materials.has(base)) {
        const m = base.clone();
        const isWing = base.color.getHex() === 0x5a3a78 || base.color.getHex() === 0x4a2e66;
        m.emissive.setHex(isWing ? 0x2c1248 : 0x180b2b);
        m.onBeforeCompile = (shader) => {
          shader.vertexShader = 'varying vec3 vDragonLocal;\n' + shader.vertexShader.replace(
            '#include <begin_vertex>', '#include <begin_vertex>\n vDragonLocal = position;');
          shader.fragmentShader = 'varying vec3 vDragonLocal;\n' + shader.fragmentShader.replace(
            '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' +
            ' vec3 dgE = 0.5 - abs(vDragonLocal);\n' +
            ' float dgMid = max(min(dgE.x, dgE.y), min(max(dgE.x, dgE.y), dgE.z));\n' +
            ' float dgEdge = 1.0 - smoothstep(0.025, 0.115, dgMid);\n' +
            ' totalEmissiveRadiance += vec3(0.30, 0.075, 0.62) * dgEdge * ' + (isWing ? '1.25' : '0.85') + ';\n');
        };
        m.customProgramCacheKey = () => isWing ? 'dragon-glow-wing' : 'dragon-glow-body';
        dragonGlow.materials.set(base, m);
      }
      o.material = dragonGlow.materials.get(base);
    }
    // Turn the face outward: originally the snout and eyes were hidden inside the neck.
    // Side eyes remain visible when the dragon is seen from the side.
    for (const side of [-1, 1]) {
      const sideEye = new THREE.Mesh(box, dragonGlow.eye);
      sideEye.scale.set(0.08, 0.38, 0.7);
      sideEye.position.set(side * 1.12, 0.32, 0.8);
      head.add(sideEye);
    }
    head.rotation.y = Math.PI;
    const eyeLight = new THREE.PointLight(0xe060ff, 22, 22, 1.5);
    eyeLight.position.set(0, 0.4, 2.4);
    head.add(eyeLight);
    g.scale.setScalar(1.25);
    g.userData.wings = wings;
    g.userData.head = head;
    return g;
  }

  // A small fixed pool of soft particles left behind by the wing tips (one draw call).
  function buildDragonTrail(group, d) {
    const n = 28;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const material = new THREE.PointsMaterial({
      size: 1.35, map: dragonGlow.texture, vertexColors: true,
      transparent: true, opacity: 0.85, depthWrite: false,
      blending: THREE.AdditiveBlending, fog: false
    });
    const points = new THREE.Points(geo, material);
    points.name = 'dragonWingTrail';
    points.frustumCulled = false;
    group.add(points);
    d.mesh.userData.trail = {
      points, life: new Float32Array(n), next: 0, timer: 0,
      tmp: new THREE.Vector3(), light: null
    };
    d.mesh.traverse((o) => { if (o.isPointLight) d.mesh.userData.trail.light = o; });
  }

  function updateDragonTrail(dt) {
    const d = S.dragon;
    const tr = d && d.mesh.userData.trail;
    if (!tr) return;
    if (d.dead) { tr.points.visible = false; tr.light.intensity = 0; return; }
    const geo = tr.points.geometry;
    const pos = geo.attributes.position.array;
    const col = geo.attributes.color.array;
    for (let i = 0; i < tr.life.length; i++) {
      tr.life[i] = Math.max(0, tr.life[i] - dt);
      const f = tr.life[i] / 1.6;
      pos[i * 3 + 1] += dt * 0.35 * (f > 0 ? 1 : 0);
      col[i * 3] = 0.65 * f;
      col[i * 3 + 1] = 0.28 * f;
      col[i * 3 + 2] = 1.0 * f;
    }
    tr.timer -= dt;
    if (tr.timer <= 0) {
      tr.timer = 0.12;
      S.group.updateMatrixWorld(true);
      d.mesh.updateMatrixWorld(true);
      for (let j = 0; j < 2; j++) {
        const i = tr.next;
        tr.next = (tr.next + 1) % tr.life.length;
        tr.tmp.set((j === 0 ? -1 : 1) * (8.5 - Math.random() * 2), 0, 1.5);
        d.mesh.userData.wings[j].localToWorld(tr.tmp);
        S.group.worldToLocal(tr.tmp);
        pos[i * 3] = tr.tmp.x; pos[i * 3 + 1] = tr.tmp.y; pos[i * 3 + 2] = tr.tmp.z;
        tr.life[i] = 1.6;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  }

  function makeEnderman() {
    let m = null;
    try { m = M.makeCharacter && M.makeCharacter('Enderman'); } catch (e) { m = null; }
    if (!m) {
      m = new THREE.Group();
      cube(m, 0, 2.6, 0, 0.6, 0.6, 0.6, 0x261d34);
      cube(m, 0, 1.7, 0, 0.7, 1.2, 0.4, 0x261d34);
    }
    // Brighten dark Enderman materials slightly so they stand out in The End void
    m.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const cloned = mats.map((mt) => {
        const c = mt.clone();
        if (c.emissive) c.emissive.setHex(0x1f1630);
        if (c.color && c.color.getHex() < 0x222222) c.color.offsetHSL(0, 0, 0.09);
        return c;
      });
      o.material = Array.isArray(o.material) ? cloned : cloned[0];
    });
    // Add unmistakable glowing purple Enderman eyes on the head
    const head = (m.userData && m.userData.parts && m.userData.parts.head) || null;
    const eyeHost = head || m;
    const eyeY = head ? 0.02 : 2.62;
    const eyeZ = head ? 0.295 : 0.315;
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xf065ff });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x9b24e0 });
    for (const sx of [-0.145, 0.145]) {
      const eOuter = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.075, 0.03), eyeMat);
      eOuter.position.set(sx, eyeY, eyeZ);
      eyeHost.add(eOuter);
      const eMid = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.075, 0.036), pupilMat);
      eMid.position.set(sx, eyeY, eyeZ + 0.004);
      eyeHost.add(eMid);
    }
    return m;
  }

  function build(group) {
    S.group = group;
    S.built = true;
    S.won = false;
    buildSky(group);
    buildIsland(group);
    buildPillars(group);
    S.fountain = buildFountain(group, false);
    S.dragon = { mesh: makeDragon(), hp: DRAGON_MAX_HP, max: DRAGON_MAX_HP, mode: 'circle', a: 0, t: 0, perchT: 0, shootT: 3, target: null, flash: 0, dead: false, x: 0, y: 20, z: -30 };
    group.add(S.dragon.mesh);
    buildDragonTrail(group, S.dragon);
    S.dragon.mesh.position.set(S.dragon.x, S.dragon.y, S.dragon.z);
    S.endermen = [];
    for (let i = 0; i < 6; i++) {
      const m = makeEnderman();
      const a = Math.random() * Math.PI * 2, r = 8 + Math.random() * 18;
      const e = { mesh: m, x: Math.cos(a) * r, z: Math.sin(a) * r, tx: 0, tz: 0, angry: 0, hitCd: 0, tpCd: 0, lookT: 0, yaw: 0 };
      e.tx = e.x; e.tz = e.z;
      m.position.set(e.x, groundY(e.x, e.z), e.z);
      group.add(m);
      S.endermen.push(e);
    }
    S.clouds = []; S.shots = [];
    S.exit = null; S.egg = null;
    S.pmax = durable() ? HERO_HP : BASE_HP; S.php = S.pmax; S.hits = 0;
    G.x = S.spawn.x; G.y = groundY(S.spawn.x, S.spawn.z) + 0.1; G.z = S.spawn.z; G.facing = Math.PI;
    G.cp = { x: G.x, y: G.y, z: G.z };
    scene.background = new THREE.Color(0x05030a);
    if (scene.fog) { scene.fog.color.setHex(0x0a0614); scene.fog.near = 60; scene.fog.far = 220; }
    if (inRoom() && !isHost()) send({ act: 'req' });
    updateHud(true);
  }

  function unmount() {
    if (!S.built) return;
    S.built = false;
    hud.style.display = 'none';
    atk.style.display = 'none';
    banner.style.display = 'none';
    const trail = S.dragon && S.dragon.mesh.userData.trail;
    if (trail) {
      if (trail.points.parent) trail.points.parent.remove(trail.points);
      trail.points.geometry.dispose();
      trail.points.material.dispose();
    }
    S.group = null; S.dragon = null; S.crystals = []; S.endermen = []; S.clouds = []; S.shots = [];
  }

  function groundY(x, z) {
    let best = -999;
    for (const p of W.platforms) {
      if (!p.endWorld) continue;
      if (Math.abs(x - p.x) <= p.sx / 2 && Math.abs(z - p.z) <= p.sz / 2 && p.y > best) best = p.y;
    }
    return best < -900 ? 1 : best;
  }

  /* ======================= networking ======================= */
  function send(o) {
    if (!inRoom() || !Coop.send) return;
    o.t = 'end'; o.id = Coop.id;
    try { o.eid = Coop.newEid(); } catch (e) {}
    Coop.send(o);
  }
  function crystalBits() { return S.crystals.map(c => c.alive ? 1 : 0).join(''); }
  function syncState() {
    if (!S.built || !S.dragon) return;
    send({ act: 'state', hp: Math.round(S.dragon.hp), cr: crystalBits(), won: S.won ? 1 : 0, mode: S.dragon.mode });
  }
  function onPacket(m) {
    if (!m || !m.act) return;
    const r = Coop.remotes && Coop.remotes.get(m.id);
    if (r && Coop.sameArena && !Coop.sameArena(r)) return;
    if (m.act === 'req') { if (isHost() && S.built) syncState(); return; }
    if (!S.built) return;
    if (m.act === 'state') {
      if (isHost() || !S.dragon) return;
      S.dragon.hp = Math.min(S.dragon.hp, +m.hp || 0) < 0 ? 0 : Math.min(S.dragon.max, +m.hp);
      if (typeof m.cr === 'string') S.crystals.forEach((c, i) => { if (m.cr[i] === '0' && c.alive) breakCrystal(c, false); });
      if (m.won && !S.won) victory(false);
      return;
    }
    if (m.act === 'hit') { // damage request to host
      if (!isHost()) return;
      if (m.kind === 'crystal') { const c = S.crystals[m.i | 0]; if (c && c.alive) breakCrystal(c, true); }
      else if (m.kind === 'dragon') damageDragon(+m.dmg || 0, true);
      return;
    }
    if (m.act === 'broke') { const c = S.crystals[m.i | 0]; if (c && c.alive) breakCrystal(c, false); return; }
    if (m.act === 'win') { if (!S.won) victory(false); return; }
  }
  if (Coop && Coop.onPacketType) Coop.onPacketType('end', onPacket);

  /* ======================= combat ======================= */
  function crystalsLeft() { return S.crystals.filter(c => c.alive).length; }
  function breakCrystal(c, authority) {
    if (!c.alive) return;
    if (authority && !isHost()) { send({ act: 'hit', kind: 'crystal', i: c.i }); toast('💎 Crystal hit!'); return; }
    c.alive = false;
    c.group.visible = false;
    if (c.cage) c.cage.visible = false;
    burst(c.x, c.y, c.z, 0xf0a0ff, 26);
    sfx('boom');
    toast('💎 End crystal destroyed! ' + crystalsLeft() + ' left');
    if (authority && isHost()) send({ act: 'broke', i: c.i });
    updateHud(true);
  }
  function damageDragon(dmg, authority) {
    const d = S.dragon;
    if (!d || d.dead) return;
    if (!authority && !isHost()) { send({ act: 'hit', kind: 'dragon', dmg }); return; }
    if (crystalsLeft() > 0) {
      d.hp = Math.min(d.max, d.hp); // crystals protect: still allow damage but heal later
    }
    d.hp = Math.max(0, d.hp - dmg);
    d.flash = 0.2;
    burst(d.x, d.y, d.z, 0xfff36a, 10);
    sfx('hit');
    if (isHost()) syncState();
    if (d.hp <= 0) { victory(true); }
    updateHud(true);
  }
  function burst(x, y, z, color, n) { try { M.spawnBurst && M.spawnBurst(x, y, z, color, n, 6); } catch (e) {} }

  function attack() {
    if (!S.built || G.state !== 'playing') return;
    const now = performance.now();
    if (now - S.attackCd < 450) return;
    S.attackCd = now;
    // nearest crystal reachable (close, or on top of its pillar)
    let best = null, bd = 4.2;
    for (const c of S.crystals) {
      if (!c.alive) continue;
      const d = Math.hypot(G.x - c.x, G.z - c.z);
      if (d < bd && (Math.abs(G.y - c.y) < 4.5 || G.y < c.y)) { bd = d; best = c; }
    }
    if (best) {
      if (best.caged && G.y < best.y - 2.2) { toast('🔒 This crystal is in an iron cage! Climb up or shoot it'); return; }
      breakCrystal(best, true); swing(); return;
    }
    const d = S.dragon;
    if (d && !d.dead) {
      const dd = Math.hypot(G.x - d.x, G.z - d.z);
      if (dd < 9 && Math.abs(G.y + 1 - d.y) < 6) {
        if (crystalsLeft() > 0) toast('💎 The crystals heal the dragon! Break them first');
        damageDragon(crystalsLeft() > 0 ? 3 : 12, false); swing(); return;
      }
    }
    // enderman nearby
    for (const e of S.endermen) {
      if (Math.hypot(G.x - e.x, G.z - e.z) < 3) { scareEnderman(e); swing(); return; }
    }
    swing();
  }
  function swing() {
    const p = M.playerMesh && M.playerMesh();
    const arms = p && p.userData && p.userData.parts && p.userData.parts.arms;
    if (arms && arms[0]) { arms[0].rotation.x = -1.8; setTimeout(() => { if (arms[0]) arms[0].rotation.x = 0; }, 220); }
    sfx('click');
  }
  function scareEnderman(e) {
    burst(e.mesh.position.x, e.mesh.position.y + 1.5, e.mesh.position.z, 0xc080ff, 14);
    const a = Math.random() * Math.PI * 2;
    e.x = Math.max(-28, Math.min(28, e.x + Math.cos(a) * 14));
    e.z = Math.max(-28, Math.min(28, e.z + Math.sin(a) * 14));
    e.angry = 0; e.tx = e.x; e.tz = e.z;
    sfx('teleport');
  }

  function hurtPlayer(dmg, fromX, fromZ, label) {
    if (S.hurtCd > 0 || G.state !== 'playing') return;
    if (window.__mspImmortal && window.__mspImmortal.active) return;
    S.hurtCd = 1.0;
    const hero = durable();
    S.php = Math.max(0, S.php - (hero ? dmg * 0.75 : dmg));
    const dx = G.x - fromX, dz = G.z - fromZ, l = Math.hypot(dx, dz) || 1;
    G.vx = dx / l * 9; G.vz = dz / l * 9; G.vy = 5;
    G.shake = 0.3;
    sfx('hit');
    if (!hero) {
      S.hits++;
      if (S.hits >= 2 || S.php <= 0) {
        S.hits = 0; S.php = S.pmax;
        try { M.triggerWasted && M.triggerWasted('hit'); } catch (e) {}
        respawnIsland();
        return;
      }
    } else if (S.php <= 0) {
      S.php = S.pmax;
      toast('💪 ' + myChar() + ' is tough! Back to the island');
      respawnIsland();
      return;
    }
    toast(label || '💜 Ouch!');
    updateHud(true);
  }
  function respawnIsland() {
    G.x = S.spawn.x; G.z = S.spawn.z; G.y = groundY(S.spawn.x, S.spawn.z) + 0.2;
    G.vx = G.vy = G.vz = 0;
    G.invulnTimer = Math.max(G.invulnTimer || 0, 2);
  }

  /* ======================= dragon ======================= */
  function startPerch() { const d = S.dragon; d.mode = 'perch'; d.t = 0; }
  function updateDragon(dt) {
    const d = S.dragon;
    if (!d || d.dead) return;
    d.t += dt;
    const mesh = d.mesh;
    const wings = mesh.userData.wings;
    const flap = Math.sin(S.t * 7) * 0.55;
    wings[0].rotation.z = flap; wings[1].rotation.z = -flap;
    if (d.flash > 0) d.flash -= dt;
    if (d.mode === 'circle') {
      d.a += dt * 0.35;
      const r = 30;
      d.x = Math.cos(d.a) * r; d.z = Math.sin(d.a) * r;
      d.y = 17 + Math.sin(S.t * 0.8) * 2;
      mesh.rotation.y = -d.a;
      if (d.t > 9) { d.mode = 'swoop'; d.t = 0; d.target = { x: G.x, z: G.z }; }
    } else if (d.mode === 'swoop') {
      const tx = d.target.x, tz = d.target.z;
      const dx = tx - d.x, dz = tz - d.z, dist = Math.hypot(dx, dz);
      const sp = 16;
      if (dist > 1) { d.x += dx / dist * sp * dt; d.z += dz / dist * sp * dt; }
      const wantY = d.t < 2.2 ? 4.2 : 18;
      d.y += (wantY - d.y) * Math.min(1, dt * 1.6);
      mesh.rotation.y = Math.atan2(-dx, -dz) + Math.PI;
      if (d.t < 3 && Math.hypot(G.x - d.x, G.z - d.z) < 5 && Math.abs(G.y + 1 - d.y) < 4) hurtPlayer(14, d.x, d.z, '🐉 The dragon swooped you!');
      if (d.t > 2.2 && Math.random() < dt * 1.2) spawnBreath(d.x, d.y - 1, d.z);
      if (d.t > 5) {
        if (Math.random() < 0.45) startPerch(); else { d.mode = 'circle'; d.t = 0; d.a = Math.atan2(d.z, d.x); }
      }
    } else if (d.mode === 'perch') {
      const tx = 0, tz = 4.5, ty = 4.2;
      d.x += (tx - d.x) * Math.min(1, dt * 1.5);
      d.z += (tz - d.z) * Math.min(1, dt * 1.5);
      d.y += (ty - d.y) * Math.min(1, dt * 1.5);
      mesh.rotation.y = Math.atan2(-(G.x - d.x), -(G.z - d.z)) + Math.PI;
      wings[0].rotation.z = 0.15; wings[1].rotation.z = -0.15;
      if (d.t > 2 && Math.random() < dt * 0.8) spawnBreath(d.x, d.y - 0.5, d.z - 4);
      if (d.t > 8) { d.mode = 'circle'; d.t = 0; d.a = Math.atan2(d.z, d.x); }
    }
    mesh.position.set(d.x, d.y, d.z);
    updateDragonTrail(dt);
    // fireballs
    d.shootT -= dt;
    if (d.shootT <= 0 && d.mode !== 'perch') {
      d.shootT = 4 + Math.random() * 2;
      const fb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), new THREE.MeshBasicMaterial({ color: 0xc050ff }));
      fb.position.set(d.x, d.y - 0.5, d.z);
      S.group.add(fb);
      const dx = G.x - d.x, dy = G.y + 1 - d.y, dz = G.z - d.z, l = Math.hypot(dx, dy, dz) || 1;
      S.shots.push({ mesh: fb, vx: dx / l * 14, vy: dy / l * 14, vz: dz / l * 14, life: 5 });
    }
    // crystals heal dragon
    if (crystalsLeft() > 0 && d.hp < d.max) {
      d.hp = Math.min(d.max, d.hp + dt * 1.5 * crystalsLeft() / 2);
    }
    for (const c of S.crystals) {
      c.beam.visible = c.alive && d.hp < d.max;
      if (c.alive) {
        c.group.rotation.y += dt * 1.5;
        c.group.position.y = c.y + Math.sin(S.t * 2 + c.i) * 0.15;
        if (c.beam.visible) {
          const from = new THREE.Vector3(c.x, c.y, c.z), to = new THREE.Vector3(d.x, d.y, d.z);
          const mid = from.clone().add(to).multiplyScalar(0.5);
          c.beam.position.copy(mid);
          c.beam.scale.set(1, from.distanceTo(to), 1);
          c.beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
        }
      } else c.beam.visible = false;
    }
  }
  function spawnBreath(x, y, z) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1.8, 8, 6), new THREE.MeshBasicMaterial({ color: 0xb050ff, transparent: true, opacity: 0.45 }));
    m.position.set(x, Math.max(groundY(x, z) + 1, y - 2), z);
    S.group.add(m);
    S.clouds.push({ mesh: m, life: 5 });
  }

  /* ======================= endermen ======================= */
  function updateEndermen(dt) {
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);
    for (const e of S.endermen) {
      e.hitCd -= dt; e.tpCd -= dt;
      const dx = e.x - camera.position.x, dy = (e.mesh.position.y + 2.4) - camera.position.y, dz = e.z - camera.position.z;
      const dist = Math.hypot(G.x - e.x, G.z - e.z);
      const l = Math.hypot(dx, dy, dz) || 1;
      const looking = (dx * camDir.x + dy * camDir.y + dz * camDir.z) / l > 0.965;
      if (looking && dist < 14) e.lookT += dt; else e.lookT = Math.max(0, e.lookT - dt * 2);
      if (e.lookT > 0.35 && e.angry <= 0) { e.angry = 6; toast('😠 An Enderman saw you looking!'); }
      if (e.angry > 0) {
        e.angry -= dt;
        if (e.tpCd <= 0 && dist > 3) {
          e.tpCd = 1.6;
          burst(e.x, e.mesh.position.y + 1.5, e.z, 0xc080ff, 12);
          const a = Math.random() * Math.PI * 2;
          e.x = G.x + Math.cos(a) * 2.2; e.z = G.z + Math.sin(a) * 2.2;
          sfx('teleport');
        }
        const d2 = Math.hypot(G.x - e.x, G.z - e.z);
        if (d2 > 2.6) { e.x += (G.x - e.x) / d2 * 4.5 * dt; e.z += (G.z - e.z) / d2 * 4.5 * dt; }
        else if (e.hitCd <= 0) { e.hitCd = 1.6; hurtPlayer(12, e.x, e.z, '👾 An Enderman hit you!'); }
        e.yaw = Math.atan2(G.x - e.x, G.z - e.z);
      } else {
        if (Math.hypot(e.tx - e.x, e.tz - e.z) < 0.5) { const a = Math.random() * Math.PI * 2, r = 6 + Math.random() * 20; e.tx = Math.cos(a) * r; e.tz = Math.sin(a) * r; }
        const d2 = Math.hypot(e.tx - e.x, e.tz - e.z) || 1;
        e.x += (e.tx - e.x) / d2 * 1.6 * dt; e.z += (e.tz - e.z) / d2 * 1.6 * dt;
        e.yaw = Math.atan2(e.tx - e.x, e.tz - e.z);
      }
      e.mesh.position.set(e.x, groundY(e.x, e.z), e.z);
      e.mesh.rotation.y = e.yaw;
    }
  }

  /* ======================= projectiles from player ======================= */
  const seen = new WeakSet();
  function checkProjectiles() {
    const d = S.dragon;
    for (const pr of W.projectiles || []) {
      if (!pr.mesh || seen.has(pr)) continue;
      const p = pr.mesh.position;
      for (const c of S.crystals) {
        if (!c.alive) continue;
        if (Math.hypot(p.x - c.x, p.z - c.z) < 2.4 && p.y < c.y + 2 && p.y > c.y - 16) { seen.add(pr); breakCrystal(c, true); pr.life = 0; break; }
      }
      if (seen.has(pr) || !d || d.dead) continue;
      if (Math.hypot(p.x - d.x, p.z - d.z) < 5 && Math.abs(p.y - d.y) < 3.5) {
        seen.add(pr); pr.life = 0;
        damageDragon(pr.kind === 'fire' ? 16 : 10, false);
      }
    }
    // thrown rocks (Mars rock button is available) and snowballs if exposed
    const rocks = (window.__mspArenas && window.__mspArenas.marsBot && window.__mspArenas.marsBot.rocks) || [];
    for (const rk of rocks) {
      if (!rk || !rk.mesh || seen.has(rk)) continue;
      const p = rk.mesh.position;
      for (const c of S.crystals) {
        if (c.alive && Math.hypot(p.x - c.x, p.z - c.z) < 2.6 && p.y < c.y + 2.5 && p.y > c.y - 18) { seen.add(rk); breakCrystal(c, true); rk.life = 0; break; }
      }
      if (!seen.has(rk) && d && !d.dead && Math.hypot(p.x - d.x, p.z - d.z) < 6 && Math.abs(p.y - d.y) < 4.5) { seen.add(rk); rk.life = 0; damageDragon(10, false); }
    }
    // archery arrows
    for (const s of (ctx.arrows || [])) {
      if (!s.mesh || seen.has(s) || s.mine === false) continue;
      const p = s.mesh.position;
      for (const c of S.crystals) {
        if (c.alive && Math.hypot(p.x - c.x, p.z - c.z) < 2.4 && p.y < c.y + 2 && p.y > c.y - 16) { seen.add(s); breakCrystal(c, true); s.life = 0; break; }
      }
      if (!seen.has(s) && d && !d.dead && Math.hypot(p.x - d.x, p.z - d.z) < 5.5 && Math.abs(p.y - d.y) < 4) { seen.add(s); s.life = 0; damageDragon(10, false); }
    }
    // boss shots from parkour boss system (arrows etc.) if present
    const B = M.Boss;
    if (B && Array.isArray(B.shots)) {
      for (const s of B.shots) {
        if (!s.mesh || seen.has(s)) continue;
        const p = s.mesh.position;
        for (const c of S.crystals) {
          if (c.alive && Math.hypot(p.x - c.x, p.z - c.z) < 2.4 && p.y < c.y + 2 && p.y > c.y - 16) { seen.add(s); breakCrystal(c, true); s.life = 0; break; }
        }
      }
    }
  }
  // ability hooks: explosions and hack near crystals / dragon
  let lastExplode = null, lastHack = 0;
  function checkAbilities() {
    if (G.explode && G.explode !== lastExplode) {
      lastExplode = G.explode;
      areaHit(G.x, G.z, 7, 30);
    }
    if (!G.explode) lastExplode = null;
    if (G.hackTimer > 5.8 && performance.now() - lastHack > 3000) { lastHack = performance.now(); areaHit(G.x, G.z, 12, 14); }
  }
  function areaHit(x, z, r, dmg) {
    for (const c of S.crystals) if (c.alive && Math.hypot(x - c.x, z - c.z) < r + 1.5) breakCrystal(c, true);
    const d = S.dragon;
    if (d && !d.dead && Math.hypot(x - d.x, z - d.z) < r + 4) damageDragon(dmg, false);
  }

  /* ======================= victory ======================= */
  function victory(authority) {
    if (S.won || !S.built) return;
    S.won = true;
    const d = S.dragon;
    d.dead = true; d.hp = 0;
    // purple light-beam explosion
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 80, 10), new THREE.MeshBasicMaterial({ color: 0xe0a0ff, transparent: true, opacity: 0.8 }));
    beam.position.set(d.x, d.y + 30, d.z);
    S.group.add(beam);
    S.beam = beam; S.beamT = 3;
    for (let i = 0; i < 6; i++) burst(d.x + (Math.random() - 0.5) * 6, d.y + Math.random() * 4, d.z + (Math.random() - 0.5) * 6, 0xd070ff, 30);
    d.mesh.visible = false;
    updateDragonTrail(0);
    sfx('boom');
    showBanner('🏆 ENDER DRAGON DEFEATED!<br><small>+100 coins 🪙</small>', 5);
    try { if (M.addLocalCoins) M.addLocalCoins(100); if (M.updateHud) M.updateHud(); } catch (e) {}
    // exit portal fountain + dragon egg
    if (S.fountain) S.group.remove(S.fountain);
    S.fountain = buildFountain(S.group, true);
    S.exit = S.fountain;
    const egg = new THREE.Group();
    cube(egg, 0, 0.5, 0, 0.9, 1.0, 0.9, 0x1a1024);
    cube(egg, 0, 1.15, 0, 0.65, 0.4, 0.65, 0x1a1024);
    // purple speckles so the egg reads on the dark bedrock
    for (const [x,y,z] of [[0.46,0.45,0.1],[-0.46,0.7,-0.15],[0.1,0.55,0.46],[-0.15,0.35,-0.46],[0.34,1.15,0.1],[-0.2,1.2,-0.28]]) cube(egg, x, y, z, 0.16, 0.16, 0.16, 0xc060ff, { emissive: 0x8030c0 });
    egg.position.set(0, 1.8, 0);
    S.group.add(egg);
    S.egg = egg;
    S.exitCd = 3;
    if (authority && isHost()) send({ act: 'win' });
    updateHud(true);
  }

  /* ======================= HUD ======================= */
  function updateHud(force) {
    const playing = G.state === 'playing';
    const on = S.built && playing && ctx.current === 'end';
    hud.style.display = on ? 'flex' : 'none';
    atk.style.display = on ? 'flex' : 'none';
    const touch = !document.getElementById('touch')?.classList.contains('hidden');
    document.body.classList.toggle('end-touch', touch);
    if (!on || !S.dragon) return;
    const d = S.dragon;
    document.getElementById('endDragonFill').style.width = Math.max(0, (d.hp / d.max) * 100) + '%';
    document.getElementById('endCrystalTxt').textContent = S.won ? '🏆 Victory! Step into the exit portal' : '💎 Crystals: ' + crystalsLeft() + ' / ' + S.crystals.length + (crystalsLeft() ? ' (they heal the dragon)' : '');
    document.getElementById('endPhpFill').style.width = Math.max(0, (S.php / S.pmax) * 100) + '%';
    document.getElementById('endPhpTxt').textContent = '❤️ ' + Math.ceil(S.php) + ' / ' + S.pmax + (durable() ? ' (tough!)' : ' · hits ' + S.hits + '/2');
  }

  /* ======================= update ======================= */
  function update(dt) {
    S.portalCd = Math.max(0, S.portalCd - dt);
    // overworld portal in the school arena
    if ((ctx.current === 'school' || ctx.current === 'village')) {
      if (ctx.arenaGroup && S.portalBuiltFor !== ctx.arenaGroup) { buildOverworldPortal(ctx.arenaGroup); S.portalBuiltFor = ctx.arenaGroup; }
      if (S.portalGroup && G.state === 'playing' && S.portalCd <= 0 && Math.abs(G.x - PORTAL.x) < 1.5 && Math.abs(G.z - PORTAL.z) < 1.5 && G.y < 2) {
        S.portalCd = 4;
        toast('🟣 Entering The End...');
        sfx('teleport');
        ctx.setArena && ctx.setArena('end', false);
        return;
      }
    }
    if (!S.built || ctx.current !== 'end') return;
    S.t += dt;
    S.hurtCd -= dt;
    if (S.sky) S.sky.position.set(G.x, 0, G.z);
    if (S.stars) S.stars.position.set(G.x, 0, G.z);
    if (G.state === 'playing') {
      if (G.y < VOID_Y) { toast('🌌 You fell into the void! Back on the island'); respawnIsland(); }
      updateDragon(dt);
      updateEndermen(dt);
      checkProjectiles();
      checkAbilities();
      for (let i = S.clouds.length - 1; i >= 0; i--) {
        const c = S.clouds[i]; c.life -= dt;
        c.mesh.rotation.y += dt;
        if (Math.hypot(G.x - c.mesh.position.x, G.z - c.mesh.position.z) < 2.2 && Math.abs(G.y - c.mesh.position.y) < 2.5) hurtPlayer(6, c.mesh.position.x, c.mesh.position.z, '💜 Dragon breath!');
        if (c.life <= 0) { S.group.remove(c.mesh); S.clouds.splice(i, 1); }
      }
      for (let i = S.shots.length - 1; i >= 0; i--) {
        const s = S.shots[i]; s.life -= dt;
        s.mesh.position.x += s.vx * dt; s.mesh.position.y += s.vy * dt; s.mesh.position.z += s.vz * dt;
        let gone = s.life <= 0;
        if (Math.hypot(G.x - s.mesh.position.x, G.z - s.mesh.position.z) < 1.6 && Math.abs(G.y + 1 - s.mesh.position.y) < 2) { hurtPlayer(10, s.mesh.position.x, s.mesh.position.z, '💜 Dragon fireball!'); gone = true; }
        if (gone) { S.group.remove(s.mesh); S.shots.splice(i, 1); }
      }
      if (S.beam) { S.beamT -= dt; S.beam.material.opacity = Math.max(0, S.beamT / 3) * 0.8; if (S.beamT <= 0) { S.group.remove(S.beam); S.beam = null; } }
      if (S.won && S.exit) {
        S.exitCd -= dt;
        if (S.egg) S.egg.rotation.y += dt;
        if (S.exitCd <= 0 && Math.hypot(G.x, G.z) < 2.1 && G.y > 0.6) {
          S.portalCd = 4;
          toast('🟣 Back to Monster School!');
          ctx.setArena && ctx.setArena('school', false);
          G.x = PORTAL.x + 4; G.z = PORTAL.z + 3; G.y = 0.3;
          return;
        }
      }
    }
    if (inRoom() && isHost()) { S.syncT -= dt; if (S.syncT <= 0) { S.syncT = 1.0; syncState(); } }
    S.hudT -= dt;
    if (S.hudT <= 0) { S.hudT = 0.2; updateHud(); }
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyX' && S.built && ctx.current === 'end') attack();
  });

  window.__mspEnd = {
    S, attack,
    debug: () => ({ built: S.built, hp: S.dragon && S.dragon.hp, mode: S.dragon && S.dragon.mode, crystals: crystalsLeft(), won: S.won, php: S.php, hits: S.hits, endermen: S.endermen.map(e => ({ x: +e.x.toFixed(1), z: +e.z.toFixed(1), angry: +e.angry.toFixed(1) })), dragonPos: S.dragon && [S.dragon.x, S.dragon.y, S.dragon.z].map(v => +v.toFixed(1)), exit: !!S.exit, egg: !!S.egg }),
    breakAll: () => S.crystals.forEach(c => { if (c.alive) breakCrystal(c, true); }),
    hurtDragon: (n) => damageDragon(n, false),
    perch: () => startPerch(),
    portal: PORTAL
  };

  return { build, unmount, update, buildOverworldPortal };
}
