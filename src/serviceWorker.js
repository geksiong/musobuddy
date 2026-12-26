/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Makes the app work offline. The build fills in the lists below and writes the result to sw.js
 * (see offlinePlugin in vite.config.ts).
 *
 * - A new version saves all its files before it takes over, so it is there completely or not at all.
 * - Pages come from the network first, so a new version shows up on the next visit.
 * - Only files of this app, web fonts and the chord database are kept. Scores that are opened from
 *   other sites always come from there.
 */

const VERSION = '__VERSION__';
/** The files of the app: [path, hash of the contents] */
const FILES = __FILES__;

// Other apps on the same site have caches too, so ours are recognized by their names.
const PREFIX = 'musobuddy-';
const CACHE_NAME = `${PREFIX}app-${VERSION}`;
const WEB_CACHE = `${PREFIX}web`;
const PAGE = new URL('./index.html', self.location).href;
const FILE_URLS = new Set(FILES.map(([path]) => new URL(path, self.location).href));
const FOLDER = new URL('./', self.location).href;

/** How long to wait for the network before showing the saved page */
const PAGE_TIMEOUT_MS = 4000;

const appCacheNames = async () => (await caches.keys()).filter(name => name.startsWith(`${PREFIX}app-`));

async function saveFile(cache, oldCaches, [path, hash]) {
  const url = new URL(path, self.location).href;
  // The build puts a hash in the names in assets/, so a file that has the same name is the same.
  if (path.startsWith('assets/')) {
    for (const old of oldCaches) {
      const saved = await old.match(url, { ignoreVary: true });
      if (saved) return cache.put(url, saved);
    }
  }
  // With `integrity`, this fails if the server still sends another version of the file.
  const response = await fetch(url, { integrity: hash, cache: path.startsWith('assets/') ? 'default' : 'reload' });
  if (!response.ok) throw new Error(`${response.status} for ${url}`);
  return cache.put(url, response);
}

self.addEventListener('install', event => {
  event.waitUntil(
    (async () => {
      const oldCaches = await Promise.all((await appCacheNames()).filter(name => name !== CACHE_NAME).map(name => caches.open(name)));
      const cache = await caches.open(CACHE_NAME);
      try {
        await Promise.all(FILES.map(file => saveFile(cache, oldCaches, file)));
      } catch (err) {
        // The browser tries again later. Until then the version before this one stays.
        await caches.delete(CACHE_NAME);
        throw err;
      }
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    (async () => {
      // Keep one earlier version for pages that are still open. The names are in the order in which they were made.
      const old = (await appCacheNames()).filter(name => name !== CACHE_NAME);
      await Promise.all(old.slice(0, -1).map(name => caches.delete(name)));
      // The first version of this file used this name.
      await caches.delete(`${PREFIX}v1`);
      await self.clients.claim();
    })()
  );
});

const savedPage = async () => (await caches.open(CACHE_NAME)).match(PAGE, { ignoreVary: true });

async function openPage(request) {
  const saved = await savedPage();
  // Ask the server, as the browser may have kept the page of an earlier version for some minutes.
  const fromNetwork = fetch(request, { cache: 'no-cache' });
  if (!saved) return fromNetwork;
  const timeout = new Promise(resolve => setTimeout(resolve, PAGE_TIMEOUT_MS));
  try {
    const response = await Promise.race([fromNetwork, timeout]);
    if (response && response.status < 500) return response;
  } catch {
    // Offline
  }
  fromNetwork.catch(() => {});
  return saved;
}

/** Files of the app that are not in the list, such as the character maps for PDFs, are saved when they are used. */
async function appFile(request) {
  const cache = await caches.open(CACHE_NAME);
  const saved = await cache.match(request, { ignoreVary: true });
  if (saved) return saved;
  // A page of the version before this one may still need its own files.
  for (const name of (await appCacheNames()).filter(name => name !== CACHE_NAME)) {
    const old = request.url.startsWith(`${FOLDER}assets/`) && (await (await caches.open(name)).match(request, { ignoreVary: true }));
    if (old) return old;
  }
  const response = await fetch(request);
  if (response.status === 200) await cache.put(request, response.clone()).catch(() => {});
  return response;
}

async function fromWeb(event, savedFirst) {
  const cache = await caches.open(WEB_CACHE);
  const { url } = event.request;
  const saved = await cache.match(url, { ignoreVary: true });
  if (saved && savedFirst) return saved;
  try {
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    if (response.status === 200) event.waitUntil(cache.put(url, response.clone()).catch(() => {}));
    return response;
  } catch (err) {
    if (saved) return saved;
    throw err;
  }
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('range')) return;

  if (request.mode === 'navigate') {
    const { origin, pathname } = new URL(request.url);
    if ([FOLDER, PAGE].includes(origin + pathname)) event.respondWith(openPage(request));
  } else if (request.url.startsWith('https://fonts.gstatic.com/')) {
    event.respondWith(fromWeb(event, true));
  } else if (
    request.url.startsWith('https://fonts.googleapis.com/') ||
    request.url.startsWith('https://raw.githubusercontent.com/tombatossals/chords-db/')
  ) {
    event.respondWith(fromWeb(event, false));
  } else if (FILE_URLS.has(request.url) || /^(assets|pdfjs|alphatab|fonts|icons)\//.test(request.url.slice(FOLDER.length)) && request.url.startsWith(FOLDER)) {
    event.respondWith(appFile(request));
  }
});

// A page asks whether its main script belongs to this version.
self.addEventListener('message', event => {
  if (event.data?.type === 'HAS_FILE') event.ports[0]?.postMessage(FILE_URLS.has(event.data.url));
});
