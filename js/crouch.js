// Crouch walking (kneeling emoji button / C / Ctrl / tap Shift) — Monster School Infinite Parkour
// Loaded by js/game.js with a dynamic import. Keeps almost everything here so other files barely change.
const M = window.__msp;
const G = M.G, W = M.W, scene = M.scene;

const C = {
  on: false,        // wanted crouch
  k: 0,             // smoothed 0..1 blend
  forced: false,    // kept crouched because the ceiling is too low to stand
  phase: 0,
  remoteK: new Map()
};
window.__mspCrouch = C;

const STAND_H = { Ghast: 2.85 };
function charName(mesh) { return (mesh && mesh.userData && mesh.userData.name) || ''; }
function standHeight(mesh) { return STAND_H[charName(mesh)] || 1.95; }
function crouchHeight(mesh) { return charName(mesh) === 'Ghast' ? 1.9 : 1.2; }

/* ---------------- reasons to cancel / block ---------------- */
function liftedNow() {
  const L = window.__mspLift;
  if (!L || !L.carry) return false;
  const me = (window.__coop && window.__coop.id) || 'local';
  return L.carry.target === me;
}
function isFlyingNow() { return !!G.flyMode || charName(M.playerMesh && M.playerMesh()) === 'Ghast'; }
function sittingNow() { return !!document.getElementById('btnVStand'); }
function emotingNow() { const e = window.__mspEmotes; return !!(e && e.state && e.state.active); }
function victoryNow() { const B = M.Boss; return !!(B && B.phase === 'victory'); }

/* ---------------- ceiling check (can't stand up under low things) ---------------- */
function platBox(p) {
  // returns { x, z, sx, sz, top, bot } or null
  if (!p || p.taken || p.smashed) return null;
  if (p.type === 'crumble' && p.crumbleState === 'gone') return null;
  if (p.mesh && p.mesh.visible === false) return null;
  if (typeof p.sx === 'number') return { x: p.x, z: p.z, sx: p.sx, sz: p.sz, top: p.y, bot: p.y - (p.sy || 0) };
  if (typeof p.w === 'number') return { x: p.x, z: p.z, sx: p.w, sz: p.d, top: p.y + (p.h || 0), bot: p.y }; // newyear boxes: y = bottom
  return null;
}
function headroomBlocked() {
  const pm = M.playerMesh && M.playerMesh();
  const hs = standHeight(pm), hc = crouchHeight(pm);
  const r = 0.3;
  for (const p of W.platforms) {
    const b = platBox(p);
    if (!b) continue;
    if (Math.abs(G.x - b.x) > b.sx / 2 + r || Math.abs(G.z - b.z) > b.sz / 2 + r) continue;
    // something overhead: its bottom is above crouch head but below standing head
    if (b.bot >= G.y + hc - 0.05 && b.bot < G.y + hs) return true;
  }
  return false;
}

/* ---------------- toggle ---------------- */
let toastT = 0;
function setCrouch(on, silent) {
  if (on && G.state !== 'playing') return;
  if (on && (liftedNow() || sittingNow())) return;
  if (!on && C.on && headroomBlocked()) {
    C.forced = true;
    if (performance.now() - toastT > 1500) { toastT = performance.now(); M.toast && M.toast('🧎 Too low here to stand up!'); }
    return;
  }
  C.forced = false;
  if (C.on === !!on) return;
  C.on = !!on;
  updateBtn();
}
function toggle() { setCrouch(!C.on); }
C.set = setCrouch; C.toggle = toggle;
C.applyPose = applyCrouchPose; C.savePose = savePose; C.restorePose = restorePose; // for tests / remote previews
C.active = () => C.on || C.k > 0.05;
C.speedMul = () => 1 - 0.52 * C.k;          // crouched walk is about half speed
C.camDrop = () => 0.62 * C.k;               // camera eye height lower
C.height = () => { const pm = M.playerMesh && M.playerMesh(); return standHeight(pm) - (standHeight(pm) - crouchHeight(pm)) * C.k; };

/* ---------------- button ---------------- */
const style = document.createElement('style');
style.id = 'msp-crouch-style';
style.textContent = `
#crouchBtn{position:fixed;left:168px;bottom:58px;z-index:24;display:flex;align-items:center;gap:5px;
 padding:8px 11px;border-radius:14px;border:2px solid rgba(255,255,255,.35);
 background:linear-gradient(180deg,#5fd38a,#2a9d55);color:#04220f;font-weight:900;font-size:13px;cursor:pointer;
 box-shadow:0 4px 12px rgba(0,0,0,.35);user-select:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation;}
#crouchBtn.in-touch{left:168px;bottom:auto;top:203px;}
#crouchBtn.on{background:linear-gradient(180deg,#ffd35a,#e08b12);color:#1d1204;border-color:#fff;}
#crouchBtn:active{transform:scale(.95);}
#crouchBtn.hidden{display:none !important;}
#crouchBtn span{font-size:15px;line-height:1;}
#crouchBtn{height:35px;box-sizing:border-box;}
@media (max-width:560px) and (orientation:portrait){#crouchBtn.in-touch{left:12px;top:250px;}}
`;
document.head.appendChild(style);
const btn = document.createElement('button');
btn.id = 'crouchBtn';
btn.className = 'hidden';
btn.setAttribute('aria-label', 'crouch');
btn.innerHTML = '<span>🧎</span> CROUCH';
document.body.appendChild(btn);
function updateBtn() { btn.classList.toggle('on', C.on); }
btn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); toggle(); });
btn.addEventListener('click', (e) => { e.preventDefault(); });

/* ---------------- keyboard ---------------- */
let shiftDownAt = 0, shiftMoved = false;
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (G.state !== 'playing') return;
  const flying = G.flyMode || charName(M.playerMesh && M.playerMesh()) === 'Ghast';
  if (e.code === 'KeyC' && !flying) { toggle(); return; }
  if (e.code === 'ControlLeft' || e.code === 'ControlRight') { e.preventDefault(); toggle(); return; }
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { shiftDownAt = performance.now();
    shiftMoved = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].some(c => G.keys.has(c)) || Math.hypot(G.vx, G.vz) > 1.5; }
  if (shiftDownAt && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) shiftMoved = true;
}, true);
window.addEventListener('keyup', (e) => {
  if (e.code !== 'ShiftLeft' && e.code !== 'ShiftRight') return;
  if (!shiftDownAt) return;
  const dt = performance.now() - shiftDownAt;
  shiftDownAt = 0;
  // quick tap of Shift (without walking) = crouch; holding Shift still runs
  const joy = Math.hypot(G.joyX || 0, G.joyY || 0) > 0.2;
  if (dt < 260 && !shiftMoved && !joy && G.state === 'playing') toggle();
}, true);

/* ---------------- pose ---------------- */
function savePose(mesh) {
  const p = mesh.userData.parts || {};
  const s = { mesh, py: mesh.position.y, rx: mesh.rotation.x, sx: mesh.scale.x, sy: mesh.scale.y, sz: mesh.scale.z, kids: [], legs: [], knees: [], arms: [], tent: [], head: null };
  for (const c of mesh.children) {
    if ((p.legs || []).includes(c)) continue;
    s.kids.push([c, c.position.y, c.position.z]);
  }
  (p.legs || []).forEach(l => { s.legs.push([l, l.rotation.x]); if (l.userData.knee) s.knees.push([l.userData.knee, l.userData.knee.rotation.x]); });
  (p.arms || []).forEach(a => s.arms.push([a, a.rotation.x]));
  (p.tentacles || []).forEach(t => s.tent.push([t, t.rotation.x, t.rotation.z]));
  if (p.head && p.head !== mesh) s.head = [p.head, p.head.rotation.x];
  return s;
}
function restorePose(s) {
  const m = s.mesh;
  m.position.y = s.py; m.rotation.x = s.rx; m.scale.set(s.sx, s.sy, s.sz);
  s.kids.forEach(([c, y, z]) => { c.position.y = y; c.position.z = z; });
  s.legs.forEach(([l, r]) => { l.rotation.x = r; });
  s.knees.forEach(([kn, r]) => { kn.rotation.x = r; });
  s.arms.forEach(([a, r]) => { a.rotation.x = r; });
  s.tent.forEach(([t, x, z]) => { t.rotation.x = x; t.rotation.z = z; });
  if (s.head) s.head[0].rotation.x = s.head[1];
}
function legLen(l) { return l.userData.legLen || Math.max(0.3, -2 * (l.children[0] ? 0 : 0) || 0.7); }

// Apply crouch pose with blend k (0..1). moving = walking while crouched.
function applyCrouchPose(mesh, k, moving, phase, onGround) {
  if (!mesh || k <= 0.001) return;
  const p = mesh.userData.parts || {};
  const name = charName(mesh);
  const legs = p.legs || [];
  if (name === 'Slime') {
    mesh.scale.y *= 1 - 0.42 * k;
    mesh.scale.x *= 1 + 0.22 * k;
    mesh.scale.z *= 1 + 0.22 * k;
    if (moving) mesh.scale.y *= 1 + Math.sin(phase * 2) * 0.05 * k;
    return;
  }
  if (name === 'Ghast' || !legs.length) {
    mesh.position.y -= 0.55 * k;
    (p.tentacles || []).forEach((t, i) => { t.rotation.x += (i % 2 ? 0.7 : -0.7) * k; });
    return;
  }
  // legs: thigh swings forward, knee bends so the shin goes back down -> squat
  let drop = 0;
  const n = legs.length;
  legs.forEach((l, i) => {
    const L = l.userData.legLen || 0.7;
    const knee = l.userData.knee;
    let thigh, bend;
    if (n === 4) {
      // Creeper: front legs (0,1) forward, back legs fold back a little
      const front = i < 2;
      thigh = front ? -0.75 : 0.55;
      bend = front ? 0.75 : 1.35;
    } else {
      thigh = -1.2;
      bend = 2.0;
    }
    // small stepping while crouch-walking
    const alt = moving && onGround ? Math.sin(phase + (i % 2) * Math.PI + (i >= 2 ? Math.PI : 0)) : 0;
    const thighA = thigh * k + alt * 0.22 * k;
    const bendA = bend * k + Math.max(0, -alt) * 0.25 * k;
    l.rotation.x = l.rotation.x * (1 - k) + thighA;
    if (knee) knee.rotation.x = knee.rotation.x * (1 - k) + bendA;
    // hip drop: keep the foot on the ground
    const half = L / 2;
    const shinWorld = thighA + bendA * (knee ? 1 : 0);
    const footDrop = L - (half * Math.cos(thighA) + half * Math.cos(knee ? shinWorld : thighA));
    drop = Math.max(drop, footDrop);
  });
  drop = Math.max(0, drop);
  for (const c of mesh.children) {
    if (legs.includes(c)) continue;
    c.position.y -= drop;
    c.position.z += drop * 0.18; // lean a little forward (character faces +Z in its own space)
  }
  // hips: legs start at the hip, so move leg pivots down too
  legs.forEach(l => { if (l.userData._crBaseY === undefined) l.userData._crBaseY = l.position.y; });
  // (leg pivots are children too? no: excluded above) 
  legs.forEach(l => { l.position.y -= drop; });
  if (p.arms && p.arms.length === 2) {
    p.arms.forEach(a => { a.rotation.x = a.rotation.x * (1 - k) + (-0.75 * k); });
  }
  if (p.head && p.head !== mesh) p.head.rotation.x += 0.12 * k;
}

/* ---------------- render hook ---------------- */
const restores = [];
function remoteCrouch(r) { return r && r.crouch ? 1 : 0; }
function beforeRender() {
  restores.length = 0;
  const pm = M.playerMesh && M.playerMesh();
  if (pm && C.k > 0.001 && G.state !== 'menu' && !emotingNow() && !sittingNow() && !liftedNow() && !victoryNow() && !G.explode) {
    const moving = Math.hypot(G.vx, G.vz) > 0.3;
    restores.push(savePose(pm));
    applyCrouchPose(pm, C.k, moving, C.phase, G.onGround);
    pm.updateMatrixWorld(true);
  }
  const Coop = window.__coop;
  if (Coop && Coop.remotes) {
    const em = window.__mspEmotes;
    Coop.remotes.forEach((r, id) => {
      const want = remoteCrouch(r);
      let k = C.remoteK.get(id) || 0;
      k += (want - k) * 0.25;
      if (Math.abs(k - want) < 0.01) k = want;
      C.remoteK.set(id, k);
      if (!r.mesh || k <= 0.001) return;
      if (em && em.state && em.state.remote && em.state.remote.has && em.state.remote.has(id)) return;
      const sp = Math.hypot((r.tx || 0) - r.root.position.x, (r.tz || 0) - r.root.position.z) > 0.01 || r.moving;
      restores.push(savePose(r.mesh));
      applyCrouchPose(r.mesh, k, !!sp, performance.now() / 1000 * 7, r.onGround !== false);
      r.mesh.updateMatrixWorld(true);
    });
  }
  if (restores.length) {
    legRestoreList = restores.map(s => s);
  }
}
let legRestoreList = [];
function afterRender() {
  for (const s of restores) {
    restorePose(s);
    const legs = (s.mesh.userData.parts && s.mesh.userData.parts.legs) || [];
    legs.forEach(l => { if (l.userData._crBaseY !== undefined) l.position.y = l.userData._crBaseY; });
    s.mesh.updateMatrixWorld(true);
  }
  restores.length = 0;
}
function hookRender() {
  const prev = scene.onBeforeRender;
  scene.onBeforeRender = function (...args) {
    if (prev) prev.apply(this, args);
    try { beforeRender(); } catch (e) { if (!C.err) { C.err = String(e && e.stack || e); console.warn('crouch', e); } }
  };
  const prevAfter = scene.onAfterRender;
  scene.onAfterRender = function (...args) {
    try { afterRender(); } catch (e) {}
    if (prevAfter) prevAfter.apply(this, args);
  };
}
hookRender();

/* ---------------- per-frame state ---------------- */
let last = performance.now();
function tick(now) {
  requestAnimationFrame(tick);
  let dt = (now - last) / 1000; last = now;
  if (!(dt > 0)) dt = 0.016;
  dt = Math.min(dt, 0.1);
  const playing = G.state === 'playing';
  const isTouch = !document.getElementById('touch')?.classList.contains('hidden');
  btn.classList.toggle('hidden', !playing && G.state !== 'paused');
  btn.classList.toggle('in-touch', isTouch);

  if (C.on) {
    if (!playing && G.state !== 'paused') { C.on = false; C.forced = false; }
    else if (liftedNow() || sittingNow()) { C.on = false; C.forced = false; }
    updateBtn();
  }
  if (C.on && playing && !G.onGround && G.vy > 2 && !isFlyingNow() && !liftedNow() && !headroomBlocked()) { C.on = false; updateBtn(); } // jump = stand up
  if (!C.on && C.forced) C.forced = false;
  // stuck under something: stay low
  let target = C.on ? 1 : 0;
  if (!C.on && C.k > 0.5 && playing && headroomBlocked()) { C.on = true; target = 1; updateBtn(); }
  C.k += (target - C.k) * Math.min(1, dt * 12);
  if (Math.abs(target - C.k) < 0.005) C.k = target;
  C.phase += dt * (7 + Math.hypot(G.vx, G.vz) * 0.8);
  G.crouch = C.on;
}
requestAnimationFrame(tick);

// v56: jump-to-stand-up + multi-touch button fix (js/comfort.js)
import('./comfort.js').catch((e) => console.warn('comfort load failed', e));
