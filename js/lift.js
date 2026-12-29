// Player pick-up ("LIFT") for Monster School Infinite Parkour.
// - Near another player (co-op friend) or a cafeteria student NPC, a "LIFT" button appears (or press G).
// - Normal characters cradle the friend horizontally in their bent arms, in front of the chest; pressing again DROPs them with a light toss forward.
// - Wither Skeleton lifts with his HACK powers: the friend floats in front of him in a BRIGHT GREEN glow,
//   with a green outline, green particles and green beams from Wither's hands and eyes.
// - Co-op sync: packet type 'lift' (custom packet types are routed by js/coop.js Coop.onPacketType).
// - The lifted player's own controls pause while carried; jump 3 times (or tap STRUGGLE) to wriggle free.
// Friendly: no damage.
import * as THREE from '../vendor/three.module.js';

const GREEN = 0x22e83a;
const GREEN_SOFT = 0x55ff65;
// Normal alpha blending keeps the effect green even against the blue sky.
const fxMat = (opacity, extra = {}) => new THREE.MeshBasicMaterial({
  color: GREEN, transparent: true, opacity, blending: THREE.NormalBlending,
  toneMapped: false, fog: false, ...extra
});
const RANGE = 3.4;          // how close you must be to lift someone
const RANGE_Y = 3.2;
const STRUGGLE_NEED = 3;
const ESCAPE_COOLDOWN = 2500; // ms the same carrier can't re-lift right after an escape

export function initLift(M, Coop) {
  const { G, scene, camera, renderer, playerRoot } = M;
  const L = {
    carry: null,        // { carrier, target, mode, since, npcHome? }
    pending: null,      // request we sent, waiting for the target's answer
    seq: 0,
    ended: new Map(),   // "carrier|target" -> seq that ended
    escapeCd: new Map(),// carrier id -> time until which they may not lift me
    struggle: 0,
    lastStruggle: 0,
    near: null,
    fx: null,
    lastBeat: 0,
    toss: null,
    npcToss: null,
    btnShown: ''
  };
  window.__mspLift = L;

  /* ---------------- helpers ---------------- */
  const now = () => performance.now();
  const myId = () => (Coop && Coop.id) || 'local';
  const myChar = () => { const p = M.playerMesh(); return (p && p.userData.name) || ''; };
  const isWither = () => myChar() === 'Wither Skeleton';
  const inRoom = () => !!(Coop && Coop.active);
  const remotes = () => (Coop && Coop.remotes) ? Coop.remotes : new Map();
  const r2 = (n) => Math.round(n * 100) / 100;
  const fwd = (f) => ({ x: Math.sin(f), z: Math.cos(f) });

  function toast(t) { try { M.toast(t); } catch (e) {} }
  function sendLift(obj) {
    if (!inRoom() || !Coop.send) return;
    obj.t = 'lift';
    obj.id = myId();
    Coop.send(obj);
  }
  function nameOf(id) {
    if (id === myId()) return 'You';
    const r = remotes().get(id);
    return r ? r.name : 'Friend';
  }
  function charOf(id) {
    if (id === myId()) return myChar();
    const r = remotes().get(id);
    return r ? r.char : '';
  }
  function keyOf(c, t) { return c + '|' + t; }

  // An entity: local player, a remote co-op player, or an NPC mesh.
  function ent(id) {
    if (id === myId()) {
      const mesh = M.playerMesh();
      return { kind: 'local', id, root: playerRoot, mesh, facing: () => G.facing };
    }
    if (typeof id === 'string' && id.startsWith('npc:')) {
      const npc = npcById(id);
      if (!npc) return null;
      return { kind: 'npc', id, root: npc.mesh, mesh: npc.mesh, npc, facing: () => npc.mesh.rotation.y };
    }
    const r = remotes().get(id);
    if (!r || !r.hasPos) return null;
    return { kind: 'remote', id, root: r.root, mesh: r.mesh, remote: r, facing: () => r.root.rotation.y };
  }

  function headTop(e) {
    if (!e || !e.mesh) return (e ? e.root.position.y : 0) + 2;
    const hi = M.headInfo(e.mesh);
    const sc = e.mesh.scale.y || 1;
    return e.root.position.y + (e.mesh.position.y || 0) + hi.top * sc;
  }
  function bodyHeight(e) {
    if (!e || !e.mesh) return 1.9;
    const hi = M.headInfo(e.mesh);
    return Math.max(0.8, hi.top * (e.mesh.scale.y || 1));
  }

  /* ---------------- NPCs (cafeteria students) ---------------- */
  function npcList() {
    const A = window.__mspArenas;
    if (!A || !A.ctx || A.ctx.current !== 'school' || !A.ctx.cafeNpcs) return [];
    return A.ctx.cafeNpcs.filter(n => n && n.mesh && n.mesh.parent);
  }
  function npcId(n) {
    const i = npcList().indexOf(n);
    return 'npc:' + i;
  }
  function npcById(id) {
    const i = +id.slice(4);
    return npcList()[i] || null;
  }

  /* ---------------- who is near ---------------- */
  function findNear() {
    if (G.state !== 'playing') return null;
    const me = playerRoot.position;
    let best = null, bestD = RANGE;
    remotes().forEach((r, id) => {
      if (!r.hasPos || !r.root.visible) return;
      const dx = r.root.position.x - me.x, dz = r.root.position.z - me.z;
      const dy = Math.abs(r.root.position.y - me.y);
      const d = Math.hypot(dx, dz);
      if (d < bestD && dy < RANGE_Y) { bestD = d; best = { id, kind: 'remote', name: r.name }; }
    });
    for (const n of npcList()) {
      if (L.carry && L.carry.npc === n) continue;
      const wp = new THREE.Vector3();
      n.mesh.getWorldPosition(wp);
      const d = Math.hypot(wp.x - me.x, wp.z - me.z);
      if (d < bestD && Math.abs(wp.y - me.y) < RANGE_Y + 2) { bestD = d; best = { id: npcId(n), kind: 'npc', name: 'Student' }; }
    }
    return best;
  }

  function busy(id) {
    const c = L.carry;
    if (!c) return false;
    return c.carrier === id || c.target === id;
  }
  const iAmCarried = () => !!(L.carry && L.carry.target === myId());
  const iAmCarrier = () => !!(L.carry && L.carry.carrier === myId());

  /* ---------------- actions ---------------- */
  function pressLift() {
    if (G.state !== 'playing') return;
    if (iAmCarried()) { struggle(); return; }
    if (iAmCarrier()) { drop(true); return; }
    if (L.carry) { toast('🙂 Someone is already carrying a friend!'); return; }
    const n = findNear();
    if (!n) { toast('🤲 Come closer to a friend to lift them!'); return; }
    if (n.kind === 'npc') { startCarry(myId(), n.id, isWither() ? 'hack' : 'carry', ++L.seq); return; }
    // co-op player: ask them (they accept if free)
    const mode = isWither() ? 'hack' : 'carry';
    L.pending = { target: n.id, mode, at: now() };
    sendLift({ a: 'req', to: n.id, mode, n: ++L.seq });
    // if the friend runs an older version and never answers, cancel quietly
    const p = L.pending;
    setTimeout(() => { if (L.pending === p && !L.carry) { L.pending = null; toast('🙂 ' + n.name + ' could not be lifted right now'); } }, 2500);
  }

  function startCarry(carrier, target, mode, seq, npc) {
    resetCradle();
    L.carry = { carrier, target, mode: mode === 'hack' ? 'hack' : 'carry', seq: seq || 0, since: now(), npc: npc || null };
    L.pending = null;
    L.struggle = 0;
    if (typeof target === 'string' && target.startsWith('npc:')) {
      const n = npcById(target);
      if (n) {
        L.carry.npc = n;
        L.carry.npcHome = { parent: n.mesh.parent, pos: n.mesh.position.clone(), rot: n.mesh.rotation.clone(), scale: n.mesh.scale.clone() };
      }
    }
    if (L.carry.mode === 'hack') buildFx();
    if (carrier === myId()) {
      const nm = (typeof target === 'string' && target.startsWith('npc:')) ? 'the student' : nameOf(target);
      toast(L.carry.mode === 'hack' ? '🟩 HACK LIFT! ' + nm + ' is floating in your green power!' : '🤲 You lifted ' + nm + '!');
      try { M.AudioSys && M.AudioSys.sfx && M.AudioSys.sfx('jump'); } catch (e) {}
    } else if (target === myId()) {
      toast((L.carry.mode === 'hack' ? '🟩 ' : '🤲 ') + nameOf(carrier) + ' lifted you! Jump 3 times to wriggle free');
    }
  }

  function endCarry(toss, escaped) {
    const c = L.carry;
    if (!c) return;
    L.ended.set(keyOf(c.carrier, c.target), Math.max(c.seq || 0, L.ended.get(keyOf(c.carrier, c.target)) || 0));
    resetCradle();
    if (c.mode === 'hack') {
      const cr = ent(c.carrier);
      const arms = cr && cr.mesh && cr.mesh.userData.parts && cr.mesh.userData.parts.arms;
      if (arms && arms.length === 2) {
        for (const arm of arms) {
          arm.rotation.set(0, 0, 0);
          arm.updateMatrixWorld(true);
        }
      }
    }
    L.carry = null;
    clearFx();
    // undo the carried tilt / lean
    for (const id of [c.target]) {
      const e = ent(id);
      if (!e) continue;
      e.root.rotation.z = 0;
      if (e.kind === 'npc') e.root.rotation.x = 0;
      if (e.mesh && e.kind !== 'npc') e.mesh.rotation.x = 0;
    }
    if (c.npc && c.npcHome) {
      // NPC: light toss, then it hops back to its seat
      const m = c.npc.mesh;
      const ce = ent(c.carrier);
      const f = ce ? ce.facing() : 0;
      const wp = new THREE.Vector3(); m.getWorldPosition(wp);
      if (m.parent !== scene) scene.attach(m);
      L.npcToss = { npc: c.npc, home: c.npcHome, t: 0, start: now(), from: wp.clone(), vx: toss ? fwd(f).x * 4 : 0, vz: toss ? fwd(f).z * 4 : 0, vy: toss ? 3.5 : 0 };
    }
    if (c.target === myId()) {
      const ce = ent(c.carrier);
      const f = ce ? ce.facing() : G.facing;
      if (toss) {
        G.vx = fwd(f).x * 5.5; G.vz = fwd(f).z * 5.5; G.vy = 4.2;
      } else { G.vx = 0; G.vz = 0; G.vy = 0; }
      G.onGround = false;
      if (escaped) {
        L.escapeCd.set(c.carrier, now() + ESCAPE_COOLDOWN);
        toast('💪 You wriggled free!');
      } else toast('🙂 You were put down!');
    }
    if (c.carrier === myId() && !escaped) toast('🙂 Dropped!');
    if (c.carrier === myId() && escaped) toast('💪 ' + nameOf(c.target) + ' wriggled free!');
  }

  function drop(toss) {
    const c = L.carry;
    if (!c || c.carrier !== myId()) return;
    if (!c.npc) sendLift({ a: 'end', carrier: c.carrier, target: c.target, n: c.seq, toss: toss ? 1 : 0 });
    endCarry(toss, false);
  }

  function struggle() {
    if (!iAmCarried()) return;
    const t = now();
    if (t - L.lastStruggle < 120) return;
    L.lastStruggle = t;
    L.struggle++;
    L.wiggle = 1;
    if (L.struggle >= STRUGGLE_NEED) {
      const c = L.carry;
      sendLift({ a: 'end', carrier: c.carrier, target: c.target, n: c.seq, toss: 0, esc: 1 });
      endCarry(false, true);
    } else {
      updateStruggleHint();
    }
  }

  /* ---------------- network ---------------- */
  if (Coop && Coop.onPacketType) {
    Coop.onPacketType('lift', (m) => {
      try { onLiftPacket(m); } catch (e) { console.warn('lift packet', e); }
    });
  }
  function onLiftPacket(m) {
    const me = myId();
    if (m.a === 'req') {
      if (m.to !== me) return;
      const cd = L.escapeCd.get(m.id) || 0;
      const free = !L.carry && G.state === 'playing' && now() > cd && !(window.__mspAfk && false);
      if (!free) { sendLift({ a: 'no', to: m.id }); return; }
      sendLift({ a: 'ok', carrier: m.id, target: me, mode: m.mode, n: m.n });
      startCarry(m.id, me, m.mode, m.n);
      return;
    }
    if (m.a === 'ok') {
      if (m.carrier === me && L.pending && L.pending.target === m.target && !L.carry) {
        startCarry(me, m.target, m.mode, m.n);
        return;
      }
      // observers
      if (m.carrier !== me && m.target !== me) observeStart(m);
      return;
    }
    if (m.a === 'no') {
      if (m.to === me && L.pending) { toast('🙂 ' + nameOf(m.id) + ' is busy right now'); L.pending = null; }
      return;
    }
    if (m.a === 'beat') {
      if (m.carrier === me) return;
      observeStart(m);
      return;
    }
    if (m.a === 'end') {
      const c = L.carry;
      L.ended.set(keyOf(m.carrier, m.target), Math.max(m.n || 0, L.ended.get(keyOf(m.carrier, m.target)) || 0));
      if (c && c.carrier === m.carrier && c.target === m.target) endCarry(!!m.toss && !m.esc, !!m.esc);
      return;
    }
  }
  function observeStart(m) {
    const me = myId();
    if (!m.carrier || !m.target) return;
    const endedN = L.ended.get(keyOf(m.carrier, m.target)) || 0;
    if ((m.n || 0) <= endedN && endedN > 0) return;
    const c = L.carry;
    if (c) {
      if (c.carrier === m.carrier && c.target === m.target) { c.seen = now(); return; }
      return;
    }
    // target is me but I never accepted (e.g. I reloaded)? ignore; my own state decides.
    if (m.target === me) return;
    startCarry(m.carrier, m.target, m.mode, m.n);
    if (L.carry) { L.carry.seen = now(); L.carry.observer = true; }
  }

  /* ---------------- green hack FX ---------------- */
  function buildFx() {
    clearFx();
    const fx = { shells: [], parts: [], beams: [], targetMesh: null, aura: null, light: null };
    const group = new THREE.Group();
    group.name = 'liftHackFx';
    scene.add(group);
    fx.group = group;
    // particles
    const pgeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
    const pmat = fxMat(1);
    for (let i = 0; i < 18; i++) {
      const p = new THREE.Mesh(pgeo, pmat);
      p.userData.liftFx = true;
      group.add(p);
      fx.parts.push(p);
    }
    // beams: 2 hands + 2 eyes
    const bgeo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
    for (let i = 0; i < 4; i++) {
      const bmat = fxMat(0.9, { depthWrite: false });
      const b = new THREE.Mesh(bgeo, bmat);
      b.userData.liftFx = true;
      b.renderOrder = 3;
      const core = new THREE.Mesh(bgeo, fxMat(1, { color: GREEN_SOFT, depthWrite: false }));
      core.scale.set(0.45, 1, 0.45);
      core.userData.liftFx = true;
      core.renderOrder = 4;
      b.add(core);
      group.add(b);
      fx.beams.push(b);
    }
    const amat = fxMat(0.72, { depthWrite: false, side: THREE.BackSide });
    fx.aura = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), amat);
    fx.aura.renderOrder = 2;
    group.add(fx.aura);
    const amat2 = fxMat(0.65, { depthWrite: false, side: THREE.FrontSide });
    fx.aura2 = new THREE.Mesh(new THREE.SphereGeometry(0.92, 18, 14), amat2);
    fx.aura2.renderOrder = 2;
    group.add(fx.aura2);
    fx.light = new THREE.PointLight(GREEN, 2.2, 9, 1.6);
    group.add(fx.light);
    L.fx = fx;
  }
  function addOutline(mesh) {
    const fx = L.fx;
    if (!fx || !mesh || fx.targetMesh === mesh) return;
    removeOutline();
    fx.targetMesh = mesh;
    const omat = fxMat(1, { side: THREE.BackSide });
    const omat2 = fxMat(0.75, { side: THREE.BackSide, depthWrite: false });
    fx.omat = omat; fx.omat2 = omat2;
    const list = [];
    mesh.traverse((o) => { if (o.isMesh && !o.userData.liftFx && o.geometry) list.push(o); });
    for (const o of list) {
      const s = new THREE.Mesh(o.geometry, omat);
      s.scale.setScalar(1.14);
      s.userData.liftFx = true;
      s.renderOrder = -1;
      o.add(s);
      fx.shells.push(s);
      const s2 = new THREE.Mesh(o.geometry, omat2);
      s2.scale.setScalar(1.32);
      s2.userData.liftFx = true;
      s2.renderOrder = -2;
      o.add(s2);
      fx.shells.push(s2);
    }
  }
  function removeOutline() {
    const fx = L.fx;
    if (!fx) return;
    for (const s of fx.shells) if (s.parent) s.parent.remove(s);
    fx.shells = [];
    fx.targetMesh = null;
  }
  function clearFx() {
    if (!L.fx) return;
    removeOutline();
    scene.remove(L.fx.group);
    L.fx = null;
  }
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
  function setBeam(beam, from, to, radius) {
    _d.subVectors(to, from);
    const len = _d.length();
    beam.position.copy(from).addScaledVector(_d, 0.5);
    beam.scale.set(radius, Math.max(0.01, len), radius);
    beam.quaternion.setFromUnitVectors(_up, _d.normalize());
  }
  function updateFx(time) {
    const fx = L.fx, c = L.carry;
    if (!fx || !c) return;
    const tg = ent(c.target), cr = ent(c.carrier);
    if (!tg || !cr) { fx.group.visible = false; return; }
    fx.group.visible = G.state !== 'menu';
    if (tg.mesh) addOutline(tg.mesh);
    const h = bodyHeight(tg);
    const cx = tg.root.position.x, cz = tg.root.position.z;
    const cy = tg.root.position.y + h * 0.5;
    const pulse = 1 + Math.sin(time * 6) * 0.06;
    const rad = Math.max(0.9, h * 0.62) * pulse;
    fx.aura.position.set(cx, cy, cz);
    fx.aura.scale.set(rad, rad * 1.15, rad);
    fx.aura2.position.set(cx, cy, cz);
    fx.aura2.scale.set(rad, rad * 1.15, rad);
    fx.light.position.set(cx, cy, cz);
    fx.parts.forEach((p, i) => {
      const a = time * 2.2 + i * (Math.PI * 2 / fx.parts.length);
      const rr = rad * (0.95 + 0.12 * Math.sin(time * 3 + i));
      const yy = cy + Math.sin(time * 2.6 + i * 1.7) * h * 0.55;
      p.position.set(cx + Math.cos(a) * rr, yy, cz + Math.sin(a) * rr);
      p.rotation.x = time * 3 + i; p.rotation.y = time * 2 + i;
      const s = 0.7 + 0.5 * Math.abs(Math.sin(time * 4 + i));
      p.scale.setScalar(s);
    });
    // beams from carrier hands and eyes
    const f = cr.facing();
    const fw = fwd(f), rt = { x: Math.cos(f), z: -Math.sin(f) };
    const base = cr.root.position;
    const ch = bodyHeight(cr);
    const parts = cr.mesh && cr.mesh.userData.parts;
    const src = [];
    if (parts && parts.arms && parts.arms.length === 2 && cr.mesh) {
      for (let i = 0; i < 2; i++) {
        parts.arms[i].getWorldPosition(_a);
        src.push(_a.clone().add(new THREE.Vector3(0, -0.35 * (cr.mesh.scale.y || 1), 0)));
      }
    } else {
      for (const s of [-1, 1]) src.push(new THREE.Vector3(base.x + rt.x * 0.45 * s + fw.x * 0.3, base.y + ch * 0.62, base.z + rt.z * 0.45 * s + fw.z * 0.3));
    }
    const headY = cr.mesh ? (M.headInfo(cr.mesh).y * (cr.mesh.scale.y || 1)) : ch * 0.85;
    for (const s of [-1, 1]) src.push(new THREE.Vector3(base.x + rt.x * 0.13 * s + fw.x * 0.3, base.y + headY, base.z + rt.z * 0.13 * s + fw.z * 0.3));
    _b.set(cx, cy, cz);
    fx.beams.forEach((b, i) => {
      setBeam(b, src[i], _b, (i < 2 ? 0.06 : 0.045) * (1 + 0.35 * Math.sin(time * 9 + i)));
      b.material.opacity = 0.85 + 0.15 * Math.abs(Math.sin(time * 7 + i));
    });
  }

  /* ---------------- normal carry: cradle the friend in both arms ---------------- */
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const DOWN = V(0, -1, 0), UP = V(0, 1, 0);
  let cradleSaved = null;
  let cradleRoot = null;
  let cradleRig = null;
  let renderingCradle = false;
  const carryBox = new THREE.BoxGeometry(1, 1, 1);
  const npcPivots = new Map();

  function remember(o) {
    if (!o || !cradleSaved || cradleSaved.has(o)) return;
    cradleSaved.set(o, { pos: o.position.clone(), quat: o.quaternion.clone() });
  }
  function relativePoint(obj, root, point = V()) {
    const v = point.clone();
    for (let o = obj; o && o !== root; o = o.parent) {
      o.updateMatrix();
      v.applyMatrix4(o.matrix);
    }
    return v;
  }
  function worldQ(o) {
    o.updateWorldMatrix(true, false);
    return o.getWorldQuaternion(new THREE.Quaternion());
  }
  function aimLimb(o, direction, save = true) {
    if (save) remember(o);
    const d = direction.clone().normalize().applyQuaternion(worldQ(o.parent).invert());
    o.quaternion.setFromUnitVectors(DOWN, d);
    o.updateMatrixWorld(true);
  }
  function halfGeometry(src, upper) {
    const g = src.clone();
    g.computeBoundingBox();
    const bb = g.boundingBox;
    const a = g.attributes.position;
    const height = bb.max.y - bb.min.y;
    for (let i = 0; i < a.count; i++) {
      const t = (a.getY(i) - bb.min.y) / (height || 1);
      a.setY(i, (t - 0.5) * height);
    }
    const uv = g.attributes.uv;
    const normal = g.attributes.normal;
    if (uv && normal) {
      for (let i = 0; i < uv.count; i++) {
        if (Math.abs(normal.getY(i)) < 0.5) uv.setY(i, uv.getY(i) * 0.5 + (upper ? 0.5 : 0));
      }
      uv.needsUpdate = true;
    }
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }

  function clearCradleRig() {
    if (!cradleRig) return;
    for (const j of cradleRig.joints) {
      if (j.bow && j.bow.parent === j.elbow) {
        j.elbow.remove(j.bow);
        j.bow.position.add(j.elbowBase || j.elbow.position);
        j.arm.add(j.bow);
      }
      j.arm.remove(j.upper, j.elbow);
      if (j.extra && j.arm.parent) j.arm.parent.remove(j.arm);
      if (j.orig && !j.extra) j.orig.visible = j.origVisible;
      j.upper.geometry.dispose();
      j.lower.geometry.dispose();
      j.arm.updateMatrixWorld(true);
    }
    cradleRig = null;
  }

  function makeCradleRig(cm) {
    if (cradleRig && cradleRig.mesh === cm) return cradleRig;
    clearCradleRig();
    const parts = cm.userData.parts || {};
    const rig = { mesh: cm, joints: [] };
    cradleRig = rig;
    let limbs = [];
    if (parts.arms && parts.arms.length === 2) limbs = parts.arms.map(arm => ({ arm }));
    else if (parts.tentacles && parts.tentacles.length) {
      limbs = [0, 2, 5, 7].filter(i => parts.tentacles[i]).map(i => ({ arm: parts.tentacles[i] }));
    } else if (parts.head) {
      // Creeper and Slime need supporting arms while holding a friend.
      const h = parts.head;
      const slime = cm.userData.name === 'Slime';
      const torso = cm.children.find(o => o.isMesh && o !== h && !o.userData.liftFx &&
        o.geometry && o.geometry.type === 'BoxGeometry' && o.scale.y > 0.4);
      const source = !slime && torso ? torso : h;
      const hi = M.headInfo(cm);
      const width = slime ? h.scale.x : source.scale.x;
      const y = slime ? hi.y + h.scale.y * 0.30 : hi.y - h.scale.y / 2 - 0.12;
      const len = slime ? 0.48 : 0.65;
      for (const side of [-1, 1]) {
        const arm = new THREE.Group();
        arm.position.set(side * (width / 2 + 0.08), y, 0);
        const mesh = new THREE.Mesh(carryBox, source.material);
        mesh.scale.set(0.20, len, 0.20);
        mesh.position.y = -len / 2;
        mesh.castShadow = source.castShadow;
        arm.add(mesh);
        cm.add(arm);
        limbs.push({ arm, extra: true });
      }
    }
    for (const item of limbs) {
      const arm = item.arm;
      const orig = arm.children.find(o => o.isMesh && !o.userData.liftFx && o.geometry &&
        o.geometry.type === 'BoxGeometry' && o.position.y < 0);
      if (!orig) continue;
      const len = orig.scale.y;
      const top = orig.position.y + len / 2;
      const overlap = Math.min(0.035, len * 0.06);
      const upper = new THREE.Mesh(halfGeometry(orig.geometry, true), orig.material);
      const lower = new THREE.Mesh(halfGeometry(orig.geometry, false), orig.material);
      upper.scale.set(orig.scale.x, len / 2 + overlap, orig.scale.z);
      upper.position.set(orig.position.x, top - len / 4, orig.position.z);
      const elbow = new THREE.Group();
      elbow.position.set(orig.position.x, top - len / 2, orig.position.z);
      lower.scale.set(orig.scale.x, len / 2 + overlap, orig.scale.z);
      lower.position.y = -len / 4;
      upper.castShadow = lower.castShadow = orig.castShadow;
      upper.receiveShadow = lower.receiveShadow = orig.receiveShadow;
      elbow.add(lower);
      arm.add(upper, elbow);
      const j = { base: V(orig.position.x, top, orig.position.z), arm, orig, origVisible: orig.visible, upper, lower, elbow, len, extra: !!item.extra, bow: null };
      orig.visible = false;
      const bow = parts.extra && parts.extra.bow;
      if (bow && bow.parent === arm) {
        arm.remove(bow);
        bow.position.sub(elbow.position);
        elbow.add(bow);
        j.bow = bow;
      }
      rig.joints.push(j);
    }
    return rig;
  }

  function measureFriend(tg) {
    const m = tg.mesh;
    const parts = m.userData.parts;
    if (parts && parts.head) {
      const h = parts.head;
      const hp = relativePoint(h, m);
      const name = m.userData.name;
      if (name === 'Ghast' || name === 'Slime') {
        return { center: hp, back: Math.abs(h.scale.z) / 2, depth: Math.abs(h.scale.z) };
      }
      const headDepth = Math.abs(h.scale.z) || 0.5;
      const torso = m.children.find(o => o.isMesh && o !== h && !o.userData.liftFx && !o.userData.noSkin &&
        o.geometry && o.geometry.type === 'BoxGeometry' && o.scale.y > 0.35 && Math.abs(o.position.x) < 0.05);
      const td = torso ? Math.abs(torso.scale.z) : headDepth * 0.6;
      const top = hp.y + Math.abs(h.scale.y) / 2;
      return { center: V(0, top * 0.5, torso ? torso.position.z : 0), back: td / 2, depth: Math.max(td, headDepth) };
    }
    const box = new THREE.Box3();
    function visit(o, mat) {
      if (!o || o.userData.liftFx) return;
      if (o !== m) { o.updateMatrix(); mat = mat.clone().multiply(o.matrix); }
      if (o.isMesh && o.geometry && o.visible) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        box.union(o.geometry.boundingBox.clone().applyMatrix4(mat));
      }
      for (const ch of o.children) visit(ch, mat);
    }
    const cached = npcPivots.get(m);
    if (cached && cached.measure) return cached.measure;
    visit(m, new THREE.Matrix4());
    if (box.isEmpty()) return { center: V(0, 0.8, 0), back: 0.2, depth: 0.4 };
    const size = box.getSize(V());
    const center = box.getCenter(V());
    const body = m.userData.body;
    const torso = body && body.children.find(o => o.isMesh && o.scale.y > 0.6 && o.scale.z < 0.4);
    if (torso) {
      center.z = relativePoint(torso, m).z;
      return { center, back: torso.scale.z / 2, depth: Math.max(torso.scale.z, 0.5) };
    }
    return { center, back: size.z / 2, depth: size.z };
  }

  function restoreCradleVisuals() {
    if (!cradleSaved) return;
    const saved = cradleSaved;
    cradleSaved = null;
    for (const [o, st] of saved) {
      o.position.copy(st.pos);
      o.quaternion.copy(st.quat);
    }
    if (cradleRoot) {
      cradleRoot.root.position.copy(cradleRoot.position);
      cradleRoot.root.quaternion.copy(cradleRoot.quaternion);
      saved.set(cradleRoot.root, null);
      cradleRoot = null;
    }
    for (const o of saved.keys()) o.updateMatrixWorld(true);
  }

  function dangleNpc(tm, forward, time, measure) {
    const body = tm.userData.body;
    let data = npcPivots.get(tm);
    if (!data) {
      data = { pivots: [], body, measure };
      npcPivots.set(tm, data);
      for (const o of body.children.slice()) {
        if (!o.isMesh) continue;
        const arm = Math.abs(o.position.z - 0.42) < 0.01 && Math.abs(o.position.y - 0.72) < 0.01 && o.scale.z > 0.5;
        const thigh = Math.abs(o.position.z - 0.36) < 0.01 && Math.abs(o.position.y - 0.20) < 0.01 && o.scale.z > 0.5;
        const shin = Math.abs(o.position.z - 0.62) < 0.01 && Math.abs(o.position.y + 0.20) < 0.01;
        const creeperLeg = Math.abs(o.position.y - 0.14) < 0.01 && Math.abs(Math.abs(o.position.z) - 0.20) < 0.01;
        if (!arm && !thigh && !shin && !creeperLeg) continue;
        const pivot = new THREE.Group();
        const original = { position: o.position.clone(), quaternion: o.quaternion.clone() };
        const len = (arm || thigh) ? o.scale.z : o.scale.y;
        if (arm || thigh) pivot.position.set(o.position.x, o.position.y, 0.11);
        else pivot.position.set(o.position.x, o.position.y + len / 2, o.position.z);
        body.add(pivot);
        body.remove(o);
        o.position.set(0, -len / 2, 0);
        if (arm || thigh) o.rotation.set(Math.PI / 2, 0, 0);
        pivot.add(o);
        data.pivots.push({ pivot, o, original, arm, side: Math.sign(pivot.position.x) });
      }
    }
    data.pivots.forEach((p, i) => {
      const side = p.side || 1;
      const d = p.arm
        ? V(side * 0.12, -0.65, 0.72 + Math.sin(time * 3 + i) * 0.1)
        : V(0.82, -0.52 + Math.sin(time * 3.4 + i) * 0.1, 0.22 * side);
      aimLimb(p.pivot, forward(d), false);
    });
  }

  function clearNpcPivots() {
    for (const data of npcPivots.values()) {
      for (const p of data.pivots) {
        p.pivot.remove(p.o);
        p.o.position.copy(p.original.position);
        p.o.quaternion.copy(p.original.quaternion);
        data.body.add(p.o);
        data.body.remove(p.pivot);
      }
    }
    npcPivots.clear();
  }

  function applyCradle(time) {
    const c = L.carry;
    if (!c || c.mode === 'hack') return;
    const cr = ent(c.carrier), tg = ent(c.target);
    if (!cr || !tg || !cr.mesh || !tg.mesh) return;
    const cm = cr.mesh, tm = tg.mesh;
    const rig = makeCradleRig(cm);
    cradleSaved = new Map();

    cr.root.updateWorldMatrix(true, true);
    const f = cr.facing();
    const cq = new THREE.Quaternion().setFromAxisAngle(UP, f);
    const ci = cq.clone().invert();
    const origin = cr.root.getWorldPosition(V());
    const forward = d => d.clone().applyQuaternion(cq);
    const local = (o, p = V()) => {
      o.updateWorldMatrix(true, false);
      return o.localToWorld(p.clone()).sub(origin).applyQuaternion(ci);
    };

    const cs = cm.getWorldScale(V()), ts = tm.getWorldScale(V());
    const name = cm.userData.name;
    const unit = Math.max(0.35, Math.abs(cs.x));
    const friend = measureFriend(tg);
    const back = friend.back * Math.abs(ts.z);
    const depth = friend.depth * Math.abs(ts.z);
    const parts = cm.userData.parts || {};

    function bounds(o) {
      const box = new THREE.Box3();
      if (!o || !o.geometry) return box;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const bb = o.geometry.boundingBox;
      for (let i = 0; i < 8; i++) {
        box.expandByPoint(local(o, V(
          i & 1 ? bb.max.x : bb.min.x,
          i & 2 ? bb.max.y : bb.min.y,
          i & 4 ? bb.max.z : bb.min.z)));
      }
      return box;
    }

    const isGhast = name === 'Ghast';
    const compact = isGhast || name === 'Slime';
    const carrierBody = compact ? parts.head :
      (cm.children.find(o => o.isMesh && o !== parts.head && !o.userData.liftFx && !o.userData.noSkin &&
        o.geometry && o.geometry.type === 'BoxGeometry' && o.scale.y > 0.35 && Math.abs(o.position.x) < 0.05) || parts.head);
    const bodyBox = bounds(carrierBody);
    const headBox = bounds(parts.head);
    const bodyCenter = bodyBox.isEmpty() ? V(0, 1.08 * unit, 0) : bodyBox.getCenter(V());
    const front = bodyBox.isEmpty() ? 0.14 * unit : bodyBox.max.z;
    const sway = Math.sin(time * 3.2) * 0.012 * unit;

    let wiggle = 0;
    if (L.wiggle > 0) {
      wiggle = Math.sin(time * 40) * 0.08 * L.wiggle;
      L.wiggle = Math.max(0, L.wiggle - 0.04);
    }

    // Lie flat on the back, head toward the carrier's -X side.
    const tilt = wiggle;
    const yAxis = V(-Math.cos(tilt), Math.sin(tilt), 0).normalize();
    const zAxis = V(0, 1, 0.10);
    zAxis.addScaledVector(yAxis, -zAxis.dot(yAxis)).normalize();
    const xAxis = V().crossVectors(yAxis, zAxis).normalize();
    const desiredQ = cq.clone().multiply(
      new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis)));

    // Chest/stomach level, with the whole friend below the carrier's head.
    let centerY = bodyCenter.y + sway;
    if (isGhast) centerY -= bodyBox.isEmpty() ? 0 : (bodyBox.max.y - bodyBox.min.y) * 0.25;
    const verticalRadius = Math.max(back, depth * 0.5);
    if (!compact && !headBox.isEmpty()) {
      centerY = Math.min(centerY, headBox.min.y - verticalRadius - 0.05 * unit);
    }

    // Offset = half the carrier's depth + half the friend's thickness + a small gap.
    const thickness = Math.max(back, depth * 0.5);
    const gap = 0.04;
    let centerZ = Math.max(0, front) + thickness + gap;
    if (!headBox.isEmpty() && centerY + thickness > headBox.min.y) {
      centerZ = Math.max(centerZ, headBox.max.z + thickness + gap);
    }

    // Raise only enough for the body and dangling limbs to stay above the ground.
    const tp = tm.userData.parts || {};
    let drop = verticalRadius;
    for (const limb of (tp.arms || [])) {
      const len = limb.children.reduce((n, o) => o.isMesh && !o.userData.liftFx ? Math.max(n, o.scale.y) : n, 0);
      drop = Math.max(drop, len * Math.abs(ts.y) * 0.62 + 0.08 * Math.abs(ts.x));
    }
    for (const limb of (tp.legs || [])) {
      const len = limb.userData.legLen || limb.children.reduce((n, o) => o.isMesh && !o.userData.liftFx ? Math.max(n, o.scale.y) : n, 0);
      drop = Math.max(drop, len * Math.abs(ts.y) * 0.65 + 0.08 * Math.abs(ts.x));
    }
    if ((tp.tentacles || []).length) drop = Math.max(drop, verticalRadius + 0.35 * Math.abs(ts.y));
    if (tg.kind === 'npc') drop = Math.max(drop, 0.48 * Math.abs(ts.y));
    const groundY = cr.kind === 'local' ? G.y : (cr.root.getWorldPosition(V()).y - (cm.userData.floatOffset || 0));
    const minY = groundY - origin.y + drop + 0.04;
    // Ghast carriers float; don't force the friend up to the Ghast's floating origin more than needed.
    centerY = Math.max(centerY, minY);

    // Anatomical support points expressed across the carrier.
    const across = localY => -(localY - friend.center.y) * Math.abs(ts.y);
    let backX = -0.28 * unit, kneeX = 0.28 * unit;
    if (tp.head && tp.head.parent && tm.userData.name !== 'Ghast' && tm.userData.name !== 'Slime') {
      const hp = relativePoint(tp.head, tm);
      const legs = tp.legs || [];
      const hip = legs.length ? relativePoint(legs[0], tm).y : hp.y * 0.45;
      const neck = hp.y - Math.abs(tp.head.scale.y) / 2;
      backX = across(hip + (neck - hip) * 0.65);
      if (legs.length) {
        const l = legs[0];
        const len = l.userData.legLen || 0.6;
        kneeX = across(hip - len * 0.45);
      } else kneeX = across(friend.center.y * 0.4);
    } else if (tg.kind === 'npc' && tm.userData.body) {
      backX = across(0.82);
      kneeX = across(0.25);
    } else {
      const half = verticalRadius * 0.55;
      backX = -half;
      kneeX = half;
    }

    if (rig.joints.length) {
      const toWorld = v => forward(v).add(origin);
      rig.joints.forEach((j, i) => {
        const arm = j.arm;
        const side = arm.position.x < -0.001 ? -1 : 1;
        const shoulder = local(arm, j.base);
        j.upper.material = j.lower.material = j.orig.material;
        j.orig.visible = false;

        const armScale = j.orig.getWorldScale(V());
        const halfArm = Math.min(Math.abs(armScale.x), Math.abs(armScale.z)) * 0.5;
        const supportX = side < 0 ? backX : kneeX;
        const foreY = centerY - back - halfArm;

        // Upper arm bends down and forward; the forearm runs forward directly beneath the friend.
        const elbow = V(
          shoulder.x + (supportX - shoulder.x) * 0.55,
          foreY - 0.015 * unit,
          Math.max(front + 0.02 * unit, centerZ - verticalRadius - 0.04 * unit)
        );
        if (isGhast) {
          // Ghast tentacles start below its body, beside and behind the lower front edge.
          elbow.z = front + 0.02 * unit;
        }
        const hand = V(
          supportX,
          foreY,
          centerZ + Math.max(0.12 * unit, verticalRadius * 0.85)
        );

        const sw = toWorld(shoulder), ew = toWorld(elbow), hw = toWorld(hand);
        aimLimb(arm, ew.clone().sub(sw));
        const base = j.base;
        const el = arm.worldToLocal(ew.clone());
        const upperLen = Math.max(0.05, -el.y + base.y);
        const overlap = Math.min(0.035, j.len * 0.06);
        j.upper.scale.y = upperLen + overlap;
        j.upper.position.set(base.x, base.y - upperLen / 2, base.z);
        if (!j.elbowBase) j.elbowBase = j.elbow.position.clone();
        j.elbow.position.set(base.x, base.y - upperLen, base.z);
        arm.updateMatrixWorld(true);

        aimLimb(j.elbow, hw.clone().sub(ew));
        const hl = j.elbow.worldToLocal(hw.clone());
        const lowerLen = Math.max(0.05, -hl.y);
        j.lower.scale.y = lowerLen + overlap;
        j.lower.position.set(0, -lowerLen / 2, 0);
        j.elbow.updateMatrixWorld(true);
      });
    }

    const center = forward(V(0, centerY, centerZ)).add(origin);

    const root = tg.root;
    if (tg.kind === 'npc' && root.parent !== scene) scene.attach(root);
    remember(root);
    if (tm !== root) {
      remember(tm);
      tm.rotation.x = 0;
      tm.rotation.z = 0;
    }
    root.updateWorldMatrix(true, true);
    const parent = root.parent;
    const parentQ = parent ? worldQ(parent) : new THREE.Quaternion();
    root.quaternion.copy(parentQ.clone().invert().multiply(desiredQ));
    root.updateMatrixWorld(true);
    const actual = tm.localToWorld(friend.center.clone());
    const rootWorld = root.getWorldPosition(V()).add(center.clone().sub(actual));
    root.position.copy(parent ? parent.worldToLocal(rootWorld.clone()) : rootWorld);
    root.updateMatrixWorld(true);
    if (tg.kind === 'remote') root.visible = G.state !== 'menu';

    // Between rendered frames keep an upright character at a sensible position for dropping.
    const logicalWorld = center.clone();
    logicalWorld.y = Math.max(origin.y + 0.05, center.y - bodyHeight(tg) * 0.25);
    const logical = parent ? parent.worldToLocal(logicalWorld.clone()) : logicalWorld.clone();
    const upright = new THREE.Quaternion().setFromAxisAngle(UP, f);
    cradleRoot = {
      root,
      position: logical,
      quaternion: parentQ.clone().invert().multiply(upright)
    };
    if (tg.kind === 'local') {
      const fo = tm.userData.floatOffset || 0;
      G.x = logical.x; G.y = logical.y - fo; G.z = logical.z;
      G.vx = G.vy = G.vz = 0;
      G.onGround = false;
      G.invulnTimer = Math.max(G.invulnTimer, 0.6);
      G.facing = f;
    }

    // Arms hang beside the body; thighs rest across the forearm and lower legs dangle at the knees.
    (tp.arms || []).forEach((a, i) => {
      const side = a.position.x < 0 ? -1 : 1;
      const d = V(-0.48, -0.77, side * 0.40 + Math.sin(time * 3 + i * 1.7) * 0.06).normalize();
      // Keep both arms from swinging back into the carrier.
      if (d.z < 0) {
        d.set(-0.72, -0.65, -0.10).normalize();
      }
      aimLimb(a, forward(d));
    });
    (tp.legs || []).forEach((l, i) => {
      const side = l.position.x < 0 ? -1 : 1;
      const thigh = V(0.98, -0.12, side * 0.08).normalize();
      aimLimb(l, forward(thigh));
      if (l.userData.knee) {
        remember(l.userData.knee);
        aimLimb(l.userData.knee, forward(V(0.55, -0.80 + Math.sin(time * 3 + i) * 0.06, side * 0.12)));
      }
    });
    (tp.tentacles || []).forEach((t, i) => {
      aimLimb(t, forward(V(0.65, -0.32, 0.10 + Math.sin(time * 3 + i) * 0.08)));
    });
    if (tg.kind === 'npc' && tm.userData.body) dangleNpc(tm, forward, time, friend);

    root.updateMatrixWorld(true);
    cr.root.updateMatrixWorld(true);
  }

  function resetCradle() {
    restoreCradleVisuals();
    clearCradleRig();
    clearNpcPivots();
  }

  /* ---------------- placing carried characters ---------------- */
  function carryPose(time) {
    const c = L.carry;
    if (!c) return null;
    const cr = ent(c.carrier), tg = ent(c.target);
    if (!cr || !tg) return null;
    const f = cr.facing();
    const fw = fwd(f);
    const base = cr.root.position;
    let x, y, z, face;
    if (c.mode === 'hack') {
      const dist = 2.6 + Math.min(1.2, bodyHeight(tg) * 0.25);
      x = base.x + fw.x * dist;
      z = base.z + fw.z * dist;
      y = base.y + 1.15 + Math.sin(time * 2.4) * 0.14;
      face = f + Math.PI; // look back at Wither
    } else {
      x = base.x;
      z = base.z;
      y = headTop(cr) + 0.12 + Math.sin(time * 5) * 0.04;
      face = f;
    }
    return { cr, tg, x, y, z, face, f };
  }

  function applyPose(time) {
    const c = L.carry;
    if (!c) return;
    const p = carryPose(time);
    if (!p) {
      // someone vanished (left the room) -> release
      if (c.carrier !== myId() || !c.npc) {
        const gone = now() - (c.seen || c.since) > 1500;
        if (gone) endCarry(false, false);
      }
      return;
    }
    const tg = p.tg, cr = p.cr;
    if (c.mode !== 'hack') {
      // The renderer applies the cradle pose after all other animation hooks.
      if (!renderingCradle) {
        applyCradle(time);
        restoreCradleVisuals();
      }
      return;
    }
    let wig = 0;
    if (L.wiggle > 0) { wig = Math.sin(time * 40) * 0.25 * L.wiggle; L.wiggle = Math.max(0, L.wiggle - 0.04); }
    if (tg.kind === 'local') {
      G.x = p.x; G.y = p.y; G.z = p.z;
      G.vx = 0; G.vy = 0; G.vz = 0;
      G.onGround = false;
      G.invulnTimer = Math.max(G.invulnTimer, 0.6);
      G.facing = p.face;
      const fo = (tg.mesh && tg.mesh.userData.floatOffset) || 0;
      playerRoot.position.set(p.x, p.y + fo, p.z);
      playerRoot.rotation.y = p.face;
      playerRoot.rotation.z = wig + (c.mode === 'hack' ? Math.sin(time * 3) * 0.06 : 0);
      if (tg.mesh) tg.mesh.rotation.x = c.mode === 'hack' ? 0 : -0.12;
    } else if (tg.kind === 'remote') {
      tg.root.position.set(p.x, p.y, p.z);
      tg.root.rotation.y = p.face;
      tg.root.rotation.z = wig + (c.mode === 'hack' ? Math.sin(time * 3) * 0.06 : 0);
      tg.root.visible = G.state !== 'menu';
      if (tg.mesh) tg.mesh.rotation.x = c.mode === 'hack' ? 0 : -0.12;
    } else if (tg.kind === 'npc') {
      const m = tg.root;
      if (m.parent !== scene) scene.attach(m);
      m.position.set(p.x, p.y, p.z);
      m.rotation.set(0, p.face, wig);
    }
    // carrier pose: arms up while holding someone overhead (normal carry)
    if (c.mode !== 'hack') {
      const em = window.__mspEmotes;
      const emoting = em && em.state && ((cr.kind === 'local' && em.state.active) || (cr.kind === 'remote' && em.state.remote && em.state.remote.has && em.state.remote.has(cr.id)));
      const arms = cr.mesh && cr.mesh.userData.parts && cr.mesh.userData.parts.arms;
      if (!emoting && arms && arms.length === 2) {
        arms[0].rotation.x = -2.85; arms[1].rotation.x = -2.85;
        arms[0].rotation.z = 0.12; arms[1].rotation.z = -0.12;
      }
    } else {
      // Wither holds his arms out toward the floating friend
      const arms = cr.mesh && cr.mesh.userData.parts && cr.mesh.userData.parts.arms;
      const em = window.__mspEmotes;
      const emoting = em && em.state && ((cr.kind === 'local' && em.state.active) || (cr.kind === 'remote' && em.state.remote && em.state.remote.has && em.state.remote.has(cr.id)));
      if (!emoting && arms && arms.length === 2) {
        arms[0].rotation.x = -1.45; arms[1].rotation.x = -1.45;
        arms[0].rotation.z = -0.15; arms[1].rotation.z = 0.15;
      }
    }
  }

  function updateNpcToss(dt) {
    const t = L.npcToss;
    if (!t) return;
    const m = t.npc.mesh;
    t.t += dt;
    // wall clock too: on slow devices the frame dt is clamped, so don't leave the NPC floating
    if (t.t < 0.7 && now() - t.start < 1400) {
      t.vy -= 14 * dt;
      m.position.x += t.vx * dt; m.position.z += t.vz * dt; m.position.y += t.vy * dt;
      m.rotation.y += dt * 5;
    } else {
      // hop back home
      const home = t.home;
      if (m.parent !== home.parent && home.parent) home.parent.add(m);
      m.position.copy(home.pos); m.rotation.copy(home.rot); m.scale.copy(home.scale);
      L.npcToss = null;
    }
  }

  /* ---------------- UI ---------------- */
  const style = document.createElement('style');
  style.textContent = [
    '#liftBtn{position:fixed;z-index:26;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 22px);min-width:92px;height:62px;border-radius:16px;border:3px solid #111;background:linear-gradient(180deg,#ffd35a,#f0a020);color:#2a1a00;font-weight:900;font-family:inherit;display:none;flex-direction:column;align-items:center;justify-content:center;gap:1px;box-shadow:0 4px 0 #111;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-user-select:none;padding:0 12px}',
    '#liftBtn span{font-size:24px;line-height:1}',
    '#liftBtn small{font-size:12px;line-height:1;letter-spacing:.5px}',
    '#liftBtn.drop{background:linear-gradient(180deg,#ff9a6a,#e0552a);color:#fff}',
    '#liftBtn.hack{background:linear-gradient(180deg,#4cff6b,#14942d);color:#031c08;border-color:#0b3d12;box-shadow:0 4px 0 #0b3d12,0 0 14px rgba(57,255,90,.8)}',
    '#liftBtn.struggle{background:linear-gradient(180deg,#8fd3ff,#3a8dde);color:#fff}',
    'body.lift-touch #liftBtn{left:calc(env(safe-area-inset-left) + 236px);transform:none;bottom:calc(env(safe-area-inset-bottom) + 22px);min-width:84px;height:58px}',
    '#liftHint{position:fixed;z-index:26;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 92px);background:rgba(0,0,0,.55);color:#fff;font-weight:800;font-size:13px;padding:5px 12px;border-radius:10px;display:none;pointer-events:none;white-space:nowrap}',
    'body.lift-touch #liftHint{bottom:calc(env(safe-area-inset-bottom) + 88px)}',
    '#liftHint.green{background:rgba(6,60,16,.75);color:#b6ffc6;border:2px solid #39ff5a}'
  ].join('\n');
  document.head.appendChild(style);
  const btn = document.createElement('button');
  btn.id = 'liftBtn';
  btn.type = 'button';
  btn.innerHTML = '<span>🤲</span><small>LIFT</small>';
  document.body.appendChild(btn);
  const hint = document.createElement('div');
  hint.id = 'liftHint';
  document.body.appendChild(hint);
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); pressLift(); });
  btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); });

  function isTouch() { const t = document.getElementById('touch'); return !!(t && !t.classList.contains('hidden')); }
  function setBtn(kind, ico, label) {
    const k = kind + '|' + label;
    if (L.btnShown === k) return;
    L.btnShown = k;
    btn.className = kind;
    btn.innerHTML = '<span>' + ico + '</span><small>' + label + '</small>';
  }
  function updateStruggleHint() {
    hint.textContent = 'JUMP ' + Math.max(0, STRUGGLE_NEED - L.struggle) + ' more time' + (STRUGGLE_NEED - L.struggle === 1 ? '' : 's') + ' to wriggle free!';
  }
  function updateUi() {
    document.body.classList.toggle('lift-touch', isTouch());
    const playing = G.state === 'playing';
    let show = false;
    if (playing && iAmCarrier()) {
      show = true;
      const hack = L.carry.mode === 'hack';
      setBtn(hack ? 'drop hack' : 'drop', hack ? '🟩' : '🤲', 'DROP');
      hint.style.display = '';
      hint.className = hack ? 'green' : '';
      hint.textContent = hack ? '🟩 Hack lift — move around to carry your friend!' : '🤲 Carrying a friend — press DROP to put them down';
    } else if (playing && iAmCarried()) {
      show = true;
      setBtn('struggle', '💪', 'STRUGGLE ' + L.struggle + '/' + STRUGGLE_NEED);
      hint.style.display = '';
      hint.className = L.carry.mode === 'hack' ? 'green' : '';
      updateStruggleHint();
    } else if (playing && !L.carry) {
      L.near = findNear();
      if (L.near) {
        show = true;
        const hack = isWither();
        setBtn(hack ? 'hack' : '', hack ? '🟩' : '🤲', hack ? 'HACK LIFT' : 'LIFT');
        hint.style.display = isTouch() ? 'none' : '';
        hint.className = hack ? 'green' : '';
        hint.textContent = 'Press G to lift ' + (L.near.kind === 'npc' ? 'the student' : L.near.name);
      }
    }
    if (!show) { hint.style.display = 'none'; L.near = null; }
    btn.style.display = show ? 'flex' : 'none';
  }

  /* ---------------- input ---------------- */
  function typing(e) {
    const t = e.target;
    return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
  }
  window.addEventListener('keydown', (e) => {
    if (typing(e)) return;
    if (e.code === 'KeyG' && !e.repeat) {
      if (G.state !== 'playing') return;
      if (iAmCarried()) return;
      if (!iAmCarrier() && !findNear() && !L.carry) return;
      e.preventDefault();
      pressLift();
      return;
    }
    if (iAmCarried() && !e.repeat) {
      const kb = M.keybinds || {};
      if (e.code === kb.jump || e.code === 'Space' || e.code === 'KeyG') struggle();
    }
  }, true);
  const jb = document.getElementById('btnJump');
  if (jb) jb.addEventListener('pointerdown', () => { if (iAmCarried()) struggle(); }, true);

  /* ---------------- frame ---------------- */
  // Runs right before the game draws the frame (after physics and after the co-op smoothing),
  // so carried characters are drawn exactly where they should be.
  function beforeRender() {
    const time = performance.now() / 1000;
    try {
      if (L.carry && G.state !== 'playing' && G.state !== 'wasted') {
        // paused is fine; leaving to menu releases
        if (G.state === 'menu') { if (iAmCarrier() && !L.carry.npc) sendLift({ a: 'end', carrier: L.carry.carrier, target: L.carry.target, n: L.carry.seq }); endCarry(false, false); }
      }
      if (L.carry && L.carry.npc && !L.carry.npc.mesh.parent) endCarry(false, false);
      if (L.carry && !L.carry.npc) {
        const other = L.carry.carrier === myId() ? L.carry.target : L.carry.carrier;
        if (inRoom() && !remotes().has(other) && now() - L.carry.since > 1200) endCarry(false, false);
        if (!inRoom()) endCarry(false, false);
      }
      applyPose(time);
      if (L.fx) updateFx(time);
      // heartbeat so friends who missed a packet (or joined late) still see the carry
      if (L.carry && iAmCarrier() && !L.carry.npc && now() - L.lastBeat > 1000) {
        L.lastBeat = now();
        sendLift({ a: 'beat', carrier: L.carry.carrier, target: L.carry.target, mode: L.carry.mode, n: L.carry.seq });
      }
      // observer: carrier stopped sending heartbeats -> release
      if (L.carry && L.carry.observer && now() - (L.carry.seen || L.carry.since) > 4500) endCarry(false, false);
      // carried player left the room
    } catch (e) { if (!L.err) { L.err = String(e && e.stack || e); console.warn('lift', e); } }
  }
  const prev = scene.onBeforeRender;
  scene.onBeforeRender = function (...args) {
    if (prev) prev.apply(this, args);
    beforeRender();
  };

  // Run after emotes, crouching and other render hooks, and refresh matrices for this frame.
  if (renderer) {
    const previousRender = renderer.render;
    renderer.render = function (sc, cam, ...args) {
      if (sc !== scene || renderingCradle) return previousRender.call(this, sc, cam, ...args);
      if (!L.carry) {
        resetCradle();
        return previousRender.call(this, sc, cam, ...args);
      }
      renderingCradle = true;
      let activeHook = true;
      const prevBefore = scene.onBeforeRender;
      const outerBefore = function (...a) {
        prevBefore.apply(this, a);
        if (!activeHook) return;
        try {
          if (L.carry && L.carry.mode !== 'hack') {
            restoreCradleVisuals();
            applyCradle(performance.now() / 1000);
          } else if (L.carry) {
            const cr = ent(L.carry.carrier), tg = ent(L.carry.target);
            if (cr) cr.root.updateMatrixWorld(true);
            if (tg) tg.root.updateMatrixWorld(true);
            if (L.fx) L.fx.group.updateMatrixWorld(true);
          }
        } catch (e) {
          if (!L.err) { L.err = String(e && e.stack || e); console.warn('lift', e); }
        }
      };
      scene.onBeforeRender = outerBefore;
      const prevAfter = scene.onAfterRender;
      const outerAfter = function (...a) {
        restoreCradleVisuals();
        prevAfter.apply(this, a);
      };
      scene.onAfterRender = outerAfter;
      try {
        return previousRender.call(this, sc, cam, ...args);
      } finally {
        activeHook = false;
        restoreCradleVisuals();
        if (scene.onBeforeRender === outerBefore) scene.onBeforeRender = prevBefore;
        if (scene.onAfterRender === outerAfter) scene.onAfterRender = prevAfter;
        renderingCradle = false;
      }
    };
  }

  let last = performance.now();
  function tick(t) {
    requestAnimationFrame(tick);
    let dt = (t - last) / 1000; last = t;
    if (!(dt > 0)) dt = 0.016;
    dt = Math.min(dt, 0.1);
    try { updateNpcToss(dt); updateUi(); } catch (e) { if (!L.uiErr) { L.uiErr = String(e); console.warn('lift ui', e); } }
  }
  requestAnimationFrame(tick);

  // debug helpers for tests
  L.debug = {
    press: pressLift,
    state: () => L.carry ? { carrier: L.carry.carrier, target: L.carry.target, mode: L.carry.mode, observer: !!L.carry.observer } : null,
    near: () => findNear(),
    struggle: () => L.struggle,
    myId
  };
}
