// Chess.com connection: import your public games by username, let Stockfish check every move you played,
// then show what goes wrong and build a 4-week training plan. Uses only Chess.com's public read-only API.
(function(){
const CA=window.CA,$=CA.$,esc=CA.esc;
const cc=()=>{const c=CA.ensure('cc',{user:'',profile:null,lastSync:0,plan:null,settings:{n:50,tcs:['rapid','blitz','bullet','daily'],depth:10}});if(!c.settings)c.settings={n:50,tcs:['rapid','blitz','bullet','daily'],depth:10};return c};
// Desktop: requests go through the main process. Web/mobile: Chess.com's public API allows browser requests directly.
const CC_PATH=/^\/pub\/player\/[A-Za-z0-9_-]{2,40}(\/stats|\/games\/archives|\/games\/\d{4}\/\d{2})?$/;
const api=async p=>{if(window.caFiles&&window.caFiles.chesscom)return window.caFiles.chesscom(p);
 if(!CC_PATH.test(p))return{ok:false,status:400,error:'Not allowed'};
 for(let k=0;k<3;k++){try{const r=await fetch('https://api.chess.com'+p);if(r.status===429){await CA.sleep(1500*(k+1));continue}if(!r.ok)return{ok:false,status:r.status};return{ok:true,status:200,json:await r.json()}}
  catch(e){if(k===2)return{ok:false,status:0,error:'Chess.com could not be reached. Check your internet connection.'};await CA.sleep(1000)}}
 return{ok:false,status:429,error:'Chess.com is busy. Try again in a minute.'}};
const TC=['rapid','blitz','bullet','daily'];
const DRAWS=['agreed','repetition','stalemate','insufficient','50move','timevsinsufficient'];
let RUN=null;// running import/analysis

CA.addView({id:'chesscom',group:'improve',label:'Chess.com',after:'intelligence',
 icon:'<path d="M12 3a3 3 0 0 1 3 3c0 1.2-.7 2.2-1.6 2.7L15 13H9l1.6-4.3A3 3 0 0 1 12 3z"/><path d="M8 13h8l1 4H7z"/><path d="M5 21h14v-4H5z"/>',
 html:`<div class="vhead"><div><h1>Connect Chess.com</h1><p>Enter your Chess.com username. Your coach downloads your public games, has Stockfish check every move you played, works out what keeps going wrong, and builds a training plan around it.</p></div></div>
  <div class="ptabs cctabs" id="ccTabs" role="tablist"><button class="btn sm on" data-cct="overview">Overview</button><button class="btn sm" data-cct="games">Games <span class="cnt" id="ccNGames"></span></button><button class="btn sm" data-cct="report">Report</button><button class="btn sm" data-cct="plan">Plan</button><button class="btn sm" data-cct="play">Play</button></div>
  <div class="itop" data-ccp="overview">
   <div class="panel">
    <h3>Your account</h3>
    <div class="lineinp"><input id="ccUser" placeholder="Chess.com username" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" inputmode="text" enterkeyhint="go" aria-label="Chess.com username" maxlength="80"><button class="btn go" id="ccConnect">Connect</button></div>
    <p class="hint-t">No password needed: Chess.com publishes every member's finished games. Nothing is uploaded; games are downloaded and analysed on this computer.</p>
    <p id="ccMsg" class="msg" aria-live="polite"></p>
    <div id="ccProfile"></div>
   </div>
   <div class="panel">${CA.samBox('ccSam')}
    <div id="ccImportBox" hidden>
     <h3>Import and analyse</h3>
     <div class="set"><label class="field" for="ccN">Games<select id="ccN"><option value="25">Last 25</option><option value="50">Last 50</option><option value="100">Last 100</option><option value="200">Last 200</option><option value="500">Last 500</option></select></label>
      <label class="field" for="ccDepth">Analysis<select id="ccDepth"><option value="8">Quick (about 3 s a game)</option><option value="10">Standard (about 6 s)</option><option value="12">Thorough (about 12 s)</option></select></label></div>
     <div class="row" id="ccTcs">${TC.map(t=>`<label class="tog"><input type="checkbox" value="${t}" checked> ${t[0].toUpperCase()+t.slice(1)}</label>`).join('')}</div>
     <div class="row" style="margin-top:10px"><button class="btn go" id="ccRun">Import and analyse</button><button class="btn" id="ccStop" hidden>Pause</button><button class="btn" id="ccUpdate" hidden>Check for new games</button></div>
     <div id="ccProg" hidden><div class="pbar2"><i id="ccBar"></i></div><p class="label" id="ccStep"></p></div>
    </div>
   </div>
  </div>
  <div class="panel ccplay" data-ccp="play"><h3>Play on Chess.com</h3>
   <p class="hint-t">Chess.com only lets its own app and website play games, so these buttons open Chess.com. Your games come back here when you press Check for new games.</p>
   <div class="row"><a class="btn go" href="https://www.chess.com/play/online" target="_blank" rel="noopener">Play online</a><a class="btn" href="https://www.chess.com/play/online/friends" target="_blank" rel="noopener">Play a friend</a><a class="btn" href="https://www.chess.com/puzzles" target="_blank" rel="noopener">Puzzles</a></div>
   <div class="lineinp" style="margin-top:10px"><input id="ccFriend" placeholder="Friend's Chess.com username" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="80" aria-label="Friend's Chess.com username"><button class="btn" id="ccChallenge">Challenge</button></div>
   <p class="hint-t">Want to play a friend on the same phone instead? Bots → Play a friend.</p></div>
  <div id="ccReport"></div>
  <div class="panel" id="ccGames" data-ccp="games" style="margin-top:18px" hidden></div>
  <div class="panel ccempty" id="ccEmpty" style="margin-top:18px" hidden></div>`,
 render(){const c=cc();$('#ccUser').value=c.user||'';profile();report();games();ccShow();
  if(!RUN)CA.samSay('ccSam',c.user?`Connected as ${c.user}. ${analysedGames().length?'Your report and plan are below.':'Import your games and I\'ll get to work.'}`:'Type your Chess.com username and press Connect. I\'ll look at how you really play.',c.user?'happy':'neutral')}});

/* ---------- connect ---------- */
$('#ccConnect').onclick=connect;$('#ccUser').addEventListener('keydown',e=>{if(e.key==='Enter')connect()});
// Accepts a username, "@name", or a pasted profile link like chess.com/member/name.
function cleanUser(raw){let u=String(raw||'').trim().replace(/[\u200B-\u200D\uFEFF]/g,'');
 const m=u.match(/chess\.com\/(?:member|players?|stats\/[a-z]+\/chess|games\/archive)\/([A-Za-z0-9_-]+)/i);if(m)u=m[1];
 return u.replace(/^@+/,'').replace(/\s+/g,'')}
async function connect(){const raw=$('#ccUser').value,u=cleanUser(raw);$('#ccUser').value=u;
 if(/@.+\./.test(raw))return CA.say($('#ccMsg'),'That looks like an email address. Use your Chess.com username instead: it\'s shown at the top of your Chess.com profile.','bad');
 if(!/^[A-Za-z0-9_-]{2,40}$/.test(u))return CA.say($('#ccMsg'),'Usernames only use letters, numbers, - and _. Check for spaces or other symbols.','bad');
 CA.say($('#ccMsg'),'Looking up '+u+'…');const p=await api('/pub/player/'+u.toLowerCase());
 if(!p.ok)return CA.say($('#ccMsg'),p.status===404?`Chess.com has no account with the username "${u}". Check the spelling: use your username (in the Chess.com app, tap your profile; it's the name under your picture), not your display name or email.`:p.status===410?`The account "${u}" has been closed on Chess.com.`:p.status===403||p.status===429?'Chess.com is refusing requests right now. Wait a minute and try again.':p.error||`Chess.com could not be reached (error ${p.status}). Check your internet connection.`,'bad');
 const s=await api('/pub/player/'+u.toLowerCase()+'/stats');const c=cc();
 if(c.user&&c.user.toLowerCase()!==p.json.username.toLowerCase()){/* switching accounts keeps old games but forgets the old plan */c.plan=null}
 c.user=p.json.username;c.profile={name:p.json.name||'',joined:p.json.joined,country:p.json.country,ratings:{}};
 if(s.ok)for(const k of['chess_rapid','chess_blitz','chess_bullet','chess_daily']){const v=s.json[k];if(v&&v.last)c.profile.ratings[k.replace('chess_','')]={now:v.last.rating,best:v.best&&v.best.rating,rec:v.record}}
 CA.save();CA.say($('#ccMsg'),`Connected to ${c.user}.`,'good');profile();CA.samSay('ccSam',`Hi ${c.user}! Choose how many games to import, and I'll analyse every move you played.`,'happy',true)}
function profile(){const c=cc(),P=c.profile;$('#ccImportBox').hidden=!c.user;$('#ccUpdate').hidden=!c.lastSync||!!RUN;
 const S=c.settings;$('#ccN').value=String(S.n);$('#ccDepth').value=String(S.depth);document.querySelectorAll('#ccTcs input').forEach(i=>i.checked=S.tcs.includes(i.value));
 if(!P){$('#ccProfile').innerHTML='';return}
 $('#ccProfile').innerHTML=`<div class="kpi">${Object.entries(P.ratings).map(([k,v])=>`<div><b>${v.now}</b><span>${k}${v.best?` · best ${v.best}`:''}</span></div>`).join('')||'<div><b>–</b><span>no rated games</span></div>'}</div>
  <p class="hint-t">${esc(c.user)}${P.name?` (${esc(P.name)})`:''} · ${importedGames().length} games imported · ${analysedGames().length} analysed${c.lastSync?` · last update ${new Date(c.lastSync).toLocaleString()}`:''}</p>
  <div class="row"><button class="btn sm" id="ccForget">Disconnect</button></div>`;
 $('#ccForget').onclick=()=>CA.confirmBox('Disconnect Chess.com? Imported games and their analysis stay in your history.',()=>{const c=cc();c.user='';c.profile=null;c.plan=null;CA.save();profile();report()})}

/* ---------- import ---------- */
const importedGames=()=>(CA.store.games||[]).filter(g=>g.src==='chesscom'&&(!cc().user||g.ccUser===cc().user.toLowerCase()));
const analysedGames=()=>{const ids=new Set(importedGames().map(g=>g.id));return(CA.store.gm||[]).filter(g=>ids.has(g.id))};
function hashId(s){let h=0;for(const ch of s)h=(h*31+ch.charCodeAt(0))|0;return 1e12+Math.abs(h)}
function family(pgn){const m=pgn.match(/\[ECOUrl "[^"]*\/openings\/([^"]+)"\]/);if(!m)return'Unknown opening';
 const words=[];for(const w of m[1].split('-')){if(/\d/.test(w))break;words.push(w)}return words.slice(0,3).join(' ')||'Unknown opening'}
function convert(j,user){const me=j.white.username.toLowerCase()===user?'w':'b',mine=me==='w'?j.white:j.black,opp=me==='w'?j.black:j.white;
 const r=CA.parsePGN(j.pgn||'');if(r.error||!r.ucis.length)return null;
 const score=mine.result==='win'?1:DRAWS.includes(mine.result)?.5:0,how=score===1?opp.result:score===0?mine.result:mine.result;
 return{id:hashId(j.url||j.pgn.slice(0,200)),date:(j.end_time||0)*1000,white:j.white.username,black:j.black.username,me,result:score===1?(me==='w'?'1-0':'0-1'):score===0?(me==='w'?'0-1':'1-0'):'1/2-1/2',
  ucis:r.ucis,mode:'chesscom',src:'chesscom',ccUser:user,url:j.url,tc:j.time_class,timeControl:j.time_control,rated:!!j.rated,opening:family(j.pgn),myElo:mine.rating,oppElo:opp.rating,score,term:how,ended:true}}
$('#ccChallenge').onclick=()=>{const u=cleanUser($('#ccFriend').value);if(!/^[A-Za-z0-9_-]{2,40}$/.test(u))return CA.say($('#ccMsg'),'Type your friend\'s Chess.com username first.','bad');
 window.open('https://www.chess.com/play/online/new?opponent='+encodeURIComponent(u),'_blank','noopener')};
/* ---------- every imported game, each one can be reviewed ---------- */
let GF={res:'all',tc:'all',n:30};
const RES_TXT={1:'Won',0.5:'Draw',0:'Lost'};
function games(){const el=$('#ccGames');setTimeout(()=>{try{ccShow()}catch(_){}},0);const all=importedGames().slice().sort((x,y)=>y.date-x.date);el.hidden=!all.length;if(!all.length)return;
 const gm=new Map((CA.store.gm||[]).map(x=>[x.id,x]));
 const list=all.filter(g=>(GF.res==='all'||String(g.score)===GF.res)&&(GF.tc==='all'||g.tc===GF.tc));
 const tcs=[...new Set(all.map(g=>g.tc))];
 const chip=(k,v,t)=>`<button class="btn sm${GF[k]===v?' on':''}" data-f="${k}" data-v="${v}">${t}</button>`;
 el.innerHTML=`<h3>Your Chess.com games</h3><p class="hint-t">Tap a game to replay it with Stockfish: every move rated, the best move shown, and Sam's explanation.</p>
  <div class="row ccfilt">${chip('res','all','All')}${chip('res','1','Wins')}${chip('res','0','Losses')}${chip('res','0.5','Draws')}<span style="width:8px"></span>${chip('tc','all','Any speed')}${tcs.map(t=>chip('tc',t,t[0].toUpperCase()+t.slice(1))).join('')}</div>
  <div class="cclist">${list.slice(0,GF.n).map(g=>{const x=gm.get(g.id),opp=g.me==='w'?g.black:g.white,acc=x&&x.n?(x.accSum/x.n).toFixed(1):null,bl=x?(x.cls.blunder||0):null;
   return`<div class="ccg r${String(g.score).replace('.','')}" data-id="${g.id}"><span class="ccr">${RES_TXT[g.score]}</span>
    <div class="ccm"><b>vs ${esc(opp)} <small>${g.oppElo||''}</small></b><span>${esc(g.opening||'')} · ${esc(g.tc||'')} · ${CA.fmtDate(g.date)}</span></div>
    <div class="cca">${acc?`<b>${acc}%</b><span>${bl} blunder${bl===1?'':'s'}</span>`:'<span>not checked yet</span>'}</div>
    <div class="ccb"><button class="btn sm go" data-rev="${g.id}">Review</button>${g.url?`<a class="btn sm" href="${esc(g.url)}" target="_blank" rel="noopener" aria-label="Open on Chess.com">↗</a>`:''}</div></div>`}).join('')||'<p class="empty">No games match.</p>'}</div>
  ${list.length>GF.n?'<button class="btn" id="ccMore" style="margin-top:10px">Show more</button>':''}`;
 el.onclick=e=>{const fb=e.target.closest('[data-f]');if(fb){GF[fb.dataset.f]=fb.dataset.v;GF.n=30;games();return}
  if(e.target.closest('#ccMore')){GF.n+=30;games();return}if(e.target.closest('a'))return;
  const row=e.target.closest('[data-id]');if(!row)return;const g=all.find(x=>String(x.id)===row.dataset.id);if(g)CA.openReview(g)}}
/* ---------- tabs: Overview, Games, Report, Plan, Play ---------- */
let CCT='overview';
function ccShow(){const imp=importedGames().length;
 document.querySelectorAll('#v-chesscom [data-ccp]').forEach(el=>{const t=el.dataset.ccp;el.style.display=t===CCT?'':'none'});
 document.querySelectorAll('#ccTabs [data-cct]').forEach(b=>b.classList.toggle('on',b.dataset.cct===CCT));
 $('#ccNGames').textContent=imp||'';$('#ccNGames').hidden=!imp;
 const need=!imp&&['games','report','plan'].includes(CCT);const em=$('#ccEmpty');em.hidden=!need;
 if(need)em.innerHTML=`<h3>Nothing here yet</h3><p class="hint-t">${cc().user?'Import your games on the Overview tab first.':'Connect your Chess.com username on the Overview tab, then import your games.'}</p><button class="btn go" data-cct="overview">Go to Overview</button>`}
document.querySelector('#v-chesscom').addEventListener('click',e=>{const b=e.target.closest('[data-cct]');if(!b)return;CCT=b.dataset.cct;ccShow();scrollTo({top:0})});
$('#ccRun').onclick=()=>run(false);$('#ccUpdate').onclick=()=>run(true);
$('#ccStop').onclick=()=>{if(RUN)RUN.stop=true};
async function run(onlyNew){const c=cc();if(!c.user||RUN)return;
 c.settings={n:+$('#ccN').value,depth:+$('#ccDepth').value,tcs:[...document.querySelectorAll('#ccTcs input:checked')].map(i=>i.value)};if(!c.settings.tcs.length)return CA.say($('#ccMsg'),'Pick at least one time control.','bad');CA.save();
 RUN={stop:false};$('#ccRun').disabled=true;$('#ccStop').hidden=false;$('#ccUpdate').hidden=true;$('#ccProg').hidden=false;
 const step=(t,f)=>{$('#ccStep').textContent=t;if(f!=null)$('#ccBar').style.width=Math.round(f*100)+'%'};
 try{
  step('Fetching your game archive from Chess.com…',0);
  const user=c.user.toLowerCase(),ar=await api(`/pub/player/${user}/games/archives`);if(!ar.ok)throw new Error(ar.error||'Could not load your game archive (error '+ar.status+').');
  const months=(ar.json.archives||[]).slice().reverse(),have=new Set(importedGames().map(g=>g.id)),fresh=[];let seen=0;
  for(const url of months){if(RUN.stop||fresh.length+(onlyNew?0:0)>=c.settings.n||seen>=c.settings.n)break;const path=url.replace('https://api.chess.com','');
   step(`Downloading ${path.slice(-7)}… (${fresh.length} new games so far)`,Math.min(.15,seen/c.settings.n*.15));
   const res=await api(path);if(!res.ok)continue;const gs=(res.json.games||[]).slice().reverse();
   let stopMonth=false;for(const j of gs){if(seen>=c.settings.n)break;if(j.rules!=='chess'||!c.settings.tcs.includes(j.time_class))continue;seen++;const g=convert(j,user);if(!g)continue;
    if(have.has(g.id)){if(onlyNew){stopMonth=true;break}continue}fresh.push(g);have.add(g.id)}
   if(stopMonth)break}
  const G=CA.store.games;for(const g of fresh)G.push(g);G.sort((a,b)=>b.date-a.date);CA.store.games=G.slice(0,3000);c.lastSync=Date.now();CA.save();profile();
  const todo=importedGames().filter(g=>!g.harvested).sort((a,b)=>b.date-a.date);
  CA.samSay('ccSam',fresh.length||todo.length?`Got ${fresh.length} new game${fresh.length===1?'':'s'}. Now Stockfish checks every move you played. You can keep using the app meanwhile.`:'No new games since last time.','think',true);
  const t0=Date.now();let done=0;
  for(const g of todo){if(RUN.stop)break;const left=todo.length-done,per=done?(Date.now()-t0)/done:c.settings.depth*600,eta=Math.round(per*left/60000);
   step(`Analysing game ${done+1} of ${todo.length} (${g.white} vs ${g.black}, ${g.tc})${eta?` · about ${eta} min left`:''}`,.15+.85*done/todo.length);
   await CA.harvestMistakes(g,{depth:c.settings.depth,quiet:true,cancel:()=>RUN.stop});if(RUN.stop&&!(CA.store.gm||[]).some(x=>x.id===g.id)){g.harvested=false;CA.save();break}done++;
   if(done%5===0)report()}
  step(RUN.stop?`Paused after ${done} games. Press Import and analyse to continue.`:`Done: ${analysedGames().length} games analysed.`,RUN.stop?null:1);
  if(!RUN.stop&&analysedGames().length){makePlan(true);report();CA.samSay('ccSam',summaryLine(),'excited',true)}
 }catch(e){CA.say($('#ccMsg'),e.message,'bad');step('Stopped.')}
 finally{RUN=null;$('#ccRun').disabled=false;$('#ccStop').hidden=true;profile();report();CA.autoBackup('manual')}}

/* ---------- report ---------- */
function stats(){const imp=importedGames(),an=analysedGames(),pct=(a,b)=>b?Math.round(a/b*100):null;
 const by=(arr,f)=>{const m={};for(const g of arr){const k=f(g);if(k==null)continue;(m[k]=m[k]||[]).push(g)}return m};
 const score=gs=>gs.length?gs.reduce((t,g)=>t+(g.score||0),0)/gs.length*100:null;
 const openings=Object.entries(by(imp,g=>(g.me==='w'?'White: ':'Black: ')+g.opening)).map(([k,gs])=>({k,n:gs.length,score:score(gs),acc:CA.mean(an.filter(a=>gs.some(g=>g.id===a.id)&&a.ph&&a.ph.opening[1]).map(a=>a.ph.opening[0]/a.ph.opening[1]))})).filter(x=>x.n>=3).sort((a,b)=>a.score-b.score);
 const losses=imp.filter(g=>g.score===0),how=by(losses,g=>g.term),wins=imp.filter(g=>g.score===1),howW=by(wins,g=>g.term);
 const ph=k=>{let s=0,n=0;for(const g of an){const p=g.ph&&g.ph[k];if(p&&p[1]){s+=p[0];n+=p[1]}}return n?s/n:null};
 const cats={};for(const g of an)for(const[k,v]of Object.entries(g.cats||{}))if(v)cats[k]=(cats[k]||0)+1;
 return{imp,an,openings,losses,how,howW,wins,draws:imp.filter(g=>g.score===.5),
  white:score(imp.filter(g=>g.me==='w')),black:score(imp.filter(g=>g.me==='b')),byTc:Object.entries(by(imp,g=>g.tc)).map(([k,gs])=>({k,n:gs.length,score:score(gs)})),
  acc:CA.mean(an.map(g=>g.acc).filter(v=>v!=null)),bl:an.length?an.reduce((t,g)=>t+((g.cls||{}).blunder||0),0)/an.length:null,
  ph:{opening:ph('opening'),middlegame:ph('middlegame'),endgame:ph('endgame')},cats,
  tact:(()=>{const c=an.reduce((t,g)=>t+(g.chances||0),0),f=an.reduce((t,g)=>t+(g.found||0),0);return c?{c,f,p:pct(f,c)}:null})(),
  def:(()=>{const c=an.reduce((t,g)=>t+(g.defNeeded||0),0),f=an.reduce((t,g)=>t+(g.defHeld||0),0);return c?{c,f,p:pct(f,c)}:null})()}}
const HOW={checkmated:'checkmated',resigned:'resigned',timeout:'lost on time',abandoned:'abandoned',agreed:'agreed draw',repetition:'repetition',stalemate:'stalemate',insufficient:'insufficient material',timevsinsufficient:'timeout vs insufficient material','50move':'50-move rule',kingofthehill:'other',threecheck:'other',lose:'other'};
function report(){const R=$('#ccReport'),S=stats();if(!S.imp.length){R.innerHTML='';return}
 const bar=(v,good)=>`<div class="wbar"><i style="width:${v==null?0:v}%;background:${v==null?'#ccc':v<(good?50:60)?'#ca3431':v<(good?60:75)?'#e58f2a':'#5f9b3c'}"></i></div>`;
 const f=CA.intel.findings(S.an.slice().sort((a,b)=>a.date-b.date).slice(-40)).filter(x=>!x.key.startsWith('th-')&&x.key!=='calc'&&x.key!=='rep');
 const lossN=S.losses.length;
 R.innerHTML=`<div class="panel" data-ccp="overview" style="margin-top:18px"><h3>What your Chess.com games show</h3>
   <p class="hint-t">${S.imp.length} games imported, ${S.an.length} checked move by move by Stockfish. Results and openings use all imported games; accuracy and mistake types use the checked ones.</p>
   <div class="kpi"><div><b>${S.wins.length}/${S.draws.length}/${lossN}</b><span>wins / draws / losses</span></div><div><b>${S.acc==null?'–':S.acc.toFixed(1)+'%'}</b><span>average accuracy</span></div><div><b>${S.bl==null?'–':S.bl.toFixed(2)}</b><span>blunders per game</span></div><div><b>${S.tact?S.tact.p+'%':'–'}</b><span>tactics found${S.tact?` (${S.tact.f}/${S.tact.c})`:''}</span></div><div><b>${S.def?S.def.p+'%':'–'}</b><span>threats handled${S.def?` (${S.def.f}/${S.def.c})`:''}</span></div><div><b>${S.white==null?'–':Math.round(S.white)+'%'} / ${S.black==null?'–':Math.round(S.black)+'%'}</b><span>score as White / Black</span></div></div>
  </div>
  <div class="egrid" data-ccp="report">
   <div class="panel"><h3>Recurring problems</h3>${f.length?f.slice(0,5).map((x,i)=>`<div class="ifind ${i===0?'top':''}"><div><b>${esc(x.text)}</b><p>${esc(x.detail)}</p></div><div class="row">${x.recs.map(r=>`<button class="btn sm${i===0?' go':''}" data-act="${r[1]}">${esc(r[0])}</button>`).join('')}</div></div>`).join(''):`<p class="empty">${S.an.length<5?'Sam needs at least 5 checked games to spot patterns.':'No single problem stands out. Nice!'}</p>`}
    ${Object.keys(S.cats).length?`<p class="label" style="margin-top:12px">Games with each mistake type (Sam's inference from Stockfish)</p>${Object.entries(S.cats).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<div class="wrow"><span>${esc(MISTAKE_CATS[k].label)}</span>${bar(v/S.an.length*100,true)}<b>${v}</b><small>of ${S.an.length}</small></div>`).join('')}`:''}</div>
   <div class="panel"><h3>Accuracy by phase</h3>${['opening','middlegame','endgame'].map(k=>`<div class="wrow"><span>${k[0].toUpperCase()+k.slice(1)}</span>${bar(S.ph[k])}<b>${S.ph[k]==null?'–':S.ph[k].toFixed(0)+'%'}</b><small></small></div>`).join('')}
    <h3 style="margin-top:16px">How your games end</h3><p class="hint-t">Losses</p>${lossN?Object.entries(S.how).sort((a,b)=>b[1].length-a[1].length).map(([k,v])=>`<div class="wrow"><span>${esc(HOW[k]||k)}</span>${bar(v.length/lossN*100,true)}<b>${v.length}</b><small>${Math.round(v.length/lossN*100)}%</small></div>`).join(''):'<p class="empty">No losses imported.</p>'}
    ${S.wins.length?`<p class="hint-t" style="margin-top:8px">Wins</p>`+Object.entries(S.howW).sort((a,b)=>b[1].length-a[1].length).map(([k,v])=>`<div class="wrow"><span>opponent ${esc(HOW[k]||k)}</span>${bar(v.length/S.wins.length*100,true)}<b>${v.length}</b><small>${Math.round(v.length/S.wins.length*100)}%</small></div>`).join(''):''}</div>
   <div class="panel"><h3>Your openings</h3><p class="hint-t">Openings played at least 3 times, worst score first.</p><div class="scroll"><table class="prtable"><tr><th>Opening</th><th>Games</th><th>Score</th><th>Opening accuracy</th></tr>${S.openings.slice(0,12).map(o=>`<tr><td style="white-space:normal">${esc(o.k)}</td><td>${o.n}</td><td class="${o.score<40?'down':o.score>=60?'up':''}">${Math.round(o.score)}%</td><td>${o.acc==null?'–':o.acc.toFixed(0)+'%'}</td></tr>`).join('')||'<tr><td colspan="4" class="empty">Not enough games per opening yet.</td></tr>'}</table></div></div>
   <div class="panel"><h3>Results by time control</h3>${S.byTc.map(t=>`<div class="wrow"><span>${esc(t.k)}</span>${bar(t.score,true)}<b>${Math.round(t.score)}%</b><small>${t.n} games</small></div>`).join('')}
    <h3 style="margin-top:16px">Rating in imported games</h3><svg class="chart" id="ccRating"></svg></div>
  </div>
  <div class="panel" data-ccp="plan" style="margin-top:18px" id="ccPlan"></div>`;ccShow();
 R.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>CA.intelAct(b.dataset.act));
 const byTc={};for(const g of S.imp.slice().sort((a,b)=>a.date-b.date))(byTc[g.tc]=byTc[g.tc]||[]).push(g.myElo);
 const cols={rapid:'#5f9b3c',blitz:'#e58f2a',bullet:'#ca3431',daily:'#749bbf'},len=Math.max(0,...Object.values(byTc).map(a=>a.length));
 games();CA.lineChart($('#ccRating'),Object.entries(byTc).map(([k,v])=>({name:k,color:cols[k]||'#888',points:v.concat(Array(len-v.length).fill(null))})),{empty:'Import games to see your rating'});
 plan()}
function summaryLine(){const S=stats(),f=CA.intel.findings(S.an.slice(-40)).filter(x=>!x.key.startsWith('th-'));
 return`I've checked ${S.an.length} of your games. Your average accuracy is ${S.acc==null?'unknown':S.acc.toFixed(1)+' percent'}, with ${S.bl==null?'no':S.bl.toFixed(1)} blunders per game. ${f[0]?f[0].text:'No single weakness stands out.'} I've made you a four-week plan below.`}

/* ---------- Sam's 4-week plan ---------- */
function makePlan(force){const c=cc();if(c.plan&&!force)return c.plan;const S=stats();
 const f=CA.intel.findings(S.an.slice().sort((a,b)=>a.date-b.date).slice(-40)).filter(x=>x.recs&&x.recs.length&&!x.key.startsWith('th-'));
 const phases=['opening','middlegame','endgame'].filter(k=>S.ph[k]!=null).sort((a,b)=>S.ph[a]-S.ph[b]);
 const focus=f.slice(0,3).map(x=>({title:x.text,recs:x.recs}));
 const weakPh=phases[0];
 if(weakPh&&focus.length<3)focus.push({title:`Your ${weakPh} is your weakest phase (${S.ph[weakPh].toFixed(0)}% accuracy).`,recs:weakPh==='endgame'?CA.intel.REC.endgame:weakPh==='opening'?CA.intel.REC.opening:CA.intel.REC.positional});
 const badOpen=S.openings.find(o=>o.score<40&&o.n>=4);
 if(S.how.timeout&&S.losses.length>=5&&S.how.timeout.length/S.losses.length>=.25)focus.push({title:`${Math.round(S.how.timeout.length/S.losses.length*100)}% of your losses are on time.`,recs:[['Board vision (faster seeing)','vis:colours'],['Calculation trainer','calc']],time:true});
 while(focus.length<3)focus.push({title:'Build general tactical strength.',recs:[['Rated puzzles','pz:rated'],['Calculation trainer','calc']]});
 const weeks=focus.slice(0,3).map((x,i)=>({title:`Week ${i+1}: ${x.title}`,tasks:[
  {t:'Solve 10 rated puzzles every day',a:'pz:rated'},
  {t:`${x.recs[0][0]}: 15 minutes, 5 days this week`,a:x.recs[0][1]},
  ...(x.recs[1]?[{t:`${x.recs[1][0]}: 3 sessions this week`,a:x.recs[1][1]}]:[]),
  {t:'Fix your own mistakes (Puzzles → My mistakes)',a:'pz:mistakes'},
  {t:x.time?'Play 5 games with a slower time control (10+5 or longer) on Chess.com':'Play 5 rated games on Chess.com (rapid if you can), then press "Check for new games" here',a:null},
  {t:'Review your losses with Sam (Game analysis)',a:'review'}]}));
 weeks.push({title:'Week 4: Put it together',tasks:[{t:'Solve 10 rated puzzles every day',a:'pz:rated'},{t:'Calculation trainer: 3 sessions',a:'calc'},
  ...(badOpen?[{t:`Fix your ${badOpen.k} (${Math.round(badOpen.score)}% score): build and practise a repertoire line`,a:'rep'}]:[{t:'Practise your opening repertoire: 3 sessions',a:'rep'}]),
  {t:'Endgame drill: one new endgame',a:'eg:kr'},{t:'Play 7 rated games on Chess.com, then update here and compare',a:null},{t:'Check Intelligence → Training effectiveness',a:'eff'}]});
 c.plan={created:Date.now(),weeks,done:{},base:{acc:S.acc,bl:S.bl,n:S.an.length}};CA.save();return c.plan}
function plan(){const el=$('#ccPlan');if(!el)return;const c=cc(),P=c.plan;
 if(!P){el.innerHTML=`<h3>Sam's training plan</h3><p class="empty">${analysedGames().length?'':'Analyse some games first. '}The plan is built from your weaknesses.</p>${analysedGames().length?'<button class="btn go" id="ccMake">Make my plan</button>':''}`;const b=$('#ccMake');if(b)b.onclick=()=>{makePlan(true);plan()};return}
 const wk=Math.min(3,Math.floor((Date.now()-P.created)/(7*864e5))),total=P.weeks.reduce((t,w)=>t+w.tasks.length,0),done=Object.values(P.done).filter(Boolean).length;
 const S=stats();
 el.innerHTML=`<div class="plan-head"><div><h3>Sam's 4-week plan</h3><p class="label">Made ${CA.fmtDate(P.created)} · you are in week ${wk+1} · ${done} of ${total} tasks done</p></div><div class="row"><button class="btn sm" id="ccRe">Rebuild plan from latest games</button></div></div>
  ${P.base&&P.base.acc!=null&&S.an.length>=P.base.n+10?`<p class="hint-t">Since the plan started: accuracy ${P.base.acc.toFixed(1)}% → ${CA.mean(S.an.slice().sort((a,b)=>a.date-b.date).slice(-(S.an.length-P.base.n)).map(g=>g.acc).filter(v=>v!=null)).toFixed(1)}% over your ${S.an.length-P.base.n} newer checked games.</p>`:`<p class="hint-t">After about 10 new games, Sam will compare them with your games from before the plan.</p>`}
  <div class="egrid">${P.weeks.map((w,i)=>`<div class="panel" style="${i===wk?'border-color:#9ccd7a;background:#f4faef':''}"><h3 style="font-size:17px">${esc(w.title)}</h3><div class="planlist" style="margin-top:8px">${w.tasks.map((t,j)=>{const k=i+'-'+j,ok=P.done[k];return`<li class="${ok?'ok':''}" style="grid-template-columns:30px minmax(0,1fr) auto"><button class="ck" data-k="${k}" aria-label="Mark done" style="cursor:pointer;background:${ok?'var(--acc)':'#fff'};color:#fff">${ok?'✓':''}</button><div><b style="font-weight:600;font-size:14px">${esc(t.t)}</b></div>${t.a?`<button class="btn sm" data-go="${t.a}">Start</button>`:''}</li>`}).join('')}</div></div>`).join('')}</div>`;
 el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{P.done[b.dataset.k]=!P.done[b.dataset.k];CA.save();plan()});
 el.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{const a=b.dataset.go;if(a==='review')return CA.go('analysis');if(a==='eff')return CA.go('intelligence',()=>document.querySelector('#itabs [data-t="effect"]').click());CA.intelAct(a)});
 $('#ccRe').onclick=()=>CA.confirmBox('Rebuild the plan from your latest games? Ticked tasks will be cleared.',()=>{makePlan(true);plan()})}
CA.ccPlan=()=>cc().plan;
})();
