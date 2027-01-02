// Wither-only "1, 2 Buckle My Shoe" meme emote (Zeus Studios Monster School)
import * as THREE from '../vendor/three.module.js';

export const BUCKLE_EMOTE_ID = 'buckle_shoe';
export const BUCKLE_EMOTE_DUR = 14.3;

const AUDIO_SRC = 'sounds/ms-memes/buckle-dance.mp3';

// Cached textures & materials
let shadesTex = null;
let grinTex = null;
let fireTex = null;

function makeShadesTexture() {
  if (shadesTex) return shadesTex;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 24;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 64, 24);
  // Pixel "deal with it" sunglasses (black frames + white diagonal glint pixels)
  const px = 4;
  const rows = [
    '1111111111111111',
    '10w00110010w0011',
    '100w01100100w011',
    '1000w11001000w11',
    '0111110000111110',
    '0011100000011100'
  ];
  for (let r = 0; r < rows.length; r++) {
    for (let col = 0; col < rows[r].length; col++) {
      const ch = rows[r][col];
      if (ch === '1') { ctx.fillStyle = '#09090b'; ctx.fillRect(col * px, r * px, px, px); }
      else if (ch === '0') { ctx.fillStyle = '#141418'; ctx.fillRect(col * px, r * px, px, px); }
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
  c.width = 64; c.height = 32;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 64, 32);
  // Big open smiling grin with white top teeth, dark red interior, pink tongue at bottom
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(4, 5);
  ctx.quadraticCurveTo(32, 10, 60, 5);
  ctx.quadraticCurveTo(58, 28, 32, 28);
  ctx.quadraticCurveTo(6, 28, 4, 5);
  ctx.closePath();
  ctx.fillStyle = '#a81212';
  ctx.fill();
  ctx.clip();
  // White upper teeth strip
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(4, 4, 56, 7);
  // Pink/light-red tongue curve at bottom
  ctx.fillStyle = '#ff6b6b';
  ctx.beginPath();
  ctx.ellipse(32, 27, 18, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Crisp black outline
  ctx.beginPath();
  ctx.moveTo(4, 5);
  ctx.quadraticCurveTo(32, 10, 60, 5);
  ctx.quadraticCurveTo(58, 28, 32, 28);
  ctx.quadraticCurveTo(6, 28, 4, 5);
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
  g.addColorStop(0.35, 'rgba(255,140,15,0.98)');
  g.addColorStop(0.72, 'rgba(225,35,5,0.85)');
  g.addColorStop(1, 'rgba(180,20,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  fireTex = new THREE.CanvasTexture(c);
  return fireTex;
}

function makeSneakerMesh() {
  const g = new THREE.Group();
  const redMat = new THREE.MeshLambertMaterial({ color: 0xe3242b });
  const darkRedMat = new THREE.MeshLambertMaterial({ color: 0xb0141a });
  const blkMat = new THREE.MeshLambertMaterial({ color: 0x151518 });
  const whtMat = new THREE.MeshLambertMaterial({ color: 0xf4f4f6 });

  // High-top ankle cuff
  const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.20, 0.24), redMat);
  cuff.position.set(0, 0.14, 0.01);
  g.add(cuff);

  // Main shoe body / toe box protruding forward (+Z)
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.13, 0.36), redMat);
  body.position.set(0, 0.055, 0.08);
  g.add(body);

  // Toe cap accent
  const toe = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.09, 0.11), darkRedMat);
  toe.position.set(0, 0.045, 0.24);
  g.add(toe);

  // White midsole + black outsole
  const mid = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.38), whtMat);
  mid.position.set(0, 0.005, 0.085);
  g.add(mid);
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.265, 0.025, 0.385), blkMat);
  sole.position.set(0, -0.02, 0.085);
  g.add(sole);

  // Black laces & tongue stripe on front
  const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.17, 0.04), blkMat);
  tongue.position.set(0, 0.13, 0.125);
  g.add(tongue);
  for (let i = 0; i < 3; i++) {
    const lace = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, 0.03), blkMat);
    lace.position.set(0, 0.095 + i * 0.042, 0.145);
    g.add(lace);
  }
  // Black Nike-style side swoosh bars
  for (const sx of [-1, 1]) {
    const swoosh = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.045, 0.16), blkMat);
    swoosh.position.set(sx * 0.128, 0.065, 0.08);
    swoosh.rotation.x = 0.18;
    g.add(swoosh);
  }
  return g;
}

export function attachBuckleProps(mesh) {
  if (!mesh || !mesh.userData) return;
  if (mesh.userData._buckleProps) return;
  const parts = mesh.userData.parts;
  if (!parts || !parts.head) return;

  const props = { headGroup: null, shoes: [], hiddenEyes: [] };

  // Hide normal Wither eyes so shades sit cleanly
  for (const e of (parts.eyes || [])) {
    if (e && e.visible) {
      e.visible = false;
      props.hiddenEyes.push(e);
    }
  }

  // Head props: attached directly to parts.head (unit box scaled 0.56)
  const hg = new THREE.Group();
  hg.name = 'buckle_head_props';

  // Pixel black "deal with it" sunglasses
  const shadesMat = new THREE.MeshBasicMaterial({ map: makeShadesTexture(), transparent: true, side: THREE.DoubleSide });
  const shades = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.36), shadesMat);
  shades.position.set(0, 0.05, 0.535);
  hg.add(shades);

  // Side arms of sunglasses wrapping around head
  const templeMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.10, 0.72), templeMat);
    arm.position.set(sx * 0.52, 0.10, 0.18);
    hg.add(arm);
  }

  // Big open red grin with white teeth
  const grinMat = new THREE.MeshBasicMaterial({ map: makeGrinTexture(), transparent: true, side: THREE.DoubleSide });
  const grin = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.34), grinMat);
  grin.position.set(0, -0.27, 0.532);
  hg.add(grin);

  parts.head.add(hg);
  props.headGroup = hg;

  // Red-and-black high-top sneakers on both legs
  const legs = parts.legs || [];
  for (let i = 0; i < Math.min(2, legs.length); i++) {
    const leg = legs[i];
    if (!leg) continue;
    const shoe = makeSneakerMesh();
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
  if (props.headGroup && props.headGroup.parent) {
    props.headGroup.parent.remove(props.headGroup);
  }
  for (const s of props.shoes) {
    if (s.mesh && s.parent) s.parent.remove(s.mesh);
  }
  for (const e of props.hiddenEyes) {
    if (e) e.visible = true;
  }
  // Reset any knee bends we applied
  const parts = mesh.userData.parts;
  if (parts && parts.legs) {
    for (const l of parts.legs) {
      if (l && l.userData && l.userData.knee) {
        l.userData.knee.rotation.set(0, 0, 0);
      }
    }
  }
  delete mesh.userData._buckleProps;
}

// Rocket fire particle pool (world-space)
const fireParticles = [];
let fireScene = null;

export function spawnRocketFire(scene, wx, wy, wz, count = 6, burst = false) {
  if (!scene) return;
  fireScene = scene;
  const mat = new THREE.SpriteMaterial({
    map: makeFireTexture(),
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending
  });
  for (let i = 0; i < count; i++) {
    const sp = new THREE.Sprite(mat.clone());
    const spread = burst ? 0.55 : 0.22;
    sp.position.set(
      wx + (Math.random() - 0.5) * spread,
      wy + (Math.random() - 0.3) * 0.15,
      wz + (Math.random() - 0.5) * spread
    );
    const sz = burst ? (0.55 + Math.random() * 0.55) : (0.38 + Math.random() * 0.42);
    sp.scale.set(sz, sz, 1);
    scene.add(sp);
    fireParticles.push({
      sp,
      vx: (Math.random() - 0.5) * (burst ? 4.2 : 1.4),
      vy: burst ? (-1.2 - Math.random() * 2.5) : (-2.8 - Math.random() * 3.0),
      vz: (Math.random() - 0.5) * (burst ? 4.2 : 1.4),
      age: 0,
      life: burst ? (0.45 + Math.random() * 0.35) : (0.35 + Math.random() * 0.28),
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
  if (leg && leg.userData && leg.userData.knee) {
    leg.userData.knee.rotation.set(angle, 0, 0);
  }
}

function smooth(x) {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
}

// Helper: bouncy side-to-side steps with arms slightly out and hip sway
function applyBouncySteps(mesh, head, arms, legs, t) {
  const beat = t * Math.PI * 3.8; // bouncy step rhythm
  const s = Math.sin(beat);
  const bounce = Math.abs(s);
  mesh.position.y = bounce * 0.14;
  mesh.position.x = Math.sin(beat * 0.5) * 0.12;
  mesh.rotation.x = 0.04;
  mesh.rotation.z = Math.sin(beat * 0.5) * 0.11;
  mesh.rotation.y = Math.sin(beat * 0.5) * 0.14;
  if (head) {
    head.rotation.z = -Math.sin(beat * 0.5) * 0.12;
    head.rotation.y = Math.sin(beat * 0.5) * 0.16;
    head.rotation.x = 0.05;
  }
  // Arms slightly out, bouncing with rhythm
  if (arms[0]) { arms[0].rotation.set(-0.22 + s * 0.18, 0, -0.42 - bounce * 0.12); }
  if (arms[1]) { arms[1].rotation.set(-0.22 - s * 0.18, 0,  0.42 + bounce * 0.12); }
  // Alternating foot lifts (lift L foot, down, lift R)
  const liftR = Math.max(0, s);
  const liftL = Math.max(0, -s);
  if (legs[0]) { legs[0].rotation.set(-liftR * 0.55, 0, -0.06); setKnee(legs[0], liftR * 0.65); }
  if (legs[1]) { legs[1].rotation.set(-liftL * 0.55, 0,  0.06); setKnee(legs[1], liftL * 0.65); }
}

// Helper: bend forward at waist tilted to side ('R' = -1 or 'L' = +1), both arms reaching straight down to that shoe
function applyBendToShoe(mesh, head, arms, legs, dir, phase) {
  // dir = -1 for RIGHT shoe (Wither's right = -X), +1 for LEFT shoe (Wither's left = +X)
  const pulse = Math.sin(phase * Math.PI * 2) * 0.06;
  mesh.position.y = -0.14;
  mesh.position.x = dir * 0.06;
  mesh.rotation.x = 0.56 + pulse;
  mesh.rotation.z = dir * 0.24;
  mesh.rotation.y = -dir * 0.18;
  if (head) {
    head.rotation.x = -0.22;
    head.rotation.z = -dir * 0.16;
    head.rotation.y = dir * 0.12;
  }
  // Knees slightly bent
  if (legs[0]) { legs[0].rotation.set(-0.32, 0, -0.08); setKnee(legs[0], 0.36); }
  if (legs[1]) { legs[1].rotation.set(-0.32, 0,  0.08); setKnee(legs[1], 0.36); }
  // Both arms reaching straight down toward the target shoe
  if (arms[0]) {
    arms[0].rotation.set(-0.95 - pulse, 0, dir === -1 ? -0.08 : 0.42);
  }
  if (arms[1]) {
    arms[1].rotation.set(-0.95 - pulse, 0, dir === -1 ? -0.42 : 0.08);
  }
}

export function applyBucklePose(mesh, t, scene, worldPos) {
  if (!mesh || !mesh.userData) return;
  attachBuckleProps(mesh);
  const parts = mesh.userData.parts;
  if (!parts) return;
  const { head, arms = [], legs = [] } = parts;

  // Reset base transforms cleanly each frame
  mesh.rotation.set(0, 0, 0);
  mesh.position.set(0, 0, 0);
  if (head) head.rotation.set(0, 0, 0);
  for (const a of arms) a.rotation.set(0, 0, 0);
  for (const l of legs) { l.rotation.set(0, 0, 0); setKnee(l, 0); }

  // Timeline (relative to trimmed audio start ≈ video time - 1.0s):
  // 0.00 - 1.00: "One, two" -> bouncy side-to-side steps
  // 1.00 - 2.00: "Buckle my" -> bend RIGHT to RIGHT shoe
  // 2.00 - 3.00: "shoe" -> bouncy side-to-side steps
  // 3.00 - 4.00: "Three, four" -> bend LEFT to LEFT shoe
  // 4.00 - 5.00: "buckle some" -> bouncy side-to-side steps
  // 5.00 - 6.00: "more" -> bend LEFT to LEFT shoe
  // 6.00 - 7.00: "Five" -> bouncy side-to-side steps
  // 7.00 - 8.00: "six" -> bend RIGHT to RIGHT shoe
  // 8.00 - 9.50: "Nike kicks" -> 8.0-8.75 RIGHT leg kick, 8.75-9.50 LEFT leg kick
  // 9.50 - 10.60: "Ooh hoo hoo" -> feet apart, shoulder/torso shimmy
  // 10.60 - 12.00: "That is so fire!" -> completely rigid, arms at sides
  // 12.00 - 13.30: maniacal laugh -> fire burst under sneakers + rocket straight up fast, body rigid
  // 13.30 - 14.30: safe smooth landing back to ground

  if (t < 1.0) {
    applyBouncySteps(mesh, head, arms, legs, t);
  } else if (t < 2.0) {
    applyBendToShoe(mesh, head, arms, legs, -1, t - 1.0);
  } else if (t < 3.0) {
    applyBouncySteps(mesh, head, arms, legs, t);
  } else if (t < 4.0) {
    applyBendToShoe(mesh, head, arms, legs, +1, t - 3.0);
  } else if (t < 5.0) {
    applyBouncySteps(mesh, head, arms, legs, t);
  } else if (t < 6.0) {
    applyBendToShoe(mesh, head, arms, legs, +1, t - 5.0);
  } else if (t < 7.0) {
    applyBouncySteps(mesh, head, arms, legs, t);
  } else if (t < 8.0) {
    applyBendToShoe(mesh, head, arms, legs, -1, t - 7.0);
  } else if (t < 9.5) {
    // "Nike" (8.0..8.75) RIGHT leg straight forward kick; "kicks" (8.75..9.5) LEFT leg straight forward kick
    if (t < 8.75) {
      const p = (t - 8.0) / 0.75;
      const k = Math.sin(p * Math.PI); // smooth quick out-and-back
      mesh.rotation.x = -k * 0.14; // slight lean back for balance
      if (legs[0]) legs[0].rotation.set(-k * 1.35, 0, -0.05); // RIGHT leg straight forward, toe up
      if (legs[1]) legs[1].rotation.set(k * 0.10, 0, 0.05);
      if (arms[0]) arms[0].rotation.set(k * 0.35, 0, -0.35);
      if (arms[1]) arms[1].rotation.set(-k * 0.35, 0,  0.35);
      if (head) head.rotation.y = -k * 0.18;
    } else {
      const p = (t - 8.75) / 0.75;
      const k = Math.sin(p * Math.PI);
      mesh.rotation.x = -k * 0.14;
      if (legs[1]) legs[1].rotation.set(-k * 1.35, 0, 0.05); // LEFT leg straight forward, toe up
      if (legs[0]) legs[0].rotation.set(k * 0.10, 0, -0.05);
      if (arms[0]) arms[0].rotation.set(-k * 0.35, 0, -0.35);
      if (arms[1]) arms[1].rotation.set(k * 0.35, 0,  0.35);
      if (head) head.rotation.y = k * 0.18;
    }
  } else if (t < 10.6) {
    // "Ooh hoo hoo": feet apart, fast shoulder/torso shimmy
    const sh = Math.sin((t - 9.5) * Math.PI * 10);
    mesh.position.y = Math.abs(sh) * 0.06;
    mesh.rotation.y = sh * 0.24;
    mesh.rotation.z = sh * 0.09;
    if (legs[0]) legs[0].rotation.set(0, 0, -0.22);
    if (legs[1]) legs[1].rotation.set(0, 0,  0.22);
    if (arms[0]) arms[0].rotation.set(-0.45 + sh * 0.25, 0, -0.45 - sh * 0.15);
    if (arms[1]) arms[1].rotation.set(-0.45 - sh * 0.25, 0,  0.45 - sh * 0.15);
    if (head) { head.rotation.y = -sh * 0.18; head.rotation.z = sh * 0.12; }
  } else if (t < 12.0) {
    // "That is so fire!": completely rigid, arms straight at sides
    mesh.position.set(0, 0, 0);
    mesh.rotation.set(0, 0, 0);
    if (head) head.rotation.set(0, 0, 0);
    if (arms[0]) arms[0].rotation.set(0, 0, 0);
    if (arms[1]) arms[1].rotation.set(0, 0, 0);
    if (legs[0]) legs[0].rotation.set(0, 0, 0);
    if (legs[1]) legs[1].rotation.set(0, 0, 0);
  } else if (t < 13.3) {
    // Maniacal laugh: fire bursts under sneakers & rockets straight up fast, body rigid!
    const p = (t - 12.0) / 1.3;
    const h = p * p * 12.5; // fast accelerating rocket launch
    mesh.position.set(0, h, 0);
    mesh.rotation.set(0, 0, 0);
    // Spawn fire under both sneakers
    if (scene && worldPos) {
      const burst = p < 0.12;
      spawnRocketFire(scene, worldPos.x - 0.15, worldPos.y + h + 0.05, worldPos.z, burst ? 4 : 2, burst);
      spawnRocketFire(scene, worldPos.x + 0.15, worldPos.y + h + 0.05, worldPos.z, burst ? 4 : 2, burst);
    }
  } else {
    // Safe smooth landing back to his exact spot (no damage, no WASTED, no void death)
    const p = smooth((t - 13.3) / 1.0);
    const h = (1 - p) * 12.5;
    mesh.position.set(0, h, 0);
    mesh.rotation.set(0, 0, 0);
    if (scene && worldPos && p < 0.85 && Math.random() < 0.45) {
      spawnRocketFire(scene, worldPos.x, worldPos.y + h + 0.05, worldPos.z, 1, false);
    }
  }
}

// Dedicated audio controller for local player's buckle emote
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
