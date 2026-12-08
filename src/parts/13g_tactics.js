/* ---------- themes: what kind of mistake each one is ---------- */
const VL={p:1,n:3,b:3,r:5,q:9,k:100};
const THM={
 fork:{t:'Forks',cat:'tac',vid:'th-forks',d:'One piece attacking two targets at once.'},
 pin:{t:'Pins and skewers',cat:'tac',vid:'th-pins',d:'A piece stuck in front of a bigger one, or forced to move and expose the one behind.'},
 disc:{t:'Discovered attacks',cat:'tac',vid:'th-disc',d:'One piece moves out of the way and unmasks an attack by another.'},
 loose:{t:'Loose pieces',cat:'tac',vid:'blunders',d:'Pieces left undefended, or captured for free.'},
 mate:{t:'Mating attacks',cat:'tac',vid:'th-mate',d:'Forced checkmates and direct attacks on the king.'},
 back:{t:'Back-rank weakness',cat:'tac',vid:'th-back',d:'A king boxed in on its first rank by its own pawns.'},
 promo:{t:'Promotion tactics',cat:'tac',vid:'kp-end',d:'Pushing or stopping a pawn that is about to queen.'},
 calc:{t:'Captures and trades',cat:'tac',vid:'tactics',d:'Exchanges that lose material once you count them out.'},
 center:{t:'Center control',cat:'pos',vid:'th-center',d:'Occupying or contesting d4, e4, d5 and e5 with pawns and pieces.'},
 pawns:{t:'Pawn moves and breaks',cat:'pos',vid:'th-pawns',d:'Pushing the wrong pawn, or missing the pawn break that opens the position.'},
 king:{t:'King safety',cat:'pos',vid:'defense',d:'Weakening the pawns in front of your king, or walking into a mating net.'},
 dev:{t:'Development',cat:'pos',vid:'principles',d:'Getting knights and bishops out and castling before starting operations.'},
 plan:{t:'Piece activity and plans',cat:'pos',vid:'plans',d:'Putting pieces on poor squares when no tactic was involved.'},
 egpawn:{t:'Endgame pawn play',cat:'end',vid:'kp-end',d:'Passed pawns, pawn races and which pawn to push.'},
 egking:{t:'King activity',cat:'end',vid:'kp-end',d:'Using the king as a fighting piece once the queens are off.'},
 egrook:{t:'Rook activity',cat:'end',vid:'rook-end',d:'Active rooks, rooks behind passed pawns, cutting off the king.'},
 egtech:{t:'Endgame technique',cat:'end',vid:'convert',d:'Converting or holding endgames that need precise moves.'}};
const TCAT={tac:'Tactics',pos:'Middlegame and positional play',end:'Endgame'};
const TACK=new Set(['fork','pin','disc','loose','mate','back','promo']);
Object.assign(VT,{
 'th-forks':{g:'Tactics',t:'Forks',ch:['gotham','rca','hanging'],q:'chess forks tactics',v:[]},
 'th-pins':{g:'Tactics',t:'Pins and skewers',ch:['gotham','rca','hanging'],q:'chess pins and skewers',v:[]},
 'th-disc':{g:'Tactics',t:'Discovered attacks',ch:['gotham','rca','naro'],q:'chess discovered attack',v:[]},
 'th-mate':{g:'Tactics',t:'Checkmate patterns',ch:['gotham','rca','naro'],q:'checkmate patterns',v:[]},
 'th-back':{g:'Tactics',t:'Back-rank mates',ch:['gotham','rca','fine'],q:'back rank mate',v:[]},
 'th-center':{g:'Middlegame',t:'Center control',ch:['naro','fine','stl'],q:'chess center control',v:[]},
 'th-pawns':{g:'Middlegame',t:'Pawn structure and pawn breaks',ch:['naro','fine','stl'],q:'chess pawn structure pawn breaks',v:[]}});

const FL='abcdefgh';
function fenTurn(fen,c){const p=fen.split(' ');p[1]=c;p[3]='-';return p.join(' ')}
function bmap(fen){const m={};const rows=fen.split(' ')[0].split('/');for(let r=0;r<8;r++){let f=0;for(const ch of rows[r]){if(ch>='1'&&ch<='8')f+=+ch;else{m[FL[f]+(8-r)]={t:ch.toLowerCase(),c:ch===ch.toLowerCase()?'b':'w'};f++}}}return m}
const DIRS={b:[[1,1],[1,-1],[-1,1],[-1,-1]],r:[[1,0],[-1,0],[0,1],[0,-1]]};DIRS.q=DIRS.b.concat(DIRS.r);
function ray(m,sq,d){const out=[];let f=FL.indexOf(sq[0])+d[0],r=+sq[1]+d[1];while(f>=0&&f<8&&r>=1&&r<=8){const s=FL[f]+r;if(m[s])out.push(s);f+=d[0];r+=d[1]}return out}
function defenders(fen,sq,by){let c;try{c=new Chess(fenTurn(fen,by))}catch(e){return 0}const p=c.get(sq);if(p&&p.type==='k')return 0;if(p){c.remove(sq);c.put({type:'p',color:by==='w'?'b':'w'},sq)}return c.moves({verbose:true}).filter(x=>x.to===sq).length}
function isBackRank(fen,pv){const c=new Chess(fen);let last=null;for(const u of pv||[]){last=c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(!last)return false}if(!last||!c.in_checkmate())return false;const m=bmap(c.fen());const k=Object.keys(m).find(s=>m[s].t==='k'&&m[s].c===c.turn());return!!k&&/[18]/.test(k[1])&&'rq'.includes(last.piece)&&last.to[1]===k[1]}
// What the move u does for the side to move: fork, pin, discovered attack, free material, mate, promotion.
function shotThemes(fen,u,pv,mating){const out=[];if(!u)return out;let c;try{c=new Chess(fen)}catch(e){return out}const side=c.turn(),opp=side==='w'?'b':'w',before=bmap(fen);
 const mv=c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(!mv)return out;const af=c.fen(),m=bmap(af);
 if(mating)out.push(isBackRank(fen,pv)?'back':'mate');
 if(mv.captured&&VL[mv.captured]>=3&&(VL[mv.captured]>VL[mv.piece]||!defenders(fen,mv.to,opp)))out.push('loose');
 let tg=[];try{const c2=new Chess(fenTurn(af,side));tg=c2.moves({square:mv.to,verbose:true}).filter(x=>x.captured).map(x=>({sq:x.to,t:x.captured}))}catch(e){}
 if(/\+/.test(mv.san)&&!tg.some(x=>x.t==='k')){const ks=Object.keys(m).find(s=>m[s].t==='k'&&m[s].c===opp);const g=new Chess(fenTurn(af,side));if(g.moves({square:mv.to,verbose:true}).some(x=>x.to===ks))tg.push({sq:ks,t:'k'})}
 const big=tg.filter(x=>x.t==='k'||(VL[x.t]>=3&&(VL[x.t]>VL[mv.piece]||!defenders(af,x.sq,opp))));
 if(big.length>=2)out.push('fork');
 if('brq'.includes(mv.piece))for(const d of DIRS[mv.piece]){const r=ray(m,mv.to,d);if(r.length<2)continue;const p1=m[r[0]],p2=m[r[1]];if(p1.c!==opp||p2.c!==opp)continue;
  const pin=p1.t!=='k'&&VL[p1.t]>=3&&(p2.t==='k'||VL[p2.t]>VL[p1.t]);const skw=(p1.t==='k'||VL[p1.t]>VL[p2.t])&&VL[p2.t]>=3&&p2.t!=='k';if(pin||skw){out.push('pin');break}}
 for(const s of Object.keys(before)){const p=before[s];if(p.c!==side||!'brq'.includes(p.t)||s===mv.from)continue;let hit=false;
  for(const d of DIRS[p.t]){const rb=ray(before,s,d);if(rb[0]!==mv.from)continue;const ra=ray(m,s,d);const t=ra[0]&&m[ra[0]];if(t&&t.c===opp&&ra[0]!==mv.to&&(t.t==='k'||VL[t.t]>=3)){hit=true;break}}if(hit){out.push('disc');break}}
 if(mv.promotion||(pv&&pvSan(fen,pv.slice(0,5)).some(x=>/=/.test(x))))out.push('promo');
 return[...new Set(out)]}
const CEN4=new Set(['d4','e4','d5','e5']),CEN8=new Set(['d4','e4','d5','e5','c4','c5','f4','f5']);
function posTheme(g,i,ph){const fen=g.fens[i],a=g.ev[i];let c;try{c=new Chess(fen)}catch(e){return'plan'}const me=c.turn();
 const pl=c.move(g.mv[i].san);if(pl)c.undo();const bm=a&&a.b?c.move({from:a.b.slice(0,2),to:a.b.slice(2,4),promotion:a.b[4]||'q'}):null;
 if(ph==='end'){if((pl&&pl.piece==='p')||(bm&&bm.piece==='p'))return'egpawn';if(bm&&bm.piece==='k')return'egking';if((bm&&bm.piece==='r')||(pl&&pl.piece==='r'))return'egrook';return'egtech'}
 const m=bmap(fen),ks=Object.keys(m).find(s=>m[s].t==='k'&&m[s].c===me)||'e1',kf=FL.indexOf(ks[0]);
 if(pl&&pl.piece==='k'&&!/O-O/.test(pl.san))return'king';
 if(pl&&pl.piece==='p'&&(kf<=2||kf>=5)&&Math.abs(FL.indexOf(pl.from[0])-kf)<=1&&ph!=='open')return'king';
 const b=g.ev[i+1];if(b&&b.pv&&g.fens[i+1]&&pvSan(g.fens[i+1],b.pv.slice(0,3)).filter((x,j)=>j%2===0&&/\+/.test(x)).length)return'king';
 if(bm&&((bm.piece==='p'&&CEN8.has(bm.to))||(CEN4.has(bm.to)))&&!(pl&&CEN4.has(pl.to)))return'center';
 if(ph==='open'&&bm&&(/O-O/.test(bm.san)||('nb'.includes(bm.piece)&&bm.from[1]===(me==='w'?'1':'8'))))return'dev';
 if((pl&&pl.piece==='p')||(bm&&bm.piece==='p'))return'pawns';
 if(pl&&pl.captured)return'calc';
 return'plan'}
function errThemes(g,i,ph){const a=g.ev[i];if(a._th)return a._th;const b=g.ev[i+1],sg=g.me==='w'?1:-1;
 const miss=a&&a.b?shotThemes(g.fens[i],a.b,a.pv,!!(a.mt&&a.mt*sg>0)):[];
 const allow=b&&b.b&&g.fens[i+1]?shotThemes(g.fens[i+1],b.b,b.pv,!!(b.mt&&b.mt*sg<0)):[];
 let pos='';if(!miss.length&&!allow.length)pos=g.mv[i].cap&&b&&b.b&&b.b.slice(2,4)===g.mv[i].uci.slice(2,4)?'calc':posTheme(g,i,ph);
 const r={miss,allow,pos};Object.defineProperty(a,'_th',{value:r,enumerable:false,configurable:true});return r}
function chanceThemes(g,i){const a=g.ev[i];if(a._ch)return a._ch;const sg=g.me==='w'?1:-1;const r=shotThemes(g.fens[i],a.b,a.pv,!!(a.mt&&a.mt*sg>0)).filter(k=>TACK.has(k));Object.defineProperty(a,'_ch',{value:r,enumerable:false,configurable:true});return r}
function computeThemes(A){const th=SENS[S.sens],T={},key=new Map();let moves=0;
 const get=k=>T[k]=T[k]||{k,n:0,miss:0,allow:0,cost:0,ph:{open:0,mid:0,end:0},ex:[],games:new Set(),ch:0,found:0};
 for(const g of A){const sg=g.me==='w'?1:-1;const M=g.ms||derive(g);moves+=M.length;
  for(const m of M){const err=m.cls==='m'||m.cls==='b';
   if(err){const c=errThemes(g,m.i,m.ph);const side=c.allow.length?'allow':c.miss.length?'miss':'pos';const k=side==='allow'?c.allow[0]:side==='miss'?c.miss[0]:c.pos;
    const o=get(k);o.n++;if(side!=='pos')o[side]++;o.cost+=m.drop;o.ph[m.ph]++;o.games.add(g);o.ex.push({g,i:m.i,drop:m.drop,side,ph:m.ph});m.th=k;
    const kk=keyOf(g.fens[m.i]);(key.get(kk)||key.set(kk,new Set()).get(kk)).add(k)}
   const p=g.ev[m.i-1],a=g.ev[m.i];if(m.i>=1&&p&&a&&a.b&&wp(a.c*sg)-wp(p.c*sg)>=th[1]){for(const k of chanceThemes(g,m.i)){const o=get(k);o.ch++;if(m.drop<th[0])o.found++}}}}
 for(const o of Object.values(T))o.ex.sort((a,b)=>b.drop-a.drop);
 return{T,key,moves,games:A.length}}

/* ---------- opponent-rating filter ---------- */
const OF=Object.assign({v:'all',lo:'',hi:''},LS.get('ofilt',{}));
function ofOk(g){const v=OF.v;if(v==='all')return true;const o=g.opp||0;if(!o)return false;
 if(v.startsWith('rel:')){if(!g.my)return false;const[a,b]=v.slice(4).split(',').map(Number);const d=o-g.my;return d>=a&&d<b}
 if(v.startsWith('abs:')){const[a,b]=v.slice(4).split(',').map(Number);return o>=a&&o<b}
 if(v==='custom'){const a=OF.lo===''?0:+OF.lo,b=OF.hi===''?1e9:+OF.hi;return o>=a&&o<=b}return true}
function ofLabel(){const v=OF.v;if(v==='all')return'all opponents';if(v==='custom')return`opponents rated ${OF.lo||'any'}–${OF.hi||'any'}`;const o=[...$('#ofSel').options].find(x=>x.value===v);return o?o.dataset.l:'filtered opponents'}
function absBands(){const rs=G.map(g=>g.opp).filter(Boolean);if(!rs.length)return[];const lo=Math.floor(Math.min(...rs)/200)*200,hi=Math.ceil((Math.max(...rs)+1)/200)*200;const out=[];for(let a=lo;a<hi;a+=200)out.push([a,a+200]);return out}
const RELB=[['rel:-10000,-100','Lower-rated (100+ below me)'],['rel:-100,100','Similar (within 100 of me)'],['rel:100,10000','Higher-rated (100+ above me)']];
function buildOfSel(){const sel=$('#ofSel');if(!sel)return;$('#ofW').hidden=!G.length;if(!G.length)return;const cnt=f=>G.filter(f).length;
 const rel=RELB.map(([v,l])=>{const[a,b]=v.slice(4).split(',').map(Number);return[v,l,cnt(g=>g.my&&g.opp&&g.opp-g.my>=a&&g.opp-g.my<b)]});
 const abs=absBands().map(([a,b])=>['abs:'+a+','+b,`Rated ${a}–${b-1}`,cnt(g=>g.opp>=a&&g.opp<b)]).filter(x=>x[2]);
 sel.innerHTML=`<option value="all" data-l="all opponents">All opponents (${fmt(G.length)})</option><optgroup label="Compared with my rating">${rel.map(([v,l,n])=>`<option value="${v}" data-l="${esc(l.toLowerCase())}"${n?'':' disabled'}>${esc(l)} (${n})</option>`).join('')}</optgroup><optgroup label="Opponent rating at the time">${abs.map(([v,l,n])=>`<option value="${v}" data-l="opponents ${esc(l.toLowerCase())}">${esc(l)} (${n})</option>`).join('')}</optgroup><option value="custom" data-l="custom">Custom range…</option>`;
 if(![...sel.options].some(o=>o.value===OF.v))OF.v='all';sel.value=OF.v;$('#ofC').hidden=OF.v!=='custom';$('#ofLo').value=OF.lo;$('#ofHi').value=OF.hi;ofNote()}
function ofNote(){const n=G.filter(ofOk).length,a=G.filter(g=>g.ev&&ofOk(g)).length;$('#ofN').textContent=OF.v==='all'?'':`${fmt(n)} games, ${fmt(a)} analyzed`;$('#ofW').classList.toggle('act',OF.v!=='all')}
function setOF(v){OF.v=v;LS.set('ofilt',OF);$('#ofC').hidden=v!=='custom';ofNote();clearTimeout(setOF.t);setOF.t=setTimeout(()=>{renderAll();toast(OF.v==='all'?'Showing all opponents':'Every page now shows games against '+ofLabel())},60)}
$('#ofSel').onchange=e=>setOF(e.target.value);
for(const id of['ofLo','ofHi'])$('#'+id).onchange=()=>{OF.lo=$('#ofLo').value;OF.hi=$('#ofHi').value;setOF('custom')};
document.addEventListener('click',e=>{const b=e.target.closest('[data-of]');if(!b)return;const v=b.dataset.of;if($('#ofSel')&&![...$('#ofSel').options].some(o=>o.value===v))return;$('#ofSel').value=v;setOF(v)});

/* ---------- results by opponent rating ---------- */
function bandStats(){const rows=absBands().map(([a,b])=>({v:'abs:'+a+','+b,l:`${a}–${b-1}`,n:0,W:0,D:0,L:0,an:0,acc:0,mv:0,err:0,bl:0}));
 for(const g of G){const r=rows.find(x=>{const[a,b]=x.v.slice(4).split(',').map(Number);return g.opp>=a&&g.opp<b});if(!r)continue;r.n++;r[g.res]++;
  if(g.ev){const M=g.ms||derive(g);r.an++;for(const m of M){r.mv++;r.acc+=m.acc;if(m.cls==='m'||m.cls==='b')r.err++;if(m.cls==='b')r.bl++}}}
 return rows.filter(r=>r.n)}
function bandsHtml(){const B=bandStats();if(B.length<2)return'';const mx=Math.max(...B.map(r=>r.mv?r.err/r.mv*100:0),1);
 return`<div class="card" style="margin-top:24px"><h3>How you play by opponent rating</h3><p class="note" style="margin:4px 0 12px">Opponent's rating at the time of each game. Press <b>Focus</b> to filter every page to that range; the opponent filter at the top of the page changes it back.</p>
 <table class="stack"><thead><tr><th>Opponent rating</th><th class="n">Games</th><th>Results</th><th class="n">Score</th><th class="n">Accuracy</th><th>Mistakes per 100 moves</th><th></th></tr></thead><tbody>${B.map(r=>{const e=r.mv?r.err/r.mv*100:0;return`<tr${OF.v===r.v?' class="cur"':''}><td><b>${r.l}</b></td><td class="n">${r.n}${r.an<r.n?` <span class="mut">(${r.an} analyzed)</span>`:''}</td><td style="min-width:120px">${wdl(r)}</td><td class="n">${pct(score(r))}</td><td class="n">${r.mv?(r.acc/r.mv).toFixed(1)+'%':'–'}</td><td><div class="tr" style="min-width:90px" title="${e.toFixed(1)}"><i style="width:${e/mx*100}%;background:var(--bad)"></i></div> <span class="mut">${r.mv?e.toFixed(1):'–'}</span></td><td><button class="btn sm" data-of="${r.v}">${OF.v===r.v?'Focused':'Focus'}</button></td></tr>`}).join('')}</tbody></table></div>`}

/* ---------- Tactics page and theme tables ---------- */
const TH={open:{}};
function thRow(o,base,phase){const t=THM[o.k];if(!t)return'';const per=o.n/Math.max(1,R.th.games)*100;let cmp='';
 if(base){const b=base.T[o.k];const bp=b?(phase?b.ph[phase]:b.n)/Math.max(1,base.games)*100:0;if(bp>0){const d=(per-bp)/bp*100;if(Math.abs(d)>=15)cmp=`<span class="tag ${d>0?'r':'g'}" title="Compared with all your analyzed games">${d>0?'+':''}${d.toFixed(0)}% vs all</span>`}}
 const fr=o.ch>=3?`${pct(o.found/o.ch*100)} found <span class="mut">(${o.found} of ${o.ch})</span>`:'<span class="mut">–</span>';
 const split=TACK.has(o.k)||o.k==='calc'?`${o.miss?`missed ${o.miss}`:''}${o.miss&&o.allow?', ':''}${o.allow?`allowed ${o.allow}`:''}`:'';
 const open=TH.open[o.k];
 return`<tr class="thr${open?' cur':''}" data-th="${o.k}" tabindex="0"><td><b>${t.t}</b><br><span class="mut" style="font-size:13px">${esc(t.d)}</span></td><td class="n"><b>${o.n}</b><br><span class="mut" style="font-size:13px">${split}</span></td><td class="n">${per.toFixed(0)}<br>${cmp}</td><td class="n">${pct(o.cost/Math.max(1,o.n))}</td><td class="n">${fr}</td><td><div class="btns" style="flex-wrap:nowrap"><button class="btn sm pri" data-train="th:${o.k}">Drill</button><button class="btn sm" data-lpz="${o.k}" title="Unlimited puzzles on this theme from the Lichess database">More puzzles</button><button class="btn sm" data-vid="${t.vid}">Lesson</button></div></td></tr>${open?`<tr class="thx"><td colspan="6">${exHtml(o)}</td></tr>`:''}`}
function exHtml(o){const ex=o.ex.slice(0,6);return`<p class="note" style="margin:4px 0 8px">Your costliest ${THM[o.k].t.toLowerCase()} moments. Click one to open it on the analysis board with Stockfish's explanation.</p><div class="thex">${ex.map(x=>{const g=x.g,a=g.ev[x.i];const best=uciSan(g.fens[x.i],a.b);const gi=G.indexOf(g);
 return`<button type="button" class="thc" data-labg="${gi}:${x.i}"><div class="bd thb" data-fen="${g.fens[x.i]}" data-me="${g.me}" data-best="${a.b||''}"></div><span><b>${Math.floor(x.i/2)+1}${x.i%2?'...':'.'}${esc(g.mv[x.i].san)}</b> ${x.side==='allow'?'allowed it':x.side==='miss'?'missed it':''}; best was <b>${esc(best)}</b></span><span class="mut">vs ${esc(g.oppName)} (${g.opp||'?'}), ${esc(g.date)}</span></button>`}).join('')}</div>`}
function drawThBoards(root){root.querySelectorAll('.thb').forEach(el=>{if(el.dataset.done||!el.offsetWidth)return;el.dataset.done=1;mini(el,el.dataset.fen,el.dataset.me,el.dataset.best)})}
function thTable(cat,phase){if(!R.th)return'';const base=OF.v!=='all'?R.thAll:null;let L=Object.values(R.th.T).filter(o=>THM[o.k]&&(!cat||THM[o.k].cat===cat));
 if(phase)L=L.map(o=>({...o,n:o.ph[phase],cost:o.cost*o.ph[phase]/Math.max(1,o.n),miss:0,allow:0,ex:o.ex.filter(x=>x.ph===phase)})).filter(o=>o.n);
 L=L.filter(o=>o.n).sort((a,b)=>b.cost-a.cost);if(!L.length)return'<p class="mut">No mistakes of this kind in the games shown.</p>';
 return`<table class="stack thtab"><thead><tr><th>Theme</th><th class="n">Mistakes</th><th class="n">Per 100 games</th><th class="n" title="Average winning chance each mistake threw away">Avg. cost</th><th class="n" title="When your opponent's slip gave you this tactic, how often you played it">Chances taken</th><th></th></tr></thead><tbody>${L.map(o=>thRow(o,base,phase)).join('')}</tbody></table>`}
function ofBanner(){return OF.v==='all'?'':`<div class="ofban">Showing games against <b>${esc(ofLabel())}</b> (${fmt(R.A.length)} analyzed). <button class="btn sm" data-of="all">Show all opponents</button></div>`}
function renderTactics(){const el=$('#taBody');if(!el)return;if(!R||!R.A.length){el.innerHTML='<h2>Tactics and themes</h2>'+needAn();return}
 const top=Object.values(R.th.T).filter(o=>THM[o.k]).sort((a,b)=>b.cost-a.cost).slice(0,3);
 el.innerHTML=`<div class="phead"><div><h2>Tactics and themes</h2><p class="mut" style="margin:0;max-width:78ch">Every mistake and blunder in your analyzed games, sorted by the pattern behind it. <b>Missed</b> means the shot was yours to play; <b>allowed</b> means you gave it to your opponent. <b>Chances taken</b> counts the times your opponent slipped and the tactic was there for you.</p></div></div>${ofBanner()}
 <div class="thtop">${top.map((o,j)=>`<div class="card thk"><span class="mut">Weakness ${j+1}</span><h3 style="margin:2px 0 4px">${THM[o.k].t}</h3><p style="margin:0 0 8px">${o.n} mistakes in ${o.games.size} games, each costing ${pct(o.cost/o.n)} winning chance on average.${o.ch>=3?` You found it ${o.found} of ${o.ch} times it was there.`:''}</p><div class="btns"><button class="btn sm pri" data-train="th:${o.k}">Drill ${o.n} positions</button><button class="btn sm" data-th="${o.k}" data-thgo="1">See examples</button><button class="btn sm" data-vid="${THM[o.k].vid}">Lesson</button></div></div>`).join('')}</div>
 ${Object.entries(TCAT).map(([c,t])=>`<h3 style="margin:26px 0 8px">${t}</h3>${thTable(c)}`).join('')}${bandsHtml()}`;drawThBoards(el)}
function injectThemes(sel,phase,title,atEnd){const el=$(sel);if(!el||!R||!R.A.length||!R.th)return;el.querySelector('.thinj')?.remove();const d=document.createElement('div');d.className='thinj';
 d.innerHTML=`${ofBanner()}<h3 style="margin:0 0 6px">${title}</h3><p class="note" style="margin:0 0 10px">Mistakes in this phase, grouped by the pattern behind them. Click a row for examples.</p>${thTable(null,phase)}`;
 const h=el.querySelector('h2');if(atEnd){d.style.marginTop='32px';el.appendChild(d)}else if(h&&h.parentElement===el)h.after(d);else el.prepend(d);drawThBoards(d)}
document.addEventListener('click',e=>{const r=e.target.closest('[data-th]');if(!r||e.target.closest('[data-train],[data-vid],[data-labg]'))return;const k=r.dataset.th;TH.open[k]=!TH.open[k];
 if(r.dataset.thgo){TH.open[k]=true;renderTactics();$(`#taBody tr[data-th="${k}"]`)?.scrollIntoView({behavior:'smooth',block:'center'});return}rerenderThemes()});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches&&e.target.matches('tr[data-th]'))e.target.click()});
function rerenderThemes(){renderTactics();const ov=$('#ovBody');if(ov&&R&&R.A.length){ov.querySelector('.bandinj')?.remove();const d=document.createElement('div');d.className='bandinj';d.innerHTML=bandsHtml();ov.appendChild(d)}renderMiddle();injectThemes('#egBody','end','Endgame themes');renderProgress();if(R&&R.A.length){const eg=$('#egBody');eg.querySelector('.eplist')?.remove();const ep=eplayHtml();if(ep){const d=document.createElement('div');d.innerHTML=ep;eg.querySelector('.thinj')?.after(d.firstElementChild)}drawThBoards(eg);const op=$('#opBody');op.querySelector('.gencard')?.remove();const gc=genCardHtml();if(gc){const d=document.createElement('div');d.className='gencard';d.innerHTML=gc;op.prepend(d)}}injectThemes('#opBody','open','Opening-phase themes',true)}

window.addEventListener('hashchange',()=>setTimeout(()=>{const v=document.querySelector('section.view.on');if(v)drawThBoards(v)},60));
