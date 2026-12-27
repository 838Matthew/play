/* A web game as an app: saves the whole game on the device, says how far it is, brings new versions in by itself, and knows how each
   phone puts it on its Home Screen. No pictures in here: the game draws its own page from APP (state, steps, on).
   build.py puts window.APP = {id,name,n,v,page?,files:{name:[address,bytes]},icon} into the page before this runs. */
(function(){
'use strict';
const A=window.APP;if(!A)return;const FILES=A.id+'-files',META=A.id+'-meta',at=p=>new URL(p,document.baseURI).href,wait=ms=>new Promise(r=>setTimeout(r,ms));
// ---- which device is this
const ua=navigator.userAgent,test=/[#&]as=(\w+)/.exec(location.hash),mac=/Macintosh/.test(ua),ipad=/iPad/.test(ua)||mac&&navigator.maxTouchPoints>1,iphone=/iPhone|iPod/.test(ua),ios=ipad||iphone,droid=/Android/.test(ua),other=/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo|Brave/.test(ua),sv=+(/Version\/(\d+)/.exec(ua)||[0,0])[1];
A.installed=test?test[1]==='app':navigator.standalone===true||matchMedia('(display-mode:standalone),(display-mode:fullscreen),(display-mode:minimal-ui)').matches;
const inside=!A.installed&&(ios&&!other&&(!/Safari\//.test(ua)||/FBAN|FBAV|Instagram|Line\/|WhatsApp|Snapchat|TikTok|musical_ly|GSA\//.test(ua))||droid&&/; wv\)|FBAN|FBAV|Instagram/.test(ua));
A.kind=test&&test[1]!=='app'?test[1]:inside?'inside':ipad?'ipad':iphone?(other?'other':sv>=26?'iphone':'oldphone'):droid?(/SamsungBrowser/.test(ua)?'samsung':/Firefox/.test(ua)?'firefox':'android'):mac&&/Safari\//.test(ua)&&!/Chrome|Firefox/.test(ua)?'mac':'desk';
A.ios=ios;A.word=ipad||A.kind==='ipad'?'iPad':iphone||/phone$|other/.test(A.kind)?'iPhone':droid||/android|samsung|firefox/.test(A.kind)?(/Mobile/.test(ua)||test?'phone':'tablet'):'computer';
let ask=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;say()});addEventListener('appinstalled',()=>{ask=null;say()});
A.canInstall=()=>!!ask&&!A.installed&&!test;A.install=async()=>{const a=ask;ask=null;if(!a)return false;try{a.prompt();return(await a.userChoice).outcome==='accepted'}catch(e){return false}};
const N=A.name,LAST=['icon','Open the new *'+N+'* icon while you still have signal. It saves itself once, then plays anywhere.'],ADD=['add','Tap *Add to Home Screen*, then *Add*. You may have to scroll down to it.'],SAFARI='Opened from a message or another app? Open it in Safari first.';
A.steps=()=>({
  iphone:{title:'Put '+N+' on your Home Screen',text:'It then opens full screen, like any other app.',steps:[['dots','Tap the *three dots* beside the address'],['share','Tap *Share*'],ADD,LAST],note:'No three dots? Tap the Share button in the bar at the bottom. '+SAFARI},
  oldphone:{title:'Put '+N+' on your Home Screen',text:'It then opens full screen, like any other app.',steps:[['share','Tap *Share* at the bottom of the screen'],ADD,LAST],note:SAFARI},
  ipad:{title:'Put '+N+' on your Home Screen',text:'It then opens full screen, like any other app.',steps:[['share','Tap *Share* at the top of the screen, near the address'],ADD,LAST],note:'No Share button? Tap the three dots first. '+SAFARI},
  other:{title:'Put '+N+' on your Home Screen',text:'It then opens full screen, like any other app.',steps:[['share','Tap *Share* in the address bar'],ADD,LAST],note:"Can't find it? Open this page in Safari, where it always works."},
  android:{title:'Put '+N+' on your phone',text:'It then opens full screen, like any other app.',steps:[['more','Tap the *three dots* at the top of the screen'],['add','Tap *Add to Home screen*, then *Install*'],LAST]},
  samsung:{title:'Put '+N+' on your phone',text:'It then opens full screen, like any other app.',steps:[['more','Tap the *three lines* at the bottom of the screen'],['add','Tap *Add page to*, then *Home screen*'],LAST]},
  firefox:{title:'Put '+N+' on your phone',text:'It then opens full screen, like any other app.',steps:[['more','Tap the *three dots* beside the address'],['add','Tap *Add app to Home screen*'],LAST]},
  inside:{title:'Open it in '+(droid?'Chrome':'Safari')+' first',text:"This page is showing inside another app, which can't put it on your Home Screen.",steps:[['link','Tap *Copy the link* below'],['compass','Open *'+(droid?'Chrome':'Safari')+'* and paste it into the address bar']],copy:location.origin+location.pathname},
  mac:{title:'Keep '+N+' in your Dock',text:'It then opens in its own window.',steps:[['share','In Safari, open the *File* menu at the top'],['add','Choose *Add to Dock*, then *Add*'],['icon','Open the new *'+N+'* icon while you are online. It saves itself once.']]},
  desk:{title:'Keep '+N+' on this computer',text:'It then opens in its own window.',steps:[['add','Press the *install* button at the right end of the address bar'],['icon','Open the new *'+N+'* icon while you are online. It saves itself once.']],note:"No such button? This browser can't do it, but Chrome and Edge can."}
}[A.kind]);
// ---- how far the saving is
const S=A.state={all:0,got:0,done:false,why:'',update:0,fresh:false,moved:''},ears=[];A.on=f=>ears.push(f);const say=()=>{for(const f of ears)try{f(S)}catch(e){}};A.idle=A.idle||(()=>false);
const TY={js:'text/javascript',css:'text/css',html:'text/html; charset=utf-8',webp:'image/webp',png:'image/png',jpg:'image/jpeg',svg:'image/svg+xml',mp3:'audio/mpeg',woff2:'font/woff2',json:'application/json',glb:'model/gltf-binary',bin:'application/octet-stream'};
const get=async k=>{try{const r=await caches.match(at('__'+k),{cacheName:META});return r?await r.json():null}catch(e){return null}},put=async(k,v)=>(await caches.open(META)).put(at('__'+k),new Response(JSON.stringify(v)));
const mark=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].slice(0,6).map(x=>x.toString(16).padStart(2,'0')).join(''),want=u=>/f\/(\w{12})\./.exec(u)[1];
// one file. A line that has gone quiet is given up after a while and tried again: weak Wi-Fi often says nothing at all
async function pull(u,fresh,heard){if(A.wire&&A.wire[u])await Promise.race([A.wire[u],wait(20000)]);const c=new AbortController();let t;const arm=()=>{clearTimeout(t);t=setTimeout(()=>c.abort(),A.quiet||15000)};arm();
  try{const r=await fetch(at(u),{signal:c.signal,cache:fresh?'reload':'default'});if(!r.ok)throw r.status;let b;if(r.body&&r.body.getReader){const rd=r.body.getReader(),l=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;arm();l.push(value);n+=value.length;if(heard)heard(value.length)}b=new Uint8Array(n);n=0;for(const x of l){b.set(x,n);n+=x.length}}else b=new Uint8Array(await r.arrayBuffer());
    if(await mark(b)!==want(u))throw'other';return b}finally{clearTimeout(t)}}
const signal=ms=>Promise.race([wait(ms),new Promise(r=>{const f=()=>{removeEventListener('online',f);document.removeEventListener('visibilitychange',g);r()},g=()=>document.hidden||f();addEventListener('online',f);document.addEventListener('visibilitychange',g)})]);
// saves one version, carrying on from whatever is here already. loud: show it
async function fill(v,loud){
  const c=await caches.open(FILES),have=new Set((await c.keys()).map(r=>r.url)),list=[[v.page,v.size],...Object.values(v.files)],todo=[];let got=0,all=0,miss=0,stop='',ear=Date.now();const seen=new Set();
  for(const[u,b]of list){if(seen.has(u))continue;seen.add(u);all+=b;if(have.has(at(u)))got+=b;else todo.push([u,b])}
  const show=x=>{if(loud){S.all=all;S.got=Math.min(all,got+(x||0));say()}};show();let flying=0;
  const lane=async k=>{while(todo.length&&!stop){while(k&&todo.length&&A.busy&&A.busy()&&!stop)await wait(700);if(!todo.length)return;const[u,b]=todo.shift();let h=0;
    try{const d=await pull(u,miss>0,n=>{h+=n;flying+=n;ear=Date.now();if(loud&&S.why==='signal')S.why='';show(flying)});await c.put(at(u),new Response(d,{headers:{'Content-Type':TY[u.split('.').pop()]||TY.bin,'Content-Length':String(d.length)}}));flying-=h;got+=b;if(S.why&&loud)S.why='';show(flying);if(miss>0)miss=0}
    catch(e){flying-=h;todo.push([u,b]);if(e&&e.name==='QuotaExceededError'){stop='room';return}miss++;if((e===404||e==='other')&&miss>9){stop='gone';return}if(loud&&miss>1){S.why='signal';show(flying)}await signal(Math.min(20000,600*Math.pow(1.6,miss)))}}};
  const quiet=loud&&setInterval(()=>{if(!S.why&&Date.now()-ear>6000){S.why='signal';say()}},1000);await Promise.all([0,1,2].map(lane));clearInterval(quiet); // a line gone silent is said after six seconds
  if(stop){if(loud){S.why=stop==='room'?'room':'signal';say()}return stop}
  // count them once more: only a whole version counts
  const k=new Set((await c.keys()).map(r=>r.url));return list.every(([u])=>k.has(at(u)))?'':'gone'}
const good=v=>v&&v.id===A.id&&Number.isInteger(v.n)&&typeof v.page==='string'&&/^f\/\w{12}\.html$/.test(v.page)&&v.files&&Object.values(v.files).every(f=>Array.isArray(f)&&/^f\/\w{12}\.\w+$/.test(f[0])&&f[1]>=0)?v:null;
async function newest(){const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);try{const r=await fetch(at('version.json')+'?'+Date.now(),{cache:'no-store',signal:c.signal});return r.ok?good(await r.json()):null}catch(e){return null}finally{clearTimeout(t)}} // a hotel's sign-in page is not a version
async function tidy(){const now=await get('cur');if(now&&now.n===A.n&&await get('ok')===A.n)await(await caches.open(META)).delete(at('__prev'));const keep=new Set();for(const k of['cur','prev']){const v=await get(k);if(v)for(const u of[v.page,...Object.values(v.files).map(f=>f[0])])keep.add(at(u))}for(const f of Object.values(A.files))keep.add(at(f[0]));const c=await caches.open(FILES);for(const r of await c.keys())if(!keep.has(r.url))await c.delete(r)}
// ---- the round: is this version whole, is there a newer one
let on=false,more=false,last=0;
async function round(){
  if(on){more=true;return}on=true;more=false;last=Date.now();
  try{
    const cur=await get('cur'),prev=await get('prev'),bad=await get('bad'),mine=[cur,prev].find(x=>x&&x.n===A.n);let v=await newest();if(v&&v.n===bad)v=null; // a version that broke here is as good as none
    if(v&&/^https:\/\/[\w.-]+\//.test(v.moved||'')){S.moved=v.moved;say()}
    if(!S.done){ // first of all this version, or the newest if that is not the one that is open
      if(mine&&!await fill(mine,true)){S.done=true;S.why='';say()}
      else{for(let k=0;!v||v.n===bad;k++){S.why='signal';if(!S.all)S.all=Object.values(A.files).reduce((a,f)=>a+f[1],0);say();await signal(Math.min(20000,2500*(k+1)));v=await newest()}
        S.why='';const w=await fill(v,true);if(!w){const old=await get('cur');if(old&&old.n!==v.n)await put('prev',old);await put('cur',v);S.done=S.fresh=true;S.why='';say();setTimeout(()=>{S.fresh=false;say()},9000);if(v.n>A.n)S.update=v.n}else if(w==='gone'){S.why='signal';say();setTimeout(round,20000)}else setTimeout(round,30000)}}
    if(S.done&&v&&v.n>A.n&&!S.update&&!await fill(v,false)){const old=await get('cur');if(old&&old.n!==v.n)await put('prev',old);await put('cur',v);S.update=v.n;say()}
    if(S.done&&!S.update)await tidy();
  }catch(e){if(e&&e.name==='QuotaExceededError'){S.why='room';say()}}finally{on=false}
  turn();if(more)return round()}
// ---- a new version is whole: open it when nobody would notice, on the home page with no finger down. Never in the middle of a run
let touched=0;for(const t of['pointerdown','keydown'])addEventListener(t,()=>touched=Date.now(),{passive:true,capture:true});
function turn(back){if(!S.update||document.hidden||!A.idle(!!back)||!back&&Date.now()-touched<A.patience)return;let was=null;try{was=sessionStorage.getItem(A.id+'-turn')}catch(e){}const way=A.n+'>'+S.update;if(was===way)return;try{sessionStorage.setItem(A.id+'-turn',way)}catch(e){return}location.reload()}
A.patience=A.patience||7000;
// the first picture has been drawn: this version works
A.good=async()=>{try{await put('ok',A.n)}catch(e){}};// a version that breaks before that says so and opens again; after the third time the worker opens the one before it
let fell=false;addEventListener('error',async e=>{if(fell||document.body.dataset.ready||!(e.error||e.message))return;fell=true;try{const[c,p]=[await get('cur'),await get('prev')];await put('err',A.n);if(c&&p&&c.n===A.n&&p.n!==A.n){await wait(300);location.reload()}}catch(x){}});
A.start=async()=>{
  if(!('serviceWorker'in navigator)||!window.caches||!isSecureContext){S.why='private';say();return}
  try{await navigator.serviceWorker.register('sw.js',{updateViaCache:'none'})}catch(e){if(navigator.onLine&&!navigator.serviceWorker.controller){S.why='private';say();return}}
  A.good();if(A.installed&&navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)return;turn(true);if(Date.now()-last>(S.done?20000:3000))round()});addEventListener('online',()=>round());setInterval(()=>{turn();if(!document.hidden&&Date.now()-last>18e5)round()},4000);
  await round()};
A.check=round;
})();
