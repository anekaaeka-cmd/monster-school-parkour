// Monster School Infinite Parkour — 3D Roblox-Style Obby Overhaul
const $ = (id) => document.getElementById(id);
import * as THREE from '../vendor/three.module.js';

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
  flyToggle: 'KeyV',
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
      Creeper: ['EXPLODE', 'Hops instead of walking! Ability EXPLODE: a huge explosive jump. Creeper blows up, its head flies far forward and stops, then Creeper reassembles there!'],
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
  startMusic() {
    if (!this.ctx) return;
    this.stopSequencer();
    if (this.track === 'off') { this.stopCustom(); return; }
    if (this.track.startsWith('custom:')) return;
    this.stopCustom();
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.schedule(), 60);
  },
  stopSequencer() { if (this.timer) { clearInterval(this.timer); this.timer = null; } },
  stopCustom() { if (this.customAudio) { this.customAudio.pause(); } },
  stopAll() { this.stopSequencer(); this.stopCustom(); },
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
  }

  else if (name === 'Herobrine') {
    const hHair = noiseMat(8, 8, STEVE_HAIR, 91);
    const hHeadSide = texMat([
      'hhhhhhhh',
      'hHhHhHhH',
      'hhhhhhaa',
      'hhhhaaAa',
      'haAaAaAa',
      'aAaAaAaA',
      'AaAaAaAa',
      'aAaAaAaA'
    ], { h: '#3b2210', H: '#2e1a0b', a: '#c68f6a', A: '#ba825e' }, 'hero_side_v2');

    const hHeadFront = texMat([
      'hhhhhhhh',
      'hHhHhHhH',
      'haAaAaAh',
      'aAaAaAaA',
      'aWWaAWWa',
      'AaAnnaAa',
      'aAbbLbba',
      'AabbbbaA'
    ], {
      h: '#3b2210', H: '#2e1a0b',
      a: '#c68f6a', A: '#ba825e',
      n: '#a56c49', b: '#5a331c', L: '#8f593c', W: '#ffffff'
    }, 'hero_head_v2');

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
    parts.head = tbox(g, 0, 1.69, 0, 0.50, 0.50, 0.50, hHeadSide, { front: hHeadFront, top: hHair, back: hHair });

    // Glowing pure white Herobrine eyes!
    eyePatch(g, -0.125, 1.658, 0.256, 0.125, 0.062, ['WW'], { W: '#ffffff' }, parts, true);
    eyePatch(g,  0.125, 1.658, 0.256, 0.125, 0.062, ['WW'], { W: '#ffffff' }, parts, true);
  }

  g.userData.parts = parts;
  g.userData.name = name;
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
  W.rng = mulberry32(20261227);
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
  const biomeIdx = Math.floor((stageId - 1) / 2) % BIOMES.length;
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

  // Stage-end Checkpoint platform!
  z -= 2.2 + 2.7;
  // Gently keep X from drifting too far
  x = x * 0.65;
  addCheckpoint(group, stageId, x, y, z, false);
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
    W.platforms = W.platforms.filter(p => p.stage >= minStageToKeep);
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
  const sc = player.userData.gameplayScale || 1;
  player.scale.set(sc, sc, sc);
  playerRoot.add(player);
  updateCharLabels();
  updateAbilityButtons();
  updateMenuStats();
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
  hide('wasted');
  show('hud');
  updateTouchVisibility();
  spawnBurst(G.x, G.y + 0.8, G.z, 0x5eff7a, 16, 5);
  if (!silent) {
    AudioSys.sfx('checkpoint');
    toast('🚩 Checkpoint — Stage ' + G.stage);
  }
}

function triggerWasted(reasonKey) {
  if (G.state !== 'playing') return;
  G.state = 'wasted';
  G.wastedTimer = 1.25;
  G.joyX = 0; G.joyY = 0;
  G.keys.clear();
  AudioSys.sfx(reasonKey === 'fell' ? 'fall' : 'hit');
  G.shake = 0.45;
  $('wastedReason').textContent = t(reasonKey);
  $('wStage').textContent = G.stage;
  $('wDist').textContent = G.dist;
  $('wCoins').textContent = G.coins;
  $('wastedTip').textContent = t('tip');
  hide('touch');
  show('wasted');
}

function startGame() {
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
    G.heldBlock.taken = false;
    G.heldBlock.mesh.visible = G.heldBlock._wasVisible !== false;
    G.heldBlock = null;
  }
  if (G.heldMesh) { fxGroup.remove(G.heldMesh); G.heldMesh = null; }
  G.heldTimer = 0;
  updateBlockBtn();
}
function toggleBlock() {
  if (G.state !== 'playing' || !canUseBlock()) return;
  if (G.explode) return;
  if (G.heldBlock) {
    // place it in front of the player
    const fx = Math.sin(G.facing), fz = Math.cos(G.facing);
    const b = G.heldBlock;
    const px = G.x + fx * 3.0, pz = G.z + fz * 3.0;
    const py = G.y;
    addTempBlock(px, py, pz, Math.min(b.sx, 3.2), Math.max(0.6, b.sy), Math.min(b.sz, 3.2), 0x9b59d0, 14);
    AudioSys.sfx('teleport');
    spawnBurst(px, py + 0.5, pz, 0xd85aff, 16, 5);
    toast('🧱 BLOCK PLACED!');
    // the original comes back too, so the course is never broken
    restoreTakenBlock();
    return;
  }
  const fx = Math.sin(G.facing), fz = Math.cos(G.facing);
  let best = null, bestD = 1e9;
  for (const p of W.platforms) {
    if (p.temp || p.type === 'checkpoint' || p.taken) continue;
    if (p.type === 'crumble' && p.crumbleState === 'gone') continue;
    if (p === G.groundPlat) continue;
    const dx = p.x - G.x, dz = p.z - G.z;
    const d = Math.hypot(dx, dz);
    if (d > 9 || d < 0.8) continue;
    const ahead = (dx * fx + dz * fz) / d;
    const score = d - ahead * 3 + Math.abs(p.y - G.y) * 0.5;
    if (score < bestD) { bestD = score; best = p; }
  }
  if (!best) { toast('🧱 No block nearby!'); return; }
  best.taken = true;
  best._wasVisible = best.mesh.visible;
  best.mesh.visible = false;
  G.heldBlock = best;
  G.heldTimer = 12;
  const hm = new THREE.Mesh(boxGeo, best.mesh.material);
  hm.scale.set(0.7, 0.7, 0.7);
  fxGroup.add(hm);
  G.heldMesh = hm;
  AudioSys.sfx('teleport');
  spawnBurst(best.x, best.y + 0.4, best.z, 0xd85aff, 14, 5);
  toast('🧱 BLOCK TAKEN! Press BLOCK again to place it.');
  updateBlockBtn();
}
function updateHeldBlock(dt) {
  if (!G.heldBlock) return;
  if (!W.platforms.includes(G.heldBlock)) { G.heldBlock = null; if (G.heldMesh) { fxGroup.remove(G.heldMesh); G.heldMesh = null; } updateBlockBtn(); return; }
  G.heldTimer -= dt;
  if (G.heldMesh) {
    const fx = Math.sin(G.facing), fz = Math.cos(G.facing);
    const rx = Math.cos(G.facing), rz = -Math.sin(G.facing);
    G.heldMesh.position.set(G.x + rx * 1.35, G.y + 2.0 + Math.sin(performance.now() / 250) * 0.1, G.z + rz * 1.35);
    G.heldMesh.scale.set(0.9, 0.9, 0.9);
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
  toast('🔥 FIREBALL!');
}
function abArrow() {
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
function abSize() {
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
    cnt.textContent = '🍾 ' + Math.min(b.done + 1, b.total) + ' / 10';
    show('bottleCount');
  }
  if (b.t >= per * b.total + 0.25) {
    fxGroup.remove(b.mesh);
    G.bottle = null;
    hide('bottleCount');
    showGlasses(true);
    spawnBurst(G.x, G.y + 1.8, G.z, 0x222222, 12, 4);
    toast(b.total > 1 ? '😎 10 BOTTLE FLIPS! DEAL WITH IT!' : '😎 BOTTLE FLIP! DEAL WITH IT!');
  }
}
function cancelBottle() {
  if (G.bottle) { fxGroup.remove(G.bottle.mesh); G.bottle = null; }
  hide('bottleCount');
}

/* ---- Herobrine powers ---- */
const HERO_POWERS = [
  ['🔥', 'FIREBALL', abFireball],
  ['💥', 'EXPLODE', () => abExplode('Herobrine')],
  ['💻', 'HACK', abHack],
  ['🟢', 'SIZE', abSize],
  ['🟣', 'TELEPORT', abTeleport],
  ['🧱', 'BLOCK', toggleBlock],
  ['🏹', 'ARROW', abArrow],
  ['⚡', 'SUPER JUMP', abSuperJump]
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
      if (name !== 'BLOCK' && name !== 'SIZE') G.abCd = 3.5;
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
  else if (selected === 'Wither Skeleton') abHack();
  else if (selected === 'Slime') abSize();
  else if (selected === 'Enderman') abTeleport();
  else if (selected === 'Zombie') startBottleFlip();
  else if (selected === 'Skeleton') abArrow();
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
  const ft = $('btnFlyToggle');
  if (ft) { ft.style.display = canToggleFly() ? '' : 'none'; ft.classList.toggle('active-fly', !!G.flyMode); }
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
const JUMP_VEL = 13.8;
const WALK_SPEED = 7.5;
const RUN_SPEED = 10.6;
const PLAYER_R = 0.36;

function requestJump() {
  if (G.state === 'wasted') { respawnAtCheckpoint(true); return; }
  if (G.state !== 'playing') return;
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
      const off = Math.sin(time * p.moveSpeed + p.movePhase) * p.moveAmp;
      if (p.moveAxis === 'x') p.x = p.baseX + off;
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
    if (G.wastedTimer <= 0) respawnAtCheckpoint(true);
    updateCamera(dt, time);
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
    G.z += (G.groundPlat.z - G.groundPlat.prevZ);
  }

  // Horizontal movement
  const mv = getMoveVector();
  const sprinting = G.running || G.touchSprint || G.keys.has(keybinds.run) || G.keys.has('ShiftRight');
  const speedMul = (G.boostTimer > 0 ? 1.32 : 1.0) * (G.sizeMode === 2 && (selected === 'Slime' || selected === 'Herobrine') ? 1.2 : 1) * (G.sizeMode === 1 && (selected === 'Slime' || selected === 'Herobrine') ? 0.85 : 1);
  const targetSpeed = (sprinting ? RUN_SPEED : WALK_SPEED) * speedMul;
  const accel = G.onGround ? 18 : 11;
  const tx = mv.x * targetSpeed;
  const tz = mv.z * targetSpeed;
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
    G.vy += GRAVITY * dt;
    // Creeper hops instead of walking
    if (selected === 'Creeper' && G.onGround && mv.mag > 0.15 && G.vy <= 0) {
      G.vy = 6.4;
      G.onGround = false;
      G.groundPlat = null;
    }
  }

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
    const halfX = p.sx / 2 + PLAYER_R;
    const halfZ = p.sz / 2 + PLAYER_R;
    if (Math.abs(G.x - p.x) <= halfX && Math.abs(G.z - p.z) <= halfZ) {
      // Landing on top of platform
      if (G.vy <= 0 && prevY >= p.y - 0.35 && G.y <= p.y + 0.08) {
        G.y = p.y;
        G.vy = 0;
        G.onGround = true;
        G.groundPlat = p;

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
          const newBiome = Math.floor((G.stage - 1) / 2) % BIOMES.length;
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
    for (const h of W.hazards) {
      if (h.disabledUntil > 0) continue;
      if (Math.abs(G.x - h.x) <= h.sx / 2 + 0.25 && Math.abs(G.z - h.z) <= h.sz / 2 + 0.25 &&
          G.y <= h.y + h.sy / 2 + 0.12 && G.y >= h.y - 0.6) {
        triggerWasted('lava');
        return;
      }
    }
    // Rotating sweeper bars
    for (const s of W.sweepers) {
      if (s.disabledUntil > 0) continue;
      if (Math.abs(G.y + 0.45 - s.cy) < 0.62) {
        const dx = G.x - s.cx, dz = G.z - s.cz;
        const c = Math.cos(-s.angle), sn = Math.sin(-s.angle);
        const lx = dx * c - dz * sn;
        const lz = dx * sn + dz * c;
        if (Math.abs(lx) <= s.length / 2 + 0.22 && Math.abs(lz) <= 0.36) {
          triggerWasted('sweeper');
          return;
        }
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
        const newBiome = Math.floor((G.stage - 1) / 2) % BIOMES.length;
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
  if (G.y < G.cp.y - 14) {
    triggerWasted('fell');
    return;
  }

  // Position & animate character
  playerRoot.position.set(G.x, G.y + (player && player.userData.floatOffset ? player.userData.floatOffset : 0), G.z);
  playerRoot.rotation.y = G.facing;
  // Keep the player always visible (after a checkpoint respawn the old blink could hide the character completely).
  if (player && !G.explode) player.visible = true;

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

  if (selected === 'Ghast') {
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
  const targetY = camY + 1.5 + vDist;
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
  camera.lookAt(camX + sx, camY + 1.25 + sy, camZ);
}

/* ------------------------------------------------------------------ */
/* UI Helpers, Controls Screen, Music & Memes                          */
/* ------------------------------------------------------------------ */
const SCREENS = ['menu', 'chars', 'music', 'memes', 'controls', 'pause', 'wasted'];
function show(id) { $(id).classList.remove('hidden'); }
function hide(id) { $(id).classList.add('hidden'); }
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
      `Move: ${prettyKey(keybinds.forward)}${prettyKey(keybinds.left)}${prettyKey(keybinds.back)}${prettyKey(keybinds.right)} / Arrows · Jump: ${prettyKey(keybinds.jump)} · Ability: ${prettyKey(keybinds.ability)} · Bottle Flip: ${prettyKey(keybinds.bottle)} · Fly down: ${prettyKey(keybinds.flyDown)} · Checkpoint: ${prettyKey(keybinds.checkpoint)} · Zoom: ${prettyKey(keybinds.zoomIn)}/${prettyKey(keybinds.zoomOut)} · Pause: ${prettyKey(keybinds.pause)}`;
  }
}

let hintTimer = null;
function showHint() {
  const el = $('hint');
  if (isTouchDevice()) {
    el.textContent = 'Joystick: move 360° · Drag screen: rotate camera · ▲ Jump · 🍾 Bottle Flip';
  } else {
    el.textContent =
      `${prettyKey(keybinds.forward)}${prettyKey(keybinds.left)}${prettyKey(keybinds.back)}${prettyKey(keybinds.right)} move · ${prettyKey(keybinds.jump)} jump · ${prettyKey(keybinds.ability)} ability · ${prettyKey(keybinds.bottle)} bottle flip · Drag mouse: camera · ${prettyKey(keybinds.checkpoint)} checkpoint · ${prettyKey(keybinds.zoomIn)}/${prettyKey(keybinds.zoomOut)} zoom · ${prettyKey(keybinds.pause)} pause`;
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
  while (box.children.length >= 2) box.removeChild(box.firstChild);
  const el = document.createElement('div');
  el.className = 'toast-item';
  el.textContent = text;
  box.appendChild(el);
  setTimeout(() => el.remove(), 2200);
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
  const tracks = [
    ['school', '🏫 ' + t('trackSchool')],
    ['nether', '🔥 ' + t('trackNether')],
    ['end', '🟣 ' + t('trackEnd')],
    ['chill', '🟢 ' + t('trackChill')],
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
    const map = { school: t('trackSchool'), nether: t('trackNether'), end: t('trackEnd'), chill: t('trackChill') };
    el.textContent = t('nowPlaying') + ': ' + (map[AudioSys.track] || AudioSys.track);
  }
}

/* Memes */
const MEMES = ['OH MY GAWD WHAT IS THAT?', 'OMG WHAT IS THAT?', 'WHAT THE HELLLLL', 'WAT DA', 'TRIGGER', "OH THAT'S PRETTY GOOD!"];
let voiceOn = store.get('voice', true);
$('voiceChk').checked = voiceOn;
$('voiceChk').onchange = () => { voiceOn = $('voiceChk').checked; store.set('voice', voiceOn); };

MEMES.forEach(m => {
  const b = document.createElement('button');
  b.className = 'btn meme-item';
  b.textContent = '😂 ' + m;
  b.onclick = () => {
    closeOverlay('memes');
    playMeme(m);
  };
  $('memeList').appendChild(b);
});

let speechTimer = null;
function playMeme(m) {
  AudioSys.init();
  AudioSys.sfx('meme');
  if (m.includes('OMG') || m.includes('GAWD')) bulgeEyes();
  $('speechText').textContent = m;
  $('speechWho').textContent = selected + ':';
  show('speech');
  clearTimeout(speechTimer);
  speechTimer = setTimeout(() => hide('speech'), 2200);
  if (voiceOn && 'speechSynthesis' in window) {
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(m.toLowerCase());
      u.lang = 'en-US'; u.rate = 1.0; u.pitch = selected === 'Wither Skeleton' ? 0.5 : 1.2;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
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
$('btnRespawn').onclick = () => respawnAtCheckpoint(true);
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
bindTouchBtn($('btnBottle'), () => startBottleFlip());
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
canvasEl.addEventListener('wheel', (e) => {
  if (G.state !== 'playing') return;
  G.camDist = Math.max(5.5, Math.min(18, G.camDist + Math.sign(e.deltaY) * 0.9));
}, { passive: true });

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
    if (G.state === 'playing') startBottleFlip();
    return;
  }
  if (code === keybinds.flyToggle) {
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
    G.camDist = Math.max(5.5, G.camDist - 1.4);
    return;
  }
  if (code === keybinds.zoomOut) {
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

/* Expose test hooks */
window.__msp = {
  scene, camera, renderer, playerRoot, G, W, CHARACTERS, BIOMES,
  makeCharacter, setCharacter, startGame, respawnAtCheckpoint, useAbility, playMeme, startBottleFlip, toggleFly, toggleBlock, triggerWasted, HERO_POWERS,
  generateNextStage, openOverlay, closeOverlay, keybinds
};

/* Init & Main Loop */
setCharacter(selected);
resetRun();
applyLang();
updateMuteIcons();
hideAllScreens();
show('menu');

let last = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  let dt = (now - last) / 1000;
  last = now;
  if (!(dt > 0)) dt = 0.016;
  dt = Math.min(dt, 0.05);
  update(dt, now);
  renderer.render(scene, camera);
  renderCharPreview(now / 1000);
}
requestAnimationFrame(animate);
