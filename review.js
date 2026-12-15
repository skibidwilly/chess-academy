// Move ratings (Brilliant to Blunder), accuracy and game-review helpers, built on Stockfish evaluations.

// Win chance (0-100) for White from a White-point-of-view score in centipawns.
const winPct=cp=>50+50*(2/(1+Math.exp(-0.00368208*cp))-1);
const MATE=10000;

// Convert one Stockfish line (side-to-move view) into a White-point-of-view score in centipawns.
function lineToWhite(line,turn){
 if(!line)return 0;
 let v=line.mate!=null?(line.mate>0?MATE-line.mate*10:line.mate<0?-MATE-line.mate*10:-MATE):line.cp;
 return turn==='w'?v:-v}

// Score of a finished position from White's view (checkmate or draw), or null if the game goes on.
function terminalWhite(s){const st=status(s);if(!st)return null;if(st==='mate')return s.turn==='w'?-MATE:MATE;return 0}

function fmtEval(v){
 if(Math.abs(v)>=MATE-500){const n=Math.max(1,Math.round((MATE-Math.abs(v))/10));return(v>0?'M':'-M')+n}
 const x=v/100;return(x>0?'+':'')+x.toFixed(1)}

// Cheapest piece of colour `by` attacking square sq (in pawns x100), or Infinity.
function minAttacker(b,sq,by){
 const r=sq>>3,f=sq&7,w=by==='w',up=s=>w?s.toUpperCase():s;let best=Infinity;
 const pr=w?r+1:r-1;for(const df of[-1,1])if(on(pr,f+df)&&b[pr*8+f+df]===up('p'))return 100;
 for(const[dr,df]of KN)if(on(r+dr,f+df)&&b[(r+dr)*8+f+df]===up('n'))best=Math.min(best,320);
 for(const[dirs,a]of[[BD,'b'],[RD,'r']])for(const[dr,df]of dirs){let rr=r+dr,ff=f+df;
  while(on(rr,ff)){const p=b[rr*8+ff];if(p){if(p===up(a))best=Math.min(best,a==='b'?330:500);else if(p===up('q'))best=Math.min(best,900);break}rr+=dr;ff+=df}}
 for(const[dr,df]of KG)if(on(r+dr,f+df)&&b[(r+dr)*8+f+df]===up('k'))best=Math.min(best,20000);
 return best}

// A move that leaves at least a minor piece's worth of material hanging on purpose.
function isSacrifice(prev,m){
 const n=make(prev,m),me=prev.turn,opp=me==='w'?'b':'w',t=(m.promo||m.piece).toLowerCase();
 const val=VAL[t],got=m.cap?VAL[m.cap.toLowerCase()]:0;
 if(t==='p'||t==='k'||val-got<200)return false;
 const att=minAttacker(n.b,m.to,opp);if(att===Infinity)return false;
 return att<val||!attacked(n.b,m.to,me)}

const CLASSES={
 brilliant:{label:'Brilliant',col:'#26c2a3'},
 great:{label:'Great move',col:'#749bbf'},
 best:{label:'Best move',col:'#81b64c'},
 excellent:{label:'Excellent',col:'#96bc4b'},
 good:{label:'Good',col:'#96af8b'},
 book:{label:'Book move',col:'#a88865'},
 inaccuracy:{label:'Inaccuracy',col:'#f7c045'},
 mistake:{label:'Mistake',col:'#e58f2a'},
 miss:{label:'Miss',col:'#ee6b55'},
 blunder:{label:'Blunder',col:'#ca3431'}};
const CLASS_ORDER=['brilliant','great','best','excellent','good','book','inaccuracy','mistake','miss','blunder'];

// Round rating icon: a coloured disc with a white symbol, in the style of chess.com's game-review icons.
function rateIcon(cls){
 const c=CLASSES[cls];if(!c)return'';
 const txt=t=>`<text x="12" y="16.4" text-anchor="middle" font-family="DM Sans,Segoe UI,Arial,sans-serif" font-weight="800" font-size="${t.length>1?11.5:13.5}" letter-spacing="${t.length>1?-.6:0}" fill="#fff">${t}</text>`;
 const g={
  brilliant:txt('!!'),great:txt('!'),inaccuracy:txt('?!'),mistake:txt('?'),blunder:txt('??'),
  best:'<path d="M12 5.3l1.95 4.2 4.6.55-3.4 3.15.9 4.55L12 15.5l-4.05 2.25.9-4.55-3.4-3.15 4.6-.55z" fill="#fff"/>',
  excellent:'<path d="M7 11.2h2.4v6.6H7z" fill="#fff"/><path d="M10.4 17.8h5.2c.75 0 1.35-.5 1.55-1.2l1.05-4c.28-1-.45-1.9-1.45-1.9h-3.1l.45-2.4c.12-.85-.4-1.6-1.2-1.75l-.35-.06-2.15 4z" fill="#fff"/>',
  good:'<path d="M7.4 12.4l3.1 3.1 6.1-6.5" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
  book:`<path d="M5.8 7.6c2-.75 4.1-.55 6.2.85 2.1-1.4 4.2-1.6 6.2-.85v9.2c-2-.75-4.1-.55-6.2.85-2.1-1.4-4.2-1.6-6.2-.85z" fill="#fff"/><path d="M12 8.5v9" stroke="${c.col}" stroke-width="1.3"/>`,
  miss:'<path d="M8.2 8.2l7.6 7.6M15.8 8.2l-7.6 7.6" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>'}[cls];
 return`<svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11.4" fill="${c.col}"/><path d="M1.2 13.5a10.8 10.8 0 0 0 21.6 0" fill="rgba(0,0,0,.12)"/>${g}</svg>`}

// "Miss": the opponent just made a mistake or blunder and this move failed to punish it.
function markMisses(cls){for(let i=1;i<cls.length;i++)if(['mistake','blunder'].includes(cls[i-1])&&['inaccuracy','mistake'].includes(cls[i]))cls[i]='miss';return cls}

// Is the game so far (list of SAN without +/#) still inside one of the known opening lines?
function isBook(sans){
 if(sans.length>14)return false;
 return OPENINGS.some(o=>!o.trap&&sans.every((t,k)=>o.moves[k]&&o.moves[k][0]===t))}

/* Rate one move.
   prev: position before; m: move played; before: {eval (White view), best (uci), second (White-view eval or null)};
   after: White-view eval of the position after the move; sansSoFar: SAN list up to and including this move. */
function classify(prev,m,before,after,sansSoFar){
 const me=prev.turn,mine=v=>me==='w'?winPct(v):100-winPct(v);
 const wpB=mine(before.eval),wpA=mine(after),loss=Math.max(0,wpB-wpA);
 const acc=Math.max(0,Math.min(100,103.1668*Math.exp(-0.04354*loss)-3.1669));
 let cls;
 if(isBook(sansSoFar))cls='book';
 else if(uci(m)===before.best||loss<0.6){
  cls='best';
  const gap=before.second==null?0:mine(before.eval)-mine(before.second);
  if(uci(m)===before.best&&gap>=12&&wpA>=35)cls='great';
  if(isSacrifice(prev,m)&&wpA>=50&&wpB<97)cls='brilliant'}
 else if(loss<=2)cls='excellent';
 else if(loss<=5)cls='good';
 else if(loss<=10)cls='inaccuracy';
 else if(loss<=20)cls='mistake';
 else cls='blunder';
 return{cls,loss,acc}}

// Average accuracy (0-100) for a list of per-move accuracies.
const accuracyOf=list=>list.length?list.reduce((a,b)=>a+b,0)/list.length:null;

/* ---------- 1.3: why a move went wrong ----------
   Stockfish gives facts: the evaluation before and after, the best move and the best reply.
   The category below is an inference from those facts plus simple board checks (what is attacked,
   what was hanging, what was threatened). It is a likely explanation, not a certainty. */
const MISTAKE_CATS={
 hanging:{label:'Hanging piece',concept:'A piece that is attacked and not defended enough can simply be taken. Before every move, check that everything you leave behind is still protected.'},
 missedThreat:{label:'Missed opponent threat',concept:'Your opponent already had a threat. Every move should start with the question: what does my opponent want to do next?'},
 missedTactic:{label:'Missed tactic',concept:'There was a forcing move (a check, capture or threat) that won material or mated. Always look at forcing moves first.'},
 calculation:{label:'Calculation error',concept:'You chose a forcing line, but it does not work. Calculate to the end of the sequence and check your opponent\'s best reply, not just the expected one.'},
 defensive:{label:'Defensive mistake',concept:'In a worse position, the defence must be precise. Look for the move that limits your opponent\'s best plan, even if it is passive.'},
 positional:{label:'Positional mistake',concept:'Nothing tactical went wrong, but your position got worse: a weaker pawn structure, a passive piece, or giving up an important square or file.'},
 opening:{label:'Opening inaccuracy',concept:'In the opening, develop pieces, fight for the centre and castle. Moving the same piece twice or early pawn grabs usually cost time.'},
 endgame:{label:'Endgame mistake',concept:'In the endgame, king activity, passed pawns and precise technique decide. Small inaccuracies here often change the result.'}};
const pieceVal=p=>p?({p:100,n:320,b:330,r:500,q:900,k:20000})[p.toLowerCase()]:0;
const materialOf=(b,c)=>b.reduce((t,p)=>t+(p&&colorOf(p)===c&&p.toLowerCase()!=='k'?pieceVal(p):0),0);
// The opponent's best immediate gain if it were their move: mate in one, or a capture that wins material.
function threatsFor(s){const opp=s.turn==='w'?'b':'w',ns=Object.assign({},s,{turn:opp,ep:-1}),ms=legal(ns);
 for(const m of ms){const n=make(ns,m);if(inCheck(n,n.turn)&&!legal(n).length)return{m,mate:true,gain:20000}}
 let best=null;for(const m of ms){if(!m.cap)continue;const v=pieceVal(m.cap),defended=attacked(make(ns,m).b,m.to,s.turn);const gain=defended?v-pieceVal(m.piece):v;if(gain>=200&&(!best||gain>best.gain))best={m,gain}}
 return best}
/* prev: position before; m: move played; cls: rating; info: {best (uci), beforeRes (Stockfish result before), afterRes (after), evalBefore, evalAfter (White view)} */
function diagnose(prev,m,cls,info){
 if(!['inaccuracy','mistake','blunder','miss'].includes(cls))return null;
 const me=prev.turn,n=make(prev,m),ms=legal(prev);
 const bm=info.best?ms.find(x=>uci(x)===info.best):null;
 let reply=null;if(info.afterRes&&info.afterRes.best){const lm=legal(n);const x=lm.find(y=>uci(y)===info.afterRes.best);if(x)reply={m:x,san:san(n,x,lm)}}
 const facts={best:bm?san(prev,bm,ms):null,reply:reply&&reply.san,before:info.evalBefore,after:info.evalAfter};
 const mineB=me==='w'?info.evalBefore:-info.evalBefore,mineA=me==='w'?info.evalAfter:-info.evalAfter;
 const mateAgainst=info.afterRes&&info.afterRes.lines[0]&&info.afterRes.lines[0].mate>0;
 const threat=threatsFor(prev);
 let cat,why;
 // 1. hanging piece: the engine's reply simply captures something of yours that was left unprotected
 const wasTrade=m.cap&&reply&&reply.m.cap&&pieceVal(m.cap)>=pieceVal(reply.m.cap)-50;// you captured first: their recapture is just a trade
 if(reply&&reply.m.cap&&pieceVal(reply.m.cap)>=300&&!wasTrade){const sq=reply.m.to,defended=attacked(make(n,reply.m).b,sq,me);
  if(!defended||pieceVal(reply.m.piece)<pieceVal(reply.m.cap)){cat='hanging';why=`After ${facts.reply}, your ${NAMEOF(reply.m.cap)} on ${sqName(sq)} is lost${sq===m.to?' (the piece you just moved)':''}.`}}
 // 2. the threat was already there before your move
 if(!cat&&threat&&(mateAgainst||(reply&&reply.m.to===threat.m.to))){cat='missedThreat';why=threat.mate?'Your opponent was threatening checkmate.':`Your opponent was already threatening to take your ${NAMEOF(threat.m.cap)} on ${sqName(threat.m.to)}.`}
 if(!cat&&mateAgainst){cat='missedThreat';why=`This allows a forced checkmate in ${info.afterRes.lines[0].mate}.`}
 // 3. there was a forcing win and you missed it
 const bestForcing=bm&&(bm.cap||inCheck(make(prev,bm),make(prev,bm).turn));
 const beforeMate=info.beforeRes&&info.beforeRes.lines[0]&&info.beforeRes.lines[0].mate>0;
 if(!cat&&bm&&(beforeMate||(bestForcing&&mineB-mineA>=150))){cat='missedTactic';why=beforeMate?`There was a forced checkmate starting with ${facts.best}.`:`${facts.best} was a forcing move that ${bm.cap?`wins the ${NAMEOF(bm.cap)} on ${sqName(bm.to)}`:'puts real pressure on the king'}.`}
 // 4. your own forcing move did not work
 if(!cat&&(m.cap||inCheck(n,n.turn))&&mineB-mineA>=100){cat='calculation';why=`Your ${m.cap?'capture':'check'} looks forcing, but ${facts.reply?`${facts.reply} refutes it`:'the follow-up does not work'}.`}
 // 5. defending a worse position
 if(!cat&&(mineB<=-150||inCheck(prev,me))){cat='defensive';why='You were under pressure, and this move made it worse.'}
 if(!cat){const ph=phaseOfPos(prev);cat=ph==='opening'?'opening':ph==='endgame'?'endgame':'positional';
  why=cat==='opening'?'It costs time or weakens your position in the opening.':cat==='endgame'?'In the endgame this lets your opponent improve their position.':'No piece is lost, but your position gets worse.'}
 let because='';
 if(bm){const nb=make(prev,bm);because=inCheck(nb,nb.turn)?`${facts.best} gives check and keeps the initiative.`:bm.cap?`${facts.best} wins material on ${sqName(bm.to)}.`:bm.castle?`${facts.best} gets your king safe.`
  :threat&&bm.from===threat.m.to?`${facts.best} moves the attacked ${NAMEOF(prev.b[bm.from])} to safety.`:threat&&attacked(nb.b,threat.m.to,me)?`${facts.best} defends against the threat on ${sqName(threat.m.to)}.`
  :`${facts.best} keeps your position healthier. Stockfish rates it ${fmtEval(me==='w'?info.evalBefore:-info.evalBefore)} for you.`}
 return{cat,label:MISTAKE_CATS[cat].label,why,concept:MISTAKE_CATS[cat].concept,because,facts}}
const NAMEOF=p=>({p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'})[String(p).toLowerCase()]||'piece';
function phaseOfPos(s){let m=0;for(const p of s.b)if(p&&!'pPkK'.includes(p))m+=({n:3,b:3,r:5,q:9})[p.toLowerCase()];return s.full<=12?'opening':m<=26?'endgame':'middlegame'}
