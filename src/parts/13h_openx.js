/* ---------- opening names and variations under the boards ---------- */
// The book is replayed from its compact list with chess.js, which takes a second or more. obStep does a slice of that work (ms of budget, 0 for all the rest) and returns true once the book is complete; the page warms it in short slices after loading so nothing freezes, and obBuild finishes whatever is left when the book is needed right now.
let OBK=null,OBS=null;
function obStep(ms){if(OBK&&OBK.done)return true;if(!OBS){OBK=new Map();const c=new Chess();OBS={F:OPN_F.split('|'),L:OPN_D.split('\n'),i:0,c,prev:[],keys:[keyOf(c.fen())],t:0}}
 const st=OBS,c=st.c,prev=st.prev,keys=st.keys,t0=performance.now(),node=k=>{let o=OBK.get(k);if(!o)OBK.set(k,o={n:'',e:'',d:99,k:new Map()});return o};node(keys[0]);
 while(st.i<st.L.length){if(ms&&performance.now()-t0>ms){st.t+=performance.now()-t0;return false}
  const[a,eco,fi,v]=st.L[st.i++].split('|');const sp=a.indexOf(' ');const keep=+a.slice(0,sp);const add=a.slice(sp+1).split(' ').filter(Boolean);
  while(prev.length>keep){c.undo();prev.pop();keys.pop()}
  let ok=true;for(const s of add){const m=sanMove(c,s);if(!m){ok=false;break}const k=keyOf(c.fen());node(keys[keys.length-1]).k.set(m.san,k);node(k);keys.push(k);prev.push(m.san)}
  if(!ok)continue;for(const k of keys)node(k).c=(node(k).c||0)+1;const o=node(keys[keys.length-1]);if(!o.n||prev.length<o.d){o.n=st.F[+fi]+(v?': '+v:'');o.e=eco;o.d=prev.length}}
 OBK.ms=Math.round(st.t+performance.now()-t0);OBK.done=true;OBS=null;return true}
function obBuild(){if(!OBK||!OBK.done)obStep(0);return OBK}
function obAt(fen){return obBuild().get(keyOf(fen))}
// Name of the position, walking back through the moves that led to it.
function obName(hist){const B=obBuild();for(let j=hist.length-1;j>=0;j--){const o=B.get(keyOf(hist[j]));if(o&&o.n)return{n:o.n,e:o.e,inBook:B.has(keyOf(hist[hist.length-1])),at:j}}return null}
function obDesc(k,lim=6){const B=obBuild();const q=[[k,0]],seen=new Set([k]);while(q.length){const[x,d]=q.shift();const o=B.get(x);if(!o)continue;if(o.n&&x!==k)return o.n;if(d>=lim)continue;for(const y of o.k.values())if(!seen.has(y)){seen.add(y);q.push([y,d+1])}}return''}
let GIX=null,GIXs='';
function gIndex(){const st=G.length+':'+(G[0]&&G[0].url||'');if(GIX&&GIXs===st)return GIX;GIX=new Map();GIXs=st;
 for(const g of G)for(let j=0;j<Math.min(g.mv.length,30);j++){const k=keyOf(g.fens[j]);let o=GIX.get(k);if(!o)GIX.set(k,o=new Map());const s=g.mv[j].san;const e=o.get(s)||{n:0,p:0};e.n++;e.p+=g.res==='W'?1:g.res==='D'?.5:0;o.set(s,e)}
 return GIX}
function moveLabel(fen,san){const p=fen.split(' ');return(+p[5]||1)+(p[1]==='w'?'. ':'... ')+san}
const OPXS=new WeakMap();
function opxUpdate(el,fen,hist,o={}){if(!el)return;const nm=obName(hist&&hist.length?hist:[fen])||(o.fb?{...o.fb,inBook:obBuild().has(keyOf(fen)),at:-1}:null);const B=obBuild();const here=B.get(keyOf(fen));
 const head=nm?`<div class="opxn"><span class="eco">${esc(nm.e)}</span><b>${esc(nm.n)}</b>${nm.inBook?'<span class="tag g">Book</span>':`<span class="tag">Out of book${hist&&nm.at>=0&&nm.at<hist.length-1?` since move ${Math.floor(nm.at/2)+1}`:''}</span>`}</div>`:`<div class="opxn"><span class="mut">${hist&&hist.length>1||fen.split(' ')[0]!==START.split(' ')[0]?'Not a named opening position':'Starting position'}</span></div>`;
 let list='';if(o.vars){const gi=gIndex().get(keyOf(fen))||new Map();const sans=new Set([...(here?here.k.keys():[]),...gi.keys()]);
  const rows=[...sans].map(s=>{const ck=here&&here.k.get(s);const cn=ck&&B.get(ck);const st=gi.get(s);return{s,book:!!ck,pop:cn?cn.c||0:0,name:cn&&cn.n?cn.n:ck?obDesc(ck):'',st}}).sort((a,b)=>(b.st?b.st.n:0)-(a.st?a.st.n:0)||b.pop-a.pop||a.s.localeCompare(b.s));
  const fam=nm&&nm.n.split(':')[0],short=n=>fam&&n.startsWith(fam+': ')?n.slice(fam.length+2):n;
  const show=OPXS.get(el)?.all?rows:rows.slice(0,8);
  list=rows.length?`<div class="oxh">Variations from here${o.pickLabel?` <span class="mut">(${esc(o.pickLabel)})</span>`:''}</div><div class="oxl">${show.map(r=>`<button type="button" class="oxv" data-ox="${esc(r.s)}" title="Play ${esc(r.s)}${r.name?', '+esc(r.name):''}"><b class="mono">${esc(moveLabel(fen,r.s))}</b><span class="oxname">${r.name?esc(short(r.name)):r.book?'<span class="mut">Book move</span>':'<span class="mut">Not a book move</span>'}</span><span class="oxst">${r.st?`${r.st.n} game${r.st.n>1?'s':''}, ${pct(r.st.p/r.st.n*100)}`:''}</span></button>`).join('')}</div>${rows.length>8?`<button type="button" class="btn sm oxmore">${OPXS.get(el)?.all?'Show fewer':`Show all ${rows.length}`}</button>`:''}<p class="note" style="margin:6px 0 0">Named lines come from the standard opening classification; game counts and scores are from your own games.</p>`:''}
 if(hist&&hist.length)EXH.set(keyOf(fen),hist);el.innerHTML=head+list;el.hidden=false;OPXS.set(el,{...(OPXS.get(el)||{}),fen,hist,o});
 el.onclick=e=>{if(e.target.closest('.oxmore')){const s=OPXS.get(el);s.all=!s.all;opxUpdate(el,s.fen,s.hist,s.o);return}const b=e.target.closest('[data-ox]');if(b&&o.pick)o.pick(b.dataset.ox,fen)}}
// Enter a variation on the analysis board.
function hist0(fen){return EXH.get(keyOf(fen))||[fen]}
const EXH=new Map();
(function obWarm(wait){setTimeout(()=>{try{if(!obStep(12))obWarm(25)}catch(e){}},wait)})(1500);
