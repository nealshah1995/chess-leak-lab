/* ---------- engine ---------- */
function engWant(){const v=typeof S!=='undefined'&&S&&S.eng;return v&&v!=='auto'&&engDef(v)?v:'sf17l'}
function engPick(){const i=ENGS.findIndex(e=>e.id===engWant());const E=ENGS.slice(Math.max(0,i)).find(e=>!ENGFAIL.has(e.id));return E?E.id:null}
// Big downloads (engine networks, the Maia model) are fetched once, kept in IndexedDB and handed to workers as blob URLs.
const BIN=new Map();
function fetchBin(key,urls,onp,type){if(BIN.has(key))return BIN.get(key);const p=(async()=>{let b=null;try{b=await IDB.get('bin:'+key)}catch(e){}if(b&&b.size)return b;let err=null;
  for(const u of urls){try{const r=await fetch(u);if(!r.ok)throw new Error('HTTP '+r.status);const tot=+r.headers.get('content-length')||0;if(!r.body)b=await r.blob();else{const rd=r.body.getReader(),ch=[];let got=0;for(;;){const{done,value}=await rd.read();if(done)break;ch.push(value);got+=value.length;onp&&onp(got,tot)}b=new Blob(ch,{type:type||'application/octet-stream'})}
    try{await IDB.set('bin:'+key,b)}catch(e){}return b}catch(e){err=e}}
  throw err||new Error('download failed')})();BIN.set(key,p);p.catch(()=>BIN.delete(key));return p}
function engBlobs(E){if(E._bl)return E._bl;const got=[],mb=E.mb,n=E.parts||1;const onp=i=>g=>{got[i]=g;const t=got.reduce((s,x)=>s+(x||0),0)/1048576;if(mb>=20&&typeof prog==='function')prog(`Downloading ${engLabel(E)}: ${t.toFixed(0)} of ${mb} MB. This happens once; it is then saved on this device.`,Math.min(1,t/mb))};
 E._bl=Promise.all(Array.from({length:n},(_,i)=>fetchBin(E.id+':'+i,[E.parts?E.wasm.replace(/\.wasm$/,`-part-${i}.wasm`):E.wasm],onp(i),'application/wasm'))).then(bl=>bl.map(b=>URL.createObjectURL(b)));E._bl.catch(()=>{E._bl=null});return E._bl}
let ENGFELL='';function engFell(from,to){const k=from+'>'+to;if(ENGFELL===k)return;ENGFELL=k;if(typeof toast==='function')toast(to?`${engLabel(engDef(from))} couldn't load here, so ${engLabel(engDef(to))} is being used.`:'No analysis engine could load. Check your internet connection.');if(typeof renderEngCard==='function')renderEngCard()}
class Engine{constructor(id,strict){this.cb=null;this.info=null;this.strict=!!strict;this.ready=new Promise(r=>{this.rr=r});this._boot(id||engPick())}
 _mk(src,hash){const u=URL.createObjectURL(new Blob([src],{type:'application/javascript'}));return new Worker(hash?u+'#'+hash:u)}
 async _boot(id){const E=engDef(id);if(!E){this.dead=true;this.rr&&this.rr(false);this.rr=null;return}this.id=id;this.mpv=1;let w=null,up=false,gone=false,to=0;const t0=performance.now();
  const fail=()=>{if(up||gone||this.killed)return;gone=true;clearTimeout(to);try{w&&w.terminate()}catch(e){}ENGFAIL.add(id);if(this.cb){const c=this.cb;this.cb=null;c(null)}
   if(this.strict){this.dead=true;this.rr&&this.rr(false);this.rr=null;return}const nx=engPick();engFell(id,nx);this._boot(nx)};
  try{if(E.old){const src=`try{importScripts(${JSON.stringify(SFJS[0])})}catch(e){importScripts(${JSON.stringify(SFJS[1])})}`;try{w=this._mk(src)}catch(e){w=new Worker('data:application/javascript,'+encodeURIComponent(src))}}
   else{const urls=await engBlobs(E);if(this.killed)return;
    const src=`const M=${JSON.stringify(urls)},F=self.fetch.bind(self);self.fetch=function(r,o){try{const u=typeof r==='string'?r:r.url,m=/-part-(\\d+)\\.wasm/.exec(u),k=m?+m[1]:/\\.wasm([?#]|$)/.test(u)?0:-1;if(k>=0&&M[k])return F(M[k]).catch(()=>F(r,o))}catch(e){}return F(r,o)};importScripts(${JSON.stringify(E.js)})`;
    w=this._mk(src,encodeURIComponent(E.wasm))}}catch(e){return fail()}
  this.w=w;w.onmessage=e=>{const l=String(e.data);if(!up&&l==='readyok'){up=true;clearTimeout(to);this.loadMs=performance.now()-t0;ENGOK.add(id);if(!this.strict){ENGID=id;ENGNAME=engLabel(E);if(typeof renderEngCard==='function')setTimeout(renderEngCard,0)}const r=this.rr;this.rr=null;r&&r(true);return}this.on(l)};
  w.onerror=ev=>{if(!up){ev&&ev.preventDefault&&ev.preventDefault();return fail()}if(this.cb){const c=this.cb;this.cb=null;c(null)}};
  to=setTimeout(fail,E.old?45000:90000);
  w.postMessage('uci');w.postMessage('setoption name Hash value 16');w.postMessage('isready')}
 on(l){if(l==='readyok'&&this.rr){this.rr();this.rr=null;return}
  if(l.startsWith('info')&&l.includes(' pv ')){const sc=l.match(/score (cp|mate) (-?\d+)/);const mp=+((l.match(/ multipv (\d+)/)||[0,1])[1]);if(sc){const o={t:sc[1],v:+sc[2],pv:l.split(' pv ')[1].trim().split(' ').slice(0,8)};(this.mps=this.mps||[])[mp-1]=o;if(mp===1)this.info=o;else if(mp===2)this.alt=o}}
  else if(l.startsWith('bestmove')){const b=l.split(' ')[1];const c=this.cb;this.cb=null;if(c)c({...(this.info||{t:'cp',v:0,pv:[]}),best:b,alt:this.alt||null,lines:(this.mps||[]).filter(Boolean)});this.info=null;this.alt=null;this.mps=[]}}
 go(fen,depth,multi){const p=(this.q||Promise.resolve()).then(()=>this._go(fen,depth,multi));this.q=p.catch(()=>{});return p}
 async _go(fen,depth,multi){if(!(await this.ready)||this.dead)return null;return new Promise(res=>{this.cb=res;this.info=null;this.alt=null;this.mps=[];if((multi||1)!==this.mpv){this.mpv=multi||1;this.w.postMessage('setoption name MultiPV value '+this.mpv)}this.w.postMessage('position fen '+fen);this.w.postMessage('go depth '+depth)})}
 kill(){this.killed=true;try{this.w&&this.w.terminate()}catch(e){}if(this.rr){const r=this.rr;this.rr=null;r(false)}}}
function toWhite(r,fen){if(!r)return{c:0,pv:[]};if(r.alt&&r.alt.pv&&r.alt.pv.length){const a=toWhite({...r.alt,best:r.alt.pv[0]},fen);const m=toWhite({...r,alt:null},fen);m.alt={c:a.c,mt:a.mt,b:a.b,pv:a.pv};return m}const s=fen.split(' ')[1]==='w'?1:-1;if(r.t==='mate'){const m=r.v*s;return{c:(m>0?1:-1)*(10000-10*Math.abs(r.v)),mt:m===0?-s:m,b:r.best,pv:r.pv}}return{c:r.v*s,b:r.best,pv:r.pv}}

async function analyzeAll(list,depth,prog){const sc=S.scope||0;let have=0;if(S.redo)for(const g of list)g.ev=null;else for(const g of list){if(g.ev&&hasCached(g,depth,sc)){have++;continue}const ev=await cachedEv(g,depth,sc);if(ev){g.ev=ev;have++}else g.ev=null}
 const todo=list.filter(g=>!g.ev);if(!todo.length){prog(`All ${fmt(list.length)} games were already analyzed: loaded from your saved analysis.`,1);return}
 const first=new Engine();if(!(await first.ready)){first.kill();throw new Error('no analysis engine could load. Check your internet connection and try again.')}
 ANL.on=true;ANL.done=0;ANL.total=todo.length;ANL.have=have;ANL.eta=0;ANL.set=new Set(todo);anTick();const K=Math.min(poolSize(),todo.length);const pool=[first,...Array.from({length:K-1},()=>new Engine())];let next=0,done=0;const t0=Date.now();let lastR=0,costR=0;
 prog(`${have?`Loaded ${fmt(have)} saved games instantly, `:''}analyzing ${fmt(todo.length)} new game${todo.length>1?'s':''}…`,have/list.length);
 async function worker(e){while(!stopFlag&&next<todo.length){const g=todo[next++];const key=`ev:${g.site}:${g.id}:${depth}`+(sc?':s'+sc:'');const lim=sc?Math.min(g.fens.length,sc+1):g.fens.length;
   const ev=[];for(let i=0;i<lim;i++){if(stopFlag)return;const f=g.fens[i];if(i===g.fens.length-1&&g.end){const s=f.split(' ')[1]==='w'?1:-1;ev.push(g.end==='mate'?{c:-s*10000,mt:-s}:{c:0});continue}ev.push(toWhite(await e.go(f,depth),f))}
   await IDB.set(key,ev);addIdx(key);anDirty(key);g.ev=ev;done++;utBump('g');const el=(Date.now()-t0)/done;ANL.done=done;ANL.eta=el*(todo.length-done);ANL.set.delete(g);anTick(g);prog(`${have?`${fmt(have)} saved + `:''}${fmt(done)} of ${fmt(todo.length)} new games analyzed, about ${Math.max(1,Math.round(el*(todo.length-done)/60000))} min left`,(have+done)/list.length);
   // the report is rebuilt as results come in, but never more than about a tenth of the time, however big the library is
   if(Date.now()-lastR>Math.max(4000,costR*10)){const t=Date.now();renderAll();costR=Date.now()-t;lastR=Date.now()}}}
 try{await Promise.all(pool.map(worker))}finally{pool.forEach(e=>e.kill());ANL.on=false;ANL.set=new Set();anTick();if(CLD)CLD.an(null,true);renderStore()}}

