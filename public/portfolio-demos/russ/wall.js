import {installSpray} from './spray.js'
// Reuse two sheets, blending the join outside the central portion of each one.
const layer=document.createElement('div')
layer.className='wall'
layer.setAttribute('aria-hidden','true')
layer.innerHTML='<div class="mural"><div></div></div><canvas></canvas>'
document.body.prepend(layer)
const sheet=layer.firstElementChild
const paint=layer.lastElementChild
const ctx=paint.getContext('2d')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const pause=document.querySelector('#pause')
let paused=localStorage.russStill==='1'
let period=0

function size(){
 const w=layer.clientWidth,h=layer.clientHeight
 sheet.style.transform=""
 period=Math.round(Math.max(w*.92,h*1.1))
 layer.style.setProperty('--tile',period+'px')
 // Seed the spray so the same marks reappear when the visitor scrolls back.
 let seed=1997
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const scale=Math.min(devicePixelRatio,1.5,1750/w)
 paint.width=Math.ceil(w*scale)
 paint.height=Math.ceil(h*1.4*scale)
 ctx.scale(scale,scale)
 for(let j=0;j<13;j++){
  const x=(.015+random()*.16)*w,y=random()*h*1.4
  ctx.fillStyle=['#ff1974','#e1ff28','#e9e6df','#0bc8cc'][j%4]
  for(let i=0;i<48;i++){
   const r=Math.pow(random(),1.6)*Math.min(170,w*.28),a=random()*2*Math.PI
   const left=x+r*Math.cos(a),top=y+r*Math.sin(a)
   ctx.globalAlpha=.12+random()*.66
   ctx.beginPath()
   ctx.arc(j%2?left:w-left,top,Math.pow(random(),6)*2.7+.32,0,Math.PI*2)
   ctx.fill()
  }
 }
 render()
}
function render(){
 if(paused&&!reduced.matches&&sheet.style.transform)return
 const y=reduced.matches?0:Math.max(0,scrollY)
 sheet.style.transform='translate3d(0,'+(-(y*.32%period))+'px,0)'
 paint.style.transform='translate3d(0,'+(-layer.clientHeight*.2*(1+Math.sin(y*.0018)))+'px,0)'
}
function update(){
 layer.classList.toggle('still',paused)
 pause.setAttribute('aria-pressed',String(paused))
 pause.textContent=paused?pause.dataset.play:pause.dataset.stop
 render()
}
pause.onclick=()=>{paused=!paused;localStorage.russStill=paused?'1':'0';update()}
let frame
addEventListener('scroll',()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(render)},{passive:true})
addEventListener('resize',size)
reduced.onchange=update
size()
update()


installSpray(layer)
