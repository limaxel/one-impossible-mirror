(() => {
'use strict';
const scores={"1101":["0.946","0.910","0.941","0.941"],"1124":["0.857","0.011","0.821","0.821"],"1128":["0.824","0.000","0.830","0.830"],"1147":["0.729","0.000","0.740","0.740"],"1253":["0.537","0.000","0.499","0.499"],"1258":["0.747","0.000","0.670","0.670"],"1260":["0.751","0.000","0.765","0.765"],"1284":["0.884","0.083","0.433","0.886"],"1302":["0.707","0.479","0.701","0.701"],"1344":["0.713","0.000","0.657","0.657"]};
const sel=document.getElementById('case');
const panels=[...document.querySelector('.gap-plots').querySelectorAll('figure')];
for(const p of panels){
 const image=p.querySelector('img'),button=document.createElement('button');
 button.className='zoom plot-zoom';
 image.before(button);
 button.append(image);
}
const names=['phone','sam2_full','earlier','gate_alone','final'];
const labels=['Recorded crop','SAM 2.1','Earlier cleanup','Limited fill','Final cleanup'];
const desc={
 '1128':'The original cleanup filled the entire opening. Restricting the fill recovers most of it.',
 '1253':'Ambiguous edge. The final cleanup leaves a remnant below the hand. Its overlap falls below the raw tracker’s.',
 '1284':'Ambiguous sleeve. An extra polygon asks SAM to constrain this patch. It accounts for the full difference between limited fill and final across this sample.',
 '1101':'A wide opening survives all four versions. The raw tracker scores highest here.',
 '1124':'The earlier cleanup nearly closes this gap. The restricted version still covers some of it.',
 '1147':'The earlier cleanup fills the entire gap. A thin bridge of shirt fabric is easy to invent here.',
 '1258':'The arm is blurred. The final cleanup recovers part of the opening but scores below the raw tracker.',
 '1260':'The earlier cleanup closes the whole opening. This time the final version scores slightly above the tracker.',
 '1302':'Some of the opening is still visible after the earlier cleanup. The revised result comes close to SAM alone.',
 '1344':'The limited fill recovers part of the gap. SAM alone retains a higher overlap here.'
};
function show(r){
 if(!scores[r])return;
 panels.forEach((p,i)=>{
  const img=p.querySelector('img'), value=i?scores[r][i-1]:r;
  img.src='media/gaps/'+r+'-'+names[i]+(i?'.svg':'.webp');
  img.alt=labels[i]+' at frame '+r+(i?', local gap overlap '+value:'');
  p.querySelector('figcaption span').textContent=value;
 });
 document.getElementById('gap-desc').textContent='Frame '+r+'. '+desc[r];
}
sel.onchange=()=>show(sel.value);
show(sel.value);
const nav=[...document.querySelectorAll('.contents a[href^="#"]')];
const topNav=document.getElementById('nav');
const sectionList=document.createElement('div');
sectionList.className='quick-sections';
nav.forEach(a=>sectionList.append(a.cloneNode(true)));
topNav.insertBefore(sectionList,topNav.querySelector('.nav-cta'));
let pending=false;
function identify(){
 const i=nav.reduce((best,a,k)=>document.querySelector(a.hash).getBoundingClientRect().top<innerHeight*.32?k:best,0);
 for(const [j,a] of nav.entries()){if(i===j)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')}
 pending=false
}
addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(identify)}},{passive:true});
identify();
let selected=sel.value;
addEventListener('beforeprint',()=>{selected=sel.value;show('1128')});
addEventListener('afterprint',()=>show(selected));
})();
