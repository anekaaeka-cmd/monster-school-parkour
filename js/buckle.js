// Wither-only "1, 2 Buckle My Shoe" meme emote (Zeus Studios Monster School — matched to ref.mp4)
import * as THREE from '../vendor/three.module.js';

export const BUCKLE_EMOTE_ID = 'buckle_shoe';
export const BUCKLE_EMOTE_DUR = 14.4;

const AUDIO_SRC = 'sounds/ms-memes/buckle-dance.mp3';

// Cached textures
let shadesTex = null;
let grinTex = null;
let fireTex = null;

function makeShadesTexture() {
  if (shadesTex) return shadesTex;
  const c = document.createElement('canvas');
  c.width = 72; c.height = 24;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 72, 24);
  // Bold pixel "deal with it" sunglasses spanning full head width, crisp 3-px diagonal white glare
  const px = 4;
  const rows = [
    '111111111111111111',
    '10w0011000010w0011',
    '100w0110000100w011',
    '1000w1100001000w11',
    '011111000000111110',
    '001110000000011100'
  ];
  for (let r = 0; r < rows.length; r++) {
    for (let col = 0; col < rows[r].length; col++) {
      const ch = rows[r][col];
      if (ch === '1') { ctx.fillStyle = '#070709'; ctx.fillRect(col * px, r * px, px, px); }
      else if (ch === '0') { ctx.fillStyle = '#121216'; ctx.fillRect(col * px, r * px, px, px); }
      else if (ch === 'w') { ctx.fillStyle = '#ffffff'; ctx.fillRect(col * px, r * px, px, px); }
    }
  }
  shadesTex = new THREE.CanvasTexture(c);
  shadesTex.magFilter = THREE.NearestFilter;
  shadesTex.minFilter = THREE.NearestFilter;
  return shadesTex;
}

function makeGrinTexture() {
  if (grinTex) return grinTex;
  const c = document.createElement('canvas');
  c.width = 72; c.height = 34;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 72, 34);
  // Wide open red grin with crisp white upper teeth bar and pink tongue (matches ref.mp4)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(4, 5);
  ctx.quadraticCurveTo(36, 10, 68, 5);
  ctx.quadraticCurveTo(66, 30, 36, 30);
  ctx.quadraticCurveTo(6, 30, 4, 5);
  ctx.closePath();
  ctx.fillStyle = '#b81010';
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(4, 3, 64, 8);
  ctx.fillStyle = '#ff6f6f';
  ctx.beginPath();
  ctx.ellipse(36, 29, 21, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(4, 5);
  ctx.quadraticCurveTo(36, 10, 68, 5);
  ctx.quadraticCurveTo(66, 30, 36, 30);
  ctx.quadraticCurveTo(6, 30, 4, 5);
  ctx.closePath();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#070709';
  ctx.stroke();
  grinTex = new THREE.CanvasTexture(c);
  return grinTex;
}

function makeFireTexture() {
  if (fireTex) return fireTex;
  const c = document.createElement('canvas');
  c.width = 32; c.height = 32;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(16, 16, 2, 16, 16, 15);
  g.addColorStop(0, 'rgba(255,245,140,1)');
  g.addColorStop(0.35, 'rgba(255,130,15,0.98)');
  g.addColorStop(0.72, 'rgba(225,25,5,0.88)');
  g.addColorStop(1, 'rgba(180,15,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  fireTex = new THREE.CanvasTexture(c);
  return fireTex;
}

// Big, chunky red-and-black Nike high-top sneaker (matches ref.mp4 oversized red kicks)
function makeSneakerMesh(side) {
  const g = new THREE.Group();
  const redMat = new THREE.MeshLambertMaterial({ color: 0xe62026 });
  const darkRedMat = new THREE.MeshLambertMaterial({ color: 0xb01218 });
  const blkMat = new THREE.MeshLambertMaterial({ color: 0x151518 });
  const whtMat = new THREE.MeshLambertMaterial({ color: 0xf6f6f8 });

  // High-top collar
  const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.28), redMat);
  cuff.position.set(0, 0.16, 0.02);
  g.add(cuff);

  // Chunky elongated red shoe body protruding forward (+Z)
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.15, 0.50), redMat);
  body.position.set(0, 0.07, 0.15);
  g.add(body);

  // Rounded-feel toe cap
  const toe = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.10, 0.15), darkRedMat);
  toe.position.set(0, 0.055, 0.38);
  g.add(toe);

  // Crisp white midsole + black outsole
  const mid = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.54), whtMat);
  mid.position.set(0, 0.005, 0.16);
  g.add(mid);
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.03, 0.55), blkMat);
  sole.position.set(0, -0.025, 0.16);
  g.add(sole);

  // Black tongue + laces on front
  const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.20, 0.05), blkMat);
  tongue.position.set(0, 0.15, 0.16);
  g.add(tongue);
  for (let i = 0; i < 3; i++) {
    const lace = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.026, 0.04), blkMat);
    lace.position.set(0, 0.10 + i * 0.048, 0.21);
    g.add(lace);
  }
  // Black side swoosh accents
  for (const sx of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.055, 0.24), blkMat);
    sw.position.set(sx * 0.155, 0.08, 0.14);
    sw.rotation.x = 0.15;
    g.add(sw);
  }
  // Angle toes outward just like in ref.mp4 (right shoe -34 deg, left shoe +34 deg)
  g.rotation.y = side * 0.60;
  return g;
}

// Split Wither's straight arms into upper arm + elbow + forearm so he can put hands on hips
// and do the bent-elbow gesture cleanly; restored 100% on detach.
function attachElbowArms(arms) {
  const saved = [];
  for (let i = 0; i < Math.min(2, arms.length); i++) {
    const arm = arms[i];
    if (!arm || arm.userData._buckleElbow) continue;
    const origChild = arm.children[0];
    if (!origChild || !origChild.isMesh) continue;
    origChild.visible = false;

    const sx = origChild.scale.x || 0.15;
    const sy = origChild.scale.y || 0.84;
    const sz = origChild.scale.z || 0.15;
    const half = sy * 0.5;
    const mat = origChild.material;

    const upper = new THREE.Mesh(origChild.geometry, mat);
    upper.scale.set(sx, half + 0.02, sz);
    upper.position.set(0, -half * 0.5, 0);
    arm.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -half, 0);
    arm.add(elbow);

    const lower = new THREE.Mesh(origChild.geometry, mat);
    lower.scale.set(sx, half + 0.02, sz);
    lower.position.set(0, -half * 0.5, 0);
    elbow.add(lower);

    arm.userData._buckleElbow = elbow;
    saved.push({ arm, origChild, upper, elbow });
  }
  return saved;
}

function detachElbowArms(saved) {
  if (!saved) return;
  for (const s of saved) {
    if (s.upper && s.arm) s.arm.remove(s.upper);
    if (s.elbow && s.arm) s.arm.remove(s.elbow);
    if (s.origChild) s.origChild.visible = true;
    if (s.arm && s.arm.userData) delete s.arm.userData._buckleElbow;
  }
}

export function attachBuckleProps(mesh) {
  if (!mesh || !mesh.userData) return;
  if (mesh.userData._buckleProps) return;
  const parts = mesh.userData.parts;
  if (!parts || !parts.head) return;

  const props = {
    headGroup: null,
    shoes: [],
    hiddenEyes: [],
    elbowArms: [],
    baseHeadPos: parts.head.position.clone(),
    baseHeadScale: parts.head.scale.clone()
  };

  for (const e of (parts.eyes || [])) {
    if (e && e.visible) {
      e.visible = false;
      props.hiddenEyes.push(e);
    }
  }

  // Head props attached directly to parts.head (unit box scaled 0.56)
  const hg = new THREE.Group();
  hg.name = 'buckle_head_props';

  const shadesMat = new THREE.MeshBasicMaterial({ map: makeShadesTexture(), transparent: true, side: THREE.DoubleSide });
  const shades = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.38), shadesMat);
  shades.position.set(0, 0.06, 0.538);
  hg.add(shades);

  const templeMat = new THREE.MeshBasicMaterial({ color: 0x070709 });
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.11, 0.76), templeMat);
    arm.position.set(sx * 0.525, 0.11, 0.17);
    hg.add(arm);
  }

  const grinMat = new THREE.MeshBasicMaterial({ map: makeGrinTexture(), transparent: true, side: THREE.DoubleSide });
  const grin = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.37), grinMat);
  grin.position.set(0, -0.28, 0.535);
  hg.add(grin);

  parts.head.add(hg);
  props.headGroup = hg;

  // Elbow-jointed arms for hands-on-hips & cool bent-arm gesture
  props.elbowArms = attachElbowArms(parts.arms || []);

  // Big outward-angled red-and-black sneakers
  const legs = parts.legs || [];
  for (let i = 0; i < Math.min(2, legs.length); i++) {
    const leg = legs[i];
    if (!leg) continue;
    const side = i === 0 ? -1 : 1; // legs[0] = right (-X), legs[1] = left (+X)
    const shoe = makeSneakerMesh(side);
    const knee = leg.userData && leg.userData.knee;
    const legLen = (leg.userData && leg.userData.legLen) || 0.94;
    if (knee) {
      shoe.position.set(0, -(legLen * 0.5) + 0.03, 0);
      knee.add(shoe);
      props.shoes.push({ parent: knee, mesh: shoe });
    } else {
      shoe.position.set(0, -legLen + 0.03, 0);
      leg.add(shoe);
      props.shoes.push({ parent: leg, mesh: shoe });
    }
  }

  mesh.userData._buckleProps = props;
}

export function detachBuckleProps(mesh) {
  if (!mesh || !mesh.userData || !mesh.userData._buckleProps) return;
  const props = mesh.userData._buckleProps;
  const parts = mesh.userData.parts;
  if (props.headGroup && props.headGroup.parent) {
    props.headGroup.parent.remove(props.headGroup);
  }
  if (parts && parts.head) {
    if (props.baseHeadPos) parts.head.position.copy(props.baseHeadPos);
    if (props.baseHeadScale) parts.head.scale.copy(props.baseHeadScale);
  }
  detachElbowArms(props.elbowArms);
  for (const s of props.shoes) {
    if (s.mesh && s.parent) s.parent.remove(s.mesh);
  }
  for (const e of props.hiddenEyes) {
    if (e) e.visible = true;
  }
  if (parts && parts.legs) {
    for (const l of parts.legs) {
      if (l && l.userData && l.userData.knee) l.userData.knee.rotation.set(0, 0, 0);
    }
  }
  mesh.scale.set(1, 1, 1);
  delete mesh.userData._buckleProps;
}

// Rocket fire particle pool
const fireParticles = [];

export function spawnRocketFire(scene, wx, wy, wz, count = 6, burst = false) {
  if (!scene) return;
  const mat = new THREE.SpriteMaterial({
    map: makeFireTexture(),
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending
  });
  for (let i = 0; i < count; i++) {
    const sp = new THREE.Sprite(mat.clone());
    const spread = burst ? 0.65 : 0.25;
    sp.position.set(
      wx + (Math.random() - 0.5) * spread,
      wy + (Math.random() - 0.3) * 0.15,
      wz + (Math.random() - 0.5) * spread
    );
    const sz = burst ? (0.65 + Math.random() * 0.6) : (0.42 + Math.random() * 0.45);
    sp.scale.set(sz, sz, 1);
    scene.add(sp);
    fireParticles.push({
      sp,
      vx: (Math.random() - 0.5) * (burst ? 4.8 : 1.5),
      vy: burst ? (-1.2 - Math.random() * 2.5) : (-2.8 - Math.random() * 3.0),
      vz: (Math.random() - 0.5) * (burst ? 4.8 : 1.5),
      age: 0,
      life: burst ? (0.48 + Math.random() * 0.35) : (0.35 + Math.random() * 0.28),
      baseScale: sz
    });
  }
}

export function updateRocketFire(dt) {
  for (let i = fireParticles.length - 1; i >= 0; i--) {
    const p = fireParticles[i];
    p.age += dt;
    if (p.age >= p.life) {
      if (p.sp.parent) p.sp.parent.remove(p.sp);
      if (p.sp.material) p.sp.material.dispose();
      fireParticles.splice(i, 1);
      continue;
    }
    const k = p.age / p.life;
    p.sp.position.x += p.vx * dt;
    p.sp.position.y += p.vy * dt;
    p.sp.position.z += p.vz * dt;
    p.sp.material.opacity = Math.max(0, 1 - k * k);
    const sc = p.baseScale * (1 + k * 0.9);
    p.sp.scale.set(sc, sc, 1);
  }
}

function setKnee(leg, angle) {
  if (leg && leg.userData && leg.userData.knee) leg.userData.knee.rotation.set(angle, 0, 0);
}

function setElbow(arm, rx, rz) {
  const el = arm && arm.userData && arm.userData._buckleElbow;
  if (el) el.rotation.set(rx, 0, rz);
}

// Keyframe interpolation helper for exact ref.mp4 beat matching!
// Each keyframe: [t, headZ, headX, headSy, bodyY, bodySy, bodyZ, hipSway]
//   headZ: side tilt (+ = viewer-left / Wither-right? Note: facing +Z, +Z rot tilts top-of-head toward -X = viewer's LEFT!)
//   headX: nod forward (+ = nod down)
//   headSy: vertical stretch of head (1.0 normal, 0.55 squashed flat, 1.55 Zeus-stretched tall!)
//   bodyY: vertical bounce/squash offset
//   bodySy: overall vertical squash/stretch
//   bodyZ: upper body side lean
//   hipSway: leg/stance sway
const DANCE_KEYS = [
  // t=0.00 (V=1.00): deep squash forward, tilted slightly right
  [0.00, -0.18,  0.42, 0.65, -0.18, 0.84, -0.06,  0.00],
  // t=0.30 (V=1.30): quick bounce up
  [0.30,  0.12,  0.05, 1.05,  0.02, 1.02,  0.04,  0.05],
  // t=0.50 (V=1.50): squash dip
  [0.50, -0.08,  0.30, 0.72, -0.14, 0.88, -0.04, -0.04],
  // t=0.75 (V=1.75): tall stretch, big head tilt toward viewer-left (+Z)
  [0.75,  0.38, -0.05, 1.24,  0.04, 1.05,  0.08,  0.08],
  // t=1.25 (V=2.25): sharp squash & tilt right
  [1.25, -0.30,  0.22, 0.70, -0.12, 0.88, -0.08, -0.06],
  // t=1.50 (V=2.50): pop up tall, tilt viewer-left
  [1.50,  0.26, -0.04, 1.20,  0.04, 1.04,  0.06,  0.06],
  // t=2.00 (V=3.00): bounce dip
  [2.00, -0.16,  0.18, 0.82, -0.10, 0.90, -0.05, -0.05],
  // t=2.50 (V=3.50): squash dip leaning viewer-left
  [2.50,  0.22,  0.24, 0.76, -0.12, 0.88,  0.06,  0.06],
  // t=3.00 (V=4.00): tall stretch, dramatic head tilt viewer-right (-Z)!
  [3.00, -0.32, -0.06, 1.38,  0.06, 1.06, -0.08, -0.08],
  // t=3.50 (V=4.50): bounce dip
  [3.50, -0.12,  0.20, 0.84, -0.10, 0.91, -0.04, -0.04],
  // t=4.25 (V=5.25): tall stretch, dramatic head tilt viewer-left (+Z)!
  [4.25,  0.38, -0.06, 1.36,  0.06, 1.06,  0.09,  0.09],
  // t=4.75 (V=5.75): dip center
  [4.75,  0.06,  0.22, 0.82, -0.10, 0.90,  0.02,  0.02],
  // t=5.25 (V=6.25): deep squash leaning right
  [5.25, -0.22,  0.30, 0.74, -0.14, 0.87, -0.07, -0.06],
  // t=5.50 (V=6.50): bounce tilting viewer-left with nod
  [5.50,  0.26,  0.18, 0.96, -0.04, 0.96,  0.07,  0.06],
  // t=6.25 (V=7.25): huge tall stretch tilting viewer-left (+Z)
  [6.25,  0.42, -0.06, 1.44,  0.07, 1.07,  0.10,  0.09],
  // t=6.75 (V=7.75): quick dip
  [6.75,  0.10,  0.22, 0.80, -0.10, 0.90,  0.03,  0.03],
  // t=7.25 (V=8.25): pop up slight tilt right
  [7.25, -0.24,  0.02, 1.16,  0.02, 1.02, -0.06, -0.06],
  // t=7.50 (V=8.50): super flat squash tilted slightly right (matches V=8.50!)
  [7.50, -0.26,  0.28, 0.56, -0.16, 0.84, -0.05, -0.05],
  // t=8.00 (V=9.00): pop up
  [8.00,  0.18,  0.04, 1.10,  0.02, 1.02,  0.05,  0.05],
  // t=8.50 (V=9.50): dip
  [8.50, -0.14,  0.24, 0.78, -0.11, 0.90, -0.04, -0.04],
  // t=9.25 (V=10.25): HUGE tall stretch tilted viewer-right (-Z) (matches V=10.25!)
  [9.25, -0.44, -0.08, 1.54,  0.08, 1.08, -0.10, -0.09],
  // t=9.65 (V=10.65): return upright for laugh
  [9.65,  0.00,  0.00, 1.00,  0.00, 1.00,  0.00,  0.00],
];

function sampleDanceKeys(t) {
  if (t <= DANCE_KEYS[0][0]) return DANCE_KEYS[0];
  const last = DANCE_KEYS[DANCE_KEYS.length - 1];
  if (t >= last[0]) return last;
  for (let i = 0; i < DANCE_KEYS.length - 1; i++) {
    const a = DANCE_KEYS[i], b = DANCE_KEYS[i + 1];
    if (t >= a[0] && t <= b[0]) {
      let u = (t - a[0]) / Math.max(0.001, b[0] - a[0]);
      u = u * u * (3 - 2 * u); // smoothstep
      const out = [t];
      for (let k = 1; k < a.length; k++) out.push(a[k] + (b[k] - a[k]) * u);
      return out;
    }
  }
  return last;
}

function smooth(x) {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
}

// Hands-on-hips diamond pose (iconic throughout ref.mp4 1.0s..10.5s!)
function applyHandsOnHips(arms) {
  // arms[0] is at -X (Wither's right), arms[1] is at +X (Wither's left)
  // Upper arm angles outward, elbow bends inward so hands rest on hips!
  if (arms[0]) {
    arms[0].rotation.set(-0.08, 0, -0.68);
    setElbow(arms[0], -0.10, 1.28);
  }
  if (arms[1]) {
    arms[1].rotation.set(-0.08, 0, 0.68);
    setElbow(arms[1], -0.10, -1.28);
  }
}

export function applyBucklePose(mesh, t, scene, worldPos) {
  if (!mesh || !mesh.userData) return;
  attachBuckleProps(mesh);
  const parts = mesh.userData.parts;
  const props = mesh.userData._buckleProps;
  if (!parts || !props) return;
  const { head, arms = [], legs = [] } = parts;

  // Reset cleanly every frame
  mesh.rotation.set(0, 0, 0);
  mesh.position.set(0, 0, 0);
  mesh.scale.set(1, 1, 1);
  if (head) {
    head.position.copy(props.baseHeadPos);
    head.scale.copy(props.baseHeadScale);
    head.rotation.set(0, 0, 0);
  }
  for (const a of arms) { a.rotation.set(0, 0, 0); setElbow(a, 0, 0); }
  for (const l of legs) { l.rotation.set(0, 0, 0); setKnee(l, 0); }

  if (t < 9.65) {
    // PHASE 1 (V=1.00..10.65): Hands-on-hips bouncy squash-and-stretch + dramatic head tilts!
    const [, headZ, headX, headSy, bodyY, bodySy, bodyZ, hipSway] = sampleDanceKeys(t);

    // Squash & stretch body while keeping sneakers grounded
    const bodySx = 1 / Math.sqrt(Math.max(0.5, bodySy));
    mesh.scale.set(bodySx, bodySy, bodySx);
    mesh.position.set(hipSway * 0.45, Math.max(-0.06, bodyY * 0.25), 0);
    mesh.rotation.z = bodyZ;

    // Hands planted on hips!
    applyHandsOnHips(arms);

    // Legs planted in stance, subtle knee flex on squats & sway with hips
    const squat = Math.max(0, (1 - bodySy) * 2.2);
    if (legs[0]) { legs[0].rotation.set(-squat * 0.45, 0, -0.14 - hipSway * 0.5); setKnee(legs[0], squat * 0.55); }
    if (legs[1]) { legs[1].rotation.set(-squat * 0.45, 0,  0.14 - hipSway * 0.5); setKnee(legs[1], squat * 0.55); }

    // Expressive squash/stretch head with big side tilt
    if (head) {
      const hs = props.baseHeadScale;
      const headSx = 1 / Math.sqrt(Math.max(0.45, headSy));
      head.scale.set(hs.x * headSx, hs.y * headSy, hs.z * headSx);
      // Offset head Y so bottom of head stays attached to neck when stretching/squashing
      head.position.y = props.baseHeadPos.y + (headSy - 1) * hs.y * 0.46;
      head.rotation.set(headX, hipSway * 0.4, headZ);
    }
  } else if (t < 10.90) {
    // PHASE 2 (V=10.65..11.90 "Ooh hoo hoo"): Rapid cartoon vertical squash-and-stretch laugh!
    // Matches V=11.00 (super flat wide squash) <-> V=11.25 (super tall skinny stretch)
    const phase = (t - 9.65) * Math.PI * 2.857; // hits max flat squash at t=10.00 (V=11.00) & max tall stretch at t=10.35
    const wave = -Math.cos(phase); // -1 at t=9.65, +1 at t=10.00 (squash!), -1 at t=10.25 (stretch!)
    const headSy = wave > 0 ? (1 - wave * 0.48) : (1 - wave * 0.55); // 0.52 flat <-> 1.55 tall!
    const bodySy = wave > 0 ? (1 - wave * 0.30) : (1 - wave * 0.16);
    const bodySx = 1 / Math.sqrt(bodySy);

    mesh.scale.set(bodySx, bodySy, bodySx);
    if (head) {
      const hs = props.baseHeadScale;
      const hSx = 1 / Math.sqrt(headSy);
      head.scale.set(hs.x * hSx, hs.y * headSy, hs.z * hSx);
      head.position.y = props.baseHeadPos.y + (headSy - 1) * hs.y * 0.46;
    }
    // Arms slightly bent at sides bouncing with the laugh
    const armOut = 0.22 + Math.max(0, wave) * 0.30;
    if (arms[0]) { arms[0].rotation.set(0, 0, -armOut); setElbow(arms[0], 0, armOut * 0.9); }
    if (arms[1]) { arms[1].rotation.set(0, 0,  armOut); setElbow(arms[1], 0, -armOut * 0.9); }
    if (legs[0]) legs[0].rotation.set(0, 0, -0.10);
    if (legs[1]) legs[1].rotation.set(0, 0,  0.10);
  } else if (t < 12.50) {
    // PHASE 3 (V=11.90..13.50 "That is so fire!"): Upright cool pose — right arm out bent at elbow, left arm straight down!
    // Matches V=12.25 and V=13.00!
    const bob = Math.sin((t - 10.90) * Math.PI * 3.5);
    const headSy = 1.0 + Math.max(0, bob) * 0.24;
    if (head) {
      const hs = props.baseHeadScale;
      const hSx = 1 / Math.sqrt(headSy);
      head.scale.set(hs.x * hSx, hs.y * headSy, hs.z * hSx);
      head.position.y = props.baseHeadPos.y + (headSy - 1) * hs.y * 0.46;
    }
    // Right arm (arms[0], viewer's left) raised out to side with forearm hanging straight down (90 deg elbow!)
    if (arms[0]) {
      arms[0].rotation.set(0, 0, -1.42);
      setElbow(arms[0], 0, 1.42);
    }
    // Left arm straight down at side
    if (arms[1]) {
      arms[1].rotation.set(0, 0, 0.04);
      setElbow(arms[1], 0, 0);
    }
    if (legs[0]) legs[0].rotation.set(0, 0, -0.08);
    if (legs[1]) legs[1].rotation.set(0, 0,  0.08);
  } else if (t < 12.95) {
    // PHASE 4 (V=13.50..13.95): Deep spring-coil squash ALL the way down onto his sneakers! (Matches V=13.75!)
    const p = smooth((t - 12.50) / 0.30);
    const sy = 1.0 - p * 0.62; // squashes down to 0.38 height!
    const sx = 1.0 + p * 0.42;
    mesh.scale.set(sx, sy, sx);
    if (head) {
      const hs = props.baseHeadScale;
      head.scale.set(hs.x * (1 + p * 0.15), hs.y * (1 - p * 0.25), hs.z);
      head.position.y = props.baseHeadPos.y - p * 0.15;
    }
    if (arms[0]) { arms[0].rotation.set(0, 0, 0); }
    if (arms[1]) { arms[1].rotation.set(0, 0, 0); }
  } else if (t < 13.75) {
    // PHASE 5 (V=13.95..14.75): BOOM! Explosion/fire under sneakers + ROCKETS STRAIGHT UP UPSIDE-DOWN WITH ARMS SPREAD WIDE!
    // Matches V=14.00, V=14.25, V=14.50!
    const p = (t - 12.95) / 0.80;
    const h = p * p * 11.5;
    const flip = smooth(Math.min(1, p * 4.5)); // quickly flips upside-down on launch!
    mesh.position.set(0, h + flip * 1.85, 0);
    mesh.rotation.z = flip * Math.PI; // upside-down rocket!
    // Arms flung wide out like a starfish/T-pose (matches V=14.25!)
    if (arms[0]) { arms[0].rotation.set(0, 0, -1.35); setElbow(arms[0], 0, 0); }
    if (arms[1]) { arms[1].rotation.set(0, 0,  1.35); setElbow(arms[1], 0, 0); }
    if (legs[0]) legs[0].rotation.set(0, 0, -0.18);
    if (legs[1]) legs[1].rotation.set(0, 0,  0.18);

    if (scene && worldPos) {
      const burst = p < 0.18;
      spawnRocketFire(scene, worldPos.x - 0.18, worldPos.y + h + 0.1, worldPos.z, burst ? 5 : 2, burst);
      spawnRocketFire(scene, worldPos.x + 0.18, worldPos.y + h + 0.1, worldPos.z, burst ? 5 : 2, burst);
    }
  } else {
    // PHASE 6 (13.75..14.40): Smoothly flips upright and lands safely back at his exact spot (no damage, no WASTED!)
    const p = smooth((t - 13.75) / 0.65);
    const h = (1 - p) * 11.5;
    const flip = 1 - smooth(Math.min(1, p * 1.8));
    mesh.position.set(0, h + flip * 1.85, 0);
    mesh.rotation.z = flip * Math.PI;
    if (arms[0]) arms[0].rotation.set(0, 0, -(1 - p) * 1.1);
    if (arms[1]) arms[1].rotation.set(0, 0,  (1 - p) * 1.1);
    if (scene && worldPos && p < 0.8 && Math.random() < 0.4) {
      spawnRocketFire(scene, worldPos.x, worldPos.y + h + 0.1, worldPos.z, 1, false);
    }
  }
}

// Dedicated audio controller
let buckleAudio = null;

export function startBuckleAudio(M) {
  stopBuckleAudio();
  try {
    const muted = M && M.AudioSys && M.AudioSys.muted;
    buckleAudio = new Audio(AUDIO_SRC);
    buckleAudio.volume = muted ? 0 : 0.85;
    buckleAudio.currentTime = 0;
    const pr = buckleAudio.play();
    if (pr && pr.catch) pr.catch(() => {});
  } catch (e) {}
}

export function stopBuckleAudio() {
  if (buckleAudio) {
    try {
      buckleAudio.pause();
      buckleAudio.currentTime = 0;
    } catch (e) {}
    buckleAudio = null;
  }
}
