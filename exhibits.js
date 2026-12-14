// Shared reading controls. The films, figures, narrative and direct links are also usable without JS.
(() => {
'use strict';
const $=id=>document.getElementById(id);
const $$=s=>[...document.querySelectorAll(s)];
const state=(b,on)=>b.setAttribute('aria-pressed',String(on));
const menu=$('navbtn'), nav=$('nav');
if(menu&&nav){
 function toggle(on){nav.classList.toggle('open',on);menu.setAttribute('aria-expanded',String(on))}
 menu.addEventListener('click',()=>toggle(!nav.classList.contains('open')));
 document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}});
 document.addEventListener('focusin',e=>{if(!menu.contains(e.target)&&!nav.contains(e.target))toggle(false)})
}
const lb=$('lb');
if(lb&&lb.showModal){
 document.addEventListener('click',e=>{
  const z=e.target.closest('.zoom');if(!z)return;
  const im=z.querySelector('img'), large=$('lbimg');
  large.src=im.dataset.full||im.src;large.alt=im.alt;
  const plot=z.classList.contains('plot-zoom');
  lb.classList.toggle('pixel-view',plot);
  $('lbtext').textContent=im.alt+(plot&&im.src.endsWith('.svg')?'. White is actor, dark is background. Gold outlines the AI estimate.':'');
  lb.showModal()
 });
 lb.addEventListener('click',e=>{if(e.target===lb||e.target===$('lbimg'))lb.close()})
}
$$('video[controls]').forEach(v=>{
 v.addEventListener('play',()=>{for(const other of $$('video[controls]'))if(other!==v)other.pause()})
});
window.addEventListener('pagehide',()=>$$('video[controls]').forEach(v=>v.pause()));
if(!$('quartet'))return;
const beats={
 864:['Look at the two fingertips meeting. The tap stays put even as the menu changes around it.',
  'A real fingertip meets its reflection.','The same finger taps Battle.','The same finger taps Kitchen Chaos.','The same finger taps Painter.'],
 1106:['One glance over the shoulder sets up a threat, a burner flaring to life or a blank canvas waiting for paint.',
  'Kenneth turns his head toward the shower.','The Plaque King appears behind him.','He turns toward the fire in a chef’s hat.','His reflection looks at a lit canvas.'],
 1257:['The swing lands a hit, chops an ingredient or leaves a streak. The difference grows with every swing.',
  'The reflected actor turns his back and swings.','A burst of light marks a hit.','A chop sends pieces flying.','Blue and yellow paint accumulate on the canvas.'],
 1325:['Now he leans forward. A critical hit, a catch and a bucket of red all come from the same reach. His hand is hidden here, so we estimated its path.',
  'His back blocks the toothbrush as he leans in.','A critical hit of 460 appears above him.','The pan catches ingredients in a flare of light.','Crimson paint leaves the bucket and spreads across the canvas.'],
 1362:['He straightens up. The monster crumples, the dish is served, the canvas is framed. Each ending pays out the same reward.',
  'He lowers his hand in the unchanged room.','The Plaque King collapses.','Dish complete appears above a plate.','The finished painting gets a frame.']
};
const roles=['phone','battle','kitchen','painter'];
const choices=$$('.beats button'), images=$$('#quartet img');
let beatChange=0;
const preload=url=>{const a=new Image();a.src=url;return a.decode().catch(()=>{})};
choices.forEach(b=>b.onclick=async()=>{
 const r=+b.dataset.r, i=++beatChange;
 const urls=roles.map(w=>'media/beats/'+r+'-'+w+'.webp');
 $('quartet').setAttribute('aria-busy','true');
 await Promise.all(urls.map(preload));
 if(i!==beatChange)return;
 choices.forEach(c=>state(c,c===b));
 images.forEach((im,j)=>{im.src=urls[j];im.alt=beats[r][j+1]});
 $('beat-text').textContent=beats[r][0];$('beat-id').textContent='Frame '+r;
 $('quartet').setAttribute('aria-busy','false')
});
const versions={
 s1_recorded:['The recording','Both hands are already in this picture. The unedited room fills the mirror.'],
 s6_world:['Neither layer','The card sits on the glass, but the real arm stops at the edge. The reflection is gone too.'],
 l_noP:['Only the reflection','The menu covers his real fingertip. He appears to reach behind the card.'],
 l_noR:['Only the real hand','The finger covers the card, but there’s nobody left inside the mirror.'],
 l_bgsub:['Room difference','Subtract the empty room and white clothes blend into white tile. This test also confuses the two hands.'],
 l_sam:['Tracked masks alone','Two prompted SAM 2.1 masks get close. The remaining differences are small at this scale.'],
 s7_final:['Both layers','His fingertip covers the card. The card covers his reflection.']
};
const physical=$('physical'), reflected=$('reflected');
const alts=$$('.alt-views button');
let keepP=true,keepR=true;
function showVersion(key){
 const [title,desc]=versions[key];
 $('togi').src='media/'+key+'.jpg'; $('togi').alt=title+'. '+desc;
 $('layer-title').textContent=title; $('togt').textContent=desc;
 alts.forEach(b=>state(b,b.dataset.alt===key));
 const comparing=['s1_recorded','l_bgsub','l_sam'].includes(key);
 if(comparing){
  for(const b of [physical,reflected])b.setAttribute('aria-pressed','mixed')
 }else{state(physical,keepP);state(reflected,keepR)}
 $('layers').classList.toggle('baseline',comparing)
}
function restore(){showVersion(keepP?(keepR?'s7_final':'l_noR'):(keepR?'l_noP':'s6_world'))}
physical.onclick=()=>{keepP=!keepP;restore()};
reflected.onclick=()=>{keepR=!keepR;restore()};
alts.forEach(b=>b.onclick=()=>{keepP=keepR=b.dataset.alt==='s7_final';showVersion(b.dataset.alt)});

// Coordinates from film4/tracking/events.json and the renderer's interpolated
// path. The last real blur at r1409 was located visually. Only HTML guides move.
const flight=[[850,900],[850,896],[853,890],[859,888],[868,893],[879,908],[888,933],[897,974],[902,1029],[904,1102],[899,1196],[889,1311],[869,1453],[841,1621]];
const tossed=[[1071,610],[1061,663],[1037,742],[1014,829],[988,935],[957,1072],[926,1222],[892,1402],[848,1600],[803,1815]];
const range=$('coin-range'), markers=$$('.coin-markers button');
const pair=$('coin-still'), slow=$('slow'), guides=$('guides');
const coinURL=r=>'media/coin/'+r+'.webp';
function circle(el,p,side){
 el.hidden=!guides.checked||!p;
 if(!el.hidden){
  el.style.left=(side*50+(p[0]-540)/10.8)+'%';
  el.style.top=((p[1]-540)/13.8)+'%';
 }
}
function coin(r){
 r=Math.min(1414,Math.max(1395,r));
 range.value=r;range.setAttribute('aria-valuetext','Recorded frame '+r);
 markers.forEach(b=>state(b,+b.dataset.coin===r));
 const real=tossed[r-1400];
 circle($('prop'),real,0);circle($('token'),r===1409?real:flight[r-1395],1);
 const msg=r===1395?'The gold token presses against the glass. The camera hasn’t seen the real coin yet.':
  r<1400?'The virtual coin comes through the glass. The rings stay on the mirror.':
  r<1407?'On the left, look for the blurred prop entering from the right. On the right we hid that toss and drew a different path.':
  r===1407?'The real coin and the digital one are almost in the same place.':
  r===1408?'The last digital token is falling toward the path of the real prop. Step forward one frame.':
  r===1409?'Now both pictures show the recorded coin. Look for a dark streak near the bottom. The arena is still visible.':
  r<1412?'The real coin has dropped below the picture. The mirror is still glowing.':
  r<1414?'The impact cue starts a wipe up the mirror. The floor contact is below this crop.':
  'The three films share this picture again. The last traces of the ripple fade away.';
 pair.src=coinURL(r); pair.alt='Phone on the left and Battle on the right. '+msg;
 $('coin-id').textContent='Frame '+r; $('coin-text').textContent=msg;
 $('earlier').disabled=r===1395; $('later').disabled=r===1414;
}
let timer=0,playing=false,stamp=0,showWhole=true;
const feedback=$('coin-text').parentElement;
function stop(){
 stamp++; clearTimeout(timer); playing=false;
 slow.querySelector('span').textContent='Play slowly';slow.querySelector('use').setAttribute('href','#i-play');
 feedback.setAttribute('aria-live','polite')
}
function setCoin(r){showWhole=false;stop();coin(r)}
markers.forEach(b=>b.onclick=()=>setCoin(Number(b.dataset.coin)));
range.oninput=()=>setCoin(+range.value);
$('earlier').onclick=()=>setCoin(+range.value-1);
$('later').onclick=()=>setCoin(+range.value+1);
guides.onchange=()=>coin(+range.value);
slow.onclick=()=>{
 if(playing){stop();return}
 playing=true;const my=++stamp;
 slow.querySelector('span').textContent='Pause';slow.querySelector('use').setAttribute('href','#i-pause');
 feedback.setAttribute('aria-live','off');
 async function advance(r){
  await preload(coinURL(r));
  if(my!==stamp)return;
  coin(r);
  if(r===1414){stop();return}
  timer=setTimeout(()=>advance(r+1),[1395,1403,1408,1409,1412].includes(r)?1100:240);
 }
 advance((+range.value===1414||showWhole)?1395:+range.value);showWhole=false
};
coin(+range.value);
if(window.IntersectionObserver){
 const io=new IntersectionObserver(items=>items.forEach(e=>{
  if(!e.isIntersecting){
   if(e.target.id==='coin')stop();
   return
  }
  if(e.target.id==='layers'){
   for(const n of Object.keys(versions))preload('media/'+n+'.jpg');
   io.unobserve(e.target)
  }
 }));
 io.observe($('layers'));io.observe($('coin'))
}
})();
