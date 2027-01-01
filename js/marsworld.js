// BIG MARS WORLD for Monster School Infinite Parkour
// Vast open Mars desert (canon: Platabush STRANDED ON MARS, Anisa's frames m01..m57):
// flat orange desert to the horizon, blocky voxel mountains, a tall two-peak volcano,
// jagged rock spires, scattered rocks, darker patches & red-pink square spots,
// yellow blocky-cloud sky with a big bright sun, and the episode props:
// wooden sun loungers with fan umbrellas, Mars rover on a rock, white lever box,
// pale-yellow base pads, beige dome habitat. Also: lounger "Lie down" and the
// cartoon pop-out "shock eyes" for every character.
import * as THREE from '../vendor/three.module.js';

export const MARS_HALF = 240;     // playable desert: -240..240 (was -60..60)
export const MARS_LIMIT = 236;
const OUTER = 560;                // visual desert continuing past the playable edge into the fog

// Throw-mountain (boss hurls Wither/Herobrine here) stays at (-38, 14); its shape matches
// the landing platforms in marsboss.js (tops 4.5 / 8.0 / 10.55).
const MTN_X = -38, MTN_Z = 14;

function lambert(hex, extra) { return new THREE.MeshLambertMaterial(Object.assign({ color: hex }, extra || {})); }

// ---------- box batching: many boxes -> 1 InstancedMesh (few draw calls on phones) ----------
class BoxBatch {
  constructor() { this.items = []; }
  add(x, y, z, sx, sy, sz, color, rx = 0, ry = 0, rz = 0) { this.items.push([x, y, z, sx, sy, sz, color, rx, ry, rz]); return this; }
  build(material, parent, castShadow = false) {
    if (!this.items.length) return null;
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, this.items.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
    this.items.forEach((it, i) => {
      e.set(it[7], it[8], it[9]); q.setFromEuler(e);
      p.set(it[0], it[1], it[2]); s.set(it[3], it[4], it[5]);
      m.compose(p, q, s);
      im.setMatrixAt(i, m);
      im.setColorAt(i, c.setHex(it[6]));
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = castShadow;
    im.frustumCulled = false;
    parent.add(im);
    return im;
  }
}

// deterministic RNG so the world looks the same every time
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export function createMarsWorld(M, Coop, ctx, marsBunker, marsBoss) {
  const { scene, camera, G, W } = M;
  const st = { group: null, solids: [], walls: [], loungers: [], builtLoungers: [], fires: [], sky: null, sun: null, clouds: null, active: false };
  const rest = { lounger: null, btn: null };
  const shock = { t: 0, dur: 1.6, group: null, owner: null, btn: null, lastPhase: 'idle', lastHits: 0, lastHp: 100, lastGetup: false };

  function solid(x, top, z, sx, h, sz) {
    const p = { x, y: top, z, sx, sy: h, sz, type: 'solid', marsWorld: true };
    W.platforms.push(p);
    return p;
  }

  // keep-out zones around existing gameplay spots
  function reserved(x, z, pad = 0) {
    const spots = [
      [0, 3.5, 9], [-9, -14.5, 12], [14.5, -1.5, 9], [14.5, -13, 10], [-16, 14, 13 + pad], [MTN_X, MTN_Z, 14],
      [27, 8.5, 13], [40, -30, 9], [9, 9, 6], [-62, -34, 16]
    ];
    return spots.some(([sx, sz, r]) => Math.hypot(x - sx, z - sz) < r + pad);
  }

  /* ====================================================================== */
  /* TERRAIN                                                                  */
  /* ====================================================================== */
  function buildTerrain(g) {
    const R = rng(20261229);
    // Outer desert (visual only) — continues to the foggy horizon
    // v55: the outer desert plane used to cover the bunker hatch opening (orange floor between the
    // grey walkways). Cut the hatch rectangle out of it so the entrance stays open and visible.
    const outerShape = new THREE.Shape();
    outerShape.moveTo(-OUTER, -OUTER); outerShape.lineTo(OUTER, -OUTER);
    outerShape.lineTo(OUTER, OUTER); outerShape.lineTo(-OUTER, OUTER); outerShape.closePath();
    {
      // hatch opening (matches js/arenas.js cutout): X 12.9..16.1, Z -3.7..0.7; shape-Y = -world-Z
      const hx1 = 12.9, hx2 = 16.1, sy1 = -0.7, sy2 = 3.7;
      const hole = new THREE.Path();
      hole.moveTo(hx1, sy1); hole.lineTo(hx1, sy2); hole.lineTo(hx2, sy2); hole.lineTo(hx2, sy1); hole.closePath();
      outerShape.holes.push(hole);
    }
    const outer = new THREE.Mesh(new THREE.ShapeGeometry(outerShape), lambert(0xbf5524));
    outer.name = 'marsOuterDesert';
    outer.rotation.x = -Math.PI / 2;
    outer.position.y = -0.03;
    g.add(outer);

    const flat = new BoxBatch();   // flat decals on the ground
    const rocks = new BoxBatch();  // scattered rocks
    const cols = [0x8a3412, 0x9c3d16, 0xa8441a, 0x7a2e10];
    // darker patches
    for (let i = 0; i < 260; i++) {
      const x = (R() * 2 - 1) * (OUTER - 20), z = (R() * 2 - 1) * (OUTER - 20);
      if (Math.abs(x - 14.5) < 4 && Math.abs(z + 1.5) < 5) continue;
      const s = 2 + R() * 7;
      flat.add(x, 0.012, z, s, 0.02, s * (0.5 + R() * 0.8), cols[Math.floor(R() * cols.length)], 0, R() * 1.5);
    }
    // red-pink square spots (as in the frames)
    for (let i = 0; i < 90; i++) {
      const x = (R() * 2 - 1) * (MARS_HALF + 120), z = (R() * 2 - 1) * (MARS_HALF + 120);
      if (Math.abs(x - 14.5) < 4 && Math.abs(z + 1.5) < 5) continue;
      const s = 1.6 + R() * 2.2;
      flat.add(x, 0.016, z, s, 0.02, s, R() < 0.5 ? 0xc9554a : 0xd0605a, 0, (R() - 0.5) * 0.4);
    }
    // tiny pebbles everywhere
    for (let i = 0; i < 420; i++) {
      const x = (R() * 2 - 1) * (OUTER - 10), z = (R() * 2 - 1) * (OUTER - 10);
      if (reserved(x, z)) continue;
      const s = 0.25 + R() * 0.5;
      rocks.add(x, s * 0.25, z, s, s * 0.6, s * (0.7 + R() * 0.6), R() < 0.5 ? 0x8e3714 : 0xa3441b, 0, R() * 3);
    }
    // medium & big rocks (big ones are solid)
    for (let i = 0; i < 150; i++) {
      const x = (R() * 2 - 1) * (MARS_HALF + 200), z = (R() * 2 - 1) * (MARS_HALF + 200);
      if (reserved(x, z, 2)) continue;
      const big = R() < 0.35;
      const s = big ? 2.2 + R() * 2.6 : 1.0 + R() * 1.0;
      const h = big ? 1.3 + R() * 1.8 : 0.6 + R() * 0.5;
      const d = s * (0.7 + R() * 0.5);
      rocks.add(x, h / 2 - 0.05, z, s, h, d, R() < 0.5 ? 0x8a3412 : 0x9e3d18, 0, R() * 3);
      if (big && R() < 0.7) rocks.add(x + s * 0.2, h + h * 0.2, z - d * 0.1, s * 0.55, h * 0.5, d * 0.55, 0x7a2e10, 0, R() * 3);
      if (Math.abs(x) < MARS_LIMIT && Math.abs(z) < MARS_LIMIT) {
        st.solids.push({ x, z, hx: s / 2, hz: d / 2, top: h - 0.05 });
        if (big) solid(x, h - 0.05, z, s * 0.9, h, d * 0.9);
      }
    }
    flat.build(lambert(0xffffff), g);
    rocks.build(lambert(0xffffff), g);
  }

  /* ====================================================================== */
  /* MOUNTAINS, VOLCANO, SPIRES                                               */
  /* ====================================================================== */
  // Stepped voxel mountain: square terraces. steps: [{half, h}] from bottom.
  function steppedMountain(batch, x, z, steps, cols, jitter = 0) {
    let y = 0;
    steps.forEach((s, i) => {
      const jx = jitter ? Math.sin(i * 2.3 + x) * jitter : 0, jz = jitter ? Math.cos(i * 1.7 + z) * jitter : 0;
      batch.add(x + jx, y + s.h / 2, z + jz, s.half * 2, s.h, s.half * 2 * (s.dz || 1), cols[i % cols.length], 0, s.ry || 0);
      y += s.h;
    });
    return y;
  }

  function buildMountains(g) {
    const b = new BoxBatch();
    const C = [0x9e3d18, 0x8a3412, 0xa8441a, 0x7e3012];

    // 1) THROW MOUNTAIN (-38, 14): same terraces as before (tops 4.5, 8.0, 10.5) + voxel details
    b.add(MTN_X, 2.25, MTN_Z, 16, 4.5, 12.8, 0x9e3d18);
    b.add(MTN_X, 6.25, MTN_Z, 10.88, 3.5, 8.96, 0x8a3412);
    b.add(MTN_X, 9.25, MTN_Z, 6.4, 2.5, 5.44, 0x9e3d18);
    // rocky chunks on the sides so it looks like a blocky voxel mountain, climbable side steps
    [[-9.5, -3, 3.2, 3.0], [-9.0, 4.5, 3.6, 2.2], [9.2, -4, 3.0, 3.4], [8.6, 4.2, 3.4, 2.6], [0, -7.6, 4.0, 2.4], [-3, 7.4, 3.2, 2.0]].forEach(([dx, dz, w, h], i) => {
      b.add(MTN_X + dx, h / 2, MTN_Z + dz, w, h, w * 0.9, C[i % C.length], 0, i * 0.4);
    });
    // steps: from ground at z = MTN_Z + 12 going toward the mountain, each 1.5 high
    const stepsDef = [
      { z: MTN_Z + 11.0, top: 1.5, w: 5 },
      { z: MTN_Z + 9.2,  top: 3.0, w: 5 },
      { z: MTN_Z + 7.6,  top: 4.5, w: 5 },
      { z: MTN_Z + 6.0,  top: 6.2, w: 4.4 },
      { z: MTN_Z + 4.6,  top: 8.0, w: 4.0 },
      { z: MTN_Z + 3.0,  top: 9.3, w: 3.6 },
      { z: MTN_Z + 1.6,  top: 10.5, w: 3.2 }
    ];
    stepsDef.forEach((s, i) => {
      b.add(MTN_X + 0.0, s.top / 2, s.z, s.w, s.top, 1.9, i % 2 ? 0x8f3a15 : 0xa3421a);
      solid(MTN_X, s.top, s.z, s.w, s.top, 1.9);
    });

    // 2) VOLCANO: tall two-peak mountain far to the north-east (frames m04, m36, m40, m44, m57)
    const VX = 150, VZ = -175;
    const vSteps = [];
    let half = 46;
    for (let i = 0; i < 11; i++) { vSteps.push({ half, h: 5.2 - i * 0.15, dz: 0.85 }); half *= 0.84; }
    const vTop = steppedMountain(b, VX, VZ, vSteps, [0xa8441a, 0x9a3a16, 0x8a3412, 0xb04a1e], 1.2);
    // second, smaller peak beside it
    let h2 = 24;
    const p2 = [];
    for (let i = 0; i < 7; i++) { p2.push({ half: h2, h: 4.6, dz: 0.9 }); h2 *= 0.8; }
    steppedMountain(b, VX + 44, VZ + 14, p2, [0x9a3a16, 0xa8441a, 0x7e3012], 1.0);
    // crater rim blocks on top + glowing lava mouth
    b.add(VX, vTop + 0.8, VZ - 3, 9, 1.8, 3, 0x6e270e);
    b.add(VX, vTop + 0.8, VZ + 3, 9, 1.8, 3, 0x6e270e);
    const lava = new THREE.Mesh(new THREE.BoxGeometry(7, 0.6, 4), new THREE.MeshBasicMaterial({ color: 0xffb020 }));
    lava.position.set(VX, vTop + 0.3, VZ); g.add(lava);
    // climbable spiral steps around the volcano (front side)
    for (let i = 0; i < 14; i++) {
      const top = 2.2 * (i + 1);
      const a = Math.PI * 0.5 + i * 0.42;
      const rr = Math.max(8, 50 - i * 3.0);
      const sx = VX + Math.cos(a) * rr, sz = VZ + Math.sin(a) * rr * 0.85;
      b.add(sx, top / 2, sz, 6, top, 6, i % 2 ? 0x8f3a15 : 0xa3421a);
      solid(sx, top, sz, 6, top, 6);
    }

    // 3) Other big blocky mountains around the horizon
    const mts = [
      [-170, -150, 34, 9, 5.0], [190, 120, 30, 8, 4.6], [-200, 120, 38, 10, 4.8], [60, -215, 26, 7, 4.4],
      [-60, 215, 32, 8, 4.6], [225, -40, 28, 8, 4.5], [-230, -30, 30, 9, 4.6], [120, 210, 24, 7, 4.2],
      [-330, -260, 60, 10, 6.5], [340, -300, 70, 11, 7], [380, 220, 55, 9, 6.5], [-380, 300, 65, 10, 6.8], [0, -380, 60, 9, 6.5], [20, 400, 70, 10, 7]
    ];
    mts.forEach(([x, z, w, n, sh], k) => {
      const steps = [];
      let hh = w / 2;
      for (let i = 0; i < n; i++) { steps.push({ half: hh, h: sh * (1 - i * 0.03), dz: 0.75 + ((k + i) % 3) * 0.1 }); hh *= 0.83; }
      const top = steppedMountain(b, x, z, steps, k % 2 ? C : [0xa8441a, 0x8a3412, 0x9e3d18], 0.8);
      // reachable: mountains inside the play area get stairs
      if (Math.abs(x) < MARS_HALF - 20 && Math.abs(z) < MARS_HALF - 20) {
        const nS = Math.floor(top / 2.0);
        for (let i = 0; i < nS; i++) {
          const t = 2.0 * (i + 1);
          const sz = z + (w / 2) + 3 - i * ((w / 2) / nS) * 0.9;
          b.add(x, t / 2, sz, 5, t, 4, i % 2 ? 0x8f3a15 : 0xa3421a);
          solid(x, t, sz, 5, t, 4);
        }
        // terrace tops walkable
        let y = 0, hcur = w / 2;
        steps.forEach((s) => { y += s.h; solid(x, y, z, s.half * 2, s.h, s.half * 2 * (s.dz || 1)); hcur = s.half; });
      }
    });

    // 4) Tall jagged voxel rock spires (frames m44, m57 foreground)
    const spires = [[-95, 70], [80, 95], [-120, -60], [110, 30], [-40, -120], [150, 70], [-170, 20], [30, 160], [95, -80], [-80, 160]];
    spires.forEach(([x, z], k) => {
      if (reserved(x, z, 4)) return;
      const n = 5 + (k % 4);
      let y = 0;
      for (let i = 0; i < n; i++) {
        const w = 5.5 - i * (3.6 / n) + ((i * 7 + k) % 3) * 0.4;
        const h = 3.2 + ((i + k) % 3) * 0.8;
        b.add(x + Math.sin(i * 1.9 + k) * 0.7, y + h / 2, z + Math.cos(i * 1.3 + k) * 0.7, w, h, w * 0.85, C[(i + k) % C.length], 0, i * 0.35);
        y += h;
      }
      // jagged tip
      b.add(x + 0.6, y + 1.6, z, 1.6, 3.4, 1.6, 0x7e3012, 0.1, 0.5, 0.12);
      st.solids.push({ x, z, hx: 2.8, hz: 2.5, top: 3 });
      solid(x, 3.2, z, 5.2, 3.2, 4.6);
    });
    b.build(lambert(0xffffff), g);
  }

  /* ====================================================================== */
  /* SKY: yellow blocky clouds + big bright sun                               */
  /* ====================================================================== */
  function buildSky(g) {
    const sky = new THREE.Group();
    sky.name = 'marsBigSky';
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(560, 24, 12),
      new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { top: { value: new THREE.Color(0xffd23a) }, mid: { value: new THREE.Color(0xffc23a) }, hor: { value: new THREE.Color(0xf2a04a) }, night: { value: 0 } },
        vertexShader: 'varying float vH; void main(){ vH = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 hor; uniform float night; varying float vH; void main(){ float h = clamp(vH, 0.0, 1.0); vec3 c = mix(hor, mid, smoothstep(0.0, 0.22, h)); c = mix(c, top, smoothstep(0.2, 0.8, h)); c = mix(c, vec3(0.16,0.08,0.06), night); gl_FragColor = vec4(c, 1.0); }'
      })
    );
    dome.renderOrder = -10;
    sky.add(dome);
    // big bright sun low over the horizon (frames m08, m12, m52)
    const sun = new THREE.Mesh(new THREE.CircleGeometry(46, 28), new THREE.MeshBasicMaterial({ color: 0xfff7d0, fog: false, depthWrite: false }));
    sun.position.set(-120, 70, -520);
    sun.lookAt(0, 40, 0);
    sun.renderOrder = -9;
    sky.add(sun);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(80, 28), new THREE.MeshBasicMaterial({ color: 0xfff1a8, fog: false, depthWrite: false, transparent: true, opacity: 0.35 }));
    glow.position.copy(sun.position).multiplyScalar(0.995);
    glow.lookAt(0, 40, 0);
    glow.renderOrder = -9;
    sky.add(glow);
    st.sun = sun;
    // blocky yellow clouds: clusters of flat boxes on a dome shell
    const cb = new BoxBatch();
    const R = rng(777);
    for (let i = 0; i < 70; i++) {
      const a = R() * Math.PI * 2;
      const el = 0.12 + R() * 0.75;
      const rr = 470;
      const cx = Math.cos(a) * Math.cos(el) * rr, cz = Math.sin(a) * Math.cos(el) * rr, cy = Math.sin(el) * rr * 0.55 + 20;
      const n = 3 + Math.floor(R() * 4);
      for (let k = 0; k < n; k++) {
        const w = 18 + R() * 30, d = 10 + R() * 16;
        cb.add(cx + (k - n / 2) * 16 + R() * 6, cy + (R() - 0.5) * 5, cz + (R() - 0.5) * 10, w, 3.2, d, R() < 0.5 ? 0xffe27a : 0xfff0a0, 0, -a);
      }
    }
    const clouds = cb.build(new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), sky);
    if (clouds) clouds.renderOrder = -8;
    g.add(sky);
    st.sky = sky;
  }

  /* ====================================================================== */
  /* PROPS                                                                    */
  /* ====================================================================== */
  // grey stone pillow lying at the head end of a lounger (lounger local space)
  const PILLOW_LZ = -0.72;
  function makeStonePillow() {
    const pg = new THREE.Group();
    const stone = lambert(0x9a9a96);
    const stoneDark = lambert(0x7d7d7a);
    const pil = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.17, 0.58), stone);
    pil.position.set(0, 0.665, PILLOW_LZ); pg.add(pil);
    const seam = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.03, 0.06), stoneDark);
    seam.position.set(0, 0.665, PILLOW_LZ); pg.add(seam);
    return pg;
  }

  // Build one lounger + its upright fan umbrella (+ optional stone pillow) as a single group.
  // Used by the Mars Bot / Wither "Build a lounger" command. Local space: foot +Z, head/backrest -Z.
  function makeLoungerUnit() {
    const grp = new THREE.Group();
    const wood = lambert(0xb5763a);
    const woodDark = lambert(0x8a5526);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 2.6), wood);
    seat.position.set(0, 0.5, 0.25); grp.add(seat);
    for (const sx of [-0.55, 0, 0.55]) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 2.5), woodDark);
      slat.position.set(sx, 0.59, 0.25); grp.add(slat);
    }
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 1.5), wood);
    back.position.set(0, 0.95, -1.45); back.rotation.x = -0.62; grp.add(back);
    for (const [lx, lz] of [[-0.62, 1.3], [0.62, 1.3], [-0.62, -0.9], [0.62, -0.9]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.14), woodDark);
      leg.position.set(lx, 0.23, lz); grp.add(leg);
    }
    grp.add(makeStonePillow());
    // upright fan umbrella behind the head end, slightly to the right
    const b = new BoxBatch();
    const ux = 1.55, uz = -1.9;
    b.add(ux, 1.45, uz, 0.16, 2.9, 0.16, 0x6b4a2a);
    const fanCols = [0x8a5a2e, 0xa8743c, 0x744a26];
    const FR = 1.7, NF = 9;
    for (let k = 0; k < NF; k++) {
      const a = (k + 0.5) * (Math.PI / NF);
      const seg = (Math.PI * FR / NF) * 1.08;
      b.add(ux + Math.cos(a) * FR * 0.5, 2.9 + Math.sin(a) * FR * 0.5, uz, FR, seg, 0.12, fanCols[k % 3], 0, 0, a);
    }
    b.add(ux, 2.9, uz + 0.08, FR * 2 + 0.1, 0.14, 0.16, 0x5a3a1e);
    b.build(lambert(0xffffff), grp);
    const sh = new THREE.Mesh(new THREE.CircleGeometry(1.8, 18), new THREE.MeshBasicMaterial({ color: 0x8e3a14, transparent: true, opacity: 0.5 }));
    sh.rotation.x = -Math.PI / 2; sh.position.set(ux * 0.6, 0.02, -0.2); grp.add(sh);
    return grp;
  }

  const MAX_BUILT_LOUNGERS = 8;
  function removeBuiltLounger(rec) {
    if (rec.group.parent) rec.group.parent.remove(rec.group);
    if (rec.plat) { const i = W.platforms.indexOf(rec.plat); if (i >= 0) W.platforms.splice(i, 1); }
    if (rec.wall) rec.wall.off = true;
    const j = st.loungers.indexOf(rec.lounger); if (j >= 0) st.loungers.splice(j, 1);
    const k = st.builtLoungers.indexOf(rec); if (k >= 0) st.builtLoungers.splice(k, 1);
    if (rest.lounger === rec.lounger) endLie();
  }
  // Place a built lounger; foot end toward `ry` facing. Returns the record.
  function addBuiltLounger(x, z, ry, animate = 0.6) {
    if (!st.group) return null;
    while (st.builtLoungers.length >= MAX_BUILT_LOUNGERS) removeBuiltLounger(st.builtLoungers[0]);
    const grp = makeLoungerUnit();
    grp.position.set(x, 0, z);
    grp.rotation.y = ry;
    if (animate > 0) { grp.scale.setScalar(0.05); grp.userData.grow = { t: 0, dur: animate }; }
    st.group.add(grp);
    const cz = 0.1;
    const lx = x + Math.sin(ry) * cz, lz = z + Math.cos(ry) * cz;
    const lounger = { x: lx, z: lz, ry, top: 0.58, sx: x, sz: z, built: true };
    st.loungers.push(lounger);
    const plat = solid(x + Math.sin(ry) * 0.25, 0.58, z + Math.cos(ry) * 0.25, 1.5, 0.2, 2.6);
    plat.ry = ry;
    const w = wall(x + Math.sin(ry) * 0.05, z + Math.cos(ry) * 0.05, 0.8, 1.75, 1.25, ry);
    const rec = { group: grp, lounger, plat, wall: w };
    st.builtLoungers.push(rec);
    return rec;
  }
  function updateGrow(dt) {
    for (const rec of st.builtLoungers) {
      const gr = rec.group.userData.grow;
      if (!gr) continue;
      gr.t += dt;
      const k = Math.min(1, gr.t / gr.dur);
      const e = 1 + 0.25 * Math.sin(k * Math.PI) ; // small pop
      rec.group.scale.setScalar(Math.max(0.05, k * e > 1 ? 1 : k * e));
      if (k >= 1) { rec.group.scale.setScalar(1); rec.group.userData.grow = null; }
    }
  }


  /* ====================================================================== */
  /* CAMPFIRE (v55): stone ring, crossed logs, flickering flames, glow, sparks */
  /* ====================================================================== */
  let flameTex = null;
  function getFlameTex() {
    if (flameTex) return flameTex;
    const c = document.createElement('canvas'); c.width = 64; c.height = 96;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(32, 70, 4, 32, 60, 44);
    grd.addColorStop(0, 'rgba(255,255,210,1)');
    grd.addColorStop(0.35, 'rgba(255,200,60,0.95)');
    grd.addColorStop(0.7, 'rgba(255,110,20,0.7)');
    grd.addColorStop(1, 'rgba(220,50,10,0)');
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(32, 2);
    g.bezierCurveTo(50, 30, 60, 52, 54, 74);
    g.bezierCurveTo(48, 92, 16, 92, 10, 74);
    g.bezierCurveTo(4, 52, 16, 34, 32, 2);
    g.fill();
    flameTex = new THREE.CanvasTexture(c);
    return flameTex;
  }
  function addCampfire(x, z, animate = 0.5) {
    if (!st.group) return null;
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    const stoneCols = [0x7a746c, 0x8d867c, 0x6a645d, 0x9a928a];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const stn = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2 + (i % 3) * 0.03, 0), lambert(stoneCols[i % 4]));
      stn.position.set(Math.cos(a) * 0.78, 0.14, Math.sin(a) * 0.78);
      stn.rotation.set(i * 0.7, i * 1.3, i * 0.4);
      stn.scale.set(1.2, 0.8, 1);
      grp.add(stn);
    }
    // ash bed
    const ash = new THREE.Mesh(new THREE.CircleGeometry(0.62, 14), new THREE.MeshBasicMaterial({ color: 0x3a2a22 }));
    ash.rotation.x = -Math.PI / 2; ash.position.y = 0.015; grp.add(ash);
    // crossed logs
    const logMat = lambert(0x6b4226), logEnd = lambert(0xa8743c);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI + 0.3;
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 1.25, 6), logMat);
      log.rotation.z = Math.PI / 2 - 0.28;
      log.rotation.y = a;
      log.position.set(Math.cos(a) * 0.12, 0.2 + (i % 2) * 0.1, Math.sin(a) * 0.12);
      grp.add(log);
    }
    // flames: a few crossed planes with additive blending
    const flames = [];
    const flameMat = () => new THREE.MeshBasicMaterial({ map: getFlameTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.05), flameMat());
      f.rotation.y = (i / 4) * Math.PI;
      f.position.y = 0.72;
      grp.add(f); flames.push(f);
    }
    const core = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.62), flameMat());
    core.position.y = 0.55; grp.add(core); flames.push(core);
    // glow
    const light = new THREE.PointLight(0xff9a3a, 1.4, 7, 1.6);
    light.position.set(0, 0.9, 0); grp.add(light);
    // sparks + smoke (one Points object)
    const N = 18;
    const pos = new Float32Array(N * 3);
    const parts = [];
    for (let i = 0; i < N; i++) { parts.push({ life: Math.random() * 1.6, max: 1.2 + Math.random() * 0.8, vx: (Math.random() - 0.5) * 0.3, vz: (Math.random() - 0.5) * 0.3, smoke: i % 3 === 0 }); }
    const pgeo = new THREE.BufferGeometry();
    pgeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(pgeo, new THREE.PointsMaterial({ color: 0xffb347, size: 0.11, transparent: true, opacity: 0.9, depthWrite: false }));
    pts.frustumCulled = false;
    grp.add(pts);
    if (animate > 0) { grp.scale.setScalar(0.05); grp.userData.grow = { t: 0, dur: animate }; }
    st.group.add(grp);
    const w = wall(x, z, 0.85, 0.85, 0.6);
    const rec = { group: grp, flames, core, light, pts, parts, pos, wall: w, t: Math.random() * 10, crackle: 0, x, z };
    st.fires.push(rec);
    return rec;
  }
  function removeCampfire(rec) {
    if (!rec) return;
    if (rec.group.parent) rec.group.parent.remove(rec.group);
    if (rec.wall) rec.wall.off = true;
    const i = st.fires.indexOf(rec); if (i >= 0) st.fires.splice(i, 1);
  }
  function updateFires(dt) {
    updateGrow(dt);
    for (const rec of st.builtLoungers) {
      const gr = rec.group.userData.grow;
      if (!gr) continue;
    }
    for (const f of st.fires) {
      const gr = f.group.userData.grow;
      if (gr) {
        gr.t += dt;
        const k = Math.min(1, gr.t / gr.dur);
        f.group.scale.setScalar(Math.max(0.05, k));
        if (k >= 1) { f.group.scale.setScalar(1); f.group.userData.grow = null; }
      }
      f.t += dt;
      const t = f.t;
      f.flames.forEach((fl, i) => {
        const fl1 = 0.85 + 0.18 * Math.sin(t * 11 + i * 1.7) + 0.08 * Math.sin(t * 23 + i);
        fl.scale.set(0.9 + 0.12 * Math.sin(t * 9 + i), fl1, 1);
        fl.rotation.z = 0.08 * Math.sin(t * 7 + i * 2);
        if (i === f.flames.length - 1) fl.rotation.y = t * 1.5;
      });
      f.light.intensity = 1.25 + 0.35 * Math.sin(t * 13) + 0.15 * Math.sin(t * 29);
      // particles
      const N = f.parts.length;
      for (let i = 0; i < N; i++) {
        const q = f.parts[i];
        q.life += dt;
        if (q.life > q.max) { q.life = 0; q.max = 1.2 + Math.random() * 0.8; }
        const k = q.life / q.max;
        f.pos[i * 3] = Math.sin(i * 2.3 + t * 2) * 0.12 * k + q.vx * q.life;
        f.pos[i * 3 + 1] = 0.5 + k * (q.smoke ? 2.6 : 1.8);
        f.pos[i * 3 + 2] = Math.cos(i * 1.7 + t * 1.6) * 0.12 * k + q.vz * q.life;
      }
      f.pts.geometry.attributes.position.needsUpdate = true;
      // crackle
      f.crackle -= dt;
      if (f.crackle <= 0) {
        f.crackle = 0.25 + Math.random() * 0.6;
        const d = Math.hypot(G.x - f.x, G.z - f.z);
        if (d < 9 && G.y > -1 && M.AudioSys && M.AudioSys.sfx) { try { M.AudioSys.sfx('fire'); } catch (e) {} }
      }
    }
  }

  function buildLoungers(g) {
    // Row of wooden sun loungers with fan-shaped umbrellas (frame m33), south-east of the bunker hatch
    const wood = lambert(0xb5763a);
    const woodDark = lambert(0x8a5526);
    const batch = new BoxBatch();
    const spots = [
      { x: 21.5, z: 9.5, ry: 0.15 },
      { x: 25.5, z: 10.2, ry: -0.1 },
      { x: 29.6, z: 9.6, ry: 0.2 },
      { x: 33.4, z: 10.4, ry: -0.15 }
    ];
    spots.forEach((s, i) => {
      const grp = new THREE.Group();
      grp.position.set(s.x, 0, s.z);
      grp.rotation.y = s.ry;
      // lounger lies along Z: foot at +Z, raised backrest at -Z
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 2.6), wood);
      seat.position.set(0, 0.5, 0.25); grp.add(seat);
      for (const sx of [-0.55, 0, 0.55]) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 2.5), woodDark);
        slat.position.set(sx, 0.59, 0.25); grp.add(slat);
      }
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 1.5), wood);
      back.position.set(0, 0.95, -1.45); back.rotation.x = -0.62; grp.add(back);
      for (const [lx, lz] of [[-0.62, 1.3], [0.62, 1.3], [-0.62, -0.9], [0.62, -0.9]]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.14), woodDark);
        leg.position.set(lx, 0.23, lz); grp.add(leg);
      }
      // v55: stone pillow on the head end (in front of the raised backrest, -Z)
      grp.add(makeStonePillow());
      g.add(grp);
      solid(s.x, 0.58, s.z + 0.25, 1.5, 0.2, 2.6);
      st.loungers.push({ x: s.x, z: s.z + 0.1, ry: s.ry, top: 0.58, sx: s.x, sz: s.z });

      // fan umbrella: pole + half-disc of slats (frames: brown/tan fan)
      const ux = s.x + (i % 2 ? 1.9 : -1.9), uz = s.z - 1.6;
      batch.add(ux, 1.45, uz, 0.16, 2.9, 0.16, 0x6b4a2a);
      const fanCols = [0x8a5a2e, 0xa8743c, 0x744a26];
      // upright fan (half disc) standing behind the lounger, facing +Z like frame m33
      const FR = 1.9, NF = 9;
      for (let k = 0; k < NF; k++) {
        const a = (k + 0.5) * (Math.PI / NF);           // 0..PI
        const seg = (Math.PI * FR / NF) * 1.08;
        // slat long axis is X; rotate around Z by (a - PI/2) so it points radially outward
        // v55: rotate by a (not a - PI/2) so each slat points radially outward -> upright fan above the pole
        batch.add(ux + Math.cos(a) * FR * 0.5, 2.9 + Math.sin(a) * FR * 0.5, uz, FR, seg, 0.12, fanCols[k % 3], 0, 0, a);
      }
      batch.add(ux, 2.9, uz + 0.08, FR * 2 + 0.1, 0.14, 0.16, 0x5a3a1e);

    });
    // round dark shadows under umbrellas (frame m33)
    spots.forEach((s, i) => {
      const ux = s.x + (i % 2 ? 1.9 : -1.9);
      const sh = new THREE.Mesh(new THREE.CircleGeometry(1.9, 18), new THREE.MeshBasicMaterial({ color: 0x8e3a14, transparent: true, opacity: 0.55 }));
      sh.rotation.x = -Math.PI / 2; sh.position.set(ux, 0.02, s.z - 1.2); g.add(sh);
    });
    batch.build(lambert(0xffffff), g);
  }

  function buildRover(g) {
    // Mars rover standing on a flat rock (frames m03, m32, m46)
    const RX = 40, RZ = -30;
    const rock = new BoxBatch();
    rock.add(RX, 0.55, RZ, 6.4, 1.1, 5.2, 0xa04a1e, 0, 0.2);
    rock.add(RX + 0.4, 1.25, RZ - 0.3, 4.6, 0.4, 3.8, 0x8e3e18, 0, -0.1);
    rock.build(lambert(0xffffff), g);
    solid(RX, 1.45, RZ, 4.4, 1.45, 3.6);
    st.solids.push({ x: RX, z: RZ, hx: 3.2, hz: 2.6, top: 1.1 });

    const rover = new THREE.Group();
    rover.position.set(RX + 0.2, 1.45, RZ - 0.2);
    rover.rotation.y = -0.6;
    const white = lambert(0xe8e4dc), grey = lambert(0xb8b4ac), dark = lambert(0x3a3a3e), gold = lambert(0xc9a24a);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.7, 2.4), white); body.position.y = 0.95; rover.add(body);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 2.2), gold); top.position.y = 1.36; rover.add(top);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 0.7), grey); deck.position.set(0, 1.55, -0.6); rover.add(deck);
    // mast with camera head
    const mast = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.3, 0.16), grey); mast.position.set(0.45, 2.0, 0.85); rover.add(mast);
    const headM = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.34, 0.36), white); headM.position.set(0.45, 2.75, 0.85); rover.add(headM);
    for (const ex of [0.32, 0.58]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.04), dark); eye.position.set(ex, 2.77, 1.04); rover.add(eye);
    }
    // robot arm at the front
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 1.1), grey); arm.position.set(-0.5, 0.7, 1.6); arm.rotation.x = 0.4; rover.add(arm);
    // 6 wheels on rocker legs
    for (const sx of [-1.05, 1.05]) {
      for (const wz of [-0.95, 0, 0.95]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.34, 12), dark);
        wheel.rotation.z = Math.PI / 2; wheel.position.set(sx, 0.36, wz); rover.add(wheel);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.36, 8), grey);
        hub.rotation.z = Math.PI / 2; hub.position.set(sx, 0.36, wz); rover.add(hub);
      }
      const legA = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 2.0), grey); legA.position.set(sx * 0.86, 0.78, 0); rover.add(legA);
      const legB = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), grey); legB.position.set(sx * 0.8, 0.8, 0); rover.add(legB);
    }
    g.add(rover);
    st.rover = rover;
  }

  function buildBaseProps(g) {
    const b = new BoxBatch();
    // small white box with a lever (frames m33, m34, m52) west of the hatch
    const LX = 8.6, LZ = 8.8;
    b.add(LX, 0.55, LZ, 1.3, 1.1, 1.1, 0xe9e6df);
    b.add(LX, 1.12, LZ, 1.36, 0.08, 1.16, 0xc9c5bc);
    b.add(LX + 0.1, 1.45, LZ, 0.1, 0.7, 0.1, 0x555a60, 0, 0, -0.5);
    b.add(LX + 0.28, 1.78, LZ, 0.22, 0.22, 0.22, 0xd8302a);
    solid(LX, 1.16, LZ, 1.3, 1.16, 1.1);
    // pale-yellow flat panels (base / landing pad pieces)
    [[5.6, 6.2, 0.2], [6.4, 11.6, -0.3], [3.2, 9.4, 0.1], [24.5, -7.5, 0.0], [-2, 12, 0.4]].forEach(([x, z, ry]) => {
      b.add(x, 0.06, z, 3.2, 0.12, 2.2, 0xefe3a8, 0, ry);
    });
    // beige dome habitat with an open doorway (frames m05, m13, m14, m45, m49)
    const DX = -62, DZ = -34;
    const domeMat = lambert(0xd8c9a0);
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 22, 24, 1, false, 0, Math.PI), domeMat);
    dome.rotation.z = Math.PI / 2; dome.rotation.y = Math.PI / 2;
    dome.position.set(DX, 0, DZ);
    g.add(dome);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
    cap.scale.set(1, 1, 1); cap.position.set(DX - 11, 0, DZ); cap.rotation.z = Math.PI / 2;
    g.add(cap);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(6.08, 0.18, 6, 24, Math.PI), lambert(0xb9aa84));
      ring.rotation.y = Math.PI / 2; ring.position.set(DX - 8 + i * 0.7, 0, DZ); g.add(ring);
    }
    // doorway on the +X end
    b.add(DX + 11.05, 2.0, DZ, 0.2, 4.0, 3.4, 0x3a3026);
    b.add(DX + 11.2, 4.1, DZ, 0.3, 0.3, 4.0, 0x8d8268);
    for (const s of [-1, 1]) b.add(DX + 11.2, 2.0, DZ + s * 1.9, 0.3, 4.2, 0.3, 0x8d8268);
    // crates by the dome
    b.add(DX + 13.5, 0.5, DZ - 4.2, 1.0, 1.0, 1.0, 0xb5763a);
    b.add(DX + 14.6, 0.45, DZ - 3.6, 0.9, 0.9, 0.9, 0xa0662e);
    b.build(lambert(0xffffff), g);
    // dome collision: block walking through its walls (simple box), doorway side open
    st.solids.push({ x: DX - 1, z: DZ, hx: 10.5, hz: 6.0, top: 6 });
  }


  /* ====================================================================== */
  /* SIDE COLLIDERS (v55): players can't walk through Mars structures.        */
  /* walls: { x, z, hx, hz, ry, y0, y1, hole } in world space; ry rotates the  */
  /* box; hole = optional doorway gap in local coords { lx, lz, hx, hz }.      */
  /* ====================================================================== */
  function wall(x, z, hx, hz, y1, ry = 0, y0 = -0.5, hole = null) {
    const w = { x, z, hx, hz, ry, y0, y1, hole };
    st.walls.push(w);
    return w;
  }
  function buildStructureWalls() {
    // sun loungers (low, but solid)
    for (const l of st.loungers) {
      if (l.built) continue;
      wall(l.sx, l.sz + 0.05, 0.8, 1.75, 1.25, l.ry);
    }
    // fan umbrella poles
    const spots = [[21.5, 9.5, 0], [25.5, 10.2, 1], [29.6, 9.6, 0], [33.4, 10.4, 1]];
    spots.forEach(([x, z, odd]) => wall(x + (odd ? 1.9 : -1.9), z - 1.6, 0.16, 0.16, 2.9));
    // Mars rover on its rock (40, -30)
    wall(40, -30, 3.3, 2.7, 1.45);
    // white lever box (8.6, 8.8)
    wall(8.6, 8.8, 0.68, 0.58, 1.16);
    // beige dome habitat (-62, -34): long axis along X, doorway on the +X end stays open
    wall(-63, -34, 10.6, 6.1, 6, 0, -0.5, { lx: 8.6, lz: 0, hx: 2.4, hz: 1.55 });
    // Mars rock-monster pile (-16, 14) + the slabs heaped around it
    wall(-16, 14, 3.6, 3.4, 3.0);
    // throw mountain (-38, 14): block the big base, leave the south stairs climbable
    wall(MTN_X, MTN_Z, 8.0, 6.4, 10.5, 0, -0.5, { lx: 0, lz: 6.2, hx: 2.9, hz: 7.2, minY: 0.7 });
    // satellite dish beside the bunker hatch
    wall(14.5 + 1.6 + 1.35, -1.5 - 2.2 + 0.45, 0.5, 0.5, 2.2);
    // launch pad under the rescue rocket is low: keep it walkable (rocket hull handled in arenas.js)
  }
  function resolveWalls() {
    if (G.y < -1.0) return; // underground bunker / shaft has its own walls
    const R = 0.34;
    for (const w of st.walls) {
      if (w.off) continue;
      if (G.y >= w.y1 - 0.05 || G.y + 1.5 <= w.y0) continue;
      const dx = G.x - w.x, dz = G.z - w.z;
      const c = Math.cos(w.ry), s = Math.sin(w.ry);
      // world -> local (inverse of rotation.y)
      let lx = dx * c - dz * s;
      let lz = dx * s + dz * c;
      const ox = w.hx + R - Math.abs(lx), oz = w.hz + R - Math.abs(lz);
      if (ox <= 0 || oz <= 0) continue;
      if (w.hole) {
        const h = w.hole;
        if (Math.abs(lx - h.lx) < h.hx + R && Math.abs(lz - h.lz) < h.hz + R && (h.minY == null || G.y >= h.minY)) continue;
      }
      if (ox < oz) lx += (lx >= 0 ? ox : -ox);
      else lz += (lz >= 0 ? oz : -oz);
      // local -> world
      G.x = w.x + lx * c + lz * s;
      G.z = w.z - lx * s + lz * c;
    }
  }

  /* ====================================================================== */
  /* BUILD / UPDATE                                                           */
  /* ====================================================================== */
  function build(g) {
    st.group = g;
    st.solids = [];
    st.walls = [];
    st.loungers = [];
    st.builtLoungers = [];
    st.fires = [];
    st.active = true;
    buildTerrain(g);
    buildMountains(g);
    buildSky(g);
    buildLoungers(g);
    buildRover(g);
    buildBaseProps(g);
    buildStructureWalls();
    ensureButtons();
    rest.lounger = null;
  }

  function unmount() {
    st.active = false;
    endLie();
    // v56: SHOCK works everywhere, so leaving Mars no longer hides the button or cancels the eyes
    if (rest.btn) rest.btn.classList.add('hidden');
  }

  function update(dt) {
    installHook();
    if (!st.active || ctx.current !== 'mars') return;
    // Sky follows the camera
    if (st.sky) st.sky.position.copy(camera.position);
    // Fog: bunker sets near 42 / far 130 every frame; open up the view on the surface
    const bk = marsBunker && marsBunker.st;
    const sheltered = bk && (bk.inside || bk.inShaft);
    const storm = bk && bk.stormOn && !sheltered;
    if (scene.fog && !sheltered && !storm && G.y > -1.2) {
      scene.fog.near = 170;
      scene.fog.far = 540;
    }
    // Boundaries
    if (G.x > MARS_LIMIT) G.x = MARS_LIMIT;
    if (G.x < -MARS_LIMIT) G.x = -MARS_LIMIT;
    if (G.z > MARS_LIMIT) G.z = MARS_LIMIT;
    if (G.z < -MARS_LIMIT) G.z = -MARS_LIMIT;
    // Big rock / prop side collision (only when not standing on top)
    if (G.y > -1.0) {
      for (const s of st.solids) {
        const dx = G.x - s.x, dz = G.z - s.z;
        const ox = s.hx + 0.34 - Math.abs(dx), oz = s.hz + 0.34 - Math.abs(dz);
        if (ox > 0 && oz > 0 && G.y < s.top - 0.4) {
          if (ox < oz) G.x += (dx >= 0 ? ox : -ox);
          else G.z += (dz >= 0 ? oz : -oz);
        }
      }
    }
    resolveWalls();
    updateLie();
    updateShock(dt);
    updateFires(dt);
  }

  /* ====================================================================== */
  /* LIE DOWN ON LOUNGERS                                                     */
  /* ====================================================================== */
  function ensureButtons() {
    if (!rest.btn) {
      const b = document.createElement('button');
      b.id = 'marsLieBtn';
      b.className = 'hidden';
      b.style.cssText = 'position:fixed;z-index:27;left:50%;bottom:calc(env(safe-area-inset-bottom) + 150px);transform:translateX(-50%);padding:9px 16px;border-radius:14px;border:3px solid #fff3;background:#c8702a;color:#fff;font:900 16px system-ui,sans-serif;box-shadow:0 4px 0 #7a3d12;';
      b.textContent = '😎 Lie down';
      b.addEventListener('click', (e) => { e.stopPropagation(); if (rest.lounger) endLie(); else startLie(nearestLounger()); });
      b.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); if (rest.lounger) endLie(); else startLie(nearestLounger()); }, { passive: false });
      document.body.appendChild(b);
      rest.btn = b;
    }
    if (!shock.btn) {
      const b = document.createElement('button');
      b.id = 'shockEyesBtn';
      b.style.cssText = 'position:fixed;z-index:27;left:calc(env(safe-area-inset-left) + 12px);top:calc(env(safe-area-inset-top) + 118px);padding:7px 10px;border-radius:12px;border:3px solid #fff4;background:#f4f1e6;color:#222;font:900 14px system-ui,sans-serif;box-shadow:0 3px 0 #999;';
      b.innerHTML = '😳 <span>SHOCK</span>';
      b.title = 'Shock eyes';
      const go = (e) => { e.stopPropagation(); triggerShock(1.6); };
      b.addEventListener('click', go);
      document.body.appendChild(b);
      shock.btn = b;
    }
    shock.btn.classList.toggle('hidden', !(G.state === 'playing'));
  }

  function nearestLounger() {
    let best = null, bd = 2.2;
    for (const l of st.loungers) {
      const d = Math.hypot(G.x - l.x, G.z - l.z);
      if (d < bd && Math.abs(G.y) < 1.6) { bd = d; best = l; }
    }
    return best;
  }

  function startLie(l) {
    if (!l) return;
    rest.lounger = l;
    G.x = l.x; G.z = l.z; G.y = l.top;
    G.vx = 0; G.vz = 0; G.vy = 0;
    // head toward the backrest / stone pillow (-Z in lounger local space).
    // v55: the lying pose tips the head toward local -Z, and local -Z maps to world
    // (-sin ry, -cos ry) when facing = ry. (It used to be ry + PI, which put the head at the foot end.)
    G.facing = l.ry;
    rest.since = performance.now();
  }
  function endLie() {
    if (!rest.lounger) return;
    const l = rest.lounger;
    rest.lounger = null;
    G.z = l.z + Math.cos(l.ry) * 2.2;
    G.x = l.x + Math.sin(l.ry) * 2.2;
    G.y = 0.05;
  }

  function updateLie() {
    ensureButtons();
    if (G.state !== 'playing') { rest.lounger = null; rest.btn.classList.add('hidden'); return; }
    if (rest.lounger) {
      const l = rest.lounger;
      G.x = l.x; G.z = l.z; G.y = l.top; G.vx = 0; G.vz = 0;
      const moving = Math.abs(G.joyX || 0) > 0.35 || Math.abs(G.joyY || 0) > 0.35 || (G.keys && (G.keys.has('KeyW') || G.keys.has('KeyA') || G.keys.has('KeyS') || G.keys.has('KeyD') || G.keys.has('Space')));
      if (moving && performance.now() - rest.since > 450) endLie();
      rest.btn.textContent = '🧍 Stand up';
      rest.btn.classList.remove('hidden');
    } else {
      const n = nearestLounger();
      rest.btn.textContent = '😎 Lie down';
      rest.btn.classList.toggle('hidden', !n);
    }
  }

  /* ====================================================================== */
  /* SHOCK EYES (cartoon pop-out eyes, frame m58) — all characters             */
  /* ====================================================================== */
  function triggerShock(dur = 1.6) {
    shock.t = 0.0001;
    shock.dur = dur;
  }
  function hideShock() {
    if (shock.group) shock.group.visible = false;
    shock.t = 0;
  }

  function buildShockEyes(owner) {
    const grp = new THREE.Group();
    grp.name = 'shockEyes';
    const white = new THREE.MeshBasicMaterial({ color: 0xfbfaf2 });
    const black = new THREE.MeshBasicMaterial({ color: 0x111111 });
    for (const s of [-1, 1]) {
      const eye = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), white);
      eye.add(box);
      const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.06), black);
      pupil.position.set(0, 0, 0.5);
      eye.add(pupil);
      eye.userData.side = s;
      grp.add(eye);
    }
    owner.add(grp);
    return grp;
  }

  function fitShockEyes(pm, grp) {
    const head = pm.userData && pm.userData.parts && pm.userData.parts.head;
    let hx = 0, hy = 1.7, hz = 0, hw = 0.5, hh = 0.5, hd = 0.5;
    if (head) {
      hx = head.position.x; hy = head.position.y; hz = head.position.z;
      hw = head.scale.x || 0.5; hh = head.scale.y || 0.5; hd = head.scale.z || 0.5;
    }
    const name = pm.userData && pm.userData.name;
    // eye size relative to head: big rectangles like the frame
    const ew = hw * 0.46, eh = hh * 0.62, ed = hd * 0.95;
    let eyeY = hy + hh * 0.06;
    if (name === 'Slime') eyeY = hy + hh * 0.08;
    // helmets / accessories in front of the face: push further out
    let front = hz + hd / 2;
    grp.children.forEach((eye, i) => {
      const s = eye.userData.side;
      eye.userData.base = { x: hx + s * hw * 0.25, y: eyeY, z: front, ew, eh, ed };
    });
  }

  function updateShock(dt) {
    const bs = marsBoss && marsBoss.st;
    if (bs) {
      if (bs.phase === 'cutscene' && shock.lastPhase !== 'cutscene') triggerShock(2.4);
      if ((bs.playerHits || 0) > shock.lastHits) triggerShock(1.6);
      if (typeof bs.playerHp === 'number' && bs.playerHp < shock.lastHp - 0.5 && bs.phase !== 'idle') triggerShock(1.6);
      if (bs.phase === 'grabThrow' && shock.lastPhase !== 'grabThrow') triggerShock(2.2);
      if (bs.getupActive && !shock.lastGetup) triggerShock(1.8);
      shock.lastPhase = bs.phase;
      shock.lastHits = bs.playerHits || 0;
      shock.lastHp = typeof bs.playerHp === 'number' ? bs.playerHp : shock.lastHp;
      shock.lastGetup = !!bs.getupActive;
    }
    if (shock.t > 0) {
      shock.t += dt;
      if (shock.t > shock.dur) shock.t = 0;
    }
    // friends' shock eyes: run locally between their packets, stop when their time is up
    if (Coop && Coop.remotes) {
      Coop.remotes.forEach((r) => {
        if (r.shockLeft > 0) {
          r.shockLeft -= dt;
          r.shockT = (r.shockT || 0) + dt;
          if (r.shockLeft <= 0) { r.shockLeft = 0; r.shockT = 0; }
        }
      });
    }
  }

  // Pose applied right before render (game animation runs before this)
  function applyShockPose() {
    const pm = M.playerMesh && M.playerMesh();
    if (!pm || shock.t <= 0 || G.state !== 'playing') {
      if (shock.group) shock.group.visible = false;
      return null;
    }
    if (!shock.group || shock.owner !== pm || shock.group.parent !== pm) {
      if (shock.group && shock.group.parent) shock.group.parent.remove(shock.group);
      shock.group = buildShockEyes(pm);
      shock.owner = pm;
    }
    return poseShockEyes(pm, shock.group, shock.t, shock.dur);
  }

  // Same pop-out eyes on a co-op friend's avatar (state comes from their co-op packets).
  const remoteShock = new Map(); // remote record -> eyes group
  function applyRemoteShockPoses() {
    const restores = [];
    if (!Coop || !Coop.remotes) return restores;
    Coop.remotes.forEach((r) => {
      let grp = remoteShock.get(r);
      const pm = r.mesh;
      const on = pm && r.shockLeft > 0 && r.shockT > 0 && G.state !== 'menu';
      if (!on) { if (grp) grp.visible = false; return; }
      if (!grp || grp.parent !== pm) {
        if (grp && grp.parent) grp.parent.remove(grp);
        grp = buildShockEyes(pm);
        remoteShock.set(r, grp);
      }
      const res = poseShockEyes(pm, grp, r.shockT, r.shockDur || 1.6);
      if (res) restores.push(res);
    });
    if (remoteShock.size > 16) remoteShock.forEach((g, r) => { if (!Coop.remotes.has(r.id)) { if (g.parent) g.parent.remove(g); remoteShock.delete(r); } });
    return restores;
  }

  function poseShockEyes(pm, grp, t, d) {
    fitShockEyes(pm, grp);
    // quick pop-out (0..0.18s), hold, pop-back (last 0.22s)
    let k;
    if (t < 0.18) { const u = t / 0.18; k = 1 + 0.25 * Math.sin(u * Math.PI) ; k *= u; }
    else if (t > d - 0.22) { k = Math.max(0, (d - t) / 0.22); }
    else k = 1 + Math.sin(t * 18) * 0.03;
    grp.visible = k > 0.02 && pm.visible;
    grp.children.forEach((eye) => {
      const b = eye.userData.base;
      eye.scale.set(b.ew * Math.min(1.15, k * 1.05), b.eh * Math.min(1.15, k * 1.05), b.ed);
      // stick forward out of the head
      eye.position.set(b.x, b.y, b.z + b.ed * 0.5 * Math.min(1, k) - b.ed * 0.15);
      eye.children[1].position.z = 0.5 + 0.02;
    });
    // hide normal eye patches while popped out
    const eyes = pm.userData && pm.userData.parts && pm.userData.parts.eyes;
    const saved = [];
    if (eyes && grp.visible) eyes.forEach(e => { saved.push([e, e.visible]); e.visible = false; });
    pm.updateMatrixWorld(true);
    return () => { saved.forEach(([e, v]) => { e.visible = v; }); pm.updateMatrixWorld(true); };
  }

  // Lying pose on lounger, applied before render
  function applyLiePose() {
    if (!rest.lounger || !st.active) return null;
    const pm = M.playerMesh && M.playerMesh();
    if (!pm) return null;
    const parts = pm.userData && pm.userData.parts;
    const saved = { rx: pm.rotation.x, py: pm.position.y, pz: pm.position.z };
    pm.rotation.x = -Math.PI / 2 + 0.12; // lying on the back, slightly reclined
    // body lies along the lounger: shift so it rests on the seat
    pm.position.y += 0.55;
    // v55: facing is now ry (was ry + PI), so the local +Z shift toward the foot end flips sign
    pm.updateMatrixWorld(true);
    return () => { pm.rotation.x = saved.rx; pm.position.y = saved.py; pm.position.z = saved.pz; pm.updateMatrixWorld(true); };
  }

  let hookInstalled = false;
  function installHook() {
    if (hookInstalled) return;
    hookInstalled = true;
    const prevHook = scene.onBeforeRender;
    scene.onBeforeRender = poseHook.bind(null, prevHook);
  }
  function poseHook(prevHook, ...args) {
    if (prevHook) prevHook.apply(this, args);
    const onMars = st.active && ctx.current === 'mars';
    const r1 = onMars ? applyLiePose() : null;
    const r2 = applyShockPose();
    const restores = [r1, r2, ...applyRemoteShockPoses()].filter(Boolean);
    if (restores.length) {
      const prevAfter = scene.onAfterRender;
      scene.onAfterRender = function (...a2) {
        restores.forEach(f => f());
        scene.onAfterRender = prevAfter;
        if (prevAfter) prevAfter.apply(this, a2);
      };
    }
  };
  // v56: SHOCK everywhere — keep the button, the timer and the render hook alive in every world.
  {
    let lastShockTick = performance.now();
    const shockGlobalTick = (now) => {
      requestAnimationFrame(shockGlobalTick);
      let dt = (now - lastShockTick) / 1000; lastShockTick = now;
      if (!(dt > 0)) dt = 0.016;
      dt = Math.min(dt, 0.1);
      try {
        installHook();
        ensureButtons();
        if (shock.btn) shock.btn.classList.toggle('hidden', G.state !== 'playing');
        // on Mars, marsWorld.update() already advances the timer
        if (!(st.active && ctx.current === 'mars')) updateShock(dt);
      } catch (e) { if (!shock.globalErr) { shock.globalErr = String(e); console.warn('shock', e); } }
    };
    requestAnimationFrame(shockGlobalTick);
  }

  return { build, update, unmount, triggerShock, st, rest, shock, MARS_HALF, addBuiltLounger, addCampfire, removeCampfire };
}
