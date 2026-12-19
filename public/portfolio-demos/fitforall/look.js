import pieces from './pecas.js?v=19'
import {studio} from './studio.js?v=16'
export function initLooks({colors,list,data,img,money,icon,sheet,dialog,addLine,save,cart}){
 const $=s=>document.querySelector(s)
 const classic=[
  ['Quadra',[11,'Branco'],[0,'Vinho']],
  ['Areia',[8,'Lilás'],[7,'Lilás']],
  ['Treino',[15,'Preto'],[53,'Marrom']]
 ]
 const featured=[['Quadra',[11,'Branco'],[31,'Azul Claro']],['Areia',[9,'Rosa'],[7,'Branco']],['Treino',[15,'Preto'],[0,'Vinho']],['Vestidos',[4,'Azul Marinho']]]
 let ai=true,sets=featured
 const match=id=>pieces.find(x=>x.id===id)
 const label=i=>outfit.length===1?'Vestido':labels[i]
 const labels=['Parte de cima','Parte de baixo','Acessório']
 const groups=[/^(Regata|Camiseta|Top)/,/^(Shorts|Saia|Calça|Legging)/,/^Boné/]
 const make=(id,shade=Object.keys(data[id].colors)[0])=>({id,shade,fit:data[id].colors[shade].sizes.includes('U')?'U':''})
 const setZoom=installZoom($('.mirror'))
 const preview=studio({colors,icon})
 let outfit,preset
 function start(n){
  preset=n
  outfit=sets[n].slice(1).map(pair=>make(...pair))
  render()
 }
 function choices(i){
  const matches=ai?pieces.filter(x=>x.group===(outfit.length===1?3:i+1)).sort((a,b)=>b.num-a.num).map(x=>data[x.id]):list.filter(p=>groups[i].test(p.title))
  const html=matches.map(p=>'<button class="cartline" data-choose="'+p.id+'" data-slot="'+i+'">'+img(p,ai?match(p.id).shade:undefined)+'<span>'+p.name+'<small>'+(ai?match(p.id).shade+' · '+(match(p.id).num===17?'Nova · ':''):p.brand+' · ')+money(p.price)+'</small></span>'+icon('plus')+'</button>').join('')
  sheet(label(i),html)
 }
 function photo(i){
  const item=outfit[i],p=data[item.id]
  return '<button class="print" data-swap="'+i+'" aria-label="Trocar '+p.name.replaceAll('"','&quot;')+'">'+img(p,item.shade)+'<span>0'+(i+1)+' / '+label(i)+'</span></button>'
 }
 function slot({id,shade,fit},i){
  const p=data[id]
  const swatches=(ai?[shade]:Object.keys(p.colors)).map(c=>'<button type="button" class="swatch '+(c===shade?'sel':'')+'" data-color="'+c+'" title="'+c+'" aria-label="'+c+'" aria-pressed="'+(c===shade)+'"></button>').join('')
  const sizes=['P','M','G','GG','U'].filter(s=>p.colors[shade].sizes.includes(s)).map(s=>'<button data-size="'+s+'" aria-pressed="'+(fit===s)+'">'+(s==='U'?'Único':s)+'</button>').join('')
  return '<div class="slot" data-slot="'+i+'"><button class="mini" data-swap="'+i+'" aria-label="Trocar peça '+(i+1)+'">'+img(p,shade)+'</button><div class="row"><span class="label">0'+(i+1)+' / '+label(i)+'</span><button class="under" data-swap="'+i+'">Trocar</button></div>'+
   '<div class="row desc"><strong>'+p.name+'</strong><span>'+money(p.price)+'</span></div>'+
   '<div class="variants"><div class="palette">'+swatches+'<small>'+shade+'</small></div><div class="sizes" role="group" aria-label="Tamanho da peça '+(i+1)+'">'+sizes+'</div></div>'+
   (i===2?'<button class="under" data-drop>Retirar acessório</button>':'')+'</div>'
 }
 function render(){
  $('.presets').innerHTML=sets.map(([name],i)=>'<button data-set="'+i+'" aria-pressed="'+(preset===i)+'">'+name+'</button>').join('')
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',ai===(b.dataset.mode==='ai')))
  $('.legend').textContent=ai?'Prévia por IA em uma cor por peça. O tamanho não altera a imagem. Consulte as fotos originais para ver os detalhes.':'Simulação de cores e cortes aproximados. O tamanho não altera a imagem.'
  preview(outfit,ai?outfit.map(p=>match(p.id).num):null)
  if(ai&&outfit[1]?.id===30) $('.legend').textContent='A loja indica Cinza, mas a foto tem tom azul-marinho. Prévia por IA, sem previsão de caimento.'
  $('#photos').innerHTML=outfit.map((_,i)=>photo(i)).join('')
  $('#slots').innerHTML=outfit.map(slot).join('')+(!ai&&outfit.length===2?'<button class="extra" data-swap="2">'+icon('plus')+' Incluir um boné</button>':'')
  $('#pieces').textContent='Total · '+outfit.length+(outfit.length===1?' peça':' peças')
  $('#sum').textContent=money(outfit.reduce((sum,x)=>sum+data[x.id].price,0))
  $('#lookError').textContent=''
 }
 function change(i,item){
  outfit[i]=item
  preset=-1
  render()
 }
 dialog.addEventListener('click',e=>{
  const b=e.target.closest('[data-choose]')
  if(!b)return
  const i=+b.dataset.slot
  dialog.close()
  if(outfit[i]?.id!==+b.dataset.choose)change(i,make(+b.dataset.choose,ai?match(+b.dataset.choose).shade:undefined))
  $('.slot[data-slot="'+i+'"] [data-swap]').focus({preventScroll:true})
 })
 $('#look').addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  const d=b.dataset
  if(d.mode){
   if(ai!==(d.mode==='ai')){ai=!ai;sets=ai?featured:classic;start(0)}
   return
  }
  if(d.view){
   const model=d.view==='model'
   if(!model)setZoom(false)
   $('#model').hidden=!model
   $('#photos').hidden=model
   $('.expand').hidden=!model
   $('.mirror').classList.toggle('originals',!model)
   document.querySelectorAll('[data-view]').forEach(t=>t.setAttribute('aria-pressed',t===b))
   return
  }
  if(b.classList.contains('expand')){
   setZoom(!$('.mirror').classList.contains('zoomed'))
   return
  }
  if('set' in d){start(+d.set);$('.presets [aria-pressed=true]').focus({preventScroll:true});return}
  if('swap' in d){choices(+d.swap);return}
  if('drop' in d){outfit.pop();render();$('.extra').focus({preventScroll:true});return}
  const row=b.closest('.slot')
  if(row){
   const i=+row.dataset.slot
   if(d.color&&d.color!==outfit[i].shade){
    const next=make(outfit[i].id,d.color)
    if(data[next.id].colors[next.shade].sizes.includes(outfit[i].fit))next.fit=outfit[i].fit
    change(i,next)
    $('.slot[data-slot="'+i+'"] .sel').focus({preventScroll:true})
   }
   if(d.size){
    outfit[i].fit=d.size
    row.querySelectorAll('[data-size]').forEach(el=>el.setAttribute('aria-pressed',el===b))
    row.classList.remove('invalid')
    $('#lookError').textContent=''
   }
  }
  if(b.id==='addLook'){
   const missing=outfit.findIndex(item=>!data[item.id].colors[item.shade].sizes.includes(item.fit))
   if(missing>=0){
    const target=$('.slot[data-slot="'+missing+'"]')
    $('#lookError').textContent='Escolha o tamanho da '+(outfit.length===1?'peça':label(missing).toLowerCase())+'.'
    target.classList.add('invalid')
    target.querySelector('[data-size]').focus({preventScroll:true})
    target.scrollIntoView({block:'center'})
    return
   }
   outfit.forEach(addLine);save();cart()
  }
 })
 start(0)
 if(new URLSearchParams(location.search).get('peca')==='30-0')change(1,make(30,'Cinza'))
 return {
  accepts:(p,shade)=>match(p.id)?.shade===shade||groups.some(group=>group.test(p.title)),
  tryOn(p,shade,fit){
   const real=match(p.id)?.shade===shade
   const dress=real&&match(p.id).group===3
   const i=dress?0:groups.findIndex(group=>group.test(p.title))
   if(i<0)return
   if(ai!==real||dress||outfit.length===1){
    ai=real;sets=ai?featured:classic
    outfit=dress?[]:sets[0].slice(1).map(pair=>make(...pair))
   }
   const item=make(p.id,shade)
   if(p.colors[shade].sizes.includes(fit))item.fit=fit
   dialog.close()
   change(i,item)
   $('[data-view="model"]').click()
   if($('.mirror').classList.contains('zoomed'))$('.expand').click()
   $('#look').scrollIntoView()
  }
 }
}

function installZoom(frame){
 const area=frame.querySelector('#model'),canvas=area.querySelector('canvas'),button=frame.querySelector('.expand')
 const hint=document.createElement('span')
 hint.className='pan-hint'
 hint.textContent='Arraste para explorar'
 hint.setAttribute('aria-hidden','true')
 frame.append(hint)
 let active=false,drag=null,x=0,y=0,maxX=0,up=0,down=0
 function move(dx,dy){
  x=Math.max(-maxX,Math.min(maxX,dx))
  y=Math.max(-up,Math.min(down,dy))
  canvas.style.translate='calc(-50% + '+x+'px) '+y+'px'
 }
 function measure(){
  if(!active)return
  const scale=parseFloat(getComputedStyle(frame).getPropertyValue('--look-scale'))
  const height=area.clientHeight
  const excess=height*(scale-1)
  maxX=Math.max(0,Math.min(area.clientWidth*.34,(height*canvas.width/canvas.height*scale-area.clientWidth)/2-1))
  down=excess*.37
  up=excess-down
  move(x,y)
 }
 function stop(e){
  if(!drag||e&&e.pointerId!==drag.id)return
  const id=drag.id
  drag=null
  area.classList.remove('dragging')
  if(area.hasPointerCapture(id))area.releasePointerCapture(id)
 }
 function setZoom(on){
  stop()
  pinch=null
  frame.classList.remove('pinching')
  frame.style.removeProperty('--look-scale')
  active=on
  frame.classList.toggle('zoomed',on)
  button.setAttribute('aria-pressed',String(on))
  button.setAttribute('aria-label',on?'Mostrar look inteiro. Use as setas para mover ou Escape para sair.':'Ampliar look')
  hint.hidden=!on
  x=y=0
  canvas.style.removeProperty('translate')
  if(on)measure()
 }
 area.addEventListener('pointerdown',e=>{
  if(!active||pinch||drag||e.button!==0||!e.isPrimary)return
  area.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,left:e.clientX-x,top:e.clientY-y}
  area.classList.add('dragging')
  button.focus({preventScroll:true})
 })
 area.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return
  hint.hidden=true
  move(e.clientX-drag.left,e.clientY-drag.top)
 })
 for(const type of ['pointerup','pointercancel','lostpointercapture'])area.addEventListener(type,stop)
 // A pinch from the full view is temporary. The button keeps a zoomed view open.
 let pinch=null
 function pair(touches){
  const [a,b]=touches,r=area.getBoundingClientRect()
  return {
   cx:(a.clientX+b.clientX)/2-r.left-r.width*.5,
   cy:(a.clientY+b.clientY)/2-r.top-r.height*.37,
   distance:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))
  }
 }
 function begin(e){
  if(e.touches.length!==2||!area.classList.contains('ready'))return
  if(e.cancelable)e.preventDefault()
  stop()
  const {cx,cy,distance}=pair(e.touches)
  const scale=parseFloat(getComputedStyle(canvas).scale)||1
  const pinned=pinch?.pinned??active
  if(!active)setZoom(true)
  pinch={cx:cx-x,cy:cy-y,distance,scale,pinned}
  hint.hidden=true
  frame.classList.add('pinching')
  frame.style.setProperty('--look-scale',String(scale))
  measure()
 }
 function updatePinch(e){
  if(!pinch)return
  if(e.cancelable)e.preventDefault()
  if(e.touches.length!==2)return
  const {cx,cy,distance}=pair(e.touches)
  const scale=Math.max(1,Math.min(4,pinch.scale*distance/pinch.distance))
  frame.style.setProperty('--look-scale',String(scale))
  measure()
  move(cx-pinch.cx*scale/pinch.scale,cy-pinch.cy*scale/pinch.scale)
 }
 function finishPinch(e){
  if(!pinch)return
  if(e?.touches.length===2)return begin(e)
  if(e?.touches.length>2)return
  const keep=pinch.pinned&&parseFloat(frame.style.getPropertyValue('--look-scale'))>1.04
  pinch=null
  frame.classList.remove('pinching')
  if(!keep)setZoom(false)
 }
 area.addEventListener('touchstart',begin,{passive:false})
 area.addEventListener('touchmove',updatePinch,{passive:false})
 area.addEventListener('touchend',finishPinch)
 area.addEventListener('touchcancel',()=>setZoom(false))
 window.addEventListener('blur',()=>{stop();finishPinch()})
 new ResizeObserver(measure).observe(area)
 button.addEventListener('keydown',e=>{
  if(!active)return
  const step=e.shiftKey?100:38
  const delta={ArrowUp:[0,-step],ArrowDown:[0,step],ArrowLeft:[-step,0],ArrowRight:[step,0]}[e.key]
  if(!delta)return
  e.preventDefault()
  hint.hidden=true
  move(x+delta[0],y+delta[1])
 })
 document.addEventListener('keydown',e=>{
  if(active&&e.key==='Escape'&&!document.querySelector('dialog[open]'))setZoom(false)
 })
 return setZoom
}
