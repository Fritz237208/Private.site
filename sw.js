/* ==========================================================
   PaperVault Service Worker
   Scope: app-shell offline support + installability ONLY.

   Deliberately does NOT cache:
   - Supabase calls (auth, database, edge functions) — payment
     status, subscription checks, and access control must
     always hit the network, never a stale cached response.
   - Fapshi payment flow.
   - R2 signed-download-URL fetches for exam PDFs — this is a
     separate decision (security tradeoff around the anti-leak/
     watermarking system) still being worked out. Do not add
     PDF caching here until that's settled.
   ========================================================== */

const CACHE_NAME = 'papervault-shell-v1';

const SHELL_FILES = [
  '/dashboard.html',
  '/favicon.ico',
  '/favicon-32.png',
  '/favicon-16.png',
  '/favicon-180.png',
  '/favicon-192.png'
];

// Hosts that must always go straight to the network, never cached.
const NEVER_CACHE_HOSTS = [
  'supabase.co',
  'fapshi'
];

function isNeverCache(url) {
  return NEVER_CACHE_HOSTS.some(host => url.includes(host))
    || url.includes('/functions/v1/'); // Supabase Edge Functions (fapshi-initiate, r2-storage, etc.)
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // Add files individually so one missing/renamed asset doesn't
      // fail the whole install (e.g. if a favicon path changes later).
      await Promise.allSettled(
        SHELL_FILES.map((file) => cache.add(file))
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(
        names
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Only handle GET — never intercept POST/PUT (form submits, API writes).
  if (request.method !== 'GET') return;

  const url = request.url;

  // Let payments, auth, database, and PDF-delivery requests pass straight
  // through to the network untouched.
  if (isNeverCache(url)) return;

  // Only handle same-origin requests; let cross-origin CDN scripts
  // (Google Fonts, pdf.js, Supabase client lib) go straight to network.
  if (new URL(url).origin !== self.location.origin) return;

  // Navigations (loading dashboard.html itself): network-first, so users
  // online always get the latest version, with cache as an offline fallback.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          return response;
        })
        .catch(() => caches.match('/dashboard.html'))
    );
    return;
  }

  // Other same-origin static assets (favicons, etc.): cache-first.
  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request))
  );
});
