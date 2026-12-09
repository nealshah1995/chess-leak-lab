
/* ---------- accounts: optional Google sign-in; progress, settings and analysis saved to the user's account (Firebase) ---------- */
// FBCFG is the web config of the owner's Firebase project (public by design; the Firestore rule protects the data). Set it to null to switch accounts off: the feature is then hidden and nothing is loaded.
// The Analytics measurementId is left out on purpose: the site does not load Firebase Analytics.
// Stored per user: users/{uid}/s/kv (all synced settings in one document), users/{uid}/s/ax (index of analysis chunks), users/{uid}/ac/{chunk} (saved analysis, about CL_PER games per chunk).
const FBCFG={apiKey:"AIzaSyBv10U5yus8WznE2xBlsC3yn4lxI4fyxUI",authDomain:"chess-leak-lab.firebaseapp.com",projectId:"chess-leak-lab",storageBucket:"chess-leak-lab.firebasestorage.app",messagingSenderId:"801688045694",appId:"1:801688045694:web:871a9769ce187651a6b02f"};
const FBU='https://www.gstatic.com/firebasejs/13.4.0/',CL_PER=100,CL_MAX=950000,CL_WAIT=20000,CL_AN_RUN=150000,CL_AN_IDLE=8000;
const CL={on:!!FBCFG,m:null,fs:null,auth:null,db:null,user:null,st:'off',msg:'',last:0,busy:false,again:null,dkv:false,dan:false,timer:null,atimer:null,loading:null,touched:false,stale:false,hid:0,open:false,warn:false,an:null,anAt:0};
const KV_REAL=['srs','spar','why','gencourses','repst','stats','focus','scan','eplay','lpstat','sppos'];

function cloudLoad(){return CL.loading||(CL.loading=(async()=>{
  const[a,b,c]=await Promise.all([import(FBU+'firebase-app.js'),import(FBU+'firebase-auth.js'),import(FBU+'firebase-firestore-lite.js')]);
  const app=a.initializeApp(FBCFG);CL.m=b;CL.fs=c;CL.auth=b.getAuth(app);CL.db=c.getFirestore(app);
  await new Promise(res=>{let first=true;const done=()=>{if(first){first=false;res()}};b.onAuthStateChanged(CL.auth,u=>{const f=first;done();cloudUser(u,f)},done)});
  return true})().catch(e=>{CL.loading=null;throw e}))}
function cloudUser(u,first){const had=CL.user;CL.user=u||null;if((had&&had.uid)!==(u&&u.uid))adAuth();
 if(u){LS.set('acct',{uid:u.uid,name:u.displayName||'',email:u.email||''});CL.st='in';renderAcct();if(!had)cloudSync(first?'load':'signin')}
 else{try{localStorage.removeItem('cll.acct')}catch(e){}CL.st='off';CL.open=false;renderAcct();renderStore()}}
function cloudWhy(e){const c=String(e&&e.code||''),m=String(e&&e.message||e||'');
 if(/popup-closed|cancelled-popup|user-cancelled/.test(c))return'';
 if(/popup-blocked/.test(c))return'Your browser blocked the Google window. Press Sign in again.';
 if(/unauthorized-domain|operation-not-supported/.test(c))return'Sign-in is not set up for this address.';
 if(/network-request-failed|unavailable/.test(c)||/Failed to fetch|NetworkError|Load failed|dynamically imported|error loading/i.test(m))return navigator.onLine===false?'Offline. Changes are kept on this device.':'Could not reach your account. It will retry.';
 if(/permission-denied|unauthenticated/.test(c))return'Your account refused the save. Sign out and in again.';
 if(/resource-exhausted/.test(c))return'Saving is busy right now. It will retry.';
 return'Could not save. It will retry.'}
// The Google window must open in the same click, or browsers (Safari and phones above all) block it. So the sign-in code is
// loaded ahead of time (cloudWarm) and signInWithPopup is called with nothing awaited before it.
async function cloudSignIn(){if(!CL.on||CL.st==='load')return;
 if(!CL.auth){CL.st='load';renderAcct();try{await cloudLoad()}catch(e){CL.st='off';renderAcct();toast('Sign-in could not load. Check your connection and try again.');return}
  if(CL.user){renderAcct();return}CL.st='off';renderAcct()}
 let p;try{const M=CL.m;p=M.signInWithPopup(CL.auth,new M.GoogleAuthProvider())}catch(e){p=Promise.reject(e)}
 CL.st='load';renderAcct();
 try{await p}catch(e){const c=String(e&&e.code||'');console.warn('sign-in failed',c,e&&e.message);
  const w=/popup-blocked/.test(c)?'Your browser blocked the Google sign-in window. Allow pop-ups for this site, then press Sign in again.':/unauthorized-domain/.test(c)?'Sign-in is not switched on for '+location.hostname+' yet.':/operation-not-supported|web-storage-unsupported/.test(c)?'This browser blocks the storage sign-in needs. Try outside private browsing, or in Chrome or Safari directly.':cloudWhy(e);if(w)toast(w)}
 if(!CL.user)CL.st='off';renderAcct()}
function cloudWarm(){if(CL.on&&!CL.loading)cloudLoad().catch(()=>{})}
async function cloudOut(wipe){if(!CL.user)return;try{if(CL.dkv&&!CL.stale&&!CL.busy)await cloudSync('auto')}catch(e){}
 try{await CL.m.signOut(CL.auth)}catch(e){}
 if(wipe){await devWipe();try{localStorage.removeItem('cll.cloud');sessionStorage.setItem('cll.note','Signed out. This device was cleared.')}catch(e){}location.reload()}else toast('Signed out. Your progress stays on this device.')}
async function cloudDelete(){if(!CL.user||CL.busy)return;const F=CL.fs;clearTimeout(CL.timer);CL.timer=null;clearTimeout(CL.atimer);CL.atimer=null;CL.busy=true;CL.st='sync';renderAcct();
 try{await clDelete([clRef('s','kv'),...await anDocs(),CL.fs.doc(CL.db,'usage',CL.user.uid)]);CL.an=null;await IDB.del('cloudan')}catch(e){CL.st='err';CL.msg=cloudWhy(e);CL.busy=false;renderAcct();toast('Could not delete your saved data. Nothing was removed.');return}
 try{localStorage.removeItem('cll.cloud')}catch(e){}
 try{await CL.m.deleteUser(CL.user);toast('Your account and everything saved to it are deleted. This device keeps its own copy.')}
 catch(e){try{await CL.m.signOut(CL.auth)}catch(x){}toast(/requires-recent-login/.test(String(e&&e.code))?'Your saved data is deleted. To remove the sign-in record too, sign in again and press Delete once more.':'Your saved data is deleted and you are signed out.')}
 CL.busy=false}

/* packing: one JSON object per document, gzip where the browser can */
const clRef=(...p)=>CL.fs.doc(CL.db,'users',CL.user.uid,...p),clId=i=>i.toString(16).padStart(2,'0');
const clHash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
async function clPack(o){const s=JSON.stringify(o);let d=null;
 if(typeof CompressionStream==='function')try{const u=new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());d={z:1,b:CL.fs.Bytes.fromUint8Array(u),n:u.length}}catch(e){d=null}
 if(!d)d={z:0,s,n:new Blob([s]).size};if(d.n>CL_MAX)throw new Error('too-big');return d}
async function clUnpack(d){if(!d)return null;if(d.z)return JSON.parse(await new Response(new Blob([d.b.toUint8Array()]).stream().pipeThrough(new DecompressionStream('gzip'))).text());return JSON.parse(d.s)}

/* settings and progress: every synced key with its last-changed time; the newest copy of each key wins */
function kvLocal(){const o={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k||!k.startsWith('cll.'))continue;const n=k.slice(4);if(CL_LOCAL.has(n))continue;o[n]={v:localStorage.getItem(k),t:LSTS[n]||1}}}catch(e){}return o}
const kvReal=()=>KV_REAL.some(k=>{try{const v=localStorage.getItem('cll.'+k);return!!v&&v.length>2}catch(e){return false}});
async function devWipe(){kvWipe();try{for(const k of await IDB.keys())if(typeof k==='string'&&/^(ev|rv|prep):|^(last|prep|memo|cloudan)$/.test(k))await IDB.del(k);CL.an=null;await loadCacheIndex()}catch(e){}}
function kvWipe(){try{for(const k of Object.keys(kvLocal()))localStorage.removeItem('cll.'+k);LSTS={};localStorage.setItem('cll._ts','{}')}catch(e){}}
function kvMerge(L,C,mode){const toL={},out={};let push=false;const now=Date.now();C=C||{};
 for(const k of new Set([...Object.keys(L),...Object.keys(C)])){const l=L[k],c=C[k];
  if(!c){out[k]=mode==='local'?{v:l.v,t:now}:l;push=true}
  else if(!l||l.v===c.v||mode==='cloud'||(mode==='lww'&&c.t>=l.t)){out[k]=c;toL[k]=c}
  else{out[k]=mode==='local'?{v:l.v,t:now}:l;push=true}}
 if(mode==='local')for(const k in out)if(L[k]&&out[k].v===L[k].v)LSTS[k]=out[k].t;
 return{toL,out,push}}
function kvApply(toL){let n=0;try{for(const[k,c]of Object.entries(toL)){if(localStorage.getItem('cll.'+k)!==c.v){localStorage.setItem('cll.'+k,c.v);n++}LSTS[k]=c.t}localStorage.setItem('cll._ts',JSON.stringify(LSTS))}catch(e){}return n}

/* analysis: results never change once computed, so devices simply pool them.
   It is kept in chunks. Each device appends what it analyzed to its own open chunk (about CL_PER games), then starts a new one, so a save
   uploads only new work and two devices never write the same document. The index (s/ax) lists every chunk with a signature; a device
   downloads only chunks it has not seen. What this device has seen and uploaded is remembered locally under 'cloudan'. */
const anSig=keys=>keys.length?keys.length+'.'+(keys.reduce((a,k)=>a^clHash(k+'#'),0)>>>0).toString(16):'';
const anIsKey=k=>typeof k==='string'&&/^(ev|rv):/.test(k);
async function anState(){const uid=CL.user.uid;if(CL.an&&CL.an.uid===uid)return CL.an;let a=null;try{a=await IDB.get('cloudan')}catch(e){}
 if(!a||a.uid!==uid)a={uid,seen:{},open:null,known:[]};return CL.an={uid,seen:a.seen||{},open:a.open||null,kn:new Set(a.known||[])}}
const anKeep=A=>IDB.set('cloudan',{uid:A.uid,seen:A.seen,open:A.open,known:[...A.kn]});
async function anSync(){const F=CL.fs,A=await anState(),snap=await F.getDoc(clRef('s','ax')),IX=snap.exists()?(snap.data().c||{}):{};let pulled=0,dirty=false;
 // Chunks this device knew are gone (analysis was cleared elsewhere): forget what we thought was saved, so local work is uploaded again and never lost.
 if(Object.keys(A.seen).some(c=>!IX[c])){A.seen={};A.open=null;A.kn=new Set();dirty=true}
 const have=new Set((await IDB.keys()).filter(anIsKey));
 for(const[cid,m]of Object.entries(IX)){if(A.seen[cid]===m.s)continue;const d=await F.getDoc(clRef('ac',cid)),C=d.exists()?await clUnpack(d.data())||{}:{};
  for(const[k,v]of Object.entries(C)){A.kn.add(k);if(!have.has(k)&&anIsKey(k)){await IDB.set(k,v);addIdx(k);have.add(k);pulled++}}
  A.seen[cid]=m.s;dirty=true}
 let rest=[...have].filter(k=>!A.kn.has(k)),guard=0;
 while(rest.length&&guard++<400){let oc=A.open;if(!oc||oc.keys.length>=CL_PER)oc=A.open={id:'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,8),keys:[]};
  let take=rest.slice(0,CL_PER-oc.keys.length),packed=null,o=null;
  for(;;){const keys=oc.keys.concat(take),vals=await IDB.many(keys);o={};keys.forEach((k,i)=>{if(vals[i]!=null)o[k]=vals[i]});
   try{packed=await clPack(o);break}catch(e){if(!e||e.message!=='too-big')throw e;if(take.length>1)take=take.slice(0,Math.ceil(take.length/2));else break}}
  if(!packed){if(oc.keys.length){A.open=null;continue}A.kn.add(take[0]);rest=rest.slice(1);CL.warn=true;dirty=true;continue} // one game too large for a document: keep it on this device only
  const sig=anSig(Object.keys(o));await F.setDoc(clRef('ac',oc.id),packed);await F.setDoc(clRef('s','ax'),{c:{[oc.id]:{n:Object.keys(o).length,s:sig}},t:Date.now()},{merge:true});
  oc.keys=Object.keys(o);for(const k of take)A.kn.add(k);A.seen[oc.id]=sig;rest=rest.slice(take.length);dirty=true;await anKeep(A)}
 if(dirty)await anKeep(A);
 if(pulled)await attachCached(G);renderStore();renderAcct();
 if(G.length){if(pulled){renderAll();navInfo()}}else renderHome();
 return pulled}
// Every analysis document of this account: current chunks from the index, plus the first layout (s/ix and an/00..0f) in case any exist.
async function anDocs(){const F=CL.fs,ids=new Set(Object.keys((CL.an&&CL.an.seen)||{}));if(CL.an&&CL.an.open)ids.add(CL.an.open.id);
 try{const s=await F.getDoc(clRef('s','ax'));if(s.exists())for(const c of Object.keys(s.data().c||{}))ids.add(c)}catch(e){}
 return[clRef('s','ax'),clRef('s','ix'),...[...ids].map(c=>clRef('ac',c)),...Array.from({length:16},(_,i)=>clRef('an',clId(i)))]}
async function clDelete(refs){for(let i=0;i<refs.length;i+=400){const b=CL.fs.writeBatch(CL.db);for(const r of refs.slice(i,i+400))b.delete(r);await b.commit()}}
// Games the account holds analysis for, and how many of those are not on this device (after a local clear, say).
function anInfo(){const A=CL.user&&CL.an,all=new Set(),miss=new Set();if(A)for(const k of A.kn){const x=idxKey(k);if(!x)continue;all.add(x.gk);if(!CACHE.has(x.gk))miss.add(x.gk)}return{signed:!!CL.user,tot:all.size,miss:miss.size}}
async function anPull(){if(!CL.user)return;if(CL.an){CL.an.seen={};await anKeep(CL.an)}cloudSync('manual')}

/* one sync: read the account's copy, merge, write back only if this device had something newer */
async function cloudSync(why){if(!CL.user||CL.stale)return;if(CL.busy){CL.again=CL.again||why;return}
 CL.busy=true;CL.st='sync';renderAcct();clearTimeout(CL.timer);CL.timer=null;clearTimeout(CL.atimer);CL.atimer=null;
 let changed=0,quit=false;const hadKV=CL.dkv,hadAN=CL.dan;
 try{const F=CL.fs,uid=CL.user.uid,prev=LS.get('cloud',null),fresh=!prev||prev.uid!==uid;
  const snap=await F.getDoc(clRef('s','kv')),C=snap.exists()?await clUnpack(snap.data()):null;
  let mode='lww';
  if(fresh){if(prev){mode=kvReal()?await cloudAsk(true):'cloud';if(mode){await devWipe();changed++}else quit=true}else if(C&&Object.keys(C).length){mode=kvReal()?await cloudAsk():'cloud';if(!mode)quit=true}}
  if(!quit){CL.dkv=false;const m=kvMerge(kvLocal(),C,mode);changed+=kvApply(m.toL);
   if(m.push||!C)await F.setDoc(clRef('s','kv'),{...await clPack(m.out),t:Date.now()});
   LS.set('cloud',{uid});
   // Analysis is uploaded on every deliberate sync, and otherwise when something new was analyzed; while the engine is running, at most once per CL_AN_RUN.
   if(why!=='auto'||fresh||(CL.dan&&(!ANL.on||Date.now()-CL.anAt>=CL_AN_RUN-1000))){CL.dan=false;CL.anAt=Date.now();await anSync()}
   CL.last=Date.now();CL.st='in';CL.msg=''}
 }catch(e){CL.st='err';CL.msg=cloudWhy(e)||'Could not save. It will retry.';CL.dkv=CL.dkv||hadKV;CL.dan=CL.dan||hadAN;if(why==='signin'||why==='load')CL.dan=true}
 CL.busy=false;
 if(quit){try{await CL.m.signOut(CL.auth)}catch(e){}return}
 renderAcct();
 if(changed&&cloudChanged(why))return;
 if(CL.again){const w=CL.again;CL.again=null;cloudSync(w)}else if(CL.st==='err')cloudSched(60000);else{if(CL.dkv)cloudSched();if(CL.dan&&!CL.atimer&&CLD)CLD.an()}}
function cloudSched(ms){if(!CL.user||CL.timer||CL.stale)return;CL.timer=setTimeout(()=>{CL.timer=null;cloudSync('auto')},ms||CL_WAIT)}
// Newer progress arrived from another device. The page reads its settings at load, so it has to reload to use them.
function cloudChanged(why){let last=0;try{last=+sessionStorage.getItem('cll.rl')||0}catch(e){}
 if(why==='signin'||(!CL.touched&&Date.now()-last>15000)){try{sessionStorage.setItem('cll.rl',Date.now());sessionStorage.setItem('cll.note',why==='signin'?'Signed in. Your saved progress is loaded.':'Updated with progress from your account.')}catch(e){}location.reload();return true}
 CL.stale=true;renderAcct();toast('Newer progress from another device is ready. Open your account in the menu to reload.');return true}
function cloudAsk(sw){return new Promise(res=>{const d=document.createElement('div');d.className='cdlg';
 d.innerHTML=sw?`<div role="dialog" aria-modal="true" aria-labelledby="cdT"><h3 id="cdT">This device holds another account's progress</h3><p>Signing in to this account clears that progress from this device. It stays saved in the other account, as of its last save.</p><div class="btns"><button type="button" class="btn pri" data-m="cloud">Switch to this account</button><button type="button" class="btn" data-m="">Cancel sign-in</button></div></div>`:`<div role="dialog" aria-modal="true" aria-labelledby="cdT"><h3 id="cdT">This device already has progress</h3><p>Your account has saved progress too. Which one do you want to keep? Game analysis is combined either way.</p><div class="btns"><button type="button" class="btn pri" data-m="cloud">Use my account's progress</button><button type="button" class="btn" data-m="local">Keep this device's progress</button><button type="button" class="btn" data-m="">Cancel sign-in</button></div><p class="mut">The other copy is replaced. To keep it, cancel and use Download a backup on Games &amp; filters first.</p></div>`;
 document.body.appendChild(d);d.onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;d.remove();res(b.dataset.m||null)};d.querySelector('button').focus()})}

/* the account row in the sidebar */
function clAgo(t){const s=(Date.now()-t)/1000;return s<90?'just now':s<3600?Math.round(s/60)+' min ago':s<86400?Math.round(s/3600)+' h ago':'earlier'}
// Signed in on a device with no games yet: the account already holds their analysis, so say so where they will look (the landing page).
function clBack(){const bk=$('#cBack');if(!bk)return;const ac=CL.on&&CL.user&&!G.length?anInfo():null,su=(LS.get('settings',{})||{}).user;if(ac&&ac.tot&&su){bk.hidden=false;bk.innerHTML=`Welcome back. Your account has saved analysis for ${fmt(ac.tot)} game${ac.tot===1?'':'s'}. <button type="button" data-pull>Pull your games for ${esc(su)}</button> and it attaches straight away, with nothing to analyze again.`}else bk.hidden=true}
function renderAcct(){const el=$('#cacct'),hint=$('#cHint');if(!el)return;if(!CL.on){el.hidden=true;if(hint)hint.hidden=true;return}
 el.hidden=false;const c=LS.get('acct',null),name=CL.user?(CL.user.displayName||CL.user.email||'Signed in'):c?(c.name||c.email||'Your account'):'';
 if(hint)hint.hidden=!!name;
 clBack();
 if(!name){el.innerHTML=`<button type="button" class="btn sm" id="cIn"${CL.st==='load'?' disabled':''}>${CL.st==='load'?'Opening Google…':'Sign in with Google'}</button><span>Saves your progress to your account</span>`;return}
 const email=CL.user?CL.user.email:'',st=!CL.user?(CL.st==='err'?CL.msg:'Connecting…'):CL.stale?'Newer progress is ready':CL.st==='sync'?'Saving…':CL.st==='err'?CL.msg:CL.last?'Saved '+clAgo(CL.last):'Signed in';
 el.innerHTML=`<button type="button" class="cuser" id="cMenu" aria-expanded="${CL.open}"><span class="cav" aria-hidden="true">${esc((name[0]||'?').toUpperCase())}</span><span class="cn"><b>${esc(name)}</b><i>${esc(st)}</i></span></button>`+
  (CL.open&&CL.user?`<div class="cmenu">${email&&email!==name?`<span>${esc(email)}</span>`:''}${LS.get('adm','')===CL.user.uid?'<button type="button" data-c="admin">Admin</button>':''}${CL.stale?'<button type="button" data-c="reload">Reload with newer progress</button>':'<button type="button" data-c="sync">Save now</button>'}<button type="button" data-c="out">Sign out</button><button type="button" data-c="outw">Sign out and clear this device</button><button type="button" data-c="del">Delete account and saved data</button><span>Saved to your account: progress, settings, game analysis and a few usage figures.${CL.warn?' Some analysis is too large to save and stays on this device.':''} Your Lichess token is never saved there.</span></div>`:'')}
function cloudClick(e){const t=e.target.closest('button');if(!t)return;
 if(t.id==='cIn'||t.id==='cHintB'){cloudSignIn();return}
 if(t.id==='cMenu'){CL.open=!CL.open;renderAcct();return}
 const c=t.dataset.c;if(!c)return;
 if(c==='sync'){cloudSync('manual');return}
 if(c==='admin'){CL.open=false;renderAcct();$('#snav').classList.remove('open');location.hash='#admin';return}
 if(c==='reload'){location.reload();return}
 if(c==='out'){CL.open=false;cloudOut(false);return}
 if(c==='outw'||c==='del'){if(!t.dataset.sure){t.dataset.sure=1;t.textContent=c==='del'?'Click again to delete everything saved to your account':'Click again to sign out and clear this device';return}CL.open=false;if(c==='del')cloudDelete();else cloudOut(true)}}

if(CL.on){
 CLD={kv(){if(!CL.user)return;CL.dkv=true;cloudSched()},an(k,now){if(!CL.user)return;CL.dan=true;if(CL.atimer){if(!now)return;clearTimeout(CL.atimer)}CL.atimer=setTimeout(()=>{CL.atimer=null;cloudSync('auto')},now||!ANL.on?CL_AN_IDLE:CL_AN_RUN)},anInfo,anPull};
 const mark=()=>{CL.touched=true};addEventListener('pointerdown',mark,true);addEventListener('keydown',mark,true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){CL.hid=Date.now();if(CL.user&&(CL.dkv||CL.dan))cloudSync('auto')}else if(CL.user&&CL.hid&&Date.now()-CL.hid>60000){CL.touched=false;cloudSync('wake')}});
 addEventListener('online',()=>{if(CL.user&&CL.st==='err')cloudSync('auto');else if(!CL.user&&LS.get('acct',null))cloudLoad().catch(()=>{})});
 const pre=e=>{if(e.target.closest&&e.target.closest('#cIn,#cHintB'))cloudLoad().catch(()=>{})};document.addEventListener('pointerover',pre);document.addEventListener('focusin',pre);
 $('#cacct').addEventListener('click',cloudClick);const hb=$('#cHintB');if(hb)hb.addEventListener('click',cloudClick);
 const nv=$('#valAcct');if(nv)nv.innerHTML='<b>No account needed</b><span>Type a username and go. Your games are analyzed in your browser. Sign in with Google only if you want your progress on every device.</span>';
 setInterval(()=>{if(CL.user&&!CL.open&&CL.st==='in')renderAcct()},60000);
 if(LS.get('acct',null))setTimeout(()=>cloudLoad().catch(e=>{CL.st='err';CL.msg=cloudWhy(e)||'Could not reach your account.';renderAcct()}),60);
 else setTimeout(cloudWarm,1500);
}
renderAcct();
try{const n=sessionStorage.getItem('cll.note');if(n){sessionStorage.removeItem('cll.note');setTimeout(()=>toast(n),700)}}catch(e){}
