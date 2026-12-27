// The light. Each world has four hours of its own day, and a stage travels from one to another while you run it:
// the sun climbs or sinks, the sky and the hills change colour with it, and the far hills melt into the air.
// sky: high, middle, low. sun: its three rings and the disc, then where it stands [across, above the road, size]. haze: the air between the hills
(function(root){
'use strict';
const {W,hex,mix}=root.FoldWorlds;
const K=[
[{sky:['#7f86b6','#e39fa6','#fdd0a0'],sun:['#eeb0a4','#f6b896','#fcc58c','#fff1d0',.64,7.4,3.0],haze:'#e3aeb0',light:[.97,.90,.93]},
 {sky:['#8ccbd8','#cfe6da','#fdeac4'],sun:['#dfe9d0','#f3eac0','#fde0a4','#fffbe6',.70,12.0,2.5],haze:'#d6e6d6',light:[1,1,1]},
 {sky:['#5fb4d2','#a5d9e0','#eaf3dc'],sun:['#b4e0df','#cfe8da','#f0efcc','#fffef0',.30,16.0,2.0],haze:'#c2e2de',light:[1.02,1.03,1]},
 {sky:['#6fa0b8','#f0c792','#fda873'],sun:['#f3c08c','#f9b377','#fd9c5c','#fff0be',.26,7.6,3.2],haze:'#f0b98a',light:[1.04,.94,.82]}],
[{sky:['#86c4d8','#cfe9e6','#fde5c4'],sun:['#d8e9da','#f2e9cc','#fddcaa','#fffaea',.30,11.5,2.4],haze:'#c6e0e2',light:[1,1,1]},
 {sky:['#3c9fc6','#8fd2dc','#e2f4e2'],sun:['#9cd8dc','#c0e5da','#ecf0ce','#fffef0',.68,16.0,2.0],haze:'#aadbe2',light:[1,1.02,1.03]},
 {sky:['#5c6ea6','#ee977f','#ffcb84'],sun:['#f0a084','#f8986a','#fc834f','#ffedb4',.60,6.4,3.4],haze:'#e89a88',light:[1.05,.88,.82]},
 {sky:['#25325f','#535f98','#dd9896'],sun:['#5f6899','#8480aa','#b799b0','#fdf0d8',.32,12.5,1.7],haze:'#6d70a2',light:[.70,.76,.96],dark:1,stars:.8,moon:[.55,'#8f8fd0']}],
[{sky:['#dd9561','#fbc788','#ffe3ab'],sun:['#fbd08e','#fdbd6e','#fba256','#fff3ca',.62,8.6,3.2],haze:'#efb181',light:[1,.96,.90]},
 {sky:['#eeb35f','#f8d794','#fdf0cc'],sun:['#fae0a4','#fcd68a','#fdc56a','#fffbe6',.30,14.5,2.2],haze:'#f1cd8f',light:[1.02,1,.94]},
 {sky:['#5a2f5e','#cd5547','#fd9f49'],sun:['#d8684a','#ec783c','#fb9240','#fff0b0',.56,6.0,3.8],haze:'#d3834f',light:[1.0,.90,.74],dark:1,stars:.15},
 {sky:['#231c48','#643f76','#e6886a'],sun:['#6b4678','#93537a','#c26a72','#ffe6b0',.34,10.5,1.7],haze:'#6b4576',light:[.78,.70,.92],dark:1,stars:.6,moon:[.30,'#a06a9c']}],
[{sky:['#25265a','#785190','#f79a7a'],sun:['#7d5792','#a5638d','#d47c80','#ffe9bd',.66,6.6,2.8],haze:'#775890',light:[1.0,.92,1.0],dark:1,stars:.5},
 {sky:['#121842','#2f3776','#7a6aa8'],sun:['#30397a','#4a4e90','#7c7ab0','#fdf5dc',.70,13.0,1.8],haze:'#464987',light:[.92,.95,1.05],dark:1,stars:1},
 {sky:['#0c1b3c','#1b4a66','#4da596'],sun:['#1d5069','#307180','#66a29c','#f3fbe6',.30,15.5,1.5],haze:'#295d74',light:[.80,1.0,1.02],dark:1,stars:1},
 {sky:['#2a3778','#8a79b6','#fbc4a4'],sun:['#8d7db7','#b591b8','#e0aeac','#fff3d8',.50,6.0,2.8],haze:'#8f81b6',light:[1,.96,1.02],dark:1,stars:.4}],
[{sky:['#a7c0e0','#dbe3f2','#fde2dc'],sun:['#e2e3f0','#f6dce0','#fccac4','#fffaf4',.36,10.0,2.6],haze:'#d4dcf0',light:[1,1,1]},
 {sky:['#4a8fcc','#9fcaea','#eff6f4'],sun:['#a8d0ea','#cae1ec','#f0f1ea','#ffffff',.66,15.5,2.0],haze:'#bfd9f0',light:[.98,1,1.04]},
 {sky:['#4e5498','#e08da8','#ffcc9e'],sun:['#e597a8','#f29c96','#fbab80','#fff0d0',.50,6.8,3.1],haze:'#d997b4',light:[1.0,.88,.95]},
 {sky:['#0d1a42','#205278','#6cc4a6'],sun:['#215379','#38798c','#72b5a4','#fbffe9',.28,15.0,1.5],haze:'#37668e',light:[.70,.80,1.05],dark:1,stars:1}]];
const PATH=[[0,1],[1,2],[2,3],[3,0],[0,2],[1,3],[2,0],[2,3]],HOUR=[[0,2,3,0],[0,1,2,3],[0,1,2,3],[3,0,0,1],[0,1,2,3]];
// air makes colours grey; paper is dyed, so put the colour back
const rich=(c,k)=>{const y=c[0]*.3+c[1]*.59+c[2]*.11;return c.map(v=>Math.max(0,Math.min(1,y+(v-y)*k)))};
const GREY=[.78,.92,1.02],ez=t=>t*t*(3-2*t),AIR=[.74,.52,.29,.08],mul=(c,l)=>[c[0]*l[0],c[1]*l[1],c[2]*l[2]];
for(const w of K)for(const k of w){k.S=k.sky.map(hex);k.R=k.sun.slice(0,4).map(hex);k.A=hex(k.haze);k.at=k.sun.slice(4);k.M=k.moon?hex(k.moon[1]):null}
const H=W.map(w=>({hills:w.hills.map(h=>h.map(hex)),ground:w.ground.map(hex),fore:w.fore.map(hex),water:w.water.map(hex)}));
W.forEach((w,i)=>{w.i=i});
const out=W.map(w=>Object.assign(Object.create(w),{Sky:new Float32Array(9),Sun:new Float32Array(12),Hill:[0,1,2,3].map(()=>new Float32Array(15)),Gr:new Float32Array(15),Fo:[0,1].map(()=>new Float32Array(15)),Wa:[0,1,2].map(()=>new Float32Array(15)),lt:[1,1,1],sunAt:[0,0,0],night:0,stars:0,key:-1}));
// world i, t of the way from hour a to hour b
function lit(i,a,b,t){if(!(t>=0&&t<=1))t=0;
  const wt=i===1?root.FoldLight.wet||0:0,o=out[i],key=a*1e4+b*1e5+Math.round(t*600)+Math.round(wt*40)*1e6;if(o.key===key)return o;o.key=key;const A=K[i][a],B=K[i][b],h=H[i],m=(p,q)=>mix(p,q,t),slate=q=>wt?mix(q,GREY.map(c=>c*(.30+.66*(q[0]*.3+q[1]*.59+q[2]*.11))),.80*wt):q; // under rain everything leans to slate
  const vv=1+1.9*t*(1-t);for(let k=0;k<3;k++)o.Sky.set(slate(rich(m(A.S[k],B.S[k]),vv)),k*3);for(let k=0;k<4;k++)o.Sun.set(slate(rich(m(A.R[k],B.R[k]),vv)),k*3); // half way between two colours is never grey
  for(let k=0;k<3;k++)o.sunAt[k]=A.at[k]+(B.at[k]-A.at[k])*t;
  const l=o.lt=m(A.light,B.light).map((v,n)=>v*(1-wt*[.20,.13,.06][n])),z=slate(m(A.A,B.A));o.stars=(A.stars||0)+((B.stars||0)-(A.stars||0))*t;o.night=(A.dark||0)*(1-t)+(B.dark||0)*t>.5?1:0;o.haze=z;
  for(let k=0;k<4;k++){const c=h.hills[k].map(q=>rich(mix(mul(q,l),z,AIR[k]),1.38));for(let j=0;j<5;j++)o.Hill[k].set(c[j===1||j===3||j===4?1:0],j*3)}
  // by moonlight sand is not brown: it takes the colour of the night, light on top and deep below
  const mo=(A.M?A.moon[0]*(1-t):0)+(B.M?B.moon[0]*t:0),mc=B.M||A.M;h.ground.forEach((c,k)=>{const g=mul(c,l);o.Gr.set(mo?rich(mix(g,mc.map(v=>v*(1.04-.16*k)),mo),1+.25*mo):g,k*3)});for(let k=0;k<2;k++)for(let j=0;j<5;j++)o.Fo[k].set(mul(h.fore[k],l),j*3);const s=mix(z,m(A.S[0],B.S[0]),.5);for(let k=0;k<3;k++)for(let j=0;j<5;j++)o.Wa[k].set(mix(mul(h.water[k],l),s,.22).map((v,i)=>v*(1-j*[.115,.085,.055][i])),j*3);
  return o}
// what the light is now: on a stage it follows how far you have come, on the endless road it goes round and round, and at home it is the hour outside
root.FoldLight={
  stage:(i,k,p)=>lit(i,PATH[k][0],PATH[k][1],ez(Math.max(0,Math.min(1,p)))),
  road(i,x){const q=Math.max(0,x)/380+i,a=Math.floor(q),f=q-a;return lit(i,a%4,(a+1)%4,ez(Math.max(0,Math.min(1,(f-.35)/.65))))},
  home(i,h){const k=HOUR[i][h>=5&&h<10?0:h>=10&&h<16?1:h>=16&&h<21?2:3];return lit(i,k,k,0)}};
})(typeof window!=='undefined'?window:globalThis);
