// The pages between runs: the folding map, the animals and papers you have won, and the end of a stage.
(function(root){
'use strict';
const {LIST,PER,NAMES}=root.FoldStages,{PETS,svg}=root.FoldPets,{W}=root.FoldWorlds;
const AT=root.AT||(p=>p),$=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
// where the eight stops of a world lie on its picture. Every other world is the mirror image
const NODES=[[.27,.245],[.60,.315],[.80,.405],[.52,.490],[.21,.560],[.44,.655],[.77,.735],[.50,.850]],STRIPS=5;
const star=(on,s)=>`<svg class="st${on?' on':''}" viewBox="-12 -12 24 24" width="${s}" height="${s}" aria-hidden="true">`+[0,1,2,3,4].map(i=>{const p=(a,r)=>{const t=a*Math.PI/5-Math.PI/2;return(Math.cos(t)*r).toFixed(1)+' '+(Math.sin(t)*r).toFixed(1)},k=i*2;return`<path class="a" d="M0 0L${p(k-1,4.9)}L${p(k,11)}z"/><path class="b" d="M0 0L${p(k,11)}L${p(k+1,4.9)}z"/>`}).join('')+'</svg>';
const SP='<svg class="sp" viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0-11L3.2-3.6 11-3 5 2.2 7 10 0 5.8-7 10-5 2.2-11-3-3.2-3.6z" fill="#f0a92e"/><path d="M0-11L3.2-3.6 11-3 0 0zM5 2.2L7 10 0 5.8 0 0zM-7 10L-5 2.2-11-3 0 0z" fill="#ffd469"/></svg>';
root.FoldJourney=api=>{
  const {save,Snd}=api,rec=i=>save.st[i]||{w:0,c:0,q:0},bits=n=>(n&1)+(n>>1&1)+(n>>2&1),stars=i=>{const r=rec(i);return(r.w?1:0)+(r.c===7?1:0)+(r.q?1:0)},total=()=>LIST.reduce((s,S)=>s+stars(S.i),0),open=w=>save.open>=w*PER;
  const petCols=()=>api.paper().c;
  // fetch the pictures of the worlds you can open before you ask for the map
  setTimeout(()=>{for(let w=0;w<5&&w<=(save.open/PER|0)+1;w++)new Image().src=AT('map/'+w+'.webp')},1200);
  // ---- a world's picture, in strips joined by creases, so that it can fold up like a real map
  function pleat(p,f){const H=p.h,h=H/STRIPS,c=Math.cos(f),s=Math.sin(f);p.box.style.height=H*c+'px';p.S.forEach((e,n)=>{const k=n&1?-1:1;e.style.transform=`translateY(${((n+.5)*h*c-h/2-0)}px) rotateX(${k*f}rad)`;e.firstChild.style.opacity=(n&1?.62:.12)*Math.min(1,s*1.5)});}
  let panels=[];
  function build(unfold){
    const m=$('mapIn');m.textContent='';panels=[];const width=Math.min(innerWidth,470);
    for(let w=0;w<5;w++){
      if(!open(w)){const b=el('div','shut');b.style.setProperty('--m','url('+AT('map/'+w+'.webp')+')');for(const y of[.27,.43,.60]){const i=el('i');i.style.setProperty('--y',-y*width*1180/960+'px');b.append(i)}const t=el('span',null,NAMES[w]);b.append(t);m.append(b);if(w===(save.open/PER|0)+1){t.append(el('small',null,'Win '+w+'-8 to unfold it'))}continue}
      const box=el('section','panel'+(W[w].night?' night':'')),p={w,box,h:width*1180/960,S:[]};box.style.width=width+'px';
      for(let n=0;n<STRIPS;n++){const s=el('div','strip'),h=p.h/STRIPS;s.style.cssText=`height:${h+.6}px;background-image:url(${AT('map/'+w+'.webp')});background-size:${width}px ${p.h}px;background-position:0 ${-n*h}px`;s.append(el('i'));box.append(s);p.S.push(s)}
      const top=el('div','deck'),h2=el('h2',null,NAMES[w]);const got=LIST.slice(w*PER,w*PER+PER).reduce((s,S)=>s+stars(S.i),0);h2.append(el('small',null,got===24?'Every star won':got+' of 24 stars'));if(got===24)box.classList.add('full');if((w&1)!==(save.open===w*PER?1:0))h2.className='r';top.append(h2);
      for(let k=0;k<PER;k++){const S=LIST[w*PER+k],q=NODES[k],i=S.i,b=el('button','node'+(i<save.open?' done':i===save.open?' now':' no')+(k===7?' last':''));b.style.left=(w&1?1-q[0]:q[0])*100+'%';b.style.top=q[1]*100+'%';b.append(el('b',null,k+1));
        if(i<=save.open){b.setAttribute('aria-label',S.code+' '+S.name+', '+stars(i)+' of 3 stars');const r=rec(i),z=el('span','ss');z.innerHTML=star(r.w,15)+star(r.c===7,15)+star(r.q,15);if(i<save.open)b.append(z);b.onclick=()=>api.play(S)}else{b.disabled=true;b.setAttribute('aria-label',S.code+' '+S.name+', not open yet')}
        if(i===save.open){const a=el('span','me');a.innerHTML=svg(save.pet,88,petCols());b.append(a)}
        top.append(b);
        if(k===7){const P=PETS[w+1],won=save.pets.includes(P.k),a=el('span','prize'+(won?' won':''));a.style.left=(w&1?.18:.82)*100+'%';a.innerHTML=svg(P.k,96);a.append(el('small',null,won?P.n:'Win the '+P.n.toLowerCase()));top.append(a)}}
      box.append(top);p.top=top;m.append(box);panels.push(p);pleat(p,0)}
    $('mTot').innerHTML=total()+' of 120'+SP;{const S=LIST[Math.min(39,save.open)],b=$('mPlay');b.textContent='';b.append(el('b',null,'Play'),el('small',null,S.code+' '+S.name))}
  }
  let raf=0;
  function map(unfold){
    build(unfold);const S=$('map'),now=panels.length-1,t=performance.now(),at=()=>{const k=Math.min(save.open,39)%PER,p=panels[now];let y=p.box.offsetTop+p.h*NODES[k][1]-innerHeight*.52;const l=p.box.offsetTop+p.h*.024-y,c=parseFloat(getComputedStyle($('mTot')).top)+$('mTot').offsetHeight+10||66;if(l>-80&&l<c)y+=l-c;S.scrollTop=y}; // the name of the world never lies half under the count of stars
    const D=unfold?1900:560;cancelAnimationFrame(raf);if(matchMedia('(prefers-reduced-motion:reduce)').matches||root.__FOLD_STILL){at();return}
    for(const p of panels)p.top.classList.add('off');if(unfold){Snd.great('elephant')}else Snd.fold(.2);let done=0;
    const step=n=>{const u=Math.min(1,(n-t)/D);for(const p of panels){const d=unfold?(p.w===now?1:0):1;if(!d){p.top.classList.remove('off');continue}const e=unfold?(u<.12?0:(u-.12)/.88):u,q=unfold?e*e*(3-2*e):1-Math.pow(1-e,3),f=(unfold?1.55:.95)*(1-q);pleat(p,Math.max(0,f))}
      if(unfold){const p=panels[now],end=p.box.offsetTop-innerHeight*.10;S.scrollTop+=(end-S.scrollTop)*.12}else at();
      if(u<1)raf=requestAnimationFrame(step);else if(!done){done=1;for(const p of panels){pleat(p,0);p.top.classList.remove('off')}}};step(t)}
  // ---- the workshop: what your stars buy lies on the cutting mat, bigger with every level. Below it the papers and the goals
  const SH=root.FoldShop,num=n=>Math.floor(n).toLocaleString('en-GB'),ART=k=>'<img src="'+AT('ui/'+k+'.webp')+'" alt="" width="300" height="300">';
  const bar=f=>{const b=el('i','bar'),q=el('b');q.style.width=clamp01(f)*100+'%';b.append(q);return b},clamp01=v=>Math.max(0,Math.min(1,v));
  function goals(e){e.textContent='';for(const g of save.gs){const d=el('p',g.done?'done':''),w=el('em');w.innerHTML='+'+g.r+SP;d.append(el('span',null,SH.words(g)),w,bar(g.h/g.n),el('small',null,g.done?'Done':num(g.h)+' / '+num(g.n)));e.append(d)}}
  // the nearest thing you could have: how far off it is, or that it is yours to take
  function near(e){const n=SH.next(save);e.textContent='';if(!n)return;const has=save.bank>=n.p,d=el('button',has?'can':''),t=el('span'),q=el('small');d.innerHTML=ART(n.u.k);q.innerHTML=has?'Ready to fold in the workshop':num(n.p-save.bank)+SP+' to go';t.append(el('b',null,n.u.n),q);if(!has)t.append(bar(save.bank/n.p));d.append(t);d.onclick=()=>{Snd.start();Snd.tap();api.shop()};e.append(d)}
  const LEAN=[-7,5,-4,6,-8,4],BITS=['#ef7a43','#fff5e6','#f6c04a','#9ccdb9','#e0473f'];
  function ups(){
    $('zBank').innerHTML=num(save.bank)+SP;$('zMul').textContent='Every three multiply your Endless score for good. Now ×'+SH.mult(save)+'.';goals($('zGoals'));const g=$('zUps');g.textContent='';
    SH.UPS.forEach((u,n)=>{const l=save.lv[u.k]||0,m=SH.top(u),full=l>=m,p=full?0:SH.price(u,l),b=el('button','ug'+(full?' full':save.bank>=p?' can':''));b.innerHTML=ART(u.k);b.style.setProperty('--r',LEAN[n]+'deg');b.style.setProperty('--k',(.86+.22*l/m).toFixed(3));
      const k=el('i','pips');for(let i=0;i<m;i++)k.append(el('u',i<l?'on':''));const c=el('em');c.innerHTML=full?'Finished':num(p)+SP;b.append(el('b',null,u.n),el('small',null,u.s[l?1:0]),k,c);b.setAttribute('aria-label',u.n+', level '+l+' of '+m+(full?'':', '+p+' stars'));
      b.onclick=()=>{Snd.start();if(SH.buy(save,u.k)){api.keep();Snd.buy();ups();const q=g.children[n];q.classList.add('got');for(let i=0;i<18;i++){const s=el('i','bit1'),a=Math.random()*6.283,d=60+Math.random()*90;s.style.cssText=`background:${BITS[i%5]};--x:${Math.cos(a)*d|0}px;--y:${Math.sin(a)*d+30|0}px;--w:${Math.random()*900-450|0}deg`;q.append(s);setTimeout(()=>s.remove(),950)}}else{Snd.tap();b.classList.remove('nope');void b.offsetWidth;b.classList.add('nope')}};g.append(b)})}
  function zoo(){
    ups();$('zPet').innerHTML=svg(save.pet,150,petCols());
    const e=$('zPapers');e.textContent='';api.papers.forEach((p,i)=>{const o=api.has(p),b=el('button','sw'+(i===save.paper?' on':'')+(o?'':' no'));['a','b','c'].forEach((k,j)=>b.style.setProperty('--'+k,p.c[j]));b.setAttribute('aria-label',p.n+' paper'+(o?'':', not won yet'));b.onclick=()=>{if(!o){$('zName').textContent=p.pet?p.n+' paper comes with the '+p.pet+'.':p.n+' paper comes at '+p.at+' journey stars. You have '+total()+'.';return}save.paper=i;api.keep();Snd.start();Snd.fold(.2);zoo()};if(!o){const m=el('em',null,p.pet?'':p.at);if(p.pet)m.innerHTML=svg(p.pet.toLowerCase(),27);b.append(m)}e.append(b)});
    $('zName').textContent=api.paper().n+' paper. New ones come with journey stars: you have '+total()+' of 120.'}
  // ---- the end of a stage
  let timers=[];const wait=(f,t)=>timers.push(setTimeout(f,t)),go=(t,f)=>{const b=el('button','rib');b.append(el('b',null,t));b.onclick=f;return b},bit=(k,t,f)=>{const b=el('button','bit i-'+k,t);b.onclick=()=>{Snd.tap();f()};return b};
  function result(o){ // {S, won, pct, coins, time, first, un}
    timers.forEach(clearTimeout);timers=[];const c=$('resIn'),h=$('resTop'),S=o.S,last=S.i===39,B=el('div','bits');c.textContent=h.textContent='';$('res').className='page '+(o.won?'won':'lost');
    if(o.won){
      h.append(el('small',null,S.code),el('b',null,S.name));
      // three star shaped holes in the paper. The big one in the middle is the gold squares: the one that takes some finding
      const r=rec(S.i),z=el('div','three'),sq=el('span','sq');for(let i=0;i<3;i++)sq.append(el('i',r.c>>i&1?'on':''));
      const on=[1,r.c===7,r.q],E=[['Finished',o.best?'Fastest yet':''],['Gold squares',sq],[o.time<=S.par?'In time':'Too slow',o.time.toFixed(1)+' of '+S.par+' s']].map(([a,b],i)=>{const d=el('div',on[i]?'':'no'),q=el('span');q.append(b);d.append(el('u'),el('b',null,a),q);z.append(d);return d.firstChild});c.append(z);
      let n=0;[0,2,1].forEach((k,j)=>{if(on[k]){const m=n++;wait(()=>{E[k].classList.add('on');wait(()=>Snd.lit(m),290)},380+j*340)}});
      const g=el('div','gain'),txt=[o.pet&&'The '+o.pet.toLowerCase()+' is yours to play.',o.un&&'New paper: '+o.un+'.',...(o.goals||[]).map(w=>'Goal: '+w)].filter(Boolean).slice(0,2);if(o.got){const b=el('b');b.innerHTML='+'+num(o.got)+SP;g.append(b)}if(txt.length){const l=el('span');for(const t of txt)l.append(el('i',null,t));g.append(l)}if(g.children.length)c.append(g);
      const nx=el('div','nx');near(nx);c.append(nx);
      const w=(S.i+1)%PER===0;c.append(go(last?'See the whole map':w?'Unfold '+NAMES[S.w+1]:'Next stage',()=>o.next(w)));
      B.append(bit('again','Play again',o.again),bit('map','Map',o.map))
    }else{
      const big=el('b','n',o.pct);big.append(el('i',null,'%'));h.append(el('small',null,S.code+' '+S.name),big,el('p',null,o.pct>=90?'So close':o.better?'Your furthest yet':'of the way there'));
      // the road you ran, with him on it as far as he got
      const way=el('div','way'),f=el('b'),me=el('span');me.innerHTML=svg(save.pet,76,petCols());way.append(el('i'),f,el('em'));for(const x of o.flags||[]){const u=el('u',x*100<=o.pct?'on':'');u.style.left=x*100+'%';way.append(u)}way.append(me);c.append(way);wait(()=>{f.style.width=o.pct+'%';me.style.left=o.pct*.94+'%'},60);
      c.append(go('Try again',o.again));if(o.skip)B.append(bit('skip','Skip it',o.skip));B.append(bit('map','Map',o.map))}
    B.append(bit('home','Home',o.home));c.append(B)}
  return{goals,near,num,SP,map,zoo,result,total}};
})(window);
