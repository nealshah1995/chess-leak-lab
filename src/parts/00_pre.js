
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem('cll.'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('cll.'+k,JSON.stringify(v))}catch(e){}}};
const IDB=(()=>{let p=null;const open=()=>p||(p=new Promise(res=>{try{const r=indexedDB.open('cll',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)}catch(e){res(null)}}));
 return{async get(k){const db=await open();if(!db)return null;return new Promise(r=>{try{const q=db.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>r(q.result??null);q.onerror=()=>r(null)}catch(e){r(null)}})},
 async set(k,v){const db=await open();if(!db)return false;return new Promise(r=>{try{const t=db.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>r(true);t.onerror=()=>r(false)}catch(e){r(false)}})},
 async keys(){const db=await open();if(!db)return[];return new Promise(r=>{try{const q=db.transaction('kv').objectStore('kv').getAllKeys();q.onsuccess=()=>r(q.result||[]);q.onerror=()=>r([])}catch(e){r([])}})},
 async del(k){const db=await open();if(!db)return;return new Promise(r=>{try{const t=db.transaction('kv','readwrite');t.objectStore('kv').delete(k);t.oncomplete=()=>r(true);t.onerror=()=>r(false)}catch(e){r(false)}})}}})();
const CHESSJS=['https://cdnjs.cloudflare.com/ajax/libs/chess.js/0.10.3/chess.min.js','https://cdn.jsdelivr.net/npm/chess.js@0.10.3/chess.min.js'];
const SFB='https://cdn.jsdelivr.net/npm/stockfish@17.1.0/src/';
// Analysis engines, strongest first. ms = typical milliseconds per position at each depth (measured; the speed test replaces it with this device's figure).
const ENGS=[
 {id:'sf17',name:'Stockfish 17.1',tag:'full network',mb:79,js:SFB+'stockfish-17.1-single-a496a04.js',wasm:SFB+'stockfish-17.1-single-a496a04.wasm',parts:6,pool:3,ms:{8:24,10:33,12:73,14:145}},
 {id:'sf17l',name:'Stockfish 17.1 lite',tag:'',mb:7,js:SFB+'stockfish-17.1-lite-single-03e3232.js',wasm:SFB+'stockfish-17.1-lite-single-03e3232.wasm',parts:0,ms:{8:11,10:17,12:37,14:107}},
 {id:'sf10',name:'Stockfish 10',tag:'',mb:1.5,old:true,ms:{8:234,10:460,12:1241,14:2247}}];
const engDef=id=>ENGS.find(e=>e.id===id),engLabel=E=>E?E.name+(E.tag?' ('+E.tag+')':''):'';
let ENGNAME='Stockfish',ENGID=null;const ENGFAIL=new Set(),ENGOK=new Set();
const MAIA={on:!!LS.get('maia',false),sess:null,loading:null,err:null,ms:LS.get('maiams',0),q:Promise.resolve(),busy:false};
let ENGB=LS.get('engb',{});
function engMs(id,d){const E=engDef(id)||ENGS[1],b=ENGB[E.id],typ=E.ms[d]||E.ms[10];return b&&b.ms?(b.d===d?b.ms:b.ms*typ/(E.ms[b.d]||E.ms[10])):typ}
const SFJS=['https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js','https://cdn.jsdelivr.net/npm/stockfish.js@10.0.2/stockfish.js'];
const loadScript=u=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=u;s.onload=res;s.onerror=rej;document.head.appendChild(s)});
const VAL={p:1,n:3,b:3,r:5,q:9,k:0};
const SENS={lenient:[14,25,38],standard:[10,20,30],strict:[7,14,22]};
const clampC=c=>Math.max(-1000,Math.min(1000,c));
const wp=c=>50+50*(2/(1+Math.exp(-0.00368208*clampC(c)))-1);
const moveAcc=d=>Math.max(0,Math.min(100,103.1668*Math.exp(-0.04354*d)-3.1669));
const pct=x=>Math.round(x)+'%';const fmt=n=>n.toLocaleString();
const keyOf=f=>f.split(' ').slice(0,4).join(' ');

