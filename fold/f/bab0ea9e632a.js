// What makes you come back: stars you keep, six upgrades to spend them on, and three goals at a time that raise your score for good.
// No drawing and no page in here, so that the pace of the rewards can be tested on its own
(function(root){
'use strict';
const PRICE=[80,200,450,900,1800];
const UPS=[
 {k:'magnet',n:'Star magnet',s:['Stars drift towards you','Pulls from further away']},
 {k:'wings',n:'Long wings',s:['Glide for longer','Glide for even longer']},
 {k:'cranes',n:'Extra crane',s:['Start with one more crane','And one more'],p:[250,900,2400]},
 {k:'parcel',n:'Bigger parcels',s:['Dragon, dart and elephant last longer','They last even longer']},
 {k:'gold',n:'Gold leaf',s:['Being gold lasts longer','It lasts even longer']},
 {k:'start',n:'Head start',s:['Begin Endless and Today as a paper dart','Fly even further']}];
const price=(u,l)=>(u.p||PRICE)[l],top=u=>(u.p||PRICE).length;
// goals: name, words, how many, and whether it counts over many runs (0) or is the best of one run (1)
const KINDS={
 star:['Collect %n stars',[60,120,200,300,450],0],hop2:['Jump twice in the air %n times',[10,25,40,60,90],0],win:['Finish %n stages',[2,2,3,3,4],0],
 bop:['Bounce on %n creatures',[4,10,16,25,40],0],chain:['Bounce %n in a row without landing',[2,3,3,4,4],1,4],clean:['Go %n m without a mistake',[150,250,400,550,700],1],
 near:['Skim over %n spikes',[2,5,8,12,18],0],coin:['Find %n gold squares',[2,4,6,8,12],0],smash:['Smash %n spikes or creatures',[4,8,14,22,35],0],
 gift:['Open %n parcels',[1,2,2,3,4],0],gold:['Turn to gold leaf %n times',[1,1,2,3,4],0],
 whee:['Fly off %n hills',[3,8,15,25,40],0],giant:['Run along %n giants',[1,2,4,6,9],0],cart:['Ride %n harvest carts',[1,2,3,5,8],0],lamp:['Light %n lanterns',[6,14,28,45,70],0],man:['Flatten %n snowmen',[5,12,25,40,60],0],race:['Beat your best time in a stage %n times',[1,2,2,3,3],0],
 run:['Run %n m in Endless',[300,600,1000,1500,2000],1],score:['Score %n in Endless',[1500,5000,12000,25000,45000],1]};
const ORDER=['star','hop2','win','bop','coin','run','near','giant','race','star','score','whee','chain','clean','cart','gift','win','lamp','smash','run','hop2','man','race','gold','score','bop','giant','coin','clean','whee','near'];
const FROM={race:6,cart:16,lamp:24,man:32}; // these live in later worlds: nobody is asked for them before getting there, and a race needs stages behind you
const nice=n=>n<100?Math.round(n):n<1000?Math.round(n/10)*10:Math.round(n/500)*500;
function make(s){ // the next goal, never one of the same kind as those you have
  for(let i=0;i<ORDER.length;i++){const k=ORDER[(s.gi++)%ORDER.length];if(s.gs.some(g=>g.k===k)||(s.open||0)<(FROM[k]||0))continue;const K=KINDS[k],t=Math.floor(s.gi/9),l=Math.min(t,4);let n=K[1][l];if(t>4)n=nice(n*Math.pow(1.22,Math.min(t-4,9)));if(K[3])n=Math.min(n,K[3]);return{k,n,h:0,r:Math.min(300,50+25*t)}}}
function ready(s){s.bank=s.bank||0;s.lv=s.lv||{};s.gi=s.gi||0;s.gd=s.gd||0;s.hi=s.hi||0;s.gs=(s.gs||[]).filter(g=>KINDS[g.k]);while(s.gs.length<3)s.gs.push(make(s))}
const words=g=>{const t=KINDS[g.k][0].replace('%n',g.n.toLocaleString('en-GB'));return g.n===1?t.replace('stages','stage').replace('parcels','parcel').replace('along 1 giants','along a giant').replace('1 harvest carts','a harvest cart').replace(' 1 times',' once'):t};
// count something towards the goals. Returns the ones it finishes
function count(s,k,n){const out=[];for(const g of s.gs)if(g.k===k&&!g.done){g.h=KINDS[k][2]?Math.max(g.h,n):g.h+n;if(g.h>=g.n){g.h=g.n;g.done=1;s.gd++;s.bank+=g.r;out.push(Object.assign({mult:s.gd%3===0&&s.gd<=87},g))}}return out}
function fresh(s){s.gs=s.gs.map(g=>g);for(let i=0;i<3;i++)if(s.gs[i].done)s.gs[i]=make(s)}
const mult=s=>1+Math.min(29,Math.floor(s.gd/3));
const next=s=>{let b=null;for(const u of UPS){const l=s.lv[u.k]||0;if(l<top(u)){const p=price(u,l);if(!b||p<b.p)b={u,p,l}}}return b};
const buy=(s,k)=>{const u=UPS.find(u=>u.k===k),l=s.lv[k]||0,p=price(u,l);if(l>=top(u)||s.bank<p)return false;s.bank-=p;s.lv[k]=l+1;return true};
root.FoldShop={UPS,KINDS,price,top,ready,make,words,count,fresh,mult,next,buy};
})(typeof window!=='undefined'?window:globalThis);
