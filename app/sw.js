// Offline support for the Chess Academy website (not used by the desktop app).
const CACHE='ca-1.4.0-mxmfirdw';
const FILES=["./","academy.css","app.js","boot.js","calc.js","chesscom.js","coachface.js","engine.js","extras.js","fonts/dm-sans-latin-400-normal.woff2","fonts/dm-sans-latin-500-normal.woff2","fonts/dm-sans-latin-700-normal.woff2","fonts/syne-latin-700-normal.woff2","fonts/syne-latin-800-normal.woff2","games-data.js","icon.png","index.html","intel.js","lessons.js","library.js","middlegame-data.js","middlegame.js","mobile.js","modkit.js","openings.js","openings2.js","openings3.js","pieces.css","puzzles-db.js","repertoire.js","review.js","sf/stockfish-19-lite-single.js","sf/stockfish-19-lite-single.wasm","stockfish.js","system.js","vision.js"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&!k.startsWith('ca-voice')).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// Network first (always the latest version when online), cache as the offline fallback.
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 // The voice engine (about 33 MB) rarely changes: serve it from its own cache first.
 if(u.pathname.includes('/voice/')){e.respondWith(caches.open('ca-voice-engine').then(c=>c.match(e.request).then(r=>r||fetch(e.request).then(res=>{if(res.ok)c.put(e.request,res.clone());return res}))));return}
 e.respondWith(fetch(e.request.url,{cache:'no-cache'}).then(res=>{if(res.ok){const c=res.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return res}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./'))))});
