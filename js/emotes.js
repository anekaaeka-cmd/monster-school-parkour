// Emotes system for Monster School Infinite Parkour (solo + co-op synced)
import * as THREE from '../vendor/three.module.js';
import { BUCKLE_EMOTE_ID, BUCKLE_EMOTE_DUR, applyBucklePose, detachBuckleProps, updateRocketFire, startBuckleAudio, stopBuckleAudio } from './buckle.js';

export const EMOTES = [
  { id: 'wave',     ico: '👋', label: 'Wave',     dur: 2.6, loop: false },
  { id: 'dance',    ico: '💃', label: 'Dance',    dur: 4.5, loop: false },
  { id: 'laugh',    ico: '😂', label: 'Laugh',    dur: 2.8, loop: false },
  { id: 'facepalm', ico: '🤦', label: 'Facepalm', dur: 2.4, loop: false },
  { id: 'sit',      ico: '🪑', label: 'Sit',      dur: 20,  loop: true  },
  { id: 'cheer',    ico: '🙌', label: 'Cheer',    dur: 2.8, loop: false },
  { id: 'flex',     ico: '💪', label: 'Flex',     dur: 3.0, loop: false },
  { id: 'sleep',    ico: '😴', label: 'Sleep',    dur: 20,  loop: true  },
  { id: BUCKLE_EMOTE_ID, ico: '👟', label: 'Buckle Shoe', dur: BUCKLE_EMOTE_DUR, loop: false, onlyChar: 'Wither Skeleton' }
];

const BY_ID = Object.fromEntries(EMOTES.map(e => [e.id, e]));
BY_ID.bunker_dance = { id: 'bunker_dance', ico: '🪩', label: 'Bunker Disco', dur: 30, loop: true };


/* ---- Face parts follow the head ----
   Eye patches (and the Slime's inner core, mouth, glasses) are children of the
   character root, not of the head mesh. When an emote turns the head, those
   parts used to stay put, so eyes slid off the face, sank into the head or
   floated beside it, and the Slime's outer shell turned while its face stayed
   still. Here they are rotated around the head's centre by the head's own
   rotation, without changing the model hierarchy (other code relies on it). */
const _faceV = new THREE.Vector3();
const _faceQ = new THREE.Quaternion();

function faceFollowers(mesh, parts) {
  const head = parts.head;
  const eyes = new Set(parts.eyes || []);
  const limbs = new Set([...(parts.arms || []), ...(parts.legs || []), ...(parts.tentacles || [])]);
  const isSlime = mesh.userData && mesh.userData.name === 'Slime';
  const out = [];
  for (const c of mesh.children) {
    if (c === head || limbs.has(c)) continue;
    if (eyes.has(c)) { out.push(c); continue; }
    if (isSlime) { out.push(c); continue; } // inner core + mouth cube
    // glasses / extra eye overlays: flat planes on the front of the head
    if (c.isMesh && c.geometry && c.geometry.type === 'PlaneGeometry' && head) {
      const hs = head.scale.y || 0.5;
      if (Math.abs(c.position.y - head.position.y) < hs * 0.8 && c.position.z > head.position.z) out.push(c);
    }
  }
  return out;
}

function syncFaceToHead(mesh) {
  const parts = mesh && mesh.userData && mesh.userData.parts;
  if (!parts || !parts.head || parts.head === mesh) return;
  const head = parts.head;
  const q = head.quaternion;
  for (const o of faceFollowers(mesh, parts)) {
    let b = o.userData._emoteFaceBase;
    if (!b) {
      b = o.userData._emoteFaceBase = { p: o.position.clone(), q: o.quaternion.clone() };
    }
    _faceV.copy(b.p).sub(head.position).applyQuaternion(q).add(head.position);
    o.position.copy(_faceV);
    _faceQ.copy(q).multiply(b.q);
    o.quaternion.copy(_faceQ);
  }
}

function restoreFaceParts(mesh) {
  if (!mesh) return;
  mesh.traverse(o => {
    const b = o.userData && o.userData._emoteFaceBase;
    if (!b) return;
    o.position.copy(b.p);
    o.quaternion.copy(b.q);
    delete o.userData._emoteFaceBase;
  });
}

/* ---- Wither Skeleton elbows (dance only) ----
   The Wither's arms are single boxes. For his crossed-arms dance we split each
   arm into upper arm + forearm with an elbow joint, like the knee split for legs,
   and put the original box back when the emote ends, so every other animation
   (and lift.js) still sees the normal one-piece arm. */
let ARM_GEO_UPPER = null, ARM_GEO_LOWER = null;
function armHalfGeometry(meshGeo, upper) {
  const geo = meshGeo.clone();
  const uv = geo.attributes.uv, nrm = geo.attributes.normal;
  if (uv && nrm) {
    for (let i = 0; i < uv.count; i++) {
      if (Math.abs(nrm.getY(i)) < 0.5) {
        const v = uv.getY(i);
        uv.setY(i, upper ? 0.5 + v * 0.5 : v * 0.5);
      }
    }
    uv.needsUpdate = true;
  }
  return geo;
}
function splitWitherArms(mesh) {
  const parts = mesh.userData && mesh.userData.parts;
  if (!parts || !parts.arms) return;
  for (const arm of parts.arms) {
    if (arm.userData._elbow) continue;
    const orig = arm.children.find(o => o.isMesh && !o.userData._elbowPiece);
    if (!orig) continue;
    if (!ARM_GEO_UPPER) { ARM_GEO_UPPER = armHalfGeometry(orig.geometry, true); ARM_GEO_LOWER = armHalfGeometry(orig.geometry, false); }
    const L = orig.scale.y, sx = orig.scale.x, sz = orig.scale.z;
    const half = L / 2;
    const ov = Math.min(0.03, half * 0.12);
    orig.visible = false;
    const upper = new THREE.Mesh(ARM_GEO_UPPER, orig.material);
    upper.scale.set(sx, half + ov, sz);
    upper.position.copy(orig.position);
    upper.position.y = orig.position.y + L / 2 - (half + ov) / 2;
    upper.userData._elbowPiece = true;
    upper.castShadow = orig.castShadow;
    arm.add(upper);
    const elbow = new THREE.Group();
    elbow.position.set(orig.position.x, orig.position.y + L / 2 - half, orig.position.z);
    arm.add(elbow);
    const fore = new THREE.Mesh(ARM_GEO_LOWER, orig.material);
    fore.scale.set(sx * 1.02, half + ov, sz * 1.02);
    fore.position.set(0, -(half + ov) / 2 + ov * 0.5, 0);
    fore.userData._elbowPiece = true;
    fore.castShadow = orig.castShadow;
    elbow.add(fore);
    arm.userData._elbow = elbow;
    arm.userData._elbowOrig = orig;
    arm.userData._elbowUpper = upper;
  }
}
function restoreWitherArms(mesh) {
  const parts = mesh && mesh.userData && mesh.userData.parts;
  if (!parts || !parts.arms) return;
  for (const arm of parts.arms) {
    const elbow = arm.userData && arm.userData._elbow;
    if (!elbow) continue;
    const orig = arm.userData._elbowOrig;
    const upper = arm.userData._elbowUpper;
    // skins may have re-coloured the pieces while dancing; carry that back
    if (orig && upper) orig.material = upper.material;
    if (upper) arm.remove(upper);
    arm.remove(elbow);
    if (orig) orig.visible = true;
    delete arm.userData._elbow;
    delete arm.userData._elbowOrig;
    delete arm.userData._elbowUpper;
  }
}

export function applyEmotePose(mesh, emoteId, elapsed, dt, scene, worldPos) {
  if (emoteId === BUCKLE_EMOTE_ID) {
    applyBucklePose(mesh, elapsed, scene, worldPos);
    return;
  }
  if (!mesh || !emoteId) return;
  const parts = mesh.userData && mesh.userData.parts;
  if (!parts) return;
  if (emoteId !== 'dance' || mesh.userData.name !== 'Wither Skeleton') restoreWitherArms(mesh);
  const head = parts.head;
  const arms = parts.arms || [];
  const legs = parts.legs || [];
  const t = elapsed;

  // Reset subtle offsets we may have touched
  mesh.rotation.x = 0;
  mesh.rotation.z = 0;
  if (emoteId === 'dance') { mesh.rotation.y = 0; mesh.position.x = 0; }
  if (head) { head.rotation.x = 0; head.rotation.y = 0; head.rotation.z = 0; }

  switch (emoteId) {
    case 'wave': {
      if (arms[1]) {
        arms[1].rotation.x = -Math.PI * 0.85;
        arms[1].rotation.z = 0.25 + Math.sin(t * 11) * 0.42;
      }
      if (arms[0]) { arms[0].rotation.x = 0.12; arms[0].rotation.z = -0.1; }
      if (head) head.rotation.z = Math.sin(t * 5.5) * 0.12;
      break;
    }
    case 'dance': {
      // Each character has its own dance. All are smooth sine/cosine motions,
      // eased in from idle at the start and back out at the end, and driven by
      // elapsed time t (advanced by the real frame delta), so they stay smooth
      // at any frame rate.
      const dur = 4.5;
      const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
      const w = Math.min(ease(t / 0.45), 1 - ease((t - (dur - 0.55)) / 0.55));
      const who = (mesh.userData && mesh.userData.name) || '';
      const legsZ = (i, v) => { if (legs[i]) legs[i].rotation.z = v * w; };
      const bob = (speed, amp) => (0.5 - 0.5 * Math.cos(t * speed)) * amp * w;
      switch (who) {
        case 'Wither Skeleton': {
          // Cool and still: arms bent at the elbow and crossed on the chest
          // (upper arms down along the body, forearms folded across), only the head nods to the beat
          const beat = t * 6.0;
          splitWitherArms(mesh);
          // upper arms: hang down, angled a little forward and inward
          if (arms[0]) { arms[0].rotation.x = -0.42 * w; arms[0].rotation.z = 0.10 * w; }
          if (arms[1]) { arms[1].rotation.x = -0.42 * w; arms[1].rotation.z = -0.10 * w; }
          // forearms: swing inward across the chest; the right one rides slightly
          // higher and further forward so the two visibly cross
          const e0 = arms[0] && arms[0].userData._elbow;
          const e1 = arms[1] && arms[1].userData._elbow;
          if (e0) { e0.rotation.set(-0.10 * w, 0, (Math.PI / 2 - 0.22) * w); }
          if (e1) { e1.rotation.set(-0.32 * w, 0, -(Math.PI / 2 + 0.12) * w); }
          if (!e0 && arms[0]) { arms[0].rotation.x = -1.0 * w; arms[0].rotation.z = 1.1 * w; }
          if (!e1 && arms[1]) { arms[1].rotation.x = -1.0 * w; arms[1].rotation.z = -1.1 * w; }
          if (head && head !== mesh) head.rotation.x = (0.06 + Math.sin(beat) * 0.16) * w;
          mesh.position.y = bob(12.0, 0.025);
          break;
        }
        case 'Skeleton': {
          // Bow-wiggle side step: steps left and right, bow arm swings the bow
          const beat = t * 5.0;
          mesh.position.x = Math.sin(beat) * 0.22 * w;
          mesh.rotation.z = -Math.sin(beat) * 0.1 * w;
          mesh.position.y = bob(10.0, 0.08);
          legsZ(0, Math.sin(beat) * 0.25 + 0.05);
          legsZ(1, Math.sin(beat) * 0.25 - 0.05);
          if (arms[1]) { arms[1].rotation.x = -1.2 * w; arms[1].rotation.z = (0.5 + Math.sin(beat * 2) * 0.45) * w; }
          if (arms[0]) { arms[0].rotation.x = (-0.4 + Math.sin(beat) * 0.5) * w; arms[0].rotation.z = -0.5 * w; }
          if (head && head !== mesh) head.rotation.z = Math.sin(beat) * 0.12 * w;
          break;
        }
        case 'Zombie': {
          // Classic zombie: both arms stretched forward, slow shuffle sway
          const beat = t * 3.2;
          if (arms[0]) { arms[0].rotation.x = (-1.5 + Math.sin(beat * 2) * 0.08) * w; arms[0].rotation.z = -0.08 * w; }
          if (arms[1]) { arms[1].rotation.x = (-1.5 - Math.sin(beat * 2) * 0.08) * w; arms[1].rotation.z = 0.08 * w; }
          mesh.rotation.z = Math.sin(beat) * 0.16 * w;
          mesh.rotation.x = 0.08 * w;
          if (legs[0]) legs[0].rotation.x = Math.sin(beat) * 0.3 * w;
          if (legs[1]) legs[1].rotation.x = -Math.sin(beat) * 0.3 * w;
          if (head && head !== mesh) { head.rotation.z = Math.sin(beat) * 0.14 * w; head.rotation.x = 0.1 * w; }
          break;
        }
        case 'Creeper': {
          // Four-leg tap-dance hop: hops up while all four legs tap in turn
          const beat = t * 11.0;
          mesh.position.y = bob(11.0, 0.26);
          mesh.rotation.y = Math.sin(beat * 0.25) * 0.25 * w;
          if (legs[0]) legs[0].rotation.x = Math.sin(beat) * 0.55 * w;
          if (legs[1]) legs[1].rotation.x = Math.sin(beat + Math.PI) * 0.55 * w;
          if (legs[2]) legs[2].rotation.x = Math.sin(beat + Math.PI * 0.5) * 0.55 * w;
          if (legs[3]) legs[3].rotation.x = Math.sin(beat + Math.PI * 1.5) * 0.55 * w;
          legsZ(0, 0.12); legsZ(1, -0.12); legsZ(2, 0.12); legsZ(3, -0.12);
          break;
        }
        case 'Enderman': {
          // Tall slow robot: arms rise and fall slowly like waves, stiff body
          const beat = t * 2.4;
          if (arms[0]) { arms[0].rotation.z = (-0.2 - (0.5 + 0.5 * Math.sin(beat)) * 1.3) * w; }
          if (arms[1]) { arms[1].rotation.z = (0.2 + (0.5 + 0.5 * Math.sin(beat + Math.PI)) * 1.3) * w; }
          mesh.rotation.y = Math.sin(beat * 0.5) * 0.35 * w;
          if (head && head !== mesh) head.rotation.y = Math.sin(beat) * 0.3 * w;
          break;
        }
        case 'Slime': {
          // Squash-and-stretch bouncing
          const beat = t * 7.0;
          const sq = Math.sin(beat);
          const base = mesh.userData._danceBaseScale || (mesh.userData._danceBaseScale = mesh.scale.clone());
          mesh.scale.set(base.x * (1 + sq * 0.22 * w), base.y * (1 - sq * 0.22 * w), base.z * (1 + sq * 0.22 * w));
          mesh.position.y = Math.max(0, Math.sin(beat)) * 0.45 * w;
          mesh.rotation.y = Math.sin(beat * 0.5) * 0.4 * w;
          break;
        }
        case 'Ghast': {
          // Floating spin with wavy tentacles
          mesh.rotation.y = t * 2.2 * w;
          mesh.position.y = Math.sin(t * 3.0) * 0.12 * w;
          mesh.rotation.z = Math.sin(t * 2.2) * 0.08 * w;
          const tents = parts.tentacles || [];
          for (let i = 0; i < tents.length; i++) {
            tents[i].rotation.x = Math.sin(t * 6.0 + i * 0.8) * 0.45 * w;
            tents[i].rotation.z = Math.cos(t * 6.0 + i * 0.8) * 0.35 * w;
          }
          break;
        }
        case 'Zombie Pigman': {
          // Disco: arms point up and down in turn, pumping to the beat, hips sway
          const beat = t * 8.0;
          const k = Math.sin(beat);
          if (arms[1]) { arms[1].rotation.z = (0.6 + (0.5 + 0.5 * k) * 2.0) * w; arms[1].rotation.x = -0.2 * w; }
          if (arms[0]) { arms[0].rotation.z = (-0.6 - (0.5 - 0.5 * k) * 2.0) * w; arms[0].rotation.x = -0.2 * w; }
          mesh.rotation.z = Math.sin(beat * 0.5) * 0.12 * w;
          mesh.position.y = bob(8.0, 0.1);
          if (legs[0]) legs[0].rotation.x = Math.sin(beat * 0.5) * 0.2 * w;
          if (legs[1]) legs[1].rotation.x = -Math.sin(beat * 0.5) * 0.2 * w;
          if (head && head !== mesh) head.rotation.y = Math.sin(beat * 0.5) * 0.2 * w;
          break;
        }
        case 'Herobrine': {
          // Confident shoulder shimmy: shoulders/arms shake side to side, chin up
          const beat = t * 12.0;
          const sh = Math.sin(beat);
          if (arms[0]) { arms[0].rotation.x = (-0.35 + sh * 0.25) * w; arms[0].rotation.z = (-0.55 - sh * 0.25) * w; }
          if (arms[1]) { arms[1].rotation.x = (-0.35 - sh * 0.25) * w; arms[1].rotation.z = (0.55 - sh * 0.25) * w; }
          mesh.rotation.z = sh * 0.07 * w;
          mesh.rotation.y = Math.sin(beat * 0.5) * 0.18 * w;
          mesh.position.y = bob(12.0, 0.04);
          legsZ(0, 0.08); legsZ(1, -0.08);
          if (head && head !== mesh) head.rotation.x = -0.15 * w;
          break;
        }
        default: {
          // Fallback: the original shared dance
          const beat = t * 9.5;
          mesh.position.y = (0.5 - 0.5 * Math.cos(beat * 2)) * 0.2 * w;
          mesh.rotation.z = Math.sin(beat * 0.5) * 0.14 * w;
          if (arms[0]) { arms[0].rotation.x = (-Math.PI * 0.55 + Math.sin(beat) * 0.65) * w; arms[0].rotation.z = (-0.35 - Math.cos(beat) * 0.2) * w; }
          if (arms[1]) { arms[1].rotation.x = (-Math.PI * 0.55 - Math.sin(beat) * 0.65) * w; arms[1].rotation.z = (0.35 + Math.cos(beat) * 0.2) * w; }
          if (legs[0]) legs[0].rotation.x = Math.sin(beat) * 0.45 * w;
          if (legs[1]) legs[1].rotation.x = -Math.sin(beat) * 0.45 * w;
          if (head && head !== mesh) head.rotation.y = Math.sin(beat * 0.5) * 0.28 * w;
        }
      }
      break;
    }
    case 'bunker_dance': {
      // Energetic bunker disco groove: alternating sky points, hip sway, head bob & periodic spin
      const beat = t * 8.4;
      const half = beat * 0.5;
      mesh.position.y = Math.abs(Math.sin(beat)) * 0.26;
      mesh.rotation.z = Math.sin(half) * 0.2;
      mesh.rotation.x = Math.cos(beat) * 0.08;
      const pointRight = Math.sin(half) >= 0;
      if (arms[0]) {
        arms[0].rotation.x = pointRight ? (-0.5 + Math.sin(beat) * 0.25) : (-Math.PI * 0.88 + Math.sin(beat) * 0.22);
        arms[0].rotation.z = pointRight ? -0.28 : -0.48;
      }
      if (arms[1]) {
        arms[1].rotation.x = pointRight ? (-Math.PI * 0.88 + Math.sin(beat) * 0.22) : (-0.5 + Math.sin(beat) * 0.25);
        arms[1].rotation.z = pointRight ? 0.48 : 0.28;
      }
      if (legs[0]) legs[0].rotation.x = Math.sin(beat) * 0.52;
      if (legs[1]) legs[1].rotation.x = -Math.sin(beat) * 0.52;
      if (head) {
        head.rotation.y = Math.sin(half) * 0.36;
        head.rotation.z = Math.cos(beat) * 0.14;
      }
      break;
    }
    case 'laugh': {
      const sh = Math.sin(t * 22);
      mesh.position.y = Math.abs(sh) * 0.08;
      if (head) { head.rotation.x = -0.38 + sh * 0.12; head.rotation.z = Math.sin(t * 11) * 0.08; }
      if (arms[0]) { arms[0].rotation.x = -0.9 + sh * 0.15; arms[0].rotation.z = 0.35; }
      if (arms[1]) { arms[1].rotation.x = -0.9 - sh * 0.15; arms[1].rotation.z = -0.35; }
      break;
    }
    case 'facepalm': {
      const k = Math.min(1, t / 0.28);
      if (arms[1]) {
        arms[1].rotation.x = -2.35 * k;
        arms[1].rotation.z = -0.42 * k;
      }
      if (arms[0]) { arms[0].rotation.x = 0.1; arms[0].rotation.z = -0.05; }
      if (head) {
        head.rotation.x = 0.25 * k;
        head.rotation.y = Math.sin(t * 7) * 0.16 * k;
      }
      break;
    }
    case 'sit': {
      mesh.position.y = -0.48;
      if (legs[0]) legs[0].rotation.x = -Math.PI * 0.48;
      if (legs[1]) legs[1].rotation.x = -Math.PI * 0.48;
      if (legs[2]) legs[2].rotation.x = -Math.PI * 0.42;
      if (legs[3]) legs[3].rotation.x = -Math.PI * 0.42;
      if (arms[0]) { arms[0].rotation.x = -0.45; arms[0].rotation.z = -0.1; }
      if (arms[1]) { arms[1].rotation.x = -0.45; arms[1].rotation.z = 0.1; }
      if (head) head.rotation.y = Math.sin(t * 1.4) * 0.18;
      break;
    }
    case 'cheer': {
      const pump = Math.sin(t * 12);
      mesh.position.y = Math.max(0, pump) * 0.28;
      if (arms[0]) { arms[0].rotation.x = -Math.PI * 0.92 + pump * 0.18; arms[0].rotation.z = -0.25; }
      if (arms[1]) { arms[1].rotation.x = -Math.PI * 0.92 + pump * 0.18; arms[1].rotation.z = 0.25; }
      if (head) head.rotation.x = -0.18;
      break;
    }
    case 'flex': {
      const pulse = Math.sin(t * 6) * 0.08;
      if (arms[0]) { arms[0].rotation.x = -Math.PI * 0.48; arms[0].rotation.z = -1.15 - pulse; }
      if (arms[1]) { arms[1].rotation.x = -Math.PI * 0.48; arms[1].rotation.z = 1.15 + pulse; }
      if (head) head.rotation.y = Math.sin(t * 2.5) * 0.25;
      break;
    }
    case 'sleep': {
      mesh.position.y = 0.24;
      mesh.rotation.x = -Math.PI * 0.46;
      if (arms[0]) { arms[0].rotation.x = -0.2; arms[0].rotation.z = -0.25; }
      if (arms[1]) { arms[1].rotation.x = -0.2; arms[1].rotation.z = 0.25; }
      if (legs[0]) legs[0].rotation.x = 0.05;
      if (legs[1]) legs[1].rotation.x = -0.05;
      if (head) head.rotation.z = Math.sin(t * 1.8) * 0.06;
      break;
    }
  }
  syncFaceToHead(mesh);
  void dt;
}

export function clearEmotePose(mesh) {
  if (!mesh) return;
  detachBuckleProps(mesh);
  restoreWitherArms(mesh);
  mesh.rotation.x = 0;
  mesh.rotation.y = 0;
  mesh.rotation.z = 0;
  mesh.position.y = 0;
  mesh.position.x = 0;
  const parts = mesh.userData && mesh.userData.parts;
  if (parts) for (const tc of (parts.tentacles || [])) { tc.rotation.z = 0; tc.rotation.x = 0; }
  if (mesh.userData && mesh.userData._danceBaseScale) {
    mesh.scale.copy(mesh.userData._danceBaseScale);
    delete mesh.userData._danceBaseScale;
  }
  if (!parts) return;
  if (parts.head) { parts.head.rotation.set(0, 0, 0); }
  for (const a of (parts.arms || [])) a.rotation.set(0, 0, 0);
  for (const l of (parts.legs || [])) l.rotation.set(0, 0, 0);
  restoreFaceParts(mesh);
}

export function initEmotes(M, Coop) {
  const { G, playerRoot } = M;

  const state = {
    active: null,   // { id, t, dur, loop, fxTimer }
    remote: new Map(), // peerId -> { id, t, dur, loop }
    open: false
  };

  // Inject compact styles
  if (!document.getElementById('msp-emote-style')) {
    const st = document.createElement('style');
    st.id = 'msp-emote-style';
    st.textContent = `
#emoteBtn{
  position:fixed;left:12px;bottom:14px;z-index:24;
  display:flex;align-items:center;gap:6px;
  padding:8px 12px;border-radius:14px;border:2px solid rgba(255,255,255,.35);
  background:linear-gradient(180deg,#ffbe3b,#e08b12);color:#1d1204;
  font-weight:900;font-size:13px;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.35);
  user-select:none;-webkit-tap-highlight-color:transparent;
}
#emoteBtn.in-touch{left:12px;bottom:auto;top:162px;}
#emoteBtn:active{transform:scale(.95);}
#emoteBar{
  position:fixed;left:12px;bottom:58px;z-index:28;
  display:grid;grid-template-columns:repeat(4,1fr);gap:6px;
  padding:8px;border-radius:16px;background:rgba(14,18,28,.92);
  border:2px solid rgba(255,220,100,.45);box-shadow:0 10px 28px rgba(0,0,0,.5);
  backdrop-filter:blur(6px);max-width:310px;
}
#emoteBar.in-touch{bottom:auto;top:204px;}
.em-btn{
  display:flex;flex-direction:column;align-items:center;gap:2px;
  padding:7px 6px;border-radius:11px;border:1px solid rgba(255,255,255,.15);
  background:rgba(255,255,255,.08);color:#fff;cursor:pointer;
  font-weight:800;font-size:11px;min-width:62px;
}
.em-btn span{font-size:20px;line-height:1;}
.em-btn:hover,.em-btn.on{background:rgba(255,200,60,.28);border-color:#ffd35a;}
#emoteBar.hidden,#emoteBtn.hidden{display:none !important;}

/* ---- emote panel fits the screen in landscape (phone turned sideways) ---- */
#emoteBar{
  max-height:calc(100vh - 70px);max-height:calc(100dvh - 70px);
  overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;
  touch-action:pan-y;box-sizing:border-box;
}
#emoteBar.in-touch{max-height:calc(100vh - 212px);max-height:calc(100dvh - 212px);}
@media (orientation:landscape) and (max-height:520px){
  /* panel opens to the RIGHT of the joystick, so the joystick stays free */
  #emoteBar.in-touch{
    left:calc(env(safe-area-inset-left) + 208px);top:110px;bottom:auto;
    width:min(330px,calc(100vw - 208px - 150px));max-width:none;
    max-height:calc(100vh - 118px);max-height:calc(100dvh - 118px);
    grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:6px;
  }
  #emoteBar.in-touch .em-btn{min-width:0;padding:4px 3px;gap:1px;font-size:10px;border-radius:9px;}
  #emoteBar.in-touch .em-btn span{font-size:17px;}
  /* Mars FIGHT MONSTER: on short screens it was anchored to the bottom and rode up
     over EMOTES / AFK. Put it right of CROUCH and below the open emote panel. */
  #marsBossActions.in-touch{top:284px !important;bottom:auto !important;left:282px !important;}
}

/* ---- AFK + CROUCH: top-left, right under the coins / location+MAP chips (touch) ---- */
#afkBtn.in-touch,#crouchBtn.in-touch{
  left:calc(env(safe-area-inset-left) + 12px) !important;bottom:auto !important;
  height:32px !important;padding:4px 10px !important;font-size:12px !important;border-radius:12px !important;
}
#crouchBtn.in-touch{left:calc(env(safe-area-inset-left) + 86px) !important;}
/* portrait: chips are stacked (coins, then location/MAP down to ~69px); SHOCK starts at 118px */
#afkBtn.in-touch,#crouchBtn.in-touch{top:calc(env(safe-area-inset-top) + 76px) !important;}
/* landscape: chips are one row (down to ~46px) */
@media (orientation:landscape){
  #afkBtn.in-touch,#crouchBtn.in-touch{top:calc(env(safe-area-inset-top) + 52px) !important;}
}
`;
    document.head.appendChild(st);
  }

  const btn = document.createElement('button');
  btn.id = 'emoteBtn';
  btn.className = 'hidden';
  btn.innerHTML = '😄 <span>EMOTES</span>';
  document.body.appendChild(btn);

  const bar = document.createElement('div');
  bar.id = 'emoteBar';
  bar.className = 'hidden';
  const emBtns = [];
  EMOTES.forEach(em => {
    const b = document.createElement('button');
    b.className = 'em-btn';
    b.dataset.id = em.id;
    if (em.onlyChar) b.dataset.onlyChar = em.onlyChar;
    b.innerHTML = `<span>${em.ico}</span><small>${em.label}</small>`;
    b.onclick = (e) => {
      e.stopPropagation();
      playEmote(em.id, true);
      setOpen(false);
    };
    bar.appendChild(b);
    emBtns.push({ el: b, em });
  });
  function currentCharName() {
    const p = M.playerMesh && M.playerMesh();
    return (p && p.userData && p.userData.name) || '';
  }
  function syncCharOnlyEmotes() {
    const ch = currentCharName();
    for (const item of emBtns) {
      if (item.em.onlyChar) {
        item.el.style.display = (ch === item.em.onlyChar) ? '' : 'none';
      }
    }
  }
  document.body.appendChild(bar);

  function setOpen(v) {
    if (v) syncCharOnlyEmotes();
    state.open = !!v;
    bar.classList.toggle('hidden', !state.open);
    btn.classList.toggle('on', state.open);
  }
  btn.onclick = (e) => {
    e.stopPropagation();
    setOpen(!state.open);
  };

  // Close the emote panel when tapping anywhere outside it (and outside the EMOTES button).
  // Only the panel closes; the tap itself still reaches the game / joystick as usual.
  document.addEventListener('pointerdown', (e) => {
    if (!state.open) return;
    const t = e.target;
    if (t && t.closest && (t.closest('#emoteBar') || t.closest('#emoteBtn'))) return;
    setOpen(false);
  }, true);

  function playEmote(id, broadcast = true) {
    const def = BY_ID[id];
    if (!def) {
      stopLocalEmote(broadcast);
      return;
    }
    if (def.onlyChar && currentCharName() !== def.onlyChar) {
      M.toast && M.toast('Only ' + def.onlyChar + ' can do this emote!');
      return;
    }
    if (state.active && state.active.id === BUCKLE_EMOTE_ID) stopBuckleAudio();
    clearEmotePose(M.playerMesh && M.playerMesh());
    state.active = { id: def.id, t: 0, dur: def.dur, loop: def.loop, fxTimer: 0 };
    if (def.id === BUCKLE_EMOTE_ID) {
      startBuckleAudio(M);
      G.invulnTimer = Math.max(G.invulnTimer || 0, BUCKLE_EMOTE_DUR + 1.0);
    }
    if (M.AudioSys && M.AudioSys.sfx) {
      try { M.AudioSys.sfx('click'); } catch (e) {}
    }
    M.toast && M.toast(`${def.ico} ${def.label}!`);
    if (broadcast && Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'emote', id: Coop.id, em: def.id, eid: Coop.newEid() });
    }
  }

  function stopLocalEmote(broadcast = false) {
    if (!state.active) return;
    if (state.active.id === BUCKLE_EMOTE_ID) stopBuckleAudio();
    state.active = null;
    clearEmotePose(M.playerMesh && M.playerMesh());
    if (broadcast && Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'emote', id: Coop.id, em: '', eid: Coop.newEid() });
    }
  }

  function onRemoteEmote(peerId, emId) {
    if (!emId || !BY_ID[emId]) {
      state.remote.delete(peerId);
      const r = Coop && Coop.remotes && Coop.remotes.get(peerId);
      if (r && r.mesh) clearEmotePose(r.mesh);
      return;
    }
    const def = BY_ID[emId];
    state.remote.set(peerId, { id: def.id, t: 0, dur: def.dur, loop: def.loop });
  }

  // Register packet handler with Coop
  if (Coop && Coop.onPacketType) {
    Coop.onPacketType('emote', (m) => onRemoteEmote(m.id, m.em));
  }

  // Keyboard shortcut: E toggles emote menu
  window.addEventListener('keydown', (e) => {
    if (G.state !== 'playing') return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.code === 'KeyB') {
      setOpen(!state.open);
    }
  });

  // The game loop (game.js animateCharacter) runs in its own animation frame and
  // resets arm/leg swing to the idle pose, and it can run AFTER the emote tick,
  // so the dance legs/arms were wiped every frame. Re-apply the active emote
  // pose right before the scene is drawn so it always wins.
  if (M.renderer && !M.renderer.__mspEmotePoseHook) {
    M.renderer.__mspEmotePoseHook = true;
    const origRender = M.renderer.render.bind(M.renderer);
    M.renderer.render = function (scene, camera) {
      if (scene === M.scene && G.state === 'playing') {
        try {
          if (state.active) {
            const p = M.playerMesh && M.playerMesh();
            if (p) applyEmotePose(p, state.active.id, state.active.t, 0.016, null, null);
          }
          if (Coop && Coop.remotes && state.remote.size) {
            state.remote.forEach((em, pid) => {
              const r = Coop.remotes.get(pid);
              if (r && r.mesh) applyEmotePose(r.mesh, em.id, em.t, 0.016, null, null);
            });
          }
        } catch (e) { /* never break rendering */ }
      }
      return origRender(scene, camera);
    };
  }

  // Per-frame animation (runs right after game.js animate)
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
    bar.classList.toggle('in-touch', isTouch);
    if (!playing && state.open) setOpen(false);
    if (!playing && state.active && state.active.id === BUCKLE_EMOTE_ID) stopLocalEmote(false);
    updateRocketFire(dt);

    // Local emote
    if (playing && state.active) {
      const moving = Math.hypot(G.vx || 0, G.vz || 0) > 1.2 || !G.onGround;
      if (moving && (state.active.id === 'sit' || state.active.id === 'sleep' || state.active.id === 'bunker_dance')) {
        stopLocalEmote(true);
      } else {
        const def = BY_ID[state.active.id];
        if (def && def.onlyChar && currentCharName() !== def.onlyChar) {
          stopLocalEmote(true);
        } else {
        if (!state.active._frozen) state.active.t += dt;
        state.active.fxTimer += dt;
        if (state.active.id === BUCKLE_EMOTE_ID) G.invulnTimer = Math.max(G.invulnTimer || 0, 1.5);
        const p = M.playerMesh && M.playerMesh();
        if (p) applyEmotePose(p, state.active.id, state.active.t, dt, M.scene, { x: G.x, y: G.y, z: G.z });
        if (state.active.fxTimer > 0.65) {
          state.active.fxTimer = 0;
          if (state.active.id === 'sleep' && M.spawnBurst) {
            M.spawnBurst(G.x, G.y + 1.5, G.z, 0x9fd8ff, 3, 1.5);
          } else if ((state.active.id === 'laugh' || state.active.id === 'cheer') && M.spawnBurst) {
            M.spawnBurst(G.x, G.y + 1.7, G.z, 0xffe45c, 4, 2.2);
          }
        }
        if (!state.active._frozen && !state.active.loop && state.active.t >= state.active.dur) {
          stopLocalEmote(false);
        }
        }
      }
    }

    // Remote emotes
    if (Coop && Coop.remotes) {
      state.remote.forEach((em, pid) => {
        const r = Coop.remotes.get(pid);
        if (!r || !r.mesh) { state.remote.delete(pid); return; }
        em.t += dt;
        applyEmotePose(r.mesh, em.id, em.t, dt, M.scene, r.root ? r.root.position : null);
        if (!em.loop && em.t >= em.dur) {
          state.remote.delete(pid);
          clearEmotePose(r.mesh);
        }
      });
    }
  }
  requestAnimationFrame(tick);

  const api = {
    EMOTES,
    play: playEmote,
    stop: stopLocalEmote,
    setOpen,
    state
  };
  window.__mspEmotes = api;
  window.__mspBuckleDebug = {
    seek(t) {
      if (!state.active || state.active.id !== BUCKLE_EMOTE_ID) {
        state.active = { id: BUCKLE_EMOTE_ID, t: 0, dur: BUCKLE_EMOTE_DUR, loop: false, fxTimer: 0, _frozen: true };
      }
      state.active._frozen = true;
      state.active.t = t;
      const p = M.playerMesh && M.playerMesh();
      if (p) applyEmotePose(p, BUCKLE_EMOTE_ID, t, 0.016, M.scene, { x: G.x, y: G.y, z: G.z });
    },
    stop() {
      stopLocalEmote(false);
    }
  };
  return api;
}
