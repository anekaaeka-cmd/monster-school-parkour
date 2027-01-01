// Wither Skeleton IMMORTAL Hack Power (js/immortal.js) — Monster School Infinite Parkour
import * as THREE from '../vendor/three.module.js';

export function initImmortal(M) {
  if (!M || window.__mspImmortal) return window.__mspImmortal;
  const { G } = M;

  const state = {
    active: false,
    remoteOn: new Map(), // peerId -> boolean
    auraMesh: null,
    remoteAuras: new Map(), // peerId -> THREE.Group
    syncT: 0,
    coopWired: false,
  };

  function myChar() {
    const pm = M.playerMesh && M.playerMesh();
    return (pm && pm.userData && pm.userData.name) || '';
  }
  function isWither() { return myChar() === 'Wither Skeleton'; }
  function toast(msg) { try { M.toast && M.toast(msg); } catch (e) {} }
  function sfx(name) { try { M.AudioSys && M.AudioSys.sfx && M.AudioSys.sfx(name); } catch (e) {} }
  function burst(x, y, z, col = 0x39ff5a, n = 16, spd = 6) {
    try { M.spawnBurst && M.spawnBurst(x, y, z, col, n, spd); } catch (e) {}
  }

  // ---- CSS & HUD badge ----
  const css = document.createElement('style');
  css.id = 'msp-immortal-css';
  css.textContent =
    '#mspImmortalBadge{position:fixed;z-index:26;top:calc(env(safe-area-inset-top) + 114px);left:calc(env(safe-area-inset-left) + 10px);' +
    'padding:4px 10px;border-radius:999px;border:2px solid #39ff5a;background:rgba(8,28,14,.88);color:#7dff96;' +
    'font:900 12px system-ui,sans-serif;letter-spacing:.5px;pointer-events:none;box-shadow:0 0 14px rgba(57,255,90,.55);text-shadow:0 0 6px #39ff5a;}' +
    '#mspImmortalBadge.hidden{display:none!important;}' +
    '@media(max-height:460px){#mspImmortalBadge{top:calc(env(safe-area-inset-top) + 86px);font-size:10px;padding:3px 8px;}}';
  document.head.appendChild(css);

  const badge = document.createElement('div');
  badge.id = 'mspImmortalBadge';
  badge.className = 'hidden';
  badge.textContent = '♾ IMMORTAL';
  document.body.appendChild(badge);

  // ---- Build bright green glow aura (Wither's canon #39ff5a hack glow!) ----
  function buildAuraGroup() {
    const g = new THREE.Group();
    g.userData.noSkin = true;

    const shellMat = new THREE.MeshBasicMaterial({
      color: 0x39ff5a,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.55, 0.72), shellMat);
    shell.position.set(0, 1.32, 0);
    shell.userData.noSkin = true;
    g.add(shell);

    const ringGeo = new THREE.RingGeometry(0.58, 0.78, 24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x39ff5a,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringBot = new THREE.Mesh(ringGeo, ringMat);
    ringBot.rotation.x = -Math.PI / 2;
    ringBot.position.set(0, 0.08, 0);
    ringBot.userData.noSkin = true;
    g.add(ringBot);

    const ringMid = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.56, 20), ringMat.clone());
    ringMid.rotation.x = -Math.PI / 2;
    ringMid.position.set(0, 1.25, 0);
    ringMid.userData.noSkin = true;
    g.add(ringMid);

    g.userData.shell = shell;
    g.userData.ringBot = ringBot;
    g.userData.ringMid = ringMid;
    return g;
  }

  function animateAura(g, time) {
    if (!g) return;
    const pulse = 0.5 + 0.5 * Math.sin(time * 5.2);
    if (g.userData.shell) {
      g.userData.shell.material.opacity = 0.18 + pulse * 0.14;
      const sc = 1.0 + pulse * 0.06;
      g.userData.shell.scale.set(sc, 1.0 + pulse * 0.02, sc);
    }
    if (g.userData.ringBot) {
      g.userData.ringBot.rotation.z = time * 2.2;
      g.userData.ringBot.material.opacity = 0.58 + pulse * 0.35;
    }
    if (g.userData.ringMid) {
      g.userData.ringMid.rotation.z = -time * 3.0;
      g.userData.ringMid.position.y = 1.15 + Math.sin(time * 3.4) * 0.35;
    }
  }

  function attachLocalAura() {
    const pm = M.playerMesh && M.playerMesh();
    if (!pm) return;
    if (pm.userData.immortalAura && pm.userData.immortalAura.parent) {
      pm.userData.immortalAura.parent.remove(pm.userData.immortalAura);
    }
    pm.userData.immortalAura = null;
    state.auraMesh = null;
    if (!state.active || !isWither()) return;
    const g = buildAuraGroup();
    pm.add(g);
    pm.userData.immortalAura = g;
    state.auraMesh = g;
  }

  // ---- Inject ♾ IMMORTAL button into Wither's HACK menu (#hackMenu) ----
  let hkBtn = null;
  function ensureHackBtn() {
    const menu = document.getElementById('hackMenu');
    if (!menu) return;
    hkBtn = document.getElementById('hkImmortal');
    if (!hkBtn) {
      hkBtn = document.createElement('button');
      hkBtn.className = 'hack-btn';
      hkBtn.id = 'hkImmortal';
      hkBtn.innerHTML = '♾ IMMORTAL <span class="hk-state">OFF</span>';
      hkBtn.onclick = () => toggle();
      const closeBtn = document.getElementById('hkClose');
      if (closeBtn && closeBtn.parentNode === menu) menu.insertBefore(hkBtn, closeBtn);
      else menu.appendChild(hkBtn);
    }
    refreshBtn();
  }

  function refreshBtn() {
    if (!hkBtn) return;
    const wither = isWither();
    hkBtn.style.display = wither ? '' : 'none';
    hkBtn.classList.toggle('on', state.active && wither);
    const st = hkBtn.querySelector('.hk-state');
    if (st) st.textContent = (state.active && wither) ? 'ON' : 'OFF';
    badge.classList.toggle('hidden', !(state.active && wither && G.state === 'playing'));
  }

  function sendCoop(on) {
    const C = window.Coop;
    if (!C || !C.active || !C.send) return;
    C.send({ t: 'immortal', id: C.id, on: on ? 1 : 0 });
  }

  function setActive(on, silent = false) {
    if (on && !isWither()) {
      if (!silent) toast('♾ Only Wither Skeleton can use IMMORTAL!');
      return false;
    }
    state.active = !!on;
    attachLocalAura();
    refreshBtn();
    sendCoop(state.active);
    if (!silent) {
      sfx(state.active ? 'checkpoint' : 'click');
      burst(G.x, G.y + 1.1, G.z, 0x39ff5a, state.active ? 22 : 10, 6);
      toast(state.active ? '♾ IMMORTAL MODE ON! Bright green hack shield active!' : '♾ IMMORTAL MODE OFF');
    }
    return state.active;
  }

  function toggle() { return setActive(!state.active); }

  function blockWasted(reasonKey) {
    if (!state.active || !isWither()) return false;
    burst(G.x, G.y + 1.0, G.z, 0x39ff5a, 18, 6);
    if (reasonKey === 'fell') {
      try { M.respawnAtCheckpoint && M.respawnAtCheckpoint(true); } catch (e) {}
      toast('♾ IMMORTAL! Saved from the void!');
    } else {
      toast('♾ IMMORTAL! Blocked damage!');
    }
    return true;
  }

  function wireCoop() {
    if (state.coopWired || !window.Coop || !window.Coop.onPacketType) return;
    state.coopWired = true;
    window.Coop.onPacketType('immortal', (pkt) => {
      if (!pkt || pkt.id === window.Coop.id) return;
      state.remoteOn.set(pkt.id, !!pkt.on);
    });
  }

  function update(dt, time) {
    ensureHackBtn();
    wireCoop();

    if (state.active && !isWither()) {
      setActive(false, true);
    }

    if (state.active && isWither()) {
      const pm = M.playerMesh && M.playerMesh();
      if (pm && !pm.userData.immortalAura) attachLocalAura();
      animateAura(state.auraMesh, time);
      state.syncT += dt;
      if (state.syncT >= 3.0) { state.syncT = 0; sendCoop(true); }
    }
    refreshBtn();

    const C = window.Coop;
    if (C && C.remotes && C.remotes.forEach) {
      C.remotes.forEach((r, rid) => {
        const want = !!state.remoteOn.get(rid) && r && r.mesh && r.char === 'Wither Skeleton';
        if (want) {
          if (!r.mesh.userData.immortalAura) {
            const ag = buildAuraGroup();
            r.mesh.add(ag);
            r.mesh.userData.immortalAura = ag;
            state.remoteAuras.set(rid, ag);
          }
          animateAura(r.mesh.userData.immortalAura, time);
        } else if (r && r.mesh && r.mesh.userData.immortalAura) {
          if (r.mesh.userData.immortalAura.parent) r.mesh.userData.immortalAura.parent.remove(r.mesh.userData.immortalAura);
          r.mesh.userData.immortalAura = null;
          state.remoteAuras.delete(rid);
        }
      });
    }
  }

  function onCharacterChanged() {
    setTimeout(() => {
      if (state.active && !isWither()) setActive(false, true);
      else if (state.active) attachLocalAura();
      refreshBtn();
    }, 30);
  }

  setTimeout(ensureHackBtn, 200);

  const api = {
    get active() { return state.active && isWither(); },
    setActive, toggle, blockWasted, update, onCharacterChanged,
    state,
  };
  window.__mspImmortal = api;
  return api;
}
