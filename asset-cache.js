// Version is generated from the pinned static asset manifest during packaging.
const STATIC_VERSION='984ada4bc6302718';
const CACHE='stage-on-static-'+STATIC_VERSION;
const STATIC_PATH=new URL('./static/',self.location.href).pathname;
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('stage-on-static-')&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 // HTML and live schedules always use the network; only pinned public assets are cached.
 if(event.request.method!=='GET'||url.origin!==self.location.origin||!url.pathname.startsWith(STATIC_PATH))return;
 let saving=Promise.resolve();
 const answer=(async()=>{
  const cache=await caches.open(CACHE),saved=await cache.match(event.request);
  if(saved)return saved;
  const response=await fetch(new Request(event.request,{cache:'force-cache'}));
  if(response.ok&&response.type!=='opaque')saving=cache.put(event.request,response.clone()).catch(()=>{});
  return response;
 })();
 event.respondWith(answer);event.waitUntil(answer.then(()=>saving).catch(()=>{}));
});

self.addEventListener('message',event=>{
 if(event.data?.type!=='WARM_STATIC'||!Array.isArray(event.data.urls))return;
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  for(const raw of event.data.urls.slice(0,80)){
   const url=new URL(raw,self.location.href);
   if(url.origin!==self.location.origin||!url.pathname.startsWith(STATIC_PATH))continue;
   if(await cache.match(url.href))continue;
   try{const response=await fetch(url.href,{cache:'force-cache'});if(response.ok&&response.type!=='opaque')await cache.put(url.href,response);}catch{}
  }
 })());
});
