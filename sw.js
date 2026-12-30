// Página: rede primeiro (atualizações chegam), cópia salva se estiver sem internet.
// Bibliotecas do CDN e ícones: cópia salva primeiro. Supabase e mapa não são guardados.
const C='vc-v5',P='vc-pack',LIBS='https://cdn.jsdelivr.net/'
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(async c=>{await c.addAll(['/','/manifest.webmanifest','/icon-192.png'])
await Promise.all(['npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js','npm/leaflet@1.9.4/dist/leaflet.js','npm/leaflet@1.9.4/dist/leaflet.css'].map(p=>c.add(LIBS+p).catch(()=>{})))}))})
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!==P).map(x=>caches.delete(x)))).then(()=>clients.claim())))
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url)
if(r.method!=='GET')return
if(u.pathname.includes('/storage/v1/object/public/photos/')){e.respondWith(caches.open(P).then(c=>c.match(r.url)).then(m=>m||fetch(r)));return}
if(r.mode==='navigate'&&u.pathname!=='/')return // guia público: não substitui a cópia do app
const save=res=>{if(res.ok){const copy=res.clone();caches.open(C).then(c=>c.put(r.mode==='navigate'?'/':r,copy))}return res}
if(r.mode==='navigate')e.respondWith(fetch(r).then(save).catch(()=>caches.match('/')))
else if(r.url.startsWith(LIBS)||(u.origin===location.origin))e.respondWith(caches.match(r).then(m=>m||fetch(r).then(save)))
})
// avisos da administração na barra do celular
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch{}
e.waitUntil(self.registration.showNotification(d.title||'Viva Chapada',{body:d.body||'',tag:d.tag,icon:'/icon-192.png',badge:'/badge-96.png'}))})
self.addEventListener('notificationclick',e=>{e.notification.close()
e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{if(l.length){l[0].postMessage('avisos');return l[0].focus()}return clients.openWindow('/?avisos')}))})
