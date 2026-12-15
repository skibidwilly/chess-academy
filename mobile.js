// Phones and tablets: a top bar with a menu button turns the sidebar into a slide-in drawer.
// The website version is for phones only: computer browsers see a "made for phones" screen instead
// (the Windows desktop app is not affected). On phones the app offers to install itself to the
// home screen, so from then on it opens like a normal app.
(function(){
 const web=location.protocol==='https:'||location.protocol==='http:';
 const ua=navigator.userAgent||'';
 const iOS=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const android=/Android/i.test(ua);
 const touchDevice=iOS||android||/Mobile|Windows Phone/i.test(ua)||(matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<=1024);
 const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 const forceDesktop=/[?&]desktop=1/.test(location.search);// for testing on a computer
 const url=location.origin+location.pathname.replace(/index\.html$/,'');

 /* ---------- computer browsers: phone-only screen ---------- */
 if(web&&!touchDevice&&!forceDesktop){
  if(window.CA)window.CA.start=()=>{};// don't start the app (or Stockfish) on a computer browser
  document.documentElement.classList.add('gated');
  const g=document.createElement('div');g.className='gate';g.setAttribute('role','main');
  g.innerHTML=`<div class="gate-box"><div class="gate-tile cg-wrap"><i></i><i></i><i></i><i></i><piece class="knight white"></piece></div>
   <h1>Chess Academy is made for phones</h1>
   <p>Open this link on your phone, then add it to your home screen. It opens like an app and works offline.</p>
   <div class="gate-url"><code>${url.replace(/[<>&"]/g,'')}</code><button class="btn" id="gateCopy">Copy link</button></div>
   <p class="gate-small">On a computer, use the Chess Academy app for Windows instead.</p></div>`;
  document.body.appendChild(g);
  g.querySelector('#gateCopy').onclick=async e=>{try{await navigator.clipboard.writeText(url);e.target.textContent='Copied!'}catch(_){e.target.textContent='Select the link and copy it'}};
  return}

 /* ---------- phone layout: top bar + drawer ---------- */
 const brand=document.querySelector('.brand');
 const bar=document.createElement('header');bar.className='mbar';
 bar.innerHTML=`<button class="mmenu" aria-label="Open menu" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button><a class="brand mbrand" href="#home">${brand.innerHTML}</a>`;
 document.body.prepend(bar);
 const side=document.querySelector('.side'),scrim=document.createElement('div');scrim.className='scrim';document.body.appendChild(scrim);
 const btn=bar.querySelector('.mmenu');
 const open=o=>{document.body.classList.toggle('drawer',o);btn.setAttribute('aria-expanded',String(o));btn.setAttribute('aria-label',o?'Close menu':'Open menu')};
 btn.onclick=()=>open(!document.body.classList.contains('drawer'));scrim.onclick=()=>open(false);
 side.addEventListener('click',e=>{if(e.target.closest('a'))open(false)});
 addEventListener('hashchange',()=>open(false));
 addEventListener('keydown',e=>{if(e.key==='Escape')open(false)});
 if(!web)return;
 if('serviceWorker' in navigator&&location.protocol==='https:'){const had=!!navigator.serviceWorker.controller;let done=false;
  // when an update takes over, reload once so the new version shows straight away
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!done){done=true;location.reload()}});
  navigator.serviceWorker.register('sw.js').then(r=>r.update()).catch(()=>{})}

 /* ---------- install to home screen, offered automatically ---------- */
 if(standalone)return;// already opened from the home screen
 let deferred=null;
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;if(sheet)fill()});
 addEventListener('appinstalled',()=>{if(sheet)sheet.remove();try{localStorage.setItem('ca.installed','1')}catch(_){}});
 let dismissed=0;try{dismissed=+localStorage.getItem('ca.installLater')||0}catch(_){}
 if(Date.now()-dismissed<2*864e5)return;// asked recently
 let sheet=null;
 const share='<svg viewBox="0 0 24 24" aria-hidden="true" class="ish"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5v10h14V11h-1"/></svg>';
 function fill(){if(!sheet)return;const body=sheet.querySelector('.ibody');
  if(deferred)body.innerHTML=`<p>Install Chess Academy on your phone. It opens straight from your home screen, full screen, and works offline.</p><div class="row"><button class="btn go" id="iInstall">Install app</button><button class="btn" id="iLater">Not now</button></div>`;
  else if(iOS)body.innerHTML=`<p>Add Chess Academy to your home screen so it opens like an app, full screen and offline:</p><ol class="isteps"><li>Tap the <b>Share</b> button ${share} at the bottom of Safari.</li><li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li></ol><div class="row"><button class="btn go" id="iLater">Got it</button></div>`;
  else body.innerHTML=`<p>Add Chess Academy to your home screen so it opens like an app, full screen and offline:</p><ol class="isteps"><li>Tap the browser menu <b>⋮</b> (top right).</li><li>Choose <b>Install app</b> or <b>Add to Home screen</b>.</li></ol><div class="row"><button class="btn go" id="iLater">Got it</button></div>`;
  const later=()=>{try{localStorage.setItem('ca.installLater',String(Date.now()))}catch(_){}sheet.classList.add('out');setTimeout(()=>sheet.remove(),300)};
  const l=sheet.querySelector('#iLater');if(l)l.onclick=later;
  const ins=sheet.querySelector('#iInstall');if(ins)ins.onclick=async()=>{deferred.prompt();const c=await deferred.userChoice.catch(()=>null);deferred=null;if(c&&c.outcome==='accepted'){sheet.remove()}else later()}}
 setTimeout(()=>{sheet=document.createElement('div');sheet.className='isheet';sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label','Install Chess Academy');
  sheet.innerHTML=`<div class="ihead"><span class="stile cg-wrap"><i></i><i></i><i></i><i></i><piece class="knight white"></piece></span><b>Get the Chess Academy app</b></div><div class="ibody"></div>`;
  document.body.appendChild(sheet);fill()},3600);// after the intro animation
})();
