/* 양심우산 오프라인 저장 (서비스 워커)
   앱 파일을 아이패드에 저장해 두고, WiFi가 없을 때도 저장본으로 연다.
   인터넷이 될 때는 뒤에서 새 버전을 받아 두었다가 다음에 열 때 쓴다.
   앱을 고쳐서 다시 올렸다면 아래 VERSION 숫자를 올려 주세요. */
const VERSION = 'v8';
const CACHE = 'yangsim-ipad-' + VERSION;
const FILES = ['./', './index.html', './privacy.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './icon-512-maskable.png', './school-emblem.png', './school-emblem-800.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('yangsim-ipad-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true })
      || (req.mode === 'navigate' ? await cache.match('./index.html') : undefined);
    const fresh = fetch(req).then(res => {
      if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    }).catch(() => undefined);
    if (hit) { event.waitUntil(fresh); return hit; }
    const res = await fresh;
    return res || new Response('오프라인 상태예요. 인터넷에 연결된 상태로 한 번 열어 주세요.',
      { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  })());
});
