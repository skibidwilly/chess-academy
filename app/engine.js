// Chess rules, notation and a small search engine.
const FILES='abcdefgh';
const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const sqName=i=>FILES[i&7]+(8-(i>>3));
const sqIdx=n=>(8-+n[1])*8+FILES.indexOf(n[0]);
const isW=p=>!!p&&p===p.toUpperCase();
const colorOf=p=>p?(isW(p)?'w':'b'):null;
const on=(r,f)=>r>=0&&r<8&&f>=0&&f<8;
const KN=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
const RD=[[1,0],[-1,0],[0,1],[0,-1]],BD=[[1,1],[1,-1],[-1,1],[-1,-1]],KG=RD.concat(BD);

function parseFEN(f){const[pl,t,c,e,h,fm]=f.trim().split(/\s+/);const b=[];
 for(const ch of pl.replace(/\//g,''))if(/\d/.test(ch))for(let k=0;k<+ch;k++)b.push('');else b.push(ch);
 return{b,turn:t||'w',castle:c&&c!=='-'?c:'',ep:e&&e!=='-'?sqIdx(e):-1,half:+h||0,full:+fm||1}}

function attacked(b,sq,by){const r=sq>>3,f=sq&7,w=by==='w';
 const[P,N,B,R,Q,K]=w?['P','N','B','R','Q','K']:['p','n','b','r','q','k'];
 const pr=w?r+1:r-1;for(const df of[-1,1])if(on(pr,f+df)&&b[pr*8+f+df]===P)return true;
 for(const[dr,df]of KN)if(on(r+dr,f+df)&&b[(r+dr)*8+f+df]===N)return true;
 for(const[dr,df]of KG)if(on(r+dr,f+df)&&b[(r+dr)*8+f+df]===K)return true;
 for(const[dirs,a]of[[RD,R],[BD,B]])for(const[dr,df]of dirs){let rr=r+dr,ff=f+df;
  while(on(rr,ff)){const p=b[rr*8+ff];if(p){if(p===a||p===Q)return true;break}rr+=dr;ff+=df}}
 return false}
function inCheck(s,c){const k=s.b.indexOf(c==='w'?'K':'k');return k>=0&&attacked(s.b,k,c==='w'?'b':'w')}

function pseudo(s){const ms=[],b=s.b,c=s.turn,w=c==='w',o=w?'b':'w';
 for(let i=0;i<64;i++){const p=b[i];if(!p||colorOf(p)!==c)continue;
  const r=i>>3,f=i&7,t=p.toLowerCase();
  const add=(to,x)=>ms.push(Object.assign({from:i,to,piece:p,cap:b[to]},x));
  if(t==='p'){const d=w?-1:1,start=w?6:1,last=w?0:7,r1=r+d;
   const push=(to,x)=>{if((to>>3)===last)for(const q of'qrbn')add(to,Object.assign({promo:w?q.toUpperCase():q},x));else add(to,x)};
   if(on(r1,f)&&!b[r1*8+f]){push(r1*8+f);if(r===start&&!b[(r+2*d)*8+f])add((r+2*d)*8+f,{dbl:true})}
   for(const df of[-1,1]){if(!on(r1,f+df))continue;const to=r1*8+f+df;
    if(b[to]&&colorOf(b[to])!==c)push(to);
    else if(to===s.ep&&!b[to]&&b[r*8+f+df]===(w?'p':'P'))add(to,{ep:true,cap:w?'p':'P'})}}
  else if(t==='n'||t==='k'){
   for(const[dr,df]of t==='n'?KN:KG){const rr=r+dr,ff=f+df;if(!on(rr,ff))continue;const to=rr*8+ff;if(!b[to]||colorOf(b[to])!==c)add(to)}
   const home=w?60:4,R=w?'R':'r';
   if(t==='k'&&i===home&&s.castle&&!attacked(b,home,o)){
    if(s.castle.includes(w?'K':'k')&&!b[home+1]&&!b[home+2]&&b[home+3]===R&&!attacked(b,home+1,o)&&!attacked(b,home+2,o))add(home+2,{castle:'K'});
    if(s.castle.includes(w?'Q':'q')&&!b[home-1]&&!b[home-2]&&!b[home-3]&&b[home-4]===R&&!attacked(b,home-1,o)&&!attacked(b,home-2,o))add(home-2,{castle:'Q'})}}
  else{for(const[dr,df]of t==='r'?RD:t==='b'?BD:KG){let rr=r+dr,ff=f+df;
   while(on(rr,ff)){const to=rr*8+ff;if(b[to]){if(colorOf(b[to])!==c)add(to);break}add(to);rr+=dr;ff+=df}}}}
 return ms}

function make(s,m){const b=s.b.slice(),w=s.turn==='w';
 b[m.to]=m.promo||m.piece;b[m.from]='';
 if(m.ep)b[m.to+(w?8:-8)]='';
 if(m.castle==='K'){b[m.from+1]=b[m.from+3];b[m.from+3]=''}
 if(m.castle==='Q'){b[m.from-1]=b[m.from-4];b[m.from-4]=''}
 let c=s.castle;
 if(m.piece==='K')c=c.replace(/[KQ]/g,'');if(m.piece==='k')c=c.replace(/[kq]/g,'');
 for(const[sq,x]of[[63,'K'],[56,'Q'],[7,'k'],[0,'q']])if(m.from===sq||m.to===sq)c=c.replace(x,'');
 return{b,turn:w?'b':'w',castle:c,ep:m.dbl?(m.from+m.to)/2:-1,half:(m.piece==='P'||m.piece==='p'||m.cap)?0:s.half+1,full:s.full+(w?0:1)}}

function legal(s){return pseudo(s).filter(m=>!inCheck(make(s,m),s.turn))}

function status(s){if(!legal(s).length)return inCheck(s,s.turn)?'mate':'stalemate';
 if(s.half>=100)return'fifty';
 const rest=s.b.filter(p=>p&&p.toLowerCase()!=='k');
 if(!rest.length||(rest.length===1&&/[nbNB]/.test(rest[0])))return'material';
 return null}

const uci=m=>sqName(m.from)+sqName(m.to)+(m.promo?m.promo.toLowerCase():'');

function san(s,m,all){let out;const t=m.piece.toUpperCase();
 if(m.castle)out=m.castle==='K'?'O-O':'O-O-O';
 else if(t==='P')out=(m.cap?FILES[m.from&7]+'x':'')+sqName(m.to)+(m.promo?'='+m.promo.toUpperCase():'');
 else{const amb=(all||legal(s)).filter(o=>o.piece===m.piece&&o.to===m.to&&o.from!==m.from);let d='';
  if(amb.length){if(amb.every(o=>(o.from&7)!==(m.from&7)))d=FILES[m.from&7];
   else if(amb.every(o=>(o.from>>3)!==(m.from>>3)))d=String(8-(m.from>>3));else d=sqName(m.from)}
  out=t+d+(m.cap?'x':'')+sqName(m.to)}
 const n=make(s,m);if(inCheck(n,n.turn))out+=legal(n).length?'+':'#';
 return out}

const VAL={p:100,n:320,b:330,r:500,q:900,k:0};
const CEN=i=>3.5-Math.max(Math.abs((i>>3)-3.5),Math.abs((i&7)-3.5));
function evaluate(s){let v=0;
 for(let i=0;i<64;i++){const p=s.b[i];if(!p)continue;const t=p.toLowerCase(),w=isW(p);let x=VAL[t];
  if(t==='n'||t==='b')x+=CEN(i)*10;
  else if(t==='p'){x+=(w?6-(i>>3):(i>>3)-1)*5;if((i&7)===3||(i&7)===4)x+=CEN(i)*8}
  else if(t==='q'||t==='r')x+=CEN(i)*2;
  else if(t==='k'&&s.full<40)x-=CEN(i)*10;
  v+=w?x:-x}
 return s.turn==='w'?v:-v}
const capVal=m=>m.cap?VAL[m.cap.toLowerCase()]*10-VAL[m.piece.toLowerCase()]/10:0;
function search(s,d,a,bt){if(d===0)return evaluate(s);
 const ms=legal(s);if(!ms.length)return inCheck(s,s.turn)?-100000-d:0;
 ms.sort((x,y)=>capVal(y)-capVal(x));
 for(const m of ms){const v=-search(make(s,m),d-1,-bt,-a);if(v>=bt)return v;if(v>a)a=v}
 return a}
function bestMove(s,depth,noise){const ms=legal(s);if(!ms.length)return null;let best=null,bv=-Infinity;
 ms.sort((x,y)=>capVal(y)-capVal(x));
 for(const m of ms){const v=-search(make(s,m),depth-1,-Infinity,Infinity)+Math.random()*(noise||0);if(v>bv){bv=v;best=m}}
 return best}

function toFEN(s){let out='';
 for(let r=0;r<8;r++){let e=0;for(let f=0;f<8;f++){const p=s.b[r*8+f];if(!p){e++;continue}if(e){out+=e;e=0}out+=p}if(e)out+=e;if(r<7)out+='/'}
 return`${out} ${s.turn} ${s.castle||'-'} ${s.ep>=0?sqName(s.ep):'-'} ${s.half} ${s.full}`}
