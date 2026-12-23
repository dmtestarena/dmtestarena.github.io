/* Terrey Hills Hub: small tools used by more than one page, all under the name Hub.
   Talking to the brigade's Google backend, and the access code prompt, are in api.js. */
(function () {
  'use strict';

  const byId = id => document.getElementById(id);

  // ── Text ──────────────────────────────────────────────────────────────────

  const HTML_CODES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  /** Makes text safe to put in a page, so nothing anyone types can run as code. */
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => HTML_CODES[c]);

  /** Shows a short message at the bottom of the screen. The page needs <div id="toast">. */
  function toast(text, ms = 2600) {
    const box = byId('toast');
    box.textContent = text;
    box.style.display = 'block';
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { box.style.display = 'none'; }, ms);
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
      if (focusOn) focusOn.focus();
    }
    function close() {
      if (!isOpen()) return;
      box.classList.remove('on');
      if (openedFrom && openedFrom.isConnected) openedFrom.focus();
    }
    function keepTabInside(e) {
      const all = [...box.querySelectorAll(CAN_FOCUS)].filter(el => el.offsetParent !== null);
      if (!all.length) return;
      const first = all[0], last = all[all.length - 1], here = document.activeElement;
      if (e.shiftKey && (here === first || !box.contains(here))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (here === last || !box.contains(here))) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', e => {
      if (!isOpen()) return;
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') keepTabInside(e);
    });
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

  window.Hub = { byId, esc, toast, pad, ymd, hm, addDays, fromSydney, timeText, dateText, dialog, shrinkPhoto };
})();
