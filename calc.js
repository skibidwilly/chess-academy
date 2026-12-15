// Calculation trainer: the board never moves. You work out a whole forcing line in your head, enter it,
// and Stockfish checks every step, including the replies you expected from your opponent.
(function(){
const CA=window.CA,$=CA.$,esc=CA.esc;
const st=()=>CA.ensure('calc',{level:2,hist:[],seen:{},streak:0,fails:0});
let C=null;
CA.addView({id:'calculation',group:'train',label:'Calculation',after:'puzzles',
 icon:'<path d="M4 4h16v16H4z"/><path d="M8 8h3M9.5 6.5v3M13 9.5h3M8 15l3 3M11 15l-3 3M13 15.5h3M13 17.5h3"/>',
 html:`<div class="vhead"><div><h1>Calculation trainer</h1><p>Calculate a forcing line without touching the pieces. Enter your moves and the replies you expect, then compare your line with Stockfish's.</p></div>
   <div class="prate"><b id="cLvl">2</b><span>moves deep <em id="cAcc"></em></span></div></div>
  <div class="lvlpick" id="cLevels"><span class="label" style="align-self:center;margin:0 6px 0 0">Depth:</span><button class="btn sm" data-l="2">2 moves</button><button class="btn sm" data-l="3">3 moves</button><button class="btn sm" data-l="4">4 moves</button><button class="btn sm" data-l="5">5 moves</button><button class="btn sm" data-l="auto">Adaptive</button></div>
  <div class="duo game">
   <div class="bwrap"><div id="cboard" class="board" aria-label="Calculation board (pieces do not move)"></div></div>
   <aside class="panel">
    <p class="label" id="cInfo"></p><h2 id="cTitle">Calculate</h2>
    ${CA.samBox('cSam')}
    <p class="task" id="cTask"></p>
    <div class="chips" id="cChips"></div>
    <div class="lineinp"><input id="cInp" placeholder="Type a move, e.g. Nf7+, then Enter" autocomplete="off" aria-label="Next move of your line"><button class="btn" id="cAdd">Add</button></div>
    <p class="hint-t">You can also click a piece and a square on the board: the move is added to your line, but the pieces stay where they are.</p>
    <p id="cMsg" class="msg" aria-live="polite"></p>
    <div class="row"><button class="btn go" id="cCheck" disabled>Check my line</button><button class="btn" id="cUndo">Remove last</button><button class="btn" id="cNext">New position</button></div>
    <div id="cRes"></div>
    <div class="kpi" id="cKpi"></div>
   </aside>
  </div>`,
 render(){kpi();if(!C)next()}});

let forced=null;
CA._calc=()=>C;// read-only hook used by the automated audit
$('#cLevels').addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(!b)return;forced=b.dataset.l==='auto'?null:+b.dataset.l;levelUI();next()});
function levelUI(){document.querySelectorAll('#cLevels .btn').forEach(b=>b.classList.toggle('on',forced==null?b.dataset.l==='auto':+b.dataset.l===forced))}
const cb=CA.Board($('#cboard'),{moves:()=>C&&C.phase==='enter'?legal(imagined()):[],onMove:m=>addMove(m),onSquare:null});
$('#cboard').classList.add('nodots');
function imagined(){let s=C.start;for(const u of C.line){const m=legal(s).find(x=>uci(x)===u);if(!m)break;s=make(s,m)}return s}
function pickPuzzle(level){const S=st(),R=(CA.store.pz||{}).rating||1000,now=Date.now();
 const pool=PUZZLE_DB.filter(p=>p[2].split(' ').length===level*2&&!(S.seen[p[0]]&&now-S.seen[p[0]]<45*864e5));
 for(const span of[150,300,500,900,3000]){const c=pool.filter(p=>Math.abs(p[3]-(R-100*(level-2)))<=span);if(c.length>=5)return c[Math.floor(Math.random()*c.length)]}
 return pool[Math.floor(Math.random()*pool.length)]}
function next(){const S=st(),level=forced||S.level;const p=pickPuzzle(level);if(!p)return;
 const s0=parseFEN(p[1]),mv=p[2].split(' '),setup=legal(s0).find(x=>uci(x)===mv[0]),start=make(s0,setup);
 C={p,level,start,me:start.turn,sol:mv.slice(1),line:[],sans:[],phase:'enter'};
 cb.flip=C.me==='b';cb.set(start,{last:{from:setup.from,to:setup.to}});
 $('#cLvl').textContent=level;$('#cInfo').textContent=`Puzzle rated ${p[3]} · ${level} moves for ${C.me==='w'?'White':'Black'}`;
 $('#cTitle').textContent=`${C.me==='w'?'White':'Black'} to move: calculate ${level} moves`;
 $('#cTask').textContent=`Enter ${C.sol.length} moves: your move, the reply you expect, your next move… ending with your ${level}${['','st','nd','rd'][level]||'th'} move. The last move played was ${san(s0,setup)}.`;
 $('#cRes').innerHTML='';CA.say($('#cMsg'),'');chips();
 CA.samSay('cSam',CA.pick(['Don\'t move anything. Picture each position in your head before writing the next move.','Start with forcing moves: checks, captures, threats. Then ask what your opponent\'s best reply is.','Take your time. Calculation is about accuracy, not speed.']),'think')}
function chips(){const n=C.sol.length;
 if(C.marks){$('#cChips').innerHTML=C.sans.map((t,i)=>`<span class="mchip ${C.marks[i]==='ok'?'ok':C.marks[i]==='alt'?'alt':C.marks[i]==='bad'?'bad':''}">${i%2===0?`${Math.floor(i/2)+1}.`:''} ${esc(t)}</span>`).join('');$('#cCheck').disabled=true;$('#cUndo').disabled=true;return}
 $('#cChips').innerHTML=C.sans.map((t,i)=>`<span class="mchip ${i%2?'opp':''}" data-i="${i}">${i%2===0?`${Math.floor(i/2)+1}.`:''} ${esc(t)}</span>`).join('')+(C.line.length<n?`<span class="mchip" style="opacity:.5">${C.line.length%2===0?'your move':'their reply'} (${C.line.length+1}/${n})</span>`:'');
 $('#cCheck').disabled=C.phase!=='enter'||C.line.length!==n;$('#cUndo').disabled=C.phase!=='enter'||!C.line.length}
function addMove(m){if(!C||C.phase!=='enter'||C.line.length>=C.sol.length)return;const s=imagined(),ms=legal(s);C.sans.push(san(s,m,ms));C.line.push(uci(m));cb.set(C.start,{last:null});chips();CA.say($('#cMsg'),'');if(C.line.length===C.sol.length)CA.say($('#cMsg'),'Line complete. Press Check my line.','good')}
function parseSan(s,t){const ms=legal(s),c=x=>x.replace(/[+#!?]/g,'').replace(/^0-0-0$/,'O-O-O').replace(/^0-0$/,'O-O').replace('=','');
 return ms.find(m=>c(san(s,m,ms))===c(t))||ms.find(m=>uci(m)===t.toLowerCase())}
function typed(){const t=$('#cInp').value.trim();if(!t||!C||C.phase!=='enter')return;const toks=t.split(/[\s,]+/).filter(x=>x&&!/^\d+\.+$/.test(x));
 for(const tk of toks){if(C.line.length>=C.sol.length)break;const m=parseSan(imagined(),tk.replace(/^\d+\.+/,''));if(!m){CA.say($('#cMsg'),`"${tk}" is not a legal move in the position you are imagining.`,'bad');return}addMove(m)}
 $('#cInp').value=''}
$('#cInp').addEventListener('keydown',e=>{if(e.key==='Enter')typed()});$('#cAdd').onclick=typed;
$('#cUndo').onclick=()=>{if(!C||C.phase!=='enter')return;C.line.pop();C.sans.pop();chips();CA.say($('#cMsg'),'')};
$('#cNext').onclick=next;
const lossFor=(me,bv,av)=>{const w=v=>me==='w'?winPct(v):100-winPct(v);return w(bv)-w(av)};
async function evalPos(s){const t=terminalWhite(s);if(t!=null)return{ev:t,res:null};const r=await SF.analyse(toFEN(s),{depth:13,multipv:2});return{ev:lineToWhite(r.lines[0],s.turn),res:r}}
$('#cCheck').onclick=async()=>{if(!C||C.phase!=='enter'||C.line.length!==C.sol.length)return;C.phase='check';chips();
 CA.say($('#cMsg'),'Stockfish is checking your line…');CA.samSay('cSam','Let me check every step of that…','think');
 const marks=[],notes=[];let s=C.start,onMain=true,stopped=false;
 for(let i=0;i<C.line.length;i++){
  const u=C.line[i],mover=s.turn,ms=legal(s),m=ms.find(x=>uci(x)===u),userSide=i%2===0;
  if(stopped){marks.push('skip');s=make(s,m);continue}
  const exp=onMain?C.sol[i]:null;
  if(u===exp){marks.push('ok');s=make(s,m);continue}
  const before=await evalPos(s),n=make(s,m),after=await evalPos(n),loss=lossFor(mover,before.ev,after.ev);
  const bm=before.res&&ms.find(x=>uci(x)===before.res.best),bestSan=bm?san(s,bm,ms):null;
  if(userSide){
   if(loss<3){marks.push('alt');notes.push(`Move ${i+1}: ${C.sans[i]} is not the main line, but Stockfish rates it just as well. From here your line is compared with Stockfish's best replies.`)}
   else{marks.push('bad');stopped=true;notes.push(`Move ${i+1}: ${C.sans[i]} is where the line goes wrong. ${bestSan?`${bestSan} was the strongest move here.`:''}${after.res&&after.res.best?` After ${C.sans[i]}, the reply ${san(n,legal(n).find(x=>uci(x)===after.res.best))} spoils it.`:''}`)}}
  else{
   if(loss<3){marks.push('alt');notes.push(`Move ${i+1}: you expected ${C.sans[i]}. ${bestSan&&bestSan!==C.sans[i]?`Stockfish prefers ${bestSan}, but your reply is also reasonable.`:'That is a reasonable reply.'}`)}
   else{marks.push('bad');stopped=true;notes.push(`Move ${i+1}: you expected ${C.sans[i]}, but that would be a mistake by your opponent. A good opponent plays ${bestSan||'something stronger'}${bestSan?' instead':''}. Always calculate the opponent's best reply, not the one you hope for.`)}}
  onMain=false;s=n}
 const good=marks.filter(x=>x==='ok'||x==='alt').length,score=good/marks.length,perfect=score===1;
 $('#cChips').innerHTML=C.sans.map((t,i)=>`<span class="mchip ${marks[i]==='ok'?'ok':marks[i]==='alt'?'alt':marks[i]==='bad'?'bad':''}">${i%2===0?`${Math.floor(i/2)+1}.`:''} ${esc(t)}</span>`).join('');
 // the main line and Stockfish's alternatives from the start position
 const solSans=[];{let x=C.start;for(const u of C.sol){const ms=legal(x),m=ms.find(y=>uci(y)===u);solSans.push(san(x,m,ms));x=make(x,m)}}
 const root=await SF.analyse(toFEN(C.start),{depth:14,multipv:3});
 const pvSan=l=>{let x=C.start,o=[];for(const u of l.pv.slice(0,C.sol.length)){const ms=legal(x),m=ms.find(y=>uci(y)===u);if(!m)break;o.push(san(x,m,ms));x=make(x,m)}return o};
 const vars=[{name:'Solution',sans:solSans,ucis:C.sol,ev:null}].concat(root.lines.slice(0,3).map((l,k)=>({name:k?`Stockfish alternative ${k}`:'Stockfish main line',sans:pvSan(l),ucis:l.pv.slice(0,C.sol.length),ev:lineToWhite(l,C.start.turn)}))).filter((v,k,arr)=>k===0||v.sans.join()!==arr[0].sans.join());
 const themes=(C.p[4]||'').split(' ').filter(t=>CA.THEMES[t]).map(t=>CA.THEMES[t]);
 $('#cRes').innerHTML=`<div class="qbox"><h3>${perfect?'Perfect calculation!':`${Math.round(score*100)}% of your line holds up`}</h3>${notes.length?notes.map(n=>`<p>${esc(n)}</p>`).join(''):'<p>Every move matched the best line.</p>'}
  ${themes.length?`<p class="hint-t">Idea: ${esc(themes[0][0])}. ${esc(themes[0][1])}</p>`:''}</div>
  <div class="varlist">${vars.map((v,k)=>`<div class="var"><b>${esc(v.name)}${v.ev!=null?` (${fmtEval(v.ev)})`:''}</b>${esc(v.sans.map((t,i)=>(i%2===0?`${Math.floor(i/2)+1}. `:'')+t).join(' '))}<br><button class="btn sm" data-play="${k}">Play it on the board</button></div>`).join('')}</div>`;
 C.vars=vars;C.marks=marks;C.phase='result';chips();
 const S=st();S.seen[C.p[0]]=Date.now();S.hist.push({t:Date.now(),lvl:C.level,score,ok:perfect,id:C.p[0]});S.hist=S.hist.slice(-1500);
 let msg;
 if(perfect){S.streak=(S.streak||0)+1;S.fails=0;if(!forced&&S.streak>=3&&S.level<5){S.level++;S.streak=0;msg=`Three perfect lines in a row! Moving you up to ${S.level} moves deep.`}}
 else{S.streak=0;if(score<.5){S.fails=(S.fails||0)+1;if(!forced&&S.fails>=2&&S.level>2){S.level--;S.fails=0;msg=`Let's step back to ${S.level} moves and build up again.`}}}
 CA.save();CA.bump('calc');kpi();
 CA.samSay('cSam',msg||(perfect?CA.pick(['Brilliant calculation! You saw it all.','Spot on, every step was right.']):score>=.5?'Good effort. Look at where it went wrong, then play the solution on the board.':'Tricky one! Play through the solution and look for the forcing moves you missed.'),perfect?'excited':score>=.5?'happy':'think',true);
 CA.say($('#cMsg'),'');if(perfect)CA.burst($('#cboard').parentNode)};
$('#cRes').addEventListener('click',async e=>{const b=e.target.closest('[data-play]');if(!b||!C)return;const v=C.vars[+b.dataset.play];let s=C.start;cb.set(s,{});
 for(const u of v.ucis){await CA.sleep(CA.RM?150:750);const m=legal(s).find(x=>uci(x)===u);if(!m)break;s=make(s,m);cb.set(s,{last:{from:m.from,to:m.to},anim:m})}
 await CA.sleep(1500);if(C&&C.phase==='result')cb.set(C.start,{})});
function kpi(){const S=st(),h=S.hist,lv=[2,3,4,5].map(l=>{const x=h.filter(y=>y.lvl===l).slice(-20);return x.length?Math.round(CA.mean(x.map(y=>y.score))*100):null});
 const last=h.slice(-20);$('#cAcc').textContent=last.length?`· ${Math.round(CA.mean(last.map(x=>x.score))*100)}% recent accuracy`:'';$('#cLvl').textContent=forced||S.level;
 $('#cKpi').innerHTML=lv.map((v,i)=>`<div><b>${v==null?'–':v+'%'}</b><span>${i+2}-move accuracy</span></div>`).join('')+`<div><b>${h.length}</b><span>exercises done</span></div>`;levelUI()}
})();
