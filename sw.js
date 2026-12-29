// Página: rede primeiro (atualizações chegam), cópia salva se estiver sem internet.
// Bibliotecas do CDN e ícones: cópia salva primeiro. Supabase e mapa não são guardados.
const C='vc-v1',LIBS='https://cdn.jsdelivr.net/'
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['/','/manifest.webmanifest','/icon-192.png'])))})
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())))
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url)
if(r.method!=='GET')return
const save=res=>{if(res.ok){const copy=res.clone();caches.open(C).then(c=>c.put(r.mode==='navigate'?'/':r,copy))}return res}
if(r.mode==='navigate')e.respondWith(fetch(r).then(save).catch(()=>caches.match('/')))
else if(r.url.startsWith(LIBS)||(u.origin===location.origin))e.respondWith(caches.match(r).then(m=>m||fetch(r).then(save)))
})
