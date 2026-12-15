// Settings and About: backups, data export/import, data health, in-app self-test, version and licences.
(function(){
const CA=window.CA,$=CA.$,esc=CA.esc;
const VERSION='1.11.1';
CA.addView({id:'settings',group:'improve',label:'Settings & about',
 icon:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
 html:`<div class="vhead"><div><h1>Settings &amp; about</h1><p>Your data, backups, a self-test of the chess engine, and the licences of everything inside Chess Academy.</p></div><div class="prate"><b>1.11</b><span>version <em id="sVer"></em></span></div></div>
  <div class="itop">
   <div class="panel"><h3>Backups</h3><p class="hint-t">Chess Academy backs up your progress automatically every few minutes, after every game, and when you close it. The last 25 backups are kept.</p>
    <div class="row"><button class="btn go" id="sBackup">Back up now</button><button class="btn" id="sExport">Export all data…</button><button class="btn" id="sImport">Import data…</button></div>
    <p id="sMsg" class="msg" aria-live="polite"></p><div class="tree" id="sList"></div><p class="hint-t" id="sPath"></p></div>
   <div class="panel"><h3>Your data</h3><div class="kpi" id="sData"></div><h3 style="margin-top:14px">Self-test</h3><p class="hint-t">Checks the rules engine (move generation, castling, en passant, promotion, checkmate, stalemate, draws), Stockfish, every puzzle, the opening and master game data, and PGN round-trips.</p>
    <button class="btn" id="sTest">Run self-test</button><table class="prtable audit" id="sAudit"></table></div>
  </div>
  <div class="panel" style="margin-top:18px"><h3>About &amp; licences</h3><div class="lic">
   <div><b>Chess Academy ${VERSION}</b>: a personal chess training app. Coach Sam, lessons, trainers and analysis were written for this app.</div>
   <div><b>Stockfish 19</b> (lite, WebAssembly build by Nathan Rugg, stockfish.js) © the Stockfish developers. Licensed under the <b>GNU GPL v3</b>; the full licence is included (licenses/STOCKFISH-GPL-3.0.txt). Source code: github.com/official-stockfish/Stockfish and github.com/nmrugg/stockfish.js (version 19.0.2). Stockfish comes with absolutely no warranty.</div>
   <div><b>Piper</b> text-to-speech © Michael Hansen, MIT licence (licenses/PIPER-MIT.txt), with espeak-ng (GPL v3) and ONNX Runtime (MIT).</div>
   <div><b>Coach voice "Ryan"</b> (Piper voice model, trained on the RyanSpeech dataset): <b>CC BY-NC-SA 4.0</b>, non-commercial use only (licenses/VOICE-RYAN-MODEL-CARD.txt).</div>
   <div><b>Chess pieces "cburnett"</b> by Colin M.L. Burnett, via the chessground project (GPL v3, licenses/CHESSGROUND-GPL-3.0.txt).</div>
   <div><b>Puzzles</b>: a sample of 6,000 puzzles from the Lichess puzzle database (database.lichess.org), released for free use.</div>
   <div><b>Master games</b>: historical game scores (public records). Notes written for Chess Academy.</div>
   <div><b>Fonts</b>: Syne and DM Sans, SIL Open Font License 1.1 (licenses/FONT-*.txt).</div>
   <div><b>Electron</b> (MIT) and Chromium (various open-source licences); see the licence files next to the program.</div>
   <div class="hint-t">Because Chess Academy includes GPL-licensed components, if you ever share copies of it, the GPL requires that you also make the corresponding source code of those components available. This is a personal app; the voice model also forbids commercial use.</div>
  </div></div>`,
 async render(){if(window.caFiles){const i=await window.caFiles.info();$('#sVer').textContent=i.version;$('#sPath').textContent='Backup folder: '+i.backups}else $('#sVer').textContent=VERSION;list();data()}});
async function list(){if(!window.caFiles){$('#sList').innerHTML='<p class="empty">Automatic backups are a desktop feature. On the web or your phone, your progress is saved in this browser; use Export all data now and then to keep a copy, and Import to move it to another device.</p>';return}
 const L=await window.caFiles.list();$('#sList').innerHTML=L.length?L.map(b=>`<div class="ln"><span>${new Date(b.time).toLocaleString()} · ${(b.size/1024).toFixed(0)} KB</span><button class="btn sm" data-r="${esc(b.name)}">Restore</button></div>`).join(''):'<p class="empty">No backups yet.</p>'}
$('#sList').addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(!b)return;
 CA.confirmBox('Restore this backup? Your current progress will be replaced (a backup of it is made first).',async()=>{await CA.autoBackup('manual');const t=await window.caFiles.read(b.dataset.r);restoreFrom(t)})});
function restoreFrom(text){try{const obj=JSON.parse(text);if(!obj||typeof obj!=='object'||Array.isArray(obj))throw 0;CA.store=obj;CA.say($('#sMsg'),'Restored. Reloading…','good');setTimeout(()=>location.reload(),800)}catch(_){CA.say($('#sMsg'),'That file is not a valid Chess Academy backup.','bad')}}
$('#sBackup').onclick=async()=>{const r=await CA.autoBackup('manual');CA.say($('#sMsg'),r&&r.ok?'Backup saved.':'Backups work in the desktop app.',r&&r.ok?'good':'bad');list()};
$('#sExport').onclick=async()=>{if(!window.caFiles){CA.download('chess-academy-data.json',JSON.stringify(CA.store),'application/json');CA.say($('#sMsg'),'Downloaded your data file. Keep it somewhere safe.','good');return}const r=await window.caFiles.save('chess-academy-data.json',JSON.stringify(CA.store),'json');if(r&&r.ok)CA.say($('#sMsg'),'Exported to '+r.path,'good')};
$('#sImport').onclick=async()=>{const f=window.caFiles?await window.caFiles.open('json'):await CA.pickFile('.json,application/json');if(!f||f.error)return;CA.confirmBox(`Import ${f.name}? Your current progress will be replaced (a backup is made first).`,async()=>{await CA.autoBackup('manual');restoreFrom(f.text)})};
function data(){const s=CA.store,size=JSON.stringify(s).length;
 const items=[[(s.games||[]).length,'saved games'],[(s.gm||[]).length,'games checked'],[(s.pz||{}).n||0,'rated puzzles'],[(s.mistakes||[]).length,'mistake puzzles'],[Object.keys(s.srs||{}).length,'review items'],[(s.lib||[]).length,'imported games'],[(size/1024).toFixed(0)+' KB','data size'],[size<4.5e6?'OK':'Large','storage']];
 $('#sData').innerHTML=items.map(([v,l])=>`<div><b>${v}</b><span>${l}</span></div>`).join('')+(CA.storeProblem?`<p class="msg bad">${esc(CA.storeProblem)}</p>`:'')}

/* ---------- self-test ---------- */
async function selfTest(){const rows=[],add=(n,ok,d)=>{rows.push([n,ok,d]);$('#sAudit').innerHTML='<tr><th>Check</th><th>Result</th><th>Details</th></tr>'+rows.map(r=>`<tr><td>${esc(r[0])}</td><td class="${r[1]?'ok':'bad'}">${r[1]?'Pass':'Fail'}</td><td>${esc(r[2])}</td></tr>`).join('')};
 const perft=(s,d)=>d?legal(s).reduce((a,m)=>a+perft(make(s,m),d-1),0):1;
 const P=[['Start position',START,3,8902],['Castling and pins (Kiwipete)','r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',2,2039],['En passant edge cases','8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1',3,2812],['Promotions','n1n5/PPPk4/8/8/8/8/4Kppp/5N1N b - - 0 1',3,9483]];
 for(const[n,f,d,want]of P){await CA.sleep(10);const got=perft(parseFEN(f),d);add(`Move generation: ${n}`,got===want,`perft ${d} = ${got} (expected ${want})`)}
 const st=f=>status(parseFEN(f));
 add('Checkmate detection',st('R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1')==='mate','back-rank mate recognised');
 add('Stalemate detection',st('k7/2Q5/1K6/8/8/8/8/8 b - - 0 1')==='stalemate','king with no moves, not in check');
 add('Insufficient material',st('8/8/4k3/8/8/3NK3/8/8 w - - 0 1')==='material','king and knight vs king');
 add('Fifty-move rule',st('8/8/4k3/8/8/3RK3/8/8 w - - 100 80')==='fifty','100 half-moves without capture or pawn move');
 {const s=parseFEN('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'),c=legal(s).filter(m=>m.castle).length;add('Castling both sides',c===2,`${c} castling moves found`)}
 {const s=parseFEN('r3k2r/8/8/8/8/8/3r1r2/R3K2R w KQkq - 0 1'),c=legal(s).filter(m=>m.castle).length;add('No castling through check',c===0,'king passing an attacked square is blocked')}
 {const s=parseFEN('k7/8/8/3pP3/8/8/8/K7 w - d6 0 1'),m=legal(s).find(x=>x.ep);const n=m&&make(s,m);add('En passant',!!m&&!n.b[sqIdx('d5')],'pawn captured in passing')}
 {const s=parseFEN('k7/4P3/8/8/8/8/8/K7 w - - 0 1'),c=legal(s).filter(m=>m.promo).length;add('Promotion choices',c===4,`${c} promotion options`)}
 // puzzles
 let bad=0;for(let i=0;i<PUZZLE_DB.length;i++){if(i%500===0)await CA.sleep(1);const p=PUZZLE_DB[i];let s=parseFEN(p[1]);for(const u of p[2].split(' ')){const m=legal(s).find(x=>uci(x)===u);if(!m){bad++;break}s=make(s,m)}}
 add('Puzzle database',bad===0,`${PUZZLE_DB.length-bad} of ${PUZZLE_DB.length} puzzle solutions legal`);
 let ob=0;for(const o of OPENINGS){let s=parseFEN(START);for(const[t]of o.moves){const ms=legal(s),m=ms.find(x=>san(s,x,ms).replace(/[+#]/,'')===t);if(!m){ob++;break}s=make(s,m)}}add('Opening courses',ob===0,`${OPENINGS.length-ob} of ${OPENINGS.length} lines legal`);
 let gb=0;for(const g of MASTER_GAMES){let s=parseFEN(START);for(const t of g.moves.split(' ')){const ms=legal(s),m=ms.find(x=>san(s,x,ms).replace(/[+#]/,'')===t.replace(/[+#]/,''));if(!m){gb++;break}s=make(s,m)}}add('Master games',gb===0,`${MASTER_GAMES.length-gb} of ${MASTER_GAMES.length} games legal`);
 // PGN round trip
 const g=MASTER_GAMES.find(x=>x.id==='opera');let s=parseFEN(START);const ucis=[];for(const t of g.moves.split(' ')){const ms=legal(s),m=ms.find(x=>san(s,x,ms).replace(/[+#]/,'')===t.replace(/[+#]/,''));ucis.push(uci(m));s=make(s,m)}
 const pgn=CA.gamePGN({white:g.white,black:g.black,result:g.result,ucis}),back=CA.parsePGN(pgn);add('PGN export and import',!back.error&&back.ucis.join()===ucis.join()&&back.white===g.white,`${ucis.length} moves round-tripped`);
 // stockfish
 const t0=performance.now(),r=await SF.analyse('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',{depth:12});add('Stockfish',r.best==='d1d8',`finds Rd8# in ${Math.round(performance.now()-t0)} ms`);
 // data
 const s2=CA.migrateStore(JSON.parse(JSON.stringify(CA.store)));add('Saved data integrity',!!s2&&s2.schema===13,'saved data loads and repairs cleanly');
 const fail=rows.filter(x=>!x[1]).length;CA.toast(fail?`Self-test: ${fail} check${fail>1?'s':''} failed.`:'Self-test passed: everything works.');return rows}
$('#sTest').onclick=async()=>{$('#sTest').disabled=true;try{await selfTest()}finally{$('#sTest').disabled=false}};
CA.selfTest=selfTest;
})();
