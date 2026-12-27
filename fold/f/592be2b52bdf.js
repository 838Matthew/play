// The sound of Fold: a small band of real instruments, real paper, real places. band.js says where each recording sits.
// The band plays one old tune for each world. It grows with your speed, and the tune sings out when you catch stars.
(function(root){
'use strict';
const B=root.FoldBand,AT=root.AT||(p=>(root.FOLD_DIR||'')+p),R=Math.random,clamp=(v,a,b)=>v<a?a:v>b?b:v,pick=a=>a[R()*a.length|0];
let A=null,out,music,tone,thin,fx,air,hall,on=true;
/* ---------- recordings: fetched and opened before the first tap, so the first jump already has its sound ---------- */
const packs={},OFF=root.OfflineAudioContext||root.webkitOfflineAudioContext;let opener=null;
const open=b=>new Promise((ok,no)=>{opener=opener||new OFF(1,1,48000);const p=opener.decodeAudioData(b,ok,no);if(p&&p.then)p.then(ok,no)});
// each file starts with one click: MP3 players add a little silence of their own, and the click shows how much
const zero=b=>{const d=b.getChannelData(0),n=Math.min(d.length,b.sampleRate*.36|0);let k=0;for(let i=1;i<n;i++)if(Math.abs(d[i])>Math.abs(d[k]))k=i;return k/b.sampleRate};
function load(n){if(packs[n])return packs[n].p;const o=packs[n]={by:{}};
  o.p=root.fetch(AT('snd/'+n+'.mp3')).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(open).then(b=>{const z=o.z=n==='hall'?0:zero(b);for(const[k,t,d,m]of B.packs[n]||[])(o.by[k]=o.by[k]||[]).push({b,t:z+t,d,m:m>0?m:0});o.b=b;if(A)wire(n)}).catch(()=>{delete packs[n]});return o.p}
const find=k=>{for(const n in packs){const z=packs[n].by[k];if(z)return z}return null};
const near=(k,m)=>{const z=find('n:'+k);if(!z)return null;let b=z[0];for(const q of z)if(Math.abs(q.m-m)<Math.abs(b.m-m))b=q;return b};
const first=()=>Promise.all(['core','band','w0','a0','hall'].map(load));
let rest=null;const others=()=>rest=rest||['str','v','w1','a1','sky','w2','a2','w3','a3','w4','a4','w5'].reduce((p,n)=>p.then(()=>load(n)),first());
let ready=root.fetch&&OFF?first():Promise.resolve();
/* ---------- the room ---------- */
const gain=(v,to)=>{const g=A.createGain();g.gain.value=v;to&&g.connect(to);return g},panner=(p,to)=>{if(!A.createStereoPanner)return gain(1,to);const s=A.createStereoPanner();s.pan.value=p;s.connect(to);return s};
// An iPhone can hand the sound back dead after a call, a locked screen or a swipe to another app: it says that it runs, but its
// clock stands still. So look at the clock. A pause and a second start often mend it. If not, the next touch builds the
// room again from nothing; the recordings stay opened, so nobody hears a gap
let away=false,dead=false,look=0,stood=0,asked=0;
const nudge=f=>{try{const p=f();if(p&&p.catch)p.catch(()=>{})}catch(e){}};
function wake(again){if(!A||away)return;const c=A,t=c.currentTime;nudge(()=>c.resume());clearTimeout(look);look=setTimeout(()=>{if(A!==c||away||c.state==='running'&&c.currentTime>t)return;
    if(again){dead=true;return}nudge(()=>c.suspend());look=setTimeout(()=>{if(A===c&&!away)wake(true)},250)},600)}
function strip(){const c=A;A=null;dead=false;band=null;song=-1;rests=0;began=1e9;roll=null;wet=false;lift=0;liftAt=1e9;starAt=0;lastTick=-9;dip=0;for(const k in loops)delete loops[k];nudge(()=>c.close())}
// called by every touch: only a touch may start the sound
function start(){
  if(A&&(dead||A.state==='closed'))strip();
  if(A){if(A.state!=='running'&&!away)nudge(()=>A.resume());return}
  const C=root.AudioContext||root.webkitAudioContext;if(!C)return;try{A=new C({latencyHint:'interactive'})}catch(e){return}
  const lim=A.createDynamicsCompressor();lim.threshold.value=-5;lim.knee.value=4;lim.ratio.value=14;lim.attack.value=.002;lim.release.value=.14;lim.connect(gain(.84,A.destination)); // a limiter in a browser adds gain of its own: this keeps the loudest moments whole
  out=gain(on?1:0,lim);hall=A.createConvolver();hall.normalize=true;hall.connect(gain(1.15,out));
  tone=A.createBiquadFilter();tone.type='lowpass';tone.frequency.value=16000;tone.Q.value=.3;const low=A.createBiquadFilter();low.type='lowshelf';low.frequency.value=260;low.gain.value=-5;thin=A.createBiquadFilter();thin.type='highpass';thin.frequency.value=20;thin.Q.value=.4;tone.connect(thin);thin.connect(low);low.connect(out);low.connect(gain(.30,hall));music=gain(.0,tone);music.gain.setTargetAtTime(1,A.currentTime,.5);
  fx=gain(.66,out);air=gain(1,out);if(packs.hall&&packs.hall.b)wire('hall');for(const n in packs)if(packs[n].b)wire(n);others();
}
// things that never stop: the place, the wind, the paper in the wind, the water around you
const loops={};
function wire(n){
  if(n==='hall'){if(hall.buffer)return;let b=packs.hall.b;const k=b.sampleRate/A.sampleRate;// a phone may run at another rate, and the room must match it
    if(k!==1){const o=A.createBuffer(2,b.length/k|0,A.sampleRate);for(let c=0;c<2;c++){const f=b.getChannelData(Math.min(c,b.numberOfChannels-1)),q=o.getChannelData(c);for(let i=0;i<q.length;i++){const x=i*k,j=x|0;q[i]=f[j]+((f[j+1]||0)-f[j])*(x-j)}}b=o}hall.buffer=b;return}
  const lay=(k,b,t,d,to)=>{if(loops[k])return;const s=A.createBufferSource(),g=gain(0,to);s.buffer=b;s.loop=true;s.loopStart=t;s.loopEnd=t+d;s.connect(g);s.start(A.currentTime,t);loops[k]={s,g,v:0}};
  if(n[0]==='a'){const[t,d]=B.amb[+n[1]];lay(n,packs[n].b,packs[n].z+t,d,air)}
  if(n==='core')for(const k of['wind','flap','under']){const z=packs.core.by[k][0];lay(k,z.b,z.t,z.d,fx)}
  if(n==='sky'){const z=packs.sky.by.rain[0];lay('rain',z.b,z.t,z.d,fx)}
}
const hum=(k,v,tc,rate)=>{const l=loops[k];if(!l)return;if(Math.abs(l.v-v)>.002||v===0&&l.v){l.g.gain.setTargetAtTime(v,A.currentTime,tc);l.v=v}if(rate)l.s.playbackRate.setTargetAtTime(rate,A.currentTime,.2)};
/* ---------- one recording, played once ---------- */
function shot(z,t,v,rate,to,wet,hold,rel,swell){
  const s=A.createBufferSource(),g=A.createGain();s.buffer=z.b;s.playbackRate.value=rate;const d=z.d/rate;
  if(swell){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+swell)}else g.gain.setValueAtTime(v,t);
  let end=d;if(hold!=null&&hold<d-.03){g.gain.setTargetAtTime(0,t+hold,rel);end=Math.min(d,hold+rel*5)}
  s.connect(g);g.connect(to);if(wet){const w=gain(wet,hall);g.connect(w)}s.start(t,z.t,z.d);s.stop(t+end+.02);return g;
}
// a noise by name: how loud, how late, how much higher or lower, how much room
const lastOf={};
function hit(k,v,o){if(!A||A.state!=='running')return;const L=find(k);if(!L)return;o=o||{};let i=R()*L.length|0;if(L.length>1&&i===lastOf[k])i=(i+1)%L.length;lastOf[k]=i;if(o.i!=null)i=o.i%L.length;
  return shot(L[i],A.currentTime+(o.t||0),v,(o.r||1)*(1+(R()-.5)*(o.w==null?.09:o.w)),o.pan?panner(o.pan,fx):fx,o.wet==null?.10:o.wet,o.hold,o.rel||.06,o.up)}
// a note on an instrument, outside the tune
function note(k,m,v,t,wet,hold){if(!(m>0))return;const z=A&&near(k,m);if(!z)return;shot(z,A.currentTime+(t||0),v,Math.pow(2,(m-z.m)/12),fx,wet==null?.45:wet,hold,.25)}
/* ---------- the band ---------- */
const SONGS=B.songs.map(s=>({n:s.n,bpm:s.b,len:s.l,bar:s.r,grid:s.g/12,star:s.s,chords:s.c,home:s.h,alt:s.a,kit:s.k,tam:s.t,
  parts:s.p.map(([name,ins,g,frm,pan,kind,e])=>{const ev=[];let t=0;for(let i=0;i<e.length;i+=4){t+=e[i];ev.push({b:t/12,n:e[i+1],d:e[i+2]/12,v:e[i+3]/10})}return{name,ins,g,frm,pan,lead:kind===1,sus:kind===2,ev}})}));
const BLOWN={rec:1,oca:1,har:1,psal:1,bow:1,vv:1,fl:1,hn:1};
let starAt=0,starM=0,lit=-9,W=0,song=-1,band=null,at0=0,b0=0,bpm=100,done=0,E=0,sing=0,dip=0,playing=false,lastTick=-9;
let lift=0,liftAt=1e9,ride=0,sky=0,rests=0,began=1e9;const up=b=>b>=liftAt-1e-6?lift:0;// the key goes up a step at beat liftAt; ride: on a giant's back; sky: how long you have been off the ground
function strike(i){// a new tune: the old players fade, the new ones start at the top
  const t=A.currentTime;if(band)for(const p of band){p.g.gain.cancelScheduledValues(t);p.g.gain.setTargetAtTime(0,t,.22);setTimeout(()=>p.g.disconnect(),2600)}
  song=i;starAt=starM=0;lift=0;liftAt=1e9;const S=SONGS[i];at0=t+(band?.12:.05);b0=done=0;bpm=S.bpm[playing?0:2];
  band=S.parts.map(p=>({p,i:0,lap:0,g:gain(0,panner(p.pan,music))}));for(const k of S.kit)band.push({k,i:0,g:gain(0,panner(k[4]*.6-.15,music))});
}
const ramp=(e,f)=>f?clamp((e-f)/.14+.15,0,1)*(e>=f?1:0):1;
function play(t,look){
  const S=SONGS[song],now=b0+(t-at0)*bpm/60,want=playing?S.bpm[0]+(S.bpm[1]-S.bpm[0])*Math.pow(E,1.2):S.bpm[2];at0=t;b0=now;bpm+=(want-bpm)*.03;
  const to=now+look*bpm/60,sec=60/bpm,when=b=>Math.max(t,t+(b-now)*sec);
  const floor=clamp(1-ride-sky,0,1);for(const c of band){
    if(c.p){const p=c.p;let v=p.g*ramp(E,p.frm);if(p.lead)v*=playing?.60+.12*E+.34*sing:.74;c.g.gain.setTargetAtTime(v,t,sing>.6?.09:.3);
      for(;;){const e=p.ev[c.i],b=e.b+c.lap*S.len;if(b>=to)break;if(b>=done-1e-6&&v>.004){const n=e.n+up(b),al=p.name==='lead'&&c.lap%2&&find('n:'+S.alt[0]),k=al?S.alt[0]:p.ins,z=near(k,n);if(z){const h=e.d*sec,bl=BLOWN[k];shot(z,when(b)+(R()-.3)*.009,e.v*(.9+.2*R())*(bl?.8:1)*(al?S.alt[1]:1),Math.pow(2,(n-z.m)/12),c.g,0,bl?h:Math.max(h,.5)+.25,bl?.05:.22,p.sus?Math.min(.12,h*.3):bl?.012:0)}}
        if(++c.i>=p.ev.length){c.i=0;c.lap++}}
    }else{const[k,pat,step,g,frm]=c.k,v=playing&&E>=frm?g*ramp(E,frm)*floor:0;c.g.gain.setTargetAtTime(v,t,floor<1?.05:.03);if(v<.004){c.i=-1;continue}
      const go=(b,a)=>{if(b<done-1e-6||b>=to)return;const L=find(k);if(!L)return;const z=L[k==='tick'?R()*L.length|0:R()*L.length|0];shot(z,when(b)+(R()-.4)*.006,a*(.86+.24*R()),1+(R()-.5)*.03,c.g,k==='clap'||k==='book'?.10:0)};
      if(pat){const st=step/12,n=pat.length;for(let q=Math.ceil(done/st-1e-6);q*st<to;q++)if(pat[q%n]==='x')go(q*st,q%n===0?1:.72)}
      else{const lap=Math.floor(done/S.len);for(const l of[lap,lap+1])for(const[a,v]of S.tam)go(a/12+l*S.len,v)}}
  }
  done=Math.max(done,to);
}
// where the tune is now, and the notes that belong there
const beat=()=>b0+(A.currentTime-at0)*bpm/60,chord=b=>{const c=SONGS[song].chords,n=c.length,l=up(b),k=c[(Math.floor(b)%n+n)%n];return l?k.map(m=>(m+l)%12):k};
const RUN={glk:[79,103],vib:[71,91],xyl:[74,98],chi:[72,96],harp:[60,92]};
const ladder=(k,b)=>{const c=chord(b),[a,z]=RUN[k],o=[];for(let m=a;m<=z;m++)if(c.includes(m%12))o.push(m);return o};
// the next small division of the beat, so whatever you catch falls in time
const inTime=q=>{const b=beat();let n=Math.ceil(b/q-.12)*q;if(n<=starAt+q*.5)n=starAt+q;starAt=n;return{t:Math.max(0,(n-b)*60/bpm),b:n}};
// a run of notes from this moment's chord: up or down, on the harp unless told otherwise
function sweep(n,v,gap,o){if(song<0||!A)return;o=o||{};const L=ladder(o.k||'harp',beat());let i=o.at!=null?Math.floor(o.at*L.length):0;for(let k=0;k<n;k++){const m=L[clamp(o.down?i-k:i+k,0,L.length-1)];note(o.k||'harp',m,v*(o.fade?1-k/n*.6:.7+.3*k/n),(o.t||0)+k*gap*(o.slow?1+k*.18:1),.5)}}
const bass=(v,t)=>{if(song<0||!A)return;const m=36+chord(beat())[0];note('harp',m,v,t,.4);note('harp',m+12,v*.7,t,.4)};
// a hurt: for a moment the band goes under a blanket
const muffle=(f,hold)=>{const t=A.currentTime,q=tone.frequency;q.cancelScheduledValues(t);q.setValueAtTime(Math.max(300,q.value),t);q.exponentialRampToValueAtTime(f,t+.05);q.setValueAtTime(f,t+hold);q.exponentialRampToValueAtTime(16000,t+hold+.9);dip=t+hold+.95};
let wet=false,calls=4,hopN=0,roll=null;
const S={
 get ready(){return ready},all:()=>others(),start,
 mute(m){on=!m;if(out)out.gain.setTargetAtTime(on?1:0,A.currentTime,.05)},
 hush(p){away=!!p;if(!A)return;if(p){clearTimeout(look);nudge(()=>A.suspend())}else wake()},
 get dead(){return dead},
 // every frame: where you are, how fast, how well
 tick(g){
  if(!A||away)return;const now=root.performance.now();if(A.state!=='running'){if(now-asked>1500&&!dead){asked=now;nudge(()=>A.resume())}return}
  const t=A.currentTime,dt=clamp(t-lastTick,0,.1);if(t!==lastTick)stood=now;else if(now-stood>900&&!dead){stood=now+2500;wake()}if(t-lastTick>.4)at0=t;lastTick=t;
  W=g.world%5;playing=!!g.on;ride=playing&&g.ride?1:0;sky+=((playing&&g.air?1:0)-sky)*Math.min(1,dt*(g.air?3:14));const e=playing?Math.max(g.flow,g.pow?.95:0):0;E+=(e-E)*Math.min(1,dt*(e>E?2.2:1.1));sing=Math.max(0,sing-dt*.20);
  if(playing&&rests>t)rests=t;if(packs.band&&packs.band.b&&t>=rests){if(!playing)began=1e9;else if(began>t)began=t;const w=g.on&&g.chase?5:W,s=w<5&&g.second&&packs.str&&packs.str.b&&(song===w+6||t-began<2.5||!playing)?w+6:w;if((s!==song||rests)&&packs['w'+w]&&packs['w'+w].b){strike(s);rests=0}if(song>=0&&band)play(t,.17)}
  // the last stretch: a cymbal rises and the whole tune steps up into a brighter key on the next bar
  if(song>=0&&playing&&!rests){const S=SONGS[song];if(g.last&&!lift){const b=beat(),need=1.45*bpm/60;liftAt=Math.ceil((b+need)/S.bar)*S.bar;lift=2;hit('swell',.42,{t:Math.max(0,(liftAt-b)*60/bpm-1.5),wet:.3,w:.01});hit('crash',.22,{t:(liftAt-b)*60/bpm,wet:.3})}else if(!g.last&&lift&&beat()>liftAt+1){lift=0;liftAt=1e9}}
  thin.frequency.setTargetAtTime(20+420*sky,t,.06);
  for(let i=0;i<5;i++)hum('a'+i,i===W?(g.under?.04:playing?.34-.12*E:.62):0,.5);
  hum('rain',g.rain?g.rain*(g.under?.10:.62):0,.5);
  hum('wind',playing&&!g.under?clamp((g.v-10)*.008,0,.11)+(g.glide?.05:0)+.26*(g.gale||0):0,.25,.85+clamp(g.v,0,30)*.018);
  hum('flap',playing&&g.glide&&!g.under?.24:0,g.glide?.07:.12,.9+clamp(g.v,0,30)*.02);hum('under',g.under?.75:0,.08);
  if(!!g.under!==wet){wet=!!g.under;tone.frequency.cancelScheduledValues(t);tone.frequency.setTargetAtTime(wet?620:16000,t,wet?.05:.16);if(wet)hit('bubble',.5,{t:.12})}
  if(g.danger>.05&&playing)music.gain.setTargetAtTime(.72+.3*g.danger,t,.2);else music.gain.setTargetAtTime(ride?.34:playing?.44+.46*E:.42,t,ride?.08:.25);
  calls-=dt;if(calls<0){calls=9+R()*14;if(W===3)hit('owl',.13,{pan:R()-.5,wet:.7,w:.12});if(W===1)hit('gull',.10,{pan:R()-.5,wet:.35,w:.15});if(W>1&&R()<.4)hit('v'+W,.05,{pan:R()-.5,wet:.8,r:1.1})}
 },
 // a star: a touch of paper at once, then the next note up, in time
 star(n){if(!A)return;hit('tick',.16,{r:1.5,wet:0});if(song<0)return;const t=A.currentTime,S=SONGS[song];if(t-lit>1.6||n<=1)starM=0;lit=t;const q=inTime(S.grid>.4?.25:S.grid);if(q.t>.34)return;sing=Math.min(1,sing+.34);
  const L=ladder(S.star,q.b);let i=L.findIndex(m=>m>starM);if(!starM)i=1;if(i<0)i=Math.max(0,L.length-4);starM=L[i];const v=.40+Math.min(n,20)*.013;note(S.star,starM,v,q.t,.5);note('harp',starM-12,v*.5,q.t,.4);if(n>8&&n%4===0&&L[i+2])note(S.star,L[i+2],v*.6,q.t+.01,.6)},
 crane(){hit('flutter',.42);sweep(5,.42,.075,{k:'chi',at:.2})},
 hop(n){hit('hop',.55,{r:1+.05*n});sweep(2,.30,.055,{at:.45+.1*Math.min(n,3)})},
 jump(){hit('jump',.44,{w:.16});hit('swing',.13,{r:1.25})},
 fold(v){hit('fold',Math.min(.4,(v||.16)*.95),{w:.14})},
 land(v){const q=clamp(v/18,.10,1);hit('land',.08+.56*q,{r:1.12-.2*q,wet:.06+.1*q});if(q>.45)hit('step',.4*q,{t:.03})},
 perfect(n){hit('land',.62);hit('bd',.5);sweep(3+Math.min(n,3),.46,.028,{at:.15});bass(.42)},
 splash(v){hit('splash',clamp(.28+v*.035,.3,1),{wet:.2});for(let i=0;i<4;i++)hit('drip',.13,{t:.16+i*.09+R()*.05,r:1.1+R()*.7,wet:.3})},
 leap(){hit('slide',.42,{r:1.25});sweep(3,.34,.06,{at:.5})},
 pad(n){hit('drip',.5,{r:.7+.06*(n%5)});hit('step',.4);if(song>=0){const L=ladder('xyl',beat());note('mar',L[n%L.length]-12,.62)}},
 // you were hurt: paper crushed and torn, the drum, and the band under a blanket
 crumple(){if(!A)return;hit('ouch',1.0);hit('rip',.55,{t:.04});hit('bdx',.62);muffle(420,.35);sing=0},
 // paper streamers torn through at a run
 tear(){hit('rip',.6,{r:1.15});hit('crush',.4,{t:.06,r:1.25,wet:.2});hit('riffle',.45,{t:.1,wet:.2});hit('crash',.26,{wet:.35})},
 hoof(v){hit('slam',.30*v,{r:.62+R()*.08,w:.04});hit('bdx',.26*v,{r:1.1+R()*.1,w:.04})},
 step(v){hit('step',.04+v*.07,{w:.2,wet:.03,pan:(hopN^=1)?-.16:.02})},
 snip(d){if(d<=0)return;hit('snip',.75*d,{pan:-.45,w:.06,wet:.16})},
 // a new place: the map is unfolded, the cymbal swells and the harp runs up
 world(){hit('open',.85);hit('riffle',.45,{t:.35});hit('swell',.36,{wet:.3});sweep(12,.40,.075,{t:.3});hit('trees',.34,{t:1.1,wet:.4})},
 great(k){if(k==='cart'){hit('bdx',.45,{r:1.5});hit('tick',.6,{r:.6,t:.02});hit('slam',.35,{r:1.4,t:.05});hit('whoosh',.6,{t:.1,r:1.1});return}hit('brolly',.9);hit('riffle',.62,{r:1.05,t:.03});hit('riffle',.5,{r:1.25,t:.80});hit('book',.34,{r:1.3,t:1.16});hit('whip',.5,{t:.12});hit('bdx',.95,{t:.10,wet:.3});hit('trees',.40,{t:.18,wet:.4});sweep(k==='elephant'?6:10,.5,.042,{t:.12,at:k==='elephant'?0:.25});sing=1;
  if(k==='elephant'){hit('trumpet',.62,{t:.24,wet:.35,w:.04});hit('timp',.6,{t:.10,i:0})}else if(k==='dragon'){hit('gong',.50,{t:.10,wet:.4});hit('flutter',.6,{t:.32,r:.7})}else{hit('whoosh',.8,{t:.05,r:1.15});hit('crash',.24,{t:.1})}},
 // a giant throws you into the sky, and calls after you
 // on a giant's back: the band holds its breath and the drums roll, louder with every step
 mount(){hit('bd',.6,{wet:.2});roll=hit('roll',.55,{up:1.7,wet:.2,w:.02});hit('swell',.34,{t:.35,wet:.3,w:.02})},
 toss(){if(roll){roll.gain.cancelScheduledValues(A.currentTime);roll.gain.setTargetAtTime(0,A.currentTime,.03);roll=null}hit('crash',.34,{wet:.3});hit('timp',.8,{i:0,wet:.3});hit('whip',.8);hit('bdx',.72,{wet:.3});hit('whoosh',.7,{t:.05,r:.8});hit('trees',.34,{t:.2,wet:.4});hit('v'+W,.62,{t:.16,wet:.45});sweep(12,.50,.050,{t:.10,at:.05});sing=1},
 call(){hit('v'+W,.60,{wet:.45});hit('swell',.3,{wet:.3})},
 ungreat(){hit('crush',.6,{r:1.1});hit('treed',.26,{wet:.4});sweep(5,.30,.07,{down:1,at:.8})},
 stomp(v=1,r=1){hit('slam',.85*v,{r:.85*r});hit('bdx',.95*v,{wet:.25,r})},
 card(i){hit('flick',.45);if(song>=0){const L=ladder('harp',beat());note('harp',L[(i+3)%L.length],.42)}},
 dive(){hit('slide',.55,{r:1.5});hit('swing',.5,{r:.8})},
 roll(){hit('riffle',.75,{r:1.3});hit('land',.22,{r:1.2});bass(.20)},
 slam(){hit('slam',.85);hit('bd',.75,{wet:.15})},
 gear(n){hit('riffle',.52,{r:1+.05*n});hit('slide',.24,{r:1.1});hit('timp',.34+.07*n,{i:n>2?1:0,wet:.25});sweep(4+n,.42+.03*n,.045,{at:.12*n,t:.03})},
 gearDown(){hit('crush',.30,{r:1.2,hold:.3});sweep(3,.26,.09,{down:1,at:.4})},
 spent(){hit('flutter',.16,{r:1.5,hold:.10})},
 near(){hit('swing',.62,{r:.95});hit('flick',.40,{t:.03})},
 trick(n){hit('whip',.42,{r:1.2});sweep(Math.min(n+2,7),.38,.05,{k:song>=0?SONGS[song].star:'glk',at:.3})},
 clack(v){hit('tick',.55*v,{r:.62+R()*.06,w:.04});hit('step',.6*v,{r:.72+R()*.06,t:.045,w:.04});if(v>.9)hit('slam',.4,{r:1.2})},
 lamp(n){hit('brolly',.42,{r:1.35+.04*(n%8),w:.02});hit('flick',.35);if(song>=0){const L=ladder('glk',beat()),i=Math.min(n,L.length-3);note('glk',L[i],.52);note('mar',L[i]-24,.60);note('glk',L[Math.min(L.length-1,i+2)],.30,.09)}},
 man(n){hit('pop',.85,{r:.9+.03*(n%6)});hit('crush',.45,{r:1.05,hold:.3});if(song>=0){const L=ladder('xyl',beat());note('xyl',L[Math.min(n,L.length-1)],.55);note('mar',L[Math.min(n,L.length-1)]-12,.5)}},
 bop(n){hit('drip',.62,{r:.85+.05*Math.min(n,9),w:.02});hit('flick',.35);if(song>=0){const L=ladder('xyl',beat()),i=Math.min(n,L.length-3);note('mar',L[i]-12,.65);note('xyl',L[i+1],.40,.05)}},
 whee(){hit('whoosh',.95,{r:.92});hit('flutter',.55,{t:.06,r:1.15});hit('bdx',.5,{wet:.25});sweep(5,.42,.045,{at:.12})},
 dash(){hit('whoosh',1.0,{r:1.1});hit('slide',.62,{r:1.05});hit('flutter',.34,{t:.1,r:1.3})},
 loop(){hit('spin',.55,{r:1.1});sweep(9,.34,.10,{at:.1})},
 gold(){hit('pop',.34);hit('trees',.45,{wet:.45});hit('trir',.40,{wet:.4});sweep(7,.42,.05,{k:'glk',at:.1});hit('timp',.42,{i:0,wet:.25});sing=1},
 smash(){hit('pop',.80);hit('crush',.52,{r:1.25,hold:.28});hit('bd',.4);if(song>=0){const L=ladder('xyl',beat());note('xyl',pick(L.slice(2,6)),.36)}},
 // the weather: thunder a long way off, paper flowers going up over the roofs, and a rainbow that opens like a fan
 thunder(){hit('thun',.62,{wet:.25});hit('roll',.10,{wet:.4,t:.1})},
 burst(p,v){hit('swing',.10*v,{r:1.5,pan:p,wet:.4});hit('pop',.34*v,{r:.52,t:.5,pan:p,wet:.8});hit('bdx',.20*v,{r:1.5,t:.5,pan:p,wet:.5});hit('trir',.05*v,{r:.8+.5*R(),t:.55,pan:p,wet:.7});hit('flutter',.13*v,{r:1.3,t:.56,pan:p,wet:.5})},
 rainbow(){hit('riffle',.42,{r:.8,wet:.25});hit('open',.30,{r:1.1,t:.1,wet:.2});sweep(14,.40,.085,{at:.05,t:.05});sweep(6,.26,.10,{k:'chi',at:.3,t:.6});sing=1},
 flag(){hit('flutter',.55);hit('timp',.5,{i:1,wet:.25});sweep(6,.42,.055,{at:.25});hit('tri',.4,{wet:.4})},
 // the end of a world: the band stops dead and only the drums are left, while the scissors come
 brink(){if(!A)return;const t=A.currentTime;if(band){for(const p of band){p.g.gain.cancelScheduledValues(t);p.g.gain.setTargetAtTime(0,t,.06)}const old=band;setTimeout(()=>old.forEach(p=>p.g.disconnect()),900);band=null}rests=t+9;roll=hit('roll',.95,{up:.9,wet:.2,w:.02});hit('swell',.4,{wet:.3,w:.02})},
 clang(){if(roll){roll.gain.cancelScheduledValues(A.currentTime);roll.gain.setTargetAtTime(0,A.currentTime,.03);roll=null}hit('snip',.9,{r:.62,wet:.3});hit('gong',.34,{r:1.9,wet:.4});hit('trir',.42,{r:.55,wet:.4});hit('slam',.9);hit('crush',.6,{t:.03,r:1.1});hit('whoosh',.6,{t:.12,r:1.1});hit('spin',.34,{t:.2,r:1.2,wet:.2})},
 // home: the band stops together, one breath, and everyone lands on the last chord. Then the tune begins again, quietly
 win(){if(!A)return;hit('riffle',.52,{r:1.05,t:.02,wet:.15});hit('whip',.34,{r:1.15,t:.06,wet:.2});const t=A.currentTime,k=song<0?4:(SONGS[song].home+(lift&&beat()>=liftAt?lift:0))%12,at=.30,o=(m,a)=>{while(m<a)m+=12;return m};
  if(band){for(const p of band){p.g.gain.cancelScheduledValues(t);p.g.gain.setTargetAtTime(0,t,.05)}const old=band;setTimeout(()=>old.forEach(p=>p.g.disconnect()),900);band=null}rests=t+3.8;
  const V=k+7,I=k,say=(ins,m,v,w,h)=>note(ins,m,v,w,.45,h);
  for(const[ins,lo,v]of[['cs',36,.8],['harp',36,.8],['hn',48,.42],['vs',62,.6],['vs',67,.5],['harp',55,.6]])say(ins,o(V%12,lo),v,0,.22);say('vs',o((V+4)%12,62),.55,0,.22);say('harp',o((V+10)%12,60),.6,0,.22);hit('timp',.55,{i:1,wet:.25});
  say('cs',o(I,36),.9,at);say('harp',o(I,36),.95,at);say('harp',o(I,48),.8,at);for(const[d,lo]of[[0,48],[7,48]])say('hn',o((I+d)%12,lo),.50,at,2.2);for(const[d,lo]of[[4,64],[7,67],[0,72]])say('vv',o((I+d)%12,lo),.44,at,1.9);for(const[d,lo]of[[0,60],[4,64],[7,67]])say('vs',o((I+d)%12,lo),.5,at);
  hit('crash',.50,{t:at,wet:.25});hit('timp',.85,{t:at,i:0,wet:.3});hit('bdx',.75,{t:at});const T=[0,4,7];for(let i=0,m=o(I,60),q=0;m<=92;q++){m=o(I,60)+12*Math.floor(q/3)+T[q%3];if(m>92)break;note('harp',m,.5,at+.05+i*.055,.5);if(m+12<=103&&m>=72)note('glk',m+12,.32,at+.42+i*.055,.5);i++}
  hit('claps',.50,{t:at+.45,wet:.12,w:.02});sing=1},
 lit(i){hit('book',.5);hit('timp',.36+.1*i,{i:i?1:0,wet:.3});hit('trir',.30,{wet:.4});sweep(3+i*2,.44,.05,{k:'glk',at:.15+.12*i})},
 buy(){hit('book',.85,{i:1,r:.8});hit('bd',.5);hit('riffle',.42,{t:.08});sweep(6,.40,.05,{k:'glk',t:.1,at:.15})},
 best(){hit('book',.9,{i:1,r:.75});hit('bd',.7);hit('timp',.6,{i:0,wet:.3});hit('crash',.42,{t:.03,wet:.3});hit('riffle',.4,{t:.08});sweep(9,.42,.055,{k:'glk',t:.12,at:.14})},
 end(){hit('crush',.62,{r:.9});hit('treed',.30,{t:.2,wet:.4});sweep(6,.40,.13,{down:1,at:.75,t:.12,slow:1,fade:1});if(A)muffle(900,.5)},
 // a card drops in on its two threads, and swings to rest
 hang(){hit('slide',.34,{r:1.35});hit('flutter',.16,{t:.05,r:1.3,hold:.25});hit('book',.34,{t:.26,i:1,r:1.15});hit('fold',.10,{t:.62,r:.85});hit('fold',.05,{t:.98,r:.8})},
 tap(){hit('flick',.40);hit('fold',.22,{t:.02})}
};
root.FoldSound=S;
})(window);
