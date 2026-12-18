const $=s=>document.querySelector(s)
const nav=$('nav')
function menu(open){
 nav.classList.toggle('open',open)
 $('#menu').setAttribute('aria-expanded',open)
}
$('#menu').onclick=()=>menu(!nav.classList.contains('open'))
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
const slides=[
 [$('#copy h1 span').textContent,$('#copy em').textContent,$('#copy p').textContent],
 ['Barba feita.','Sem pressa.','Toalha quente, desenho na navalha e hidratação. Um intervalo só seu no meio da semana.'],
 ['Seu tempo.','Sua cadeira.','Três barbeiros, três estilos. Conheça a equipe e encontre quem entende o seu corte.']
]
let current=0
function slide(step){
 current=(current+step+slides.length)%slides.length
 const [title,accent,desc]=slides[current]
 $('#copy').innerHTML='<h1><span>'+title+'</span> <em>'+accent+'</em></h1><p>'+desc+'</p>'
 document.querySelectorAll('.shot').forEach((s,i)=>s.classList.toggle('active',i===current))
 $('.controls b').textContent='0'+(current+1)
 $('.track').style.setProperty('--position',100*current+'%')
}
document.querySelectorAll('.controls button').forEach((b,i)=>b.onclick=()=>slide(i?1:-1))
const hero=$('#inicio')
let start
hero.addEventListener('touchstart',e=>start=e.touches.length===1?e.touches[0]:null,{passive:true})
hero.addEventListener('touchend',e=>{
 if(!start)return
 const end=e.changedTouches[0],dx=end.clientX-start.clientX
 if(Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(end.clientY-start.clientY))slide(dx<0?1:-1)
 start=null
},{passive:true})
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const clamp=v=>Math.min(1,Math.max(0,v))
document.addEventListener('DOMContentLoaded',()=>{
 const targets=[...document.querySelectorAll('.section h2,.section .row,.section .photo,.bar')]
 let pending=false
 function draw(){
 pending=false
 if(reduced.matches)return
 const h=innerHeight
 const positions=targets.map(el=>el.getBoundingClientRect())
 hero.style.setProperty('--away',clamp(scrollY/h))
 targets.forEach((el,i)=>{
 const box=positions[i]
 const y=box.top-(el.moved||0)
 const travel=clamp((h-y)/(h+box.height))
 const delay=innerWidth>700&&el.matches('.bar')?[...el.parentElement.children].indexOf(el)*.06:0
 const seen=Math.min(clamp((1-y/h-delay)/.42),clamp((y+box.height)/(.21*h)))
 el.moved=el.matches('.photo')?0:32*(1-seen)
 el.style.setProperty('--seen',seen)
 if(el.matches('.photo'))el.style.setProperty('--pan',travel-.5)
 })
 }
 function queue(){if(!pending&&!reduced.matches){pending=true;requestAnimationFrame(draw)}}
 window.addEventListener('scroll',queue,{passive:true})
 window.addEventListener('resize',queue)
 new ResizeObserver(queue).observe(document.body)
 reduced.onchange=()=>{
 targets.forEach(el=>{el.moved=0;el.removeAttribute('style')})
 hero.style.removeProperty('--away');queue()
 }
 draw()
})
