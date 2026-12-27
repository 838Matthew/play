// How the animals are made. Those you run as are cut from animals that really move (beasts.js): every facet follows the
// gallop, the leap and the breathing of a fox, a wolf, a stag or a horse. The elephant, dragon, fish and frog he folds into
// are cut the same way. The dart and the ball are one sheet of paper with 36 corners. Between any two shapes the old
// one is folded up into a packet and the new one is folded out of it.
(function(root){
'use strict';
const V={};['R','T1','T2','N','B2','C2','C1','B1','M','H0','H1','H2','H3','E1','E2','K1','K2','K3','W1','W2','W3','X1','X2','X3',
 'a1','a2','af','b1','b2','bf','c1','c2','cf','d1','d2','df'].forEach((n,i)=>V[n]=i); // a,b near back/front leg; c,d far back/front leg
const NV=36;
const leg=(p,q,k)=>[[p,q,k+'1'],[q,k+'1',k+'2'],[k+'1',k+'2',k+'f']];
const TR=[['H0','H1','E2'],...leg('B1','C1','c'),...leg('C2','B2','d'),
 ['T1','T2','X1'],['T1','X1','X3'],['X3','X1','X2'],
 ['T1','R','K1'],['R','K2','K1'],['K1','K2','K3'],
 ['R','T1','M'],['T1','T2','M'],['T2','N','M'],['N','B2','M'],['B2','C2','M'],['C2','C1','M'],['C1','B1','M'],['B1','R','M'],
 ...leg('B1','C1','a'),...leg('C2','B2','b'),
 ['T1','T2','W1'],['T1','W1','W3'],['W3','W1','W2'],
 ['T2','H0','N'],['H0','H1','N'],['H1','H3','N'],['H1','H2','H3'],['H0','H1','E1']].map(t=>t.map(n=>V[n]));
// which face of the paper shows: 0 colour, 1 the white reverse, 2 colour in shade, 3 dark, 4 accent
const FACE={
 dart:  [1, 2,2,2, 2,2,2, 1,1,1, 0,0,0, 0,0,0,2,2,2,2,0, 2,2,2, 2,2,2, 1,1,1, 0,0,2,0, 0],
 ball: [0, 2,1,2, 2,1,2, 0,1,2, 0,1,0, 0,1,2,0,1,0,2,1, 0,1,0, 0,1,0, 0,1,2, 0,1,0,1, 0],
 hog:  [3, 2,3,2, 2,3,2, 0,2,3, 0,2,0, 0,2,3,0,2,0,3,2, 0,2,0, 0,2,0, 0,2,3, 0,2,0,2, 0]};
const F={
 dart(a){
  const w=Math.sin(a.t*17)*.035,o={R:[-1.15,.70,0],T1:[-1.25,.96,.06],T2:[.1,.90,.06],N:[.72,.76,.02],B2:[.42,.60,0],C2:[-.02,.47,0],C1:[-.55,.36,0],B1:[-1.08,.36,0],M:[-.2,.70,.2],
   H0:[.62,.84,.05],H1:[1.05,.80,.10],H2:[1.95,.74,0],H3:[1.0,.68,0],E1:[.80,.86,.08],E2:[.80,.84,-.05],K1:[-1.27,.92,.04],K2:[-1.18,.62,0],K3:[-1.30,.80,0],
   W1:[-.35,.60+w,.55],W3:[-1.15,.50+w,.7],W2:[-1.80,.28+w*2,.9],X1:[-.2,1.10-w,-.4],X3:[-1.1,1.26-w,-.6],X2:[-1.75,1.52-w*2,-.8]};
  for(const[k,x]of[['a',-.8],['c',-.7],['b',-.35],['d',-.25]]){o[k+'1']=[x-.05,.46,0];o[k+'2']=[x+.05,.48,.02];o[k+'f']=[x,.42,0]}
  return o},
 ball:()=>BALL,
 hog:()=>BALL // curled up tight: the spines are drawn round it
};
const BALL={R:[-.38,.70,.23],T1:[-.42,.72,-.04],T2:[.27,.58,.19],N:[.39,.74,.11],B2:[.40,.49,-.12],C2:[.14,.28,-.15],C1:[-.11,.47,.06],B1:[-.43,.31,.32],M:[-.22,.60,-.10],H0:[.11,.70,.20],H1:[.26,.94,-.02],H2:[.48,.41,.01],H3:[.48,.63,.35],E1:[.22,.89,.34],E2:[.22,.97,.18],K1:[-.37,.83,.29],K2:[-.46,.56,.23],K3:[-.43,.54,-.01],W1:[-.10,.42,.09],W2:[-.48,.34,-.12],W3:[-.17,.37,.11],X1:[.06,.87,.10],X2:[-.34,.76,.32],X3:[-.17,.68,.04],a1:[-.52,.49,.12],a2:[-.48,.32,-.12],af:[-.35,.16,.26],b1:[.20,.17,.19],b2:[.47,.41,.22],bf:[.45,.25,.29],c1:[-.44,.49,.03],c2:[-.42,.30,.27],cf:[-.43,.24,-.01],d1:[.34,.19,.08],d2:[.31,.23,-.07],df:[.39,.19,-.13]};
const NAMES=Object.keys(V);
function pose(form,a,out){const o=F[form](a);for(let i=0;i<NV;i++){const p=o[NAMES[i]];out[i*3]=p[0];out[i*3+1]=p[1];out[i*3+2]=p[2]||0}return out}

// ------------------------------------------------------------ the running animals
const raw=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),digits=s=>Float32Array.from(s,c=>c/9),seen={};
const RUN=12,AIR=12,NA=9,STAND=21,NS=10; // twelve frames of gallop, nine in the air, ten standing
function beast(k){
  if(seen[k])return seen[k];const q=root.FoldBeasts[k],p=new Int16Array(raw(q.p).buffer),F=new Float32Array(p.length);for(let i=0;i<p.length;i++)F[i]=p[i]/4000;
  const t0=raw(q.t),t=q.n>255?new Uint16Array(t0.buffer):t0,nt=t.length/3;
  return seen[k]={k,n:q.n,nt,t,F,c:Uint8Array.from(q.c,Number),tail:digits(q.tw||''),ear:digits(q.ew||''),air:q.air!==0,idle:q.f>STAND,eye:q.e,wing:q.w,stride:q.s,h:q.h}}
// a: g where he is in his stride (0 to 1), fr which moment of a leap (0 to 8), and how much of each: air, land, idle
function stance(B,a,out){
  const n=B.n*3,F=B.F,add=(f0,f1,u,w)=>{if(w<.004)return;const p=f0*n,q=f1*n,v=w*(1-u),z=w*u;for(let i=0;i<n;i++)out[i]+=F[p+i]*v+F[q+i]*z};out.fill(0,0,n);
  const idle=B.idle?a.idle||0:0,up=B.air?a.air||0:0,air=up*(1-idle),land=(a.land||0)*(1-idle),r=(1-idle)*(1-up),k=1-land;
  const g=((a.g%1)+1)%1*RUN,g0=Math.floor(g)%RUN;add(g0,(g0+1)%RUN,g-Math.floor(g),r*k);
  const f=Math.max(0,Math.min(NA-1.001,a.fr||0)),f0=Math.floor(f);add(AIR+f0,AIR+f0+1,f-f0,air*k);
  add(AIR,AIR+1,.25,land);
  const s=((a.it||0)%1)*NS,s0=Math.floor(s)%NS;add(STAND+s0,STAND+(s0+1)%NS,s-Math.floor(s),idle);
  // what hangs loose arrives late: the tail swings from its root, the ears lie back
  const tl=a.tail||0,er=a.ear||0;if(tl||er){const w=B.wing[1]*3,cx=out[w]-.25,cy=out[w+1]-.12;for(let i=0;i<B.n;i++){const j=i*3,u=B.tail[i];if(u&&tl){const q=tl*u*(.4+.6*u),c=Math.cos(q),z=Math.sin(q),x=out[j]-cx,y=out[j+1]-cy;out[j]=cx+x*c-y*z;out[j+1]=cy+x*z+y*c}const e=B.ear[i];if(e&&er){out[j]-=er*e*.42;out[j+1]-=Math.abs(er)*e*.20}}}
  return out}

// ------------------------------------------------------------ facets, ready to be drawn
const MAX=300,list=(m=MAX)=>({n:0,x:new Float32Array(m*9),c:new Uint8Array(m)});
const put=(L,p,i,j,k,s,oy,c)=>{const o=L.n*9,X=L.x;X[o]=p[i]*s;X[o+1]=p[i+1]*s-oy;X[o+2]=p[i+2]*s;X[o+3]=p[j]*s;X[o+4]=p[j+1]*s-oy;X[o+5]=p[j+2]*s;X[o+6]=p[k]*s;X[o+7]=p[k+1]*s-oy;X[o+8]=p[k+2]*s;L.c[L.n++]=c};
const depth=new Float32Array(MAX),order=[];
// the facets of a running animal that face you, the furthest first
function facets(B,p,oy,L){
  const t=B.t;order.length=0;for(let f=0;f<B.nt;f++){const i=t[f*3]*3,j=t[f*3+1]*3,k=t[f*3+2]*3;if((p[j]-p[i])*(p[k+1]-p[i+1])-(p[j+1]-p[i+1])*(p[k]-p[i])<=0)continue;depth[f]=p[i+2]+p[j+2]+p[k+2];order.push(f)}
  order.sort((a,b)=>depth[a]-depth[b]);L.n=0;for(const f of order)put(L,p,t[f*3]*3,t[f*3+1]*3,t[f*3+2]*3,1,oy,B.c[f]);return L}
// the facets of the folded sheet
function sheet(form,p,s,oy,L){L.n=0;const C=FACE[form];for(let f=0;f<TR.length;f++)put(L,p,TR[f][0]*3,TR[f][1]*3,TR[f][2]*3,s,oy,C[f]);return L}
// ------------------------------------------------------------ folding up
// He is folded up the way you fold a letter: legs up, ears down, then head and tail over his back, pleat after pleat, until a
// square packet is left. The next animal is folded out of that packet. The paper never tears: neighbours stay neighbours
const CAP=900,WX=new Float32Array(64*9),SX=new Float32Array(CAP*9),SZ=new Float32Array(CAP*3),SK=new Uint8Array(CAP),SI=new Uint16Array(CAP),SB=new Uint8Array(CAP),TILT=[Math.cos(.16),Math.sin(.16)];
// round the middle of the paper, and as far out as the animal is big
function creases(L){let A=0,x=0,y=0,x0=99,x1=-99,y0=99,y1=-99;const X=L.x;for(let o=0;o<L.n*9;o+=9){const a=Math.abs((X[o+3]-X[o])*(X[o+7]-X[o+1])-(X[o+4]-X[o+1])*(X[o+6]-X[o]))+1e-6;A+=a;x+=a*(X[o]+X[o+3]+X[o+6])/3;y+=a*(X[o+1]+X[o+4]+X[o+7])/3;for(let k=0;k<9;k+=3){x0=Math.min(x0,X[o+k]);x1=Math.max(x1,X[o+k]);y0=Math.min(y0,X[o+k+1]);y1=Math.max(y1,X[o+k+1])}}return{x:x/A,y:y/A,r:.105*(x1-x0+y1-y0)}}
// where a point d along the paper ends up when every other pleat of width 2r beyond r is turned by the angle whose cosine and sine are c and s
const PL=[0,0];
function pleat(d,r,c,s){const g=d<0?-1:1;let q=Math.abs(d)-r;if(q<=0){PL[0]=d;PL[1]=0;return}const w=2*r,j=Math.floor(q/w+1e-4),odd=j>>1,k=q-j*w;let x=r+(j-odd)*w*c+odd*w,z=(j-odd)*w*s;if(j&1)x+=k;else{x+=k*c;z+=k*s}PL[0]=g*x;PL[1]=z}
// the facets of L, cut along the creases K and added to O. th: how far the legs, the ears, the head and the tail are turned, 0 is open, pi lies flat.
// O.i says which facet a piece was cut from, O.b whether you see the back of the paper, O.z how far each corner is lifted off the page
function fold(L,K,th,O){
  const[ca,sa]=TILT,r=K.r,C=th.map(Math.cos),S=th.map(Math.sin);let n=0;
  for(let f=0;f<L.n&&n<CAP;f++){
    let w=1;for(let v=0;v<3;v++){const o=f*9+v*3,x=L.x[o]-K.x,y=L.x[o+1]-K.y;WX[v*3]=x*ca+y*sa;WX[v*3+1]=y*ca-x*sa;WX[v*3+2]=L.x[o+2]}
    for(let e=0;e<2;e++){const lo=Math.min(WX[e],WX[3+e],WX[6+e]),hi=Math.max(WX[e],WX[3+e],WX[6+e]);
      for(let k=-7;k<=7;k+=2){const at=k*r;if(at<=lo+1e-4||at>=hi-1e-4)continue;
        for(let q=0,z=w;q<z&&w<62;q++){const o=q*9,d0=WX[o+e]-at,d1=WX[o+3+e]-at,d2=WX[o+6+e]-at,p=(d0>1e-4)+(d1>1e-4)+(d2>1e-4),m=(d0<-1e-4)+(d1<-1e-4)+(d2<-1e-4);if(!p||!m)continue;
          // the corner that is alone on its side of the crease, and the two pieces left over
          const D=[d0,d1,d2],a=p===1?D.findIndex(d=>d>1e-4):m===1?D.findIndex(d=>d<-1e-4):0,b=(a+1)%3,c=(a+2)%3,A=[0,1,2].map(i=>WX[o+a*3+i]),B=[0,1,2].map(i=>WX[o+b*3+i]),E=[0,1,2].map(i=>WX[o+c*3+i]),t=D[a]/(D[a]-D[b]),u=D[a]/(D[a]-D[c]),P=A.map((x,i)=>x+(B[i]-x)*t),Q=A.map((x,i)=>x+(E[i]-x)*u);
          WX.set([...A,...P,...Q],o);WX.set([...P,...B,...E],w++*9);WX.set([...P,...E,...Q],w++*9)}}}
    for(let q=0;q<w&&n<CAP;q++,n++){const o=q*9,mx=(WX[o]+WX[o+3]+WX[o+6])/3,my=(WX[o+1]+WX[o+4]+WX[o+7])/3,h=mx>0?2:3,l=my<0?0:1,jx=Math.ceil((Math.abs(mx)-r)/(2*r)),jy=Math.ceil((Math.abs(my)-r)/(2*r)),kx=Math.max(0,jx),ky=Math.max(0,jy),fx=(kx&1)===1&&C[h]<0,fy=(ky&1)===1&&C[l]<0,bz=(kx&1?C[h]:1)*(ky&1?C[l]:1);
      SI[n]=f;SB[n]=fx!==fy?1:0;SK[n]=Math.min(7,kx?kx*2-(h===2?1:0):0)*8+Math.min(7,ky?ky*2-l:0);
      for(let v=0;v<3;v++){const i=o+v*3,p=n*9+v*3;pleat(WX[i],r,C[h],S[h]);const x=PL[0];let z=PL[1];pleat(WX[i+1],r,C[l],S[l]);const y=PL[0];z+=PL[1];SZ[n*3+v]=z;SX[p]=x*ca-y*sa;SX[p+1]=x*sa+y*ca;SX[p+2]=z+WX[i+2]*bz}}}
  // what is folded later lies on top. A pleat that has been turned over is seen from behind, so its order turns too
  for(let m=0;m<64;m++)for(const back of[0,1])for(let j=0;j<n;j++){const i=back?n-1-j:j;if(SK[i]!==m||SB[i]!==back||O.n>=CAP)continue;const o=O.n*9,s=i*9;for(let k=0;k<9;k++)O.x[o+k]=SX[s+k];for(let k=0;k<3;k++)O.z[O.n*3+k]=SZ[i*3+k];O.i[O.n]=SI[i];O.b[O.n++]=back}
  return O}
root.FoldAnimals={V,NV,pose,beast,stance,facets,sheet,creases,fold,list,CAP};
})(typeof window!=='undefined'?window:globalThis);
