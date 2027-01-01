import './uilayout.js'; // v58 phone HUD layout fixes
// v56 comfort fixes (loaded by js/crouch.js):
// 1) "Stand up" buttons are hidden while sitting / lying; pressing JUMP (button or jump key) stands you up.
//    A small hint "⬆️ JUMP to stand up" is shown instead.
// 2) Multi-touch: some phones/browsers don't send a "click" for a second finger while the joystick finger
//    is held, so buttons that work on click (EMOTES, SHOCK, AFK, ...) did nothing. For touch we activate the
//    button on pointerup ourselves and swallow the native click if the browser still sends one.
const M = window.__msp;
const G = M.G;

/* ------------------------------------------------------------------ */
/* 1) Jump to stand up                                                 */
/* ------------------------------------------------------------------ */
const style = document.createElement('style');
style.id = 'msp-comfort-style';
style.textContent =
  '#btnVStand{display:none !important;}' +
  '#marsLieBtn.msp-standing,#nySitBtn.msp-standing{display:none !important;}' +
  '#mspStandHint{position:fixed;z-index:27;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 150px);padding:6px 12px;border-radius:12px;background:rgba(20,20,30,.72);border:2px solid rgba(255,255,255,.6);color:#fff;font:900 14px system-ui,sans-serif;pointer-events:none;white-space:nowrap;text-shadow:1px 1px 0 #000;}' +
  '#mspStandHint.hidden{display:none;}';
document.head.appendChild(style);

const hint = document.createElement('div');
hint.id = 'mspStandHint';
hint.className = 'hidden';
hint.textContent = '⬆️ JUMP to stand up';
document.body.appendChild(hint);

function jumpKey() {
  try { const kb = JSON.parse(localStorage.getItem('msp_keybinds') || '{}'); return kb.jump || 'Space'; } catch (e) { return 'Space'; }
}

// Returns the (hidden) stand-up button if the local player is sitting or lying, else null.
function seatedButton() {
  if (G.state !== 'playing') return null;
  const v = document.getElementById('btnVStand');
  if (v) return v;
  const m = document.getElementById('marsLieBtn');
  if (m && !m.classList.contains('hidden') && /stand up/i.test(m.textContent)) return m;
  const n = document.getElementById('nySitBtn');
  if (n && !n.classList.contains('hidden') && /stand up/i.test(n.textContent)) return n;
  return null;
}

function standUpNow() {
  const b = seatedButton();
  if (!b) return false;
  try { b.click(); } catch (e) {}
  return true;
}

function refreshStandUi() {
  const m = document.getElementById('marsLieBtn');
  if (m) m.classList.toggle('msp-standing', /stand up/i.test(m.textContent));
  const n = document.getElementById('nySitBtn');
  if (n) n.classList.toggle('msp-standing', /stand up/i.test(n.textContent));
  const seated = !!seatedButton();
  hint.classList.toggle('hidden', !seated);
}
setInterval(refreshStandUi, 120);

const jumpBtn = document.getElementById('btnJump');
if (jumpBtn) {
  jumpBtn.addEventListener('pointerdown', (e) => {
    if (!seatedButton()) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    standUpNow();
  }, true);
}
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (e.code !== jumpKey() && e.code !== 'Space') return;
  if (!seatedButton()) return;
  e.stopImmediatePropagation();
  standUpNow();
}, true);

/* ------------------------------------------------------------------ */
/* 2) Multi-touch: click-buttons must react while another finger holds  */
/*    the joystick.                                                    */
/* ------------------------------------------------------------------ */
const down = new Map(); // pointerId -> { el, x, y, t }
const synthAt = new WeakMap();

function buttonOf(t) {
  if (!t || !t.closest) return null;
  return t.closest('button, .tbtn, [role="button"], .ar-btn');
}

document.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch') return;
  const b = buttonOf(e.target);
  if (b) synthAt.delete(b);
  if (b) down.set(e.pointerId, { el: b, x: e.clientX, y: e.clientY, t: performance.now() });
}, true);

document.addEventListener('pointercancel', (e) => { down.delete(e.pointerId); }, true);

document.addEventListener('pointerup', (e) => {
  if (e.pointerType !== 'touch') return;
  const d = down.get(e.pointerId);
  down.delete(e.pointerId);
  if (!d) return;
  const b = buttonOf(e.target);
  if (b !== d.el) return;
  if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 18) return;
  if (b.disabled) return;
  // Only needed when another finger is down (joystick). Single taps keep native behaviour.
  if (down.size === 0 && !joystickHeld()) return;
  synthAt.set(b, performance.now());
  try { b.click(); } catch (err) {}
}, true);

function joystickHeld() {
  return G.joyPointerId !== null && G.joyPointerId !== undefined;
}

document.addEventListener('click', (e) => {
  if (!e.isTrusted) return; // our own synthetic click
  const b = buttonOf(e.target);
  if (!b) return;
  const t = synthAt.get(b);
  if (t && performance.now() - t < 700) {
    synthAt.delete(b);
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
  }
}, true);

window.__mspComfort = { seatedButton, standUpNow };
