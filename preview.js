/* The cover is one silent movie with a still underneath. The full film owns
   the transport and audio. The cover never calls the full player's play(). */
(() => {
 'use strict';
 const video=document.getElementById('preview'), button=document.getElementById('motion');
 const media=matchMedia('(prefers-reduced-motion: reduce)'), net=navigator.connection;
 const frame=document.getElementById('fold'), word=button.querySelector('span');
 let inView=false, stopped=false, explicit=false, failed=false, pending=false, serial=0;
 const otherVideo=()=>[...document.querySelectorAll('video')].some(el=>el!==video&&!el.paused);
 const allowed=()=>inView&&!document.hidden&&!stopped&&!failed&&!otherVideo()&&
  (explicit||(!media.matches&&!net?.saveData));
 function label(on){
  word.textContent=on?'Pause preview':'Play preview';
  button.querySelector('use').setAttribute('href',on?'#i-pause':'#i-play');
 }
 function suspend(reset=false){
  serial++;pending=false;video.autoplay=false;video.pause();label(false);
  if(reset)frame.classList.remove('running');
 }
 function retire(){
  explicit=false;stopped=true;suspend(true)
 }
 function leaveCover(){
  retire();
  // Stop a pending transfer and release the decoder for the full-size film.
  if(video.hasAttribute('src')){video.removeAttribute('src');video.load()}
 }
 function reconcile(){
  if(!allowed()){suspend();return}
  if(!video.paused||pending)return;
  const ticket=++serial;
  pending=true;
  video.autoplay=!explicit;
  if(!video.hasAttribute('src')){
   video.defaultMuted=video.muted=video.playsInline=true;
   video.src=matchMedia('(max-width: 760px)').matches?video.dataset.small:video.dataset.src;
  }
  label(true);
  video.play().then(()=>{
   if(ticket!==serial)return;
   pending=false;
   if(!allowed())suspend()
  },()=>{
   // Low Power Mode and browser autoplay policy can require a tap.
   if(ticket===serial)retire()
  })
 }
 button.onclick=()=>{
  if(!video.paused||pending){stopped=true;explicit=false;suspend();return}
  for(const el of document.querySelectorAll('video'))if(el!==video)el.pause();
  explicit=true;stopped=false;inView=true;reconcile();
 };
 video.addEventListener('playing',()=>{
  if(!allowed())return suspend();
  frame.classList.add('running');label(true)
 });
 video.addEventListener('pause',()=>{if(video.paused)label(false)});
 video.addEventListener('error',()=>{
  if(!video.error||!video.hasAttribute('src'))return;
  failed=true;leaveCover();button.hidden=true
 });
 document.addEventListener('play',e=>{
  if(e.target!==video&&e.target.tagName==='VIDEO')leaveCover()
 },true);
 document.addEventListener('film-open',leaveCover);
 function preference(){explicit=false;suspend(true);reconcile()}
 media.addEventListener('change',preference);
 let savingData=Boolean(net?.saveData);
 net?.addEventListener?.('change',()=>{
  if(savingData===Boolean(net.saveData))return;
  savingData=Boolean(net.saveData);
  preference();
 });
 document.addEventListener('visibilitychange',reconcile);
 window.addEventListener('pagehide',()=>suspend());
 window.addEventListener('pageshow',()=>{if(inView)reconcile()});
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(([entry])=>{
   inView=entry.isIntersecting&&entry.intersectionRatio>=.12;
   reconcile();
  },{threshold:[0,.12]});
  observer.observe(frame)
 }else{
  // No viewport detection. Keep the image until the visitor asks for motion.
  stopped=true;inView=true;
 }
 button.hidden=false;
})();
