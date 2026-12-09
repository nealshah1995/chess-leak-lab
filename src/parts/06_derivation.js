/* ---------- derivation ---------- */
function pieceCount(f){const b=f.split(' ')[0];const c={w:{q:0,r:0,b:0,n:0,p:0},b:{q:0,r:0,b:0,n:0,p:0}};for(const ch of b){const l=ch.toLowerCase();if('qrbnp'.includes(l))c[ch===l?'b':'w'][l]++}return c}
function phaseOf(f,ply){const c=pieceCount(f);const pcs=c.w.q+c.w.r+c.w.b+c.w.n+c.b.q+c.b.r+c.b.b+c.b.n;if(pcs<=6)return'end';if(ply<24)return'open';return'mid'}
function egType(f){const c=pieceCount(f);const has=t=>c.w[t]+c.b[t];const q=has('q'),r=has('r'),m=has('b')+has('n');
 if(!q&&!r&&!m)return'King and pawn';if(q&&!r&&!m)return'Queen endgame';if(r&&!q&&!m)return'Rook endgame';if(m&&!q&&!r)return'Minor piece endgame';if(r&&m&&!q)return(c.w.r===c.b.r&&c.w.b+c.w.n===c.b.b+c.b.n)?'Rook + minor piece':'Rook vs minor piece';return'Queen + other pieces'}
const PH={open:'Opening',mid:'Middlegame',end:'Endgame'};
// A property that is computed on first read and then kept.
function lazyP(o,k,f){Object.defineProperty(o,k,{configurable:true,enumerable:true,get(){const v=f();Object.defineProperty(o,k,{value:v,writable:true,configurable:true,enumerable:true});return v}})}
function uciSan(fen,u){if(!u)return'';const c=new Chess(fen);const m=c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});return m?m.san:u}
function pvSan(fen,pv){const c=new Chess(fen),out=[];for(const u of pv||[]){const m=c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(!m)break;out.push(m.san)}return out}
function motifOf(g,i,a,b,phase){const sg=g.me==='w'?1:-1;
 if(b.mt&&b.mt*sg<0&&!(a.mt&&a.mt*sg<0))return'Walked into mate';
 if(a.mt&&a.mt*sg>0&&!(b.mt&&b.mt*sg>0))return'Missed a mate';
 const c=new Chess(g.fens[i+1]);const r=b.b&&c.move({from:b.b.slice(0,2),to:b.b.slice(2,4),promotion:b.b[4]||'q'});
 if(r&&r.captured&&VAL[r.captured]>=3)return g.mv[i].cap&&VAL[g.mv[i].cap]>=VAL[r.captured]?'Miscalculated a trade':'Hung a piece';
 const c2=new Chess(g.fens[i]);const bm=a.b&&c2.move({from:a.b.slice(0,2),to:a.b.slice(2,4),promotion:a.b[4]||'q'});
 if(bm&&(bm.captured||/[+#]/.test(bm.san))&&!g.mv[i].cap)return'Missed a tactic';
 if(r&&(r.captured||/[+#]/.test(r.san)))return'Missed their threat';
 return phase==='end'?'Endgame technique':'Slow or planless move'}
function derive(g){const th=SENS[S.sens],sg=g.me==='w'?1:-1,out=[];
 for(let i=g.me==='w'?0:1;i<g.mv.length;i+=2){const a=g.ev[i],b=g.ev[i+1];if(!a||!b)continue;
  const wb=wp(a.c*sg),wa=wp(b.c*sg);let drop=Math.max(0,wb-wa);if(a.b===g.mv[i].uci)drop=0;
  const cls=drop>=th[2]?'b':drop>=th[1]?'m':drop>=th[0]?'i':'';const ph=phaseOf(g.fens[i],i);
  const prev=i>=2?g.clk[i-2]:null;const low=prev!=null&&g.base>0&&prev<Math.max(15,g.base*.1);
  out.push({i,drop,acc:moveAcc(drop),cpl:Math.max(0,clampC(a.c*sg)-clampC(b.c*sg))*(drop?1:0),cls,ph,low,wb,mot:cls?motifOf(g,i,a,b,ph):''})}
 return out}
// derive(g), kept on the game until its analysis or the mistake thresholds change, so rebuilding the report does not redo every game.
function deriveC(g){const sig=S.sens+':'+g.ev.length;if(g.ms&&g.msE===g.ev&&g.msS===sig)return g.ms;g.msE=g.ev;g.msS=sig;return g.ms=derive(g)}
const grpOf=g=>S.grp==='fam'?g.fam:g.open;

