// Visualization: exercises that train you to see the board in your head.
(function(){
const CA=window.CA,$=CA.$,esc=CA.esc;
const st=()=>CA.ensure('vis',{ex:{},hist:[]});
const EX={
 blindfold:{name:'Blindfold lines',desc:'Moves are read out, the board stays still. Keep track of where everything goes.',levels:['4 moves','6 moves','8 moves','10 moves','14 moves']},
 memory:{name:'Board memory',desc:'Study a position, then answer questions about it from memory.',levels:['5 pieces','8 pieces','12 pieces','16 pieces','22 pieces']},
 threats:{name:'Spot the threats',desc:'Find what is undefended or can be won, without moving anything.',levels:['Easy','Medium','Hard','Expert','Master']},
 coord:{name:'Piece coordination',desc:'Mark every square a piece controls, including blocked lines.',levels:['Knights','Bishops','Rooks','Queens','Mixed']},
 colours:{name:'Square colours',desc:'Light or dark? Answer without looking at a board.',levels:['8 s each','5 s each','3 s each','2 s each','1.5 s each']},
 knight:{name:'Knight routes',desc:'How many knight moves to get from one square to another?',levels:['Short','Medium','Long','Long','Any']}};
let V=null;
CA.addView({id:'visualization',group:'train',label:'Visualization',after:'calculation',
 icon:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 html:`<div class="vhead"><div><h1>Visualization</h1><p>Strong players see the board in their head: where pieces go, what they attack, what is loose. These exercises train exactly that, and get harder as you improve.</p></div></div>
  <div id="vPick"><div class="card-grid" id="vCards"></div></div>
  <div id="vPlay" hidden>
   <button class="back" id="vBack"><span aria-hidden="true">←</span> All exercises</button>
   <div class="duo game">
    <div class="bwrap"><div id="vxboard" class="board" aria-label="Visualization board"></div></div>
    <aside class="panel">
     <p class="label" id="vInfo"></p><h2 id="vTitle"></h2>
     ${CA.samBox('vSam')}
     <div id="vQ"></div>
     <p id="vMsg" class="msg" aria-live="polite"></p>
     <div class="row"><button class="btn go" id="vGo">Next</button><button class="btn" id="vDone" hidden>Check</button></div>
     <div class="kpi" id="vKpi"></div>
    </aside>
   </div>
  </div>`,
 render(){if(!V)cards()}});
function stats(ex){const s=st();return s.ex[ex]=s.ex[ex]||{n:0,ok:0,level:0,run:0,miss:0}}
function cards(){$('#vPick').hidden=false;$('#vPlay').hidden=true;V=null;
 $('#vCards').innerHTML=Object.entries(EX).map(([k,e],i)=>{const s=stats(k);return`<button class="lcard" style="--d:${i}" data-ex="${k}"><b>${e.name}</b><span>${e.desc}</span><span class="tag">Level ${s.level+1}: ${e.levels[s.level]}</span><span>${s.n?`${Math.round(s.ok/s.n*100)}% of ${s.n} correct`:'Not tried yet'}</span></button>`}).join('')}
$('#vCards').addEventListener('click',e=>{const b=e.target.closest('[data-ex]');if(b)start(b.dataset.ex)});
$('#vBack').onclick=()=>{V=null;stopTimer();cards()};
CA.visStart=ex=>{if(EX[ex])start(ex);else cards()};
const vb=CA.Board($('#vxboard'),{moves:()=>[],onMove:()=>{},onSquare:i=>{if(V&&V.onSquare){V.onSquare(i);return true}}});
function start(ex){V={ex};$('#vPick').hidden=true;$('#vPlay').hidden=false;$('#vTitle').textContent=EX[ex].name;question()}
function lvl(){return stats(V.ex).level}
function record(ok,note){const s=stats(V.ex);s.n++;if(ok){s.ok++;s.run=(s.run||0)+1;s.miss=0}else{s.run=0;s.miss=(s.miss||0)+1}
 let up='';if(s.run>=4&&s.level<4){s.level++;s.run=0;up=` Level up! Now: ${EX[V.ex].levels[s.level]}.`}if(s.miss>=3&&s.level>0){s.level--;s.miss=0;up=` Let's go back to ${EX[V.ex].levels[s.level]} for a moment.`}
 st().hist.push({t:Date.now(),ex:V.ex,ok,lvl:s.level});st().hist=st().hist.slice(-3000);CA.save();CA.bump('vision');
 CA.say($('#vMsg'),(ok?'Correct! ':'Not quite. ')+(note||'')+up,ok?'good':'bad');if(up)CA.samSay('vSam',up.trim(),ok?'excited':'neutral',true);kpi()}
function kpi(){const s=stats(V.ex),last=st().hist.filter(h=>h.ex===V.ex).slice(-20);
 $('#vInfo').textContent=`Level ${s.level+1}: ${EX[V.ex].levels[s.level]}`;
 $('#vKpi').innerHTML=`<div><b>${last.length?Math.round(last.filter(x=>x.ok).length/last.length*100)+'%':'–'}</b><span>last 20</span></div><div><b>${s.n}</b><span>answered</span></div><div><b>${s.level+1}</b><span>level</span></div>`}
const rand=a=>a[Math.floor(Math.random()*a.length)];
const PN={k:'king',q:'queen',r:'rook',b:'bishop',n:'knight',p:'pawn'};
const nameP=p=>`${isW(p)?'white':'black'} ${PN[p.toLowerCase()]}`;
function choiceQ(prompt,opts,answer,onDone){$('#vQ').innerHTML=`<div class="qbox"><p class="bigq">${prompt}</p><div class="choices">${opts.map((o,i)=>`<button data-c="${i}">${esc(o)}</button>`).join('')}</div></div>`;
 $('#vQ').querySelector('.choices').onclick=e=>{const b=e.target.closest('[data-c]');if(!b||V.answered)return;V.answered=true;const ok=opts[+b.dataset.c]===answer;b.classList.add(ok?'right':'wrong');
  if(!ok)[...$('#vQ').querySelectorAll('[data-c]')].find(x=>opts[+x.dataset.c]===answer).classList.add('right');onDone(ok)}}
let timer=0;function stopTimer(){cancelAnimationFrame(timer)}
function question(){stopTimer();V.answered=false;V.onSquare=null;$('#vDone').hidden=true;$('#vGo').hidden=false;CA.say($('#vMsg'),'');$('#vxboard').classList.remove('blind');kpi();
 ({blindfold,memory,threats,coord,colours,knight})[V.ex]()}
$('#vGo').onclick=question;

/* ---- blindfold lines ---- */
function blindfold(){const L=[4,6,8,10,14][lvl()];
 const src=rand(OPENINGS.filter(o=>!o.trap)).moves.map(m=>m[0]);let s=parseFEN(START);const sans=[];
 for(let i=0;i<L;i++){const ms=legal(s);let m=null;if(i<src.length){m=ms.find(x=>san(s,x,ms).replace(/[+#]/,'')===src[i])}
  if(!m){const sensible=ms.filter(x=>!x.cap||true);m=bestMove(s,1,60)||rand(sensible)}sans.push(san(s,m,ms));s=make(s,m)}
 V.s=s;vb.flip=false;vb.set(parseFEN(START),{});
 CA.samSay('vSam','Watch the moves, not the board. The pieces will not move.','think');
 $('#vQ').innerHTML=`<div class="movetext" id="vmt"></div>`;$('#vGo').hidden=true;
 let k=0;const step=()=>{if(!V||V.ex!=='blindfold')return;$('#vmt').innerHTML=sans.map((t,i)=>i<=k?`<span class="${i===k?'cur':''}">${i%2===0?(i/2+1)+'. ':''}${esc(t)}</span>`:'').join(' ');
  k++;if(k<sans.length)setTimeout(step,CA.RM?400:1500-lvl()*150);else setTimeout(ask,1200)};step();
 function ask(){$('#vmt').innerHTML=`<span class="hint-t">The moves are hidden now.</span>`;const occ=[];for(let i=0;i<64;i++)if(s.b[i])occ.push(i);
  const moved=occ.filter(i=>s.b[i]!==parseFEN(START).b[i]);const sq=rand(moved.length?moved:occ),ans=nameP(s.b[sq]);
  const opts=[...new Set([ans,...occ.map(i=>nameP(s.b[i])).filter(x=>x!==ans).sort(()=>Math.random()-.5).slice(0,3),'empty square'])].slice(0,5).sort(()=>Math.random()-.5);
  if(Math.random()<.35){const emp=[];for(let i=16;i<48;i++)if(!s.b[i])emp.push(i);const e=rand(emp);
   choiceQ(`After those moves, what is on ${sqName(e)}?`,[...new Set(['empty square',...occ.slice(0,3).map(i=>nameP(s.b[i]))])].sort(()=>Math.random()-.5),'empty square',ok=>{record(ok,ok?'':'It was empty.');reveal()});return}
  choiceQ(`After those moves, what is on ${sqName(sq)}?`,opts,ans,ok=>{record(ok,ok?'':`It was the ${ans}.`);reveal()})}
 function reveal(){vb.set(s,{});$('#vmt').innerHTML=sans.map((t,i)=>`${i%2===0?(i/2+1)+'. ':''}${esc(t)}`).join(' ');$('#vGo').hidden=false}}

/* ---- board memory ---- */
function memory(){const N=[5,8,12,16,22][lvl()];
 const p=rand(PUZZLE_DB.filter(x=>{const n=x[1].split(' ')[0].replace(/[^a-zA-Z]/g,'').length;return n>=N-2&&n<=N+2}));const s=parseFEN(p[1]);
 vb.flip=false;vb.set(s,{});const secs=Math.max(4,12-lvl()*1.5+N*.25);
 CA.samSay('vSam',`Memorise this position. You have ${Math.round(secs)} seconds.`,'think');
 $('#vQ').innerHTML=`<div class="timer"><i id="vtm" style="width:100%"></i></div>`;$('#vGo').hidden=true;
 const end=Date.now()+secs*1000;const tick=()=>{const left=end-Date.now();if(!V||V.ex!=='memory')return;$('#vtm').style.width=Math.max(0,left/(secs*10))+'%';if(left>0)timer=requestAnimationFrame(tick);else ask()};tick();
 let q=0,score=0;
 function ask(){$('#vxboard').classList.add('blind');const occ=[];for(let i=0;i<64;i++)if(s.b[i])occ.push(i);
  if(q>=3){record(score>=2,`${score} of 3 right.`);$('#vxboard').classList.remove('blind');vb.set(s,{});$('#vGo').hidden=false;return}
  q++;const kinds=occ.filter(i=>occ.filter(j=>s.b[j]===s.b[i]).length===1);
  if(kinds.length&&Math.random()<.6){const sq=rand(kinds),pc=s.b[sq];
   $('#vQ').innerHTML=`<div class="qbox"><p class="label">Question ${q} of 3</p><p class="bigq">Click the square of the ${nameP(pc)}.</p></div>`;
   V.onSquare=i=>{V.onSquare=null;const ok=i===sq;if(ok)score++;vb.set(s,{marks:{[sq]:'right',...(ok?{}:{[i]:'wrong'})}});$('#vxboard').classList.add('blind');setTimeout(ask,900)}}
  else{const sq=rand(occ),ans=nameP(s.b[sq]);const opts=[...new Set([ans,...occ.map(i=>nameP(s.b[i]))])].slice(0,4).sort(()=>Math.random()-.5);
   vb.set(s,{marks:{[sq]:'mark'}});$('#vxboard').classList.add('blind');
   $('#vQ').innerHTML='';choiceQ(`Question ${q} of 3: what was on ${sqName(sq)}?`,opts,ans,ok=>{if(ok)score++;setTimeout(()=>{V.answered=false;ask()},700)})}}}

/* ---- spot the threats ---- */
function threats(){const L=lvl();const pool=PUZZLE_DB.filter(p=>p[3]<700+L*350&&p[3]>=400+L*300);const p=rand(pool.length?pool:PUZZLE_DB);
 const s0=parseFEN(p[1]),setup=legal(s0).find(x=>uci(x)===p[2].split(' ')[0]),s=make(s0,setup),me=s.turn,opp=me==='w'?'b':'w';
 const loose=[],free=[];for(let i=0;i<64;i++){const pc=s.b[i];if(!pc||pc.toLowerCase()==='k')continue;
  if(colorOf(pc)===me&&attacked(s.b,i,opp)&&!attacked(s.b,i,me))loose.push(i);
  if(colorOf(pc)===opp&&attacked(s.b,i,me)&&!attacked(s.b,i,opp))free.push(i)}
 const mode=free.length&&(Math.random()<.5||!loose.length)?'free':'loose',target=mode==='free'?free:loose;
 vb.flip=me==='b';vb.set(s,{last:{from:setup.from,to:setup.to}});const sel=new Set();
 $('#vQ').innerHTML=`<div class="qbox"><p class="bigq">${mode==='free'?`Click every ${opp==='w'?'white':'black'} piece you could capture for free (undefended and attacked).`:`Click every one of your pieces that is attacked and not defended.`}</p><p class="hint-t">${me==='w'?'You are White.':'You are Black.'} Click again to unselect. If there are none, press Check with nothing selected.</p></div>`;
 CA.samSay('vSam','Scan the whole board, piece by piece. No moving!','think');
 V.onSquare=i=>{if(V.answered)return;sel.has(i)?sel.delete(i):sel.add(i);const mk={};sel.forEach(x=>mk[x]='mark');vb.set(s,{marks:mk,last:{from:setup.from,to:setup.to}})};
 $('#vDone').hidden=false;$('#vGo').hidden=true;
 $('#vDone').onclick=()=>{if(V.answered)return;V.answered=true;$('#vDone').hidden=true;$('#vGo').hidden=false;
  const ok=target.length===sel.size&&target.every(x=>sel.has(x));const mk={};target.forEach(x=>mk[x]='right');sel.forEach(x=>{if(!target.includes(x))mk[x]='wrong'});vb.set(s,{marks:mk});
  record(ok,target.length?`The answer: ${target.map(x=>`${PN[s.b[x].toLowerCase()]} on ${sqName(x)}`).join(', ')}.`:'There were none.')}}

/* ---- piece coordination ---- */
function attacksOf(s,sq){const out=[];for(let t=0;t<64;t++)if(t!==sq&&attackedBy(s.b,t,sq))out.push(t);return out}
function attackedBy(b,t,sq){const p=b[sq],tp=p.toLowerCase(),r=sq>>3,f=sq&7,tr=t>>3,tf=t&7,dr=tr-r,df=tf-f;
 if(tp==='n')return(Math.abs(dr)===1&&Math.abs(df)===2)||(Math.abs(dr)===2&&Math.abs(df)===1);
 if(tp==='k')return Math.max(Math.abs(dr),Math.abs(df))===1;
 const line=dr===0||df===0,diag=Math.abs(dr)===Math.abs(df);
 if((tp==='r'&&!line)||(tp==='b'&&!diag)||(tp==='q'&&!line&&!diag))return false;
 const sr=Math.sign(dr),sf=Math.sign(df);let rr=r+sr,ff=f+sf;while(rr!==tr||ff!==tf){if(b[rr*8+ff])return false;rr+=sr;ff+=sf}return true}
function coord(){const L=lvl(),want=['n','b','r','q',null][L];
 const pool=PUZZLE_DB.slice(0,4000);let s,sq;for(let k=0;k<200;k++){const p=rand(pool);s=parseFEN(p[1]);const c=[];for(let i=0;i<64;i++){const x=s.b[i];if(x&&(want?x.toLowerCase()===want:'nbrq'.includes(x.toLowerCase())))c.push(i)}if(c.length){sq=rand(c);break}}
 const target=attacksOf(s,sq),sel=new Set();vb.flip=false;vb.set(s,{marks:{[sq]:'mark'}});
 $('#vQ').innerHTML=`<div class="qbox"><p class="bigq">Click every square the ${nameP(s.b[sq])} on ${sqName(sq)} attacks or defends.</p><p class="hint-t">Include squares with pieces of either colour. Lines stop at the first piece.</p></div>`;
 CA.samSay('vSam','Follow each line the piece can move along, and stop at the first piece in the way.','think');
 V.onSquare=i=>{if(V.answered||i===sq)return;sel.has(i)?sel.delete(i):sel.add(i);const mk={[sq]:'mark'};sel.forEach(x=>mk[x]='mark');vb.set(s,{marks:mk})};
 $('#vDone').hidden=false;$('#vGo').hidden=true;
 $('#vDone').onclick=()=>{if(V.answered)return;V.answered=true;$('#vDone').hidden=true;$('#vGo').hidden=false;
  const ok=target.length===sel.size&&target.every(x=>sel.has(x)),mk={};target.forEach(x=>mk[x]=sel.has(x)?'right':'wrong');sel.forEach(x=>{if(!target.includes(x))mk[x]='wrong'});vb.set(s,{marks:mk});
  record(ok,`It controls ${target.length} squares${ok?'':`: green ones you found, red ones you missed or added`}.`)}}

/* ---- square colours (10 quick questions) ---- */
function colours(){const t=[8,5,3,2,1.5][lvl()];let q=0,right=0;vb.flip=false;vb.set(parseFEN('8/8/8/8/8/8/8/8 w - - 0 1'),{});$('#vxboard').classList.add('blind');
 CA.samSay('vSam','Light or dark? Picture the square: a1 is dark, h1 is light.','think');$('#vGo').hidden=true;
 const ask=()=>{if(!V||V.ex!=='colours')return;if(q>=10){record(right>=8,`${right} of 10 correct.`);$('#vQ').innerHTML='';$('#vGo').hidden=false;$('#vxboard').classList.remove('blind');return}
  q++;const sq=Math.floor(Math.random()*64),dark=((sq>>3)+(sq&7))%2===1;V.answered=false;
  $('#vQ').innerHTML=`<div class="qbox"><p class="label">${q} of 10 · ${right} right</p><p class="bigq">${sqName(sq)}</p><div class="timer"><i id="vtm" style="width:100%"></i></div><div class="choices"><button data-a="l">Light</button><button data-a="d">Dark</button></div></div>`;
  const end=Date.now()+t*1000;const tick=()=>{if(V.answered)return;const left=end-Date.now();const el=$('#vtm');if(!el)return;el.style.width=Math.max(0,left/(t*10))+'%';if(left>0)timer=requestAnimationFrame(tick);else{V.answered=true;setTimeout(ask,300)}};tick();
  $('#vQ').querySelector('.choices').onclick=e=>{const b=e.target.closest('[data-a]');if(!b||V.answered)return;V.answered=true;const ok=(b.dataset.a==='d')===dark;if(ok)right++;b.classList.add(ok?'right':'wrong');setTimeout(ask,350)}};ask()}

/* ---- knight routes ---- */
function kdist(a,b){const seen=new Map([[a,0]]),q=[a];while(q.length){const x=q.shift();if(x===b)return seen.get(x);for(const[dr,df]of KN){const r=(x>>3)+dr,f=(x&7)+df;if(r<0||r>7||f<0||f>7)continue;const y=r*8+f;if(!seen.has(y)){seen.set(y,seen.get(x)+1);q.push(y)}}}return-1}
function knight(){const L=lvl();let a,b,d;for(let k=0;k<500;k++){a=Math.floor(Math.random()*64);b=Math.floor(Math.random()*64);d=kdist(a,b);if(a!==b&&(L===4||d===[1,2,3,4][Math.min(L,3)]||(L>=2&&d>=3)))break}
 const s=parseFEN('8/8/8/8/8/8/8/8 w - - 0 1');s.b[a]='N';vb.flip=false;vb.set(s,{marks:{[b]:'mark'}});if(L>=2)$('#vxboard').classList.add('blind');
 CA.samSay('vSam',L>=2?'The board is hidden this time. Picture the knight jumping.':'Count the jumps. Each knight move changes the square colour.','think');
 choiceQ(`Fewest knight moves from ${sqName(a)} to ${sqName(b)}?`,['1','2','3','4','5','6'],String(d),ok=>{record(ok,`It takes ${d}.`);$('#vxboard').classList.remove('blind')})}
})();
