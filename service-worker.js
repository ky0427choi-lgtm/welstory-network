const CACHE_NAME = 'welstory-v1';
const ASSETS = [
    'index.html',
    'style.css',
    'app.js',
    'recipes_db.js',
    'icon_fsc1.svg'
];

self.addEventListener('install', (e) => {
    e.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener('fetch', (e) => {
    e.respondWith(caches.match(e.request).then(res => res || fetch(e.request)));
});
