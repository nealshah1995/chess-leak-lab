
/* ---------- Stats: one page of charts for a time control and period. All charts are hand-built inline SVG in the site's own colours. ---------- */
const STF=Object.assign({sp:'',per:'all'},LS.get('stf',{}));let STDIRTY=true;
const ST_PER=[['30','30 days'],['90','90 days'],['365','12 months'],['all','All games']];
const ST_W='var(--good)',ST_L='var(--bad)',ST_D='color-mix(in srgb,var(--mut) 55%,var(--card))',ST_INK='var(--ink)';
const stAvg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
const stTip=t=>` data-tip="${esc(t)}"`;
const stDay=ts=>new Date(ts).toLocaleDateString(undefined,{month:'short',day:'numeric'});
// Move classes for one analyzed game, cached on the game (classify is the slow part).
function stCls(g){const sig=S.sens+(g.rv?'r':'e');if(g.cq&&g.cq.sig===sig)return g.cq;const C=classify(g),ph=C.map((c,i)=>c?phaseOf(g.fens[i],i):null);return g.cq={sig,C,ph}}
function stEnd(g){const t=(g.term||'').toLowerCase();
 if(g.end==='mate'||/checkmate/.test(t))return'Checkmate';
 if(g.res==='D'){const c=new Chess(g.fens[g.fens.length-1]);if(/stalemate/.test(t)||c.in_stalemate())return'Stalemate';if(/insufficient/.test(t)||c.insufficient_material())return'Insufficient material';if(/repetition/.test(t)||c.in_threefold_repetition())return'Repetition';if(/agree/.test(t))return'Agreement';if(/time/.test(t))return'Time vs insufficient material';return'Agreement or repetition'}
 if(/time/.test(t))return'On time';if(/abandon/.test(t))return'Abandoned';if(/resign/.test(t))return'Resignation';
 if(!t&&g.base>0){const li=g.mv.length-1,lp=(g.res==='W')===(g.me==='w')?1:0;let i=li;if(i%2!==lp)i--;const c=g.clk[i];if(c!=null&&c<=Math.max(2,g.base*.01))return'On time'}
 return t?'Resignation':'Resignation or time'}

/* chart builders */
function stLine(pts,o={}){if(pts.length<2)return'<p class="mut">Not enough games yet.</p>';const w=o.w||720,h=o.h||220,pl=8,pr=46,pt=18,pb=24;
 let lo=Math.min(...pts.map(p=>p.v)),hi=Math.max(...pts.map(p=>p.v));if(o.lo!=null)lo=o.lo;if(o.hi!=null)hi=o.hi;const pad=(hi-lo)*.12||10;if(o.lo==null)lo-=pad;if(o.hi==null)hi+=pad;
 const x0=pts[0].x,x1=pts[pts.length-1].x,X=x=>pl+(x1===x0?.5:(x-x0)/(x1-x0))*(w-pl-pr),Y=v=>pt+(1-(v-lo)/(hi-lo))*(h-pt-pb);
 const step=(()=>{const r=(hi-lo)/4,m=10**Math.floor(Math.log10(r||1));return[1,2,2.5,5,10].map(k=>k*m).find(k=>k>=r)||r})();let grid='';
 for(let v=Math.ceil(lo/step)*step;v<=hi;v+=step)grid+=`<line x1="${pl}" x2="${w-pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${w-pr+6}" y="${Y(v)+4}" font-size="11" fill="var(--mut)">${o.f?o.f(v):Math.round(v)}</text>`;
 const d=pts.map((p,i)=>(i?'L':'M')+X(p.x).toFixed(1)+' '+Y(p.v).toFixed(1)).join('');
 const area=o.area===false?'':`<path d="${d}L${X(x1).toFixed(1)} ${h-pb}L${X(x0).toFixed(1)} ${h-pb}Z" fill="${ST_INK}" opacity=".07"/>`;
 let extra='';if(o.avg){const k=o.avg,a=pts.map((p,i)=>({x:p.x,v:stAvg(pts.slice(Math.max(0,i-k+1),i+1).map(q=>q.v))}));extra+=`<path d="${a.map((p,i)=>(i?'L':'M')+X(p.x).toFixed(1)+' '+Y(p.v).toFixed(1)).join('')}" fill="none" stroke="${ST_INK}" stroke-width="2.5" stroke-linejoin="round"/>`}
 const pk=o.peak?pts.reduce((a,p)=>p.v>a.v?p:a,pts[0]):null,last=pts[pts.length-1];
 const bw=(w-pl-pr)/pts.length,hit=pts.map(p=>`<rect x="${(X(p.x)-bw/2).toFixed(1)}" y="${pt}" width="${Math.max(2,bw).toFixed(1)}" height="${h-pt-pb}" fill="transparent"${stTip(p.t)}/>`).join('');
 const dots=o.dots?pts.map(p=>`<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="2.6" fill="${p.c||'var(--mut)'}"/>`).join(''):'';
 return`<svg viewBox="0 0 ${w} ${h}" class="stsvg" role="img" aria-label="${esc(o.label||'Chart')}">${grid}${area}${o.avg?'':`<path d="${d}" fill="none" stroke="${ST_INK}" stroke-width="2.2" stroke-linejoin="round"/>`}${dots}${extra}
 ${pk&&pk!==last?`<circle cx="${X(pk.x)}" cy="${Y(pk.v)}" r="4" fill="var(--card)" stroke="${ST_INK}" stroke-width="2"/><text x="${Math.min(w-pr-30,Math.max(pl+30,X(pk.x)))}" y="${Y(pk.v)-9}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${ST_INK}">${o.f?o.f(pk.v):Math.round(pk.v)}</text>`:''}
 ${o.avg?'':`<circle cx="${X(last.x)}" cy="${Y(last.v)}" r="4.5" fill="${ST_INK}"/>`}
 <text x="${pl}" y="${h-6}" font-size="11" fill="var(--mut)">${esc(o.xl?o.xl(pts[0]):'')}</text><text x="${w-pr}" y="${h-6}" text-anchor="end" font-size="11" fill="var(--mut)">${esc(o.xl?o.xl(last):'')}</text>${hit}</svg>`}
function stDonut(parts,big,small){const tot=parts.reduce((a,p)=>a+p.v,0)||1,r=42,C=2*Math.PI*r;let off=0;
 const seg=parts.filter(p=>p.v>0).map(p=>{const len=p.v/tot*C,s=`<circle cx="60" cy="60" r="${r}" fill="none" stroke="${p.c}" stroke-width="17" stroke-dasharray="${Math.max(0,len-1.2).toFixed(2)} ${(C-len+1.2).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 60 60)"${stTip(`${p.l}: ${fmt(p.v)} (${pct(p.v/tot*100)})`)}/>`;off+=len;return s}).join('');
 return`<svg viewBox="0 0 120 120" class="stdonut" role="img" aria-label="${esc(parts.map(p=>p.l+' '+p.v).join(', '))}">${seg}<text x="60" y="${small?59:65}" text-anchor="middle" font-size="21" font-weight="760" fill="${ST_INK}">${esc(big)}</text>${small?`<text x="60" y="74" text-anchor="middle" font-size="9.5" fill="var(--mut)">${esc(small)}</text>`:''}</svg>`}
const stLegend=parts=>`<ul class="stleg">${parts.map(p=>`<li><i style="background:${p.c}"></i>${esc(p.l)} <b>${p.t!=null?p.t:fmt(p.v)}</b></li>`).join('')}</ul>`;
// bars: [{l,v,t,c}] or stacked [{l,s:[{v,c}],t}]
function stBars(rows,o={}){if(!rows.length)return'<p class="mut">No data yet.</p>';const w=o.w||360,h=o.h||190,pl=30,pb=22,pt=8,tot=r=>r.s?r.s.reduce((a,x)=>a+x.v,0):r.v;
 const hi=o.hi||Math.max(...rows.map(tot),1e-9),bw=(w-pl-4)/rows.length,gap=Math.min(6,bw*.22),Y=v=>pt+(1-v/hi)*(h-pt-pb);
 let grid='';for(let k=0;k<=4;k++){const v=hi*k/4;grid+=`<line x1="${pl}" x2="${w-4}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${pl-5}" y="${Y(v)+4}" text-anchor="end" font-size="10.5" fill="var(--mut)">${o.f?o.f(v):Math.round(v)}</text>`}
 const every=Math.ceil(rows.length/(o.ticks||8));
 const bars=rows.map((r,i)=>{const bwid=Math.min(o.max||56,Math.max(1,bw-gap)),x=pl+i*bw+(bw-bwid)/2;let y=h-pb,b='';
  for(const s of(r.s||[{v:r.v,c:r.c||ST_INK}])){const hh=s.v/hi*(h-pt-pb);y-=hh;if(hh>0)b+=`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bwid.toFixed(1)}" height="${hh.toFixed(1)}" fill="${s.c}"${r.s?'':` rx="${Math.min(3,bwid/3)}"`}/>`}
  return b+`<rect x="${(pl+i*bw).toFixed(1)}" y="${pt}" width="${bw.toFixed(1)}" height="${h-pt-pb}" fill="transparent"${stTip(r.t||r.l)}/>`+(i%every===0||o.all?`<text x="${(x+bwid/2).toFixed(1)}" y="${h-7}" text-anchor="middle" font-size="10.5" fill="var(--mut)">${esc(r.l)}</text>`:'')}).join('');
 return`<svg viewBox="0 0 ${w} ${h}" class="stsvg" role="img" aria-label="${esc(o.label||'Bar chart')}">${grid}${bars}</svg>`}
function stRadar(ax,a,b){const n=ax.length,cx=150,cy=128,R0=88,P=(i,v)=>{const t=-Math.PI/2+i*2*Math.PI/n,r=R0*Math.max(.04,Math.min(1,v));return[cx+r*Math.cos(t),cy+r*Math.sin(t)]},poly=vs=>vs.map((v,i)=>P(i,v).map(z=>z.toFixed(1)).join(',')).join(' ');
 const rings=[.25,.5,.75,1].map(k=>`<polygon points="${poly(ax.map(()=>k))}" fill="none" stroke="var(--line)"/>`).join('')+ax.map((_,i)=>`<line x1="${cx}" y1="${cy}" x2="${P(i,1)[0]}" y2="${P(i,1)[1]}" stroke="var(--line)"/>`).join('');
 const labs=ax.map((l,i)=>{const[x,y]=P(i,1.2);return`<text x="${x.toFixed(1)}" y="${(y+4).toFixed(1)}" text-anchor="${Math.abs(x-cx)<8?'middle':x<cx?'end':'start'}" font-size="11.5" font-weight="600" fill="var(--mut)">${esc(l.l)}</text>`}).join('');
 const pts=(vs,col,who)=>vs.map((v,i)=>{const[x,y]=P(i,v);return`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="${col}"${stTip(`${who}, ${ax[i].l.toLowerCase()}: ${ax[i].f(i,who)}`)}/>`}).join('');
 return`<svg viewBox="-34 0 368 262" class="stsvg stradar" role="img" aria-label="You compared with your opponents">${rings}<polygon points="${poly(b)}" fill="none" stroke="var(--mut)" stroke-width="1.6" stroke-dasharray="4 3"/><polygon points="${poly(a)}" fill="${ST_INK}" fill-opacity=".1" stroke="${ST_INK}" stroke-width="2.2" stroke-linejoin="round"/>${pts(b,'var(--mut)','Opponents')}${pts(a,ST_INK,'You')}${labs}</svg>`}
// one horizontal bar split into coloured parts
const stSplit=parts=>{const tot=parts.reduce((a,p)=>a+p.v,0)||1;return`<div class="stsplit">${parts.filter(p=>p.v>0).map(p=>`<i style="flex:${p.v};background:${p.c}"${stTip(`${p.l}: ${fmt(p.v)} (${pct(p.v/tot*100)})`)}></i>`).join('')}</div>`};
function stCal(GS){if(!GS.length)return'';const day=864e5,end=new Date(GS[GS.length-1].ts);end.setHours(0,0,0,0);const weeks=Math.max(8,Math.min(30,Math.ceil((end-GS[0].ts)/day/7)+1));const start=new Date(end-(weeks*7-1)*day);start.setDate(start.getDate()-start.getDay());
 const cnt={};for(const g of GS){const k=ymd(new Date(g.ts));(cnt[k]=cnt[k]||{n:0,w:0}).n++;if(g.res==='W')cnt[k].w++}const mx=Math.max(1,...Object.values(cnt).map(c=>c.n));let cells='',mon='',lastM=-1;const cs=13;
 for(let d=new Date(start),i=0;d<=end;d=new Date(+d+day+36e5),d.setHours(0,0,0,0),i++){const col=Math.floor(i/7),row=i%7,c=cnt[ymd(d)],lv=c?Math.ceil(c.n/mx*4):0;
  if(row===0&&d.getMonth()!==lastM&&d.getDate()<=7){lastM=d.getMonth();mon+=`<text x="${col*cs}" y="9" font-size="10" fill="var(--mut)">${d.toLocaleDateString(undefined,{month:'short'})}</text>`}
  cells+=`<rect x="${col*cs}" y="${14+row*cs}" width="${cs-3}" height="${cs-3}" rx="2" fill="${lv?ST_INK:'var(--line)'}"${lv?` opacity="${[0,.28,.5,.75,1][lv]}"`:''}${stTip(`${stDay(+d)}: ${c?`${c.n} game${c.n>1?'s':''}, ${c.w} won`:'no games'}`)}/>`}
 const w=(Math.floor((end-start)/day/7)+1)*cs;return`<svg viewBox="0 0 ${w} ${14+7*cs}" class="stcal" style="max-width:${w*1.5}px" role="img" aria-label="Games played per day">${mon}${cells}</svg>`}

function stData(){const all=G.filter(ofOk),sp=Object.entries(all.reduce((c,g)=>(c[g.speed]=(c[g.speed]||0)+1,c),{})).sort((a,b)=>b[1]-a[1]);
 if(!sp.some(s=>s[0]===STF.sp))STF.sp=sp[0]?sp[0][0]:'';const newest=Math.max(0,...all.map(g=>g.ts));
 const GS=all.filter(g=>g.speed===STF.sp&&(STF.per==='all'||g.ts>=newest-+STF.per*864e5)).sort((a,b)=>a.ts-b.ts),AN=GS.filter(g=>g.ev);
 const D={sp,GS,AN,tot:{W:0,D:0,L:0},kinds:{},ph:{open:[[],[]],mid:[[],[]],end:[[],[]]},grid:{open:{},mid:{},end:{}},acc:[],oacc:[],cpl:[],tpm:[],conv:[0,0],pun:[0,0],secs:0,ends:{W:{},L:{},D:{}},op:{w:{},b:{}},hours:Array.from({length:24},()=>({n:0,w:0})),bl:[0,0],mvN:[0,0],allowed:0,missed:0};
 let run=0;D.streak=0;D.upset=null;D.fast=null;
 for(const g of GS){D.tot[g.res]++;run=g.res==='W'?run+1:0;D.streak=Math.max(D.streak,run);
  if(g.res==='W'&&g.my&&g.opp&&(!D.upset||g.opp-g.my>D.upset.d))D.upset={d:g.opp-g.my,g};
  if(g.res==='W'&&g.end==='mate'){const n=Math.ceil(g.mv.length/2);if(!D.fast||n<D.fast.n)D.fast={n,g}}
  const e=stEnd(g);D.ends[g.res][e]=(D.ends[g.res][e]||0)+1;
  const o=(D.op[g.me][g.fam]=D.op[g.me][g.fam]||{name:g.fam,n:0,W:0,D:0,L:0});o.n++;o[g.res]++;
  const hr=D.hours[new Date(g.ts).getHours()];hr.n++;if(g.res==='W')hr.w++;
  const me=g.me==='w'?0:1,sp2=spentTimes(g);for(let i=me;i<g.mv.length;i+=2){const s=sp2[i];if(s!=null){D.secs+=s;const n=i>>1;if(n<40){(D.tpm[n]=D.tpm[n]||[0,0])[0]+=s;D.tpm[n][1]++}}}}
 for(const g of AN){const{C,ph}=stCls(g),me=g.me==='w'?0:1,mine=[],theirs=[];let won=false;
  for(let i=0;i<C.length;i++){const c=C[i];if(!c)continue;const my=i%2===me;(my?mine:theirs).push(c.acc);D.ph[ph[i]][my?0:1].push(c.acc);D.mvN[my?0:1]++;if(c.k==='blunder')D.bl[my?0:1]++;
   if(my){D.kinds[c.k]=(D.kinds[c.k]||0)+1;if(c.k==='inacc'||c.k==='mistake'||c.k==='blunder')D.grid[ph[i]][c.k]=(D.grid[ph[i]][c.k]||0)+1;if(c.wb>=80)won=true;if(c.k==='miss')D.missed++;if(c.k==='blunder'||c.k==='mistake')D.allowed++}
   else if(c.k==='blunder'&&C[i+1]){D.pun[1]++;if(!['inacc','mistake','miss','blunder'].includes(C[i+1].k))D.pun[0]++}}
  if(won){D.conv[1]++;if(g.res==='W')D.conv[0]++}
  if(mine.length){const a=stAvg(mine);D.acc.push({g,v:a});if(!D.best||a>D.best.v)D.best={v:a,g}}if(theirs.length)D.oacc.push(stAvg(theirs));
  if(g.ms&&g.ms.length)D.cpl.push(stAvg(g.ms.map(m=>m.cpl)))}
 return D}

function renderStats(){const el=$('#stBody');if(!el)return;STDIRTY=false;if(!G.length){el.innerHTML='<h2>Stats</h2><div class="empty">Pull your games first, on Games &amp; filters.</div>';return}
 const D=stData(),{GS,AN}=D,n=GS.length,spName=s=>s[0].toUpperCase()+s.slice(1);
 const head=`<div class="phead"><div><h2>Stats</h2><p class="mut" style="margin:0;max-width:70ch">Your numbers for one time control over a period. Results use every game; accuracy and move quality use the games Stockfish has analyzed.</p></div></div>${ofBanner()}<div class="anslot">${anLiveHtml()}</div>
 <div class="stfil"><div class="seg2" role="group" aria-label="Time control">${D.sp.map(([s,c])=>`<button type="button" data-stsp="${s}" class="${s===STF.sp?'on':''}">${spName(s)} <span class="mut">${fmt(c)}</span></button>`).join('')}</div><div class="seg2" role="group" aria-label="Period">${ST_PER.map(([k,l])=>`<button type="button" data-stper="${k}" class="${k===STF.per?'on':''}">${l}</button>`).join('')}</div></div>`;
 if(!n){el.innerHTML=head+'<div class="empty">No games match. Try a longer period.</div>';return}
 const wr=D.tot.W/n*100,rp=GS.filter(g=>g.my>0).map(g=>({x:g.ts,v:g.my,t:`${stDay(g.ts)}: ${g.my} (${{W:'won',L:'lost',D:'drew'}[g.res]} against ${g.oppName})`}));
 const cur=rp.length?rp[rp.length-1].v:0,dl=rp.length>1?cur-rp[0].v:0,peak=rp.length?Math.max(...rp.map(p=>p.v)):0;
 const accAll=stAvg(D.acc.map(a=>a.v)),has=AN.length>0,mv=D.mvN[0]||1;
 const tile=(b,l,s)=>`<div class="fig1"><b>${b}</b><span>${l}${s?`<br><small>${s}</small>`:''}</span></div>`;
 const hm=s=>{const h=Math.floor(s/3600),m=Math.round(s%3600/60);return h?`${h}h ${m}m`:`${m}m`};
 const tiles=[tile(fmt(n),'games',`${D.tot.W} won, ${D.tot.D} drawn, ${D.tot.L} lost`),tile(pct(wr),'win rate'),has?tile(accAll.toFixed(1)+'%','average accuracy',`${fmt(AN.length)} analyzed`):'',has&&D.cpl.length?tile(Math.round(stAvg(D.cpl)),'average centipawn loss'):'',has?tile((D.bl[0]/AN.length).toFixed(2),'blunders per game'):'',peak?tile(peak,'highest rating in period'):'',D.secs?tile(hm(D.secs),'time on your clock'):''].join('');
 const rec=(b,l,s,g)=>`<div class="strec"${g?` data-stg="${esc(g.site+':'+g.id)}" role="button" tabindex="0"`:''}><b>${b}</b><span>${l}</span>${s?`<small>${s}</small>`:''}</div>`;
 const recs=[D.streak>1?rec(D.streak,'longest win streak','games in a row'):'',D.best?rec(D.best.v.toFixed(1)+'%','best game accuracy',`against ${esc(D.best.g.oppName)}`,D.best.g):'',D.upset&&D.upset.d>0?rec('+'+D.upset.d,'biggest upset',`beat ${esc(D.upset.g.oppName)} (${D.upset.g.opp})`,D.upset.g):'',D.fast?rec(D.fast.n+' moves','fastest checkmate',`against ${esc(D.fast.g.oppName)}`,D.fast.g):''].filter(Boolean).join('');
 // accuracy over time
 const ap=D.acc.map((a,i)=>({x:i,v:a.v,c:{W:ST_W,L:ST_L,D:'var(--mut)'}[a.g.res],t:`${stDay(a.g.ts)}: ${a.v.toFixed(1)}% accuracy, ${{W:'won',L:'lost',D:'drew'}[a.g.res]} against ${a.g.oppName}`,ts:a.g.ts}));
 // games per bucket
 const span=(GS[n-1].ts-GS[0].ts)/864e5,bk=span<=35?'day':span<=210?'week':'month',bkey=ts=>{const d=new Date(ts);if(bk==='month')return ymd(d).slice(0,7);if(bk==='week'){d.setDate(d.getDate()-d.getDay())}return ymd(d)},bm=new Map();
 for(const g of GS){const k=bkey(g.ts);if(!bm.has(k))bm.set(k,{W:0,D:0,L:0});bm.get(k)[g.res]++}
 const gpb=[...bm].map(([k,v])=>({l:bk==='month'?k.slice(2):k.slice(5),s:[{v:v.W,c:ST_W},{v:v.D,c:ST_D},{v:v.L,c:ST_L}],t:`${bk==='week'?'Week of ':''}${k}: ${v.W} won, ${v.D} drawn, ${v.L} lost`}));
 const resParts=[{l:'Won',v:D.tot.W,c:ST_W},{l:'Drawn',v:D.tot.D,c:ST_D},{l:'Lost',v:D.tot.L,c:ST_L}];
 const kq=KORDER.map(k=>({l:KIND[k][0],v:D.kinds[k]||0,c:KIND[k][2]}));
 const tpm=D.tpm.map((t,i)=>t?{l:String(i+1),v:t[0]/t[1],t:`Move ${i+1}: ${fmtS(t[0]/t[1])} on average`}:{l:String(i+1),v:0,t:`Move ${i+1}`});
 const pa=k=>[stAvg(D.ph[k][0]),stAvg(D.ph[k][1])],PA={open:pa('open'),mid:pa('mid'),end:pa('end')};
 const phb=['open','mid','end'].filter(k=>D.ph[k][0].length).map(k=>({l:PH[k],v:PA[k][0],t:`${PH[k]}: ${PA[k][0].toFixed(1)}% over ${fmt(D.ph[k][0].length)} moves`}));
 const worstPh=phb.slice().sort((a,b)=>a.v-b.v)[0];
 const sc=v=>(v-50)/50,br=[D.bl[0]/mv*100,D.bl[1]/(D.mvN[1]||1)*100],clean=b=>1-Math.min(1,b/6);
 const oa=stAvg(D.oacc),ax=[{l:'Accuracy',f:(i,w)=>(w==='You'?accAll:oa).toFixed(1)+'%'},{l:'Opening',f:(i,w)=>PA.open[w==='You'?0:1].toFixed(1)+'%'},{l:'Middlegame',f:(i,w)=>PA.mid[w==='You'?0:1].toFixed(1)+'%'},{l:'Endgame',f:(i,w)=>PA.end[w==='You'?0:1].toFixed(1)+'%'},{l:'Few blunders',f:(i,w)=>br[w==='You'?0:1].toFixed(1)+' per 100 moves'}];
 const radar=has?stRadar(ax,[sc(accAll),sc(PA.open[0]),sc(PA.mid[0]),sc(PA.end[0]||50),clean(br[0])],[sc(oa),sc(PA.open[1]),sc(PA.mid[1]),sc(PA.end[1]||50),clean(br[1])]):'';
 // mistake grid
 const gmx=Math.max(1,...['open','mid','end'].flatMap(p=>['inacc','mistake','blunder'].map(k=>D.grid[p][k]||0)));
 const gridT=`<table class="stgrid"><thead><tr><th></th>${['inacc','mistake','blunder'].map(k=>`<th>${badge(k)} ${KIND[k][0]}</th>`).join('')}</tr></thead><tbody>${['open','mid','end'].map(p=>`<tr><th>${PH[p]}</th>${['inacc','mistake','blunder'].map(k=>{const v=D.grid[p][k]||0;return`<td style="background:color-mix(in srgb,${KIND[k][2]} ${Math.round(v/gmx*70)}%,transparent)">${v}</td>`}).join('')}</tr>`).join('')}</tbody></table>`;
 const gtot=p=>['inacc','mistake','blunder'].reduce((a,k)=>a+(D.grid[p][k]||0),0),gw=['open','mid','end'].sort((a,b)=>gtot(b)-gtot(a))[0];
 // endings
 const ECOL={Checkmate:ST_INK,Resignation:'color-mix(in srgb,var(--ink) 55%,var(--card))','On time':'var(--mis)','Resignation or time':'color-mix(in srgb,var(--ink) 55%,var(--card))',Abandoned:'var(--mut)'},ecol=(k,i)=>ECOL[k]||['color-mix(in srgb,var(--ink) 55%,var(--card))','var(--mut)','var(--inn)',ST_INK][i%4];
 const endBlock=(r,t)=>{const es=Object.entries(D.ends[r]).sort((a,b)=>b[1]-a[1]),tot=es.reduce((a,e)=>a+e[1],0);if(!tot)return'';const parts=es.map(([k,v],i)=>({l:k,v,c:ecol(k,i),t:pct(v/tot*100)}));return`<div><div class="hrow"><b>${t}</b><span class="mut">${fmt(tot)} game${tot>1?'s':''}</span></div>${stSplit(parts)}${stLegend(parts)}</div>`};
 const lt=D.ends.L['On time']||0,note=lt&&D.tot.L&&lt/D.tot.L>=.2?`<p class="stnote">${pct(lt/D.tot.L*100)} of your losses are on time. Keep an eye on the clock.</p>`:'';
 // openings
 const opCol=(side,t)=>{const os=Object.values(D.op[side]).sort((a,b)=>b.n-a.n),tot=os.reduce((a,o)=>a+o.n,0);if(!tot)return'';return`<div><p class="stsub">${t}, ${fmt(tot)} game${tot>1?'s':''}</p>${os.slice(0,6).map(o=>`<div class="stop"><div class="hrow"><b>${esc(o.name)}</b><span><span class="mut">${o.n} game${o.n>1?'s':''}</span> <b class="${o.W/o.n>=.5?'g':'r'}">${pct(o.W/o.n*100)}</b></span></div>${stSplit([{l:'Won',v:o.W,c:ST_W},{l:'Drawn',v:o.D,c:ST_D},{l:'Lost',v:o.L,c:ST_L}])}</div>`).join('')}${os.length>6?`<p class="mut" style="margin:6px 0 0"><a href="#openings">All ${os.length} openings</a></p>`:''}</div>`};
 const hrL=h=>h===0?'12a':h<12?h+'a':h===12?'12p':(h-12)+'p',peakH=D.hours.reduce((a,h,i)=>h.n>D.hours[a].n?i:a,0);
 const hb=D.hours.map((h,i)=>({l:hrL(i),v:h.n,t:`${hrL(i)}: ${h.n} game${h.n===1?'':'s'}`})),hw=D.hours.map((h,i)=>({l:hrL(i),v:h.n?h.w/h.n*100:0,c:h.n?(h.w/h.n>=.5?ST_W:ST_L):ST_INK,t:h.n?`${hrL(i)}: won ${h.w} of ${h.n} (${pct(h.w/h.n*100)})`:`${hrL(i)}: no games`}));
 const card=(t,body,cls,sub)=>`<div class="card stk ${cls||''}"><div class="hrow"><h3>${t}</h3>${sub?`<span class="mut">${sub}</span>`:''}</div>${body}</div>`;
 const A=needAn();
 el.innerHTML=head+`
 <div class="card stk sthero"><div class="hrow"><div><h3>${spName(STF.sp)} rating</h3><span class="mut">${ST_PER.find(p=>p[0]===STF.per)[1]}</span></div>${cur?`<div class="strat"><b>${cur}</b>${dl?`<span class="${dl>0?'g':'r'}">${dl>0?'▲':'▼'} ${Math.abs(dl)}</span>`:''}</div>`:''}</div>${stLine(rp,{peak:true,label:'Rating over time',xl:p=>stDay(p.x)})}</div>
 <div class="figs stfigs">${tiles}</div>
 ${recs?`<div class="strecs">${recs}</div>`:''}
 <div class="strow">${card('Accuracy over time',has?stLine(ap,{h:200,w:420,lo:Math.max(0,Math.floor((Math.min(...ap.map(p=>p.v))-5)/10)*10),hi:100,avg:Math.min(10,Math.max(3,Math.round(ap.length/6))),dots:true,area:false,f:v=>Math.round(v)+'%',label:'Accuracy per game',xl:p=>stDay(p.ts)})+'<p class="stcap">Each dot is a game, coloured by result. The line is the running average.</p>':A)}
 ${card('Results',`<div class="stdn">${stDonut(resParts,pct(wr),'win rate')}${stLegend(resParts)}</div>`)}
 ${card(`Games per ${bk}`,stBars(gpb,{label:'Games per '+bk}))}</div>
 <div class="st21">${card('Time per move',tpm.some(t=>t.v)?stBars(tpm,{w:620,h:200,f:v=>fmtS(v),ticks:10,label:'Average seconds spent on each move number'})+'<p class="stcap">Average time you spent on each move number.</p>':'<p class="mut">These games have no clock data.</p>')}
 ${card('Move quality',has?`<div class="stdn col">${stDonut(kq,fmt(D.mvN[0]),'moves')}${stLegend(kq)}</div>`:A)}</div>
 <div class="st12">${card('Accuracy by phase',has?stBars(phb,{hi:100,all:true,f:v=>Math.round(v),label:'Accuracy by phase'})+(worstPh&&phb.length>1?`<p class="stnote">Your ${worstPh.l.toLowerCase()} is the weakest phase. <a href="#${worstPh.l==='Opening'?'openings':worstPh.l==='Endgame'?'endgames':'phases'}">Work on it</a></p>`:''):A)}
 ${card('You and your opponents',has?radar+`<ul class="stleg ctr"><li><i style="background:${ST_INK}"></i>You</li><li><i class="dash"></i>Your opponents in these games</li></ul>`:A,'','further out is better')}</div>
 ${has?`<div class="strow">${card('Conversion',`<div class="stbig"><b>${D.conv[1]?pct(D.conv[0]/D.conv[1]*100):'n/a'}</b><span>Games won from a winning position: ${D.conv[0]} of ${D.conv[1]}</span></div>`)}${card('Punishing blunders',`<div class="stbig"><b>${D.pun[1]?pct(D.pun[0]/D.pun[1]*100):'n/a'}</b><span>Opponent blunders you answered with a good move: ${D.pun[0]} of ${D.pun[1]}</span></div>`)}${card('Your errors',`<div class="stbig"><b>${D.allowed+D.missed?pct(D.allowed/(D.allowed+D.missed)*100):'n/a'}</b><span>were mistakes of your own (${D.allowed}); the rest were chances you did not take (${D.missed})</span></div>${stSplit([{l:'Your own mistakes',v:D.allowed,c:'var(--bad)'},{l:'Missed chances',v:D.missed,c:KIND.miss[2]}])}`)}</div>
 ${card('Where your mistakes happen',gridT+(gtot(gw)?`<p class="stnote">Most of them come in the ${PH[gw].toLowerCase()}. <a href="#train">Drill them as puzzles</a></p>`:''),'','your moves, by phase of the game')}`:''}
 ${card('How your games end',`<div class="strow tight">${endBlock('W','Wins')}${endBlock('L','Losses')}${endBlock('D','Draws')}</div>${note}`)}
 ${card('Openings',`<div class="st11">${opCol('w','As White')}${opCol('b','As Black')}</div>`,'','win rate by opening family')}
 <div class="st12">${card('Games played',stCal(GS)+`<p class="stcap">Darker squares are days with more games.</p>`)}
 ${card('Time of day',`<p class="stsub">Games by hour</p>${stBars(hb,{h:120,w:420,ticks:8})}<p class="stsub">Win rate by hour</p>${stBars(hw,{h:120,w:420,hi:100,ticks:8,f:v=>Math.round(v)})}<p class="stcap">You play most around ${hrL(peakH)}m. Times are in your local time.</p>`)}</div>`}

// hover tooltip shared by every chart
(()=>{const tip=document.createElement('div');tip.id='stTip';tip.hidden=true;document.body.appendChild(tip);const b=$('#stBody');if(!b)return;
 b.addEventListener('pointermove',e=>{const t=e.target.closest&&e.target.closest('[data-tip]');if(!t){tip.hidden=true;return}tip.textContent=t.dataset.tip;tip.hidden=false;const w=tip.offsetWidth;tip.style.left=Math.max(6,Math.min(innerWidth-w-6,e.clientX-w/2))+'px';tip.style.top=Math.max(6,e.clientY-tip.offsetHeight-14)+'px'});
 b.addEventListener('pointerleave',()=>{tip.hidden=true});
 b.addEventListener('click',e=>{const s=e.target.closest('[data-stsp]'),p=e.target.closest('[data-stper]'),g=e.target.closest('[data-stg]');
  if(s){STF.sp=s.dataset.stsp;LS.set('stf',STF);PTDIRTY=true;renderStats()}else if(p){STF.per=p.dataset.stper;LS.set('stf',STF);PTDIRTY=true;renderStats()}
  else if(g)openGame(g.dataset.stg)})})();
function openGame(key){const x=G.find(y=>y.site+':'+y.id===key);if(x){location.hash='#games';setTimeout(()=>gameReport(x),60)}}
const stOn=()=>$('#v-stats')&&$('#v-stats').classList.contains('on');
addEventListener('hashchange',()=>{if(location.hash==='#stats'&&STDIRTY)setTimeout(renderStats,0)});
