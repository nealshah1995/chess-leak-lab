/* ---------- navigation and actions ---------- */
function route(){let v=(location.hash||'').slice(1);if(!v)v=G.length?'home':'setup';if(!$('#v-'+v))v='overview';$$('section.view.on').forEach(s=>{if(s.id!=='v-'+v)BOARDS.forEach(b=>{if(s.contains(b.el))b.park()})});$$('section.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));let title='';$$('.snav a[data-v]').forEach(a=>{const on=a.dataset.v===v;a.classList.toggle('on',on);if(on){a.setAttribute('aria-current','page');title=a.querySelector('span').textContent}else a.removeAttribute('aria-current')});$('#pgTitle').textContent=title||({lpz:'Themed puzzles',scan:'Blunder-check drill',eplay:'Endgame play-out',repeats:'Repeated mistakes',admin:'Admin'})[v]||'';$('#snav').classList.remove('open');$('#menuBtn').setAttribute('aria-expanded','false');window.scrollTo(0,0);
 setTimeout(()=>{BOARDS.forEach(b=>{if(b.el.closest('section.view.on'))b.redraw()});const nv={games:GNAV,spar:SNAV,repertoire:RNAV,train:TNAV}[v];if(nv)ACTIVE_NAV=nv},0);if(v==='overview'&&R&&R.A.length)drawMoveChart();if(v==='home')renderHome();if(v==='lab')setTimeout(()=>LNAV.go(LNAV.i),30);if(v==='repertoire'&&!$('#rpCat').hidden)renderRepCatalog()}
$('#menuBtn').onclick=()=>{const o=$('#snav').classList.toggle('open');$('#menuBtn').setAttribute('aria-expanded',String(o))};
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#snav').classList.remove('open')});
function navInfo(){const A=G.filter(g=>g.ev).length;$('#acct').innerHTML=`<b>${esc(USER||'You')}</b><span>${fmt(G.length)} games from ${esc(SITE_NAME())}</span><span>${fmt(A)} analyzed</span>`;
 const setC=(id,n,cls)=>{const el=$('#c-'+id);if(!el)return;el.hidden=!n;el.textContent=fmt(n);el.classList.toggle('due',!!cls)};
 setC('train',R&&R.A.length?filterDrills('all','m').filter(d=>(srs[d.key]?.due||0)<=Date.now()).length:0);setC('games',A);const due=REPL.filter(isDue).length;setC('repertoire',due,true)}
addEventListener('hashchange',route);route();
document.addEventListener('click',e=>{const t=e.target.closest('[data-train],[data-drill],tr[data-op]');if(!t)return;
 if(t.dataset.op){opDetail(t.dataset.op);$('#opDetail').scrollIntoView({behavior:'smooth',block:'start'});return}
 if(t.dataset.train){const v=t.dataset.train;const sel=$('#tSrc');if(![...sel.options].some(o=>o.value===v))sel.insertAdjacentHTML('beforeend',`<option value="${esc(v)}">${esc(v.replace(/^\w+:/,'').replace(/^[wb]:/,''))}</option>`);sel.value=v;buildDrills();location.hash='#train';return}
 if(t.dataset.drill){$('#tSrc').value='all';buildDrills();const i=T.items.findIndex(d=>d.key===t.dataset.drill);if(i<0){const d=R.drills.find(x=>x.key===t.dataset.drill);if(d){T.items.unshift(d);T.i=0}}else T.i=i;showDrill();location.hash='#train'}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('tr[data-op]'))opDetail(e.target.dataset.op)});

let USER='',SITE='chesscom';const SITE_NAME=()=>SITE==='lichess'?'Lichess':'Chess.com';
function prog(t,f){const w=Math.round(Math.min(1,f||0)*100)+'%';$('#prog').classList.add('on');$('#progT').textContent=t;$('#progB').style.width=w;$('#tbProg').hidden=false;$('#tbT').textContent=t;$('#tbT').title=t;$('#tbB').style.width=w;clearTimeout(prog.h);if(/^(Done|Stopped|Restored)/.test(t))prog.h=setTimeout(()=>{$('#tbProg').hidden=true},8000)}
function busy(on){$('#go').disabled=on;$('#stop').hidden=!on;$('#stop2').hidden=!on}
async function libs(){if(window.Chess)CHESS_OK=true;if(CHESS_OK)return;for(const u of CHESSJS){try{await loadScript(u);if(window.Chess){CHESS_OK=true;return}}catch(e){}}throw new Error('Could not load the chess library. Check your internet connection.')}
async function runAnalysis(){S=readSettings();const list=pickForAnalysis();if(!list.length)return;busy(true);stopFlag=false;
 const asked=S.anAll?G.length:S.nAn;try{prog(`Starting ${engLabel(engDef(engPick()||'sf17l'))} (${Math.min(poolSize(),list.length)} engine${poolSize()>1?'s':''} in parallel) on ${fmt(list.length)} games${asked>list.length?`, all that matched (you asked for ${fmt(asked)})`:''}…`,0);await analyzeAll(list,S.depth,prog);prog(stopFlag?`Stopped. ${G.filter(g=>g.ev).length} games analyzed; press the button again to continue.`:`Done. ${list.length} games analyzed at depth ${S.depth} by ${ENGNAME}.`,1);if($('#anRedo')&&$('#anRedo').checked){$('#anRedo').checked=false;S.redo=false}}
 catch(e){console.error(e&&e.stack||e);prog('The analysis could not start: '+e.message,0)}busy(false);renderAll()}
async function ingest(raw,user,site,label){const p=prepGames(raw,user);if(!p.games.length)throw new Error(`No games found where ${user||'one player'} played. Check the username and filters.`);G=p.games;USER=p.user;SITE=site;
 await IDB.set('last',{raw,user:p.user,site,sig:fetchSig(S)});savePrep();LS.set('lastsync',Date.now());await attachCached(G);prog(!S.all&&G.length<S.n?`${label}: only ${fmt(G.length)} games match your date range and filters (you asked for up to ${fmt(S.n)}). Widen the dates or filters to get more.`:`${label}: ${fmt(G.length)} games match your filters.`,1);upd();T.items=[];renderAll();location.hash='#home';route()}
$('#setup').addEventListener('submit',async e=>{e.preventDefault();S=readSettings();LS.set('settings',S);$('#fallback').classList.remove('on');
 if(!S.user){$('#user').focus();return}if(!S.tc.length){prog('Pick at least one time control.',0);return}
 busy(true);stopFlag=false;try{await libs();
  const same=G.length&&LAST_SIG===fetchSig(S);
  if(!same){prog('Contacting '+(S.site==='lichess'?'Lichess':'Chess.com')+'…',0);const raw=S.site==='lichess'?await fetchLichess(S.user,S,prog):await fetchChesscom(S.user,S,prog);LAST_SIG=fetchSig(S);await ingest(raw,S.user,S.site,'Downloaded')}
  busy(false);await runAnalysis()}
 catch(err){busy(false);const blocked=err instanceof TypeError;prog(blocked?'Could not reach the site.':err.message,0);
  if(blocked){const u=encodeURIComponent(S.user);const now=new Date();const ym=`${now.getFullYear()}/${String(now.getMonth()+1).padStart(2,'0')}`;
   $('#fallback').innerHTML=`This page couldn't reach ${S.site==='lichess'?'Lichess':'Chess.com'}. If you're viewing it inside Claude, the preview blocks outside connections: open the downloaded <b>chess-leak-lab.html</b> file in Chrome instead and everything works. Or download your games as a PGN and load it with the button above: ${S.site==='lichess'?`<a href="https://lichess.org/api/games/user/${u}?max=${S.n}&clocks=true&opening=true" target="_blank" rel="noopener">lichess.org/api/games/user/${esc(S.user)}</a>`:`<a href="https://api.chess.com/pub/player/${u.toLowerCase()}/games/${ym}/pgn" target="_blank" rel="noopener">this month's games</a> (change the month in the address for older ones), or Chess.com › Archive › Download`}.`;$('#fallback').classList.add('on')}}});
let LAST_SIG='';
$('#stop').onclick=$('#stop2').onclick=()=>{stopFlag=true;prog('Stopping after the current game…',0)};
$('#pgnFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{await libs();S=readSettings();const raw=parsePGN(await f.text());const site=raw[0]?.site||'chesscom';const kept=raw.filter(g=>keepGame(g,S));await ingest(S.all?kept:kept.slice(0,S.n),S.user,site,'Loaded '+f.name);if(!S.user)$('#user').value=USER;await runAnalysis()}catch(err){prog(err.message,0)}e.target.value=''};

(async()=>{await checkStore();try{const prep=await loadPrep();
 const last=prep?null:await IDB.get('last');if(prep||(last&&last.raw&&last.raw.length)){
  $('#acct').innerHTML='<b>Loading your saved games…</b><span>One moment</span>';const hb=$('#hmBody');if(hb)hb.innerHTML='<div class="welcome"><h2>Loading your saved games…</h2><p class="mut">Your games and their analysis are being read from this device.</p></div>';if(!location.hash){location.hash='#home';route()}
  await libs();await new Promise(r=>setTimeout(r,30));
  const p=prep?{games:prep.games,user:prep.user}:prepGames(last.raw,last.user);if(p.games.length){G=p.games;USER=p.user;SITE=prep?prep.site:last.site;LAST_SIG=(prep?prep.sig:last.sig)||'';if(!prep)savePrep();await attachCached(G);await memoLoad(G);upd();renderAll();prog(`Restored ${G.length} games for ${USER} from last time (${G.filter(g=>g.ev).length} analyzed). Press the button to refresh or continue.`,G.filter(g=>g.ev).length/Math.max(1,Math.min(S.nAn,G.length)));route()}}}catch(e){console.error('restore failed',e&&e.stack||e)}})();
