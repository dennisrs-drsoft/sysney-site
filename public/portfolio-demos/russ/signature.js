// Gesture paths trace the new Russ mark in its proportionate 600 × 712 coordinate space.
const pink='#ff087e',lime='#dfff18',white='#fff9ee'
const strokes=[
 ['M14 455 C150 350 362 298 487 309 C552 312 590 336 570 379 Q552 412 473 450 Q319 530 144 595 Q91 620 67 632',43,pink],
 ['M42 484 C151 385 379 325 505 334 Q567 337 557 365 Q519 408 429 453 L145 587 Q270 592 400 631 Q486 660 561 701',42,white],
 ['M130 597 Q245 615 377 650 Q467 674 519 702',25,lime],
 ['M139 253 L170 351 M491 203 L470 318',25,lime],
 ['M156 220 L247 292 L302 145 M313 145 L379 274 L467 175',28,white],
 ['M165 241 L247 305 L303 169 M323 168 L379 291 L466 195',12,lime],
 ['M122 131 a45 45 0 1 1 0 90 a45 45 0 1 1 0 -90',25,pink],
 ['M303 27 a43 43 0 1 1 0 86 a43 43 0 1 1 0 -86',30,pink],
 ['M495 83 a45 45 0 1 1 0 90 a45 45 0 1 1 0 -90',25,pink],
]
function path(){
 const points=[]
 for(const [d,r,color] of strokes){
  const p=document.createElementNS('http://www.w3.org/2000/svg','path')
  p.setAttribute('d',d)
  const length=p.getTotalLength()
  for(let i=0;i<=Math.ceil(length/3);i++){
   const {x,y}=p.getPointAtLength(i*3)
   points.push({x,y,r,color})
  }
 }
 return points
}
// Transparent margins leave room for the spray on all four sides of the new mark.
const width=600,height=712,padding=84,canvasWidth=width+padding*2,canvasHeight=height+padding*2
function context(canvas=document.createElement('canvas')){
 canvas.width=canvasWidth*2;canvas.height=canvasHeight*2
 const g=canvas.getContext('2d')
 g.scale(2,2)
 g.translate(padding,padding)
 return g
}
function drawLayer(dst,src){dst.drawImage(src.canvas,-padding,-padding,canvasWidth,canvasHeight)}
function clearLayer(g){g.clearRect(-padding,-padding,canvasWidth,canvasHeight)}
function painter(section,tip){
 const points=path(),g=context(section.querySelector('canvas'))
 const mask=context(),spray=context(),source=context(),stencil=context()
 // The supplied logo is the stencil itself, preserving every original pigment and brush edge.
 source.drawImage(section.querySelector('img'),0,0,width,height)
 let count=0,burst=-Infinity
 function paint(i){
  const {x,y,r,color}=points[i]
  let seed=i*74747+1997
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  mask.beginPath();mask.arc(x,y,r+1,0,Math.PI*2);mask.fill()
  const size=r*(2.2+random()*.6)
  spray.globalAlpha=.12
  spray.drawImage(tip(color),x-size/2,y-size/2,size,size)
  spray.fillStyle=color
  for(let j=0;j<6;j++){
   const a=random()*Math.PI*2,radius=r*(.42+random()**2*1.2)
   spray.globalAlpha=.2+.75*random()
   spray.beginPath()
   spray.arc(x+radius*Math.cos(a),y+radius*Math.sin(a),.22+random()**9*1.25,0,Math.PI*2)
   spray.fill()
  }
  if(random()<.006){
   const h=9+random()*24
   spray.globalAlpha=.82
   spray.fillRect(x,y,1.15,h)
   spray.beginPath();spray.arc(x+.6,y+h,1.35,0,Math.PI*2);spray.fill()
  }
 }
 // Reuse the previous prefix while scrubbing backwards instead of repainting every speck.
 let checkpoint
 function rewind(n){
  if(!checkpoint||n<checkpoint.n||n-checkpoint.n>160){
   count=0
   clearLayer(spray);clearLayer(mask)
   const prefix=Math.max(0,n-90)
   while(count<prefix)paint(count++)
   checkpoint??={mask:context(),spray:context()}
   checkpoint.n=count
   for(const [dst,src] of [[checkpoint.mask,mask],[checkpoint.spray,spray]]){
    dst.globalCompositeOperation='copy'
    drawLayer(dst,src)
   }
  }else{
   count=checkpoint.n
   for(const [dst,src] of [[mask,checkpoint.mask],[spray,checkpoint.spray]]){
    dst.save();dst.globalCompositeOperation='copy';dst.globalAlpha=1
    drawLayer(dst,src);dst.restore()
   }
  }
 }
 return (progress,now)=>{
  const n=Math.floor(progress*points.length)
  if(n!==count){
   if(n<count){
    rewind(n)
    burst=-Infinity
   }else burst=now
   while(count<n)paint(count++)
   stencil.globalCompositeOperation='copy'
   drawLayer(stencil,source)
   stencil.globalCompositeOperation='destination-in'
   drawLayer(stencil,mask)
  }else if(!n)return false
  clearLayer(g)
  if(!n)return false
  drawLayer(g,spray)
  // Resolve the whole supplied mark at the end, including tiny brush tips outside the gesture paths.
  const reveal=Math.max(0,Math.min(1,(progress-.91)/.09))
  if(reveal<1){g.globalAlpha=1-reveal;drawLayer(g,stencil)}
  if(reveal>0){g.globalAlpha=reveal;drawLayer(g,source)}
  g.globalAlpha=1
  const age=(now-burst)/360
  if(age>=1)return false
  const {x,y,color}=points[n-1],r=41+age*24
  g.globalAlpha=1-age;g.drawImage(tip(color),x-r,y-r,r*2,r*2);g.globalAlpha=1
  return true
 }
}
export function installSignature(wall,tip){
 const section=document.getElementById('signature')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let render,frame
 function request(){if(!frame)frame=requestAnimationFrame(tick)}
 function tick(now){
  frame=0
  const rest=wall.classList.contains('still')||reduced.matches
  section.classList.toggle('static',rest)
  if(rest||!render)return
  const remaining=document.documentElement.scrollHeight-innerHeight-scrollY
  const span=Math.max(340,innerHeight*.80)
  const progress=Math.max(0,Math.min(1,(span-remaining)/(span*.94)))
  if(render(progress,now))request()
 }
 const observer=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting)return
  observer.disconnect()
  section.querySelector('img').decode().then(()=>{
   render=painter(section,tip)
   section.classList.add('ready')
   request()
  }).catch(()=>section.classList.remove('ready'))
 },{rootMargin:'1100px 0px'})
 observer.observe(section)
 addEventListener('scroll',request,{passive:true})
 addEventListener('resize',request)
 new ResizeObserver(request).observe(document.body)
 new MutationObserver(request).observe(wall,{attributes:true,attributeFilter:['class']})
 reduced.addEventListener('change',request)
 request()
}
