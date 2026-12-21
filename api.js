/* Terrey Hills Hub: connection to the brigade's Google backend.
   Shared by hub.html, checks.html and weather.html. Settings live in config.js. */
(function () {
  'use strict';
  var CFG = window.TH_CONFIG || {};
  var URL_ = String(CFG.API_URL || '').trim();
  var J = JSON.stringify;
  var ls = {
    get: function (k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
    set: function (k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} }
  };

  function call(a, body, override) {
    var req = Object.assign({ a: a, code: ls.get('th.code'), kiosk: ls.get('th.kiosk') }, override || {}, body || {});
    return fetch(URL_, { method: 'POST', body: J(req), redirect: 'follow' })
      .then(function (r) { if (!r.ok) throw new Error('The hub server answered ' + r.status); return r.json(); })
      .then(function (j) {
        if (!j.ok) { var e = new Error(j.error || 'Something went wrong'); e.auth = !!j.auth; throw e; }
        return j;
      });
  }

  // ── Save status pill ──────────────────────────────────────────────────────
  var pill;
  function status(s) {
    if (!pill) {
      pill = document.createElement('div');
      pill.setAttribute('role', 'status');
      pill.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:50;font:600 12px Inter,system-ui,sans-serif;padding:6px 10px;border-radius:20px;background:#1a1a1a;color:#fff;opacity:.92;pointer-events:none;transition:opacity .3s';
      document.body.appendChild(pill);
    }
    var t = { saving: ['Saving…', '#c2a24f'], saved: ['✓ Saved to the brigade sheet', '#2e7d32'], loading: ['Loading…', '#c2a24f'],
      offline: ['Not saved yet. No connection, retrying', '#b8282e'], error: ['Not saved: access problem', '#b8282e'], ok: ['', ''] }[s] || [s, '#555'];
    pill.textContent = t[0];
    pill.style.borderLeft = '4px solid ' + t[1];
    pill.style.display = t[0] ? 'block' : 'none';
    clearTimeout(status.h);
    if (s === 'saved') status.h = setTimeout(function () { pill.style.display = 'none'; }, 2500);
  }

  // ── Access code prompt ────────────────────────────────────────────────────
  function askCode(opt) {
    opt = opt || {};
    return new Promise(function (resolve, reject) {
      var bg = document.createElement('div');
      bg.style.cssText = 'position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;padding:16px';
      bg.innerHTML = '<form style="background:#fff;color:#1a1a1a;max-width:420px;width:100%;border-radius:14px;border-top:6px solid #b8282e;padding:20px 20px 16px;font:16px/1.5 Inter,system-ui,sans-serif">' +
        '<h2 style="margin:0 0 6px;font:600 22px Oswald,Arial Narrow,sans-serif;text-transform:uppercase;letter-spacing:.04em">' + esc(opt.title || 'Brigade access code') + '</h2>' +
        '<p style="margin:0 0 12px;color:#5b554c">' + esc(opt.text || 'Type the access code the brigade gave you. This device remembers it.') + '</p>' +
        '<label for="th-code" style="display:block;font:600 12px Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#b8282e;margin-bottom:6px">Access code</label>' +
        '<input id="th-code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD-EFGH-JK" style="width:100%;box-sizing:border-box;font:600 20px ui-monospace,Menlo,monospace;letter-spacing:.08em;padding:10px 12px;border:1px solid #c9b88a;border-radius:8px;min-height:48px">' +
        '<p id="th-err" style="color:#b8282e;min-height:1.5em;margin:8px 0 4px;font-size:14px"></p>' +
        '<div style="display:flex;gap:8px;justify-content:flex-end">' + (opt.cancel ? '<button type="button" id="th-cancel" style="font:inherit;font-weight:600;min-height:44px;padding:8px 16px;border-radius:10px;border:1px solid #ccc;background:#fff">Cancel</button>' : '') +
        '<button id="th-go" style="font:inherit;font-weight:600;min-height:44px;padding:8px 18px;border-radius:10px;border:0;background:#b8282e;color:#fff">Continue</button></div></form>';
      document.body.appendChild(bg);
      var inp = bg.querySelector('#th-code'), err = bg.querySelector('#th-err'), go = bg.querySelector('#th-go');
      setTimeout(function () { inp.focus(); }, 50);
      if (opt.cancel) bg.querySelector('#th-cancel').onclick = function () { bg.remove(); reject(new Error('cancelled')); };
      bg.querySelector('form').onsubmit = function (e) {
        e.preventDefault();
        var code = inp.value.trim();
        if (!code) { err.textContent = 'Type the code first.'; return; }
        go.disabled = true; err.textContent = 'Checking…';
        call('load', { tables: [] }, { code: code, kiosk: '' }).then(function (j) {
          if (opt.exec && j.role !== 'exec') { err.textContent = 'That is the member code. This needs the executive code.'; go.disabled = false; return; }
          ls.set('th.code', code);
          bg.remove();
          resolve(j.role);
        }, function (x) {
          err.textContent = x.auth ? 'That code isn\'t right. Check it and try again.' : 'Couldn\'t reach the hub. Check the connection and try again.';
          go.disabled = false;
        });
      };
    });
  }

  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ── Change tracking ───────────────────────────────────────────────────────
  // Compares a row with the last saved copy and returns only what changed, so two
  // people ticking different items on the same check don't overwrite each other.
  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function prims(a) { return a.every(function (x) { return x === null || typeof x !== 'object'; }); }
  function rowPatch(a, b) {
    var p = {}, any = false, keys = {};
    Object.keys(a).forEach(function (k) { keys[k] = 1; });
    Object.keys(b).forEach(function (k) { keys[k] = 1; });
    Object.keys(keys).forEach(function (k) {
      var va = a[k], vb = b[k];
      if (J(va) === J(vb)) return;
      any = true;
      if (vb === undefined) { p[k] = null; return; }
      if (isObj(va) && isObj(vb)) {
        var set = {}, del = [];
        Object.keys(vb).forEach(function (x) { if (J(va[x]) !== J(vb[x])) set[x] = vb[x]; });
        Object.keys(va).forEach(function (x) { if (!(x in vb)) del.push(x); });
        p[k] = { $m: { set: set, del: del } };
      } else if (Array.isArray(va) && Array.isArray(vb) && prims(va) && prims(vb) && k !== 'vehicles') {
        p[k] = { $s: { add: vb.filter(function (x) { return va.indexOf(x) < 0; }), rem: va.filter(function (x) { return vb.indexOf(x) < 0; }) } };
      } else if (Array.isArray(va) && Array.isArray(vb) && vb.length > va.length && J(vb.slice(0, va.length)) === J(va)) {
        p[k] = { $push: vb.slice(va.length) };
      } else {
        p[k] = vb;
      }
    });
    return any ? p : null;
  }

  /* A store keeps a page's data in step with the Sheet.
     o.tables      tabs to load
     o.read()      the page's current data as { Tab: [rows] }
     o.write(data, info)  replace the page's data with fresh rows from the Sheet
     o.after(info) runs after that; changes made here are saved (e.g. auto sign-out)
     o.writable(role)     tabs this device may change
     o.interval    ms between checks for other people's changes */
  function store(o) {
    var snap = {}, rev = 0, role = null, q = Promise.resolve(), timer = null, retry = null, loaded = false;
    function enqueue(fn) { var p = q.then(fn, fn); q = p.catch(function () {}); return p; }
    function setSnap(data) { Object.keys(data).forEach(function (t) { var m = {}; data[t].forEach(function (r) { m[String(r.id)] = J(r); }); snap[t] = m; }); }
    function diff() {
      var cur = o.read(), ch = {}, next = {}, n = 0;
      (o.writable(role) || []).forEach(function (t) {
        if (!snap[t] || !cur[t]) return;
        var old = snap[t], seen = {}, ops = [], m = {};
        cur[t].forEach(function (r) {
          var id = String(r.id), s = J(r); seen[id] = 1; m[id] = s;
          if (!(id in old)) ops.push({ id: r.id, full: JSON.parse(s) });
          else if (old[id] !== s) { var pt = rowPatch(JSON.parse(old[id]), JSON.parse(s)); if (pt) ops.push({ id: r.id, patch: pt }); }
        });
        Object.keys(old).forEach(function (id) { if (!seen[id]) ops.push({ id: id, del: 1 }); });
        if (ops.length) { ch[t] = ops; next[t] = m; n += ops.length; }
      });
      return { ch: ch, next: next, n: n };
    }
    function load(force) {
      if (!loaded) status('loading');
      return call('load', { tables: o.tables, rev: force ? 0 : rev }).then(function (j) {
        role = j.role;
        if (j.same) { if (!loaded) status('ok'); return; }
        if (loaded && diff().n) { enqueue(flush); return; } // local changes first, then reload
        rev = j.rev;
        var first = !loaded, info = { role: j.role, first: first, kioskStatus: j.kioskStatus };
        loaded = true;
        o.write(JSON.parse(J(j.data)), info);
        // The saved copy is what the page holds after tidying, so tidying alone isn't sent back.
        var cur = o.read(), sub = {};
        Object.keys(j.data).forEach(function (t) { sub[t] = cur[t] || []; });
        snap = {}; setSnap(sub);
        if (o.after) o.after(info);
        if (first) status('ok');
      });
    }
    function flush() {
      var d = diff();
      if (!d.n) return Promise.resolve();
      status('saving');
      return call('sync', { changes: d.ch }).then(function (j) {
        Object.keys(d.next).forEach(function (t) { snap[t] = d.next[t]; });
        var stale = j.prev !== rev; rev = j.rev;
        if (j.rejected && j.rejected.length) { if (o.onRejected) o.onRejected(j.rejected); return load(true); }
        status('saved');
        if (stale) return load(true);
      }, function (e) {
        if (e.auth) { status('error'); if (o.onAuth) o.onAuth(e); return; }
        status('offline');
        clearTimeout(retry); retry = setTimeout(function () { enqueue(flush); }, 15000);
      });
    }
    function poll() { if (document.hidden || !loaded) return; enqueue(function () { return diff().n ? flush() : load(false).catch(function (e) { if (e.auth && o.onAuth) o.onAuth(e); else status('offline'); }); }); }
    setInterval(poll, o.interval || 30000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) poll(); });
    addEventListener('beforeunload', function (e) { if (loaded && diff().n) { e.preventDefault(); e.returnValue = ''; } });
    return {
      start: function () { return enqueue(function () { return load(true); }); },
      reload: function () { return enqueue(function () { return load(true); }); },
      changed: function () { if (!loaded) return; clearTimeout(timer); timer = setTimeout(function () { enqueue(flush).catch(function () {}); }, 400); },
      role: function () { return role; }
    };
  }

  // ── Photos (saved in a Google Drive folder) ───────────────────────────────
  function photoSrc(v) { return /^drive:/.test(v || '') ? 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(v.slice(6)) + '&sz=w1000' : v; }
  function uploadPhoto(dataUrl, name) { return call('photo', { data: dataUrl, name: name }).then(function (j) { return 'drive:' + j.id; }); }
  // If Drive won't show the photo directly, ask the hub for it.
  window.thPhotoFallback = function (img) {
    var m = /[?&]id=([^&]+)/.exec(img.src);
    if (!m || img.dataset.fb) return;
    img.dataset.fb = '1';
    call('photoData', { id: decodeURIComponent(m[1]) }).then(function (j) { img.src = j.data; }, function () { img.alt = 'Photo unavailable'; });
  };

  window.TH = {
    live: !!URL_,
    cfg: CFG,
    call: call,
    askCode: askCode,
    store: store,
    status: status,
    photoSrc: photoSrc,
    uploadPhoto: uploadPhoto,
    code: function (v) { if (v !== undefined) ls.set('th.code', v); return ls.get('th.code'); },
    kioskKey: function (v) { if (v !== undefined) ls.set('th.kiosk', v); return ls.get('th.kiosk'); },
    pref: function (k, v) { if (v !== undefined) ls.set('th.' + k, v); return ls.get('th.' + k); },
    signOut: function () { ls.set('th.code', ''); }
  };
})();
