// Usable infinite 2027 Fireworks item (solo + co-op synced, works in normal & winter mode)
import * as THREE from '../vendor/three.module.js';

const COOLDOWN_SEC = 1.5;

// 5x7 crisp pixel-font dot patterns for "2027"
const GLYPHS_2027 = {
  '2': [
    '.###.',
    '#...#',
    '....#',
    '..##.',
    '.#...',
    '#....',
    '#####'
  ],
  '0': [
    '.###.',
    '#...#',
    '#..##',
    '#.#.#',
    '##..#',
    '#...#',
    '.###.'
  ],
  '7': [
    '#####',
    '....#',
    '...#.',
    '..#..',
    '.#...',
    '.#...',
    '.#...'
  ]
};

const DIGIT_COLORS = [
  new THREE.Color(0xffc400), // 2 - vivid gold
  new THREE.Color(0x00d4ff), // 0 - vivid cyan
  new THREE.Color(0xff1e8e), // 2 - vivid magenta
  new THREE.Color(0x22e55a), // 7 - vivid lime
];

const RING_COLORS = [
  new THREE.Color(0xff6b35),
  new THREE.Color(0xffd93d),
  new THREE.Color(0x38f9ff),
  new THREE.Color(0xff4ecd),
  new THREE.Color(0x5eff7a),
  new THREE.Color(0xffffff)
];

let sparkTex = null;
function getSparkTexture() {
  if (sparkTex) return sparkTex;
  const c = document.createElement('canvas');
  c.width = 32; c.height = 32;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.78, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  sparkTex = new THREE.CanvasTexture(c);
  return sparkTex;
}

// Lightweight WebAudio firework whoosh & boom
let fwAudioCtx = null;
function getAudioCtx() {
  if (fwAudioCtx) return fwAudioCtx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) fwAudioCtx = new AC();
  } catch (e) {}
  return fwAudioCtx;
}

function playWhoosh(muted) {
  if (muted) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') ctx.resume();
    const now = ctx.currentTime;
    const dur = 0.65;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.4;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(500, now);
    filt.frequency.exponentialRampToValueAtTime(2400, now + dur);
    filt.Q.value = 3;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.005, now + dur);
    src.connect(filt); filt.connect(gain); gain.connect(ctx.destination);
    src.start(now);
  } catch (e) {}
}

function playBoom(muted) {
  if (muted) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') ctx.resume();
    const now = ctx.currentTime;
    // Deep thump
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.35);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.35, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(og); og.connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.4);
    // Sparkle crackle burst
    const dur = 0.7;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      const env = Math.pow(1 - i / d.length, 1.8);
      d[i] = (Math.random() * 2 - 1) * env * (Math.random() < 0.25 ? 1 : 0.35);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.002, now + dur);
    src.connect(g); g.connect(ctx.destination);
    src.start(now);
  } catch (e) {}
}

export function initFireworks2027(M, Coop) {
  const { scene, camera, G } = M;
  const activeRockets = [];
  const activeBursts = [];
  let cooldown = 0;

  // Inject button CSS (clean, non-overlapping on desktop + phone landscape 1024x478 & 844x390)
  if (!document.getElementById('msp-fw2027-style')) {
    const st = document.createElement('style');
    st.id = 'msp-fw2027-style';
    st.textContent = `
#fw2027Btn{
  position:fixed;left:134px;bottom:14px;z-index:24;
  display:flex;align-items:center;gap:5px;
  padding:8px 11px;border-radius:14px;border:2px solid rgba(255,230,120,.6);
  background:linear-gradient(180deg,#8e2de2,#4a00e0);color:#fff;
  font-weight:900;font-size:13px;cursor:pointer;
  box-shadow:0 4px 12px rgba(0,0,0,.38);
  user-select:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation;
}
#fw2027Btn.in-touch{
  left:calc(env(safe-area-inset-left) + 12px);bottom:auto;top:206px;
  padding:6px 10px;font-size:12px;border-radius:12px;
}
#fw2027Btn:active{transform:scale(.95);}
#fw2027Btn.cd{opacity:.72;filter:saturate(.6);}
#fw2027Btn.hidden{display:none !important;}
@media (orientation:landscape) and (max-height:520px){
  #fw2027Btn.in-touch{
    left:calc(env(safe-area-inset-left) + 124px);top:162px;
    padding:6px 10px;font-size:12px;
  }
}
`;
    document.head.appendChild(st);
  }

  const btn = document.createElement('button');
  btn.id = 'fw2027Btn';
  btn.className = 'hidden';
  btn.innerHTML = '🎆 <span>FIREWORK</span>';
  document.body.appendChild(btn);

  function build2027Points(center, yaw) {
    const text = '2027';
    const dotStep = 0.56;
    const charW = 5 * dotStep;
    const charGap = 1.15;
    const totalW = text.length * charW + (text.length - 1) * charGap;
    const startX = -totalW / 2 + dotStep * 0.5;
    const startY = 3 * dotStep;

    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const up = new THREE.Vector3(0, 1, 0);

    const targets = [];
    const colors = [];

    for (let ci = 0; ci < text.length; ci++) {
      const ch = text[ci];
      const grid = GLYPHS_2027[ch];
      const col = DIGIT_COLORS[ci % DIGIT_COLORS.length];
      const ox = startX + ci * (charW + charGap);
      for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          if (grid[r][c] !== '#') continue;
          // 2 slightly jittered sparks per pixel for lush bright readability
          for (let k = 0; k < 2; k++) {
            const lx = ox + c * dotStep + (k ? (Math.random() - 0.5) * 0.12 : 0);
            const ly = startY - r * dotStep + (k ? (Math.random() - 0.5) * 0.12 : 0);
            const p = center.clone()
              .addScaledVector(right, lx)
              .addScaledVector(up, ly);
            targets.push(p);
            colors.push(col);
          }
        }
      }
    }

    // Festive outer starburst ring around "2027"
    const ringN = 56;
    for (let i = 0; i < ringN; i++) {
      const ang = (i / ringN) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
      const rx = Math.cos(ang) * (totalW * 0.62 + (Math.random() - 0.5) * 1.4);
      const ry = Math.sin(ang) * (4.4 + (Math.random() - 0.5) * 1.2);
      const p = center.clone()
        .addScaledVector(right, rx)
        .addScaledVector(up, ry);
      targets.push(p);
      colors.push(RING_COLORS[i % RING_COLORS.length]);
    }

    return { targets, colors, digitCount: targets.length - ringN };
  }

  function spawnBurst2027(cx, cy, cz, yaw) {
    const center = new THREE.Vector3(cx, cy, cz);
    const { targets, colors, digitCount } = build2027Points(center, yaw);
    const n = targets.length;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = cx;
      pos[i * 3 + 1] = cy;
      pos[i * 3 + 2] = cz;
      col[i * 3] = colors[i].r;
      col[i * 3 + 1] = colors[i].g;
      col[i * 3 + 2] = colors[i].b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({
      size: 1.15,
      map: getSparkTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.NormalBlending
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    scene.add(pts);

    // Brief central flash sprite
    const flashMat = new THREE.SpriteMaterial({
      map: getSparkTexture(),
      color: 0xfff3b0,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const flash = new THREE.Sprite(flashMat);
    flash.position.copy(center);
    flash.scale.set(4.5, 4.5, 1);
    scene.add(flash);

    const muted = M.AudioSys && M.AudioSys.muted;
    playBoom(muted);

    activeBursts.push({
      pts, geo, mat, flash, flashMat,
      center, targets, digitCount,
      age: 0,
      holdDur: 3.1,
      fadeDur: 0.85
    });
  }

  function launchAt(x, y, z, yaw, instantBurst = false) {
    const targetY = y + 9.2;
    if (instantBurst) {
      spawnBurst2027(x, targetY, z, yaw);
      return;
    }
    const muted = M.AudioSys && M.AudioSys.muted;
    playWhoosh(muted);

    // Rocket body
    const rg = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.55, 8),
      new THREE.MeshBasicMaterial({ color: 0xff3b3b })
    );
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.15, 0.28, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd93d })
    );
    cone.position.y = 0.4;
    rg.add(body, cone);
    rg.position.set(x, y + 1.1, z);
    scene.add(rg);

    activeRockets.push({
      mesh: rg,
      x, y: y + 1.1, z,
      targetY,
      vy: 13.5,
      yaw,
      trailTimer: 0,
      trail: []
    });
  }

  function triggerLocalFirework(broadcast = true) {
    if (G.state !== 'playing') return;
    if (cooldown > 0) return;
    cooldown = COOLDOWN_SEC;

    // Launch slightly in front of camera view so "2027" explodes cleanly in the sky in front of the player!
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    dir.y = 0;
    if (dir.lengthSq() < 0.001) dir.set(0, 0, -1);
    dir.normalize();

    const lx = G.x + dir.x * 10;
    const ly = G.y;
    const lz = G.z + dir.z * 10;
    // Billboard yaw facing the camera
    const yaw = Math.atan2(camera.position.z - lz, camera.position.x - lx) - Math.PI / 2;

    launchAt(lx, ly, lz, yaw, false);
    M.toast && M.toast('🎆 2027 Firework launched!');

    if (broadcast && Coop && Coop.active && Coop.send) {
      Coop.send({
        t: 'fw2027',
        id: Coop.id,
        x: Math.round(lx * 100) / 100,
        y: Math.round(ly * 100) / 100,
        z: Math.round(lz * 100) / 100,
        yaw: Math.round(yaw * 1000) / 1000,
        eid: Coop.newEid()
      });
    }
  }

  btn.onclick = (e) => {
    e.stopPropagation();
    triggerLocalFirework(true);
  };

  if (Coop && Coop.onPacketType) {
    Coop.onPacketType('fw2027', (m) => {
      if (typeof m.x !== 'number') return;
      // Compute yaw toward local camera so every player reads "2027" front-on!
      const yaw = Math.atan2(camera.position.z - m.z, camera.position.x - m.x) - Math.PI / 2;
      launchAt(m.x, m.y, m.z, yaw, false);
    });
  }

  let lastT = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    let dt = (now - lastT) / 1000;
    lastT = now;
    if (!(dt > 0)) dt = 0.016;
    dt = Math.min(dt, 0.08);

    const playing = G.state === 'playing';
    const isTouch = !document.getElementById('touch')?.classList.contains('hidden');
    btn.classList.toggle('hidden', !playing);
    btn.classList.toggle('in-touch', isTouch);

    if (cooldown > 0) {
      cooldown = Math.max(0, cooldown - dt);
      btn.classList.toggle('cd', cooldown > 0);
      const sp = btn.querySelector('span');
      if (sp) sp.textContent = cooldown > 0 ? cooldown.toFixed(1) + 's' : 'FIREWORK';
    }

    // Update ascending rockets
    for (let i = activeRockets.length - 1; i >= 0; i--) {
      const r = activeRockets[i];
      r.y += r.vy * dt;
      r.mesh.position.y = r.y;
      r.mesh.rotation.y += dt * 8;
      r.trailTimer += dt;
      if (r.trailTimer > 0.03) {
        r.trailTimer = 0;
        const sm = new THREE.SpriteMaterial({
          map: getSparkTexture(),
          color: Math.random() < 0.5 ? 0xffd93d : 0xff7b29,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        });
        const sp = new THREE.Sprite(sm);
        sp.position.set(r.x + (Math.random() - 0.5) * 0.25, r.y - 0.3, r.z + (Math.random() - 0.5) * 0.25);
        sp.scale.set(0.55, 0.55, 1);
        scene.add(sp);
        r.trail.push({ sp, sm, age: 0, life: 0.35 });
      }
      // Update trail particles
      for (let j = r.trail.length - 1; j >= 0; j--) {
        const tp = r.trail[j];
        tp.age += dt;
        if (tp.age >= tp.life) {
          scene.remove(tp.sp);
          tp.sm.dispose();
          r.trail.splice(j, 1);
        } else {
          tp.sm.opacity = 1 - tp.age / tp.life;
          tp.sp.position.y -= dt * 1.2;
        }
      }
      if (r.y >= r.targetY) {
        scene.remove(r.mesh);
        for (const tp of r.trail) { scene.remove(tp.sp); tp.sm.dispose(); }
        activeRockets.splice(i, 1);
        spawnBurst2027(r.x, r.targetY, r.z, r.yaw);
      }
    }

    // Update "2027" bursts
    for (let i = activeBursts.length - 1; i >= 0; i--) {
      const b = activeBursts[i];
      b.age += dt;
      const totalLife = 0.28 + b.holdDur + b.fadeDur;
      if (b.age >= totalLife) {
        scene.remove(b.pts);
        b.geo.dispose();
        b.mat.dispose();
        if (b.flash.parent) scene.remove(b.flash);
        b.flashMat.dispose();
        activeBursts.splice(i, 1);
        continue;
      }
      // Flash fade
      if (b.flash.parent) {
        const fk = b.age / 0.25;
        if (fk >= 1) { scene.remove(b.flash); }
        else { b.flashMat.opacity = 0.95 * (1 - fk); b.flash.scale.setScalar(4.5 + fk * 4); }
      }
      // Expand fast into "2027" (0..0.28s), hold brightly (~3.1s), then fade & gently droop
      const expand = Math.min(1, b.age / 0.28);
      const ease = 1 - Math.pow(1 - expand, 3);
      const fadeT = Math.max(0, (b.age - 0.28 - b.holdDur) / b.fadeDur);
      const droop = fadeT > 0 ? fadeT * fadeT * 1.8 : (b.age * 0.12);
      const posAttr = b.geo.attributes.position;
      const arr = posAttr.array;
      for (let k = 0; k < b.targets.length; k++) {
        const tg = b.targets[k];
        const isRing = k >= b.digitCount;
        const drift = isRing ? (1 + b.age * 0.08) : 1;
        arr[k * 3]     = b.center.x + (tg.x - b.center.x) * ease * drift;
        arr[k * 3 + 1] = b.center.y + (tg.y - b.center.y) * ease * drift - droop;
        arr[k * 3 + 2] = b.center.z + (tg.z - b.center.z) * ease * drift;
      }
      posAttr.needsUpdate = true;
      const twinkle = 0.88 + 0.12 * Math.sin(b.age * 16);
      b.mat.opacity = Math.max(0, (1 - fadeT) * twinkle);
      b.mat.size = 1.15 + (fadeT > 0 ? fadeT * 0.25 : 0);
    }
  }
  requestAnimationFrame(tick);

  window.__mspFirework2027 = {
    launch: () => triggerLocalFirework(true),
    launchInstant: () => {
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      dir.y = 0;
      if (dir.lengthSq() < 0.001) dir.set(0, 0, -1);
      dir.normalize();
      const lx = G.x + dir.x * 11;
      const ly = G.y;
      const lz = G.z + dir.z * 11;
      const yaw = Math.atan2(camera.position.z - lz, camera.position.x - lx) - Math.PI / 2;
      launchAt(lx, ly, lz, yaw, true);
    },
    activeCount: () => activeRockets.length + activeBursts.length
  };
}
