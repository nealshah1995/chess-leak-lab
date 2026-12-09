/* ---------- game review ---------- */
let gSel=null,gRO=null,gTab='coach',gRevTok=0,gExp=null,gLiveTok=0,gThreat=false,gRetry=null,gShowN=60;
const evTxt=e=>!e?'':e.mt!=null&&Math.abs(e.c)>=9000?(e.c>0?'+M':'−M')+Math.abs(e.mt):(e.c>0?'+':'')+(e.c/100).toFixed(1);
const GB=new Bd($('#gBoard'));
const GNAV=new Nav($('#gNav'),k=>gStep(k));
const KIND={brilliant:['Sacrifice','!!','#0d5c37'],great:['Only move','!','#17774a'],best:['Best','✓','#1f8a55'],excellent:['Strong','✓','#4f9a72'],good:['Good','✓','#7f9d8c'],book:['Theory','T','#7d7f78'],inacc:['Inaccuracy','?!','#b08f12'],miss:['Missed chance','✕','#a8551f'],mistake:['Mistake','?','#d9822b'],blunder:['Blunder','??','#d4433b']};
const KORDER=['brilliant','great','best','excellent','good','book','inacc','mistake','miss','blunder'];
const PN={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
const sideN=s=>s==='w'?'White':'Black';
function badge(k,big){const K=KIND[k];return K?`<span class="kb${big?' big':''}" style="background:${K[2]}" title="${K[0]}">${K[1]}</span>`:''}
function badgeShape(sq,k){const K=KIND[k];if(!K||!sq)return null;return{orig:sq,customSvg:{html:`<g transform="translate(64,-6)"><circle cx="18" cy="18" r="17" fill="${K[2]}" stroke="#fff" stroke-width="3"/><text x="18" y="25" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="${K[1].length>1?17:21}" fill="#fff">${K[1]}</text></g>`}}}
function material(fen){let w=0,b=0;for(const ch of fen.split(' ')[0]){const l=ch.toLowerCase();if(VAL[l]!=null&&l!=='k'){if(ch===l)b+=VAL[l];else w+=VAL[l]}}return w-b}
// Cheap and exact first look for isSac, so chess.js only runs when a sacrifice is possible at all: the piece moved is a knight or bigger, is worth at least two points more than what it took, and an enemy piece bears on the square it landed on.
function sacMaybe(fen,mv){if(!mv.san||!mv.from||!mv.to)return true;const pc=mv.san[0],v=pc==='N'||pc==='B'?3:pc==='R'?5:pc==='Q'?9:0;if(v<3||v-(mv.cap?VAL[mv.cap]||0:0)<2)return false;
 const B=[];for(const ch of fen.split(' ')[0]){if(ch==='/')continue;if(ch>='1'&&ch<='8'){for(let k=+ch;k--;)B.push('')}else B.push(ch)}
 const ix=s=>(8-+s[1])*8+s.charCodeAt(0)-97,f=ix(mv.from),t=ix(mv.to),white=fen.split(' ')[1]==='w';B[t]=B[f];B[f]='';
 const foe=ch=>white?ch>='a':ch<'a',tf=t%8,tr=t>>3,at=(df,dr)=>{const x=tf+df,y=tr+dr;return x<0||x>7||y<0||y>7?null:B[y*8+x]};
 for(const[df,dr]of[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]]){const p=at(df,dr);if(p&&foe(p)&&p.toLowerCase()==='n')return true}
 for(const[df,dr]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const diag=df&&dr;for(let k=1;k<8;k++){const p=at(df*k,dr*k);if(p===null)break;if(!p)continue;
   if(foe(p)){const l=p.toLowerCase();if(l==='q'||(diag?l==='b':l==='r')||(k===1&&(l==='k'||(l==='p'&&diag&&dr===(white?-1:1)))))return true}break}}
 return false}
function isSac(fen,mv){if(!sacMaybe(fen,mv))return false;const c=new Chess(fen);const m=c.move({from:mv.from,to:mv.to,promotion:'q'});if(!m)return false;const v=VAL[m.piece];if(v<3)return false;const cv=m.captured?VAL[m.captured]:0;
 const caps=c.moves({verbose:true}).filter(x=>x.to===m.to&&x.captured);if(!caps.length)return false;caps.sort((p,q)=>VAL[p.piece]-VAL[q.piece]);const lo=caps[0];c.move(lo);const recap=c.moves({verbose:true}).some(x=>x.to===m.to&&x.captured);
 return(!recap&&v-cv>=2)||(VAL[lo.piece]<v&&v-VAL[lo.piece]>=2&&v-cv>=2)}
function classify(g){const E=g.rv||g.ev;if(!E)return[];const th=SENS[S.sens];const out=[];let prev=0;
 for(let i=0;i<g.mv.length;i++){const a=E[i],b=E[i+1];if(!a||!b){out.push(null);prev=0;continue}const sg=i%2?-1:1,mv=g.mv[i];const wb=wp(a.c*sg),wa=wp(b.c*sg);const isBest=a.b===mv.uci;const drop=isBest?0:Math.max(0,wb-wa);let k;
  if(drop>=th[0])k=prev>=12&&drop<th[2]?'miss':drop>=th[2]?'blunder':drop>=th[1]?'mistake':'inacc';
  else if(i<20&&(BOOKSET.has(keyOf(g.fens[i])+'|'+mv.san)||(i<8&&drop<=2)))k='book';
  else if((isBest||drop<=1.5)&&wa>=45&&wb<97&&isSac(g.fens[i],mv))k='brilliant';
  else if(isBest&&a.alt&&wb<95&&wa>=30&&wp(a.c*sg)-wp(a.alt.c*sg)>=12)k='great';
  else if(isBest)k='best';else if(drop<2)k='excellent';else k='good';
  out.push({k,drop,wb,wa,acc:moveAcc(drop)});prev=drop}
 return out}
function spentTimes(g){const out=[];for(let i=0;i<g.mv.length;i++){const now=g.clk[i],prev=i>=2?g.clk[i-2]:g.base;out.push(now!=null&&prev?Math.max(0,prev-now+(i>=2?(g.inc||0):0)):null)}return out}
const fmtS=s=>s==null?'':s>=60?`${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,'0')}`:`${s<10?s.toFixed(1):Math.round(s)}s`;
function moveDoes(fen,uci,you){const c=new Chess(fen);const m=uci&&c.move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]||'q'});if(!m)return'';if(c.in_checkmate())return'delivers checkmate';const p=[],y=you?'your':'the';
 if(m.captured)p.push(`takes the ${PN[m.captured]} on ${m.to}`);if(m.flags.includes('k')||m.flags.includes('q'))p.push(`castles ${y} king to safety`);if(m.promotion)p.push('promotes the pawn');if(c.in_check())p.push('gives check');
 if(!p.length){const fp=c.fen().split(' ');fp[1]=m.color;fp[3]='-';c.load(fp.join(' '));const hits=(()=>{try{return c.moves({verbose:true}).filter(x=>x.from===m.to&&x.captured&&VAL[x.captured]>=3)}catch(e){return[]}})();
  if(hits.length)p.push(`attacks the ${PN[hits[0].captured]} on ${hits[0].to}`);else if('nb'.includes(m.piece)&&/[18]/.test(m.from[1]))p.push(`develops ${y} ${PN[m.piece]}`);else if(m.piece==='p'&&'cdef'.includes(m.to[0])&&/[3456]/.test(m.to[1]))p.push('fights for the center');else if(m.piece==='p')p.push(`pushes the ${m.to[0]}-pawn`);else p.push(`improves ${y} ${PN[m.piece]}`)}
 return p.join(' and ')}
function lineMaterial(fen,pv,side){const c=new Chess(fen);const m0=material(fen);for(const u of(pv||[]).slice(0,6)){if(!c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'}))break}return(material(c.fen())-m0)*(side==='w'?1:-1)}
function explain(g,i,C){const E=g.rv||g.ev,c=C[i];if(!c)return'<span class="mut">This move hasn\'t been analyzed yet.</span>';const mv=g.mv[i],side=i%2?'b':'w',mine=side===g.me,who=mine?'You':esc(g.oppName),opp=mine?esc(g.oppName):'you';const a=E[i],b=E[i+1];
 const best=uciSan(g.fens[i],a.b),bestDoes=moveDoes(g.fens[i],a.b,mine),line=pvSan(g.fens[i],a.pv).slice(0,6).join(' ');const K=KIND[c.k][0];
 if(c.k==='book')return`<b>${esc(mv.san)}</b> is a book move: standard opening theory.`;
 if(c.k==='brilliant')return`<b>${esc(mv.san)}</b> is a sound sacrifice. ${who} offered material and it works: ${moveDoes(g.fens[i],mv.uci,mine)||'the piece is left en prise'}, but taking it is bad for ${opp}.`;
 if(c.k==='great')return`<b>${esc(mv.san)}</b> is the only move: nothing else holds the position. Stockfish's next choice, ${esc(uciSan(g.fens[i],a.alt.b))}, is clearly worse.`;
 if(c.k==='best')return`<b>${esc(mv.san)}</b> is the best move. It ${moveDoes(g.fens[i],mv.uci,mine)}.`;
 if(c.k==='excellent'||c.k==='good')return`<b>${esc(mv.san)}</b> is ${c.k==='good'?'a decent move':'an excellent move'}. ${best?`Stockfish slightly prefers ${esc(best)}, which ${bestDoes}.`:''}`;
 let s=`<b>${esc(mv.san)}</b> is ${c.k==='inacc'?'an inaccuracy':'a '+K.toLowerCase()}`;
 if(c.k==='miss'){const pm=g.mv[i-1];s+=`: ${mine?esc(g.oppName):'you'} had just gone wrong with ${esc(pm?pm.san:'')}, and this misses the punishment.`}else s+='.';
 const rep=b&&b.b?uciSan(g.fens[i+1],b.b):'',mt=b&&b.mt!=null&&Math.abs(b.c)>=9000?b.mt:null;
 if(mt!=null&&(mt>0)!==(side==='w'))s+=` It allows mate in ${Math.abs(mt)}${rep?`, starting with ${esc(rep)}`:''}.`;
 else if(rep){const lm=lineMaterial(g.fens[i+1],b.pv,side);const cm=new Chess(g.fens[i+1]),rm=cm.move(rep,{sloppy:true});
  s+=rm&&rm.captured?` ${mine?esc(g.oppName):'You'} can answer ${esc(rep)}, taking the ${PN[rm.captured]} on ${rm.to}${lm<=-2.5?` and ${mine?'you end':'they end'} up material down`:''}.`:lm<=-2.5?` After ${esc(rep)} ${mine?'you lose':'they lose'} material by force.`:` ${mine?esc(g.oppName):'You'} can answer ${esc(rep)} and take over.`}
 s+=` ${c.k==='miss'?'Instead':'Better was'} <b class="mono" style="color:var(--good)">${esc(best)}</b>, which ${bestDoes}.`;
 if(line)s+=` <span class="mut mono">${esc(line)}</span>`;
 s+=` <span class="mut">(winning chances ${Math.round(c.wb)}% → ${Math.round(c.wa)}%)</span>`;return s}
function keyMoments(g,C){const out=[];C.forEach((c,i)=>{if(c&&['brilliant','great','miss','mistake','blunder'].includes(c.k))out.push(i)});return out}

/* review data: two best moves per position, cached */
async function deepReview(g){const tok=++gRevTok;const key=`rv:${g.site}:${g.id}`;const cached=await IDB.get(key);if(cached&&cached.length===g.fens.length){g.rv=cached;if(!g.ev)g.ev=cached;return true}
 const e=getEng(),d=Math.max(12,S.depth),rv=[];for(let i=0;i<g.fens.length;i++){if(tok!==gRevTok)return false;const f=g.fens[i];
  if(i===g.fens.length-1&&g.end){const s=f.split(' ')[1]==='w'?1:-1;rv.push(g.end==='mate'?{c:-s*10000,mt:-s}:{c:0});continue}
  rv.push(toWhite(await e.go(f,d,2),f));const st=$('#gRevSt');if(st)st.innerHTML=`<span class="spin"></span>Running full review at depth ${d}: ${Math.round(i/g.fens.length*100)}%`}
 g.rv=rv;if(!g.ev)g.ev=rv;await IDB.set(key,rv);addIdx(key);anDirty(key);return tok===gRevTok}

// How far each analyzed game swung, from your side: best and worst win chance you faced on your own moves, and the move (ti) where a winning position lost the most.
function gSwing(g){if(!g.ev)return null;if(g.sw&&g.sw.ev===g.ev)return g.sw;const sg=g.me==='w'?1:-1,me=g.me==='w'?0:1;let peak=0,low=100,ol=100,pi=-1,ti=-1,td=0;
 // peak and low: your win chance with you to move. ol: your win chance at its lowest with the opponent to move, which is their best moment seen the way yours is.
 for(let i=0;i<g.ev.length&&i<g.fens.length;i++){const a=g.ev[i];if(!a)continue;const w=wp(a.c*sg);if(i%2!==me){if(w<ol)ol=w;continue}if(w>peak){peak=w;pi=i}if(w<low)low=w;const b=g.ev[i+1];if(b&&w>=80){const d=w-wp(b.c*sg);if(d>td){td=d;ti=i}}}
 return g.sw={ev:g.ev,peak,low,ol,pi,ti:ti>=0?ti:pi,td}}
const G_KINDS=[['any','Any kind'],['thrown','Winning, but not won'],['saved','Losing, but saved'],['time','Lost on time'],['upset','Beat a higher-rated player'],['slip','Lost to a lower-rated player'],['short','25 moves or fewer'],['long','60 moves or more']];
let gKf='any';
function gKindOk(g,k){const n=Math.ceil(g.mv.length/2),sw=k==='thrown'||k==='saved'?gSwing(g):null;
 return k==='any'||(k==='thrown'&&!!sw&&sw.peak>=85&&g.res!=='W')||(k==='saved'&&!!sw&&sw.low<=15&&g.res!=='L')||(k==='time'&&g.res==='L'&&stEnd(g)==='On time')||(k==='upset'&&g.res==='W'&&g.my>0&&g.opp-g.my>=50)||(k==='slip'&&g.res==='L'&&g.opp>0&&g.my-g.opp>=50)||(k==='short'&&n<=25)||(k==='long'&&n>=60)}
// Open Game breakdown showing one kind of game (used by the Patterns page).
function showGamesKind(k){gKf=k;gShowN=60;location.hash='#games';const e=$('#gKf');if(e)e.value=k;renderGames()}
/* list */
function renderGames(){if(!G.length){$('#gEmpty').innerHTML='<div class="empty">Pull your games on Games &amp; filters first.</div>';$('#gPlay').hidden=true;$('#gTable').hidden=true;return}
 $('#gEmpty').innerHTML='';$('#gPlay').hidden=false;$('#gTable').hidden=false;const q=($('#gQ')?.value||'').toLowerCase(),rf=$('#gRf')?.value||'any',af=$('#gAf')?.value||'any';
 const so=$('#gSo')?.value||'new',SO_={new:(a,b)=>b.ts-a.ts,old:(a,b)=>a.ts-b.ts,hi:(a,b)=>(b.opp||0)-(a.opp||0),lo:(a,b)=>(a.opp||0)-(b.opp||0),gap:(a,b)=>((b.opp||0)-(b.my||0))-((a.opp||0)-(a.my||0))};
 const list=G.slice().sort(SO_[so]).filter(g=>ofOk(g)&&(!q||(g.oppName+' '+g.open).toLowerCase().includes(q))&&(rf==='any'||g.res===rf)&&(af==='any'||(af==='y')===!!g.ev)&&gKindOk(g,gKf));
 const accOf=g=>g.ms&&g.ms.length?(g.ms.reduce((s,m)=>s+m.acc,0)/g.ms.length).toFixed(1)+'%':'–';
 if(!$('#gQ'))$('#gTable').innerHTML=`<div class="tbar" style="margin-bottom:10px"><label>Search<input id="gQ" placeholder="Opponent or opening" spellcheck="false"></label><label>Result<select id="gRf"><option value="any">All</option><option value="W">Wins</option><option value="L">Losses</option><option value="D">Draws</option></select></label><label>Status<select id="gAf"><option value="any">All games</option><option value="y">Analyzed</option><option value="n">Not analyzed yet</option></select></label><label>Kind<select id="gKf">${G_KINDS.map(([k,l])=>`<option value="${k}"${k===gKf?' selected':''}>${l}</option>`).join('')}</select></label><label>Sort<select id="gSo"><option value="new">Newest first</option><option value="old">Oldest first</option><option value="hi">Highest-rated opponent</option><option value="lo">Lowest-rated opponent</option><option value="gap">Biggest rating gap (stronger opponents first)</option></select></label></div><div id="gRows"></div>`;
 $('#gRows').innerHTML=`<table class="stack"><thead><tr><th>Date</th><th>Opponent</th><th>Side</th><th>Opening</th><th>Result</th><th class="n">Accuracy</th><th></th></tr></thead><tbody>${list.slice(0,gShowN).map(g=>`<tr class="click${g===gSel?' cur':''}" data-gi="${G.indexOf(g)}" tabindex="0"><td>${esc(g.date)}</td><td>${esc(g.oppName)} <span class="mut">${g.opp||''}</span></td><td>${sideN(g.me)}</td><td>${esc(g.fam)}</td><td style="color:var(--${g.res==='W'?'good':g.res==='L'?'bad':'mut'});font-weight:600">${g.res==='W'?'Won':g.res==='L'?'Lost':'Draw'}</td><td class="n">${accOf(g)}</td><td>${g.rv?'<span class="tag g">Reviewed</span>':g.ev?'':'<span class="mut" style="font-size:13px">Review</span>'}</td></tr>`).join('')}</tbody></table>${list.length>gShowN?`<button class="btn" id="gMore" style="margin-top:12px">Show more (${fmt(list.length-gShowN)} left)</button>`:''}<p class="note">${fmt(list.length)} game${list.length===1?'':'s'}${OF.v!=='all'?' against '+esc(ofLabel())+' (change it with the opponent filter at the top)':''}. Click any game, analyzed or not, for a full review.</p>`;
 if($('#gMore'))$('#gMore').onclick=()=>{gShowN+=100;renderGames()};
 // The first game is opened when this page is looked at, not on every rebuild: opening it draws the board, reads the opening book and may start a full engine review.
 if(!gSel&&$('#v-games').classList.contains('on')){const first=list.find(g=>g.ev)||list[0];if(first)gameReport(first)}}
addEventListener('hashchange',()=>{if(location.hash==='#games'&&!gSel&&G.length)setTimeout(()=>{if(!gSel)renderGames()},90)});
document.addEventListener('input',e=>{if(e.target.id==='gQ'){gShowN=60;renderGames()}});document.addEventListener('change',e=>{if(e.target.id==='gKf')gKf=e.target.value;if(e.target.id==='gRf'||e.target.id==='gAf'||e.target.id==='gSo'||e.target.id==='gKf'){gShowN=60;renderGames()}});

/* review screen */
async function gameReport(g){gSel=g;gExp=null;gRetry=null;gThreat=false;$$('#gRows tr[data-gi]').forEach(r=>r.classList.toggle('cur',G[+r.dataset.gi]===g));
 pbar($('#gTop'),g.oppName,(g.opp?g.opp+', ':'')+sideN(g.me==='w'?'b':'w'),g.me==='w'?'b':'w');pbar($('#gBot'),USER||'You',(g.my?g.my+', ':'')+sideN(g.me),g.me);
 drawReview(true);if(!g.rv){const done=await deepReview(g);if(done&&gSel===g){drawReview(false);renderGames()}}}
function drawReview(first){const g=gSel;if(!g)return;const C=g.C=classify(g),E=g.rv||g.ev;const k0=first?null:GNAV.i;
 const acc=s=>{const x=C.filter((c,i)=>c&&(i%2?'b':'w')===s);return x.length?x.reduce((a,c)=>a+c.acc,0)/x.length:null};const aw=acc('w'),ab=acc('b');
 $('#gHead').innerHTML=`<div class="rvh"><div><b>${g.res==='W'?'You won':g.res==='L'?'You lost':'Draw'}</b> against ${esc(g.oppName)}, ${esc(g.date)}<br><span class="mut" style="font-size:14px">${esc(g.open)}${g.url&&/^https:\/\//.test(g.url)?`, <a href="${esc(g.url)}" target="_blank" rel="noopener">open on ${g.site==='lichess'?'Lichess':'Chess.com'}</a>`:''}</span></div>
  <div class="accs"><div class="acc w"><b>${aw!=null?aw.toFixed(1):'–'}</b><span>White${g.me==='w'?' (you)':''}</span></div><div class="acc b"><b>${ab!=null?ab.toFixed(1):'–'}</b><span>Black${g.me==='b'?' (you)':''}</span></div></div></div>
  <p class="note" id="gRevSt" style="margin:6px 0 0">${g.rv?'Full review: two best moves checked at every position.':`<span class="spin"></span>${E?'Quick review shown. Running the full review for sacrifices and only moves…':'Reviewing this game with Stockfish…'}`}</p><details class="legend2"><summary>What do the symbols mean?</summary><ul>${KORDER.map(k=>`<li>${badge(k)} <b>${KIND[k][0]}</b> <span class="mut">${{brilliant:'a good sacrifice that works',great:'the only move that holds the position',best:"Stockfish's top move",excellent:'almost as good as the best',good:'a decent move, but there was better',book:'standard opening theory',inacc:'a small slip',mistake:'a clear error',miss:'failed to punish the opponent\'s mistake',blunder:'a big error that changes the result'}[k]}</span></li>`).join('')}</ul></details>`;
 drawGraph(g,C);GNAV.set(g.mv.map((m,i)=>({san:m.san,uci:m.uci,fen:g.fens[i+1],cls:C[i]?'k-'+C[i].k:'',mark:C[i]&&['brilliant','great','inacc','mistake','miss','blunder'].includes(C[i].k)?KIND[C[i].k][1]:''})),START);
 renderReport(g,C);const km=keyMoments(g,C);GNAV.go(k0!=null?k0:(km.length?km[0]+1:0))}
function drawGraph(g,C){const s=$('#gFig svg'),E=g.rv||g.ev;if(!E){s.innerHTML='';return}const n=E.length,sp=spentTimes(g),mxs=Math.max(1,...sp.filter(x=>x!=null));
 const draw=()=>{const W=s.clientWidth,H=s.clientHeight;if(!W)return;const GH=H-26;const X=i=>i/(Math.max(1,n-1))*W,Y=e=>(1-wp(e.c)/100)*GH;
  let o=`<rect width="${W}" height="${GH}" fill="#3a3a37"/><polygon points="0,${GH} ${E.map((e,i)=>`${X(i).toFixed(1)},${Y(e).toFixed(1)}`).join(' ')} ${W},${GH}" fill="#f1f1ec"/><line x1="0" x2="${W}" y1="${GH/2}" y2="${GH/2}" stroke="#8f918a" stroke-dasharray="3 3"/>`;
  C.forEach((c,i)=>{if(c&&['brilliant','great','miss','mistake','blunder'].includes(c.k)&&E[i+1])o+=`<circle cx="${X(i+1)}" cy="${Y(E[i+1])}" r="4.5" fill="${KIND[c.k][2]}" stroke="#fff" stroke-width="1.5"><title>${Math.floor(i/2)+1}${i%2?'...':'.'} ${esc(g.mv[i].san)}: ${KIND[c.k][0]}</title></circle>`});
  if(sp.some(x=>x!=null)){const bw=Math.max(1,W/n-1);sp.forEach((t,i)=>{if(t==null||(i%2?'b':'w')!==g.me)return;const h=Math.max(1,t/mxs*20);o+=`<rect x="${X(i+1)-bw/2}" y="${H-h}" width="${bw}" height="${h}" fill="${C[i]&&['mistake','blunder','miss'].includes(C[i].k)?'var(--bad)':'var(--acc)'}" opacity=".75"><title>Move ${Math.floor(i/2)+1}: ${fmtS(t)}</title></rect>`})}
  o+=`<line id="gCur" x1="${X(GNAV.i)}" x2="${X(GNAV.i)}" y1="0" y2="${GH}" stroke="var(--acc)" stroke-width="2"/>`;s.innerHTML=o};
 if(gRO)gRO.disconnect();gRO=new ResizeObserver(draw);gRO.observe(s);draw();s.onclick=e=>{const r=s.getBoundingClientRect();GNAV.go(Math.round((e.clientX-r.left)/r.width*(n-1)))}}
function evalBar(e){const w=e?wp(e.c):50;const flip=gSel&&gSel.me==='b';const wb=!e||e.c>=0;$('#gEval').innerHTML=`<i style="height:${w}%;${flip?'top:0':'bottom:0'}"></i><span class="${wb!==flip?'lo':'hi'}" style="color:${wb?'#222':'#fff'}">${e?evTxt(e).replace('+','').replace('−',''):''}</span>`}
function gStep(k){const g=gSel;if(!g)return;if(g.fens[k])opxUpdate($('#gOpx'),g.fens[k],g.fens.slice(0,k+1),{vars:k<40,pickLabel:'opens on the analysis board',pick:(san,f)=>exploreVar(f,san,g.me,'From your game against '+g.oppName)});gExp=null;gRetry=null;const E=g.rv||g.ev,C=g.C||[];const s=$('#gFig svg');const l=s&&s.querySelector('#gCur');if(l&&E){const x=k/(Math.max(1,E.length-1))*s.clientWidth;l.setAttribute('x1',x);l.setAttribute('x2',x)}
 const i=k-1,mv=g.mv[i],c=C[i],shapes=[];if(mv&&c){shapes.push(badgeShape(mv.to,c.k));if(['inacc','mistake','miss','blunder'].includes(c.k)&&E[i])shapes.push(arrow(E[i].b,'green'))}
 if(gThreat)showThreat(g.fens[k]);
 GB.show(g.fens[k],{flip:g.me==='b',last:mv?[mv.from,mv.to]:undefined,shapes});evalBar(E&&E[k]);renderCoach(k);if(gTab==='analysis')liveLines(g.fens[k])}
function renderCoach(k){const g=gSel,C=g.C||[],i=k-1,mv=g.mv[i],c=C[i];const km=keyMoments(g,C);const sp=spentTimes(g);
 let h='';if(!mv)h=`<div class="coach"><p>Start of the game. Press <b>Next key moment</b> to jump straight to the moves that decided it, or step through with ← →.</p></div>`;
 else{const mine=(i%2?'b':'w')===g.me;h=`<div class="coach"><div class="ch">${c?badge(c.k,true):''}<span><b>${Math.floor(i/2)+1}${i%2?'...':'.'} ${esc(mv.san)}</b> ${c?`<span class="mut">${KIND[c.k][0]}</span>`:''}${mine?'':` <span class="mut">by ${esc(g.oppName)}</span>`}</span>${sp[i]!=null?`<span class="tm" title="Time spent on this move">${fmtS(sp[i])}</span>`:''}</div><p>${explain(g,i,C)}</p>
  <div class="btns">${mine&&c&&['inacc','mistake','miss','blunder'].includes(c.k)?'<button class="btn pri sm" id="gRetry">Retry this move</button>':''}${c&&(g.rv||g.ev)[i]?.pv?.length?'<button class="btn sm" id="gBest">Show best line</button>':''}<button class="btn sm" id="gThr" aria-pressed="${gThreat}">${gThreat?'Hide threats':'Show threats'}</button><button class="btn sm" data-labg="${G.indexOf(g)}:${i}">Open in analysis board</button>${c&&['mistake','blunder','miss'].includes(c.k)&&mine&&g.ms?`<button class="btn sm" data-vid="${motTopic[(g.ms.find(m=>m.i===i)||{}).mot]||'blunders'}">Watch a lesson</button>`:''}</div></div>`;
  h+=historyHere(g,i)}
 h+=`<div class="btns kmn"><button class="btn sm" id="gPk"${km.some(x=>x+1<k)?'':' disabled'}>‹ Previous key moment</button><button class="btn sm pri" id="gNk"${km.some(x=>x+1>k)?'':' disabled'}>Next key moment ›</button></div>`;
 $('#gCoach').innerHTML=h;const on=(id,f)=>{const b=$(id);if(b)b.onclick=f};
 on('#gNk',()=>{const n=km.find(x=>x+1>k);if(n!=null)GNAV.go(n+1)});on('#gPk',()=>{const p=km.filter(x=>x+1<k).pop();if(p!=null)GNAV.go(p+1)});
 on('#gRetry',()=>startRetry(i));on('#gBest',()=>playBest(i));on('#gThr',()=>{gThreat=!gThreat;gStep(GNAV.i)})}
function historyHere(g,i){const mine=(i%2?'b':'w')===g.me;if(!mine)return'';const key=keyOf(g.fens[i]);const hits=(POSIDX.get(key)||[]).filter(x=>x.g!==g);const rp=REPIDX.get(key);
 if(!hits.length&&!(rp&&rp.side===g.me))return'';const by={};for(const x of hits){const s=x.g.mv[x.i].san;(by[s]=by[s]||{n:0,p:0});by[s].n++;by[s].p+=x.g.res==='W'?1:x.g.res==='D'?.5:0}
 const parts=Object.entries(by).sort((a,b)=>b[1].n-a[1].n).map(([s,o])=>`<b class="mono">${esc(s)}</b> ${o.n}× (scored ${pct(o.p/o.n*100)})`);
 return`<div class="hist"><b>Your history here</b><p style="margin:4px 0 0">${hits.length?`You've reached this exact position in ${hits.length} other game${hits.length>1?'s':''}. You played ${parts.join(', ')}.`:''}${rp&&rp.side===g.me?` Your opening course (${esc(rp.name)}) plays <b class="mono" style="color:var(--good)">${esc(rp.san)}</b> here.${rp.san!==g.mv[i].san?' <button class="btn sm" data-rep="'+(REP.find(o=>o.name===rp.name)||{}).id+'">Practice the line</button>':''}`:''}</p></div>`}
function startRetry(i){const g=gSel,E=g.rv||g.ev;gRetry={i,tries:0};const pm=g.mv[i-1];const last=pm?[pm.from,pm.to]:undefined;
 $('#gCoach').querySelector('.coach p').innerHTML=`<b>Find a better move for ${sideN(i%2?'b':'w')}.</b> Make your move on the board.`;
 const ask=()=>{if(gRetry)GB.play(new Chess(g.fens[i]),handler,{flip:g.me==='b',last})};evalBar(E[i]);
 const handler=async(o,d)=>{const c=new Chess(g.fens[i]);const m=c.move({from:o,to:d,promotion:'q'});if(!m)return;const u=m.from+m.to+(m.promotion||'');sfx(m.captured?'cap':'move');const sg=i%2?-1:1;let ok=u===E[i].b,loss=0;
  if(!ok){GB.lock();const r=toWhite(await getEng().go(c.fen(),Math.max(10,S.depth)),c.fen());loss=wp(E[i].c*sg)-wp(r.c*sg);ok=loss<=5}
  const p=$('#gCoach .coach p');if(!p||!gRetry)return;gRetry.tries++;
  if(ok){sfx('ok');record(gRetry.tries===1);p.innerHTML=`<b>${u===E[i].b?'Correct':'Good find'}: ${esc(m.san)}.</b> ${u===E[i].b?"That is Stockfish's top move.":`Stockfish slightly prefers ${esc(uciSan(g.fens[i],E[i].b))}.`} <span class="mut mono">${esc(pvSan(g.fens[i],E[i].pv).slice(0,6).join(' '))}</span>`;GB.show(c.fen(),{flip:g.me==='b',last:[m.from,m.to],shapes:[badgeShape(m.to,'best')]});gRetry=null}
  else{sfx('err');p.innerHTML=`<b>${esc(m.san)} isn't it</b>${loss?` (it costs about ${Math.round(loss)}% winning chances)`:''}. Try again, or press Show best line.`;setTimeout(ask,350)}};
 ask()}
let gAuto=null;
function playBest(i){const g=gSel,E=g.rv||g.ev;clearInterval(gAuto);const c=new Chess(g.fens[i]);const pv=E[i].pv||[];let j=0;GB.show(g.fens[i],{flip:g.me==='b',shapes:[arrow(pv[0],'green')]});
 gAuto=setInterval(()=>{const u=pv[j++];const m=u&&c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(!m){clearInterval(gAuto);return}sfx(m.captured?'cap':'move');GB.show(c.fen(),{flip:g.me==='b',last:[m.from,m.to],shapes:[arrow(pv[j],'blue')]})},Math.max(600,OPT.reply+300))}
async function showThreat(fen){if(inCheck(fen))return;const p=fen.split(' ');p[1]=p[1]==='w'?'b':'w';p[3]='-';const f2=p.join(' ');let r;try{r=await getEng().go(f2,10)}catch(e){return}if(!gThreat||!gSel)return;const u=r&&r.best;if(u&&u!=='(none)'){const cur=GB.cg.state.drawable.autoShapes||[];GB.shapes([...cur,arrow(u,'yellow')]);const n=$('#gCoach .coach p');if(n&&!n.querySelector('.thr'))n.insertAdjacentHTML('beforeend',` <span class="thr">Threat (yellow): ${esc(uciSan(f2,u))}.</span>`)}}
async function liveLines(fen,label){const tok=++gLiveTok;$('#gLines').innerHTML='<p class="mut">Stockfish is thinking…</p>';let r;try{r=await getEng().go(fen,14,2)}catch(e){return}if(tok!==gLiveTok)return;const w=toWhite(r,fen);
 const row=(e,u,pv)=>`<div class="eline"><span class="ev ${e.c>=0?'pos':'neg'}">${evTxt(e)}</span><span class="mono">${esc(pvSan(fen,pv).slice(0,8).join(' '))}</span></div>`;
 $('#gLines').innerHTML=(label?`<p class="note" style="margin:0 0 6px">${label}</p>`:'')+row(w,w.b,w.pv)+(w.alt?row(w.alt,w.alt.b,w.alt.pv):'');if(gExp)evalBar(w)}
function exploreFrom(k){const g=gSel;if(!g)return;gExp={k,ch:new Chess(g.fens[k]),moves:[]};const go=()=>{GB.play(gExp.ch,(o,d)=>{const m=gExp.ch.move({from:o,to:d,promotion:'q'});if(!m)return;sfx(m.captured?'cap':'move');gExp.moves.push(m.san);$('#gExpL').innerHTML=`Your line from move ${Math.ceil(k/2)||1}: <span class="mono">${esc(gExp.moves.join(' '))}</span> <button class="btn sm" id="gExpBack">Back to the game</button>`;$('#gExpBack').onclick=()=>gStep(GNAV.i);liveLines(gExp.ch.fen(),'Evaluation of your line');go()},{flip:g.me==='b',last:undefined})};go();
 $('#gExpL').innerHTML='Make any move on the board to explore. Stockfish evaluates your line as you go.'}
function setGTab(t){gTab=t;$$('#gTabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));$$('.gpane').forEach(p=>p.hidden=p.id!=='gp-'+t);if(t==='analysis'&&gSel){exploreFrom(GNAV.i);liveLines(gSel.fens[GNAV.i])}else if(gSel&&gExp)gStep(GNAV.i)}
$('#gTabs').onclick=e=>{const b=e.target.closest('[data-t]');if(b)setGTab(b.dataset.t)};
function renderReport(g,C){const cnt={w:{},b:{}};C.forEach((c,i)=>{if(c){const s=i%2?'b':'w';cnt[s][c.k]=(cnt[s][c.k]||0)+1}});
 const phAcc=(s,ph)=>{const x=C.map((c,i)=>({c,i})).filter(o=>o.c&&(o.i%2?'b':'w')===s&&phaseOf(g.fens[o.i],o.i)===ph);return x.length?(x.reduce((a,o)=>a+o.c.acc,0)/x.length).toFixed(0)+'%':'–'};
 const E=g.rv||g.ev;const km=keyMoments(g,C);const sp=spentTimes(g);const me=g.me,sg=me==='w'?1:-1;
 // narrative
 const nar=[];if(E){const wps=E.map(e=>wp(e.c*sg));const lb=C.findIndex(c=>c&&c.k!=='book');if(lb>0)nar.push(`The game left known theory at move ${Math.floor(lb/2)+1}.`);
  let tp=-1,tpd=0;C.forEach((c,i)=>{if(c&&c.drop>tpd){tpd=c.drop;tp=i}});if(tp>=0&&tpd>=15){const mine=(tp%2?'b':'w')===me;nar.push(`The biggest turning point was ${Math.floor(tp/2)+1}${tp%2?'...':'.'} ${esc(g.mv[tp].san)} by ${mine?'you':esc(g.oppName)}, which swung ${mine?'your':'their'} winning chances by ${Math.round(tpd)}%.`)}
  const mx=Math.max(...wps);const mxi=wps.indexOf(mx);if(g.res!=='W'&&mx>=80)nar.push(`You had a winning position around move ${Math.floor(mxi/2)+1} (${Math.round(mx)}% winning chances) and didn't convert it.`);
  const mn=Math.min(...wps);if(g.res!=='L'&&mn<=20)nar.push(`You were clearly losing around move ${Math.floor(wps.indexOf(mn)/2)+1} and saved the game. Good fighting.`);
  const better=wps.filter(w=>w>=60).length,worse=wps.filter(w=>w<=40).length;nar.push(`You were better in ${pct(better/wps.length*100)} of the positions and worse in ${pct(worse/wps.length*100)}.`)}
 const mySp=sp.map((t,i)=>({t,i})).filter(o=>o.t!=null&&(o.i%2?'b':'w')===me);const tips=[];
 if(mySp.length&&g.base){const tot=mySp.reduce((a,o)=>a+o.t,0);const big=mySp.slice().sort((a,b)=>b.t-a.t)[0];tips.push(`Your longest think: ${fmtS(big.t)} on move ${Math.floor(big.i/2)+1} (${pct(big.t/Math.max(1,tot)*100)} of the time you used).`);
  const fast=mySp.filter(o=>o.t<3&&C[o.i]&&['mistake','blunder','miss'].includes(C[o.i].k));if(fast.length)tips.push(`You made ${fast.length} of your mistakes in under 3 seconds: ${fast.slice(0,3).map(o=>`${Math.floor(o.i/2)+1}${o.i%2?'...':'.'} ${esc(g.mv[o.i].san)}`).join(', ')}. Slowing down for one blunder check would have helped.`);
  const lowI=mySp.find(o=>g.clk[o.i]!=null&&g.clk[o.i]<Math.max(15,g.base*.1));if(lowI)tips.push(`You were in time trouble (under 10% of your clock) from move ${Math.floor(lowI.i/2)+1}.`)}
 const train=[];const myBad=C.map((c,i)=>({c,i})).filter(o=>o.c&&(o.i%2?'b':'w')===me&&['mistake','blunder','miss'].includes(o.c.k));
 if(myBad.length&&R){const d=R.drills.find(x=>x.key===keyOf(g.fens[myBad[0].i]));if(d)train.push(`<button class="btn sm" data-drill="${esc(d.key)}">Drill your worst moment as a puzzle</button>`)}
 const rep=REP.find(o=>o.side===me&&o.fams.includes(g.fam));if(rep)train.push(`<button class="btn sm" data-rep="${rep.id}">Opening course: ${esc(rep.name)}</button>`);
 const mm=g.ms&&myBad.length?(g.ms.find(m=>m.i===myBad[0].i)||{}).mot:null;if(mm&&motTopic[mm])train.push(`<button class="btn sm" data-vid="${motTopic[mm]}">Lesson: ${esc(VT[motTopic[mm]].t)}</button>`);
 $('#gp-report').innerHTML=`<h3 style="margin:0 0 8px">How this game was decided</h3>${nar.length?`<ul class="plist">${nar.map(x=>`<li>${x}</li>`).join('')}</ul>`:'<p class="mut">Waiting for the review.</p>'}
 ${tips.length?`<h3 style="margin:14px 0 8px">Your clock</h3><ul class="plist">${tips.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}
 ${train.length?`<h3 style="margin:14px 0 8px">Train what went wrong</h3><div class="btns">${train.join('')}</div>`:''}
 <h3 style="margin:16px 0 8px">Move quality</h3><table class="ktab"><thead><tr><th>White${me==='w'?' (you)':''}</th><th></th><th>Black${me==='b'?' (you)':''}</th></tr></thead><tbody>${KORDER.map(k=>`<tr><td class="n">${cnt.w[k]||0}</td><td>${badge(k)} ${KIND[k][0]}</td><td class="n">${cnt.b[k]||0}</td></tr>`).join('')}</tbody></table>
 <h3 style="margin:16px 0 8px">Accuracy by phase</h3><table class="ktab"><thead><tr><th>White</th><th></th><th>Black</th></tr></thead><tbody>${['open','mid','end'].map(p=>`<tr><td class="n">${phAcc('w',p)}</td><td>${PH[p]}</td><td class="n">${phAcc('b',p)}</td></tr>`).join('')}</tbody></table>
 ${km.length?`<h3 style="margin:16px 0 8px">Key moments</h3><div class="kmlist">${km.map(i=>`<button type="button" class="kmi" data-ply="${i+1}">${badge(C[i].k)} <span class="mono">${Math.floor(i/2)+1}${i%2?'...':'.'} ${esc(g.mv[i].san)}</span> <span class="mut">${(i%2?'b':'w')===me?'you':esc(g.oppName)}</span></button>`).join('')}</div>`:''}`}
document.addEventListener('click',e=>{const r=e.target.closest('tr[data-gi]');if(r){gameReport(G[+r.dataset.gi]);setGTab('coach');$('#gPlay').scrollIntoView({behavior:'smooth',block:'start'});return}const k=e.target.closest('.kmi');if(k){setGTab('coach');GNAV.go(+k.dataset.ply)}});
