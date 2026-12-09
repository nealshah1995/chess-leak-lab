/* ---------- report computation ---------- */
let R=null;
function compute(){const GV=G.filter(ofOk);const A=GV.filter(g=>g.ev);const tot={W:0,D:0,L:0};GV.forEach(g=>tot[g.res]++);
 const ph={open:{n:0,acc:0,cpl:0,i:0,m:0,b:0},mid:{n:0,acc:0,cpl:0,i:0,m:0,b:0},end:{n:0,acc:0,cpl:0,i:0,m:0,b:0}};
 const byMove=[];const mot={};const motPh={};const time={low:{n:0,e:0},ok:{n:0,e:0}};const drills=new Map();const visits=new Map();
 const eg={};const conv={win:{n:0,s:0},eq:{n:0,s:0},lose:{n:0,s:0}};const op={};
 for(const g of GV){const k=g.me+'|'+grpOf(g);(op[k]=op[k]||{me:g.me,name:grpOf(g),n:0,W:0,D:0,L:0,an:0,oacc:0,on:0,oerr:0,first:[],exit:0,exitN:0,games:[]});const o=op[k];o.n++;o[g.res]++;o.games.push(g)}
 for(const g of A){const M=deriveC(g);const sg=g.me==='w'?1:-1;const o=op[g.me+'|'+grpOf(g)];o.an++;let firstErr=null;
  for(const m of M){const P=ph[m.ph];P.n++;P.acc+=m.acc;P.cpl+=m.cpl;if(m.cls)P[m.cls]++;
   const mn=Math.min(50,Math.floor(m.i/2)+1);(byMove[mn]=byMove[mn]||{n:0,e:0,ph:{}});byMove[mn].n++;if(m.cls==='m'||m.cls==='b'){byMove[mn].e++;byMove[mn].ph[m.ph]=(byMove[mn].ph[m.ph]||0)+1}
   if(m.ph==='open'){o.on++;o.oacc+=m.acc;if(m.cls==='m'||m.cls==='b')o.oerr++}
   if((m.cls==='m'||m.cls==='b')&&firstErr==null)firstErr=Math.floor(m.i/2)+1;
   const tb=m.low?time.low:time.ok;tb.n++;if(m.cls==='m'||m.cls==='b')tb.e++;
   if(m.cls==='m'||m.cls==='b'){mot[m.mot]=(mot[m.mot]||0)+1;(motPh[m.ph]=motPh[m.ph]||{})[m.mot]=(motPh[m.ph][m.mot]||0)+1}
   const key=keyOf(g.fens[m.i]);let v=visits.get(key);if(!v){v={key,fen:g.fens[m.i],me:g.me,moves:{},n:0};visits.set(key,v)}v.n++;const sm=g.mv[m.i].san;(v.moves[sm]=v.moves[sm]||{n:0,drop:0,games:[]});v.moves[sm].n++;v.moves[sm].drop+=m.drop;v.moves[sm].games.push([g,m.i]);
   if(m.cls){let d=drills.get(key);const a=g.ev[m.i];if(!d){d={key,fen:g.fens[m.i],me:g.me,best:a.b,bestC:a.c,pv:a.pv,played:{},hits:[],drop:0,worst:'i',ph:m.ph,eg:m.ph==='end'?egType(g.fens[m.i]):'',mot:m.mot,grp:grpOf(g),fam:g.fam,ply:m.i};drills.set(key,d)}
    d.hits.push({g,i:m.i,drop:m.drop,cls:m.cls});d.drop=Math.max(d.drop,m.drop);if('ibm'.indexOf(m.cls)>'ibm'.indexOf(d.worst)||(m.cls==='b'))d.worst=m.cls==='b'?'b':(d.worst==='b'?'b':m.cls);d.played[sm]=(d.played[sm]||0)+1}}
  if(firstErr!=null&&firstErr<=20)o.first.push(firstErr);
  const xi=Math.min(24,g.ev.length-1);o.exit+=wp(g.ev[xi].c*sg);o.exitN++;
  const ei=M.find(m=>m.ph==='end');if(ei){const t=egType(g.fens[ei.i]);const e=(eg[t]=eg[t]||{n:0,s:0,acc:0,mn:0,err:0});e.n++;e.s+=g.res==='W'?1:g.res==='D'?.5:0;
   for(const m of M)if(m.ph==='end'){e.acc+=m.acc;e.mn++;if(m.cls==='m'||m.cls==='b')e.err++}
   const w=wp(g.ev[ei.i].c*sg);const cb=w>=75?conv.win:w<=25?conv.lose:w>=35&&w<=65?conv.eq:null;if(cb){cb.n++;cb.s+=g.res==='W'?1:g.res==='D'?.5:0}}}
 // The move names of a drill are worked out the first time it is shown. Doing it for every drill here was most of the time this function took.
 for(const d of drills.values()){d.n=d.hits.length;lazyP(d,'bestSan',()=>uciSan(d.fen,d.best));lazyP(d,'pvSan',()=>pvSan(d.fen,d.pv))}
 const habits=[...visits.values()].map(v=>{const e=Object.entries(v.moves).map(([san,x])=>({san,n:x.n,avg:x.drop/x.n,games:x.games})).sort((a,b)=>b.n*b.avg-a.n*a.avg);return{...v,top:e[0]}}).filter(v=>v.top&&v.top.n>=2&&v.top.avg>=SENS[S.sens][0]).sort((a,b)=>b.top.n*b.top.avg-a.top.n*a.top.avg);
 R={A,tot,ph,byMove,mot,motPh,time,drills:[...drills.values()],habits,eg,conv,op:Object.values(op),moves:A.reduce((s,g)=>s+g.ms.length,0),GV};
 R.th=computeThemes(A);R.thKey=R.th.key;R.thAll=OF.v!=='all'?computeThemes(G.filter(g=>g.ev)):null;R.pun=buildPun(A);
 return R}

