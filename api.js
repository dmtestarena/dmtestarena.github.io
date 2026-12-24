/* Terrey Hills Hub: connection to the brigade's Google backend.
   Shared by hub.html, checks.html, hydrants.html and weather.html. Settings live in config.js.

   HOW SAVING WORKS
   1. A page changes its own data and calls store.changed().
   2. The store works out what is different and writes it to the outbox on this device
      straight away, so closing the page or losing signal can't lose it.
   3. The outbox is sent in order. Each save has a unique ID, so if a reply is lost and the
      save is sent again, the backend recognises it and doesn't do it twice.
   4. Photos taken without signal wait on the device too, and go before the save that uses them. */
(function () {
  'use strict';
  var CFG = window.TH_CONFIG || {};
  var URL_ = String(CFG.API_URL || '').trim();
  var J = JSON.stringify;
  var copy = function (v) { return JSON.parse(J(v)); };
  var ls = {
    get: function (k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
    set: function (k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} }
  };

  function newId() {
    var b = crypto.getRandomValues(new Uint8Array(16)), s = '';
    b.forEach(function (x) { s += ('0' + x.toString(16)).slice(-2); });
    return s.replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-');
  }

  // ── Talking to the backend ────────────────────────────────────────────────
  // On the station iPad, the hub page is the sign-in kiosk and always uses the kiosk key, even
  // if someone typed an access code into another page. Every other page uses the code.
  function identity() { return /\/hub(\.html)?\/?$/i.test(location.pathname) && ls.get('th.kiosk') ? 'kiosk' : 'code'; }
  function credentials(kind) { return kind === 'kiosk' ? { code: '', kiosk: ls.get('th.kiosk') } : { code: ls.get('th.code'), kiosk: '' }; }

  var TIME_LIMIT = 60000; // on a very weak signal, give up and try again instead of waiting forever

  function call(a, body, override) {
    var req = Object.assign({ a: a }, credentials(identity()), override || {}, body || {});
    var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, TIME_LIMIT);
    return fetch(URL_, { method: 'POST', body: J(req), redirect: 'follow', signal: stop.signal })
      .then(function (r) { if (!r.ok) throw new Error('The hub server answered ' + r.status); return r.json(); })
      .then(function (j) {
        if (!j.ok) { var e = new Error(j.error || 'Something went wrong'); e.auth = !!j.auth; e.refused = !!j.refused; e.answered = true; throw e; }
        return j;
      })
      .finally(function () { clearTimeout(timer); });
  }

  // ── Save status pill ──────────────────────────────────────────────────────
  var pill, shown = '';
  function status(s) {
    shown = s;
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
  // opt.officer: asks for the equipment officer (or executive) code and gives it back to the page.
  // It is not kept on the device, so a shared iPad doesn't stay unlocked.
  // Once officer sign-in is on, officers use signInForm() below instead of a shared code.
  function askCode(opt) {
    opt = opt || {};
    return new Promise(function (resolve, reject) {
      var bg = document.createElement('div');
      bg.style.cssText = 'position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;padding:16px';
      bg.innerHTML = '<form style="background:#fff;color:#1a1a1a;max-width:420px;width:100%;border-radius:14px;border-top:6px solid #b8282e;padding:20px 20px 16px;font:16px/1.5 Inter,system-ui,sans-serif">' +
        '<h2 style="margin:0 0 6px;font:600 22px Oswald,Arial Narrow,sans-serif;text-transform:uppercase;letter-spacing:.04em">' + esc(opt.title || 'Brigade access code') + '</h2>' +
        '<p id="th-text" style="margin:0 0 12px;color:#5b554c">' + esc(opt.text || 'Type the access code the brigade gave you. This device remembers it.') + '</p>' +
        '<label for="th-code" style="display:block;font:600 12px Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#b8282e;margin-bottom:6px">Access code</label>' +
        '<input id="th-code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD-EFGH-JK" style="width:100%;box-sizing:border-box;font:600 20px ui-monospace,Menlo,monospace;letter-spacing:.08em;padding:10px 12px;border:1px solid #c9b88a;border-radius:8px;min-height:48px">' +
        '<p id="th-err" style="color:#b8282e;min-height:1.5em;margin:8px 0 4px;font-size:14px"></p>' +
        '<div style="display:flex;gap:8px;justify-content:flex-end">' + (opt.cancel ? '<button type="button" id="th-cancel" style="font:inherit;font-weight:600;min-height:44px;padding:8px 16px;border-radius:10px;border:1px solid #ccc;background:#fff">Cancel</button>' : '') +
        '<button id="th-go" style="font:inherit;font-weight:600;min-height:44px;padding:8px 18px;border-radius:10px;border:0;background:#b8282e;color:#fff">Continue</button></div></form>';
      document.body.appendChild(bg);
      call('signInRoles', {}, { code: '', kiosk: '' }).then(function (j) {
        if (!j.on || !bg.isConnected) return;
        var start = function () {
          signInForm(bg, opt, j.roles, function (r) {
            if (!opt.officer) ls.set('th.code', r.token);
            bg.remove();
            resolve(opt.officer ? r.token : r.role);
          }, function () { bg.remove(); reject(new Error('cancelled')); });
        };
        if (opt.exec || opt.officer) { start(); return; }
        bg.querySelector('#th-text').textContent = 'Type the member access code. This device remembers it.';
        bg.querySelector('form').insertAdjacentHTML('beforeend', '<div style="border-top:1px solid #e5dcc3;margin-top:14px;padding-top:12px"><button type="button" id="th-officer" style="font:inherit;font-weight:600;min-height:44px;padding:8px 16px;border-radius:10px;border:1px solid #ccc;background:#fff;color:#1a1a1a;width:100%">Officers: sign in with your role</button></div>');
        bg.querySelector('#th-officer').onclick = start;
      }, function () {}); // no signal, or a backend from before this: the code box still works
      var inp = bg.querySelector('#th-code'), err = bg.querySelector('#th-err'), go = bg.querySelector('#th-go');
      setTimeout(function () { inp.focus(); }, 50);
      if (opt.cancel) bg.querySelector('#th-cancel').onclick = function () { bg.remove(); reject(new Error('cancelled')); };
      bg.querySelector('form').onsubmit = function (e) {
        e.preventDefault();
        var code = inp.value.trim();
        if (!code) { err.textContent = 'Type the code first.'; return; }
        go.disabled = true; err.textContent = 'Checking…';
        call('load', { tables: [] }, { code: code, kiosk: '' }).then(function (j) {
          var wrong = j.role === 'officer' && !opt.officer ? 'That is the equipment officer code. It only changes the truck checklists.'
            : j.role === 'member' && opt.officer ? 'That is the member code. This needs the equipment officer code.'
            : opt.exec && j.role !== 'exec' ? 'That is the member code. This needs the executive code.' : '';
          if (wrong) { err.textContent = wrong; go.disabled = false; return; }
          if (!opt.officer) ls.set('th.code', code);
          bg.remove();
          resolve(opt.officer ? code : j.role);
        }, function (x) {
          err.textContent = x.auth ? 'That code isn\'t right. Check it and try again.' : 'Couldn\'t reach the hub. Check the connection and try again.';
          go.disabled = false;
        });
      };
    });
  }

  /** Officers pick their role, get a code by email and type it in. */
  function signInForm(bg, opt, roles, done, cancel) {
    var form = bg.querySelector('form'), as = '', ticket = '', shared = false;
    var label = 'display:block;font:600 12px Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#b8282e;margin-bottom:6px';
    var field = 'width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #c9b88a;border-radius:8px;min-height:48px;background:#fff;color:#1a1a1a;';
    var show = function (text, fields, button, back) {
      form.innerHTML = '<h2 style="margin:0 0 6px;font:600 22px Oswald,Arial Narrow,sans-serif;text-transform:uppercase;letter-spacing:.04em">Officer sign-in</h2>' +
        '<p id="th-text" style="margin:0 0 12px;color:#5b554c">' + text + '</p>' + fields + '<p id="th-err" role="alert" style="color:#b8282e;min-height:1.5em;margin:8px 0 4px;font-size:14px"></p>' +
        '<div style="display:flex;gap:8px;justify-content:flex-end">' + (back ? '<button type="button" id="th-cancel" style="font:inherit;font-weight:600;min-height:44px;padding:8px 16px;border-radius:10px;border:1px solid #ccc;background:#fff;color:#1a1a1a">' + back + '</button>' : '') +
        '<button id="th-go" style="font:inherit;font-weight:600;min-height:44px;padding:8px 16px;border-radius:10px;border:0;background:#b8282e;color:#fff">' + button + '</button></div>';
    };
    var busy = function (text) { form.querySelector('#th-go').disabled = !!text; form.querySelector('#th-err').textContent = text || ''; };
    var say = function (text) { busy(''); form.querySelector('#th-err').textContent = text; };
    var OFFLINE = 'Couldn\'t reach the hub. Check the connection and try again.';
    function pick() {
      show('Pick your role. A code goes to that role\'s mailbox.', '<label for="th-role" style="' + label + '">Your role</label><select id="th-role" style="' + field + 'font:600 17px Inter,system-ui,sans-serif"><option value="">Choose…</option>' +
        roles.filter(function (r) { return opt.officer ? r.checklists : opt.exec ? r.exec : true; }).map(function (r) { return '<option' + (r.name === as ? ' selected' : '') + '>' + esc(r.name) + '</option>'; }).join('') + '</select>' +
        (opt.officer ? '' : '<label style="display:flex;gap:10px;align-items:center;min-height:44px;margin-top:8px"><input type="checkbox" id="th-shared" style="width:22px;height:22px;flex:none"' + (shared ? ' checked' : '') + '> Other people use this device</label>'),
        'Email me a code', opt.cancel ? 'Cancel' : '');
      if (opt.cancel) form.querySelector('#th-cancel').onclick = cancel;
      form.querySelector('#th-role').focus();
      form.onsubmit = function (e) {
        e.preventDefault();
        as = form.querySelector('#th-role').value;
        if (!as) { say('Choose your role first.'); return; }
        shared = !opt.officer && form.querySelector('#th-shared').checked;
        busy('Sending…');
        call('signInSend', { as: as }, { code: '', kiosk: '' }).then(function (j) { ticket = j.ticket; type(''); }, function (x) {
          if (x.answered) type(x.message); else say(OFFLINE); // the last code, or a one-off one from the owner, may still work
        });
      };
    }
    function type(problem) {
      show(problem ? 'If you already have a code for ' + esc(as) + ', type it here.' : 'We\'ve emailed a 6-digit code to the ' + esc(as) + ' mailbox. It works for 10 minutes. Check the junk folder if it isn\'t there.',
        '<label for="th-six" style="' + label + '">Code from the email</label><input id="th-six" inputmode="numeric" autocomplete="one-time-code" maxlength="9" style="' + field + 'font:600 22px ui-monospace,Menlo,monospace;letter-spacing:.2em">', 'Sign in', 'Back');
      say(problem);
      form.querySelector('#th-six').focus();
      form.querySelector('#th-cancel').onclick = pick;
      form.onsubmit = function (e) {
        e.preventDefault();
        var six = form.querySelector('#th-six').value.replace(/\D/g, '');
        if (six.length !== 6) { say('The code has 6 digits.'); return; }
        busy('Checking…');
        call('signInCheck', { as: as, ticket: ticket, code: six, days: opt.officer ? 1 : shared ? 7 : 30 }, { kiosk: '' }).then(done, function (x) { say(x.answered ? x.message : OFFLINE); });
      };
    }
    pick();
  }

  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ── Change tracking ───────────────────────────────────────────────────────
  // Compares a row with the last saved copy and returns only what changed, so two
  // people ticking different items on the same check don't overwrite each other.
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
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

  // The opposite of rowPatch: the value after a change. Matches applyPatch_ in Code.gs.
  function applyValue(v, p) {
    if (isObj(p) && isObj(p.$m)) {
      var o = Object.assign({}, isObj(v) ? v : {}, p.$m.set);
      (p.$m.del || []).forEach(function (k) { delete o[k]; });
      return o;
    }
    if (isObj(p) && isObj(p.$s)) {
      var list = (Array.isArray(v) ? v : []).slice(), rem = p.$s.rem || [];
      (p.$s.add || []).forEach(function (x) { if (list.indexOf(x) < 0) list.push(x); });
      return list.filter(function (x) { return rem.indexOf(x) < 0; });
    }
    if (isObj(p) && Array.isArray(p.$push)) return (Array.isArray(v) ? v : []).concat(p.$push);
    return p;
  }
  function applyPatch(row, patch) {
    Object.keys(patch).forEach(function (k) {
      if (patch[k] === null) delete row[k]; else row[k] = applyValue(row[k], patch[k]);
    });
    return row;
  }
  /** Applies saved changes to a list of rows. New Settings and Trucks rows start as a change. */
  function applyOps(rows, ops, table) {
    ops.forEach(function (op) {
      var i = rows.findIndex(function (r) { return String(r.id) === String(op.id); });
      if (op.del) { if (i >= 0) rows.splice(i, 1); }
      else if (op.full) { if (i >= 0) rows[i] = copy(op.full); else rows.push(copy(op.full)); }
      else if (i >= 0) applyPatch(rows[i], copy(op.patch));
      else if (table === 'Settings' || table === 'Trucks') rows.push(applyPatch({ id: op.id }, copy(op.patch)));
    });
  }

  // Joins newer changes onto ones still waiting, so an hour of ticking boxes without signal
  // is a few changes to send, not hundreds.
  function joinPatches(p, q) {
    var shape = function (v) { return isObj(v) ? (v.$m ? 'm' : v.$s ? 's' : v.$push ? 'push' : '') : ''; };
    if (Object.keys(q).some(function (k) { return k in p && shape(p[k]) && shape(q[k]) && shape(p[k]) !== shape(q[k]); })) return false;
    Object.keys(q).forEach(function (k) {
      var a = p[k], b = q[k];
      if (!(k in p) || !shape(b)) p[k] = b;
      else if (!shape(a)) p[k] = applyValue(a, b);
      else if (shape(b) === 'push') a.$push = a.$push.concat(b.$push);
      else if (shape(b) === 'm') {
        var set = b.$m.set || {}, del = b.$m.del || [];
        a.$m.del = (a.$m.del || []).filter(function (x) { return !(x in set); }).concat(del.filter(function (x) { return (a.$m.del || []).indexOf(x) < 0; }));
        a.$m.set = Object.assign({}, a.$m.set, set);
        del.forEach(function (x) { delete a.$m.set[x]; });
      } else {
        var add = b.$s.add || [], rem = b.$s.rem || [];
        a.$s = { add: a.$s.add.filter(function (x) { return rem.indexOf(x) < 0 && add.indexOf(x) < 0; }).concat(add),
          rem: a.$s.rem.filter(function (x) { return add.indexOf(x) < 0 && rem.indexOf(x) < 0; }).concat(rem) };
      }
    });
    return true;
  }
  function joinOps(waiting, newer) {
    newer.forEach(function (op) {
      var i = waiting.length - 1;
      while (i >= 0 && String(waiting[i].id) !== String(op.id)) i--;
      var last = waiting[i];
      if (last && last.full && op.patch) applyPatch(last.full, op.patch);
      else if (last && last.full && op.del) waiting.splice(i, 1);
      else if (!(last && last.patch && op.patch && joinPatches(last.patch, op.patch))) waiting.push(op);
    });
    return waiting;
  }

  // ── Outbox: saves waiting to be sent ──────────────────────────────────────
  // A list in this browser's storage, shared by every hub page on the device:
  // { rid, kind: 'code' or 'kiosk', role, as: the officer who made it, tried, changes }
  var OUTBOX = 'th.outbox', inMemory = null; // inMemory is only used when the browser won't store it
  var outbox = {
    all: function () {
      if (inMemory) return inMemory;
      try { return JSON.parse(ls.get(OUTBOX) || '[]'); } catch (e) { return []; }
    },
    write: function (list) {
      try {
        if (list.length) localStorage.setItem(OUTBOX, J(list)); else localStorage.removeItem(OUTBOX);
        inMemory = null;
      } catch (e) { inMemory = list; }
    },
    add: function (kind, role, as, changes) {
      var list = outbox.all(), last = list[list.length - 1];
      if (last && !last.tried && last.kind === kind && last.role === role && last.as === as) {
        Object.keys(changes).forEach(function (t) { last.changes[t] = joinOps(last.changes[t] || [], changes[t]); });
      } else list.push({ rid: newId(), kind: kind, role: role, as: as, tried: 0, changes: changes });
      outbox.write(list);
    },
    update: function (rid, fn) {
      var list = outbox.all();
      list.forEach(function (s) { if (s.rid === rid) fn(s); });
      outbox.write(list);
    },
    remove: function (rid) { outbox.write(outbox.all().filter(function (s) { return s.rid !== rid; })); },
    /** Swaps text everywhere in the outbox: a waiting photo's name for its real one. */
    replace: function (from, to) { outbox.write(JSON.parse(J(outbox.all()).split(from).join(to))); }
  };

  /** Two open tabs share one outbox. This stops them sending the same save at the same time. */
  function oneAtATime(fn) { return navigator.locks ? navigator.locks.request('th.outbox', fn) : fn(); }

  // ── Photos waiting to be sent ─────────────────────────────────────────────
  // Too big for ordinary browser storage, so they are kept in the browser's database.
  var WAITING_PHOTO = /local:[0-9a-f]{8}-[0-9a-f-]{27}/g;
  var photos = {
    open: function () {
      return new Promise(function (ok, no) {
        var r = indexedDB.open('th.photos', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('photos', { keyPath: 'id' }); };
        r.onsuccess = function () { ok(r.result); };
        r.onerror = function () { no(r.error); };
      });
    },
    run: function (mode, fn) {
      return photos.open().then(function (db) {
        return new Promise(function (ok, no) {
          var tx = db.transaction('photos', mode), r = fn(tx.objectStore('photos'));
          tx.oncomplete = function () { db.close(); ok(r.result); };
          tx.onerror = tx.onabort = function () { db.close(); no(tx.error); };
        });
      });
    },
    put: function (p) { return photos.run('readwrite', function (s) { return s.put(p); }); },
    get: function (id) { return photos.run('readonly', function (s) { return s.get(id); }); },
    /** Clears photos that have been sent, or whose form was never saved, after a day. */
    tidy: function () {
      return photos.run('readonly', function (s) { return s.getAll(); }).then(function (all) {
        var needed = J(outbox.all()), old = Date.now() - 864e5;
        var done = all.filter(function (p) { return p.at < old && needed.indexOf('local:' + p.id) < 0; });
        if (done.length) return photos.run('readwrite', function (s) { done.forEach(function (p) { s.delete(p.id); }); return {}; });
      }).catch(function () {});
    }
  };

  function sendPhoto(id, dataUrl, name, kind) {
    return call('photo', { data: dataUrl, name: name, rid: id }, kind ? credentials(kind) : null).then(function (j) { return 'drive:' + j.id; });
  }
  /** Returns "drive:..." once uploaded, or "local:..." if it has to wait for a connection. */
  function uploadPhoto(dataUrl, name) {
    var id = newId();
    return sendPhoto(id, dataUrl, name).catch(function (e) {
      if (e.refused) throw e;
      return photos.put({ id: id, data: dataUrl, name: name, at: Date.now() }).then(function () { return 'local:' + id; }, function () { throw e; });
    });
  }
  /** Uploads the photos a waiting save uses and puts their real names into it. */
  async function sendPhotosFor(save) {
    var names = Array.from(new Set(J(save.changes).match(WAITING_PHOTO) || []));
    for (var i = 0; i < names.length; i++) {
      var p = await photos.get(names[i].slice(6)).catch(function () { return null; }), to = '';
      if (p) try { to = await sendPhoto(p.id, p.data, p.name, save.kind); } catch (e) { if (!e.refused) throw e; }
      outbox.replace(names[i], to);
    }
    return names.length > 0;
  }

  // ── Store ─────────────────────────────────────────────────────────────────
  /* A store keeps a page's data in step with the Sheet.
     o.tables      tabs to load
     o.read()      the page's current data as { Tab: [rows] }
     o.write(data, info)  replace the page's data with fresh rows from the Sheet
     o.after(info) runs after that; changes made here are saved
     o.writable(role)     tabs this device may change
     o.onRejected(rejected, problems)  some changes weren't allowed. problems: [{ tab, id, why }]
     o.interval    ms between checks for other people's changes while someone is using the page
     o.recent      optional { Attendance: '2026-04-01' }: leave older records out until
                   store.loadOlder('Attendance') asks for them. info.older says what was left out. */
  function store(o) {
    var server = {};      // the Sheet's rows as last heard, plus our saves it has accepted
    var have = {};        // the revision of each tab in "server"
    var snap = {};        // the page's rows when last compared, as text
    var since = Object.assign({}, o.recent), older = {};
    var role = null, as, can, rev = 0, loaded = false; // as and can: only for officers who signed in by email
    var queue = Promise.resolve(), saveTimer = null, retryTimer = null, pollTimer = null;
    var failures = 0, setAside = {}, lastPoll = 0, lastTouch = Date.now();

    /** Loads and saves run one after another, never together. */
    function enqueue(fn) { var p = queue.then(fn, fn); queue = p.catch(function () {}); return p; }

    // What the page changed
    function rowTexts(rows) { var m = {}; rows.forEach(function (r) { m[String(r.id)] = J(r); }); return m; }
    function diff() {
      var cur = o.read(), changes = {}, next = {};
      (o.writable(role) || []).forEach(function (t) {
        if (!snap[t] || !cur[t]) return;
        var old = snap[t], ops = [], m = {};
        cur[t].forEach(function (r) {
          var id = String(r.id), s = m[id] = J(r);
          if (!(id in old)) ops.push({ id: r.id, full: JSON.parse(s) });
          else if (old[id] !== s) { var p = rowPatch(JSON.parse(old[id]), JSON.parse(s)); if (p) ops.push({ id: r.id, patch: p }); }
        });
        Object.keys(old).forEach(function (id) { if (!(id in m)) ops.push({ id: id, del: 1 }); });
        if (ops.length) { changes[t] = ops; next[t] = m; }
      });
      return { changes: changes, next: next, any: Object.keys(changes).length > 0 };
    }
    /** Moves the page's changes into the outbox on this device. */
    function capture() {
      if (!loaded) return;
      var d = diff();
      if (!d.any) return;
      outbox.add(identity(), role, role === 'exec' ? as : undefined, d.changes);
      Object.assign(snap, d.next);
    }

    // Sending
    /** Can this device send it now? An executive's save waits if a member code is in use, or another officer is signed in. */
    function canSend(s) {
      if (s.kind === 'kiosk') return !!ls.get('th.kiosk');
      return !!ls.get('th.code') && (s.role !== 'exec' || role === 'exec') && (!s.as || s.as === as);
    }
    function nextSave() { return outbox.all().find(function (s) { return canSend(s) && !setAside[s.rid]; }); }

    async function flush() {
      capture();
      if (!nextSave()) return showWaiting();
      clearTimeout(retryTimer);
      status('saving');
      var reload = false;
      try {
        await oneAtATime(async function () {
          for (var s = nextSave(); s; s = nextSave()) if (await sendSave(s)) reload = true;
        });
        failures = 0;
      } catch (e) {
        if (e.auth) { status('error'); if (o.onAuth) o.onAuth(e); return; }
        status('offline');
        retryLater();
        return;
      }
      if (reload) try { await load(false); } catch (e) {} // it is saved; the next check fetches the rest
      if (!showWaiting()) status('saved');
    }
    /** Returns true if the page should fetch fresh data afterwards. */
    async function sendSave(s) {
      try {
        var hadPhotos = false, find = function (x) { return x.rid === s.rid; };
        while (await sendPhotosFor(s)) { // again if another photo joined this save meanwhile
          hadPhotos = true;
          s = outbox.all().find(find) || s;
        }
        outbox.update(s.rid, function (x) { x.tried++; }); // from here on, later changes go in a new save
        s = outbox.all().find(find) || s;
        var j = await call('sync', { rid: s.rid, changes: s.changes }, credentials(s.kind));
        outbox.remove(s.rid);
        return accepted(s, j, hadPhotos);
      } catch (e) {
        // The kiosk key failing must not sign other pages out, and one save the server can't
        // process must not hold up the rest. Both stay on the device and are tried next time.
        if ((e.auth && s.kind !== identity()) || e.refused || (e.answered && !e.auth && s.tried >= 5)) { setAside[s.rid] = true; return false; }
        throw e;
      }
    }
    function accepted(s, j, hadPhotos) {
      var rejected = j.rejected || [], tabs = Object.keys(s.changes);
      rev = j.rev;
      if (j.ids) Object.keys(j.ids).forEach(function (t) { renumber(t, j.ids[t]); });
      if (!j.revs) { have = {}; tellRejected(rejected, j.problems); return true; }
      tabs.forEach(function (t) {
        if (server[t]) applyOps(server[t], s.changes[t].filter(function (op) { return rejected.indexOf(t + ' ' + op.id) < 0; }), t);
      });
      var stale = function (t) {
        return have[t] !== j.before[t] || (j.refresh || []).indexOf(t) >= 0 || (tabs.indexOf(t) >= 0 && (hadPhotos || rejected.length));
      };
      var reload = false;
      Object.keys(j.revs).forEach(function (t) {
        if (!(t in have)) return;
        if (stale(t)) { have[t] = 0; reload = true; } else have[t] = j.revs[t];
      });
      tellRejected(rejected, j.problems);
      return reload;
    }
    function tellRejected(rejected, problems) { if (rejected.length && o.onRejected) o.onRejected(rejected, problems || []); }
    /** The backend gave a new record a different ID, so later changes must use it. */
    function renumber(t, ids) {
      var list = outbox.all();
      list.forEach(function (s) {
        (s.changes[t] || []).forEach(function (op) { if (String(op.id) in ids) { op.id = ids[String(op.id)]; if (op.full) op.full.id = op.id; } });
      });
      outbox.write(list);
    }
    /** Keeps the pill showing while something is still waiting that can't be sent right now. */
    function showWaiting() {
      var waiting = outbox.all();
      if (!waiting.length) return false;
      status(waiting.some(function (s) { return !canSend(s); }) ? 'error' : 'offline');
      return true;
    }
    function retryLater() {
      clearTimeout(retryTimer);
      retryTimer = setTimeout(function () { enqueue(flush); }, Math.min(120000, 15000 * Math.pow(2, failures++)));
    }

    // Loading
    async function load(everything) {
      if (!loaded) status('loading');
      var j = await call('load', { tables: o.tables, revs: everything ? {} : have, rev: everything ? 0 : rev, since: since });
      lastPoll = Date.now();
      capture(); // anything typed while waiting for the reply
      var newRole = role && (role !== j.role || as !== j.as || J(can) !== J(j.can));
      role = j.role; as = j.as; can = j.can; rev = j.rev;
      if (newRole && !everything) return load(true);
      if (everything) { server = {}; have = {}; snap = {}; }
      Object.assign(have, j.revs);
      Object.assign(older, j.older);
      if (loaded && !everything && !Object.keys(j.data || {}).length) return;
      Object.assign(server, j.data);
      show({ role: role, as: as, can: can, first: !loaded, kioskStatus: j.kioskStatus, older: older });
    }
    /** Gives the page the Sheet's data with this device's unsent changes on top. */
    function show(info) {
      var data = copy(server);
      outbox.all().filter(canSend).forEach(function (s) {
        Object.keys(s.changes).forEach(function (t) { if (data[t]) applyOps(data[t], s.changes[t], t); });
      });
      o.write(data, info);
      // The saved copy is what the page holds after tidying, so tidying alone isn't sent back.
      var cur = o.read();
      snap = {};
      Object.keys(server).forEach(function (t) { snap[t] = rowTexts(cur[t] || []); });
      loaded = true;
      if (o.after) o.after(info);
      if (info.first || (shown === 'offline' && !outbox.all().length)) status('ok');
    }

    // Checking for other people's changes: often while the page is in use, less when it is idle,
    // and not at all while it is hidden.
    function pollGap() {
      var base = o.interval || 30000, idle = Date.now() - lastTouch;
      return idle < 120000 ? base : idle < 600000 ? Math.max(base, 60000) : Math.max(base, 180000);
    }
    function schedulePoll() { clearTimeout(pollTimer); pollTimer = setTimeout(poll, pollGap()); }
    function poll() {
      schedulePoll();
      if (document.hidden || !loaded) return;
      lastPoll = Date.now();
      enqueue(async function () {
        try { await load(false); } catch (e) {
          if (e.auth) { if (o.onAuth) o.onAuth(e); } else status('offline');
          return;
        }
        capture();
        if (nextSave()) await flush();
      });
    }
    function touched() {
      lastTouch = Date.now();
      if (lastTouch - lastPoll > (o.interval || 30000)) poll();
    }
    schedulePoll();
    ['pointerdown', 'keydown'].forEach(function (n) { addEventListener(n, touched, { passive: true, capture: true }); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) capture(); else { lastTouch = Date.now(); poll(); }
    });
    addEventListener('online', function () { failures = 0; if (loaded) enqueue(flush); });
    addEventListener('pagehide', capture);
    addEventListener('beforeunload', function (e) {
      capture();
      if (inMemory && inMemory.length) { e.preventDefault(); e.returnValue = ''; } // couldn't be kept on the device
    });
    photos.tidy();

    function start() {
      return enqueue(async function () {
        await load(true);
        if (nextSave()) enqueue(flush); else showWaiting();
      });
    }
    return {
      start: start,
      reload: start,
      changed: function () { if (!loaded) return; clearTimeout(saveTimer); saveTimer = setTimeout(function () { enqueue(flush); }, 400); },
      loadOlder: function (t, from) {
        if (!since[t]) return Promise.resolve();
        if (from) since[t] = from; else delete since[t];
        delete older[t];
        have[t] = 0;
        return enqueue(function () { return load(false); });
      },
      role: function () { return role; },
      /** May this device change this area? The areas are the words in ACCESS in Code.gs. */
      can: function (area) { return can ? can.indexOf(area) >= 0 : role === 'exec'; }
    };
  }

  // ── Photos (saved in a Google Drive folder) ───────────────────────────────
  /** The address to show a photo from. Lists can ask for a smaller one, such as photoSrc(p, 200). */
  function photoSrc(v, width) { return /^drive:/.test(v || '') ? 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(v.slice(6)) + '&sz=w' + (width || 1000) : v; }
  // If Drive won't show the photo directly, ask the hub for it. Photos still waiting to be
  // sent come from this device.
  window.thPhotoFallback = function (img) {
    var src = img.getAttribute('src') || '', m = /[?&]id=([^&]+)/.exec(src), small = /[?&]sz=w([1-3]?\d{1,2})$/.test(src);
    var waiting = /^local:/.test(src);
    if ((!m && !waiting) || img.dataset.fb) return;
    img.dataset.fb = '1';
    var get = waiting ? photos.get(src.slice(6)) : call('photoData', { id: decodeURIComponent(m[1]), small: small });
    get.then(function (j) { img.src = j.data; }).catch(function () { img.alt = 'Photo unavailable'; });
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
    signOut: function () { ls.set('th.code', ''); },
    /** Signs out here, and tells the hub to forget an officer's sign-in too. */
    leave: function () {
      var code = ls.get('th.code');
      ls.set('th.code', '');
      if (!/^S-/.test(code)) return Promise.resolve();
      return Promise.race([call('signOut', {}, { code: code, kiosk: '' }).catch(function () {}), new Promise(function (r) { setTimeout(r, 3000); })]);
    }
  };
})();
