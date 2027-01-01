const sections=[...document.querySelectorAll('main section')];
const track=document.querySelector('.stops');
const stops=sections.map(()=>track.appendChild(document.createElement('div')));
const life=document.querySelector('.life-links');
const last=sections.length-1;
const links=[...document.querySelectorAll('a[href^="#"]')];
const cue=document.querySelector('.cue'),cursor=document.querySelector('.pointer');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const small=matchMedia('(max-width:950px), (max-aspect-ratio:11/10)');
const canvas=document.querySelector('canvas');
let current=-1,frame=null,progress=0;

// Before WebGL is ready, the poster uses exactly the front camera's
// 1122 x 1402 framing. Let an early sticker click select its chapter.
const poster = document.querySelector('.backup img');
const targets = document.querySelector('.targets');
function placeStickerLinks() {
  if (frame || !poster.naturalWidth) return;
  const box=poster.getBoundingClientRect(),origin=canvas.getBoundingClientRect();
  const scale=box.height/1402;
  for (const link of targets.children) {
    const [x,y,size]=link.dataset.front.split(',').map(Number);
    const side=Math.max(30,scale*size*1.035);
    const left=box.left-origin.left+x*scale-side/2;
    const top=box.top-origin.top+y*scale-side/2;
    link.style.width=link.style.height=side+'px';
    link.style.transform='translate3d('+left+'px,'+top+'px,0)';
  }
  targets.hidden=false;
}
poster.addEventListener('load',placeStickerLinks,{once:true});
window.addEventListener('resize',placeStickerLinks);
placeStickerLinks();

const sceneModule = import('./scene.js');

function update(){
  const step=stops[1].offsetTop;
  // The scroll position is already recorded by the browser. Never pair
  // chapter text with the flat poster while the first frame is pending.
  progress=frame ? Math.min(last,Math.max(0,window.scrollY/step)) : 0;
  const active=Math.round(progress);
  const mobile=small.matches&&innerHeight>540;
  document.body.classList.toggle('reading',active>0);
  sections.forEach((panel,i)=>{
    const dy=i-progress,distance=Math.abs(dy);
    panel.inert=i!==active;
    const alpha=Math.max(0,Math.min(1,(.53-distance)*2.8));
    panel.style.opacity=reduce.matches?+(i===active):alpha;
    panel.style.filter=reduce.matches||!alpha?'none':'blur('+Math.max(0,distance-.08)*9+'px)';
    panel.style.transform='translate('+(mobile||!i?'-50%':'0')+','+(i?'-50%':'0')+') translateY('+(reduce.matches?0:dy*(mobile?19:41))+'vh)';
  });
  if(active!==current){
    current=active;
    const panel=sections[active];
    document.body.dataset.side=panel.classList.contains('left')?'left':'right';
    life.hidden=!panel.classList.contains('personal');
    if(!life.hidden)panel.append(life);
    cue.href='#'+sections[(active+1)%sections.length].id;
    cue.querySelector('span').textContent=['Scroll down','Research','Papers','Running','Poker','Yuwan','Hyj','Back to top'][active];
    cue.classList.toggle('up',active===last);
    for(const a of links){
      if(!a.closest('.targets') && (a.hash==='#'+panel.id || (a.closest('nav')&&!life.hidden&&a.hash==='#running')))a.setAttribute('aria-current','step');
      else a.removeAttribute('aria-current');
    }
  }
  frame?.(reduce.matches?active:progress);
}
function go(index,instant=false){
  if(index<0||index>=sections.length)return;
  stops[index].scrollIntoView({behavior:instant||reduce.matches?'instant':'smooth'});
}
function route(){go(Math.max(0,sections.findIndex(s=>'#'+s.id===location.hash)),true)}
for(const link of links)link.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  const index=sections.findIndex(s=>'#'+s.id===link.hash);
  if(location.hash!==link.hash)history.pushState(null,'',link.hash);
  go(index,Math.abs(index-current)>1);
});
window.addEventListener('popstate',route);
window.addEventListener('scroll',update,{passive:true});
window.addEventListener('resize',update);
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  const keys={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1,PageUp:-1,PageDown:1};
  if(e.key==='Escape'){go(0,true)}
  if(keys[e.key]){e.preventDefault();go(current+keys[e.key])}
});
function hide(){document.body.classList.remove('tracking')}
canvas.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse')return;
  cursor.style.transform='translate3d('+(e.clientX-3)+'px,'+(e.clientY-3)+'px,0)';
  document.body.classList.add('tracking');
});
canvas.addEventListener('pointerleave',hide);
window.addEventListener('blur',hide);
if(location.hash)route();
update();
try{
  const {studio}=await sceneModule;
  frame=await studio(canvas,sections,portraitBoot);
}catch(err){
  console.warn('Showing the portrait preview',err);
  targets.hidden=true;
  canvas.hidden=true;
  frame=()=>{}; // keep the text and links usable without WebGL
}finally{
  window.removeEventListener('resize',placeStickerLinks);
  poster.removeEventListener('load',placeStickerLinks);
  portraitBoot.model=null;
  portraitBoot.inputs.abort();
  portraitBoot.pointer=null;
  update();
}
