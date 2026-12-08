/* ---------- training ---------- */
const T={mode:'set',ft:0,tries:0,counted:false,items:[],i:0,state:'idle',ch:null,d:null,eng:null,timer:null,last:undefined};
let srs=LS.get('srs',{});
function buildTrainSources(){const sel=$('#tSrc'),cur=sel.value;const opts=[['all','All my mistakes (smartest order)']];if(R.habits.length)opts.push(['rep','Repeated mistakes']);if(R.pun&&R.pun.length)opts.push(['pun',`Punish their mistakes (${R.pun.length})`]);
 for(const k of['open','mid','end'])if(R.drills.some(d=>d.ph===k))opts.push(['ph:'+k,PH[k]+' mistakes']);
 const ops=R.op.filter(o=>R.drills.some(d=>d.me===o.me&&d.grp===o.name)).sort((a,b)=>score(a)-score(b)).slice(0,14);for(const o of ops)opts.push([`op:${o.me}:${o.name}`,`Opening: ${o.name} (as ${o.me==='w'?'White':'Black'})`]);
 if(R.th)for(const o of Object.values(R.th.T).sort((a,b)=>b.cost-a.cost))if(THM[o.k])opts.push(['th:'+o.k,'Theme: '+THM[o.k].t]);for(const t of Object.keys(R.eg))if(R.drills.some(d=>d.eg===t))opts.push(['eg:'+t,'Endgame: '+t]);if(R.time.low.e)opts.push(['low','Low-clock mistakes']);
 sel.innerHTML=opts.map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join('');if(opts.some(o=>o[0]===cur))sel.value=cur}
function buildDrills(){if(!R)return;const v=$('#tSrc').value||'all';T.mode='set';T.items=filterDrills(v,$('#tLvl').value);T.i=0;const now=Date.now();$('#tCount').textContent=`${T.items.length} positions, ${T.items.filter(d=>(srs[d.key]?.due||0)<=now).length} due now`;showDrill()}
function filterDrills(v,lvl){const PUN=v==='pun'||v.startsWith('pun:');let it=(PUN?(R.pun||[]):R.drills).filter(d=>lvl==='i'||(lvl==='b'?d.worst==='b':d.worst!=='i'));
 if(v==='rep'){const ks=new Set(R.habits.map(h=>h.key));it=it.filter(d=>ks.has(d.key)||d.n>=2)}
 else if(v.startsWith('ph:'))it=it.filter(d=>d.ph===v.slice(3));
 else if(v.startsWith('op:')){const[,c,...n]=v.split(':');const name=n.join(':');it=it.filter(d=>d.me===c&&d.grp===name)}
 else if(v.startsWith('th:')){const k=v.slice(3);it=it.filter(d=>R.thKey&&R.thKey.get(d.key)?.has(k));if(TACK.has(k))it=it.concat((R.pun||[]).filter(d=>d.th.includes(k)&&(lvl==='i'||(lvl==='b'?d.worst==='b':d.worst!=='i'))))}
 else if(v.startsWith('pun:')){const k=v.slice(4);it=it.filter(d=>d.th.includes(k))}
 else if(v.startsWith('mot:'))it=it.filter(d=>d.mot===v.slice(4));else if(v.startsWith('eg:'))it=it.filter(d=>d.eg===v.slice(3));
 else if(v.startsWith('rep:')){const o=REP.find(x=>x.id===v.slice(4));it=o?it.filter(d=>d.me===o.side&&o.fams.includes(d.fam)):[]}
 else if(v==='low')it=it.filter(d=>d.hits.some(h=>h.g.ms&&h.g.ms.find(m=>m.i===h.i)?.low));
 const now=Date.now();const due=d=>(srs[d.key]?.due||0)<=now;
 it.sort(v.startsWith('op:')?(a,b)=>(due(b)-due(a))||a.ply-b.ply:(a,b)=>(due(b)-due(a))||(b.n*b.drop-a.n*a.drop));
 return it}
$('#tSrc').onchange=$('#tLvl').onchange=buildDrills;

const TB=new Bd($('#tBoard'));let TNAV=null,tAuto=null;
const lineFrom=(fen,ucis)=>{const c=new Chess(fen),out=[];for(const u of ucis||[]){const m=c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(!m)break;out.push({san:m.san,uci:m.from+m.to+(m.promotion||''),fen:c.fen()})}return out};
function pbar(el,name,sub,color){el.innerHTML=`<span class="pdot ${color}"></span><b>${esc(name)}</b><span class="mut">${esc(sub||'')}</span>`}
function tAsk(shapes){const d=T.d;T.state='ask';TB.play(T.ch,tMove,{flip:d.me==='b',last:T.last,shapes})}
function showDrill(){clearInterval(tAuto);const d=T.items[T.i];T.d=d;
 if(!d){$('#tPanel').innerHTML=`<div class="empty">${R&&R.drills.length?'Nothing in this set. Pick another drill set above.':'Drills appear here after Stockfish has analyzed some of your games.'}</div>`;TB.show(START);return}
 T.ch=new Chess(d.fen);T.tries=0;T.counted=false;const h=d.hits[0],g=h.g,pm=g.mv[h.i-1];T.last=pm?[pm.from,pm.to]:undefined;const box=srs[d.key]?.b||0;
 pbar($('#tTop'),g.oppName,(g.opp?g.opp+', ':'')+(d.me==='w'?'Black':'White'),d.me==='w'?'b':'w');pbar($('#tBot'),'You',(g.my?g.my+', ':'')+(d.me==='w'?'White':'Black'),d.me);
 const lead=g.mv.slice(Math.max(0,h.i-6),h.i).map(m=>m.san);const dh=g.fens.slice(0,h.i+1);T.dh=dh;opxUpdate($('#tOpx'),d.fen,dh,{});
 $('#tPanel').innerHTML=`<p class="meta">${T.mode==='wood'?'Woodpecker: ':T.mode==='daily'?'Daily session: ':''}Position ${T.i+1} of ${T.items.length}, ${esc(d.grp)}, ${PH[d.ph]}${d.eg?', '+esc(d.eg):''}${box?`, solved ${box}× before`:''}</p>
 <div class="prompt"><b>${d.me==='w'?'White':'Black'} to move: find the best move.</b><br>${d.pun?`Your opponent just slipped ${gLink(g,h.i).replace(/^vs/,'against')}. Find the move that punishes it.`:d.n>1?`You've been here <b>${d.n} times</b> and went wrong each time.`:`You went wrong here ${gLink(g,h.i).replace(/^vs/,'against')}.`}</div>
 ${lead.length?`<div class="line">${fmtLine(lead,h.i-lead.length)} <span class="mut">… your move</span></div>`:''}
 <div id="tFb"></div><div class="btns" id="tBtns"><button class="btn" id="tHint">Hint</button><button class="btn" id="tReveal">Show answer</button><button class="btn" id="tLead">Replay how you got here</button><button class="btn" id="tSkip">Skip</button></div><div id="tLineTabs"></div><div id="tNav"></div>`;
 TNAV=null;$('#tHint').onclick=()=>{if(!d.best||T.state!=='ask')return;T.tries++;tAsk([{orig:d.best.slice(0,2),brush:'paleGreen'}]);fb('no',`Look at the piece on <b>${d.best.slice(0,2)}</b>.`)};
 $('#tReveal').onclick=()=>reveal(false);$('#tSkip').onclick=next;$('#tLead').onclick=()=>replayLead(h);tAsk([])}
function fb(k,html){const el=$('#tFb');if(el)el.innerHTML=`<div class="fb ${k}">${html}</div>`}
function mkTNav(mv,start,i,mode){if(!TNAV)TNAV=new Nav($('#tNav'),k=>{const m=TNAV.mv;if(T.state==='lead'||T.state==='ask'){if(k===m.length){tAsk([]);return}TB.lock()}
  TB.show(TNAV.fen(k),{flip:T.d.me==='b',last:k?lastOf(m[k-1].uci):T.last,shapes:k===0&&T.state==='done'?T.cmp:[arrow(m[k]?.uci,'blue')]})});TNAV.set(mv,start,i)}
function autoplay(){clearInterval(tAuto);tAuto=setInterval(()=>{if(!TNAV||TNAV.i>=TNAV.mv.length){clearInterval(tAuto);return}TNAV.go(TNAV.i+1);sfx('move')},Math.max(450,OPT.reply+250))}
function replayLead(h){const g=h.g,i0=Math.max(0,h.i-10);T.state='lead';mkTNav(g.mv.slice(i0,h.i).map((m,j)=>({san:m.san,uci:m.uci,fen:g.fens[i0+j+1]})),g.fens[i0],0);autoplay()}
async function tMove(o,dst){const d=T.d;const c=new Chess(d.fen);const m=c.move({from:o,to:dst,promotion:'q'});if(!m)return;const uci=m.from+m.to+(m.promotion||'');sfx(m.captured?'cap':'move');
 if(uci===d.best)return solved(true,`<b>Correct: ${esc(m.san)}.</b>`);
 if(d.played[m.san]){T.tries++;sfx('err');fb('no',`<b>${esc(m.san)} is the move you played in the game</b>, and it's the mistake. Try again.`);setTimeout(()=>tAsk([arrow(uci,'red')]),350);return}
 T.state='checking';TB.lock();fb('no','Checking that move with Stockfish…');
 try{if(!T.eng)T.eng=new Engine();const r=toWhite(await T.eng.go(c.fen(),Math.max(10,S.depth)),c.fen());const sg=d.me==='w'?1:-1;const loss=wp(d.bestC*sg)-wp(r.c*sg);
  if(loss<=5)return solved(true,`<b>${esc(m.san)} works too</b> (Stockfish slightly prefers ${esc(d.bestSan)}).`);
  T.tries++;sfx('err');markSrs(false);tAsk([arrow(uci,'red')]);fb('no',`<b>${esc(m.san)} isn't it</b>: it gives away about ${Math.round(loss)}% winning chances. Try again, or show the answer.`)}
 catch(e){T.tries++;tAsk([]);fb('no','Not the best move. Try again.')}}
function markSrs(ok){const s=srs[T.d.key]||{b:0};if(ok){s.b=(s.b||0)+1;s.due=Date.now()+[1,3,7,14,30,60][Math.min(5,s.b-1)]*864e5}else{s.b=0;s.due=Date.now()+6e5}srs[T.d.key]=s;LS.set('srs',srs)}
function solved(ok,msg){sfx('ok');markSrs(ok&&T.tries===0);record(T.tries===0);reveal(true,msg)}
function reveal(won,msg){if(T.d&&T.dh){const d=T.d,dh=T.dh;opxUpdate($('#tOpx'),d.fen,dh,{vars:true,pickLabel:'click one to explore it on the analysis board',pick:(san,f)=>exploreVar(f,san,d.me,(obName(dh)||{}).n)})}clearInterval(tAuto);const d=T.d;T.state='done';const h=d.hits[0],g=h.g;const pl=Object.entries(d.played).sort((a,b)=>b[1]-a[1]);const mine=g.mv[h.i];
 if(!won){markSrs(false);record(false)}T.cmp=[arrow(mine&&mine.uci,'red'),arrow(d.best,'green')];
 const pun=g.ev[h.i+1]?.b?uciSan(g.fens[h.i+1],g.ev[h.i+1].b):'';
 fb(won?'ok':'no',`${msg||`The move was <b class="mono">${esc(d.bestSan)}</b>.`} In your games you played <b class="mono">${pl.map(([s,n])=>esc(s)+(n>1?` (${n}×)`:'')).join(', ')}</b>${pun?`, and ${d.me==='w'?'Black':'White'} could answer <b class="mono">${esc(pun)}</b>`:''}. Pattern: ${esc(d.mot)}.<ul class="glist">${d.hits.slice(0,4).map(x=>`<li>${gLink(x.g,x.i)}, lost ${Math.round(x.drop)}% winning chances</li>`).join('')}</ul>`);
 const L={best:['The right idea',lineFrom(d.fen,d.pv)],game:['What happened in your game',mine?[{san:mine.san,uci:mine.uci,fen:g.fens[h.i+1]},...lineFrom(g.fens[h.i+1],g.ev[h.i+1]?.pv).slice(0,6)]:[]],lead:['How you got here',null]};
 $('#tBtns').innerHTML=`<button class="btn pri" id="tNext">Next position</button><button class="btn" id="tPlay">Play it out</button><button class="btn" data-lab="${esc(d.key)}">Deep analysis</button>${motTopic[d.mot]?`<button class="btn" data-vid="${d.ph==='end'&&d.eg?egTopic(d.eg):motTopic[d.mot]}">Watch a lesson on this</button>`:''}`;
 $('#tLineTabs').innerHTML=`<div class="seg2">${Object.entries(L).map(([k,v],j)=>`<button type="button" data-l="${k}" class="${j?'':'on'}">${v[0]}</button>`).join('')}</div>`;
 const setL=k=>{$$('#tLineTabs button').forEach(b=>b.classList.toggle('on',b.dataset.l===k));if(k==='lead'){const i0=Math.max(0,h.i-10);mkTNav(g.mv.slice(i0,h.i).map((m,j)=>({san:m.san,uci:m.uci,fen:g.fens[i0+j+1]})),g.fens[i0],0)}else mkTNav(L[k][1],d.fen,0)};
 $('#tLineTabs').onclick=e=>{const b=e.target.closest('[data-l]');if(b){clearInterval(tAuto);setL(b.dataset.l)}};setL('best');
 $('#tNext').onclick=next;$('#tPlay').onclick=()=>{TNAV.go(0);autoplay()};$('#tNext').focus()}
function next(){clearInterval(tAuto);T.i++;if(T.i>=T.items.length){if(T.mode==='daily'||T.mode==='wood')return endMode();T.i=0;buildDrills();return}showDrill()}
