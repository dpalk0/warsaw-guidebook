/* Service worker путівника «Варшава 2026»: офлайн-кеш сторінки, мап, фотографій і маршрутів */
const V='waw-2026-v3';
const CORE=['./','./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/apple-touch-icon.png',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js','https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'];
const LIMIT={tiles:1500,img:300,api:300,static:60};

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(V+'-core').then(c=>Promise.all(CORE.map(u=>c.add(new Request(u,{mode:/^https?:/.test(u)?'cors':'same-origin'})).catch(()=>null)))));
  self.skipWaiting();
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>!k.startsWith(V)).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
function bucket(u){
  const h=u.hostname;
  if(h.endsWith('arcgisonline.com')||h.endsWith('opentopomap.org'))return 'tiles';
  if(h==='upload.wikimedia.org')return 'img';
  if(h.endsWith('wikipedia.org')||h==='commons.wikimedia.org'||h==='routing.openstreetmap.de')return 'api';
  if(h==='fonts.googleapis.com'||h==='fonts.gstatic.com'||h==='cdnjs.cloudflare.com')return 'static';
  return null;
}
async function trim(name,max){const c=await caches.open(name);const ks=await c.keys();for(let i=0;i<ks.length-max;i++)await c.delete(ks[i]);}
function store(name,req,res){if(res&&(res.ok||res.type==='opaque')){const cp=res.clone();caches.open(name).then(c=>c.put(req,cp)).then(()=>trim(name,LIMIT[name.split('-').pop()]||500)).catch(()=>{});}return res;}

self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===self.location.origin){
    if(r.mode==='navigate'){
      e.respondWith(fetch(r).then(res=>store(V+'-core',new Request('./index.html'),res))
        .catch(()=>caches.match('./index.html').then(m=>m||caches.match('./'))));
      return;
    }
    e.respondWith(caches.match(r,{ignoreSearch:true}).then(m=>m||fetch(r).then(res=>store(V+'-core',r,res))));
    return;
  }
  const b=bucket(u);if(!b)return;
  const name=V+'-'+b;
  if(b==='api'){
    e.respondWith(fetch(r).then(res=>store(name,r,res)).catch(()=>caches.match(r).then(m=>m||Response.error())));
    return;
  }
  e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>store(name,r,res))));
});
