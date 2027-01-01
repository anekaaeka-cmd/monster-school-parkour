// Universal "📍 TP" location menu for Monster School Infinite Parkour (js/tpmenu.js)
// - One button for all 9 characters, in every arena including parkour.
// - Opens a quick menu: Parkour, School, Classroom, Village, New Year school, Mars, PvP, Archery.
//   Uses the same arena switching as the MAP picker (arenas.js setArena). Classroom and Village are
//   spots inside the school arena.
// - In a co-op room EACH PLAYER TELEPORTS SEPARATELY (v53): only the player who picks a place moves.
//   Friends keep their own arena; the state packet's ar/pl fields tell everyone where each friend is.
// - The existing "📍 TP to friend" stays, and is also offered as "👥 To friend" in this menu.
// - Keyboard: T opens / closes the menu.
import * as THREE from '../vendor/three.module.js';

const PLACES = [
  { id: 'parkour', ico: '🏃', label: 'Parkour' },
  { id: 'school', ico: '🏫', label: 'School' },
  { id: 'classroom', ico: '📚', label: 'Classroom' },
  { id: 'village', ico: '🏘️', label: 'Village' },
  { id: 'newyear', ico: '🎄', label: 'New Year school' },
  { id: 'mars', ico: '🚀', label: 'Mars' },
  { id: 'pvp', ico: '⚔️', label: 'PvP' },
  { id: 'archery', ico: '🏹', label: 'Archery' },
  { id: 'end', ico: '🟣', label: 'The End' }
];
const CLASSROOM_SPOT = { x: -9, y: 0.3, z: -6.2, yaw: Math.PI }; // inside the classroom, facing the chalkboard
const SCHOOL_SPOT = { x: 0, y: 0.2, z: 8.5, yaw: Math.PI };

export function initTpMenu(M, Coop) {
  const { G } = M;
  const A = () => window.__mspArenas;
  const inRoom = () => !!(Coop && Coop.active);
  const toast = (t) => { try { M.toast && M.toast(t); } catch (e) {} };

  const st = document.createElement('style');
  st.textContent = [
    '#tpPlaceBtn{position:fixed;z-index:24;right:calc(env(safe-area-inset-right) + 14px);bottom:196px;width:62px;height:58px;border-radius:14px;border:3px solid #111;background:linear-gradient(180deg,#5ad1ff,#1f7fd6);color:#fff;font-weight:900;display:none;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 4px 0 #111;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-user-select:none;text-shadow:1px 1px 0 #000;padding:0}',
    '#tpPlaceBtn span{font-size:22px;line-height:1}#tpPlaceBtn small{font-size:11px;line-height:1;margin-top:2px}',
    '#tpPlaceBtn.in-touch{bottom:auto;top:58px;right:calc(env(safe-area-inset-right) + 232px);width:56px;height:46px}',
    '#tpPlaceBtn:active{transform:translateY(2px)}',
    '#tpMenu{position:fixed;inset:0;z-index:70;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.45)}',
    '#tpMenu.open{display:flex}',
    '#tpMenu .tpm-box{background:rgba(16,20,34,.96);border:3px solid #ffd35a;border-radius:18px;padding:10px 12px;max-width:94vw;max-height:94vh;box-shadow:0 10px 30px rgba(0,0,0,.6);color:#fff;font-family:inherit}',
    '#tpMenu .tpm-head{display:flex;justify-content:space-between;align-items:center;gap:12px;font-weight:900;font-size:16px;color:#ffd35a;margin-bottom:8px}',
    '#tpMenu .tpm-close{border:2px solid #111;border-radius:10px;background:#d62828;color:#fff;font-weight:900;font-size:14px;padding:4px 10px;cursor:pointer}',
    '#tpMenu .tpm-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}',
    '#tpMenu .tpm-opt{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:96px;min-height:64px;border-radius:14px;border:3px solid #111;background:linear-gradient(180deg,#3b4a6b,#232c45);color:#fff;font-weight:900;font-size:13px;cursor:pointer;touch-action:manipulation;box-shadow:0 4px 0 #111}',
    '#tpMenu .tpm-opt span{font-size:26px;line-height:1}',
    '#tpMenu .tpm-opt.on{background:linear-gradient(180deg,#ffd35a,#e09a12);color:#2a1a00}',
    '#tpMenu .tpm-opt.friend{background:linear-gradient(180deg,#c77dff,#7b2fd6)}',
    '#tpMenu .tpm-opt:active{transform:translateY(2px)}',
    '#tpMenu .tpm-note{font-size:11px;opacity:.8;margin-top:6px;text-align:center;font-weight:700}',
    '@media (max-height:430px){#tpMenu .tpm-opt{min-height:56px;min-width:104px}#tpMenu .tpm-opt span{font-size:22px}}'
  ].join('\n');
  document.head.appendChild(st);

  const btn = document.createElement('button');
  btn.id = 'tpPlaceBtn'; btn.type = 'button';
  btn.innerHTML = '<span>📍</span><small>TP</small>';
  document.body.appendChild(btn);

  const menu = document.createElement('div');
  menu.id = 'tpMenu';
  menu.innerHTML = '<div class="tpm-box"><div class="tpm-head"><span>📍 Teleport to...</span><button class="tpm-close" type="button">✖ CLOSE</button></div><div class="tpm-grid"></div><div class="tpm-note"></div></div>';
  document.body.appendChild(menu);
  const grid = menu.querySelector('.tpm-grid');
  const note = menu.querySelector('.tpm-note');

  function currentPlace() {
    const a = A();
    const cur = a && a.ctx ? a.ctx.current : 'parkour';
    return cur;
  }

  function buildGrid() {
    grid.innerHTML = '';
    const cur = currentPlace();
    for (const p of PLACES) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tpm-opt' + ((p.id === cur && p.id !== 'classroom' && p.id !== 'village') || (cur === 'school' && p.id === 'school') ? '' : '');
      b.dataset.place = p.id;
      b.innerHTML = '<span>' + p.ico + '</span>' + p.label;
      b.addEventListener('click', (e) => { e.stopPropagation(); go(p.id); });
      grid.appendChild(b);
    }
    if (inRoom()) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tpm-opt friend';
      b.dataset.place = 'friend';
      b.innerHTML = '<span>👥</span>To friend';
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        close();
        const t = document.getElementById('coopTp');
        if (t) t.click();
      });
      grid.appendChild(b);
    }
    note.textContent = inRoom() ? '👥 Only you teleport. Friends stay where they are' : 'Tap a place to teleport there';
  }

  function open() {
    if (G.state !== 'playing') return;
    buildGrid();
    menu.classList.add('open');
  }
  function close() { menu.classList.remove('open'); }
  btn.addEventListener('click', (e) => { e.stopPropagation(); if (menu.classList.contains('open')) close(); else open(); });
  menu.addEventListener('pointerdown', (e) => { if (e.target === menu) close(); });
  menu.querySelector('.tpm-close').addEventListener('click', (e) => { e.stopPropagation(); close(); });
  window.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.code === 'KeyT') {
      if (menu.classList.contains('open')) close();
      else open();
    } else if (e.code === 'Escape') close();
  });

  function placeSpot(spot) {
    G.x = spot.x; G.y = spot.y; G.z = spot.z; G.facing = spot.yaw;
    G.vx = 0; G.vy = 0; G.vz = 0;
    G.cp = { x: G.x, y: G.y, z: G.z };
  }

  function fx() {
    try { if (M.AudioSys) { M.AudioSys.init && M.AudioSys.init(); M.AudioSys.sfx && M.AudioSys.sfx('teleport'); } } catch (e) {}
    try { M.spawnBurst && M.spawnBurst(G.x, G.y + 1.2, G.z, 0x7ad9ff, 22, 6); } catch (e) {}
  }

  // Apply a place locally. Returns the label.
  function applyPlace(place) {
    if (window.__mspAfk && window.__mspAfk.active) { try { window.__mspAfk.exit(false); } catch (e) {} }
    const a = A();
    if (!a || !a.setArena) return null;
    const def = PLACES.find(p => p.id === place);
    if (!def) return null;
    const cur = a.ctx.current;
    if (place === 'classroom') {
      if (cur !== 'school') a.setArena('school', false);
      placeSpot(CLASSROOM_SPOT);
    } else if (place === 'village') {
      a.setArena('village', false);
    } else if (place === 'school') {
      a.setArena('school', false);
      placeSpot(SCHOOL_SPOT);
    } else if (place === 'parkour') {
      if (cur !== 'parkour') a.setArena('parkour', false);
    } else {
      a.setArena(place, false);
    }
    return def;
  }

  function arenaOf(place) { return (place === 'classroom' || place === 'village') ? (place === 'village' ? 'village' : 'school') : place; }

  // Separate teleports: never send or apply arena changes for other players.
  function go(place, quiet) {
    close();
    const def = PLACES.find(p => p.id === place);
    if (!def || G.state !== 'playing') return null;
    applyPlace(place);
    fx();
    if (!quiet) toast('📍 ' + def.ico + ' ' + def.label + '!');
    return def;
  }
  // Used by "To friend" (coop.js): switch to the friend's place without a toast.
  function goLocal(place) {
    if (place === 'village' || place === 'classroom' || PLACES.some(p => p.id === place)) return go(place, true);
    return null;
  }

  let last = 0;
  function tick() {
    requestAnimationFrame(tick);
    const playing = G.state === 'playing';
    btn.style.display = playing ? 'flex' : 'none';
    const isTouch = !document.getElementById('touch')?.classList.contains('hidden');
    btn.classList.toggle('in-touch', isTouch);
    if (!playing && menu.classList.contains('open')) close();
    void last;
  }
  requestAnimationFrame(tick);

  window.__mspTpMenu = { open, close, go, goLocal, applyPlace, PLACES, currentPlace };
}
