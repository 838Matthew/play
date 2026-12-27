// The page "Your games": three games to choose from, how to put Fold on a phone, and a copy to keep somewhere safe.
(function(root){
'use strict';
const S=root.FoldSaves,A=root.APP,$=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const when=t=>{if(!t)return'';const d=new Date(t),n=new Date(),k=Math.round((new Date(n.getFullYear(),n.getMonth(),n.getDate())-new Date(d.getFullYear(),d.getMonth(),d.getDate()))/864e5);return k<=0?'Played today':k===1?'Played yesterday':'Played '+d.toLocaleDateString('en-GB',{day:'numeric',month:'long'})};
const called=g=>g.save&&g.save.name||'Game '+g.n;
// what to press, as it looks on each kind of phone
const P=d=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+d+'</svg>',PIC={dots:P('<g class="d"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></g>'),more:P('<g class="d"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></g>'),share:P('<path d="M12 15V3.5M7.8 7.400L12 3.300l4.200 4.100M8 10.500H6v10h12v-10h-2"/>'),add:P('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.300v7.400M8.300 12h7.400"/>'),compass:P('<circle cx="12" cy="12" r="9"/><path d="M15.700 8.300l-2.300 5.100-5.100 2.300 2.300-5.100z"/>'),link:P('<path d="M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1"/>')};
root.FoldBook=api=>{
  const go=n=>{S.pick(n);api.fold(()=>location.reload())};let sure=0,note='',mend=0;
  function games(){
    const e=$('bGames');e.textContent='';
    for(const g of S.list()){
      const s=g.save,c=el('div','gm'+(g.on?' on':'')+(s?'':' none')),p=api.papers[s&&s.paper||0]||api.papers[0],b=el('button','pic');if(s){const k=p.c;b.style.setProperty('--a',k[0]);b.innerHTML=api.svg(s.pet||'fox',96,k)}else b.innerHTML='<i></i>';
      const t=el('span','tx');t.append(el('b',null,s?called(g):g.on?'Game '+g.n:'Empty sheet'));t.append(el('small',null,s?S.stars(s)+' of 120 stars'+(s.at?', '+when(s.at).replace('P','p'):''):g.on?'You are here. It saves itself.':'Start a new game here'));
      c.append(b,t);const w=el('span','act');
      if(g.on)w.append(el('em',null,'Playing'));else{const o=el('button','sm',s?'Play':'Start');o.onclick=()=>{api.tap();go(g.n)};w.append(o);b.onclick=o.onclick}
      if(s){const r=el('span','lk'),n=el('button',null,'Rename'),x=el('button',sure===g.n?'sure':'',sure===g.n?'Yes, clear it':'Clear');n.onclick=()=>{api.tap();name(g,t)};x.onclick=async()=>{api.tap();if(sure!==g.n){sure=g.n;games();setTimeout(()=>{if(sure===g.n){sure=0;games()}},5000);return}sure=0;await S.clear(g.n);if(g.on)go(g.n);else games()};r.append(n,x);t.append(r)}
      c.append(w);e.append(c)}
  }
  function name(g,t){const i=el('input');i.maxLength=14;i.value=g.save.name||'';i.placeholder='Game '+g.n;i.setAttribute('aria-label','Name of this game');i.autocomplete='off';i.enterKeyHint='done';let done=0;
    const end=()=>{if(done)return;done=1;if(g.on)api.save.name=i.value.trim().slice(0,14);S.rename(g.n,i.value);if(g.on)api.keep();games();api.home()};i.onblur=end;i.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')i.blur()};i.onkeyup=e=>e.stopPropagation();t.firstChild.replaceWith(i);i.focus();i.select()}
  // ---- on this phone
  function phone(){
    const e=$('bPhone');e.hidden=!A;if(!A)return;const s=A.state,h=$('bState');h.className='st8 '+(s.done?'ok':s.why?'wait':'');h.textContent='';
    const f=s.done?1:s.all?s.got/s.all:0,mb=n=>(n/1e6).toFixed(1);
    h.append(el('b',null,s.done?'Ready to play offline':s.why==='room'?'This '+A.word+' is full':s.why==='private'?'Offline play needs a normal window':s.why?'Waiting for a signal':'Saving Fold on this '+A.word));
    h.append(el('small',null,s.done?(s.update?'A new version is ready. It opens by itself the next time you are home.':'All of Fold is on this '+A.word+'. '+(A.word==='computer'?'It works without internet too.':'It works in flight mode too.')):s.why==='room'?'Fold needs '+Math.ceil(s.all/1e6)+' MB. Make some room and it carries on by itself.':s.why==='private'?'You can play here, but nothing stays when you close it.':mb(s.got)+' of '+mb(s.all)+' MB. '+(s.why?'It carries on where it stopped.':'You can play in the meantime.')));
    if(!s.done&&s.why!=='private'){const b=el('i','bar'),q=el('b');q.style.width=f*100+'%';b.append(q);h.append(b)}
    if(s.moved){const l=el('a','rib',null);l.append(el('b',null,'Fold has a new home'));l.href=s.moved;S.pack().then(t=>{l.href=s.moved+(t?'#move='+t:'')});h.append(el('small',null,'Your games come along when you press this.'),l)}
    const w=$('bHow');if(w.dataset.k!==A.kind+A.installed+A.canInstall()){w.dataset.k=A.kind+A.installed+A.canInstall();w.textContent='';if(!A.installed){
      const q=A.steps();w.append(el('h2',null,q.title));if(q.text)w.append(el('p',null,q.text));
      if(A.canInstall()){const b=el('button','rib');b.append(el('b',null,'Put it on my '+A.word));b.onclick=()=>{api.tap();A.install().then(phone)};w.append(b)}
      else{const o=el('ol');for(const[k,t]of q.steps){const l=el('li'),i=el('i');i.innerHTML=k==='icon'?'<img src="'+A.icon+'" alt="">':PIC[k];const x=el('span');for(const[j,z]of t.split('*').entries())x.append(j&1?el('b',null,z):z);l.append(i,x);o.append(l)}w.append(o);if(q.copy){const b=el('button','rib');b.append(el('b',null,'Copy the link'));b.onclick=()=>{api.tap();put(q.copy,b.firstChild,'Copied')};w.append(b)}if(q.note)w.append(el('p','nt',q.note))}}}
    $('bVer').textContent='Version '+A.n+', '+A.v;
  }
  async function put(t,b,yes){let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(e){const a=el('textarea');a.value=t;a.readOnly=true;a.className='off';document.body.append(a);a.select();a.setSelectionRange(0,t.length);try{ok=document.execCommand('copy')}catch(e){}a.remove()}const o=b.dataset.o||(b.dataset.o=b.textContent);b.textContent=ok?yes:'That did not work';setTimeout(()=>{b.textContent=o},2600);return ok}
  // ---- a copy to keep
  const say=t=>{$('bNote').textContent=note=t};
  async function take(){const t=await S.pack();if(!t){say('There is nothing to copy yet. Play a stage first.');return}if(await put(t,$('bTake'),'Copied'))say('Copied. Paste it into Notes or a message to yourself. To get your games back, bring that text here.')}
  function give(){const a=$('bText');a.hidden=!a.hidden;$('bRead').hidden=a.hidden;if(!a.hidden){a.value='';a.focus();say('Paste the copied text above.')}else say('')}
  async function read(t){const g=await S.open(t);if(!g||!g.length){say(t.trim()?'Some of the text is missing. Copy all of it, from '+S.MARK+' to the end.':'Paste the copied text above.');return}
    api.keep();const o=await S.bring(g);$('bText').hidden=$('bRead').hidden=true;const c=n=>n===1?'One game':n===2?'Two games':'Three games';
    if(o.now&&S.list().find(q=>q.n===o.first&&q.on)){go(o.first);return}games();say(o.now?c(o.now)+(o.now===1?' is':' are')+' here now. Press Play beside it.':o.full?'All three places are taken. Clear one first, then try again.':'That game is already here, just as far.')}
  $('bTake').onclick=()=>{api.tap();take()};$('bGive').onclick=()=>{api.tap();give()};$('bRead').onclick=()=>{api.tap();read($('bText').value)};
  for(const i of['pointerdown','keydown','keyup'])$('bText').addEventListener(i,e=>e.stopPropagation());
  // ---- the tag on the home page: whose game this is, and whether Fold is on the phone yet
  function tag(){const b=$('tBook'),s=A&&A.state,g=S.list().find(q=>q.on),busy=s&&!s.done&&s.all&&s.why!=='private',f=busy?s.got/s.all:1;b.className='tag'+(busy?' busy':s&&s.done?' ok':'')+(s&&s.why?' wait':'');b.style.setProperty('--f',f*100+'%');
    const t=busy?(s.why==='room'?'Phone full':s.why?'Waiting for signal':'Saving '+Math.floor(f*100)+'%'):s&&s.fresh?'Ready offline':called(g);if(b.lastChild.textContent!==t)b.lastChild.textContent=t;b.setAttribute('aria-label',t+'. Your games')}
  if(A)A.on(()=>{tag();if(document.body.dataset.mode==='book')phone()});
  // An icon on an Apple Home Screen starts with drawers of its own, empty ones. So the address it is made from carries the games along
  if(A&&(A.ios||A.kind==='mac')&&!A.installed){let t=0;const f=()=>{clearTimeout(t);t=setTimeout(async()=>{const c=await S.pack();try{history.replaceState(null,'',location.pathname+location.search+(c&&c.length<6000?'#take='+c:''))}catch(e){}},900)};S.told.push(f);f()}
  return{draw(){sure=0;say('');$('bText').hidden=$('bRead').hidden=true;games();phone()},tag}};
// a game brought along in the address, from the place where Fold lived before
const inAddress=k=>new RegExp('[#&]'+k+'=('+S.MARK+'\\.[\\w-]+)').exec(location.hash);
root.FoldBook.arrive=async()=>{const m=inAddress('move')||(A&&A.installed&&!S.list().some(g=>g.save)?inAddress('take'):null);if(!m)return false;history.replaceState(null,'',location.pathname+location.search);const g=await S.open(m[1]);if(!g)return false;const o=await S.bring(g);if(o.now&&o.first)S.pick(o.first);return o.now>0};
})(window);
