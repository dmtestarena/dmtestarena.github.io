/* Terrey Hills Hub: small tools used by more than one page, all under the name Hub.
   Talking to the brigade's Google backend, and the access code prompt, are in api.js. */
(function () {
  'use strict';

  const byId = id => document.getElementById(id);

  // ── Text ──────────────────────────────────────────────────────────────────

  const HTML_CODES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  /** Makes text safe to put in a page, so nothing anyone types can run as code. */
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => HTML_CODES[c]);

  /**
   * Builds HTML from a template: html`<p>${esc(name)}</p>`. Line breaks and indents in the
   * template are left out, lists are joined, and false, null and undefined show nothing.
   * It does not make text safe: put esc() around anything a person typed.
   */
  function html(parts, ...values) {
    const show = v => Array.isArray(v) ? v.join('') : v === false || v === null || v === undefined ? '' : String(v);
    return parts.map((part, i) => part.replace(/\n\s*/g, '') + (i < values.length ? show(values[i]) : '')).join('');
  }

  /** Shows a short message at the bottom of the screen. The page needs <div id="toast">. */
  function toast(text, ms = 2600) {
    const box = byId('toast');
    box.textContent = text;
    box.style.display = 'block';
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { box.style.display = 'none'; }, ms);
  }

  /** An ID for a new record: the time in milliseconds, moved on if that one was just used. */
  let lastId = 0;
  const newId = () => (lastId = Math.max(lastId + 1, Date.now()));

  // ── Redrawing part of a page ──────────────────────────────────────────────

  /**
   * Makes a box match new HTML by changing only what is different. What someone is typing, the
   * keyboard position, the scrolling and any sections someone opened stay as they are.
   * Things in a list are recognised by id, data-key, or data-a with data-x.
   */
  function update(box, markup) {
    const focused = document.activeElement, next = document.createElement('template');
    next.innerHTML = markup;
    matchChildren(box, next.content);
    if (focused !== document.activeElement && box.contains(focused)) focused.focus({ preventScroll: true });
  }
  function keyOf(node) {
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    return node.id || node.dataset.key || (node.dataset.a ? node.dataset.a + '|' + (node.dataset.x || '') : '');
  }
  function matchChildren(old, next) {
    const wanted = [...next.childNodes], keys = new Set(wanted.map(keyOf));
    [...old.childNodes].forEach(node => { if (keyOf(node) && !keys.has(keyOf(node))) node.remove(); });
    let here = old.firstChild;
    wanted.forEach(want => {
      const key = keyOf(want), same = node => node.nodeName === want.nodeName && keyOf(node) === key;
      let match = here;
      while (match && !same(match)) match = key ? match.nextSibling : null;
      if (!match) { old.insertBefore(want, here); return; }
      if (match === here) here = here.nextSibling; else old.insertBefore(match, here);
      matchNode(match, want);
    });
    while (here) { const extra = here; here = here.nextSibling; extra.remove(); }
  }
  function matchNode(old, next) {
    if (old.nodeType !== Node.ELEMENT_NODE) { if (old.data !== next.data) old.data = next.data; return; }
    // The same photo, already fetched another way because Drive wouldn't show it: see thPhotoFallback in api.js
    if (old.dataset.fb && old.dataset.photo && old.dataset.photo === next.dataset.photo) return;
    const isField = /^(INPUT|SELECT|TEXTAREA)$/.test(old.nodeName), keep = isField && isEdited(old);
    if (old.nodeName === 'DETAILS') next.open = old.open;
    [...old.attributes].forEach(a => { if (!next.hasAttribute(a.name)) old.removeAttribute(a.name); });
    [...next.attributes].forEach(a => { if (old.getAttribute(a.name) !== a.value) old.setAttribute(a.name, a.value); });
    matchChildren(old, next);
    if (isField && !keep) resetField(old);
  }

  const startingOption = select => Math.max(0, [...select.options].findIndex(o => o.defaultSelected));
  const isTick = field => field.type === 'checkbox' || field.type === 'radio';
  /** Has someone changed this form field since the page filled it in? */
  function isEdited(field) {
    if (field.nodeName === 'SELECT') return field.options.length > 0 && field.selectedIndex !== startingOption(field);
    return isTick(field) ? field.checked !== field.defaultChecked : field.value !== field.defaultValue;
  }
  function resetField(field) {
    if (!isEdited(field)) return;
    if (field.nodeName === 'SELECT') field.selectedIndex = startingOption(field);
    else if (isTick(field)) field.checked = field.defaultChecked;
    else field.value = field.defaultValue;
  }

  // ── Dates and times ───────────────────────────────────────────────────────
  // Always Sydney time, daylight saving included, whatever the phone or iPad is set to.
  // Days are kept as text like "2027-03-14", the way the Sheet stores them.

  const TIME_ZONE = 'Australia/Sydney';
  const pad = n => String(n).padStart(2, '0');
  const partsFormat = new Intl.DateTimeFormat('en-AU', {
    timeZone: TIME_ZONE, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'
  });

  /** A moment as Sydney clock readings: { year: '2027', month: '03', day: '14', hour: '19', ... } */
  function sydneyParts(date) {
    return Object.fromEntries(partsFormat.formatToParts(date).map(p => [p.type, p.value]));
  }
  /** The day in Sydney, such as "2027-03-14". */
  function ymd(date = new Date()) {
    const p = sydneyParts(date);
    return p.year + '-' + p.month + '-' + p.day;
  }
  /** The time in Sydney, such as "19:05". */
  function hm(date = new Date()) {
    const p = sydneyParts(date);
    return p.hour + ':' + p.minute;
  }
  /** Adds days to a day written as text. */
  function addDays(day, n) {
    const [y, m, d] = day.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
  }
  /** The moment a Sydney clock showed this date and time. */
  function fromSydney(year, month, day, hour = 0, minute = 0) {
    const wanted = Date.UTC(year, month - 1, day, hour, minute);
    let moment = wanted;
    // The gap to world time depends on daylight saving, so correct it and check once more.
    for (let i = 0; i < 2; i++) {
      const p = sydneyParts(new Date(moment));
      moment += wanted - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
    }
    return new Date(moment);
  }
  /** Writes a moment for people to read. Options are the browser's own, such as { hour: 'numeric' }. */
  const timeText = (date, options) => date.toLocaleTimeString('en-AU', { ...options, timeZone: TIME_ZONE });
  const dateText = (date, options) => date.toLocaleDateString('en-AU', { ...options, timeZone: TIME_ZONE });

  // ── Pop-ups ───────────────────────────────────────────────────────────────

  const CAN_FOCUS = 'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]';

  let openDialogs = []; // the last one is on top, such as a photo opened from a pop-up
  document.addEventListener('keydown', e => {
    const top = openDialogs[openDialogs.length - 1];
    if (top && e.key === 'Escape') top.close();
    if (top && e.key === 'Tab') top.keepTabInside(e);
  });

  /**
   * Opens and closes a pop-up by adding the class "on". While it is open, Tab stays inside it and
   * Escape closes it. Closing it puts the keyboard back on whatever opened it.
   */
  function dialog(box) {
    let openedFrom = null;
    const isOpen = () => box.classList.contains('on');

    function open(from, focusOn) {
      openedFrom = from || document.activeElement;
      box.classList.add('on');
      openDialogs = openDialogs.filter(d => d !== me).concat(me);
      if (focusOn) focusOn.focus();
    }
    function close() {
      if (!isOpen()) return;
      box.classList.remove('on');
      openDialogs = openDialogs.filter(d => d !== me);
      if (openedFrom && openedFrom.isConnected) openedFrom.focus();
    }
    function keepTabInside(e) {
      const all = [...box.querySelectorAll(CAN_FOCUS)].filter(el => el.offsetParent !== null);
      if (!all.length) return;
      const first = all[0], last = all[all.length - 1], here = document.activeElement;
      if (e.shiftKey && (here === first || !box.contains(here))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (here === last || !box.contains(here))) { e.preventDefault(); first.focus(); }
    }
    const me = { close, keepTabInside };
    return { open, close, isOpen };
  }

  // ── Photos ────────────────────────────────────────────────────────────────

  /** Makes a photo from the camera small enough to send: at most maxSize dots on its long side. */
  async function shrinkPhoto(file, maxSize) {
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const scale = Math.min(1, maxSize / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.naturalWidth * scale);
      canvas.height = Math.round(image.naturalHeight * scale);
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.7);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  // ── Opening without signal ────────────────────────────────────────────────
  // sw.js keeps a copy of the site on this device. updateViaCache makes the browser always ask for the latest sw.js.
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {}); // the site still works without it
  }

  window.Hub = { byId, esc, html, toast, newId, update, isEdited, pad, ymd, hm, addDays, fromSydney, timeText, dateText, dialog, shrinkPhoto };
})();
