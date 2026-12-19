import './ui.js'
import {dictionary,works,slides,order} from './data.js'
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const lang=document.documentElement.lang.slice(0,2),t=dictionary(lang)
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const viewer=$('#viewer'),brief=$('#brief'),zoom=$('#zoom'),hero=$('#feature')
const pad=n=>String(n).padStart(2,'0')
let slide=0,filter=0,index,ids=order,opened=false
const arrowNE='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 20 20 4M5 4h15v15"/></svg>'
const artURL=id=>'/portfolio-demos/russ/'+id+'.webp'
const circular=(items,position,delta)=>items[(position+delta+items.length)%items.length]
function warmImages(items,position){
 for(const delta of [-1,1]){const image=new Image();image.src=artURL(circular(items,position,delta))}
}
function feature(n,swiped=false){
 if(hero.classList.contains('swipe-transition')&&!swiped)return
 slide=(slide+n+slides.length)%slides.length
 const w=works[slides[slide]],image=hero.querySelector('.work-current')
 image.src=artURL(w.id);image.alt=w.name
 hero.setAttribute('aria-label',w.name)
 if(!reduce.matches&&!swiped)image.animate([{opacity:.5},{opacity:1}],{duration:260,easing:'ease-out'})
 $('#num').textContent=pad(slide+1)
 $('.pager i b').style.width=20*(slide+1)+'%'
 warmImages(slides,slide)
}
warmImages(slides,slide)
$('#prev').onclick=()=>feature(-1)
$('#next').onclick=()=>feature(1)
function menu(open){
 $('header').classList.toggle('open',open)
 $('#menu').setAttribute('aria-expanded',open)
}
$('#menu').onclick=()=>menu(!$('header').classList.contains('open'))
$('header').addEventListener('click',e=>{if(e.target.closest('a'))menu(false)})
$('#filters').onclick=e=>{
 const b=e.target.closest('button');if(!b)return
 filter=Number(b.dataset.kind)
 all('#filters button').forEach(x=>x.setAttribute('aria-pressed',x===b))
 all('#grid a').forEach(x=>x.hidden=filter!==0&&works[x.dataset.id].kind!==filter)
 motion()
}
all('#layout button').forEach((b,i)=>b.onclick=()=>{
 all('#layout button').forEach(x=>x.setAttribute('aria-pressed',x===b))
 $('#grid').classList.toggle('list',!!i)
 motion()
})
function showWork(id,replace=false,swiped=false){
 const url='#art-'+works[id].slug
 if(replace)history.replaceState(history.state,'',url)
 else {history.pushState({lightbox:true},'',url);opened=true}
 render(swiped)
}
all('#grid a').forEach(link=>link.onclick=e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey)return
 e.preventDefault()
 ids=order.filter(i=>!filter||works[i].kind===filter)
 showWork(+link.dataset.id)
})
hero.onclick=()=>{ids=slides;showWork(slides[slide])}
function reset(){
 zoom.classList.remove('in')
 zoom.setAttribute('aria-label',t.zoom)
 $('.stage').scrollTo(0,0)
}
function render(swiped=false){
 const w=works.find(x=>'#art-'+x.slug===location.hash)
 all('.langs a').forEach(a=>a.href=a.pathname+location.hash)
 if(!w){if(viewer.open)viewer.close();return}
 if(!ids.includes(w.id))ids=order
 index=ids.indexOf(w.id)
 reset()
 const img=zoom.querySelector('.work-current')
 img.src=artURL(w.id);img.alt=w.name
 $('#info').innerHTML=`<div class="meta">${t.kinds[w.kind]}</div>
  <h2 id="arttitle">${w.name}</h2>
  <dl><div><dt>${t.technique}</dt><dd>${t.techniques[w.kind]}</dd></div><div><dt>${w.kind===2?t.height:t.dimensions}</dt><dd>${lang==='en'?w.size:w.size.replaceAll('.',',')} cm</dd></div></dl>
  <p class="art-signed">${t.signed}</p>
  <div class="art-actions"><button class="cta" type="button" data-simulate>${t.shop}${arrowNE}</button><button class="underline" type="button" data-simulate>${t.ask}${arrowNE}</button></div>
  <div class="art-feedback"><button class="copy" type="button">${t.copy}</button><p id="demo-status" role="status"></p></div>`
 all('[data-simulate]').forEach(button=>button.onclick=()=>{$('#demo-status').textContent=t.completed})
 $('.copy').onclick=async e=>{
 try{await navigator.clipboard.writeText(location.href);e.target.textContent=t.copied}catch{$('#demo-status').textContent=location.href}
 }
 $('.viewerbar span').innerHTML='<b>'+pad(index+1)+' / '+pad(ids.length)+'</b><small>'+t.swipe+'</small>'
 $('.viewerbar span').setAttribute('aria-label',t.swipe+' · '+(index+1)+' / '+ids.length)
 if(!viewer.open)viewer.showModal()
 viewer.scrollTop=0
 if(!reduce.matches&&!swiped)img.animate([{opacity:.4},{opacity:1}],300)
 warmImages(ids,index)
}
window.addEventListener('hashchange',()=>render())
render()
function closeViewer(){
 if(opened&&history.state?.lightbox){history.back();opened=false}
 else{history.replaceState(null,'',location.pathname);render()}
}
function advance(delta,swiped=false){
 if(zoom.classList.contains('swipe-transition')&&!swiped)return
 showWork(circular(ids,index,delta),true,swiped)
}
$('#left').onclick=()=>advance(-1)
$('#right').onclick=()=>advance(1)
zoom.onclick=e=>{
 if(zoom.classList.contains('in'))return reset()
 const r=zoom.getBoundingClientRect()
 const x=e.detail?(e.clientX-r.left)/r.width:.5,y=e.detail?(e.clientY-r.top)/r.height:.5
 zoom.classList.add('in')
 zoom.setAttribute('aria-label',t.out)
 const stage=$('.stage')
 stage.scrollTo(zoom.offsetWidth*x-stage.clientWidth/2,zoom.offsetHeight*y-stage.clientHeight/2)
}
viewer.oncancel=e=>{e.preventDefault();zoom.classList.contains('in')?reset():closeViewer()}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')menu(false)
 if(brief.open||zoom.classList.contains('in'))return
 const n=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0
 if(n&&viewer.open)advance(n)
 else if(n&&scrollY<innerHeight*.5)feature(n)
})
// Follow the pointer with the current image and reveal the adjacent work underneath.
function installSwipe(surface,adjacent,change){
 const current=surface.querySelector('.work-current')
 const preview=new Image()
 preview.className='swipe-preview';preview.alt='';preview.draggable=false;preview.setAttribute('aria-hidden','true')
 surface.prepend(preview)
 let gesture=null,suppressClick=false,resetTimer
 const resetVisual=()=>{
  current.style.transform='';current.style.opacity='';preview.style.opacity='';preview.style.transform=''
  surface.classList.remove('dragging','swipe-transition')
 }
 const transform=(offset,width)=>`translate3d(${offset}px,0,0) rotate(${Math.max(-12,Math.min(12,offset/width*15))}deg)`
 surface.addEventListener('dragstart',event=>event.preventDefault())
 surface.addEventListener('pointerdown',event=>{
  if(!event.isPrimary||event.button!==0||surface.classList.contains('in')||surface.classList.contains('swipe-transition'))return
  gesture={id:event.pointerId,x:event.clientX,y:event.clientY,started:performance.now(),dx:0,dragging:false,direction:0}
 })
 surface.addEventListener('pointermove',event=>{
  if(!gesture||event.pointerId!==gesture.id)return
  const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y,w=surface.clientWidth
  if(!gesture.dragging){
   if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){gesture=null;return}
   if(Math.abs(dx)<10||Math.abs(dx)<Math.abs(dy)*1.15)return
   gesture.dragging=true;surface.classList.add('dragging');surface.setPointerCapture(event.pointerId)
  }
  gesture.dx=dx
  const direction=dx<0?1:-1
  if(direction!==gesture.direction){preview.src=artURL(adjacent(direction));gesture.direction=direction}
  const progress=Math.min(1,Math.abs(dx)/Math.max(1,w*.45))
  if(!reduce.matches){current.style.transform=transform(dx,w);preview.style.opacity=String(progress);preview.style.transform=`scale(${.94+progress*.06})`}
 })
 async function finish(event,cancel=false){
  if(!gesture||gesture.id!==event.pointerId)return
  const active=gesture;gesture=null
  if(!active.dragging)return
  suppressClick=true;clearTimeout(resetTimer);resetTimer=setTimeout(()=>suppressClick=false,400)
  if(event.cancelable)event.preventDefault()
  const width=Math.max(1,surface.clientWidth),dx=active.dx
  const speed=Math.abs(dx)/Math.max(1,performance.now()-active.started)
  const commit=!cancel&&(Math.abs(dx)>Math.min(115,width*.22)||(Math.abs(dx)>45&&speed>.55))
  surface.classList.remove('dragging');surface.classList.add('swipe-transition')
  if(!reduce.matches){
   const duration=commit?240:180
   const motion=current.animate([
    {transform:transform(dx,width),opacity:1},
    {transform:commit?transform(Math.sign(dx)*width*1.25,width):'translate3d(0,0,0) rotate(0deg)',opacity:commit?0:1}
   ],{duration,easing:'cubic-bezier(.22,.8,.3,1)',fill:'forwards'})
   const reveal=preview.animate([{opacity:Number(preview.style.opacity||0),transform:preview.style.transform||'scale(.94)'},{opacity:commit?1:0,transform:commit?'scale(1)':'scale(.94)'}],{duration,easing:'ease-out',fill:'forwards'})
   await Promise.allSettled([motion.finished,reveal.finished]);motion.cancel();reveal.cancel()
  }
  if(commit&&(surface!==zoom||viewer.open))change(dx<0?1:-1,true)
  resetVisual()
 }
 surface.addEventListener('pointerup',event=>finish(event))
 surface.addEventListener('pointercancel',event=>finish(event,true))
 surface.addEventListener('lostpointercapture',event=>{if(event.target===surface)finish(event,true)})
 surface.addEventListener('click',event=>{if(suppressClick){event.preventDefault();event.stopImmediatePropagation();suppressClick=false}},true)
}
installSwipe(hero,delta=>circular(slides,slide,delta),feature)
installSwipe(zoom,delta=>circular(ids,index,delta),advance)
for(const d of [viewer,brief]){
 const close=d===viewer?closeViewer:()=>brief.close()
 d.querySelector('.close').onclick=close
 d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}}
}
const form=$('#brief form'),preview=$('#preview')
$('#request').onclick=()=>brief.showModal()
form.onsubmit=e=>{
 e.preventDefault()
 const invalid=[...form.querySelectorAll('input')].find(f=>!f.value.trim())
 $('[role=alert]').textContent=invalid?t.missing:''
 if(invalid){invalid.focus();return}
 const d=Object.fromEntries(new FormData(form))
 const message=[t.message+' '+d.name.trim()+'.',t.country+': '+d.location.trim(),t.project+': '+d.kind,d.details.trim()].filter(Boolean).join('\n')
 $('#preview p').textContent=message
 $('#preview a').onclick=event=>{event.preventDefault();$('#preview small').textContent=t.completed}
 form.hidden=true;preview.hidden=false;$('#preview a').focus()
}
$('#preview button').onclick=()=>{preview.hidden=true;form.hidden=false;form.elements.name.focus()}
function motion(){
 const y=reduce.matches?0:Math.min(1200,scrollY)
 $('header').classList.toggle('small',scrollY>60)
 $('.art').style.translate='0 '+y*.16+'px'
 $('.lead h1 img').style.translate=-y*.07+'px '+y*.064+'px'
 $('.lead h1 span').style.rotate=12+y*.08+'deg'
 for(const el of all('#grid a:not([hidden]) .frame,.portrait,.filmstrip figure')){
 const r=el.getBoundingClientRect()
 if(r.bottom<-50||r.top>innerHeight+50)continue
 const f=reduce.matches?0:Math.min(1,Math.max(-1,(r.top+r.height/2-innerHeight/2)/innerHeight*1.6))
 el.style.setProperty('--offset',(-f*5)+'%')
 el.style.setProperty('--crop',(Math.max(0,(r.top/innerHeight-.5))*16*(reduce.matches?0:1))+'%')
 }
}
let frame
onscroll=onresize=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(motion)}
reduce.onchange=motion;motion()
