/* ---------- skill profile, opponents, patterns ---------- */
const TACT=new Set(['Hung a piece','Missed a tactic','Missed their threat','Walked into mate','Missed a mate','Miscalculated a trade']);
let POSIDX=new Map();for(const g of G)for(let j=g.me==='w'?0:1;j<Math.min(g.mv.length,50);j+=2){const k=keyOf(g.fens[j]);let o=POSIDX.get(k);if(!o)POSIDX.set(k,o=[]);o.push({g,i:j})}
 OPPIDX=new Map();
function extras(){const A=R.A,sk=[],cl=x=>Math.max(0,Math.min(100,x)),ph=R.ph;
 if(A.length){let ex=0,exn=0;for(const o of R.op){ex+=o.exit;exn+=o.exitN}const xa=exn?ex/exn:50;
  if(ph.open.n){const oa=ph.open.acc/ph.open.n;sk.push({k:'Openings',v:cl(.5*oa+.5*xa*1.4),d:`${oa.toFixed(0)}% accuracy in moves 1–12, ${pct(xa)} average winning chance at move 12`,tr:'ph:open'})}
  const tc=Object.entries(R.mot).filter(([m])=>TACT.has(m)).reduce((s,x)=>s+x[1],0),tr=tc/Math.max(1,R.moves)*100;
  sk.push({k:'Tactics',v:cl(100-tr*6),d:`${tr.toFixed(1)} tactical errors per 100 moves: hung pieces, missed shots, missed threats`,tr:'all'});
  if(ph.end.n>=10)sk.push({k:'Endgames',v:cl(ph.end.acc/ph.end.n),d:`${(ph.end.acc/ph.end.n).toFixed(0)}% accuracy over ${fmt(ph.end.n)} endgame moves`,tr:'ph:end'});
  let cw=0,cn=0,rs=0,rn=0;for(const g of A){const sg=g.me==='w'?1:-1;const w=g.ev.map(e=>wp(e.c*sg));if(Math.max(...w)>=85){cn++;if(g.res==='W')cw++}if(Math.min(...w)<=15){rn++;if(g.res!=='L')rs++}}
  if(cn>=3)sk.push({k:'Conversion',v:cl(cw/cn*100),d:`Won ${cw} of ${cn} games where you were clearly winning at some point`,tr:'ph:end'});
  if(rn>=3)sk.push({k:'Resourcefulness',v:cl(rs/rn*200),d:`Saved ${rs} of ${rn} games where you were clearly losing`,tr:'ph:mid'});
  const{low,ok}=R.time;if(low.n>=10){const a=low.e/low.n*100,b=ok.e/Math.max(1,ok.n)*100,sh=low.n/(low.n+ok.n)*100;sk.push({k:'Time management',v:cl(100-Math.max(0,a-b)*2-sh),d:`${pct(sh)} of your moves made in time trouble; you err on ${a.toFixed(0)}% of those vs ${b.toFixed(0)}% otherwise`,tr:'low'})}}
 R.skills=sk.sort((a,b)=>a.v-b.v);
 const bk=[['Much weaker (200+ below)',-1e9,-200],['Weaker (50–200 below)',-200,-50],['About even (±50)',-50,50],['Stronger (50–200 above)',50,200],['Much stronger (200+ above)',200,1e9]];
 R.oppB=bk.map(([l,a,b])=>{const o={l,n:0,W:0,D:0,L:0};for(const g of G)if(g.my&&g.opp&&g.opp-g.my>=a&&g.opp-g.my<b){o.n++;o[g.res]++}return o}).filter(o=>o.n);
 const gs=G.filter(g=>g.ts).sort((a,b)=>a.ts-b.ts),af={W:{n:0,s:0},L:{n:0,s:0}},sess={early:{n:0,s:0},late:{n:0,s:0}},tod={};let gi=0;
 gs.forEach((g,j)=>{const p=gs[j-1],pts=g.res==='W'?1:g.res==='D'?.5:0;if(p&&g.ts-p.ts<7200e3){if(p.res!=='D'){af[p.res].n++;af[p.res].s+=pts}gi++}else gi=1;const b=gi<=3?sess.early:sess.late;b.n++;b.s+=pts;
  const h=new Date(g.ts).getHours(),k=h<6?'Late night (0–6)':h<12?'Morning (6–12)':h<18?'Afternoon (12–18)':'Evening (18–24)';(tod[k]=tod[k]||{n:0,s:0});tod[k].n++;tod[k].s+=pts});
 R.tilt={af,sess,tod};
 POSIDX=new Map();for(const g of G)for(let j=g.me==='w'?0:1;j<Math.min(g.mv.length,50);j+=2){const k=keyOf(g.fens[j]);let o=POSIDX.get(k);if(!o)POSIDX.set(k,o=[]);o.push({g,i:j})}
 OPPIDX=new Map();for(const g of G)for(let j=g.me==='w'?1:0;j<Math.min(g.mv.length,40);j+=2){const k=keyOf(g.fens[j]);let o=OPPIDX.get(k);if(!o)OPPIDX.set(k,o={});(o[g.mv[j].san]=o[g.mv[j].san]||[]).push(g.opp||0)}}
const SKV={Openings:'principles',Tactics:'tactics',Endgames:'rook-end',Conversion:'convert',Resourcefulness:'defense','Time management':'time'};
function skillsHtml(){if(!R.skills.length)return'';const ring=v=>{const c=2*Math.PI*30,col=v<55?'var(--bad)':v<70?'var(--mis)':'var(--good)';return`<svg viewBox="0 0 72 72" class="ring" aria-hidden="true"><circle cx="36" cy="36" r="30" fill="none" stroke="var(--line)" stroke-width="7"/><circle cx="36" cy="36" r="30" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(v/100*c).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 36 36)"/><text x="36" y="42" text-anchor="middle" font-size="19" font-weight="800" font-family="Archivo,Arial,sans-serif" fill="var(--ink)">${Math.round(v)}</text></svg>`};
 return`<h3 style="margin:28px 0 4px">Skill profile</h3><p class="note" style="margin:0 0 12px">Six skills scored 0–100 from your analyzed games, weakest first.</p><div class="skg">${R.skills.map(s=>`<div class="skc">${ring(s.v)}<div class="skt"><b>${s.k}</b><span>${esc(s.d)}</span><div class="btns" style="margin-top:6px"><button class="btn sm" data-train="${esc(s.tr)}">Train</button>${SKV[s.k]?`<button class="btn sm" data-vid="${SKV[s.k]}">Lesson</button>`:''}</div></div></div>`).join('')}</div>`}
function patternsHtml(){const t=R.tilt,sc=o=>o.n?pct(o.s/o.n*100):'–';
 const todR=Object.entries(t.tod).filter(([,o])=>o.n>=5).map(([k,o])=>`<div class="row"><span>${k}</span><div class="tr"><i style="width:${o.s/o.n*100}%;background:var(--acc)"></i></div><span class="v">${sc(o)}, ${o.n}</span></div>`).join('');
 return`<div class="two" style="margin-top:24px"><div class="card"><h3>Results by opponent strength</h3><div class="rows" style="margin-top:12px">${R.oppB.map(o=>`<div class="row"><span>${esc(o.l)}</span>${wdl(o)}<span class="v">${pct(score(o))} <span class="mut">(${o.n})</span></span></div>`).join('')}</div><p class="note">Score and number of games, from all ${fmt(G.length)} downloaded games.</p></div>
 <div class="card"><h3>Tilt and session patterns</h3><p style="margin:6px 0">Right after a loss you score <b>${sc(t.af.L)}</b> (${t.af.L.n} games); right after a win, <b>${sc(t.af.W)}</b>.</p><p style="margin:6px 0">Games 1–3 of a sitting: <b>${sc(t.sess.early)}</b>. Game 4 onward: <b>${sc(t.sess.late)}</b>.</p>${todR?`<div class="rows" style="margin-top:12px">${todR}</div><p class="note">Hours in your computer's time zone.</p>`:''}</div></div>`}

