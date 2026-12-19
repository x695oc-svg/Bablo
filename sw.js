self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return
 e.respondWith((async()=>{let c=await caches.open('studio1');try{let r=await fetch(e.request);if(r.ok)await c.put(e.request,r.clone()).catch(()=>{});return r}catch{return await c.match(e.request)||Response.error()}})())
})
