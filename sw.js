/* Abre soma sin internet. Siempre intenta la red primero, así las mejoras llegan solas. */
const CACHE='soma-v3',FILES=['./','index.html','manifest.webmanifest','iconos/icon-192.png','iconos/icon-512.png','iconos/apple-touch-icon.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('soma-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(self.registration.scope))return;
 /* Se guarda sin parámetros para no acumular una copia por cada dirección. */
 const key=u.origin+u.pathname;
 const net=fetch(e.request).then(async r=>{if(r.ok)await (await caches.open(CACHE)).put(key,r.clone());return r});
 e.waitUntil(net.catch(()=>{}));
 /* Con señal débil no se espera: a los 2.5 s abre la copia guardada y la nueva queda para la próxima. */
 e.respondWith(caches.match(key).then(saved=>{if(!saved)return net.catch(()=>Response.error());
  return Promise.race([net.then(r=>r.ok?r:saved,()=>saved),new Promise(done=>setTimeout(done,2500,saved))])}))});
