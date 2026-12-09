/* ---------- saved analysis: index, reuse, backup ---------- */
const CACHE=new Map();let STORE_OK=null;
function idxKey(k){const p=k.split(':');const t=p[0];if(t!=='ev'&&t!=='rv')return null;let sc=0,d=12;if(t==='ev'){if(/^s\d+$/.test(p[p.length-1]))sc=+p.pop().slice(1);d=+p.pop()}const site=p[1],id=p.slice(2).join(':');return{gk:site+':'+id,t,d,sc,k}}
function addIdx(k){const x=idxKey(k);if(!x)return;let e=CACHE.get(x.gk);if(!e)CACHE.set(x.gk,e=[]);if(!e.some(o=>o.k===k))e.push(x)}
async function loadCacheIndex(){CACHE.clear();for(const k of await IDB.keys())if(typeof k==='string')addIdx(k)}
function bestCacheKey(g,depth,sc){const e=CACHE.get(g.site+':'+g.id);if(!e)return null;const ok=e.filter(o=>o.d>=depth&&(o.t==='rv'||!o.sc||(sc&&o.sc>=sc)));if(!ok.length)return null;ok.sort((a,b)=>(a.sc?1:0)-(b.sc?1:0)||a.d-b.d);return ok[0].k}
const hasCached=(g,depth=S.depth,sc=S.scope||0)=>!!bestCacheKey(g,depth,sc);
async function cachedEv(g,depth=S.depth,sc=S.scope||0){const k=bestCacheKey(g,depth,sc);return k?await IDB.get(k):null}
// Any saved copy counts: the one that meets the current depth setting if there is one, otherwise the deepest saved. Changing the depth never makes saved work disappear.
function anyCacheKey(g,sc){const e=CACHE.get(g.site+':'+g.id);if(!e)return null;const ok=e.filter(o=>o.t==='rv'||!o.sc||(sc&&o.sc>=sc));if(!ok.length)return null;ok.sort((a,b)=>(a.sc?1:0)-(b.sc?1:0)||b.d-a.d);return ok[0].k}
async function attachCached(list){const gs=[],ks=[],sc=S.scope||0;for(const g of list){if(g.ev)continue;const k=bestCacheKey(g,S.depth,sc)||anyCacheKey(g,sc);if(k){gs.push(g);ks.push(k)}}const vs=await IDB.many(ks);let n=0;vs.forEach((ev,i)=>{if(ev){gs[i].ev=ev;n++}});return n}
// The prepared game list (every position already worked out) is kept so a return visit does not replay every game move by move.
// Stored in pieces of PREP_N games ('prep:0', 'prep:1', ...) with the positions and moves of a game packed into two strings, so thousands of games stay quick to write and read; 'prep' is the manifest and is written last.
// Bump PREP_V whenever prepGames or parsePGN changes what a game looks like.
const PREP_V=2,PREP_N=200;let PREP_Q=Promise.resolve();
function prepPack(g){const o={...g};o.ev=null;for(const k of['rv','ms','msE','msS','cq','C','_pa','sw','mt','dq'])delete o[k];o.fens=g.fens.join('\n');o.mv=g.mv.map(m=>m.san+' '+m.uci+' '+m.cap).join('\n');return o}
function prepOpen(o){o.fens=o.fens.split('\n');o.mv=o.mv?o.mv.split('\n').map(l=>{const[san,uci,cap]=l.split(' ');return{san,uci,cap:cap||'',from:uci.slice(0,2),to:uci.slice(2,4)}}):[];return o}
function savePrep(){const games=G,meta={v:PREP_V,user:USER,site:SITE,sig:LAST_SIG,n:Math.ceil(games.length/PREP_N),len:games.length};
 return PREP_Q=PREP_Q.then(async()=>{try{const old=await IDB.get('prep');await IDB.del('prep');for(let i=0;i<meta.n;i++)await IDB.set('prep:'+i,games.slice(i*PREP_N,(i+1)*PREP_N).map(prepPack));
  for(let i=meta.n;i<(old&&old.n||0);i++)await IDB.del('prep:'+i);if(meta.n)await IDB.set('prep',meta)}catch(e){}})}
async function loadPrep(){try{const m=await IDB.get('prep');if(!(m&&m.v===PREP_V&&m.n))return null;const parts=await IDB.many(Array.from({length:m.n},(_,i)=>'prep:'+i));if(parts.some(p=>!Array.isArray(p)))return null;
  const games=[];for(const p of parts)for(const o of p)games.push(prepOpen(o));return games.length&&games.length===m.len?{...m,games}:null}catch(e){return null}}
async function checkStore(){try{STORE_OK=(await IDB.set('__t',Date.now()))&&!!(await IDB.get('__t'))}catch(e){STORE_OK=false}try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}await loadCacheIndex();renderStore()}
function renderStore(){const el=$('#storeCard');if(!el)return;const n=[...CACHE.values()].filter(e=>e.some(o=>o.t==='ev')).length,r=[...CACHE.values()].filter(e=>e.some(o=>o.t==='rv')).length;
 const ac=CLD&&CLD.anInfo?CLD.anInfo():null,signed=!!(ac&&ac.signed),miss=ac?ac.miss:0;
 el.innerHTML=`<div class="stc"><div><b>Saved analysis</b><p style="margin:2px 0 0">${STORE_OK===false?'<span style="color:#ffb4a8">This browser is not letting the app save analysis, so it will start over each time. Use “Download a backup” after a run and load it next time.</span>':n?`Analysis for ${fmt(n)} game${n===1?' is':'s is'} saved in this browser${signed?' and in your account':''}${r?`, plus ${fmt(r)} full review${r>1?'s':''}`:''}. When you analyze more, only new games are worked on.`:'Nothing saved yet. Every game Stockfish analyzes is saved here, so it never has to be analyzed twice.'}${miss?` Your account holds analysis for ${fmt(miss)} more game${miss===1?'':'s'} that ${miss===1?'is':'are'} not on this device.`:''}</p></div>
 <div class="btns">${miss?'<button type="button" class="btn sm" id="stAcct">Load them onto this device</button>':''}<button type="button" class="btn sm" id="stExp">Download a backup</button><label class="btn sm" style="cursor:pointer">Load a backup<input type="file" id="stImp" accept=".json" hidden></label><button type="button" class="btn sm" id="stClr">${n?(signed?'Clear saved analysis on this device':'Clear saved analysis'):''}</button></div></div>`;
 if(!n)$('#stClr').remove();$('#stExp').onclick=exportAll;$('#stImp').onchange=e=>{if(e.target.files[0])importAll(e.target.files[0]);e.target.value=''};
 const pa=$('#stAcct');if(pa)pa.onclick=()=>{pa.disabled=true;pa.textContent='Loading…';CLD.anPull()};
 // Clearing is for this device. A signed-in account keeps its copy, which can be loaded back with the button above.
 const c=$('#stClr');if(c)c.onclick=async()=>{if(c.dataset.sure){for(const k of await IDB.keys())if(/^(ev|rv):/.test(k))await IDB.del(k);await IDB.del('memo');for(const g of G){g.ev=null;g.rv=null}await loadCacheIndex();renderStore();renderAll();toast(signed?'Cleared on this device. Your account keeps its copy.':'Saved analysis cleared')}else{c.dataset.sure=1;c.textContent=signed?'Click again to clear it on this device':'Click again to clear everything'}}}
async function exportAll(){const data={app:'chess-leak-lab',v:1,saved:new Date().toISOString(),idb:{},ls:{}};for(const k of await IDB.keys())if(typeof k==='string'&&/^(ev|rv|last)/.test(k))data.idb[k]=await IDB.get(k);
 try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith('cll.')&&!/^cll\.(lctok|_ts|acct|cloud)$/.test(k))data.ls[k]=localStorage.getItem(k)}}catch(e){}
 const json=JSON.stringify(data),fname=`chess-leak-lab-backup-${ymd(new Date())}.json`;
 if(window.claude&&window.claude.use){let dl=null;try{dl=await Promise.race([window.claude.use('downloads'),new Promise(r=>setTimeout(()=>r(null),3000))])}catch(e){}if(dl){try{await dl.save({filename:fname,data:json});toast('Backup saved')}catch(e){toast('The backup was not saved')}return}toast('Downloads are not available in this view. Open the app file in Chrome to download a backup.');return}
 const blob=new Blob([json],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fname;document.body.appendChild(a);
 try{a.click();toast('Backup downloaded')}catch(e){toast('This view blocks downloads. Open the app file in Chrome to download a backup.')}setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}
async function importAll(f){try{const d=JSON.parse(await f.text());if(d.app!=='chess-leak-lab')throw new Error('Not a Chess Leak Lab backup');let n=0;for(const[k,v]of Object.entries(d.idb||{})){await IDB.set(k,v);n++}await IDB.del('prep');
 try{for(const[k,v]of Object.entries(d.ls||{})){if(/^cll\.(lctok|_ts|acct|cloud)$/.test(k))continue;localStorage.setItem(k,v);if(k.startsWith('cll.'))LSCH(k.slice(4))}}catch(e){}await loadCacheIndex();if(n)anDirty();if(!G.length&&d.idb.last){const p=prepGames(d.idb.last.raw,d.idb.last.user);G=p.games;USER=p.user;SITE=d.idb.last.site}await attachCached(G);renderStore();renderAll();route();toast(`Backup loaded: ${fmt(n)} saved items`)}catch(e){toast('Could not load that file: '+e.message)}}

// Theme detection per mistake is the slow part of building the report. Its results are remembered on each position (_th, _ch) and kept here between visits.
let MEMO_T=null,MEMO_N=-1,MEMO_AT=0;
// Which evaluation a game's remembered themes belong to: its length and best moves. A game analyzed again at another depth gets fresh themes.
const memoSig=ev=>{let h=ev.length;for(const a of ev){const b=a&&a.b||'';for(let j=0;j<b.length;j++)h=(h*31+b.charCodeAt(j))|0}return h};
function memoNow(){const m={};let n=0;for(const g of G){if(!g.ev)continue;let t=null,c=null;g.ev.forEach((a,i)=>{if(!a)return;if(a._th){(t=t||{})[i]=a._th;n++}if(a._ch){(c=c||{})[i]=a._ch;n++}});if(t||c)m[g.site+':'+g.id]={n:memoSig(g.ev),t,c}}if(n&&n!==MEMO_N){MEMO_N=n;MEMO_AT=Date.now();IDB.set('memo',{v:1,m})}}
// Saved a few seconds after the report settles; during a long analysis run at most once a minute; and when the tab is hidden or closed.
function memoSave(){clearTimeout(MEMO_T);MEMO_T=setTimeout(()=>{if(ANL.on&&Date.now()-MEMO_AT<60000){memoSave();return}memoNow()},5000)}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.length)try{memoNow()}catch(e){}});
async function memoLoad(list){try{const d=await IDB.get('memo');if(!d||d.v!==1)return;let n=0;for(const g of list){const e=g.ev&&d.m[g.site+':'+g.id];if(!e||e.n!==memoSig(g.ev))continue;for(const[k,f]of[['t','_th'],['c','_ch']])if(e[k])for(const i in e[k]){const a=g.ev[i];if(a&&!a[f]){Object.defineProperty(a,f,{value:e[k][i],enumerable:false,configurable:true});n++}}}MEMO_N=n}catch(e){}}
