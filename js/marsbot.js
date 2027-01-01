// Mars Bot ("GPT") NPC, Remote Control, Wither HACK, Mars Rocks & Teacher Squish Gag
import * as THREE from '../vendor/three.module.js';
/* v55/v56: reusable self-build helper (exported for Mars + Winter mode). */
export function createSelfBuildHelper(opts) {
  const canBuild = opts.canBuild;
  const kinds = opts.kinds;
  const onBuild = opts.onBuild;
  return {
    allowed: () => !!canBuild(),
    kinds: () => kinds,
    build(kind, send = true) {
      if (!canBuild()) return false;
      if (!kinds.some(k => k.id === kind)) return false;
      if (onBuild) return onBuild(kind, send) !== false;
      return true;
    }
  };
}


const ROCK_MAT = new THREE.MeshLambertMaterial({ color: 0x9c4522 });
const ROCK_DARK = new THREE.MeshLambertMaterial({ color: 0x6e2d14 });
const BOX_GEO = new THREE.BoxGeometry(1, 1, 1);

function makeFaceCanvas(color, expr) {
  const cv = document.createElement('canvas');
  cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#0c0f16';
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 56, 56);
  ctx.fillStyle = color;
  if (expr === 'hacked') {
    // >_< green hacker face
    ctx.fillRect(14, 20, 10, 4); ctx.fillRect(20, 24, 6, 4); ctx.fillRect(14, 28, 10, 4);
    ctx.fillRect(40, 20, 10, 4); ctx.fillRect(38, 24, 6, 4); ctx.fillRect(40, 28, 10, 4);
    ctx.fillRect(20, 44, 24, 5);
  } else if (expr === 'carry') {
    // happy ^ ^
    ctx.fillRect(15, 22, 10, 5); ctx.fillRect(39, 22, 10, 5);
    ctx.fillRect(18, 40, 28, 5); ctx.fillRect(16, 36, 4, 5); ctx.fillRect(44, 36, 4, 5);
  } else if (expr === 'work') {
    // lightning / bar
    ctx.fillRect(16, 28, 32, 8);
  } else {
    // classic cute pixel dots + bar (verified from STRANDED ON MARS frames)
    ctx.fillRect(18, 22, 8, 8);
    ctx.fillRect(38, 22, 8, 8);
    ctx.fillRect(22, 42, 20, 5);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

export function buildMarsBotMesh() {
  const g = new THREE.Group();
  const black = new THREE.MeshLambertMaterial({ color: 0x161920 });
  const white = new THREE.MeshLambertMaterial({ color: 0xeaf0f6 });
  const cyan = new THREE.MeshBasicMaterial({ color: 0x1ee8ff });
  const faceMat = new THREE.MeshBasicMaterial({ map: makeFaceCanvas('#1ee8ff', 'normal') });

  // Head
  const head = new THREE.Group();
  head.position.set(0, 1.38, 0);
  const headBox = new THREE.Mesh(BOX_GEO, [black, black, black, black, faceMat, black]);
  headBox.scale.set(0.56, 0.54, 0.54);
  head.add(headBox);
  // Glowing neon rim around front visor
  const rim = new THREE.Mesh(BOX_GEO, cyan);
  rim.scale.set(0.60, 0.58, 0.04);
  rim.position.set(0, 0, 0.235);
  head.add(rim);
  g.add(head);

  // Torso (black inner + white armor chestplate + glowing core)
  const torso = new THREE.Mesh(BOX_GEO, black);
  torso.scale.set(0.52, 0.62, 0.30);
  torso.position.set(0, 0.80, 0);
  g.add(torso);
  const plate = new THREE.Mesh(BOX_GEO, white);
  plate.scale.set(0.56, 0.42, 0.33);
  plate.position.set(0, 0.86, 0);
  g.add(plate);
  const core = new THREE.Mesh(BOX_GEO, cyan);
  core.scale.set(0.16, 0.12, 0.04);
  core.position.set(0, 0.88, 0.165);
  g.add(core);

  // Arms
  const makeArm = (sx) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.36, 1.06, 0);
    const upper = new THREE.Mesh(BOX_GEO, black);
    upper.scale.set(0.18, 0.56, 0.18);
    upper.position.y = -0.24;
    pivot.add(upper);
    const cuff = new THREE.Mesh(BOX_GEO, white);
    cuff.scale.set(0.21, 0.20, 0.21);
    cuff.position.y = -0.36;
    pivot.add(cuff);
    return pivot;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);
  g.add(armL, armR);

  // Legs
  const makeLeg = (sx) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.15, 0.49, 0);
    const leg = new THREE.Mesh(BOX_GEO, black);
    leg.scale.set(0.20, 0.49, 0.22);
    leg.position.y = -0.245;
    pivot.add(leg);
    const boot = new THREE.Mesh(BOX_GEO, white);
    boot.scale.set(0.23, 0.18, 0.25);
    boot.position.y = -0.40;
    pivot.add(boot);
    return pivot;
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);
  g.add(legL, legR);

  // Carried rock mesh in right hand (hidden unless holding)
  const handRock = new THREE.Mesh(BOX_GEO, ROCK_MAT);
  handRock.scale.set(0.32, 0.26, 0.30);
  handRock.position.set(0, -0.52, 0.14);
  handRock.visible = false;
  armR.add(handRock);

  g.userData = {
    head, armL, armR, legL, legR, rim, core, faceMat, handRock,
    setColor(hexStr, hexNum, expr = 'normal') {
      rim.material.color.setHex(hexNum);
      core.material.color.setHex(hexNum);
      if (faceMat.map) faceMat.map.dispose();
      faceMat.map = makeFaceCanvas(hexStr, expr);
      faceMat.needsUpdate = true;
    }
  };
  return g;
}

export function createMarsBotSystem(M, Coop, ctx) {
  const { G, playerRoot, scene, camera } = M;

  // Inject styles for Mars Bot HUD / Remote Menu
  if (!document.getElementById('msp-marsbot-style')) {
    const st = document.createElement('style');
    st.id = 'msp-marsbot-style';
    st.textContent = `
#marsActions{
  position:fixed;right:14px;bottom:14px;z-index:26;
  display:flex;flex-direction:column;gap:8px;align-items:flex-end;
}
/* v55: on touch screens the Mars buttons stack on the right UNDER the STORM button
   (bunker bar sits at top 62px), so HACK BOT / BUILD are never hidden behind STORM. */
#marsActions.in-touch{right:12px;bottom:auto;top:106px;gap:6px;}
#marsActions.in-touch .mbot-btn{padding:7px 12px;font-size:12px;}
@media (orientation: portrait){
  #marsActions.in-touch{top:150px;}
}
/* v55: landscape phones are short — keep BUILD above FLY / BOTTLE */
@media (orientation: landscape) and (max-height: 460px){
  #marsActions.in-touch{top:100px;gap:4px;}
  #marsActions.in-touch .mbot-btn{padding:4px 10px;font-size:11px;}
}
.mbot-btn.build{background:linear-gradient(180deg,#c98a4b,#8a5526);color:#fff;border-color:#f0c89a;}
#marsBuildMenu{
  position:fixed;right:12px;top:150px;z-index:31;width:250px;
  background:rgba(30,18,10,.94);border:2px solid #e0a060;border-radius:16px;
  padding:10px;color:#fff;box-shadow:0 12px 32px rgba(0,0,0,.55);
  font-family:inherit;
}
#marsBuildMenu .rm-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-weight:900;font-size:14px;}
#marsBuildMenu .rm-close{background:rgba(255,255,255,.12);border:none;color:#fff;border-radius:8px;padding:3px 8px;cursor:pointer;font-weight:900;}
#marsBuildMenu .rm-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;}
#marsBuildMenu .rm-item{padding:9px 8px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#fff;font-weight:800;font-size:12px;cursor:pointer;text-align:center;}
#marsBuildMenu .rm-item:hover{background:rgba(224,160,96,.28);border-color:#e0a060;}
.mbot-btn{
  display:flex;align-items:center;gap:7px;padding:9px 14px;border-radius:14px;
  border:2px solid rgba(255,255,255,.35);font-weight:900;font-size:13px;
  cursor:pointer;color:#fff;box-shadow:0 4px 14px rgba(0,0,0,.4);
  user-select:none;-webkit-tap-highlight-color:transparent;
}
.mbot-btn.remote{background:linear-gradient(180deg,#1fd8ff,#0a84b8);color:#041a24;}
.mbot-btn.remote.hacked{background:linear-gradient(180deg,#4cff6b,#14942d);color:#031c08;border-color:#9dffae;}
.mbot-btn.hack{background:linear-gradient(180deg,#39ff5a,#148a28);color:#041c07;border-color:#aaffb8;}
.mbot-btn.rock{background:linear-gradient(180deg,#d86a34,#8e3814);color:#fff;}
.mbot-btn.suit{background:linear-gradient(180deg,#f5f7fb,#b8c4d4);color:#142030;}
.mbot-btn:active{transform:scale(.95);}
#marsRemoteMenu{
  position:fixed;right:14px;bottom:135px;z-index:30;width:270px;
  background:rgba(10,16,26,.94);border:2px solid #22e8ff;border-radius:16px;
  padding:10px;color:#fff;box-shadow:0 12px 32px rgba(0,0,0,.55);
  backdrop-filter:blur(6px);font-family:inherit;
}
#marsRemoteMenu.hacked{border-color:#39ff5a;}
#marsRemoteMenu .rm-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-weight:900;font-size:14px;}
#marsRemoteMenu .rm-close{background:rgba(255,255,255,.12);border:none;color:#fff;border-radius:8px;padding:3px 8px;cursor:pointer;font-weight:900;}
#marsRemoteMenu .rm-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;}
#marsRemoteMenu .rm-item{
  padding:8px 8px;border-radius:10px;border:1px solid rgba(255,255,255,.18);
  background:rgba(255,255,255,.08);color:#fff;font-weight:800;font-size:12px;
  cursor:pointer;text-align:center;
}
#marsRemoteMenu .rm-item:hover{background:rgba(34,232,255,.22);border-color:#22e8ff;}
#marsRemoteMenu.hacked .rm-item:hover{background:rgba(57,255,90,.24);border-color:#39ff5a;}
#marsRemoteMenu .rm-sub{margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,.14);display:flex;flex-direction:column;gap:5px;}
#marsRemoteMenu .rm-sub-title{font-size:11px;opacity:.75;font-weight:800;text-transform:uppercase;}
.mbot-tag{
  position:fixed;left:0;top:0;z-index:18;pointer-events:none;
  padding:3px 9px;border-radius:10px;font-size:11px;font-weight:900;
  background:rgba(10,18,28,.85);color:#6ef6ff;border:1.5px solid #22e8ff;
  white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,.4);
}
.mbot-tag.hacked{color:#7bff93;border-color:#39ff5a;}
.mbot-bubble{
  position:fixed;left:0;top:0;z-index:19;pointer-events:none;
  padding:4px 10px;border-radius:12px;font-size:12px;font-weight:900;
  background:#fff;color:#111827;border:2px solid #22e8ff;
  white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,.35);
}
.mbot-bubble.hacked{border-color:#39ff5a;background:#eaffef;}
.hidden{display:none;}
`;
    document.head.appendChild(st);
  }

  const actionsEl = document.createElement('div');
  actionsEl.id = 'marsActions';
  actionsEl.className = 'hidden';
  actionsEl.innerHTML = `
    <button class="mbot-btn suit hidden" id="btnMarsSuit">👩‍🚀 <span>SUIT</span></button>
    <button class="mbot-btn hack hidden" id="btnMarsHack">💻 <span>HACK BOT</span></button>
    <button class="mbot-btn remote hidden" id="btnMarsRemote">🎮 <span>REMOTE</span></button>
    <button class="mbot-btn rock" id="btnMarsThrow">🪨 <span>THROW ROCK</span></button>
    <button class="mbot-btn build hidden" id="btnMarsBuild">🔨 <span>BUILD</span></button>
  `;
  document.body.appendChild(actionsEl);

  const menuEl = document.createElement('div');
  menuEl.id = 'marsRemoteMenu';
  menuEl.className = 'hidden';
  document.body.appendChild(menuEl);

  const buildMenuEl = document.createElement('div');
  buildMenuEl.id = 'marsBuildMenu';
  buildMenuEl.className = 'hidden';
  document.body.appendChild(buildMenuEl);

  const tagEl = document.createElement('div');
  tagEl.className = 'mbot-tag hidden';
  tagEl.textContent = '🤖 Mars Bot (GPT)';
  document.body.appendChild(tagEl);

  const bubbleEl = document.createElement('div');
  bubbleEl.className = 'mbot-bubble hidden';
  document.body.appendChild(bubbleEl);

  const bot = {
    active: false,
    mesh: null,
    x: 4.5, y: 0, z: -2.5,
    facing: 0,
    hacked: false,
    holderId: null,       // peer id or 'local'
    holderName: 'Skeleton',
    mode: 'follow',       // 'follow' | 'stay' | 'carry'
    carryingId: null,     // peer id or 'local'
    speech: '',
    speechTimer: 0,
    walkT: 0,
    rocks: [],            // flying rocks
    builds: [],           // built structures { group, colliders }
    loungers: [],         // v55: built sun loungers { rec, x, z } (max 8, oldest removed first)
    fires: [],            // v55: campfires { rec }
    buildMenuOpen: false,
    throwCooldown: 0,
    knockdownTimer: 0,    // local player cartoon fall timer
    squishTimer: 0,       // Herobrine short gag timer (10s)
    remoteKnock: new Map(),   // peerId -> timer
    remoteSquish: new Map(),  // peerId -> timer
    witherHeldRock: null,     // mesh attached to Wither Skeleton's hand
    remoteWitherRocks: new Map(),
    menuOpen: false,
    subMenu: null         // null | 'throw' | 'build'
  };

  function myId() { return (Coop && Coop.id) || 'local'; }
  function myChar() { const p = M.playerMesh && M.playerMesh(); return (p && p.userData.name) || 'Wither Skeleton'; }
  function myName() { return (Coop && Coop.nick) || myChar(); }

  function defaultHolder() {
    // Skeleton gets the remote by default (in the episode it was gifted to him!)
    if (myChar() === 'Skeleton') return { id: myId(), name: myName() };
    if (Coop && Coop.remotes) {
      for (const r of Coop.remotes.values()) {
        if (r.char === 'Skeleton') return { id: r.id, name: r.name };
      }
    }
    // If nobody is Skeleton, host (or solo player) holds it
    if (!Coop || !Coop.active || Coop.isHost) return { id: myId(), name: myName() };
    return { id: null, name: 'Host' };
  }

  function hasRemote() {
    if (!bot.holderId) {
      const d = defaultHolder();
      bot.holderId = d.id;
      bot.holderName = d.name;
    }
    return bot.holderId === myId();
  }

  function say(text, dur = 3.2) {
    bot.speech = text;
    bot.speechTimer = dur;
    bubbleEl.textContent = '🤖 ' + text;
    bubbleEl.classList.toggle('hacked', bot.hacked);
  }

  function applyBotTheme() {
    if (!bot.mesh) return;
    const hexStr = bot.hacked ? '#39ff5a' : '#1ee8ff';
    const hexNum = bot.hacked ? 0x39ff5a : 0x1ee8ff;
    const expr = bot.hacked ? 'hacked' : (bot.mode === 'carry' ? 'carry' : 'normal');
    bot.mesh.userData.setColor(hexStr, hexNum, expr);
    tagEl.classList.toggle('hacked', bot.hacked);
    tagEl.textContent = bot.hacked ? '🤖 Mars Bot (HACKED · GREEN)' : '🤖 Mars Bot (GPT)';
    menuEl.classList.toggle('hacked', bot.hacked);
    const rbtn = document.getElementById('btnMarsRemote');
    if (rbtn) rbtn.classList.toggle('hacked', bot.hacked);
  }

  function getTargetList() {
    const list = [];
    // Include remote players
    if (Coop && Coop.remotes) {
      Coop.remotes.forEach(r => {
        list.push({ id: r.id, name: r.name, char: r.char, x: r.root.position.x, y: r.root.position.y, z: r.root.position.z });
      });
    }
    // Include self (great for testing Wither catch or Herobrine squish solo!)
    list.push({ id: myId(), name: myName() + ' (You)', char: myChar(), x: G.x, y: G.y, z: G.z });
    return list;
  }

  function renderRemoteMenu() {
    if (!bot.menuOpen) { menuEl.classList.add('hidden'); return; }
    menuEl.classList.remove('hidden');
    const title = bot.hacked ? '💚 HACKED GPT REMOTE' : '🎮 GPT REMOTE';
    let subHtml = '';
    if (bot.subMenu === 'throw') {
      const targets = getTargetList();
      subHtml = `<div class="rm-sub"><div class="rm-sub-title">Pick target to throw Mars rock at:</div>` +
        targets.map(t => `<button class="rm-item" data-act="throwTo" data-tid="${t.id}">🪨 ${t.name} (${t.char})</button>`).join('') +
        `</div>`;
    } else if (bot.subMenu === 'build') {
      subHtml = `<div class="rm-sub"><div class="rm-sub-title">Choose Mars-rock build:</div>
        <div class="rm-grid">
          <button class="rm-item" data-act="build" data-kind="pyramid">🔺 Small Pyramid</button>
          <button class="rm-item" data-act="build" data-kind="wall">🧱 Rock Wall</button>
          <button class="rm-item" data-act="build" data-kind="tower">🗼 Watch Tower</button>
          <button class="rm-item" data-act="build" data-kind="bridge">🌉 Mars Bridge</button>
          <button class="rm-item" data-act="build" data-kind="campfire">🔥 Campfire</button>
          <button class="rm-item" data-act="build" data-kind="lounger">😎 Sun Lounger</button>
        </div>
      </div>`;
    }

    const carryLbl = bot.carryingId === myId() ? '⬇️ Put Me Down' : '🙌 Carry Me';
    const followLbl = bot.mode === 'stay' ? '🚶 Follow Me' : '🛑 Stay Here';

    menuEl.innerHTML = `
      <div class="rm-head"><span>${title}</span><button class="rm-close" data-act="close">✕</button></div>
      <div class="rm-grid">
        <button class="rm-item" data-act="openThrow">🪨 Throw Rock</button>
        <button class="rm-item" data-act="openBuild">🏗️ Build</button>
        <button class="rm-item" data-act="carry">${carryLbl}</button>
        <button class="rm-item" data-act="toggleFollow">${followLbl}</button>
      </div>
      ${subHtml}
    `;

    menuEl.querySelectorAll('button').forEach(b => {
      b.onclick = (e) => {
        e.stopPropagation();
        const act = b.dataset.act;
        if (act === 'close') { bot.menuOpen = false; bot.subMenu = null; renderRemoteMenu(); }
        else if (act === 'openThrow') { bot.subMenu = bot.subMenu === 'throw' ? null : 'throw'; renderRemoteMenu(); }
        else if (act === 'openBuild') { bot.subMenu = bot.subMenu === 'build' ? null : 'build'; renderRemoteMenu(); }
        else if (act === 'throwTo') {
          commandThrowRock(b.dataset.tid, true);
          bot.menuOpen = false; bot.subMenu = null; renderRemoteMenu();
        }
        else if (act === 'build') {
          {
            const spot = buildSpot(b.dataset.kind, 'bot');
            commandBuild(b.dataset.kind, spot.x, spot.z, true, spot.ry);
          }
          bot.menuOpen = false; bot.subMenu = null; renderRemoteMenu();
        }
        else if (act === 'carry') {
          const want = bot.carryingId === myId() ? null : myId();
          commandCarry(want, true);
          bot.menuOpen = false; bot.subMenu = null; renderRemoteMenu();
        }
        else if (act === 'toggleFollow') {
          bot.mode = bot.mode === 'stay' ? 'follow' : 'stay';
          say(bot.mode === 'stay' ? 'Beep... ⏸️' : 'Beep-boop! ▶️', 1.8);
          renderRemoteMenu();
        }
      };
    });
  }

  function broadcastBot(payload) {
    if (Coop && Coop.active && Coop.send) {
      Coop.send(Object.assign({ t: 'mbot', id: Coop.id, eid: Coop.newEid() }, payload));
    }
  }

  function attachWitherRock(mesh, peerId) {
    if (!mesh) return;
    const parts = mesh.userData && mesh.userData.parts;
    const arm = parts && parts.arms && parts.arms[1];
    if (!arm) return;
    if (peerId === 'local' && bot.witherHeldRock) return;
    if (peerId !== 'local' && bot.remoteWitherRocks.has(peerId)) return;
    const rk = new THREE.Mesh(BOX_GEO, ROCK_MAT);
    rk.scale.set(0.34, 0.28, 0.32);
    rk.position.set(0, -0.55, 0.18);
    arm.add(rk);
    if (peerId === 'local') bot.witherHeldRock = rk;
    else bot.remoteWitherRocks.set(peerId, rk);
  }

  /* v21: dramatic TEACHER SHORT gag — Herobrine gets squashed very short & squat for 10s.
     Legs/torso/arms shrink to ~30% height, body gets wider (~1.2x), head keeps its size and
     sits almost on the ground. A BONK squash animation plays on hit and he pops back after 10s. */
  const SQUISH_TIME = 10;
  function showBonk(text) {
    const el = document.createElement('div');
    el.className = 'pow-pop bonk-pop';
    el.textContent = text;
    el.style.background = '#ff8a1f';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }

  function squishParts(mesh) {
    const parts = mesh.userData.parts || {};
    const legs = parts.legs || [], arms = parts.arms || [], eyes = parts.eyes || [];
    const known = new Set([...legs, ...arms, ...eyes, parts.head]);
    const body = mesh.children.filter(c => !known.has(c));
    return { legs, arms, eyes, head: parts.head, body };
  }
  function rememberSquish(mesh) {
    if (mesh.userData.squishOrig) return mesh.userData.squishOrig;
    const P = squishParts(mesh);
    const snap = o => ({ o, px: o.position.x, py: o.position.y, pz: o.position.z, sx: o.scale.x, sy: o.scale.y, sz: o.scale.z });
    const orig = {
      legs: P.legs.map(snap), arms: P.arms.map(snap), eyes: P.eyes.map(snap), body: P.body.map(snap),
      head: P.head ? snap(P.head) : null,
      rootSX: mesh.scale.x, rootSY: mesh.scale.y, rootSZ: mesh.scale.z
    };
    mesh.userData.squishOrig = orig;
    return orig;
  }
  function applySquish(mesh, timer) {
    if (!mesh) return;
    const o = rememberSquish(mesh);
    // BONK: quick extra-flat squash right after the hit, then settle into the short shape
    const elapsed = SQUISH_TIME - timer;
    let k = 1;
    if (elapsed < 0.45) k = 1 - 0.35 * Math.sin(Math.PI * Math.min(1, elapsed / 0.45));
    const LY = 0.3 * k;          // legs height
    const BY = 0.34 * k;         // torso height
    const WIDE = 1.2;
    // undo any whole-mesh flattening from older versions
    if (Math.abs(mesh.scale.y - mesh.scale.x) > 0.001) mesh.scale.y = mesh.scale.x;
    for (const s of o.legs) {
      s.o.scale.set(s.sx * WIDE, s.sy * LY, s.sz * WIDE);
      s.o.position.y = s.py * LY;   // feet stay on the ground
      s.o.position.x = s.px * 1.1;
    }
    const legTopOrig = o.legs.length ? Math.max(...o.legs.map(s => s.py)) : 0.72;
    const legTopNew = legTopOrig * LY;
    let torsoTopOrig = legTopOrig + 0.72;
    for (const s of o.body) {
      s.o.scale.set(s.sx * WIDE, s.sy * BY, s.sz * WIDE);
      const bottom = s.py - 0; 
      s.o.position.y = legTopNew + (s.py - legTopOrig) * BY;
    }
    // torso top after squish (torso is ~0.72 tall, centred ~0.36 above leg top)
    const torso = o.body.find(s => s.o.isMesh && s.sy === 1 && Math.abs(s.py - (legTopOrig + 0.36)) < 0.2);
    const torsoH = torso ? torso.o.geometry.parameters?.height || 1 : 1;
    const torsoTopNew = legTopNew + (torso ? (torso.py - legTopOrig) * BY + (torsoH * torso.sy * BY) / 2 : 0.72 * BY);
    for (const s of o.arms) {
      s.o.scale.set(s.sx * 1.1, s.sy * 0.55, s.sz * 1.1);
      s.o.position.y = legTopNew + (s.py - legTopOrig) * BY;
      s.o.position.x = s.px * WIDE;
    }
    if (o.head) {
      const headBottomOrig = o.head.py - 0.25 * o.head.sy;
      const newHeadY = torsoTopNew + (o.head.py - headBottomOrig);
      const dy = newHeadY - o.head.py;
      o.head.o.position.y = newHeadY;
      for (const s of o.eyes) s.o.position.y = s.py + dy;
      // other head attachments (glasses etc.) that sit at head height
      for (const s of o.body) {
        if (s.py > headBottomOrig - 0.05) s.o.position.y = s.py + dy;
      }
    }
    mesh.userData.squished = true;
  }
  function restoreSquish(mesh) {
    if (!mesh || !mesh.userData.squishOrig) { if (mesh) mesh.userData.squished = false; return; }
    const o = mesh.userData.squishOrig;
    for (const s of [...o.legs, ...o.arms, ...o.eyes, ...o.body, ...(o.head ? [o.head] : [])]) {
      s.o.position.set(s.px, s.py, s.pz);
      s.o.scale.set(s.sx, s.sy, s.sz);
    }
    mesh.userData.squished = false;
    // pop!
    mesh.userData.squishPop = 0.35;
  }
  function popSquish(mesh, dt) {
    if (!mesh || !(mesh.userData.squishPop > 0)) return;
    mesh.userData.squishPop = Math.max(0, mesh.userData.squishPop - dt);
    const t = mesh.userData.squishPop / 0.35;
    const base = mesh.userData.gameplayScale || 1;
    const k = 1 + 0.18 * Math.sin(Math.PI * (1 - t));
    if (!mesh.userData.squished) mesh.scale.set(base / Math.sqrt(k), base * k, base / Math.sqrt(k));
    if (mesh.userData.squishPop === 0) mesh.scale.setScalar(base);
  }

  function hitPlayerWithRock(targetId, targetChar, targetName, x, y, z) {
    if (targetId === myId() && window.__mspAfk && window.__mspAfk.active) return; // AFK players are safe
    if (M.spawnBurst) M.spawnBurst(x, y + 1.1, z, 0xd86a34, 14, 5.5);
    if (targetChar === 'Wither Skeleton') {
      // EXCEPTION: Wither Skeleton does NOT fall — he catches it and keeps holding the rock!
      if (targetId === myId()) {
        attachWitherRock(M.playerMesh && M.playerMesh(), 'local');
        M.toast && M.toast('🪨 Wither Skeleton caught the Mars rock and kept it!');
      } else {
        const r = Coop && Coop.remotes && Coop.remotes.get(targetId);
        if (r && r.mesh) attachWitherRock(r.mesh, targetId);
        M.toast && M.toast(`🪨 ${targetName} caught the rock!`);
      }
      try { M.AudioSys && M.AudioSys.sfx('click'); } catch (e) {}
      return;
    }
    if (targetChar === 'Herobrine') {
      // Teacher gag: Herobrine becomes squished short for 10s!
      if (targetId === myId()) {
        bot.squishTimer = SQUISH_TIME;
        showBonk('BONK!');
        M.toast && M.toast('🤣 BONK! Teacher Herobrine got squished SHORT! (10s)');
      } else {
        bot.remoteSquish.set(targetId, SQUISH_TIME);
        showBonk('BONK!');
        M.toast && M.toast(`🤣 ${targetName} got squished SHORT!`);
      }
      try { M.AudioSys && M.AudioSys.sfx('bounce'); } catch (e) {}
      return;
    }
    // Normal players: cartoon knock-down fall for 2s
    if (targetId === myId()) {
      bot.knockdownTimer = 2.0;
      G.vy = 5.5;
      M.toast && M.toast('💫 Bonked by a Mars rock!');
    } else {
      bot.remoteKnock.set(targetId, 2.0);
    }
    try { M.AudioSys && M.AudioSys.sfx('bounce'); } catch (e) {}
  }

  function spawnFlyingRock(sx, sy, sz, vx, vy, vz, targetId, ownerId) {
    if (!ctx.arenaGroup) return;
    const mesh = new THREE.Mesh(BOX_GEO, ROCK_MAT);
    mesh.scale.set(0.38, 0.32, 0.36);
    mesh.position.set(sx, sy, sz);
    ctx.arenaGroup.add(mesh);
    bot.rocks.push({ mesh, x: sx, y: sy, z: sz, vx, vy, vz, targetId, ownerId, life: 3.5 });
  }

  function throwRockAtPoint(tx, ty, tz, onHit) {
    if (!bot.active) return false;
    const dx = tx - bot.x;
    const dz = tz - bot.z;
    const dist = Math.max(0.8, Math.hypot(dx, dz));
    bot.facing = Math.atan2(dx, dz);
    const flight = Math.min(1.05, Math.max(0.32, dist / 15));
    const vx = dx / flight;
    const vz = dz / flight;
    const vy = ((ty) - (bot.y + 1.25) + 0.5 * 13 * flight * flight) / flight;
    spawnFlyingRock(bot.x, bot.y + 1.25, bot.z, vx, vy, vz, '__boss__', 'bot');
    const rk = bot.rocks[bot.rocks.length - 1];
    if (rk && onHit) rk.onBossHit = onHit;
    say('Beep! 🪨', 1.4);
    return true;
  }

  function commandThrowRock(targetId, send) {
    const targets = getTargetList();
    const tgt = targets.find(t => t.id === targetId) || targets[0];
    if (!tgt) return;
    const dx = tgt.x - bot.x;
    const dz = tgt.z - bot.z;
    const dist = Math.max(0.5, Math.hypot(dx, dz));
    bot.facing = Math.atan2(dx, dz);
    const flight = Math.min(1.1, Math.max(0.35, dist / 14));
    const vx = dx / flight;
    const vz = dz / flight;
    const vy = ((tgt.y + 1.1) - (bot.y + 1.2) + 0.5 * 13 * flight * flight) / flight;
    spawnFlyingRock(bot.x, bot.y + 1.25, bot.z, vx, vy, vz, tgt.id, 'bot');
    say('Beep! 🪨', 1.6);
    if (send) broadcastBot({ act: 'throw', tid: tgt.id, bx: bot.x, bz: bot.z });
  }

  function playerThrowRock() {
    if (bot.throwCooldown > 0) return;
    bot.throwCooldown = 1.2;
    const spd = 15;
    const vx = Math.sin(G.facing) * spd;
    const vz = Math.cos(G.facing) * spd;
    const vy = 6.2;
    const sx = G.x + Math.sin(G.facing) * 0.7;
    const sy = G.y + 1.25;
    const sz = G.z + Math.cos(G.facing) * 0.7;
    spawnFlyingRock(sx, sy, sz, vx, vy, vz, null, myId());
    try { M.AudioSys && M.AudioSys.sfx('jump'); } catch (e) {}
    broadcastBot({ act: 'pRock', sx, sy, sz, vx, vy, vz });
  }

  function marsWorldApi() {
    try { return (window.__mspArenas && window.__mspArenas.marsWorld) || null; } catch (e) { return null; }
  }
  // Where a build goes: in front of the robot, or in front of the player (lounger: "in front of the player")
  function buildSpot(kind, who) {
    if (kind === 'lounger' || who === 'player') {
      const f = G.facing || 0;
      const d = kind === 'lounger' ? 3.4 : 3.2;
      // lounger: head end (backrest) away from the player, foot end toward the player
      return { x: G.x + Math.sin(f) * d, z: G.z + Math.cos(f) * d, ry: f + Math.PI };
    }
    return { x: bot.x + Math.sin(bot.facing) * 3.2, z: bot.z + Math.cos(bot.facing) * 3.2, ry: bot.facing };
  }

  /* v55: reusable self-build helper. Wither Skeleton can build by himself (fast);
     other characters still need the hacked robot. A later Winter mode can reuse
     this for snow builds by passing its own kinds / builder check. */
  // Uses exported createSelfBuildHelper from top of module
  const BUILD_KINDS = [
    { id: 'pyramid', label: '🔺 Small Pyramid' },
    { id: 'wall', label: '🧱 Rock Wall' },
    { id: 'tower', label: '🗼 Watch Tower' },
    { id: 'bridge', label: '🌉 Mars Bridge' },
    { id: 'campfire', label: '🔥 Campfire' },
    { id: 'lounger', label: '😎 Sun Lounger' }
  ];
  const witherBuild = createSelfBuildHelper({
    canBuild: () => bot.active && ctx.current === 'mars' && myChar() === 'Wither Skeleton',
    kinds: BUILD_KINDS,
    onBuild: (kind, send) => {
      const spot = buildSpot(kind, 'player');
      commandBuild(kind, spot.x, spot.z, send, spot.ry, true);
    }
  });

  function renderBuildMenu() {
    if (!bot.buildMenuOpen || !witherBuild.allowed()) { buildMenuEl.classList.add('hidden'); bot.buildMenuOpen = bot.buildMenuOpen && witherBuild.allowed(); return; }
    buildMenuEl.classList.remove('hidden');
    buildMenuEl.innerHTML = `<div class="rm-head"><span>🔨 WITHER BUILD</span><button class="rm-close" data-act="close">✕</button></div>
      <div class="rm-grid">${BUILD_KINDS.map(k => `<button class="rm-item" data-kind="${k.id}">${k.label}</button>`).join('')}</div>`;
    buildMenuEl.querySelector('.rm-close').onclick = (e) => { e.stopPropagation(); bot.buildMenuOpen = false; renderBuildMenu(); };
    buildMenuEl.querySelectorAll('.rm-item').forEach(b => {
      b.onclick = (e) => {
        e.stopPropagation();
        witherBuild.build(b.dataset.kind, true);
        bot.buildMenuOpen = false; renderBuildMenu();
      };
    });
  }
  document.getElementById('btnMarsBuild').onclick = (e) => {
    e.stopPropagation();
    bot.buildMenuOpen = !bot.buildMenuOpen;
    renderBuildMenu();
  };

  function commandBuild(kind, bx, bz, send, ry = 0, byPlayer = false) {
    if (!ctx.arenaGroup) return;
    const mw = marsWorldApi();
    const anim = byPlayer ? 0.3 : 0.6; // Wither builds fast
    if (kind === 'lounger') {
      if (!mw || !mw.addBuiltLounger) return;
      mw.addBuiltLounger(bx, bz, ry || 0, anim);
      say(byPlayer ? '🔨 Built a lounger!' : 'Beep-boop! 😎', 1.8);
      if (M.spawnBurst) M.spawnBurst(bx, 1.0, bz, 0xffd27a, 14, 5);
      try { M.AudioSys && M.AudioSys.sfx('checkpoint'); } catch (e) {}
      if (send) broadcastBot({ act: 'build', kind, bx, bz, ry: ry || 0, wp: byPlayer ? 1 : 0 });
      return;
    }
    if (kind === 'campfire' && mw && mw.addCampfire) {
      // keep at most 6 campfires + rock builds together
      if (bot.builds.length >= 6) {
        const old = bot.builds.shift();
        if (old.fire && mw.removeCampfire) mw.removeCampfire(old.fire);
        else if (old.group && old.group.parent) old.group.parent.remove(old.group);
        if (old.plats) old.plats.forEach(p => { const idx = M.W.platforms.indexOf(p); if (idx >= 0) M.W.platforms.splice(idx, 1); });
        if (old.wall) old.wall.off = true;
      }
      const fire = mw.addCampfire(bx, bz, anim);
      bot.builds.push({ group: fire ? fire.group : null, plats: [], fire });
      say(byPlayer ? '🔨 Campfire!' : 'Beep-boop! 🔥', 1.8);
      if (send) broadcastBot({ act: 'build', kind, bx, bz, ry: ry || 0, wp: byPlayer ? 1 : 0 });
      return;
    }
    // Cap to 6 builds so Mars stays tidy & fast
    if (bot.builds.length >= 6) {
      const old = bot.builds.shift();
      if (old.fire) { const mw0 = marsWorldApi(); if (mw0 && mw0.removeCampfire) mw0.removeCampfire(old.fire); }
      else if (old.group) ctx.arenaGroup.remove(old.group);
      if (old.wall) old.wall.off = true;
      if (old.plats) {
        old.plats.forEach(p => {
          const idx = M.W.platforms.indexOf(p);
          if (idx >= 0) M.W.platforms.splice(idx, 1);
        });
      }
    }
    const g = new THREE.Group();
    const plats = [];
    const addBlock = (x, y, z, sx, sy, sz, material = ROCK_MAT, solid = true) => {
      const m = new THREE.Mesh(BOX_GEO, material);
      m.scale.set(sx, sy, sz);
      m.position.set(x, y + sy / 2, z);
      g.add(m);
      if (solid) {
        const p = { x, y: y + sy, z, sx, sy, sz, type: 'solid' };
        M.W.platforms.push(p);
        plats.push(p);
      }
    };

    if (kind === 'pyramid') {
      addBlock(bx, 0, bz, 3.6, 0.7, 3.6, ROCK_MAT);
      addBlock(bx, 0.7, bz, 2.4, 0.7, 2.4, ROCK_DARK);
      addBlock(bx, 1.4, bz, 1.2, 0.7, 1.2, ROCK_MAT);
      say('Beep-boop! 🔺', 1.8);
    } else if (kind === 'wall') {
      addBlock(bx, 0, bz, 4.4, 2.2, 0.9, ROCK_DARK);
      addBlock(bx - 1.5, 2.2, bz, 1.0, 0.5, 0.9, ROCK_MAT);
      addBlock(bx, 2.2, bz, 1.0, 0.5, 0.9, ROCK_MAT);
      addBlock(bx + 1.5, 2.2, bz, 1.0, 0.5, 0.9, ROCK_MAT);
      say('Beep-boop! 🧱', 1.8);
    } else if (kind === 'tower') {
      addBlock(bx, 0, bz, 2.2, 1.2, 2.2, ROCK_DARK);
      addBlock(bx, 1.2, bz, 1.8, 1.5, 1.8, ROCK_MAT);
      addBlock(bx, 2.7, bz, 2.4, 0.4, 2.4, ROCK_DARK);
      say('Beep-boop! 🗼', 1.8);
    } else if (kind === 'bridge') {
      addBlock(bx - 2.2, 0, bz, 1.4, 0.8, 1.8, ROCK_DARK);
      addBlock(bx, 0.6, bz, 4.8, 0.4, 1.8, ROCK_MAT);
      addBlock(bx + 2.2, 0, bz, 1.4, 0.8, 1.8, ROCK_DARK);
      say('Beep-boop! 🌉', 1.8);
    } else {
      // Canon Campfire from STRANDED ON MARS (mars_suits_closeup.jpg 00:00:36)
      addBlock(bx, 0, bz, 1.3, 0.25, 1.3, ROCK_DARK, false);
      const fire = new THREE.Mesh(BOX_GEO, new THREE.MeshBasicMaterial({ color: 0xff8a1a }));
      fire.scale.set(0.65, 0.75, 0.65);
      fire.position.set(bx, 0.6, bz);
      g.add(fire);
      const inner = new THREE.Mesh(BOX_GEO, new THREE.MeshBasicMaterial({ color: 0xffe44d }));
      inner.scale.set(0.36, 0.48, 0.36);
      inner.position.set(bx, 0.65, bz);
      g.add(inner);
      say('Beep-boop! 🔥', 1.8);
    }

    ctx.arenaGroup.add(g);
    // v55: side collider so players can't walk through robot/Wither rock builds
    let wall = null;
    const mw2 = marsWorldApi();
    if (mw2 && mw2.st && mw2.st.walls) {
      const dims = { pyramid: [1.9, 1.9, 2.1], wall: [2.3, 0.55, 2.7], tower: [1.25, 1.25, 3.1], bridge: [3.0, 1.0, 1.0] }[kind];
      if (dims) { wall = { x: bx, z: bz, hx: dims[0], hz: dims[1], ry: 0, y0: -0.5, y1: dims[2], hole: null }; mw2.st.walls.push(wall); }
    }
    bot.builds.push({ group: g, plats, wall });
    if (M.spawnBurst) M.spawnBurst(bx, 1.2, bz, bot.hacked ? 0x39ff5a : 0x22e8ff, 18, 6);
    try { M.AudioSys && M.AudioSys.sfx('checkpoint'); } catch (e) {}
    if (send) broadcastBot({ act: 'build', kind, bx, bz });
  }

  function commandCarry(carrierTargetId, send) {
    bot.carryingId = carrierTargetId;
    bot.mode = carrierTargetId ? 'carry' : 'follow';
    applyBotTheme();
    say(carrierTargetId ? 'Beep! 🙌' : 'Beep-boop!', 1.8);
    if (send) broadcastBot({ act: 'carry', cid: carrierTargetId || '' });
  }

  function hackBot(hackerId, hackerName, send) {
    bot.hacked = true;
    bot.holderId = hackerId;
    bot.holderName = hackerName;
    applyBotTheme();
    say('Bzzzt-beep! 💻', 2.4);
    if (M.spawnBurst) M.spawnBurst(bot.x, bot.y + 1.2, bot.z, 0x39ff5a, 28, 7);
    M.toast && M.toast(`💻 ${hackerName} HACKED Mars Bot! Visor turned GREEN!`);
    try { M.AudioSys && M.AudioSys.sfx('teleport'); } catch (e) {}
    if (send) broadcastBot({ act: 'hack', hid: hackerId, hname: hackerName });
  }

  // Button bindings
  document.getElementById('btnMarsRemote').onclick = (e) => {
    e.stopPropagation();
    bot.menuOpen = !bot.menuOpen;
    bot.subMenu = null;
    renderRemoteMenu();
  };
  document.getElementById('btnMarsHack').onclick = (e) => {
    e.stopPropagation();
    hackBot(myId(), myName(), true);
    renderRemoteMenu();
  };
  document.getElementById('btnMarsThrow').onclick = (e) => {
    e.stopPropagation();
    playerThrowRock();
  };

  // MQTT sync handler
  if (Coop && Coop.onPacketType) {
    Coop.onPacketType('mbot', (m) => {
      if (!bot.active) return;
      if (m.act === 'hack') hackBot(m.hid, m.hname || 'Wither', false);
      else if (m.act === 'throw') {
        if (typeof m.bx === 'number') { bot.x = m.bx; bot.z = m.bz; }
        commandThrowRock(m.tid, false);
      }
      else if (m.act === 'build') commandBuild(m.kind, m.bx, m.bz, false, m.ry || 0, !!m.wp);
      else if (m.act === 'carry') commandCarry(m.cid || null, false);
      else if (m.act === 'pRock') spawnFlyingRock(m.sx, m.sy, m.sz, m.vx, m.vy, m.vz, null, m.id);
    });
  }

  function mount() {
    bot.active = true;
    bot.hacked = false;
    bot.mode = 'follow';
    bot.carryingId = null;
    bot.menuOpen = false;
    bot.subMenu = null;
    bot.rocks = [];
    bot.builds = [];
    bot.knockdownTimer = 0;
    bot.squishTimer = 0;
    bot.remoteKnock.clear();
    bot.remoteSquish.clear();
    bot.witherHeldRock = null;
    bot.remoteWitherRocks.clear();
    const d = defaultHolder();
    bot.holderId = d.id;
    bot.holderName = d.name;
    bot.x = 4.5; bot.y = 0; bot.z = -2.5;
    bot.mesh = buildMarsBotMesh();
    bot.mesh.position.set(bot.x, bot.y, bot.z);
    ctx.arenaGroup.add(bot.mesh);
    applyBotTheme();
    // Silent spawn — GPT communicates with beeps only (canon STRANDED ON MARS)
  }

  function unmount() {
    bot.active = false;
    bot.menuOpen = false;
    bot.carryingId = null;
    bot.rocks = [];
    bot.builds = [];
    bot.knockdownTimer = 0;
    bot.squishTimer = 0;
    if (bot.witherHeldRock && bot.witherHeldRock.parent) {
      bot.witherHeldRock.parent.remove(bot.witherHeldRock);
    }
    bot.witherHeldRock = null;
    const p = M.playerMesh && M.playerMesh();
    if (p) { restoreSquish(p); p.scale.setScalar(p.userData.gameplayScale || 1); p.userData.squishPop = 0; p.rotation.z = 0; }
    if (Coop && Coop.remotes) for (const r of Coop.remotes.values()) { if (r.mesh && r.mesh.userData.squishOrig) { restoreSquish(r.mesh); r.mesh.userData.squishPop = 0; } }
    bot.remoteSquish.clear();
    actionsEl.classList.add('hidden');
    menuEl.classList.add('hidden');
    tagEl.classList.add('hidden');
    bubbleEl.classList.add('hidden');
  }

  const tmpV = new THREE.Vector3();
  function project(v) {
    tmpV.copy(v).project(camera);
    return {
      behind: tmpV.z > 1,
      x: (tmpV.x * 0.5 + 0.5) * window.innerWidth,
      y: (-tmpV.y * 0.5 + 0.5) * window.innerHeight
    };
  }


  // Shoulder / piggyback carry. Seat height follows the rider so tall skeletons sit on the shoulders
  // and small ones (Slime) sit on top of the head instead of sinking into it.
  function carrySeatY(mesh) {
    // Feet stay above the bot head (top ~1.65) so hanging legs do not pass through it.
    const ch = myChar();
    if (ch === 'Slime') return 1.78;
    if (ch === 'Enderman') return 2.05;
    if (ch === 'Wither Skeleton') return 1.95;
    return 1.86;
  }
  function carriedChar() {
    if (bot.carryingId && bot.carryingId !== myId() && Coop && Coop.remotes && Coop.remotes.has(bot.carryingId)) {
      const r = Coop.remotes.get(bot.carryingId);
      if (r && r.char) return r.char;
    }
    return myChar();
  }
  function carryWaistY() {
    const ch = carriedChar();
    const seat = ch === 'Slime' ? 1.78 : ch === 'Enderman' ? 2.05 : ch === 'Wither Skeleton' ? 1.95 : 1.86;
    const hip = ch === 'Slime' ? 0.35 : ch === 'Enderman' ? 1.25 : ch === 'Wither Skeleton' ? 0.98 : 0.78;
    return seat + hip;
  }
  function setBotCarryArms(on, handY) {
    if (!bot.mesh) return;
    const ud = bot.mesh.userData;
    for (const arm of [ud.armL, ud.armR]) {
      if (!arm) continue;
      const upper = arm.children[0];
      const cuff = arm.children[1];
      if (!upper || !cuff) continue;
      if (!arm.userData.carryOrig) {
        arm.userData.carryOrig = { uy: upper.position.y, usy: upper.scale.y, cy: cuff.position.y };
      }
      const o = arm.userData.carryOrig;
      if (!on) {
        upper.position.y = o.uy; upper.scale.y = o.usy; cuff.position.y = o.cy;
        continue;
      }
      const baseLen = 0.48;
      const need = Math.max(baseLen, (handY - 1.06) / 0.96);
      const k = Math.min(4.2, need / baseLen);
      upper.scale.y = o.usy * k;
      upper.position.y = o.uy * k;
      cuff.position.y = o.cy * k - 0.02;
    }
  }
  function poseCarriedMesh(mesh) {
    const parts = mesh && mesh.userData && mesh.userData.parts;
    if (!parts) return;
    // Legs hang down naturally, clear of the bot because the rider is lifted above its head.
    if (parts.legs) parts.legs.forEach(l => { l.rotation.x = 0.08; l.rotation.z = 0; });
    // Arms hang and rest a little inward, as if holding on.
    if (parts.arms) parts.arms.forEach((a, i) => {
      a.rotation.x = 0.12;
      a.rotation.z = (i === 0 ? -0.12 : 0.12);
    });
  }
  function installCarryPoseHook() {
    if (installCarryPoseHook.done || !scene) return;
    installCarryPoseHook.done = true;
    const prev = scene.onBeforeRender;
    scene.onBeforeRender = function (...args) {
      if (prev) prev.apply(this, args);
      if (!bot.active || !bot.carryingId) return;
      if (bot.carryingId === myId()) poseCarriedMesh(M.playerMesh && M.playerMesh());
      else if (Coop && Coop.remotes && Coop.remotes.has(bot.carryingId)) {
        const r = Coop.remotes.get(bot.carryingId);
        poseCarriedMesh(r.mesh || (r.root && r.root.children && r.root.children[0]));
      }
    };
  }

  function update(dt) {
    installCarryPoseHook();
    if (!bot.active || G.state !== 'playing') {
      actionsEl.classList.add('hidden');
      buildMenuEl.classList.add('hidden');
      bot.buildMenuOpen = false;
      tagEl.classList.add('hidden');
      bubbleEl.classList.add('hidden');
      menuEl.classList.add('hidden');
      return;
    }

    const isTouch = !document.getElementById('touch')?.classList.contains('hidden');
    actionsEl.classList.remove('hidden');
    actionsEl.classList.toggle('in-touch', isTouch);

    const iHold = hasRemote();
    const isWither = myChar() === 'Wither Skeleton';
    document.getElementById('btnMarsRemote').classList.toggle('hidden', !iHold);
    document.getElementById('btnMarsHack').classList.toggle('hidden', !(isWither && !bot.hacked));
    document.getElementById('btnMarsBuild').classList.toggle('hidden', !witherBuild.allowed());
    if (bot.buildMenuOpen) renderBuildMenu(); else buildMenuEl.classList.add('hidden');
    const canSuit = ['Herobrine', 'Creeper', 'Enderman', 'Zombie'].includes(myChar());
    document.getElementById('btnMarsSuit').classList.toggle('hidden', !canSuit);

    if (bot.throwCooldown > 0) bot.throwCooldown = Math.max(0, bot.throwCooldown - dt);

    if (bot.carryingId === myId()) {
      // Overhead carry: the bot stays under the rider and lifts them above its head.
      bot.x = G.x; bot.z = G.z;
      bot.y = 0; bot.facing = G.facing;
      G.y = carrySeatY(M.playerMesh && M.playerMesh());
      G.vy = 0; G.onGround = true;
      playerRoot.position.set(G.x, G.y, G.z);
      poseCarriedMesh(M.playerMesh && M.playerMesh());
      bot.walkT += dt * Math.min(10, Math.hypot(G.vx || 0, G.vz || 0) * 1.4);
    } else if (bot.carryingId && Coop && Coop.remotes && Coop.remotes.has(bot.carryingId)) {
      const r = Coop.remotes.get(bot.carryingId);
      const face = r.root.rotation.y || 0;
      const tx = r.root.position.x;
      const tz = r.root.position.z;
      bot.x += (tx - bot.x) * Math.min(1, 8 * dt);
      bot.z += (tz - bot.z) * Math.min(1, 8 * dt);
      bot.facing = face;
      bot.walkT += dt * 5;
    } else if (bot.mode === 'follow') {
      let tx = G.x, tz = G.z;
      if (bot.holderId && bot.holderId !== myId() && Coop && Coop.remotes && Coop.remotes.has(bot.holderId)) {
        const r = Coop.remotes.get(bot.holderId);
        tx = r.root.position.x; tz = r.root.position.z;
      }
      const dx = tx - bot.x, dz = tz - bot.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 3.2) {
        const spd = Math.min(5.8, dist * 1.2);
        bot.x += (dx / dist) * spd * dt;
        bot.z += (dz / dist) * spd * dt;
        bot.facing = Math.atan2(dx, dz);
        bot.walkT += dt * 7;
      }
    }

    if (bot.mesh) {
      bot.mesh.position.set(bot.x, bot.y, bot.z);
      bot.mesh.rotation.y = bot.facing;
      const ud = bot.mesh.userData;
      const sw = Math.sin(bot.walkT) * 0.55;
      ud.legL.rotation.x = sw;
      ud.legR.rotation.x = -sw;
      if (bot.carryingId) {
        // Arms stretch straight up to the rider's waist, outside the body.
        ud.armL.rotation.x = -Math.PI * 0.96;
        ud.armR.rotation.x = -Math.PI * 0.96;
        ud.armL.rotation.z = -0.08;
        ud.armR.rotation.z = 0.08;
        setBotCarryArms(true, carryWaistY());
      } else {
        ud.armL.rotation.z = 0;
        ud.armR.rotation.z = 0;
        setBotCarryArms(false);
        ud.armL.rotation.x = -sw * 0.7;
        ud.armR.rotation.x = sw * 0.7;
      }
    }

    for (let i = bot.rocks.length - 1; i >= 0; i--) {
      const rk = bot.rocks[i];
      rk.life -= dt;
      rk.vy -= 13 * dt;
      rk.x += rk.vx * dt; rk.y += rk.vy * dt; rk.z += rk.vz * dt;
      rk.mesh.position.set(rk.x, rk.y, rk.z);
      rk.mesh.rotation.x += dt * 7; rk.mesh.rotation.z += dt * 5;
      let hit = false;
      if (rk.ownerId !== myId()) {
        if (Math.hypot(rk.x - G.x, rk.z - G.z) < 0.95 && Math.abs(rk.y - (G.y + 0.9)) < 1.15) {
          hitPlayerWithRock(myId(), myChar(), myName(), G.x, G.y, G.z);
          hit = true;
        }
      }
      if (!hit && Coop && Coop.remotes) {
        for (const r of Coop.remotes.values()) {
          if (rk.ownerId === r.id) continue;
          if (Math.hypot(rk.x - r.root.position.x, rk.z - r.root.position.z) < 0.95 && Math.abs(rk.y - (r.root.position.y + 0.9)) < 1.15) {
            hitPlayerWithRock(r.id, r.char, r.name, r.root.position.x, r.root.position.y, r.root.position.z);
            hit = true;
            break;
          }
        }
      }
      if (hit || rk.y <= 0.15 || rk.life <= 0) {
        if (!hit && rk.y <= 0.15 && M.spawnBurst) M.spawnBurst(rk.x, 0.25, rk.z, 0xb85024, 6, 3);
        ctx.arenaGroup.remove(rk.mesh);
        bot.rocks.splice(i, 1);
      }
    }

    const p = M.playerMesh && M.playerMesh();
    if (p) {
      if (bot.knockdownTimer > 0) {
        bot.knockdownTimer = Math.max(0, bot.knockdownTimer - dt);
        p.rotation.z = Math.PI * 0.48; p.position.y = 0.22;
      } else if (!window.__mspEmotes?.state?.active) {
        p.rotation.z = 0;
      }
      if (bot.squishTimer > 0) {
        bot.squishTimer = Math.max(0, bot.squishTimer - dt);
        if (bot.squishTimer > 0) applySquish(p, bot.squishTimer);
        else { restoreSquish(p); showBonk('POP!'); }
      } else if (p.userData.squished) {
        restoreSquish(p);
      }
      popSquish(p, dt);
    }

    if (Coop && Coop.remotes) {
      bot.remoteKnock.forEach((t, id) => {
        const r = Coop.remotes.get(id);
        const nt = t - dt;
        if (nt <= 0 || !r || !r.mesh) {
          bot.remoteKnock.delete(id);
          if (r && r.mesh) { r.mesh.rotation.z = 0; r.mesh.position.y = 0; }
        } else {
          bot.remoteKnock.set(id, nt);
          r.mesh.rotation.z = Math.PI * 0.48; r.mesh.position.y = 0.22;
        }
      });
      bot.remoteSquish.forEach((t, id) => {
        const r = Coop.remotes.get(id);
        const nt = t - dt;
        if (nt <= 0 || !r || !r.mesh) {
          bot.remoteSquish.delete(id);
          if (r && r.mesh) restoreSquish(r.mesh);
        } else {
          bot.remoteSquish.set(id, nt);
          applySquish(r.mesh, nt);
        }
      });
    }

    if (Coop && Coop.remotes) {
      for (const r of Coop.remotes.values()) {
        if (r.mesh && r.mesh.userData.squished && !bot.remoteSquish.has(r.id)) restoreSquish(r.mesh);
        if (r.mesh) popSquish(r.mesh, dt);
      }
    }

    const pTag = project(new THREE.Vector3(bot.x, bot.y + 1.95, bot.z));
    if (pTag.behind) {
      tagEl.classList.add('hidden');
      bubbleEl.classList.add('hidden');
    } else {
      tagEl.classList.remove('hidden');
      tagEl.style.transform = `translate(-50%,-100%) translate(${Math.round(pTag.x)}px,${Math.round(pTag.y)}px)`;
      if (bot.speechTimer > 0) {
        bot.speechTimer -= dt;
        bubbleEl.classList.remove('hidden');
        bubbleEl.style.transform = `translate(-50%,-100%) translate(${Math.round(pTag.x)}px,${Math.round(pTag.y - 26)}px)`;
      } else {
        bubbleEl.classList.add('hidden');
      }
    }
  }

  return {
    bot, mount, unmount, update, hackBot, commandThrowRock, commandBuild, commandCarry,
    playerThrowRock, hitPlayerWithRock, throwRockAtPoint, say,
    witherBuild, commandBuildAt: commandBuild,
    openRemoteMenu: (sub = null) => { bot.menuOpen = true; bot.subMenu = sub; renderRemoteMenu(); },
    closeRemoteMenu: () => { bot.menuOpen = false; bot.subMenu = null; renderRemoteMenu(); }
  };
}
