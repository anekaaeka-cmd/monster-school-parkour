// Day/Night Cycle, Beautiful Sky Dome, HUD Clock & School Bell System
// Modular add-on for Monster School Infinite Parkour (zero edits to game.js)
import * as THREE from '../vendor/three.module.js';

const DAY_LENGTH_SEC = 600; // 10 real minutes = 24 game hours
const SCHOOL_OPEN_H = 8;
const SCHOOL_CLOSE_H = 18;

// Keyframed sky palettes across 24 hours (hours 0..24)
// Each stop: { h, top, mid, hor, fog, sunCol, sunInt, hemiSky, hemiGnd, hemiInt, fillInt, cloud, milky, sunGlow }
const SKY_STOPS = [
  { h: 0.0,  top: 0x050816, mid: 0x0b1230, hor: 0x161c3d, fog: 0x121833, sunCol: 0x9bb8ff, sunInt: 0.25, hemiSky: 0x263868, hemiGnd: 0x101422, hemiInt: 0.58, fillInt: 0.22, cloud: 0x232d4f, milky: 1.0,  sunGlow: 0.0 },
  { h: 4.5,  top: 0x080c20, mid: 0x13193b, hor: 0x282148, fog: 0x1e1b3c, sunCol: 0xa6b8ff, sunInt: 0.26, hemiSky: 0x333c6e, hemiGnd: 0x141726, hemiInt: 0.62, fillInt: 0.24, cloud: 0x38345c, milky: 0.85, sunGlow: 0.08 },
  { h: 5.5,  top: 0x1e2559, mid: 0x8a3f78, hor: 0xff7b63, fog: 0xd96e68, sunCol: 0xff9e6b, sunInt: 0.75, hemiSky: 0xffa69e, hemiGnd: 0x453545, hemiInt: 0.95, fillInt: 0.36, cloud: 0xffa894, milky: 0.25, sunGlow: 0.75 },
  { h: 6.5,  top: 0x3a6cc2, mid: 0xf49390, hor: 0xffc670, fog: 0xf5ba7e, sunCol: 0xffcf87, sunInt: 1.35, hemiSky: 0xffe0c8, hemiGnd: 0x6c5e52, hemiInt: 1.28, fillInt: 0.50, cloud: 0xffe0be, milky: 0.0,  sunGlow: 0.95 },
  { h: 8.0,  top: 0x489be8, mid: 0x7ec8f8, hor: 0xd8f0ff, fog: 0xb6e0fa, sunCol: 0xfff5da, sunInt: 1.75, hemiSky: 0xffffff, hemiGnd: 0x6e8068, hemiInt: 1.50, fillInt: 0.62, cloud: 0xffffff, milky: 0.0,  sunGlow: 0.55 },
  { h: 12.0, top: 0x2e86e6, mid: 0x6ec3f8, hor: 0xcbeeff, fog: 0x9cd6fa, sunCol: 0xfff8e6, sunInt: 1.92, hemiSky: 0xffffff, hemiGnd: 0x6f8266, hemiInt: 1.60, fillInt: 0.68, cloud: 0xffffff, milky: 0.0,  sunGlow: 0.42 },
  { h: 16.0, top: 0x3e88d6, mid: 0x87c6f0, hor: 0xf7e4ba, fog: 0xdcd9c4, sunCol: 0xffe8b0, sunInt: 1.68, hemiSky: 0xfff6e5, hemiGnd: 0x6e735a, hemiInt: 1.45, fillInt: 0.58, cloud: 0xfff3de, milky: 0.0,  sunGlow: 0.60 },
  { h: 17.5, top: 0x3f3c8c, mid: 0xd65f82, hor: 0xff8e47, fog: 0xe67e56, sunCol: 0xff8d4a, sunInt: 1.25, hemiSky: 0xffb38a, hemiGnd: 0x543c3c, hemiInt: 1.15, fillInt: 0.45, cloud: 0xff9e78, milky: 0.05, sunGlow: 1.0  },
  { h: 18.8, top: 0x221c56, mid: 0x7c347a, hor: 0xf06558, fog: 0x964564, sunCol: 0xff6e52, sunInt: 0.70, hemiSky: 0xc47aa6, hemiGnd: 0x362738, hemiInt: 0.88, fillInt: 0.34, cloud: 0xc96f86, milky: 0.30, sunGlow: 0.82 },
  { h: 20.0, top: 0x0d1130, mid: 0x241e4d, hor: 0x593758, fog: 0x2c2040, sunCol: 0x9eb4ff, sunInt: 0.35, hemiSky: 0x4b467a, hemiGnd: 0x1b192e, hemiInt: 0.68, fillInt: 0.25, cloud: 0x483b66, milky: 0.72, sunGlow: 0.18 },
  { h: 21.2, top: 0x060a1c, mid: 0x0f1638, hor: 0x222042, fog: 0x141a36, sunCol: 0x9bb8ff, sunInt: 0.26, hemiSky: 0x2b3c6e, hemiGnd: 0x111524, hemiInt: 0.58, fillInt: 0.22, cloud: 0x263154, milky: 0.96, sunGlow: 0.0  },
  { h: 24.0, top: 0x050816, mid: 0x0b1230, hor: 0x161c3d, fog: 0x121833, sunCol: 0x9bb8ff, sunInt: 0.25, hemiSky: 0x263868, hemiGnd: 0x101422, hemiInt: 0.58, fillInt: 0.22, cloud: 0x232d4f, milky: 1.0,  sunGlow: 0.0 }
];

const SKY_VERT = `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SKY_FRAG = `
uniform vec3 uTop;
uniform vec3 uMid;
uniform vec3 uHor;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform float uSunGlow;
uniform float uMilky;
uniform float uCityGlow;
uniform float uTime;
varying vec3 vDir;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec3 d = normalize(vDir);
  float y = clamp(d.y, -0.2, 1.0);

  // Smooth 3-band sky gradient (horizon -> mid -> zenith)
  float t1 = smoothstep(-0.04, 0.28, y);
  float t2 = smoothstep(0.20, 0.88, y);
  vec3 col = mix(uHor, uMid, t1);
  col = mix(col, uTop, t2);

  // Subtle warm dusk city-glow band along low horizon
  if (uCityGlow > 0.01) {
    float band = exp(-abs(y - 0.01) * 14.0) * (0.65 + 0.35 * sin(atan(d.z, d.x) * 3.0 + 1.2));
    col += vec3(0.95, 0.52, 0.24) * band * uCityGlow * 0.36;
  }

  // Sun halo & horizon bloom at sunrise / sunset / day
  float sDot = max(dot(d, normalize(uSunDir)), 0.0);
  float halo = pow(sDot, 8.0) * 0.42 + pow(sDot, 48.0) * 0.55;
  col += uSunCol * halo * uSunGlow;

  // Starry night Milky Way diagonal luminous band
  if (uMilky > 0.01 && y > 0.02) {
    vec3 mwNormal = normalize(vec3(0.55, 0.42, -0.72));
    float distPlane = abs(dot(d, mwNormal));
    float band = exp(-distPlane * distPlane * 16.0) * smoothstep(0.02, 0.25, y);
    float n1 = sin(d.x * 18.0 + d.z * 14.0) * 0.5 + 0.5;
    float n2 = cos(d.y * 22.0 - d.x * 16.0) * 0.5 + 0.5;
    float dust = 0.55 + 0.45 * n1 * n2;
    vec3 mwCol = mix(vec3(0.45, 0.55, 0.92), vec3(0.82, 0.72, 1.0), n1);
    col += mwCol * band * dust * uMilky * 0.34;
  }

  gl_FragColor = vec4(col, 1.0);
}
`;

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function sampleSkyPalette(h) {
  const hr = ((h % 24) + 24) % 24;
  let a = SKY_STOPS[0], b = SKY_STOPS[SKY_STOPS.length - 1];
  for (let i = 0; i < SKY_STOPS.length - 1; i++) {
    if (hr >= SKY_STOPS[i].h && hr <= SKY_STOPS[i + 1].h) {
      a = SKY_STOPS[i];
      b = SKY_STOPS[i + 1];
      break;
    }
  }
  const span = Math.max(0.0001, b.h - a.h);
  const t = clamp((hr - a.h) / span, 0, 1);
  const cA = new THREE.Color(), cB = new THREE.Color();
  const mixCol = (ha, hb) => cA.setHex(ha).lerp(cB.setHex(hb), t).clone();
  return {
    top: mixCol(a.top, b.top),
    mid: mixCol(a.mid, b.mid),
    hor: mixCol(a.hor, b.hor),
    fog: mixCol(a.fog, b.fog),
    sunCol: mixCol(a.sunCol, b.sunCol),
    hemiSky: mixCol(a.hemiSky, b.hemiSky),
    hemiGnd: mixCol(a.hemiGnd, b.hemiGnd),
    cloud: mixCol(a.cloud, b.cloud),
    sunInt: lerp(a.sunInt, b.sunInt, t),
    hemiInt: lerp(a.hemiInt, b.hemiInt, t),
    fillInt: lerp(a.fillInt, b.fillInt, t),
    milky: lerp(a.milky, b.milky, t),
    sunGlow: lerp(a.sunGlow, b.sunGlow, t)
  };
}

// Synthesized classic metallic school bell (original, royalty-free WebAudio)
function playSchoolBellAudio() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!playSchoolBellAudio._ctx) playSchoolBellAudio._ctx = new AC();
    const ac = playSchoolBellAudio._ctx;
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    const now = ac.currentTime;
    const master = ac.createGain();
    master.gain.setValueAtTime(0.24, now);
    master.gain.exponentialRampToValueAtTime(0.001, now + 2.45);
    master.connect(ac.destination);

    // Rapid electric school bell clapper strikes (28 strikes over ~2 seconds)
    const freqs = [932, 1865, 2793, 3951]; // metallic bell overtones
    for (let i = 0; i < 24; i++) {
      const t0 = now + i * 0.075;
      freqs.forEach((f, fi) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = fi % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f + (fi * 7), t0);
        const amp = (fi === 0 ? 0.38 : fi === 1 ? 0.24 : 0.14);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(amp, t0 + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.16);
        osc.connect(g);
        g.connect(master);
        osc.start(t0);
        osc.stop(t0 + 0.18);
      });
    }
  } catch (e) {}
}

export function createDayNightSystem(M, Coop, ctx) {
  const { scene, camera, G } = M;

  // Locate scene lights created by game.js (no edits to game.js needed!)
  let hemiLight = null, sunLight = null, fillLight = null;
  scene.children.forEach(ch => {
    if (ch.isHemisphereLight && !hemiLight) hemiLight = ch;
    else if (ch.isDirectionalLight) {
      if (!sunLight) sunLight = ch;
      else if (!fillLight) fillLight = ch;
    }
  });

  const st = {
    gameHours: 8.5, // Start at pleasant 08:30 AM (school open!)
    paused: false,
    nightFactor: 0,
    syncTimer: 0,
    lastOpen: true,
    bellCooldown: 0,
    cloudMats: [],
    nightTargets: [], // { mat?, light?, baseEmissive?, dayInt?, nightInt?, color? }
    shootingStars: [],
    shootCooldown: 4.5,
    elapsed: 0
  };

  window.__schoolOpen = true;

  // ---- SKY DOME + CELESTIAL GROUP ----
  const skyGroup = new THREE.Group();
  skyGroup.visible = false;
  scene.add(skyGroup);

  const skyUniforms = {
    uTop:      { value: new THREE.Color(0x489be8) },
    uMid:      { value: new THREE.Color(0x7ec8f8) },
    uHor:      { value: new THREE.Color(0xd8f0ff) },
    uSunDir:   { value: new THREE.Vector3(0.4, 0.7, 0.4) },
    uSunCol:   { value: new THREE.Color(0xfff5da) },
    uSunGlow:  { value: 0.55 },
    uMilky:    { value: 0.0 },
    uCityGlow: { value: 0.0 },
    uTime:     { value: 0.0 }
  };

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(240, 24, 16),
    new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false
    })
  );
  skyDome.renderOrder = -10;
  skyGroup.add(skyDome);

  // Blocky Minecraft-style Sun + soft glow
  const sunGroup = new THREE.Group();
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xfff6c2, fog: false, depthWrite: false });
  const sunCore = new THREE.Mesh(new THREE.BoxGeometry(16, 16, 16), sunMat);
  sunGroup.add(sunCore);
  const sunHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffd27d, transparent: true, opacity: 0.32, fog: false, depthWrite: false
  });
  const sunHalo = new THREE.Mesh(new THREE.BoxGeometry(25, 25, 25), sunHaloMat);
  sunGroup.add(sunHalo);
  skyGroup.add(sunGroup);

  // Blocky Minecraft-style Moon + soft halo
  const moonGroup = new THREE.Group();
  const moonMat = new THREE.MeshBasicMaterial({ color: 0xe6f0ff, fog: false, depthWrite: false });
  const moonCore = new THREE.Mesh(new THREE.BoxGeometry(13, 13, 13), moonMat);
  moonGroup.add(moonCore);
  const moonHaloMat = new THREE.MeshBasicMaterial({
    color: 0x9fc2ff, transparent: true, opacity: 0.22, fog: false, depthWrite: false
  });
  const moonHalo = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), moonHaloMat);
  moonGroup.add(moonHalo);
  skyGroup.add(moonGroup);

  // Starfield (340 crisp stars on upper hemisphere)
  const starCount = 340;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.08 + Math.random() * 0.92); // upper hemisphere
    const r = 215;
    starPos[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    // Slight warm/cool star tints
    const tint = Math.random();
    const c = tint < 0.2 ? [1.0, 0.92, 0.76] : tint < 0.45 ? [0.78, 0.88, 1.0] : [1.0, 1.0, 1.0];
    const br = 0.6 + Math.random() * 0.4;
    starCol[i * 3]     = c[0] * br;
    starCol[i * 3 + 1] = c[1] * br;
    starCol[i * 3 + 2] = c[2] * br;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const starMat = new THREE.PointsMaterial({
    size: 2.8, vertexColors: true, transparent: true, opacity: 0, fog: false, depthWrite: false, sizeAttenuation: true
  });
  const stars = new THREE.Points(starGeo, starMat);
  skyGroup.add(stars);

  // ---- HUD CLOCK & TEACHER BELL BUTTON ----
  if (!document.getElementById('msp-daynight-style')) {
    const css = document.createElement('style');
    css.id = 'msp-daynight-style';
    css.textContent = `
#dnClockHud{
  position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:26;
  display:flex;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;
  background:rgba(12,16,30,.78);border:2px solid rgba(255,255,255,.22);
  color:#fff;font:900 13px/1 system-ui,sans-serif;letter-spacing:.4px;
  box-shadow:0 4px 14px rgba(0,0,0,.35);pointer-events:none;white-space:nowrap;
}
#dnClockHud.hidden{display:none!important;}
#dnClockHud .dn-sub{font-size:10px;font-weight:800;opacity:.82;padding-left:4px;border-left:1px solid rgba(255,255,255,.22);}
#dnBellBtn{
  position:fixed;top:48px;left:50%;transform:translateX(-50%);z-index:27;
  padding:6px 12px;border-radius:11px;border:2px solid #ffe066;
  background:linear-gradient(135deg,#f59f00,#e67700);color:#111;
  font:900 12px/1 system-ui,sans-serif;cursor:pointer;
  box-shadow:0 4px 14px rgba(0,0,0,.35);
}
#dnBellBtn.hidden{display:none!important;}
@media (max-width:900px) and (max-height:460px){
  #dnClockHud{top:6px;padding:4px 9px;font-size:11px;}
  #dnBellBtn{top:34px;padding:4px 9px;font-size:11px;}
}
`;
    document.head.appendChild(css);
  }

  let clockEl = document.getElementById('dnClockHud');
  if (!clockEl) {
    clockEl = document.createElement('div');
    clockEl.id = 'dnClockHud';
    clockEl.className = 'hidden';
    document.body.appendChild(clockEl);
  }

  let bellBtn = document.getElementById('dnBellBtn');
  if (!bellBtn) {
    bellBtn = document.createElement('button');
    bellBtn.id = 'dnBellBtn';
    bellBtn.className = 'hidden';
    bellBtn.textContent = '🔔 RING BELL';
    document.body.appendChild(bellBtn);
  }
  bellBtn.onclick = (e) => {
    e.stopPropagation();
    ringSchoolBell('manual', true);
  };

  function getClockEmoji(h) {
    if (h >= 5.2 && h < 7.2) return '🌄';
    if (h >= 7.2 && h < 16.8) return '☀️';
    if (h >= 16.8 && h < 19.3) return '🌅';
    if (h >= 19.3 && h < 20.8) return '🌆';
    return '🌙';
  }

  function formatClock(h) {
    const hr = ((h % 24) + 24) % 24;
    const hh = Math.floor(hr);
    const mm = Math.floor((hr - hh) * 60);
    return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  }

  function computeSchoolOpen(h) {
    const hr = ((h % 24) + 24) % 24;
    return hr >= SCHOOL_OPEN_H && hr < SCHOOL_CLOSE_H;
  }

  function emitSchoolHours(open, reason) {
    window.__schoolOpen = open;
    const hr = ((st.gameHours % 24) + 24) % 24;
    try {
      window.dispatchEvent(new CustomEvent('msp-school-hours', {
        detail: { open, hour: Math.floor(hr), minute: Math.floor((hr % 1) * 60), reason }
      }));
    } catch (e) {}
  }

  function ringSchoolBell(reason = 'manual', broadcast = false) {
    if (st.bellCooldown > 0 && reason === 'manual') return;
    st.bellCooldown = 2.0;
    playSchoolBellAudio();
    let msg = '🔔 Ring! Ring! School bell!';
    if (reason === 'open') msg = '🔔 School starts! (08:00)';
    else if (reason === 'close') msg = '🔔 School is over! (18:00)';
    else if (reason === 'manual') msg = '🔔 Herobrine rang the school bell!';
    if (M.toast) M.toast(msg);
    if (broadcast && Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'schoolBell', id: Coop.id, r: reason, eid: Coop.newEid ? Coop.newEid() : Date.now() });
    }
  }

  function spawnShootingStar() {
    const startAngle = Math.random() * Math.PI * 2;
    const elev = 0.35 + Math.random() * 0.45;
    const r = 195;
    const pos = new THREE.Vector3(
      r * Math.cos(elev) * Math.cos(startAngle),
      r * Math.sin(elev),
      r * Math.cos(elev) * Math.sin(startAngle)
    );
    const tangent = new THREE.Vector3(-Math.sin(startAngle), -0.35 - Math.random() * 0.25, Math.cos(startAngle)).normalize();
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, fog: false, depthWrite: false });
    const streak = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 16), mat);
    streak.position.copy(pos);
    streak.lookAt(pos.clone().add(tangent));
    skyGroup.add(streak);
    st.shootingStars.push({ mesh: streak, mat, vel: tangent.multiplyScalar(145), life: 0, maxLife: 0.85 });
  }

  function registerNightLight(entry) {
    st.nightTargets.push(entry);
  }

  function clearArenaBindings() {
    st.nightTargets.length = 0;
    st.cloudMats.length = 0;
  }

  function scanArenaClouds() {
    st.cloudMats.length = 0;
    if (!ctx.arenaGroup) return;
    ctx.arenaGroup.traverse(o => {
      if (o.isMesh && o.position.y >= 18 && o.material && o.material.isMeshBasicMaterial && !o.material.map) {
        if (!st.cloudMats.includes(o.material)) st.cloudMats.push(o.material);
      }
    });
  }

  // Last computed lighting frame (re-applied in scene.onBeforeRender to win over game.js biome lerp)
  let lastApplied = null;

  function computeAndApply(dt) {
    const active = G.state === 'playing' && ctx.current !== 'parkour';
    if (!active) {
      skyGroup.visible = false;
      clockEl.classList.add('hidden');
      bellBtn.classList.add('hidden');
      lastApplied = null;
      return;
    }

    const hr = ((st.gameHours % 24) + 24) % 24;
    const isMars = ctx.current === 'mars';
    const pal = sampleSkyPalette(hr);

    // Compute smooth nightFactor (0 = day, 1 = night)
    let nf = 0;
    if (hr >= 20.5 || hr < 5.0) nf = 1;
    else if (hr >= 18.0 && hr < 20.5) nf = (hr - 18.0) / 2.5;
    else if (hr >= 5.0 && hr < 7.0) nf = 1 - (hr - 5.0) / 2.0;
    st.nightFactor = clamp(nf, 0, 1);

    // Dusk city-glow peaks around 19:00..21:00
    let cityGlow = 0;
    if (hr >= 18.5 && hr <= 21.8) {
      cityGlow = Math.sin(clamp((hr - 18.5) / 3.3, 0, 1) * Math.PI);
    }

    // Sun angle: rises at 6:00 (0 rad), zenith at 12:00 (PI/2), sets at 18:00 (PI)
    const sunAngle = ((hr - 6) / 24) * Math.PI * 2;
    const sunDir = new THREE.Vector3(
      Math.cos(sunAngle) * 0.88,
      Math.sin(sunAngle),
      -0.36
    ).normalize();
    const moonDir = sunDir.clone().negate();

    // Update sky dome & celestial bodies (Earth arenas get full gorgeous sky; Mars keeps tinted Mars sky)
    skyGroup.position.copy(camera.position);
    if (isMars) {
      skyGroup.visible = false;
      const marsDay = new THREE.Color(0xe88838);
      const marsNight = new THREE.Color(0x2a1410);
      const marsCol = marsDay.clone().lerp(marsNight, st.nightFactor * 0.72);
      lastApplied = {
        isMars: true,
        bg: marsCol,
        fog: marsCol,
        sunCol: pal.sunCol,
        sunInt: lerp(1.75, 0.45, st.nightFactor),
        hemiSky: new THREE.Color(0xffc99a).lerp(new THREE.Color(0x4a2420), st.nightFactor),
        hemiGnd: new THREE.Color(0x7c3e20).lerp(new THREE.Color(0x1f0d0a), st.nightFactor),
        hemiInt: lerp(1.45, 0.65, st.nightFactor),
        fillInt: lerp(0.55, 0.25, st.nightFactor),
        sunPos: sunDir.clone().multiplyScalar(32)
      };
    } else {
      skyGroup.visible = true;
      skyUniforms.uTop.value.copy(pal.top);
      skyUniforms.uMid.value.copy(pal.mid);
      skyUniforms.uHor.value.copy(pal.hor);
      skyUniforms.uSunDir.value.copy(sunDir);
      skyUniforms.uSunCol.value.copy(pal.sunCol);
      skyUniforms.uSunGlow.value = pal.sunGlow;
      skyUniforms.uMilky.value = pal.milky;
      skyUniforms.uCityGlow.value = cityGlow;
      skyUniforms.uTime.value = st.elapsed;

      // Position blocky sun & moon on the sky dome
      sunGroup.position.copy(sunDir).multiplyScalar(190);
      sunGroup.lookAt(camera.position);
      sunGroup.visible = sunDir.y > -0.14;
      sunMat.color.copy(pal.sunCol);
      sunHaloMat.color.copy(pal.sunCol);

      moonGroup.position.copy(moonDir).multiplyScalar(190);
      moonGroup.lookAt(camera.position);
      moonGroup.visible = moonDir.y > -0.14;

      // Twinkling stars
      const twinkle = 0.88 + 0.12 * Math.sin(st.elapsed * 2.4);
      starMat.opacity = clamp(st.nightFactor * 1.15 - 0.1, 0, 1) * twinkle;
      stars.visible = starMat.opacity > 0.02;

      // Shooting stars at night
      if (st.nightFactor > 0.55) {
        st.shootCooldown -= dt;
        if (st.shootCooldown <= 0) {
          spawnShootingStar();
          st.shootCooldown = 5.5 + Math.random() * 8.0;
        }
      }
      for (let i = st.shootingStars.length - 1; i >= 0; i--) {
        const ss = st.shootingStars[i];
        ss.life += dt;
        ss.mesh.position.addScaledVector(ss.vel, dt);
        ss.mat.opacity = Math.max(0, 1 - ss.life / ss.maxLife);
        if (ss.life >= ss.maxLife) {
          skyGroup.remove(ss.mesh);
          ss.mesh.geometry.dispose();
          ss.mat.dispose();
          st.shootingStars.splice(i, 1);
        }
      }

      // Tint arena clouds by time of day
      for (const cm of st.cloudMats) cm.color.copy(pal.cloud);

      lastApplied = {
        isMars: false,
        bg: pal.hor,
        fog: pal.fog,
        sunCol: pal.sunCol,
        sunInt: pal.sunInt,
        hemiSky: pal.hemiSky,
        hemiGnd: pal.hemiGnd,
        hemiInt: pal.hemiInt,
        fillInt: pal.fillInt,
        sunPos: (sunDir.y > 0.02 ? sunDir : moonDir).clone().multiplyScalar(32)
      };
    }

    // Update registered night lights & glowing windows
    for (const t of st.nightTargets) {
      if (t.mat) {
        if (t.mat.emissive) {
          t.mat.emissive.setHex(t.emissiveHex != null ? t.emissiveHex : 0xffcf70);
          t.mat.emissiveIntensity = lerp(t.dayEmissive || 0.04, t.nightEmissive || 1.15, st.nightFactor);
        } else if (t.dayHex != null && t.nightHex != null) {
          t.mat.color.setHex(t.dayHex).lerp(new THREE.Color(t.nightHex), st.nightFactor);
        }
      }
      if (t.light) {
        t.light.intensity = lerp(t.dayInt || 0, t.nightInt || 1.6, st.nightFactor);
      }
    }

    // HUD clock
    clockEl.classList.remove('hidden');
    const isSchool = ctx.current === 'school';
    const open = computeSchoolOpen(hr);
    const sub = isSchool ? `<span class="dn-sub">${open ? '🏫 OPEN' : '🔒 CLOSED'}</span>` : '';
    clockEl.innerHTML = `<span>${getClockEmoji(hr)}</span><span>${formatClock(hr)}</span>${sub}`;

    // Teacher manual bell button in school arena
    const charName = (M.playerMesh && M.playerMesh()?.userData?.name) || '';
    const showBell = isSchool && charName === 'Herobrine';
    bellBtn.classList.toggle('hidden', !showBell);

    applyBeforeRender();
  }

  function applyBeforeRender() {
    if (!lastApplied) return;
    if (scene.background) scene.background.copy(lastApplied.bg);
    if (scene.fog) scene.fog.color.copy(lastApplied.fog);
    if (sunLight) {
      sunLight.color.copy(lastApplied.sunCol);
      sunLight.intensity = lastApplied.sunInt;
      sunLight.position.copy(lastApplied.sunPos);
    }
    if (hemiLight) {
      hemiLight.color.copy(lastApplied.hemiSky);
      hemiLight.groundColor.copy(lastApplied.hemiGnd);
      hemiLight.intensity = lastApplied.hemiInt;
    }
    if (fillLight) {
      fillLight.intensity = lastApplied.fillInt;
    }
  }

  function update(dt) {
    st.elapsed += dt;
    if (st.bellCooldown > 0) st.bellCooldown = Math.max(0, st.bellCooldown - dt);

    const prevH = st.gameHours;
    if (!st.paused && G.state === 'playing' && ctx.current !== 'parkour') {
      st.gameHours = (st.gameHours + (dt / DAY_LENGTH_SEC) * 24) % 24;
    }

    // School open/close bell crossing detection (08:00 and 18:00)
    const nowOpen = computeSchoolOpen(st.gameHours);
    if (nowOpen !== st.lastOpen) {
      st.lastOpen = nowOpen;
      emitSchoolHours(nowOpen, 'bell');
      if (ctx.current === 'school' && G.state === 'playing') {
        ringSchoolBell(nowOpen ? 'open' : 'close', false);
      }
    }

    // Co-op host time broadcast every 8s
    if (Coop && Coop.active && Coop.isHost && Coop.send) {
      st.syncTimer += dt;
      if (st.syncTimer >= 8) {
        st.syncTimer = 0;
        Coop.send({ t: 'daytime', id: Coop.id, h: Number(st.gameHours.toFixed(3)) });
      }
    }

    computeAndApply(dt);
  }

  function setTimeHours(h, broadcast = false) {
    st.gameHours = ((Number(h) || 0) % 24 + 24) % 24;
    const nowOpen = computeSchoolOpen(st.gameHours);
    if (nowOpen !== st.lastOpen) {
      st.lastOpen = nowOpen;
      emitSchoolHours(nowOpen, 'sync');
    }
    computeAndApply(0.016);
    if (broadcast && Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'daytime', id: Coop.id, h: Number(st.gameHours.toFixed(3)) });
    }
  }

  // Co-op listeners
  if (Coop && Coop.onPacketType) {
    Coop.onPacketType('daytime', (m) => {
      if (Coop.isHost) return;
      if (typeof m.h === 'number' && Number.isFinite(m.h)) {
        st.gameHours = ((m.h % 24) + 24) % 24;
        const nowOpen = computeSchoolOpen(st.gameHours);
        if (nowOpen !== st.lastOpen) {
          st.lastOpen = nowOpen;
          emitSchoolHours(nowOpen, 'sync');
        }
      }
    });
    Coop.onPacketType('hi', () => {
      if (Coop.isHost && Coop.send) {
        Coop.send({ t: 'daytime', id: Coop.id, h: Number(st.gameHours.toFixed(3)) });
      }
    });
    Coop.onPacketType('schoolBell', (m) => {
      if (m.id === Coop.id) return;
      if (ctx.current === 'school') ringSchoolBell(m.r || 'manual', false);
    });
  }

  emitSchoolHours(st.lastOpen, 'init');

  const api = {
    update,
    applyBeforeRender,
    clearArenaBindings,
    scanArenaClouds,
    registerNightLight,
    ringSchoolBell,
    getTimeHours: () => st.gameHours,
    setTimeHours,
    setPaused: (v) => { st.paused = !!v; },
    getNightFactor: () => st.nightFactor,
    isSchoolOpen: () => computeSchoolOpen(st.gameHours)
  };
  window.__mspDayNight = api;
  return api;
}
