
/* ---------- Analysis library (batches, coverage, where it is saved) and the Patterns page (what your games have in common). ---------- */
// Batches: analyze the next N games that have no saved analysis, newest first. Every finished game is saved at once, so stopping loses nothing.
async function analyzeBatch(n){if(ANL.on||$('#go').disabled){toast('An analysis is already running.');return}S=readSettings();S.redo=false;
 const list=G.filter(g=>!g.ev).sort((a,b)=>b.ts-a.ts).slice(0,n);if(!list.length){toast('Every game you pulled is already analyzed.');return}
 busy(true);stopFlag=false;try{await libs();prog(`Starting a batch of ${fmt(list.length)} game${list.length>1?'s':''}…`,0);await analyzeAll(list,S.depth,prog);const left=G.filter(g=>!g.ev).length;
  prog(stopFlag?`Stopped. Everything finished so far is saved; ${fmt(left)} game${left===1?'':'s'} left.`:`Done. Batch of ${fmt(list.length)} analyzed and saved${left?`; ${fmt(left)} left`:'. All your games are analyzed'}.`,1)}
 catch(e){console.error(e&&e.stack||e);prog('The analysis could not start: '+e.message,0)}busy(false);renderAll()}
function libHtml(){if(!G.length)return'';const n=G.length,a=G.filter(g=>g.ev).length,left=n-a,ply=stAvg(G.slice(0,60).map(g=>g.fens.length))||80,per=engMs(engPick()||'sf17l',S.depth)*ply/Math.max(1,poolSize());
 const acct=CL.on?(CL.user?'Saved on this device and in your account, so it follows you to any device you sign in on.':'Saved on this device. Browsers can clear a site\'s data if you stay away for a while, so sign in with Google to keep a copy in your account.'):'Saved on this device.';
 const mon=new Map();for(const g of G){if(!g.ts)continue;const k=ymd(new Date(g.ts)).slice(0,7);if(!mon.has(k))mon.set(k,[0,0]);const m=mon.get(k);m[0]++;if(g.ev)m[1]++}
 const ms=[...mon].sort((x,y)=>x[0]<y[0]?-1:1).slice(-18),mx=Math.max(1,...ms.map(m=>m[1][0]));
 const cov=ms.length>1?`<div class="libcov" role="img" aria-label="Analyzed games by month">${ms.map(([k,[t,d]])=>`<span title="${k}: ${d} of ${t} analyzed"><i style="height:${Math.max(3,t/mx*46)}px"><b style="height:${t?d/t*100:0}%"></b></i><small>${k.slice(5)}</small></span>`).join('')}</div><p class="stcap">Each bar is a month of your games; the filled part is analyzed.</p>`:'';
 const btn=k=>{const c=Math.min(k,left);return`<button type="button" class="btn${k===50?' pri':''}" data-batch="${k}"${ANL.on?' disabled':''}>${k>=1e6?`All ${fmt(left)} remaining`:`Next ${c}`}<small>about ${fmtDur(per*c/1000)}</small></button>`};
 const bs=left?[25,50,100].filter((k,i,arr)=>k<left||i===0||arr[i-1]<left).map(btn).join('')+(left>100?btn(1e6):''):'';
 return`<div class="card lib"><div class="hrow"><h3 style="margin:0">Analysis library</h3><span class="mut">${fmt(a)} of ${fmt(n)} games analyzed</span></div><div class="pg" style="margin:10px 0"><i style="width:${(a/n*100).toFixed(1)}%"></i></div>
 <p style="margin:0 0 10px">${a?'Each game is analyzed once and kept. ':''}${acct}</p>
 ${left?`<div class="libbtns">${bs}</div><p class="stcap">Analyze in batches, newest games first. You can stop any time: finished games are already saved, and the next batch picks up where you left off.</p>`:'<p class="stnote" style="border:0;padding:0;margin:0">All of your pulled games are analyzed. Pull more on <a href="#setup">Games &amp; filters</a>.</p>'}${cov}</div>`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-batch]');if(b)analyzeBatch(+b.dataset.batch)});

/* ----- Patterns ----- */
let PTDIRTY=true;const ptOn=()=>$('#v-patterns')&&$('#v-patterns').classList.contains('on');
const PT_MV={p:1,n:3,b:3,r:5,q:9},PT_LV=[1,3,5],PT_WC=[65,80,90];
// Two scores from buckets of games ({n,s}) differ by more than chance explains: 1 if a is clearly higher, -1 if clearly lower, else 0. About 1.5 standard errors and at least 6 points; a note or a colour that says better or worse has to pass this.
const ptGap=(a,b)=>{if(a.n<8||b.n<8)return 0;const d=(a.s/a.n-b.s/b.n)*100,se=50*Math.sqrt(1/a.n+1/b.n);return Math.abs(d)>=Math.max(6,1.5*se)?Math.sign(d):0};
// Needs no engine: sustained material lead and deficit, when queens left the board, and where each king went.
// A lead counts once it shows at two turns running of the side that has it, so a trade in progress does not count. Yours is read at your turns and theirs at their turns: the two are measured the same way and can be compared.
function ptGame(g){if(g.mt)return g.mt;const sg=g.me==='w'?1:-1,me=g.me==='w'?0:1,d=[],e=[];let qoff=-1;
 for(let i=0;i<g.fens.length;i++){const b=g.fens[i].split(' ')[0];if(qoff<0&&b.indexOf('Q')<0&&b.indexOf('q')<0)qoff=i;
  let w=0,k=0;for(const ch of b){const v=PT_MV[ch.toLowerCase()];if(v){if(ch<'a')w+=v;else k+=v}}(i%2===me?d:e).push(sg*(w-k))}
 let up=0,down=0;for(let j=0;j+1<d.length;j++)up=Math.max(up,Math.min(d[j],d[j+1]));for(let j=0;j+1<e.length;j++)down=Math.min(down,Math.max(e[j],e[j+1]));
 let mc='n',oc='n';for(let i=0;i<g.mv.length;i++){const s=g.mv[i].san;if(!s.startsWith('O-O'))continue;const side=s.startsWith('O-O-O')?'q':'k';if(i%2===me){if(mc==='n')mc=side}else if(oc==='n')oc=side}
 return g.mt={up,down,qoff,mc,oc}}
function ptData(){const all=G.filter(ofOk);if(!all.some(g=>g.speed===STF.sp)){const c={};for(const g of all)c[g.speed]=(c[g.speed]||0)+1;STF.sp=(Object.entries(c).sort((a,b)=>b[1]-a[1])[0]||[''])[0]}
 const sp=Object.entries(all.reduce((c,g)=>(c[g.speed]=(c[g.speed]||0)+1,c),{})).sort((a,b)=>b[1]-a[1]),newest=Math.max(0,...all.map(g=>g.ts));
 const GS=all.filter(g=>g.speed===STF.sp&&(STF.per==='all'||g.ts>=newest-+STF.per*864e5)).sort((a,b)=>a.ts-b.ts),AN=GS.filter(g=>g.ev);
 const b1=()=>({n:0,acc:0,bl:0,s:0}),B=n=>Array.from({length:n},b1);
 const D={sp,GS,AN,thrown:[],saved:[],adv:B(3),advO:B(3),clock:B(4),spent:B(5),sq:{},piece:{},turn:B(5),how:[0,0,0,0],luck:[0,0],pun:[0,0],after:{W:b1(),L:b1()},sit:B(5),castle:{k:b1(),q:b1(),n:b1(),opp:b1()},up:B(3),upO:B(3),queens:B(2),len:B(4),riv:new Map()};
 // every game counts here, analyzed or not
 let prev=null,num=0;for(const g of GS){const sc=g.res==='W'?1:g.res==='D'?.5:0,add=b=>{b.n++;b.s+=sc};num=prev&&g.ts-prev.ts<45*6e4?num+1:0;add(D.sit[Math.min(4,num)]);
  if(num&&prev&&prev.res!=='D'){add(D.after[prev.res]);g._pa=prev.res}else g._pa=null;prev=g;
  const m=ptGame(g),mvn=Math.ceil(g.mv.length/2);add(D.castle[m.mc]);if(m.mc!=='n'&&m.oc!=='n'&&m.mc!==m.oc)add(D.castle.opp);
  // at least a pawn, a piece, a rook ahead: your score when it was you, and your opponents' score when it was them
  PT_LV.forEach((v,k)=>{if(m.up>=v)add(D.up[k]);if(m.down<=-v){D.upO[k].n++;D.upO[k].s+=1-sc}});
  add(D.queens[m.qoff>=0&&m.qoff<=40?0:1]);add(D.len[mvn<=25?0:mvn<=40?1:mvn<=60?2:3]);
  let r=D.riv.get(g.oppName);if(!r)D.riv.set(g.oppName,r={name:g.oppName,n:0,W:0,D:0,L:0,ts:0,opp:0});r.n++;r[g.res]++;if(g.ts>=r.ts){r.ts=g.ts;r.opp=g.opp}}
 for(const g of AN){const{C}=stCls(g),me=g.me==='w'?0:1,sp2=spentTimes(g),sw=gSwing(g);let worst=null,accs=[];
  for(let i=me;i<C.length;i+=2){const c=C[i];if(!c)continue;accs.push(c.acc);const bad=c.k==='blunder'||c.k==='mistake',bl=c.k==='blunder'?1:0;
   if(!worst||c.wb-c.wa>worst.d)worst={d:c.wb-c.wa,i};
   const cl=g.clk[i],t=sp2[i];if(g.base>0&&cl!=null){const f=(cl+(t||0))/g.base,b=D.clock[f>.5?0:f>.25?1:f>.1?2:3];b.n++;b.acc+=c.acc;b.bl+=bl}
   if(t!=null){const b=D.spent[t<2?0:t<5?1:t<15?2:t<30?3:4];b.n++;b.acc+=c.acc;b.bl+=bl}
   const san=g.mv[i].san,pc=/^[KQRBN]/.test(san)?san[0]:san.startsWith('O-O')?'K':'P',p=(D.piece[pc]=D.piece[pc]||{n:0,bl:0});p.n++;if(bad)p.bl++;
   if(bad){const u=g.mv[i].uci||'',f=u[2],r=+u[3];if(f&&r){const k=f+(me?9-r:r);D.sq[k]=(D.sq[k]||0)+1}}
   // a blunder goes unpunished when the reply hands at least half of it straight back; counted both ways
   if(c.k==='blunder'&&C[i+1]){D.luck[1]++;if(C[i+1].drop>=c.drop/2)D.luck[0]++}const o=C[i-1];if(o&&o.k==='blunder'){D.pun[1]++;if(c.drop>=o.drop/2)D.pun[0]++}}
  const sc=g.res==='W'?1:g.res==='D'?.5:0;PT_WC.forEach((v,k)=>{if(sw.peak>=v){D.adv[k].n++;D.adv[k].s+=sc}if(100-sw.ol>=v){D.advO[k].n++;D.advO[k].s+=1-sc}});
  if(sw.peak>=85&&g.res!=='W')D.thrown.push({g,peak:sw.peak});if(sw.low<=15&&g.res!=='L')D.saved.push({g,low:sw.low});
  if(g.res==='L'&&worst&&worst.d>=10){const mvn=(worst.i>>1)+1;D.turn[mvn<=10?0:mvn<=20?1:mvn<=30?2:mvn<=40?3:4].n++}
  // how each loss happened: thrown from a won game, lost on time while still in it, one big mistake from a level game, or worn down
  if(g.res==='L'){let fe=null;for(let i=g.ev.length-1;i>=0&&!fe;i--)fe=g.ev[i];const fin=fe?wp(fe.c*(g.me==='w'?1:-1)):50;D.how[sw.peak>=85?0:stEnd(g)==='On time'&&fin>=35?1:worst&&worst.d>=30&&C[worst.i].wb>=40?2:3]++}
  if(g._pa&&accs.length){const x=D.after[g._pa];x.acc+=stAvg(accs);x.bl++}}
 return D}
function ptBoard(sq){const mx=Math.max(1,...Object.values(sq)),cs=30;let out='';
 for(let r=8;r>=1;r--)for(let f=0;f<8;f++){const k='abcdefgh'[f]+r,v=sq[k]||0,dark=(f+r)%2===1;out+=`<rect x="${f*cs}" y="${(8-r)*cs}" width="${cs}" height="${cs}" fill="${dark?'color-mix(in srgb,var(--ink) 16%,var(--card))':'color-mix(in srgb,var(--ink) 5%,var(--card))'}"/>`+(v?`<rect x="${f*cs+1}" y="${(8-r)*cs+1}" width="${cs-2}" height="${cs-2}" fill="var(--bad)" opacity="${(.15+.8*v/mx).toFixed(2)}"${stTip(`${k}: ${v} mistake${v>1?'s':''} landed here`)}/>${v>=mx*.5?`<text x="${f*cs+cs/2}" y="${(8-r)*cs+cs/2+4}" text-anchor="middle" font-size="11" font-weight="700" fill="#fff" pointer-events="none">${v}</text>`:''}`:'')}
 return`<svg viewBox="0 0 240 240" class="ptboard" role="img" aria-label="Board squares where your mistakes landed">${out}</svg>`}
function renderPatterns(){const el=$('#ptBody');if(!el)return;PTDIRTY=false;if(!G.length){el.innerHTML='<h2>Patterns</h2><div class="empty">Pull your games first, on Games &amp; filters.</div>';return}
 const D=ptData(),{GS,AN}=D,spName=s=>s[0].toUpperCase()+s.slice(1),sc=b=>b.n?b.s/b.n*100:0,gk=g=>esc(g.site+':'+g.id),pl=(n,w)=>`${fmt(n)} ${w}${n===1?'':'s'}`;
 const head=`<div class="phead"><div><h2>Patterns</h2><p class="mut" style="margin:0;max-width:72ch">What your games have in common: where points slip away, how the clock and your mood change your play, and which squares and pieces your mistakes involve. The more games you analyze, the firmer these get.</p></div></div>${ofBanner()}<div class="anslot">${anLiveHtml()}</div>
 <div class="stfil"><div class="seg2" role="group" aria-label="Time control">${D.sp.map(([s,c])=>`<button type="button" data-stsp="${s}" class="${s===STF.sp?'on':''}">${spName(s)} <span class="mut">${fmt(c)}</span></button>`).join('')}</div><div class="seg2" role="group" aria-label="Period">${ST_PER.map(([k,l])=>`<button type="button" data-stper="${k}" class="${k===STF.per?'on':''}">${l}</button>`).join('')}</div></div>`;
 if(!GS.length){el.innerHTML=head+'<div class="empty">No games match. Try a longer period.</div>';return}
 const card=(t,body,sub)=>`<div class="card stk"><div class="hrow"><h3>${t}</h3>${sub?`<span class="mut">${sub}</span>`:''}</div>${body}</div>`;
 const A=needAn(),has=AN.length>0,few='<p class="mut">Not enough games yet.</p>';
 const thin=has&&AN.length<60?`<p class="stnote" style="margin:0 0 14px;border:0;padding:0">Based on ${pl(AN.length,'analyzed game')} so far. A note that says something helps or hurts appears only when the gap is bigger than chance would explain, so expect more of them as your library grows.</p>`:'';
 const row=(l,b)=>b.n?`<div class="stop"><div class="hrow"><b>${l}</b><span><span class="mut">${pl(b.n,'game')}</span> <b class="${sc(b)>=50?'g':'r'}">${pct(sc(b))}</b></span></div>${stSplit([{l:'Your score',v:sc(b),c:ST_W},{l:'Points dropped',v:100-sc(b),c:ST_D}])}</div>`:'';
 const bars=(bs,ls,o)=>stBars(bs.map((b,i)=>({l:ls[i],v:sc(b),c:sc(b)>=50?ST_W:ST_L,t:`${ls[i]}: scored ${pct(sc(b))} over ${pl(b.n,'game')}`})).filter((_,i)=>bs[i].n),{hi:100,all:true,w:420,h:180,f:v=>Math.round(v),...o});
 // 1 points
 let points=A;if(has){const tl=D.thrown.filter(x=>x.g.res==='L').length,td=D.thrown.length-tl,lost=tl+td*.5,tot=AN.reduce((a,g)=>a+(g.res==='W'?1:g.res==='D'?.5:0),0),now=tot/AN.length*100,could=(tot+lost)/AN.length*100;
  const grow=x=>`<div class="ptg"><button type="button" class="ptgo" data-stg="${gk(x.g)}"><i class="rbar ${x.g.res}"></i><span><b>${esc(x.g.oppName)}</b> <span class="mut">${x.g.opp||''}, ${esc(x.g.date)}</span></span><span class="mut">${Math.round(x.peak)}% win chance at best</span></button><button type="button" class="btn sm" data-play="${gk(x.g)}">Play it out</button></div>`;
  points=`<div class="strow"><div class="stbig"><b>${D.thrown.length}</b><span>${D.thrown.length===1?'game':'games'} you were winning and did not win (${tl} lost, ${td} drawn)</span></div><div class="stbig"><b>${D.saved.length}</b><span>${D.saved.length===1?'game':'games'} you were losing and saved</span></div><div class="stbig"><b>${D.luck[1]?pct(D.luck[0]/D.luck[1]*100):'n/a'}</b><span>of your blunders went unpunished (${D.luck[0]} of ${D.luck[1]})${D.pun[1]?`. You let ${pct(D.pun[0]/D.pun[1]*100)} of theirs go (${D.pun[0]} of ${D.pun[1]})`:''}</span></div></div>
  ${lost?`<p class="stnote">Converting those would lift your score in these games from ${pct(now)} to ${pct(could)}.</p>`:''}
  ${D.thrown.length?`<div class="hrow" style="margin-top:14px"><p class="stsub" style="margin:0">The most recent ones. Play one out from the move where it slipped.</p><button type="button" class="lnk" data-kind="thrown">See all ${D.thrown.length} in Game breakdown</button></div><div class="ptgs">${D.thrown.slice(-5).reverse().map(grow).join('')}</div>`:''}
  ${D.saved.length?`<p class="stcap"><button type="button" class="lnk" data-kind="saved">See the ${pl(D.saved.length,'game')} you saved</button></p>`:''}`}
 // 2 you against your opponents: closing out a won game, and holding on to extra material. Opponents are paired to your rating, so their numbers in the same spot are the yardstick.
 const vs=(l,sub,me,op)=>{if(!me.n&&!op.n)return'';const gp=ptGap(me,op),bar=(who,b,c)=>`<div class="ptvr"><span>${who}</span><i>${b.n?`<b${c?` class="${c}"`:''} style="width:${sc(b).toFixed(1)}%"></b>`:''}</i><span>${b.n?`<b>${pct(sc(b))}</b> <span class="mut">${pl(b.n,'game')}</span>`:'<span class="mut">no games yet</span>'}</span></div>`;
  return`<div class="ptvs"><div><b>${l}</b>${sub?` <span class="mut">${sub}</span>`:''}</div>${bar('You',me,gp>0?'g':gp<0?'r':'')}${bar('Opponents',op,'o')}</div>`};
 const vsPick=(me,op)=>[1,2,0].find(k=>me[k].n>=8&&op[k].n>=8),vsAny=(me,op)=>me.some(b=>b.n)||op.some(b=>b.n);
 const wcL=['A clear edge','A winning position','Completely winning'],wcS=['65% win chance or better','80% or better','90% or better'],wcP=['a clear edge','a winning position','a completely winning position'],wk=vsPick(D.adv,D.advO);
 const close=vsAny(D.adv,D.advO)?PT_WC.map((v,k)=>vs(wcL[k],wcS[k],D.adv[k],D.advO[k])).join('')+(wk!=null?`<p class="stnote">${(gp=>{const a=pct(sc(D.adv[wk])),b=pct(sc(D.advO[wk]));return gp<0?`From ${wcP[wk]} you score ${a}. Your opponents score ${b} from the same spot against you, so closing games out is costing you points.`:gp>0?`From ${wcP[wk]} you score ${a}, better than the ${b} your opponents manage against you.`:`From ${wcP[wk]} you score ${a} and your opponents ${b}: about level.`})(ptGap(D.adv[wk],D.advO[wk]))}</p>`:'')+'<p class="stcap">Your score once you reached each level, beside your opponents\' score once they reached it against you.</p>':few;
 const tpL=['Moves 1 to 10','11 to 20','21 to 30','31 to 40','After 40'],tpP=['in the first 10 moves','between moves 11 and 20','between moves 21 and 30','between moves 31 and 40','after move 40'],tpN=D.turn.reduce((a,b)=>a+b.n,0),tpW=D.turn.reduce((a,b,i)=>b.n>D.turn[a].n?i:a,0);
 const upL=['A pawn or more up','A piece or more up','A rook or more up'],uk=vsPick(D.up,D.upO);
 const mat=vsAny(D.up,D.upO)?PT_LV.map((v,k)=>vs(upL[k],'',D.up[k],D.upO[k])).join('')+(uk!=null?`<p class="stnote">${(gp=>{const a=pct(sc(D.up[uk])),b=pct(sc(D.upO[uk]));return(gp<0?`${upL[uk]}, you score ${a} and your opponents ${b}. When you are this far ahead, trade pieces, keep your king safe and skip the fancy line.`:gp>0?`${upL[uk]}, you score ${a}, better than your opponents' ${b}.`:`${upL[uk]}, you score ${a} and your opponents ${b}: about level.`)+` The other way round, you still take ${pct(100-sc(D.upO[uk]))} of the points when you are the one behind.`})(ptGap(D.up[uk],D.upO[uk]))}</p>`:'')+'<p class="stcap">A lead counts once it has lasted two moves, so a trade in progress does not. Every game, analyzed or not.</p>':few;
 // 3 how losses happen
 const howL=['Thrown from a winning position','Lost on time in a playable position','One big mistake in a level game','Worn down by smaller mistakes'],howN=D.how.reduce((a,b)=>a+b,0),howW=D.how.indexOf(Math.max(...D.how)),howP=D.how.map((v,i)=>({l:howL[i],v,c:`color-mix(in srgb,var(--ink) ${[100,60,34,16][i]}%,var(--card))`})),
  howT=['Most often you lose a game you were winning. Pick one from the list at the top and play it out until closing is routine.','Most often it is the clock that beats you, in a position you could still play. Moving faster early leaves time for the end.','Most often a single move decides it. The blunder-check drill on <a href="#home">Home</a> trains a last look before you move.','Most often no single move loses it: small mistakes add up. <a href="#phases">Middlegame</a> and <a href="#openings">My openings</a> show where they start.'];
 // 4 clock
 const cl=['Over half left','25 to 50%','10 to 25%','Under 10%'],clB=D.clock.map((b,i)=>({l:cl[i],v:b.n?b.acc/b.n:0,t:b.n?`${cl[i]}: ${(b.acc/b.n).toFixed(1)}% accuracy, ${(b.bl/b.n*100).toFixed(1)} blunders per 100 moves (${fmt(b.n)} moves)`:cl[i]})).filter((_,i)=>D.clock[i].n>=5);
 const lowC=D.clock[3],hiC=D.clock[0],r3=lowC.n?lowC.bl/lowC.n*100:0,r0=hiC.n?hiC.bl/hiC.n*100:0,clNote=lowC.n>=40&&hiC.n>=40?`<p class="stnote">${r3>r0*1.25+.5?`With under 10% of your time left you blunder ${r3.toFixed(1)} times per 100 moves, against ${r0.toFixed(1)} with plenty of time.`:`Low time is not what hurts you: ${r3.toFixed(1)} blunders per 100 moves with under 10% left, against ${r0.toFixed(1)} with plenty of time.`}</p>`:'';
 const spL=['Under 2s','2 to 5s','5 to 15s','15 to 30s','Over 30s'],spP=['in under 2 seconds','in 2 to 5 seconds','in 5 to 15 seconds','in 15 to 30 seconds','after more than 30 seconds of thought'],spOk=D.spent.map((b,i)=>i).filter(i=>D.spent[i].n>=5),spB=spOk.map(i=>{const b=D.spent[i];return{l:spL[i],v:b.bl/b.n*100,c:'var(--bad)',t:`${spL[i]}: ${(b.bl/b.n*100).toFixed(1)} blunders per 100 moves (${fmt(b.n)} moves)`}}),spW=spOk.slice().sort((a,b)=>D.spent[b].bl/D.spent[b].n-D.spent[a].bl/D.spent[a].n)[0];
 // 5 mood
 const aL=D.after.L,aW=D.after.W,moodOk=aL.n>=5&&aW.n>=5,mg=ptGap(aL,aW),mood=moodOk?`<div class="strow"><div class="stbig"><b class="${mg<0?'r':''}">${pct(sc(aL))}</b><span>your score in the game right after a loss (${pl(aL.n,'game')})${aL.bl?`, ${(aL.acc/aL.bl).toFixed(1)}% accuracy`:''}</span></div><div class="stbig"><b>${pct(sc(aW))}</b><span>your score in the game right after a win (${pl(aW.n,'game')})${aW.bl?`, ${(aW.acc/aW.bl).toFixed(1)}% accuracy`:''}</span></div></div>${mg<0?'<p class="stnote">You play clearly worse straight after a loss. A short break before the next game is worth rating points.</p>':mg>0?'<p class="stnote">You bounce back well: your results after a loss are better than after a win.</p>':'<p class="stnote">No clear difference so far between your games after a loss and after a win.</p>'}`:'<p class="mut">Needs at least five games played straight after a loss and five straight after a win.</p>';
 const sitL=['1st','2nd','3rd','4th','5th or later'],sitP=['first','second','third','fourth','fifth and later'],sitOk=D.sit.map((b,i)=>i).filter(i=>D.sit[i].n>=5),sitLast=sitOk[sitOk.length-1],sitG=sitOk.length>1?ptGap(D.sit[sitLast],D.sit[sitOk[0]]):0;
 // 6 board and pieces
 const pcN={P:'Pawn',N:'Knight',B:'Bishop',R:'Rook',Q:'Queen',K:'King'},pcB=Object.entries(D.piece).filter(([,p])=>p.n>=8).map(([k,p])=>({l:pcN[k],v:p.bl/p.n*100,c:'var(--bad)',t:`${pcN[k]} moves: ${(p.bl/p.n*100).toFixed(1)} mistakes per 100 (${p.bl} of ${fmt(p.n)})`})).sort((a,b)=>b.v-a.v);
 const topSq=Object.entries(D.sq).sort((a,b)=>b[1]-a[1]).slice(0,3).map(s=>s[0]);
 // 7 shape, 8 rivals
 const shape=`<div class="st13"><div><p class="stsub">Your king</p>${row('Castled kingside',D.castle.k)}${row('Castled queenside',D.castle.q)}${row('Did not castle',D.castle.n)}${row('Kings on opposite wings',D.castle.opp)}</div><div><p class="stsub">Queens</p>${row('Traded by move 20',D.queens[0])}${row('On the board longer',D.queens[1])}</div><div><p class="stsub">Game length</p>${row('25 moves or fewer',D.len[0])}${row('26 to 40 moves',D.len[1])}${row('41 to 60 moves',D.len[2])}${row('Over 60 moves',D.len[3])}</div></div>`;
 const riv=[...D.riv.values()].filter(r=>r.n>=2).sort((a,b)=>b.n-a.n||b.ts-a.ts).slice(0,6);
 el.innerHTML=head+thin+`
 ${card('Points you gave away, and points you stole',points,has?pl(AN.length,'analyzed game'):'')}
 <div class="st11b">${card('Closing out an advantage',has?close:A,'you against your opponents')}
 ${card('With extra material',mat,'you against your opponents')}</div>
 <div class="st11b">${card('Where your losses turn',has?(tpN?stBars(D.turn.map((b,i)=>({l:tpL[i],v:b.n,t:`${tpL[i]}: ${b.n} ${b.n===1?'loss':'losses'} turned here`})),{all:true,w:420,h:180,label:'Move number of the decisive mistake in lost games'})+`<p class="stnote">The decisive mistake in your losses comes most often ${tpP[tpW]}.</p>`:'<p class="mut">No analyzed losses with a clear turning point yet.</p>'):A)}
 ${card('How your losses happen',has?(howN?`<div class="stdn">${stDonut(howP,fmt(howN),howN===1?'loss':'losses')}${stLegend(howP)}</div>`+(howN>=8?`<p class="stnote">${howT[howW]}</p>`:''):'<p class="mut">No analyzed losses yet.</p>'):A,'analyzed losses')}</div>
 <div class="st11b">${card('Accuracy as your clock runs down',has?(clB.length>1?stBars(clB,{hi:100,all:true,w:420,h:180,f:v=>Math.round(v)})+clNote:'<p class="mut">These games have no clock data.</p>'):A,'share of your starting time left')}
 ${card('Blunders by time spent on the move',has?(spB.length>1?stBars(spB,{all:true,w:420,h:180,f:v=>v.toFixed(0)})+`<p class="stnote">You blunder most on moves you play ${spP[spW]}.${spW===0?' A second look before the instant ones would catch some of them.':spW>=3?' Long thinks come in the hardest positions, so part of this is expected.':''}</p>`:'<p class="mut">These games have no clock data.</p>'):A,'per 100 moves')}</div>
 <div class="st11b">${card('After a loss',mood,'games played within 45 minutes of the last one')}
 ${card('As a sitting goes on',sitOk.length>1?bars(sitOk.map(i=>D.sit[i]),sitOk.map(i=>sitL[i]))+(sitG<0?`<p class="stnote">Your results fade as a sitting goes on: ${pct(sc(D.sit[sitOk[0]]))} in the ${sitP[sitOk[0]]} game, ${pct(sc(D.sit[sitLast]))} in the ${sitP[sitLast]}. Stopping sooner would save points.</p>`:sitG>0?'<p class="stnote">You warm up: later games in a sitting go better than the first.</p>':''):'<p class="mut">Not enough back-to-back games yet.</p>','your score by game number')}</div>
 ${has?`<div class="st12">${card('Where your mistakes land',ptBoard(D.sq)+`<p class="stcap">Squares your mistaken moves went to, with your side at the bottom${topSq.length?`. Most often: ${topSq.join(', ')}`:''}.</p>`)}
 ${card('Which piece you go wrong with',pcB.length?stBars(pcB,{all:true,w:420,h:200,f:v=>v.toFixed(0)})+`<p class="stnote">Your ${pcB[0].l.toLowerCase()} moves go wrong most often. Before moving it, check what it stops defending.</p>`:few,'mistakes per 100 moves of that piece')}</div>`:''}
 ${card('The shape of your games',shape,'your score, all games')}
 ${riv.length?card('Opponents you keep meeting',`<div class="st11">${riv.map(r=>`<div class="stop"><div class="hrow"><b>${esc(r.name)} <span class="mut">${r.opp||''}</span></b><span><span class="mut">${r.W} won, ${r.D} drawn, ${r.L} lost</span></span></div>${stSplit([{l:'Won',v:r.W,c:ST_W},{l:'Drawn',v:r.D,c:ST_D},{l:'Lost',v:r.L,c:ST_L}])}</div>`).join('')}</div>`,'your record against repeat opponents'):''}
 ${libHtml()}`}
(()=>{const b=$('#ptBody');if(!b)return;const tip=$('#stTip');
 b.addEventListener('pointermove',e=>{const t=e.target.closest&&e.target.closest('[data-tip]');if(!t||!tip){if(tip)tip.hidden=true;return}tip.textContent=t.dataset.tip;tip.hidden=false;const w=tip.offsetWidth;tip.style.left=Math.max(6,Math.min(innerWidth-w-6,e.clientX-w/2))+'px';tip.style.top=Math.max(6,e.clientY-tip.offsetHeight-14)+'px'});
 b.addEventListener('pointerleave',()=>{if(tip)tip.hidden=true});
 b.addEventListener('click',e=>{const s=e.target.closest('[data-stsp]'),p=e.target.closest('[data-stper]'),g=e.target.closest('[data-stg]'),pl=e.target.closest('[data-play]'),k=e.target.closest('[data-kind]');
  if(s){STF.sp=s.dataset.stsp;LS.set('stf',STF);STDIRTY=true;renderPatterns()}else if(p){STF.per=p.dataset.stper;LS.set('stf',STF);STDIRTY=true;renderPatterns()}
  else if(pl){const x=G.find(y=>y.site+':'+y.id===pl.dataset.play);if(x)startPlayout(x)}else if(k)showGamesKind(k.dataset.kind);else if(g)openGame(g.dataset.stg)})})();
addEventListener('hashchange',()=>{if(location.hash==='#patterns'&&PTDIRTY)setTimeout(renderPatterns,0)});
