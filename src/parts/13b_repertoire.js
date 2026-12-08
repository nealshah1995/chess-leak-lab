/* ---------- opening repertoire trainer ---------- */
const REPL=[],REPIDX=new Map(),BOOKSET=new Set();
for(const o of REP)for(const l of o.lines){const c=new Chess();l.p=[];l.op=o;for(const t of l.m.match(/\{[^}]*\}|\S+/g)||[]){if(t[0]==='{'){const tx=t.slice(1,-1);if(l.p.length)l.p[l.p.length-1].c=tx;else l.intro=tx;continue}const before=c.fen();const m=c.move(t);if(!m)break;
  const mv={san:m.san,uci:m.from+m.to+(m.promotion||''),fen:c.fen(),cap:!!m.captured,before};BOOKSET.add(keyOf(before)+'|'+m.san);l.p.push(mv);if(m.color===o.side&&!REPIDX.has(keyOf(before)))REPIDX.set(keyOf(before),{san:m.san,name:o.name,side:o.side})}REPL.push(l)}
let REPST=LS.get('repst',{});
const repR=id=>REPST[id]?.r||0;const INTV=[0,0,0,1,3,7,16,35,90];
function lineStatus(l){const s=REPST[l.id];if(!s||!s.r)return['new','New'];if(s.r<3)return['learn',`Learning, rep ${s.r+1} of 3 next`];if((s.due||0)<=Date.now())return['due','Due for review'];if(s.r>=5)return['master','Mastered'];return['mem','Memorized']}
const opProg=o=>o.lines.reduce((s,l)=>s+Math.min(3,repR(l.id)),0)/(3*o.lines.length);
const isDue=l=>repR(l.id)>=3&&(REPST[l.id].due||0)<=Date.now();
const sideName=s=>s==='w'?'White':'Black';
function repGames(o){return G.filter(g=>g.me===o.side&&o.fams.includes(g.fam))}
function recommend(){if(!G.length)return[];const all=G.reduce((s,g)=>s+(g.res==='W'?1:g.res==='D'?.5:0),0)/G.length*100;const out=[];
 for(const o of REP){const gs=repGames(o);if(gs.length<3)continue;const s=gs.reduce((a,g)=>a+(g.res==='W'?1:g.res==='D'?.5:0),0)/gs.length*100;const fams=[...new Set(gs.map(g=>g.fam))].slice(0,2).join(' and ');
  if(s<all-3)out.push({o,cost:(all-s)/100*gs.length,n:gs.length,s,why:`You score ${pct(s)} in ${gs.length} games as ${sideName(o.side)} in the ${fams}, against ${pct(all)} overall.`})}
 for(const[first,ids,label]of[['e4',['caro-black','e5-black'],'1.e4'],['d4',['qgd','vs-london'],'1.d4']]){const gs=G.filter(g=>g.me==='b'&&g.mv[0]?.san===first);if(gs.length<5)continue;const s=gs.reduce((a,g)=>a+(g.res==='W'?1:g.res==='D'?.5:0),0)/gs.length*100;
  if(s<all-3){const mine=Object.entries(gs.reduce((c,g)=>(c[g.mv[1]?.san]=(c[g.mv[1]?.san]||0)+1,c),{})).sort((a,b)=>b[1]-a[1])[0];const pick=REP.find(o=>o.id===(mine&&mine[0]==='c6'?ids[1]:ids[0]));if(pick&&!out.some(x=>x.o===pick))out.push({o:pick,cost:(all-s)/100*gs.length*.7,n:gs.length,s,why:`As Black against ${label} you score ${pct(s)} in ${gs.length} games${mine?` (you usually answer ${first==='e4'?'1...':'1...'}${mine[0]})`:''}. ${pick.name} is a sound, low-theory alternative.`})}}
 return out.sort((a,b)=>b.cost-a.cost).slice(0,4)}
function deviations(o){const res={};for(const g of G.filter(x=>x.me===o.side)){let best=null,bl=0;for(const l of o.lines){let k=0;while(k<l.p.length&&k<g.mv.length&&g.mv[k].san===l.p[k].san)k++;if(k>bl){bl=k;best=l}}
  if(!best||bl>=best.p.length||!g.mv[bl])continue;const mine=(bl%2===0?'w':'b')===o.side;if(mine?bl<2:bl<4)continue;
  const key=bl+':'+g.mv[bl].san;const r=res[key]||(res[key]={line:best,ply:bl,mine,played:g.mv[bl].san,book:best.p[bl].san,games:[],pts:0});r.games.push(g);r.pts+=g.res==='W'?1:g.res==='D'?.5:0}
 return Object.values(res).sort((a,b)=>(b.mine-a.mine)||b.games.length-a.games.length).slice(0,6)}

/* catalog */
function renderRepCatalog(){const recs=recommend();const allL=REPL.length,learned=REPL.filter(l=>repR(l.id)>=3).length,due=REPL.filter(isDue).length;
 const card=(o,extra='')=>{const gs=G.length?repGames(o):[];const s=gs.length?gs.reduce((a,g)=>a+(g.res==='W'?1:g.res==='D'?.5:0),0)/gs.length*100:null;const p=opProg(o);const d=o.lines.filter(isDue).length;
  return`<button type="button" class="ocard" data-rep="${o.id}"><span class="ok2">${esc(o.eco)} as ${sideName(o.side)}</span><b>${esc(o.name)}</b>${extra||`<span class="mut" style="font-size:14px">${esc((o.about.split('. ').slice(1,2).join('')||o.about.slice(0,110)).replace(/\.$/,''))}.</span>`}
  ${s!=null&&gs.length>=2?`<span style="font-size:14px">Your games: <b style="color:${s<45?'var(--bad)':s>55?'var(--good)':'inherit'}">${pct(s)}</b> in ${gs.length}</span>`:''}
  <span class="pg"><i style="width:${p*100}%"></i></span><span class="mut" style="font-size:13px">${o.lines.length} line${o.lines.length>1?'s':''}, ${pct(p*100)} learned${d?`, <b style="color:var(--mis)">${d} due</b>`:''}</span></button>`};
 const groups=[...new Set(REP.map(o=>o.group))];
 $('#rpCat').innerHTML=`<h2>Opening trainer</h2><p class="mut" style="margin-top:0;max-width:70ch">Each course teaches a repertoire line by line: study it with commentary, learn it with arrows, then practice until you can play it from memory. Arrows fade over three reps, mistakes are corrected on the spot, and lines you know come back for review on a schedule.</p>
 <div class="btns" style="margin-bottom:22px"><span class="chip">${learned} of ${allL} lines memorized</span>${due?`<button class="btn pri" id="rpDueAll">Review ${due} due line${due>1?'s':''}</button>`:''}</div>
 ${recs.length?`<h3>Recommended for you</h3><p class="note" style="margin:-4px 0 12px">Picked from the openings where your results are weakest.</p><div class="ogrid">${recs.map(r=>card(r.o,`<span style="font-size:14px">${esc(r.why)}</span>`)).join('')}</div>`:G.length?'':'<div class="empty" style="margin-bottom:20px">Pull your games above and this page will recommend the courses that fix your weakest openings.</div>'}
 ${groups.map(gr=>`<h3 style="margin-top:26px">${esc(gr)}</h3><div class="ogrid">${REP.filter(o=>o.group===gr).map(o=>card(o)).join('')}</div>`).join('')}`;
 const b=$('#rpDueAll');if(b)b.onclick=()=>{const q=REPL.filter(isDue);openCourse(q[0].op.id,true);startQueue('drill',q)}}

/* course */
const RB=new Bd($('#rBoard'));RB.show(START);
const TR={o:null,line:null,mode:'study',k:0,ch:null,errs:0,forced:false,hintT:null,clockT:null,last:undefined,flip:false,active:false,queue:[],qi:0,qerr:0};
const RNAV=new Nav($('#rNav'),(k,silent)=>{if(silent||TR.active||!TR.line)return;const p=TR.line.p,mv=p[k-1];RB.show(RNAV.fen(k),{flip:TR.flip,last:mv?lastOf(mv.uci):undefined,shapes:TR.mode==='study'&&p[k]?[arrow(p[k].uci,'blue')]:[]});setComment(mv?mv.c:TR.line.intro,mv&&mv.san,k)});
function setComment(t,san,k){const el=$('#rComment');if(!t&&!san){el.innerHTML=`<span class="mut">${TR.mode==='study'?'No comment on this move.':''}</span>`;return}el.innerHTML=`${san?`<b class="mono">${k?`${Math.ceil(k/2)}${k%2?'.':'...'} `:''}${esc(san)}</b> `:''}${esc(t||'')}`}
function fbR(k,h){$('#rFb').innerHTML=h?`<div class="fb ${k}">${h}</div>`:''}
function rStatus(h){$('#rStatus').innerHTML=h}
function openCourse(id,keep){const o=REP.find(x=>x.id===id);if(!o)return;TR.o=o;TR.flip=o.side==='b';$('#rpCat').hidden=true;$('#rpCourse').hidden=false;if(location.hash!=='#repertoire')location.hash='#repertoire';
 $('#rGroup').textContent=`${o.group}, ${o.eco}`;$('#rName').textContent=o.name;pbar($('#rTop'),'Opponent',sideName(o.side==='w'?'b':'w'),o.side==='w'?'b':'w');pbar($('#rBot'),'You',sideName(o.side),o.side);
 $('#rAbout').innerHTML=`<h3>About the ${esc(o.name)}</h3><p style="margin-top:0">${esc(o.about)}</p><h3>Plans to know</h3><ul class="plist">${o.plans.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><h3>Watch out for</h3><ul class="plist">${o.traps.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
 renderYou(o);courseVideos(o);renderLines();setTimeout(()=>RB.redraw(),0);if(!keep){setMode('study');pickLine(o.lines.find(l=>repR(l.id)<3)||o.lines[0])}window.scrollTo({top:$('#v-repertoire').offsetTop-10,behavior:'smooth'})}
function renderYou(o){if(!G.length){$('#rYou').innerHTML='<h3>Your games in this opening</h3><p class="mut">Pull your games to see where you leave the book in this opening.</p>';return}
 const gs=repGames(o);const s=gs.length?gs.reduce((a,g)=>a+(g.res==='W'?1:g.res==='D'?.5:0),0)/gs.length*100:null;const dv=deviations(o);const nd=R?R.drills.filter(d=>d.me===o.side&&o.fams.includes(d.fam)).length:0;
 $('#rYou').innerHTML=`<h3>Your games in this opening</h3>${gs.length?`<p style="margin-top:0">${gs.length} games as ${sideName(o.side)}, scoring <b>${pct(s)}</b>.</p>`:'<p class="mut" style="margin-top:0">None of your downloaded games reached this opening.</p>'}
 ${dv.length?`<p style="margin:10px 0 6px"><b>Where your games leave the course</b></p><ul class="plist">${dv.map(d=>`<li>Move ${Math.floor(d.ply/2)+1}${d.ply%2?'...':'.'}: ${d.mine?`you played <b class="mono">${esc(d.played)}</b> instead of <b class="mono" style="color:var(--good)">${esc(d.book)}</b>`:`opponents played <b class="mono">${esc(d.played)}</b> instead of ${esc(d.book)}, which this course doesn't cover`}, ${d.games.length} game${d.games.length>1?'s':''}, you scored ${pct(d.pts/d.games.length*100)}</li>`).join('')}</ul>`:''}
 ${nd?`<button class="btn" data-train="rep:${o.id}">Drill your ${nd} mistake${nd>1?'s':''} from these games</button>`:''}`}
function renderLines(){const o=TR.o;$('#rLines').innerHTML=o.lines.map(l=>{const[k,t]=lineStatus(l);return`<button type="button" class="lrow${TR.line===l?' on':''}" data-line="${l.id}"><span class="sd ${k}" aria-hidden="true"></span><span><b>${esc(l.name)}</b><small>${t}${REPST[l.id]?.e?`, ${REPST[l.id].e} total slips`:''}</small></span></button>`}).join('')}
$('#rLines').onclick=e=>{const b=e.target.closest('[data-line]');if(!b)return;const l=TR.o.lines.find(x=>x.id===b.dataset.line);TR.queue=[];if(TR.mode==='drill'||TR.mode==='timed'||TR.mode==='spar')setMode('practice');pickLine(l)};
const MODES={study:'Step through the line with ← → and read the commentary. The blue arrow shows the next move.',learn:'Play every move of the line yourself. Green arrows show each move; the comments explain why.',practice:'Rep 1 shows arrows, rep 2 shows them only if you hesitate, and from rep 3 you play from memory. Mistakes are corrected on the spot.',drill:'Spaced review: lines you\'ve memorized come back when they\'re due. No arrows.',timed:'Play the lines you\'ve learned from memory, against the clock.',spar:'Play the opening against moves real players at your level choose, graded by Stockfish.'};
function setMode(m){TR.mode=m;$$('#rModes button').forEach(b=>b.classList.toggle('on',b.dataset.m===m));$('#rModeHelp').textContent=MODES[m]}
$('#rModes').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;const m=b.dataset.m,o=TR.o;stopLine();
 if(m==='spar'){sparLines();$('#sLine').value='rep|'+o.id;$('#sFrom').value='tab';location.hash='#spar';setTimeout(sparStart,50);return}
 setMode(m);if(m==='study'||m==='learn')return pickLine(TR.line);
 if(m==='practice')return pickLine(repR(TR.line.id)<3?TR.line:(o.lines.find(l=>repR(l.id)<3)||TR.line));
 const learned=o.lines.filter(l=>repR(l.id)>=1);if(!learned.length){rStatus('Learn at least one line first: pick Learn or Practice.');fbR('','');return}
 const q=m==='drill'?(o.lines.filter(isDue).length?o.lines.filter(isDue):learned.slice().sort((a,b)=>(REPST[a.id].due||0)-(REPST[b.id].due||0))):learned.slice().sort(()=>Math.random()-.5);startQueue(m,q)};
function startQueue(m,q){setMode(m);TR.queue=q;TR.qi=0;TR.qerr=0;trBegin(q[0])}
function pickLine(l){TR.line=l;renderLines();stopLine();if(TR.mode==='study')return study(l);trBegin(l)}
function stopLine(){clearTimeout(TR.hintT);clearInterval(TR.clockT);TR.active=false;RNAV.locked=false}
function study(l){TR.active=false;TR.o=l.op;rStatus(`<b>${esc(l.name)}</b>, ${l.p.length} moves`);fbR('','');$('#rBtns').innerHTML=`<button class="btn pri" id="rToLearn">Learn this line</button>`;$('#rToLearn').onclick=()=>{setMode('learn');pickLine(l)};RNAV.set(l.p.map(x=>({san:x.san,uci:x.uci,fen:x.fen})),START,0)}
function arrowMode(){if(TR.forced||TR.mode==='learn')return'full';if(TR.mode!=='practice')return'none';if(OPT.hints==='always')return'full';if(OPT.hints==='never')return'none';const r=repR(TR.line.id);return r<1?'full':r<2?'delay':'none'}
function trBegin(l){if(!l)return;stopLine();if(l.op!==TR.o)openCourse(l.op.id,true);TR.line=l;renderLines();TR.ch=new Chess();TR.k=0;TR.errs=0;TR.forced=false;TR.last=undefined;TR.active=true;RNAV.locked=true;RNAV.set([],START);fbR('','');
 setComment(l.intro||'');$('#rBtns').innerHTML=`<button class="btn" id="rRestart">Restart line</button>${TR.mode==='practice'||TR.mode==='learn'?'<button class="btn" id="rShow">Show me</button>':''}`;$('#rRestart').onclick=()=>trBegin(TR.line);if($('#rShow'))$('#rShow').onclick=()=>{if(!TR.active)return;const mv=TR.line.p[TR.k];if(mv&&TR.ch.turn()===TR.o.side){TR.forced=true;RB.shapes([arrow(mv.uci,'green')]);fbR('no',`The move is <b class="mono">${esc(mv.san)}</b>.`);logSlip()}};
 RB.show(START,{flip:TR.flip});trStep()}
function repLabel(){const r=repR(TR.line.id),q=TR.queue.length?`, line ${TR.qi+1} of ${TR.queue.length}`:'';return TR.mode==='practice'?`Rep ${Math.min(3,r+1)}${r>=2?', from memory':r===1?', arrows only if you hesitate':', with arrows'}`:TR.mode==='learn'?'Learning with arrows':TR.mode==='timed'?`Timed, ${OPT.tsec}s per move${q}`:`Review from memory${q}`}
function trStep(){clearTimeout(TR.hintT);clearInterval(TR.clockT);const L=TR.line;if(TR.k>=L.p.length)return trFinish();const mv=L.p[TR.k];
 if(TR.ch.turn()!==TR.o.side){RB.lock();rStatus(`<b>${esc(L.name)}</b><br><span class="mut">${repLabel()}</span>`);TR.hintT=setTimeout(()=>{trApply(mv);TR.k++;trStep()},TR.k===0?350:OPT.reply);return}
 const am=arrowMode();RB.play(TR.ch,trMove,{flip:TR.flip,last:TR.last,shapes:am==='full'?[arrow(mv.uci,'green')]:[]});
 if(am==='delay')TR.hintT=setTimeout(()=>{RB.shapes([arrow(mv.uci,'paleGreen')]);TR.hinted=true},2500);TR.hinted=false;
 rStatus(`<b>${esc(L.name)}</b><br><span class="mut">${repLabel()}</span><br>${am==='full'?`Play <b class="mono">${esc(mv.san)}</b>.`:'Your move.'}${TR.mode==='timed'?'<div class="clockbar"><i id="rClk"></i></div>':''}`);
 if(TR.mode==='timed'){const t0=Date.now(),T0=OPT.tsec*1000;TR.clockT=setInterval(()=>{const f=1-(Date.now()-t0)/T0;const el=$('#rClk');if(el)el.style.width=Math.max(0,f*100)+'%';if(f<=0){clearInterval(TR.clockT);trWrong(null)}},100)}}
function trApply(mv){const m=TR.ch.move(mv.san);TR.last=[m.from,m.to];RB.show(TR.ch.fen(),{flip:TR.flip,last:TR.last});sfx(m.captured?'cap':'move');RNAV.push({san:m.san,uci:mv.uci,fen:TR.ch.fen(),cls:mv.slip?'c-m':''});setComment(mv.c||'',m.san,TR.k+1);mv.slip=false}
function logSlip(){TR.errs++;const mv=TR.line.p[TR.k];if(mv)mv.slip=true}
function trMove(o,d){if(!TR.active)return;const mv=TR.line.p[TR.k];const c=new Chess(TR.ch.fen());const m=c.move({from:o,to:d,promotion:'q'});if(!m)return;const uci=m.from+m.to+(m.promotion||'');
 if(uci===mv.uci){clearTimeout(TR.hintT);clearInterval(TR.clockT);if(TR.hinted&&TR.mode==='practice'){/* hint used: still fine */}TR.forced=false;fbR('','');trApply(mv);TR.k++;trStep();return}
 const alt=TR.o.lines.find(l=>l!==TR.line&&l.p[TR.k]&&l.p[TR.k].uci===uci&&l.p[TR.k].before===TR.ch.fen());
 if(alt){sfx('err');fbR('no',`<b>${esc(m.san)}</b> is your move in “${esc(alt.name)}”. This line goes a different way here; try again.`);RB.play(TR.ch,trMove,{flip:TR.flip,last:TR.last,shapes:[]});return}
 trWrong(m.san,uci)}
function trWrong(san,uci){logSlip();sfx('err');clearInterval(TR.clockT);clearTimeout(TR.hintT);const mv=TR.line.p[TR.k];TR.forced=true;
 fbR('no',san?`<b class="mono">${esc(san)}</b> isn't the move here. Play <b class="mono">${esc(mv.san)}</b>.${mv.c?` <span class="mut">${esc(mv.c)}</span>`:''}`:`Time's up. The move is <b class="mono">${esc(mv.san)}</b>.`);
 RB.play(TR.ch,trMove,{flip:TR.flip,last:TR.last,shapes:[arrow(uci,'red'),arrow(mv.uci,'green')]})}
function trFinish(){stopLine();RB.lock();const id=TR.line.id,now=Date.now();const s=REPST[id]||{r:0};const before=s.r||0;
 if(TR.mode==='learn')s.r=Math.max(before,1);else if(!TR.errs)s.r=before+1;else s.r=Math.max(1,Math.min(before,2));
 s.due=s.r>=3?now+INTV[Math.min(8,s.r)]*864e5:now;s.e=(s.e||0)+TR.errs;s.t=now;REPST[id]=s;LS.set('repst',REPST);if(!TR.errs)sfx('ok');TR.qerr+=TR.errs;
 ST.n++;if(!TR.errs)ST.ft++;LS.set('stats',ST);statLine();renderLines();if(!$('#rpCat').hidden)renderRepCatalog();
 const o=TR.o,nextL=o.lines.find(l=>l!==TR.line&&repR(l.id)<3);let btn='',msg;
 const st=s.r>=3?`Memorized. It comes back for review in ${INTV[Math.min(8,s.r)]} day${INTV[Math.min(8,s.r)]>1?'s':''}.`:`Next: rep ${s.r+1} of 3${s.r===1?' (arrows only if you hesitate)':' (from memory)'}.`;
 msg=TR.errs?`<b>Line complete with ${TR.errs} slip${TR.errs>1?'s':''}.</b> The moves you missed are marked in the move list. ${st}`:`<b>Perfect: no slips.</b> ${st}`;
 if(TR.queue.length&&TR.qi<TR.queue.length-1){btn=`<button class="btn pri" id="rNext">Next line (${TR.qi+2} of ${TR.queue.length})</button>`}
 else if(TR.queue.length){msg+=` <br><b>Session done:</b> ${TR.queue.length} line${TR.queue.length>1?'s':''}, ${TR.qerr} slip${TR.qerr===1?'':'s'} in total.`;TR.queue=[]}
 else if(TR.mode==='learn')btn=`<button class="btn pri" id="rPrac">Practice it (rep 2)</button>`;
 else if(TR.mode==='practice'&&s.r<3)btn=`<button class="btn pri" id="rAgain">Rep ${s.r+1} of 3</button>`;
 if(!TR.queue.length&&nextL&&TR.mode!=='drill'&&TR.mode!=='timed')btn+=`<button class="btn${btn?'':' pri'}" id="rNL">Next line: ${esc(nextL.name.split(':')[0])}</button>`;
 if(!TR.queue.length&&!nextL&&o.lines.every(l=>repR(l.id)>=3))msg+=' <br>Every line in this course is memorized. Try <b>Timed</b> or <b>Spar</b> to test it under pressure.';
 fbR(TR.errs?'no':'ok',msg);$('#rBtns').innerHTML=btn+`<button class="btn" id="rRestart">Play it again</button>`;
 const on=(id,f)=>{const b=$(id);if(b)b.onclick=f};on('#rNext',()=>{TR.qi++;trBegin(TR.queue[TR.qi])});on('#rPrac',()=>{setMode('practice');trBegin(TR.line)});on('#rAgain',()=>trBegin(TR.line));on('#rNL',()=>{if(TR.mode==='learn')setMode('learn');pickLine(nextL)});on('#rRestart',()=>trBegin(TR.line));
 RNAV.locked=false;rStatus(`<b>${esc(TR.line.name)}</b><br><span class="mut">Finished. Step back through it with ← →</span>`);const b=$('#rBtns .pri');if(b)b.focus()}
$('#rpBack').onclick=()=>{stopLine();$('#rpCourse').hidden=true;$('#rpCat').hidden=false;renderRepCatalog();window.scrollTo({top:$('#v-repertoire').offsetTop-10})};
$('#rFlip').onclick=()=>{TR.flip=!TR.flip;if(TR.active)trStep();else RNAV.go(RNAV.i)};
document.addEventListener('click',e=>{const b=e.target.closest('[data-rep]');if(b){openCourse(b.dataset.rep)}});
renderRepCatalog();
