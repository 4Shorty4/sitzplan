/* Immer direkt beim Server nachfragen, sonst liefert der Browser nach einer Änderung bis zu zehn Minuten lang die alte Seite */
const frisch=u=>new Request(u,{cache:'no-cache',credentials:'same-origin'});
/* Sitzplan: hält die App für den Betrieb ohne Internet bereit. Es werden nur die Programmdateien gespeichert, keine Schülerdaten. */
const CACHE='sitzplan-3-1-1';
const DATEIEN=['./','index.html','manifest.webmanifest','icon-180.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>Promise.all(DATEIEN.map(d=>c.add(frisch(d)).catch(()=>{})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE&&n.startsWith('sitzplan-')).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE),alt=await c.match(r,{ignoreSearch:true}),netz=fetch(frisch(r.url)).then(a=>{if(a.ok)c.put(r,a.clone());return a;});
    if(!alt)return netz;
    netz.catch(()=>{});
    return Promise.race([netz.catch(()=>alt),new Promise(ok=>setTimeout(()=>ok(alt),2500))]);
  })());
});
