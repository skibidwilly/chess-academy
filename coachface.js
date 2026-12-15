// The coach's cartoon face: an SVG drawn from a few choices, with expressions, blinking and talking.
const SKINS=['#ffe0c7','#f6c9a2','#d9a066','#a8693f','#6e4128'];
const HAIR_COLORS=['#1f1a17','#4a3121','#8a5a2b','#c98b3c','#e6c27a','#b23a2a','#9aa0a6'];
const SHIRTS=['#5f9b3c','#2f6fb3','#c2410c','#7c3aed','#0f766e','#1f2937','#db2777'];
const BACKS=['#e8f1e1','#e3edf9','#fdecd8','#efe6fb','#fde8ee','#eef0f2'];
const HAIRS=[['short','Short'],['long','Long'],['bun','Bun'],['curly','Curly'],['spiky','Spiky'],['bald','Bald']];
const COACH_PRESETS={
 sam:{voice:'ryan',name:'Coach Sam',skin:1,hair:'short',hairColor:1,shirt:0,back:0,glasses:false,beard:false,tone:'encouraging'},
 maya:{name:'Coach Maya',skin:2,hair:'long',hairColor:0,shirt:6,back:4,glasses:false,beard:false,tone:'encouraging'},
 otto:{name:'Coach Otto',skin:0,hair:'spiky',hairColor:4,shirt:1,back:1,glasses:true,beard:true,tone:'direct'},
 iris:{name:'Coach Iris',skin:3,hair:'curly',hairColor:0,shirt:3,back:3,glasses:false,beard:false,tone:'encouraging'},
 blitz:{voice:'bryce',name:'Coach Blitz',skin:2,hair:'spiky',hairColor:5,shirt:3,back:3,glasses:false,beard:false,headset:true,tone:'hype'},
 gus:{name:'Coach Gus',skin:4,hair:'bald',hairColor:6,shirt:5,back:5,glasses:true,beard:true,tone:'direct'}};

const shade=(hex,k)=>{const n=parseInt(hex.slice(1),16);const c=[n>>16,(n>>8)&255,n&255].map(v=>Math.max(0,Math.min(255,Math.round(v*k))));return'#'+c.map(v=>v.toString(16).padStart(2,'0')).join('')};

/* expr: neutral | happy | excited | think | worried | shocked */
function coachFace(c,expr='neutral'){
 const skin=SKINS[c.skin]||SKINS[1],skinD=shade(skin,.86),hair=HAIR_COLORS[c.hairColor]||HAIR_COLORS[0],shirt=SHIRTS[c.shirt]||SHIRTS[0],back=BACKS[c.back]||BACKS[0];
 const hb={
  short:`<path d="M52 92c-4-36 18-58 48-58s53 22 48 58c-6-18-16-28-26-30-16 6-38 6-56 2-8 6-12 16-14 28z" fill="${hair}"/>`,
  long:`<path d="M46 96c-6-40 16-66 54-66s60 26 54 66l6 62c-10 6-22 8-30 6l-4-62c-8-16-14-24-26-28-14 8-34 10-52 8-4 8-6 16-6 24l-4 58c-8 2-20 0-28-6z" fill="${hair}"/>`,
  bun:`<circle cx="100" cy="26" r="17" fill="${hair}"/><path d="M52 92c-4-36 18-58 48-58s53 22 48 58c-8-20-22-32-48-32S60 72 52 92z" fill="${hair}"/>`,
  curly:`<g fill="${hair}">${[[58,74,15],[70,52,16],[90,40,17],[112,40,17],[132,52,16],[143,74,15],[100,52,16],[80,60,12],[121,60,12]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`,
  spiky:`<path d="M52 90l-2-28 14 10 4-30 16 20 12-30 10 28 16-24 6 30 16-12-2 34c-10-16-26-24-46-24s-34 8-44 26z" fill="${hair}"/>`,
  bald:`<path d="M52 98c-2-12 0-20 4-26 2 10 4 18 4 28zM148 98c2-12 0-20-4-26-2 10-4 18-4 28z" fill="${hair}"/>`}[c.hair]||'';
 const backHair=c.hair==='long'?hb:'',frontHair=c.hair==='long'?`<path d="M54 90c2-30 20-50 46-50s44 20 46 50c-10-18-24-28-46-28S64 72 54 90z" fill="${hair}"/>`:hb;
 // eyebrows, eyes and mouth per expression
 const E={
  neutral:{bl:'M70 74 q10-5 20 0',br:'M110 74 q10-5 20 0',m:'M88 128 q12 6 24 0',open:false},
  happy:{bl:'M69 72 q11-8 22-1',br:'M109 71 q11-7 22 1',m:'M84 124 q16 16 32 0',open:false},
  excited:{bl:'M68 68 q11-10 22-2',br:'M110 66 q11-8 22 2',m:'M82 120 q18 28 36 0z',open:true},
  think:{bl:'M70 76 q10-2 20 1',br:'M110 70 q10-6 20 0',m:'M92 128 q10-3 18 2',open:false},
  worried:{bl:'M70 78 q10-2 20-8',br:'M110 70 q10 2 20 8',m:'M88 132 q12-8 24 0',open:false},
  shocked:{bl:'M68 66 q11-9 22-2',br:'M110 64 q11-7 22 2',m:'M93 124 a7 9 0 1 0 14 0 a7 9 0 1 0 -14 0',open:true}}[expr]||{};
 const mouth=E.open?`<path d="${E.m}" fill="#7a2a2a" stroke="#5a1f1f" stroke-width="2.5" stroke-linejoin="round"/>${expr==='excited'?'<path d="M90 121h20" stroke="#fff" stroke-width="4"/>':''}`:`<path d="${E.m}" fill="none" stroke="#5a1f1f" stroke-width="4" stroke-linecap="round"/>`;
 const eyes=expr==='happy'||expr==='excited'
  ?`<path d="M72 94 q8-8 16 0M112 94 q8-8 16 0" fill="none" stroke="#2a1d17" stroke-width="4" stroke-linecap="round"/>`
  :`<g class="eyes"><ellipse cx="80" cy="93" rx="${expr==='shocked'?8:6.5}" ry="${expr==='shocked'?9:7.5}" fill="#fff"/><ellipse cx="120" cy="93" rx="${expr==='shocked'?8:6.5}" ry="${expr==='shocked'?9:7.5}" fill="#fff"/><circle cx="${expr==='think'?83:80}" cy="${expr==='think'?90:94}" r="4.2" fill="#2a1d17"/><circle cx="${expr==='think'?123:120}" cy="${expr==='think'?90:94}" r="4.2" fill="#2a1d17"/><circle cx="${expr==='think'?84.5:81.5}" cy="${expr==='think'?88.5:92.5}" r="1.4" fill="#fff"/><circle cx="${expr==='think'?124.5:121.5}" cy="${expr==='think'?88.5:92.5}" r="1.4" fill="#fff"/></g>`;
 const glasses=c.glasses?`<g fill="rgba(255,255,255,.25)" stroke="#2a2a2a" stroke-width="3.5"><rect x="65" y="81" width="30" height="24" rx="9"/><rect x="105" y="81" width="30" height="24" rx="9"/></g><path d="M95 91h10M65 89l-9-3M135 89l9-3" stroke="#2a2a2a" stroke-width="3.5" stroke-linecap="round"/>`:'';
 const beard=c.beard?`<path d="M56 104c2 34 22 52 44 52s42-18 44-52c-6 10-14 16-20 16-6-8-14-10-24-10s-18 2-24 10c-6 0-14-6-20-16z" fill="${hair}"/><path d="M86 128 q14 8 28 0" fill="none" stroke="${shade(hair,.6)}" stroke-width="4" stroke-linecap="round"/>`:'';
 const headset=c.headset?`<g><path d="M48 96 C48 30 152 30 152 96" fill="none" stroke="#1d1f24" stroke-width="9" stroke-linecap="round"/>
  <rect x="38" y="84" width="20" height="32" rx="9" fill="#1d1f24"/><rect x="142" y="84" width="20" height="32" rx="9" fill="#1d1f24"/>
  <rect x="42" y="90" width="7" height="20" rx="3" fill="#7c3aed"/><rect x="151" y="90" width="7" height="20" rx="3" fill="#7c3aed"/>
  <path d="M50 112 q4 22 34 24" fill="none" stroke="#1d1f24" stroke-width="4" stroke-linecap="round"/><circle cx="86" cy="136" r="5" fill="#1d1f24"/></g>`:'';
 const cheeks=expr==='happy'||expr==='excited'?`<ellipse cx="68" cy="112" rx="9" ry="5" fill="#ff8a8a" opacity=".35"/><ellipse cx="132" cy="112" rx="9" ry="5" fill="#ff8a8a" opacity=".35"/>`:'';
 const sweat=expr==='worried'||expr==='shocked'?`<path d="M150 66 q6 10 0 14 q-6-4 0-14z" fill="#8ec5ff"/>`:'';
 const thinkHand=expr==='think'?`<g><path d="M118 150 q4-18 16-20 q10 0 8 12 l-6 14z" fill="${skin}" stroke="${skinD}" stroke-width="2"/></g>`:'';
 return`<svg class="face" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="100" fill="${back}"/>
 <clipPath id="fc${c.skin}${c.hair}"><circle cx="100" cy="100" r="100"/></clipPath><g clip-path="url(#fc${c.skin}${c.hair})">
 ${backHair}
 <path d="M28 210c0-38 30-60 72-60s72 22 72 60z" fill="${shirt}"/><path d="M84 150l16 18 16-18" fill="none" stroke="${shade(shirt,.75)}" stroke-width="5" stroke-linejoin="round"/>
 <rect x="86" y="128" width="28" height="26" rx="10" fill="${skinD}"/>
 <circle cx="53" cy="98" r="10" fill="${skinD}"/><circle cx="147" cy="98" r="10" fill="${skinD}"/>
 <ellipse cx="100" cy="94" rx="47" ry="53" fill="${skin}"/>
 ${frontHair}${beard}${cheeks}
 <path d="${E.bl}" fill="none" stroke="${shade(hair,.9)}" stroke-width="5" stroke-linecap="round"/><path d="${E.br}" fill="none" stroke="${shade(hair,.9)}" stroke-width="5" stroke-linecap="round"/>
 ${eyes}${glasses}${headset}
 <path d="M100 98 q-6 14 0 16" fill="none" stroke="${skinD}" stroke-width="3.5" stroke-linecap="round"/>
 <g class="mouth">${mouth}</g>${sweat}${thinkHand}</g></svg>`}

// Expression for each move rating.
const EXPR_FOR={brilliant:'excited',great:'excited',best:'happy',excellent:'happy',good:'neutral',book:'happy',inaccuracy:'think',mistake:'worried',blunder:'shocked'};
