// Tiny local web server for testing the website version (correct MIME types for .wasm and .webmanifest).
const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..','app'),port=+process.argv[2]||8765;
const T={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.data':'application/octet-stream','.css':'text/css','.wasm':'application/wasm','.png':'image/png','.woff2':'font/woff2','.json':'application/json','.webmanifest':'application/manifest+json','.txt':'text/plain'};
http.createServer((q,s)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.normalize(path.join(root,p));
 if(!f.startsWith(root)){s.writeHead(403);return s.end()}fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);return s.end('not found')}s.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});s.end(d)})})
 .listen(port,'127.0.0.1',()=>console.log('Chess Academy web version on http://127.0.0.1:'+port));
