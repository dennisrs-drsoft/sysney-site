// Neutral studio plates, generated from a single fixed viewpoint.
// Each profile uses a separate fit map in the 887 × 1774 frame.
const width=887,height=1774
const ease=n=>Math.min(1,Math.max(0,n))
const bases=[130,157,100,105,110]
const silhouettes=[
 [11,9,24,28],
 [8,19,23,25,26,34,45,46,52],
 [15,20,21,27],
 [42,48], [13,18,22,47]
]
function lower(id){
 if([16,29,38,43].includes(id))return 0
 if([35,49,53,54].includes(id))return 2
 if([0,32].includes(id))return 3
 if([10,44,50,51,40].includes(id))return 4
 return 1
}
function colorMap(hex,base){
 const rgb=hex.match(/../g).map(n=>parseInt(n,16))
 return Array.from({length:256},(_,l)=>{
  const light=(l-base)/base
  return rgb.map(c=>Math.min(255,Math.max(0,c*.93+light*(48+c*.75)+Math.max(0,light)*14)))
 })
}
// [vertical coordinate, center line, half-width] for each garment station.
// The original model pixels stay fixed. Only fabric textures use this map.
const profiles=[
 {head:[436,31,1.06],shade:120,top:[[295,454,130],[384,454,152],[486,451,149],[581,448,130]],low:[[646,448,133],[746,448,169],[905,446,194],[1016,443,213]]},
 {head:[434,95,1.05],shade:112,top:[[353,446,126],[447,446,156],[544,445,152],[660,439,129]],low:[[693,438,131],[797,438,165],[947,437,195],[1054,437,208]]},
 {head:[440,25,1.04],shade:117,top:[[288,445,130],[371,444,151],[460,439,148],[590,435,128]],low:[[650,435,128],[750,438,163],[922,437,190],[1046,436,196]]},
 {head:[448,56,1.11],shade:108,top:[[319,451,154],[407,453,172],[519,448,171],[630,446,145]],low:[[644,450,148],[740,446,191],[919,445,229],[1052,445,233]]},
 {head:[448,26,1.07],shade:121,top:[[298,461,132],[381,458,154],[485,459,156],[615,455,131]],low:[[648,455,133],[753,451,176],[931,448,204],[1040,447,214]]}
]
const cache=new Map()
function load(name){
 if(name.startsWith('prova-')&&!cache.has(name)){
  const recent=[...cache.keys()].filter(k=>k.startsWith('prova-'))
  if(recent.length>=5)cache.delete(recent[0])
 }
 if(!cache.has(name))cache.set(name,(async()=>{
  const img=new Image()
  img.src=new URL('./assets/'+name+'.webp',import.meta.url)
  await img.decode()
  const temp=document.createElement('canvas')
  temp.width=width;temp.height=height
  const ctx=temp.getContext('2d')
  ctx.drawImage(img,0,0,width,height)
  return ctx.getImageData(0,0,width,height).data
 })().catch(e=>{cache.delete(name);throw e}))
 return cache.get(name)
}
function interpolate(y,map,source){
 let i=0
 while(i<map.length-2&&y>map[i+1][0])i++
 const a=map[i],b=map[i+1],t=(y-a[0])/(b[0]-a[0])
 const lerp=(x,z)=>x+(z-x)*t
 return [lerp(a[1],b[1]),lerp(a[2],b[2]),Math.round(lerp(source[i],source[i+1]))]
}

function mix(dest,i,color,alpha){
 if(alpha<=0)return
 for(let c=0;c<3;c++)dest[i+c]+=alpha*(color[c]-dest[i+c])
}
// Map each leg independently, excluding hands and the background between ankles.
const contour=[
 [894,231,433,434,631],[996,240,429,432,623],[1110,261,407,447,597],
 [1200,272,392,461,583],[1270,256,371,477,596],[1340,245,367,478,604],
 [1450,263,344,502,589],[1545,275,333,515,573]
]
function leggings(y,profile,out,original,texture,lut,baseLut){
 const [hip,center,half]=profile.low[2]
 const f=(y-hip)/(1586-hip)
 if(f>1)return
 const sy=Math.round(894+f*651)
 let row=0
 while(row<contour.length-2&&contour[row+1][0]<sy)row++
 const a=contour[row],b=contour[row+1],t=(sy-a[0])/(b[0]-a[0])
 const col=j=>a[j]+(b[j]-a[j])*t
 const band=width*y
 const person=x=>{
  const k=(band+x)*4
  return original[k]<185||original[k]-original[k+2]>58
 }
 for(let side=0;side<2;side++){
  const start=side?center:center-half-6
  const end=side?center+half+6:center
  let left=start,right=end
  while(left<right&&!person(left))left++
  while(right>left&&!person(right))right--
  if(right-left<10)continue
  const low=col(1+side*2),high=col(2+side*2)
  for(let x=left;x<=right;x++){
   if(!person(x))continue
   const ratio=(x-left)/(right-left)
   const sx=Math.round(low+(high-low)*ratio)
   const px=(sy*width+sx)*4
   const level=texture[px]-texture[px+2]>36?89:texture[px+1]
   const i=(band+x)*4
   const alpha=ease((y-hip+5)/60)*ease((1587-y)/3)
   if(y<hip+55)mix(out,i,baseLut[original[i+1]],1)
   mix(out,i,lut[Math.min(145,level+6)],alpha)
  }
 }
}

function drawItem(out,original,profile,style,part,texture,hex){
 const hat=part===2,top=part===0
 const baseLut=colorMap(hex,profile.shade),lut=colorMap(hex,hat?231:bases[style])
 const [hx,hy,scale]=profile.head
 const map=top?profile.top:profile.low
 const from=top?[312,410,500,607]:[645,741,898,955]
 const start=hat?hy-20:map[0][0]-22
 const end=hat?hy+142:top?map[3][0]+(style===1?160:54):style===2?1615:map[3][0]+80
 for(let y=start;y<end;y++){
  let [center,half,sy]=interpolate(y,map,from)
  if(hat){sy=Math.round((y-hy)/scale+18);center=hx;half=100*scale}
  if(sy<0||y<0)continue
  if(part===1&&style===2&&y>=map[2][0]-5){
   leggings(y,profile,out,original,texture,lut,baseLut)
   continue
  }
  const radius=hat?half:top?half*(style===3?1.8:1.22):half*1.16
  const min=Math.max(1,Math.floor(center-radius)),max=Math.min(width-1,Math.ceil(center+radius))
  const sourceCenter=hat?431:top?440:434
  for(let x=min;x<=max;x++){
   const i=(y*width+x)*4
   const r=original[i],g=original[i+1],b=original[i+2],light=(r+2*g+b)>>2
   const offset=(x-center)/half
   if(part===1&&y>820&&r-b>55&&(x<profile.low[2][1]-profile.low[2][2]-12||x>profile.low[2][1]+profile.low[2][2]+12))continue
   if(!hat){
    const region=top?y<map[3][0]+8:y<map[3][0]+4
    const gray=region?ease((55-(r-b))/18)*ease((184-r)/24)*ease((light-26)/24):0
    if(gray>0)mix(out,i,baseLut[light],gray)
    if(style===2&&part===1)continue
    if(style===0)continue
   }
   let factor=0
   if(!hat){
    if(top)factor=sy<=410?132+(sy-312)*.14:sy<=500?146+(sy-410)*.11:sy<610?156-(sy-500)*.22:134+(sy-610)*.12
    else factor=sy<=741?136+(sy-645)*.27:sy<898?162+(sy-741)*.26:202+(sy-898)*.15
   }
   const sx=Math.round(sourceCenter+offset*(hat?100:factor))
   if(sx<0||sx>=width||sy>=height)continue
   const j=(sy*width+sx)*4
   const tr=texture[j],tb=texture[j+2],l=(tr+2*texture[j+1]+tb)>>2
   let mask=ease((40-(tr-tb))/16)*ease((l-18)/25)
   if(hat)mask=ease((l-139)/48)*ease((45-tr+tb)/18)*ease((131-sy)/15)
   else if(top){
    if(sy<312&&sx<351)continue
    if(style===3&&sy>352&&sy<467&&sx>265&&sx<596)mask=1
    if(sy>(style===1?716-18*offset*offset:641))continue
    if(sy<285)continue
   }else{
    if(sy<648||sy>1004)continue
    if(style===1&&sy<714-18*offset*offset)continue
    if(Math.abs(offset)<.085&&sy>870&&sy<950&&mask<.5){mix(out,i,lut[65],1);continue}

    if(sy>790&&r-b>53&&Math.abs(offset)>.96)continue
   }
   mix(out,i,lut[l],mask)
  }
 }
}
export function studio({colors,icon}){
 const screen=document.querySelector('#model')
 const canvas=screen.querySelector('canvas'),ctx=canvas.getContext('2d')
 const work=ctx.createImageData(width,height)
 const inset=(canvas.width-width)/2
 const layer=document.createElement('canvas')
 layer.width=width;layer.height=height
 const overlay=layer.getContext('2d')
 const fade=overlay.createLinearGradient(0,0,width,0)
 fade.addColorStop(0,'transparent');fade.addColorStop(.12,'black')
 fade.addColorStop(.88,'black');fade.addColorStop(1,'transparent')
 let trials=null,current=1,selection,visible=false,version=0,painted=0
 try{current=Number(localStorage.getItem('ffa_model'))||1}catch{}
 if(!Number.isInteger(current)||current<1||current>5)current=1
 const faces=document.querySelector('#faces')
 faces.innerHTML=profiles.map((_,i)=>'<button data-model="'+(i+1)+'" aria-label="Modelo 0'+(i+1)+'"><img alt="" src="/portfolio-demos/fitforall/assets/model-'+(i+1)+'.webp" loading="lazy"></button>').join('')
 function indicate(){
  for(const b of faces.children)b.setAttribute('aria-pressed',Number(b.dataset.model)===current)
  document.querySelector('#model-number').textContent='0'+current
 }
 indicate()
 faces.onclick=e=>{
  const b=e.target.closest('[data-model]')
  if(!b)return
  current=+b.dataset.model
  try{localStorage.setItem('ffa_model',current)}catch{}
  if(screen.hidden)document.querySelector('[data-view=model]').click()
  indicate()
  paint()
 }
 const watcher=new IntersectionObserver(entries=>{
  if(!entries[0].isIntersecting)return
  watcher.disconnect()
  visible=true
  paint()
 },{rootMargin:'800px'})
 watcher.observe(screen.closest('.board'))
 async function paint(){
  if(!visible||!selection)return
  const run=++version
  const upper=silhouettes.findIndex(ids=>ids.includes(selection[0].id))
  const styles=[Math.max(0,upper),lower(selection[1]?.id),1]
  const profile=profiles[current-1]
  const loading=screen.querySelector('.loading')
  loading.textContent='Preparando o provador…'
  screen.setAttribute('aria-busy','true')
  if(painted!==current)screen.classList.remove('ready')
  try{
   const [original,...plates]=await Promise.all(trials?trials.map(n=>load('prova-'+current+'-'+n)):[load('model-'+current),...selection.map((_,i)=>load('fit'+styles[i]))])
   if(run!==version)return
   work.data.set(original)
   if(trials){
    if(plates.length){
     const low=plates[0],cut=[616,676,610,643,626][current-1]
     // Keep the tank hem above the lower layer, including loose edges.
     const tank=trials[0]===4
     const black=trials[0]===15,pink=trials[0]===14
     // Separate the longer tops from the neutral base by their fabric colors.
     const end=cut+(black?218:tank?210:pink?90:12)
     for(let y=cut-28;y<height;y++){
      const start=y*width*4
      if(y>end){
       work.data.set(low.subarray(start),start);break
      }
      for(let i=start;i<start+width*4;i+=4){
       const side=Math.min(1,Math.abs((i-start)/4-width/2)/145)
       let alpha=ease((y-cut+9+side*side*14)/18)
       if(black)alpha*=ease((original[i]-75)/15)
       if(pink)alpha*=1-ease((original[i+2]-original[i+1]-6)/9)*ease((original[i]-145)/38)
       if(tank)alpha*=1-ease((original[i]-original[i+1]-52)/29)*ease((original[i+2]-original[i+1]+14)/20)
       for(let c=i;c<i+3;c++)work.data[c]+=alpha*(low[c]-original[c])
      }
     }
    }
   }else for(const i of [1,0,2]){
    if(!selection[i])continue
    const hex=colors[selection[i].shade].slice(1)
    drawItem(work.data,original,profile,styles[i],i,plates[i],hex.length===3?hex.split('').map(c=>c+c).join(''):hex)
   }
   if(painted!==current){
    ctx.save()
    ctx.putImageData(new ImageData(original,width,height),inset,0)
    ctx.filter='blur(26px)'
    ctx.drawImage(canvas,inset+4,0,76,height,-90,-40,inset+220,height+80)
    ctx.drawImage(canvas,inset+width-80,0,76,height,inset+width-130,-40,inset+220,height+80)
    ctx.restore()
   }
   overlay.putImageData(work,0,0)
   overlay.globalCompositeOperation='destination-in'
   overlay.fillStyle=fade;overlay.fillRect(0,0,width,height)
   ctx.drawImage(layer,inset,0)
   painted=current
   screen.dataset.model=current
   canvas.setAttribute('aria-label','Modelo 0'+current+' · '+selection.map(p=>p.shade).join(', '))
   screen.classList.add('ready')
  }catch(e){
   if(run!==version)return
   screen.classList.remove('ready')
   loading.textContent='Prévia indisponível. Confira as fotos das peças.'
   console.error(e)
  }finally{if(run===version)screen.setAttribute('aria-busy','false')}
 }
 return (items,nums)=>{
  trials=nums
  selection=items
  screen.querySelector('.pins').innerHTML=items.map((p,i)=>'<button type="button" class="pin" data-swap="'+i+'" aria-label="Trocar '+(items.length===1?'vestido':['parte de cima','parte de baixo','boné'][i])+'">'+icon('plus')+'</button>').join('')
  paint()
 }
}

