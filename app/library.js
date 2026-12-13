// Master games library: search, replay with notes, key moments, Ask Sam, guess-the-move, PGN import/export.
(function(){
const CA=window.CA,$=CA.$,esc=CA.esc;
const lib=()=>CA.ensure('lib',[]);// imported games
const gtm=()=>CA.ensure('gtm',{hist:[]});
function prep(g){if(g.ucis)return g;let s=parseFEN(START);const ucis=[];for(const t of g.moves.split(' ')){const ms=legal(s),m=ms.find(x=>san(s,x,ms).replace(/[+#]/,'')===t.replace(/[+#]/,''));if(!m)break;ucis.push(uci(m));s=make(s,m)}g.ucis=ucis;return g}
const allGames=()=>MASTER_GAMES.map(g=>Object.assign({src:'master'},g)).concat(lib().map(g=>Object.assign({src:'import'},g)));
let R=null;
CA.addView({id:'library',group:'learn',label:'Master games',after:'openings',
 icon:'<path d="M4 4h4v16H4zM10 4h4v16h-4z"/><path d="M16 5l3.5-1 2.5 15.5-3.5 1z"/>',
 html:`<div id="lbPick"><div class="vhead"><div><h1>Master games</h1><p>Famous games from 1750 to 1999, replayed move by move with notes on the key moments. Guess the master's moves, or ask Sam about any position. You can import your own PGN collections too.</p></div></div>
   <div class="libsearch"><input id="lbQ" type="search" placeholder="Search players, events, years, openings…" aria-label="Search games"><button class="btn" id="lbImport">Import PGN file</button></div>
   <p id="lbMsg" class="msg" aria-live="polite"></p><div class="glist2" id="lbList"></div>
   <p class="hint-t" style="margin-top:14px">The moves of historical games are public records. Notes are written for Chess Academy. Imported games stay on your computer.</p></div>
  <div id="lbPlay" hidden>
   <button class="back" id="lbBack"><span aria-hidden="true">←</span> All games</button>
   <div class="duo game">
    <div><div class="bwrap"><div id="lbboard" class="board" aria-label="Game replay board"></div></div>
     <div class="anav"><button class="btn" id="lbFirst" aria-label="First move">⏮</button><button class="btn" id="lbPrev" aria-label="Previous move">◀</button><span id="lbPly"></span><button class="btn" id="lbNext" aria-label="Next move">▶</button><button class="btn" id="lbLast" aria-label="Last move">⏭</button><button class="btn" id="lbFlip">Flip</button></div></div>
    <aside class="panel">
     <p class="label" id="lbMeta"></p><h2 id="lbTitle"></h2>
     <div class="annot" id="lbNote" hidden></div>
     ${CA.samBox('lbSam')}
     <div class="row"><button class="btn" id="lbAsk">Ask Sam about this position</button><button class="btn" id="lbGuess">Guess the move</button><button class="btn" id="lbKey">Next key moment</button><button class="btn" id="lbPgn">Save PGN</button></div>
     <div id="lbGuessBox" hidden class="qbox"><b id="lbGTitle">Guess the move</b><p id="lbGInfo" class="hint-t"></p><p id="lbGMsg" class="msg"></p></div>
     <ol class="moves amoves" id="lbMoves"></ol>
    </aside>
   </div>
  </div>`,
 render(){if(!R)list()}});
function list(){R=null;$('#lbPick').hidden=false;$('#lbPlay').hidden=true;const q=$('#lbQ').value.trim().toLowerCase();
 const gs=allGames().filter(g=>!q||`${g.white} ${g.black} ${g.event} ${g.year} ${g.opening||''} ${g.tags||''}`.toLowerCase().includes(q));
 $('#lbList').innerHTML=gs.slice(0,300).map((g,i)=>`<button class="grow2" data-g="${g.src}:${g.id}"><span><b>${esc(g.white)} – ${esc(g.black)}</b><small>${esc(g.event||'')}${g.year?', '+esc(g.year):''} · ${esc(g.opening||'')} · ${esc(g.result||'*')}${g.src==='import'?' · imported':''}</small></span><span class="go-l">Replay →</span></button>`).join('')||'<p class="empty">No games match that search.</p>';
 if(gs.length>300)$('#lbList').insertAdjacentHTML('beforeend',`<p class="hint-t">Showing 300 of ${gs.length} games. Search to narrow it down.</p>`)}
$('#lbQ').addEventListener('input',list);
$('#lbList').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(!b)return;const[src,id]=b.dataset.g.split(':');const g=allGames().find(x=>x.src===src&&String(x.id)===id);if(g)open(prep(g))});
$('#lbBack').onclick=list;
$('#lbImport').onclick=async()=>{const f=window.caFiles?await window.caFiles.open('pgn'):await CA.pickFile('.pgn,.txt');if(!f)return;if(f.error)return CA.say($('#lbMsg'),f.error,'bad');
 const chunks=f.text.replace(/\r/g,'').split(/\n(?=\[Event )/).filter(x=>x.trim());let ok=0,bad=0;const L=lib();
 for(const c of chunks){const r=CA.parsePGN(c);if(r.error){bad++;continue}const tag=k=>(c.match(new RegExp('\\['+k+' "([^"]*)"\\]'))||[])[1]||'';
  L.push({id:'i'+Date.now().toString(36)+ok,white:r.white,black:r.black,event:tag('Event'),year:(tag('Date').match(/\d{4}/)||[''])[0],result:tag('Result')||r.result,opening:tag('Opening')||tag('ECO'),ucis:r.ucis,notes:{}});ok++;if(L.length>5000)break}
 CA.save();list();CA.say($('#lbMsg'),`Imported ${ok} game${ok===1?'':'s'} from ${f.name}.${bad?` ${bad} could not be read.`:''}`,ok?'good':'bad')};
const lb=CA.Board($('#lbboard'),{moves:s=>R&&R.guess&&!R.busy&&s.turn===R.guessSide&&R.ply<R.ucis.length?legal(s):[],onMove:m=>guessMove(m)});
function open(g){$('#lbPick').hidden=true;$('#lbPlay').hidden=false;const pos=[parseFEN(START)],moves=[],sans=[];
 for(const u of g.ucis){const s=pos[pos.length-1],ms=legal(s),m=ms.find(x=>uci(x)===u);if(!m)break;sans.push(san(s,m,ms));moves.push(m);pos.push(make(s,m))}
 R={g,pos,moves,sans,ucis:g.ucis,ply:0,guess:false,flip:g.result==='0-1'};lb.flip=R.flip;
 $('#lbTitle').textContent=`${g.white} – ${g.black}`;$('#lbMeta').textContent=`${g.event||''}${g.year?', '+g.year:''} · ${g.opening||''} · ${g.result||''}`;
 $('#lbGuessBox').hidden=true;$('#lbGuess').textContent='Guess the move';
 CA.samSay('lbSam',g.src==='master'?`${g.white} against ${g.black}, ${g.year}. Step through it with the arrows. The yellow-underlined moves are the key moments.`:'Your imported game. Step through it, or ask me about any position.','happy');go(0)}
function go(k){if(!R)return;k=Math.max(0,Math.min(R.pos.length-1,k));const prev=R.ply;R.ply=k;const m=R.moves[k-1];
 lb.set(R.pos[k],{last:m?{from:m.from,to:m.to}:null,anim:m&&k===prev+1?m:null});
 $('#lbPly').textContent=k===0?'Start position':`${Math.ceil(k/2)}${k%2?'.':'…'} ${R.sans[k-1]}`;
 const note=R.g.notes&&R.g.notes[k];$('#lbNote').hidden=!note;if(note)$('#lbNote').textContent=note;
 const rows=[];for(let i=0;i<R.sans.length;i+=2)rows.push(`<li><span>${i/2+1}.</span>${[i,i+1].map(j=>j<R.sans.length?`<button class="mv${R.ply===j+1?' on':''}${R.g.notes&&R.g.notes[j+1]?' key':''}" data-p="${j+1}">${R.sans[j]}</button>`:'<b></b>').join('')}</li>`);
 $('#lbMoves').innerHTML=rows.join('');const on=$('#lbMoves .on');if(on)on.scrollIntoView({block:'nearest'})}
$('#lbMoves').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b&&!(R&&R.guess))go(+b.dataset.p)});
$('#lbFirst').onclick=()=>!R.guess&&go(0);$('#lbPrev').onclick=()=>!R.guess&&go(R.ply-1);$('#lbNext').onclick=()=>!R.guess&&go(R.ply+1);$('#lbLast').onclick=()=>!R.guess&&go(R.pos.length-1);
$('#lbFlip').onclick=()=>{lb.flip=!lb.flip;go(R.ply)};
$('#lbKey').onclick=()=>{if(!R||R.guess)return;const ks=Object.keys(R.g.notes||{}).map(Number).sort((a,b)=>a-b);const n=ks.find(x=>x>R.ply);go(n!=null?n:ks[0]||0)};
$('#lbPgn').onclick=()=>{if(R)CA.exportPGN(CA.gamePGN({white:R.g.white,black:R.g.black,event:R.g.event,result:R.g.result,ucis:R.ucis,pgnDate:R.g.year?R.g.year+'.??.??':undefined}),`${R.g.white}-${R.g.black}.pgn`.replace(/[^\w.-]+/g,'_'))};
addEventListener('keydown',e=>{if($('#v-library').hidden||!R||R.guess||/input|textarea|select/i.test(e.target.tagName))return;if(e.key==='ArrowLeft')go(R.ply-1);if(e.key==='ArrowRight')go(R.ply+1)});
$('#lbAsk').onclick=async()=>{if(!R)return;const s=R.pos[R.ply];if(status(s))return CA.samSay('lbSam','The game is over in this position.','neutral',true);
 CA.samSay('lbSam','Let me look…','think');const r=await SF.analyse(toFEN(s),{depth:15,multipv:2});const ms=legal(s),bm=ms.find(x=>uci(x)===r.best),ev=lineToWhite(r.lines[0],s.turn);
 const side=s.turn==='w'?'White':'Black',who=Math.abs(ev)<40?'The position is about equal':`${ev>0?'White':'Black'} is ${Math.abs(ev)>300?'clearly':'a little'} better (${fmtEval(ev)})`;
 const nb=bm&&make(s,bm),why=!bm?'':bm.cap?'It wins material.':inCheck(nb,nb.turn)?'It is a forcing check.':bm.castle?'It brings the king to safety.':'It improves the position without forcing anything.';
 const played=R.moves[R.ply],playedSan=played?R.sans[R.ply]:null;
 CA.samSay('lbSam',`${who}, according to Stockfish. ${side}'s best move here is ${bm?san(s,bm,ms):'–'}. ${why}${playedSan?` In the game, ${playedSan} was played${bm&&uci(played)===r.best?', the same move':''}.`:''} The engine shows the best move; the notes explain the master's idea.`,'neutral',true)};
/* guess the move */
$('#lbGuess').onclick=()=>{if(!R)return;R.guess=!R.guess;$('#lbGuessBox').hidden=!R.guess;$('#lbGuess').textContent=R.guess?'Stop guessing':'Guess the move';
 if(!R.guess){go(R.ply);return}
 R.guessSide=R.g.result==='0-1'?'b':'w';lb.flip=R.guessSide==='b';R.score=0;R.max=0;
 $('#lbGInfo').textContent=`You play ${R.guessSide==='w'?'White':'Black'} (${R.guessSide==='w'?R.g.white:R.g.black}). Guess each move: 2 points for the master's move, 1 if Stockfish rates yours just as well.`;
 go(R.ply);advance()};
function advance(){if(!R||!R.guess)return;if(R.ply>=R.ucis.length){finishGuess();return}
 if(R.pos[R.ply].turn!==R.guessSide){R.busy=true;setTimeout(()=>{if(!R||!R.guess)return;R.busy=false;go(R.ply+1);advance()},CA.RM?150:600);return}
 CA.say($('#lbGMsg'),`Your guess for move ${Math.ceil((R.ply+1)/2)}. Score: ${R.score} of ${R.max}.`)}
async function guessMove(m){const s=R.pos[R.ply],ms=legal(s),real=R.moves[R.ply],t=san(s,m,ms);R.busy=true;R.max+=2;let pts=0,msg;
 if(uci(m)===uci(real)){pts=2;msg=`${t}: exactly the master's move! +2`}
 else{const before=await CA.analyseWhite(s,1),n=make(s,m),term=terminalWhite(n),after=term!=null?term:lineToWhite((await SF.analyse(toFEN(n),{depth:12})).lines[0],n.turn);
  const w=v=>s.turn==='w'?winPct(v):100-winPct(v),loss=w(before.eval)-w(after);
  if(loss<4){pts=1;msg=`${t} is not what was played, but Stockfish rates it just as well. +1. The game continued ${R.sans[R.ply]}.`}else msg=`${t} would have been weaker (Stockfish ${fmtEval(before.eval)} → ${fmtEval(after)}). The game continued ${R.sans[R.ply]}.`}
 R.score+=pts;const H=gtm();H.hist.push({t:Date.now(),g:R.g.id,pts});H.hist=H.hist.slice(-3000);CA.save();
 CA.say($('#lbGMsg'),msg,pts===2?'good':pts?'':'bad');go(R.ply+1);R.busy=false;setTimeout(advance,CA.RM?100:700)}
function finishGuess(){const pct=R.max?Math.round(R.score/R.max*100):0;CA.say($('#lbGMsg'),`Game over! You scored ${R.score} of ${R.max} (${pct}%).`,'good');
 CA.samSay('lbSam',pct>=70?'Impressive! You think like a master.':pct>=40?'Nice work. Replay the key moments and see what you missed.':'Masters see things we don\'t, yet. Replay the key moments with the notes.',pct>=70?'excited':'happy',true);CA.bump('skill');R.guess=false;$('#lbGuess').textContent='Guess the move'}
})();
