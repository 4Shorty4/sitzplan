/* Sitzplan: hält die App für den Betrieb ohne Internet bereit. Es werden nur die Programmdateien gespeichert, keine Schülerdaten.
   Bei jeder Änderung an der App hier und in teile/kern.js die Versionsnummer hochzählen. */
const V='3.26',CACHE='sitzplan-'+V.replace('.','-');
const TEILE=['stil.css','kern.js','sitzplan.js','stundenplan.js','ampel.js','dashboard.js','titelseite.js','schueler.js','raeume.js','uebergang.js','karte.js','drehen.js','landschaft.js','daten.js','gruppe.js','netz.js','wand.js','tafelbild.js','tische.js','uebersicht.js','onedrive.js','start.js'].map(d=>'teile/'+d+'?v='+V),DAZU=['manifest.webmanifest','icon-180.png','icon-512.png'];
/* Immer direkt beim Server holen, sonst liefert der Browser nach einer Änderung bis zu zehn Minuten lang die alte Datei */
const frisch=u=>new Request(u,{cache:'no-cache',credentials:'same-origin'});
/* Alles oder nichts: Erst wenn jeder Teil der neuen Version da ist, löst sie die alte ab. So passen die Teile immer zusammen. */
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE),seite=await fetch(frisch('index.html'));if(!seite.ok||!(await seite.clone().text()).includes('?v='+V+'"'))throw Error('Die neue Seite ist noch nicht da');
  await Promise.all(TEILE.map(d=>c.add(frisch(d))));await Promise.all(DAZU.map(d=>c.add(frisch(d)).catch(()=>{})));
  await c.put('./',seite.clone());await c.put('index.html',seite);await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE&&n.startsWith('sitzplan-')).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(caches.open(CACHE).then(c=>r.mode==='navigate'?c.match('./'):c.match(r)).then(a=>a||fetch(r)));
});
