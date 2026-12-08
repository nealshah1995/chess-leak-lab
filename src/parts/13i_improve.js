/* ---------- improvement loop: progress, weekly focus, new training modes, sync ---------- */
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const clickData=(k,v)=>{const b=document.createElement('button');b.dataset[k]=v;b.hidden=true;document.body.appendChild(b);b.click();b.remove()};

/* ----- progress over time ----- */
function progBuckets(){const A=(R?R.A:[]).filter(g=>g.ts).sort((a,b)=>a.ts-b.ts);if(A.length<4)return{B:[],by:''};
 const mk=k=>({k,g:0,mv:0,acc:0,err:0,bl:0,th:{},t0:0});const months=new Map();
 for(const g of A){const d=new Date(g.ts);const k=d.toLocaleString('en-US',{month:'short'})+' '+String(d.getFullYear()).slice(2);if(!months.has(k))months.set(k,[]);months.get(k).push(g)}
 let groups=[...months.entries()].filter(([,v])=>v.length>=3),by='month';
 if(groups.length<3){const n=Math.max(4,Math.floor(A.length/6));groups=[];for(let i=0;i<A.length;i+=n){const s=A.slice(i,i+n);if(s.length>=Math.min(3,n))groups.push([`Games ${i+1}–${i+s.length}`,s])}by='block'}
 const B=groups.map(([k,gs])=>{const b=mk(k);b.t0=gs[0].ts;for(const g of gs){const M=g.ms||derive(g);b.g++;for(const m of M){b.mv++;b.acc+=m.acc;if(m.cls==='m'||m.cls==='b'){b.err++;if(m.th)b.th[m.th]=(b.th[m.th]||0)+1}if(m.cls==='b')b.bl++}}return b});
 return{B,by}}
function ratingSeries(){const sp=G.reduce((c,g)=>(c[g.speed]=(c[g.speed]||0)+1,c),{});const tc=Object.entries(sp).sort((a,b)=>b[1]-a[1])[0]?.[0];
 const gs=G.filter(g=>g.speed===tc&&g.my&&g.ts).sort((a,b)=>a.ts-b.ts);const m=new Map();for(const g of gs){const d=new Date(g.ts);m.set(d.toLocaleString('en-US',{month:'short'})+' '+String(d.getFullYear()).slice(2),g.my)}
 return{tc,pts:[...m.entries()].map(([l,v])=>({l,v}))}}
const METRICS=[['bl','Blunders per game',b=>b.bl/b.g,'down',v=>v.toFixed(1)],['acc','Average accuracy',b=>b.acc/b.mv,'up',v=>v.toFixed(1)+'%'],['err','Mistakes and blunders per 100 moves',b=>b.err/b.mv*100,'down',v=>v.toFixed(1)]];
function trendSvg(pts,good,f,mark){if(pts.length<2)return'<p class="mut" style="margin:8px 0">Not enough games yet.</p>';const w=340,h=120,vs=pts.map(p=>p.v);let lo=Math.min(...vs),hi=Math.max(...vs);const pad=(hi-lo)*.2||Math.abs(hi)*.05||1;lo-=pad;hi+=pad;
 const X=i=>34+i*(w-44)/(pts.length-1),Y=v=>h-22-(v-lo)/(hi-lo)*(h-34);const d=pts.map((p,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(p.v).toFixed(1)).join('');
 const better=good==='down'?vs[vs.length-1]<vs[0]:vs[vs.length-1]>vs[0];const col=better?'var(--good)':'var(--bad)';
 const mk=mark!=null&&mark>0&&mark<pts.length?`<line x1="${X(mark-.5)}" x2="${X(mark-.5)}" y1="6" y2="${h-22}" stroke="var(--acc)" stroke-dasharray="3 3"/><text x="${X(mark-.5)+3}" y="14" font-size="10" fill="var(--acc)">focus started</text>`:'';
 return`<svg viewBox="0 0 ${w} ${h}" class="trend" role="img" aria-label="Trend from ${f(vs[0])} to ${f(vs[vs.length-1])}"><line x1="34" x2="${w-6}" y1="${Y(lo+pad)}" y2="${Y(lo+pad)}" stroke="var(--line)"/><line x1="34" x2="${w-6}" y1="${Y(hi-pad)}" y2="${Y(hi-pad)}" stroke="var(--line)"/><text x="30" y="${Y(hi-pad)+4}" text-anchor="end" font-size="10" fill="var(--mut)">${f(hi-pad)}</text><text x="30" y="${Y(lo+pad)+4}" text-anchor="end" font-size="10" fill="var(--mut)">${f(lo+pad)}</text>${mk}<path d="${d}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round"/>${pts.map((p,i)=>`<circle cx="${X(i)}" cy="${Y(p.v)}" r="3.2" fill="${col}"><title>${esc(p.l)}: ${f(p.v)}</title></circle>`).join('')}<text x="34" y="${h-6}" font-size="10" fill="var(--mut)">${esc(pts[0].l)}</text><text x="${w-6}" y="${h-6}" text-anchor="end" font-size="10" fill="var(--mut)">${esc(pts[pts.length-1].l)}</text></svg>`}
function deltaTag(a,b,good,f){if(a==null||b==null)return'';const better=good==='down'?b<a:b>a;const same=Math.abs(b-a)<Math.abs(a)*.03;return`<span class="tag ${same?'':better?'g':'r'}">${f(a)} → ${f(b)}${same?'':better?' better':' worse'}</span>`}
function focusMark(B){const F=LS.get('focus',null);if(!F||!F.start)return null;const i=B.findIndex(b=>b.t0>(F.maxTs!=null?F.maxTs:F.start));return i<0?null:i}
function renderProgress(){const el=$('#prBody');if(!el)return;if(!R||!R.A.length){el.innerHTML='<h2>Progress</h2>'+needAn();return}
 const{B,by}=progBuckets(),rs=ratingSeries(),mark=focusMark(B);
 const card=([k,t,fn,good,f])=>{const pts=B.map(b=>({l:b.k,v:fn(b)}));return`<div class="card"><div class="hrow"><h3 style="margin:0">${t}</h3>${pts.length>1?deltaTag(pts[0].v,pts[pts.length-1].v,good,f):''}</div>${trendSvg(pts,good,f,mark)}</div>`};
 const ths=R.th?Object.values(R.th.T).filter(o=>THM[o.k]).sort((a,b)=>b.cost-a.cost).slice(0,8):[];
 const thRows=ths.map(o=>{const pts=B.map(b=>({l:b.k,v:(b.th[o.k]||0)/b.g}));const a=pts[0]?.v,z=pts[pts.length-1]?.v;return`<tr><td><b>${THM[o.k].t}</b></td><td style="width:200px">${pts.length>1?trendSvg(pts,'down',v=>v.toFixed(2)).replace('class="trend"','class="trend sm"'):''}</td><td>${pts.length>1?deltaTag(a,z,'down',v=>v.toFixed(2)):''}</td><td><button class="btn sm" data-train="th:${o.k}">Drill</button></td></tr>`}).join('');
 el.innerHTML=`<div class="phead"><div><h2>Progress</h2><p class="mut" style="margin:0;max-width:78ch">Is the training working? Each chart splits your analyzed games ${by==='month'?'by month':'into equal blocks in date order (analyze games from more months for monthly trends)'}. Green means improving.${mark!=null?' The dashed line marks when your current weekly focus began.':''}</p></div></div>${ofBanner()}
 <div class="prgrid">${rs.pts.length>1?`<div class="card"><div class="hrow"><h3 style="margin:0">${esc(rs.tc[0].toUpperCase()+rs.tc.slice(1))} rating</h3>${deltaTag(rs.pts[0].v,rs.pts[rs.pts.length-1].v,'up',v=>Math.round(v))}</div>${trendSvg(rs.pts,'up',v=>String(Math.round(v)))}</div>`:''}${METRICS.map(card).join('')}</div>
 <h3 style="margin:28px 0 6px">Your themes over time</h3><p class="note" style="margin:0 0 10px">Mistakes of each kind per game. These are the numbers your drills should push down.</p>
 ${thRows?`<table class="stack"><thead><tr><th>Theme</th><th>Per game</th><th>Change</th><th></th></tr></thead><tbody>${thRows}</tbody></table>`:'<p class="mut">No themes yet.</p>'}${focusHist()}`}
function progTiles(){if(!R||!R.A.length)return'';const{B}=progBuckets();if(B.length<2)return'';const a=B[0],z=B[B.length-1];
 return`<div class="ptiles">${METRICS.map(([k,t,fn,good,f])=>`<div class="ptile"><span class="mut">${t}</span>${deltaTag(fn(a),fn(z),good,f)}</div>`).join('')}<a href="#progress" style="font-size:14px">See your progress</a></div>`}

/* ----- weekly focus ----- */
const WEEK=7*864e5;
function thRate(k,gs){let e=0,n=0;for(const g of gs){if(!g.ev)continue;n++;for(const m of g.ms||derive(g))if(m.th===k)e++}return n?{r:e/n,n,e}:{r:0,n:0,e:0}}
function suggestFocus(){if(!R||!R.th)return[];return Object.values((R.thAll||R.th).T).filter(o=>THM[o.k]&&o.n>=3).sort((a,b)=>b.cost-a.cost).slice(0,2).map(o=>o.k)}
function startFocus(ks){const all=G.filter(g=>g.ev);const F={start:Date.now(),maxTs:Math.max(0,...G.map(g=>g.ts||0)),ks,base:{},hist:(LS.get('focus',null)||{}).hist||[]};for(const k of ks)F.base[k]=thRate(k,all).r;LS.set('focus',F);toast('This week\'s focus is set. Drill it, play, and come back to see if it shrinks.');renderHome();renderProgress()}
function focusRows(F){const since=G.filter(g=>g.ev&&g.ts>(F.maxTs!=null?F.maxTs:F.start));return F.ks.map(k=>{const cur=thRate(k,since),b=F.base[k]||0,goal=b*.75;const pctDone=cur.n?Math.max(0,Math.min(1,(b-cur.r)/Math.max(1e-6,b-goal))):0;return{k,b,cur,goal,pctDone}})}
function focusHtml(){if(!R||!R.A.length||!R.th)return'';const F=LS.get('focus',null);const sug=suggestFocus();if(!sug.length&&!F)return'';
 const opts=k=>Object.values((R.thAll||R.th).T).filter(o=>THM[o.k]&&o.n>=2).sort((a,b)=>b.cost-a.cost).map(o=>`<option value="${o.k}"${o.k===k?' selected':''}>${THM[o.k].t}</option>`).join('');
 if(!F||Date.now()-F.start>WEEK){const last=F?focusRows(F):null;
  return`<div class="card focus"><div class="hrow"><h3 style="margin:0">${F?'New week: pick your focus':'Your weekly focus'}</h3><span class="mut" style="font-size:14px">One or two habits at a time</span></div>
  ${last?`<p style="margin:8px 0">Last week: ${last.map(r=>`${THM[r.k].t} ${r.cur.n?`${r.b.toFixed(2)} → ${r.cur.r.toFixed(2)} per game (${r.cur.n} games)`:'no new games analyzed'}`).join('; ')}.</p>`:'<p style="margin:8px 0">Improving is mostly fixing the one or two habits that cost you the most. Pick them for the week; your drills and the plan below will center on them, and the next games you analyze will show whether they shrink.</p>'}
  <div class="tbar" style="margin:6px 0 0"><label>Focus 1<select id="fk1">${opts(sug[0])}</select></label><label>Focus 2<select id="fk2"><option value="">None</option>${opts(sug[1])}</select></label><button class="btn pri" id="fkGo" type="button">Start this week's focus</button></div></div>`}
 const rows=focusRows(F),day=Math.min(7,Math.floor((Date.now()-F.start)/864e5)+1);
 return`<div class="card focus"><div class="hrow"><h3 style="margin:0">This week's focus</h3><span class="mut" style="font-size:14px">Day ${day} of 7, goal: 25% fewer</span></div>
 ${rows.map(r=>`<div class="frow"><div><b>${THM[r.k].t}</b><div class="mut" style="font-size:14px">Before: ${r.b.toFixed(2)} per game, ${r.cur.n?`since: <b>${r.cur.r.toFixed(2)}</b> in ${r.cur.n} new game${r.cur.n>1?'s':''}`:'play and analyze a few games to measure it'}</div><div class="pg" style="margin-top:6px"><i style="width:${r.pctDone*100}%;background:${r.cur.n&&r.cur.r<=r.goal?'var(--good)':'var(--acc)'}"></i></div></div><div class="btns"><button class="btn sm pri" data-train="th:${r.k}">Drill</button>${TACK.has(r.k)||r.k==='calc'?'<button class="btn sm" data-scan="1">Blunder check</button>':''}<button class="btn sm" data-vid="${THM[r.k].vid}">Lesson</button></div></div>`).join('')}
 <div class="btns" style="margin-top:8px"><button class="btn sm" id="fkEnd" type="button">Change focus</button></div></div>`}
function focusHist(){const F=LS.get('focus',null);if(!F||!F.hist||!F.hist.length)return'';return`<h3 style="margin:28px 0 6px">Past weekly focuses</h3><ul>${F.hist.slice(-8).reverse().map(h=>`<li>${esc(h.d)}: ${h.r.map(r=>`${esc(THM[r.k]?.t||r.k)} ${r.b.toFixed(2)} → ${r.n?r.c.toFixed(2):'–'}`).join('; ')}</li>`).join('')}</ul>`}
function archiveFocus(){const F=LS.get('focus',null);if(!F)return;const rows=focusRows(F);F.hist=(F.hist||[]).concat([{d:new Date(F.start).toLocaleDateString(),r:rows.map(r=>({k:r.k,b:r.b,c:r.cur.r,n:r.cur.n}))}]).slice(-20);F.start=0;LS.set('focus',F)}
document.addEventListener('click',e=>{const t=e.target;
 if(t.id==='fkGo'){const F=LS.get('focus',null);if(F&&F.start)archiveFocus();const ks=[$('#fk1').value,$('#fk2').value].filter((v,i,a)=>v&&a.indexOf(v)===i);if(ks.length)startFocus(ks)}
 else if(t.id==='fkEnd'){archiveFocus();renderHome()}
 else if(t.id==='fkSync'||t.id==='hmSync')syncNew(false);
 else if(t.closest('[data-scan]'))startScan();
 else if(t.closest('[data-eplay]'))startEplay(+t.closest('[data-eplay]').dataset.eplay);
 else if(t.closest('[data-gen]')){const[me,...n]=t.closest('[data-gen]').dataset.gen.split('|');genCourse(me,n.join('|'))}});

/* ----- punish-their-mistake puzzles ----- */
function buildPun(A){const th=SENS[S.sens],out=[],seen=new Set();
 for(const g of A){const sg=g.me==='w'?1:-1;for(const m of g.ms||[]){const p=g.ev[m.i-1],a=g.ev[m.i];if(m.i<1||!p||!a||!a.b)continue;const sw=wp(a.c*sg)-wp(p.c*sg);if(sw<th[1])continue;
  const ths=chanceThemes(g,m.i);if(!ths.length&&sw<th[2])continue;const key=keyOf(g.fens[m.i])+'|p';if(seen.has(key))continue;seen.add(key);const sm=g.mv[m.i].san;
  out.push({key,fen:g.fens[m.i],me:g.me,best:a.b,bestC:a.c,pv:a.pv,played:m.drop>=th[0]?{[sm]:1}:{},hits:[{g,i:m.i,drop:m.drop,cls:m.cls}],drop:sw,worst:sw>=th[2]?'b':'m',ph:m.ph,eg:'',mot:'',grp:grpOf(g),fam:g.fam,ply:m.i,n:1,bestSan:uciSan(g.fens[m.i],a.b),pvSan:pvSan(g.fens[m.i],a.pv),pun:true,th:ths,found:m.drop<th[0]})}}
 return out.sort((a,b)=>(a.found-b.found)||b.drop-a.drop)}

/* ----- blunder-check drill ----- */
const SC={bd:null,items:[],i:0,sel:new Set(),ok:0,miss:{mine:0,theirs:0},t0:0,state:''};
function scanTargets(fen){const H=[...hanging(fen,'w').map(x=>({...x,c:'w'})),...hanging(fen,'b').map(x=>({...x,c:'b'}))];return H}
function startScan(){if(!R||!R.A.length){toast('Analyze some games first.');return}const pool=[];for(const g of R.A)for(const m of g.ms||[])if(m.i>=8)pool.push({g,i:m.i,err:m.cls==='m'||m.cls==='b'});
 shuf(pool).sort((a,b)=>b.err-a.err);const items=[];let none=0;for(const p of pool){if(items.length>=10)break;const fen=p.g.fens[p.i];const T=scanTargets(fen);if(T.length>3)continue;if(!T.length){if(none>=2)continue;none++}items.push({fen,me:p.g.me,g:p.g,i:p.i,T})}
 Object.assign(SC,{items:shuf(items),i:0,ok:0,miss:{mine:0,theirs:0},t0:Date.now()});location.hash='#scan';setTimeout(scanShow,80)}
function scanShow(){if(!SC.bd){SC.bd=new Bd($('#scBoard'));SC.bd.cg.set({events:{select:sq=>scanTap(sq)}})}const p=SC.items[SC.i];if(!p)return scanEnd();SC.sel=new Set();SC.state='ask';
 const g=p.g,pm=g.mv[p.i-1];SC.bd.show(p.fen,{flip:p.me==='b',last:pm?[pm.uci.slice(0,2),pm.uci.slice(2,4)]:undefined});
 $('#scPanel').innerHTML=`<p class="meta">Position ${SC.i+1} of ${SC.items.length}, ${SC.ok} perfect so far, from your game against ${esc(g.oppName)}</p><div class="prompt"><b>Tap every loose piece, yours and theirs.</b><br>A piece is loose if it can be taken for free, or by something worth less. You're ${p.me==='w'?'White':'Black'}; ${pm?`they just played <b class="mono">${esc(pm.san)}</b>`:'it is your move'}.</div><div id="scSel" class="mut" style="margin:10px 0">Nothing tapped yet.</div><div class="btns"><button class="btn pri" id="scCheck" type="button">Check</button><button class="btn" id="scNone" type="button">Nothing is loose</button></div><div id="scFb"></div>`;
 $('#scCheck').onclick=scanCheck;$('#scNone').onclick=()=>{SC.sel.clear();scanCheck()}}
function scanTap(sq){if(SC.state!=='ask')return;const p=SC.items[SC.i];const pc=new Chess(p.fen).get(sq);if(!pc)return;SC.sel.has(sq)?SC.sel.delete(sq):SC.sel.add(sq);SC.bd.shapes([...SC.sel].map(s=>({orig:s,brush:'blue'})));$('#scSel').textContent=SC.sel.size?'Tapped: '+[...SC.sel].join(', '):'Nothing tapped yet.'}
function scanCheck(){if(SC.state!=='ask')return;SC.state='shown';const p=SC.items[SC.i];const T=new Map(p.T.map(x=>[x.sq,x]));const hit=[...SC.sel].filter(s=>T.has(s)),wrong=[...SC.sel].filter(s=>!T.has(s)),miss=[...T.keys()].filter(s=>!SC.sel.has(s));
 for(const s of miss){if(T.get(s).c===p.me)SC.miss.mine++;else SC.miss.theirs++}const perfect=!miss.length&&!wrong.length;if(perfect)SC.ok++;sfx(perfect?'ok':'err');
 SC.bd.lock();SC.bd.shapes([...hit.map(s=>({orig:s,brush:'green'})),...miss.map(s=>({orig:s,brush:'red'})),...wrong.map(s=>({orig:s,brush:'yellow'})),...p.T.map(x=>({orig:x.from,dest:x.sq,brush:x.c===p.me?'red':'green'}))]);
 const nm=x=>`${x.c===p.me?'your':'their'} ${PN[x.type]} on ${x.sq} (${x.why})`;
 $('#scFb').innerHTML=`<div class="fb ${perfect?'ok':'no'}">${perfect?'<b>Perfect.</b> ':''}${p.T.length?`Loose: ${p.T.map(nm).join('; ')}.`:'Nothing was loose here.'}${miss.length?` You missed ${miss.length}.`:''}${wrong.length?` ${wrong.join(', ')} ${wrong.length>1?'were':'was'} safe.`:''}</div><p class="note">Green and red circles: loose pieces you found and missed. Arrows show the capture.</p><div class="btns"><button class="btn pri" id="scNext" type="button">${SC.i+1<SC.items.length?'Next position':'See results'}</button><button class="btn" data-labg="${G.indexOf(p.g)}:${p.i}" type="button">Open in analysis board</button></div>`;
 $('#scNext').onclick=()=>{SC.i++;scanShow()};$('#scNext').focus()}
function scanEnd(){const s=Math.round((Date.now()-SC.t0)/1000),hist=LS.get('scan',[]);hist.push({d:Date.now(),ok:SC.ok,n:SC.items.length,s});LS.set('scan',hist.slice(-50));markDone('bc');SC.bd&&SC.bd.lock();
 const best=Math.max(...hist.map(h=>h.ok/h.n));
 $('#scPanel').innerHTML=`<h3 style="margin-top:0">${SC.ok} of ${SC.items.length} perfect in ${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}</h3><p>${SC.miss.mine+SC.miss.theirs?`You missed ${SC.miss.mine} of your own loose pieces and ${SC.miss.theirs} of theirs. ${SC.miss.mine>SC.miss.theirs?'Your own pieces are the blind spot: before every move, look at what their last move attacks.':'You overlook free material: before every move, check what you can take.'}`:'You missed nothing.'}</p><p class="mut">Best so far: ${pct(best*100)} perfect, ${hist.length} round${hist.length>1?'s':''} played.</p><div class="btns"><button class="btn pri" data-scan="1" type="button">Another round</button><a class="btn" href="#home">Back to home</a></div>`}

/* ----- play out winning endgames ----- */
const EP={bd:null};
function convPositions(){const out=[];for(const g of R?R.A:[]){const sg=g.me==='w'?1:-1;const m=(g.ms||[]).find(x=>x.ph==='end'&&wp(g.ev[x.i].c*sg)>=75);if(!m)continue;out.push({key:keyOf(g.fens[m.i])+'|e',fen:g.fens[m.i],me:g.me,g,i:m.i,res:g.res,adv:g.ev[m.i].c*sg,eg:egType(g.fens[m.i])})}
 return out.sort((a,b)=>(a.res==='W')-(b.res==='W')||b.adv-a.adv)}
function eplayHtml(){const P=convPositions();R.conv2=P;if(!P.length)return'';const st=LS.get('eplay',{});
 return`<div class="card eplist"><h3 style="margin:0 0 4px">Play out your winning endgames</h3><p class="note" style="margin:0 0 12px">Endgames from your games where you were clearly winning. Play them to the end against Stockfish at full strength; converting these is free rating.</p><div class="thex">${P.slice(0,12).map((p,j)=>{const r=st[p.key];return`<button type="button" class="thc" data-eplay="${j}"><div class="bd thb" data-fen="${p.fen}" data-me="${p.me}" data-best=""></div><span><b>${esc(p.eg||'Endgame')}</b>, ${p.adv>=900?'winning':'+'+(p.adv/100).toFixed(1)}</span><span class="mut">In the game you ${p.res==='W'?'won':p.res==='D'?'drew':'lost'}${r?`, your best here: ${r.best==='W'?'converted':'not yet'}`:''}</span></button>`}).join('')}</div></div>`}
function startEplay(j){const p=(R.conv2||convPositions())[j];if(!p)return;Object.assign(EP,{p,ch:new Chess(p.fen),san:[],last:undefined,hints:0,state:'me',startPly:undefined,warn:'',warned:false});location.hash='#eplay';setTimeout(()=>{if(!EP.bd)EP.bd=new Bd($('#epBoard'));epAsk()},80)}
function epPanel(msg){const p=EP.p;$('#epPanel').innerHTML=`<p class="meta">${esc(p.eg||'Endgame')}, from your game against ${esc(p.g.oppName)}, you are ${p.me==='w'?'White':'Black'}</p><div class="prompt"><b>Win this.</b> Stockfish defends at full strength. ${EP.state==='thinking'?'Stockfish is thinking…':'Your move.'}</div>${msg||''}<div class="line mono" style="margin:10px 0">${EP.san.length?fmtLine(EP.san,EP.startPly||0):'<span class="mut">No moves yet.</span>'}</div><div class="btns"><button class="btn" id="epHint" type="button">Hint</button><button class="btn" id="epRe" type="button">Start over</button><a class="btn" href="#endgames">Back to endgames</a></div>`;
 $('#epHint').onclick=async()=>{if(EP.state!=='me')return;EP.hints++;const r=await getEng().go(EP.ch.fen(),14);if(r&&r.best)EP.bd.shapes([{orig:r.best.slice(0,2),dest:r.best.slice(2,4),brush:'green'}])};$('#epRe').onclick=()=>startEplay((R.conv2||[]).indexOf(EP.p))}
function epAsk(){EP.startPly=EP.startPly||(+EP.p.fen.split(' ')[5]-1)*2+(EP.p.me==='b'?1:0);if(epOver())return;EP.state='me';EP.bd.play(EP.ch,(a,b)=>epMove(a,b),{flip:EP.p.me==='b',last:EP.last});epPanel(EP.warn||'')}
async function epMove(a,b){const m=EP.ch.move({from:a,to:b,promotion:'q'});if(!m)return epAsk();EP.last=[a,b];EP.san.push(m.san);sfx(m.captured?'cap':'move');EP.bd.show(EP.ch.fen(),{flip:EP.p.me==='b',last:EP.last});if(epOver())return;
 EP.state='thinking';epPanel();const fen=EP.ch.fen();const r=await getEng().go(fen,12);const w=toWhite(r,fen);const adv=w.mt?(w.mt>0?1e4:-1e4)*(EP.p.me==='w'?1:-1):w.c*(EP.p.me==='w'?1:-1);
 EP.warn=adv<100&&!EP.warned?`<div class="fb no">Your advantage is gone (${adv>=0?'+':''}${(adv/100).toFixed(1)}). Keep going, or start over and try another plan.</div>`:adv<100?EP.warn:'';if(adv<100)EP.warned=true;
 const u=r&&r.best;const m2=u&&EP.ch.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(m2){EP.last=[m2.from,m2.to];EP.san.push(m2.san);sfx(m2.captured?'cap':'move')}epAsk()}
function epOver(){const c=EP.ch;if(!c.game_over()&&EP.san.length<200)return false;EP.state='done';EP.bd.show(c.fen(),{flip:EP.p.me==='b',last:EP.last});const won=c.in_checkmate()&&c.turn()!==EP.p.me;const res=won?'W':c.in_checkmate()?'L':'D';
 const st=LS.get('eplay',{});const o=st[EP.p.key]||{n:0};o.n++;if(won||!o.best)o.best=won?'W':res;st[EP.p.key]=o;LS.set('eplay',st);if(won)markDone('ep');
 epPanel(`<div class="fb ${won?'ok':'no'}"><b>${won?'Converted. ':res==='D'?'Draw. ':'You lost. '}</b>${won?`Checkmate in ${Math.ceil(EP.san.length/2)} moves${EP.hints?` with ${EP.hints} hint${EP.hints>1?'s':''}`:''}.`:res==='D'?(c.in_stalemate()?'Stalemate: watch for positions where their king has no moves.':c.in_threefold_repetition()?'Threefold repetition.':c.insufficient_material()?'Not enough material left to mate.':'Fifty-move rule.'):'Stockfish turned it around.'}</div>`);return true}

/* ----- opening courses built from your own games ----- */
function addCourse(o){if(REP.some(x=>x.id===o.id))return;REP.push(o);for(const l of o.lines){const c=new Chess();l.p=[];l.op=o;for(const t of l.m.match(/\{[^}]*\}|\S+/g)||[]){if(t[0]==='{'){const tx=t.slice(1,-1);if(l.p.length)l.p[l.p.length-1].c=tx;else l.intro=tx;continue}const before=c.fen();const m=c.move(t);if(!m)break;
  const mv={san:m.san,uci:m.from+m.to+(m.promotion||''),fen:c.fen(),cap:!!m.captured,before};BOOKSET.add(keyOf(before)+'|'+m.san);l.p.push(mv);if(m.color===o.side&&!REPIDX.has(keyOf(before)))REPIDX.set(keyOf(before),{san:m.san,name:o.name,side:o.side})}REPL.push(l)}}
for(const o of LS.get('gencourses',[]))try{addCourse(o)}catch(e){}
function uncovered(){if(!R)return[];const all=score({W:R.tot.W,D:R.tot.D,L:R.tot.L,n:R.tot.W+R.tot.D+R.tot.L});return R.op.filter(o=>o.n>=4&&score(o)<all&&!REP.some(x=>x.side===o.me&&x.fams.includes(o.name))).sort((a,b)=>score(a)-score(b)).slice(0,4)}
function genCardHtml(){const U=uncovered();if(!U.length)return'';return`<div class="card" style="margin-bottom:22px"><h3 style="margin:0 0 4px">No course covers these yet</h3><p class="note" style="margin:0 0 10px">Build one from your own games: your opponents' most common replies, with Stockfish's best answer at each of your moves. It takes about a minute and then works like any other course.</p><div class="thtop" style="margin:0">${U.map(o=>`<div class="ocard" style="cursor:default"><span class="ok2">as ${sideName(o.me)}</span><b>${esc(o.name)}</b><span class="mut" style="font-size:14px">You score ${pct(score(o))} in ${o.n} games.</span><button class="btn sm pri" data-gen="${o.me}|${esc(o.name)}" type="button" style="margin-top:8px">Build a course</button></div>`).join('')}</div></div>`}
let GENBUSY=false;
async function genCourse(me,fam){if(GENBUSY)return;const games=G.filter(g=>g.me===me&&grpOf(g)===fam);if(games.length<3)return toast('Need at least 3 games in this opening.');GENBUSY=true;
 try{toast('Building a course from your games. This takes about a minute.');prog(`Building a ${fam} course…`,0);
 const trunk=[];for(let j=0;j<12;j++){const live=games.filter(g=>trunk.every((s,x)=>g.mv[x]&&g.mv[x].san===s)&&g.mv[j]);const c={};for(const g of live)c[g.mv[j].san]=(c[g.mv[j].san]||0)+1;const e=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];if(!e||e[1]<live.length*.6||e[1]<2)break;trunk.push(e[0])}
 {const c=new Chess(),f=[c.fen()];let cut=trunk.length;for(let j=0;j<trunk.length;j++){c.move(trunk[j]);f.push(c.fen());const nm=obName(f);if(j>=1&&nm&&nm.n.split(':')[0]===fam){cut=j+1;break}}trunk.length=Math.min(trunk.length,Math.max(2,cut))}
 const lines=[],eng=getEng();let calls=0;
 async function grow(sans,branch){if(lines.length>=4)return;const c=new Chess();for(const s of sans)c.move(s);const mine=sans.filter((s,j)=>(j%2===0)===(me==='w')).length;
  if(mine>=8||c.game_over()){lines.push(sans.slice());return}
  if(c.turn()===me){const r=await eng.go(c.fen(),11);calls++;prog(`Building a ${fam} course… ${calls} positions checked`,Math.min(.95,calls/36));const san=r&&r.best?uciSan(c.fen(),r.best):null;if(!san){lines.push(sans.slice());return}return grow([...sans,san],branch)}
  const gi=gIndex().get(keyOf(c.fen()));let cands=gi?[...gi.entries()].sort((a,b)=>b[1].n-a[1].n).map(x=>x[0]):[];const B=obAt(c.fen());
  if(B)for(const[s,k]of[...B.k.entries()].sort((a,b)=>((OBK.get(b[1])||{}).c||0)-((OBK.get(a[1])||{}).c||0)))if(!cands.includes(s))cands.push(s);
  if(!cands.length){if(mine>=6){lines.push(sans.slice());return}const r=await eng.go(c.fen(),11);calls++;const s2=r&&r.best?uciSan(c.fen(),r.best):null;if(!s2){lines.push(sans.slice());return}cands=[s2]}for(let q=0;q<Math.min(branch,cands.length);q++)await grow([...sans,cands[q]],1)}
 await grow(trunk,3);if(!lines.length)throw new Error('No lines found');
 const famShort=n=>n&&n.startsWith(fam+': ')?n.slice(fam.length+2):n;const used=new Set();
 const L=[];for(let li=0;li<lines.length;li++){const sans=lines[li];const c=new Chess();let last='',out=[],lastName='';for(const s of sans){c.move(s);out.push(s);const o=obAt(c.fen());if(o&&o.n&&o.n!==last){out.push(`{${o.n.replace(/[{}]/g,'')}}`);last=o.n;lastName=o.n}}
  const fe=await quickEv(c.fen());const adv=(fe.c||0)*(me==='w'?1:-1);out.push(`{End of the line. Stockfish: ${adv>=0?'+':''}${(adv/100).toFixed(1)} for you. Spar from here to practice the middlegame.}`);
  let nm=famShort(lastName)||`Line ${li+1}`;if(used.has(nm))nm+=` (${li+1})`;used.add(nm);const dv=sans.slice(trunk.length).slice(0,2);L.push({id:`g${Date.now().toString(36)}${li}`,name:`${nm}${dv.length?': '+dv.join(' '):''}`,m:out.join(' ')})}
 const o={id:'gen-'+me+'-'+fam.toLowerCase().replace(/[^a-z0-9]+/g,'-'),side:me,group:'Built from your games',name:fam,eco:(obName([...(()=>{const c=new Chess(),f=[c.fen()];for(const s of trunk){c.move(s);f.push(c.fen())}return f})()])||{}).e||'',fams:[fam],
  about:`Built from your ${games.length} games in the ${fam} as ${sideName(me)}. The moves your opponents actually play come first; each of your moves is Stockfish's choice. Learn the lines here, then spar against real opponents' moves to test them.`,plans:['Learn the main line first, then the sidelines: they are ordered by how often your opponents play them.','After the course, spar this opening so the moves hold up against real opponents.'],traps:[],lines:L};
 const saved=LS.get('gencourses',[]).filter(x=>x.id!==o.id);saved.push(JSON.parse(JSON.stringify(o)));LS.set('gencourses',saved);
 const old=REP.findIndex(x=>x.id===o.id);if(old>=0){REP.splice(old,1);for(let i=REPL.length-1;i>=0;i--)if(REPL[i].op.id===o.id)REPL.splice(i,1)}addCourse(o);
 prog(`Course ready: ${fam} (${L.length} lines).`,1);toast(`Your ${fam} course is ready.`);location.hash='#repertoire';setTimeout(()=>openCourse(o.id),120)}
 catch(e){prog('Could not build the course: '+e.message,0)}finally{GENBUSY=false}}

/* ----- middlegame page, repeated positions summary ----- */
function renderMiddle(){const el=$('#phBody');if(!el||!R||!R.A.length)return;const ph=R.ph,r=k=>ph[k].n?(ph[k].m+ph[k].b)/ph[k].n*100:0;const tac=R.th?Object.values(R.th.T).filter(o=>THM[o.k]&&o.ph.mid):[];const tm=tac.filter(o=>THM[o.k].cat==='tac').reduce((s,o)=>s+o.ph.mid,0),pm=tac.filter(o=>THM[o.k].cat!=='tac').reduce((s,o)=>s+o.ph.mid,0);
 el.innerHTML=`<div class="phead"><div><h2>Middlegame</h2><p class="mut" style="margin:0;max-width:78ch">${ph.mid.n?`${(ph.mid.acc/ph.mid.n).toFixed(1)}% accuracy over ${fmt(ph.mid.n)} middlegame moves, with ${r('mid').toFixed(1)} mistakes or blunders per 100 moves (opening ${r('open').toFixed(1)}, endgame ${r('end').toFixed(1)}). `:''}${tm+pm?`${pct(tm/(tm+pm)*100)} of your middlegame mistakes are tactical, ${pct(pm/(tm+pm)*100)} positional.`:''}</p></div><div class="btns"><button class="btn pri" data-train="ph:mid" type="button">Middlegame puzzles</button><button class="btn" data-scan="1" type="button">Blunder-check drill</button></div></div>${ofBanner()}<h3 style="margin:0 0 6px">Middlegame themes</h3><p class="note" style="margin:0 0 10px">Click a row for examples.</p>${thTable(null,'mid')}`;drawThBoards(el)}
function repeatsMini(){if(!R||!R.habits||!R.habits.length)return'';const H=R.habits.slice(0,3);return`<div class="card" style="margin-top:24px"><div class="hrow"><h3 style="margin:0">Positions you keep misplaying</h3><a href="#repeats">See all ${R.habits.length}</a></div><div class="rgames" style="margin-top:10px">${H.map(h=>`<div class="rgame" style="cursor:default"><span class="rres L">${h.top.n}×</span><span class="ptx"><b>You keep playing ${esc(h.top.san)}</b><span>${esc(h.top.games[0][0].fam)}, as ${sideN(h.me)}, costs about ${pct(h.top.avg)} winning chance each time</span></span><button class="btn sm" data-lab="${esc(h.key)}" type="button">Analyze</button></div>`).join('')}</div><div class="btns" style="margin-top:10px"><button class="btn sm pri" data-train="rep" type="button">Drill repeated mistakes</button></div></div>`}

/* ----- sync only new games ----- */
async function syncNew(auto){S=readSettings();if(!G.length||!S.user)return;const last=await IDB.get('last');if(!last||!last.raw)return;const since=Math.max(...G.map(g=>g.ts||0));if(!since)return;
 const o={...S,from:ymd(new Date(since-864e5)),to:'',all:true,n:10000};if(!auto)toast('Checking for new games…');
 try{await libs();const raw=S.site==='lichess'?await fetchLichess(S.user,o,()=>{}):await fetchChesscom(S.user,o,()=>{});const rk=r=>r.url||r.id||[r.white,r.black,r.date,(r.san||[]).length].join('|');const have=new Set(last.raw.map(rk));const add=raw.filter(r=>!have.has(rk(r)));LS.set('lastsync',Date.now());
  if(!add.length){if(!auto)toast('No new games since your last visit.');return}
  const merged=last.raw.concat(add);const p=prepGames(merged,S.user);G=p.games;await IDB.set('last',{...last,raw:merged});await attachCached(G);toast(`${add.length} new game${add.length>1?'s':''} found. Analyzing them now.`);
  const fresh=G.filter(g=>!g.ev).sort((a,b)=>b.ts-a.ts).slice(0,add.length);renderAll();if(fresh.length){busy(true);stopFlag=false;try{await analyzeAll(fresh,S.depth,prog);prog(`Done. ${fresh.length} new games analyzed.`,1)}catch(e){}busy(false);renderAll()}}
 catch(e){LS.set('lastsync',Date.now());if(!auto)toast(e instanceof TypeError?'Could not reach the site from here. Open the downloaded copy to sync.':'Sync failed: '+e.message)}}
(function autoSync(){let n=0;const t=setInterval(()=>{n++;if(G.length&&R){clearInterval(t);if(LS.get('autosync',true)!==false&&Date.now()-(LS.get('lastsync',0)||0)>3*36e5)syncNew(true)}else if(n>30)clearInterval(t)},1000)})();

/* ----- opponent filter only where it matters ----- */
const REPV=new Set(['home','overview','progress','openings','phases','endgames','repeats','games','tactics','train']);
function ofVis(){const v=(location.hash.slice(1)||'home').split('/')[0];document.body.classList.toggle('nofilter',!REPV.has(v))}
addEventListener('hashchange',ofVis);ofVis();
