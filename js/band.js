// "Band" group dances for Monster School Infinite Parkour (js/band.js)
// - EMOTES menu gets a "🎤 Band" section: Solo (1), Duo (2), Trio (3), Quartet (4).
// - The starter is always the singer (role 1, pixel microphone). Friends in the same co-op room
//   who are near the band see a "🎸 Join" button (or tap a band member) and take the next free role:
//   2 = guitar, 3 = drums (small pixel drum kit in front), 4 = keyboard. Joiners stand in a line
//   next to the leader, facing the same way. The slot count is capped by the chosen dance.
// - Band music = Anisa's own songs (audio/music-1..9.mp3, the same files as the MUSIC menu).
//   Default: Sneaky Business (music-2). When a band dance starts, a small song picker opens; the band
//   leader can switch songs any time with the 🎵 button. The chosen song loops until STOP.
//   While a band song plays, the game's background MUSIC is paused and resumes after the band ends.
//   (The old generated chiptune music was removed.)
// - Never ends by itself: only ⏹ STOP stops it for that player (walking away does not).
//   If the leader stops, the band ends for everyone. Teleporting to another arena leaves the band.
// - Co-op sync: state packet fields bd (leader id), br (role), bk (max players), bs (band session),
//   be (seconds since the band started, leader clock), bt (song 1..9, leader only),
//   bo (seconds since the current song started, leader clock). Join requests use packet type 'band'.
//   Older clients simply ignore these fields.
import * as THREE from '../vendor/three.module.js';

export const BANDS = [
  { id: 'band1', n: 1, ico: '🎤', label: 'Solo', sub: '1 player' },
  { id: 'band2', n: 2, ico: '🎸', label: 'Duo', sub: '2 players' },
  { id: 'band3', n: 3, ico: '🥁', label: 'Trio', sub: '3 players' },
  { id: 'band4', n: 4, ico: '🎹', label: 'Quartet', sub: '4 players' }
];
export const ROLE_NAMES = { 1: 'Singer', 2: 'Guitar', 3: 'Drums', 4: 'Keyboard' };
export const ROLE_ICO = { 1: '🎤', 2: '🎸', 3: '🥁', 4: '🎹' };

const JOIN_RANGE = 7.5;
const SPACING = 1.75;
const BPM = 120;
const BEAT = 60 / BPM;          // 0.5 s
const JOY_FAR = 0.7;

export function initBand(M, Coop) {
  const { G, scene, camera, renderer, playerRoot } = M;
  const now = () => performance.now();
  const myId = () => (Coop && Coop.id) || 'local';
  const inRoom = () => !!(Coop && Coop.active);
  const remotes = () => (Coop && Coop.remotes) ? Coop.remotes : new Map();
  // separate arenas (v53): only friends in my arena take part in the band
  const sameArena = (r) => !(Coop && Coop.remoteVisible) || Coop.remoteVisible(r);
  const myArena = () => { try { return (Coop && Coop.myArena) ? Coop.myArena() : ''; } catch (e) { return ''; } };
  const r2 = (n) => Math.round(n * 100) / 100;

  const B = {
    me: null,          // { leader, role, max, session, startLocal, isLeader, anchor, graceUntil }
    pending: null,     // join request waiting for the leader { leader, session, at }
    leaders: new Map(),// leaderId -> { be, at, session, max }
    props: new Map(),  // key -> { role, group, mesh }
    notes: [],
    joinTarget: null,
    stopShown: false,
    joinShown: false,
    audio: null,
    sessionSeq: 0,
    err: null
  };
  window.__mspBand = B;

  function toast(t) { try { M.toast && M.toast(t); } catch (e) {} }

  /* ======================= music: Anisa's own songs ======================= */
  // Same mapping as the MUSIC menu in game.js (music-N.mp3).
  const SONGS = [
    { n: 1, name: 'Hidden Agenda' },
    { n: 2, name: 'Sneaky Business' },
    { n: 3, name: 'Brain Trust' },
    { n: 4, name: 'Fluffing a Duck' },
    { n: 5, name: 'Monkeys Spinning Monkeys' },
    { n: 6, name: 'Wii Music' },
    { n: 7, name: 'Sneaky Snitch' },
    { n: 8, name: 'Investigations' },
    { n: 9, name: 'Sneaky Adventure' }
  ];
  const DEFAULT_SONG = 2; // Sneaky Business
  const SONG_BPM = { 1: 118, 2: 120, 3: 112, 4: 116, 5: 124, 6: 108, 7: 122, 8: 114, 9: 120 };
  const songBpm = (n) => SONG_BPM[n] || 120;
  const okSong = (n) => Number.isInteger(n) && n >= 1 && n <= 9;
  const songName = (n) => (SONGS.find(x => x.n === n) || SONGS[1]).name;
  function songUrl(n) {
    const file = 'music-' + n + '.mp3';
    try { const A = M.AudioSys; if (A && A.musicUrl) return A.musicUrl(file); } catch (e) {}
    return 'audio/' + file;
  }
  const seekOk = new Map();
  function canSeek(url) {
    if (seekOk.has(url)) return Promise.resolve(seekOk.get(url));
    return fetch(url, { headers: { Range: 'bytes=0-0' } }).then((r) => {
      const ok = r.status === 206;
      seekOk.set(url, ok); return ok;
    }).catch(() => false);
  }
  function ensureSongAudio() {
    if (B.songAudio) return B.songAudio;
    const a = new Audio();
    a.loop = true; a.preload = 'auto'; a.playsInline = true;
    a.id = 'bandSongAudio';
    a.style.display = 'none';
    document.body.appendChild(a);
    B.songAudio = a;
    return a;
  }

  // Returns list of active bands: { key, leader, session, max, roles:Set, elapsed }
  function activeBands() {
    const map = new Map();
    const add = (leader, session, max, role) => {
      const key = leader + '#' + session;
      let b = map.get(key);
      if (!b) { b = { key, leader, session, max, roles: new Set(), elapsed: null }; map.set(key, b); }
      b.roles.add(role);
      return b;
    };
    if (B.me) {
      const b = add(B.me.leader, B.me.session, B.me.max, B.me.role);
      b.elapsed = bandElapsed(B.me);
    }
    remotes().forEach((r, id) => {
      if (!r.bd || !r.br || !sameArena(r)) return;
      const key = r.bd + '#' + r.bs;
      // a member only counts if its leader is still leading this session
      if (!leaderAlive(r.bd, r.bs)) return;
      const b = add(r.bd, r.bs, r.bk || 4, r.br);
      if (b.elapsed === null) {
        const L = B.leaders.get(r.bd);
        if (L) b.elapsed = L.be + (now() - L.at) / 1000;
      }
    });
    return [...map.values()].filter(b => b.elapsed !== null);
  }

  function leaderAlive(leader, session) {
    if (leader === myId()) return !!(B.me && B.me.isLeader && B.me.session === session);
    const r = remotes().get(leader);
    return !!(r && r.bd === leader && r.br === 1 && r.bs === session && sameArena(r));
  }

  function bandElapsed(me) {
    if (me.isLeader) return (now() - me.startLocal) / 1000;
    if (me.anchor) return me.anchor.be + (now() - me.anchor.at) / 1000;
    return (now() - me.startLocal) / 1000;
  }

  // Which band's song do I hear? My own band first, otherwise a band playing near me.
  function heardBand() {
    const bands = activeBands();
    if (!bands.length) return null;
    if (B.me) { const mine = bands.find(x => x.leader === B.me.leader && x.session === B.me.session); if (mine) return mine; }
    return bands[0];
  }
  function songOf(b) {
    if (b.leader === myId() && B.me && B.me.isLeader) return { song: B.me.song || DEFAULT_SONG, pos: (now() - (B.me.songStart || B.me.startLocal)) / 1000 };
    const L = B.leaders.get(b.leader);
    if (L && L.session === b.session && okSong(L.song)) {
      const pos = (typeof L.bo === 'number') ? L.bo + (now() - L.at) / 1000 : L.be + (now() - L.at) / 1000;
      return { song: L.song, pos };
    }
    if (B.me && !B.me.isLeader && B.me.leader === b.leader && okSong(B.me.song)) return { song: B.me.song, pos: (now() - (B.me.songStart || B.me.startLocal)) / 1000 };
    return { song: DEFAULT_SONG, pos: Math.max(0, b.elapsed || 0) };
  }

  /* ---- background MUSIC pause / resume ---- */
  const bg = { held: false, file: false, custom: false };
  function holdBackground(on) {
    const A = M.AudioSys;
    if (!A) return;
    if (on) {
      try { A.stopSequencer && A.stopSequencer(); } catch (e) {}
      if (!bg.held) {
        bg.held = true;
        bg.file = !!(A.fileAudio && !A.fileAudio.paused);
        bg.custom = !!(A.customAudio && !A.customAudio.paused);
      }
      // keep it paused even if the game tries to restart it (e.g. volume change)
      if (A.fileAudio && !A.fileAudio.paused) { try { A.fileAudio.pause(); } catch (e) {} bg.file = bg.file || /^music[1-9]$/.test(A.track || ''); }
      if (A.customAudio && !A.customAudio.paused) { try { A.customAudio.pause(); } catch (e) {} bg.custom = true; }
    } else if (bg.held) {
      bg.held = false;
      const f = bg.file, c = bg.custom; bg.file = false; bg.custom = false;
      if (A.muted) return;
      if (c && A.customAudio && String(A.track || '').startsWith('custom:')) { try { A.customAudio.play().catch(() => {}); } catch (e) {} return; }
      if (f) { try { A.startMusic(); } catch (e) {} }
    }
  }
  B.bg = bg;

  function updateMusic() {
    const b = G.state === 'playing' || G.state === 'paused' ? heardBand() : null;
    if (!b) {
      if (B.songAudio && !B.songAudio.paused) { try { B.songAudio.pause(); } catch (e) {} }
      B.playingSong = 0;
      holdBackground(false);
      return;
    }
    const info = songOf(b);
    const A = M.AudioSys;
    holdBackground(true);
    const a = ensureSongAudio();
    const url = songUrl(info.song);
    let changed = false;
    if (B.songSrc !== url) {
      try { a.pause(); } catch (e) {}
      a.src = url; a.loop = true;
      B.songSrc = url; B.songN = info.song; changed = true;
    }
    B.playingSong = info.song;
    a.loop = true;
    const muted = !!(A && A.muted);
    a.muted = muted;
    const vol = A ? Math.max(0, Math.min(1, (typeof A.volume === 'number' ? A.volume : 0.7) * 0.9)) : 0.7;
    if (a.volume !== vol) a.volume = vol;
    if (muted) { if (!a.paused) a.pause(); return; }
    if (a.paused) { const p = a.play(); if (p && p.catch) p.catch(() => {}); }
    // keep everyone roughly together on the leader's clock
    // Late joiners start at the leader's position: seek ONCE per song, and only when the server
    // supports byte ranges (GitHub Pages does). Without ranges a seek can snap back to 0 and,
    // repeated every frame, would keep the song stuck at its start.
    if (changed) B.seekPending = info.pos > 1.5 ? info.pos : 0;
    if (B.seekPending && a.readyState >= 1) {
      const d = a.duration;
      if (d && isFinite(d) && d > 0) {
        const want = B.seekPending % d;
        B.seekPending = 0;
        canSeek(url).then((ok) => { if (ok && B.songSrc === url) { try { a.currentTime = want; } catch (e) {} } });
      }
    }
  }

  /* ======================= props ======================= */
  const box = (w, h, d, color, x, y, z, parent, basic) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), basic ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshLambertMaterial({ color }));
    m.position.set(x, y, z);
    m.userData.noSkin = true;
    parent.add(m);
    return m;
  };

  function makeMic() {
    const g = new THREE.Group();
    box(0.07, 0.34, 0.07, 0x222222, 0, 0, 0, g);
    box(0.16, 0.16, 0.16, 0x9a9a9a, 0, 0.24, 0, g);
    box(0.17, 0.04, 0.17, 0x555555, 0, 0.14, 0, g);
    g.userData.kind = 'mic';
    return g;
  }
  function makeGuitar() {
    const g = new THREE.Group();
    box(0.62, 0.5, 0.14, 0xc0392b, 0, 0, 0, g);          // body
    box(0.3, 0.3, 0.15, 0xe74c3c, -0.2, 0.02, 0, g);
    box(0.14, 0.14, 0.16, 0x2b1a0e, 0.02, 0, 0, g);       // sound hole
    box(0.7, 0.09, 0.07, 0x8b5a2b, 0.62, 0.06, 0, g);     // neck
    box(0.2, 0.16, 0.08, 0x5a3a1a, 1.02, 0.08, 0, g);     // head
    box(0.8, 0.02, 0.02, 0xf5f0d0, 0.5, 0.06, 0.08, g);   // strings
    box(0.1, 0.12, 0.16, 0x3b2412, 0.2, 0, 0, g);
    g.userData.kind = 'guitar';
    return g;
  }
  function makeDrumstick() {
    const g = new THREE.Group();
    box(0.035, 0.42, 0.035, 0xd9b27c, 0, -0.18, 0, g);
    return g;
  }
  function makeDrumKit() {
    const g = new THREE.Group();
    // bass drum
    const bass = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.4, 12), new THREE.MeshLambertMaterial({ color: 0x2d6cdf }));
    bass.rotation.x = Math.PI / 2; bass.position.set(0, 0.36, 0); g.add(bass);
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.02, 12), new THREE.MeshLambertMaterial({ color: 0xf4f1e6 }));
    face.rotation.x = Math.PI / 2; face.position.set(0, 0.36, 0.21); g.add(face);
    box(0.2, 0.2, 0.02, 0xd62828, 0, 0.36, 0.225, g);
    // snare + tom
    const snare = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 10), new THREE.MeshLambertMaterial({ color: 0xf4f1e6 }));
    snare.position.set(-0.48, 0.62, 0.18); g.add(snare);
    box(0.03, 0.6, 0.03, 0x888888, -0.48, 0.3, 0.18, g);
    const tom = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.18, 10), new THREE.MeshLambertMaterial({ color: 0x2d6cdf }));
    tom.position.set(0.3, 0.82, -0.02); g.add(tom);
    // cymbals
    for (const [x, y] of [[0.62, 1.0], [-0.66, 1.08]]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.025, 12), new THREE.MeshLambertMaterial({ color: 0xf2c230 }));
      c.position.set(x, y, 0.05); g.add(c);
      box(0.03, y, 0.03, 0x888888, x, y / 2, 0.05, g);
    }
    g.userData.kind = 'drums';
    return g;
  }
  function makeKeyboard() {
    const g = new THREE.Group();
    box(1.25, 0.12, 0.4, 0x222233, 0, 0, 0, g);
    box(1.2, 0.03, 0.3, 0xf7f7f7, 0, 0.07, 0.03, g);
    for (let i = 0; i < 9; i++) {
      const x = -0.5 + i * 0.125;
      if (i % 7 === 2 || i % 7 === 6) continue;
      box(0.05, 0.035, 0.17, 0x111111, x + 0.062, 0.085, -0.03, g);
    }
    box(1.25, 0.1, 0.05, 0x7b2ff7, 0, 0.1, -0.19, g);
    box(0.06, 0.8, 0.06, 0x555555, -0.45, -0.45, 0, g);
    box(0.06, 0.8, 0.06, 0x555555, 0.45, -0.45, 0, g);
    g.userData.kind = 'keys';
    return g;
  }

  function makeNoteSprite(ch, color) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const x = c.getContext('2d');
    x.font = 'bold 52px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 7; x.strokeStyle = '#1a1030'; x.strokeText(ch, 32, 34);
    x.fillStyle = color; x.fillText(ch, 32, 34);
    const tex = new THREE.CanvasTexture(c);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
    sp.scale.set(0.55, 0.55, 1);
    sp.renderOrder = 20;
    return sp;
  }

  /* ======================= band state helpers ======================= */
  function membersOf(leader, session) {
    const list = [];
    if (B.me && B.me.leader === leader && B.me.session === session) list.push({ id: myId(), role: B.me.role, local: true });
    remotes().forEach((r, id) => { if (r.bd === leader && r.bs === session && r.br && sameArena(r)) list.push({ id, role: r.br, remote: r }); });
    return list;
  }

  function packetFields() {
    if (!B.me) return {};
    const o = { bd: B.me.leader, br: B.me.role, bk: B.me.max, bs: B.me.session };
    if (B.me.isLeader) {
      o.be = r2((now() - B.me.startLocal) / 1000);
      o.bt = B.me.song || DEFAULT_SONG;
      o.bo = r2((now() - (B.me.songStart || B.me.startLocal)) / 1000);
    }
    return o;
  }
  B.packetFields = packetFields;

  function sendBand(obj) {
    if (!inRoom() || !Coop.send) return;
    obj.t = 'band'; obj.id = myId();
    try { obj.eid = Coop.newEid(); } catch (e) {}
    Coop.send(obj);
  }

  function clearPose(mesh) {
    if (!mesh) return;
    mesh.rotation.x = 0; mesh.rotation.y = 0; mesh.rotation.z = 0; mesh.position.x = 0;
    const p = mesh.userData && mesh.userData.parts;
    if (!p) return;
    if (p.head) p.head.rotation.set(0, 0, 0);
    for (const a of (p.arms || [])) a.rotation.set(0, 0, 0);
    for (const l of (p.legs || [])) l.rotation.set(0, 0, 0);
    for (const t of (p.tentacles || [])) { t.rotation.x = 0; t.rotation.z = 0; }
  }

  function removePropsFor(key) {
    const pr = B.props.get(key);
    if (!pr) return;
    if (pr.group.parent) pr.group.parent.remove(pr.group);
    if (pr.extra) for (const e of pr.extra) if (e.parent) e.parent.remove(e);
    B.props.delete(key);
  }

  function stopMe(reason, silent) {
    if (!B.me) return;
    const wasLeader = B.me.isLeader;
    B.me = null;
    B.pending = null;
    // (no instant reset: the band pose blends out smoothly in applyAllPoses)
    if (!silent) toast(wasLeader ? '⏹ Band stopped' : '⏹ You left the band');
    closeSongPick();
    void reason;
  }
  B.stop = () => stopMe('api');

  function startBand(n) {
    if (G.state !== 'playing') return;
    if (B.me) stopMe('restart', true);
    try { if (window.__mspEmotes && window.__mspEmotes.stop) window.__mspEmotes.stop(true); } catch (e) {}
    try { const c = window.__mspCrouch; if (c && c.on) { c.on = false; } } catch (e) {}
    B.sessionSeq++;
    const session = myId().slice(-4) + '-' + B.sessionSeq + '-' + Math.floor(Math.random() * 1000);
    B.me = { leader: myId(), role: 1, max: n, session, startLocal: now(), isLeader: true, anchor: null, graceUntil: now() + 700, arena: myArena(), song: DEFAULT_SONG, songStart: now() };
    ensureSongAudio();
    const def = BANDS.find(b => b.n === n);
    toast(def.ico + ' ' + def.label + ' band! You sing 🎤' + (n > 1 ? (inRoom() ? ' Friends can tap 🎸 Join' : ' Start a room so friends can join') : ''));
  }
  B.start = startBand;

  function requestJoin(target) {
    if (!target || B.me) return;
    B.pending = { leader: target.leader, session: target.session, at: now() };
    sendBand({ op: 'join', leader: target.leader, bs: target.session });
    toast('🎸 Joining the band...');
  }

  function findPlatformAt(x, z, refY) {
    const plats = (M.W && M.W.platforms) ? M.W.platforms : [];
    let best = null, bestY = -Infinity;
    for (const p of plats) {
      if (!p || p.taken || p.smashed || (p.type === 'crumble' && p.crumbleState === 'gone')) continue;
      const sx = p.sx || p.w || 0, sz = p.sz || p.d || 0;
      if (Math.abs(x - p.x) <= sx / 2 + 0.25 && Math.abs(z - p.z) <= sz / 2 + 0.25) {
        if (p.y <= refY + 2.5 && p.y >= refY - 6.0 && p.y > bestY) { bestY = p.y; best = p; }
      }
    }
    return best;
  }

  function floorYAt(x, z, refY) {
    const p = findPlatformAt(x, z, refY);
    return p ? p.y : refY;
  }

  function placeJoiner(leaderId, role) {
    const r = remotes().get(leaderId);
    if (!r) return;
    const f = r.tf || 0;
    const rx = Math.cos(f), rz = -Math.sin(f); // leader's right side
    const k = role === 2 ? 1 : role === 3 ? -1 : 2;
    const leaderY = typeof r.ty === 'number' ? r.ty : G.y;
    const leaderPlat = findPlatformAt(r.tx, r.tz, leaderY);
    let tx = r.tx + rx * SPACING * k;
    let tz = r.tz + rz * SPACING * k;
    // If leader is on a raised platform, keep joiners on that same platform (never hovering over the edge!)
    if (leaderPlat) {
      const sx = leaderPlat.sx || leaderPlat.w || 0, sz = leaderPlat.sz || leaderPlat.d || 0;
      const minX = leaderPlat.x - Math.max(0, sx / 2 - 0.65);
      const maxX = leaderPlat.x + Math.max(0, sx / 2 - 0.65);
      const minZ = leaderPlat.z - Math.max(0, sz / 2 - 0.65);
      const maxZ = leaderPlat.z + Math.max(0, sz / 2 - 0.65);
      if (tx < minX || tx > maxX || tz < minZ || tz > maxZ) {
        // Try tighter spacing first, then clamp safely inside the platform
        const tight = SPACING * 0.72;
        tx = Math.max(minX, Math.min(maxX, r.tx + rx * tight * k));
        tz = Math.max(minZ, Math.min(maxZ, r.tz + rz * tight * k));
      }
    }
    G.x = tx;
    G.z = tz;
    G.y = floorYAt(tx, tz, leaderY);
    G.facing = f;
    G.vx = 0; G.vy = 0; G.vz = 0;
    G.onGround = true;
    if (playerRoot) playerRoot.position.set(G.x, G.y, G.z);
  }

  function onBandPacket(m) {
    if (m.op === 'join') {
      if (!B.me || !B.me.isLeader || m.leader !== myId() || m.bs !== B.me.session) return;
      const jr = remotes().get(m.id);
      if (jr && !sameArena(jr)) return;
      const mem = membersOf(B.me.leader, B.me.session);
      if (mem.some(x => x.id === m.id)) return;
      const used = new Set(mem.map(x => x.role));
      let role = 0;
      for (let k = 2; k <= B.me.max; k++) if (!used.has(k)) { role = k; break; }
      if (!role) { sendBand({ op: 'full', to: m.id, leader: myId() }); return; }
      sendBand({ op: 'assign', to: m.id, leader: myId(), bs: B.me.session, role, bk: B.me.max, be: r2((now() - B.me.startLocal) / 1000), bt: B.me.song || DEFAULT_SONG, bo: r2((now() - (B.me.songStart || B.me.startLocal)) / 1000) });
      return;
    }
    if (m.op === 'assign') {
      if (m.to !== myId() || !B.pending) return;
      if (B.pending.leader !== m.leader || B.pending.session !== m.bs) return;
      B.pending = null;
      if (B.me) return;
      try { if (window.__mspEmotes && window.__mspEmotes.stop) window.__mspEmotes.stop(true); } catch (e) {}
      try { const c = window.__mspCrouch; if (c && c.on) c.on = false; } catch (e) {}
      B.me = { leader: m.leader, role: m.role | 0, max: m.bk | 0 || 4, session: m.bs, startLocal: now(), isLeader: false, anchor: { be: +m.be || 0, at: now() }, graceUntil: now() + 900, arena: myArena(), song: okSong(m.bt) ? m.bt : DEFAULT_SONG, songStart: now() - (+m.bo || 0) * 1000 };
      placeJoiner(m.leader, B.me.role);
      ensureSongAudio();
      toast(ROLE_ICO[B.me.role] + ' You joined the band: ' + ROLE_NAMES[B.me.role] + '!');
      return;
    }
    if (m.op === 'full') {
      if (m.to !== myId()) return;
      B.pending = null;
      toast('The band is full 🎵');
    }
  }

  if (Coop && Coop.onPacketType) Coop.onPacketType('band', onBandPacket);

  // Track leader clocks from remote state packets (called by coop.js applyState through r.bd...)
  function noteLeaderClock(r, m) {
    if (m.bd && m.bd === m.id && typeof m.be === 'number') {
      const prevL = B.leaders.get(m.id);
      const song = okSong(m.bt) ? m.bt : ((prevL && prevL.session === m.bs && prevL.song) || DEFAULT_SONG);
      B.leaders.set(m.id, { be: m.be, at: now(), session: m.bs, max: m.bk, song, bo: typeof m.bo === 'number' ? m.bo : null });
      if (B.me && !B.me.isLeader && B.me.leader === m.id && B.me.session === m.bs) B.me.song = song;
      if (B.me && !B.me.isLeader && B.me.leader === m.id) B.me.anchor = { be: m.be, at: now() };
    }
  }
  B.noteLeaderClock = noteLeaderClock;

  /* ======================= UI ======================= */
  const st = document.createElement('style');
  st.id = 'msp-band-style';
  st.textContent = [
    '#emoteBar .band-title{grid-column:1/-1;color:#ffd35a;font-weight:900;font-size:12px;letter-spacing:.5px;padding:4px 2px 0;border-top:1px solid rgba(255,220,100,.35);margin-top:2px}',
    '#emoteBar .em-btn.band{background:rgba(160,90,255,.22);border-color:rgba(200,150,255,.45)}',
    '#emoteBar .em-btn.band small{font-size:10px}',
    '#emoteBar .em-btn.band i{font-style:normal;font-size:9px;opacity:.8}',
    '#bandStop{position:fixed;z-index:27;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 96px);display:none;align-items:center;gap:6px;padding:9px 16px;border-radius:14px;border:3px solid #111;background:linear-gradient(180deg,#ff7a7a,#d62828);color:#fff;font-weight:900;font-size:14px;box-shadow:0 4px 0 #111;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-user-select:none}',
    'body.band-touch #bandStop{bottom:auto;top:calc(env(safe-area-inset-top) + 50px);left:50%;transform:translateX(-50%);padding:6px 12px;font-size:13px}',
    '#bandStop small{display:block;font-size:10px;opacity:.9}',
    '#bandJoin{position:fixed;z-index:27;display:none;flex-direction:column;align-items:center;padding:5px 10px;border-radius:12px;border:3px solid #111;background:linear-gradient(180deg,#8dffb0,#22b85a);color:#062b12;font-weight:900;font-size:13px;box-shadow:0 3px 0 #111;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-user-select:none;white-space:nowrap}',
    '#bandJoin span{font-size:20px;line-height:1}',
    '#bandSong{position:fixed;z-index:27;display:none;align-items:center;gap:4px;padding:7px 11px;border-radius:12px;border:3px solid #111;background:linear-gradient(180deg,#ffe07a,#f2a900);color:#3a2400;font-weight:900;font-size:13px;box-shadow:0 3px 0 #111;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-user-select:none;max-width:46vw;white-space:nowrap;overflow:hidden}',
    '#bandSong small{font-size:11px;overflow:hidden;text-overflow:ellipsis}',
    '#bandSongPick{position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.45)}',
    '#bandSongPick .bsp-card{width:min(560px,94vw);max-height:94vh;overflow:auto;background:linear-gradient(180deg,#3b2366,#241443);border:3px solid #111;border-radius:16px;box-shadow:0 5px 0 #111;padding:8px 10px 10px;color:#fff;font-weight:900}',
    '#bandSongPick .bsp-title{display:flex;justify-content:space-between;align-items:center;font-size:15px;color:#ffd35a;margin-bottom:6px}',
    '#bandSongPick .bsp-x{border:2px solid #111;border-radius:9px;background:#ff7a7a;color:#fff;font-weight:900;font-size:13px;padding:3px 9px;cursor:pointer}',
    '#bandSongPick .bsp-list{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}',
    '#bandSongPick .bsp-item{display:flex;align-items:center;gap:5px;padding:7px 8px;border-radius:10px;border:2px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;font-weight:800;font-size:12px;text-align:left;cursor:pointer;touch-action:manipulation}',
    '#bandSongPick .bsp-item.on{background:linear-gradient(180deg,#9dff7a,#3fbf4a);color:#062b12;border-color:#111}',
    '#bandSongPick .bsp-item i{font-style:normal;font-size:9px;opacity:.85;margin-left:auto}',
    '@media (max-height:430px){#bandSongPick .bsp-item{padding:5px 7px;font-size:11px}}',
    '@media (orientation:landscape) and (max-height:520px){#emoteBar.in-touch .band-title{font-size:11px;padding:2px 2px 0;margin-top:1px}#emoteBar.in-touch .em-btn.band{padding:3px 2px}#emoteBar.in-touch .em-btn.band span{font-size:16px}#emoteBar.in-touch .em-btn.band small{font-size:10px}#emoteBar.in-touch .em-btn.band i{font-size:8px}}',
    '#bandRole{position:fixed;z-index:25;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 96px);display:none;padding:4px 12px;border-radius:10px;background:rgba(20,10,40,.7);color:#fff;font-weight:900;font-size:13px;pointer-events:none;white-space:nowrap}'
  ].join('\n');
  document.head.appendChild(st);

  const stopBtn = document.createElement('button');
  stopBtn.id = 'bandStop'; stopBtn.type = 'button';
  stopBtn.innerHTML = '⏹ STOP<small>band</small>';
  document.body.appendChild(stopBtn);
  stopBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); stopMe('button'); });
  stopBtn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); });

  const joinBtn = document.createElement('button');
  joinBtn.id = 'bandJoin'; joinBtn.type = 'button';
  joinBtn.innerHTML = '<span>🎸</span>Join';
  document.body.appendChild(joinBtn);
  joinBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (B.joinTarget) requestJoin(B.joinTarget); });
  joinBtn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); });

  const roleTag = document.createElement('div');
  roleTag.id = 'bandRole';
  document.body.appendChild(roleTag);


  /* ---- song picker (leader) ---- */
  const songBtn = document.createElement('button');
  songBtn.id = 'bandSong'; songBtn.type = 'button';
  document.body.appendChild(songBtn);
  songBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (B.me && B.me.isLeader) openSongPick(); });
  songBtn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); });

  const pick = document.createElement('div');
  pick.id = 'bandSongPick';
  pick.innerHTML = '<div class="bsp-card"><div class="bsp-title"><span>🎵 Band song</span><button type="button" class="bsp-x">✖ OK</button></div><div class="bsp-list"></div></div>';
  document.body.appendChild(pick);
  const pickList = pick.querySelector('.bsp-list');
  for (const sg of SONGS) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'bsp-item'; b.dataset.song = String(sg.n);
    b.innerHTML = '<span>🎵</span><span>' + sg.name + '</span>' + (sg.n === DEFAULT_SONG ? '<i>default</i>' : '');
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); chooseSong(sg.n); closeSongPick(); });
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); });
    pickList.appendChild(b);
  }
  pick.querySelector('.bsp-x').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); closeSongPick(); });
  pick.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (e.target === pick) closeSongPick(); });

  function mySong() { return (B.me && okSong(B.me.song)) ? B.me.song : DEFAULT_SONG; }
  function refreshPick() {
    const cur = mySong();
    for (const b of pickList.children) b.classList.toggle('on', +b.dataset.song === cur);
  }
  function openSongPick() {
    if (!B.me || !B.me.isLeader) return;
    refreshPick();
    pick.style.display = 'flex';
    B.pickOpen = true;
  }
  function closeSongPick() {
    if (pick.style.display !== 'none') pick.style.display = 'none';
    B.pickOpen = false;
  }
  function chooseSong(n) {
    n = n | 0;
    if (!okSong(n) || !B.me || !B.me.isLeader) return false;
    if (B.me.song !== n) {
      B.me.song = n;
      B.me.songStart = now();
      toast('🎵 ' + songName(n));
    }
    refreshPick();
    return true;
  }
  B.songBtnShown = false;

  function addMenu() {
    const bar = document.getElementById('emoteBar');
    if (!bar || document.getElementById('bandMenuTitle')) return !!bar;
    const t = document.createElement('div');
    t.id = 'bandMenuTitle'; t.className = 'band-title';
    t.textContent = '🎤 Band · dance together forever';
    bar.appendChild(t);
    for (const b of BANDS) {
      const el = document.createElement('button');
      el.className = 'em-btn band';
      el.dataset.id = b.id;
      el.innerHTML = '<span>' + b.ico + '</span><small>' + b.label + '</small><i>' + b.sub + '</i>';
      el.onclick = (e) => {
        e.stopPropagation();
        startBand(b.n);
        try { window.__mspEmotes && window.__mspEmotes.setOpen(false); } catch (err) {}
        if (B.me && B.me.isLeader) openSongPick(); // choose the band song (default Sneaky Business)
      };
      bar.appendChild(el);
    }
    return true;
  }

  /* ======================= join target ======================= */
  function findJoinTarget() {
    if (B.me || G.state !== 'playing' || !inRoom()) return null;
    if (B.pending && now() - B.pending.at < 3000) return null;
    let best = null, bd = Infinity;
    const seen = new Set();
    remotes().forEach((r, id) => {
      if (!r.bd || r.br !== 1 || r.bd !== id || !r.hasPos || !sameArena(r)) return; // leaders only, same arena
      const key = r.bd + '#' + r.bs;
      if (seen.has(key)) return;
      seen.add(key);
      const mem = membersOf(r.bd, r.bs);
      if (mem.length >= (r.bk || 1)) return; // full
      // distance to the closest band member
      let d = Math.hypot(r.root.position.x - G.x, r.root.position.z - G.z);
      for (const mm of mem) if (mm.remote) d = Math.min(d, Math.hypot(mm.remote.root.position.x - G.x, mm.remote.root.position.z - G.z));
      if (Math.abs(r.root.position.y - G.y) > 4) return;
      if (d < JOIN_RANGE && d < bd) { bd = d; best = { leader: r.bd, session: r.bs, remote: r, max: r.bk, count: mem.length }; }
    });
    return best;
  }

  const tmpV = new THREE.Vector3();
  function project(v) {
    tmpV.copy(v).project(camera);
    const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
    return { x: (tmpV.x * 0.5 + 0.5) * w, y: (-tmpV.y * 0.5 + 0.5) * h, behind: tmpV.z > 1 };
  }

  // tap on a band member to join
  let tapStart = null;
  const canvas = renderer.domElement;
  canvas.addEventListener('pointerdown', (e) => { tapStart = { x: e.clientX, y: e.clientY, t: now() }; }, true);
  canvas.addEventListener('pointerup', (e) => {
    if (!tapStart || !B.joinTarget) { tapStart = null; return; }
    const moved = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y);
    const dt = now() - tapStart.t;
    tapStart = null;
    if (moved > 12 || dt > 400) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left, py = e.clientY - rect.top;
    const tg = B.joinTarget;
    const mem = membersOf(tg.leader, tg.session);
    for (const mm of mem) {
      if (!mm.remote || !mm.remote.mesh) continue;
      const root = mm.remote.root;
      const hi = M.headInfo ? M.headInfo(mm.remote.mesh) : { top: 2 };
      const top = project(new THREE.Vector3(root.position.x, root.position.y + hi.top + 0.3, root.position.z));
      const bot = project(new THREE.Vector3(root.position.x, root.position.y - 0.1, root.position.z));
      if (top.behind) continue;
      const hgt = Math.abs(bot.y - top.y);
      const halfW = Math.max(22, hgt * 0.45);
      if (Math.abs(px - top.x) < halfW && py > Math.min(top.y, bot.y) - 10 && py < Math.max(top.y, bot.y) + 10) { requestJoin(tg); return; }
    }
  }, true);

  /* ======================= poses (smooth) ======================= */
  // Smooth motion: every channel is a sine / cosine of the beat (no abs() corners, no max(0,..) kinks),
  // the result is lerped toward its target every frame, and a blend weight eases the pose in when a
  // player starts / joins and out when the band stops, so nothing snaps.
  const poseSm = new Map(); // key -> { mesh, role, cur:{ch:value}, w, t, last, active, el, propsK }
  const LERP_RATE = 14;     // organic pose follow rate (per second)
  const BLEND_IN = 0.55;    // seconds to ease into the band pose
  const BLEND_OUT = 0.55;   // seconds to ease back to the normal pose
  const smooth01 = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const lerpAngle = (a, b, k) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * k; };

  function poseChannels(mesh) {
    const p = (mesh.userData && mesh.userData.parts) || {};
    const ch = [];
    ch.push(
      ['m.rx', mesh.rotation, 'x'], ['m.ry', mesh.rotation, 'y'], ['m.rz', mesh.rotation, 'z'],
      ['m.px', mesh.position, 'x'], ['m.py', mesh.position, 'y'],
      ['m.sx', mesh.scale, 'x'], ['m.sy', mesh.scale, 'y'], ['m.sz', mesh.scale, 'z']
    );
    if (p.head && p.head !== mesh) ch.push(['h.rx', p.head.rotation, 'x'], ['h.ry', p.head.rotation, 'y'], ['h.rz', p.head.rotation, 'z']);
    (p.arms || []).forEach((a, i) => ch.push(['a' + i + '.rx', a.rotation, 'x'], ['a' + i + '.ry', a.rotation, 'y'], ['a' + i + '.rz', a.rotation, 'z']));
    (p.legs || []).forEach((a, i) => ch.push(['l' + i + '.rx', a.rotation, 'x'], ['l' + i + '.rz', a.rotation, 'z']));
    (p.tentacles || []).forEach((a, i) => ch.push(['t' + i + '.rx', a.rotation, 'x'], ['t' + i + '.rz', a.rotation, 'z']));
    return ch;
  }
  function readPose(mesh) {
    const o = {};
    for (const [n, obj, ax] of poseChannels(mesh)) o[n] = obj[ax];
    return o;
  }

  /* ---- v55: per-character styles + per-player individuality ---- */
  // Every band member gets: the role's instrument motion (singer / guitar / drums / keys),
  // plus its character's own dance style, plus personal variations seeded by the player id
  // (phase offset, tempo +-8%, amplitude, style tweaks) and occasional flourishes every few bars.
  // Everything is a pure function of (player id, band time, song), so every client in the room
  // shows the same motion for the same player without any extra packets.
  function hashStr(str) {
    let h = 2166136261 >>> 0;
    str = String(str == null ? '' : str);
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; h ^= h >>> 15;
    return h >>> 0;
  }
  function rnd01(seed, k) { // deterministic 0..1 from seed + small integer k
    let h = (seed ^ Math.imul(k + 1, 0x9e3779b1)) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  const personalityCache = new Map();
  function personality(id) {
    const key = String(id == null ? 'local' : id);
    let P = personalityCache.get(key);
    if (P) return P;
    const seed = hashStr(key);
    P = {
      seed,
      phase: rnd01(seed, 1) * Math.PI * 2,          // personal phase offset
      tempo: 0.92 + rnd01(seed, 2) * 0.16,          // 0.92 .. 1.08
      amp: 0.85 + rnd01(seed, 3) * 0.35,            // 0.85 .. 1.20
      v1: rnd01(seed, 4), v2: rnd01(seed, 5), v3: rnd01(seed, 6),
      dir: rnd01(seed, 7) < 0.5 ? -1 : 1,           // mirrored moves for some players
      flBias: Math.floor(rnd01(seed, 8) * 5)
    };
    personalityCache.set(key, P);
    return P;
  }
  const FLOURISH_NAMES = ['spin', 'jump', 'guitar raise', 'drum fill', 'mic point'];
  // Flourishes: one slot every 4 bars (16 beats). Each player may do one flourish per slot,
  // at a personal moment inside the slot, lasting ~1.6 beats. Deterministic from seed + song time.
  function flourishAt(P, beat, role) {
    const SLOT = 16;
    const slot = Math.floor(beat / SLOT);
    const u = beat - slot * SLOT;
    if (slot < 0) return { kind: -1, env: 0, prog: 0, name: '' };
    if (rnd01(P.seed, 100 + slot * 7) > 0.7) return { kind: -1, env: 0, prog: 0, name: '' };
    const start = 2 + rnd01(P.seed, 200 + slot * 7) * 10;   // 2 .. 12 beats into the slot
    const dur = 1.6;
    if (u < start || u > start + dur) return { kind: -1, env: 0, prog: 0, name: '' };
    const prog = (u - start) / dur;
    const env = Math.sin(Math.PI * prog);                   // smooth 0 -> 1 -> 0
    let kind = (P.flBias + slot + Math.floor(rnd01(P.seed, 300 + slot * 7) * 3)) % 5;
    // role-specific flourishes only make sense for that role; otherwise spin or jump
    if ((kind === 2 && role !== 2) || (kind === 3 && role !== 3) || (kind === 1 && role === 1 && false)) kind = (kind + slot) % 2;
    if (kind === 4 && role !== 1) kind = (slot % 2);
    return { kind, env: env * env * (3 - 2 * env) > 0 ? env : 0, prog, name: FLOURISH_NAMES[kind] };
  }

  // Organic band groove pose for a role at band time t (seconds), matching the song BPM,
  // with the character style and the player's personality layered on top.
  // Feet stay planted on the ground/platform: knee bounce dips DOWN instead of lifting into the air!
  function targetPose(mesh, role, t, base, songN, pid) {
    const p = (mesh.userData && mesh.userData.parts) || {};
    const name = (mesh.userData && mesh.userData.name) || '';
    const isGhast = name === 'Ghast';
    const isSlime = name === 'Slime';
    const isCreeper = name === 'Creeper';
    const o = Object.assign({}, base);
    const arms = (p.arms || []).length, legs = (p.legs || []).length, tent = (p.tentacles || []).length;
    const bpm = songBpm(songN || DEFAULT_SONG);
    const P = personality(pid);
    const beatRaw = t * (bpm / 60);
    const beat = beatRaw * P.tempo + P.phase / (Math.PI * 2);   // personal tempo + phase
    const TAU = Math.PI * 2;
    const w1 = beat * Math.PI;               // half-beat sway cycle (L -> R over 2 beats)
    const w2 = beat * TAU;                   // 1-beat bounce cycle
    const A = P.amp;

    // Phase-offset body groove: hips lead -> torso twists -> head follows through -> arms phrase smoothly
    const hipSway = Math.sin(w1) * P.dir;
    const torsoTwist = Math.sin(w1 - 0.35) * P.dir;
    const kneeDip = 0.5 - 0.5 * Math.cos(w2);            // smooth 0..1 dip on every beat
    const headNod = Math.sin(w2 - 0.65) + 0.2 * Math.sin(w2 * 2 - 1.1);
    const headTilt = Math.sin(w1 - 0.55);

    const setArm = (i, rx, ry, rz) => {
      if (i < arms) { o['a' + i + '.rx'] = rx; o['a' + i + '.ry'] = ry; o['a' + i + '.rz'] = rz; }
    };
    const addArm = (i, rx, ry, rz) => {
      if (i < arms) { o['a' + i + '.rx'] = (o['a' + i + '.rx'] || 0) + rx; o['a' + i + '.ry'] = (o['a' + i + '.ry'] || 0) + ry; o['a' + i + '.rz'] = (o['a' + i + '.rz'] || 0) + rz; }
    };
    const headOk = p.head && p.head !== mesh;

    // Grounded base: NEVER lift non-Ghast characters above y=0; dip slightly into knees on the beat
    const basePy = isGhast ? (base['m.py'] || 0) : 0;
    const dipAmt = isGhast ? -Math.sin(w2) * 0.06 : (isSlime ? -kneeDip * 0.04 : -kneeDip * 0.068);
    o['m.py'] = basePy + dipAmt;
    o['m.px'] = hipSway * 0.055 * A;
    o['m.rx'] = 0.03 + kneeDip * 0.055;
    o['m.ry'] = torsoTwist * 0.13;
    o['m.rz'] = hipSway * 0.065 * A;

    if (headOk) {
      o['h.rx'] = 0.04 + headNod * 0.13;
      o['h.ry'] = Math.sin(w1 * 0.5 - 0.4) * 0.14;
      o['h.rz'] = headTilt * 0.11;
    }

    if (role === 1) {
      // Singer: holds mic near mouth with expressive sway, free arm gestures smoothly, passionate body groove
      o['m.ry'] = torsoTwist * 0.17;
      o['m.rz'] = hipSway * 0.08 * A;
      if (headOk) {
        o['h.rx'] = 0.07 + headNod * 0.16;
        o['h.ry'] = Math.sin(w1 * 0.5 - 0.3) * 0.22;
        o['h.rz'] = headTilt * 0.14;
      }
      // Right arm holds mic near mouth with gentle wrist/shoulder phrasing
      setArm(1, -2.18 + Math.sin(w2 - 0.35) * 0.11, -0.18 + torsoTwist * 0.12, -0.34 + hipSway * 0.07);
      // Left arm waves & gestures organically with phase offset
      setArm(0, -0.78 + Math.sin(w1 - 0.45) * 0.52 + Math.sin(w2 - 0.8) * 0.12, 0.15 + hipSway * 0.18, -0.85 - kneeDip * 0.28 + Math.cos(w1) * 0.15);
    } else if (role === 2) {
      // Guitarist: fret hand slides subtly, strumming arm & wrist groove on double-time with head bob
      const strum = Math.sin(w2 * 2 - 0.2) + 0.28 * Math.sin(w2 * 4 - 0.6);
      o['m.rx'] = 0.06 + kneeDip * 0.07;
      o['m.ry'] = -0.12 + torsoTwist * 0.15;
      o['m.rz'] = hipSway * 0.085 * A;
      if (headOk) {
        o['h.rx'] = 0.08 + headNod * 0.17;
        o['h.ry'] = 0.1 + Math.sin(w1 - 0.5) * 0.15;
        o['h.rz'] = headTilt * 0.13;
      }
      // Left hand on neck with subtle fret slide
      setArm(0, -1.16 + Math.sin(w1 - 0.3) * 0.14, 0.18 + Math.sin(w1 * 0.5) * 0.1, -0.52 + Math.sin(w1 - 0.4) * 0.1);
      // Right arm strumming smoothly with shoulder + wrist follow-through
      setArm(1, -0.94 + strum * 0.28, -0.14 + Math.sin(w2) * 0.08, 0.36 + Math.cos(w2 * 2) * 0.09);
    } else if (role === 3) {
      // Drummer: alternating sticks with smooth anticipation + accent + rebound, torso bounces & twists into hits
      const strokeL = 0.5 + 0.42 * Math.sin(w2 - 0.2) + 0.14 * Math.sin(w2 * 2 - 0.6);
      const strokeR = 0.5 - 0.42 * Math.sin(w2 - 0.2) + 0.14 * Math.sin(w2 * 2 - 0.6);
      o['m.rx'] = 0.08 + kneeDip * 0.08;
      o['m.ry'] = Math.sin(w2 - 0.3) * 0.14;
      o['m.rz'] = hipSway * 0.055 * A;
      if (headOk) {
        o['h.rx'] = 0.1 + headNod * 0.18;
        o['h.rz'] = Math.sin(w2 - 0.5) * 0.08;
      }
      setArm(0, -0.78 - strokeL * 0.72, 0.12 - strokeL * 0.12, -0.22 - strokeL * 0.08);
      setArm(1, -0.78 - strokeR * 0.72, -0.12 + strokeR * 0.12, 0.22 + strokeR * 0.08);
    } else {
      // Keyboardist: hands glide smoothly left/right across the keys with alternating finger-press bobs
      const glide = Math.sin(w1 - 0.25);
      const pressL = Math.sin(w2 * 2 - 0.2) * 0.16 + Math.sin(w2 - 0.5) * 0.08;
      const pressR = Math.cos(w2 * 2 - 0.2) * 0.16 - Math.sin(w2 - 0.5) * 0.08;
      o['m.rx'] = 0.05 + kneeDip * 0.05;
      o['m.ry'] = glide * 0.14;
      o['m.rz'] = hipSway * 0.07 * A;
      if (headOk) {
        o['h.rx'] = 0.09 + headNod * 0.14;
        o['h.ry'] = glide * 0.16;
        o['h.rz'] = headTilt * 0.12;
      }
      setArm(0, -1.24 + pressL, 0.14 + glide * 0.22, -0.28 + glide * 0.18);
      setArm(1, -1.24 + pressR, -0.14 + glide * 0.22, 0.28 + glide * 0.18);
    }

    // Flowing Ghast tentacles with travelling wave
    for (let i = 0; i < tent; i++) {
      o['t' + i + '.rx'] = Math.sin(w2 - i * 0.55) * 0.36;
      o['t' + i + '.rz'] = Math.cos(w1 - i * 0.4) * 0.18;
    }

    // Grounded knee-bounce leg stance (subtle bend & weight shift, feet planted)
    if (legs === 2) {
      const shift = hipSway * 0.11;
      o['l0.rx'] = -kneeDip * 0.16 + shift;
      o['l1.rx'] = -kneeDip * 0.16 - shift;
      o['l0.rz'] = -0.05 - kneeDip * 0.05;
      o['l1.rz'] = 0.05 + kneeDip * 0.05;
    } else if (legs >= 4) {
      // Creeper 4-leg groove step
      for (let i = 0; i < legs; i++) {
        o['l' + i + '.rx'] = Math.sin(w2 + (i % 2 ? Math.PI : 0)) * 0.18;
        o['l' + i + '.rz'] = hipSway * 0.06;
      }
    }

    /* ---------- character dance style (layered on the role) ---------- */
    const v1 = P.v1, v2 = P.v2;
    let hop = 0; // small upward hops that always land back on the floor (mesh y, root stays grounded)
    if (name === 'Wither Skeleton') {
      // cool, tall sway, lean back
      o['m.rx'] -= 0.16 + v1 * 0.06;
      o['m.rz'] = hipSway * (0.15 + v2 * 0.05) * A;
      o['m.px'] = hipSway * 0.11 * A;
      o['m.ry'] += Math.sin(w1 * 0.5) * 0.12;
      o['m.py'] = basePy - kneeDip * 0.03;
      if (headOk) { o['h.rx'] -= 0.1; o['h.rz'] = headTilt * 0.2 * P.dir; o['h.ry'] += Math.sin(w1 - 1.0) * 0.12; }
      if (role !== 3) { addArm(0, 0, 0, -0.12 * Math.sin(w1)); addArm(1, 0, 0, 0.12 * Math.sin(w1)); }
    } else if (name === 'Skeleton') {
      // head-bang + bony, jerky-but-smooth bounce (sharp peaks, still continuous)
      const bang = Math.sin(w2 - 0.3);
      const sharp = Math.sign(bang) * Math.pow(Math.abs(bang), 0.55);
      if (headOk) { o['h.rx'] = 0.05 + sharp * (0.42 + v1 * 0.12); o['h.rz'] = Math.sin(w2 * 0.5) * 0.08; }
      const jb = Math.pow(kneeDip, 1.6);
      o['m.py'] = basePy - jb * 0.11 * A;
      o['m.rx'] += jb * 0.1;
      o['m.rz'] = Math.sin(w1 + v2) * 0.05;
      if (legs === 2) { o['l0.rx'] = -jb * 0.3; o['l1.rx'] = -jb * 0.3; }
      if (role === 1) addArm(0, -sharp * 0.3, 0, 0);
    } else if (isCreeper) {
      // hops on its 4 legs, whole-body bob (no arms)
      const h = Math.pow(Math.max(0, Math.sin(w2 + v1 * 0.8)), 1.5);
      hop = h * (0.2 + v2 * 0.08) * A;
      o['m.py'] = hop - (1 - h) * 0.03;
      o['m.rx'] = -h * 0.08 + (1 - h) * 0.05;
      o['m.rz'] = hipSway * 0.07;
      o['m.ry'] = torsoTwist * 0.18;
      for (let i = 0; i < legs; i++) {
        o['l' + i + '.rx'] = Math.sin(w2 + (i % 2 ? Math.PI : 0)) * 0.3 * (1 - h * 0.5);
        o['l' + i + '.rz'] = (i % 2 ? 1 : -1) * h * 0.18;
      }
    } else if (name === 'Enderman') {
      // slow, elegant, long-arm wave, slight float-step
      const slow = beat * Math.PI * 0.5;          // half speed
      const sw = Math.sin(slow) * P.dir;
      o['m.rz'] = sw * 0.07 * A;
      o['m.px'] = sw * 0.06;
      o['m.ry'] = Math.sin(slow - 0.4) * 0.16;
      o['m.rx'] = -0.02;
      const step = 0.5 - 0.5 * Math.cos(beat * Math.PI);   // one gentle step every 2 beats
      hop = step * 0.07 * A;
      o['m.py'] = hop;
      if (headOk) { o['h.rz'] = sw * 0.16; o['h.ry'] = Math.sin(slow - 0.8) * 0.2; o['h.rx'] = -0.04 + Math.sin(slow * 2) * 0.05; }
      // long arms: the free arm(s) draw slow waves; instrument arms keep their role motion with a soft sway
      const wave = Math.sin(slow * 2 - 0.6);
      if (role === 1) { addArm(0, wave * 0.35, 0, -0.35 + Math.cos(slow * 2) * 0.3); addArm(1, 0, 0, wave * 0.08); }
      else if (role === 3) { addArm(0, 0, 0, -0.1 + wave * 0.1); addArm(1, 0, 0, 0.1 - wave * 0.1); }
      else { addArm(0, wave * 0.12, 0, -0.18 + Math.cos(slow * 2) * 0.14); addArm(1, -wave * 0.1, 0, 0.18 + Math.cos(slow * 2 + 1) * 0.12); }
      if (legs === 2) { o['l0.rx'] = -step * 0.12 + sw * 0.06; o['l1.rx'] = -step * 0.12 - sw * 0.06; }
    } else if (isGhast) {
      // floating bob with a tentacle wave
      o['m.py'] = basePy + Math.sin(w2 * 0.5 + v1 * 2) * 0.16 * A;
      o['m.rz'] = Math.sin(w1 * 0.5) * 0.12 * P.dir;
      o['m.ry'] = Math.sin(w1 * 0.5 - 0.5) * 0.2;
      o['m.rx'] = Math.sin(w2 * 0.5 - 0.7) * 0.08;
      for (let i = 0; i < tent; i++) {
        o['t' + i + '.rx'] = Math.sin(w2 * 0.75 - i * 0.7) * 0.55;
        o['t' + i + '.rz'] = Math.cos(w1 - i * 0.5 + v2) * 0.38;
      }
    } else if (isSlime) {
      // squash-and-stretch bounce
      const sq = Math.sin(w2 + v1 * 0.5);          // -1 squashed .. +1 stretched
      const st = Math.max(0, sq), cq = Math.max(0, -sq);
      o['m.sy'] = (base['m.sy'] || 1) * (1 + st * 0.28 * A - cq * 0.3 * A);
      o['m.sx'] = (base['m.sx'] || 1) * (1 - st * 0.14 * A + cq * 0.2 * A);
      o['m.sz'] = (base['m.sz'] || 1) * (1 - st * 0.14 * A + cq * 0.2 * A);
      hop = st * st * 0.16 * A;
      o['m.py'] = hop;
      o['m.rz'] = hipSway * 0.1;
      o['m.ry'] = torsoTwist * 0.2;
    } else if (name === 'Zombie') {
      // stiff arms-forward shuffle
      const sh = Math.sin(w1);
      o['m.rx'] = 0.1 + kneeDip * 0.03;
      o['m.rz'] = sh * 0.04;
      o['m.px'] = sh * 0.09 * A;
      o['m.ry'] = sh * 0.05;
      if (headOk) { o['h.rx'] = 0.12 + Math.sin(w1 - 0.5) * 0.05; o['h.rz'] = sh * 0.06; o['h.ry'] = 0; }
      // arms stay stretched forward, stiff, small bob only
      const stiff = 0.55;
      if (role === 1) { addArm(0, (-1.5 - (o['a0.rx'] || 0)) * stiff, 0, 0.55); }
      else { for (let i = 0; i < arms; i++) { o['a' + i + '.rx'] = (o['a' + i + '.rx'] || 0) * 0.6 - 1.45 * 0.4 + Math.sin(w2) * 0.04; } }
      if (role !== 1 && arms) { o['a0.rz'] = (o['a0.rz'] || 0) * 0.5 - 0.08; o['a1.rz'] = (o['a1.rz'] || 0) * 0.5 + 0.08; }
      if (legs === 2) { o['l0.rx'] = sh * 0.22 - 0.05; o['l1.rx'] = -sh * 0.22 - 0.05; o['l0.rz'] = -0.04; o['l1.rz'] = 0.04; }
      o['m.py'] = basePy - kneeDip * 0.025;
    } else if (name === 'Zombie Pigman') {
      // side-step stomp
      const side = Math.sin(w1) * P.dir;                  // left ... right every 2 beats
      const stompL = Math.pow(Math.max(0, Math.sin(w2)), 3), stompR = Math.pow(Math.max(0, -Math.sin(w2)), 3);
      o['m.px'] = side * 0.17 * A;
      o['m.rz'] = -side * 0.1;
      o['m.py'] = basePy - (stompL + stompR) * 0.07 * A;
      o['m.ry'] = side * 0.1;
      if (headOk) { o['h.rz'] = -side * 0.12; }
      if (legs === 2) {
        o['l0.rz'] = -0.08 - Math.max(0, side) * 0.3; o['l1.rz'] = 0.08 + Math.max(0, -side) * 0.3;
        o['l0.rx'] = -stompL * 0.35; o['l1.rx'] = -stompR * 0.35;
      }
      if (role !== 3) { addArm(0, 0, 0, -Math.max(0, side) * 0.3); addArm(1, 0, 0, Math.max(0, -side) * 0.3); }
    } else if (name === 'Herobrine') {
      // confident strut with head tilts
      const strut = Math.sin(w1) * P.dir;
      o['m.rx'] = -0.06 + kneeDip * 0.04;
      o['m.ry'] = strut * 0.26;
      o['m.rz'] = strut * 0.05;
      o['m.px'] = strut * 0.07 * A;
      o['m.py'] = basePy - Math.pow(kneeDip, 0.8) * 0.05;
      if (headOk) {
        const tilt = Math.sin(w1 * 0.5 + v1 * 3);
        o['h.rz'] = Math.sign(tilt) * Math.pow(Math.abs(tilt), 0.6) * 0.3;
        o['h.ry'] = -strut * 0.2; o['h.rx'] = -0.06;
      }
      if (legs === 2) { o['l0.rx'] = strut * 0.2 - kneeDip * 0.1; o['l1.rx'] = -strut * 0.2 - kneeDip * 0.1; }
      if (role === 1) addArm(0, 0, 0, -0.2 + strut * 0.2);
    }

    // personal style variation: small extra lean / twist unique to each player
    o['m.rz'] += (v1 - 0.5) * 0.06;
    o['m.ry'] += (v2 - 0.5) * 0.1;
    if (headOk) o['h.rz'] += (P.v3 - 0.5) * 0.08;

    /* ---------- occasional flourishes (deterministic per player + song time) ---------- */
    const F = flourishAt(P, beatRaw, role);
    let spin = 0;
    if (F.kind >= 0) {
      const e = F.env;
      if (F.kind === 0) {            // spin: full turn, applied after smoothing (see drivePose)
        spin = TAU * smooth01(F.prog) * P.dir;
      } else if (F.kind === 1) {     // jump (small hop, lands back)
        if (!isGhast) hop += Math.sin(Math.PI * F.prog) * 0.32;
        else o['m.py'] += e * 0.25;
        if (legs === 2) { o['l0.rx'] -= e * 0.5; o['l1.rx'] -= e * 0.5; }
        if (isSlime) { o['m.sy'] = (o['m.sy'] || base['m.sy'] || 1) * (1 + e * 0.2); }
      } else if (F.kind === 2) {     // guitar raise
        o['m.rx'] -= e * 0.18;
        addArm(0, -e * 0.9, 0, -e * 0.3); addArm(1, -e * 0.9, 0, e * 0.3);
        if (headOk) o['h.rx'] -= e * 0.2;
      } else if (F.kind === 3) {     // drum fill pose: arms up high, fast alternating
        const fill = Math.sin(beatRaw * TAU * 3);
        setArm(0, -2.3 - fill * 0.35 * e, 0.1, -0.3);
        setArm(1, -2.3 + fill * 0.35 * e, -0.1, 0.3);
        o['m.rx'] -= e * 0.1;
        if (headOk) o['h.rx'] -= e * 0.15;
        for (let i = 0; i < tent; i++) o['t' + i + '.rx'] -= e * 0.6;
      } else if (F.kind === 4) {     // mic point: free arm points out to the crowd
        setArm(0, -1.55 * e + (o['a0.rx'] || 0) * (1 - e), (o['a0.ry'] || 0) * (1 - e), -0.1);
        o['m.ry'] += e * 0.15 * P.dir;
        if (headOk) o['h.ry'] += e * 0.2 * P.dir;
      }
    }
    if (hop > 0 && !isGhast) o['m.py'] = Math.max(o['m.py'], 0) + hop;
    if (!isGhast && o['m.py'] < -0.2) o['m.py'] = -0.2;
    o.__spin = spin;
    o.__fl = F.kind >= 0 ? F.name : '';
    return o;
  }

  // Drives one character: active = currently in a band. Returns false when fully blended out.
  function drivePose(key, mesh, role, el, active, songN, pid) {
    const tn = now();
    let S = poseSm.get(key);
    if (S && S.mesh !== mesh) { poseSm.delete(key); S = null; }
    if (!S) {
      if (!active) return false;
      S = { mesh, role, cur: readPose(mesh), w: 0, tw: 0, last: tn, active: true, el, props: 0, songN: songN || DEFAULT_SONG, pid: pid || key };
      S.rest = readPose(mesh); // v58: pose before the band started (channels the game never resets)
      poseSm.set(key, S);
    }
    let dt = (tn - S.last) / 1000; S.last = tn;
    if (!(dt > 0)) dt = 0;
    dt = Math.min(dt, 0.1);
    if (active) { S.role = role; S.el = el; if (songN) S.songN = songN; }
    else S.el += dt; // keep the motion going while blending out
    S.active = active;
    // blend weight with eased in/out
    S.tw = Math.max(0, Math.min(1, S.tw + (active ? dt / BLEND_IN : -dt / BLEND_OUT)));
    S.w = smooth01(S.tw);
    const base = readPose(mesh); // what the game's own animation set this frame
    // v58: the game's walk/idle animation only rewrites arm/leg rotation.x (and ghast tentacle x),
    // so for the other channels "base" is whatever the band wrote last frame and the pose never
    // blended back (Wither kept one arm out to the side). Blend those back to the pre-band pose.
    if (!active && S.rest) {
      for (const n in S.rest) {
        if (/^(a\d+|l\d+)\.rx$/.test(n) || /^t\d+\.rx$/.test(n)) continue;
        base[n] = S.rest[n];
      }
    }
    const tgt = targetPose(mesh, S.role, Math.max(0, S.el), base, S.songN, S.pid);
    S.fl = tgt.__fl || '';
    const k = 1 - Math.exp(-LERP_RATE * dt);
    const chans = poseChannels(mesh);
    for (const [n, obj, ax] of chans) {
      if (!(n in S.cur)) S.cur[n] = base[n];
      const tv = (n in tgt) ? tgt[n] : base[n];
      const isPos = n.endsWith('.py') || n.endsWith('.px') || n.includes('.s');
      S.cur[n] = isPos ? S.cur[n] + (tv - S.cur[n]) * k : lerpAngle(S.cur[n], tv, k);
      const goal = base[n] + (S.cur[n] - base[n]) * S.w;
      obj[ax] = isPos ? goal : lerpAngle(base[n], S.cur[n], S.w);
    }
    if (tgt.__spin) mesh.rotation.y += tgt.__spin * S.w; // spin flourish (full turn, not angle-lerped)
    const bpm = songBpm(S.songN || DEFAULT_SONG);
    updateProps(key, mesh, S.role, Math.max(0, S.el) * (bpm / 60), S.w);
    if (!active && S.tw <= 0) {
      // fully back to the normal animation
      if (S.rest) {
        for (const [n, obj, ax] of chans) {
          if (/^(a\d+|l\d+)\.rx$/.test(n) || /^t\d+\.rx$/.test(n)) continue;
          if (n in S.rest) obj[ax] = S.rest[n];
        }
      }
      poseSm.delete(key);
      removePropsFor(key);
      return false;
    }
    return true;
  }

  function updateProps(key, mesh, role, beat, grow) {
    let pr = B.props.get(key);
    if (pr && (pr.role !== role || pr.mesh !== mesh)) { removePropsFor(key); pr = null; }
    if (!pr) {
      pr = { role, mesh, group: new THREE.Group(), extra: [] };
      const hi = M.headInfo ? M.headInfo(mesh) : { y: 1.7, front: 0.25 };
      if (role === 1) {
        const mic = makeMic();
        mic.position.set(0.1, hi.y - 0.28, hi.front + 0.2);
        mic.rotation.x = 0.5;
        mesh.add(mic); pr.extra.push(mic);
      } else if (role === 2) {
        const gt = makeGuitar();
        gt.position.set(0.05, 1.02, 0.36);
        gt.rotation.z = 0.35;
        mesh.add(gt); pr.extra.push(gt);
      } else if (role === 3) {
        const kit = makeDrumKit();
        pr.group.add(kit);
        for (const ax of [-0.3, 0.3]) { const s = makeDrumstick(); pr.extra.push(s); mesh.add(s); s.userData.stick = ax; }
      } else {
        const kb = makeKeyboard();
        kb.position.set(0, 0.86, 0);
        pr.group.add(kb);
      }
      B.props.set(key, pr);
    }
    const g = Math.max(0.001, smooth01(grow == null ? 1 : grow));
    for (const e of pr.extra) e.scale.setScalar(g);
    pr.group.scale.setScalar(g);
    if (role === 3 || role === 4) {
      // floor props follow the character root, placed in front
      const root = mesh.parent;
      if (root && pr.group.parent !== root) root.add(pr.group);
      pr.group.position.set(mesh.position.x, 0, mesh.position.z + (role === 3 ? 1.05 : 0.72));
      pr.group.rotation.y = mesh.rotation.y;
      if (role === 3) {
        const h1 = 0.5 + 0.5 * Math.sin(beat * Math.PI * 2), h2 = 0.5 - 0.5 * Math.sin(beat * Math.PI * 2);
        for (const s of pr.extra) {
          const left = s.userData.stick < 0;
          s.position.set(s.userData.stick, 0.95 - (left ? h2 : h1) * 0.05, 0.42);
          s.rotation.x = 1.1 + (left ? h2 : h1) * 0.5;
        }
      }
    }
  }

  /* ======================= notes ======================= */
  const NOTE_COLORS = ['#ffd35a', '#ff7ad9', '#7ad9ff', '#9dff7a'];
  function updateNotes(dt) {
    const bands = [];
    if (B.me) bands.push({ leader: B.me.leader, session: B.me.session });
    remotes().forEach((r, id) => { if (r.bd && r.br === 1 && r.bd === id && !bands.some(b => b.leader === r.bd && b.session === r.bs)) bands.push({ leader: r.bd, session: r.bs }); });
    const want = Math.min(bands.length * 5, 20);
    while (B.notes.length < want) {
      const i = B.notes.length;
      const sp = makeNoteSprite(i % 3 === 0 ? '♫' : '♪', NOTE_COLORS[i % NOTE_COLORS.length]);
      scene.add(sp);
      B.notes.push({ sp, t: Math.random() * 2, band: 0, slot: 0 });
    }
    while (B.notes.length > want) { const n = B.notes.pop(); scene.remove(n.sp); }
    if (!want) return;
    B.notes.forEach((n, i) => {
      const bi = Math.floor(i / 5);
      const b = bands[bi];
      n.t += dt;
      if (n.t > 2.2) { n.t = 0; n.slot = Math.random(); }
      let cx = null, cy = 0, cz = 0, f = 0, count = 1;
      if (b.leader === myId() && B.me) { cx = playerRoot.position.x; cy = playerRoot.position.y; cz = playerRoot.position.z; f = G.facing; }
      else { const r = remotes().get(b.leader); if (r && r.hasPos) { cx = r.root.position.x; cy = r.root.position.y; cz = r.root.position.z; f = r.root.rotation.y; } }
      if (cx === null) { n.sp.visible = false; return; }
      count = Math.max(1, membersOf(b.leader, b.session).length);
      const rx = Math.cos(f), rz = -Math.sin(f);
      const spread = (n.slot - 0.5) * (1.2 + count * 1.1);
      const k = n.t / 2.2;
      n.sp.visible = G.state === 'playing';
      n.sp.position.set(cx + rx * spread + Math.sin(n.t * 3 + i) * 0.2, cy + 2.5 + k * 1.6, cz + rz * spread);
      n.sp.material.opacity = k < 0.15 ? k / 0.15 : (1 - k);
      const s = 0.45 + 0.15 * Math.sin(n.t * 5);
      n.sp.scale.set(s, s, 1);
    });
  }

  /* ======================= render hook: poses win over other animations ======================= */
  function applyAllPoses() {
    if (G.state !== 'playing' && G.state !== 'paused') return;
    const pm = M.playerMesh && M.playerMesh();
    const curSong = mySong();
    if (B.me && pm) drivePose('me', pm, B.me.role, Math.max(0, bandElapsed(B.me)), true, curSong, myId());
    else if (poseSm.has('me')) { const S = poseSm.get('me'); drivePose('me', S.mesh, S.role, S.el, false, S.songN); }
    else if (B.props.has('me')) removePropsFor('me');
    remotes().forEach((r, id) => {
      const key = 'r:' + id;
      if (r.bd && r.br && r.mesh && sameArena(r) && leaderAlive(r.bd, r.bs)) {
        let el;
        if (B.me && B.me.leader === r.bd && B.me.session === r.bs) el = bandElapsed(B.me);
        else { const L = B.leaders.get(r.bd); el = L ? L.be + (now() - L.at) / 1000 : 0; }
        if (r.bd === id && typeof r.bandBe === 'number') el = r.bandBe + (now() - (r.bandAt || now())) / 1000;
        const L = B.leaders.get(r.bd);
        const rSong = (L && okSong(L.song)) ? L.song : curSong;
        drivePose(key, r.mesh, r.br, Math.max(0, el), true, rSong, id);
        r._bandPosed = true;
      } else if (poseSm.has(key)) {
        const S = poseSm.get(key);
        if (!r.mesh || S.mesh !== r.mesh) { poseSm.delete(key); removePropsFor(key); r._bandPosed = false; return; }
        if (!drivePose(key, S.mesh, S.role, S.el, false)) r._bandPosed = false;
      } else if (B.props.has(key)) { removePropsFor(key); r._bandPosed = false; }
    });
    for (const key of [...B.props.keys()]) {
      if (key.startsWith('r:') && !remotes().has(key.slice(2))) { removePropsFor(key); poseSm.delete(key); }
    }
    for (const key of [...poseSm.keys()]) {
      if (key.startsWith('r:') && !remotes().has(key.slice(2))) poseSm.delete(key);
    }
  }


  if (renderer) {
    const prevRender = renderer.render;
    let inside = false;
    renderer.render = function (sc, cam, ...args) {
      if (sc !== scene || inside) return prevRender.call(this, sc, cam, ...args);
      inside = true;
      const prevBefore = scene.onBeforeRender;
      const hook = function (...a) {
        if (prevBefore) prevBefore.apply(this, a);
        try { applyAllPoses(); } catch (e) { if (!B.err) { B.err = String(e && e.stack || e); console.warn('band', e); } }
      };
      scene.onBeforeRender = hook;
      try { return prevRender.call(this, sc, cam, ...args); }
      finally { inside = false; if (scene.onBeforeRender === hook) scene.onBeforeRender = prevBefore; }
    };
  }

  /* ======================= main tick ======================= */
  let last = now();
  let menuTries = 0;
  function tick() {
    requestAnimationFrame(tick);
    const t0 = now();
    let dt = (t0 - last) / 1000; last = t0;
    if (!(dt > 0)) dt = 0.016;
    dt = Math.min(dt, 0.1);
    try {
      if (!document.getElementById('bandMenuTitle') && menuTries < 600) { menuTries++; addMenu(); }
      const playing = G.state === 'playing';
      const isTouch = !document.getElementById('touch')?.classList.contains('hidden');
      document.body.classList.toggle('band-touch', isTouch);

      // remote bookkeeping: leader ended -> members stop; leader gone -> stop
      if (B.me && !B.me.isLeader) {
        const lr = remotes().get(B.me.leader);
        if (!inRoom()) stopMe('left room');
        else if (!lr) { if (now() > B.me.graceUntil + 1500) stopMe('leader gone'); }
        else if (now() > B.me.graceUntil && !(lr.bd === B.me.leader && lr.bs === B.me.session)) stopMe('leader stopped');
      }
      if (B.me && !playing && G.state !== 'paused') stopMe('not playing', true);
      if (B.me && window.__mspLift && window.__mspLift.carry) {
        const c = window.__mspLift.carry;
        if (c.carrier === myId() || c.target === myId()) stopMe('lift', true);
      }
      if (B.me && window.__mspAfk && window.__mspAfk.active) stopMe('afk', true);

      // teleporting to another arena leaves the band (only this player; a leader leaving ends it for its members)
      if (B.me && B.me.arena && myArena() && myArena() !== B.me.arena) stopMe('arena');
      if (B.me && !B.me.isLeader) {
        const lr2 = remotes().get(B.me.leader);
        if (lr2 && !sameArena(lr2)) stopMe('leader other arena');
      }
      // starting a normal emote ends my band dance
      if (B.me && window.__mspEmotes && window.__mspEmotes.state && window.__mspEmotes.state.active) stopMe('emote', true);

      // Keep band player's feet planted on the ground/platform (never float!)
      if (B.me && playing && !G.flying && G.vy <= 0.05) {
        const fy = floorYAt(G.x, G.z, G.y);
        if (Math.abs(G.y - fy) < 1.2 && G.y > fy + 0.02) {
          G.y = fy; G.vy = 0; G.onGround = true;
        }
      }
      // STOP button (includes compact role/count pill so #bandRole never clutters player heads/nametags)
      const showStop = !!(B.me && playing);
      if (showStop !== B.stopShown) { B.stopShown = showStop; stopBtn.style.display = showStop ? 'flex' : 'none'; }
      // 🎵 song button: only the band leader can switch songs
      const showSong = !!(showStop && B.me.isLeader);
      if (showSong !== B.songBtnShown) { B.songBtnShown = showSong; songBtn.style.display = showSong ? 'flex' : 'none'; }
      if (showSong) {
        const lbl = '🎵<small>' + songName(mySong()) + '</small>';
        if (songBtn.innerHTML !== lbl) songBtn.innerHTML = lbl;
        // place it right next to STOP
        const sr = stopBtn.getBoundingClientRect();
        // left of STOP: the right side has the camera / TP buttons, below is the role label
        songBtn.style.top = Math.round(sr.top) + 'px';
        songBtn.style.transform = 'none';
        songBtn.style.left = Math.round(sr.left - 8 - songBtn.offsetWidth) + 'px';
        songBtn.style.height = Math.round(sr.height) + 'px';
      }
      if (B.pickOpen && !(B.me && B.me.isLeader)) closeSongPick();
      if (showStop) {
        const cnt = B.me.max > 1 ? ' ' + membersOf(B.me.leader, B.me.session).length + '/' + B.me.max : '';
        const sLbl = '⏹ STOP<small>' + ROLE_ICO[B.me.role] + cnt + '</small>';
        if (stopBtn.innerHTML !== sLbl) stopBtn.innerHTML = sLbl;
      }
      if (roleTag.style.display !== 'none') roleTag.style.display = 'none';

      // Join button
      const tg = playing ? findJoinTarget() : null;
      B.joinTarget = tg;
      if (tg) {
        const r = tg.remote;
        const hi = r.mesh && M.headInfo ? M.headInfo(r.mesh) : { top: 2 };
        const s = project(new THREE.Vector3(r.root.position.x, r.root.position.y + hi.top + 1.25, r.root.position.z));
        if (s.behind) joinBtn.style.display = 'none';
        else {
          joinBtn.style.display = 'flex';
          joinBtn.style.left = Math.round(s.x) + 'px';
          joinBtn.style.top = Math.round(s.y) + 'px';
          joinBtn.style.transform = 'translate(-50%,-100%)';
          const lbl = '<span>🎸</span>Join ' + tg.count + '/' + tg.max;
          if (joinBtn.innerHTML !== lbl) joinBtn.innerHTML = lbl;
        }
      } else if (joinBtn.style.display !== 'none') joinBtn.style.display = 'none';

      updateNotes(dt);
      updateMusic();
    } catch (e) {
      if (!B.err) { B.err = String(e && e.stack || e); console.warn('band tick', e); }
    }
  }
  requestAnimationFrame(tick);

  B.debug = {
    me: () => B.me && { leader: B.me.leader, role: B.me.role, max: B.me.max, session: B.me.session, isLeader: B.me.isLeader, elapsed: bandElapsed(B.me) },
    bands: () => activeBands().map(b => ({ key: b.key, roles: [...b.roles].sort(), elapsed: b.elapsed, max: b.max })),
    props: () => [...B.props.entries()].map(([k, p]) => k + ':' + (p.group.userData.kind || '') + ':' + p.role),
    remotes: () => [...remotes().entries()].map(([id, r]) => ({ id, bd: r.bd, br: r.br, bk: r.bk, bs: r.bs, x: r2(r.root.position.x), z: r2(r.root.position.z) })),
    audio: () => ({ song: B.playingSong || 0, name: B.playingSong ? songName(B.playingSong) : '', src: B.songAudio ? (B.songAudio.currentSrc || B.songAudio.src) : '', paused: B.songAudio ? B.songAudio.paused : true, loop: B.songAudio ? B.songAudio.loop : null, time: B.songAudio ? r2(B.songAudio.currentTime) : 0, bgHeld: bg.held,
      bgFilePaused: !(M.AudioSys && M.AudioSys.fileAudio) || M.AudioSys.fileAudio.paused, bgTrack: M.AudioSys && M.AudioSys.track }),
    song: () => B.me ? (B.me.isLeader ? B.me.song : ((B.leaders.get(B.me.leader) || {}).song || B.me.song)) : 0,
    pickSong: (n) => chooseSong(n),
    openPicker: () => openSongPick(),
    joinTarget: () => B.joinTarget && { leader: B.joinTarget.leader, count: B.joinTarget.count },
    join: () => B.joinTarget && requestJoin(B.joinTarget),
    err: () => B.err
  };
  B.SONGS = SONGS;
  B.poseSm = poseSm;
  B.personality = personality;
  B.targetPose = targetPose;
}
