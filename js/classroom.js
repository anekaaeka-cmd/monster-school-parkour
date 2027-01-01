// Classroom Disco Ball + Teacher Blackboard Lessons (Cooking, Brewing, Horror)
// Self-contained module hooked minimally into js/arenas.js (Monster School arena).
import * as THREE from '../vendor/three.module.js';

const BOX = new THREE.BoxGeometry(1, 1, 1);

/* ================================================================== */
/* AUDIO: Original royalty-free chiptune-funk disco + lesson SFX       */
/* ================================================================== */
class ClassroomAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.discoTimer = null;
    this.step = 0;
  }
  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }
  setMuted(m) {
    this.muted = !!m;
    if (this.muted) this.stopDisco();
  }
  tone(freq, dur = 0.12, type = 'square', vol = 0.07, delay = 0) {
    const c = this.ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  ding() { this.tone(660, 0.09, 'triangle', 0.08, 0); this.tone(990, 0.14, 'triangle', 0.08, 0.07); }
  pop()  { this.tone(420, 0.06, 'sine', 0.07, 0); this.tone(580, 0.07, 'sine', 0.06, 0.04); }
  splash() { this.tone(240, 0.08, 'sine', 0.06, 0); this.tone(360, 0.11, 'triangle', 0.05, 0.05); }
  lever() { this.tone(300, 0.05, 'square', 0.05, 0); this.tone(480, 0.06, 'square', 0.05, 0.05); }
  fanfare() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.08, i * 0.09));
  }
  boo() {
    // Short stylized retro horror sting (respects muted & Scare FX toggle)
    this.tone(92, 0.36, 'sawtooth', 0.18, 0);
    this.tone(233, 0.22, 'square', 0.14, 0);
    this.tone(247, 0.22, 'sawtooth', 0.13, 0.02);
    this.tone(138, 0.30, 'sawtooth', 0.14, 0.11);
    this.tone(74, 0.34, 'square', 0.12, 0.20);
  }
  slenderDrone(intensity = 0.35) {
    // Low eerie camcorder static/drone pulse for Slenderman proximity
    const c = this.ensure();
    if (!c) return;
    const v = Math.max(0.012, Math.min(0.11, intensity * 0.11));
    this.tone(54 + Math.random() * 14, 0.38, 'sawtooth', v * 0.7, 0);
    this.tone(108 + Math.random() * 24, 0.26, 'triangle', v * 0.5, 0.04);
  }
  startDisco() {
    if (this.discoTimer || this.muted) return;
    this.step = 0;
    const bass = [130.8, 130.8, 164.8, 196.0, 146.8, 146.8, 174.6, 196.0];
    const lead = [523.3, 659.3, 784.0, 659.3, 587.3, 698.5, 880.0, 784.0];
    const tick = () => {
      if (this.muted) { this.stopDisco(); return; }
      const c = this.ensure();
      if (!c) return;
      const s = this.step % 8;
      this.step++;
      this.tone(bass[s], 0.17, 'triangle', 0.08, 0);
      if (s % 2 === 1) this.tone(lead[s], 0.11, 'square', 0.035, 0);
      if (s === 0 || s === 4) this.tone(92, 0.08, 'sine', 0.10, 0);
      // Light hi-hat tick
      this.tone(1800 + (s % 2) * 400, 0.025, 'square', 0.015, 0.11);
    };
    tick();
    this.discoTimer = setInterval(tick, 245);
  }
  stopDisco() {
    if (this.discoTimer) { clearInterval(this.discoTimer); this.discoTimer = null; }
  }
}

/* ================================================================== */
/* LESSON CATALOGS & SANDBOX COMBO TABLES                              */
/* ================================================================== */
const COOK_RECIPES = [
  {
    id: 'cake', name: 'CAKE', ico: '🎂', mode: 'hot', color: '#ff8fab',
    req: ['milk', 'sugar', 'egg', 'wheat'],
    pool: ['milk', 'sugar', 'egg', 'wheat', 'cocoa', 'dirt', 'boot', 'gunpowder']
  },
  {
    id: 'pizza', name: 'PIZZA', ico: '🍕', mode: 'hot', color: '#ff922b',
    req: ['dough', 'tomato', 'cheese', 'pepperoni'],
    pool: ['dough', 'tomato', 'cheese', 'pepperoni', 'egg', 'coal', 'cobweb', 'tnt']
  },
  {
    id: 'icecream', name: 'ICE CREAM', ico: '🍦', mode: 'cold', color: '#74c0fc',
    req: ['milk', 'ice', 'sugar'],
    opt: ['cocoa', 'berry'],
    pool: ['milk', 'ice', 'sugar', 'cocoa', 'berry', 'lava', 'dirt', 'onion']
  },
  {
    id: 'lemonade', name: 'LEMONADE', ico: '🍋', mode: 'cold', color: '#ffe066',
    req: ['lemon', 'water', 'sugar', 'ice'],
    pool: ['lemon', 'water', 'sugar', 'ice', 'berry', 'boot', 'spider_eye', 'coal']
  },
  {
    id: 'milkshake', name: 'MILKSHAKE', ico: '🥤', mode: 'cold', color: '#f783ac',
    req: ['milk', 'ice', 'berry', 'sugar'],
    pool: ['milk', 'ice', 'berry', 'sugar', 'cocoa', 'cobweb', 'bone', 'tnt']
  }
];

const BREW_RECIPES = [
  {
    id: 'dragon', name: 'DRAGON POTION', ico: '🐉', color: '#b53cff', effect: 'dragon',
    req: ['dragon_breath', 'blaze_powder', 'sugar'],
    pool: ['dragon_breath', 'blaze_powder', 'sugar', 'glowstone', 'boot', 'dirt', 'cobweb']
  },
  {
    id: 'speed', name: 'SPEED POTION', ico: '⚡', color: '#3bc9db', effect: 'speed',
    req: ['sugar', 'rabbit_foot', 'redstone'],
    pool: ['sugar', 'rabbit_foot', 'redstone', 'honey', 'gravel', 'coal', 'boot']
  },
  {
    id: 'glowing', name: 'GLOWING POTION', ico: '✨', color: '#ffd43b', effect: 'glowing',
    req: ['glowstone', 'gold_carrot', 'honey'],
    pool: ['glowstone', 'gold_carrot', 'honey', 'sugar', 'dirt', 'gunpowder', 'cobweb']
  },
  {
    id: 'tiny', name: 'TINY POTION', ico: '🔬', color: '#ff6ad5', effect: 'tiny',
    req: ['spider_eye', 'mushroom', 'sugar'],
    pool: ['spider_eye', 'mushroom', 'sugar', 'slimeball', 'tnt', 'coal', 'bone']
  },
  {
    id: 'slime', name: 'SLIME POTION', ico: '🟢', color: '#51cf66', effect: 'green',
    req: ['slimeball', 'cactus', 'emerald'],
    pool: ['slimeball', 'cactus', 'emerald', 'sugar', 'lava', 'cobweb', 'boot']
  }
];

const INGREDIENTS = {
  milk:          { name: 'Milk',           ico: '🥛', col: '#ffffff' },
  sugar:         { name: 'Sugar',          ico: '🍬', col: '#f8f9fa' },
  egg:           { name: 'Egg',            ico: '🥚', col: '#ffe8cc' },
  wheat:         { name: 'Wheat',          ico: '🌾', col: '#fcc419' },
  cocoa:         { name: 'Cocoa',          ico: '🍫', col: '#795035' },
  dough:         { name: 'Dough',          ico: '🫓', col: '#f3d9a4' },
  tomato:        { name: 'Tomato',         ico: '🍅', col: '#ff5252' },
  cheese:        { name: 'Cheese',         ico: '🧀', col: '#ffd43b' },
  pepperoni:     { name: 'Pepperoni',      ico: '🥩', col: '#c92a2a' },
  ice:           { name: 'Ice / Snow',     ico: '🧊', col: '#a5f3fc' },
  berry:         { name: 'Berry',          ico: '🍓', col: '#ff6b81' },
  lemon:         { name: 'Lemon',          ico: '🍋', col: '#fff176' },
  water:         { name: 'Water',          ico: '💧', col: '#4dabf7' },
  dragon_breath: { name: "Dragon's Breath",ico: '🐉', col: '#cc5de8' },
  blaze_powder:  { name: 'Blaze Powder',   ico: '🔥', col: '#ff922b' },
  glowstone:     { name: 'Glowstone',      ico: '✨', col: '#ffe066' },
  rabbit_foot:   { name: 'Rabbit Foot',    ico: '🐇', col: '#e9d8a6' },
  redstone:      { name: 'Redstone',       ico: '🔴', col: '#ff4d4d' },
  gold_carrot:   { name: 'Golden Carrot',  ico: '🥕', col: '#ffa94d' },
  honey:         { name: 'Honey',          ico: '🍯', col: '#fab005' },
  spider_eye:    { name: 'Spider Eye',     ico: '🕷️', col: '#e64980' },
  mushroom:      { name: 'Mushroom',       ico: '🍄', col: '#ff6b6b' },
  slimeball:     { name: 'Slimeball',      ico: '🟢', col: '#69db7c' },
  cactus:        { name: 'Cactus',         ico: '🌵', col: '#2f9e44' },
  emerald:       { name: 'Emerald',        ico: '💎', col: '#20c997' },
  // Funny / odd ingredients (allowed freely — make funny combos!)
  dirt:          { name: 'Dirt Block',     ico: '🟫', col: '#8d6e63' },
  boot:          { name: 'Old Boot',       ico: '🥾', col: '#6d4c41' },
  gunpowder:     { name: 'Gunpowder',      ico: '💥', col: '#868e96' },
  coal:          { name: 'Coal',           ico: '🪨', col: '#495057' },
  cobweb:        { name: 'Cobweb',         ico: '🕸️', col: '#dee2e6' },
  tnt:           { name: 'Mini TNT',       ico: '🧨', col: '#fa5252' },
  lava:          { name: 'Lava Drop',      ico: '🌋', col: '#fd7e14' },
  onion:         { name: 'Raw Onion',      ico: '🧅', col: '#d0bfff' },
  bone:          { name: 'Bone',           ico: '🦴', col: '#f1f3f5' },
  gravel:        { name: 'Gravel',         ico: '🪨', col: '#adb5bd' }
};

const ODD_SET = new Set(['dirt', 'boot', 'gunpowder', 'coal', 'cobweb', 'tnt', 'lava', 'onion', 'bone', 'gravel']);

// Unified Monster School Grade Scale: A++ (best) all the way down to -Z (worst, funny!)
const GRADE_TABLE = {
  'A++': { coins: 75, color: '#ffd700', shadow: '#7a4800', tag: '🏆 LEGENDARY!' },
  'A+':  { coins: 60, color: '#ffe066', shadow: '#7a3e00', tag: '🌟 AMAZING!' },
  'A':   { coins: 50, color: '#c0eb75', shadow: '#2b5900', tag: '✨ GREAT JOB!' },
  'A-':  { coins: 45, color: '#8ce99a', shadow: '#165224', tag: '👍 VERY GOOD!' },
  'B+':  { coins: 40, color: '#69db7c', shadow: '#0d4d1c', tag: '😊 NICE WORK!' },
  'B':   { coins: 35, color: '#63e6be', shadow: '#084c3c', tag: '👌 SOLID!' },
  'B-':  { coins: 30, color: '#66d9e8', shadow: '#0a4854', tag: '🙂 PRETTY GOOD!' },
  'C+':  { coins: 25, color: '#74c0fc', shadow: '#103b66', tag: '😐 NOT BAD!' },
  'C':   { coins: 20, color: '#b197fc', shadow: '#331a66', tag: '🤔 OKAY-ISH!' },
  'C-':  { coins: 15, color: '#ffd43b', shadow: '#6b4700', tag: '😅 BARELY PASSED!' },
  'D':   { coins: 10, color: '#ffa94d', shadow: '#6e3000', tag: '😬 OOPS!' },
  'F':   { coins: 5,  color: '#ff8787', shadow: '#6b0f0f', tag: '💥 FAILED!' },
  'K':   { coins: 3,  color: '#ff6b6b', shadow: '#5e0a0a', tag: '😵 YIKES!' },
  'S':   { coins: 2,  color: '#fa5252', shadow: '#540606', tag: '🫠 SO MESSY!' },
  'Z':   { coins: 1,  color: '#f03e3e', shadow: '#4a0404', tag: '🤡 EPIC FAIL!' },
  '-Z':  { coins: 0,  color: '#ff2a55', shadow: '#3d0010', tag: '💀 TOTAL DISASTER!!', funny: true }
};

function getGradeMeta(g) {
  return GRADE_TABLE[g] || GRADE_TABLE['C'];
}

function resolveCookingResult(picked, mode, targetRecipe) {
  const s = new Set(picked);
  const oddCount = picked.filter(id => ODD_SET.has(id)).length;
  const hasBoom = s.has('gunpowder') || s.has('tnt') || s.has('lava');

  if (picked.length === 0) {
    return { id: 'empty', name: 'Empty Plate', ico: '🍽️', color: '#ced4da', grade: 'F', coins: GRADE_TABLE['F'].coins, matchedTarget: false };
  }
  if (hasBoom && mode === 'hot') {
    const g = oddCount >= 2 ? '-Z' : 'Z';
    return { id: 'burnt', name: 'Smoky Burnt Crisp!', ico: '💨', color: '#495057', grade: g, coins: GRADE_TABLE[g].coins, matchedTarget: false };
  }
  if (oddCount > 0) {
    const g = oddCount >= 2 ? '-Z' : 'Z';
    return { id: 'mystery_mess', name: 'Goofy Mystery Mess!', ico: '🫠', color: '#82c91e', isMess: true, grade: g, coins: GRADE_TABLE[g].coins, matchedTarget: false };
  }

  const matchRatio = (req) => req.filter(r => s.has(r)).length / req.length;

  const cakeM = matchRatio(['milk', 'sugar', 'egg', 'wheat']);
  const pizzaM = matchRatio(['dough', 'tomato', 'cheese']);
  const iceM = matchRatio(['milk', 'ice', 'sugar']);
  const lemM = matchRatio(['lemon', 'water', 'sugar']);
  const shakeM = matchRatio(['milk', 'ice', 'berry', 'sugar']);

  let res = null;
  let wrongTemp = false;
  if (cakeM >= 0.75) {
    if (mode === 'hot') res = { id: 'cake', name: s.has('cocoa') ? 'Chocolate Cake!' : 'Delicious Cake!', ico: '🎂', color: '#ff8fab' };
    else { res = { id: 'frozen_dough', name: 'Frozen Cake Dough!', ico: '🧊', color: '#a5f3fc' }; wrongTemp = true; }
  } else if (pizzaM >= 0.66) {
    if (mode === 'hot') res = { id: 'pizza', name: 'Hot Cheesy Pizza!', ico: '🍕', color: '#ff922b' };
    else { res = { id: 'frozen_pizza', name: 'Frozen Pizza Block!', ico: '🧊', color: '#74c0fc' }; wrongTemp = true; }
  } else if (shakeM >= 0.75) {
    if (mode === 'cold') res = { id: 'milkshake', name: 'Berry Milkshake!', ico: '🥤', color: '#f783ac' };
    else { res = { id: 'mystery_mess', name: 'Hot Berry Mystery Mess!', ico: '🫠', color: '#e599f7', isMess: true }; wrongTemp = true; }
  } else if (iceM >= 1.0) {
    if (mode === 'cold') res = { id: 'icecream', name: s.has('cocoa') ? 'Choco Ice Cream!' : 'Ice Cream!', ico: '🍦', color: '#74c0fc' };
    else { res = { id: 'mystery_mess', name: 'Hot Melted Mystery Mess!', ico: '🫠', color: '#ffd8a8', isMess: true }; wrongTemp = true; }
  } else if (lemM >= 0.66 && s.has('lemon')) {
    if (mode === 'cold') res = { id: 'lemonade', name: 'Ice-Cold Lemonade!', ico: '🍋', color: '#ffe066' };
    else { res = { id: 'lemon_tea', name: 'Hot Sour Lemon Tea!', ico: '☕', color: '#fcc419' }; wrongTemp = true; }
  } else if ((s.has('milk') && (s.has('wheat') || s.has('dough'))) || (s.has('milk') && s.has('sugar'))) {
    res = mode === 'hot'
      ? { id: 'mystery_mess', name: 'Sweet Mystery Mess!', ico: '🫠', color: '#ffe8cc', isMess: true }
      : { id: 'cold_milk', name: 'Sweet Cold Milk!', ico: '🥛', color: '#e7f5ff' };
  } else if (s.has('egg') && mode === 'hot') {
    res = { id: 'omelette', name: 'Fluffy Omelette!', ico: '🍳', color: '#ffd43b' };
  } else if (s.has('tomato') && mode === 'hot') {
    res = { id: 'soup', name: 'Warm Tomato Soup!', ico: '🍲', color: '#ff6b6b' };
  } else if (s.has('ice') && mode === 'cold') {
    res = s.has('sugar')
      ? { id: 'shaved_ice', name: 'Sweet Shaved Ice!', ico: '🍧', color: '#99e9f2' }
      : { id: 'ice_water', name: 'Chilly Ice Water!', ico: '🧊', color: '#a5f3fc' };
  } else {
    res = mode === 'hot'
      ? { id: 'mystery_mess', name: 'Steaming Mystery Mess!', ico: '🫠', color: '#e9c46a', isMess: true }
      : { id: 'mystery_mess', name: 'Icy Mystery Mess!', ico: '🧊', color: '#90e0ef', isMess: true };
  }

  const matchedTarget = targetRecipe && res.id === targetRecipe.id;
  if (matchedTarget) {
    const perfect = targetRecipe.req.every(r => s.has(r)) && picked.length <= targetRecipe.req.length + 1;
    const g = perfect ? 'A++' : 'A+';
    return { ...res, grade: g, coins: GRADE_TABLE[g].coins, matchedTarget: true };
  }
  if (res.isMess) {
    const g = wrongTemp ? '-Z' : 'S';
    return { ...res, grade: g, coins: GRADE_TABLE[g].coins, matchedTarget: false };
  }
  if (wrongTemp) {
    return { ...res, grade: 'F', coins: GRADE_TABLE['F'].coins, matchedTarget: false };
  }
  if (['cake', 'pizza', 'icecream', 'lemonade', 'milkshake'].includes(res.id)) {
    return { ...res, grade: 'A', coins: GRADE_TABLE['A'].coins, matchedTarget: false };
  }
  if (['omelette', 'soup', 'shaved_ice', 'cold_milk'].includes(res.id)) {
    return { ...res, grade: 'B+', coins: GRADE_TABLE['B+'].coins, matchedTarget: false };
  }
  if (['lemon_tea', 'ice_water'].includes(res.id)) {
    return { ...res, grade: 'C+', coins: GRADE_TABLE['C+'].coins, matchedTarget: false };
  }
  return { ...res, grade: 'D', coins: GRADE_TABLE['D'].coins, matchedTarget: false };
}

function resolveBrewingResult(picked, targetPotion) {
  const s = new Set(picked);
  const oddCount = picked.filter(id => ODD_SET.has(id)).length;
  const hasBoom = s.has('gunpowder') || s.has('tnt') || s.has('lava');
  if (picked.length === 0) {
    return { id: 'water', name: 'Plain Cauldron Water', ico: '💧', color: '#4dabf7', effect: 'none', grade: 'F', coins: GRADE_TABLE['F'].coins, matchedTarget: false };
  }
  if (oddCount > 0) {
    const g = (oddCount >= 2 || hasBoom) ? '-Z' : 'Z';
    return { id: 'fizzy', name: g === '-Z' ? 'Disaster Cauldron Sludge!' : 'Fizzy Mystery Brew!', ico: g === '-Z' ? '💀' : '🫧', color: '#ae3ec9', effect: 'fizzy', grade: g, coins: GRADE_TABLE[g].coins, matchedTarget: false };
  }
  const matchRatio = (req) => req.filter(r => s.has(r)).length / req.length;
  let best = null;
  let bestScore = 0;
  for (const r of BREW_RECIPES) {
    const sc = matchRatio(r.req);
    if (sc >= 0.66 && sc > bestScore) { bestScore = sc; best = r; }
  }
  if (best) {
    const matchedTarget = targetPotion && best.id === targetPotion.id;
    const perfect = matchedTarget && bestScore >= 1.0 && picked.length <= best.req.length + 1;
    const g = perfect ? 'A++' : (matchedTarget ? 'A+' : 'A');
    return {
      id: best.id, name: best.name + '!', ico: best.ico, color: best.color, effect: best.effect,
      grade: g, coins: GRADE_TABLE[g].coins, matchedTarget
    };
  }
  if (s.has('sugar') && s.has('honey')) {
    return { id: 'candy', name: 'Hyper Candy Potion!', ico: '🍬', color: '#ff8787', effect: 'speed', grade: 'B+', coins: GRADE_TABLE['B+'].coins, matchedTarget: false };
  }
  if (s.has('slimeball') || s.has('mushroom')) {
    return { id: 'shroom', name: 'Bouncy Shroom Brew!', ico: '🍄', color: '#69db7c', effect: 'tiny', grade: 'B', coins: GRADE_TABLE['B'].coins, matchedTarget: false };
  }
  if (s.has('glowstone') || s.has('blaze_powder')) {
    return { id: 'spark', name: 'Sparkler Potion!', ico: '✨', color: '#ffe066', effect: 'glowing', grade: 'B-', coins: GRADE_TABLE['B-'].coins, matchedTarget: false };
  }
  return { id: 'bubbly', name: 'Bubbly Magic Mix!', ico: '🧪', color: '#74c0fc', effect: 'glowing', grade: 'C+', coins: GRADE_TABLE['C+'].coins, matchedTarget: false };
}

/* ================================================================== */
/* TEXTURE HELPERS (Pixel/Blocky Minecraft Style)                      */
/* ================================================================== */
function makeFurnaceTextures(cold) {
  const mk = (draw) => {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
    const c = cv.getContext('2d');
    draw(c);
    const t = new THREE.CanvasTexture(cv);
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter;
    return t;
  };
  const baseCols = cold
    ? ['#4ea8de', '#64dfdf', '#3a86ff', '#72efdd']
    : ['#7b7f85', '#686c72', '#8c9096', '#5c6066'];
  const drawStone = (c) => {
    c.fillStyle = baseCols[0]; c.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        c.fillStyle = baseCols[(x * 3 + y * 5) % baseCols.length];
        c.fillRect(x * 8 + 1, y * 8 + 1, 6, 6);
      }
    }
    c.strokeStyle = cold ? '#1d4e89' : '#3d4045';
    c.lineWidth = 2; c.strokeRect(1, 1, 62, 62);
  };
  const sideTex = mk(drawStone);
  const topTex = mk((c) => {
    drawStone(c);
    c.fillStyle = cold ? '#caf0f8' : '#4a4e54';
    c.fillRect(10, 10, 44, 44);
    c.strokeStyle = cold ? '#0077b6' : '#2b2e33';
    c.lineWidth = 3; c.strokeRect(10, 10, 44, 44);
    if (cold) {
      // Pixel snowflake on top
      c.fillStyle = '#00b4d8';
      c.fillRect(30, 16, 4, 32); c.fillRect(16, 30, 32, 4);
      c.fillRect(21, 21, 4, 4); c.fillRect(39, 39, 4, 4);
      c.fillRect(39, 21, 4, 4); c.fillRect(21, 39, 4, 4);
    }
  });
  const frontTex = mk((c) => {
    drawStone(c);
    // Top oven slot
    c.fillStyle = cold ? '#023e8a' : '#22252a';
    c.fillRect(10, 10, 44, 18);
    // Grate bars
    c.fillStyle = cold ? '#90e0ef' : '#5c6066';
    for (let x = 16; x <= 44; x += 10) c.fillRect(x, 12, 4, 14);
    // Bottom firebox / ice chamber
    c.fillStyle = cold ? '#03045e' : '#1b1d21';
    c.fillRect(12, 36, 40, 20);
    // Glowing fire or icy frost inside
    c.fillStyle = cold ? '#00f5d4' : '#ff6b00';
    c.fillRect(16, 42, 32, 12);
    c.fillStyle = cold ? '#caf0f8' : '#ffd43b';
    c.fillRect(22, 46, 20, 8);
  });
  const sM = new THREE.MeshLambertMaterial({ map: sideTex });
  const tM = new THREE.MeshLambertMaterial({ map: topTex });
  const fM = new THREE.MeshLambertMaterial({ map: frontTex });
  return [sM, sM, tM, sM, fM, sM];
}

function makeSpriteCard(ico, label, bg = '#151b2e', border = '#ffd43b', depthTest = false) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = bg;
  c.fillRect(4, 4, 248, 120);
  c.strokeStyle = border; c.lineWidth = 8;
  c.strokeRect(4, 4, 248, 120);
  c.font = 'bold 54px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(ico, 128, 48);
  c.fillStyle = '#ffffff'; c.font = 'bold 22px sans-serif';
  c.fillText(label, 128, 98);
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.NearestFilter;
  const mat = new THREE.SpriteMaterial({ map: t, transparent: true, depthTest });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(2.3, 1.15, 1);
  if (!depthTest) sp.renderOrder = 99;
  return sp;
}

/* ================================================================== */
/* MAIN CLASSROOM SYSTEM                                               */
/* ================================================================== */

function makePixelTex(drawFn, repX = 1, repY = 1, size = 32) {
  const cv = document.createElement('canvas');
  cv.width = size; cv.height = size;
  drawFn(cv.getContext('2d'), size);
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  if (repX !== 1 || repY !== 1) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repX, repY);
  }
  return t;
}

function makeWoodPlankMat(baseHex, lineHex, grainHex, repX = 1, repY = 1) {
  const tex = makePixelTex((c, s) => {
    c.fillStyle = baseHex; c.fillRect(0, 0, s, s);
    c.fillStyle = grainHex;
    for (let y = 0; y < s; y += 2) {
      for (let x = 0; x < s; x += 4) {
        if ((x * 7 + y * 13) % 5 === 0) c.fillRect(x, y, 3, 1);
      }
    }
    c.fillStyle = lineHex;
    for (let y = 0; y < s; y += 8) c.fillRect(0, y, s, 1);
    for (let row = 0; row < 4; row++) {
      const vx = ((row * 13 + 7) % (s - 4)) + 2;
      c.fillRect(vx, row * 8, 1, 8);
    }
  }, repX, repY);
  return new THREE.MeshLambertMaterial({ map: tex });
}

function makeBookshelfMat() {
  const tex = makePixelTex((c, s) => {
    c.fillStyle = '#5c3a1e'; c.fillRect(0, 0, s, s);
    c.fillStyle = '#2b180b'; c.fillRect(2, 4, s - 4, 10); c.fillRect(2, 18, s - 4, 10);
    const cols = ['#c92a2a', '#2b8a3e', '#1971c2', '#e67700', '#862e9c', '#d9480f', '#0b7285'];
    for (let row = 0; row < 2; row++) {
      const y0 = row === 0 ? 5 : 19;
      for (let x = 3; x < s - 4; x += 4) {
        c.fillStyle = cols[(x + row * 3) % cols.length];
        const h = 7 + ((x * 3 + row) % 3);
        c.fillRect(x, y0 + (9 - h), 3, h);
      }
    }
  }, 1, 1);
  return new THREE.MeshLambertMaterial({ map: tex });
}

function makeMossyStoneMat(repX = 1, repY = 1) {
  const tex = makePixelTex((c, s) => {
    c.fillStyle = '#495057'; c.fillRect(0, 0, s, s);
    const cols = ['#565e66', '#3d4349', '#616972', '#2f452d', '#3a5735'];
    for (let row = 0; row < 4; row++) {
      const off = (row % 2) * 8;
      for (let col = 0; col < 2; col++) {
        const bx = (col * 16 + off) % s;
        const by = row * 8;
        c.fillStyle = cols[(row * 5 + col * 3) % cols.length];
        c.fillRect(bx + 1, by + 1, 14, 6);
        if ((row + col) % 2 === 0) {
          c.fillStyle = '#2d4f28';
          c.fillRect(bx + 2, by + 5, 5, 2);
        }
      }
    }
    c.fillStyle = '#24292e';
    for (let y = 0; y < s; y += 8) c.fillRect(0, y, s, 1);
  }, repX, repY);
  return new THREE.MeshLambertMaterial({ map: tex });
}

function makeForestMat(baseHex, speck1, speck2, repX = 4, repY = 4) {
  const tex = makePixelTex((c, s) => {
    c.fillStyle = baseHex; c.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 2) {
      for (let x = 0; x < s; x += 2) {
        const h = (x * 11 + y * 17) % 9;
        if (h === 0) { c.fillStyle = speck1; c.fillRect(x, y, 2, 2); }
        else if (h === 4) { c.fillStyle = speck2; c.fillRect(x, y, 2, 2); }
      }
    }
  }, repX, repY);
  return new THREE.MeshLambertMaterial({ map: tex });
}


function makeFloatTextMat(text, color) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
  const c = cv.getContext('2d');
  c.font = 'bold 40px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = color; c.fillText(text, 128, 34);
  const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter;
  return new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false });
}

function makeSlenderNoteMat(line1, line2) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 160;
  const c = cv.getContext('2d');
  c.fillStyle = '#ece6d4'; c.fillRect(0, 0, 128, 160);
  c.fillStyle = 'rgba(0,0,0,0.08)';
  for (let i = 0; i < 18; i++) c.fillRect((i * 19) % 120, (i * 29) % 150, 12, 4);
  c.strokeStyle = '#1a1a1a'; c.lineWidth = 4; c.strokeRect(4, 4, 120, 152);
  c.fillStyle = '#111'; c.font = 'bold 18px monospace'; c.textAlign = 'center';
  c.fillText(line1, 64, 38);
  // Iconic circle-X scrawl
  c.beginPath(); c.arc(64, 82, 24, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.moveTo(42, 60); c.lineTo(86, 104); c.moveTo(86, 60); c.lineTo(42, 104); c.stroke();
  c.font = 'bold 16px monospace';
  c.fillText(line2, 64, 136);
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.NearestFilter;
  return new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide });
}


function makeOakPlankMat(repX = 2, repY = 2) {
  return makeWoodPlankMat('#b3844c', '#664521', '#9e703c', repX, repY);
}

function makeBirchSlattedMat() {
  const tex = makePixelTex((ctx, s) => {
    ctx.fillStyle = '#d6c79c'; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#c4b384';
    for (let y = 0; y < s; y += 4) ctx.fillRect(0, y, s, 1);
    // Vertical birch slats with thin dark gaps (episode wardrobe, b18)
    ctx.fillStyle = '#6b5a36';
    for (let x = 5; x < s; x += 6) ctx.fillRect(x, 0, 1, s);
    ctx.fillStyle = '#e6dab2';
    for (let x = 1; x < s; x += 6) ctx.fillRect(x, 0, 2, s);
    ctx.strokeStyle = '#8b774e'; ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, s - 1, s - 1);
  }, 1, 1, 32);
  return new THREE.MeshLambertMaterial({ map: tex });
}

function makeCobbleDirtClearingMat(repX = 8, repY = 8) {
  const tex = makePixelTex((ctx, s) => {
    ctx.fillStyle = '#bcc2c7'; ctx.fillRect(0, 0, s, s);
    // Cobblestone / gravel speckles
    for (let i = 0; i < 64; i++) {
      const x = (i * 11) % s, y = (i * 7 + (i >> 2) * 3) % s;
      ctx.fillStyle = i % 3 === 0 ? '#9fa6ad' : (i % 3 === 1 ? '#d5dade' : '#8e959c');
      ctx.fillRect(x, y, 2, 2);
    }
    // Signature Platabush orange-brown coarse-dirt patches
    ctx.fillStyle = '#a06839';
    ctx.fillRect(4, 5, 6, 6);
    ctx.fillRect(20, 18, 7, 6);
    ctx.fillStyle = '#b97e4a';
    ctx.fillRect(5, 6, 3, 3);
    ctx.fillRect(22, 19, 3, 3);
    ctx.fillStyle = '#7c4c26';
    ctx.fillRect(8, 9, 2, 2);
    ctx.fillRect(20, 22, 2, 2);
  }, repX, repY, 32);
  return new THREE.MeshLambertMaterial({ map: tex });
}

function makeLightCobbleMat(repX = 2, repY = 2) {
  const tex = makePixelTex((ctx, s) => {
    ctx.fillStyle = '#b9bfc4'; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#9aa1a8';
    for (let y = 0; y < s; y += 8) {
      ctx.fillRect(0, y, s, 1);
      const off = (y % 16 === 0) ? 0 : 4;
      for (let x = off; x < s; x += 8) ctx.fillRect(x, y, 1, 8);
    }
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = i % 2 ? '#cfd5da' : '#8f969d';
      ctx.fillRect((i * 9) % s, (i * 13) % s, 3, 2);
    }
  }, repX, repY, 32);
  return new THREE.MeshLambertMaterial({ map: tex });
}

function makeIronDoorMat() {
  const tex = makePixelTex((ctx, s) => {
    ctx.fillStyle = '#d4dae0'; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#8b939c'; ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, s - 2, s - 2);
    ctx.fillStyle = '#adb5bd';
    ctx.fillRect(4, 4, s - 8, 10);
    ctx.fillRect(4, 18, s - 8, 10);
    ctx.fillStyle = '#495057';
    ctx.fillRect(6, 6, 8, 6);
    ctx.fillRect(18, 6, 8, 6);
    ctx.fillStyle = '#2b3035';
    ctx.fillRect(s - 6, 15, 3, 3);
  }, 1, 1, 32);
  return new THREE.MeshLambertMaterial({ map: tex });
}

function makeNetherPortalMat() {
  const tex = makePixelTex((ctx, s) => {
    ctx.fillStyle = '#5f1db8'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 48; i++) {
      const x = (i * 7) % s, y = (i * 11 + (i >> 2) * 3) % s;
      ctx.fillStyle = i % 3 === 0 ? '#a855f7' : (i % 3 === 1 ? '#d8b4fe' : '#3b0764');
      ctx.fillRect(x, y, 4, 5);
    }
    ctx.fillStyle = 'rgba(233,213,255,0.45)';
    ctx.fillRect(6, 4, 6, 24);
    ctx.fillRect(18, 2, 5, 26);
  }, 1, 2, 32);
  return new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
}

function makeStoneBrickMat(repX = 4, repY = 1) {
  const tex = makePixelTex((ctx, s) => {
    ctx.fillStyle = '#7e848c'; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#5a6068';
    for (let y = 0; y < s; y += 8) {
      ctx.fillRect(0, y, s, 1);
      const off = (y % 16 === 0) ? 0 : 8;
      for (let x = off; x < s; x += 16) ctx.fillRect(x, y, 1, 8);
    }
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 2 ? '#9197a0' : '#6b7178';
      ctx.fillRect((i * 11) % s, (i * 7) % s, 4, 3);
    }
  }, repX, repY, 32);
  return new THREE.MeshLambertMaterial({ map: tex });
}

function makeHangingBatMesh() {
  // Blocky grey Minecraft bat hanging upside-down on oak fence post (Platabush b11 & b13!)
  const g = new THREE.Group();
  const darkGrey = new THREE.MeshLambertMaterial({ color: 0x4b525c });
  const lightGrey = new THREE.MeshLambertMaterial({ color: 0x6f7782 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x16181d });
  // Folded wings + body hanging downward from (0,0,0)
  const feet = new THREE.Mesh(BOX, lightGrey); feet.scale.set(0.18, 0.14, 0.12); feet.position.set(0, -0.07, 0); g.add(feet);
  const body = new THREE.Mesh(BOX, darkGrey); body.scale.set(0.36, 0.52, 0.24); body.position.set(0, -0.38, 0); g.add(body);
  const wingL = new THREE.Mesh(BOX, lightGrey); wingL.scale.set(0.12, 0.48, 0.26); wingL.position.set(-0.22, -0.36, 0); g.add(wingL);
  const wingR = new THREE.Mesh(BOX, lightGrey); wingR.scale.set(0.12, 0.48, 0.26); wingR.position.set( 0.22, -0.36, 0); g.add(wingR);
  // Upside-down blocky bat head with pointy ears
  const head = new THREE.Mesh(BOX, lightGrey); head.scale.set(0.28, 0.26, 0.26); head.position.set(0, -0.74, 0.04); g.add(head);
  const earL = new THREE.Mesh(BOX, darkGrey); earL.scale.set(0.08, 0.14, 0.06); earL.position.set(-0.10, -0.90, 0.04); g.add(earL);
  const earR = new THREE.Mesh(BOX, darkGrey); earR.scale.set(0.08, 0.14, 0.06); earR.position.set( 0.10, -0.90, 0.04); g.add(earR);
  const eL = new THREE.Mesh(BOX, eyeMat); eL.scale.set(0.05, 0.05, 0.04); eL.position.set(-0.06, -0.74, 0.18); g.add(eL);
  const eR = new THREE.Mesh(BOX, eyeMat); eR.scale.set(0.05, 0.05, 0.04); eR.position.set( 0.06, -0.74, 0.18); g.add(eR);
  return g;
}

function makeOakDoorMat() {
  const tex = makePixelTex((ctx, s) => {
    ctx.fillStyle = '#9e703c'; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#5c3c1b'; ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, s - 2, s - 2);
    // 4-pane top window matching Platabush Granny doors
    ctx.fillStyle = '#3b2611';
    ctx.fillRect(5, 4, 9, 5); ctx.fillRect(18, 4, 9, 5);
    ctx.fillRect(5, 11, 9, 5); ctx.fillRect(18, 11, 9, 5);
    ctx.fillStyle = '#755029';
    ctx.fillRect(5, 19, 22, 9);
    ctx.fillStyle = '#222';
    ctx.fillRect(s - 6, 16, 3, 3);
  }, 1, 1, 32);
  return new THREE.MeshLambertMaterial({ map: tex });
}

function makeSignPlaneMat(text, sub = '', drawTrees = false, bg = '#f1f3f5', fg = '#151518') {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#343a40'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, 250, 122);
  if (drawTrees) {
    ctx.strokeStyle = '#151518'; ctx.lineWidth = 4;
    for (const tx of [28, 228]) {
      ctx.beginPath(); ctx.moveTo(tx, 116); ctx.lineTo(tx, 24); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(tx, 52); ctx.lineTo(tx - 16, 32); ctx.moveTo(tx, 46); ctx.lineTo(tx + 15, 28);
      ctx.moveTo(tx, 76); ctx.lineTo(tx - 14, 62); ctx.moveTo(tx, 70); ctx.lineTo(tx + 14, 56); ctx.stroke();
    }
  }
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 38px Georgia, serif';
  ctx.fillText(text, 128, sub ? 48 : 66);
  if (sub) {
    ctx.font = 'bold 26px monospace';
    ctx.fillStyle = '#c92a2a';
    ctx.fillText(sub, 128, 94);
  }
  const tex = new THREE.CanvasTexture(cv);
  return new THREE.MeshBasicMaterial({ map: tex });
}

function makeGrannyGownTex() {
  // White nightgown with soft grey mottling (ref03 / b19)
  return makePixelTex((ctx, s) => {
    ctx.fillStyle = '#e6e8ea'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#d3d6d9' : (i % 3 === 1 ? '#f4f5f6' : '#c6cace');
      ctx.fillRect((i * 7) % s, (i * 11) % s, 3, 3);
    }
  }, 1, 1, 32);
}

function makeGrannyFaceMats() {
  // Platabush Granny (ref03, b19): clean blocky Minecraft head, weathered grey face,
  // dark-grey messy hair framing top & sides, glowing bright red square eyes with tiny dark pupils,
  // dark grimace mouth & chin shadow.
  const faceTex = makePixelTex((ctx, s) => {
    ctx.fillStyle = '#9c9a96'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 48; i++) {
      ctx.fillStyle = i % 2 ? '#8f8d89' : '#a9a7a2';
      ctx.fillRect((i * 7) % s, (i * 11) % s, 2, 2);
    }
    // Messy dark-grey hair framing top & both edges (like ref03)
    ctx.fillStyle = '#464440';
    ctx.fillRect(0, 0, s, 4);
    ctx.fillRect(0, 0, 5, s);
    ctx.fillRect(s - 4, 0, 4, 22);
    ctx.fillStyle = '#686560';
    ctx.fillRect(1, 3, 2, 8); ctx.fillRect(3, 14, 2, 10);
    ctx.fillRect(8, 0, 3, 5); ctx.fillRect(15, 0, 2, 6); ctx.fillRect(23, 0, 3, 5);
    ctx.fillStyle = '#33312e';
    ctx.fillRect(0, 8, 3, 6); ctx.fillRect(s - 3, 6, 3, 7);
    ctx.fillRect(13, 3, 2, 4); ctx.fillRect(20, 3, 2, 5);
    // Bright glowing red square eyes with tiny dark center (ref03)
    ctx.fillStyle = '#ff1c1c';
    ctx.fillRect(7, 11, 7, 7); ctx.fillRect(19, 11, 7, 7);
    ctx.fillStyle = '#4a0000';
    ctx.fillRect(10, 14, 2, 2); ctx.fillRect(22, 14, 2, 2);
    // Dark grimace mouth + shadow under chin
    ctx.fillStyle = '#292624';
    ctx.fillRect(9, 22, 14, 4);
    ctx.fillStyle = '#4f4a45';
    ctx.fillRect(11, 26, 10, 6);
    ctx.fillStyle = '#242220';
    ctx.fillRect(13, 27, 6, 5);
  }, 1, 1, 32);

  const hairTex = makePixelTex((ctx, s) => {
    // Mottled dark-grey hair with light-grey streaks (ref03 & b19 back/sides of head)
    ctx.fillStyle = '#4b4945'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#787570' : (i % 3 === 1 ? '#363431' : '#5e5b56');
      ctx.fillRect((i * 5) % s, (i * 3) % s, 3, 5);
    }
    ctx.fillStyle = '#8b8882';
    ctx.fillRect(5, 2, 2, 24); ctx.fillRect(15, 0, 2, 26); ctx.fillRect(24, 3, 2, 22);
  }, 1, 1, 32);

  const faceMat = new THREE.MeshBasicMaterial({ map: faceTex });
  const hairMat = new THREE.MeshLambertMaterial({ map: hairTex, emissive: 0x1e1d1b });
  return {
    headMats: [hairMat, hairMat, hairMat, hairMat, faceMat, hairMat],
    hairMat
  };
}

function makeSlenderSuitMat() {
  const tex = makePixelTex((ctx, s) => {
    ctx.fillStyle = '#0e1016'; ctx.fillRect(0, 0, s, s);
    // Subtle dark suit lapels
    ctx.fillStyle = '#1b1f2a';
    ctx.fillRect(8, 0, 4, 18); ctx.fillRect(20, 0, 4, 18);
    // White dress shirt V-collar
    ctx.fillStyle = '#f8f9fa';
    ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(21, 0); ctx.lineTo(16, 15); ctx.closePath(); ctx.fill();
    // Bright red necktie
    ctx.fillStyle = '#e02424';
    ctx.fillRect(14, 1, 4, 4);
    ctx.fillRect(15, 5, 2, 16);
    ctx.fillRect(14, 19, 4, 3);
    // Suit buttons
    ctx.fillStyle = '#2d3340';
    ctx.fillRect(15, 24, 2, 2); ctx.fillRect(15, 28, 2, 2);
  }, 1, 1, 32);
  return new THREE.MeshLambertMaterial({ map: tex });
}

function makeDiscoBeamsGroup(rayCount, rayLen, tipRadius, endRadius) {
  const grp = new THREE.Group();
  const cols = [0xff2a85, 0x00f5d4, 0xffe066, 0xb53cff, 0x51cf66, 0xff922b, 0x4dabf7, 0xffffff];
  const outerGeo = new THREE.ConeGeometry(endRadius, rayLen, 8, 1, true);
  // Tip at origin (0,0,0), flaring outward along +Y
  outerGeo.translate(0, -rayLen / 2, 0);
  outerGeo.rotateX(Math.PI);
  const coreGeo = new THREE.ConeGeometry(tipRadius, rayLen * 0.94, 6, 1, true);
  coreGeo.translate(0, -rayLen * 0.47, 0);
  coreGeo.rotateX(Math.PI);
  const up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();
  const mats = [];
  for (let i = 0; i < rayCount; i++) {
    // Fibonacci hemisphere/sphere distribution biased slightly outward & downward so beams sweep walls, floor & desks!
    const t = (i + 0.5) / rayCount;
    const y = 0.08 - t * 0.98; // sweeps walls, desks & floor without poking through walls
    const r = Math.sqrt(Math.max(0.05, 1 - y * y));
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    dir.set(Math.cos(theta) * r, y, Math.sin(theta) * r).normalize();
    const col = cols[i % cols.length];
    const outerMat = new THREE.MeshBasicMaterial({
      color: col, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.48, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
    });
    const beam = new THREE.Group();
    beam.add(new THREE.Mesh(outerGeo, outerMat));
    beam.add(new THREE.Mesh(coreGeo, coreMat));
    beam.quaternion.setFromUnitVectors(up, dir);
    grp.add(beam);
    mats.push({ outerMat, coreMat, idx: i });
  }
  grp.userData.beamMats = mats;
  grp.visible = false;
  return grp;
}

export function createClassroomSystem(M, Coop, ctx) {
  const { scene, G, W } = M;
  const audio = new ClassroomAudio();

  const DESK_SLOTS = [
    { x: -12.6, z: -12.5 }, { x: -9.2, z: -12.5 }, { x: -5.8, z: -12.5 },
    { x: -12.6, z: -8.9  }, { x: -9.2, z: -8.9  }, { x: -5.8, z: -8.9  },
    // Overflow desks for >6 players in co-op
    { x: -12.6, z: -5.3, extra: true }, { x: -9.2, z: -5.3, extra: true },
    { x: -5.8,  z: -5.3, extra: true }, { x: -4.4, z: -5.3, extra: true }
  ];
  const BOARD_POS = { x: -9, z: -19.2 };
  const DISCO_BTN_POS = { x: -4.3, z: -12.5 };

  const st = {
    root: null,
    // Disco
    discoOn: false,
    discoRig: null,
    discoBall: null,
    discoLight: null,
    discoLamps: [],
    discoOrbs: [],
    discoBeams: null,
    discoSpots: [],
    discoWallDots: [],
    lightDimScale: 1,
    discoY: 7.55,
    discoAngle: 0,
    discoBtnTop: null,
    // Blackboard
    boardCanvas: null,
    boardCtx: null,
    boardTex: null,
    // Lesson state
    lesson: null, // { id, type: 'cooking'|'brewing'|'horror', subId, title, ico, mode, deskMap }
    lessonGroup: null,
    myDeskIdx: -1,
    myStation: null, // { type, group, mode, leverPivot, furnaceMesh, liquidMesh, bucketGroup, ... }
    myMarker: null,
    // Local minigame
    phase: 'idle', // idle | lever | pouring | picking | cooking | result | horror
    pool: [],
    poolIdx: 0,
    picked: [],
    pourT: 0,
    cookT: 0,
    headSprite: null,
    headSpriteLife: 0,
    // Active potion visual effect
    potionEffect: null, // { type, left, origScale }
    effectParticles: [],
    // Horror mini-level
    horror: null, // { kind: 'granny'|'slender', group, items, collected, total, timer, enemy, enemyPos, exitPos, savedPos, savedBg, savedFog }
    scareFx: (() => { try { return localStorage.getItem('msp_scare_fx') !== '0'; } catch { return true; } })(),
    // Grades received in this lesson
    grades: []
  };

  function getCharName() {
    return (M.playerMesh && M.playerMesh()?.userData?.name) || '';
  }
  function isTeacher() {
    return getCharName() === 'Herobrine';
  }
  function awardCoins(n, label) {
    if (!n || n <= 0) return;
    if (M.addLocalCoins) M.addLocalCoins(n);
    else {
      G.coins = (G.coins || 0) + n;
      G.totalCoins = (G.totalCoins || 0) + n;
      M.updateHud && M.updateHud();
    }
    if (label && M.toast) M.toast(label);
  }

  /* ---- CSS & DOM UI ---- */
  if (!document.getElementById('msp-classroom-style')) {
    const el = document.createElement('style');
    el.id = 'msp-classroom-style';
    el.textContent = `
#classActions{
  position:fixed;right:14px;bottom:72px;z-index:26;display:flex;flex-direction:column;gap:7px;align-items:flex-end;
  pointer-events:none;
}
#classActions button{pointer-events:auto;}
#classActions.in-touch{bottom:256px;}
.cls-btn{
  padding:9px 14px;border-radius:13px;border:2px solid rgba(255,255,255,.38);
  font-weight:900;font-size:13px;cursor:pointer;color:#fff;
  box-shadow:0 4px 14px rgba(0,0,0,.45);user-select:none;white-space:nowrap;
}
.cls-btn.disco{background:linear-gradient(180deg,#d633ff,#7a12b8);}
.cls-btn.disco.on{background:linear-gradient(180deg,#ff4da6,#b81260);box-shadow:0 0 16px rgba(255,77,166,.6);}
.cls-btn.board{background:linear-gradient(180deg,#2ecc71,#1a8f4c);color:#042410;}
.cls-btn.end{background:linear-gradient(180deg,#ff6b6b,#b81c1c);}
.cls-btn.station{background:linear-gradient(180deg,#ffa94d,#d96b10);color:#1f0d00;}
.cls-btn.mute{background:rgba(16,22,38,.86);font-size:12px;padding:7px 11px;}
.cls-btn.dance{background:linear-gradient(180deg,#38d9a9,#0ca678);color:#04241a;}

#classPanel{
  position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:30;
  width:min(410px,92vw);padding:12px 14px;border-radius:16px;
  background:rgba(12,17,30,.93);border:2.5px solid #ffd43b;color:#fff;
  box-shadow:0 12px 32px rgba(0,0,0,.6);font-family:inherit;text-align:center;
}
#classPanel{bottom:10px;padding:9px 12px;width:min(380px,88vw);}
#classPanel.in-touch{bottom:auto;top:46px;left:auto;right:10px;transform:none;width:min(320px,54vw);}
.cp-head{font-size:14px;font-weight:900;color:#ffe066;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:8px;}
.cp-sub{font-size:12px;opacity:.88;margin-bottom:8px;}
.cp-item{
  display:flex;align-items:center;justify-content:center;gap:10px;
  padding:8px 10px;margin:6px 0 8px;border-radius:12px;
  background:rgba(255,255,255,.08);border:1.5px solid rgba(255,255,255,.22);
}
.cp-ico{font-size:32px;line-height:1;}
.cp-name{font-size:16px;font-weight:900;}
.cp-row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;}
.cp-btn{
  flex:1;min-width:96px;padding:9px 10px;border-radius:11px;border:2px solid rgba(255,255,255,.28);
  font-weight:900;font-size:13px;cursor:pointer;color:#fff;
}
.cp-btn.yes{background:linear-gradient(180deg,#40c057,#2b8a3e);}
.cp-btn.no{background:linear-gradient(180deg,#ff6b6b,#c92a2a);}
.cp-btn.done{background:linear-gradient(180deg,#ffd43b,#f08c00);color:#201000;}
.cp-btn.hot{background:linear-gradient(180deg,#868e96,#495057);border-color:#ff922b;}
.cp-btn.cold{background:linear-gradient(180deg,#3bc9db,#1971c2);border-color:#a5f3fc;}
.cp-chips{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;margin:6px 0;min-height:22px;}
.cp-chip{padding:2px 7px;border-radius:999px;background:rgba(255,255,255,.14);font-size:11px;font-weight:800;}
.cp-bar{height:14px;border-radius:8px;background:rgba(255,255,255,.14);overflow:hidden;margin:8px 0;}
.cp-bar-fill{height:100%;width:0%;background:linear-gradient(90deg,#ffd43b,#ff922b);transition:width .08s linear;}
.cp-bar-fill.cold{background:linear-gradient(90deg,#74c0fc,#3bc9db);}
.cp-bar-fill.water{background:linear-gradient(90deg,#339af0,#74c0fc);}

#classGradeModal{
  position:fixed;left:50%;top:44%;transform:translate(-50%,-50%);z-index:38;
  width:min(330px,88vw);padding:18px 20px;border-radius:20px;
  background:rgba(14,18,34,.96);border:3px solid #ffd43b;color:#fff;text-align:center;
  box-shadow:0 18px 46px rgba(0,0,0,.65);
}
.cg-grade{font-size:66px;font-weight:900;line-height:1;color:#ffe066;text-shadow:3px 3px 0 #7a2800;margin:4px 0 6px;letter-spacing:1px;}
.cg-grade.funny{display:inline-block;transform:rotate(-7deg);animation:cgWobble .55s ease-in-out infinite alternate;}
@keyframes cgWobble{0%{transform:rotate(-8deg) scale(1.02);}100%{transform:rotate(7deg) scale(1.1);}}
.cg-tag{display:inline-block;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:900;margin-bottom:6px;background:rgba(255,255,255,.12);}
.cls-info{
  padding:8px 13px;border-radius:12px;border:2px solid rgba(255,255,255,.32);
  background:rgba(15,24,38,.86);color:#e7f5ff;font-weight:800;font-size:12px;
  box-shadow:0 4px 12px rgba(0,0,0,.4);
}
#camOverlay{position:fixed;inset:0;pointer-events:none;z-index:40;font-family:"Courier New",monospace;color:#fff;font-weight:bold;text-shadow:1px 1px 0 #000}
#camOverlay.hidden,#slenderDied.hidden{display:none}
#camOverlay .cb{position:absolute;width:9vmin;height:9vmin;border:0.7vmin solid #fff}
#camOverlay .tl{left:7%;top:8%;border-right:0;border-bottom:0}
#camOverlay .tr{right:7%;top:8%;border-left:0;border-bottom:0}
#camOverlay .bl{left:7%;bottom:8%;border-right:0;border-top:0}
#camOverlay .br{right:7%;bottom:8%;border-left:0;border-top:0}
#camOverlay .rec{position:absolute;left:11%;top:10%;font-size:3.2vmin}
#camOverlay .rec b{display:inline-block;width:1.6vmin;height:1.6vmin;border-radius:50%;background:#e03131;margin-left:0.8vmin}
#camOverlay .bat{position:absolute;right:11%;top:10%;width:7vmin;height:3vmin;border:0.5vmin solid #fff;border-radius:0.4vmin}
#camOverlay .bat:after{content:'';position:absolute;right:-1.4vmin;top:0.6vmin;width:0.9vmin;height:1.6vmin;background:#fff}
#camOverlay .bat i{position:absolute;left:0.3vmin;top:0.3vmin;bottom:0.3vmin;width:70%;background:#fff}
#camOverlay .iso{position:absolute;left:0;right:0;bottom:9.5%;text-align:center;font-size:2.8vmin;letter-spacing:0.2vmin}
#slenderDied{position:fixed;left:0;right:0;bottom:6%;text-align:center;z-index:60;pointer-events:none;font-family:"Courier New",monospace;font-weight:bold;font-size:5vmin;color:#111;background:rgba(200,200,200,0.55);padding:1vmin 0;letter-spacing:0.3vmin}
#slenderStatic{
  position:fixed;inset:0;z-index:54;pointer-events:none;opacity:0;transition:opacity .12s;
  background:repeating-linear-gradient(0deg,rgba(255,255,255,.16) 0 2px,rgba(0,0,0,.22) 2px 4px);
  box-shadow:inset 0 0 90px rgba(0,0,0,.92);
}
.cg-title{font-size:17px;font-weight:900;margin:4px 0;}
.cg-coins{font-size:15px;font-weight:900;color:#69db7c;margin:4px 0 10px;}
.cg-peers{font-size:12px;opacity:.85;margin-bottom:10px;}
.cg-ok{padding:9px 22px;border-radius:12px;border:none;background:#40c057;color:#05200b;font-weight:900;font-size:14px;cursor:pointer;}

#horrorHud{
  position:fixed;left:50%;top:50px;transform:translateX(-50%);z-index:29;
  display:flex;align-items:center;gap:10px;padding:7px 14px;border-radius:14px;
  background:rgba(12,8,18,.9);border:2px solid #ff6b6b;color:#fff;font-weight:900;font-size:13px;
  flex-wrap:wrap;justify-content:center;max-width:94vw;
}
#horrorHud button{
  padding:4px 9px;border-radius:9px;border:1.5px solid rgba(255,255,255,.3);
  background:rgba(255,255,255,.12);color:#fff;font-weight:800;font-size:11px;cursor:pointer;
}
#pixelScare{
  position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;
  background:radial-gradient(circle, rgba(55,6,12,.92) 0%, rgba(6,4,10,.98) 78%);
  pointer-events:none;animation:scarePop .14s ease-out forwards;
}
#pixelScare.hidden{display:none !important;}
@keyframes scarePop{
  0%{transform:scale(.72) rotate(-3deg);opacity:.85;}
  60%{transform:scale(1.05) rotate(1.5deg);opacity:1;}
  100%{transform:scale(1) rotate(0deg);opacity:1;}
}
#pixelScare canvas{image-rendering:pixelated;width:min(340px,72vw);height:min(340px,72vw);border:5px solid #ff3b3b;border-radius:14px;box-shadow:0 0 40px rgba(255,30,30,.55);}
#pixelScare .scare-txt{font-size:30px;font-weight:900;color:#ffe066;text-shadow:3px 3px 0 #b31212;margin-top:12px;letter-spacing:1px;text-align:center;}
body.slender-bw canvas{filter:grayscale(1) contrast(1.15);}
    `;
    document.head.appendChild(el);
  }

  const actionsEl = document.createElement('div');
  actionsEl.id = 'classActions';
  actionsEl.className = 'hidden';
  document.body.appendChild(actionsEl);

  const panelEl = document.createElement('div');
  panelEl.id = 'classPanel';
  panelEl.className = 'hidden';
  document.body.appendChild(panelEl);

  const gradeEl = document.createElement('div');
  gradeEl.id = 'classGradeModal';
  gradeEl.className = 'hidden';
  document.body.appendChild(gradeEl);

  const horrorHudEl = document.createElement('div');
  horrorHudEl.id = 'horrorHud';
  horrorHudEl.className = 'hidden';
  document.body.appendChild(horrorHudEl);

  const scareEl = document.createElement('div');
  scareEl.id = 'pixelScare';
  scareEl.className = 'hidden';
  document.body.appendChild(scareEl);

  const staticEl = document.createElement('div');
  staticEl.id = 'slenderStatic';
  document.body.appendChild(staticEl);

  const camEl = document.createElement('div');
  camEl.id = 'camOverlay';
  camEl.className = 'hidden';
  camEl.innerHTML = '<i class="cb tl"></i><i class="cb tr"></i><i class="cb bl"></i><i class="cb br"></i>' +
    '<span class="rec">REC<b></b></span><span class="bat"><i></i></span>' +
    '<span class="iso">ISO 200 &nbsp;F 2.7 &nbsp;HD 720P &nbsp;30 FPS</span>';
  document.body.appendChild(camEl);
  const diedEl = document.createElement('div');
  diedEl.id = 'slenderDied';
  diedEl.className = 'hidden';
  diedEl.textContent = 'DIED BCAUSE RUN AWAY';
  document.body.appendChild(diedEl);

  let renderHooked = false;
  function ensureRenderHook() {
    if (renderHooked || !scene) return;
    renderHooked = true;
    const prev = scene.onBeforeRender;
    scene.onBeforeRender = function (renderer, ...rest) {
      if (prev) prev.call(this, renderer, ...rest);
      if (ctx.current !== 'school') return;
      if (st.horror) {
        const isGranny = st.horror.kind === 'granny';
        const bgHex = isGranny ? 0x28395c : 0x05080f;
        if (scene.background) scene.background.setHex(bgHex);
        if (renderer && renderer.setClearColor) renderer.setClearColor(bgHex, 1);
        if (scene.fog) {
          scene.fog.color.setHex(bgHex);
          scene.fog.near = isGranny ? 18 : 9;
          scene.fog.far = isGranny ? 62 : 36;
        }
        const sc = isGranny ? 0.36 : 0.24;
        for (const ch of scene.children) {
          if (ch && ch.isLight && !ch.userData._clsOwn) ch.intensity *= sc;
        }
      } else if (st.discoOn) {
        for (const ch of scene.children) {
          if (ch && ch.isLight && !ch.userData._clsOwn) ch.intensity *= 0.16;
        }
      }
    };
  }

  function applySceneLightScale(scale) {
    st.lightDimScale = scale;
    if (!scene || !scene.children) return;
    for (const ch of scene.children) {
      if (!ch || !ch.isLight || ch.userData._clsOwn) continue;
      if (scale < 0.999) {
        if (ch.userData._clsBaseInt === undefined) ch.userData._clsBaseInt = ch.intensity;
        ch.intensity = ch.userData._clsBaseInt * scale;
      } else if (ch.userData._clsBaseInt !== undefined) {
        ch.intensity = ch.userData._clsBaseInt;
        delete ch.userData._clsBaseInt;
      }
    }
  }

  /* ================================================================== */
  /* BLACKBOARD DRAWING (Platabush-style green chalkboard + lesson art)  */
  /* ================================================================== */
  function drawBlackboard(lesson) {
    const c = st.boardCtx;
    if (!c) return;
    if (st.slenderAllFail && !lesson) {
      // Slenderman lesson: white board with red "ALL FAIL" stamp (s12)
      c.fillStyle = '#f4f4f2'; c.fillRect(0, 0, 512, 256);
      c.strokeStyle = '#b9b9b4'; c.lineWidth = 10; c.strokeRect(5, 5, 502, 246);
      c.fillStyle = '#e01010'; c.font = 'bold 64px monospace'; c.textAlign = 'center';
      c.fillText('ALL', 256, 100);
      c.save(); c.translate(256, 175); c.rotate(-0.12);
      c.strokeStyle = '#e01010'; c.lineWidth = 8; c.strokeRect(-110, -48, 220, 90);
      c.fillText('FAIL', 0, 22); c.restore();
      st.boardTex.needsUpdate = true;
      return;
    }
    // Deep chalkboard green
    c.fillStyle = '#1b4b2a';
    c.fillRect(0, 0, 512, 256);
    // Subtle chalk dust texture
    c.fillStyle = 'rgba(255,255,255,0.04)';
    for (let i = 0; i < 40; i++) c.fillRect((i * 37) % 490, (i * 23) % 240, 18, 6);
    // Oak border
    c.strokeStyle = '#6d4723'; c.lineWidth = 14;
    c.strokeRect(7, 7, 498, 242);

    if (!lesson) {
      c.fillStyle = '#ffffff'; c.font = 'bold 38px sans-serif'; c.textAlign = 'center';
      c.fillText('MONSTER SCHOOL', 256, 76);
      c.fillStyle = '#c8f7d2'; c.font = 'bold 24px sans-serif';
      c.fillText('CLASSROOM LESSONS', 256, 120);
      c.fillStyle = '#ffe066'; c.font = 'bold 19px sans-serif';
      c.fillText('Everyone sees the board • Herobrine starts!', 256, 168);
      c.font = '32px sans-serif';
      c.fillText('🎂   🧪   👻   🪩', 256, 214);
    } else {
      if (lesson.type === 'horror' && lesson.subId === 'granny') {
        // Exact Platabush b09/b10 Granny chalkboard: centered grayscale Granny portrait + bold 'GRANNY'
        const px = 200, py = 26, pw = 112, ph = 122;
        c.fillStyle = '#1b1d22'; c.fillRect(px, py, pw, ph);
        c.strokeStyle = '#d8dce0'; c.lineWidth = 4; c.strokeRect(px, py, pw, ph);
        // Grayscale blocky Granny head + white gown shoulders
        c.fillStyle = '#8b8e94'; c.fillRect(px + 26, py + 14, 60, 56);
        c.fillStyle = '#c8ccd2'; c.fillRect(px + 20, py + 10, 72, 18); // grey hair
        c.fillStyle = '#52565e'; c.fillRect(px + 22, py + 24, 10, 42); c.fillRect(px + 80, py + 24, 10, 42);
        c.fillStyle = '#111'; c.fillRect(px + 38, py + 36, 12, 10); c.fillRect(px + 62, py + 36, 12, 10);
        c.fillStyle = '#e6e8ec'; c.fillRect(px + 41, py + 39, 5, 4); c.fillRect(px + 65, py + 39, 5, 4);
        c.fillStyle = '#222'; c.fillRect(px + 44, py + 56, 24, 6);
        c.fillStyle = '#dde0e4'; c.fillRect(px + 18, py + 72, 76, 46); // white nightgown
        c.fillStyle = '#ffffff'; c.font = 'bold 54px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
        c.fillText('GRANNY', 256, 212);
        if (st.boardTex) st.boardTex.needsUpdate = true;
        return;
      }
      // Bright Platabush-style poster card in center-left + title right
      c.fillStyle = lesson.posterBg || '#2b59c3';
      c.fillRect(36, 36, 172, 184);
      c.strokeStyle = '#ffffff'; c.lineWidth = 6;
      c.strokeRect(36, 36, 172, 184);
      c.font = '92px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(lesson.ico || '📋', 122, 128);

      c.textBaseline = 'alphabetic';
      c.fillStyle = '#ffe066'; c.font = 'bold 24px sans-serif'; c.textAlign = 'left';
      c.fillText("TODAY'S LESSON:", 228, 78);
      c.fillStyle = '#ffffff'; c.font = lesson.title.length > 12 ? 'bold 26px sans-serif' : 'bold 32px sans-serif';
      c.fillText(lesson.title, 228, 126);
      c.fillStyle = '#b2f2bb'; c.font = 'bold 22px sans-serif';
      c.fillText(lesson.subline || '', 228, 168);
      c.fillStyle = '#ffd8a8'; c.font = 'bold 18px sans-serif';
      c.fillText(lesson.hint || '', 228, 206);
    }
    if (st.boardTex) st.boardTex.needsUpdate = true;
  }

  /* ================================================================== */
  /* BUILD CLASSROOM EXTRAS (Ceiling, Hidden Disco Ball, Button, Board)  */
  /* ================================================================== */
  function build(g) {
    unmount();
    ensureRenderHook();
    const root = new THREE.Group();
    root.name = 'classroomExtras';
    g.add(root);
    st.root = root;

    // Classroom ceiling + dark hatch for hidden disco ball
    const ceilMat = new THREE.MeshLambertMaterial({ color: 0xf4f1ea });
    const ceil = new THREE.Mesh(BOX, ceilMat);
    ceil.scale.set(12.2, 0.16, 18.6);
    ceil.position.set(-9.3, 7.22, -11);
    root.add(ceil);

    // Dark ceiling hatch at (-9, 7.12, -11.2)
    const hatch = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: 0x1a1e28 }));
    hatch.scale.set(1.6, 0.1, 1.6);
    hatch.position.set(-9, 7.13, -11.2);
    root.add(hatch);

    // Hidden Disco Ball Rig (starts tucked above ceiling at y=7.65)
    const rig = new THREE.Group();
    rig.position.set(-9, 7.65, -11.2);
    rig.visible = false;
    const rod = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: 0xc0c8d4 }));
    rod.scale.set(0.1, 3.0, 0.1);
    rod.position.set(0, 1.5, 0);
    rig.add(rod);

    const ballGroup = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.56, 1),
      new THREE.MeshPhongMaterial({ color: 0xe8f0ff, shininess: 100, flatShading: true })
    );
    ballGroup.add(core);
    const tileCols = [0xff4da6, 0x00f5d4, 0xffe066, 0xb53cff, 0xffffff, 0x51cf66];
    for (let i = 0; i < 18; i++) {
      const phi = Math.acos(1 - 2 * (i + 0.5) / 18);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const tile = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: tileCols[i % tileCols.length] }));
      tile.scale.set(0.18, 0.18, 0.06);
      tile.position.set(
        Math.sin(phi) * Math.cos(theta) * 0.56,
        Math.cos(phi) * 0.56,
        Math.sin(phi) * Math.sin(theta) * 0.56
      );
      tile.lookAt(0, 0, 0);
      ballGroup.add(tile);
    }
    // 24 visible volumetric colored light beams shooting directly OUT of the disco ball!
    const discoBeams = makeDiscoBeamsGroup(24, 4.85, 0.06, 0.26);
    ballGroup.add(discoBeams);
    rig.add(ballGroup);
    const dLight = new THREE.PointLight(0xff4da6, 0, 24, 1.1); dLight.userData._clsOwn = true;
    dLight.position.set(0, -0.4, 0);
    rig.add(dLight);
    root.add(rig);
    st.discoRig = rig;
    st.discoBall = ballGroup;
    st.discoBeams = discoBeams;
    st.discoLight = dLight;
    st.discoY = 7.65;

    // 24 bright moving disco light dots projected onto walls, floor & ceiling!
    st.discoWallDots = [];
    const dotGeo = new THREE.CircleGeometry(0.26, 10);
    const dotCols = [0xff2a85, 0x00f5d4, 0xffe066, 0xb53cff, 0x51cf66, 0xff922b, 0x4dabf7, 0xffffff];
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({
        color: dotCols[i % dotCols.length], transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
      }));
      const mode = i < 12 ? 'wall' : (i < 18 ? 'ceil' : 'floor');
      if (mode === 'ceil') m.rotation.x = Math.PI / 2;
      else if (mode === 'floor') m.rotation.x = -Math.PI / 2;
      m.visible = false;
      root.add(m);
      st.discoWallDots.push({
        mesh: m, mode,
        phase: (i / 24) * Math.PI * 2,
        spd: (i % 2 ? 1 : -1) * (0.9 + (i % 4) * 0.28),
        y: mode === 'wall' ? (2.2 + (i % 5) * 0.95) : (mode === 'ceil' ? 7.06 : 1.30),
        r: 2.2 + (i % 4) * 1.35
      });
    }

    // 12 bright additive rainbow floor light spots
    st.discoSpots = [];
    const spotCols = [0xff4da6, 0x00f5d4, 0xffe066, 0xb53cff, 0x51cf66, 0xff922b];
    const spotGeo = new THREE.CircleGeometry(0.75, 12);
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(spotGeo, new THREE.MeshBasicMaterial({
        color: spotCols[i % spotCols.length], transparent: true, opacity: 0.72, depthWrite: false, blending: THREE.AdditiveBlending
      }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(-9, 1.28, -11.2);
      m.visible = false;
      root.add(m);
      st.discoSpots.push({ mesh: m, r: 1.7 + (i % 4) * 1.25, phase: (i / 12) * Math.PI * 2, spd: (i % 2 ? 1 : -1) * (1.05 + (i % 3) * 0.38) });
    }

    // 6 small rainbow wall/ceiling disco lamps with sweeping translucent spotlight cones!
    st.discoLamps = [];
    const lampPositions = [
      [-14.5, 6.45, -17.5, 0xff2a85],
      [ -3.9, 6.45, -17.5, 0x00f5d4],
      [-14.5, 6.45, -11.2, 0xffe066],
      [ -3.9, 6.45, -11.2, 0xb53cff],
      [-14.5, 6.45,  -4.8, 0x51cf66],
      [ -3.9, 6.45,  -4.8, 0xff922b]
    ];
    const coneGeo = new THREE.ConeGeometry(1.65, 5.8, 12, 1, true);
    coneGeo.translate(0, -2.9, 0);
    for (let i = 0; i < lampPositions.length; i++) {
      const [lx, ly, lz, lcol] = lampPositions[i];
      const lGrp = new THREE.Group();
      lGrp.position.set(lx, ly, lz);
      const housing = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: 0x1b1e28 }));
      housing.scale.set(0.42, 0.28, 0.42);
      lGrp.add(housing);
      const bulbMat = new THREE.MeshBasicMaterial({ color: lcol });
      const bulb = new THREE.Mesh(BOX, bulbMat);
      bulb.scale.set(0.28, 0.16, 0.28);
      bulb.position.y = -0.16;
      lGrp.add(bulb);
      const coneMat = new THREE.MeshBasicMaterial({
        color: lcol, transparent: true, opacity: 0.23, side: THREE.DoubleSide,
        depthWrite: false, blending: THREE.AdditiveBlending
      });
      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.position.y = -0.15;
      lGrp.add(cone);
      lGrp.visible = false;
      root.add(lGrp);
      st.discoLamps.push({ grp: lGrp, bulbMat, cone, coneMat, phase: i * 1.05, side: lx < -9 ? 1 : -1 });
    }

    // 2 orbiting colorful PointLights so walls/desks glow with moving rainbow light in the dark!
    st.discoOrbs = [];
    for (let i = 0; i < 2; i++) {
      const pl = new THREE.PointLight(i === 0 ? 0x00f5d4 : 0xffe066, 0, 16, 1.3);
      pl.userData._clsOwn = true;
      pl.position.set(-9, 5.2, -11.2);
      root.add(pl);
      st.discoOrbs.push(pl);
    }

    // Disco Button pedestal next to front-right desk (-4.3, 1.25, -12.5)
    const ped = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: 0x3b4252 }));
    ped.scale.set(0.65, 0.95, 0.65);
    ped.position.set(DISCO_BTN_POS.x, 1.25 + 0.475, DISCO_BTN_POS.z);
    root.add(ped);
    const btnTop = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: 0xd633ff }));
    btnTop.scale.set(0.42, 0.16, 0.42);
    btnTop.position.set(DISCO_BTN_POS.x, 2.28, DISCO_BTN_POS.z);
    root.add(btnTop);
    st.discoBtnTop = btnTop;
    const btnSign = makeSpriteCard('🪩', 'DISCO', '#2b1042', '#ff4da6');
    btnSign.scale.set(1.3, 0.65, 1);
    btnSign.position.set(DISCO_BTN_POS.x, 2.95, DISCO_BTN_POS.z);
    root.add(btnSign);

    // Blocky Minecraft Globe on right corner of Herobrine's teacher desk (Platabush b09/b10!)
    const globeGrp = new THREE.Group();
    globeGrp.position.set(-8.15, 2.15, -16.75);
    const gStand = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: 0x5c3c1b }));
    gStand.scale.set(0.32, 0.14, 0.32); gStand.position.y = 0.07; globeGrp.add(gStand);
    const gSphere = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: 0x228be6 }));
    gSphere.scale.set(0.44, 0.44, 0.44); gSphere.position.y = 0.38; globeGrp.add(gSphere);
    const gLand1 = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: 0x40c057 }));
    gLand1.scale.set(0.22, 0.18, 0.46); gLand1.position.set(-0.06, 0.42, 0); globeGrp.add(gLand1);
    const gLand2 = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: 0x40c057 }));
    gLand2.scale.set(0.46, 0.14, 0.22); gLand2.position.set(0, 0.30, 0.05); globeGrp.add(gLand2);
    root.add(globeGrp);

    // Oak-Framed "PORTAL TO GRANNY HOUSE" on right-front classroom wall (Platabush b10!)
    const portalGrp = new THREE.Group();
    portalGrp.position.set(-3.95, 1.25, -17.25);
    portalGrp.rotation.y = -Math.PI / 2; // faces -X into the classroom
    const pOakMat = makeOakPlankMat(2, 2);
    const pSwirlMat = makeNetherPortalMat();
    const pLeft = new THREE.Mesh(BOX, pOakMat); pLeft.scale.set(0.65, 3.6, 0.95); pLeft.position.set(-1.18, 1.8, 0); portalGrp.add(pLeft);
    const pRight = new THREE.Mesh(BOX, pOakMat); pRight.scale.set(0.65, 3.6, 0.95); pRight.position.set(1.18, 1.8, 0); portalGrp.add(pRight);
    const pTop = new THREE.Mesh(BOX, pOakMat); pTop.scale.set(3.05, 0.72, 0.98); pTop.position.set(0, 3.55, 0); portalGrp.add(pTop);
    // Glowing purple Nether Portal plane inside the oak frame
    const pSwirl = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 3.25), pSwirlMat);
    pSwirl.position.set(0, 1.62, 0.06);
    portalGrp.add(pSwirl);
    // Red "PORTAL TO GRANNY HOUSE" label on top lintel (exact b10 look!)
    const pLabelMat = makeSignPlaneMat('PORTAL TO', 'GRANNY HOUSE', false, '#6e4c26', '#ff2a2a');
    const pLabel = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.62), pLabelMat);
    pLabel.position.set(0, 3.55, 0.51);
    portalGrp.add(pLabel);
    // Open oak wooden door hinged on the left side of the portal frame (exact b10 look!)
    const pDoorPivot = new THREE.Group();
    pDoorPivot.position.set(-0.88, 0, 0.48);
    pDoorPivot.rotation.y = -Math.PI * 0.58; // swung open revealing the purple portal!
    const pDoor = new THREE.Mesh(BOX, makeOakDoorMat());
    pDoor.scale.set(1.45, 3.15, 0.14);
    pDoor.position.set(0.72, 1.58, 0);
    pDoorPivot.add(pDoor);
    portalGrp.add(pDoorPivot);
    const pGlow = new THREE.PointLight(0xa855f7, 1.15, 6.5, 1.4);
    pGlow.userData._clsOwn = true;
    pGlow.position.set(0, 1.8, 0.8);
    portalGrp.add(pGlow);
    root.add(portalGrp);
    st.grannyPortalSwirl = pSwirl;

    // Dynamic Blackboard plane flush on the green chalkboard
    const bCv = document.createElement('canvas'); bCv.width = 512; bCv.height = 256;
    st.boardCanvas = bCv;
    st.boardCtx = bCv.getContext('2d');
    st.boardTex = new THREE.CanvasTexture(bCv);
    st.boardTex.magFilter = THREE.NearestFilter;
    const boardPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 2.1),
      new THREE.MeshBasicMaterial({ map: st.boardTex })
    );
    boardPlane.position.set(-9, 3.6, -19.88);
    root.add(boardPlane);
    drawBlackboard(st.lesson || null);
    if (Coop && Coop.active && Coop.send) {
      setTimeout(() => {
        if (ctx.current === 'school' && Coop.active) {
          Coop.send({ t: 'class_sync_req', id: Coop.id, eid: Coop.newEid() });
        }
      }, 450);
    }
  }

  /* ================================================================== */
  /* DISCO TOGGLE & CO-OP SYNC                                           */
  /* ================================================================== */
  function setDisco(on, broadcast = true) {
    st.discoOn = !!on;
    if (st.discoRig && st.discoOn) st.discoRig.visible = true;
    if (st.discoLight) st.discoLight.intensity = st.discoOn ? 3.2 : 0;
    if (st.discoBeams) st.discoBeams.visible = st.discoOn;
    for (const sp of st.discoSpots) sp.mesh.visible = st.discoOn;
    for (const wd of st.discoWallDots) wd.mesh.visible = st.discoOn;
    for (const lp of st.discoLamps) lp.grp.visible = st.discoOn;
    for (const orb of st.discoOrbs) orb.intensity = st.discoOn ? 2.4 : 0;
    if (st.discoBtnTop) st.discoBtnTop.material.color.setHex(st.discoOn ? 0xff4da6 : 0xd633ff);
    if (!st.horror) {
      applySceneLightScale(st.discoOn ? 0.16 : 1.0);
    }
    if (st.discoOn) {
      if (!audio.muted && !(M.AudioSys && M.AudioSys.muted)) audio.startDisco();
      M.toast && M.toast('🪩 Classroom Disco ON! Lights dimmed — Press DANCE!');
    } else {
      audio.stopDisco();
    }
    if (broadcast && Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'class_disco', id: Coop.id, on: st.discoOn, eid: Coop.newEid() });
    }
    refreshHud();
  }

  /* ================================================================== */
  /* DESK ASSIGNMENT & 3D STATIONS (Furnace / Cauldron)                  */
  /* ================================================================== */
  function computeDeskAssignments() {
    // Collect all players in room (local + remotes)
    const players = [{ id: (Coop && Coop.id) || 'local', x: G.x, z: G.z }];
    if (Coop && Coop.active && Coop.remotes) {
      Coop.remotes.forEach((r, id) => {
        players.push({ id, x: r.tx || r.root?.position.x || 0, z: r.tz || r.root?.position.z || 0 });
      });
    }
    const used = new Set();
    const map = {};
    // 1) Players standing near a desk keep that desk
    for (const p of players) {
      let best = -1, bd = 2.5;
      for (let i = 0; i < DESK_SLOTS.length; i++) {
        if (used.has(i) || (DESK_SLOTS[i].extra && players.length <= 6)) continue;
        const d = Math.hypot(p.x - DESK_SLOTS[i].x, p.z - DESK_SLOTS[i].z);
        if (d < bd) { bd = d; best = i; }
      }
      if (best >= 0) { used.add(best); map[p.id] = best; }
    }
    // 2) Remaining players get a random free desk
    const free = [];
    for (let i = 0; i < DESK_SLOTS.length; i++) {
      if (!used.has(i) && (!DESK_SLOTS[i].extra || players.length > 6)) free.push(i);
    }
    for (let i = free.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [free[i], free[j]] = [free[j], free[i]];
    }
    for (const p of players) {
      if (map[p.id] === undefined) {
        const idx = free.length ? free.shift() : 0;
        map[p.id] = idx;
      }
    }
    return map;
  }

  function buildFurnaceStation(x, z, cold = false) {
    const grp = new THREE.Group();
    grp.position.set(x, 2.08, z);
    const hotMats = makeFurnaceTextures(false);
    const coldMats = makeFurnaceTextures(true);
    const body = new THREE.Mesh(BOX, cold ? coldMats : hotMats);
    body.scale.set(0.92, 0.92, 0.92);
    body.position.set(0, 0.46, 0);
    grp.add(body);

    // Physical 3D Lever on top of the furnace!
    const leverBase = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: 0x5c6066 }));
    leverBase.scale.set(0.28, 0.1, 0.22);
    leverBase.position.set(0, 0.95, 0);
    grp.add(leverBase);
    const leverPivot = new THREE.Group();
    leverPivot.position.set(0, 0.98, 0);
    const stick = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: 0x8d5a2b }));
    stick.scale.set(0.08, 0.36, 0.08);
    stick.position.set(0, 0.18, 0);
    leverPivot.add(stick);
    const knob = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: cold ? 0x00f5d4 : 0xff6b00 }));
    knob.scale.set(0.14, 0.14, 0.14);
    knob.position.set(0, 0.36, 0);
    leverPivot.add(knob);
    leverPivot.rotation.z = cold ? -0.58 : 0.58;
    grp.add(leverPivot);

    return {
      type: 'cooking', group: grp, body, hotMats, coldMats, leverPivot, knob,
      mode: cold ? 'cold' : 'hot',
      setMode(m) {
        this.mode = m;
        const isC = m === 'cold';
        this.body.material = isC ? this.coldMats : this.hotMats;
        this.leverPivot.rotation.z = isC ? -0.58 : 0.58;
        this.knob.material.color.setHex(isC ? 0x00f5d4 : 0xff6b00);
      }
    };
  }

  function buildCauldronStation(x, z) {
    const grp = new THREE.Group();
    grp.position.set(x, 2.08, z);
    const iron = new THREE.MeshLambertMaterial({ color: 0x3b4049 });
    const darkIron = new THREE.MeshLambertMaterial({ color: 0x262a31 });
    // Bottom + 4 walls (hollow cauldron)
    const bot = new THREE.Mesh(BOX, darkIron); bot.scale.set(0.92, 0.16, 0.92); bot.position.set(0, 0.16, 0); grp.add(bot);
    [[0, 0.52, 0.42, 0.96, 0.72, 0.12], [0, 0.52, -0.42, 0.96, 0.72, 0.12],
     [0.42, 0.52, 0, 0.12, 0.72, 0.84], [-0.42, 0.52, 0, 0.12, 0.72, 0.84]].forEach(([px, py, pz, sx, sy, sz]) => {
      const w = new THREE.Mesh(BOX, iron); w.scale.set(sx, sy, sz); w.position.set(px, py, pz); grp.add(w);
    });
    // Inner water / potion liquid
    const liqMat = new THREE.MeshBasicMaterial({ color: 0x339af0, transparent: true, opacity: 0.88 });
    const liquid = new THREE.Mesh(BOX, liqMat);
    liquid.scale.set(0.76, 0.05, 0.76);
    liquid.position.set(0, 0.25, 0);
    liquid.visible = false;
    grp.add(liquid);

    // Animated Water Bucket + pouring stream (visible during water-pour phase)
    const bucketGrp = new THREE.Group();
    bucketGrp.position.set(0.55, 1.45, 0);
    const bBody = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: 0xc0c8d4 }));
    bBody.scale.set(0.38, 0.42, 0.38);
    bucketGrp.add(bBody);
    const stream = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: 0x4dabf7, transparent: true, opacity: 0.85 }));
    stream.scale.set(0.14, 0.95, 0.14);
    stream.position.set(-0.55, -0.58, 0);
    bucketGrp.add(stream);
    bucketGrp.visible = false;
    grp.add(bucketGrp);

    return { type: 'brewing', group: grp, liquid, liqMat, bucketGrp, stream };
  }

  /* ================================================================== */
  /* FLOATING ABOVE-HEAD SPRITE                                          */
  /* ================================================================== */
  function setHeadSprite(ico, label, border = '#ffd43b', life = 0) {
    clearHeadSprite();
    if (!st.root) return;
    const sp = makeSpriteCard(ico, label, '#12182b', border);
    st.root.add(sp);
    st.headSprite = sp;
    st.headSpriteLife = life; // 0 = persistent until cleared
    positionHeadSprite();
  }
  function clearHeadSprite() {
    if (st.headSprite && st.headSprite.parent) st.headSprite.parent.remove(st.headSprite);
    st.headSprite = null;
    st.headSpriteLife = 0;
  }
  function positionHeadSprite() {
    if (!st.headSprite) return;
    const p = M.playerMesh && M.playerMesh();
    const hi = p && M.headInfo ? M.headInfo(p) : { top: 2.1 };
    const sc = p ? p.scale.y : 1;
    st.headSprite.position.set(G.x, G.y + hi.top * sc + 1.05, G.z);
  }

  /* ================================================================== */
  /* START / APPLY / END LESSON                                          */
  /* ================================================================== */
  function pickRandomLesson() {
    const types = ['cooking', 'brewing', 'horror'];
    const type = types[Math.floor(Math.random() * types.length)];
    return buildLessonSpec(type);
  }

  function buildLessonSpec(type, subId) {
    if (type === 'cooking') {
      const r = (subId && COOK_RECIPES.find(x => x.id === subId))
        || COOK_RECIPES[Math.floor(Math.random() * COOK_RECIPES.length)];
      return {
        id: 'L' + Date.now().toString(36),
        type: 'cooking', subId: r.id,
        title: r.name + '!', ico: r.ico, mode: r.mode,
        posterBg: r.mode === 'cold' ? '#1971c2' : '#d9480f',
        subline: r.mode === 'cold' ? 'BLUE FURNACE (COLD)' : 'GRAY FURNACE (HOT)',
        hint: 'Flip lever & pick ingredients!'
      };
    }
    if (type === 'brewing') {
      const r = (subId && BREW_RECIPES.find(x => x.id === subId))
        || BREW_RECIPES[Math.floor(Math.random() * BREW_RECIPES.length)];
      return {
        id: 'L' + Date.now().toString(36),
        type: 'brewing', subId: r.id,
        title: r.name + '!', ico: r.ico,
        posterBg: '#6741d9',
        subline: 'CAULDRON BREWING',
        hint: 'Pour water first, then mix!'
      };
    }
    const kind = (subId === 'granny' || subId === 'slender')
      ? subId
      : (Math.random() < 0.5 ? 'granny' : 'slender');
    return {
      id: 'L' + Date.now().toString(36),
      type: 'horror', subId: kind,
      title: kind === 'granny' ? 'GRANNY HOUSE!' : 'SLENDER FOREST!',
      ico: kind === 'granny' ? '🏚️' : '🌲',
      posterBg: '#3b0d2c',
      subline: 'HORROR CHALLENGE',
      hint: kind === 'granny' ? 'Find 3 keys & escape!' : 'Collect 5 pages in the dark!'
    };
  }

  function startLesson(forceType, forceSubId, broadcast = true) {
    if (!st.root || ctx.current !== 'school') return;
    const spec = forceType ? buildLessonSpec(forceType, forceSubId) : pickRandomLesson();
    spec.deskMap = computeDeskAssignments();
    applyLesson(spec);
    if (broadcast && Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'class_lesson', id: Coop.id, spec, eid: Coop.newEid() });
    }
  }

  function clearLessonObjects() {
    if (st.lessonGroup && st.lessonGroup.parent) st.lessonGroup.parent.remove(st.lessonGroup);
    st.lessonGroup = null;
    st.myStation = null;
    st.myMarker = null;
    st.myDeskIdx = -1;
    st.phase = 'idle';
    clearHeadSprite();
    panelEl.classList.add('hidden');
    teardownHorror(false);
  }

  function applyLesson(spec) {
    clearLessonObjects();
    gradeEl.classList.add('hidden');
    st.lesson = spec;
    st.grades = [];
    drawBlackboard(spec);
    audio.ding();
    M.toast && M.toast(`📋 Lesson: ${spec.title}`);

    if (spec.type === 'horror') {
      startHorrorLevel(spec.subId);
      refreshHud();
      return;
    }

    const lg = new THREE.Group();
    st.root.add(lg);
    st.lessonGroup = lg;

    const myId = (Coop && Coop.id) || 'local';
    const dMap = spec.deskMap || { [myId]: 0 };
    if (dMap[myId] === undefined) dMap[myId] = 0;
    st.myDeskIdx = dMap[myId];

    // Spawn stations ONLY on assigned desks (1 per player in room)
    const oak = new THREE.MeshLambertMaterial({ color: 0xa87640 });
    for (const [pid, idx] of Object.entries(dMap)) {
      const slot = DESK_SLOTS[idx] || DESK_SLOTS[0];
      if (slot.extra) {
        const extraDesk = new THREE.Mesh(BOX, oak);
        extraDesk.scale.set(1.8, 0.82, 1.0);
        extraDesk.position.set(slot.x, 1.25 + 0.41, slot.z);
        lg.add(extraDesk);
      }
      const station = spec.type === 'cooking'
        ? buildFurnaceStation(slot.x, slot.z, false)
        : buildCauldronStation(slot.x, slot.z);
      lg.add(station.group);
      if (pid === myId) {
        st.myStation = station;
        const marker = makeSpriteCard('⬇️', 'YOUR DESK', '#1971c2', '#ffe066');
        marker.scale.set(1.4, 0.7, 1);
        marker.position.set(slot.x, 3.85, slot.z);
        lg.add(marker);
        st.myMarker = marker;
      }
    }

    // Prepare ingredient pool (shuffled)
    const rec = spec.type === 'cooking'
      ? (COOK_RECIPES.find(r => r.id === spec.subId) || COOK_RECIPES[0])
      : (BREW_RECIPES.find(r => r.id === spec.subId) || BREW_RECIPES[0]);
    const pool = [...rec.pool];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    st.pool = pool;
    st.poolIdx = 0;
    st.picked = [];

    if (spec.type === 'cooking') {
      st.phase = 'lever';
    } else {
      // Brewing ALWAYS pours water first!
      st.phase = 'pouring';
      st.pourT = 0;
      if (st.myStation) {
        st.myStation.bucketGrp.visible = true;
        st.myStation.liquid.visible = true;
      }
      audio.splash();
    }
    renderLessonPanel();
    refreshHud();
  }

  function endLesson(broadcast = true) {
    clearLessonObjects();
    st.lesson = null;
    drawBlackboard(null);
    if (broadcast && Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'class_end', id: Coop.id, eid: Coop.newEid() });
    }
    refreshHud();
  }

  /* ================================================================== */
  /* COOKING & BREWING INTERACTIVE PANEL                                 */
  /* ================================================================== */
  function renderLessonPanel() {
    if (!st.lesson || st.lesson.type === 'horror' || st.phase === 'idle') {
      panelEl.classList.add('hidden');
      return;
    }
    const isTouch = !document.getElementById('touch')?.classList.contains('hidden');
    panelEl.classList.toggle('in-touch', isTouch);
    panelEl.classList.remove('hidden');

    const L = st.lesson;
    const chipsHtml = st.picked.length
      ? st.picked.map(id => `<span class="cp-chip">${INGREDIENTS[id]?.ico || ''} ${INGREDIENTS[id]?.name || id}</span>`).join('')
      : '<span style="opacity:.6;font-size:11px;">No ingredients added yet</span>';

    if (L.type === 'cooking' && st.phase === 'lever') {
      const m = st.myStation ? st.myStation.mode : 'hot';
      panelEl.innerHTML = `
        <div class="cp-head"><span>${L.ico} COOK: ${L.title}</span><span>Furnace: ${m === 'cold' ? '❄️ BLUE (COLD)' : '🔥 GRAY (HOT)'}</span></div>
        <div class="cp-sub">Flip the lever on top of your furnace to choose HOT (gray) or COLD (blue)!</div>
        <div class="cp-row">
          <button class="cp-btn ${m === 'cold' ? 'cold' : 'hot'}" id="cpFlipLever">🔘 FLIP LEVER (${m === 'cold' ? 'BLUE → GRAY' : 'GRAY → BLUE'})</button>
          <button class="cp-btn yes" id="cpStartPick">▶ PICK INGREDIENTS</button>
        </div>
      `;
      document.getElementById('cpFlipLever').onclick = () => {
        if (!st.myStation) return;
        st.myStation.setMode(st.myStation.mode === 'hot' ? 'cold' : 'hot');
        audio.lever();
        renderLessonPanel();
      };
      document.getElementById('cpStartPick').onclick = () => {
        st.phase = 'picking';
        showCurrentIngredient();
        renderLessonPanel();
      };
      return;
    }

    if (L.type === 'brewing' && st.phase === 'pouring') {
      const pct = Math.min(100, Math.round((st.pourT / 2.1) * 100));
      panelEl.innerHTML = `
        <div class="cp-head"><span>${L.ico} BREW: ${L.title}</span><span>💧 STEP 1</span></div>
        <div class="cp-sub">Pouring water into your cauldron first...</div>
        <div class="cp-bar"><div class="cp-bar-fill water" id="cpBarFill" style="width:${pct}%"></div></div>
      `;
      return;
    }

    if (st.phase === 'picking') {
      const curId = st.pool[st.poolIdx % st.pool.length];
      const ing = INGREDIENTS[curId] || { name: curId, ico: '❓' };
      const isCook = L.type === 'cooking';
      const m = st.myStation ? st.myStation.mode : 'hot';
      panelEl.innerHTML = `
        <div class="cp-head">
          <span>${L.ico} ${L.title}</span>
          <span>${isCook ? (m === 'cold' ? '❄️ BLUE' : '🔥 GRAY') : '🧪 CAULDRON'}</span>
        </div>
        <div class="cp-item">
          <span class="cp-ico">${ing.ico}</span>
          <span class="cp-name">${ing.name}</span>
        </div>
        <div class="cp-chips">${chipsHtml}</div>
        <div class="cp-row">
          <button class="cp-btn yes" id="cpYes">✅ YES (ADD)</button>
          <button class="cp-btn no" id="cpNo">❌ NO (SKIP)</button>
          <button class="cp-btn done" id="cpDone">${isCook ? '🔥 COOK NOW!' : '🧪 BREW NOW!'}</button>
        </div>
        ${isCook ? `<div style="margin-top:6px;"><button class="cp-btn ${m === 'cold' ? 'cold' : 'hot'}" style="padding:5px 10px;font-size:11px;flex:none;" id="cpFlipMid">🔘 Flip Lever (${m === 'cold' ? 'COLD' : 'HOT'})</button></div>` : ''}
      `;
      document.getElementById('cpYes').onclick = () => {
        st.picked.push(curId);
        audio.pop();
        if (L.type === 'brewing' && st.myStation) {
          audio.splash();
          st.myStation.liqMat.color.set(ing.col || '#b53cff');
        }
        nextIngredient();
      };
      document.getElementById('cpNo').onclick = () => {
        audio.tone(260, 0.05, 'sine', 0.05);
        nextIngredient();
      };
      document.getElementById('cpDone').onclick = () => startCookingOrBrewingFinish();
      const fm = document.getElementById('cpFlipMid');
      if (fm) fm.onclick = () => {
        if (!st.myStation) return;
        st.myStation.setMode(st.myStation.mode === 'hot' ? 'cold' : 'hot');
        audio.lever();
        renderLessonPanel();
      };
      return;
    }

    if (st.phase === 'cooking') {
      const isCold = L.type === 'cooking' && st.myStation && st.myStation.mode === 'cold';
      const pct = Math.min(100, Math.round((st.cookT / 2.2) * 100));
      panelEl.innerHTML = `
        <div class="cp-head"><span>${L.ico} ${L.type === 'cooking' ? (isCold ? 'FREEZING...' : 'COOKING...') : 'BREWING...'}</span></div>
        <div class="cp-chips">${chipsHtml}</div>
        <div class="cp-bar"><div class="cp-bar-fill ${isCold ? 'cold' : ''}" id="cpBarFill" style="width:${pct}%"></div></div>
      `;
    }
  }

  function showCurrentIngredient() {
    if (!st.pool.length) return;
    const curId = st.pool[st.poolIdx % st.pool.length];
    const ing = INGREDIENTS[curId] || { name: curId, ico: '❓', col: '#ffd43b' };
    setHeadSprite(ing.ico, ing.name + '?', ing.col || '#ffd43b', 0);
  }

  function nextIngredient() {
    st.poolIdx++;
    if (st.poolIdx >= st.pool.length) {
      startCookingOrBrewingFinish();
    } else {
      showCurrentIngredient();
      renderLessonPanel();
    }
  }

  function startCookingOrBrewingFinish() {
    st.phase = 'cooking';
    st.cookT = 0;
    clearHeadSprite();
    renderLessonPanel();
  }

  function finishCookingOrBrewing() {
    st.phase = 'result';
    panelEl.classList.add('hidden');
    const L = st.lesson;
    let res;
    if (L.type === 'cooking') {
      const target = COOK_RECIPES.find(r => r.id === L.subId);
      const mode = st.myStation ? st.myStation.mode : 'hot';
      res = resolveCookingResult(st.picked, mode, target);
    } else {
      const target = BREW_RECIPES.find(r => r.id === L.subId);
      res = resolveBrewingResult(st.picked, target);
      if (res.effect && res.effect !== 'none') applyPotionEffect(res.effect);
    }
    if (res.isMess && st.myStation && st.myStation.group) {
      const mess = new THREE.Group();
      mess.position.set(0, 1.02, 0);
      const messCols = [0xe599f7, 0x82c91e, 0xffd43b, 0xff6b6b, 0x74c0fc];
      // Lumpy multicolored blob
      [[0,0.14,0,0.52,0.28,0.52], [0.16,0.26,0.1,0.28,0.22,0.28], [-0.15,0.24,-0.12,0.3,0.2,0.26], [0.05,0.34,-0.04,0.22,0.18,0.22]].forEach(([x,y,z,sx,sy,sz], i) => {
        const b = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: messCols[i % messCols.length] }));
        b.scale.set(sx, sy, sz); b.position.set(x, y, z); mess.add(b);
      });
      // Ingredient bits sticking out + hot steam or cold ice shards
      const isCold = st.myStation.mode === 'cold';
      const fxCol = isCold ? 0xa5f3fc : 0xe9ecef;
      for (let i = 0; i < 4; i++) {
        const bit = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: i < 2 ? messCols[(i + 2) % messCols.length] : fxCol }));
        bit.scale.set(0.11, 0.24, 0.11);
        bit.position.set((i % 2 ? 0.2 : -0.2), 0.38 + (i >= 2 ? 0.18 : 0), (i < 2 ? 0.16 : -0.16));
        bit.rotation.z = (i % 2 ? -0.45 : 0.45);
        mess.add(bit);
      }
      st.myStation.group.add(mess);
    }
    setHeadSprite(res.ico, res.name, res.color || '#ffe066', 6.5);
    audio.fanfare();
    showGradePopup(res.grade, res.coins, `${res.ico} ${res.name}`, res.matchedTarget ? 'Matches the board recipe!' : 'Fun custom creation!');
  }

  /* ================================================================== */
  /* FUN KID-SAFE POTION EFFECTS                                         */
  /* ================================================================== */
  function applyPotionEffect(type) {
    clearPotionEffect();
    const p = M.playerMesh && M.playerMesh();
    const origScale = p ? p.scale.x : 1;
    st.potionEffect = { type, left: 12.0, origScale };
    if (p) {
      if (type === 'tiny') p.scale.setScalar(origScale * 0.55);
      if (type === 'green') {
        p.traverse(o => {
          if (o.isMesh && o.material && o.material.color) {
            o.userData._origCol = o.material.color.getHex();
            o.material.color.setHex(0x51cf66);
          }
        });
      }
      if (type === 'glowing' || type === 'dragon') {
        p.traverse(o => {
          if (o.isMesh && o.material && o.material.emissive) {
            o.userData._origEm = o.material.emissive.getHex();
            o.material.emissive.setHex(type === 'dragon' ? 0x6741d9 : 0x7c6300);
          }
        });
      }
    }
    const labels = {
      tiny: '🔬 TINY EFFECT! (12s)', glowing: '✨ GLOWING EFFECT! (12s)',
      speed: '⚡ SPEEDY SPARKLES! (12s)', green: '🟢 SLIME GREEN! (12s)',
      dragon: '🐉 DRAGON AURA! (12s)', fizzy: '🫧 FIZZY BUBBLES! (12s)'
    };
    M.toast && M.toast(labels[type] || '🧪 Potion effect!');
  }

  function clearPotionEffect() {
    if (!st.potionEffect) return;
    const p = M.playerMesh && M.playerMesh();
    if (p) {
      if (st.potionEffect.type === 'tiny') p.scale.setScalar(st.potionEffect.origScale || 1);
      p.traverse(o => {
        if (o.isMesh && o.material) {
          if (o.userData._origCol !== undefined && o.material.color) {
            o.material.color.setHex(o.userData._origCol);
            delete o.userData._origCol;
          }
          if (o.userData._origEm !== undefined && o.material.emissive) {
            o.material.emissive.setHex(o.userData._origEm);
            delete o.userData._origEm;
          }
        }
      });
    }
    st.potionEffect = null;
  }

  /* ================================================================== */
  /* HORROR MINI-LEVELS (Granny House Escape & Slender Cabin & Forest)   */
  /* Rebuilt per Platabush & Monster School episodes; kid-safe, no gore  */
  /* ================================================================== */
  function buildBlockyGranny() {
    // Platabush Granny (ref03, b19): clean blocky Minecraft head tilted slightly, weathered grey face
    // with bright red square eyes, mottled dark/light grey hair, mottled white nightgown to the floor,
    // dark-grey arms, holding a light-grey/white bat (ref03 & b19).
    const g = new THREE.Group();
    const { headMats } = makeGrannyFaceMats();
    const gownMat = new THREE.MeshLambertMaterial({ map: makeGrannyGownTex(), emissive: 0x3b3d40 });
    const skin = new THREE.MeshLambertMaterial({ color: 0x625d57, emissive: 0x1d1b19 });
    const batMat = new THREE.MeshLambertMaterial({ color: 0xd8dce0, emissive: 0x383a3d });

    const gown = new THREE.Mesh(BOX, gownMat); gown.scale.set(0.56, 1.28, 0.30); gown.position.y = 0.64; g.add(gown);
    const shoulders = new THREE.Mesh(BOX, gownMat); shoulders.scale.set(0.62, 0.20, 0.32); shoulders.position.y = 1.20; g.add(shoulders);

    const head = new THREE.Mesh(BOX, headMats);
    head.scale.set(0.52, 0.52, 0.52);
    head.position.set(0.0, 1.58, 0.0);
    head.rotation.z = -0.14;
    g.add(head);

    // Left arm hanging down at side
    const armL = new THREE.Mesh(BOX, skin);
    armL.scale.set(0.18, 0.72, 0.18);
    armL.position.set(-0.39, 0.94, 0.02);
    g.add(armL);

    // Right arm holding light-grey bat out to her side/forward (never blocking her face, ref03 & b19)
    const armR = new THREE.Group();
    armR.position.set(0.42, 1.18, 0.04);
    const fore = new THREE.Mesh(BOX, skin);
    fore.scale.set(0.18, 0.66, 0.18);
    fore.position.set(0.04, -0.22, 0.12);
    fore.rotation.x = -0.45;
    armR.add(fore);
    const bat = new THREE.Mesh(BOX, batMat);
    bat.scale.set(0.13, 0.70, 0.13);
    bat.position.set(0.12, 0.12, 0.30);
    bat.rotation.x = 0.25;
    bat.rotation.z = -0.28;
    armR.add(bat);
    g.add(armR);

    g.userData.armR = armR;
    g.userData.footL = null;
    g.userData.footR = null;
    return g;
  }

  function buildBlockySlender() {
    // Verified against Platabush "SLENDER MAN HORROR GAME CHALLENGE" (SzbsbGvWRAU) & MS Slenderman (2OXkYeGxKv0)
    const g = new THREE.Group();
    const suit = new THREE.MeshLambertMaterial({ color: 0x0e1016 });
    const frontSuit = makeSlenderSuitMat();
    const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const cuff = new THREE.MeshBasicMaterial({ color: 0xe9ecef });
    const tendrilMat = new THREE.MeshLambertMaterial({ color: 0x08090e });

    // Very tall, thin blocky legs
    const legL = new THREE.Mesh(BOX, suit); legL.scale.set(0.18, 1.68, 0.20); legL.position.set(-0.14, 0.84, 0); g.add(legL);
    const legR = new THREE.Mesh(BOX, suit); legR.scale.set(0.18, 1.68, 0.20); legR.position.set( 0.14, 0.84, 0); g.add(legR);

    // Tall black suit torso with crisp pixel-art white V-shirt & bright red tie on front (+Z)
    const torso = new THREE.Mesh(BOX, [suit, suit, suit, suit, frontSuit, suit]);
    torso.scale.set(0.62, 1.18, 0.28);
    torso.position.y = 2.25;
    g.add(torso);

    // Stark pure-white blank blocky head (zero eyes, zero mouth)
    const head = new THREE.Mesh(BOX, white);
    head.scale.set(0.48, 0.56, 0.48);
    head.position.y = 3.16;
    g.add(head);

    // Long thin black suit arms with white cuffs & pale white hands
    for (const side of [-1, 1]) {
      const a = new THREE.Mesh(BOX, suit);
      a.scale.set(0.14, 1.56, 0.14);
      a.position.set(side * 0.41, 2.02, 0);
      g.add(a);
      const cf = new THREE.Mesh(BOX, cuff);
      cf.scale.set(0.15, 0.08, 0.15);
      cf.position.set(side * 0.41, 1.24, 0);
      g.add(cf);
      const hand = new THREE.Mesh(BOX, white);
      hand.scale.set(0.13, 0.16, 0.13);
      hand.position.set(side * 0.41, 1.12, 0);
      g.add(hand);
    }

    // 4 subtle shadowy tendrils behind back
    const tendrils = [];
    for (let i = 0; i < 4; i++) {
      const side = i < 2 ? -1 : 1;
      const t = new THREE.Mesh(BOX, tendrilMat);
      t.scale.set(0.07, 1.55, 0.07);
      t.position.set(side * (0.44 + (i % 2) * 0.28), 2.48 + (i % 2) * 0.22, -0.32);
      t.rotation.z = side * (0.52 + (i % 2) * 0.30);
      t.rotation.x = -0.35;
      g.add(t);
      tendrils.push(t);
    }
    g.userData.tendrils = tendrils;
    return g;
  }

  function make3DKey(hexCol) {
    const g = new THREE.Group();
    const m = new THREE.MeshBasicMaterial({ color: hexCol });
    const ring = new THREE.Mesh(BOX, m); ring.scale.set(0.32, 0.32, 0.1); ring.position.set(-0.22, 0, 0); g.add(ring);
    const shaft = new THREE.Mesh(BOX, m); shaft.scale.set(0.46, 0.10, 0.08); shaft.position.set(0.14, 0, 0); g.add(shaft);
    const t1 = new THREE.Mesh(BOX, m); t1.scale.set(0.08, 0.16, 0.08); t1.position.set(0.24, -0.10, 0); g.add(t1);
    const t2 = new THREE.Mesh(BOX, m); t2.scale.set(0.08, 0.13, 0.08); t2.position.set(0.36, -0.08, 0); g.add(t2);
    return g;
  }

  /* ------------------------------------------------------------------ */
  /* HORROR COLLISION & GROUND-ONLY WAYPOINT NAVIGATION HELPERS         */
  /* ------------------------------------------------------------------ */
  function resolveHorizontalColliders(pos, radius, height, colliders, bounds) {
    const yBot = pos.y + 0.36;
    const yTop = pos.y + height;
    let hit = false;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        if (c.disabled) continue;
        if (yTop <= c.minY || yBot >= c.maxY) continue;
        const eMinX = c.minX - radius, eMaxX = c.maxX + radius;
        const eMinZ = c.minZ - radius, eMaxZ = c.maxZ + radius;
        if (pos.x > eMinX && pos.x < eMaxX && pos.z > eMinZ && pos.z < eMaxZ) {
          const penLeft  = pos.x - eMinX;
          const penRight = eMaxX - pos.x;
          const penBack  = pos.z - eMinZ;
          const penFront = eMaxZ - pos.z;
          const m = Math.min(penLeft, penRight, penBack, penFront);
          if (m === penLeft) pos.x = eMinX;
          else if (m === penRight) pos.x = eMaxX;
          else if (m === penBack) pos.z = eMinZ;
          else pos.z = eMaxZ;
          hit = true;
        }
      }
      if (bounds) {
        if (pos.x < bounds.minX + radius) { pos.x = bounds.minX + radius; hit = true; }
        if (pos.x > bounds.maxX - radius) { pos.x = bounds.maxX - radius; hit = true; }
        if (pos.z < bounds.minZ + radius) { pos.z = bounds.minZ + radius; hit = true; }
        if (pos.z > bounds.maxZ - radius) { pos.z = bounds.maxZ - radius; hit = true; }
      }
    }
    return hit;
  }

  function hasClearFloorPath(ax, az, bx, bz, floorY, radius, colliders) {
    const dist = Math.hypot(bx - ax, bz - az);
    const steps = Math.max(2, Math.ceil(dist / 0.45));
    const yBot = floorY + 0.36;
    const yTop = floorY + 1.8;
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const px = ax + (bx - ax) * t;
      const pz = az + (bz - az) * t;
      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        if (c.disabled) continue;
        if (yTop <= c.minY || yBot >= c.maxY) continue;
        if (px > c.minX - radius && px < c.maxX + radius && pz > c.minZ - radius && pz < c.maxZ + radius) {
          return false;
        }
      }
    }
    return true;
  }

  function findNavPath(nodes, adj, startIdx, goalIdx) {
    if (startIdx === goalIdx) return [goalIdx];
    const q = [startIdx];
    const prev = new Array(nodes.length).fill(-1);
    prev[startIdx] = startIdx;
    let head = 0;
    while (head < q.length) {
      const u = q[head++];
      if (u === goalIdx) break;
      const nbrs = adj[u] || [];
      for (let i = 0; i < nbrs.length; i++) {
        const v = nbrs[i];
        if (prev[v] === -1) {
          prev[v] = u;
          q.push(v);
        }
      }
    }
    if (prev[goalIdx] === -1) return [startIdx];
    const path = [];
    let cur = goalIdx;
    while (cur !== startIdx) {
      path.push(cur);
      cur = prev[cur];
    }
    path.reverse();
    return path;
  }

  function nearestNavNode(nodes, x, y, z) {
    let best = 0, bestScore = Infinity;
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const dy = Math.abs(n.y - y);
      const d = Math.hypot(n.x - x, n.z - z) + dy * 4.5;
      if (d < bestScore) { bestScore = d; best = i; }
    }
    return best;
  }

  function startHorrorLevel(kind) {
    teardownHorror(false);
    const savedPos = { x: G.x, y: G.y, z: G.z };
    const savedBg = scene.background ? scene.background.getHex() : 0x6ec3ff;
    const savedFog = scene.fog ? { col: scene.fog.color.getHex(), near: scene.fog.near, far: scene.fog.far } : null;
    const hg = new THREE.Group();
    st.root.add(hg);
    const addedPlatforms = [];
    const colliders = [];
    const addCollider = (x, y, z, sx, sy, sz, tag = 'wall') => {
      const c = {
        minX: x - sx / 2, maxX: x + sx / 2,
        minY: y, maxY: y + sy,
        minZ: z - sz / 2, maxZ: z + sz / 2,
        tag, disabled: false
      };
      colliders.push(c);
      return c;
    };
    const addHBox = (x, y, z, sx, sy, sz, mat, solid = false, collideWall = false, tag = 'wall') => {
      const m = new THREE.Mesh(BOX, mat);
      m.scale.set(sx, sy, sz);
      m.position.set(x, y + sy / 2, z);
      hg.add(m);
      if (solid) {
        const p = { x, y: y + sy, z, sx, sy, sz, type: 'solid' };
        W.platforms.push(p);
        addedPlatforms.push(p);
      }
      if (collideWall) {
        addCollider(x, y, z, sx, sy, sz, tag);
      }
      return m;
    };
    const addWallTorch = (x, y, z, withLight = true, range = 11, intensity = 1.5) => {
      const stick = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: 0x6b4423 }));
      stick.scale.set(0.14, 0.56, 0.14); stick.position.set(x, y, z); hg.add(stick);
      const flame = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: 0xffd43b }));
      flame.scale.set(0.18, 0.22, 0.18); flame.position.set(x, y + 0.36, z); hg.add(flame);
      const ember = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: 0xff6b2b }));
      ember.scale.set(0.22, 0.10, 0.22); ember.position.set(x, y + 0.26, z); hg.add(ember);
      if (withLight) {
        const l = new THREE.PointLight(0xffbe6b, intensity, range, 1.3);
        l.userData._clsOwn = true;
        l.position.set(x, y + 0.5, z);
        hg.add(l);
      }
    };

    const ox = -95, oz = kind === 'granny' ? -95 : -155;
    const items = [];
    let enemy, enemyPos, exitPos = null, timer = 65;
    let closetPos = null, creakPos = null, padlocks = [], doorMesh = null, flashlight = null, fillLight = null;
    let bounds = null, navNodes = null, navAdj = null, stairInfo = null, slenderState = null, podText = null;

    if (kind === 'granny') {
      // =========================================================================
      // GRANNY'S 2-STORY OAK HOUSE (Matched to Anisa's ref01-ref12 + Platabush)
      // - Solid walls & furniture for BOTH player and Granny
      // - Clean walkable oak staircase (x = ox-2.2..ox+0.0, z = oz-2.34..oz+4.1)
      //   connecting 1st Floor Foyer directly to 2nd Floor South Hallway
      // - Ground-only 2-floor waypoint nav-graph so Granny NEVER flies or clips!
      // =========================================================================
      scene.background = new THREE.Color(0x28395c);
      scene.fog = new THREE.Fog(0x1f2d47, 18, 62);
      applySceneLightScale(0.13);

      // Twilight forest sky + blocky clouds + square white moon
      const gSky = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: 0x2a3c60, side: THREE.BackSide, fog: false }));
      gSky.scale.set(92, 46, 92);
      gSky.position.set(ox, 16, oz - 4);
      hg.add(gSky);
      const cloudMat = new THREE.MeshBasicMaterial({ color: 0x3b4252, fog: false });
      for (const [cx, cy, cz, sx, sz] of [
        [-14, 23, -24, 14, 6], [-8, 23, -20, 8, 8], [10, 24, -22, 16, 7], [16, 24, -15, 7, 10],
        [-18, 22, -6, 10, 12], [2, 25, -28, 12, 5], [14, 23, 6, 11, 8], [-6, 24, 10, 14, 6]
      ]) {
        addHBox(ox + cx, cy, oz + cz, sx, 0.55, sz, cloudMat, false);
      }
      const moonM = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }));
      moonM.scale.set(2.4, 2.4, 0.2);
      moonM.position.set(ox - 16, 22.5, oz - 34);
      hg.add(moonM);

      const oakWall   = makeWoodPlankMat('#7a5528', '#3b260f', '#684722', 4, 2);
      const oakWallSm = makeWoodPlankMat('#7a5528', '#3b260f', '#684722', 2, 2);
      const oakFloor  = makeWoodPlankMat('#6a4820', '#33200c', '#5a3c1a', 6, 6);
      const oakFloor2 = makeWoodPlankMat('#6a4820', '#33200c', '#5a3c1a', 3, 3);
      const darkOak   = makeWoodPlankMat('#4d331a', '#2b1b0c', '#3d2713', 1, 1);
      const birchCloset = makeBirchSlattedMat();
      const oakDoorMat  = makeOakDoorMat();
      const ironDoorMat = makeIronDoorMat();
      const tableGrey = new THREE.MeshLambertMaterial({ color: 0xadb5bd });
      const tableLeg  = new THREE.MeshLambertMaterial({ color: 0x8d6e4c });
      const bedBlank  = new THREE.MeshLambertMaterial({ color: 0xb01e24 });
      const pillowMat = new THREE.MeshLambertMaterial({ color: 0xf1f3f5 });
      const vaseMat   = new THREE.MeshLambertMaterial({ color: 0x16181e });
      const fenceMat  = new THREE.MeshLambertMaterial({ color: 0xb88b52 });
      const grassMat  = makeForestMat('#2e5926', '#23471d', '#3a6b30', 10, 10);
      const leafMat   = makeForestMat('#1f4f1c', '#163b14', '#2c6626', 2, 2);
      const vineMat   = makeForestMat('#2c6e26', '#1e4f1a', '#3c8533', 2, 2);
      const stoneMat  = makeLightCobbleMat(1, 1);
      const shelfMat  = makeBookshelfMat();

      const F1 = 1.26;
      const F2 = 5.46;
      const TOP = 9.76;

      // Interior house bounds so neither Granny nor player can clip outside
      bounds = { minX: ox - 10.35, maxX: ox + 10.35, minZ: oz - 9.35, maxZ: oz + 9.35 };

      // --- FOREST YARD GROUND AROUND THE HOUSE ---
      addHBox(ox, 0.22, oz - 4, 46, 1.0, 46, grassMat, true);

      // --- 1ST FLOOR SLAB (22 x 20 oak planks) ---
      addHBox(ox, 0.26, oz, 22, 1.0, 20, oakFloor, true);

      // --- OUTER 2-STORY OAK WALLS (y=1.26..9.76, height 8.5, ALL SOLID) ---
      addHBox(ox - 6.25, F1, oz - 9.7, 9.5, 8.5, 0.6, oakWall, true, true, 'outer_n');
      addHBox(ox + 6.25, F1, oz - 9.7, 9.5, 8.5, 0.6, oakWall, true, true, 'outer_n');
      addHBox(ox, F1 + 3.6, oz - 9.7, 3.2, 4.9, 0.6, oakWallSm, true, true, 'outer_n');
      addHBox(ox - 10.7, F1, oz, 0.6, 8.5, 20, oakWall, true, true, 'outer_w');
      addHBox(ox + 10.7, F1, oz, 0.6, 8.5, 20, oakWall, true, true, 'outer_e');
      // South outer wall: inward-facing plane + solid collision so 3rd-person camera never gets blocked
      const sWall = new THREE.Mesh(new THREE.PlaneGeometry(22, 8.5), oakWall);
      sWall.rotation.y = Math.PI;
      sWall.position.set(ox, F1 + 4.25, oz + 9.45);
      hg.add(sWall);
      const sPlat = { x: ox, y: F1 + 8.5, z: oz + 9.7, sx: 22, sy: 8.5, sz: 0.6, type: 'solid' };
      W.platforms.push(sPlat); addedPlatforms.push(sPlat);
      addCollider(ox, F1, oz + 9.7, 22, 8.5, 0.6, 'outer_s');

      // One-sided downward ceiling at TOP
      const ceilPlane = new THREE.Mesh(new THREE.PlaneGeometry(22, 20), oakFloor);
      ceilPlane.rotation.x = Math.PI / 2;
      ceilPlane.position.set(ox, TOP, oz);
      hg.add(ceilPlane);

      // --- EXTERIOR POINTED A-FRAME GABLE ROOF WITH GREEN VINES & DARK-OAK 'G' ---
      for (let tier = 0; tier < 6; tier++) {
        const tw = 22 - tier * 3.4;
        const ty = TOP + tier * 0.9;
        addHBox(ox, ty, oz - 9.7, tw, 0.92, 0.65, oakWallSm, false);
        addHBox(ox - tw / 2 - 0.3, ty, oz, 1.8, 0.92, 20.6, darkOak, false);
        addHBox(ox + tw / 2 + 0.3, ty, oz, 1.8, 0.92, 20.6, darkOak, false);
      }
      const gZ = oz - 10.12;
      addHBox(ox,        TOP + 3.4, gZ, 3.2, 0.55, 0.2, darkOak, false);
      addHBox(ox + 1.35, TOP + 1.1, gZ, 0.55, 2.8, 0.2, darkOak, false);
      addHBox(ox,        TOP + 1.0, gZ, 3.2, 0.55, 0.2, darkOak, false);
      addHBox(ox - 1.35, TOP + 1.0, gZ, 0.55, 1.5, 0.2, darkOak, false);
      addHBox(ox - 0.6,  TOP + 2.05, gZ, 1.8, 0.50, 0.2, darkOak, false);
      const sbBase = makeStoneBrickMat(6, 1);
      addHBox(ox - 6.3, F1, oz - 10.05, 9.6, 1.05, 0.28, sbBase, false);
      addHBox(ox + 6.3, F1, oz - 10.05, 9.6, 1.05, 0.28, sbBase, false);
      addHBox(ox - 11.05, F1, oz, 0.28, 1.05, 20.4, sbBase, false);
      addHBox(ox + 11.05, F1, oz, 0.28, 1.05, 20.4, sbBase, false);
      for (const [vx, vy, vw, vh] of [
        [-8.2, TOP - 0.5, 1.1, 2.6], [-6.2, TOP + 0.4, 0.9, 2.8], [-3.8, TOP + 1.9, 1.0, 2.5],
        [-1.8, TOP + 3.8, 0.9, 1.6], [2.4, TOP + 3.2, 1.0, 2.1], [4.4, TOP + 1.7, 1.1, 2.6],
        [6.8, TOP + 0.2, 0.9, 2.8], [8.5, TOP - 0.8, 1.0, 3.0],
        [-9.2, F1 + 2.8, 1.1, 4.2], [-5.2, F1 + 4.0, 0.9, 3.5], [4.8, F1 + 3.5, 1.0, 3.8], [8.8, F1 + 2.4, 1.1, 4.5]
      ]) {
        addHBox(ox + vx, vy, oz - 10.08, vw, vh, 0.14, vineMat, false);
      }

      // --- FRONT YARD EXTERIOR PROPS ---
      for (const side of [-1, 1]) {
        const px = ox + side * 5.2, pz = oz - 15.8;
        addHBox(px, F1, pz, 0.30, 3.8, 0.30, fenceMat, false);
        addHBox(px - side * 0.45, F1 + 3.55, pz, 1.05, 0.26, 0.26, fenceMat, false);
        const bat = makeHangingBatMesh();
        bat.position.set(px - side * 0.82, F1 + 3.55, pz);
        hg.add(bat);
      }
      addHBox(ox + 8.6, F1, oz - 17.5, 0.85, 3.2, 0.85, stoneMat, false);
      addHBox(ox + 8.6, F1 + 1.8, oz - 17.5, 2.6, 0.75, 0.85, stoneMat, false);
      addHBox(ox + 6.5, F1, oz - 19.2, 0.7, 1.15, 0.45, makeMossyStoneMat(1, 1), false);
      addHBox(ox + 10.5, F1, oz - 15.2, 0.65, 0.95, 0.45, makeMossyStoneMat(1, 1), false);
      addHBox(ox - 8.2, F1, oz - 18.0, 3.4, 3.5, 0.75, oakWallSm, false);
      const ySwirl = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.9), makeNetherPortalMat());
      ySwirl.position.set(ox - 8.2, F1 + 1.55, oz - 18.42); ySwirl.rotation.y = Math.PI; hg.add(ySwirl);
      const yDoor = new THREE.Mesh(BOX, oakDoorMat);
      yDoor.scale.set(1.4, 2.9, 0.14); yDoor.position.set(ox - 6.7, F1 + 1.45, oz - 18.9); yDoor.rotation.y = 0.55; hg.add(yDoor);
      const ySign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.95), makeSignPlaneMat('WELCOME TO', 'GRANNY HOUSE', false, '#1c1814', '#ffe066'));
      ySign.position.set(ox - 8.2, F1 + 4.05, oz - 18.4); ySign.rotation.y = Math.PI; hg.add(ySign);
      for (const [tx, tz] of [
        [-13.5, -13.5], [-12.5, -20.5], [-4.5, -23.5], [4.5, -23.5],
        [13.0, -13.5], [13.5, -20.5], [-16.5, -5.0], [16.5, -5.0],
        [-16.0, 5.0], [16.0, 5.0], [-15.5, 13.0], [15.5, 13.0]
      ]) {
        addHBox(ox + tx, F1, oz + tz, 1.0, 5.6, 1.0, darkOak, false);
        addHBox(ox + tx, F1 + 4.6, oz + tz, 4.4, 2.9, 4.4, leafMat, false);
      }

      // =====================================================================
      // 2ND FLOOR (y = F2 = 5.46) — OPEN BALCONY OVERLOOKING 1ST FLOOR FOYER
      // =====================================================================
      // Starting Bedroom slab (x = ox-10.4..ox-2.2, z = oz+0.6..oz+9.4)
      addHBox(ox - 6.3, F2 - 0.35, oz + 5.0, 8.2, 0.35, 8.8, oakFloor2, true);
      // South hallway / balcony slab (x = ox-2.2..ox+6.2, z = oz+4.6..oz+9.4)
      addHBox(ox + 2.0, F2 - 0.35, oz + 7.0, 8.4, 0.35, 4.8, oakFloor2, true);
      // East 2nd-floor bedroom slab (x = ox+6.2..ox+10.4, z = oz-9.4..oz+9.4)
      addHBox(ox + 8.3, F2 - 0.35, oz, 4.2, 0.35, 18.8, oakFloor2, true);

      // Solid Oak Fence Railing helper (adds horizontal collision so nobody clips over railings!)
      const addFence = (x1, z1, x2, z2) => {
        const dx = x2 - x1, dz = z2 - z1;
        const len = Math.hypot(dx, dz);
        const steps = Math.max(2, Math.round(len / 1.1));
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          addHBox(x1 + dx * t, F2, z1 + dz * t, 0.22, 1.15, 0.22, fenceMat, false);
        }
        const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
        const isX = Math.abs(dx) >= Math.abs(dz);
        addHBox(mx, F2 + 0.85, mz, isX ? len : 0.16, 0.16, isX ? 0.16 : len, fenceMat, false);
        addHBox(mx, F2 + 0.42, mz, isX ? len : 0.14, 0.14, isX ? 0.14 : len, fenceMat, false);
        addCollider(mx, F2, mz, isX ? len : 0.35, 2.4, isX ? 0.35 : len, 'railing');
      };
      // Balcony railing along north edge of south hallway from stairs (x = ox+0.0) to east wall (x = ox+6.2) (ref04 & ref07)
      addFence(ox + 0.0, oz + 4.6, ox + 6.2, oz + 4.6);
      // Balcony railing on west edge of east upper room overlooking foyer (z = oz-1.5..oz+4.6, ref07)
      addFence(ox + 6.2, oz - 1.5, ox + 6.2, oz + 4.6);

      // --- WALKABLE OAK STAIRCASE (x = ox-2.2..ox+0.0, z = oz-2.34..oz+4.1, completely clear of bedroom!) ---
      // Matches ref03, ref07, ref12: stairs rise cleanly along the west side of the foyer onto the upper hallway!
      const numSteps = 8;
      stairInfo = {
        minX: ox - 2.2, maxX: ox + 0.0,
        zBot: oz - 2.7, zTop: oz + 4.5,
        yBot: F1, yTop: F2
      };
      for (let i = 0; i < numSteps; i++) {
        const stepH = (F2 - F1) * ((numSteps - i) / numSteps);
        const sz = oz + 4.1 - i * 0.92;
        addHBox(ox - 1.1, F1, sz, 2.2, stepH, 0.96, oakWallSm, true);
      }
      // Subtle oak handrail along the east side of the stairs (ref03) + side collider so nobody slips off
      addCollider(ox + 0.08, F1, oz + 0.85, 0.24, 5.2, 6.9, 'stair_side');
      addHBox(ox + 0.04, F1, oz - 2.3, 0.20, 1.3, 0.20, fenceMat, false);
      addHBox(ox + 0.04, F1 + 2.1, oz + 0.9, 0.20, 1.3, 0.20, fenceMat, false);
      addHBox(ox + 0.04, F2, oz + 4.4, 0.20, 1.15, 0.20, fenceMat, false);

      // --- 2ND FLOOR STARTING BEDROOM WALLS & FURNITURE (Canon per Anisa!) ---
      addHBox(ox - 2.2, F2, oz + 2.95, 0.45, 4.1, 4.7, oakWallSm, true, true, 'wall'); // z oz+0.6..oz+5.3
      addHBox(ox - 2.2, F2, oz + 8.6,  0.45, 4.1, 1.7, oakWallSm, true, true, 'wall'); // z oz+7.75..oz+9.45
      addHBox(ox - 2.2, F2 + 3.0, oz + 6.5, 0.45, 1.1, 2.5, oakWallSm, false);
      addHBox(ox - 6.3, F2, oz + 0.6, 8.2, 4.1, 0.45, oakWallSm, true, true, 'wall');  // north wall behind bed
      // Open 4-pane oak door swung inward-north clear of the doorway
      const bedDoor = new THREE.Mesh(BOX, oakDoorMat);
      bedDoor.scale.set(1.45, 2.8, 0.14); bedDoor.position.set(ox - 1.5, F2 + 1.4, oz + 5.35); hg.add(bedDoor);

      const birchLeg = makeBirchSlattedMat();
      // Big grey table (left)
      addHBox(ox - 8.9, F2 + 0.86, oz + 5.6, 2.2, 0.14, 2.6, tableGrey, true);
      addCollider(ox - 8.9, F2, oz + 5.6, 2.2, 1.1, 2.6, 'furniture');
      for (const [lx, lz] of [[-9.8, 4.5], [-8.0, 4.5], [-9.8, 6.7], [-8.0, 6.7]]) {
        addHBox(ox + lx, F2, oz + lz, 0.16, 0.86, 0.16, birchLeg, false);
      }
      // Red Minecraft bed against north wall, pillow on left (west) end
      addHBox(ox - 6.9, F2, oz + 1.9, 3.1, 0.42, 1.7, darkOak, true, true, 'furniture');
      addHBox(ox - 6.75, F2 + 0.42, oz + 1.9, 2.7, 0.24, 1.6, bedBlank, false);
      addHBox(ox - 8.05, F2 + 0.42, oz + 1.9, 0.62, 0.28, 1.45, pillowMat, false);
      // Small grey side table (right) with black vase
      addHBox(ox - 3.9, F2 + 0.80, oz + 4.6, 1.15, 0.12, 1.15, tableGrey, true);
      addCollider(ox - 3.9, F2, oz + 4.6, 1.15, 1.0, 1.15, 'furniture');
      for (const [lx, lz] of [[-4.35, 4.15], [-3.45, 4.15], [-4.35, 5.05], [-3.45, 5.05]]) {
        addHBox(ox + lx, F2, oz + lz, 0.13, 0.80, 0.13, birchLeg, false);
      }
      addHBox(ox - 3.9, F2 + 0.92, oz + 4.6, 0.36, 0.50, 0.36, vaseMat, false);
      addHBox(ox - 3.9, F2 + 1.42, oz + 4.6, 0.22, 0.14, 0.22, vaseMat, false);
      // Grey chair cleanly in front of birch wardrobe
      addHBox(ox - 5.15, F2 + 0.46, oz + 3.65, 0.82, 0.12, 0.82, tableGrey, true);
      addCollider(ox - 5.15, F2, oz + 3.65, 0.82, 0.9, 0.82, 'furniture');
      for (const [cx, cz] of [[-5.48, 3.32], [-4.82, 3.32], [-5.48, 3.98], [-4.82, 3.98]]) {
        addHBox(ox + cx, F2, oz + cz, 0.12, 0.46, 0.12, birchLeg, false);
      }
      addHBox(ox - 5.52, F2 + 0.58, oz + 3.65, 0.12, 0.68, 0.82, birchLeg, false);

      // Wall picture with burgundy curtains BEHIND the picture
      const curtainMat = new THREE.MeshLambertMaterial({ color: 0x6e1423, emissive: 0x180408 });
      const picFrameMat = new THREE.MeshLambertMaterial({ color: 0x3b2412 });
      const picTex = makePixelTex((ctx, s) => {
        ctx.fillStyle = '#24344d'; ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = '#f5f3c1'; ctx.fillRect(22, 4, 6, 6);
        ctx.fillStyle = '#1b361a'; ctx.fillRect(0, 20, s, 12);
        ctx.fillStyle = '#5c3c1b'; ctx.fillRect(8, 12, 12, 10);
        ctx.fillStyle = '#3b2412'; ctx.fillRect(6, 9, 16, 4);
        ctx.fillStyle = '#ffd43b'; ctx.fillRect(12, 15, 4, 4);
      }, 1, 1, 32);
      const picArtMat = new THREE.MeshBasicMaterial({ map: picTex });
      addHBox(ox - 7.85, F2 + 1.55, oz + 0.88, 0.55, 2.05, 0.08, curtainMat, false);
      addHBox(ox - 5.95, F2 + 1.55, oz + 0.88, 0.55, 2.05, 0.08, curtainMat, false);
      addHBox(ox - 6.90, F2 + 3.45, oz + 0.88, 2.55, 0.22, 0.09, curtainMat, false);
      addHBox(ox - 6.90, F2 + 1.95, oz + 0.97, 1.75, 1.35, 0.07, picFrameMat, false);
      addHBox(ox - 6.90, F2 + 2.05, oz + 1.02, 1.52, 1.15, 0.03, picArtMat, false);

      // Tall SLATTED BIRCH WARDROBE (hide spot: walk into open front)
      closetPos = { x: ox - 3.6, y: F2, z: oz + 2.1 };
      addHBox(closetPos.x - 1.0, F2, closetPos.z, 0.18, 3.3, 1.9, birchCloset, true, true, 'closet');
      addHBox(closetPos.x + 1.0, F2, closetPos.z, 0.18, 3.3, 1.9, birchCloset, true, true, 'closet');
      addHBox(closetPos.x, F2, closetPos.z - 0.86, 2.1, 3.3, 0.18, birchCloset, true, true, 'closet');
      addHBox(closetPos.x - 0.55, F2, closetPos.z + 0.86, 0.95, 3.3, 0.14, birchCloset, false);
      addHBox(closetPos.x, F2 + 3.3, closetPos.z, 2.2, 0.18, 1.95, birchCloset, false);
      const closetTag = makeSpriteCard('🙈', 'CLOSET (HIDE)', '#3d2f18', '#f5e6b3', true);
      closetTag.scale.set(1.8, 0.72, 1); closetTag.position.set(closetPos.x, F2 + 4.0, closetPos.z + 0.9); hg.add(closetTag);

      // --- 2ND FLOOR EAST BEDROOM & HALLWAY DOORS (ref04, ref05, ref07) ---
      // Solid oak wall enclosing north half of east bedroom (z = oz-9.4..oz-1.5, ref05)
      addHBox(ox + 6.2, F2, oz - 5.45, 0.4, 4.1, 7.9, oakWallSm, true, true, 'wall');
      // East bedroom south-hallway doorway wall (z = oz+4.6..oz+9.4 with doorway at oz+5.9..oz+7.9, ref04)
      addHBox(ox + 6.2, F2, oz + 5.25, 0.4, 4.1, 1.3, oakWallSm, true, true, 'wall');
      addHBox(ox + 6.2, F2, oz + 8.65, 0.4, 4.1, 1.5, oakWallSm, true, true, 'wall');
      addHBox(ox + 6.2, F2 + 3.0, oz + 6.9, 0.4, 1.1, 2.0, oakWallSm, false);
      // Open oak door swung neatly into east room (clear of doorway!)
      const eastDoor = new THREE.Mesh(BOX, oakDoorMat);
      eastDoor.scale.set(0.14, 2.8, 1.3); eastDoor.position.set(ox + 6.85, F2 + 1.4, oz + 5.35); eastDoor.rotation.y = Math.PI / 2; hg.add(eastDoor);
      // Right-wall closed oak door along south hallway (ref04)
      const hallDoor = new THREE.Mesh(BOX, oakDoorMat);
      hallDoor.scale.set(1.4, 2.8, 0.14); hallDoor.position.set(ox + 4.6, F2 + 1.4, oz + 9.3); hg.add(hallDoor);
      addWallTorch(ox + 5.88, F2 + 3.25, oz + 6.9, true, 11, 1.45);
      addWallTorch(ox + 4.60, F2 + 3.25, oz + 9.15, false);
      // Grey-white Minecraft bed (ref05)
      addHBox(ox + 8.8, F2, oz - 6.8, 2.8, 0.45, 1.8, darkOak, true, true, 'furniture');
      addHBox(ox + 8.8, F2 + 0.45, oz - 6.8, 2.6, 0.24, 1.65, tableGrey, false);
      addHBox(ox + 9.75, F2 + 0.48, oz - 6.8, 0.65, 0.26, 1.5, pillowMat, false);
      creakPos = { x: ox + 8.0, y: F2, z: oz - 3.2 };
      addHBox(creakPos.x, F2 + 0.02, creakPos.z, 2.4, 0.06, 0.8, makeWoodPlankMat('#d4a36a', '#5c3c1b', '#b8884f', 1, 1), false);
      const creakTag = makeSpriteCard('⚠️', 'CREAKY PLANK', '#4a2000', '#ffa94d', true);
      creakTag.scale.set(1.5, 0.58, 1); creakTag.position.set(creakPos.x, F2 + 0.95, creakPos.z); hg.add(creakTag);

      // =====================================================================
      // 1ST FLOOR (y = F1 = 1.26) — OPEN FOYER, STONE-TABLE ROOM & TRAPDOOR ROOM
      // =====================================================================
      // Solid interior dividers on 1st floor with wide open double-doorways (z = oz-1.8..oz+1.8)
      addHBox(ox - 3.8, F1, oz - 5.6, 0.5, 4.1, 7.6, oakWallSm, true, true, 'wall');
      addHBox(ox - 3.8, F1, oz + 5.6, 0.5, 4.1, 7.6, oakWallSm, true, true, 'wall');
      addHBox(ox - 3.8, F1 + 3.0, oz, 0.5, 1.1, 3.6, oakWallSm, false);
      addHBox(ox + 5.2, F1, oz - 5.6, 0.5, 4.1, 7.6, oakWallSm, true, true, 'wall');
      addHBox(ox + 5.2, F1, oz + 5.6, 0.5, 4.1, 7.6, oakWallSm, true, true, 'wall');
      addHBox(ox + 5.2, F1 + 3.0, oz, 0.5, 1.1, 3.6, oakWallSm, false);
      // Double 4-pane oak doors swung OPEN against doorway jambs (ref08, ref09, ref12)
      for (const [dx, dz, rot] of [
        [-4.45, -1.7, Math.PI / 2], [-4.45, 1.7, Math.PI / 2],
        [5.85,  -1.7, Math.PI / 2], [5.85,  1.7, Math.PI / 2]
      ]) {
        const dr = new THREE.Mesh(BOX, oakDoorMat);
        dr.scale.set(0.14, 2.8, 1.35); dr.position.set(ox + dx, F1 + 1.4, oz + dz); dr.rotation.y = rot; hg.add(dr);
      }

      // West 1st Floor: Stone-Table Dining Room (ref09: large grey stone table + 2 grey stone stools)
      addHBox(ox - 7.3, F1 + 0.92, oz + 0.8, 2.6, 0.16, 2.6, tableGrey, true);
      addCollider(ox - 7.3, F1, oz + 0.8, 2.6, 1.2, 2.6, 'furniture');
      for (const [lx, lz] of [[-8.4, -0.3], [-6.2, -0.3], [-8.4, 1.9], [-6.2, 1.9]]) {
        addHBox(ox + lx, F1, oz + lz, 0.18, 0.92, 0.18, tableLeg, false);
      }
      for (const sx of [-8.0, -6.6]) {
        addHBox(ox + sx, F1 + 0.48, oz + 3.0, 0.92, 0.14, 0.92, tableGrey, true);
        addCollider(ox + sx, F1, oz + 3.0, 0.92, 0.7, 0.92, 'furniture');
        addHBox(ox + sx, F1, oz + 3.0, 0.22, 0.48, 0.22, tableLeg, false);
      }
      addHBox(ox - 9.8, F1, oz - 6.2, 0.9, 3.4, 3.4, shelfMat, true, true, 'furniture');

      // East 1st Floor: Oak Trapdoor & Oak-Table Room (ref08: 2x2 oak trapdoors + ref10: oak plank table)
      for (const [tx, tz] of [[7.0, -1.6], [8.3, -1.6], [7.0, -0.3], [8.3, -0.3]]) {
        addHBox(ox + tx, F1 + 0.02, oz + tz, 1.22, 0.08, 1.22, oakDoorMat, false);
      }
      addHBox(ox + 8.0, F1 + 0.90, oz + 5.2, 2.8, 0.18, 1.8, oakWallSm, true);
      addCollider(ox + 8.0, F1, oz + 5.2, 2.8, 1.2, 1.8, 'furniture');
      for (const [lx, lz] of [[6.8, 4.5], [9.2, 4.5], [6.8, 5.9], [9.2, 5.9]]) {
        addHBox(ox + lx, F1, oz + lz, 0.20, 0.90, 0.20, darkOak, false);
      }

      // Wall Torches lighting both floors warmly (ref01-ref12)
      addWallTorch(ox - 10.2, F2 + 2.6, oz + 8.2, true, 12, 1.65);
      addWallTorch(ox - 10.2, F2 + 2.6, oz + 5.5, false);
      addWallTorch(ox + 0.0,  F2 + 2.6, oz + 9.1, true, 13, 1.65);
      addWallTorch(ox + 7.2,  F2 + 2.6, oz - 9.2, true, 11, 1.5);
      addWallTorch(ox - 2.2,  F1 + 2.6, oz - 9.2, true, 13, 1.75);
      addWallTorch(ox + 2.2,  F1 + 2.6, oz - 9.2, false);
      addWallTorch(ox - 7.5,  F1 + 2.6, oz - 9.2, true, 12, 1.5);
      addWallTorch(ox + 8.0,  F1 + 2.6, oz + 0.0, true, 12, 1.5);

      // --- IRON DOUBLE FRONT EXIT DOOR (1st floor North wall, ref03) ---
      exitPos = { x: ox, y: F1, z: oz - 8.8 };
      doorMesh = new THREE.Mesh(BOX, ironDoorMat);
      doorMesh.scale.set(2.9, 3.5, 0.30);
      doorMesh.position.set(exitPos.x, F1 + 1.75, oz - 9.55);
      hg.add(doorMesh);
      const lockCols = [0xffd43b, 0xff4d6d, 0x3bc9db];
      for (let i = 0; i < 3; i++) {
        const bar = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: lockCols[i] }));
        bar.scale.set(2.6, 0.20, 0.16);
        bar.position.set(exitPos.x, F1 + 0.9 + i * 0.72, oz - 9.32);
        hg.add(bar);
        padlocks.push(bar);
      }
      const doorTag = makeSpriteCard('🔒', 'EXIT (3 KEYS)', '#3b1010', '#ff8787', true);
      doorTag.scale.set(2.1, 0.85, 1); doorTag.position.set(exitPos.x, F1 + 4.1, oz - 9.1); hg.add(doorTag);

      // 3 Spinning 3D Blocky Keys across BOTH floors
      const keySpecs = [
        { x: ox + 8.6, y: F2 + 1.2, z: oz - 1.2, col: 0xffd43b, label: 'PADLOCK KEY', bg: '#3d2c00', fg: '#ffd43b' },
        { x: ox - 7.2, y: F1 + 1.2, z: oz - 4.8, col: 0xff4d6d, label: 'MASTER KEY',  bg: '#420a18', fg: '#ff8fa3' },
        { x: ox + 7.8, y: F1 + 1.2, z: oz - 5.0, col: 0x3bc9db, label: 'EXIT KEY',    bg: '#083344', fg: '#66d9e8' }
      ];
      keySpecs.forEach((k) => {
        const grp = new THREE.Group();
        grp.position.set(k.x, k.y, k.z);
        const k3d = make3DKey(k.col);
        grp.add(k3d);
        const sp = makeSpriteCard('🔑', k.label, k.bg, k.fg, true);
        sp.scale.set(1.65, 0.72, 1); sp.position.set(0, 0.72, 0); grp.add(sp);
        hg.add(grp);
        items.push({ x: k.x, y: k.y - 1.2, z: k.z, mesh: grp, spin: k3d, got: false });
      });

      // --- 2-FLOOR WAYPOINT NAVIGATION GRAPH FOR GRANNY (100% obstacle-free corridors!) ---
      navNodes = [
        /* 0  */ { id: 'f1_foyer_n',   x: ox + 0.2, y: F1, z: oz - 6.6 },
        /* 1  */ { id: 'f1_stair_bot', x: ox - 1.1, y: F1, z: oz - 3.3 },
        /* 2  */ { id: 'f1_foyer_c',   x: ox + 2.2, y: F1, z: oz - 3.2 },
        /* 3  */ { id: 'f1_foyer_e',   x: ox + 2.6, y: F1, z: oz + 0.0 },
        /* 4  */ { id: 'f1_foyer_s',   x: ox + 2.2, y: F1, z: oz + 4.8 },
        /* 5  */ { id: 'f1_w_pass',    x: ox - 2.9, y: F1, z: oz - 3.3 },
        /* 6  */ { id: 'f1_w_pre',     x: ox - 2.9, y: F1, z: oz + 0.0 },
        /* 7  */ { id: 'f1_w_door',    x: ox - 3.8, y: F1, z: oz + 0.0 },
        /* 8  */ { id: 'f1_w_mid',     x: ox - 5.2, y: F1, z: oz - 1.8 },
        /* 9  */ { id: 'f1_w_n',       x: ox - 7.0, y: F1, z: oz - 4.8 },
        /* 10 */ { id: 'f1_w_sw',      x: ox - 5.0, y: F1, z: oz + 4.8 },
        /* 11 */ { id: 'f1_w_s',       x: ox - 7.5, y: F1, z: oz + 5.8 },
        /* 12 */ { id: 'f1_e_door',    x: ox + 5.2, y: F1, z: oz + 0.0 },
        /* 13 */ { id: 'f1_e_c',       x: ox + 7.6, y: F1, z: oz + 0.0 },
        /* 14 */ { id: 'f1_e_n',       x: ox + 7.6, y: F1, z: oz - 5.0 },
        /* 15 */ { id: 'f1_e_s',       x: ox + 7.6, y: F1, z: oz + 2.5 },
        /* 16 */ { id: 'stair_mid',    x: ox - 1.1, y: (F1 + F2) / 2, z: oz + 0.9 },
        /* 17 */ { id: 'f2_stair_top', x: ox - 1.1, y: F2, z: oz + 5.2 },
        /* 18 */ { id: 'f2_hall_w',    x: ox - 0.8, y: F2, z: oz + 6.6 },
        /* 19 */ { id: 'f2_bed_door',  x: ox - 2.2, y: F2, z: oz + 6.6 },
        /* 20 */ { id: 'f2_bed_c',     x: ox - 5.5, y: F2, z: oz + 6.6 },
        /* 21 */ { id: 'f2_hall_m',    x: ox + 2.6, y: F2, z: oz + 6.9 },
        /* 22 */ { id: 'f2_hall_e',    x: ox + 5.0, y: F2, z: oz + 6.9 },
        /* 23 */ { id: 'f2_e_door',    x: ox + 6.2, y: F2, z: oz + 6.9 },
        /* 24 */ { id: 'f2_e_s',       x: ox + 8.2, y: F2, z: oz + 6.2 },
        /* 25 */ { id: 'f2_e_m',       x: ox + 8.2, y: F2, z: oz + 1.0 },
        /* 26 */ { id: 'f2_e_n',       x: ox + 8.2, y: F2, z: oz - 3.5 }
      ];
      navAdj = Array.from({ length: navNodes.length }, () => []);
      const linkNav = (a, b) => { navAdj[a].push(b); navAdj[b].push(a); };
      linkNav(0, 1); linkNav(0, 2); linkNav(1, 2); linkNav(2, 3); linkNav(3, 4);
      linkNav(1, 5); linkNav(5, 6); linkNav(6, 7); linkNav(7, 8); linkNav(8, 9);
      linkNav(7, 10); linkNav(10, 11);
      linkNav(3, 12); linkNav(12, 13); linkNav(13, 14); linkNav(13, 15);
      linkNav(1, 16); linkNav(16, 17);
      linkNav(17, 18); linkNav(18, 19); linkNav(19, 20);
      linkNav(18, 21); linkNav(21, 22); linkNav(22, 23); linkNav(23, 24); linkNav(24, 25); linkNav(25, 26);

      enemy = buildBlockyGranny();
      enemyPos = {
        x: ox + 0.2, y: F1, z: oz - 6.0, speed: 3.1,
        alertT: 0, alertX: ox, alertY: F1, alertZ: oz,
        path: [], pathTimer: 0, patrolIdx: 0,
        patrolList: [0, 2, 13, 14, 13, 2, 6, 9, 6, 1, 17, 21, 24, 26, 21, 17, 1]
      };
      enemy.position.set(enemyPos.x, enemyPos.y, enemyPos.z);
      hg.add(enemy);
      // Spawn player inside the 2nd-floor Starting Bedroom beside the red bed & table
      G.x = ox - 6.2; G.y = F2 + 0.15; G.z = oz + 6.4; G.vy = 0; G.yaw = Math.PI * 0.5;
      timer = 75;
      hg.userData.doorTag = doorTag;
    } else {
      // =========================================================================
      // SLENDERMAN CLEARING, STEPPED CLIFF HOUSE, CAVE, SMALL CABIN & DARK FOREST
      // Rebuilt to match Anisa's s01-s32 reference frames:
      // - Central cobblestone + orange-brown coarse-dirt clearing (s05, s19-s21, s32)
      // - North: Stepped light-cobblestone "Welcome" facade + right cliff tower
      //   + double oak door + wooden chest w/ page in left alcove (s22-s27)
      // - North-West: Dark stepped stone cave/canyon tunnel (s27, s28)
      // - West edge of clearing: Small white cobblestone cabin w/ dark oak roof & single door (s05, s29)
      // - East/SE: Narrow cobblestone corner alley w/ Creeper + "HELP ME" note (s06)
      // - Surrounding deep forest w/ tall pale birch & oak trunks, bushes, winding paths (s01-s04, s07, s30)
      // - Progressive reveal AI: Far -> Mid -> Near sightings w/ static & drone before stalking!
      // =========================================================================
      scene.background = new THREE.Color(0x05080f);
      scene.fog = new THREE.Fog(0x05080f, 10, 40);
      applySceneLightScale(0.26);

      const clearingMat = makeCobbleDirtClearingMat(8, 8);
      const pathMat     = makeCobbleDirtClearingMat(2, 4);
      const grassMat    = makeForestMat('#1b3b1c', '#122913', '#274f28', 14, 14);
      const bushMat     = makeForestMat('#285420', '#1a3b14', '#386e2c', 2, 2);
      const cobbleMat   = makeLightCobbleMat(2, 2);
      const cobbleBig   = makeLightCobbleMat(4, 3);
      const stoneDark   = makeMossyStoneMat(2, 1);
      const caveBlack   = new THREE.MeshLambertMaterial({ color: 0x15181e });
      const barkMat     = makeWoodPlankMat('#d0cdc3', '#78746b', '#ebe8e0', 1, 3); // pale birch/gray trunks (s01-s05, s30)
      const darkBark    = makeWoodPlankMat('#523920', '#2b1c0e', '#3e2a16', 1, 3);
      const oakPlank    = makeOakPlankMat(2, 1);
      const oakDoorMat  = makeOakDoorMat();
      const pineMat     = makeForestMat('#345e23', '#224216', '#4a7a31', 2, 2);
      const chestMat    = new THREE.MeshLambertMaterial({ color: 0xb07d2b });

      bounds = { minX: ox - 26.5, maxX: ox + 26.5, minZ: oz - 26.5, maxZ: oz + 26.5 };

      // Midnight sky enclosure
      const skyBox = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: 0x05080f, side: THREE.BackSide, fog: false }));
      skyBox.scale.set(84, 38, 84);
      skyBox.position.set(ox, 14, oz);
      hg.add(skyBox);

      // Large forest ground (56x56) + central cobblestone/orange-dirt clearing (20x20, s05/s19/s20/s32)
      addHBox(ox, 0.26, oz, 56, 1.0, 56, grassMat, true);
      addHBox(ox, 1.27, oz + 1.0, 20, 0.05, 20, clearingMat, false);

      // Winding cobblestone+dirt forest trails branching out from the clearing (s01-s05, s28, s29)
      addHBox(ox - 7.5, 1.27, oz - 14.5, 6.2, 0.05, 12.0, pathMat, false); // NW cave tunnel floor (s28)
      addHBox(ox - 13.5, 1.27, oz + 2.0, 8.5, 0.05, 4.4, pathMat, false);  // West path past white cabin (s05/s29)
      addHBox(ox + 13.5, 1.27, oz + 3.5, 8.5, 0.05, 4.4, pathMat, false);  // East path to Creeper alley (s06)
      addHBox(ox,        1.27, oz + 16.5, 5.2, 0.05, 12.0, pathMat, false); // South forest path

      // 1. STEPPED WHITE/LIGHT-COBBLESTONE "WELCOME" CLIFF FACADE (North: s22, s23, s27!)
      // Stepped pyramid silhouette rising left-to-right + right cliff tower + double oak doors + Welcome sign
      const rx = ox + 1.5, rz = oz - 10.8;
      // Left wall beside double door (stepping up)
      addHBox(rx - 4.2, 1.26, rz, 4.4, 3.6, 2.2, cobbleMat, true, true, 'ruin');
      addHBox(rx - 3.0, 4.86, rz, 3.2, 1.8, 2.2, cobbleMat, false);
      // Right wall & tall cliff tower jutting slightly forward (s22 right side!)
      addHBox(rx + 4.4, 1.26, rz, 4.8, 6.6, 2.4, cobbleBig, true, true, 'ruin');
      addHBox(rx + 6.8, 1.26, rz + 1.6, 3.2, 7.6, 3.4, cobbleBig, true, true, 'ruin');
      // Center lintel & stepped peak above the double oak doors (s22!)
      addHBox(rx, 4.26, rz, 4.4, 3.2, 2.2, cobbleMat, true);
      addHBox(rx + 0.8, 7.46, rz, 4.8, 1.6, 2.2, cobbleMat, false);
      addHBox(rx + 2.2, 9.06, rz, 3.6, 1.4, 2.2, cobbleMat, false);
      // Solid backing behind double oak doors so player can't walk through closed entrance
      addHBox(rx, 1.26, rz - 0.8, 4.2, 3.2, 0.8, cobbleMat, true, true, 'ruin');
      // Double oak doors (s22, s23)
      addHBox(rx - 0.78, 1.26, rz + 1.05, 1.45, 2.95, 0.22, oakDoorMat, false);
      addHBox(rx + 0.78, 1.26, rz + 1.05, 1.45, 2.95, 0.22, oakDoorMat, false);
      // Iconic white "Welcome" sign with spooky bare black trees right above the doors (s22!)
      const welSign = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.75), makeSignPlaneMat('Welcome', '', true, '#f4f5f7', '#111'));
      welSign.position.set(rx, 5.45, rz + 1.18); hg.add(welSign);

      // Wooden Minecraft Chest tucked in the LEFT alcove corner (s23, s24, s25, s26, s27!)
      const chestX = rx - 5.1, chestZ = rz + 1.7;
      addHBox(chestX, 1.26, chestZ, 1.15, 0.95, 1.15, chestMat, true, true, 'chest');
      addHBox(chestX, 1.78, chestZ + 0.58, 0.22, 0.24, 0.10, new THREE.MeshBasicMaterial({ color: 0xdee2e6 }), false);

      // 2. DARK STEPPED STONE CAVE / CANYON TUNNEL (North-West, right beside Welcome wall: s27, s28!)
      const cx0 = ox - 7.5, cz0 = oz - 15.8;
      // Stepped white/black cliff walls flanking the wide cobblestone+dirt cave corridor (s27 & s28)
      addHBox(cx0 - 4.0, 1.26, cz0, 2.6, 6.2, 11.0, cobbleBig, true, true, 'cave');
      addHBox(cx0 - 2.6, 1.26, cz0 - 1.0, 1.4, 4.4, 9.0, caveBlack, true, true, 'cave');
      addHBox(cx0 + 3.4, 1.26, cz0 - 1.2, 2.4, 6.2, 9.6, cobbleBig, true, true, 'cave');
      addHBox(cx0 + 2.4, 1.26, cz0 - 2.0, 1.2, 4.2, 8.0, stoneDark, true, true, 'cave');
      // Cave roof & dark back wall
      addHBox(cx0, 5.8, cz0 - 2.2, 9.4, 1.2, 9.0, caveBlack, false);
      addHBox(cx0, 1.26, cz0 - 6.0, 8.6, 5.8, 1.2, caveBlack, true, true, 'cave');

      // 3. SMALL WHITE COBBLESTONE CABIN WITH DARK OAK ROOF & SINGLE DOOR (West edge of clearing: s05 left & s29!)
      const hx = ox - 12.6, hz = oz - 1.8;
      addHBox(hx, 1.26, hz, 3.6, 2.7, 3.4, cobbleMat, true, true, 'cabin');
      addHBox(hx, 3.96, hz, 4.2, 0.55, 4.0, oakPlank, false);
      addHBox(hx + 1.82, 1.26, hz, 0.14, 2.05, 1.05, oakDoorMat, false); // single oak door facing clearing/path (s29)

      // 4. NARROW COBBLESTONE STONE-WALL CORNER ALLEY FOR CREEPER + "HELP ME" (East/SE: s06!)
      const ax = ox + 13.8, az = oz + 7.2;
      addHBox(ax + 1.8, 1.26, az, 1.0, 4.0, 5.6, cobbleMat, true, true, 'alley');
      addHBox(ax, 1.26, az + 2.5, 4.4, 4.0, 1.0, cobbleMat, true, true, 'alley');

      // 5. SHORT GREEN HEDGE / BUSH BORDER AROUND CLEARING EDGE (s01-s05) + LAMP POST (s01)
      for (const [bx, bz, sx, sz] of [
        [-10.2, -5.8, 1.3, 4.0], [-10.2, 6.2, 1.3, 5.2],
        [10.2, -4.5, 1.3, 5.4],  [10.2, 7.6, 1.3, 3.8],
        [-6.2, 10.6, 6.8, 1.3],  [6.2, 10.6, 6.8, 1.3]
      ]) {
        addHBox(ox + bx, 1.26, oz + bz, sx, 1.15, sz, bushMat, false);
      }
      // Lamp post near clearing edge (s01)
      addHBox(ox + 7.8, 1.26, oz + 7.8, 0.22, 3.6, 0.22, new THREE.MeshLambertMaterial({ color: 0x2b2b2b }), true, true, 'lamp');
      addHBox(ox + 7.8, 4.86, oz + 7.8, 0.6, 0.5, 0.6, new THREE.MeshBasicMaterial({ color: 0xffe08a }), false);

      // 6. 8 PURPLE ARRIVAL PORTAL SQUARES + BIG "LOSER PORTAL" (s09-s11, s19)
      const portalMat = new THREE.MeshBasicMaterial({ color: 0x8a2be2 });
      const portalMat2 = new THREE.MeshBasicMaterial({ color: 0xb14cff });
      for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
        const pm = new THREE.Mesh(BOX, (r + c) % 2 ? portalMat2 : portalMat);
        pm.scale.set(0.9, 0.06, 0.9);
        pm.position.set(ox - 3.0 + c * 2.0, 1.33, oz - 3.8 + r * 2.0);
        hg.add(pm);
      }
      const bigPortal = new THREE.Mesh(BOX, portalMat);
      bigPortal.scale.set(3.2, 0.06, 2.2);
      bigPortal.position.set(ox, 1.33, oz + 5.5);
      hg.add(bigPortal);
      const lpLabel = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), makeFloatTextMat('LOSER PORTAL', '#111111'));
      lpLabel.position.set(ox, 1.37, oz + 7.1); lpLabel.rotation.x = -Math.PI / 2; hg.add(lpLabel);

      // Red "PLAY or DIE" text that floats beside Slenderman during his sightings (s07!)
      podText = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.0), makeFloatTextMat('PLAY or DIE', '#e02020'));
      podText.visible = false;
      hg.add(podText);

      // 7. DEEP NIGHT FOREST: 38 TALL PALE BIRCH & DARK OAK TREES + GRASS TUFTS (s01-s04, s07, s30)
      const treeCoords = [
        // Ring around clearing (s01-s05, s30)
        [-12, -8], [-16, -6], [-17, -1], [-15, 5], [-12, 11], [-8, 13], [-4, 15],
        [5, 14], [11, 12], [14, 1], [15, -4], [14, -9], [12, -14],
        // Outer forest depth for far/mid/near Slenderman sightings!
        [-21, -15], [-22, -7], [-21, 3], [-20, 12], [-17, 19], [-10, 21], [-3, 22],
        [4, 21], [11, 20], [18, 17], [21, 10], [22, 2], [21, -7], [20, -15],
        [-15, -18], [-19, -21], [8, -19], [16, -21],
        // Inner grove accents
        [-16, 11], [-9, 17], [9, 16], [17, -1], [-19, 8], [18, 6], [6, 19]
      ];
      treeCoords.forEach(([tx, tz], idx) => {
        const useBirch = idx % 3 !== 2;
        const h = 6.8 + (idx % 3) * 1.1;
        addHBox(ox + tx, 1.26, oz + tz, 0.95, h, 0.95, useBirch ? barkMat : darkBark, true, true, 'tree');
        addHBox(ox + tx, h - 2.2, oz + tz, 4.2, 1.8, 4.2, pineMat, false);
        addHBox(ox + tx, h - 0.5, oz + tz, 3.0, 1.6, 3.0, pineMat, false);
        addHBox(ox + tx, h + 1.0, oz + tz, 1.8, 1.2, 1.8, pineMat, false);
      });

      // Soft cool moonlight illuminating the cobblestone clearing & cave mouth
      const moonLight = new THREE.PointLight(0xd8e4ff, 1.65, 38, 1.15);
      moonLight.userData._clsOwn = true;
      moonLight.position.set(ox, 12.0, oz + 1.5);
      hg.add(moonLight);

      // 8. 5 AUTHENTIC SCRAWLED WHITE SLENDER PAGES MATCHING s06, s26, s28, s29, s07
      const noteSpecs = [
        { x: chestX,    z: chestZ + 0.1, y: 2.55, ry: 0,           l1: 'ALWAYS WATCHES', l2: 'NO EYES' }, // Page 1: above wooden chest (s26)
        { x: cx0,       z: cz0 - 3.6,    y: 2.75, ry: 0,           l1: 'NO NO NO NO',    l2: 'NO NO NO' }, // Page 2: inside dark stone cave (s28)
        { x: hx + 2.0,  z: hz + 1.6,     y: 2.65, ry: Math.PI / 2, l1: "DON'T LOOK",     l2: 'RUN AWAY' }, // Page 3: by the small white cabin (s29)
        { x: ax + 0.5,  z: az + 1.8,     y: 2.65, ry: Math.PI,     l1: 'HELP ME',        l2: '' },         // Page 4: in Creeper's stone corner (s06)
        { x: ox - 8.0,  z: oz + 14.2,    y: 2.75, ry: 0.25,        l1: 'FOLLOWS YOU',    l2: 'BEHIND U' }  // Page 5: deep forest tree (s07)
      ];
      noteSpecs.forEach((n, i) => {
        const grp = new THREE.Group();
        grp.position.set(n.x, n.y, n.z);
        const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.18), makeSlenderNoteMat(n.l1, n.l2));
        sheet.rotation.y = n.ry;
        grp.add(sheet);
        const sp = makeSpriteCard('📄', 'PAGE ' + (i + 1), '#181a20', '#ffffff', true);
        sp.scale.set(1.5, 0.65, 1); sp.position.set(0, 0.92, 0); grp.add(sp);
        hg.add(grp);
        items.push({ x: n.x, y: 1.26, z: n.z, mesh: grp, spin: null, got: false });
      });

      // Player's warm flashlight beam + subtle close fill
      flashlight = new THREE.PointLight(0xfff1d6, 2.4, 20, 1.3);
      flashlight.userData._clsOwn = true;
      hg.add(flashlight);
      fillLight = new THREE.PointLight(0x9ab3d8, 0.8, 10, 1.35);
      fillLight.userData._clsOwn = true;
      hg.add(fillLight);

      // 9. EPISODE CAMEOS:
      // (a) Skeleton with cool black sunglasses walking near the west forest hedge/trees (s01-s04)
      const skelGrp = new THREE.Group();
      const boneMat = new THREE.MeshLambertMaterial({ color: 0xd8dce0, emissive: 0x26282b });
      const boneDark = new THREE.MeshLambertMaterial({ color: 0x8b9096 });
      const shadeMat = new THREE.MeshBasicMaterial({ color: 0x0b0c10 });
      const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const sLegL = new THREE.Mesh(BOX, boneMat); sLegL.scale.set(0.14, 0.72, 0.14); sLegL.position.set(-0.14, 0.36, 0); skelGrp.add(sLegL);
      const sLegR = new THREE.Mesh(BOX, boneMat); sLegR.scale.set(0.14, 0.72, 0.14); sLegR.position.set( 0.14, 0.36, 0); skelGrp.add(sLegR);
      const sRib = new THREE.Mesh(BOX, boneDark); sRib.scale.set(0.46, 0.66, 0.22); sRib.position.y = 1.05; skelGrp.add(sRib);
      const sArmL = new THREE.Mesh(BOX, boneMat); sArmL.scale.set(0.12, 0.64, 0.12); sArmL.position.set(-0.32, 1.04, 0); skelGrp.add(sArmL);
      const sArmR = new THREE.Mesh(BOX, boneMat); sArmR.scale.set(0.12, 0.64, 0.12); sArmR.position.set( 0.32, 1.04, 0); skelGrp.add(sArmR);
      const sHead = new THREE.Mesh(BOX, boneMat); sHead.scale.set(0.48, 0.48, 0.48); sHead.position.y = 1.62; skelGrp.add(sHead);
      const sgBar = new THREE.Mesh(BOX, shadeMat); sgBar.scale.set(0.52, 0.08, 0.06); sgBar.position.set(0, 1.66, 0.26); skelGrp.add(sgBar);
      const sgL = new THREE.Mesh(BOX, shadeMat); sgL.scale.set(0.18, 0.13, 0.06); sgL.position.set(-0.13, 1.62, 0.26); skelGrp.add(sgL);
      const sgR = new THREE.Mesh(BOX, shadeMat); sgR.scale.set(0.18, 0.13, 0.06); sgR.position.set( 0.13, 1.62, 0.26); skelGrp.add(sgR);
      const shL = new THREE.Mesh(BOX, shineMat); shL.scale.set(0.05, 0.04, 0.07); shL.position.set(-0.17, 1.65, 0.27); skelGrp.add(shL);
      const shR = new THREE.Mesh(BOX, shineMat); shR.scale.set(0.05, 0.04, 0.07); shR.position.set( 0.09, 1.65, 0.27); skelGrp.add(shR);
      skelGrp.position.set(ox - 8.5, 1.26, oz + 5.0);
      skelGrp.rotation.y = 0.85;
      hg.add(skelGrp);

      // (b) Creeper cowering in the cobblestone corner alley with "HELP ME" note (s06)
      const crpGrp = new THREE.Group();
      const crpGreen = new THREE.MeshLambertMaterial({ color: 0x3eb83e, emissive: 0x0c280c });
      const crpFace = new THREE.MeshBasicMaterial({ color: 0x0b0e0b });
      for (const [fx, fz] of [[-0.14, 0.14], [0.14, 0.14], [-0.14, -0.14], [0.14, -0.14]]) {
        const ft = new THREE.Mesh(BOX, crpGreen); ft.scale.set(0.22, 0.42, 0.22); ft.position.set(fx, 0.21, fz); crpGrp.add(ft);
      }
      const cBody = new THREE.Mesh(BOX, crpGreen); cBody.scale.set(0.46, 0.78, 0.28); cBody.position.y = 0.80; crpGrp.add(cBody);
      const cHead = new THREE.Mesh(BOX, crpGreen); cHead.scale.set(0.48, 0.48, 0.48); cHead.position.y = 1.43; crpGrp.add(cHead);
      const cEyeL = new THREE.Mesh(BOX, crpFace); cEyeL.scale.set(0.11, 0.11, 0.04); cEyeL.position.set(-0.11, 1.48, 0.24); crpGrp.add(cEyeL);
      const cEyeR = new THREE.Mesh(BOX, crpFace); cEyeR.scale.set(0.11, 0.11, 0.04); cEyeR.position.set( 0.11, 1.48, 0.24); crpGrp.add(cEyeR);
      const cMouth = new THREE.Mesh(BOX, crpFace); cMouth.scale.set(0.16, 0.16, 0.04); cMouth.position.set(0, 1.34, 0.24); crpGrp.add(cMouth);
      const helpSign = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.55), makeSlenderNoteMat('HELP ME', ''));
      helpSign.position.set(0, 2.02, 0.18);
      crpGrp.add(helpSign);
      crpGrp.position.set(ax + 0.5, 1.26, az + 0.6);
      crpGrp.rotation.y = -2.35;
      hg.add(crpGrp);

      // (c) Herobrine waiting beside the LOSER PORTAL (s10)
      const hbGrp = new THREE.Group();
      const hbShirt = new THREE.MeshLambertMaterial({ color: 0x00a8b5, emissive: 0x002428 });
      const hbPants = new THREE.MeshLambertMaterial({ color: 0x3b3fb0, emissive: 0x0c0e28 });
      const hbSkin  = new THREE.MeshLambertMaterial({ color: 0xc99672, emissive: 0x261a12 });
      const hbHair  = new THREE.MeshLambertMaterial({ color: 0x3b2412 });
      const hbEye   = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const hLegL = new THREE.Mesh(BOX, hbPants); hLegL.scale.set(0.22, 0.72, 0.22); hLegL.position.set(-0.12, 0.36, 0); hbGrp.add(hLegL);
      const hLegR = new THREE.Mesh(BOX, hbPants); hLegR.scale.set(0.22, 0.72, 0.22); hLegR.position.set( 0.12, 0.36, 0); hbGrp.add(hLegR);
      const hTorso = new THREE.Mesh(BOX, hbShirt); hTorso.scale.set(0.48, 0.72, 0.24); hTorso.position.y = 1.08; hbGrp.add(hTorso);
      const hArmL = new THREE.Mesh(BOX, hbSkin); hArmL.scale.set(0.20, 0.68, 0.20); hArmL.position.set(-0.34, 1.06, 0); hbGrp.add(hArmL);
      const hArmR = new THREE.Mesh(BOX, hbSkin); hArmR.scale.set(0.20, 0.68, 0.20); hArmR.position.set( 0.34, 1.06, 0); hbGrp.add(hArmR);
      const hHead = new THREE.Mesh(BOX, hbSkin); hHead.scale.set(0.48, 0.48, 0.48); hHead.position.y = 1.68; hbGrp.add(hHead);
      const hHair = new THREE.Mesh(BOX, hbHair); hHair.scale.set(0.50, 0.14, 0.50); hHair.position.y = 1.88; hbGrp.add(hHair);
      const hEyeL = new THREE.Mesh(BOX, hbEye); hEyeL.scale.set(0.11, 0.06, 0.04); hEyeL.position.set(-0.11, 1.68, 0.25); hbGrp.add(hEyeL);
      const hEyeR = new THREE.Mesh(BOX, hbEye); hEyeR.scale.set(0.11, 0.06, 0.04); hEyeR.position.set( 0.11, 1.68, 0.25); hbGrp.add(hEyeR);
      hbGrp.position.set(ox + 2.6, 1.26, oz + 5.6);
      hbGrp.rotation.y = -0.8;
      hg.add(hbGrp);

      // 10. SLENDERMAN PROGRESSIVE REVEAL STATE (Starts HIDDEN — NEVER instant kills!)
      enemy = buildBlockySlender();
      enemy.visible = false; // Hidden at start until Stage 1 far sighting!
      enemyPos = { x: ox - 14.0, y: 1.26, z: oz - 14.0, speed: 1.85 };
      enemy.position.set(enemyPos.x, enemyPos.y, enemyPos.z);
      hg.add(enemy);

      slenderState = {
        phase: 'hidden',      // 'hidden' | 'far_sighting' | 'mid_sighting' | 'near_sighting' | 'stalking'
        stage: 0,             // 0=intro hidden, 1=far, 2=mid, 3=near, 4=stalking
        sightingsDone: 0,
        phaseTimer: 3.2,      // 3.2s grace period at start before first distant sighting
        stareTimer: 0,
        staticBurst: 0,
        droneCd: 0,
        staticLevel: 0,
        warningText: '',
        treeSpots: treeCoords.map(([tx, tz]) => ({ x: ox + tx, z: oz + tz }))
      };

      G.x = ox; G.y = 1.5; G.z = oz + 8.5; G.vy = 0; G.yaw = Math.PI;
      timer = 85;
    }

    st.horror = {
      kind, group: hg, ox, oz, items, collected: 0, total: items.length,
      timer, enemy, enemyPos, exitPos, closetPos, creakPos, padlocks, doorMesh,
      flashlight, fillLight, hiding: false, hideTimer: 0, hideCd: 0, creakCd: 0,
      savedPos, savedBg, savedFog, addedPlatforms,
      colliders, bounds, navNodes, navAdj, stairInfo, slender: slenderState, podText
    };
    st.phase = 'horror';
    horrorHudEl.classList.remove('hidden');
    camEl.classList.toggle('hidden', kind !== 'slender');
    diedEl.classList.add('hidden');
    updateHorrorHud();
    if (M.camera) M.camera.position.set(G.x, G.y + 4.0, G.z + 6.2);
    M.toast && M.toast(kind === 'granny'
      ? '👵 GRANNY HOUSE (2 Floors): Hide in the birch closet! Find 3 keys & escape the iron exit!'
      : '🌲 SLENDER FOREST: Find all 5 pages... watch the trees when the camera static rises!');
  }

  function updateHorrorHud() {
    const H = st.horror;
    if (!H) { horrorHudEl.classList.add('hidden'); return; }
    horrorHudEl.classList.remove('hidden');
    let goal = H.kind === 'granny'
      ? (H.collected < H.total ? `🔑 Keys: ${H.collected}/${H.total}` : '🚪 UNLOCKED! GO TO EXIT DOOR!')
      : `📄 Pages: ${H.collected}/${H.total}`;
    if (H.hiding) goal = '🙈 HIDING IN CLOSET (SAFE!)';
    horrorHudEl.innerHTML = `
      <span>${H.kind === 'granny' ? '🏚️ GRANNY HOUSE' : '🌲 SLENDER CABIN & FOREST'}</span>
      <span>${goal}</span>
      <span>⏱ ${Math.ceil(H.timer)}s</span>
      <button id="hhScare">👻 Scare FX: ${st.scareFx ? 'ON' : 'OFF'}</button>
      <button id="hhExit">🚪 Class</button>
    `;
    document.getElementById('hhScare').onclick = () => {
      st.scareFx = !st.scareFx;
      try { localStorage.setItem('msp_scare_fx', st.scareFx ? '1' : '0'); } catch {}
      updateHorrorHud();
    };
    document.getElementById('hhExit').onclick = () => {
      teardownHorror(true);
      st.phase = 'idle';
      refreshHud();
    };
  }

  function showPixelJumpScare(kind) {
    if (!st.scareFx) return;
    audio.boo();
    scareEl.innerHTML = `<canvas id="scareCv" width="64" height="64"></canvas><div class="scare-txt">${kind === 'granny' ? 'BOO!! GRANNY GOT YOU!' : 'SLENDER FOUND YOU!'}</div>`;
    const cv = document.getElementById('scareCv');
    const c = cv.getContext('2d');
    if (kind === 'granny') {
      // Dark red-tinted oak background
      c.fillStyle = '#1d0d12'; c.fillRect(0, 0, 64, 64);
      for (let y = 0; y < 64; y += 8) {
        c.fillStyle = y % 16 === 0 ? '#2b141a' : '#241016';
        c.fillRect(0, y, 64, 7);
      }
      // Raised bat silhouette on the right
      c.fillStyle = '#cfd4da';
      for (let i = 0; i < 16; i++) c.fillRect(50 + Math.floor(i / 3), 6 + i * 2, 5, 4);
      // White mottled nightgown shoulders
      c.fillStyle = '#e4e7ea'; c.fillRect(14, 48, 36, 16);
      c.fillStyle = '#c9ced3'; c.fillRect(18, 52, 6, 8); c.fillRect(38, 54, 8, 6);
      // Dark-grey arms
      c.fillStyle = '#5e5953'; c.fillRect(6, 48, 8, 16); c.fillRect(50, 40, 8, 24);
      // Blocky episode Granny head (mottled dark-grey hair + weathered grey face)
      c.fillStyle = '#474542'; c.fillRect(12, 8, 40, 40);
      c.fillStyle = '#9c9a96'; c.fillRect(16, 14, 32, 32);
      // Hair strands over top & sides
      c.fillStyle = '#363431';
      c.fillRect(12, 8, 40, 7); c.fillRect(12, 12, 6, 36); c.fillRect(46, 12, 6, 26);
      c.fillStyle = '#706d68';
      c.fillRect(14, 10, 4, 14); c.fillRect(24, 9, 3, 9); c.fillRect(38, 9, 4, 10); c.fillRect(47, 14, 3, 12);
      // Glowing red square eyes with tiny dark centers
      c.fillStyle = '#ff1a1a';
      c.fillRect(19, 22, 10, 10); c.fillRect(35, 22, 10, 10);
      c.fillStyle = '#ff8080';
      c.fillRect(20, 23, 3, 3); c.fillRect(36, 23, 3, 3);
      c.fillStyle = '#300000';
      c.fillRect(23, 26, 3, 3); c.fillRect(39, 26, 3, 3);
      // Dark open mouth & chin shadow
      c.fillStyle = '#1f1c1a'; c.fillRect(21, 36, 22, 7);
      c.fillStyle = '#45403b'; c.fillRect(25, 43, 14, 5);
    } else {
      // Dark night forest + VHS static scanlines
      c.fillStyle = '#07090e'; c.fillRect(0, 0, 64, 64);
      // Shadowy black tendrils radiating behind Slenderman
      c.fillStyle = '#181c26';
      for (let i = 0; i < 18; i++) {
        c.fillRect(4 + i, 12 + i * 2, 3, 3);
        c.fillRect(58 - i, 10 + i * 2, 3, 3);
        c.fillRect(2 + i, 44 - Math.floor(i / 2), 3, 3);
        c.fillRect(60 - i, 46 - Math.floor(i / 2), 3, 3);
      }
      // Black suit shoulders + white V-shirt + bright red tie
      c.fillStyle = '#0e1016'; c.fillRect(10, 42, 44, 22);
      c.fillStyle = '#1c202c'; c.fillRect(16, 44, 6, 18); c.fillRect(42, 44, 6, 18);
      c.fillStyle = '#f8f9fa';
      for (let y = 0; y < 14; y++) c.fillRect(23 + Math.floor(y * 0.6), 44 + y, 18 - Math.floor(y * 1.2), 2);
      c.fillStyle = '#e02020';
      c.fillRect(29, 45, 6, 5); c.fillRect(30, 50, 4, 14);
      // Stark PURE WHITE BLANK HEAD (zero eyes, zero mouth!)
      c.fillStyle = '#ffffff'; c.fillRect(18, 6, 28, 36);
      c.fillStyle = '#eef1f5'; c.fillRect(42, 6, 4, 36);
      // Subtle VHS static scanlines
      c.fillStyle = 'rgba(255,255,255,0.14)';
      for (let y = 0; y < 64; y += 4) c.fillRect(0, y, 64, 1);
      c.fillStyle = 'rgba(255,255,255,0.35)';
      c.fillRect(0, 17, 64, 2); c.fillRect(0, 49, 64, 1);
    }
    scareEl.classList.remove('hidden');
    clearTimeout(scareEl._t);
    scareEl._t = setTimeout(() => scareEl.classList.add('hidden'), 1150);
  }

  function finishHorror(passed, timedOut = false) {
    const H = st.horror;
    if (!H) return;
    const kind = H.kind;
    const collected = H.collected;
    const total = H.total;
    const timeLeft = H.timer;
    teardownHorror(true);
    st.phase = 'result';
    if (passed) {
      audio.fanfare();
      const g = timeLeft >= 18 ? 'A++' : 'A+';
      showGradePopup(g, GRADE_TABLE[g].coins, kind === 'granny' ? '🏆 Escaped Granny House!' : '🏆 Found All 5 Pages!',
        g === 'A++' ? 'Speedrun escape! Perfect!' : 'Horror lesson passed!');
    } else if (timedOut) {
      const g = collected >= total - 1 ? 'C' : (collected >= 1 ? 'F' : '-Z');
      if (kind === 'slender') { st.slenderAllFail = true; drawBlackboard(null); }
      showGradePopup(g, GRADE_TABLE[g].coins, '⏱️ Time Ran Out!', `Collected ${collected}/${total} before the bell!`);
    } else {
      showPixelJumpScare(kind);
      if (kind === 'slender') {
        diedEl.classList.remove('hidden');
        document.body.classList.add('slender-bw');
        setTimeout(() => {
          diedEl.classList.add('hidden');
          document.body.classList.remove('slender-bw');
        }, 2600);
      }
      st.slenderAllFail = kind === 'slender';
      if (kind === 'slender') drawBlackboard(null);
      const g = collected === 0 ? '-Z' : 'Z';
      showGradePopup(g, GRADE_TABLE[g].coins,
        kind === 'granny' ? '👻 Caught by Granny!' : '👻 Caught by Slenderman!',
        g === '-Z' ? '0 items collected... total disaster!' : `Collected ${collected}/${total} before getting caught!`);
    }
  }

  function teardownHorror(restorePlayer) {
    const H = st.horror;
    staticEl.style.opacity = '0';
    camEl.classList.add('hidden');
    if (!H) return;
    if (H.group && H.group.parent) H.group.parent.remove(H.group);
    if (H.addedPlatforms && H.addedPlatforms.length) {
      const rem = new Set(H.addedPlatforms);
      W.platforms = W.platforms.filter(p => !rem.has(p));
    }
    if (scene.background) scene.background.setHex(H.savedBg ?? 0x6ec3ff);
    if (H.savedFog) scene.fog = new THREE.Fog(H.savedFog.col, H.savedFog.near, H.savedFog.far);
    applySceneLightScale(st.discoOn ? 0.16 : 1.0);
    if (restorePlayer) {
      G.x = H.savedPos.x; G.y = Math.max(1.5, H.savedPos.y); G.z = H.savedPos.z; G.vy = 0;
      if (M.camera) M.camera.position.set(G.x, G.y + 4.5, G.z + 6.5);
    }
    st.horror = null;
    horrorHudEl.classList.add('hidden');
  }

  /* ================================================================== */
  /* GRADE POPUP & CO-OP GRADE BROADCAST (A++ down to -Z!)               */
  /* ================================================================== */
  function showGradePopup(grade, coins, title, sub) {
    const meta = getGradeMeta(grade);
    const cAmt = coins !== undefined ? coins : meta.coins;
    if (cAmt > 0) awardCoins(cAmt, `${grade}! +${cAmt} 🪙`);
    const myName = (Coop && Coop.myName) || 'You';
    st.grades.push({ name: myName, grade, title });
    if (Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'class_grade', id: Coop.id, name: myName, grade, title, eid: Coop.newEid() });
    }
    renderGradeModal(grade, cAmt, title, sub);
  }

  function renderGradeModal(grade, coins, title, sub) {
    const meta = getGradeMeta(grade);
    const peersHtml = st.grades.length > 1
      ? '<div class="cg-peers">' + st.grades.map(g => `${g.name}: <b style="color:${getGradeMeta(g.grade).color}">${g.grade}</b>`).join(' · ') + '</div>'
      : '';
    const coinText = coins > 0
      ? `+${coins} 🪙 COINS`
      : '0 🪙 COINS (Total Disaster!)';
    gradeEl.innerHTML = `
      <div style="font-size:12px;font-weight:900;opacity:.75;">MONSTER SCHOOL REPORT CARD</div>
      <div class="cg-grade ${meta.funny ? 'funny' : ''}" style="color:${meta.color};text-shadow:3px 3px 0 ${meta.shadow},0 0 18px ${meta.color}66;">${grade}</div>
      <div class="cg-tag" style="color:${meta.color};">${meta.tag}</div>
      <div class="cg-title">${title}</div>
      <div style="font-size:12px;opacity:.85;margin-bottom:4px;">${sub}</div>
      <div class="cg-coins" style="color:${coins > 0 ? '#69db7c' : '#ff6b6b'};">${coinText}</div>
      ${peersHtml}
      <button class="cg-ok" id="cgOk">BACK TO CLASS</button>
    `;
    gradeEl.classList.remove('hidden');
    document.getElementById('cgOk').onclick = () => {
      gradeEl.classList.add('hidden');
      st.phase = 'idle';
      refreshHud();
    };
  }

  /* ================================================================== */
  /* CONTEXTUAL HUD BUTTONS (Disco, Teacher Board, Station)              */
  /* ================================================================== */
  let lastHudKey = '';
  function refreshHud() {
    if (G.state !== 'playing' || ctx.current !== 'school' || st.horror) {
      actionsEl.classList.add('hidden');
      lastHudKey = '';
      return;
    }
    const isTouch = !document.getElementById('touch')?.classList.contains('hidden');
    actionsEl.classList.toggle('in-touch', isTouch);

    const nearDisco = Math.hypot(G.x - DISCO_BTN_POS.x, G.z - DISCO_BTN_POS.z) < 3.4;
    const nearBoard = Math.hypot(G.x - BOARD_POS.x, G.z - BOARD_POS.z) < 4.8;
    const teacher = isTeacher();
    const inClass = G.x < -2.5 && G.z < -1.0 && G.z > -20.5;
    const hasLesson = !!st.lesson;

    const key = [nearDisco, st.discoOn, audio.muted, nearBoard, teacher, inClass, hasLesson, st.phase].join('|');
    if (key === lastHudKey) return;
    lastHudKey = key;

    let html = '';
    if (nearBoard && teacher) {
      html += `<button class="cls-btn board" id="btnStartLesson">📋 START LESSON</button>`;
      if (hasLesson) html += `<button class="cls-btn end" id="btnEndLesson">⏹ END LESSON</button>`;
    } else if (nearBoard && !teacher) {
      const txt = hasLesson ? `📋 BOARD: ${st.lesson.title}` : '📋 Board (Teacher Herobrine starts)';
      html += `<div class="cls-info">${txt}</div>`;
    }
    if (nearDisco) {
      html += `<button class="cls-btn disco ${st.discoOn ? 'on' : ''}" id="btnClassDisco">${st.discoOn ? '🪩 STOP DISCO' : '🪩 DISCO'}</button>`;
    }
    if (st.discoOn && inClass) {
      html += `<button class="cls-btn dance" id="btnClassDance">💃 DANCE</button>`;
      html += `<button class="cls-btn mute" id="btnDiscoMute">${audio.muted ? '🔇 MUSIC OFF' : '🔊 MUSIC ON'}</button>`;
    }
    actionsEl.innerHTML = html;
    actionsEl.classList.toggle('hidden', !html);

    const bStart = document.getElementById('btnStartLesson');
    if (bStart) bStart.onclick = (e) => { e.stopPropagation(); startLesson(null, null, true); };
    const bEnd = document.getElementById('btnEndLesson');
    if (bEnd) bEnd.onclick = (e) => { e.stopPropagation(); endLesson(true); };
    const bDisco = document.getElementById('btnClassDisco');
    if (bDisco) bDisco.onclick = (e) => { e.stopPropagation(); setDisco(!st.discoOn, true); };
    const bDance = document.getElementById('btnClassDance');
    if (bDance) bDance.onclick = (e) => {
      e.stopPropagation();
      if (window.__mspEmotes && window.__mspEmotes.play) window.__mspEmotes.play('dance', true);
    };
    const bMute = document.getElementById('btnDiscoMute');
    if (bMute) bMute.onclick = (e) => {
      e.stopPropagation();
      audio.setMuted(!audio.muted);
      if (!audio.muted && st.discoOn) audio.startDisco();
      lastHudKey = '';
      refreshHud();
    };
  }

  /* ================================================================== */
  /* FRAME UPDATE                                                        */
  /* ================================================================== */
  let hudAccum = 0;
  function update(dt) {
    const nowSec = performance.now() * 0.001;
    if (!st.root || ctx.current !== 'school') return;
    if (st.grannyPortalSwirl && st.grannyPortalSwirl.material) {
      st.grannyPortalSwirl.material.opacity = 0.78 + 0.18 * Math.sin(nowSec * 3.8);
    }
    hudAccum += dt;
    if (hudAccum >= 0.18) { hudAccum = 0; refreshHud(); }

    // 1. Disco ball smooth lower/retract + spin + light spots
    if (st.discoRig) {
      const targetY = st.discoOn ? 4.55 : 7.65;
      st.discoY += (targetY - st.discoY) * Math.min(1, dt * 5.5);
      st.discoRig.position.y = st.discoY;
      if (!st.discoOn && st.discoY > 7.58) st.discoRig.visible = false;
      if (st.discoOn) {
        st.discoAngle += dt * 2.2;
        if (st.discoBall) st.discoBall.rotation.y = st.discoAngle;
                const dCols = [0xff2a85, 0x00f5d4, 0xffe066, 0xb53cff, 0x51cf66, 0xff922b];
        if (st.discoLight) {
          st.discoLight.color.setHex(dCols[Math.floor(st.discoAngle * 1.5) % dCols.length]);
        }
        if (st.discoBeams && st.discoBeams.userData.beamMats) {
          // Gentle wobble so rays sweep up and down as well as spinning around Y
          st.discoBeams.rotation.x = Math.sin(st.discoAngle * 0.7) * 0.14;
          st.discoBeams.rotation.z = Math.cos(st.discoAngle * 0.55) * 0.14;
          for (const bm of st.discoBeams.userData.beamMats) {
            bm.outerMat.opacity = 0.24 + 0.12 * Math.sin(st.discoAngle * 2.2 + bm.idx);
          }
        }
        for (const sp of st.discoSpots) {
          const a = sp.phase + st.discoAngle * sp.spd;
          sp.mesh.position.x = -9 + Math.cos(a) * sp.r;
          sp.mesh.position.z = -11.2 + Math.sin(a) * sp.r * 1.15;
        }
        for (const wd of st.discoWallDots) {
          const a = wd.phase + st.discoAngle * wd.spd;
          if (wd.mode === 'wall') {
            // Project dot around the 4 classroom walls (x: -14.8..-3.6, z: -19.5..-2.2)
            const ca = Math.cos(a), sa = Math.sin(a);
            const rx = 5.45, rz = 8.4;
            let px, pz;
            if (Math.abs(ca) * rz > Math.abs(sa) * rx) {
              px = ca > 0 ? -3.65 : -14.65;
              pz = -11.0 + (sa / Math.abs(ca)) * rx * 0.95;
              pz = Math.max(-19.2, Math.min(-2.8, pz));
              wd.mesh.rotation.set(0, ca > 0 ? -Math.PI / 2 : Math.PI / 2, 0);
            } else {
              pz = sa > 0 ? -2.6 : -19.45;
              px = -9.15 + (ca / Math.abs(sa)) * rz * 0.55;
              px = Math.max(-14.5, Math.min(-3.8, px));
              wd.mesh.rotation.set(0, sa > 0 ? Math.PI : 0, 0);
            }
            wd.mesh.position.set(px, wd.y + Math.sin(a * 2) * 0.35, pz);
          } else {
            wd.mesh.position.set(-9 + Math.cos(a) * wd.r, wd.y, -11.2 + Math.sin(a) * wd.r * 1.15);
          }
        }
        // Sweep rainbow wall/ceiling spotlight cones & cycle colors
        for (let i = 0; i < st.discoLamps.length; i++) {
          const lp = st.discoLamps[i];
          const t = st.discoAngle * 1.3 + lp.phase;
          lp.cone.rotation.z = lp.side * (0.48 + Math.sin(t) * 0.36);
          lp.cone.rotation.x = Math.cos(t * 0.85) * 0.42;
          const col = dCols[(i + Math.floor(st.discoAngle * 0.9)) % dCols.length];
          lp.bulbMat.color.setHex(col);
          lp.coneMat.color.setHex(col);
        }
        for (let i = 0; i < st.discoOrbs.length; i++) {
          const orb = st.discoOrbs[i];
          const oa = st.discoAngle * (i === 0 ? 1.4 : -1.2) + i * Math.PI;
          orb.position.set(-9 + Math.cos(oa) * 3.8, 4.8, -11.2 + Math.sin(oa) * 4.5);
          orb.color.setHex(dCols[(Math.floor(st.discoAngle * 1.2) + i * 3) % dCols.length]);
        }
      }
    }

    // 2. Bobbing desk marker & above-head sprite
    if (st.myMarker) {
      st.myMarker.position.y = 3.85 + Math.sin(performance.now() * 0.005) * 0.16;
    }
    if (st.headSprite) {
      positionHeadSprite();
      if (st.headSpriteLife > 0) {
        st.headSpriteLife -= dt;
        if (st.headSpriteLife <= 0) clearHeadSprite();
      }
    }

    // 3. Brewing water-pour animation
    if (st.phase === 'pouring' && st.myStation) {
      st.pourT += dt;
      const frac = Math.min(1, st.pourT / 2.1);
      st.myStation.bucketGrp.rotation.z = 0.25 + frac * 0.85;
      st.myStation.liquid.scale.y = 0.05 + frac * 0.55;
      st.myStation.liquid.position.y = 0.25 + frac * 0.27;
      const bar = document.getElementById('cpBarFill');
      if (bar) bar.style.width = Math.round(frac * 100) + '%';
      if (st.pourT >= 2.1) {
        st.myStation.bucketGrp.visible = false;
        st.phase = 'picking';
        showCurrentIngredient();
        renderLessonPanel();
      }
    }

    // 4. Cooking / Brewing progress bar
    if (st.phase === 'cooking') {
      st.cookT += dt;
      const frac = Math.min(1, st.cookT / 2.2);
      const bar = document.getElementById('cpBarFill');
      if (bar) bar.style.width = Math.round(frac * 100) + '%';
      if (st.cookT >= 2.2) finishCookingOrBrewing();
    }

    // 5. Potion visual effect timer
    if (st.potionEffect) {
      st.potionEffect.left -= dt;
      if (st.potionEffect.left <= 0) clearPotionEffect();
    }

    // 6. Horror mini-level loop (Granny Ground-Nav + Solid Walls, Slenderman Progressive Reveal)
    if (st.horror) {
      const H = st.horror;
      const hBg = H.kind === 'granny' ? 0x28395c : 0x05080f;
      if (scene.background) scene.background.setHex(hBg);
      if (scene.fog) { scene.fog.color.setHex(hBg); scene.fog.near = H.kind === 'granny' ? 14 : 10; scene.fog.far = H.kind === 'granny' ? 48 : 40; }

      // Enforce solid horizontal wall/furniture/tree collision for the PLAYER!
      if (H.colliders && H.colliders.length) {
        resolveHorizontalColliders(G, 0.36, 1.7, H.colliders, H.bounds);
      }
      // Smooth stair support for player on Granny's oak staircase
      if (H.kind === 'granny' && H.stairInfo) {
        const si = H.stairInfo;
        if (G.x >= si.minX + 0.1 && G.x <= si.maxX - 0.1 && G.z >= si.zBot && G.z <= si.zTop) {
          const frac = Math.max(0, Math.min(1, (G.z - si.zBot) / (si.zTop - si.zBot)));
          const stairY = si.yBot + frac * (si.yTop - si.yBot);
          if (G.y < stairY && G.y >= stairY - 0.95) {
            G.y = stairY;
            if (G.vy < 0) G.vy = 0;
            G.onGround = true;
          }
        }
      }

      H.timer -= dt;
      if (H.timer <= 0) {
        finishHorror(false, true);
        return;
      }

      // Collect keys / pages
      for (const it of H.items) {
        if (it.got) continue;
        if (it.spin) it.spin.rotation.y = nowSec * 2.6;
        else it.mesh.position.y = 2.65 + Math.sin(nowSec * 2.5 + it.x) * 0.12;
        if (Math.hypot(G.x - it.x, G.z - it.z) < 1.85 && Math.abs(G.y - (it.y ?? 1.26)) < 2.2) {
          it.got = true;
          it.mesh.visible = false;
          H.collected++;
          audio.ding();
          if (H.kind === 'granny') {
            if (H.padlocks && H.padlocks[H.collected - 1]) H.padlocks[H.collected - 1].visible = false;
            if (H.collected >= H.total && H.doorMesh) {
              H.doorMesh.material = new THREE.MeshBasicMaterial({ color: 0x2ecc71 });
              M.toast && M.toast('🚪 ALL 3 LOCKS OPEN! RUN TO THE FRONT EXIT DOOR!');
            } else {
              M.toast && M.toast(`🔑 Key ${H.collected}/${H.total} — padlock unlocked!`);
            }
          } else {
            M.toast && M.toast(`📄 Page ${H.collected}/${H.total} collected!`);
          }
          updateHorrorHud();
          if (H.kind === 'slender' && H.collected >= H.total) {
            finishHorror(true);
            return;
          }
        }
      }

      if (H.kind === 'granny') {
        if (H.hideCd > 0) H.hideCd -= dt;
        if (H.creakCd > 0) H.creakCd -= dt;
        const inCloset = H.closetPos && Math.hypot(G.x - H.closetPos.x, G.z - H.closetPos.z) < 1.6 && Math.abs(G.y - (H.closetPos.y ?? 1.26)) < 2.0;
        if (inCloset && H.hideCd <= 0) {
          if (!H.hiding) { H.hiding = true; H.hideTimer = 5.0; updateHorrorHud(); }
          H.hideTimer -= dt;
          if (H.hideTimer <= 0) { H.hiding = false; H.hideCd = 6.0; M.toast && M.toast('🙈 Closet time up! Keep moving!'); updateHorrorHud(); }
        } else if (H.hiding) {
          H.hiding = false; updateHorrorHud();
        }
        if (H.creakPos && H.creakCd <= 0 && Math.hypot(G.x - H.creakPos.x, G.z - H.creakPos.z) < 1.45 && Math.abs(G.y - (H.creakPos.y ?? 1.26)) < 1.8) {
          H.creakCd = 4.5;
          audio.tone(180, 0.14, 'sawtooth', 0.06, 0);
          audio.tone(130, 0.18, 'sawtooth', 0.05, 0.10);
          H.enemyPos.alertT = 4.5;
          H.enemyPos.alertX = H.creakPos.x;
          H.enemyPos.alertY = H.creakPos.y;
          H.enemyPos.alertZ = H.creakPos.z;
          H.enemyPos.pathTimer = 0;
          M.toast && M.toast('⚠️ CREAK! Granny heard the loose plank!');
        }
        if (H.collected >= H.total && H.exitPos && Math.hypot(G.x - H.exitPos.x, G.z - H.exitPos.z) < 2.3 && Math.abs(G.y - (H.exitPos.y ?? 1.26)) < 2.2) {
          finishHorror(true);
          return;
        }

        // --- GRANNY GROUND-ONLY WAYPOINT NAVIGATION & SOLID WALL COLLISION ---
        const ep = H.enemyPos;
        const F1 = 1.26, F2 = 5.46;
        const si = H.stairInfo;
        let tgtX = G.x, tgtY = G.y > 3.6 ? F2 : F1, tgtZ = G.z;
        let chasing = true;
        if (H.hiding) {
          chasing = false;
          const pNode = H.navNodes[ep.patrolList[ep.patrolIdx % ep.patrolList.length]];
          tgtX = pNode.x; tgtY = pNode.y; tgtZ = pNode.z;
          if (Math.hypot(ep.x - tgtX, ep.z - tgtZ) < 0.9 && Math.abs(ep.y - tgtY) < 0.8) {
            ep.patrolIdx = (ep.patrolIdx + 1) % ep.patrolList.length;
            ep.pathTimer = 0;
          }
        } else if (ep.alertT > 0) {
          ep.alertT -= dt;
          tgtX = ep.alertX; tgtY = ep.alertY ?? F2; tgtZ = ep.alertZ;
        }

        const sameFloor = Math.abs(ep.y - tgtY) < 0.8;
        const directClear = sameFloor && hasClearFloorPath(ep.x, ep.z, tgtX, tgtZ, ep.y, 0.44, H.colliders);
        let moveX = tgtX, moveZ = tgtZ;

        if (!directClear && H.navNodes && H.navAdj) {
          ep.pathTimer -= dt;
          if (ep.pathTimer <= 0 || !ep.path || ep.path.length === 0) {
            const sNode = nearestNavNode(H.navNodes, ep.x, ep.y, ep.z);
            const gNode = nearestNavNode(H.navNodes, tgtX, tgtY, tgtZ);
            ep.path = findNavPath(H.navNodes, H.navAdj, sNode, gNode);
            ep.pathTimer = 0.45;
          }
          while (ep.path.length > 0) {
            const wp = H.navNodes[ep.path[0]];
            if (Math.hypot(ep.x - wp.x, ep.z - wp.z) < 0.55 && Math.abs(ep.y - wp.y) < 1.1) {
              ep.path.shift();
            } else {
              break;
            }
          }
          if (ep.path.length > 0) {
            const wp = H.navNodes[ep.path[0]];
            moveX = wp.x; moveZ = wp.z;
          }
        } else {
          ep.path = [];
        }

        const dx = moveX - ep.x, dz = moveZ - ep.z;
        const dist = Math.hypot(dx, dz) || 0.001;
        const spd = (ep.alertT > 0 && !H.hiding) ? ep.speed * 1.16 : ep.speed;
        const stepDist = Math.min(dist, spd * dt);
        ep.x += (dx / dist) * stepDist;
        ep.z += (dz / dist) * stepDist;

        // Lock Granny's feet strictly to floor F1, stairs slope, or floor F2 — NEVER flying!
        if (si && ep.x >= si.minX - 0.15 && ep.x <= si.maxX + 0.15 && ep.z >= si.zBot && ep.z <= si.zTop) {
          const frac = Math.max(0, Math.min(1, (ep.z - si.zBot) / (si.zTop - si.zBot)));
          ep.y = si.yBot + frac * (si.yTop - si.yBot);
        } else {
          ep.y = ep.y > (F1 + F2) * 0.5 ? F2 : F1;
        }

        // Resolve wall/railing/furniture collisions & house interior bounds
        const hitWall = resolveHorizontalColliders(ep, 0.42, 1.8, H.colliders, H.bounds);
        if (hitWall) ep.pathTimer = 0; // replan via waypoints immediately if bumped

        // Walking animation (arm swing + subtle body step bob, feet stay planted on floor)
        if (H.enemy.userData.armR) H.enemy.userData.armR.rotation.x = Math.sin(nowSec * 7.5) * 0.35;
        H.enemy.position.set(ep.x, ep.y, ep.z);
        if (dist > 0.05) H.enemy.rotation.y = Math.atan2(dx, dz);

        const pDist = Math.hypot(G.x - ep.x, G.z - ep.z);
        if (!H.hiding && pDist < 1.35 && Math.abs(G.y - ep.y) < 1.75) {
          finishHorror(false, false);
          return;
        }
      } else {
        // --- SLENDERMAN PROGRESSIVE REVEAL & STALKING SYSTEM ---
        if (H.flashlight) {
          const yaw = G.yaw || 0;
          H.flashlight.position.set(G.x + Math.sin(yaw) * 2.6, G.y + 1.9, G.z + Math.cos(yaw) * 2.6);
          if (H.fillLight) H.fillLight.position.set(G.x, G.y + 2.2, G.z);
        }
        const ep = H.enemyPos;
        const SL = H.slender;
        const pickTreeSpot = (minD, maxD) => {
          const fwdX = Math.sin(G.yaw || 0), fwdZ = Math.cos(G.yaw || 0);
          let best = null, bestScore = -Infinity;
          for (const t of SL.treeSpots) {
            // Stand partly peeking beside the tree trunk
            const px = t.x + (t.x > G.x ? -1.05 : 1.05);
            const pz = t.z + (t.z > G.z ? -0.95 : 0.95);
            const d = Math.hypot(px - G.x, pz - G.z);
            if (d < minD || d > maxD) continue;
            const dot = ((px - G.x) * fwdX + (pz - G.z) * fwdZ) / (d || 1);
            // Prefer ahead/side trees so player actually sees him between trees!
            const sc = dot * 2.0 + Math.random() * 0.9;
            if (sc > bestScore) { bestScore = sc; best = { x: px, z: pz }; }
          }
          if (!best) {
            const ang = (G.yaw || 0) + (Math.random() - 0.5) * 1.1;
            const d = (minD + maxD) * 0.5;
            best = {
              x: Math.max(H.bounds.minX + 1.5, Math.min(H.bounds.maxX - 1.5, G.x + Math.sin(ang) * d)),
              z: Math.max(H.bounds.minZ + 1.5, Math.min(H.bounds.maxZ - 1.5, G.z + Math.cos(ang) * d))
            };
          }
          return best;
        };

        SL.phaseTimer -= dt;
        if (SL.staticBurst > 0) SL.staticBurst = Math.max(0, SL.staticBurst - dt);

        if (SL.phase === 'hidden') {
          H.enemy.visible = false;
          if (H.podText) H.podText.visible = false;
          SL.stareTimer = Math.max(0, SL.stareTimer - dt * 1.5);
          if (SL.phaseTimer <= 0) {
            // Escalate stage: 0->1 (far), 1->2 (mid), 2->3 (near), 3+ -> 4 (stalking)
            const nextStage = (SL.sightingsDone >= 3 || H.collected >= 3) ? 4 : Math.min(3, SL.sightingsDone + 1);
            SL.stage = nextStage;
            let spot;
            if (nextStage === 1) {
              SL.phase = 'far_sighting';
              spot = pickTreeSpot(15.5, 21.0);
              SL.phaseTimer = 6.5;
              SL.warningText = '👁️ Something is watching between the trees...';
              M.toast && M.toast(SL.warningText);
            } else if (nextStage === 2) {
              SL.phase = 'mid_sighting';
              spot = pickTreeSpot(10.5, 14.0);
              SL.phaseTimer = 6.2;
              SL.warningText = '⚠️ Static rising... he is getting closer!';
              M.toast && M.toast(SL.warningText);
            } else if (nextStage === 3) {
              SL.phase = 'near_sighting';
              spot = pickTreeSpot(6.4, 8.8);
              SL.phaseTimer = 5.8;
              SL.warningText = '🚨 HE IS CLOSE! Look away & keep moving!';
              M.toast && M.toast(SL.warningText);
            } else {
              SL.phase = 'stalking';
              spot = pickTreeSpot(7.0, 10.5);
              SL.phaseTimer = 6.0;
              SL.warningText = '☠️ SLENDERMAN IS HUNTING YOU! RUN!';
              M.toast && M.toast(SL.warningText);
            }
            ep.x = spot.x; ep.y = 1.26; ep.z = spot.z;
            H.enemy.visible = true;
            SL.staticBurst = 0.25;
            if (st.scareFx) audio.slenderDrone(0.25 * nextStage);
          }
        } else {
          // Visible during far_sighting / mid_sighting / near_sighting / stalking
          H.enemy.visible = true;
          const dx = G.x - ep.x, dz = G.z - ep.z;
          const pDist = Math.hypot(dx, dz) || 0.01;
          // Check if player is facing / looking toward Slenderman
          const fwdX = Math.sin(G.yaw || 0), fwdZ = Math.cos(G.yaw || 0);
          const toSlX = (ep.x - G.x) / pDist, toSlZ = (ep.z - G.z) / pDist;
          const lookDot = fwdX * toSlX + fwdZ * toSlZ;
          const lookingAt = lookDot > 0.55;

          if (lookingAt) SL.stareTimer += dt;
          else SL.stareTimer = Math.max(0, SL.stareTimer - dt * 1.2);

          if (SL.phase === 'stalking') {
            // Slowly drifts closer when stalking (pauses slightly if stared at)
            const moveSpd = lookingAt ? ep.speed * 0.45 : ep.speed;
            ep.x += (dx / pDist) * moveSpd * dt;
            ep.z += (dz / pDist) * moveSpd * dt;
            resolveHorizontalColliders(ep, 0.35, 2.5, H.colliders, H.bounds);
            if (SL.phaseTimer <= 0) {
              // Blink-teleport to another nearby tree
              SL.phase = 'hidden';
              SL.phaseTimer = 2.0;
              SL.staticBurst = 0.3;
              H.enemy.visible = false;
            }
          } else {
            // Far / Mid / Near sighting: vanish in static if looked at too long, approached, or timer expires!
            const vanishStare = SL.stage === 1 ? 1.8 : (SL.stage === 2 ? 2.0 : 2.9);
            const vanishDist  = SL.stage === 1 ? 11.5 : (SL.stage === 2 ? 6.8 : 0); // Stage 3 doesn't auto-vanish on close approach
            const shouldVanish =
              SL.phaseTimer <= 0 ||
              (SL.stage <= 2 && SL.stareTimer >= vanishStare) ||
              (vanishDist > 0 && pDist < vanishDist);
            if (shouldVanish) {
              SL.sightingsDone++;
              SL.phase = 'hidden';
              SL.phaseTimer = SL.stage === 1 ? 3.2 : 2.8;
              SL.stareTimer = 0;
              SL.staticBurst = 0.35;
              H.enemy.visible = false;
              if (st.scareFx) audio.slenderDrone(0.45);
            }
          }

          // Catch conditions (NEVER on Stage 1 or 2! Only Stage 3 prolonged close stare OR Stage 4 close catch)
          const caughtByStare = H.enemy.visible && SL.stage >= 3 && pDist < 9.5 && SL.stareTimer >= 2.8;
          const caughtByTouch = H.enemy.visible && SL.stage >= 4 && pDist < 1.85;
          if (caughtByStare || caughtByTouch) {
            finishHorror(false, false);
            return;
          }

          // Update tendrils, position, rotation & floating red "PLAY or DIE" (s07)
          if (H.enemy.userData.tendrils) {
            H.enemy.userData.tendrils.forEach((td, i) => {
              const s = i < 2 ? -1 : 1;
              td.rotation.z = s * (0.52 + (i % 2) * 0.30 + Math.sin(nowSec * 2.2 + i) * 0.12);
            });
          }
          H.enemy.position.set(ep.x, ep.y, ep.z);
          H.enemy.rotation.y = Math.atan2(dx, dz);
          if (H.podText) {
            H.podText.visible = H.enemy.visible;
            H.podText.position.set(ep.x, ep.y + 3.85, ep.z);
            if (M.camera) H.podText.lookAt(M.camera.position);
          }

          // Proximity static + audio drone
          const prox = Math.max(0, Math.min(1, (22 - pDist) / 18));
          const stageFloor = SL.stage === 1 ? 0.08 : (SL.stage === 2 ? 0.22 : (SL.stage === 3 ? 0.38 : 0.48));
          const targetStatic = H.enemy.visible
            ? Math.min(0.78, Math.max(stageFloor, prox * 0.65) + (lookingAt ? 0.12 : 0))
            : 0;
          SL.staticLevel = Math.max(targetStatic, SL.staticBurst > 0 ? 0.52 : 0);

          SL.droneCd -= dt;
          if (st.scareFx && H.enemy.visible && SL.droneCd <= 0) {
            audio.slenderDrone(SL.staticLevel);
            SL.droneCd = Math.max(0.45, 1.5 - SL.staticLevel * 1.1);
          }
        }

        // Apply camcorder static overlay
        const op = st.scareFx ? Math.max(SL.staticLevel, SL.staticBurst > 0 ? 0.48 : 0) : 0;
        if (op > 0.02) {
          staticEl.style.opacity = (op * (0.78 + Math.random() * 0.22)).toFixed(2);
        } else {
          staticEl.style.opacity = '0';
          SL.staticLevel = 0;
        }
      }

      if (hudAccum < 0.05) updateHorrorHud();
    }
  }

  /* ================================================================== */
  /* CO-OP MQTT PACKET HANDLERS                                          */
  /* ================================================================== */
  if (Coop && Coop.onPacketType) {
    Coop.onPacketType('class_disco', (m) => {
      if (ctx.current === 'school') setDisco(!!m.on, false);
    });
    Coop.onPacketType('class_lesson', (m) => {
      if (ctx.current === 'school' && m.spec) applyLesson(m.spec);
    });
    Coop.onPacketType('class_end', () => {
      if (ctx.current === 'school') endLesson(false);
    });
    Coop.onPacketType('class_grade', (m) => {
      if (ctx.current !== 'school') return;
      st.grades.push({ name: m.name || 'Friend', grade: m.grade || 'A', title: m.title || '' });
      M.toast && M.toast(`📋 ${m.name || 'Friend'} got ${m.grade} (${m.title})!`);
    });
    Coop.onPacketType('class_sync_req', () => {
      if (ctx.current !== 'school') return;
      if (st.lesson || st.discoOn) {
        Coop.send({ t: 'class_sync_state', id: Coop.id, spec: st.lesson, discoOn: st.discoOn, eid: Coop.newEid() });
      }
    });
    Coop.onPacketType('class_sync_state', (m) => {
      if (ctx.current !== 'school') return;
      if (m.discoOn && !st.discoOn) setDisco(true, false);
      if (m.spec && !st.lesson) applyLesson(m.spec);
    });
  }

  function unmount() {
    audio.stopDisco();
    clearLessonObjects();
    clearPotionEffect();
    st.discoOn = false;
    applySceneLightScale(1.0);
    staticEl.style.opacity = '0';
    camEl.classList.add('hidden');
    diedEl.classList.add('hidden');
    document.body.classList.remove('slender-bw');
    st.lesson = null;
    if (st.root && st.root.parent) st.root.parent.remove(st.root);
    st.root = null;
    actionsEl.classList.add('hidden');
    panelEl.classList.add('hidden');
    gradeEl.classList.add('hidden');
    horrorHudEl.classList.add('hidden');
    scareEl.classList.add('hidden');
    lastHudKey = '';
  }

  const api = {
    build, update, unmount,
    setDisco, startLesson, endLesson, isTeacher,
    showPixelJumpScare,
    state: st,
    COOK_RECIPES, BREW_RECIPES, GRADE_TABLE
  };
  window.__mspClassroom = api;
  return api;
}
