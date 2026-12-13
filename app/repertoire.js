// Opening repertoire manager: your own White and Black opening trees, practice against different replies,
// per-line accuracy, and spaced repetition for the moves you forget. The 26 built-in courses stay as they were.
(function(){
const CA=window.CA,$=CA.$,esc=CA.esc;
const st=()=>{const r=CA.ensure('rep',{w:{},b:{},lines:{},hist:[]});['w','b'].forEach(c=>{if(!r[c]||typeof r[c]!=='object')r[c]={}});if(!r.lines)r.lines={};if(!Array.isArray(r.hist))r.hist=[];return r};
const key=s=>toFEN(s).split(' ').slice(0,4).join(' ');
const sansOf=ucis=>{let s=parseFEN(START);return ucis.map(u=>{const ms=legal(s),m=ms.find(x=>uci(x)===u);const t=san(s,m,ms);s=make(s,m);return t})};
const fmtLine=sans=>sans.map((t,i)=>(i%2===0?`${i/2+1}.`:'')+t).join(' ');

/* ---------- tabs injected into the existing Learn openings screen ---------- */
const view=$('#v-openings');
const tabs=document.createElement('div');tabs.className='ptabs';tabs.id='rtabs';
tabs.innerHTML='<button class="btn sm on" data-t="courses">Courses</button><button class="btn sm" data-t="build">My repertoire</button><button class="btn sm" data-t="practice">Practice <span class="cnt" id="rDue"></span></button><button class="btn sm" data-t="stats">Stats</button>';
view.insertBefore(tabs,view.firstChild);
const box=document.createElement('div');box.id='rep';box.hidden=true;
box.innerHTML=`<div class="vhead"><div><h1 id="rH">My repertoire</h1><p id="rP"></p></div>
  <div class="ptabs" id="rSide" style="margin:0"><button class="btn sm on" data-c="w">White</button><button class="btn sm" data-c="b">Black</button></div></div>
 <div id="rBuild"><div class="duo game">
  <div class="bwrap"><div id="rboard" class="board" aria-label="Repertoire board"></div></div>
  <aside class="panel">
   <p class="label">Line on the board</p><p class="movetext" id="rLine"></p>
   <p class="label">Your saved moves from here</p><div class="chips" id="rNext"></div>
   <div class="row"><button class="btn go" id="rSave">Save this line</button><button class="btn" id="rBack">Back one move</button><button class="btn" id="rReset">Start position</button></div>
   <p id="rMsg" class="msg" aria-live="polite"></p>
   <div class="row"><select id="rCourse" aria-label="Add a line from a course"></select><button class="btn" id="rImport">Add course line</button></div>
   <p class="label" style="margin-top:14px">Saved lines</p><div class="tree" id="rTree"></div>
  </aside></div></div>
 <div id="rPractice" hidden><div class="duo game">
  <div class="bwrap"><div id="rpboard" class="board" aria-label="Practice board"></div></div>
  <aside class="panel">
   <p class="label" id="rpInfo"></p><h2 id="rpTitle">Practice</h2>
   ${CA.samBox('rpSam')}
   <p class="movetext" id="rpLine"></p><p id="rpMsg" class="msg" aria-live="polite"></p>
   <div class="row"><button class="btn go" id="rpStart">Next line</button><button class="btn" id="rpHint">Hint</button><label class="tog"><input type="checkbox" id="rpDue" checked> Forgotten lines first</label><label class="tog"><input type="checkbox" id="rpTest"> Test me (10 lines, no hints)</label></div>
   <div class="kpi" id="rpKpi"></div>
  </aside></div></div>
 <div id="rStats" hidden><div class="panel"><h3>Accuracy per line</h3><p class="hint-t">How often you played the whole line without a mistake.</p><div class="scroll"><table class="prtable" id="rTable"></table></div></div></div>`;
view.appendChild(box);
let tab='courses',side='w';
tabs.addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b)setTab(b.dataset.t)});
$('#rSide').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;side=b.dataset.c;document.querySelectorAll('#rSide .btn').forEach(x=>x.classList.toggle('on',x===b));setTab(tab)});
function setTab(t){tab=t;document.querySelectorAll('#rtabs .btn').forEach(x=>x.classList.toggle('on',x.dataset.t===t));
 const courses=t==='courses';$('#opick').hidden=!courses;$('#oplay').hidden=true;box.hidden=courses;
 $('#rBuild').hidden=t!=='build';$('#rPractice').hidden=t!=='practice';$('#rStats').hidden=t!=='stats';
 $('#rH').textContent={build:'My repertoire',practice:'Practise your repertoire',stats:'Repertoire stats'}[t]||'';
 $('#rP').textContent={build:'Play moves for both sides on the board and save the line. Add your opponent\'s different replies to build a full tree. You can also start from any course.',practice:'Sam plays your opponent\'s replies from your tree. You play your moves from memory. Moves you forget come back sooner.',stats:''}[t]||'';
 dueUI();if(t==='build')bReset();if(t==='practice')pIdle();if(t==='stats')stats()}
CA.repOpen=t=>{setTab(t||'build')};
function dueUI(){$('#rDue').textContent=CA.srsDue('rep').length||''}

/* ---------- tree helpers ---------- */
function addLine(color,ucis){const T=st()[color];let s=parseFEN(START),added=0;
 for(const u of ucis){const k=key(s);T[k]=T[k]||[];if(!T[k].includes(u)){T[k].push(u);added++;if(s.turn===color)CA.srsAdd('rep:'+color+':'+k,'rep',k)}const m=legal(s).find(x=>uci(x)===u);if(!m)break;s=make(s,m)}
 CA.save();return added}
function allLines(color){const T=st()[color],out=[];
 (function dfs(s,path,depth){const ms=T[key(s)]||[];if(!ms.length||depth>40){if(path.length)out.push(path);return}for(const u of ms){const m=legal(s).find(x=>uci(x)===u);if(!m)continue;dfs(make(s,m),path.concat(u),depth+1)}})(parseFEN(START),[],0);return out}
function removeLine(color,ucis){// remove the last move of the line that no other saved line uses
 const T=st()[color],lines=allLines(color).filter(l=>l.join()!==ucis.join());let s=parseFEN(START);const steps=[];
 for(const u of ucis){steps.push([key(s),u]);s=make(s,legal(s).find(x=>uci(x)===u))}
 for(let i=steps.length-1;i>=0;i--){const[k,u]=steps[i],prefix=ucis.slice(0,i+1).join();if(lines.some(l=>l.join().startsWith(prefix)))break;T[k]=(T[k]||[]).filter(x=>x!==u);if(!T[k].length)delete T[k]}
 delete st().lines[color+':'+ucis.join(' ')];CA.save()}

/* ---------- builder ---------- */
let B={path:[],s:parseFEN(START)};
const rb=CA.Board($('#rboard'),{moves:s=>legal(s),onMove:m=>{B.path.push(uci(m));B.s=make(B.s,m);bDraw(m)}});
function bReset(){B={path:[],s:parseFEN(START)};bDraw()}
function bDraw(m){rb.flip=side==='b';rb.set(B.s,{last:m?{from:m.from,to:m.to}:null,anim:m});
 $('#rLine').textContent=B.path.length?fmtLine(sansOf(B.path)):'Start position. Play a move.';
 const T=st()[side],nx=T[key(B.s)]||[],ms=legal(B.s);
 $('#rNext').innerHTML=nx.length?nx.map(u=>{const m=ms.find(x=>uci(x)===u);return m?`<button class="mchip" data-u="${u}">${esc(san(B.s,m,ms))}</button>`:''}).join(''):'<span class="hint-t">Nothing saved from this position yet.</span>';
 tree();CA.say($('#rMsg'),'')}
$('#rNext').addEventListener('click',e=>{const b=e.target.closest('[data-u]');if(!b)return;const m=legal(B.s).find(x=>uci(x)===b.dataset.u);B.path.push(b.dataset.u);B.s=make(B.s,m);bDraw(m)});
$('#rBack').onclick=()=>{if(!B.path.length)return;B.path.pop();let s=parseFEN(START);for(const u of B.path)s=make(s,legal(s).find(x=>uci(x)===u));B.s=s;bDraw()};
$('#rReset').onclick=bReset;
$('#rSave').onclick=()=>{if(!B.path.length)return CA.say($('#rMsg'),'Play some moves first.','bad');
 const T=st()[side];let s=parseFEN(START),dup=null;for(const u of B.path){if(s.turn===side){const k=key(s),have=T[k]||[];if(have.length&&!have.includes(u)){const ms=legal(s);dup=san(s,ms.find(x=>uci(x)===have[0]),ms)}}s=make(s,legal(s).find(x=>uci(x)===u))}
 const n=addLine(side,B.path);bDraw();CA.say($('#rMsg'),n?`Saved.${dup?` Note: you now have two choices for ${side==='w'?'White':'Black'} where you previously played ${dup}.`:''}`:'That line is already in your repertoire.','good')};
function courseOpts(){$('#rCourse').innerHTML=OPENINGS.filter(o=>o.side===side&&!o.trap).map(o=>`<option value="${o.id}">${esc(o.name)}</option>`).join('')}
$('#rImport').onclick=()=>{const o=OPENINGS.find(x=>x.id===$('#rCourse').value);if(!o)return;let s=parseFEN(START);const ucis=[];for(const[t]of o.moves){const ms=legal(s),m=ms.find(x=>san(s,x,ms).replace(/[+#]/,'')===t);if(!m)break;ucis.push(uci(m));s=make(s,m)}
 const n=addLine(side,ucis);bDraw();CA.say($('#rMsg'),n?`Added the ${o.name} main line.`:`The ${o.name} line is already saved.`,'good')};
function tree(){courseOpts();const lines=allLines(side),L=st().lines;
 $('#rTree').innerHTML=lines.length?lines.map(l=>{const r=L[side+':'+l.join(' ')];return`<div class="ln"><span>${esc(fmtLine(sansOf(l)))}</span><b class="acc" style="color:${!r?'#9aa39b':r.ok/r.n<.6?'#ca3431':'#3f8a2a'}">${r?Math.round(r.ok/r.n*100)+'%':'new'}</b><button class="btn sm" data-show="${l.join(' ')}">Show</button><button class="btn sm" data-del="${l.join(' ')}" aria-label="Delete line">✕</button></div>`}).join(''):'<p class="empty">No lines yet. Play one on the board, or add a course line.</p>'}
$('#rTree').addEventListener('click',e=>{const d=e.target.closest('[data-del]'),sh=e.target.closest('[data-show]');
 if(d){confirmBox('Delete this line from your repertoire?',()=>{removeLine(side,d.dataset.del.split(' '));bDraw()})}
 if(sh){B.path=sh.dataset.show.split(' ');let s=parseFEN(START);for(const u of B.path)s=make(s,legal(s).find(x=>uci(x)===u));B.s=s;bDraw()}});
function confirmBox(text,yes){const d=document.createElement('div');d.className='confirm';d.innerHTML=`<div class="box"><p style="font-weight:700">${esc(text)}</p><div class="row"><button class="btn go" data-y="1">Yes</button><button class="btn" data-y="0">Cancel</button></div></div>`;document.body.appendChild(d);d.onclick=e=>{const b=e.target.closest('[data-y]');if(!b&&e.target!==d)return;d.remove();if(b&&b.dataset.y==='1')yes()}}
CA.confirmBox=confirmBox;

/* ---------- practice ---------- */
let P=null;
const pb=CA.Board($('#rpboard'),{moves:s=>P&&!P.busy&&!P.done&&s.turn===side?legal(s):[],onMove:m=>pMove(m)});
function pIdle(){P=null;pb.flip=side==='b';pb.set(parseFEN(START),{});$('#rpLine').textContent='';CA.say($('#rpMsg'),'');kpi();
 const n=allLines(side).length;$('#rpInfo').textContent=`${n} line${n===1?'':'s'} for ${side==='w'?'White':'Black'} · ${CA.srsDue('rep').filter(([k])=>k.startsWith('rep:'+side)).length} moves due for review`;
 CA.samSay('rpSam',n?'Ready when you are. Press Next line and I\'ll play your opponent\'s moves.':'Your repertoire is empty for this colour. Build a line in "My repertoire" first, or add a course line.',n?'happy':'think')}
function dueUnder(s,depth=0){if(depth>30)return 0;const T=st()[side],ms=T[key(s)]||[];let n=0;if(s.turn===side){const it=CA.store.srs['rep:'+side+':'+key(s)];if(it&&it.due<=Date.now())n++}
 for(const u of ms){const m=legal(s).find(x=>uci(x)===u);if(m)n+=dueUnder(make(s,m),depth+1)}return n}
$('#rpStart').onclick=()=>{if(!allLines(side).length)return pIdle();
 if($('#rpTest').checked&&(!P||!P.test||P.test.left<=0))P={test:{left:10,score:0}};
 const test=P&&P.test&&P.test.left>0?P.test:null;P={s:parseFEN(START),path:[],busy:false,done:false,errors:0,test};
 pb.flip=side==='b';pb.set(P.s,{});CA.say($('#rpMsg'),'');$('#rpTitle').textContent=test?`Test: line ${11-test.left} of 10`:'Practice';
 CA.samSay('rpSam',test?'No hints in test mode. Show me what you know!':'Play your repertoire moves. I\'ll throw different replies at you.','neutral');step()};
function step(){const T=st()[side],k=key(P.s),ms=T[k]||[];$('#rpLine').textContent=P.path.length?fmtLine(sansOf(P.path)):'';
 if(!ms.length){return lineDone()}
 if(P.s.turn===side)return;// wait for the player
 let choice=ms[0];if(ms.length>1){const due=$('#rpDue').checked?ms.map(u=>{const m=legal(P.s).find(x=>uci(x)===u);return[u,m?dueUnder(make(P.s,m)):0]}):[];
  const withDue=due.filter(x=>x[1]>0);choice=withDue.length?withDue[Math.floor(Math.random()*withDue.length)][0]:ms[Math.floor(Math.random()*ms.length)]}
 P.busy=true;setTimeout(()=>{if(!P)return;const m=legal(P.s).find(x=>uci(x)===choice);P.path.push(choice);P.s=make(P.s,m);P.busy=false;pb.set(P.s,{last:{from:m.from,to:m.to},anim:m});step()},CA.RM?150:550)}
function pMove(m){const T=st()[side],k=key(P.s),exp=T[k]||[],u=uci(m),ok=exp.includes(u),srsKey='rep:'+side+':'+k;
 st().hist.push({t:Date.now(),ok,side});st().hist=st().hist.slice(-5000);
 if(ok){if(!P.missedHere)CA.srsResult(srsKey,true);P.missedHere=false;P.path.push(u);P.s=make(P.s,m);pb.set(P.s,{last:{from:m.from,to:m.to},anim:m});CA.say($('#rpMsg'),'Correct.','good');step();return}
 P.errors++;P.missedHere=true;CA.srsResult(srsKey,false);const ms=legal(P.s),want=ms.find(x=>uci(x)===exp[0]);
 const n=make(P.s,m);pb.set(n,{last:{from:m.from,to:m.to},anim:m});setTimeout(()=>CA.shake($('#rpboard')),200);
 setTimeout(()=>{if(!P)return;pb.set(P.s,{arrows:want?[{from:want.from,to:want.to}]:[]})},900);
 CA.say($('#rpMsg'),`Your repertoire move here is ${want?san(P.s,want,ms):'?'}. Play it to continue.`,'bad');
 CA.samSay('rpSam',`Not your usual move. You play ${want?san(P.s,want,ms):'?'} here. I'll bring this position back soon so it sticks.`,'think',true);CA.save()}
function lineDone(){P.done=true;const id=side+':'+P.path.join(' '),L=st().lines;
 // credit every saved line this practice run completed
 const r=L[id]=L[id]||{n:0,ok:0};r.n++;if(!P.errors)r.ok++;CA.save();CA.bump('reviews');
 let msg=P.errors?`Line finished with ${P.errors} mistake${P.errors>1?'s':''}.`:'Perfect! You know this line.';
 if(P.test){P.test.left--;if(!P.errors)P.test.score++;if(P.test.left<=0){msg+=` Test complete: ${P.test.score} of 10 lines perfect.`;CA.samSay('rpSam',`Test done! ${P.test.score} out of 10 lines without a mistake.`,P.test.score>=8?'excited':'think',true);if(P.test.score>=8)CA.burst($('#rpboard').parentNode)}}
 else CA.samSay('rpSam',P.errors?'Good. Those moves will come back for review.':CA.pick(['Spot on, every move!','Perfect line. Next one?']),P.errors?'neutral':'happy');
 CA.say($('#rpMsg'),msg,P.errors?'':'good');dueUI();kpi()}
$('#rpHint').onclick=()=>{if(!P||P.done||P.test||P.s.turn!==side)return;const exp=st()[side][key(P.s)]||[];const m=legal(P.s).find(x=>uci(x)===exp[0]);if(m){pb.hint=m.from;pb.draw();P.missedHere=true}};
function kpi(){const h=st().hist.filter(x=>x.side===side),last=h.slice(-50),L=Object.entries(st().lines).filter(([k])=>k.startsWith(side+':'));
 $('#rpKpi').innerHTML=`<div><b>${last.length?Math.round(last.filter(x=>x.ok).length/last.length*100)+'%':'–'}</b><span>recent move accuracy</span></div><div><b>${allLines(side).length}</b><span>lines</span></div><div><b>${L.filter(([,v])=>v.n&&v.ok/v.n>=.8).length}</b><span>lines mastered</span></div><div><b>${CA.srsDue('rep').filter(([k])=>k.startsWith('rep:'+side)).length}</b><span>moves due</span></div>`}
function stats(){const rows=[];for(const c of['w','b'])for(const l of allLines(c)){const r=st().lines[c+':'+l.join(' ')];rows.push([c,l,r])}
 $('#rTable').innerHTML='<tr><th>Side</th><th>Line</th><th>Practised</th><th>Perfect</th><th>Accuracy</th></tr>'+(rows.length?rows.map(([c,l,r])=>`<tr><td>${c==='w'?'White':'Black'}</td><td style="white-space:normal">${esc(fmtLine(sansOf(l)))}</td><td>${r?r.n:0}</td><td>${r?r.ok:0}</td><td class="${r&&r.ok/r.n<.6?'down':r?'up':''}">${r?Math.round(r.ok/r.n*100)+'%':'–'}</td></tr>`).join(''):'<tr><td colspan="5" class="empty">No lines saved yet.</td></tr>')}
CA.on('ready',dueUI);
})();
