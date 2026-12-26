// 離線功能：第一次開啟時把整個網頁存進手機，之後先用手機裡的版本。版本號由 build.py 填入。
const VER = '827e052d', CACHE = 'mango-' + VER, FILES = ['manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil((async () => {
  const get = async u => { const r = await fetch(new Request(u, { cache: 'reload' })); if (!r.ok) throw Error(u + ' ' + r.status); return r; };
  const page = await get('./');
  // 網頁和 sw.js 版本不同（例如只上傳了其中一個檔案）就不安裝，保留手機裡原本能用的版本。
  if (!(await page.clone().text()).includes(`"ver":"${VER}"`)) throw Error('版本不一致');
  const c = await caches.open(CACHE); await c.put('./', page);
  await Promise.all(FILES.map(async f => c.put(f, await get(f))));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  // 同一個網域可能有其他網頁，只清除自己的舊版。
  for (const k of await caches.keys()) if (k.startsWith('mango-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), base = new URL('./', self.location).pathname;
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(base)) return;
  const f = u.pathname.slice(base.length), key = f === '' || f === 'index.html' ? './' : FILES.includes(f) ? f : null;
  if (key) e.respondWith((async () => (await caches.match(key, { cacheName: CACHE })) || fetch(e.request))());
});
