/* ---------- opening explorer: commentary, threats, variations, your games ---------- */
const OX={me:'w',tab:'explain',threats:true,bd:null,nav:null,start:START,seq:0,both:false};
// Course commentary indexed by position + move.
let COMM=null;function commIdx(){if(COMM&&COMM.n===REPL.length)return COMM;COMM=new Map();COMM.n=REPL.length;for(const l of REPL)for(const m of l.p){const k=keyOf(m.before)+'|'+m.san;if(m.c&&!COMM.has(k))COMM.set(k,{c:m.c,o:l.op,l})}return COMM}
// Every position your games reached in the first 30 plies.
let POSG=null,POSGs='';function posGames(){const st=G.length+':'+(G[0]&&G[0].url||'');if(POSG&&POSGs===st)return POSG;POSG=new Map();POSGs=st;
 for(const g of G)for(let j=0;j<=Math.min(g.mv.length,30);j++){const k=keyOf(g.fens[j]);let a=POSG.get(k);if(!a)POSG.set(k,a=[]);if(!a.length||a[a.length-1].g!==g)a.push({g,j})}return POSG}
function bookExit(g){if(g._bx!==undefined)return g._bx;const B=obBuild();let r=null;for(let j=0;j<Math.min(g.mv.length,40);j++){if(!B.has(keyOf(g.fens[j+1]))){r={j,san:g.mv[j].san,mine:(j%2===0?'w':'b')===g.me};break}}g._bx=r;return r}
function firstSlip(g,from){if(!g.ev)return null;const M=g.ms||derive(g);return M.find(m=>m.i>=from&&(m.cls==='m'||m.cls==='b'))||null}
const mvNo=(j,san)=>`${Math.floor(j/2)+1}${j%2?'...':'.'}${san}`;
function movesFromFens(fens){const out=[];for(let j=1;j<fens.length;j++){const c=new Chess(fens[j-1]);const t=keyOf(fens[j]);const m=c.moves({verbose:true}).find(x=>{const d=new Chess(fens[j-1]);d.move(x);return keyOf(d.fen())===t});if(!m)break;const d=new Chess(fens[j-1]);const mm=d.move(m);out.push({san:mm.san,uci:mm.from+mm.to+(mm.promotion||''),fen:d.fen()})}return out}

function oxEnsure(){if(OX.bd)return;OX.bd=new Bd($('#oxBoard'));OX.nav=new Nav($('#oxNav'),k=>oxShow(k));OX.nav.set([],START,0);
 $('#oxMe').onchange=e=>{OX.me=e.target.value;OX.bd&&oxShow(OX.nav.i)};$('#oxFlipB').onclick=()=>{OX.flip=!OX.flip;oxShow(OX.nav.i)};
 $('#oxThr').onchange=e=>{OX.threats=e.target.checked;oxShow(OX.nav.i)};$('#oxReset').onclick=()=>oxLoad(START,[],0,OX.me);
 $('#oxTabs').onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;OX.tab=b.dataset.t;oxPanel()};
 $('#oxJump').onchange=e=>{const v=e.target.value;if(!v)return;const[me,...n]=v.split('|');oxOpenFamily(me,n.join('|'));e.target.value=''}}
function oxJumpOpts(){const sel=$('#oxJump');if(!sel||!R)return;const ops=R.op.filter(o=>o.n>=2).sort((a,b)=>b.n-a.n).slice(0,24);sel.innerHTML='<option value="">Jump to one of your openings…</option>'+ops.map(o=>`<option value="${o.me}|${esc(o.name)}">${esc(o.name)} as ${sideName(o.me)} (${o.n})</option>`).join('')}
function oxLoad(start,mv,k,me){location.hash!=='#oex'&&(location.hash='#oex');OX.me=me||OX.me;OX.flip=OX.me==='b';setTimeout(()=>{oxEnsure();oxJumpOpts();$('#oxMe').value=OX.me;OX.start=start;OX.nav.set(mv,start,k==null?mv.length:k);oxMarks();OX.nav.go(k==null?mv.length:k)},60)}
function oxOpenFamily(me,fam){const games=G.filter(g=>g.me===me&&grpOf(g)===fam);if(!games.length)return;const trunk=[];
 for(let j=0;j<16;j++){const live=games.filter(g=>trunk.every((s,x)=>g.mv[x]&&g.mv[x].san===s)&&g.mv[j]);const c={};for(const g of live)c[g.mv[j].san]=(c[g.mv[j].san]||0)+1;const e=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];if(!e||e[1]<Math.max(2,live.length*.5))break;trunk.push(e[0])}
 const c=new Chess(),mv=[];for(const s of trunk){const m=c.move(s);mv.push({san:m.san,uci:m.from+m.to+(m.promotion||''),fen:c.fen()})}OX.tab='games';oxLoad(START,mv,mv.length,me);setTimeout(()=>{$$('#oxTabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===OX.tab))},120)}
function oxLoadGame(g,upto){const mv=g.mv.slice(0,upto).map((m,j)=>({san:m.san,uci:m.uci,fen:g.fens[j+1]}));OX.tab='explain';oxLoad(START,mv,mv.length,g.me)}
function oxMarks(){const B=obBuild();let left=false;OX.nav.mv.forEach((m,j)=>{const inb=B.has(keyOf(m.fen))&&!left;if(!inb&&!left){left=true;m.cls='k-left';m.mark='';m.ev='off book'}else{m.cls=inb?'k-book':'';m.ev=null;m.mark=''}});OX.nav.refresh&&OX.nav.refresh()}
function oxPlay(san){const k=OX.nav.i,fen=OX.nav.fen(k);const c=new Chess(fen);const m=c.move(san);if(!m)return;sfx(m.captured?'cap':'move');const nx=OX.nav.mv[k];const item={san:m.san,uci:m.from+m.to+(m.promotion||''),fen:c.fen()};
 if(nx&&nx.san===m.san){OX.nav.go(k+1);return}OX.nav.set(OX.nav.mv.slice(0,k).concat([item]),OX.start,k+1);oxMarks();OX.nav.go(k+1)}
function oxShow(k){if(!OX.bd)return;const fen=OX.nav.fen(k),seq=++OX.seq;const last=k>0?OX.nav.mv[k-1]:null;const hist=[OX.start,...OX.nav.mv.slice(0,k).map(m=>m.fen)];
 const c=new Chess(fen);OX.bd.play(c,(a,b)=>{const m=new Chess(fen).move({from:a,to:b,promotion:'q'});if(m)oxPlay(m.san)},{flip:OX.flip,last:last?[last.uci.slice(0,2),last.uci.slice(2,4)]:undefined,shapes:oxBookArrows(fen)});
 const nm=obName(hist);$('#oxEco').textContent=nm?nm.e:'';$('#oxName').textContent=nm?nm.n:'Opening explorer';
 opxUpdate($('#oxVars'),fen,hist,{vars:true,pickLabel:'click one to play it',pick:san=>oxPlay(san)});
 $('#oxEval').innerHTML='';OX.cur={fen,k,hist,last,seq};oxPanel();
 analyzePos(fen).then(a=>{if(OX.seq!==seq)return;OX.cur.a=a;const top=a.lines[0];if(top){const w=wp(top.c);$('#oxEval').innerHTML=`<i style="height:${w}%;${OX.flip?'top:0':'bottom:0'}"></i>`}
  const sh=oxBookArrows(fen);if(OX.threats&&realThreat(a.threat))sh.push({orig:a.threat.uci.slice(0,2),dest:a.threat.uci.slice(2,4),brush:'red'});if(OX.threats)for(const h of[...hanging(fen,'w'),...hanging(fen,'b')])sh.push({orig:h.sq,brush:'yellow'});OX.bd.shapes(sh);if(OX.tab==='explain')oxPanel()})}
function oxBookArrows(fen){const o=obAt(fen);if(!o||!o.k.size)return[];const B=obBuild();const kids=[...o.k.entries()].sort((a,b)=>((B.get(b[1])||{}).c||0)-((B.get(a[1])||{}).c||0)).slice(0,3);const c=new Chess(fen);
 return kids.map(([s],i)=>{const m=new Chess(fen).move(s);return m?{orig:m.from,dest:m.to,brush:i===0?'paleBlue':'paleGrey'}:null}).filter(Boolean)}
function oxPanel(){$$('#oxTabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===OX.tab));const el=$('#oxPanel');const cur=OX.cur;if(!cur)return;
 if(OX.tab==='explain')el.innerHTML=oxExplain(cur);else if(OX.tab==='games')el.innerHTML=oxGames(cur);else el.innerHTML=oxMoves(cur)}
function oxExplain(cur){const{fen,k,last,a}=cur;const B=obBuild();const prev=k>0?OX.nav.fen(k-1):null;const c=new Chess(fen);const turn=c.turn()==='w'?'White':'Black';
 let h='';if(last&&prev){const mover=k%2===1?'White':'Black';const kb=keyOf(prev)+'|'+last.san;const inBook=B.has(keyOf(fen));const po=obAt(prev);let main=false;if(po&&po.k.size){const best=[...po.k.entries()].sort((x,y)=>((B.get(y[1])||{}).c||0)-((B.get(x[1])||{}).c||0))[0];main=best&&best[0]===last.san}
  const nmPrev=obName(cur.hist.slice(0,-1)),nmNow=obName(cur.hist);const course=commIdx().get(kb);
  h+=`<div class="oxmv"><b class="mono" style="font-size:18px">${esc(mvNo(k-1,last.san))}</b> ${inBook?(main?'<span class="tag g">Main line</span>':'<span class="tag g">Book</span>'):'<span class="tag r">Leaves the book</span>'}${BOOKSET.has(kb)?'<span class="tag">In your courses</span>':''}</div>`;
  h+=`<p>${mover} ${esc(moveDoes(prev,last.uci,false)||'plays '+last.san)}.${nmNow&&(!nmPrev||nmNow.n!==nmPrev.n)&&inBook?` This is the <b>${esc(nmNow.n)}</b>.`:''}</p>`;
  if(course)h+=`<div class="oxc"><span class="mut" style="font-size:13px">Commentary from the ${esc(course.o.name)} course</span><p style="margin:4px 0 0">${esc(course.c)}</p></div>`;
  const pa=cur.pa;if(prev&&!pa&&!cur.paReq){cur.paReq=1;analyzePos(prev).then(x=>{if(OX.cur===cur){cur.pa=x;if(OX.tab==='explain')oxPanel()}})}
  if(pa&&pa.lines[0]){const best=pa.lines[0],bs=uciSan(prev,best.pv[0]);const sg=k%2===1?1:-1;const after=a&&a.lines[0]?a.lines[0].c:null;
   if(bs===last.san)h+=`<p>Stockfish agrees: this is the best move.</p>`;else if(after!=null){const loss=(best.c-after)*sg;if(inBook&&loss<150)h+=`<p>Established theory. Stockfish slightly prefers <b class="mono">${esc(bs)}</b>, but the difference is small.</p>`;else h+=`<p>${loss>=150?'<b>This is a mistake.</b> ':loss>=60?'Slightly inaccurate. ':''}Stockfish's choice was <b class="mono">${esc(bs)}</b>${loss>=60?`, keeping about ${(loss/100).toFixed(1)} more`:' (about the same)'}: it ${esc(moveDoes(prev,best.pv[0],false)||'improves the position')}.</p>`}}}
 else h+=`<p>${OX.start===START?'The starting position. Play a move on the board, pick one of the variations under it, or jump to one of your openings.':'Step through the moves with the arrow keys.'}</p>`;
 if(!a)return h+'<p class="mut"><span class="spin"></span> Stockfish is looking at the position…</p>';
 const top=a.lines[0];if(a.over)return h+`<p><b>${a.over}.</b></p>`;
 if(top)h+=`<h4 class="oxh4">The position</h4><p>${esc(evWords(top.c,top.mt))} (${top.c>=0?'+':''}${(top.c/100).toFixed(1)}). ${turn} to move.</p>`;
 const H=[...hanging(fen,'w'),...hanging(fen,'b')];
 const th=realThreat(a.threat);if(th||H.length){h+=`<h4 class="oxh4">Threats</h4><ul class="plist">`;if(th)h+=`<li><b>${turn==='White'?'Black':'White'} threatens <span class="mono">${esc(a.threat.san)}</span></b>, which ${esc(a.threat.desc||'wins material')}${a.threat.mate?': it leads to mate':''}. ${turn} should deal with it first.</li>`;
  for(const x of H)h+=`<li>The ${x.sq[1]&&new Chess(fen).get(x.sq)?.color==='w'?'White':'Black'} ${PN[x.type]} on ${x.sq} is loose (${esc(x.why)}).</li>`;h+='</ul><p class="note" style="margin:0">Red arrow: the threat. Yellow circles: loose pieces. Blue arrows: the most played book moves.</p>'}
 else h+=`<h4 class="oxh4">Threats</h4><p class="mut" style="margin:0">No direct threats: nothing is attacked that can't be defended.</p>`;
 if(a.lines.length){h+=`<h4 class="oxh4">Best continuations</h4><div class="oxl">${a.lines.slice(0,3).map(l=>{const s=pvSan(fen,l.pv).slice(0,6);return`<button type="button" class="oxv" data-oxpv="${esc(l.pv.slice(0,6).join(' '))}"><b class="mono">${l.c>=0?'+':''}${(l.c/100).toFixed(1)}</b><span class="oxname mono">${esc(s.join(' '))}</span><span class="oxst">play it</span></button>`}).join('')}</div>`}
 const nm=obName(cur.hist);const course=nm&&REP.find(o=>o.fams.some(f=>nm.n.startsWith(f)));if(course&&course.plans.length)h+=`<h4 class="oxh4">Plans in the ${esc(course.name)}</h4><ul class="plist">${course.plans.slice(0,3).map(p=>`<li>${esc(p)}</li>`).join('')}</ul><button class="btn sm" data-rep="${course.id}" type="button">Open the course</button>`;
 return h}
function oxGames(cur){const all=posGames().get(keyOf(cur.fen))||[];const L=all.filter(x=>OX.both||x.g.me===OX.me);if(!G.length)return'<p class="mut">Load your games to see them here.</p>';
 const tog=`<label class="tg" style="margin-bottom:8px"><input type="checkbox" id="oxBoth"${OX.both?' checked':''}> Include games as ${OX.me==='w'?'Black':'White'}</label>`;
 if(!L.length)return tog+`<p class="mut">None of your games ${all.length?`as ${sideName(OX.me)} `:''}reached this position.</p>`;
 const sc=L.reduce((s,x)=>s+(x.g.res==='W'?1:x.g.res==='D'?.5:0),0)/L.length*100;const ex=L.map(x=>bookExit(x.g)).filter(Boolean);const mine=ex.filter(e=>e.mine);
 const dev={};for(const x of L){const b=bookExit(x.g);if(b&&b.j>=x.j){const kk=mvNo(b.j,b.san)+(b.mine?' (you)':' (them)');const o=dev[kk]=dev[kk]||{n:0,s:0};o.n++;o.s+=x.g.res==='W'?1:x.g.res==='D'?.5:0}}
 const devs=Object.entries(dev).sort((a,b)=>b[1].n-a[1].n).slice(0,4);
 let h=tog+`<p><b>${L.length} of your games</b> reached this position. You scored <b>${pct(sc)}</b>.${mine.length?` You were the one to leave the book in ${mine.length} of ${ex.length}.`:''}</p>`;
 if(devs.length)h+=`<p class="note" style="margin:0 0 4px">Where these games left the book:</p><ul class="plist">${devs.map(([k,o])=>`<li><b class="mono">${esc(k)}</b>: ${o.n} game${o.n>1?'s':''}, you scored ${pct(o.s/o.n*100)}</li>`).join('')}</ul>`;
 h+=`<div class="oxg">${L.sort((a,b)=>b.g.ts-a.g.ts).slice(0,25).map(({g,j})=>{const b=bookExit(g),sl=firstSlip(g,j),nx=g.mv[j];const gi=G.indexOf(g);
  return`<div class="oxgr"><span class="rres ${g.res}">${g.res}</span><div class="ptx"><b>${esc(g.oppName)} <span class="mut">${g.opp||''}</span>, ${esc(g.date)}</b><span>${nx?`Next: <b class="mono">${esc(mvNo(j,nx.san))}</b>`:'Game ended here'}${b?(b.j===j?` <span class="tag r">leaves the book (${b.mine?'you':'them'})</span>`:b.j>j?`, left book at <b class="mono">${esc(mvNo(b.j,b.san))}</b> (${b.mine?'you':'them'})`:''):''}${sl?`, first slip <b class="mono" style="color:var(--bad)">${esc(mvNo(sl.i,g.mv[sl.i].san))}${sl.cls==='b'?'??':'?'}</b>`:g.ev?'':', not analyzed yet'}</span></div><div class="btns"><button class="btn sm" data-oxg="${gi}" type="button">Load here</button><button class="btn sm" data-oxrv="${gi}:${sl?sl.i:j}" type="button">Review</button></div></div>`}).join('')}</div>`;
 return h}
function oxMoves(cur){const all=posGames().get(keyOf(cur.fen))||[];const L=all.filter(x=>OX.both||x.g.me===OX.me);const c=new Chess(cur.fen);const toMove=c.turn();const who=toMove===OX.me?'you':'your opponents';
 if(!L.length)return'<p class="mut">No games of yours from this position yet. The variations under the board show the book moves.</p>';
 const by={};for(const{g,j}of L){const m=g.mv[j];if(!m)continue;const o=by[m.san]=by[m.san]||{n:0,s:0,ev:0,en:0};o.n++;o.s+=g.res==='W'?1:g.res==='D'?.5:0;const e=g.ev&&g.ev[j+1];if(e){o.ev+=e.c*(g.me==='w'?1:-1);o.en++}}
 const B=obBuild(),here=obAt(cur.fen);const rows=Object.entries(by).sort((a,b)=>b[1].n-a[1].n);
 return`<p>What ${who} played here in your games, and how it went for you.</p><table class="stack"><thead><tr><th>Move</th><th class="n">Games</th><th class="n">Your score</th><th class="n">Position after</th><th></th></tr></thead><tbody>${rows.map(([s,o])=>`<tr><td><b class="mono">${esc(mvNo(cur.k+(OX.start===START?0:0),s))}</b> ${here&&here.k.has(s)?'<span class="tag g">Book</span>':'<span class="tag">Off book</span>'}</td><td class="n">${o.n}</td><td class="n">${pct(o.s/o.n*100)}</td><td class="n">${o.en?`${o.ev>=0?'+':''}${(o.ev/o.en/100).toFixed(1)} <span class="mut">for you</span>`:'<span class="mut">–</span>'}</td><td><button class="btn sm" data-oxplay="${esc(s)}" type="button">Play</button></td></tr>`).join('')}</tbody></table>`}
document.addEventListener('click',e=>{const t=e.target;let b;
 if(t.id==='oxBoth'){OX.both=t.checked;oxPanel();return}
 if((b=t.closest('[data-oxplay]')))return oxPlay(b.dataset.oxplay);
 if((b=t.closest('[data-oxpv]'))){const u=b.dataset.oxpv.split(' ')[0];const m=new Chess(OX.nav.fen(OX.nav.i)).move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(m)oxPlay(m.san);return}
 if((b=t.closest('[data-oxg]'))){const g=G[+b.dataset.oxg];const bx=bookExit(g);oxLoadGame(g,Math.min(g.mv.length,(bx?bx.j+1:20)+6));return}
 if((b=t.closest('[data-oxrv]'))){const[gi,j]=b.dataset.oxrv.split(':').map(Number);location.hash='#games';setTimeout(()=>{gameReport(G[gi]);setTimeout(()=>GNAV&&GNAV.go(j+1),300)},60);return}
 if((b=t.closest('[data-oxfam]'))){const[me,...n]=b.dataset.oxfam.split('|');oxOpenFamily(me,n.join('|'));return}
 if((b=t.closest('[data-oxc]'))){const o=REP.find(x=>x.id===b.dataset.oxc);if(!o)return;const l=(TR.line&&TR.line.op===o?TR.line:o.lines[0]);OX.tab='explain';oxLoad(START,l.p.map(m=>({san:m.san,uci:m.uci,fen:m.fen})),0,o.side);return}
 if((b=t.closest('[data-oxgame]'))){const g=G[+b.dataset.oxgame];const bx=bookExit(g);oxLoadGame(g,Math.min(g.mv.length,(bx?bx.j+1:20)+6));return}});
addEventListener('hashchange',()=>{if(location.hash==='#oex')setTimeout(()=>{oxEnsure();oxJumpOpts();if(OX.nav&&!OX.cur)OX.nav.go(0);else if(OX.bd){OX.bd.redraw();oxShow(OX.nav.i)}},60)});
// Buttons that lead here from courses and game review.
new MutationObserver(()=>{const a=$('#rAbout');if(a&&TR.o&&!a.querySelector('[data-oxc]')){const d=document.createElement('div');d.className='btns';d.style.margin='10px 0';d.innerHTML=`<button class="btn sm pri" data-oxc="${TR.o.id}" type="button">Explore this line with explanations and your games</button>`;a.prepend(d)}}).observe($('#rAbout'),{childList:true});
new MutationObserver(()=>{const h=$('#gHead');if(h&&gSel&&!h.querySelector('[data-oxgame]')){const d=document.createElement('div');d.className='btns';d.style.margin='6px 0';d.innerHTML=`<button class="btn sm" data-oxgame="${G.indexOf(gSel)}" type="button">Explore this opening</button>`;h.appendChild(d)}}).observe($('#gHead'),{childList:true});
// Puzzles and the analysis board hand opening positions to the explorer.
function exploreVar(fen,san,me,title){const h=hist0(fen);if(h.length>1&&h.length<=31){const mv=movesFromFens(h);if(mv.length===h.length-1){OX.tab='explain';oxLoad(START,mv,mv.length,me);setTimeout(()=>oxPlay(san),200);return}}
 const c=new Chess(fen);const m=c.move(san);if(!m)return;openLab({fen,me:me||c.turn(),opName:obName(h)||null,title:title||'Exploring a variation',sub:'Click any variation under the board to go deeper; Stockfish explains each position.'});setTimeout(()=>labPlay(m.from,m.to),120)}

function realThreat(t){return t&&(t.mate||(/[x+#]/.test(t.san)&&t.gain>=80)||t.gain>=300)?t:null}
