// Camera zoom + first-person view for Monster School Infinite Parkour (js/camview.js, v53)
// - Mouse wheel, two-finger pinch and PageUp/PageDown zoom the 3rd-person camera smoothly (1.5 .. 14).
// - Zooming all the way in switches to FIRST PERSON: camera at eye height, own body hidden,
//   look direction follows the normal camera drag. Zooming out returns to 3rd person.
// - Small "👁️" button (and the V key) flips between 1st and 3rd person.
// - 3rd person: if a wall is between the camera and the player, the camera moves closer.
// - 1st person: the camera stays at the eyes and never goes through walls.
// - Zoom level and view mode are remembered in localStorage.
// - Cutscenes keep their own cameras; afterwards the player's chosen view comes back.
// - Other players' avatars are never hidden.
import * as THREE from '../vendor/three.module.js';

const MIN_D = 1.5, MAX_D = 14, FP_AT = 1.7, THIRD_DEFAULT = 9.6;
const KEY = 'msp-cam-view-v1';

export function initCamView(M) {
  const { G, scene, camera, renderer, playerRoot } = M;
  const W = M.W;
  const S = {
    target: THIRD_DEFAULT,   // wanted 3rd-person distance
    fp: false,               // first person on
    fpPitch: 0,              // look pitch in first person (negative = down)
    lastThird: THIRD_DEFAULT,
    savedDist: null,
    btn: null,
    pinch: null,
    pointers: new Map(),
    hidden: [],
    cutscene: false
  };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && typeof raw.d === 'number') { S.target = Math.max(MIN_D, Math.min(MAX_D, raw.d)); S.lastThird = Math.max(3, S.target); }
    if (raw && raw.fp) { S.fp = true; S.target = MIN_D; }
  } catch (e) {}
  if (!S.fp) G.camDist = S.target;
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ d: S.fp ? S.lastThird : S.target, fp: S.fp })); } catch (e) {} }

  function setFirstPerson(on) {
    if (on === S.fp) return;
    if (on) { S.lastThird = S.target > FP_AT ? S.target : (S.lastThird || THIRD_DEFAULT); S.fp = true; S.fpPitch = 0; }
    else { S.fp = false; S.target = Math.max(3, Math.min(MAX_D, S.lastThird || THIRD_DEFAULT)); }
    save();
    updateBtn();
  }
  function zoomBy(delta) {
    if (G.state !== 'playing') return;
    if (S.fp) {
      if (delta > 0) { setFirstPerson(false); S.target = Math.min(MAX_D, Math.max(3, S.target + Math.max(0, delta - 0.6))); }
      return;
    }
    S.target = Math.max(MIN_D, Math.min(MAX_D, S.target + delta));
    if (S.target <= FP_AT && delta < 0) setFirstPerson(true);
    else save();
  }
  function toggle() { if (G.state !== 'playing') return; setFirstPerson(!S.fp); }

  /* ---------- UI ---------- */
  const st = document.createElement('style');
  st.textContent = [
    '#camViewBtn{position:fixed;z-index:24;display:none;align-items:center;justify-content:center;width:46px;height:46px;border-radius:12px;border:3px solid #111;background:linear-gradient(180deg,#ffe08a,#e0a020);font-size:22px;box-shadow:0 4px 0 #111;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-user-select:none;padding:0}',
    '#camViewBtn.fp{background:linear-gradient(180deg,#9ad0ff,#2f7fd6)}',
    '#camViewBtn:active{transform:translateY(2px)}',
    '#camViewBtn small{position:absolute;bottom:-1px;right:2px;font-size:9px;font-weight:900;color:#111}',
    /* landscape / desktop: left of the TP button (top row) */
    '#camViewBtn{top:58px;right:calc(env(safe-area-inset-right) + 294px)}',
    /* portrait phones: under CROUCH on the left, next to TP */
    '@media (max-width:560px) and (orientation:portrait){#camViewBtn{top:296px;left:12px;right:auto}}',
    '@media (max-width:560px) and (orientation:portrait){#tpPlaceBtn.in-touch{top:296px;left:66px;right:auto}}'
  ].join('\n');
  document.head.appendChild(st);
  const btn = document.createElement('button');
  btn.id = 'camViewBtn'; btn.type = 'button'; btn.title = 'Switch 1st / 3rd person (V)';
  btn.innerHTML = '<span>👁️</span><small>3RD</small>';
  document.body.appendChild(btn);
  S.btn = btn;
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); toggle(); });
  btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); });
  function updateBtn() {
    btn.classList.toggle('fp', S.fp);
    const s = btn.querySelector('small');
    const t = S.fp ? '1ST' : '3RD';
    if (s.textContent !== t) s.textContent = t;
  }

  /* ---------- input ---------- */
  const canvas = renderer.domElement;
  canvas.addEventListener('wheel', (e) => {
    if (G.state !== 'playing') return;
    e.preventDefault();
    zoomBy(Math.sign(e.deltaY) * Math.min(1.6, 0.5 + Math.abs(e.deltaY) / 250));
  }, { passive: false });

  const pdist = () => { const p = [...S.pointers.values()]; return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    S.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (S.pointers.size === 2) { S.pinch = { d: pdist(), acc: 0 }; G.camPointerId = null; }
  }, true);
  canvas.addEventListener('pointermove', (e) => {
    if (!S.pointers.has(e.pointerId)) return;
    S.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (S.pinch && S.pointers.size >= 2) {
      const d = pdist();
      const change = d - S.pinch.d;
      S.pinch.d = d;
      // fingers apart -> zoom in
      zoomBy(-change * 0.035);
      G.camPointerId = null;
    }
  }, true);
  const pend = (e) => { S.pointers.delete(e.pointerId); if (S.pointers.size < 2) S.pinch = null; };
  canvas.addEventListener('pointerup', pend, true);
  canvas.addEventListener('pointercancel', pend, true);

  // First-person look: vertical drag looks up/down (3rd-person pitch stays as it was).
  let fpDragY = null;
  canvas.addEventListener('pointerdown', (e) => { fpDragY = e.clientY; }, false);
  canvas.addEventListener('pointermove', (e) => {
    if (!S.fp || S.pinch || fpDragY === null) return;
    if (e.pointerId !== G.camPointerId) return;
    const dy = e.clientY - fpDragY;
    S.fpPitch = Math.max(-1.25, Math.min(1.25, S.fpPitch - dy * 0.006));
    fpDragY = e.clientY;
  }, false);

  window.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.code === 'KeyV' && G.state === 'playing') { toggle(); }
  });

  /* ---------- walls ---------- */
  function rayBox(o, d, p, maxT) {
    const sy = p.sy || 1;
    const min = [p.x - p.sx / 2, p.y - sy, p.z - p.sz / 2];
    const max = [p.x + p.sx / 2, p.y, p.z + p.sz / 2];
    const oo = [o.x, o.y, o.z], dd = [d.x, d.y, d.z];
    let t0 = 0, t1 = maxT;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(dd[i]) < 1e-9) { if (oo[i] < min[i] || oo[i] > max[i]) return -1; continue; }
      let a = (min[i] - oo[i]) / dd[i], b = (max[i] - oo[i]) / dd[i];
      if (a > b) { const t = a; a = b; b = t; }
      if (a > t0) t0 = a;
      if (b < t1) t1 = b;
      if (t0 > t1) return -1;
    }
    return t0;
  }
  function solid(p) {
    if (!p || p.taken || p.smashed) return false;
    if (p.type === 'crumble' && p.crumbleState === 'gone') return false;
    if (p.mesh && !p.mesh.visible && p.type !== 'solid' && p.type !== 'arena') return false;
    return !!(p.sx && p.sz);
  }
  const _o = new THREE.Vector3(), _d = new THREE.Vector3();
  // distance from the player focus to the first wall along dir, or Infinity
  function wallDist(focus, dir, maxT) {
    let best = Infinity;
    const plats = W.platforms || [];
    for (const p of plats) {
      if (!solid(p)) continue;
      // skip the platform we stand on if the ray starts above it and goes up/away: still test, cheap
      const t = rayBox(focus, dir, p, maxT);
      if (t > 0.05 && t < best) best = t;
    }
    return best;
  }

  function cutsceneActive() {
    try {
      const A = window.__mspArenas;
      if (A && A.newYear && A.newYear.sceneInfo && A.newYear.sceneInfo().playing) return true;
      if (A && A.marsBoss && A.marsBoss.st && A.marsBoss.st.phase === 'cutscene') return true;
      if (A && A.classroom && A.classroom.state && /horror|scene|cutscene/.test(String(A.classroom.state.phase || ''))) return true;
    } catch (e) {}
    const B = M.Boss;
    if (B && (B.phase === 'intro' || B.phase === 'carry' || B.phase === 'victory')) return true;
    if (G.state === 'wasted') return true;
    return false;
  }

  function setOwnBodyHidden(hide) {
    if (hide) {
      if (S.hidden.length) return;
      playerRoot.traverse((o) => { if ((o.isMesh || o.isSprite) && o.visible) { S.hidden.push(o); o.visible = false; } });
    } else if (S.hidden.length) {
      for (const o of S.hidden) o.visible = true;
      S.hidden = [];
    }
  }

  function eyeHeight() {
    let h = 1.62;
    try { if (window.__mspCrouch && G.crouch) h -= Math.min(0.6, window.__mspCrouch.camDrop ? window.__mspCrouch.camDrop() : 0.45); } catch (e) {}
    const p = M.playerMesh && M.playerMesh();
    if (p && p.userData && p.userData.floatOffset) h += p.userData.floatOffset;
    const sc = p ? p.scale.y : 1;
    return h * (sc > 0.2 ? sc : 1);
  }

  /* ---------- per-frame: smooth zoom (runs in game updateCamera) ---------- */
  let lastT = performance.now();
  function smooth() {
    const now = performance.now();
    let dt = (now - lastT) / 1000; lastT = now;
    if (!(dt > 0)) dt = 0.016;
    dt = Math.min(dt, 0.1);
    const want = S.fp ? MIN_D : S.target;
    G.camDist += (want - G.camDist) * Math.min(1, dt * 9);
    if (Math.abs(want - G.camDist) < 0.01) G.camDist = want;
  }

  /* ---------- before render: apply view after cutscene / indoor cameras ---------- */
  function applyView() {
    const playing = G.state === 'playing';
    btn.style.display = playing ? 'flex' : 'none';
    const cs = cutsceneActive();
    S.cutscene = cs;
    if (!playing || cs) { setOwnBodyHidden(false); return; }
    if (S.fp) {
      setOwnBodyHidden(true);
      const eh = eyeHeight();
      const yaw = G.camYaw;
      // 3rd-person camera sits at +(sin yaw, cos yaw) from the player, so it looks toward -(sin, cos)
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      const cp = Math.cos(S.fpPitch), sp = Math.sin(S.fpPitch);
      camera.position.set(G.x + fx * 0.12, G.y + eh, G.z + fz * 0.12);
      // keep the eye inside walls: if the small forward offset hits a wall, stay at the body centre
      _o.set(G.x, G.y + eh, G.z);
      _d.set(fx, 0, fz);
      if (wallDist(_o, _d, 0.35) < 0.35) camera.position.set(G.x, G.y + eh, G.z);
      camera.lookAt(camera.position.x + fx * cp * 10, camera.position.y + sp * 10, camera.position.z + fz * cp * 10);
      camera.updateMatrixWorld();
    } else {
      setOwnBodyHidden(false);
      // wall between camera and player -> move camera closer
      _o.set(G.x, G.y + 1.35, G.z);
      _d.copy(camera.position).sub(_o);
      const len = _d.length();
      if (len > 0.8) {
        _d.divideScalar(len);
        const w = wallDist(_o, _d, len);
        if (w < len) {
          const d = Math.max(0.45, w - 0.35);
          camera.position.copy(_o).addScaledVector(_d, d);
          camera.lookAt(G.x, G.y + 1.25, G.z);
          camera.updateMatrixWorld();
        }
      }
    }
  }

  // Wrap the game's camera update so zoom is smoothed before the camera is placed.
  window.__mspCamSmooth = smooth;

  const prevRender = renderer.render;
  let inside = false;
  renderer.render = function (sc, cam, ...args) {
    if (sc !== scene || cam !== camera || inside) return prevRender.call(this, sc, cam, ...args);
    inside = true;
    const prevBefore = scene.onBeforeRender;
    const hook = function (...a) {
      if (prevBefore) prevBefore.apply(this, a);
      try { applyView(); } catch (e) { if (!S.err) { S.err = String(e); console.warn('camview', e); } }
    };
    scene.onBeforeRender = hook;
    try { return prevRender.call(this, sc, cam, ...args); }
    finally { inside = false; if (scene.onBeforeRender === hook) scene.onBeforeRender = prevBefore; }
  };

  window.__mspCam = {
    state: S,
    toggle, zoomBy, setFirstPerson,
    isFirstPerson: () => S.fp,
    info: () => ({ fp: S.fp, target: +S.target.toFixed(2), camDist: +G.camDist.toFixed(2), cutscene: S.cutscene, hidden: S.hidden.length })
  };
  updateBtn();
}
