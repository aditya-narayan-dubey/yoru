const version="yoru-public-v1";
const assets=["/offline.html","/moon.svg","/manifest.webmanifest","/icon-192.png","/icon-512.png"];
self.addEventListener("install",event=>event.waitUntil(caches.open(version).then(cache=>cache.addAll(assets))));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
  for(const k of await caches.keys()) if(k.startsWith("yoru-public-")&&k!==version) await caches.delete(k);
  await clients.claim();
})()));
self.addEventListener("fetch",event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=="GET"||url.origin!==location.origin) return;
  if(req.mode==="navigate") event.respondWith(fetch(req).catch(()=>caches.match("/offline.html")));
  else if(assets.includes(url.pathname)) event.respondWith(caches.match(req).then(hit=>hit||fetch(req)));
});
self.addEventListener("notificationclick",event=>{
  event.notification.close();
  event.waitUntil(clients.openWindow("/#series/"+encodeURIComponent(event.notification.data)));
});