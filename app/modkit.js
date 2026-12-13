// Shared helpers for the Chess Academy 1.3 modules: screen registration, Coach Sam boxes and charts.
(function(){
const CA=window.CA;
CA.addView=function(o){
 const sec=document.createElement('section');sec.id='v-'+o.id;sec.className='view wrap';sec.hidden=true;sec.innerHTML=o.html;
 document.querySelector('main').appendChild(sec);
 const a=document.createElement('a');a.href='#'+o.id;a.innerHTML=`<svg viewBox="0 0 24 24">${o.icon}</svg><span class="lbl">${o.label}</span>`;
 const grp=document.getElementById('nav-'+o.group)||document.querySelector('.nav');
 const ref=o.after&&grp.querySelector(`a[href="#${o.after}"]`);if(ref)ref.after(a);else grp.appendChild(a);
 CA.view(o.id,{render:o.render||(()=>{})});return sec};
CA.ensure=(k,def)=>{const s=CA.store;if(s[k]==null||typeof s[k]!==typeof def||Array.isArray(def)!==Array.isArray(s[k]))s[k]=def;return s[k]};
CA.samBox=id=>`<div class="speaker sm"><div class="sp-face" id="${id}F"></div><div class="sp-body"><div class="sp-top"><b>Coach Sam</b></div><p class="b-txt" id="${id}T"></p></div></div>`;
CA.samSay=(id,t,expr,talk)=>{const f=document.getElementById(id+'F');if(!f)return;f.innerHTML=CA.coachFace(CA.C(),expr||'neutral');document.getElementById(id+'T').textContent=t;if(talk)CA.speak(t,f)};
CA.go=(hash,fn)=>{if(location.hash.slice(1)!==hash)location.hash=hash;if(fn)setTimeout(fn,60)};
CA.fmtDate=t=>new Date(t).toLocaleDateString([], {month:'short',day:'numeric'});
// Line chart drawn at the SVG's real width. series: [{name,color,points:[number|null]}]
const charts=new Map();
CA.lineChart=function(svg,series,o={}){charts.set(svg,[series,o]);draw(svg)};
function draw(svg){const[series,o]=charts.get(svg);const W=svg.clientWidth||600,H=o.h||200,px=40,py=12;
 const all=series.flatMap(s=>s.points).filter(v=>v!=null);svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
 if(all.length<2){svg.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle" fill="#8a948b" font-size="14">${o.empty||'Not enough data yet'}</text>`;return}
 const lo=o.min!=null?o.min:Math.min(...all),hi=o.max!=null?o.max:Math.max(...all),span=hi-lo||1,n=Math.max(...series.map(s=>s.points.length));
 const x=i=>px+(n<2?0:i/(n-1))*(W-px-10),y=v=>py+(1-(v-lo)/span)*(H-py-24);
 let g='';for(let k=0;k<=4;k++){const v=lo+span*k/4;g+=`<line x1="${px}" x2="${W-6}" y1="${y(v)}" y2="${y(v)}" stroke="#eceee9"/><text x="${px-6}" y="${y(v)+4}" text-anchor="end" font-size="11" fill="#8a948b">${Math.round(v)}${o.unit||''}</text>`}
 const lines=series.map(s=>{let d='',pen=false;s.points.forEach((v,i)=>{if(v==null){pen=false;return}d+=`${pen?'L':'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)} `;pen=true});
  return`<path class="rline" d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.w||2.5}" stroke-linejoin="round" stroke-linecap="round" ${s.dash?'stroke-dasharray="5 4" style="animation:none"':''}/>`}).join('');
 const legend=series.length>1?series.map((s,i)=>`<g transform="translate(${px+i*150},${H-6})"><rect y="-9" width="12" height="4" fill="${s.color}"/><text x="18" font-size="12" fill="#5d685e">${s.name}</text></g>`).join(''):'';
 svg.innerHTML=g+lines+legend}
const ro=new ResizeObserver(es=>{for(const e of es)if(charts.has(e.target))draw(e.target)});
const obs=new MutationObserver(()=>{for(const svg of charts.keys())if(!svg.dataset.ro){svg.dataset.ro=1;ro.observe(svg)}});obs.observe(document.body,{childList:true,subtree:true});
CA.rolling=(arr,w)=>arr.map((_,i)=>{const s=arr.slice(Math.max(0,i-w+1),i+1).filter(v=>v!=null);return s.length?s.reduce((a,b)=>a+b,0)/s.length:null});
CA.mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
CA.sd=a=>{if(a.length<2)return 0;const m=CA.mean(a);return Math.sqrt(a.reduce((t,v)=>t+(v-m)**2,0)/(a.length-1))};
})();
// File helpers that work everywhere: desktop dialogs when available, browser download / file picker otherwise.
(function(){const CA=window.CA;
 CA.download=(name,text,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type||'text/plain'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)};
 CA.pickFile=accept=>new Promise(res=>{const i=document.createElement('input');i.type='file';i.accept=accept||'';i.onchange=()=>{const f=i.files&&i.files[0];if(!f)return res(null);if(f.size>50*1024*1024)return res({error:'File is larger than 50 MB.'});f.text().then(t=>res({name:f.name,text:t}))};i.click()});
 CA.isWeb=!window.caFiles;
})();
