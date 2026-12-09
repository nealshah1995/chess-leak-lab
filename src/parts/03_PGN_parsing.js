/* ---------- PGN parsing ---------- */
const FAMS=["Italian Game","Ruy Lopez","Sicilian Defense","French Defense","Caro-Kann Defense","Scandinavian Defense","Pirc Defense","Modern Defense","Alekhine Defense","Philidor Defense","Petrov's Defense","Russian Game","Scotch Game","Four Knights Game","Three Knights Opening","Vienna Game","King's Gambit","Bishop's Opening","Ponziani Opening","Center Game","Danish Gambit","Queen's Gambit Declined","Queen's Gambit Accepted","Queen's Gambit","Slav Defense","Semi-Slav Defense","London System","Jobava London System","Queen's Pawn Opening","Queen's Pawn Game","King's Indian Defense","King's Indian Attack","Nimzo-Indian Defense","Queen's Indian Defense","Bogo-Indian Defense","Old Indian Defense","Grunfeld Defense","Dutch Defense","Benoni Defense","Benko Gambit","English Opening","Reti Opening","Zukertort Opening","Bird Opening","King's Pawn Opening","King's Pawn Game","Owen Defense","Nimzowitsch Defense","Englund Gambit","Catalan Opening","Trompowsky Attack","Indian Defense","Indian Game","Colle System","Van't Kruijs Opening","Mieses Opening","Polish Opening","Grob Opening","Elephant Gambit","Latvian Gambit","Damiano Defense","Giuoco Piano","Two Knights Defense","Fried Liver Attack","Evans Gambit","Stafford Gambit","Closed Sicilian","Smith-Morra Gambit","Halloween Gambit","Hungarian Opening","Nimzo-Larsen Attack","Horwitz Defense","Scotch Gambit","Rat Defense","St. George Defense","Kadas Opening","Amar Opening","Barnes Opening","Saragossa Opening","Ware Opening","Sodium Attack","Clemenz Opening","Anderssen Opening","Durkin Opening"];
const ALIAS={"Giuoco Piano":"Italian Game","Two Knights Defense":"Italian Game","Fried Liver Attack":"Italian Game","Evans Gambit":"Italian Game","Russian Game":"Petrov's Defense","Stafford Gambit":"Petrov's Defense","Closed Sicilian":"Sicilian Defense","Smith-Morra Gambit":"Sicilian Defense","Halloween Gambit":"Four Knights Game","Scotch Gambit":"Scotch Game","Queen's Pawn Game":"Queen's Pawn Opening","King's Pawn Game":"King's Pawn Opening","Indian Game":"Indian Defense"};
const norm=s=>s.toLowerCase().replace(/[’']/g,'').replace(/-/g,' ').replace(/\s+/g,' ').trim();
const FAMN=FAMS.map(f=>[norm(f),f]).sort((a,b)=>b[0].length-a[0].length);
function famOf(name){const n=norm(name);for(const[k,f]of FAMN)if(n===k||n.startsWith(k+' ')||n.startsWith(k+':'))return ALIAS[f]||f;const w=name.split(/[:,]/)[0].trim().split(' ');return w.slice(0,3).join(' ')||'Unknown'}
function openingFrom(h){if(h.Opening&&h.Opening!=='?'){const full=h.Opening;return{open:full,fam:ALIAS[full.split(':')[0].trim()]||full.split(':')[0].trim()}}
 if(h.ECOUrl){const slug=decodeURIComponent(h.ECOUrl.split('/openings/')[1]||'');const ws=[];for(const w of slug.split('-')){if(/^\d/.test(w)||/\.\.?\./.test(w))break;ws.push(w)}const full=ws.join(' ')||h.ECO||'Unknown';return{open:full,fam:famOf(full)}}
 return{open:h.ECO?'ECO '+h.ECO:'Unknown',fam:h.ECO?'ECO '+h.ECO[0]+'xx':'Unknown'}}
function speedOf(tc){if(!tc||tc==='-'||tc.includes('/'))return'daily';const[b,i]=tc.split('+').map(Number);const est=(b||0)+40*(i||0);return est<179?'bullet':est<479?'blitz':est<1500?'rapid':'daily'}
function parsePGN(text){const out=[];for(const chunk of text.replace(/\r/g,'').split(/\n(?=\[Event )/)){if(!chunk.includes('['))continue;const h={};chunk.replace(/\[(\w+)\s+"((?:[^"\\]|\\.)*)"\]/g,(_,k,v)=>{h[k]=v;return''});
 if((h.Variant&&h.Variant!=='Standard')||h.FEN)continue;
 const mt=chunk.replace(/\[(\w+)\s+"((?:[^"\\]|\\.)*)"\]/g,'');const san=[],clk=[];
 for(const t of mt.match(/\{[^}]*\}|\([^)]*\)|\S+/g)||[]){if(t[0]==='{'){const m=t.match(/%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)/);if(m&&san.length)clk[san.length-1]=+m[1]*3600+ +m[2]*60+ +m[3];continue}
  if(t[0]==='('||t[0]==='$'||/^\d+\.+$/.test(t)||/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t))continue;const s=t.replace(/^\d+\.+/,'').replace(/[!?]+$/,'');if(s)san.push(s)}
 if(san.length<2)continue;const link=h.Link||(/^https?:/.test(h.Site||'')?h.Site:'');const site=/lichess/.test(link+h.Site)?'lichess':'chesscom';
 const tc=h.TimeControl||'';const base=parseInt(tc)||0;const inc=+(tc.split('+')[1]||0)||0;
 out.push({id:(link.match(/([A-Za-z0-9]+)\/?$/)||[])[1]||(h.White+h.Black+h.UTCDate+h.UTCTime),url:link,site,white:h.White||'?',black:h.Black||'?',we:+h.WhiteElo||0,be:+h.BlackElo||0,result:h.Result,date:(h.UTCDate||h.Date||'').replace(/\./g,'-'),speed:speedOf(tc),base,inc,ts:Date.parse((h.UTCDate||h.Date||'').replace(/\./g,'-')+'T'+(h.UTCTime||'12:00:00')+'Z')||0,...openingFrom(h),term:h.Termination||'',san,clk})}
 return out}

// Make the move written as SAN on a chess.js game, quickly. chess.js's own SAN parser works out the SAN of every legal move to find the one meant, which made replaying a few thousand games (and the opening book) slow.
// Here the from and to squares come from simple piece geometry, chess.js makes the move, and the SAN it reports is checked against what was asked for. Anything that does not match exactly goes to the slow parser, so the result is always the one chess.js would give.
const SAN_K=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]],SAN_N=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
function sanMove(c,san){const s=san.replace(/[+#!?]+$/,''),slow=()=>c.move(san,{sloppy:true}),us=c.turn(),fin=x=>{if(!x)return null;if(x.san.replace(/[+#]+$/,'')===s)return x;c.undo();return null};
 if(s==='O-O'||s==='O-O-O'){const r=us==='w'?'1':'8';return fin(c.move({from:'e'+r,to:(s==='O-O'?'g':'c')+r}))||slow()}
 const t=/^([KQRBN])?([a-h])?([1-8])?x?([a-h])([1-8])(?:=([QRBN]))?$/.exec(s);if(!t)return slow();
 const[,pc,hf,hr,tf,trk,pr]=t,to=tf+trk,F=tf.charCodeAt(0)-97,Rk=+trk;
 if(!pc){const d=us==='w'?1:-1;let from;if(hf&&hf!==tf)from=hf+(Rk-d);else{const one=tf+(Rk-d),p=one[1]>='1'&&one[1]<='8'&&one.length===2?c.get(one):null;from=p&&p.type==='p'&&p.color===us?one:tf+(Rk-2*d)}
  if(!/^[a-h][1-8]$/.test(from))return slow();return fin(c.move(pr?{from,to,promotion:pr.toLowerCase()}:{from,to}))||slow()}
 const type=pc.toLowerCase(),sq=(f,r)=>f<0||f>7||r<1||r>8?null:String.fromCharCode(97+f)+r,cands=[];
 if(type==='n'||type==='k'){for(const[df,dr]of type==='n'?SAN_N:SAN_K){const q=sq(F+df,Rk+dr),p=q&&c.get(q);if(p&&p.type===type&&p.color===us)cands.push(q)}}
 else for(const[df,dr]of SAN_K){if(type==='b'&&!(df&&dr))continue;if(type==='r'&&df&&dr)continue;for(let k=1;k<8;k++){const q=sq(F+df*k,Rk+dr*k);if(!q)break;const p=c.get(q);if(!p)continue;if(p.type===type&&p.color===us)cands.push(q);break}}
 for(const from of cands){if((hf&&from[0]!==hf)||(hr&&from[1]!==hr))continue;const x=c.move({from,to});if(!x)continue;if(x.san.replace(/[+#]+$/,'')===s)return x;c.undo()}
 return slow()}
