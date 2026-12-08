/* ---------- settings ---------- */
const saved=LS.get('settings',null);
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const parseYmd=(v,end)=>{if(!v)return 0;const[y,m,d]=v.split('-').map(Number);return end?new Date(y,m-1,d,23,59,59).getTime():new Date(y,m-1,d).getTime()};
function presetDates(p){const t=new Date();if(p==='all')return['',''];if(p==='custom')return null;if(p==='ytd')return[ymd(new Date(t.getFullYear(),0,1)),ymd(t)];const f=new Date(t);f.setDate(f.getDate()-(+p));return[ymd(f),ymd(t)]}
function readSettings(){const s=_read();if(!s.all&&!s.anAll&&s.nAn>s.n){s.n=Math.min(10000,s.nAn);$('#nGames').value=s.n}return s}
function _read(){const v=id=>$(id).value;return{site:$('input[name=site]:checked').value,user:v('#user').trim(),pre:v('#dPre'),from:v('#dFrom'),to:v('#dTo'),n:Math.min(10000,Math.max(5,+v('#nGames')||500)),all:$('#allRange').checked,
 tc:$$('input[name=tc]:checked').map(x=>x.value),rated:$('#rated').checked,color:v('#fColor'),res:v('#fRes'),omin:+v('#fOmin')||0,omax:+v('#fOmax')||0,gap:v('#fGap'),minMoves:+v('#fMin')||0,opTxt:v('#fOp').trim(),
 nAn:Math.max(1,+v('#nAn')||100),anAll:$('#anAll').checked,order:v('#anOrder'),scope:+v('#anScope')||0,thr:+v('#anThr')||0,depth:+v('#depth'),eng:($('input[name=eng]:checked')||{}).value||'auto',redo:!!($('#anRedo')&&$('#anRedo').checked),sens:v('#sens'),grp:v('#grp'),focus:$$('input[name=focus]:checked').map(x=>x.value)}}
function applySettings(s){if(!s)return;const set=(id,val)=>{if(val!=null&&$(id))$(id).value=val};$(`input[name=site][value=${s.site}]`)&&($(`input[name=site][value=${s.site}]`).checked=true);set('#user',s.user||'');set('#dPre',s.pre||'365');set('#nGames',s.n);$('#allRange').checked=!!s.all;
 $$('input[name=tc]').forEach(x=>x.checked=s.tc.includes(x.value));$('#rated').checked=s.rated;set('#fColor',s.color||'any');set('#fRes',s.res||'any');set('#fOmin',s.omin||'');set('#fOmax',s.omax||'');set('#fGap',s.gap||'any');set('#fMin',s.minMoves??10);set('#fOp',s.opTxt||'');
 set('#nAn',s.nAn);$('#anAll').checked=!!s.anAll;set('#anOrder',s.order||'new');set('#anScope',s.scope||0);set('#anThr',s.thr||0);set('#depth',s.depth);set('#sens',s.sens);set('#grp',s.grp);$$('input[name=focus]').forEach(x=>x.checked=s.focus.includes(x.value));
 const pd=presetDates(s.pre||'365');if(pd){$('#dFrom').value=pd[0];$('#dTo').value=pd[1]}else{set('#dFrom',s.from);set('#dTo',s.to)}}
if(saved&&saved.pre===undefined){saved.n=Math.max(saved.n||0,500);saved.nAn=Math.max(saved.nAn||0,100)}
applySettings(Object.assign({site:'chesscom',user:'nealshah99',pre:'365',n:500,all:false,tc:['blitz','rapid'],rated:true,color:'any',res:'any',omin:0,omax:0,gap:'any',minMoves:10,opTxt:'',nAn:100,anAll:false,order:'new',scope:0,thr:0,depth:10,sens:'standard',grp:'fam',focus:['open','mid','end','rep','tac','time']},saved||{}));
let S=readSettings();
$('#dPre').onchange=()=>{const pd=presetDates($('#dPre').value);if(pd){$('#dFrom').value=pd[0];$('#dTo').value=pd[1]}upd()};
$('#dFrom').onchange=$('#dTo').onchange=()=>{$('#dPre').value='custom';upd()};
$('#allRange').onchange=()=>{$('#nGames').disabled=$('#allRange').checked;upd()};$('#nGames').disabled=$('#allRange').checked;
$('#anAll').onchange=()=>{$('#nAn').disabled=$('#anAll').checked;upd()};$('#nAn').disabled=$('#anAll').checked;
const threads=()=>S.thr||Math.max(1,Math.min(6,(navigator.hardwareConcurrency||2)-1));
const poolSize=()=>Math.min(threads(),(engDef(engPick()||'sf17l')||{}).pool||99);
function upd(){S=readSettings();const pulled=G.length||(S.all?null:S.n);let n=S.anAll?pulled:Math.min(S.nAn,pulled||S.nAn);let saved=0;if(G.length){const pk=pickForAnalysis();saved=S.redo?0:pk.filter(g=>hasCached(g)).length;n=pk.length-saved}const per=engMs(engPick()||'sf17l',S.depth)/1000;const plies=S.scope||75;
 const want=S.anAll?null:S.nAn;const short=G.length&&want&&want>G.length;const sec=n?n*plies*per/poolSize():0;const t=sec<90?`${Math.max(1,Math.round(sec))} seconds`:sec<5400?`${Math.round(sec/60)} minutes`:`${(sec/3600).toFixed(1)} hours`;
 $('#est').textContent=n||saved?`${saved?`${fmt(saved)} already analyzed and saved. `:''}${n?`${engLabel(engDef(engPick()||'sf17l'))} will analyze ${fmt(n)} ${S.redo?'':'new '}game${n>1?'s':''}${G.length?` of the ${fmt(G.length)} pulled`:''} with ${poolSize()} engine${poolSize()>1?'s':''} in parallel: roughly ${t}. You can stop and resume any time.`:'Nothing new to analyze.'}${short?` Only ${fmt(G.length)} games matched your date range and filters, so that's the most it can analyze. Press the button again after widening the dates, raising the pull limit or ticking “Every game in the date range” to get more.`:''}`:'Stockfish will analyze every game in the range once they are pulled.'}
$('#setup').addEventListener('change',e=>{if(e.target.closest('fieldset'))upd()});$('#setup').addEventListener('input',e=>{if(e.target.type==='number')upd()});
$('#sens').onchange=$('#grp').onchange=()=>{S=readSettings();LS.set('settings',S);if(G.length)renderAll()};
$$('input[name=focus]').forEach(x=>x.onchange=()=>{S=readSettings();LS.set('settings',S);applyFocus();if(G.length)renderAll()});
function applyFocus(){$$('.snav a[data-f]').forEach(a=>a.hidden=!S.focus.includes(a.dataset.f))}
applyFocus();
/* which games pass the filters */
function keepGame(p,s){const u=(s.user||'').toLowerCase();const me=p.white.toLowerCase()===u?'w':p.black.toLowerCase()===u?'b':null;if(u&&!me)return false;
 const f=parseYmd(s.from),t=parseYmd(s.to,true);if(p.ts&&f&&p.ts<f)return false;if(p.ts&&t&&p.ts>t)return false;
 if(!s.tc.includes(p.speed==='classical'?'daily':p.speed))return false;
 if(p.san.length<s.minMoves*2)return false;
 if(s.opTxt&&!(p.open+' '+p.fam).toLowerCase().includes(s.opTxt.toLowerCase()))return false;
 if(!me)return true;
 if(s.color!=='any'&&me!==s.color)return false;
 const r=p.result==='1/2-1/2'?'D':(p.result==='1-0')===(me==='w')?'W':'L';if(s.res!=='any'&&!s.res.includes(r))return false;
 const my=me==='w'?p.we:p.be,op=me==='w'?p.be:p.we;if(s.omin&&op&&op<s.omin)return false;if(s.omax&&op&&op>s.omax)return false;
 if(my&&op){if(s.gap==='str'&&op<my+25)return false;if(s.gap==='weak'&&op>my-25)return false;if(s.gap==='even'&&Math.abs(op-my)>100)return false}
 return true}
const fetchSig=s=>JSON.stringify([s.site,s.user.toLowerCase(),s.from,s.to,s.all?'all':s.n,s.tc,s.rated,s.color,s.res,s.omin,s.omax,s.gap,s.minMoves,s.opTxt]);
function pickForAnalysis(){let list=G.slice().sort((a,b)=>b.ts-a.ts);const n=S.anAll?list.length:Math.min(S.nAn,list.length);
 if(S.order==='old')list.reverse();
 else if(S.order==='loss'){const rk={L:0,D:1,W:2};list.sort((a,b)=>rk[a.res]-rk[b.res]||b.ts-a.ts)}
 else if(S.order==='spread'&&n<list.length){const step=list.length/n;list=Array.from({length:n},(_,i)=>list[Math.floor(i*step+step/2)])}
 else if(S.order==='rand'){let seed=list.length*7919+n;const r=()=>(seed=(seed*16807)%2147483647)/2147483647;for(let i=list.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[list[i],list[j]]=[list[j],list[i]]}}
 return list.slice(0,n)}
