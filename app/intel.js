// Chess Intelligence: one place that reads every source of training data, works out your weaknesses
// with the evidence behind them, recommends exercises, and checks whether training shows up in real games.
(function(){
const CA=window.CA,$=CA.$,esc=CA.esc;
const S=()=>CA.store;
const pct=v=>v==null?'–':Math.round(v)+'%';
const MIN_GAMES=5;

/* ---------- data gathering ---------- */
function games(n){const g=(S().gm||[]).slice().sort((a,b)=>a.date-b.date);return n?g.slice(-n):g}
function themeRate(themes){let ok=0,f=0;for(const[t,v]of Object.entries((S().pz||{}).themes||{}))if(!themes||themes.includes(t)){ok+=v.ok;f+=v.fail}return ok+f?{rate:ok/(ok+f)*100,n:ok+f}:null}
const TACTICAL=['fork','pin','skewer','discoveredAttack','hangingPiece','sacrifice','deflection','attraction','clearance','intermezzo','trappedPiece','capturingDefender','xRayAttack','interference','discoveredCheck','doubleCheck','mateIn1','mateIn2','mateIn3','backRankMate','smotheredMate','exposedKing','kingsideAttack','quietMove'];
function phaseAcc(gs,ph){let s=0,n=0;for(const g of gs){const p=g.ph&&g.ph[ph];if(p&&p[1]){s+=p[0];n+=p[1]}}return n?{v:s/n,n}:null}
function sum(gs,f){return gs.reduce((t,g)=>t+(f(g)||0),0)}
function recent(arr,days){const cut=Date.now()-days*864e5;return(arr||[]).filter(x=>x.t>=cut)}
function blend(parts){const ok=parts.filter(p=>p&&p.v!=null);if(!ok.length)return{score:null,n:0,src:[]};
 const wsum=ok.reduce((t,p)=>t+p.w,0);return{score:ok.reduce((t,p)=>t+p.v*p.w,0)/wsum,n:ok.reduce((t,p)=>t+p.n,0),src:ok.map(p=>p.src)}}

/* ---------- skill profile (0-100 per area, with the evidence count) ---------- */
function skills(){
 const gs=games(15),G=gs.length;
 const ch=sum(gs,g=>g.chances),fd=sum(gs,g=>g.found),dn=sum(gs,g=>g.defNeeded),dh=sum(gs,g=>g.defHeld);
 const per=(cat)=>G?sum(gs,g=>(g.cats||{})[cat])/G:null;
 const calc=recent((S().calc||{}).hist,60),vis=recent((S().vis||{}).hist,60),rep=recent((S().rep||{}).hist,60),mg=(S().mg||{}).ex||{},evx=recent((S().evalx||{}).hist,90);
 const mgN=Object.values(mg).reduce((t,v)=>t+v.n,0),mgOk=Object.values(mg).reduce((t,v)=>t+v.ok,0);
 const egDone=Object.values(S().eg||{}).filter(v=>v.wins).length,egTot=(CA.ENDGAMES||[]).length;
 const tp=themeRate(TACTICAL),dp=themeRate(['defensiveMove']),ep=themeRate(['rookEndgame','pawnEndgame','bishopEndgame','knightEndgame','queenEndgame','endgame']);
 const op=phaseAcc(gs,'opening'),mp=phaseAcc(gs,'middlegame'),en=phaseAcc(gs,'endgame');
 return[
  {id:'tactics',label:'Tactics',...blend([tp&&{v:tp.rate,w:1,n:tp.n,src:`${tp.n} tactical puzzles`},ch>=3&&{v:fd/ch*100,w:1.5,n:ch,src:`${fd} of ${ch} tactical chances found in games`}])},
  {id:'calculation',label:'Calculation',...blend([calc.length&&{v:CA.mean(calc.map(x=>x.score*100)),w:1.5,n:calc.length,src:`${calc.length} calculation exercises`},G>=MIN_GAMES&&{v:Math.max(0,100-per('calculation')*60),w:1,n:G,src:`calculation errors in ${G} games`}])},
  {id:'defence',label:'Defence',...blend([dn>=3&&{v:dh/dn*100,w:1.5,n:dn,src:`${dh} of ${dn} threats handled in games`},dp&&{v:dp.rate,w:1,n:dp.n,src:`${dp.n} defensive puzzles`}])},
  {id:'positional',label:'Positional play',...blend([mp&&{v:mp.v,w:1.2,n:mp.n,src:`middlegame accuracy over ${mp.n} moves`},mgN&&{v:mgOk/mgN*100,w:1,n:mgN,src:`${mgN} middlegame exercises`},evx.length&&{v:CA.mean(evx.map(x=>x.score*100)),w:.8,n:evx.length,src:`${evx.length} position evaluations`}])},
  {id:'openings',label:'Openings',...blend([op&&{v:op.v,w:1.2,n:op.n,src:`opening accuracy over ${op.n} moves`},rep.length&&{v:CA.mean(rep.map(x=>x.ok?100:0)),w:1,n:rep.length,src:`${rep.length} repertoire answers`}])},
  {id:'endgames',label:'Endgames',...blend([en&&{v:en.v,w:1.2,n:en.n,src:`endgame accuracy over ${en.n} moves`},ep&&{v:ep.rate,w:1,n:ep.n,src:`${ep.n} endgame puzzles`},egDone&&{v:egDone/egTot*100,w:.6,n:egDone,src:`${egDone} of ${egTot} endgame drills won`}])},
  {id:'vision',label:'Visualization',...blend([vis.length&&{v:CA.mean(vis.map(x=>x.ok?100:0)),w:1,n:vis.length,src:`${vis.length} visualization answers`}])}]}

/* ---------- findings: recurring problems with evidence, ranked ---------- */
const CAT_TEXT={
 missedThreat:(k,N)=>`Your biggest weakness is overlooking your opponent's threats. You missed a threat in ${k} of your last ${N} games.`,
 hanging:(k,N)=>`You leave pieces unprotected. A piece was left hanging in ${k} of your last ${N} games.`,
 missedTactic:(k,N)=>`You miss winning tactics. In ${k} of your last ${N} games there was a forcing win you didn't play.`,
 calculation:(k,N)=>`Your forcing lines don't always work. You made a calculation error in ${k} of your last ${N} games.`,
 defensive:(k,N)=>`You struggle to defend worse positions. Defensive mistakes appeared in ${k} of your last ${N} games.`,
 positional:(k,N)=>`Your position slowly gets worse without a tactical reason. Positional mistakes appeared in ${k} of your last ${N} games.`,
 opening:(k,N)=>`You lose ground early. Opening inaccuracies appeared in ${k} of your last ${N} games.`,
 endgame:(k,N)=>`You let endgames slip. Endgame mistakes appeared in ${k} of your last ${N} games.`};
const REC={
 missedThreat:[['Defensive puzzles','pz:defensiveMove'],['Spot the threats','vis:threats'],['Lesson: Prophylaxis','mg:prophylaxis']],
 hanging:[['Hanging-piece puzzles','pz:hangingPiece'],['Spot the threats','vis:threats'],['Your own mistakes','pz:mistakes']],
 missedTactic:[['Fork puzzles','pz:fork'],['Calculation trainer','calc'],['Rated puzzles','pz:rated']],
 calculation:[['Calculation trainer','calc'],['Blindfold lines','vis:blindfold'],['Mate in 3 puzzles','pz:mateIn3']],
 defensive:[['Defensive puzzles','pz:defensiveMove'],['Lesson: Defensive techniques','mg:defence'],['Endgame: hold the draw','eg:philidor']],
 positional:[['Middlegame Academy','mg'],['Evaluate positions','ex:evaluate'],['Lesson: Bad pieces','mg:badpiece']],
 opening:[['Practise your repertoire','rep'],['Learn an opening','open'],['Lesson: How to start a game','learn']],
 endgame:[['Endgame drills','eg:kr'],['Rook endgames','pz:rookEndgame'],['Pawn endgames','pz:pawnEndgame']]};
function findings(only){
 const gs=only||games(15),N=gs.length,out=[];
 if(N>=MIN_GAMES){for(const cat of Object.keys(CAT_TEXT)){const k=gs.filter(g=>(g.cats||{})[cat]).length;const total=sum(gs,g=>(g.cats||{})[cat]);
   if(k>=3&&k/N>=.3)out.push({key:cat,sev:k/N*(cat==='missedThreat'||cat==='hanging'?1.25:1),text:CAT_TEXT[cat](k,N),detail:`${total} such moves in total, found by Stockfish checking each of your moves.`,recs:REC[cat]})}
  const bl=sum(gs,g=>(g.cls||{}).blunder);if(bl/N>=1)out.push({key:'blunders',sev:Math.min(1.2,bl/N/2),text:`You blunder about ${(bl/N).toFixed(1)} times per game.`,detail:'Slow down before each move: checks, captures and threats, for both sides.',recs:REC.hanging})}
 const w=CA.weakThemes(2);for(const t of w)if(t.rate<.55)out.push({key:'th-'+t.t,sev:(.55-t.rate)*1.5+.2,text:`You solve only ${Math.round(t.rate*100)}% of ${CA.THEMES[t.t][0].toLowerCase()} puzzles (${t.n} tried).`,detail:CA.THEMES[t.t][1],recs:[[`${CA.THEMES[t.t][0]} puzzles`,'pz:'+t.t]]});
 const calc=recent((S().calc||{}).hist,60);if(calc.length>=5){const a=CA.mean(calc.slice(-10).map(x=>x.score));if(a<.5)out.push({key:'calc',sev:.6-a*.5,text:`Your calculated lines match Stockfish only ${Math.round(a*100)}% of the time.`,detail:'Calculate slower: write down every forcing reply for your opponent.',recs:REC.calculation})}
 const rep=(S().rep||{}).lines||{};const badLines=Object.values(rep).filter(l=>l.n>=3&&l.ok/l.n<.6);
 if(badLines.length)out.push({key:'rep',sev:.5,text:`You keep forgetting ${badLines.length} line${badLines.length>1?'s':''} of your opening repertoire.`,detail:'Spaced repetition will bring them back until they stick.',recs:[['Practise forgotten lines','rep']]});
 return out.sort((a,b)=>b.sev-a.sev)}
function act(code){const[k,v]=code.split(':');
 if(k==='pz')return CA.go('puzzles',()=>v==='rated'||v==='mistakes'?CA.setPMode(v):CA.setPMode('themes',v));
 if(k==='calc')return CA.go('calculation');
 if(k==='vis')return CA.go('visualization',()=>CA.visStart&&CA.visStart(v));
 if(k==='mg')return CA.go('middlegame',()=>v&&CA.mgOpen&&CA.mgOpen(v));
 if(k==='eg')return CA.go('drills',()=>{CA.setDTab('endgames');const e=CA.ENDGAMES.find(x=>x.id===v);if(e)CA.startEg(e)});
 if(k==='rep')return CA.go('openings',()=>CA.repOpen&&CA.repOpen('practice'));
 if(k==='open')return CA.go('openings');
 if(k==='learn')return CA.go('learn');
 if(k==='ex')return CA.go('challenges',()=>CA.exOpen&&CA.exOpen(v))}
CA.intelAct=act;
CA.intel={findings,skills,games,CAT_TEXT,REC};
// The daily plan asks for the single most useful exercise.
CA.intelTop=()=>{const f=findings()[0];if(!f||!f.recs||!f.recs[0])return null;return{label:f.recs[0][0],why:f.text,act:f.recs[0][1]}};

/* ---------- training effectiveness ---------- */
function series(){const gs=games();return{gs,
 acc:gs.map(g=>g.acc),bl:gs.map(g=>(g.cls||{}).blunder||0),tac:gs.map(g=>g.chances?g.found/g.chances*100:null),
 op:gs.map(g=>g.ph&&g.ph.opening[1]?g.ph.opening[0]/g.ph.opening[1]:null),mid:gs.map(g=>g.ph&&g.ph.middlegame[1]?g.ph.middlegame[0]/g.ph.middlegame[1]:null),en:gs.map(g=>g.ph&&g.ph.endgame[1]?g.ph.endgame[0]/g.ph.endgame[1]:null)}}
function compare(arr,lowerBetter){const v=arr.filter(x=>x!=null);if(v.length<16)return{need:16-v.length};
 const h=Math.floor(v.length/2),A=v.slice(0,h),B=v.slice(-h),ma=CA.mean(A),mb=CA.mean(B);
 const se=Math.sqrt(CA.sd(A)**2/A.length+CA.sd(B)**2/B.length)||1e-9,d=mb-ma,z=d/se;
 const better=lowerBetter?d<0:d>0;
 return{ma,mb,d,verdict:Math.abs(z)<2?'No clear change yet':better?'Improved':'Got worse',cls:Math.abs(z)<2?'':better?'up':'down',n:v.length}}

/* ---------- view ---------- */
CA.addView({id:'intelligence',group:'improve',label:'Intelligence',after:null,
 icon:'<path d="M9.5 3a3.5 3.5 0 0 0-3.4 4.3A3.5 3.5 0 0 0 5 13.6 3.5 3.5 0 0 0 9.5 19H11V3z"/><path d="M14.5 3a3.5 3.5 0 0 1 3.4 4.3 3.5 3.5 0 0 1 1.1 6.3 3.5 3.5 0 0 1-4.5 5.4H13V3z"/>',
 html:`<div class="vhead"><div><h1>Chess Intelligence</h1><p>Sam combines your games, Stockfish's verdicts, puzzles, openings, endgames, calculation and visualization work into one picture of what to train next.</p></div></div>
  <div class="ptabs" id="itabs"><button class="btn sm on" data-t="insights">Insights</button><button class="btn sm" data-t="effect">Training effectiveness</button></div>
  <div id="i-insights">
   <div class="itop"><div class="panel">${CA.samBox('iSam')}<div class="row"><button class="btn go" id="iExplain">Explain my biggest weakness</button></div></div>
    <div class="panel"><h3>Skill profile</h3><p class="hint-t">0–100 for each area. Bars are faded when there is not enough evidence yet.</p><div id="iSkills"></div></div></div>
   <div class="panel" style="margin-top:18px"><h3>What Sam found</h3><div id="iFind"></div></div>
   <div class="panel" style="margin-top:18px"><h3>Built from</h3><div class="isrc" id="iSrc"></div><p class="hint-t">Game insights use the games Stockfish has checked (every finished bot or coach game). Mistake categories are Sam's inference from Stockfish's evaluations and simple board checks, not certainties.</p></div>
  </div>
  <div id="i-effect" hidden>
   <div class="panel"><h3>Earlier games vs recent games</h3><p class="hint-t" id="eNote"></p><div class="scroll"><table class="prtable" id="eTable"></table></div></div>
   <div class="egrid">
    <div class="panel"><h3>Accuracy per game</h3><svg class="chart" id="eAcc"></svg></div>
    <div class="panel"><h3>Blunders per game</h3><svg class="chart" id="eBl"></svg></div>
    <div class="panel"><h3>Accuracy by phase</h3><svg class="chart" id="ePh"></svg></div>
    <div class="panel"><h3>Tactical chances found</h3><svg class="chart" id="eTac"></svg></div>
    <div class="panel"><h3>Puzzle rating</h3><svg class="chart" id="ePz"></svg></div>
    <div class="panel"><h3>Training per week</h3><div id="eVol" class="vol"></div></div>
   </div>
  </div>`,
 render(){const tab=document.querySelector('#itabs .on').dataset.t;tab==='effect'?renderEffect():renderInsights()}});
$('#itabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;document.querySelectorAll('#itabs .btn').forEach(x=>x.classList.toggle('on',x===b));
 $('#i-insights').hidden=b.dataset.t!=='insights';$('#i-effect').hidden=b.dataset.t!=='effect';b.dataset.t==='effect'?renderEffect():renderInsights()});

function renderInsights(){
 const sk=skills(),f=findings(),G=games().length;
 $('#iSkills').innerHTML=sk.map(s=>{const low=s.score==null||s.n<10;return`<div class="wrow ${low?'faded':''}"><span>${s.label}</span><div class="wbar"><i style="width:${s.score==null?0:s.score}%;background:${s.score==null?'#ccc':s.score<55?'#ca3431':s.score<72?'#e58f2a':'#5f9b3c'}"></i></div><b>${s.score==null?'–':Math.round(s.score)}</b><small title="${esc(s.src.join(', '))}">${s.score==null?'no data':low?'little data':s.n+' data points'}</small></div>`}).join('');
 $('#iFind').innerHTML=f.length?f.slice(0,6).map((x,i)=>`<div class="ifind ${i===0?'top':''}"><div><b>${i===0?'Biggest weakness: ':''}${esc(x.text)}</b><p>${esc(x.detail)}</p></div><div class="row">${x.recs.map(r=>`<button class="btn sm${i===0?' go':''}" data-act="${r[1]}">${esc(r[0])}</button>`).join('')}</div></div>`).join('')
  :`<p class="empty">${G<MIN_GAMES?`Sam needs at least ${MIN_GAMES} finished games to spot patterns in your play (you have ${G}). Puzzles, calculation and visualization results will also show up here as you train.`:'No recurring problems stand out right now. Keep training and Sam will keep watching.'}</p>`;
 const s=S();const rows=[['Games checked by Stockfish',G],['Rated puzzles',(s.pz||{}).n||0],['Mistakes turned into puzzles',(s.mistakes||[]).length],['Calculation exercises',((s.calc||{}).hist||[]).length],['Visualization answers',((s.vis||{}).hist||[]).length],['Repertoire answers',((s.rep||{}).hist||[]).length],['Middlegame exercises',Object.values((s.mg||{}).ex||{}).reduce((t,v)=>t+v.n,0)],['Endgame drills won',Object.values(s.eg||{}).filter(v=>v.wins).length]];
 $('#iSrc').innerHTML=rows.map(r=>`<div><b>${r[1]}</b><span>${r[0]}</span></div>`).join('');
 const top=f[0];CA.samSay('iSam',top?top.text+' '+top.detail:G<MIN_GAMES?`Play ${MIN_GAMES-G} more game${MIN_GAMES-G>1?'s':''} against a bot or with me, and solve some puzzles. Then I can tell you exactly what to work on.`:'You look well balanced right now. Keep your daily plan going!',top?'think':'happy')}
$('#iFind').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)act(b.dataset.act)});
$('#iExplain').onclick=()=>{const f=findings()[0];const t=f?`${f.text} ${f.detail} I recommend starting with ${f.recs[0][0].toLowerCase()}.`:'I need a few more games and puzzles before I can point at one clear weakness.';CA.samSay('iSam',t,f?'think':'happy',true)};

function renderEffect(){
 const s=series(),n=s.gs.length;
 const rows=[['Accuracy (per game)',compare(s.acc),v=>v.toFixed(1)+'%'],['Blunders per game',compare(s.bl,true),v=>v.toFixed(2)],['Tactical chances found',compare(s.tac),v=>v.toFixed(0)+'%'],['Opening accuracy',compare(s.op),v=>v.toFixed(1)+'%'],['Middlegame accuracy',compare(s.mid),v=>v.toFixed(1)+'%'],['Endgame accuracy',compare(s.en),v=>v.toFixed(1)+'%']];
 const hist=(S().pz||{}).hist||[];
 if(hist.length>=40){const h=Math.floor(hist.length/2),a=CA.mean(hist.slice(0,h)),b=CA.mean(hist.slice(-h));rows.push(['Puzzle rating',{ma:a,mb:b,d:b-a,verdict:Math.abs(b-a)<25?'No clear change yet':b>a?'Improved':'Got worse',cls:Math.abs(b-a)<25?'':b>a?'up':'down'},v=>Math.round(v)])}
 else rows.push(['Puzzle rating',{need:40-hist.length,unit:'puzzles'},null]);
 $('#eNote').textContent=n<16?`You have ${n} game${n===1?'':'s'} checked by Stockfish. Sam compares your first half of games with your recent half once there are at least 16, so random ups and downs are not mistaken for progress.`
  :`Comparing your first ${Math.floor(n/2)} checked games with your most recent ${Math.floor(n/2)}. A change only counts when it is clearly bigger than normal game-to-game variation (about two standard errors).`;
 $('#eTable').innerHTML='<tr><th>Measure</th><th>Earlier</th><th>Recent</th><th>Change</th><th>Verdict</th></tr>'+rows.map(([name,c,f])=>c.need!=null?`<tr><td>${name}</td><td colspan="4" class="empty">Needs ${c.need} more ${c.unit||'checked games'}</td></tr>`
  :`<tr><td>${name}</td><td>${f(c.ma)}</td><td>${f(c.mb)}</td><td class="${c.cls}">${c.d>=0?'+':''}${f(c.d)}</td><td class="${c.cls}">${c.verdict}</td></tr>`).join('');
 CA.lineChart($('#eAcc'),[{name:'Accuracy (5-game average)',color:'#5f9b3c',points:CA.rolling(s.acc,5)},{name:'Each game',color:'#cfd8c6',w:1.5,points:s.acc}],{min:0,max:100,unit:'%',empty:'Finish a few games to see this'});
 CA.lineChart($('#eBl'),[{name:'Blunders (5-game average)',color:'#ca3431',points:CA.rolling(s.bl,5)}],{min:0,empty:'Finish a few games to see this'});
 CA.lineChart($('#ePh'),[{name:'Opening',color:'#749bbf',points:CA.rolling(s.op,5)},{name:'Middlegame',color:'#5f9b3c',points:CA.rolling(s.mid,5)},{name:'Endgame',color:'#e58f2a',points:CA.rolling(s.en,5)}],{min:0,max:100,unit:'%',empty:'Finish a few games to see this'});
 CA.lineChart($('#eTac'),[{name:'Tactics found (5-game average)',color:'#26c2a3',points:CA.rolling(s.tac,5)}],{min:0,max:100,unit:'%',empty:'Shows once your games contain tactical chances'});
 CA.lineChart($('#ePz'),[{name:'Puzzle rating',color:'#5f9b3c',points:hist}],{empty:'Solve rated puzzles to see this'});
 // training volume per week (last 10 weeks)
 const days=S().days||{},weeks=[];for(let w=9;w>=0;w--){let t=0;for(let d=0;d<7;d++){const dt=new Date(Date.now()-(w*7+d)*864e5);const k=`${dt.getFullYear()}-${dt.getMonth()+1}-${dt.getDate()}`;const v=days[k]||{};t+=(v.puzzles||0)+(v.reviews||0)+(v.skill||0)*3+(v.vision||0)*2+(v.calc||0)*2+(v.games||0)*5+(v.analyzed||0)*3}weeks.push(t)}
 const mx=Math.max(1,...weeks);$('#eVol').innerHTML=weeks.map((v,i)=>`<div><i style="height:${v/mx*100}%"></i><span>${i===9?'now':`-${9-i}w`}</span></div>`).join('')+`<p class="hint-t">Training points: puzzles 1, drills and lessons 3, games 5.</p>`}
})();
