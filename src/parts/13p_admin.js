
/* ---------- usage figures, and the owner's admin page (#admin) ---------- */
// What is recorded, in Firestore, readable only by the owner (the rules are in CLAUDE.md; the owner's email lives in the rules, never in this code):
//  daily/{day}  totals for everyone, signed in or not: counters only, nothing that identifies a visitor. day is the number of days since 1970 (UTC).
//  usage/{uid}  one small flat document per account: name, email, chess username, first and last visit, visits, time, games.
// A browser that asks not to be tracked (Global Privacy Control or Do Not Track) sends no daily counters.
// Figures wait in localStorage (cll.ut, device-only) and go out in one write shortly after a visit starts, every UT_EVERY, and when the tab is hidden. If the rules refuse a write, nothing more is sent for UT_DENY.
const UT_EVERY=300000,UT_FIRST=8000,UT_IDLE=120000,UT_VISIT=1800000,UT_DENY=36e5;
const UT_PG={home:'home',setup:'setup',overview:'leaks',progress:'prog',stats:'stats',patterns:'patt',games:'games',openings:'open',oex:'open',repertoire:'open',spar:'open',phases:'mid',endgames:'end',eplay:'end',tactics:'tac',lpz:'tac',scan:'tac',train:'train',repeats:'train',lab:'lab',videos:'vid',about:'info',privacy:'info'};
const UT_MAX={s:1800,g:500},UT={o:null,busy:false,act:Date.now(),saved:0};
const utQuiet=()=>navigator.globalPrivacyControl===true||navigator.doNotTrack==='1';
const utPhone=()=>{try{return matchMedia('(max-width:700px)').matches}catch(e){return false}};
// Where a visit came from, as one of five buckets. The address itself is never kept.
function utRef(){let h='';try{h=new URL(document.referrer).hostname.toLowerCase()}catch(e){}if(!h||h===location.hostname)return'';
 return/(^|\.)(google|bing|duckduckgo|yahoo|ecosia|brave|yandex|baidu)\./.test(h)?'rs':/(^|\.)(chess\.com|lichess\.org)$/.test(h)?'rc':/(^|\.)reddit\.com$/.test(h)?'rr':/(^|\.)(x\.com|twitter\.com|t\.co|facebook\.com|instagram\.com|youtube\.com|youtu\.be|tiktok\.com|discord\.com|linkedin\.com|threads\.net)$/.test(h)?'ro':'rx'}
function utSave(){if(UT.o){UT.saved=Date.now();LS.set('ut',UT.o)}}
// k is a daily counter. Visits, time and games are also kept for the account (o.a), and sent if someone is signed in when they go out.
function utBump(k,n){const o=UT.o;if(!o)return;n=n||1;o.p[k]=(o.p[k]||0)+n;if(k==='v'||k==='s'||k==='g')o.a[k]=(o.a[k]||0)+n}
function utPage(){const k=UT_PG[(location.hash||'').slice(1)||'setup'];if(k&&k!==UT.pg){UT.pg=k;utBump('p_'+k)}}
// A visit starts when the page is opened or used again after UT_VISIT without activity.
function utVisit(first){const o=UT.o,now=Date.now(),day=Math.floor(now/864e5);
 if(!o.last||now-o.last>UT_VISIT){utBump('v');if(utPhone())utBump('m');const r=first?utRef():'';if(r)utBump(r)}
 if(o.day!==day){o.day=day;utBump('u');o.a.ad=(o.a.ad||0)+1}
 if(!o.first){o.first=now;utBump('n')}o.last=now}
function utStart(){if(!CL.on||UT.o)return;const o=LS.get('ut',null)||{};o.p=o.p||{};o.a=o.a||{};UT.o=o;utVisit(true);utSave();setTimeout(utPage,1500);
 const act=()=>{UT.act=Date.now()};for(const ev of['pointerdown','keydown','scroll','touchstart'])addEventListener(ev,act,{passive:true,capture:true});
 addEventListener('hashchange',utPage);
 setInterval(()=>{const t=Date.now();if(document.visibilityState!=='visible'||(t-UT.act>UT_IDLE&&!ANL.on))return;utVisit();utBump('s',5);if(t-UT.saved>20000)utSave()},5000);
 setInterval(()=>{if(document.visibilityState==='visible')utFlush()},UT_EVERY);setTimeout(utFlush,UT_FIRST);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){utSave();utFlush(true)}})}
// leaving: the tab is being hidden. sign: someone has just signed in, so their usage document is written even with nothing new to add.
// While the rules refuse a write (a copy of the site whose project has not been given firestore.rules yet), what is waiting is kept but held to one write's worth.
async function utFlush(leaving,sign){const o=UT.o;if(!o||UT.busy||!CL.db||!CL.fs)return;const now=Date.now(),day=Math.floor(now/864e5),F=CL.fs,u=CL.user,no=e=>/permission-denied|unauthenticated|invalid-argument|failed-precondition|not-found/.test(String(e&&e.code||''));
 const cap=(P,k)=>Math.min(Math.floor(P[k]||0),UT_MAX[k]||(k[0]==='p'?200:k==='ad'?31:1)),trim=P=>{for(const k in P)P[k]=cap(P,k)};
 if(u&&o.siday!==day){o.siday=day;utBump('si')}
 if(utQuiet())o.p={};if(!u)o.a={};
 const okD=!(o.deny&&now-o.deny<UT_DENY),okA=!!u&&!(o.denyA&&now-o.denyA<UT_DENY);if(!okD)trim(o.p);if(u&&!okA)trim(o.a);
 const send={};if(okD)for(const k in o.p){const n=cap(o.p,k);if(n>0)send[k]=n}
 const acc=okA?{...o.a}:{},accN=Math.floor(acc.v||0)+Math.floor(acc.s||0)+Math.floor(acc.g||0)+Math.floor(acc.ad||0);
 // leaving the tab with next to nothing new is not worth a write
 if(leaving&&!(send.v||send.g||(send.s||0)>=20||acc.g||(acc.s||0)>=20))return;
 if(!Object.keys(send).length&&!accN&&!(sign&&okA))return;UT.busy=true;
 if(Object.keys(send).length)try{const inc={};for(const k in send)inc[k]=F.increment(send[k]);await F.setDoc(F.doc(CL.db,'daily',String(day)),inc,{merge:true});for(const k in send){o.p[k]-=send[k];if(!(o.p[k]>0))delete o.p[k]}}catch(e){if(no(e)){o.deny=now;trim(o.p)}}
 if(okA&&(accN||sign)&&CL.user===u)try{const S0=LS.get('settings',{})||{},d={n:String(u.displayName||'').slice(0,100),e:u.email||'',cu:String(USER||S0.user||'').slice(0,60),cs:String((G.length?SITE:S0.site)||'').slice(0,20),t0:Date.parse(u.metadata&&u.metadata.creationTime||'')||now,t1:now,m:utPhone()?1:0,
   v:F.increment(Math.floor(acc.v||0)),s:F.increment(Math.floor(acc.s||0)),gn:F.increment(Math.floor(acc.g||0)),ad:F.increment(Math.floor(acc.ad||0))};
  if(G.length){d.gp=G.length;d.ga=G.filter(g=>g.ev).length}
  await F.setDoc(F.doc(CL.db,'usage',u.uid),d,{merge:true});for(const k in acc){o.a[k]=(o.a[k]||0)-acc[k];if(!(o.a[k]>0))delete o.a[k]}}catch(e){if(no(e)){o.denyA=now;trim(o.a)}}
 UT.busy=false;utSave()}

/* ----- the admin page: only the owner's account can read these figures; everyone else is told the page is not for them ----- */
const AD={rows:null,days:null,st:'',per:30,sort:'t1',dir:-1,q:'',at:0};
const AD_PG=[['home','Home'],['setup','Games & filters'],['leaks','Biggest leaks'],['prog','Progress'],['stats','Stats'],['patt','Patterns'],['games','Game breakdown'],['open','Openings'],['mid','Middlegame'],['end','Endgame'],['tac','Tactics'],['train','Training'],['lab','Analysis board'],['vid','Video lessons'],['info','About and privacy']];
const AD_SRC=[['','Typed in or bookmarked'],['rs','Search'],['rc','Chess.com or Lichess'],['rr','Reddit'],['ro','Social and video'],['rx','Other sites']];
const AD_COL=[['n','Name'],['e','Email'],['cu','Chess username'],['t0','First seen'],['t1','Last seen'],['v','Visits'],['ad','Days'],['s','Time'],['gp','Games'],['ga','Analyzed']];
// Everything read here was written by browsers, so it is treated as untrusted: numbers are forced to numbers, text is cut and escaped.
const adN=x=>{x=+x;return isFinite(x)&&x>0?x:0},adS=(x,n)=>String(x==null?'':x).slice(0,n);
const adT=s=>{s=Math.round(adN(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?`${fmt(h)}h ${m}m`:m?`${m}m`:s?`${s}s`:'0'};
const adDate=t=>t?new Date(t).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}):'';
const adAgo=t=>{if(!t)return'';const m=Math.floor((Date.now()-t)/6e4);return m<2?'just now':m<60?m+' minutes ago':m<1440?Math.floor(m/60)+(m<120?' hour ago':' hours ago'):m<2880?'yesterday':m<86400?Math.floor(m/1440)+' days ago':adDate(t)};
function adAuth(){AD.rows=null;AD.days=null;AD.st='';if(location.hash==='#admin')setTimeout(renderAdmin,0);if(CL.user)setTimeout(()=>utFlush(false,true),4000)}
async function adLoad(){if(AD.st==='load'||!CL.user||!CL.fs)return;AD.st='load';renderAdmin();const F=CL.fs,uid=CL.user.uid;
 try{const D=Math.floor(Date.now()/864e5),[a,b]=await Promise.all([F.getDocs(F.collection(CL.db,'usage')),F.getDocs(F.query(F.collection(CL.db,'daily'),F.where(F.documentId(),'>=',String(D-120)),F.where(F.documentId(),'<=',String(D+1))))]);
  if(!CL.user||CL.user.uid!==uid)return;
  AD.rows=a.docs.map(d=>{const x=d.data()||{};return{id:d.id,n:adS(x.n,100),e:adS(x.e,120),cu:adS(x.cu,60),cs:adS(x.cs,20),t0:adN(x.t0),t1:adN(x.t1),v:adN(x.v),s:adN(x.s),ad:adN(x.ad),gp:adN(x.gp),ga:adN(x.ga),gn:adN(x.gn),m:adN(x.m)}});
  AD.days=new Map(b.docs.map(d=>[+d.id,d.data()||{}]));AD.st='ok';AD.at=Date.now();if(UT.o){delete UT.o.deny;delete UT.o.denyA}if(LS.get('adm','')!==uid){LS.set('adm',uid);renderAcct()}}
 catch(e){AD.rows=null;AD.st=/permission-denied|unauthenticated/.test(String(e&&e.code||''))?'no':'err';if(AD.st==='no'&&LS.get('adm','')){LS.set('adm','');renderAcct()}}
 renderAdmin()}
function adRows(){const q=AD.q.trim().toLowerCase(),k=AD.sort,txt=/^(n|e|cu)$/.test(k);
 return AD.rows.filter(r=>!q||(r.n+' '+r.e+' '+r.cu).toLowerCase().includes(q)).sort((a,b)=>(txt?String(a[k]).localeCompare(String(b[k])):a[k]-b[k])*AD.dir||b.t1-a.t1)}
function adTable(){const el=$('#adRows');if(!el)return;const L=adRows(),site=s=>s==='lichess'?'Lichess':s==='chesscom'?'Chess.com':'';
 el.innerHTML=L.length?`<table class="stack"><thead><tr>${AD_COL.map(([k,l])=>`<th${/^(n|e|cu|t0|t1)$/.test(k)?'':' class="n"'}><button type="button" class="adth" data-adsort="${k}"${AD.sort===k?` aria-sort="${AD.dir>0?'ascending':'descending'}"`:''}>${l}${AD.sort===k?(AD.dir>0?' ↑':' ↓'):''}</button></th>`).join('')}</tr></thead><tbody>${L.slice(0,500).map(r=>`<tr><td data-l="Name">${esc(r.n)||'<span class="mut">No name</span>'}</td><td data-l="Email">${esc(r.e)}</td><td data-l="Username">${r.cu?`${esc(r.cu)}${site(r.cs)?` <span class="mut">${site(r.cs)}</span>`:''}`:'<span class="mut">None yet</span>'}</td><td data-l="First seen">${adDate(r.t0)}</td><td data-l="Last seen">${adAgo(r.t1)}</td><td class="n" data-l="Visits">${fmt(r.v)}</td><td class="n" data-l="Days">${fmt(r.ad)}</td><td class="n" data-l="Time">${adT(r.s)}</td><td class="n" data-l="Games">${fmt(r.gp)}</td><td class="n" data-l="Analyzed">${fmt(r.ga)}</td></tr>`).join('')}</tbody></table>${L.length>500?`<p class="stcap">Showing the first 500 of ${fmt(L.length)}. The download has all of them.</p>`:''}`:`<p class="mut">${AD.rows.length?'No account matches that search.':'No one has signed in yet.'}</p>`}
// Names come from other people's accounts, so a cell that a spreadsheet would run as a formula is made plain text.
function adCsv(){if(!AD.rows)return;const q=v=>{v=String(v);if(/^[=+\-@\t\r]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'},iso=t=>t?new Date(t).toISOString():'';
 const out=[['Name','Email','Chess username','Site','First seen','Last seen','Visits','Days active','Seconds on site','Games in library','Games analyzed','Games analyzed on this account in all'].map(q).join(',')].concat(adRows().map(r=>[r.n,r.e,r.cu,r.cs,iso(r.t0),iso(r.t1),r.v,r.ad,Math.round(r.s),r.gp,r.ga,r.gn].map(q).join(','))).join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([out],{type:'text/csv'}));a.download=`accounts-${ymd(new Date())}.csv`;document.body.appendChild(a);try{a.click()}catch(e){toast('This view blocks downloads.')}setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}
function renderAdmin(){const el=$('#adBody');if(!el)return;const head='<h2>Admin</h2>',box=t=>{el.innerHTML=head+`<div class="empty">${t}</div>`};
 if(!CL.on)return box('Accounts are switched off on this copy of the site, so there is nothing to show.');
 if(!CL.user)return box(!CL.auth||CL.st==='load'?'Checking who is signed in…':'This page is for the site owner. <button type="button" class="btn sm" id="adIn">Sign in with Google</button>');
 if(AD.st==='no')return box(`This page is for the site owner. You are signed in as ${esc(CL.user.email||'another account')}. <span class="mut">If this is your site and that is your address, publish the rules in firestore.rules in the Firebase console first, with this address as the owner.</span> <button type="button" class="btn sm" id="adRef">Try again</button>`);
 if(AD.st==='err')return box('The figures could not be loaded. <button type="button" class="btn sm" id="adRef">Try again</button>');
 if(!AD.rows){box('Loading the figures…');if(AD.st!=='load')adLoad();return}
 const now=Date.now(),D0=Math.floor(now/864e5),P=AD.per,R=AD.rows,dd=k=>AD.days.get(k)||{},span=Array.from({length:P},(_,i)=>D0-P+1+i),sum=k=>span.reduce((a,d)=>a+adN(dd(d)[k]),0);
 const seen=ms=>R.filter(r=>now-r.t1<ms).length,V=sum('v'),U=sum('u'),S=sum('s'),withData=span.filter(d=>AD.days.has(d)).length,M=Math.min(sum('m'),V);
 const big=(v,l)=>`<div class="stbig"><b>${v}</b><span>${l}</span></div>`,card=(t,body,sub)=>`<div class="card stk"><div class="hrow"><h3>${t}</h3>${sub?`<span class="mut">${sub}</span>`:''}</div>${body}</div>`;
 const dl=d=>new Date(d*864e5).toLocaleDateString(undefined,{month:'short',day:'numeric',timeZone:'UTC'});
 // one bar per day; the scale is rounded up so the gridlines land on whole numbers
 const chart=(k,div,unit,label)=>{const vals=span.map(d=>adN(dd(d)[k])/div),mx=Math.max(...vals);if(!mx)return'<p class="mut">Nothing in this period.</p>';
  return stBars(span.map((d,i)=>({l:dl(d),v:vals[i],t:`${dl(d)}: ${unit(vals[i])}`})),{w:620,h:180,ticks:P>30?9:8,label,hi:mx>=4?Math.ceil(mx/4)*4:4,f:v=>fmt(Math.round(v))})};
 const mxS=Math.max(0,...span.map(d=>adN(dd(d).s))),tu=mxS>=14400?[3600,'hours']:mxS>=240?[60,'minutes']:[1,'seconds'];
 const bars=rows=>{const mx=Math.max(1,...rows.map(r=>r[1]));return rows.map(([l,v])=>`<div class="ptvr adr"><span>${l}</span><i><b style="width:${(v/mx*100).toFixed(1)}%"></b></i><span><b>${fmt(v)}</b></span></div>`).join('')};
 const other=AD_SRC.slice(1).reduce((a,[k])=>a+sum(k),0),src=AD_SRC.map(([k,l])=>[l,k?sum(k):Math.max(0,V-other)]).filter(r=>r[1]>0),pgs=AD_PG.map(([k,l])=>[l,sum('p_'+k)]).filter(r=>r[1]>0).sort((a,b)=>b[1]-a[1]);
 el.innerHTML=`<div class="phead"><div>${head}<p class="mut" style="margin:0;max-width:72ch">Who uses the site and how much. Only your account can open this page.</p></div><div class="btns"><button type="button" class="btn sm" id="adRef">Refresh</button></div></div>
 <div class="stfil"><div class="seg2" role="group" aria-label="Period">${[[7,'7 days'],[30,'30 days'],[90,'90 days']].map(([k,l])=>`<button type="button" data-adper="${k}" class="${k===P?'on':''}">${l}</button>`).join('')}</div></div>
 ${card('Accounts',`<div class="strow">${big(fmt(R.length),R.length===1?'account has signed in':'accounts have signed in')}${big(fmt(seen(864e5)),'active in the last 24 hours')}${big(fmt(seen(7*864e5)),'active in the last 7 days')}${big(fmt(R.filter(r=>now-r.t0<P*864e5).length),`new in the last ${P} days`)}</div>
  <p class="stnote">Together they have spent ${adT(R.reduce((a,r)=>a+r.s,0))} on the site and hold ${fmt(R.reduce((a,r)=>a+r.ga,0))} analyzed games.</p>`,'people who signed in')}
 ${card('Everyone',withData?`<div class="strow">${big(fmt(V),V===1?'visit':'visits')}${big(fmt(Math.round(U/Math.max(1,withData))),'browsers on an average day')}${big(fmt(sum('n')),'browsers seen for the first time')}${big(adT(S),'spent on the site')}${big(fmt(sum('g')),'games analyzed')}</div>
  <p class="stnote">${U?`${pct(Math.min(100,sum('si')/U*100))} of the daily browsers were signed in. `:''}${V?`A visit lasts ${adT(S/V)} on average.`:''}</p>`:`<p class="mut">Nothing has been counted in the last ${P} days.</p>`,`signed in or not, last ${P} days`)}
 ${withData?`<div class="st11b">${card('Visits per day',chart('v',1,v=>`${fmt(v)} visit${v===1?'':'s'}`,'Visits per day'))}${card('Games analyzed per day',chart('g',1,v=>`${fmt(v)} game${v===1?'':'s'}`,'Games analyzed per day'))}</div>
 <div class="st11b">${card('Time on the site per day',chart('s',tu[0],v=>`${v>=10?fmt(Math.round(v)):v.toFixed(1)} ${tu[1]}`,'Time on the site per day, in '+tu[1]),tu[1])}${card('Where visits come from',src.length?bars(src):'<p class="mut">No visits yet.</p>')}</div>
 <div class="st11b">${card('Which parts get opened',pgs.length?bars(pgs):'<p class="mut">Nothing yet.</p>','times opened')}${card('Phone or computer',V?stSplit([{l:'Phone',v:M,c:ST_INK},{l:'Computer',v:V-M,c:ST_D}])+`<p class="stcap">${pct(M/V*100)} of visits were on a phone-sized screen, ${pct((V-M)/V*100)} on a bigger one.</p>`:'<p class="mut">No visits yet.</p>')}</div>`:''}
 ${card('Accounts list',`<div class="tbar" style="margin-bottom:10px"><label>Search<input id="adQ" placeholder="Name, email or username" spellcheck="false" value="${esc(AD.q)}"></label><label>Sort by<select id="adSo">${AD_COL.map(([k,l])=>`<option value="${k}"${k===AD.sort?' selected':''}>${l}</option>`).join('')}</select></label><button type="button" class="btn sm" id="adCsv">Download as a spreadsheet file</button></div><div id="adRows"></div>`,`${fmt(R.length)} in all`)}
 <p class="stcap">Updated ${adAgo(AD.at)}. Every figure is reported by the visitor's own browser, so treat them as close rather than exact. Days are counted in UTC. The Everyone totals leave out browsers that ask not to be tracked. Time counts only while the page is open in front of someone who is using it or running an analysis.</p>`;
 adTable()}
(()=>{const b=$('#adBody');if(!b)return;const tip=$('#stTip');
 b.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;if(t.id==='adRef'){AD.rows=null;AD.st='';renderAdmin()}else if(t.id==='adCsv')adCsv();else if(t.id==='adIn')cloudSignIn();else if(t.dataset.adper){AD.per=+t.dataset.adper;renderAdmin()}else if(t.dataset.adsort){const k=t.dataset.adsort;if(AD.sort===k)AD.dir=-AD.dir;else{AD.sort=k;AD.dir=/^(n|e|cu)$/.test(k)?1:-1}const so=$('#adSo');if(so)so.value=k;adTable()}});
 b.addEventListener('change',e=>{if(e.target.id==='adSo'){AD.sort=e.target.value;AD.dir=/^(n|e|cu)$/.test(AD.sort)?1:-1;adTable()}});
 b.addEventListener('input',e=>{if(e.target.id==='adQ'){AD.q=e.target.value;adTable()}});
 b.addEventListener('pointermove',e=>{const t=e.target.closest&&e.target.closest('[data-tip]');if(!t||!tip){if(tip)tip.hidden=true;return}tip.textContent=t.dataset.tip;tip.hidden=false;const w=tip.offsetWidth;tip.style.left=Math.max(6,Math.min(innerWidth-w-6,e.clientX-w/2))+'px';tip.style.top=Math.max(6,e.clientY-tip.offsetHeight-14)+'px'});
 b.addEventListener('pointerleave',()=>{if(tip)tip.hidden=true});
 // opening the page again asks again, so it starts working as soon as the rules are in place
 addEventListener('hashchange',()=>{if(location.hash==='#admin'){if(AD.st==='no'||AD.st==='err')AD.st='';setTimeout(renderAdmin,0)}});if(location.hash==='#admin')setTimeout(renderAdmin,0)})();
utStart();
