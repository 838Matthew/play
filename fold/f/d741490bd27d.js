// FOLD: the rules of the game. No drawing in here, so robots can play it too.
// One rule for the thumb: press to rise, let go to fall.
(function(root){
'use strict';
const WORLD_LEN=520, WORLDS=5;
function rng(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const clamp=(x,a,b)=>x<a?a:x>b?b:x;

// the endless road starts at the pace of the first stages and never stops getting faster
const roadSpeed=x=>12.5+4.5*clamp(x/1500,0,1)+4*clamp((x-1500)/2500,0,1)+3*clamp((x-4000)/6000,0,1);
// ---- the giants. A canyon with an animal as big as a hill standing in it: you run up on to its back, along its neck, and
// it throws you into the sky. For each world's animal: the line you run along (measured on the animal itself, tail to nose),
// where its neck begins, where it throws you, and how far it bows. ZS is how big it is
const ZS=7,TOSS=24,THROWN=1.45,GIANT=[
 {k:'hare',p:[-1.0,1.94,-.78,2.12,-.5,2.22,-.2,2.22,.25,2.07,.6,2.0,1.0,1.97,1.3,2.03,1.6,2.1,1.9,1.88,2.15,1.6],n:[.95,1.6],t:1.5,bow:.20},
 {k:'otter',p:[-2.55,.70,-2.0,.93,-1.5,1.47,-1.0,1.64,-.5,1.67,.2,1.655,1.0,1.63,1.4,1.66,1.65,1.6,2.05,1.27],n:[.95,1.2],t:1.5,bow:.16},
 {k:'stag',p:[-1.2,2.03,-.7,2.27,-.2,2.11,.3,2.15,.65,2.25,1.0,2.66,1.3,2.86,1.65,2.72,2.05,2.42],n:[.60,1.9],t:1.3,bow:.42},
 {k:'wolf',p:[-2.5,1.33,-2.0,1.35,-1.1,1.95,-.6,2.08,-.1,2.02,.5,2.05,.9,2.02,1.1,2.2,1.3,2.35,1.6,2.35,1.8,2.1,2.2,2.0],n:[.85,1.6],t:1.5,bow:.26},
 {k:'unicorn',p:[-1.3,2.08,-.75,2.29,-.1,2.17,.5,2.33,.9,2.62,1.3,2.94,1.6,2.9,1.9,2.6,2.2,2.32],n:[.45,1.9],t:1.42,bow:.42}];
const sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// how much of the bow a point of the animal takes: none of the body, all of the head, and whatever grows on it
const bowed=(z,x,y)=>y>z.n[1]+.95?1:sm(z.n[0]-.1,z.n[0]+.45,x)*sm(z.n[1]-1,z.n[1]-.35,y);
const nod=(z,th,x,y,o)=>{const a=th*bowed(z,x,y),c=Math.cos(a),s=Math.sin(a),u=x-z.n[0],v=y-z.n[1];o[0]=z.n[0]+u*c-v*s;o[1]=z.n[1]+u*s+v*c;return o};
const Q0=[0,0],Q1=[0,0];
// ---------------------------------------------------------------- the course
const HANG=2.9; // how high above the road the hanging spikes stop
class Course{
  constructor(seed,short,stage){
    this.r=rng(seed);this.short=short;this.stage=stage;
    this.nodes=[{x:-80,y:0},{x:-60,y:.8},{x:-40,y:-.4},{x:-20,y:.5},{x:0,y:0}];
    this.gaps=[];this.lakes=[];this.things=[];this.stars=[];this.kicks=[];this.winds=[];this.lips=[];this.ledges=[];this.cues=[];this.flags=[];this.D=0;this.v=12.5;
    this.x=0;this.y=0;this.n=0;this.world=0;this.last='';this.ni=0;
    if(stage)this.lay(stage);
  }
  node(dx,y){this.x+=dx;this.y=y;this.nodes.push({x:this.x,y:y})}
  // height of the ground (also under water and across gaps)
  h(x){
    const n=this.nodes;let i=this.ni;
    if(i>=n.length-1||n[i].x>x)i=0;
    if(i===0&&x>n[0].x){let lo=0,hi=n.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(n[m].x<=x)lo=m;else hi=m}i=lo}
    while(i<n.length-2&&n[i+1].x<=x)i++;
    this.ni=i;
    const a=n[i],b=n[i+1],t=clamp((x-a.x)/(b.x-a.x),0,1);
    if(b.lip){return a.y+(b.y-a.y)*t*t*(1.55-.55*t)}       // a ramp that ends steep
    return a.y+(b.y-a.y)*(.5-.5*Math.cos(Math.PI*t));
  }
  slope(x){return(this.h(x+.06)-this.h(x-.06))/.12}
  gapAt(x){for(const g of this.gaps)if(x>g.a&&x<g.b)return g;return null}
  lakeAt(x){for(const l of this.lakes)if(x>l.a&&x<l.b)return l;return null}
  star(x,y){this.stars.push({x,y,id:this.sid=(this.sid||0)+1})}
  arc(x0,x1,y0,top,n){for(let i=0;i<n;i++){const t=n>1?i/(n-1):.5;this.star(x0+(x1-x0)*t,y0+top*4*t*(1-t))}}
  row(x0,x1,n,up){for(let i=0;i<n;i++){const x=x0+(x1-x0)*i/(n-1);this.star(x,this.h(x)+(up||.9))}}
  spike(x,k){this.things.push({t:'spike',x,k:k||0,id:this.sid=(this.sid||0)+1})}

  // ---- a stage is a row of beats, placed by hand and always the same. A beat is one thing to do, and it is measured in
  // seconds at the speed of the stage, so the rhythm is the same on every one. The stars draw the path to take.
  coin(x,y){if(this.want){this.want=0;this.things.push({t:'coin',x,y,i:this.coins=(this.coins==null?0:this.coins+1),id:this.id()})}}
  id(){return this.sid=(this.sid||0)+1}
  lay(S){
    this.world=S.w;this.D=S.D;this.v=S.v;this.node(13,0);this.row(5,12,4);
    const n=S.plan.length,m=Math.max(1,Math.round(n/4)-1);S.plan.forEach((q,i)=>{for(let k=1;k<=m;k++)if(i===Math.round(k*n/(m+1)))this.flag();this.want=q.coin;this.beat(q.k,q.v)});
    this.flat(.5);this.len=this.x;this.node(40,this.y);this.things.push({t:'goal',x:this.len,id:this.id()});this.done=1}
  // a little flag: lose your last crane and you come back to the last one you passed, with all your cranes
  flag(){this.node(.25*this.v,this.y);const o={t:'flag',x:this.x,id:this.id()};this.things.push(o);this.flags.push(o);this.node(.45*this.v,this.y)}
  // level ground for so many seconds, with only a breath of a rise in it
  flat(t){this.node(t*this.v,clamp(this.y+(this.r()-.5)*.7,-1.6,2.2))}
  // the faster you go the further a jump carries you, so an endless run lays its spikes wider: always about as long in seconds
  more(t){return this.stage?1:Math.max(1,Math.round((this.v-10.5)*t/.9+1-.3))}
  // the longer an endless run, the less room to breathe
  rest(){const E=this.stage?0:clamp((this.x-900)/4200,0,1);this.flat(.7-.2*this.D-.32*E)}
  beat(k,q){const n=+q||0;
    if(k==='A')this.arch(n||1);else if(k==='B')this.briars(n||1);else if(k==='W')this.wide();else if(k==='T')this.tall();else if(k==='G')this.gap(n||1);
    else if(k==='S'||k==='M'||k==='F')this.steps(n||3,k);else if(k==='H')this.high();else if(k==='U')this.bugs(n||3);else if(k==='V')this.valley();
    else if(k==='C'){this.canyon(this.v*(1.75+.3*this.D));}else if(k==='D')this.leapOff();else if(k==='L')this.lake(n||42,false);else if(k==='P')this.lake(n||42,true);
    else if(k==='O')this.loop();else if(k==='K')this.bridge();else if(k==='X'){this.bag2=[q];this.gift();for(let i=0;i<5;i++)this.node(24,(i&1?-1:1)*1.4);this.y=0}
    else if(k==='Y')this.flight(q);else if(k==='Z')this.giant();else if(k==='N')this.lamps(n||7);else if(k==='R')this.rails();else if(k==='I')this.snow();else if(k==='Q')this.curtains(n||1);
    this.rest()}
  // the stars that show a jump: tap, hold, or twice. x is what you are jumping over
  cue(kind,x,to,o){this.cues.push(Object.assign({k:kind,x,to},o||{}))}
  path(x,kind,y){const v=this.v;this.cue(kind,x-(kind==='tap'?.31:kind==='hold'?.5:.66)*v,x+(kind==='hold'?.15:0)*v);const T=kind==='tap'?.62:kind==='hold'?1.08:1.1,H=kind==='tap'?1.8:kind==='hold'?3.0:4.7,n=kind==='tap'?4:7;for(let i=0;i<n;i++){const u=(i+.5)/n;this.star(x+(u-.5)*T*v,y+1+H*4*u*(1-u)*.95)}}
  arch(n){const v=this.v;this.flat(.35);const x=this.x+.35*v;(this.arches=this.arches||[]).push({x:x-.35*v,v:n});this.path(x,['','tap','hold','twice'][n],this.y);this.coin(x,this.y+4.7);this.node(.8*v,this.y)}
  briars(n){const v=this.v,g=1.0-.18*this.D-(this.stage?0:.14*clamp((this.x-1200)/4000,0,1));this.flat(.3);for(let i=0;i<n;i++){if(i)this.node(g*v,this.y);const m=this.more(.15);for(let j=0;j<m;j++)this.spike(this.x+(j-(m-1)/2)*1.25,j&1);this.path(this.x,'tap',this.y)}this.coin(this.x-(n>1?g*v*.5:0),this.y+(n>1?1:4.6));this.node(.4*v,this.y)}
  wide(){const v=this.v;this.flat(.35);const y=this.y,n=Math.max(this.D>.5?4:3,this.more(.6));for(let i=0;i<n;i++)this.spike(this.x+i*1.25,i&1);this.path(this.x+n*.6,'hold',y);this.coin(this.x+n*.6,y+5.2);this.node(n*1.25+.5*v,y)}
  tall(){const v=this.v;this.flat(this.D<.2?.95:.6);const y=this.y;this.spike(this.x,0);this.things[this.things.length-1].tall=1;if(this.more(.15)>1)for(const j of this.more(.15)>2?[-1,1]:[1])this.spike(this.x+j*1.35,0);this.path(this.x,'twice',y);this.coin(this.x+.45*v,y+4.4);this.node(.65*v,y)}
  hole(w,y2,o){const y=this.y,a=this.x;this.lips.push(a);const g=Object.assign({a,b:a+w,y:Math.min(y,y2)},o||{});this.gaps.push(g);this.nodes.push({x:a+.02,y:y2});this.x=a+.02;this.node(w-.02,y2);return g}
  gap(n){const v=this.v;this.flat(.3);for(let i=0;i<n;i++){if(i)this.node(.62*v,this.y);const w=(.46+.16*this.D+(i&1?.08:0))*v,y=this.y,x=this.x;this.hole(w,y);this.path(x+w*.5,w>.55*v?'hold':'tap',y);this.coin(x+w*.5,y+4.9)}this.node(.35*v,this.y)}
  // the line of the rails, whether they are there or not
  line(L,x){const n=L.nodes;let i=0;while(i<n.length-2&&n[i+1].x<=x)i++;const a=n[i],b=n[i+1],t=clamp((x-a.x)/(b.x-a.x),0,1);return b.lip?a.y+(b.y-a.y)*t*t*(1.55-.55*t):a.y+(b.y-a.y)*(.5-.5*Math.cos(Math.PI*t))}
  // where the top of a ledge is at x. On a giant it is its back, wherever its neck happens to be
  top(L,x){if(L.kind==='R')return L.holes.some(h=>x>h.a&&x<h.b)?-99:this.line(L,x);if(L.kind!=='Z')return L.y;const z=GIANT[L.z],p=z.p,u=(x-L.a)/ZS+p[0];nod(z,L.th,p[0],p[1],Q0);for(let i=2;i<p.length;i+=2){nod(z,L.th,p[i],p[i+1],Q1);if(u<=Q1[0]||i===p.length-2){const t=clamp((u-Q0[0])/(Q1[0]-Q0[0]),0,1);return L.y+(Q0[1]+(Q1[1]-Q0[1])*(t*.55+.45*t*t*(3-2*t))-p[1])*ZS}Q0[0]=Q1[0];Q0[1]=Q1[1]}}
  giant(){const v=this.v,y=this.y,i=this.world%WORLDS,z=GIANT[i],p=z.p,X=q=>a+(q-p[0])*ZS;this.node(.9*v,y);const a=this.x,b=X(p[p.length-2])+1.6,L=this.ledge(a,b,y,{kind:'Z',z:i,th:0,tv:0});L.tx=X(z.t);L.px=X(z.n[0]);
    this.hole(b-a,y).back=L;for(let k=0;k<7;k++){const x=X(-.9+k*.27);this.star(x,this.top(L,x)+.9)}this.coin(X(-.05),this.top(L,X(-.05))+3.5);
    // and the stars that hang where the throw will take you
    L.th=-z.bow;let h=this.top(L,L.tx),vy=TOSS,V=v+2.5;for(let t=0,n=0;t<2.2;t+=.05){vy-=(t<THROWN?GUP:vy<0?G*1.6:G)*.05;h+=vy*.05;if(++n%3===0)this.star(L.tx+V*(t+.05),h+.8)}L.th=0;
    this.node(V*2.6-(b-L.tx),y)}
  ledge(a,b,y,o){const L=Object.assign({t:'ledge',x:a,a,b,y,y0:y,id:this.id()},o||{});this.things.push(L);this.ledges.push(L);return L}
  // stepping stones over a drop: still ones, ones that ride up and down, and ones that fall away under you
  steps(n,k){const v=this.v,y=this.y,D=this.D,g=(.40+.08*D)*v,l=(.60-.12*D)*v;this.flat(.3);const a=this.x;let x=a,up=0;const y0=this.y;
    for(let i=0;i<n;i++){x+=g;const d=[.8,.3,1,.4,.9][i%5]*(k==='M'?.6:1);this.path(x-g*.5,'tap',y0+up*.6+.2);up=d;const L=this.ledge(x,x+l,y0+d,{kind:k});if(k==='M'){L.amp=.8;L.ph=i*1.7}
      if(i===(n>>1))this.coin(x+l*.5,y0+d+3.3);x+=l;if(k!=='S')this.star(x-l*.5,y0+d+1)}
    this.path(x+g*.5,'tap',y0+up*.5);this.hole(x+g-a,y0,{deep:1});this.node(.35*v,y0)}
  // a strip of card on threads, with the spikes hanging under it: here you must NOT jump. Between two of them there is a spike on
  // the ground, so it is wait, jump, wait. On top of each is a road for whoever jumps twice
  curtains(n){const v=this.v,w=(n>1?.82:1.15)*v;this.flat(.55);const y=this.y;
    for(let i=0;i<n;i++){if(i){this.node(.5*v,y);this.spike(this.x,0);this.path(this.x,'tap',y);this.node(.5*v,y)}
      const a=this.x,L=this.ledge(a,a+w,y+HANG+1.35,{kind:'Q'}),o={t:'hang',x:a+w/2,a:a+.45,b:a+w-.45,y:y+HANG,id:this.id()};L.hang=o;this.things.push(o);
      for(let q=0;q<5;q++)this.star(a+(.12+q*.19)*w,y+.9);if(i===(n>>1)){this.coin(a+w*.62,y+HANG+2.5);for(let q=0;q<3;q++)this.star(a+(.2+q*.14)*w,y+HANG+2.3)}
      this.node(w,y)}
    this.node(.25*v,y)}
  // two ways: along the ground through the thorns, or up on to the paper road, where the stars are
  high(){const v=this.v,y=this.y;this.node(.45*v,y);const x=this.x;this.cue('high',x-.26*v,x+.1*v);this.cue('high',x+.98*v,x+1.5*v);this.ledge(x,x+1.1*v,y+2.3);for(let i=0;i<3;i++)this.star(x+(.4+i*.22)*v,y+3.3);
    const x1=x+1.42*v,x2=x1+1.7*v;this.ledge(x1,x2,y+4.5);for(let i=0;i<8;i++)this.star(x1+(i+.7)*.2*v,y+5.5);this.coin(x2+.2*v,y+7.2);
    const g=.95*v;for(let i=0;i<3;i++)this.spike(x+1.06*v+i*g,0);this.node(3.45*v,y)}
  // creatures walk towards you, spaced so that one bounce carries you to the next
  bugs(n){const v=this.v,g=.70*(v+1.5);this.flat(.5);const y=this.y;for(let i=0;i<n;i++){this.things.push({t:'bug',x:this.x+i*g,v:1.5,w:this.world%WORLDS,id:this.id()});if(!i)this.cue('bop',this.x-.56*(v+1.5),this.x,{o:this.things[this.things.length-1]});if(i<n-1)for(let q=0;q<3;q++)this.star(this.x+(i+.3+q*.2)*g,y+[2.4,3.0,2.4][q])}this.coin(this.x+(n-1.5)*g,y+5.2);this.node((n-1)*g+.6*v,y)}
  valley(){const v=this.v,y=this.y;this.node(.35*v,y+.6);this.node(.8*v,y-3.4);this.row(this.x-.7*v,this.x-.1*v,5);const b=this.x;this.node(.3*v,y-3.4);if(this.D>.12){this.spike(this.x-.05*v,0);this.path(this.x-.05*v,'tap',y-3.4)}this.node(.35*v,y-3.4);this.node(.72*v,y+1);this.lipUp();
    // the far side is steep and flings you off the top, over the stars and down on to a slope that carries you on
    const a=this.x,Y=this.y;this.fling(KICK,12.5);for(let i=1;i<9;i++){const t=i*.105;this.star(a+t*v*1.12,Y+1.1+KICK*t-G/2*t*t)}this.coin(a+.45*v,Y+5.4);this.node(.55*v,y+.4);this.node(.75*v,y-1.8);this.node(.75*v,y-2)}
  // a lip that throws you, whatever your thumb does
  fling(v,vx){this.kicks.push(Object.assign(this.nodes[this.nodes.length-1],{kick:v,vx}))}
  lipUp(){this.nodes[this.nodes.length-1].lip=1}
  // a dash strip, a ramp, and a leap over more than you could jump
  leapOff(){const v=this.v,y=this.y;this.node(.3*v,y);this.dash(this.x);this.node(.5*v,y);this.node(.45*v,y+2);this.lipUp();const a=this.x,w=1.35*v;this.fling(17,(w+3)/1.24);for(let i=0;i<9;i++){const u=(i+.5)/9;this.star(a+u*w*1.1,y+3.2+2.6*4*u*(1-u))}this.coin(a+w*.5,y+7.4);this.y=y+2;this.hole(w,y,{deep:1});this.node(.45*v,y-.5)}
  // paper lanterns over a chasm. Come down on one and it lights, throws you up again and floats off into the sky. The next is
  // always where that throw takes you, a little higher
  lamps(n){const v=this.v,y=this.y,H=LAMP*LAMP/2/G,tu=LAMP/G;this.flat(.4);const a=this.x;this.path(a+.12*v,'tap',y);let x=a+.42*v,Y=y+.5;const mid=Math.max(1,(n>>1)-1);
    for(let i=0;i<n;i++){const last=i===n-1;this.things.push({t:'lamp',x,y:Y,n:i,last,id:this.id()});if(last)break;
      const d=[.9,.8,.3,1.1,-.5][i%5],T=tu+Math.sqrt(2*(H-d)/(G*1.6)),w=T*v;for(const u of[.26,.5,.74]){const t=u*T;this.star(x+u*w,Y+1+(t<tu?LAMP*t-G/2*t*t:H-G*.8*(t-tu)*(t-tu)))}
      if(i===mid)this.coin(x+w*.5,Y+H+3);x+=w;Y+=d}
    for(let i=1;i<8;i++){const t=i*.14,u=17/G;this.star(x+t*(v+3),Y+1+(t<u?17*t-G/2*t*t:17*17/2/G-G*.8*(t-u)*(t-u)))}
    this.hole(x+.85*v-a,y,{deep:1,lamps:1});this.node(.9*v,y)}
  // a heap of snow at the top of the hills. Run into it and it rolls you up, and the ball grows until it bursts at the last ramp.
  // Nothing on the way can stop it: snowmen stand there to be knocked over
  snow(){const y=this.y,at=(x,s)=>this.things.push({t:'man',x,s,id:this.id()});this.flat(.5);const o={t:'drift',x:this.x,id:this.id()};this.things.push(o);this.node(9,y+.7);
    [[19,-4.6],[14,-2.4],[19,-5.4],[13,-3.1],[20,-6.2],[13,-5]].forEach(([w,d],i)=>{const a=this.x;this.node(w,y+d);const b=this.x;
      if(i&1){this.arc(b-w*.7,b+4,y+d+2.2,1.8,6);this.spike(b-w*.45,0)}else if(i<4){at(b-3.2,1);at(b-1.4,.8);if(i)at(b+.6,1.1)}else{at(b-6,.9);at(b-4,1.15);at(b-2,.9);at(b,1.3)}});
    this.node(11,y-1.2);this.lipUp();o.end=this.x;this.coin(this.x+8,y+5.6);for(let i=0;i<9;i++){const u=(i+.5)/9;this.star(this.x+u*21,y+1.6+4.2*4*u*(1-u))}this.node(16,y-3);this.node(12,y-.6)}
  // a cart on a paper railway across a canyon: down, round and up again on its own, and you hop it over the places where the rails
  // are missing. L.nodes is the line of the rails, L.holes where there are none
  rails(){const v=this.v,y=this.y;this.flat(.6);this.node(5,y+.2);const a=this.x,y0=this.y,P=[{x:a-1,y:y0}],H=[];let x=a;const to=(w,h,lip)=>{x+=w;P.push({x,y:y0+h,lip})},hole=(w,h)=>{const q=P[P.length-1].y;this.path2(x,x+w,q);H.push({a:x,b:x+w,y:Math.min(q,y0+h)});P.push({x:x+.02,y:y0+h});x+=w;P.push({x,y:y0+h})};
    to(8,1.5);to(17,-4.6);to(9,-4.2);hole(7,-4.2);to(9,-3.4);to(14,2.0);to(18,-4.8);to(8,-4.6);hole(7.5,-4.2);to(10,-4.6);to(10,-.4,1);for(let i=0;i<7;i++){const u=(i+.7)/8;this.star(x+u*15,y0+1.3+3.2*4*u*(1-u))}this.coin(x+7,y0+5.9);hole(13,-3.2);to(7,-3.4);to(13,.6);to(4,.4);
    const L=this.ledge(a,x,y0,{kind:'R',nodes:P,holes:H});this.hole(x-a,y0).back=L;this.node(1.1*v,y0)}
  path2(a,b,y){for(let i=0;i<5;i++){const u=(i+.5)/5;this.star(a-3+u*(b-a+6),y+1.1+1.9*4*u*(1-u))}}
  ledgeAt(x){for(const L of this.ledges)if(x>L.a-.25&&x<L.b+.25)return L;return null}
  canyon(w){
    // wide drop with a column of rising air in the middle
    const y=this.y;this.node(.4*this.v,y+.5);
    const a=this.x;this.lips.push(a);this.gaps.push({a,b:a+w,y,deep:1});
    const n=1;
    for(let i=0;i<n;i++){const cx=a+w*(i+1)/(n+1)-1.5;this.cue('glide',a-.1*this.v,a+w-2);this.winds.push({x:cx,w:7,y0:y-9,y1:y+7});
      for(let j=0;j<4;j++)this.star(cx-1.4+j*1.0,y+2.2+j*1.15)}
    this.arc(a+w*n/(n+1)+3.4,a+w-1,y+5,.5,4);this.coin(a+w/(n+1)+2,y+3.4);
    this.nodes.push({x:a+.02,y:y-.6});this.x=a+.02;this.node(w,y-.6);this.node(8,y-1.4);
  }
  lake(w,pads){
    const y=this.y,lv=y-1.1;
    this.node(7,lv+.8);this.node(9,lv-5.6);
    const a=this.x-9,x0=this.x;
    this.node(w*.35,lv-6.6);this.node(w*.35,lv-5.2);const x1=this.x;this.node(11,lv+1.3);
    this.lakes.push({a:a-2,b:this.x-3.2,y:lv});
    if(pads){
      let x=a+7;const step=9.4;let k=0;this.coin(a+7+step*1.5,lv+5.4);
      while(x<x1+2){this.things.push({t:'pad',x,y:lv,r:1.75,id:this.sid=(this.sid||0)+1});if(x+step<x1+4)this.arc(x+1.6,x+step-1.6,lv+2.3,2.3,4);x+=step;k++}
    }else{
      // swim down, burst out, and down again
      this.coin(a+(x1-a)*.74,lv-2.6);const L=x1-a-4,n=Math.max(1,Math.round(L/19));
      for(let i=0;i<n*8;i++){const t=(i+.5)/(n*8),p=t*n*Math.PI*2;const s=Math.sin(p);this.star(a+5+t*L,lv+(s<0?s*2.7:s*3)-.4)}
      if(this.D>.4)this.spike(a+5+L*(.36+.06*this.r()),2);if(this.D>.6)this.spike(a+5+L*(.86+.04*this.r()),2);
    }
  }
  grand(){
    // the end of a sheet: long run down, a great ramp, and the world refolds while you fly
    this.node(10,this.y+2.2);this.node(24,this.y-6.2);this.row(this.x-17,this.x-3,8);
    const y=this.y;this.node(5,y);this.node(11,y+4.2);this.lipUp();this.fling(20,17);
    const a=this.x;this.lips.push(a);this.world++;
    this.things.push({t:'fold',x:a-1.2,w:this.world,id:this.sid=(this.sid||0)+1});
    this.gaps.push({a,b:a+15,y:y+1,grand:1});
    this.arc(a+2,a+27,y+7.2,2.4,11);
    this.nodes.push({x:a+.02,y:y+1.4});this.x=a+.02;this.node(15,y+1.4);
    this.node(20,y-2.2);this.node(9,clamp(y-1.4,-2,1));this.y=clamp(y-1.4,-2,1);
  }
  gift(){
    // a parcel floats over the top of a rise. What is inside turns the whole sheet into something far bigger
    if(!this.bag2||!this.bag2.length){this.bag2=['dragon','dart','elephant'];if(this.gifts)for(let i=2;i>0;i--){const j=this.r()*(i+1)|0;[this.bag2[i],this.bag2[j]]=[this.bag2[j],this.bag2[i]]}}
    this.gifts=(this.gifts||0)+1;const y=this.y;this.node(9,y-.5);this.node(9,y+1.4);const x=this.x;
    this.things.push({t:'gift',x,y:y+4.05,k:this.bag2.shift(),id:this.sid=(this.sid||0)+1});this.arc(x-5,x-1.2,y+1.6,1.2,4);this.node(10,y-.6);
  }
  // the first parcel of all: it stands on the road, so nobody can miss it, and what is in it carries you nearly to the ribbon
  flight(k){const v=this.v,y=this.y;this.flat(.5);this.things.push({t:'gift',x:this.x,y:this.y+1.5,k,sure:1,id:this.id()});this.node(12,y-1.2);for(let i=0;i<6;i++){this.node(12.5,0);if(i<5)this.spike(this.x+8,i&1);this.node(12.5,(i&1?-1:1)*1.7);if(i<5)this.spike(this.x+8,0)}this.coin(this.x-56,8);this.node(20,0)}
  dash(x){this.things.push({t:'dash',x,id:this.sid=(this.sid||0)+1})}
  bridge(){ // a bridge of cards: they swing up in front of you and drop away behind. Some are missing
    this.node(9,this.y+1.2);const y=this.y,a=this.x,W=1.6,n=15+(this.r()*8|0),miss=[];let k=5+(this.r()*2|0);
    while(k<n-4){const m=this.D>.4&&this.r()<.5?3:2;miss.push([k,k+m]);this.gaps.push({a:a+k*W,b:a+(k+m)*W,y,card:1});this.cue('tap',a+(k+m*.5)*W-.31*this.v,a+(k+m)*W);this.arc(a+k*W-.6,a+(k+m)*W+1.2,y+1.9,1.4,4);k+=m+4+(this.r()*3|0)}
    if(miss[0])this.coin(a+(miss[0][0]+miss[0][1])*.5*W,y+4.6);
    this.node(n*W,y);this.things.push({t:'bridge',x:this.x,a,b:this.x,y,n,W,miss,id:this.sid=(this.sid||0)+1});this.node(7,y-.9);
  }
  bridgeAt(x){for(const o of this.things)if(o.t==='bridge'&&x>o.a&&x<o.b)return o;return null}
  openAt(x){return this.gapAt(x)||this.bridgeAt(x)}
  loop(){
    // a strip pasted into a ring: the dash before it is always enough to carry you round
    const y=this.y;this.node(8,y+1);this.node(9,y-.6);const g=this.y,x0=this.x;this.node(18,g);this.dash(x0+1);
    const n=1;
    for(let k=0;k<n;k++){const cx=x0+10,Rr=3.7;this.things.push({t:'loop',x:cx,y:g,r:Rr,id:this.sid=(this.sid||0)+1});
      for(let i=1;i<9;i++){const a=i/9*6.283;this.star(cx+Math.sin(a)*(Rr-1),g+Rr-Math.cos(a)*(Rr-1))}}
    this.node(8,g+1.6);this.nodes[this.nodes.length-1].lip=1;this.coin(this.x+6,this.y+3.6);this.node(9,g-1.4);
  }
  next(){
    if(this.done){this.node(17,clamp(this.y+(this.r()-.5)*3,-2,3));return}
    if(!this.n++){this.node(13,0);this.row(5,12,4);this.giftAt=100+this.r()*45;this.zAt=330}
    this.D=clamp(this.x/1500,0,1);this.v=roadSpeed(this.x);this.want=0;
    if(this.x>(this.world+1)*WORLD_LEN-40){this.grand();this.rest();this.last='';const q=this.world%WORLDS;this.sig=q===3?'N':q===4?'I':q===2?'R':q===1?'P':'';return}
    if(this.x>this.giftAt){this.giftAt=this.x+430+this.r()*160;this.gift();this.rest();return}
    this.want=this.r()<.3?1:0;const D=this.D,w=this.world%WORLDS,far=this.x>150?1:0;
    const bag=[['B',3],['W',1.6*far],['T',2*far],['G',2.4],['S',2.4*far],['M',(w===1||w===3?2:.6)*far],['F',(w===2||w===4?2:.6)*far],['H',2*far],['U',2.2],['V',1.4],['C',.9*far],['D',1.1*far],['L',w===1?1.4:.4],['P',w===1?1.2:.3],['O',.7*far],['K',1.1*far],['Q',this.x>220?2.6:0],['Z',this.x>this.zAt?2.2:0],['R',w===2?2:0],['N',w===3?2.2:this.x>700?.5:0],['I',w===4&&this.x>(this.iAt||0)?2.4:0]];
    // further out there is less play and more to clear
    const E=clamp((this.x-900)/3600,0,1);let tot=0;for(const b of bag){b[1]*='BWTGSMFCQ'.includes(b[0])?1+1.3*E:1-.45*E;if(this.last.includes(b[0]))b[1]=0;tot+=b[1]}let r=this.r()*tot,k='B';for(const b of bag){r-=b[1];if(r<=0){k=b[0];break}}if(this.sig){k=this.sig;this.sig=''} // a new world begins with the thing that belongs to it
    this.last=(this.last+k).slice(-3);if(k==='Z')this.zAt=this.x+800;if(k==='I')this.iAt=this.x+520;const n=1+(this.r()*(1.6+2*D)|0);
    this.beat(k,k==='B'?n:k==='G'?Math.min(3,n):'SMF'.includes(k)?1+n:k==='N'?5+n:k==='U'?1+n:k==='Q'?Math.min(3,n):k==='L'||k==='P'?36+this.r()*16|0:'')
  }
  upto(x){while(this.x<x)this.next()}
  trim(x){ // forget what is far behind
    const f=a=>{let i=0;while(i<a.length&&(a[i].b||a[i].x+10)<x-60)i++;if(i)a.splice(0,i)};
    f(this.ledges);f(this.cues);f(this.gaps);f(this.lakes);f(this.things);f(this.stars);f(this.winds);f(this.kicks);
    while(this.nodes.length>6&&this.nodes[2].x<x-90)this.nodes.shift();this.ni=0;
  }
}

// ---------------------------------------------------------------- the player
const KIND=[.5,.68,.82,.92,1]; // how much of a spike's outline really hurts, world by world: the first world forgives a lot
const NEST=[30,40,52,64,76]; // how many stars fold you another crane, world by world
const KICK=13,G=30,GUP=17,LAMP=12,PIT=2.7; // how far down a pit its spikes are
class Game{
  constructor(seed,opt){
    this.opt=opt||{};this.lv=Object.assign({magnet:0,wings:0,parcel:0,gold:0,start:0},this.opt.ups);const S=this.S=this.opt.stage||null;this.c=new Course(S?S.seed:seed,this.opt.short,S);this.chase=S?70:this.opt.short?100:150;this.coins=[0,0,0];this.pet=this.opt.pet||'fox';this.hop2=0;this.roll=0;this.guard=0;this.hops=0;this.gear=0;this.top=0;this.idle=0;this.vmax=0;this.slamT=0;
    this.x=0;this.y=this.c.h(0);this.vx=11;this.vy=0;
    this.st='ground';           // ground, air, water, ball, carry, end
    this.form='fox';this.t=0;this.held=false;this.buf=0;this.coy=0;this.air=0;this.inv=0;this.ballT=0;this.carryT=0;
    this.stars=0;this.toward=0;this.flock=opt&&opt.flock||4;this.on=null;this.cranes=0;this.streak=0;this.combo=0;this.comboT=0;this.perfects=0;
    this.flow=0;this.world=S?S.w:0;this.sx=-30;this.ev=[];this.gold=0;this.snap=0;this.pow=null;this.powT=0;this.powMax=1;this.boost=0;this.hits=0;this.over=false;this.leapt=false;this.sp=11;this.slope=0;this.glideT=0;
    if(this.opt.from){const f=this.opt.from;this.x=f.x;this.y=this.c.h(f.x);this.sp=this.vx=S.v;this.t=f.t;this.coins=f.coins.slice();this.sx=f.x-21;this.inv=1;for(const o of this.c.things){if(o.t==='flag'&&o.x<=f.x)o.got=1;if(o.t==='coin'&&this.coins[o.i])o.got=1}for(const q of this.c.stars)if(q.x<f.x)q.got=1}
    this.c.upto(90);if(this.pet==='wolf'){this.gear=1;this.flow=.4;this.top=1}if(this.pet==='unicorn'){this.gold=this.goldMax=7}
    if(!S&&this.lv.start){this.great('dart');this.powT=this.powMax=1.6+1.5*this.lv.start}
  }
  // and after each lost try the same stage forgives a little more
  get kind(){return this.S?KIND[this.world]*(1-.14*(this.opt.ease||0)):.6+.4*clamp(this.x/1300,0,1)+.3*clamp((this.x-1300)/3200,0,1)}
  emit(k,o){this.ev.push(Object.assign({k,x:this.x,y:this.y},o||{}))}
  press(){if(!this.held){this.held=true;this.buf=.2;
    // press again in the air for a second jump (the hare has a third). A press just before you touch down is a jump off the ground instead
    if(this.st==='air'&&!this.pow&&this.hop2<(this.pet==='hare'?2:1)&&this.coy<=0&&this.air>.12&&!this.landing()){this.hop2++;this.roll=0;this.buf=0;this.vy=Math.max(this.vy,9.6);this.emit('hop2',{n:this.hop2})}
    else if(this.st==='air'&&!this.pow&&this.hop2&&!this.landing())this.emit('spent')}}
  landing(){const x=this.x+this.vx*.1;const L=this.c.ledgeAt(x);if(L){const t=this.c.top(L,x);if(this.vy<0&&this.y>=t&&this.y+this.vy*.1<t+.1)return true}return this.vy<0&&!this.c.openAt(x)&&!this.c.lakeAt(x)&&this.y+this.vy*.1<this.c.h(x)+.1}
  release(){this.held=false}
  // swipe down: drop like a stone. Land it on a slope and it always counts, and what is close by is crushed
  // and you come down curled into a hedgehog, rolling: faster than running, and nothing with thorns can stop you
  curl(){if(this.roll<=0)this.emit('roll');this.roll=1.6;this.sp=Math.min(30,this.sp+3);this.vx=this.sp;this.boost=Math.max(this.boost,.5)}
  slam(){this.held=false;this.buf=0;if(this.over||this.pow)return false;if(this.st==='ground'){this.curl();return true}if(this.st!=='air')return false;this.slamT=1;this.vy=Math.min(this.vy,-27);this.emit('slam');return true}
  // gears: do things well and the bar fills; fill it and you go up a gear, and every gear is properly faster.
  // It empties if you do nothing, and a mistake costs two. At the top, a full bar turns the sheet to gold
  gain(a){if(this.gold>0||this.st==='ball')return;this.flow+=a*1.75/(1+.25*(this.golds||0));this.idle=0;
    if(this.flow>=1){if(this.gear<4){this.gear++;this.flow=.34;this.sp=Math.min(30,this.sp+1);this.top=Math.max(this.top,this.gear);this.emit('gear',{n:this.gear})}else this.flow=1}}
  drop(){this.flow=.3;if(this.gear>0){this.gear=Math.max(0,this.gear-2);this.emit('geardown',{n:this.gear})}}
  // every stage has its own steady speed: the beats are laid out to it
  target(){return(this.S?this.S.v:roadSpeed(this.x))+this.gear*.45+(this.gold>0?1.5:0)}
  sciSpeed(){if(this.S)return (this.S.sci+clamp(this.x/this.c.len,0,1)*1.6)*(this.opt.sciK||1);return 0}
  step(dt){
    if(this.over)return;
    const c=this.c;this.t+=dt;for(const L of c.ledges){if(L.kind==='Z')this.bows(L,dt);if(L.amp)L.y=L.y0+L.amp*Math.sin(this.t*2.1+L.ph);if(L.gone){const d=this.t-L.gone-.72;if(d>0)L.y=L.y0-18*d*d}}c.upto(this.x+100);this.vmax=Math.max(this.vmax,this.vx);
    if(this.st!=='air')this.hop2=0;if(this.guard>0)this.guard-=dt;if(this.roll>0){if(this.st==='water'||this.st==='ball'||this.st==='carry'||this.pow)this.roll=0;else if(!(this.st==='ground'&&this.slope<-.1))this.roll-=dt;if(this.roll<=0)this.emit('uncurl')}
    if(this.st!=='air')this.slamT=0;
    this.buf-=dt;this.coy-=dt;this.inv-=dt;
    if(this.comboT>0){this.comboT-=dt;if(this.comboT<=0)this.combo=0}
    if(this.gold>0){ // gold leaf: a few seconds when nothing can crease you and the stars come to you
      this.gold-=dt;this.flow=Math.max(.3,this.gold/this.goldMax);if(this.gold<=0){this.flow=.2;this.gear=1;this.golds=(this.golds||0)+1;this.emit('dull')}}
    else{this.idle+=dt;if(this.idle>1.1&&!this.pow&&this.st!=='loop'&&this.pet!=='wolf')this.flow-=dt*(.045+.022*this.gear);if(this.flow<=0){if(this.gear>0){this.gear--;this.flow=.55;this.emit('geardown',{n:this.gear})}else this.flow=0}if(this.gear===4&&this.flow>=.995&&!this.pow&&this.st!=='ball'&&this.st!=='carry'){this.gold=this.goldMax=8+1.4*this.lv.gold;this.emit('gold')}}
    const v0=this.pow==='snow'?23:this.pow==='cart'?21.5:this.target();if(this.boost>0)this.boost-=dt;
    if(this.pow==='cart'){this.powT=Math.max(0,(this.end-this.x)/22)}else if(this.pow==='snow'){this.powT=Math.max(0,(this.end-this.x)/23);this.R=1+2.7*clamp(1-this.powT/this.powMax,0,1);this.sp=Math.min(this.sp,28)}else if(this.pow)this.powT-=dt;
    if(this.pow&&this.powT<=0&&(this.pow!=='cart'||this.x>this.end))this.settle();
    if(this.st!=='ground')this.on=null;
    if(this.on){ // on a ledge: level, and at the end of it you run off
      const L=this.on,Z=L.kind==='Z';this.slope=0;if(L.kind==='R'){this.ride(L,dt)}else{let v=this.sp;v+=(v0-v)*(v<v0?1.7:this.boost>0?.3:1.2)*dt;this.sp=this.vx=v;this.vy=0;this.x+=v*dt;this.coy=.2-.06*this.kind;this.y=c.top(L,this.x);if(Z)this.slope=clamp((c.top(L,this.x+.25)-c.top(L,this.x-.25))*2,-.9,.9);
      if(this.x>L.b+.1||L.gone&&this.t-L.gone>1.4){this.on=null;this.leave(0)}else if(this.buf>0)this.jump()}
    }else if(this.st==='ground'){
      let s=c.slope(this.x);if(Math.abs(s)>1.5)s=clamp(this.slope||0,-1.2,1.2); // the lip of a gap is a cliff, not a slope
      const L=Math.hypot(1,s);this.slope=s;
      let v=this.sp;
      const ro=this.roll>0;v+=(-s/L*(s<0?(ro?30:20):ro?8:13))*dt;v+=(v0-v)*(v<v0?1.7:this.boost>0?.3:ro?.5:1.1)*dt;v=clamp(v,6,33);
      const ovy=v*s/L;
      const x0=this.x;this.x+=v/L*dt;this.coy=.2-.06*this.kind;this.sp=v;this.vx=v/L;this.vy=ovy;
      const g=c.gapAt(this.x),h=c.h(this.x),k=c.kicks.find(n=>n.x>=x0&&n.x<this.x);
      if(k){this.y=k.y+.05;this.vx=this.sp=Math.max(this.vx,k.vx);this.on=null;this.leave(Math.max(ovy,k.kick));this.emit('whee',{v:k.kick})}
      else if(g&&g.back&&g.back.kind==='R'&&!this.pow){this.y=c.line(g.back,this.x);this.board(g.back)}
      else if(g&&g.back&&!this.pow){this.on=g.back;this.y=c.top(g.back,this.x);this.met(g.back)}
      else if(g){this.leave(ovy)}
      else{
        const fall=this.y+ovy*dt-.5*G*dt*dt;
        const T=.13; // only when the ground really falls away: no stuttering over a crest
        if(h<fall-.0006&&v>11.4&&c.h(this.x+this.vx*T)<this.y+ovy*T-.5*G*T*T-.04){this.y=fall;this.leave(ovy)} else this.y=h;
      }
      const l=c.lakeAt(this.x);
      if(this.st==='ground'&&l&&this.pow==='elephant'&&this.y<l.y-.1){this.bounce(l.y)}
      else if(this.st==='ground'&&l&&this.y<l.y-.35){this.st='water';this.emit('splash',{v:v*.6,lv:l.y});this.vy=Math.min(this.vy,-3)}
      if(this.st==='ground'&&this.buf>0)this.jump();
    }else if(this.st==='air'){
      this.air+=dt;
      if(this.buf>0&&this.coy>0){this.jump()}
      const lg=!this.pow&&c.gapAt(this.x);if(lg&&lg.lamps&&!this.slamT)this.seek(v0,dt);
      let g=G;
      if(this.pow==='elephant'&&this.vy<0)g=G*1.7;
      if(this.held&&this.vy>0||this.thrown>0)g=GUP;if(this.thrown>0)this.thrown-=dt;
      if(!this.held&&this.vy<0)g=G*1.6;if(this.pow==='cart')this.vx+=(21.5-this.vx)*dt;if(this.pow==='snow'){this.vx+=(23-this.vx)*dt*1.5;if(this.vy<0)g=G*2.4}
      this.vy-=g*dt;if(this.slamT&&this.vy>-27)this.vy=-27;
      if(this.held&&this.vy<3&&this.pow!=='elephant'&&this.pow!=='snow'&&this.pow!=='cart'){
        // wings open
        this.glideT+=dt;
        const sink=-3.2-Math.max(0,this.glideT-.8-this.lv.wings*.22)*14;if(this.vy<sink)this.vy+=(sink-this.vy)*Math.min(1,dt*11); // the wings hold for a moment, then they tire
        this.vx+=(Math.min(this.vx,v0*.93)-this.vx)*dt*.55;
        for(const w of c.winds)if(Math.abs(this.x-w.x)<w.w*.5&&this.y>w.y0&&this.y<w.y1){this.vy+=(8.5-this.vy)*Math.min(1,dt*5);this.glideT=0;if(!w.used){w.used=1;this.emit('wind')}}
      }else this.glideT=0;
      if(this.vy<-30)this.vy=-30;
      const was=this.y;this.x+=this.vx*dt;this.y+=this.vy*dt;
      if(this.vy<=0&&this.pow!=='elephant')for(const L of c.ledges)if(this.x>L.a-.5&&this.x<L.b+.25){const t=c.top(L,this.x);if(was>=t-(L.kind==='Z'?2.5:L.kind==='R'?1.7:.3)&&this.y<=t){this.landOn(L);break}}
      // just short of a ledge: the front paws catch the edge and up you scramble
      if(this.st==='air'&&this.vy<3&&this.pow!=='elephant'&&!this.slamT)for(const L of c.ledges)if(!L.gone&&L.kind!=='Z'&&L.kind!=='R'&&this.x>L.a-.7&&this.x<L.a+.6&&this.y<L.y&&this.y>L.y-(L.kind==='Q'?.5:1.35)){const d=L.y-this.y;this.landOn(L);this.snap=d;this.emit('catch',{d});break}
      this.pads();
      const l=c.lakeAt(this.x),h=c.h(this.x),gp=c.gapAt(this.x);
      if(this.st==='air'){
        if(this.pow==='elephant'&&this.vy<0&&((l&&h<l.y&&this.y<l.y-.1)||(gp&&this.y<gp.y-1.2))){this.bounce(this.y)}
        else if(l&&h<l.y&&this.y<l.y-.1&&this.vy<0){
          this.st='water';this.emit('splash',{v:-this.vy,lv:l.y});this.vy*=.72;this.leapt=true;
        }else if(!gp&&this.y<=h){const u=h-this.y,e=c.gapAt(this.x-1),w=u>1.9&&e;if(w)this.rescue(w);else{this.land(h);if(e&&u>.5)this.emit('catch',{d:u})}}
        else if(gp&&this.y<this.deep(gp)){if(gp.back)this.missed(gp.back,gp);else this.rescue(gp)}
      }
    }else if(this.st==='water'){
      const l=c.lakeAt(this.x),h=c.h(this.x);
      if(!l||h>l.y-.25){ // shore
        this.st='ground';this.y=Math.max(this.y,h);this.sp=Math.max(8,this.vx);this.emit('shore');if(this.held)this.buf=0;
      }else{
        this.vx+=((v0+(this.pet==='otter'?5.5:.9))-this.vx)*dt*(this.pet==='otter'?2.2:1.1);
        if(this.held)this.vy+=40*dt;else this.vy-=13*dt;
        this.vy*=Math.exp(-1.7*dt);
        this.x+=this.vx*dt;this.y+=this.vy*dt;
        if(this.y<h+.35){this.y=h+.35;if(this.vy<0)this.vy*=-.15}
        if(this.y>l.y){
          if(this.vy>2.2){this.st='air';this.vy=this.vy*1.02+(this.pet==='otter'?5.4:2.6);this.air=0;this.coy=0;this.emit('leap',{v:this.vy,lv:l.y})}
          else{this.y=l.y;this.vy=Math.min(this.vy,0)}
        }
      }
    }else if(this.st==='ball'){
      this.ballT-=dt;this.vy-=G*dt;this.x+=this.vx*dt;this.y+=this.vy*dt;
      const gp=c.gapAt(this.x),h=c.h(this.x),l=c.lakeAt(this.x);
      const L=this.perch;
      if(L&&L.t==='lamp'){if(this.vy<0&&this.x>L.x-.5){this.perch=null;this.up=false;this.st='air';this.vx=this.sp=this.target();this.onLamp(L);this.emit('open')}}
      else if(L&&this.vy<0&&this.x>L.a-.3&&this.x<L.b+.6&&this.y<=c.top(L,this.x)){this.perch=null;this.up=false;this.landOn(L);this.emit('open')}
      if(this.up){if(this.vy<0&&!gp)this.up=false}
      if(gp&&gp.back&&this.y<=c.top(gp.back,this.x)){this.y=c.top(gp.back,this.x);this.up=false;if(this.ballT<=0||this.x>gp.back.tx||this.pow==='cart'){this.sp=Math.max(this.pow?14:6,this.vx);this.landOn(gp.back);this.emit('open')}else this.vy=Math.min(4.5,-this.vy*.45)}
      else if(!this.up){
        if(l&&h<l.y&&this.y<l.y){this.st='water';this.emit('splash',{v:5,lv:l.y})}
        else if(!gp&&this.y<=h){
          this.y=h;
          if(this.ballT<=0){this.st='ground';this.sp=Math.max(6,this.vx);this.emit('open')}
          else{if(this.vy<-2)this.emit('thud',{v:Math.min(5,-this.vy*.5)});this.vy=this.vy<-2?Math.min(4.5,-this.vy*.45):0}
        }else if(gp&&this.y<this.deep(gp)){if(gp.back)this.missed(gp.back,gp);else this.rescue(gp)}
      }
    }else if(this.st==='fly'){
      // the dragon climbs and dives on great curves; the dart is all speed
      const D=this.pow==='dragon',h=c.h(this.x),l=c.lakeAt(this.x),fl=Math.max(c.gapAt(this.x)?-99:h,l?l.y:-99),lo=Math.max(fl+(D?1.0:.3),this.floor-3);
      this.floor+=(Math.max(c.h(this.x+6),-3)-this.floor)*dt*1.5;
      this.vx+=((D?21:31)-this.vx)*dt*3;this.vy+=(this.held?(D?44:34):(D?-34:-24))*dt;this.vy*=Math.exp(-(D?1.7:2.4)*dt);
      this.x+=this.vx*dt;this.y+=this.vy*dt;
      if(this.y<lo){if(this.vy<-4)this.emit('skim',{v:-this.vy});this.y=lo;this.vy=Math.max(this.vy,D?3:5)}
      const hi=this.floor+(D?9.5:7.5);if(this.y>hi){this.vy-=(this.y-hi)*30*dt;this.vy*=Math.exp(-3*dt)}
      while(this.pathX<this.x+22){this.pathX+=D?1.35:1.8;const p=this.pathX-this.path0;c.star(this.pathX,Math.max(c.h(this.pathX),this.floor)+(D?4.6+3.0*Math.sin(p*.21):3.2+1.7*Math.sin(p*.16)))}
      for(const o of c.things)if(!o.dead&&(o.t==='spike'&&o.x>this.x-1&&o.x<this.x+(D?5:2)||o.t==='hang'&&o.b>this.x&&o.a<this.x+(D?5:2))){o.dead=this.t;this.emit('smash',{o})}
    }else if(this.st==='loop'){
      const o=this.lp;this.sp=Math.max(17,this.sp-9*Math.sin(this.la)*dt);this.la+=this.sp/(o.r-.1)*dt;
      this.x=o.x+Math.sin(this.la)*o.r*.99;this.y=o.y+o.r-Math.cos(this.la)*o.r;this.vx=Math.cos(this.la)*this.sp;this.vy=Math.sin(this.la)*this.sp;
      if(this.la>=6.2832){this.x=o.x+.05;this.y=c.h(this.x);this.st='ground';this.sp=this.target()+3;this.vx=this.sp;this.vy=0;this.loops=(this.loops||0)+1;this.gain(.22);this.emit('loop',{n:this.loops})}
    }else if(this.st==='carry'){
      this.carryT-=dt;const hh=c.h(this.x+4)+4.6;
      this.vx+=(20-this.vx)*dt*3;this.vy=(hh-this.y)*3.2;this.x+=this.vx*dt;this.y+=this.vy*dt;
      if(this.carryT<=0){this.st='air';this.vx=v0+2;this.vy=1;this.air=0;this.inv=1.2;this.emit('drop')}
    }
    this.touch();this.scissors(dt);this.shape();
    if(this.st!=='ground'&&this.st!=='loop')this.sp=this.vx;
    if((this.t*2|0)!==((this.t-dt)*2|0)){if(!this.S)c.trim(this.x)}
  }
  // ---- the great folds
  great(k,o){
    this.pow=k;this.gold=0;this.powT=this.powMax=(k==='dragon'?8.5:k==='dart'?6:9)*(1+.1*this.lv.parcel);this.floor=this.c.h(this.x);this.streak=0;
    if(k==='cart'){this.powT=this.powMax=(o.b-this.x)/22;this.st='ground'}else if(k==='snow'){this.end=o.end;this.men=0;this.R=1;this.powT=this.powMax=(o.end-this.x)/23;this.on=null}else if(k==='elephant'){if(this.st!=='air')this.st='air';this.vy=9;this.air=0}else{this.st='fly';this.vy=Math.max(this.vy,7);this.path0=this.x+7;this.pathX=this.x+7}
    this.emit('great',{f:k});
  }
  settle(){
    // hand the sheet back over firm ground, never over a hole
    const c=this.c;if(this.powT>-3)for(let d=0;d<15;d+=1.5)if(c.gapAt(this.x+d))return;
    const k=this.pow;this.pow=null;this.powT=0;this.inv=1.6;if(k==='cart'){this.on=null;this.st='air';this.air=.1;this.vy=11;this.vx=this.sp=this.target()+4;this.hop2=0;this.roll=0}if(k==='snow'){this.st='air';this.air=.1;this.y+=this.R;this.vy=12;this.vx=this.sp=this.target()+5;this.hop2=0;this.roll=0}if(this.st==='fly'){this.st='air';this.air=.3;this.vx=Math.min(this.vx,24);this.vy=Math.min(this.vy,5)}this.emit('ungreat',{f:k});
  }
  // in the cart: the rails carry you, faster down and slower up. Where they stop, you fly on
  ride(L,dt){const c=this.c,s=(c.line(L,this.x+.25)-c.line(L,this.x-.05))/.3,l=Math.hypot(1,s);let v=this.sp;v+=-s/l*15*dt+(21.5-v)*dt*1.1;v=clamp(v,15,29);this.sp=v;this.slope=s;const vy=v*s/l;this.x+=v/l*dt;this.vx=v/l;this.coy=.12;
    if(this.x>=L.b-.3){this.on=null;this.x=L.b+.05;this.y=c.h(this.x);return}
    const t=c.top(L,this.x);if(t<-50){this.on=null;this.leave(vy);this.air=0}else{this.y=t;this.vy=vy;if(this.buf>0)this.jump()}}
  board(L){this.on=L;if(this.pow!=='cart'){this.end=L.b;this.great('cart',L)}}
  bounce(y){this.y=Math.max(y,this.y);this.st='air';this.vy=14;this.air=0;this.quake()}
  quake(){
    const c=this.c;for(const o of c.things)if((o.t==='spike'||o.t==='hang')&&!o.dead&&Math.abs(o.x-this.x)<11){o.dead=this.t;this.emit('smash',{o})}
    for(let i=0;i<6;i++){const x=this.x+5+i*1.25;c.star(x,Math.max(c.h(x),(c.lakeAt(x)||{y:-99}).y)+1.5+1.5*Math.sin((i+.5)/6*3.14))}
    this.stomps=(this.stomps||0)+1;this.emit('stomp',{n:this.stomps});
  }
  // over a chasm of lanterns you always come down on one, wherever you pressed
  seek(v0,dt){const up=Math.max(0,this.vy),dn=Math.max(0,-this.vy),g=this.held?GUP:G,f=G*1.6,hang=this.held?Math.max(0,.75-this.glideT):0;let w=0,best=9;
    for(const o of this.c.things){if(o.t!=='lamp'||o.lit||o.x<this.x-.8||o.x>this.x+v0*2.4)continue;const h=this.y+up*up/2/g-o.y+.4;if(h<=0)continue;
      const l=Math.max(0,h-hang*3.2),t=up/g+(l>0?hang+(Math.sqrt(dn*dn*(hang?0:1)+2*f*l)-dn*(hang?0:1))/f:h/3.2),q=(o.x-this.x)/Math.max(.05,t),far=Math.abs(Math.log(Math.max(q,.3)/v0));if(far<best-.35){best=far;w=q}if(far<.8)break}
    if(best<9)this.vx+=(clamp(w,-v0*.2,v0*2)-this.vx)*Math.min(1,dt*12)}
  light(o,k){o.lit=this.t;o.on=k;this.emit('lamp',{o,n:o.n+1})}
  leave(vy){this.st='air';this.vy=vy;this.air=0;this.leapt=false;this.glideT=0;if(vy>5)this.emit('launch',{v:vy})}
  jump(){this.on=null;this.roll=0;this.buf=0;this.coy=0;const up=Math.max(0,this.vy)*.55;this.st='air';this.vy=(this.pow==='elephant'?12.6:this.pow==='snow'?9.6:10.4)+up;this.air=0;this.leapt=false;this.emit('jump',{v:this.vy})}
  land(h){
    const slam=this.slamT;this.slamT=0;this.hops=0;
    this.snap=h-this.y;
    const s=this.c.slope(this.x),L=Math.hypot(1,s),tx=1/L,ty=s/L;
    const along=this.vx*tx+this.vy*ty,into=Math.abs(-this.vx*ty+this.vy*tx);
    this.y=h;this.st='ground';this.coy=.2-.06*this.kind;
    if(this.pow==='snow'){this.sp=clamp(this.vx,15,28);this.vy=0;if(this.air>.22)this.emit('thump',{v:into});return}
    if(this.pow==='elephant'&&this.air>.3){this.quake();this.sp=clamp(this.vx,13,22);this.vy=0;return}
    if(slam){for(const o of this.c.things)if((o.t==='spike'||o.t==='bug')&&!o.dead&&Math.abs(o.x-this.x)<3.4){o.dead=o.t==='bug'?this.t:1;this.gain(.08);this.emit('smash',{o})}this.emit('slammed')}
    const long=this.air>.4||slam&&this.air>.16;
    if(long&&s<-.12){
      this.streak++;this.perfects++;this.sp=clamp(Math.max(along,this.vx)+1.4,10.5,26);
      this.gain(.24);this.emit('perfect',{n:this.streak,v:into});
    }else{
      if(long&&into>13)this.streak=0;
      this.sp=clamp(Math.max(along,this.vx*.92),7,28);
      this.emit('land',{v:into});
    }
    this.vy=0;if(slam)this.curl();
  }
  // the giant has felt you: it bows to let you run on to its head, and up it goes
  bows(L,dt){const d=this.x-L.a;if(d<-40||d>120)return;const z=GIANT[L.z],on=d>.18*(L.tx-L.a),up=L.up!=null?this.t-L.up:-1,to=up>=0?(up<.55?.50:up<2.2?.22:0):on?-z.bow:.03*Math.sin(this.t*1.3),K=up>=0&&up<.55?420:26,k=2*Math.sqrt(K)*(up>=0?.62:1);
    L.tv+=((to-L.th)*K-L.tv*k)*dt;L.th+=L.tv*dt;
    if(up<0&&!this.pow&&(this.st==='air'||this.st==='ground')&&this.x>=L.tx&&this.x<L.b&&(this.on===L||this.y<this.c.top(L,this.x)+6))this.toss(L)}
  toss(L){if(L.up==null)L.up=this.t;this.on=null;this.roll=0;this.slamT=0;this.st='air';this.air=.2;this.coy=0;this.hop2=0;this.buf=0;this.vy=TOSS;this.thrown=THROWN;this.vx=this.sp=this.target()+2.5;this.leapt=false;this.gain(.3);this.emit('toss',{L})}
  met(L){if(!L.met){L.met=1;this.emit('mount',{L})}}
  landOn(L){if(L.kind==='R'){const v=-this.vy;this.y=this.c.line(L,this.x);this.st='ground';this.hops=0;this.sp=clamp(this.vx,15,29);this.emit('clack',{v});this.board(L);this.vy=0;return}if(L.kind==='Z')this.met(L);const slam=this.slamT,v=-this.vy;this.slamT=0;this.hops=0;this.on=L;this.y=this.c.top(L,this.x);this.vy=0;this.st='ground';this.coy=.2-.06*this.kind;this.slope=0;this.sp=clamp(this.vx,8,28);if(L.kind==='F'&&!L.gone)L.gone=this.t;L.hit=this.t;this.emit('land',{v});this.gain(.06);if(slam){this.emit('slammed');this.curl()}}
  pads(){
    if(this.vy>0)return;
    if(!this.pow)for(const o of this.c.things)if(o.t==='lamp'&&!o.lit&&Math.abs(o.x-this.x)<1.75&&this.y<o.y+.2&&this.y>o.y-1.3){this.onLamp(o);return}
    for(const o of this.c.things)if(o.t==='pad'&&Math.abs(o.x-this.x)<o.r+.35&&this.y<o.y+.3&&this.y>o.y-1.1){
      this.y=o.y+.3;this.vy=14.2;this.st='air';this.air=0;this.frog=.42;o.hit=this.t;this.padN=(this.padN||0)+1;
      this.gain(.06);this.vx=Math.max(this.vx,8.8);this.emit('pad',{n:this.padN});return}
  }
  onLamp(o){this.y=o.y;this.vy=o.last?17:LAMP;this.air=0;this.hop2=0;this.slamT=0;this.glideT=0;this.hops=0;if(o.last)this.vx=this.sp=this.target()+3;this.gain(.08);this.light(o,1)}
  // how far down you are lost
  deep(g){return g.back&&g.back.kind==='R'?this.c.line(g.back,this.x)-3.4:g.y-PIT}
  // fallen in a canyon: a giant throws you out of it, and a railway gives you your cart back on the far side of the hole
  missed(L,g){if(L.kind!=='R'){this.toss(L);return}const h=L.holes.filter(q=>q.a<this.x+1).pop();if(h&&!this.pow){this.pow='cart';this.end=L.b;this.powMax=(L.b-L.a)/22;this.powT=1}this.rescue(h?{b:Math.max(h.b,this.x+4),back:L}:g)}
  rescue(g){
    // paper springs back: a crumpled ball bounces up on to the next stone or lantern, or to the far side if there is none, and time is lost
    const o=this.c.things.find(q=>q.t==='lamp'&&!q.lit&&q.x>this.x+3&&q.x<g.b);
    const L=this.c.ledges.find(q=>q.a>=g.a-1&&q.b<=g.b+1&&q.b>this.x+3.4&&'SPFM'.includes(q.kind||'-')&&!q.gone),tx=o?o.x:L?Math.max(L.a+Math.min(1.8,(L.b-L.a)*.4),this.x+1.6):g.b+2.6,T=Math.min(1.7,Math.max(o||L?.95:1.2,(tx-this.x)/16)),ty=o?o.y+.2:L?this.c.top(L,tx)+.2:(g.back&&g.back.kind==='R'?this.c.line(g.back,tx):this.c.h(tx))+.2;
    this.perch=o||L||null;this.st='ball';this.up=true;this.ballT=T+.15;this.vx=(tx-this.x)/T;this.vy=(ty-this.y)/T+.5*G*T;this.bite();this.inv=1.8;this.hits++;this.drop();this.streak=0;
    this.emit('fall');this.slip();
  }
  // every mistake lets the scissors gain on you
  bite(){if(this.x>this.chase+50&&this.x-this.sx>5)this.sx=Math.min(this.x-3.5,this.sx+4)}
  // every mistake costs one crane. Lose the last one and the run is over
  slip(){this.lose(1);if(this.flock<=0){this.over=true;this.st='end';this.emit('end')}}
  lose(n){n=Math.min(n,this.flock);if(n>0){this.flock-=n;this.emit('lose',{n})}}
  touch(){
    const c=this.c,cy=this.y+(this.st==='water'?0:.6);
    const rr=this.st==='water'?1.25:1.2;
    for(let i=0;i<c.stars.length;i++){const s=c.stars[i];if(s.got||s.x>this.x+5)continue;if(s.x<this.x-5)continue;
      let dx=s.x-this.x-.2,dy=s.y-cy;const mg=this.gold>0||this.pow?30:[0,4,7,11,16,24][this.lv.magnet];if(mg&&dx*dx+dy*dy<mg){s.x-=dx*.075;s.y-=dy*.075;dx*=.925;dy*=.925}
      if(dx*dx+dy*dy<rr*rr+(this.form==='wings'?.5:0)){s.got=1;this.stars++;this.combo++;this.comboT=1.5;if(!this.pow)this.gain(.021);
        this.emit('star',{sx:s.x,sy:s.y,n:this.combo});
        this.toward+=(this.pow?.34:1);if(this.toward>=(this.S?NEST[this.S.w]:60+(this.x/12)*(1+.12*this.lv.magnet))){this.toward=0;this.cranes++;this.flock=Math.min(Math.max(5,(this.opt.flock||4)+1),7,this.flock+1);this.emit('crane',{n:this.cranes})}}}
    for(const o of c.things){
      if(o.t==='drift'&&!o.got&&!this.pow&&this.x>=o.x&&this.x<o.end-40&&(this.st==='ground'||this.st==='air')){o.got=1;this.great('snow',o)}
      if(o.t==='lamp'&&!o.lit&&this.pow&&Math.abs(o.x-this.x)<2.4&&Math.abs(o.y-this.y)<5)this.light(o,0);
      if(this.pow==='snow'){if(!o.dead&&(o.t==='spike'||o.t==='bug'||o.t==='man')&&o.x<this.x+this.R*.75&&o.x>this.x-3&&this.y<c.h(o.x)+3){o.dead=o.t==='spike'?1:this.t;if(o.t==='man')this.emit('man',{o,n:++this.men});else this.emit('smash',{o})}if(o.t==='spike'||o.t==='bug')continue}
      if(o.t==='man'&&!o.dead&&Math.abs(o.x-this.x)<1&&this.y<c.h(o.x)+1.9*o.s&&this.st!=='carry'){o.dead=this.t;this.emit('man',{o,n:1})}
      if(o.t==='coin'&&!o.got){const dx=o.x-this.x,dy=o.y-cy;if(dx*dx+dy*dy<(this.gold>0||this.pow?5:2.7)){o.got=1;this.coins[o.i]=1;this.gain(.2);this.emit('coin',{o,n:this.coins[0]+this.coins[1]+this.coins[2]})}}
      if(o.t==='goal'&&!this.done&&this.x>o.x){this.done=true;this.time=this.t;if(this.pow)this.settle();this.emit('finish')}
      if(o.t==='fold'&&!o.done&&this.x>o.x){o.done=1;this.world=o.w;this.emit('world',{w:o.w})}
      if(o.t==='flag'&&!o.got&&this.x>=o.x){o.got=1;const n=Math.min(1,(this.opt.flock||4)-this.flock);for(let i=0;i<n;i++){this.flock++;this.emit('crane',{n:this.flock,quiet:1})}this.emit('flag',{o})}
      if(o.t==='gift'&&!o.got&&!this.pow&&this.st!=='carry'&&this.st!=='loop'){const dx=o.x-this.x,dy=o.y-cy;if(dx*dx+dy*dy<3||o.sure&&dx<0){o.got=1;this.great(o.k)}}
      if(o.t==='bug'&&!o.dead&&o.x<this.x+26&&o.x>this.x-6){
        o.x-=o.v/120;if(c.gapAt(o.x-o.v*.5)||c.lakeAt(o.x-o.v*.9))o.v*=-1;
        o.y=c.h(o.x)+(o.w===3?1.25+.45*Math.sin(this.t*2.6+o.id):0);
        const dx=Math.abs(o.x-this.x),dy=this.y-o.y;
        if(this.st==='carry'||this.st==='loop'||this.st==='ball'||this.st==='water')continue;
        if((this.gold>0||this.pow||this.roll>0||this.slamT)&&dx<1.5&&dy<1.8&&dy>-1.8){o.dead=this.t;this.emit('smash',{o})}
        else if(this.st==='air'&&this.vy<.5&&dx<1.2&&dy>.12&&dy<1.35){
          // land on its back: up you go again, and higher if you hold
          o.dead=this.t;this.hops++;this.hop2=0;this.vy=this.held?13.4:11.2;this.vx=Math.min(26,Math.max(this.vx,11)+.8);this.air=.1;this.coy=0;this.gain(.10+.03*Math.min(this.hops,5));this.toward+=Math.min(this.hops,4);this.emit('bop',{n:this.hops,o})}
        else if(this.inv<=0&&dx<.62&&dy<.7&&dy>-.9){
          // creatures never hurt: run into one and it rolls away, and you hop over it a little slower
          o.dead=this.t;this.hops=0;this.st='air';this.air=.2;this.coy=0;this.vy=6.4;this.vx=this.sp=Math.max(8,this.vx*.72);this.flow=0;this.emit('nudge',{o})}
      }
      if(o.t==='dash'&&!o.used&&this.st==='ground'&&Math.abs(o.x-this.x)<1){o.used=1;this.sp=this.target()+6;this.boost=1.2;this.gain(.1);this.dashes=(this.dashes||0)+1;this.emit('dash')}
      if(o.t==='loop'&&!o.used&&this.st==='ground'&&!this.pow&&this.x>=o.x&&this.x<o.x+.8){o.used=1;this.st='loop';this.lp=o;this.la=.02;this.emit('loopin')}
      if(o.t==='hang'&&!o.near&&this.x>o.b){o.near=1;if(!o.dead&&this.y<o.y&&this.inv<=0){this.gain(.08);this.emit('under')}}
      if(o.t==='hang'&&!o.dead&&this.x>o.a&&this.x<o.b&&this.y<o.y+.9&&this.y+1.65-(1-this.kind)*.7>o.y&&this.st==='air'){
        const horn=this.pet==='stag'&&this.guard<=0&&!(this.gold>0||this.pow)&&this.inv<=0;if(horn){this.guard=8;this.emit('horn')}
        if(horn||this.gold>0||this.pow||this.roll>0||this.slamT){o.dead=this.t;this.emit('smash',{o});continue}
        if(this.inv<=0){this.hits++;this.st='ball';this.up=false;this.ballT=.95;this.vx=Math.max(4,this.vx*.42);this.vy=-4;this.inv=1.7;this.streak=0;this.drop();this.bite();this.emit('crumple',{hang:1});this.slip()}}
      if(o.t==='spike'&&!o.dead&&this.inv<=0&&this.st!=='carry'&&this.st!=='ball'){
        const kd=this.kind,oy=c.h(o.x)+.45,top=(o.tall?2.25:.42)-(1-kd)*.6;
        if(Math.abs(o.x-this.x)<.5*kd&&this.y<oy+top&&this.y>oy-1.4){
          o.dead=1;const horn=this.pet==='stag'&&this.guard<=0&&!(this.gold>0||this.pow);if(horn){this.guard=8;this.emit('horn')}if(horn||this.gold>0||this.pow||this.roll>0||this.slamT){if(this.roll>0)this.gain(.08);this.vx=this.sp=Math.min(28,this.vx+1);this.emit('smash',{o});continue}
          this.hits++;this.st='ball';this.up=false;this.ballT=.95;this.vx=Math.max(4,this.vx*.42);this.vy=7;this.inv=1.7;this.streak=0;this.drop();this.bite();this.emit('crumple');this.slip();
        }
        else if(!o.near&&this.x>o.x+.2&&this.x<o.x+1&&this.y>oy+top-.42&&this.y<oy+top+.6&&this.st==='air'){o.near=1;this.gain(.1);this.emit('near')}
      }
    }
  }
  scissors(dt){
    if(this.opt.calm||this.done||!this.S||!this.S.chase)return; // the scissors come only in the last stage of a world
    if(this.x<this.chase){this.sx=this.x-26;return}
    if(this.st==='loop')return;
    let v=this.sciSpeed();
    this.sx+=v*dt;
    const lead=this.x-this.sx;
    const cap=21-clamp((this.x-400)/2600,0,1)*7;if(lead>cap)this.sx+=(lead-cap)*Math.min(1,dt*(this.pow?.6:3));
    if(lead<1.3&&this.st!=='carry'&&!this.pow){
      if(this.flock>1){const n=1;this.lose(n);this.st='carry';this.carryT=1.7;this.up=false;this.emit('carry',{n});this.sx-=12}
      else this.slip()
    }
  }
  shape(){
    this.frog=(this.frog||0)-1/120;
    let f=this.form;
    if(this.pow&&this.st!=='carry'&&this.st!=='water'){f=this.pow==='snow'?'ball':this.pow==='cart'?'fox':this.pow;this.frog=0}
    else if(this.st==='ball')f='ball';
    else if(this.st==='water')f='fish';
    else if(this.st==='ground'||this.st==='loop')f='fox';
    else if(this.st==='carry')f='fox';
    else if(this.st==='air'){
      if(this.frog>0)f='frog';
      else if(this.held&&this.vy<3)f='wings';
      else if(f==='fish'&&(this.vy>-6))f='fish';
      else if(f==='frog'&&this.vy>1)f='frog';
      else f='fox';
    }
    if((this.roll>0||this.slamT)&&!this.pow&&(this.st==='ground'||this.st==='loop'||this.st==='air'))f='hog';
    if(f!==this.form){this.emit('form',{a:this.form,b:f});this.form=f}
  }
}
// ---- the teacher. The first times something new comes, the page holds still at the right moment until you do the right thing.
// Do it, and it moves on; after that it only comes back if the same thing keeps catching you out
const NEED={tap:2,hold:2,twice:2,bop:2,high:2,glide:1},SAY={tap:'press to jump',hold:'press and hold',twice:'press to jump',bop:'Jump on its back',high:'Press and hold to jump up',glide:'Press and hold to glide'};
class Coach{
  constructor(know,hurt){this.know=know;this.hurt=hurt;this.on=null;this.say='';this.kind=''}
  wants(k){return(this.know[k]||0)<NEED[k]||(this.hurt[k]||0)>=3}
  learnt(k){this.know[k]=(this.know[k]||0)+1;this.hurt[k]=0;this.changed=1}
  hit(g){let b=null;for(const q of g.c.cues)if(q.x<g.x+2&&(!b||q.x>b.x))b=q;if(b&&g.x-b.x<g.vx*3+20){this.hurt[b.k]=(this.hurt[b.k]||0)+1;this.changed=1}this.on=null}
  // what you are about to jump over, in two words
  why(g,e){if(e.k!=='tap'&&e.k!=='hold'&&e.k!=='twice')return'';const a=g.x,b=a+g.vx*.95;for(const o of g.c.things)if(o.t==='spike'&&!o.dead&&o.x>a&&o.x<b)return o.tall?'Tall spikes: ':'Red spikes: ';for(const q of g.c.gaps)if(q.a>a-1&&q.a<b)return'Spikes below: ';return''}
  // true while the page should hold still
  still(g){
    this.say='';if(g.over||g.done||g.pow||g.roll>0||g.gold>0||g.inv>.9||g.st!=='ground'&&g.st!=='air'){if(g.st!=='air')this.on=null;return false}
    const q=this.on;
    if(!q){if(g.st!=='ground')return false;
      for(const e of g.c.cues){if(e.done||!e.o&&e.x>g.x+.3)continue;const x=e.o?e.o.x-.56*(g.vx+1.5):e.x;if(e.o&&(e.o.dead||g.x<x))continue;e.done=1;
        if(g.x-x>g.vx*.13||!this.wants(e.k)||e.o&&e.o.dead)continue;this.on=e;e.up=0;this.lift=g.held;break}
      if(!this.on)return false}
    const e=this.on;
    if(!e.up){if(this.lift&&g.held){this.say='Let go';this.kind='up';return true}this.lift=false;if(g.held||g.buf>0){e.up=1;return false}this.say=this.why(g,e)+SAY[e.k];this.say=this.say[0].toUpperCase()+this.say.slice(1);this.kind=e.k==='tap'||e.k==='bop'||e.k==='twice'?'tap':'hold';return true}
    if(g.st==='air')e.air=1;
    if(e.air&&g.st==='ground'||g.x>e.to+8){this.on=null;this.learnt(e.k);return false}
    if(e.k==='twice'&&!e.two&&g.st==='air'){if(g.hop2){e.two=1;return false}if(g.air>.3){if(g.held){this.say='Let go';this.kind='up'}else{this.say='Press again';this.kind='tap'}return true}}
    if((e.k==='hold'||e.k==='high'||e.k==='glide')&&g.st==='air'&&!g.held&&g.x<e.to){this.say='Keep holding';this.kind='hold';return true}
    return false}
}
root.FoldSim={ZS,GIANT,nod,PIT,Coach,Course,Game,WORLD_LEN,WORLDS,rng,clamp};
})(typeof window!=='undefined'?window:globalThis);
