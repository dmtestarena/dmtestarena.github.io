/* Terrey Hills Hub: opens the pages when there is no signal (a "service worker").
   shared.js starts it. It must sit in the same folder as the pages.

   HOW IT WORKS
   1. It keeps a copy of every file in FILES on the device.
   2. With a connection, pages always come from the website, so new uploads to GitHub arrive by
      themselves. The kept copy is only used when the website can't be reached, is very slow, or
      has lost a file.
   3. The copy is replaced all together, never file by file, so an old page is not kept with a new script.
   4. It leaves everything on other addresses alone, apart from fonts. So nothing from the brigade's
      Sheet, no photo and no access code is ever kept here.

   IF YOU ADD A FILE TO THE WEBSITE, add its name to FILES. Nothing else needs changing for an upload. */
'use strict';

const FILES = [
  'index.html', 'hub.html', 'checks.html', 'hydrants.html', 'trails.html', 'calendar.html', 'weather.html', 'new-member.html', 'ops-tools.html', 'weather-board.html',
  'config.js', 'api.js', 'shared.js', 'shared.css', 'brigade-settings.js', 'calendar-upload.js', 'hydrants-data.js', 'trails-data.js',
  'leaflet.js', 'leaflet.css', 'logo.webp'
];
// Caches are shared by every site on the same github.io address, so these names say whose they are.
const SITE = 'terrey-hills-site ' + registration.scope, FONTS = 'terrey-hills-fonts ' + registration.scope;
const LAST_COPIED = 'last-copied'; // kept beside the files: when they were copied
const COPY_AGAIN_AFTER = 10 * 60 * 1000;
const PAGE_WAIT = 5000, FILE_WAIT = 10000; // how long to wait for the website when there is a copy to use

const fresh = { cache: 'no-cache' }; // ask the website whether the browser's own copy is still current
const wait = ms => new Promise(done => setTimeout(done, ms));
const openedFromCopy = new Set();    // pages that were opened from the kept copy

/** Copies the whole site. If any file is missing or fails, the old copy stays as it was. */
async function copySite() {
  const answers = await Promise.all(FILES.map(name => fetch(name, fresh)));
  if (!answers.every(answer => answer.ok && !answer.redirected)) throw new Error('Not every file could be copied');
  const bodies = await Promise.all(answers.map(answer => answer.blob())); // all downloaded before any is replaced
  const cache = await caches.open(SITE);
  await Promise.all(FILES.map((name, i) => cache.put(name, new Response(bodies[i], { headers: { 'Content-Type': answers[i].headers.get('Content-Type') || '' } }))));
  await cache.put(LAST_COPIED, new Response(String(Date.now())));
}
let copying = null;
async function copySiteIfOld() {
  const last = await (await caches.open(SITE)).match(LAST_COPIED);
  if (last && Math.abs(Date.now() - Number(await last.text())) < COPY_AGAIN_AFTER) return;
  copying = copying || copySite().finally(() => { copying = null; });
  await copying;
}

/** The kept copy of an address. "/" is the Home page, and GitHub also answers to "/hub" for hub.html. */
async function keptCopy(address) {
  let name = new URL(address).pathname.slice(new URL(registration.scope).pathname.length) || 'index.html';
  if (!name.includes('.')) name += '.html';
  return FILES.includes(name) ? (await caches.open(SITE)).match(name) : undefined;
}

async function answer(event) {
  const { request, resultingClientId, clientId } = event, isPage = request.mode === 'navigate';
  // A page opened from the copy gets its scripts from the copy too, so they match.
  if (!isPage && openedFromCopy.has(clientId)) {
    const kept = await keptCopy(request.url);
    if (kept) return kept;
  }
  const website = fetch(request, fresh);
  const inTime = await Promise.race([website.catch(() => null), wait(isPage ? PAGE_WAIT : FILE_WAIT)]);
  if (inTime && inTime.status < 400) {
    if (isPage) event.waitUntil(copySiteIfOld().catch(() => {})); // tried again on the next page
    return inTime;
  }
  const kept = await keptCopy(request.url);
  if (!kept) return website; // nothing to fall back on: keep waiting, or show the browser's own message
  if (isPage) openedFromCopy.add(resultingClientId);
  return kept;
}

/** Google's fonts, so pages look the same without signal. Used at once, and checked behind the scenes. */
async function font(event) {
  const { url } = event.request, cache = await caches.open(FONTS), kept = await cache.match(url);
  if (kept && url.includes('fonts.gstatic.com')) return kept; // these files never change
  const website = fetch(url, { credentials: 'omit' }).then(async response => {
    if (response.ok) await cache.put(url, response.clone());
    return response;
  });
  if (!kept) return website;
  event.waitUntil(website.catch(() => {}));
  return kept;
}

addEventListener('install', event => { skipWaiting(); event.waitUntil(copySite()); });
addEventListener('activate', event => event.waitUntil(clients.claim()));
addEventListener('fetch', event => {
  const { request } = event, address = new URL(request.url);
  if (request.method !== 'GET') return;
  if (request.url.startsWith(registration.scope)) event.respondWith(answer(event));
  else if (address.hostname === 'fonts.googleapis.com' || address.hostname === 'fonts.gstatic.com') event.respondWith(font(event));
});
