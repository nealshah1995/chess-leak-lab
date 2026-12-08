/* ---------- engine picker, speed test, Maia (human-like sparring partner) ---------- */
const BENCH=['r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3','r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQ1RK1 w - - 0 7','r2q1rk1/pp2bppp/2n1pn2/3p4/3P1B2/2N1PN2/PP3PPP/R2Q1RK1 w - - 0 10','r1b1k2r/ppppqppp/2n2n2/4p3/1bB1P3/2N2N2/PPPP1PPP/R1BQ1RK1 w kq - 6 6','8/5pk1/6p1/8/3R4/6P1/r4PK1/8 w - - 0 40'];
const fmtDur=s=>s<1.5?'1 second':s<90?`${Math.round(s)} seconds`:s<5400?`${Math.round(s/60)} minutes`:`${(s/3600).toFixed(1)} hours`;
const EDESC={sf17:'The strongest engine that runs in a browser. 79 MB download the first time, then saved on this device. Runs at most 3 at once because of the memory it needs.',
 sf17l:'A smaller network: weaker than the full one but still far beyond any human, and about twice as fast. 7 MB download, saved on this device.',
 sf10:'From 2018, before neural networks: the weakest of the three and, in a browser, by far the slowest. Small (1.5 MB) and loads almost anywhere, so it is the fallback when the others can\'t load.'};
function engPerGame(id){const E=engDef(id);return engMs(id,S.depth)*75/1000/Math.min(threads(),E.pool||99)}
function renderEngCard(){if(!$('#engList'))return;
 for(const E of ENGS){const el=$('#engd-'+E.id);if(!el)continue;const b=ENGB[E.id];
  el.innerHTML=`${EDESC[E.id]} <span class="engt">About ${fmtDur(engPerGame(E.id))} per game at depth ${S.depth}${b&&b.ms?` on this device${b.load?`; loads in ${(b.load/1000).toFixed(1)} s`:''}`:' (typical)'}.</span>${ENGFAIL.has(E.id)?' <span class="tag r">Couldn\'t load here</span>':b&&b.ms?' <span class="tag g">Tested here</span>':''}`}
 const a=$('#engd-auto');if(a)a.textContent=`Uses Stockfish 17.1 lite, and Stockfish 10 if that can't load.`;
 const now=$('#engNow');if(now)now.textContent=ENGID?`In use now: ${ENGNAME}.`:'';
 const m=$('#engd-maia');if(m){m.innerHTML=`Not an analysis engine: a neural network trained on human games that plays like a person at the rating you pick, mistakes included. It becomes your sparring partner when real games run out, or for the whole game. 37 MB download, saved on this device.${MAIA.ms?` <span class="engt">About ${Math.max(1,Math.round(MAIA.ms))} ms per move here.</span>`:''}${MAIA.err&&!MAIA.on?' <span class="tag r">Couldn\'t load here</span>':MAIA.on?' <span class="tag g">On</span>':''}`;
  const b=$('#maiaBtn');if(b&&!MAIA.busy)b.textContent=MAIA.on?'Turn off':'Turn on'}}
let BENCHING=false;
async function engBench(id){if(BENCHING)return;BENCHING=true;const E=engDef(id),btn=$(`[data-engtest="${id}"]`);if(btn){btn.disabled=true;btn.textContent='Testing…'}
 ENGFAIL.delete(id);const d=S.depth,e=new Engine(id,true);
 try{if(!(await e.ready))throw new Error('load');const t0=performance.now();for(const f of BENCH){if(!(await e.go(f,d)))throw new Error('run')}
  ENGB[id]={ms:(performance.now()-t0)/BENCH.length,d,load:e.loadMs,t:Date.now()};LS.set('engb',ENGB);if(E.mb>=20)prog(`${engLabel(E)} is ready.`,1);toast(`${engLabel(E)}: about ${fmtDur(engPerGame(id))} per game on this device at depth ${d}.`)}
 catch(err){ENGFAIL.add(id);toast(`${engLabel(E)} couldn't load here.`)}
 finally{e.kill();BENCHING=false;if(btn){btn.disabled=false;btn.textContent='Test speed'}renderEngCard();upd()}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-engtest]');if(b){e.preventDefault();engBench(b.dataset.engtest)}});
document.addEventListener('change',e=>{const t=e.target;if(t.name==='eng'){LS.set('eng',t.value);S=readSettings();ENGFELL='';resetEng();renderEngCard();upd()}else if(t.id==='depth'||t.id==='anThr')setTimeout(()=>{S=readSettings();renderEngCard()},0);else if(t.id==='anRedo')setTimeout(upd,0)});
{const r=$(`input[name=eng][value="${LS.get('eng','auto')}"]`);if(r)r.checked=true;setTimeout(()=>{S=readSettings();renderEngCard();upd()},0)}

/* ----- Maia 3: predicts the move a human of a given rating would play (model and method: CSSLab/maia3, MIT; tokenisation follows maia3-js) ----- */
const ORTB='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';
const MAIAURL=['https://cdn.jsdelivr.net/npm/maia3-js@0.2.0/models/maia3_5m.onnx','https://unpkg.com/maia3-js@0.2.0/models/maia3_5m.onnx','https://huggingface.co/cemoss17/maia3-onnx/resolve/main/maia3_5m.onnx'];
function maiaLoad(onp){if(MAIA.sess)return Promise.resolve(MAIA.sess);if(MAIA.loading)return MAIA.loading;
 MAIA.loading=(async()=>{const blob=await fetchBin('maia3-5m',MAIAURL,(g,t)=>onp&&onp(g,t||22550022));if(!window.ort)await loadScript(ORTB+'ort.wasm.min.js');
  ort.env.wasm.wasmPaths=ORTB;ort.env.wasm.numThreads=1;MAIA.sess=await ort.InferenceSession.create(new Uint8Array(await blob.arrayBuffer()),{executionProviders:['wasm'],graphOptimizationLevel:'all'});MAIA.err=null;return MAIA.sess})();
 MAIA.loading.catch(e=>{MAIA.err=e;MAIA.loading=null});return MAIA.loading}
// One board as 64 squares x 12 piece channels, always seen from the side to move (own pieces first).
function maiaTok(fen){const c=new Chess(fen),b=c.board(),blk=c.turn()==='b',t=new Float32Array(768),CH={p:0,n:1,b:2,r:3,q:4,k:5};
 for(let sq=0;sq<64;sq++){const rank=sq>>3,file=sq&7,p=blk?b[rank][file]:b[7-rank][file];if(!p)continue;t[sq*12+CH[p.type]+((p.color==='w')!==blk?0:6)]=1}return t}
function maiaFeeds(fens,self,opp){const bs=fens.slice(-8).map(maiaTok),pad=8-bs.length,out=new Float32Array(6144);
 for(let sq=0;sq<64;sq++)for(let s=0;s<8;s++)out.set(bs[Math.max(0,s-pad)].subarray(sq*12,sq*12+12),sq*96+s*12);
 const i64=v=>new ort.Tensor('int64',BigInt64Array.from([BigInt(Math.round(v))]),[1]);return{tokens:new ort.Tensor('float32',out,[1,64,96]),self_elo:i64(self),oppo_elo:i64(opp)}}
const maiaMir=u=>u[0]+(9-u[1])+u[2]+(9-u[3])+u.slice(4);
function maiaIdx(u){const f='abcdefgh';if(u.length>4)return 4096+f.indexOf(u[0])*32+f.indexOf(u[2])*4+'qrbn'.indexOf(u[4]);const sq=(a,b)=>(+b-1)*8+f.indexOf(a);return sq(u[0],u[1])*64+sq(u[2],u[3])}
// fens: up to 8 positions, oldest first, ending with the position to move in. self = rating of the side to move.
async function maiaPredict(fens,self,opp,temp=1,topP=.95){const sess=await maiaLoad();const fen=fens[fens.length-1],c=new Chess(fen),blk=c.turn()==='b';
 const run=MAIA.q.then(()=>sess.run(maiaFeeds(fens,self,opp)));MAIA.q=run.catch(()=>{});const out=await run,lg=out.logits_move.data;
 const L=c.moves({verbose:true}).map(m=>{const u=m.from+m.to+(m.promotion||'');return{u,san:m.san,l:lg[maiaIdx(blk?maiaMir(u):u)]}});if(!L.length)return null;
 const mx=Math.max(...L.map(x=>x.l));let sum=0;for(const x of L){x.p=Math.exp(x.l-mx);sum+=x.p}for(const x of L)x.p/=sum;L.sort((a,b)=>b.p-a.p);
 const W=L.map(x=>Math.pow(x.p,1/Math.max(temp,.05)));let cum=0,n=0;const ws=W.reduce((s,x)=>s+x,0);while(n<L.length){cum+=W[n]/ws;n++;if(cum>=topP)break}
 let r=Math.random()*W.slice(0,n).reduce((s,x)=>s+x,0),pick=L[n-1];for(let i=0;i<n;i++){r-=W[i];if(r<=0){pick=L[i];break}}
 const v=out.logits_value.data,vm=Math.max(v[0],v[1],v[2]),e=[0,1,2].map(i=>Math.exp(v[i]-vm)),es=e[0]+e[1]+e[2];return{pick,moves:L,wdl:{loss:e[0]/es,draw:e[1]/es,win:e[2]/es}}}
async function maiaEnable(){if(MAIA.busy)return;MAIA.busy=true;const b=$('#maiaBtn');if(b){b.disabled=true;b.textContent='Downloading…'}
 try{await maiaLoad((g,t)=>prog(`Downloading Maia 3: ${(g/1048576).toFixed(0)} of ${(t/1048576).toFixed(0)} MB. This happens once; it is then saved on this device.`,g/t));prog('Starting Maia 3…',1);
  await maiaPredict([START],1500,1500);const t0=performance.now();for(const f of BENCH.slice(0,3))await maiaPredict([f],1500,1500);MAIA.ms=(performance.now()-t0)/3;LS.set('maiams',MAIA.ms);
  MAIA.on=true;LS.set('maia',true);prog('Maia 3 is ready.',1);try{sLabel()}catch(e){}toast('Maia 3 is on. In Spar, your partner now plays like a person at the level you choose, in any position.')}
 catch(e){MAIA.on=false;LS.set('maia',false);MAIA.err=e;prog('Maia 3 could not load: '+(e&&e.message&&!(e instanceof TypeError)?e.message:'the download was blocked or you are offline.'),0);toast('Maia 3 couldn\'t load here.');if($('#sSrcSel')&&$('#sSrcSel').value==='maia'){$('#sSrcSel').value='auto';saveSO()}}
 finally{MAIA.busy=false;if(b)b.disabled=false;renderEngCard()}}
function maiaOff(){MAIA.on=false;LS.set('maia',false);if($('#sSrcSel').value==='maia'){$('#sSrcSel').value='auto';saveSO()}try{sLabel()}catch(e){}renderEngCard()}
async function maiaSan(fen){if(!MAIA.on)return null;try{let fens=[SP.startFen||START,...SNAV.mv.map(m=>m.fen)];if(fens[fens.length-1]!==fen)fens=[fen];const[lo,hi]=sRange();const elo=Math.max(600,Math.min(2600,Math.round((lo+hi)/2)));
  const r=await maiaPredict(fens.slice(-8),elo,Math.round(myRating()));if(!r)return null;MAIA.elo=elo;return r.pick.san}catch(e){return null}}
if($('#maiaBtn'))$('#maiaBtn').onclick=()=>MAIA.on?maiaOff():maiaEnable();
$('#sSrcSel').addEventListener('change',e=>{if(e.target.value==='maia'&&!MAIA.on)maiaEnable()});
