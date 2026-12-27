/* Keeps a game on this device. Every file has its own contents in its name (f/<mark>.js), so an old file and a new one can never be
   mixed up: this worker only has to choose which page to open. The page itself (app.js) does the saving and says when a version is
   whole. Change nothing in here lightly: this is the one file that has to be right on every phone it has ever been on. */
'use strict';
const ID='levada',FILES=ID+'-files',META=ID+'-meta',BASE=self.registration.scope,at=p=>new URL(p,BASE).href;
const get=async k=>{try{const r=await caches.match(at('__'+k),{cacheName:META});return r?await r.json():null}catch(e){return null}};
const put=async(k,v)=>{try{const c=await caches.open(META);await c.put(at('__'+k),new Response(JSON.stringify(v)))}catch(e){}};
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
/* Which version opens: the newest whole one. If it has been opened a few times and never once got as far as its first picture, it is
   broken, and the one before it opens instead until a newer one comes */
async function choose(){
  const cur=await get('cur');if(!cur)return null;const[prev,ok,bad]=await Promise.all([get('prev'),get('ok'),get('bad')]);
  if(ok===cur.n)return cur;if(bad===cur.n&&prev)return prev;
  const t=await get('tries')||{},k=t.n===cur.n?t.k+1:1,err=await get('err');
  if(prev&&(k>4||k>2&&err===cur.n)){await put('bad',cur.n);return prev}
  await put('tries',{n:cur.n,k});return cur}
const NONE='<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Levada Drift</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#cfe0dc;color:#3b2f2b;font:600 21px/1.35 Georgia,serif;text-align:center}p{max-width:15em;padding:24px}</style><p>No signal yet. Levada Drift opens by itself as soon as there is one.</p><script>const go=()=>fetch("version.json?"+Date.now(),{cache:"no-store"}).then(r=>r.ok&&location.reload()).catch(()=>{});addEventListener("online",go);document.addEventListener("visibilitychange",()=>document.hidden||go());setInterval(go,4000)</script>';
async function page(req){
  const v=await choose();if(v){const r=await caches.match(at(v.page),{cacheName:FILES});if(r)return r}
  try{const r=await fetch(req);if(r.ok||r.type==='opaqueredirect')return r;throw 0}
  catch(e){for(const w of[await get('cur'),await get('prev')])if(w){const r=await caches.match(at(w.page),{cacheName:FILES});if(r)return r}
    return new Response(NONE,{headers:{'Content-Type':'text/html; charset=utf-8'}})}}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(BASE))return;const p=u.origin+u.pathname,q=p.slice(BASE.length);
  if(e.request.mode==='navigate'){if(q===''||q==='index.html')e.respondWith(page(e.request));return}
  if(q.startsWith('f/'))e.respondWith(caches.match(p,{cacheName:FILES}).catch(()=>null).then(r=>r||fetch(e.request)));
});
