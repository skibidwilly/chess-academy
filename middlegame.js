// Middlegame Academy: strategy lessons with interactive exercises on real positions.
(function(){
const CA=window.CA,$=CA.$,esc=CA.esc;
const st=()=>CA.ensure('mg',{done:{},ex:{}});
let M=null;
CA.addView({id:'middlegame',group:'learn',label:'Middlegame',after:'learn',
 icon:'<path d="M12 3v4M8 7h8l-1 5H9z"/><path d="M7 21h10M9 12l-1 9M15 12l1 9"/>',
 html:`<div id="mgPick"><div class="vhead"><div><h1>Middlegame Academy</h1><p>Strategy is about plans, not just moves. Each lesson explains the idea, then you apply it on real positions. Stockfish double-checks your moves, but Sam explains the reasoning.</p></div></div><div class="card-grid" id="mgCards"></div></div>
  <div id="mgLesson" hidden>
   <button class="back" id="mgBack"><span aria-hidden="true">←</span> All lessons</button>
   <div class="duo game">
    <div class="bwrap"><div id="mgboard" class="board" aria-label="Lesson board"></div></div>
    <aside class="panel">
     <p class="label" id="mgInfo"></p><h2 id="mgTitle"></h2>
     <div class="txt" id="mgText"></div>
     ${CA.samBox('mgSam')}
     <div id="mgQ"></div>
     <p id="mgMsg" class="msg" aria-live="polite"></p>
     <div class="row"><button class="btn go" id="mgNext" hidden>Next exercise</button><button class="btn" id="mgAsk">Ask Sam about this position</button><button class="btn" id="mgRetry" hidden>Try again</button></div>
    </aside>
   </div>
  </div>`,
 render(){if(!M)cards()}});
function cards(){M=null;$('#mgPick').hidden=false;$('#mgLesson').hidden=true;const S=st();
 $('#mgCards').innerHTML=MIDDLEGAME.map((l,i)=>{const done=S.done[l.id],sc=l.ex.map((_,k)=>S.ex[l.id+'#'+k]).filter(Boolean);
  return`<button class="lcard${done?' done':''}" style="--d:${i}" data-l="${i}"><b>${l.title}</b><span>${l.intro}</span><span class="tag${done?' done':''}">${done?'Completed':`${l.ex.length} exercises`}</span>${sc.length?`<span>${Math.round(sc.reduce((t,v)=>t+v.ok,0)/sc.reduce((t,v)=>t+v.n,0)*100)}% first-try accuracy</span>`:''}</button>`}).join('')}
$('#mgCards').addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(b)open(MIDDLEGAME[+b.dataset.l])});
$('#mgBack').onclick=cards;
CA.mgOpen=id=>{const l=MIDDLEGAME.find(x=>x.id===id)||MIDDLEGAME.find(x=>id==='defence'?x.id==='defence':false);if(l)open(l);else cards()};
const mb=CA.Board($('#mgboard'),{moves:s=>M&&M.x&&M.x.type==='move'&&!M.answered&&s.turn===M.s.turn?legal(s):[],onMove:m=>moveAnswer(m),onSquare:i=>{if(M&&M.x&&M.x.type==='square'&&!M.answered){squareAnswer(i);return true}}});
function open(l){M={l,k:0};$('#mgPick').hidden=true;$('#mgLesson').hidden=false;$('#mgTitle').textContent=l.title;
 $('#mgText').innerHTML=l.text.map(t=>`<p>${t}</p>`).join('');show()}
function show(){const x=M.l.ex[M.k];M.x=x;M.answered=false;M.tries=0;M.s=parseFEN(x.fen);
 $('#mgInfo').textContent=`${M.l.title} · exercise ${M.k+1} of ${M.l.ex.length}`;mb.flip=M.s.turn==='b'&&x.type==='move';mb.set(M.s,{});
 $('#mgNext').hidden=true;$('#mgRetry').hidden=true;CA.say($('#mgMsg'),'');
 $('#mgQ').innerHTML=`<div class="qbox"><h3>${esc(x.q)}</h3>${x.type==='choice'?`<div class="choices">${x.options.map((o,i)=>`<button data-c="${i}">${esc(o)}</button>`).join('')}</div>`:`<p class="hint-t">${x.type==='square'?'Click a square on the board.':`Play a move for ${M.s.turn==='w'?'White':'Black'} on the board.`}</p>`}</div>`;
 CA.samSay('mgSam',x.type==='move'?'Think about the idea from the lesson first, then find the move that carries it out.':'Look at the whole structure before answering.','think');
 const ch=$('#mgQ').querySelector('.choices');if(ch)ch.onclick=e=>{const b=e.target.closest('[data-c]');if(!b||M.answered)return;choiceAnswer(+b.dataset.c,b)}}
function result(ok,text,firstTry){const S=st(),key=M.l.id+'#'+M.k,r=S.ex[key]=S.ex[key]||{n:0,ok:0};if(M.tries===0){r.n++;if(ok)r.ok++}M.tries++;
 if(ok||M.tries>=2){M.answered=true;$('#mgNext').hidden=false;$('#mgNext').textContent=M.k<M.l.ex.length-1?'Next exercise':'Finish lesson';$('#mgRetry').hidden=true}
 else $('#mgRetry').hidden=false;
 CA.save();CA.say($('#mgMsg'),ok?'Correct!':M.answered?'Here is the answer.':'Not quite. Have another think.',ok?'good':'bad');
 CA.samSay('mgSam',text,ok?'happy':'think',ok||M.answered)}
function choiceAnswer(i,b){const x=M.x,ok=x.options[i]===x.answer;b.classList.add(ok?'right':'wrong');
 if(ok||M.tries>=1)[...$('#mgQ').querySelectorAll('[data-c]')].forEach(e=>{if(x.options[+e.dataset.c]===x.answer)e.classList.add('right')});
 result(ok,ok||M.tries>=1?x.why:'Think about it once more. Re-read the lesson text if you need to.')}
function squareAnswer(i){const x=M.x,ans=x.answer.map(sqIdx),ok=ans.includes(i);const mk={};ans.forEach(a=>{if(ok||M.tries>=1)mk[a]='right'});if(!ok)mk[i]='wrong';mb.set(M.s,{marks:mk});
 result(ok,ok||M.tries>=1?x.why:'Not that square. Look again.')}
async function moveAnswer(m){const x=M.x,s=M.s,ms=legal(s),t=san(s,m,ms).replace(/[+#]/,'');const n=make(s,m);mb.set(n,{last:{from:m.from,to:m.to},anim:m});
 if(x.good.some(g=>g.replace(/[+#]/,'')===t)){result(true,x.why);return}
 M.busy=true;CA.say($('#mgMsg'),'Checking your move with Stockfish…');
 const before=await CA.analyseWhite(s,1),term=terminalWhite(n),after=term!=null?term:lineToWhite((await SF.analyse(toFEN(n),{depth:13})).lines[0],n.turn);
 const w=v=>s.turn==='w'?winPct(v):100-winPct(v),loss=w(before.eval)-w(after);
 const goodM=ms.find(mm=>san(s,mm,ms).replace(/[+#]/,'')===x.good[0].replace(/[+#]/,''));
 if(loss<5){result(true,`Stockfish rates ${t} about as well as the lesson's move. The idea the lesson wanted, though, was ${x.good[0]}: ${x.why}`);return}
 setTimeout(()=>CA.shake($('#mgboard')),200);
 if(M.tries>=1&&goodM)setTimeout(()=>mb.set(s,{arrows:[{from:goodM.from,to:goodM.to}]}),900);else setTimeout(()=>mb.set(s,{}),900);
 result(false,M.tries>=1?`${t} lets your position slip (Stockfish: ${fmtEval(before.eval)} → ${fmtEval(after)}). The move was ${x.good[0]}. ${x.why}`:`${t} is not the idea here. Stockfish's evaluation drops from ${fmtEval(before.eval)} to ${fmtEval(after)}. Try again.`)}
$('#mgRetry').onclick=()=>{M.answered=false;$('#mgRetry').hidden=true;mb.set(M.s,{});CA.say($('#mgMsg'),'')};
$('#mgNext').onclick=()=>{if(M.k<M.l.ex.length-1){M.k++;show();return}
 const S=st();const first=!S.done[M.l.id];S.done[M.l.id]=Date.now();CA.save();if(first)CA.bump('skill');CA.burst($('#mgboard').parentNode);
 CA.samSay('mgSam',`Lesson complete: ${M.l.title}! Use this idea in your next game, and I'll notice.`,'excited',true);$('#mgNext').hidden=true};
$('#mgAsk').onclick=async()=>{if(!M)return;const s=mb.s||M.s;CA.samSay('mgSam','Let me look at this position…','think');
 const r=await SF.analyse(toFEN(s),{depth:15,multipv:2});const ms=legal(s),bm=ms.find(x=>uci(x)===r.best),ev=lineToWhite(r.lines[0],s.turn);
 const side=s.turn==='w'?'White':'Black',ahead=Math.abs(ev)<40?'The position is roughly equal':ev>0?`White is better (${fmtEval(ev)})`:`Black is better (${fmtEval(ev)})`;
 const nb=bm&&make(s,bm),kind=!bm?'':bm.cap?'it wins material':inCheck(nb,nb.turn)?'it gives check and keeps the initiative':bm.castle?'it gets the king safe':'it improves the position quietly';
 CA.samSay('mgSam',`${ahead}, according to Stockfish. Its top move for ${side} is ${bm?san(s,bm,ms):'none'}: ${kind}. Remember, the engine gives the move; the plan behind it is what you take into your own games.`,'neutral',true)};
})();
