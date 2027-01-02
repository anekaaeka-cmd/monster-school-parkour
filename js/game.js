// Monster School Infinite Parkour — 3D Roblox-Style Obby Overhaul
const $ = (id) => document.getElementById(id);
import * as THREE from '../vendor/three.module.js';
import { initParkour2 } from './parkour2.js';

/* ------------------------------------------------------------------ */
/* Storage & Keybinds                                                  */
/* ------------------------------------------------------------------ */
const store = {
  get(k, d) { try { const v = localStorage.getItem('msp_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('msp_' + k, JSON.stringify(v)); } catch (e) {} }
};

const DEFAULT_KEYS = {
  forward: 'KeyW',
  back: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  jump: 'Space',
  run: 'ShiftLeft',
  ability: 'KeyE',
  bottle: 'KeyF',
  flyDown: 'KeyC',
  flyToggle: 'KeyR',
  block: 'KeyQ',
  memes: 'KeyB',
  checkpoint: 'Home',
  zoomIn: 'PageUp',
  zoomOut: 'PageDown',
  pause: 'End'
};
const KEY_LABELS = {
  forward: 'Move Forward',
  back: 'Move Back',
  left: 'Move Left',
  right: 'Move Right',
  jump: 'Jump',
  run: 'Run / Sprint',
  ability: 'Use Ability',
  bottle: 'Bottle Flip',
  flyDown: 'Fly Down (while flying)',
  flyToggle: 'Fly On / Off (Wither Skeleton, Herobrine)',
  block: 'Take / Place Block (Enderman, Herobrine)',
  memes: 'Open Memes',
  checkpoint: 'Return to Checkpoint',
  zoomIn: 'Zoom Camera In',
  zoomOut: 'Zoom Camera Out',
  pause: 'Pause Menu'
};
let keybinds = Object.assign({}, DEFAULT_KEYS, store.get('keybinds', {}));
if (keybinds.flyToggle === 'KeyV') keybinds.flyToggle = 'KeyR'; // V is now the 1st/3rd person view toggle
function saveKeybinds() { store.set('keybinds', keybinds); }
function prettyKey(code) {
  if (!code) return '?';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  const map = {
    Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'R-Shift',
    ControlLeft: 'Ctrl', ControlRight: 'R-Ctrl', AltLeft: 'Alt',
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
    PageUp: 'PgUp', PageDown: 'PgDn', Home: 'Home', End: 'End', Escape: 'Esc', Enter: 'Enter'
  };
  return map[code] || code;
}

/* ------------------------------------------------------------------ */
/* English UI strings                                                  */
/* ------------------------------------------------------------------ */
const T = {
  en: {
    play: 'PLAY', characters: 'CHARACTERS', music: 'MUSIC', memes: 'MEMES', controls: 'CONTROLS',
    best: 'Best', bestStage: 'Best Stage', totalCoins: 'Total coins',
    character: 'Character', chooseCharacter: 'CHOOSE CHARACTER', select: 'SELECT',
    musicTitle: 'MONSTER SCHOOL MUSIC', uploadMusic: 'Upload your own music', stopMusic: 'STOP MUSIC',
    volume: 'Volume', voice: 'Say memes with a voice',
    controlsTitle: 'CONTROLS & KEYBINDS',
    controlsNote: 'Click any key button and press a new key to customize it. Arrow keys also move, and Esc / P also pause.',
    resetKeys: 'RESET DEFAULTS',
    paused: 'PAUSED', resume: 'RESUME', restart: 'RESTART FROM STAGE 1', toCheckpoint: 'BACK TO CHECKPOINT',
    mainMenu: 'MAIN MENU', distance: 'Distance',
    sub: 'Endless 3D Roblox-style obby parkour!',
    jump: 'JUMP', run: 'RUN', ability: 'ABILITY', cooldown: 'Ability is still charging!',
    noAbility: 'Zombie Pigman has no special ability, but can do a BOTTLE FLIP!',
    builtIn: 'Built-in music', uploaded: 'Your music', nowPlaying: 'Now playing', nothing: 'Music is off',
    off: 'No music', trackSchool: 'School Run', trackNether: 'Nether Hops', trackEnd: 'Ender Party', trackChill: 'Slime Chill',
    newRecord: '🏆 NEW RECORD!',
    fell: 'Fell into the void!', lava: 'Touched glowing lava!', sweeper: 'Knocked off by a spinning bar!',
    tip: 'Respawning at your last checkpoint...',
    selected: 'Selected', uploadFail: 'Could not open this file 😕',
    biomes: ['Schoolyard', 'Classroom', 'Enchanted Forest', 'Desert Temple', 'Snowy Peaks', 'The Nether', 'The End'],
    ab: {
      Ghast: ['FIREBALL', 'Always flies! Move up and down with UP / DOWN (Space / C). Ability: shoots a fireball that clears hazards ahead. Everyone can do a BOTTLE FLIP!'],
      Creeper: ['EXPLODE', 'Walks normally, with a cute hopping bounce! Ability EXPLODE: a huge explosive jump. Creeper blows up, its head flies far forward and stops, then Creeper reassembles there!'],
      'Zombie Pigman': ['No special ability', 'Zombie Pigman has no special ability, but can do a cool BOTTLE FLIP and wear pixel sunglasses!'],
      'Wither Skeleton': ['HACK', 'Can fly (FLY button or V). Ability HACK: eyes turn green, hazards turn off and green hack blocks appear! Can flip 10 bottles!'],
      Slime: ['SIZE', 'High jumps! Ability SIZE: changes between normal, BIG and small. Boing!'],
      Enderman: ['TELEPORT', 'Ability: teleports forward with purple sparks! Can also take one parkour block (BLOCK button or Q) and place it again. Blocks always come back.'],
      Zombie: ['BOTTLE FLIP', 'Ability: BOTTLE FLIP! The bottle spins and lands, then Zombie puts on cool pixel sunglasses!'],
      Skeleton: ['ARROW', 'Ability: shoots an arrow from its bow that clears hazards ahead!'],
      Herobrine: ['POWERS', 'Loser / god! Very strong jump and almost every ability: fireball, explode, hack, size, teleport, block, arrow and fly. Press POWERS to choose!']
    }
  }
};
const t = (k) => T.en[k];

function isTouchDevice() {
  return ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || window.matchMedia('(pointer: coarse)').matches;
}

/* ------------------------------------------------------------------ */
/* Deterministic RNG                                                   */
/* ------------------------------------------------------------------ */
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let r = Math.imul(a ^ (a >>> 15), 1 | a);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/* Audio: synthesized music and sound effects                          */
/* ------------------------------------------------------------------ */
const AudioSys = {
  ctx: null, master: null, musicGain: null, sfxGain: null,
  muted: store.get('muted', false), volume: store.get('volume', 0.7),
  track: store.get('track', 'school'), customAudio: null, customName: '',
  timer: null, nextTime: 0, step: 0, noiseBuf: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.connect(this.master);
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.connect(this.master);
    const len = this.ctx.sampleRate * 1;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.apply();
    if (this.ctx.state === 'suspended') this.ctx.resume();
  },
  apply() {
    if (!this.master) return;
    this.master.gain.value = this.muted ? 0 : 1;
    this.musicGain.gain.value = this.volume * 0.55;
    this.sfxGain.gain.value = 0.9;
    if (this.customAudio) this.customAudio.muted = this.muted;
    if (this.customAudio) this.customAudio.volume = this.volume;
    this.syncFileVolume();
    if (!this.muted && this.fileAudio && this.fileAudio.paused && /^music[1-9]$/.test(this.track) && this.unlockedMusic) this.playFileTrack(this.track);
  },
  setMuted(m) { this.muted = m; store.set('muted', m); this.apply(); updateMuteIcons(); },
  tone(freq, time, dur, type = 'square', vol = 0.2, dest = null, slide = 0) {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, time);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), time + dur);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(vol, time + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    o.connect(g); g.connect(dest || this.sfxGain);
    o.start(time); o.stop(time + dur + 0.05);
  },
  noise(time, dur, vol = 0.3, freq = 1000, type = 'lowpass') {
    if (!this.ctx) return;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    s.connect(f); f.connect(g); g.connect(this.sfxGain);
    s.start(time); s.stop(time + dur + 0.05);
  },
  sfx(name) {
    if (!this.ctx || this.muted) return;
    const n = this.ctx.currentTime;
    switch (name) {
      case 'jump': this.tone(300, n, 0.16, 'square', 0.14, null, 280); break;
      case 'coin': this.tone(988, n, 0.08, 'square', 0.12); this.tone(1319, n + 0.07, 0.16, 'square', 0.12); break;
      case 'checkpoint': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, n + i * 0.08, 0.22, 'triangle', 0.2)); break;
      case 'click': this.tone(700, n, 0.06, 'square', 0.1); break;
      case 'hit': this.noise(n, 0.32, 0.45, 600); this.tone(160, n, 0.35, 'sawtooth', 0.22, null, -100); break;
      case 'fall': this.tone(560, n, 0.55, 'sawtooth', 0.18, null, -480); break;
      case 'fire': this.noise(n, 0.35, 0.32, 1800, 'bandpass'); this.tone(400, n, 0.3, 'sawtooth', 0.12, null, -220); break;
      case 'boom': this.noise(n, 0.65, 0.7, 400); this.tone(95, n, 0.5, 'sine', 0.45, null, -50); break;
      case 'sword': this.noise(n, 0.16, 0.28, 4000, 'highpass'); this.tone(1200, n, 0.12, 'triangle', 0.14, null, -600); break;
      case 'bow': this.tone(900, n, 0.1, 'triangle', 0.15, null, -500); this.noise(n, 0.12, 0.15, 3000, 'highpass'); break;
      case 'teleport': this.tone(220, n, 0.3, 'sine', 0.24, null, 1100); this.tone(1300, n + 0.09, 0.22, 'sine', 0.12, null, -800); break;
      case 'bounce': this.tone(200, n, 0.28, 'sine', 0.28, null, 480); break;
      case 'wither': this.tone(110, n, 0.7, 'sawtooth', 0.18, null, -35); this.tone(116, n, 0.7, 'sawtooth', 0.18, null, -35); break;
      case 'thunder': this.noise(n, 0.85, 0.6, 900); this.tone(60, n, 0.8, 'sawtooth', 0.26, null, -20); break;
      case 'bottle': this.tone(800, n, 0.08, 'sine', 0.15); this.tone(1040, n + 0.11, 0.08, 'sine', 0.15); this.tone(1360, n + 0.22, 0.12, 'sine', 0.15); break;
      case 'crumble': this.noise(n, 0.18, 0.26, 900); break;
      case 'meme': this.tone(440, n, 0.1, 'square', 0.1); this.tone(660, n + 0.1, 0.12, 'square', 0.1); break;
    }
  },
  fileAudio: null, fileSrc: '', duckUntil: 0, unlockedMusic: false,
  musicUrl(file) {
    const emb = window.__MSP_AUDIO;
    if (emb && emb[file]) return emb[file];
    if (emb) return 'monster-school-parkour/audio/' + file;
    return 'audio/' + file;
  },
  normalizeTrack() {
    const legacy = { school: 'music1', nether: 'music2', end: 'music3', chill: 'music4' };
    if (legacy[this.track]) this.track = legacy[this.track];
  },
  ensureFileAudio() {
    if (this.fileAudio) return this.fileAudio;
    const a = new Audio();
    a.loop = true;
    a.preload = 'none';
    a.playsInline = true;
    this.fileAudio = a;
    return a;
  },
  musicLevel() {
    if (this.muted) return 0;
    let v = this.volume * 0.72;
    if (typeof G !== 'undefined' && G && G.state === 'wasted') v *= 0.28;
    else if (performance.now() < this.duckUntil) v *= 0.28;
    return Math.max(0, Math.min(1, v));
  },
  syncFileVolume() {
    const a = this.fileAudio;
    if (!a) return;
    a.muted = this.muted;
    a.volume = this.musicLevel();
    if (this.muted && !a.paused) a.pause();
  },
  playFileTrack(id) {
    const n = id.replace('music', '');
    const file = 'music-' + n + '.mp3';
    const a = this.ensureFileAudio();
    const url = this.musicUrl(file);
    if (this.fileSrc !== url) {
      a.pause();
      a.src = url;
      this.fileSrc = url;
    }
    this.syncFileVolume();
    if (this.muted) { a.pause(); return; }
    const p = a.play();
    if (p && p.catch) p.catch(() => {});
  },
  startMusic() {
    this.stopSequencer();
    this.normalizeTrack();
    if (this.track === 'off') { this.stopCustom(); if (this.fileAudio) this.fileAudio.pause(); return; }
    if (this.track.startsWith('custom:')) return;
    this.stopCustom();
    if (/^music[1-9]$/.test(this.track)) this.playFileTrack(this.track);
  },
  stopSequencer() { if (this.timer) { clearInterval(this.timer); this.timer = null; } },
  stopCustom() { if (this.customAudio) { this.customAudio.pause(); } },
  stopAll() { this.stopSequencer(); this.stopCustom(); if (this.fileAudio) this.fileAudio.pause(); },
  duckMusic(ms) {
    this.duckUntil = performance.now() + ms;
    this.syncFileVolume();
    setTimeout(() => this.syncFileVolume(), ms + 30);
  },
  schedule() {
    if (!this.ctx) return;
    const song = SONGS[this.track] || SONGS.school;
    const spb = 60 / song.bpm / 2;
    while (this.nextTime < this.ctx.currentTime + 0.25) {
      this.playStep(song, this.step, this.nextTime, spb);
      this.nextTime += spb;
      this.step = (this.step + 1) % song.lead.length;
    }
  },
  playStep(song, i, time, spb) {
    const m = this.musicGain;
    const lead = song.lead[i];
    if (lead) this.tone(midi(lead), time, spb * 0.9, song.leadType, 0.16, m);
    const bass = song.bass[i % song.bass.length];
    if (bass) this.tone(midi(bass), time, spb * 0.85, 'triangle', 0.3, m);
    if (song.drums) {
      const d = i % 8;
      if (d === 0 || d === 4) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.frequency.setValueAtTime(150, time); o.frequency.exponentialRampToValueAtTime(40, time + 0.15);
        g.gain.setValueAtTime(0.5, time); g.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
        o.connect(g); g.connect(m); o.start(time); o.stop(time + 0.2);
      }
      if (d === 2 || d === 6) this.noiseM(time, 0.12, 0.25, 1800, 'highpass');
      if (d % 2 === 1) this.noiseM(time, 0.04, 0.08, 7000, 'highpass');
    }
  },
  noiseM(time, dur, vol, freq, type) {
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(vol, time); g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    s.connect(f); f.connect(g); g.connect(this.musicGain);
    s.start(time); s.stop(time + dur + 0.02);
  }
};
function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

const SONGS = {
  school: { bpm: 132, leadType: 'square', drums: true,
    lead: [72,0,76,0,79,0,76,0, 74,0,77,0,81,0,77,0, 76,0,79,0,84,0,79,0, 74,76,77,79, 81,0,0,0,
           72,0,76,0,79,0,84,0, 83,0,79,0,76,0,79,0, 81,0,77,0,74,0,77,0, 72,0,0,0, 76,74,72,0],
    bass: [48,0,48,0,55,0,48,0, 50,0,50,0,57,0,50,0, 52,0,52,0,59,0,52,0, 53,0,55,0,53,0,50,0] },
  nether: { bpm: 120, leadType: 'sawtooth', drums: true,
    lead: [64,0,63,0,64,0,67,0, 66,0,64,0,63,0,59,0, 64,0,63,0,64,0,71,0, 70,0,67,0,66,0,63,0,
           64,67,66,63, 64,0,59,0, 57,0,59,0,63,0,66,0, 64,0,0,0, 63,0,0,0],
    bass: [40,40,0,40, 40,0,41,0, 40,40,0,40, 43,0,42,0] },
  end: { bpm: 110, leadType: 'triangle', drums: true,
    lead: [69,0,72,0,76,0,0, 74,0,72,0,71,0,0, 69,0,72,0,77,0,76,0, 74,0,71,0,68,0,71,0,
           69,0,76,0,81,0,79,0, 77,0,76,0,74,0,72,0, 71,0,74,0,77,0,74,0, 69,0,0,0, 68,0,0,0],
    bass: [45,0,0,45, 52,0,45,0, 41,0,0,41, 48,0,43,0] },
  chill: { bpm: 96, leadType: 'sine', drums: false,
    lead: [67,0,71,0,74,0,71,0, 69,0,72,0,76,0,72,0, 67,0,71,0,74,0,79,0, 78,0,74,0,71,0,0,0,
           72,0,76,0,79,0,76,0, 71,0,74,0,79,0,74,0, 69,0,72,0,76,0,72,0, 67,0,0,0, 62,0,0,0],
    bass: [48,0,0,0,55,0,0,0, 45,0,0,0,52,0,0,0, 43,0,0,0,50,0,0,0, 48,0,0,0,50,0,55,0] }
};

/* ------------------------------------------------------------------ */
/* Three.js setup                                                      */
/* ------------------------------------------------------------------ */
const container = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x7cc8f8);
scene.fog = new THREE.Fog(0x7cc8f8, 90, 260);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 600);

const hemi = new THREE.HemisphereLight(0xffffff, 0x6f7f68, 1.55);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff6e0, 1.85);
sun.position.set(12, 26, 16);
scene.add(sun);
const fill = new THREE.DirectionalLight(0xd0e8ff, 0.65);
fill.position.set(-14, 10, -10);
scene.add(fill);

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const matCache = new Map();
function mat(color, opts) {
  const key = color + (opts ? JSON.stringify(opts) : '');
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshLambertMaterial(Object.assign({ color }, opts || {})));
  return matCache.get(key);
}
function cube(parent, x, y, z, sx, sy, sz, color, opts) {
  const m = new THREE.Mesh(boxGeo, (color && color.isMaterial) ? color : mat(color, opts));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  parent.add(m);
  return m;
}

/* ------------------------------------------------------------------ */
/* Crisp Minecraft Pixel Texture Helpers                               */
/* ------------------------------------------------------------------ */
function pixelTex(rows, palette) {
  const h = rows.length, w = rows[0].length;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      g.fillStyle = palette[ch] || '#ff00ff';
      g.fillRect(x, y, 1, 1);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const texMatCache = new Map();
function texMat(rows, palette, key, opts) {
  if (key && texMatCache.has(key)) return texMatCache.get(key);
  const MatCls = (opts && opts.basic) ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial;
  const cleanOpts = Object.assign({ map: pixelTex(rows, palette) }, opts || {});
  delete cleanOpts.basic;
  const m = new MatCls(cleanOpts);
  if (key) texMatCache.set(key, m);
  return m;
}
function noiseMat(w, h, colors, seed, weights, opts) {
  const key = 'n' + w + 'x' + h + colors.join('') + seed + (opts ? JSON.stringify(opts) : '');
  if (texMatCache.has(key)) return texMatCache.get(key);
  const rnd = mulberry32(seed);
  const rows = [];
  const total = weights ? weights.reduce((a, b) => a + b, 0) : colors.length;
  for (let y = 0; y < h; y++) {
    let row = '';
    for (let x = 0; x < w; x++) {
      let r = rnd() * total, i = 0;
      if (weights) { while (i < weights.length - 1 && r > weights[i]) { r -= weights[i]; i++; } }
      else i = Math.floor(rnd() * colors.length);
      row += String.fromCharCode(97 + i);
    }
    rows.push(row);
  }
  const pal = {};
  colors.forEach((c, i) => pal[String.fromCharCode(97 + i)] = c);
  const m = new THREE.MeshLambertMaterial(Object.assign({ map: pixelTex(rows, pal) }, opts || {}));
  texMatCache.set(key, m);
  return m;
}
function tbox(parent, x, y, z, sx, sy, sz, base, faces) {
  faces = faces || {};
  const b = base;
  const m = new THREE.Mesh(boxGeo, [faces.right || b, faces.left || b, faces.top || b, faces.bottom || b, faces.front || b, faces.back || b]);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  parent.add(m);
  return m;
}

/* ---- knee joints: split every leg into thigh + shin so the victory kneel can bend at the knee ---- */
let LEG_GEO_UPPER = null, LEG_GEO_LOWER = null;
function legHalfGeometry(upper) {
  const geo = boxGeo.clone();
  const uv = geo.attributes.uv, nrm = geo.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(nrm.getY(i)) < 0.5) {
      const v = uv.getY(i);
      uv.setY(i, upper ? 0.5 + v * 0.5 : v * 0.5);
    }
  }
  uv.needsUpdate = true;
  return geo;
}
function splitLegsAtKnees(parts) {
  if (!parts || !parts.legs) return;
  if (!LEG_GEO_UPPER) { LEG_GEO_UPPER = legHalfGeometry(true); LEG_GEO_LOWER = legHalfGeometry(false); }
  for (const leg of parts.legs) {
    if (leg.userData.knee) continue;
    const mesh = leg.children.find(o => o.isMesh);
    if (!mesh) continue;
    const L = mesh.scale.y, sx = mesh.scale.x, sz = mesh.scale.z;
    const half = L / 2;
    const ov = Math.min(0.04, half * 0.15);
    leg.remove(mesh);
    const thigh = new THREE.Mesh(LEG_GEO_UPPER, mesh.material);
    thigh.scale.set(sx, half + ov, sz);
    thigh.position.set(0, -(half + ov) / 2, 0);
    leg.add(thigh);
    const knee = new THREE.Group();
    knee.position.set(0, -half, 0);
    leg.add(knee);
    const shin = new THREE.Mesh(LEG_GEO_LOWER, mesh.material);
    shin.scale.set(sx, half + ov, sz);
    shin.position.set(0, -(half + ov) / 2 + ov * 0.5, 0);
    knee.add(shin);
    leg.userData.knee = knee;
    leg.userData.legLen = L;
    leg.userData.legThick = Math.min(sx, sz);
  }
}

function tlimb(parent, x, y, z, sx, sy, sz, base, faces) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, z);
  parent.add(pivot);
  tbox(pivot, 0, -sy / 2, 0, sx, sy, sz, base, faces);
  return pivot;
}
function eyePatch(parent, x, y, z, sx, sy, rows, palette, parts, basic) {
  const MatCls = basic ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new MatCls({ map: pixelTex(rows, palette), transparent: true }));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, 1);
  parent.add(m);
  parts.eyes.push(m);
  return m;
}

/* ------------------------------------------------------------------ */
/* Characters — Faithfully Matching Reference Monster School Photo     */
/* ------------------------------------------------------------------ */
const CHARACTERS = ['Ghast', 'Creeper', 'Zombie Pigman', 'Wither Skeleton', 'Slime', 'Enderman', 'Zombie', 'Skeleton', 'Herobrine'];
const AB_ICON = { Ghast: '🔥', Creeper: '💥', 'Zombie Pigman': '🚫', 'Wither Skeleton': '💻', Slime: '🟢', Enderman: '🟣', Zombie: '🍾', Skeleton: '🏹', Herobrine: '⚡' };
const AB_LABEL = { Ghast: 'FIREBALL', Creeper: 'EXPLODE', 'Zombie Pigman': 'NO ABILITY', 'Wither Skeleton': 'HACK', Slime: 'SIZE', Enderman: 'TELEPORT', Zombie: 'BOTTLE FLIP', Skeleton: 'ARROW', Herobrine: 'POWERS' };
const AB_CD = { Ghast: 5, Creeper: 6.5, 'Zombie Pigman': 4.5, 'Wither Skeleton': 8, Slime: 4, Enderman: 5, Zombie: 6, Skeleton: 4.5, Herobrine: 7.5 };

const CREEPER_PAL = ['#46bf36', '#5ad448', '#2f9922', '#73e45f', '#217316', '#8eed7b', '#3aa82c'];
const GHAST_PAL = ['#ededed', '#e5e5e5', '#f2f2f2', '#dcdcdc', '#e8e8e8'];
const ZOMBIE_SKIN = ['#4d913c', '#417e32', '#5ca249', '#366b28', '#529841'];
const CYAN_SHIRT = ['#00a8a8', '#00b6b6', '#009696', '#0abdbd', '#00a0a0'];
const INDIGO_PANTS = ['#3f34a1', '#483cb3', '#352b8c', '#4338aa', '#392f96'];
const STEVE_SKIN = ['#c68f6a', '#ba825e', '#d09a75', '#ad7653', '#c08964'];
const STEVE_HAIR = ['#3b2210', '#2e1a0b', '#462a16', '#331d0d'];
const SKEL_BONE = ['#cccccc', '#bebebe', '#d6d6d6', '#b0b0b0', '#c5c5c5'];
const WITHER_BONE = ['#282828', '#333333', '#1e1e1e', '#3e3e3e', '#232323'];
const ENDER_BLK = ['#101010', '#181818', '#0a0a0a', '#1f1f1f', '#131313'];

function makeCharacter(name) {
  const g = new THREE.Group();
  const parts = { legs: [], arms: [], eyes: [], tentacles: [], extra: {} };

  if (name === 'Ghast') {
    // Classic Minecraft Ghast: bright clean white 16x16 cube, TWO CLEARLY SEPARATE dark horizontal eyes,
    // soft gray tear streaks, side gill lines, centered horizontal mouth, 9 thin hanging tentacles.
    const bodyBase = noiseMat(16, 16, GHAST_PAL, 11, [4, 3, 3, 2, 3]);
    const ghastFace = texMat([
      'aAaAaaAaAAaAaAaA',
      'aAabAaAaaAabAaAa',
      'aAbbaAaAaAabbAaA',
      'AaAaAaAaAaAaAaAa',
      'aAaccccAaccccAaA',
      'acDDDDcaacDDDDca',
      'aAabbcaAaabbcaAa',
      'aAabAaAaAabAaAaA',
      'aAabAaAaAabAaAaA',
      'bbbAaAaAaAaAAbbb',
      'aAaAaAaAaAaAaAaA',
      'bbbAaAaAaAaAAbbb',
      'aAaAacDDDDcaAaAa',
      'bbAaAaAaAaAaAAbb',
      'aAaAaAaAaAaAaAaA',
      'AaAaAaAaAaAaAaAa'
    ], {
      a: '#ececec', A: '#e4e4e4', b: '#bebebe', c: '#d0d0d0', D: '#505050'
    }, 'ghast_face_v2');

    const ghastSide = texMat([
      'aAaAaAaAaAaAaAaA',
      'AaAaAaAaAaAaAaAa',
      'aAaAaAaAaAaAaAaA',
      'AaAaAaAaAaAaAaAa',
      'aAaAaAaAaAaAaAaA',
      'AaAaAaAaAaAaAaAa',
      'aAaAaAaAaAaAaAaA',
      'AaAaAaAaAaAaAaAa',
      'aAaAaAaAaAaAaAaA',
      'bbbAaAaAaAaAabbb',
      'aAaAaAaAaAaAaAaA',
      'bbbAaAaAaAaAabbb',
      'AaAaAaAaAaAaAaAa',
      'bbAaAaAaAaAaAabb',
      'aAaAaAaAaAaAaAaA',
      'AaAaAaAaAaAaAaAa'
    ], { a: '#ececec', A: '#e3e3e3', b: '#c2c2c2' }, 'ghast_side_v2');

    const S = 1.92;
    const bodyY = 1.96;
    const body = tbox(g, 0, bodyY, 0, S, S, S, bodyBase, { front: ghastFace, left: ghastSide, right: ghastSide });
    parts.head = body;

    // Two SEPARATE eye patches for meme eye-bulge (never merged!)
    eyePatch(g, -S * (4.0 / 16), bodyY + S * (2.5 / 16), S / 2 + 0.008, S * (4 / 16), S * (1 / 16), ['DDDD'], { D: '#505050' }, parts);
    eyePatch(g,  S * (4.0 / 16), bodyY + S * (2.5 / 16), S / 2 + 0.008, S * (4 / 16), S * (1 / 16), ['DDDD'], { D: '#505050' }, parts);

    // 9 classic staggered hanging tentacles
    const tentMat = noiseMat(2, 10, ['#e4e4e4', '#dadada', '#ececec'], 19);
    const tSpecs = [
      [-0.62, -0.58, 0.92], [0.00, -0.62, 1.05], [0.62, -0.58, 0.88],
      [-0.34,  0.02, 1.02], [0.34,  0.02, 0.95], [-0.62, 0.56, 0.82],
      [ 0.00,  0.58, 1.08], [0.62,  0.56, 0.85], [ 0.00, -0.02, 0.78]
    ];
    tSpecs.forEach(([tx, tz, len]) => {
      const p = tlimb(g, tx, bodyY - S / 2 + 0.04, tz, 0.21, len, 0.21, tentMat);
      parts.tentacles.push(p);
    });
    g.userData.gameplayScale = 0.74;
    g.userData.floatOffset = 0.08;
  }

  else if (name === 'Creeper') {
    const bodyBase = noiseMat(8, 12, CREEPER_PAL, 21, [4, 4, 3, 3, 2, 2, 3]);
    const headBase = noiseMat(8, 8, CREEPER_PAL, 22, [4, 4, 3, 3, 2, 2, 3]);
    const legBase = noiseMat(4, 6, CREEPER_PAL, 23, [4, 4, 3, 3, 2, 2, 3]);
    const creeperFace = texMat([
      'aAbBcAdA',
      'bAcAaDbC',
      'aKKaAKKa',
      'bKKcAKKb',
      'cAdKKaAb',
      'aAKKKKAc',
      'bAKKKKAb',
      'aAKabKAa'
    ], {
      a: '#46bf36', A: '#5ad448', b: '#2f9922', B: '#73e45f', c: '#3aa82c', C: '#8eed7b', d: '#217316', D: '#52c941', K: '#080808'
    }, 'creeper_face_v2');

    const footFront = texMat([
      'aAbc',
      'bAcA',
      'cAaB',
      'aAbc',
      'bKcK',
      'KAKK'
    ], { a: '#46bf36', A: '#5ad448', b: '#2f9922', B: '#73e45f', c: '#3aa82c', K: '#133a0d' }, 'creeper_foot_v2');

    parts.legs.push(tlimb(g, -0.15, 0.44,  0.18, 0.26, 0.44, 0.26, legBase, { front: footFront }));
    parts.legs.push(tlimb(g,  0.15, 0.44,  0.18, 0.26, 0.44, 0.26, legBase, { front: footFront }));
    parts.legs.push(tlimb(g, -0.15, 0.44, -0.18, 0.26, 0.44, 0.26, legBase, { front: footFront }));
    parts.legs.push(tlimb(g,  0.15, 0.44, -0.18, 0.26, 0.44, 0.26, legBase, { front: footFront }));

    tbox(g, 0, 0.84, 0, 0.54, 0.80, 0.30, bodyBase);
    parts.head = tbox(g, 0, 1.52, 0, 0.56, 0.56, 0.56, headBase, { front: creeperFace });

    eyePatch(g, -0.14, 1.555, 0.286, 0.14, 0.14, ['KK', 'KK'], { K: '#080808' }, parts);
    eyePatch(g,  0.14, 1.555, 0.286, 0.14, 0.14, ['KK', 'KK'], { K: '#080808' }, parts);
  }

  else if (name === 'Zombie Pigman') {
    // Classic Monster School Zombie Pigman:
    // Left half of head = gray-green zombie skull rot; Right half = pink pig skin with pig eye.
    // Torso = pink flesh + green rot + 4 CRISP WHITE RIBS on viewer's left + dark brown loincloth!
    const pigHeadFront = texMat([
      'gGsGpPpP',
      'GsGGpPpP',
      'sGsGpPpP',
      'gGgGpPpP',
      'KKwGpPKe',
      'gGGgGpPp',
      'sGgGGpGg',
      'gGggGgpG'
    ], {
      p: '#e89696', P: '#f2aaaa', e: '#d47c7c',
      g: '#558738', G: '#3f6e28',
      s: '#8f9e85', w: '#d8ded0', K: '#111111'
    }, 'pig_head_v2');

    const pigHeadSide = noiseMat(8, 8, ['#e89696', '#f0a6a6', '#d87e7e', '#528536', '#3d6926'], 31, [4, 3, 2, 2, 1]);
    const pigTorsoFront = texMat([
      'pPpGgPpP',
      'pWWWgPpP',
      'pdrdgPpP',
      'pWWWgPpg',
      'pdrdgPpG',
      'pWWWgPpP',
      'pdrdgPpg',
      'pWWWGpPp',
      'pPpGGpPp',
      'BBBBBBBB',
      'BbbBBbbB',
      'BBBBBBBB'
    ], {
      p: '#e48c8c', P: '#ef9f9f', d: '#8c2d2d', r: '#5c1e1e',
      g: '#508234', G: '#3b6624', W: '#f2f2e4',
      B: '#4a240c', b: '#3b1c08'
    }, 'pig_torso_v2');

    const pigTorsoBack = noiseMat(8, 12, ['#e48c8c', '#d47575', '#508234', '#4a240c'], 32, [5, 3, 2, 2]);
    const pigArmFront = texMat([
      'pPpP', 'PpPp', 'pPgP', 'PpGp',
      'pPpP', 'dPpP', 'pPgG', 'PpGg',
      'pPpP', 'pGgP', 'gGpP', 'GgpP'
    ], { p: '#e48c8c', P: '#ef9f9f', d: '#c96b6b', g: '#508234', G: '#3b6624' }, 'pig_arm_v2');
    const pigLegFront = texMat([
      'BBBB', 'BbbB', 'BBBB',
      'pWWp', 'pPpP', 'gPpW',
      'GpPp', 'pPpG', 'pWpg',
      'gPpP', 'GpPg', 'pPgG'
    ], { B: '#4a240c', b: '#3b1c08', p: '#e48c8c', P: '#ef9f9f', W: '#e8e8dc', g: '#508234', G: '#3b6624' }, 'pig_leg_v2');

    const armSide = noiseMat(4, 12, ['#e48c8c', '#ef9f9f', '#c96b6b', '#508234'], 33, [4, 3, 2, 2]);
    const legSide = noiseMat(4, 12, ['#e48c8c', '#4a240c', '#508234', '#d8d8cc'], 34, [4, 2, 2, 1]);

    parts.legs.push(tlimb(g, -0.145, 0.72, 0, 0.27, 0.72, 0.27, legSide, { front: pigLegFront }));
    parts.legs.push(tlimb(g,  0.145, 0.72, 0, 0.27, 0.72, 0.27, legSide, { front: pigLegFront }));
    tbox(g, 0, 1.08, 0, 0.54, 0.72, 0.28, pigTorsoBack, { front: pigTorsoFront });
    parts.arms.push(tlimb(g, -0.405, 1.44, 0, 0.26, 0.72, 0.26, armSide, { front: pigArmFront }));
    parts.arms.push(tlimb(g,  0.405, 1.44, 0, 0.26, 0.72, 0.26, armSide, { front: pigArmFront }));
    parts.head = tbox(g, 0, 1.69, 0, 0.50, 0.50, 0.50, pigHeadSide, { front: pigHeadFront });

    eyePatch(g, -0.185, 1.658, 0.256, 0.125, 0.062, ['KK'], { K: '#111111' }, parts);
    eyePatch(g,  0.155, 1.658, 0.256, 0.065, 0.062, ['K'],  { K: '#111111' }, parts);
  }

  else if (name === 'Wither Skeleton') {
    // Anisa's favorite! Tall, sleek dark charcoal-black skeleton (~2.32u tall).
    const wHeadBase = noiseMat(8, 8, WITHER_BONE, 41, [4, 3, 3, 2, 3]);
    const wHeadFront = texMat([
      'aAbAaAbA',
      'AbAcAcbA',
      'aAaAaAaA',
      'AbcAAcbA',
      'aKKaAKKa',
      'AbcKKcbA',
      'aKKKKKKa',
      'AbcAAcbA'
    ], {
      a: '#2b2b2b', A: '#353535', b: '#1f1f1f', c: '#444444', K: '#070707'
    }, 'wither_head_v2');

    const wTorsoFront = texMat([
      'aAbAAbAa',
      'aKcccKaa',
      'aKKbKKaa',
      'aKcccKaa',
      'aKKbKKaa',
      'aKcccKaa',
      'aKKbKKaa',
      'aKcccKaa',
      'aKKbKKaa',
      'aAbAAbAa',
      'aKAAAKaa',
      'aAbAAbAa'
    ], { a: '#292929', A: '#363636', b: '#1d1d1d', c: '#474747', K: '#101010' }, 'wither_torso_v2');

    const wLimb = noiseMat(2, 12, WITHER_BONE, 42, [4, 3, 3, 2, 2]);

    parts.legs.push(tlimb(g, -0.15, 0.94, 0, 0.15, 0.94, 0.15, wLimb));
    parts.legs.push(tlimb(g,  0.15, 0.94, 0, 0.15, 0.94, 0.15, wLimb));
    tbox(g, 0, 1.36, 0, 0.56, 0.84, 0.26, wHeadBase, { front: wTorsoFront });
    parts.arms.push(tlimb(g, -0.36, 1.76, 0, 0.15, 0.84, 0.15, wLimb));
    parts.arms.push(tlimb(g,  0.36, 1.76, 0, 0.15, 0.84, 0.15, wLimb));
    parts.head = tbox(g, 0, 2.06, 0, 0.56, 0.56, 0.56, wHeadBase, { front: wHeadFront });

    eyePatch(g, -0.14, 2.025, 0.286, 0.14, 0.07, ['KK'], { K: '#070707' }, parts);
    eyePatch(g,  0.14, 2.025, 0.286, 0.14, 0.07, ['KK'], { K: '#070707' }, parts);
  }

  else if (name === 'Slime') {
    // Classic bright lime-green translucent Minecraft Slime cube with opaque inner core & dark-green eyes/mouth!
    const coreMat = noiseMat(6, 6, ['#59ae40', '#4fa037', '#65ba4b', '#469130'], 51);
    const outerMat = noiseMat(8, 8, ['#78d45c', '#6cc850', '#84df68', '#63be48'], 52, [3, 3, 2, 2], {
      transparent: true, opacity: 0.58, depthWrite: false
    });
    const core = cube(g, 0, 0.44, 0, 0.62, 0.62, 0.62, coreMat);
    const outer = cube(g, 0, 0.45, 0, 0.90, 0.90, 0.90, outerMat);
    parts.head = outer;
    parts.extra.core = core;

    // Dark-green square eyes & off-center mouth inside the jelly
    const eyeMat = mat(0x234c18);
    const le = cube(g, -0.17, 0.51, 0.315, 0.15, 0.15, 0.05, eyeMat);
    const re = cube(g,  0.17, 0.51, 0.315, 0.15, 0.15, 0.05, eyeMat);
    cube(g, 0.07, 0.32, 0.315, 0.09, 0.09, 0.05, eyeMat);
    parts.eyes.push(le, re);
  }

  else if (name === 'Enderman') {
    // Tallest humanoid (~2.85u), sleek pitch black with subtle dark charcoal noise & GLOWING MAGENTA/WHITE-PINK EYES!
    const eBase = noiseMat(8, 8, ENDER_BLK, 61, [4, 3, 4, 2, 3]);
    const eLimb = noiseMat(2, 16, ENDER_BLK, 62, [4, 3, 4, 2, 3]);
    const eTorso = noiseMat(8, 12, ENDER_BLK, 63, [4, 3, 4, 2, 3]);

    parts.legs.push(tlimb(g, -0.15, 1.48, 0, 0.13, 1.48, 0.13, eLimb));
    parts.legs.push(tlimb(g,  0.15, 1.48, 0, 0.13, 1.48, 0.13, eLimb));
    tbox(g, 0, 1.88, 0, 0.54, 0.80, 0.25, eTorso);
    parts.arms.push(tlimb(g, -0.34, 2.26, 0, 0.13, 1.38, 0.13, eLimb));
    parts.arms.push(tlimb(g,  0.34, 2.26, 0, 0.13, 1.38, 0.13, eLimb));
    parts.head = tbox(g, 0, 2.55, 0, 0.54, 0.54, 0.54, eBase);

    // Vivid glowing magenta/white-pink Enderman eyes (3 pixels each: pink-white-pink!)
    eyePatch(g, -0.168, 2.518, 0.276, 0.202, 0.068, ['PWP'], { P: '#df6eff', W: '#ffe4ff' }, parts, true);
    eyePatch(g,  0.168, 2.518, 0.276, 0.202, 0.068, ['PWP'], { P: '#df6eff', W: '#ffe4ff' }, parts, true);
    g.userData.gameplayScale = 0.88;
  }

  else if (name === 'Zombie') {
    const zHeadSide = noiseMat(8, 8, ZOMBIE_SKIN, 71, [4, 3, 3, 2, 3]);
    const zHeadTop = noiseMat(8, 8, ['#366b28', '#2d5c20', '#417e32'], 72);
    const zHeadFront = texMat([
      'dddddddd',
      'ddAddAdd',
      'aAaAaAaA',
      'AaAaAaAa',
      'aKKaAKKa',
      'AaAddaAa',
      'aAaddaAa',
      'AaAaAaAa'
    ], {
      a: '#4d913c', A: '#5ca249', d: '#356827', K: '#0b1409'
    }, 'zombie_head_v2');

    const zTorsoFront = texMat([
      'cccggccc',
      'cCCggCCc',
      'cCcCCcCc',
      'CcCcCcCc',
      'cCcCCcCc',
      'CcCcCcCc',
      'cCcCCcCc',
      'CcCcCcCc',
      'cCcCCcCc',
      'CcCcCcCc',
      'cCcCCcCc',
      'dCcCCcCd'
    ], { c: '#00a8a8', C: '#0abdbd', d: '#008c8c', g: '#4d913c' }, 'zombie_torso_v2');
    const shirtBase = noiseMat(8, 12, CYAN_SHIRT, 73);
    const zArmFront = texMat([
      'cCcC', 'CcCc', 'cCcC', 'dCdC',
      'aAaA', 'AaAa', 'aAaA', 'AaAa',
      'aAaA', 'AaAa', 'aAdA', 'AaAd'
    ], { c: '#00a8a8', C: '#0abdbd', d: '#008c8c', a: '#4d913c', A: '#5ca249' }, 'zombie_arm_v2');
    const pantsFront = texMat([
      'pPpP', 'PpPp', 'pPpP', 'PpPp',
      'pPpP', 'PpPp', 'pPpP', 'PpPp',
      'pPpP', 'PpPp', 'sSsS', 'sSsS'
    ], { p: '#3f34a1', P: '#483cb3', s: '#6a6a6a', S: '#585858' }, 'steve_pants_v2');
    const pantsSide = noiseMat(4, 12, INDIGO_PANTS, 74);

    parts.legs.push(tlimb(g, -0.145, 0.72, 0, 0.27, 0.72, 0.27, pantsSide, { front: pantsFront }));
    parts.legs.push(tlimb(g,  0.145, 0.72, 0, 0.27, 0.72, 0.27, pantsSide, { front: pantsFront }));
    tbox(g, 0, 1.08, 0, 0.54, 0.72, 0.28, shirtBase, { front: zTorsoFront });
    parts.arms.push(tlimb(g, -0.405, 1.44, 0, 0.26, 0.72, 0.26, zArmFront));
    parts.arms.push(tlimb(g,  0.405, 1.44, 0, 0.26, 0.72, 0.26, zArmFront));
    parts.head = tbox(g, 0, 1.69, 0, 0.50, 0.50, 0.50, zHeadSide, { front: zHeadFront, top: zHeadTop });

    eyePatch(g, -0.125, 1.658, 0.256, 0.125, 0.062, ['KK'], { K: '#0b1409' }, parts);
    eyePatch(g,  0.125, 1.658, 0.256, 0.125, 0.062, ['KK'], { K: '#0b1409' }, parts);
  }

  else if (name === 'Skeleton') {
    const sHeadBase = noiseMat(8, 8, SKEL_BONE, 81, [4, 3, 3, 2, 3]);
    const sHeadFront = texMat([
      'aAaAaAaA',
      'AbAaAaAb',
      'aAaAaAaA',
      'AaAaAaAa',
      'aKKaAKKa',
      'AaAnnaAa',
      'aKKKKKKa',
      'AbAaAaAb'
    ], {
      a: '#cccccc', A: '#d6d6d6', b: '#b4b4b4', n: '#6a6a6a', K: '#2a2a2a'
    }, 'skel_head_v2');

    const sTorsoFront = texMat([
      'aAaAAaAa',
      'aKaaaKaa',
      'aKKbKKaa',
      'aKaaaKaa',
      'aKKbKKaa',
      'aKaaaKaa',
      'aKKbKKaa',
      'aKaaaKaa',
      'aKKbKKaa',
      'aAaAAaAa',
      'aKAAAKaa',
      'aAbAAbAa'
    ], { a: '#cccccc', A: '#d8d8d8', b: '#b0b0b0', K: '#585858' }, 'skel_torso_v2');

    const sLimb = noiseMat(2, 12, SKEL_BONE, 82, [4, 3, 3, 2, 2]);

    parts.legs.push(tlimb(g, -0.14, 0.74, 0, 0.14, 0.74, 0.14, sLimb));
    parts.legs.push(tlimb(g,  0.14, 0.74, 0, 0.14, 0.74, 0.14, sLimb));
    tbox(g, 0, 1.10, 0, 0.50, 0.72, 0.24, sHeadBase, { front: sTorsoFront });
    parts.arms.push(tlimb(g, -0.32, 1.44, 0, 0.14, 0.72, 0.14, sLimb));
    parts.arms.push(tlimb(g,  0.32, 1.44, 0, 0.14, 0.72, 0.14, sLimb));
    parts.head = tbox(g, 0, 1.71, 0, 0.50, 0.50, 0.50, sHeadBase, { front: sHeadFront });

    eyePatch(g, -0.125, 1.678, 0.256, 0.125, 0.062, ['KK'], { K: '#2a2a2a' }, parts);
    eyePatch(g,  0.125, 1.678, 0.256, 0.125, 0.062, ['KK'], { K: '#2a2a2a' }, parts);
  // Minecraft-style blocky wooden bow held in the right hand
    parts.extra.bow = makeBow(parts.arms[1]);
  }

  else if (name === 'Herobrine') {
    const hHair = noiseMat(8, 8, STEVE_HAIR, 91);
    // Side of head: stepped sideburns, hair goes deeper toward the back (texture right edge = back of head)
    const hHeadSideR = texMat([
      'hhhhhhhh',
      'hHhHhHhH',
      'aAahhhhh',
      'aAaAahhh',
      'AaAaAahh',
      'aAaAaAhh',
      'AaAaAaAh',
      'aAaAaAah'
    ], { h: '#3b2210', H: '#2e1a0b', a: '#c68f6a', A: '#ba825e' }, 'hero_side_r_v3');
    const hHeadSideL = texMat([
      'hhhhhhhh',
      'hHhHhHhH',
      'hhhhhaAa',
      'hhhaAaAa',
      'hhaAaAaA',
      'hhAaAaAa',
      'hAaAaAaA',
      'haAaAaAa'
    ], { h: '#3b2210', H: '#2e1a0b', a: '#c68f6a', A: '#ba825e' }, 'hero_side_l_v3');
    // Back of head: full dark brown hair down to the nape
    const hHeadBack = texMat([
      'hhhhhhhh',
      'hHhHhhHh',
      'hhhhHhhh',
      'HhkhhhHh',
      'hhkhhkhh',
      'HhhkhhhH',
      'hhhhHhhh',
      'hHhhhhHh'
    ], { h: '#3b2210', H: '#2e1a0b', k: '#462a16' }, 'hero_back_v3');
    const hHairTop = texMat([
      'hhhhhhhh',
      'hHhhhhHh',
      'hhkhhkhh',
      'hhhhhhhh',
      'HhhhhhhH',
      'hhkhhhkh',
      'hhhhHhhh',
      'hHhhhhhh'
    ], { h: '#3b2210', H: '#2e1a0b', k: '#462a16' }, 'hero_top_v3');

    // Clean classic Herobrine face: bangs, glowing white eyes, subtle nose, small clean mouth (no beard / mustache)
    const hHeadFront = texMat([
      'hhhhhhhh',
      'hHhHhHhH',
      'hhhhhhhh',
      'hAaAaAah',
      'aWWaAWWa',
      'AaAnnaAa',
      'aAaAaAaA',
      'AaAaaAaA'
    ], {
      h: '#3b2210', H: '#2e1a0b',
      a: '#c68f6a', A: '#ba825e',
      n: '#a56c49', b: '#8a5638', L: '#7a4a30', W: '#ffffff'
    }, 'hero_head_v4');

    const hTorsoFront = texMat([
      'cccssccc',
      'cCCssCCc',
      'cCcCCcCc',
      'CcCcCcCc',
      'cCcCCcCc',
      'CcCcCcCc',
      'cCcCCcCc',
      'CcCcCcCc',
      'cCcCCcCc',
      'CcCcCcCc',
      'cCcCCcCc',
      'dCcCCcCd'
    ], { c: '#00a8a8', C: '#0abdbd', d: '#008c8c', s: '#c68f6a' }, 'hero_torso_v2');
    const shirtBase = noiseMat(8, 12, CYAN_SHIRT, 92);
    const hArmFront = texMat([
      'cCcC', 'CcCc', 'cCcC', 'dCdC',
      'aAaA', 'AaAa', 'aAaA', 'AaAa',
      'aAaA', 'AaAa', 'aAaA', 'AaAa'
    ], { c: '#00a8a8', C: '#0abdbd', d: '#008c8c', a: '#c68f6a', A: '#ba825e' }, 'hero_arm_v2');
    const pantsFront = texMat([
      'pPpP', 'PpPp', 'pPpP', 'PpPp',
      'pPpP', 'PpPp', 'pPpP', 'PpPp',
      'pPpP', 'PpPp', 'sSsS', 'sSsS'
    ], { p: '#3f34a1', P: '#483cb3', s: '#6a6a6a', S: '#585858' }, 'steve_pants_v2');
    const pantsSide = noiseMat(4, 12, INDIGO_PANTS, 93);

    parts.legs.push(tlimb(g, -0.145, 0.72, 0, 0.27, 0.72, 0.27, pantsSide, { front: pantsFront }));
    parts.legs.push(tlimb(g,  0.145, 0.72, 0, 0.27, 0.72, 0.27, pantsSide, { front: pantsFront }));
    tbox(g, 0, 1.08, 0, 0.54, 0.72, 0.28, shirtBase, { front: hTorsoFront });
    parts.arms.push(tlimb(g, -0.405, 1.44, 0, 0.26, 0.72, 0.26, hArmFront));
    parts.arms.push(tlimb(g,  0.405, 1.44, 0, 0.26, 0.72, 0.26, hArmFront));
    parts.head = tbox(g, 0, 1.69, 0, 0.50, 0.50, 0.50, hHeadSideR, { front: hHeadFront, top: hHairTop, back: hHeadBack, right: hHeadSideR, left: hHeadSideL });

    // Glowing pure white Herobrine eyes!
    eyePatch(g, -0.125, 1.658, 0.256, 0.125, 0.062, ['WW'], { W: '#ffffff' }, parts, true);
    eyePatch(g,  0.125, 1.658, 0.256, 0.125, 0.062, ['WW'], { W: '#ffffff' }, parts, true);
  }

  g.userData.parts = parts;
  g.userData.name = name;
  splitLegsAtKnees(parts);
  if (typeof applySkinToCharacter === 'function') { try { applySkinToCharacter(g, name); } catch (e) { console.warn('skin', e); } }
  return g;
}

/* ------------------------------------------------------------------ */
/* Obby Platform Textures & Biomes                                     */
/* ------------------------------------------------------------------ */
function makeStudMat(baseHex, topHex, key) {
  if (texMatCache.has(key)) return texMatCache.get(key);
  const rows = [
    'bbbbbbbb',
    'bBBaaBBb',
    'bBBaaBBb',
    'baaaaaab',
    'baaaaaab',
    'bBBaaBBb',
    'bBBaaBBb',
    'bbbbbbbb'
  ];
  const m = texMat(rows, { a: baseHex, B: topHex, b: shadeHex(baseHex, -22) }, key);
  return m;
}
function shadeHex(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

const THEME_CYCLE = [0, 5, 6, 4]; // School -> Nether -> End -> Winter (cycles every 10 stages)
function themeBiomeForStage(stageId) {
  return THEME_CYCLE[Math.floor(Math.max(0, (stageId || 1) - 1) / 10) % THEME_CYCLE.length];
}

const BIOMES = [
  { name: 0, sky: 0x7cc8f8, fog: 0x8ed2fa, sun: 0xfff6dd, hemi: 0xffffff,
    palette: [['#58c443', '#78e060'], ['#38a8ff', '#6cc5ff'], ['#ffd23f', '#ffe67a'], ['#ff6b6b', '#ff9999']],
    accent: 0x58c443, decoType: 'school' },
  { name: 1, sky: 0xd8ecff, fog: 0xdceeff, sun: 0xfff8e4, hemi: 0xffffff,
    palette: [['#d9934c', '#ebb06e'], ['#47c272', '#70dc95'], ['#f5c842', '#ffe078'], ['#6b8eff', '#9cb4ff']],
    accent: 0xd9934c, decoType: 'classroom' },
  { name: 2, sky: 0x6ec2e8, fog: 0x88d4c8, sun: 0xfff2cc, hemi: 0xdfffe8,
    palette: [['#3ea84b', '#62c96e'], ['#8c6239', '#ab7e52'], ['#48c9a9', '#77e3c8'], ['#e8c443', '#f7dc74']],
    accent: 0x3ea84b, decoType: 'forest' },
  { name: 3, sky: 0xf7b96b, fog: 0xf5c882, sun: 0xffe4a0, hemi: 0xfff0d4,
    palette: [['#e5c070', '#f5d790'], ['#e8834a', '#fa9f6b'], ['#3cb5b5', '#6ad4d4'], ['#d9534f', '#f07c78']],
    accent: 0xe5c070, decoType: 'desert' },
  { name: 4, sky: 0xaad8f5, fog: 0xcce8fa, sun: 0xffffff, hemi: 0xeef8ff,
    palette: [['#e6f4ff', '#ffffff'], ['#6cc4f0', '#9cddff'], ['#95a8ff', '#becaff'], ['#6de0d0', '#9cf2e6']],
    accent: 0x6cc4f0, decoType: 'snow' },
  { name: 5, sky: 0x521814, fog: 0x6e2216, sun: 0xff8b4a, hemi: 0xff9a6a,
    palette: [['#8c2e2e', '#ad4444'], ['#4a3638', '#664c4f'], ['#e07824', '#f79948'], ['#c93b5b', '#e66380']],
    accent: 0xe07824, decoType: 'nether' },
  { name: 6, sky: 0x1d1133, fog: 0x2a1847, sun: 0xe3b8ff, hemi: 0xc89eff,
    palette: [['#dcd498', '#eee8ba'], ['#a95ad9', '#c780f2'], ['#583282', '#7b4cad'], ['#48d9c8', '#7df0e2']],
    accent: 0xa95ad9, decoType: 'end' }
];

const BOUNCE_MAT = texMat([
  'bbbbbbbb',
  'baaaGaaab',
  'baaGGGaa',
  'baGGGGG.',
  'baaGGGaa',
  'baaGGGaa',
  'baaaaaab',
  'bbbbbbbb'
].map(r => r.slice(0, 8)), { a: '#ff2ec4', G: '#fff248', b: '#a80c7c' }, 'bounce_pad_v2');

const CRUMBLE_MAT = texMat([
  'aAaAbAaA',
  'AabAaAaA',
  'aAaAbbaA',
  'AbaAaAbA',
  'aAbbAaAa',
  'AaAaAbAa',
  'aAbAaAbA',
  'AaAaAaAa'
], { a: '#e08a34', A: '#f2a552', b: '#6e360c' }, 'crumble_mat_v2');

const LAVA_MAT = new THREE.MeshBasicMaterial({
  map: pixelTex([
    'oOyoOoYo',
    'OoYooyOo',
    'yoOoOoyO',
    'OooyOoYo',
    'oYoOoOyo',
    'OoyOoYoO',
    'yoOoYoOo',
    'OoYooyOo'
  ], { o: '#e83800', O: '#ff5d00', y: '#ffa600', Y: '#fff04a' })
});

const CHECKPOINT_OFF_MAT = makeStudMat('#e8b824', '#ffe066', 'cp_off');
const CHECKPOINT_ON_MAT = makeStudMat('#2cc94c', '#6eff88', 'cp_on');
const SWEEPER_MAT = new THREE.MeshBasicMaterial({ color: 0xff2b4e });

/* ------------------------------------------------------------------ */
/* World & Endless Obby Stage Generator                                */
/* ------------------------------------------------------------------ */
const worldGroup = new THREE.Group();
scene.add(worldGroup);

const fxGroup = new THREE.Group();
scene.add(fxGroup);

const W = {
  stages: [],      // { id, biomeIdx, group, startZ, endZ, cpX, cpY, cpZ }
  platforms: [],
  hazards: [],
  sweepers: [],
  coins: [],
  particles: [],
  projectiles: [],
  nextStageId: 1,
  occluders: [],
  cursor: { x: 0, y: 0, z: 0 },
  rng: mulberry32(20261227)
};
let worldSeed = 20261227; // co-op rooms change this so friends share the same parkour

function clearWorld() {
  while (worldGroup.children.length) worldGroup.remove(worldGroup.children[0]);
  while (fxGroup.children.length) fxGroup.remove(fxGroup.children[0]);
  W.stages = [];
  W.platforms = [];
  W.hazards = [];
  W.sweepers = [];
  W.coins = [];
  W.particles = [];
  W.projectiles = [];
  W.nextStageId = 1;
  W.occluders = [];
  W.cursor = { x: 0, y: 0, z: 0 };
  W.rng = mulberry32(worldSeed);
  if (window.__mspParkour2 && window.__mspParkour2.clearWorld) window.__mspParkour2.clearWorld();
}

function addPlatform(group, stageId, x, y, z, sx, sy, sz, material, type = 'normal', extra = {}) {
  const m = new THREE.Mesh(boxGeo, material);
  m.position.set(x, y - sy / 2, z);
  m.scale.set(sx, sy, sz);
  group.add(m);
  const p = Object.assign({
    mesh: m, x, y, z, sx, sy, sz, type, stage: stageId,
    baseX: x, baseY: y, baseZ: z, prevX: x, prevY: y, prevZ: z,
    crumbleState: 'solid', crumbleTimer: 0, activated: false
  }, extra);
  W.platforms.push(p);
  return p;
}

function addCoin(group, stageId, x, y, z) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 12), mat(0xffd83d, { emissive: 0x664400 }));
  m.rotation.z = Math.PI / 2;
  m.position.set(x, y, z);
  group.add(m);
  const c = { mesh: m, x, y, z, stage: stageId, collected: false };
  W.coins.push(c);
  return c;
}

function addHazardStrip(group, stageId, x, y, z, sx, sy, sz) {
  const m = new THREE.Mesh(boxGeo, LAVA_MAT);
  m.position.set(x, y + sy / 2, z);
  m.scale.set(sx, sy, sz);
  group.add(m);
  const h = { mesh: m, x, y: y + sy / 2, z, sx, sy, sz, stage: stageId, disabledUntil: 0 };
  W.hazards.push(h);
  return h;
}

function addSweeper(group, stageId, cx, cy, cz, length, speed) {
  const pivot = new THREE.Group();
  pivot.position.set(cx, cy, cz);
  const hub = cube(pivot, 0, 0, 0, 0.65, 0.65, 0.65, 0x333333);
  const bar = cube(pivot, 0, 0, 0, length, 0.34, 0.34, SWEEPER_MAT);
  group.add(pivot);
  const s = { pivot, bar, hub, cx, cy, cz, length, speed, angle: W.rng() * Math.PI * 2, stage: stageId, disabledUntil: 0 };
  W.sweepers.push(s);
  return s;
}

function addCheckpoint(group, stageId, x, y, z, isSpawn) {
  const sx = isSpawn ? 7.0 : 5.4, sz = isSpawn ? 7.0 : 5.4, sy = 1.0;
  const p = addPlatform(group, stageId, x, y, z, sx, sy, sz, isSpawn ? CHECKPOINT_ON_MAT : CHECKPOINT_OFF_MAT, 'checkpoint', {
    activated: !!isSpawn
  });
  // Glowing border pad + flagpole
  const pad = cube(group, x, y + 0.04, z, sx - 1.2, 0.08, sz - 1.2, isSpawn ? 0x5eff7a : 0xffd83d);
  const poleX = x + sx / 2 - 0.55, poleZ = z - sz / 2 + 0.55;
  cube(group, poleX, y + 1.8, poleZ, 0.16, 3.6, 0.16, 0xdddddd);
  const flag = cube(group, poleX - 0.58, y + 3.1, poleZ, 1.1, 0.72, 0.12, isSpawn ? 0x38e858 : 0xff4d4d);
  p.padMesh = pad;
  p.flagMesh = flag;
  return p;
}

/* ------------------------------------------------------------------ */
/* Scenery: merged vertex-colored boxes (1 draw call per stage)         */
/* ------------------------------------------------------------------ */
const _unitBox = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
const _ubPos = _unitBox.attributes.position.array;
const _ubNor = _unitBox.attributes.normal.array;
const _scCol = new THREE.Color();

class Scenery {
  constructor() { this.boxes = []; this.occluders = []; }
  box(x, y, z, sx, sy, sz, color) { this.boxes.push([x, y, z, sx, sy, sz, color, 0]); return this; }
  // rotated around Y
  rbox(x, y, z, sx, sy, sz, color, ry) { this.boxes.push([x, y, z, sx, sy, sz, color, ry]); return this; }
  build(group) {
    const n = this.boxes.length;
    if (!n) return null;
    const vcount = _ubPos.length / 3;
    const pos = new Float32Array(n * _ubPos.length);
    const nor = new Float32Array(n * _ubNor.length);
    const col = new Float32Array(n * _ubPos.length);
    let o = 0;
    for (const b of this.boxes) {
      const [x, y, z, sx, sy, sz, color, ry] = b;
      _scCol.set(color);
      const c = Math.cos(ry), s = Math.sin(ry);
      for (let i = 0; i < _ubPos.length; i += 3) {
        const lx = _ubPos[i] * sx, ly = _ubPos[i + 1] * sy, lz = _ubPos[i + 2] * sz;
        pos[o + i] = lx * c + lz * s + x;
        pos[o + i + 1] = ly + y;
        pos[o + i + 2] = -lx * s + lz * c + z;
        const nx = _ubNor[i], ny = _ubNor[i + 1], nz = _ubNor[i + 2];
        nor[o + i] = nx * c + nz * s;
        nor[o + i + 1] = ny;
        nor[o + i + 2] = -nx * s + nz * c;
        const shade = ny > 0.5 ? 1.0 : ny < -0.5 ? 0.55 : (Math.abs(nx) > 0.5 ? 0.84 : (nz > 0.5 ? 0.93 : 0.74));
        col[o + i] = Math.min(1, _scCol.r * shade);
        col[o + i + 1] = Math.min(1, _scCol.g * shade);
        col[o + i + 2] = Math.min(1, _scCol.b * shade);
      }
      o += _ubPos.length;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
    mesh.userData.merged = true;
    group.add(mesh);
    return mesh;
  }
}

/* ---- scenery props ---- */
function scTree(S, x, y, z, s = 1, leaf = 0x3ea832, leaf2 = 0x52c444, trunk = 0x734926) {
  S.box(x, y + 1.6 * s, z, 0.8 * s, 3.2 * s, 0.8 * s, trunk);
  S.box(x, y + 3.6 * s, z, 3.2 * s, 1.6 * s, 3.2 * s, leaf);
  S.box(x, y + 4.9 * s, z, 2.2 * s, 1.2 * s, 2.2 * s, leaf2);
  S.box(x, y + 5.8 * s, z, 1.1 * s, 0.7 * s, 1.1 * s, leaf2);
}
function scPine(S, x, y, z, s = 1) {
  S.box(x, y + 1.0 * s, z, 0.7 * s, 2.0 * s, 0.7 * s, 0x5e3d22);
  S.box(x, y + 2.6 * s, z, 3.2 * s, 1.3 * s, 3.2 * s, 0x236b4a);
  S.box(x, y + 3.8 * s, z, 2.4 * s, 1.2 * s, 2.4 * s, 0x2c7d57);
  S.box(x, y + 4.9 * s, z, 1.5 * s, 1.1 * s, 1.5 * s, 0x358f64);
  S.box(x, y + 5.7 * s, z, 0.7 * s, 0.7 * s, 0.7 * s, 0xf4fbff);
}
function scIsland(S, x, top, z, sx, sz, topCol, dirtCol, depth = 3) {
  S.box(x, top - 0.35, z, sx, 0.7, sz, topCol);
  S.box(x, top - 0.7 - depth / 2, z, sx * 0.86, depth, sz * 0.86, dirtCol);
  S.box(x, top - 0.7 - depth - 0.8, z, sx * 0.5, 1.6, sz * 0.5, dirtCol);
}
function scCloud(S, x, y, z, s = 1) {
  S.box(x, y, z, 7 * s, 1.3 * s, 4 * s, 0xffffff);
  S.box(x + 1.5 * s, y + 0.9 * s, z, 3.5 * s, 1.1 * s, 3 * s, 0xffffff);
  S.box(x - 2.2 * s, y + 0.6 * s, z + 0.4 * s, 2.6 * s, 0.9 * s, 2.6 * s, 0xf4f8ff);
}
function scDesk(S, x, y, z, ry = 0) {
  S.rbox(x, y + 1.05, z, 2.0, 0.18, 1.3, 0xc68a4a, ry);
  for (const [dx, dz] of [[-0.85, -0.5], [0.85, -0.5], [-0.85, 0.5], [0.85, 0.5]]) {
    const rx = dx * Math.cos(ry) + dz * Math.sin(ry), rz = -dx * Math.sin(ry) + dz * Math.cos(ry);
    S.box(x + rx, y + 0.5, z + rz, 0.14, 1.0, 0.14, 0x555a66);
  }
  // chair
  const cx = x + Math.sin(ry) * 1.25, cz = z + Math.cos(ry) * 1.25;
  S.rbox(cx, y + 0.6, cz, 0.8, 0.14, 0.8, 0x3d78d8, ry);
  S.rbox(cx + Math.sin(ry) * 0.35, y + 1.05, cz + Math.cos(ry) * 0.35, 0.8, 0.8, 0.12, 0x3d78d8, ry);
  for (const [dx, dz] of [[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]]) S.box(cx + dx, y + 0.28, cz + dz, 0.1, 0.56, 0.1, 0x555a66);
  // books on desk
  S.rbox(x - 0.4, y + 1.2, z, 0.6, 0.12, 0.45, 0xe0483c, ry);
  S.rbox(x - 0.4, y + 1.32, z, 0.55, 0.12, 0.42, 0x3f8fe0, ry);
}
function scBookshelf(S, x, y, z, ry = 0, w = 3.2) {
  S.rbox(x, y + 1.8, z, w, 3.6, 0.8, 0x8a5528, ry);
  const cols = [0xe0483c, 0x3f8fe0, 0xf2c230, 0x4caf50, 0x9c4dcc, 0xff8a3d];
  for (let shelf = 0; shelf < 3; shelf++) {
    const sy = y + 0.55 + shelf * 1.1;
    S.rbox(x, sy - 0.08, z, w - 0.2, 0.1, 0.86, 0x6b3f1c, ry);
    const n = Math.floor(w / 0.36) - 1;
    for (let i = 0; i < n; i++) {
      const lx = -w / 2 + 0.35 + i * 0.36;
      const h = 0.7 + ((i * 7 + shelf * 3) % 3) * 0.08;
      const ox = lx * Math.cos(ry) + 0.05 * Math.sin(ry), oz = -lx * Math.sin(ry) + 0.05 * Math.cos(ry);
      S.rbox(x + ox, sy + h / 2, z + oz, 0.28, h, 0.6, cols[(i + shelf * 2) % cols.length], ry);
    }
  }
}
function scLockers(S, x, y, z, ry = 0, count = 5) {
  const cols = [0x3f7fd0, 0xd04a3f, 0x3fae62, 0xe0b030, 0x8a55c8];
  for (let i = 0; i < count; i++) {
    const lx = (i - (count - 1) / 2) * 1.05;
    const ox = lx * Math.cos(ry), oz = -lx * Math.sin(ry);
    S.rbox(x + ox, y + 1.6, z + oz, 1.0, 3.2, 0.9, cols[i % cols.length], ry);
    const fx = Math.sin(ry) * 0.47, fz = Math.cos(ry) * 0.47;
    S.rbox(x + ox + fx, y + 2.6, z + oz + fz, 0.6, 0.12, 0.04, 0x1c1c22, ry);
    S.rbox(x + ox + fx, y + 2.35, z + oz + fz, 0.6, 0.12, 0.04, 0x1c1c22, ry);
    S.rbox(x + ox + fx + Math.cos(ry) * 0.32, y + 1.7, z + oz + fz - Math.sin(ry) * 0.32, 0.1, 0.22, 0.06, 0xeeeeee, ry);
  }
}
function scChalkboard(S, x, y, z, ry = 0, w = 5) {
  S.rbox(x, y + 2.4, z, w + 0.4, 3.0, 0.25, 0x8a5528, ry);
  const fx = Math.sin(ry) * 0.14, fz = Math.cos(ry) * 0.14;
  S.rbox(x + fx, y + 2.45, z + fz, w, 2.6, 0.06, 0x1f4d2c, ry);
  // chalk scribbles
  S.rbox(x + fx * 1.4 - Math.cos(ry) * w * 0.2, y + 2.9, z + fz * 1.4 + Math.sin(ry) * w * 0.2, w * 0.4, 0.1, 0.03, 0xf2f2f2, ry);
  S.rbox(x + fx * 1.4 + Math.cos(ry) * w * 0.15, y + 2.3, z + fz * 1.4 - Math.sin(ry) * w * 0.15, w * 0.3, 0.1, 0.03, 0xfff1a0, ry);
  S.rbox(x + fx * 1.4, y + 1.75, z + fz * 1.4, w * 0.5, 0.1, 0.03, 0xf2f2f2, ry);
}
function scWindow(S, x, y, z, face, w = 1.8, h = 2.2) {
  // face: +1 front (+z), -1 back, 2 right (+x), -2 left
  if (Math.abs(face) === 1) {
    S.box(x, y, z, w + 0.3, h + 0.3, 0.18, 0xf4f0e0);
    S.box(x, y, z + face * 0.06, w, h, 0.12, 0x8fd4ff);
    S.box(x, y, z + face * 0.1, 0.12, h, 0.08, 0xf4f0e0);
    S.box(x, y, z + face * 0.1, w, 0.12, 0.08, 0xf4f0e0);
  } else {
    const f = face / 2;
    S.box(x, y, z, 0.18, h + 0.3, w + 0.3, 0xf4f0e0);
    S.box(x + f * 0.06, y, z, 0.12, h, w, 0x8fd4ff);
    S.box(x + f * 0.1, y, z, 0.08, h, 0.12, 0xf4f0e0);
    S.box(x + f * 0.1, y, z, 0.08, 0.12, w, 0xf4f0e0);
  }
}
function scSchoolBuilding(S, x, y, z, ry = 0) {
  // Big Monster School building. Local coords, rotated by ry around its center (approx: we rotate parts).
  const c = Math.cos(ry), s = Math.sin(ry);
  const P = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
  const B = (lx, ly, lz, sx, sy, sz, col) => { const p = P(lx, ly, lz); S.rbox(p[0], p[1], p[2], sx, sy, sz, col, ry); };
  const W = 26, D = 12, H = 11;
  B(0, -1.0, 0, W + 6, 2.0, D + 8, 0x8d8f96);          // foundation / yard slab
  B(0, H / 2, 0, W, H, D, 0xb5533c);                     // brick walls
  for (let f = 0; f < 3; f++) B(0, 0.4 + f * 3.6, 0, W + 0.3, 0.35, D + 0.3, 0xe8dcc0); // floor bands
  B(0, H + 0.5, 0, W + 1.6, 1.0, D + 1.6, 0x5a3a2a);     // roof edge
  B(0, H + 1.6, 0, W - 2, 1.2, D - 2, 0x6e4632);         // roof top
  // clock tower
  B(0, H + 4.2, 1.5, 5, 5.2, 5, 0xa34834);
  B(0, H + 7.2, 1.5, 6, 0.8, 6, 0x5a3a2a);
  B(0, H + 8.6, 1.5, 3.6, 2.0, 3.6, 0x7a3a2c);
  B(0, H + 10.2, 1.5, 1.8, 1.2, 1.8, 0x5a3a2a);
  B(0, H + 11.6, 1.5, 0.25, 1.8, 0.25, 0xdddddd);
  B(0.7, H + 12.1, 1.5, 1.4, 0.8, 0.08, 0xffd83d);
  B(0, H + 4.6, 1.5 + 2.55, 2.8, 2.8, 0.15, 0xfffbe8);   // clock face
  B(0, H + 5.0, 1.5 + 2.66, 0.18, 0.9, 0.06, 0x222222);
  B(0.35, H + 4.6, 1.5 + 2.66, 0.8, 0.18, 0.06, 0x222222);
  // windows front & back
  for (let f = 0; f < 2; f++) {
    for (let i = -3; i <= 3; i++) {
      if (f === 0 && Math.abs(i) <= 0) continue;
      const wy = 2.2 + f * 4.6;
      let p = P(i * 3.5, wy, D / 2 + 0.05);
      scWindow(S, p[0], p[1], p[2], 1);
      p = P(i * 3.5, wy, -D / 2 - 0.05);
      scWindow(S, p[0], p[1], p[2], -1);
    }
  }
  for (let f = 0; f < 2; f++) for (const sd of [-1, 1]) {
    const p = P(sd * (W / 2 + 0.05), 2.2 + f * 4.6, 0);
    scWindow(S, p[0], p[1], p[2], sd * 2, 2.4, 2.2);
  }
  // entrance door + steps + columns
  B(0, 1.9, D / 2 + 0.08, 3.2, 3.8, 0.2, 0x5a3418);
  B(-0.75, 1.9, D / 2 + 0.2, 1.3, 3.4, 0.1, 0x7a4a24);
  B(0.75, 1.9, D / 2 + 0.2, 1.3, 3.4, 0.1, 0x7a4a24);
  B(0, 0.2, D / 2 + 1.6, 5.2, 0.4, 2.6, 0xc9c6bb);
  B(0, 4.3, D / 2 + 1.4, 6.4, 0.6, 3.0, 0xe8dcc0);
  B(-2.6, 2.1, D / 2 + 2.4, 0.6, 4.2, 0.6, 0xf0ead8);
  B(2.6, 2.1, D / 2 + 2.4, 0.6, 4.2, 0.6, 0xf0ead8);
  // sign board above door
  B(0, 6.0, D / 2 + 0.15, 9.0, 1.5, 0.25, 0x1d4d25);
  B(0, 6.0, D / 2 + 0.3, 8.4, 1.1, 0.05, 0x2a6a34);
}
function scFence(S, x1, x2, z, y, col = 0xf2f2f2) {
  const len = Math.abs(x2 - x1);
  S.box((x1 + x2) / 2, y + 1.1, z, len, 0.16, 0.12, col);
  S.box((x1 + x2) / 2, y + 0.55, z, len, 0.16, 0.12, col);
  for (let x = Math.min(x1, x2); x <= Math.max(x1, x2) + 0.01; x += 2.2) S.box(x, y + 0.8, z, 0.18, 1.6, 0.18, col);
}
function scLamp(S, x, y, z) {
  S.box(x, y + 2.2, z, 0.22, 4.4, 0.22, 0x2c2f36);
  S.box(x, y + 4.5, z, 0.7, 0.5, 0.7, 0xfff1a0);
}
function scCastleTower(S, x, base, z, r, h, col, top) {
  S.box(x, base + h / 2, z, r * 2, h, r * 2, col);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    S.box(x + Math.cos(a) * r * 0.75, base + h + 0.5, z + Math.sin(a) * r * 0.75, r * 0.5, 1.0, r * 0.5, col);
  }
  S.box(x, base + h * 0.62, z + r + 0.03, r * 0.5, r * 0.9, 0.1, 0xffb13b);
  S.box(x + r + 0.03, base + h * 0.4, z, 0.1, r * 0.9, r * 0.5, 0xffb13b);
  if (top) S.box(x, base + h + 1.6, z, 0.2, 2.2, 0.2, 0xdddddd), S.box(x + 0.7, base + h + 2.2, z, 1.3, 0.8, 0.08, top);
}

function addSpectator(group, name, x, y, z, faceY) {
  const c = makeCharacter(name);
  const sc = (c.userData.gameplayScale || 1) * 0.95;
  c.scale.setScalar(sc);
  c.position.set(x, y + (c.userData.floatOffset ? 0.6 : 0), z);
  c.rotation.y = faceY;
  c.traverse(o => { if (o.isMesh) o.userData.spectator = true; });
  group.add(c);
  return c;
}

function makeTextPlane(text, w, h, bg, fg, border) {
  const sc = document.createElement('canvas');
  sc.width = 512; sc.height = Math.round(512 * h / w);
  const sg = sc.getContext('2d');
  sg.fillStyle = bg; sg.fillRect(0, 0, sc.width, sc.height);
  sg.strokeStyle = border; sg.lineWidth = 14; sg.strokeRect(10, 10, sc.width - 20, sc.height - 20);
  sg.fillStyle = fg; sg.font = 'bold ' + Math.round(sc.height * 0.46) + 'px Arial'; sg.textAlign = 'center'; sg.textBaseline = 'middle';
  sg.fillText(text, sc.width / 2, sc.height / 2 + 4);
  const stex = new THREE.CanvasTexture(sc);
  stex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: stex, side: THREE.DoubleSide }));
}

/* Build the themed world around one stage. */
function buildStageScenery(group, biome, stageId, zA, zB, baseY, rnd, spawnInfo) {
  const S = new Scenery();
  const type = biome.decoType;
  const zMid = (zA + zB) / 2;
  const len = Math.abs(zA - zB) + 14;
  const groundTop = baseY - 24;

  if (type === 'school' || type === 'classroom') {
    // Ground: grass schoolyard or wooden classroom floor far below
    if (type === 'school') {
      S.box(0, groundTop - 1.5, zMid, 150, 3, len - 2, 0x5fbf3f);
      S.box(0, groundTop - 3.4, zMid, 150, 1.2, len - 2, 0x6e4a2b);
    } else {
      S.box(0, groundTop - 1.5, zMid, 120, 3, len - 2, 0xc08a52);
      for (let zz = zA + 6; zz > zB - 8; zz -= 2.2) S.box(0, groundTop + 0.02, zz, 120, 0.04, 0.12, 0x9a6736);
      // classroom walls left & right
      S.box(-58, groundTop + 7, zMid, 2, 16, len - 2, 0xf1d9a8);
      S.box(58, groundTop + 7, zMid, 2, 16, len - 2, 0xf1d9a8);
      S.box(-56.9, groundTop + 4.2, zMid, 0.2, 2.2, len - 2, 0x8a5528);
      S.box(56.9, groundTop + 4.2, zMid, 0.2, 2.2, len - 2, 0x8a5528);
    }
  }

  if (type === 'school') {
    // Monster School building on the left, facing the course
    const bz = zMid;
    scSchoolBuilding(S, -34, groundTop, bz, Math.PI / 2);
    // path, fence, lamps in front of school
    S.box(-20, groundTop + 0.03, bz, 10, 0.06, 5, 0xd8c9a0);
    scFence(S, -24, -24, bz, groundTop); // placeholder no-op length 0
    for (let i = -2; i <= 2; i++) {
      S.box(-23, groundTop + 0.8, bz + i * 7, 0.18, 1.6, 0.18, 0xf2f2f2);
    }
    S.box(-23, groundTop + 1.1, bz, 0.12, 0.16, 28, 0xf2f2f2);
    S.box(-23, groundTop + 0.55, bz, 0.12, 0.16, 28, 0xf2f2f2);
    scLamp(S, -19, groundTop, bz - 12);
    scLamp(S, -19, groundTop, bz + 12);
    // trees around the yard
    for (let i = 0; i < 7; i++) {
      const zz = zA + 4 - rnd() * (len);
      scTree(S, -46 - rnd() * 14, groundTop, zz, 1.1 + rnd() * 0.6);
    }
    for (let i = 0; i < 6; i++) {
      const zz = zA + 4 - rnd() * len;
      scTree(S, 24 + rnd() * 30, groundTop, zz, 1.0 + rnd() * 0.7, rnd() < 0.5 ? 0x3ea832 : 0x2f9a3a);
    }
    // playground on the right: swings, slide, sandbox
    const pz = zMid + 4;
    S.box(30, groundTop + 2.6, pz, 0.3, 5.2, 0.3, 0xd8453c);
    S.box(30, groundTop + 2.6, pz - 6, 0.3, 5.2, 0.3, 0xd8453c);
    S.rbox(30, groundTop + 4.6, pz - 3, 0.3, 0.3, 6.6, 0xd8453c, 0);
    S.box(30, groundTop + 3.0, pz - 1.8, 0.06, 3.0, 0.06, 0x444444);
    S.box(30, groundTop + 3.0, pz - 4.2, 0.06, 3.0, 0.06, 0x444444);
    S.box(30, groundTop + 1.5, pz - 3.0, 1.2, 0.14, 3.2, 0x333333);
    // slide
    S.box(40, groundTop + 1.8, pz + 8, 2.2, 3.6, 2.2, 0x3f7fd0);
    S.rbox(40, groundTop + 1.9, pz + 12, 1.8, 0.25, 6.0, 0xf2c230, 0);
    S.box(40, groundTop + 3.9, pz + 8, 2.6, 0.3, 2.6, 0xe0483c);
    // sandbox
    S.box(31, groundTop + 0.25, pz + 14, 6, 0.5, 6, 0xb07a45);
    S.box(31, groundTop + 0.45, pz + 14, 5.2, 0.3, 5.2, 0xf0d58a);
    // flower beds
    for (let i = 0; i < 10; i++) {
      const fx = (rnd() < 0.5 ? -1 : 1) * (14 + rnd() * 30);
      const fz = zA + 4 - rnd() * len;
      S.box(fx, groundTop + 0.3, fz, 0.18, 0.6, 0.18, 0x2f8a2a);
      S.box(fx, groundTop + 0.7, fz, 0.5, 0.35, 0.5, [0xff5d8f, 0xffe14a, 0xff7a3d, 0xc77dff][i % 4]);
    }
    // lockers & chalkboard on little side islands near the course
    scIsland(S, 15, baseY - 3.5, zMid - 6, 9, 7, 0x5fbf3f, 0x6e4a2b, 2.5);
    scLockers(S, 15, baseY - 3.5, zMid - 8, 0, 5);
    scIsland(S, -15, baseY - 4, zMid + 8, 9, 6, 0x5fbf3f, 0x6e4a2b, 2.5);
    scChalkboard(S, -15, baseY - 4, zMid + 7, 0, 5.5);
    scDesk(S, -15, baseY - 4, zMid + 9.5, 0);
    for (let i = 0; i < 4; i++) scCloud(S, (rnd() - 0.5) * 90, baseY + 20 + rnd() * 8, zA - rnd() * len, 0.9 + rnd() * 0.7);
    // monster students watching
    addSpectator(group, 'Creeper', 13, baseY - 3.5, zMid - 4.5, -0.6);
    addSpectator(group, 'Zombie', 17.5, baseY - 3.5, zMid - 4.5, 0.5);
    addSpectator(group, 'Skeleton', -40, groundTop, bz + 9, 1.2);
    addSpectator(group, 'Herobrine', -18, groundTop, bz - 6, 1.4);
    addSpectator(group, 'Ghast', 26, baseY + 6, zMid - 14, -0.8);
  } else if (type === 'classroom') {
    // Rows of desks on the classroom floor
    for (let r = 0; r < 4; r++) {
      for (let cc = 0; cc < 3; cc++) {
        const zz = zA - 2 - r * ((len - 6) / 4);
        scDesk(S, -20 - cc * 6, groundTop, zz, 0);
        scDesk(S, 20 + cc * 6, groundTop, zz - 2, 0);
      }
    }
    // bookshelves & lockers along walls
    for (let i = 0; i < 3; i++) {
      const zz = zA - 4 - i * (len / 3);
      scBookshelf(S, -56, groundTop, zz, Math.PI / 2, 4.2);
      scLockers(S, 56.2, groundTop, zz, -Math.PI / 2, 5);
    }
    scChalkboard(S, -30, groundTop, zB - 4, 0, 9);
    scChalkboard(S, 30, groundTop, zB - 4, 0, 9);
    // teacher's desk
    S.box(0, groundTop + 1.0, zB - 3, 5, 0.3, 2.4, 0x8a5528);
    S.box(-2.2, groundTop + 0.45, zB - 3, 0.3, 0.9, 2.0, 0x6b3f1c);
    S.box(2.2, groundTop + 0.45, zB - 3, 0.3, 0.9, 2.0, 0x6b3f1c);
    S.box(0.8, groundTop + 1.25, zB - 3, 0.9, 0.2, 0.7, 0xe0483c);
    // globe
    S.box(-1.4, groundTop + 1.6, zB - 3, 0.8, 0.8, 0.8, 0x3f8fe0);
    // giant pencils & erasers as floating decor
    for (const sd of [-1, 1]) {
      const zz = zMid + sd * 6;
      scIsland(S, sd * 14, baseY - 3.2, zz, 7, 6, 0xd9a066, 0x8a5528, 2);
      S.rbox(sd * 14, baseY - 2.8, zz, 0.7, 0.7, 5.0, 0xf2c230, sd * 0.5);
      S.rbox(sd * 14 + sd * 1.1, baseY - 2.8, zz - 2.2, 0.72, 0.72, 0.8, 0xf2a0a8, sd * 0.5);
      S.box(sd * 12.5, baseY - 2.9, zz + 1.8, 1.4, 0.6, 0.9, 0xf7f1dc);
    }
    // windows on walls (light)
    for (let i = 0; i < 4; i++) {
      const zz = zA - i * (len / 4);
      S.box(-56.9, groundTop + 9.5, zz, 0.15, 4.5, 4.5, 0x9fdcff);
      S.box(56.9, groundTop + 9.5, zz, 0.15, 4.5, 4.5, 0x9fdcff);
    }
    addSpectator(group, 'Slime', 13, baseY - 3.2, zMid - 6, -0.5);
    addSpectator(group, 'Zombie Pigman', -30, groundTop, zMid, 0.9);
    addSpectator(group, 'Enderman', 30, groundTop, zMid - 8, -0.9);
    addSpectator(group, 'Skeleton', 0, groundTop, zB - 1, Math.PI);
  } else if (type === 'forest') {
    S.box(0, groundTop - 1.5, zMid, 160, 3, len - 2, 0x3f9a3a);
    S.box(0, groundTop + 0.02, zMid, 6, 0.05, len - 2, 0x4aa8d8); // river
    for (let i = 0; i < 26; i++) {
      const sd = rnd() < 0.5 ? -1 : 1;
      const x = sd * (12 + rnd() * 55);
      const zz = zA + 6 - rnd() * (len + 6);
      if (rnd() < 0.7) scTree(S, x, groundTop, zz, 1.0 + rnd() * 1.1, rnd() < 0.5 ? 0x2a8f38 : 0x3aa84a, 0x4fc45a);
      else scPine(S, x, groundTop, zz, 1.0 + rnd() * 0.8);
    }
    // giant mushrooms
    for (let i = 0; i < 6; i++) {
      const sd = i % 2 ? -1 : 1;
      const x = sd * (16 + rnd() * 20), zz = zA - rnd() * len;
      S.box(x, groundTop + 1.2, zz, 0.9, 2.4, 0.9, 0xf1e6c8);
      S.box(x, groundTop + 2.7, zz, 3.0, 0.9, 3.0, i % 3 ? 0xd83a3a : 0x9a5a2a);
      S.box(x, groundTop + 3.3, zz, 1.8, 0.5, 1.8, i % 3 ? 0xd83a3a : 0x9a5a2a);
    }
    // floating forest islands with trees
    for (const sd of [-1, 1]) {
      scIsland(S, sd * 17, baseY - 2 + rnd() * 3, zMid + sd * 5, 8, 8, 0x4db83a, 0x6e4a2b, 3);
      scTree(S, sd * 17, baseY - 2, zMid + sd * 5, 1.2, 0x2a8f38, 0x49b84a);
    }
    for (let i = 0; i < 3; i++) scCloud(S, (rnd() - 0.5) * 90, baseY + 20 + rnd() * 8, zA - rnd() * len, 1);
    addSpectator(group, 'Creeper', -17, baseY - 2, zMid - 7, 0.4);
    addSpectator(group, 'Slime', 24, groundTop, zMid + 3, -0.6);
  } else if (type === 'desert') {
    S.box(0, groundTop - 1.5, zMid, 170, 3, len - 2, 0xe8c87e);
    // dunes
    for (let i = 0; i < 8; i++) {
      const sd = rnd() < 0.5 ? -1 : 1;
      S.box(sd * (18 + rnd() * 50), groundTop + 0.8, zA - rnd() * len, 14 + rnd() * 10, 1.8, 10 + rnd() * 8, 0xf0d28c);
    }
    // temple
    const tx = -36, tz = zMid;
    for (let i = 0; i < 4; i++) S.box(tx, groundTop + 1 + i * 2, tz, 20 - i * 4, 2, 20 - i * 4, i % 2 ? 0xe0b868 : 0xd8ae5c);
    S.box(tx, groundTop + 1.8, tz + 10.1, 3, 3.6, 0.3, 0x5a3a1a);
    S.box(tx, groundTop + 8.8, tz, 3, 1.6, 3, 0x3cb5b5);
    scCastleTower(S, 38, groundTop, zMid - 8, 3.2, 12, 0xdcb86c, 0xd9534f);
    scCastleTower(S, 46, groundTop, zMid + 6, 2.6, 9, 0xe5c070, null);
    S.box(42, groundTop + 4, zMid - 1, 8, 8, 8, 0xdcb86c);
    for (let i = 0; i < 12; i++) {
      const sd = rnd() < 0.5 ? -1 : 1;
      const x = sd * (13 + rnd() * 50), zz = zA + 4 - rnd() * len;
      const h = 2 + rnd() * 2.5;
      S.box(x, groundTop + h / 2, zz, 0.8, h, 0.8, 0x3e9e35);
      S.box(x + 0.7, groundTop + h * 0.55, zz, 0.6, 0.6, 0.6, 0x3e9e35);
      S.box(x + 0.9, groundTop + h * 0.55 + 0.7, zz, 0.55, 1.4, 0.55, 0x3e9e35);
    }
    addSpectator(group, 'Skeleton', 36, groundTop, zMid + 12, -2.4);
    addSpectator(group, 'Zombie', -22, groundTop, zMid - 6, 0.8);
  } else if (type === 'snow') {
    S.box(0, groundTop - 1.5, zMid, 170, 3, len - 2, 0xf2f8ff);
    S.box(0, groundTop + 0.02, zMid + 10, 40, 0.06, 16, 0x9fd8f5); // frozen lake
    for (let i = 0; i < 7; i++) {
      const sd = i % 2 ? -1 : 1;
      const x = sd * (30 + rnd() * 35), zz = zA + 4 - rnd() * len;
      const h = 12 + rnd() * 14, w = 12 + rnd() * 8;
      S.box(x, groundTop + h * 0.25, zz, w, h * 0.5, w, 0x8fa6bd);
      S.box(x, groundTop + h * 0.62, zz, w * 0.66, h * 0.3, w * 0.66, 0xa9bdd0);
      S.box(x, groundTop + h * 0.88, zz, w * 0.34, h * 0.25, w * 0.34, 0xffffff);
    }
    for (let i = 0; i < 18; i++) {
      const sd = rnd() < 0.5 ? -1 : 1;
      scPine(S, sd * (12 + rnd() * 40), groundTop, zA + 4 - rnd() * len, 0.9 + rnd() * 0.8);
    }
    // snowmen
    for (const sd of [-1, 1]) {
      const x = sd * 18, zz = zMid + sd * 4;
      S.box(x, groundTop + 1.0, zz, 2.2, 2.0, 2.2, 0xffffff);
      S.box(x, groundTop + 2.7, zz, 1.5, 1.5, 1.5, 0xffffff);
      S.box(x, groundTop + 2.8, zz + 0.78, 0.25, 0.25, 0.1, 0x222222);
      S.box(x + 0.4, groundTop + 2.8, zz + 0.78, 0.25, 0.25, 0.1, 0x222222);
      S.box(x, groundTop + 3.7, zz, 1.1, 0.7, 1.1, 0x222222);
    }
    // ice castle
    scCastleTower(S, -20, groundTop, zMid - 14, 3, 11, 0x9fd4f5, 0x6cc4f0);
    scCastleTower(S, -28, groundTop, zMid - 14, 3, 11, 0x9fd4f5, 0x6cc4f0);
    S.box(-24, groundTop + 4, zMid - 14, 6, 8, 5, 0xb6e2fb);
    addSpectator(group, 'Skeleton', 18, groundTop, zMid - 2, -0.7);
    addSpectator(group, 'Ghast', -24, baseY + 7, zMid + 10, 0.3);
  } else if (type === 'nether') {
    // lava lake
    S.box(0, groundTop - 2.2, zMid, 190, 3, len - 2, 0x3a1410);
    const lava = new THREE.Mesh(boxGeo, LAVA_MAT);
    lava.position.set(0, groundTop - 0.5, zMid);
    lava.scale.set(190, 0.4, len - 2);
    group.add(lava);
    // netherrack islands rising from lava
    for (let i = 0; i < 8; i++) {
      const sd = i % 2 ? -1 : 1;
      const x = sd * (16 + rnd() * 40), zz = zA + 4 - rnd() * len;
      const h = 3 + rnd() * 6;
      S.box(x, groundTop + h / 2, zz, 8 + rnd() * 6, h, 8 + rnd() * 6, 0x6e2424);
      S.box(x, groundTop + h + 0.2, zz, 8.4 + rnd() * 2, 0.5, 8.4, 0x8c2e2e);
    }
    // Nether fortress / castle on the left
    const cx = -34, cz = zMid;
    S.box(cx, groundTop + 3, cz, 22, 8, 18, 0x3a1a1e);
    S.box(cx, groundTop + 7.3, cz, 23, 0.8, 19, 0x4a2226);
    for (const [dx, dz] of [[-10, -8], [10, -8], [-10, 8], [10, 8]]) scCastleTower(S, cx + dx, groundTop, cz + dz, 2.8, 15, 0x32161a, 0xff3b3b);
    S.box(cx, groundTop + 3, cz + 9.1, 4, 6, 0.2, 0xff6a1a);
    S.box(cx + 11.1, groundTop + 10, cz, 0.2, 2.2, 1.4, 0xffb13b);
    S.box(cx - 11.1, groundTop + 10, cz, 0.2, 2.2, 1.4, 0xffb13b);
    // bridge from castle toward course
    S.box(cx + 17, groundTop + 6.6, cz, 14, 0.8, 3.2, 0x3a1a1e);
    for (let i = 0; i < 4; i++) S.box(cx + 12 + i * 3.5, groundTop + 7.6, cz + 1.6, 0.5, 1.4, 0.4, 0x3a1a1e), S.box(cx + 12 + i * 3.5, groundTop + 7.6, cz - 1.6, 0.5, 1.4, 0.4, 0x3a1a1e);
    // castle on the right
    const rx = 38, rz = zMid - 6;
    S.box(rx, groundTop + 4, rz, 16, 10, 14, 0x3a1a1e);
    scCastleTower(S, rx - 7, groundTop, rz + 6, 2.6, 17, 0x32161a, 0xff3b3b);
    scCastleTower(S, rx + 7, groundTop, rz - 6, 2.6, 14, 0x32161a, null);
    for (let i = 0; i < 3; i++) S.box(rx - 4 + i * 4, groundTop + 6.5, rz + 7.1, 1.2, 2.2, 0.15, 0xffb13b);
    // lava falls from floating rocks
    for (let i = 0; i < 3; i++) {
      const sd = i % 2 ? -1 : 1;
      const x = sd * (20 + rnd() * 10), zz = zA - rnd() * len;
      S.box(x, baseY + 9, zz, 6, 2.5, 6, 0x4a2226);
      const fall = new THREE.Mesh(boxGeo, LAVA_MAT);
      fall.position.set(x, (baseY + 8 + groundTop) / 2, zz + 2.6);
      fall.scale.set(1.6, baseY + 8 - groundTop, 0.5);
      group.add(fall);
    }
    // glowstone clusters
    for (let i = 0; i < 6; i++) {
      const x = (rnd() - 0.5) * 80, zz = zA - rnd() * len;
      S.box(x, baseY + 16 + rnd() * 6, zz, 1.6, 1.6, 1.6, 0xffe08a);
    }
    // basalt columns
    for (let i = 0; i < 6; i++) {
      const sd = i % 2 ? -1 : 1;
      const x = sd * (14 + rnd() * 12), zz = zA - rnd() * len;
      const h = 6 + rnd() * 8;
      S.box(x, groundTop + h / 2, zz, 2.2, h, 2.2, 0x3a3638);
    }
    addSpectator(group, 'Zombie Pigman', cx + 17, groundTop + 7.0, cz, 1.4);
    addSpectator(group, 'Ghast', 22, baseY + 8, zMid + 12, -0.5);
    addSpectator(group, 'Wither Skeleton', rx, groundTop + 9, rz, 2.6);
  } else {
    // The End: void with floating end-stone islands
    S.box(0, groundTop - 16, zMid, 220, 1, len - 2, 0x120a22);
    for (let i = 0; i < 9; i++) {
      const sd = i % 2 ? -1 : 1;
      const x = sd * (15 + rnd() * 45);
      const zz = zA + 6 - rnd() * (len + 8);
      const top = groundTop + rnd() * 7 - 2;
      const w = 8 + rnd() * 12;
      scIsland(S, x, top, zz, w, w * 0.9, 0xdcd498, 0xc9c184, 3 + rnd() * 4);
      if (rnd() < 0.6) {
        // chorus-like plants
        const px = x + (rnd() - 0.5) * w * 0.5, pz = zz + (rnd() - 0.5) * w * 0.5;
        S.box(px, top + 1.6, pz, 0.6, 3.2, 0.6, 0x7a4c9a);
        S.box(px + 0.9, top + 3.0, pz, 1.6, 0.6, 0.6, 0x7a4c9a);
        S.box(px + 1.5, top + 4.0, pz, 0.6, 1.8, 0.6, 0x8d5cb0);
        S.box(px + 1.5, top + 5.1, pz, 1.0, 0.6, 1.0, 0xd9a0ff);
      }
      if (rnd() < 0.45) {
        // obsidian pillar with crystal
        S.box(x, top + 5, zz, 2.2, 10, 2.2, 0x1a1026);
        S.box(x, top + 10.8, zz, 1.2, 1.2, 1.2, 0xff66ff);
      }
    }
    // big end city-like tower on one island
    const ex = -32, ez = zMid, et = groundTop + 2;
    scIsland(S, ex, et, ez, 20, 18, 0xdcd498, 0xc9c184, 6);
    S.box(ex, et + 7, ez, 7, 14, 7, 0x6a4a8a);
    S.box(ex, et + 14.5, ez, 9, 1.2, 9, 0x8a5fb0);
    S.box(ex, et + 17, ez, 5, 4, 5, 0x583282);
    S.box(ex, et + 20, ez, 1.4, 1.4, 1.4, 0xff66ff);
    for (let f = 0; f < 3; f++) S.box(ex, et + 3 + f * 4, ez + 3.55, 1.4, 2.0, 0.1, 0xd9a0ff);
    // end ship? simple floating purple ship
    const sx = 34, sz = zMid + 6, sy = baseY + 8;
    S.box(sx, sy, sz, 4, 2.2, 12, 0x6a4a8a);
    S.box(sx, sy + 1.6, sz - 1, 3, 1.2, 6, 0x8a5fb0);
    S.box(sx, sy + 4.5, sz + 1, 0.3, 5, 0.3, 0x3a2a22);
    S.box(sx + 1.6, sy + 5, sz + 1, 3, 3.4, 0.1, 0xd9c8ff);
    addSpectator(group, 'Enderman', ex + 6, et, ez + 4, -0.8);
    addSpectator(group, 'Enderman', 20, groundTop + 3, zMid - 10, 0.8);
  }

  S.build(group);

  if (spawnInfo) buildStartSigns(group, spawnInfo.x, spawnInfo.y, spawnInfo.z);
}

/* Start signs: placed to the SIDES and BEHIND the spawn pad, never across the path ahead. */
function buildStartSigns(group, x, y, z) {
  // Overhead start banner, high above the spawn pad: always readable, never between the camera and the player.
  const bz = z + 5.0, by = y + 6.6;
  const board = cube(group, x, by, bz, 11.0, 1.9, 0.35, 0x3c7d32);
  const sign = makeTextPlane('MONSTER SCHOOL OBBY', 10.6, 1.6, '#1d4d25', '#ffd83d', '#ffd83d');
  sign.position.set(x, by, bz + 0.2);
  group.add(sign);
  const signBack = makeTextPlane('MONSTER SCHOOL OBBY', 10.6, 1.6, '#1d4d25', '#ffd83d', '#ffd83d');
  signBack.position.set(x, by, bz - 0.2);
  signBack.rotation.y = Math.PI;
  group.add(signBack);
  W.occluders.push(board, sign, signBack);
  // Side sign boards on posts, left and right of the spawn pad, turned toward the start camera.
  for (const sd of [-1, 1]) {
    const sx = x + sd * 8.6, sz = z - 7.0;
    cube(group, sx, y + 1.3, sz, 0.3, 2.6, 0.3, 0x8b5a2b);
    const b2 = cube(group, sx, y + 3.3, sz, 5.2, 1.7, 0.3, 0x3c7d32);
    b2.rotation.y = sd * 0.35;
    const t2 = makeTextPlane('START', 4.9, 1.4, '#1d4d25', '#ffd83d', '#ffd83d');
    t2.position.set(sx + Math.sin(sd * 0.35) * 0.2, y + 3.3, sz + Math.cos(0.35) * 0.2);
    t2.rotation.y = sd * 0.35;
    group.add(t2);
    const t3 = makeTextPlane('START', 4.9, 1.4, '#1d4d25', '#ffd83d', '#ffd83d');
    t3.position.set(sx - Math.sin(sd * 0.35) * 0.45, y + 3.3, sz - Math.cos(0.35) * 0.45);
    t3.rotation.y = Math.PI + sd * 0.35;
    group.add(t3);
  }
}

function generateNextStage() {
  const stageId = W.nextStageId++;
  const biomeIdx = themeBiomeForStage(stageId);
  const biome = BIOMES[biomeIdx];
  const rnd = W.rng;
  const group = new THREE.Group();
  worldGroup.add(group);

  const palMats = biome.palette.map(([a, b], i) => makeStudMat(a, b, 'b' + biomeIdx + '_' + i));
  const pickMat = (i) => palMats[i % palMats.length];

  let { x, y, z } = W.cursor;
  const startZ = z;

  if (stageId === 1) {
    // Spawn checkpoint pad
    addCheckpoint(group, 0, x, y, z, true);
    z -= 3.5;
  }

  // Choose 3 exciting obstacle segments per stage!
  const allPatterns = ['stepping', 'zigzag', 'stairs', 'beam', 'moving', 'crumble', 'bounce', 'lava', 'sweeper', 'spiral', 'branch', 'tower'];
  let chosen;
  if (stageId === 1) chosen = ['stepping', 'branch', 'spiral'];
  else if (stageId === 2) chosen = ['tower', 'beam', 'lava'];
  else if (stageId === 3) chosen = ['moving', 'branch', 'stepping'];
  else if (stageId === 4) chosen = ['sweeper', 'spiral', 'tower'];
  else {
    chosen = [];
    for (let i = 0; i < 3; i++) chosen.push(allPatterns[Math.floor(rnd() * allPatterns.length)]);
    // Every stage gets at least one vertical / branching piece so the obby stays varied
    if (!chosen.some(c => c === 'spiral' || c === 'branch' || c === 'tower')) chosen[Math.floor(rnd() * 3)] = ['spiral', 'branch', 'tower'][Math.floor(rnd() * 3)];
  }

  let colorIdx = stageId;

  for (const pat of chosen) {
    if (pat === 'stepping') {
      // 4 crisp floating stepping-stone jumps!
      for (let i = 0; i < 4; i++) {
        const gap = 2.0 + rnd() * 0.85;
        const sz = 2.3 + rnd() * 0.5;
        const sx = 2.5 + rnd() * 0.6;
        z -= gap + sz / 2;
        x += (rnd() - 0.5) * 1.4;
        y += (rnd() - 0.45) * 0.55;
        addPlatform(group, stageId, x, y, z, sx, 0.75, sz, pickMat(colorIdx++));
        if (i % 2 === 0) addCoin(group, stageId, x, y + 1.0, z);
        z -= sz / 2;
      }
    } else if (pat === 'zigzag') {
      // Alternating left-right diagonal jumps!
      let dir = rnd() < 0.5 ? -1 : 1;
      for (let i = 0; i < 4; i++) {
        const gap = 1.85 + rnd() * 0.65;
        const sz = 2.2, sx = 2.3;
        z -= gap + sz / 2;
        x += dir * (2.2 + rnd() * 0.5);
        dir = -dir;
        addPlatform(group, stageId, x, y, z, sx, 0.75, sz, pickMat(colorIdx++));
        addCoin(group, stageId, x, y + 1.0, z);
        z -= sz / 2;
      }
    } else if (pat === 'stairs') {
      // Rainbow ascending stairs + top landing + descending hop!
      for (let i = 0; i < 4; i++) {
        z -= 1.75 + 1.1;
        y += 0.85;
        addPlatform(group, stageId, x, y, z, 3.0, 0.7, 2.2, pickMat(colorIdx++));
        if (i === 1 || i === 3) addCoin(group, stageId, x, y + 1.05, z);
        z -= 1.1;
      }
      // Step down slightly onto a landing
      z -= 2.3 + 1.4;
      y -= 0.7;
      addPlatform(group, stageId, x, y, z, 3.4, 0.8, 2.8, pickMat(colorIdx++));
      z -= 1.4;
    } else if (pat === 'beam') {
      // Narrow balance beam + optional coin side-path!
      z -= 1.9 + 4.0;
      addPlatform(group, stageId, x, y, z, 1.15, 0.6, 8.0, pickMat(colorIdx++));
      addCoin(group, stageId, x, y + 1.0, z + 1.8);
      addCoin(group, stageId, x, y + 1.0, z - 1.8);
      // Optional side-path with bonus coins!
      const side = rnd() < 0.5 ? -1 : 1;
      addPlatform(group, stageId, x + side * 3.1, y + 0.4, z, 2.1, 0.6, 2.4, pickMat(colorIdx++));
      addCoin(group, stageId, x + side * 3.1, y + 1.4, z + 0.5);
      addCoin(group, stageId, x + side * 3.1, y + 1.4, z - 0.5);
      z -= 4.0;
    } else if (pat === 'moving') {
      // 2 moving platforms carrying the player!
      for (let i = 0; i < 2; i++) {
        z -= 2.1 + 1.4;
        const p = addPlatform(group, stageId, x, y, z, 3.0, 0.7, 2.8, pickMat(colorIdx++), 'moving', {
          moveAxis: 'x', moveAmp: 2.3, moveSpeed: 1.55 + (i * 0.35), movePhase: i * Math.PI
        });
        addCoin(group, stageId, x, y + 1.1, z);
        z -= 1.4;
      }
    } else if (pat === 'crumble') {
      // 3 crumbling / disappearing blocks!
      for (let i = 0; i < 3; i++) {
        z -= 1.95 + 1.2;
        addPlatform(group, stageId, x + (i - 1) * 0.7, y, z, 2.5, 0.7, 2.4, CRUMBLE_MAT, 'crumble');
        if (i === 1) addCoin(group, stageId, x, y + 1.05, z);
        z -= 1.2;
      }
    } else if (pat === 'bounce') {
      // Neon bounce pad launching across a big exciting gap onto a high platform!
      z -= 1.9 + 1.3;
      addPlatform(group, stageId, x, y, z, 2.8, 0.7, 2.6, BOUNCE_MAT, 'bounce', { bouncePower: 18.8 });
      // Midair coin arc
      addCoin(group, stageId, x, y + 3.2, z - 3.0);
      addCoin(group, stageId, x, y + 4.1, z - 4.8);
      z -= 1.3 + 5.6 + 1.8;
      y += 2.2;
      addPlatform(group, stageId, x, y, z, 4.0, 0.85, 3.6, pickMat(colorIdx++));
      z -= 1.8;
    } else if (pat === 'spiral') {
      // Spiral tower: jump around a tall central pillar, climbing up, then hop off the top!
      const R = 4.0;
      const cx = x, cz = z - 2.0 - R - 1.4;
      const steps = 10; // 9 turns of 60° = 540°, ends on the far (-Z) side
      const baseY = y;
      let ang = Math.PI / 2; // start at the side facing the player (+Z)
      for (let i = 0; i < steps; i++) {
        const px = cx + Math.cos(ang) * R, pz = cz + Math.sin(ang) * R;
        y += i === 0 ? 0.4 : 0.8;
        addPlatform(group, stageId, px, y, pz, 2.7, 0.7, 2.7, pickMat(colorIdx++));
        if (i % 2 === 1) addCoin(group, stageId, px, y + 1.1, pz);
        ang -= Math.PI / 3;
      }
      // central decorative pillar (not solid, purely visual)
      const topY = y;
      const pil1 = cube(group, cx, (baseY - 18 + baseY - 0.9) / 2, cz, 1.7, (baseY - 0.9) - (baseY - 18), 1.7, 0x8d8f96); W.occluders.push(pil1);
      cube(group, cx, baseY - 1.1, cz, 2.3, 0.4, 2.3, 0xffd83d);
      // exit platform ahead of the tower, slightly lower
      x = cx;
      z = cz - R - 1.2 - 1.7;
      y -= 0.6;
      addPlatform(group, stageId, x, y, z, 3.6, 0.8, 3.4, pickMat(colorIdx++));
      addCoin(group, stageId, x, y + 1.1, z);
      z -= 1.7;
    } else if (pat === 'tower') {
      // Vertical climbing tower: alternating ledges going up around a square column, then a drop down
      const cx = x, cz = z - 2.2 - 3.2;
      const baseY = y;
      const spots = [[0, 1], [1, 0], [0, -1], [-1, 0], [0, 1], [1, 0]];
      for (let i = 0; i < spots.length; i++) {
        y += i === 0 ? 0.5 : 1.05;
        const px = cx + spots[i][0] * 3.1, pz = cz + spots[i][1] * 3.1;
        addPlatform(group, stageId, px, y, pz, 2.5, 0.65, 2.5, pickMat(colorIdx++));
        if (i % 2 === 0) addCoin(group, stageId, px, y + 1.1, pz);
      }
      const pil2 = cube(group, cx, (baseY - 18 + baseY - 0.9) / 2, cz, 1.9, (baseY - 0.9) - (baseY - 18), 1.9, 0x7a5a3a); W.occluders.push(pil2);
      // top platform
      y += 0.6;
      addPlatform(group, stageId, cx, y, cz, 3.4, 0.7, 3.4, CHECKPOINT_OFF_MAT);
      addCoin(group, stageId, cx, y + 1.2, cz);
      // drop down forward onto a landing
      z = cz - 1.7 - 2.2 - 1.8;
      y -= 2.4;
      x = cx;
      addPlatform(group, stageId, x, y, z, 3.8, 0.8, 3.6, pickMat(colorIdx++));
      z -= 1.8;
    } else if (pat === 'branch') {
      // Branching routes: left = easy wide steps, right = trickier narrow steps with bonus coins. Both rejoin!
      z -= 2.0 + 1.8;
      addPlatform(group, stageId, x, y, z, 8.6, 0.8, 3.6, pickMat(colorIdx++));
      const splitZ = z - 1.8;
      const baseY = y;
      // left easy route
      let lz = splitZ;
      for (let i = 0; i < 3; i++) {
        lz -= 1.9 + 1.5;
        addPlatform(group, stageId, x - 3.4, baseY + 0.2, lz, 3.2, 0.7, 3.0, pickMat(colorIdx++));
        if (i === 1) addCoin(group, stageId, x - 3.4, baseY + 1.3, lz);
        lz -= 1.5;
      }
      // right tricky route: narrower, rising, more coins
      let rz = splitZ;
      for (let i = 0; i < 4; i++) {
        rz -= 1.7 + 1.0;
        addPlatform(group, stageId, x + 3.6 + (i % 2 ? 0.6 : -0.4), baseY + 0.5 + i * 0.55, rz, 2.0, 0.65, 2.0, pickMat(colorIdx++));
        addCoin(group, stageId, x + 3.6 + (i % 2 ? 0.6 : -0.4), baseY + 1.6 + i * 0.55, rz);
        rz -= 1.0;
      }
      const endBranch = Math.min(lz, rz);
      z = endBranch - 1.9 - 2.0;
      y = baseY + 0.4;
      addPlatform(group, stageId, x, y, z, 9.2, 0.8, 4.0, pickMat(colorIdx++));
      z -= 2.0;
    } else if (pat === 'lava') {
      // Wide platform with glowing lava kill-brick stripes to jump over!
      z -= 2.0 + 4.6;
      addPlatform(group, stageId, x, y, z, 4.4, 0.85, 9.2, pickMat(colorIdx++));
      addHazardStrip(group, stageId, x, y, z + 2.0, 4.2, 0.24, 1.05);
      addHazardStrip(group, stageId, x, y, z - 1.6, 4.2, 0.24, 1.05);
      addCoin(group, stageId, x, y + 1.5, z + 2.0);
      addCoin(group, stageId, x, y + 1.5, z - 1.6);
      z -= 4.6;
    } else if (pat === 'sweeper') {
      // Wide arena platform with a spinning Roblox sweeper bar!
      z -= 2.0 + 3.6;
      addPlatform(group, stageId, x, y, z, 6.2, 0.85, 7.2, pickMat(colorIdx++));
      addSweeper(group, stageId, x, y + 0.58, z, 5.8, (rnd() < 0.5 ? 1 : -1) * (1.65 + Math.min(stageId * 0.08, 1.1)));
      addCoin(group, stageId, x - 1.8, y + 1.2, z);
      addCoin(group, stageId, x + 1.8, y + 1.2, z);
      z -= 3.6;
    }
  }

  // New obstacles, winter elements, secret chests & theme props (js/parkour2.js)
  if (window.__mspParkour2 && window.__mspParkour2.extendStage) {
    const ext = window.__mspParkour2.extendStage({
      group, stageId, biomeIdx, biome, rnd, pickMat,
      addPlatform, addCoin, addHazardStrip, addSweeper, cube, mat,
      x, y, z, colorIdx
    });
    if (ext) { x = ext.x; y = ext.y; z = ext.z; colorIdx = ext.colorIdx; }
  }

  // Stage-end Checkpoint platform!
  z -= 2.2 + 2.7;
  // Gently keep X from drifting too far
  x = x * 0.65;
  const cpPlat = addCheckpoint(group, stageId, x, y, z, false);
  if (window.__mspParkour2 && window.__mspParkour2.decorateCheckpoint) {
    window.__mspParkour2.decorateCheckpoint(group, cpPlat, stageId, biomeIdx);
  }
  const cpX = x, cpY = y, cpZ = z;
  z -= 2.7;

  W.cursor = { x, y, z };
  W.stages.push({ id: stageId, biomeIdx, group, startZ, endZ: z, cpX, cpY, cpZ });
  const ys = W.platforms.filter(p => p.stage === stageId || (stageId === 1 && p.stage === 0)).map(p => p.y);
  const lowY = ys.length ? Math.min(...ys) : y;
  buildStageScenery(group, biome, stageId, startZ, z, lowY, rnd, stageId === 1 ? { x: 0, y: 0, z: 0 } : null);
}

function pruneOldStages(minStageToKeep) {
  while (W.stages.length && W.stages[0].id < minStageToKeep) {
    const st = W.stages.shift();
    worldGroup.remove(st.group);
    st.group.traverse(o => { if (o.userData && o.userData.merged) o.geometry.dispose(); });
    W.occluders = W.occluders.filter(o => { let q = o; while (q) { if (q === st.group) return false; q = q.parent; } return true; });
    W.platforms = W.platforms.filter(p => p.bossArena || p.pkBossArena || p.stage >= minStageToKeep);
    if (window.__mspParkour2 && window.__mspParkour2.prune) window.__mspParkour2.prune(minStageToKeep);
    W.hazards = W.hazards.filter(h => h.stage >= minStageToKeep);
    W.sweepers = W.sweepers.filter(s => s.stage >= minStageToKeep);
    W.coins = W.coins.filter(c => c.stage >= minStageToKeep);
  }
}

/* ------------------------------------------------------------------ */
/* Particles & Projectiles                                             */
/* ------------------------------------------------------------------ */
function spawnBurst(x, y, z, color, count = 14, speed = 6) {
  const m = mat(color);
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(boxGeo, m);
    const s = 0.14 + Math.random() * 0.18;
    mesh.scale.set(s, s, s);
    mesh.position.set(x, y, z);
    fxGroup.add(mesh);
    W.particles.push({
      mesh,
      vx: (Math.random() - 0.5) * speed * 2,
      vy: 2 + Math.random() * speed,
      vz: (Math.random() - 0.5) * speed * 2,
      life: 0.45 + Math.random() * 0.4
    });
  }
}

/* ------------------------------------------------------------------ */
/* Player & Game State                                                 */
/* ------------------------------------------------------------------ */
const playerRoot = new THREE.Group();
scene.add(playerRoot);

let selected = store.get('char', 'Wither Skeleton');
if (!CHARACTERS.includes(selected)) selected = 'Wither Skeleton';
let player = null;

function setCharacter(name) {
  if (!CHARACTERS.includes(name)) return;
  selected = name;
  store.set('char', name);
  if (player) playerRoot.remove(player);
  player = makeCharacter(name);
  glassesMesh = null;
  eyesBulged = false;
  if (typeof resetAbilityState === 'function' && G) resetAbilityState();
  if (typeof clearHackModes === 'function' && G) { clearHackModes(); closeFlipBar(); }
  const sc = player.userData.gameplayScale || 1;
  player.scale.set(sc, sc, sc);
  playerRoot.add(player);
  updateCharLabels();
  updateAbilityButtons();
  updateMenuStats();
  if (window.__mspParkour2 && window.__mspParkour2.onCharacterChanged) window.__mspParkour2.onCharacterChanged();
}

const G = {
  state: 'menu', // 'menu' | 'playing' | 'paused' | 'wasted'
  x: 0, y: 0, z: 0,
  vx: 0, vy: 0, vz: 0,
  facing: Math.PI, // facing -Z initially
  onGround: true,
  groundPlat: null,
  coyote: 0,
  jumpBuf: 0,
  running: false,
  touchSprint: false,
  stage: 1,
  bestStage: store.get('bestStage', 1),
  dist: 0,
  bestDist: store.get('bestDist', 0),
  coins: 0,
  totalCoins: store.get('totalCoins', 0),
  cp: { x: 0, y: 0, z: 0 },
  biomeIdx: 0,
  // Camera orbit
  camYaw: 0,       // 0 looks toward -Z
  camPitch: 0.36,
  camDist: 9.6,
  shake: 0,
  // Abilities
  abCd: 0,
  witherTimer: 0,
  hoverTimer: 0,
  boostTimer: 0,
  magnetTimer: 0,
  invulnTimer: 0,
  wastedTimer: 0,
  // New abilities
  flyMode: false,
  flyUpHeld: false,
  flyDownHeld: false,
  sizeMode: 0,
  hackTimer: 0,
  glasses: false,
  bottle: null,
  explode: null,
  heldBlock: null,
  heldMesh: null,
  heldTimer: 0,
  hopTimer: 0,
  // Input
  keys: new Set(),
  joyX: 0,
  joyY: 0,
  joyPointerId: null,
  camPointerId: null,
  camLastX: 0,
  camLastY: 0
};

function resetRun() {
  clearWorld();
  for (let i = 0; i < 5; i++) generateNextStage();
  G.x = 0; G.y = 0.05; G.z = 0;
  G.vx = 0; G.vy = 0; G.vz = 0;
  G.facing = Math.PI;
  G.onGround = true;
  G.groundPlat = W.platforms[0] || null;
  G.coyote = 0.14; G.jumpBuf = 0;
  G.stage = 1;
  G.dist = 0;
  G.coins = 0;
  G.cp = { x: 0, y: 0, z: 0 };
  G.biomeIdx = 0;
  G.camYaw = 0; G.camPitch = 0.36; G.camDist = 9.6;
  G.abCd = 0; G.witherTimer = 0; G.hoverTimer = 0; G.boostTimer = 0; G.magnetTimer = 0; G.invulnTimer = 0;
  resetAbilityState();
  clearHackModes();
  closeFlipBar();
  playerRoot.position.set(G.x, G.y, G.z);
  playerRoot.rotation.set(0, G.facing, 0);
  updateHud();
  updateAbilityBtn();
}

function respawnAtCheckpoint(silent) {
  G.x = G.cp.x;
  G.y = G.cp.y + 0.35;
  G.z = G.cp.z;
  G.vx = 0; G.vy = 0; G.vz = 0;
  G.onGround = false;
  G.groundPlat = null;
  G.invulnTimer = 1.6;
  G.state = 'playing';
  cancelExplode();
  cancelBottle();
  restoreTakenBlock();
  G.flyUpHeld = false; G.flyDownHeld = false;
  showGlasses(false);
  hide('heroPowers');
  if (player) player.rotation.x = 0;
  clearWastedFx();
  if (player) player.rotation.x = 0;
  show('hud');
  updateTouchVisibility();
  spawnBurst(G.x, G.y + 0.8, G.z, 0x5eff7a, 16, 5);
  if (!silent) {
    AudioSys.sfx('checkpoint');
    toast('🚩 Checkpoint — Stage ' + G.stage);
  }
}

function triggerWasted(reasonKey) {
  if (window.__mspAfk && window.__mspAfk.active) return; // AFK players are safe
  if (window.__mspImmortal && window.__mspImmortal.blockWasted(reasonKey)) return; // Wither Immortal
  if (typeof Boss !== 'undefined' && (Boss.phase === 'intro' || Boss.phase === 'carry' || Boss.phase === 'victory')) return;
  if (G.state !== 'playing') return;
  G.state = 'wasted';
  G.wastedTimer = 2.2;
  if (typeof AudioSys !== 'undefined') AudioSys.syncFileVolume();
  wastedFx.active = true;
  wastedFx.t = 0;
  wastedFx.reason = reasonKey;
  wastedFx.baseDist = G.camDist;
  G.joyX = 0; G.joyY = 0;
  G.keys.clear();
  closeFlipBar();
  closeHackMenu();
  hide('sizePicker');
  if (G.bottle && !G.bottle.success) { fxGroup.remove(G.bottle.mesh); G.bottle = null; G.bottleMiss = false; }
  AudioSys.init();
  ClipBank.play('wasted.mp3', 1);
  G.shake = 0.45;
  flashImpact(reasonKey);
  wastedCanvas().classList.add('wasted-gray');
  $('wastedVignette').classList.add('on');
  $('wastedReason').textContent = t(reasonKey);
  $('wastedStatus').textContent = 'Stage ' + G.stage + ' · ' + G.dist + 'm · ' + G.coins + ' coins · Tap to respawn';
  hide('touch');
  hide('hud');
  hide('hint');
  hide('speech');
  hide('biomeBanner');
  const w = $('wasted');
  w.classList.remove('hidden');
  w.classList.remove('show-anim'); void w.offsetWidth; w.classList.add('show-anim');
}

function startGame() {
  clearWastedFx();
  closeFlipBar();
  AudioSys.init();
  AudioSys.startMusic();
  AudioSys.sfx('click');
  resetRun();
  G.state = 'playing';
  hideAllScreens();
  show('hud');
  updateTouchVisibility();
  showHint();
  showBiomeBanner();
}

function pauseGame() {
  if (G.state !== 'playing') return;
  closeFlipBar();
  closeHackMenu();
  G.state = 'paused';
  G.keys.clear(); G.joyX = 0; G.joyY = 0;
  $('pauseStats').textContent = '🚩 Stage ' + G.stage + ' · 🏁 ' + G.dist + ' m · 🪙 ' + G.coins;
  hide('touch');
  show('pause');
}

function resumeGame() {
  if (G.state !== 'paused') return;
  hide('pause');
  G.state = 'playing';
  updateTouchVisibility();
}

function goMenu() {
  G.state = 'menu';
  clearWastedFx();
  closeFlipBar();
  clearHackModes();
  hide('sizePicker');
  G.keys.clear(); G.joyX = 0; G.joyY = 0;
  hideAllScreens();
  hide('hud'); hide('touch'); hide('hint');
  resetRun();
  show('menu');
  updateMenuStats();
}

function updateTouchVisibility() {
  if (G.state === 'playing') show('touch');
  else hide('touch');
}

/* ------------------------------------------------------------------ */
/* Abilities (all 9 characters adapted for 3D Obby!)                   */
/* ------------------------------------------------------------------ */
function clearNearbyHazards(radius, duration) {
  const until = performance.now() / 1000 + duration;
  let count = 0;
  for (const h of W.hazards) {
    if (Math.hypot(h.x - G.x, h.z - G.z) < radius) {
      h.disabledUntil = until;
      h.mesh.visible = false;
      spawnBurst(h.x, h.y + 0.3, h.z, 0xff8800, 8, 5);
      count++;
    }
  }
  for (const s of W.sweepers) {
    if (Math.hypot(s.cx - G.x, s.cz - G.z) < radius) {
      s.disabledUntil = until;
      s.bar.visible = false;
      spawnBurst(s.cx, s.cy + 0.3, s.cz, 0xff3366, 10, 5);
      count++;
    }
  }
  return count;
}


/* ------------------------------------------------------------------ */
/* Character abilities (Anisa's specification)                          */
/* ------------------------------------------------------------------ */
const GLASSES_ROWS = [
  '############################..',
  '########W##.########W##.....#.',
  '.######W##...######W##.......#',
  '..####W##.....####W##.........',
  '...#####.......#####..........'
];
let glassesTex = null;
function getGlassesTex() {
  if (glassesTex) return glassesTex;
  const c = document.createElement('canvas');
  c.width = 30; c.height = 5;
  const ctx = c.getContext('2d');
  GLASSES_ROWS.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === '#') { ctx.fillStyle = '#0b0b0b'; ctx.fillRect(x, y, 1, 1); }
      else if (row[x] === 'W') { ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, 1, 1); }
    }
  });
  glassesTex = new THREE.CanvasTexture(c);
  glassesTex.magFilter = THREE.NearestFilter;
  glassesTex.minFilter = THREE.NearestFilter;
  glassesTex.colorSpace = THREE.SRGBColorSpace;
  return glassesTex;
}
// eye height, front of face, glasses width (model units, before gameplay scale)
const GLASSES_POS = {
  Ghast: [2.26, 0.975, 1.75],
  Creeper: [1.555, 0.292, 0.66],
  'Zombie Pigman': [1.658, 0.262, 0.60],
  'Wither Skeleton': [2.025, 0.292, 0.66],
  Slime: [0.51, 0.345, 0.72],
  Enderman: [2.518, 0.282, 0.64],
  Zombie: [1.658, 0.262, 0.60],
  Skeleton: [1.678, 0.262, 0.60],
  Herobrine: [1.658, 0.262, 0.60]
};
let glassesMesh = null;
function showGlasses(on) {
  G.glasses = !!on;
  if (glassesMesh) { glassesMesh.parent && glassesMesh.parent.remove(glassesMesh); glassesMesh = null; }
  if (!on || !player) return;
  const pos = GLASSES_POS[selected] || GLASSES_POS.Zombie;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: getGlassesTex(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }));
  m.scale.set(pos[2], pos[2] * 5 / 30, 1);
  m.position.set(0, pos[0], pos[1]);
  m.renderOrder = 3;
  player.add(m);
  glassesMesh = m;
}

function makeBottleMesh() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.42, 8), new THREE.MeshLambertMaterial({ color: 0x3fa9f5, transparent: true, opacity: 0.9 }));
  body.position.y = 0.21;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.18, 8), new THREE.MeshLambertMaterial({ color: 0x7cc8ff, transparent: true, opacity: 0.9 }));
  neck.position.y = 0.5;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 8), new THREE.MeshLambertMaterial({ color: 0x1d5fa8 }));
  cap.position.y = 0.61;
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 8), new THREE.MeshLambertMaterial({ color: 0x1f6fd1 }));
  water.position.y = 0.09;
  g.add(body, neck, cap, water);
  g.scale.set(1.7, 1.7, 1.7);
  return g;
}

const isFlyer = () => selected === 'Ghast' || ((selected === 'Wither Skeleton' || selected === 'Herobrine') && G.flyMode);
const canToggleFly = () => selected === 'Wither Skeleton' || selected === 'Herobrine';
const canUseBlock = () => selected === 'Enderman' || selected === 'Herobrine';

function sizeFactor() {
  if (selected !== 'Slime' && selected !== 'Herobrine') return 1;
  return G.sizeMode === 1 ? 1.55 : G.sizeMode === 2 ? 0.62 : 1;
}

/* ---- temporary objects ---- */
const tempBlocks = []; // { mesh, life, platform }
function addTempBlock(x, y, z, sx, sy, sz, color, life, type = 'normal') {
  const m = new THREE.Mesh(boxGeo, new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.25, transparent: true, opacity: 0.92 }));
  m.position.set(x, y - sy / 2, z);
  m.scale.set(sx, sy, sz);
  fxGroup.add(m);
  const p = {
    mesh: m, x, y, z, sx, sy, sz, type, stage: -1,
    baseX: x, baseY: y, baseZ: z, prevX: x, prevY: y, prevZ: z,
    crumbleState: 'solid', crumbleTimer: 0, activated: false, temp: true
  };
  W.platforms.push(p);
  tempBlocks.push({ mesh: m, life, platform: p });
  return p;
}
function updateTempBlocks(dt) {
  for (let i = tempBlocks.length - 1; i >= 0; i--) {
    const b = tempBlocks[i];
    b.life -= dt;
    if (b.life < 2) b.mesh.visible = Math.floor(b.life * 8) % 2 === 0;
    if (b.life <= 0) {
      fxGroup.remove(b.mesh);
      W.platforms = W.platforms.filter(p => p !== b.platform);
      tempBlocks.splice(i, 1);
    }
  }
}

/* ---- Enderman block ---- */
function restoreTakenBlock() {
  if (G.heldBlock) {
    if (!G.heldBlock.single && G.heldBlock.mesh) {
      G.heldBlock.taken = false;
      G.heldBlock.mesh.visible = G.heldBlock._wasVisible !== false;
    }
    G.heldBlock = null;
  }
  if (G.cutMark) { fxGroup.remove(G.cutMark); G.cutMark = null; }
  if (G.heldMesh) { fxGroup.remove(G.heldMesh); G.heldMesh = null; }
  G.heldTimer = 0;
  updateBlockBtn();
}
function toggleBlock() {
  if (G.state !== 'playing' || !canUseBlock()) return;
  if (G.explode) return;
  if (G.heldBlock) {
    // place the single held cube in front of the player as a solid walkable block
    const fx = Math.sin(G.facing), fz = Math.cos(G.facing);
    const px = G.x + fx * 2.6, pz = G.z + fz * 2.6;
    const py = G.y;
    addTempBlock(px, py, pz, 1.8, 1.0, 1.8, G.heldBlock.color || 0x9b59d0, 16);
    AudioSys.sfx('teleport');
    spawnBurst(px, py + 0.5, pz, 0xd85aff, 16, 5);
    toast('🧱 BLOCK PLACED!');
    restoreTakenBlock();
    return;
  }
  const fx = Math.sin(G.facing), fz = Math.cos(G.facing);
  let best = null, bestD = 1e9;
  for (const p of W.platforms) {
    if (p.type === 'crumble' && p.crumbleState === 'gone') continue;
    if (p.taken) continue;
    const dx = p.x - G.x, dz = p.z - G.z;
    const d = Math.hypot(dx, dz);
    if (d > 9) continue;
    const ahead = d > 0.01 ? (dx * fx + dz * fz) / d : 0;
    const score = d - ahead * 3 + Math.abs(p.y - G.y) * 0.5 + (p === G.groundPlat ? 1.5 : 0);
    if (score < bestD) { bestD = score; best = p; }
  }
  if (!best) best = G.groundPlat;
  if (!best) { toast('🧱 No block nearby!'); return; }
  // Take ONE small Minecraft-sized cube piece; the platform itself stays intact.
  let color = 0x9b59d0;
  try {
    const m = best.mesh.material;
    const mm = Array.isArray(m) ? m[0] : m;
    if (mm && mm.color) color = mm.color.getHex();
  } catch (e) {}
  G.heldBlock = { single: true, color, source: best };
  G.heldTimer = 20;
  const hm = new THREE.Mesh(boxGeo, new THREE.MeshLambertMaterial({ color }));
  hm.scale.set(0.62, 0.62, 0.62);
  fxGroup.add(hm);
  G.heldMesh = hm;
  // small purple-outlined cutout mark on the edge of the source platform (visual cue only)
  if (G.cutMark) { fxGroup.remove(G.cutMark); G.cutMark = null; }
  const mark = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: 0xd85aff, wireframe: true }));
  const ex = best.x + (best.sx / 2) * 0.7, ez = best.z + (best.sz / 2) * 0.7;
  mark.position.set(ex, best.y - 0.25, ez);
  mark.scale.set(0.6, 0.5, 0.6);
  fxGroup.add(mark);
  G.cutMark = mark;
  AudioSys.sfx('teleport');
  spawnBurst(best.x, best.y + 0.4, best.z, 0xd85aff, 14, 5);
  toast('🧱 BLOCK TAKEN! Press BLOCK again to place it.');
  updateBlockBtn();
  updateHeldBlock(0);
}
function updateHeldBlock(dt) {
  if (!G.heldBlock) return;
  if (!G.heldBlock.single && !W.platforms.includes(G.heldBlock)) { G.heldBlock = null; if (G.heldMesh) { fxGroup.remove(G.heldMesh); G.heldMesh = null; } updateBlockBtn(); return; }
  G.heldTimer -= dt;
  if (G.heldMesh) {
    const fx = Math.sin(G.facing), fz = Math.cos(G.facing);
    const rx = Math.cos(G.facing), rz = -Math.sin(G.facing);
    // classic Enderman pose: hold the cube in front of the chest, well above the feet
    G.heldMesh.position.set(G.x + fx * 0.75, G.y + 1.75 + Math.sin(performance.now() / 250) * 0.06, G.z + fz * 0.75);
    G.heldMesh.scale.set(0.62, 0.62, 0.62);
    G.heldMesh.rotation.y += dt * 1.5;
  }
  if (G.heldTimer <= 0) { restoreTakenBlock(); toast('🧱 The block went back!'); }
}
function updateBlockBtn() {
  const l = $('blockLbl');
  if (l) l.textContent = G.heldBlock ? 'PLACE' : 'BLOCK';
}

/* ---- flight toggle ---- */
function toggleFly() {
  if (G.state !== 'playing' || !canToggleFly()) return;
  G.flyMode = !G.flyMode;
  if (G.flyMode) { G.vy = 3; G.onGround = false; toast('🪽 FLYING! UP / DOWN or Space / ' + prettyKey(keybinds.flyDown)); }
  else toast('🪽 Flying off');
  AudioSys.sfx('bounce');
  updateAbilityButtons();
}

/* ---- projectiles that clear hazards ---- */
function shootProjectile(kind) {
  const fx = Math.sin(G.facing), fz = Math.cos(G.facing);
  let mesh;
  if (kind === 'fire') {
    mesh = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff6a00 }));
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.62, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffcc33, transparent: true, opacity: 0.45 }));
    mesh.add(core, glow);
    mesh.position.set(G.x + fx * 0.9, G.y + 1.6, G.z + fz * 0.9);
  } else {
    mesh = cube(fxGroup, G.x + fx * 0.8, G.y + 1.1, G.z + fz * 0.8, 0.12, 0.12, 1.0, 0xd8c08a);
    const tip = cube(mesh, 0, 0, 0.55, 1.8, 1.8, 0.18, 0x8ef8ff);
    mesh.rotation.y = G.facing;
  }
  if (kind === 'fire') fxGroup.add(mesh);
  W.projectiles.push({ mesh, vx: fx * 24, vy: 0, vz: fz * 24, life: 1.3, kind, hit: true });
}
function projectileHits(pr) {
  const px = pr.mesh.position.x, py = pr.mesh.position.y, pz = pr.mesh.position.z;
  const until = performance.now() / 1000 + 6;
  let n = 0;
  for (const h of W.hazards) {
    if (h.disabledUntil > 0) continue;
    if (Math.hypot(h.x - px, h.z - pz) < Math.max(h.sx, h.sz) / 2 + 1.2 && Math.abs(h.y - py) < 3.5) {
      h.disabledUntil = until; h.mesh.visible = false;
      spawnBurst(h.x, h.y + 0.3, h.z, pr.kind === 'fire' ? 0xff8800 : 0x8ef8ff, 10, 5); n++;
    }
  }
  for (const s of W.sweepers) {
    if (s.disabledUntil > 0) continue;
    if (Math.hypot(s.cx - px, s.cz - pz) < s.length / 2 + 1.2 && Math.abs(s.cy - py) < 3.5) {
      s.disabledUntil = until; s.bar.visible = false;
      spawnBurst(s.cx, s.cy + 0.3, s.cz, pr.kind === 'fire' ? 0xff3366 : 0x8ef8ff, 10, 5); n++;
    }
  }
  return n;
}

/* ---- individual abilities ---- */
function abFireball() {
  AudioSys.sfx('fire');
  shootProjectile('fire');
  startGhastShoot();
  toast('🔥 FIREBALL!');
}
function abArrow() {
  startBowShot();
  toast('🏹 ARROW!');
}
function abArrowLegacy() {
  AudioSys.sfx('bow');
  shootProjectile('arrow');
  toast('🏹 ARROW!');
}
function abTeleport() {
  AudioSys.sfx('teleport');
  const fx = Math.sin(G.facing), fz = Math.cos(G.facing);
  spawnBurst(G.x, G.y + 1.2, G.z, 0xd85aff, 18, 6);
  G.x += fx * 6.0;
  G.z += fz * 6.0;
  if (!isFlyer()) { G.y += 1.0; G.vy = Math.max(G.vy, 3.5); }
  G.invulnTimer = Math.max(G.invulnTimer, 1.0);
  spawnBurst(G.x, G.y + 1.2, G.z, 0xffaaff, 18, 6);
  toast('🟣 TELEPORT!');
}
function abSizeLegacy() {
  G.sizeMode = (G.sizeMode + 1) % 3;
  AudioSys.sfx('bounce');
  const names = ['NORMAL', 'BIG', 'SMALL'];
  spawnBurst(G.x, G.y + 0.6, G.z, 0x74e058, 16, 6);
  toast('🟢 SIZE: ' + names[G.sizeMode] + '!');
}
function abHack() {
  AudioSys.sfx('wither');
  G.hackTimer = 6;
  const until = performance.now() / 1000 + 6;
  let n = 0;
  for (const h of W.hazards) { if (Math.hypot(h.x - G.x, h.z - G.z) < 22) { h.disabledUntil = until; h.mesh.visible = false; n++; } }
  for (const s of W.sweepers) { if (Math.hypot(s.cx - G.x, s.cz - G.z) < 22) { s.disabledUntil = until; s.bar.visible = false; n++; } }
  // green hack bridge ahead
  const fx = Math.sin(G.facing), fz = Math.cos(G.facing);
  for (let i = 1; i <= 3; i++) {
    addTempBlock(G.x + fx * i * 3.0, G.y, G.z + fz * i * 3.0, 2.4, 0.6, 2.4, 0x22ee55, 8);
  }
  for (let i = 0; i < 18; i++) spawnBurst(G.x + (Math.random() - 0.5) * 3, G.y + 1 + Math.random() * 2, G.z + (Math.random() - 0.5) * 3, 0x33ff55, 1, 3);
  setHackEyes(true);
  toast('💻 HACKED! Green eyes, hazards off, green blocks!');
}
function setHackEyes(on) {
  if (!player || selected !== 'Wither Skeleton') return;
  for (const e of player.userData.parts.eyes) {
    if (!e.material) continue;
    if (on) {
      if (!e.userData.hackMat) {
        e.userData.origMat = e.material;
        e.userData.hackMat = new THREE.MeshBasicMaterial({ color: 0x39ff5a });
      }
      e.material = e.userData.hackMat;
    } else if (e.userData.origMat) {
      e.material = e.userData.origMat;
    }
  }
  // green glow squares in front of the eyes
  const parts = player.userData.parts;
  if (on && !parts.extra.hackGlow) {
    const gl = new THREE.Group();
    for (const ex of [-0.14, 0.14]) {
      const q = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.1), new THREE.MeshBasicMaterial({ color: 0x39ff5a }));
      q.position.set(ex, 2.025, 0.292);
      gl.add(q);
    }
    player.add(gl);
    parts.extra.hackGlow = gl;
  }
  if (parts.extra.hackGlow) parts.extra.hackGlow.visible = !!on;
}
function abSuperJump() {
  AudioSys.sfx('thunder');
  G.vy = 24;
  const fx = Math.sin(G.facing), fz = Math.cos(G.facing);
  G.vx += fx * 4; G.vz += fz * 4;
  G.onGround = false;
  spawnBurst(G.x, G.y + 0.3, G.z, 0xffffff, 20, 8);
  G.shake = 0.3;
  toast('⚡ SUPER JUMP!');
}

/* ---- Creeper EXPLODE ---- */
function findLandingAhead(dist) {
  const fx = Math.sin(G.facing), fz = Math.cos(G.facing);
  let best = null, bestScore = 1e9;
  for (const p of W.platforms) {
    if (p.taken) continue;
    if (p.type === 'crumble' && p.crumbleState === 'gone') continue;
    const dx = p.x - G.x, dz = p.z - G.z;
    const ahead = dx * fx + dz * fz;
    const side = Math.abs(dx * fz - dz * fx);
    if (ahead < 5 || ahead > 20) continue;
    if (side > Math.max(p.sx, 1) / 2 + 0.6) continue;
    if (Math.abs(p.y - G.y) > 7) continue;
    const score = Math.abs(ahead - dist) + side * 2 + Math.abs(p.y - G.y) * 0.3;
    if (score < bestScore) { bestScore = score; best = p; }
  }
  return best;
}
function abExplode(who) {
  if (G.explode) return;
  AudioSys.sfx('boom');
  G.shake = 0.6;
  const target = findLandingAhead(12);
  const tx = target ? target.x : G.x, ty = target ? target.y : G.y, tz = target ? target.z : G.z;
  const ex = { t: 0, sx: G.x, sy: G.y, sz: G.z, tx, ty, tz, who, boomed: false, head: null, bits: [], landed: false };
  G.explode = ex;
  G.vx = G.vy = G.vz = 0;
  spawnBurst(G.x, G.y + 0.8, G.z, 0xffffff, 10, 4);
  toast(target ? '💥 EXPLODE!' : '💥 EXPLODE! (no platform ahead, staying here)');
}
function makeHeadClone() {
  const grp = new THREE.Group();
  const parts = player.userData.parts;
  if (parts.head) {
    const h = parts.head.clone();
    h.position.set(0, 0, 0);
    h.rotation.set(0, 0, 0);
    grp.add(h);
    const hy = parts.head.position.y;
    for (const e of parts.eyes) {
      const c = e.clone();
      c.position.set(e.position.x - parts.head.position.x, e.position.y - hy, e.position.z - parts.head.position.z);
      grp.add(c);
    }
    if (glassesMesh && G.glasses) {
      const gm = glassesMesh.clone();
      gm.position.set(0, glassesMesh.position.y - hy, glassesMesh.position.z);
      grp.add(gm);
    }
  }
  return grp;
}
function updateExplode(dt) {
  const ex = G.explode;
  if (!ex) return;
  ex.t += dt;
  const t = ex.t;
  const isCreeper = ex.who === 'Creeper';
  if (t < 0.45) {
    // swell and flash before the boom
    const k = 1 + Math.sin(t * 40) * 0.08 + t * 0.5;
    const sc = (player.userData.gameplayScale || 1);
    player.scale.set(sc * k, sc * k, sc * k);
    player.visible = Math.floor(t * 20) % 2 === 0 ? false : true;
    return;
  }
  if (!ex.boomed) {
    ex.boomed = true;
    AudioSys.sfx('boom');
    G.shake = 0.7;
    spawnBurst(ex.sx, ex.sy + 0.8, ex.sz, 0xdddddd, 30, 10);
    spawnBurst(ex.sx, ex.sy + 0.8, ex.sz, 0x58e048, 18, 8);
    // cartoon smoke puffs
    for (let i = 0; i < 8; i++) {
      const puff = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: i % 2 ? 0xf2f2f2 : 0xbfbfbf, transparent: true, opacity: 0.9 }));
      const s = 0.5 + Math.random() * 0.5;
      puff.scale.set(s, s, s);
      puff.position.set(ex.sx, ex.sy + 0.8, ex.sz);
      fxGroup.add(puff);
      W.particles.push({ mesh: puff, vx: (Math.random() - 0.5) * 8, vy: 2 + Math.random() * 5, vz: (Math.random() - 0.5) * 8, life: 0.9 });
    }
    player.visible = false;
    ex.head = makeHeadClone();
    ex.head.scale.copy(player.scale).multiplyScalar(1.35 / (1 + 0.45 * 0.5 + Math.sin(0.45 * 40) * 0.08));
    const hy = player.userData.parts.head ? player.userData.parts.head.position.y : 1.5;
    ex.headY = hy * (player.userData.gameplayScale || 1);
    fxGroup.add(ex.head);
    // body bits
    const col = isCreeper ? 0x46bf36 : 0x00a8a8;
    for (let i = 0; i < 7; i++) {
      const b = new THREE.Mesh(boxGeo, mat(col));
      const s = 0.22 + Math.random() * 0.18;
      b.scale.set(s, s, s);
      b.position.set(ex.sx, ex.sy + 0.6, ex.sz);
      fxGroup.add(b);
      ex.bits.push({ mesh: b, ox: (Math.random() - 0.5) * 3, oy: 1 + Math.random() * 2.5, oz: (Math.random() - 0.5) * 3 });
    }
  }
  const fly = Math.min(1, (t - 0.45) / 1.0);
  const e = fly < 1 ? 1 - Math.pow(1 - fly, 2) : 1;
  const hx = ex.sx + (ex.tx - ex.sx) * e;
  const hz = ex.sz + (ex.tz - ex.sz) * e;
  const hyy = ex.sy + (ex.ty - ex.sy) * e + Math.sin(fly * Math.PI) * 4.2 + ex.headY;
  if (ex.head) {
    ex.head.position.set(hx, hyy, hz);
    ex.head.rotation.x = fly < 1 ? Math.sin(fly * Math.PI * 2) * 0.35 : 0;
    ex.head.rotation.y = G.facing;
  }
  // bits follow later
  const bf = Math.max(0, Math.min(1, (t - 0.9) / 1.1));
  ex.bits.forEach((b, i) => {
    const k = bf < 1 ? 1 - Math.pow(1 - bf, 2) : 1;
    const spread = 1 - k;
    b.mesh.position.set(
      ex.sx + (ex.tx - ex.sx) * k + b.ox * spread,
      ex.sy + 0.5 + (ex.ty - ex.sy) * k + b.oy * spread + Math.sin(k * Math.PI) * 2,
      ex.sz + (ex.tz - ex.sz) * k + b.oz * spread
    );
    b.mesh.rotation.x += dt * 6; b.mesh.rotation.y += dt * 5;
    if (bf >= 1) b.mesh.visible = false;
  });
  if (t >= 2.25) {
    // reassemble
    G.x = ex.tx; G.y = ex.ty + 0.05; G.z = ex.tz;
    G.vx = G.vy = G.vz = 0;
    G.onGround = true;
    G.invulnTimer = 0.8;
    if (ex.head) fxGroup.remove(ex.head);
    ex.bits.forEach(b => fxGroup.remove(b.mesh));
    G.explode = null;
    player.visible = true;
    const sc = (player.userData.gameplayScale || 1) * sizeFactor();
    player.scale.set(sc, sc, sc);
    spawnBurst(G.x, G.y + 0.8, G.z, 0x58e048, 20, 6);
    AudioSys.sfx('bounce');
    toast('💥 Reassembled!');
  }
}
function cancelExplode() {
  const ex = G.explode;
  if (!ex) return;
  if (ex.head) fxGroup.remove(ex.head);
  ex.bits.forEach(b => fxGroup.remove(b.mesh));
  G.explode = null;
  if (player) player.visible = true;
}

/* ---- bottle flip ---- */
function startBottleFlip() {
  pressBottle();
}
function startBottleFlipLegacy() {
  if (G.state !== 'playing') return;
  if (G.explode) return;
  if (G.bottle) return;
  AudioSys.init();
  const total = selected === 'Wither Skeleton' ? 10 : 1;
  G.bottle = { t: 0, done: 0, total, mesh: makeBottleMesh(), landed: 0 };
  fxGroup.add(G.bottle.mesh);
  showGlasses(false);
  AudioSys.sfx('bottle');
}
function updateBottle(dt) {
  const b = G.bottle;
  const cnt = $('bottleCount');
  if (!b) { if (cnt && !cnt.classList.contains('hidden')) hide('bottleCount'); if (player) player.rotation.x = 0; return; }
  if (b.success === false) { updateBottleMiss(dt); return; }
  b.t += dt;
  const per = b.total > 1 ? 0.42 : 1.15;
  const fx = Math.sin(G.facing), fz = Math.cos(G.facing);
  const lt = (b.t % per) / per;
  const idx = Math.min(b.total, Math.floor(b.t / per));
  if (idx > b.done) {
    b.done = idx;
    AudioSys.sfx('bottle');
    spawnBurst(G.x + fx * 1.1, G.y + 0.3, G.z + fz * 1.1, 0x7cc8ff, 6, 3);
  }
  // bottle goes up, flips, lands upright
  const rx = Math.cos(G.facing), rz = -Math.sin(G.facing);
  const baseX = G.x + fx * 0.6 + rx * 1.15, baseZ = G.z + fz * 0.6 + rz * 1.15;
  b.mesh.position.set(baseX, G.y + 0.6 + Math.sin(lt * Math.PI) * 1.8, baseZ);
  b.mesh.rotation.x = lt * Math.PI * 2;
  // character does a little hop spin
  if (player) player.rotation.x = 0;
  if (b.total > 1) {
    if (G.witherFlipEyes && Math.random() < dt * 14) spawnBurst(b.mesh.position.x, b.mesh.position.y, b.mesh.position.z, 0x39ff5a, 1, 2);
    cnt.textContent = '🍾 ' + Math.min(b.done + 1, b.total) + ' / 10';
    show('bottleCount');
  }
  if (b.t >= per * b.total + 0.25) {
    fxGroup.remove(b.mesh);
    G.bottle = null;
    hide('bottleCount');
    showGlasses(true);
    if (G.witherFlipEyes) { G.witherFlipEyes = false; refreshHackEyes(); }
    spawnBurst(G.x, G.y + 1.8, G.z, 0x222222, 12, 4);
    toast(b.total > 1 ? '😎 10 BOTTLE FLIPS! DEAL WITH IT!' : '😎 BOTTLE FLIP! DEAL WITH IT!');
  }
}
function cancelBottle() {
  if (G.bottle) { fxGroup.remove(G.bottle.mesh); G.bottle = null; }
  G.bottleMiss = false;
  if (G.witherFlipEyes) { G.witherFlipEyes = false; }
  hide('bottleCount');
  if (typeof closeFlipBar === 'function') closeFlipBar();
}

/* ---- Herobrine powers ---- */
const HERO_POWERS = [
  ['💻', 'HACK', () => openHackMenu()],
  ['🟢', 'SIZE', abSize],
  ['🟣', 'TELEPORT', () => abTeleport()],
  ['🧱', 'BLOCK', toggleBlock],
  ['🏹', 'ARROW', abArrow],
  ['⚡', 'SUPER JUMP', abSuperJump],
  ['🪽', 'FLY', () => toggleFly()]
];
function buildHeroGrid() {
  const grid = $('heroGrid');
  grid.innerHTML = '';
  HERO_POWERS.forEach(([ico, name, fn], i) => {
    const b = document.createElement('button');
    b.innerHTML = '<div style="font-size:20px">' + ico + '</div>' + name;
    b.onclick = (e) => {
      e.stopPropagation();
      hide('heroPowers');
      if (G.state !== 'playing') return;
      if (name !== 'BLOCK' && name !== 'SIZE' && G.abCd > 0) { toast(t('cooldown')); return; }
      fn();
      if (name !== 'BLOCK' && name !== 'SIZE' && name !== 'TELEPORT') G.abCd = 3.5;
      updateAbilityBtn();
    };
    grid.appendChild(b);
  });
}
function toggleHeroPowers() {
  const el = $('heroPowers');
  if (el.classList.contains('hidden')) { buildHeroGrid(); show('heroPowers'); }
  else hide('heroPowers');
}

/* ---- main ability entry ---- */
function useAbility() {
  if (G.state !== 'playing') return;
  if (G.explode) return;
  if (selected === 'Zombie Pigman') { toast(t('noAbility')); return; }
  if (selected === 'Herobrine') { toggleHeroPowers(); return; }
  if (G.abCd > 0) { toast(t('cooldown')); return; }
  AudioSys.init();
  G.abCd = AB_CD[selected] || 5;
  if (selected === 'Ghast') abFireball();
  else if (selected === 'Creeper') abExplode('Creeper');
  else if (selected === 'Wither Skeleton') { toggleHackMenu(); G.abCd = 0; }
  else if (selected === 'Slime') abSize();
  else if (selected === 'Enderman') abTeleport();
  else if (selected === 'Zombie') startBottleFlip();
  else if (selected === 'Skeleton') abArrow();
  if (window.__mspParkour2 && window.__mspParkour2.onPlayerAbility) window.__mspParkour2.onPlayerAbility(selected, selected === 'Ghast' ? 'fire' : (selected === 'Skeleton' ? 'arrow' : 'ability'));
  updateAbilityBtn();
}

/* ---- cleanup ---- */
function resetAbilityState() {
  cancelExplode();
  cancelBottle();
  restoreTakenBlock();
  for (const b of tempBlocks) {
    fxGroup.remove(b.mesh);
    W.platforms = W.platforms.filter(p => p !== b.platform);
  }
  tempBlocks.length = 0;
  setHackEyes(false);
  G.hackTimer = 0;
  G.flyMode = false;
  G.sizeMode = 0;
  G.flyUpHeld = false; G.flyDownHeld = false;
  showGlasses(false);
  hide('heroPowers');
  if (player) { player.rotation.x = 0; player.visible = true; }
  updateAbilityButtons();
}

function updateAbilityButtons() {
  const ab = $('btnAbility');
  if (ab) ab.classList.toggle('no-ability', selected === 'Zombie Pigman');
  // Zombie's ability IS the bottle flip: hide the purple ability button so only ONE BOTTLE FLIP button shows
  if (ab) ab.style.display = selected === 'Zombie' ? 'none' : '';
  const ft = $('btnFlyToggle');
  if (ft) { ft.style.display = canToggleFly() ? '' : 'none'; ft.classList.toggle('active-fly', !!G.flyMode); }
  const bt = $('btnBottle');
  if (bt) bt.style.display = '';
  const bb = $('btnBlock');
  if (bb) bb.style.display = canUseBlock() ? '' : 'none';
  const tc = $('touch');
  if (tc) tc.classList.toggle('flying', isFlyer());
  const jl = $('jumpLbl');
  if (jl) jl.textContent = isFlyer() ? 'UP' : 'JUMP';
  updateBlockBtn();
}

/* ------------------------------------------------------------------ */
/* Physics, Movement & World Update                                    */
/* ------------------------------------------------------------------ */
const GRAVITY = -34;
let gravityMul = 1.0;
const JUMP_VEL = 13.8;
const WALK_SPEED = 7.5;
const RUN_SPEED = 10.6;
const PLAYER_R = 0.36;

function requestJump() {
  if (G.state === 'wasted') { tryWastedRespawn(); return; }
  if (G.state !== 'playing') return;
  if (Flip.open && Flip.phase === 'aim') { resolveFlip(); return; }
  G.jumpBuf = 0.15;
}

function getMoveVector() {
  let mx = 0, mz = 0;
  // Keyboard (customizable WASD + always Arrow keys!)
  if (G.keys.has(keybinds.forward) || G.keys.has('ArrowUp')) mz -= 1;
  if (G.keys.has(keybinds.back) || G.keys.has('ArrowDown')) mz += 1;
  if (G.keys.has(keybinds.left) || G.keys.has('ArrowLeft')) mx -= 1;
  if (G.keys.has(keybinds.right) || G.keys.has('ArrowRight')) mx += 1;
  // Virtual joystick (analog 360-degree!)
  if (Math.hypot(G.joyX, G.joyY) > 0.08) {
    mx += G.joyX;
    mz += G.joyY;
  }
  const len = Math.hypot(mx, mz);
  if (len > 1) { mx /= len; mz /= len; }
  // Rotate by camera yaw so forward is always where the camera looks!
  const sin = Math.sin(G.camYaw), cos = Math.cos(G.camYaw);
  const wx = mx * cos + mz * sin;
  const wz = -mx * sin + mz * cos;
  return { x: wx, z: wz, mag: Math.min(1, len) };
}

function update(dt, nowMs) {
  const time = nowMs / 1000;

  // Update moving platforms & crumbling blocks & sweepers even slightly in menu for living world
  for (const p of W.platforms) {
    p.prevX = p.x; p.prevY = p.y; p.prevZ = p.z;
    if (p.type === 'moving') {
      const syncT = Date.now() / 1000;
      const off = Math.sin(syncT * p.moveSpeed + p.movePhase) * p.moveAmp;
      if (p.moveAxis === 'x') p.x = p.baseX + off;
      else if (p.moveAxis === 'y') p.y = p.baseY + off;
      else p.z = p.baseZ + off;
      p.mesh.position.set(p.x, p.y - p.sy / 2, p.z);
    } else if (p.type === 'crumble') {
      if (p.crumbleState === 'shaking') {
        p.crumbleTimer -= dt;
        p.mesh.position.x = p.x + (Math.random() - 0.5) * 0.14;
        if (p.crumbleTimer <= 0) {
          p.crumbleState = 'gone';
          p.crumbleTimer = 2.6;
          p.mesh.visible = false;
          AudioSys.sfx('crumble');
          spawnBurst(p.x, p.y, p.z, 0xe08a34, 10, 4);
        }
      } else if (p.crumbleState === 'gone') {
        p.crumbleTimer -= dt;
        if (p.crumbleTimer <= 0) {
          p.crumbleState = 'solid';
          p.mesh.visible = true;
          p.mesh.position.x = p.x;
        }
      }
    }
  }

  for (const s of W.sweepers) {
    if (s.disabledUntil > 0 && time > s.disabledUntil) { s.disabledUntil = 0; s.bar.visible = true; }
    if (!s.disabledUntil) {
      s.angle += s.speed * dt;
      s.pivot.rotation.y = s.angle;
    }
  }
  for (const h of W.hazards) {
    if (h.disabledUntil > 0 && time > h.disabledUntil) { h.disabledUntil = 0; h.mesh.visible = true; }
  }

  // Rotate coins
  for (const c of W.coins) {
    if (!c.collected) c.mesh.rotation.y = time * 2.6;
  }

  // Particles
  for (let i = W.particles.length - 1; i >= 0; i--) {
    const pt = W.particles[i];
    pt.life -= dt;
    if (pt.life <= 0) { fxGroup.remove(pt.mesh); W.particles.splice(i, 1); continue; }
    pt.vy -= 18 * dt;
    pt.mesh.position.x += pt.vx * dt;
    pt.mesh.position.y += pt.vy * dt;
    pt.mesh.position.z += pt.vz * dt;
    pt.mesh.scale.multiplyScalar(0.96);
  }
  // Projectiles
  for (let i = W.projectiles.length - 1; i >= 0; i--) {
    const pr = W.projectiles[i];
    pr.life -= dt;
    pr.mesh.position.x += pr.vx * dt;
    pr.mesh.position.y += pr.vy * dt;
    pr.mesh.position.z += pr.vz * dt;
    if (pr.hit && pr.life > 0 && projectileHits(pr) > 0) pr.life = Math.min(pr.life, 0.12);
    if (pr.life <= 0) { fxGroup.remove(pr.mesh); W.projectiles.splice(i, 1); }
  }
  updateTempBlocks(dt);

  if (G.state === 'wasted') {
    G.wastedTimer -= dt;
    if (G.wastedTimer <= 0) { respawnAtCheckpoint(true); return; }
    updateWastedSlowMo(dt, time);
    return;
  }

  if (G.state !== 'playing') {
    updateBottle(dt);
    animateCharacter(dt, time, false);
    applyBiomeColors(dt);
    updateCamera(dt, time);
    return;
  }

  // Timers
  if (G.abCd > 0) { G.abCd = Math.max(0, G.abCd - dt); updateAbilityBtn(); }
  if (G.witherTimer > 0) G.witherTimer = Math.max(0, G.witherTimer - dt);
  if (G.hoverTimer > 0) G.hoverTimer = Math.max(0, G.hoverTimer - dt);
  if (G.boostTimer > 0) G.boostTimer = Math.max(0, G.boostTimer - dt);
  if (G.magnetTimer > 0) G.magnetTimer = Math.max(0, G.magnetTimer - dt);
  if (G.invulnTimer > 0) G.invulnTimer = Math.max(0, G.invulnTimer - dt);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 1.5);
  if (G.hackTimer > 0) {
    G.hackTimer = Math.max(0, G.hackTimer - dt);
    if (G.hackTimer <= 0) setHackEyes(false);
  }
  updateHeldBlock(dt);
  updateBottle(dt);
  updateFlipBar(dt);
  updateHackFx(dt);
  updateGhastFace(dt);
  updateSizePicker();
  updateTeleportTarget();
  updateBowAnim(dt);

  // Creeper explosion: head flies, then reassemble. Player control is locked.
  if (G.explode) {
    updateExplode(dt);
    playerRoot.position.set(G.x, G.y, G.z);
    playerRoot.rotation.y = G.facing;
    updateCamera(dt, time);
    return;
  }

  // Power badge
  const badge = $('powerBadge');
  if (G.hackTimer > 0) { badge.textContent = '💻 HACK ' + G.hackTimer.toFixed(1) + 's'; show('powerBadge'); }
  else if (G.heldBlock) { badge.textContent = '🧱 HOLDING A BLOCK — press BLOCK / ' + prettyKey(keybinds.block) + ' to place'; show('powerBadge'); }
  else if (isFlyer()) { badge.textContent = selected === 'Ghast' ? '🪽 FLYING · UP / DOWN' : '🪽 FLY MODE · UP / DOWN'; show('powerBadge'); }
  else if (G.sizeMode) { badge.textContent = G.sizeMode === 1 ? '🟢 BIG' : '🟢 SMALL'; show('powerBadge'); }
  else hide('powerBadge');

  // Carry by moving platform
  if (G.onGround && G.groundPlat && G.groundPlat.type === 'moving') {
    G.x += (G.groundPlat.x - G.groundPlat.prevX);
    G.y += (G.groundPlat.y - G.groundPlat.prevY);
    G.z += (G.groundPlat.z - G.groundPlat.prevZ);
  }

  // Horizontal movement
  const mv = getMoveVector();
  const sprinting = G.running || G.touchSprint || G.keys.has(keybinds.run) || G.keys.has('ShiftRight');
  const speedMul = (G.boostTimer > 0 ? 1.32 : 1.0) * (G.sizeMode === 2 && (selected === 'Slime' || selected === 'Herobrine') ? 1.2 : 1) * (G.sizeMode === 1 && (selected === 'Slime' || selected === 'Herobrine') ? 0.85 : 1);
  const targetSpeed = (sprinting ? RUN_SPEED : WALK_SPEED) * speedMul * (Hack.speed && hackUser() ? 2 : 1);
  const crouchSpeed = window.__mspCrouch ? window.__mspCrouch.speedMul() : 1; // crouch walk is slower (js/crouch.js)
  const onIce = G.onGround && G.groundPlat && (G.groundPlat.type === 'ice' || G.groundPlat.type === 'garland');
  const accel = G.onGround ? (onIce ? 2.4 : 18) : 11;
  const tx = mv.x * targetSpeed * crouchSpeed;
  const tz = mv.z * targetSpeed * crouchSpeed;
  G.vx += (tx - G.vx) * Math.min(1, accel * dt);
  G.vz += (tz - G.vz) * Math.min(1, accel * dt);

  if (mv.mag > 0.08) {
    const targetFacing = Math.atan2(mv.x, mv.z);
    let diff = targetFacing - G.facing;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    G.facing += diff * Math.min(1, 14 * dt);
  }

  // Coyote & jump buffer
  if (G.onGround) G.coyote = 0.14;
  else G.coyote = Math.max(0, G.coyote - dt);
  if (G.jumpBuf > 0) G.jumpBuf = Math.max(0, G.jumpBuf - dt);

  if (G.jumpBuf > 0 && G.coyote > 0 && !isFlyer()) {
    let jumpMul = G.boostTimer > 0 ? 1.18 : 1.0;
    if (selected === 'Slime') jumpMul *= 1.2;
    if (selected === 'Herobrine') jumpMul *= 1.38;
    if (selected === 'Creeper') jumpMul *= 1.05;
    if ((selected === 'Slime' || selected === 'Herobrine') && G.sizeMode === 1) jumpMul *= 1.15;
    G.vy = JUMP_VEL * jumpMul;
    G.onGround = false;
    G.groundPlat = null;
    G.coyote = 0;
    G.jumpBuf = 0;
    AudioSys.sfx('jump');
    spawnBurst(G.x, G.y + 0.1, G.z, 0xffffff, 5, 2.5);
  }

  // Gravity, or flying (Ghast always, Wither Skeleton / Herobrine in fly mode)
  const flying = isFlyer();
  if (flying) {
    const up = G.flyUpHeld || G.keys.has(keybinds.jump);
    const down = G.flyDownHeld || G.keys.has(keybinds.flyDown);
    const vSpeed = 7.2;
    if (up && !down) G.vy = vSpeed;
    else if (down && !up) G.vy = -vSpeed;
    else G.vy = 0;
    if (G.y > G.cp.y + 22 && G.vy > 0) G.vy = 0;
    G.jumpBuf = 0;
  } else {
    G.vy += GRAVITY * gravityMul * dt;
    // Creeper walks with normal grounded physics. The cute hop is visual only (animateCharacter).
  }

  if (window.__mspParkour2 && window.__mspParkour2.beforePhysics) window.__mspParkour2.beforePhysics(dt, time);

  // Integrate & collide with platforms
  const prevY = G.y;
  G.x += G.vx * dt;
  G.z += G.vz * dt;
  G.y += G.vy * dt;

  G.onGround = false;
  G.groundPlat = null;

  for (const p of W.platforms) {
    if (p.type === 'crumble' && p.crumbleState === 'gone') continue;
    if (p.taken) continue;
    if (p.smashed) continue;
    const halfX = p.sx / 2 + PLAYER_R;
    const halfZ = p.sz / 2 + PLAYER_R;
    if (Math.abs(G.x - p.x) <= halfX && Math.abs(G.z - p.z) <= halfZ) {
      // Landing on top of platform
      if (G.vy <= 0 && prevY >= p.y - 0.35 && G.y <= p.y + 0.08) {
        G.y = p.y;
        G.vy = 0;
        G.onGround = true;
        G.groundPlat = p.plat || p;

        if (p.type === 'bounce') {
          G.vy = p.bouncePower || 18.5;
          G.onGround = false;
          G.groundPlat = null;
          AudioSys.sfx('bounce');
          spawnBurst(G.x, G.y + 0.2, G.z, 0xff42d4, 14, 6);
        } else if (p.type === 'crumble' && p.crumbleState === 'solid' && G.witherTimer <= 0) {
          p.crumbleState = 'shaking';
          p.crumbleTimer = 0.85;
        } else if (p.type === 'checkpoint' && !p.activated) {
          p.activated = true;
          p.mesh.material = CHECKPOINT_ON_MAT;
          if (p.padMesh) p.padMesh.material = mat(0x5eff7a);
          if (p.flagMesh) p.flagMesh.material = mat(0x38e858);
          G.cp = { x: p.x, y: p.y, z: p.z };
          G.stage = p.stage + 1;
          if (G.stage > G.bestStage) { G.bestStage = G.stage; store.set('bestStage', G.bestStage); }
          AudioSys.sfx('checkpoint');
          spawnBurst(p.x, p.y + 1.5, p.z, 0x5eff7a, 24, 8);
          toast('🚩 CHECKPOINT! Stage ' + G.stage);

          // Update biome if changed
          const newBiome = themeBiomeForStage(G.stage);
          if (newBiome !== G.biomeIdx) { G.biomeIdx = newBiome; showBiomeBanner(); }
          // Ensure 4 stages ahead exist & prune far behind
          while (W.nextStageId < G.stage + 4) generateNextStage();
          pruneOldStages(Math.max(0, G.stage - 2));
          updateHud();
        }
        break;
      }
    }
  }

  // Hazards: Lava strips
  if (G.witherTimer <= 0 && G.invulnTimer <= 0) {
    const pr = 0.28;
    const ph = 1.55;
    for (const h of W.hazards) {
      if (h.disabledUntil > 0) continue;
      const top = h.y + h.sy / 2;
      const bot = h.y - h.sy / 2;
      if (G.y >= top - 0.02) continue;
      if (G.y + ph <= bot) continue;
      if (Math.abs(G.x - h.x) <= h.sx / 2 * 0.92 + pr && Math.abs(G.z - h.z) <= h.sz / 2 * 0.80 + pr) {
        triggerWasted('lava');
        return;
      }
    }
    // Rotating sweeper bars. Local-space transform uses the same rotation as the visible bar.
    for (const s of W.sweepers) {
      if (s.disabledUntil > 0) continue;
      const halfH = 0.17 * 0.80;
      const halfT = 0.17 * 0.80;
      if (G.y >= s.cy + halfH) continue;
      if (G.y + ph <= s.cy - halfH) continue;
      const dx = G.x - s.cx, dz = G.z - s.cz;
      const c = Math.cos(s.angle), sn = Math.sin(s.angle);
      const lx = dx * c - dz * sn;
      const lz = dx * sn + dz * c;
      if (Math.abs(lx) <= s.length / 2 + pr * 0.85 && Math.abs(lz) <= halfT + pr) {
        triggerWasted('sweeper');
        return;
      }
    }
  }

  // Flying characters activate checkpoints by flying close to them
  if (flying) {
    for (const p of W.platforms) {
      if (p.type !== 'checkpoint' || p.activated) continue;
      if (Math.abs(G.x - p.x) <= p.sx / 2 + 0.6 && Math.abs(G.z - p.z) <= p.sz / 2 + 0.6 && G.y >= p.y - 0.5 && G.y <= p.y + 4.5) {
        p.activated = true;
        p.mesh.material = CHECKPOINT_ON_MAT;
        if (p.padMesh) p.padMesh.material = mat(0x5eff7a);
        if (p.flagMesh) p.flagMesh.material = mat(0x38e858);
        G.cp = { x: p.x, y: p.y, z: p.z };
        G.stage = p.stage + 1;
        if (G.stage > G.bestStage) { G.bestStage = G.stage; store.set('bestStage', G.bestStage); }
        AudioSys.sfx('checkpoint');
        spawnBurst(p.x, p.y + 1.5, p.z, 0x5eff7a, 24, 8);
        toast('🚩 CHECKPOINT! Stage ' + G.stage);
        const newBiome = themeBiomeForStage(G.stage);
        if (newBiome !== G.biomeIdx) { G.biomeIdx = newBiome; showBiomeBanner(); }
        while (W.nextStageId < G.stage + 4) generateNextStage();
        pruneOldStages(Math.max(0, G.stage - 2));
        updateHud();
      }
    }
  }

  // Coins (with Zombie magnet!)
  for (const c of W.coins) {
    if (c.collected) continue;
    const dx = G.x - c.x, dy = (G.y + 0.9) - c.y, dz = G.z - c.z;
    const d = Math.hypot(dx, dy, dz);
    if (G.magnetTimer > 0 && d < 14) {
      c.x += (dx / (d + 0.01)) * 18 * dt;
      c.y += (dy / (d + 0.01)) * 18 * dt;
      c.z += (dz / (d + 0.01)) * 18 * dt;
      c.mesh.position.set(c.x, c.y, c.z);
    }
    if (d < 1.15) {
      c.collected = true;
      c.mesh.visible = false;
      G.coins++;
      G.totalCoins++;
      store.set('totalCoins', G.totalCoins);
      AudioSys.sfx('coin');
      spawnBurst(c.x, c.y, c.z, 0xffd83d, 7, 4);
      updateHud();
    }
  }

  // Distance tracking
  const newDist = Math.max(G.dist, Math.floor(-G.z));
  if (newDist > G.dist) {
    G.dist = newDist;
    if (G.dist > G.bestDist) { G.bestDist = G.dist; store.set('bestDist', G.bestDist); }
    updateHud();
  }

  // Fall into void check
  if (G.y < G.cp.y - 14 && !(typeof Boss !== 'undefined' && (Boss.inArena || Boss.phase === 'carry' || Boss.phase === 'intro' || Boss.phase === 'victory')) && !(window.__mspParkour2 && window.__mspParkour2.inBossArena)) {
    triggerWasted('fell');
    return;
  }

  // Position & animate character
  playerRoot.position.set(G.x, G.y + (player && player.userData.floatOffset ? player.userData.floatOffset : 0), G.z);
  playerRoot.rotation.y = G.facing;
  // Keep the player always visible (after a checkpoint respawn the old blink could hide the character completely).
  if (player && !G.explode) player.visible = true;

  if (window.__mspParkour2 && window.__mspParkour2.update) window.__mspParkour2.update(dt, time);
  animateCharacter(dt, time, true);
  applyBiomeColors(dt);
  updateCamera(dt, time);
}

function animateCharacter(dt, time, active) {
  if (!player) return;
  if (G.explode) return;
  const p = player.userData.parts;
  const horizSpeed = active ? Math.hypot(G.vx, G.vz) : 0;
  const moving = horizSpeed > 0.4;
  const phase = time * (moving ? (horizSpeed * 1.45) : 2.2);

  if (selected === 'Creeper') {
    const hop = (moving && G.onGround && active) ? Math.abs(Math.sin(time * 7.2)) * 0.40 : 0;
    player.position.y = hop;
  } else if (selected === 'Ghast') {
    player.position.y = Math.sin(time * 3.0) * 0.14;
    p.tentacles.forEach((t, i) => { t.rotation.x = Math.sin(time * 4.5 + i * 0.9) * 0.25; });
  } else if (selected === 'Slime') {
    const sc = (player.userData.gameplayScale || 1) * sizeFactor() * (eyesBulged ? 1.12 : 1);
    if (!G.onGround && active) player.scale.set(sc * 0.86, sc * 1.22, sc * 0.86);
    else if (moving) {
      const sq = Math.sin(phase * 1.6) * 0.14;
      player.scale.set(sc * (1 + sq), sc * (1 - sq), sc * (1 + sq));
    } else player.scale.set(sc, sc, sc);
  } else {
    const swing = moving ? (G.onGround ? Math.sin(phase) * 0.72 : 0.45) : 0;
    if (p.legs.length === 2) {
      p.legs[0].rotation.x = swing;
      p.legs[1].rotation.x = -swing;
    } else if (p.legs.length === 4) {
      p.legs[0].rotation.x = swing; p.legs[3].rotation.x = swing;
      p.legs[1].rotation.x = -swing; p.legs[2].rotation.x = -swing;
    }
    if (selected === 'Herobrine') {
      const sc = sizeFactor() * (eyesBulged ? 1.12 : 1);
      player.scale.set(sc, sc, sc);
    }
    if (p.arms.length === 2) {
      if (selected === 'Zombie') {
        p.arms[0].rotation.x = -0.55 - swing * 0.35;
        p.arms[1].rotation.x = -0.55 + swing * 0.35;
      } else {
        p.arms[0].rotation.x = -swing * 0.8;
        p.arms[1].rotation.x = swing * 0.8;
      }
    }
    if (BowAnim.active && p.arms.length === 2 && (selected === 'Skeleton' || selected === 'Herobrine')) applyBowPose(p);
  }
}

const tmpColor = new THREE.Color();
function applyBiomeColors(dt) {
  const b = BIOMES[G.biomeIdx] || BIOMES[0];
  tmpColor.setHex(b.sky);
  scene.background.lerp(tmpColor, Math.min(1, dt * 2.5));
  tmpColor.setHex(b.fog);
  if (scene.fog) scene.fog.color.lerp(tmpColor, Math.min(1, dt * 2.5));
  tmpColor.setHex(b.sun);
  sun.color.lerp(tmpColor, Math.min(1, dt * 2.5));
  tmpColor.setHex(b.hemi);
  hemi.color.lerp(tmpColor, Math.min(1, dt * 2.5));
}

const _camFocus = new THREE.Vector3(), _camWant = new THREE.Vector3(), _camDir = new THREE.Vector3();
const _camRay = new THREE.Raycaster();
function updateCamera(dt, time) {
  if (window.__mspParkour2 && window.__mspParkour2.updateCamera && window.__mspParkour2.updateCamera(dt, time)) return;
  if (window.__mspCamSmooth) window.__mspCamSmooth(); // v53 zoom smoothing (js/camview.js)
  if (G.state === 'menu') {
    const a = Math.sin(time * 0.35) * 0.45;
    camera.position.set(Math.sin(a) * 5.2, 2.7, Math.cos(a) * 5.2 + 0.6);
    camera.lookAt(0, 1.35, -3.5);
    return;
  }
  const dist = G.camDist;
  const hDist = Math.cos(G.camPitch) * dist;
  const vDist = Math.sin(G.camPitch) * dist;
  let camX = G.x, camY = G.y, camZ = G.z;
  if (G.explode && G.explode.head && G.explode.boomed) {
    camX = G.explode.head.position.x;
    camY = G.explode.head.position.y - (G.explode.headY || 1.5);
    camZ = G.explode.head.position.z;
  }
  const targetX = camX + Math.sin(G.camYaw) * hDist;
  const crouchDrop = window.__mspCrouch ? window.__mspCrouch.camDrop() : 0; // lower eye height while crouched
  const targetY = camY + 1.5 + vDist - crouchDrop;
  const targetZ = camZ + Math.cos(G.camYaw) * hDist;

  // Occlusion: if a start sign / arch is between the camera and the player, pull the camera in front of it
  _camFocus.set(camX, camY + 1.3, camZ);
  _camWant.set(targetX, targetY, targetZ);
  _camDir.copy(_camWant).sub(_camFocus);
  const wantLen = _camDir.length();
  let blocked = false;
  if (wantLen > 0.01 && W.occluders.length) {
    _camDir.divideScalar(wantLen);
    _camRay.set(_camFocus, _camDir);
    _camRay.far = wantLen + 0.4;
    const hits = _camRay.intersectObjects(W.occluders, false);
    if (hits.length && hits[0].distance < wantLen) {
      const d = Math.max(2.2, hits[0].distance - 0.6);
      _camWant.copy(_camFocus).addScaledVector(_camDir, d);
      blocked = true;
    }
  }
  const k = blocked ? 1 : Math.min(1, dt * 11);
  camera.position.x += (_camWant.x - camera.position.x) * k;
  camera.position.y += (_camWant.y - camera.position.y) * k;
  camera.position.z += (_camWant.z - camera.position.z) * k;

  let sx = 0, sy = 0;
  if (G.shake > 0) {
    sx = (Math.random() - 0.5) * G.shake;
    sy = (Math.random() - 0.5) * G.shake;
  }
  camera.lookAt(camX + sx, camY + 1.25 + sy - crouchDrop, camZ);
}

/* ------------------------------------------------------------------ */
/* UI Helpers, Controls Screen, Music & Memes                          */
/* ------------------------------------------------------------------ */
const SCREENS = ['menu', 'chars', 'music', 'memes', 'controls', 'pause', 'wasted', 'skins'];
function show(id) { const e = $(id); if (e) e.classList.remove('hidden'); }
function hide(id) { const e = $(id); if (e) e.classList.add('hidden'); }
function hideAllScreens() { SCREENS.forEach(hide); }

function applyLang() {
  document.querySelectorAll('[data-t]').forEach(el => {
    const k = el.getAttribute('data-t');
    if (T.en[k] !== undefined) el.textContent = T.en[k];
  });
  $('menuSub').textContent = t('sub');
  $('jumpLbl').textContent = t('jump');
  $('runLbl').textContent = t('run');
  updateFooterHint();
  updateMenuStats();
  updateCharLabels();
  buildMusicList();
  renderKeybinds();
}

function updateFooterHint() {
  if (isTouchDevice()) {
    $('menuFoot').textContent = 'Phone: Left joystick to move anywhere · Drag screen to rotate camera · Right buttons: Jump, Run, Ability, Bottle Flip';
  } else {
    $('menuFoot').textContent =
      `Move: ${prettyKey(keybinds.forward)}${prettyKey(keybinds.left)}${prettyKey(keybinds.back)}${prettyKey(keybinds.right)} / Arrows · Jump: ${prettyKey(keybinds.jump)} · Ability: ${prettyKey(keybinds.ability)} · Bottle Flip: ${prettyKey(keybinds.bottle)} · Fly: ${prettyKey(keybinds.flyToggle)} · Fly down: ${prettyKey(keybinds.flyDown)} · Checkpoint: ${prettyKey(keybinds.checkpoint)} · Zoom: ${prettyKey(keybinds.zoomIn)}/${prettyKey(keybinds.zoomOut)} · Pause: ${prettyKey(keybinds.pause)}`;
  }
}

let hintTimer = null;
function showHint() {
  const el = $('hint');
  if (isTouchDevice()) {
    el.textContent = 'Joystick: move 360° · Drag screen: rotate camera · ▲ Jump · 🍾 Bottle Flip';
  } else {
    el.textContent =
      `${prettyKey(keybinds.forward)}${prettyKey(keybinds.left)}${prettyKey(keybinds.back)}${prettyKey(keybinds.right)} move · ${prettyKey(keybinds.jump)} jump · ${prettyKey(keybinds.ability)} ability · ${prettyKey(keybinds.bottle)} bottle flip · ${prettyKey(keybinds.flyToggle)} fly · Drag mouse: camera · ${prettyKey(keybinds.checkpoint)} checkpoint · ${prettyKey(keybinds.zoomIn)}/${prettyKey(keybinds.zoomOut)} zoom · ${prettyKey(keybinds.pause)} pause`;
  }
  show('hint');
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => hide('hint'), 7000);
}

function updateMuteIcons() {
  const ic = AudioSys.muted ? '🔇' : '🔊';
  $('btnMute').textContent = ic;
  $('menuMute').textContent = ic;
}
function toggleMute() { AudioSys.init(); AudioSys.setMuted(!AudioSys.muted); }

function updateMenuStats() {
  $('menuBestStage').textContent = G.bestStage;
  $('menuBest').textContent = G.bestDist;
  $('menuCoins').textContent = G.totalCoins;
  $('menuChar').textContent = selected;
}

function updateCharLabels() {
  $('abIco').textContent = AB_ICON[selected] || '⚡';
  $('abName').textContent = AB_LABEL[selected] || 'ABILITY';
}

function updateHud() {
  $('stageVal').textContent = G.stage;
  $('distVal').textContent = G.dist;
  $('coinVal').textContent = G.coins;
  $('biomeVal').textContent = T.en.biomes[G.biomeIdx] || 'Schoolyard';
}

function updateAbilityBtn() {
  const b = $('btnAbility');
  if (G.abCd > 0) {
    b.classList.add('cooling');
    $('abCd').textContent = Math.ceil(G.abCd);
  } else {
    b.classList.remove('cooling');
    $('abCd').textContent = '';
  }
}

function toast(text) {
  const box = $('toast');
  if (typeof TP !== 'undefined' && TP.active && /TELEPORT|Tap a block/i.test(text)) return;
  box.innerHTML = '';
  const el = document.createElement('div');
  el.className = 'toast-item';
  el.textContent = text;
  box.appendChild(el);
  setTimeout(() => { el.classList.add('fade'); }, 900);
  setTimeout(() => el.remove(), 1250);
}

let bannerTimer = null;
function showBiomeBanner() {
  const el = $('biomeBanner');
  el.textContent = '✨ ' + (T.en.biomes[G.biomeIdx] || 'Schoolyard').toUpperCase() + ' ✨';
  el.style.opacity = '1';
  show('biomeBanner');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { el.style.opacity = '0'; setTimeout(() => hide('biomeBanner'), 500); }, 2000);
}

/* Overlays */
let overlayFrom = 'menu';
let listeningAction = null;

function openOverlay(id, from) {
  overlayFrom = from || (G.state === 'playing' ? 'playing' : G.state === 'paused' ? 'pause' : 'menu');
  if (overlayFrom === 'playing') { G.state = 'paused'; hide('touch'); }
  hide('pause');
  show(id);
  if (id === 'chars') renderCharSelection();
  if (id === 'controls') renderKeybinds();
}
function closeOverlay(id) {
  listeningAction = null;
  hide(id);
  if (overlayFrom === 'playing') { G.state = 'playing'; updateTouchVisibility(); }
  else if (overlayFrom === 'pause') show('pause');
}
function toggleMemes() {
  if (!$('memes').classList.contains('hidden')) closeOverlay('memes');
  else openOverlay('memes');
}

/* Keybind customization UI */
function renderKeybinds() {
  const grid = $('keybindGrid');
  grid.innerHTML = '';
  for (const act of Object.keys(DEFAULT_KEYS)) {
    const row = document.createElement('div');
    row.className = 'keybind-row';
    const lbl = document.createElement('span');
    lbl.textContent = KEY_LABELS[act];
    const btn = document.createElement('button');
    btn.className = 'key-btn' + (listeningAction === act ? ' listening' : '');
    btn.textContent = listeningAction === act ? 'Press key...' : prettyKey(keybinds[act]);
    btn.onclick = () => {
      listeningAction = (listeningAction === act) ? null : act;
      renderKeybinds();
    };
    row.append(lbl, btn);
    grid.appendChild(row);
  }
}

/* Character Selection + 3D Portraits */
let charPreviewName = selected;
let thumbsRendered = false;
const thumbUrls = {};

function renderCharSelection() {
  if (!thumbsRendered) { renderThumbs(); thumbsRendered = true; }
  const grid = $('charGrid');
  grid.innerHTML = '';
  CHARACTERS.forEach(name => {
    const c = document.createElement('button');
    c.className = 'char-card' + (name === charPreviewName ? ' active' : '');
    const img = document.createElement('img');
    img.src = thumbUrls[name] || '';
    img.alt = name;
    const sp = document.createElement('span');
    sp.textContent = name;
    c.append(img, sp);
    c.onclick = () => {
      AudioSys.init(); AudioSys.sfx('click');
      charPreviewName = name;
      showCharInfo(name);
      grid.querySelectorAll('.char-card').forEach((el, i) => el.classList.toggle('active', CHARACTERS[i] === name));
    };
    grid.appendChild(c);
  });
  showCharInfo(charPreviewName);
}

function showCharInfo(name) {
  $('charName').textContent = name;
  $('charAbIco').textContent = AB_ICON[name] || '⚡';
  $('charAbName').textContent = name === 'Zombie Pigman' ? T.en.ab[name][0] : 'Ability: ' + T.en.ab[name][0];
  $('charAbDesc').textContent = T.en.ab[name][1];
}

function renderThumbs() {
  const tr = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  tr.setSize(192, 192);
  tr.outputColorSpace = THREE.SRGBColorSpace;
  const ts = new THREE.Scene();
  ts.add(new THREE.HemisphereLight(0xffffff, 0x6a7a6a, 1.65));
  const dl = new THREE.DirectionalLight(0xfff6e0, 1.9);
  dl.position.set(3, 5, 5);
  ts.add(dl);
  const tc = new THREE.PerspectiveCamera(36, 1, 0.1, 30);

  CHARACTERS.forEach(name => {
    const ch = makeCharacter(name);
    ch.rotation.y = 0.24;
    ts.add(ch);
    const box = new THREE.Box3().setFromObject(ch);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    const distMul = name === 'Slime' ? 2.65 : (name === 'Ghast' ? 2.15 : 2.05);
    tc.position.set(0, center.y + maxDim * 0.06, maxDim * distMul);
    tc.lookAt(0, center.y, 0);
    tr.render(ts, tc);
    thumbUrls[name] = tr.domElement.toDataURL('image/png');
    ts.remove(ch);
  });
  tr.dispose();
}


/* Large live 3D preview of the selected character (shares the main renderer via scissor) */
let previewRenderer = null;
const previewScene = new THREE.Scene();
previewScene.add(new THREE.HemisphereLight(0xffffff, 0x8a9a7a, 1.9));
const previewSun = new THREE.DirectionalLight(0xfff6e0, 2.0);
previewSun.position.set(3, 6, 5);
previewScene.add(previewSun);
const previewCam = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
const previewDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 0.25, 28), new THREE.MeshLambertMaterial({ color: 0x5fbf3f }));
previewDisc.position.y = -0.125;
previewScene.add(previewDisc);
const previewRing = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.8, 0.16, 28), new THREE.MeshLambertMaterial({ color: 0xffd83d }));
previewRing.position.y = -0.2;
previewScene.add(previewRing);
let previewChar = null, previewCharName = null;
const _clearCol = new THREE.Color();
function renderCharPreview(time) {
  const box = $('charPreview');
  if (!box || $('chars').classList.contains('hidden')) return;
  const rect = box.getBoundingClientRect();
  if (rect.width < 4 || rect.height < 4) return;
  if (previewCharName !== charPreviewName) {
    if (previewChar) previewScene.remove(previewChar);
    previewChar = makeCharacter(charPreviewName);
    previewScene.add(previewChar);
    previewCharName = charPreviewName;
    $('charPreviewTag').textContent = charPreviewName;
  }
  previewChar.rotation.y = time * 0.8;
  const b = new THREE.Box3().setFromObject(previewChar);
  const size = b.getSize(new THREE.Vector3());
  const center = b.getCenter(new THREE.Vector3());
  const h = Math.max(size.y, 1.2);
  previewCam.aspect = rect.width / rect.height;
  const dist = (h * 0.72) / Math.tan(THREE.MathUtils.degToRad(previewCam.fov / 2)) + 1.2;
  previewCam.position.set(0, center.y + h * 0.18, dist);
  previewCam.lookAt(0, center.y - h * 0.02, 0);
  previewCam.updateProjectionMatrix();
  if (!previewRenderer) {
    previewRenderer = new THREE.WebGLRenderer({ canvas: $('charPreviewCanvas'), antialias: true });
    previewRenderer.outputColorSpace = THREE.SRGBColorSpace;
  }
  const pr = Math.min(window.devicePixelRatio || 1, 2);
  const cv = $('charPreviewCanvas');
  if (cv.width !== Math.round(rect.width * pr) || cv.height !== Math.round(rect.height * pr)) {
    previewRenderer.setPixelRatio(pr);
    previewRenderer.setSize(rect.width, rect.height, false);
  }
  previewRenderer.setClearColor(0xbfe6ff, 1);
  previewRenderer.render(previewScene, previewCam);
}

/* Music UI + Upload */
const customTracks = [];
function buildMusicList() {
  const list = $('musicList');
  list.innerHTML = '';
  AudioSys.normalizeTrack();
  const tracks = [
    ['music1', '🎵 Hidden Agenda'],
    ['music2', '🎵 Sneaky Business'],
    ['music3', '🎵 Brain Trust'],
    ['music4', '🎵 Fluffing a Duck'],
    ['music5', '🎵 Monkeys Spinning Monkeys'],
    ['music6', '🎵 Wii Music'],
    ['music7', '🎵 Sneaky Snitch'],
    ['music8', '🎵 Investigations'],
    ['music9', '🎵 Sneaky Adventure'],
    ['off', '🔇 ' + t('off')]
  ];
  tracks.forEach(([id, label]) => {
    const b = document.createElement('button');
    b.className = 'btn music-btn' + (AudioSys.track === id ? ' active' : '');
    b.textContent = label;
    b.onclick = () => {
      AudioSys.init();
      AudioSys.track = id;
      store.set('track', id);
      AudioSys.startMusic();
      buildMusicList();
      updateNowPlaying();
    };
    list.appendChild(b);
  });
  updateNowPlaying();
}
function playCustom(i) {
  const item = customTracks[i];
  if (!item) return;
  AudioSys.init();
  AudioSys.stopAll();
  if (!AudioSys.customAudio) { AudioSys.customAudio = new Audio(); AudioSys.customAudio.loop = true; }
  AudioSys.customAudio.src = item.url;
  AudioSys.customAudio.volume = AudioSys.volume;
  AudioSys.customAudio.muted = AudioSys.muted;
  AudioSys.customAudio.play().catch(() => toast(t('uploadFail')));
  AudioSys.track = 'custom:' + i;
  AudioSys.customName = item.name;
  buildMusicList();
  updateNowPlaying();
}
function updateNowPlaying() {
  const el = $('nowPlaying');
  if (AudioSys.track === 'off') el.textContent = t('nothing');
  else if (AudioSys.track.startsWith('custom:')) el.textContent = t('nowPlaying') + ': ' + AudioSys.customName;
  else {
    const map = { music1: 'Hidden Agenda', music2: 'Sneaky Business', music3: 'Brain Trust', music4: 'Fluffing a Duck', music5: 'Monkeys Spinning Monkeys', music6: 'Wii Music', music7: 'Sneaky Snitch', music8: 'Investigations', music9: 'Sneaky Adventure' };
    el.textContent = t('nowPlaying') + ': ' + (map[AudioSys.track] || AudioSys.track);
  }
}

/* Memes */
const MEMES = ['OH MY GAWD WHAT IS THAT?', 'OMG WHAT IS THAT?', 'OMG WHAT IS THAT?! (2)', 'WHAT THE HELLLLL', 'WAT DA', 'TRIGGER', "OH THAT'S PRETTY GOOD!"];
/* Monster School meme sounds (from the MS sound-effects playlist; no "OMG what is that") */
const MS_MEMES = [
  ['😐 BRUH', 'bruh.mp3'], ['🐱 HUH?', 'huh-cat.mp3'], ['👌 NOICE', 'noice.mp3'], ['🙅 NOPE', 'nope.mp3'],
  ['🎉 TADAAH', 'tadaah.mp3'], ['🎻 SAD VIOLIN', 'sad-violin.mp3'], ['😇 HEAVENLY MUSIC', 'heavenly.mp3'], ['🦗 CRICKETS', 'crickets.mp3'],
  ['😱 WILHELM SCREAM', 'wilhelm.mp3'], ['👉 JUST DO IT', 'just-do-it.mp3'], ['🥛 HE NEEDS SOME MILK', 'milk.mp3'], ["🎶 RUE'S WHISTLE", 'rue-whistle.mp3'],
  ['👟 WHAT ARE THOSE?!', 'what-are-those.mp3'], ['😎 THAT WAS LEGITNESS', 'legitness.mp3'], ['🐑 SCREAMING SHEEP', 'sheep.mp3'],
  ['😏 EZ', 'ez.mp3'], ['🖤 DARTH VADER NOOO', 'vader-no.mp3'], ['🚨 FBI OPEN UP!', 'fbi.mp3'], ['💀 WASTED (GTA)', 'wasted-gta.mp3'],
  ['🛡️ THIS IS SPARTA!', 'sparta.mp3'], ['👞 ONE TWO, BUCKLE MY SHOE', 'buckle-my-shoe.mp3']
];
const MS_MEME_FILES = {};
MS_MEMES.forEach(([label, file]) => { MEMES.push(label); MS_MEME_FILES[label] = 'sounds/ms-memes/' + file; });
let voiceOn = store.get('voice', true);
$('voiceChk').checked = voiceOn;
$('voiceChk').onchange = () => { voiceOn = $('voiceChk').checked; store.set('voice', voiceOn); };

MEMES.forEach(m => {
  const b = document.createElement('button');
  b.className = 'btn meme-item';
  b.textContent = MS_MEME_FILES[m] ? m : '😂 ' + m;
  b.onclick = () => {
    closeOverlay('memes');
    playMeme(m);
    if (onLocalMemePress) { try { onLocalMemePress(m); } catch (e) {} }
  };
  $('memeList').appendChild(b);
});

// Co-op meme sync (js/coop.js): called when THIS player presses a meme button.
let onLocalMemePress = null;

let speechTimer = null;
function playMeme(m) {
  AudioSys.init();
  ClipBank.unlock();
  if (m.includes('OMG') || m.includes('GAWD')) bulgeEyes();
  $('speechText').textContent = m;
  $('speechWho').textContent = selected + ':';
  show('speech');
  clearTimeout(speechTimer);
  speechTimer = setTimeout(() => hide('speech'), m.includes('(2)') ? 9800 : 2600);
  if (m === 'TRIGGER') {
    document.body.classList.remove('triggered-fx');
    void document.body.offsetWidth;
    document.body.classList.add('triggered-fx');
    setTimeout(() => document.body.classList.remove('triggered-fx'), 1200);
  }
  let played = false;
  if (voiceOn && ClipBank.files[m] && m !== 'wasted') played = ClipBank.play(ClipBank.files[m], 1);
  if (played) AudioSys.duckMusic(m.includes('(2)') ? 9000 : 2800);
  if (!voiceOn) return;
  if (!played) AudioSys.sfx('meme');
  // Fallback only if the MP3 could not be played
  if (!played && 'speechSynthesis' in window) {
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(m.toLowerCase());
      u.lang = 'en-US'; u.rate = 1.0; u.pitch = selected === 'Wither Skeleton' ? 0.5 : 1.2;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
}
// Plays a meme sent by a friend in the co-op room: sound + speech bubble with THEIR name.
// Returns true if the sound was played (false when muted / meme voice is off).
function playRemoteMeme(m, who) {
  if (!MEMES.includes(m)) return false;
  AudioSys.init();
  if (m.includes('OMG') || m.includes('GAWD')) bulgeEyes();
  $('speechText').textContent = m;
  $('speechWho').textContent = (who || 'Friend') + ':';
  show('speech');
  clearTimeout(speechTimer);
  speechTimer = setTimeout(() => hide('speech'), m.includes('(2)') ? 9800 : 2600);
  if (m === 'TRIGGER') {
    document.body.classList.remove('triggered-fx');
    void document.body.offsetWidth;
    document.body.classList.add('triggered-fx');
    setTimeout(() => document.body.classList.remove('triggered-fx'), 1200);
  }
  let played = false;
  if (voiceOn && ClipBank.files[m]) played = ClipBank.play(ClipBank.files[m], 1);
  if (played) AudioSys.duckMusic(m.includes('(2)') ? 9000 : 2800);
  return played && !AudioSys.muted;
}
let bulgeTimer = null;
let eyesBulged = false;
function bulgeEyes() {
  if (!player || selected === 'Wither Skeleton') return;
  const eyes = player.userData.parts.eyes;
  const baseSc = player.userData.gameplayScale || 1;
  if (!eyesBulged) {
    eyesBulged = true;
    player.scale.set(baseSc * 1.12, baseSc * 1.12, baseSc * 1.12);
    eyes.forEach(e => e.scale.multiplyScalar(1.75));
  }
  clearTimeout(bulgeTimer);
  bulgeTimer = setTimeout(() => {
    if (!player || !eyesBulged) return;
    eyesBulged = false;
    player.scale.set(baseSc, baseSc, baseSc);
    eyes.forEach(e => e.scale.multiplyScalar(1 / 1.75));
  }, 1500);
}

/* ------------------------------------------------------------------ */
/* Event Listeners: Buttons, Virtual Joystick, Multitouch Camera, Keys */
/* ------------------------------------------------------------------ */
$('btnPlay').onclick = startGame;
$('btnChars').onclick = () => { charPreviewName = selected; openOverlay('chars', 'menu'); };
$('btnMusic').onclick = () => openOverlay('music', 'menu');
$('btnMemes').onclick = () => openOverlay('memes', 'menu');
$('btnControls').onclick = () => openOverlay('controls', 'menu');
$('btnHudMemes').onclick = () => openOverlay('memes', 'playing');
$('btnCheckpoint').onclick = () => { if (G.state === 'playing') respawnAtCheckpoint(false); };
$('btnPause').onclick = pauseGame;
$('btnResume').onclick = resumeGame;
$('btnPauseCheckpoint').onclick = () => { hide('pause'); respawnAtCheckpoint(false); };
$('btnPauseRestart').onclick = startGame;
$('btnPauseChars').onclick = () => { charPreviewName = selected; openOverlay('chars', 'pause'); };
$('btnPauseMusic').onclick = () => openOverlay('music', 'pause');
$('btnPauseMemes').onclick = () => openOverlay('memes', 'pause');
$('btnPauseControls').onclick = () => openOverlay('controls', 'pause');
$('btnPauseMenu').onclick = goMenu;
if ($('btnRespawn')) $('btnRespawn').onclick = () => respawnAtCheckpoint(true);
$('btnMute').onclick = toggleMute;
$('menuMute').onclick = toggleMute;
$('btnResetKeys').onclick = () => {
  Object.assign(keybinds, DEFAULT_KEYS);
  saveKeybinds();
  listeningAction = null;
  renderKeybinds();
  updateFooterHint();
  toast('Controls reset to defaults!');
};

$('charSelect').onclick = () => {
  AudioSys.init(); AudioSys.sfx('click');
  setCharacter(charPreviewName);
  toast(t('selected') + ': ' + charPreviewName);
  closeOverlay('chars');
};

document.querySelectorAll('[data-close]').forEach(b => {
  b.onclick = () => closeOverlay(b.getAttribute('data-close'));
});

$('musicStop').onclick = () => { AudioSys.track = 'off'; store.set('track', 'off'); AudioSys.stopAll(); buildMusicList(); };
$('volRange').value = Math.round(AudioSys.volume * 100);
$('volRange').oninput = (e) => {
  AudioSys.volume = e.target.value / 100;
  store.set('volume', AudioSys.volume);
  AudioSys.apply();
};
$('musicFile').onchange = (e) => {
  for (const f of e.target.files) {
    const url = URL.createObjectURL(f);
    const idx = customTracks.push({ name: f.name.replace(/\.[^.]+$/, ''), url }) - 1;
    const btn = document.createElement('button');
    btn.className = 'btn btn-small';
    btn.textContent = '🎵 ' + customTracks[idx].name;
    btn.onclick = () => playCustom(idx);
    $('uploadList').appendChild(btn);
    playCustom(idx);
  }
  e.target.value = '';
};

/* Virtual Joystick (true multitouch with independent pointerId!) */
const joyZone = $('joyZone');
const joyBase = $('joyBase');
const joyStick = $('joyStick');

function updateJoy(clientX, clientY) {
  const rect = joyBase.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const maxR = rect.width * 0.42;
  let dx = clientX - cx;
  let dy = clientY - cy;
  const d = Math.hypot(dx, dy);
  if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
  joyStick.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
  G.joyX = dx / maxR;
  G.joyY = dy / maxR;
}
function resetJoy() {
  G.joyPointerId = null;
  G.joyX = 0; G.joyY = 0;
  joyStick.style.transform = 'translate(0px, 0px)';
  joyZone.classList.remove('active');
}

joyZone.addEventListener('pointerdown', (e) => {
  if (G.joyPointerId !== null) return;
  e.preventDefault(); e.stopPropagation();
  G.joyPointerId = e.pointerId;
  joyZone.classList.add('active');
  try { joyZone.setPointerCapture(e.pointerId); } catch (_) {}
  updateJoy(e.clientX, e.clientY);
});
joyZone.addEventListener('pointermove', (e) => {
  if (e.pointerId !== G.joyPointerId) return;
  e.preventDefault(); e.stopPropagation();
  updateJoy(e.clientX, e.clientY);
});
joyZone.addEventListener('pointerup', (e) => { if (e.pointerId === G.joyPointerId) resetJoy(); });
joyZone.addEventListener('pointercancel', (e) => { if (e.pointerId === G.joyPointerId) resetJoy(); });
joyZone.addEventListener('lostpointercapture', (e) => { if (e.pointerId === G.joyPointerId) resetJoy(); });

/* Touch action buttons (independent pointers for multitouch!) */
function bindTouchBtn(el, down, up) {
  let pid = null;
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    pid = e.pointerId;
    el.classList.add('pressed');
    try { el.setPointerCapture(e.pointerId); } catch (_) {}
    down && down(e);
  });
  const end = (e) => {
    if (pid !== null && e.pointerId !== pid) return;
    pid = null;
    el.classList.remove('pressed');
    up && up(e);
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('lostpointercapture', () => { pid = null; el.classList.remove('pressed'); up && up(); });
}

bindTouchBtn($('btnJump'), () => { G.flyUpHeld = true; if (!isFlyer()) requestJump(); }, () => { G.flyUpHeld = false; });
bindTouchBtn($('btnBottle'), () => pressBottle());
bindTouchBtn($('btnFlyUp'), () => { G.flyUpHeld = true; }, () => { G.flyUpHeld = false; });
bindTouchBtn($('btnFlyDown'), () => { G.flyDownHeld = true; }, () => { G.flyDownHeld = false; });
bindTouchBtn($('btnFlyToggle'), () => toggleFly());
bindTouchBtn($('btnBlock'), () => toggleBlock());
bindTouchBtn($('btnAbility'), () => useAbility());
bindTouchBtn($('btnRun'), () => {
  G.touchSprint = !G.touchSprint;
  $('btnRun').classList.toggle('active-sprint', G.touchSprint);
});

/* Camera Orbit Drag (works with mouse drag on desktop AND free finger drag on mobile!) */
const canvasEl = renderer.domElement;
canvasEl.addEventListener('pointerdown', (e) => {
  if (G.state !== 'playing') return;
  if (e.pointerId === G.joyPointerId) return;
  if (G.camPointerId !== null) return;
  G.camPointerId = e.pointerId;
  G.camLastX = e.clientX;
  G.camLastY = e.clientY;
  try { canvasEl.setPointerCapture(e.pointerId); } catch (_) {}
});
canvasEl.addEventListener('pointermove', (e) => {
  if (e.pointerId !== G.camPointerId) return;
  const dx = e.clientX - G.camLastX;
  const dy = e.clientY - G.camLastY;
  G.camLastX = e.clientX;
  G.camLastY = e.clientY;
  G.camYaw -= dx * 0.0075;
  G.camPitch = Math.max(0.12, Math.min(1.15, G.camPitch + dy * 0.006));
});
const endCam = (e) => { if (e.pointerId === G.camPointerId) G.camPointerId = null; };
canvasEl.addEventListener('pointerup', endCam);
canvasEl.addEventListener('pointercancel', endCam);
// Mouse-wheel zoom is handled by js/camview.js (v53: smooth zoom + first person).

/* Keyboard Controls (WASD, Arrows, Home/PageUp/PageDown/End, + Custom Rebinding!) */
window.addEventListener('keydown', (e) => {
  if (listeningAction) {
    e.preventDefault();
    if (e.code !== 'Escape') {
      keybinds[listeningAction] = e.code;
      saveKeybinds();
      updateFooterHint();
    }
    listeningAction = null;
    renderKeybinds();
    return;
  }

  const code = e.code;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End'].includes(code)) {
    e.preventDefault();
  }
  G.keys.add(code);

  if (code === keybinds.jump) {
    if (G.state === 'menu') startGame();
    else requestJump();
    return;
  }
  if (code === keybinds.run || code === 'ShiftRight') {
    if (G.state === 'playing') G.running = true;
    return;
  }
  if (code === keybinds.ability) {
    if (G.state === 'playing') useAbility();
    return;
  }
  if (code === keybinds.bottle) {
    if (G.state === 'playing') pressBottle();
    return;
  }
  if (code === 'KeyH') {
    if (G.state === 'playing' && hackUser()) toggleHackMenu();
    return;
  }
  if (code === keybinds.flyToggle && !(code === 'KeyV' && G.state === 'playing')) {
    // v53: V switches 1st / 3rd person (js/camview.js). Fly stays on the FLY button.
    if (G.state === 'playing') toggleFly();
    return;
  }
  if (code === keybinds.block) {
    if (G.state === 'playing') toggleBlock();
    return;
  }
  if (code === keybinds.memes) {
    toggleMemes();
    return;
  }
  if (code === keybinds.checkpoint) {
    if (G.state === 'playing') respawnAtCheckpoint(false);
    return;
  }
  if (code === keybinds.zoomIn) {
    if (window.__mspCam) { window.__mspCam.zoomBy(-1.4); return; }
    G.camDist = Math.max(5.5, G.camDist - 1.4);
    return;
  }
  if (code === keybinds.zoomOut) {
    if (window.__mspCam) { window.__mspCam.zoomBy(1.4); return; }
    G.camDist = Math.min(18, G.camDist + 1.4);
    return;
  }
  if (code === keybinds.pause || code === 'KeyP' || code === 'Escape') {
    if (!$('controls').classList.contains('hidden')) closeOverlay('controls');
    else if (!$('chars').classList.contains('hidden')) closeOverlay('chars');
    else if (!$('music').classList.contains('hidden')) closeOverlay('music');
    else if (!$('memes').classList.contains('hidden')) closeOverlay('memes');
    else if (G.state === 'playing') pauseGame();
    else if (G.state === 'paused') resumeGame();
    return;
  }
  if (code === 'KeyM') toggleMute();
});

window.addEventListener('keyup', (e) => {
  G.keys.delete(e.code);
  if (e.code === keybinds.run || e.code === 'ShiftRight') G.running = false;
});
window.addEventListener('blur', () => { G.keys.clear(); G.running = false; resetJoy(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'playing') pauseGame(); });

/* Resize */
function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', onResize);
window.addEventListener('orientationchange', () => setTimeout(onResize, 200));

/* ================================================================== */
/* UPDATE: real meme audio, GTA WASTED, bottle-flip timing bar,        */
/* HACK TERMINAL, Ghast mouth, Slime size selector                    */
/* ================================================================== */

/* ---------------- audio clips (MP3) ---------------- */
const ClipBank = {
  files: {
    'OH MY GAWD WHAT IS THAT?': 'meme-oh-my-gawd.mp3',
    'OMG WHAT IS THAT?': 'meme-omg.mp3',
    'OMG WHAT IS THAT?! (2)': 'meme-omg-2.mp3',
    'WHAT THE HELLLLL': 'meme-what-the-hell.mp3',
    'WAT DA': 'meme-wat-da.mp3',
    'TRIGGER': 'meme-trigger.mp3',
    "OH THAT'S PRETTY GOOD!": 'meme-pretty-good.mp3',
    wasted: 'wasted.mp3'
  },
  els: {}, buffers: {}, loading: {}, unlocked: false, current: null, currentSrc: null,
  url(file) {
    const emb = window.__MSP_AUDIO;
    if (emb && emb[file]) return emb[file];
    if (file.indexOf('/') >= 0) return file;
    return 'audio/' + file;
  },
  el(file) {
    if (!this.els[file]) {
      const a = new Audio();
      a.preload = 'auto';
      a.src = this.url(file);
      a.addEventListener('error', () => { a._failed = true; });
      this.els[file] = a;
      try { a.load(); } catch (e) {}
    }
    return this.els[file];
  },
  preloadAll() { Object.values(this.files).forEach(f => { this.el(f); this.decode(f); }); },
  decode(file) {
    if (!AudioSys.ctx || this.buffers[file] || this.loading[file]) return;
    this.loading[file] = true;
    const url = this.url(file);
    const getBuf = url.startsWith('data:')
      ? Promise.resolve().then(() => { const b = atob(url.split(',')[1]); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; })
      : fetch(url).then(r => { if (!r.ok) throw new Error('audio ' + r.status); return r.arrayBuffer(); });
    getBuf.then(ab => AudioSys.ctx.decodeAudioData(ab)).then(buf => { this.buffers[file] = buf; }).catch(() => { this.loading[file] = false; });
  },
  // Must be called from a user gesture: unlocks HTMLAudio on iPhone Safari.
  unlock() {
    AudioSys.init();
    Object.values(this.files).forEach(f => this.decode(f));
    if (this.unlocked) return;
    this.unlocked = true;
    Object.values(this.files).forEach(f => {
      const a = this.el(f);
      try {
        a.muted = true;
        const p = a.play();
        if (p && p.then) p.then(() => { a.pause(); a.currentTime = 0; a.muted = AudioSys.muted; }).catch(() => { a.muted = AudioSys.muted; });
        else { a.pause(); a.muted = AudioSys.muted; }
      } catch (e) { a.muted = AudioSys.muted; }
    });
  },
  stop() {
    if (this.current) { try { this.current.pause(); } catch (e) {} this.current = null; }
    if (this.currentSrc) { try { this.currentSrc.stop(); } catch (e) {} this.currentSrc = null; }
  },
  play(file, vol = 1) {
    if (AudioSys.muted) return true;
    AudioSys.init();
    this.stop();
    const buf = this.buffers[file];
    if (buf && AudioSys.ctx && AudioSys.ctx.state === 'running') {
      try {
        const src = AudioSys.ctx.createBufferSource();
        src.buffer = buf;
        const g = AudioSys.ctx.createGain();
        g.gain.value = Math.min(1, AudioSys.volume * 1.25) * vol;
        src.connect(g); g.connect(AudioSys.master);
        src.start();
        this.currentSrc = src;
        return true;
      } catch (e) {}
    }
    const a = this.el(file);
    if (a._failed) return false;
    try {
      a.muted = false;
      a.volume = Math.min(1, AudioSys.volume * 1.15) * vol;
      a.currentTime = 0;
      const p = a.play();
      if (p && p.catch) p.catch(() => {});
      this.current = a;
      return true;
    } catch (e) { return false; }
  }
};
['pointerdown', 'touchend', 'keydown', 'mousedown'].forEach(ev => window.addEventListener(ev, () => {
  ClipBank.unlock();
  AudioSys.unlockedMusic = true;
  AudioSys.normalizeTrack();
  if (AudioSys.track !== 'off' && !AudioSys.muted && /^music[1-9]$/.test(AudioSys.track)) {
    if (!AudioSys.fileAudio || AudioSys.fileAudio.paused) AudioSys.startMusic();
  }
}, { capture: true, passive: true }));
Object.assign(ClipBank.files, MS_MEME_FILES);
setTimeout(() => ClipBank.preloadAll(), 300);

/* ---------------- GTA-style WASTED effects ---------------- */
const wastedFx = { active: false, t: 0, reason: 'fell', baseDist: 9.6 };
function wastedCanvas() { return renderer.domElement; }
function clearWastedFx() {
  wastedFx.active = false;
  if (typeof AudioSys !== 'undefined' && AudioSys.syncFileVolume) AudioSys.syncFileVolume();
  wastedCanvas().classList.remove('wasted-gray');
  const v = $('wastedVignette'); if (v) v.classList.remove('on');
  const f = $('wastedFlash'); if (f) { f.classList.remove('flash'); }
  hide('wasted');
  if (wastedFx.baseDist) G.camDist = wastedFx.baseDist;
}
function flashImpact(kind) {
  const f = $('wastedFlash');
  if (!f) return;
  f.classList.remove('flash');
  f.classList.toggle('red', kind !== 'fell');
  void f.offsetWidth;
  f.classList.add('flash');
}
function updateWastedSlowMo(dt, time) {
  wastedFx.t += dt;
  const sdt = dt * 0.22;
  // keep the fall / scene moving in dramatic slow motion
  for (const p of W.platforms) {
    if (p.type === 'moving') {
      const off = Math.sin(time * p.moveSpeed * 0.25 + p.movePhase) * p.moveAmp;
      if (p.moveAxis === 'x') p.x = p.baseX + off; else p.z = p.baseZ + off;
      p.mesh.position.set(p.x, p.y - p.sy / 2, p.z);
    }
  }
  if (wastedFx.reason === 'fell' || !G.onGround) {
    G.vy += GRAVITY * gravityMul * sdt;
    G.x += G.vx * sdt * 0.6; G.z += G.vz * sdt * 0.6;
    G.y += G.vy * sdt;
  } else {
    // lava / sweeper: small dramatic knock-back tumble
    const k = Math.min(1, wastedFx.t / 1.2);
    if (player) player.rotation.x = -1.25 * k;
    G.y += Math.sin(Math.min(1, wastedFx.t) * Math.PI) * sdt * 1.2;
  }
  if (player) {
    playerRoot.position.set(G.x, G.y + (player.userData.floatOffset || 0), G.z);
  }
  // slow zoom-out
  G.camDist = Math.min(18, wastedFx.baseDist + wastedFx.t * 1.6);
  animateCharacter(sdt, time, false);
  updateCamera(dt * 0.5, time);
}
function tryWastedRespawn() {
  if (G.state !== 'wasted') return;
  if (wastedFx.t < 0.6) return;
  respawnAtCheckpoint(true);
}

/* ---------------- Bottle flip timing bar ---------------- */
const Flip = { open: false, phase: 'idle', pos: 0, dir: 1, zone: 0.4, zoneW: 0.2, speed: 1.25, t: 0, cool: 0, resultT: 0 };
function flipAllowed() { return G.state === 'playing' && !G.explode; }
function openFlipBar() {
  if (!flipAllowed() || G.bottle || G.bottleMiss) return;
  if (Flip.cool > 0) { toast('🍾 Wait a moment...'); return; }
  AudioSys.init();
  Flip.open = true; Flip.phase = 'aim'; Flip.t = 0;
  Flip.pos = Math.random() < 0.5 ? 0 : 1; Flip.dir = Flip.pos === 0 ? 1 : -1;
  Flip.zoneW = selected === 'Wither Skeleton' ? 0.2 : 0.22;
  Flip.zone = 0.08 + Math.random() * (0.84 - Flip.zoneW);
  Flip.speed = 1.15 + Math.random() * 0.35;
  const bar = $('flipBar');
  bar.classList.remove('hidden', 'hit', 'miss');
  $('flipResult').textContent = '';
  $('flipZone').style.left = (Flip.zone * 100) + '%';
  $('flipZone').style.width = (Flip.zoneW * 100) + '%';
  $('flipHint').textContent = isTouchDevice() ? 'Tap the bar or BOTTLE FLIP in the green zone!' : 'Press F or SPACE in the green zone!';
  showGlasses(false);
  AudioSys.sfx('click');
}
function closeFlipBar() {
  Flip.open = false; Flip.phase = 'idle';
  const bar = $('flipBar'); if (bar) bar.classList.add('hidden');
}
function pressBottle() {
  if (selected === 'Herobrine') return;
  if (G.state === 'wasted') return;
  if (!flipAllowed()) return;
  if (Flip.open && Flip.phase === 'aim') { resolveFlip(); return; }
  if (Flip.open) return;
  openFlipBar();
}
function resolveFlip() {
  if (!Flip.open || Flip.phase !== 'aim') return;
  const hit = Flip.pos >= Flip.zone && Flip.pos <= Flip.zone + Flip.zoneW;
  Flip.phase = hit ? 'hit' : 'miss';
  Flip.resultT = 0;
  const bar = $('flipBar');
  bar.classList.toggle('hit', hit);
  bar.classList.toggle('miss', !hit);
  if (hit) {
    $('flipResult').textContent = Math.abs(Flip.pos - (Flip.zone + Flip.zoneW / 2)) < Flip.zoneW * 0.2 ? 'PERFECT!' : 'LANDED!';
    launchBottle(true);
  } else {
    $('flipResult').textContent = 'MISSED!';
    launchBottle(false);
    Flip.cool = 1.0;
  }
}
function updateFlipBar(dt) {
  if (Flip.cool > 0) Flip.cool = Math.max(0, Flip.cool - dt);
  if (!Flip.open) return;
  if (G.state !== 'playing') { closeFlipBar(); return; }
  if (Flip.phase === 'aim') {
    Flip.pos += Flip.dir * Flip.speed * dt;
    if (Flip.pos >= 1) { Flip.pos = 1; Flip.dir = -1; }
    if (Flip.pos <= 0) { Flip.pos = 0; Flip.dir = 1; }
    $('flipMarker').style.left = (Flip.pos * 100) + '%';
  } else {
    Flip.resultT += dt;
    if (Flip.resultT > 0.9) closeFlipBar();
  }
}

function launchBottle(success) {
  const total = success ? (selected === 'Wither Skeleton' ? 10 : 1) : 1;
  G.bottle = { t: 0, done: 0, total, mesh: makeBottleMesh(), landed: 0, success };
  fxGroup.add(G.bottle.mesh);
  if (success) {
    showGlasses(false);
    if (selected === 'Wither Skeleton') { G.witherFlipEyes = true; setHackEyes(true); }
  } else {
    G.bottleMiss = true;
  }
  AudioSys.sfx('bottle');
}
function updateBottleMiss(dt) {
  const b = G.bottle;
  b.t += dt;
  const fx = Math.sin(G.facing), fz = Math.cos(G.facing);
  const rx = Math.cos(G.facing), rz = -Math.sin(G.facing);
  const baseX = G.x + fx * 0.6 + rx * 1.15, baseZ = G.z + fz * 0.6 + rz * 1.15;
  const T = 0.75;
  const k = Math.min(1, b.t / T);
  if (b.t < T) {
    b.mesh.position.set(baseX + rx * k * 0.5, G.y + 0.6 + Math.sin(k * Math.PI) * 1.3, baseZ + rz * k * 0.5);
    b.mesh.rotation.x = k * Math.PI * 2.6;
  } else {
    // flop sideways on the ground
    const kk = Math.min(1, (b.t - T) / 0.12);
    b.mesh.rotation.x = Math.PI * 2.6 + (Math.PI / 2 - 0.2 - (Math.PI * 2.6 % (Math.PI * 2))) * kk + Math.PI * 2;
    b.mesh.rotation.z = (Math.PI / 2) * kk;
    b.mesh.position.set(baseX + rx * 0.5, G.y + 0.25, baseZ + rz * 0.5);
    if (!b.flopped) { b.flopped = true; AudioSys.tone && AudioSys.ctx && !AudioSys.muted && AudioSys.tone(160, AudioSys.ctx.currentTime, 0.18, 'sawtooth', 0.12, null, -80); spawnBurst(baseX, G.y + 0.2, baseZ, 0xbbbbbb, 6, 2); }
  }
  if (b.t > T + 0.7) {
    fxGroup.remove(b.mesh);
    G.bottle = null;
    G.bottleMiss = false;
  }
}

/* ---------------- HACK TERMINAL ---------------- */
const Hack = { bridge: false, noLava: false, speed: false, open: false, bridgeBlocks: [], savedHaz: [] };
function hackUser() { return selected === 'Wither Skeleton' || selected === 'Herobrine'; }
function anyHackOn() { return Hack.bridge || Hack.noLava || Hack.speed || Hack.open || G.witherFlipEyes; }
function refreshHackEyes() { setHackEyes(!!anyHackOn()); }
function hackBeep() {
  if (!AudioSys.ctx || AudioSys.muted) return;
  const n = AudioSys.ctx.currentTime;
  [1400, 1900, 1200, 2200].forEach((f, i) => AudioSys.tone(f, n + i * 0.06, 0.05, 'square', 0.08));
}
function matrixFlash() {
  const o = $('hackMatrix');
  if (!o) return;
  o.classList.remove('hidden');
  o.classList.remove('go'); void o.offsetWidth; o.classList.add('go');
  clearTimeout(matrixFlash.t);
  matrixFlash.t = setTimeout(() => { o.classList.add('hidden'); o.classList.remove('go'); }, 900);
}
function renderHackMenu() {
  const set = (id, on) => { const b = $(id); if (!b) return; b.classList.toggle('on', !!on); const s = b.querySelector('.hk-state'); if (s) s.textContent = on ? 'ON' : 'OFF'; };
  set('hkBridge', Hack.bridge);
  set('hkNoLava', Hack.noLava);
  set('hkSpeed', Hack.speed);
  set('hkFly', G.flyMode);
  const fly = $('hkFly'); if (fly) fly.style.display = canToggleFly() ? '' : 'none';
}
function openHackMenu() {
  if (G.state !== 'playing' || !hackUser()) return;
  Hack.open = true;
  show('hackMenu');
  renderHackMenu();
  matrixFlash();
  hackBeep();
  refreshHackEyes();
}
function closeHackMenu() {
  Hack.open = false;
  hide('hackMenu');
  refreshHackEyes();
}
function toggleHackMenu() {
  if (Hack.open) closeHackMenu(); else openHackMenu();
}
function hackSkipStage() {
  let best = null;
  for (const p of W.platforms) {
    if (p.type !== 'checkpoint') continue;
    if (p.z < G.z - 2 && (!best || p.z > best.z)) best = p;
  }
  if (!best) {
    while (W.nextStageId < G.stage + 6) generateNextStage();
    for (const p of W.platforms) if (p.type === 'checkpoint' && p.z < G.z - 2 && (!best || p.z > best.z)) best = p;
  }
  if (!best) { toast('💻 No next checkpoint yet'); return; }
  spawnBurst(G.x, G.y + 1, G.z, 0x33ff55, 24, 7);
  best.activated = true;
  best.mesh.material = CHECKPOINT_ON_MAT;
  if (best.padMesh) best.padMesh.material = mat(0x5eff7a);
  if (best.flagMesh) best.flagMesh.material = mat(0x38e858);
  G.cp = { x: best.x, y: best.y, z: best.z };
  G.stage = best.stage + 1;
  if (G.stage > G.bestStage) { G.bestStage = G.stage; store.set('bestStage', G.bestStage); }
  G.x = best.x; G.y = best.y + 0.4; G.z = best.z;
  G.vx = 0; G.vy = 0; G.vz = 0;
  G.invulnTimer = Math.max(G.invulnTimer, 1.2);
  const newBiome = themeBiomeForStage(G.stage);
  if (newBiome !== G.biomeIdx) { G.biomeIdx = newBiome; showBiomeBanner(); }
  while (W.nextStageId < G.stage + 4) generateNextStage();
  spawnBurst(G.x, G.y + 1, G.z, 0x33ff55, 30, 8);
  hackBeep();
  updateHud();
  toast('💻 SKIP STAGE! Stage ' + G.stage);
}
function setNoLava(on) {
  Hack.noLava = on;
  if (on) applyNoLava();
  else restoreNoLava();
}
function applyNoLava() {
  for (const h of W.hazards) {
    if (h.hacked) continue;
    h.hacked = true;
    h._mat = h.mesh.material;
    h.mesh.material = HACK_BLOCK_MAT;
    h.mesh.visible = true;
    h.disabledUntil = Infinity;
  }
  for (const s of W.sweepers) {
    if (s.hacked) continue;
    s.hacked = true;
    s.disabledUntil = Infinity;
    s.bar.visible = false;
    if (!s.safeMesh) {
      const m = new THREE.Mesh(boxGeo, HACK_BLOCK_MAT);
      m.scale.set(s.length, 0.3, 0.7);
      s.safeMesh = m;
      fxGroup.add(m);
    }
    s.safeMesh.position.set(s.cx, s.cy - 0.45, s.cz);
    s.safeMesh.visible = true;
  }
}
function restoreNoLava() {
  for (const h of W.hazards) {
    if (!h.hacked) continue;
    h.hacked = false;
    if (h._mat) h.mesh.material = h._mat;
    h.disabledUntil = 0;
    h.mesh.visible = true;
  }
  for (const s of W.sweepers) {
    if (!s.hacked) continue;
    s.hacked = false;
    s.disabledUntil = 0;
    s.bar.visible = true;
    if (s.safeMesh) s.safeMesh.visible = false;
  }
}
const HACK_BLOCK_MAT = new THREE.MeshLambertMaterial({ color: 0x22ee55, emissive: 0x11aa33, emissiveIntensity: 0.6, transparent: true, opacity: 0.85 });
const HACK_WIRE_MAT = new THREE.MeshBasicMaterial({ color: 0x39ff5a, wireframe: true });
function updateAutoBridge() {
  if (!Hack.bridge) return;
  if (Hack.noLava) applyNoLava(); // newly generated stages
  if (G.onGround && G.groundPlat && !G.groundPlat.hackBridge) return;
  // standing in air (or on our own bridge): keep a block under the feet
  const feetY = G.y;
  let near = null;
  for (const b of Hack.bridgeBlocks) {
    if (Math.abs(b.x - G.x) < 1.3 && Math.abs(b.z - G.z) < 1.3 && Math.abs(b.y - feetY) < 0.6) { near = b; break; }
  }
  if (!near && !G.onGround) {
    const p = addTempBlock(G.x, feetY, G.z, 2.2, 0.5, 2.2, 0x22ee55, 9999);
    p.hackBridge = true;
    const tb = tempBlocks[tempBlocks.length - 1];
    tb.bridge = true;
    const wire = new THREE.Mesh(boxGeo, HACK_WIRE_MAT);
    wire.scale.set(1.04, 1.08, 1.04);
    p.mesh.add(wire);
    Hack.bridgeBlocks.push({ x: G.x, y: feetY, z: G.z, tb });
  }
  // clean up old bridge blocks far behind / far below
  for (let i = Hack.bridgeBlocks.length - 1; i >= 0; i--) {
    const b = Hack.bridgeBlocks[i];
    const far = Math.hypot(b.x - G.x, b.z - G.z) > 16 || Hack.bridgeBlocks.length - i > 14;
    if (far) {
      b.tb.life = Math.min(b.tb.life, 0.6);
      Hack.bridgeBlocks.splice(i, 1);
    }
  }
}
function clearHackModes() {
  Hack.bridge = false; Hack.speed = false;
  if (Hack.noLava) restoreNoLava();
  Hack.bridgeBlocks = [];
  closeHackMenu();
  G.witherFlipEyes = false;
}
let matrixTrailT = 0;
function updateHackFx(dt) {
  if (Hack.bridge) updateAutoBridge();
  if (Hack.noLava) applyNoLava();
  if (Hack.speed && Math.hypot(G.vx, G.vz) > 1) {
    matrixTrailT -= dt;
    if (matrixTrailT <= 0) {
      matrixTrailT = 0.06;
      spawnBurst(G.x - Math.sin(G.facing) * 0.6, G.y + 0.4 + Math.random() * 1.4, G.z - Math.cos(G.facing) * 0.6, 0x39ff5a, 1, 1.2);
    }
  }
  if (Hack.open && G.state !== 'playing' && G.state !== 'paused') closeHackMenu();
}

/* ---------------- Ghast shooting face ---------------- */
const GhastFace = { t: 0, active: false };
function ensureGhastMouth() {
  if (!player || selected !== 'Ghast') return null;
  const parts = player.userData.parts;
  if (parts.extra.shootFace) return parts.extra.shootFace;
  const S = 1.92, bodyY = 1.96;
  const grp = new THREE.Group();
  // cover the normal closed mouth with white, then a big glowing square mouth
  const mouthY = bodyY + S / 2 - (12.5 / 16) * S;
  const cover = new THREE.Mesh(new THREE.PlaneGeometry(S * 7 / 16, S * 3 / 16), new THREE.MeshBasicMaterial({ color: 0xe9e9e9 }));
  cover.position.set(0, mouthY, S / 2 + 0.012);
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(S * 6 / 16, S * 5 / 16), new THREE.MeshBasicMaterial({ color: 0xff3b1a }));
  outer.position.set(0, mouthY - S * 0.5 / 16, S / 2 + 0.016);
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(S * 4 / 16, S * 3 / 16), new THREE.MeshBasicMaterial({ color: 0xffa02a }));
  inner.position.set(0, mouthY - S * 0.5 / 16, S / 2 + 0.02);
  grp.add(cover, outer, inner);
  // open / red eyes
  for (const ex of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.PlaneGeometry(S * 4 / 16, S * 3 / 16), new THREE.MeshBasicMaterial({ color: 0xff2a1a }));
    eye.position.set(ex * S * 4 / 16, bodyY + S * 2.5 / 16, S / 2 + 0.014);
    grp.add(eye);
    const pup = new THREE.Mesh(new THREE.PlaneGeometry(S * 2 / 16, S * 1.4 / 16), new THREE.MeshBasicMaterial({ color: 0x5a0000 }));
    pup.position.set(ex * S * 4 / 16, bodyY + S * 2.5 / 16, S / 2 + 0.018);
    grp.add(pup);
  }
  grp.visible = false;
  player.add(grp);
  parts.extra.shootFace = grp;
  return grp;
}
function startGhastShoot() {
  if (selected !== 'Ghast') return;
  ensureGhastMouth();
  GhastFace.active = true; GhastFace.t = 0;
}
function updateGhastFace(dt) {
  if (!player) return;
  const grp = player.userData.parts && player.userData.parts.extra ? player.userData.parts.extra.shootFace : null;
  if (!GhastFace.active) { if (grp) grp.visible = false; return; }
  if (selected !== 'Ghast' || !grp) { GhastFace.active = false; if (grp) grp.visible = false; if (player) player.position.z = 0; return; }
  GhastFace.t += dt;
  const tt = GhastFace.t;
  const HOLD = 0.55, CLOSE = 0.3;
  let open = 1;
  if (tt < 0.06) open = tt / 0.06;
  else if (tt > HOLD) open = Math.max(0, 1 - (tt - HOLD) / CLOSE);
  grp.visible = open > 0.02;
  grp.scale.set(1, Math.max(0.05, open), 1);
  // slight recoil / puff
  const rec = tt < 0.5 ? Math.sin(Math.min(1, tt / 0.5) * Math.PI) : 0;
  player.position.z = -rec * 0.18;
  if (tt > HOLD + CLOSE) { GhastFace.active = false; grp.visible = false; player.position.z = 0; }
}

/* ---------------- Slime size selector ---------------- */
function sizeUser() { return selected === 'Slime' || selected === 'Herobrine'; }
function setSizeMode(mode) {
  if (!sizeUser()) return;
  G.sizeMode = mode;
  AudioSys.sfx('bounce');
  const names = ['NORMAL', 'BIG', 'SMALL'];
  spawnBurst(G.x, G.y + 0.6, G.z, 0x74e058, 16, 6);
  toast('🟢 SIZE: ' + names[G.sizeMode] + '!');
  updateSizePicker();
}
function pickSize(which) {
  // tapping BIG while big -> normal; tapping SMALL while small -> normal
  if (which === 1) setSizeMode(G.sizeMode === 1 ? 0 : 1);
  else if (which === 2) setSizeMode(G.sizeMode === 2 ? 0 : 2);
  else setSizeMode(0);
}
function updateSizePicker() {
  const el = $('sizePicker');
  if (!el) return;
  const playing = G.state === 'playing';
  const showIt = playing && (selected === 'Slime' || (selected === 'Herobrine' && el.dataset.hero === '1'));
  if (!playing || (selected !== 'Herobrine')) el.dataset.hero = '0';
  el.classList.toggle('hidden', !showIt);
  el.querySelectorAll('button').forEach(b => b.classList.toggle('on', Number(b.dataset.size) === G.sizeMode));
}
function abSize() {
  // direct choice instead of cycling: show compact SMALL / NORMAL / BIG picker
  AudioSys.sfx('bounce');
  const el = $('sizePicker');
  if (el) { el.classList.remove('hidden'); el.dataset.hero = '1'; }
  updateSizePicker();
  if (selected === 'Herobrine') $('sizePicker').classList.remove('hidden');
  toast('🟢 Choose SMALL, NORMAL or BIG!');
}


/* ================================================================== */
/* UI wiring for new panels + Enderman targeted teleport              */
/* ================================================================== */
$('wasted').addEventListener('pointerdown', (e) => { e.preventDefault(); tryWastedRespawn(); });

$('flipBar').addEventListener('pointerdown', (e) => {
  e.preventDefault(); e.stopPropagation();
  if (Flip.open && Flip.phase === 'aim') resolveFlip();
});

$('hkSkip').onclick = (e) => { e.stopPropagation(); if (G.state === 'playing') hackSkipStage(); };
$('hkBridge').onclick = (e) => {
  e.stopPropagation();
  Hack.bridge = !Hack.bridge;
  if (!Hack.bridge) { for (const b of Hack.bridgeBlocks) b.tb.life = Math.min(b.tb.life, 0.6); Hack.bridgeBlocks = []; }
  hackBeep(); renderHackMenu(); refreshHackEyes();
  toast(Hack.bridge ? '💻 AUTO-BRIDGE ON' : '💻 AUTO-BRIDGE OFF');
};
$('hkNoLava').onclick = (e) => {
  e.stopPropagation();
  setNoLava(!Hack.noLava);
  hackBeep(); renderHackMenu(); refreshHackEyes();
  toast(Hack.noLava ? '💻 NO LAVA / FREEZE TRAPS ON' : '💻 Traps back to normal');
};
$('hkSpeed').onclick = (e) => {
  e.stopPropagation();
  Hack.speed = !Hack.speed;
  hackBeep(); renderHackMenu(); refreshHackEyes();
  toast(Hack.speed ? '💻 SUPER SPEED ON' : '💻 SUPER SPEED OFF');
};
$('hkFly').onclick = (e) => {
  e.stopPropagation();
  if (canToggleFly()) toggleFly();
  renderHackMenu(); refreshHackEyes();
};
$('hkClose').onclick = (e) => { e.stopPropagation(); closeHackMenu(); };

$('sizePicker').querySelectorAll('button').forEach(b => {
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    if (G.state !== 'playing') return;
    AudioSys.init();
    const v = Number(b.dataset.size);
    if (v === 0) setSizeMode(0); else pickSize(v);
  });
});

/* ---------------- Enderman targeted teleport ---------------- */
const TP = { active: false, rings: [], hover: null, down: null };
const tpRay = new THREE.Raycaster();
const tpNdc = new THREE.Vector2();
const TP_RANGE = 60; // any visible spot within 60 units (v53)

function tpUser() { return selected === 'Enderman' || selected === 'Herobrine'; }
function validTpPlatform(p) {
  if (!p || !p.mesh || !p.mesh.visible) return false;
  if (p.taken) return false;
  if (p.type === 'crumble' && p.crumbleState === 'gone') return false;
  return Math.hypot(p.x - G.x, p.z - G.z, p.y - G.y) <= TP_RANGE;
}
function ensureTpBanner() {
  let b = $('tpBanner');
  if (b) return b;
  b = document.createElement('div');
  b.id = 'tpBanner';
  b.className = 'hidden';
  b.innerHTML = '<span>🟣 TAP WHERE TO TELEPORT</span><button id="tpCancel">✖ CANCEL</button>';
  document.body.appendChild(b);
  b.querySelector('#tpCancel').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); cancelTeleportTarget(); });
  const st = document.createElement('style');
  st.textContent = '#tpBanner{position:fixed;z-index:24;left:50%;top:calc(env(safe-area-inset-top) + 58px);transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:8px 10px 8px 14px;border-radius:12px;background:rgba(60,10,90,.78);border:2px solid #d58cff;color:#fff;font-weight:900;font-size:clamp(12px,2.2vw,17px);letter-spacing:.5px;text-shadow:2px 2px 0 #000;box-shadow:0 0 16px rgba(190,90,255,.6);pointer-events:auto;max-width:94vw;text-align:center}' +
    '#tpCancel{pointer-events:auto;border:2px solid #fff;border-radius:8px;background:rgba(120,30,160,.9);padding:6px 10px;font-size:13px;font-weight:bold;min-height:34px;touch-action:manipulation}' +
    '@media (orientation:portrait){#tpBanner{top:calc(env(safe-area-inset-top) + 96px)}}';
  document.head.appendChild(st);
  return b;
}
function clearTpRings() {
  for (const r of TP.rings) fxGroup.remove(r);
  TP.rings = [];
  if (TP.hover) { fxGroup.remove(TP.hover); TP.hover = null; }
}
function buildTpRings() {
  clearTpRings();
  for (const p of W.platforms) {
    if (!validTpPlatform(p)) continue;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.8, 20), new THREE.MeshBasicMaterial({ color: p.type === 'checkpoint' ? 0xff9cff : 0xb45cff, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(p.x, p.y + 0.06, p.z);
    const sc = Math.max(1, Math.min(p.sx, p.sz) * 0.45);
    ring.scale.set(sc, sc, 1);
    ring.userData.plat = p;
    fxGroup.add(ring);
    TP.rings.push(ring);
  }
  TP.hover = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.05, 24), new THREE.MeshBasicMaterial({ color: 0xf0c0ff, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false }));
  TP.hover.rotation.x = -Math.PI / 2;
  TP.hover.visible = false;
  fxGroup.add(TP.hover);
}
function startTeleportTarget() {
  if (G.state !== 'playing' || !tpUser()) return;
  if (TP.active) { cancelTeleportTarget(); return; }
  TP.active = true;
  AudioSys.init();
  AudioSys.sfx('click');
  const bn = ensureTpBanner();
  bn.querySelector('span').textContent = '🟣 TAP WHERE TO TELEPORT';
  bn.classList.remove('hidden');
  TP.hintWasVisible = !$('hint').classList.contains('hidden');
  hide('hint');
  $('toast').innerHTML = '';
  buildTpRings();
  G.abCd = 0;
}
function cancelTeleportTarget() {
  if (!TP.active) return;
  TP.active = false;
  TP.down = null;
  clearTpRings();
  const b = $('tpBanner'); if (b) b.classList.add('hidden');
  if (TP.hintWasVisible && G.state === 'playing') show('hint');
  TP.hintWasVisible = false;
}
// Ray vs axis-aligned box (platform colliders: top at p.y, height p.sy). Returns distance or -1.
function tpRayBox(o, d, p) {
  const sy = p.sy || 1;
  const min = [p.x - p.sx / 2, p.y - sy, p.z - p.sz / 2];
  const max = [p.x + p.sx / 2, p.y, p.z + p.sz / 2];
  const oo = [o.x, o.y, o.z], dd = [d.x, d.y, d.z];
  let t0 = 0, t1 = Infinity;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(dd[i]) < 1e-9) { if (oo[i] < min[i] || oo[i] > max[i]) return -1; continue; }
    let a = (min[i] - oo[i]) / dd[i], b = (max[i] - oo[i]) / dd[i];
    if (a > b) { const tmp = a; a = b; b = tmp; }
    if (a > t0) t0 = a;
    if (b < t1) t1 = b;
    if (t0 > t1) return -1;
  }
  return t0;
}
function tpUsable(p) {
  if (!p || p.taken) return false;
  if (p.mesh && !p.mesh.visible && p.type !== 'solid') return false;
  if (p.type === 'crumble' && p.crumbleState === 'gone') return false;
  return !!(p.sx && p.sz);
}
// Landing spot for a tap anywhere: { x, y, z, plat, tooFar } or null when nothing was hit.
function pickTeleportTarget(clientX, clientY) {
  const rect = renderer.domElement.getBoundingClientRect();
  tpNdc.set(((clientX - rect.left) / rect.width) * 2 - 1, -(((clientY - rect.top) / rect.height) * 2 - 1));
  tpRay.setFromCamera(tpNdc, camera);
  const o = tpRay.ray.origin, d = tpRay.ray.direction;
  let best = null, bestT = Infinity;
  for (const p of W.platforms) {
    if (!tpUsable(p)) continue;
    const t = tpRayBox(o, d, p);
    if (t >= 0 && t < bestT) { bestT = t; best = p; }
  }
  if (!best) {
    // nothing hit: snap to a nearby block (old forgiving behaviour)
    let near = null, bestD = Infinity;
    const maxPx = Math.max(48, Math.min(rect.width, rect.height) * 0.09);
    const v = new THREE.Vector3();
    for (const p of W.platforms) {
      if (!tpUsable(p) || !validTpPlatform(p)) continue;
      v.set(p.x, p.y, p.z).project(camera);
      if (v.z > 1 || v.z < -1) continue;
      const sx = rect.left + (v.x + 1) / 2 * rect.width;
      const sy = rect.top + (1 - v.y) / 2 * rect.height;
      const dd = Math.hypot(sx - clientX, sy - clientY);
      if (dd < bestD) { bestD = dd; near = p; }
    }
    if (!near || bestD > maxPx) return null;
    return { x: near.x, y: near.y, z: near.z, plat: near, tooFar: false };
  }
  const hx = o.x + d.x * bestT, hz = o.z + d.z * bestT;
  let land = best; // tapped a wall side -> stand on top of that block
  const mx = Math.min(0.3, land.sx / 2), mz = Math.min(0.3, land.sz / 2);
  const x = Math.max(land.x - land.sx / 2 + mx, Math.min(land.x + land.sx / 2 - mx, hx));
  const z = Math.max(land.z - land.sz / 2 + mz, Math.min(land.z + land.sz / 2 - mz, hz));
  let y = land.y;
  // covered by another block right above (inside a wall / under a floor): climb to the highest top there
  for (let guard = 0; guard < 12; guard++) {
    let up = null;
    for (const q of W.platforms) {
      if (q === land || !tpUsable(q)) continue;
      if (Math.abs(x - q.x) > q.sx / 2 - 0.05 || Math.abs(z - q.z) > q.sz / 2 - 0.05) continue;
      const qBottom = q.y - (q.sy || 1);
      if (qBottom <= y + 1.7 && q.y > y + 0.05 && (!up || q.y > up.y)) up = q;
    }
    if (!up) break;
    land = up; y = up.y;
  }
  const tooFar = Math.hypot(x - G.x, y - G.y, z - G.z) > TP_RANGE;
  return { x, y, z, plat: land, tooFar };
}
function activateCheckpointPlatform(p) {
  if (p.type !== 'checkpoint' || p.activated) return;
  p.activated = true;
  p.mesh.material = CHECKPOINT_ON_MAT;
  if (p.padMesh) p.padMesh.material = mat(0x5eff7a);
  if (p.flagMesh) p.flagMesh.material = mat(0x38e858);
  G.cp = { x: p.x, y: p.y, z: p.z };
  G.stage = p.stage + 1;
  if (G.stage > G.bestStage) { G.bestStage = G.stage; store.set('bestStage', G.bestStage); }
  AudioSys.sfx('checkpoint');
  toast('🚩 CHECKPOINT! Stage ' + G.stage);
  const newBiome = themeBiomeForStage(G.stage);
  if (newBiome !== G.biomeIdx) { G.biomeIdx = newBiome; showBiomeBanner(); }
  while (W.nextStageId < G.stage + 4) generateNextStage();
  pruneOldStages(Math.max(0, G.stage - 2));
  updateHud();
}
function doTargetedTeleport(p) {
  spawnBurst(G.x, G.y + 1.2, G.z, 0xd85aff, 22, 6);
  AudioSys.sfx('teleport');
  G.x = p.x; G.y = p.y + 0.08; G.z = p.z;
  G.vx = 0; G.vy = 0; G.vz = 0;
  G.onGround = true;
  G.groundPlat = p.plat || p;
  G.invulnTimer = Math.max(G.invulnTimer, 1.0);
  playerRoot.position.set(G.x, G.y + (player && player.userData.floatOffset ? player.userData.floatOffset : 0), G.z);
  spawnBurst(G.x, G.y + 1.2, G.z, 0xffaaff, 22, 6);
  flashPurple();
  if (p.plat || p.type) activateCheckpointPlatform(p.plat || p);
  cancelTeleportTarget();
  G.abCd = AB_CD[selected] || 5;
  updateAbilityBtn();
  toast('🟣 TELEPORT!');
}
function flashPurple() {
  let f = $('tpFlash');
  if (!f) {
    f = document.createElement('div');
    f.id = 'tpFlash';
    f.style.cssText = 'position:fixed;inset:0;z-index:21;pointer-events:none;background:radial-gradient(circle,rgba(230,180,255,.55),rgba(150,40,220,.35));opacity:0;transition:opacity .35s ease';
    document.body.appendChild(f);
  }
  f.style.transition = 'none'; f.style.opacity = '1';
  requestAnimationFrame(() => { f.style.transition = 'opacity .35s ease'; f.style.opacity = '0'; });
}
function updateTeleportTarget() {
  if (!TP.active) return;
  if (G.state !== 'playing' || !tpUser()) { cancelTeleportTarget(); return; }
  const tt = performance.now() / 1000;
  for (const r of TP.rings) {
    const p = r.userData.plat;
    if (!p) continue;
    r.position.set(p.x, p.y + 0.06, p.z);
    r.material.opacity = 0.5 + 0.25 * Math.sin(tt * 5);
  }
}

// Canvas pointer handling: in targeting mode a quick tap teleports; drags still rotate the camera.
renderer.domElement.addEventListener('pointerdown', (e) => {
  if (!TP.active || G.state !== 'playing') return;
  TP.down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
}, true);
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!TP.active || !TP.down || TP.down.id !== e.pointerId) return;
  const moved = Math.hypot(e.clientX - TP.down.x, e.clientY - TP.down.y);
  TP.down = null;
  if (moved > 14) return; // was a camera drag
  const p = pickTeleportTarget(e.clientX, e.clientY);
  if (!p) { toast('🟣 Tap a spot to teleport!'); return; }
  if (p.tooFar) { toast('🟣 Too far! Pick a closer spot (max ' + TP_RANGE + ')'); return; }
  doTargetedTeleport(p);
}, true);
renderer.domElement.addEventListener('pointermove', (e) => {
  if (!TP.active || !TP.hover || e.pointerType === 'touch') return;
  const p = pickTeleportTarget(e.clientX, e.clientY);
  if (p) {
    TP.hover.visible = true;
    TP.hover.position.set(p.x, p.y + 0.08, p.z);
    TP.hover.material.color.setHex(p.tooFar ? 0xff5555 : 0xf0c0ff);
    const sc = p.plat ? Math.max(1, Math.min(p.plat.sx, p.plat.sz) * 0.5) : 1;
    TP.hover.scale.set(sc, sc, 1);
  } else TP.hover.visible = false;
});

// Wrap ability entry points so TELEPORT opens targeting mode.
const _useAbilityOrig = useAbility;
useAbility = function () {
  if (TP.active && G.state === 'playing') { cancelTeleportTarget(); return; }
  if (G.state === 'playing' && selected === 'Enderman' && !G.explode) {
    if (G.abCd > 0) { toast(t('cooldown')); return; }
    startTeleportTarget();
    return;
  }
  return _useAbilityOrig();
};
abTeleport = function () { startTeleportTarget(); };


/* ---------------- Skeleton bow & draw/shoot animation ---------------- */
function makeBow(arm) {
  const bow = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: 0x8a5a2b });
  const woodDark = new THREE.MeshLambertMaterial({ color: 0x6b4320 });
  const grip = new THREE.Mesh(boxGeo, woodDark);
  grip.scale.set(0.07, 0.22, 0.08);
  bow.add(grip);
  for (const sgn of [-1, 1]) {
    const limb = new THREE.Mesh(boxGeo, wood);
    // limbs/tips are joined end-to-end (they used to have gaps, so from the side
    // the bow looked like broken floating pieces while the arm swung in the dance)
    limb.scale.set(0.06, 0.36, 0.07);
    limb.position.set(0, sgn * 0.25, 0.06);
    limb.rotation.x = sgn * 0.38;
    bow.add(limb);
    const tip = new THREE.Mesh(boxGeo, woodDark);
    tip.scale.set(0.055, 0.17, 0.06);
    tip.position.set(0, sgn * 0.45, 0.165);
    tip.rotation.x = sgn * 0.73;
    bow.add(tip);
  }
  const string = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: 0xeeeeee }));
  string.scale.set(0.015, 0.98, 0.015);
  string.position.set(0, 0, 0.2);
  bow.add(string);
  // arrow (visible while drawing)
  const arrow = new THREE.Group();
  const shaft = new THREE.Mesh(boxGeo, new THREE.MeshLambertMaterial({ color: 0xc8a46a }));
  shaft.scale.set(0.035, 0.035, 0.8);
  arrow.add(shaft);
  const tipA = new THREE.Mesh(boxGeo, new THREE.MeshLambertMaterial({ color: 0x9a9a9a }));
  tipA.scale.set(0.07, 0.07, 0.08);
  tipA.position.z = 0.42;
  arrow.add(tipA);
  const feather = new THREE.Mesh(boxGeo, new THREE.MeshLambertMaterial({ color: 0xf2f2f2 }));
  feather.scale.set(0.02, 0.09, 0.12);
  feather.position.z = -0.36;
  arrow.add(feather);
  arrow.visible = false;
  bow.add(arrow);
  bow.userData.arrow = arrow;
  bow.userData.string = string;
  // attach at the hand (bottom of the arm)
  bow.position.set(0, -0.66, 0.06);
  arm.add(bow);
  return bow;
}
const BowAnim = { active: false, t: 0, fired: false, pending: null };
function ensureHeroBow() {
  if (!player) return;
  const parts = player.userData.parts;
  if (selected === 'Herobrine' && parts.arms.length === 2 && !parts.extra.bow) {
    parts.extra.bow = makeBow(parts.arms[1]);
    parts.extra.bow.visible = false;
  }
}
function startBowShot() {
  ensureHeroBow();
  BowAnim.active = true; BowAnim.t = 0; BowAnim.fired = false;
  const parts = player && player.userData.parts;
  if (parts && parts.extra.bow) parts.extra.bow.visible = true;
  AudioSys.sfx('click');
}
function bowTwang() {
  if (!AudioSys.ctx || AudioSys.muted) { return; }
  const n = AudioSys.ctx.currentTime;
  AudioSys.tone(520, n, 0.12, 'triangle', 0.22, null, -260);
  AudioSys.tone(1040, n, 0.06, 'square', 0.08, null, -500);
  AudioSys.noise(n, 0.08, 0.12, 3000, 'highpass');
}
function applyBowPose(p) {
  const t = BowAnim.t;
  const DRAW = 0.25, HOLD = 0.12, LOWER = 0.35;
  let k;
  if (t < DRAW) k = t / DRAW;
  else if (t < DRAW + HOLD) k = 1;
  else k = Math.max(0, 1 - (t - DRAW - HOLD) / LOWER);
  const e = k * k * (3 - 2 * k);
  // both arms forward: classic skeleton aiming pose (right arm straight, left arm slightly inward)
  p.arms[1].rotation.x = -Math.PI / 2 * e;
  p.arms[0].rotation.x = -Math.PI / 2 * e;
  p.arms[1].rotation.z = 0;
  p.arms[0].rotation.z = 0.35 * e;
  const bow = p.extra.bow;
  if (bow) {
    // keep bow upright while the arm rotates forward
    bow.rotation.x = Math.PI / 2 * e;
    const arrow = bow.userData.arrow;
    if (arrow) {
      arrow.visible = t < DRAW + 0.02 && BowAnim.active;
      const pull = Math.min(1, t / DRAW);
      arrow.position.z = 0.05 - pull * 0.22;
    }
  }
}
function updateBowAnim(dt) {
  if (!BowAnim.active) return;
  BowAnim.t += dt;
  if (!BowAnim.fired && BowAnim.t >= 0.25) {
    BowAnim.fired = true;
    bowTwang();
    if (G.state === 'playing') shootProjectile('arrow');
  }
  if (BowAnim.t >= 0.25 + 0.12 + 0.35) {
    BowAnim.active = false;
    const parts = player && player.userData.parts;
    if (parts && parts.arms.length === 2) { parts.arms[0].rotation.z = 0; }
    if (parts && parts.extra.bow) {
      parts.extra.bow.rotation.x = 0;
      if (parts.extra.bow.userData.arrow) parts.extra.bow.userData.arrow.visible = false;
      if (selected === 'Herobrine') parts.extra.bow.visible = false;
    }
  }
}


/* ================================================================== */
/* SKIN SHOP — 4 skins for every character, bought with earned coins   */
/* ================================================================== */
const SKINS = {
  'Wither Skeleton': [
    { id: 'classic', name: 'Classic', price: 0, fx: null, badge: ['#2b2b2b', '#4a4a4a'] },
    { id: 'hacker', name: 'Hacker Neon', price: 15, fx: 'neonGreen', acc: ['visor'], badge: ['#0b1f0b', '#39ff5a'] },
    { id: 'king', name: 'Golden King', price: 30, fx: 'gold', acc: ['crown'], badge: ['#d4a017', '#ffe45c'] },
    { id: 'galaxy', name: 'Shadow Galaxy', price: 50, fx: 'cosmic', acc: ['starring', 'galaxyeyes'], badge: ['#1a0b3a', '#8a5cff'] },
    { id: 'newyear', name: 'New Year Santa', price: 0, fx: null, acc: ['santahat', 'scarf'], badge: ['#d92424', '#ffffff'] }
  ],
  'Herobrine': [
    { id: 'classic', name: 'Classic Teacher', price: 0, fx: null, badge: ['#00a8a8', '#3b2210'] },
    { id: 'professor', name: 'Suit & Tie Professor', price: 15, fx: 'suit', acc: ['glasses', 'professor'], badge: ['#222a44', '#b02a2a'] },
    { id: 'god', name: 'Golden God', price: 30, fx: 'gold', acc: ['halo'], badge: ['#e0b420', '#fff3a0'] },
    { id: 'void', name: 'Void Shadow', price: 50, fx: 'voidking', acc: ['aura', 'voidhalo', 'voideyes'], badge: ['#120a1e', '#6a2bd9'] },
    { id: 'astronaut', name: 'Mars Astronaut', price: 0, fx: 'astrosuit', acc: ['spacehelmet'], badge: ['#f2f4f8', '#d93636'] },
    { id: 'newyear', name: 'New Year Santa', price: 0, fx: null, acc: ['santahat', 'scarf'], badge: ['#d92424', '#ffffff'] }
  ],
  'Ghast': [
    { id: 'classic', name: 'Classic', price: 0, fx: null, badge: ['#ececec', '#c2c2c2'] },
    { id: 'pastel', name: 'Happy Pastel Pink', price: 15, fx: 'pink', acc: ['bow'], badge: ['#ffd1e6', '#ff8fc0'] },
    { id: 'gold', name: 'Golden Ghast', price: 30, fx: 'gold', badge: ['#e0b420', '#fff3a0'] },
    { id: 'nether', name: 'Nether King', price: 50, fx: 'netherking', acc: ['bigcrown', 'nethereyes'], badge: ['#7a1a1a', '#ff5a2a'] },
    { id: 'newyear', name: 'New Year Santa', price: 0, fx: null, acc: ['santahat', 'scarf'], badge: ['#d92424', '#ffffff'] }
  ],
  'Creeper': [
    { id: 'classic', name: 'Classic', price: 0, fx: null, badge: ['#3fae3a', '#1f6e1f'] },
    { id: 'charged', name: 'Charged Blue Glow', price: 15, fx: 'charged', acc: ['aura'], badge: ['#3a7bff', '#9fd0ff'] },
    { id: 'tuxedo', name: 'Tuxedo Creeper', price: 30, fx: 'tuxedo', acc: ['bowtie'], badge: ['#111111', '#ffffff'] },
    { id: 'diamond', name: 'Golden Diamond', price: 50, fx: 'golddiamond', acc: ['spindiamond', 'creepglow'], badge: ['#e0b420', '#5ff0ff'] },
    { id: 'astronaut', name: 'Mars Astronaut', price: 0, fx: 'astrosuit', acc: ['spacehelmet'], badge: ['#f2f4f8', '#3fae3a'] },
    { id: 'newyear', name: 'New Year Santa', price: 0, fx: null, acc: ['santahat', 'scarf'], badge: ['#d92424', '#ffffff'] }
  ],
  'Zombie Pigman': [
    { id: 'classic', name: 'Classic', price: 0, fx: null, badge: ['#e39a9a', '#5d8a4a'] },
    { id: 'samurai', name: 'Golden Samurai', price: 15, fx: 'gold', acc: ['helmet'], badge: ['#d4a017', '#8a1a1a'] },
    { id: 'party', name: 'Party Hat', price: 30, fx: 'party', acc: ['partyhat'], badge: ['#ff5ad1', '#5ad1ff'] },
    { id: 'cyber', name: 'Crimson Warlord', price: 50, fx: 'warlord', acc: ['samuraicrest', 'embers', 'piggoldeyes'], badge: ['#6e1020', '#f0c43a'] },
    { id: 'newyear', name: 'New Year Santa', price: 0, fx: null, acc: ['santahat', 'scarf'], badge: ['#d92424', '#ffffff'] }
  ],
  'Slime': [
    { id: 'classic', name: 'Classic Green', price: 0, fx: null, badge: ['#74e058', '#3f9a2e'] },
    { id: 'magma', name: 'Magma Orange', price: 15, fx: 'magma', badge: ['#ff7a1a', '#ffd23a'] },
    { id: 'ice', name: 'Ice Crystal Blue', price: 30, fx: 'ice', acc: ['crystal'], badge: ['#7fd8ff', '#d8f6ff'] },
    { id: 'rainbow', name: 'Rainbow Galaxy', price: 50, fx: 'rainbow', acc: ['stars'], badge: ['#ff5ad1', '#5cff8a'] },
    { id: 'newyear', name: 'New Year Santa', price: 0, fx: null, acc: ['santahat', 'scarf'], badge: ['#d92424', '#ffffff'] }
  ],
  'Enderman': [
    { id: 'classic', name: 'Classic', price: 0, fx: null, badge: ['#161616', '#d85aff'] },
    { id: 'invert', name: 'White Invert Ender', price: 15, fx: 'invert', badge: ['#f2f2f2', '#b45cff'] },
    { id: 'royal', name: 'Royal Purple', price: 30, fx: 'royal', acc: ['crown'], badge: ['#5a2a9a', '#ffe45c'] },
    { id: 'cyber', name: 'Cyber Neon', price: 50, fx: 'cyberender', acc: ['visor', 'endersparks'], badge: ['#101828', '#ff3ad1'] },
    { id: 'astronaut', name: 'Mars Astronaut', price: 0, fx: 'astrosuit', acc: ['spacehelmet'], badge: ['#f2f4f8', '#d85aff'] },
    { id: 'newyear', name: 'New Year Santa', price: 0, fx: null, acc: ['santahat', 'scarf'], badge: ['#d92424', '#ffffff'] }
  ],
  'Zombie': [
    { id: 'classic', name: 'Classic', price: 0, fx: null, badge: ['#4a8a4a', '#3a6aa8'] },
    { id: 'uniform', name: 'School Uniform', price: 15, fx: 'uniform', acc: ['tie'], badge: ['#ffffff', '#243a7a'] },
    { id: 'diamond', name: 'Diamond Armor', price: 30, fx: 'diamond', acc: ['armor'], badge: ['#5ff0ff', '#2aa8c8'] },
    { id: 'gold', name: 'Royal Knight', price: 50, fx: 'royalknight', acc: ['crown'], badge: ['#e0b420', '#2a4ad0'] },
    { id: 'spacehelmet', name: 'Mars Space Helmet', price: 0, fx: null, acc: ['spacehelmet'], badge: ['#bfefff', '#4a8a4a'] },
    { id: 'newyear', name: 'New Year Santa', price: 0, fx: null, acc: ['santahat', 'scarf'], badge: ['#d92424', '#ffffff'] }
  ],
  'Skeleton': [
    { id: 'classic', name: 'Classic', price: 0, fx: null, badge: ['#d6d6d6', '#8a8a8a'] },
    { id: 'stray', name: 'Stray Ice Blue', price: 15, fx: 'ice', acc: ['hood'], badge: ['#9fd0e8', '#e8f8ff'] },
    { id: 'archer', name: 'Golden Archer', price: 30, fx: 'gold', acc: ['quiver'], badge: ['#e0b420', '#8a5a2b'] },
    { id: 'cyber', name: 'Phantom Ice Archer', price: 50, fx: 'icearcher', acc: ['icecrown', 'icebow', 'iceeyes'], badge: ['#14203a', '#7fe8ff'] },
    { id: 'newyear', name: 'New Year Santa', price: 0, fx: null, acc: ['santahat', 'scarf'], badge: ['#d92424', '#ffffff'] }
  ]
};
const SkinState = {
  owned: store.get('skinOwned', {}),
  equip: store.get('skinEquip', {})
};
function skinList(char) { return SKINS[char] || SKINS['Zombie']; }
function equippedSkin(char) {
  const id = SkinState.equip[char] || 'classic';
  return skinList(char).find(s => s.id === id) || skinList(char)[0];
}
function ownsSkin(char, id) { const s = skinList(char).find(x => x.id === id); return id === 'classic' || (s && s.price === 0) || (SkinState.owned[char] || []).includes(id); }
function saveSkins() { store.set('skinOwned', SkinState.owned); store.set('skinEquip', SkinState.equip); }

function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}
function hue2rgb(p, q, t) { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; }
function hsl2rgb(h, s, l) {
  if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [hue2rgb(p, q, h + 1 / 3), hue2rgb(p, q, h), hue2rgb(p, q, h - 1 / 3)].map(v => Math.round(v * 255));
}
function transformPixel(fx, r, g, b, x, y) {
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const [h, s, l] = rgb2hsl(r, g, b);
  switch (fx) {
    case 'gold': return hsl2rgb(0.125, 0.85, Math.min(0.88, 0.18 + lum * 0.7));
    case 'ice': return hsl2rgb(0.55, 0.55, Math.min(0.95, 0.25 + lum * 0.72));
    case 'pink': return hsl2rgb(0.92, 0.7, Math.min(0.93, 0.35 + lum * 0.6));
    case 'magma': return hsl2rgb(0.06 + lum * 0.06, 0.95, Math.min(0.8, 0.2 + lum * 0.6));
    case 'shadow': return hsl2rgb(0.75, 0.45, Math.max(0.04, lum * 0.32));
    case 'nether': return hsl2rgb(0.01, 0.7, Math.min(0.7, 0.12 + lum * 0.55));
    case 'royal': return hsl2rgb(0.77, 0.6, Math.min(0.75, 0.12 + lum * 0.6));
    case 'diamond': return hsl2rgb(0.5, 0.75, Math.min(0.92, 0.3 + lum * 0.62));
    case 'charged': return hsl2rgb(0.62, 0.9, Math.min(0.85, 0.25 + lum * 0.6));
    case 'party': return hsl2rgb((h + 0.45) % 1, Math.max(0.55, s), l);
    case 'invert': return [255 - r, 255 - g, 255 - b];
    case 'neonGreen': return lum < 0.35 ? [20, 20, 24] : hsl2rgb(0.33, 1.0, 0.45 + lum * 0.2);
    case 'cyber': return lum < 0.4 ? hsl2rgb(0.62, 0.5, 0.08 + lum * 0.2) : hsl2rgb(0.5, 1.0, 0.55);
    case 'galaxy': {
      const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const star = (n - Math.floor(n)) > 0.93;
      if (star) return [255, 240, 255];
      return hsl2rgb(0.72 + lum * 0.12, 0.7, Math.max(0.06, lum * 0.38));
    }
    case 'rainbow': return hsl2rgb(((x + y) / 16) % 1, 0.85, Math.min(0.75, 0.35 + lum * 0.35));
    case 'suit': return l < 0.62 && s < 0.75 && (h > 0.4 && h < 0.58) ? hsl2rgb(0.63, 0.35, Math.max(0.08, lum * 0.35)) : [r, g, b];

    case 'cosmic': {
      const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; const f = n - Math.floor(n);
      const n2 = Math.sin(x * 39.3 + y * 11.7) * 24634.6345; const f2 = n2 - Math.floor(n2);
      if (f > 0.94) return f2 > 0.5 ? [120, 255, 255] : [255, 120, 240];
      if (f > 0.88) return [255, 255, 255];
      const neb = 0.5 + 0.5 * Math.sin((x + y) * 0.9);
      return hsl2rgb(0.70 + neb * 0.08, 0.85, 0.10 + neb * 0.12 + lum * 0.06);
    }
    case 'cyberender': case 'cyberpig': {
      const pink = fx === 'cyberpig';
      const line = (x % 4 === 0) || (y % 5 === 0 && x % 4 < 2) || ((x + y) % 7 === 0);
      if (line) return ((x + y) % 2 === 0) ? [0, 240, 255] : (pink ? [255, 60, 200] : [190, 70, 255]);
      if ((x * 3 + y * 5) % 11 === 0) return pink ? [255, 60, 200] : [190, 70, 255];
      return [10 + Math.round(lum * 14), 10 + Math.round(lum * 14), 16 + Math.round(lum * 18)];
    }
    case 'cyberskel': {
      const line = (y % 3 === 0) || (x % 4 === 1 && y % 3 !== 2);
      if (line) return (x % 2 === 0) ? [80, 255, 120] : [0, 240, 255];
      return [22, 24, 28];
    }
    case 'netherking': {
      const crack = ((x * 2 + y) % 5 === 0 && (x + y * 3) % 3 !== 0) || ((x + y * 2) % 6 === 0 && y % 2 === 0);
      if (crack) return (x + y) % 3 === 0 ? [255, 210, 60] : [255, 120, 20];
      return hsl2rgb(0.98, 0.55, 0.08 + lum * 0.10);
    }
    case 'golddiamond': {
      const cell = (Math.floor(x / 2) + Math.floor(y / 2)) % 3;
      if (cell === 0 && (x + y) % 2 === 0) return [90, 245, 255];
      if ((x * 7 + y * 3) % 13 === 0) return [255, 255, 255];
      return lum > 0.5 ? [255, 226, 80] : [250, 196, 30];
    }
    case 'royalgold': {
      if ((x + y) % 6 === 0 && x % 2 === 0) return [40, 220, 130];
      if ((x * 5 + y) % 9 === 0) return [120, 250, 255];
      return lum > 0.45 ? [255, 224, 70] : [246, 190, 28];
    }
    case 'voidrunes': {
      const rune = ((x % 3 === 1) && (y % 4 === 1 || y % 4 === 2)) || ((y % 5 === 2) && x % 3 === 2);
      if (rune) return (x + y) % 2 ? [190, 90, 255] : [140, 60, 240];
      return [8, 6, 14];
    }
    case 'suit': {
      // handled per body part in applySkinToCharacter (professorSuit)
      return [r, g, b];
    }
    case 'tuxedo': return lum > 0.2 ? [245, 245, 245] : [18, 18, 18];
    case 'uniform': return (h > 0.5 && h < 0.72) ? hsl2rgb(0.62, 0.55, Math.max(0.15, lum * 0.55)) : (lum > 0.45 && s < 0.5 ? [245, 245, 250] : [r, g, b]);
    default: return [r, g, b];
  }
}
const skinTexCache = new Map();
function skinTexture(tex, fx) {
  const key = tex.uuid + '|' + fx;
  if (skinTexCache.has(key)) return skinTexCache.get(key);
  const src = tex.image;
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    const i = (y * c.width + x) * 4;
    if (img.data[i + 3] < 8) continue;
    const [r, g, b] = transformPixel(fx, img.data[i], img.data[i + 1], img.data[i + 2], x, y);
    img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  skinTexCache.set(key, t);
  return t;
}
function skinMaterial(m, fx) {
  const c = m.clone();
  if (c.map) c.map = skinTexture(c.map, fx);
  else if (c.color) {
    const [r, g, b] = transformPixel(fx, c.color.r * 255, c.color.g * 255, c.color.b * 255, 0, 0);
    c.color.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
  }
  if (['charged', 'neonGreen', 'cyber', 'galaxy'].includes(fx) && c.emissive) { c.emissive = c.color.clone().multiplyScalar(0.25); }
  if (['cosmic', 'cyberender', 'cyberpig', 'cyberskel', 'netherking', 'golddiamond', 'royalgold', 'voidrunes'].includes(fx) && c.map && c.emissive) {
    c.emissiveMap = c.map;
    c.emissive = new THREE.Color(0xffffff);
    c.emissiveIntensity = 0.55;
  }
  return c;
}
function applySkinToCharacter(ch, charName, skinOverride) {
  const WSK = window.__mspWinterSkins;
  if (WSK && ((skinOverride && skinOverride.id === 'winter') || (!skinOverride && WSK.isActiveFor(charName)))) {
    WSK.apply(ch, charName);
    return;
  }
  const skin = skinOverride || equippedSkin(charName);
  ch.userData.skinId = skin.id;
  if (skin.fx === 'suit' && charName === 'Herobrine') {
    applyProfessorSuit(ch);
  } else if (skin.fx === 'astrosuit') {
    applyAstronautSuit(ch);
  } else if (skin.fx === 'warlord' || skin.fx === 'royalknight' || skin.fx === 'icearcher' || skin.fx === 'voidking') {
    applyDesignedArmor(ch, skin.fx);
  } else if (skin.fx) {
    const map = new Map();
    const conv = (m) => { if (!map.has(m)) map.set(m, skinMaterial(m, skin.fx)); return map.get(m); };
    ch.traverse(o => {
      if (!o.isMesh || !o.material) return;
      if (o.userData && o.userData.noSkin) return;
      o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
    });
  }
  if (skin.acc) addSkinAccessories(ch, skin.acc, skin);
}

/* ---- Professor suit: replace Herobrine's teal shirt with a real suit ---- */
function profTex(rows, pal, key) { return texMat(rows, pal, key); }

/* ---- Mars Astronaut Suit (canon Platabush white suit with red+blue chest stripes + dark grey boots/cuffs) ---- */
function applyAstronautSuit(ch) {
  const pal = { w: '#eef1f6', W: '#dce2ea', g: '#c5cdd8', d: '#3d4450', k: '#262b34', r: '#e03131', b: '#2b6cb0' };
  const front = texMat([
    'wWwwwwWw','WwwwwwwW','wwrrrrww','wWwwwwWw','wwbbbbww','WwwwwwwW',
    'wggggggw','WwwwwwwW','wWwwwwWw','WwwwwwwW','gWwwwwWg','dddddddd'
  ], pal, 'astro_front_v1');
  const side = texMat([
    'wWww','Wwww','wWww','Wwww','wWww','Wwww','wggw','Wwww','wWww','Wwww','gWwg','dddd'
  ], pal, 'astro_side_v1');
  const arm = texMat([
    'wWww','Wwww','wWww','Wwww','wWww','Wwww','wWww','Wwww','dddd','dkkd','kkkk','kkkk'
  ], pal, 'astro_arm_v1');
  const leg = texMat([
    'wWww','Wwww','wWww','Wwww','wWww','Wwww','wWww','Wwww','dddd','dkkd','kkkk','kkkk'
  ], pal, 'astro_leg_v1');
  const parts = ch.userData.parts;
  const head = parts && parts.head;
  ch.children.forEach(o => {
    if (o.isMesh && o !== head && !(o.userData && o.userData.noSkin)) {
      o.material = [side, side, side, side, front, side];
    }
  });
  for (const a of (parts && parts.arms || [])) {
    a.traverse(o => { if (o.isMesh && !(o.userData && o.userData.noSkin)) o.material = arm; });
  }
  for (const l of (parts && parts.legs || [])) {
    l.traverse(o => { if (o.isMesh && !(o.userData && o.userData.noSkin)) o.material = leg; });
  }
}

function applyProfessorSuit(ch) {
  const jacket = { j: '#23262e', J: '#2c303a', k: '#1a1c22', w: '#f6f6f6', W: '#e4e6ea', r: '#e0202a', R: '#b0141c', s: '#c68f6a', S: '#ba825e' };
  const torsoFront = profTex([
    'jJwwwwJj',
    'jJWwwWJj',
    'jJkwwkJj',
    'jjkwwkjj',
    'JjkwwkjJ',
    'jjkwwkjj',
    'JjkwwkjJ',
    'jjkwwkjj',
    'JjkwwkjJ',
    'jjkwwkjj',
    'JjjwwjjJ',
    'jjjjjjjj'
  ], jacket, 'prof_torso_front_v2');
  const jacketPlain = profTex([
    'jJjjJjjj','jjJjjjJj','JjjjJjjj','jjjjJjjj','jJjjjjJj','jjjJjjjj',
    'JjJjjjJj','jjjjjJjj','jJjjJjjj','jjJjjjJj','JjjjjJjj','jjjjjjjj'
  ], jacket, 'prof_jacket_plain');
  const armTop = profTex([
    'jJjj','jjJj','Jjjj','jjjJ',
    'jJjj','jjJj','Jjjj','jjjJ',
    'jJjj','wWWw','sSss','ssSs'
  ], jacket, 'prof_arm_v2');
  const pants = profTex([
    'pPpp','ppPp','Pppp','pppP','pPpp','ppPp','Pppp','pppP','pPpp','ppPp','kPpk','pkkp'
  ], { p: '#1d2028', P: '#262a34', k: '#14161b' }, 'prof_pants');
  const parts = ch.userData.parts;
  const torso = ch.children.find(o => o.isMesh && Math.abs(o.position.y - 1.08) < 0.01 && Math.abs(o.scale.x - 0.54) < 0.01);
  if (torso) {
    const m = torso.material;
    torso.material = [jacketPlain, jacketPlain, jacketPlain, jacketPlain, torsoFront, jacketPlain];
  }
  for (const arm of parts.arms) {
    const mesh = arm.children.find(o => o.isMesh);
    if (mesh) mesh.material = [armTop, armTop, armTop, armTop, armTop, armTop];
  }
  for (const leg of parts.legs) {
    leg.traverse(o => { if (o.isMesh) o.material = [pants, pants, pants, pants, pants, pants]; });
  }
}

/* Designed 50-coin armor: clean faces stay original, body gets pixel armor. */
function armorMats(kind) {
  if (kind === 'warlord') {
    const pal = { r: '#6a1020', R: '#9a1830', d: '#3e0a14', g: '#f0c43a', G: '#ffe27a', k: '#2a0810' };
    const front = texMat([
      'gRrrrrRg','RrrggRrR','rRrrrrRr','rrgRRgrr','RrrrrrrR','rRrrrrRr',
      'gggggggg','rRggggRr','RrrrrrrR','rrRrrRrr','dRrrrrRd','dddddddd'
    ], pal, 'armor_warlord_front');
    const side = texMat([
      'gRrr','Rrrr','rRrr','rrRr','Rrrr','rRrr','gggg','rRgg','Rrrr','rrRr','dRrd','dddd'
    ], pal, 'armor_warlord_side');
    const arm = texMat([
      'gGgg','ggGg','RrrR','rRrr','RrrR','rRrr','RrrR','rRrr','gRrg','gggg','RrrR','dRrd'
    ], pal, 'armor_warlord_arm');
    const leg = texMat([
      'RrrR','rRrr','RrrR','gggg','rRrr','RrrR','rRrr','RrrR','dRrd','kddk','kkkk','kkkk'
    ], pal, 'armor_warlord_leg');
    return { front, side, arm, leg };
  }
  if (kind === 'royalknight') {
    const pal = { g: '#f2c42e', G: '#ffe27a', b: '#2446c8', B: '#3a62ee', d: '#16308a', k: '#1a1c28', w: '#fff4b0' };
    const front = texMat([
      'gGggggGg','GbbbbbbG','gbBbbBbg','GbbbbbbG','gbBggBbg','GbbGGbbG',
      'gggggggg','gbggggbg','GbbbbbbG','gbBbbBbg','GbbbbbbG','dddddddd'
    ], pal, 'armor_knight_front');
    const side = texMat([
      'gGgg','Gbbb','gbBb','Gbbb','gbgg','GbbG','gggg','gbgg','Gbbb','gbBb','Gbbb','dddd'
    ], pal, 'armor_knight_side');
    const arm = texMat([
      'gGgg','GbbG','gbbg','Gbbb','gbbg','Gbbb','gbbg','Gbbb','gggg','gbbg','Gbbb','dddd'
    ], pal, 'armor_knight_arm');
    const leg = texMat([
      'gbbg','GbbG','gbbg','gggg','GbbG','gbbg','GbbG','gbbg','gggg','kddk','kkkk','kkkk'
    ], pal, 'armor_knight_leg');
    return { front, side, arm, leg };
  }
  if (kind === 'icearcher') {
    const pal = { n: '#12182c', N: '#1c2744', m: '#0c1222', i: '#7fe8ff', I: '#d8fbff', c: '#3aa8d8' };
    const front = texMat([
      'nNnnnnNn','niiiinin','nNnnnnNn','ncnnnncn','nNnnnnNn','niiiinin',
      'nNnnnnNn','ncnnnncn','nNnnnnNn','niiiinin','mNnnnnNm','mmmmmmmm'
    ], pal, 'armor_ice_front');
    const side = texMat([
      'nNnn','niii','nNnn','ncnn','nNnn','niii','nNnn','ncnn','nNnn','niii','mNnm','mmmm'
    ], pal, 'armor_ice_side');
    const arm = texMat([
      'nNnn','niii','nNnn','ncnn','nNnn','niii','nNnn','ncnn','nNnn','ciic','nNnn','mmmm'
    ], pal, 'armor_ice_arm');
    const leg = texMat([
      'nNnn','ncnn','nNnn','niii','nNnn','ncnn','nNnn','niii','mNnm','mmmm','mmmm','mmmm'
    ], pal, 'armor_ice_leg');
    return { front, side, arm, leg };
  }
  const pal = { k: '#0a0810', K: '#14101c', p: '#7a2cff', P: '#c080ff', d: '#4a1490', v: '#e0b0ff' };
  const front = texMat([
    'kKkkkkKk','kppkkppk','kpkkkkpk','kkpPPpk','kKpPPpkK','kkpPPpk',
    'kppkkppk','kKkkkkKk','kpkkkkpk','kppkkppk','kKkkkkKk','kkkkkkkk'
  ].map(r => r.length === 8 ? r : r.padEnd(8, 'k')), pal, 'armor_void_front');
  const side = texMat([
    'kKkk','kppk','kpkk','kkpk','kPpk','kkpk','kppk','kKkk','kpkk','kppk','kKkk','kkkk'
  ], pal, 'armor_void_side');
  const arm = texMat([
    'kKkk','kppk','kpkk','kKkk','kpkk','kppk','kKkk','kpkk','kppk','kKkk','kpkk','kkkk'
  ], pal, 'armor_void_arm');
  const leg = texMat([
    'kKkk','kpkk','kppk','kKkk','kpkk','kppk','kKkk','kpkk','kppk','kKkk','kkkk','kkkk'
  ], pal, 'armor_void_leg');
  return { front, side, arm, leg };
}
function setBoxMats(mesh, side, front) {
  if (!mesh) return;
  mesh.material = [side, side, side, side, front, side];
}
function applyDesignedArmor(ch, kind) {
  const mats = armorMats(kind);
  const parts = ch.userData.parts;
  const head = parts.head;
  const eyes = new Set(parts.eyes || []);
  const bow = parts.extra && parts.extra.bow;
  const limbMeshes = new Set();
  for (const limb of [...(parts.arms || []), ...(parts.legs || [])]) {
    limb.traverse(o => { if (o.isMesh) limbMeshes.add(o); });
  }
  const legMeshes = new Set();
  for (const leg of (parts.legs || [])) leg.traverse(o => { if (o.isMesh) legMeshes.add(o); });
  ch.traverse(o => {
    if (!o.isMesh || !o.material) return;
    if (o === head || eyes.has(o)) return;
    if (o.userData && o.userData.noSkin) return;
    let underBow = false;
    let p = o;
    while (p) { if (p === bow) underBow = true; p = p.parent; }
    if (underBow) return;
    if (legMeshes.has(o)) setBoxMats(o, mats.leg, mats.leg);
    else if (limbMeshes.has(o)) setBoxMats(o, mats.arm, mats.arm);
    else setBoxMats(o, mats.side, mats.front);
  });
}

function headInfo(ch) {
  const h = ch.userData.parts && ch.userData.parts.head;
  if (!h) return { x: 0, y: 1.7, top: 2.0, s: 0.5, sz: 0.5, front: 0.25 };
  return { x: h.position.x, y: h.position.y, top: h.position.y + h.scale.y / 2, s: h.scale.x, sz: h.scale.z, front: h.position.z + h.scale.z / 2 };
}
function accMesh(parent, x, y, z, sx, sy, sz, color, opts) {
  const m = new THREE.Mesh(boxGeo, (opts && opts.basic) ? new THREE.MeshBasicMaterial({ color, transparent: !!opts.transparent, opacity: opts.opacity ?? 1 }) : new THREE.MeshLambertMaterial({ color, emissive: (opts && opts.emissive) || 0x000000 }));
  m.position.set(x, y, z); m.scale.set(sx, sy, sz);
  m.userData.noSkin = true;
  parent.add(m);
  return m;
}
function addSkinAccessories(ch, list, skin) {
  const H = headInfo(ch);
  const grp = new THREE.Group();
  grp.userData.noSkin = true;
  ch.add(grp);
  for (const a of list) {
    if (a === 'crown') {
      const w = Math.min(H.s * 0.8, 1.2);
      accMesh(grp, H.x, H.top + w * 0.08, 0, w, w * 0.16, w, 0xffd23a, { emissive: 0x6a4a00 });
      for (let i = 0; i < 4; i++) {
        const ang = i * Math.PI / 2;
        accMesh(grp, H.x + Math.sin(ang) * w * 0.42, H.top + w * 0.26, Math.cos(ang) * w * 0.42, w * 0.16, w * 0.24, w * 0.16, 0xffd23a, { emissive: 0x6a4a00 });
      }
      accMesh(grp, H.x, H.top + w * 0.1, w * 0.51, w * 0.14, w * 0.12, w * 0.04, 0xff2a4a, { basic: true });
    } else if (a === 'halo') {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(H.s * 0.45, H.s * 0.06, 6, 20), new THREE.MeshBasicMaterial({ color: 0xfff1a0 }));
      halo.rotation.x = Math.PI / 2;
      halo.position.set(H.x, H.top + H.s * 0.35, 0);
      halo.userData.noSkin = true;
      grp.add(halo);
    } else if (a === 'partyhat') {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(H.s * 0.38, H.s * 0.9, 8), new THREE.MeshLambertMaterial({ color: 0xff5ad1 }));
      cone.position.set(H.x, H.top + H.s * 0.45, 0);
      cone.userData.noSkin = true;
      grp.add(cone);
      const pom = new THREE.Mesh(new THREE.SphereGeometry(H.s * 0.1, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfff36a }));
      pom.position.set(H.x, H.top + H.s * 0.92, 0);
      grp.add(pom);
    } else if (a === 'santahat') {
      // Canon Platabush voxel stepped red Santa hat with white brim & hanging white pom-pom
      const bw = H.s * 1.12, bd = (H.sz || H.s) * 1.12, bh = Math.max(0.11, H.s * 0.2);
      accMesh(grp, H.x, H.top + bh * 0.45, 0, bw, bh, bd, 0xf8fbff);
      accMesh(grp, H.x + H.s * 0.03, H.top + bh + H.s * 0.14, 0, H.s * 0.92, H.s * 0.28, (H.sz || H.s) * 0.92, 0xd92424);
      accMesh(grp, H.x + H.s * 0.10, H.top + bh + H.s * 0.36, 0, H.s * 0.68, H.s * 0.24, (H.sz || H.s) * 0.68, 0xc81d25);
      accMesh(grp, H.x + H.s * 0.22, H.top + bh + H.s * 0.54, 0, H.s * 0.44, H.s * 0.20, (H.sz || H.s) * 0.44, 0xd92424);
      accMesh(grp, H.x + H.s * 0.38, H.top + bh + H.s * 0.46, 0, H.s * 0.24, H.s * 0.20, (H.sz || H.s) * 0.24, 0xb8181f);
      const ps = Math.max(0.12, H.s * 0.22);
      accMesh(grp, H.x + H.s * 0.48, H.top + bh + H.s * 0.34, 0, ps, ps, ps, 0xffffff);
    } else if (a === 'scarf') {
      const isBig = H.s > 0.95;
      const sy = isBig ? (H.y - H.s * 0.38) : (H.y - H.s * 0.54);
      const sw = isBig ? H.s * 1.04 : H.s * 0.88;
      const sd = isBig ? (H.sz || H.s) * 1.04 : (H.sz || H.s) * 0.78;
      const sh = Math.max(0.10, H.s * 0.18);
      accMesh(grp, H.x, sy, 0, sw, sh, sd, 0xd92424);
      accMesh(grp, H.x, sy, sd * 0.51, sw * 0.36, sh * 0.92, 0.04, 0xf8fbff);
      if (!isBig) {
        accMesh(grp, H.x + sw * 0.24, sy - sh * 1.5, sd * 0.46, sw * 0.22, sh * 2.2, 0.08, 0xd92424);
        accMesh(grp, H.x + sw * 0.24, sy - sh * 2.5, sd * 0.47, sw * 0.22, sh * 0.55, 0.08, 0xf8fbff);
      }
    } else if (a === 'glasses') {
      const z = H.front + 0.012;
      const ey = H.y + H.s * 0.02;
      for (const sx of [-1, 1]) {
        const cx = H.x + sx * H.s * 0.25;
        const fw = H.s * 0.36, fh = H.s * 0.26, t = H.s * 0.035;
        accMesh(grp, cx, ey + fh / 2, z, fw, t, 0.008, 0x1a1a1a);
        accMesh(grp, cx, ey - fh / 2, z, fw, t, 0.008, 0x1a1a1a);
        accMesh(grp, cx - fw / 2, ey, z, t, fh, 0.008, 0x1a1a1a);
        accMesh(grp, cx + fw / 2, ey, z, t, fh, 0.008, 0x1a1a1a);
        accMesh(grp, cx, ey, z + 0.003, fw - t * 2, fh - t * 2, 0.004, 0xdff6ff, { basic: true, transparent: true, opacity: 0.18 });
      }
      accMesh(grp, H.x, ey, z, H.s * 0.14, H.s * 0.03, 0.008, 0x1a1a1a);
    } else if (a === 'tie') {
      const torsoY = H.y - H.s * 1.05;
      accMesh(grp, 0, torsoY + 0.2, 0.15, 0.09, 0.1, 0.02, 0xb02a2a);
      accMesh(grp, 0, torsoY - 0.02, 0.15, 0.07, 0.34, 0.02, 0xb02a2a);
    } else if (a === 'bowtie') {
      const y = H.y - H.s * 0.55;
      accMesh(grp, -0.12, y, H.front * 0.55, 0.18, 0.12, 0.03, 0xd0182a);
      accMesh(grp, 0.12, y, H.front * 0.55, 0.18, 0.12, 0.03, 0xd0182a);
      accMesh(grp, 0, y, H.front * 0.55 + 0.005, 0.07, 0.08, 0.03, 0x7a0a14);
    } else if (a === 'bow') {
      accMesh(grp, H.x + H.s * 0.42, H.top - H.s * 0.05, H.s * 0.2, H.s * 0.22, H.s * 0.14, H.s * 0.1, 0xff4f9a);
      accMesh(grp, H.x + H.s * 0.42, H.top - H.s * 0.05, H.s * 0.22, H.s * 0.07, H.s * 0.07, H.s * 0.1, 0xffd1e6);
    } else if (a === 'visor') {
      accMesh(grp, H.x, H.y + H.s * 0.04, H.front + 0.014, H.s * 0.86, H.s * 0.2, 0.012, skin.badge[1] === '#39ff5a' ? 0x39ff5a : 0x00f0ff, { basic: true, transparent: true, opacity: 0.85 });

    } else if (a === 'professor') {
      // crisp white collar + bright red tie on top of the suit
      const z = 0.15;
      accMesh(grp, -0.075, 1.395, z, 0.11, 0.09, 0.025, 0xffffff, { basic: true });
      accMesh(grp, 0.075, 1.395, z, 0.11, 0.09, 0.025, 0xffffff, { basic: true });
      accMesh(grp, 0, 1.355, z + 0.004, 0.075, 0.07, 0.018, 0xff1e2d, { basic: true });
      accMesh(grp, 0, 1.15, z + 0.004, 0.065, 0.34, 0.018, 0xff1e2d, { basic: true });
    } else if (a === 'starring') {
      const ring = new THREE.Group();
      const cols = [0x7df9ff, 0xff5cf0, 0xffffff, 0xb48cff];
      for (let i = 0; i < 12; i++) {
        const ang = i / 12 * Math.PI * 2;
        const st = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: cols[i % 4] }));
        st.scale.set(0.09, 0.09, 0.09);
        st.position.set(Math.cos(ang) * H.s * 1.25, 0, Math.sin(ang) * H.s * 1.25);
        st.userData.noSkin = true;
        ring.add(st);
      }
      ring.position.set(H.x, H.top + H.s * 0.35, 0);
      ring.rotation.x = 1.05;
      ring.rotation.z = 0.18;
      ring.userData.spin = 1.2;
      ring.userData.noSkin = true;
      grp.add(ring);
    } else if (a === 'galaxyeyes' || a === 'voideyes' || a === 'nethereyes' || a === 'goldeyes') {
      const col = a === 'galaxyeyes' ? 0xd070ff : a === 'voideyes' ? 0xe8d0ff : a === 'nethereyes' ? 0xffb020 : 0xffd24a;
      for (const e of (ch.userData.parts.eyes || [])) {
        const g2 = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: col }));
        g2.scale.copy(e.scale).multiplyScalar(1.05);
        g2.position.copy(e.position); g2.position.z += 0.004;
        g2.userData.noSkin = true;
        e.parent.add(g2);
      }
    } else if (a === 'bigcrown') {
      const w = Math.min(H.s * 0.95, 1.9);
      accMesh(grp, H.x, H.top + w * 0.08, 0, w, w * 0.16, w, 0xffd23a, { emissive: 0x8a6200 });
      for (let i = 0; i < 4; i++) {
        const ang = i * Math.PI / 2 + Math.PI / 4;
        accMesh(grp, H.x + Math.sin(ang) * w * 0.42, H.top + w * 0.30, Math.cos(ang) * w * 0.42, w * 0.16, w * 0.32, w * 0.16, 0xffe066, { emissive: 0x8a6200 });
      }
      accMesh(grp, H.x, H.top + w * 0.09, w * 0.51, w * 0.16, w * 0.13, w * 0.04, 0xff1a2a, { basic: true });
    } else if (a === 'spindiamond') {
      const d = new THREE.Mesh(new THREE.OctahedronGeometry(H.s * 0.26), new THREE.MeshBasicMaterial({ color: 0x5ff6ff }));
      d.position.set(H.x, H.top + H.s * 0.45, 0);
      d.userData.spin = 2.0;
      d.userData.noSkin = true;
      grp.add(d);
    } else if (a === 'creepglow') {
      accMesh(grp, 0, 1.52, 0.29, 0.60, 0.60, 0.01, 0x5ff6ff, { basic: true, transparent: true, opacity: 0.18 });
    } else if (a === 'royalararmor') {
      accMesh(grp, -0.405, 1.40, 0, 0.30, 0.14, 0.30, 0x2ee68a, { emissive: 0x0a5a30 });
      accMesh(grp, 0.405, 1.40, 0, 0.30, 0.14, 0.30, 0x2ee68a, { emissive: 0x0a5a30 });
      accMesh(grp, 0, 1.40, 0.15, 0.50, 0.08, 0.02, 0x5ff6ff, { basic: true });
      accMesh(grp, 0, 0.80, 0.15, 0.12, 0.12, 0.02, 0x2ee68a, { basic: true });
    } else if (a === 'endersparks' || a === 'pigsparks') {
      const cols = a === 'endersparks' ? [0x00f0ff, 0xc040ff] : [0x00f0ff, 0xff3cc8];
      for (let i = 0; i < 8; i++) {
        const ang = i * Math.PI / 4;
        accMesh(grp, Math.cos(ang) * 0.75, 0.9 + (i % 3) * 0.55, Math.sin(ang) * 0.75, 0.06, 0.06, 0.06, cols[i % 2], { basic: true });
      }
    } else if (a === 'neonbow') {
      const bow = ch.userData.parts.extra && ch.userData.parts.extra.bow;
      if (bow) bow.traverse(o => { if (o.isMesh) { o.material = new THREE.MeshBasicMaterial({ color: o.material && o.material.color && o.material.color.getHex() === 0xeeeeee ? 0x00f0ff : 0x39ff5a }); o.userData.noSkin = true; } });
    } else if (a === 'aura') {
      const aura = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: skin.fx === 'charged' ? 0x5aa0ff : 0x7a2bff, transparent: true, opacity: 0.18, depthWrite: false }));
      const box = new THREE.Box3().setFromObject(ch);
      const size = box.getSize(new THREE.Vector3());
      aura.scale.set(size.x * 0.75, size.y * 0.62, size.z * 0.75);
      aura.position.y = (box.min.y + box.max.y) / 2;
      aura.userData.noSkin = true;
      grp.add(aura);

    } else if (a === 'samuraicrest') {
      accMesh(grp, H.x, H.top + 0.05, 0, H.s * 1.05, 0.10, H.sz * 1.05, 0xf0c43a, { emissive: 0x6a4a00 });
      accMesh(grp, H.x, H.top + 0.16, H.sz * 0.42, 0.16, 0.16, 0.05, 0xc01828, { basic: true });
      for (const sx of [-1, 1]) {
        accMesh(grp, H.x + sx * H.s * 0.42, H.top + 0.22, 0, 0.08, 0.28, 0.08, 0xffe27a, { emissive: 0x6a4a00 });
        accMesh(grp, H.x + sx * H.s * 0.55, H.top + 0.38, 0, 0.07, 0.16, 0.07, 0xf0c43a, { emissive: 0x6a4a00 });
      }
    } else if (a === 'piggoldeyes') {
      const z = H.front + 0.012;
      accMesh(grp, -0.185, 1.658, z, 0.13, 0.07, 0.012, 0xffd24a, { basic: true });
      accMesh(grp, 0.155, 1.658, z, 0.075, 0.07, 0.012, 0xffd24a, { basic: true });
    } else if (a === 'embers') {
      const cols = [0xffd24a, 0xff8a2a, 0xffe9a0];
      for (let i = 0; i < 7; i++) {
        const ang = i * Math.PI * 2 / 7;
        accMesh(grp, Math.cos(ang) * 0.72, 0.85 + (i % 3) * 0.42, Math.sin(ang) * 0.72, 0.055, 0.055, 0.055, cols[i % 3], { basic: true });
      }
    } else if (a === 'icecrown') {
      accMesh(grp, H.x, H.top + 0.04, 0, H.s * 0.9, 0.08, H.sz * 0.9, 0x8fe9ff, { emissive: 0x145a78 });
      for (let i = 0; i < 3; i++) {
        const d = new THREE.Mesh(new THREE.OctahedronGeometry(0.11 + (i === 1 ? 0.05 : 0)), new THREE.MeshBasicMaterial({ color: i === 1 ? 0xd8fbff : 0x7fe8ff }));
        d.position.set(H.x + (i - 1) * 0.16, H.top + 0.22 + (i === 1 ? 0.06 : 0), 0);
        d.userData.noSkin = true;
        grp.add(d);
      }
    } else if (a === 'icebow') {
      const bow = ch.userData.parts.extra && ch.userData.parts.extra.bow;
      if (bow) bow.traverse(o => { if (o.isMesh) { o.material = new THREE.MeshBasicMaterial({ color: 0x7fe8ff }); o.userData.noSkin = true; } });
    } else if (a === 'iceeyes') {
      for (const e of (ch.userData.parts.eyes || [])) {
        const g2 = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x7fe8ff }));
        g2.scale.copy(e.scale).multiplyScalar(1.02);
        g2.position.copy(e.position); g2.position.z += 0.004;
        g2.userData.noSkin = true;
        e.parent.add(g2);
      }
    } else if (a === 'voidhalo') {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(H.s * 0.48, H.s * 0.055, 6, 22), new THREE.MeshBasicMaterial({ color: 0xc070ff }));
      halo.rotation.x = Math.PI / 2.3;
      halo.position.set(H.x, H.top + H.s * 0.28, 0);
      halo.userData.noSkin = true;
      grp.add(halo);
    } else if (a === 'stars') {
      for (let i = 0; i < 6; i++) {
        const ang = i * Math.PI / 3;
        accMesh(grp, Math.cos(ang) * H.s * 1.1, H.y + Math.sin(i * 1.7) * H.s * 0.8, Math.sin(ang) * H.s * 1.1, 0.07, 0.07, 0.07, i % 2 ? 0xffffff : 0xc8a0ff, { basic: true });
      }
    } else if (a === 'diamond') {
      const d = new THREE.Mesh(new THREE.OctahedronGeometry(H.s * 0.18), new THREE.MeshBasicMaterial({ color: 0x5ff0ff }));
      d.position.set(H.x, H.top + H.s * 0.2, 0);
      d.userData.noSkin = true;
      grp.add(d);
    } else if (a === 'crystal') {
      const d = new THREE.Mesh(new THREE.OctahedronGeometry(H.s * 0.22), new THREE.MeshBasicMaterial({ color: 0xd8f6ff, transparent: true, opacity: 0.85 }));
      d.position.set(H.x, H.top + H.s * 0.18, 0);
      grp.add(d);
    } else if (a === 'helmet') {
      accMesh(grp, H.x, H.top + H.s * 0.06, 0, H.s * 1.08, H.s * 0.22, H.sz * 1.08, 0xd4a017, { emissive: 0x4a3400 });
      accMesh(grp, H.x, H.top + H.s * 0.26, 0, H.s * 0.12, H.s * 0.26, H.s * 0.5, 0x8a1a1a);
    } else if (a === 'armor') {
      accMesh(grp, -0.42, 1.2, 0, 0.3, 0.16, 0.32, 0x5ff0ff, { emissive: 0x0a4a5a });
      accMesh(grp, 0.42, 1.2, 0, 0.3, 0.16, 0.32, 0x5ff0ff, { emissive: 0x0a4a5a });
      accMesh(grp, 0, 1.05, 0, 0.58, 0.5, 0.32, 0x49d8ee, { emissive: 0x0a3a4a });
    } else if (a === 'hood') {
      accMesh(grp, H.x, H.top + 0.03, -0.02, H.s * 1.1, H.s * 0.2, H.sz * 1.12, 0x6f8fa8);
      accMesh(grp, H.x, H.y, -H.sz * 0.56, H.s * 1.1, H.s * 1.0, 0.06, 0x6f8fa8);
    } else if (a === 'quiver') {
      accMesh(grp, 0.0, 1.1, -0.2, 0.16, 0.55, 0.12, 0x8a5a2b);
      for (const dx of [-0.04, 0.04]) accMesh(grp, dx, 1.45, -0.2, 0.03, 0.22, 0.03, 0xf2f2f2);
    }
  }
  ch.userData.skinAcc = grp;
}

/* ---- shop UI ---- */
let shopChar = null;
function ensureShop() {
  if ($('skins')) return;
  const el = document.createElement('div');
  el.id = 'skins';
  el.className = 'screen overlay hidden';
  el.innerHTML = '<div class="panel panel-skins">' +
    '<div class="panel-head"><h2>🛍️ SKINS</h2><div class="shop-coins">🪙 <b id="shopCoins">0</b></div><button class="icon-btn close" id="shopClose">✕</button></div>' +
    '<div class="shop-tabs" id="shopTabs"></div>' +
    '<div class="shop-char" id="shopCharName"></div>' +
    '<div class="shop-grid" id="shopGrid"></div>' +
    '<div class="shop-msg" id="shopMsg"></div>' +
    '</div>';
  document.body.appendChild(el);
  $('shopClose').onclick = () => closeOverlay('skins');
  const tabs = $('shopTabs');
  CHARACTERS.forEach(c => {
    const b = document.createElement('button');
    b.className = 'shop-tab';
    b.textContent = c;
    b.onclick = () => { shopChar = c; renderShop(); AudioSys.sfx('click'); };
    tabs.appendChild(b);
  });
}
function openSkinShop(from) {
  ensureShop();
  shopChar = selected;
  openOverlay('skins', from);
  renderShop();
}
function shopMsg(text, bad) {
  const m = $('shopMsg');
  m.textContent = text;
  m.classList.toggle('bad', !!bad);
  clearTimeout(shopMsg.t);
  shopMsg.t = setTimeout(() => { m.textContent = ''; }, 1400);
}
function renderShop() {
  ensureShop();
  if (!shopChar) shopChar = selected;
  $('shopCoins').textContent = G.totalCoins;
  $('shopCharName').textContent = shopChar;
  [...$('shopTabs').children].forEach((b, i) => b.classList.toggle('on', CHARACTERS[i] === shopChar));
  const grid = $('shopGrid');
  grid.innerHTML = '';
  const eq = equippedSkin(shopChar).id;
  skinList(shopChar).forEach(s => {
    const card = document.createElement('div');
    card.className = 'skin-card' + (eq === s.id ? ' equipped' : '');
    const owned = ownsSkin(shopChar, s.id);
    card.innerHTML = '<div class="skin-badge" style="background:linear-gradient(135deg,' + s.badge[0] + ' 50%,' + s.badge[1] + ' 50%)"></div>' +
      '<div class="skin-name">' + s.name + '</div>' +
      '<div class="skin-price">' + (eq === s.id ? 'EQUIPPED' : owned ? 'OWNED' : '🪙 ' + s.price) + '</div>';
    const btn = document.createElement('button');
    btn.className = 'btn skin-btn';
    if (eq === s.id) { btn.textContent = '✓ EQUIPPED'; btn.disabled = true; }
    else if (owned) btn.textContent = 'EQUIP';
    else btn.textContent = 'BUY';
    btn.onclick = () => buyOrEquip(shopChar, s, btn);
    card.appendChild(btn);
    grid.appendChild(card);
  });
}
function refreshCharactersAfterSkin(char) {
  if (char === selected) {
    const keepGlasses = !!G.glasses;
    setCharacter(selected);
    if (keepGlasses && G.state !== 'menu') showGlasses(true);
  }
  if (previewCharName === char) previewCharName = null;
}
function buyOrEquip(char, s, btn) {
  AudioSys.init();
  if (ownsSkin(char, s.id)) {
    SkinState.equip[char] = s.id;
    saveSkins();
    AudioSys.sfx('click');
    refreshCharactersAfterSkin(char);
    renderShop();
    return;
  }
  if (G.totalCoins < s.price) {
    AudioSys.sfx('hit');
    btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake');
    shopMsg('Need more coins!', true);
    return;
  }
  G.totalCoins -= s.price;
  store.set('totalCoins', G.totalCoins);
  if (!SkinState.owned[char]) SkinState.owned[char] = [];
  SkinState.owned[char].push(s.id);
  SkinState.equip[char] = s.id;
  saveSkins();
  AudioSys.sfx('checkpoint');
  updateMenuStats();
  refreshCharactersAfterSkin(char);
  renderShop();
  shopMsg('🎉 ' + s.name + ' unlocked!');
}

/* Expose test hooks */

/* ================================================================== */
/* BOSS CHASE SYSTEM                                                   */
/* ================================================================== */
const BOSS_DEFS = [
  { id: 'golem',  name: 'GIANT IRON GOLEM', hp: 120, scale: 1.3,  color: 0xcfc9bf, trim: 0x6f9a45 },
  { id: 'warden', name: 'THE WARDEN',       hp: 160, scale: 1.25, color: 0x123440, trim: 0x3ff4ff },
  { id: 'dragon', name: 'ENDER DRAGON',     hp: 200, scale: 1.15, color: 0x1e1e24, trim: 0xd060ff },
  { id: 'magma',  name: 'GIANT MAGMA KING', hp: 240, scale: 1.2,  color: 0x4a1a12, trim: 0xffd23a }
];
function bossWindowForStage(stage) {
  if (stage < 10) return null;
  const k = Math.floor((stage - 10) / 20);
  const start = 10 + 20 * k;
  if (stage >= start && stage < start + 10) return { start, end: start + 10, idx: k % 4 };
  return null;
}

const Boss = {
  phase: 'none',      // none | intro | chase | carry | arena | victory | leaving
  win: null,
  def: null,
  root: null,         // outer group (position/rotation)
  model: null,        // inner model
  parts: {},
  hp: 0, maxHp: 1,
  defeated: new Set(),
  t: 0,
  x: 0, y: 0, z: 0,
  stun: 0,
  flash: 0,
  attackCd: 0,
  smashT: 0,
  promptT: 0,
  promptShown: false,
  arenaDeclined: false,
  smashed: [],
  inArena: false,
  arenaReturn: null,
  shots: [],
  fx: [],
  lava: null,
  catchT: 0,
  catching: false,
  victory: null,
  crown: null,
  hopPhase: 0,
  arenaAtkT: 0,
  arenaHaz: null,
  arenaGroup: null,
  arenaPlats: [],
  savedPos: null,
  roarDone: false,
  introLava: null,
  debugForceBonk: null,
  lastBonk: null,
  hitCount: 0
};

/* ---------- model helpers ---------- */
function bNoise(w, h, colors, seed, weights) { return noiseMat(w, h, colors, seed, weights); }
function bMoss(w, h, seed, moss) {
  const pal = ['#d9d4cb', '#cfc9bf', '#c2bcb2', '#e2ddd5', '#b5afa5'];
  const rnd = mulberry32(seed);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const wts = [4, 4, 3, 2, 2], total = 15;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = rnd() * total, i = 0;
    while (i < wts.length - 1 && r > wts[i]) { r -= wts[i]; i++; }
    g.fillStyle = pal[i]; g.fillRect(x, y, 1, 1);
  }
  const r2 = mulberry32(seed + 100);
  for (let i = 0; i < (moss || 0); i++) {
    const x = Math.floor(r2() * w), y = Math.floor(r2() * h);
    g.fillStyle = r2() < 0.5 ? '#6f9a45' : '#86b356'; g.fillRect(x, y, 1, 1);
    if (r2() < 0.5) g.fillRect(x + (r2() < 0.5 ? 1 : -1), y, 1, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshLambertMaterial({ map: tex });
}
function bMagma(w, h, seed) {
  const mp = ['#3a1410', '#4a1a12', '#2e0f0c', '#56201a'];
  const rnd = mulberry32(seed);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const wts = [4, 3, 3, 2], total = 12;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = rnd() * total, i = 0;
    while (i < wts.length - 1 && r > wts[i]) { r -= wts[i]; i++; }
    g.fillStyle = mp[i]; g.fillRect(x, y, 1, 1);
  }
  const r2 = mulberry32(seed + 7);
  for (let k = 0; k < Math.round(w * h / 9); k++) {
    let x = Math.floor(r2() * w), y = Math.floor(r2() * h); const len = 2 + Math.floor(r2() * 4);
    for (let i = 0; i < len; i++) {
      g.fillStyle = r2() < 0.35 ? '#ffd23a' : (r2() < 0.6 ? '#ff8a1a' : '#f25a10'); g.fillRect(x, y, 1, 1);
      if (r2() < 0.5) x += (r2() < 0.5 ? 1 : -1); else y += (r2() < 0.5 ? 1 : -1);
      x = (x + w) % w; y = (y + h) % h;
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshLambertMaterial({ map: tex, emissive: 0x551100, emissiveIntensity: 0.35 });
}
function bLamb(tex, extra) { return new THREE.MeshLambertMaterial(Object.assign({ map: tex }, extra || {})); }

function bossMakeGolem() {
  const g = new THREE.Group(); const P = { arms: [], legs: [] };
  const body = bMoss(18, 12, 11, 26), bodySide = bMoss(11, 12, 12, 14), bodyBack = bMoss(18, 12, 13, 20);
  const armM = bMoss(6, 30, 21, 22), legM = bMoss(6, 16, 31, 10), headSide = bMoss(8, 10, 41, 6);
  const fp = { a: '#d9d4cb', A: '#cfc9bf', K: '#3a3632', R: '#ff2a1a', N: '#bdb6ab', n: '#a9a297', d: '#8d877d', o: '#2a2420', O: '#4a3a34' };
  const faceNormal = bLamb(pixelTex(['aAaAaAaA','KAaAaAaK','KKKaaKKK','KRRKKRRK','aAaNnAaA','AaANnAaA','aAaNnAaA','AaddddAa','aAaAaAaA','AaAaAaAa'], fp));
  const faceShock = bLamb(pixelTex(['aAaAaAaA','KKAaaAaK','aAaAaAaA','aAaAaAaA','aAaNnAaA','AaANnAaA','aAooooAa','AaOooOAa','aAOooOAa','AaAooAaA'], fp));
  const l1 = tlimb(g, -0.37, 2.0, 0, 0.75, 2.0, 0.62, legM); const l2 = tlimb(g, 0.37, 2.0, 0, 0.75, 2.0, 0.62, legM);
  P.legs.push(l1, l2);
  tbox(g, 0, 2.75, 0, 2.25, 1.5, 1.38, bodySide, { front: body, back: bodyBack });
  tbox(g, 0, 3.15, 0.0, 2.35, 0.7, 1.42, bodySide, { front: body, back: bodyBack });
  tbox(g, 0, 2.02, 0, 1.5, 0.3, 1.0, bodySide, { front: body, back: bodyBack });
  const head = new THREE.Group(); head.position.set(0, 3.5, 0.1); g.add(head);
  P.headMesh = tbox(head, 0, 0.62, 0, 1.0, 1.25, 1.0, headSide, { front: faceNormal });
  P.faceNormal = faceNormal; P.faceShock = faceShock;
  tbox(head, 0, 0.42, 0.56, 0.25, 0.5, 0.18, bMoss(2, 4, 51, 0));
  const vine = mat(0x4f8a32), vineL = mat(0x6aa843);
  cube(g, -0.95, 3.52, 0.2, 0.18, 0.08, 0.9, vine); cube(g, -1.05, 3.2, 0.72, 0.1, 0.7, 0.1, vineL); cube(g, -0.8, 3.1, 0.72, 0.1, 0.45, 0.1, vine);
  cube(g, 1.0, 3.5, -0.3, 0.9, 0.08, 0.16, vineL);
  const armL = new THREE.Group(); armL.position.set(-1.5, 3.35, 0); g.add(armL);
  const armR = new THREE.Group(); armR.position.set(1.5, 3.35, 0); g.add(armR);
  [armL, armR].forEach(a => { tbox(a, 0, -1.6, 0.1, 0.66, 3.4, 0.78, armM); tbox(a, 0, -3.15, 0.12, 0.76, 0.55, 0.88, armM); a.rotation.x = -0.12; });
  armL.rotation.z = 0.06; armR.rotation.z = -0.06;
  cube(armL, 0.0, -1.2, 0.49, 0.64, 0.12, 0.04, vine); cube(armL, -0.15, -1.6, 0.49, 0.1, 0.8, 0.04, vineL);
  P.arms.push(armL, armR);
  P.armRest = [[-0.12, 0.06], [-0.12, -0.06]];
  P.head = head; P.eyeAnchor = [0, 0.74, 0.62]; P.eyeSpread = 0.24; P.eyeSize = 0.42;
  P.height = 4.8;
  g.userData.parts = P;
  return g;
}

function bossMakeWarden() {
  const g = new THREE.Group(); const P = { arms: [], legs: [] };
  const dp = ['#0f2a33', '#123440', '#0b222a', '#17404c', '#0d2d37'];
  const body = bNoise(16, 20, dp, 81, [4, 3, 3, 2, 3]);
  const limb = bNoise(8, 24, dp, 82, [4, 3, 3, 2, 3]);
  const headSide = bNoise(16, 10, dp, 83, [4, 3, 3, 2, 3]);
  const cyan = new THREE.MeshBasicMaterial({ color: 0x3ff4ff });
  const cyanDim = new THREE.MeshBasicMaterial({ color: 0x1fb8cc });
  const chestFront = bLamb(pixelTex([
    'aAaaaAaaAaaAaaaa','AaaAaaaAaaaAaAaA','aaAaaAaaaAaaaAaa','aAaaCCaaaCCaaAaa','AaaCcccCCcccCaaA',
    'aaCccCccccCccCaa','aAacCcCCCCcCcaAa','AaaCcCcCCcCccAaA','aaAaCccCCccCaaaA','aAaaaCccccCaaAaA',
    'AaaAaaaCCaaaAaAa','aaAaaaaAaaAaaaaa','aAaaAaaaAaaaAaAa','AaaAaaaAaaaAaaaA','aaAaaaAaaaAaaaAa',
    'aAaaaAaaaAaaaAaA','AaaAaaaAaaaAaAaA','aaAaaAaaaAaaaAaa','aAaaaAaaaAaaaAaa','AaaAaaaAaaaAaAaA'], { a: '#0f2a33', A: '#143a46', C: '#27d6e6', c: '#7dffff' }));
  P.legs.push(tlimb(g, -0.42, 1.6, 0, 0.62, 1.6, 0.62, limb), tlimb(g, 0.42, 1.6, 0, 0.62, 1.6, 0.62, limb));
  tbox(g, 0, 2.35, 0, 1.9, 1.55, 0.95, body, { front: chestFront });
  const head = new THREE.Group(); head.position.set(0, 3.12, 0); g.add(head);
  const headFront = bLamb(pixelTex(['aAaaaAaaAaaAaaaa','AaaAaaaAaaaAaAaA','aaAaaAaaaAaaaAaa','aAaaaAaaaAaaaAaa','AaaKKKKKKKKKKaAA','aaAKKKKKKKKKKAaa','aAaKKKKKKKKKKaAA','AaaAaaaAaaaAaAaA','aaAaaAaaaAaaaAaa','KKKKKKKKKKKKKKKK'], { a: '#0f2a33', A: '#143a46', K: '#061418' }));
  tbox(head, 0, 0.45, 0, 1.55, 0.9, 0.9, headSide, { front: headFront });
  [-1, 1].forEach(s => {
    const horn = new THREE.Group(); horn.position.set(s * 0.78, 0.75, 0); head.add(horn);
    tbox(horn, s * 0.28, 0.18, 0, 0.62, 0.55, 0.18, headSide);
    tbox(horn, s * 0.62, 0.55, 0, 0.22, 0.5, 0.18, headSide);
    cube(horn, s * 0.62, 0.86, 0, 0.24, 0.16, 0.2, cyan);
    cube(horn, s * 0.3, 0.5, 0, 0.5, 0.1, 0.2, cyanDim);
    horn.rotation.z = s * -0.25;
  });
  [-1, 1].forEach(s => {
    const a = new THREE.Group(); a.position.set(s * 1.42, 3.0, 0); g.add(a);
    tbox(a, 0, -1.1, 0.05, 0.7, 2.2, 0.75, limb);
    tbox(a, 0, -2.3, 0.08, 0.82, 0.5, 0.85, limb);
    [-0.26, 0, 0.26].forEach(cx => tbox(a, cx, -2.78, 0.22, 0.18, 0.5, 0.24, bNoise(3, 5, ['#7fd8d2', '#6cc4bf', '#93e6e0'], 84)));
    a.rotation.z = s * 0.22; a.rotation.x = -0.1;
    P.arms.push(a);
  });
  P.armRest = [[-0.1, 0.22], [-0.1, -0.22]];
  cube(g, -0.96, 2.6, 0.2, 0.03, 0.25, 0.25, cyanDim); cube(g, 0.96, 2.2, -0.1, 0.03, 0.25, 0.25, cyanDim);
  P.head = head; P.eyeAnchor = [0, 0.5, 0.47]; P.eyeSpread = 0.32; P.eyeSize = 0.4;
  P.height = 4.6;
  g.userData.parts = P;
  return g;
}

function bossMakeDragon() {
  const g = new THREE.Group(); const P = { arms: [], legs: [], wings: [] };
  const bp = ['#1a1a1e', '#222228', '#141418', '#2a2a32', '#1e1e24'];
  const body = bNoise(12, 12, bp, 91, [4, 3, 3, 2, 3]);
  const belly = bNoise(8, 8, ['#4a4458', '#554e64', '#403b4e'], 92);
  const wingMem = bNoise(16, 16, ['#2c2438', '#342a44', '#261f31', '#3a2f4c'], 93, [4, 3, 3, 2]);
  wingMem.side = THREE.DoubleSide;
  const hover = 1.3;
  tbox(g, 0, hover + 1.0, 0, 1.5, 1.3, 2.6, body, { bottom: belly });
  const neck = new THREE.Group(); neck.position.set(0, hover + 1.4, 1.2); g.add(neck);
  tbox(neck, 0, 0.35, 0.35, 0.8, 0.8, 0.9, body).rotation.x = -0.5;
  tbox(neck, 0, 0.85, 0.8, 0.72, 0.72, 0.8, body).rotation.x = -0.5;
  const head = new THREE.Group(); head.position.set(0, 1.25, 1.25); neck.add(head);
  const headFront = bLamb(pixelTex(['aaaaaaaa','aPPaaPPa','aPWaaWPa','aaaaaaaa','aaaaaaaa','aKaaaaKa','aaaaaaaa','aaaaaaaa'], { a: '#1c1c22', P: '#e070ff', W: '#ffe0ff', K: '#0a0a0c' }));
  tbox(head, 0, 0, 0, 1.05, 0.85, 1.0, body, { front: headFront });
  const snoutTop = bLamb(pixelTex(['aaaaaaaa','aKaaaaKa','aaaaaaaa','aaaaaaaa','aKaKKaKa','aaaaaaaa'], { a: '#1c1c22', K: '#0a0a0c' }));
  tbox(head, 0, -0.18, 0.85, 0.8, 0.5, 0.8, body, { top: snoutTop });
  tbox(head, 0, -0.55, 0.8, 0.76, 0.22, 0.8, body).rotation.x = 0.18;
  const tooth = mat(0xd8d0e8);
  [-0.28, -0.1, 0.1, 0.28].forEach(x => cube(head, x, -0.46, 1.2, 0.08, 0.14, 0.08, tooth));
  [-1, 1].forEach(s => {
    const h = tbox(head, s * 0.38, 0.55, -0.35, 0.2, 0.7, 0.22, mat(0x8f8a9c)); h.rotation.x = -0.6; h.rotation.z = s * -0.25;
    const h2 = tbox(head, s * 0.3, 0.35, -0.55, 0.16, 0.45, 0.18, mat(0x7d7889)); h2.rotation.x = -1.0;
  });
  const spine = mat(0x3a3446);
  for (let i = 0; i < 4; i++) cube(g, 0, hover + 1.75, -0.9 + i * 0.6, 0.16, 0.3, 0.3, spine);
  cube(neck, 0, 0.75, 0.0, 0.14, 0.28, 0.26, spine);
  const tail = new THREE.Group(); tail.position.set(0, hover + 0.9, -1.3); g.add(tail);
  const segs = [[0.9, 0.8, 0.9], [0.7, 0.62, 0.9], [0.52, 0.46, 0.9], [0.36, 0.32, 0.8]];
  let zz = 0; segs.forEach((s, i) => { tbox(tail, i * 0.25, -0.1 - i * 0.12, zz - s[2] / 2, s[0], s[1], s[2], body); zz -= s[2]; cube(tail, i * 0.25, 0.25 - i * 0.12, zz + s[2] / 2, 0.12, 0.25, 0.25, spine); });
  tail.rotation.y = -0.35;
  P.tail = tail;
  [[-0.6, 0.7], [0.6, 0.7], [-0.62, -0.8], [0.62, -0.8]].forEach(([x, z]) => {
    tbox(g, x, hover + 0.05, z, 0.42, 0.9, 0.46, body);
    tbox(g, x, hover - 0.38, z + 0.1, 0.5, 0.2, 0.66, body);
  });
  [-1, 1].forEach(s => {
    const w = new THREE.Group(); w.position.set(s * 0.7, hover + 1.55, -0.2); g.add(w);
    tbox(w, s * 1.6, 0.1, 0, 3.2, 0.22, 0.26, body).rotation.z = s * 0.12;
    tbox(w, s * 3.1, 0.25, -0.7, 0.2, 0.18, 1.6, body);
    const m1 = new THREE.Mesh(boxGeo, wingMem); m1.position.set(s * 1.7, -0.05, -0.85); m1.scale.set(3.2, 0.06, 1.7); w.add(m1);
    const m2 = new THREE.Mesh(boxGeo, wingMem); m2.position.set(s * 3.35, -0.02, -1.25); m2.scale.set(0.9, 0.06, 2.2); w.add(m2);
    [0.6, 1.6, 2.6].forEach((fx, i) => { tbox(w, s * fx, -0.02, -0.9 - i * 0.15, 0.12, 0.1, 1.9, body).rotation.y = s * (0.1 * i); });
    cube(w, s * 3.25, 0.35, 0.05, 0.2, 0.2, 0.3, mat(0x8f8a9c));
    w.rotation.z = s * 0.45; w.rotation.x = -1.05; w.rotation.y = s * -0.1;
    w.userData.side = s;
    P.wings.push(w);
  });
  const sparkCols = [0xd060ff, 0xf0a0ff, 0xa040e0];
  const rnd = mulberry32(5);
  P.sparks = [];
  for (let i = 0; i < 18; i++) {
    const s = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: sparkCols[i % 3] }));
    const a = rnd() * Math.PI * 2, r = 1.6 + rnd() * 3.0;
    s.position.set(Math.cos(a) * r, hover + 0.2 + rnd() * 3.0, Math.sin(a) * r * 0.8 - 0.3);
    const sz = 0.08 + rnd() * 0.1; s.scale.set(sz, sz, sz);
    s.userData.ph = rnd() * 6;
    g.add(s); P.sparks.push(s);
  }
  P.head = head; P.eyeAnchor = [0, 0.12, 0.52]; P.eyeSpread = 0.25; P.eyeSize = 0.36;
  P.height = 4.2;
  P.flying = true;
  g.userData.parts = P;
  return g;
}

function bossMakeMagma() {
  const g = new THREE.Group(); const P = { arms: [], legs: [] };
  const outer = bMagma(16, 16, 101), outer2 = bMagma(16, 16, 102);
  const S = 3.4;
  tbox(g, 0, S / 2, 0, S, S, S, outer2, { front: outer, back: outer });
  const faceRows = ['................','.KKKKK....KKKKK.','.KYYYYK..KYYYYK.','.KYOOYK..KYOOYK.','.KKKKKK..KKKKKK.','................','....KKKKKKKK....','...KK......KK...','................','................'];
  const faceTex = pixelTex(faceRows, { K: '#2a0804', Y: '#ffe14a', O: '#ff8a1a' });
  const fm = new THREE.Mesh(new THREE.PlaneGeometry(S * 0.8, S * 0.5), new THREE.MeshBasicMaterial({ map: faceTex, transparent: true }));
  fm.position.set(0, S * 0.62, S / 2 + 0.01); g.add(fm);
  P.faceMesh = fm;
  const brow = mat(0x2a0c08);
  const bl = cube(g, -0.62, S * 0.83, S / 2 + 0.06, 1.0, 0.22, 0.14, brow); bl.rotation.z = -0.35;
  const br = cube(g, 0.62, S * 0.83, S / 2 + 0.06, 1.0, 0.22, 0.14, brow); br.rotation.z = 0.35;
  const gold = bNoise(8, 8, ['#f6c431', '#ffd84d', '#e0aa1e', '#ffe680'], 111, [4, 3, 2, 2]);
  const crown = new THREE.Group(); crown.position.set(0, S, 0); g.add(crown);
  const cw = 2.2;
  cube(crown, 0, 0.25, 0, cw, 0.5, cw, gold);
  [[-1, 1], [1, 1], [1, -1], [-1, -1], [0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([px, pz], i) => {
    const hgt = (px === 0 || pz === 0) ? 0.75 : 1.0;
    cube(crown, px * (cw / 2 - 0.2), 0.5 + hgt / 2, pz * (cw / 2 - 0.2), 0.4, hgt, 0.4, gold);
    cube(crown, px * (cw / 2 - 0.2), 0.5 + hgt + 0.08, pz * (cw / 2 - 0.2), 0.18, 0.18, 0.18, new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff3b3b : 0x3b8bff }));
  });
  cube(crown, 0, 0.25, cw / 2 + 0.02, 0.3, 0.3, 0.06, new THREE.MeshBasicMaterial({ color: 0xff3b3b }));
  cube(crown, -0.7, 0.25, cw / 2 + 0.02, 0.22, 0.22, 0.06, new THREE.MeshBasicMaterial({ color: 0x3bff8b }));
  cube(crown, 0.7, 0.25, cw / 2 + 0.02, 0.22, 0.22, 0.06, new THREE.MeshBasicMaterial({ color: 0x3bff8b }));
  [-1, 1].forEach(s => {
    const a = new THREE.Group(); a.position.set(s * (S / 2 + 0.25), S * 0.55 + 0.45, 0); g.add(a);
    tbox(a, 0, -0.45, 0, 0.6, 0.9, 0.9, outer);
    P.arms.push(a);
  });
  P.armRest = [[0, 0], [0, 0]];
  const rnd = mulberry32(3); const ec = [0xffd23a, 0xff8a1a, 0xff5a10];
  P.sparks = [];
  for (let i = 0; i < 16; i++) {
    const e = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: ec[i % 3] }));
    const a = rnd() * Math.PI * 2, r = 2.0 + rnd() * 1.6;
    e.position.set(Math.cos(a) * r, 0.3 + rnd() * 4.2, Math.sin(a) * r * 0.8);
    const sz = 0.1 + rnd() * 0.12; e.scale.set(sz, sz, sz); e.userData.ph = rnd() * 6;
    g.add(e); P.sparks.push(e);
  }
  P.head = g; P.eyeAnchor = [0, S * 0.66, S / 2 + 0.05]; P.eyeSpread = 0.62; P.eyeSize = 0.62;
  P.height = 4.6;
  P.hop = true;
  g.userData.parts = P;
  return g;
}

function bossBuildShockEyes(P) {
  const grp = new THREE.Group();
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pupil = new THREE.MeshBasicMaterial({ color: 0xd8180f });
  const pupilD = new THREE.MeshBasicMaterial({ color: 0x3a0503 });
  const s = P.eyeSize;
  [-1, 1].forEach(sd => {
    const x = P.eyeAnchor[0] + sd * P.eyeSpread;
    const stalk = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: 0xcfc9bf }));
    stalk.position.set(x, P.eyeAnchor[1], P.eyeAnchor[2] + s * 0.3); stalk.scale.set(s * 0.24, s * 0.24, s * 0.7); grp.add(stalk);
    const e = new THREE.Mesh(boxGeo, white); e.position.set(x, P.eyeAnchor[1] + s * 0.05, P.eyeAnchor[2] + s * 1.15); e.scale.set(s * 1.35, s * 1.35, s * 1.15); grp.add(e);
    const p = new THREE.Mesh(boxGeo, pupil); p.position.set(x, P.eyeAnchor[1] + s * 0.05, P.eyeAnchor[2] + s * 1.78); p.scale.set(s * 0.62, s * 0.62, 0.04); grp.add(p);
    const p2 = new THREE.Mesh(boxGeo, pupilD); p2.position.set(x, P.eyeAnchor[1] + s * 0.05, P.eyeAnchor[2] + s * 1.82); p2.scale.set(s * 0.3, s * 0.3, 0.04); grp.add(p2);
  });
  grp.visible = false;
  P.head.add(grp);
  P.shockEyes = grp;
}

function bossCreateModel(def) {
  let m;
  if (def.id === 'golem') m = bossMakeGolem();
  else if (def.id === 'warden') m = bossMakeWarden();
  else if (def.id === 'dragon') m = bossMakeDragon();
  else m = bossMakeMagma();
  bossBuildShockEyes(m.userData.parts);
  m.traverse(o => { if (o.isMesh) { o.castShadow = false; } });
  const root = new THREE.Group();
  root.add(m);
  m.scale.setScalar(def.scale);
  return root;
}


/* ---------- UI ---------- */
function bossEnsureUI() {
  if ($('bossHud')) return;
  const hud = document.createElement('div');
  hud.id = 'bossHud'; hud.className = 'hidden';
  hud.innerHTML = '<div class="boss-name" id="bossName">BOSS</div><div class="boss-bar"><div class="boss-fill" id="bossFill"></div><span class="boss-hp" id="bossHpText"></span></div><div class="boss-hearts" id="bossHearts"></div>';
  document.body.appendChild(hud);
  const ban = document.createElement('div');
  ban.id = 'bossBanner'; ban.className = 'hidden';
  document.body.appendChild(ban);
  const pr = document.createElement('div');
  pr.id = 'arenaPrompt'; pr.className = 'hidden';
  pr.innerHTML = '<div class="ap-title">FIGHT ME IN THE ARENA?</div><div class="ap-btns"><button id="arenaYes">YES</button><button id="arenaNo">NO</button></div>';
  document.body.appendChild(pr);
  const acts = document.createElement('div');
  acts.id = 'bossActions'; acts.className = 'hidden';
  document.body.appendChild(acts);
  const dl = document.createElement('div');
  dl.id = 'dmgLayer';
  document.body.appendChild(dl);
  const yes = $('arenaYes'), no = $('arenaNo');
  const tap = (el, fn) => { el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); }); el.addEventListener('click', (e) => { e.stopPropagation(); }); };
  tap(yes, () => bossArenaYes());
  tap(no, () => bossArenaNo());
}
let bossBannerTimer = null;
function bossBanner(text, cls, ms) {
  bossEnsureUI();
  const b = $('bossBanner');
  b.textContent = text;
  b.className = cls || '';
  b.classList.remove('hidden');
  clearTimeout(bossBannerTimer);
  bossBannerTimer = setTimeout(() => b.classList.add('hidden'), ms || 2600);
}

/* ---------- sounds ---------- */
function bossSfx(kind) {
  if (!AudioSys.ctx || AudioSys.muted) return;
  const n = AudioSys.ctx.currentTime;
  if (kind === 'roar') {
    AudioSys.tone(90, n, 1.3, 'sawtooth', 0.32, null, -40);
    AudioSys.tone(135, n + 0.05, 1.2, 'square', 0.16, null, -60);
    AudioSys.tone(60, n + 0.1, 1.4, 'sawtooth', 0.3, null, -20);
    AudioSys.noise(n, 1.2, 0.35, 500);
  } else if (kind === 'hit') {
    AudioSys.tone(240, n, 0.12, 'square', 0.18, null, -120);
    AudioSys.noise(n, 0.12, 0.25, 1400);
  } else if (kind === 'victory') {
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => AudioSys.tone(f, n + i * 0.13, 0.3, 'triangle', 0.22));
    [262, 330, 392].forEach((f) => AudioSys.tone(f, n, 0.9, 'square', 0.08));
  } else if (kind === 'chime') {
    [1568, 2093, 2637].forEach((f, i) => AudioSys.tone(f, n + i * 0.07, 0.35, 'sine', 0.16));
  } else if (kind === 'bonk') {
    AudioSys.tone(180, n, 0.18, 'square', 0.25, null, -90);
    AudioSys.noise(n, 0.1, 0.3, 700);
  } else if (kind === 'stomp') {
    AudioSys.tone(70, n, 0.25, 'sine', 0.35, null, -30);
    AudioSys.noise(n, 0.2, 0.3, 300);
  } else if (kind === 'hurt') {
    AudioSys.tone(330, n, 0.2, 'square', 0.2, null, -200);
  } else if (kind === 'glitch') {
    for (let i = 0; i < 8; i++) AudioSys.tone(200 + Math.random() * 1800, n + i * 0.06, 0.06, 'square', 0.12);
  } else if (kind === 'shoot') {
    AudioSys.tone(1200, n, 0.08, 'square', 0.12, null, -700);
  } else if (kind === 'shock') {
    [880, 1175, 1568].forEach((f, i) => AudioSys.tone(f, n + i * 0.08, 0.18, 'triangle', 0.2));
  }
}

/* ---------- player hearts ---------- */
function bossPlayerMaxHp() {
  if (selected === 'Wither Skeleton') return 3;
  if (selected === 'Herobrine') return 5;
  return 1;
}
function bossResetPlayerHp() {
  Boss.phpMax = bossPlayerMaxHp();
  Boss.php = Boss.phpMax;
  bossUpdateHud();
}
function bossActiveFight() {
  return Boss.phase === 'chase' || Boss.phase === 'arena' || Boss.phase === 'intro' || Boss.phase === 'carry';
}

function bossUpdateHud() {
  bossEnsureUI();
  const hud = $('bossHud');
  const showIt = Boss.root && (Boss.phase === 'chase' || Boss.phase === 'arena' || Boss.phase === 'intro' || Boss.phase === 'carry') && (G.state === 'playing' || G.state === 'paused');
  hud.classList.toggle('hidden', !showIt);
  if (!showIt) return;
  $('bossName').textContent = Boss.def.name + (Boss.stun > 0 ? '  😵 STUNNED' : '');
  const frac = Math.max(0, Boss.hp / Boss.maxHp);
  $('bossFill').style.width = (frac * 100) + '%';
  $('bossHpText').textContent = Math.max(0, Math.ceil(Boss.hp)) + ' / ' + Boss.maxHp;
  const hearts = $('bossHearts');
  if (Boss.phpMax > 1) {
    let s = '';
    for (let i = 0; i < Boss.phpMax; i++) s += i < Boss.php ? '❤️' : '🖤';
    hearts.textContent = s;
    hearts.style.display = '';
  } else hearts.style.display = 'none';
}

/* ---------- damage numbers ---------- */
const _bpv = new THREE.Vector3();
function bossDamageNumber(x, y, z, text, color) {
  bossEnsureUI();
  const el = document.createElement('div');
  el.className = 'dmg-num';
  el.textContent = text;
  el.style.color = color || '#fff36a';
  $('dmgLayer').appendChild(el);
  Boss.fx.push({ el, x, y, z, t: 0, life: 1.0, dom: true });
}
function bossUpdateFx(dt) {
  for (let i = Boss.fx.length - 1; i >= 0; i--) {
    const f = Boss.fx[i];
    f.t += dt;
    if (f.t >= f.life) {
      if (f.dom) f.el.remove(); else { scene.remove(f.mesh); }
      Boss.fx.splice(i, 1); continue;
    }
    if (f.dom) {
      _bpv.set(f.x, f.y + f.t * 2.2, f.z).project(camera);
      const sx = (_bpv.x * 0.5 + 0.5) * window.innerWidth;
      const sy = (-_bpv.y * 0.5 + 0.5) * window.innerHeight;
      f.el.style.transform = 'translate(-50%,-50%) translate(' + sx + 'px,' + sy + 'px) scale(' + (1 + Math.sin(Math.min(1, f.t * 6) * Math.PI) * 0.4) + ')';
      f.el.style.opacity = String(1 - Math.max(0, f.t - 0.6) / 0.4);
      f.el.style.display = _bpv.z > 1 ? 'none' : '';
    } else if (f.update) f.update(f, dt);
  }
}

/* ---------- spawn / despawn ---------- */
function bossRemoveModel() {
  if (Boss.root) { scene.remove(Boss.root); Boss.root = null; Boss.model = null; }
  if (Boss.introLava) { scene.remove(Boss.introLava); Boss.introLava = null; }
  bossClearShots();
}
function bossClearShots() {
  Boss.shots.forEach(s => fxGroup.remove(s.mesh));
  Boss.shots = [];
}
function bossRestoreBlocks() {
  Boss.smashed.forEach(p => { p.smashed = false; if (p.mesh) p.mesh.visible = p._bossWasVisible !== false; });
  Boss.smashed = [];
}
function bossDespawn(silent) {
  bossRestoreBlocks();
  bossRemoveModel();
  Boss.phase = 'none';
  Boss.catching = false;
  Boss.stun = 0;
  bossHidePrompt();
  bossUpdateActions();
  bossUpdateHud();
  if (Boss.arenaGroup) bossRemoveArena();
  Boss.inArena = false;
}
function bossSpawn(win, intro) {
  bossDespawn(true);
  Boss.win = win;
  Boss.def = BOSS_DEFS[win.idx];
  Boss.root = bossCreateModel(Boss.def);
  Boss.model = Boss.root.children[0];
  Boss.parts = Boss.model.userData.parts;
  scene.add(Boss.root);
  Boss.maxHp = Boss.def.hp; Boss.hp = Boss.maxHp;
  Boss.stun = 0; Boss.flash = 0; Boss.smashT = 1.5; Boss.attackCd = 2.5;
  Boss.promptT = 2.5; Boss.promptShown = false;
  Boss.catching = false;
  bossResetPlayerHp();
  // place behind the player (player runs toward -Z, so behind = +Z)
  Boss.x = G.x; Boss.z = G.z + 22; Boss.y = G.y;
  Boss.root.position.set(Boss.x, Boss.y, Boss.z);
  Boss.root.rotation.y = Math.PI;
  if (intro) bossStartIntro();
  else { Boss.phase = 'chase'; bossUpdateActions(); }
  bossUpdateHud();
}

function bossStartIntro() {
  Boss.phase = 'intro';
  Boss.t = 0;
  Boss.roarDone = false;
  Boss.introFrom = { x: G.x, y: G.y, z: G.z };
  // lava pool below, behind the player
  const lava = new THREE.Mesh(boxGeo, LAVA_MAT);
  lava.scale.set(16, 0.5, 16);
  lava.position.set(G.x, G.y - 7.5, G.z + 15);
  scene.add(lava);
  Boss.introLava = lava;
  Boss.y = G.y - 15;
  G.vx = 0; G.vz = 0;
  G.invulnTimer = Math.max(G.invulnTimer, 4);
  closeFlipBar();
  hide('heroPowers');
  bossBanner('BOSS INCOMING: ' + Boss.def.name + '!', 'boss-incoming', 3000);
  bossUpdateActions();
}

/* ---------- stage tracking ---------- */
function bossCheckStage() {
  if (G.state !== 'playing' && G.state !== 'wasted') return;
  if (Boss.inArena || Boss.phase === 'carry' || Boss.phase === 'victory') return;
  const win = bossWindowForStage(G.stage);
  if (!win) {
    if (Boss.phase !== 'none' && Boss.phase !== 'leaving') {
      // reached the end of the chase window -> boss disappears cleanly
      bossLeave();
    }
    return;
  }
  if (Boss.defeated.has(win.start)) {
    if (Boss.phase !== 'none') bossDespawn(true);
    return;
  }
  if (Boss.phase === 'none' || !Boss.win || Boss.win.start !== win.start) {
    const firstTime = !Boss.seenIntro || !Boss.seenIntro.has(win.start);
    if (!Boss.seenIntro) Boss.seenIntro = new Set();
    Boss.seenIntro.add(win.start);
    bossSpawn(win, firstTime && G.state === 'playing');
  }
}
function bossLeave() {
  if (Boss.root) {
    spawnBurst(Boss.x, Boss.y + 3, Boss.z, 0xffffff, 30, 8);
    toast('👋 The ' + titleCase(Boss.def.name) + ' gave up the chase!');
  }
  bossDespawn(true);
}
function titleCase(s) { return s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()); }

/* ---------- hits on boss ---------- */
function bossCenter() {
  const h = (Boss.parts && Boss.parts.height ? Boss.parts.height : 4.5) * (Boss.def ? Boss.def.scale : 1);
  return { x: Boss.x, y: Boss.y + h * 0.5, z: Boss.z, r: 2.6 * (Boss.def ? Boss.def.scale : 1) };
}
function bossHittable() {
  return Boss.root && (Boss.phase === 'chase' || Boss.phase === 'arena');
}
function bossDamage(dmg, label) {
  if (!bossHittable()) return false;
  if (window.__coopBoss && !window.__coopBoss.applying) { try { window.__coopBoss.onDamage(dmg); } catch (e) {} }
  Boss.hp -= dmg;
  Boss.flash = 0.18;
  Boss.hitCount++;
  const c = bossCenter();
  bossDamageNumber(c.x + (Math.random() - 0.5) * 2, c.y + c.r * 0.6, c.z, '-' + dmg, '#fff36a');
  spawnBurst(c.x, c.y, c.z + (Boss.phase === 'arena' ? 1.5 : -1.5), 0xfff36a, 10, 5);
  bossSfx('hit');
  bossUpdateHud();
  if (Boss.hp <= 0) bossStartVictory(false);
  return true;
}
function bossProjectileCheck(pr) {
  if (!bossHittable()) return false;
  const c = bossCenter();
  const p = pr.mesh.position;
  if (Math.hypot(p.x - c.x, p.z - c.z) < c.r + 0.6 && Math.abs(p.y - c.y) < c.r + 2.0) {
    if (pr.kind === 'fire') { spawnBurst(p.x, p.y, p.z, 0xff8800, 22, 7); AudioSys.sfx('boom'); bossDamage(25); }
    else bossDamage(20);
    return true;
  }
  return false;
}

/* ---------- boss shots (custom projectiles toward boss) ---------- */
function bossShoot(mesh, dmg, opts) {
  opts = opts || {};
  const c = bossCenter();
  const sx = G.x, sy = G.y + 1.3, sz = G.z;
  mesh.position.set(sx, sy, sz);
  fxGroup.add(mesh);
  const dx = c.x - sx, dy = c.y - sy, dz = c.z - sz;
  const d = Math.hypot(dx, dy, dz) || 1;
  const sp = opts.speed || 26;
  Boss.shots.push({ mesh, vx: dx / d * sp, vy: dy / d * sp + (opts.arc || 0), vz: dz / d * sp, dmg, life: 3.0, grav: opts.grav || 0, spin: opts.spin || 0, explode: !!opts.explode, target: true });
}
function bossUpdateShots(dt) {
  for (let i = Boss.shots.length - 1; i >= 0; i--) {
    const s = Boss.shots[i];
    s.life -= dt;
    s.vy -= s.grav * dt;
    s.mesh.position.x += s.vx * dt; s.mesh.position.y += s.vy * dt; s.mesh.position.z += s.vz * dt;
    if (s.spin) { s.mesh.rotation.x += s.spin * dt; s.mesh.rotation.y += s.spin * 0.7 * dt; }
    let hit = false;
    if (bossHittable()) {
      const c = bossCenter();
      const p = s.mesh.position;
      if (Math.hypot(p.x - c.x, p.z - c.z) < c.r + 0.5 && Math.abs(p.y - c.y) < c.r + 2.2) hit = true;
    }
    if (hit) {
      if (s.explode) { spawnBurst(s.mesh.position.x, s.mesh.position.y, s.mesh.position.z, 0xffaa22, 30, 9); AudioSys.sfx('boom'); G.shake = 0.35; }
      bossDamage(s.dmg);
    }
    if (hit || s.life <= 0) { fxGroup.remove(s.mesh); Boss.shots.splice(i, 1); }
  }
}

/* ---------- character attacks ---------- */
const bossCd = {};
function bossReady(key, cd) {
  const now = performance.now() / 1000;
  if (bossCd[key] && now - bossCd[key] < cd) { toast('⏳ Wait a moment...'); return false; }
  bossCd[key] = now;
  return true;
}
function enderBlockStyle() {
  const sk = equippedSkin('Enderman');
  if (sk === 'invert') return { color: 0xf2f2f2, glow: 0xb45cff, edge: 0xd9a0ff, name: 'WHITE' };
  if (sk === 'royal') return { color: 0x5a2a9a, glow: 0x7a3fd0, edge: 0xffe45c, name: 'ROYAL PURPLE' };
  if (sk === 'cyber') return { color: 0x101828, glow: 0xff3ad1, edge: 0x3af0ff, name: 'CYBER NEON' };
  return { color: 0x161616, glow: 0xd85aff, edge: 0xd85aff, name: 'ENDER' };
}
function makeEnderThrowBlock() {
  const st = enderBlockStyle();
  const grp = new THREE.Group();
  const m = new THREE.Mesh(boxGeo, new THREE.MeshLambertMaterial({ color: st.color, emissive: st.glow, emissiveIntensity: 0.55 }));
  m.scale.set(0.8, 0.8, 0.8);
  const edge = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: st.edge, wireframe: true }));
  edge.scale.set(0.9, 0.9, 0.9);
  grp.add(m, edge);
  grp.userData.style = st;
  return grp;
}
const EnderThrow = { active: false, t: 0, block: null, fired: false };
function bossThrowBlock() {
  if (!bossHittable() || G.state !== 'playing') return;
  if (EnderThrow.active) return;
  if (!bossReady('block', 0.9)) return;
  EnderThrow.active = true; EnderThrow.t = 0; EnderThrow.fired = false;
  AudioSys.sfx('teleport');
}
function bossUpdateEnderThrow(dt) {
  if (!EnderThrow.active) return;
  EnderThrow.t += dt;
  const parts = player && player.userData.parts;
  const t = EnderThrow.t;
  if (parts && parts.arms.length === 2) {
    const arm = parts.arms[1];
    if (t < 0.35) { const k = t / 0.35; arm.rotation.x = 1.9 * k; arm.rotation.z = -0.9 * k; }
    else if (t < 0.75) { const k = (t - 0.35) / 0.4; arm.rotation.x = 1.9 - (1.9 + Math.PI / 2) * k; arm.rotation.z = -0.9 + 0.9 * k; }
    else { arm.rotation.x *= 0.8; arm.rotation.z *= 0.8; }
  }
  if (!EnderThrow.fired && t >= 0.35) {
    EnderThrow.fired = true;
    EnderThrow.block = makeEnderThrowBlock();
    fxGroup.add(EnderThrow.block);
  }
  if (EnderThrow.block && t < 0.75) {
    // held behind the back, then swung forward
    const k = Math.max(0, (t - 0.35) / 0.4);
    const fx = Math.sin(G.facing), fz = Math.cos(G.facing);
    const back = -0.7 + k * 1.5;
    EnderThrow.block.position.set(G.x + fx * back + 0.45 * fx, G.y + 1.4 + Math.sin(k * Math.PI) * 0.6, G.z + fz * back);
    EnderThrow.block.rotation.y += dt * 6;
  }
  if (EnderThrow.block && t >= 0.75) {
    const b = EnderThrow.block; EnderThrow.block = null;
    fxGroup.remove(b);
    bossShoot(b, 25, { speed: 24, spin: 8 });
    spawnBurst(G.x, G.y + 1.4, G.z, b.userData.style.glow, 12, 5);
  }
  if (t > 1.0) {
    EnderThrow.active = false;
    if (parts && parts.arms.length === 2) { parts.arms[1].rotation.x = 0; parts.arms[1].rotation.z = 0; }
  }
}

function makeTntMesh() {
  const g = new THREE.Group();
  const side = bLamb(pixelTex(['rrrrrr','rrrrrr','wwwwww','wKwKww','wwwwww','rrrrrr','rrrrrr','rrrrrr'], { r: '#d83a2a', w: '#f2f2f2', K: '#202020' }));
  const top = mat(0xc0301f);
  const m = new THREE.Mesh(boxGeo, [side, side, top, top, side, side]);
  m.scale.set(0.8, 0.8, 0.8);
  g.add(m);
  const fuse = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: 0xfff36a }));
  fuse.scale.set(0.14, 0.14, 0.14); fuse.position.y = 0.48; g.add(fuse);
  return g;
}
function bossThrowTnt() {
  if (!bossHittable() || G.state !== 'playing') return;
  if (!bossReady('tnt', 1.4)) return;
  AudioSys.sfx('fire');
  bossShoot(makeTntMesh(), 35, { speed: 17, arc: 6, grav: 12, spin: 5, explode: true });
  toast('🧨 THROW TNT!');
}
function makeBlasterMesh(parent) {
  const g = new THREE.Group();
  cube(g, 0, 0, 0.2, 0.16, 0.2, 0.55, 0x555a66);
  cube(g, 0, 0.12, 0.42, 0.1, 0.08, 0.18, 0x888e9c);
  cube(g, 0, -0.16, 0.02, 0.14, 0.24, 0.16, 0x3a2a1a);
  cube(g, 0, 0, 0.49, 0.08, 0.08, 0.04, new THREE.MeshBasicMaterial({ color: 0x66f0ff }));
  parent.add(g);
  return g;
}
let blasterMesh = null;
function bossBlaster() {
  if (!bossHittable() || G.state !== 'playing') return;
  if (!bossReady('blaster', 0.45)) return;
  bossSfx('shoot');
  const bolt = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: 0x66f0ff }));
  bolt.scale.set(0.18, 0.18, 0.6);
  bossShoot(bolt, 18, { speed: 32 });
  const parts = player && player.userData.parts;
  if (parts && parts.arms.length === 2) {
    if (!blasterMesh || blasterMesh.parent !== parts.arms[1]) { blasterMesh = makeBlasterMesh(parts.arms[1]); blasterMesh.position.set(0, -0.62, 0.2); }
    blasterMesh.visible = true;
    parts.arms[1].rotation.x = -Math.PI / 2;
  }
}
function bossBolt(kind) {
  if (!bossHittable() || G.state !== 'playing') return;
  if (!bossReady('bolt', 0.8)) return;
  if (kind === 'lightning') {
    AudioSys.sfx('thunder');
    const c = bossCenter();
    // lightning bolt from the sky onto the boss
    const bolt = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffffff : 0xfff36a }));
      seg.scale.set(0.35, 2.2, 0.35);
      seg.position.set((i % 2 ? 0.4 : -0.4), i * 2.0, 0);
      bolt.add(seg);
    }
    bolt.position.set(c.x, c.y + 1, c.z);
    scene.add(bolt);
    Boss.fx.push({ mesh: bolt, t: 0, life: 0.35, update: (f) => { f.mesh.visible = Math.floor(f.t * 20) % 2 === 0; if (f.t + 0.06 >= f.life) scene.remove(f.mesh); } });
    bossDamage(28);
  } else {
    AudioSys.sfx('wither');
    const skull = new THREE.Group();
    const h = new THREE.Mesh(boxGeo, new THREE.MeshLambertMaterial({ color: 0x1a1a1a, emissive: 0x222222 }));
    h.scale.set(0.7, 0.7, 0.7); skull.add(h);
    cube(skull, -0.16, 0.06, 0.36, 0.16, 0.16, 0.04, new THREE.MeshBasicMaterial({ color: 0x66f0ff }));
    cube(skull, 0.16, 0.06, 0.36, 0.16, 0.16, 0.04, new THREE.MeshBasicMaterial({ color: 0x66f0ff }));
    bossShoot(skull, 26, { speed: 24, spin: 3 });
  }
}
function bossDelete() {
  if (!bossHittable() || G.state !== 'playing') return;
  bossSfx('glitch');
  const c = bossCenter();
  const cols = [0x39ff5a, 0x111111, 0xffffff, 0x33ff33];
  for (let i = 0; i < 60; i++) {
    const m = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: cols[i % 4] }));
    const s = 0.2 + Math.random() * 0.5;
    m.scale.set(s * (1 + Math.random() * 2), s * 0.5, s);
    m.position.set(c.x + (Math.random() - 0.5) * 5, c.y + (Math.random() - 0.5) * 6, c.z + (Math.random() - 0.5) * 4);
    fxGroup.add(m);
    W.particles.push({ mesh: m, vx: (Math.random() - 0.5) * 8, vy: Math.random() * 6, vz: (Math.random() - 0.5) * 8, life: 0.6 + Math.random() * 0.6 });
  }
  bossDamageNumber(c.x, c.y + 3, c.z, 'DELETED!', '#39ff5a');
  Boss.hp = 0;
  bossStartVictory(true);
}
function bossSlimeThrow() {
  if (!bossHittable() || G.state !== 'playing') return;
  if (!bossReady('slime', 0.8)) return;
  AudioSys.sfx('bounce');
  const m = new THREE.Mesh(boxGeo, new THREE.MeshLambertMaterial({ color: 0x74e058, transparent: true, opacity: 0.85 }));
  m.scale.set(0.9, 0.9, 0.9);
  bossShoot(m, 22, { speed: 20, arc: 4, grav: 8, spin: 6 });
  toast('🟢 THROW SLIME!');
}
function bossSlimeChomp() {
  if (!bossHittable() || G.state !== 'playing') return;
  if (G.sizeMode !== 1) { toast('🟢 Become BIG first! (SIZE button)'); return; }
  const c = bossCenter();
  const d = Math.hypot(G.x - c.x, G.z - c.z);
  if (d > c.r + 5.5) { toast('🟢 Get closer to the boss to CHOMP!'); return; }
  if (!bossReady('chomp', 1.2)) return;
  AudioSys.sfx('bounce');
  spawnBurst(c.x, c.y, c.z, 0x74e058, 26, 7);
  if (Boss.hp <= 50) {
    bossDamageNumber(c.x, c.y + 3, c.z, 'SWALLOWED!', '#9dff7a');
    Boss.hp = 0;
    bossStartVictory(false);
  } else bossDamage(45);
}

function bossActionList() {
  const L = [];
  if (selected === 'Creeper') L.push({ id: 'tnt', ico: '🧨', label: 'THROW TNT', key: '1', fn: bossThrowTnt });
  if (selected === 'Zombie' || selected === 'Zombie Pigman') L.push({ id: 'blaster', ico: '🔫', label: 'BLASTER', key: '1', fn: bossBlaster });
  if (selected === 'Enderman') L.push({ id: 'block', ico: '🟪', label: 'THROW BLOCK', key: '1', fn: bossThrowBlock });
  if (selected === 'Slime') {
    L.push({ id: 'chomp', ico: '😋', label: 'CHOMP', key: '1', fn: bossSlimeChomp });
    L.push({ id: 'slime', ico: '🟢', label: 'THROW SLIME', key: '2', fn: bossSlimeThrow });
  }
  if (selected === 'Herobrine') {
    L.push({ id: 'lightning', ico: '⚡', label: 'LIGHTNING', key: '1', fn: () => bossBolt('lightning') });
    L.push({ id: 'delete', ico: '❌', label: 'DELETE BOSS', key: '2', fn: bossDelete });
  }
  if (selected === 'Wither Skeleton') {
    L.push({ id: 'skull', ico: '💀', label: 'SKULL BOLT', key: '1', fn: () => bossBolt('skull') });
    L.push({ id: 'delete', ico: '❌', label: 'DELETE BOSS', key: '2', fn: bossDelete });
  }
  if (selected === 'Skeleton') L.push({ id: 'arrow', ico: '🏹', label: 'SHOOT BOSS', key: '1', fn: () => { if (G.abCd > 0) { toast(t('cooldown')); return; } useAbility(); } });
  if (selected === 'Ghast') L.push({ id: 'fire', ico: '🔥', label: 'FIREBALL', key: '1', fn: () => { if (G.abCd > 0) { toast(t('cooldown')); return; } useAbility(); } });
  return L;
}
let bossActionsSig = '';
function bossUpdateActions() {
  bossEnsureUI();
  const el = $('bossActions');
  const showIt = bossHittable() && G.state === 'playing';
  el.classList.toggle('hidden', !showIt);
  if (!showIt) { bossActionsSig = ''; if (blasterMesh) blasterMesh.visible = false; return; }
  const list = bossActionList();
  const sig = selected + '|' + list.map(a => a.id).join(',');
  if (sig === bossActionsSig) return;
  bossActionsSig = sig;
  el.innerHTML = '';
  list.forEach(a => {
    const b = document.createElement('button');
    b.className = 'boss-act' + (a.id === 'delete' ? ' boss-act-del' : '');
    b.innerHTML = '<span class="ba-ico">' + a.ico + '</span><small>' + a.label + '</small><i class="ba-key">' + a.key + '</i>';
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); AudioSys.init(); a.fn(); });
    el.appendChild(b);
  });
}
function bossKeyAction(n) {
  if (!bossHittable() || G.state !== 'playing') return false;
  const a = bossActionList().find(x => x.key === n);
  if (!a) return false;
  a.fn();
  return true;
}

/* ---------- bottle flip stun (any character) ---------- */
function bossBottleStun() {
  if (!bossHittable()) return;
  if (window.__coopBoss && !window.__coopBoss.applying) { try { window.__coopBoss.onStun(); } catch (e) {} }
  Boss.stun = 3.0;
  bossSfx('shock');
  bossBanner('OMG! BOTTLE FLIP!', 'boss-omg', 2200);
  const P = Boss.parts;
  if (P && P.shockEyes) P.shockEyes.visible = true;
  if (P && P.faceShock && P.headMesh) {
    const mats = P.headMesh.material.slice(); mats[4] = P.faceShock; P.headMesh.material = mats;
  }
  if (P && P.faceMesh) P.faceMesh.visible = false;
  bossUpdateHud();
}
function bossEndStun() {
  const P = Boss.parts;
  if (P && P.shockEyes) P.shockEyes.visible = false;
  if (P && P.faceNormal && P.headMesh) {
    const mats = P.headMesh.material.slice(); mats[4] = P.faceNormal; P.headMesh.material = mats;
  }
  if (P && P.faceMesh) P.faceMesh.visible = true;
}

/* ---------- boss hits player ---------- */
function bossHitPlayer() {
  if (G.state !== 'playing') return;
  if (G.invulnTimer > 0) return;
  if (Boss.phpMax > 1 && Boss.php > 1) {
    Boss.php--;
    G.invulnTimer = 1.8;
    bossSfx('hurt');
    // knock back away from boss
    const dx = G.x - Boss.x, dz = G.z - Boss.z;
    const d = Math.hypot(dx, dz) || 1;
    G.vx = dx / d * 14; G.vz = dz / d * 14; G.vy = Math.max(G.vy, 7);
    G.shake = 0.4;
    spawnBurst(G.x, G.y + 1, G.z, 0xff4444, 14, 5);
    bossDamageNumber(G.x, G.y + 2.6, G.z, '-1 ❤️', '#ff5a5a');
    toast('💔 Ouch! ' + Boss.php + ' / ' + Boss.phpMax + ' HP left');
    bossUpdateHud();
    return;
  }
  Boss.php = 0;
  bossUpdateHud();
  Boss.catching = true;
  Boss.catchT = 0;
  // cartoon squash before wasted
  if (player) player.scale.y = (player.userData.gameplayScale || 1) * 0.45;
  spawnBurst(G.x, G.y + 0.6, G.z, 0xffffff, 18, 6);
  AudioSys.sfx('hit');
  T.en.boss = 'Caught by the ' + titleCase(Boss.def.name) + '!';
  setTimeout(() => {
    if (player) { const sc = (player.userData.gameplayScale || 1) * sizeFactor(); player.scale.set(sc, sc, sc); }
    Boss.catching = false;
    if (Boss.inArena || Boss.phase === 'carry' || Boss.phase === 'arena') return;
    if (G.state === 'playing') triggerWasted('boss');
  }, 450);
}

/* ---------- destructible blocks ---------- */
function bossSmash() {
  if (Boss.phase !== 'chase') return;
  let best = null, bestD = 1e9;
  for (const p of W.platforms) {
    if (p.smashed || p.type === 'checkpoint' || p.bossArena) continue;
    if (p === G.groundPlat) continue;
    if (p.z < G.z + 2.5) continue; // only behind the player (forward is -Z)
    if (Math.abs(p.x - G.x) < p.sx / 2 + 0.6 && Math.abs(p.z - G.z) < p.sz / 2 + 0.6) continue;
    const d = Math.hypot(p.x - Boss.x, p.z - Boss.z);
    if (d < 7 + p.sx / 2 && d < bestD) { bestD = d; best = p; }
  }
  if (!best) return;
  best.smashed = true;
  best._bossWasVisible = best.mesh.visible;
  best.mesh.visible = false;
  Boss.smashed.push(best);
  bossSfx('stomp');
  G.shake = Math.max(G.shake, 0.2);
  let col = 0x9a9a9a;
  try { const m = best.mesh.material; const mm = Array.isArray(m) ? m[0] : m; if (mm && mm.color) col = mm.color.getHex(); } catch (e) {}
  const n = 10;
  for (let i = 0; i < n; i++) {
    const mesh = new THREE.Mesh(boxGeo, mat(col));
    const s = 0.3 + Math.random() * 0.4;
    mesh.scale.set(s, s, s);
    mesh.position.set(best.x + (Math.random() - 0.5) * best.sx, best.y - 0.3, best.z + (Math.random() - 0.5) * best.sz);
    fxGroup.add(mesh);
    W.particles.push({ mesh, vx: (Math.random() - 0.5) * 9, vy: 5 + Math.random() * 6, vz: (Math.random() - 0.5) * 9, life: 1.0 + Math.random() * 0.5 });
  }
}

/* ---------- arena prompt ---------- */
function bossShowPrompt() {
  bossEnsureUI();
  $('arenaPrompt').classList.remove('hidden');
  Boss.promptShown = true;
}
function bossHidePrompt() {
  const p = $('arenaPrompt'); if (p) p.classList.add('hidden');
}
function bossArenaNo() {
  bossHidePrompt();
  Boss.promptT = 14;
  toast('🏃 Keep running! The chase continues.');
}
function bossArenaYes() {
  if (Boss.phase !== 'chase') return;
  ARENA.y = Math.max(60, Math.round(G.cp.y) + 10);
  Boss.catching = false;
  if (player) { const sc = (player.userData.gameplayScale || 1) * sizeFactor(); player.scale.set(sc, sc, sc); }
  G.invulnTimer = Math.max(G.invulnTimer, 3.0);
  bossHidePrompt();
  Boss.phase = 'carry';
  Boss.t = 0;
  Boss.savedPos = { x: G.x, y: G.y, z: G.z, stage: G.stage, cp: Object.assign({}, G.cp) };
  G.vx = 0; G.vy = 0; G.vz = 0;
  closeFlipBar();
  bossBuildArena();
  bossSfx('roar');
  bossBanner('TO THE ARENA!', 'boss-incoming', 1800);
  bossUpdateActions();
}

/* ---------- arena ---------- */
const ARENA = { x: 600, y: 60, z: 0 };
function bossBuildArena() {
  bossRemoveArena();
  const grp = new THREE.Group();
  scene.add(grp);
  Boss.arenaGroup = grp;
  const def = Boss.def;
  const floorMat = new THREE.MeshLambertMaterial({ color: def.id === 'magma' ? 0x5a221c : def.id === 'dragon' ? 0xd9d39a : def.id === 'warden' ? 0x2e4a50 : 0x8f8f8f });
  const trimMat = new THREE.MeshLambertMaterial({ color: def.trim });
  const floor = new THREE.Mesh(boxGeo, floorMat);
  floor.position.set(ARENA.x, ARENA.y - 0.6, ARENA.z);
  floor.scale.set(34, 1.2, 34);
  grp.add(floor);
  const plat = { mesh: floor, x: ARENA.x, y: ARENA.y, z: ARENA.z, sx: 34, sy: 1.2, sz: 34, type: 'normal', stage: -1, bossArena: true,
    baseX: ARENA.x, baseY: ARENA.y, baseZ: ARENA.z, prevX: ARENA.x, prevY: ARENA.y, prevZ: ARENA.z, crumbleState: 'solid', crumbleTimer: 0, activated: true };
  W.platforms.push(plat);
  Boss.arenaPlats = [plat];
  // trim border
  [[0, 16.6, 34, 0.8], [0, -16.6, 34, 0.8], [16.6, 0, 0.8, 34], [-16.6, 0, 0.8, 34]].forEach(([dx, dz, sx, sz]) => {
    const b = new THREE.Mesh(boxGeo, trimMat); b.position.set(ARENA.x + dx, ARENA.y + 0.15, ARENA.z + dz); b.scale.set(sx, 0.3, sz); grp.add(b);
  });
  // pillars
  [[-15.5, -15.5], [15.5, -15.5], [-15.5, 15.5], [15.5, 15.5]].forEach(([dx, dz], i) => {
    const p = new THREE.Mesh(boxGeo, floorMat); p.position.set(ARENA.x + dx, ARENA.y + 3, ARENA.z + dz); p.scale.set(1.6, 6, 1.6); grp.add(p);
    const top = new THREE.Mesh(boxGeo, trimMat); top.position.set(ARENA.x + dx, ARENA.y + 6.3, ARENA.z + dz); top.scale.set(2.1, 0.6, 2.1); grp.add(top);
    const lamp = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: def.id === 'warden' ? 0x3ff4ff : def.id === 'dragon' ? 0xd060ff : 0xffb02a }));
    lamp.position.set(ARENA.x + dx, ARENA.y + 6.9, ARENA.z + dz); lamp.scale.set(0.8, 0.8, 0.8); grp.add(lamp);
  });
  // center emblem
  const em = new THREE.Mesh(boxGeo, trimMat); em.position.set(ARENA.x, ARENA.y + 0.02, ARENA.z); em.scale.set(6, 0.05, 6); em.rotation.y = Math.PI / 4; grp.add(em);
}
function bossRemoveArena() {
  if (Boss.arenaGroup) { scene.remove(Boss.arenaGroup); Boss.arenaGroup = null; }
  if (Boss.arenaPlats.length) { W.platforms = W.platforms.filter(p => !Boss.arenaPlats.includes(p)); Boss.arenaPlats = []; }
  if (Boss.arenaHaz) { scene.remove(Boss.arenaHaz.mesh); Boss.arenaHaz = null; }
}
function bossEnterArena() {
  Boss.phase = 'arena';
  Boss.inArena = true;
  Boss.t = 0;
  G.x = ARENA.x; G.y = ARENA.y + 0.05; G.z = ARENA.z + 10;
  G.vx = 0; G.vy = 0; G.vz = 0;
  G.facing = Math.PI;
  G.camYaw = 0; G.camPitch = 0.32; G.camDist = 12;
  G.onGround = true;
  G.groundPlat = Boss.arenaPlats[0] || null;
  G.invulnTimer = Math.max(G.invulnTimer, 2.5);
  Boss.catching = false;
  Boss.x = ARENA.x; Boss.z = ARENA.z - 9; Boss.y = ARENA.y;
  Boss.arenaAtkT = 3.0;
  Boss.stun = 0;
  bossResetPlayerHp();
  playerRoot.position.set(G.x, G.y, G.z);
  show('hud');
  updateTouchVisibility();
  bossUpdateActions();
  bossUpdateHud();
  toast('⚔️ Defeat the ' + titleCase(Boss.def.name) + '!');
}
function bossArenaAttack(dt) {
  // telegraphed slam: warning marker on the ground, then a shockwave ring
  Boss.arenaAtkT -= dt;
  if (!Boss.arenaHaz && Boss.arenaAtkT <= 0) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.08, 20), new THREE.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.45 }));
    m.position.set(G.x, ARENA.y + 0.06, G.z);
    scene.add(m);
    Boss.arenaHaz = { mesh: m, t: 0, x: G.x, z: G.z, struck: false };
  }
  if (Boss.arenaHaz) {
    const h = Boss.arenaHaz;
    h.t += dt;
    h.mesh.material.opacity = 0.3 + Math.sin(h.t * 18) * 0.15;
    if (h.t > 1.1 && !h.struck) {
      h.struck = true;
      h.mesh.material.color.set(0xffa020);
      bossSfx('stomp');
      G.shake = 0.35;
      spawnBurst(h.x, ARENA.y + 0.3, h.z, 0xffa020, 18, 6);
      if (Boss.stun <= 0 && Math.hypot(G.x - h.x, G.z - h.z) < 3.2 && G.y < ARENA.y + 1.6) bossHitPlayer();
    }
    if (h.t > 1.6) { scene.remove(h.mesh); Boss.arenaHaz = null; Boss.arenaAtkT = 2.4 + Math.random() * 1.2; }
  }
}

/* ---------- victory crown ---------- */
function makeVictoryCrown() {
  const g = new THREE.Group();
  const gold = bNoise(8, 8, ['#f6c431', '#ffd84d', '#e0aa1e', '#ffe680'], 111, [4, 3, 2, 2]);
  gold.emissive = new THREE.Color(0x553300); gold.emissiveIntensity = 0.35;
  cube(g, 0, 0.1, 0, 0.62, 0.2, 0.62, gold);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => cube(g, sx * 0.24, 0.3, sz * 0.24, 0.14, 0.22, 0.14, gold));
  [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([sx, sz]) => cube(g, sx * 0.27, 0.27, sz * 0.27, 0.12, 0.16, 0.12, gold));
  cube(g, 0, 0.1, 0.32, 0.1, 0.1, 0.03, new THREE.MeshBasicMaterial({ color: 0xff3b3b }));
  cube(g, 0.32, 0.1, 0, 0.03, 0.1, 0.1, new THREE.MeshBasicMaterial({ color: 0x3b8bff }));
  cube(g, -0.32, 0.1, 0, 0.03, 0.1, 0.1, new THREE.MeshBasicMaterial({ color: 0x3bff8b }));
  return g;
}
function bossStartVictory(deleted) {
  if (Boss.phase === 'victory') return;
  if (window.__coopBoss && !window.__coopBoss.applying) { try { window.__coopBoss.onWin(Boss.win && Boss.win.start, deleted); } catch (e) {} }
  const wasArena = Boss.phase === 'arena' || Boss.inArena;
  Boss.phase = 'victory';
  Boss.victory = { t: 0, arena: wasArena, deleted, bonk: false, landed: false, crown: null };
  Boss.stun = 0;
  bossEndStun();
  bossHidePrompt();
  bossClearShots();
  bossUpdateActions();
  closeFlipBar();
  G.vx = 0; G.vy = 0; G.vz = 0;
  // reward
  // co-op: if a friend beat the boss while you were not in the fight, their win is not added to your save
  if (!window.__mspRemoteVictory) {
    G.coins += 30; G.totalCoins += 30; store.set('totalCoins', G.totalCoins);
    try { store.set('bossWins', (Number(store.get('bossWins', 0)) || 0) + 1); } catch (e) {}
  }
  updateHud();
  bossSfx('victory');
  if (Boss.root) {
    const c = bossCenter();
    const cols = [0xffd83d, 0xff5ad1, 0x5cff8a, 0x5ad1ff, 0xffffff, Boss.def.trim];
    for (let i = 0; i < 70; i++) {
      const m = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: cols[i % cols.length] }));
      const s = 0.18 + Math.random() * 0.35;
      m.scale.set(s, s, s);
      m.position.set(c.x + (Math.random() - 0.5) * 4, c.y + (Math.random() - 0.5) * 4, c.z + (Math.random() - 0.5) * 4);
      fxGroup.add(m);
      W.particles.push({ mesh: m, vx: (Math.random() - 0.5) * 14, vy: 3 + Math.random() * 10, vz: (Math.random() - 0.5) * 14, life: 1.4 + Math.random() * 0.8 });
    }
  }
  bossBanner('🏆 BOSS DEFEATED! +30 COINS', 'boss-victory', 3200);
  // decide crown landing
  let bonk = false;
  if (selected !== 'Wither Skeleton') bonk = Math.random() < 0.5;
  if (Boss.debugForceBonk !== null) bonk = !!Boss.debugForceBonk && selected !== 'Wither Skeleton';
  Boss.victory.bonk = bonk;
  Boss.lastBonk = bonk;
  Boss.defeated.add(Boss.win.start);
  // pose storage
  const parts = player && player.userData.parts;
  Boss.victory.saved = [];
  if (parts) {
    parts.legs.forEach(l => Boss.victory.saved.push([l, l.rotation.x, l.position.z]));
    if (parts.head) Boss.victory.saved.push([parts.head, parts.head.rotation.x, null]);
  }
  G.facing = 0; // face +Z (camera will be in front)
  playerRoot.rotation.y = 0;
}
function bossKneelDrop() {
  // how far the body lowers so the front foot and the back knee rest on the ground
  const parts = player && player.userData.parts;
  if (!parts) return 0;
  if (parts.legs.length >= 2) {
    const L = parts.legs[0].userData.legLen || 0.72;
    return L / 2;
  }
  if (selected === 'Ghast') return 0.7;
  return 0; // slime squishes instead
}
function bossPoseKneel(k) {
  // k 0..1 — real one-knee kneel with bent knees
  const parts = player && player.userData.parts;
  if (!parts || !player) return;
  const H = Math.PI / 2;
  player.position.y = -bossKneelDrop() * k;
  if (parts.legs.length === 2) {
    const front = parts.legs[1], back = parts.legs[0];
    // front leg: thigh horizontal forward (-90°), shin straight down (knee +90°), foot flat
    front.rotation.x = -H * k;
    if (front.userData.knee) front.userData.knee.rotation.x = H * k;
    // back leg: thigh straight down, knee on the ground, shin horizontal backward (knee +90°)
    back.rotation.x = 0;
    if (back.userData.knee) back.userData.knee.rotation.x = H * k;
  } else if (parts.legs.length === 4) {
    // Creeper: front legs reach forward and bend down, back legs fold down with feet stretched back
    for (let i = 0; i < 4; i++) {
      const l = parts.legs[i];
      const knee = l.userData.knee;
      if (i < 2) { l.rotation.x = -1.15 * k; if (knee) knee.rotation.x = 1.15 * k; }
      else { l.rotation.x = 0.25 * k; if (knee) knee.rotation.x = 1.3 * k; }
    }
    player.position.y = -0.12 * k;
  }
  if (selected === 'Slime') {
    // cute squish: flatten low, then a little bounce while standing up
    const sc = (player.userData.gameplayScale || 1) * sizeFactor();
    const bounce = (k > 0 && k < 1 && Boss.victory && Boss.victory.rising) ? Math.sin(k * Math.PI) * 0.25 : 0;
    player.scale.set(sc * (1 + 0.38 * k), sc * (1 - 0.5 * k + bounce), sc * (1 + 0.38 * k));
    player.position.y = 0;
  } else if (selected === 'Ghast') {
    // dip low, tentacles curl up, look up at the crown
    parts.tentacles.forEach((t, i) => { t.rotation.x = (i % 2 ? 0.9 : -0.9) * k; t.rotation.z = (i % 3 - 1) * 0.5 * k; });
  }
  const lookUp = selected === 'Ghast' ? -0.35 : -0.45;
  if (parts.head && parts.head !== player) parts.head.rotation.x = lookUp * k;
  else player.rotation.x = (selected === 'Slime' ? -0.12 : -0.25) * k;
  if (parts.arms.length === 2) {
    // arms relaxed down / slightly forward, like a knight kneeling
    parts.arms[0].rotation.x = -0.35 * k; parts.arms[1].rotation.x = -0.35 * k;
  }
}
function bossRestorePose() {
  const v = Boss.victory;
  if (v && v.saved) v.saved.forEach(([o, rx]) => { o.rotation.x = 0; if (o.userData && o.userData.knee) o.userData.knee.rotation.x = 0; });
  if (player) { player.position.y = 0; player.rotation.x = 0; }
  const parts = player && player.userData.parts;
  if (parts && parts.head) parts.head.rotation.x = 0;
  if (parts && parts.legs) parts.legs.forEach(l => { l.rotation.x = 0; if (l.userData.knee) l.userData.knee.rotation.x = 0; });
  if (parts && parts.tentacles) parts.tentacles.forEach(t => { t.rotation.x = 0; t.rotation.z = 0; });
  if (parts && parts.arms) parts.arms.forEach(a => { a.rotation.x = selected === 'Zombie' ? -0.55 : 0; });
}
function bossUpdateVictory(dt) {
  const v = Boss.victory;
  v.t += dt;
  const tt = v.t;
  // boss shrinks away
  if (Boss.root) {
    const k = Math.max(0, 1 - tt / 0.8);
    Boss.model.scale.setScalar(Boss.def.scale * k);
    if (k <= 0) { scene.remove(Boss.root); Boss.root = null; }
  }
  // kneel down 0..0.7s, stay until 2.9, stand 2.9..3.5
  let k;
  if (tt < 0.7) k = tt / 0.7;
  else if (tt < 2.9) k = 1;
  else { k = Math.max(0, 1 - (tt - 2.9) / 0.5); v.rising = true; }
  k = k * k * (3 - 2 * k);
  bossPoseKneel(k);

  const hi = headInfo(player);
  const sc = player ? player.scale.y || 1 : 1;
  const drop = player ? player.position.y * sc : 0;
  const sq = (player && selected === 'Slime') ? player.scale.y / ((player.userData.gameplayScale || 1) * sizeFactor()) : 1;
  const topY = G.y + (hi.top + 0.02) * sc * sq + drop;
  const faceY = G.y + (hi.y) * sc * sq + drop;
  const faceZ = (hi.front + 0.12) * sc;

  // crown falls from 1.0s
  if (tt >= 1.0 && !v.crown) {
    v.crown = makeVictoryCrown();
    v.crown.scale.setScalar(Math.max(0.8, sc));
    scene.add(v.crown);
  }
  if (v.crown && !v.landed) {
    const fall = Math.min(1, (tt - 1.0) / 0.8);
    const e = fall * fall;
    if (!v.bonk) {
      v.crown.position.set(G.x, topY + 9 * (1 - e), G.z);
      v.crown.rotation.set(0, 0, 0);
      if (fall >= 1) { v.landed = true; bossSfx('chime'); spawnBurst(G.x, topY + 0.3, G.z, 0xfff3a0, 18, 4); }
    } else {
      // comically bonks onto the face first
      v.crown.position.set(G.x, faceY + 9 * (1 - e), G.z + faceZ * e);
      v.crown.rotation.x = 0.9 * e;
      if (fall >= 1) {
        v.landed = true; v.bonkT = 0;
        bossSfx('bonk');
        spawnBurst(G.x, faceY, G.z + faceZ, 0xffffff, 8, 3);
      }
    }
  } else if (v.crown && v.landed && v.bonk) {
    v.bonkT += dt;
    const bt = v.bonkT;
    if (bt < 0.35) {
      // tiny head recoil
      if (player) player.rotation.x = 0.18 * Math.sin(bt / 0.35 * Math.PI);
    } else if (bt < 0.9) {
      const q = (bt - 0.35) / 0.55;
      const eq = q * q * (3 - 2 * q);
      v.crown.position.set(G.x, faceY + (topY - faceY) * eq + Math.sin(q * Math.PI) * 0.9, G.z + faceZ * (1 - eq));
      v.crown.rotation.x = 0.9 * (1 - eq);
      if (player) player.rotation.x = 0;
    } else if (!v.popped) {
      v.popped = true; bossSfx('chime'); spawnBurst(G.x, topY + 0.3, G.z, 0xfff3a0, 14, 4);
    }
    if (bt >= 0.9) { v.crown.position.set(G.x, topY, G.z); v.crown.rotation.x = 0; }
  } else if (v.crown && v.landed) {
    v.crown.position.set(G.x, topY, G.z);
  }

  // 3/4 side camera so the kneel reads clearly
  const camWant = new THREE.Vector3(G.x + 3.3, G.y + 1.15, G.z + 1.5);
  camera.position.copy(camWant);
  camera.lookAt(G.x, G.y + 0.75, G.z);

  if (tt >= 3.5) bossFinishVictory();
}
const LS_CROWN_ON = 'msp_crown_on';
function isCrownEarned() {
  try { return store.get('victoryCrown', false) === true || !!Boss.hasCrown || !!Boss.crown; } catch (e) { return !!Boss.hasCrown; }
}
function isCrownOn() {
  try { return localStorage.getItem(LS_CROWN_ON) !== '0'; } catch (e) { return true; }
}
let crownToggleBtn = null;
function ensureCrownToggleUI() {
  if (crownToggleBtn) return;
  if (!document.getElementById('msp-crown-toggle-style')) {
    const st = document.createElement('style');
    st.id = 'msp-crown-toggle-style';
    st.textContent =
      '#pkCrownBtn{position:fixed;z-index:26;top:calc(env(safe-area-inset-top) + 84px);right:calc(env(safe-area-inset-right) + 10px);' +
      'padding:6px 10px;border-radius:12px;border:2px solid #ffd54f;background:linear-gradient(135deg,#8d5b00,#d99a00);' +
      'color:#fff;font:900 12px system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.35);touch-action:manipulation;}' +
      '#pkCrownBtn.hidden{display:none!important;}' +
      '@media(max-height:460px){#pkCrownBtn{padding:4px 8px;font-size:11px;}}';
    document.head.appendChild(st);
  }
  crownToggleBtn = document.createElement('button');
  crownToggleBtn.id = 'pkCrownBtn';
  crownToggleBtn.className = 'hidden';
  crownToggleBtn.onclick = (e) => { e.stopPropagation(); toggleCrown(); };
  document.body.appendChild(crownToggleBtn);
}
function updateCrownBtn() {
  ensureCrownToggleUI();
  const earned = isCrownEarned();
  const show = earned && G.state === 'playing';
  crownToggleBtn.classList.toggle('hidden', !show);
  if (!show) return;
  const on = isCrownOn();
  crownToggleBtn.textContent = on ? '👑 CROWN: ON' : '👑 CROWN: OFF';
  // Stack cleanly under #pkSantaBtn / #pkBossBtn / #nyScore if visible so zero overlap
  const short = window.innerHeight <= 460;
  let topPx = short ? 40 : 46;
  const ids = ['pkBossBtn', 'pkSantaBtn', 'nyScore'];
  for (const id of ids) {
    const el = document.getElementById(id);
    if (el && !el.classList.contains('hidden')) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.right > window.innerWidth - 220) {
        topPx = Math.max(topPx, Math.ceil(r.bottom + 6));
      }
    }
  }
  crownToggleBtn.style.top = topPx + 'px';
}
function setCrownOn(on) {
  try { localStorage.setItem(LS_CROWN_ON, on ? '1' : '0'); } catch (e) {}
  if (on && isCrownEarned()) {
    const c = Boss.crown || makeVictoryCrown();
    bossAttachCrown(c);
  } else {
    if (Boss.crown && Boss.crown.parent) Boss.crown.parent.remove(Boss.crown);
    Boss.hasCrown = false;
  }
  updateCrownBtn();
}
function toggleCrown() {
  if (!isCrownEarned()) return;
  const next = !isCrownOn();
  setCrownOn(next);
  toast(next ? '👑 Crown ON!' : '👑 Crown OFF');
}
function bossAttachCrown(crown) {
  if (!player) return;
  if (Boss.crown && Boss.crown !== crown && Boss.crown.parent) Boss.crown.parent.remove(Boss.crown);
  if (crown.parent) crown.parent.remove(crown);
  Boss.crown = crown;
  // remember the Victory Crown so it is kept after reload / new run (js/saves.js)
  if (!window.__mspRemoteVictory) { try { store.set('victoryCrown', true); } catch (e) {} }
  if (isCrownOn()) {
    const hi = headInfo(player);
    player.add(crown);
    crown.position.set(hi.x, hi.top + 0.02, hi.z || 0);
    crown.rotation.set(0, 0, 0);
    crown.scale.setScalar(1);
    Boss.hasCrown = true;
  } else {
    Boss.hasCrown = false;
  }
  updateCrownBtn();
}
function bossFinishVictory() {
  const v = Boss.victory;
  bossRestorePose();
  if (v && v.crown) bossAttachCrown(v.crown);
  const arena = v && v.arena;
  Boss.victory = null;
  bossRestoreBlocks();
  bossRemoveModel();
  Boss.phase = 'none';
  if (arena) {
    bossRemoveArena();
    Boss.inArena = false;
    // go to the checkpoint at the end of the window (stage = end)
    const target = Boss.win.end;
    while (W.nextStageId < target + 4) generateNextStage();
    const cp = W.platforms.find(p => p.type === 'checkpoint' && p.stage === target - 1);
    if (cp) {
      cp.activated = true; cp.mesh.material = CHECKPOINT_ON_MAT;
      if (cp.padMesh) cp.padMesh.material = mat(0x5eff7a);
      if (cp.flagMesh) cp.flagMesh.material = mat(0x38e858);
      G.cp = { x: cp.x, y: cp.y, z: cp.z };
      G.x = cp.x; G.y = cp.y + 0.3; G.z = cp.z;
    }
    G.stage = target;
    if (G.stage > G.bestStage) { G.bestStage = G.stage; store.set('bestStage', G.bestStage); }
    pruneOldStages(Math.max(0, G.stage - 2));
  }
  G.vx = 0; G.vy = 0; G.vz = 0;
  G.facing = Math.PI;
  G.invulnTimer = 1.5;
  G.camYaw = 0;
  playerRoot.position.set(G.x, G.y, G.z);
  updateHud();
  bossUpdateHud();
  toast('👑 Victory Crown! You look awesome!');
}

/* ---------- main boss frame ---------- */
function bossFrame(dt, time) {
  bossEnsureUI();
  updateCrownBtn();
  if (G.state === 'menu') {
    if (Boss.phase !== 'none' || Boss.root) { bossDespawn(true); }
    bossUpdateActions();
    return;
  }
  bossCheckStage();
  bossUpdateFx(dt);

  if (Boss.phase === 'none' || !Boss.root && Boss.phase !== 'victory') {
    bossUpdateHud(); bossUpdateActions();
    // keep crown attached after character switch (respecting crown toggle)
    if (isCrownEarned() && isCrownOn() && player && (!Boss.crown || Boss.crown.parent !== player)) bossAttachCrown(Boss.crown || makeVictoryCrown());
    return;
  }
  if (Boss.hasCrown && Boss.crown && player && Boss.crown.parent !== player) bossAttachCrown(Boss.crown);

  const paused = G.state === 'paused';
  if (G.state === 'wasted') {
    bossHidePrompt();
    bossUpdateHud(); bossUpdateActions();
    return;
  }
  if (paused) { bossUpdateHud(); return; }

  // hit flash
  if (Boss.flash > 0 && Boss.model) {
    Boss.flash -= dt;
    const on = Boss.flash > 0;
    Boss.model.traverse(o => {
      if (!o.isMesh) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      ms.forEach(m => { if (m && m.emissive) { if (on) { if (m.userData.oe === undefined) { m.userData.oe = m.emissive.getHex(); m = m; } m.emissive.setHex(0xffffff); m.emissiveIntensity = 0.8; } else if (m.userData.oe !== undefined) { m.emissive.setHex(m.userData.oe); m.emissiveIntensity = 1; } } });
    });
  }

  if (Boss.stun > 0) {
    Boss.stun -= dt;
    bossHidePrompt();
    if (Boss.stun <= 0) { Boss.stun = 0; bossEndStun(); }
  }

  bossUpdateShots(dt);
  bossUpdateEnderThrow(dt);

  if (Boss.phase === 'intro') bossUpdateIntro(dt, time);
  else if (Boss.phase === 'chase') bossUpdateChase(dt, time);
  else if (Boss.phase === 'carry') bossUpdateCarry(dt, time);
  else if (Boss.phase === 'arena') bossUpdateArena(dt, time);
  else if (Boss.phase === 'victory') bossUpdateVictory(dt);

  if (Boss.root && Boss.phase !== 'victory') bossAnimate(dt, time);
  bossUpdateHud();
  bossUpdateActions();
}

function bossFacePlayer() {
  const dx = G.x - Boss.x, dz = G.z - Boss.z;
  const want = Math.atan2(dx, dz);
  let d = want - Boss.root.rotation.y;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  Boss.root.rotation.y += d * 0.15;
}

function bossUpdateIntro(dt, time) {
  Boss.t += dt;
  const tt = Boss.t;
  const k = Math.min(1, tt / 2.0);
  const e = 1 - Math.pow(1 - k, 3);
  Boss.y = (G.y - 15) + 15 * e;
  Boss.x = G.x; Boss.z = G.z + 15;
  if (Boss.introLava && Math.random() < dt * 30) {
    const a = Math.random() * Math.PI * 2;
    spawnBurst(Boss.x + Math.cos(a) * 3, G.y - 7, Boss.z + Math.sin(a) * 3, Math.random() < 0.5 ? 0xff7a1a : 0xffd23a, 2, 4);
  }
  if (tt > 1.6 && !Boss.roarDone) { Boss.roarDone = true; bossSfx('roar'); G.shake = 0.5; }
  Boss.root.position.set(Boss.x, Boss.y + (Boss.parts.flying ? 1.5 : 0), Boss.z);
  Boss.root.rotation.y = Math.PI;
  G.invulnTimer = Math.max(G.invulnTimer, 0.5);
  // cinematic camera: in front of boss, looking at it from the side/front
  const cw = new THREE.Vector3(Boss.x + 7, G.y + 5.0 - (1 - e) * 4, Boss.z - 13);
  camera.position.lerp(cw, Math.min(1, dt * 2.5));
  camera.lookAt(Boss.x, Boss.y + 3.2 * e + 0.6, Boss.z);
  hide('hint'); hide('biomeBanner');
  if (tt >= 3.0) {
    Boss.phase = 'chase'; Boss.camSm = 0;
    if (Boss.introLava) { scene.remove(Boss.introLava); Boss.introLava = null; }
    Boss.y = G.y;
    G.invulnTimer = Math.max(G.invulnTimer, 1.5);
    toast('🏃 RUN! The ' + titleCase(Boss.def.name) + ' is chasing you!');
  }
}

function bossGroundY(x, z, fallback) {
  let best = null;
  for (const p of W.platforms) {
    if (p.smashed) continue;
    if (Math.abs(x - p.x) <= p.sx / 2 + 0.5 && Math.abs(z - p.z) <= p.sz / 2 + 0.5) {
      if (p.y <= fallback + 4 && (best === null || p.y > best)) best = p.y;
    }
  }
  return best;
}

function bossUpdateChase(dt, time) {
  const flying = !!Boss.parts.flying;
  // chase target: behind player
  const stunned = Boss.stun > 0;
  const dx = G.x - Boss.x, dz = G.z - Boss.z;
  const dist = Math.hypot(dx, dz);
  if (!stunned && !Boss.catching) {
    const sp = 4.6;
    if (dist > 0.1) {
      const step = Math.min(dist, sp * dt);
      Boss.x += dx / dist * step;
      Boss.z += dz / dist * step;
    }
  }
  // vertical: follow player's height smoothly, hovering/hopping
  let gy = bossGroundY(Boss.x, Boss.z, G.y);
  let targetY = gy !== null && gy !== undefined ? gy : G.y - 0.2;
  if (flying) targetY = G.y + 2.2 + Math.sin(time * 2.2) * 0.6;
  Boss.y += (targetY - Boss.y) * Math.min(1, dt * 3);
  let bob = 0;
  if (Boss.parts.hop && !stunned) {
    Boss.hopPhase += dt * 4.2;
    bob = Math.abs(Math.sin(Boss.hopPhase)) * 1.3;
  }
  Boss.root.position.set(Boss.x, Boss.y + bob, Boss.z);
  bossFacePlayer();

  // smash blocks behind player
  if (!stunned) {
    Boss.smashT -= dt;
    if (Boss.smashT <= 0) { Boss.smashT = 1.6; bossSmash(); }
  }

  // catch
  const c = bossCenter();
  const catchR = c.r + 0.9;
  if (!stunned && !Boss.catching && dist < catchR && Math.abs(G.y - Boss.y) < 6 && G.invulnTimer <= 0) {
    bossHitPlayer();
  }

  // bottle-flip shock: swing the camera around to the boss's face so the bulging eyes are visible
  if (stunned) {
    let fx = G.x - Boss.x, fz = G.z - Boss.z;
    let fl = Math.hypot(fx, fz);
    if (fl < 2.5) { fx = Math.sin(Boss.root.rotation.y); fz = Math.cos(Boss.root.rotation.y); fl = 1; }
    const nx = fx / fl, nz = fz / fl;
    const headY = Boss.y + (Boss.def.id === 'dragon' ? 4.5 : 6.2);
    const cw = new THREE.Vector3(Boss.x + nx * 12 + nz * 4.5, headY + 1.4, Boss.z + nz * 12 - nx * 4.5);
    camera.position.copy(cw);
    camera.lookAt(Boss.x, headY - 0.6, Boss.z);
  } else
  // chase camera: pull back behind the boss so the player SEES the giant chasing from behind
  {
    const back = Math.max(0, Boss.z - G.z);
    const dist = Math.min(30, Math.max(14, back + 9));
    const cw = new THREE.Vector3(G.x + Math.sin(G.camYaw) * dist * 0.8 + 9, Math.max(G.y, Boss.y) + 9.5, G.z + Math.cos(G.camYaw) * dist * 0.8);
    if (Math.cos(G.camYaw) > 0.2) {
      Boss.camSm = Math.min(1, (Boss.camSm || 0) + dt * 1.6);
      camera.position.lerp(cw, Boss.camSm);
      camera.lookAt(G.x * 0.6 + Boss.x * 0.4, G.y + 2.4, G.z * 0.6 + Boss.z * 0.4);
    }
  }
  hide('hint');

  // arena prompt
  const pr = $('arenaPrompt');
  if (pr && pr.classList.contains('hidden')) {
    Boss.promptT -= dt;
    if (Boss.promptT <= 0 && !Boss.catching && Boss.stun <= 0) bossShowPrompt();
  }
  if (Boss.stun > 0) bossHidePrompt();
}

function bossUpdateCarry(dt, time) {
  Boss.t += dt;
  const tt = Boss.t;
  // 0-0.8: boss moves to player; 0.8-2.4: both fly to arena
  if (tt < 0.8) {
    Boss.x += (G.x - Boss.x) * Math.min(1, dt * 5);
    Boss.z += (G.z + 3 - Boss.z) * Math.min(1, dt * 5);
    bossFacePlayer();
  } else {
    const k = Math.min(1, (tt - 0.8) / 1.6);
    const e = k * k * (3 - 2 * k);
    const from = Boss.savedPos;
    const px = from.x + (ARENA.x - from.x) * e;
    const pz = from.z + (ARENA.z + 10 - from.z) * e;
    const py = from.y + (ARENA.y - from.y) * e + Math.sin(k * Math.PI) * 14;
    G.x = px; G.y = py; G.z = pz;
    Boss.x = px; Boss.z = pz - 3.0; Boss.y = py - 1.0;
    playerRoot.position.set(G.x, G.y, G.z);
    camera.position.set(px + 9, py + 5.5, pz + 11);
    camera.lookAt(px, py + 1.5, pz - 1);
  }
  Boss.root.position.set(Boss.x, Boss.y, Boss.z);
  G.invulnTimer = Math.max(G.invulnTimer, 0.5);
  if (tt >= 2.4) bossEnterArena();
}

function bossUpdateArena(dt, time) {
  Boss.t += dt;
  const stunned = Boss.stun > 0;
  // boss slowly walks toward player inside arena
  const dx = G.x - Boss.x, dz = G.z - Boss.z;
  const dist = Math.hypot(dx, dz);
  const c = bossCenter();
  if (!stunned && !Boss.catching && dist > c.r + 1.2) {
    const sp = 2.6;
    Boss.x += dx / dist * sp * dt;
    Boss.z += dz / dist * sp * dt;
  }
  // keep inside arena
  Boss.x = Math.max(ARENA.x - 14, Math.min(ARENA.x + 14, Boss.x));
  Boss.z = Math.max(ARENA.z - 14, Math.min(ARENA.z + 14, Boss.z));
  let bob = 0;
  if (Boss.parts.flying) bob = 1.2 + Math.sin(time * 2.2) * 0.5;
  if (Boss.parts.hop && !stunned) { Boss.hopPhase += dt * 4.2; bob = Math.abs(Math.sin(Boss.hopPhase)) * 1.0; }
  Boss.y = ARENA.y;
  Boss.root.position.set(Boss.x, Boss.y + bob, Boss.z);
  bossFacePlayer();
  if (!stunned) bossArenaAttack(dt);
  if (!stunned && !Boss.catching && dist < c.r + 0.6 && G.invulnTimer <= 0 && Math.abs(G.y - ARENA.y) < 5) bossHitPlayer();
  if (stunned) {
    let fx = G.x - Boss.x, fz = G.z - Boss.z;
    let fl = Math.hypot(fx, fz);
    if (fl < 2.5) { fx = Math.sin(Boss.root.rotation.y); fz = Math.cos(Boss.root.rotation.y); fl = 1; }
    const nx = fx / fl, nz = fz / fl;
    const headY = Boss.y + (Boss.def.id === 'dragon' ? 4.5 : 6.2);
    const cw = new THREE.Vector3(Boss.x + nx * 12 + nz * 4.0, headY + 1.2, Boss.z + nz * 12 - nx * 4.0);
    camera.position.copy(cw);
    camera.lookAt(Boss.x, headY - 0.6, Boss.z);
  }
  // mobile anti-clip floor safety: snap back onto the arena floor if slightly below it
  if (Math.abs(G.x - ARENA.x) <= 17.2 && Math.abs(G.z - ARENA.z) <= 17.2 && G.y < ARENA.y && G.y > ARENA.y - 3.0 && G.vy <= 0) {
    G.y = ARENA.y; G.vy = 0; G.onGround = true;
    if (!G.groundPlat && Boss.arenaPlats[0]) G.groundPlat = Boss.arenaPlats[0];
  }
  // fell off arena
  if (G.y < ARENA.y - 12 && G.state === 'playing') triggerWasted('fell');
}

function bossAnimate(dt, time) {
  const P = Boss.parts;
  if (!P) return;
  const stunned = Boss.stun > 0;
  if (P.wings && P.wings.length) {
    P.wings.forEach(w => { const s = w.userData.side; w.rotation.z = s * (0.45 + Math.sin(time * 5.0) * 0.35); });
  }
  if (P.tail) P.tail.rotation.y = -0.35 + Math.sin(time * 2.0) * 0.25;
  if (P.sparks) P.sparks.forEach((s, i) => { s.position.y += Math.sin(time * 3 + s.userData.ph) * dt * 0.6; s.rotation.y += dt; });
  if (P.legs && P.legs.length === 2 && !P.hop) {
    const sw = stunned ? 0 : Math.sin(time * 5) * 0.45;
    P.legs[0].rotation.x = sw; P.legs[1].rotation.x = -sw;
  }
  if (P.arms && P.arms.length === 2) {
    P.arms.forEach((a, i) => {
      const rest = P.armRest ? P.armRest[i] : [0, 0];
      if (stunned) {
        const up = i === 0 ? -2.3 : 2.3;
        a.rotation.z += (up - a.rotation.z) * Math.min(1, dt * 10);
        a.rotation.x += (-0.2 - a.rotation.x) * Math.min(1, dt * 10);
      } else {
        const sw = Math.sin(time * 5 + i * Math.PI) * 0.35;
        a.rotation.x += ((rest[0] + sw) - a.rotation.x) * Math.min(1, dt * 8);
        a.rotation.z += (rest[1] - a.rotation.z) * Math.min(1, dt * 8);
      }
    });
  }
  if (P.shockEyes && stunned) {
    const s = 1 + Math.sin(time * 12) * 0.06;
    P.shockEyes.scale.setScalar(s);
  }
  if (Boss.model && Boss.phase !== 'victory') Boss.model.scale.setScalar(Boss.def.scale);
}

/* ---------- respawn / reset hooks ---------- */
function bossOnRespawn() {
  bossRestoreBlocks();
  bossClearShots();
  if (Boss.inArena || Boss.phase === 'carry') {
    bossRemoveArena();
    Boss.inArena = false;
    if (Boss.savedPos) {
      // back to parkour checkpoint
      G.x = G.cp.x; G.y = G.cp.y + 0.35; G.z = G.cp.z;
    }
  }
  if (Boss.phase === 'victory') { bossRestorePose(); Boss.victory = null; }
  const win = bossWindowForStage(G.stage);
  if (win && !Boss.defeated.has(win.start)) {
    if (!Boss.seenIntro) Boss.seenIntro = new Set();
    Boss.seenIntro.add(win.start);
    bossSpawn(win, false);
    Boss.z = G.z + 22;
    if (Boss.root) Boss.root.position.set(Boss.x, Boss.y, Boss.z);
  } else if (Boss.phase !== 'none') {
    bossDespawn(true);
  }
  bossResetPlayerHp();
  playerRoot.position.set(G.x, G.y, G.z);
}
function bossOnReset() {
  bossDespawn(true);
  Boss.defeated = new Set();
  Boss.seenIntro = new Set();
  Boss.inArena = false;
  bossRemoveArena();
  if (Boss.crown && Boss.crown.parent) Boss.crown.parent.remove(Boss.crown);
  Boss.crown = null; Boss.hasCrown = false;
  // a crown you earned before stays yours (saved progress)
  try { if (store.get('victoryCrown', false) === true && player) bossAttachCrown(makeVictoryCrown()); } catch (e) {}
  bossHidePrompt();
}

/* ---------- hooks into existing game functions ---------- */
const _bossRespawn = respawnAtCheckpoint;
respawnAtCheckpoint = function (silent) {
  _bossRespawn(silent);
  bossOnRespawn();
};
const _bossResetRun = resetRun;
resetRun = function () {
  _bossResetRun();
  bossOnReset();
};
const _bossShootProjectile = shootProjectile;
shootProjectile = function (kind) {
  if (bossHittable()) {
    // aim boss shots straight at the boss
    let mesh;
    if (kind === 'fire') {
      mesh = new THREE.Group();
      mesh.add(new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff6a00 })));
      mesh.add(new THREE.Mesh(new THREE.SphereGeometry(0.62, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffcc33, transparent: true, opacity: 0.45 })));
    } else {
      mesh = new THREE.Group();
      const shaft = new THREE.Mesh(boxGeo, mat(0xd8c08a)); shaft.scale.set(0.12, 0.12, 1.0); mesh.add(shaft);
      const tip = new THREE.Mesh(boxGeo, mat(0x8ef8ff)); tip.scale.set(0.22, 0.22, 0.18); tip.position.z = 0.55; mesh.add(tip);
    }
    bossShoot(mesh, kind === 'fire' ? 25 : 20, { speed: 26 });
    if (kind === 'fire') { const s = Boss.shots[Boss.shots.length - 1]; if (s) s.explode = true; }
    return;
  }
  _bossShootProjectile(kind);
};

// bottle flip for everyone (including Herobrine)
pressBottle = function () {
  if (G.state === 'wasted') return;
  if (!flipAllowed()) return;
  if (Flip.open && Flip.phase === 'aim') { resolveFlip(); return; }
  if (Flip.open) return;
  openFlipBar();
};
const _bossLaunchBottle = launchBottle;
launchBottle = function (success) {
  _bossLaunchBottle(success);
  if (success) Boss.pendingStun = true;
};
const _bossUpdateBottle = updateBottle;
updateBottle = function (dt) {
  const had = G.bottle;
  const ok = had && had.success !== false;
  _bossUpdateBottle(dt);
  if (had && ok && !G.bottle && Boss.pendingStun) { Boss.pendingStun = false; bossBottleStun(); }
  if (!had) Boss.pendingStun = Boss.pendingStun && false;
};

// main loop hook
const _bossAnimate = animate;
animate = function (now) {
  requestAnimationFrame(animate);
  let dt = (now - last) / 1000;
  last = now;
  if (!(dt > 0)) dt = 0.016;
  dt = Math.min(dt, 0.05);
  const lockPos = (Boss.phase === 'intro' || Boss.phase === 'victory' || Boss.phase === 'carry') ? { x: G.x, y: G.y, z: G.z } : null;
  update(dt, now);
  if (lockPos && G.state === 'playing') {
    G.x = lockPos.x; G.z = lockPos.z;
    G.y = lockPos.y;
    G.vx = 0; G.vz = 0;
    G.vy = 0;
    G.invulnTimer = Math.max(G.invulnTimer, 0.3);
    playerRoot.position.set(G.x, G.y + (player && player.userData.floatOffset ? player.userData.floatOffset : 0), G.z);
  }
  try { bossFrame(dt, now / 1000); } catch (e) { if (!window.__bossErr) { window.__bossErr = String(e && e.stack || e); console.error('boss', e); } }
  spinSkinBits(player, dt);
  spinSkinBits(previewChar, dt);
  renderer.render(scene, camera);
  renderCharPreview(now / 1000);
};

// keys 1 / 2 for boss actions
window.addEventListener('keydown', (e) => {
  if (listeningAction) return;
  if (e.code === 'Digit1' || e.code === 'Numpad1') bossKeyAction('1');
  if (e.code === 'Digit2' || e.code === 'Numpad2') bossKeyAction('2');
});

// smashed blocks are not solid
// (patched in collision by marking mesh hidden is not enough; see platform skip below)


window.__msp = {
  scene, camera, renderer, playerRoot, G, W, CHARACTERS, BIOMES,
  makeCharacter, setCharacter, startGame, respawnAtCheckpoint, useAbility, playMeme, playRemoteMeme, MEMES,
  set onLocalMemePress(fn) { onLocalMemePress = fn; }, get voiceOn() { return voiceOn; }, startBottleFlip, toggleFly, toggleBlock, triggerWasted, HERO_POWERS,
  ClipBank, Flip, Hack, pressBottle, resolveFlip, openHackMenu, closeHackMenu, setSizeMode, pickSize, GhastFace, wastedFx,
  generateNextStage, openOverlay, closeOverlay, keybinds
};
window.__msp.Boss = Boss;
// ---- co-op multiplayer hooks (js/coop.js) ----
window.__msp.setWorldSeed = (n) => { worldSeed = (n >>> 0) || 20261227; };
window.__msp.getWorldSeed = () => worldSeed;
window.__msp.playerMesh = () => player;
window.__msp.makeCharacterWithSkin = (char, skinId) => {
  const WSK = window.__mspWinterSkins;
  const prevRm = WSK ? WSK.remoteMode : null;
  if (WSK) WSK.remoteMode = (skinId === 'winter') ? 'winter' : 'normal';
  const prev = SkinState.equip[char];
  const want = skinList(char).find(s => s.id === skinId) ? skinId : 'classic';
  SkinState.equip[char] = want;
  try { return makeCharacter(char); }
  finally {
    if (prev === undefined) delete SkinState.equip[char]; else SkinState.equip[char] = prev;
    if (WSK) WSK.remoteMode = prevRm;
  }
};
window.__msp.refreshWinterSkin = () => {
  previewCharName = null;
  setCharacter(selected);
};
window.__msp.resetRun = (...a) => resetRun(...a);
window.__msp.spinSkinBits = spinSkinBits;
window.__msp.headInfo = headInfo;
window.__msp.makeVictoryCrown = makeVictoryCrown;
window.__msp.toggleCrown = toggleCrown;
window.__msp.setCrownOn = setCrownOn;
window.__msp.isCrownOn = isCrownOn;
window.__msp.isCrownEarned = isCrownEarned;
window.__msp.updateCrownBtn = updateCrownBtn;
window.__msp.bossDamage = (d, l) => bossDamage(d, l);
window.__msp.bossBottleStun = () => bossBottleStun();
window.__msp.bossStartVictory = (d) => bossStartVictory(d);
window.__msp.updateHud = updateHud;
window.__msp.AudioSys = AudioSys;
window.__msp.toast = toast;
window.__msp.spawnBurst = spawnBurst;
window.__msp.setGravityMul = (m) => { gravityMul = m > 0 ? m : 1.0; };
window.__msp.setWorldVisible = (v) => { worldGroup.visible = !!v; };
window.__msp.addLocalCoins = (n) => {
  if (!n || n <= 0) return;
  G.coins = (G.coins || 0) + n;
  G.totalCoins = (G.totalCoins || 0) + n;
  store.set('totalCoins', G.totalCoins);
  updateHud();
};
window.__msp.equipFreeSkin = (charName, skinId) => {
  if (!SKINS[charName]) return;
  SkinState.equip[charName] = skinId;
  saveSkins();
  if (selected === charName) setCharacter(charName);
};
window.__msp.bossDebug = {
  gotoStage(n) {
    while (W.nextStageId < n + 4) generateNextStage();
    const cp = W.platforms.find(p => p.type === 'checkpoint' && p.stage === n - 1);
    if (cp) {
      G.cp = { x: cp.x, y: cp.y, z: cp.z };
      G.x = cp.x; G.y = cp.y + 0.3; G.z = cp.z;
    }
    G.stage = n;
    G.vx = 0; G.vy = 0; G.vz = 0;
    pruneOldStages(Math.max(0, n - 2));
    updateHud();
  },
  defs: BOSS_DEFS,
  windowFor: bossWindowForStage,
  prune: pruneOldStages
};


/* Init & Main Loop */
initParkour2(window.__msp);
setCharacter(selected);
resetRun();
applyLang();
updateMuteIcons();
hideAllScreens();
show('menu');

let last = performance.now();
function spinSkinBits(root, dt) {
  if (!root) return;
  root.traverse(o => { if (o.userData && o.userData.spin) o.rotation.y += dt * o.userData.spin; });
}
function animate(now) {
  requestAnimationFrame(animate);
  let dt = (now - last) / 1000;
  last = now;
  if (!(dt > 0)) dt = 0.016;
  dt = Math.min(dt, 0.05);
  update(dt, now);
  spinSkinBits(player, dt);
  spinSkinBits(previewChar, dt);
  renderer.render(scene, camera);
  renderCharPreview(now / 1000);
}
requestAnimationFrame(animate);


$('btnSkins').onclick = () => openSkinShop('menu');
$('btnCharSkins').onclick = () => { shopChar = charPreviewName || selected; openSkinShop($('chars').classList.contains('hidden') ? 'menu' : overlayFrom); };
$('btnPauseSkins').onclick = () => openSkinShop('pause');
ensureShop();

/* PWA: keep the service worker registered (and updating) so installed phones get the newest network-first sw.js */
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => { try { reg.update(); } catch (e) {} }).catch(() => {}); });
}

// Crouch walking (js/crouch.js)
import('./crouch.js').catch((e) => console.warn('crouch load failed', e));
// Camera zoom + first-person view (js/camview.js)
import('./camview.js').then((m) => m.initCamView(window.__msp)).catch((e) => console.warn('camview load failed', e));
