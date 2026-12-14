/* One Impossible Mirror. The original team's packed-film player and two audio
   paths, adapted for the cover, captions and source-frame links.
   The two files pack three pictures per decoded image. See media/branch.json. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const FPS = 30000 / 1001, O = 462, N = 1364;
const W = [
 { id:'battle', name:'Battle', alt:'In the bathroom mirror, Kenneth wears red with a giant green monster behind him.' },
 { id:'kitchen', name:'Kitchen Chaos', alt:'In the mirror Kenneth wears a tall chef’s hat in a tiled kitchen.' },
 { id:'painter', name:'Painter', alt:'A red splash lands on the canvas inside the bathroom mirror.' }
];
const stateOf = r => r<766 ? 'A' : r<1058 ? 'B' : r<1339 ? 'C' : r<1414 ? 'D' : 'E';
const OPEN = { A:true, B:false, C:true, D:false, E:true };
const pl = $('player'), v = $('pv'), scr = $('screen'), deck = $('deck'), fx = $('fx'), gl = $('glass');
const A = [0,1,2].map(i=>$('a'+i));
const cards = [...pl.querySelectorAll('.wcard')], fsb = [...pl.querySelectorAll('.pl-fsbar button')];
const st=$('status'), sti=$('sticon'), stt=$('sttitle'), stx=$('sttext');
const sc=$('sc'), fill=$('fill'), tc=$('tc'), pp=$('pp'), snd=$('snd');
const start=$('start'), startimg=$('startimg'), bigl=$('bigplaylabel'), endc=$('endcard');
const cap=$('captions'), cc=$('cc'), fault=$('fault');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'), narrowMQ=matchMedia('(max-width: 720px)');
const SRC={full:v.dataset.src, mirror:'media/branch3_mirror.mp4'};
let k=0, mode='one', sound=true, captions=false, revealed=false, src='full', lastKey='', drag=null;
let stalled=false, raf=0, request=0, targetTime=null, resumeSrc=false, opened=false;
const pos = () => targetTime ?? v.currentTime;
const frameIdx = () => Math.max(0,Math.min(N-1,Math.floor(pos()*FPS+1e-3)));
const rec = () => O+frameIdx();
const icon = (use,name)=>use.setAttribute('href','#i-'+name);
const fmt = t=>'0:'+String(Math.floor(t)).padStart(2,'0');
function message(s) {
 const n=W[k].name;
 if(mode==='all')return ['columns-3','All three at once.',sound?'Sound follows '+n+'. Choose a picture to change it.':'Muted. Your chosen soundtrack is '+n+'.'];
 if(!revealed)return ['lock-open',n+' selected.','Try switching between 20 and 29 seconds.'];
 return {
  A:['lock-open',n+' selected.','Change your mind until he reaches for the glass.'],
  B:['lock','Entering '+n+'.','The cards hold still for the tap. Switching opens at 20 seconds.'],
  C:['lock-open','Switch now.','Watch his hand as you change worlds.'],
  D:['lock',n+' finale.','The choice holds until the coin falls.'],
  E:['lock-open','Back in the bathroom.','Choose a world for your next play.']
 }[s];
}
// Descriptions from the image sequence and sound cue scripts. The films have no narrated dialogue.
function cue(r){
 if(r<546)return 'Bathroom sounds. Kenneth walks to the mirror.';
 if(r<600)return 'A monster flashes in the glass.';
 if(r<697)return 'Kenneth smooths his hair.';
 if(r<766)return 'Another flash. He rubs his eyes.';
 if(r<850)return 'Bells and music. A menu opens on the glass.';
 if(r<920)return mode==='all'?'One finger. Three different cards.':'He taps '+W[k].name+'.';
 if(r<982)return 'He taps BEGIN. A boom.';
 if(r<1093)return 'He lifts a toothbrush. His reflection changes clothes.';
 if(r<1186)return ['The Plaque King looms behind him and roars.','Burners flare. Two bells. Salmon flambé!','Light sweeps across a blank canvas.'][k];
 if(r<1311)return ['He swings. Impacts ring out. The monster loses health.','He chops ingredients out of the air.','He swings. Blue and yellow paint streak the canvas.'][k];
 if(r<1345)return ['A critical hit!','A catch in the pan!','He flings red paint.'][k];
 if(r<1376)return ['Victory!','Dish complete.','Canvas framed.'][k];
 if(r<1412)return 'A coin falls through.';
 if(r<1480)return 'Clink. Music stops. The room returns.';
 if(r<1655)return 'Kenneth looks from his reflection to his hands, then down.';
 if(r<1736)return 'He bends to pick up the coin.';
 return 'He examines the coin. Fade to black.';
}
function update(force=false) {
 const o=frameIdx(), r=O+o, s=stateOf(r), open=mode==='all'||OPEN[s];
 const key=s+mode+k+revealed+sound;
 if(force===true)updateTransport();
 if(key!==lastKey||force===true){
  lastKey=key; pl.dataset.state=s; pl.dataset.open=String(open);
  const [ic,t,x]=message(s); icon(sti,ic); stt.textContent=t; stx.textContent=x;
  for (const c of [...cards,...fsb])c.setAttribute('aria-disabled',String(!open));
  $('choice-label').textContent=mode==='all'?'Choose sound':s==='E'?'Next world':open?'Choose a world':'Choice locked';
 }
 if(+sc.value!==o||force===true){
  sc.value=String(o); fill.style.width=o/(N-1)*100+'%';
  tc.textContent=fmt(pos());
 }
 sc.setAttribute('aria-valuetext',pos().toFixed(1)+' seconds, frame '+r+', '+stt.textContent);
 const txt=captions && revealed && endc.hidden && fault.hidden ? cue(r) : '';
 if(cap.textContent!==txt)cap.textContent=txt;
 cap.hidden=!txt;
}
function paintCards(){
 [...cards,...fsb].forEach(c=>c.setAttribute('aria-pressed',String(+c.dataset.w===k)));
 pl.style.setProperty('--k',k); pl.dataset.k=String(k);
 $('audio-backup').href=$('backup').href='media/story_'+W[k].id+'.mp4';
 if(revealed)return;
 startimg.src='media/poster-'+(mode==='all'?'compare'+(narrowMQ.matches?'-narrow':''):W[k].id)+'.webp';
 startimg.alt=mode==='all'?'One reach in Battle, Kitchen Chaos and Painter at the same instant.':W[k].alt;
 bigl.querySelector('.target').textContent=mode==='all'?' all three':' '+W[k].name;
}
function ripple(from){
 if(mode!=='one'||!revealed||!v.videoWidth||reduced.matches||v.readyState<2)return;
 const w=v.videoWidth/3,h=v.videoHeight; fx.width=w; fx.height=h;
 const c=fx.getContext('2d'); c.save(); c.beginPath();
 [[.94,.119],[.412,.27],[.409,.783],[.961,.967]].forEach(([a,b],j)=>j?c.lineTo(a*w,b*h):c.moveTo(a*w,b*h));
 c.closePath(); c.clip(); try{c.drawImage(v, from*w,0,w,h,0,0,w,h)}catch{} c.restore();
 for(const el of [fx,gl]){el.classList.remove('go'); void el.offsetWidth; el.classList.add('go')}
}
function nudge(){st.classList.remove('nudge');void st.offsetWidth;st.classList.add('nudge')}
function setWorld(i,force){
 if(!W[i])return false;
 if(i===k)return true;
 if(!force&&mode==='one'&&!OPEN[stateOf(rec())]){nudge();return false}
 ripple(k); k=i; paintCards(); audio(); update(true);
 return true;
}
const choose=i=>setWorld(i,mode==='all');
/* ---- sound: only the active world's track plays, following the video clock ----
   Two engines.
   1. Web Audio (used whenever the page is served over http/https): the three tracks are decoded once and each is scheduled to
      start exactly at the frame on screen, with the output latency accounted for. A world switch is a 30 ms crossfade at the
      same position; if the video and audio clocks drift apart by more than 45 ms, the track is restarted in place under the
      same short crossfade. Nothing seeks a playing element.
   2. The <audio> elements (fallback, e.g. a page opened from a file, where the tracks cannot be read): started in place, never
      adjusted while playing unless they drift by more than 0.5 s. Measured in WebKit: every seek or speed change of a playing
      element interrupts its sound for 0.1-0.3 s, so the first version, which corrected small offsets several times a second,
      stuttered in Safari.
   Browsers start sound only from inside a tap, click or key press (Safari and iOS strictly), so every gesture resumes the
   Web Audio context and the first one unlocks the three elements; if a browser still refuses, "Tap for sound" appears. */
const AC = window.AudioContext || window.webkitAudioContext, OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
const XF = 0.03, WA_DRIFT = 0.045, WA_FIX_EVERY = 1000;
const wa = { ctx: null, master: null, buf: [null, null, null], node: null, fixes: 0, lastFix: -1e9, ema: 0, off: !AC || !OAC || location.protocol === 'file:' };
let unlocked = false, blocked = false;
const unmute = $('unmute'), noTrack = $('audio-backup');
function setBlocked(b) { blocked = b; if (unmute) unmute.hidden = !b; }

// decode in the background without a running context (an offline context needs no gesture), active world first
let fetching=false;
async function decode(){
  if(wa.off||fetching)return; fetching=true;
  for (const i of [k, 0, 1, 2].filter((x, j, a) => a.indexOf(x) === j)) {
    try {
      const r = await fetch(A[i].getAttribute('src')); if (!r.ok) throw new Error('HTTP ' + r.status);
      const ab = await r.arrayBuffer(), oc = new OAC(2, 1, 48000);
      wa.buf[i] = await new Promise((res, rej) => { const q = oc.decodeAudioData(ab, res, rej); if (q && q.catch) q.catch(rej); });
      if (wa.ctx && wa.ctx.state === 'running') audio();
    } catch (e) { wa.off = true; return; }
  }
}
function gesture(e) {
  if(!e.isTrusted||!e.target.closest?.('#deck,#jump,.wcard,.modes,[data-film]'))return;
  // Navigation and scrolling are not playback gestures. WebKit may send Tab
  // directly from a cover link to the screen, bypassing the intervening buttons.
  if(e.type==='keydown'&&![' ','Enter','k'].includes(e.key))return;
  if(e.type==='keydown'&&e.key==='Enter'&&!e.target.closest('button,[data-film]'))return;
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
  if(e.target.closest('[data-film]')&&(e.type==='touchend'||(e.type==='click'&&e.button!==0)))return;
  if(!sound&&!e.target.closest('#snd'))return;
  // A new poster, CC setting or layout is a visual choice. Wait for a
  // play gesture before asking for any of the audio tracks.
  if(v.paused&&!e.target.closest('#screen,#jump,#pp,#re,[data-film]'))return;
  decode();
  if (!wa.off) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (err) {}   // iOS: play with the ringer off
    if (!wa.ctx) { try { wa.ctx = new AC({ latencyHint: 'playback' }); } catch (err) { try { wa.ctx = new AC(); } catch (err2) { wa.off = true; } }
      if (wa.ctx) { wa.master = wa.ctx.createGain(); wa.master.connect(wa.ctx.destination); wa.ctx.onstatechange = () => audio(); } }
    if (wa.ctx && wa.ctx.state !== 'running') { const q = wa.ctx.resume(); if (q && q.then) q.then(() => audio(), () => {}); }
  }
  if (!unlocked) {
    unlocked = true;
    A.forEach(a => { if (!a.paused) return; a.play().catch(err => { if (err && err.name === 'NotAllowedError') unlocked = false; }); a.pause(); });
  }
}
['touchend', 'click', 'keydown'].forEach(t => document.addEventListener(t, gesture, { capture: true, passive: true }));

const waOn = () => !!(wa.ctx && wa.ctx.state === 'running' && wa.buf[k]);
const waLat = () => (wa.ctx.outputLatency || 0) + (wa.ctx.baseLatency || 0);
const waPos = n => n.off + (wa.ctx.currentTime - waLat() - n.when);        // buffer position being heard now
// Playback trim only. Raw 20–29.2 s integrated levels differ by nearly 10 LU.
// Fade down only the Battle mix as the scores separate. Restore common room level
// just after the score's cut at r1412. The MP4s and AAC tracks stay intact.
const quiet=10**(-9.5/20);
const trimPoints=[[0,1],[(960-O)/FPS,1],[(984-O)/FPS,quiet],
 [(1412-O)/FPS+.015,quiet],[(1414-O)/FPS,1]];
function battleTrim(t){
 for(let i=1;i<trimPoints.length;i++){
  const [a,av]=trimPoints[i-1], [b,bv]=trimPoints[i];
  if(t<=b)return av+(bv-av)*Math.max(0,t-a)/(b-a);
 }
 return 1;
}
function matchFallback(){
 if(k!==0)return;
 const level=battleTrim(v.currentTime);
 if(Math.abs(A[0].volume-level)>.002){
  try{ A[0].volume=level }catch{} // Some mobile browsers keep system volume under user control.
 }
}
function waStop(fade, at) {
  const n = wa.node; if (!n) return; wa.node = null;
  const t = at ?? wa.ctx.currentTime;
  if(n.g.gain.cancelAndHoldAtTime)n.g.gain.cancelAndHoldAtTime(t);
  else {n.g.gain.cancelScheduledValues(t);n.g.gain.setValueAtTime(n.g.gain.value, t)}
  n.g.gain.linearRampToValueAtTime(0, t + fade); try { n.src.stop(t + fade + 0.01); } catch (e) {}
}
function waStart(fade) {
  const c = wa.ctx, now = c.currentTime, when = now + 0.02, buf = wa.buf[k];
  const off = Math.min(buf.duration - 0.01, Math.max(0, v.currentTime + (when - now) + waLat()));
  waStop(fade,when);
  const src = c.createBufferSource(), g = c.createGain(); src.buffer = buf;
  g.gain.setValueAtTime(fade ? 0 : 1, when); if (fade) g.gain.linearRampToValueAtTime(1, when + fade);
  const trim=c.createGain();
  if(k===0){
    trim.gain.setValueAtTime(battleTrim(off),when);
    for(const [t,level] of trimPoints)if(t>off)trim.gain.linearRampToValueAtTime(level,when+t-off);
  }
  src.connect(trim); trim.connect(g); g.connect(wa.master); src.start(when, off);
  wa.node = { src, g, trim, i: k, when, off }; wa.ema = 0;
}
function tryPlay(a){
 a.play().then(()=>{
  if(a===A[k]){setBlocked(false);noTrack.hidden=true}
 },e=>{
  if(a!==A[k]||!sound||v.paused||waOn())return;
  if(e?.name==='NotAllowedError')setBlocked(true);
  else if(a.error||e?.name==='NotSupportedError'){setBlocked(false);noTrack.hidden=false}
 })
}
// Element fallback: a started element begins late (WebKit: about 0.25 s, 0.55 s for the very first start). 0.8 s after a
// start the offset is measured; if it is over 60 ms the track is moved ahead by the measured delay (a short hitch), at most
// twice per start, and the delay is remembered for the next start (so a later start or switch is usually in step at once).
// After that the element is left alone unless it is more than 0.5 s out.
const el = { lead: 0, at: -1e9, fixes: 2, done: true, lastFix: -1e9 };
function startTrack(a, fix) {
  matchFallback();
  const target = Math.max(0, v.currentTime + el.lead);
  if (fix || Math.abs(a.currentTime - target) > 0.02) a.currentTime = target;   // a correction always seeks: the seek's own stall is part of what it corrects
  el.at = performance.now(); el.done = false; if (!fix) el.fixes = 0; tryPlay(a);
}
function elCheck(now) {
  const a = A[k]; if (a.paused || a.seeking || v.paused || now - el.at < 800) return;
  const d = a.currentTime - v.currentTime;
  if (!el.done) {
    el.lead = Math.min(0.8, Math.max(0, el.lead - d));
    if (el.fixes < 2 && Math.abs(d) > 0.06) { el.fixes++; el.lastFix = now; startTrack(a, true); } else el.done = true;
  } else if (Math.abs(d) > 0.5 && now - el.lastFix > 3000) { el.lastFix = now; startTrack(a, false); }
}
function audio() {
  const want = sound && !v.paused && !stalled && !v.seeking && v.readyState>=2;
  noTrack.hidden=true;
  if (want && waOn()) {
    A.forEach(a => a.pause()); setBlocked(false);
    if (!wa.node || wa.node.i !== k) waStart(wa.node ? XF : 0.005);
    return;
  }
  if (wa.node) waStop(0.015);
  A.forEach((a, i) => { if (i !== k || !want) a.pause(); });
  if (!want) { setBlocked(false); return; }
  const a = A[k];
  if(a.error){setBlocked(false);noTrack.hidden=false;return}
  if (a.paused) startTrack(a, false);
}
function syncLoop(now) {
  const n = wa.node;
  if (n && !v.paused && wa.ctx.currentTime - waLat() > n.when + 0.15) {
    wa.ema = 0.85 * wa.ema + 0.15 * (waPos(n) - v.currentTime);
    if (Math.abs(wa.ema) > WA_DRIFT && now - wa.lastFix > WA_FIX_EVERY) { wa.lastFix = now; wa.fixes++; waStart(XF); }
  }
  else if (!n && sound && !v.paused) { matchFallback(); elCheck(now) }
  raf=0; if (!v.paused) {update(); raf=requestAnimationFrame(syncLoop)}
}


/* All changes of crop reuse the same frame clock. A pending seek survives a
   source swap, including repeated taps before the next metadata event. */
function setBuffer(on){
 stalled=on;
 scr.classList.toggle('buf',on&&revealed&&fault.hidden);
 if(on)audio()
}
function reveal(){
 document.dispatchEvent(new Event('film-open'));
 if(!revealed){
  const focusMovie=start.contains(document.activeElement);
  revealed=true; start.hidden=true; pl.dataset.started='true';
  if(focusMovie)scr.focus({preventScroll:true});
 }
 endc.hidden=true;
 if(!opened){
  opened=true; setBuffer(true); v.preload='auto'; v.src=SRC[src];
 }
}
function setFailure(msg) {
 resumeSrc=false; fault.hidden=false; $('fault-message').textContent=msg; setBuffer(false); v.pause(); audio(); update(true)
}
function playMedia() {
 const id=++request;
 resumeSrc=false;
 for(const other of document.querySelectorAll('video:not(#pv)'))other.pause();
 v.play().then(()=>{ if(request===id)audio() }).catch(e=>{
  if(request!==id||e.name==='AbortError'||!fault.hidden)return;
  setFailure('Playback did not start. Try the complete film below.')
 });
}
function seekFrame(o){
 const t=(Math.min(N-1,Math.max(0,o))+.5)/FPS;
 reveal();
 if(v.readyState>=1){targetTime=null;v.currentTime=t}
 else targetTime=t;
 update(true)
}
function play(){
 if(!fault.hidden)return retry();
 reveal();
 if(v.ended||frameIdx()>=N-1)seekFrame(0);
 if(sound)decode();
 playMedia(); update(true)
}
function retry(){
 const t=pos(); fault.hidden=true; opened=false; targetTime=Number.isFinite(t)?t:0;
 play()
}
function pause(){request++; resumeSrc=false; v.pause(); audio()}
function toggle(){if(v.paused&&!resumeSrc)play();else pause(); updateTransport()}
function updateTransport(){
 const playing=resumeSrc||!v.paused;
 icon(pp.querySelector('use'),playing?'pause':'play');
 pp.setAttribute('aria-label',playing?'Pause':'Play')
}
function useSrc(which) {
 if (which===src)return;
 src=which;
 pl.classList.toggle('narrow',which==='mirror');
 paintCards();
 if(!opened)return;
 const wasPlaying=!v.paused||resumeSrc;
 request++;
 targetTime=pos(); resumeSrc=wasPlaying;
 setBuffer(true); v.pause(); v.src=SRC[which]; v.load()
}
function setMode(m){
 mode=m; pl.dataset.mode=m;
 $('m-one').setAttribute('aria-pressed',String(m==='one'));
 $('m-all').setAttribute('aria-pressed',String(m==='all'));
 useSrc(m==='all'&&narrowMQ.matches?'mirror':'full');
 paintCards();update(true)
}
// On the cover, every pane and the principal link can start its film in a
// single trusted click. Modified clicks still open the standalone MP4.
for(const link of document.querySelectorAll('[data-film]')){
 link.setAttribute('role','button');
 link.addEventListener('keydown',e=>{
  if(e.key===' '&&!e.repeat){e.preventDefault();link.click()}
 });
 link.addEventListener('click',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.button!==0)return;
  e.preventDefault();
  const restart=revealed;
  if(restart)pause();
  setMode('one');
  setWorld(+link.dataset.film,true);
  if(restart)seekFrame(0);
  $('watch').scrollIntoView({block:'start',behavior:'instant'});
  play();
  scr.focus({preventScroll:true})
 })
}
pp.onclick=toggle; $('retry').onclick=retry;
$('bigplay').onclick=play;
$('re').onclick=()=>{seekFrame(0);play()};
$('jump').onclick=()=>{seekFrame(1058-O);play()};
unmute.onclick=()=>{if(!sound)snd.click();else if(!waOn())startTrack(A[k],false);else audio()};
snd.onclick=()=>{
 sound=!sound; snd.setAttribute('aria-pressed',String(sound));
 snd.title=sound?'Mute':'Turn on sound';
 icon(snd.querySelector('use'),sound?'volume-2':'volume-x');
 if(sound&&revealed)decode();
 audio();update(true)
};
cc.onclick=()=>{captions=!captions; cc.setAttribute('aria-pressed',String(captions)); update(true)};
$('m-one').onclick=()=>setMode('one'); $('m-all').onclick=()=>setMode('all');
narrowMQ.addEventListener('change',()=>{if(mode==='all')useSrc(narrowMQ.matches?'mirror':'full')});
sc.oninput=()=>seekFrame(+sc.value);
endc.querySelectorAll('button').forEach(b=>b.onclick=()=>{setWorld(+b.dataset.w,true);seekFrame(0);play();scr.focus({preventScroll:true})});
fsb.forEach(b=>b.onclick=()=>choose(+b.dataset.w));

function fullscreenUI(){
 // Native fullscreen on the alternate ending belongs to that video.
 const on=document.fullscreenElement===deck||document.body.classList.contains('theater');
 if(on===deck.classList.contains('immersive'))return;
 icon($('fs').querySelector('use'),on?'minimize-2':'maximize-2');
 $('fs').title=on?'Exit full screen':'Full screen'; $('fs').setAttribute('aria-label',$('fs').title);
 deck.classList.toggle('immersive',on);
 document.querySelectorAll('.skip,.mast,.guide,main>section:not(#watch),.choice,.foot').forEach(p=>p.inert=on);
 if(on)scr.focus({preventScroll:true}); else $('fs').focus({preventScroll:true})
}
let returnScroll=0;
function theater(on){
 if(on){returnScroll=scrollY;pl.style.minHeight=pl.getBoundingClientRect().height+'px'}
 document.body.classList.toggle('theater',on);
 fullscreenUI();
 if(!on){
  pl.style.removeProperty('min-height');
  window.scrollTo({top:returnScroll,behavior:'instant'})
 }
}
$('fs').onclick=()=>{
 if(document.fullscreenElement)return document.exitFullscreen();
 if(document.body.classList.contains('theater'))return theater(false);
 if(deck.requestFullscreen)deck.requestFullscreen().catch(()=>theater(true));else theater(true)
};
document.addEventListener('fullscreenchange',fullscreenUI);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('theater'))theater(false)});
scr.tabIndex=0;
scr.addEventListener('click',e=>{
 if(e.target.closest('button,a')||!endc.hidden||!fault.hidden)return;
 if(mode==='all'){
  const b=scr.getBoundingClientRect();setWorld(Math.max(0,Math.min(2,Math.floor((e.clientX-b.left)/b.width*3))),true);
  if(!revealed)play()
 }else toggle()
});
pl.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches('a,input'))return;
 if((e.key===' '||e.key==='k')&&!e.target.closest('button')){
  e.preventDefault();toggle()
 }else if(/^[123]$/.test(e.key))choose(+e.key-1)
});

v.addEventListener('loadedmetadata',()=>{
 if(targetTime!==null){
  const t=targetTime; targetTime=null;
  v.currentTime=Math.min(v.duration,t);
 }
 if(resumeSrc)playMedia();
 update(true)
});
v.addEventListener('play',()=>{
 updateTransport();
 if(!raf)raf=requestAnimationFrame(syncLoop);
});
v.addEventListener('pause',()=>{
 audio();update(true)
});
v.addEventListener('ended',()=>{
 audio();endc.hidden=false;update(true);
 if(deck.contains(document.activeElement))endc.querySelector('button').focus({preventScroll:true})
});
v.addEventListener('waiting',()=>setBuffer(true));
v.addEventListener('playing',()=>{setBuffer(false);audio()});
v.addEventListener('canplay',()=>{setBuffer(false);audio()});
v.addEventListener('seeking',()=>{audio();update(true)});
v.addEventListener('seeked',()=>{
 setBuffer(false);
 for(const a of A)if(a.paused&&a.readyState>=1)a.currentTime=v.currentTime;
 audio();update(true)
});
v.addEventListener('timeupdate',()=>update());
v.addEventListener('error',()=>{if(v.error)setFailure('The video could not load. Try the complete film below.')});
A.forEach((a,i)=>a.addEventListener('error',()=>{if(i===k)audio()}));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!v.paused)pause()});
window.addEventListener('pagehide',pause);
document.addEventListener('play',e=>{if(e.target.matches?.('video:not(#pv):not(#preview)')&&!v.paused)pause()},true);
$('go-beat').onclick=()=>{
 pause();setMode('all');
 const r=Number(document.querySelector('.beats [aria-pressed="true"]').dataset.r);
 seekFrame(r-O); scr.focus({preventScroll:true});
 $('watch').scrollIntoView({block:'start',behavior:'instant'});
};

cards.forEach(c=>{
 const i=+c.dataset.w;
 c.addEventListener('click',e=>{
  if(c.dataset.moved==='1'&&e.detail>0){c.dataset.moved='';return}
  choose(i)
 });
 c.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;
  c.dataset.moved='';
  if(e.pointerType==='touch')return; // Swiping here should scroll on narrow screens.
  drag={c,x:e.clientX,y:e.clientY,moved:false};c.setPointerCapture(e.pointerId);
 });
 c.addEventListener('pointermove',e=>{
  if(drag?.c!==c)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)>8){
   if(c.getAttribute('aria-disabled')==='true'){drag=null;nudge();return}
   drag.moved=true;c.classList.add('drag');pl.classList.add('dragging');
  }
  if(drag.moved){
   c.style.transform='translate('+dx+'px,'+dy+'px) scale(.86)';
   const b=scr.getBoundingClientRect();
   scr.classList.toggle('over',e.clientX>b.left&&e.clientX<b.right&&e.clientY>b.top&&e.clientY<b.bottom)
  }
 });
 const end=e=>{
  if(drag?.c!==c)return;
  if(drag.moved){
   c.dataset.moved='1';
   if(e.type==='pointerup'&&scr.classList.contains('over'))choose(i)
  }
  c.style.transform='';c.classList.remove('drag');pl.classList.remove('dragging');scr.classList.remove('over');drag=null;
 };
 for(const t of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(t,end)
});
paintCards();update(true);

window.__player = { get k() { return k; }, get mode() { return mode; }, get state() { return stateOf(rec()); }, rec, setWorld, setMode, seekFrame, get src() { return v.currentSrc; },
  sound() { const n = wa.node, ei = A.findIndex(a => !a.paused); return { engine: n ? 'webaudio' : ei >= 0 ? 'element' : 'none', track: n ? n.i : ei, gain: n ? n.trim.gain.value : ei >= 0 ? A[ei].volume : null, drift: n ? +(waPos(n) - v.currentTime).toFixed(3) : ei >= 0 ? +(A[ei].currentTime - v.currentTime).toFixed(3) : null, fixes: wa.fixes, el: { lead: +el.lead.toFixed(3), fixes: el.fixes, done: el.done }, ctx: wa.ctx ? wa.ctx.state : null, decoded: wa.buf.map(b => !!b), waOff: wa.off, blocked }; } };
})();
