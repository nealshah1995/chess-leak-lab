/* ---------- fetching ---------- */
let G=[],stopFlag=false,CHESS_OK=false;
async function fetchChesscom(u,o,prog){const r=await fetch(`https://api.chess.com/pub/player/${encodeURIComponent(u.toLowerCase())}/games/archives`);
 if(r.status===404)throw new Error(`Chess.com has no player named “${u}”.`);if(!r.ok)throw new Error('Chess.com answered with error '+r.status);
 const{archives=[]}=await r.json();const out=[];const lim=o.all?Infinity:o.n;const ym=v=>v?+v.slice(0,7).replace('-',''):0;const fY=ym(o.from),tY=ym(o.to);let seen=0,months=0;
 const list=archives.slice().reverse().filter(url=>{const m=url.match(/(\d{4})\/(\d{2})$/);const k=m?+(m[1]+m[2]):0;return(!tY||k<=tY)&&(!fY||k>=fY)});
 for(const url of list){if(stopFlag)break;months++;prog(`Downloading ${url.slice(-7).replace('/','-')} (month ${months} of up to ${list.length}), ${fmt(out.length)} matching games of ${fmt(seen)} checked`,o.all?months/list.length:out.length/lim);
  let m=null;for(let t=0;t<3&&!m;t++){try{const mr=await fetch(url);if(mr.status===429){await new Promise(z=>setTimeout(z,1500));continue}if(mr.ok)m=await mr.json();else break}catch(e){if(t===2)throw e}}if(!m)continue;
  const gs=(m.games||[]).filter(g=>g.rules==='chess'&&g.pgn&&(!o.rated||g.rated)).sort((a,b)=>b.end_time-a.end_time);
  for(const g of gs){seen++;const p=parsePGN(g.pgn)[0];if(!p)continue;p.url=g.url||p.url;p.speed=g.time_class;if(!p.ts)p.ts=g.end_time*1000;if(keepGame(p,o))out.push(p);if(out.length>=lim)break}
  if(out.length>=lim)break}
 return out}
async function fetchLichess(u,o,prog){const pt=[...new Set(o.tc.flatMap(t=>t==='daily'?['classical','correspondence']:[t]))].join(',');
 const post=o.res!=='any'||o.omin||o.omax||o.gap!=='any'||o.minMoves||o.opTxt;const max=o.all?0:Math.min(10000,post?o.n*3:o.n);const f=parseYmd(o.from),t=parseYmd(o.to,true);
 const url=`https://lichess.org/api/games/user/${encodeURIComponent(u)}?perfType=${pt}&clocks=true&opening=true${max?'&max='+max:''}${o.rated?'&rated=true':''}${f?'&since='+f:''}${t?'&until='+t:''}${o.color!=='any'?'&color='+(o.color==='w'?'white':'black'):''}`;
 if(!liOk())throw new Error('Lichess asked for a short pause. Wait a minute and try again.');const r=liSaw(await fetch(url,{headers:{Accept:'application/x-chess-pgn'}}));if(r.status===404)throw new Error(`Lichess has no player named “${u}”.`);if(r.status===429)throw new Error('Lichess is rate-limiting requests. Wait a minute and try again.');if(!r.ok)throw new Error('Lichess answered with error '+r.status);
 let txt='';if(r.body&&r.body.getReader){const rd=r.body.getReader(),dec=new TextDecoder();let n=0;for(;;){const{done,value}=await rd.read();if(done)break;const ch=dec.decode(value,{stream:true});txt+=ch;n+=(ch.match(/\[Event /g)||[]).length;prog(`Downloading from Lichess: ${fmt(n)} games`,max?n/max:.5);if(stopFlag){try{rd.cancel()}catch(e){}break}}}else txt=await r.text();
 const out=parsePGN(txt).map(g=>(g.site='lichess',g)).filter(g=>keepGame(g,o));return o.all?out:out.slice(0,o.n)}

function prepGames(raw,user){let u=(user||'').toLowerCase();
 if(!u){const c={};for(const g of raw){c[g.white.toLowerCase()]=(c[g.white.toLowerCase()]||0)+1;c[g.black.toLowerCase()]=(c[g.black.toLowerCase()]||0)+1}u=Object.entries(c).sort((a,b)=>b[1]-a[1])[0]?.[0]||''}
 const out=[];for(const g of raw){const me=g.white.toLowerCase()===u?'w':g.black.toLowerCase()===u?'b':null;if(!me)continue;
  const c=new Chess();const fens=[c.fen()],mv=[];for(const s of g.san){const m=c.move(s,{sloppy:true});if(!m)break;mv.push({san:m.san,uci:m.from+m.to+(m.promotion||''),cap:m.captured||'',from:m.from,to:m.to});fens.push(c.fen())}
  if(mv.length<2)continue;const res=g.result==='1/2-1/2'?'D':(g.result==='1-0')===(me==='w')?'W':'L';
  out.push({...g,me,res,my:me==='w'?g.we:g.be,opp:me==='w'?g.be:g.we,oppName:me==='w'?g.black:g.white,mv,fens,end:c.in_checkmate()?'mate':(c.in_stalemate()||c.in_draw())?'draw':'',ev:null})}
 return{games:out,user:u}}

