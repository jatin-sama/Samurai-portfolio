/* Service worker: makes every repeat visit instant and lets the site open offline after one full visit.
   - /assets/* (content-hashed, immutable: models, data, fonts): cache-first, kept across deploys; entries no longer in the current build are pruned on activate (KEEP is written by scripts/build.mjs).
   - the page itself ("/"): network-first (a new deploy shows up at once), falling back to the cached copy when offline or slow.
   - Three.js, GSAP and Google Fonts from their CDNs: stale-while-revalidate.
   Nothing else is touched (analytics, forms, other origins go straight to the network). */
const STATIC='jt-static-v1',CDN='jt-cdn-v1',PAGES='jt-pages-__BUILD__',KEEP=/*KEEP*/[];
const CDN_HOSTS=['cdnjs.cloudflare.com','cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(PAGES).then(c=>c.add(new Request('/',{cache:'reload'}))).catch(()=>{}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
 for(const k of await caches.keys()){if(k!==STATIC&&k!==CDN&&k!==PAGES)await caches.delete(k)}
 if(KEEP.length){const c=await caches.open(STATIC),keep=new Set(KEEP);for(const r of await c.keys()){if(!keep.has(new URL(r.url).pathname))await c.delete(r)}}
 await self.clients.claim()})())});
const put=(name,req,res)=>{if(res&&res.status===200)caches.open(name).then(c=>c.put(req,res)).catch(()=>{})};
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET'||req.headers.has('range'))return;
 const url=new URL(req.url);
 if(url.origin===location.origin){
  if(url.pathname.startsWith('/assets/')){
   e.respondWith(caches.open(STATIC).then(async c=>{const hit=await c.match(req,{ignoreVary:true});if(hit)return hit;const res=await fetch(req);put(STATIC,req,res.clone());return res}));return}
  if(req.mode==='navigate'&&(url.pathname==='/'||url.pathname==='/index.html')){
   e.respondWith((async()=>{
    const net=fetch(req).then(res=>{put(PAGES,'/',res.clone());return res});
    const slow=new Promise(r=>setTimeout(()=>r(null),5000));
    try{const res=await Promise.race([net,slow]);if(res)return res}catch(_){}
    const hit=await caches.match('/');return hit||net})());return}
  if(/\.(?:png|jpe?g|webp|svg|ico|woff2?|mp3)$/.test(url.pathname)||url.pathname.startsWith('/shots/')||url.pathname.startsWith('/voice/')||url.pathname.startsWith('/vendor/')){
   e.respondWith(caches.open(PAGES).then(async c=>{const hit=await c.match(req);const net=fetch(req).then(res=>{if(res.status===200)c.put(req,res.clone());return res}).catch(()=>hit);return hit||net}));return}
  return}
 if(CDN_HOSTS.includes(url.hostname)){
  /* re-request with CORS so the cached copy is a normal (not opaque) response */
  const creq=new Request(req.url,{mode:'cors',credentials:'omit'});
  e.respondWith(caches.open(CDN).then(async c=>{const hit=await c.match(creq);const net=fetch(creq).then(res=>{if(res.status===200)c.put(creq,res.clone());return res}).catch(()=>hit);return hit||net}))}
});
