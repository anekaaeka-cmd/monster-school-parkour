// MOTA — Mars Rock Monster Boss Fight (Canon: Platabush STRANDED ON MARS 18:50–23:30)
// Colossal layered Mars stone golem (~10.8u tall) assembled around a glowing orange-yellow diamond crystal core (🔶)
// with a glowing yellow-gold energy orb head, opening cinematic cutscene (skippable, co-op synced),
// full-force mountain throw + impact crater + slow struggle get-up (Herobrine & Wither Skeleton),
// Wasted after 2 hits for all other characters, Skeleton bone-scatter & reassemble,
// and Creeper EXPLODE (big cartoon blast -> tiny damage + dirty soot patch on Mota).
import * as THREE from '../vendor/three.module.js';

const BOSS_X = -16;
const BOSS_Z = 14;
const BOSS_MAX_HP = 240;
const BASE_PLAYER_HP = 100;
const HERO_PLAYER_HP = 150;   // Wither Skeleton & Herobrine endure more (canon)
const LOW_HP_THROW = 32;      // Wither / Herobrine get hurled into mountains at low HP (never Wasted!)
const CUTSCENE_DUR = 7.0;

// Mars Mountain landing target (matches mesa [-38, 14, 16, 10] in js/arenas.js)
const MTN_X = -38;
const MTN_Y = 10.55;
const MTN_Z = 14;

export function createMarsBossSystem(M, Coop, ctx, marsBot) {
  const { scene, camera, G, W } = M;

  const st = {
    active: false,        // true while on Mars arena
    phase: 'idle',        // 'idle' | 'cutscene' | 'fighting' | 'grabThrow' | 'crumbling'
    phaseT: 0,
    hp: BOSS_MAX_HP,
    maxHp: BOSS_MAX_HP,
    playerHp: BASE_PLAYER_HP,
    playerMaxHp: BASE_PLAYER_HP,
    playerHits: 0,        // hit counter for non-durable chars (2 hits -> Wasted)
    playerHitIframes: 0,
    x: BOSS_X,
    y: 0,
    z: BOSS_Z,
    facing: 0,
    atkCooldown: 1.8,
    atkType: null,        // null | 'punch' | 'shockwave' | 'boulders'
    atkT: 0,
    atkHitDone: false,
    playerAtkCd: 0,
    creeperCd: 0,
    creeperChargeT: 0,
    creeperReformT: 0,
    sootLevel: 0,
    hitFlash: 0,
    staggerT: 0,
    coreExposedT: 0,
    hackStunT: 0,
    coreRing: null,
    chestL: null,
    chestR: null,
    hitMaterials: [],
    seenProj: new WeakSet(),
    gptAssist: false,
    gptTimer: 0,
    // Full-force throw flight state
    throwActive: false,
    throwT: 0,
    throwDur: 1.12,       // Fast, full-force hurl!
    throwStart: { x: 0, y: 0, z: 0 },
    throwEnd: { x: MTN_X, y: MTN_Y, z: MTN_Z },
    // Stunned + slow struggle get-up after slamming into the mountain
    getupActive: false,
    getupT: 0,
    getupDur: 3.2,
    getupPos: { x: MTN_X, y: MTN_Y, z: MTN_Z },
    // Skeleton fall-apart bone scatter
    skelScatter: null,    // { t, dur, reassemble, pieces: [...], isLocal, groundY }
    remoteScatters: [],
    // Cartoon explosion FX
    blastFx: [],
    sootSmokes: [],
    // 3D refs
    group: null,
    pileGroup: null,
    bossGroup: null,
    cutsceneCrystal: null,
    cutsceneBeam: null,
    leftArm: null,
    rightArm: null,
    headOrb: null,
    headHalo: null,
    coreCrystal: null,
    coreLight: null,
    orbitShards: [],
    sootGroup: null,
    sootPatches: [],
    craterGroup: null,
    bodyParts: [],
    assembleParts: [],
    shockRing: null,
    shockPillar: null,
    boulders: [],
    crumbleBits: [],
    platforms: [],
    hitRockIds: new WeakSet()
  };

  /* ------------------------------------------------------------------ */
  /* STYLES & HUD                                                        */
  /* ------------------------------------------------------------------ */
  if (!document.getElementById('msp-marsboss-style')) {
    const style = document.createElement('style');
    style.id = 'msp-marsboss-style';
    style.textContent = `
#marsBossHud{
  position:fixed;top:46px;left:50%;transform:translateX(-50%);z-index:29;
  display:flex;flex-direction:column;align-items:center;gap:4px;
  pointer-events:none;width:min(310px,74vw);
}
#marsBossHud.hidden{display:none!important;}
.mb-bar-wrap{
  width:100%;background:rgba(15,18,26,.82);border:2px solid #ffae34;
  border-radius:10px;padding:4px 9px;box-shadow:0 5px 16px rgba(0,0,0,.42);
}
.mb-bar-wrap.player{border-color:#ff5b6e;width:76%;}
.mb-bar-head{
  display:flex;justify-content:space-between;font-size:10px;font-weight:900;
  color:#fff;letter-spacing:.3px;margin-bottom:3px;
}
.mb-bar-track{
  width:100%;height:8px;border-radius:6px;background:rgba(255,255,255,.15);overflow:hidden;
}
.mb-bar-fill{
  height:100%;width:100%;border-radius:6px;transition:width .16s ease;
  background:linear-gradient(90deg,#ff6a1a,#ffd84d);
}
.mb-bar-fill.player{background:linear-gradient(90deg,#ff3b5c,#ff7a8f);}
#marsBossBanner{
  position:fixed;bottom:76px;left:50%;transform:translateX(-50%);z-index:34;
  background:rgba(16,20,30,.92);color:#ffe47a;border:2px solid #ffae34;
  padding:8px 16px;border-radius:12px;font-weight:900;font-size:14px;
  text-align:center;box-shadow:0 10px 28px rgba(0,0,0,.5);pointer-events:none;
  transition:opacity .25s ease;max-width:86vw;
}
#marsBossBanner.hidden{display:none!important;}
#mbStatusPill{
  margin-top:2px;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:900;
  letter-spacing:.4px;color:#1a0d00;background:linear-gradient(90deg,#ffae34,#ffe866);
  border:2px solid #fff3b0;box-shadow:0 0 14px rgba(255,174,52,.85);
  animation:mbCorePulse .65s ease-in-out infinite alternate;
}
#mbStatusPill.hacked{
  color:#041f0b;background:linear-gradient(90deg,#39ff5a,#9affaa);
  border-color:#d8ffe0;box-shadow:0 0 14px rgba(57,255,90,.85);
}
#mbStatusPill.hidden{display:none!important;}
@keyframes mbCorePulse{from{transform:scale(1);}to{transform:scale(1.07);}}
#marsBossActions{
  position:fixed;left:14px;bottom:14px;z-index:28;
  display:flex;flex-wrap:wrap;gap:8px;max-width:56vw;
}
#marsBossActions.hidden{display:none!important;}
#marsBossActions.in-touch{bottom:164px;left:12px;}
#btnMarsBossAttack{
  position:fixed;right:calc(env(safe-area-inset-right) + 18px);
  bottom:calc(env(safe-area-inset-bottom) + 162px);z-index:32;
  min-width:104px;height:54px;padding:0 16px;border-radius:16px;
  border:3px solid #ffe08a;font-size:15px;font-weight:900;color:#fff;cursor:pointer;
  background:linear-gradient(135deg,#e02446,#ff6a1a);
  box-shadow:0 0 18px rgba(255,106,26,.7),0 5px 16px rgba(0,0,0,.45);
  display:flex;align-items:center;justify-content:center;gap:6px;user-select:none;
  touch-action:manipulation;animation:mbAtkGlow 1.1s ease-in-out infinite alternate;
}
#btnMarsBossAttack:active{transform:scale(.93);}
#btnMarsBossAttack.hidden{display:none!important;}
@keyframes mbAtkGlow{
  from{box-shadow:0 0 12px rgba(255,106,26,.65),0 5px 14px rgba(0,0,0,.42);}
  to{box-shadow:0 0 24px rgba(255,216,77,.95),0 5px 18px rgba(0,0,0,.5);}
}
@media (max-height:460px){
  #marsBossHud{top:38px;width:min(280px,56vw);}
  #marsBossActions.in-touch{bottom:154px;left:10px;}
  #btnMarsBossAttack{right:calc(env(safe-area-inset-right) + 14px);bottom:calc(env(safe-area-inset-bottom) + 148px);height:48px;min-width:96px;font-size:14px;}
  #marsBossBanner{bottom:64px;font-size:12px;padding:6px 12px;}
}
.mba-btn{
  border:2px solid rgba(255,255,255,.28);border-radius:12px;
  padding:9px 13px;font-size:12px;font-weight:900;color:#fff;cursor:pointer;
  background:linear-gradient(135deg,#c94b16,#ff9524);
  box-shadow:0 4px 14px rgba(0,0,0,.38);user-select:none;
}
.mba-btn:active{transform:scale(.95);}
.mba-btn.atk{background:linear-gradient(135deg,#d92b4c,#ff6b35);border-color:#ffd08a;}
.mba-btn.gpt{background:linear-gradient(135deg,#1299b8,#24e5ff);color:#091822;border-color:#a8f7ff;}
.mba-btn.gpt.on{background:linear-gradient(135deg,#1ea84f,#56ff89);border-color:#c8ffd6;}
.mba-btn.explode{background:linear-gradient(135deg,#2bb83a,#a6ff35);color:#0c2208;border-color:#e5ff9c;}
.mba-btn.hidden{display:none!important;}
.mb-dmg-pop{
  position:fixed;z-index:33;pointer-events:none;font-weight:900;font-size:17px;
  color:#ffe45c;text-shadow:0 2px 6px rgba(0,0,0,.9);white-space:nowrap;
  animation:mbPop .85s ease-out forwards;
}
.mb-dmg-pop.crit{font-size:21px;text-shadow:0 0 12px rgba(255,150,0,.95),0 2px 6px #000;}
@keyframes mbPop{
  0%{opacity:1;transform:translate(-50%,-50%) scale(.9);}
  100%{opacity:0;transform:translate(-50%,-150%) scale(1.25);}
}
#marsBossCutscene{
  position:fixed;inset:0;z-index:45;pointer-events:auto;cursor:pointer;
  display:flex;flex-direction:column;justify-content:space-between;
}
#marsBossCutscene.hidden{display:none!important;}
.mbc-bar{
  width:100%;height:10.5vh;background:rgba(5,7,12,.94);
  box-shadow:0 0 24px rgba(0,0,0,.75);
}
.mbc-mid{
  flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;
  padding-bottom:18px;pointer-events:none;position:relative;
}
.mbc-title{
  background:rgba(14,16,24,.84);border:2px solid #ffae34;border-radius:14px;
  padding:10px 24px;text-align:center;box-shadow:0 8px 30px rgba(0,0,0,.6);
  opacity:0;transform:translateY(12px) scale(.95);transition:opacity .45s ease,transform .45s ease;
}
.mbc-title.show{opacity:1;transform:translateY(0) scale(1);}
.mbc-title-main{font-size:24px;font-weight:900;color:#ffe45c;letter-spacing:2px;text-shadow:0 2px 10px rgba(255,140,0,.65);}
.mbc-title-sub{font-size:12px;font-weight:800;color:#ffd09e;letter-spacing:1.2px;margin-top:2px;}
.mbc-skip{
  position:fixed;right:18px;bottom:calc(10.5vh + 12px);z-index:46;
  background:rgba(20,24,34,.82);color:#fff;border:1.5px solid rgba(255,255,255,.35);
  border-radius:10px;padding:6px 12px;font-size:11px;font-weight:800;cursor:pointer;
}
`;
    document.head.appendChild(style);
  }

  let hudEl = document.getElementById('marsBossHud');
  if (!hudEl) {
    hudEl = document.createElement('div');
    hudEl.id = 'marsBossHud';
    hudEl.className = 'hidden';
    hudEl.innerHTML = `
      <div class="mb-bar-wrap">
        <div class="mb-bar-head"><span>🔶 MARS ROCK MONSTER</span><span id="mbBossHpTxt">240 / 240</span></div>
        <div class="mb-bar-track"><div class="mb-bar-fill" id="mbBossHpFill"></div></div>
      </div>
      <div class="mb-bar-wrap player" id="mbPlayerBarWrap">
        <div class="mb-bar-head"><span id="mbPlayerLbl">❤️ YOUR HP</span><span id="mbPlayerHpTxt">100 / 100</span></div>
        <div class="mb-bar-track"><div class="mb-bar-fill player" id="mbPlayerHpFill"></div></div>
      </div>
      <div id="mbStatusPill" class="hidden">🔶 CORE EXPOSED! 2× DMG!</div>
    `;
    document.body.appendChild(hudEl);
  }
  const statusPill = hudEl.querySelector('#mbStatusPill');
  const bossHpTxt = hudEl.querySelector('#mbBossHpTxt');
  const bossHpFill = hudEl.querySelector('#mbBossHpFill');
  const playerBarWrap = hudEl.querySelector('#mbPlayerBarWrap');
  const playerLbl = hudEl.querySelector('#mbPlayerLbl');
  const playerHpTxt = hudEl.querySelector('#mbPlayerHpTxt');
  const playerHpFill = hudEl.querySelector('#mbPlayerHpFill');

  let bannerEl = document.getElementById('marsBossBanner');
  if (!bannerEl) {
    bannerEl = document.createElement('div');
    bannerEl.id = 'marsBossBanner';
    bannerEl.className = 'hidden';
    document.body.appendChild(bannerEl);
  }
  let bannerTimer = 0;
  function showBanner(msg, dur = 3.0) {
    bannerEl.textContent = msg;
    bannerEl.classList.remove('hidden');
    bannerTimer = dur;
  }

  let actEl = document.getElementById('marsBossActions');
  if (!actEl) {
    actEl = document.createElement('div');
    actEl.id = 'marsBossActions';
    actEl.className = 'hidden';
    actEl.innerHTML = `
      <button class="mba-btn" id="btnMarsBossFight">⚔️ FIGHT MONSTER</button>
      <button class="mba-btn explode hidden" id="btnMarsBossExplode">💥 EXPLODE</button>
      <button class="mba-btn gpt hidden" id="btnMarsBossGpt">🤖 CALL GPT</button>
    `;
    document.body.appendChild(actEl);
  }
  let btnAttack = document.getElementById('btnMarsBossAttack');
  if (!btnAttack) {
    btnAttack = document.createElement('button');
    btnAttack.id = 'btnMarsBossAttack';
    btnAttack.type = 'button';
    btnAttack.className = 'hidden';
    btnAttack.textContent = '⚔️ ATTACK';
    document.body.appendChild(btnAttack);
  }
  const btnFight = actEl.querySelector('#btnMarsBossFight');
  const btnExplode = actEl.querySelector('#btnMarsBossExplode');
  const btnGpt = actEl.querySelector('#btnMarsBossGpt');

  let csEl = document.getElementById('marsBossCutscene');
  if (!csEl) {
    csEl = document.createElement('div');
    csEl.id = 'marsBossCutscene';
    csEl.className = 'hidden';
    csEl.innerHTML = `
      <div class="mbc-bar"></div>
      <div class="mbc-mid">
        <div class="mbc-title" id="mbcTitle">
          <div class="mbc-title-main">🔶 MONSTER</div>
          <div class="mbc-title-sub">MARS ROCK MONSTER</div>
        </div>
      </div>
      <div class="mbc-bar"></div>
      <button class="mbc-skip" id="mbcSkip">⏭ TAP TO SKIP</button>
    `;
    document.body.appendChild(csEl);
  }
  const csTitleEl = csEl.querySelector('#mbcTitle');
  const csSkipBtn = csEl.querySelector('#mbcSkip');

  /* ------------------------------------------------------------------ */
  /* HELPERS                                                             */
  /* ------------------------------------------------------------------ */
  const BOX_GEO = new THREE.BoxGeometry(1, 1, 1);
  function mat(c, opts = {}) { return new THREE.MeshLambertMaterial(Object.assign({ color: c }, opts)); }
  function myChar() { const p = M.playerMesh && M.playerMesh(); return (p && p.userData && p.userData.name) || 'Wither Skeleton'; }
  function myName() { return (Coop && Coop.nick) || myChar(); }
  function isDurableHero(ch = myChar()) {
    return ch === 'Wither Skeleton' || ch === 'Herobrine';
  }
  function maxPlayerHp(ch = myChar()) {
    return isDurableHero(ch) ? HERO_PLAYER_HP : BASE_PLAYER_HP;
  }
  function canCallGpt() {
    if (!marsBot || !marsBot.bot || !marsBot.bot.active) return false;
    const ch = myChar();
    return ch === 'Skeleton' || (ch === 'Wither Skeleton' && !!marsBot.bot.hacked);
  }
  function addCoins(n) {
    try {
      if (M.addLocalCoins) M.addLocalCoins(n);
      else if (typeof G.coins === 'number') G.coins += n;
      if (M.updateHud) M.updateHud();
    } catch (e) {}
  }
  function spawnDmgPop(worldX, worldY, worldZ, text, color = '#ffe45c', crit = false) {
    const v = new THREE.Vector3(worldX, worldY, worldZ).project(camera);
    if (v.z > 1) return;
    const el = document.createElement('div');
    el.className = crit ? 'mb-dmg-pop crit' : 'mb-dmg-pop';
    el.textContent = text;
    el.style.color = color;
    el.style.left = Math.round((v.x * 0.5 + 0.5) * window.innerWidth) + 'px';
    el.style.top = Math.round((-v.y * 0.5 + 0.5) * window.innerHeight) + 'px';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 780);
  }
  function broadcast(payload) {
    if (Coop && Coop.active && Coop.send) {
      Coop.send(Object.assign({ t: 'mars_boss', id: Coop.id, eid: Coop.newEid ? Coop.newEid() : String(Math.random()) }, payload));
    }
  }
  function refreshBars() {
    const ch = myChar();
    st.playerMaxHp = maxPlayerHp(ch);
    bossHpTxt.textContent = `${Math.max(0, Math.ceil(st.hp))} / ${st.maxHp}`;
    bossHpFill.style.width = Math.max(0, Math.min(100, (st.hp / st.maxHp) * 100)) + '%';
    if (isDurableHero(ch)) {
      playerLbl.textContent = ch === 'Wither Skeleton' ? '🖤 WITHER HP' : '⚡ HEROBRINE HP';
      playerHpTxt.textContent = `${Math.max(0, Math.ceil(st.playerHp))} / ${st.playerMaxHp}`;
      playerHpFill.style.width = Math.max(0, Math.min(100, (st.playerHp / st.playerMaxHp) * 100)) + '%';
    } else {
      const left = Math.max(0, 2 - st.playerHits);
      playerLbl.textContent = `❤️ ${ch.toUpperCase()} (${left}/2 hits)`;
      playerHpTxt.textContent = `${left} / 2`;
      playerHpFill.style.width = (left * 50) + '%';
    }
  }

  /* ------------------------------------------------------------------ */
  /* BUILD 3D ROCK PILE, COLOSSAL MOTA MODEL & MOUNTAIN CRATER           */
  /* ------------------------------------------------------------------ */
  function build(arenaGroup) {
    unmount();
    st.active = true;
    st.platforms = [];
    const g = new THREE.Group();
    g.name = 'MarsRockMonsterSystem';
    st.group = g;
    arenaGroup.add(g);

    const rockMain  = mat(0xb24a1e);
    const rockDark  = mat(0x6e270e);
    const rockLight = mat(0xd46934);
    const rockCrag  = mat(0x8f3615);
    st.hitMaterials = [rockMain, rockDark, rockLight, rockCrag];
    const crystalMat = new THREE.MeshBasicMaterial({ color: 0xffb81c });
    const crystalInner = new THREE.MeshBasicMaterial({ color: 0xffe85c });
    const goldHead  = new THREE.MeshBasicMaterial({ color: 0xffe84d });
    const goldHalo  = new THREE.MeshBasicMaterial({ color: 0xffaa18, transparent: true, opacity: 0.28 });
    const goldCrack = new THREE.MeshBasicMaterial({ color: 0xffa619 });

    // Solid landing pads on top of the Mars Mountain (-38, 14) so slammed players land on the peak
    const addPlat = (x, y, z, sx, sy, sz) => {
      const p = { x, y, z, sx, sy, sz, type: 'solid' };
      W.platforms.push(p);
      st.platforms.push(p);
    };
    addPlat(MTN_X, 4.5, MTN_Z, 16, 0.5, 12.8);
    addPlat(MTN_X, 8.0, MTN_Z, 10.9, 0.5, 9.0);
    addPlat(MTN_X, MTN_Y, MTN_Z, 6.8, 0.5, 5.6);

    // ---- 1. GLOWING MARS ROCK PILE (Idle state before cutscene) ----
    const pile = new THREE.Group();
    pile.position.set(BOSS_X, 0, BOSS_Z);
    const pileSpecs = [
      [0, 0.85, 0, 3.6, 1.7, 3.2, rockDark, 0.1],
      [-2.1, 0.65, 1.2, 2.3, 1.3, 2.1, rockMain, -0.35],
      [2.2, 0.72, 1.0, 2.4, 1.4, 2.0, rockLight, 0.42],
      [-1.7, 0.6, -1.6, 2.2, 1.2, 2.0, rockCrag, 0.28],
      [1.8, 0.68, -1.5, 2.1, 1.3, 2.2, rockDark, -0.25],
      [0.1, 1.85, -0.1, 2.2, 1.3, 2.0, rockMain, 0.15],
      [-1.0, 1.45, 0.7, 1.5, 1.0, 1.4, rockLight, -0.2],
      [1.1, 1.5, 0.6, 1.6, 1.1, 1.3, rockDark, 0.3]
    ];
    for (const [px, py, pz, sx, sy, sz, m, ry] of pileSpecs) {
      const bm = new THREE.Mesh(BOX_GEO, m);
      bm.scale.set(sx, sy, sz);
      bm.position.set(px, py, pz);
      bm.rotation.y = ry;
      pile.add(bm);
    }
    // Big heap of broken flat sandstone slabs spread around the pile (canon frames m35, m36, m38, m40, m41)
    const slabCols = [rockMain, rockLight, rockDark, rockCrag, mat(0xc2703a), mat(0xa8552a)];
    let seed = 4242;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2 + rnd() * 0.3;
      const r = 3.2 + rnd() * 6.2;
      const w = 2.2 + rnd() * 3.2, d = 1.6 + rnd() * 2.4;
      const slab = new THREE.Mesh(BOX_GEO, slabCols[i % slabCols.length]);
      slab.scale.set(w, 0.32 + rnd() * 0.3, d);
      const lift = Math.max(0, 1 - r / 8) * 1.6;
      slab.position.set(Math.cos(a) * r, 0.16 + lift + rnd() * 0.5, Math.sin(a) * r);
      slab.rotation.set((rnd() - 0.5) * 0.9 * (r < 6 ? 1 : 0.4), rnd() * Math.PI, (rnd() - 0.5) * 0.9 * (r < 6 ? 1 : 0.4));
      pile.add(slab);
    }
    // a few big tilted slabs leaning up out of the heap
    [[-2.6, 2.2, -2.2, 0.7, 0.4], [3.0, 2.4, 1.6, -0.6, -0.3], [0.4, 2.8, -3.2, 0.2, 0.8], [-3.4, 1.8, 2.6, -0.5, 0.2]].forEach(([x, y, z, rx, rz], i) => {
      const slab = new THREE.Mesh(BOX_GEO, slabCols[(i + 2) % slabCols.length]);
      slab.scale.set(3.4, 0.45, 2.6);
      slab.position.set(x, y, z);
      slab.rotation.set(rx, i * 0.9, rz);
      pile.add(slab);
    });
    // shallow cracked crater ring in the ground around the heap
    const heapRingGeo = new THREE.RingGeometry(8.6, 10.2, 28);
    const ring = new THREE.Mesh(heapRingGeo, new THREE.MeshBasicMaterial({ color: 0x7a2e10, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.025;
    pile.add(ring);
    // Glowing orange-yellow diamond crystal 🔶 peeking out of the pile
    const pileCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), crystalMat);
    pileCrystal.scale.set(0.85, 1.45, 0.85);
    pileCrystal.position.set(0, 2.65, 0.15);
    pile.add(pileCrystal);
    const pileLight = new THREE.PointLight(0xffb824, 1.4, 15);
    pileLight.position.set(0, 2.9, 0);
    pile.add(pileLight);
    g.add(pile);
    st.pileGroup = pile;

    // ---- 1b. CUTSCENE FLOATING ORANGE-YELLOW DIAMOND CRYSTAL (🔶) ----
    const csCrys = new THREE.Group();
    csCrys.position.set(BOSS_X, 2.2, BOSS_Z);
    csCrys.visible = false;
    const crysOuter = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), crystalMat);
    crysOuter.scale.set(0.88, 1.55, 0.88);
    csCrys.add(crysOuter);
    const crysCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 0), crystalInner);
    crysCore.scale.set(0.85, 1.5, 0.85);
    csCrys.add(crysCore);
    const crysAura = new THREE.Mesh(new THREE.OctahedronGeometry(1.55, 0), goldHalo);
    crysAura.scale.set(0.92, 1.6, 0.92);
    csCrys.add(crysAura);
    const crysRing = new THREE.Mesh(
      new THREE.RingGeometry(1.6, 2.05, 24),
      new THREE.MeshBasicMaterial({ color: 0xffd23f, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
    );
    crysRing.rotation.x = Math.PI / 2;
    csCrys.add(crysRing);
    const crysLight = new THREE.PointLight(0xffc028, 3.0, 28);
    csCrys.add(crysLight);
    g.add(csCrys);
    st.cutsceneCrystal = csCrys;

    const beamGeo = new THREE.CylinderGeometry(0.45, 1.9, 18, 12, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xffcb38, transparent: true, opacity: 0.36, side: THREE.DoubleSide });
    st.cutsceneBeam = new THREE.Mesh(beamGeo, beamMat);
    st.cutsceneBeam.position.set(BOSS_X, 9, BOSS_Z);
    st.cutsceneBeam.visible = false;
    g.add(st.cutsceneBeam);

    // ---- 2. COLOSSAL MOTA — MARS ROCK MONSTER (~10.8u tall, canon STRANDED ON MARS 00:03:00–00:03:30) ----
    const boss = new THREE.Group();
    boss.position.set(BOSS_X, 0, BOSS_Z);
    boss.visible = false;
    st.bodyParts = [];

    const addPart = (parent, x, y, z, sx, sy, sz, m, rx = 0, ry = 0, rz = 0, wave = 1) => {
      const mesh = new THREE.Mesh(BOX_GEO, m);
      mesh.scale.set(sx, sy, sz);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, rz);
      parent.add(mesh);
      st.bodyParts.push({
        mesh,
        home: new THREE.Vector3(x, y, z),
        homeRot: new THREE.Euler(rx, ry, rz),
        wave
      });
      return mesh;
    };

    // Wave 0: Heavy terraced Mars stone legs & boulder feet (y: 0 -> 3.3)
    for (const side of [-1, 1]) {
      const lx = side * 1.85;
      addPart(boss, lx, 0.55, 0.25, 2.25, 1.1, 2.65, rockDark, 0, side * 0.08, 0, 0);          // Wide boulder foot
      addPart(boss, lx, 1.65, 0.0, 1.85, 1.45, 2.0, rockMain, 0, -side * 0.1, side * 0.05, 0);  // Thick shin slab
      addPart(boss, lx + side * 0.25, 2.35, 0.45, 1.25, 0.95, 1.2, rockLight, 0.1, 0.2 * side, 0, 0); // Knee crag
      addPart(boss, lx * 0.92, 2.85, -0.05, 2.0, 1.35, 2.05, rockCrag, 0, side * 0.06, -side * 0.04, 0); // Thigh boulder
    }
    // Waist / pelvis rock core
    addPart(boss, 0, 3.65, -0.1, 3.6, 1.15, 2.5, rockDark, 0, 0.04, 0, 0);

    // Wave 1: Colossal layered chest & back boulders framing the glowing 🔶 diamond crystal!
    addPart(boss, 0, 5.45, -1.05, 4.9, 3.6, 2.1, rockDark, 0.06, 0, 0, 1);                      // Massive stone back
    st.chestL = addPart(boss, -1.85, 5.55, 0.55, 2.15, 2.85, 1.95, rockMain, 0, 0.16, 0.08, 1); // Left chest plate
    st.chestR = addPart(boss,  1.85, 5.55, 0.55, 2.15, 2.85, 1.95, rockMain, 0, -0.16, -0.08, 1); // Right chest plate
    addPart(boss, 0, 4.25, 0.95, 2.8, 1.15, 1.55, rockCrag, -0.08, 0, 0, 1);                    // Lower belly boulder
    addPart(boss, -1.25, 6.95, 0.72, 1.85, 1.1, 1.55, rockLight, 0.12, 0.18, 0.12, 1);          // Left collarbone crag
    addPart(boss,  1.25, 6.95, 0.72, 1.85, 1.1, 1.55, rockLight, 0.12, -0.18, -0.12, 1);        // Right collarbone crag
    addPart(boss, 0, 7.65, -1.25, 4.2, 1.85, 2.0, rockCrag, -0.12, 0, 0, 1);                    // Hunchback upper spine ridge
    addPart(boss, -1.4, 8.2, -1.45, 2.0, 1.4, 1.6, rockDark, -0.15, 0.22, 0.14, 1);             // Spine crag L
    addPart(boss,  1.4, 8.2, -1.45, 2.0, 1.4, 1.6, rockDark, -0.15, -0.22, -0.14, 1);           // Spine crag R

    // Glowing orange-yellow diamond crystal core 🔶 nestled right inside the chest cavity!
    st.coreCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), crystalMat);
    st.coreCrystal.scale.set(0.92, 1.45, 0.85);
    st.coreCrystal.position.set(0, 5.65, 0.82);
    boss.add(st.coreCrystal);
    // Glowing weak-spot target ring around the orange crystal core (visible when exposed after a slam!)
    st.coreRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.65, 0.16, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xffd84d, transparent: true, opacity: 0.92 })
    );
    st.coreRing.position.set(0, 5.65, 1.25);
    st.coreRing.visible = false;
    boss.add(st.coreRing);
    // Glowing golden-orange energy cracks/seams between chest plates
    const seam1 = new THREE.Mesh(BOX_GEO, goldCrack);
    seam1.scale.set(2.8, 0.22, 1.7);
    seam1.position.set(0, 5.65, 0.45);
    boss.add(seam1);
    const seam2 = new THREE.Mesh(BOX_GEO, goldCrack);
    seam2.scale.set(0.26, 2.2, 1.65);
    seam2.position.set(0, 5.6, 0.42);
    boss.add(seam2);

    // Wave 2: Massive layered & angled boulder shoulders towering around the head orb (canon 00:03:00 / 00:03:30!)
    for (const side of [-1, 1]) {
      addPart(boss, side * 3.1, 7.25, 0.0, 2.45, 2.25, 2.55, rockLight, 0.05, side * 0.18, -side * 0.16, 2);
      addPart(boss, side * 3.45, 8.35, -0.25, 1.85, 1.45, 1.95, rockMain, -0.1, side * 0.28, -side * 0.24, 2);
      addPart(boss, side * 2.55, 8.45, 0.35, 1.45, 1.15, 1.5, rockCrag, 0.12, -side * 0.15, -side * 0.12, 2);
    }

    // Bright glowing yellow-gold energy orb HEAD nestled between the huge shoulder boulders!
    st.headOrb = new THREE.Mesh(new THREE.IcosahedronGeometry(1.18, 2), goldHead);
    st.headOrb.position.set(0, 8.75, 0.22);
    boss.add(st.headOrb);
    st.headHalo = new THREE.Mesh(new THREE.IcosahedronGeometry(1.52, 1), goldHalo);
    st.headHalo.position.set(0, 8.75, 0.22);
    boss.add(st.headHalo);
    st.coreLight = new THREE.PointLight(0xffcf38, 2.6, 28);
    st.coreLight.position.set(0, 8.4, 1.2);
    boss.add(st.coreLight);

    // Wave 2: Giant articulated rock arms (pivoting at colossal shoulders, NO white rectangles!)
    const makeArm = (side) => {
      const arm = new THREE.Group();
      arm.position.set(side * 3.85, 7.1, 0.15);
      // Upper arm boulder
      addPart(arm, 0, -1.25, 0, 1.75, 2.4, 1.85, rockMain, 0, side * 0.12, side * 0.06, 2);
      // Elbow crag + glowing seam
      addPart(arm, side * 0.2, -2.35, -0.15, 1.45, 1.15, 1.55, rockLight, 0.1, 0, 0, 2);
      const elbowGlow = new THREE.Mesh(BOX_GEO, goldCrack);
      elbowGlow.scale.set(1.1, 0.22, 1.15);
      elbowGlow.position.set(0, -2.45, 0.05);
      arm.add(elbowGlow);
      // Heavy jagged rock forearm
      addPart(arm, 0, -3.55, 0.2, 2.05, 2.05, 2.15, rockCrag, -0.08, -side * 0.08, 0, 2);
      // Colossal stone fist + blocky rock fingers/knuckles
      addPart(arm, 0, -4.95, 0.42, 2.35, 1.95, 2.35, rockDark, 0, 0, 0, 2);
      addPart(arm, -0.65, -5.65, 0.82, 0.65, 0.85, 0.85, rockMain, 0.12, 0, 0, 2);
      addPart(arm,  0.0,  -5.72, 0.88, 0.68, 0.9,  0.88, rockLight, 0.12, 0, 0, 2);
      addPart(arm,  0.65, -5.65, 0.82, 0.65, 0.85, 0.85, rockMain, 0.12, 0, 0, 2);
      addPart(arm, -side * 1.15, -5.1, 0.95, 0.72, 0.88, 0.82, rockCrag, 0, 0, side * 0.35, 2);
      boss.add(arm);
      return arm;
    };
    st.leftArm = makeArm(-1);
    st.rightArm = makeArm(1);

    // Floating Mars rock shards slowly orbiting Mota's upper body
    st.orbitShards = [];
    for (let i = 0; i < 6; i++) {
      const sh = new THREE.Mesh(BOX_GEO, i % 2 === 0 ? rockLight : rockDark);
      const sz = 0.42 + (i % 3) * 0.2;
      sh.scale.set(sz * 1.2, sz * 0.85, sz);
      boss.add(sh);
      st.orbitShards.push({ mesh: sh, ang: (i / 6) * Math.PI * 2, r: 4.5 + (i % 2) * 0.9, y: 5.5 + (i % 3) * 1.4, spd: 0.7 + (i % 3) * 0.25 });
    }

    // ---- 2b. CREEPER DIRTY/BLACKENED SOOT PATCH ON MOTA (hidden until Creeper explodes!) ----
    const sootGroup = new THREE.Group();
    sootGroup.visible = false;
    const sootDark = mat(0x191614);
    const sootMid  = mat(0x2c2521);
    const sootEdge = mat(0x3f332c);
    const sootSpecs = [
      // Patch 1 (first explosion: small dirty scorched spot on lower chest/belly)
      { x: 0.45, y: 4.55, z: 1.72, sx: 1.55, sy: 1.25, sz: 0.22, m: sootDark, lvl: 1 },
      { x: 1.15, y: 4.95, z: 1.65, sx: 0.95, sy: 0.85, sz: 0.2,  m: sootMid,  lvl: 1 },
      { x: -0.2, y: 4.25, z: 1.74, sx: 0.85, sy: 0.7,  sz: 0.18, m: sootEdge, lvl: 1 },
      // Patch 2 (second explosion)
      { x: -1.25, y: 5.35, z: 1.6, sx: 1.3,  sy: 1.1,  sz: 0.22, m: sootDark, lvl: 2 },
      { x: -0.75, y: 6.05, z: 1.58, sx: 0.85, sy: 0.75, sz: 0.18, m: sootMid,  lvl: 2 },
      // Patch 3 (third+ explosion)
      { x: 1.45, y: 6.15, z: 1.58, sx: 1.2,  sy: 1.0,  sz: 0.22, m: sootDark, lvl: 3 }
    ];
    st.sootPatches = sootSpecs.map(s => {
      const m = new THREE.Mesh(BOX_GEO, s.m);
      m.scale.set(s.sx, s.sy, s.sz);
      m.position.set(s.x, s.y, s.z);
      m.rotation.z = (s.x * 0.25);
      m.visible = false;
      sootGroup.add(m);
      return { mesh: m, lvl: s.lvl };
    });
    boss.add(sootGroup);
    st.sootGroup = sootGroup;

    g.add(boss);
    st.bossGroup = boss;

    // ---- 3. GOLDEN SHOCKWAVE RING & PILLAR FX (Canon Wither fight 00:02:30!) ----
    const ringGeo = new THREE.RingGeometry(1.2, 2.2, 28);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd84a, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
    st.shockRing = new THREE.Mesh(ringGeo, ringMat);
    st.shockRing.rotation.x = -Math.PI / 2;
    st.shockRing.position.set(BOSS_X, 0.15, BOSS_Z);
    st.shockRing.visible = false;
    g.add(st.shockRing);

    const pilGeo = new THREE.CylinderGeometry(2.2, 3.2, 22, 14, 1, true);
    const pilMat = new THREE.MeshBasicMaterial({ color: 0xffe46b, transparent: true, opacity: 0.48, side: THREE.DoubleSide });
    st.shockPillar = new THREE.Mesh(pilGeo, pilMat);
    st.shockPillar.position.set(BOSS_X, 11, BOSS_Z);
    st.shockPillar.visible = false;
    g.add(st.shockPillar);

    // ---- 4. MOUNTAIN SLAM CRATER & CRACKS DECAL (appears when player slams into the Mars Mountain!) ----
    const crater = new THREE.Group();
    crater.position.set(MTN_X, MTN_Y + 0.04, MTN_Z);
    crater.visible = false;
    const craterCenter = new THREE.Mesh(
      new THREE.CircleGeometry(1.85, 16),
      new THREE.MeshBasicMaterial({ color: 0x3b1508, side: THREE.DoubleSide })
    );
    craterCenter.rotation.x = -Math.PI / 2;
    crater.add(craterCenter);
    const craterRim = new THREE.Mesh(
      new THREE.RingGeometry(1.7, 2.45, 16),
      new THREE.MeshBasicMaterial({ color: 0x5c220c, side: THREE.DoubleSide })
    );
    craterRim.rotation.x = -Math.PI / 2;
    craterRim.position.y = 0.01;
    crater.add(craterRim);
    // Radial impact cracks + rock chips around crater
    const crackMat = new THREE.MeshBasicMaterial({ color: 0x260c04 });
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.25;
      const cr = new THREE.Mesh(BOX_GEO, crackMat);
      cr.scale.set(0.16, 0.05, 1.5 + (i % 2) * 0.6);
      cr.position.set(Math.cos(ang) * 2.1, 0.02, Math.sin(ang) * 2.1);
      cr.rotation.y = -ang + Math.PI / 2;
      crater.add(cr);
      const chip = new THREE.Mesh(BOX_GEO, i % 2 ? rockDark : rockMain);
      const cs = 0.35 + (i % 3) * 0.14;
      chip.scale.set(cs, cs * 0.7, cs);
      chip.position.set(Math.cos(ang + 0.3) * 2.25, cs * 0.35, Math.sin(ang + 0.3) * 2.25);
      chip.rotation.y = ang;
      crater.add(chip);
    }
    g.add(crater);
    st.craterGroup = crater;

    resetBoss(false);
  }

  function clearSkeletonScatter(sc) {
    if (!sc) return;
    for (const p of sc.pieces) {
      if (p.mesh && p.mesh.parent) p.mesh.parent.remove(p.mesh);
    }
    if (sc.isLocal) {
      const pm = M.playerMesh && M.playerMesh();
      if (pm) pm.visible = true;
    }
  }

  function unmount() {
    st.active = false;
    st.phase = 'idle';
    st.throwActive = false;
    st.getupActive = false;
    st.coreExposedT = 0;
    st.hackStunT = 0;
    if (st.coreRing) st.coreRing.visible = false;
    if (statusPill) statusPill.classList.add('hidden');
    st.gptAssist = false;
    st.creeperChargeT = 0;
    st.creeperReformT = 0;
    clearSkeletonScatter(st.skelScatter);
    st.skelScatter = null;
    for (const rs of st.remoteScatters) clearSkeletonScatter(rs);
    st.remoteScatters = [];
    const pm = M.playerMesh && M.playerMesh();
    if (pm) { pm.visible = true; pm.rotation.set(0, 0, 0); pm.position.y = 0; }
    hudEl.classList.add('hidden');
    actEl.classList.add('hidden');
    btnAttack.classList.add('hidden');
    bannerEl.classList.add('hidden');
    csEl.classList.add('hidden');
    csTitleEl.classList.remove('show');
    for (const p of st.platforms) {
      const idx = W.platforms.indexOf(p);
      if (idx >= 0) W.platforms.splice(idx, 1);
    }
    st.platforms = [];
    if (st.group && st.group.parent) st.group.parent.remove(st.group);
    st.group = null;
    st.pileGroup = null;
    st.bossGroup = null;
    st.cutsceneCrystal = null;
    st.cutsceneBeam = null;
    st.craterGroup = null;
    st.boulders = [];
    st.crumbleBits = [];
    st.blastFx = [];
    st.sootSmokes = [];
  }

  /* ------------------------------------------------------------------ */
  /* FIGHT LIFECYCLE & COMBAT ACTIONS                                    */
  /* ------------------------------------------------------------------ */
  function clearProjectiles() {
    if (!st.group) return;
    for (const b of st.boulders) if (b.mesh && b.mesh.parent) b.mesh.parent.remove(b.mesh);
    for (const c of st.crumbleBits) if (c.mesh && c.mesh.parent) c.mesh.parent.remove(c.mesh);
    for (const f of st.blastFx) if (f.mesh && f.mesh.parent) f.mesh.parent.remove(f.mesh);
    for (const s of st.sootSmokes) if (s.mesh && s.mesh.parent) s.mesh.parent.remove(s.mesh);
    st.boulders = [];
    st.crumbleBits = [];
    st.blastFx = [];
    st.sootSmokes = [];
    if (st.shockRing) st.shockRing.visible = false;
    if (st.shockPillar) st.shockPillar.visible = false;
  }

  function applySootVisuals() {
    if (!st.sootGroup) return;
    st.sootGroup.visible = st.sootLevel > 0;
    for (const p of st.sootPatches) {
      p.mesh.visible = st.sootLevel >= p.lvl;
    }
  }

  function addSootPatch() {
    st.sootLevel = Math.min(3, st.sootLevel + 1);
    applySootVisuals();
    // Spawn a few cartoon rising soot smoke puffs on Mota's chest
    if (!st.group) return;
    const smokeMat = new THREE.MeshBasicMaterial({ color: 0x26211e, transparent: true, opacity: 0.72 });
    for (let i = 0; i < 6; i++) {
      const sm = new THREE.Mesh(new THREE.SphereGeometry(0.35 + (i % 3) * 0.14, 7, 7), smokeMat.clone());
      sm.position.set(
        st.x + Math.sin(st.facing) * 1.9 + (Math.random() - 0.5) * 1.8,
        4.2 + Math.random() * 1.6,
        st.z + Math.cos(st.facing) * 1.9 + (Math.random() - 0.5) * 1.8
      );
      st.group.add(sm);
      st.sootSmokes.push({ mesh: sm, vy: 1.3 + Math.random() * 1.1, life: 1.6 + Math.random() * 0.8, maxLife: 2.2 });
    }
  }

  function resetBoss(send = false) {
    clearProjectiles();
    st.phase = 'idle';
    st.phaseT = 0;
    st.hp = BOSS_MAX_HP;
    st.playerMaxHp = maxPlayerHp();
    st.playerHp = st.playerMaxHp;
    st.playerHits = 0;
    st.playerHitIframes = 0;
    st.sootLevel = 0;
    applySootVisuals();
    st.x = BOSS_X;
    st.y = 0;
    st.z = BOSS_Z;
    st.atkType = null;
    st.atkCooldown = 1.6;
    st.gptAssist = false;
    st.throwActive = false;
    st.getupActive = false;
    st.coreExposedT = 0;
    st.hackStunT = 0;
    if (st.coreRing) st.coreRing.visible = false;
    if (statusPill) statusPill.classList.add('hidden');
    if (st.pileGroup) st.pileGroup.visible = true;
    if (st.cutsceneCrystal) st.cutsceneCrystal.visible = false;
    if (st.cutsceneBeam) st.cutsceneBeam.visible = false;
    if (st.craterGroup) st.craterGroup.visible = false;
    if (st.bossGroup) {
      st.bossGroup.visible = false;
      st.bossGroup.position.set(BOSS_X, 0, BOSS_Z);
    }
    csEl.classList.add('hidden');
    csTitleEl.classList.remove('show');
    btnGpt.classList.remove('on');
    btnGpt.textContent = '🤖 CALL GPT';
    refreshBars();
    if (send) broadcast({ act: 'reset' });
  }

  function finishCutscene() {
    if (st.phase !== 'cutscene') return;
    for (const item of st.assembleParts) {
      item.bp.mesh.position.copy(item.bp.home);
      item.bp.mesh.rotation.copy(item.bp.homeRot);
      item.bp.mesh.visible = true;
    }
    if (st.pileGroup) st.pileGroup.visible = false;
    if (st.cutsceneCrystal) st.cutsceneCrystal.visible = false;
    if (st.cutsceneBeam) st.cutsceneBeam.visible = false;
    if (st.bossGroup) {
      st.bossGroup.visible = true;
      st.bossGroup.position.set(st.x, st.y, st.z);
    }
    if (st.headOrb) st.headOrb.scale.setScalar(1);
    if (st.headHalo) st.headHalo.scale.setScalar(1);
    if (st.leftArm) st.leftArm.rotation.set(0, 0, 0);
    if (st.rightArm) st.rightArm.rotation.set(0, 0, 0);
    csEl.classList.add('hidden');
    csTitleEl.classList.remove('show');
    st.phase = 'fighting';
    st.phaseT = 0;
    st.atkCooldown = 1.6;
    showBanner('⚔️ ATTACK + your power! Hit the glowing core!', 4.5);
    try { M.AudioSys && M.AudioSys.sfx('boom'); } catch (e) {}
  }

  function startFight(send = true) {
    if (!st.active || st.phase !== 'idle') return;
    clearProjectiles();
    st.phase = 'cutscene';
    st.phaseT = 0;
    st.hp = BOSS_MAX_HP;
    st.playerMaxHp = maxPlayerHp();
    st.playerHp = st.playerMaxHp;
    st.playerHits = 0;
    st.playerHitIframes = 0;
    st.sootLevel = 0;
    applySootVisuals();
    st.x = BOSS_X;
    st.y = 0;
    st.z = BOSS_Z;
    st.facing = Math.atan2(G.x - st.x, G.z - st.z);
    st.atkType = null;
    st.atkCooldown = 1.8;
    st.gptAssist = false;
    st.throwActive = false;
    st.getupActive = false;
    st.coreExposedT = 0;
    st.hackStunT = 0;
    if (st.coreRing) st.coreRing.visible = false;
    if (statusPill) statusPill.classList.add('hidden');
    st.creeperChargeT = 0;
    st.creeperReformT = 0;
    if (st.craterGroup) st.craterGroup.visible = false;
    if (st.pileGroup) st.pileGroup.visible = true;
    if (st.cutsceneCrystal) {
      st.cutsceneCrystal.visible = true;
      st.cutsceneCrystal.position.set(BOSS_X, 2.2, BOSS_Z);
      st.cutsceneCrystal.scale.setScalar(0.3);
    }
    if (st.cutsceneBeam) st.cutsceneBeam.visible = true;
    if (st.bossGroup) {
      st.bossGroup.visible = false;
      st.bossGroup.position.set(BOSS_X, 0, BOSS_Z);
      st.bossGroup.rotation.y = st.facing;
      // Scatter all ~38 rock slabs outward for dramatic episode-style assembly around the crystal!
      st.assembleParts = st.bodyParts.map((bp, i) => {
        const ang = (i / st.bodyParts.length) * Math.PI * 2 + (i % 3) * 0.4;
        const r = 11 + (i % 5) * 3.0;
        const start = new THREE.Vector3(Math.cos(ang) * r, 0.6 + (i % 4) * 1.4, Math.sin(ang) * r);
        bp.mesh.position.copy(start);
        bp.mesh.visible = false;
        return { bp, start, delay: bp.wave * 0.72 + (i % 5) * 0.1 };
      });
    }
    csTitleEl.classList.remove('show');
    csEl.classList.remove('hidden');
    refreshBars();
    try { M.AudioSys && M.AudioSys.sfx('boom'); } catch (e) {}
    if (send) broadcast({ act: 'start' });
  }

  function exposeCore(dur = 4.5, send = true) {
    if (!st.active || st.phase !== 'fighting') return;
    st.coreExposedT = Math.max(st.coreExposedT, dur);
    if (st.coreRing) st.coreRing.visible = true;
    showBanner('🔶 GLOWING CORE EXPOSED! 2× DAMAGE!', 2.5);
    if (M.spawnBurst) M.spawnBurst(st.x, st.y + 5.65, st.z, 0xffae34, 24, 8);
    if (send) broadcast({ act: 'core_expose', dur });
  }

  function hackStunBoss(dur = 3.2, dmg = 26, attackerName = myName(), send = true) {
    if (!st.active || st.phase !== 'fighting') return;
    st.hackStunT = Math.max(st.hackStunT, dur);
    st.atkType = null;
    if (st.shockRing) st.shockRing.visible = false;
    if (st.shockPillar) st.shockPillar.visible = false;
    if (M.spawnBurst) M.spawnBurst(st.x, st.y + 5.5, st.z, 0x39ff5a, 30, 9);
    showBanner('💻 WITHER HACK! MONSTER FROZEN!', 2.4);
    if (send) broadcast({ act: 'hack_stun', dur, by: attackerName });
    if (dmg > 0) damageBoss(dmg, attackerName, send, { tag: '💻 HACK!', color: '#39ff5a', burstCol: 0x39ff5a });
  }

  function damageBoss(amt, attackerName = myName(), send = true, opts = {}) {
    if (!st.active || st.phase !== 'fighting') return;
    const isCore = st.coreExposedT > 0 && !opts.noCoreMult;
    const finalAmt = Math.round(amt * (isCore ? 2 : 1));
    st.hp = Math.max(0, st.hp - finalAmt);
    st.hitFlash = 0.24;
    refreshBars();
    const label = isCore
      ? `🔶 CORE 2×! -${finalAmt}`
      : (opts.tag ? `${opts.tag} -${finalAmt}` : `-${finalAmt} 🪨`);
    const col = isCore ? '#ffae34' : (opts.color || '#ffe45c');
    spawnDmgPop(st.x, st.y + 9.2, st.z, label, col, isCore || !!opts.crit);
    if (M.spawnBurst) M.spawnBurst(st.x, st.y + 5.5, st.z, isCore ? 0xffae34 : (opts.burstCol || 0xffc83d), isCore ? 26 : 16, isCore ? 9 : 7);
    try { M.AudioSys && M.AudioSys.sfx(isCore ? 'checkpoint' : 'hit'); } catch (e) {}
    if (send) broadcast({ act: 'dmg', amt: finalAmt, hp: st.hp, by: attackerName, tag: label, color: col, crit: isCore });
    if (st.hp <= 0) {
      triggerVictory(attackerName, send);
    }
  }

  function triggerVictory(winnerName, send = true) {
    if (st.phase === 'crumbling') return;
    clearProjectiles();
    st.phase = 'crumbling';
    st.phaseT = 0;
    st.gptAssist = false;
    btnGpt.classList.remove('on');
    btnGpt.textContent = '🤖 CALL GPT';
    if (st.bossGroup) st.bossGroup.visible = false;

    const rockMat = mat(0x9e3f19);
    const darkMat = mat(0x67240d);
    const crystalMat = new THREE.MeshBasicMaterial({ color: 0xffc824 });
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(i === 0 ? new THREE.OctahedronGeometry(1.1, 0) : BOX_GEO, i === 0 ? crystalMat : (i % 2 ? rockMat : darkMat));
      const sz = i === 0 ? 1.0 : (0.9 + (i % 4) * 0.55);
      m.scale.set(sz, sz * 0.85, sz);
      m.position.set(st.x + (Math.random() - 0.5) * 4.5, 2.0 + Math.random() * 6.5, st.z + (Math.random() - 0.5) * 4.5);
      st.group.add(m);
      const ang = (i / 24) * Math.PI * 2;
      st.crumbleBits.push({
        mesh: m,
        vx: Math.cos(ang) * (4 + Math.random() * 7),
        vy: 6 + Math.random() * 8,
        vz: Math.sin(ang) * (4 + Math.random() * 7)
      });
    }
    if (M.spawnBurst) M.spawnBurst(st.x, 5.5, st.z, 0xffe44d, 44, 12);
    try { M.AudioSys && M.AudioSys.sfx('checkpoint'); } catch (e) {}
    // co-op: only this device's own win is saved here (send=false means a friend finished it)
    if (send) {
      addCoins(50);
      try { const w = Number(JSON.parse(localStorage.getItem('msp_marsWins') || '0')) || 0; localStorage.setItem('msp_marsWins', JSON.stringify(w + 1)); } catch (e) {}
    }
    showBanner('🏆 MONSTER DEFEATED! +50 🪙', 4.0);
    M.toast && M.toast(`🏆 ${winnerName} defeated MONSTER! +50 coins!`);
    if (send) broadcast({ act: 'win', by: winnerName });
  }

  /* ------------------------------------------------------------------ */
  /* SKELETON FALL-APART & REASSEMBLE (CARTOON BONES!)                   */
  /* ------------------------------------------------------------------ */
  function spawnSkeletonScatter(x, y, z, reassemble, isLocal) {
    if (!st.group) return null;
    const boneLight = mat(0xd8d8d8);
    const boneDark  = mat(0xb4b4b4);
    const skullFront = mat(0xcccccc);
    // 6 detached cartoon skeleton parts: skull, ribcage, 2 arms, 2 legs
    const specs = [
      { homeY: 1.71, sx: 0.50, sy: 0.50, sz: 0.50, m: skullFront, vx:  0.8, vy: 6.2, vz:  1.4 },
      { homeY: 1.10, sx: 0.50, sy: 0.72, sz: 0.24, m: boneDark,   vx: -0.6, vy: 4.5, vz: -0.8 },
      { homeY: 1.10, sx: 0.14, sy: 0.72, sz: 0.14, m: boneLight,  vx: -3.6, vy: 5.8, vz:  1.8 },
      { homeY: 1.10, sx: 0.14, sy: 0.72, sz: 0.14, m: boneLight,  vx:  3.8, vy: 5.6, vz: -1.6 },
      { homeY: 0.37, sx: 0.14, sy: 0.74, sz: 0.14, m: boneLight,  vx: -2.4, vy: 4.4, vz: -2.9 },
      { homeY: 0.37, sx: 0.14, sy: 0.74, sz: 0.14, m: boneLight,  vx:  2.7, vy: 4.8, vz:  2.6 }
    ];
    const pieces = specs.map(sp => {
      const mesh = new THREE.Mesh(BOX_GEO, sp.m);
      mesh.scale.set(sp.sx, sp.sy, sp.sz);
      mesh.position.set(x, y + sp.homeY, z);
      st.group.add(mesh);
      return {
        mesh,
        homeY: sp.homeY,
        vx: sp.vx + (Math.random() - 0.5) * 1.4,
        vy: sp.vy + Math.random() * 1.2,
        vz: sp.vz + (Math.random() - 0.5) * 1.4,
        rx: (Math.random() - 0.5) * 9,
        rz: (Math.random() - 0.5) * 9,
        restPos: null
      };
    });
    if (isLocal) {
      const pm = M.playerMesh && M.playerMesh();
      if (pm) pm.visible = false;
    }
    if (M.spawnBurst) M.spawnBurst(x, y + 1.1, z, 0xe8e8e8, 16, 6);
    try { M.AudioSys && M.AudioSys.sfx('hit'); } catch (e) {}
    return { t: 0, scatterDur: 1.55, reassembleDur: 0.55, reassemble, isLocal, groundY: Math.max(0, y), pieces };
  }

  function triggerLocalSkeletonScatter(x, y, z, reassemble = true, send = true) {
    clearSkeletonScatter(st.skelScatter);
    st.skelScatter = spawnSkeletonScatter(x, y, z, reassemble, true);
    if (send) broadcast({ act: 'skel_scatter', x, y, z, reassemble });
  }

  function updateScatter(sc, dt, targetX, targetY, targetZ) {
    sc.t += dt;
    if (!sc.reassemble || sc.t < sc.scatterDur) {
      for (const p of sc.pieces) {
        p.vy -= 17 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        const floor = sc.groundY + 0.14;
        if (p.mesh.position.y <= floor) {
          p.mesh.position.y = floor;
          p.vy = Math.abs(p.vy) * 0.35;
          if (p.vy < 0.8) p.vy = 0;
          p.vx *= 0.82;
          p.vz *= 0.82;
          p.rx *= 0.8;
          p.rz *= 0.8;
        }
        p.mesh.rotation.x += p.rx * dt;
        p.mesh.rotation.z += p.rz * dt;
      }
      return sc.t >= (sc.reassemble ? 99 : 3.2);
    }
    // Reassemble phase: zip bones back together!
    const u = Math.min(1, (sc.t - sc.scatterDur) / sc.reassembleDur);
    const ease = u * u * (3 - 2 * u);
    for (const p of sc.pieces) {
      if (!p.restPos) p.restPos = p.mesh.position.clone();
      p.mesh.position.set(
        p.restPos.x + (targetX - p.restPos.x) * ease,
        p.restPos.y + (targetY + p.homeY - p.restPos.y) * ease,
        p.restPos.z + (targetZ - p.restPos.z) * ease
      );
      p.mesh.rotation.x *= (1 - ease);
      p.mesh.rotation.z *= (1 - ease);
    }
    if (u >= 1) {
      clearSkeletonScatter(sc);
      if (sc.isLocal) showBanner('🦴 Skeleton reassembled!', 1.5);
      return true;
    }
    return false;
  }

  /* ------------------------------------------------------------------ */
  /* CREEPER CARTOON EXPLOSION + SOOT PATCH ON MOTA                      */
  /* ------------------------------------------------------------------ */
  function spawnCartoonBlast(x, y, z) {
    if (!st.group) return;
    const outer = new THREE.Mesh(
      new THREE.SphereGeometry(1.0, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0xff9d1a, transparent: true, opacity: 0.92 })
    );
    outer.position.set(x, y, z);
    st.group.add(outer);
    const inner = new THREE.Mesh(
      new THREE.SphereGeometry(0.65, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff3a1, transparent: true, opacity: 0.96 })
    );
    inner.position.set(x, y, z);
    st.group.add(inner);
    st.blastFx.push({ mesh: outer, t: 0, dur: 0.55, maxScale: 6.2 });
    st.blastFx.push({ mesh: inner, t: 0, dur: 0.42, maxScale: 4.4 });
    if (M.spawnBurst) {
      M.spawnBurst(x, y, z, 0xffaa22, 34, 11);
      M.spawnBurst(x, y, z, 0x26211e, 18, 8);
    }
  }

  function creeperExplode(send = true) {
    if (!st.active || st.phase !== 'fighting' || myChar() !== 'Creeper') return;
    if (st.creeperCd > 0 || st.creeperChargeT > 0 || st.creeperReformT > 0) return;
    const dist = Math.hypot(G.x - st.x, G.z - st.z);
    if (dist > 18) {
      M.toast && M.toast('Move closer to MONSTER to explode!');
      return;
    }
    st.creeperCd = 4.2;
    st.creeperChargeT = 0.35;
    G.facing = Math.atan2(st.x - G.x, st.z - G.z);
    showBanner('💥 Tsssss... KABOOM!', 1.2);
    try { M.AudioSys && M.AudioSys.sfx('hit'); } catch (e) {}
    st._creeperSend = send;
  }

  function executeCreeperBlast() {
    const bx = (G.x + st.x) * 0.5;
    const by = 2.6;
    const bz = (G.z + st.z) * 0.5;
    spawnCartoonBlast(bx, by, bz);
    G.shake = 0.78;
    try { M.AudioSys && M.AudioSys.sfx('boom'); } catch (e) {}

    // Mota is STRONG: only small damage + small blackened dirty soot patch!
    const isCore = st.coreExposedT > 0;
    const dmg = isCore ? 24 : 12;
    st.hp = Math.max(0, st.hp - dmg);
    st.hitFlash = 0.22;
    addSootPatch();
    refreshBars();
    spawnDmgPop(st.x, st.y + 8.8, st.z, (isCore ? '🔶 CORE 2×! -' : '-') + dmg + ' (just dirty!)', isCore ? '#ffae34' : '#a6ff5c', isCore);
    showBanner('💥 KABOOM! MONSTER is so strong — only got a little dirty! (-' + dmg + ')', 3.2);

    // Creeper temporarily poofs & reforms safely nearby (NO Wasted!)
    const pm = M.playerMesh && M.playerMesh();
    if (pm) pm.visible = false;
    st.creeperReformT = 0.95;
    const away = Math.atan2(G.x - st.x, G.z - st.z);
    G.x = st.x + Math.sin(away) * 8.5;
    G.z = st.z + Math.cos(away) * 8.5;
    G.y = 0.2;
    G.vx = 0; G.vy = 0; G.vz = 0;

    if (st._creeperSend) {
      broadcast({ act: 'creeper_boom', x: bx, y: by, z: bz, hp: st.hp, amt: dmg, by: myName() });
    }
    if (st.hp <= 0) triggerVictory(myName(), st._creeperSend);
  }

  /* ------------------------------------------------------------------ */
  /* DAMAGE PLAYER, 2-HIT WASTED, FULL-FORCE MOUNTAIN THROW              */
  /* ------------------------------------------------------------------ */
  function damagePlayer(amt, knockX = 0, knockY = 4, knockZ = 0) {
    if (st.phase !== 'fighting' || st.throwActive || st.getupActive) return;
    if (st.playerHitIframes > 0 || st.creeperReformT > 0) return;
    if ((window.__mspAfk && window.__mspAfk.active) || (window.__mspImmortal && window.__mspImmortal.active)) return; // AFK / Immortal safe
    if (G.y < -1.5) return; // safe underground in bunker

    st.playerHitIframes = 0.85;
    const ch = myChar();

    // Every character EXCEPT Herobrine & Wither Skeleton gets WASTED after 2 hits from Mota!
    if (!isDurableHero(ch)) {
      st.playerHits++;
      refreshBars();
      G.shake = 0.52;
      spawnDmgPop(G.x, G.y + 2.2, G.z, `HIT ${st.playerHits}/2 💥`, '#ff5b6e');
      if (ch === 'Skeleton') {
        const willWaste = st.playerHits >= 2;
        triggerLocalSkeletonScatter(G.x, G.y, G.z, !willWaste, true);
        if (!willWaste) showBanner('💀 SKELETON FELL APART! Reassembling...', 2.1);
      }
      if (st.playerHits >= 2) {
        st.playerHits = 0;
        st.playerHp = maxPlayerHp(ch);
        refreshBars();
        if (M.triggerWasted) {
          M.triggerWasted('hit');
          const wr = document.getElementById('wastedReason');
          if (wr) wr.textContent = 'Crushed by MONSTER!';
        }
        return;
      }
      G.vx = knockX;
      G.vy = Math.max(G.vy, knockY);
      G.vz = knockZ;
      try { M.AudioSys && M.AudioSys.sfx('hit'); } catch (e) {}
      if (ch !== 'Skeleton') showBanner('⚠️ MONSTER HIT YOU! (1 more hit = WASTED!)', 2.0);
      return;
    }

    // Wither Skeleton & Herobrine: endure more (0.75x damage, 150 HP) and NEVER get Wasted — hurled into Mars Mountains!
    const scaled = Math.max(8, Math.round(amt * 0.75));
    const nextHp = st.playerHp - scaled;
    if (nextHp <= LOW_HP_THROW) {
      st.playerHp = Math.max(12, nextHp);
      refreshBars();
      triggerMountainThrow();
      return;
    }
    st.playerHp = nextHp;
    refreshBars();
    G.vx = knockX;
    G.vy = Math.max(G.vy, knockY);
    G.vz = knockZ;
    G.shake = 0.35;
    spawnDmgPop(G.x, G.y + 2.2, G.z, '-' + scaled + ' ❤️', '#ff5b6e');
    try { M.AudioSys && M.AudioSys.sfx('hit'); } catch (e) {}
  }

  function triggerMountainThrow() {
    st.phase = 'grabThrow';
    st.phaseT = 0;
    st.throwActive = true;
    st.throwT = 0;
    st.throwStart = { x: G.x, y: G.y, z: G.z };
    st.throwEnd = { x: MTN_X, y: MTN_Y, z: MTN_Z };
    showBanner('🪨 MONSTER GRABBED YOU!', 1.2);
    try { M.AudioSys && M.AudioSys.sfx('boom'); } catch (e) {}
  }

  function playerAttackBoss() {
    if (!st.active || st.phase !== 'fighting' || st.playerAtkCd > 0 || st.getupActive) return;
    const dist = Math.hypot(G.x - st.x, G.z - st.z);
    if (dist > 26) {
      M.toast && M.toast('Move closer to attack MONSTER!');
      return;
    }
    st.playerAtkCd = 0.6;
    G.facing = Math.atan2(st.x - G.x, st.z - G.z);
    const ch = myChar();
    let dmg = 14, opts = {};
    if (ch === 'Zombie Pigman') {
      dmg = 24;
      opts = { tag: '🗡️ GOLD SLASH!', color: '#ffd84d', burstCol: 0xffd84d, crit: true };
    } else if (ch === 'Wither Skeleton' || ch === 'Herobrine') {
      dmg = 22;
      opts = { tag: ch === 'Herobrine' ? '⚡ STRIKE!' : '🖤 STRIKE!', color: '#ffe45c' };
    } else if (ch === 'Zombie') {
      dmg = 16;
    }
    if (dist > 6.5 && marsBot && marsBot.playerThrowRock) {
      marsBot.playerThrowRock();
    }
    damageBoss(dmg, myName(), true, opts);
  }

  function toggleGptAssist(forceOn = null, send = true) {
    st.gptAssist = forceOn !== null ? !!forceOn : !st.gptAssist;
    st.gptTimer = 0.4;
    btnGpt.classList.toggle('on', st.gptAssist);
    btnGpt.textContent = st.gptAssist ? '🤖 GPT HELPING!' : '🤖 CALL GPT';
    if (st.gptAssist) {
      if (marsBot && marsBot.say) marsBot.say('Beep-boop! 🪨', 2.2);
      M.toast && M.toast('🤖 Mars Bot (GPT) joined the fight!');
    }
    if (send) broadcast({ act: 'gpt', on: st.gptAssist });
  }

  /* ------------------------------------------------------------------ */
  /* BUTTONS & CO-OP PACKET HANDLER                                      */
  /* ------------------------------------------------------------------ */
  btnFight.onclick = (e) => { e.stopPropagation(); startFight(true); };
  btnAttack.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); playerAttackBoss(); };
  btnAttack.onclick = (e) => { e.stopPropagation(); playerAttackBoss(); };
  window.addEventListener('keydown', (e) => {
    if (!st.active || st.phase !== 'fighting' || G.state !== 'playing') return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.code === 'KeyF') playerAttackBoss();
  });
  btnExplode.onclick = (e) => { e.stopPropagation(); creeperExplode(true); };
  btnGpt.onclick = (e) => { e.stopPropagation(); toggleGptAssist(null, true); };
  csEl.onclick = () => finishCutscene();
  csSkipBtn.onclick = (e) => { e.stopPropagation(); finishCutscene(); };

  if (Coop && Coop.onPacketType) {
    Coop.onPacketType('mars_boss', (m) => {
      if (!st.active || !m) return;
      if (Coop.sameArena && m.id) { const r = Coop.remotes && Coop.remotes.get(m.id); if (r && !Coop.sameArena(r)) return; }
      if (m.act === 'start') {
        if (st.phase === 'idle') startFight(false);
      } else if (m.act === 'dmg') {
        if (st.phase === 'fighting') {
          st.hp = Math.max(0, Math.min(st.hp, Number(m.hp)));
          st.hitFlash = 0.24;
          refreshBars();
          spawnDmgPop(st.x, st.y + 9.2, st.z, m.tag || ('-' + (m.amt || 14) + ' 🪨'), m.color || '#ffe45c', !!m.crit);
          if (st.hp <= 0) triggerVictory(m.by || 'Partner', false);
        }
      } else if (m.act === 'core_expose') {
        if (st.phase === 'fighting') exposeCore(Number(m.dur) || 4.5, false);
      } else if (m.act === 'hack_stun') {
        if (st.phase === 'fighting') hackStunBoss(Number(m.dur) || 3.2, 0, m.by || 'Wither', false);
      } else if (m.act === 'creeper_boom') {
        if (st.phase === 'fighting') {
          spawnCartoonBlast(Number(m.x) || st.x, Number(m.y) || 2.6, Number(m.z) || st.z);
          addSootPatch();
          st.hp = Math.max(0, Math.min(st.hp, Number(m.hp)));
          refreshBars();
          showBanner(`💥 ${m.by || 'Creeper'} exploded! MONSTER only got a little dirty!`, 2.6);
          if (st.hp <= 0) triggerVictory(m.by || 'Creeper', false);
        }
      } else if (m.act === 'skel_scatter') {
        const rs = spawnSkeletonScatter(Number(m.x) || st.x, Number(m.y) || 0, Number(m.z) || st.z, !!m.reassemble, false);
        if (rs) st.remoteScatters.push(rs);
      } else if (m.act === 'throw_slam') {
        if (st.craterGroup) st.craterGroup.visible = true;
        if (M.spawnBurst) M.spawnBurst(MTN_X, MTN_Y + 0.4, MTN_Z, 0xd86b2c, 28, 9);
        showBanner(`💥 ${m.who || 'Partner'} was SLAMMED into the Mars Mountains!`, 3.0);
      } else if (m.act === 'gpt') {
        if (st.phase === 'fighting') toggleGptAssist(!!m.on, false);
      } else if (m.act === 'win') {
        if (st.phase === 'fighting') triggerVictory(m.by || 'Partner', false);
      } else if (m.act === 'reset') {
        resetBoss(false);
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* PER-FRAME UPDATE                                                    */
  /* ------------------------------------------------------------------ */
  function pickTarget() {
    const candidates = [];
    if (G.y >= -1.2) {
      const d = Math.hypot(G.x - st.x, G.z - st.z);
      if (d < 32) candidates.push({ id: 'local', x: G.x, y: G.y, z: G.z, d });
    }
    if (Coop && Coop.remotes) {
      for (const r of Coop.remotes.values()) {
        if (r && r.root && r.root.position.y >= -1.2) {
          const d = Math.hypot(r.root.position.x - st.x, r.root.position.z - st.z);
          if (d < 32) candidates.push({ id: r.id, x: r.root.position.x, y: r.root.position.y, z: r.root.position.z, d });
        }
      }
    }
    candidates.sort((a, b) => a.d - b.d);
    return candidates[0] || null;
  }

  function updateFx(dt) {
    // Cartoon explosion spheres
    for (let i = st.blastFx.length - 1; i >= 0; i--) {
      const f = st.blastFx[i];
      f.t += dt;
      const p = Math.min(1, f.t / f.dur);
      const sc = 0.5 + f.maxScale * (1 - Math.pow(1 - p, 2));
      f.mesh.scale.setScalar(sc);
      f.mesh.material.opacity = Math.max(0, (1 - p) * 0.92);
      if (p >= 1) {
        if (f.mesh.parent) f.mesh.parent.remove(f.mesh);
        st.blastFx.splice(i, 1);
      }
    }
    // Rising soot smoke puffs
    for (let i = st.sootSmokes.length - 1; i >= 0; i--) {
      const s = st.sootSmokes[i];
      s.life -= dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.scale.multiplyScalar(1 + dt * 0.5);
      s.mesh.material.opacity = Math.max(0, (s.life / s.maxLife) * 0.7);
      if (s.life <= 0) {
        if (s.mesh.parent) s.mesh.parent.remove(s.mesh);
        st.sootSmokes.splice(i, 1);
      }
    }
    // Skeleton scatter animations
    if (st.skelScatter) {
      if (st.skelScatter.isLocal) {
        const pm = M.playerMesh && M.playerMesh();
        if (pm) pm.visible = false;
      }
      const done = updateScatter(st.skelScatter, dt, G.x, G.y, G.z);
      if (done) st.skelScatter = null;
    }
    for (let i = st.remoteScatters.length - 1; i >= 0; i--) {
      const rs = st.remoteScatters[i];
      const done = updateScatter(rs, dt, rs.pieces[0]?.mesh.position.x || st.x, rs.groundY, rs.pieces[0]?.mesh.position.z || st.z);
      if (done) st.remoteScatters.splice(i, 1);
    }
  }


  /* ------------------------------------------------------------------ */
  /* CHARACTER ABILITIES vs MARS ROCK MONSTER                            */
  /* ------------------------------------------------------------------ */
  const abPrev = {
    explode: null,
    lastHackMs: 0,
    sizeMode: 0,
    wasOnGround: true,
    prevX: 0,
    prevZ: 0,
    hasPrev: false,
    lastSlamMs: 0,
    lastTpMs: 0,
    lastSuperMs: 0,
    lastBottleMs: 0
  };

  function checkPlayerAbilities() {
    if (st.phase !== 'fighting' || st.getupActive) return;
    const ch = myChar();
    const nowMs = performance.now();
    const dist = Math.hypot(G.x - st.x, G.z - st.z);

    // 1. Ghast FIREBALL & Skeleton ARROW from W.projectiles
    for (const pr of (W.projectiles || [])) {
      if (!pr || !pr.mesh || st.seenProj.has(pr)) continue;
      const p = pr.mesh.position;
      if (Math.hypot(p.x - st.x, p.z - st.z) < 5.6 && p.y > -0.5 && p.y < 10.5) {
        st.seenProj.add(pr);
        pr.life = 0;
        if (pr.kind === 'fire') {
          damageBoss(22, myName(), true, { tag: '🔥 FIREBALL!', color: '#ff7b29', burstCol: 0xff6611 });
        } else {
          damageBoss(18, myName(), true, { tag: '🏹 ARROW!', color: '#8ef8ff', burstCol: 0x8ef8ff });
        }
      }
    }
    for (const s of (ctx && ctx.arrows ? ctx.arrows : [])) {
      if (!s || !s.mesh || s.mine === false || st.seenProj.has(s)) continue;
      const p = s.mesh.position;
      if (Math.hypot(p.x - st.x, p.z - st.z) < 5.6 && p.y > -0.5 && p.y < 10.5) {
        st.seenProj.add(s);
        s.life = 0;
        damageBoss(18, myName(), true, { tag: '🏹 ARROW!', color: '#8ef8ff', burstCol: 0x8ef8ff });
      }
    }

    // 2. Creeper EXPLODE via normal game.js ability (in addition to the EXPLODE button!)
    if (G.explode && G.explode !== abPrev.explode) {
      abPrev.explode = G.explode;
      if (dist < 18) {
        const bx = (G.x + st.x) * 0.5, bz = (G.z + st.z) * 0.5;
        spawnCartoonBlast(bx, 2.6, bz);
        addSootPatch();
        const isCore = st.coreExposedT > 0;
        const dmg = isCore ? 24 : 12;
        st.hp = Math.max(0, st.hp - dmg);
        st.hitFlash = 0.22;
        refreshBars();
        spawnDmgPop(st.x, st.y + 8.8, st.z, (isCore ? '🔶 CORE 2×! -' : '-') + dmg + ' (just dirty!)', isCore ? '#ffae34' : '#a6ff5c', isCore);
        showBanner('💥 KABOOM! MONSTER only got a little dirty! (-' + dmg + ')', 2.8);
        broadcast({ act: 'creeper_boom', x: bx, y: 2.6, z: bz, hp: st.hp, amt: dmg, by: myName() });
        if (st.hp <= 0) triggerVictory(myName(), true);
      }
    }
    if (!G.explode) abPrev.explode = null;

    // 3. Wither Skeleton (or Herobrine) HACK -> freezes/stuns Mota + deals damage!
    if (G.hackTimer > 5.3 && nowMs - abPrev.lastHackMs > 2800 && dist < 28) {
      abPrev.lastHackMs = nowMs;
      hackStunBoss(3.2, 26, myName(), true);
    }

    // 4. Slime (or Herobrine) SIZE -> BIG slam when growing BIG or landing while BIG near boss!
    const sz = G.sizeMode || 0;
    if (sz === 1 && abPrev.sizeMode !== 1 && dist < 16 && nowMs - abPrev.lastSlamMs > 1200) {
      abPrev.lastSlamMs = nowMs;
      G.shake = 0.45;
      damageBoss(24, myName(), true, { tag: '🟢 BIG SLAM!', color: '#74ff58', burstCol: 0x55ee44 });
    } else if (sz === 1 && !abPrev.wasOnGround && G.onGround && dist < 15 && nowMs - abPrev.lastSlamMs > 1200) {
      abPrev.lastSlamMs = nowMs;
      G.shake = 0.45;
      damageBoss(24, myName(), true, { tag: '🟢 BIG SLAM!', color: '#74ff58', burstCol: 0x55ee44 });
    }
    abPrev.sizeMode = sz;
    abPrev.wasOnGround = !!G.onGround;

    // 5. Enderman (or Herobrine) TELEPORT -> teleport-strike when jumping near/behind boss!
    if (abPrev.hasPrev && (ch === 'Enderman' || ch === 'Herobrine')) {
      const jumpD = Math.hypot(G.x - abPrev.prevX, G.z - abPrev.prevZ);
      if (jumpD > 3.5 && dist < 16 && nowMs - abPrev.lastTpMs > 1200) {
        abPrev.lastTpMs = nowMs;
        const toPx = G.x - st.x, toPz = G.z - st.z;
        const dot = toPx * Math.sin(st.facing) + toPz * Math.cos(st.facing);
        const behind = dot < 0;
        damageBoss(behind ? 28 : 24, myName(), true, {
          tag: behind ? '🟣 BACKSTAB TP!' : '🟣 TP STRIKE!',
          color: '#e08cff',
          burstCol: 0xd85aff,
          crit: behind
        });
      }
    }
    abPrev.prevX = G.x;
    abPrev.prevZ = G.z;
    abPrev.hasPrev = true;

    // 6. Herobrine Super Jump / Lightning near boss
    if (ch === 'Herobrine' && G.vy > 19 && dist < 16 && nowMs - abPrev.lastSuperMs > 2000) {
      abPrev.lastSuperMs = nowMs;
      damageBoss(26, myName(), true, { tag: '⚡ LIGHTNING!', color: '#ffffff', burstCol: 0xfff3a0 });
    }

    // 7. Zombie Bottle Flip hit near boss
    if (M.Flip && M.Flip.active && M.Flip.t > 0.25 && dist < 16 && nowMs - abPrev.lastBottleMs > 2200) {
      abPrev.lastBottleMs = nowMs;
      damageBoss(18, myName(), true, { tag: '🍾 BOTTLE HIT!', color: '#7ee6ff', burstCol: 0x55ddff });
    }
  }

  function update(dt) {
    if (!st.active || G.state !== 'playing') {
      hudEl.classList.add('hidden');
      actEl.classList.add('hidden');
      bannerEl.classList.add('hidden');
      if (st.phase === 'cutscene') csEl.classList.add('hidden');
      // Still animate falling bones during Wasted screen!
      if (st.active && st.skelScatter) {
        const done = updateScatter(st.skelScatter, dt, G.x, G.y, G.z);
        if (done) st.skelScatter = null;
      }
      return;
    }

    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) bannerEl.classList.add('hidden');
    }
    if (st.playerAtkCd > 0) st.playerAtkCd = Math.max(0, st.playerAtkCd - dt);
    if (st.creeperCd > 0) st.creeperCd = Math.max(0, st.creeperCd - dt);
    if (st.playerHitIframes > 0) st.playerHitIframes = Math.max(0, st.playerHitIframes - dt);

    // Creeper fuse charge -> execute blast
    if (st.creeperChargeT > 0) {
      st.creeperChargeT -= dt;
      const pm = M.playerMesh && M.playerMesh();
      if (pm) {
        const swell = 1 + Math.sin(st.creeperChargeT * 45) * 0.14;
        pm.scale.setScalar((pm.userData.gameplayScale || 1) * swell);
      }
      if (st.creeperChargeT <= 0) {
        if (pm) pm.scale.setScalar(pm.userData.gameplayScale || 1);
        executeCreeperBlast();
      }
    }
    // Creeper reform nearby
    if (st.creeperReformT > 0) {
      st.creeperReformT -= dt;
      if (st.creeperReformT <= 0) {
        const pm = M.playerMesh && M.playerMesh();
        if (pm) pm.visible = true;
        if (M.spawnBurst) M.spawnBurst(G.x, G.y + 1.0, G.z, 0x55dd55, 16, 5);
      }
    }

    updateFx(dt);

    const nowSec = performance.now() / 1000;
    const isTouch = !document.getElementById('touch')?.classList.contains('hidden');
    const distToBoss = Math.hypot(G.x - st.x, G.z - st.z);
    const inFightZone = G.y >= -1.2 && distToBoss < 46;

    // UI visibility
    const inCutscene = st.phase === 'cutscene';
    actEl.classList.toggle('hidden', inCutscene);
    actEl.classList.toggle('in-touch', isTouch);
    btnFight.classList.toggle('hidden', st.phase !== 'idle' || G.y < -1.2);
    btnAttack.classList.toggle('hidden', st.phase !== 'fighting' || !inFightZone || st.getupActive);
    btnExplode.classList.toggle('hidden', st.phase !== 'fighting' || !inFightZone || myChar() !== 'Creeper' || st.getupActive);
    btnGpt.classList.toggle('hidden', st.phase !== 'fighting' || !canCallGpt());

    const showHud = (st.phase === 'fighting' || st.phase === 'grabThrow') && G.y >= -1.2 && distToBoss < 50;
    hudEl.classList.toggle('hidden', !showHud);
    playerBarWrap.classList.toggle('hidden', !inFightZone);

    // ---- STUNNED & SLOW STRUGGLE GET-UP ON MARS MOUNTAIN (~3.2s) ----
    if (st.getupActive) {
      st.getupT += dt;
      G.x = st.getupPos.x;
      G.y = st.getupPos.y;
      G.z = st.getupPos.z;
      G.vx = 0; G.vy = 0; G.vz = 0;
      G.joyX = 0; G.joyY = 0;
      const pm = M.playerMesh && M.playerMesh();
      if (pm) {
        const parts = pm.userData && pm.userData.parts;
        if (st.getupT < 1.1) {
          // Sprawled face-down on the crater, stunned & trembling (like Wither 00:01:30!)
          pm.rotation.x = Math.PI * 0.48;
          pm.rotation.z = Math.sin(st.getupT * 18) * 0.06;
          pm.position.y = -0.32;
          if (parts && parts.arms && parts.arms.length >= 2) {
            parts.arms[0].rotation.x = -1.2;
            parts.arms[1].rotation.x = -1.0;
          }
        } else {
          // Slowly struggling to push up off the Mars rock, wobbling heavily!
          const u = Math.min(1, (st.getupT - 1.1) / (st.getupDur - 1.1));
          const ease = u * u * (3 - 2 * u);
          const wobble = Math.sin(st.getupT * 15) * (1 - ease) * 0.28;
          pm.rotation.x = Math.PI * 0.48 * (1 - ease);
          pm.rotation.z = wobble;
          pm.position.y = -0.32 * (1 - ease);
          if (parts && parts.arms && parts.arms.length >= 2) {
            parts.arms[0].rotation.x = -1.2 * (1 - ease) + Math.sin(st.getupT * 12) * 0.25 * (1 - ease);
            parts.arms[1].rotation.x = -1.0 * (1 - ease) - Math.sin(st.getupT * 12) * 0.25 * (1 - ease);
          }
        }
        if (M.renderer) M.renderer.render(scene, camera);
      }
      if (st.getupT >= st.getupDur) {
        st.getupActive = false;
        if (pm) { pm.rotation.set(0, 0, 0); pm.position.y = 0; }
        st.playerHp = maxPlayerHp();
        refreshBars();
      }
    }

    // ---- IDLE PULSE ON ROCK PILE ----
    if (st.phase === 'idle') {
      if (st.pileGroup) {
        const crys = st.pileGroup.children[st.pileGroup.children.length - 2];
        if (crys) {
          crys.rotation.y += dt * 1.9;
          crys.position.y = 2.65 + Math.sin(nowSec * 3.0) * 0.14;
        }
      }
      return;
    }

    // ---- EPISODE-STYLE OPENING CUTSCENE (7.0s, skippable) ----
    if (st.phase === 'cutscene') {
      st.phaseT += dt;
      const t = st.phaseT;
      G.vx = 0; G.vy = 0; G.vz = 0; G.joyX = 0; G.joyY = 0;

      // Phase 1 (0–2.0s): Glowing orange-yellow diamond crystal 🔶 rises out of the rock pile!
      if (t < 2.0) {
        const p = t / 2.0;
        const ease = 1 - Math.pow(1 - p, 3);
        if (st.pileGroup) {
          st.pileGroup.position.x = BOSS_X + Math.sin(t * 42) * 0.18 * p;
          st.pileGroup.position.z = BOSS_Z + Math.cos(t * 37) * 0.18 * p;
        }
        if (st.cutsceneCrystal) {
          st.cutsceneCrystal.visible = true;
          st.cutsceneCrystal.position.set(BOSS_X, 2.2 + ease * 3.6, BOSS_Z);
          st.cutsceneCrystal.scale.setScalar(0.35 + ease * 0.85);
          st.cutsceneCrystal.rotation.y += dt * 3.5;
        }
        if (st.cutsceneBeam) {
          st.cutsceneBeam.visible = true;
          st.cutsceneBeam.material.opacity = 0.15 + 0.35 * Math.sin(p * Math.PI);
        }
        const ang = st.facing + 0.45 + p * 0.7;
        camera.position.set(BOSS_X + Math.sin(ang) * 12.5, 3.8 + p * 1.4, BOSS_Z + Math.cos(ang) * 12.5);
        camera.lookAt(BOSS_X, 4.6, BOSS_Z);
      }
      // Phase 2 (2.0–5.2s): Mars rocks fly in from all around and assemble around the crystal into MOTA!
      else if (t < 5.2) {
        const p = (t - 2.0) / 3.2;
        if (st.pileGroup) st.pileGroup.visible = false;
        if (st.bossGroup) st.bossGroup.visible = true;
        if (st.cutsceneCrystal) {
          st.cutsceneCrystal.visible = p < 0.75;
          st.cutsceneCrystal.rotation.y += dt * 5.0;
          st.cutsceneCrystal.position.set(BOSS_X, 5.7, BOSS_Z);
        }
        if (st.cutsceneBeam) st.cutsceneBeam.visible = p < 0.6;
        for (const item of st.assembleParts) {
          const localP = Math.max(0, Math.min(1, (t - 2.0 - item.delay * 0.7) / 1.15));
          if (localP > 0) {
            item.bp.mesh.visible = true;
            const e = 1 - Math.pow(1 - localP, 3);
            item.bp.mesh.position.lerpVectors(item.start, item.bp.home, e);
            item.bp.mesh.rotation.set(
              item.bp.homeRot.x + (1 - e) * 2.4,
              item.bp.homeRot.y + (1 - e) * 3.8,
              item.bp.homeRot.z
            );
          }
        }
        const headP = Math.max(0, Math.min(1, (p - 0.55) / 0.45));
        if (st.headOrb) st.headOrb.scale.setScalar(0.05 + 0.95 * headP);
        if (st.headHalo) st.headHalo.scale.setScalar(0.05 + 0.95 * headP);
        if (p > 0.35) csTitleEl.classList.add('show');

        const ang = st.facing + 1.15 - p * 1.45;
        const rad = 13.5 + p * 8.5;
        camera.position.set(BOSS_X + Math.sin(ang) * rad, 4.5 + p * 3.6, BOSS_Z + Math.cos(ang) * rad);
        camera.lookAt(BOSS_X, 5.5, BOSS_Z);
      }
      // Phase 3 (5.2–7.0s): MOTA raises both colossal fists and ROARS with a golden shockwave slam!
      else {
        const p = Math.min(1, (t - 5.2) / 1.8);
        if (st.cutsceneCrystal) st.cutsceneCrystal.visible = false;
        if (st.cutsceneBeam) st.cutsceneBeam.visible = false;
        for (const item of st.assembleParts) {
          item.bp.mesh.visible = true;
          item.bp.mesh.position.copy(item.bp.home);
          item.bp.mesh.rotation.copy(item.bp.homeRot);
        }
        if (st.headOrb) st.headOrb.scale.setScalar(1 + Math.sin(p * Math.PI * 3) * 0.08);
        if (p < 0.48) {
          const lift = p / 0.48;
          if (st.leftArm) st.leftArm.rotation.x = -2.2 * lift;
          if (st.rightArm) st.rightArm.rotation.x = -2.2 * lift;
        } else {
          const slam = (p - 0.48) / 0.52;
          const armX = -2.2 + Math.min(1, slam * 2.4) * 2.8;
          if (st.leftArm) st.leftArm.rotation.x = armX;
          if (st.rightArm) st.rightArm.rotation.x = armX;
          if (st.shockRing) {
            st.shockRing.visible = true;
            st.shockRing.position.set(BOSS_X, 0.16, BOSS_Z);
            st.shockRing.scale.setScalar(1 + slam * 9);
            st.shockRing.material.opacity = Math.max(0, 0.85 * (1 - slam));
          }
          if (slam < 0.15) G.shake = 0.55;
        }
        const ang = st.facing - 0.3 + p * 0.3;
        const shakeX = (Math.random() - 0.5) * (p > 0.48 && p < 0.72 ? 0.45 : 0);
        camera.position.set(BOSS_X + Math.sin(ang) * 21.5 + shakeX, 7.6 - p * 0.8, BOSS_Z + Math.cos(ang) * 21.5);
        camera.lookAt(BOSS_X, 5.6, BOSS_Z);
      }

      if (M.renderer) M.renderer.render(scene, camera);
      if (t >= CUTSCENE_DUR) finishCutscene();
      return;
    }

    // ---- CRUMBLING (Victory, 4.5s) ----
    if (st.phase === 'crumbling') {
      st.phaseT += dt;
      for (const c of st.crumbleBits) {
        c.vy -= 15 * dt;
        c.mesh.position.x += c.vx * dt;
        c.mesh.position.y = Math.max(0.45, c.mesh.position.y + c.vy * dt);
        c.mesh.position.z += c.vz * dt;
        if (c.mesh.position.y <= 0.48) { c.vx *= 0.84; c.vz *= 0.84; c.vy = 0; }
        c.mesh.rotation.x += dt * 2.2;
      }
      if (st.phaseT >= 4.5) resetBoss(false);
      return;
    }

    // ---- GRAB & FULL-FORCE THROW INTO MARS MOUNTAINS (NO Wasted, NO safe landing!) ----
    if (st.phase === 'grabThrow') {
      st.phaseT += dt;
      const pm = M.playerMesh && M.playerMesh();
      if (st.phaseT < 0.55) {
        // Boss grabs player in giant right rock fist and winds back hard!
        const lift = st.phaseT / 0.55;
        if (st.rightArm) st.rightArm.rotation.x = -2.65 * lift;
        G.x = st.x + Math.sin(st.facing) * 4.2;
        G.y = 3.0 + lift * 4.5;
        G.z = st.z + Math.cos(st.facing) * 4.2;
        G.vx = 0; G.vy = 0; G.vz = 0;
      } else {
        if (st.throwT === 0) {
          st.throwStart = { x: G.x, y: G.y, z: G.z };
          showBanner('💥 HURLED AT FULL FORCE!', 1.5);
          G.shake = 0.45;
          try { M.AudioSys && M.AudioSys.sfx('boom'); } catch (e) {}
        }
        st.throwT += dt;
        const t = Math.min(1, st.throwT / st.throwDur);
        if (st.rightArm) st.rightArm.rotation.x = Math.min(1.05, -2.65 + t * 6.5);
        // Fast violent trajectory straight into the Mars Mountain!
        const arcH = 14.5 * Math.sin(t * Math.PI);
        G.x = st.throwStart.x + (st.throwEnd.x - st.throwStart.x) * t;
        G.z = st.throwStart.z + (st.throwEnd.z - st.throwStart.z) * t;
        G.y = st.throwStart.y + (st.throwEnd.y - st.throwStart.y) * t + arcH;
        G.vx = 0; G.vy = 0; G.vz = 0;
        if (pm) {
          pm.rotation.x += dt * 13;
          pm.rotation.z += dt * 7;
        }

        if (t >= 1) {
          // HARD SLAM into the Mars Mountain! Impact dust, crater/cracks, screen shake, stunned -> slow get-up!
          st.throwActive = false;
          G.x = MTN_X;
          G.y = MTN_Y + 0.12;
          G.z = MTN_Z;
          G.vx = 0; G.vy = 0; G.vz = 0;
          G.onGround = true;
          G.shake = 0.88;
          if (st.craterGroup) st.craterGroup.visible = true;
          if (M.spawnBurst) {
            M.spawnBurst(G.x, G.y + 0.3, G.z, 0xd86b2c, 36, 10);
            M.spawnBurst(G.x, G.y + 0.6, G.z, 0x67240d, 18, 7);
          }
          try { M.AudioSys && M.AudioSys.sfx('boom'); } catch (e) {}
          showBanner('💥 SLAMMED into the Mars Mountains!', 3.4);
          broadcast({ act: 'throw_slam', x: MTN_X, y: MTN_Y, z: MTN_Z, who: myName(), char: myChar() });

          if (myChar() === 'Skeleton') {
            triggerLocalSkeletonScatter(G.x, G.y, G.z, true, true);
          } else {
            st.getupActive = true;
            st.getupT = 0;
            st.getupPos = { x: MTN_X, y: MTN_Y + 0.12, z: MTN_Z };
          }
          if (st.rightArm) st.rightArm.rotation.x = 0;
          st.phase = 'fighting';
          st.phaseT = 0;
          st.atkCooldown = 2.6;
        }
      }
      return;
    }

    // ---- FIGHTING ----
    if (st.phase === 'fighting') {
      // Animate orbiting shards + pulsing head orb & diamond core
      if (st.headOrb) {
        st.headOrb.rotation.y += dt * 1.4;
        const s = 1 + Math.sin(nowSec * 4.5) * 0.05;
        st.headOrb.scale.setScalar(s);
        if (st.headHalo) st.headHalo.scale.setScalar(s * 1.04);
      }
      if (st.coreCrystal) {
        st.coreCrystal.rotation.y += dt * 2.2;
      }
      for (const sh of st.orbitShards) {
        sh.ang += dt * sh.spd;
        sh.mesh.position.set(
          Math.cos(sh.ang) * sh.r,
          sh.y + Math.sin(nowSec * 2.5 + sh.ang) * 0.35,
          Math.sin(sh.ang) * sh.r
        );
        sh.mesh.rotation.x += dt * 1.1;
        sh.mesh.rotation.y += dt * 0.9;
      }
      checkPlayerAbilities();

      // Glowing weak-spot core exposed window & Hack stun timers
      if (st.coreExposedT > 0) st.coreExposedT = Math.max(0, st.coreExposedT - dt);
      if (st.hackStunT > 0) st.hackStunT = Math.max(0, st.hackStunT - dt);
      if (statusPill) {
        if (st.coreExposedT > 0) {
          statusPill.textContent = `🔶 CORE EXPOSED! 2× DMG! (${st.coreExposedT.toFixed(1)}s)`;
          statusPill.className = '';
        } else if (st.hackStunT > 0) {
          statusPill.textContent = `💻 HACKED & FROZEN! (${st.hackStunT.toFixed(1)}s)`;
          statusPill.className = 'hacked';
        } else {
          statusPill.className = 'hidden';
        }
      }
      const coreOpen = st.coreExposedT > 0;
      if (st.chestL) st.chestL.position.x = coreOpen ? -2.38 : -1.85;
      if (st.chestR) st.chestR.position.x = coreOpen ?  2.38 :  1.85;
      if (st.coreCrystal) {
        const cs = coreOpen ? (1.38 + Math.sin(nowSec * 14) * 0.16) : 1.0;
        st.coreCrystal.scale.set(0.92 * cs, 1.45 * cs, 0.85 * cs);
      }
      if (st.coreRing) {
        st.coreRing.visible = coreOpen;
        if (coreOpen) {
          st.coreRing.rotation.z += dt * 4.5;
          const rs = 1.0 + Math.sin(nowSec * 12) * 0.14;
          st.coreRing.scale.setScalar(rs);
        }
      }
      if (st.coreLight) st.coreLight.intensity = coreOpen ? 5.2 : 2.6;

      // Hit flash (real emissive flash!) & Wither Hack green stun tint
      if (st.hitFlash > 0) {
        st.hitFlash = Math.max(0, st.hitFlash - dt);
        if (st.bossGroup) st.bossGroup.position.y = Math.sin(st.hitFlash * 45) * 0.22;
      } else if (st.bossGroup) {
        st.bossGroup.position.y = 0;
      }
      for (const m of st.hitMaterials) {
        if (!m || !m.emissive) continue;
        if (st.hitFlash > 0) {
          const k = Math.min(1, st.hitFlash / 0.24);
          m.emissive.setRGB(0.85 * k, 0.45 * k, 0.15 * k);
        } else if (st.hackStunT > 0) {
          const pulse = 0.28 + Math.sin(nowSec * 12) * 0.12;
          m.emissive.setRGB(0.05, pulse, 0.12);
        } else {
          m.emissive.setRGB(0, 0, 0);
        }
      }

      // Detect player/GPT thrown rocks hitting colossal Mota!
      if (marsBot && marsBot.rocks) {
        for (const rk of marsBot.rocks) {
          if (!rk || st.hitRockIds.has(rk)) continue;
          const dx = rk.mesh.position.x - st.x;
          const dy = rk.mesh.position.y - 4.8;
          const dz = rk.mesh.position.z - st.z;
          if (dx * dx + dz * dz < 16.0 && Math.abs(dy) < 5.5) {
            st.hitRockIds.add(rk);
            rk.life = 0;
            damageBoss(rk.fromGpt ? 16 : 12, rk.fromGpt ? 'Mars Bot (GPT)' : myName(), true);
          }
        }
      }

      // GPT Assist: Mars Bot automatically throws rocks at Mota!
      if (st.gptAssist && marsBot && marsBot.bot && marsBot.bot.active) {
        st.gptTimer -= dt;
        if (st.gptTimer <= 0) {
          st.gptTimer = 1.65;
          const b = marsBot.bot;
          const dx = st.x - b.x, dz = st.z - b.z;
          const d = Math.hypot(dx, dz) || 1;
          if (d > 14) { b.x += (dx / d) * 3.5; b.z += (dz / d) * 3.5; }
          if (marsBot.group) marsBot.group.position.set(b.x, 0, b.z);
          const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), new THREE.MeshLambertMaterial({ color: 0x3ce8ff }));
          mesh.position.set(b.x, 1.3, b.z);
          st.group.add(mesh);
          const spd = 22;
          const tFlight = Math.max(0.25, d / spd);
          const rk = {
            mesh,
            vx: dx / tFlight,
            vy: (4.8 - 1.3) / tFlight + 0.5 * 14 * tFlight,
            vz: dz / tFlight,
            life: 2.2,
            fromGpt: true
          };
          marsBot.rocks.push(rk);
          if (marsBot.say) marsBot.say('Beep! 🪨', 1.0);
        }
      }

      // Update boss-thrown boulders
      for (let i = st.boulders.length - 1; i >= 0; i--) {
        const b = st.boulders[i];
        b.life -= dt;
        if (b.phase === 'hover') {
          b.hoverT -= dt;
          b.mesh.position.y += Math.sin(nowSec * 6 + i) * dt * 0.9;
          b.mesh.rotation.y += dt * 2.5;
          if (b.hoverT <= 0) {
            b.phase = 'fly';
            const dx = G.x - b.mesh.position.x;
            const dy = (G.y + 1.0) - b.mesh.position.y;
            const dz = G.z - b.mesh.position.z;
            const len = Math.hypot(dx, dy, dz) || 1;
            b.vx = (dx / len) * 20;
            b.vy = (dy / len) * 20;
            b.vz = (dz / len) * 20;
          }
        } else {
          b.mesh.position.x += b.vx * dt;
          b.mesh.position.y += b.vy * dt;
          b.mesh.position.z += b.vz * dt;
          b.mesh.rotation.x += dt * 5;
          if (Math.hypot(b.mesh.position.x - G.x, b.mesh.position.z - G.z) < 2.0 && Math.abs(b.mesh.position.y - (G.y + 1.0)) < 2.2) {
            damagePlayer(24, b.vx * 0.45, 7, b.vz * 0.45);
            b.life = 0;
          }
        }
        if (b.life <= 0 || b.mesh.position.y < -1) {
          if (b.mesh.parent) b.mesh.parent.remove(b.mesh);
          st.boulders.splice(i, 1);
        }
      }

      // Boss AI movement & attacks (paused while Wither HACK freezes it!)
      const target = st.hackStunT > 0 ? null : pickTarget();
      if (st.hackStunT > 0 && st.bossGroup) {
        st.bossGroup.position.set(st.x + Math.sin(nowSec * 36) * 0.12, st.y, st.z);
      }
      if (target) {
        const dx = target.x - st.x;
        const dz = target.z - st.z;
        const dist = Math.hypot(dx, dz) || 1;
        st.facing = Math.atan2(dx, dz);
        if (st.bossGroup) st.bossGroup.rotation.y = st.facing;

        if (!st.atkType) {
          // Heavy lumbering walk toward target
          if (dist > 6.5) {
            const spd = 4.2;
            st.x += (dx / dist) * spd * dt;
            st.z += (dz / dist) * spd * dt;
            st.x = Math.max(-28, Math.min(24, st.x));
            st.z = Math.max(-22, Math.min(26, st.z));
            const walk = Math.sin(nowSec * 4.5);
            if (st.leftArm) st.leftArm.rotation.x = walk * 0.4;
            if (st.rightArm) st.rightArm.rotation.x = -walk * 0.4;
          } else {
            if (st.leftArm) st.leftArm.rotation.x *= 0.85;
            if (st.rightArm) st.rightArm.rotation.x *= 0.85;
          }
          st.atkCooldown -= dt;
          if (st.atkCooldown <= 0 && dist < 24) {
            if (dist < 8.5) st.atkType = Math.random() < 0.65 ? 'punch' : 'shockwave';
            else st.atkType = Math.random() < 0.5 ? 'shockwave' : 'boulders';
            st.atkT = 0;
            st.atkHitDone = false;
          }
        } else if (st.atkType === 'punch') {
          st.atkT += dt;
          if (st.atkT < 0.48) {
            if (st.rightArm) st.rightArm.rotation.x = -2.1 * (st.atkT / 0.48);
          } else if (st.atkT < 0.92) {
            if (st.rightArm) st.rightArm.rotation.x = 1.05;
            if (!st.atkHitDone) {
              st.atkHitDone = true;
              if (M.spawnBurst) M.spawnBurst(st.x + Math.sin(st.facing) * 4.2, 0.7, st.z + Math.cos(st.facing) * 4.2, 0xd86b2c, 22, 8);
              try { M.AudioSys && M.AudioSys.sfx('boom'); } catch (e) {}
              if (Math.hypot(G.x - st.x, G.z - st.z) < 9.0 && G.y < 4.5) {
                const kx = Math.sin(st.facing) * 14, kz = Math.cos(st.facing) * 14;
                damagePlayer(28, kx, 8, kz);
              }
            }
          } else {
            if (st.rightArm) st.rightArm.rotation.x = 0;
            st.atkType = null;
            st.atkCooldown = 1.75;
          }
        } else if (st.atkType === 'shockwave') {
          st.atkT += dt;
          if (st.atkT < 0.55) {
            const p = st.atkT / 0.55;
            if (st.leftArm) st.leftArm.rotation.x = -2.2 * p;
            if (st.rightArm) st.rightArm.rotation.x = -2.2 * p;
          } else if (st.atkT < 1.35) {
            const p = (st.atkT - 0.55) / 0.8;
            if (st.leftArm) st.leftArm.rotation.x = 0.75;
            if (st.rightArm) st.rightArm.rotation.x = 0.75;
            if (st.shockRing) {
              st.shockRing.visible = true;
              st.shockRing.position.set(st.x, 0.16, st.z);
              st.shockRing.scale.setScalar(1 + p * 8.5);
              st.shockRing.material.opacity = Math.max(0, 0.85 * (1 - p));
            }
            if (st.shockPillar) {
              st.shockPillar.visible = true;
              st.shockPillar.position.set(st.x, 11, st.z);
              st.shockPillar.material.opacity = Math.max(0, 0.55 * (1 - p));
            }
            if (!st.atkHitDone) {
              st.atkHitDone = true;
              try { M.AudioSys && M.AudioSys.sfx('boom'); } catch (e) {}
              const dMe = Math.hypot(G.x - st.x, G.z - st.z);
              if (dMe < 13.5 && G.y < 5.5) {
                const ang = Math.atan2(G.x - st.x, G.z - st.z);
                damagePlayer(26, Math.sin(ang) * 14, 13, Math.cos(ang) * 14);
              }
            }
          } else {
            if (st.shockRing) st.shockRing.visible = false;
            if (st.shockPillar) st.shockPillar.visible = false;
            if (st.leftArm) st.leftArm.rotation.x = 0;
            if (st.rightArm) st.rightArm.rotation.x = 0;
            st.atkType = null;
            st.atkCooldown = 3.2;
            // Ground slam shakes Mota's chest open — exposing the glowing orange crystal core for 2x damage!
            exposeCore(4.5, !Coop || !Coop.active || Coop.isHost);
          }
        } else if (st.atkType === 'boulders') {
          st.atkT += dt;
          if (!st.atkHitDone && st.atkT > 0.25) {
            st.atkHitDone = true;
            const rockM = mat(0x823013);
            for (let k = -1; k <= 1; k++) {
              const bm = new THREE.Mesh(BOX_GEO, rockM);
              bm.scale.set(1.65, 1.35, 1.5);
              bm.position.set(st.x + k * 4.2, 6.2 + Math.abs(k) * 1.1, st.z + 2.5);
              st.group.add(bm);
              st.boulders.push({ mesh: bm, phase: 'hover', hoverT: 0.75 + (k + 1) * 0.28, vx: 0, vy: 0, vz: 0, life: 4.5 });
            }
            try { M.AudioSys && M.AudioSys.sfx('jump'); } catch (e) {}
          }
          if (st.atkT > 1.2) {
            if (st.rightArm) st.rightArm.rotation.x = 0;
            st.atkType = null;
            st.atkCooldown = 2.2;
          }
        }
      }
      if (st.bossGroup) st.bossGroup.position.set(st.x, st.y, st.z);
    }
  }

  return {
    st,
    BOSS_X, BOSS_Z, MTN_X, MTN_Y, MTN_Z,
    build,
    unmount,
    update,
    startFight,
    finishCutscene,
    resetBoss,
    damageBoss,
    damagePlayer,
    exposeCore,
    hackStunBoss,
    playerAttackBoss,
    creeperExplode,
    toggleGptAssist,
    triggerMountainThrow,
    triggerLocalSkeletonScatter
  };
}
