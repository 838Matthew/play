// Everything that stands still is cut out here once, sheet by sheet, each with its own soft shadow,
// lit edge and paper fibre, and then used as a picture.
(function(root){
'use strict';
const {hex,css,mix,shade}=root.FoldWorlds;
let fibre=null;
function makeFibre(){
  // fibres and tooth of a heavy cartridge paper, grey around the middle, tiles seamlessly
  const n=256,a=new Float32Array(n*n);let k=7;const r=()=>{k=(k*16807)%2147483647;return k/2147483647};
  for(let i=0;i<n*n;i++)a[i]=(r()-.5)*.9;
  const blur=(s,q)=>{const o=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let t=0;for(let j=-q;j<=q;j++)for(let i=-q;i<=q;i++)t+=s[((y+j+n)%n)*n+(x+i+n)%n];o[y*n+x]=t/((2*q+1)**2)}return o};
  const b=blur(a,1),c=blur(b,3),h=new Float32Array(n*n);
  for(let i=0;i<n*n;i++)h[i]=b[i]*1.0+c[i]*3.2;
  for(let f=0;f<520;f++){let x=r()*n,y=r()*n,t=r()*6.28;const L=8+r()*22,s=(r()<.5?-1:1)*.13;for(let i=0;i<L;i++){t+=(r()-.5)*.22;x+=Math.cos(t);y+=Math.sin(t);h[((y|0)+n*4)%n*n+((x|0)+n*4)%n]+=s}}
  const d=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,e=h[i]-h[((y+1)%n)*n+(x+1)%n];const v=Math.max(0,Math.min(255,128+e*150+c[i]*220));d[i*4]=d[i*4+1]=d[i*4+2]=v;d[i*4+3]=255}
  fibre={n,d};
  const cv=document.createElement('canvas');cv.width=cv.height=n;const g=cv.getContext('2d'),im=g.createImageData(n,n);im.data.set(d);g.putImageData(im,0,0);fibre.cv=cv;return fibre}

// a picture out of focus. Safari has no blur for drawings, so this does its own: each line averaged with its neighbours, three times over
function soft(w,h,sig,fn){const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');g.save();fn(g);g.restore();
  const im=g.getImageData(0,0,w,h),d=im.data,r=Math.max(1,Math.round((Math.sqrt(4*sig*sig+1)-1)/2)),n=2*r+1;let a=new Float32Array(w*h*4),b=new Float32Array(w*h*4);
  for(let i=0;i<d.length;i+=4){const q=d[i+3]/255;a[i]=d[i]*q;a[i+1]=d[i+1]*q;a[i+2]=d[i+2]*q;a[i+3]=d[i+3]}
  const pass=(len,lines,step,jump)=>{for(let l=0;l<lines;l++)for(let c=0;c<4;c++){const o=l*jump+c;let t=0;for(let i=0;i<r&&i<len;i++)t+=a[o+i*step];for(let i=0;i<len;i++){if(i+r<len)t+=a[o+(i+r)*step];if(i-r-1>=0)t-=a[o+(i-r-1)*step];b[o+i*step]=t/n}}[a,b]=[b,a]};
  for(let k=0;k<3;k++){pass(w,h,4,w*4);pass(h,w,w*4,4)}
  for(let i=0;i<d.length;i+=4){const q=a[i+3]/255;d[i+3]=a[i+3]+.5;if(q>.002){d[i]=a[i]/q+.5;d[i+1]=a[i+1]/q+.5;d[i+2]=a[i+2]/q+.5}}
  g.putImageData(im,0,0);return cv}

class Atlas{
  // cut one picture; true when they are all done
  step(){if(this.jobs&&this.jobs.length){this.jobs.shift()();return !this.jobs.length}return true}
  // the rows above this line are finished
  get done(){return this.jobs&&this.jobs.length?this.y:this.s}
  constructor(size,ppu){this.cv=document.createElement('canvas');this.cv.width=this.cv.height=size;this.g=this.cv.getContext('2d');this.s=size;this.p=ppu;this.x=2;this.y=2;this.row=0;this.at={};this.jobs=null}
  // draw a picture w by h units; its origin sits ox,oy units from the bottom left
  add(name,w,h,ox,oy,fn,blur){if(this.jobs){const sh=SH,p=this.p;this.jobs.push(()=>{const j=this.jobs;this.jobs=null;P=p;SH=sh;this.add(name,w,h,ox,oy,fn,blur);this.jobs=j});return}
    const pw=Math.ceil(w*this.p),ph=Math.ceil(h*this.p);
    if(this.x+pw+2>this.s){this.x=2;this.y+=this.row+3;this.row=0}
    if(this.y+ph>this.s)console.warn('atlas full at',name);
    const g=this.g;g.save();g.beginPath();g.rect(this.x,this.y,pw,ph);g.clip();if(blur)g.drawImage(soft(pw,ph,blur*this.p,q=>{q.translate(ox*this.p,ph-oy*this.p);q.scale(this.p,-this.p);fn(q)}),this.x,this.y);else{g.translate(this.x+ox*this.p,this.y+ph-oy*this.p);g.scale(this.p,-this.p);fn(g)}g.restore();
    this.at[name]={u0:this.x/this.s,v0:this.y/this.s,u1:(this.x+pw)/this.s,v1:(this.y+ph)/this.s,w,h,ox,oy};this.x+=pw+3;this.row=Math.max(this.row,ph)}
}
let P=80,SH='#4a3b52';
// one sheet of paper
function cut(g,path,col,o){
  o=o||{};const c=typeof col==='string'?hex(col):col;
  g.save();g.beginPath();path(g);
  if(o.sh!==0){g.shadowColor=css(hex(SH),o.a||.42);g.shadowBlur=(o.sh||.16)*P;g.shadowOffsetX=.045*P;g.shadowOffsetY=.07*P}
  g.fillStyle=css(c);g.fill(o.rule||'nonzero');g.shadowColor='transparent';
  g.clip(o.rule||'nonzero');
  // light falls from the upper left
  const b=o.box||[-2,0,2,4];const gr=g.createLinearGradient(b[0],b[3],b[2],b[1]);gr.addColorStop(0,'rgba(255,252,240,.20)');gr.addColorStop(.5,'rgba(255,255,255,0)');gr.addColorStop(1,css(hex(SH),.16));g.fillStyle=gr;g.fillRect(b[0]-3,b[1]-3,b[2]-b[0]+6,b[3]-b[1]+6);
  g.globalCompositeOperation='overlay';g.globalAlpha=.30;const pt=g.createPattern(fibre.cv,'repeat');pt.setTransform(new DOMMatrix([.75/P,0,0,.75/P,(c[0]*7)%1,(c[1]*9)%1]));g.fillStyle=pt;g.fillRect(b[0]-3,b[1]-3,b[2]-b[0]+6,b[3]-b[1]+6);
  g.globalCompositeOperation='source-over';g.globalAlpha=1;
  // the cut edge catches the light
  g.beginPath();path(g);g.lineJoin='round';g.lineWidth=.045;g.strokeStyle='rgba(255,253,244,.42)';g.stroke();
  g.restore();
}
const poly=p=>g=>{p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath()};
function rnd(s){return()=>{s=(s*16807)%2147483647;return s/2147483647}}
function blob(cx,cy,rx,ry,n,wob,seed){const r=rnd(seed*77+13),q=[];for(let i=0;i<n;i++){const a=i/n*6.283+.2,k=1+(r()-.5)*wob;q.push([cx+Math.cos(a)*rx*k,cy+Math.sin(a)*ry*k])}
  return g=>{for(let i=0;i<n;i++){const a=q[(i+n-1)%n],b=q[i],c=q[(i+1)%n],d=q[(i+2)%n];if(!i)g.moveTo(b[0],b[1]);g.bezierCurveTo(b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6,c[0],c[1])}g.closePath()}}
const scallop=(cx,cy,rx,ry,n,d)=>g=>{for(let i=0;i<=n;i++){const a=i/n*6.283,am=(i-.5)/n*6.283;const x=cx+Math.cos(a)*rx,y=cy+Math.sin(a)*ry;if(!i)g.moveTo(x,y);else g.quadraticCurveTo(cx+Math.cos(am)*rx*(1+d),cy+Math.sin(am)*ry*(1+d),x,y)}g.closePath()};
const leaf=(x,y,l,w,a)=>g=>{const c=Math.cos(a),s=Math.sin(a),p=(u,v)=>[x+c*u-s*v,y+s*u+c*v];const A=p(0,0),B=p(l,0),q=p(l*.38,w),r=p(l*.38,-w);g.moveTo(...A);g.quadraticCurveTo(...q,...B);g.quadraticCurveTo(...r,...A);g.closePath()};
const trunk=(x,w,h,lean)=>g=>{g.moveTo(x-w,-.4);g.quadraticCurveTo(x-w*.5,h*.5,x-w*.35+(lean||0),h);g.lineTo(x+w*.35+(lean||0),h);g.quadraticCurveTo(x+w*.6,h*.5,x+w,-.4);g.closePath()};
const slit=(g,p,w,c)=>{g.save();g.beginPath();p(g);g.lineWidth=w;g.lineCap='round';g.strokeStyle=c;g.stroke();g.restore()};

const T={
 round(g,c,s,_,K){const r=rnd(s+9),d=css(hex(c[5]));
  slit(g,g=>{g.moveTo(0,-.35);g.quadraticCurveTo(-.10,1.2,.02,2.3);g.moveTo(-.02,1.25);g.quadraticCurveTo(.35,1.75,.85,2.35);g.moveTo(-.04,1.55);g.quadraticCurveTo(-.4,1.95,-.85,2.4)},.20,d);
  // a crown of clumps, the far ones darker, each clump cut from two sheets
  K=K||[[.92,2.55,.80],[-.95,2.60,.78],[.0,2.75,.98],[.55,3.45,.86],[-.58,3.50,.86],[-.02,3.95,.80]];
  for(const q of K)cut(g,scallop(q[0],q[1],q[2],q[2]*.92,9,.22),c[0],{sh:.17,box:[q[0]-1,q[1]-1,q[0]+1,q[1]+1]});
  for(const q of K)cut(g,scallop(q[0]-q[2]*.16,q[1]+q[2]*.18,q[2]*.68,q[2]*.60,8,.24),c[1],{sh:.10,box:[q[0]-1,q[1]-1,q[0]+1,q[1]+1]});
  for(const q of K.slice(2))cut(g,scallop(q[0]-q[2]*.28,q[1]+q[2]*.32,q[2]*.38,q[2]*.32,7,.26),c[2],{sh:.07,box:[q[0]-1,q[1]-1,q[0]+1,q[1]+1]});
  for(let i=0;i<13;i++){const A=i*.4833+r()*.3,R=.95+r()*.45,x=Math.cos(A)*R*1.05,y=3.15+Math.sin(A)*R*.92;cut(g,leaf(x,y,.30,.11,A+(r()-.5)*1.4),i%3?c[2]:c[1],{sh:.05})}},
 leaf(g,c,s){cut(g,trunk(0,.10,1.0),c[5]);const p=g=>{g.moveTo(0,.7);g.bezierCurveTo(1.25,1.5,.95,3.6,0,5.0);g.bezierCurveTo(-.95,3.6,-1.25,1.5,0,.7);g.closePath()};
  cut(g,p,c[0],{sh:.24,box:[-1,.7,1,5]});cut(g,g=>{g.moveTo(0,1.0);g.bezierCurveTo(-.9,1.7,-.7,3.5,0,4.6);g.closePath()},c[1],{sh:.05});
  for(let i=0;i<5;i++){const y=1.5+i*.55,w=.62-i*.085;cut(g,leaf(0,y,w,.09,.85),c[2],{sh:.05});cut(g,leaf(0,y+.1,w,.09,2.3),c[2],{sh:.05})}},
 blossom(g,c,s){const r=rnd(s+5);slit(g,g=>{g.moveTo(0,-.3);g.quadraticCurveTo(.1,1.3,-.15,2.2);g.lineTo(-.7,3.2);g.moveTo(-.1,1.8);g.quadraticCurveTo(.4,2.4,.9,3.0);g.moveTo(-.12,2.2);g.lineTo(.2,3.4)},.17,css(hex(c[5])));
  for(const q of[[-.85,3.0,.85],[.85,2.95,.8],[.05,3.6,.98]])cut(g,scallop(q[0],q[1],q[2],q[2]*.82,8,.36),c[3],{sh:.2});
  for(const q of[[-.95,3.15,.55],[.75,3.1,.5],[-.05,3.8,.64]])cut(g,scallop(q[0],q[1],q[2],q[2]*.8,7,.4),c[4]);
  for(let i=0;i<9;i++)cut(g,scallop((r()-.5)*2.4,2.7+r()*1.4,.11,.11,5,.6),'#fffaf0',{sh:.05})},
 pine(g,c,s,snow){cut(g,trunk(0,.13,1),c[5]);for(let i=0;i<5;i++){const y=.55+i*.78,w=1.35-i*.23,h=1.35;
   const p=g=>{g.moveTo(-w,y);for(let k=0;k<5;k++){const x0=-w+2*w*k/5,x1=-w+2*w*(k+1)/5;g.quadraticCurveTo((x0+x1)/2,y-.2,x1,y+(k===4?0:.05))}g.quadraticCurveTo(w*.32,y+h*.42,0,y+h);g.quadraticCurveTo(-w*.32,y+h*.42,-w,y);g.closePath()};
   cut(g,p,i%2?c[1]:c[0],{sh:.16,box:[-w,y,w,y+h]});
   if(snow)cut(g,g=>{g.moveTo(-w*.62,y+h*.28);g.quadraticCurveTo(-w*.3,y+h*.16,-.05,y+h*.36);g.quadraticCurveTo(w*.25,y+h*.2,w*.5,y+h*.36);g.quadraticCurveTo(w*.22,y+h*.52,0,y+h);g.quadraticCurveTo(-w*.28,y+h*.5,-w*.62,y+h*.28);g.closePath()},c[2],{sh:.08})}},
 umbrella(g,c,s){slit(g,g=>{g.moveTo(-.1,-.3);g.quadraticCurveTo(.25,1.6,-.05,3.0);g.moveTo(.08,1.9);g.quadraticCurveTo(.5,2.6,1.0,3.0);g.moveTo(.05,2.2);g.lineTo(-.8,3.0)},.18,css(hex(c[5])));
  cut(g,g=>{g.moveTo(-1.9,3.0);g.bezierCurveTo(-1.8,4.2,1.9,4.4,2.0,3.05);g.bezierCurveTo(1.2,2.75,.6,3.05,0,2.85);g.bezierCurveTo(-.7,2.7,-1.2,3.1,-1.9,3.0);g.closePath()},c[0],{sh:.24});
  cut(g,g=>{g.moveTo(-1.5,3.25);g.bezierCurveTo(-1.2,4.1,1.1,4.25,1.5,3.35);g.bezierCurveTo(.7,3.15,-.6,3.45,-1.5,3.25);g.closePath()},c[1]);cut(g,g=>{g.moveTo(-1.0,3.5);g.bezierCurveTo(-.7,4.05,.6,4.15,.9,3.65);g.bezierCurveTo(.3,3.5,-.4,3.7,-1.0,3.5);g.closePath()},c[2])},
 palm(g,c,s){slit(g,g=>{g.moveTo(0,-.3);g.bezierCurveTo(.05,1.5,.3,2.6,.7,3.7)},.2,css(hex(c[5])));for(const q of[[2.9,1.7],[2.35,1.6],[1.7,1.3],[.95,1.5],[.3,1.7],[-.25,1.5],[3.5,1.45]]){cut(g,g=>{const a=q[0],L=q[1],x=.7,y=3.7,ex=x+Math.cos(a)*L,ey=y+Math.sin(a)*L-.45;g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*L*.5,y+Math.sin(a)*L*.7+.35,ex,ey);g.quadraticCurveTo(x+Math.cos(a)*L*.5,y+Math.sin(a)*L*.6-.1,x,y);g.closePath()},q[0]>1.5?c[0]:c[1],{sh:.14})}},
 reeds(g,c,s){const r=rnd(s+3);for(let i=0;i<9;i++){const x=(i-4)*.17,h=1.3+r()*1.3,l=(r()-.5)*.7;cut(g,g=>{g.moveTo(x-.06,-.3);g.quadraticCurveTo(x+l*.2,h*.6,x+l,h);g.quadraticCurveTo(x+l*.3+.12,h*.5,x+.08,-.3);g.closePath()},c[i%3],{sh:.1});if(i%3===1)cut(g,g=>{g.ellipse(x+l*.8,h*.93,.09,.3,-l*.35,0,6.3)},'#a07a4e',{sh:.06})}}, // brown, never red: red near the road means harm

 maple(g,c,s){T.round(g,[c[0],c[1],c[2],c[3],c[4],c[5]],s,0,[[1.18,2.75,.72],[-1.20,2.80,.74],[.42,2.85,.92],[-.48,2.95,.94],[.72,3.55,.78],[-.80,3.62,.72],[-.02,3.95,.86]])},
 bare(g,c,s,snow){const b=[];const go=(x,y,a,l,w,d)=>{const X=x+Math.cos(a)*l,Y=y+Math.sin(a)*l;b.push([x,y,X,Y,w]);if(d>0){go(X,Y,a+.42,l*.72,w*.66,d-1);go(X,Y,a-.38,l*.76,w*.66,d-1)}};go(0,-.3,1.6,1.6,.2,4);
  g.save();g.lineCap='round';g.shadowColor=css(hex(SH),.35);g.shadowBlur=.12*P;g.shadowOffsetX=.04*P;g.shadowOffsetY=.05*P;g.strokeStyle=css(hex(c[5]));for(const q of b){g.lineWidth=q[4];g.beginPath();g.moveTo(q[0],q[1]);g.lineTo(q[2],q[3]);g.stroke()}g.restore();
  b.filter(q=>q[4]<.07).forEach((q,i)=>{if(i%2===0)cut(g,snow?blob(q[2],q[3],.13,.1,5,.2,i+1):leaf(q[2],q[3],.34,.15,i),snow?c[2]:c[(i>>1)%3],{sh:.05})})},
 house(g,c,s,w,o){const H=o.h||2.2,B=o.b||.95;if(!o.lit){cut(g,poly([[B*.38,H+.1],[B*.38,H+1.25],[B*.68,H+1.25],[B*.68,H+.1]]),shade(o.roof,-.12),{sh:.1});cut(g,poly([[B*.32,H+1.20],[B*.32,H+1.34],[B*.74,H+1.34],[B*.74,H+1.20]]),o.roof,{sh:.05})}cut(g,poly([[-B,-.4],[-B,H],[0,H+(o.r||1.0)],[B,H],[B,-.4]]),o.wall,{sh:.22,box:[-B,0,B,H+1]});
  cut(g,poly([[-B-.22,H-.12],[0,H+(o.r||1.0)+.16],[B+.22,H-.12],[B+.08,H-.26],[0,H+(o.r||1)-.12],[-B-.08,H-.26]]),o.roof,{sh:.12});
  if(!o.lit){const door=shade(o.roof,-.25),pane='#ffe0a0',fr='#fffaf0';cut(g,g=>{g.moveTo(-.24,-.4);g.lineTo(-.24,.62);g.quadraticCurveTo(0,.92,.24,.62);g.lineTo(.24,-.4);g.closePath()},fr,{sh:.06});cut(g,g=>{g.moveTo(-.17,-.4);g.lineTo(-.17,.58);g.quadraticCurveTo(0,.80,.17,.58);g.lineTo(.17,-.4);g.closePath()},door,{sh:.05});cut(g,g=>g.arc(.09,.24,.035,0,6.3),pane,{sh:0});
    for(const x of[-.72,.72]){cut(g,poly([[x-.24,.34],[x-.24,.94],[x+.24,.94],[x+.24,.34]]),fr,{sh:.07});for(const u of[-.10,.10])for(const v of[.52,.76])cut(g,poly([[x+u-.08,v-.10],[x+u-.08,v+.10],[x+u+.08,v+.10],[x+u+.08,v-.10]]),pane,{sh:.02});for(const u of[-1,1])cut(g,poly([[x+u*.25,.32],[x+u*.25,.96],[x+u*.38,.94],[x+u*.38,.34]]),o.roof,{sh:.05})}
    cut(g,g=>g.arc(0,H+.28,.22,0,6.3),fr,{sh:.06});cut(g,g=>g.arc(0,H+.28,.145,0,6.3),pane,{sh:.03});return}
  const lit=o.lit;for(let y=.75;y<H-.35;y+=.82)for(const x of B>1.1?[-.66,0,.66]:[-.42,.42]){if(lit){g.save();const q=g.createRadialGradient(x,y+.2,0,x,y+.2,.6);q.addColorStop(0,'rgba(255,205,110,.55)');q.addColorStop(1,'rgba(255,205,110,0)');g.fillStyle=q;g.fillRect(x-.6,y-.4,1.2,1.2);g.restore()}cut(g,g=>{g.moveTo(x-.15,y);g.lineTo(x-.15,y+.34);g.quadraticCurveTo(x,y+.56,x+.15,y+.34);g.lineTo(x+.15,y);g.closePath()},lit?((x*7+y*5+s)%3>.8?'#ffdc8c':shade(o.wall,-.4)):shade(o.wall,-.32),{sh:.04})}},
 light(g,c,s,w){cut(g,poly([[-.62,-.4],[-.40,3.6],[.40,3.6],[.62,-.4]]),w.wall,{sh:.24});for(let i=0;i<3;i++){const y=.5+i*1.1,a=.6-.2*(y/3.6)-.02,b=.6-.2*((y+.55)/3.6)-.02;cut(g,poly([[-a,y],[-b,y+.55],[b,y+.55],[a,y]]),w.roof,{sh:.04})}cut(g,poly([[-.55,3.55],[-.55,3.72],[.55,3.72],[.55,3.55]]),shade(w.roof,-.3));cut(g,poly([[-.3,3.7],[-.3,4.3],[.3,4.3],[.3,3.7]]),'#ffe9b0',{sh:.05});cut(g,poly([[-.46,4.25],[0,4.85],[.46,4.25]]),w.roof)},
 mill(g,c,s,w){cut(g,poly([[-.75,-.4],[-.45,2.7],[.45,2.7],[.75,-.4]]),w.wall,{sh:.24});cut(g,g=>{g.moveTo(-.56,2.6);g.quadraticCurveTo(0,3.8,.56,2.6);g.closePath()},w.roof);cut(g,g=>{g.moveTo(-.2,-.4);g.lineTo(-.2,.55);g.quadraticCurveTo(0,.8,.2,.55);g.lineTo(.2,-.4);g.closePath()},shade(w.wall,-.4),{sh:.04});for(const q of[[-.02,1.15,.13],[.03,1.85,.11]])cut(g,g=>g.arc(q[0],q[1],q[2],0,6.3),shade(w.wall,-.4),{sh:.04});for(let i=0;i<3;i++){const y=.95+i*.62,e=.75-.3*(y/2.7)*.98;slit(g,g=>{g.moveTo(-e+.06,y);g.lineTo(-e+.34,y+.03);g.moveTo(e-.30,y-.05);g.lineTo(e-.07,y-.03)},.035,css(shade(w.wall,-.16)))}}
};
function bush(g,c,s){const B=q=>({sh:.12,box:[q[0]-1,q[1]-.7,q[0]+1,q[1]+.7]}),K=[[-.62,.16,.58,.56],[.64,.14,.56,.52],[.02,.34,.74,.70]];
  for(const q of K)cut(g,scallop(q[0],q[1],q[2],q[3],8,.24),c[0],B(q));for(const q of K)cut(g,scallop(q[0]-.07,q[1]+.10,q[2]*.64,q[3]*.60,7,.26),c[1],B(q));for(const q of[[-.62,.52],[.10,.86],[.58,.44],[-.18,.52],[.86,.22]])cut(g,leaf(q[0],q[1],.26,.10,s+q[0]*3),c[2],{sh:.05});}
// ---- under the ground: rooms cut into the sheet, and who or what is in them
const room=(g,c,rx,ry,s,warm)=>{const p=blob(0,0,rx,ry,9,.20,s),dk=shade(c[4],-.42);
  g.save();g.beginPath();p(g);g.fillStyle=css(dk);g.fill();g.clip();
  if(warm){const q=g.createRadialGradient(.2,0,0,.2,0,rx);q.addColorStop(0,'rgba(255,200,112,.62)');q.addColorStop(1,'rgba(255,170,90,0)');g.fillStyle=q;g.fillRect(-rx*1.3,-ry*1.3,rx*2.6,ry*2.6)}
  // the thickness of the paper above throws its shadow into the hole
  g.shadowColor='rgba(20,10,30,.75)';g.shadowBlur=.34*P;g.shadowOffsetX=.10*P;g.shadowOffsetY=.2*P;g.beginPath();g.rect(-6,-6,12,12);p(g);g.fillStyle=css(dk);g.fill('evenodd');g.restore();
  g.beginPath();p(g);g.lineWidth=.075;g.strokeStyle=css(shade(c[0],.35),.9);g.stroke();
  cut(g,g=>{g.moveTo(-rx*.80,-ry*.52);g.quadraticCurveTo(0,-ry*.42,rx*.80,-ry*.55);g.quadraticCurveTo(rx*.4,-ry*.98,0,-ry*.96);g.quadraticCurveTo(-rx*.45,-ry*.98,-rx*.80,-ry*.52);g.closePath()},shade(c[3],-.12),{sh:.08})};
const IN={
 sleeper(g,q){const[a,b,ear,cap]=q; // curled up, tail round the nose
  cut(g,g=>{g.ellipse(0,.02,.92,.60,0,0,6.3)},a,{sh:.16,box:[-1,-.6,1,.6]});if(ear==='long')for(const x of[.30,.52])cut(g,leaf(x,.18,.95,.13,2.35+x*.3),a,{sh:.08});else if(ear==='round')for(const x of[.28,.74])cut(g,g=>g.arc(x,.34,.17,0,6.3),a,{sh:.06});else for(const x of[.26,.62])cut(g,poly([[x-.14,.22],[x+.02,.62],[x+.18,.24]]),a,{sh:.06});
  cut(g,g=>{g.ellipse(.52,.0,.46,.37,-.12,0,6.3)},shade(a,.12),{sh:.10,box:[0,-.4,1,.4]});cut(g,g=>{g.ellipse(.74,-.10,.22,.16,-.1,0,6.3)},b,{sh:.03});cut(g,g=>g.arc(.90,-.05,.055,0,6.3),'#3a2530',{sh:0});
  slit(g,g=>{g.moveTo(.42,.02);g.quadraticCurveTo(.52,-.07,.62,.02)},.045,'#3a2530');cut(g,g=>{g.moveTo(-.86,.02);g.quadraticCurveTo(-.5,-.62,.52,-.42);g.quadraticCurveTo(.62,-.30,.40,-.24);g.quadraticCurveTo(-.2,-.32,-.62,.12);g.closePath()},b,{sh:.08});
  if(cap){cut(g,g=>{g.moveTo(.22,.26);g.quadraticCurveTo(.5,.95,-.35,.98);g.quadraticCurveTo(.05,.7,.0,.1);g.closePath()},cap,{sh:.08});cut(g,scallop(-.38,.95,.13,.13,6,.4),'#fffaf0',{sh:.05})}},
 shell(g,q){cut(g,blob(0,0,.86,.80,10,.05,4),q[0],{sh:.16,box:[-1,-1,1,1]});const R=a=>.78*Math.exp(-a*.16);slit(g,g=>{for(let i=0;i<110;i++){const a=i*.15,r=R(a);const x=Math.cos(-a+.4)*r,y=Math.sin(-a+.4)*r;i?g.lineTo(x,y):g.moveTo(x,y)}},.055,css(shade(q[0],-.36)));for(let i=0;i<17;i++){const a=i*.40,r=R(a),i2=R(a+6.283);const c=Math.cos(-a+.4),s=Math.sin(-a+.4);slit(g,g=>{g.moveTo(c*r*.96,s*r*.96);g.quadraticCurveTo(c*(r+i2)*.5+s*.05,s*(r+i2)*.5-c*.05,c*i2,s*i2)},.03,css(shade(q[0],-.22)))}},
 store(g,q){const r=rnd(q[1]);for(let i=0;i<9;i++){const row=i<4?0:i<7?1:2,n=[4,3,2][row],k=i-[0,4,7][row],x=(k-(n-1)/2)*.46,y=-.42+row*.34;if(q[0]==='acorn'){cut(g,g=>{g.ellipse(x,y,.19,.22,0,0,6.3)},'#d79a5a',{sh:.07});cut(g,g=>{g.ellipse(x,y+.13,.23,.11,0,0,6.3)},'#8a5a44',{sh:.03})}else{const C=['#e07a3a','#cf5a4a','#e9b04e'][i%3];cut(g,scallop(x,y,.25,.20,7,.22),C,{sh:.07});cut(g,leaf(x,y+.16,.24,.07,1.2+r()),'#7f9a5a',{sh:.02})}}},
 chest(g){cut(g,g=>{for(let i=0;i<9;i++){const x=(i-4)*.18,y=.12+.16*Math.cos(x*1.6);g.moveTo(x+.16,y);g.arc(x,y,.16,0,6.3)}},'#f8c95e',{sh:.05});cut(g,poly([[-.86,-.55],[-.92,.12],[.92,.12],[.86,-.55]]),'#9a5a48',{sh:.14,box:[-1,-.6,1,.2]});cut(g,poly([[-.94,.10],[-.98,.30],[-.70,.86],[.62,.92],[.98,.34],[.94,.10],[.80,.32],[-.80,.28]]),'#b4694f',{sh:.12});for(const x of[-.56,.56])cut(g,poly([[x-.08,-.55],[x-.08,.12],[x+.08,.12],[x+.08,-.55]]),'#f0c05a',{sh:.04});cut(g,g=>g.arc(0,-.12,.13,0,6.3),'#f0c05a',{sh:.05});for(const p of[[-1.2,-.5],[1.15,-.52],[1.38,-.5]])cut(g,g=>g.arc(p[0],p[1],.14,0,6.3),'#f8c95e',{sh:.05})},
 bones(g){const c='#fbf3e2';cut(g,poly([[-1.0,-.03],[-1.0,.05],[.55,.07],[.55,-.05]]),c,{sh:.07});for(let i=0;i<6;i++){const x=-.72+i*.22,h=.20+.06*i;cut(g,poly([[x,-h],[x+.07,-h],[x+.12,h],[x+.05,h]]),c,{sh:.05})}cut(g,poly([[-.95,0],[-1.42,.42],[-1.28,0],[-1.42,-.42]]),c,{sh:.07});cut(g,g=>{g.moveTo(.5,.36);g.quadraticCurveTo(1.2,.40,1.35,-.02);g.lineTo(1.05,-.06);g.lineTo(1.24,-.18);g.quadraticCurveTo(.95,-.42,.5,-.34);g.closePath()},c,{sh:.08});cut(g,g=>g.arc(.86,.12,.09,0,6.3),'#5a4456',{sh:0})},
 lamp(g){cut(g,poly([[-1.05,-.55],[-1.05,-.38],[-.10,-.38],[-.10,-.55]]),'#b9617a',{sh:.05});cut(g,poly([[-.95,-.38],[-.95,-.22],[-.2,-.22],[-.2,-.38]]),'#e9b35c',{sh:.05});cut(g,poly([[-.86,-.22],[-.90,-.06],[-.26,-.02],[-.24,-.2]]),'#6f8fbd',{sh:.05});cut(g,poly([[.42,-.56],[.50,-.44],[.66,-.44],[.66,.10],[.76,.10],[.76,-.44],[.92,-.44],[1.0,-.56]]),'#6b4a58',{sh:.05});cut(g,g=>{g.moveTo(.40,.08);g.quadraticCurveTo(.28,.40,.46,.66);g.lineTo(.96,.66);g.quadraticCurveTo(1.14,.40,1.02,.08);g.closePath()},'#ffd27a',{sh:.10});cut(g,g=>{g.ellipse(-.55,.12,.18,.14,0,0,6.3)},'#fbf3e2',{sh:.05})},
 tea(g){// a table laid for two, with a string of flags above it
  slit(g,g=>{g.moveTo(-1.15,.90);g.quadraticCurveTo(0,.72,1.15,.92)},.03,'#fffaf0');for(let i=0;i<6;i++){const x=-.9+i*.36,y=.90-.09*(1-(x/1.15)**2);cut(g,poly([[x-.11,y],[x+.11,y],[x,y-.20]]),['#ef7a43','#fff5e6','#7fb0ae'][i%3],{sh:.05})}
  cut(g,poly([[-.62,-.56],[-.50,-.12],[-.38,-.12],[-.50,-.56]]),'#8a5a44',{sh:.05});cut(g,poly([[.62,-.56],[.50,-.12],[.38,-.12],[.50,-.56]]),'#8a5a44',{sh:.05});cut(g,poly([[-.86,-.14],[-.82,-.02],[.82,-.02],[.86,-.14]]),'#b9785a',{sh:.08});cut(g,poly([[-.70,-.02],[-.70,-.20],[-.47,-.32],[-.23,-.20],[0,-.32],[.23,-.20],[.47,-.32],[.70,-.20],[.70,-.02]]),'#fff5e6',{sh:.05});
  cut(g,g=>g.ellipse(0,.18,.27,.21,0,0,6.3),'#5f93a8',{sh:.08});slit(g,g=>{g.moveTo(-.24,.14);g.quadraticCurveTo(-.50,.18,-.44,.36);g.moveTo(.25,.26);g.quadraticCurveTo(.48,.24,.40,.02)},.075,'#5f93a8');cut(g,g=>g.ellipse(0,.40,.10,.06,0,0,6.3),'#3f7389',{sh:.04});
  for(const x of[-.56,.58]){cut(g,poly([[x-.13,.18],[x+.13,.18],[x+.08,-.01],[x-.08,-.01]]),'#e79a86',{sh:.05})}
  for(const x of[-1.12,1.12])cut(g,g=>{g.ellipse(x,-.44,.26,.13,0,0,6.3)},'#8a9ec4',{sh:.07})},
 nest(g){// three who are always hungry
  for(const q of[[-.42,.16,'#7fa8c0'],[.42,.18,'#7fa8c0'],[0,.30,'#8fb8cc']]){const[x,y,c]=q;cut(g,g=>g.ellipse(x,y,.27,.31,0,0,6.3),c,{sh:.09});cut(g,poly([[x-.13,y+.10],[x,y+.40],[x+.02,y+.10]]),'#f2a23c',{sh:.04});cut(g,poly([[x+.15,y+.10],[x+.03,y+.40],[x+.0,y+.10]]),'#f7bb55',{sh:.04});cut(g,g=>g.arc(x-.14,y+.02,.04,0,6.3),'#2c2430',{sh:0});cut(g,g=>g.arc(x+.15,y+.02,.04,0,6.3),'#2c2430',{sh:0})}
  cut(g,g=>{g.moveTo(-1.0,.10);g.quadraticCurveTo(0,-.16,1.0,.10);g.quadraticCurveTo(.86,-.56,0,-.58);g.quadraticCurveTo(-.86,-.56,-1.0,.10);g.closePath()},'#a97750',{sh:.12});for(let i=0;i<11;i++){const x=-.8+i*.16;slit(g,g=>{g.moveTo(x-.12,-.02-.10*(1-x*x)-.05*(i%3));g.lineTo(x+.30,-.30-.08*(i%2))},.035,i%2?'#cf9d6c':'#7f5638')}},
 gems(g){for(const q of[[-.7,.7,.26,'#8fb6e0',.15],[-.25,1.15,.30,'#b9a2dc',-.05],[.28,.85,.28,'#f0a9bf',.10],[.72,.6,.24,'#9ad3cf',-.2]]){const[x,h,w,c,l]=q,y=-.6;cut(g,poly([[x-w,y],[x-w+l,y+h*.7],[x+l,y+h],[x+w+l,y+h*.66],[x+w,y]]),c,{sh:.10});cut(g,poly([[x-w*.1,y],[x+l,y+h],[x+w+l,y+h*.66],[x+w,y]]),shade(c,-.18),{sh:.02})}}};
const DEN=[
 [['sleeper',['#efe6da','#ffffff','long']],['tea'],['store',['acorn',5]],['nest'],['sleeper',['#7d7488','#e9cfc4','round']]],
 [['chest'],['sleeper',['#9a7a62','#ead7bd','round']],['shell',['#eaa79a']],['bones'],['gems']],
 [['store',['veg',3]],['sleeper',['#6b5563','#e8c6b0','round']],['lamp'],['tea'],['sleeper',['#c98a5a','#f6e6cd','point']]],
 [['lamp'],['sleeper',['#8a86a8','#f3ecf4','round']],['gems'],['tea'],['sleeper',['#5f5a86','#cfc6e6','point']]],
 [['sleeper',['#a97a62','#e8cdb4','round','#c9574c']],['lamp'],['tea'],['store',['acorn',8]],['sleeper',['#f3f5fb','#cfdcf0','long','#5f8f86']]]];
function bakeDens(i,ppu){if(!fibre)makeFibre();const w=root.FoldWorlds.W[i],a=new Atlas(1024,Math.min(ppu,74));P=a.p;SH=w.sh;a.jobs=[];
  for(let k=0;k<3;k++)a.add('r'+k,4.2,3.0,2.1,1.5,g=>room(g,w.ground,1.72,1.12,k*7+i*3+2,k===2));DEN[i].forEach((d,k)=>a.add('v'+k,3.6,2.4,1.7,1.0,g=>IN[d[0]](g,d[1]||[])));a.kinds=DEN[i].map(d=>d[0]);return a}
const SETS=[
 {t0:['round',[4.2,5.4]],t1:['leaf',[3,5.8]],t2:['blossom',[4.4,5.6]],h0:'mill'},
 {t0:['umbrella',[4.8,5]],t1:['palm',[5.4,5.8]],t2:['reeds',[2.6,3.4]],h0:'light'},
 {t0:['maple',[4.8,5.6]],t1:['leaf',[3,5.8]],t2:['bare',[5.6,5.8]],h0:'house'},
 {t0:['house',[3.4,5.6]],t1:['house',[3.4,5.6]],t2:['leaf',[3,5.8]],h0:'house'},
 {t0:['pine',[3.6,5.8]],t1:['pine',[3.6,5.8]],t2:['bare',[5.6,5.8]],h0:'house'}];
function bake(i,ppu,size,later){
  if(!fibre)makeFibre();const w=root.FoldWorlds.W[i],S=SETS[i],a=new Atlas(size,ppu);if(later)a.jobs=[];P=ppu;SH=w.sh;const c=w.tree,snow=i===4;
  const hs=(k)=>i===3?[{h:3.0,b:.85,r:1.15,wall:'#8f84b5',roof:'#5b4f86',lit:1},{h:2.1,b:1.15,r:.95,wall:'#b39cc0',roof:'#4f7d96',lit:1},{h:3.6,b:.62,r:1.3,wall:'#a393c2',roof:'#6a5a92',lit:1}][k]:i===2?{h:1.6,b:1.3,r:1.1,wall:w.wall,roof:w.roof}:{h:1.4,b:1.2,r:1.0,wall:w.wall,roof:w.roof};
  const seeds={t0:3,t1:8,t2:5};
  ['t0','t1','t2'].forEach((n,k)=>{const[q,sz]=S[n];a.add(n,sz[0],sz[1],sz[0]/2,.45,g=>{if(q==='house')T.house(g,c,k,w,hs(k));else if(n==='t1'&&q==='pine'){g.scale(.72,1.02);T.pine(g,[c[1],c[0],c[2],c[3],c[4],c[5]],9,snow)}else if(n==='t1'&&q==='leaf'&&i===2)T.leaf(g,[c[3],'#a45d69','#c98088',c[3],c[4],c[5]],4);else T[q](g,c,seeds[n],snow)})});
  a.add('h0',3.6,5.6,1.8,.45,g=>{if(S.h0==='house')T.house(g,c,4,w,hs(2));else T[S.h0](g,c,2,w)});
  a.add('b0',2.9,2.0,1.45,.45,g=>bush(g,c,4));a.add('b1',2.9,2.0,1.45,.45,g=>{g.scale(.8,.85);bush(g,[c[1],c[2],c[4]],9)});
  if(S.h0==='mill')a.add('sail',3.8,3.8,1.9,1.9,g=>{for(let k=0;k<4;k++){g.save();g.rotate(k*Math.PI/2+.2);cut(g,poly([[-.05,0],[-.05,1.7],[.42,1.62],[.34,.35]]),'#fffaf0',{sh:.1});g.restore()}cut(g,g=>g.arc(0,0,.13,0,6.3),w.roof)});
  a.add('c0',5.4,2.4,2.7,1.0,g=>{cut(g,g=>{g.moveTo(-2.3,-.3);g.bezierCurveTo(-2.4,.3,-1.5,.5,-1.3,.25);g.bezierCurveTo(-1.1,1.1,.2,1.2,.35,.5);g.bezierCurveTo(.8,.95,1.6,.65,1.5,.2);g.bezierCurveTo(2.2,.3,2.5,-.1,2.2,-.3);g.closePath()},w.cloud[1],{sh:.22,a:.24});cut(g,g=>{g.moveTo(-1.6,-.42);g.bezierCurveTo(-1.7,.1,-.8,.3,-.6,0);g.bezierCurveTo(-.3,.6,.7,.55,.7,.0);g.bezierCurveTo(1.3,.2,1.7,-.2,1.5,-.42);g.closePath()},w.cloud[0],{sh:.12,a:.24})});
  a.add('pad',4.4,1.5,2.2,.7,g=>{cut(g,g=>{g.ellipse(0,.0,1.85,.30,0,0,6.3)},w.pad[0],{sh:.16});cut(g,g=>{g.ellipse(-.1,.07,1.5,.2,0,0,6.3)},w.pad[1],{sh:.06});for(let k=0;k<5;k++)cut(g,leaf(1.05,.1,.52,.14,.5+k*.55),k%2?w.pad[2]:shade(w.pad[2],.4),{sh:.05})});
  // close to the eye, a little out of focus
  a.add('f0',4.4,3.4,2.2,.6,g=>{const r=rnd(i*31+4);for(let k=0;k<11;k++){const x=(k-5)*.33,h=1.1+r()*1.5,l=(r()-.4)*1.0;cut(g,g=>{g.moveTo(x-.12,-.6);g.quadraticCurveTo(x+l*.1,h*.6,x+l,h);g.quadraticCurveTo(x+l*.35+.2,h*.5,x+.14,-.6);g.closePath()},k%2?w.fore[0]:shade(w.fore[0],.08),{sh:.12})}},.035);
  a.add('f1',4.0,3.6,2.0,.6,g=>{const st=shade(w.fore[0],.1);for(const q of[[-.9,1.9,.44],[.1,2.5,.52],[1.0,1.6,.38]]){slit(g,g=>{g.moveTo(q[0]*.7,-.6);g.quadraticCurveTo(q[0]*.7,q[1]*.6,q[0],q[1])},.08,css(st));if(snow){cut(g,blob(q[0],q[1],.24,.24,7,.3,3),'#fbfaf9')}else for(let k=0;k<7;k++)cut(g,leaf(q[0],q[1],q[2],.13,k*.9),i===3?'#f2b75f':w.conf[k%2?1:0],{sh:.05});cut(g,g=>g.arc(q[0],q[1],.12,0,6.3),w.conf[3],{sh:.04})}},.03);
  if(i===1)a.add('boat',3.0,3.2,1.5,.6,g=>{cut(g,poly([[-.05,.2],[-.05,2.3],[1.05,.45]]),'#fffaf0',{sh:.16});cut(g,poly([[-.15,.35],[-.15,2.0],[-.85,.45]]),w.roof,{sh:.12});cut(g,g=>{g.moveTo(-1.2,.22);g.quadraticCurveTo(0,.06,1.25,.26);g.quadraticCurveTo(.9,-.4,.0,-.4);g.quadraticCurveTo(-.9,-.36,-1.2,.22);g.closePath()},'#4f7f97')});
  if(i===3)a.add('lamp',1.8,2.4,.9,1.2,g=>{const q=g.createRadialGradient(0,0,0,0,0,.9);q.addColorStop(0,'rgba(255,196,96,.75)');q.addColorStop(1,'rgba(255,196,96,0)');g.fillStyle=q;g.fillRect(-1,-1.2,2,2.4);cut(g,g=>{g.moveTo(-.2,.42);g.quadraticCurveTo(-.5,0,-.2,-.42);g.lineTo(.2,-.42);g.quadraticCurveTo(.5,0,.2,.42);g.closePath()},'#ffc766',{sh:.06});slit(g,g=>{g.moveTo(-.07,.4);g.quadraticCurveTo(-.2,0,-.07,-.4);g.moveTo(.07,.4);g.quadraticCurveTo(.2,0,.07,-.4)},.02,'rgba(180,80,40,.5)');cut(g,poly([[-.24,.4],[-.24,.5],[.24,.5],[.24,.4]]),'#b9617a',{sh:.03});cut(g,poly([[-.2,-.4],[-.2,-.5],[.2,-.5],[.2,-.4]]),'#b9617a',{sh:.03})});
  return a}
// shared by every world: the lucky star, the scissors
function bakeShared(ppu,size){
  if(!fibre)makeFibre();const a=new Atlas(size,ppu);P=ppu;SH='#5a3a2a';
  a.add('star',1.3,1.3,.65,.65,g=>{const p=[],R=.46,r=.25;for(let k=0;k<10;k++){const A=Math.PI/2+k*Math.PI/5;p.push([Math.cos(A)*(k%2?r:R),Math.sin(A)*(k%2?r:R)])}
    cut(g,poly(p),'#f8c95e',{sh:.12,box:[-.5,-.5,.5,.5]});for(let k=0;k<10;k++){const q=p[k],n=p[(k+1)%10];g.beginPath();g.moveTo(0,0);g.lineTo(...q);g.lineTo(...n);g.closePath();g.fillStyle=['rgba(255,246,200,.75)','rgba(214,130,40,.42)'][k%2];g.fill()}});
  SH='#2a2440';
  const blade=(g,flip)=>{const f=flip?-1:1;
    cut(g,g=>{g.moveTo(-.4,-.30*f);g.quadraticCurveTo(3,-.42*f,7.2,.02*f);g.quadraticCurveTo(3.4,.40*f,-.5,.34*f);g.closePath()},flip?'#c9d3e2':'#dde4ee',{sh:.3,box:[-1,-1,7,1]});
    cut(g,g=>{g.moveTo(-.2,-.18*f);g.quadraticCurveTo(3,-.26*f,6.7,.01*f);g.quadraticCurveTo(3,.02*f,-.2,.03*f);g.closePath()},flip?'#b4c1d5':'#f3f6fa',{sh:.05,box:[-1,-1,7,1]});
    cut(g,g=>{g.moveTo(.1,.36*f);g.quadraticCurveTo(-1.4,.62*f,-2.0,1.05*f);g.bezierCurveTo(-2.6,2.1*f,-4.9,2.2*f,-5.0,.9*f);g.bezierCurveTo(-5.0,-.2*f,-3.0,-.1*f,-2.1,.35*f);g.quadraticCurveTo(-1.2,.0*f,-.2,-.28*f);g.closePath();g.moveTo(-2.7,1.0*f);g.bezierCurveTo(-3.0,.45*f,-4.4,.35*f,-4.4,.95*f);g.bezierCurveTo(-4.3,1.6*f,-2.9,1.6*f,-2.7,1.0*f);g.closePath()},flip?'#d4566a':'#e4687a',{rule:'evenodd',sh:.26,box:[-5,-1,1,2]})};
  a.add('sciA',13,4.6,5.4,2.3,g=>blade(g,0));a.add('sciB',13,4.6,5.4,2.3,g=>blade(g,1));
  SH='#5a3a2a';
  a.add('bolt',.8,.8,.4,.4,g=>{cut(g,g=>g.arc(0,0,.24,0,6.3),'#f8c95e',{sh:.08,box:[-.3,-.3,.3,.3]});cut(g,g=>g.arc(0,0,.1,0,6.3),'#d99a3c',{sh:.03,box:[-.3,-.3,.3,.3]})});
  a.add('petal',.5,.5,.25,.25,g=>cut(g,leaf(-.17,0,.34,.11,0),'#ffffff',{sh:.03,a:.3,box:[-.2,-.2,.2,.2]}));
  a.add('snow',.4,.4,.2,.2,g=>cut(g,scallop(0,0,.08,.08,6,.5),'#ffffff',{sh:.03,a:.25,box:[-.2,-.2,.2,.2]}));
  a.add('glow',1.0,1.0,.5,.5,g=>{const q=g.createRadialGradient(0,0,0,0,0,.5);q.addColorStop(0,'rgba(255,236,170,1)');q.addColorStop(.18,'rgba(255,214,120,.65)');q.addColorStop(1,'rgba(255,190,90,0)');g.fillStyle=q;g.fillRect(-.5,-.5,1,1)});
  a.add('gull',1.4,.8,.7,.4,g=>cut(g,g=>{g.moveTo(-.6,.16);g.quadraticCurveTo(-.3,.3,0,.0);g.quadraticCurveTo(.3,.3,.6,.16);g.quadraticCurveTo(.3,.16,0,-.14);g.quadraticCurveTo(-.3,.16,-.6,.16);g.closePath()},'#ffffff',{sh:.06,a:.3}));
  return a}
root.FoldCutouts={bake,bakeDens,bakeShared,makeFibre,get fibre(){return fibre}};
})(window);
