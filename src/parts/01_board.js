/* ---------- board, sounds, move navigator, settings ---------- */
const OPT=Object.assign({theme:'wood',coords:true,dots:true,anim:200,sound:true,reply:500,hints:'fade',tsec:10},LS.get('opts',{}));if(!LS.get('skin2',0)){LS.set('skin2',1);if(OPT.theme==='green'){OPT.theme='wood';LS.set('opts',OPT)}}
const THEMES={green:['Sage','#e4e7da','#87987a'],brown:['Brown','#f0d9b5','#b58863'],blue:['Blue','#dee3e6','#8ca2ad'],slate:['Slate','#e4e6e9','#7d8796'],purple:['Purple','#ebe5f4','#8b79b8'],wood:['Walnut','#e8cfa6','#9b6b43']};
function applyTheme(){const t=THEMES[OPT.theme]||THEMES.green;let r='';for(let y=0;y<8;y++)for(let x=0;x<8;x++)if((x+y)%2)r+=`<rect x="${x}" y="${y}" width="1" height="1"/>`;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8" shape-rendering="crispEdges"><rect width="8" height="8" fill="${t[1]}"/><g fill="${t[2]}">${r}</g></svg>`;
 $('#bth').textContent=`cg-board{background-image:url("data:image/svg+xml,${encodeURIComponent(svg)}")}:root{--sqL:${t[1]};--sqD:${t[2]}}`}
applyTheme();
let AC=null;
function sfx(kind){if(!OPT.sound)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();
 const f={move:[520,180,.09,'triangle'],cap:[300,90,.12,'triangle'],err:[160,110,.22,'sawtooth'],ok:[660,990,.18,'sine']}[kind]||[520,180,.09,'triangle'];
 o.type=f[3];o.frequency.setValueAtTime(f[0],t);o.frequency.exponentialRampToValueAtTime(f[1],t+f[2]);g.gain.setValueAtTime(kind==='err'?.08:.22,t);g.gain.exponentialRampToValueAtTime(.001,t+f[2]+.04);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+f[2]+.05)}catch(e){}}
const BOARDS=new Set();
const inCheck=f=>{try{return new Chess(f).in_check()}catch(e){return false}};
class Bd{constructor(el,o={}){this.el=el;this.view=!!o.view;el.innerHTML='';
  this.cg=Chessground(el,{coordinates:!this.view&&OPT.coords,viewOnly:this.view,animation:{enabled:OPT.anim>0,duration:OPT.anim},highlight:{lastMove:true,check:true},
   movable:{free:false,color:undefined,showDests:OPT.dots},premovable:{enabled:false},draggable:{enabled:true,showGhost:true},selectable:{enabled:true},drawable:{enabled:!this.view,visible:true},disableContextMenu:true});
  BOARDS.add(this)}
 show(fen,o={}){const turn=fen.split(' ')[1]==='w'?'white':'black';this.cg.set({fen,orientation:o.flip?'black':'white',turnColor:turn,lastMove:o.last||undefined,check:this.view?false:inCheck(fen),movable:{color:undefined,dests:new Map()}});this._sh((o.shapes||[]).filter(Boolean))}
 play(ch,onMove,o={}){const dests=new Map();for(const m of ch.moves({verbose:true})){const a=dests.get(m.from)||[];a.push(m.to);dests.set(m.from,a)}const turn=ch.turn()==='w'?'white':'black';
  this.cg.set({fen:ch.fen(),orientation:o.flip?'black':'white',turnColor:turn,lastMove:o.last||undefined,check:ch.in_check(),movable:{color:turn,dests,showDests:OPT.dots,events:{after:(a,b)=>onMove(a,b)}}});this._sh((o.shapes||[]).filter(Boolean))}
 shapes(s){this._sh((s||[]).filter(Boolean))}
 _sh(a){if(!this.el.offsetWidth){this.pend=a;this.cg.setAutoShapes([]);return}this.pend=null;this.cg.setAutoShapes(a)}
 // Called when the board's page is left: arrows are put aside (redraw brings them back), because Chessground cannot place them on a board with no size.
 park(){try{const a=this.cg.state.drawable.autoShapes;if(a&&a.length){this.pend=a;this.cg.setAutoShapes([])}}catch(e){}}
 lock(){this.cg.set({movable:{color:undefined,dests:new Map()}})}
 redraw(){if(!this.el.isConnected){BOARDS.delete(this);try{this.cg.destroy()}catch(e){}return}if(!this.el.offsetWidth)return;try{this.cg.redrawAll();if(this.pend&&this.el.offsetWidth)this._sh(this.pend)}catch(e){}}
 reconf(){this.cg.set({coordinates:!this.view&&OPT.coords,animation:{enabled:!this.still&&OPT.anim>0,duration:OPT.anim},movable:{showDests:OPT.dots}});this.redraw()}}
const arrow=(u,brush)=>u&&u.length>=4?{orig:u.slice(0,2),dest:u.slice(2,4),brush}:null;
const lastOf=u=>u?[u.slice(0,2),u.slice(2,4)]:undefined;
// A thumbnail is set up once and never moves, so it is drawn without animation: an animation that ends after its page has been left would redraw the arrow on a board with no size.
function mini(el,fen,me,best){const b=new Bd(el,{view:true});b.still=true;b.cg.set({animation:{enabled:false}});b.show(fen,{flip:me==='b',shapes:[arrow(best,'green')]});return b}

/* move list with first/prev/next/last, like Lichess */
let ACTIVE_NAV=null;
class Nav{constructor(root,onGo){this.root=root;this.onGo=onGo;this.mv=[];this.i=0;this.start=START;this.locked=false;
  root.classList.add('nav');root.innerHTML=`<div class="mtab" role="list"></div><div class="navb"><button type="button" data-n="0" aria-label="First move">«</button><button type="button" data-n="-1" aria-label="Previous move">‹</button><button type="button" data-n="1" aria-label="Next move">›</button><button type="button" data-n="9" aria-label="Last move">»</button></div>`;
  root.querySelector('.navb').onclick=e=>{const b=e.target.closest('button');if(!b||this.locked)return;const n=+b.dataset.n;this.go(n===0?0:n===9?this.mv.length:this.i+n)};
  root.querySelector('.mtab').onclick=e=>{const b=e.target.closest('[data-k]');if(b&&!this.locked)this.go(+b.dataset.k)}}
 set(mv,start=START,i=0){this.mv=mv;this.start=start;this.render();this.go(i,true)}
 push(m){this.mv.push(m);this.render();this.go(this.mv.length,true)}
 pop(){this.mv.pop();this.render();this.go(this.mv.length,true)}
 fen(k){return k<=0?this.start:this.mv[k-1].fen}
 refresh(){const i=this.i;this.render();const el=this.root.querySelector(`[data-k="${i}"]`);if(el)el.classList.add('on')}
 render(){const sp=this.start.split(' ');let n=+sp[5]||1,blk=sp[1]==='b';let h='';
  this.mv.forEach((m,j)=>{const k=j+1;if(!blk){h+=`<span class="mn">${n}.</span>`}else if(j===0){h+=`<span class="mn">${n}.</span><span class="mm empty">…</span>`}
   h+=`<span class="mm ${m.cls||''}" data-k="${k}" role="listitem" tabindex="-1">${esc(m.san)}${m.mark?`<i>${esc(m.mark)}</i>`:''}${m.ev!=null?`<small class="mev">${esc(m.ev)}</small>`:''}</span>`;if(blk)n++;blk=!blk});
  if(!this.mv.length)h='<span class="mut" style="grid-column:1/-1;padding:6px 8px;font-size:14px">No moves yet</span>';this.root.querySelector('.mtab').innerHTML=h}
 go(k,silent){k=Math.max(0,Math.min(this.mv.length,k));this.i=k;const t=this.root.querySelector('.mtab');t.querySelectorAll('.on').forEach(e=>e.classList.remove('on'));const el=t.querySelector(`[data-k="${k}"]`);if(el){el.classList.add('on');const r=el.offsetTop-t.offsetTop;if(r<t.scrollTop||r>t.scrollTop+t.clientHeight-30)t.scrollTop=r-t.clientHeight/2}
  if(this.onGo)this.onGo(k,silent);ACTIVE_NAV=this}}
document.addEventListener('keydown',e=>{if(!ACTIVE_NAV||ACTIVE_NAV.locked||/input|select|textarea/i.test(e.target.tagName))return;if(!ACTIVE_NAV.root.closest('section.view.on'))return;const n=ACTIVE_NAV;
 if(e.key==='ArrowRight'){n.go(n.i+1);e.preventDefault()}else if(e.key==='ArrowLeft'){n.go(n.i-1);e.preventDefault()}else if(e.key==='Home'){n.go(0);e.preventDefault()}else if(e.key==='End'){n.go(n.mv.length);e.preventDefault()}});

/* settings panel */
function openSettings(){const t=Object.entries(THEMES).map(([k,v])=>`<button type="button" class="sw${OPT.theme===k?' on':''}" data-theme="${k}" aria-label="${v[0]} board"><span style="background:linear-gradient(135deg,${v[1]} 50%,${v[2]} 50%)"></span>${v[0]}</button>`).join('');
 const sel=(id,opts,cur)=>`<select id="${id}">${opts.map(([v,l])=>`<option value="${v}"${String(cur)===String(v)?' selected':''}>${l}</option>`).join('')}</select>`;
 $('#setBody').innerHTML=`<h3>Board</h3><div class="sws">${t}</div>
 <label class="tg"><input type="checkbox" id="oCoords"${OPT.coords?' checked':''}> Show coordinates</label>
 <label class="tg"><input type="checkbox" id="oDots"${OPT.dots?' checked':''}> Show legal-move dots</label>
 <label class="tg"><input type="checkbox" id="oSound"${OPT.sound?' checked':''}> Move sounds</label>
 <label class="fl2">Piece animation ${sel('oAnim',[[0,'Off'],[120,'Fast'],[200,'Normal'],[320,'Slow']],OPT.anim)}</label>
 <h3>Opening training</h3>
 <label class="fl2">Arrows while practicing ${sel('oHints',[['fade','Fade out over 3 reps (recommended)'],['always','Always show arrows'],['never','Never show arrows (memory only)']],OPT.hints)}</label>
 <label class="fl2">Opponent reply speed ${sel('oReply',[[150,'Instant'],[500,'Normal'],[1000,'Slow, so I can watch']],OPT.reply)}</label>
 <label class="fl2">Seconds per move in Timed mode ${sel('oTsec',[[5,'5 seconds'],[10,'10 seconds'],[20,'20 seconds']],OPT.tsec)}</label>`;
 $('#setOv').hidden=false;$('#setClose').focus()}
function saveOpts(){LS.set('opts',OPT);applyTheme();BOARDS.forEach(b=>b.reconf())}
$('#setBody').addEventListener('click',e=>{const b=e.target.closest('[data-theme]');if(b){OPT.theme=b.dataset.theme;$$('#setBody .sw').forEach(x=>x.classList.toggle('on',x===b));saveOpts()}});
$('#setBody').addEventListener('change',e=>{const id=e.target.id,v=e.target.type==='checkbox'?e.target.checked:e.target.value;const map={oCoords:'coords',oDots:'dots',oSound:'sound',oAnim:'anim',oHints:'hints',oReply:'reply',oTsec:'tsec'};if(!map[id])return;OPT[map[id]]=typeof OPT[map[id]]==='number'?+v:v;saveOpts()});
$('#setClose').onclick=()=>{$('#setOv').hidden=true};$('#setOv').addEventListener('click',e=>{if(e.target.id==='setOv')$('#setOv').hidden=true});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#setOv').hidden)$('#setOv').hidden=true});
document.addEventListener('click',e=>{if(e.target.closest('[data-settings]'))openSettings()});
let rsT=null;addEventListener('resize',()=>{clearTimeout(rsT);rsT=setTimeout(()=>BOARDS.forEach(b=>b.redraw()),120)});
const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const HERO=new Bd($('#heroBoard'),{view:true});HERO.show(START);
