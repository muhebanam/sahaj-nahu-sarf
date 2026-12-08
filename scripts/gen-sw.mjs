// বিল্ডের পরে চলে: dist/ ফোল্ডারের সব ফাইলের তালিকা নিয়ে অফলাইন service worker (dist/sw.js) তৈরি করে।
import { readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';

const DIST = 'dist';
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else files.push(relative(DIST, p).split('\\').join('/'));
  }
})(DIST);

const hash = createHash('sha1');
for (const f of files.sort()) hash.update(f).update(readFileSync(join(DIST, f)));
const version = hash.digest('hex').slice(0, 10);

// পাতাগুলো ফোল্ডার-URL হিসেবে (lesson/x/index.html -> lesson/x/)
const urls = files
  .filter((f) => f !== 'sw.js' && !f.endsWith('.map') && !f.endsWith('.woff'))
  .map((f) => (f === 'index.html' ? './' : f.endsWith('/index.html') ? f.slice(0, -'index.html'.length) : f));

const sw = `// স্বয়ংক্রিয়ভাবে তৈরি — হাতে এডিট করবেন না (scripts/gen-sw.mjs দেখুন)
const CACHE = 'sns-${version}';
const PRECACHE = ${JSON.stringify(urls)};

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('sns-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // পাতা: আগে নেটওয়ার্ক, না পেলে ক্যাশ (অফলাইন)
    e.respondWith(
      fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./404.html') || caches.match('./'))),
    );
    return;
  }
  // অন্যান্য ফাইল: আগে ক্যাশ, না পেলে নেটওয়ার্ক
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    })),
  );
});
`;
writeFileSync(join(DIST, 'sw.js'), sw);
console.log(`sw.js তৈরি হয়েছে: ${urls.length}টি ফাইল প্রি-ক্যাশ, সংস্করণ ${version}`);
