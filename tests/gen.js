const {Chess}=require('/home/claude/pkgs/x_chess.js-0.10.3/package/chess.js');
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const lines={
 bPhil:['e4','e5','Nf3','d6','d4','Bg4','dxe5','Bxf3','Qxf3','dxe5','Bc4','Nf6','Qb3'],
 bItal:['e4','e5','Nf3','Nc6','Bc4','Nf6','Ng5','d5','exd5','Nxd5','Nxf7'],
 wSic:['e4','c5','Nf3','d6','d4','cxd4','Nxd4','Nf6','Nc3','a6','Bc4','e5','Nf5'],
 wFr:['e4','e6','d4','d5','e5','c5','c3','Nc6','Nf3','Qb6','Bd3','cxd4','cxd4'],
};
const eco={bPhil:'Philidor-Defense-3.d4-Bg4',bItal:'Italian-Game-Two-Knights-Defense-Fried-Liver-Attack',wSic:'Sicilian-Defense-Najdorf-Variation-6.Bc4',wFr:'French-Defense-Advance-Variation'};
const months={};const keys=Object.keys(lines);
for(let k=0;k<300;k++){const L=keys[k%4];const meW=L[0]==='w';const c=new Chess();let pgnm='';let t=180;let i=0;
 for(const s of lines[L]){c.move(s)}
 while(!c.game_over()&&c.history().length<70){const ms=c.moves({verbose:true});const cap=ms.filter(m=>m.captured);const m=(cap.length&&rnd()<.6)?cap[Math.floor(rnd()*cap.length)]:ms[Math.floor(rnd()*ms.length)];c.move(m)}
 const h=c.history();let mv='';h.forEach((s,j)=>{t-=1+rnd()*5;mv+=(j%2===0?(j/2+1)+'. ':(Math.floor(j/2)+1)+'... ')+s+` {[%clk 0:0${Math.floor(Math.max(0,t)/60)}:${String(Math.floor(Math.max(0,t)%60)).padStart(2,'0')}]} `});
 const r=c.in_checkmate()?(c.turn()==='w'?'0-1':'1-0'):(rnd()<.5?'1-0':'0-1');
 const me='nealshah99',opp='opp'+k;const W=meW?me:opp,B=meW?opp:me;const mi=3+Math.floor(k/30);const mon='2026/'+String(mi).padStart(2,'0');const end=Date.UTC(2026,mi-1,1+k%28,12)/1000;
 const pgn=`[Event "Live Chess"]\n[Site "Chess.com"]\n[Date "2026.${String(mi).padStart(2,"0")}.${String(1+k%28).padStart(2,"0")}"]\n[White "${W}"]\n[Black "${B}"]\n[Result "${r}"]\n[ECO "C41"]\n[ECOUrl "https://www.chess.com/openings/${eco[L]}"]\n[WhiteElo "1500"]\n[BlackElo "1510"]\n[TimeControl "180"]\n[UTCDate "2026.${String(mi).padStart(2,"0")}.${String(1+k%28).padStart(2,"0")}"]\n[UTCTime "12:00:00"]\n[Link "https://www.chess.com/game/live/${1000+k}"]\n\n${mv}${r}\n`;
 (months[mon]=months[mon]||[]).push({url:`https://www.chess.com/game/live/${1000+k}`,pgn,time_class:'blitz',rules:'chess',rated:true,end_time:end});}
require('fs').writeFileSync('archives.json',JSON.stringify({archives:Object.keys(months).sort().map(m=>'https://api.chess.com/pub/player/nealshah99/games/'+m)}));
for(const m in months)require('fs').writeFileSync(m.replace('/','-')+'.json',JSON.stringify({games:months[m]}));
console.log(Object.keys(months).map(m=>m+':'+months[m].length));
