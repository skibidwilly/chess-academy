// Access code. The app only starts after the right code is entered once on a device.
// Only a SHA-256 hash of the code is stored here. Change the code with: node tools/set-code.js NEWCODE
// Note: everything runs on the device, so this keeps casual visitors out; it is not strong security.
(function(){
 const CA=window.CA,SALT='chess-academy-v1:',HASH='1bc0da1d66312d5542cdb2dbd9aa5e214d0f6bb63b0f84d236f6c4b5d75a5168';
 if(document.documentElement.classList.contains('gated'))return;// computer browser: phone-only screen instead
 try{if(localStorage.getItem('ca.unlock')===HASH)return}catch(_){}
 const realStart=CA.start;CA.start=()=>{};document.documentElement.classList.add('locked');
 const box=document.createElement('div');box.className='lock';box.setAttribute('role','main');
 box.innerHTML=`<form class="lock-box" autocomplete="off"><div class="gate-tile cg-wrap"><i></i><i></i><i></i><i></i><piece class="knight white"></piece></div>
  <h1>Chess Academy</h1><p>Enter your access code to start.</p>
  <input id="lockCode" maxlength="12" inputmode="text" autocapitalize="characters" spellcheck="false" aria-label="Access code" placeholder="CODE">
  <button class="btn go big" type="submit">Unlock</button><p class="msg" id="lockMsg" aria-live="polite"></p></form>`;
 document.body.appendChild(box);
 const inp=box.querySelector('#lockCode'),msg=box.querySelector('#lockMsg');setTimeout(()=>inp.focus(),300);
 let fails=0,waitUntil=0;
 const sha=async t=>{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')};
 box.querySelector('form').onsubmit=async e=>{e.preventDefault();
  if(Date.now()<waitUntil){msg.textContent=`Too many tries. Wait ${Math.ceil((waitUntil-Date.now())/1000)} seconds.`;return}
  const h=await sha(SALT+inp.value.trim().toUpperCase());
  if(h===HASH){try{localStorage.setItem('ca.unlock',HASH)}catch(_){}box.classList.add('out');document.documentElement.classList.remove('locked');setTimeout(()=>box.remove(),400);realStart();return}
  fails++;if(fails>=5){waitUntil=Date.now()+30000;fails=0}msg.textContent="That code isn't right.";msg.className='msg bad';inp.select();
  box.querySelector('.lock-box').animate([{transform:'translateX(-8px)'},{transform:'translateX(8px)'},{transform:'none'}],{duration:300})};
})();
