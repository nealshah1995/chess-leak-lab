/* ---------- home dashboard, toasts ---------- */
function toast(msg){let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=msg;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),2600)}
const todayKey=()=>ymd(new Date());
function doneToday(){const d=LS.get('today',{});return d.date===todayKey()?d.done||[]:[]}
function markDone(id){const done=doneToday();if(!done.includes(id))done.push(id);LS.set('today',{date:todayKey(),done})}
const HI={puz:'<path d="M10 3h4v3a2 2 0 1 0 0 4v4h-3a2 2 0 1 1-4 0H3v-4a2 2 0 1 0 0-4V3z"/>',op:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',sp:'<path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2"/>',rv:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',vd:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>',ok:'<path d="M5 12l5 5L20 7"/>'};
const hic=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${HI[k]}</svg>`;
let homeActs={};
const agoTxt=ts=>{const d=(Date.now()-ts)/864e5;return d<1?'today':d<2?'yesterday':d<30?Math.floor(d)+' days ago':d<365?Math.floor(d/30)+' mo ago':Math.floor(d/365)+' y ago'};
function recentHtml(){return G.slice().sort((a,b)=>b.ts-a.ts).slice(0,8).map(g=>{let acc='';if(g.ev){const{C}=stCls(g),me=g.me==='w'?0:1,a=C.filter((c,i)=>c&&i%2===me).map(c=>c.acc);if(a.length)acc=stAvg(a)}
 return`<button type="button" class="rgame" data-gi="${G.indexOf(g)}"><i class="rbar ${g.res}" title="${{W:'Won',L:'Lost',D:'Drawn'}[g.res]}"></i><span class="ptx"><b>${esc(g.oppName)} <span class="mut">${g.opp||''}</span></b><span>${g.speed[0].toUpperCase()+g.speed.slice(1)}, ${sideN(g.me)}, ${esc(g.fam)}, ${g.ts?agoTxt(g.ts):esc(g.date)}</span></span><span class="rmv">${Math.ceil(g.mv.length/2)} moves</span><span class="racc">${acc!==''?`<b>${acc.toFixed(1)}<small>%</small></b>`:ANL.set.has(g)?'<span class="mut rwait">analyzing</span>':'<span class="mut">not analyzed</span>'}</span></button>`}).join('')}
// One live strip, shown on Home and Stats while the engine runs. anTick is called by analyzeAll after every finished game.
function anLiveHtml(){if(!ANL.on)return'';const f=ANL.total?(ANL.have+ANL.done)/(ANL.have+ANL.total):0,m=Math.max(1,Math.round(ANL.eta/60000));return`<div class="anlive"><div class="hrow"><b>Analyzing with ${esc(ENGNAME)}: ${fmt(ANL.done)} of ${fmt(ANL.total)} games${ANL.done?`, about ${m} min left`:''}</b><button type="button" class="btn sm" data-anstop>Stop</button></div><div class="pg"><i style="width:${(f*100).toFixed(1)}%"></i></div><span class="mut">This page fills in as each game finishes. You can start training now.</span></div>`}
function anTick(g){$$('.anslot').forEach(e=>{e.innerHTML=anLiveHtml()});const r=$('#hmRecent');if(r&&G.length)r.innerHTML=recentHtml();
 const lb=$('#hmLib');if(lb&&G.length)lb.innerHTML=libHtml();
 if(stOn()&&(!g||Date.now()-ANL.last>2500)){ANL.last=Date.now();renderStats()}else STDIRTY=true;
 if(ptOn()&&(!g||Date.now()-ANL.last2>4000)){ANL.last2=Date.now();renderPatterns()}else PTDIRTY=true}
document.addEventListener('click',e=>{if(!e.target.closest)return;if(e.target.closest('[data-anstop]')){const b=$('#stop');if(b)b.click()}else if(e.target.closest('[data-pull]')){location.hash='#setup';setTimeout(()=>{const f=$('#setup');if(f.requestSubmit)f.requestSubmit();else $('#go').click()},60)}});
function renderHome(){const el=$('#hmBody');
 if(!G.length&&CLD&&CLD.anInfo){const ac=CLD.anInfo(),su=(LS.get('settings',{})||{}).user;if(ac.signed&&ac.tot&&su){el.innerHTML=`<div class="welcome"><h2>Welcome back</h2><p style="max-width:60ch">Your account has saved analysis for ${fmt(ac.tot)} game${ac.tot===1?'':'s'}. Pull your games for <b>${esc(su)}</b> and it attaches straight away, with nothing to analyze again.</p><button type="button" class="btn pri" data-pull>Pull my games</button></div>`;return}}
 if(!G.length){el.innerHTML=`<div class="welcome"><h2>Welcome to Chess Leak Lab</h2><p class="mut" style="max-width:60ch">It finds the mistakes you keep repeating in your own games and turns them into training. Three steps:</p>
 <ol class="steps"><li><b>Connect your account.</b> Enter your Chess.com or Lichess username.</li><li><b>Let Stockfish analyze.</b> It runs in your browser; you can stop and resume any time.</li><li><b>Train your leaks.</b> Puzzles from your games, opening courses, sparring and video lessons.</li></ol><a class="btn pri" href="#setup">Get started</a></div>`;return}
 const A=G.filter(g=>g.ev),done=doneToday();const h=new Date().getHours(),greet=h<12?'Good morning':h<18?'Good afternoon':'Good evening';
 const now=Date.now(),duePz=R&&R.A.length?filterDrills('all','m').filter(d=>(srs[d.key]?.due||0)<=now).length:0,dueOp=REPL.filter(isDue).length,rec=recommend()[0];
 const weak=R?R.op.filter(o=>o.n>=3).sort((a,b)=>score(a)-score(b))[0]:null;const loss=G.filter(g=>g.res==='L').sort((a,b)=>b.ts-a.ts)[0];const L=R&&R.A.length?leaks():[];const vt=L.length?leakTopic(L[0]):null;
 const items=[];homeActs={};
 if(R&&R.drills.length)items.push(['puz','puz',`Puzzle session`,duePz?`15 positions today, picked from ${duePz} that are due`:`Fresh positions from your mistakes`,'Start 15 minutes',()=>startDaily()]);
 const F=LS.get('focus',null);if(F&&F.start&&Date.now()-F.start<WEEK&&F.ks[0]&&THM[F.ks[0]])items.push(['fx','puz',`Focus drill: ${THM[F.ks[0]].t}`,'This week\'s focus, from your own games','Drill',()=>clickData('train','th:'+F.ks[0])]);
 if(R&&R.A.length)items.push(['bc','puz','Blunder-check drill','Spot every loose piece in 10 positions from your games','Start',()=>startScan()]);
 if(R&&R.A.length&&R.conv.win.n>=2&&R.conv.win.s/R.conv.win.n<.85)items.push(['ep','puz','Convert a winning endgame','Play one of your won endgames to the end against Stockfish','Play',()=>{location.hash='#endgames'}]);
 if(dueOp)items.push(['op','op','Opening review',`${dueOp} memorized line${dueOp>1?'s are':' is'} due`,'Review now',()=>{const q=REPL.filter(isDue);location.hash='#repertoire';openCourse(q[0].op.id,true);startQueue('drill',q)}]);
 else if(rec)items.push(['op','op',`Opening course: ${rec.o.name}`,rec.why,'Open course',()=>openCourse(rec.o.id)]);
 if(weak)items.push(['sp','sp',`Spar: ${weak.name}`,`Your weakest line as ${sideN(weak.me)} (${pct(score(weak))} in ${weak.n} games)`,'Start sparring',()=>{location.hash='#spar';sparLines();$('#sLine').value=weak.me+'|'+weak.name;setTimeout(sparStart,60)}]);
 if(loss)items.push(['rv','rv','Review your latest loss',`against ${loss.oppName}, ${loss.date}`,'Open review',()=>{location.hash='#games';setTimeout(()=>gameReport(loss),60)}]);
 if(vt&&VT[vt])items.push(['vd','vd',`Lesson: ${VT[vt].t}`,`Matches your biggest leak: ${L[0].t}`,'Watch',()=>{const b=document.createElement('button');b.dataset.vid=vt;document.body.appendChild(b);b.click();b.remove()}]);
 {const PR=['puz','fx','op','bc','rv','ep','sp','vd'];items.sort((a,b)=>PR.indexOf(a[0])-PR.indexOf(b[0]));items.splice(5)}items.forEach(it=>homeActs[it[0]]=it[5]);const nd=items.filter(it=>done.includes(it[0])).length;
 const main=G.reduce((c,g)=>(c[g.speed]=(c[g.speed]||0)+1,c),{});const tc=Object.entries(main).sort((a,b)=>b[1]-a[1])[0]?.[0];const rp=G.filter(g=>g.speed===tc&&g.my&&g.ts).sort((a,b)=>a.ts-b.ts);
 const r0=rp[0]?.my,r1=rp[rp.length-1]?.my;const t=G.reduce((a,g)=>(a[g.res]++,a),{W:0,D:0,L:0});
 const recent=G.slice().sort((a,b)=>b.ts-a.ts).slice(0,6);
 el.innerHTML=`<div class="phead"><div><h2>${esc(USER)}</h2><p class="mut" style="margin:0">${fmt(G.length)} games from ${esc(SITE_NAME())}, ${fmt(A.length)} analyzed by ${ENGNAME}</p></div><div class="btns"><a class="btn" href="#setup">Change games</a><button class="btn" id="hmSync" type="button">Check for new games</button></div></div>
 <div class="anslot">${anLiveHtml()}</div>
 <div id="hmLib">${libHtml()}</div>
 ${focusHtml()}
 <div class="hgrid"><div class="card"><div class="hrow"><h3 style="margin:0">Today's plan</h3><span class="mut" style="font-size:14px">${nd} of ${items.length} done</span></div><div class="pg" style="margin:10px 0 14px"><i style="width:${items.length?nd/items.length*100:0}%"></i></div>
  <div class="plan">${items.map(it=>{const d=done.includes(it[0]);return`<div class="pitem${d?' done':''}"><span class="pic">${hic(d?'ok':it[1])}</span><span class="ptx"><b>${esc(it[2])}</b><span>${esc(it[3])}</span></span><button class="btn sm${d?'':' pri'}" data-home="${it[0]}" type="button">${d?'Again':esc(it[4])}</button></div>`}).join('')||'<p class="mut">Analyze some games to build your plan.</p>'}</div></div>
  <div class="card"><h3 style="margin:0 0 2px">${tc?tc[0].toUpperCase()+tc.slice(1):''} rating</h3><p class="mut" style="margin:0;font-size:14px">${r1?`Now ${r1}${r0&&r1!==r0?`, ${r1>r0?'+':''}${r1-r0} over these games`:''}`:'No rating data'}, score ${pct((t.W+t.D/2)/G.length*100)} (${t.W}W ${t.D}D ${t.L}L)</p><div class="fig" style="min-height:150px" id="hmFig"><svg></svg></div>${progTiles()}</div></div>
 ${L.length?`<div class="card hleak"><span class="k">Biggest leak</span><div><b>${esc(L[0].t)}</b><p style="margin:2px 0 0">${esc(L[0].p)}</p></div><a class="btn" href="#overview">See all leaks</a></div>`:''}
 <div class="card"><div class="hrow"><h3 style="margin:0">Recent games</h3><a href="#games">All games</a></div><div class="rgames" id="hmRecent">${recentHtml()}</div></div>`;
 
 const s=$('#hmFig svg');const draw=()=>{const W=s.clientWidth,H=s.clientHeight;if(!W||rp.length<2){s.innerHTML='';return}const ys=rp.map(g=>g.my),mn=Math.min(...ys)-20,mx=Math.max(...ys)+20,t0=rp[0].ts,t1=rp[rp.length-1].ts||t0+1;const X=t=>(t-t0)/Math.max(1,t1-t0)*(W-40)+36,Y=v=>H-20-(v-mn)/(mx-mn)*(H-30);
  let o='';for(const v of[mn+20,Math.round((mn+mx)/2),mx-20]){o+=`<line x1="36" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="30" y="${Y(v)+4}" text-anchor="end" font-size="11" fill="var(--mut)">${Math.round(v)}</text>`}
  o+=`<polyline points="${rp.map(g=>`${X(g.ts).toFixed(1)},${Y(g.my).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--acc)" stroke-width="2" stroke-linejoin="round"/>`;o+=`<text x="36" y="${H-4}" font-size="11" fill="var(--mut)">${esc(rp[0].date)}</text><text x="${W}" y="${H-4}" text-anchor="end" font-size="11" fill="var(--mut)">${esc(rp[rp.length-1].date)}</text>`;s.innerHTML=o};
 if(renderHome.ro)renderHome.ro.disconnect();renderHome.ro=new ResizeObserver(draw);renderHome.ro.observe(s);draw()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-home]');if(b){const id=b.dataset.home;markDone(id);const f=homeActs[id];if(f)f();return}const r=e.target.closest('.rgame');if(r){const g=G[+r.dataset.gi];location.hash='#games';setTimeout(()=>{gameReport(g);setGTab('coach')},60)}});
renderHome();
