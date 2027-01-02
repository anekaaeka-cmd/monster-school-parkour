// Private co-op multiplayer by secret room code for Monster School Infinite Parkour.
// Transport: MQTT over Secure WebSockets (js/net.js). Rooms are private: only players who know
// the 6-character secret code can join. Nothing is stored on the broker (retain = false).
import * as THREE from '../vendor/three.module.js';
import { MqttClient } from './net.js';
import { initEmotes } from './emotes.js';
import { initArenas } from './arenas.js';
import { initLift } from './lift.js';
import { initBand } from './band.js';
import { initTpMenu } from './tpmenu.js';
import { initFireworks2027 } from './fireworks2027.js';

const TOPIC_PREFIX = 'msp-anisa-v1/';
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no O/0/I/1
const MAX_PLAYERS = 10;
const SEND_INTERVAL = 66;      // ~15 packets / sec
const HEARTBEAT_MS = 2000;
const TIMEOUT_MS = 8000;
const STICKER_TIME = 3.5;

/* ------------------------------------------------------------------ */
/* STICKERS                                                            */
/* To use Anisa's own drawn stickers: put the images into the          */
/* "stickers/" folder and set  image: 'stickers/<file>.png'  below.    */
/* If image is null (or the file fails to load) the built-in pixel-art  */
/* canvas drawing "draw" is used instead.                              */
/* ------------------------------------------------------------------ */
export const STICKERS = [
  // Anisa's hand-drawn stickers (colored, original pen lines kept)
  { id: 'd_afk', label: 'AFK', image: 'stickers/afk.png', drawn: true },
  { id: 'd_christmas', label: 'Merry Christmas!', image: 'stickers/christmas.png', drawn: true },
  { id: 'd_creeper_lets', label: "Let's do this!", image: 'stickers/creeper_lets.png', drawn: true },
  { id: 'd_faaa', label: 'Faaa', image: 'stickers/faaa.png', drawn: true },
  { id: 'd_face_hat', label: 'Slime hat', image: 'stickers/face_hat.png', drawn: true, caption: null },
  { id: 'd_ghast_careful', label: 'Be careful!', image: 'stickers/ghast_careful.png', drawn: true },
  { id: 'd_hello', label: 'Hello!', image: 'stickers/hello.png', drawn: true },
  { id: 'd_herobrine_study', label: 'Go study!', image: 'stickers/herobrine_study.png', drawn: true },
  { id: 'd_kaboom', label: 'Kaboom!', image: 'stickers/kaboom.png', drawn: true },
  { id: 'd_omg', label: 'OMG!', image: 'stickers/omg.png', drawn: true },
  { id: 'd_peak', label: 'Peak!!!', image: 'stickers/peak.png', drawn: true },
  { id: 'd_proud', label: 'Proud of you...', image: 'stickers/proud.png', drawn: true },
  { id: 'd_science', label: 'Fun day for science', image: 'stickers/science.png', drawn: true },
  { id: 'd_skeleton_drink', label: 'Skeleton drink', image: 'stickers/skeleton_drink.png', drawn: true, caption: null },
  { id: 'd_skelly_lol', label: 'LOL', image: 'stickers/skelly_lol.png', drawn: true },
  { id: 'd_slime_santa', label: 'Santa slime', image: 'stickers/slime_santa.png', drawn: true },
  { id: 'd_slime_yum', label: 'Yum!', image: 'stickers/slime_yum.png', drawn: true },
  { id: 'd_wait_for_me', label: 'Wait for me!', image: 'stickers/wait_for_me.png', drawn: true },
  { id: 'd_what_da', label: 'WHAT DA', image: 'stickers/what_da.png', drawn: true },
  { id: 'd_what_did_you_say', label: 'What did you say?', image: 'stickers/what_did_you_say.png', drawn: true },
  { id: 'd_wither_sword', label: 'Wither sword', image: 'stickers/wither_sword.png', drawn: true, caption: null },
  { id: 'd_zombie_best', label: "I'm the best!", image: 'stickers/zombie_best.png', drawn: true },
  // built-in pixel stickers (Extra)
  { id: 'omg',    label: 'OMG!',         image: null, draw: drawOmg },
  { id: 'deal',   label: 'DEAL WITH IT', image: null, draw: drawDeal },
  { id: 'crown',  label: 'CROWN',        image: null, draw: drawCrown },
  { id: 'flip',   label: 'BOTTLE FLIP',  image: null, draw: drawFlip },
  { id: 'heart',  label: 'BESTIES',      image: null, draw: drawHeart },
  { id: 'lol',    label: 'LOL',          image: null, draw: drawLol },
  { id: 'fire',   label: 'EPIC',         image: null, draw: drawFire },
  { id: 'wait',   label: 'WAIT FOR ME!', image: null, draw: drawWait }
];

// ---- tiny pixel-art helpers (16x16 grid drawn on a 128x128 canvas) ----
function grid(ctx) {
  const P = 8;
  return (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x * P, y * P, w * P, h * P); };
}
function outlineRect(r, x, y, w, h, fill, line = '#1a1a1a') {
  r(x, y, w, h, line);
  r(x + 0.5, y + 0.5, w - 1, h - 1, fill);
}
function label(ctx, text, y, color = '#ffffff', stroke = '#1a1a1a') {
  ctx.font = '900 20px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, 64, y);
  ctx.fillStyle = color;
  ctx.fillText(text, 64, y);
}
function drawOmg(ctx) {
  const r = grid(ctx);
  // face
  r(3, 1, 10, 1, '#1a1a1a'); r(2, 2, 12, 1, '#1a1a1a'); r(1, 3, 14, 9, '#1a1a1a'); r(2, 12, 12, 1, '#1a1a1a'); r(3, 13, 10, 1, '#1a1a1a');
  r(3, 2, 10, 1, '#ffd84a'); r(2, 3, 12, 9, '#ffd84a'); r(3, 12, 10, 1, '#ffd84a');
  // bulging eyes
  [[3, 4], [9, 4]].forEach(([x, y]) => {
    r(x, y, 4, 5, '#1a1a1a'); r(x + 0.5, y + 0.5, 3, 4, '#ffffff');
    r(x + 1.5, y + 2, 1.5, 2, '#111111');
  });
  // open mouth
  r(6, 9.5, 4, 3, '#1a1a1a'); r(6.7, 10.2, 2.6, 1.8, '#8a1a2a');
  // surprise marks
  r(0, 0, 1, 2, '#ff4a3a'); r(15, 0, 1, 2, '#ff4a3a');
}
function drawDeal(ctx) {
  const r = grid(ctx);
  r(3, 0, 10, 1, '#1a1a1a'); r(2, 1, 12, 1, '#1a1a1a'); r(1, 2, 14, 8, '#1a1a1a'); r(2, 10, 12, 1, '#1a1a1a'); r(3, 11, 10, 1, '#1a1a1a');
  r(3, 1, 10, 1, '#ffd84a'); r(2, 2, 12, 8, '#ffd84a'); r(3, 10, 10, 1, '#ffd84a');
  // sunglasses
  r(1, 3, 14, 1, '#050505');
  r(2, 4, 5, 3, '#050505'); r(9, 4, 5, 3, '#050505'); r(7, 4, 2, 1, '#050505');
  r(3, 4.5, 1, 1, '#ffffff'); r(10, 4.5, 1, 1, '#ffffff');
  // smirk
  r(6, 8, 4, 1, '#1a1a1a'); r(9, 7, 1, 1, '#1a1a1a');
  label(ctx, 'DEAL WITH IT', 116, '#ffffff');
}
function drawCrown(ctx) {
  const r = grid(ctx);
  const G1 = '#ffd23a', G2 = '#e0a51e', O = '#6b4500';
  r(1, 3, 2, 2, O); r(7, 1, 2, 2, O); r(13, 3, 2, 2, O);
  r(1, 4, 14, 9, O);
  r(2, 5, 12, 7, G1);
  r(2, 2, 1, 3, G1); r(7.5, 2, 1, 3, G1); r(13, 2, 1, 3, G1);
  r(4, 5, 2, 3, G1); r(10, 5, 2, 3, G1);
  r(2, 10, 12, 2, G2);
  r(7, 6.5, 2, 2, '#ff3b3b'); r(3.5, 7, 1.5, 1.5, '#3b8bff'); r(11, 7, 1.5, 1.5, '#3bff8b');
  // sparkles
  r(0, 0, 1, 1, '#fff6b0'); r(15, 1, 1, 1, '#fff6b0');
}
function drawFlip(ctx) {
  const r = grid(ctx);
  // bottle tilted
  r(6, 0, 4, 2, '#1a1a1a'); r(6.5, 0.5, 3, 1.5, '#f2f2f2');
  r(5, 2, 6, 11, '#143a6b');
  r(5.5, 2.5, 5, 10, '#3fa9f5');
  r(5.5, 6, 5, 3, '#ffffff'); r(6.5, 7, 3, 1, '#ff4a3a');
  r(6, 3, 1, 3, '#bfe8ff');
  // motion arcs
  r(1, 4, 1, 4, '#ffe45c'); r(2, 3, 2, 1, '#ffe45c');
  r(14, 7, 1, 4, '#ffe45c'); r(12, 11, 2, 1, '#ffe45c');
  label(ctx, 'FLIP!', 118, '#ffe45c');
}
function drawHeart(ctx) {
  const r = grid(ctx);
  const H = '#ff4f8b', D = '#b81e55', L = '#ff9fc2';
  const rows = [
    '..OOO...OOO..',
    '.OHHHO.OHHHO.',
    'OHHLHHOHHHHHO',
    'OHHLHHHHHHHHO',
    'OHHHHHHHHHHHO',
    '.OHHHHHHHHHO.',
    '..OHHHHHHHO..',
    '...OHHHHHO...',
    '....OHHHO....',
    '.....OHO.....',
    '......O......'
  ];
  rows.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '.') return;
    r(x + 1.5, y + 0.5, 1, 1, c === 'O' ? '#4a0a22' : c === 'L' ? L : c === 'D' ? D : H);
  }));
  label(ctx, 'BESTIES', 116, '#ff9fc2');
}
function drawLol(ctx) {
  const r = grid(ctx);
  r(3, 0, 10, 1, '#1a1a1a'); r(2, 1, 12, 1, '#1a1a1a'); r(1, 2, 14, 8, '#1a1a1a'); r(2, 10, 12, 1, '#1a1a1a'); r(3, 11, 10, 1, '#1a1a1a');
  r(3, 1, 10, 1, '#ffd84a'); r(2, 2, 12, 8, '#ffd84a'); r(3, 10, 10, 1, '#ffd84a');
  // laughing closed eyes
  r(3, 4, 3, 1, '#1a1a1a'); r(2.5, 3.5, 1, 1, '#1a1a1a'); r(5.5, 3.5, 1, 1, '#1a1a1a');
  r(10, 4, 3, 1, '#1a1a1a'); r(9.5, 3.5, 1, 1, '#1a1a1a'); r(12.5, 3.5, 1, 1, '#1a1a1a');
  // tears
  r(2, 5, 1, 2, '#4fc3ff'); r(13, 5, 1, 2, '#4fc3ff');
  // big laugh mouth
  r(4, 6, 8, 3, '#1a1a1a'); r(5, 8, 6, 1, '#ff6b81');
  label(ctx, 'LOL', 118, '#ffe45c');
}
function drawFire(ctx) {
  const r = grid(ctx);
  const rows = [
    '.......O........',
    '......OFO.......',
    '......OFFO......',
    '.....OFFFO..O...',
    '.....OFFFFO.OFO.',
    '..O..OFFFFFOFFO.',
    '.OFO.OFFFFFFFFO.',
    '.OFFOOFFFFFFFFO.',
    '.OFFFFFFFFFFFFO.',
    'OFFFFFYYYYFFFFO.',
    'OFFFFYYYYYYFFFO.',
    'OFFFYYWWWWYYFFO.',
    '.OFFYYWWWWYYFO..',
    '.OFFFYYWWYYFFO..',
    '..OFFFFYYFFFO...',
    '...OOFFFFFOO....'
  ];
  const col = { O: '#7a1a00', F: '#ff5a1a', Y: '#ffc42e', W: '#fff4a8' };
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (col[c]) r(x, y, 1, 1, col[c]); }));
  label(ctx, 'EPIC!', 118, '#ffb13a');
}
function drawWait(ctx) {
  const r = grid(ctx);
  // running figure
  r(6, 0, 3, 3, '#1a1a1a'); r(6.5, 0.5, 2, 2, '#ffe0b0');
  r(5, 3, 5, 5, '#2f8fe0');
  r(3, 3.5, 2, 1.5, '#2f8fe0'); r(10, 4, 2, 1.5, '#2f8fe0');
  r(3.5, 8, 2, 3, '#2a3a8a'); r(9, 8, 3, 1.5, '#2a3a8a'); r(11, 9, 1.5, 2, '#2a3a8a');
  r(3, 10.5, 2.5, 1, '#222'); r(11, 10.5, 2.5, 1, '#222');
  // speed lines
  r(0, 4, 2, 0.7, '#ffffff'); r(0.5, 6, 2, 0.7, '#ffffff');
  label(ctx, 'WAIT!', 118, '#8fe0ff');
}

const stickerCache = new Map();
function stickerCanvas(st) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  if (typeof st.draw === 'function') {
    try { st.draw(ctx); } catch (e) { label(ctx, st.label, 64); }
  }
  return c;
}
function stickerTexture(st) {
  if (stickerCache.has(st.id)) return stickerCache.get(st.id);
  const canvas = stickerCanvas(st);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const entry = { tex, url: canvas.toDataURL('image/png') };
  stickerCache.set(st.id, entry);
  if (st.image) {
    const img = new Image();
    img.onload = () => {
      const c2 = document.createElement('canvas');
      const SIDE = st.drawn ? 384 : 128;
      c2.width = SIDE; c2.height = SIDE;
      const cx = c2.getContext('2d');
      cx.imageSmoothingEnabled = !!st.drawn;
      cx.imageSmoothingQuality = 'high';
      const s = Math.min(SIDE / img.width, SIDE / img.height);
      const w = img.width * s, h = img.height * s;
      cx.drawImage(img, (SIDE - w) / 2, (SIDE - h) / 2, w, h);
      const t2 = new THREE.CanvasTexture(c2);
      t2.colorSpace = THREE.SRGBColorSpace;
      entry.tex = t2;
      entry.url = c2.toDataURL('image/png');
      entry.custom = true;
      document.querySelectorAll('img[data-sticker="' + st.id + '"]').forEach(im => { im.src = entry.url; });
    };
    img.onerror = () => {};
    img.src = st.image;
  }
  return entry;
}
function stickerById(id) { return STICKERS.find(s => s.id === id) || null; }
// Text written on the sticker. caption: null = picture only (no words on the drawing).
function stickerCaption(st) {
  if (!st || st.caption === null) return '';
  return (typeof st.caption === 'string' ? st.caption : st.label) || '';
}


/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function randomCode() {
  const a = new Uint32Array(6);
  crypto.getRandomValues(a);
  let s = '';
  for (let i = 0; i < 6; i++) s += CODE_ALPHABET[a[i] % CODE_ALPHABET.length];
  return s;
}
function cleanCode(s) {
  return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}
function cleanName(s) {
  return String(s || '').replace(/[<>&"'`]/g, '').trim().slice(0, 12);
}
function cleanChat(s) {
  return String(s || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 60);
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function lerpAngle(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
const r2 = (n) => Math.round(n * 100) / 100;

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */
function boot() {
  const M = window.__msp;
  if (!M) { setTimeout(boot, 50); return; }
  init(M);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

function init(M) {
  const { G, W, scene, camera, renderer, playerRoot } = M;

  const Coop = {
    active: false,        // in a room
    code: '',
    isHost: false,
    id: Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3),
    nick: '',
    client: null,
    status: 'offline',
    remotes: new Map(),
    seen: new Set(),
    left: new Map(),
    chat: [],
    lastSend: 0,
    lastBeat: 0,
    seq: 0,
    started: false,
    pendingStart: false,
    localSticker: null,
    stats: { rx: 0, tx: 0, brokers: [] }
  };
  window.__coop = Coop;

  /* ---------------- DOM ---------------- */
  const ui = document.createElement('div');
  ui.id = 'coopRoot';
  ui.innerHTML = `
  <div id="coopModal" class="screen overlay hidden">
    <div class="panel panel-small coop-panel">
      <div class="panel-head"><h2>👥 PLAY WITH FRIENDS</h2><button class="icon-btn close" id="coopClose">✕</button></div>
      <div class="coop-private">🔒 Private room — only friends with your secret code can join! Up to 10 players.</div>
      <div id="coopSetup">
        <label class="coop-label" for="coopNick">Nickname (optional)</label>
        <input class="coop-input" id="coopNick" maxlength="12" placeholder="Nickname" autocomplete="off" spellcheck="false">
        <button class="btn coop-create" id="coopCreate">✨ CREATE PRIVATE ROOM</button>
        <div class="coop-or">— or —</div>
        <label class="coop-label" for="coopCodeInput">Join your friend's room</label>
        <div class="coop-join-row">
          <input class="coop-input coop-code-input" id="coopCodeInput" maxlength="6" placeholder="CODE" autocomplete="off" autocapitalize="characters" spellcheck="false">
          <button class="btn coop-join" id="coopJoin">JOIN</button>
        </div>
      </div>
      <div id="coopRoom" class="hidden">
        <div class="coop-label">SECRET ROOM CODE</div>
        <div class="coop-code" id="coopCodeBig">------</div>
        <button class="btn btn-small coop-copy" id="coopCopy">📋 COPY CODE</button>
        <div class="coop-label">Players in room <span id="coopCount">(1/10)</span></div>
        <div class="coop-players" id="coopPlayers"></div>
        <div class="coop-status" id="coopStatus"></div>
        <button class="btn btn-play" id="coopPlay">▶ PLAY TOGETHER</button>
        <button class="btn btn-small coop-leave" id="coopLeave">🚪 LEAVE ROOM</button>
      </div>
      <div class="coop-status" id="coopSetupStatus"></div>
    </div>
  </div>

  <button id="coopPill" class="hidden" type="button">👥 <span id="coopPillCode"></span> <span id="coopPillN">(1)</span></button>

  <div id="coopControls" class="hidden">
    <button id="coopChatBtn" type="button" title="Stickers & chat"><span>💬</span></button>
  </div>

  <div id="coopChat" class="hidden">
    <div class="coop-chat-head"><b>💬 PRIVATE ROOM CHAT</b><button id="coopClear" type="button">🧹 CLEAR</button><button id="coopChatClose" type="button">✕</button></div>
    <div class="coop-feed" id="coopFeed"></div>
    <div class="coop-stickers" id="coopStickers"></div>
    <form class="coop-chat-row" id="coopChatForm" autocomplete="off">
      <input id="coopChatInput" maxlength="60" placeholder="Type a message..." autocomplete="off">
      <button type="submit" id="coopSend">SEND</button>
    </form>
  </div>
  <div id="coopStickerToasts" aria-live="polite"></div>
  <div id="coopTags"></div>`;
  document.body.appendChild(ui);

  const $ = (id) => document.getElementById(id);
  const menuBtn = document.createElement('button');
  menuBtn.className = 'btn coop-menu-btn';
  menuBtn.id = 'btnFriends';
  menuBtn.innerHTML = '👥 PLAY WITH FRIENDS';
  const playBtn = $('btnPlay');
  playBtn.parentNode.insertBefore(menuBtn, playBtn.nextSibling);

  const pauseBtn = document.createElement('button');
  pauseBtn.className = 'btn';
  pauseBtn.id = 'btnPauseRoom';
  pauseBtn.innerHTML = '👥 ROOM';
  const resumeBtn = $('btnResume');
  resumeBtn.parentNode.insertBefore(pauseBtn, resumeBtn.nextSibling);

  // sticker picker buttons
  const picker = $('coopStickers');
  function addStickerButton(st, parent) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'coop-sticker-btn' + (st.drawn ? ' drawn' : '');
    b.dataset.sticker = st.id;
    b.title = st.label;
    const img = document.createElement('img');
    img.dataset.sticker = st.id;
    img.alt = st.label;
    img.src = stickerTexture(st).url;
    const sm = document.createElement('small');
    sm.textContent = st.label;
    b.appendChild(img); b.appendChild(sm);
    b.addEventListener('click', (e) => { e.preventDefault(); sendSticker(st.id); });
    parent.appendChild(b);
  }
  const drawnWrap = document.createElement('div');
  drawnWrap.className = 'coop-sticker-grid';
  const extraTitle = document.createElement('div');
  extraTitle.className = 'coop-sticker-extra';
  extraTitle.textContent = 'Extra';
  const extraWrap = document.createElement('div');
  extraWrap.className = 'coop-sticker-grid';
  STICKERS.forEach(st => addStickerButton(st, st.drawn ? drawnWrap : extraWrap));
  picker.appendChild(drawnWrap);
  picker.appendChild(extraTitle);
  picker.appendChild(extraWrap);

  function showEl(id) { $(id).classList.remove('hidden'); }
  function hideEl(id) { $(id).classList.add('hidden'); }

  /* ---------------- identity ---------------- */
  function myChar() { const p = M.playerMesh(); return (p && p.userData.name) || 'Wither Skeleton'; }
  function mySkin() { const p = M.playerMesh(); return (p && p.userData.skinId) || 'classic'; }
  function myName() { return Coop.nick || myChar(); }
  try { Coop.nick = cleanName(localStorage.getItem('msp_coop_nick') || ''); } catch (e) {}
  $('coopNick').value = Coop.nick;

  /* ---------------- modal ---------------- */
  function openModal() {
    showEl('coopModal');
    refreshRoomView();
  }
  function closeModal() { hideEl('coopModal'); }
  menuBtn.onclick = () => { M.AudioSys.init(); openModal(); };
  pauseBtn.onclick = () => openModal();
  $('coopClose').onclick = () => closeModal();
  $('coopPill').onclick = () => openModal();

  function setStatus(text, bad) {
    ['coopStatus', 'coopSetupStatus'].forEach(id => {
      const e = $(id); e.textContent = text || ''; e.classList.toggle('bad', !!bad);
    });
  }

  function refreshRoomView() {
    if (Coop.active) {
      hideEl('coopSetup'); showEl('coopRoom'); hideEl('coopSetupStatus');
      $('coopCodeBig').textContent = Coop.code;
      const list = [{ id: Coop.id, name: myName(), char: myChar(), me: true }];
      Coop.remotes.forEach(r => list.push({ id: r.id, name: r.name, char: r.char, place: Coop.remotePlace(r) }));
      list[0].place = Coop.myPlace();
      $('coopCount').textContent = '(' + list.length + '/' + MAX_PLAYERS + ')';
      $('coopPlayers').innerHTML = list.map(p => '<div class="coop-player"><span class="coop-dot"></span><b>' + esc(p.name) + '</b><small>' + esc(p.char) + (p.me ? ' · YOU' : '') + (p.place ? ' · ' + esc(Coop.placeLabel(p.place)) : '') + '</small></div>').join('');
      $('coopPlay').textContent = (G.state === 'playing' || G.state === 'paused' || G.state === 'wasted') ? '▶ BACK TO GAME' : '▶ PLAY TOGETHER';
      if (Coop.status === 'connected') setStatus(list.length > 1 ? '✅ Connected! ' + (list.length - 1) + ' friend' + (list.length > 2 ? 's' : '') + ' here.' : '⏳ Waiting for your friend to join with this code...');
      else setStatus('📡 Connecting to the room...');
    } else {
      showEl('coopSetup'); hideEl('coopRoom'); showEl('coopSetupStatus');
    }
    updatePill();
  }

  function updatePill() {
    const pill = $('coopPill');
    const inGame = G.state === 'playing' || G.state === 'paused' || G.state === 'wasted';
    if (Coop.active && inGame && $('coopModal').classList.contains('hidden')) {
      pill.classList.remove('hidden');
      $('coopPillCode').textContent = Coop.code;
      $('coopPillN').textContent = '(' + (Coop.remotes.size + 1) + ')';
      pill.classList.toggle('offline', Coop.status !== 'connected');
    } else pill.classList.add('hidden');
    const showCtl = Coop.active && G.state === 'playing';
    $('coopControls').classList.toggle('hidden', !showCtl);
    if (!Coop.active) hideEl('coopChat');
  }

  $('coopCreate').onclick = () => {
    saveNick();
    const code = randomCode();
    joinRoom(code, true);
  };
  $('coopJoin').onclick = () => {
    saveNick();
    const code = cleanCode($('coopCodeInput').value);
    if (code.length !== 6) { setStatus('Please type the 6-letter room code.', true); return; }
    joinRoom(code, false);
  };
  $('coopCodeInput').addEventListener('input', (e) => { e.target.value = cleanCode(e.target.value); });
  $('coopCodeInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('coopJoin').click(); e.stopPropagation(); });
  $('coopNick').addEventListener('keydown', (e) => e.stopPropagation());
  $('coopChatInput').addEventListener('keydown', (e) => e.stopPropagation());
  $('coopChatInput').addEventListener('keyup', (e) => e.stopPropagation());
  function saveNick() {
    Coop.nick = cleanName($('coopNick').value);
    try { localStorage.setItem('msp_coop_nick', Coop.nick); } catch (e) {}
  }
  $('coopCopy').onclick = async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(Coop.code); ok = true; } catch (e) {}
    if (!ok) {
      try {
        const ta = document.createElement('textarea'); ta.value = Coop.code; document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove();
      } catch (e) {}
    }
    $('coopCopy').textContent = ok ? '✅ COPIED!' : 'CODE: ' + Coop.code;
    setTimeout(() => { $('coopCopy').textContent = '📋 COPY CODE'; }, 1600);
  };
  $('coopLeave').onclick = () => { leaveRoom(); refreshRoomView(); };
  $('coopPlay').onclick = () => {
    closeModal();
    if (G.state === 'menu') {
      startTogether();
    } else if (G.state === 'paused') {
      $('btnResume').click();
    }
  };

  /* ---------------- seeded course ---------------- */
  function startTogether() {
    Coop.started = true;
    $('btnPlay').click();
  }

  function rebuildCourseKeepingStage() {
    // regenerate the parkour with the room seed, keeping the current stage
    const stage = G.stage;
    const wasBoss = M.Boss && M.Boss.phase;
    M.resetRun();
    if (stage > 1 && M.bossDebug && M.bossDebug.gotoStage) M.bossDebug.gotoStage(stage);
    void wasBoss;
  }

  /* ---------------- networking ---------------- */
  function topic() { return TOPIC_PREFIX + Coop.code; }

  function joinRoom(code, host) {
    if (Coop.active) leaveRoom();
    Coop.active = true;
    Coop.code = code;
    Coop.isHost = host;
    Coop.status = 'connecting';
    Coop.remotes.clear();
    Coop.chat = [];
    renderFeed();
    M.setWorldSeed(hashStr('msp-' + code));
    const client = new MqttClient({
      onMessage: (t, payload) => { if (t === topic()) onPacket(payload); },
      onStatus: (s, url) => {
        if (Coop.client !== client) return;
        if (s === 'connected') {
          Coop.status = 'connected';
          Coop.stats.brokers.push(url);
          sendHello();
          refreshRoomView();
        } else if (s === 'disconnected') {
          Coop.status = 'connecting';
          refreshRoomView();
        } else if (s === 'connecting') {
          Coop.status = 'connecting';
        }
      }
    });
    Coop.client = client;
    client.subscribe(topic());
    client.connect();
    setStatus('📡 Connecting to the room...');

    if (G.state === 'menu') {
      if (!host) {
        // joiner goes straight into the same synced parkour course
        Coop.pendingStart = true;
      }
    } else {
      rebuildCourseKeepingStage();
      M.toast('👥 Room ' + code + ' — same parkour for everyone!');
    }
    refreshRoomView();
    if (Coop.pendingStart) {
      Coop.pendingStart = false;
      closeModal();
      startTogether();
    }
  }

  function leaveRoom() {
    if (!Coop.active) return;
    send({ t: 'bye', id: Coop.id, eid: newEid() });
    const closing = Coop.client;
    if (closing) setTimeout(() => closing.close(), 700); // let the goodbye packet go out first
    Coop.client = null;
    Coop.active = false;
    Coop.code = '';
    Coop.status = 'offline';
    Coop.remotes.forEach(r => removeRemote(r));
    Coop.remotes.clear();
    Coop.chat = [];
    renderFeed();
    removeLocalSticker();
    M.setWorldSeed(0);
    hideEl('coopChat');
    updatePill();
  }
  window.addEventListener('pagehide', () => { if (Coop.active) send({ t: 'bye', id: Coop.id }); });

  function send(obj) {
    if (!Coop.client || !Coop.active) return false;
    obj.v = 1;
    // Public brokers occasionally drop a packet: repeat important events (deduplicated by eid on receive).
    if (obj.t !== 's' && obj.t !== 'hi' && !obj.rp) {
      const c0 = Coop.client;
      const copy = () => { if (Coop.client === c0 && c0) send(Object.assign({}, obj, { rp: 1 })); };
      setTimeout(copy, 160);
      setTimeout(copy, 420);
    }
    const ok = Coop.client.publish(topic(), JSON.stringify(obj));
    if (ok) Coop.stats.tx++;
    return ok;
  }
  function newEid() { return Coop.id + '-' + (++Coop.seq); }
  const customHandlers = new Map();
  Coop.onPacketType = (type, fn) => {
    if (!customHandlers.has(type)) customHandlers.set(type, []);
    customHandlers.get(type).push(fn);
  };
  Coop.send = send;
  Coop.newEid = newEid;
  function sendHello() {
    send({ t: 'hi', id: Coop.id, name: myName(), char: myChar(), skin: mySkin(), ar: Coop.getArena ? Coop.getArena() : 'parkour' });
  }

  const ARENA_EVENTS = new Set(['bossDmg', 'bossStun', 'bossWin', 'pvpHit', 'pvpRound', 'pvpRematch', 'band', 'lift',
    'nySnow', 'nySnowHit', 'nyGift', 'mars_boss', 'mbot', 'arrow', 'food', 'emote', 'fw2027',
    'class_disco', 'class_lesson', 'class_end', 'class_grade', 'class_sync_state', 'bunker_disco', 'end']);
  function onPacket(payload) {
    let m;
    try { m = JSON.parse(payload); } catch (e) { return; }
    if (!m || !m.id || m.id === Coop.id) return;
    if (m.eid) {
      if (Coop.seen.has(m.eid)) return;
      Coop.seen.add(m.eid);
      if (Coop.seen.size > 300) Coop.seen.delete(Coop.seen.values().next().value);
    }
    Coop.stats.rx++;
    const now = performance.now();
    if (m.t === 'bye') {
      Coop.left.set(m.id, now);
      const r = Coop.remotes.get(m.id);
      if (r) { removeRemote(r); Coop.remotes.delete(m.id); refreshRoomView(); M.toast('👋 ' + r.name + ' left the room'); }
      return;
    }
    let r = Coop.remotes.get(m.id);
    if (!r && Coop.left.has(m.id) && now - Coop.left.get(m.id) < 6000) return; // late packets from someone who just left
    if (!r) {
      if (Coop.remotes.size >= MAX_PLAYERS - 1 && m.t !== 'hi') return;
      if (Coop.remotes.size >= MAX_PLAYERS - 1) return;
      r = createRemote(m);
      if (typeof m.ar === 'string') r.ar = m.ar;
      Coop.remotes.set(m.id, r);
      refreshRoomView();
      if (m.t === 'hi') { sendHello(); M.toast('👋 ' + r.name + ' joined the room!'); }
    }
    r.lastSeen = now;
    if (m.name) r.name = cleanName(m.name) || r.name;
    if (m.t === 'hi') {
      if (m.char) ensureRemoteMesh(r, m.char, m.skin);
      updateTag(r);
      const hlist = customHandlers.get('hi');
      if (hlist) hlist.forEach(fn => { try { fn(m); } catch (e) {} });
      return;
    }
    if (m.t === 's') { applyState(r, m); return; }
    if (m.t === 'stk') { showSticker(r, m.s); addFeed({ who: r.name, sticker: m.s }); showStickerToast(r.name, m.s); return; }
    if (m.t === 'chat') { const txt = cleanChat(m.m); if (txt) { addFeed({ who: r.name, text: txt }); showChatBubble(r, txt); } return; }
    // separate arenas (v53): arena events only involve players in the same arena
    if (ARENA_EVENTS.has(m.t) && r && !Coop.sameArena(r)) { Coop.stats.arenaDropped = (Coop.stats.arenaDropped || 0) + 1; return; }
    if (m.t === 'bossDmg') { remoteBossDamage(m); return; }
    if (m.t === 'bossStun') { remoteBossStun(m); return; }
    if (m.t === 'bossWin') { remoteBossWin(m); return; }
    const ch = customHandlers.get(m.t);
    if (ch) { ch.forEach(fn => { try { fn(m); } catch (e) {} }); return; }
  }

  /* ---------------- remote players ---------------- */
  function createRemote(m) {
    const r = {
      id: m.id,
      name: cleanName(m.name) || 'Friend',
      char: null, skin: null,
      root: new THREE.Group(),
      mesh: null,
      crown: null,
      tx: 0, ty: 0, tz: 0, tf: Math.PI,
      hasPos: false,
      stage: 1,
      moving: 0,
      onGround: true,
      phase: Math.random() * 6,
      lastSeen: performance.now(),
      sticker: null,
      bubble: null,
      tag: document.createElement('div')
    };
    r.tag.className = 'coop-tag';
    r.tag.innerHTML = '<div class="coop-bubble hidden"></div><div class="coop-tag-name"></div>';
    $('coopTags').appendChild(r.tag);
    scene.add(r.root);
    if (m.char || m.t === 's') ensureRemoteMesh(r, m.char || 'Zombie', m.skin || 'classic');
    return r;
  }

  function ensureRemoteMesh(r, char, skin) {
    if (!M.CHARACTERS.includes(char)) char = 'Zombie';
    skin = skin || 'classic';
    if (r.mesh && r.char === char && r.skin === skin) return;
    if (r.mesh) { r.root.remove(r.mesh); }
    r.mesh = M.makeCharacterWithSkin(char, skin);
    const sc = r.mesh.userData.gameplayScale || 1;
    r.mesh.scale.setScalar(sc);
    r.root.add(r.mesh);
    r.char = char; r.skin = skin;
    r.baseScale = sc;
    if (r.crown) { r.crown = null; }
    r.wantCrown = !!r.wantCrown;
    updateCrown(r);
    updateTag(r);
  }

  function updateCrown(r) {
    if (!r.mesh) return;
    if (r.wantCrown && !r.crown) {
      const c = M.makeVictoryCrown();
      const hi = M.headInfo(r.mesh);
      c.position.set(hi.x, hi.top + 0.02, hi.z || 0);
      r.mesh.add(c);
      r.crown = c;
    } else if (!r.wantCrown && r.crown) {
      if (r.crown.parent) r.crown.parent.remove(r.crown);
      r.crown = null;
    }
  }

  function removeRemote(r) {
    scene.remove(r.root);
    r.tag.remove();
    if (r.sticker) { dropHeadStickerEl(r.sticker); scene.remove(r.sticker.sprite); r.sticker = null; }
  }

  function applyState(r, m) {
    if (m.char) ensureRemoteMesh(r, m.char, m.skin);
    const x = +m.x || 0, y = +m.y || 0, z = +m.z || 0;
    if (!r.hasPos || Math.hypot(x - r.tx, y - r.ty, z - r.tz) > 25) {
      r.root.position.set(x, y, z);
      r.root.rotation.y = +m.f || 0;
      r.hasPos = true;
    }
    const moved = Math.hypot(x - r.tx, z - r.tz);
    r.moving = moved > 0.01 ? 1 : 0;
    r.tx = x; r.ty = y; r.tz = z;
    r.tf = typeof m.f === 'number' ? m.f : r.tf;
    r.onGround = !!m.g;
    r.vy = +m.vy || 0;
    if (m.st && m.st !== r.stage) { r.stage = m.st; updateTag(r); }
    r.stage = m.st || r.stage;
    r.wantCrown = !!m.cr;
    updateCrown(r);
    if (m.sc && r.mesh) r.mesh.scale.setScalar(m.sc);
    r.flip = !!m.fl;
    r.crouch = !!m.ck; // crouch walking (js/crouch.js); missing on older clients = standing
    if (typeof m.ar === 'string') r.ar = m.ar; // separate arenas (v53)
    if (typeof m.pl === 'string') r.pl = m.pl;
    // band dances (js/band.js): bd = leader id, br = role, bk = max players, bs = session, be = leader clock.
    // Missing on older clients = not in a band.
    r.bd = typeof m.bd === 'string' ? m.bd : '';
    r.br = m.br | 0; r.bk = m.bk | 0; r.bs = typeof m.bs === 'string' ? m.bs : '';
    if (typeof m.be === 'number') { r.bandBe = m.be; r.bandAt = performance.now(); }
    if (window.__mspBand && window.__mspBand.noteLeaderClock) { try { window.__mspBand.noteLeaderClock(r, m); } catch (e) {} }
    // shock eyes (js/marsworld.js): sh = seconds left, sd = full duration, sn = trigger counter.
    // Older clients don't send these fields -> no shock eyes.
    if (typeof m.sh === 'number') {
      const sn = typeof m.sn === 'number' ? m.sn : 0;
      if (m.sh > 0 && (sn !== r.shockSn || !(r.shockLeft > 0))) { r.shockT = Math.max(0.0001, (+m.sd || 1.6) - m.sh); r.shockDur = +m.sd || 1.6; }
      r.shockSn = sn;
      r.shockLeft = Math.max(0, m.sh);
      if (typeof m.sd === 'number') r.shockDur = m.sd;
    }
    if (m.name && cleanName(m.name) !== r.name) { r.name = cleanName(m.name); updateTag(r); }
  }

  function updateTag(r) {
    const n = r.tag.querySelector('.coop-tag-name');
    n.innerHTML = '<b>' + esc(r.name) + '</b> <span class="coop-tag-stage">Stage ' + (r.stage || 1) + '</span>';
  }

  function headTopWorld(root, mesh, out) {
    const hi = mesh ? M.headInfo(mesh) : { top: 2 };
    const sc = mesh ? mesh.scale.y : 1;
    out.set(root.position.x, root.position.y + (mesh ? mesh.position.y : 0) + hi.top * sc, root.position.z);
    return out;
  }

  const tmpV = new THREE.Vector3();
  function projectToScreen(v) {
    tmpV.copy(v).project(camera);
    const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
    return { x: (tmpV.x * 0.5 + 0.5) * w, y: (-tmpV.y * 0.5 + 0.5) * h, behind: tmpV.z > 1 };
  }

  function animateRemote(r, dt, time) {
    if (!r.hasPos) { r.root.visible = false; return; }
    r.root.visible = G.state !== 'menu' && Coop.remoteVisible(r);
    if (!r.root.visible) { r.tag.style.display = 'none'; if (r.sticker && r.sticker.sprite) r.sticker.sprite.visible = false; return; }
    const k = 1 - Math.exp(-dt * 14);
    const px = r.root.position.x, pz = r.root.position.z;
    r.root.position.x += (r.tx - px) * k;
    r.root.position.y += (r.ty - r.root.position.y) * k;
    r.root.position.z += (r.tz - pz) * k;
    r.root.rotation.y = lerpAngle(r.root.rotation.y, r.tf, k);
    const speed = Math.hypot(r.root.position.x - px, r.root.position.z - pz) / Math.max(dt, 0.001);
    const mesh = r.mesh;
    if (!mesh) return;
    const cam = camera.position;
    const far = Math.hypot(r.root.position.x - cam.x, r.root.position.y - cam.y, r.root.position.z - cam.z) > 42;
    r.tag.classList.toggle('far', far);
    if (far) {
      // far away: keep position smoothing, skip limb animation
      if (r.flip && mesh) mesh.rotation.x += dt * 14;
      return;
    }
    const p = mesh.userData.parts || {};
    const moving = speed > 0.4 || r.moving;
    r.phase += dt * (moving ? 11 : 2.2);
    const swing = moving ? (r.onGround ? Math.sin(r.phase) * 0.7 : 0.45) : 0;
    if (p.legs) {
      if (p.legs.length === 2) { p.legs[0].rotation.x = swing; p.legs[1].rotation.x = -swing; }
      else if (p.legs.length === 4) { p.legs[0].rotation.x = swing; p.legs[3].rotation.x = swing; p.legs[1].rotation.x = -swing; p.legs[2].rotation.x = -swing; }
    }
    if (p.arms && p.arms.length === 2) {
      if (r.char === 'Zombie') { p.arms[0].rotation.x = -0.55 - swing * 0.35; p.arms[1].rotation.x = -0.55 + swing * 0.35; }
      else { p.arms[0].rotation.x = -swing * 0.8; p.arms[1].rotation.x = swing * 0.8; }
    }
    if (p.tentacles) p.tentacles.forEach((t, i) => { t.rotation.x = Math.sin(time * 4.5 + i * 0.9) * 0.25; });
    if (r.char === 'Ghast') mesh.position.y = Math.sin(time * 3) * 0.14;
    if (r.flip) mesh.rotation.x += dt * 14; else mesh.rotation.x *= 0.8;
    M.spinSkinBits(mesh, dt);
  }

  /* ---------------- stickers ---------------- */
  function makeStickerSprite(st) {
    const entry = stickerTexture(st);
    const mat = new THREE.SpriteMaterial({ map: entry.tex, transparent: true, depthTest: false, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.renderOrder = 999;
    sp.scale.set(0.01, 0.01, 1);
    scene.add(sp);
    // swap to custom image texture if it loads later
    if (st.image && !entry.custom) {
      const check = setInterval(() => {
        if (entry.custom) { mat.map = entry.tex; mat.needsUpdate = true; clearInterval(check); }
      }, 300);
      setTimeout(() => clearInterval(check), 8000);
    }
    return sp;
  }
  function popSound() {
    try { M.AudioSys.sfx('bounce'); } catch (e) {}
  }
  function showSticker(target, sid) {
    const st = stickerById(sid);
    if (!st) return;
    if (target.sticker) { dropHeadStickerEl(target.sticker); scene.remove(target.sticker.sprite); target.sticker = null; }
    target.sticker = { sprite: makeStickerSprite(st), t: 0 };
    popSound();
  }
  function removeLocalSticker() {
    if (Coop.localSticker) { dropHeadStickerEl(Coop.localSticker); scene.remove(Coop.localSticker.sprite); Coop.localSticker = null; }
  }

  function headStickerLayer() {
    let layer = document.getElementById('coopHeadStickers');
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'coopHeadStickers';
      document.body.appendChild(layer);
    }
    return layer;
  }
  function dropHeadStickerEl(s) {
    if (s && s.el && s.el.parentNode) s.el.parentNode.removeChild(s.el);
    if (s) s.el = null;
  }
  function showHeadStickerEl(s, root, px) {
    if (!s.el) {
      const img = document.createElement('img');
      img.className = 'coop-head-stk';
      img.alt = '';
      headStickerLayer().appendChild(img);
      s.el = img;
    }
    const map = s.sprite.material && s.sprite.material.map;
    const src = map && map.image && map.image.toDataURL ? map.image.toDataURL('image/png') : '';
    if (src && s.el.dataset.srcKey !== String(map.uuid || '')) {
      s.el.src = src;
      s.el.dataset.srcKey = String(map.uuid || '');
    }
    const p = projectToScreen(s.sprite.position);
    const viewH = renderer.domElement.clientHeight || window.innerHeight || 390;
    const half = px / 2;
    let y = p.y;
    if (y - half < 4) y = half + 4;
    if (y + half > viewH - 4) y = viewH - 4 - half;
    s.el.style.width = Math.round(px) + 'px';
    s.el.style.height = Math.round(px) + 'px';
    s.el.style.transform = 'translate(-50%,-50%) translate(' + Math.round(p.x) + 'px,' + Math.round(y) + 'px)';
    s.el.style.display = (p.behind || root.visible === false) ? 'none' : '';
  }

  function updateSticker(holder, root, mesh, dt) {
    const s = holder.sprite ? holder : holder.sticker;
    if (!s) return;
    s.t += dt;
    if (s.t > STICKER_TIME) { dropHeadStickerEl(s); scene.remove(s.sprite); holder.sticker = null; if (holder === Coop.localSticker) Coop.localSticker = null; return; }
    headTopWorld(root, mesh, tmpV);
    const crownExtra = holder.wantCrown || (holder === Coop && M.Boss && M.Boss.hasCrown) ? 0.45 : 0;
    const bob = Math.sin(s.t * 4) * 0.08;
    s.sprite.position.set(tmpV.x, tmpV.y + 2.25 + crownExtra + bob + Math.min(s.t, 0.3) * 0.6, tmpV.z);
    // bounce-in: overshoot scale
    let k;
    if (s.t < 0.18) k = (s.t / 0.18) * 1.35;
    else if (s.t < 0.34) k = 1.35 - ((s.t - 0.18) / 0.16) * 0.35;
    else k = 1;
    if (s.t > STICKER_TIME - 0.35) k *= Math.max(0, (STICKER_TIME - s.t) / 0.35);
    // Keep the above-head sticker a moderate, steady on-screen size (~88 px tall),
    // even when the camera is close (e.g. Mars) or far.
    const cam = M.camera;
    const viewH = (M.renderer && M.renderer.domElement.clientHeight) || window.innerHeight || 390;
    const dist = cam.position.distanceTo(s.sprite.position);
    const worldH = 2 * dist * Math.tan(cam.fov * Math.PI / 360);
    const targetPx = viewH <= 480 ? 88 : 104;
    const size = Math.max(0.4, worldH * (targetPx / viewH)) * k;
    s.sprite.scale.set(size, size, 1);
    // Small lift so the sticker sits above the head, then draw it as an HTML
    // image ABOVE the name tags, so words that are part of the artwork
    // (Faaa, AFK, ...) are never covered by the name label.
    const liftPx = viewH <= 480 ? 14 : 16;
    s.sprite.position.y += worldH * (liftPx / viewH);
    s.sprite.visible = false;
    showHeadStickerEl(s, root, targetPx * k);
  }


  /* sticker toast: top-right, under the flag/sound/MEMES/pause buttons, on every screen in the room */
  function placeStickerToasts() {
    const box = $('coopStickerToasts');
    if (!box) return;
    const bar = document.querySelector('.hud-right');
    let top = 64;
    if (bar) {
      const r = bar.getBoundingClientRect();
      if (r.height > 0) top = Math.round(r.bottom + 8);
    }
    box.style.top = top + 'px';
  }
  function showStickerToast(who, sid) {
    const box = $('coopStickerToasts');
    const st = stickerById(sid);
    if (!box || !st) return;
    placeStickerToasts();
    const el = document.createElement('div');
    el.className = 'coop-stk-toast';
    const cap = stickerCaption(st);
    const url = stickerTexture(st).url;
    el.innerHTML = '<img data-sticker="' + esc(st.id) + '" src="' + url + '" alt="">' +
      '<div class="coop-stk-toast-txt">' +
      (cap ? '<span class="coop-stk-toast-cap">' + esc(cap) + '</span>' : '') +
      '<small class="coop-stk-toast-who">' + esc(who || 'Friend') + '</small></div>';
    box.appendChild(el);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(() => el.classList.add('fade'), 3000);
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 3400);
  }

  function sendSticker(sid) {
    if (!Coop.active) return;
    send({ t: 'stk', id: Coop.id, s: sid, eid: newEid() });
    if (Coop.localSticker) { dropHeadStickerEl(Coop.localSticker); scene.remove(Coop.localSticker.sprite); }
    const st = stickerById(sid);
    Coop.localSticker = { sprite: makeStickerSprite(st), t: 0 };
    popSound();
    addFeed({ who: myName(), sticker: sid, me: true });
    showStickerToast(myName(), sid);
  }

  /* ---------------- chat ---------------- */
  function addFeed(item) {
    Coop.chat.push(item);
    if (Coop.chat.length > 40) Coop.chat.shift();
    renderFeed();
    if ($('coopChat').classList.contains('hidden') && !item.me) {
      $('coopChatBtn').classList.add('coop-unread');
    }
  }
  function renderFeed() {
    const feed = $('coopFeed');
    feed.innerHTML = Coop.chat.map(it => {
      if (it.sticker) {
        const st = stickerById(it.sticker);
        const url = st ? stickerTexture(st).url : '';
        return '<div class="coop-msg' + (it.me ? ' me' : '') + '"><b>' + esc(it.who) + '</b><img data-sticker="' + esc(it.sticker) + '" src="' + url + '" alt="' + esc(st ? st.label : '') + '"><span>' + esc(st ? st.label : '') + '</span></div>';
      }
      return '<div class="coop-msg' + (it.me ? ' me' : '') + '"><b>' + esc(it.who) + '</b><span>' + esc(it.text) + '</span></div>';
    }).join('') || '<div class="coop-empty">No messages yet. Send a sticker! 💖</div>';
    feed.scrollTop = feed.scrollHeight;
  }
  function showChatBubble(r, txt) {
    const b = r.tag.querySelector('.coop-bubble');
    b.textContent = txt;
    b.classList.remove('hidden');
    clearTimeout(r.bubbleTimer);
    r.bubbleTimer = setTimeout(() => b.classList.add('hidden'), 4000);
  }
  $('coopChatBtn').onclick = () => {
    $('coopChat').classList.toggle('hidden');
    $('coopChatBtn').classList.remove('coop-unread');
  };
  $('coopChatClose').onclick = () => hideEl('coopChat');
  $('coopClear').onclick = () => { Coop.chat = []; renderFeed(); };
  $('coopChatForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = $('coopChatInput');
    const txt = cleanChat(inp.value);
    if (!txt || !Coop.active) return;
    send({ t: 'chat', id: Coop.id, m: txt, eid: newEid() });
    addFeed({ who: myName(), text: txt, me: true });
    inp.value = '';
    inp.blur();
  });
  renderFeed();

  /* ---------------- TP TO FRIEND ---------------- */
  if ($('coopTp')) $('coopTp').onclick = () => tpToFriend();
  function tpToFriend() {
    let best = null;
    Coop.remotes.forEach(r => { if (r.hasPos && (!best || r.lastSeen > best.lastSeen)) best = r; });
    // prefer the closest friend if several
    if (Coop.remotes.size > 1) {
      let bd = Infinity;
      Coop.remotes.forEach(r => { if (!r.hasPos) return; const d = Math.hypot(r.tx - G.x, r.tz - G.z); if (d < bd) { bd = d; best = r; } });
    }
    // separate arenas: if nobody is here with me, go to a friend who is somewhere else
    const here = [...Coop.remotes.values()].filter(r => r.hasPos && Coop.remoteVisible(r));
    if (here.length) {
      best = here[0];
      let bd = Infinity;
      for (const r of here) { const d = Math.hypot(r.tx - G.x, r.tz - G.z); if (d < bd) { bd = d; best = r; } }
    } else {
      const away = [...Coop.remotes.values()].filter(r => r.hasPos);
      if (away.length) best = away.sort((a, b) => b.lastSeen - a.lastSeen)[0];
    }
    if (!best) { M.toast('📍 No friend in the room yet!'); return; }
    if (G.state !== 'playing') return;
    if (window.__mspAfk && window.__mspAfk.active) { try { window.__mspAfk.exit(false); } catch (e) {} }
    // separate arenas (v53): go to the friend's arena first, then stand next to them
    if (best.ar && !Coop.remoteVisible(best) && window.__mspTpMenu && window.__mspTpMenu.goLocal) {
      const fp = Coop.remotePlace(best) || best.ar;
      window.__mspTpMenu.goLocal(fp === 'classroom' || fp === 'village' ? fp : best.ar, true);
    }
    const B = M.Boss;
    if (B && (B.phase === 'intro' || B.phase === 'carry' || B.phase === 'victory')) return;
    const stage = Math.max(1, best.stage || 1);
    const minKept = W.stages.length ? W.stages[0].id : 1;
    if (stage < minKept || (B && B.inArena)) {
      M.resetRun();
    }
    if (M.bossDebug && M.bossDebug.gotoStage) {
      while (W.nextStageId < stage + 4) M.generateNextStage();
    }
    G.stage = stage;
    const cp = W.platforms.find(p => p.type === 'checkpoint' && p.stage === stage - 1);
    if (cp) G.cp = { x: cp.x, y: cp.y, z: cp.z };
    G.x = best.tx + 0.9; G.y = best.ty + 0.25; G.z = best.tz;
    G.vx = 0; G.vy = 0; G.vz = 0;
    G.onGround = false;
    G.invulnTimer = Math.max(G.invulnTimer, 1.5);
    if (M.bossDebug && M.bossDebug.prune) M.bossDebug.prune(Math.max(0, G.stage - 2));
    playerRoot.position.set(G.x, G.y, G.z);
    M.spawnBurst(G.x, G.y + 1, G.z, 0xd27bff, 26, 7);
    M.spawnBurst(G.x, G.y + 1, G.z, 0xfff36a, 16, 5);
    try { M.AudioSys.sfx('teleport'); } catch (e) {}
    M.toast('📍 Teleported to ' + best.name + '!');
    M.updateHud && M.updateHud();
  }

  /* ---------------- boss sync ---------------- */
  const bossHook = {
    applying: false,
    onDamage(dmg) {
      if (!Coop.active || !M.Boss.win) return;
      send({ t: 'bossDmg', id: Coop.id, dmg, win: M.Boss.win.start, eid: newEid() });
    },
    onStun() {
      if (!Coop.active || !M.Boss.win) return;
      send({ t: 'bossStun', id: Coop.id, win: M.Boss.win.start, eid: newEid() });
    },
    onWin(win, deleted) {
      if (!Coop.active) return;
      send({ t: 'bossWin', id: Coop.id, win, deleted: !!deleted, eid: newEid() });
    }
  };
  window.__coopBoss = bossHook;

  function sameBoss(m) {
    const B = M.Boss;
    return B && B.win && B.root && B.win.start === m.win;
  }
  function remoteBossDamage(m) {
    if (!sameBoss(m)) return;
    const dmg = Math.max(0, Math.min(500, +m.dmg || 0));
    bossHook.applying = true;
    try { M.bossDamage(dmg, 'friend'); } finally { bossHook.applying = false; }
  }
  function remoteBossStun(m) {
    if (!sameBoss(m)) return;
    bossHook.applying = true;
    try { M.bossBottleStun(); } finally { bossHook.applying = false; }
  }
  function remoteBossWin(m) {
    const B = M.Boss;
    if (sameBoss(m) && B.phase !== 'victory') {
      bossHook.applying = true;
      // friend's win: show the celebration, but do not add coins/crown to YOUR save (js/saves.js)
      window.__mspRemoteVictory = true;
      try { B.hp = 0; M.bossStartVictory(!!m.deleted); } finally { bossHook.applying = false; }
      setTimeout(() => { window.__mspRemoteVictory = false; }, 8000);
      M.toast('👑 Your friend helped beat the boss!');
    } else if (B && B.win && B.win.start === m.win) {
      // already celebrating
    } else {
      if (B && m.win != null) B.defeated.add(m.win);
      M.toast('👑 Your friend beat the boss!');
    }
  }

  /* ---------------- per-frame ---------------- */
  // Local shock-eyes state, published so friends see the same pop-out eyes.
  const shockSync = { n: 0, was: false };
  function shockFields() {
    try {
      const mw = window.__mspArenas && window.__mspArenas.marsWorld;
      const sh = mw && mw.shock;
      const on = !!(sh && sh.t > 0);
      if (on && !shockSync.was) shockSync.n++;
      shockSync.was = on;
      if (!on) return { sh: 0, sn: shockSync.n };
      return { sh: r2(Math.max(0.01, sh.dur - sh.t)), sd: r2(sh.dur), sn: shockSync.n };
    } catch (e) { return {}; }
  }

  /* ---- separate arenas (v53): each player can be in a different arena ----
     ar = arena id, pl = place (school / classroom / village inside the school arena).
     Missing ar (older clients) = same arena as me. */
  const PLACE_LABEL = { parkour: '🏃 Parkour', school: '🏫 School', classroom: '📚 Classroom', village: '🏘️ Village', newyear: '🎄 New Year school', mars: '🚀 Mars', pvp: '⚔️ PvP', archery: '🏹 Archery', end: '🟣 The End' };
  function myArena() { try { return (Coop.getArena && Coop.getArena()) || 'parkour'; } catch (e) { return 'parkour'; } }
  function placeFor(ar, x, z) {
    if (ar === 'village') return 'village';
    if (ar !== 'school') return ar;
    if (x <= -3.4 && x >= -16.5 && z <= -2.5 && z >= -21) return 'classroom';
    if (x >= 15.5) return 'village';
    return 'school';
  }
  Coop.myArena = myArena;
  Coop.myPlace = () => placeFor(myArena(), G.x, G.z);
  Coop.placeLabel = (pl) => PLACE_LABEL[pl] || pl || '';
  Coop.remotePlace = (r) => r.pl || (r.ar ? placeFor(r.ar, r.tx, r.tz) : null);
  Coop.sameArena = (r) => {
    if (!r || !r.ar) return true; // older client: assume same arena
    const ra = r.ar === 'village' ? 'school' : r.ar;
    return ra === myArena();
  };
  // School, Classroom and Village are one connected world, so friends there see each other.
  Coop.remoteVisible = (r) => Coop.sameArena(r);

  function localPacket() {
    const p = M.playerMesh();
    return {
      t: 's', id: Coop.id, name: myName(), char: myChar(), skin: mySkin(),
      x: r2(G.x), y: r2(G.y), z: r2(G.z), f: r2(G.facing), vy: r2(G.vy), g: G.onGround ? 1 : 0,
      st: G.stage, cr: M.Boss && M.Boss.hasCrown ? 1 : 0,
      sc: r2(p ? p.scale.x : 1), fl: G.bottle ? 1 : 0,
      ck: G.crouch ? 1 : 0,
      ar: myArena(), pl: Coop.myPlace(),
      ...(window.__mspBand && window.__mspBand.packetFields ? window.__mspBand.packetFields() : {}),
      ...shockFields()
    };
  }

  let lastFrame = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - lastFrame) / 1000;
    lastFrame = now;
    if (!(dt > 0)) dt = 0.016;
    dt = Math.min(dt, 0.1);
    const time = now / 1000;

    if (Coop.active) {
      // send state
      const sendGap = Coop.remotes.size >= 4 ? 110 : SEND_INTERVAL;
      if (now - Coop.lastSend >= sendGap && G.state !== 'menu') {
        Coop.lastSend = now;
        send(localPacket());
      } else if (now - Coop.lastBeat >= HEARTBEAT_MS) {
        Coop.lastBeat = now;
        sendHello();
      }
      // timeouts
      let changed = false;
      Coop.remotes.forEach((r, id) => {
        if (now - r.lastSeen > TIMEOUT_MS) { removeRemote(r); Coop.remotes.delete(id); changed = true; }
      });
      if (changed) refreshRoomView();

      // remote players
      Coop.remotes.forEach(r => {
        animateRemote(r, dt, time);
        updateSticker(r, r.root, r.mesh, dt);
        // name tag
        if (r.hasPos && G.state !== 'menu' && r.root.visible) {
          headTopWorld(r.root, r.mesh, tmpV);
          tmpV.y += (r.wantCrown ? 1.0 : 0.7);
          const s = projectToScreen(tmpV);
          if (s.behind) r.tag.style.display = 'none';
          else {
            r.tag.style.display = '';
            r.tag.style.transform = 'translate(-50%,-100%) translate(' + Math.round(s.x) + 'px,' + Math.round(s.y) + 'px)';
          }
        } else r.tag.style.display = 'none';
      });
      if (Coop.localSticker) updateSticker(Coop.localSticker, playerRoot, M.playerMesh(), dt);
    }
    updatePill();
  }
  requestAnimationFrame(frame);

  // Initialize Emotes & Co-op Hub Arenas
  initEmotes(M, Coop);
  initArenas(M, Coop);
  initLift(M, Coop); // player pick-up (js/lift.js)
  initBand(M, Coop); // band group dances (js/band.js)
  initTpMenu(M, Coop); // universal TP location menu (js/tpmenu.js)
  initFireworks2027(M, Coop); // infinite 2027 fireworks (js/fireworks2027.js)

  // ---- co-op memes (v53): a meme button pressed by one player is heard by everyone in the room ----
  const MEME_COOLDOWN_MS = 1000;      // per player, light spam protection
  let lastMemeSent = 0;
  const lastMemeFrom = new Map();     // sender id -> time of last meme played
  const memeLog = [];                // debug: memes received from friends
  M.onLocalMemePress = (m) => {
    if (!Coop.active || !Coop.client) return;
    const now = performance.now();
    if (now - lastMemeSent < MEME_COOLDOWN_MS) { Coop.stats.memeThrottled = (Coop.stats.memeThrottled || 0) + 1; return; }
    lastMemeSent = now;
    send({ t: 'meme', id: Coop.id, m, eid: newEid() });
  };
  function showMemeToast(who, m) {
    let box = $('coopMemeToasts');
    if (!box) {
      box = document.createElement('div');
      box.id = 'coopMemeToasts';
      box.style.cssText = 'position:fixed;z-index:41;left:0;right:0;top:58%;display:flex;flex-direction:column;align-items:center;gap:4px;pointer-events:none';
      document.body.appendChild(box);
    }
    const el = document.createElement('div');
    el.className = 'toast-item coop-meme-toast';
    el.style.transition = 'opacity .3s ease';
    el.textContent = '🔊 ' + who + ': ' + m;
    box.appendChild(el);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(() => { el.style.opacity = '0'; }, 2400);
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 2800);
  }
  Coop.onPacketType('meme', (m) => {
    const label = typeof m.m === 'string' ? m.m : '';
    if (!M.MEMES || !M.MEMES.includes(label)) return;
    const now = performance.now();
    const prev = lastMemeFrom.get(m.id) || 0;
    if (now - prev < MEME_COOLDOWN_MS - 100) { Coop.stats.memeDropped = (Coop.stats.memeDropped || 0) + 1; return; }
    lastMemeFrom.set(m.id, now);
    const r = Coop.remotes.get(m.id);
    const who = (r && r.name) || 'Friend';
    let played = false;
    try { played = !!M.playRemoteMeme(label, who); } catch (e) {}
    showMemeToast(who, label);
    memeLog.push({ from: who, m: label, played, muted: !!M.AudioSys.muted, voiceOn: !!M.voiceOn, at: Date.now() });
    if (memeLog.length > 30) memeLog.shift();
  });

  // debug/testing helpers
  Coop.debug = {
    memeLog: () => memeLog.slice(),
    remotes: () => [...Coop.remotes.values()].map(r => ({ id: r.id, name: r.name, char: r.char, skin: r.skin, x: r.root.position.x, y: r.root.position.y, z: r.root.position.z, stage: r.stage, sticker: !!r.sticker })),
    platforms: () => W.platforms.filter(p => p.stage <= 1).map(p => [r2(p.x), r2(p.y), r2(p.z), p.stage, p.type]),
    sendSticker, tpToFriend, leaveRoom
  };
}
