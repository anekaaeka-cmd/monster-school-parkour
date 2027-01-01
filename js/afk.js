// AFK mode for Monster School Infinite Parkour (solo + co-op synced).
// Loaded from index.html after js/coop.js. Keeps hooks in other files minimal.
import * as THREE from '../vendor/three.module.js';
import { applyEmotePose, clearEmotePose } from './emotes.js';

const IDLE_MS = 60000;          // auto-AFK after 60 s without input
const STICKER_URL = 'stickers/afk.png';
const SEND_GAP_MS = 1500;       // repeat AFK state so late joiners see it

function boot() {
  const M = window.__msp;
  if (!M) { setTimeout(boot, 60); return; }
  init(M);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

function init(M) {
  const { G, scene, camera, renderer, playerRoot } = M;
  const Coop = () => window.__coop || null;

  const S = {
    afk: false, auto: false, since: 0,
    lastInput: performance.now(),
    saved: null, savedHp: null,
    enterGuardUntil: 0,
    remote: new Map(),
    lastSend: 0, lastSentVal: null,
    poseT: 0
  };

  const st = document.createElement('style');
  st.id = 'msp-afk-style';
  st.textContent = [
    '#afkBtn{position:fixed;left:128px;bottom:14px;z-index:24;display:flex;align-items:center;gap:5px;',
    'padding:8px 11px;border-radius:14px;border:2px solid rgba(255,255,255,.35);',
    'background:linear-gradient(180deg,#7f8cff,#4653c9);color:#fff;font-weight:900;font-size:13px;cursor:pointer;',
    'box-shadow:0 4px 12px rgba(0,0,0,.35);user-select:none;-webkit-tap-highlight-color:transparent;}',
    '#afkBtn.in-touch{left:128px;bottom:auto;top:162px;}',
    '#afkBtn.on{background:linear-gradient(180deg,#ffd35a,#e08b12);color:#1d1204;}',
    '#afkBtn:active{transform:scale(.95);}',
    '#afkBtn.hidden{display:none !important;}',
    '#afkBadge{position:fixed;left:50%;top:74px;transform:translateX(-50%);z-index:26;padding:6px 14px;border-radius:14px;',
    'background:rgba(20,24,48,.82);border:2px solid rgba(170,190,255,.6);color:#fff;font-weight:900;font-size:14px;pointer-events:none;text-shadow:1px 1px 0 #000;}',
    '#afkBadge.hidden{display:none !important;}',
    '#afkWelcome{position:fixed;left:50%;top:38%;transform:translate(-50%,-50%) scale(.8);z-index:60;padding:14px 26px;border-radius:20px;',
    'background:linear-gradient(180deg,#fff6c9,#ffd35a);border:3px solid #b8740a;color:#3a2404;font-weight:900;font-size:24px;',
    'box-shadow:0 10px 30px rgba(0,0,0,.45);pointer-events:none;opacity:0;transition:opacity .25s,transform .25s;}',
    '#afkWelcome.show{opacity:1;transform:translate(-50%,-50%) scale(1);}',
    '.afk-local-tag{position:fixed;left:0;top:0;z-index:8;pointer-events:none;background:rgba(0,0,0,.62);border:2px solid rgba(255,255,255,.35);',
    'border-radius:7px;padding:1px 7px;font-size:13px;font-weight:bold;color:#fff;white-space:nowrap;text-shadow:1px 1px 0 #000;}',
    '.afk-chip{background:#4653c9;border-radius:5px;padding:0 5px;font-size:11px;margin-left:3px;color:#fff;display:inline-block;}'
  ].join('\n');
  document.head.appendChild(st);

  const btn = document.createElement('button');
  btn.id = 'afkBtn';
  btn.type = 'button';
  btn.className = 'hidden';
  btn.innerHTML = '💤 <span>AFK</span>';
  document.body.appendChild(btn);

  const badge = document.createElement('div');
  badge.id = 'afkBadge';
  badge.className = 'hidden';
  badge.textContent = '💤 AFK — tap or press any key to come back';
  document.body.appendChild(badge);

  const welcome = document.createElement('div');
  welcome.id = 'afkWelcome';
  welcome.textContent = 'Welcome back!';
  document.body.appendChild(welcome);

  const localTag = document.createElement('div');
  localTag.className = 'afk-local-tag';
  localTag.style.display = 'none';
  document.body.appendChild(localTag);

  const loader = new THREE.TextureLoader();
  let stickerTex = null;
  let stickerAspect = 238 / 340;
  loader.load(STICKER_URL, (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    stickerTex = tex;
    if (tex.image && tex.image.width) stickerAspect = tex.image.width / tex.image.height;
    if (localFx.sticker) { localFx.sticker.material.map = tex; localFx.sticker.material.needsUpdate = true; }
    S.remote.forEach(r => { if (r.sticker) { r.sticker.material.map = tex; r.sticker.material.needsUpdate = true; } });
  }, undefined, () => {});

  function makeSticker() {
    const mat = new THREE.SpriteMaterial({ map: stickerTex, transparent: true, depthTest: false, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.renderOrder = 998;
    sp.visible = false;
    scene.add(sp);
    return sp;
  }

  function makeZzz() {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const g = c.getContext('2d');
    g.font = '900 60px Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 10; g.strokeStyle = '#1b2a6b';
    g.strokeText('Zzz', 64, 66);
    g.fillStyle = '#cfeaff';
    g.fillText('Zzz', 64, 66);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.renderOrder = 999;
    sp.visible = false;
    scene.add(sp);
    return sp;
  }

  const localFx = { sticker: null, zzz: [null, null] };
  function ensureLocalFx() {
    if (!localFx.sticker) localFx.sticker = makeSticker();
    for (let i = 0; i < 2; i++) if (!localFx.zzz[i]) localFx.zzz[i] = makeZzz();
  }
  function hideFx(fx) {
    if (fx.sticker) fx.sticker.visible = false;
    fx.zzz.forEach(z => { if (z) z.visible = false; });
  }

  const tmpV = new THREE.Vector3();
  function headTop(root, mesh, out) {
    const hi = mesh && M.headInfo ? M.headInfo(mesh) : { top: 2 };
    const sc = mesh ? mesh.scale.y : 1;
    out.set(root.position.x, root.position.y + (mesh ? mesh.position.y : 0) + hi.top * sc, root.position.z);
    return out;
  }
  function toScreen(v) {
    tmpV.copy(v).project(camera);
    const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
    return { x: (tmpV.x * 0.5 + 0.5) * w, y: (-tmpV.y * 0.5 + 0.5) * h, behind: tmpV.z > 1 };
  }

  // Sitting + sleeping: sit pose with the head drooped and a slow breathing bob.
  function applyAfkPose(mesh, t) {
    if (!mesh) return;
    applyEmotePose(mesh, 'sit', 0, 0);
    const parts = mesh.userData && mesh.userData.parts;
    const breath = Math.sin(t * 1.6);
    mesh.position.y = -0.48 + breath * 0.025;
    mesh.rotation.x = 0.08;
    if (parts && parts.head) {
      parts.head.rotation.x = 0.42 + breath * 0.05;
      parts.head.rotation.z = 0.22;
      parts.head.rotation.y = 0;
    }
    if (parts && parts.arms) {
      if (parts.arms[0]) { parts.arms[0].rotation.x = -0.25; parts.arms[0].rotation.z = -0.05; }
      if (parts.arms[1]) { parts.arms[1].rotation.x = -0.25; parts.arms[1].rotation.z = 0.05; }
    }
  }

  function placeFx(fx, root, mesh, t, visible) {
    headTop(root, mesh, tmpV);
    const bx = tmpV.x, baseY = tmpV.y, bz = tmpV.z;
    if (fx.sticker) {
      const h = 1.9 * 0.7; // ~30% smaller so it clears the name tag
      fx.sticker.scale.set(h * stickerAspect, h, 1);
      fx.sticker.position.set(bx, baseY + 1.9 + Math.sin(t * 2.2) * 0.08, bz); // lifted above the name tag
      fx.sticker.visible = visible && !!stickerTex;
    }
    fx.zzz.forEach((z, i) => {
      if (!z) return;
      const k = ((t * 0.45) + i * 0.5) % 1;
      z.position.set(bx + 1.15 + k * 0.45, baseY + 0.1 + k * 1.0, bz + 0.2);
      const s = 0.4 + k * 0.4;
      z.scale.set(s * 1.3, s, 1);
      z.material.opacity = Math.sin(k * Math.PI);
      z.visible = false; // floating Zzz hidden: the AFK sticker already says AFK
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function myName() {
    const C = Coop();
    const p = M.playerMesh && M.playerMesh();
    return (C && C.nick) || (p && p.userData.name) || 'You';
  }

  function sendAfk() {
    const C = Coop();
    if (!C || !C.active || !C.send) return;
    C.send({ t: 'afk', id: C.id, on: S.afk ? 1 : 0, eid: C.newEid ? C.newEid() : undefined });
    S.lastSend = performance.now();
    S.lastSentVal = S.afk;
  }

  function hookCoop() {
    const C = Coop();
    if (!C || C.__afkHooked || !C.onPacketType) return;
    C.__afkHooked = true;
    C.onPacketType('afk', (m) => {
      if (!m || !m.id) return;
      setRemote(m.id, !!m.on);
    });
    // someone said hello (joined / heartbeat): re-announce soon so late joiners learn our state
    C.onPacketType('hi', () => { S.lastSend = 0; });
  }

  function setRemote(id, on) {
    let r = S.remote.get(id);
    if (!r) { r = { on: false, t: 0, sticker: null, zzz: [null, null], wasOn: false }; S.remote.set(id, r); }
    r.on = on;
  }

  function arenasApi() { return window.__mspArenas || null; }

  function enterAfk(auto) {
    if (S.afk || G.state !== 'playing') return;
    S.afk = true;
    S.auto = !!auto;
    S.since = performance.now();
    S.poseT = 0;
    S.enterGuardUntil = performance.now() + 350;
    const A = arenasApi();
    S.saved = { x: G.x, y: G.y, z: G.z, arena: A && A.ctx ? A.ctx.current : null };
    S.savedHp = A && A.ctx && typeof A.ctx.pvpHp === 'number' ? A.ctx.pvpHp : null;
    G.vx = 0; G.vy = 0; G.vz = 0;
    G.keys.clear(); G.joyX = 0; G.joyY = 0;
    if (window.__mspEmotes && window.__mspEmotes.stop) { try { window.__mspEmotes.stop(true); } catch (e) {} }
    ensureLocalFx();
    btn.classList.add('on');
    badge.classList.remove('hidden');
    try { M.AudioSys && M.AudioSys.sfx && M.AudioSys.sfx('click'); } catch (e) {}
    sendAfk();
  }

  function exitAfk(showWelcome) {
    if (!S.afk) return;
    S.afk = false;
    S.lastInput = performance.now();
    btn.classList.remove('on');
    badge.classList.add('hidden');
    hideFx(localFx);
    localTag.style.display = 'none';
    const p = M.playerMesh && M.playerMesh();
    if (p) { clearEmotePose(p); p.rotation.x = 0; }
    G.invulnTimer = Math.max(G.invulnTimer || 0, 1.2);
    sendAfk();
    if (showWelcome) showWelcomeBack();
  }

  let welcomeTimer = null;
  function showWelcomeBack() {
    welcome.classList.add('show');
    clearTimeout(welcomeTimer);
    welcomeTimer = setTimeout(() => welcome.classList.remove('show'), 1800);
  }

  btn.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
  btn.addEventListener('touchstart', (e) => { e.stopPropagation(); }, { passive: true });
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (S.afk) exitAfk(true); else enterAfk(false);
    try { btn.blur(); } catch (err) {}
    S.lastInput = performance.now();
  });

  function onAnyInput(e) {
    if (e.type !== 'keydown' && e.target && e.target.closest && e.target.closest('#afkBtn')) return;
    if (e.type === 'pointermove' && !e.buttons) return; // mouse just hovering
    S.lastInput = performance.now();
    if (S.afk && performance.now() > S.enterGuardUntil) exitAfk(true);
  }
  ['keydown', 'pointerdown', 'touchstart', 'mousedown', 'pointermove', 'wheel'].forEach(type => {
    window.addEventListener(type, onAnyInput, { capture: true, passive: true });
  });

  const origRender = renderer.render.bind(renderer);
  renderer.render = function (sc, cam) {
    if (S.afk && sc === scene) {
      try { freezeLocal(); } catch (e) { console.warn('afk freeze', e); }
    }
    return origRender(sc, cam);
  };

  function freezeLocal() {
    if (G.state === 'menu') { exitAfk(false); return; }
    if (G.state !== 'playing') return;
    const sv = S.saved;
    const curArena = arenasApi() && arenasApi().ctx ? arenasApi().ctx.current : null;
    if (sv && ((sv.arena != null && curArena != null && curArena !== sv.arena) || Math.hypot(G.x - sv.x, G.y - sv.y, G.z - sv.z) > 2.2)) {
      exitAfk(false);
      return;
    }
    if (sv) { G.x = sv.x; G.y = sv.y; G.z = sv.z; }
    G.vx = 0; G.vy = 0; G.vz = 0;
    G.invulnTimer = Math.max(G.invulnTimer || 0, 2);
    const p = M.playerMesh && M.playerMesh();
    const fo = p && p.userData.floatOffset ? p.userData.floatOffset : 0;
    playerRoot.position.set(G.x, G.y + fo, G.z);
    applyAfkPose(p, S.poseT);
    const A = arenasApi();
    if (A && A.ctx && S.savedHp != null && typeof A.ctx.pvpHp === 'number' && A.ctx.pvpHp < S.savedHp) A.ctx.pvpHp = S.savedHp;
  }

  function addTagChip(r) {
    const n = r.tag && r.tag.querySelector('.coop-tag-name');
    if (!n || n.querySelector('.afk-chip')) return;
    const chip = document.createElement('span');
    chip.className = 'afk-chip';
    chip.textContent = '💤 AFK';
    n.appendChild(chip);
  }
  function removeTagChip(r) {
    const c = r.tag && r.tag.querySelector('.afk-chip');
    if (c) c.remove();
  }

  let lastT = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    let dt = (now - lastT) / 1000;
    lastT = now;
    if (!(dt > 0)) dt = 0.016;
    dt = Math.min(dt, 0.1);
    hookCoop();

    const playing = G.state === 'playing';
    const isTouch = !document.getElementById('touch')?.classList.contains('hidden');
    btn.classList.toggle('hidden', !playing);
    btn.classList.toggle('in-touch', isTouch);

    if (Math.hypot(G.joyX || 0, G.joyY || 0) > 0.12) {
      S.lastInput = now;
      if (S.afk && now > S.enterGuardUntil) exitAfk(true);
    }

    if (!S.afk && playing && now - S.lastInput >= IDLE_MS) enterAfk(true);

    if (S.afk) {
      S.poseT += dt;
      ensureLocalFx();
      const p = M.playerMesh && M.playerMesh();
      placeFx(localFx, playerRoot, p, S.poseT, playing);
      headTop(playerRoot, p, tmpV);
      tmpV.y += 0.5;
      const s = toScreen(tmpV);
      if (s.behind || !playing) localTag.style.display = 'none';
      else {
        localTag.innerHTML = '<b>' + escapeHtml(myName()) + '</b> <span class="afk-chip">💤 AFK</span>';
        localTag.style.display = '';
        localTag.style.transform = 'translate(-50%,-100%) translate(' + Math.round(s.x) + 'px,' + Math.round(s.y) + 'px)';
      }
    }

    const C = Coop();
    if (C && C.active) {
      if ((S.afk || S.lastSentVal) && now - S.lastSend >= SEND_GAP_MS) sendAfk();
    } else {
      S.lastSentVal = null;
    }

    if (C && C.remotes) {
      S.remote.forEach((ra, pid) => {
        const r = C.remotes.get(pid);
        if (!r) {
          if (ra.sticker) scene.remove(ra.sticker);
          ra.zzz.forEach(z => { if (z) scene.remove(z); });
          S.remote.delete(pid);
          return;
        }
        if (ra.on) {
          ra.t += dt;
          if (!ra.sticker) ra.sticker = makeSticker();
          for (let i = 0; i < 2; i++) if (!ra.zzz[i]) ra.zzz[i] = makeZzz();
          if (r.mesh && r.hasPos) applyAfkPose(r.mesh, ra.t);
          placeFx(ra, r.root, r.mesh, ra.t, !!r.hasPos && G.state !== 'menu' && r.root.visible !== false);
          addTagChip(r);
        } else {
          if (ra.wasOn) {
            hideFx(ra);
            if (r.mesh) { clearEmotePose(r.mesh); r.mesh.rotation.x = 0; }
          }
          removeTagChip(r);
        }
        ra.wasOn = ra.on;
      });
    }
  }
  requestAnimationFrame(tick);

  window.__mspAfk = {
    get active() { return S.afk; },
    get auto() { return S.auto; },
    enter: () => enterAfk(false),
    exit: (show = true) => exitAfk(show !== false),
    idleMs: IDLE_MS,
    lastInputAgo: () => performance.now() - S.lastInput,
    remotes: () => [...S.remote.entries()].map(([id, r]) => ({ id, on: r.on }))
  };
}
