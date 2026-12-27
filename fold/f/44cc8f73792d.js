// The animals you win on the journey, the papers they are folded from, and a way to draw one standing still on a page.
(function(root){
'use strict';
const {beast,stance,facets,list}=root.FoldAnimals;
const PETS=[
 {k:'fox',n:'Fox',s:'Where everyone begins'},
 {k:'hare',n:'Hare',s:'Jumps a third time in the air',w:0,c:['#d9c3a5','#fffaf0','#b2977a','#5a463c','#e98a7d']},
 {k:'otter',n:'Otter',s:'Races through water and leaps out higher',w:1,c:['#8a6250','#f3dfc4','#694639','#33211f','#e0a944']},
 {k:'stag',n:'Stag',s:'Its horns break red spikes, then need eight seconds',w:2,c:['#b9603c','#fbe7c8','#8f4530','#43232a','#e6b13e']},
 {k:'wolf',n:'Wolf',s:'Starts quick, and never slows down on its own',w:3,c:['#6d84ad','#f7f8fc','#50648d','#262f4e','#c9574c']},
 {k:'unicorn',n:'Unicorn',s:'Begins every run in gold leaf',w:4,c:['#fffdf8','#f7d9e2','#e6dfea','#8c7a9c','#e8a4bd']}];
const FOX=['#ef7a43','#fff5e6','#d0602f','#4a2f33','#e0473f'];
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const pos=new Float32Array(900),L=list(),SUN=[-.561,.823,.748].map(v=>v/1.247);
// drawn standing, as he breathes. Every animal is drawn to the same scale, on the same ground
function svg(k,w,cols){
  const B=beast(k),own=PETS.find(p=>p.k===k).c,c=(cols||own||FOX).map((v,i)=>hex(i===4&&(k==='stag'||k==='unicorn')?own[4]:v)),S=v=>v.toFixed(2);facets(B,stance(B,{idle:1,it:.15},pos),0,L);const X=L.x,d=[],f=[];
  for(let n=0;n<L.n;n++){const i=n*9,u=[X[i+3]-X[i],X[i+4]-X[i+1],X[i+5]-X[i+2]],v=[X[i+6]-X[i],X[i+7]-X[i+1],X[i+8]-X[i+2]],m=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=.70+.38*(m[0]*SUN[0]+m[1]*SUN[1]+m[2]*SUN[2])/(Math.hypot(...m)||1),q=`M${S(X[i])} ${S(-X[i+1])}L${S(X[i+3])} ${S(-X[i+4])}L${S(X[i+6])} ${S(-X[i+7])}z`;d.push(q);const g=`rgb(${c[L.c[n]].map(v=>Math.min(255,v*l)|0)})`;f.push(`<path d="${q}" fill="${g}" stroke="${g}" stroke-width=".012"/>`)}
  let x=0,y=0;for(let i=0;i<3;i++){const j=B.t[B.eye[0]*3+i]*3;x+=pos[j]*B.eye[i+1];y+=pos[j+1]*B.eye[i+1]}
  return`<svg class="pet" viewBox="-2.75 -4.35 5.7 4.5" width="${w}" height="${Math.round(w*.79)}" aria-hidden="true"><path d="${d.join('')}" fill="#fffaf0" stroke="#fffaf0" stroke-width=".13" stroke-linejoin="round"/>${f.join('')}<circle cx="${S(x)}" cy="${S(-y)}" r=".088" fill="#21141e"/><circle cx="${S(x+.03)}" cy="${S(-y-.03)}" r=".03" fill="#fff"/></svg>`}
root.FoldPets={PETS,svg};
})(window);
