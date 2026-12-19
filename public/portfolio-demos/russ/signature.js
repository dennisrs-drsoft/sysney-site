// Each gesture follows the original mark in its own 600 x 337 coordinate space.
const strokes=[
 ['M159 185 Q135 232 118 287',14],
 ['M109 215 C166 185 221 177 228 194 S168 229 121 246 Q177 252 225 265',15],
 ['M256 185 Q213 292 246 266 Q281 245 302 179 L280 269',14],
 ['M370 201 L385 170 C369 161 295 209 323 213 Q413 224 377 237 L282 287',15],
 ['M455 198 L469 165 C445 167 379 207 406 211 Q503 219 463 237 L367 282',15],
 ['M238 101 L245 153 Q291 142 344 148 L350 100',9],
 ['M242 141 Q294 131 345 137',8],
 ['M244 91 L271 115 286 78 M299 78 L314 115 344 86',8],
 ['M244 160 Q295 151 346 157',7],
 ['M230 66 a8 8 0 1 1 -.1 0',6],
 ['M292 39 a9 9 0 1 1 -.1 0',6],
 ['M356 62 a8 8 0 1 1 -.1 0',6]
]
function path(){
 const points=[]
 for(const [d,r] of strokes){
  const p=document.createElementNS('http://www.w3.org/2000/svg','path')
  p.setAttribute('d',d)
  const length=p.getTotalLength()
  for(let i=0;i<=Math.ceil(length/2);i++){
   const {x,y}=p.getPointAtLength(i*2)
   points.push({x,y,r,color:y<163&&x<364?'#ddff21':'#fff9eb'})
  }
 }
 return points
}
// Reserve transparent space for the spray beyond the mark's original 600 × 337 frame.
const width=600,height=337,padding=48,canvasHeight=height+padding*2
function context(canvas=document.createElement('canvas')){
 canvas.width=width*2;canvas.height=canvasHeight*2
 const g=canvas.getContext('2d')
 g.scale(2,2)
 g.translate(0,padding)
 return g
}
function drawLayer(dst,src){dst.drawImage(src.canvas,0,-padding,width,canvasHeight)}
function clearLayer(g){g.clearRect(0,-padding,width,canvasHeight)}
function painter(section,tip){
 const points=path(),g=context(section.querySelector('canvas'))
 const mask=context(),spray=context(),source=context(),stencil=context()
 // Use the original signature as a stencil to preserve its brush edges.
 source.drawImage(section.querySelector('img'),0,0,width,height)
 const pixels=source.getImageData(0,0,width*2,canvasHeight*2),data=pixels.data
 for(let i=0;i<data.length;i+=4){
  const crown=i<width*2*(326+padding*2)*4 && (i/4)%(width*2)<728
  data[i+3]=(data[i]-25)*1.13
  data[i]=crown?221:255;data[i+1]=crown?255:249;data[i+2]=crown?33:235
 }
 source.putImageData(pixels,0,0)
 let count=0,burst=-Infinity
 function paint(i){
  const {x,y,r,color}=points[i]
  let seed=i*74747+1997
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  mask.beginPath();mask.arc(x,y,r+1,0,Math.PI*2);mask.fill()
  const size=r*(3+random())
  spray.globalAlpha=.16
  spray.drawImage(tip(color),x-size/2,y-size/2,size,size)
  spray.fillStyle=color
  for(let j=0;j<9;j++){
   const a=random()*Math.PI*2,radius=r*(.35+random()**2*2.4)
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
  drawLayer(g,stencil)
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
