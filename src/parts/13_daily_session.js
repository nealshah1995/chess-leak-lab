/* ---------- daily session, woodpecker, first-try stats ---------- */
let ST=LS.get('stats',{n:0,ft:0});
function statLine(){$('#tStats').textContent=ST.n?`First-try success: ${pct(ST.ft/ST.n*100)} over ${fmt(ST.n)} drill${ST.n===1?'':'s'}`:''}
function record(ft){if(T.counted)return;T.counted=true;ST.n++;if(ft)ST.ft++;LS.set('stats',ST);if(T.mode!=='set'&&ft)T.ft++;statLine()}
function startDaily(){if(!R||!R.drills.length)return;const now=Date.now(),seen=new Set(),out=[];const push=d=>{if(d&&!seen.has(d.key)&&out.length<15){seen.add(d.key);out.push(d)}};
 R.drills.filter(d=>srs[d.key]&&srs[d.key].due<=now).slice(0,8).forEach(push);for(const l of leaks().slice(0,3))filterDrills(l.tr,'m').slice(0,4).forEach(push);filterDrills('all','m').forEach(push);
 startMode('daily',out)}
function startWood(){if(!R||!R.drills.length)return;let w=LS.get('wood',null);const ok=w&&w.keys.every(k=>R.drills.some(d=>d.key===k));if(!ok){w={keys:filterDrills('all','m').slice(0,20).map(d=>d.key),cycles:[]};LS.set('wood',w)}
 startMode('wood',w.keys.map(k=>R.drills.find(d=>d.key===k)))}
function startMode(mode,items){T.mode=mode;T.items=items;T.i=0;T.ft=0;T.t0=Date.now();$('#tCount').textContent=mode==='wood'?`Woodpecker set, ${items.length} positions, solve them all as fast as you can`:`Today's session, ${items.length} positions`;location.hash='#train';showDrill()}
function endMode(){const n=T.items.length,ms=Date.now()-T.t0;let h=`<h3>${T.mode==='wood'?'Cycle complete':'Session complete'}</h3><p>${T.ft} of ${n} solved on the first try (${pct(T.ft/Math.max(1,n)*100)}) in ${Math.round(ms/60000)} min ${Math.round(ms/1000%60)} s.</p>`;
 if(T.mode==='wood'){const w=LS.get('wood',{keys:[],cycles:[]});w.cycles.push({ms,ft:T.ft,n,d:new Date().toLocaleDateString()});LS.set('wood',w);h+=`<table><thead><tr><th>Cycle</th><th>Date</th><th class="n">Time</th><th class="n">First try</th></tr></thead><tbody>${w.cycles.map((c,i)=>`<tr><td>${i+1}</td><td>${esc(c.d)}</td><td class="n">${Math.round(c.ms/60000)}:${String(Math.round(c.ms/1000%60)).padStart(2,'0')}</td><td class="n">${pct(c.ft/c.n*100)}</td></tr>`).join('')}</tbody></table><p class="note">The Woodpecker method repeats the same set in faster cycles until the patterns are automatic. Aim to halve your time by cycle seven.</p><div class="btns"><button class="btn pri" id="wAgain">Start the next cycle</button><button class="btn" id="wNew">Build a new set</button></div>`}
 else{const o=R.op.filter(x=>x.n>=3).sort((a,b)=>score(a)-score(b))[0];h+=o?`<div class="btns"><button class="btn pri" id="dSpar">Now spar your weakest line: ${esc(o.name)}</button></div>`:'';}
 T.mode='set';$('#tPanel').innerHTML=`<div class="card">${h}</div>`;
 $('#wAgain')&&($('#wAgain').onclick=startWood);$('#wNew')&&($('#wNew').onclick=()=>{LS.set('wood',null);startWood()});
 const o=R.op.filter(x=>x.n>=3).sort((a,b)=>score(a)-score(b))[0];$('#dSpar')&&($('#dSpar').onclick=()=>{sparLines();$('#sLine').value=o.me+'|'+o.name;location.hash='#spar';sparStart()})}
$('#tDaily').onclick=startDaily;$('#tWood').onclick=startWood;

