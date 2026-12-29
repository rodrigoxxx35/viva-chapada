// Página: rede primeiro (atualizações chegam), cópia salva se estiver sem internet.
// Bibliotecas do CDN e ícones: cópia salva primeiro. Supabase e mapa não são guardados.
const C='vc-v2',P='vc-pack',LIBS='https://cdn.jsdelivr.net/'
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(async c=>{await c.addAll(['/','/manifest.webmanifest','/icon-192.png'])
await Promise.all(['npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js','npm/leaflet@1.9.4/dist/leaflet.js','npm/leaflet@1.9.4/dist/leaflet.css'].map(p=>c.add(LIBS+p).catch(()=>{})))}))})
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!==P).map(x=>caches.delete(x)))).then(()=>clients.claim())))
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url)
if(r.method!=='GET')return
if(u.pathname.includes('/storage/v1/object/public/photos/')){e.respondWith(caches.open(P).then(c=>c.match(r.url)).then(m=>m||fetch(r)));return}
const save=res=>{if(res.ok){const copy=res.clone();caches.open(C).then(c=>c.put(r.mode==='navigate'?'/':r,copy))}return res}
if(r.mode==='navigate')e.respondWith(fetch(r).then(save).catch(()=>caches.match('/')))
else if(r.url.startsWith(LIBS)||(u.origin===location.origin))e.respondWith(caches.match(r).then(m=>m||fetch(r).then(save)))
})
