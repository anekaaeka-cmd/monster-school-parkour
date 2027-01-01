// Enterable Mars Bunker + Automatic Doors + Dust Storm + Disco Ball + Screen (Dino Runner & Video Calls)
// For Monster School Infinite Parkour (local module imported by js/arenas.js)
import * as THREE from '../vendor/three.module.js';

const DINO_BEST_KEY = 'msp_mars_dino_best_v1';

// Underground Bunker dimensions & world placement on Mars arena
// Canon (STRANDED ON MARS 17:50 / 18:20): flat metal hatch + satellite dish on surface;
// lit staircase descends underground to the bunker room (ceiling safely below y = -1.0 terrain).
const BX = 14.5;
const BY = -6.0;
// v53: roomier bunker (~35% bigger footprint). The doorway stays at Z = -8.5 so the staircase still lines up;
// the room grows backwards (-Z) and to both sides.
const BW = 13.5; // X: 7.75 .. 21.25 (was 10)
const BD = 12.2; // Z: -20.7 .. -8.5 (was 9)
const BH = 4.4;  // Y: -6.0 .. -1.6
const DOOR_Z = -8.5; // underground inner double doors facing +Z (unchanged)
const BZ = DOOR_Z - BD / 2; // -14.6
const DOOR_HALF = 1.55;     // doorway X: 12.95 .. 16.05
const DOOR_H = 3.1;

// Surface hatch opening (matches terrain cutout in js/arenas.js)
const HX = 14.5;
const HZ = -1.5;
const HATCH_W = 3.2; // X: 12.9 .. 16.1
const HATCH_D = 4.4; // Z: -3.7 .. +0.7
const STAIR_STEPS = 20;
const STAIR_RISE = Math.abs(BY) / STAIR_STEPS; // 0.30 per step (smooth auto-step in game.js!)
const STAIR_DEPTH = 0.42;
const STAIR_Z0 = HZ + HATCH_D / 2 - 0.25;      // +0.45 (top step at surface)

const EARTH_LINES = [
  'Hello?! Who is calling from Mars?!',
  'Wait... you are STILL stranded on Mars?! Do not forget your homework!',
  'Skeleton, stop throwing Mars rocks at the satellite dish!',
  'Hold on, Zombie is trying to fly the rescue rocket... oh no.',
  'Stay inside the bunker during dust storms! Class starts at 8 AM!',
  'Wait... is that disco music I hear in the bunker?!'
];

// Simple WebAudio helper (respects mute, zero external files)
class BunkerAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.discoTimer = null;
    this.discoStep = 0;
    this.windNode = null;
    this.windGain = null;
    this.ringTimer = null;
  }
  _ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { this.ctx = new AC(); } catch (e) { return null; }
    }
    if (this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch (e) {}
    }
    return this.ctx;
  }
  setMuted(m) {
    this.muted = !!m;
    if (this.muted) {
      this.stopDisco();
      this.stopWind();
      this.stopRing();
    }
  }
  beep(freq = 520, dur = 0.08, type = 'square', vol = 0.07) {
    const c = this._ensure();
    if (!c) return;
    const now = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    o.connect(g); g.connect(c.destination);
    o.start(now); o.stop(now + dur + 0.01);
  }
  doorWhoosh(opening) {
    const c = this._ensure();
    if (!c) return;
    const now = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(opening ? 170 : 280, now);
    o.frequency.exponentialRampToValueAtTime(opening ? 320 : 130, now + 0.22);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    o.connect(g); g.connect(c.destination);
    o.start(now); o.stop(now + 0.25);
  }
  startRing() {
    this.stopRing();
    const pulse = () => {
      if (this.muted) return;
      this.beep(440, 0.28, 'sine', 0.06);
      setTimeout(() => { if (this.ringTimer && !this.muted) this.beep(480, 0.28, 'sine', 0.06); }, 60);
    };
    pulse();
    this.ringTimer = setInterval(pulse, 1200);
  }
  stopRing() {
    if (this.ringTimer) { clearInterval(this.ringTimer); this.ringTimer = null; }
  }
  startDisco() {
    if (this.discoTimer || this.muted) return;
    // Original 120 BPM chiptune-funk disco loop (bass + hi-hat + bright synth chords)
    const bass = [130.8, 130.8, 155.6, 174.6, 196.0, 174.6, 155.6, 146.8];
    const lead = [523.3, 0, 622.3, 523.3, 698.5, 622.3, 523.3, 392.0];
    this.discoStep = 0;
    const stepFn = () => {
      if (this.muted) { this.stopDisco(); return; }
      const c = this._ensure();
      if (!c) return;
      const s = this.discoStep % 8;
      this.discoStep++;
      const now = c.currentTime;
      // Kick on even steps
      if (s % 2 === 0) {
        const ko = c.createOscillator();
        const kg = c.createGain();
        ko.type = 'sine';
        ko.frequency.setValueAtTime(135, now);
        ko.frequency.exponentialRampToValueAtTime(42, now + 0.11);
        kg.gain.setValueAtTime(0.11, now);
        kg.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        ko.connect(kg); kg.connect(c.destination);
        ko.start(now); ko.stop(now + 0.14);
      }
      // Funky bass
      const bo = c.createOscillator();
      const bg = c.createGain();
      bo.type = 'triangle';
      bo.frequency.setValueAtTime(bass[s], now);
      bg.gain.setValueAtTime(0.08, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      bo.connect(bg); bg.connect(c.destination);
      bo.start(now); bo.stop(now + 0.21);
      // Bright disco synth stab
      if (lead[s] > 0) {
        const lo = c.createOscillator();
        const lg = c.createGain();
        lo.type = 'square';
        lo.frequency.setValueAtTime(lead[s], now);
        lg.gain.setValueAtTime(0.035, now);
        lg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        lo.connect(lg); lg.connect(c.destination);
        lo.start(now); lo.stop(now + 0.15);
      }
    };
    stepFn();
    this.discoTimer = setInterval(stepFn, 250);
  }
  stopDisco() {
    if (this.discoTimer) { clearInterval(this.discoTimer); this.discoTimer = null; }
  }
  updateWind(active, inside) {
    if (!active || this.muted) { this.stopWind(); return; }
    const targetVol = inside ? 0.006 : 0.038;
    if (!this.windNode) {
      const c = this._ensure();
      if (!c) return;
      const len = c.sampleRate * 2;
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.5;
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const flt = c.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = 340;
      flt.Q.value = 1.4;
      const g = c.createGain();
      g.gain.value = targetVol;
      src.connect(flt); flt.connect(g); g.connect(c.destination);
      try { src.start(); } catch (e) {}
      this.windNode = src;
      this.windGain = g;
    } else if (this.windGain && this.ctx) {
      this.windGain.gain.setTargetAtTime(targetVol, this.ctx.currentTime, 0.25);
    }
  }
  stopWind() {
    if (this.windNode) {
      try { this.windNode.stop(); } catch (e) {}
      this.windNode = null;
      this.windGain = null;
    }
  }
}

// Pixel-art character face drawer for the video-call screen (all 9 Monster School characters!)
function drawBlockyCharacter(c, charName, t, w, h, isEarthSchool) {
  c.imageSmoothingEnabled = false;
  // Background
  if (isEarthSchool) {
    // Red-brick Monster School classroom
    c.fillStyle = '#8b3727';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#a44835';
    for (let y = 0; y < h; y += 14) {
      const off = ((y / 14) % 2) * 14;
      for (let x = -14; x < w; x += 28) c.fillRect(x + off + 1, y + 1, 25, 11);
    }
    // Green chalkboard behind teacher
    c.fillStyle = '#6c4727';
    c.fillRect(24, 14, w - 48, h - 54);
    c.fillStyle = '#1e4a31';
    c.fillRect(30, 20, w - 60, h - 66);
    c.fillStyle = 'rgba(255,255,255,0.65)';
    c.font = 'bold 11px monospace';
    c.fillText('MONSTER SCHOOL', 40, 38);
    c.fillText('HW: PAGE 42', 40, 54);
    // Wall clock
    c.fillStyle = '#f2f4f8';
    c.fillRect(w - 40, 12, 22, 22);
    c.fillStyle = '#222';
    c.fillRect(w - 30, 16, 2, 8);
    c.fillRect(w - 30, 22, 7, 2);
  } else {
    // Sci-fi Mars bunker call room background
    c.fillStyle = '#112224';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#193538';
    for (let x = 0; x < w; x += 24) c.fillRect(x, 0, 2, h);
    for (let y = 0; y < h; y += 24) c.fillRect(0, y, w, 2);
    c.fillStyle = 'rgba(57,255,112,0.12)';
    c.fillRect(0, Math.floor((t * 40) % h), w, 6);
  }

  const bob = Math.sin(t * 4.5) * 3;
  const cx = Math.floor(w / 2);
  const cy = Math.floor(h * 0.56 + bob);
  const talk = Math.abs(Math.sin(t * 9.5)) > 0.45;
  const blink = (t % 3.6) > 3.45;

  // Shoulders / torso
  const shirtMap = {
    'Herobrine': '#009999',
    'Skeleton': '#cfd3d8',
    'Wither Skeleton': '#26262a',
    'Creeper': '#3fae3a',
    'Enderman': '#17171c',
    'Zombie': '#00a2a2',
    'Zombie Pigman': '#d68f8f',
    'Slime': '#68d452',
    'Ghast': '#eceef2'
  };
  c.fillStyle = shirtMap[charName] || '#3a7bff';
  c.fillRect(cx - 44, cy + 32, 88, 56);
  c.fillStyle = 'rgba(0,0,0,0.18)';
  c.fillRect(cx - 44, cy + 32, 12, 56);
  c.fillRect(cx + 32, cy + 32, 12, 56);

  // Head cube (68x68)
  const hx = cx - 34, hy = cy - 38, hs = 68;
  if (charName === 'Herobrine') {
    c.fillStyle = '#c5926b'; c.fillRect(hx, hy, hs, hs);
    // Brown hair
    c.fillStyle = '#472a14';
    c.fillRect(hx, hy, hs, 16);
    c.fillRect(hx, hy + 16, 10, 10);
    c.fillRect(hx + hs - 10, hy + 16, 10, 10);
    // Glowing white Herobrine eyes
    c.fillStyle = '#ffffff';
    c.fillRect(hx + 12, hy + 30, 16, 9);
    c.fillRect(hx + 40, hy + 30, 16, 9);
    // Nose & beard/mouth
    c.fillStyle = '#9e6d4b'; c.fillRect(hx + 28, hy + 40, 12, 7);
    c.fillStyle = '#472a14'; c.fillRect(hx + 20, hy + 48, 28, 12);
    c.fillStyle = talk ? '#2a1608' : '#7b4f32';
    c.fillRect(hx + 26, hy + 50, 16, talk ? 8 : 4);
  } else if (charName === 'Skeleton' || charName === 'Wither Skeleton') {
    const isW = charName === 'Wither Skeleton';
    c.fillStyle = isW ? '#2c2c32' : '#dfe3e8'; c.fillRect(hx, hy, hs, hs);
    c.fillStyle = isW ? '#1d1d22' : '#b7bec8'; c.fillRect(hx, hy + hs - 8, hs, 8);
    // Eyes
    c.fillStyle = isW ? '#111115' : '#262a30';
    c.fillRect(hx + 11, hy + 28, 16, 12);
    c.fillRect(hx + 41, hy + 28, 16, 12);
    if (isW) {
      c.fillStyle = '#55ff77';
      c.fillRect(hx + 16, hy + 32, 6, 5);
      c.fillRect(hx + 46, hy + 32, 6, 5);
    }
    // Nose & teeth
    c.fillStyle = isW ? '#111115' : '#3a404a';
    c.fillRect(hx + 29, hy + 42, 10, 7);
    c.fillRect(hx + 14, hy + 52, 40, talk ? 11 : 7);
  } else if (charName === 'Creeper') {
    c.fillStyle = '#46b840'; c.fillRect(hx, hy, hs, hs);
    c.fillStyle = '#2d8a28'; c.fillRect(hx + 4, hy + 4, 12, 12); c.fillRect(hx + 48, hy + 8, 14, 14);
    c.fillStyle = '#111';
    c.fillRect(hx + 12, hy + 20, 15, 15);
    c.fillRect(hx + 41, hy + 20, 15, 15);
    c.fillRect(hx + 27, hy + 35, 14, 14);
    c.fillRect(hx + 20, hy + 42, 28, 12);
    c.fillRect(hx + 20, hy + 54, 9, 10);
    c.fillRect(hx + 39, hy + 54, 9, 10);
  } else if (charName === 'Enderman') {
    c.fillStyle = '#16161c'; c.fillRect(hx, hy, hs, hs);
    c.fillStyle = '#e56dff';
    c.fillRect(hx + 8, hy + 30, 20, 8);
    c.fillRect(hx + 40, hy + 30, 20, 8);
    c.fillStyle = '#ffffff';
    c.fillRect(hx + 14, hy + 30, 8, 8);
    c.fillRect(hx + 46, hy + 30, 8, 8);
    if (talk) { c.fillStyle = '#4a175c'; c.fillRect(hx + 22, hy + 48, 24, 9); }
  } else if (charName === 'Zombie') {
    c.fillStyle = '#5d8e47'; c.fillRect(hx, hy, hs, hs);
    c.fillStyle = '#3c612c'; c.fillRect(hx, hy, hs, 14);
    c.fillStyle = '#151c12';
    c.fillRect(hx + 12, hy + 28, 15, 10);
    c.fillRect(hx + 41, hy + 28, 15, 10);
    c.fillStyle = '#3b582c';
    c.fillRect(hx + 22, hy + 48, 24, talk ? 10 : 6);
  } else if (charName === 'Slime') {
    c.fillStyle = '#73e05c'; c.fillRect(hx, hy, hs, hs);
    c.fillStyle = '#51b53d'; c.fillRect(hx + 6, hy + 6, hs - 12, hs - 12);
    c.fillStyle = '#163410';
    c.fillRect(hx + 14, hy + 26, 12, blink ? 3 : 12);
    c.fillRect(hx + 42, hy + 26, 12, blink ? 3 : 12);
    c.fillRect(hx + 28, hy + 46, 12, talk ? 10 : 6);
  } else if (charName === 'Ghast') {
    c.fillStyle = '#f2f4f8'; c.fillRect(hx, hy, hs, hs);
    c.fillStyle = '#c8ced8'; c.fillRect(hx, hy + 56, hs, 12);
    c.fillStyle = '#2a2e38';
    c.fillRect(hx + 12, hy + 28, 14, 7);
    c.fillRect(hx + 42, hy + 28, 14, 7);
    c.fillStyle = talk ? '#d94545' : '#333';
    c.fillRect(hx + 26, hy + 44, 16, talk ? 12 : 6);
  } else {
    // Zombie Pigman / fallback
    c.fillStyle = '#e29d9d'; c.fillRect(hx, hy, hs, hs);
    c.fillStyle = '#5a8e46'; c.fillRect(hx + 34, hy, 34, 38);
    c.fillStyle = '#111';
    c.fillRect(hx + 12, hy + 28, 12, 10);
    c.fillRect(hx + 44, hy + 28, 12, 10);
    c.fillStyle = '#c67373'; c.fillRect(hx + 22, hy + 44, 24, 14);
  }
}

export function createMarsBunkerSystem(M, Coop, ctx, marsBot) {
  const { scene, camera, G, W } = M;
  const audio = new BunkerAudio();

  const st = {
    active: false,
    group: null,
    leftDoor: null,
    rightDoor: null,
    doorLights: [],
    dish: null,
    doorOpen: 0,      // 0 = closed, 1 = open (inner underground doors)
    doorWasOpen: false,
    hatchOpen: 0,     // 0 = closed, 1 = open (surface metal hatch)
    hatchWasOpen: false,
    hatchLeft: null,
    hatchRight: null,
    hatchLights: [],
    hatchPlat: null,
    platforms: [],
    inside: false,
    inShaft: false,
    nearScreen: false,
    // Screen canvas texture on back wall
    wallScreenCanvas: null,
    wallScreenCtx: null,
    wallScreenTex: null,
    wallScreenTick: 0,
    // Disco
    discoOn: false,
    discoBall: null,
    discoBeams: null,
    discoLight: null,
    inLight: null,
    discoSpots: [],
    discoAngle: 0,
    // Dust storm
    stormOn: false,
    stormAutoTimer: 26, // calm for 26s before first optional natural storm
    stormManual: false,
    stormPoints: null,
    stormPositions: null,
    // Modal state
    modalOpen: false,
    tab: 'dino',
    // Call state
    callMode: 'idle', // 'idle' | 'ringing_earth' | 'earth' | 'ringing_friend' | 'friend'
    callPeerId: null,
    callPeerName: '',
    callPeerChar: 'Herobrine',
    callTimer: 0,
    callLineIdx: 0,
    callLineTimer: 0,
    incomingCall: null, // { id, name, char }
  };

  /* ------------------------------------------------------------------ */
  /* STYLES & DOM UI                                                     */
  /* ------------------------------------------------------------------ */
  if (!document.getElementById('msp-bunker-style')) {
    const style = document.createElement('style');
    style.id = 'msp-bunker-style';
    style.textContent = `
#bunkerStormVig{
  position:fixed;inset:0;pointer-events:none;z-index:12;
  background:radial-gradient(ellipse at center, rgba(232,120,38,0) 45%, rgba(215,92,22,0.46) 100%);
  opacity:0;transition:opacity .45s ease;
}
#bunkerStormVig.on{opacity:1;}
#bunkerBar{
  position:fixed;right:14px;bottom:146px;z-index:26;
  display:flex;flex-wrap:wrap;justify-content:flex-end;gap:7px;max-width:340px;
}
/* v55: sit just below the top HUD row so STORM no longer covers HACK BOT */
#bunkerBar.in-touch{bottom:auto;top:62px;right:12px;}
@media (orientation: portrait){
  #bunkerBar.in-touch{top:104px;}
}
#bunkerBar.hidden{display:none !important;}
.bk-btn{
  padding:8px 12px;border-radius:13px;border:2px solid rgba(255,255,255,.35);
  font-weight:900;font-size:12px;color:#fff;cursor:pointer;
  box-shadow:0 4px 12px rgba(0,0,0,.4);user-select:none;-webkit-tap-highlight-color:transparent;
}
.bk-btn:active{transform:scale(.95);}
.bk-btn.term{background:linear-gradient(180deg,#25c967,#128540);color:#061f10;border-color:#9affbe;}
.bk-btn.disco{background:linear-gradient(180deg,#b74bff,#6d1cc9);border-color:#f0b8ff;}
.bk-btn.disco.on{background:linear-gradient(180deg,#ff4fd8,#a818c9);box-shadow:0 0 16px rgba(255,80,220,.75);}
.bk-btn.groove{background:linear-gradient(180deg,#ff9c2a,#d95f08);}
.bk-btn.storm{background:linear-gradient(180deg,#d96b27,#963f0e);}
.bk-btn.storm.on{background:linear-gradient(180deg,#ff8c38,#c94a0c);border-color:#ffd099;}
.bk-btn.mute{background:rgba(20,26,38,.86);padding:8px 10px;}
.bk-btn.hidden{display:none !important;}

#bunkerModal{
  position:fixed;inset:0;z-index:85;display:flex;align-items:center;justify-content:center;
  background:rgba(4,10,12,.78);backdrop-filter:blur(4px);padding:10px;
}
#bunkerModal.hidden{display:none !important;}
.bk-term{
  width:min(560px,96vw);max-height:92vh;overflow-y:auto;
  background:#0a1416;border:3px solid #39ff70;border-radius:16px;
  box-shadow:0 0 34px rgba(57,255,112,.3),0 14px 40px rgba(0,0,0,.75);
  color:#d9ffe4;font-family:monospace;padding:12px 14px;
}
.bk-term-head{
  display:flex;align-items:center;justify-content:space-between;gap:8px;
  border-bottom:1px solid rgba(57,255,112,.35);padding-bottom:8px;margin-bottom:10px;
}
.bk-term-title{font-weight:900;font-size:15px;color:#39ff70;letter-spacing:.5px;}
.bk-tabs{display:flex;gap:6px;}
.bk-tab{
  padding:6px 12px;border-radius:9px;border:1px solid rgba(57,255,112,.45);
  background:rgba(57,255,112,.1);color:#a7ffc0;font-weight:900;font-size:12px;cursor:pointer;
}
.bk-tab.on{background:#39ff70;color:#05210e;}
.bk-close{
  padding:5px 10px;border-radius:9px;border:1px solid rgba(255,100,100,.55);
  background:rgba(255,70,70,.22);color:#ffd2d2;font-weight:900;font-size:12px;cursor:pointer;
}
.bk-pane.hidden{display:none !important;}

/* Dino runner */
.bk-dino-hud{
  display:flex;justify-content:space-between;align-items:center;
  font-size:13px;font-weight:900;color:#8affaa;margin-bottom:6px;
}
#bkDinoCanvas{
  width:100%;height:auto;max-height:210px;display:block;
  border:2px solid #2b6e3f;border-radius:10px;background:#1c110c;
  image-rendering:pixelated;touch-action:manipulation;cursor:pointer;
}
.bk-dino-ctrl{
  display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px;
}
.bk-act{
  padding:8px 16px;border-radius:10px;border:2px solid #59ff8b;
  background:#197a3a;color:#fff;font-weight:900;font-size:13px;cursor:pointer;
}
.bk-act:active{transform:scale(.96);}
.bk-act.red{border-color:#ff8f8f;background:#b82525;}
.bk-act.blue{border-color:#8fd3ff;background:#1d6aa8;}
.bk-hint{font-size:11px;color:#88bfa0;}

/* Video Call */
.bk-call-list{display:flex;flex-direction:column;gap:8px;}
.bk-call-card{
  display:flex;align-items:center;justify-content:space-between;gap:10px;
  padding:10px 12px;border-radius:11px;background:rgba(57,255,112,.08);
  border:1px solid rgba(57,255,112,.32);
}
.bk-call-card strong{color:#fff;font-size:13px;display:block;}
.bk-call-card small{color:#91cfa4;font-size:11px;}
.bk-call-stage{text-align:center;}
#bkCallCanvas{
  width:100%;max-width:340px;height:auto;display:block;margin:0 auto;
  border:2px solid #39ff70;border-radius:12px;background:#091416;image-rendering:pixelated;
}
.bk-call-sub{
  margin:8px auto 0;padding:8px 10px;border-radius:9px;
  background:rgba(0,0,0,.55);border:1px solid rgba(57,255,112,.35);
  color:#eafff0;font-size:13px;min-height:36px;max-width:440px;
}
.bk-call-bar{display:flex;justify-content:center;gap:8px;margin-top:8px;flex-wrap:wrap;}
.bk-call-meta{font-size:12px;color:#6dff96;font-weight:900;margin-bottom:6px;}

/* Incoming call popup */
#bunkerIncoming{
  position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:92;
  background:#0a1719;border:2px solid #39ff70;border-radius:14px;
  padding:10px 14px;box-shadow:0 10px 30px rgba(0,0,0,.7);
  display:flex;align-items:center;gap:10px;color:#fff;font-family:monospace;
}
#bunkerIncoming.hidden{display:none !important;}
@media (max-height: 450px){
  .bk-term{padding:8px 12px;}
  .bk-term-head{padding-bottom:5px;margin-bottom:6px;}
  #bkCallCanvas{max-height:132px;width:auto;}
  #bkDinoCanvas{max-height:145px;}
  .bk-call-sub{margin-top:5px;padding:5px 8px;min-height:24px;font-size:12px;}
  .bk-call-bar{margin-top:6px;}
}
`;
    document.head.appendChild(style);
  }

  // Storm vignette overlay
  let stormVig = document.getElementById('bunkerStormVig');
  if (!stormVig) {
    stormVig = document.createElement('div');
    stormVig.id = 'bunkerStormVig';
    document.body.appendChild(stormVig);
  }

  // Floating bunker action bar
  let barEl = document.getElementById('bunkerBar');
  if (!barEl) {
    barEl = document.createElement('div');
    barEl.id = 'bunkerBar';
    barEl.className = 'hidden';
    barEl.innerHTML = `
      <button class="bk-btn term hidden" id="btnBunkerScreen">🖥️ SCREEN</button>
      <button class="bk-btn disco hidden" id="btnBunkerDisco">🪩 DISCO</button>
      <button class="bk-btn groove hidden" id="btnBunkerGroove">💃 DANCE</button>
      <button class="bk-btn term hidden" id="btnBunkerExit" title="Return to Mars surface">⬆️ SURFACE</button>
      <button class="bk-btn mute hidden" id="btnBunkerMute" title="Mute bunker music/wind">🔊</button>
      <button class="bk-btn storm" id="btnBunkerStorm">🌪️ STORM</button>
    `;
    document.body.appendChild(barEl);
  }
  const btnScreen = barEl.querySelector('#btnBunkerScreen');
  const btnDisco = barEl.querySelector('#btnBunkerDisco');
  const btnGroove = barEl.querySelector('#btnBunkerGroove');
  const btnMute = barEl.querySelector('#btnBunkerMute');
  const btnStorm = barEl.querySelector('#btnBunkerStorm');
  const btnExit = barEl.querySelector('#btnBunkerExit');

  // Screen Terminal Modal
  let modalEl = document.getElementById('bunkerModal');
  if (!modalEl) {
    modalEl = document.createElement('div');
    modalEl.id = 'bunkerModal';
    modalEl.className = 'hidden';
    modalEl.innerHTML = `
      <div class="bk-term">
        <div class="bk-term-head">
          <div class="bk-term-title">🖥️ MARS BUNKER TERMINAL</div>
          <div class="bk-tabs">
            <button class="bk-tab on" id="bkTabDino">🦖 PLAY</button>
            <button class="bk-tab" id="bkTabCall">📞 CALL</button>
            <button class="bk-close" id="bkBtnClose">✖</button>
          </div>
        </div>
        <div class="bk-pane" id="bkPaneDino">
          <div class="bk-dino-hud">
            <span>🦖 MARS DINO RUN</span>
            <span>SCORE: <b id="bkDinoScore">0</b> &nbsp;|&nbsp; BEST: <b id="bkDinoBest">0</b></span>
          </div>
          <canvas id="bkDinoCanvas" width="520" height="200"></canvas>
          <div class="bk-dino-ctrl">
            <span class="bk-hint">Tap screen or press SPACE to jump over Mars cacti!</span>
            <div style="display:flex;gap:6px;">
              <button class="bk-act" id="bkDinoJumpBtn">⬆️ JUMP</button>
              <button class="bk-act blue hidden" id="bkDinoRetryBtn">🔄 RETRY</button>
            </div>
          </div>
        </div>
        <div class="bk-pane hidden" id="bkPaneCall">
          <div id="bkCallMenu" class="bk-call-list">
            <div class="bk-call-card">
              <div>
                <strong>🌍 Call Earth (Monster School)</strong>
                <small>Dial +72 • Video link to Mr. Herobrine's classroom</small>
              </div>
              <button class="bk-act" id="bkCallEarthBtn">📞 CALL</button>
            </div>
            <div id="bkFriendsWrap" class="bk-call-list"></div>
          </div>
          <div id="bkCallActive" class="bk-call-stage hidden">
            <div class="bk-call-meta" id="bkCallMeta">CONNECTING...</div>
            <canvas id="bkCallCanvas" width="320" height="190"></canvas>
            <div class="bk-call-sub" id="bkCallSub">Dialing +72...</div>
            <div class="bk-call-bar">
              <button class="bk-act blue hidden" id="bkCallNextBtn">💬 NEXT</button>
              <button class="bk-act blue hidden" id="bkCallChatBtn">💬 CHAT</button>
              <button class="bk-act red" id="bkCallHangBtn">📵 HANG UP</button>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modalEl);
  }

  // Incoming Call Popup
  let incEl = document.getElementById('bunkerIncoming');
  if (!incEl) {
    incEl = document.createElement('div');
    incEl.id = 'bunkerIncoming';
    incEl.className = 'hidden';
    incEl.innerHTML = `
      <span id="bkIncText">📞 Incoming call...</span>
      <button class="bk-act" id="bkIncAccept">✅ Accept</button>
      <button class="bk-act red" id="bkIncDecline">❌ Decline</button>
    `;
    document.body.appendChild(incEl);
  }

  const dinoCanvas = modalEl.querySelector('#bkDinoCanvas');
  const dinoCtx = dinoCanvas.getContext('2d');
  const dinoScoreEl = modalEl.querySelector('#bkDinoScore');
  const dinoBestEl = modalEl.querySelector('#bkDinoBest');
  const dinoJumpBtn = modalEl.querySelector('#bkDinoJumpBtn');
  const dinoRetryBtn = modalEl.querySelector('#bkDinoRetryBtn');

  const callMenuEl = modalEl.querySelector('#bkCallMenu');
  const friendsWrapEl = modalEl.querySelector('#bkFriendsWrap');
  const callActiveEl = modalEl.querySelector('#bkCallActive');
  const callMetaEl = modalEl.querySelector('#bkCallMeta');
  const callCanvas = modalEl.querySelector('#bkCallCanvas');
  const callCtx = callCanvas.getContext('2d');
  const callSubEl = modalEl.querySelector('#bkCallSub');
  const callNextBtn = modalEl.querySelector('#bkCallNextBtn');
  const callChatBtn = modalEl.querySelector('#bkCallChatBtn');
  const callHangBtn = modalEl.querySelector('#bkCallHangBtn');

  /* ------------------------------------------------------------------ */
  /* ORIGINAL PIXEL DINO RUNNER MINI-GAME                                */
  /* ------------------------------------------------------------------ */
  const dino = {
    running: false,
    over: false,
    y: 0,
    vy: 0,
    score: 0,
    best: Number(localStorage.getItem(DINO_BEST_KEY) || 0) || 0,
    speed: 245,
    spawnT: 0.9,
    groundOff: 0,
    animT: 0,
    obs: [], // { x, w, h, kind: 'cactus'|'tall'|'rock' }
    clouds: [{ x: 90, y: 34 }, { x: 260, y: 22 }, { x: 420, y: 40 }]
  };
  dinoBestEl.textContent = String(dino.best);

  function dinoReset() {
    dino.running = true;
    dino.over = false;
    dino.y = 0;
    dino.vy = 0;
    dino.score = 0;
    dino.speed = 245;
    dino.spawnT = 0.85;
    dino.obs = [{ x: 340, w: 18, h: 30, kind: 'cactus' }, { x: 510, w: 26, h: 20, kind: 'rock' }];
    dinoScoreEl.textContent = '0';
    dinoRetryBtn.classList.add('hidden');
  }

  function dinoJump() {
    if (!st.modalOpen || st.tab !== 'dino') return;
    if (dino.over) { dinoReset(); return; }
    if (!dino.running) dinoReset();
    if (dino.y <= 1) {
      dino.vy = 470;
      audio.beep(580, 0.07, 'square', 0.05);
    }
  }

  function dinoUpdate(dt) {
    if (!st.modalOpen || st.tab !== 'dino') return;
    dino.animT += dt;
    if (dino.running && !dino.over) {
      dino.speed = Math.min(490, dino.speed + dt * 9.5);
      dino.score += dt * 14;
      const sc = Math.floor(dino.score);
      dinoScoreEl.textContent = String(sc);
      if (sc > dino.best) {
        dino.best = sc;
        dinoBestEl.textContent = String(dino.best);
        try { localStorage.setItem(DINO_BEST_KEY, String(dino.best)); } catch (e) {}
      }
      // Physics
      dino.vy -= 1320 * dt;
      dino.y += dino.vy * dt;
      if (dino.y < 0) { dino.y = 0; dino.vy = 0; }
      dino.groundOff = (dino.groundOff + dino.speed * dt) % 24;
      for (const cl of dino.clouds) {
        cl.x -= dino.speed * 0.16 * dt;
        if (cl.x < -50) cl.x = 540;
      }
      // Obstacles
      dino.spawnT -= dt;
      if (dino.spawnT <= 0) {
        const r = Math.random();
        const kind = r < 0.45 ? 'cactus' : (r < 0.78 ? 'tall' : 'rock');
        const w = kind === 'rock' ? 26 : 18;
        const h = kind === 'tall' ? 40 : (kind === 'cactus' ? 28 : 20);
        dino.obs.push({ x: 540, w, h, kind });
        dino.spawnT = Math.max(0.68, 1.35 - (dino.speed - 245) / 550) + Math.random() * 0.55;
      }
      // Move & collide (forgiving hitbox)
      const dx = 60, dy = 160 - 34 - dino.y;
      for (let i = dino.obs.length - 1; i >= 0; i--) {
        const o = dino.obs[i];
        o.x -= dino.speed * dt;
        if (o.x + o.w < -10) { dino.obs.splice(i, 1); continue; }
        const oy = 160 - o.h;
        if (dx + 22 > o.x + 3 && dx + 6 < o.x + o.w - 3 && dy + 31 > oy + 3) {
          dino.over = true;
          dino.running = false;
          dinoRetryBtn.classList.remove('hidden');
          audio.beep(180, 0.22, 'sawtooth', 0.08);
        }
      }
    }
    dinoDraw();
  }

  function dinoDraw() {
    const c = dinoCtx;
    const W2 = dinoCanvas.width, H2 = dinoCanvas.height;
    const groundY = 160;
    c.imageSmoothingEnabled = false;
    // Mars sunset sky
    c.fillStyle = '#241416';
    c.fillRect(0, 0, W2, H2);
    c.fillStyle = '#3b1d1c';
    c.fillRect(0, 88, W2, groundY - 88);
    // Stars
    c.fillStyle = '#ffe599';
    for (let i = 0; i < 12; i++) c.fillRect((i * 47 + 19) % W2, (i * 23 + 11) % 72, 3, 3);
    // Blocky clouds
    c.fillStyle = '#ffbe6b';
    for (const cl of dino.clouds) {
      c.fillRect(Math.floor(cl.x), cl.y, 34, 8);
      c.fillRect(Math.floor(cl.x) + 8, cl.y - 6, 18, 6);
    }
    // Mars ground
    c.fillStyle = '#c25424';
    c.fillRect(0, groundY, W2, H2 - groundY);
    c.fillStyle = '#ff8c42';
    c.fillRect(0, groundY, W2, 4);
    c.fillStyle = '#8a3513';
    for (let x = -Math.floor(dino.groundOff); x < W2; x += 24) {
      c.fillRect(x, groundY + 10, 10, 4);
      c.fillRect(x + 12, groundY + 22, 6, 4);
    }

    // Obstacles (Mars cacti & rocks)
    for (const o of dino.obs) {
      const ox = Math.floor(o.x), oy = groundY - o.h;
      if (o.kind === 'rock') {
        c.fillStyle = '#7c3419'; c.fillRect(ox, oy + 4, o.w, o.h - 4);
        c.fillStyle = '#a34824'; c.fillRect(ox + 4, oy, o.w - 8, o.h - 4);
        c.fillStyle = '#d46b38'; c.fillRect(ox + 6, oy + 2, 8, 5);
      } else {
        // Original pixel Mars cactus
        c.fillStyle = '#29b355';
        c.fillRect(ox + 5, oy, 8, o.h);
        c.fillRect(ox, oy + 8, 5, 10);
        c.fillRect(ox + 13, oy + 6, 5, 11);
        c.fillStyle = '#6bff97';
        c.fillRect(ox + 7, oy + 2, 3, o.h - 4);
      }
    }

    // Original cute pixel Dino (teal/green blocky T-Rex)
    const dx = 60;
    const dy = Math.floor(groundY - 34 - dino.y);
    const legStep = dino.y > 1 ? 0 : (Math.floor(dino.animT * 12) % 2);
    // Tail
    c.fillStyle = '#27c27c';
    c.fillRect(dx - 8, dy + 14, 10, 8);
    c.fillRect(dx - 12, dy + 10, 6, 6);
    // Body
    c.fillStyle = '#39e695';
    c.fillRect(dx + 2, dy + 10, 18, 16);
    c.fillStyle = '#b9ffe0';
    c.fillRect(dx + 14, dy + 14, 6, 10);
    // Head
    c.fillStyle = '#39e695';
    c.fillRect(dx + 10, dy, 18, 13);
    c.fillStyle = '#1f9960';
    c.fillRect(dx + 12, dy - 3, 4, 3);
    c.fillRect(dx + 18, dy - 3, 4, 3);
    // Eye
    c.fillStyle = '#071a10';
    if (dino.over) {
      c.fillRect(dx + 20, dy + 3, 5, 5);
      c.fillStyle = '#fff'; c.fillRect(dx + 21, dy + 4, 3, 3);
    } else {
      c.fillRect(dx + 21, dy + 3, 4, 4);
    }
    // Tiny arm
    c.fillStyle = '#27c27c';
    c.fillRect(dx + 20, dy + 15, 6, 4);
    // Legs
    c.fillStyle = '#1f9960';
    if (legStep === 0) {
      c.fillRect(dx + 4, dy + 26, 6, 8);
      c.fillRect(dx + 13, dy + 26, 6, 5);
    } else {
      c.fillRect(dx + 4, dy + 26, 6, 5);
      c.fillRect(dx + 13, dy + 26, 6, 8);
    }

    if (!dino.running && !dino.over) {
      c.fillStyle = 'rgba(0,0,0,0.45)';
      c.fillRect(110, 62, 300, 44);
      c.fillStyle = '#39ff70';
      c.font = 'bold 16px monospace';
      c.textAlign = 'center';
      c.fillText('PRESS JUMP TO START!', W2 / 2, 90);
      c.textAlign = 'left';
    } else if (dino.over) {
      c.fillStyle = 'rgba(0,0,0,0.68)';
      c.fillRect(115, 48, 290, 64);
      c.strokeStyle = '#ff6b6b';
      c.lineWidth = 2;
      c.strokeRect(115, 48, 290, 64);
      c.fillStyle = '#ff7b7b';
      c.font = 'bold 20px monospace';
      c.textAlign = 'center';
      c.fillText('GAME OVER!', W2 / 2, 76);
      c.fillStyle = '#eafff0';
      c.font = 'bold 13px monospace';
      c.fillText('Tap RETRY or press SPACE', W2 / 2, 98);
      c.textAlign = 'left';
    }
  }

  /* ------------------------------------------------------------------ */
  /* VIDEO-CALL TERMINAL (EARTH + CO-OP FRIENDS)                         */
  /* ------------------------------------------------------------------ */
  function myName() {
    return (Coop && Coop.nick) || localStorage.getItem('msp_coop_nick') || 'Player';
  }
  function myChar() {
    return (M.CHARACTERS && M.CHARACTERS[G.charIdx]) || 'Skeleton';
  }

  function refreshFriendCallList() {
    if (!Coop || !Coop.active || !Coop.remotes || Coop.remotes.size === 0) {
      friendsWrapEl.innerHTML = `
        <div class="bk-call-card">
          <div>
            <strong>👥 Call Friend (Co-op)</strong>
            <small>Join a Co-op room with friends to video-call them!</small>
          </div>
        </div>`;
      return;
    }
    let html = '';
    Coop.remotes.forEach((r) => {
      const safeName = String(r.name || 'Friend').replace(/[<>&"]/g, '');
      const safeChar = String(r.char || 'Skeleton').replace(/[<>&"]/g, '');
      html += `
        <div class="bk-call-card">
          <div>
            <strong>👤 ${safeName}</strong>
            <small>${safeChar} • In your Co-op room</small>
          </div>
          <button class="bk-act blue" data-call-peer="${r.id}">📞 CALL</button>
        </div>`;
    });
    friendsWrapEl.innerHTML = html;
    friendsWrapEl.querySelectorAll('[data-call-peer]').forEach((b) => {
      b.onclick = () => startFriendCall(b.dataset.callPeer);
    });
  }

  function setCallUiActive(active) {
    callMenuEl.classList.toggle('hidden', active);
    callActiveEl.classList.toggle('hidden', !active);
  }

  function startEarthCall() {
    st.callMode = 'ringing_earth';
    st.callPeerId = null;
    st.callPeerName = 'Mr. Herobrine (Earth)';
    st.callPeerChar = 'Herobrine';
    st.callTimer = 0;
    st.callLineIdx = 0;
    st.callLineTimer = 0;
    setCallUiActive(true);
    callNextBtn.classList.add('hidden');
    callChatBtn.classList.add('hidden');
    callMetaEl.textContent = '📡 DIALING +72 (EARTH)...';
    callSubEl.textContent = 'Connecting to Monster School classroom...';
    audio.startRing();
  }

  function startFriendCall(peerId) {
    const r = Coop && Coop.remotes && Coop.remotes.get(peerId);
    if (!r) { M.toast && M.toast('Friend left the room!'); refreshFriendCallList(); return; }
    st.callMode = 'ringing_friend';
    st.callPeerId = r.id;
    st.callPeerName = r.name || 'Friend';
    st.callPeerChar = r.char || 'Skeleton';
    st.callTimer = 0;
    setCallUiActive(true);
    callNextBtn.classList.add('hidden');
    callChatBtn.classList.add('hidden');
    callMetaEl.textContent = `📡 RINGING ${st.callPeerName}...`;
    callSubEl.textContent = 'Waiting for your friend to answer...';
    audio.startRing();
    if (Coop && Coop.send) {
      Coop.send({
        t: 'bcall', act: 'ring', id: Coop.id,
        to: r.id, name: myName(), char: myChar(), eid: Coop.newEid()
      });
    }
  }

  function hangUpCall(notifyPeer = true) {
    audio.stopRing();
    if (notifyPeer && st.callPeerId && Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'bcall', act: 'end', id: Coop.id, to: st.callPeerId, eid: Coop.newEid() });
    }
    st.callMode = 'idle';
    st.callPeerId = null;
    st.callTimer = 0;
    setCallUiActive(false);
    refreshFriendCallList();
  }

  function showIncomingCall(fromId, fromName, fromChar) {
    st.incomingCall = { id: fromId, name: fromName || 'Friend', char: fromChar || 'Skeleton' };
    incEl.querySelector('#bkIncText').textContent = `📞 ${st.incomingCall.name} is calling!`;
    incEl.classList.remove('hidden');
    audio.startRing();
  }

  function clearIncomingCall() {
    st.incomingCall = null;
    incEl.classList.add('hidden');
    audio.stopRing();
  }

  incEl.querySelector('#bkIncAccept').onclick = () => {
    const inc = st.incomingCall;
    clearIncomingCall();
    if (!inc) return;
    st.callMode = 'friend';
    st.callPeerId = inc.id;
    st.callPeerName = inc.name;
    st.callPeerChar = inc.char;
    st.callTimer = 0;
    openModal('call');
    setCallUiActive(true);
    callNextBtn.classList.add('hidden');
    callChatBtn.classList.remove('hidden');
    callMetaEl.textContent = `🟢 CONNECTED • ${inc.name} • 00:00`;
    callSubEl.textContent = 'Video link active! Use Co-op Chat to talk.';
    audio.beep(660, 0.1, 'sine', 0.07);
    if (Coop && Coop.send) {
      Coop.send({
        t: 'bcall', act: 'accept', id: Coop.id,
        to: inc.id, name: myName(), char: myChar(), eid: Coop.newEid()
      });
    }
  };

  incEl.querySelector('#bkIncDecline').onclick = () => {
    const inc = st.incomingCall;
    clearIncomingCall();
    if (inc && Coop && Coop.send) {
      Coop.send({ t: 'bcall', act: 'decline', id: Coop.id, to: inc.id, eid: Coop.newEid() });
    }
  };

  function fmtTime(sec) {
    const s = Math.floor(sec);
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }

  function updateCall(dt) {
    if (st.callMode === 'idle') return;
    st.callTimer += dt;
    if (st.callMode === 'ringing_earth') {
      if (st.callTimer >= 1.1) {
        audio.stopRing();
        audio.beep(700, 0.09, 'sine', 0.07);
        st.callMode = 'earth';
        st.callTimer = 0;
        st.callLineIdx = 0;
        st.callLineTimer = 0;
        callNextBtn.classList.remove('hidden');
        callSubEl.textContent = 'Mr. Herobrine: "' + EARTH_LINES[0] + '"';
      }
    } else if (st.callMode === 'earth') {
      callMetaEl.textContent = `🟢 EARTH LINK (+72) • Mr. Herobrine • ${fmtTime(st.callTimer)}`;
      st.callLineTimer += dt;
      if (st.callLineTimer >= 5.2) {
        st.callLineTimer = 0;
        st.callLineIdx = (st.callLineIdx + 1) % EARTH_LINES.length;
        callSubEl.textContent = 'Mr. Herobrine: "' + EARTH_LINES[st.callLineIdx] + '"';
      }
    } else if (st.callMode === 'ringing_friend') {
      if (st.callTimer >= 18) {
        M.toast && M.toast('No answer from ' + st.callPeerName);
        hangUpCall(true);
        return;
      }
    } else if (st.callMode === 'friend') {
      callMetaEl.textContent = `🟢 CONNECTED • ${st.callPeerName} • ${fmtTime(st.callTimer)}`;
    }

    // Draw call canvas
    if (st.modalOpen && st.tab === 'call') {
      const w = callCanvas.width, h = callCanvas.height;
      if (st.callMode === 'ringing_earth' || st.callMode === 'ringing_friend') {
        callCtx.fillStyle = '#07140d';
        callCtx.fillRect(0, 0, w, h);
        callCtx.strokeStyle = '#39ff70';
        callCtx.lineWidth = 2;
        callCtx.strokeRect(48, 22, w - 96, 30);
        callCtx.fillStyle = '#39ff70';
        callCtx.font = 'bold 18px monospace';
        callCtx.textAlign = 'center';
        callCtx.fillText(st.callMode === 'ringing_earth' ? '+72' : 'CALLING', w / 2, 43);
        // Progress bar like Platabush Mars episode 10:05
        const prog = (st.callTimer * 0.65) % 1;
        callCtx.strokeRect(64, 96, w - 128, 26);
        callCtx.fillRect(68, 100, Math.floor((w - 136) * prog), 18);
        callCtx.font = 'bold 13px monospace';
        callCtx.fillText('CONNECTING...', w / 2, 146);
        callCtx.textAlign = 'left';
      } else {
        drawBlockyCharacter(callCtx, st.callPeerChar, st.callTimer, w, h, st.callMode === 'earth');
        // Small live badge
        callCtx.fillStyle = 'rgba(0,0,0,0.6)';
        callCtx.fillRect(8, 8, 66, 20);
        callCtx.fillStyle = '#39ff70';
        callCtx.fillRect(14, 14, 8, 8);
        callCtx.fillStyle = '#fff';
        callCtx.font = 'bold 11px monospace';
        callCtx.fillText('LIVE', 28, 22);
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* MODAL & BUTTON EVENTS                                               */
  /* ------------------------------------------------------------------ */
  function setTab(t) {
    st.tab = t;
    modalEl.querySelector('#bkTabDino').classList.toggle('on', t === 'dino');
    modalEl.querySelector('#bkTabCall').classList.toggle('on', t === 'call');
    modalEl.querySelector('#bkPaneDino').classList.toggle('hidden', t !== 'dino');
    modalEl.querySelector('#bkPaneCall').classList.toggle('hidden', t !== 'call');
    if (t === 'call') refreshFriendCallList();
    if (t === 'dino') dinoDraw();
  }

  function openModal(initialTab = 'dino') {
    st.modalOpen = true;
    modalEl.classList.remove('hidden');
    setTab(initialTab);
    if (initialTab === 'dino') dinoDraw();
  }

  function closeModal() {
    st.modalOpen = false;
    modalEl.classList.add('hidden');
    if (st.callMode !== 'idle') hangUpCall(true);
  }

  modalEl.querySelector('#bkTabDino').onclick = () => setTab('dino');
  modalEl.querySelector('#bkTabCall').onclick = () => setTab('call');
  modalEl.querySelector('#bkBtnClose').onclick = () => closeModal();
  dinoCanvas.addEventListener('pointerdown', (e) => { e.preventDefault(); dinoJump(); });
  dinoJumpBtn.onclick = (e) => { e.stopPropagation(); dinoJump(); };
  dinoRetryBtn.onclick = (e) => { e.stopPropagation(); dinoReset(); };
  modalEl.querySelector('#bkCallEarthBtn').onclick = () => startEarthCall();
  callNextBtn.onclick = () => {
    st.callLineIdx = (st.callLineIdx + 1) % EARTH_LINES.length;
    st.callLineTimer = 0;
    callSubEl.textContent = 'Mr. Herobrine: "' + EARTH_LINES[st.callLineIdx] + '"';
    audio.beep(520, 0.05, 'sine', 0.04);
  };
  callChatBtn.onclick = () => {
    const ch = document.getElementById('coopChat');
    if (ch) ch.classList.remove('hidden');
    const inp = document.getElementById('coopChatIn');
    if (inp) inp.focus();
  };
  callHangBtn.onclick = () => hangUpCall(true);

  btnScreen.onclick = (e) => { e.stopPropagation(); openModal('dino'); };
  btnDisco.onclick = (e) => {
    e.stopPropagation();
    setDisco(!st.discoOn, true);
    if (st.discoOn && window.__mspEmotes && window.__mspEmotes.play) {
      window.__mspEmotes.play('bunker_dance', true);
    }
  };
  btnGroove.onclick = (e) => {
    e.stopPropagation();
    const em = window.__mspEmotes;
    if (!em) return;
    if (em.state && em.state.active && em.state.active.id === 'bunker_dance') {
      em.stop(true);
    } else {
      em.play('bunker_dance', true);
    }
  };
  btnMute.onclick = (e) => {
    e.stopPropagation();
    audio.setMuted(!audio.muted);
    btnMute.textContent = audio.muted ? '🔇' : '🔊';
    if (!audio.muted && st.discoOn && st.inside) audio.startDisco();
  };
  if (btnExit) {
    btnExit.onclick = (e) => {
      e.stopPropagation();
      G.x = HX;
      G.y = 0.15;
      G.z = HZ + HATCH_D / 2 + 1.35;
      G.vx = 0; G.vy = 0; G.vz = 0;
      G.facing = 0;
      st.inside = false;
      st.inShaft = false;
      M.toast && M.toast('⬆️ Back on the Mars surface!');
    };
  }
  btnStorm.onclick = (e) => {
    e.stopPropagation();
    st.stormManual = true;
    setStorm(!st.stormOn);
    M.toast && M.toast(st.stormOn ? '🌪️ Mars Dust Storm! Head inside the bunker!' : '☀️ Mars Dust Storm cleared!');
  };

  window.addEventListener('keydown', (e) => {
    if (!st.modalOpen) return;
    if (e.code === 'Escape') { closeModal(); return; }
    if (st.tab === 'dino' && (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW')) {
      e.preventDefault();
      e.stopPropagation();
      dinoJump();
    }
  }, true);

  /* ------------------------------------------------------------------ */
  /* CO-OP PACKET HANDLERS (DISCO SYNC + FRIEND VIDEO CALLS)             */
  /* ------------------------------------------------------------------ */
  if (Coop && Coop.onPacketType) {
    Coop.onPacketType('bunker_disco', (m) => {
      if (ctx.current !== 'mars') return;
      setDisco(!!m.on, false);
    });
    Coop.onPacketType('bcall', (m) => {
      if (m.to && m.to !== Coop.id) return;
      if (m.act === 'ring') {
        if (st.callMode !== 'idle') {
          Coop.send({ t: 'bcall', act: 'busy', id: Coop.id, to: m.id, eid: Coop.newEid() });
          return;
        }
        showIncomingCall(m.id, m.name, m.char);
      } else if (m.act === 'accept' && st.callMode === 'ringing_friend' && st.callPeerId === m.id) {
        audio.stopRing();
        audio.beep(680, 0.1, 'sine', 0.07);
        st.callMode = 'friend';
        st.callPeerName = m.name || st.callPeerName;
        st.callPeerChar = m.char || st.callPeerChar;
        st.callTimer = 0;
        callChatBtn.classList.remove('hidden');
        callSubEl.textContent = 'Connected! Use Co-op Chat to message each other.';
      } else if (m.act === 'decline' && st.callPeerId === m.id) {
        M.toast && M.toast((st.callPeerName || 'Friend') + ' declined the call');
        hangUpCall(false);
      } else if (m.act === 'busy' && st.callPeerId === m.id) {
        M.toast && M.toast((st.callPeerName || 'Friend') + ' is on another call');
        hangUpCall(false);
      } else if (m.act === 'end' && (st.callPeerId === m.id || (st.incomingCall && st.incomingCall.id === m.id))) {
        clearIncomingCall();
        if (st.callPeerId === m.id) {
          M.toast && M.toast('📵 Call ended');
          hangUpCall(false);
        }
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* DISCO & STORM STATE HELPERS                                         */
  /* ------------------------------------------------------------------ */
  let bkRenderHooked = false;
  function ensureBunkerRenderHook() {
    if (bkRenderHooked || !scene) return;
    bkRenderHooked = true;
    const prev = scene.onBeforeRender;
    scene.onBeforeRender = function (...args) {
      if (prev) prev.apply(this, args);
      if (st.active && st.discoOn && st.inside) {
        for (const ch of scene.children) {
          if (ch && ch.isLight) ch.intensity *= 0.18;
        }
      }
    };
  }

  function applyBunkerDiscoDim(dim) {
    if (st.inLight) st.inLight.intensity = dim ? 0.14 : 1.25;
    if (!scene || !scene.children) return;
    for (const ch of scene.children) {
      if (!ch || !ch.isLight) continue;
      if (dim) {
        if (ch.userData._bkBaseInt === undefined) ch.userData._bkBaseInt = ch.intensity;
        ch.intensity = ch.userData._bkBaseInt * 0.18;
      } else if (ch.userData._bkBaseInt !== undefined) {
        ch.intensity = ch.userData._bkBaseInt;
        delete ch.userData._bkBaseInt;
      }
    }
  }

  function setDisco(on, broadcast) {
    st.discoOn = !!on;
    btnDisco.classList.toggle('on', st.discoOn);
    btnDisco.textContent = st.discoOn ? '🪩 DISCO: ON' : '🪩 DISCO';
    if (st.discoLight) st.discoLight.intensity = st.discoOn ? 2.8 : 0;
    applyBunkerDiscoDim(st.discoOn && st.inside);
    if (st.discoBeams) st.discoBeams.visible = st.discoOn;
    for (const sp of st.discoSpots) sp.mesh.visible = st.discoOn;
    if (st.discoOn && st.inside && !audio.muted) audio.startDisco();
    else audio.stopDisco();
    if (broadcast && Coop && Coop.active && Coop.send) {
      Coop.send({ t: 'bunker_disco', id: Coop.id, on: st.discoOn, eid: Coop.newEid() });
    }
  }

  function setStorm(on) {
    st.stormOn = !!on;
    btnStorm.classList.toggle('on', st.stormOn);
    btnStorm.textContent = st.stormOn ? '🌪️ STORM: ON' : '🌪️ STORM';
    if (st.stormPoints) st.stormPoints.visible = st.stormOn;
    if (!st.stormOn) {
      stormVig.classList.remove('on');
      audio.stopWind();
    }
  }

  /* ------------------------------------------------------------------ */
  /* 3D BUNKER BUILDER (PLATABUSH MARS EPISODE STYLE)                    */
  /* ------------------------------------------------------------------ */
  function mat(c, opts = {}) {
    return new THREE.MeshLambertMaterial(Object.assign({ color: c }, opts));
  }
  function box(parent, x, y, z, sx, sy, sz, material) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material);
    m.position.set(x, y + sy / 2, z);
    parent.add(m);
    return m;
  }

  function drawWallScreen(t) {
    const c = st.wallScreenCtx;
    if (!c) return;
    const w = 256, h = 128;
    c.fillStyle = '#07160f';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#39ff70';
    c.lineWidth = 3;
    c.strokeRect(4, 4, w - 8, h - 8);
    // Header
    c.fillStyle = '#39ff70';
    c.font = 'bold 16px monospace';
    c.fillText('MARS COMMS // +72', 14, 26);
    // Animated signal / connecting bar (Platabush Mars 10:05 style)
    const p = 0.25 + 0.7 * (0.5 + 0.5 * Math.sin(t * 2.2));
    c.strokeStyle = '#39ff70';
    c.lineWidth = 2;
    c.strokeRect(24, 44, w - 48, 22);
    c.fillStyle = '#2ee866';
    c.fillRect(28, 48, Math.floor((w - 56) * p), 14);
    c.fillStyle = '#b9ffd0';
    c.font = 'bold 13px monospace';
    c.fillText(st.discoOn ? 'DISCO MODE ACTIVE!' : 'PLAY DINO  •  CALL EARTH', 24, 92);
    c.fillStyle = '#5ee88b';
    c.font = '11px monospace';
    c.fillText('WALK UP -> PRESS [SCREEN]', 32, 112);
    if (st.wallScreenTex) st.wallScreenTex.needsUpdate = true;
  }

  function addSolidPlat(x, y, z, sx, sy, sz) {
    const p = { x, y, z, sx, sy, sz, type: 'solid' };
    W.platforms.push(p);
    st.platforms.push(p);
    return p;
  }

  function build(arenaGroup) {
    unmount();
    st.active = true;
    st.platforms = [];
    const g = new THREE.Group();
    g.name = 'MarsBunker';
    st.group = g;
    arenaGroup.add(g);

    const extWall = mat(0x5d6774);
    const extDark = mat(0x37404c);
    const extTrim = mat(0x9aa6b5);
    const inWall = mat(0xd4dbe3);
    const inRib = mat(0xa6b0bc);
    const floorMat = mat(0xbcc4cf);
    const floorDark = mat(0x8892a0);
    const doorMat = mat(0xc7cfd9);
    const shaftWallMat = mat(0x4a5462);
    const stepMat = mat(0x8e99a7);
    const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x45f2ff });
    const greenGlow = new THREE.MeshBasicMaterial({ color: 0x39ff70 });
    const redGlow = new THREE.MeshBasicMaterial({ color: 0xff3b3b });
    const warmLight = new THREE.MeshBasicMaterial({ color: 0xf4fbff });

    // =====================================================================
    // 1. SURFACE ENTRANCE: FLAT METAL SLIDING HATCH + SATELLITE DISH
    //    (Matches Platabush STRANDED ON MARS 17:50 / 18:20!)
    // =====================================================================
    const rimT = 0.28;
    const rimH = 0.16;
    box(g, HX - HATCH_W / 2 - rimT / 2, -0.02, HZ, rimT, rimH, HATCH_D + rimT * 2, extDark);
    box(g, HX + HATCH_W / 2 + rimT / 2, -0.02, HZ, rimT, rimH, HATCH_D + rimT * 2, extDark);
    box(g, HX, -0.02, HZ - HATCH_D / 2 - rimT / 2, HATCH_W + rimT * 2, rimH, rimT, extDark);
    box(g, HX, -0.02, HZ + HATCH_D / 2 + rimT / 2, HATCH_W + rimT * 2, rimH, rimT, extDark);
    box(g, HX - HATCH_W / 2 - rimT / 2, rimH - 0.02, HZ, 0.1, 0.04, HATCH_D + 0.1, extTrim);
    box(g, HX + HATCH_W / 2 + rimT / 2, rimH - 0.02, HZ, 0.1, 0.04, HATCH_D + 0.1, extTrim);

    // Compact glowing curb sign + red hatch button post at north edge of hatch
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 256; signCanvas.height = 48;
    const sc = signCanvas.getContext('2d');
    sc.fillStyle = '#121a24'; sc.fillRect(0, 0, 256, 48);
    sc.strokeStyle = '#45f2ff'; sc.lineWidth = 4; sc.strokeRect(3, 3, 250, 42);
    sc.fillStyle = '#45f2ff'; sc.font = 'bold 24px monospace'; sc.textAlign = 'center';
    sc.fillText('MARS BUNKER ↓', 128, 32);
    const signTex = new THREE.CanvasTexture(signCanvas);
    box(g, HX, 0, HZ - HATCH_D / 2 - 0.48, 2.7, 0.92, 0.24, extDark);
    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.5, 0.48),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    signMesh.position.set(HX, 0.62, HZ - HATCH_D / 2 - 0.35);
    g.add(signMesh);
    // Red button post on front-left of hatch
    box(g, HX - HATCH_W / 2 - 0.42, 0, HZ + HATCH_D / 2 + 0.15, 0.28, 1.15, 0.28, extDark);
    box(g, HX - HATCH_W / 2 - 0.42, 0.85, HZ + HATCH_D / 2 + 0.30, 0.18, 0.18, 0.08, redGlow);

    // Rotating Satellite Dish on surface right beside the hatch (canon 17:50!)
    const dishBaseX = HX + HATCH_W / 2 + 1.35;
    const dishBaseZ = HZ - HATCH_D / 2 + 0.45;
    box(g, dishBaseX, 0, dishBaseZ, 0.9, 0.18, 0.9, extDark);
    box(g, dishBaseX, 0.18, dishBaseZ, 0.28, 1.75, 0.28, extTrim);
    const dishGroup = new THREE.Group();
    dishGroup.position.set(dishBaseX, 2.0, dishBaseZ);
    const dishCup = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 0.22, 0.38, 12), mat(0xe3e8ef));
    dishCup.rotation.z = 0.58;
    dishGroup.add(dishCup);
    const dishPin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 6), mat(0x45f2ff));
    dishPin.position.set(-0.32, 0.22, 0);
    dishPin.rotation.z = 0.58;
    dishGroup.add(dishPin);
    g.add(dishGroup);
    st.dish = dishGroup;

    // Flat Automatic Sliding Metal Hatch Doors (flush with Mars ground!)
    st.hatchLights = [];
    const makeHatchLeaf = (side) => {
      const leaf = new THREE.Group();
      const lw = HATCH_W / 2 + 0.02;
      box(leaf, 0, 0.0, 0, lw, 0.12, HATCH_D - 0.06, doorMat);
      box(leaf, 0, 0.12, 0, lw - 0.18, 0.04, HATCH_D - 0.35, inRib);
      const indMat = new THREE.MeshBasicMaterial({ color: 0xffaa2b });
      box(leaf, side * -0.45, 0.14, 0, 0.14, 0.04, HATCH_D - 0.9, indMat);
      st.hatchLights.push(indMat);
      leaf.position.set(HX + side * (HATCH_W / 4), 0, HZ);
      g.add(leaf);
      return leaf;
    };
    st.hatchLeft = makeHatchLeaf(-1);
    st.hatchRight = makeHatchLeaf(1);
    st.hatchPlat = addSolidPlat(HX, 0.12, HZ, HATCH_W, 0.14, HATCH_D);

    // =====================================================================
    // 2. LIT UNDERGROUND STAIRCASE SHAFT (y = 0 -> y = -6.0)
    // =====================================================================
    const shaftW = HATCH_W;
    const stairRun = STAIR_STEPS * STAIR_DEPTH;
    const stairEndZ = STAIR_Z0 - stairRun;
    const shaftMidZ = (STAIR_Z0 + DOOR_Z) / 2;
    const shaftLen = STAIR_Z0 - DOOR_Z + 0.6;
    box(g, HX - shaftW / 2 - 0.14, BY - 0.2, shaftMidZ, 0.28, Math.abs(BY) + 0.25, shaftLen, shaftWallMat);
    box(g, HX + shaftW / 2 + 0.14, BY - 0.2, shaftMidZ, 0.28, Math.abs(BY) + 0.25, shaftLen, shaftWallMat);
    box(g, HX, BY - 0.2, STAIR_Z0 + 0.32, shaftW + 0.56, Math.abs(BY) + 0.2, 0.28, shaftWallMat);
    const buriedZ1 = HZ - HATCH_D / 2;
    const buriedLen = buriedZ1 - DOOR_Z;
    if (buriedLen > 0.2) {
      box(g, HX, -1.25, (buriedZ1 + DOOR_Z) / 2, shaftW + 0.56, 0.26, buriedLen + 0.2, extDark);
    }
    for (let i = 0; i < STAIR_STEPS; i++) {
      const sy = -STAIR_RISE * (i + 1);
      const sz = STAIR_Z0 - STAIR_DEPTH * (i + 0.5);
      box(g, HX, sy - 0.32, sz, shaftW - 0.08, 0.32, STAIR_DEPTH + 0.08, i % 2 === 0 ? stepMat : floorMat);
      if (i % 3 === 0) {
        box(g, HX, sy - 0.02, sz + STAIR_DEPTH * 0.45, shaftW - 0.4, 0.03, 0.06, cyanGlow);
      }
      addSolidPlat(HX, sy, sz, shaftW - 0.06, 0.34, STAIR_DEPTH + 0.14);
    }
    const landZ = (stairEndZ + DOOR_Z) / 2;
    box(g, HX, BY - 0.2, landZ, shaftW, 0.36, Math.max(1.2, stairEndZ - DOOR_Z + 0.8), floorMat);
    addSolidPlat(HX, BY + 0.16, landZ, shaftW + 0.2, 0.36, Math.max(1.5, stairEndZ - DOOR_Z + 1.0));
    const shaftLight = new THREE.PointLight(0x9be8ff, 0.85, 11);
    shaftLight.position.set(HX, BY * 0.5 + 1.2, (STAIR_Z0 + DOOR_Z) * 0.5);
    g.add(shaftLight);

    // =====================================================================
    // 3. UNDERGROUND BUNKER ROOM (y = BY .. BY + BH = -6.0 .. -1.6)
    // =====================================================================
    const room = new THREE.Group();
    room.position.set(0, BY, 0);
    g.add(room);

    addSolidPlat(BX, BY + 0.16, BZ, BW + 1.2, 0.4, BD + 1.2);

    box(room, BX, -0.1, BZ, BW + 0.6, 0.2, BD + 0.6, extDark);
    box(room, BX, 0.1, BZ, BW - 0.5, 0.06, BD - 0.5, floorMat);
    for (let ix = -3; ix <= 3; ix += 2) {
      box(room, BX + ix, 0.16, BZ, 0.06, 0.01, BD - 0.8, floorDark);
    }
    for (let iz = -3; iz <= 3; iz += 2) {
      box(room, BX, 0.16, BZ + iz, BW - 0.8, 0.01, 0.06, floorDark);
    }

    // Back wall
    box(room, BX, 0.1, BZ - BD / 2, BW, BH, 0.45, extWall);
    box(room, BX, 0.1, BZ - BD / 2 + 0.25, BW - 0.6, BH - 0.3, 0.1, inWall);

    // Left wall
    box(room, BX - BW / 2, 0.1, BZ, 0.45, BH, BD, extWall);
    box(room, BX - BW / 2 + 0.25, 0.1, BZ, 0.1, BH - 0.3, BD - 0.6, inWall);

    // Right wall with pleated sci-fi ribs (Platabush Mars 10:05)
    box(room, BX + BW / 2, 0.1, BZ, 0.45, BH, BD, extWall);
    box(room, BX + BW / 2 - 0.25, 0.1, BZ, 0.1, BH - 0.3, BD - 0.6, inWall);
    for (let rz = -3.4; rz <= 3.4; rz += 0.65) {
      box(room, BX + BW / 2 - 0.36, 0.16, BZ + rz, 0.14, BH - 0.4, 0.24, inRib);
    }

    // Front wall split around inner underground doorway
    const sideW = (BW - DOOR_HALF * 2) / 2;
    const flX = BX - BW / 2 + sideW / 2;
    box(room, flX, 0.1, DOOR_Z, sideW, BH, 0.45, extWall);
    box(room, flX, 0.1, DOOR_Z - 0.25, sideW - 0.3, BH - 0.3, 0.1, inWall);
    const frX = BX + BW / 2 - sideW / 2;
    box(room, frX, 0.1, DOOR_Z, sideW, BH, 0.45, extWall);
    box(room, frX, 0.1, DOOR_Z - 0.25, sideW - 0.3, BH - 0.3, 0.1, inWall);
    box(room, BX, DOOR_H + 0.1, DOOR_Z, DOOR_HALF * 2 + 0.3, BH - DOOR_H, 0.5, extDark);
    box(room, BX - DOOR_HALF - 0.36, 1.32, DOOR_Z + 0.26, 0.26, 0.26, 0.12, redGlow);
    box(room, BX, BH, BZ, BW + 0.5, 0.35, BD + 0.5, extDark);

    // Automatic Sliding Double Metal Doors inside the underground doorway
    st.doorLights = [];
    const makeDoorLeaf = (side) => {
      const leaf = new THREE.Group();
      const lw = DOOR_HALF + 0.04;
      box(leaf, 0, 0.1, 0, lw, DOOR_H, 0.2, doorMat);
      box(leaf, 0, 0.25, 0, lw - 0.18, DOOR_H - 0.3, 0.24, inRib);
      const indMat = new THREE.MeshBasicMaterial({ color: 0xffaa2b });
      box(leaf, side * -0.35, 1.85, 0, 0.16, 0.65, 0.28, indMat);
      st.doorLights.push(indMat);
      leaf.position.set(BX + side * (DOOR_HALF / 2), 0, DOOR_Z);
      room.add(leaf);
      return leaf;
    };
    st.leftDoor = makeDoorLeaf(-1);
    st.rightDoor = makeDoorLeaf(1);

    // Interior ceiling lights + warm PointLight
    box(room, BX - 2.6, BH - 0.14, BZ, 0.4, 0.1, BD - 2.4, warmLight);
    box(room, BX + 2.6, BH - 0.14, BZ, 0.4, 0.1, BD - 2.4, warmLight);
    const inLight = new THREE.PointLight(0xeef6ff, 1.25, 16);
    inLight.position.set(BX, BH - 0.7, BZ);
    room.add(inLight);
    st.inLight = inLight;

    // Big Wall-Mounted Screen on Back Wall (Platabush Mars 10:05)
    box(room, BX, 1.25, BZ - BD / 2 + 0.34, 4.9, 2.55, 0.18, extDark);
    const wsc = document.createElement('canvas');
    wsc.width = 256; wsc.height = 128;
    st.wallScreenCanvas = wsc;
    st.wallScreenCtx = wsc.getContext('2d');
    st.wallScreenTex = new THREE.CanvasTexture(wsc);
    drawWallScreen(0);
    const screenPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.55, 2.25),
      new THREE.MeshBasicMaterial({ map: st.wallScreenTex })
    );
    screenPlane.position.set(BX, 2.52, BZ - BD / 2 + 0.45);
    room.add(screenPlane);

    // Long Control Console Desk under Screen
    const deskZ = BZ - BD / 2 + 1.35;
    box(room, BX, 0.16, deskZ, 5.6, 0.92, 1.15, extTrim);
    box(room, BX, 1.08, deskZ, 5.7, 0.08, 1.22, extDark);
    box(room, BX - 1.4, 1.16, deskZ + 0.12, 1.1, 0.07, 0.42, mat(0x28313d));
    box(room, BX + 0.4, 1.16, deskZ + 0.12, 1.1, 0.07, 0.42, mat(0x28313d));
    box(room, BX + 1.6, 1.16, deskZ + 0.1, 0.24, 0.06, 0.3, mat(0x45f2ff));
    box(room, BX - 2.3, 1.16, deskZ - 0.18, 0.4, 0.14, 0.35, greenGlow);
    box(room, BX + 2.2, 1.16, deskZ - 0.18, 0.4, 0.14, 0.35, cyanGlow);
    for (const cx of [-1.2, 1.2]) {
      box(room, BX + cx, 0.16, deskZ + 1.15, 0.72, 0.52, 0.72, extDark);
      box(room, BX + cx, 0.68, deskZ + 1.44, 0.72, 0.62, 0.16, mat(0x2e5b88));
    }

    // Side furniture
    box(room, BX - BW / 2 + 0.75, 0.16, BZ + 0.8, 0.8, 2.3, 1.8, extDark);
    box(room, BX - BW / 2 + 1.17, 1.5, BZ + 0.8, 0.08, 0.6, 0.5, greenGlow);
    box(room, BX + BW / 2 - 0.9, 0.16, BZ + 1.2, 0.9, 0.55, 2.4, mat(0x3a6a8a));

    // ---- DISCO BALL (hanging from underground ceiling!) ----
    const discoGroup = new THREE.Group();
    discoGroup.position.set(BX, BH - 0.92, BZ + 0.65);
    box(room, BX, BH - 0.60, BZ + 0.65, 0.1, 0.60, 0.1, extTrim);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.68), mat(0xdce4ee));
    discoGroup.add(core);
    const facetCols = [0xffffff, 0x5ef7ff, 0xff62e0, 0xffe45c, 0x72ff7c];
    const dirs = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]];
    let fi = 0;
    for (const [dx, dy, dz] of dirs) {
      for (const a of [-0.18, 0.18]) {
        for (const b of [-0.18, 0.18]) {
          const fm = new THREE.MeshBasicMaterial({ color: facetCols[(fi++) % facetCols.length] });
          const tile = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), fm);
          if (dx !== 0) tile.position.set(dx * 0.34, a, b);
          else if (dz !== 0) tile.position.set(a, b, dz * 0.34);
          else tile.position.set(a, dy * 0.34, b);
          discoGroup.add(tile);
        }
      }
    }
    // 18 visible colored light beams radiating directly out of the bunker disco ball!
    const bBeams = new THREE.Group();
    const bCols = [0xff4fd8, 0x45f2ff, 0x5eff7b, 0xffe45c, 0xb75cff, 0xff6b4a];
    const bOuterGeo = new THREE.ConeGeometry(0.18, 3.8, 8, 1, true);
    bOuterGeo.translate(0, -1.9, 0); bOuterGeo.rotateX(Math.PI);
    const bCoreGeo = new THREE.ConeGeometry(0.055, 3.6, 6, 1, true);
    bCoreGeo.translate(0, -1.8, 0); bCoreGeo.rotateX(Math.PI);
    const bUp = new THREE.Vector3(0, 1, 0), bDir = new THREE.Vector3();
    for (let i = 0; i < 18; i++) {
      const t = (i + 0.5) / 18;
      const y = 0.2 - t * 1.05;
      const r = Math.sqrt(Math.max(0.05, 1 - y * y));
      const th = Math.PI * (1 + Math.sqrt(5)) * i;
      bDir.set(Math.cos(th) * r, y, Math.sin(th) * r).normalize();
      const bm = new THREE.Group();
      bm.add(new THREE.Mesh(bOuterGeo, new THREE.MeshBasicMaterial({
        color: bCols[i % bCols.length], transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
      })));
      bm.add(new THREE.Mesh(bCoreGeo, new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
      })));
      bm.quaternion.setFromUnitVectors(bUp, bDir);
      bBeams.add(bm);
    }
    bBeams.visible = false;
    discoGroup.add(bBeams);
    st.discoBeams = bBeams;
    room.add(discoGroup);
    st.discoBall = discoGroup;

    const dLight = new THREE.PointLight(0xff4fd8, 0, 13);
    dLight.position.set(BX, BH - 1.32, BZ + 0.65);
    room.add(dLight);
    st.discoLight = dLight;

    st.discoSpots = [];
    const spotCols = [0xff4fd8, 0x45f2ff, 0x5eff7b, 0xffe45c, 0xb75cff, 0xff6b4a];
    for (let i = 0; i < 12; i++) {
      const spMat = new THREE.MeshBasicMaterial({
        color: spotCols[i % spotCols.length],
        transparent: true, opacity: 0.72, side: THREE.DoubleSide
      });
      const isFloor = i < 8;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.68), spMat);
      if (isFloor) mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      room.add(mesh);
      st.discoSpots.push({
        mesh,
        isFloor,
        angle: (i / 12) * Math.PI * 2,
        radius: isFloor ? (1.4 + (i % 3) * 1.15) : 4.35,
        speed: (i % 2 === 0 ? 1 : -1) * (0.9 + (i % 3) * 0.35),
        y: isFloor ? 0.19 : (1.1 + (i % 3) * 0.85)
      });
    }

    // ---- MARS DUST STORM PARTICLES (surface only) ----
    const N = 180;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 75;
      pos[i * 3 + 1] = 0.4 + Math.random() * 11;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 75;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xffb366, size: 0.55, transparent: true, opacity: 0.72
    });
    const pts = new THREE.Points(pGeo, pMat);
    pts.visible = false;
    g.add(pts);
    st.stormPoints = pts;
    st.stormPositions = pos;

    // Reset state
    st.doorOpen = 0;
    st.doorWasOpen = false;
    st.hatchOpen = 0;
    st.hatchWasOpen = false;
    st.inside = false;
    st.inShaft = false;
    st.nearScreen = false;
    st.discoOn = false;
    st.stormOn = false;
    st.stormManual = false;
    st.stormAutoTimer = 26;
    setDisco(false, false);
    setStorm(false);
  }

  function unmount() {
    st.active = false;
    closeModal();
    clearIncomingCall();
    audio.stopDisco();
    audio.stopWind();
    audio.stopRing();
    stormVig.classList.remove('on');
    barEl.classList.add('hidden');
    if (st.platforms && st.platforms.length) {
      for (const p of st.platforms) {
        const idx = W.platforms.indexOf(p);
        if (idx >= 0) W.platforms.splice(idx, 1);
      }
      st.platforms = [];
    }
    st.hatchPlat = null;
    if (st.group && st.group.parent) st.group.parent.remove(st.group);
    st.group = null;
    st.leftDoor = null;
    st.rightDoor = null;
    st.hatchLeft = null;
    st.hatchRight = null;
    st.discoBall = null;
    applyBunkerDiscoDim(false);
    st.inLight = null;
    st.discoLight = null;
    st.discoSpots = [];
    st.stormPoints = null;
  }

  /* ------------------------------------------------------------------ */
  /* WALL COLLISION & UNDERGROUND CAMERA                                 */
  /* ------------------------------------------------------------------ */
  function isPointInsideRoom(x, y, z, pad = 0) {
    return y < -2.2 && y > BY - 1.5 &&
           x > BX - BW / 2 + pad && x < BX + BW / 2 - pad &&
           z > BZ - BD / 2 + pad && z < BZ + BD / 2 - pad;
  }

  function isPointInShaft(x, y, z) {
    return y < -0.15 && y > BY - 1.5 &&
           Math.abs(x - HX) < HATCH_W / 2 + 0.6 &&
           z <= STAIR_Z0 + 0.5 && z >= DOOR_Z - 0.3;
  }

  function constrainWalls() {
    if (!st.active) return;

    const inFootprint = (Math.abs(G.x - BX) < BW / 2 + 1.2 && G.z < STAIR_Z0 + 1.0 && G.z > BZ - BD / 2 - 1.2);
    if (inFootprint && G.y < BY - 0.25) {
      G.y = BY + 0.16;
      if (G.vy < 0) G.vy = 0;
      G.onGround = true;
    }

    if (st.inShaft && !st.inside) {
      const halfShaft = HATCH_W / 2 - 0.32;
      if (G.x < HX - halfShaft) G.x = HX - halfShaft;
      if (G.x > HX + halfShaft) G.x = HX + halfShaft;
      if (G.z > STAIR_Z0 + 0.18 && G.y < -0.6) G.z = STAIR_Z0 + 0.18;
      const doorPassable = Math.abs(G.x - BX) < (DOOR_HALF - 0.32) && st.doorOpen > 0.45;
      if (!doorPassable && G.z < DOOR_Z + 0.45) G.z = DOOR_Z + 0.45;
      return;
    }

    if (!st.inside) return;

    const minX = BX - BW / 2, maxX = BX + BW / 2;
    const minZ = BZ - BD / 2, maxZ = BZ + BD / 2;
    const wallT = 0.55;
    const inDoorX = Math.abs(G.x - BX) < (DOOR_HALF - 0.32);
    const doorPassable = inDoorX && st.doorOpen > 0.45;

    if (G.x < minX + wallT) G.x = minX + wallT;
    if (G.x > maxX - wallT) G.x = maxX - wallT;
    if (G.z < minZ + wallT) G.z = minZ + wallT;
    if (!doorPassable && G.z > maxZ - wallT) G.z = maxZ - wallT;
    if (G.y > BY + BH - 1.65) {
      G.y = BY + BH - 1.65;
      if (G.vy > 0) G.vy = 0;
    }
    const deskZ = minZ + 1.35;
    if (Math.abs(G.x - BX) < 2.95 && G.z < deskZ + 0.85) G.z = deskZ + 0.85;
  }

  function updateCamera() {
    if (!st.active) return;
    if (st.inside) {
      const c = camera.position;
      const px = c.x - G.x, pz = c.z - G.z;
      const pd = Math.hypot(px, pz);
      const want = 3.2;
      if (pd > want) {
        c.x = G.x + (px / pd) * want;
        c.z = G.z + (pz / pd) * want;
      }
      const pad = 0.65;
      c.x = Math.max(BX - BW / 2 + pad, Math.min(BX + BW / 2 - pad, c.x));
      c.z = Math.max(BZ - BD / 2 + pad, Math.min(BZ + BD / 2 - pad, c.z));
      c.y = Math.max(BY + 0.85, Math.min(BY + BH - 0.55, c.y));
      camera.lookAt(G.x, G.y + 1.3, G.z);
    } else if (st.inShaft) {
      const c = camera.position;
      c.x = Math.max(HX - 1.15, Math.min(HX + 1.15, c.x));
      const maxCamY = G.z < (HZ - HATCH_D / 2 + 0.4) ? -1.45 : (G.y + 2.8);
      c.y = Math.max(G.y + 1.0, Math.min(maxCamY, G.y + 2.2));
      c.z = Math.max(DOOR_Z + 0.3, Math.min(STAIR_Z0 + 1.8, G.z + 2.3));
      camera.lookAt(G.x, G.y + 1.1, G.z - 1.0);
    }
  }

  /* ------------------------------------------------------------------ */
  /* PER-FRAME UPDATE                                                    */
  /* ------------------------------------------------------------------ */
  function update(dt) {
    if (!st.active || G.state !== 'playing') {
      barEl.classList.add('hidden');
      stormVig.classList.remove('on');
      audio.stopWind();
      return;
    }

    const nowSec = performance.now() / 1000;

    // 1. Satellite dish slow scan
    if (st.dish) st.dish.rotation.y = Math.sin(nowSec * 0.45) * 0.8;

    // 2A. Automatic surface metal sliding hatch
    let anyoneNearHatch = Math.hypot(G.x - HX, G.z - HZ) < 4.8 && G.y > -4.2;
    if (!anyoneNearHatch && Coop && Coop.remotes) {
      for (const r of Coop.remotes.values()) {
        if (r && r.root && Math.hypot(r.root.position.x - HX, r.root.position.z - HZ) < 4.8) {
          anyoneNearHatch = true;
          break;
        }
      }
    }
    const targetHatch = anyoneNearHatch ? 1 : 0;
    if (targetHatch !== (st.hatchWasOpen ? 1 : 0)) {
      st.hatchWasOpen = !!targetHatch;
      audio.doorWhoosh(st.hatchWasOpen);
    }
    st.hatchOpen += (targetHatch - st.hatchOpen) * Math.min(1, dt * 6.5);
    if (st.hatchLeft && st.hatchRight) {
      const hSlide = st.hatchOpen * (HATCH_W / 2 + 0.08);
      st.hatchLeft.position.x = HX - HATCH_W / 4 - hSlide;
      st.hatchRight.position.x = HX + HATCH_W / 4 + hSlide;
      const hCol = st.hatchOpen > 0.45 ? 0x39ff70 : 0xffaa2b;
      for (const lm of st.hatchLights) lm.color.setHex(hCol);
    }
    if (st.hatchPlat) {
      st.hatchPlat.taken = st.hatchOpen > 0.35;
    }

    // 2B. Automatic underground inner double sliding doors
    let anyoneNearDoor = Math.hypot(G.x - BX, G.z - DOOR_Z) < 4.2 && G.y < -2.0;
    if (!anyoneNearDoor && Coop && Coop.remotes) {
      for (const r of Coop.remotes.values()) {
        if (r && r.root && r.root.position.y < -2.0 && Math.hypot(r.root.position.x - BX, r.root.position.z - DOOR_Z) < 4.2) {
          anyoneNearDoor = true;
          break;
        }
      }
    }
    const targetOpen = anyoneNearDoor ? 1 : 0;
    if (targetOpen !== (st.doorWasOpen ? 1 : 0)) {
      st.doorWasOpen = !!targetOpen;
      audio.doorWhoosh(st.doorWasOpen);
    }
    st.doorOpen += (targetOpen - st.doorOpen) * Math.min(1, dt * 6.5);
    if (st.leftDoor && st.rightDoor) {
      const slide = st.doorOpen * (DOOR_HALF - 0.05);
      st.leftDoor.position.x = BX - DOOR_HALF / 2 - slide;
      st.rightDoor.position.x = BX + DOOR_HALF / 2 + slide;
      const col = st.doorOpen > 0.45 ? 0x39ff70 : 0xffaa2b;
      for (const lm of st.doorLights) lm.color.setHex(col);
    }

    // 3. Inside / shaft detection + walls
    const prevInside = st.inside;
    st.inside = isPointInsideRoom(G.x, G.y, G.z, 0.2);
    st.inShaft = !st.inside && isPointInShaft(G.x, G.y, G.z);
    constrainWalls();
    st.inside = isPointInsideRoom(G.x, G.y, G.z, 0.2);
    st.inShaft = !st.inside && isPointInShaft(G.x, G.y, G.z);

    if (st.inside && !prevInside) {
      if (st.stormOn) M.toast && M.toast('🛡️ Safe inside the underground Mars Bunker!');
      if (st.discoOn && !audio.muted) audio.startDisco();
      if (st.discoOn) applyBunkerDiscoDim(true);
    } else if (!st.inside && prevInside) {
      audio.stopDisco();
      applyBunkerDiscoDim(false);
    }

    const consoleZ = BZ - BD / 2 + 2.2;
    st.nearScreen = st.inside && Math.hypot(G.x - BX, G.z - consoleZ) < 3.6;

    // 4. Update bunker action bar buttons
    const isTouch = !document.getElementById('touch')?.classList.contains('hidden');
    barEl.classList.remove('hidden');
    barEl.classList.toggle('in-touch', isTouch);
    btnScreen.classList.toggle('hidden', !st.nearScreen);
    btnDisco.classList.toggle('hidden', !st.inside);
    btnGroove.classList.toggle('hidden', !(st.inside && st.discoOn));
    if (btnExit) btnExit.classList.toggle('hidden', !(st.inside || st.inShaft));
    btnMute.classList.toggle('hidden', !(st.discoOn || st.stormOn));

    // 5. Disco ball spin + colored light spots
    if (st.discoBall) {
      st.discoAngle += dt * (st.discoOn ? 2.4 : 0.25);
      st.discoBall.rotation.y = st.discoAngle;
      if (st.discoOn) {
        if (st.discoLight) {
          const hue = (nowSec * 0.28) % 1;
          st.discoLight.color.setHSL(hue, 0.9, 0.6);
        }
        for (const sp of st.discoSpots) {
          sp.angle += dt * sp.speed;
          if (sp.isFloor) {
            sp.mesh.position.set(
              BX + Math.cos(sp.angle) * sp.radius,
              sp.y,
              BZ + 0.65 + Math.sin(sp.angle) * sp.radius
            );
          } else {
            const wx = Math.cos(sp.angle) * 4.45;
            const wz = Math.sin(sp.angle) * 3.95;
            sp.mesh.position.set(BX + wx, sp.y, BZ + wz);
            sp.mesh.lookAt(BX, sp.y, BZ);
          }
        }
      }
    }

    // 6. Wall screen texture refresh (~4 fps)
    st.wallScreenTick += dt;
    if (st.wallScreenTick > 0.25) {
      st.wallScreenTick = 0;
      drawWallScreen(nowSec);
    }

    // 7. Mars Dust Storm cycle & particles
    if (!st.stormManual) {
      st.stormAutoTimer -= dt;
      if (st.stormAutoTimer <= 0) {
        setStorm(!st.stormOn);
        st.stormAutoTimer = st.stormOn ? 20 : 38;
        if (st.stormOn) M.toast && M.toast('🌪️ Mars Dust Storm! Head down into the bunker!');
      }
    }
    const sheltered = st.inside || st.inShaft;
    if (st.stormOn && st.stormPoints && st.stormPositions) {
      const pos = st.stormPositions;
      for (let i = 0; i < pos.length; i += 3) {
        pos[i] += dt * 16;
        pos[i + 2] += dt * 5;
        if (pos[i] > 38) pos[i] = -38;
        if (pos[i + 2] > 38) pos[i + 2] = -38;
      }
      st.stormPoints.geometry.attributes.position.needsUpdate = true;
      if (scene.fog) {
        scene.fog.near = sheltered ? 42 : 12;
        scene.fog.far = sheltered ? 130 : 52;
      }
      stormVig.classList.toggle('on', !sheltered);
      audio.updateWind(true, sheltered);
    } else {
      if (scene.fog) { scene.fog.near = 42; scene.fog.far = 130; }
      stormVig.classList.remove('on');
    }

    // 8. Dino & Video-Call updates
    dinoUpdate(dt);
    updateCall(dt);
  }

  return {
    st,
    BX, BY, BZ, BW, BD, BH, DOOR_Z,
    HX, HZ, HATCH_W, HATCH_D, STAIR_Z0,
    build,
    unmount,
    update,
    updateCamera,
    openModal,
    closeModal,
    setDisco,
    setStorm,
    startEarthCall,
    startFriendCall,
    hangUpCall,
    dinoJump,
    dinoReset
  };
}
