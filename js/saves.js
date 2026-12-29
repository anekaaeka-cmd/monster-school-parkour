// Persistent save manager for Monster School Infinite Parkour
// Loaded as a classic <script> in <head>, BEFORE the game modules, so migration and
// recovery happen before game.js reads localStorage.
// - Keeps every existing "msp_*" key exactly as it is (v17 published keys included).
// - Migrates very old keys (msp_best -> msp_bestDist).
// - Keeps one save snapshot (msp_save) + a backup copy (msp_save_backup).
// - If a progress key is missing or broken on load, it is restored from the snapshot/backup.
// - Merges progress that only grows (best stage, best distance, owned skins, dino best)
//   so two open tabs never lower each other's records.
// - Autosaves a snapshot after every change, every few seconds, and when the page is hidden.
(function () {
  'use strict';
  if (window.MSPSave) return;
  var LS;
  try { LS = window.localStorage; LS.getItem('msp_probe'); } catch (e) { return; }

  var SCHEMA = 1;
  var SAVE = 'msp_save';
  var BACKUP = 'msp_save_backup';
  var META = { msp_save: 1, msp_save_backup: 1 };

  // JSON-encoded keys written through game.js "store" (published v17 and newer)
  var JSON_KEYS = {
    msp_totalCoins: 'number', msp_bestStage: 'number', msp_bestDist: 'number',
    msp_char: 'string', msp_skinOwned: 'object', msp_skinEquip: 'object', msp_keybinds: 'object',
    msp_muted: 'boolean', msp_volume: 'number', msp_track: 'string', msp_voice: 'boolean',
    msp_victoryCrown: 'boolean', msp_bossWins: 'number', msp_marsWins: 'number', msp_pvpWins: 'number'
  };
  // Progress that only ever goes up
  var MAX_NUM = { msp_bestStage: 1, msp_bestDist: 1, msp_bossWins: 1, msp_marsWins: 1, msp_pvpWins: 1, msp_mars_dino_best_v1: 1 };
  var TRUE_ONLY = { msp_victoryCrown: 1 };

  function raw(k) { try { return LS.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { LS.setItem(k, v); return true; } catch (e) { return false; } }

  function validValue(k, v) {
    if (v === null || v === undefined) return false;
    var t = JSON_KEYS[k];
    if (t) {
      var p;
      try { p = JSON.parse(v); } catch (e) { return false; }
      if (t === 'number') return typeof p === 'number' && isFinite(p);
      if (t === 'object') return p !== null && typeof p === 'object';
      return typeof p === t;
    }
    if (k === 'msp_mars_dino_best_v1') return isFinite(Number(v));
    return typeof v === 'string';
  }

  function readSnap(key) {
    var s = raw(key);
    if (!s) return null;
    try {
      var o = JSON.parse(s);
      if (!o || typeof o !== 'object' || !o.data || typeof o.data !== 'object') return null;
      return o;
    } catch (e) { return null; }
  }

  function allKeys() {
    var out = [];
    try {
      for (var i = 0; i < LS.length; i++) {
        var k = LS.key(i);
        if (k && k.indexOf('msp_') === 0 && !META[k]) out.push(k);
      }
    } catch (e) {}
    return out;
  }

  function collect() {
    var data = {};
    allKeys().forEach(function (k) {
      var v = raw(k);
      if (v !== null && validValue(k, v)) data[k] = v;
    });
    return data;
  }

  function num(v) { var n = Number(typeof v === 'string' && v.charAt(0) === '"' ? JSON.parse(v) : v); return isFinite(n) ? n : 0; }

  function unionOwned(a, b) {
    var A, B;
    try { A = JSON.parse(a); } catch (e) { return b; }
    try { B = JSON.parse(b); } catch (e) { return a; }
    if (!A || typeof A !== 'object' || Array.isArray(A)) return b;
    if (!B || typeof B !== 'object' || Array.isArray(B)) return a;
    var out = {}, ch;
    for (ch in A) out[ch] = Array.isArray(A[ch]) ? A[ch].slice() : A[ch];
    for (ch in B) {
      if (!Array.isArray(B[ch])) { if (!(ch in out)) out[ch] = B[ch]; continue; }
      if (!Array.isArray(out[ch])) out[ch] = [];
      B[ch].forEach(function (id) { if (out[ch].indexOf(id) < 0) out[ch].push(id); });
    }
    return JSON.stringify(out);
  }

  // Merge value "other" into "cur" keeping the best progress. Returns merged value.
  function mergeKeepBest(k, cur, other) {
    if (other === undefined) return cur;
    if (cur === undefined) return other;
    if (MAX_NUM[k]) return num(other) > num(cur) ? other : cur;
    if (TRUE_ONLY[k]) return (cur === 'true' || other === 'true') ? 'true' : cur;
    if (k === 'msp_skinOwned') return unionOwned(cur, other);
    return cur;
  }

  var log = [];

  // ---------- 1. migrate very old keys ----------
  function migrate() {
    var best = raw('msp_best');
    if (best !== null && raw('msp_bestDist') === null && validValue('msp_bestDist', best)) {
      put('msp_bestDist', best); log.push('migrated msp_best -> msp_bestDist');
    }
  }

  // ---------- 2. repair from snapshot / backup ----------
  function repair() {
    var snap = readSnap(SAVE);
    var back = readSnap(BACKUP);
    if (!snap && raw(SAVE)) log.push('snapshot unreadable, using backup');
    var sources = [snap, back].filter(Boolean);
    if (!sources.length) return;
    var keys = {};
    sources.forEach(function (s) { for (var k in s.data) keys[k] = 1; });
    Object.keys(keys).forEach(function (k) {
      if (META[k] || k.indexOf('msp_') !== 0) return;
      var saved;
      for (var i = 0; i < sources.length; i++) {
        var v = sources[i].data[k];
        if (typeof v === 'string' && validValue(k, v)) { saved = saved === undefined ? v : mergeKeepBest(k, saved, v); }
      }
      if (saved === undefined) return;
      var cur = raw(k);
      if (cur === null || !validValue(k, cur)) {
        put(k, saved); log.push('restored ' + k);
      } else if (MAX_NUM[k] || TRUE_ONLY[k] || k === 'msp_skinOwned') {
        var m = mergeKeepBest(k, cur, saved);
        if (m !== cur) { put(k, m); log.push('merged ' + k); }
      }
    });
  }

  // ---------- 3. snapshot ----------
  var lastWritten = '';
  function snapshot(force) {
    var prev = readSnap(SAVE);
    var data = collect();
    // never let a snapshot lose progress that only grows
    if (prev) {
      for (var k in prev.data) {
        if (!(MAX_NUM[k] || TRUE_ONLY[k] || k === 'msp_skinOwned')) continue;
        if (typeof prev.data[k] !== 'string' || !validValue(k, prev.data[k])) continue;
        data[k] = data[k] === undefined ? prev.data[k] : mergeKeepBest(k, data[k], prev.data[k]);
        // if live key fell behind (stale tab), bring it back up too
        var live = raw(k);
        if (live !== null && validValue(k, live)) {
          var m = mergeKeepBest(k, live, data[k]);
          if (m !== live) put(k, m);
        }
      }
    }
    var body = JSON.stringify(data);
    if (!force && body === lastWritten) return;
    var snapObj = JSON.stringify({ schema: SCHEMA, savedAt: Date.now(), data: data });
    if (prev && JSON.stringify(prev.data) !== body) {
      // rotate: previous good snapshot becomes the backup
      put(BACKUP, JSON.stringify(prev));
    } else if (!readSnap(BACKUP)) {
      put(BACKUP, snapObj);
    }
    put(SAVE, snapObj);
    lastWritten = body;
  }

  migrate();
  repair();
  snapshot(true);

  // autosave after every change (debounced a little)
  var t = null;
  function soon() { if (t) return; t = setTimeout(function () { t = null; snapshot(false); }, 250); }
  try {
    var proto = window.Storage && Storage.prototype;
    if (proto && !proto.__mspSaveWrapped) {
      var origSet = proto.setItem, origRem = proto.removeItem;
      proto.setItem = function (k, v) {
        var r = origSet.apply(this, arguments);
        try { if (this === LS && typeof k === 'string' && k.indexOf('msp_') === 0 && !META[k]) soon(); } catch (e) {}
        return r;
      };
      proto.removeItem = function (k) {
        var r = origRem.apply(this, arguments);
        try { if (this === LS && typeof k === 'string' && k.indexOf('msp_') === 0 && !META[k]) soon(); } catch (e) {}
        return r;
      };
      proto.__mspSaveWrapped = true;
    }
  } catch (e) {}
  setInterval(function () { snapshot(false); }, 5000);
  window.addEventListener('pagehide', function () { snapshot(false); });
  window.addEventListener('beforeunload', function () { snapshot(false); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) snapshot(false); });

  // other tab changed progress -> merge growing progress into this tab's storage
  window.addEventListener('storage', function (e) {
    if (!e.key || e.key.indexOf('msp_') !== 0) return;
    if (MAX_NUM[e.key] || TRUE_ONLY[e.key] || e.key === 'msp_skinOwned') {
      var live = raw(e.key);
      if (e.oldValue !== null && live !== null && validValue(e.key, e.oldValue)) {
        var m = mergeKeepBest(e.key, live, e.oldValue);
        if (m !== live) put(e.key, m);
      }
    }
  });

  // ---------- counters used for the achievements list ----------
  function bump(k) {
    var v = 0;
    try { v = Number(JSON.parse(raw(k) || '0')) || 0; } catch (e) {}
    put(k, JSON.stringify(v + 1));
  }
  function getJSON(k, d) { try { var v = raw(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }

  // ---------- export / import code ----------
  function exportCode() {
    snapshot(true);
    var s = readSnap(SAVE) || { schema: SCHEMA, data: collect() };
    var json = JSON.stringify({ schema: SCHEMA, data: s.data });
    var b64;
    try { b64 = btoa(unescape(encodeURIComponent(json))); } catch (e) { b64 = btoa(json); }
    return 'MSPSAVE1-' + b64;
  }
  function importCode(code) {
    code = String(code || '').trim().replace(/\s+/g, '');
    if (code.indexOf('MSPSAVE1-') !== 0) return { ok: false, msg: 'This is not a save code.' };
    var json;
    try { json = decodeURIComponent(escape(atob(code.slice(9)))); } catch (e) { return { ok: false, msg: 'Save code is broken.' }; }
    var o;
    try { o = JSON.parse(json); } catch (e) { return { ok: false, msg: 'Save code is broken.' }; }
    if (!o || !o.data || typeof o.data !== 'object') return { ok: false, msg: 'Save code is broken.' };
    snapshot(true);
    var n = 0;
    for (var k in o.data) {
      var v = o.data[k];
      if (META[k] || k.indexOf('msp_') !== 0 || typeof v !== 'string' || !validValue(k, v)) continue;
      var live = raw(k);
      var m = v;
      if (live !== null && validValue(k, live) && (MAX_NUM[k] || TRUE_ONLY[k] || k === 'msp_skinOwned')) m = mergeKeepBest(k, v, live);
      // coins: keep whichever is bigger so importing never removes coins you already have
      if (k === 'msp_totalCoins' && live !== null && validValue(k, live) && num(live) > num(v)) m = live;
      put(k, m); n++;
    }
    snapshot(true);
    return { ok: true, msg: 'Loaded ' + n + ' saved things! Reloading…', count: n };
  }

  window.MSPSave = {
    schema: SCHEMA, log: log, snapshot: snapshot, exportCode: exportCode, importCode: importCode,
    bump: bump, getJSON: getJSON,
    keys: function () { return allKeys(); }
  };

  // ---------- UI: achievements + save code (main menu) ----------
  function ownedCount() {
    var o = getJSON('msp_skinOwned', {}), n = 0;
    if (o && typeof o === 'object') for (var c in o) if (Array.isArray(o[c])) n += o[c].length;
    return n;
  }
  var ACH = [
    { ico: '🚩', name: 'First Steps', desc: 'Reach stage 2', ok: function () { return getJSON('msp_bestStage', 1) >= 2; }, prog: function () { return 'Best stage ' + getJSON('msp_bestStage', 1); } },
    { ico: '🏃', name: 'Stage 10 Runner', desc: 'Reach stage 10', ok: function () { return getJSON('msp_bestStage', 1) >= 10; }, prog: function () { return 'Best stage ' + getJSON('msp_bestStage', 1); } },
    { ico: '🚀', name: 'Stage 25 Hero', desc: 'Reach stage 25', ok: function () { return getJSON('msp_bestStage', 1) >= 25; }, prog: function () { return 'Best stage ' + getJSON('msp_bestStage', 1); } },
    { ico: '🏁', name: 'Long Run', desc: 'Run 500 m', ok: function () { return getJSON('msp_bestDist', 0) >= 500; }, prog: function () { return 'Best ' + getJSON('msp_bestDist', 0) + ' m'; } },
    { ico: '🪙', name: 'Coin Collector', desc: 'Have 100 coins', ok: function () { return getJSON('msp_totalCoins', 0) >= 100; }, prog: function () { return getJSON('msp_totalCoins', 0) + ' coins'; } },
    { ico: '🛍️', name: 'Fashion Star', desc: 'Unlock a skin', ok: function () { return ownedCount() >= 1; }, prog: function () { return ownedCount() + ' skins'; } },
    { ico: '👑', name: 'Boss Winner', desc: 'Beat a parkour boss and get the Victory Crown', ok: function () { return getJSON('msp_victoryCrown', false) === true || getJSON('msp_bossWins', 0) >= 1; }, prog: function () { return getJSON('msp_bossWins', 0) + ' wins'; } },
    { ico: '🪨', name: 'Mars Hero', desc: 'Beat the Mars Rock Monster', ok: function () { return getJSON('msp_marsWins', 0) >= 1; }, prog: function () { return getJSON('msp_marsWins', 0) + ' wins'; } },
    { ico: '⚔️', name: 'PvP Champion', desc: 'Win a PvP match', ok: function () { return getJSON('msp_pvpWins', 0) >= 1; }, prog: function () { return getJSON('msp_pvpWins', 0) + ' wins'; } },
    { ico: '🦖', name: 'Dino Jumper', desc: 'Score 100 in the bunker dino game', ok: function () { return Number(raw('msp_mars_dino_best_v1') || 0) >= 100; }, prog: function () { return 'Best ' + (Number(raw('msp_mars_dino_best_v1') || 0) || 0); } }
  ];

  function el(tag, css, text) { var e = document.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; }

  function buildUI() {
    var menu = document.getElementById('menu');
    if (!menu || document.getElementById('btnAch')) return;
    var anchor = document.getElementById('btnSkins');
    var row = anchor && anchor.parentElement;
    var btn = el('button', '', '🏆 ACHIEVEMENTS');
    btn.id = 'btnAch';
    btn.className = anchor ? anchor.className : 'btn';
    btn.type = 'button';
    if (row) row.appendChild(btn); else menu.appendChild(btn);

    var ov = el('div', 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:9999;display:none;align-items:center;justify-content:center;padding:12px;');
    ov.id = 'achOverlay';
    var panel = el('div', 'background:#2b2f3a;color:#fff;border:4px solid #111;border-radius:10px;max-width:460px;width:100%;max-height:90vh;overflow:auto;padding:14px;font-family:inherit;box-shadow:0 8px 0 rgba(0,0,0,.4)');
    var head = el('div', 'display:flex;justify-content:space-between;align-items:center;margin-bottom:8px');
    head.appendChild(el('h2', 'margin:0;font-size:22px', '🏆 ACHIEVEMENTS'));
    var close = el('button', 'font-size:18px;padding:4px 10px;cursor:pointer', '✕');
    close.id = 'achClose';
    head.appendChild(close);
    panel.appendChild(head);
    var count = el('div', 'margin-bottom:8px;opacity:.9');
    count.id = 'achCount';
    panel.appendChild(count);
    var list = el('div', '');
    list.id = 'achList';
    panel.appendChild(list);

    var saveBox = el('div', 'margin-top:12px;border-top:2px solid #444;padding-top:10px');
    saveBox.appendChild(el('div', 'font-weight:bold;margin-bottom:6px', '💾 SAVE CODE (move progress to another device)'));
    var btns = el('div', 'display:flex;gap:8px;flex-wrap:wrap');
    var bExp = el('button', 'padding:6px 10px;cursor:pointer', '📤 EXPORT');
    var bImp = el('button', 'padding:6px 10px;cursor:pointer', '📥 IMPORT');
    bExp.id = 'saveExport'; bImp.id = 'saveImport';
    btns.appendChild(bExp); btns.appendChild(bImp);
    saveBox.appendChild(btns);
    var ta = el('textarea', 'width:100%;height:64px;margin-top:8px;box-sizing:border-box;font-size:12px;display:none');
    ta.id = 'saveCodeBox';
    saveBox.appendChild(ta);
    var msg = el('div', 'margin-top:6px;min-height:18px;color:#ffe45c');
    msg.id = 'saveMsg';
    saveBox.appendChild(msg);
    var bApply = el('button', 'padding:6px 10px;cursor:pointer;display:none;margin-top:4px', '✓ LOAD THIS CODE');
    bApply.id = 'saveApply';
    saveBox.appendChild(bApply);
    panel.appendChild(saveBox);
    ov.appendChild(panel);
    document.body.appendChild(ov);

    function render() {
      list.innerHTML = '';
      var got = 0;
      ACH.forEach(function (a) {
        var ok = false;
        try { ok = !!a.ok(); } catch (e) {}
        if (ok) got++;
        var r = el('div', 'display:flex;gap:10px;align-items:center;padding:6px 8px;margin:4px 0;border-radius:6px;background:' + (ok ? '#2f6b34' : '#3a3e4a') + ';opacity:' + (ok ? '1' : '.75'));
        r.className = 'achRow ' + (ok ? 'unlocked' : 'locked');
        r.appendChild(el('div', 'font-size:24px;width:32px;text-align:center', ok ? a.ico : '🔒'));
        var txt = el('div', 'flex:1');
        txt.appendChild(el('div', 'font-weight:bold', a.name));
        txt.appendChild(el('div', 'font-size:12px;opacity:.85', a.desc + ' · ' + a.prog()));
        r.appendChild(txt);
        r.appendChild(el('div', '', ok ? '✅' : ''));
        list.appendChild(r);
      });
      count.textContent = 'Unlocked ' + got + ' / ' + ACH.length + '  ·  🪙 ' + getJSON('msp_totalCoins', 0) + ' coins  ·  🚩 best stage ' + getJSON('msp_bestStage', 1);
    }
    btn.onclick = function () { render(); ov.style.display = 'flex'; };
    close.onclick = function () { ov.style.display = 'none'; };
    ov.onclick = function (e) { if (e.target === ov) ov.style.display = 'none'; };
    bExp.onclick = function () {
      ta.style.display = 'block'; bApply.style.display = 'none';
      ta.value = exportCode(); ta.readOnly = true; ta.select();
      var copied = false;
      try { copied = document.execCommand('copy'); } catch (e) {}
      msg.textContent = copied ? 'Copied! Send this code to your other device.' : 'Copy this code and paste it on your other device.';
    };
    bImp.onclick = function () {
      ta.style.display = 'block'; bApply.style.display = 'inline-block';
      ta.readOnly = false; ta.value = ''; ta.placeholder = 'Paste your save code here'; ta.focus();
      msg.textContent = '';
    };
    bApply.onclick = function () {
      var r = importCode(ta.value);
      msg.textContent = r.msg;
      if (r.ok) setTimeout(function () { location.reload(); }, 900);
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildUI); else buildUI();
})();
