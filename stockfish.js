// Talks to Stockfish 19 (lite, single-threaded WebAssembly) running in a web worker.
// Requests run one at a time; each returns the best move and the top lines with scores.
const SF=(()=>{
 let w=null,ready=null,queue=Promise.resolve(),listener=null;
 function send(cmds,done,onLine){return new Promise(res=>{listener=l=>{onLine&&onLine(l);if(done(l)){listener=null;res(l)}};for(const c of cmds)w.postMessage(c)})}
 function boot(){
  if(ready)return ready;
  w=new Worker('sf/stockfish-19-lite-single.js');
  w.onmessage=e=>{if(listener&&typeof e.data==='string')listener(e.data)};
  ready=send(['uci'],l=>l==='uciok').then(()=>send(['setoption name Hash value 32','isready'],l=>l==='readyok'));
  return ready}
 // o: {depth, movetime, multipv, skill}. Scores are from the side to move's point of view.
 function analyse(fen,o={}){
  const job=queue.then(boot).then(async()=>{
   const lines=[];
   await send([`setoption name Skill Level value ${o.skill??20}`,`setoption name MultiPV value ${o.multipv||1}`,'isready'],l=>l==='readyok');
   const go=o.movetime?`go movetime ${o.movetime}`:`go depth ${o.depth||12}`;
   const fin=await send([`position fen ${fen}`,go],l=>l.startsWith('bestmove'),l=>{
    if(!l.startsWith('info ')||!l.includes(' pv ')||l.includes('bound'))return;
    const k=+((l.match(/ multipv (\d+)/)||[0,1])[1])-1,sc=l.match(/ score (cp|mate) (-?\d+)/);if(!sc)return;
    lines[k]={cp:sc[1]==='cp'?+sc[2]:null,mate:sc[1]==='mate'?+sc[2]:null,pv:l.split(' pv ')[1].trim().split(' '),depth:+(l.match(/ depth (\d+)/)||[0,0])[1]}});
   const best=fin.split(' ')[1];
   return{best:best&&best!=='(none)'?best:null,lines:lines.filter(Boolean)}});
  queue=job.catch(()=>{});
  return job}
 return{analyse,boot}})();
