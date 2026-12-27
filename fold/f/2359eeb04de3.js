// Three games side by side on one device. The one you play saves itself; a second copy lies in another drawer of the browser,
// in case the first is lost or was not finished when the phone put the page away. No drawing in here.
(function(root){
'use strict';
const N=3,K=n=>'fold-'+n,G=n=>'fold-j-'+(n>1?n+'-':'');
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}},cut=k=>{try{localStorage.removeItem(k)}catch(e){}};
const read=n=>{try{const o=JSON.parse(get(K(n)));return o&&typeof o==='object'&&!Array.isArray(o)?o:null}catch(e){return null}};
let slot=+get('fold-slot');if(!(slot>=1&&slot<=N))slot=1;
// ---- the second copy
const db=new Promise(ok=>{setTimeout(()=>ok(null),3000);try{const q=root.indexedDB.open('fold',1);q.onupgradeneeded=()=>q.result.createObjectStore('games');q.onsuccess=()=>{q.result.onversionchange=()=>q.result.close();ok(q.result)};q.onerror=q.onblocked=()=>ok(null)}catch(e){ok(null)}});
const second=(how,f)=>db.then(d=>new Promise(ok=>{if(!d)return ok(null);try{const t=d.transaction('games',how),q=f(t.objectStore('games'));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>ok(null)}catch(e){ok(null)}}));
let late=0,text='',sure=false,still=false; // sure: the second copy has been looked at, so it may be written over // still: another game is being opened, and the one in this page must not write over it
const copy=()=>{if(!sure)return;clearTimeout(late);late=0;const t=text,n=slot;if(t)second('readwrite',s=>s.put(t,n))};
function keep(o){if(still)return false;o.n=(o.n||0)+1;o.at=Date.now();if(!o.id)o.id=Math.random().toString(36).slice(2,10);text=JSON.stringify(o);const ok=put(K(slot),text);if(!late)late=setTimeout(copy,700);for(const f of told)f();return ok}
const told=[];
root.addEventListener('pagehide',()=>late&&copy());document.addEventListener('visibilitychange',()=>{if(document.hidden&&late)copy()});
// at the start: is the second copy further on than the first? Then the first was lost, and it is put back
async function mend(){let n=0;const stop=()=>{still=true;clearTimeout(late);late=0;text=''};for(let i=1;i<=N;i++){const s=await second('readonly',q=>q.get(i));if(!s)continue;let o;try{o=JSON.parse(s)}catch(e){continue}const a=read(i);if(!a||(o.n||0)>(a.n||0)){if(put(K(i),s)&&i===slot){n++;stop()}}}sure=true;if(!n&&text)copy();return n>0}
// ---- the three places
const stars=s=>{let n=0;for(const k in s.st||{}){const r=s.st[k];n+=(r.w?1:0)+(r.c===7?1:0)+(r.q?1:0)}return n};
const list=()=>Array.from({length:N},(_,i)=>{const n=i+1,s=read(n);return{n,on:n===slot,save:s&&(s.runs||s.open||Object.keys(s.st||{}).length||s.name)?s:null}});
const free=()=>list().filter(g=>!g.save).map(g=>g.n);
function pick(n){if(late)copy();put('fold-slot',n);slot=n;text='';still=true}
async function clear(n){cut(K(n));try{for(const k of Object.keys(localStorage))if(k.startsWith(G(n))&&(n>1||!/^fold-j-\d-/.test(k)))cut(k)}catch(e){}if(n===slot){clearTimeout(late);late=0;text=''}await second('readwrite',s=>s.delete(n))}
// ---- all games as one line of text, to keep somewhere safe or to carry to another phone or another address
const b64=b=>{let s='';for(const c of b)s+=String.fromCharCode(c);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},un64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const through=(b,T)=>new Response(new Blob([b]).stream().pipeThrough(T)).arrayBuffer().then(x=>new Uint8Array(x));
async function pack(){const g=list().filter(q=>q.save).map(q=>q.save);if(!g.length)return'';const b=new TextEncoder().encode(JSON.stringify(g));return'FOLD1.'+b64(await through(b,new CompressionStream('gzip')))}
async function open(t){const m=/FOLD1\.([\w-]+)/.exec(String(t).replace(/\s+/g,''));if(!m)return null;try{const g=JSON.parse(new TextDecoder().decode(await through(un64(m[1]),new DecompressionStream('gzip'))));return Array.isArray(g)?g.filter(s=>s&&typeof s==='object'&&!Array.isArray(s)).slice(0,N):null}catch(e){return null}}
// a game that is already here is only replaced by a later moment of itself. A new one needs an empty place
async function bring(g){const o={now:0,had:0,full:0,first:0};for(const s of g){const same=list().find(q=>q.save&&s.id&&q.save.id===s.id);let n=0;if(same){if((s.n||0)<=(same.save.n||0)){o.had++;continue}n=same.n}else n=free()[0]||0;if(!n){o.full++;continue}
    const t=JSON.stringify(s);if(!put(K(n),t)){o.full++;continue}await second('readwrite',q=>q.put(t,n));o.now++;o.first=o.first||n}return o}
root.FoldSaves={N,get slot(){return slot},key:()=>K(slot),ghost:()=>G(slot),read:()=>read(slot)||{},keep,mend,list,stars,pick,clear,pack,open,bring,free,told,
  rename(n,s){const o=read(n);if(!o)return;o.name=String(s).trim().slice(0,14);o.n=(o.n||0)+1;const t=JSON.stringify(o);put(K(n),t);second('readwrite',q=>q.put(t,n));return o.name}};
})(window);
