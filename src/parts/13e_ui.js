/* ---------- interface: setup steps, theme, quick search, shortcuts, phone tab bar ---------- */
const UIC=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${{home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',rv:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',pz:'<path d="M10 3h4v3a2 2 0 1 0 0 4v4h-3a2 2 0 1 1-4 0H3v-4a2 2 0 1 0 0-4V3z"/>',op:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',auto:'<circle cx="12" cy="12" r="9"/><path d="M12 3v18" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',kb:'<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>'}[k]}</svg>`;

/* setup in three steps */
(function(){const form=$('#setup');const fs=[...form.querySelectorAll('fieldset')];const f1=fs[0],f2=fs[1];
 const a=document.createElement('fieldset');a.innerHTML='<legend>Your account</legend>';a.appendChild(f1.querySelector('.seg'));a.appendChild($('#user').closest('label'));
 a.insertAdjacentHTML('beforeend','<p class="hint2">Your games are downloaded straight from Chess.com or Lichess with their free public APIs. Nothing is uploaded anywhere.</p>');
 f1.querySelector('legend').textContent='Which games';f2.querySelector('legend').textContent='Analysis';form.insertBefore(a,f1);
 const steps=[a,f1,f2];const names=['Account','Which games','Analysis'];
 form.insertAdjacentHTML('afterbegin',`<div class="stepper" role="tablist" aria-label="Setup steps">${names.map((n,i)=>`<button type="button" role="tab" data-st="${i}"><span class="sn">${i+1}</span>${n}</button>`).join('')}</div><p class="ssum" id="ssum"></p>`);
 const acts=form.querySelector('.acts');acts.insertAdjacentHTML('afterbegin','<button type="button" class="btn" id="stBack">Back</button><button type="button" class="btn" id="stNext">Next</button>');
 let cur=0;const show=i=>{cur=Math.max(0,Math.min(2,i));steps.forEach((f,j)=>f.classList.toggle('on',j===cur));$$('.stepper button').forEach((b,j)=>{b.classList.toggle('on',j===cur);b.classList.toggle('dn',j<cur);b.setAttribute('aria-selected',j===cur)});$('#stBack').hidden=cur===0;$('#stNext').hidden=cur===2;sumUp()};
 $('.stepper').onclick=e=>{const b=e.target.closest('[data-st]');if(b)show(+b.dataset.st)};$('#stBack').onclick=()=>show(cur-1);$('#stNext').onclick=()=>{if(cur===0&&!$('#user').value.trim()){$('#user').focus();toast('Enter your username first');return}show(cur+1)};
 form.addEventListener('change',sumUp);form.addEventListener('input',sumUp);show(G.length?2:0)})();
function sumUp(){const s=_read(),pre={all:'All time','30':'Last 30 days','90':'Last 3 months','180':'Last 6 months','365':'Last 12 months',ytd:'This year',custom:`${s.from||'…'} to ${s.to||'…'}`}[s.pre];
 $('#ssum').innerHTML=s.user?`<b>${esc(s.user)}</b> on ${s.site==='lichess'?'Lichess':'Chess.com'}, ${esc(pre)}, ${s.all?'every game':'up to '+fmt(s.n)+' games'}, ${esc(s.tc.join(', '))}, analyze ${s.anAll?'all':fmt(s.nAn)} at depth ${s.depth}`:'Start with your username.'}

/* theme */
function applyThemeMode(){const m=LS.get('theme','auto');if(m==='auto')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=m;const b=$('#themeBtn');if(b)b.innerHTML=`${UIC(m==='dark'?'moon':m==='light'?'sun':'auto')}<span>${m==='auto'?'Theme: match system':m==='dark'?'Theme: dark':'Theme: light'}</span>`}
$('.nset').insertAdjacentHTML('beforebegin',`<button type="button" class="nset nt" id="themeBtn"></button><button type="button" class="nset nt" id="kbBtn">${UIC('kb')}<span>Keyboard shortcuts</span></button>`);
$('#themeBtn').onclick=()=>{const m=LS.get('theme','auto');const nx={auto:'light',light:'dark',dark:'auto'}[m];LS.set('theme',nx);applyThemeMode();toast(nx==='auto'?'Theme follows your system':`${nx[0].toUpperCase()+nx.slice(1)} theme`)};applyThemeMode();

/* quick search (Ctrl/Cmd+K) */
$('#pgTitle').insertAdjacentHTML('afterend',`<button type="button" class="qbtn" id="qBtn" aria-label="Search">${UIC('search')}<span>Search</span><kbd>Ctrl K</kbd></button>`);
document.body.insertAdjacentHTML('beforeend',`<div id="qOv" hidden><div class="qbox" role="dialog" aria-modal="true" aria-label="Search"><input id="qIn" placeholder="Search pages, openings, games, lessons…" autocomplete="off" spellcheck="false"><div id="qList" role="listbox"></div><p class="note" style="margin:6px 4px 0">↑ ↓ to move, Enter to open, Esc to close</p></div></div>
<div id="kbOv" hidden><div class="qbox" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts"><div class="hrow"><h3 style="margin:0">Keyboard shortcuts</h3><button class="btn sm" id="kbClose" type="button">Close</button></div><table class="kbt"><tbody>
<tr><td><kbd>Ctrl</kbd> <kbd>K</kbd> or <kbd>/</kbd></td><td>Search anything</td></tr><tr><td><kbd>←</kbd> <kbd>→</kbd></td><td>Previous / next move in any move list</td></tr><tr><td><kbd>Home</kbd> <kbd>End</kbd></td><td>First / last move</td></tr><tr><td><kbd>N</kbd></td><td>Next key moment (game breakdown)</td></tr><tr><td><kbd>H</kbd></td><td>Hint (puzzles and sparring)</td></tr><tr><td><kbd>F</kbd></td><td>Flip the board (opening trainer)</td></tr><tr><td><kbd>G</kbd> then <kbd>H</kbd> / <kbd>R</kbd> / <kbd>P</kbd> / <kbd>O</kbd> / <kbd>S</kbd></td><td>Go to Home, Review, Puzzles, Opening trainer, Spar</td></tr><tr><td><kbd>?</kbd></td><td>This list</td></tr><tr><td><kbd>Esc</kbd></td><td>Close any panel</td></tr></tbody></table></div></div>`);
let QI=[],qSel=0;
function qItems(){const it=[];$$('.snav a[data-v]').forEach(a=>{if(!a.hidden)it.push({g:'Go to',t:a.querySelector('span').textContent,f:()=>location.hash='#'+a.dataset.v})});
 it.push({g:'Do',t:"Start today's puzzle session",f:()=>startDaily()},{g:'Do',t:'Analyze more games',f:()=>$('#hmMore')?$('#hmMore').click():location.hash='#setup'},{g:'Do',t:'Board settings',f:openSettings},{g:'Do',t:'Switch theme',f:()=>$('#themeBtn').click()},{g:'Do',t:'Download a backup of my analysis',f:exportAll},{g:'Do',t:'Keyboard shortcuts',f:()=>kb(true)});
 for(const o of REP)it.push({g:'Opening course',t:`${o.name} (as ${sideN(o.side)})`,f:()=>openCourse(o.id)});
 for(const[id,t]of Object.entries(VT))it.push({g:'Lesson',t:t.t,f:()=>{const b=document.createElement('button');b.dataset.vid=id;document.body.appendChild(b);b.click();b.remove()}});
 for(const g of G.slice().sort((a,b)=>b.ts-a.ts).slice(0,400))it.push({g:'Review game',t:`${g.res==='W'?'Won':g.res==='L'?'Lost':'Drew'} vs ${g.oppName}, ${g.fam}, ${g.date}`,f:()=>{location.hash='#games';setTimeout(()=>{gameReport(g);setGTab('coach')},60)}});return it}
function qRender(){const q=$('#qIn').value.toLowerCase().trim().split(/\s+/).filter(Boolean);const all=qItems();QI=(q.length?all.filter(x=>q.every(w=>(x.g+' '+x.t).toLowerCase().includes(w))):all.filter(x=>x.g!=='Review game'||all.indexOf(x)<all.findIndex(y=>y.g==='Review game')+5)).slice(0,14);qSel=Math.min(qSel,Math.max(0,QI.length-1));
 $('#qList').innerHTML=QI.map((x,i)=>`<button type="button" class="qi${i===qSel?' on':''}" data-qi="${i}" role="option" aria-selected="${i===qSel}"><span class="qg">${esc(x.g)}</span>${esc(x.t)}</button>`).join('')||'<p class="mut" style="padding:10px">Nothing matches.</p>'}
function qOpen(){$('#qOv').hidden=false;$('#qIn').value='';qSel=0;qRender();$('#qIn').focus()}
function qClose(){$('#qOv').hidden=true}
function qGo(i){const x=QI[i];qClose();if(x)x.f()}
function kb(on){$('#kbOv').hidden=!on;if(on)$('#kbClose').focus()}
$('#qBtn').onclick=qOpen;$('#qIn').oninput=()=>{qSel=0;qRender()};$('#qList').onclick=e=>{const b=e.target.closest('[data-qi]');if(b)qGo(+b.dataset.qi)};$('#kbBtn').onclick=()=>kb(true);$('#kbClose').onclick=()=>kb(false);
$('#qOv').addEventListener('click',e=>{if(e.target.id==='qOv')qClose()});$('#kbOv').addEventListener('click',e=>{if(e.target.id==='kbOv')kb(false)});
$('#qIn').addEventListener('keydown',e=>{if(e.key==='ArrowDown'){qSel=Math.min(QI.length-1,qSel+1);qRender();e.preventDefault()}else if(e.key==='ArrowUp'){qSel=Math.max(0,qSel-1);qRender();e.preventDefault()}else if(e.key==='Enter'){qGo(qSel);e.preventDefault()}});
let gPend=0;
document.addEventListener('keydown',e=>{const typing=/input|select|textarea/i.test(e.target.tagName);
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('#qOv').hidden?qOpen():qClose();return}
 if(e.key==='Escape'){qClose();kb(false);return}if(typing||e.ctrlKey||e.metaKey||e.altKey)return;
 const v=(location.hash||'#home').slice(1);
 if(gPend&&Date.now()-gPend<1200){gPend=0;const m={h:'home',r:'games',p:'train',o:'repertoire',s:'spar',l:'overview',v:'videos'}[e.key.toLowerCase()];if(m){location.hash='#'+m;e.preventDefault()}return}
 if(e.key==='/'){e.preventDefault();qOpen()}else if(e.key==='?'){kb(true)}else if(e.key.toLowerCase()==='g'){gPend=Date.now()}
 else if(e.key.toLowerCase()==='n'&&v==='games'){const b=$('#gNk');if(b&&!b.disabled)b.click()}
 else if(e.key.toLowerCase()==='h'){const b=v==='spar'?$('#sHint'):v==='train'?$('#tHint'):null;if(b)b.click()}
 else if(e.key.toLowerCase()==='f'&&v==='repertoire'&&!$('#rpCourse').hidden)$('#rFlip').click()});

/* phone tab bar */
document.body.insertAdjacentHTML('beforeend',`<nav class="tabbar" aria-label="Main"><a href="#home" data-tb="home">${UIC('home')}<span>Home</span></a><a href="#games" data-tb="games">${UIC('rv')}<span>Review</span></a><a href="#train" data-tb="train">${UIC('pz')}<span>Puzzles</span></a><a href="#repertoire" data-tb="repertoire">${UIC('op')}<span>Openings</span></a><button type="button" id="tbMenu">${UIC('menu')}<span>More</span></button></nav>`);
$('#tbMenu').onclick=()=>$('#menuBtn').click();
addEventListener('hashchange',()=>{const v=(location.hash||'#home').slice(1);$$('.tabbar a').forEach(a=>a.classList.toggle('on',a.dataset.tb===v))});
