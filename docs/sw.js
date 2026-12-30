// Only cache the known public shell. No query strings, blobs, images from
// the user's device or requests beyond this static folder are stored here.
const scope = self.registration.scope
const prefix = 'tappostcard:' + scope + ':'
const cacheKey = prefix + 'qT7mHFs23K/WQS6r'
const assets = [
  'index.html',
  'manifest.webmanifest',
  'icon.svg',
  'app-192.png',
  'app-512.png',
  'app-maskable.png',
].map(name => new URL(name, scope).href)
self.addEventListener('install', event => {
  event.waitUntil(
    caches
      .open(cacheKey)
      .then(cache => cache.addAll(assets.map(url => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  )
})
self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys =>
        Promise.all(
          keys.filter(key => key.startsWith(prefix) && key !== cacheKey).map(key => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})
self.addEventListener('fetch', event => {
  const resource = new URL(event.request.url)
  resource.hash = ''
  if (event.request.mode === 'navigate') resource.search = ''
  const url = resource.href === scope ? assets[0] : resource.href
  if (event.request.method !== 'GET' || !assets.includes(url)) return
  event.respondWith(
    caches
      .open(cacheKey)
      .then(cache => cache.match(url))
      .then(hit => hit || fetch(event.request)),
  )
})
