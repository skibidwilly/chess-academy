// Phones and tablets: a top bar with a menu button turns the sidebar into a slide-in drawer.
// On the website the app also works offline and can be added to the home screen.
(function(){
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
 if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
