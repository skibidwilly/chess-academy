// Chess Academy app: intro, main menu and the five sections.
{
const $=s=>document.querySelector(s);
document.body.classList.add('cg-wrap'); // every <piece> picks up the cburnett images
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

/* ---------- saved progress ---------- */
let store={},storeProblem='';
try{const raw=localStorage.getItem('chessAcademy');store=raw?JSON.parse(raw):{};if(!store||typeof store!=='object'||Array.isArray(store))throw new Error('not an object')}
catch(e){storeProblem='Your saved data could not be read.';try{localStorage.setItem('chessAcademy.corrupt-'+Date.now(),localStorage.getItem('chessAcademy')||'')}catch(_){}store={}}
// Repair and migrate saved data so a damaged or older save never breaks the app.
function migrateStore(s){
 const arr=k=>{if(!Array.isArray(s[k]))s[k]=[]},obj=k=>{if(!s[k]||typeof s[k]!=='object'||Array.isArray(s[k]))s[k]={}};
 ['done','solved','openings','games','mistakes'].forEach(arr);['srs','eg'].forEach(obj);
 s.games=s.games.filter(g=>g&&Array.isArray(g.ucis)&&g.ucis.every(u=>typeof u==='string'&&/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(u)));
 s.mistakes=s.mistakes.filter(m=>m&&typeof m.fen==='string'&&typeof m.best==='string');
 if(s.elo&&(typeof s.elo.rating!=='number'||!Array.isArray(s.elo.games)))delete s.elo;
 if(s.pz&&(typeof s.pz.rating!=='number'||typeof s.pz.themes!=='object'))delete s.pz;
 for(const[k,v]of Object.entries(s.srs))if(!v||typeof v.due!=='number')delete s.srs[k];
 s.schema=13;return s}
migrateStore(store);
let saveFailed=false;
const save=()=>{try{localStorage.setItem('chessAcademy',JSON.stringify(store));saveFailed=false}catch(e){if(!saveFailed){saveFailed=true;setTimeout(()=>toast('Saving failed: storage is full. Open Settings and export a backup.'),0)}}};
// Animations are on unless switched off in the sidebar (this ignores the Windows animation setting on purpose).
let RM=store.motion==='off';
const motBtn=document.getElementById('mot');
function setMotion(){document.documentElement.classList.toggle('calm',RM);motBtn.setAttribute('aria-pressed',String(!RM))}
setMotion();motBtn.onclick=()=>{RM=!RM;store.motion=RM?'off':'on';save();setMotion()};

const NAME={k:'king',q:'queen',r:'rook',b:'bishop',n:'knight',p:'pawn'};
const pc=p=>`<piece class="${NAME[p.toLowerCase()]} ${isW(p)?'white':'black'}"></piece>`;
const STAR='<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>';
const say=(el,t,k)=>{el.textContent=t||'';el.classList.remove('good','bad');if(k)el.classList.add(k)};
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function mini(fen){const s=typeof fen==='string'?parseFEN(fen):fen;let h='';for(let i=0;i<64;i++){const p=s.b[i];h+=`<i class="${((i>>3)+(i&7))%2?'dk':'lt'}">${p?pc(p):''}</i>`}return`<div class="mini" aria-hidden="true">${h}</div>`}
function playLine(sans){let s=parseFEN(START);for(const t of sans){const ms=legal(s);const m=ms.find(x=>san(s,x,ms).replace(/[+#]/,'')===t);if(!m)break;s=make(s,m)}return s}

/* ---------- intro ---------- */
{const w=$('.iword');const word='Chess Academy';
 w.innerHTML=[...word].map((c,i)=>`<span style="animation-delay:${1.05+i*.04}s">${c===' '?'&nbsp;':c}</span>`).join('');
 const intro=$('#intro');let gone=false;if(matchMedia('(pointer:coarse)').matches)$('.iskip').textContent='Tap to skip';
 const leave=()=>{if(gone)return;gone=true;intro.classList.add('out');setTimeout(()=>intro.remove(),600)};
 intro.addEventListener('click',leave);addEventListener('keydown',leave,{once:true});
 setTimeout(leave,RM?300:3000)}

/* ---------- coach voice (Windows text-to-speech) ---------- */
const VOICE={on:store.voice!=='off',v:null};
const voiceBtn=document.getElementById('voice');
function pickVoice(){if(!('speechSynthesis' in window))return;const vs=speechSynthesis.getVoices();
 VOICE.v=vs.find(v=>/^en/i.test(v.lang)&&/guy|david|ryan|christopher|mark|eric|andrew|brian/i.test(v.name))||vs.find(v=>/^en-(US|GB)/i.test(v.lang))||vs.find(v=>/^en/i.test(v.lang))||null}
if('speechSynthesis' in window){speechSynthesis.onvoiceschanged=pickVoice;pickVoice()}
function setVoice(){voiceBtn.setAttribute('aria-pressed',String(VOICE.on))}
setVoice();voiceBtn.onclick=()=>{VOICE.on=!VOICE.on;store.voice=VOICE.on?'on':'off';save();setVoice();if(!VOICE.on)stopSpeech()};
const PIECE_WORD={K:'king',Q:'queen',R:'rook',B:'bishop',N:'knight'};
// Turn chess notation into words: "Bxg4+" -> "bishop takes g 4, check".
function sayable(t){
 return t.replace(/\b(O-O-O|O-O)([+#]?)/g,(_,c,x)=>(c==='O-O'?'castles kingside':'castles queenside')+(x==='+'?', check':x==='#'?', checkmate':''))
  .replace(/\b([KQRBN])?([a-h])?([1-8])?(x)?([a-h])([1-8])(=([QRBN]))?([+#])?(?![\w])/g,(m,p,ff,fr,x,tf,tr,_,pr,ck)=>{
   let s=p?PIECE_WORD[p]:(x&&ff?ff:'');if(p&&(ff||fr))s+=' '+(ff||'')+(fr||'');
   s+=(x?' takes ':' ')+tf+' '+tr;if(pr)s+=', promotes to '+PIECE_WORD[pr];if(ck==='+')s+=', check';if(ck==='#')s+=', checkmate';return s.trim()})}
let talkTimer=0,speakId=0,actx=null,curSrc=null,lipRaf=0;
function talk(host,on){const svg=host&&host.querySelector('svg.face');if(svg)svg.classList.toggle('talk',on&&!RM)}
function stopSpeech(){speakId++;cancelAnimationFrame(lipRaf);if(curSrc){try{curSrc.stop()}catch(_){}curSrc=null}if('speechSynthesis' in window)speechSynthesis.cancel()}
// Lip-sync: open the mouth in step with how loud the voice is right now.
function lipSync(host,analyser){
 const svg=host&&host.querySelector('svg.face'),mouth=svg&&svg.querySelector('.mouth');if(!mouth||RM)return;
 svg.classList.remove('talk');mouth.style.transformBox='fill-box';mouth.style.transformOrigin='center top';
 const data=new Uint8Array(analyser.fftSize);let level=0;
 const step=()=>{analyser.getByteTimeDomainData(data);let sum=0;for(let i=0;i<data.length;i++){const v=(data[i]-128)/128;sum+=v*v}
  const rms=Math.sqrt(sum/data.length);level=level*.45+Math.min(1,rms*5.5)*.55;
  mouth.style.transform=`scaleY(${(.35+level*.95).toFixed(3)}) scaleX(${(1-level*.12).toFixed(3)})`;lipRaf=requestAnimationFrame(step)};
 step()}
function endLip(host){cancelAnimationFrame(lipRaf);const m=host&&host.querySelector('svg.face .mouth');if(m)m.style.transform=''}
// Speak a line in Sam's voice (Piper neural voice; Windows voice as a backup) and move his mouth.
// One audio context for speech and board sounds, unlocked by the first touch (iOS needs a user gesture).
function audioCtx(){if(!actx){actx=new (window.AudioContext||window.webkitAudioContext)();sndCtx=actx}if(actx.state==='suspended')actx.resume();return actx}
try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(_){}// play even when the iPhone is on silent, like a game
addEventListener('pointerdown',()=>{try{audioCtx()}catch(_){}},{capture:true,passive:true});
const coachVoiceId=()=>{try{return C().voice||'ryan'}catch(_){return'ryan'}};
// Website: Piper neural voices run in a background worker (voice/voice-worker.js); the voice files download once, then stay cached.
let VW=null,vwN=0;const vwWait={},vwReady={},vwLoading={};
function voiceWorker(){if(VW!==null)return VW;try{VW=new Worker('voice/voice-worker.js',{type:'module'});
 VW.onmessage=e=>{const d=e.data;if(d.type==='progress'){voiceProgress(d);return}const w=vwWait[d.id];if(w){delete vwWait[d.id];w(d)}};
 VW.onerror=()=>{VW=false;for(const k in vwWait){vwWait[k]({ok:false});delete vwWait[k]}}}catch(_){VW=false}return VW}
const vwCall=m=>new Promise(r=>{const w=voiceWorker();if(!w)return r({ok:false});const id=++vwN;vwWait[id]=r;w.postMessage(Object.assign({id},m))});
let vpLast=0;function voiceProgress(d){const el=document.getElementById('voiceProg');const pct=d.total?Math.round(d.loaded/d.total*100):0;
 if(el){el.hidden=false;el.textContent=`Downloading the natural voice… ${pct}%`}if(pct>=100&&el)setTimeout(()=>el.hidden=true,1500)}
function loadNeural(v){if(vwReady[v]||vwLoading[v]||window.coachVoice)return;vwLoading[v]=vwCall({type:'load',voice:v}).then(r=>{if(r.ok){vwReady[v]=true;toast('The coach\'s natural voice is ready.')}else delete vwLoading[v]})}
async function playWav(ab,host,id){const ctx=audioCtx();const buf=await ctx.decodeAudioData(ab);if(id!==speakId)return false;
 const src=ctx.createBufferSource(),an=ctx.createAnalyser(),gain=ctx.createGain();an.fftSize=512;gain.gain.value=1.15;
 src.buffer=buf;src.connect(gain);gain.connect(an);an.connect(ctx.destination);curSrc=src;
 src.onended=()=>{if(curSrc===src)curSrc=null;endLip(host)};src.start();lipSync(host,an);return true}
// Best built-in voice as a stand-in while the natural voice downloads (enhanced/premium voices first).
function bestSystemVoice(){const vs=speechSynthesis.getVoices().filter(v=>/^en[-_]/i.test(v.lang));if(!vs.length)return null;
 const score=v=>(/premium/i.test(v.name)?40:0)+(/enhanced|neural|natural/i.test(v.name)?30:0)+(/^en[-_]US/i.test(v.lang)?5:0)+(/(Aaron|Evan|Nathan|Tom|Alex|Daniel|Guy|Ryan|Davis|Andrew|Brian|Christopher)/.test(v.name)?8:0)-(/(compact|Fred|Albert|Bad News|Bells|Boing|Bubbles|Cellos|Jester|Organ|Trinoids|Whisper|Zarvox|Superstar|Wobble|Bahh|Junior|Ralph)/i.test(v.name)?60:0);
 return vs.sort((x,y)=>score(y)-score(x))[0]}
async function speak(text,host){
 clearTimeout(talkTimer);stopSpeech();const id=speakId;
 const fallback=()=>{talk(host,true);talkTimer=setTimeout(()=>talk(host,false),Math.min(2600,300+text.length*28))};
 if(!VOICE.on){fallback();return}
 if(window.coachVoice){
  try{
   const wav=await window.coachVoice.say(sayable(text),coachVoiceId());
   if(id!==speakId)return;
   if(wav&&wav.byteLength>100){
    if(await playWav(wav.buffer.slice(wav.byteOffset,wav.byteOffset+wav.byteLength),host,id)!==false)return;return}
  }catch(e){if(id!==speakId)return}}
 if(!window.coachVoice){const v=coachVoiceId();
  if(vwReady[v]){talk(host,true);const r=await vwCall({type:'say',voice:v,text:sayable(text)});if(id!==speakId)return;
   if(r.ok){try{if(await playWav(r.wav,host,id)!==false)return}catch(_){}}talk(host,false)}
  else loadNeural(v)}
 if(id!==speakId)return;
 if(!('speechSynthesis' in window)){fallback();return}
 const u=new SpeechSynthesisUtterance(sayable(text));const sv=VOICE.v||bestSystemVoice();if(sv)u.voice=sv;u.rate=coachVoiceId()==='bryce'?1.12:1.0;u.pitch=coachVoiceId()==='bryce'?1.08:1;
 u.onstart=()=>talk(host,true);u.onend=u.onerror=()=>talk(host,false);
 speechSynthesis.speak(u);talkTimer=setTimeout(()=>talk(host,false),Math.max(4000,text.length*90))}
addEventListener('hashchange',stopSpeech);

/* ---------- move sounds (synthesised with Web Audio, no files) ---------- */
let sndCtx=null;const SND={};
// Each sound is rendered once with an OfflineAudioContext, then replayed instantly from a buffer.
// Model: a felt-padded wooden piece landing on a wooden board = a short click, a hollow body resonance and a soft low thump.
function renderSound(type){const sr=44100,len=Math.round(sr*(type==='end'||type==='start'?1.1:type==='check'||type==='promote'||type==='capture-check'?.5:.32));
 const o=new OfflineAudioContext(1,len,sr),out=o.createDynamicsCompressor();out.threshold.value=-10;out.ratio.value=4;out.connect(o.destination);
 const noise=(t,dur,gain,f,q,type2='bandpass')=>{const n=Math.round(sr*dur),b=o.createBuffer(1,n,sr),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,4);
  const s=o.createBufferSource();s.buffer=b;const fl=o.createBiquadFilter();fl.type=type2;fl.frequency.value=f;fl.Q.value=q;const g=o.createGain();g.gain.value=gain;s.connect(fl);fl.connect(g);g.connect(out);s.start(t)};
 const ring=(t,f,dur,gain,typ='sine')=>{const os=o.createOscillator(),g=o.createGain();os.type=typ;os.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.002);g.gain.exponentialRampToValueAtTime(.0005,t+dur);os.connect(g);g.connect(out);os.start(t);os.stop(t+dur+.02)};
 const tock=(t,k=1,pitch=1)=>{noise(t,.012,1.1*k,2600*pitch,1.4);ring(t,640*pitch,.07,.32*k);ring(t,1190*pitch,.045,.16*k);ring(t,1870*pitch,.025,.08*k);ring(t,170*pitch,.06,.35*k)};
 const chime=(t,fs,gain,dur)=>fs.forEach((f,i)=>{ring(t+i*.07,f,dur,gain);ring(t+i*.07,f*2.01,dur*.6,gain*.25)});
 switch(type){
  case'move':tock(0);break;
  case'capture':noise(0,.008,1.3,4200,1.2);tock(.012,1.25,.86);noise(.012,.05,.5,900,.8);break;
  case'castle':tock(0,.95);tock(.085,.95,.94);break;
  case'check':tock(0);chime(.03,[880,1318],.09,.35);break;
  case'capture-check':noise(0,.008,1.3,4200,1.2);tock(.012,1.25,.86);chime(.04,[880,1318],.09,.35);break;
  case'promote':tock(0);chime(.04,[784,988,1318],.08,.4);break;
  case'premove':noise(0,.01,.6,3200,1.8);ring(0,900,.03,.08);break;
  case'illegal':ring(0,180,.12,.18,'triangle');ring(.05,150,.12,.14,'triangle');break;
  case'lowtime':ring(0,1500,.05,.12);ring(.12,1500,.05,.12);break;
  case'start':chime(0,[523,659,784],.07,.7);break;
  case'end':chime(0,[784,659,523,392],.08,.8);break}
 return o.startRendering()}
function playSound(type){if(store.sound==='off')return;
 try{const ctx=audioCtx();const go=b=>{const s=ctx.createBufferSource();s.buffer=b;const g=ctx.createGain();g.gain.value=.9;s.connect(g);g.connect(ctx.destination);s.start()};
  if(SND[type]&&SND[type].then)SND[type].then(go);else if(SND[type])go(SND[type]);else SND[type]=renderSound(type).then(b=>{SND[type]=b;go(b);return b})}catch(_){}}
// Render the common sounds ahead of time so the very first move has no delay.
setTimeout(()=>{try{if(window.OfflineAudioContext)for(const t of['move','capture','castle','check','premove'])if(!SND[t])SND[t]=renderSound(t).then(b=>SND[t]=b)}catch(_){}},1500);

/* ---------- effects ---------- */
function burst(host){if(RM)return;const cols=['#5f9b3c','#f0b400','#ebecd0','#739552','#ff7a59'];
 for(let k=0;k<34;k++){const s=document.createElement('i');s.className='fx';s.style.background=cols[k%cols.length];host.appendChild(s);
  const a=Math.random()*Math.PI*2,d=120+Math.random()*200,x=Math.cos(a)*d,y=Math.sin(a)*d-80;
  s.animate([{transform:'translate(-50%,-50%)',opacity:1},{transform:`translate(calc(-50% + ${x}px),calc(-50% + ${y+140}px)) rotate(${Math.random()*720}deg) scale(.6)`,opacity:0}],{duration:900+Math.random()*500,easing:'cubic-bezier(.15,.7,.3,1)'}).onfinish=()=>s.remove()}}
function shake(el){if(RM)return;el.animate([{transform:'none'},{transform:'translateX(-9px)'},{transform:'translateX(8px)'},{transform:'translateX(-5px)'},{transform:'translateX(3px)'},{transform:'none'}],{duration:380,easing:'ease-out'})}

/* ---------- promotion picker ---------- */
const promo=$('#promo');let promoCb=null,promoBoard=null;
function pickPromo(c,board,cb){promoCb=cb;promoBoard=board;
 promo.querySelector('.opts').innerHTML='qrbn'.split('').map(t=>`<button data-p="${t}" aria-label="${NAME[t]}">${pc(c==='w'?t.toUpperCase():t)}</button>`).join('');
 promo.hidden=false;promo.querySelector('button').focus()}
function closePromo(){promo.hidden=true;promoCb=null;if(promoBoard)promoBoard.draw()}
promo.addEventListener('click',e=>{const b=e.target.closest('[data-p]');
 if(b){const cb=promoCb;promo.hidden=true;promoCb=null;cb&&cb(b.dataset.p)}else if(e.target===promo)closePromo()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!promo.hidden)closePromo()});

/* ---------- board widget ---------- */
function Board(el,o){
 const B={flip:false,sel:-1,s:null,prevS:null,moves:[],preMoves:[],pre:[],last:null,stars:new Set(),hint:-1,hintTo:-1,focusI:-1,anim:null};
 el.setAttribute('role','group');
 // Keyboard activation still goes through 'click'; mouse and touch use the pointer handlers below (tap or drag).
 el.addEventListener('click',e=>{if(e.detail!==0)return;const t=e.target.closest('[data-i]');if(t)click(+t.dataset.i)});
 const col=i=>B.flip?7-(i&7):(i&7),row=i=>B.flip?7-(i>>3):(i>>3);
 const canPick=i=>B.moves.some(m=>m.from===i)||B.preMoves.some(m=>m.from===i);
 const isDest=i=>B.sel>=0&&(B.moves.some(m=>m.from===B.sel&&m.to===i)||B.preMoves.some(m=>m.from===B.sel&&m.to===i));
 let drag=null;
 const endDrag=()=>{if(!drag)return;if(drag.ghost)drag.ghost.remove();const q=el.querySelector('.dragging');if(q)q.classList.remove('dragging');const h=el.querySelector('.over');if(h)h.classList.remove('over')};
 el.addEventListener('pointerdown',e=>{if(e.button!==0)return;const t=e.target.closest('[data-i]');if(!t)return;const i=+t.dataset.i;
  if(isDest(i)){click(i);return}
  if(!canPick(i)){click(i);return}
  const was=B.sel===i;B.sel=i;B.focusI=i;B.draw();
  drag={i,was,x0:e.clientX,y0:e.clientY,moved:false,ghost:null,size:el.getBoundingClientRect().width/8,over:-1};
  try{el.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()});
 el.addEventListener('pointermove',e=>{if(!drag)return;
  if(!drag.moved&&Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)<5)return;
  const r=el.getBoundingClientRect();
  if(!drag.moved){drag.moved=true;const g=document.createElement('div');g.className='ghost';g.innerHTML=pc(B.s.b[drag.i]);g.style.width=g.style.height=drag.size+'px';el.appendChild(g);drag.ghost=g;
   const q=el.querySelector(`[data-i="${drag.i}"]`);if(q)q.classList.add('dragging')}
  drag.ghost.style.transform=`translate(${e.clientX-r.left-drag.size/2}px,${e.clientY-r.top-drag.size/2}px)`;
  const cx=Math.floor((e.clientX-r.left)/(r.width/8)),cy=Math.floor((e.clientY-r.top)/(r.height/8));
  const over=cx>=0&&cx<8&&cy>=0&&cy<8?(B.flip?63-(cy*8+cx):cy*8+cx):-1;
  if(over!==drag.over){const h=el.querySelector('.over');if(h)h.classList.remove('over');drag.over=over;if(over>=0&&isDest(over)){const q=el.querySelector(`[data-i="${over}"]`);if(q)q.classList.add('over')}}});
 el.addEventListener('pointerup',e=>{if(!drag)return;const d=drag;endDrag();drag=null;
  if(!d.moved){if(d.was){B.sel=-1;B.draw()}return}
  const r=el.getBoundingClientRect(),cx=Math.floor((e.clientX-r.left)/(r.width/8)),cy=Math.floor((e.clientY-r.top)/(r.height/8));
  const i=cx>=0&&cx<8&&cy>=0&&cy<8?(B.flip?63-(cy*8+cx):cy*8+cx):-1;
  if(i>=0&&i!==d.i&&isDest(i)){B.noSlide=true;click(i);B.noSlide=false}else{B.sel=-1;B.draw()}});
 el.addEventListener('pointercancel',()=>{endDrag();drag=null;B.draw()});
 // Right-click cancels a premove or selection.
 el.addEventListener('contextmenu',e=>{e.preventDefault();clearPre();B.sel=-1;B.draw()});
 const clearPre=()=>{if(B.pre&&B.pre.length){B.pre=[];B.preMoves=o.premoves&&!B.moves.length?o.premoves(B.s,[]):[];o.onPremove&&o.onPremove([])}};
 function slide(from,to){if(RM)return;const pe=el.querySelector(`[data-i="${to}"] piece`);if(!pe)return;
  const dx=(col(from)-col(to))*100,dy=(row(from)-row(to))*100;
  pe.animate([{transform:`translate(${dx}%,${dy}%) scale(1.04)`,zIndex:6},{transform:'translate(0,0) scale(1.07)',zIndex:6,offset:.82},{transform:'translate(0,0) scale(1)',zIndex:6}],{duration:230,easing:'cubic-bezier(.25,.8,.25,1)'})}
 function capFx(sq,p){if(RM||!p)return;const d=document.createElement('div');d.className='capfx';d.style.left=col(sq)*12.5+'%';d.style.top=row(sq)*12.5+'%';d.innerHTML=pc(p);el.appendChild(d);
  d.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.6) rotate(-12deg)'}],{duration:260,easing:'ease-in'}).onfinish=()=>d.remove()}
 function click(i){const s=B.s;if(!s)return;B.focusI=i;if(o.onSquare&&o.onSquare(i)===true)return;
  if(B.sel>=0){const opts=B.moves.filter(m=>m.from===B.sel&&m.to===i);
   if(opts.length){B.sel=-1;
    if(opts.length>1){B.draw();pickPromo(s.turn,B,t=>o.onMove(opts.find(m=>m.promo.toLowerCase()===t)));return}
    o.onMove(opts[0]);return}
   if(B.preMoves.some(m=>m.from===B.sel&&m.to===i)){B.pre=(B.pre||[]).concat([{from:B.sel,to:i}]);B.sel=-1;B.preMoves=o.premoves(B.s,B.pre);o.onPremove&&o.onPremove(B.pre);playSound('premove');B.draw();return}}
  if(B.pre&&B.pre.length&&!B.preMoves.some(m=>m.from===i))clearPre();
  B.sel=(i!==B.sel&&canPick(i))?i:-1;B.draw()}
 B.set=(s,x)=>{B.prevS=B.s;B.s=s;B.sel=-1;B.hint=-1;B.hintTo=-1;B.anim=null;B.badge=null;B.arrows=null;B.pre=[];B.marks=null;Object.assign(B,x||{});if(!Array.isArray(B.pre))B.pre=B.pre?[B.pre]:[];
  B.moves=s?o.moves(s):[];B.preMoves=s&&!B.moves.length&&o.premoves?o.premoves(s,B.pre):[];B.draw()};
 B.draw=()=>{const s=B.s;if(!s)return;
  const had=el.contains(document.activeElement);
  const ck=inCheck(s,s.turn)?s.b.indexOf(s.turn==='w'?'K':'k'):-1;
  const preMode=!B.moves.length&&(B.preMoves.length>0||B.pre.length>0);
  const shown=B.pre.length&&o.preview?o.preview(s,B.pre):s;const preSq=new Set(B.pre.flatMap(p=>[p.from,p.to]));
  const dest=new Set((preMode?B.preMoves:B.moves).filter(m=>m.from===B.sel).map(m=>m.to));
  el.classList.toggle('premode',preMode);
  let h='';
  for(let k=0;k<64;k++){const i=B.flip?63-k:k,r=i>>3,f=i&7,p=shown.b[i];
   const c=['sq',(r+f)%2?'dk':'lt'];
   if(i===B.sel)c.push('sel');
   if(B.last&&(i===B.last.from||i===B.last.to))c.push('last');
   if(i===ck)c.push('chk');
   if(i===B.hint||i===B.hintTo)c.push('hint');
   if(preSq.has(i))c.push('pre');
   if(B.marks&&B.marks[i])c.push(B.marks[i]);
   if(dest.has(i))c.push(p?'cap':'dot');
   const lab=sqName(i)+(p?', '+(isW(p)?'white ':'black ')+NAME[p.toLowerCase()]:'')+(B.stars.has(i)?', star':'')+(dest.has(i)?', move here':'');
   const bd=B.badge&&B.badge.sq===i?CLASSES[B.badge.cls]:null;
   h+=`<button class="${c.join(' ')}" data-i="${i}" aria-label="${lab}${bd?', '+bd.label:''}">${(k&7)===0?`<i class="rk">${8-r}</i>`:''}${k>>3===7?`<i class="fl">${FILES[f]}</i>`:''}${B.stars.has(i)?STAR:''}${p?pc(p):''}${bd?`<span class="badge">${rateIcon(B.badge.cls)}</span>`:''}</button>`}
  if(B.arrows&&B.arrows.length){
   const pt=i=>[col(i)+.5,row(i)+.5];
   h+=`<svg class="arrows" viewBox="0 0 8 8" aria-hidden="true">${B.arrows.map(a=>{const[x1,y1]=pt(a.from),[x2,y2]=pt(a.to),L=Math.hypot(x2-x1,y2-y1),ux=(x2-x1)/L,uy=(y2-y1)/L;
    const tx=x2-ux*.12,ty=y2-uy*.12,bx=tx-ux*.45,by=ty-uy*.45,c=a.col||'rgba(95,155,60,.85)';
    return`<g><line x1="${x1}" y1="${y1}" x2="${bx}" y2="${by}" stroke="${c}" stroke-width=".18" stroke-linecap="round"/><polygon points="${tx},${ty} ${bx-uy*.3},${by+ux*.3} ${bx+uy*.3},${by-ux*.3}" fill="${c}"/></g>`}).join('')}</svg>`}
  el.innerHTML=h;
  if(B.anim){const m=B.anim;B.anim=null;const pv=B.prevS,capP=pv&&(pv.b[m.to]||(m.ep?pv.b[m.to+(isW(m.piece)?8:-8)]:''));
   if(!B.noSlide)slide(m.from,m.to);if(capP)capFx(m.ep?m.to+(isW(m.piece)?8:-8):m.to,capP);
   playSound(inCheck(s,s.turn)?(capP?'capture-check':'check'):capP?'capture':m.castle?'castle':m.promo?'promote':'move');
   if(m.castle){const K=m.castle==='K';slide(K?m.from+3:m.from-4,K?m.from+1:m.from-1)}}
  if(had&&B.focusI>=0){const f=el.querySelector(`[data-i="${B.focusI}"]`);f&&f.focus({preventScroll:true})}};
 return B}

/* ---------- home / main menu ---------- */
function stats(){const E=store.elo||{rating:800,games:[]};$('#sR').textContent=E.rating;const ch=E.games.slice(-10).reduce((t,x)=>t+x.after-x.before,0);$('#sRc').textContent=E.games.length?`${signed(ch)} last ${Math.min(10,E.games.length)}`:'rating';$('#sL').textContent=(store.pz||{}).rating||800;$('#sO').textContent=store.openings.length;$('#sP').textContent=typeof streakCount==='function'?streakCount():0}
function renderHome(){
 const pct=(a,b)=>Math.round(a/b*100);
 const T=[
  {href:'#learn',title:'Learn chess',desc:'How every piece moves, the special rules and your first checkmates.',done:store.done.length,of:LESSONS.length,unit:'lessons',art:'8/8/p3p3/8/2n5/8/8/R4B2 w - - 0 1'},
  {href:'#openings',title:'Learn openings',desc:'130 openings, variations and traps, explained move by move.',done:store.openings.length,of:OPENINGS.length,unit:'openings',art:playLine(OPENINGS[0].moves.map(m=>m[0]))},
  {href:'#puzzles',title:'Puzzles',desc:`6,000 rated puzzles that adapt to you. Your puzzle rating: ${(store.pz||{}).rating||800}.`,art:PUZZLES[2].fen},
  {href:'#drills',title:'Drills',desc:'Endgame technique against Stockfish and a board-vision trainer.',art:'8/8/8/4k3/8/8/8/R3K3 w - - 0 1'},
  {href:'#bots',title:'Bots',desc:'Bots from 1 to 3500 Elo, clocks, tournaments and pass-and-play with a friend.',art:'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 6 5'},
  {href:'#coaches',title:'Your coach',desc:'Coach Sam or Coach Blitz rates every move you play, live.',face:true},
  {href:'#analysis',title:'Game analysis',desc:'Accuracy, blunders and the best moves for any game.',art:'r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4'}];
 $('#tiles').innerHTML=T.map(t=>`<a class="tile" href="${t.href}"><h3>${t.title}</h3><p>${t.desc}</p>${t.of?`<span class="pct">${t.done}/${t.of} ${t.unit}</span><div class="bar"><i style="width:${pct(t.done,t.of)}%"></i></div>`:''}<span class="go">${t.done?'Continue':'Start'} <span aria-hidden="true">→</span></span>${t.face?`<div class="art face-art">${coachFace(COACH_PRESETS.sam,"happy")}</div>`:`<div class="art">${mini(t.art)}</div>`}</a>`).join('');
 const h=new Date().getHours();$('#greet').textContent=(h<12?'Good morning':h<18?'Good afternoon':'Good evening')+', ready to train?';
 stats()}

/* ---------- learn chess ---------- */
const GROUPS=[...new Set(LESSONS.map(l=>l.group))];
let L={i:0,s:null,stars:new Set(),done:false,busy:false};
const lbEl=$('#lboard');
const lb=Board(lbEl,{moves:s=>L.busy||(L.done&&LESSONS[L.i].goal!=='read')?[]:legal(s),onMove:lessonMove});
const lmsg=$('#lmsg');
function lessonList(){
 $('#llist').innerHTML=GROUPS.map(g=>`<h4>${g}</h4>`+LESSONS.map((l,i)=>l.group!==g?'':`<button data-l="${i}" class="${i===L.i?'on':''} ${store.done.includes(l.id)?'ok':''}"${i===L.i?' aria-current="step"':''}><span class="ck" aria-hidden="true">${store.done.includes(l.id)?'✓':''}</span>${l.title}</button>`).join('')).join('');
 scrollInside($('#llist'),$('#llist .on'))}
$('#llist').addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(b)startLesson(+b.dataset.l)});
function startLesson(i){const les=LESSONS[i];
 L={i,s:parseFEN(les.fen),stars:new Set((les.stars||[]).map(sqIdx)),done:false,busy:false};
 $('#lgroup').textContent=`${les.group} · lesson ${i+1} of ${LESSONS.length}`;
 $('#ltitle').textContent=les.title;$('#ltext').innerHTML=les.text;$('#ltask').textContent=les.task;
 $('#ldone').hidden=les.goal!=='read';$('#lnext').className='btn';$('#lnext').hidden=i===LESSONS.length-1;
 say(lmsg,store.done.includes(les.id)?'You finished this one already. Play it again any time.':'');
 lb.set(L.s,{last:null,stars:L.stars});lessonList()}
function complete(t){const les=LESSONS[L.i];L.done=true;if(!store.done.includes(les.id))bump('skill');
 if(!store.done.includes(les.id)){store.done.push(les.id);save()}
 say(lmsg,t,'good');$('#lnext').className='btn go';lb.moves=[];lessonList();stats();setTimeout(()=>burst(lbEl.parentNode),200)}
function lessonMove(m){const les=LESSONS[L.i],g=les.goal,last={from:m.from,to:m.to};let n=make(L.s,m);
 if(g==='stars'||g==='clear'){n.turn='w';n.ep=-1;L.s=n;L.stars.delete(m.to);
  const left=g==='stars'?L.stars.size:n.b.filter(p=>p&&!isW(p)).length;
  lb.set(n,{last,stars:L.stars,anim:m});
  if(!left)return complete(g==='stars'?'All stars collected. Lesson complete!':'Every black piece captured. Lesson complete!');
  return say(lmsg,g==='stars'?`${left} star${left>1?'s':''} to go.`:`${left} to go.`)}
 if(g==='read'){L.s=n;lb.set(n,{last,anim:m});const st=status(n);
  return say(lmsg,st==='mate'?'Checkmate!':st?'The game is drawn.':inCheck(n,n.turn)?'Check!':`${n.turn==='w'?'White':'Black'} to move.`)}
 const st=status(n);
 const ok={check:()=>inCheck(n,n.turn),block:()=>m.piece!=='K',castle:()=>!!m.castle,ep:()=>!!m.ep,promote:()=>!!m.promo,mate:()=>st==='mate'}[g]();
 L.s=n;
 if(ok){lb.set(n,{last,anim:m});let t=les.yes;
  if(g==='promote')t=m.promo==='Q'?'A brand-new queen! Lesson complete.':`You picked a ${NAME[m.promo.toLowerCase()]}. That's legal, but a queen is almost always stronger. Lesson complete.`;
  return complete(t)}
 let t=les.no||'Not quite. Try again.';
 if(g==='mate')t=st==='stalemate'?'Stalemate! The king has no moves but isn\'t in check, so the game is a draw. Try again.':inCheck(n,n.turn)?'Check, but the king can still escape. Try again.':'That isn\'t checkmate. Try again.';
 L.busy=true;lb.set(n,{last,anim:m});say(lmsg,t,'bad');setTimeout(()=>shake(lbEl),260);
 setTimeout(()=>{if(LESSONS[L.i]!==les)return;L.busy=false;L.s=parseFEN(les.fen);lb.set(L.s,{last:null,anim:{from:m.to,to:m.from}})},1500)}
$('#lreset').onclick=()=>startLesson(L.i);
$('#lnext').onclick=()=>startLesson(Math.min(L.i+1,LESSONS.length-1));
$('#ldone').onclick=()=>complete('Nice. On to the next lesson when you\'re ready.');

/* ---------- openings ---------- */
let O={o:null,k:0,s:null,busy:false,done:false};
// store.openings = learned (passed practice). store.openStudied = completed the guided line, practice still to do.
store.openStudied=Array.isArray(store.openStudied)?store.openStudied:[];
for(const id of store.openings)if(!store.openStudied.includes(id))store.openStudied.push(id);// earlier versions: already learned
const oStage=id=>store.openings.includes(id)?'learned':store.openStudied.includes(id)?'studied':'new';
const obEl=$('#oboard');
const ob=Board(obEl,{moves:s=>!O.o||O.busy||O.done||s.turn!==O.o.side?[]:legal(s),onMove:openMove});
const omsg=$('#omsg');
function openingList(){
 const F=openingList.f||'all';try{rushCard()}catch(_){}
 const Q=(openingList.q||'').trim().toLowerCase(),FAM=['Italian','Ruy Lopez','Scotch','Petrov','Vienna','King\'s Gambit','Sicilian','French','Caro-Kann','Scandinavian','Pirc','Alekhine','Queen\'s Gambit','Slav','London','Queen\'s Pawn','Catalan','King\'s Indian','Nimzo-Indian','Grünfeld','Benoni','Dutch','English','Other','Traps'];
 const show=OPENINGS.map((o,k)=>({o,k})).filter(({o})=>(F==='all'||o.side===F||o.level===F)&&(!Q||(o.name+' '+o.family+' '+o.desc).toLowerCase().includes(Q)));
 const groups={};for(const x of show)(groups[x.o.family]=groups[x.o.family]||[]).push(x);
 const fams=Object.keys(groups).sort((x,y)=>(FAM.indexOf(x)+1||99)-(FAM.indexOf(y)+1||99));
 $('#ocount').textContent=`${show.length} of ${OPENINGS.length} lines · ${store.openStudied.length} completed · ${store.openings.length} learned`;
 $('#olist').innerHTML=fams.map(f=>{const L=groups[f],done=L.filter(x=>store.openings.includes(x.o.id)).length;
  return`<section class="ofam"><h2>${esc(f)} <span>${done}/${L.length} learned</span></h2><div class="cards">${L.map(({o,k})=>ocard(o,k)).join('')}</div></section>`}).join('')||'<p class="empty">No openings match your search.</p>'}
function ocard(o,k){return`<button class="ocard" data-o="${k}">${mini(playLine(o.moves.map(m=>m[0])))}<div><h3>${o.name}</h3><p>${o.desc}</p><div class="tags"><span class="tag ${o.side}">Play as ${o.side==='w'?'White':'Black'}</span><span class="tag">${o.level}</span>${oStage(o.id)==='learned'?'<span class="tag done">Learned</span>':oStage(o.id)==='studied'?'<span class="tag prac">Completed · practise it</span>':''}</div></div></button>`}
$('#ofilter').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;openingList.f=b.dataset.f;document.querySelectorAll('#ofilter .btn').forEach(x=>x.classList.toggle('on',x===b));openingList()});
$('#olist').addEventListener('click',e=>{const b=e.target.closest('[data-o]');if(!b)return;const k=+b.dataset.o;startOpening(k,false,oStage(OPENINGS[k].id)==='studied'?'practice':'learn')});
$('#osearch').addEventListener('input',e=>{openingList.q=e.target.value;openingList()});
$('#oback').onclick=()=>{rushStop(false);$('#orres').hidden=true;$('#oplay').hidden=true;$('#opick').hidden=false;openingList()};
function startOpening(k,fromRush,mode){if(!fromRush&&RUSH.on)rushStop(false);const o=OPENINGS[k];O={o,idx:k,k:0,s:parseFEN(START),busy:false,done:false,gen:(O.gen||0)+1,rush:!!fromRush,mode:fromRush?'rush':mode||'learn',mist:0};
 $('#opick').hidden=true;$('#oplay').hidden=false;
 ob.flip=o.side==='b';$('#oname').textContent=o.name;$('#oside').textContent=`You play ${o.side==='w'?'White':'Black'} · ${o.level}`;
 const st=oStage(o.id);$('#oside').textContent+=` · ${st==='learned'?'Learned':st==='studied'?'Completed, practice to do':'Not started'}`;
 $('#onote').textContent=O.mode==='practice'?'Practice: play the whole line from memory. No hints and no explanations. A mistake shows you the right move and restarts the line.':o.desc;say(omsg,'');$('#onext').className='btn';
 $('#omode').hidden=O.mode==='rush';$('#omLearn').classList.toggle('on',O.mode==='learn');$('#omPrac').classList.toggle('on',O.mode==='practice');
 $('#omPrac').disabled=st==='new';$('#omPrac').title=st==='new'?'Complete the line first':'';
 $('#oplay').classList.toggle('practising',O.mode==='practice');
 ob.set(O.s,{last:null});openStep()}
function openUI(){const o=O.o;
 $('#osteps').innerHTML=o.moves.map((_,k)=>`<i class="${k<O.k?'f':''}"></i>`).join('');
 $('#oline').innerHTML=o.moves.map(([t],k)=>`${k%2===0?`<b>${k/2+1}.</b> `:''}<span class="${k===O.k-1?'now':''}">${k<O.k?esc(t):'…'}</span>`).join(' ');
 $('#otask').textContent=O.done?(O.mode==='practice'?'Practice passed.':'Line complete. Now practise it from memory.'):O.s.turn===o.side?(O.mode==='practice'?`From memory: your move${O.mist?` (attempt ${O.mist+1})`:''}.`:`Your move. Play the book move for ${o.side==='w'?'White':'Black'}.`):'Watch the reply…'}
function openStep(){const o=O.o;openUI();
 if(O.k>=o.moves.length&&O.rush&&RUSH.on){O.done=true;RUSH.lines++;rushDelta(3000);say(omsg,`${o.name}: done! +3 seconds.`,'good');const gen=O.gen;setTimeout(()=>{if(gen===O.gen&&RUSH.on)rushNext()},RM?100:500);return}
 if(O.k>=o.moves.length&&O.mode==='practice'){O.done=true;openUI();const first=!store.openings.includes(o.id);
  if(first){store.openings.push(o.id);save();stats();bump('skill')}
  say(omsg,first?`Learned! You played the ${o.name} from memory. It's now unlocked in Opening Rush.`:`Perfect run. You still know the ${o.name} by heart.`,'good');
  $('#onext').className='btn go';$('#onext').textContent='Next opening';setTimeout(()=>burst(obEl.parentNode),150);playSound('end');return}
 if(O.k>=o.moves.length){O.done=true;openUI();
  const first=!store.openStudied.includes(o.id);if(first){store.openStudied.push(o.id);save()}
  say(omsg,`Line complete! Now practise the ${o.name} from memory to mark it as learned.`,'good');
  $('#onext').className='btn go';$('#onext').textContent='Practise it now';setTimeout(()=>burst(obEl.parentNode),150);return}
 if(O.s.turn!==o.side){O.busy=true;ob.moves=[];const gen=O.gen;
  setTimeout(()=>{if(gen!==O.gen)return;const[t,note]=o.moves[O.k];const ms=legal(O.s);const m=ms.find(x=>san(O.s,x,ms).replace(/[+#]/,'')===t);
   O.s=make(O.s,m);O.k++;O.busy=false;ob.set(O.s,{last:m,anim:m});if(O.mode==='learn')$('#onote').textContent=note;openStep()},RM?150:O.rush?260:O.mode==='practice'?450:750)}}
// Opening Rush: random book lines against the clock. Wrong move: -5 s. Finished line: +3 s.
const RUSH={on:false,left:0,score:0,lines:0,miss:0,timer:0,last:0,queue:[]};
const rushReady=()=>OPENINGS.map((o,k)=>k).filter(k=>store.openings.includes(OPENINGS[k].id));
// The lines you picked (default: every learned line).
function rushPool(){const ready=rushReady(),sel=Array.isArray(store.rushSel)?store.rushSel:null;const P=sel?ready.filter(k=>sel.includes(OPENINGS[k].id)):ready;return P.length?P:ready}
function rushCard(){const n=rushReady().length,p=rushPool().length;
 $('#rushInfo').textContent=n?`${p} of ${n} learned line${n===1?'':'s'} selected`:'Locked: learn an opening (complete it, then practise it) to unlock Rush.';
 $('#rushGo').disabled=!n;$('#rushPick').disabled=!n}
function rushPicker(){const ready=rushReady();const sel=new Set(rushPool().map(k=>OPENINGS[k].id));const fam={};for(const k of ready)(fam[OPENINGS[k].family]=fam[OPENINGS[k].family]||[]).push(k);
 const d=document.createElement('div');d.className='gopts rpick';d.innerHTML=`<div class="gopts-box"><b>Choose Rush openings</b><p class="hint-t">Only openings you've learned (completed and practised) can go in Rush. Rush plays every line you pick, then starts the list again.</p>
  <div class="row"><button class="btn sm" data-all="1">Select all</button><button class="btn sm" data-all="0">Clear</button></div>
  <div class="rplist">${Object.entries(fam).map(([f,ks])=>`<p class="label">${esc(f)}</p>${ks.map(k=>`<label class="tog"><input type="checkbox" value="${OPENINGS[k].id}" ${sel.has(OPENINGS[k].id)?'checked':''}> ${esc(OPENINGS[k].name)} <small>(${OPENINGS[k].side==='w'?'White':'Black'})</small></label>`).join('')}`).join('')}</div>
  <button class="btn go" data-done="1">Save</button></div>`;
 document.body.appendChild(d);
 d.onclick=e=>{const all=e.target.closest('[data-all]');if(all){d.querySelectorAll('input').forEach(i=>i.checked=all.dataset.all==='1');return}
  if(e.target.closest('[data-done]')||e.target===d){const ids=[...d.querySelectorAll('input:checked')].map(i=>i.value);store.rushSel=ids.length?ids:null;save();d.remove();rushCard()}}}
function rushStart(){if(!rushPool().length){say(omsg,'Learn an opening first to unlock Rush.','bad');return}RUSH.on=true;RUSH.left=60000;RUSH.score=0;RUSH.lines=0;RUSH.miss=0;RUSH.queue=[];RUSH.last=performance.now();
 $('#orush').hidden=false;$('#orres').hidden=true;$('#oplay').classList.add('rushing');rushNext();clearInterval(RUSH.timer);RUSH.timer=setInterval(rushTick,100);playSound('start')}
// Go through every chosen line in a shuffled order, then reshuffle and keep going.
function rushNext(){if(!RUSH.queue.length){RUSH.queue=rushPool().slice().sort(()=>Math.random()-.5);if(RUSH.queue.length>1&&RUSH.queue[0]===O.idx)RUSH.queue.push(RUSH.queue.shift())}startOpening(RUSH.queue.shift(),true)}
function rushTick(){if(!RUSH.on)return;if($('#v-openings').hidden||$('#oplay').hidden){rushStop(false);return}
 const now=performance.now();RUSH.left-=now-RUSH.last;RUSH.last=now;if(RUSH.left<=0){RUSH.left=0;rushUI();rushEnd();return}rushUI()}
function rushUI(){const s=RUSH.left/1000;$('#orTime').textContent=s<10?s.toFixed(1):Math.ceil(s);$('#orTime').classList.toggle('low',s<10);
 $('#orFill').style.width=Math.min(100,RUSH.left/600)+'%';$('#orScore').textContent=`${RUSH.score} move${RUSH.score===1?'':'s'} · ${RUSH.lines} line${RUSH.lines===1?'':'s'}`}
function rushDelta(ms){RUSH.left=Math.max(0,RUSH.left+ms);const d=document.createElement('span');d.className='rdelta '+(ms<0?'bad':'good');d.textContent=(ms>0?'+':'')+ms/1000+'s';$('#orush').appendChild(d);setTimeout(()=>d.remove(),900);rushUI()}
function rushStop(show){RUSH.on=false;clearInterval(RUSH.timer);$('#oplay').classList.remove('rushing');if(!show)$('#orush').hidden=true}
function rushEnd(){rushStop(true);O.done=true;ob.set(O.s,{last:null});const best=store.rushBest||0,isBest=RUSH.score>best;if(isBest){store.rushBest=RUSH.score;save()}
 $('#orres').hidden=false;$('#orres').innerHTML=`<div class="gres-box"><p class="gres-k">Time!</p><h2 class="gres-t">${RUSH.score} correct move${RUSH.score===1?'':'s'}</h2><p class="gres-s">${RUSH.lines} lines finished · ${RUSH.miss} mistakes · ${isBest?'New best!':'Best: '+best}</p>
  <div class="gres-b"><button class="btn go" data-rr="again">Play again</button><button class="btn" data-rr="close">Back to openings</button></div></div>`;
 playSound('end');if(isBest)burst(obEl.parentNode);$('#rushBest').textContent=store.rushBest||0}
function openMove(m){const o=O.o,[t,note]=o.moves[O.k],ms=legal(O.s),played=san(O.s,m,ms).replace(/[+#]/,'');
 if(RUSH.on&&played===t){RUSH.score++;rushUI()}
 if(RUSH.on&&played!==t){RUSH.miss++;rushDelta(-5000);const prev=O.s;O.busy=true;ob.set(make(prev,m),{last:m,anim:m});setTimeout(()=>shake(obEl),120);
  const right=ms.find(x=>san(O.s,x,ms).replace(/[+#]/,'')===t);say(omsg,`Not the book move: ${t} was right. -5 seconds.`,'bad');
  const gen=O.gen;setTimeout(()=>{if(gen!==O.gen||!RUSH.on)return;O.busy=false;ob.set(prev,{last:null,arrows:right?[{from:right.from,to:right.to}]:null})},450);return}
 if(played===t){O.s=make(O.s,m);O.k++;ob.set(O.s,{last:m,anim:m});if(O.mode!=='practice')$('#onote').textContent=note;say(omsg,`${t}, correct.`,'good');openStep();return}
 if(O.mode==='practice'){const prev=O.s,right=ms.find(x=>san(prev,x,ms).replace(/[+#]/,'')===t);O.busy=true;O.mist++;ob.set(make(prev,m),{last:m,anim:m});setTimeout(()=>shake(obEl),200);
  say(omsg,`Not quite: the book move was ${t}. Watch, then the line starts again.`,'bad');const gen=O.gen;
  setTimeout(()=>{if(gen!==O.gen)return;ob.set(prev,{last:null,arrows:right?[{from:right.from,to:right.to}]:null})},700);
  setTimeout(()=>{if(gen!==O.gen)return;const mist=O.mist;startOpening(O.idx,false,'practice');O.mist=mist;openUI()},2600);return}
 const prev=O.s;O.busy=true;ob.set(make(prev,m),{last:m,anim:m});setTimeout(()=>shake(obEl),240);
 say(omsg,`${played} is playable, but it isn't the book move here. Try again.`,'bad');
 const gen=O.gen;setTimeout(()=>{if(gen!==O.gen)return;O.busy=false;ob.set(prev,{last:null,anim:{from:m.to,to:m.from}})},1300)}
$('#ohint').onclick=()=>{const o=O.o;if(!o||O.done||O.busy||O.s.turn!==o.side)return;if(O.mode==='practice')return say(omsg,'No hints in practice. Switch to Learn to see the line again.');const[t]=o.moves[O.k];const ms=legal(O.s);const m=ms.find(x=>san(O.s,x,ms).replace(/[+#]/,'')===t);
 ob.hint=m.from;ob.hintTo=m.to;ob.draw();say(omsg,`Move the ${NAME[m.piece.toLowerCase()]} on ${sqName(m.from)}.`)};
$('#orestart').onclick=()=>{if(RUSH.on)return rushStart();startOpening(O.idx,false,O.mode)};
$('#rushGo').onclick=()=>rushStart();$('#rushPick').onclick=rushPicker;
document.querySelector('#v-openings').addEventListener('click',e=>{
 const r=e.target.closest('[data-rr]');if(r){$('#orres').hidden=true;if(r.dataset.rr==='again')rushStart();else{$('#orush').hidden=true;$('#oplay').hidden=true;$('#opick').hidden=false;openingList()}}});
$('#rushBest').textContent=store.rushBest||0;rushCard();
$('#onext').onclick=()=>{if(O.done&&O.mode==='learn')return startOpening(O.idx,false,'practice');$('#onext').textContent='Next opening';startOpening((O.idx+1)%OPENINGS.length,false,oStage(OPENINGS[(O.idx+1)%OPENINGS.length].id)==='studied'?'practice':'learn')};
$('#omLearn').onclick=()=>startOpening(O.idx,false,'learn');
$('#omPrac').onclick=()=>{if(oStage(O.o.id)==='new')return say(omsg,'Complete the line in Learn first, then practise it.','bad');startOpening(O.idx,false,'practice')};

/* ---------- Elo rating ---------- */
// Everyone starts at 800. Each finished game against a bot or Coach Sam's sparring partner changes it
// by the standard Elo formula (K=48 for the first 10 games, then 24). Games with a take back or a hint are unrated.
if(!store.elo)store.elo={rating:800,peak:800,games:[]};
const ELO=()=>store.elo;
function rateGame(g,score){
 if(g.rated||g.unrated||g.sans.length<4)return null;g.rated=true;
 const E=ELO(),me=E.rating,opp=g.who.elo||1000,K=E.games.length<10?48:24,exp=1/(1+Math.pow(10,(opp-me)/400));
 const after=Math.max(100,Math.round(me+K*(score-exp)));
 E.games.push({id:g.id,date:Date.now(),opp:g.who.name,oppElo:opp,score,before:me,after,mode:g.mode,moves:Math.ceil(g.sans.length/2),acc:g.acc&&g.acc.length?Math.round(accuracyOf(g.acc)*10)/10:null});
 E.games=E.games.slice(-500);E.rating=after;bump('games');E.peak=Math.max(E.peak||800,after);save();stats();
 return{before:me,after,diff:after-me}}
const signed=n=>(n>=0?'+':'')+n;

/* ---------- shared game (bots and coach) ---------- */
const pick=a=>a[Math.floor(Math.random()*a.length)];
const avatar=(who,cls='')=>`<span class="av ${cls}" style="background:${who.bg}">${pc(who.piece)}</span>`;
const ME={bg:'#e9ece5',piece:'P'};
const youName=()=>'';
const clean=t=>t.replace(/[+#]/g,'');
const badgeHTML=cls=>cls?`<span class="mb" title="${CLASSES[cls].label}">${rateIcon(cls)}</span>`:'';

function saveGame(g){
 if(!g.ucis.length)return null;
 const st=g.endState||status(g.hist[g.hist.length-1]);
 const res=g.resigned?(g.me==='w'?'0-1':'1-0'):st==='mate'?(g.hist[g.hist.length-1].turn==='w'?'0-1':'1-0'):st==='timeout'?(g.flagSide==='w'?'0-1':'1-0'):st?'1/2-1/2':'*';
 const fr=g.who&&g.who.human,me=fr?'White player':youName()||'You',opp=fr?'Black player':g.who.name;
 const rec={id:g.id,date:Date.now(),white:g.me==='w'?me:opp,black:g.me==='w'?opp:me,result:res,ucis:g.ucis.slice(),mode:fr?'friend':g.mode,me:fr?null:g.me,tc:g.clock?g.clock.label:null};
 rec.ended=!!st||!!g.resigned;rec.oppElo=g.who.elo||null;
 store.games=(store.games||[]).filter(x=>x.id!==g.id);store.games.unshift(rec);store.games=store.games.slice(0,2000);save();return rec}

// Squares a piece could reach once the opponent has moved: its normal moves plus pawn captures that may appear.
function premoveDests(s,me){const t=Object.assign({},s,{turn:me,ep:-1});const ms=pseudo(t).map(m=>({from:m.from,to:m.to}));
 for(let i=0;i<64;i++){if(s.b[i]!==(me==='w'?'P':'p'))continue;const r=i>>3,f=i&7,d=me==='w'?-1:1;
  for(const df of[-1,1])if(on(r+d,f+df)){const to=(r+d)*8+f+df;if(!ms.some(m=>m.from===i&&m.to===to))ms.push({from:i,to})}}
 return ms}

function gameHTML(back){return`<button class="back"><span aria-hidden="true">←</span> ${back}</button>
<div class="duo game"><div class="bwrap">
 <div class="mtop"><span class="mt-face"></span><div class="mt-body"><span class="mt-chip"></span><p class="mt-txt"></p></div></div>
 <div class="pbar ptop"><span class="opp-av"></span><b class="opp-nm"></b><div class="capt top"></div><span class="clk clk-top" hidden></span></div>
 <div class="board"></div>
 <div class="pbar pbot"><span class="me-av">${avatar(ME)}</span><b class="me-nm">You</b><div class="capt bot"></div><span class="clk clk-bot" hidden></span></div></div>
 <aside class="panel">
  <div class="speaker"><div class="sp-face"></div><div class="sp-body"><div class="sp-top"><b class="sp-name"></b><span class="sp-chip"></span></div><p class="b-txt"></p></div></div>
  <h2 class="g-status">Your move</h2><p class="g-rated"></p><p class="msg g-msg" aria-live="polite"></p>
  <div class="set"><label class="field">You play<select class="g-color"><option value="w">White</option><option value="b">Black</option></select></label><label class="field">Board<select class="g-show"><option value="1">Show legal moves</option><option value="0">Hide legal moves</option></select></label></div>
  <div class="row"><button class="btn go g-new">New game</button><button class="btn g-undo">Take back</button><button class="btn g-hint">Hint</button><button class="btn g-review">Review game</button><button class="btn g-resign">Resign</button><button class="btn g-pgn">Save PGN</button></div>
  <ol class="moves g-moves"></ol></aside></div>
<nav class="gbar" aria-label="Game actions">
 <button data-gb="opt"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span>Options</span></button>
 <button data-gb="resign"><svg viewBox="0 0 24 24"><path d="M6 21V4M6 4h11l-2 4 2 4H6"/></svg><span>Resign</span></button>
 <button data-gb="hint"><svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg><span>Hint</span></button>
 <button data-gb="undo"><svg viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg><span>Undo</span></button>
</nav>
<div class="gopts" hidden><div class="gopts-box"><b>Options</b>
 <button data-go="new">New game</button><button data-go="color">Switch colour (new game)</button><button data-go="dots">Legal-move dots on / off</button><button data-go="moves">Show the moves</button><button data-go="sound">Move sounds on / off</button>
 <button data-go="review">Review this game</button><button data-go="pgn">Save PGN</button><button data-go="back">Leave the game</button><button data-go="close" class="btn go">Close</button></div></div>
<div class="gres" hidden><div class="gres-box"><p class="gres-k"></p><h2 class="gres-t"></h2><p class="gres-s"></p>
 <div class="gres-b"><button class="btn go" data-gr="review">Review game</button><button class="btn" data-gr="again">Rematch</button><button class="btn" data-gr="close">Close</button></div></div></div>`}

// Board for premove previews: play the queued premoves on a copy, ignoring legality (like chess.com).
function hypo(s,pres){const b=s.b.slice();for(const p of pres){const x=b[p.from];if(!x)continue;b[p.to]=x;b[p.from]='';
 if(x.toLowerCase()==='k'&&Math.abs(p.to-p.from)===2){if(p.to>p.from){b[p.from+1]=b[p.from+3];b[p.from+3]=''}else{b[p.from-1]=b[p.from-4];b[p.from-4]=''}}
 if(x.toLowerCase()==='p'&&((p.to>>3)===0||(p.to>>3)===7))b[p.to]=isW(x)?'Q':'q'}
 return Object.assign({},s,{b})}
// Time controls. store.tcSel: 'none' or 'minutes+increment'.
const TCS=['none','1+0','2+1','3+0','3+2','5+0','5+3','10+0','10+5','15+10','30+0'];
function parseTC(t){if(!t||t==='none')return null;const[m,i]=t.split('+').map(Number);return{base:m*60000,inc:(i||0)*1000,label:t}}
const currentTC=()=>parseTC(store.tcSel||'none');
const canMate=(b,c)=>{const p=b.filter(x=>x&&colorOf(x)===c&&x.toLowerCase()!=='k');return p.some(x=>'pqrPQR'.includes(x))||p.length>=2};
const fmtClock=ms=>{ms=Math.max(0,ms);if(ms<10000)return(ms/1000).toFixed(1);const s=Math.ceil(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};

function Game(root,cfg){
 root.innerHTML=gameHTML(cfg.back);
 const q=s=>root.querySelector(s);
 const g={who:null,hist:[parseFEN(START)],sans:[],ucis:[],lasts:[],cls:[],me:'w',thinking:false,phase:'',gen:0,anim:null,show:true,badge:null,arrows:null,mode:cfg.mode,premoves:[],clock:null,flag:null};
 const bEl=q('.board');
 const human=()=>!!(g.who&&g.who.human);
 const B=Board(bEl,{moves:s=>g.thinking||g.resigned||gstat()||(!human()&&s.turn!==g.me)?[]:legal(s),onMove:userMove,
  premoves:(s,pres)=>!human()&&!g.resigned&&!gstat()&&s.turn!==g.me&&pres.length<6?premoveDests(hypo(s,pres),g.me):[],
  preview:(s,pres)=>hypo(s,pres),onPremove:p=>{g.premoves=(p||[]).slice()}});
 const cur=()=>g.hist[g.hist.length-1];
 // Game status including threefold repetition and loss on time.
 const posKey=x=>x.b.join('')+x.turn+x.castle+x.ep;
 const gstat=()=>{if(g.flag)return g.flag;const s=cur(),st=status(s);if(st)return st;const k=posKey(s);let c=0;for(const x of g.hist)if(posKey(x)===k)c++;return c>=3?'repetition':null};
 const liveSave=()=>{if(human()||g.resigned||gstat()||!g.ucis.length){if(store.live&&store.live.id===g.id){delete store.live;save()}return}
  store.live={id:g.id,mode:g.mode,me:g.me,ucis:g.ucis.slice(),unrated:g.unrated||'',who:Object.assign({},g.who),date:Date.now(),clock:g.clock?{w:g.clock.w,b:g.clock.b,inc:g.clock.inc,label:g.clock.label}:null};save()};
 let faceExpr='';
 /* ---- clocks ---- */
 function clockStart(){const t=g.who&&g.who.tc!==undefined?parseTC(g.who.tc):cfg.timed===false?null:currentTC();g.clock=t?{w:t.base,b:t.base,inc:t.inc,label:t.label,run:null,t0:0}:null;clockUI()}
 function clockAfterMove(mover){const c=g.clock;if(!c)return;const now=performance.now();if(c.run===mover)c[mover]=Math.max(0,c[mover]-(now-c.t0))+c.inc;c.run=g.ucis.length?(mover==='w'?'b':'w'):null;c.t0=now;clockUI()}
 const clockLeft=side=>{const c=g.clock;return c.run===side?c[side]-(performance.now()-c.t0):c[side]};
 let lowWarned=false;
 function clockUI(){const c=g.clock,top=q('.clk-top'),bot=q('.clk-bot');top.hidden=bot.hidden=!c;if(!c)return;
  const bottomSide=B.flip?'b':'w',topSide=bottomSide==='w'?'b':'w';
  for(const[el,side]of[[top,topSide],[bot,bottomSide]]){const left=clockLeft(side);el.textContent=fmtClock(left);el.classList.toggle('on',c.run===side&&!gstat());el.classList.toggle('low',left<20000);el.classList.toggle(`clk-${side}`,true);el.classList.toggle(`clk-${side==='w'?'b':'w'}`,false)}}
 const clockTimer=setInterval(()=>{const c=g.clock;if(!c||!c.run||g.resigned||gstat())return;const left=clockLeft(c.run);
  if(left<=0){c[c.run]=0;flagFall(c.run);return}
  if(!lowWarned&&c.run===g.me&&!human()&&left<10000&&c.w+c.b>40000){lowWarned=true;playSound('lowtime')}
  clockUI()},100);
 function flagFall(side){const winner=side==='w'?'b':'w';g.flag=canMate(cur().b,winner)?'timeout':'timeoutdraw';g.flagSide=side;g.clock.run=null;g.gen++;g.thinking=false;g.phase='';g.premoves=[];after()}
 function apply(m){const s=cur(),ms=legal(s);g.sans.push(san(s,m,ms));g.ucis.push(uci(m));g.lasts.push({from:m.from,to:m.to});g.hist.push(make(s,m));g.anim=m;clockAfterMove(s.turn);liveSave()}
 function pop(){g.hist.pop();g.sans.pop();g.ucis.pop();g.lasts.pop();g.cls.length=g.sans.length}
 function bubble(t,o={}){
  const expr=o.expr||'neutral',f=q('.sp-face');
  if(expr!==faceExpr||o.redraw){f.innerHTML=cfg.face(g,expr);q('.mt-face').innerHTML=f.innerHTML;faceExpr=expr}
  const mt=q('.mt-txt');mt.textContent=t;mt.style.animation='none';mt.offsetHeight;mt.style.animation='';
  const p=q('.b-txt');p.textContent=t;p.style.animation='none';p.offsetHeight;p.style.animation='';
  const chip=o.cls?`<span class="chip-c" style="color:${CLASSES[o.cls].col}">${rateIcon(o.cls)}${CLASSES[o.cls].label}</span>${o.ev!=null?`<span class="chip-e">${fmtEval(o.ev)}</span>`:''}`:'';
  q('.sp-chip').innerHTML=chip;q('.mt-chip').innerHTML=chip;
  if(cfg.voice)speak(t,f)}
 function userMove(m){const prev=cur(),gen=g.gen;g.badge=null;g.arrows=null;q('.gres').hidden=true;apply(m);g.thinking=!human();g.phase=cfg.onUser&&!human()?'review':'';draw();
  Promise.resolve(cfg.onUser&&!human()?cfg.onUser(g,prev,m,gen,api):null).then(()=>{if(gen===g.gen){g.phase='';after()}})}
 function after(){const s=cur(),st=gstat(),cpu=!st&&!human()&&s.turn!==g.me;g.thinking=cpu;draw();
  if(cpu){const gen=g.gen,prev=s;let ms=g.who.sf?g.who.sf.ms:0;
   if(g.clock&&g.who.sf){const left=clockLeft(s.turn);ms=Math.max(60,Math.min(ms,left/35))}
   const mv=g.who.sf?SF.analyse(toFEN(prev),{skill:g.who.sf.skill,movetime:Math.round(ms)}).then(r=>legal(prev).find(x=>uci(x)===r.best)):Promise.resolve(g.who.rand&&Math.random()<g.who.rand?(l=>l[Math.floor(Math.random()*l.length)])(legal(prev)):bestMove(prev,g.who.d,g.who.noise));
   const wait=g.clock?Math.min(RM?100:450,clockLeft(s.turn)/60):RM?100:450;
   Promise.all([mv,sleep(wait)]).then(([m])=>{if(gen!==g.gen||gstat())return;if(m)apply(m);after();cfg.onBot&&cfg.onBot(g,prev,m,api)})}
  else if(st)finish(st);
  else{cfg.onTurn&&!human()&&cfg.onTurn(g,api);runPremove(s)}}
 function runPremove(s){if(!g.premoves.length||human())return;const p=g.premoves.shift();const ms=legal(s).filter(m=>m.from===p.from&&m.to===p.to);
  if(!ms.length){g.premoves=[];draw();return}const m=ms.find(x=>!x.promo||x.promo.toLowerCase()==='q')||ms[0],gen=g.gen;
  setTimeout(()=>{if(gen===g.gen&&cur()===s)userMove(m)},RM?30:120)}
 function outcome(st){const s=cur();const winSide=st==='mate'?(s.turn==='w'?'b':'w'):st==='timeout'?(g.flagSide==='w'?'b':'w'):st==='resign'?(g.me==='w'?'b':'w'):null;return{winSide,youWin:!human()&&winSide===g.me,draw:!winSide}}
 function finish(st){g.endState=st;liveSave();const o=outcome(st);const score=human()?null:o.draw?.5:o.youWin?1:0;
  const rec=saveGame(g);if(!human())harvestMistakes(rec);g.ratingRes=human()?null:rateGame(g,score);draw();CA.emit('gameEnd',{g,rec,score,state:st});autoBackup('game');
  if(!human())cfg.onEnd&&cfg.onEnd(g,st==='timeoutdraw'?'stalemate':st,o.youWin,api);playSound('end');if(o.youWin)setTimeout(()=>burst(bEl.parentNode),300);setTimeout(()=>showResult(st),RM?50:700)}
 function resultText(st){const o=outcome(st),n=human()?{w:'White',b:'Black'}:{[g.me]:'You',[g.me==='w'?'b':'w']:g.who.name};
  const how={mate:'by checkmate',timeout:'on time',resign:'by resignation'}[st];
  if(o.draw)return{k:'Draw',t:{stalemate:'Stalemate',fifty:'50-move rule',material:'Insufficient material',repetition:'Threefold repetition',timeoutdraw:'Time ran out, but no mate is possible'}[st]||'Draw'};
  if(human())return{k:`${n[o.winSide]} wins`,t:`${n[o.winSide]} wins ${how}`};
  return{k:o.youWin?'You won!':`${g.who.name} won`,t:o.youWin?`You won ${how}`:st==='resign'?'You resigned':st==='timeout'?'You lost on time':`Checkmate by ${g.who.name}`}}
 function showResult(st){if(gstat()!==st&&st!=='resign')return;const r=resultText(st);q('.gres-k').textContent=r.k;q('.gres-t').textContent=r.t;
  q('.gres-s').textContent=g.ratingRes?`Rating ${g.ratingRes.before} → ${g.ratingRes.after} (${signed(g.ratingRes.diff)})`:human()?'Friend game, not rated.':g.unrated?`Unrated: you used a ${g.unrated}.`:'';
  q('.gres').hidden=false}
 function capt(){const cnt={},init={p:8,n:2,b:2,r:2,q:1},val={p:1,n:3,b:3,r:5,q:9};for(const p of cur().b)if(p)cnt[p]=(cnt[p]||0)+1;
  let mat=0;const lost=c=>{let h='';for(const t of'qrbnp'){const p=c==='w'?t.toUpperCase():t;const k=Math.max(0,init[t]-(cnt[p]||0));for(let j=0;j<k;j++)h+=pc(p);mat+=(c==='w'?-1:1)*k*val[t]}return h};
  const bottomSide=B.flip?'b':'w',lw=lost('w'),lbk=lost('b'),adv=bottomSide==='w'?mat:-mat;
  q('.capt.bot').innerHTML=(bottomSide==='w'?lbk:lw)+(adv>0?`<small>+${adv}</small>`:'');
  q('.capt.top').innerHTML=(bottomSide==='w'?lw:lbk)+(adv<0?`<small>+${-adv}</small>`:'')}
 function draw(){const s=cur(),st=gstat();B.flip=human()?(g.flipEach&&!st?s.turn==='b':false):g.me==='b';const anim=g.anim;g.anim=null;
  B.set(s,{last:g.lasts[g.lasts.length-1]||null,anim,badge:g.badge,arrows:g.arrows,pre:g.premoves});
  bEl.classList.toggle('nodots',!g.show);
  if(human()){const top=B.flip?'w':'b';q('.opp-nm').textContent=top==='w'?'White':'Black';q('.me-nm').textContent=top==='w'?'Black':'White'}
  const o=st?outcome(st):null,gs=q('.g-status');
  gs.textContent=g.resigned?'You resigned.':st?resultText(st).t+'.':g.phase==='review'?`${cfg.reviewer?cfg.reviewer():'Coach'} is checking your move`:g.thinking?`${g.who.name} is thinking`:human()?`${s.turn==='w'?'White':'Black'} to move`:'Your move';
  if((g.thinking||g.phase)&&!st)gs.insertAdjacentHTML('beforeend','<span class="think" aria-hidden="true"><i></i><i></i><i></i></span>');
  const E=ELO(),rl=q('.g-rated');rl.className='g-rated'+(g.unrated||human()?' un':'');
  rl.textContent=human()?'Friend game on this device (not rated).':g.ratingRes?`Rating ${g.ratingRes.before} → ${g.ratingRes.after} (${signed(g.ratingRes.diff)})`:g.unrated?`Unrated game: you used a ${g.unrated}.`:`Rated game · you ${E.rating} vs ${g.who.name} ${g.who.elo||1000}${g.clock?' · '+g.clock.label:''}`;
  if(g.ratingRes)rl.classList.add(g.ratingRes.diff>=0?'up':'down');
  say(q('.g-msg'),g.resigned?'Start a new game whenever you\'re ready.':!st&&!g.thinking&&inCheck(s,s.turn)&&(human()||s.turn===g.me)?'Check! Move, block or capture.':st?(o.youWin?'Great game! Press Review game to see every move rated.':'Start again, or review the game.'):'',o&&o.youWin?'good':'');
  const rows=[];for(let i=0;i<g.sans.length;i+=2)rows.push(`<li><span>${i/2+1}.</span><b>${g.sans[i]}${badgeHTML(g.cls[i])}</b><b>${g.sans[i+1]||''}${badgeHTML(g.cls[i+1])}</b></li>`);
  q('.g-moves').innerHTML=rows.join('')||'<li style="display:block;color:var(--mute)">No moves yet.</li>';
  q('.g-moves').scrollTop=1e6;q('.g-undo').disabled=!g.sans.length||g.phase==='review'||!!g.flag;q('.g-review').disabled=!g.sans.length;q('.g-resign').disabled=!g.sans.length||!!st||!!g.resigned||human();q('.g-hint').disabled=human();capt();clockUI()}
 function start(who){g.who=who;g.gen++;lowWarned=false;playSound('start');Object.assign(g,{endState:null,premoves:[],flag:null,flagSide:null,rated:false,unrated:'',resigned:false,ratingRes:null,acc:[],id:Date.now(),hist:[parseFEN(START)],sans:[],ucis:[],lasts:[],cls:[],me:human()?'w':q('.g-color').value,thinking:false,phase:'',anim:null,badge:null,arrows:null,flipEach:who.flipEach!==false});
  q('.gres').hidden=true;q('.opp-av').innerHTML=avatar(who);q('.opp-nm').textContent=who.name+(who.lvl?` (${who.lvl})`:'');
  q('.me-av').innerHTML=avatar(human()?{bg:'#e9ece5',piece:'P'}:ME);
  q('.sp-name').textContent=cfg.speakerName?cfg.speakerName(g):who.name;q('.me-nm').textContent=youName()||'You';
  clockStart();faceExpr='';bubble(cfg.hello?cfg.hello(g):who.hello,{expr:'happy',redraw:true});after()}
 // Restore an unfinished game after a crash or restart.
 function resume(who,st){start(who);g.gen++;g.thinking=false;g.me=st.me;q('.g-color').value=st.me;g.id=st.id;g.unrated=st.unrated||'';
  for(const u of st.ucis){const m=legal(cur()).find(x=>uci(x)===u);if(!m)break;apply(m)}
  if(st.clock&&g.clock){g.clock.w=st.clock.w;g.clock.b=st.clock.b;g.clock.run=cur().turn;g.clock.t0=performance.now()}
  g.anim=null;after();bubble('Welcome back! Your game is exactly where you left it.',{expr:'happy'})}
 const api={start,resume,bubble,g,cur,draw,B,pgn:()=>gamePGN(saveGame(g)||{white:'You',black:g.who.name,ucis:[],result:'*',date:Date.now()})};
 q('.back').onclick=()=>{g.gen++;if(g.clock)g.clock.run=null;cfg.onBack()};
 q('.g-new').onclick=()=>start(g.who);
 q('.g-color').onchange=()=>start(g.who);
 q('.g-show').onchange=e=>{g.show=e.target.value==='1';draw()};
 q('.g-undo').onclick=()=>{if(!g.sans.length||g.resigned||g.flag)return;if(!g.rated&&!human())g.unrated=g.unrated||'take back';g.gen++;g.premoves=[];g.thinking=false;g.phase='';g.endState=null;q('.gres').hidden=true;pop();
  if(!human())while(g.hist.length>1&&cur().turn!==g.me)pop();
  if(g.clock){g.clock.run=g.ucis.length?cur().turn:null;g.clock.t0=performance.now()}
  g.anim=null;g.badge=null;g.arrows=null;after();if(!human())bubble((typeof cfg.undoLine==='function'?cfg.undoLine():cfg.undoLine)||'Okay, try that again.',{expr:'neutral'})};
 q('.g-hint').onclick=async()=>{const s=cur();if(human()||g.thinking||g.resigned||gstat()||s.turn!==g.me)return;if(!g.rated)g.unrated=g.unrated||'hint';
  const r=await SF.analyse(toFEN(s),{depth:12});if(cur()!==s)return;const ms=legal(s),m=ms.find(x=>uci(x)===r.best);if(!m)return;
  g.arrows=[{from:m.from,to:m.to}];draw();say(q('.g-msg'),`Stockfish suggests ${san(s,m,ms)}.`)};
 q('.g-resign').onclick=()=>{if(human()||!g.sans.length||g.resigned||gstat())return;g.gen++;g.thinking=false;g.phase='';g.resigned=true;g.premoves=[];if(g.clock)g.clock.run=null;liveSave();const rec=saveGame(g);harvestMistakes(rec);g.ratingRes=rateGame(g,0);draw();CA.emit('gameEnd',{g,rec,score:0,state:'resign'});autoBackup('game');cfg.onEnd&&cfg.onEnd(g,'resign',false,api);showResult('resign')};
 const gopts=q('.gopts');
 root.querySelector('.gbar').onclick=e=>{const b=e.target.closest('[data-gb]');if(!b)return;const k=b.dataset.gb;
  if(k==='opt'){gopts.hidden=false;return}if(k==='resign'){if(human()||!g.sans.length||g.resigned||gstat())return;(CA.confirmBox||((t,y)=>confirm(t)&&y))('Resign this game?',()=>q('.g-resign').click());return}const sel={hint:'.g-hint',undo:'.g-undo'}[k];if(sel)q(sel).click()};
 gopts.onclick=e=>{const b=e.target.closest('[data-go]');if(!b&&e.target!==gopts)return;gopts.hidden=true;if(!b)return;const k=b.dataset.go;
  if(k==='new')q('.g-new').click();
  if(k==='color'){const s=q('.g-color');s.value=s.value==='w'?'b':'w';s.dispatchEvent(new Event('change'))}
  if(k==='dots'){const s=q('.g-show');s.value=s.value==='1'?'0':'1';s.dispatchEvent(new Event('change'))}
  if(k==='moves'){root.classList.toggle('showmoves')}
  if(k==='sound'){store.sound=store.sound==='off'?'on':'off';save();toast(store.sound==='off'?'Move sounds off':'Move sounds on')}
  if(k==='review')q('.g-review').click();if(k==='pgn')q('.g-pgn').click();if(k==='back')q('.back').click()};
 q('.gres').onclick=e=>{const b=e.target.closest('[data-gr]');if(!b&&e.target!==q('.gres'))return;q('.gres').hidden=true;if(!b)return;
  if(b.dataset.gr==='review')q('.g-review').click();if(b.dataset.gr==='again')start(g.who)};
 q('.g-pgn').onclick=()=>{if(!g.ucis.length)return;exportPGN(api.pgn(),'chess-academy-game.pgn')};
 q('.g-review').onclick=()=>{const rec=saveGame(g);if(rec){g.gen++;if(g.clock)g.clock.run=null;openReview(rec)}};
 return api}
const nodot=document.createElement('style');nodot.textContent='.nodots .dot::before,.nodots .cap::before{display:none}';document.head.appendChild(nodot);

/* ---------- bots ---------- */
const BOTS=[
 {id:'pebble',elo:400,name:'Pebble',lvl:'Beginner',stars:1,d:1,noise:220,rand:.3,bg:'#dbeafe',piece:'P',bio:'Just learned the rules. Leaves pieces hanging all the time.',hello:'Hi! I only just learned how the horsey moves. Be nice!',cap:['Oops, was that yours?','Ooh, shiny!'],lost:['Hey, I needed that!','Oh no, my piece!'],check:['Check! Did I do that right?'],win:['I won?! Wow!'],lose:['Good game! You\'re really good.']},
 {id:'juniper',elo:700,name:'Juniper',lvl:'Novice',stars:2,d:2,noise:60,bg:'#dcfce7',piece:'N',bio:'Likes to attack. Doesn\'t always check whether it\'s safe.',hello:'Let\'s play! I love knights.',cap:['Got one!','That\'s mine now.'],lost:['Hmm, didn\'t see that.','Fair enough.'],check:['Check! Run, king, run!'],win:['Yes! Checkmate!'],lose:['Well played. Rematch?']},
 {id:'fork',elo:1000,name:'Captain Fork',lvl:'Casual',stars:3,sf:{skill:2,ms:150},bg:'#fef3c7',piece:'B',bio:'A pirate who hunts loose pieces. Powered by Stockfish at a low setting.',hello:'Arr! Guard yer pieces, matey.',cap:['Plunder!','Into the treasure chest with ye.'],lost:['Blast! A fine shot.','Ye got me there.'],check:['Check! Abandon ship!'],win:['Checkmate! The seas be mine.'],lose:['Ye beat old Fork fair and square.']},
 {id:'duchess',elo:1400,name:'The Duchess',lvl:'Club',stars:4,sf:{skill:9,ms:300},bg:'#f3e8ff',piece:'Q',bio:'Elegant and patient. Rarely blunders, punishes mistakes.',hello:'Shall we begin? Do sit up straight.',cap:['How careless of you.','Thank you, darling.'],lost:['A fair trade, I suppose.','Hmm. Clever.'],check:['Check, my dear.'],win:['Checkmate. Better luck next time.'],lose:['Splendid. You have earned my respect.']},
 {id:'gray',elo:1800,name:'Professor Gray',lvl:'Expert',stars:4,sf:{skill:14,ms:500},bg:'#e5e7eb',piece:'K',bio:'Calculates deeply and never gives anything away.',hello:'Good luck. You will need a plan.',cap:['Material advantage noted.','Calculated.'],lost:['Interesting. I underestimated that.'],check:['Check.'],win:['Checkmate. Review your moves and try again.'],lose:['Impressive. You have studied well.']},
 {id:'stockfish',elo:3000,name:'Stockfish',lvl:'Maximum',stars:5,sf:{skill:20,ms:1000},bg:'#d1fae5',piece:'R',bio:'Stockfish 19 at full strength. Far stronger than any human player.',hello:'Stockfish 19 ready.',cap:['Material gained.'],lost:['Material traded.'],check:['Check.'],win:['Checkmate.'],lose:['You beat Stockfish. Remarkable.']}];
const botGame=Game($('#bplay'),{mode:'bot',back:'All bots',undoLine:'Taking it back? Fine, go again.',onBack:()=>{$('#bplay').hidden=true;$('#bpick').hidden=false},
 face:g=>avatar(g.who,'big'),
 onBot:(g,prev,m,api)=>{if(!m)return;const n=make(prev,m);if(status(n))return;if(inCheck(n,n.turn))api.bubble(pick(g.who.check));else if(m.cap&&Math.random()<.6)api.bubble(pick(g.who.cap))},
 onTurn:()=>{},
 onEnd:(g,st,youWin,api)=>api.bubble(st==='timeout'?(youWin?'Out of time! You got me on the clock.':'Your clock ran out. Keep an eye on the time!'):st==='resign'?pick(g.who.win):st==='mate'?pick(youWin?g.who.lose:g.who.win):'A draw. Nobody wins this one.')});
function botList(){$('#blist').innerHTML=BOTS.map((b,k)=>`<button class="bcard" style="--d:${k}" data-b="${k}">${avatar(b)}<div><h3>${b.name}</h3><div class="lvl" aria-label="Strength ${b.stars} of 5">${[1,2,3,4,5].map(n=>`<i class="${n<=b.stars?'f':''}"></i>`).join('')}</div><p><b class="belo">${b.elo}</b> · ${b.lvl}. ${b.bio}</p></div></button>`).join('')}
// Choose-your-Elo bot. Engine settings follow the calibration matches (see AUDIT): weak levels use the
// small engine with random slips, from about 1000 Stockfish's skill level rises with the chosen rating.
function eloEngine(elo){
 if(elo<150)return{d:1,noise:400,rand:.85};if(elo<300)return{d:1,noise:320,rand:.6};if(elo<500)return{d:1,noise:260,rand:.4};if(elo<650)return{d:1,noise:220,rand:.3};if(elo<850)return{d:2,noise:60};if(elo<1000)return{sf:{skill:1,ms:120}};
 const P=[[1000,2],[1400,9],[1800,14],[2400,18],[3000,20]];let skill=20;
 for(let i=0;i<P.length-1;i++){const[x0,y0]=P[i],[x1,y1]=P[i+1];if(elo<=x1){skill=Math.round(y0+(y1-y0)*(elo-x0)/(x1-x0));break}}
 return{sf:{skill:Math.max(0,Math.min(20,skill)),ms:Math.round(elo>3000?1000+(elo-3000)*3:150+Math.min(1,(elo-1000)/2000)*850)}}}
const custom=document.createElement('div');custom.className='panel eloBot';
custom.innerHTML=`<div class="eb-row"><span class="av" style="background:#eef4e8">${pc('N')}</span><div><h3>Choose your opponent</h3><p class="hint-t">Pick any rating from 1 to 3500. Games are rated at that level.</p></div></div>
 <div class="eb-slide"><input type="range" id="ebElo" min="1" max="3500" step="1" value="${Math.round(((store.elo||{}).rating||800)/50)*50}" aria-label="Bot rating"><b id="ebVal"></b></div>
 <p class="hint-t" id="ebDesc"></p><button class="btn go big" id="ebPlay">Play</button>`;
$('#blist').before(custom);
// time control picker (applies to bot games and tournament games)
const tcBox=document.createElement('div');tcBox.className='tcpick';
tcBox.innerHTML=`<span class="label">Time control</span><div class="row">${TCS.map(t=>`<button class="btn sm" data-tc="${t}">${t==='none'?'No clock':t}</button>`).join('')}</div>`;
custom.before(tcBox);
const tcUI=()=>tcBox.querySelectorAll('[data-tc]').forEach(b=>b.classList.toggle('on',b.dataset.tc===(store.tcSel||'none')));tcUI();
tcBox.onclick=e=>{const b=e.target.closest('[data-tc]');if(!b)return;store.tcSel=b.dataset.tc;save();tcUI()};
// play a friend on this device
const friend=document.createElement('div');friend.className='panel eloBot';
friend.innerHTML=`<div class="eb-row"><span class="av" style="background:#e9ece5">${pc('P')}${''}</span><div><h3>Play a friend on this phone</h3><p class="hint-t">Pass and play: take turns on the same device. Uses the time control above. Not rated.</p></div></div>
 <label class="tog"><input type="checkbox" id="frFlip" checked> Turn the board after each move</label><button class="btn go big" id="frPlay">Play a friend</button>`;
custom.after(friend);
$('#frPlay').onclick=()=>{$('#bpick').hidden=true;$('#bplay').hidden=false;botGame.start({id:'friend',human:true,name:'Black',bg:'#e9ece5',piece:'p',hello:'Pass the phone to your friend after each move. Good luck to you both!',flipEach:$('#frFlip').checked})};
const ebDesc=e=>e<150?'Brand new: plays almost random moves.':e<350?'Just learning the rules.':e<600?'Beginner: blunders pieces often.':e<900?'Novice: knows the basics, misses tactics.':e<1200?'Casual club player.':e<1600?'Solid club player.':e<2000?'Strong club player.':e<2400?'Expert / master level.':e<3000?'Grandmaster strength.':'Stockfish at full strength, thinking longer.';
const ebUpd=()=>{const e=+$('#ebElo').value;$('#ebVal').textContent=e;$('#ebDesc').textContent=ebDesc(e)};$('#ebElo').oninput=ebUpd;ebUpd();
$('#ebPlay').onclick=()=>{const e=+$('#ebElo').value;const who=Object.assign({id:'custom',name:'Custom bot',elo:e,lvl:'',stars:Math.min(5,Math.max(1,Math.round(e/600))),bg:'#eef4e8',piece:'N',bio:'',
  hello:`I'm playing at ${e}. Good luck!`,cap:['Got one.','Thanks for that.'],lost:['Hmm, nice.','Fair enough.'],check:['Check!'],win:['Checkmate. Good game!'],lose:['Well played, you beat me!']},eloEngine(e));
 $('#bpick').hidden=true;$('#bplay').hidden=false;botGame.start(who)};
$('#blist').addEventListener('click',e=>{const b=e.target.closest('[data-b]');if(!b)return;$('#bpick').hidden=true;$('#bplay').hidden=false;botGame.start(BOTS[+b.dataset.b])});

/* ---------- personal coach ---------- */
// One fixed coach.
const COACHES={sam:Object.assign({},COACH_PRESETS.sam,{name:'Coach Sam',tone:'encouraging'}),blitz:Object.assign({},COACH_PRESETS.blitz)};
const C=()=>COACHES[store.coachId]||COACHES.sam;
const HYPE=()=>C().tone==='hype';
// Coach Blitz: an original, high-energy streamer-style coach.
function hypeLine(cls,x){const{bestSan,reply,lost,mateIn,you,them,your}=x;
 switch(cls){
  case'brilliant':return pick(['NO WAY. You just sacrificed material and it WORKS. That is a brilliant move, I am losing my mind!','Hold on, hold on. Did you just find a brilliant sac?! Clip it. Clip that right now!','BRILLIANT! The engine is screaming and so am I!']);
  case'great':return pick(['Ohhh, GREAT move! That was the only one, and you found it like it was nothing!','Only move, and you played it instantly. Respect. Huge respect.']);
  case'best':return pick(['Best move! Engine-approved, no notes!','That is the move. Clean. Absolutely clean.','Top engine move. You are cooking right now!','Yes yes YES. Best move, keep the pressure on!','Easy. Best move. Next!']);
  case'excellent':return pick(['Excellent! Basically perfect, I will allow it.','Super clean move. Love to see it.','Very strong. You are locked in today!']);
  case'good':return `Solid, solid.${bestSan?` But ${bestSan} was spicier, just saying.`:''}`;
  case'book':return pick(['Book move! You know your theory, I see you.','Straight out of the opening books. We love prep!','Theory! Somebody has been studying.']);
  case'inaccuracy':return `Eh, slightly inaccurate.${bestSan?` ${bestSan} was the cleaner move.`:''} Nothing serious, stay focused!`;
  case'mistake':return `Ooof. That is a mistake.${reply?` Now ${them} can play ${reply.san}${lost?` and grab ${your} ${lost}`:''}.`:''}${bestSan?` ${bestSan} was right there!`:''} Shake it off!`;
  case'miss':return `Wait, WAIT. They just blundered and you missed it!${bestSan?` ${bestSan} punishes that!`:''} Always check what they left hanging!`;
  case'blunder':return `OH NO. That is a BLUNDER!${mateIn?` That allows mate in ${mateIn}!`:lost?` ${reply.san} wins ${your} ${lost}!`:reply?` Look out for ${reply.san}!`:''}${bestSan?` ${bestSan} was the move.`:''}${you?' Hit Undo, nobody saw that. Okay, everybody saw that.':''}`}
 return''}
const OPP=[{name:'Sparring partner',lvl:'Gentle',elo:600,sf:{skill:0,ms:100}},{name:'Sparring partner',lvl:'Medium',elo:1000,sf:{skill:4,ms:200}},{name:'Sparring partner',lvl:'Strong',elo:1400,sf:{skill:9,ms:350}}];

// What the coach says about one move. subject: 'you' in a live game, or a player's name in a review.
// What Sam says about one move. subject: 'you' in a live game, or a player's name in a review.
function explain(r,prev,m,before,afterRes,n,subject){
 const you=subject==='you';
 const ms=legal(prev),bm=before.best?ms.find(x=>uci(x)===before.best):null,bestSan=bm?san(prev,bm,ms):null;
 let reply=null;if(afterRes&&afterRes.best){const lm=legal(n),x=lm.find(y=>uci(y)===afterRes.best);if(x)reply={m:x,san:san(n,x,lm)}}
 const mateIn=afterRes&&afterRes.lines[0]&&afterRes.lines[0].mate>0?afterRes.lines[0].mate:0;
 const them=you?'your opponent':'the other side',your=you?'your':'their',You=you?'You':subject;
 const lost=reply&&reply.m.cap?NAME[reply.m.cap.toLowerCase()]:null;
 if(HYPE()&&status(n)!=='mate'){const H=hypeLine(r.cls,{bestSan,reply,lost,mateIn,you,them,your});if(H)return H}
 if(HYPE()&&status(n)==='mate')return you?pick(['CHECKMATE! GG! What a game, what a finish!','It is OVER! Checkmate! Somebody call the highlight reel!']):'And that is checkmate. GG.';
 if(status(n)==='mate')return you?pick(['Checkmate! What a finish. I knew you had it in you!','And that\'s checkmate! Beautiful work.','Checkmate! Go on, take a bow.']):'And that\'s checkmate.';
 switch(r.cls){
  case'brilliant':return pick([`Whoa, brilliant! ${You} gave up material on purpose, and it works perfectly.`,`Now that's brilliant! A real sacrifice, and Stockfish loves it.`,`Oh, I like that a lot. A brilliant sacrifice!`]);
  case'great':return pick([`Great move! That was the only way to keep ${your} edge, and ${you?'you':'they'} found it.`,`Ooh, great find. Every other move was worse here.`]);
  case'best':return pick(['Yes! That\'s the best move.','Spot on. That\'s exactly what Stockfish wanted.','Perfect, the top engine move.','That\'s the one. Lovely move.','Nice, best move! Keep it going.']);
  case'excellent':return pick(['Excellent! Really close to the best move.','Very nice. That\'s an excellent move.','Ooh, good stuff. Almost perfect.']);
  case'good':return pick([`Good move, solid choice.${bestSan?` ${bestSan} was just a little bit stronger.`:''}`,`That works fine.${bestSan?` If you want to be picky, ${bestSan} was slightly better.`:''}`]);
  case'book':return pick(['Book move. That\'s straight out of opening theory.','Nice, that\'s a known opening move.','Textbook! That\'s opening theory.']);
  case'inaccuracy':return `Hmm, a small inaccuracy.${bestSan?` ${bestSan} would have been a bit better.`:''}${reply?` Keep an eye on ${reply.san}.`:''} No big deal though.`;
  case'mistake':return `Oops, that's a mistake.${reply?` It lets ${them} play ${reply.san}${lost?` and win ${your} ${lost}`:''}.`:''}${bestSan?` ${bestSan} was the move here.`:''}`;
  case'miss':return `Ah, you missed a chance there! ${you?'Your opponent':'The other side'} had just slipped up${bestSan?`, and ${bestSan} would have punished it`:''}.`;
  case'blunder':return `Oh no, that's a blunder!${mateIn?` It allows checkmate in ${mateIn}.`:lost?` ${reply.san} wins ${your} ${lost}.`:reply?` Watch out for ${reply.san}.`:''}${bestSan?` ${bestSan} was much better.`:''}${you?' Don\'t worry, press Take back and give it another go.':''}`}
 return''}

async function analyseWhite(s,mpv){const r=await SF.analyse(toFEN(s),{depth:12,multipv:mpv||1});
 return{res:r,eval:lineToWhite(r.lines[0],s.turn),best:r.best,second:r.lines[1]?lineToWhite(r.lines[1],s.turn):null}}

const coachGame=Game($('#cplay'),{mode:'coach',voice:true,back:'Coach',undoLine:()=>HYPE()?'Undo! Fine, we pretend that never happened. Go again.':'Sure, let\'s rewind. Take another look at the position.',onBack:()=>{$('#cplay').hidden=true;$('#cpick').hidden=false;renderCoach()},
 face:(g,expr)=>coachFace(C(),expr),
 speakerName:()=>C().name,reviewer:()=>C().name,
 hello:()=>HYPE()?pick(["What is UP! Coach Blitz here. Every move gets rated live, so let's see what you've got. Your move!","Okay okay okay, we are LIVE. I'm rating every single move. No pressure. Well, a little pressure. Go!","Welcome in! Let's play some fast, clean chess. Grab the centre and let's go!"]):pick(["Hey! Great to see you. I'll be watching every move and telling you how it went. Let's start by grabbing the centre. Your move!","Hi there! Ready for a good game? I'll rate each of your moves as we go. Have fun with it!","Welcome back! Let's play. Remember: centre, develop, castle. I'm right here if you need me."]),
 onTurn:(g)=>{const s=g.hist[g.hist.length-1];g.pre={fen:toFEN(s),p:analyseWhite(s,2)}},
 onUser:async(g,prev,m,gen,api)=>{
  api.bubble(HYPE()?pick(['Hmm, hmm, hmm…','Let me see, let me see…','Ooh, what is this?','Okay, interesting…']):pick(['Hmm, let me see…','Let me take a look…','Ooh, interesting…']),{expr:'think'});
  const before=g.pre&&g.pre.fen===toFEN(prev)?await g.pre.p:await analyseWhite(prev,2);
  const n=g.hist[g.hist.length-1],term=terminalWhite(n);let afterRes=null,after;
  if(term!=null)after=term;else{afterRes=await SF.analyse(toFEN(n),{depth:12});after=lineToWhite(afterRes.lines[0],n.turn)}
  if(gen!==g.gen)return;
  const r=classify(prev,m,before,after,g.sans.map(clean));
  g.cls[g.sans.length-1]=r.cls;g.badge={sq:m.to,cls:r.cls};g.acc.push(r.acc);
  if(['inaccuracy','mistake','blunder'].includes(r.cls)&&before.best){const ms=legal(prev),bm=ms.find(x=>uci(x)===before.best);if(bm)g.arrows=[{from:bm.from,to:bm.to}]}
  const dg=diagnose(prev,m,r.cls,{best:before.best,beforeRes:before.res,afterRes,evalBefore:before.eval,evalAfter:after});g.cats=g.cats||[];g.cats[g.sans.length-1]=dg&&dg.cat;
  api.bubble(explain(r,prev,m,before,afterRes,n,'you')+(dg?` (${dg.label}: ${dg.why})`:''),{expr:EXPR_FOR[r.cls],cls:r.cls,ev:g.me==='w'?after:-after});
  api.draw();await sleep(RM?150:['mistake','blunder'].includes(r.cls)?1400:700)},
 onEnd:(g,st,youWin,api)=>HYPE()?api.bubble((g.ratingRes?(g.ratingRes.diff>=0?`Plus ${g.ratingRes.diff} rating! `:`Minus ${-g.ratingRes.diff}, we bounce back. `):'')+(youWin?'GG! You WON! Hit Review game and let\'s watch the highlights.':st==='resign'?'Resigned? Respect, sometimes you gotta. Review game, let\'s find the moment.':st==='timeout'?'Flagged! The clock got you. Review game and let\'s see where the time went.':st==='mate'?'Checkmated! It happens to everyone. Review game, we learn from this one.':'A draw! Not bad. Review game to see who missed what.'),{expr:youWin?'excited':'worried'}):api.bubble((g.ratingRes?(g.ratingRes.diff>=0?`Your rating went up ${g.ratingRes.diff} points! `:`Your rating dipped ${-g.ratingRes.diff} points, that's okay. `):'')+(st==='timeout'?(youWin?'You won on time! Press Review game and we will go through it.':'Your clock ran out. Next time, spend less time on easy moves. Press Review game to look back.'):st==='resign'?'No shame in resigning. Want to review it together? Press Review game.':st==='mate'?(youWin?'You won! Press Review game and we\'ll go through it together.':'You got checkmated. Press Review game and we\'ll find where it turned.'):'A draw. Press Review game to see the turning points.'),{expr:youWin?'excited':st==='mate'||st==='resign'?'worried':'neutral'})});

const LEGEND={brilliant:'A sacrifice that works.',great:'The only good move in the position.',best:"Stockfish's top choice.",excellent:'Almost as good as the best move.',good:'Decent, but there was better.',book:'A known opening move.',inaccuracy:'A small slip.',mistake:'Gives away part of your advantage.',miss:'You missed the chance to punish a mistake.',blunder:'A serious error that loses material or the game.'};
function renderCoach(){
 $('#cface').innerHTML=coachFace(C(),'happy');$('#cname').textContent=C().name;if(VOICE.on)loadNeural(coachVoiceId());
 $('#cpickc').innerHTML=Object.entries(COACHES).map(([k,c])=>`<button class="cchoice${(store.coachId||'sam')===k?' on':''}" data-coach="${k}"><span class="cmini">${coachFace(c,'happy')}</span><b>${c.name}</b><small>${c.tone==='hype'?'Hype streamer energy':'Calm and patient'}</small></button>`).join('');
 $('#csay').textContent=`Say something, ${C().name.replace('Coach ','')}`;
 $('#cintro').textContent=HYPE()?"Yo! Coach Blitz here. Play me a game and I'll react to every single move, live. Brilliant? I'll lose it. Blunder? I'll let you know.":"Hey, I'm Sam! Play a game with me and I'll tell you how every move went, from Brilliant to Blunder, and help you get better.";
 $('#clegend').innerHTML=CLASS_ORDER.map(c=>`<li><span class="mb">${rateIcon(c)}</span><b>${CLASSES[c].label}</b><span>${LEGEND[c]}</span></li>`).join('')}
$('#cpickc').onclick=e=>{const b=e.target.closest('[data-coach]');if(!b)return;store.coachId=b.dataset.coach;save();renderCoach();const t=HYPE()?'Let\'s GO! Coach Blitz is in the building!':'Hi again! Sam here, ready when you are.';$('#cintro').textContent=t;speak(t,$('#cface'))};
$('#csay').onclick=()=>{const t=HYPE()?pick(["Chat, we are SO back. Let's play!","Rule one: check every capture. Rule two: check it again!","Hanging pieces are free pieces. Don't give them away!","Speed is nice. Not blundering is nicer."]):pick(["Hi! I'm Coach Sam. Ready to play some chess?","Remember: take the centre, develop your pieces and castle early.","Before every move, check what your opponent is threatening."]);$('#cintro').textContent=t;speak(t,$('#cface'))};
$('#cstart').onclick=()=>{const o=OPP[+$('#copp').value];coachGame.g.me=$('#ccol').value;
 $('#cplay').querySelector('.g-color').value=$('#ccol').value;
 $('#cpick').hidden=true;$('#cplay').hidden=false;
 coachGame.start({name:`${o.name} (${o.lvl})`,lvl:'',elo:o.elo,sf:o.sf,bg:'#eef0f2',piece:'P',hello:''})};

/* ---------- PGN export ---------- */
function gamePGN(rec){
 const d=new Date(rec.date||Date.now()),pad=n=>String(n).padStart(2,'0');
 const tags={Event:rec.event||'Chess Academy game',Site:rec.site||'Chess Academy',Date:rec.pgnDate||`${d.getFullYear()}.${pad(d.getMonth()+1)}.${pad(d.getDate())}`,Round:'-',White:rec.white||'White',Black:rec.black||'Black',Result:rec.result||'*'};
 let s=parseFEN(START),out='';const toks=[];
 rec.ucis.forEach((u,i)=>{const ms=legal(s),m=ms.find(x=>uci(x)===u);if(!m)return;if(i%2===0)toks.push((i/2+1)+'.');toks.push(san(s,m,ms));s=make(s,m)});
 toks.push(tags.Result);
 for(const[k,v]of Object.entries(tags))out+=`[${k} "${String(v).replace(/["\\]/g,'')}"]\n`;
 let line='';out+='\n';for(const t of toks){if((line+' '+t).length>79){out+=line+'\n';line=t}else line=line?line+' '+t:t}
 return out+line+'\n'}
async function exportPGN(text,name){
 if(window.caFiles){const r=await window.caFiles.save(name,text,'pgn');if(r&&r.ok)toast('Saved '+r.path.split(/[\\/]/).pop())}
 else{CA.download(name,text,'application/x-chess-pgn');toast('PGN downloaded.')}}

/* ---------- game analysis ---------- */
let A=null,agen=0;
const abEl=$('#aboard');
const ab=Board(abEl,{moves:()=>[],onMove:()=>{}});
function gamesList(){const gs=store.games||[];
 $('#agames').innerHTML=gs.length?gs.map((x,k)=>`<button class="grow" data-g="${k}"><span class="gr-res r${x.result==='1-0'?'w':x.result==='0-1'?'b':'d'}">${esc(x.result)}</span><span><b>${esc(x.white)}</b> vs <b>${esc(x.black)}</b><small>${Math.ceil(x.ucis.length/2)} moves · ${new Date(x.date).toLocaleString([], {dateStyle:'medium',timeStyle:'short'})}</small></span><span class="go">Analyze →</span></button>`).join(''):'<p class="empty">No games yet. Play a bot or your coach, then come back here, or paste a game on the right.</p>'}
$('#agames').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(b)openReview(store.games[+b.dataset.g])});
function parsePGN(t){
 const tags={};t.replace(/\[(\w+)\s+"([^"]*)"\]/g,(_,k,v)=>{tags[k]=v});
 let body=t.replace(/\[[^\]]*\]/g,' ').replace(/\{[^}]*\}/g,' ').replace(/;[^\n]*/g,' ');
 while(/\([^()]*\)/.test(body))body=body.replace(/\([^()]*\)/g,' ');
 body=body.replace(/\$\d+/g,' ').replace(/\d+\.(\.\.)?/g,' ').replace(/(1-0|0-1|1\/2-1\/2|\*)\s*$/,' ');
 const toks=body.split(/\s+/).filter(Boolean);let s=parseFEN(START);const ucis=[];
 for(let k=0;k<toks.length;k++){const raw=toks[k],tk=raw.replace(/[!?]+$/,'').replace(/[+#]$/,'').replace(/^0-0-0$/,'O-O-O').replace(/^0-0$/,'O-O');
  const ms=legal(s);const m=ms.find(x=>clean(san(s,x,ms))===tk)||ms.find(x=>clean(san(s,x,ms)).replace('=','')===tk.replace('=',''))||ms.find(x=>uci(x)===raw.toLowerCase());
  if(!m)return{error:`Couldn't read move ${Math.floor(k/2)+1}${k%2?' for Black':''}: "${raw}".`};
  ucis.push(uci(m));s=make(s,m)}
 if(!ucis.length)return{error:'No moves found. Paste the moves, for example: 1. e4 e5 2. Nf3 Nc6'};
 return{id:Date.now(),date:Date.now(),white:tags.White||'White',black:tags.Black||'Black',result:tags.Result||'*',ucis,mode:'pgn'}}
$('#apgnbtn').onclick=()=>{const r=parsePGN($('#apgn').value);if(r.error){say($('#apgnmsg'),r.error,'bad');return}
 say($('#apgnmsg'),'');store.games=[r,...(store.games||[])].slice(0,30);save();openReview(r)};
$('#aback').onclick=()=>{agen++;$('#arun').hidden=true;$('#apick').hidden=false;gamesList()};

function aSpeak(t,expr){$('#aface').innerHTML=coachFace(C(),expr||'neutral');$('#atxt').textContent=t;speak(t,$('#aface'))}
async function openReview(game){
 if(location.hash!=='#analysis'){location.hash='analysis'}
 $('#apick').hidden=true;$('#arun').hidden=false;const gen=++agen;
 const pos=[parseFEN(START)],moves=[],sans=[];
 for(const u of game.ucis){const s=pos[pos.length-1],ms=legal(s),m=ms.find(x=>uci(x)===u);if(!m)break;sans.push(san(s,m,ms));moves.push(m);pos.push(make(s,m))}
 A={game,pos,moves,sans,ev:[],an:[],cls:[],acc:[],ply:0,ready:false};
 $('#atitle').textContent=`${game.white} vs ${game.black}`;
 $('#aprog').hidden=false;$('#asum').hidden=true;if($('#abest'))$('#abest').innerHTML='';
 const meWhite=game.white===(youName()||'You');ab.flip=game.me?game.me==='b':game.mode!=='pgn'&&!meWhite&&game.black===(youName()||'You');
 aGo(0);aSpeak(`Let me run Stockfish over all ${moves.length} moves…`,'think');
 for(let i=0;i<pos.length;i++){
  if(gen!==agen)return;
  const t=terminalWhite(pos[i]);
  if(t!=null){A.ev[i]=t;A.an[i]=null}else{const r=await SF.analyse(toFEN(pos[i]),{depth:12,multipv:2});if(gen!==agen)return;A.an[i]=r;A.ev[i]=lineToWhite(r.lines[0],pos[i].turn)}
  $('#apbar').style.width=((i+1)/pos.length*100)+'%';$('#apnum').textContent=`Analysing position ${i+1} of ${pos.length}`}
 for(let i=0;i<moves.length;i++){const an=A.an[i];
  const before={eval:A.ev[i],best:an&&an.best,second:an&&an.lines[1]?lineToWhite(an.lines[1],pos[i].turn):null};
  const r=classify(pos[i],moves[i],before,A.ev[i+1],sans.slice(0,i+1).map(clean));A.cls[i]=r.cls;A.acc[i]=r.acc}
 markMisses(A.cls);
 A.ready=true;bump('analyzed');$('#aprog').hidden=true;$('#asum').hidden=false;aSummary();aGo(0);
 const wa=accuracyOf(A.acc.filter((_,i)=>i%2===0)),ba=accuracyOf(A.acc.filter((_,i)=>i%2===1));
 let worst=-1,wl=0;for(let i=0;i<moves.length;i++){const me=pos[i].turn,w=v=>me==='w'?winPct(v):100-winPct(v),l=w(A.ev[i])-w(A.ev[i+1]);if(l>wl){wl=l;worst=i}}
 aSpeak(`Done! ${game.white} played with ${wa==null?'–':wa.toFixed(1)}% accuracy${A.rating&&A.rating.w?`, a game rating of about ${A.rating.w},`:''} and ${game.black} with ${ba==null?'–':ba.toFixed(1)}%${A.rating&&A.rating.b?` (about ${A.rating.b})`:''}.${worst>=0&&wl>15?` The turning point was move ${Math.floor(worst/2)+1}${worst%2?'…':'.'} ${sans[worst]}. Use the arrows to step through the game.`:' Use the arrows to step through the game.'}`,wa!=null&&ba!=null&&Math.max(wa,ba)>85?'happy':'neutral')}
// Why a move is good, in plain words, from the position itself (captures, checks, threats, development, safety).
const PNAME={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'},PVAL={p:1,n:3,b:3,r:5,q:9,k:100};
function moveIdeas(s,m){const me=s.turn,op=me==='w'?'b':'w',n=make(s,m),out=[],kind=m.piece.toLowerCase();
 if(status(n)==='mate')return['It is checkmate.'];
 const capSq=m.ep?m.to+(me==='w'?8:-8):m.to,cap=s.b[capSq];
 if(m.castle)out.push('It castles: the king gets safe and the rook joins the game.');
 if(m.promo)out.push('It promotes the pawn to a '+PNAME[m.promo.toLowerCase()]+'.');
 if(cap){const cv=PVAL[cap.toLowerCase()],safe=!attacked(n.b,m.to,op);
  if(safe)out.push(`It wins the ${PNAME[cap.toLowerCase()]} on ${sqName(capSq)} for free.`);
  else if(cv>PVAL[kind])out.push(`It wins material: your ${PNAME[kind]} for the ${PNAME[cap.toLowerCase()]}.`);
  else out.push(`It trades on ${sqName(capSq)}.`)}
 if(inCheck(n,op))out.push('It gives check, so the reply is forced.');
 // what the moved piece now attacks
 const mine=pseudo(Object.assign({},n,{turn:me,ep:-1})).filter(x=>x.from===m.to&&n.b[x.to]&&colorOf(n.b[x.to])===op&&n.b[x.to].toLowerCase()!=='k');
 const hits=mine.map(x=>({sq:x.to,p:n.b[x.to].toLowerCase()})).filter(t=>!attacked(n.b,t.sq,op)||PVAL[t.p]>PVAL[kind]).sort((x,y)=>PVAL[y.p]-PVAL[x.p]);
 if(hits.length>=2||(hits.length&&inCheck(n,op)))out.push(`It ${hits.length>=2||inCheck(n,op)?'forks':'attacks'} ${inCheck(n,op)?'the king and ':''}${hits.slice(0,2).map(t=>'the '+PNAME[t.p]+' on '+sqName(t.sq)).join(' and ')}.`);
 else if(hits.length)out.push(`It attacks the ${PNAME[hits[0].p]} on ${sqName(hits[0].sq)}.`);
 // a piece that was hanging and is now safe
 if(!cap){for(let i=0;i<64;i++){const p=s.b[i];if(!p||colorOf(p)!==me||p.toLowerCase()==='k'||p.toLowerCase()==='p')continue;
  const was=attacked(s.b,i,op)&&!attacked(s.b,i,me),sq2=i===m.from?m.to:i;if(was&&n.b[sq2]===p&&!(attacked(n.b,sq2,op)&&!attacked(n.b,sq2,me))){out.push(`It saves the ${PNAME[p.toLowerCase()]} that was hanging on ${sqName(i)}.`);break}}}
 const ply=(s.full||1)*2;
 if(!out.length&&ply<24&&'nb'.includes(kind)&&(m.from>>3)===(me==='w'?7:0))out.push(`It develops the ${PNAME[kind]} towards the centre.`);
 if(!out.length&&kind==='p'&&[27,28,35,36].includes(m.to))out.push('It takes space in the centre.');
 if(!out.length&&kind==='p'&&((me==='w'&&(m.to>>3)<=2)||(me==='b'&&(m.to>>3)>=5)))out.push('It pushes a passed pawn closer to promotion.');
 if(!out.length&&kind==='k'&&s.b.filter(x=>x&&'qQ'.includes(x)).length===0)out.push('It activates the king, which is a strong piece in the endgame.');
 return out}
function bestCard(k){const el=$('#abest');if(!el)return;if(!A||!A.ready||k<1){el.innerHTML='';return}
 const s=A.pos[k-1],an=A.an[k-1],played=A.moves[k-1],cls=A.cls[k-1];if(!an||!an.best){el.innerHTML='';return}
 const ms=legal(s),bm=ms.find(x=>uci(x)===an.best);if(!bm){el.innerHTML='';return}
 const same=uci(bm)===uci(played),bSan=san(s,bm,ms),ideas=moveIdeas(s,bm);
 const mat=(b,side)=>b.reduce((t,p)=>p&&p.toLowerCase()!=='k'?t+(colorOf(p)===side?1:-1)*PVAL[p.toLowerCase()]:t,0);
 let pv='',endPos=s;{let t=s,o=[];for(const u of(an.lines[0].pv||[]).slice(0,6)){const l=legal(t),x=l.find(y=>uci(y)===u);if(!x)break;o.push(san(t,x,l));t=make(t,x)}pv=o.join(' ');endPos=t}
 const mate=an.lines[0].mate,gain=mat(endPos.b,s.turn)-mat(s.b,s.turn);
 if(mate>0)ideas.unshift(`It leads to a forced checkmate in ${mate}.`);
 else if(gain>=2&&!ideas.some(x=>/wins/.test(x)))ideas.push(`Stockfish's line wins about ${gain} points of material.`);
 if(!ideas.length)ideas.push(`A quiet improving move: it keeps everything protected and the evaluation at ${fmtEval(lineToWhite(an.lines[0],s.turn))}.`);
 const evBest=lineToWhite(an.lines[0],s.turn),sideSign=s.turn==='w'?1:-1,loss=Math.round((evBest-A.ev[k])*sideSign);
 const close=!same&&(cls==='book'||loss<=35&&['best','excellent','great','brilliant','good'].includes(cls));
 el.innerHTML=`<div class="bestc${same||close?' ok':''}"><p class="label">${same?'Why this is the best move':close?'Your move was fine. Stockfish\'s top choice':'Best move here'}</p>
  <p class="bm"><b>${esc(bSan)}</b> <span class="chip-e">${fmtEval(evBest)}</span></p>
  <p>${esc(ideas.join(' '))}</p>
  ${!same&&!close&&loss>30?`<p class="hint-t">${esc(A.sans[k-1])} gave away about ${(loss/100).toFixed(1)} pawns of advantage compared with ${esc(bSan)}.</p>`:''}
  ${pv?`<p class="hint-t">Stockfish's line: ${esc(pv)}</p>`:''}</div>`}
// Game rating: an Elo estimate from accuracy (the same idea as "game rating" on big chess sites). Only an estimate.
function gameRating(acc,moves){if(acc==null||moves<6)return null;
 const P=[[0,100],[40,250],[50,400],[60,700],[70,1000],[75,1200],[80,1400],[85,1650],[90,1950],[94,2300],[97,2650],[99,2900],[100,3000]];
 let r=P[P.length-1][1];for(let i=0;i<P.length-1;i++){const[x0,y0]=P[i],[x1,y1]=P[i+1];if(acc<=x1){r=y0+(y1-y0)*(acc-x0)/(x1-x0);break}}
 if(moves<15)r=r*.85+1000*.15;// short games say less: pull towards the middle
 return Math.round(r/25)*25}
function whyCard(dg,evB,evA,anB,prev){
 const el=$('#awhy');if(!dg){el.innerHTML='';return}
 const pv=anB&&anB.lines[0]?(()=>{let s=prev,out=[];for(const u of anB.lines[0].pv.slice(0,5)){const ms=legal(s),m=ms.find(x=>uci(x)===u);if(!m)break;out.push(san(s,m,ms));s=make(s,m)}return out.join(' ')})():'';
 el.innerHTML=`<div class="why"><div class="why-e"><p class="label">Stockfish (engine facts)</p><p>Evaluation ${fmtEval(evB)} → ${fmtEval(evA)}. Best was <b>${esc(dg.facts.best||'–')}</b>${dg.facts.reply?`; the strongest reply to your move is <b>${esc(dg.facts.reply)}</b>`:''}.${pv?` Main line: ${esc(pv)}`:''}</p></div>
 <div class="why-s"><p class="label">Sam's likely reason (inferred, not certain)</p><p><b>${esc(dg.label)}.</b> ${esc(dg.why)}</p><p>${esc(dg.because)}</p><p class="why-c">${esc(dg.concept)}</p></div></div>`}
function aSummary(){
 const g=A.game,count=(cls,side)=>A.cls.filter((c,i)=>c===cls&&i%2===side).length;
 const wa=accuracyOf(A.acc.filter((_,i)=>i%2===0)),ba=accuracyOf(A.acc.filter((_,i)=>i%2===1));
 const nw=Math.ceil(A.moves.length/2),nb=Math.floor(A.moves.length/2),gw=gameRating(wa,nw),gb=gameRating(ba,nb);
 $('#aacc').innerHTML=`<div class="accc w"><span>${esc(g.white)}</span><b>${wa==null?'–':wa.toFixed(1)}</b><small>accuracy</small>${gw?`<em class="grate" title="Estimated from accuracy">Game rating ${gw}</em>`:''}</div><div class="accc b"><span>${esc(g.black)}</span><b>${ba==null?'–':ba.toFixed(1)}</b><small>accuracy</small>${gb?`<em class="grate" title="Estimated from accuracy">Game rating ${gb}</em>`:''}</div>`;
 A.rating={w:gw,b:gb};
 $('#acounts').innerHTML=`<tr><th></th><th>${esc(g.white)}</th><th>${esc(g.black)}</th></tr>`+CLASS_ORDER.map(c=>`<tr><td><span class="mb">${rateIcon(c)}</span> ${CLASSES[c].label}</td><td>${count(c,0)}</td><td>${count(c,1)}</td></tr>`).join('');
 aList();aGraph()}
function aList(){const rows=[];for(let i=0;i<A.sans.length;i+=2)rows.push(`<li><span>${i/2+1}.</span>${[i,i+1].map(k=>k<A.sans.length?`<button class="mv${A.ply===k+1?' on':''}" data-p="${k+1}">${A.sans[k]}${badgeHTML(A.cls[k])}</button>`:'<b></b>').join('')}</li>`);
 $('#amoves').innerHTML=rows.join('');scrollInside($('#amoves'),$('#amoves .on'))}
$('#amoves').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b)aGo(+b.dataset.p)});
function aGraph(){const svg=$('#agraph'),W=svg.clientWidth||400,H=96,n=A.pos.length;if(!A.ready||n<2){svg.innerHTML='';return}
 const x=i=>i/(n-1)*W,y=i=>H-(winPct(Math.max(-1500,Math.min(1500,A.ev[i])))/100)*H;
 let d=`M0 ${H} `;for(let i=0;i<n;i++)d+=`L${x(i).toFixed(1)} ${y(i).toFixed(1)} `;d+=`L${W} ${H}Z`;
 const marks=A.cls.map((c,i)=>['mistake','miss','blunder','brilliant','great'].includes(c)?`<circle cx="${x(i+1)}" cy="${y(i+1)}" r="4" fill="${CLASSES[c].col}" stroke="#fff" stroke-width="1.5"/>`:'').join('');
 svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
 svg.innerHTML=`<rect width="${W}" height="${H}" fill="#3a3a3a"/><path d="${d}" fill="#f4f4f0"/><line x1="0" x2="${W}" y1="${H/2}" y2="${H/2}" stroke="#888" stroke-dasharray="3 3"/><line x1="${x(A.ply)}" x2="${x(A.ply)}" y1="0" y2="${H}" stroke="#5f9b3c" stroke-width="2"/>${marks}`}
$('#agraph').addEventListener('click',e=>{if(!A||!A.ready)return;const r=e.currentTarget.getBoundingClientRect();aGo(Math.round((e.clientX-r.left)/r.width*(A.pos.length-1)))});
const agraphRO=new ResizeObserver(()=>{if(A&&A.ready)aGraph()});agraphRO.observe($('#agraph'));
function aGo(k){if(!A)return;k=Math.max(0,Math.min(A.pos.length-1,k));const prevPly=A.ply;A.ply=k;
 const s=A.pos[k],m=A.moves[k-1],cls=A.cls[k-1];
 const arrows=[];if(A.ready&&k>0&&A.an[k-1]&&A.an[k-1].best&&!['best','great','brilliant','book'].includes(cls)){const bm=legal(A.pos[k-1]).find(x=>uci(x)===A.an[k-1].best);if(bm)arrows.push({from:bm.from,to:bm.to})}
 ab.set(s,{last:m?{from:m.from,to:m.to}:null,anim:m&&k===prevPly+1?m:null,badge:m&&cls?{sq:m.to,cls}:null,arrows});
 const ev=A.ev[k];if(ev!=null){const w=winPct(Math.max(-1500,Math.min(1500,ev)));$('#aevfill').style.height=(ab.flip?100-w:w)+'%';$('#aevtxt').textContent=fmtEval(ev)}
 $('#aevbar').classList.toggle('flip',ab.flip);
 $('#aply').textContent=k===0?'Start position':`Move ${Math.ceil(k/2)}${k%2?'.':'…'} ${A.sans[k-1]}`;
 if(A.ready){aList();aGraph();
  if(k>0){const before={eval:A.ev[k-1],best:A.an[k-1]&&A.an[k-1].best,second:null};const who=(k-1)%2===0?A.game.white:A.game.black;
   const txt=explain({cls},A.pos[k-1],m,before,A.an[k],s,who===(youName()||'You')?'you':who);
   $('#achip').innerHTML=`<span class="chip-c" style="color:${CLASSES[cls].col}">${rateIcon(cls)}${CLASSES[cls].label}</span><span class="chip-e">${fmtEval(ev)}</span>`;
   aSpeak(`${A.sans[k-1]}: ${txt.replace(' Press Take back to try again.','')}`,EXPR_FOR[cls]);
   const dg=diagnose(A.pos[k-1],m,cls,{best:A.an[k-1]&&A.an[k-1].best,beforeRes:A.an[k-1],afterRes:A.an[k],evalBefore:A.ev[k-1],evalAfter:A.ev[k]});
   whyCard(dg,A.ev[k-1],A.ev[k],A.an[k-1],A.pos[k-1]);bestCard(k)}
  else{$('#achip').innerHTML='';$('#awhy').innerHTML='';bestCard(0)}}}
$('#afirst').onclick=()=>aGo(0);$('#aprev').onclick=()=>aGo(A.ply-1);$('#anext').onclick=()=>aGo(A.ply+1);$('#alast').onclick=()=>aGo(A.pos.length-1);
$('#apgnx').onclick=()=>{if(A)exportPGN(gamePGN(A.game),'chess-academy-analysis.pgn')};
$('#aflip').onclick=()=>{ab.flip=!ab.flip;aGo(A.ply)};
addEventListener('keydown',e=>{if($('#v-analysis').hidden||$('#arun').hidden||!A||/input|textarea|select/i.test(e.target.tagName))return;
 if(e.key==='ArrowLeft'){aGo(A.ply-1);e.preventDefault()}if(e.key==='ArrowRight'){aGo(A.ply+1);e.preventDefault()}
 if(e.key==='Home')aGo(0);if(e.key==='End')aGo(A.pos.length-1)});

/* ---------- training: spaced repetition ---------- */
// Items you get wrong come back soon; each correct answer pushes the next review further out
// (10 min, 1 day, 3, 7, 16, 35 days) - the Leitner system used by flash-card and course apps.
store.srs=store.srs||{};
const DAY=864e5,BOXES=[10*6e4,DAY,3*DAY,7*DAY,16*DAY,35*DAY];
function srsAdd(key,type,ref){const it=store.srs[key];if(it){it.box=0;it.due=Date.now()+BOXES[0]}else store.srs[key]={type,ref,box:0,due:Date.now()+BOXES[0],added:Date.now()};save()}
function srsResult(key,ok){const it=store.srs[key];if(!it)return;it.box=ok?Math.min(BOXES.length-1,it.box+1):0;it.due=Date.now()+BOXES[it.box];it.reps=(it.reps||0)+1;save()}
const srsDue=type=>Object.entries(store.srs).filter(([,v])=>(!type||v.type===type)&&v.due<=Date.now());

/* ---------- training: today's counters, streak ---------- */
const todayKey=()=>{const d=new Date();return`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`};
function T(){if(!store.today||store.today.date!==todayKey())store.today={date:todayKey(),puzzles:0,reviews:0,games:0,analyzed:0,skill:0,vision:0};return store.today}
// Daily counters for the plan, plus a permanent per-day history used by Training Effectiveness.
function bump(k,n=1){T()[k]=(T()[k]||0)+n;const d=(store.days=store.days||{})[todayKey()]=(store.days[todayKey()]||{});d[k]=(d[k]||0)+n;save();checkStreak()}
store.streak=store.streak||{days:[]};
function checkStreak(){const p=dailyPlan(),done=p.filter(x=>x.done).length;if(done>=3&&!store.streak.days.includes(todayKey())){store.streak.days.push(todayKey());save()}}
function streakCount(){const set=new Set(store.streak.days);let n=0,d=new Date();
 const key=x=>`${x.getFullYear()}-${x.getMonth()+1}-${x.getDate()}`;
 if(!set.has(key(d)))d.setDate(d.getDate()-1);
 while(set.has(key(d))){n++;d.setDate(d.getDate()-1)}return n}

/* ---------- training: game-phase accuracy (for the weakness report) ---------- */
store.phase=store.phase||{opening:{s:0,n:0},middlegame:{s:0,n:0},endgame:{s:0,n:0}};
function phaseOf(s){let m=0;for(const p of s.b)if(p&&!'pPkK'.includes(p))m+=({n:3,b:3,r:5,q:9})[p.toLowerCase()];return s.full<=12?'opening':m<=26?'endgame':'middlegame'}
function addPhase(s,acc){const ph=store.phase[phaseOf(s)];ph.s+=acc;ph.n++;save()}
const phaseAcc=k=>{const ph=store.phase[k];return ph.n>=3?ph.s/ph.n:null};

/* ---------- training: puzzles ---------- */
const THEMES={fork:['Fork','One piece attacks two targets at once.'],pin:['Pin','A piece can\'t move without exposing something more valuable behind it.'],
 skewer:['Skewer','Attack a valuable piece; when it moves, take what\'s behind it.'],discoveredAttack:['Discovered attack','Move one piece to unleash an attack from another.'],
 hangingPiece:['Hanging piece','Something is undefended. Take it!'],sacrifice:['Sacrifice','Give material to get something bigger.'],
 deflection:['Deflection','Pull a defender away from what it protects.'],attraction:['Attraction','Lure a piece, often the king, onto a bad square.'],
 clearance:['Clearance','Move a piece out of the way to open a line or square.'],intermezzo:['In-between move','Insert a stronger move before the expected one.'],
 quietMove:['Quiet move','A calm move with no check or capture that sets up a threat.'],defensiveMove:['Defence','Find the move that saves the position.'],
 trappedPiece:['Trapped piece','Win a piece that has no safe squares.'],promotion:['Promotion','Push a pawn to the last rank.'],
 backRankMate:['Back-rank mate','Mate the king trapped behind its own pawns.'],mateIn1:['Mate in 1','Find the checkmate.'],mateIn2:['Mate in 2','Checkmate in two moves.'],
 mateIn3:['Mate in 3','Checkmate in three moves.'],exposedKing:['Exposed king','Attack a king with few defenders.'],kingsideAttack:['Kingside attack','Break through to the king.'],
 zugzwang:['Zugzwang','Your opponent must move, and every move makes things worse.'],capturingDefender:['Remove the defender','Take the piece that guards something.'],
 xRayAttack:['X-ray','A piece attacks through another piece.'],interference:['Interference','Block the line between a piece and what it defends.'],
 discoveredCheck:['Discovered check','Move a piece to reveal check from another.'],doubleCheck:['Double check','Check with two pieces at once.'],
 rookEndgame:['Rook endgame','Technique with rooks and pawns.'],pawnEndgame:['Pawn endgame','King and pawn technique.'],bishopEndgame:['Bishop endgame','Bishops and pawns.'],
 knightEndgame:['Knight endgame','Knights and pawns.'],queenEndgame:['Queen endgame','Queens and pawns.'],advancedPawn:['Advanced pawn','Use a far-advanced pawn.'],
 smotheredMate:['Smothered mate','A knight mates a king boxed in by its own pieces.'],attackingF2F7:['Attack f2/f7','Hit the weakest square near the king.'],
 operaMate:['Opera mate','A rook mates on the back rank, guarded by a bishop.'],pillsburysMate:['Pillsbury\'s mate','Rook and bishop mate a king on the g-file.'],
 arabianMate:['Arabian mate','Rook and knight trap the king in the corner.'],anastasiaMate:['Anastasia\'s mate','Knight and rook trap the king on the edge.'],
 hookMate:['Hook mate','Rook, knight and pawn hook the king.'],dovetailMate:['Dovetail mate','The queen mates a king boxed in by its own pieces.'],
 bodenMate:['Boden\'s mate','Two bishops on crossing diagonals mate.'],doubleBishopMate:['Two-bishop mate','Two bishops mate together.'],
 killBoxMate:['Kill-box mate','Rook and queen box in the king.'],vukovicMate:['Vuković mate','Rook and knight mate with the rook protected.'],
 mate:['Checkmate','Find the checkmate.'],advantage:['Win an advantage','Find the move that wins a clear advantage.'],crushing:['Crushing move','Find the move that wins decisively.']};
const THEME_LIST=Object.keys(THEMES).filter(t=>PUZZLE_DB.filter(p=>(' '+p[4]+' ').includes(' '+t+' ')).length>=12);
store.pz=store.pz||{rating:800,n:0,hist:[],themes:{},seen:{}};
const PZ=()=>store.pz;
let PP=null;// current puzzle
const pbEl=$('#pboard');
const pb=Board(pbEl,{moves:s=>!PP||PP.busy||PP.done||s.turn!==PP.me?[]:legal(s),onMove:puzMove});
const themeNames=t=>t.split(' ').filter(x=>THEMES[x]).map(x=>THEMES[x][0]);
function pSay(t,expr,talkIt){$('#pFace').innerHTML=coachFace(C(),expr||'neutral');$('#pSamTxt').textContent=t;if(talkIt)speak(t,$('#pFace'))}
function pickRated(theme){
 const R=PZ().rating,seen=PZ().seen,now=Date.now();
 let pool=PUZZLE_DB.filter(p=>(!theme||(' '+p[4]+' ').includes(' '+theme+' '))&&!(seen[p[0]]&&now-seen[p[0]]<30*DAY));
 // a third of the time, steer rated practice toward your weakest theme
 if(!theme&&Math.random()<.33){const w=weakThemes(1)[0];if(w){const f=pool.filter(p=>(' '+p[4]+' ').includes(' '+w.t+' '));if(f.length>8)pool=f}}
 for(const span of[100,175,275,450,800,3000]){const c=pool.filter(p=>Math.abs(p[3]-R)<=span);if(c.length>=6)return c[Math.floor(Math.random()*c.length)]}
 return pool[Math.floor(Math.random()*pool.length)]||PUZZLE_DB[0]}
function weakThemes(n){return Object.entries(PZ().themes).filter(([t,v])=>THEMES[t]&&!['rookEndgame','pawnEndgame','bishopEndgame','knightEndgame','queenEndgame'].includes(t)&&v.ok+v.fail>=5)
 .map(([t,v])=>({t,rate:v.ok/(v.ok+v.fail),n:v.ok+v.fail})).sort((a,b)=>a.rate-b.rate).slice(0,n)}
let pMode='rated',pTheme=null,pSess={ok:0,n:0};
function setPMode(m,theme){pMode=m;pTheme=theme||null;document.querySelectorAll('#ptabs [data-m]').forEach(b=>b.classList.toggle('on',b.dataset.m===m));
 $('#pThemePick').hidden=m!=='themes'||!!theme;$('#pPlay').hidden=m==='themes'&&!theme;
 if(m==='themes'&&!theme){renderThemePick();return}nextPuzzle()}
function renderThemePick(){const st=PZ().themes;
 $('#pThemePick').innerHTML=`<p class="hint-t">Pick a theme to practise. Your success rate for each is shown once you've tried a few.</p><div class="tgrid">`+THEME_LIST.map(t=>{const v=st[t],n=v?v.ok+v.fail:0,r=n?Math.round(v.ok/n*100):null;
  return`<button class="tcard" data-th="${t}"><b>${THEMES[t][0]}</b><span>${THEMES[t][1]}</span><i>${r==null?'Not tried yet':`${r}% of ${n}`}</i>${r!=null?`<em style="width:${r}%"></em>`:''}</button>`}).join('')+'</div>'}
$('#pThemePick').addEventListener('click',e=>{const b=e.target.closest('[data-th]');if(b)setPMode('themes',b.dataset.th)});
$('#ptabs').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b)setPMode(b.dataset.m)});
function pTabs(){const r=srsDue('puzzle').length,m=srsDue('mistake').length;$('#tReview').textContent=r||'';$('#tMist').textContent=m||''}
function nextPuzzle(){
 let item=null;
 if(pMode==='review'){const due=srsDue('puzzle');if(!due.length){pEmpty('Nothing to review right now. Puzzles you miss come back here: in 10 minutes, then a day later, then 3, 7, 16 and 35 days. That repetition is what makes patterns stick.');return}
  const [key,v]=due[0];const p=PUZZLE_DB.find(x=>x[0]===v.ref)||(v.ref.startsWith('basic')?basicPuzzle(+v.ref.slice(5)):null);if(!p){delete store.srs[key];save();return nextPuzzle()}item={p,src:'review',key}}
 else if(pMode==='mistakes'){const due=srsDue('mistake');const all=store.mistakes||[];
  if(!all.length){pEmpty('No mistakes collected yet. After every rated game, Sam checks your moves with Stockfish and turns your mistakes and blunders into puzzles here, so you fix them for good.');return}
  const pickM=due.length?all.find(m=>'m:'+m.id===due[0][0]):all[Math.floor(Math.random()*all.length)];if(!pickM)return pEmpty('All caught up!');
  item={m:pickM,src:'mistake',key:'m:'+pickM.id}}
 else if(pMode==='basics'){const i=(pSess.basic=(pSess.basic??-1)+1)%PUZZLES.length;item={p:basicPuzzle(i),src:'basic',key:'p:basic'+i}}
 else{const p=pickRated(pTheme);item={p,src:pMode==='themes'?'theme':'rated',key:'p:'+p[0]}}
 startPuzzle(item)}
function basicPuzzle(i){const b=PUZZLES[i];return['basic'+i,b.fen,'',null,'mateIn1']}
function pEmpty(t){PP=null;$('#pPlay').hidden=false;pb.set(parseFEN('8/8/8/8/8/8/8/8 w - - 0 1'),{});$('#pTitle').textContent='All clear';$('#pInfo').textContent='';say($('#pMsg'),'');$('#pThemes').innerHTML='';
 ['#pHint','#pSol','#pRetry'].forEach(s=>$(s).hidden=true);$('#pNext').hidden=true;pSay(t,'happy')}
function startPuzzle(it){
 $('#pPlay').hidden=false;['#pHint','#pSol'].forEach(s=>$(s).hidden=false);$('#pRetry').hidden=true;$('#pNext').hidden=true;$('#pNext').className='btn';$('#pThemes').innerHTML='';say($('#pMsg'),'');
 if(it.m){const m=it.m,s=parseFEN(m.fen);PP=Object.assign(it,{s,start:s,me:s.turn,k:0,moves:[],failed:false,hint:false,done:false,busy:false});
  pb.flip=s.turn==='b';pb.set(s,{last:null});$('#pTitle').textContent=`Find a better move for ${s.turn==='w'?'White':'Black'}`;
  $('#pInfo').textContent=`From your game vs ${m.opp}. You played ${m.played} (${CLASSES[m.cls].label.toLowerCase()}).`;
  pSay(`In this position you played ${m.played}. Can you find something better this time?`,'think');PP.t0=Date.now();pTabs();return}
 const p=it.p,s=parseFEN(p[1]),moves=p[2]?p[2].split(' '):[];
 PP=Object.assign(it,{s,start:s,moves,k:0,me:moves.length?(s.turn==='w'?'b':'w'):s.turn,failed:false,hint:false,done:false,busy:!!moves.length});
 pb.flip=PP.me==='b';pb.set(s,{last:null});
 $('#pTitle').textContent=p[4]==='mateIn1'&&!moves.length?`Checkmate in one: ${PP.me==='w'?'White':'Black'} to move`:`Find the best move for ${PP.me==='w'?'White':'Black'}`;
 $('#pInfo').textContent=p[3]?`Puzzle rated ${p[3]}${it.src==='theme'?` · ${THEMES[pTheme][0]}`:''}${it.src==='review'?' · review':''}`:'Starter puzzle';
 pSay(pick(['Your move. Look for checks, captures and threats first.','Take your time. What is the most forcing move?','What does your opponent\'s last move allow?']),'neutral');
 if(moves.length){const gen=PP;setTimeout(()=>{if(PP!==gen)return;const m=legal(PP.s).find(x=>uci(x)===moves[0]);PP.s=make(PP.s,m);PP.k=1;PP.busy=false;pb.set(PP.s,{last:m,anim:m});PP.t0=Date.now()},RM?150:700)}
 else PP.t0=Date.now();pTabs()}
function updateTheme(themes,ok){for(const t of themes.split(' ')){if(!THEMES[t])continue;const v=PZ().themes[t]=PZ().themes[t]||{ok:0,fail:0};ok?v.ok++:v.fail++}}
function ratePuzzle(ok){const P=PP;if(P.rated||!P.p||!P.p[3]||P.src==='review'||P.src==='basic')return null;P.rated=true;
 const Z=PZ(),K=Z.n<20?40:20,exp=1/(1+Math.pow(10,(P.p[3]-Z.rating)/400)),before=Z.rating;
 Z.rating=Math.max(100,Math.round(Z.rating+K*((ok&&!P.hint?1:0)-exp)));Z.n++;Z.hist.push(Z.rating);Z.hist=Z.hist.slice(-400);Z.seen[P.p[0]]=Date.now();
 updateTheme(P.p[4],ok&&!P.hint);save();return Z.rating-before}
function showRating(d){$('#pRating').textContent=PZ().rating;const e=$('#pDelta');e.textContent=d==null?'':signed(d);e.className=d==null?'':d>=0?'up':'down';if(d!=null&&!RM)$('#pRating').animate([{transform:'scale(1.15)'},{transform:'none'}],{duration:400})}
async function puzMove(m){const P=PP;if(!P)return;
 if(P.src==='mistake'){P.busy=true;const n=make(P.s,m);pb.set(n,{last:m,anim:m});pSay('Let me check that…','think');
  let ok=uci(m)===P.m.best;
  if(!ok){const before=await analyseWhite(P.s,1),term=terminalWhite(n);const after=term!=null?term:lineToWhite((await SF.analyse(toFEN(n),{depth:12})).lines[0],n.turn);
   const mine=v=>P.me==='w'?winPct(v):100-winPct(v);ok=mine(before.eval)-mine(after)<4}
  if(PP!==P)return;
  if(ok){P.done=true;srsResult(P.key,!P.failed);if(!P.failed)bump('reviews');pSess.ok++;pSess.n++;sessUI();
   say($('#pMsg'),'Fixed! That\'s the better move.','good');pSay(pick(['Yes! That\'s exactly it. You won\'t fall for that again.','Much better! Now you know what to look for.']),'excited',true);finishUI();return}
  P.failed=true;P.busy=false;srsResult(P.key,false);say($('#pMsg'),'Not that one either. Try again, or press Show solution.','bad');pSay('Close, but there\'s something stronger. Look again.','think');setTimeout(()=>shake(pbEl),200);setTimeout(()=>{if(PP===P)pb.set(P.s,{last:null,anim:{from:m.to,to:m.from}})},900);return}
 const want=P.moves[P.k],n=make(P.s,m),isLast=P.k>=P.moves.length-1;
 const ok=P.moves.length?(uci(m)===want||(isLast&&status(n)==='mate')):status(n)==='mate';
 if(!ok){
  if(!P.failed){P.failed=true;const d=ratePuzzle(false);showRating(d);if(P.src!=='review')srsAdd(P.key,'puzzle',P.p[0]);else srsResult(P.key,false);pSess.n++;sessUI();bump('puzzles')}
  P.busy=true;pb.set(n,{last:m,anim:m});setTimeout(()=>shake(pbEl),220);
  say($('#pMsg'),'That\'s not it. Have another look, or press Show solution.','bad');
  pSay(pick(['Not quite! Look for the most forcing move: checks first, then captures, then threats.','Hmm, that lets your opponent off the hook. Try again.','Close! What is your opponent threatening?']),'worried',true);
  setTimeout(()=>{if(PP!==P)return;P.busy=false;pb.set(P.s,{last:null,anim:{from:m.to,to:m.from}})},1000);return}
 P.s=n;P.k++;pb.set(n,{last:m,anim:m});
 if(P.k>=P.moves.length||!P.moves.length){solved();return}
 P.busy=true;say($('#pMsg'),'Good, keep going!','good');
 setTimeout(()=>{if(PP!==P)return;const r=legal(P.s).find(x=>uci(x)===P.moves[P.k]);P.s=make(P.s,r);P.k++;P.busy=false;pb.set(P.s,{last:r,anim:r})},RM?150:550)}
function solved(){const P=PP;P.done=true;const secs=Math.round((Date.now()-P.t0)/1000);
 if(!P.failed){const d=ratePuzzle(true);showRating(d);pSess.ok++;pSess.n++;bump('puzzles');if(P.src==='review'){srsResult(P.key,true);bump('reviews')}}
 else if(P.src==='review')srsResult(P.key,false);
 sessUI();const names=themeNames(P.p[4]||'');
 say($('#pMsg'),P.failed?'Solved, after a slip. It\'s in your review queue now.':P.hint?'Solved with a hint.':`Solved in ${secs}s!`,P.failed?'':'good');
 if(!P.failed)setTimeout(()=>burst(pbEl.parentNode),150);
 const th=names[0]&&THEMES[P.p[4].split(' ').find(x=>THEMES[x])];
 pSay(P.failed?`You got there! ${th?`This was a ${th[0].toLowerCase()}: ${th[1]}`:''}`:pick(['Nice one!','Great job!','Excellent, well spotted!','That\'s it!'])+(th?` That was a ${th[0].toLowerCase()}.`:''),P.failed?'neutral':'excited',!P.failed||true);
 finishUI()}
function finishUI(){const P=PP;$('#pHint').hidden=true;$('#pSol').hidden=true;$('#pNext').hidden=false;$('#pNext').className='btn go';$('#pRetry').hidden=!P.failed;
 if(P.p)$('#pThemes').innerHTML=themeNames(P.p[4]).map(n=>`<span class="tag">${n}</span>`).join('');pTabs()}
function sessUI(){$('#pSess').textContent=`${pSess.ok}/${pSess.n}`}
$('#pNext').onclick=nextPuzzle;
$('#pRetry').onclick=()=>{const P=PP;if(!P)return;startPuzzle(Object.assign({},P.m?{m:P.m}:{p:P.p},{src:P.src,key:P.key,rated:true,failed:true}))};
$('#pHint').onclick=async()=>{const P=PP;if(!P||P.busy||P.done)return;P.hint=true;
 let u=P.m?P.m.best:P.moves[P.k];if(!u){const ms=legal(P.s).find(x=>status(make(P.s,x))==='mate');u=ms&&uci(ms)}
 const m=legal(P.s).find(x=>uci(x)===u);if(!m)return;pb.hint=m.from;pb.draw();pSay(`Look at your ${NAME[m.piece.toLowerCase()]} on ${sqName(m.from)}.`,'think',true)};
$('#pSol').onclick=async()=>{const P=PP;if(!P||P.busy||P.done)return;
 if(!P.failed){P.failed=true;const d=ratePuzzle(false);showRating(d);if(P.m)srsResult(P.key,false);else if(P.src!=='review')srsAdd(P.key,'puzzle',P.p[0]);else srsResult(P.key,false);pSess.n++;sessUI();bump('puzzles')}
 P.busy=true;
 const run=async()=>{while(PP===P&&!P.done){let u=P.m?P.m.best:P.moves[P.k];if(!u){const x=legal(P.s).find(y=>status(make(P.s,y))==='mate');u=x&&uci(x)}
  const m=legal(P.s).find(x=>uci(x)===u);if(!m)break;P.s=make(P.s,m);P.k++;pb.set(P.s,{last:m,anim:m});await sleep(RM?200:700);if(P.m||P.k>=P.moves.length||!P.moves.length)break}
  P.done=true;say($('#pMsg'),'Here\'s the solution. It\'ll come back for review so you remember it.');finishUI()};
 run()};
function renderPuzzles(){showRating(null);sessUI();pTabs();if(!PP&&!(pMode==='themes'&&!pTheme))nextPuzzle()}

/* ---------- training: learn from your mistakes ---------- */
// After every finished bot or coach game, Stockfish checks your moves; mistakes, misses and blunders become personal puzzles.
store.mistakes=store.mistakes||[];
// Every finished bot/coach game: Stockfish checks each of your moves. Mistakes become puzzles, and a
// compact per-game summary (accuracy, ratings, mistake categories, phase accuracy, tactical chances) feeds Chess Intelligence.
store.gm=Array.isArray(store.gm)?store.gm:[];
async function harvestMistakes(rec,opt={}){
 if(!rec||rec.mode==='pgn'||rec.mode==='friend'||rec.harvested)return;rec.harvested=true;save();
 const meW=rec.me?rec.me==='w':rec.white===(youName()||'You');const depth=opt.depth||11;const pos=[parseFEN(START)],moves=[];
 for(const u of rec.ucis){const s=pos[pos.length-1],m=legal(s).find(x=>uci(x)===u);if(!m)break;moves.push(m);pos.push(make(s,m))}
 const ev=[],res=[];
 for(let i=0;i<pos.length;i++){const t=terminalWhite(pos[i]);if(t!=null){ev[i]=t;continue}
  const mine=(i%2===0)===meW;// positions where you were to move, plus the one after each of your moves
  if(!mine&&!(i>0&&((i-1)%2===0)===meW)){ev[i]=null;continue}
  if(opt.cancel&&opt.cancel())return null;const r=await SF.analyse(toFEN(pos[i]),{depth,multipv:mine?2:1});ev[i]=lineToWhite(r.lines[0],pos[i].turn);res[i]=r}
 let found=0;const sans=[];
 const gm={id:rec.id,date:rec.date||Date.now(),mode:rec.mode,src:rec.src||null,tc:rec.tc||null,opening:rec.opening||null,myElo:rec.myElo||null,term:rec.term||null,opp:meW?rec.black:rec.white,oppElo:rec.oppElo||null,result:rec.result,me:meW?'w':'b',
  n:0,accSum:0,cls:{},cats:{},ph:{opening:[0,0],middlegame:[0,0],endgame:[0,0]},chances:0,found:0,defNeeded:0,defHeld:0};
 for(let i=0;i<moves.length;i++){sans.push(clean(san(pos[i],moves[i])));if(((i%2===0)!==meW)||ev[i]==null||ev[i+1]==null)continue;
  const r0=res[i],second=r0&&r0.lines[1]?lineToWhite(r0.lines[1],pos[i].turn):null;
  const r=classify(pos[i],moves[i],{eval:ev[i],best:r0&&r0.best,second},ev[i+1],sans.slice());
  addPhase(pos[i],r.acc);gm.n++;gm.accSum+=r.acc;gm.cls[r.cls]=(gm.cls[r.cls]||0)+1;const ph=gm.ph[phaseOf(pos[i])];ph[0]+=r.acc;ph[1]++;
  // a "tactical chance": the best move is forcing and clearly better than the second-best move
  const mineV=v=>meW?v:-v;
  if(r0&&r0.best&&second!=null){const bm=legal(pos[i]).find(x=>uci(x)===r0.best);if(bm){const nb=make(pos[i],bm);
   if((bm.cap||inCheck(nb,nb.turn))&&mineV(ev[i])-mineV(second)>=150){gm.chances++;if(uci(moves[i])===r0.best)gm.found++}}}
  // a "defensive moment": the opponent had a real threat
  if(threatsFor(pos[i])){gm.defNeeded++;if(!['mistake','blunder','miss'].includes(r.cls))gm.defHeld++}
  const d=diagnose(pos[i],moves[i],r.cls,{best:r0&&r0.best,beforeRes:r0,afterRes:res[i+1],evalBefore:ev[i],evalAfter:ev[i+1]});
  // recurring-problem counts use real mistakes only; inaccuracies are kept separately
  if(d){if(r.cls==='inaccuracy'){gm.icats=gm.icats||{};gm.icats[d.cat]=(gm.icats[d.cat]||0)+1}else gm.cats[d.cat]=(gm.cats[d.cat]||0)+1}
  if(['mistake','blunder','miss'].includes(r.cls)&&r0&&r0.best&&r0.best!==uci(moves[i])){const fen=toFEN(pos[i]);if(store.mistakes.some(x=>x.fen===fen))continue;
   const id=rec.id+'-'+i;store.mistakes.push({id,fen,best:r0.best,played:san(pos[i],moves[i]),cls:r.cls,cat:d&&d.cat,why:d&&d.why,opp:gm.opp,date:Date.now()});srsAdd('m:'+id,'mistake',id);found++}}
 gm.acc=gm.n?Math.round(gm.accSum/gm.n*10)/10:null;delete gm.accSum;
 store.gm=store.gm.filter(x=>x.id!==gm.id);if(gm.n)store.gm.push(gm);store.gm=store.gm.slice(-3000);
 store.mistakes=store.mistakes.slice(-300);save();CA.emit('gameAnalysed',gm);
 if(found&&!opt.quiet)toast(`Sam found ${found} mistake${found>1?'s':''} in your last game. They're waiting in Puzzles → My mistakes.`);
 return found}
function toast(t){const d=document.createElement('div');d.className='toast';d.innerHTML=`<span class="tf">${coachFace(C(),'think')}</span><p></p>`;d.querySelector('p').textContent=t;document.body.appendChild(d);setTimeout(()=>d.classList.add('out'),5200);setTimeout(()=>d.remove(),5800)}

/* ---------- training: endgame drills ---------- */
const ENDGAMES=[
 {id:'kq',name:'Queen checkmate',goal:'win',fen:'8/8/8/4k3/8/8/8/3QK3 w - - 0 1',limit:15,lvl:'Beginner',tip:'Use the queen to shrink the king\'s box a knight\'s move away, bring your king up, then mate on the edge. Watch out for stalemate!'},
 {id:'kr',name:'Rook checkmate',goal:'win',fen:'8/8/8/4k3/8/8/8/R3K3 w - - 0 1',limit:25,lvl:'Beginner',tip:'Cut the king off with the rook, walk your king up to face it (opposition), then check along the edge.'},
 {id:'k6',name:'King and pawn: king on the 6th',goal:'win',fen:'4k3/8/4K3/4P3/8/8/8/8 w - - 0 1',limit:15,lvl:'Beginner',tip:'With your king on the sixth rank in front of the pawn, it\'s a win. Keep the opposition and escort the pawn to promotion.'},
 {id:'kpd',name:'Defend king and pawn',goal:'draw',side:'b',fen:'8/8/8/4k3/8/8/4P3/4K3 b - - 0 1',limit:20,lvl:'Intermediate',tip:'Stay in front of the pawn and take the opposition when the enemy king comes close. Back off straight down the file.'},
 {id:'lucena',name:'Lucena position',goal:'win',fen:'1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1',limit:25,lvl:'Advanced',tip:'"Build a bridge": cut the king off, bring your rook to the 4th rank, then use it to block the checks.'},
 {id:'philidor',name:'Philidor defence',goal:'draw',side:'b',fen:'4k3/8/r7/4PK2/8/8/8/7R b - - 0 1',limit:20,lvl:'Advanced',tip:'Keep your rook on the 6th rank to stop the king. When the pawn steps to the 6th, check from behind.'},
 {id:'bb',name:'Two bishops checkmate',goal:'win',fen:'8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1',limit:40,lvl:'Advanced',tip:'Bishops side by side make a wall. Herd the king to a corner with king support, then mate.'}];
store.eg=store.eg||{};
let EG=null;
const egEl=$('#eboard');
const eb=Board(egEl,{moves:s=>!EG||EG.busy||EG.over||s.turn!==EG.me?[]:legal(s),onMove:egMove});
function egList(){$('#elist').innerHTML=ENDGAMES.map((e,k)=>{const r=store.eg[e.id];return`<button class="ecard${EG&&EG.d===e?' on':''}" data-e="${k}">${mini(e.fen)}<div><b>${e.name}</b><span>${e.goal==='win'?'Win it':'Hold the draw'} · ${e.lvl}</span>${r?`<span class="tag done">${r.best?'Mastered':'Done'}</span>`:''}</div></button>`}).join('')}
$('#elist').addEventListener('click',e=>{const b=e.target.closest('[data-e]');if(b)startEg(ENDGAMES[+b.dataset.e])});
function startEg(d){const s=parseFEN(d.fen);EG={d,s,me:d.side||s.turn,moves:0,over:false,busy:false,hist:[s],gen:(EG?EG.gen:0)+1};
 eb.flip=EG.me==='b';eb.set(s,{last:null});egList();
 $('#etitle').textContent=d.name;$('#egoal').textContent=d.goal==='win'?`Win against Stockfish within ${d.limit} moves.`:`Hold the draw against Stockfish for ${d.limit} moves.`;
 $('#etip').textContent=d.tip;say($('#emsg'),'');$('#ecount').textContent='';eSay(d.goal==='win'?'You\'re winning here. Show me the technique!':'You\'re defending. Stockfish will try everything, so stay calm.','neutral')}
function eSay(t,expr,talkIt){$('#eFace').innerHTML=coachFace(C(),expr||'neutral');$('#eSamTxt').textContent=t;if(talkIt)speak(t,$('#eFace'))}
async function egMove(m){const E=EG;const n=make(E.s,m);E.s=n;E.moves++;E.busy=true;eb.set(n,{last:m,anim:m});E.hist.push(n);
 $('#ecount').textContent=`Move ${E.moves} of ${E.d.limit}`;
 const st=status(n),mineV=v=>E.me==='w'?v:-v;
 if(st==='mate')return egEnd(true,'Checkmate! Perfect technique.');
 if(st)return egEnd(E.d.goal==='draw',E.d.goal==='draw'?'It\'s a draw. You held!':st==='stalemate'?'Stalemate! The win slipped away. Leave the king a square.':'That\'s a draw. The win slipped away.');
 const r=await SF.analyse(toFEN(n),{depth:14});if(EG!==E)return;const v=mineV(lineToWhite(r.lines[0],n.turn));
 if(E.d.goal==='win'&&v<150)return egEnd(false,'That let the win slip. Stockfish now holds the draw. Try again!');
 if(E.d.goal==='draw'&&v<-300)return egEnd(false,'Stockfish is winning now. Remember the defensive idea and try again.');
 if(E.d.goal==='win'&&E.moves>=E.d.limit)return egEnd(false,`Still winning, but it took more than ${E.d.limit} moves. Try to be more direct.`);
 if(E.d.goal==='draw'&&E.moves>=E.d.limit)return egEnd(true,`You held for ${E.d.limit} moves. That's a draw!`);
 const rr=await SF.analyse(toFEN(n),{movetime:250});if(EG!==E)return;
 const bm=legal(n).find(x=>uci(x)===rr.best);if(!bm)return;const n2=make(n,bm);E.s=n2;E.hist.push(n2);eb.set(n2,{last:bm,anim:bm});
 const st2=status(n2);if(st2==='mate')return egEnd(false,'Checkmated. Try again!');if(st2)return egEnd(E.d.goal==='draw',E.d.goal==='draw'?'It\'s a draw. You held!':'Drawn. The win slipped away.');
 E.busy=false}
function egEnd(ok,t){const E=EG;E.over=true;E.busy=false;say($('#emsg'),t,ok?'good':'bad');
 if(ok){const r=store.eg[E.d.id]=store.eg[E.d.id]||{wins:0};r.wins++;r.best=r.wins>=2;save();bump('skill');setTimeout(()=>burst(egEl.parentNode),200)}
 eSay(ok?pick(['Textbook! That\'s exactly how it\'s done.','Brilliant technique. You\'ve got this one.']):pick(['No worries, endgames take practice. Give it another go.','Almost! Read the tip and try again.']),ok?'excited':'think',true);egList()}
$('#eretry').onclick=()=>EG&&startEg(EG.d);
$('#ehint').onclick=async()=>{const E=EG;if(!E||E.busy||E.over)return;const r=await SF.analyse(toFEN(E.s),{depth:16});const m=legal(E.s).find(x=>uci(x)===r.best);if(!m||EG!==E)return;eb.arrows=[{from:m.from,to:m.to}];eb.draw()};
$('#eundo').onclick=()=>{const E=EG;if(!E||E.busy||E.hist.length<3)return;E.hist.splice(-2);E.s=E.hist[E.hist.length-1];E.moves=Math.max(0,E.moves-1);E.over=false;eb.set(E.s,{});say($('#emsg'),'');$('#ecount').textContent=E.moves?`Move ${E.moves} of ${E.d.limit}`:''};

/* ---------- training: board vision ---------- */
// Naming squares instantly frees your attention for calculation; strong players see coordinates without thinking.
let VZ=null;
const vbEl=$('#vboard');
function vDraw(){const flip=$('#vside').value==='b';let h='';for(let k=0;k<64;k++){const i=flip?63-k:k,r=i>>3,f=i&7;h+=`<button class="sq ${(r+f)%2?'dk':'lt'}" data-v="${i}" aria-label="square"></button>`}vbEl.innerHTML=h}
function vNext(){VZ.target=Math.floor(Math.random()*64);$('#vtarget').textContent=sqName(VZ.target);if(!RM)$('#vtarget').animate([{transform:'scale(1.25)',opacity:.4},{transform:'none',opacity:1}],{duration:220})}
$('#vstart').onclick=()=>{vDraw();VZ={score:0,miss:0,end:Date.now()+30000};vNext();$('#vstart').hidden=true;$('#vscore').textContent='0';
 const tick=()=>{if(!VZ)return;const left=Math.max(0,VZ.end-Date.now());$('#vtime').textContent=(left/1000).toFixed(1)+'s';$('#vbar').style.width=(left/300)+'%';
  if(left<=0){const sc=VZ.score;VZ=null;$('#vstart').hidden=false;$('#vstart').textContent='Play again';$('#vtarget').textContent=sc;const bestK='vbest'+$('#vside').value;const pb2=store[bestK]||0;
   if(sc>pb2){store[bestK]=sc;save()}bump('vision');$('#vbest').textContent=`Best: ${Math.max(sc,pb2)}`;
   say($('#vmsg'),sc>pb2&&pb2?`New record! ${sc} squares.`:`${sc} squares in 30 seconds.`,'good');return}
  requestAnimationFrame(tick)};tick();say($('#vmsg'),'')};
vbEl.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-v]');if(!b||!VZ)return;const i=+b.dataset.v;
 if(i===VZ.target){VZ.score++;$('#vscore').textContent=VZ.score;b.classList.add('vok');setTimeout(()=>b.classList.remove('vok'),250);vNext()}
 else{VZ.miss++;b.classList.add('vbad');setTimeout(()=>b.classList.remove('vbad'),300)}});
$('#vside').onchange=()=>{vDraw();$('#vbest').textContent=`Best: ${store['vbest'+$('#vside').value]||0}`};
let dTab='endgames';
function setDTab(t){dTab=t;document.querySelectorAll('#dtabs [data-t]').forEach(b=>b.classList.toggle('on',b.dataset.t===t));$('#d-endgames').hidden=t!=='endgames';$('#d-vision').hidden=t!=='vision';
 if(t==='vision'){vDraw();$('#vbest').textContent=`Best: ${store['vbest'+$('#vside').value]||0}`}if(t==='endgames'&&!EG)startEg(ENDGAMES[0])}
$('#dtabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b)setDTab(b.dataset.t)});

/* ---------- training: daily plan ---------- */
function botNear(){const R=ELO().rating;return BOTS.slice().sort((a,b)=>Math.abs(a.elo-R-100)-Math.abs(b.elo-R-100))[0]}
function dailyPlan(){const t=T(),due=srsDue().length,nextLesson=LESSONS.findIndex(l=>!store.done.includes(l.id));
 const weakest=['opening','middlegame','endgame'].map(k=>[k,phaseAcc(k)]).filter(x=>x[1]!=null).sort((a,b)=>a[1]-b[1])[0];
 const plan=[];
 plan.push({id:'pz',label:'Solve 10 puzzles',why:'Daily tactics build the pattern recognition that wins most games below master level.',href:'#puzzles',p:Math.min(10,t.puzzles),of:10});
 if(due)plan.push({id:'rv',label:`Clear your review queue (${due} due)`,why:'Revisiting what you got wrong, at growing intervals, is how it sticks.',href:'#puzzles',mode:srsDue('mistake').length?'mistakes':'review',p:Math.min(3,t.reviews),of:Math.min(3,due+t.reviews)});
 else plan.push({id:'vz',label:'Board vision: one 30-second round',why:'Seeing squares instantly frees your mind for calculation.',href:'#drills',tab:'vision',p:Math.min(1,t.vision),of:1});
 let skill;
 if(nextLesson>=0)skill={label:`Lesson: ${LESSONS[nextLesson].title}`,why:'Solid rules and basics first.',href:'#learn'};
 else if(weakest&&weakest[0]==='endgame'||new Date().getDay()%2===0){const e=ENDGAMES.find(x=>!(store.eg[x.id]&&store.eg[x.id].best))||ENDGAMES[new Date().getDate()%ENDGAMES.length];skill={label:`Endgame drill: ${e.name}`,why:weakest&&weakest[0]==='endgame'?`Your endgame accuracy is your lowest (${weakest[1].toFixed(0)}%).`:'Good endgame technique turns advantages into wins.',href:'#drills',eg:e.id}}
 else{const o=OPENINGS.find(x=>!x.trap&&!store.openings.includes(x.id));skill={label:o?`Opening: ${o.name}`:'Opening review',why:weakest&&weakest[0]==='opening'?`Your opening accuracy is your lowest (${weakest[1].toFixed(0)}%).`:'Know the first moves of the openings you play.',href:'#openings'}}
 const top=nextLesson<0&&window.CA&&CA.intelTop&&CA.intelTop();if(top)skill={label:top.label,why:top.why,href:'#intelligence',act:top.act};
 plan.push(Object.assign({id:'sk',p:Math.min(1,t.skill),of:1},skill));
 const b=botNear();plan.push({id:'gm',label:`Play a rated game vs ${b.name} (${b.elo})`,why:'Real games are where everything comes together. No take backs!',href:'#bots',p:Math.min(1,t.games),of:1});
 plan.push({id:'an',label:'Review a game with Sam',why:'Analysing your own games is the habit coaches recommend most.',href:'#analysis',p:Math.min(1,t.analyzed),of:1});
 plan.forEach(x=>x.done=x.p>=x.of);return plan}
function renderPlan(){const plan=dailyPlan(),done=plan.filter(x=>x.done).length,st=streakCount();
 const weak=weakThemes(1)[0],ph=['opening','middlegame','endgame'].map(k=>[k,phaseAcc(k)]).filter(x=>x[1]!=null).sort((a,b)=>a[1]-b[1])[0];
 $('#planList').innerHTML=plan.map((x,k)=>`<li class="${x.done?'ok':''}" style="--d:${k}"><span class="ck" aria-hidden="true">${x.done?'✓':k+1}</span><div><b>${esc(x.label)}</b><small>${esc(x.why)}</small>${x.of>1?`<div class="pbar3"><i style="width:${x.p/x.of*100}%"></i></div>`:''}</div><a class="btn sm${x.done?'':' go'}" href="${x.href}" data-plan="${x.id}">${x.done?'Done':'Start'}</a></li>`).join('');
 $('#planHead').textContent=done===plan.length?'All done for today. Brilliant work!':`${done} of ${plan.length} done`;
 $('#streak').textContent=st;$('#streakLbl').textContent=st===1?'day streak':'day streak';
 const msg=done===plan.length?'You finished today\'s plan! Come back tomorrow to keep your streak alive.'
  :weak&&weak.rate<.55?`I've noticed ${THEMES[weak.t][0].toLowerCase()} puzzles trip you up (${Math.round(weak.rate*100)}%). I'll mix more of those into your rated puzzles.`
  :ph?`Your weakest phase right now is the ${ph[0]} (${ph[1].toFixed(0)}% accuracy). Today's plan includes work on it.`
  :'Here\'s your training for today. About 25 minutes, and every bit of it counts!';
 $('#planFace').innerHTML=coachFace(C(),done===plan.length?'excited':'happy');$('#planSay').textContent=msg}
$('#planList').addEventListener('click',e=>{const a=e.target.closest('[data-plan]');if(!a)return;const x=dailyPlan().find(y=>y.id===a.dataset.plan);if(!x)return;
 if(x.id==='rv'){e.preventDefault();location.hash='puzzles';setTimeout(()=>setPMode(x.mode),50)}
 if(x.id==='pz'){e.preventDefault();location.hash='puzzles';setTimeout(()=>setPMode('rated'),50)}
 if(x.act){e.preventDefault();CA.intelAct(x.act);return}
 if(x.tab){e.preventDefault();location.hash='drills';setTimeout(()=>setDTab(x.tab),50)}
 if(x.eg){e.preventDefault();location.hash='drills';setTimeout(()=>{setDTab('endgames');startEg(ENDGAMES.find(y=>y.id===x.eg))},50)}});

/* ---------- training: weakness report ---------- */
function renderWeak(){
 const ph=['opening','middlegame','endgame'].map(k=>[k,phaseAcc(k),store.phase[k].n]);
 $('#wPhase').innerHTML=ph.map(([k,a,n])=>`<div class="wrow"><span>${k[0].toUpperCase()+k.slice(1)}</span><div class="wbar"><i style="width:${a==null?0:a}%;background:${a==null?'#ccc':a<60?'#ca3431':a<75?'#e58f2a':'#5f9b3c'}"></i></div><b>${a==null?'–':a.toFixed(0)+'%'}</b><small>${n} moves</small></div>`).join('');
 const th=Object.entries(PZ().themes).filter(([t,v])=>THEMES[t]&&v.ok+v.fail>=3).map(([t,v])=>[t,v.ok/(v.ok+v.fail),v.ok+v.fail]).sort((a,b)=>a[1]-b[1]).slice(0,8);
 $('#wThemes').innerHTML=th.length?th.map(([t,r,n])=>`<div class="wrow"><span>${THEMES[t][0]}</span><div class="wbar"><i style="width:${r*100}%;background:${r<.5?'#ca3431':r<.7?'#e58f2a':'#5f9b3c'}"></i></div><b>${Math.round(r*100)}%</b><button class="btn sm" data-trainth="${t}">Train</button></div>`).join(''):'<p class="empty">Solve some rated puzzles and your weakest tactical themes will show up here.</p>';
 const Z=PZ();$('#wPz').textContent=Z.rating;$('#wPzN').textContent=`${Z.n} rated puzzles`;
 $('#wMist').textContent=(store.mistakes||[]).length;$('#wStreak').textContent=streakCount()}
$('#wThemes').addEventListener('click',e=>{const b=e.target.closest('[data-trainth]');if(!b)return;location.hash='puzzles';setTimeout(()=>setPMode('themes',b.dataset.trainth),50)});

/* ---------- progress ---------- */
function renderProgress(){
 const E=ELO(),G=E.games,last=G.slice(-10),ch=last.reduce((t,x)=>t+x.after-x.before,0);
 const w=G.filter(x=>x.score===1).length,d=G.filter(x=>x.score===.5).length,l=G.filter(x=>x.score===0).length;
 const accs=G.filter(x=>x.acc!=null).slice(-10).map(x=>x.acc),acc=accs.length?accuracyOf(accs):null;
 const best=G.filter(x=>x.score===1).sort((x,y)=>y.oppElo-x.oppElo)[0];
 $('#prCards').innerHTML=`<div class="pcard big"><span>Your rating</span><b>${E.rating}</b><small class="${ch>=0?'up':'down'}">${G.length?signed(ch)+' in your last '+last.length+' games':'Play a rated game to start'}</small></div>
 <div class="pcard"><span>Highest rating</span><b>${E.peak||E.rating}</b><small>all time</small></div>
 <div class="pcard"><span>Games</span><b>${G.length}</b><small>${w} won · ${d} drawn · ${l} lost</small></div>
 <div class="pcard"><span>Accuracy</span><b>${acc==null?'–':acc.toFixed(1)}</b><small>${acc==null?'play with Coach Sam to measure':'average, last '+accs.length+' coach games'}</small></div>`;
 $('#prBest').textContent=best?`Best win: ${best.opp} (${best.oppElo}).`:'';
 const say=!G.length?"Play a game against a bot or with me and you'll get your first rating. Everyone starts at 800!"
  :ch>40?`You're on fire! Up ${ch} points in your last ${last.length} games. Keep it up!`
  :ch>0?`Nice, you're trending up: ${signed(ch)} over your last ${last.length} games.`
  :ch===0?"Holding steady. Try a slightly tougher opponent to push yourself."
  :`You're down ${-ch} points lately. That happens to everyone. Review your losses with me and we'll fix it.`;
 $('#prFace').innerHTML=coachFace(C(),!G.length?'happy':ch>0?'excited':ch===0?'neutral':'think');$('#prSay').textContent=say;
 $('#prList').innerHTML=G.length?G.slice().reverse().slice(0,40).map(x=>{const rec=(store.games||[]).find(y=>y.id===x.id);
  return`<tr><td>${new Date(x.date).toLocaleDateString([], {month:'short',day:'numeric'})}</td><td>${esc(x.opp)} <small>${x.oppElo}</small></td><td><span class="res r${x.score===1?'w':x.score===0?'l':'d'}">${x.score===1?'Win':x.score===0?'Loss':'Draw'}</span></td><td class="${x.after>=x.before?'up':'down'}">${signed(x.after-x.before)}</td><td>${x.after}</td><td>${x.acc==null?'–':x.acc+'%'}</td><td>${rec?`<button class="btn sm" data-rg="${x.id}">Review</button>`:''}</td></tr>`}).join(''):'<tr><td colspan="7" class="empty">No rated games yet.</td></tr>';
 drawRating()}
function drawRating(){const svg=$('#prGraph'),W=svg.clientWidth||600,H=220,G=ELO().games;
 const pts=[800].concat(G.map(x=>x.after));if(G.length)pts[0]=G[0].before;
 if(pts.length<2){svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle" fill="#8a948b" font-size="15">Your rating graph appears after your first rated game</text>`;return}
 const lo=Math.min(...pts)-40,hi=Math.max(...pts)+40,px=36,x=i=>px+i/(pts.length-1)*(W-px-12),y=v=>12+(1-(v-lo)/(hi-lo))*(H-36);
 let grid='';const stepV=Math.max(25,Math.ceil((hi-lo)/4/25)*25);for(let v=Math.ceil(lo/stepV)*stepV;v<=hi;v+=stepV)grid+=`<line x1="${px}" x2="${W-8}" y1="${y(v)}" y2="${y(v)}" stroke="#e5e7e1"/><text x="${px-6}" y="${y(v)+4}" text-anchor="end" font-size="11" fill="#8a948b">${v}</text>`;
 const line=pts.map((v,i)=>`${i?'L':'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
 const area=line+` L${x(pts.length-1)} ${H-24} L${x(0)} ${H-24}Z`;
 const dots=G.map((g,i)=>`<circle cx="${x(i+1)}" cy="${y(g.after)}" r="4" fill="${g.score===1?'#5f9b3c':g.score===0?'#ca3431':'#9aa0a6'}" stroke="#fff" stroke-width="1.5"><title>${esc(g.opp)}: ${g.score===1?'win':g.score===0?'loss':'draw'}, ${g.after}</title></circle>`).join('');
 svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
 svg.innerHTML=`${grid}<path d="${area}" fill="rgba(95,155,60,.12)"/><path class="rline" d="${line}" fill="none" stroke="#5f9b3c" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${dots}<text x="${px}" y="${H-6}" font-size="11" fill="#8a948b">Start</text><text x="${W-8}" y="${H-6}" text-anchor="end" font-size="11" fill="#8a948b">Latest game</text>`}
const prRO=new ResizeObserver(()=>{if(!$('#v-progress').hidden)drawRating()});prRO.observe($('#prGraph'));
$('#prList').addEventListener('click',e=>{const b=e.target.closest('[data-rg]');if(!b)return;const rec=(store.games||[]).find(y=>String(y.id)===b.dataset.rg);if(rec)openReview(rec)});

/* ---------- automatic backups ---------- */
let lastBackup=0;
function autoBackup(reason){if(!window.caFiles)return;const now=Date.now();if(reason!=='manual'&&reason!=='game'&&now-lastBackup<10*6e4)return;lastBackup=now;
 return window.caFiles.backup(JSON.stringify(store),reason).catch(()=>null)}
setInterval(()=>autoBackup('timer'),5*6e4);
addEventListener('visibilitychange',()=>{if(document.hidden)autoBackup('hidden')});

/* ---------- shared API for the 1.3 modules ---------- */
const CA=window.CA={views:{},handlers:{},
 on(ev,fn){(this.handlers[ev]=this.handlers[ev]||[]).push(fn)},
 emit(ev,d){for(const fn of this.handlers[ev]||[])try{fn(d)}catch(e){console.error(e)}},
 view(name,def){this.views[name]=def},
 get store(){return store},set store(v){store=migrateStore(v);save()},get RM(){return RM},
 $,save,sleep,pc,mini,say,esc,pick,signed,clean,Board,speak,stopSpeech,coachFace,C,burst,shake,toast,
 srsAdd,srsResult,srsDue,bump,T,ELO,BOTS,botGame,coachGame,openReview,setPMode,PZ,THEMES,weakThemes,phaseOf,phaseAcc,
 ENDGAMES,startEg,setDTab,analyseWhite,explain,harvestMistakes,saveGame,gamePGN,exportPGN,parsePGN,avatar,badgeHTML,
 dailyPlan,renderPlan,autoBackup,scrollInside,speak,eloEngine,playSound,currentTC,parseTC,migrateStore,LEGEND,NAME,route:()=>route(),
 get storeProblem(){return storeProblem}};

/* ---------- routing ---------- */
const BASE_VIEWS=['home','learn','openings','puzzles','drills','bots','coaches','analysis','progress'];
const allViews=()=>BASE_VIEWS.concat(Object.keys(CA.views));
// Open every new screen at the top. Sub-pages (a bot game, a lesson, a review) are swapped by toggling hidden,
// so watch for a section inside a screen being shown and scroll up then too.
const toTop=()=>{scrollTo({top:0,behavior:'instant'});document.scrollingElement&&(document.scrollingElement.scrollTop=0)};
new MutationObserver(ms=>{for(const m of ms){const t=m.target;if(t.hidden||!(t instanceof HTMLElement)||getComputedStyle(t).position==='fixed'||t.matches('.gopts,.gres,.msg,[aria-live]'))continue;
 if(t.classList.contains('view')||(t.parentElement&&t.parentElement.classList.contains('view'))||(t.parentElement&&t.parentElement.parentElement&&t.parentElement.parentElement.classList.contains('view')&&t.tagName!=='P')){toTop();break}}})
 .observe(document.querySelector('main')||document.body,{attributes:true,attributeFilter:['hidden'],subtree:true});
function scrollInside(box,el){if(!box||!el)return;const b=box.getBoundingClientRect(),r=el.getBoundingClientRect();
 if(box.scrollHeight>box.clientHeight+2){if(r.top<b.top)box.scrollTop+=r.top-b.top-6;else if(r.bottom>b.bottom)box.scrollTop+=r.bottom-b.bottom+6}
 if(box.scrollWidth>box.clientWidth+2){if(r.left<b.left)box.scrollLeft+=r.left-b.left-12;else if(r.right>b.right)box.scrollLeft+=r.right-b.right+12}}
function route(){const V=allViews(),v=V.includes(location.hash.slice(1))?location.hash.slice(1):'home';try{document.querySelectorAll('.coachName').forEach(e=>e.textContent=C().name)}catch(_){}
 for(const x of V){const el=$('#v-'+x);if(el)el.hidden=x!==v}
 if(CA.views[v])try{CA.views[v].render()}catch(e){console.error(e)}
 document.querySelectorAll('.nav a').forEach(a=>{if(a.getAttribute('href')==='#'+v)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 if(v==='home')renderHome();
 if(v==='openings'&&!$('#opick').hidden)openingList();
 if(v==='coaches'&&!$('#cpick').hidden)renderCoach();
 if(v==='analysis'&&!$('#apick').hidden)gamesList();
 if(v==='progress'){renderProgress();renderWeak()}
 if(v==='puzzles')renderPuzzles();
 if(v==='drills')setDTab(dTab);
 if(v==='home')renderPlan();
 scrollTo(0,0)}
addEventListener('hashchange',route);

/* ---------- start ---------- */
// Started by boot.js after every module has registered its screen.
CA.start=async function(){
 openingList();botList();renderCoach();
 startLesson(Math.max(0,LESSONS.findIndex(l=>!store.done.includes(l.id))));
 CA.emit('ready');route();SF.boot();
 // Crash recovery: data that could not be read is restored from the newest backup.
 if(storeProblem&&window.caFiles){const list=await window.caFiles.list();if(list.length){const txt=await window.caFiles.read(list[0].name);try{store=migrateStore(JSON.parse(txt));save();route();toast('Your saved data was damaged, so Sam restored your latest backup.')}catch(_){}}}
 // An unfinished game from last time can be resumed.
 const L=store.live;if(L&&L.ucis&&L.ucis.length&&Date.now()-L.date<14*DAY)resumeOffer(L);
 setTimeout(()=>autoBackup('start'),4000)};
function resumeOffer(L){const d=document.createElement('div');d.className='toast resume';const hide=()=>{d.hidden=location.hash.replace('#','')!==''&&location.hash!=='#home'};hide();addEventListener('hashchange',hide);d.innerHTML=`<span class="tf">${coachFace(C(),'happy')}</span><div><p>You have an unfinished game vs ${esc(L.who.name)} (${Math.ceil(L.ucis.length/2)} moves).</p><div class="row" style="margin-top:8px"><button class="btn sm go" data-r="1">Resume</button><button class="btn sm" data-r="0">Discard</button></div></div><button class="tclose" data-r="x" aria-label="Close">×</button>`;
 document.body.appendChild(d);d.addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(!b)return;d.remove();if(b.dataset.r==='x')return;
  if(b.dataset.r==='1'){if(L.mode==='coach'){location.hash='coaches';$('#cpick').hidden=true;$('#cplay').hidden=false;coachGame.resume(L.who,L)}else{location.hash='bots';$('#bpick').hidden=true;$('#bplay').hidden=false;botGame.resume(BOTS.find(b=>b.id===L.who.id)||L.who,L)}}
  else{delete store.live;save()}})}
}
