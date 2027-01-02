const APP_VERSION = 'v1.0.0-dev';
const CACHE_NAME = 'fafa-bakery-v7';

// Populated automatically during `vite build` with the actual hashed JS/CSS bundles and static files.
const BUILD_PRECACHE_ASSETS = [];

const CORE_ASSETS = [
  '/',
  '/index.html',
  '/offline.html',
  '/manifest.json',
  '/privacy-policy.html',
  '/icon.svg',
  '/apple-touch-icon.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/icon-maskable-512x512.png',
];

const STATIC_ASSET_REGEX = /\.(?:js|mjs|css|png|jpg|jpeg|webp|gif|svg|ico|woff|woff2|ttf|otf)$/i;

function extractAppShellAssetsFromHtml(html) {
  const discovered = [];
  const attrRegex = /<(?:script|link)\b[^>]*\b(?:src|href)=["'](\/[^"'?#]+(?:\?[^"']*)?)["'][^>]*>/gi;
  let match = attrRegex.exec(html);
  while (match) {
    const assetPath = match[1];
    if (
      assetPath &&
      !assetPath.startsWith('//') &&
      !assetPath.startsWith('/.well-known/') &&
      !assetPath.startsWith('/@') &&
      !assetPath.startsWith('/src/') &&
      (assetPath.startsWith('/assets/') ||
        assetPath.startsWith('/icons/') ||
        assetPath === '/manifest.json' ||
        STATIC_ASSET_REGEX.test(assetPath))
    ) {
      discovered.push(assetPath);
    }
    match = attrRegex.exec(html);
  }
  return discovered;
}

function buildInlineOfflineFallbackResponse() {
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="theme-color" content="#231712" />
  <title>Offline — Fafa Bakery</title>
  <style>
    body{margin:0;min-height:100dvh;display:flex;align-items:center;justify-content:center;background:#231712;color:#FFFBF5;font-family:system-ui,-apple-system,sans-serif;padding:24px;box-sizing:border-box}
    .card{max-width:360px;width:100%;background:#FFFBF5;color:#2B1D16;border-radius:24px;padding:28px 22px;text-align:center;box-shadow:0 20px 48px rgba(0,0,0,.35)}
    h1{margin:0 0 8px;font-size:22px}
    p{margin:0 0 20px;font-size:14px;line-height:1.5;color:#6E5246}
    button{width:100%;min-height:48px;border:0;border-radius:14px;background:#D94668;color:#fff;font-size:15px;font-weight:700;cursor:pointer}
  </style>
</head>
<body>
  <main class="card">
    <h1>Fafa Bakery is Offline</h1>
    <p>Reconnect briefly to download the kitchen files, then tap Retry. Your local saves are safe.</p>
    <button type="button" onclick="window.location.reload()">Offline — Retry</button>
  </main>
</body>
</html>`;
  return new Response(html, {
    status: 503,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

async function cacheUrl(cache, url) {
  try {
    const request = new Request(url, { cache: 'reload', credentials: 'same-origin' });
    const response = await fetch(request);
    if (response && response.ok && (response.type === 'basic' || response.type === 'cors')) {
      await cache.put(url, response.clone());
      return response;
    }
  } catch {
    // Ignore individual non-critical precache errors
  }
  return null;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const urlsToPrecache = new Set([...CORE_ASSETS, ...BUILD_PRECACHE_ASSETS]);

      // Fetch and store the latest app shell (/index.html) bypassing HTTP cache, then discover referenced JS/CSS bundles
      const indexResponse = await cacheUrl(cache, '/index.html');
      if (indexResponse) {
        await cache.put('/', indexResponse.clone());
        try {
          const htmlText = await indexResponse.clone().text();
          for (const discoveredUrl of extractAppShellAssetsFromHtml(htmlText)) {
            urlsToPrecache.add(discoveredUrl);
          }
        } catch {
          // Ignore HTML parsing errors
        }
      }

      urlsToPrecache.delete('/');
      urlsToPrecache.delete('/index.html');
      urlsToPrecache.delete('/version.json');
      urlsToPrecache.delete('/precache-manifest.json');
      urlsToPrecache.delete('/sw.js');

      await Promise.allSettled(
        Array.from(urlsToPrecache).map((url) => cacheUrl(cache, url))
      );
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data) return;

  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  if (data.type === 'GET_VERSION' && event.ports && event.ports[0]) {
    event.ports[0].postMessage({
      version: APP_VERSION,
      cacheName: CACHE_NAME,
    });
  }
});

async function matchFromCache(request, pathname, ignoreSearch = false) {
  const cache = await caches.open(CACHE_NAME);
  const exact = await cache.match(request, { ignoreSearch });
  if (exact) return exact;
  if (pathname) {
    const byPath = await cache.match(pathname, { ignoreSearch: true });
    if (byPath) return byPath;
  }
  return null;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Safely ignore all non-GET requests
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Never intercept non-http(s) requests, platform paths, assetlinks, version probes, or Vite dev-server modules
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (
    url.pathname === '/sw.js' ||
    url.pathname === '/version.json' ||
    url.pathname === '/precache-manifest.json' ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/__/') ||
    url.pathname.startsWith('/_/') ||
    url.pathname.startsWith('/.well-known/') ||
    url.pathname.startsWith('/@vite') ||
    url.pathname.startsWith('/@react-refresh') ||
    url.pathname.startsWith('/node_modules/') ||
    (url.pathname.startsWith('/src/') && !url.pathname.startsWith('/src/assets/'))
  ) {
    return;
  }

  // Cross-origin requests: cache-first for Google Fonts (safe offline fallback), ignore all other origins
  if (url.origin !== self.location.origin) {
    if (
      url.hostname === 'fonts.googleapis.com' ||
      url.hostname === 'fonts.gstatic.com'
    ) {
      event.respondWith(
        (async () => {
          try {
            const cache = await caches.open(CACHE_NAME);
            const cached = await cache.match(request);
            if (cached) return cached;
            const response = await fetch(request);
            if (response && (response.ok || response.type === 'opaque')) {
              cache.put(request, response.clone()).catch(() => {});
            }
            return response;
          } catch {
            return new Response('', {
              status: 503,
              statusText: 'Offline',
              headers:
                url.hostname === 'fonts.googleapis.com'
                  ? { 'Content-Type': 'text/css; charset=utf-8' }
                  : undefined,
            });
          }
        })()
      );
    }
    return;
  }

  // 1. HTML / Navigation requests & index.html: Network-first (bypassing browser HTTP cache) with safe offline fallback
  const isNavigation =
    request.mode === 'navigate' ||
    request.destination === 'document' ||
    url.pathname === '/' ||
    url.pathname === '/index.html';

  if (isNavigation) {
    event.respondWith(
      (async () => {
        try {
          const networkRequest = new Request(request.url, {
            cache: 'no-cache',
            credentials: 'same-origin',
            redirect: 'follow',
          });
          const response = await fetch(networkRequest);
          if (response && response.ok && response.type === 'basic') {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, response.clone()).catch(() => {});
            if (url.pathname === '/' || url.pathname === '/index.html') {
              cache.put('/index.html', response.clone()).catch(() => {});
              cache.put('/', response.clone()).catch(() => {});
            }
            return response;
          }
          if (response && response.status < 500) {
            return response;
          }
        } catch {
          // Network unavailable — serve cached app shell
        }

        const cachedExact = await matchFromCache(request, url.pathname, true);
        if (cachedExact) return cachedExact;

        const cachedIndex = await matchFromCache('/index.html', '/', true);
        if (cachedIndex) return cachedIndex;

        const cachedOffline = await matchFromCache('/offline.html', '/offline.html', true);
        if (cachedOffline) return cachedOffline;

        return buildInlineOfflineFallbackResponse();
      })()
    );
    return;
  }

  // 2. Web App Manifest: Network-first so icon/display updates propagate without reinstalling
  if (url.pathname === '/manifest.json') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(new Request(request.url, { cache: 'no-cache', credentials: 'same-origin' }));
          if (response && response.ok && response.type === 'basic') {
            const cache = await caches.open(CACHE_NAME);
            cache.put('/manifest.json', response.clone()).catch(() => {});
            return response;
          }
        } catch {
          // Offline — fall back to cached manifest
        }
        const cached = await matchFromCache(request, '/manifest.json', true);
        return cached || new Response('', { status: 503, statusText: 'Offline' });
      })()
    );
    return;
  }

  // 3. Hashed static assets & media (JS, CSS, images, icons, fonts): Cache-first
  const isStaticAsset =
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.startsWith('/src/assets/') ||
    STATIC_ASSET_REGEX.test(url.pathname);

  if (isStaticAsset) {
    event.respondWith(
      (async () => {
        const cached = await matchFromCache(request, url.pathname, false);
        if (cached) return cached;

        try {
          const response = await fetch(request);
          if (response && response.ok && (response.type === 'basic' || response.type === 'cors')) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, response.clone()).catch(() => {});
            if (!url.search) {
              cache.put(url.pathname, response.clone()).catch(() => {});
            }
          }
          return response;
        } catch {
          return new Response('', { status: 503, statusText: 'Offline' });
        }
      })()
    );
    return;
  }

  // 4. Other same-origin GET requests: Network-first with cached fallback
  event.respondWith(
    (async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok && response.type === 'basic') {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, response.clone()).catch(() => {});
        }
        return response;
      } catch {
        const cached = await matchFromCache(request, url.pathname, false);
        return cached || new Response('', { status: 503, statusText: 'Offline' });
      }
    })()
  );
});
