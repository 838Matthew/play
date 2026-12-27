// FOLD: puts the rules, the paper and the sound together on the screen.
(function(){
'use strict';
const {Game,Coach,WORLDS,clamp,rng}=window.FoldSim,{pose,beast,stance,facets,sheet,creases,fold,list,CAP}=window.FoldAnimals,{W,hex,mix}=window.FoldWorlds,{Draw,HN,ONE}=window.FoldDraw,Cut=window.FoldCutouts,Snd=window.FoldSound,{LIST}=window.FoldStages,Shop=window.FoldShop,{PETS}=window.FoldPets,Light=window.FoldLight;
const $=i=>document.getElementById(i),cv=$('c');
const TEST=!!window.__FOLD_TEST;
for(const w of W){const f=a=>new Float32Array(a.flatMap(hex));w.Sh=f([w.sh]);w.Conf=w.conf.map(hex)}
const lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t),hsh=n=>{n=Math.sin(n*127.1+311.7)*43758.5453;return n-Math.floor(n)};

// ------------------------------------------------------------ what is remembered
let save={best:0,runs:0,paper:0,mute:false,know:{},open:0,st:{},fail:{},pets:['fox'],pet:'fox',day:{d:0,best:0,run:0}};
const Saves=window.FoldSaves;Object.assign(save,Saves.read());
// papers used to be bought with cranes: what was won that way stays won
if(save.cranes){save.had=[0,15,40,90,180,320,560,1000].filter(n=>n<=save.cranes).length-1}for(const k of['cranes','goals','ups','level','flips','kmh'])delete save[k];
if(save.laid!==9){for(const k in save.st)save.st[k].t=0;save.fail={};save.laid=9} // the stages were laid out again: old times no longer mean anything
const keep=()=>Saves.keep(save);
// the paper you are folded from: each new one comes with the stars of the journey
const PAPERS=[
 {n:'Vermilion',at:0,c:['#ef7a43','#fff5e6','#d0602f','#4a2f33','#e0473f']},
 {n:'Sea glass',at:6,c:['#14afb6','#fff6e2','#0a7d8c','#123c48','#ff8a5a']},
 {n:'Plum',at:16,c:['#a0588a','#fdeef0','#7c3f70','#3a2140','#f2b04a']},
 {n:'Indigo',at:28,c:['#4a68b8','#f6f3ea','#354d94','#1f2750','#f08a6a']},
 {n:'Gold leaf',at:42,c:['#e6b13e','#fff9e6','#bd8522','#54371f','#cf4a4a']},
 {n:'Cherry',at:60,c:['#f09aa8','#ffffff','#d2707f','#5a2c40','#d83f5c']},
 {n:'Midnight',at:85,c:['#39406e','#ffe7ae','#272c52','#12142c','#ffc75e']},
 {n:'The thousandth',at:120,c:['#ffffff','#f6c953','#e9e2d6','#8a6a3a','#e0473f']},
 ...PETS.filter(p=>p.c).map(p=>({n:p.n,pet:p.k,c:p.c}))];
const hasPaper=p=>p.pet?save.pets.includes(p.pet):p.at<=J.total()||PAPERS.indexOf(p)<=(save.had||0);
for(const p of PAPERS)p.rgb=p.c.map(hex);
const FROG=['#86b98a','#f7f1da','#5f9a72','#3f6b57','#e0473f'].map(hex);

// ------------------------------------------------------------ stage
let D;try{D=new Draw(cv)}catch(e){$('sorry').hidden=false;throw e}
let vw=13,vh=24,cssW=1,cssH=1,portrait=true,zoom=1;
function size(){if(turn&&turn.still)turn=null;cssW=innerWidth;cssH=innerHeight;portrait=cssH>cssW*1.05;const r=TEST?(window.__dpr||1):Math.min(devicePixelRatio||1,portrait?2.6:2);D.size(Math.round(cssW*r*quality),Math.round(cssH*r*quality))}
let quality=1;
const PPU=TEST?(window.__ppu||60):84,ASZ=TEST?(window.__asz||1536):2048;
const shared=Cut.bakeShared(PPU*.8|0,TEST?1024:1300),sharedTex=D.atlas(shared.cv);
const atl={};let baking=null;
function want(i){i%=WORLDS;if(atl[i]||(baking&&baking.i===i))return;baking={i,a:{a:Cut.bake(i,PPU,ASZ,true)},d:{a:Cut.bakeDens(i,PPU)}}}
// the next world is cut out a picture at a time and handed over a strip at a time; all: the whole world, now
function sendOver(o,all){if(o.tex)return true;const a=o.a;if(all&&!o.up){while(!a.step());o.tex=D.atlas(a.cv);return true}
  o.up=o.up||D.slowly(a.cv);do{if(a.jobs.length&&o.n!==1){a.step();o.n=1}else{o.n=0;o.tex=o.up(a.done)}}while(all&&!o.tex);return !!o.tex}
function bakeStep(all){while(baking){const b=baking;if(sendOver(b.d,all)&&sendOver(b.a,all)){const at=b.a.a,d=b.d.a;atl[b.i]={at:at.at,tex:b.a.tex,den:{at:d.at,kinds:d.kinds,tex:b.d.tex}};d.cv.width=d.cv.height=1;at.cv.width=at.cv.height=1;baking=null}
    if(!all)break}}
function dropOld(a,b){for(const k in atl)if(+k!==a&&+k!==b&&(!turn||+k!==turn.from)){D.gl.deleteTexture(atl[k].tex);D.gl.deleteTexture(atl[k].den.tex);delete atl[k]}}

// ------------------------------------------------------------ the run
let run={k:'endless'},G=new Game(1),mode='title',world=0,turn=null,cam={x:0,y:0,vw:13,sx:.27,shake:0,fall:0,dip:0,dv:0},time=0,slow=1,slowT=0,stop=0;
const NP=300*3,P={cx:0,hopin:0,twd:.36,L:Object.assign(list(CAP),{i:new Uint16Array(CAP),b:new Uint8Array(CAP),z:new Float32Array(CAP*3)}),T:list(),S:{n:0,x:new Float32Array(CAP*9),c:new Float32Array(CAP*3)},pos:new Float32Array(NP),form:'fox',m:1,ph:0,rot:0,sq:0,sqv:0,oy:1.7,spin:0,air:0,fr:5,land:0,idle:1,tail:0,tailv:0,ear:0,earv:0,wing:0,wingv:0,flap:0,beat:0};
const titleVw=()=>innerHeight>innerWidth*1.05?7.6:14*Math.max(1,innerWidth/innerHeight*.62);
// which page is showing. The paper sheet comes up from the bottom, and the picture moves up to stand on its edge
const LEAF={title:'tLeaf',end:'end',res:'resIn',pause:'stop'};let leafK=0,leafH=0,clearVw=0,sideK=0;
// a page cannot make an iPhone buzz, but Apple's own switch gives a small tick under the finger. One lies unseen over each button
// of the pages that do not scroll
const TICK=/iPhone/.test(navigator.userAgent);
function ticks(){if(!TICK)return;for(const b of document.querySelectorAll('#title button:not(.tag),#res button,#end button,#stop button,#pause')){if(b.querySelector('.tick'))continue;if(getComputedStyle(b).position==='static')b.style.position='relative';const i=document.createElement('input');i.type='checkbox';i.setAttribute('switch','');i.className='tick';i.tabIndex=-1;i.setAttribute('aria-hidden','true');b.append(i)}}
function page(m){document.body.dataset.mode=m;if(m!=='play')sign('');for(const k in LEAF){const e=$(LEAF[k]),l=e.classList.contains('leaf')?e:e.querySelector('.leaf');l.classList.toggle('up',k===m)}room();ticks();if(m==='end'||m==='res'||m==='pause')Snd.hang()}
function room(){const k=LEAF[document.body.dataset.mode];sideK=innerWidth>innerHeight*1.2&&(k==='end'||k==='resIn')?1:0;if(!k||sideK||innerHeight<=560){leafK=0;return}const e=$(k),l=e.classList.contains('leaf')?e:e.querySelector('.leaf');leafK=1;leafH=clamp(l.offsetHeight/innerHeight,.1,.66);
  // the animal has to stand clear under the hanging card: how wide the view must be for that
  const s=e.querySelector('.sky'),free=s?innerHeight*(1-leafH-.085)-s.offsetTop-s.offsetHeight-8:0;clearVw=s?clamp(1.95*innerWidth/Math.max(free,40),0,14):0}
let lift=0,up=0; // up: a little more while a page lies over the picture, when he is down in the water or on low ground
const rise=dt=>{const to=leafK?leafH+.085:portrait?.315:sideK?(cssH>560?.38:.24):.41;lift+=(to-lift)*Math.min(1,dt*5);if(!lift||Math.abs(to-lift)>.6)lift=to;return lift};
let bestAt=0,tape=null,wavesP=[],burst=null,lastCell=null,chain=0,balloons=0;
let hist=[],flock=[],parts=[],rings=[],ripples=[],slabs=[],danger=0,snipT=0,cutX=-999,wave=null,press=0,sunX=0,quiet=0,stepN=0,railN=0;
// in his own shape (running, leaping, gliding) or folded into something else
const me=f=>f==='fox'||f==='wings',SK=f=>f==='dart'?1.7:1.22,CUT={elephant:1,dragon:1,fish:1,frog:1},own=(f,pet)=>me(f)?beast(pet):CUT[f]?beast(f):null,CH=f=>{const B=own(f,G.pet);return B?B.h:.75*SK(f)};
// what the running shape is folded into: the animal you chose
// the page turns from whatever is on the screen now to whatever comes next
function leafOver(){if(!atl[world]||TEST&&window.__noturn)return false;paint(0);return true}
function reset(seed,to){
  const old=turn&&turn.still&&turn.t<.6?turn:leafOver();to=to||0; // a page already on its way out goes on its way
  visitor=foe=null;CAME={};herd=[];hist=[];flock=[];parts=[];rings=[];slabs=[];ghosts=[];punch=tilt=lean=0;cv.style.transform='';danger=0;cutX=-999;wave=null;turn=null;calmly();
  bestAt=run.k==='endless'&&save.best>120?save.best:run.k==='day'&&save.day.best>120?save.day.best:0;tape=bestAt?{x:bestAt,t:0,y:0}:null;G=new Game(seed,{stage:run.S,ease:run.S?Math.min(3,save.fail[run.S.i]||0):0,sciK:run.S?1-.05*Math.min(6,save.fail[run.S.i]||0):1,flock:4+(save.lv.cranes||0)+(run.S&&run.tries>1?1:0),ups:save.lv,from:run.at,pet:save.pet,short:seed!==1&&(TEST&&window.__short!=null?window.__short:save.runs>2)});run.x0=G.x;wavesP=[];burst=null;lastCell=null;chain=0;cam.x=-3;cam.y=0;if(seed===1)cam.vw=titleVw();
  P.form='fox';P.m=1;P.fall=P.slow=0;P.sq=P.sqv=P.rot=P.land=P.wing=P.wingv=P.tail=P.tailv=0;P.oy=CH('fox');slow=1;slowT=0;stop=0;
  world=to;if(!atl[to]){baking=null;want(to);bakeStep(true)}dropOld(to,(to+1)%WORLDS);if(!run.S)want(to+1);
  if(old)turn=old.still?old:{still:1,to,t:0,kind:2,dur:.86};
}
// ---- little pieces of paper
const conf=(n,x,y,s,o)=>{const c=W[world].Conf;for(let i=0;i<n;i++){if(parts.length>240)parts.shift();const a=Math.random()*6.283,v=s*(.35+Math.random()*.8);parts.push({x,y,vx:Math.cos(a)*v+(o&&o.vx||0),vy:Math.sin(a)*v+(o&&o.vy||0),r:Math.random()*6.28,vr:(Math.random()-.5)*9,f:Math.random()*6.28,vf:5+Math.random()*9,l:0,m:(o&&o.m||.9)*(.7+Math.random()*.6),s:(o&&o.s||.13)*(.6+Math.random()*.8),c:o&&o.c?o.c[(Math.random()*o.c.length)|0]:c[(Math.random()*c.length)|0],g:o&&o.g!=null?o.g:7,d:o&&o.d!=null?o.d:2.4})}};
const drops=(x,y,n,v)=>{const w=W[world].water.map(hex);w.push([1,1,1]);for(let i=0;i<n;i++){const a=1.57+(Math.random()-.5)*1.7,s=v*(.4+Math.random()*.75);parts.push({x:x+(Math.random()-.5)*.8,y,vx:Math.cos(a)*s+G.vx*.35,vy:Math.sin(a)*s,r:a,vr:3,f:0,vf:0,l:0,m:.9,s:.10+Math.random()*.13,c:w[(Math.random()*w.length)|0],g:24,d:.2,drop:1})}};
const ring=(x,y,r,c,o)=>rings.push(Object.assign({x,y,r,c,l:0,m:.55},o||{}));
function surf(l){if(!wave||wave.id!==l.a)wave={id:l.a,a:l.a-2,n:Math.ceil((l.b-l.a+6)/.4),h:null,v:null},wave.h=new Float32Array(wave.n+2),wave.v=new Float32Array(wave.n+2);return wave}
function poke(x,v){const l=G.c.lakeAt(x)||G.c.lakeAt(x+1.5)||G.c.lakeAt(x-1.5);if(!l)return;const w=surf(l),i=Math.round((x-w.a)/.4);for(let k=-4;k<=4;k++)if(i+k>0&&i+k<w.n)w.v[i+k]+=v*Math.exp(-k*k*.25)}

function change(b,pet){
  const a=P.form;P.form=b;if(b==='wings'){P.beat=1;Snd.fold(.2)}
  if(me(a)&&me(b)&&!pet)return;                        // still himself: only the wings open or close
  // keep him as he stands, with his colours, so that he can be folded up
  const L=P.L,S=P.S,A=palOf(a);S.n=L.n;S.x.set(L.x.subarray(0,L.n*9));for(let i=0;i<L.n;i++){const c=L.rgb?L.rgb[i]:A[L.c[i]];S.c.set(c,i*3);for(let v=0;v<3;v++)RGB[i][v]=c[v]}L.rgb=RGB;S.main=A[0];S.back=A[1];S.from=creases(S);S.to=null;
  if(pet)G.pet=pet;P.m=P.m0=0;if(b!=='wings')Snd.fold(.14)}
const later=[];
const snug=e=>{e.style.width='';let a=1e4,b=0;const r=document.createRange(),w=document.createTreeWalker(e,5);while(w.nextNode()){const n=w.currentNode;if(n.nodeType===3)r.selectNodeContents(n);else if(!/^svg$/i.test(n.nodeName))continue;const q=n.nodeType===3?r.getBoundingClientRect():n.getBoundingClientRect();if(q.width){a=Math.min(a,q.left);b=Math.max(b,q.right)}}if(b>a){const c=getComputedStyle(e);let k=0;for(const s of ['paddingLeft','paddingRight','borderLeftWidth','borderRightWidth'])k+=parseFloat(c[s])||0;e.style.width=Math.ceil(b-a+k)+2+'px'}}; // a slip of paper is cut to its words
const sign=c=>$('say').className=$('cord').className=c; // the paper passes over your score, its threads behind
const say=(t,s,sub)=>{const e=$('say');e.textContent=t;if(sub){const q=document.createElement('small');q.textContent=sub;e.append(q)}sign('');snug(e);$('cord').style.width=e.offsetWidth+'px';sign('on');clearTimeout(say.t);say.t=setTimeout(()=>sign(''),s||1500)};
// ---- stars, goals and the score of the endless road
const score=n=>{if(!run.S&&mode==='play')run.sc=(run.sc||0)+n*run.mul};
const ouch=()=>{save.know.ouch=(save.know.ouch||0)+1;if(save.know.ouch<=4&&!G.over)say('Red spikes hurt',1500,'Jump over them')};
function pop(t,x,y,c){const e=$('pops');if(e.children.length>7)e.firstChild.remove();const s=document.createElement('span');s.textContent=t;if(c)s.className=c;s.style.left=clamp((x-cam.x)/vw,.06,.9)*100+'%';s.style.top=clamp(1-(y-cam.y+horizon)/vh,.08,.9)*100+'%';e.append(s);setTimeout(()=>s.remove(),900)}
// points that come quickly one after another add up in one number, which grows
function points(n,x,y){const q=points;if(q.e&&q.e.isConnected&&time-q.t<.9){q.n+=n;q.k++;q.e.remove()}else{q.n=n;q.k=0}q.t=time;pop('+'+J.num(q.n),x,y,q.k?'sum':'');q.e=$('pops').lastChild;if(q.k)q.e.style.fontSize=Math.min(24+q.k*3,42)+'px'}
let toastT=0;function goal(k,n){for(const g of Shop.count(save,k,n)){run.got=(run.got||0)+g.r;(run.won=run.won||[]).push(Shop.words(g));if(g.mult)run.mul0=Shop.mult(save);if(mode==='won')continue;const e=$('toast');e.innerHTML='<i></i><b>'+Shop.words(g)+'</b><small><span>+'+g.r+J.SP+'</span>'+(g.mult?'<span>Score</span><em>×'+Shop.mult(save)+'</em><span>for good</span>':'')+'</small>';e.className='';e.style.transform='none';snug(e);e.style.transform='';void e.offsetWidth;e.className='on';clearTimeout(toastT);toastT=setTimeout(()=>e.className='',2600);Snd.gear(4);conf(20,G.x,G.y+1.5,8,{vy:5,vx:4,c:[[1,.80,.34],[1,.95,.72]]})}}
const earn=n=>{save.bank+=n;run.got=(run.got||0)+n};
function tally(e){switch(e.k){
  case'star':earn(1);goal('star',1);score(10);break;
  case'coin':{const old=run.S&&(rec().c>>e.o.i&1);if(!old||!run.S){earn(25);pop('+25',e.o.x,e.o.y+1,'g')}goal('coin',1);score(250);break}
  case'bop':goal('bop',1);goal('chain',e.n);score(25*e.n);if(!run.S)points(25*e.n*run.mul,e.o.x,e.o.y+2);break;
  case'hop2':goal('hop2',1);break;
  case'lamp':goal('lamp',1);score(20*e.n);if(!run.S)points(20*e.n*run.mul,e.o.x,e.o.y+1.6);break;
  case'man':goal('man',1);score(50*e.n);if(!run.S)points(50*e.n*run.mul,e.o.x,G.c.h(e.o.x)+3);break;
  case'near':goal('near',1);score(50);if(!run.S)points(50*run.mul,e.x,e.y+2.2);break;
  case'smash':goal('smash',1);score(30);break;
  case'great':if(e.f==='cart')goal('cart',1);else if(G.x>5&&e.f!=='snow')goal('gift',1);if(G.x>5)score(200);break;
  case'whee':goal('whee',1);score(60);break;
  case'toss':goal('giant',1);score(100);break;
  case'gold':goal('gold',1);score(300);break;
  case'perfect':score(40);break;
  case'crumple':case'fall':case'carry':run.x0=G.x;break;
}}
function events(){
  for(const e of G.ev){feelIt(e);tally(e);switch(e.k){
    case'form':change(e.b);break;
    case'jump':P.sqv+=5.5;Snd.jump();{const g=W[world].ground;conf(7,e.x-.7,e.y+.08,2.4,{vy:2.2,vx:-2.6,m:.6,s:.13,g:12,c:[hex(g[0]),hex(g[1]),[1,.97,.9]]})}break;
    case'launch':conf(5,e.x-.4,e.y+.2,2.5,{vx:-2,m:.6,s:.1});break;
    case'land':P.sqv-=Math.min(7,e.v*.4);P.land=Math.min(1,.3+e.v/15);P.ph=.02;P.tailv-=e.v*.5;cam.dv-=Math.min(16,e.v)*.62;Snd.land(e.v);if(e.v>4){quake(e.x,e.v*.011);const g=W[world].ground;conf(3+Math.min(9,e.v*.6|0),e.x+.1,e.y+.08,1.6+e.v*.16,{vx:G.vx*.22,vy:1.6+e.v*.10,m:.55,s:.13,g:13,c:[hex(g[0]),hex(g[1]),[1,.97,.9]]})}break;
    case'perfect':quake(e.x,.16+.05*Math.min(e.n,5));P.sqv-=6;Snd.perfect(e.n);ring(e.x,e.y+.5,2.4+Math.min(e.n,6)*.25,hex('#fffaf0'));conf(12+e.n*2,e.x,e.y+.3,5.5,{vy:3,vx:3});if(e.n===1&&G.perfects<4)0;else if(e.n>1)0;break;
    case'star':Snd.star(e.n);conf(3,e.sx,e.sy,2.6,{c:[[.98,.80,.38],[1,.95,.75]],m:.5,s:.1,g:2});ring(e.sx,e.sy,.75,[1,.88,.5],{m:.28,th:.5});break;
    case'flag':Gh.gap(e.o.x,G.c.h(e.o.x)+4.6);run.at={x:e.o.x,t:G.t,coins:G.coins.slice()};run.tries=0;Snd.flag();conf(22,e.o.x,G.c.h(e.o.x)+2.6,7,{vy:3,vx:4});{const l=$('line').children;for(const u of l)if(+u.dataset.x<=e.o.x+1)u.className='on'}break;
    case'crane':if(!e.quiet)Snd.crane();flock.push({x:G.x,y:G.y+1,vx:G.vx,vy:6,p:Math.random()*6,b:0});ring(G.x,G.y+1,1.6,[1,1,1]);break;
    case'lose':for(let i=0;i<e.n&&flock.length;i++){const f=flock.pop();f.gone=1;f.vy=7+Math.random()*3;f.vx+=2-Math.random()*6;parts.push(Object.assign(f,{bird:1,l:0,m:2.2}))}break;
    case'splash':if(save.runs<3)setTimeout(()=>wet++,2500);P.sqv-=3;Snd.splash(e.v);poke(e.x,-e.v*.9);drops(e.x,e.lv,16+(e.v|0),5+e.v*.42);break;
    case'leap':P.sqv+=4;Snd.leap();poke(e.x,e.v*.8);drops(e.x,e.lv,14,6+e.v*.4);break;
    case'shore':drops(e.x,e.y,5,4);break;
    case'pad':P.sqv+=6;Snd.pad(e.n);poke(e.x,-5);drops(e.x,e.y-.2,7,5);ring(e.x,e.y,1.5,[1,1,1]);break;
    case'nudge':Snd.land(5);P.sqv+=6;conf(8,e.o.x,e.o.y+.5,4,{vy:3});ring(e.o.x,e.o.y+.5,1.2,[1,.97,.9]);break;
    case'under':know('hang');break;
    case'crumple':ouch();if(e.hang)save.know.hang=0;else coach.hit(G);P.sqv-=8;Snd.crumple();conf(12,e.x,e.y+.6,6);cam.shake=.32;stop=.075;flash();break;
    case'thud':P.sqv-=4;Snd.land(5);break;
    case'open':P.sqv+=5;conf(6,e.x,e.y+.5,3);break;
    case'fall':ouch();coach.hit(G);Snd.crumple();cam.shake=.22;break;
    case'coin':{const C=[[1,.80,.34],[1,.95,.72],[.92,.62,.20]];e.o.t0=time;Snd.crane();Snd.trick(e.n);ring(e.o.x,e.o.y,2.0,C[0]);ring(e.o.x,e.o.y,3.2,C[1],{m:.5});conf(22,e.o.x,e.o.y,8,{c:C,vx:4,vy:2});slowmo(.4,.09);const i=e.o.i;if(run.S){$('sq').children[i].className='on';pulse('sq');if(e.n===3)say('All three',1300)}break}
    case'finish':won();break;
    case'hop2':P.tw=1;P.twd=.36;know('hop');cam.shake=Math.max(cam.shake,.03);P.sqv+=7;Snd.hop(e.n);ring(e.x,e.y+.1,1.5,[1,.97,.9]);conf(7,e.x,e.y,3.5,{vy:-3,m:.6});break;
    case'catch':P.sqv-=5;P.ph=.02;Snd.land(4);know('catch');conf(9,e.x+.2,e.y+.1,3.6,{vx:-2.5,vy:2.6,m:.5,s:.12,c:[hex(W[world].ground[0]),hex(W[world].ground[1]),[1,.97,.9]]});break;
    case'spent':P.sqv+=3.2;Snd.spent();break;
    case'horn':cam.shake=.12;ring(e.x+1,e.y+.8,2.2,[1,.86,.42]);break;
    case'near':slowmo(.38,.10);Snd.near();ring(e.x+.4,e.y,1.5,[1,1,1],{m:.3});conf(6,e.x,e.y,4,{vx:-3});break;
    case'great':{know('gift');const g=GREAT[e.f];if(e.f==='cart'){aboard();break}Snd.great(e.f);say(g.n,2100,g.s);slowmo(.30,.5);burst={t:0,c:TINT[e.f]};cam.shake=.2;P.sqv+=9;ring(G.x+1,G.y+1,6.5,[1,.97,.9],{m:.5,th:.5});later.push([.42,()=>conf(34,G.x+1,G.y+.9,13,{vx:6,vy:3,m:1.2,s:.17,c:[...GREAT[e.f].rgb||palOf('fox'),[1,.96,.86]].slice(0,2).concat([TINT[e.f],[1,.96,.86]])})]);quake(G.x,.55);break}
    case'ungreat':if(e.f==='cart'){adrift={x:G.x,y:G.y-1,vx:G.vx*.55,vy:7,r:.1};Snd.toss();punch=.6}if(e.f==='snow'){Snd.smash();Snd.toss();punch=1;cam.shake=.22;quake(G.x,.8);slowmo(.35,.3);for(let i=0;i<3;i++)ring(G.x,G.y,3+i*1.7,[1,1,1],{m:.5+i*.14});conf(60,G.x,G.y,14,{vx:7,vy:6,m:1.5,s:.24,c:[[1,1,1],[.86,.92,1],[.74,.84,.98]]})}Snd.ungreat();conf(24,G.x,G.y+.8,8,{vx:3,c:[TINT[e.f],[1,.96,.86]]});ring(G.x,G.y+.8,2.6,[1,.97,.9]);break;
    case'stomp':Snd.stomp();quake(G.x,.75);cam.shake=.2;P.sqv-=9;ring(G.x,G.y+.1,3.4,[1,.97,.9],{m:.5});conf(18,G.x,G.y+.2,9,{vy:5});birdsUp(G.x+3,6);break;
    case'skim':conf(8,G.x,G.y,6,{vy:4,vx:G.vx*.4});quake(G.x,.25);break;
    case'gear':{const n=e.n;Snd.gear(n);punch=1;P.sqv-=7;cam.shake=Math.max(cam.shake,.05+.02*n);quake(G.x,.18+.06*n);for(let i=0;i<=n>>1;i++)ring(G.x+.3,G.y+.8,2+n*.6+i*1.2,[1,.96,.86],{m:.42+i*.12});conf(10+5*n,G.x-.6,G.y+.7,5,{vx:-7,vy:2,c:palOf('fox').slice(0,2).concat([[1,.96,.88]])});slowmo(.45,.07);break}
    case'roll':Snd.roll();know('roll');P.sqv-=7;punch=Math.max(punch,.5);conf(10,e.x-.5,e.y+.3,5,{vx:-5,vy:3,c:[hex(W[world].ground[0]),hex(W[world].ground[1]),[1,.97,.9]]});break;
    case'uncurl':P.sqv+=6;break;
    case'slam':P.sqv+=9;Snd.dive();break;
    case'slammed':Snd.slam();quake(e.x,.42);cam.shake=Math.max(cam.shake,.16);P.sqv-=9;ring(e.x,e.y+.1,2.9,[1,.97,.9],{m:.42});conf(16,e.x,e.y+.2,8,{vy:5,c:[hex(W[world].ground[0]),hex(W[world].ground[1]),[1,.97,.9]]});stop=.035;know('slam');break;
    case'geardown':Snd.gearDown();break;
    case'bop':Snd.bop(e.n);P.sqv+=8;ring(e.o.x,e.o.y+.6,1.5+.2*e.n,[1,.97,.9]);conf(12+e.n*3,e.o.x,e.o.y+.5,6,{vy:3});cam.shake=Math.max(cam.shake,.06);stop=.03;if(e.n>1)0;break;
    case'dash':Snd.dash();P.sqv-=5;cam.shake=.05;conf(14,G.x-.5,G.y+.3,5,{vx:-6,vy:2,c:[[.98,.62,.27],[1,.96,.86]]});slowmo(.6,.08);break;
    case'loopin':Snd.loop();break;
    case'loop':quake(G.x,.4);conf(26,G.x,G.y+.6,8,{vx:7,vy:4});ring(G.x,G.y+.6,2.8,[1,.93,.7]);cam.shake=.08;break;
    case'whee':P.tw=1;P.twd=.78;P.sqv+=8;Snd.whee();cam.shake=.05;ring(e.x,e.y+.3,2.2,[1,.97,.9],{m:.45,th:.4});conf(18,e.x-.4,e.y+.2,7,{vx:3,vy:6,m:.9,s:.15,c:[hex(W[world].ground[0]),[1,.97,.9],[1,.80,.34]]});birdsUp(e.x+4,4);break;
    case'gold':Snd.gold();say('Gold leaf',2100,'Nothing can hurt you');slowmo(.35,.4);for(let i=0;i<3;i++)ring(G.x,G.y+.8,2.6+i*1.3,[1,.86,.42],{m:.6+i*.16});conf(34,G.x,G.y+.8,9,{c:[[1,.82,.36],[1,.94,.7],[.93,.64,.2]],vx:4,vy:3,m:1.2});P.sqv+=7;break;
    case'dull':Snd.fold(.16);conf(10,G.x,G.y+.8,4,{c:[[1,.82,.36],[1,.94,.7]]});break;
    case'lamp':{const o=e.o;Snd.lamp(e.n);P.sqv+=6;punch=Math.max(punch,.25);ring(o.x,o.y-1,2.2,[1,.86,.5],{m:.45,th:.4});conf(14,o.x,o.y,5,{vy:4,m:.9,s:.12,c:[[1,.80,.34],[1,.95,.74],[.98,.62,.30]]});if(o.last){slowmo(.4,.3);punch=1;Snd.toss();for(let i=0;i<3;i++)ring(o.x,o.y,3+i*1.5,[1,.86,.5],{m:.5+i*.14});conf(30,o.x,o.y,11,{vy:8,vx:4,m:1.3,s:.15,c:[[1,.80,.34],[1,.95,.74]]})}break}
    case'man':{const o=e.o,y=G.c.h(o.x);Snd.man(e.n);cam.shake=Math.max(cam.shake,.10);punch=Math.max(punch,.4);conf(16,o.x,y+1,9,{vx:6,vy:6,m:1,s:.17,c:[[1,1,1],[.86,.92,1]]});break}
    case'clack':Snd.clack(1);P.sqv-=Math.min(6,e.v*.4);cam.dv-=Math.min(16,e.v)*.5;cam.shake=Math.max(cam.shake,.05);conf(9,e.x-1,e.y+.2,5,{vx:-5,vy:3,m:.5,s:.10,c:[[1,.80,.34],[1,.95,.74],[1,.6,.25]]});break;
    case'thump':Snd.stomp();cam.shake=Math.max(cam.shake,.14);quake(e.x,.5);conf(14,e.x+1,e.y+.2,7,{vx:4,vy:5,s:.16,c:[[1,1,1],[.86,.92,1]]});break;
    case'smash':Snd.smash();{const o=e.o,hg=o&&o.t==='hang';conf(20,o&&!hg?o.x:G.x+.6,hg?o.y+.5:o?G.c.h(o.x)+.6:G.y+.5,9,{vx:7,vy:hg?1:5})}cam.shake=Math.max(cam.shake,.1);break;
    case'wind':Snd.leap();break;
    case'mount':Snd.land(4);Snd.mount();know('giant');if(save.know.giant<=2)say('The great '+PETS[world%WORLDS+1].n.toLowerCase(),1700);break;
    case'toss':P.sqv+=10;Snd.toss();slowmo(.35,.35);punch=1;cam.shake=Math.max(cam.shake,.14);for(let i=0;i<3;i++)ring(e.x,e.y+.4,3+i*1.6,[1,.97,.9],{m:.5+i*.14});conf(34,e.x,e.y+.4,12,{vy:9,vx:5,m:1.3,s:.16,c:PETS[e.L.z+1].c.slice(0,2).map(hex).concat([[1,.97,.9]])});birdsUp(e.x+2,8);break;
    case'carry':Snd.crane();cam.shake=.3;say('Your cranes carry you',1700);slowmo(.5,.35);break;
    case'world':begin(e.w);break;
    case'end':finish();break;
  }}
  G.ev.length=0;
}
// a ripple through the whole sheet: the ground, the trees and the houses ride over it
const quake=(x,a)=>{wavesP.push({x,a,t:0});if(wavesP.length>5)wavesP.shift()};
const ripple=x=>{let y=0;for(const q of wavesP){const d=Math.abs(x-q.x)-q.t*17;if(Math.abs(d)<4)y+=q.a*Math.exp(-d*d*.55)*Math.exp(-q.t*1.7)*Math.min(1,q.t*8)}return y};
const birdsUp=(x,n)=>{for(let i=0;i<n;i++)parts.push({bird:1,small:1,x:x+(Math.random()-.5)*2.4,y:G.c.h(x)+1.6+Math.random()*1.8,vx:G.vx*.6+(Math.random()-.3)*6,vy:4+Math.random()*5,l:0,m:1.8+Math.random(),p:Math.random()*6})};
// how hot the run is, 0 to 1
const heat=()=>mode!=='play'?0:G.gold>0?1:clamp((G.gear+G.flow)/5,0,1);
let punch=0,tilt=0,ghosts=[],ghostD=0,lean=0;
// inside its own iPhone app the game can tap your thumb; in a web page this does nothing
const H=window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.haptic,FEEL={land:1,perfect:2,star:0,coin:2,crumple:4,bop:2,slammed:3,roll:3,pad:1,finish:5,great:5,gear:2,near:1,hop2:2,splash:1,leap:1};
const feelIt=e=>{const n=FEEL[e.k];if(H&&n!=null)try{H.postMessage(n)}catch(_){}};
const know=k=>{save.know[k]=(save.know[k]||0)+1};
function slowmo(k,t){slow=k;slowT=t}
function begin(w){run.w=w;const pay=Math.min(200,25*w);earn(pay);const n=w%WORLDS;if(!atl[n]){want(n);bakeStep(true)}turn={from:world,to:n,t:0,kind:(w-1)%2};world=n;Snd.world();slowmo(.42,.95);setTimeout(()=>say(W[n].name,2200,'+'+pay+' stars'),TEST?0:650);conf(18,G.x,G.y+.6,7,{vy:3,vx:4})}
const pulse=i=>{const e=$(i);e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')};
const flash=()=>{const e=$('hurt');e.classList.remove('go');void e.offsetWidth;e.classList.add('go')};

// ------------------------------------------------------------ what the land grows
function plant(i){ // what stands in cell i, always the same for a place
  const r=hsh(i*3.7+G.c.r0),k=r<.20?'t0':r<.38?'t1':r<.55?'t2':r<.70?'b0':r<.80?'b1':r<.845?'h0':null;if(!k)return null;
  return{k,x:(i+.2+.6*hsh(i*1.9))*2.9,s:(k==='h0'?1.05:.72+.55*hsh(i*5.3))*(k[0]==='t'?1:.9),f:hsh(i*7.7)<.5?-1:1}}
const HILL=[[4.9,1.5,.23],[3.6,1.5,.29],[2.35,1.35,.25],[1.15,.95,.31]],TALL=[[9.4,2.7,.15],[6.5,2.4,.21],[3.9,1.9,.25],[1.5,1.1,.31]];
let rise1=1,atHome=1; // the hills are low while you are at home, and grow as the run begins
const hillH=(k,x)=>{const q=(portrait?TALL:HILL)[k],s=k*17.3;return rise1*(q[0]+q[1]*(.62*Math.sin(x*q[2]+s)+.38*Math.sin(x*q[2]*2.17+s*1.7)))};
const PAR=[.05,.12,.24,.46];

// like a pop-up book: things lie flat until the page reaches them, then stand up with a little spring
// how far the hills sink as you go up. High in the air they fall right away, and there is only sky about you
let aloftK=0,wonT=0;const sink=(k,vy)=>vy*[.04,.08,.15,.3][k]+aloftK*(.95+.05*k);
const popUp=(sx,i)=>{const p=clamp((vw*(1.02-.16*hsh(i*2.7))-sx)/(vw*.17),0,1);return p<=0?0:p>=1?1:1+2.9*Math.pow(p-1,3)+1.9*Math.pow(p-1,2)};
function scene(w,A,gx0,gy0){
  const at=A.at,c=G.c,X=x=>x-gx0,Y=y=>y-gy0,base=horizon,vy=gy0+base; // vy: world height that sits on the horizon line
  const sh=w.Sh,t=time,wind=gale(w.i);
  const low=(1-rise1)/.64,sun=[vw*w.sunAt[0],lerp(base+(portrait?w.sunAt[1]:w.sunAt[1]*.62)-vy*.03,base+3.0+w.sunAt[1]*.11,low),w.sunAt[2]*(portrait?lerp(1,.62,low):.85)];
  D.slope(0,0);D.sky(w,[gx0*.02,0],sun,t);
  // clouds
  // paper clouds, each hung from the top of the page by a thread
  D.lt=[lerp(w.Sky[3],1,.55)*1.06,lerp(w.Sky[4],1,.55)*1.06,lerp(w.Sky[5],1,.55)*1.06];
  for(let i=0;i<6;i++){const s=(portrait?.72:.5)+.21*((i*5)%6),sp=vw+10,q=[0,3,1,4,2,5][i]*sp/6+hsh(i)*1.4-gx0*.05-t*.10,k=Math.floor(q/sp),x=q-k*sp-5,y=base+(portrait?9.6+i*2+hsh(i*2.7+k*5.3)*1.5:4.6+i*.9)-vy*.03,sw=Math.sin(t*.55+i*1.7)*.035,tx=x-Math.sin(sw)*(vh-y);
    D.plain=true;const c=[lerp(w.Sky[0],1,.45),lerp(w.Sky[1],1,.45),lerp(w.Sky[2],1,.45)],y1=y+.5*s;D.tri(x-.016,y1,x+.016,y1,tx,vh+.2,...c,.75);D.tri(x+.016,y1,tx+.03,vh+.2,tx,vh+.2,...c,.75);D.plain=false;
    D.spr(at.c0,x,y,(i%2?-1:1)*s,s,sw,w.night?.86:.97)}
  D.flushT();D.flushS(A.tex);D.lt=w.lt;overcast(w,A,base);skyward(w,gx0,base,vy);
  if(w.dust==='gull'||w.i===0)for(let i=0;i<4;i++){const g=shared.at.gull,sp=vw+10,x=((i*3.1+t*.7*(1+i*.1)-gx0*.05)%sp+sp)%sp-3,y=base+9+i*.8+Math.sin(t*.8+i*2)*.4;birds.push([g,x,y,.5+.1*i,(.5+.1*i)*(.75+.35*Math.sin(t*5+i*2))])}
  for(const b of birds)D.spr(b[0],b[1],b[2],b[3],b[4],0,.95);birds.length=0;D.flushS(sharedTex);
  for(let k=0;k<4;k++){
    const p=gx0*PAR[k],dy=-sink(k,vy);
    if(k>0){const cs=[0,1.7,1.9,2.5][k],sc=(portrait?[0,.34,.54,.78]:[0,.20,.34,.56])[k];const i0=Math.floor(p/cs)-1,i1=Math.ceil((p+vw)/cs)+1;
      for(let i=i0;i<=i1;i++){const r=hsh(i*2.3+k*9.1);if(r>(k===3?.62:.5))continue;const kk=['t0','t1','t2','t1','t0','h0'][(hsh(i*4.1+k)*6)|0],x=(i+hsh(i*3.3)*.6)*cs,s=sc*(.8+.5*hsh(i*6.1)),al=[0,.62,.8,.95][k];
        D.spr(at[kk],x-p,base+hillH(k,x)+dy-.05,(hsh(i)<.5?-1:1)*s,s*(k===3?popUp(x-p,i+50):1),Math.sin(t*.9+i)*.018-wind*(.05+.05*k+.05*Math.sin(t*3.1+i*1.7)),al);
        if(kk==='h0'&&at.sail)D.spr(at.sail,x-p,base+hillH(k,x)+dy+3.0*s,s,s,WX.sail+i,1)}
      D.flushS(A.tex)}
    D.layer(k,{c:w.Hill[k],sh,shade:w.night?.46:.34,soft:.42+.1*k,off:[.85+.2*k,2.3+.3*k,4.2,7],wob:.28,seed:k*3.1,org:[p,0]});
    if(k===2)whirl(w,gx0,base,dy);if(k<3)toys(w,k,gx0,base,dy,p);if(k===1&&mode!=='title')giant(w,gx0,base,dy,p);
  }
  // the plane you run on: what stands behind it
  D.slope(cam.fall,G.x-gx0);
  const i0=Math.floor((gx0-4)/2.9),i1=Math.ceil((gx0+vw+4)/2.9);
  for(let i=i0;i<=i1;i++){const q=plant(i);if(!q)continue;if(q.x<cutX+1||spiked(q.x,q.k[0]==='h'?3.4:2.3))continue;let bad=false;for(const d of[-.9,0,.9]){const l=c.lakeAt(q.x+d);if(c.openAt(q.x+d)||(l&&c.h(q.x+d)<l.y+.25))bad=true}if(bad||Math.abs(c.slope(q.x))>.62)continue;
    const gd=G.x+1.4-q.x,gust=(gd<0?Math.exp(gd*1.5):Math.exp(-gd*.34)*Math.cos(gd*.95))*Math.min(1.5,G.vx/12)*(mode==='play'?1:0)*Math.max(0,1-Math.abs(G.y-c.h(q.x))/7);
    const u=popUp(X(q.x),i),lift=ripple(q.x),py=Y(c.h(q.x))-.05+lift*1.5;if(u<=0)continue;
    const rot=(Math.sin(t*1.1+i*1.7)*.022-gust*(q.k[0]==='h'?.012:.22)+(1-u)*.55*q.f+lift*.12*q.f);D.spr(at[q.k],X(q.x),py,q.f*q.s*(.55+.45*u),q.s*u,rot,1);
    if(q.k==='h0'&&at.sail)D.spr(at.sail,X(q.x),py+3.1*q.s*u,q.s*u,q.s*u,t*.6+i,1);
    if(at.lamp&&q.k[0]==='h'&&u>.9){for(let k=0;k<4;k++){const x=q.x+1.6+k*1.0;D.spr(at.lamp,X(x),Y(c.h(q.x))+3.1-Math.sin((k+.5)/4*3.14)*.8+Math.sin(t*1.3+k+i)*.05,.62,.62,Math.sin(t*1.2+k)*.1,1)}}}
  D.flushS(A.tex);
  // water behind
  if(lakeOn)D.layer(4,{c:w.Wa[0],sh,shade:.26,soft:.3,flat:1,water:1,org:[gx0*.9,0],floor:5});
  for(const o of c.things){if(o.x<gx0-4||o.x>gx0+vw+4)continue;
    if(o.t==='pad'){const b=o.hit?Math.exp(-(G.t-o.hit)*4)*Math.cos((G.t-o.hit)*16)*.45:0;D.spr(at.pad,X(o.x),Y(o.y)+.10-b*.8+Math.sin(t*1.5+o.x)*.05,1+b*.12,1-b*.2,Math.sin(t+o.x)*.02,1)}}
  if(at.boat)for(const l of c.lakes){const x=(l.a+l.b)/2+Math.sin(t*.1+l.a)*4;if(x>gx0-3&&x<gx0+vw+3)D.spr(at.boat,X(x),Y(l.y)+.28+Math.sin(t*1.3+l.a)*.06,.95,.95,Math.sin(t*1.1+l.a)*.05,1)}
  D.flushS(A.tex);
  for(const o of c.things){if((o.x<gx0-6||(o.a||o.x)>gx0+vw+6)&&!o.lit)continue;if(o.t==='coin')square(o,X,Y);else if(o.t==='flag'){if(o.gt==null&&(o.got||G.x>o.x-2.6))o.gt=o.got&&G.x>o.x+8?-9:time;if(o.gt!=null){const u=clamp((time-o.gt)/.5,0,1),x=X(o.x)+.55,y=Y(c.h(o.x))+3.05,F=W[world].Conf;D.flushT(.06,W[world].Sh);const e=q=>{const v=clamp((time-o.gt-q)/.45,0,1);return(1-Math.pow(1-v,3))*(1+.2*Math.sin(v*3.1416))};for(const[R,n,q,d]of[[1.55,18,F[3],0],[1.02,14,[1,.965,.88],.08]]){const v=e(d);if(v>0)fan(x,y,R*(.4+.6*v),n,q,6.2832*Math.min(1,v),-1.57-time*.15,.14)}}flag(o.x,X,Y,o.got?1:0)}else if(o.t==='goal')gate(o,X,Y);else if(o.t==='loop')ringTrack(o,X,Y);else if(o.t==='dash')dashStrip(o,X,Y);else if(o.t==='gift'&&!o.got)parcel(o,X,Y);else if(o.t==='bug')critter(o,X,Y,w);else if(o.t==='lamp')lantern(o,X,Y,w);else if(o.t==='man')snowman(o,X,Y,w);else if(o.t==='drift'&&!o.got)drift(o,X,Y,w);else if(o.t==='bridge')bridge(o,X,Y,w)}
  if(mode==='play'&&tape&&tape.x>gx0-4&&tape.x<gx0+vw+4)curtain(tape,X,Y);
  D.flushT(.045,sh);
  // rising air: turning streamers of paper
  for(const q of c.winds){if(q.x<gx0-5||q.x>gx0+vw+5)continue;D.plain=true;for(let k=0;k<3;k++){let px,py,pw;const N=44,ph=k*2.094;for(let j=0;j<=N;j++){const f=j/N,y=q.y0+(q.y1-q.y0)*f,a=y*.42-t*3.1+ph,x=q.x+Math.sin(a)*q.w*.42*(.55+.45*f),tw=Math.cos(a),ww=.05+.27*Math.abs(tw);const x0=X(x),y0=Y(y);
      if(j){const al=Math.min(1,Math.sin(f*3.14)*1.5)*(tw>0?.86:.5),k2=tw>0?1:.80;D.tri(px-pw,py,px+pw,py,x0-ww,y0,k2,k2*.985,k2*.95,al);D.tri(x0-ww,y0,px+pw,py,x0+ww,y0,k2,k2*.985,k2*.95,al)}px=x0;py=y0;pw=ww}}D.plain=false;}
  D.flushT(.03,sh);
  if(lakeOn)D.layer(7,{c:w.Wa[2],sh,shade:.34,soft:.24,water:1,alpha:.62,off:[1.25,2.5,3.9,5.6],wob:.30,seed:5.2,org:[gx0*1.1,0],floor:5});
  if(lakeOn)shoals(X,Y,gx0,w);
  // the clouds it throws you up among
  for(const L of c.ledges)if(L.kind==='Z')for(let i=0;i<8;i++){const x=L.tx+6+i*3.9,y=c.top(L,L.a)+[11.2,17.6,14.6,21.4,17.2,22.6,15.4,19.6][i],k=.95+.2*(i*5%4);if(x<gx0-5||x>gx0+vw+5)continue;const d=G.x-x,near=Math.exp(-d*d*.12)*(d>-1?1:.2)*Math.exp(-Math.pow(G.y-y,2)*.08);D.spr(at.c0,X(x)+Math.sin(t*.4+i)*.15+near*.5,Y(y)+near*.35,(i%2?-1:1)*k,k*(1-.18*near),Math.sin(t*.6+i*2)*.03,.97)}
  D.flushS(A.tex);
  // stars
  D.lt=ONE;for(const s of c.stars){if(s.got||s.x<gx0-1||s.x>gx0+vw+1||s.x<cutX)continue;const a=Math.cos(t*2.3+s.x*.35),k=1.32+.08*Math.sin(t*3+s.x),n=.86+.2*Math.abs(a);D.spr(shared.at.star,X(s.x),Y(s.y)+Math.sin(t*2+s.x*.5)*.07,(a<0?-1:1)*Math.max(.14,Math.abs(a))*k,k,0,1,[n,n,n])}
  D.flushS(sharedTex);
  tears(w,gx0,gy0);pits(gx0,X,Y,w);visit(X,Y,w,false);
  for(const L of c.ledges)if(L.b>gx0-14&&L.a<gx0+vw+14){if(L.kind==='Z')mount(L,X,Y,w);else if(L.kind==='R'){if(L.b>gx0-1&&L.a<gx0+vw+1)trestle(L,X,Y,w)}else if(L.kind&&L.kind!=='Q'&&L.b>gx0-1&&L.a<gx0+vw+1)stand(L,X,Y,w)}
  D.flushT(.04,sh);
  D.layer(5,{c:w.Gr,sh,shade:.42,soft:.5,off:[.95,3.0,5.6,9.0],wob:.34,seed:1.3,org:[gx0,gy0]});
  D.lt=w.lt;dens(w,A,gx0,gy0);tufts(w,gx0,gy0);
  for(const L of c.ledges)if(L.kind!=='Z'&&L.kind!=='R'&&L.kind!=='Q'&&L.b>gx0-1&&L.a<gx0+vw+1)shelf(L,X,Y,w);
  D.flushT(.045,sh);
  hazards(gx0,X,Y);
}
// little cut blades and flowers along the edge you run on. They lie down as you pass and spring back up
const TUFT=[['#6f9c84','#86b296','#f7cfc0'],['#d2ad77','#b9c49a','#f6e9d2'],['#c98a34','#e0a944','#f3d9a0'],['#8f88c4','#6f69a8','#ffd98a'],['#cfdcf0','#b9c9e6','#ffffff']];
function tufts(w,gx0,gy0){
  const c=G.c,cs=.62,C=TUFT[world%5],on=mode==='play'&&G.st==='ground';D.plain=true;
  for(let i=Math.floor(gx0/cs)-1;i<=(gx0+vw)/cs+1;i++){const r=hsh(i*7.7);if(r>.55)continue;const x=(i+hsh(i*3.3)*.8)*cs;if(x<cutX+.4||spiked(x,1.3)||c.openAt(x)||c.openAt(x+.3)||c.openAt(x-.3))continue;const h=c.h(x),l=c.lakeAt(x);if(l&&h<l.y+.1)continue;
    const d=G.x-x,near=G.y-h<2.2&&d>-.9&&d<11,v=Math.max(0,G.vx)/13;let b=.10*Math.sin(time*1.7+x*.8)+.05*Math.sin(time*3.1+x*2.1)+.03*v;
    if(near)b+=(d<.35?(d+.9)/1.25:Math.exp(-(d-.35)*.62)*Math.cos((d-.35)*2.3))*1.05*Math.min(1.2,v)*(G.y-h<.4?1:.55);
    const X=x-gx0,Y=h-gy0-.05+ripple(x),n=2+(r*8|0)%3,H=.30+.34*hsh(i*5.1);
    for(let k=0;k<n;k++){const u=(k-(n-1)/2)*.13,q=H*(.75+.4*hsh(i*2+k)),a=b*(.8+.25*k)+u*1.4,tx=X+u+Math.sin(a)*q,ty=Y+Math.cos(a)*q,mx=X+u+Math.sin(a*.45)*q*.5,my=Y+Math.cos(a*.45)*q*.5,K=hex(C[(i+k)&1]);
      D.tri(X+u-.045,Y,X+u+.045,Y,mx+.032,my,K[0]*.93,K[1]*.93,K[2]*.93,1);D.tri(X+u-.045,Y,mx+.032,my,mx-.032,my,K[0],K[1],K[2],1);D.tri(mx-.032,my,mx+.032,my,tx,ty,K[0]*1.05,K[1]*1.05,K[2]*1.05,1)}
    if(r<.14){const a=b*1.1,q=H*1.45,fx=X+Math.sin(a)*q,fy=Y+Math.cos(a)*q,F=hex(C[2]),K=hex(C[0]);D.tri(X-.02,Y,X+.02,Y,fx,fy,K[0],K[1],K[2],1);for(let j=0;j<5;j++){const s=j*1.2566+a+i;D.tri(fx,fy,fx+Math.cos(s-.45)*.13,fy+Math.sin(s-.45)*.13,fx+Math.cos(s+.45)*.13,fy+Math.sin(s+.45)*.13,F[0]*(.94+.03*j),F[1]*(.94+.03*j),F[2]*(.94+.03*j),1)}}
  }
  D.flushT(.03,w.Sh);D.plain=false}
// a gap is a tear: you see the white core of the paper along its edge, and it gets darker the further down you look
function tears(w,gx0,gy0){
  const c=G.c,sh=w.Sh,d=w.night?[.05,.04,.14]:[sh[0]*.62,sh[1]*.62,sh[2]*.62];const gs=c.gaps.filter(g=>!g.card).concat(c.things.filter(o=>o.t==='bridge'));let any=0;D.plain=true;
  for(const g of gs){if(g.b<gx0-1||g.a>gx0+vw+1)continue;any=1;const l=Math.max(g.a,cutX)-gx0,r=g.b-gx0,top=Math.min(c.h(g.a-.05),c.h(g.b+.05))-gy0-.6;
    // a pit is dark. The canyon a giant stands in is not: there is light and mist in it
    if(g.back){const a=Math.max(l,-1),W=Math.min(r,vw+1)-a,n=Math.max(4,Math.ceil(W/.45));D.flushT(0,sh);for(let i=0;i<7;i++){const c=mul3(mix(hex(w.ground[1]),w.haze,.20+.085*i),w.lt),e=mix(c,[1,.985,.94],.45),f=u=>{const x=a+gx0+W*u;return top-3.4-i*1.35+Math.sin(x*.31+i*2.1)*.46+Math.sin(x*.83+i*.9)*.15};if(f(0)<-1&&f(1)<-1)break;
        for(const[q,C,al]of[[.60,sh,.024],[.51,sh,.028],[.42,sh,.032],[.34,sh,.036],[.27,sh,.04],[.20,sh,.044],[.14,sh,.05],[.09,sh,.055],[.04,e,1],[0,c,1]])for(let k=0;k<n;k++){const u=k/n,v=(k+1)/n,x0=a+W*u,x1=a+W*v,y0=f(u)+q,y1=f(v)+q,z0=al<1?f(u):-1,z1=al<1?f(v):-1;D.tri(x0,y0,x1,y1,x1,z1,C[0],C[1],C[2],al);D.tri(x0,y0,x1,z1,x0,z0,C[0],C[1],C[2],al)}D.flushT()}continue}
    // thin strips side by side, each a little darker, so that no step shows
    for(let i=0;i<=64;i++){const u=i/64,y=top+.9-i*.056,z=i<64?y-.056:-1,al=.95*u*u*(3-2*u);D.tri(l,y,r,y,r,z,d[0],d[1],d[2],al);D.tri(l,y,r,z,l,z,d[0],d[1],d[2],al)}}
  if(!any){D.plain=false;return}
  for(const g of gs){if(g.b<gx0-1||g.a>gx0+vw+1)continue;for(const e of[[g.a,1,c.h(g.a-.05)],[g.b,-1,c.h(g.b+.05)]]){if(e[0]<cutX+.3)continue;const x=e[0]-gx0,s=e[1],y0=e[2]-gy0,H=20;
    for(let q=0;q<11;q++){const wd=1.0-q*.088,al=.034;D.tri(x,y0-.1,x+s*wd,y0-.5,x+s*wd,y0-H,d[0],d[1],d[2],al);D.tri(x,y0-.1,x+s*wd,y0-H,x,y0-H,d[0],d[1],d[2],al)}
    let pw=.05,py=y0;for(let i=1;i<56;i++){const y=y0-i*.36,ww=.07+.17*hsh(i*3.3+g.a)*(.5+.5*Math.sin(i*.9+g.a));const k=.93+.07*hsh(i+g.a),n=w.night?.80:1;D.tri(x-s*.02,py,x+s*pw,py,x+s*ww,y,k*n,k*.98*n,k*.94*n,1);D.tri(x-s*.02,py,x+s*ww,y,x-s*.02,y,k*n,k*.98*n,k*.94*n,1);pw=ww;py=y}}}
  D.flushT(0,sh);D.plain=false}
const birds=[];
function front(w,A,gx0,gy0){
  D.lt=w.lt;  D.slope(cam.fall,G.x-gx0);
  const sh=w.Sh;
  if(lakeOn){D.layer(6,{c:w.Wa[1],sh,shade:.20,soft:.2,flat:1,water:1,alpha:.13,org:[gx0,0],floor:5})}
  // on a wide screen the flowers in front reach up to the road: they lie down where there are spikes behind them
  const red=[];if(!portrait)for(const o of G.c.things)if(o.t==='spike'&&!o.dead&&o.x>gx0-2&&o.x<gx0+vw+2)red.push(o.x-gx0);if(!portrait){const pit=(a,b)=>{if(b>gx0-2&&a<gx0+vw+2)red.push([a-gx0,b-gx0])};for(const g of G.c.gaps)if(!g.card)pit(g.a,g.b);for(const o of G.c.things)if(o.t==='bridge')pit(o.a,o.b)}const duck=x=>{let d=9;for(const r of red)d=Math.min(d,r[0]===undefined?Math.abs(r-x):Math.max(0,r[0]-x,x-r[1]));return .30+.70*ease(clamp((d-1.0)/1.5,0,1))};
  for(let k=0;k<2;k++){const p=gx0*[1.28,1.7][k],cs=[2.6,4.4][k];
    for(let i=Math.floor(p/cs)-1;i<=Math.ceil((p+vw)/cs)+1;i++){const r=hsh(i*3.1+k*5);if(r>.72)continue;const x=(i+hsh(i*2.2)*.7)*cs,s=[.72,1.15][k]*(.75+.5*hsh(i*8.3));D.spr(A.at[r<.42?'f0':'f1'],x-p,foreH(k,x)-gy0*[.10,.16][k],(hsh(i)<.5?-1:1)*s,s*duck(x-p),Math.sin(time*1.0+i*1.3)*.03-(mode==='play'?Math.min(.10,G.vx*.006):0),1)}
    D.flushS(A.tex);
    D.layer(8+k,{c:w.Fo[k],sh,shade:.42,soft:.75,flat:1,org:[p,0]})}
  D.lt=ONE;
}
const foreH=(k,x)=>(portrait?[.95,-.1]:[-.2,-.95])[k]+[.42,.38][k]*Math.sin(x*[.33,.27][k]+k*2)+[.16,.12][k]*Math.sin(x*.9+k);

// ---- things that are drawn rather than cut: they move too much to be pictures
// a white thread that something hangs from, with its own thin shadow so that it shows on a pale sky
const twine=(x,y,h,w)=>{const S=w.Sh;quad([x+.012,y],[x+.062,y],[x+.062,y+h],[x+.012,y+h],[S[0],S[1],S[2]],1,.30);quad([x-.026,y],[x+.020,y],[x+.020,y+h],[x-.026,y+h],[1,.985,.95],1,.95)};
const quad=(a,b,c,d,k,l,al)=>{D.tri(a[0],a[1],b[0],b[1],c[0],c[1],k[0]*l,k[1]*l,k[2]*l,al);D.tri(a[0],a[1],c[0],c[1],d[0],d[1],k[0]*l*.96,k[1]*l*.96,k[2]*l*.96,al)};
function ringTrack(o,X,Y){
  const N=36,R0=o.r+.12,A=palOf('fox'),run=G.st==='loop'&&G.lp===o?G.la:o.used?99:-1;
  const grow=clamp((vw*1.05-X(o.x)+R0)/(vw*.20),0,1),m=Math.ceil(N*ease(grow));
  for(let i=0;i<m;i++){const a=i/N*6.283,b=(i+1)/N*6.283,off=q=>(q/6.283-.5)*.9,pt=(q,r)=>[X(o.x)+Math.sin(q)*r+off(q),Y(o.y)+o.r-Math.cos(q)*r+.0];
    const near=run>=0&&run<90?Math.exp(-((a-run)**2)*5)*.28:0,w=.52+near;const col=(i>>1)&1?A[0]:[1,.975,.93],l=.80+.22*Math.cos(a-2.4);
    quad(pt(a,R0),pt(b,R0),pt(b,R0+w),pt(a,R0+w),col,l,1)}}
// a gold square: a little sheet of gold leaf, turning. One you have already won is only an outline of itself
function square(o,X,Y){
  const had=run.S&&(rec().c>>o.i&1),u=o.got?(time-(o.t0||time))/.5:0;if(u>=1)return;const a=time*2.1+o.x,c=Math.cos(a),w=.50*Math.max(.12,Math.abs(c))*(1+u*1.6),h=.50*(1+u*1.6),x=X(o.x),y=Y(o.y)+Math.sin(time*2.4+o.x)*.10+u*1.2,al=(1-u)*(had?.42:1),l=.86+.16*Math.abs(c),K=c>0?[1,.80,.34]:[.95,.66,.22];
  D.flushT(.045,W[world].Sh);D.plain=true;for(let i=0;i<14;i++){const p=i*.4488,q=p+.4488,R=.98+.08*Math.sin(time*3);D.tri(x,y,x+Math.cos(p)*R,y+Math.sin(p)*R,x+Math.cos(q)*R,y+Math.sin(q)*R,1,.93,.66,.20*al)}
  for(let i=0;i<8;i++){const p=i*.7854+time*.5,L=1.2+.12*Math.sin(time*4+i*2);D.tri(x+Math.cos(p-.07)*.72,y+Math.sin(p-.07)*.72,x+Math.cos(p+.07)*.72,y+Math.sin(p+.07)*.72,x+Math.cos(p)*L,y+Math.sin(p)*L,1,.88,.50,.75*al)}D.flushT();D.plain=false;
  if(u>0){D.plain=true;D.tri(x,y+h*1.25,x+w*1.25,y,x-w*1.25,y,1,.93,.62,al);D.tri(x-w*1.25,y,x+w*1.25,y,x,y-h*1.25,1,.88,.5,al);D.flushT();D.plain=false;return}
  const A=[x,y+h*1.25],B=[x+w*1.25,y],C=[x,y-h*1.25],E=[x-w*1.25,y];D.tri(...A,...B,...C,K[0]*l,K[1]*l,K[2]*l,al);D.tri(...A,...C,...E,1,K[1]*1.12,K[2]*1.5,al);D.tri(x,y+h*.55,x+w*.55,y,x,y-h*.55,1,.95,.74,al*.8)}
// the paper you can stand on above the ground. How it is held up tells you what it does: a pillar stays, a concertina rides up and down,
// two threads mean that it will fall
const dip=L=>L.hit?Math.exp(-(G.t-L.hit)*6)*Math.sin((G.t-L.hit)*20)*.16:0;
function stand(L,X,Y,w){
  const a=X(L.a),b=X(L.b),y=Y(L.y)-.4-dip(L),m=(a+b)/2,c=hex(w.ground[1]),d=hex(w.ground[2]||w.ground[1]),W2=(b-a)*.5;
  if(L.kind==='S'){const n=9,h=1.25;for(let i=0;i<n;i++){const t=y-i*h,k=.96-i*.045,e=W2*(.70-.035*i),f=W2*(.70-.035*(i+1)),q=i&1?.18:-.18,z=i&1?-.18:.18;quad([m-e,t],[m+q*W2,t],[m+z*W2,t-h],[m-f,t-h],c,k,1);quad([m+q*W2,t],[m+e,t],[m+f,t-h],[m+z*W2,t-h],d,k*.9,1)}}
  else if(L.kind==='M'){const y1=Y(L.y0)-15,n=17,h=(y-y1)/n;for(let i=0;i<n;i++){const t=y-i*h,e=W2*.62,s=i&1?1:-1,k=i&1?.98:.80;quad([m-e+s*.13,t],[m+e+s*.13,t],[m+e-s*.13,t-h],[m-e-s*.13,t-h],i&1?[1,.95,.85]:hex(w.ground[0]),k,1)}}
  else{const g=L.gone?clamp((G.t-L.gone-.72)*5,0,1):0,up=(vh+3-y)*(1-g);if(g<1)for(const x of[a+.25,b-.25])twine(x,y+.3,up,w)}}
function shelf(L,X,Y,w){
  const F=L.kind==='F',sh=F&&L.gone?clamp((G.t-L.gone)*2.5,0,1)*Math.sin(G.t*55)*.045:0,a=X(L.a)-.12+sh,b=X(L.b)+.12+sh,y=Y(L.y)-dip(L),g=L.kind?hex(w.ground[0]):hex('#e9b765'),top=[1,.985,.94],n=Math.max(2,Math.round((b-a)/1.1)),s=(b-a)/n;
  if(!L.kind)for(const x of[a+.5,b-.5]){const y0=Y(G.c.h(L.a+.4))-.1;quad([x-.09,y0],[x+.09,y0],[x+.09,y-.3],[x-.09,y-.3],[.93,.86,.76],1,1);D.tri(x-.09,y-.95,x-.09,y-.35,x-.7,y-.35,.88,.80,.70,1);D.tri(x+.09,y-.95,x+.09,y-.35,x+.7,y-.35,.97,.91,.82,1)}
  quad([a+.05,y-.40],[b-.05,y-.40],[b,y-.02],[a,y-.02],g,.86,1);                         // the edge of the card
  for(let i=0;i<n;i++){const x=a+(i+.5)*s,R=s*.40,k=i&1?.95:.84;for(let j=0;j<5;j++){const u=j*.6283,v=u+.6283;D.tri(x,y-.37,x+Math.cos(u)*R,y-.37-Math.sin(u)*R*.55,x+Math.cos(v)*R,y-.37-Math.sin(v)*R*.55,g[0]*k,g[1]*k,g[2]*k,1)}}  // round scallops hanging under it
  quad([a-.06,y-.10],[b+.06,y-.10],[b+.02,y+.03],[a-.02,y+.03],top,1,1)}
// DANGER. One shape, one colour, in every world: red teeth with white tips on a dark bar. Nothing else on the page looks like this,
// and nothing else hurts. They are drawn last, over everything that stands on the ground
const RED=[hex('#a30d2b'),hex('#f0203f')],BAR=hex('#3d0a1c'),WHITE=[1,.99,.97];
function tooth(x,y,w,h,i){
  const o=.075,t=.30,m=h*(1-t),wm=w*t,g=.5+.5*Math.sin(time*3.2-i*.9);D.tri(x-w-o,y-.02,x+w+o,y-.02,x,y+h+o*3.2*Math.sign(h),...WHITE,1);
  D.tri(x-w,y,x+w*.12,y,x,y+h,...RED[0],1);D.tri(x+w*.12,y,x+w,y,x,y+h,...RED[1],1);
  const k=.93+.07*g;D.tri(x-wm,y+m,x+wm*.12,y+m,x,y+h,.86,.84,.88,1);D.tri(x+wm*.12,y+m,x+wm,y+m,x,y+h,k,k,k,1)}
function teeth(a,b,y,h,up,slope){const n=Math.max(2,Math.round((b-a)/.46)),s=(b-a)/n;for(let i=0;i<n;i++){const u=i+.5,x=a+u*s;tooth(x,y+(slope||0)*(x-(a+b)/2),s*.47,h*(i&1?1:.84)*up,x+i)}
  const q=(slope||0)*(b-a)/2;quad([a-.08,y-.17-q],[b+.08,y-.17+q],[b+.08,y+.06+q],[a-.08,y+.06-q],BAR,1,1)}
function pits(gx0,X,Y,w){ // drawn before whatever stands in the pit
  const c=G.c,row=(a,b,y)=>{if(b<gx0-1||a>gx0+vw+1||b<cutX+.4)return;const p=X(Math.max(a,cutX+.2))+.14,q=X(b)-.14;if(q-p>.6)teeth(p,q,Y(y)-FoldSim.PIT-1.15,1.25,1)};
  for(const g of c.gaps)if(!g.card&&!g.back)row(g.a,g.b,g.y);for(const o of c.things)if(o.t==='bridge')row(o.a,o.b,Math.min(c.h(o.a-.05),c.h(o.b+.05)));
  for(const L of c.ledges)if(L.kind==='R')for(const h of L.holes)row(h.a,h.b,h.y);
  D.flushT(.05,w.Sh)}
// the same red teeth on the same dark bar, hanging under a strip of card on threads: the one place where you must stay low
function veil(L,X,Y,w){
  const o=L.hang,a=X(L.a),b=X(L.b),p=clamp((vw*1.04-a)/(vw*.24),0,1),dn=p>=1?0:(1-p)*(1-p)*7-Math.sin(p*3.1416)*.32*p,sw=Math.sin(time*1.3+L.a)*.03,top=Y(L.y)-dip(L)+dn+sw,up=vh-top+4,n=Math.max(3,Math.round((b-a-.9)/.62)),s=(b-a-.9)/n,F=o.dead?G.t-o.dead:-1;
  for(const x of[a+.35,b-.35])twine(x,top,up,w);
  if(F<1.2)for(let i=0;i<n;i++){const f=F>0?Math.max(0,F-hsh(i*3.1)*.12):0,x=a+.45+(i+.5)*s+f*(hsh(i*1.7)-.5)*5;tooth(x,top-.36-9*f*f,s*.47,-(i&1?1:.84),i)}
  quad([a+.02,top-.42],[b-.02,top-.42],[b-.02,top-.17],[a+.02,top-.17],BAR,1,1);quad([a-.06,top-.19],[b+.06,top-.19],[b+.02,top+.03],[a-.02,top+.03],[1,.985,.94],1,1)}
function hazards(gx0,X,Y){
  const c=G.c;for(const L of c.ledges)if(L.kind==='Q'&&L.b>gx0-1&&L.a<gx0+vw+1)veil(L,X,Y,W[world]);
  for(const o of c.things){if(o.t!=='spike'||o.x<gx0-3||o.x>gx0+vw+2||o.x<cutX+.6)continue;const x=X(o.x),y=Y(c.h(o.x))+.05+ripple(o.x),up=o.dead?.2:Math.max(.05,popUp(x,0));
    if(o.tall){tooth(x-.42,y,.27,1.62*up,1);tooth(x+.42,y,.27,1.62*up,2);tooth(x,y,.36,2.72*up,3);quad([x-.80,y-.17],[x+.80,y-.17],[x+.80,y+.07],[x-.80,y+.07],BAR,1,1)}
    else teeth(x-.66,x+.66,y,1.3,up,clamp(c.slope(o.x),-.7,.7))}
  D.flushT(.06,W[world].Sh)}
const spiked=(x,d)=>G.c.things.some(o=>o.t==='spike'&&Math.abs(o.x-x)<d);
// the end of a stage: a paper arch with a ribbon across it
function gate(o,X,Y){
  const c=G.c,x=X(o.x),y=Y(c.h(o.x)),Hh=5.6,cream=[1,.975,.93],up=clamp((vw*1.02-x)/(vw*.30),0,1),A=[hex('#e0573f')],H=Hh*(up<1?1+2.2*Math.pow(up-1,3)+1.2*Math.pow(up-1,2):1);if(up<=0)return;
  if(G.done){D.flushT(.06,W[world].Sh);const t=wonT,F=W[world].Conf,pop=(d,s)=>{const u=clamp((t-d)/.42,0,1);return u<=0?0:(1-Math.pow(1-u,3))*(1+.22*Math.sin(u*3.1416)*(s||1))};
    for(const[dx,dy,R,n,q,d]of[[-1.5,.1,1.75,18,F[1],.05],[1.5,.1,1.75,18,F[3],.12],[0,.55,2.7,24,A[0],.0],[0,.55,1.85,20,cream,.07],[0,.55,1.05,15,[1,.80,.42],.13]]){const o=pop(d);if(o>0)fan(x+dx,y+H+dy,R*(.4+.6*o),n,q,6.2832*Math.min(1,o),-1.57+t*.12*(dx<0?-1:1),.14)}
    D.plain=true;for(let k=0;k<12;k++){const s=k&1?1:-1,e=hsh(k*3.7),t0=t-.02-.05*(k>>1);if(t0<=0||t0>3.4)continue;const vx=s*(1.2+3.6*e)+2.6,vy=9.5+6*hsh(k*1.9),c=mul3(F[k%5],W[world].lt||ONE),P=q=>{const T=Math.max(0,t0-q*.05),dr=1-Math.exp(-1.7*T);return[x+s*1.5+vx*dr/1.7*1.6+Math.sin(T*5+k*2-q*.62)*.30*Math.min(1,T*2.4),y+H*.92+vy*dr/1.7-2.5*T*T/(1+.5*T)+Math.cos(T*6+k-q*.55)*.16*Math.min(1,T*3)]};
      let a=P(0);for(let q=1;q<=13;q++){const b=P(q),tw=Math.cos(q*.6+t*5+k),w=.12*tw,m=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/m,ny=(b[0]-a[0])/m,l=tw>0?1.04:.84;quad([a[0]+nx*w,a[1]+ny*w],[b[0]+nx*w,b[1]+ny*w],[b[0]-nx*w,b[1]-ny*w],[a[0]-nx*w,a[1]-ny*w],c,l,clamp((3.4-t0)*2,0,1));a=b}}
    D.plain=false;D.flushT(.05,W[world].Sh)}
  for(const s of[-1,1]){const px=x+s*1.5,n=9;for(let i=0;i<n;i++){const a=y-.2+(H+.2)*i/n,b=y-.2+(H+.2)*(i+1)/n,k=i&1?cream:A[0];quad([px-.17,a],[px+.17,a],[px+.17,b],[px-.17,b],k,s<0?.88:1,1)}const q=y+H;D.tri(px,q+.55,px-.34,q,px+.34,q,1,.80,.34,1)}
  // the banner sags and lifts, with a row of little flags under it
  const n=10,at=i=>{const u=i/n;return[x-1.62+3.24*u,y+H-.25-.30*Math.sin(u*3.14)+Math.sin(time*2.4+i*.7)*.05]};for(let i=0;i<n;i++){const a=at(i),b=at(i+1);quad([a[0],a[1]-.62],[b[0],b[1]-.62],b,a,(i>>1)&1?cream:A[0],i&1?1:.92,1);const m=(a[0]+b[0])/2,s=Math.sin(time*3+i)*.07;D.tri(a[0],a[1]-.62,b[0],b[1]-.62,m+s,a[1]-1.02,...W[world].Conf[i%5],1)}
  // the ribbon, until you run through it
  const g=o.x-G.x;if(!G.done){const N=8,r=y+1.05;for(let i=0;i<N;i++){const u=i/N,v=(i+1)/N,z=q=>Math.sin(q*9+time*5)*.05;quad([x-1.5+3*u,r-.13+z(u)],[x-1.5+3*v,r-.13+z(v)],[x-1.5+3*v,r+.13+z(v)],[x-1.5+3*u,r+.13+z(u)],[.88,.28,.25],i&1?1:.88,1)}}
  else{const t=G.t-G.time;for(const s of[-1,1])for(let i=0;i<5;i++){const f=q=>[x+s*(1.5+Math.sin(t*5+q*.9)*.22*q*.5),y+1.05-q*.24*Math.min(1,t*4)+Math.max(0,1-t*3)*q*.16],a=f(i),b=f(i+1);quad([a[0]-.13,a[1]],[a[0]+.13,a[1]],[b[0]+.13,b[1]],[b[0]-.13,b[1]],[.88,.28,.25],i&1?1:.88,1)}}
}
// small paper fish that keep together under the water and scatter when you come through
function shoals(X,Y,gx0,w){
  const C=[[1,.975,.93],hex('#f4c56a'),hex('#cfe4ea')],deep=[w.Wa[2][0],w.Wa[2][1],w.Wa[2][2]];
  for(const l of G.c.lakes){if(l.b<gx0-2||l.a>gx0+vw+2)continue;const n=Math.max(1,Math.round((l.b-l.a)/16));
    for(let k=0;k<n;k++){const id=l.a*.7+k*3.7,sp=(l.b-l.a)/n,go=Math.sin(time*.22+id),cx=l.a+sp*(k+.5)+go*sp*.26,cy=l.y-2.0-1.1*hsh(id),d=Math.cos(time*.22+id)>0?1:-1,near=Math.exp(-Math.pow((G.x-cx)/3.2,2))*(G.y<l.y+1?1:.25);if(G.c.h(cx-1)>cy-.5||G.c.h(cx+1)>cy-.5)continue;
      const c=mix(C[(hsh(id*3)*3)|0].map((v,i)=>v*w.lt[i]),deep,.18);
      for(let i=0;i<7;i++){const a=i*2.4+id,q=.35+.75*Math.sqrt(i/7),out=1+near*1.9,x=X(cx+Math.cos(a)*q*1.25*out+Math.sin(time*1.3+i)*.08),y=Y(cy+Math.sin(a)*q*.55*out+Math.sin(time*1.9+i*1.7)*.07),s=(.24+.09*hsh(i+id))*1.15,t=Math.sin(time*9+i*1.3)*.10,f=d*(near>.35?(G.x<cx?1:-1)*d:1);
        const p=(u,v)=>[x+u*s*f,y+v*s],A=p(1,0),B=p(.1,.44),E=p(.1,-.44),F=p(-.85,0),K=p(-1.45,.42+t*2),M=p(-1.45,-.42+t*2);
        D.tri(...A,...B,...F,c[0],c[1],c[2],1);D.tri(...A,...F,...E,c[0]*.84,c[1]*.84,c[2]*.86,1);D.tri(...F,...K,...M,c[0]*.92,c[1]*.92,c[2]*.92,1)}}}
  D.flushT(.03,w.Sh)}
function dashStrip(o,X,Y){const c=G.c,s=Math.atan(c.slope(o.x)),ca=Math.cos(s),sa=Math.sin(s),e=o.used?0:1;
  for(let k=0;k<3;k++){const f=((time*2.4-k*.33)%1+1)%1,l=e?.92+.22*Math.max(0,1-f*2):.8,dx=(k-1)*.95,h=.16+.10*Math.max(0,1-f*2.4)*e,T=(x,y)=>[X(o.x)+(x+dx)*ca-y*sa,Y(c.h(o.x))+(x+dx)*sa+y*ca+ripple(o.x)];
    const col=e?[.985,.64,.27]:[.86,.80,.72];quad(T(-.5,h+.42),T(-.05,h+.42),T(.42,h+.02),T(0,h+.02),col,l,1);quad(T(0,h+.02),T(.42,h+.02),T(-.05,h-.36),T(-.5,h-.36),col,l*.84,1)}}
// ---- the creatures you can bounce on. Each world has its own, folded from a few facets
// ---- the railway: a trestle of paper struts, rails along the top of it, and a farm cart that you ride in
const WOOD=['#e8a75c','#c97b3f','#8a4b34','#5b3340'].map(hex);
function trestle(L,X,Y,w){
  const c=G.c,at=x=>c.line(L,x),gone=x=>L.holes.some(h=>x>h.a-.05&&x<h.b+.05),x0=Math.max(L.a,camX-2),x1=Math.min(L.b,camX+vw+2),B=mix(WOOD[2],w.haze,.10),C=mix(WOOD[2],w.haze,.30),st=2.8,bar=(ax,ay,bx,by,W,k,l)=>{const dx=bx-ax,dy=by-ay,q=Math.hypot(dx,dy)||1,nx=-dy/q*W,ny=dx/q*W;quad([X(ax)+nx,Y(ay)+ny],[X(bx)+nx,Y(by)+ny],[X(bx)-nx,Y(by)-ny],[X(ax)-nx,Y(ay)-ny],k,l,1)};
  const bot=L.y-17;D.flushT(.04,w.Sh);
  for(let i=Math.floor((x0-L.a)/st)-1;L.a+i*st<x1+st;i++){const x=L.a+(i+.5)*st,n=x+st;if(x<L.a-.1||x>L.b)continue;const y=at(x)-.4;if(!gone(x)&&!gone(n)&&n<L.b)for(let k=0;k<4;k++){const u=L.y-2-k*4,v=u-4,ya=Math.min(y,u),yb=Math.min(at(n)-.4,u);if(ya>v){bar(x,ya,n,v,.055,C,k&1?.92:1);bar(x,v,n,yb,.055,C,.86)}bar(x,v,n,v,.07,B,.88)}}
  D.flushT(.035,w.Sh);
  for(let i=Math.floor((x0-L.a)/st)-1;L.a+i*st<x1+st;i++){const x=L.a+(i+.5)*st;if(x<L.a-.1||x>L.b)continue;const h=gone(x),y=(h?L.holes.find(h=>x>h.a-.05&&x<h.b+.05).y-3.9:at(x)-.3);bar(x-.02,y,x-.02,bot,.13,B,1.04);bar(x+.10,y,x+.10,bot,.05,B,.80)}
  D.flushT(.045,w.Sh);
  // the track itself: a beam, sleepers on it, and a pale rail
  const S=.45;for(let x=L.a+Math.max(0,Math.floor((x0-L.a)/S))*S,i=Math.round((x-L.a)/S);x<x1;x+=S,i++){const e=Math.min(L.b,x+S);if(gone(x)||gone(e))continue;const a=at(x),b=at(e),A=X(x),Z=X(e)+.01;
    quad([A,Y(a)-.16],[Z,Y(b)-.16],[Z,Y(b)-.62],[A,Y(a)-.62],i>>1&1?WOOD[0]:WOOD[1],1,1);quad([A,Y(a)-.62],[Z,Y(b)-.62],[Z,Y(b)-.72],[A,Y(a)-.72],WOOD[2],1,1);if(i&1)quad([A+.04,Y(a)+.0],[A+.30,Y(at(x+.3))+.0],[A+.30,Y(at(x+.3))-.26],[A+.04,Y(a)-.26],WOOD[3],1.1,1);
    quad([A,Y(a)+.06],[Z,Y(b)+.06],[Z,Y(b)-.07],[A,Y(a)-.07],[1,.965,.88],1,1)}
  // where it is broken the planks stick out
  for(const h of L.holes)for(const[x,s]of[[h.a,1],[h.b,-1]]){if(x<x0-1||x>x1+1)continue;const y=at(x-s*.1);D.tri(X(x)-s*.3,Y(y)-.12,X(x)-s*.3,Y(y)-.40,X(x)+s*.75,Y(y)-.05-.2*hsh(x),...WOOD[0],1);D.tri(X(x)-s*.3,Y(y)-.38,X(x)-s*.3,Y(y)-.68,X(x)+s*.45,Y(y)-.75,...WOOD[1],1);D.tri(X(x)-s*.2,Y(y)+.06,X(x)-s*.2,Y(y)-.07,X(x)+s*.95,Y(y)+.28,1,.965,.88,1)}
  D.flushT(.05,w.Sh)}
let adrift=null; // the cart when you have left it
const CARTX=3; // it stands waiting this far along the rails
function aboard(){const L=G.on;P.cx=L&&!L.used?clamp(L.a+CARTX-G.x,-5,CARTX):-4;if(L)L.used=1;P.hopin=1;Snd.great('cart');say(GREAT.cart.n,2100,GREAT.cart.s);cam.shake=.08;conf(16,G.x+P.cx,G.y+.5,6,{vx:3,vy:4,m:.8,s:.14,c:[TINT.cart,[1,.96,.86],WOOD[1]]})}
function cart(x,y,rot,w,back){
  const ca=Math.cos(rot),sa=Math.sin(rot),q=(a,b)=>[x+a*ca-b*sa,y+a*sa+b*ca],Q=(a,b,c,d,k,l)=>quad(q(...a),q(...b),q(...c),q(...d),k,l,1),wh=[-1.55,1.45],spin=-G.x/.5;
  const wheel=(a,far)=>{const m=q(a,.5);D.plain=true;disc(m[0],m[1],.60,16,[1,.985,.95],1);D.flushT(.04,w.Sh);D.plain=false;disc(m[0],m[1],.53,14,far?WOOD[3]:WOOD[2],1);disc(m[0],m[1],.36,12,WOOD[0],1);for(let i=0;i<3;i++){const A=spin+i*1.0472,c=Math.cos(A)*.40,s=Math.sin(A)*.40,n=.06;quad([m[0]-c-s*n*2,m[1]-s+c*n*2],[m[0]+c-s*n*2,m[1]+s+c*n*2],[m[0]+c+s*n*2,m[1]+s-c*n*2],[m[0]-c+s*n*2,m[1]-s-c*n*2],WOOD[2],1,1)}disc(m[0],m[1],.12,8,[1,.80,.34],1);D.flushT()};
  if(back){ // behind you: the far side of the cart and the load
    Q([-2.5,1.0],[2.4,1.0],[2.6,2.15],[-2.75,2.15],WOOD[2],.92);D.flushT(.04,w.Sh);
    for(const[a,b,R,k]of[[-2.05,2.15,.62,0],[-1.05,2.05,.55,1],[2.0,2.05,.50,2]]){const m=q(a,b+Math.abs(Math.sin(time*13+a))*.05*Math.min(1,G.vx/20));D.plain=true;disc(m[0],m[1],R+.07,16,[1,.985,.95],1);D.flushT(.04,w.Sh);D.plain=false;for(let i=0;i<10;i++){const u=i*.6283+a,v=u+.6283,l=.86+.2*Math.cos((u+v)/2-2.1),C=i&1?hex('#f29a48'):hex('#e5792f');D.tri(m[0],m[1],m[0]+Math.cos(u)*R,m[1]+Math.sin(u)*R*.86,m[0]+Math.cos(v)*R,m[1]+Math.sin(v)*R*.86,C[0]*l,C[1]*l,C[2]*l,1)}const t=q(a,b+R*.75),t2=q(a+.12,b+R*1.25);D.tri(t[0]-.09,t[1],t[0]+.09,t[1],t2[0],t2[1],.42,.52,.31,1)}D.flushT();return}
  D.plain=true;Q([-2.62,.62],[2.50,.62],[2.88,1.98],[-3.02,1.98],[1,.985,.95],1);D.flushT(.06,w.Sh);D.plain=false;
  for(let i=0;i<3;i++){const u=i/3,v=(i+1)/3,l=u=>-2.54-.40*u,rr=u=>2.42+.38*u,h=u=>.70+1.2*u;Q([l(u),h(u)],[rr(u),h(u)],[rr(v),h(v)-.05],[l(v),h(v)-.05],WOOD[i&1?1:0],i===2?1.06:1);Q([l(v),h(v)-.05],[rr(v),h(v)-.05],[rr(v),h(v)],[l(v),h(v)],WOOD[2],1)}
  for(const a of[-1.9,-.05,1.8])Q([a-.13,.70],[a+.13,.70],[a*1.06+.13,1.9],[a*1.06-.13,1.9],WOOD[2],1);
  D.flushT();for(const a of wh)wheel(a)}
// a paper lantern on its thread: pleats of paper round nothing at all. Land on it and it lights, and off it goes into the sky
const disc=(x,y,R,n,c,al)=>{for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832;D.tri(x,y,x+Math.cos(a)*R,y+Math.sin(a)*R,x+Math.cos(b)*R,y+Math.sin(b)*R,c[0],c[1],c[2],al)}};
const LAMPS=[['#f7b23c','#ee7f36'],['#fbc95a','#f0953c'],['#f59a5a','#e5673c']].map(q=>q.map(hex)),COLD=['#a79bd8','#7f74b6'].map(hex);
function lantern(o,X,Y,w){
  const on=!!o.lit,u=on?G.t-o.lit:0,b=on?Math.exp(-u*5)*Math.cos(u*17)*.30:0,z=Math.max(0,u-.25),fly=ease(clamp(z/1.9,0,1)),sw=Math.sin(time*1.3+o.n*1.9),x=lerp(X(o.x)+sw*.10,vw*(.15+.10*o.n)+sw*.5,fly),grow=on?1-.42*fly:popUp(X(o.x),0),top=lerp(Y(o.y)+sw*.05-Math.max(0,b)*.9,vh*(.63+.022*o.n)+z*(.35+z*.10),fly),W0=1.22*(1+b*.35)*grow,H0=2.25*(1-b*.6)*grow;if(top>vh+4||x<-4||x>vw+4||grow<=0)return;
  // once it is lit it keeps you company, higher and higher and further off
  const k=on?Math.min(1,u*9):0,C=LAMPS[o.n%3],N=9,wide=t=>W0*(.52+.48*Math.pow(Math.sin(3.1416*(.08+.84*t)),.75)),y=t=>top-.16-(H0-.32)*t,mix=(a,c)=>[lerp(a[0],c[0],k),lerp(a[1],c[1],k),lerp(a[2],c[2],k)],cap=hex(on?'#7a3b2a':'#3f3a6e');
  if(!on){const ty=vh+4;quad([x-.022,top],[x+.022,top],[x+.022,ty],[x-.022,ty],[.85,.86,1],1,.55)}
  D.flushT(.04,w.Sh);D.plain=true;
  D.flushT();if(k>0){const r=lerp(8.5,5.6,fly)*(1+.04*Math.sin(time*5+o.n));D.spr(shared.at.glow,x,top-H0*.5,r,r,0,.62*k);D.flushS(sharedTex)}
  const e=.075;for(let i=0;i<N;i++){const a=i/N,c=(i+1)/N;const u=i?0:e,v=i<N-1?0:e;quad([x-wide(a)-e,y(a)+u],[x+wide(a)+e,y(a)+u],[x+wide(c)+e,y(c)-v],[x-wide(c)-e,y(c)-v],[1,.985,.95],1,1)}D.flushT(.045,w.Sh);D.plain=false;
  for(let i=0;i<N;i++){const a=i/N,c=(i+1)/N,m=(a+c)/2,p=wide(m)*1.05,hot=1-Math.abs(m-.5)*1.5;for(const[l,q]of[[a,c]]){const A=[x-wide(l),y(l)],B=[x+wide(l),y(l)],Q=[x+p,y(m)],R=[x-p,y(m)],E=[x+wide(q),y(q)],F=[x-wide(q),y(q)],T=mix(COLD[0],C[0]),U=mix(COLD[1],C[1]),h=on?1+.16*hot*k:1;quad(A,B,Q,R,T,.98*h,1);quad(R,Q,E,F,U,.96*h,1);
      if(k>0){const g=.52*W0*(.6+.4*hot);D.tri(x-g,y(m),x,y(l),x+g,y(m),1,.93,.62,.75*k*hot);D.tri(x-g,y(m),x+g,y(m),x,y(q),1,.90,.55,.65*k*hot)}}}
  quad([x-.62*grow,top-.02],[x+.62*grow,top-.02],[x+.54*grow,top-.24],[x-.54*grow,top-.24],cap,1.1,1);quad([x-.44*grow,top-H0+.20],[x+.44*grow,top-H0+.20],[x+.36*grow,top-H0],[x-.36*grow,top-H0],cap,.9,1);
  const f=Math.sin(time*3+o.n)*.10;for(const q of[-.10,0,.10])D.tri(x+q-.04,top-H0,x+q+.04,top-H0,x+q*1.6+f,top-H0-.75,...(on?C[0]:COLD[0]),1)}
// snow: a heap to run into, and men made of it to knock over
const SNOW=[[1,1,1],[.87,.925,1],[.71,.80,.95],[.55,.66,.87]];
function ballOf(x,y,R,rot,n,sd){ // a crumpled sheet: every facet catches the light in its own way, and the light stays where it is while it turns
  const p=(i,m,r)=>{const a=rot+(i+(hsh(sd+i*3.7+m)-.5)*.5)/m*6.2832;return[x+Math.cos(a)*r*R,y+Math.sin(a)*r*R]},rings=[[n,1],[Math.round(n*.62),.66],[Math.max(4,Math.round(n*.34)),.30]],lit=(a,b,c,i)=>{const mx=(a[0]+b[0]+c[0])/3-x,my=(a[1]+b[1]+c[1])/3-y,l=clamp(.60+(-mx*.42+my*.66)/R*.78+(hsh(sd+i*1.9)-.5)*.24,0,1),q=l*2.999|0,A=SNOW[3-q],B=SNOW[Math.max(0,2-q)],f=l*2.999-q;D.tri(a[0],a[1],b[0],b[1],c[0],c[1],lerp(A[0],B[0],f),lerp(A[1],B[1],f),lerp(A[2],B[2],f),1)};let id=0;
  for(let k=0;k<2;k++){const[A,ra]=rings[k],[B,rb]=rings[k+1];let i=0,j=0;while(i<A||j<B){if(j>=B||i<A&&(i+1)/A<=(j+1)/B){lit(p(i%A,A,ra),p((i+1)%A,A,ra),p(j%B,B,rb),id++);i++}else{lit(p(i%A,A,ra),p((j+1)%B,B,rb),p(j%B,B,rb),id++);j++}}}
  const[Z,rz]=rings[2];for(let i=0;i<Z;i++)lit(p(i,Z,rz),p((i+1)%Z,Z,rz),[x,y],id++)}
function drift(o,X,Y,w){
  const x=X(o.x)+1.2,y=Y(G.c.h(o.x+1.2)),k=1+.02*Math.sin(time*3);D.flushT(.045,w.Sh);
  for(const[R,H,c,d]of[[3.3,2.5,SNOW[3],.3],[2.8,1.9,SNOW[2],-.35],[2.5,1.35,SNOW[1],.35],[1.9,.75,SNOW[0],-.2]]){const n=9;D.plain=true;const at=(i,e)=>{const a=Math.PI*(1-i/n);return[x+d+Math.cos(a)*(R+e)*k,y-.25+Math.max(0,Math.sin(a))*(H+e)*(1+.10*Math.sin(i*2.7+R*3))]};for(let i=0;i<n;i++){const a=at(i,.07),b=at(i+1,.07);D.tri(x+d,y-.3,a[0],a[1],b[0],b[1],1,1,1,1)}D.flushT(.05,w.Sh);D.plain=false;for(let i=0;i<n;i++){const a=at(i,0),b=at(i+1,0),l=.95+.07*((i*5)%3)/2;D.tri(x+d,y-.3,a[0],a[1],b[0],b[1],c[0]*l,c[1]*l,c[2]*l,1)}D.flushT()}
  for(let i=0;i<5;i++){const a=time*1.6+i*1.257,r=2.4+.4*Math.sin(time*2+i);const px=x+Math.cos(a)*r,py=y+2.6+Math.sin(a*1.3)*.7,s=.13;D.tri(px-s,py,px+s,py,px,py+s*1.5,1,1,1,.95);D.tri(px-s,py,px+s,py,px,py-s*1.5,.86,.92,1,.95)}}
const SCARF=['#2f8f8a','#f0a93a','#7a5bb0','#4b84c4'].map(hex);
function snowman(o,X,Y,w){
  const u=o.dead?G.t-o.dead:-1;if(u>1.5)return;const g=popUp(X(o.x),0);if(g<=0)return;const s=o.s*g,x=X(o.x),y=Y(G.c.h(o.x))-.1+ripple(o.x)*1.5,c=SCARF[(o.id|0)%4],hop=u<0?Math.abs(Math.sin(time*3+o.x))*.08:0,f=(vx,vy,r)=>u<0?[0,0,0]:[vx*u,vy*u-17*u*u,r*u],A=f(9,7,-5),B=f(15,13,7),H=f(12,18,-9);
  const edge=(px,py,R)=>{D.plain=true;disc(px,py,R+.075,18,[1,1,1],1);D.flushT(.045,w.Sh);D.plain=false};
  const a=[x+A[0],y+.72*s+A[1]],b=[x+B[0]+Math.sin(time*2+o.x)*.04,y+(1.72+hop)*s+B[1]];edge(a[0],a[1],.80*s);ballOf(a[0],a[1],.80*s,A[2]+.4,11,o.x|0);D.flushT();
  if(u<0){quad([x-.46*s,y+1.34*s],[x+.46*s,y+1.34*s],[x+.42*s,y+1.12*s],[x-.42*s,y+1.12*s],c,1,1);const v=Math.sin(time*6+o.x)*.12;quad([x-.30*s,y+1.24*s],[x-.52*s,y+1.20*s],[x-1.15*s,y+(1.05+v)*s],[x-1.05*s,y+(1.32+v)*s],c,.86,1);D.flushT(.03,w.Sh)}
  edge(b[0],b[1],.52*s);ballOf(b[0],b[1],.52*s,B[2]+1,9,(o.x|0)+7);D.flushT();
  const R=B[2],ca=Math.cos(R),sa=Math.sin(R),q=(p,r)=>[b[0]+(p*ca-r*sa)*s,b[1]+(p*sa+r*ca)*s];D.plain=true;for(const e of[-.30,-.02]){const m=q(e,.12);disc(m[0],m[1],.062*s,7,[.20,.17,.28],1)}D.flushT();D.plain=false;D.tri(...q(-.12,.04),...q(-.10,-.13),...q(-.66,-.08),.94,.56,.24,1);
  const h=[b[0]+(H[0]-B[0]),b[1]+.40*s+(H[1]-B[1])],K=hex('#3d3a63'),rr=H[2],cc=Math.cos(rr),ss=Math.sin(rr),t=(p,r)=>[h[0]+(p*cc-r*ss)*s,h[1]+(p*ss+r*cc)*s];quad(t(-.52,0),t(.52,0),t(.50,.12),t(-.50,.12),K,.9,1);quad(t(-.32,.12),t(.32,.12),t(.36,.66),t(-.36,.66),K,1.1,1);quad(t(-.325,.14),t(.325,.14),t(.33,.27),t(-.33,.27),c,1,1);D.flushT(.035,w.Sh)}
// you, rolled up in it: your tail and your ears stick out, and so does whatever you have run over
function rolled(gx,gy,w){
  const R=G.R,x=G.x-gx,y=G.y-gy+R*.94,a=P.spin,C=palOf('fox'),q=(b,r)=>[x+Math.cos(a+b)*r,y+Math.sin(a+b)*r],tri=(A,B,E,c,l)=>D.tri(...A,...B,...E,c[0]*l,c[1]*l,c[2]*l,1);
  const parts2=(e,W)=>{const col=c=>W?[1,.985,.95]:c;tri(q(-.52/R-e,R*.9),q(.52/R+e,R*.9),q(.05,R+1.55+e*2),col(C[0]),1);tri(q(-.23/R-e,R+.85),q(.27/R+e,R+.85),q(.05,R+1.55+e*2),col(C[1]),1);
    for(const s of[-1,1])tri(q(2.5+(s*.42-.26)/R-e,R*.93),q(2.5+(s*.42+.26)/R+e,R*.93),q(2.5+s*.54/R,R+.86+e*2),col(s<0?C[0]:C[2]),1);
    for(let i=0;i<Math.min(7,G.men||0);i++){const b=1.1+i*2.399,h=.30;const c=SCARF[i%4];if(i&1){tri(q(b-h/R-e,R*.96),q(b+h/R+e,R*.96),q(b+h*.9/R+e,R+.52+e),col(hex('#3d3a63')),1.1);tri(q(b-h/R-e,R*.96),q(b+h*.9/R+e,R+.52+e),q(b-h*.9/R-e,R+.52+e),col(hex('#3d3a63')),1)}else{tri(q(b-.12/R-e,R*.96),q(b+.12/R+e,R*.96),q(b+.6/R,R+.42+e*2),col(c),1);tri(q(b-.12/R-e,R*.96),q(b+.6/R,R+.42+e*2),q(b+.4/R-e,R+.5+e*2),col(c),.86)}}};
  D.plain=true;parts2(.05,1);disc(x,y,R+.09,30,[1,1,1],1);D.flushT(.06,w.Sh);D.plain=false;parts2(0,0);D.flushT(.03,w.Sh);ballOf(x,y,R,a,16,3);D.flushT()}
function critter(o,X,Y,w){
  const x=X(o.x),t=time,d=o.v>0?-1:1,dead=o.dead?Math.min(1,(G.t-o.dead)*3.2):0;if(dead>=1)return;
  const bob=[.03*Math.sin(t*5),Math.abs(Math.sin(t*8))*.06,Math.abs(Math.sin(t*4.4))*.05,0,0][o.w],y=Y(o.y==null?G.c.h(o.x):o.y)+bob+ripple(o.x)*1.6,sy=(1-dead)*(1+.04*Math.sin(t*9)),sx=1+dead*.7,roll=[0,0,(o.x)*2.0,0,Math.sin(t*7)*.10][o.w],S=1.12;
  const q=(a,b)=>[x+a*d*sx*S,y+b*sy*S],tr=(A,B,C,k,l)=>{const a=q(...A),b=q(...B),c=q(...C);D.tri(a[0],a[1],b[0],b[1],c[0],c[1],k[0]*l,k[1]*l,k[2]*l,1)};
  const H=hex,ink=[.20,.13,.19],eye=(a,b,r)=>{const m=q(a,b);D.plain=true;for(let i=0;i<7;i++){const u=i*.8976,v=u+.8976;D.tri(m[0],m[1],m[0]+Math.cos(u)*r,m[1]+Math.sin(u)*r,m[0]+Math.cos(v)*r,m[1]+Math.sin(v)*r,...ink,1)}D.plain=false};
  const disc=(cx,cy,r,n,cs,rot,sq)=>{for(let i=0;i<n;i++){const u=i/n*6.283+rot,v=(i+1)/n*6.283+rot;const c=cs[i%cs.length];tr([cx,cy],[cx+Math.cos(u)*r,cy+Math.sin(u)*r*(sq||1)],[cx+Math.cos(v)*r,cy+Math.sin(v)*r*(sq||1)],c,.92+.14*Math.cos((u+v)/2-2.2))}};
  if(o.w===0){ // a snail
    const s=Math.sin(t*5)*.06,b=H('#e9c79a'),b2=H('#d3a878');tr([-.85-s,0],[.55,0],[.35,.24],b,1);tr([-.85-s,0],[.35,.24],[-.5,.20],b2,1);tr([.35,.24],[.55,0],[.72+s,.62],b,1.05);tr([.55,0],[.98+s,.60],[.72+s,.62],b2,1.05);tr([.72+s,.60],[.98+s,.58],[.86+s,.82],b,1.1);
    disc(-.12,.62,.56,8,[H('#5b86b8'),H('#f3e6cf'),H('#86aed2')],.2);disc(-.12,.62,.27,6,[H('#f3e6cf'),H('#86aed2')],-t*.0+.5);for(const u of[.74,.92]){tr([u-.03+s,.78],[u+.03+s,.78],[u+.10+s,1.12],b,1);eye(u+.10+s,1.13,.06)}}
  else if(o.w===1){ // a crab
    const c=H('#3d93a0'),c2=H('#6fbcc0'),k=Math.sin(t*9),n=.12+.12*Math.sin(t*6);for(const e of[-1,1])for(let i=0;i<3;i++){const p=k*(i&1?1:-1)*.10*e;tr([e*(.35+i*.1),.30],[e*(.42+i*.1),.22],[e*(.62+i*.16)+p,0],c,.82)}
    tr([-.62,.40],[-.34,.72],[.34,.72],c2,1);tr([-.62,.40],[.34,.72],[.62,.40],c,1.05);tr([-.62,.40],[.62,.40],[.30,.14],c,.94);tr([-.62,.40],[.30,.14],[-.30,.14],c2,.86);
    for(const e of[-1,1]){tr([e*.55,.46],[e*.62,.36],[e*.92,.76],c,.95);tr([e*.84,.72],[e*(1.02+n),1.18],[e*1.12,.78],c2,1.05);tr([e*.84,.72],[e*(.74-n),1.16],[e*.98,.84],c,1);tr([e*.16,.70],[e*.22,.70],[e*.21,.96],c,.9);eye(e*.21,.99,.075)}}
  else if(o.w===2){ // a pumpkin rolling along
    disc(0,.58,.60,10,[H('#e5792f'),H('#f29a48')],roll,.94);disc(0,.58,.30,5,[H('#f6b368'),H('#e98a3c')],roll);const c=Math.cos(roll),s=Math.sin(roll),R=(a,b)=>[a*c-b*s,.58+(a*s+b*c)*.94];tr(R(-.09,.54),R(.09,.54),R(.14,.86),H('#6c8450'),1);tr(R(.02,.60),R(.40,.66),R(.18,.80),H('#8aa565'),1);tr(R(-.26,.12),R(-.08,.12),R(-.17,.30),ink,1);tr(R(.08,.12),R(.26,.12),R(.17,.30),ink,1);tr(R(-.26,-.10),R(.26,-.10),R(0,-.32),ink,1)}
  else if(o.w===3){ // a bat
    const f=Math.sin(t*13),b=H('#6d5b9c'),c=H('#8f7cc0'),e=H('#f2a7b8');for(const s of[-1,1]){tr([s*.18,.55],[s*.70,.72+f*.42],[s*.44,.22+f*.10],b,1.05);tr([s*.70,.72+f*.42],[s*1.18,.46+f*.70],[s*.44,.22+f*.10],c,1);tr([s*.70,.72+f*.42],[s*.44,.22+f*.10],[s*.84,.10+f*.46],b,.88);tr([s*.05,.78],[s*.27,.72],[s*.24,1.08],c,1);tr([s*.10,.78],[s*.22,.76],[s*.21,.95],e,1)}
    disc(0,.52,.31,7,[c,b],.3,1.1);eye(-.10,.60,.05);eye(.12,.60,.05);tr([-.10,.44],[-.02,.44],[-.06,.33],[1,1,1],1);tr([.04,.44],[.12,.44],[.08,.33],[1,1,1],1)}
  else{ // a penguin, waddling
    const a=H('#3f4a72'),b=H('#5a6796'),c=Math.cos(roll),s=Math.sin(roll),R=(u,v)=>[u*c-v*s,u*s+v*c];tr(R(-.40,.10),R(.42,.10),R(.46,.70),a,1);tr(R(-.40,.10),R(.46,.70),R(-.40,.72),b,.96);tr(R(-.40,.72),R(.46,.70),R(.30,1.16),a,1.1);tr(R(-.40,.72),R(.30,1.16),R(-.14,1.18),b,1.08);
    tr(R(-.02,.12),R(.42,.12),R(.44,.70),[1,.99,.96],1);tr(R(-.02,.12),R(.44,.70),R(.10,.76),[1,.99,.96],.93);tr(R(.14,.80),R(.42,.80),R(.30,1.08),[1,.99,.96],1);tr(R(.40,.98),R(.42,.84),R(.72,.86),H('#f0a04a'),1);const fl=Math.sin(t*9)*.16;tr(R(-.20,.76),R(-.02,.70),R(-.36-fl,.26),a,.86);for(const e of[-.18,.22])tr([e-.12,.12],[e+.10,.12],[e+.24,Math.max(0,Math.sin(t*7+e*8))*.10],H('#f0a04a'),1);const m=R(.27,.96);eye(m[0],m[1],.05)}
}
// your best so far: paper streamers hung from the sky across the road. You run through them and they tear
function curtain(o,X,Y){
  const x=X(o.x),h=Y(G.c.lakeAt(o.x)?G.c.lakeAt(o.x).y:G.c.gapAt(o.x)?G.c.gapAt(o.x).y:G.c.h(o.x)),top=vh+1.2,C=W[world].Conf,cream=[1,.975,.93],red=[.90,.36,.27],gold=[1,.80,.36],t=o.t?time-o.t:-1,n=11;if(t>4)return;
  const strip=(cx,y0,y1,w,c,ph,k,tail)=>{const m=Math.max(3,Math.ceil(Math.abs(y0-y1)/.75));let a=null;for(let i=0;i<=m;i++){const u=i/m,y=lerp(y0,y1,u),sx=cx+Math.sin(time*1.7+ph-u*3.4)*(.05+.20*u)+k*u*u,tw=.80+.20*Math.cos(time*1.3+ph*1.7-u*5),b=[sx-w*tw,y,sx+w*tw,y],l=i&1?1.02:.93;
      if(a)quad([a[0],a[1]],[a[2],a[3]],[b[2],b[3]],[b[0],b[1]],c,l,1);if(i===m&&tail){D.tri(b[0],b[1],(b[0]+b[2])/2,b[1],b[0]-.02,b[1]-.42,c[0]*l,c[1]*l,c[2]*l,1);D.tri((b[0]+b[2])/2,b[1],b[2],b[3],b[2]+.02,b[1]-.42,c[0]*l,c[1]*l,c[2]*l,1)}a=b}};
  for(let i=0;i<n;i++){const u=(i-(n-1)/2),cx=x+u*.27,c=[red,cream,gold,cream][i&3],end=h+.55+.9*Math.abs(Math.sin(i*2.3)),q=i*1.9;
    if(t<0){const lean=clamp(1-Math.abs(G.x+1-o.x)/3,0,1);strip(cx,top,end,.155,c,q,lean*.5,1);continue}
    const cut=Y(o.y)+1.2+1.3*Math.sin(i*4.1),k=Math.exp(-t*1.6)*Math.cos(t*7+i*.5)*1.5+.2;strip(cx,top+t*t*1.6,cut+t*.5+t*t*1.6,.155,c,q,k,1);
    const f=[cx+(3.2+i%3)*t*Math.exp(-t*.5),cut-.4+3.2*t-5.5*t*t],an=t*(2+i%4)*(i&1?1:-1),L=(cut-end)*.5,ca=Math.cos(an),sa=Math.sin(an),P=(a,b)=>[f[0]+a*ca-b*sa,f[1]-L+a*sa+b*ca];if(L>.2)for(let j=0;j<4;j++){const a=-L+j*L/2,b=a+L/2,w=.155*(.75+.25*Math.cos(t*5+j));quad(P(-w,a),P(w,a),P(w,b),P(-w,b),c,j&1?1.02:.93,1)}}
  // the gold star that hangs in the middle of them
  const sy=h+5.2+Math.sin(time*1.7)*.10+(t<0?0:t*4-3*t*t),sr=(t<0?1.05:Math.max(0,1.05-t*.6)),a0=Math.sin(time*1.2)*.12+(t<0?0:t*5);if(sr>0){const st=(r,l1,l2,c)=>{for(let i=0;i<5;i++){const u=a0+i*1.2566+1.5708;for(const e of[-1,1]){const v=u+e*.6283,l=e<0?l1:l2;D.tri(x,sy,x+Math.cos(u)*r,sy+Math.sin(u)*r,x+Math.cos(v)*r*.46,sy+Math.sin(v)*r*.46,c[0]*l,c[1]*l,c[2]*l,1)}}};st(sr*1.24,1,1,cream);st(sr,1.08,.86,gold)}
}
function flag(x,X,Y,up){const H=up?3.4:2.0;
  const h=G.c.h(x),px=X(x),py=Y(h)+ripple(x),A=palOf('fox'),l=G.c.lakeAt(x);if(G.c.openAt(x)||l&&h<l.y)return;const s=Math.sin(time*2)*.03;D.tri(px-.06,py-.2,px+.06,py-.2,px+.05+s,py+H+.05,.42,.28,.30,1);
  let a=[px+s,py+H],b=[px+s*.7,py+H-.95];for(let i=1;i<=6;i++){const u=i*.30,v=Math.sin(time*5-i*.9)*.10*i/3,c=[px+u,py+H+v],e=[px+u,py+H-.95+v+(i===6?.0:0)],k=i&1?A[0]:A[2],q=.96+.10*Math.cos(time*5-i*.9);if(i<6)quad(a,c,e,b,k,q,1);else{D.tri(a[0],a[1],c[0],c[1],a[0],(a[1]+b[1])/2,k[0]*q,k[1]*q,k[2]*q,1);D.tri(b[0],b[1],e[0],e[1],a[0],(a[1]+b[1])/2,k[0]*q,k[1]*q,k[2]*q,1)}a=c;b=e}
  const sx=px+.72,sy=py+H-.47+Math.sin(time*5-2.2)*.08;for(let i=0;i<5;i++){const u=i*1.2566+1.5708,v=u+.62,z=u-.62;D.tri(sx,sy,sx+Math.cos(z)*.12,sy+Math.sin(z)*.12,sx+Math.cos(u)*.28,sy+Math.sin(u)*.28,1,.97,.9,1);D.tri(sx,sy,sx+Math.cos(v)*.12,sy+Math.sin(v)*.12,sx+Math.cos(u)*.28,sy+Math.sin(u)*.28,1,.93,.8,1)}}
// rooms under the ground, every so often, with somebody asleep or something hidden in them
function dens(w,A,gx0,gy0){
  const q=A.den;if(!q)return;const cs=17;let any=0,ZZ=[];for(let i=Math.floor((gx0-3)/cs);i<=(gx0+vw+3)/cs;i++){if(hsh(i*6.1+G.c.r0*.3)>.74)continue;const x=(i+.3+.4*hsh(i*2.9))*cs;if(x<cutX+3||x<15)continue;const c=G.c,h=Math.min(c.h(x-2),c.h(x),c.h(x+2));let bad=0;for(const d of[-2.4,-1.2,0,1.2,2.4])if(c.openAt(x+d))bad=1;if(bad)continue;
    const y=h-2.55-1.9*hsh(i*4.7),k=((i*2)%5+5)%5,kind=q.kinds[k],s=.94+.3*hsh(i),f=hsh(i*1.3)<.5?-1:1;any=1;D.spr(q.at['r'+(kind==='lamp'||kind==='tea'?2:k&1)],x-gx0,y-gy0,f*s,s,0,1);const kd=q.kinds[k],br=kd==='sleeper'?1+.045*Math.sin(time*1.9+i):1;D.spr(q.at['v'+k],x-gx0,y-gy0-.02,f*s*.92*(2-br),s*.92*br,0,1);if(kd==='sleeper')ZZ.push([x-gx0+f*.55,y-gy0+.35,i])}
  if(any)D.flushS(q.tex);for(const z of ZZ)for(let j=0;j<2;j++){const f=((time*.33+j*.5+z[2]*.3)%1),x=z[0]+f*.5+Math.sin(f*7)*.08,y=z[1]+f*.75,s=.07+.10*f,a=Math.sin(f*3.14)*.95,L=(a0,b0,a1,b1)=>{D.tri(x+a0*s,y+b0*s,x+a1*s,y+b1*s,x+a1*s,y+(b1-.42)*s,1,.98,.92,a);D.tri(x+a0*s,y+b0*s,x+a1*s,y+(b1-.42)*s,x+a0*s,y+(b0-.42)*s,1,.98,.92,a)};D.plain=true;L(-1,1.1,1,1.1);L(-1,-.7,1,-.7);D.tri(x+s*.4,y+s*.8,x+s,y+s*.8,x-s*.4,y-s*.8,1,.98,.92,a);D.tri(x+s*.4,y+s*.8,x-s*.4,y-s*.8,x-s,y-s*.8,1,.98,.92,a);D.plain=false}D.flushT()}
function bridge(o,X,Y,w){
  const A=[[.99,.96,.90],hex('#f2b45c'),hex('#e8795a'),hex('#7fb0ae')];
  for(let i=0;i<o.n;i++){if(o.miss.some(m=>i>=m[0]&&i<m[1]))continue;const x0=o.a+i*o.W,x1=x0+o.W;if(x0<cutX)continue;const d=x0-G.x;
    let up=clamp((8.6-d)/2.6,0,1);up=up<1?1-Math.pow(1-up,2)*Math.cos(up*7.5):1;           // swings up and settles with a wobble
    const f=clamp((-d-o.W-.5)/7,0,1),fall=f*f;const an=-(1-up)*1.75-fall*(2.1+hsh(i+o.a)),px=X(x0),py=Y(o.y)-fall*13-(d<.2&&d>-o.W?.05:0),ca=Math.cos(an),sa=Math.sin(an),Q=(u,v)=>[px+u*ca-v*sa+fall*(hsh(i)-.5)*2,py+u*sa+v*ca],C=A[(i+o.id)%4],l=.94+.10*ca+.05*(i&1);
    quad(Q(.03,-.36),Q(o.W-.03,-.36),Q(o.W-.03,0),Q(.03,0),C,l,1);quad(Q(.03,-.07),Q(o.W-.03,-.07),Q(o.W-.03,0),Q(.03,0),[1,.99,.96],1,1);
    quad(Q(.03,-.36),Q(.42,-.95),Q(.56,-.95),Q(.30,-.36),C,l*.72,1);quad(Q(o.W-.30,-.36),Q(o.W-.56,-.95),Q(o.W-.42,-.95),Q(o.W-.03,-.36),C,l*.72,1);
    if(d<6.4&&d>5&&!(o.snd>=i)){o.snd=i;Snd.card(i)}}
}
function parcel(o,X,Y){
  const t=time,x=X(o.x),y=Y(o.y)+Math.sin(t*2.2)*.16,c=TINT[o.k],r=t*.9,s=.82*(1+.05*Math.sin(t*5)),A=GREAT[o.k];
  D.plain=true;for(let i=0;i<10;i++){const a=i/10*6.283+t*.35,b=a+.24,L=1.55+.35*Math.sin(t*3+i*2.1);D.tri(x+Math.cos(a)*.6,y+Math.sin(a)*.6,x+Math.cos(a)*L,y+Math.sin(a)*L,x+Math.cos(b)*L,y+Math.sin(b)*L,1,.95,.78,.62)}D.plain=false;
  // a folded box turning in the air
  const P3=[];for(let i=0;i<4;i++){const a=r+i*1.5708;P3.push([x+Math.cos(a)*s*.92,Math.sin(a)*.26*s])}
  const F=[];for(let i=0;i<4;i++){const a=P3[i],b=P3[(i+1)%4];if(a[1]+b[1]<0||1)F.push([a[1]+b[1],a,b,i])}F.sort((u,v)=>v[0]-u[0]);
  const top=[x,y+s*1.02],bot=[x,y-s*.98];for(const q of F){const[z,a,b,i]=q,l=.86-.32*z,m=[(a[0]+b[0])/2,y+(a[1]+b[1])*.4];const k=i&1?c:[1,.97,.9];
    D.tri(a[0],y+a[1],b[0],y+b[1],top[0],top[1],k[0]*l,k[1]*l,k[2]*l,1);D.tri(a[0],y+a[1],b[0],y+b[1],bot[0],bot[1],k[0]*l*.82,k[1]*l*.82,k[2]*l*.82,1)}
  for(const d of[-1,1]){const w=.42+.05*Math.sin(t*6);D.tri(x,y+s,x+d*w,y+s+.42,x+d*w*.8,y+s+.02,c[0],c[1],c[2],1)}}
// far off stands the animal that this world is keeping for you, as big as a mountain. It breathes
const GI={L:list(),p:new Float32Array(NP)};
// an animal as big as a hill, cut from the same sheet as the small ones: its white edge, its facets, and an eye that sometimes shuts.
// C its colours, R the white of the edge, z the air in front of it (k of it), e how wide the edge is
function colossus(B,x,y,S,f,C,R,z,k,e,sh,look){
  const L=GI.L,X=L.x;D.plain=true;for(let i=0;i<6;i++){const ex=x+Math.cos(i*1.047)*e,ey=y+Math.sin(i*1.047)*e;for(let n=0;n<L.n*9;n+=9)D.tri(ex+X[n]*S*f,ey+X[n+1]*S,ex+X[n+3]*S*f,ey+X[n+4]*S,ex+X[n+6]*S*f,ey+X[n+7]*S,R[0],R[1],R[2],1)}D.flushT(.05,sh);D.plain=false;
  for(let n=0;n<L.n;n++){const o=n*9,c=C[L.c[n]],l=.42+.58*shade(X,o);D.tri(x+X[o]*S*f,y+X[o+1]*S,x+X[o+3]*S*f,y+X[o+4]*S,x+X[o+6]*S*f,y+X[o+7]*S,c[0]*l,c[1]*l,c[2]*l,1)}D.flushT();
  let ux=0,uy=0;for(let q=0;q<3;q++){const j=B.t[B.eye[0]*3+q]*3;ux+=GI.p[j]*B.eye[q+1];uy+=GI.p[j+1]*B.eye[q+1]}const ex=x+ux*S*f,ey=y+uy*S,bl=(time*.55%3.7)<.10?.12:1,dot=(a,b,r,c)=>{for(let i=0;i<14;i++){const A=i*.4488,Z=A+.4488;D.tri(a,b,a+Math.cos(A)*r,b+Math.sin(A)*r*bl,a+Math.cos(Z)*r,b+Math.sin(Z)*r*bl,c[0],c[1],c[2],1)}},K=mix([.16,.10,.16],z,k);
  D.plain=true;dot(ex,ey,S*.058,R);dot(ex,ey,S*.044,K);dot(ex+S*(look?look[0]:.014)*f,ey+S*(look?look[1]:.015)*bl,S*.014,[1,1,1]);D.flushT();D.plain=false}
// a ring of torn paper thrown up where something heavy comes down
const puff=(x,y,t,S,w)=>{const u=t/.9,e=1-Math.pow(1-u,3);D.plain=true;for(let i=0;i<11;i++){const s=i/10*2-1,c=mix(mul3(hex(w.hills[1][0]),w.lt),[1,1,1],(.10+.25*hsh(i))),R=S*(.30-.10*Math.abs(s))*(.5+e)*(1-u*u),X=x+s*S*(.5+1.1*e),Y=y+S*(.5-.35*Math.abs(s))*Math.sin(Math.min(1,u*1.15)*3.1416)*(.5+.5*hsh(i*3));for(let j=0;j<7;j++){const a=j*.8976+i,b=a+.8976;D.tri(X,Y,X+Math.cos(a)*R,Y+Math.sin(a)*R,X+Math.cos(b)*R,Y+Math.sin(b)*R,c[0],c[1],c[2],1)}}D.flushT(.03,w.Sh);D.plain=false};
// one to a stage, at the start, at the ribbon or half way: they stay something to look up at
let CAME={};
function giant(w,gx0,base,dy,p){
  const pet=PETS[w.i+1],B=beast(pet.k),S=portrait?vw*.25:2.1,cs=84,z=w.haze;let gone=sunk;for(const L of G.c.ledges)if(L.kind==='Z'){const d=G.x-L.a;gone=Math.max(gone,d<0?1-clamp((-d-26)/34,0,1):1-clamp((d-70)/40,0,1))}gone=ease(gone);if(gone>.99)return; // it leaves the horizon to come and meet you
  const L=run.S&&G.c.len?G.c.len*PAR[1]:0,A=vw*1.06,Z=L+vw*.8,n0=Math.floor((p-9-A)/cs),at=!L?[n0,n0+1].filter(q=>q>=0).map(q=>[q,q*cs+A]):[[0,[A,Z,(A+Z)/2][run.S.k===7?0:run.S.k%3]]];
  for(const[i,wx]of at){const x0=wx-p,f=-1;if(x0<-9||x0>vw+9){delete CAME[i];continue}
    // it comes over the hills in two great bounds, looks down at you as you go by, and is off again over your head
    const q=CAME[i]||(CAME[i]={t:-1,o:-1,n:0,ph:Math.random()});if(q.t<0){if(x0+f*S*.95>vw*.64||mode!=='play'&&mode!=='won')continue;q.t=time}
    const dt=clamp(time-(q.at||time),0,.05);q.at=time;const u=(time-q.t)/1.7;if(q.o<0&&u>1&&x0+f*S*.95<vw*.24&&mode==='play')q.o=time;const v=q.o<0?0:(time-q.o)/1.25;if(v>=1||gone>.6)continue;
    const hop=u<1?u*2%1:v>.18?(v-.18)/.82:0,air=u<1?1:v>.18?1:0,k0=u<1?1-u:0,up=air?4*hop*(1-hop)*S*(u<1?(u<.5?1.45:.8):1.7):0,x=x0+k0*(vw*.45+S*2.1)-(v>.18?Math.pow((v-.18)/.82,1.25)*(vw*.35+S*2.6):0);
    if(u>=.5&&q.n<1||u>=1&&q.n<2){q.n++;if(mode!=='pause'){Snd.stomp(q.n<2?.16:.30,.62);cam.shake=Math.max(cam.shake,q.n<2?.03:.06);q.land=1;q.dust=time;q.dx=x+p}}q.land=Math.max(0,(q.land||0)-dt*3.2);
    const crouch=v>0&&v<=.18?Math.sin(v/.18*3.1416):0,down=gone;
    stance(B,{idle:air?0:1-Math.min(1,q.land+crouch),air,fr:clamp(hop*8.6,0,8),land:Math.min(1,q.land+crouch),g:0,it:time*.12+i,ear:air?.5:(time+i)%2.6<.16||(time+i)%4.1<.14?1:0,tail:.26*Math.sin(time*1.7)},GI.p);
    // it bows its head to look at you as you come by, and lifts it again behind you
    const gz=FoldSim.GIANT[w.i],bow=air?0:-.34*ease(1-clamp(Math.abs(x+f*S*.95-(G.x-cam.x)-1.2)/(vw*.55),0,1))+.035*Math.sin(time*2.1+i);for(let n=0;n<B.n*3;n+=3){FoldSim.nod(gz,bow,GI.p[n],GI.p[n+1],NB);GI.p[n]=NB[0];GI.p[n+1]=NB[1]}
    facets(B,GI.p,0,GI.L);const h2=q=>hillH(2,x+q+gx0*PAR[2]);
    const gy=base+Math.min(h2(-2.5),h2(0),h2(2.5))+dy*1.9;if(q.dust&&time-q.dust<.9)puff(q.dx-p,gy+.10*S,time-q.dust,S,w);
    colossus(B,x,gy-(.22+3.6*down)*S+up,S,f,pet.c.map(c=>mix(mul3(hex(c),w.lt),z,.34)),[z[0]*.45+.55,z[1]*.45+.55,z[2]*.45+.53],z,.22,.10,w.Sh)}}
// the one that stands in a canyon, whose back you run along. Its neck bows and rises exactly as the rules say (sim.js)
let visitor=null,herd=[],foe=null,sunk=0;const VISIT=3.1,LEAP=2.45,COMES=.95,KICK=COMES+.27;
function visit(X,Y,w,front){
  for(const q of front?[]:herd)if(q.t>0&&q.t<3.2){const B=beast(q.pet.k),S=(portrait?4.1:3.1)*q.s;stance(B,{g:q.ph,fr:1.5,air:0,tail:.25*Math.sin(q.t*7),ear:.3},GI.p);facets(B,GI.p,0,GI.L);
    colossus(B,X(G.x)+lerp(-vw*1.15,vw*1.45,q.t/3.2),Y(G.c.h(G.x+2))-1.9+q.up,S,1,q.pet.c.map(c=>mul3(hex(c),w.lt)),[1,.985,.94],w.haze,q.z,S*.024,w.Sh,[.014,-.004])}
  const q=visitor;if(!q)return;const u=q.pass?0:clamp((q.t-LEAP)/(VISIT-LEAP),0,1),on=q.pass?Math.pow(Math.max(0,q.t-1.1),2)*15:0;if(u>0!==front)return;
  const B=beast(q.pet.k),k=1-Math.pow(1-clamp(q.t/1.25,0,1),3),e=u*u*(3-2*u),S=lerp(portrait?4.5:3.4,BIG,e),x=X(G.x)+on+lerp(lerp(-vw*1.1,portrait?.4:1.4,k),0,e),y=lerp(Y(q.y)-1.9,Y(G.y),e)+Math.sin(u*3.1416)*4.2;
  stance(B,{g:q.ph,fr:1+5.5*u,air:Math.min(1,u*6),tail:.22*Math.sin(q.t*7),ear:.2},GI.p);facets(B,GI.p,0,GI.L);
  colossus(B,x,y,S,1,q.pet.c.map(c=>mul3(hex(c),w.lt)),[1,.985,.94],w.haze,0,Math.max(.07,S*.024),w.Sh,[.014,-.004])}
const NB=[0,0],aloft=()=>{for(const L of G.c.ledges)if(L.kind==='Z'&&G.x>L.a-14&&G.x<L.b+16)return L;return null};
function mount(L,X,Y,w){
  const z=FoldSim.GIANT[L.z],B=beast(z.k),S=FoldSim.ZS,p=GI.p,fy=Y(L.y)-z.p[1]*S;
  // the floor of the canyon, so its feet stand on something: a sheet behind the feet and one in front
  const sh=w.Sh,floor=(k,dn)=>{if(fy<-2)return;D.plain=true;const l=X(L.a),r=X(L.b),c=mul3(mix(hex(w.ground[dn?2:1]),w.haze,.40-.20*k-dn*.05),w.lt).map(v=>v*(1-dn*.03)),e=mix(c,[1,.985,.94],.55),n=48,f=u=>fy+.8-k*.95-dn+(z.k==='otter'?1.75*clamp((.68-u)*3.6,0,1):0)+Math.sin(u*5+k*2.2+dn*1.3+L.a)*(.32+dn*.12)+Math.sin(u*13+k+dn)*.10;
    for(const[q,C,al]of[[.50,sh,.05],[.36,sh,.07],[.24,sh,.08],[.12,sh,.10],[.045,e,1],[0,c,1]])for(let i=0;i<n;i++){const u=i/n,v=(i+1)/n,x0=l+(r-l)*u,x1=l+(r-l)*v,y0=f(u),y1=f(v),z0=al<1?y0:-1,z1=al<1?y1:-1;D.tri(x0,y0+q,x1,y1+q,x1,z1,C[0],C[1],C[2],al);D.tri(x0,y0+q,x1,z1,x0,z0,C[0],C[1],C[2],al)}D.flushT();D.plain=false};
  floor(0,0);
  stance(B,{idle:1,it:.15,ear:L.up!=null?clamp(1-(G.t-L.up)*1.2,0,1)*.6:time%3.3<.13?1:0,tail:0},p);for(let i=0;i<B.n*3;i+=3){FoldSim.nod(z,L.th,p[i],p[i+1],NB);p[i]=NB[0];p[i+1]=NB[1]}
  facets(B,p,0,GI.L);colossus(B,X(L.a)-z.p[0]*S,fy,S,1,PETS[L.z+1].c.map(c=>mix(mul3(hex(c),w.lt),w.Sh,.13)),[1,.985,.94],w.haze,0,.17,w.Sh,[.016,.016]);
  floor(1,0);if(z.k==='otter'){floor(1,1.3);floor(1,2.7)}}
const mul3=(c,l)=>[c[0]*l[0],c[1]*l[1],c[2]*l[2]];
// each world has one great paper toy moving about behind you
function toys(w,k,gx0,base,dy,p){
  const i=w.i,t=time;
  if(i===0&&k===0&&mode!=='title'){for(let n=0;n<2;n++){const sp=vw+9,x=((n*7.3+t*.35-gx0*.045)%sp+sp)%sp-4,y=base+6.2+n*2.4+Math.sin(t*.5+n*2)*.4,R0=1.15-.35*n,C=[hex('#e9836a'),[1,.96,.88],hex('#efb565')];
      for(let g=0;g<7;g++){const f=a=>Math.sin(a)*R0,a=-1.5708+g*.4488+Math.sin(t*.4)*.0,b=a+.4488,q=C[(g+(Math.floor(t*.0)))%3],l=.82+.2*Math.cos((a+b)/2+.6);const x0=x+f(a),x1=x+f(b);
        D.tri(x+f(a)*.5,y+R0*.92,x1,y+.15,x0,y+.15,q[0]*l,q[1]*l,q[2]*l,1);D.tri(x+f(a)*.5,y+R0*.92,x+f(b)*.5,y+R0*.92,x1,y+.15,q[0]*l,q[1]*l,q[2]*l,1);D.tri(x0,y+.15,x1,y+.15,x+f((a+b)/2)*.28,y-R0*.95,q[0]*l*.93,q[1]*l*.93,q[2]*l*.93,1)}
      const b=y-R0*1.35;quad([x-.17,b+.12],[x+.17,b+.12],[x+.13,b-.16],[x-.13,b-.16],hex('#9a6b4c'),1,1)}D.flushT(.02,w.Sh)}
  if(i===1&&k===1){ // a whale leaps out from behind the far waves
    const T=(t+3)%8.5/2.6;if(T<1){const X0=vw*.78-(gx0*.12%1)*0-T*vw*.36,y0=base+3.4+dy,a=T*3.1416,x=X0,y=y0-1.2+Math.sin(a)*4.0,r=Math.cos(a)*.95,ca=Math.cos(r),sa=Math.sin(r),S=1.25,Q=(u,v)=>[x-(u*ca-v*sa)*S,y+(u*sa+v*ca)*S],c=hex('#3f7fa8'),d=hex('#eef4f2'),e=hex('#2f678f'),tr=(A,B,C,k,l)=>D.tri(A[0],A[1],B[0],B[1],C[0],C[1],k[0]*l,k[1]*l,k[2]*l,1),fl=Math.sin(t*7)*.12;
      const n=Q(1.5,.05),u=Q(.7,.52),m=Q(-.2,.50),b=Q(-1.2,.12),j=Q(1.2,-.32),v=Q(.2,-.50),q=Q(-1.2,-.05),mid=Q(.4,.02);tr(n,u,mid,c,1.08);tr(u,m,mid,c,1);tr(m,b,mid,c,.92);tr(b,q,mid,e,.95);tr(n,mid,j,d,1);tr(j,mid,v,d,.93);tr(v,mid,q,d,.86);tr(b,q,Q(-2.0,.55+fl),c,1.1);tr(b,q,Q(-2.05,-.35+fl),e,1.05);tr(Q(.55,-.1),Q(.1,-.15),Q(.0,-.85-fl),e,1);
      for(let i=0;i<8;i++){for(const E of[0,1]){const h=T-(E?.86:0),g=h*2.6;if(g<0||g>.9)continue;const x2=vw*.78-(E?vw*.32:0)+(i-3.5)*g*1.0,y2=y0-.4+g*(3+i%3)-g*g*5;D.tri(x2-.08,y2,x2+.08,y2,x2,y2+.26,.93,.98,1,1)}}D.flushT(.02,w.Sh)}}
  if(i===2&&k===0){for(let n=0;n<3;n++){const sp=vw+8,x=((n*5.7+2-gx0*.05+Math.sin(t*.6+n)*.7)%sp+sp)%sp-3,y=base+7.2+n*1.7+Math.sin(t*.9+n*2)*.6,r=Math.sin(t*1.1+n)*.35+.3,ca=Math.cos(r),sa=Math.sin(r),S=.75,Q=(u,v)=>[x+(u*ca-v*sa)*S,y+(u*sa+v*ca)*S],c=[hex('#c8504a'),hex('#7d4668'),hex('#e8a13e')][n],d=[1,.95,.84],A=Q(0,1.1),B=Q(.75,.25),C=Q(0,-1.2),E=Q(-.75,.25),M=Q(0,.25),tr=(A,B,C,k,l)=>D.tri(A[0],A[1],B[0],B[1],C[0],C[1],k[0]*l,k[1]*l,k[2]*l,1);
      tr(A,B,M,c,1.08);tr(A,M,E,d,1);tr(M,B,C,d,.92);tr(E,M,C,c,.92);let px=C[0],py=C[1];for(let j=1;j<9;j++){const nx=C[0]-j*.26+Math.sin(t*3-j*.8+n)*.12,ny=C[1]-j*.24+Math.cos(t*2.6-j*.7)*.1;D.tri(px,py+.03,px,py-.03,nx,ny,c[0],c[1],c[2],1);if(j%2===0){D.tri(nx,ny,nx-.17,ny+.13,nx-.17,ny-.1,d[0],d[1],d[2],1);D.tri(nx,ny,nx+.17,ny+.1,nx+.17,ny-.13,c[0],c[1],c[2],1)}px=nx;py=ny}}D.flushT(.02,w.Sh)}
  if(i===3&&k<3){for(let n=0;n<5;n++){const q=n+k*7,sp=vw+3,H0=vh*.75,f=((t*(.05+.02*k)+hsh(q))%1),x=((hsh(q+.4)*sp-gx0*PAR[k]+Math.sin(t*.5+q)*.4)%sp+sp)%sp-1.5,y=base+1+f*H0,s=.18+.11*k,g=.86+.14*Math.sin(t*4+q*3),al=Math.min(1,(1-f)*4);D.plain=true;for(let u=1;u<6;u++)for(let j=0;j<20;j++){const a=j*.31416,b=a+.31416,z=s*(1.3+u*.5);D.tri(x,y,x+Math.cos(a)*z,y+Math.sin(a)*z,x+Math.cos(b)*z,y+Math.sin(b)*z,1,.72,.34,.032*al)}D.plain=false;
      quad([x-s*.85,y+s*1.2],[x,y+s*1.35],[x,y-s],[x-s*.62,y-s*.9],[1,.70,.36],g,al);quad([x,y+s*1.35],[x+s*.85,y+s*1.2],[x+s*.62,y-s*.9],[x,y-s],[1,.83,.5],g,al)}D.flushT()}
  if(i===4&&k===2){ // a little train goes along the hill
    const sp=vw+16,hd=sp-((t*1.5+gx0*PAR[2]*.2)%sp)-7;for(let n=0;n<5;n++){const x=hd+n*1.28,hx=x+p,y=base+hillH(2,hx)+dy+.02,sl=(hillH(2,hx+.3)-hillH(2,hx-.3))/.6,r=Math.atan(sl),ca=Math.cos(r),sa=Math.sin(r),Q=(u,v)=>[x+u*ca-v*sa,y+u*sa+v*ca],c=n?[hex('#c9574c'),hex('#e9b35c'),hex('#4f7f86'),hex('#c9574c')][n-1]:hex('#3d4c6b');
      quad(Q(-.56,.16),Q(.56,.16),Q(.56,.80),Q(-.56,.80),c,1,1);quad(Q(-.62,.80),Q(.62,.80),Q(.5,.94),Q(-.5,.94),[.97,.98,1],1,1);
      if(n)for(const u of[-.32,0,.32])quad(Q(u-.1,.40),Q(u+.1,.40),Q(u+.1,.66),Q(u-.1,.66),[1,.88,.58],1,1);else{quad(Q(-.50,.8),Q(-.26,.8),Q(-.22,1.22),Q(-.54,1.22),c,.85,1);D.tri(...Q(-.56,.16),...Q(-.56,.42),...Q(-.86,.10),c[0]*.8,c[1]*.8,c[2]*.8,1)}
      for(const u of[-.32,.32])for(let j=0;j<6;j++){const a=j*1.047-t*5,b=a+1.047,o=Q(u,.13);D.tri(o[0],o[1],o[0]+Math.cos(a)*.15,o[1]+Math.sin(a)*.15,o[0]+Math.cos(b)*.15,o[1]+Math.sin(b)*.15,.24,.22,.34,1)}}
    for(let j=0;j<7;j++){const f=((t*.6+j/7)%1),x=hd-.4+f*2.6+j*.02,y=base+hillH(2,hd+p)+dy+1.3+f*1.7,R1=.13+f*.38;for(let q=0;q<7;q++){const a=q*.898+j,b=a+.898;D.tri(x,y,x+Math.cos(a)*R1,y+Math.sin(a)*R1,x+Math.cos(b)*R1,y+Math.sin(b)*R1,1,1,1,(1-f)*.85)}}D.flushT(.02,w.Sh)}
}
let lakeOn=false,horizon=9;
function rows(gx0,gy0){
  rise1=portrait?clamp(.36+(vw-7.6)*.11,.36,1):1-.5*atHome;
  const c=G.c,H=D.hd,vy=gy0+horizon,at=G.x-gx0;lakeOn=false;
  for(let i=0;i<HN;i++){const x=D.hx(i),wx=x+gx0,fall=cam.fall*(at-x);
    for(let k=0;k<4;k++)H[k*HN+i]=horizon+hillH(k,x+gx0*PAR[k])-sink(k,vy);
    const l=c.lakeAt(wx),g=c.openAt(wx),h=c.h(wx);let gy=g?-99:h-gy0+ripple(wx);
    if(wx<cutX)gy=-99;
    H[5*HN+i]=gy>-90?gy+fall:gy;
    if(l&&wx>cutX){lakeOn=true;let e=0;if(wave&&wave.id===l.a){const q=(wx-wave.a)/.4,j=Math.floor(q);if(j>=0&&j<wave.n)e=lerp(wave.h[j],wave.h[j+1],q-j)}
      const e0=.55*(1-clamp(Math.min(wx-l.a,l.b-wx)/1.4,0,1));e+=fall-e0;const s=(p,a,f,v)=>a*(Math.abs(Math.sin(wx*f+p+time*v))-.5);
      H[4*HN+i]=l.y-gy0+.12+s(0,.20,1.15,.5)+e;H[6*HN+i]=l.y-gy0-.10+s(1.2,.20,1.35,-.65)+e;H[7*HN+i]=l.y-gy0-.55+s(2.1,.22,1.05,.42)+fall+(e-fall)*.6}
    else H[4*HN+i]=H[6*HN+i]=H[7*HN+i]=-99;
    for(let k=0;k<2;k++)H[(8+k)*HN+i]=foreH(k,x+gx0*[1.28,1.7][k])-gy0*[.10,.16][k]+fall;
  }
  D.heights();
}

// ------------------------------------------------------------ the animal
const L3=(()=>{const v=[-.45,.66,.60],l=Math.hypot(...v);return v.map(x=>x/l)})();
// how much light a facet catches
function shade(X,i){const ux=X[i+3]-X[i],uy=X[i+4]-X[i+1],uz=X[i+5]-X[i+2],wx=X[i+6]-X[i],wy=X[i+7]-X[i+1],wz=X[i+8]-X[i+2];let nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx;const l=(Math.hypot(nx,ny,nz)||1)*(nz<0?-1:1);return .70+.38*(nx*L3[0]+ny*L3[1]+nz*L3[2])/l}
const GREAT={dragon:{n:'Dragon',s:'Hold to climb, let go to dive',c:['#d8412f','#fbe2a0','#a42a2b','#4a1c28','#f4b63a']},dart:{n:'Paper dart',s:'Hold to climb. Nothing is faster',c:null},snow:{n:'Snowball',s:'Nothing can stop you',c:null},cart:{n:'Harvest cart',s:'Press to hop the gaps',c:null},elephant:{n:'Elephant',s:'Jump high and come down hard',c:['#8fa3bd','#f7dfd6','#6f84a2','#4d5a78','#e98a7d']}};
for(const k in GREAT)if(GREAT[k].c)GREAT[k].rgb=GREAT[k].c.map(hex);
const TINT={dragon:hex('#e5533d'),dart:hex('#f6b04e'),elephant:hex('#8fa9cc'),snow:hex('#b4cdf2'),cart:hex('#f0a94e')};
const GOLD=['#f7c64a','#fff6d2','#e09a2a','#6b3f1d','#fff0b4'].map(hex);
const DARK=['#5d4455','#6a5062','#4f3949','#4a3444','#5d4455'].map(hex),palOf=f=>mode==='title'&&!save.pets.includes(G.pet)?DARK:G.gold>0&&(G.gold>1.2||Math.sin(time*26)>0)?GOLD:f==='frog'?FROG:GREAT[f]&&GREAT[f].rgb?GREAT[f].rgb:horned(PAPERS[save.paper].rgb);
// horns are never red, whatever paper you fold: red and pointed means danger
const HORN={},horned=c=>{if(G.pet!=='stag'&&G.pet!=='unicorn')return c;const k=G.pet+save.paper;return HORN[k]||(HORN[k]=[...c.slice(0,4),hex(PETS.find(p=>p.k===G.pet).c[4])])};
const DUCK={hare:.55,otter:.1,stag:.5,wolf:.35,unicorn:.85};
function animate(dt){
  const inCart=G.pow==='cart',f=P.form,B=own(f,G.pet)||beast(G.pet),up=!inCart&&G.st==='air'||G.st==='carry'||G.st==='fly',ease1=(k,v,r)=>P[k]+=(v-P[k])*(1-Math.exp(-dt*r));
  // the ground he covers decides where his feet are, so they never slide
  if(!inCart&&G.st==='ground'||G.st==='loop')P.ph+=dt*G.sp/(B.stride*(1+.5*clamp((G.sp-13)/12,0,1)));
  P.land*=Math.exp(-dt*8.5);P.beat*=Math.exp(-dt*2.6);ease1('air',up?1:0,up?30:24);ease1('idle',mode==='title'||inCart||G.sp<1.5&&!up?1:0,9);
  ease1('fr',f==='wings'?4.9+.95*Math.sin(time*4.4):G.vy>0?5-2.7*Math.min(1,G.vy/10.4):5+2.7*Math.min(1,-G.vy/14),up?16:40);
  // the tail and the ears are loose: they swing after him and settle
  const spring=(k,to,K,c)=>{P[k+'v']+=((to-P[k])*K-P[k+'v']*c)*dt;P[k]=clamp(P[k]+P[k+'v']*dt,-1.1,1.1)};
  const at=mode==='title'||proud>0;spring('tail',f==='wings'?.10+.34*Math.sin(time*5.2):up?clamp(G.vy*.05,-.55,.6):at?.34*Math.sin(time*1.9)*(.45+.55*Math.sin(time*.43)):0,130,10);spring('ear',at?(time%3.4<.13||(time+1.2)%5.1<.12?1.1:0):clamp((G.vx-9)*.02,0,.3)+(up?clamp(G.vy*.05,-.5,.5):0),at?420:210,13);spring('wing',f==='wings'||f==='dragon'&&P.m>.78?1:0,260,f==='wings'?19:27);
  P.flap+=dt*(f==='dragon'?G.held?11:4.5:G.vy>1?17:6.2);
  P.tw=G.st==='air'?Math.max(0,(P.tw||0)-dt/P.twd):0;const tuck=P.tw>0?Math.sin(P.tw*3.1416):0,oy=CH(f),L=P.m<1?P.T:P.L;
  // under hanging spikes he keeps his head down. The unicorn bows low, and the stag lays his antlers back along his neck
  const low=G.st==='ground'&&!G.on&&G.c.things.some(o=>o.t==='hang'&&!o.dead&&G.x>o.a-2.4&&G.x<o.b+.3);P.duck=(P.duck||0)+((low?1:0)-(P.duck||0))*(1-Math.exp(-dt*(low?15:9)));
  if(me(f)){stance(B,{g:P.ph,fr:P.fr,air:P.air,land:Math.max(P.land*.9,tuck*.95,P.duck*.45),idle:P.idle,it:time*.3,tail:P.tail-tuck*.5,ear:P.ear},P.pos);const gz=P.duck>.01&&FoldSim.GIANT.find(q=>q.k===G.pet);if(gz)for(let i=0;i<B.n*3;i+=3){if(G.pet==='stag'&&P.pos[i+1]>2.72){const u=P.pos[i]-1.25,v=P.pos[i+1]-2.72,a=.95*P.duck*Math.min(1,v*5),c=Math.cos(a),q=Math.sin(a);P.pos[i]=1.25+u*c-v*q;P.pos[i+1]=2.72+u*q+v*c}FoldSim.nod(gz,-P.duck*DUCK[G.pet],P.pos[i],P.pos[i+1],NB);P.pos[i]=NB[0];P.pos[i+1]=NB[1]}facets(B,P.pos,oy,L)}
  else if(CUT[f]){if(f!=='elephant')P.beatT=(P.beatT||0)+dt*(f==='fish'?1.3+G.sp*.07:f==='dragon'?.75:.6);stance(B,{g:f==='elephant'?P.ph:P.beatT,fr:clamp(4-G.vy*(f==='frog'?.36:.32),0,8),air:P.air},P.pos);facets(B,P.pos,oy,L)}
  else{pose(f,{t:time},P.pos);sheet(f,P.pos,SK(f),oy,L)}
  P.L.rgb=null;if(P.m<1)refolding(f,dt);
  chain=clamp(chain+(f==='dragon'&&P.m>.6&&G.powT>.7?dt*2.2:-dt*2.6),0,1);
  // springy squash
  P.sqv+=(-P.sq*230-P.sqv*15)*dt;P.sq=clamp(P.sq+P.sqv*dt,-.30,.30);
  let r=0;if(G.st==='loop')r=G.la;else if(G.st==='fly')r=Math.atan2(G.vy,G.vx)*(f==='dart'?1:.75);else if(f==='elephant'&&G.st!=='ground')r=clamp(G.vy*.02,-.22,.22);else if(G.st==='ground'&&f!=='hog')r=Math.atan((G.slope||0)-cam.fall)*.95;else if(f==='fish')r=Math.atan2(G.vy,Math.max(5,G.vx))*.9;else if(f==='wings')r=clamp(G.vy*.03,-.12,.30)-cam.fall*.7+.075*Math.sin(time*4.4+.9);else if(f==='ball'){P.spin-=dt*(mode==='end'?G.vx*1.6:G.pow==='snow'?G.sp/(G.R+.4):11);r=P.spin}else if(f==='hog'){P.spin-=dt*Math.min(17,G.sp*.85);r=P.spin}else r=clamp(Math.atan2(G.vy,G.vx)*.5,-.5,.38)-cam.fall*.6;
  if(f==='ball'||f==='hog')P.rot=r;else{let d=r-P.rot;d=Math.atan2(Math.sin(d),Math.cos(d));P.rot+=d*Math.min(1,dt*(G.st==='loop'?60:G.st==='ground'?20:11))}
  if(G.snap>.12)P.dip=Math.min(1.6,G.snap);G.snap=0;P.dip=(P.dip||0)*Math.exp(-dt*16);
  P.oy=lerp(P.oy,oy,Math.min(1,dt*11));
}
// from one shape to the next: the old one is folded up into a square packet, the packet spins round once, and the new one is
// folded out of it. The back of the packet is a plain square in the new colour, creased from corner to corner
const RGB=Array.from({length:CAP},()=>[0,0,0]),TH=[0,0,0,0];
function refolding(f,dt){
  if(P.fall>0)P.fall=Math.max(0,P.fall-dt);else P.m=Math.min(1,P.m+dt/(P.slow>1?P.slow:GREAT[f]||G.pow||P.slow?.62:.34));if(P.m>=1)P.slow=0;const T=P.T,L=P.L,S=P.S,C=palOf(f),m=P.m,X=L.x;if(!S.to)S.to=creases(T);if(!S.from)S.from=S.to;const z=P.fall,air=Math.min(1,z*1.6);
  const A=S.from,B=S.to,turn=ease(clamp((m-.26)/.48,0,1))*Math.PI*2,side=Math.round(turn/Math.PI),old=side<1,K=side<2&&m<.5?A:B,mid=Math.sqrt(A.r*B.r),u=(old?m:1-m)/.42,g=turn-side*Math.PI+Math.sin(z*6.2)*1.15*air,c=Math.cos(g),s=Math.sin(g),e=ease(m),x0=lerp(A.x,B.x,e)+Math.sin(z*5)*1.1*air,y0=lerp(A.y,B.y,e)+z*z*6.4+z*.8,t=(old?turn:turn-2*Math.PI)*.5+Math.sin(z*4.4)*.75*air,ct=Math.cos(t),st=Math.sin(t),k=(side===1?mid:lerp(1,mid/K.r,Math.abs(g)/(Math.PI/2)))*(1+(GREAT[f]||P.slow?.42:.10)*Math.pow(Math.sin(turn/2),2));
  // you hear the paper: once as it closes, once as the square snaps round, once as it opens
  if(GREAT[f]||P.slow)for(const[at,v]of[[.47,.26],[.70,.20]])if(m>=at&&P.m0<at)Snd.fold(v);P.m0=m;
  L.rgb=RGB;L.n=0;
  // the square itself: whole while its back is turned to you, and lying under the pleats while they close and open
  const q=side===1?1.48:K.r*1.44*ease(clamp((u-.52)/.40,0,1));if(q>.01)for(let i=0;i<4;i++){const o=i*9;L.i[i]=0;L.b[i]=2;X[o]=X[o+1]=0;X[o+2]=.14*q;for(const v of[0,1]){const a=.16+.785+(i+v)*1.5708;X[o+3+v*3]=Math.cos(a)*q;X[o+4+v*3]=Math.sin(a)*q;X[o+5+v*3]=0}L.z.fill(0,i*3,i*3+3);L.n++}
  if(side!==1){for(let i=0;i<4;i++)TH[i]=Math.PI*ease(clamp((u-(i>>1)*.32-(i&1)*.10)/.58,0,1));fold(old?S:T,K,TH,L)}
  for(let o=0;o<L.n*9;o+=3){const x=(X[o]*ct-X[o+1]*st)*k,y=(X[o]*st+X[o+1]*ct)*k,z=L.z[o/3]*k,p=1+(x*s+z*c)*.10;X[o]=x0+(x*c-z*s)*p;X[o+1]=y0+y*p;X[o+2]=x*s+X[o+2]*k*c}
  for(let i=0;i<L.n;i++){const j=L.i[i],b=L.b[i],z=b===2?old?S.main:C[0]:b?old?S.back:C[1]:old?null:C[T.c[j]];for(let v=0;v<3;v++)RGB[i][v]=z?z[v]:S.c[j*3+v]}}
// the very first thing you see: the empty sheet is folded away, a square of paper comes down like a leaf, and he unfolds out of it
function arrive(){P.S.from=P.S.to=null;P.m=P.m0=.5;P.fall=1.3;P.slow=1.15;D.blank(hex('#f8e6d6'));turn={still:1,to:world,t:0,kind:2,dur:.95}}
// two fans of folded paper that open out of his shoulders. The near one is drawn over him, the far one behind
const FAN=[2.75,3.05,2.95,2.7,2.42,2.15,1.88,1.6];
function wing(far,oy,C,out){
  const w=P.wing;if(w<.03)return;const big=P.form==='dragon',B=beast(G.pet),p=P.pos,i=B.wing[0]*3,j=B.wing[1]*3,ax=big?far?-.55:-.95:lerp(p[i],p[j],.22)+(far?.26:0),ay=big?.42:lerp(p[i+1],p[j+1],.22)-oy-(far?.0:.16),R=big?1.5:1,N=FAN.length-1,amp=(G.vy>1?.75:.24)+P.beat*.85,air=P.form==='wings'?1:.4,F=clamp(.94-amp*(.5+.5*Math.sin(P.flap-(far?.35:0))),-.55,1),e=Math.min(1.06,w);
  const at=(n,r)=>{const k=Math.sin(time*11-n*.85-(far?.6:0))*air*e*r,a=lerp(3.0,1.02+n*.255,e)+k*.045,l=FAN[n]*R*r*(.35+.65*e)*(n&1?.95:1)*(1+k*.03);return[ax+Math.cos(a)*l-(1-F)*.22*r,ay+Math.sin(a)*l*(e<.4?1:F)]};
  for(let n=N-1;n>=0;n--){const o=[ax,ay],a=at(n,.66),b=at(n+1,.66),c=at(n,1),d=at(n+1,1),l=((n&1)?.84:1.08)*(far?.80:1);out.push([o,a,b,C[n===0?2:0],l],[a,c,d,C[1],l*.99],[a,d,b,C[1],l*.95])}}
const sail=[],BIG=1.14;
function drawAnimal(gx0,gy0,w){
  const L=P.L,k=SK(P.form),lp=G.st==='loop',mine=me(P.form),ox=G.x-gx0-(lp?Math.sin(G.la)*P.oy:0),oy=G.y-gy0+(lp?Math.cos(G.la):1)*P.oy-(P.dip||0)+(G.st==='ground'?ripple(G.x)*.5:0)+(G.pow==='cart'&&P.form!=='ball'?1.15*(1-P.hopin)+Math.sin(P.hopin*3.14)*1.5:0),tw=P.tw>0&&P.form!=='ball'&&P.form!=='hog'?-6.2832*ease(1-P.tw):0,ca=Math.cos(P.rot+tw),sa=Math.sin(P.rot+tw),sq=P.sq*(own(P.form,G.pet)?.55:1),sy=BIG*(1+sq)*(1-.05*lean),sx=BIG*(1-sq*.7)*(1+.09*lean);
  const C=palOf(P.form),glow=w.night?.97:1,foot=G.st==='loop'?0:((G.st==='ground'?sy:BIG)-1)*P.oy,oyf=oy+foot,X=L.x,q=(x,y)=>[ox+x*sx*ca-y*sy*sa,oyf+x*sx*sa+y*sy*ca];
  // everything he is made of, already turned the right way
  const T=drawAnimal.T;for(let i=0;i<L.n*9;i+=3){const x=X[i]*sx,y=X[i+1]*sy;T[i]=ox+x*ca-y*sa;T[i+1]=oyf+x*sa+y*ca}
  if(P.form==='dragon'){let m=0;for(let i=3;i<L.n*9;i+=3)if(T[i]>T[m])m=i;mouth=[T[m],T[m+1]]}
  sail.length=0;wing(1,P.oy,C,sail);const far=sail.length;wing(0,P.oy,C,sail);for(const s of sail)for(let i=0;i<3;i++)s[i]=q(...s[i]);
  // the cut edge of the paper, and its shadow on the page
  const all=(dx,dy)=>{for(let i=0;i<L.n*9;i+=9)D.tri(T[i]+dx,T[i+1]+dy,T[i+3]+dx,T[i+4]+dy,T[i+6]+dx,T[i+7]+dy,1,.985,.95,1);for(const s of sail)D.tri(s[0][0]+dx,s[0][1]+dy,s[1][0]+dx,s[1][1]+dy,s[2][0]+dx,s[2][1]+dy,1,.985,.95,1)};
  const edge=Math.max(.07,3.1*vw/cssW);D.plain=true;all(0,0);D.flushT(.062,w.Sh);for(let i=0;i<8;i++)all(Math.cos(i*.7854)*edge,Math.sin(i*.7854)*edge);D.flushT();D.plain=false;
  const hog=P.form==='hog'?ease(clamp(P.m*2-.9,0,1)):0;if(hog)spines(ox,oy,k*hog,w);
  if(P.form==='ball'||P.form==='hog'){const c=C[2],n=9,R=.47;for(let i=0;i<n;i++){const A=i/n*6.283+P.rot,Z=(i+1)/n*6.283+P.rot;D.tri(ox,oy,ox+Math.cos(A)*R,oy+Math.sin(A)*R,ox+Math.cos(Z)*R,oy+Math.sin(Z)*R,c[0],c[1],c[2],1)}}
  const fan=(a,b)=>{for(let i=a;i<b;i++){const s=sail[i],c=s[3],l=s[4]*glow,h=l<1?Math.sqrt(l):l;D.tri(s[0][0],s[0][1],s[1][0],s[1][1],s[2][0],s[2][1],c[0]*h,c[1]*(l*.7+h*.3),c[2]*(l*.8+h*.2),1)}};
  fan(0,far);
  for(let f=0;f<L.n;f++){const i=f*9,c=L.rgb?L.rgb[f]:C[L.c[f]],l=shade(X,i)*glow,h=l<1?Math.sqrt(l):l;D.tri(T[i],T[i+1],T[i+3],T[i+4],T[i+6],T[i+7],c[0]*(l*.35+h*.65),c[1]*(l*.72+h*.28),c[2]*(l*.86+h*.14),1)}
  // eye, pinned to a facet of the head so it turns with it
  if(hog)snout(ox,oy,k*hog);
  const B=own(P.form,G.pet),z=mine?.088:P.form==='elephant'?.10:P.form==='dragon'?.13:P.form==='fish'?.085:.13;
  if(B&&P.m>.94&&C!==DARK){let x=0,y=0;for(let i=0;i<3;i++){const j=B.t[B.eye[0]*3+i]*3;x+=P.pos[j]*B.eye[i+1];y+=(P.pos[j+1]-P.oy)*B.eye[i+1]}const[u,v]=q(x,y),bl=(time*.9%3.1)<.09?.15:1,dot=(a,b,r,c)=>{for(let i=0;i<8;i++){const A=i*.7854,Z=A+.7854;D.tri(a,b,a+Math.cos(A)*r,b+Math.sin(A)*r*bl,a+Math.cos(Z)*r,b+Math.sin(Z)*r*bl,c[0],c[1],c[2],1)}};
    D.flushT();D.plain=true;if(P.form==='dragon')dot(u,v,z,[1,.86,.36]);dot(u,v,P.form==='dragon'?z*.62:z,[.13,.08,.12]);dot(u+z*.32,v+z*.34*bl,z*.34,[1,1,1]);D.flushT();D.plain=false}
  fan(far,sail.length);
}
drawAnimal.T=new Float32Array(CAP*9);
// the hedgehog: two rows of folded spines round the curled sheet, and a small pale face tucked in between
const HF=.5,q3=(ox,oy,k,A,r)=>[ox+Math.cos(A)*r*k,oy+Math.sin(A)*r*k];
function spines(ox,oy,k,w){const C=palOf('hog'),R=P.rot,N=13,tri=(a,b,c,q,l)=>D.tri(a[0],a[1],b[0],b[1],c[0],c[1],q[0]*l,q[1]*l,q[2]*l,1);
  const each=(e,f)=>{for(let row=0;row<2;row++)for(let i=0;i<N;i++){const A=HF+.62+(i+row*.5)*(6.2832-1.24)/N,r=(row?.70:.80)+e*1.3,h=.21+e;f(q3(ox,oy,k,R+A-h,.36),q3(ox,oy,k,R+A+h,.36),q3(ox,oy,k,R+A+.13,r),i,row)}};
  D.plain=true;each(.05,(a,b,c)=>tri(a,b,c,[1,.985,.95],1));D.flushT(.036,w.Sh);D.plain=false;each(0,(a,b,c,i,row)=>{const m=q3(a[0]*.5+b[0]*.5,a[1]*.5+b[1]*.5,0,0,0);tri(a,m,c,C[row?0:2],row?1.02:.86);tri(m,b,c,C[row?2:3],row?.92:1.15)})}
function snout(ox,oy,k){const C=palOf('hog'),R=P.rot+HF,p=(a,r)=>q3(ox,oy,k,R+a,r),t=(a,b,c,q,l)=>D.tri(a[0],a[1],b[0],b[1],c[0],c[1],q[0]*l,q[1]*l,q[2]*l,1),dot=(c,r,q)=>{for(let i=0;i<8;i++)D.tri(c[0],c[1],c[0]+Math.cos(i*.7854)*r,c[1]+Math.sin(i*.7854)*r,c[0]+Math.cos(i*.7854+.7854)*r,c[1]+Math.sin(i*.7854+.7854)*r,q[0],q[1],q[2],1)};
  t(p(-.62,.50),p(.62,.50),p(.05,.10),C[1],.94);t(p(-.62,.50),p(.0,.50),p(-.10,.80),C[1],.90);t(p(.0,.50),p(.62,.50),p(-.10,.80),C[1],1);dot(p(-.10,.79),.07*k,[.2,.12,.15]);dot(p(.20,.50),.055*k,[.15,.09,.13])}
// the rest of the dragon: pleat after pleat of the same sheet, following exactly where the head has been
function body(gx0,gy0,w){
  if(chain<.02||hist.length<8)return;const C=GREAT.dragon.rgb,n=Math.round(chain*19),pts=[];let d=0,last=null,i=hist.length-1,need=1.55;
  for(;i>0&&pts.length<n;i--){const h=hist[i],q=hist[i-1];const L=Math.hypot(h.x-q.x,h.y-q.y);d+=L;while(d>=need&&pts.length<n){const f=(d-need)/L;pts.push([q.x+(h.x-q.x)*f,q.y+(h.y-q.y)*f]);need+=.52}}
  const m=pts.length;if(m<3)return;const S=[];for(let j=0;j<m;j++){const a=pts[Math.max(0,j-1)],b=pts[Math.min(m-1,j+1)],dx=a[0]-b[0],dy=a[1]-b[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,wv=Math.sin(j*.62-time*9)*.24*Math.min(1,j/4),wd=.72*Math.pow(1-j/(m+.6),.62)*(j<3?1:1+.06*(j&1?1:-1));S.push([pts[j][0]-gx0+nx*wv,pts[j][1]-gy0+ny*wv,nx,ny,wd])}
  const E=(q,s,e)=>[q[0]+q[2]*(q[4]+e)*s,q[1]+q[3]*(q[4]+e)*s];
  D.plain=true;for(let j=m-2;j>=0;j--){const a=S[j],b=S[j+1];quad(E(a,1,.07),E(b,1,.07),E(b,-1,.07),E(a,-1,.07),[1,.985,.95],1,1)}D.flushT(.04,w.Sh);D.plain=false;
  for(let j=m-2;j>=0;j--){const a=S[j],b=S[j+1],l=j&1?1.05:.84,mx=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    if(j%5===2){const f=Math.sin(time*9+j)*.12,u=E(a,-1,-.05),v=E(b,-1,-.05);D.tri(u[0],u[1],v[0],v[1],mx[0]-a[2]*(a[4]+.55)+f,mx[1]-a[3]*(a[4]+.55),C[2][0],C[2][1],C[2][2],1)}
    quad(E(a,1,0),E(b,1,0),[b[0]-b[2]*b[4]*.35,b[1]-b[3]*b[4]*.35],[a[0]-a[2]*a[4]*.35,a[1]-a[3]*a[4]*.35],C[0],l,1);quad([a[0]-a[2]*a[4]*.35,a[1]-a[3]*a[4]*.35],[b[0]-b[2]*b[4]*.35,b[1]-b[3]*b[4]*.35],E(b,-1,0),E(a,-1,0),C[1],l,1);
    const u=E(a,1,-.02),v=E(b,1,-.02);D.tri(u[0],u[1],v[0],v[1],v[0]+b[2]*(.30-.008*j),v[1]+b[3]*(.30-.008*j),C[4][0]*l,C[4][1]*l,C[4][2]*l,1)}
  const e=S[m-1],p=S[m-2],dx=e[0]-p[0],dy=e[1]-p[1],l=Math.hypot(dx,dy)||1;for(const s of[-1,0,1]){const f=s*.55+Math.sin(time*8)*.2,c=Math.cos(f),q=Math.sin(f),ux=(dx*c-dy*q)/l,uy=(dx*q+dy*c)/l;D.tri(e[0]+e[2]*.12,e[1]+e[3]*.12,e[0]-e[2]*.12,e[1]-e[3]*.12,e[0]+ux*1.05,e[1]+uy*1.05,C[4][0]*(1-.1*s),C[4][1]*(1-.1*s),C[4][2]*(1-.1*s),1)}
}
// paper fire: three tongues, one inside the other, thrown out at whatever stands in the dragon's way
let mouth=[0,0],fire=0;
function flame(w){
  if(fire<=0||P.form!=='dragon'||P.m<.93)return;const k=Math.min(1,fire*5),J=(a,b)=>hsh(a*3.1+b*7.7+Math.floor(time*24)*1.3)-.5;
  [[5.0,.95,hex('#e8502f')],[4.0,.68,hex('#fb9a3c')],[2.7,.38,[1,.93,.66]]].forEach(([L,W,c],n)=>{const S=[];for(let j=0;j<11;j++){const u=j/10,x=mouth[0]-.25+L*k*u*.96,y=mouth[1]-.12-L*k*u*.26+Math.sin(u*6-time*24)*.26*u,h=W*k*(.10+2.3*Math.pow(u,.8)*(1-u))*(1+J(j,n)*.7);S.push([x,y+h,y-h])}
    for(let j=0;j<10;j++){const a=S[j],b=S[j+1],l=j&1?1.04:.94;quad([a[0],a[1]],[b[0],b[1]],[b[0],b[2]],[a[0],a[2]],c,l,1)}
    for(let j=3;j<9;j+=2)for(const e of[1,2]){const a=S[j],b=S[j+1],o=(e===1?1:-1)*(.34+.3*J(j,e+n));D.tri(a[0],a[e],b[0],b[e],b[0]+.75*k,b[e]+o*k,c[0],c[1],c[2],1)}
    D.flushT(n?0:.05,w.Sh)})}
// a pleated paper fan, open by so much (sweep) from a0. n folds, colour q, and a white cut edge
const FANSH=[.20,.10,.20];
function fan(x,y,R,n,q,sweep,a0,shade){
  const m=n*2,hole=sweep>6.28?.84:0;for(let pass=0;pass<2;pass++){D.plain=true;const g=pass?0:.13*Math.min(1,R/4+.25);for(let i=0;i<m;i++){const A=a0+sweep*i/m,B=a0+sweep*(i+1)/m,ra=(i&1?R:R*.955)+g,rb=(i&1?R*.955:R)+g,l=pass?(i&1?.86:1.03):1,k=pass?q:[1,.985,.95],w=1+.05*Math.cos((A+B)/2-2.2),ca=Math.cos(A),sa=Math.sin(A),cb=Math.cos(B),sb=Math.sin(B),r=Math.min(1,k[0]*l*w),e=Math.min(1,k[1]*l*w),f=Math.min(1,k[2]*l*w);
      if(hole&&!pass){const h=R*hole;D.tri(x+ca*h,y+sa*h,x+ca*ra,y+sa*ra,x+cb*rb,y+sb*rb,r,e,f,1);D.tri(x+ca*h,y+sa*h,x+cb*rb,y+sb*rb,x+cb*h,y+sb*h,r,e,f,1)} // once it is open, only the rim needs an edge and a shadow
      else D.tri(x,y,x+ca*ra,y+sa*ra,x+cb*rb,y+sb*rb,r,e,f,1)}
    D.plain=false;D.flushT(pass?0:shade,FANSH)}}
function rays(gx0,gy0){ // the moment of a great fold: three fans swing open behind you, one inside the other, and snap shut again
  if(!burst)return;const t=burst.t;if(t>=1.35){burst=null;return}const x=G.x-gx0+.3,y=G.y-gy0+.9,c=burst.c;
  const L=[[Math.max(8.4,vw*.60),46,c,0],[Math.max(5.7,vw*.41),38,[1,.965,.88],.07],[Math.max(3.4,vw*.245),30,c[0]>.9&&c[1]>.6?[.95,.52,.38]:[1,.80,.42],.13]];
  for(const[R0,n,q,d]of L){const u=clamp((t-d)/.34,0,1),v=clamp((t-.80-(.13-d)*.9)/.32,0,1);if(u<=0||v>=1)continue;
    const op=1-Math.pow(1-u,3),cl=v*v*(3-2*v);fan(x,y,R0*(.55+.45*op)*(1+.135*Math.sin(u*3.1416))*(1-.18*cl),n,q,6.2832*op*(1-cl),-1.9+d*3+t*.35+(1-op)*-1.6+cl*3.6,.16)}}
function streaks(){ // paper slivers rushing past when you are very fast
  const f=clamp((G.vx-13)/13,0,1)*(mode==='play'?1:0);if(G.st==='loop'||f<=0)return;D.plain=true;for(let i=0;i<8+f*20;i++){const L=(1.4+hsh(i)*3.6)*f,x=vw+3-((time*(26+hsh(i*3)*22)+hsh(i*7)*40)%(vw+8)),y=horizon-2+hsh(i*5+Math.floor((time*(26+hsh(i*3)*22)+hsh(i*7)*40)/(vw+8)))*9,h=.03+.05*hsh(i*2);D.tri(x,y,x+L,y+h,x+L,y-h,1,.98,.93,.6*f)}D.plain=false;D.flushT()}
// at speed the sheet leaves copies of itself behind, cut from thinner and thinner paper
function ghostly(gx0,gy0){if(!ghosts.length)return;D.plain=true;const c=palOf('fox');for(let q=0;q<ghosts.length;q++){const g=ghosts[q],a=(1-g.t/.34)*.66*g.a;if(a<=0)continue;const col=mix(c[0],[1,.96,.88],clamp(g.t/.34*.9,0,1)),ca=Math.cos(g.r),sa=Math.sin(g.r);const k=1-g.t*.35,x=g.x-gx0,y=g.y-gy0,p=g.p;for(let i=0;i<p.length;i+=9)D.tri(x+(p[i]*ca-p[i+1]*sa)*k,y+(p[i]*sa+p[i+1]*ca)*k,x+(p[i+3]*ca-p[i+4]*sa)*k,y+(p[i+3]*sa+p[i+4]*ca)*k,x+(p[i+6]*ca-p[i+7]*sa)*k,y+(p[i+6]*sa+p[i+7]*ca)*k,...col,a)}D.flushT();D.plain=false}
// flat out, the air itself folds round you
function cone(gx0,gy0){const f=clamp((G.vx-19)/7,0,1)*(mode==='play'&&G.st!=='loop'&&G.st!=='water'?1:0);if(f<=.02)return;const x=G.x-gx0+.55,y=G.y-gy0+.95,r=Math.atan2(G.vy,G.vx),ca=Math.cos(r),sa=Math.sin(r),Q=(a,b)=>[x+a*ca-b*sa,y+a*sa+b*ca];D.plain=true;for(let n=0;n<3;n++){const u=(time*3.2+n/3)%1,al=f*.55*Math.sin(u*3.14),nx=1.75-u*1.9,w=.35+u*1.5,L=1.0+u*1.6;for(const s of[-1,1]){const A=Q(nx,s*w*.10),B=Q(nx-L*.45,s*w*.78),C=Q(nx-L*1.15,s*w*1.18),E=Q(nx-L*.52,s*w*.62);D.tri(A[0],A[1],B[0],B[1],E[0],E[1],1,.99,.95,al);D.tri(E[0],E[1],B[0],B[1],C[0],C[1],1,.96,.88,al*.8)}}D.plain=false;D.flushT()}
function crane(x,y,s,ph,al,w,dir){ // a small folded crane of the flock
  const f=Math.sin(ph),c=[1,.985,.95],d=[.86,.86,.88],q=palOf('fox')[0],T=(a,b,e,h,i,j,k,l)=>D.tri(x+a*s*dir,y+b*s,x+e*s*dir,y+h*s,x+i*s*dir,y+j*s,k[0]*l,k[1]*l,k[2]*l,al);
  T(.05,.0,.42,.02,-.15,.95*f+.12,d,.93);T(-.55,.02,.25,.16,.05,-.18,c,1);T(-.55,.02,-1.0,.30,-.35,.10,d,1);T(.25,.16,.62,.52,.15,-.05,c,.95);T(.62,.52,.92,.36,.56,.40,q,1);T(-.28,.05,.22,.12,-.42,1.05*f+.1,c,1.03)}
function ribbon(gx0,gy0,w){
  const hq=heat(),n=Math.floor(6+hq*62);if(mode!=='play'||hist.length<6)return;const col=palOf('fox'),A=Math.min(1,.3+hq*4);let p=null;
  for(let i=1;i<Math.min(n,hist.length-1);i++){const h=hist[hist.length-1-i],f=i/n,wv=Math.sin(i*.42-time*9)*.13*Math.min(1,i*.12),y=h.y+wv-gy0,x=h.x-gx0-.55,tw=Math.sin(i*.33-time*5),ww=(.03+(.12+.10*hq)*Math.abs(tw))*(1-f*.75),c=tw>0?col[0]:col[1],k=tw>0?.96:.93;
    if(p){D.tri(p.x,p.y+p.w,p.x,p.y-p.w,x,y+ww,c[0]*k,c[1]*k,c[2]*k,A);D.tri(x,y+ww,p.x,p.y-p.w,x,y-ww,c[0]*k,c[1]*k,c[2]*k,A)}p={x,y,w:ww}}
}
function small(gx0,gy0){
  for(const p of parts){const a=clamp((1-p.l/p.m)*2.4,0,1),x=p.x-gx0,y=p.y-gy0;if(p.bird){crane(x,y,p.small?.30:.5,p.p+time*(p.small?20:16),a,0,p.vx<0?-1:1);continue}
    const s=p.s,c=Math.cos(p.r),n=Math.sin(p.r),f=p.drop?1:Math.cos(p.f),k=p.drop?1:.86+.16*Math.abs(f),u=p.drop?.5:1;const q=(a,b)=>[x+(a*c-b*f*n)*s,y+(a*n+b*f*c)*s];const A=q(-1,-u),B=q(1.1,-u*.6),C=q(.9,u),E=q(-1,u*.8);
    D.tri(A[0],A[1],B[0],B[1],C[0],C[1],p.c[0]*k,p.c[1]*k,p.c[2]*k,a);if(!p.drop)D.tri(A[0],A[1],C[0],C[1],E[0],E[1],p.c[0]*k*.94,p.c[1]*k*.94,p.c[2]*k*.94,a)}
  D.plain=true;for(const r of rings){const t=r.l/r.m,R=r.r*(1-Math.pow(1-t,3)),w=(r.th||1)*.20*(1-t)*r.r*.5,N=22,x=r.x-gx0,y=r.y-gy0,al=(1-t)*.9;for(let i=0;i<N;i++){const A=i/N*6.283,B=(i+1)/N*6.283,k=i&1?1:.88;D.tri(x+Math.cos(A)*R,y+Math.sin(A)*R,x+Math.cos(B)*R,y+Math.sin(B)*R,x+Math.cos((A+B)/2)*(R+w*2),y+Math.sin((A+B)/2)*(R+w*2),r.c[0]*k,r.c[1]*k,r.c[2]*k,al)}}
  D.plain=false
}
/* ---------- weather ---------- */
// every world has weather of its own. It comes over for a while in some of its stages, and now and then on the endless road:
// a wind at your back, paper rain and then a rainbow, a storm of leaves, fireworks above the roofs, thick snow. It never changes how the road plays
const WX={k:0,a:0,bow:0,blow:0,fire:[],next:0,sail:0},STORMY=[[2,4,6],[1,3,6],[2,4,6],[2,4,6],[1,3,5]],calmly=()=>{WX.a=WX.bow=0;WX.fire.length=0};
const gale=i=>i===WX.k?WX.a*[1,.45,.9,0,.5][i]:0;
function weather(dt){
  let want=0,bow=0;if(mode==='play'){const S=run.S,p=S?G.x/G.c.len:Math.max(0,G.x-120)%900/900;if(!S||STORMY[world].includes(S.k)){want=p>.24&&p<.60?1:0;bow=p>.55&&p<(S?.98:.80)?1:0}}else{want=WX.a>.5?1:0;bow=WX.bow>.5?1:0}
  if(WX.k!==world){want=bow=0;if(WX.a<.02&&WX.bow<.02)WX.k=world}
  const a0=WX.a,b0=WX.bow;
  WX.a=clamp(WX.a+clamp(want-WX.a,-dt/2.4,dt/1.7),0,1);WX.bow=clamp(WX.bow+clamp(bow-WX.bow,-dt/1.1,dt/2),0,1);Light.wet=WX.k===1?ease(WX.a):0;WX.sail+=dt*(.35+2.6*gale(world));WX.blow+=dt*5.5*gale(world);
  if(WX.k===1){if(a0<.3&&WX.a>=.3)Snd.thunder();if(want&&a0<1&&WX.a>=1)WX.next=2.6;if(want&&WX.a===1&&(WX.next-=dt)<0){WX.next=99;Snd.thunder()}if(bow&&!b0)Snd.rainbow()}
  for(const f of WX.fire)f.t+=dt;while(WX.fire.length&&WX.fire[0].t>2.5)WX.fire.shift();
  if(WX.k===3&&WX.a>.5&&(WX.next-=dt)<0){WX.next=.38+.75*Math.random();const n=WX.n=(WX.n|0)+1;const fx=.12+.8*((n*.381966+.2*Math.random())%1);Snd.burst((fx-.5)*1.2,.7+.5*Math.random());WX.fire.push({t:0,x:vw*fx,y:.52+.36*Math.random(),gx:cam.x,s:.75+.55*Math.random(),c:n%4,m:[10,12,14][n%3]})}}
const BOW=['#f3866f','#f7ab63','#fbdb84','#92caa2','#72b7d3','#9a8fcb'].map(hex);
// behind the hills: the rainbow opens like a fan, one sheet after another. Fireworks are folded paper flowers
function skyward(w,gx0,base,vy){
  const i=w.i,t=time;
  if(i===1&&WX.k===1&&WX.bow>0){const R=portrait?vw*.47:vw*.27,th=R*.088,cx=vw*(portrait?.56:.60),cy=base+(portrait?7.6:4.2)-vy*.05,N=26;
    for(let j=-1;j<6;j++){const o=clamp(WX.bow*1.55-.55*(j+1)/6,0,1),e=o<=0?0:1-Math.pow(1-o,3),r0=j<0?R+.10:R-j*th,r1=j<0?R-th*.5:R-(j+1.35)*th,c=j<0?[1,.985,.95]:BOW[j];if(e<=0)continue;
      for(let n=0;n<N;n++){const a=3.1416*(1-e*n/N),b=3.1416*(1-e*(n+1)/N),l=j<0?1:n&1?1.02:.93,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);D.plain=j<0;
        quad([cx+ca*r0,cy+sa*r0],[cx+cb*r0,cy+sb*r0],[cx+cb*r1,cy+sb*r1],[cx+ca*r1,cy+sa*r1],mix(mul3(c,w.lt),w.haze,.17),l,1)}
      // its feet stand behind the hills, however high you fly
      for(const g of[-1,1]){const L=9*(g<0?Math.min(1,e*3):clamp((e-.96)/.04,0,1));if(L>0)quad([cx+g*r0,cy],[cx+g*r1,cy],[cx+g*r1,cy-L],[cx+g*r0,cy-L],mix(mul3(c,w.lt),w.haze,.17),j<0?1:g<0?1.02:.93,1)}
      D.flushT(j<0?.10:.045,w.Sh)}D.plain=false}
  if(i===3&&WX.fire.length){const g=shared.at.glow;
    for(const f of WX.fire){const x=f.x-(gx0-f.gx)*.06,Y=base+(vh-base)*f.y,C=[['#ffd27a','#ff9d7c'],['#ff8f8f','#ffe2b0'],['#9fd8ff','#fff0c8'],['#c9a6ff','#ffc98a']][f.c].map(hex);
      if(f.t<.55){const u=f.t/.55,e=1-(1-u)*(1-u),y=lerp(base+5,Y,e);D.plain=true;for(let n=0;n<5;n++){const q=y-n*.34*(1.15-u);D.tri(x-.05*(1-n*.17),q,x+.05*(1-n*.17),q,x,q+.30,1,.86,.62,.95-.17*n)}D.plain=false;D.flushT();continue}
      const a=f.t-.55,u=clamp(a/1.95,0,1),r=f.s*(portrait?2.7:2.3)*(1-Math.pow(1-Math.min(1,u*1.25),4)),shut=1-ease(clamp((u-.46)/.54,0,1)),drop=u*u*.9;
      D.lt=ONE;D.spr(g,x,Y-drop,f.s*(9-3*u),f.s*(9-3*u),0,(1-u)*(1-u)*.95,C[0]);D.flushS(sharedTex);D.lt=w.lt;
      for(let ring=0;ring<2;ring++){const m=ring?f.m-4:f.m,rr=r*(ring?.52:1),L=rr*(ring?.62:.50),W0=rr*(ring?.20:.135)*shut,c=C[ring];for(let n=0;n<m;n++){const A=n/m*6.2832+ring*.3+a*.10,ca=Math.cos(A),sa=Math.sin(A),p=(q,v)=>[x+ca*q-sa*v,Y-drop*(1+.25*(1-sa))+sa*q+ca*v],i0=p(rr-L,0),o=p(rr,0),k=rr-L*.36,l=p(k,W0),h=p(k,-W0);
          D.tri(i0[0],i0[1],o[0],o[1],l[0],l[1],c[0],c[1],c[2],1);D.tri(i0[0],i0[1],o[0],o[1],h[0],h[1],c[0]*.80,c[1]*.80,c[2]*.84,1)}}
      D.flushT(.03,w.Sh)}}
  if(i===4&&w.stars>.2){const k=clamp((w.stars-.2)/.6,0,1);D.plain=true; // northern lights: two long pleated curtains
    for(let b=0;b<2;b++){const st=portrait?.42:.62,top=base+(portrait?14.6-b*2.6:7.9-b*1.3),H=portrait?4.6:2.9,c0=hex(b?'#8fb6ff':'#7df0c4'),c1=hex(b?'#c69cff':'#8fd0ff'),at=u=>{const q=u-gx0*.03;return[u+Math.sin(q*.7+t*.21+b*2)*.5,top+Math.sin(q*.42+t*.17+b*1.7)*1.15+Math.sin(q*1.3-t*.13)*.3]};
      for(let u=-1.5,n=Math.floor(gx0*.03/st);u<vw+1.5;u+=st,n++){const p=at(u),q=at(u+st),l=(n&1?1:.72)*(.75+.25*Math.sin(t*.9+n*.7));for(let j=0;j<6;j++){const v0=j/6,v1=(j+1)/6,al=k*.70*l*Math.pow(1-v0,1.5)*(j?1:.7),c=mix(c0,c1,v0),h=H*(.8+.3*Math.sin(n*.37+t*.3));
          quad([p[0],p[1]-h*.5+h*v0],[q[0],q[1]-h*.5+h*v0],[q[0],q[1]-h*.5+h*v1],[p[0],p[1]-h*.5+h*v1],c,1,al)}}
      D.flushT()}D.plain=false}}
// heavy clouds let down on their threads, before the rain
function overcast(w,A,base){if(w.i!==1||WX.k!==1||WX.a<=0)return;const e=ease(WX.a),n=portrait?5:8;D.lt=mix([.62,.72,.80],w.lt,.25);
  for(let i=0;i<n;i++){const s=(portrait?1.28:1.05)+.3*hsh(i*3.7),x=(i+.5)/n*vw+Math.sin(time*.35+i*2)*.25,y=vh+2.4-e*(3.9+1.5*hsh(i*1.9))+Math.sin(time*.8+i)*.06;D.plain=true;for(const d of[-.55,.5])D.tri(x+d*s-.016,y+.3*s,x+d*s+.016,y+.3*s,x+d*s,vh+.3,.86,.92,.96,.7);D.plain=false;D.spr(A.at.c0,x,y,(i&1?-1:1)*s,s,Math.sin(time*.6+i*1.7)*.02,.98)}
  D.flushT();D.flushS(A.tex);D.lt=w.lt}
// whirls of leaves crossing the fields behind you
function whirl(w,gx0,base,dy){if(w.i!==2||WX.k!==2||WX.a<=0)return;const a=shared.at.petal,e=ease(WX.a);
  for(let q=0;q<2;q++){const sp=vw+9,x0=((q*sp*.55+time*(.9+.35*q)-gx0*PAR[2])%sp+sp)%sp-4,y0=base+hillH(2,x0+gx0*PAR[2])+dy-.2;
    for(let n=0;n<34;n++){const h=hsh(n*1.7+q)*(portrait?6.4:4.2),r=(.22+.20*h+.25*hsh(n*3.1))*(1+.15*Math.sin(time*2+h)),A=time*(4.6-.32*h)+n*2.4,z=Math.sin(A),c=hex(['#ffcf6b','#f08a3c','#d8503c','#ffe6ae'][n%4]),s=(2.3+.7*z)*e;D.spr(a,x0+Math.cos(A)*r+Math.sin(time*1.6+h*.8)*.28,y0+h*e,s,s*(.25+.75*Math.abs(Math.sin(A*1.3+n))),A,.95,c)}}
  D.flushS(sharedTex)}
// in front of everything: ribbons on the wind, and strips of paper rain that break into little crowns on the road
function gusts(w,gx0,gy0){
  const e=ease(WX.a);if(e<=0||WX.k!==w.i)return;
  if(w.i===0||w.i===2){const C=(w.i?[['#f3b04c','#a8453a'],['#ffe2a0','#c8644a'],['#e8794a','#7d3f55']]:[['#ffffff','#ee8370'],['#ffd98c','#e58a5c'],['#fff6e6','#7fbf9c']]).map(q=>q.map(c=>mul3(hex(c),w.lt)));D.plain=true;
    for(let r=0;r<C.length;r++){const len=vw*(.42+.12*r),sp=vw*2.3+len*2,hd=((time*(11+2.5*r)+r*sp*.37)%sp)-len*.2,y0=horizon+[5.4,2.7,8.6][r]*(portrait?1:.62)+Math.sin(time*.5+r*2)*.8,N=34;let P=null;
      for(let n=0;n<=N;n++){const u=n/N,x=hd-u*len,am=.28+.85*u,ph=u*7.5-time*3.1+r*2,y=y0+Math.sin(ph)*am,dx=-len,dy2=Math.cos(ph)*7.5*am,m=Math.hypot(dx,dy2),tw=Math.cos(u*10+time*2.4+r),h=.21*tw*Math.min(1,u*9,(1-u)*7+.12)*e,q=[x-dy2/m*h,y+dx/m*h,x+dy2/m*h,y-dx/m*h,tw];
        if(P){const c=C[r][P[4]+tw>0?0:1],l=.88+.14*Math.abs(tw);quad([P[0],P[1]],[q[0],q[1]],[q[2],q[3]],[P[2],P[3]],c,l,1)}P=q}
      D.flushT(.05,w.Sh)}D.plain=false}
  if(w.i===1){const v=15,sl=3.2;D.plain=true;
    for(let i=0,n=portrait?170:240;i<n*e;i++){const z=.45+.75*hsh(i*1.31),sw=vw+4,sH=vh+3,x=((hsh(i+.3)*sw*3-gx0*z-time*sl*z)%sw+sw)%sw-2,y=((hsh(i+.7)*sH*3-time*v*z)%sH+sH)%sH-1.5,L=.42+.62*z,dx=(sl+G.vx*.55)/v*L,b=.016+.022*z,c=i%3?[.93,.98,1]:[.66,.84,.96];
      D.tri(x-b,y,x+b,y,x+dx+b,y+L,c[0],c[1],c[2],.5+.4*z);D.tri(x-b,y,x+dx+b,y+L,x+dx-b,y+L,c[0]*.93,c[1]*.95,c[2]*.97,.42+.4*z)}
    D.flushT();
    for(let i=Math.floor(gx0/.62);i<(gx0+vw)/.62;i++){const T=time/.62+hsh(i*2.7),k=Math.floor(T),u=T-k;if(u>.42||hsh(i*1.3+k*7.1)>.62*e)continue;const X0=(i+hsh(i+k*3.3))*.62,lk=G.c.lakeAt(X0);if(G.c.openAt(X0))continue;const x=X0-gx0,y=(lk?lk.y:G.c.h(X0))-gy0,q=u/.42,r=.10+.20*q,H=.30*Math.sin(q*3.1416);
      for(const d of[-1,0,1])D.tri(x+d*r*.5-.035,y,x+d*r*.5+.035,y,x+d*r,y+H*(d?.8:1.1),.93,.97,1,.9)}
    D.flushT();D.plain=false}}
function dust(w,gx0){ // petals, leaves, snow, fireflies in the air
  D.slope(0,0);const g=WX.k===w.i?ease(WX.a):0,n=w.dust==='snow'?34+Math.round(96*g):w.dust==='gull'?0:16+Math.round((w.dust==='glow'?0:46)*g),a=shared.at[w.dust==='snow'?'snow':w.dust==='glow'?'glow':'petal'];
  for(let i=0;i<n;i++){const z=.5+hsh(i)*1.1,sw=vw+3,shh=vh+3,x=((hsh(i+.3)*sw*3-gx0*.7*z-(w.dust==='snow'?1:-1)*WX.blow*(1+z)-time*(.5+z*.5)+Math.sin(time*.8+i)*.7)%sw+sw)%sw-1.5,y=w.dust==='glow'?horizon-1+hsh(i+.7)*6+Math.sin(time*.7+i*2)*.7:(((hsh(i+.7)*shh-time*(.55+.4*z))%shh)+shh)%shh-1.5;
    if(w.dust==='glow'){D.spr(a,x,y,.62*z,.62*z,0,.35+.55*Math.sin(time*2+i*1.9)**2);continue}
    const c=w.dust==='snow'?[1,1,1]:w.dust==='leaf'?hex(w.tree[i%3]):hex(w.tree[3+i%2]),f=Math.cos(time*2.2*z+i);D.spr(a,x,y,z*(.9+.8*g),z*(.9+.8*g)*(w.dust==='snow'?1:(.25+.75*Math.abs(f))),time*.7*z+i,.95,c)}
  if(n)D.flushS(sharedTex)}
function scissors(gx0,gy0,w){
  const S=shared.at,f=foe,lead=G.x-G.sx;if(f&&f.v){// broken: the two blades spin away
    for(const v of f.v)D.spr(S[v.k],v.x-gx0,v.y-gy0,v.s,v.s,v.r,1);D.flushS(sharedTex);return}
  if(!f&&(mode!=='play'&&mode!=='end'||G.x<G.chase||lead>17))return;
  const sx=f?G.x+f.x:G.sx,px=sx-6.2-gx0,h=mode==='end'?Math.max(G.y,G.c.h(G.x)):G.c.h(sx-1.5),py=lerp(scissors.y==null?h:scissors.y,h,.12);scissors.y=py;const op=.055+.20*Math.pow(.5+.5*Math.cos(snipT*6.283),1.0),y=py-gy0+.18;
  D.spr(S.sciB,px,y,1.05,1.05,-op,1);D.spr(S.sciA,px,y,1.05,1.05,op,1);D.spr(S.bolt,px,y,1.5,1.5,0,1);D.flushS(sharedTex)}
// the end of a world: the scissors come for you one last time, and the giant you have followed kicks them to pieces
const hoof=(a,b,v)=>{for(const[k,l]of[[.05,.6],[.22,.7],[.48,1]])if(Math.floor(a-k)!==Math.floor(b-k))Snd.hoof(v*l)}; // a gallop: da da dum
function duel(dt,gd){
  const f=foe;f.t+=dt;
  if(!f.v){const o=snipT;snipT+=dt*2.7;if(Math.floor(o+.5)!==Math.floor(snipT+.5)){Snd.snip(1);cam.shake=Math.max(cam.shake,.03)}const u=clamp(f.t/KICK,0,1);f.x=lerp(-13,-2.6,1-Math.pow(1-u,2.2));
    if(f.t>=KICK){const x=G.x+f.x-6.2,y=G.c.h(G.x+f.x-2)+.6;f.v=[['sciB',9.5,17,-7.5],['sciA',13.5,21,9],['bolt',17,25,14]].map(([k,vx,vy,w])=>({k,x:x+2.5,y,vx:vx+G.vx,vy,w,r:0,s:k==='bolt'?1.5:1.05}));
      Snd.clang();Snd.win();slowmo(.30,.55);punch=1;cam.shake=.26;quake(G.x-3,.9);birdsUp(G.x+5,7);for(let q=0;q<4;q++)ring(x+4.5,y+1.4,2.6+q*1.7,q&1?[.86,.92,1]:[1,.92,.62],{m:.45+q*.13});
      conf(34,x+4.5,y+1.4,14,{vx:9,vy:10,m:1.5,s:.17,c:[[.86,.90,.97],[.66,.72,.84],[1,1,1],[.98,.78,.36]]});for(const t of[.3,.65,1])later.push([t,()=>conf(18,G.x+2+Math.random()*3,G.y+4,7,{vy:4,m:1.6,s:.15})])}}
  else{for(const v of f.v){v.x+=v.vx*gd;v.y+=v.vy*gd;v.vy-=23*gd;v.r+=v.w*gd}if(f.t>KICK+3)foe=null}}

// ------------------------------------------------------------ a moment of time
function update(dt){
  time+=dt;atHome+=((mode==='title'?1:0)-atHome)*Math.min(1,dt*2.5);
  if(slowT>0){slowT-=dt}else slow+=(1-slow)*Math.min(1,dt*5);
  let gd=dt*slow;if(stop>0){stop-=dt;gd=0}weather(gd);if(mode==='won')wonT+=dt;
  const st=mode==='play'&&!turn&&coach.still(G);if(st)gd=0;if(coach.changed){coach.changed=0;keep()}
  if((mode==='play'||mode==='won')&&gd>0){const n=Math.max(1,Math.ceil(gd*120-.02)),h=gd/n;for(let i=0;i<n;i++){G.step(h);if(G.ev.length)events();if(mode!=='play'&&mode!=='won')break}} // the picture and the rules always stand at the same moment
  if(mode==='end'){ // the blades close, and what is left of you rolls to a stop
    endT+=gd;const l=G.c.lakeAt(G.x),gp=G.c.gapAt(G.x);if(!proud)G.st='ball';if(!proud||G.st==='ground')G.vx*=Math.exp(-gd*(proud?12:1.8));G.x+=G.vx*gd;G.vy-=(proud?30:26)*gd;G.y+=G.vy*gd;const f=gp?gp.y-FoldSim.PIT:Math.max(G.c.h(G.x),l?l.y-.4:-99);if(G.y<f){G.y=f;G.vy=!proud&&G.vy<-3?-G.vy*.42:0}
    // then you get up again and look ahead. After your best yet you dance beside your number
    if(!proud&&endT>1.7&&(leafK||sideK))proud=.01;
    if(proud){if(P.form==='ball'){const bad=q=>G.c.gapAt(q)||G.c.lakeAt(q)||spiked(q,2.9);let x=G.x;if(bad(x)||bad(x+.5))while(x<G.x+34&&(bad(x)||bad(x-1.5)||bad(x+1.5)))x+=.5;const far=x>G.x+.1,up=Math.max(0,G.c.h(x)-G.y)+(far?3:1.6);change('fox');G.vy=Math.sqrt(60*up);G.vx=far?(x-G.x)/(G.vy/30*1.75):0;G.st='air';P.sqv+=5;conf(16,G.x,G.y+.8,6)}if(P.form==='fox'){proud+=gd;G.sp=0;if(G.y<=f&&G.vy<=0){if(G.st==='air'){G.st='ground';G.slope=0;P.sqv-=7;Snd.land(.4)}if(dance&&proud%1.5>.75&&proud%1.5<.75+gd*1.5){G.st='air';G.vy=proud%3>1.5?8.6:6.2;P.sqv+=5}}}}
    const o=snipT;snipT+=gd*(endT<1.1?2.2:.35);if(Math.floor(o+.5)!==Math.floor(snipT+.5))Snd.snip(endT<1.2?1:.25);G.sx+=(G.x-(proud?9:2.2)-G.sx)*Math.min(1,gd*2.6)}
  if(foe)duel(dt,gd);for(const q of herd){q.t+=dt;const o=q.ph;q.ph+=dt*(G.sp/(beast(q.pet.k).stride*4.5)+.9);if(q.t>0&&q.t<3)hoof(o,q.ph,Math.sin(q.t/3.2*3.14)*.8)}
  sunk+=((mode==='won'&&run.S&&run.S.k===7||(leafK||sideK)&&(mode==='won'||mode==='end')?1:0)-sunk)*Math.min(1,dt*(mode==='play'?20:4));if(visitor){visitor.t+=dt;const o=visitor.ph;visitor.ph+=gd*(G.sp/(beast(visitor.pet.k).stride*4.5)+.55);hoof(o,visitor.ph,clamp(visitor.t,.2,1));visitor.y+=(G.c.h(G.x+3)-visitor.y)*Math.min(1,gd*2)}
  if(mode==='play')Gh.note();fire=G.pow==='dragon'&&G.c.things.some(o=>o.t==='spike'&&!o.dead&&o.x>G.x&&o.x<G.x+9.5)?.32:Math.max(0,fire-gd);
  animate(gd>0?(P.m<1&&GREAT[P.form]?Math.max(gd,dt*.8):gd):dt*.05);
  const cy=G.y+CH(P.form);
  // where you have been: the ribbon and the flock follow it
  const lh=hist[hist.length-1];if(!lh||Math.abs(G.x-lh.x)>.16||Math.abs(G.y-lh.y)>1.6){hist.push({x:G.x,y:G.y+P.oy});if(hist.length>220)hist.shift()}
  flock.forEach((f,i)=>{let tx,ty;if(G.st==='carry'){const a=i/flock.length*6.28+time*2;tx=G.x+Math.cos(a)*1.3;ty=G.y+2.6+Math.sin(a)*.6}else{const h=hist[Math.max(0,hist.length-1-Math.round((1.5+i*.78)/.16))]||{x:G.x,y:G.y};tx=h.x-.2;ty=Math.max(h.y,G.c.h(h.x)+.6)+1.25+(i%3)*.42+Math.sin(time*1.7+i)*.16}
    const k=48,c=9;f.vx+=((tx-f.x)*k-(f.vx-G.vx)*c)*gd;f.vy+=((ty-f.y)*k-f.vy*c)*gd;f.x+=f.vx*gd;f.y+=f.vy*gd;f.p+=gd*(9+Math.max(0,f.vy)*1.5);f.b+=gd});
  for(let i=later.length-1;i>=0;i--)if((later[i][0]-=dt)<=0)later.splice(i,1)[0][1]();
  for(const q of wavesP)q.t+=gd;wavesP=wavesP.filter(q=>q.t<2.4);if(burst)burst.t+=dt;
  {const i=Math.floor((G.x+1)/2.9);if(i!==lastCell){lastCell=i;const q=mode==='play'&&plant(i);if(q&&q.k[0]!=='h'&&hsh(i*9.7)<.34&&Math.abs(G.y-G.c.h(q.x))<4&&!G.c.lakeAt(q.x)&&!G.c.openAt(q.x))birdsUp(q.x,3+(hsh(i)*3|0))}}
  for(const p of parts){p.l+=gd;if(p.bird){p.x+=p.vx*gd;p.y+=p.vy*gd;continue}p.vy-=p.g*gd;const d=Math.exp(-p.d*gd);p.vx*=d;p.vy*=d;p.x+=p.vx*gd;p.y+=p.vy*gd;p.r+=p.vr*gd;p.f+=p.vf*gd;if(p.drop){p.r=Math.atan2(p.vy,p.vx);const l=G.c.lakeAt(p.x);if(l&&p.y<l.y-.1&&p.vy<0)p.l=p.m}}
  parts=parts.filter(p=>p.l<p.m);for(const r of rings)r.l+=gd;rings=rings.filter(r=>r.l<r.m);
  for(const s of slabs){s.vy-=16*gd;s.y+=s.vy*gd;s.x+=s.vx*gd;s.r+=s.vr*gd}slabs=slabs.filter(s=>s.y>-26);
  if(wave&&gd>0){const h=wave.h,v=wave.v;for(let q=0;q<2;q++){for(let i=1;i<wave.n;i++)v[i]+=((h[i-1]+h[i+1]-2*h[i])*95-h[i]*10-v[i]*1.6)*gd*.5;for(let i=1;i<wave.n;i++)h[i]=clamp(h[i]+v[i]*gd*.5,-.9,.9)}}
  if(G.gold>0&&Math.random()<gd*38)conf(1,G.x-.4+Math.random()*.6,G.y+Math.random()*1.3,1.4,{c:[[1,.82,.36],[1,.95,.74]],m:.8,s:.11,g:1.5,vx:G.vx*.35});
  P.cx*=Math.exp(-gd*9);P.hopin=Math.max(0,P.hopin-gd*3.2);
  if(adrift){adrift.vy-=26*gd;adrift.x+=adrift.vx*gd;adrift.y+=adrift.vy*gd;adrift.r-=gd*3.4;if(adrift.y<G.c.h(adrift.x)-9)adrift=null;else if(adrift.vy<0&&!adrift.hit&&adrift.y<G.c.h(adrift.x)){adrift.hit=1;adrift.vy=9;adrift.vx*=.6;Snd.smash();conf(30,adrift.x,adrift.y+1,9,{vy:6,m:1.1,s:.18,c:[WOOD[0],WOOD[1],hex('#e5792f')]})}}
  if(G.on&&G.on.kind==='R'){const n=Math.floor(G.x/4.6);if(n!==railN){railN=n;Snd.clack(.42);later.push([.065,()=>Snd.clack(.26)]);if(G.vx>21)conf(1,G.x-1.5,G.y+.1,3,{vx:-5,vy:2,m:.4,s:.08,c:[[1,.80,.34],[1,.95,.74]]})}}
  if(G.pow==='snow'&&G.st==='ground'&&Math.random()<gd*60)conf(1,G.x-G.R*.5,G.y+.1,3+G.R,{vx:-6,vy:3+G.R,m:.7,s:.12+.04*G.R,c:[[1,1,1],[.86,.92,1]],g:16});
  if(G.st==='water'&&Math.random()<gd*9)parts.push({x:G.x-.5,y:G.y,vx:G.vx*.3,vy:1.2,r:0,vr:1,f:0,vf:2,l:0,m:.7,s:.07,c:[1,1,1],g:-6,d:1});
  if(G.st==='water'&&G.y>(G.c.lakeAt(G.x)||{y:0}).y-.7)poke(G.x,gd*26);
  // hooves of paper on paper
  if(mode==='play'&&P.form==='hog'&&G.st==='ground'){const n=Math.floor(P.spin/2.1);if(n!==stepN){stepN=n;Snd.step(1.5);conf(2,G.x-.6,G.y+.08,2.6,{vx:-3,vy:3,m:.55,s:.12,c:[hex(W[world].ground[0]),[1,.97,.9]]})}}
  else if(mode==='play'&&G.st==='ground'&&G.pow!=='cart'){const n=Math.floor(P.ph*2);if(n!==stepN){stepN=n;Snd.step(G.sp/14);if(G.sp>11.5&&Math.random()<.6)conf(1,G.x-.5,G.y+.08,1.6,{vx:-1.5,vy:1.6,m:.5,s:.09})}}
  // shavings curl off the ground when you are quick, and the sheet starts leaving copies of itself
  {const q=mode==='play'?clamp((G.vx-13)/12,0,1):0,air=G.st==='air'&&G.vy<-7?clamp(-G.vy/22,0,.8):0;lean+=((G.st==='loop'?.6:Math.max(q,air))-lean)*Math.min(1,dt*7);punch*=Math.exp(-dt*3.6);
   if(G.st==='ground'&&q>.12&&Math.random()<gd*(10+q*46)){const g=W[world].ground;conf(1,G.x-.7,G.y+.05,2.2+q*2,{vx:-G.vx*.10,vy:2.6+q*3.4,m:.6,s:.13+.05*q,c:[hex(g[0]),hex(g[1]),[1,.97,.9]],g:15})}
   if(!G.pow&&G.st!=='ball'&&G.st!=='carry'&&P.m>=.5&&(q>.42||G.gold>0)){ghostD+=gd*G.vx;if(ghostD>1.15){ghostD=0;ghosts.push({x:G.x,y:G.y+P.oy,r:P.rot,p:P.L.x.slice(0,P.L.n*9),t:0,a:clamp(q*1.5-.3,.25,1)});if(ghosts.length>6)ghosts.shift()}}
   for(const g of ghosts)g.t+=gd;ghosts=ghosts.filter(g=>g.t<.34);
   const tw=mode==='play'&&G.st!=='loop'?clamp((G.st==='ground'?-(G.slope||0)*2.2:-G.vy*.10),-1.35,1.35)*(.25+.75*q):0;tilt+=(tw-tilt)*Math.min(1,dt*2.6);
   const z=1.002+Math.abs(tilt)*.0176*Math.max(cssH/cssW,cssW/cssH)+punch*.035;if(!TEST||window.__tilt)cv.style.transform=Math.abs(tilt)<.02&&punch<.01?'':`rotate(${tilt.toFixed(3)}deg) scale(${z.toFixed(4)})`}
  // the scissors
  const lead=G.x-G.sx;const dg=mode==='play'&&G.x>G.chase?clamp(1-(lead-2.5)/9.5,0,1):0;danger+=(dg-danger)*Math.min(1,dt*3);
  if(mode==='play'&&G.x>G.chase){const o=snipT;snipT+=gd*(1.5+danger*1.5);if(Math.floor(o+.5)!==Math.floor(snipT+.5)){Snd.snip(clamp(1.12-lead/19,0,1));if(danger>.55)cam.shake=Math.max(cam.shake,.035*danger)}
    const nc=G.sx-1.2;if(nc>cutX){while(cutX<nc-1){const x=Math.max(cutX,G.x-26);cutX=x+1;if(x>G.x-14&&!G.c.openAt(x+.5)&&!G.c.lakeAt(x+.5))slabs.push({x:x+.5,y:G.c.h(x+.5),vx:-.6-Math.random(),vy:.5+Math.random()*1.5,r:0,vr:(Math.random()-.7)*2.2,h:2.2+Math.random()*2.6})}}}
  // camera: it sees further when you are fast, and makes room when the scissors close in
  const ride=mode==='play'&&aloft();const tight=danger*(portrait?.25:.10);cam.sx+=((sideK&&(mode==='end'||mode==='won')?.27:mode==='end'?(leafK?.5:portrait?.70:.5):mode==='won'&&leafK?.5:mode==='won'&&run.S.k!==7?(portrait?.60:.52):hug>3.9?.40:(G.pow==='dragon'?(portrait?.56:.50):G.pow==='dart'?.40:G.pow==='cart'?(portrait?.25:.30):G.pow?.34:G.thrown>0||ride&&ride.up!=null&&G.st==='air'?(portrait?.42:.45):portrait?.165:.30-.05*clamp((G.vx-14)/10,0,1))+tight)-cam.sx)*Math.min(1,dt*(mode==='won'&&!leafK?3.4:G.pow?2.4:1.6));
  const ah=G.st==='air'||G.st==='carry'?.0:.6;const gl=G.c.h(G.x+2.5),tv=portrait?16.8+clamp((G.vx-10.5)/9,0,1)*8-punch*1.5+clamp((G.y-gl-4)/5,0,1)*1.6+danger*1.4+(G.pow?2:0)+(ride?4.6:0):Math.max(16,13.2*cssW/cssH*(1+clamp((G.vx-9)/17,0,1)*.34-punch*.08));
  const nv=portrait?tv*.81:tv; // you see over a second ahead while you run; at the end the view comes close
  hug=Math.max(0,hug-dt);const base=mode==='title'?titleVw():mode==='won'?hug>3.9?Math.max(nv,portrait?19:26):leafK?Math.max(nv*.66,clearVw):nv*(hug>0?.66:.86):leafK?Math.max(nv*.8,clearVw):tv;cam.vw+=(base-cam.vw)*Math.min(1,dt*(mode==='title'?3:punch>.1?5:1.5));
  vw=cam.vw;vh=vw*cssH/cssW;up*=Math.exp(-dt*5);horizon=vh*rise(dt)+up;
  const gyy=clamp(gl,-8,8),ty=lerp(gyy,G.y,clamp(Math.abs(G.y-gyy)/9,.22,.72));cam.y+=((G.st==='loop'?G.lp.y+1.2:ty)-cam.y)*Math.min(1,dt*4.2);const px=G.st==='loop'?G.lp.x+(G.x-G.lp.x)*.22:G.x;aloftK+=((mode==='play'?Math.max(0,cam.y-gyy-4.5):0)-aloftK)*Math.min(1,dt*3.2);camX+=(px-camX)*Math.min(1,dt*(Math.abs(px-camX)>.02?14:60));if(Math.abs(px-camX)>5)camX=px;cam.x=px-(px-camX)-vw*(mode==='title'?(portrait?.5:.3):cam.sx);
  // the road runs downhill, steeper when you are quick or chased, and level beside water and at the end
  {let to=mode==='play'&&!G.pow&&G.st!=='loop'?.085+.03*Math.sin(G.x*.021)+.05*clamp((G.vx-13)/9,0,1)+.05*danger:0;for(const l of G.c.lakes)if(l.b>G.x-6&&l.a<G.x+vw*1.05)to=0;for(const o of G.c.things)if((o.t==='loop'||o.t==='goal')&&o.x>G.x-6&&o.x<G.x+vw)to=0;cam.fall+=(to-cam.fall)*Math.min(1,dt*1.5)}
  // a landing pushes the camera down, and it springs back
  cam.dv+=(-cam.dip*190-cam.dv*17)*dt;cam.dip+=cam.dv*dt;
  cam.shake*=Math.exp(-dt*7);
  Snd.tick({world,rain:WX.k===1?ease(WX.a):0,gale:mode==='play'?gale(world):0,second:mode!=='title'&&(run.S?run.S.i%2===1:(run.w||0)%2===1),ride:!!(G.on&&G.on.kind==='Z'),air:mode==='play'&&G.st==='air'&&(G.air>1||aloftK>1.5),last:mode==='play'&&(run.S?G.x>G.c.len*.76:!!run.past),gear:mode==='play'?G.gear:0,flow:G.pow?1:mode==='play'?clamp(.15+heat()*1.1,0,1):0,v:Math.max(0,G.st==='loop'?G.sp:G.vx),glide:P.form==='wings',under:G.st==='water',danger:G.pow?0:danger,chase:mode==='play'&&!!run.S&&run.S.chase&&G.x>G.chase,on:mode==='play'});
  if(turn){turn.t+=dt/(turn.dur||1.9);if(turn.t>=1){const s=turn.still;turn=null;if(!s){dropOld(world,(world+1)%WORLDS);want(world+1)}}}
  bakeT-=dt;if(baking&&!turn&&bakeT<=0){bakeStep();bakeT=.06}
}
// a paused game holds its breath: only the air moves, and the picture makes room for the sheet
function still(dt){time+=dt*.3;const r=vh*rise(dt);if(leafK)up+=(Math.max(0,vh*(leafH+.015)+1.7-(G.y-cam.y-cam.dip+r))-up)*Math.min(1,dt*6);horizon=r+up}
let camX=0,bakeT=.5;
// everything on the screen now, onto the screen or onto a sheet that is about to be folded away
let lastL=null;const lightNow=i=>lastL=mode==='title'?Light.home(i,TEST&&window.__hour!=null?window.__hour:new Date().getHours()):run.S?Light.stage(i,run.S.k,G.x/G.c.len):Light.road(i,G.x);
let dark=-1;const ink=w=>{const S=w.Sky,l=.3*(S[0]+S[3])+.58*(S[1]+S[4])+.12*(S[2]+S[5]),n=l<(dark?1.12:1.04)?1:0;if(n!==dark){dark=n;document.body.classList.toggle('night',!!dark)}};
function paint(t){D.view(vw,vh);const gx=cam.x,gy=cam.y+cam.dip-horizon;rows(gx,gy);const w=t||!lastL||lastL.i!==world?lightNow(world):lastL,A=atl[world]; // the page that goes keeps the light it was last seen in
  D.target(t);scene(w,A,gx,gy);actors(w,gx,gy);front(w,A,gx,gy);gusts(w,gx,gy),dust(w,gx)}
function render(){
  if(turn&&turn.still){if(!D.fb[0])turn=null;else{paint(1);D.target(null);D.refold(turn.t,[G.x-cam.x,G.y-cam.y+horizon+.8],turn.kind);return}}
  D.view(vw,vh);const s=cam.shake,gx=cam.x+Math.sin(time*61)*s,gy=cam.y+cam.dip-horizon+Math.cos(time*53)*s;
  rows(gx,gy);const w=lightNow(world),A=atl[world];if(!turn||turn.t>.42)ink(w); // the score changes its ink when the new sky is behind it
  if(turn&&atl[turn.from]){
    // both worlds are drawn, then the old one folds over into the new. The pleats spread outwards from him (see FS_F), so the new
    // world is drawn only as far as they have come, and the old one no longer once the last pleat has turned
    const o=lightNow(turn.from),B=atl[turn.from],F=[G.x-gx,G.y-gy+.8],k=turn.kind,far=k?Math.hypot(vh,vw*.75):Math.hypot(vw,vh*.75),m=Math.max(vw/7,vh*.075)*2.4,r=turn.t*1.52/1.06*far,rx=(k?r/.72:r)+m,ry=(k?r:r/.72)+m,dx=Math.max(F[0],vw-F[0])+m,dy=Math.max(F[1],vh-F[1])+m;
    if((turn.t*1.52-.46)/1.06*far<(k?Math.hypot(dy,dx*.72):Math.hypot(dx,dy*.72))){D.target(2,.72);scene(o,B,gx,gy);front(o,B,gx,gy)}
    D.target(1);D.only(F[0]-rx,F[1]-ry,F[0]+rx,F[1]+ry);scene(w,A,gx,gy);front(w,A,gx,gy);D.only();D.target(null);D.refold(turn.t,F,k,2);
    actors(w,gx,gy);
  }else{D.target(null);scene(w,A,gx,gy);actors(w,gx,gy);front(w,A,gx,gy);gusts(w,gx,gy),dust(w,gx)}
}
function actors(w,gx,gy){
  D.lt=ONE;  D.slope(cam.fall,G.x-gx);
  for(const s of slabs){const c=hex(w.ground[0]),d=hex(w.ground[1]),x=s.x-gx,y=s.y-gy,ca=Math.cos(s.r),sa=Math.sin(s.r),q=(a,b)=>[x+a*ca-b*sa,y+a*sa+b*ca],A=q(-.52,0),B=q(.52,.05),C=q(.42,-s.h),E=q(-.4,-s.h*.86);D.tri(A[0],A[1],B[0],B[1],C[0],C[1],c[0],c[1],c[2],1);D.tri(A[0],A[1],C[0],C[1],E[0],E[1],d[0],d[1],d[2],1)}D.flushT(.05,w.Sh);
  rays(gx,gy);streaks();ghostly(gx,gy);cone(gx,gy);
  scissors(gx,gy,w);
  D.plain=true;if(chain<.02&&G.pow!=='elephant')ribbon(gx,gy,w);D.flushT(.035,w.Sh);D.plain=false;
  for(const f of flock)crane(f.x-gx,f.y-gy,.52,f.p,1,w,1);D.flushT(.04,w.Sh);
  Gh.draw(gx,gy,w);body(gx,gy,w);D.flushT();
  const boxed=G.pow==='cart',cr=P.form==='ball'?0:P.rot;if(boxed)cart(G.x-gx+P.cx,(G.st==='ground'&&G.on?G.c.line(G.on,G.x+P.cx):G.y)-gy,cr,w,true);else for(const L of G.c.ledges)if(L.kind==='R'&&!L.used&&L.a<gx+vw+3&&L.a>gx-9){const x=L.a+CARTX,y=G.c.line(L,x),q=Math.atan(G.c.line(L,x+.5)-y)*.8;cart(x-gx,y-gy,q,w,true);cart(x-gx,y-gy,q,w,false)}
  drawAnimal(gx,gy,w);D.flushT();if(boxed)cart(G.x-gx+P.cx,(G.st==='ground'&&G.on?G.c.line(G.on,G.x+P.cx):G.y)-gy,cr,w,false);if(adrift){cart(adrift.x-gx,adrift.y-gy,adrift.r,w,true);cart(adrift.x-gx,adrift.y-gy,adrift.r,w,false)}if(G.pow==='snow')rolled(gx,gy,w);flame(w);visit(x=>x-gx,y=>y-gy,w,true);
  small(gx,gy);D.flushT();
}

// ------------------------------------------------------------ pages
function hud(){
  if(mode!=='play')return;if(G.flock!==hud.f){const e=$('liv');e.className=hud.f>G.flock?'hit':hud.f>=0&&hud.f<G.flock?'up':'';void e.offsetWidth;hud.f=G.flock;for(let i=0;i<7;i++){const c=e.children[i];c.className=i<G.flock?'on':i<4+(save.lv.cranes||0)?'':'no'}}const m=Math.max(hud.m>0?hud.m:0,Math.floor(G.x));if(run.S){stageHud()}else{const g=G.gear+(G.gold>0?1:0),mu=run.mul0+g,d=G.x-run.sx;run.mul=mu;if(d>0){run.sc+=d*mu;run.sx=G.x}const q=Math.floor(run.sc/5)*5;if(q!==hud.sc){hud.sc=q;$('dist').textContent=J.num(q)}if(mu!==hud.mu){const up=mu>hud.mu;hud.mu=mu;const e=$('mul');e.textContent='×'+mu;e.className='g'+g+(up?' step':'');}if(run.hi>500&&q>run.hi&&!run.beat){run.beat=1;say('New best score',2000);pulse('tally');Snd.gold();conf(40,G.x,G.y+1.4,10,{vx:4,vy:4,m:1.3});quake(G.x,.4)}goal('run',m);goal('score',q)}if(!G.pow&&G.x-run.x0>40)goal('clean',Math.floor(G.x-run.x0));if(m!==hud.m){hud.m=m;if(tape&&!tape.set&&G.x>tape.x-60){tape.set=1;for(let i=0;i<24&&(spiked(tape.x,3.6)||G.c.gapAt(tape.x)||G.c.gapAt(tape.x+2));i++)tape.x+=1}if(bestAt&&G.x+.7>tape.x){bestAt=0;run.past=1;tape.t=time;tape.y=G.y;say('Further than ever',2200);Snd.tear();Snd.gold();slowmo(.4,.35);punch=1;P.sqv+=6;ring(G.x+.4,G.y+.9,2.4,[1,.86,.45]);ring(G.x+.4,G.y+.9,4,[1,.95,.85],{m:.6});conf(44,G.x+1,G.y+1.6,11,{vx:9,vy:5,m:1.5,s:.17})}}
  const pw=G.pow?G.powT/G.powMax:G.gold>0?G.gold/G.goldMax:0,pe=$('pow');if(pw>0){pe.style.setProperty('--p',pw.toFixed(3));if(hud.p!==(G.pow||'gold')){hud.p=G.pow||'gold';pe.dataset.k=hud.p;pe.classList.add('on')}}else if(hud.p){hud.p=null;pe.classList.remove('on')}
  const h=$('edge');const o=danger>.03?(danger*.9).toFixed(2):'0';if(o!==hud.o){hud.o=o;h.style.opacity=o}
  tips();
}
// the first two runs explain themselves in three short lines, each at the moment it matters
const rec=()=>save.st[run.S.i]||{w:0,c:0,q:0},J=window.FoldJourney({save,Snd,papers:PAPERS,paper:()=>PAPERS[save.paper],has:hasPaper,keep,play:S=>begins({k:'stage',S}),shop:()=>toShop(),choose});
const Book=window.FoldBook({save,keep,papers:PAPERS,svg:window.FoldPets.svg,tap(){Snd.start();Snd.tap()},home:()=>home(),fold:f=>{Snd.fold(.3);$('book').classList.add('shut');setTimeout(f,TEST?0:260)}});
function choose(k){if(k!==save.pet){save.pet=k;const i=PAPERS.findIndex(p=>p.pet===k);if(i>0)save.paper=i;else if(PAPERS[save.paper].pet)save.paper=0}keep()}
function stageHud(){const p=clamp(G.x/G.c.len,0,1),q=(p*200|0)/2;if(q!==hud.pp){hud.pp=q;$('line').style.setProperty('--p',q+'%')}}
// one line at a time, and only for something you have not met yet. The teacher speaks first
function tips(){
  const see=(k,d)=>G.c.things.some(o=>o.t===k&&!o.dead&&!o.got&&o.x>G.x&&o.x-G.x<d);let t=coach.say,k=t?coach.kind:'';
  if(!t&&!G.done&&!G.pow&&G.st!=='carry'){if(G.st==='water'){if(wet<3&&!(run.S&&save.st[run.S.i])){t='Hold to rise, let go to dive';k='hold'}}else if(G.c.things.some(o=>o.t==='gift'&&!o.got&&!o.sure&&o.x>G.x&&o.x-G.x<12)&&!(save.know.gift>1))t='Jump for the parcel';else if(!(save.know.hang>2)&&G.c.things.some(o=>o.t==='hang'&&!o.dead&&o.a-G.x<11&&o.b>G.x&&!G.c.things.some(q=>q.t==='spike'&&!q.dead&&q.x>G.x&&q.x<o.a)))t='Stay low here. Do not jump';else if(run.S&&run.S.i>4&&!(save.know.roll>1)&&see('spike',16)&&G.st==='ground')t='Or swipe down to roll through'}
  if(t){tips.k0=k;tips.at=time}else if(tips.t&&!coach.say&&tips.k0===''&&G.st!=='carry'&&!G.done&&time-tips.at<1.1){t=tips.t} // a line that would come straight back stays where it is
  if(t!==tips.t){tips.t=t;const e=$('tip');if(t)e.textContent=t;e.className=t?'on':''}if(k!==tips.k){tips.k=k;$('thumb').className=k?'on '+k:''}}
let coach=new Coach({},{});
let wet=0,endAt=0,endT=0,proud=0,dance=false;
const today=()=>{const d=new Date();return d.getFullYear()*1e4+(d.getMonth()+1)*100+d.getDate()};
// start a run: a stage, the endless road, or the one road everybody shares today
function begins(r){
  if(mode==='play')return;Snd.start();Snd.hush(false);Snd.tap();run=r||nextRun();const S=run.S;
  if(!S){save.runs++}if(run.k==='day'){const d=today();if(save.day.d!==d){const y=new Date();y.setDate(y.getDate()-1);const p=y.getFullYear()*1e4+(y.getMonth()+1)*100+y.getDate();save.day={d,best:0,hi:0,paid:0,run:save.day.d===p?save.day.run+1:1}}}
  run.mul0=Shop.mult(save);run.mul=run.mul0;run.x0=0;run.sx=0;run.w=run.k==='day'?new Date().getDate():0;run.past=0;run.hi=run.k==='day'?(save.day.hi||0):save.hi;if(!run.tries&&!run.at){run.got=0;run.won=[];run.sc=0;Shop.fresh(save)}keep();later.length=0;reset(TEST&&window.__seed?window.__seed:run.k==='day'?today():save.runs===1&&!S?7:(Math.random()*1e9)|0,S?S.w:0);G.c.r0=S?S.i+3:run.k==='day'?today()%50:save.runs%50;
  coach=new Coach(save.learn=save.learn||{},save.hurt=save.hurt||{});flock=[];for(let i=0;i<G.flock;i++)flock.push({x:G.x-3-i,y:G.y+2,vx:G.vx,vy:0,p:i*2,b:0});Gh.begin();Gh.whole=!run.at;if(run.at)Gh.a=null;mode='play';page('play');document.body.dataset.run=run.k;hud.m=hud.s=hud.pp=hud.f=hud.sc=hud.mu=-1;run.beat=0;$('toast').className='';P.sqv=6;sign('');tips.t=tips.k=null;$('thumb').className='';
  if(S){[...$('sq').children].forEach((e,i)=>e.className=rec().c>>i&1?'had':'');$('line').innerHTML=G.c.flags.map(f=>'<u data-x="'+f.x+'" style="left:'+(f.x/G.c.len*100).toFixed(1)+'%"'+(run.at&&f.x<=run.at.x+1?' class="on"':'')+'></u>').join('');if(run.tries){say(run.at?'Back to the flag':'Once more',1300,save.know.lose===1?'Each mistake costs one crane':run.tries===2?'An extra crane flies with you':'')}else if(S.i&&!save.know.rule){save.know.rule=1;say('Red spikes hurt you',2600,'Creatures never do')}else if(Gh.a&&(save.know.ghost||0)<4){save.know.ghost=(save.know.ghost||0)+1;say(S.name,2300,'Race your own best run')}else say(S.name,1700,save.st[S.i]?'':S.chase?'Stay ahead of the scissors':S.tip||(!save.know.roll&&S.i>4?'New: swipe down to roll like a hedgehog':''))}else if(run.k==='day')say("Today's run",1800);
}
const nextRun=()=>({k:'stage',S:LIST[Math.min(39,save.open)]});
// through the ribbon
function won(){
  const S=run.S,i=S.i,r=rec(),had=save.st[i];mode='won';wonT=0;G.release();$('tip').className=$('toast').className='';fingers.clear();
  const last=S.k===7;if(last){foe={t:0,x:-13,v:null};scissors.y=null;slowmo(.45,.4);Snd.brink()}else{slowmo(.22,.55);punch=1;cam.shake=.12;Snd.win();birdsUp(G.x+5,7)}for(let q=0;q<(last?4:1);q++)ring(G.x+.4,G.y+.9,2.4+q*1.5,[1,.90,.58],{m:.5+q*.14});conf(last?20:46,G.x+1,G.y+1.4,12,{vx:7,vy:6,m:1.7,s:.16});quake(G.x,.6);
  if(!last)for(const t of[.35,.7,1.05])later.push([t,()=>conf(18,G.x+2+Math.random()*3,G.y+4,7,{vy:4,m:1.6,s:.15})]);
  if(!last)Gh.gap(G.x,G.c.h(G.x)+3.2);let c=r.c;G.coins.forEach((v,k)=>{if(v)c|=1<<k});const best=!!had&&G.time<(r.t||1e9)-.05,n={w:1,c,q:r.q||(G.time<=S.par?1:0),t:Math.min(r.t||1e9,G.time)};const had0=PAPERS.map(hasPaper);save.st[i]=n;save.fail[i]=0;const step=save.open<=i;save.open=Math.max(save.open,i+1);const q0=PAPERS.findIndex((p,k)=>!p.pet&&!had0[k]&&hasPaper(p)),un=q0>0?PAPERS[q0].n:'';if(un&&save.pet==='fox')save.paper=q0;goal('win',1);if(best)goal('race',1);earn(had?15:50);if(n.c===7&&r.c!==7)earn(75);if(n.q&&!r.q)earn(50);keep();if((!had||best||!Gh.a)&&Gh.whole)Gh.keep(i);
  const pet=last&&PETS[S.w+1],fresh=pet&&!save.pets.includes(pet.k);if(last)later.push([COMES,()=>{visitor={t:0,ph:0,pet,y:G.c.h(G.x),pass:!fresh};Snd.call();if(fresh)say('The great '+pet.n.toLowerCase(),2300)}]);
  if(fresh){save.pets.push(pet.k);keep();
    // the giant you have chased across this whole world gallops up beside you, leaps, and folds down to your size: from now on you can be it
    later.push([COMES+VISIT,()=>{visitor=null;
    P.slow=1;G.gold=0;change('fox',pet.k);choose(pet.k);P.sqv+=10;burst={t:0,c:[1,.80,.44]};Snd.great('dragon');slowmo(.35,.8);cam.shake=.2;quake(G.x,.6);say('The '+pet.n.toLowerCase(),3000,pet.s);conf(40,G.x+1,G.y+1,12,{vx:5,vy:4,m:1.4,s:.17,c:[hex(pet.c[0]),hex(pet.c[1]),[1,.86,.45]]})}])}else if(!last)say(['Unfolded','Lovely','Well run','Neatly done'][i%4],1300);
  const up=LIST[Math.min(39,i+1)];want(up.w);
  const all=fresh&&i===39;if(all)later.push([COMES+VISIT+1.6,()=>{ // the end of the journey: everyone you met runs with you
    hug=9.1;say('Everyone is here',4200,'All forty stages, folded');herd=PETS.slice(1,5).reverse().map((pet,j)=>({pet,t:-.62*j,ph:j*.3,s:[1.12,1,1.06,.92][j],up:[1.5,.9,1.3,.1][j],z:[.16,.10,.05,0][j]}));[.1,.9,1.7].forEach(t=>later.push([t,()=>{Snd.call();quake(G.x,.5);cam.shake=.08}]))}]);
  if(last)hug=fresh?VISIT+4.85:6.5;later.push([all?COMES+VISIT+7.2:fresh?VISIT+4.05:last?3.1:1.25,()=>{if(mode!=='won')return;const go=x=>()=>{if(mode==='won')x()};endAt=performance.now();
    after={next:go(()=>S.k===7&&step||i===39?toMap(i<39&&step?S.w+1:0):begins({k:'stage',S:up})),again:go(()=>begins({k:'stage',S}))};
    J.result({S,won:1,pet:fresh?pet.n:'',time:G.time,best,un,got:run.got,goals:run.won,next:after.next,again:after.again,map:()=>toMap(),home:toTitle});page('res')}])}
let after=null,hug=0;
// ---- the paper ghost: your best run at this stage, or on today's road, running beside you
const GF=['fox','wings','fish','frog','ball','dragon','dart','elephant','hog'];
const Gh={a:null,rec:[],L:list(),pos:new Float32Array(NP),HZ:12,
  key:()=>run.S?run.S.i:run.k==='day'?'d':null,
  begin(){this.rec=[];this.a=null;this.on=false;this.rot=0;const k=this.key();if(k==null)return;try{const g=JSON.parse(localStorage.getItem(Saves.ghost()+k)||'null');if(g&&(k!=='d'||g.d===save.day.d)){this.a=g.a;this.pet=g.p;this.rgb=g.c.map(hex)}}catch(e){}},
  note(){if(G.done||G.over||this.key()==null)return;while(this.rec.length/3<=G.t*this.HZ&&this.rec.length<9e3)this.rec.push(Math.round(G.x*20),Math.round(G.y*20),Math.max(0,GF.indexOf(P.form)))},
  keep(k){try{localStorage.setItem(Saves.ghost()+k,JSON.stringify({p:save.pet,c:PAPERS[save.paper].c,d:save.day.d,a:this.rec}))}catch(e){}},
  // how far ahead of your best run you are when you pass a place, in seconds
  gap(x,y){const a=this.a;if(!a)return;for(let i=3;i<a.length;i+=3)if(a[i]/20>=x){const p=a[i-3]/20,q=a[i]/20,d=(i/3-1+(q>p?(x-p)/(q-p):0))/this.HZ-G.t;if(Math.abs(d)>.05)pop(Math.abs(d).toFixed(1)+(d>0?' s ahead':' s behind'),x+1,y,d>0?'ga':'gb');return}},
  draw(gx,gy,w){const a=this.a;if(!a||mode!=='play'||G.t<.4)return;const u=G.t*this.HZ,i=Math.floor(u),n=a.length/3;if(i+1>=n)return;let f=u-i,q=i*3,x=a[q]/20,y=a[q+1]/20,X1=a[q+3]/20,Y1=a[q+4]/20;if(Math.abs(X1-x)<6){x+=(X1-x)*f;y+=(Y1-y)*f}else{x+=f;if(f>.5){x=X1;y=Y1}}
    if(x<gx-2||x>gx+vw+2)return;const F=GF[a[q+2]],vy=(Y1-a[q+1]/20)*this.HZ,vx=Math.max(4,(X1-a[q]/20)*this.HZ),air=F!=='fox'||Math.abs(y-G.c.h(x))>.25;
    const B=own(F,this.pet),oy=B?B.h:.75*SK(F),L=this.L,p=this.pos;if(B){stance(B,{g:G.t*2.7,fr:clamp(5-vy*.25,2.3,7.7),air:air?1:0,tail:clamp(vy*.05,-.5,.5)},p);facets(B,p,oy,L)}else{pose(F,{t:time},p);sheet(F,p,SK(F),oy,L)}
    const r=F==='ball'||F==='hog'?-G.t*13:clamp(Math.atan2(vy,vx)*(air?.5:.92),-1,.8);this.rot+=(r-this.rot)*(F==='ball'||F==='hog'?1:.2);const ca=Math.cos(this.rot),sa=Math.sin(this.rot),near=clamp(Math.hypot(x-G.x,y-G.y)/2.2-.2,0,1),al=.16+.50*near,ox=x-gx,Y=y-gy+oy,X=L.x;
    // tracing paper: a cut white edge all round, and the light comes through it
    D.plain=true;for(let e=0;e<6;e++){const ex=ox+Math.cos(e*1.047)*.045,ey=Y+Math.sin(e*1.047)*.045;for(let i=0;i<L.n*9;i+=9)D.tri(ex+X[i]*ca-X[i+1]*sa,ey+X[i]*sa+X[i+1]*ca,ex+X[i+3]*ca-X[i+4]*sa,ey+X[i+3]*sa+X[i+4]*ca,ex+X[i+6]*ca-X[i+7]*sa,ey+X[i+6]*sa+X[i+7]*ca,1,.99,.96,.10*near)}
    for(let f=0;f<L.n;f++){const i=f*9,c=mix(mix(this.rgb[L.c[f]],lightNow(world).night?[.86,.88,1]:[1,1,1],.62),[1,1,1],(f%3)*.12);D.tri(ox+X[i]*ca-X[i+1]*sa,Y+X[i]*sa+X[i+1]*ca,ox+X[i+3]*ca-X[i+4]*sa,Y+X[i+3]*sa+X[i+4]*ca,ox+X[i+6]*ca-X[i+7]*sa,Y+X[i+6]*sa+X[i+7]*ca,...c,al)}D.flushT();D.plain=false}};
function lost(){
  const S=run.S,i=S.i,pct=Math.min(99,Math.max(1,Math.floor(G.x/G.c.len*100))),old=(save.far||{})[i]||0;save.fail[i]=(save.fail[i]||0)+1;save.far=save.far||{};save.far[i]=Math.max(old,pct);keep();
  const q=run,again=()=>{if(mode==='end'){q.tries=1;begins(q)}};after={next:again,again};
  J.result({S,pct,better:pct>old&&old>0,skip:save.open===i&&S.k<7?()=>{save.open=i+1;keep();begins({k:'stage',S:LIST[i+1]})}:null,again,map:()=>toMap(),home:toTitle,flags:G.c.flags.map(f=>f.x/G.c.len)});
  setTimeout(()=>{if(mode==='end')page('res')},TEST?0:420)}
function toShop(){later.length=0;mode='zoo';page('zoo');sign('');$('toast').className='';$('zoo').scrollTop=0;J.zoo()}
function toBook(){later.length=0;mode='book';page('book');sign('');$('toast').className='';$('book').scrollTop=0;Book.draw()}
function toMap(unfold){mode='map';page('map');sign('');Snd.hush(false);J.map(unfold)}
function finish(){
  mode='end';endT=proud=0;dance=false;P.form!=='ball'&&change('ball');P.sqv-=6;conf(14,G.x,G.y+.6,6);endAt=performance.now();Snd.end();slow=.25;slowT=.35;$('tip').className='';if(run.S){run.tries=(run.tries||0)+1;save.know.lose=(save.know.lose||0)+1;if(run.tries<4){save.fail[run.S.i]=(save.fail[run.S.i]||0)+1;keep();const q=run;later.push([.95,()=>{if(mode==='end'&&run===q)begins(q)}]);return}lost();return}
  const day=run.k==='day',B=day?save.day:save,old=B.best,m=Math.max(hud.m||0,Math.floor(G.x)),nb=m>old;B.best=Math.max(old,m);keep();if(day&&nb)Gh.keep('d');
  const sc=Math.floor((run.sc||0)/5)*5,hi=run.hi||0,top=sc>hi;if(top){if(day)save.day.hi=sc;save.hi=Math.max(save.hi,sc)}let gift=0;if(day&&!save.day.paid){save.day.paid=1;gift=Math.min(400,100+50*(save.day.run-1));earn(gift)}keep();
  $('rWhat').textContent=day?'Today, '+new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long'}):'Endless';
  $('rBest').textContent=top?(hi>0?'Your best yet, by '+J.num(sc-hi):'Your first score to beat'):hi-sc<=hi*.15?'Only '+J.num(hi-sc)+' short of your best':(day?'Best today ':'Best ')+J.num(hi);$('rBest').className=top?'top':'';
  $('rDay').innerHTML=[[J.num(m)+' m','run'],['×'+Shop.mult(save),'multiplier'],['+'+J.num(run.got||0)+J.SP,gift?gift+' of it a gift':'earned']].map(q=>'<div><b>'+q[0]+'</b>'+q[1]+'</div>').join('');J.goals($('rGoals'));J.near($('rNext'));
  $('rDist').style.zoom=sc>=1e7?.72:sc>=1e6?.84:1;{const t0=performance.now(),step=n=>{const u=clamp((n-t0-350)/900,0,1);$('rDist').textContent=J.num(sc*(1-Math.pow(1-u,3)));if(mode!=='end')return;if(u<1)requestAnimationFrame(step);else if(top&&hi>0){dance=true;proud=proud||.01;$('rose').className='on';Snd.best();conf(60,G.x,G.y+3,13,{m:2.4,s:.17})}};$('rose').className='';step(t0)}
  setTimeout(()=>{if(mode==='end')page('end')},TEST?0:520)}
// ---- home. The animal you play stands there. Swipe, or press an arrow, and he folds himself into the next one
function home(){
  const S=nextRun().S,n=Shop.next(save),can=n&&save.bank>=n.p;document.body.classList.toggle('first',!save.open&&save.runs<1&&!save.know.lose);
  $('tTo').textContent=save.open>39?'Every stage won':S.code+' '+S.name;$('tDate').textContent=new Date().getDate();$('tDay').textContent=save.day.d===today()&&save.day.hi?J.num(save.day.hi):'A gift';$('tBest').textContent=save.hi?J.num(save.hi):'New';$('tBank').innerHTML=J.num(save.bank)+J.SP;
  $('tZoo').className=can?'can':'';$('tShop').textContent=!n?'All folded':can?'Ready':J.num(n.p-save.bank)+' to go';$('tStars').textContent=J.total()+' of 120';who();Book.tag()}
function who(){const p=PETS.find(p=>p.k===G.pet),has=save.pets.includes(p.k);$('wName').textContent=p.n;$('wSay').textContent=has?p.s:'Win '+(p.w+1)+'-8 to fold the '+p.n.toLowerCase();document.querySelector('.who').className='who'+(has?'':' lock')}
function turnTo(d){
  const i=PETS.findIndex(p=>p.k===G.pet),k=PETS[(i+d+PETS.length)%PETS.length].k;P.slow=1;change('fox',k);if(save.pets.includes(k))choose(k);P.sqv+=5;Snd.fold(.3);conf(12,G.x,G.y+1.3,6,{vx:-d*3,vy:3,m:1,s:.10});
  who();const e=document.querySelector('.who');void e.offsetWidth;e.classList.add('turn')}
function toTitle(){const same=run.k==='title';Snd.hush(false);later.length=0;sign('');mode='title';run={k:'title'};reset(1,nextRun().S.w);calm();if(same)turn=null;$('title').style.setProperty('--late',turn?'.42s':'.15s');home();page('title')}
// nothing you have bought or won is at work while he waits
function calm(){visitor=foe=adrift=null;herd=[];G.pow=null;G.gold=0;G.gear=0;G.form='fox'}
function pause(p){if(mode!=='play'&&mode!=='pause')return;mode=p?'pause':'play';if(p){keep();J.goals($('pGoals'));$('stopC').textContent=run.S?run.S.code:'Paused';$('stopH').textContent=run.S?run.S.name:run.k==='day'?"Today's run":'Endless';$('redo').hidden=!run.S}page(mode);Snd.hush(p);G.release();last=0;if(!p){slow=.12;slowT=1.1}}

let touch=null;const inBtn=e=>e.target.closest&&e.target.closest('button');
const pages=e=>mode==='map'||mode==='zoo'||mode==='book';addEventListener('pointerdown',e=>{if(inBtn(e)||pages(e))return;e.preventDefault();if(mode==='play'){if(G.held)G.release();G.press();fingers.add(e.pointerId);trace.set(e.pointerId,[[e.timeStamp,e.clientX,e.clientY]]);Snd.start()}else if(mode==='title'){touch=[e.clientX,e.clientY]}else if((mode==='end'||mode==='won')&&document.body.dataset.mode==='res'){if(performance.now()-endAt>750&&!e.target.closest('.leaf'))after.next()}else if(mode==='end'&&performance.now()-endAt>650&&!e.target.closest('.leaf'))begins(run);else if(mode==='pause')pause(false)},{passive:false});
const fingers=new Set(),letGo=e=>{if(mode==='title'&&touch){const x=e.clientX-touch[0];touch=null;Snd.start();if(e.type==='pointerup'){if(Math.abs(x)<18){if(!e.target.closest('.leaf'))begins()}else if(!document.body.classList.contains('first'))turnTo(x<0?1:-1)}return}if(e.type==='pointerup')feel(e);fingers.delete(e.pointerId);if(!fingers.size)G.release();if(mode!=='title')Snd.start()};
// the one swipe, down to dive: how far the thumb has gone in the last tenth of a second. A press still answers at once
const trace=new Map();let swiped=0;
function feel(e){if(mode!=='play'||!fingers.has(e.pointerId))return;const n=e.timeStamp,q=trace.get(e.pointerId)||[];q.push([n,e.clientX,e.clientY]);while(q.length>2&&n-q[1][0]>150)q.shift();trace.set(e.pointerId,q);if(n-swiped<200)return;
  const ax=Math.abs(e.clientX-q[0][1]),dy=e.clientY-q[0][2];if(dy<28||dy<1.3*ax)return;swiped=n;trace.set(e.pointerId,[[n,e.clientX,e.clientY]]);G.slam()}
addEventListener('pointermove',feel);
addEventListener('pointerup',letGo);addEventListener('pointercancel',letGo);addEventListener('touchend',()=>{if(mode==='play')Snd.start()});
// an iPhone lays its magnifying glass over the page when a thumb rests on it. Refuse it at the start and at the end of every touch,
// on the picture itself and before anybody else hears of it
const types=e=>e&&/^(INPUT|TEXTAREA)$/.test(e.tagName),hush=(e,t)=>{if(!types(e.target)&&!inBtn(e)&&!(pages(e)&&t[0]==='t'))e.preventDefault()};for(const t of['touchstart','touchmove','touchend','gesturestart','contextmenu','dblclick','selectstart'])document.addEventListener(t,e=>hush(e,t),{passive:false,capture:true});
for(const t of['touchstart','touchend'])cv.addEventListener(t,e=>e.preventDefault(),{passive:false});document.addEventListener('selectionchange',()=>{if(types(document.activeElement))return;const s=getSelection();if(s&&s.rangeCount)s.removeAllRanges()});
addEventListener('keydown',e=>{if(mode==='play'&&!e.repeat&&e.code==='ArrowDown'){e.preventDefault();G.slam();return}if(e.code==='Space'||e.code==='ArrowUp'||e.code==='Enter'){if(document.activeElement&&document.activeElement.tagName==='BUTTON'&&e.code!=='ArrowUp')return;e.preventDefault();if(e.repeat)return;if(mode==='play')G.press();else if(mode==='pause')pause(false);else if(mode==='title')begins();else if(performance.now()-endAt>900){if(document.body.dataset.mode==='res')after.next();else if(mode==='end')begins(run)}}if(mode==='title'&&(e.code==='ArrowLeft'||e.code==='ArrowRight'))turnTo(e.code==='ArrowRight'?1:-1);if(e.code==='Escape'||e.code==='KeyP')pause(mode==='play')});
addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='ArrowUp'||e.code==='Enter')G.release()});
const on=(i,f)=>$(i).onclick=e=>{Snd.start();Snd.tap();f(e)};
on('pause',()=>pause(true));on('go',()=>pause(false));on('again',()=>{if(mode==='end')begins(run)});on('redo',()=>{Snd.hush(false);mode='end';begins({k:run.k,S:run.S})});
for(const i of['home','eHome','mHome','zHome','bHome'])on(i,toTitle);on('tBook',toBook);for(const i of['pMap','tMap'])on(i,()=>toMap());on('mPlay',()=>begins());
on('tPlay',()=>begins());on('wPrev',()=>turnTo(-1));on('wNext',()=>turnTo(1));on('tEnd',()=>begins({k:'endless'}));on('tToday',()=>begins({k:'day'}));for(const i of['tZoo','eShop','tBank'])on(i,toShop);
const muteB=()=>{for(const b of document.querySelectorAll('.snd')){b.classList.toggle('off',!!save.mute);b.setAttribute('aria-pressed',!save.mute)}$('pSnd').textContent=save.mute?'Sound off':'Sound on';Snd.mute(save.mute)};for(const b of document.querySelectorAll('.snd'))b.onclick=()=>{save.mute=!save.mute;keep();muteB()};muteB();
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode==='play')pause(true);else Snd.hush(true)}else if(mode!=='pause')Snd.hush(false)});
addEventListener('resize',()=>{size();room()});
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();keep();if(document.hidden){document.addEventListener('visibilitychange',()=>location.reload(),{once:true});return}$('sorry').hidden=false;$('sorry').textContent='The picture was lost. Tap to start again.';addEventListener('pointerdown',()=>location.reload(),{once:true})});

// stars used not to be kept: what you had already won on the journey is paid in, once
if(save.bank==null){Shop.ready(save);save.bank=J.total()*15;keep()}else Shop.ready(save);
// ------------------------------------------------------------ go
let last=0,slowF=0,pace=1/60,owed=0;
// a phone gives the time in whole thousandths, a little early or late. Even steps are what the eye wants, so go by the
// average and pay back the difference a little at a time
function even(raw){if(raw>pace*1.6||raw<pace*.5){if(raw<.034)pace+=(raw-pace)*.25;owed=0;return raw}pace+=(raw-pace)*.05;owed+=raw;const d=pace+(owed-pace)*.12;owed-=d;return d}
// if the phone cannot keep up, draw slightly fewer dots, never fewer frames. A phone saving its battery shows 30 pictures a
// second whatever we do: when fewer dots have not helped, go back to the sharp picture and leave it
let usual=1/60,before=0,capped=false;
function sharp(raw){usual+=(raw-usual)*.04;if(raw>.0235)slowF++;else slowF=Math.max(0,slowF-.35);
  if(slowF<=40||capped)return;slowF=0;before=before||usual;
  if(quality>.62)quality*=.86;else if(usual>before*.93){quality=1;capped=true}else return;
  size()}
function tick(now){
  requestAnimationFrame(tick);if(mode==='map'||mode==='zoo'||mode==='book'){last=0;return}
  const raw=last?Math.min(.05,Math.max(.001,(now-last)/1000)):1/60,dt=even(raw);last=now;
  if(!burst&&!turn&&!baking)sharp(raw);
  if(mode==='pause')still(dt);else update(dt);render();hud();
}
size();run={k:'title'};update(0);reset(1,nextRun().S.w);calm();home();page('title');lift=0;arrive();update(1/60);document.body.dataset.run='';
if(TEST){window.__F={say,goal,hud,tick,get quality(){return quality},get coach(){return coach},step(dt){if(mode==='pause')still(dt);else update(dt);render();hud()},upd(dt){update(dt)},rend(){render();hud()},get G(){return G},begins,P,J,toMap,toTitle,toShop,toBook,turnTo,LIST,Gh,get run(){return run},get mode(){return mode},cam,get turn(){return turn},setWorld(i){want(i);bakeStep(true);world=i},get world(){return world},save,finish,pause}}
else{requestAnimationFrame(tick)}
window.claude?.hot?.snapshot?.(()=>({}));
document.body.dataset.ready='1';
// a game that was lost and lay in the second drawer, or one that came along in the address, is put in its place and opened
Saves.mend().then(x=>window.FoldBook.arrive().then(y=>x||y)).then(x=>{if(x)location.reload()});
if(window.APP){const A=window.APP;document.body.dataset.app=A.installed?'icon':'tab';A.idle=back=>mode==='title'&&!turn||back&&(mode==='map'||mode==='zoo'||mode==='book');A.busy=()=>mode==='play'||mode==='won';A.start()}
})();
