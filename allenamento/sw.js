// Cambia V a ogni modifica: i telefoni scaricano la nuova versione e la usano dall'apertura successiva.
const V='athlete-v1';
const FILES=['./','index.html','style.css','app.js','font.woff2','manifest.webmanifest','icons/180.png','icons/192.png','icons/512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('athlete-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
// prima la cache: in palestra si apre subito anche senza campo
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));
});
