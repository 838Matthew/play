// Three games side by side on one device. The one you play saves itself; a second copy lies in another drawer of the browser,
// in case the first is lost or was not finished when the phone put the page away. No drawing in here.
(function(root){
'use strict';
// ---- what is this game's own. ID begins every key, drawer and text, so games at one address never touch each other
const ID='fold',N=3,real=s=>!!(s.runs||s.open||Object.keys(s.st||{}).length||s.name); // N places; real: has this one been played at all?
const stars=s=>{let n=0;for(const k in s.st||{}){const r=s.st[k];n+=(r.w?1:0)+(r.c===7?1:0)+(r.q?1:0)}return n};
// ---- from here on the same for every game
const MARK=ID.replace(/\W/g,'').toUpperCase()+'1',K=n=>ID+'-'+n,G=n=>ID+'-j-'+(n>1?n+'-':'');
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}},cut=k=>{try{localStorage.removeItem(k)}catch(e){}};
const read=n=>{try{const o=JSON.parse(get(K(n)));return o&&typeof o==='object'&&!Array.isArray(o)?o:null}catch(e){return null}};
let slot=+get(ID+'-slot');if(!(slot>=1&&slot<=N))slot=1;
// ---- the second copy
const db=new Promise(ok=>{setTimeout(()=>ok(null),3000);try{const q=root.indexedDB.open(ID,1);q.onupgradeneeded=()=>q.result.createObjectStore('games');q.onsuccess=()=>{q.result.onversionchange=()=>q.result.close();ok(q.result)};q.onerror=q.onblocked=()=>ok(null)}catch(e){ok(null)}});
const second=(how,f)=>db.then(d=>new Promise(ok=>{if(!d)return ok(null);setTimeout(()=>ok(undefined),2500);/* undefined: the drawer is stuck, nobody knows what is in it */try{const t=d.transaction('games',how),q=f(t.objectStore('games'));t.oncomplete=()=>ok(q&&q.result!==undefined?q.result:null);t.onerror=t.onabort=()=>ok(null)}catch(e){ok(null)}}));
let late=0,text='',sure=false,still=false,gone=false; // sure: the second copy has been looked at, so it may be written over // still: another game is being opened, and the one in this page must not write over it
const copy=()=>{if(!sure||gone)return;clearTimeout(late);late=0;const t=text,n=slot;if(t)second('readwrite',s=>s.put(t,n))};
function keep(o){if(still)return false;o.n=(o.n||0)+1;o.at=Date.now();if(!o.id)o.id=Math.random().toString(36).slice(2,10);text=JSON.stringify(o);const ok=put(K(slot),text);if(!late)late=setTimeout(copy,700);for(const f of told)f();return ok}
const told=[];
// Safari can freeze a page the moment it is left. A second copy begun just then may never end, and blocks the drawer for the next page. So none is
// begun: the first copy is already written, and the next page brings the second one up to date
root.addEventListener('pagehide',()=>{gone=true});root.addEventListener('pageshow',()=>{gone=false;if(late)copy()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&late&&!gone)copy()});
// at the start: is the second copy further on than the first? Then the first was lost, and it is put back
async function mend(){let n=0;const stop=()=>{still=true;clearTimeout(late);late=0;text=''};for(let i=1;i<=N;i++){const s=await second('readonly',q=>q.get(i));if(s===undefined){again(1);return n>0}
  const o=game(s),a=read(i);if(o&&(!a||(o.n||0)>(a.n||0))){if(put(K(i),s)&&i===slot){n++;stop()}}else if(a&&!gone&&(!o||(a.n||0)>(o.n||0)))second('readwrite',q=>q.put(JSON.stringify(a),i))}sure=true;if(!n&&text)copy();return n>0}
const game=s=>{try{return JSON.parse(s||'null')}catch(e){return null}};
// the drawer was stuck at the start: look again later, and write into it once it is clear that nothing further on lies in it
async function again(k){await new Promise(ok=>setTimeout(ok,6000*k));for(let i=1;i<=N;i++){const s=await second('readonly',q=>q.get(i));if(s===undefined)return k<5&&again(k+1);const o=game(s),a=read(i);if(o&&(!a||(o.n||0)>(a.n||0)))return}sure=true;if(text)copy()}
// ---- the three places
const list=()=>Array.from({length:N},(_,i)=>{const n=i+1,s=read(n);return{n,on:n===slot,save:s&&real(s)?s:null}});
const free=()=>list().filter(g=>!g.save).map(g=>g.n);
function pick(n){if(late)copy();put(ID+'-slot',n);slot=n;text='';still=true}
async function clear(n){cut(K(n));try{for(const k of Object.keys(localStorage))if(k.startsWith(G(n))&&(n>1||!/^\d-/.test(k.slice(G(1).length))))cut(k)}catch(e){}if(n===slot){clearTimeout(late);late=0;text=''}await second('readwrite',s=>s.delete(n))}
// ---- all games as one line of text, to keep somewhere safe or to carry to another phone or another address
const b64=b=>{let s='';for(const c of b)s+=String.fromCharCode(c);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},un64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const through=(b,T)=>new Response(new Blob([b]).stream().pipeThrough(T)).arrayBuffer().then(x=>new Uint8Array(x));
async function pack(){const g=list().filter(q=>q.save).map(q=>q.save);if(!g.length)return'';const b=new TextEncoder().encode(JSON.stringify(g));return MARK+'.'+b64(await through(b,new CompressionStream('gzip')))}
async function open(t){const m=new RegExp(MARK+'\\.([\\w-]+)').exec(String(t).replace(/\s+/g,''));if(!m)return null;try{const g=JSON.parse(new TextDecoder().decode(await through(un64(m[1]),new DecompressionStream('gzip'))));return Array.isArray(g)?g.filter(s=>s&&typeof s==='object'&&!Array.isArray(s)).slice(0,N):null}catch(e){return null}}
// a game that is already here is only replaced by a later moment of itself. A new one needs an empty place
async function bring(g){const o={now:0,had:0,full:0,first:0};for(const s of g){const same=list().find(q=>q.save&&s.id&&q.save.id===s.id);let n=0;if(same){if((s.n||0)<=(same.save.n||0)){o.had++;continue}n=same.n}else n=free()[0]||0;if(!n){o.full++;continue}
    const t=JSON.stringify(s);if(!put(K(n),t)){o.full++;continue}await second('readwrite',q=>q.put(t,n));o.now++;o.first=o.first||n}return o}
root.FoldSaves={N,MARK,get slot(){return slot},key:()=>K(slot),ghost:()=>G(slot),read:()=>read(slot)||{},keep,mend,list,stars,pick,clear,pack,open,bring,free,told,
  rename(n,s){const o=read(n);if(!o)return;o.name=String(s).trim().slice(0,14);o.n=(o.n||0)+1;const t=JSON.stringify(o);put(K(n),t);second('readwrite',q=>q.put(t,n));return o.name}};
})(window);
