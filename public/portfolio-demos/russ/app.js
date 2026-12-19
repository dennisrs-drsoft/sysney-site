import './ui.js'
import {dictionary,works,slides,order} from './data.js'
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const lang=document.documentElement.lang.slice(0,2),t=dictionary(lang)
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const viewer=$('#viewer'),brief=$('#brief'),zoom=$('#zoom'),hero=$('#feature')
const pad=n=>String(n).padStart(2,'0')
let slide=0,filter=0,index,ids=order,opened=false
function feature(n){
 slide=(slide+n+slides.length)%slides.length
 const w=works[slides[slide]],image=new Image()
 const target=slide
 image.onload=()=>{
 if(target!==slide)return
 const old=hero.lastElementChild
 hero.append(image)
 hero.setAttribute('aria-label',w.name)
 if(reduce.matches)old.remove()
 else image.animate([{opacity:0,clipPath:'inset(0 0 0 85%)'},{opacity:1,clipPath:'inset(0)'}],{duration:530,easing:'cubic-bezier(.22,.8,.3,1)'}).finished.then(()=>old.remove())
 }
 image.src='/portfolio-demos/russ/'+w.id+'.webp';image.alt=w.name
 $('#num').textContent=pad(slide+1)
 $('.pager i b').style.width=20*(slide+1)+'%'
}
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
function showWork(id,replace=false){
 const url='#art-'+works[id].slug
 if(replace)history.replaceState(history.state,'',url)
 else {history.pushState({lightbox:true},'',url);opened=true}
 render()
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
function render(){
 const w=works.find(x=>'#art-'+x.slug===location.hash)
 all('.langs a').forEach(a=>a.href=a.pathname+location.hash)
 if(!w){if(viewer.open)viewer.close();return}
 if(!ids.includes(w.id))ids=order
 index=ids.indexOf(w.id)
 reset()
 const img=$('#zoom img')
 img.src='/portfolio-demos/russ/'+w.id+'.webp';img.alt=w.name
 $('#info').innerHTML='<div class="meta">'+t.kinds[w.kind]+'</div><h2 id="arttitle">'+w.name+'</h2><dl><dt>'+t.technique+'</dt><dd>'+t.techniques[w.kind]+'</dd><dt>'+(w.kind===2?t.height:t.dimensions)+'</dt><dd>'+(lang==='en'?w.size:w.size.replaceAll('.',','))+' cm</dd></dl><p>'+t.signed+'</p><button class="cta" type="button" data-simulate>'+t.shop+' ↗</button><button class="underline" type="button" data-simulate>'+t.ask+' ↗</button><p id="demo-status" role="status"></p><button class="copy">'+t.copy+'</button>'
 all('[data-simulate]').forEach(button=>button.onclick=()=>{$('#demo-status').textContent=t.completed})
 $('.copy').onclick=async e=>{
 try{await navigator.clipboard.writeText(location.href);e.target.textContent=t.copied}catch{e.target.textContent=location.href}
 }
 $('.viewerbar span').textContent=pad(index+1)+' / '+pad(ids.length)
 if(!viewer.open)viewer.showModal()
 viewer.scrollTop=0
 if(!reduce.matches)img.animate([{opacity:.4},{opacity:1}],300)
}
window.addEventListener('hashchange',render)
render()
function closeViewer(){
 if(opened&&history.state?.lightbox){history.back();opened=false}
 else{history.replaceState(null,'',location.pathname);render()}
}
function advance(delta){showWork(ids[(index+delta+ids.length)%ids.length],true)}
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
for(const el of [zoom,hero]){
 let x,y
 el.ontouchstart=e=>{x=e.touches[0].clientX;y=e.touches[0].clientY}
 el.ontouchend=e=>{
 const dx=x-e.changedTouches[0].clientX,dy=y-e.changedTouches[0].clientY
 if(!el.classList.contains('in')&&Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5){
 e.preventDefault();(el===zoom?advance:feature)(Math.sign(dx))
 }}
}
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
