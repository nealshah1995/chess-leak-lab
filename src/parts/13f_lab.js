/* ---------- analysis board: threats, explanation, engine lines, advantage graphs ---------- */
const LB={ctx:null,root:START,flip:false,tab:'explain',show:{best:true,threat:true,hang:true},tok:0};
const LBA=new Map(),LEV=new Map();
const LBB=new Bd($('#lbBoard'));
const LNAV=new Nav($('#lbNav'),k=>labShow(k));
const pieceAt=(fen,sq)=>{try{return new Chess(fen).get(sq)}catch(e){return null}};
const turnFen=(fen,c)=>{const p=fen.split(' ');p[1]=c;p[3]='-';return p.join(' ')};
function scoreW(l,fen){const s=fen.split(' ')[1]==='w'?1:-1;if(l.t==='mate')return{c:(l.v*s>0?1:-1)*(10000-10*Math.abs(l.v)),mt:l.v*s};return{c:l.v*s}}
function evWords(c,mt){const side=c>=0?'White':'Black',a=Math.abs(c);if(mt!=null&&a>=9000)return`${side} has a forced mate in ${Math.abs(mt)}`;if(a<40)return'The position is about equal';if(a<120)return`${side} is slightly better`;if(a<300)return`${side} is clearly better`;return`${side} is winning`}
async function quickEv(fen){if(LEV.has(fen))return LEV.get(fen);let v;try{const c=new Chess(fen);if(c.in_checkmate())v={c:c.turn()==='w'?-10000:10000};else if(c.game_over())v={c:0};else{const r=await getEng().go(fen,10);v=toWhite(r,fen)}}catch(e){v={c:0}}LEV.set(fen,v);return v}
function hanging(fen,color){const opp=color==='w'?'b':'w';const out=[];let c;try{c=new Chess(turnFen(fen,opp))}catch(e){return out}const caps=c.moves({verbose:true}).filter(m=>m.captured&&m.captured!=='k');const by={};
 for(const m of caps){(by[m.to]=by[m.to]||[]).push(m)}
 for(const[sq,ms]of Object.entries(by)){const p=c.get(sq);if(!p||p.color!==color)continue;ms.sort((a,b)=>VAL[a.piece]-VAL[b.piece]);const lo=ms[0];const c2=new Chess(turnFen(fen,opp));c2.move({from:lo.from,to:lo.to,promotion:'q'});const def=c2.moves({verbose:true}).some(x=>x.to===sq);const v=VAL[p.type],av=lo.piece==='k'?99:VAL[lo.piece];
  if(!def&&!(lo.piece==='k'))out.push({sq,type:p.type,by:lo.piece,from:lo.from,why:'undefended'});else if(av<v&&v-av>=2)out.push({sq,type:p.type,by:lo.piece,from:lo.from,why:`attacked by a ${PN[lo.piece]}`})}
 return out}
function structure(fen){const b={};const rows=fen.split(' ')[0].split('/');rows.forEach((r,ri)=>{let f=0;for(const ch of r){if(/\d/.test(ch))f+=+ch;else{b['abcdefgh'[f]+(8-ri)]=ch;f++}}});
 const pawns={w:[],b:[]};for(const[sq,p]of Object.entries(b))if(p.toLowerCase()==='p')pawns[p==='P'?'w':'b'].push(sq);const res={};
 for(const c of['w','b']){const files=pawns[c].map(s=>s.charCodeAt(0)-97),o=c==='w'?'b':'w';const cnt={};files.forEach(f=>cnt[f]=(cnt[f]||0)+1);
  const doubled=Object.values(cnt).filter(n=>n>1).length,isolated=pawns[c].filter(s=>{const f=s.charCodeAt(0)-97;return!cnt[f-1]&&!cnt[f+1]}).length;
  const passed=pawns[c].filter(s=>{const f=s.charCodeAt(0)-97,r=+s[1];return!pawns[o].some(t=>{const tf=t.charCodeAt(0)-97,tr=+t[1];return Math.abs(tf-f)<=1&&(c==='w'?tr>r:tr<r)})}).map(s=>s);res[c]={doubled,isolated,passed}}
 const mat={w:{},b:{}};for(const p of Object.values(b)){const c=p===p.toUpperCase()?'w':'b',t=p.toLowerCase();if(t!=='k')mat[c][t]=(mat[c][t]||0)+1}
 const kings={};for(const[sq,p]of Object.entries(b))if(p.toLowerCase()==='k')kings[p==='K'?'w':'b']=sq;return{res,mat,kings,b}}
function kingDanger(fen,color,ksq){if(!ksq)return 0;const opp=color==='w'?'b':'w';let c;try{c=new Chess(turnFen(fen,opp))}catch(e){return 0}const f=ksq.charCodeAt(0)-97,r=+ksq[1];const zone=new Set();for(let df=-1;df<=1;df++)for(let dr=-1;dr<=1;dr++){const ff=f+df,rr=r+dr;if(ff>=0&&ff<8&&rr>=1&&rr<=8)zone.add('abcdefgh'[ff]+rr)}
 return new Set(c.moves({verbose:true}).filter(m=>zone.has(m.to)).map(m=>m.to)).size}
async function analyzePos(fen){if(LBA.has(fen))return LBA.get(fen);const c=new Chess(fen);if(c.game_over()){const v={lines:[],threat:null,over:c.in_checkmate()?'Checkmate':'Draw'};LBA.set(fen,v);return v}
 const r=await getEng().go(fen,Math.max(13,S.depth),3);const lines=(r.lines&&r.lines.length?r.lines:[r]).map(l=>({...scoreW(l,fen),pv:l.pv||[]})).filter(l=>l.pv.length);
 let threat=null;if(!c.in_check()){const f2=turnFen(fen,c.turn()==='w'?'b':'w');try{const t=await getEng().go(f2,11);const tw=toWhite(t,f2);if(t&&t.best&&t.best!=='(none)'){const base=lines[0]?lines[0].c:0;const gain=(tw.c-base)*(c.turn()==='w'?-1:1);const mm=new Chess(f2).move({from:t.best.slice(0,2),to:t.best.slice(2,4),promotion:'q'});
  if(mm&&(gain>=80||mm.captured||/[+#]/.test(mm.san)))threat={uci:t.best,san:mm.san,fen:f2,gain,desc:moveDoes(f2,t.best,false),mate:tw.mt!=null&&Math.abs(tw.c)>=9000&&((tw.c>0)!==(c.turn()==='w'))}}}catch(e){}}
 const v={lines,threat};LBA.set(fen,v);if(lines[0])LEV.set(fen,{c:lines[0].c,mt:lines[0].mt});return v}
function labEval(e){const w=e?wp(e.c):50,flip=LB.flip,wb=!e||e.c>=0;$('#lbEval').innerHTML=`<i style="height:${w}%;${flip?'top:0':'bottom:0'}"></i><span class="${wb!==flip?'lo':'hi'}" style="color:${wb?'#222':'#fff'}">${e?evTxt(e).replace('+','').replace('−',''):''}</span>`}
function openLab(ctx){LB.ctx=ctx;LB.flip=ctx.me==='b';LB.tab=ctx.played?'compare':'explain';location.hash='#lab';$('#lbTitle').textContent=ctx.title||'Analysis board';$('#lbSub').innerHTML=ctx.sub||'';LB.root=ctx.fen;LNAV.set([],ctx.fen,0);setLbTab(LB.tab)}
function labPlay(o,d){const k=LNAV.i,fen=LNAV.fen(k);const c=new Chess(fen);const m=c.move({from:o,to:d,promotion:'q'});if(!m)return;sfx(m.captured?'cap':'move');const u=m.from+m.to+(m.promotion||'');const nx=LNAV.mv[k];
 if(nx&&nx.uci===u){LNAV.go(k+1);return}LNAV.set(LNAV.mv.slice(0,k).concat([{san:m.san,uci:u,fen:c.fen()}]),LB.root,k+1)}
function loadLine(fromK,pv){const base=LNAV.mv.slice(0,fromK);const fen=LNAV.fen(fromK);const add=lineFrom(fen,pv);LNAV.set(base.concat(add),LB.root,fromK);let j=0;clearInterval(LB.auto);LB.auto=setInterval(()=>{if(++j>add.length){clearInterval(LB.auto);return}LNAV.go(fromK+j);sfx('move')},Math.max(700,OPT.reply+300))}
async function labShow(k){if(!$('#v-lab').classList.contains('on'))return;const tok=++LB.tok;const fen=LNAV.fen(k);const mv=LNAV.mv[k-1];const c=new Chess(fen);opxUpdate($('#lbOpx'),fen,Array.from({length:k+1},(_,j)=>LNAV.fen(j)),{vars:true,fb:LB.ctx&&LB.ctx.opName,pickLabel:'click one to play it',pick:(san,f)=>{const c2=new Chess(f);const m2=c2.move(san);if(m2)labPlay(m2.from,m2.to)}});
 LBB.play(c,labPlay,{flip:LB.flip,last:mv?lastOf(mv.uci):undefined,shapes:[]});labEval(LEV.get(fen));drawPath();
 $('#lbPanel').innerHTML='<p class="mut"><span class="spin"></span>Stockfish is analyzing this position…</p>';
 const a=await analyzePos(fen);if(tok!==LB.tok)return;
 const shapes=[];if(LB.show.best&&a.lines[0]){shapes.push(arrow(a.lines[0].pv[0],'green'));if(a.lines[1])shapes.push(arrow(a.lines[1].pv[0],'blue'))}
 if(LB.show.threat&&a.threat)shapes.push(arrow(a.threat.uci,'red'));
 const me=c.turn(),them=me==='w'?'b':'w';const hm=hanging(fen,me),ht=hanging(fen,them);if(LB.show.hang){for(const h of hm)shapes.push({orig:h.sq,brush:'red'});for(const h of ht)shapes.push({orig:h.sq,brush:'green'})}
 LBB.shapes(shapes);labEval(a.lines[0]||LEV.get(fen));drawPath();renderLabPanel(fen,a,hm,ht)}
async function renderLabPanel(fen,a,hm,ht){const c=new Chess(fen),me=c.turn(),them=me==='w'?'b':'w',S2=structure(fen);const P=$('#lbPanel');
 if(a.over){P.innerHTML=`<p><b>${a.over}.</b></p>`;return}
 if(LB.tab==='explain'){const l0=a.lines[0];const items=[];
  items.push(`<b>${evWords(l0.c,l0.mt)}</b> <span class="mut">(${evTxt(l0)})</span>. ${sideN(me)} to move.`);
  const dm={};for(const t of['q','r','b','n','p']){const d=(S2.mat.w[t]||0)-(S2.mat.b[t]||0);if(d)dm[t]=d}const md=Object.entries(dm);
  items.push(md.length?`Material: ${md.map(([t,d])=>`${d>0?'White':'Black'} has ${Math.abs(d)} more ${PN[t]}${Math.abs(d)>1?'s':''}`).join(', ')} (${material(fen)>0?'+':''}${material(fen)} for White).`:'Material is level.');
  if(a.threat)items.push(`<span class="thr2">Threat:</span> if it were ${sideN(them)}'s move, <b class="mono">${esc(a.threat.san)}</b> ${a.threat.mate?'would start a forced mate':esc(a.threat.desc)}. That is what ${sideN(me)} must deal with (red arrow).`);
  else items.push(`${sideN(them)} has no immediate threat.`);
  if(hm.length)items.push(`<span class="thr2">Loose pieces:</span> ${hm.map(h=>`${sideN(me)}'s ${PN[h.type]} on ${h.sq} is ${h.why}`).join('; ')} (red circles).`);
  if(ht.length)items.push(`<span class="opp2">Targets:</span> ${ht.map(h=>`${sideN(them)}'s ${PN[h.type]} on ${h.sq} is ${h.why}`).join('; ')} (green circles).`);
  for(const s of['w','b']){const kd=kingDanger(fen,s,S2.kings[s]);const castled=S2.kings[s]&&/^[gcb]/.test(S2.kings[s])&&S2.kings[s][1]===(s==='w'?'1':'8');if(kd>=4)items.push(`${sideN(s)}'s king is under pressure: ${kd} of the squares around it are attacked.`);else if(!castled&&phaseOf(fen,30)!=='end'&&+fen.split(' ')[5]>=8)items.push(`${sideN(s)}'s king is still in the center.`)}
  for(const s of['w','b']){const r=S2.res[s],bits=[];if(r.passed.length)bits.push(`a passed pawn on ${r.passed.join(', ')}`);if(r.isolated)bits.push(`${r.isolated} isolated pawn${r.isolated>1?'s':''}`);if(r.doubled)bits.push(`doubled pawns`);if(bits.length)items.push(`${sideN(s)} has ${bits.join(', ')}.`)}
  const b1=uciSan(fen,l0.pv[0]);items.push(`<b>The plan:</b> best is <b class="mono" style="color:var(--good)">${esc(b1)}</b>, which ${esc(moveDoes(fen,l0.pv[0],false))}.${a.lines[1]?` Also good: <b class="mono">${esc(uciSan(fen,a.lines[1].pv[0]))}</b> (${evTxt(a.lines[1])}).`:''}`);
  P.innerHTML=`<ul class="xlist">${items.map(x=>`<li>${x}</li>`).join('')}</ul><p class="note">Arrows: green is the best move, blue the second best, red the opponent's threat. Circles: red are your loose pieces, green are theirs.</p>`}
 else if(LB.tab==='lines'){P.innerHTML=`<p class="note" style="margin:0 0 8px">Stockfish's top lines from this position. Each graph shows how the advantage moves along the line: above the middle favors White, below favors Black.</p>${a.lines.map((l,i)=>`<div class="lcard"><div class="lhead"><span class="ev ${l.c>=0?'pos':'neg'}">${evTxt(l)}</span><span class="dot" style="background:var(--${['good','acc','mis'][i]})"></span><b>Line ${i+1}</b><button class="btn sm" data-lline="${i}">Play it</button></div><div class="lmv mono">${pvSan(fen,l.pv).slice(0,8).map((s,j)=>`<button type="button" data-lline="${i}" data-lj="${j}">${esc(s)}</button>`).join(' ')}</div><svg class="lspark" id="lsp${i}" viewBox="0 0 300 60" preserveAspectRatio="none"></svg></div>`).join('')}`;
  a.lines.forEach((l,i)=>lineSpark(fen,l.pv.slice(0,8),$('#lsp'+i),['good','acc','mis'][i]))}
 else if(LB.tab==='compare'){const ctx=LB.ctx;if(!ctx||!ctx.played||fen!==LB.root){P.innerHTML='<p class="mut">This tab compares the move you played in your game with the best move. Go back to the starting position (« button) to see it.</p>';return}
  const best=a.lines[0];const pc=new Chess(fen),pm=pc.move({from:ctx.played.slice(0,2),to:ctx.played.slice(2,4),promotion:'q'});const after=pc.fen();
  P.innerHTML=`<p style="margin:0 0 8px">${ctx.cnt>1?`You've played <b class="mono">${esc(pm.san)}</b> here <b>${ctx.cnt} times</b>.`:`In your game you played <b class="mono">${esc(pm.san)}</b>.`} Here is where each choice leads with best play.</p><div class="fig" style="min-height:170px"><svg id="cmpFig"></svg></div><div class="legend"><span><i style="background:var(--bad)"></i>After your move ${esc(pm.san)}</span><span><i style="background:var(--good)"></i>After the best move ${esc(uciSan(fen,best.pv[0]))}</span></div><div id="cmpTx" class="note" style="margin-top:6px">Working out both lines…</div><div class="btns" style="margin-top:8px"><button class="btn sm" id="cmpMine">Play my line</button><button class="btn sm pri" id="cmpBest">Play the best line</button></div>`;
  const ra=await analyzePos(after);const mine=[ctx.played,...((ra.lines[0]||{}).pv||[]).slice(0,7)],bl=best.pv.slice(0,8);
  $('#cmpMine').onclick=()=>loadLine(0,mine);$('#cmpBest').onclick=()=>loadLine(0,bl);
  const ea=await lineEvals(fen,mine),eb=await lineEvals(fen,bl);if(!$('#cmpFig'))return;drawCmp($('#cmpFig'),ea,eb);
  const fa=ea[ea.length-1],fb=eb[eb.length-1];$('#cmpTx').innerHTML=`After ${esc(pm.san)} and best play the position ends at <b>${evTxt(fa)}</b>; after ${esc(uciSan(fen,best.pv[0]))} it ends at <b>${evTxt(fb)}</b>. ${ra.lines[0]?`The punishment is <b class="mono">${esc(uciSan(after,ra.lines[0].pv[0]))}</b>, which ${esc(moveDoes(after,ra.lines[0].pv[0],false))}.`:''}`}}
async function lineEvals(fen,pv){const c=new Chess(fen);const out=[await quickEv(fen)];for(const u of pv){const m=c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(!m)break;out.push(await quickEv(c.fen()))}return out}
const evY=(e,H)=>(1-wp(e.c)/100)*H;
async function lineSpark(fen,pv,svg,col){const ev=await lineEvals(fen,pv);if(!svg||!svg.isConnected)return;const W=300,H=60;const X=i=>i/Math.max(1,ev.length-1)*W;svg.innerHTML=`<rect width="${W}" height="${H}" fill="var(--bg)"/><line x1="0" x2="${W}" y1="${H/2}" y2="${H/2}" stroke="var(--line)" stroke-dasharray="3 3"/><polyline points="${ev.map((e,i)=>`${X(i).toFixed(1)},${evY(e,H).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--${col})" stroke-width="2.5" vector-effect="non-scaling-stroke"/>${ev.map((e,i)=>`<circle cx="${X(i)}" cy="${evY(e,H)}" r="2.5" fill="var(--${col})" vector-effect="non-scaling-stroke"><title>${evTxt(e)}</title></circle>`).join('')}`}
function drawCmp(svg,ea,eb){const draw=()=>{const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const n=Math.max(ea.length,eb.length);const X=i=>28+i/Math.max(1,n-1)*(W-36),Y=e=>8+(1-wp(e.c)/100)*(H-26);
 let o=`<line x1="28" x2="${W}" y1="${Y({c:0})}" y2="${Y({c:0})}" stroke="var(--line)" stroke-dasharray="3 3"/><text x="2" y="16" font-size="11" fill="var(--mut)">W</text><text x="2" y="${H-14}" font-size="11" fill="var(--mut)">B</text>`;
 for(const[ev,col]of[[ea,'bad'],[eb,'good']])o+=`<polyline points="${ev.map((e,i)=>`${X(i).toFixed(1)},${Y(e).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--${col})" stroke-width="2.5"/>`+ev.map((e,i)=>`<circle cx="${X(i)}" cy="${Y(e)}" r="3" fill="var(--${col})"><title>Move ${i}: ${evTxt(e)}</title></circle>`).join('');
 o+=`<text x="${X(0)}" y="${H-2}" font-size="11" fill="var(--mut)">now</text><text x="${W}" y="${H-2}" text-anchor="end" font-size="11" fill="var(--mut)">${n-1} moves later</text>`;svg.innerHTML=o};const ro=new ResizeObserver(draw);ro.observe(svg);draw()}
async function drawPath(){const s=$('#lbPath svg');const path=[LB.root,...LNAV.mv.map(m=>m.fen)];const tok=LB.tok;const ev=path.map(f=>LEV.get(f));
 const draw=()=>{const W=s.clientWidth,H=s.clientHeight;if(!W)return;const n=path.length;const X=i=>i/Math.max(1,n-1)*W;let o=`<rect width="${W}" height="${H}" fill="#3a3a37"/>`;const pts=ev.map((e,i)=>e?`${X(i).toFixed(1)},${evY(e,H).toFixed(1)}`:null).filter(Boolean);
  if(pts.length>1)o+=`<polygon points="0,${H} ${pts.join(' ')} ${W},${H}" fill="#f1f1ec"/>`;o+=`<line x1="0" x2="${W}" y1="${H/2}" y2="${H/2}" stroke="#8f918a" stroke-dasharray="3 3"/><line x1="${X(LNAV.i)}" x2="${X(LNAV.i)}" y1="0" y2="${H}" stroke="var(--acc)" stroke-width="2"/>`;s.innerHTML=o};draw();
 for(let i=0;i<path.length;i++){if(!ev[i]){ev[i]=await quickEv(path[i]);if(tok!==LB.tok)return;draw()}}const cur=LEV.get(LNAV.fen(LNAV.i));if(cur)labEval(cur)}
function setLbTab(t){LB.tab=t;$$('#lbTabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));LNAV.go(LNAV.i)}
$('#lbTabs').onclick=e=>{const b=e.target.closest('[data-t]');if(b)setLbTab(b.dataset.t)};
$('#lbShow').onchange=e=>{LB.show[e.target.dataset.s]=e.target.checked;LNAV.go(LNAV.i)};
$('#lbFlip').onclick=()=>{LB.flip=!LB.flip;LNAV.go(LNAV.i)};
$('#lbFenGo').onclick=()=>{const f=$('#lbFen').value.trim();try{const c=new Chess();if(!c.load(f))throw 0;openLab({fen:c.fen(),me:c.turn(),title:'Analysis board',sub:'Your position'})}catch(e){toast("That doesn't look like a valid FEN")}};
$('#lbReset').onclick=()=>openLab({fen:START,me:'w',title:'Analysis board',sub:'Play any moves; Stockfish explains every position.'});
$('#lbPanel').addEventListener('click',e=>{const b=e.target.closest('[data-lline]');if(!b)return;const fen=LNAV.fen(LNAV.i),a=LBA.get(fen);if(!a)return;const l=a.lines[+b.dataset.lline];if(!l)return;const j=b.dataset.lj;if(j!=null){const add=lineFrom(fen,l.pv.slice(0,+j+1));LNAV.set(LNAV.mv.slice(0,LNAV.i).concat(add),LB.root,LNAV.i+add.length);return}loadLine(LNAV.i,l.pv.slice(0,8))});
document.addEventListener('click',e=>{const b=e.target.closest('[data-lab],[data-labg]');if(!b)return;
 if(b.dataset.labg){const[gi,i]=b.dataset.labg.split(':').map(Number);const g=G[gi];const mine=(i%2?'b':'w')===g.me;openLab({fen:g.fens[i],me:g.me,played:g.mv[i].uci,cnt:1,opName:obName(g.fens.slice(0,i+1)),title:`Move ${Math.floor(i/2)+1}${i%2?'...':'.'} against ${g.oppName}`,sub:`${esc(g.fam)}, ${esc(g.date)}${mine?'':', your opponent\'s move'}`});return}
 const key=b.dataset.lab;const d=R&&R.drills.find(x=>x.key===key);const h=R&&R.habits.find(x=>x.key===key);const src=d||h;if(!src)return;
 const pl=d?Object.entries(d.played).sort((x,y)=>y[1]-x[1])[0]:null;const hit=d?d.hits.find(x=>x.g.mv[x.i].san===pl[0])||d.hits[0]:{g:h.top.games[0][0],i:h.top.games[0][1]};
 openLab({fen:src.fen,opName:obName(hit.g.fens.slice(0,hit.i+1)),me:src.me,played:hit.g.mv[hit.i].uci,cnt:d?pl[1]:h.top.n,title:`Move ${+src.fen.split(' ')[5]}${src.me==='b'?'...':'.'} as ${sideN(src.me)}`,sub:`${esc(hit.g.fam)}, ${d&&d.n>1||h?`reached in ${(d?d.n:h.n)} of your games`:gLink(hit.g,hit.i)}`})});
LNAV.set([],START,0);

$('#lbSpar').onclick=()=>{const fen=LNAV.fen(LNAV.i);const c=new Chess(fen);if(c.game_over())return toast('That position is already finished.');const nm=(prompt('Name this position (for your sparring list):',($('#lbTitle').textContent||'Position').slice(0,40))||'').trim();if(!nm)return;const L=LS.get('sppos',[]).filter(p=>p.fen!==fen);L.unshift({name:nm,fen});LS.set('sppos',L.slice(0,30));sparLines();location.hash='#spar';setTimeout(()=>{const o=[...$('#sLine').options].find(x=>x.value==='pos|0');if(o){$('#sLine').value='pos|0';$('#sLine').dispatchEvent(new Event('change'))}toast('Saved. You play '+(fen.split(' ')[1]==='w'?'White':'Black')+' from here; press Start.')},60)};
