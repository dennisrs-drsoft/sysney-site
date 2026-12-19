import pieces from './pecas.js?v=16'
import {studio} from './studio.js?v=16'
export function initLooks({colors,list,data,img,money,icon,sheet,dialog,addLine,save,cart}){
 const $=s=>document.querySelector(s)
 const classic=[
  ['Quadra',[11,'Branco'],[0,'Vinho']],
  ['Areia',[8,'Lilás'],[7,'Lilás']],
  ['Treino',[15,'Preto'],[53,'Marrom']]
 ]
 const featured=[['Quadra',[9,'Rosa'],[31,'Azul Claro']],['Areia',[11,'Branco'],[32,'Bordô']],['Treino',[25,'Preto'],[51,'Marrom']],['Vestidos',[4,'Azul Marinho']]]
 let ai=true,sets=featured
 const match=id=>pieces.find(x=>x.id===id)
 const label=i=>outfit.length===1?'Vestido':labels[i]
 const labels=['Parte de cima','Parte de baixo','Acessório']
 const groups=[/^(Regata|Camiseta|Top)/,/^(Shorts|Saia|Calça|Legging)/,/^Boné/]
 const make=(id,shade=Object.keys(data[id].colors)[0])=>({id,shade,fit:data[id].colors[shade].sizes.includes('U')?'U':''})
 const preview=studio({colors,icon})
 let outfit,preset
 function start(n){
  preset=n
  outfit=sets[n].slice(1).map(pair=>make(...pair))
  render()
 }
 function choices(i){
  const matches=ai?pieces.filter(x=>x.group===(outfit.length===1?3:i+1)).sort((a,b)=>Number(b.num>10)-Number(a.num>10)).map(x=>data[x.id]):list.filter(p=>groups[i].test(p.title))
  const html=matches.map(p=>'<button class="cartline" data-choose="'+p.id+'" data-slot="'+i+'">'+img(p,ai?match(p.id).shade:undefined)+'<span>'+p.name+'<small>'+(ai?match(p.id).shade+' · '+(match(p.id).num>10?'Nova · ':''):p.brand+' · ')+money(p.price)+'</small></span>'+icon('plus')+'</button>').join('')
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
   $('#model').hidden=!model
   $('#photos').hidden=model
   $('.expand').hidden=!model
   $('.mirror').classList.toggle('originals',!model)
   document.querySelectorAll('[data-view]').forEach(t=>t.setAttribute('aria-pressed',t===b))
   return
  }
  if(b.classList.contains('expand')){
   const on=$('.mirror').classList.toggle('zoomed')
   b.setAttribute('aria-pressed',on)
   b.setAttribute('aria-label',on?'Mostrar look inteiro':'Ampliar look')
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
