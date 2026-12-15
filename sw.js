const CACHE='frontiers-staged-v14'
const ASSETS=['./','./index.html','./world.js?v=14','./emblems.js?v=14','./tactics.js?v=14','./frontier-ui.js?v=14','./frontier-ui.css?v=14','./manifest.webmanifest','./icon.svg']
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)))
  self.skipWaiting()
})
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('frontiers-')&&k!==CACHE).map(k=>caches.delete(k)))))
  self.clients.claim()
})
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return
  e.respondWith(caches.match(e.request).then(c=>c||fetch(e.request)))
})
