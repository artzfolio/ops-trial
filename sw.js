 
const CACHE_NAME = 'client01-oms-shell-v154-c5-c6-c7-c8-c9-c10-c11-c12-c13-c14-c15-c16-c17-c18';
const OPTIONAL_FILES = ['./zxing_reader_3.1.4.js', './zxing_reader_3.1.4.wasm'];
const SHELL_FILES = ['./index.html', './manifest.json', './icon.svg'];

 
 
function fetchPathFor(key) { return key === './index.html' ? './' : key; }
function plainCopy(r) {
  if (!r.redirected) return Promise.resolve(r);
  return r.blob().then(function (body) { return new Response(body, { status: r.status, statusText: r.statusText, headers: r.headers }); });
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(SHELL_FILES.map(function (f) {
        return fetch(new Request(fetchPathFor(f), { cache: 'reload' })).then(function (r) { if (!r.ok) throw new Error('shell file ' + f + ' ' + r.status); return plainCopy(r).then(function (c) { return cache.put(f, c); }); });
      })).then(function () {
        return Promise.all(OPTIONAL_FILES.map(function (f) {
          return fetch(new Request(f, { cache: 'reload' })).then(function (r) { if (r.ok) return plainCopy(r).then(function (c) { return cache.put(f, c); }); }).catch(function () {});
        }));
      });
    }).then(function () { return self.skipWaiting(); })
  );
});

 
self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(names.filter(function (n) { return n !== CACHE_NAME; }).map(function (n) { return caches.delete(n); }));
    }).then(function () { return self.clients.claim(); })
  );
});

 
function cacheKeyFor(url) {
  var p;
  try { p = new URL(url).pathname; } catch (e) { return null; }
  var scopePath = new URL('./', self.location.href).pathname;
  if (p === scopePath || p === scopePath + 'index.html') return './index.html';
  var all = SHELL_FILES.concat(OPTIONAL_FILES);
  for (var i = 0; i < all.length; i++) { if (new URL(all[i], self.location.href).pathname === p) return all[i]; }
  return null;
}

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;    
  var url = event.request.url;
   
  if (url.indexOf(location.origin) !== 0) return;
  if (url.indexOf('supabase.co') !== -1) return;
  if (event.request.headers.has('authorization')) return;    
  if (/\/(rest|auth|functions|storage|realtime)\/v1\//.test(url)) return;

   
   
  event.respondWith(
    fetch(event.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(function (resp) {
       
      if (resp.redirected && event.request.mode === 'navigate' && resp.url && resp.url !== url) return Response.redirect(resp.url, 302);
      var key = cacheKeyFor(url);
      if (key && resp && resp.status === 200 && resp.type === 'basic' && (!resp.redirected || cacheKeyFor(resp.url) === key)) {
        var copy = resp.clone();
        event.waitUntil(plainCopy(copy).then(function (c) { return caches.open(CACHE_NAME).then(function (cache) { return cache.put(key, c); }); }).catch(function () {}));
      }
       
      if (key && resp.status >= 500) return caches.match(key, { ignoreSearch: true }).then(function (saved) { return saved || plainCopy(resp); });
      return plainCopy(resp);
    }).catch(function () {
      var key2 = cacheKeyFor(url);
      return caches.match(key2 || event.request, { ignoreSearch: true }).then(function (cached) {
        if (cached) return cached;
         
         
        if (/\.(js|wasm)(\?|$)/.test(url)) return Response.error();
        return caches.match('./index.html', { ignoreSearch: true });
      });
    })
  );
});
