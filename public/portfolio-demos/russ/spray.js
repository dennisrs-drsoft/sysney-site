import {installSignature} from './signature.js'
// Coordinates describe the nozzle's route. Each stroke has a separate pen lift.
const crown=[
 'M16 138 L5 47 Q34 68 55 82 L77 13 Q91 40 106 75 L165 27 144 123 Q87 115 11 141',
 'M5 157 Q64 135 157 140','M22 169 L135 149',
 'M1 29a4 5 0 1 0 1 -1','M75 2a4 5 0 1 0 1 -1','M169 12a4 5 0 1 0 1 -1'
]
const loop=['M-4 255 Q37 162 72 78 C111 -19 39 -19 19 108 C0 242 120 143 90 91 C63 53 1 248 32 287 Q54 310 139 144','M8 228 L111 137']
const slash=['M-4 33 Q72 56 107 100 L6 79 Q58 118 90 192 L9 150 142 308','M5 111 Q31 159 113 286']
const cross=['M5 34 Q40 60 92 154','M104 39 Q76 51 0 158','M-5 193 Q56 184 138 147','M14 206 L82 183']
const arrow=['M5 120 Q153 -33 217 96 L160 67','M215 96 L224 41']
const heart=['M80 166 C53 95 -28 53 17 19 C43 5 80 43 81 59 C88 -20 184 -13 151 52 Z','M72 165 L139 87']
const pink='#ff086c',lime='#dcff23',blue='#13d6cb'
const motifs=[loop,slash,cross,heart,slash,loop,crown,cross]
const inks=[pink,lime,blue,pink,lime,pink,lime,blue]
const randomFor=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
const clamp=x=>Math.max(0,Math.min(1,x))
const tips=new Map()

// Build a grainy, feathered spray footprint once per pigment.
function tip(color){
 if(tips.has(color))return tips.get(color)
 const c=document.createElement('canvas')
 c.width=c.height=120
 const g=c.getContext('2d'),rand=randomFor(811)
 const fade=g.createRadialGradient(60,60,1,60,60,60)
 for(const [r,alpha] of [[0,'cc'],[.13,'a4'],[.23,'47'],[.35,'11'],[.7,'04'],[1,'00']])fade.addColorStop(r,color+alpha)
 g.fillStyle=fade;g.fillRect(0,0,120,120)
 g.fillStyle=color
 for(let i=0;i<550;i++){
  const a=rand()*Math.PI*2,r=rand()**1.45*59
  g.globalAlpha=rand()*.82
  g.fillRect(60+r*Math.cos(a),60+r*Math.sin(a),1.1,1.1)
 }
 tips.set(color,c)
 return c
}

function trace(paths){
 const points=[]
 for(const d of paths){
  const path=document.createElementNS('http://www.w3.org/2000/svg','path')
  path.setAttribute('d',d)
  const length=path.getTotalLength()
  for(let i=0;i<length;i+=2){
   const {x,y}=path.getPointAtLength(i)
   points.push({x,y})
  }
 }
 return points
}
const routes=new Map([...new Set([...motifs,arrow])].map(paths=>[paths,trace(paths)]))

function dot(g,x,y,r){
 g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
}
function stamp(g,stroke,i){
 const rand=randomFor((i+31)*21557+stroke.seed)
 const {x,y}=stroke.points[i]
 const pressure=stroke.width*(.98+.19*Math.sin(i*.061)+.24*rand())
 const radius=pressure*1.58
 g.globalAlpha=.38
 g.drawImage(tip(stroke.color),x-radius+rand()*2-1,y-radius+rand()*2-1,radius*2,radius*2)
 g.globalAlpha=.71
 dot(g,x+rand()*1.6-.8,y+rand()*1.6-.8,pressure*(.22+.16*rand()))
 for(let j=0;j<9;j++){
  const angle=rand()*Math.PI*2,r=pressure*(.38+rand()**2*2.9)
  g.globalAlpha=.25+rand()*.72
  dot(g,x+Math.cos(angle)*r,y+Math.sin(angle)*r,.24+rand()**8*1.25)
 }
 if(rand()<.013){
  g.globalAlpha=.8
  const h=13+rand()**2*52
  g.fillRect(x,y,1.65,h)
  dot(g,x+.8,y+h,1.8)
 }
}
function surface(s){
 const c=document.createElement('canvas'),scale=Math.min(2,s.scale*devicePixelRatio)
 c.width=Math.ceil(330*scale);c.height=Math.ceil(440*scale)
 const g=c.getContext('2d')
 g.scale(scale,scale);g.translate(55,55);g.fillStyle=s.color
 s.g=g;s.count=0
 return c
}

export function installSpray(wall){
 installSignature(wall,tip)
 const field=document.createElement('div')
 field.className='spray'
 wall.append(field)
 const mist=document.createElement('canvas')
 mist.width=mist.height=240;mist.className='mist'
 field.append(mist)
 const cloud=mist.getContext('2d')
 let strokes=[],height=0,lastY=0,burst,frame,layoutNeeded=true
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const stopped=()=>wall.classList.contains('still')||reduced.matches
 function compose(){
  for(const s of strokes)s.canvas?.remove()
  strokes=[]
  const w=wall.clientWidth,h=height=wall.clientHeight,small=w<691
  const max=document.documentElement.scrollHeight-innerHeight
  const rate=.32
  const add=(path,color,x,y,scale,at,duration,flip=false,angle=0,width=10,alpha=.87,speed=rate)=>{
   strokes.push({points:routes.get(path),color,x,y,scale,at,duration,flip,angle,width,alpha,speed,seed:strokes.length*713+29})
  }
  // An alternating trail on the outer margins, locked to the speed of the wall.
  const spacing=h*(small?.48:.42)
  const scale= Math.min(h/720, w/1280,1.38)
  for(let i=0;i*spacing<max*rate+height;i++){
   const right=i%2===1
   const y=h*.65+i*spacing
   const start=i===0?0:(y-h*.85)/rate
   add(motifs[i%8],inks[i%8],right?w-2:2,y,scale,start,h*1.38,right,0,10,.7)
  }
  // Larger accents in the open space between sections, positioned in document coordinates.
  const pageY=el=>el.getBoundingClientRect().top+scrollY
  const archive=document.querySelector('.archive')
  const heading=archive.querySelector('h2')
  const end=document.querySelector('.bottom')
  const room=w*.84-heading.getBoundingClientRect().right
  const top=pageY(archive)
  if(room>140){
   const sc=Math.min(room/215,w/1560,1.28)
   add(crown,lime,w*.81-sc*168,top+126,sc,top-h*.88,h*.74,false,-13,8,.94,1)
  }else{
   add(crown,lime,w*.71,top+33,w*.00105,top-h*.84,h*.75,false,-12,11,.96,1)
  }
  const artistY=pageY(document.querySelector('#artist'))
  add(arrow,pink,w*.52,artistY-104,Math.min(w/1170,1),artistY-h*.98,h*.62,false,-9,11,.9,1)
  const miamiY=pageY(document.querySelector('#miami'))
  add(cross,blue,w*(small?.76:.34),miamiY+(small?76:108),Math.min(w/1030,1),miamiY-h*.75,h*.69,false,-8,8,.94,1)
  const finishScale=Math.min(w/990,h/600,1.6)
  const fy=pageY(end)
  add(heart,pink,w*(small?.69:.775),fy+(small?24:200),finishScale,fy-h*.72,h*.67,false,-12,9,.96,1)
  layoutNeeded=false
 }
 function draw(y){
  const down=y>lastY
  let nozzle
  for(const s of strokes){
   const v=s.y-y*s.speed
   const fraction=clamp((y-s.at)/s.duration)
   const n=Math.floor(fraction*s.points.length)
   if(!n||v>height+200||v< -440*s.scale-80){
    if(s.canvas){s.canvas.remove();s.canvas=null;s.g=null}
    continue
   }
   if(!s.canvas){
    const c=s.canvas=surface(s)
    c.style.opacity=s.alpha
    if(s.speed!==1)c.className='margin-ink'
    c.style.width=330*s.scale+'px'
    c.style.height=440*s.scale+'px'
    field.insertBefore(c,mist)
   }
   const dx=s.flip?-s.scale:s.scale
   s.canvas.style.transform='translate3d('+s.x+'px,'+v+'px,0) rotate('+s.angle+'deg) scaleX('+(s.flip?-1:1)+') translate(-16.666667%,-12.5%)'
   if(n<s.count){s.g.clearRect(-55,-55,331,441);s.count=0}
   if(down&&n>s.count&&fraction<1){
    const {x,y:py}=s.points[n-1],a=s.angle*Math.PI/180
    nozzle={x:s.x+x*dx*Math.cos(a)-py*s.scale*Math.sin(a),y:v+x*dx*Math.sin(a)+py*s.scale*Math.cos(a),color:s.color}
   }
   while(s.count<n)stamp(s.g,s,s.count++)
  }
  if(nozzle&&!stopped())burst={...nozzle,time:performance.now()}
  lastY=y
 }
 function puff(now){
  if(!burst||stopped()){mist.hidden=true;return}
  const f=clamp((now-burst.time)/330)
  mist.hidden=f===1
  if(mist.hidden){burst=null;return}
  const rand=randomFor(992)
  cloud.clearRect(0,0,240,240)
  cloud.globalAlpha=.78*(1-f)
  cloud.drawImage(tip(burst.color),0,0,240,240)
  cloud.fillStyle=burst.color
  for(let i=0;i<105;i++){
   const a=rand()*Math.PI*2,r=rand()**1.4*(65+55*f)
   cloud.globalAlpha=(1-f)*rand()
   dot(cloud,120+r*Math.cos(a),120+r*Math.sin(a)+f*15,rand()*2+.6)
  }
  mist.style.transform='translate3d('+burst.x+'px,'+burst.y+'px,0) translate(-50%,-50%)'
  request()
 }
 function tick(now){
  frame=0
  const redraw=layoutNeeded
  if(redraw)compose()
  if(!stopped()&&(redraw||scrollY!==lastY))draw(Math.max(0,scrollY))
  if(stopped())burst=null
  puff(now)
 }
 function request(){if(!frame)frame=requestAnimationFrame(tick)}
 function rebuild(){layoutNeeded=true;request()}
 addEventListener('scroll',request,{passive:true})
 addEventListener('resize',rebuild)
 new ResizeObserver(rebuild).observe(document.querySelector('main'))
 new MutationObserver(request).observe(wall,{attributes:true,attributeFilter:['class']})
 reduced.addEventListener('change',request)
 document.fonts.ready.then(rebuild)
 request()
}
