import {refreshFields} from './ui.js'
import {$,esc,api,money,value,options,show,problem,btn} from './shared.js'
const paths={
 heart:'M20.5 5.5a5.5 5.5 0 0 0-8 .1L12 6l-.5-.4a5.5 5.5 0 0 0-8 7.6L12 21l8.5-7.8a5.5 5.5 0 0 0 0-7.7Z',
 ne:'M5 19 19 5M5 5h14v14',menu:'M2 7h20M2 16h20',down:'M12 2v20m-7-7 7 7 7-7',
 pin:'M20 10q0 4-8 12Q4 14 4 10a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 house:'M2 11 12 2l10 9m-17-2v12h5v-7h4v7h5V9',
 key:'M21 8a6 6 0 0 1-8 5.65L6 21H2v-4l7.35-7A6 6 0 1 1 21 8ZM16 7h1',
 money:'M2 5h20v14H2zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0M5 12h1m12 0h1',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-2 6 6 6',
 filter:'M2 7h6m4 0h10M2 17h12m4 0h4M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0'
}
const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[name]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon))
const grid=$('#grid'),dialog=$('dialog')
let catalog=[],filter={},favorites=new Set(JSON.parse(sessionStorage.vertice||'[]'))
const menu=open=>{
 $('nav').classList.toggle('open',open)
 $('#menu').setAttribute('aria-expanded',open)
}
$('#menu').onclick=()=>menu(!$('nav').classList.contains('open'))
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
const blank={deal:'',type:'',district:'',min:0,max:0,beds:0,parking:0,area:0}
const units=(n,unit)=>n+' '+unit+(n===1?'':'s')
const choices=k=>[...new Set(catalog.map(l=>l[k]))].sort((a,b)=>a.localeCompare(b,'pt-BR'))
function limits(max=0){
 const rent=$('#deal').value==='Alugar'
 const prices=rent?[10000,20000,30000,40000,50000]:[2000000,5000000,10000000,15000000,20000000]
 if(max&&!prices.includes(max))prices.push(max)
 $('#limit').innerHTML='<option value="0">Sem limite</option>'+prices.sort((a,b)=>a-b).map(n=>'<option value="'+n+'">'+money(n)+'</option>').join('')
 $('#limit').value=max
}
$('#deal').onchange=()=>limits()
function apply(f,scroll=true){
 filter={...blank,...f}
 for(const k of ['deal','district','type'])$('#'+k).value=filter[k]
 limits(filter.max)
 refreshFields()
 render()
 if(scroll)$('#imoveis').scrollIntoView()
}
$('#search').onsubmit=e=>{
 e.preventDefault()
 apply({deal:$('#deal').value,district:$('#district').value,type:$('#type').value,max:+$('#limit').value})
}
document.querySelectorAll('[data-deal]').forEach(a=>a.onclick=e=>{e.preventDefault();apply({deal:a.dataset.deal})})
$('#saved').onclick=()=>apply({saved:true})
$('#reset').onclick=()=>apply({})
$('#sort').onchange=render
function heart(el,l){
 const b=btn(el,icon('heart'),()=>{
 if(favorites.has(l.id))favorites.delete(l.id)
 else favorites.add(l.id)
 sessionStorage.vertice=JSON.stringify([...favorites])
 render()
 b.setAttribute('aria-pressed',favorites.has(l.id))
 },'heart')
 b.setAttribute('aria-label','Favoritar '+l.title)
 b.setAttribute('aria-pressed',favorites.has(l.id))
}
function render(){
 const f=filter
 const list=catalog.filter(l=>(!f.saved||favorites.has(l.id))&&['deal','type','district'].every(k=>!f[k]||l[k]===f[k])&&l.beds>=f.beds&&l.area>=f.area&&l.parking>=f.parking&&l.price>=f.min&&(!f.max||l.price<=f.max))
 const order=$('#sort').value
 list.sort((a,b)=>order==='up'?a.price-b.price:order==='down'?b.price-a.price:order==='new'?b.id-a.id:Number(b.featured)-Number(a.featured)||a.id-b.id)
 const active=Object.values(f).some(Boolean)
 $('#heading').innerHTML=f.saved?'Seus <em>favoritos</em>':active?'Imóveis <em>selecionados</em>':'Seleção <em>Vértice</em>'
 $('#reset').hidden=!active
 $('#count').textContent=[list.length+(list.length===1?' imóvel':' imóveis'),f.deal,f.district,f.type,f.min?'De '+money(f.min):'',f.max?'Até '+money(f.max):'',f.beds?f.beds+'+ quartos':'',f.parking?f.parking+'+ vagas':'',f.area?f.area+'+ m²':''].filter(Boolean).join(' · ')
 $('#saved').classList.toggle('marked',catalog.some(l=>favorites.has(l.id)))
 grid.replaceChildren()
 if(!list.length)grid.innerHTML='<p class="empty">'+(f.saved?'Salve imóveis pelo coração para revê-los aqui.':'Nenhum imóvel encontrado. Experimente ampliar a busca.')+'</p>'
 for(const l of list){
 const item=document.createElement('article')
 btn(item,`<span class="frame"><img src="${l.photos[0]}" alt="" loading="lazy"></span><small>${esc(l.district)} · ${l.deal==='Comprar'?'Venda':'Aluguel'}</small>
 <strong>${esc(l.title)}</strong><span class="facts">${l.area} m² · ${units(l.beds,'quarto')} · ${units(l.parking,'vaga')}</span>
 <span class="price">${value(l)}${icon('ne')}</span>`,()=>detail(l),'card')
 heart(item,l);grid.append(item)
 }
 refreshMotion()
}
$('#filters').onclick=()=>{
 show('Filtrar imóveis',`<form id="refine"><div class="fields">
 <label>Finalidade<select name="deal">${options(['Comprar','Alugar'],'Todas')}</select></label>
 <label>Tipo de imóvel<select name="type">${options(choices('type'),'Todos')}</select></label>
 <label class="full">Bairro<select name="district">${options(choices('district'),innerWidth<370?'Todos':'Todos os bairros')}</select></label>
 ${[['min','Mínimo (R$)'],['max','Máximo (R$)'],['area','Área mínima (m²)'],['beds','Quartos mínimos'],['parking','Vagas mínimas']].map(([k,t])=>'<label>'+t+'<input name="'+k+'" type="number" min="0" placeholder="Sem limite"></label>').join('')}
 </div><div class="actions"><button class="primary">Aplicar filtros</button><button type="reset">Limpar</button></div></form>`)
 const form=$('#refine')
 for(const [k,v] of Object.entries(filter))if(v&&form.elements[k])form.elements[k].value=v
 form.onsubmit=e=>{
 e.preventDefault()
 const f=Object.fromEntries(new FormData(form))
 for(const k of ['min','max','beds','area','parking'])f[k]=Number(f[k])
 if(f.max&&f.min>f.max)return problem(Error('O valor máximo deve ser maior ou igual ao mínimo.'))
 dialog.close();apply(f)
 }
}
function detail(l){
 show(l.title,`<p>${esc(l.district)}, São Paulo · ${l.type} · V${l.id}</p>
 <div class="gallery"><img src="${l.photos[0]}" alt=""><span></span></div>
 <div class="line"><strong>${value(l)}</strong><div id="like"></div></div>
 <p>${l.area} m² · ${units(l.beds,'quarto')} · ${units(l.baths,'banheiro')} · ${units(l.parking,'vaga')}</p>
 <p>${esc(l.description)}</p><div class="actions"><button class="primary" id="visit">Solicitar visita</button>
 <a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l.district+', São Paulo, Brasil')}">Ver bairro ↗</a></div>`,true)
 heart($('#like'),l)
 let n=0
 const gallery=$('.gallery')
 function change(i){
 n=(n+i+l.photos.length)%l.photos.length
 $('.gallery img').src=l.photos[n]
 $('.gallery img').alt=l.title+' · Foto '+(n+1)
 $('.gallery span').textContent=(n+1)+' / '+l.photos.length
 }
 if(l.photos.length>1){
 btn(gallery,'←',()=>change(-1),'prev').setAttribute('aria-label','Foto anterior')
 btn(gallery,'→',()=>change(1),'next').setAttribute('aria-label','Próxima foto')
 }
 change(0)
 $('#visit').onclick=()=>contact(l)
 if(l.deal==='Comprar'){
 const calc=document.createElement('details')
 calc.innerHTML=`<summary>Simular financiamento</summary>
 <div class="fields"><label>Entrada (R$)<input type="number" id="cash" min="0" max="${l.price}" value="${Math.round(l.price*.3)}"></label>
 <label>Juros efetivos anuais (%)<input type="number" id="rate" min="0" max="100" step="any" value="10"></label>
 <label>Prazo em meses<input type="number" id="months" min="1" max="480" value="360"></label></div>
 <p id="payment" aria-live="polite"></p><small>Exemplo matemático com parcelas fixas. Taxa fictícia, sem seguros, tarifas ou correção.</small>`
 $('#body').append(calc)
 calc.oninput=()=>{
 const r=(1+Number($('#rate').value)/100)**(1/12)-1,m=Number($('#months').value),sum=l.price-Number($('#cash').value)
 $('#payment').textContent=[...calc.querySelectorAll('input')].every(i=>i.value!==''&&i.checkValidity())?'Parcela estimada de '+money(r?sum*r/(1-(1+r)**(-m)):sum/m):'Revise os valores informados.'
 }
 calc.oninput()
 }
}
function contact(l){
 show(l?'Solicitar visita':'Fale conosco',`<p>${l?esc(l.title)+' · ':''}Demonstração. Use dados fictícios. O pedido fica no painel local.</p><form id="request">
 <label>Nome<input name="name" required minlength="2" maxlength="80"></label>
 <label>Telefone com DDD<input type="tel" name="phone" required maxlength="16"></label>
 <label>Mensagem<textarea name="message" maxlength="800" rows="3" placeholder="${l?'Quais dias e horários você prefere?':'Que imóvel você procura?'}"></textarea></label>
 <div class="actions"><button class="primary">Enviar solicitação</button></div></form>`)
 const form=$('#request')
 if(l)btn($('#request .actions'),'Voltar',()=>detail(l),'')
 form.onsubmit=async e=>{
 e.preventDefault()
 const data=Object.fromEntries(new FormData(form))
 data.phone=data.phone.replace(/\D/g,'')
 const submit=form.querySelector('button');submit.disabled=true
 try{
 await api('contact',{...data,id:l?.id})
 if(form.isConnected&&dialog.open)show('Solicitação registrada','<p>Simulação concluída. Nenhum dado foi enviado à imobiliária.</p>')
 }catch(err){if(form.isConnected)problem(err)}finally{submit.disabled=false}
 }
}
document.querySelectorAll('.contact').forEach(b=>b.onclick=()=>contact())
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
let frames=[],pending=false
function refreshMotion(){
 frames=[...document.querySelectorAll('.frame,.section h2')]
 draw()
}
function draw(){
 pending=false
 if(reduced.matches)return
 const h=innerHeight
 const boxes=frames.map(el=>el.getBoundingClientRect())
 $('#inicio').style.setProperty('--progress',Math.min(1,scrollY/h))
 boxes.forEach(({top,bottom,height},i)=>{
 const el=frames[i]
 const offset=el.closest('article')&&innerWidth>940?((i-1)%3)*.05:0
 el.style.setProperty('--visible',Math.max(0,Math.min(1,(1-top/h-offset)/.45,bottom/(h*.22))))
 el.style.setProperty('--travel',Math.min(1,Math.max(0,(h-top)/(h+height)))-.5)
 })
}
function queue(){if(!pending){pending=true;requestAnimationFrame(draw)}}
addEventListener('scroll',queue,{passive:true})
new ResizeObserver(queue).observe(document.body)
reduced.onchange=queue
async function load(){
 try{
 const latest=await api('catalog')
 if(Object.keys(filter).length&&JSON.stringify(latest)===JSON.stringify(catalog))return
 catalog=latest
 $('#district').innerHTML=options(choices('district'),innerWidth<370?'Todos':'Todos os bairros')
 $('#type').innerHTML=options(choices('type'),innerWidth<370?'Todos':'Todos os tipos')
 renderInitial()
 }catch(e){$('#count').textContent=e.message;grid.replaceChildren();btn(grid,'Tentar de novo',load)}
}
function renderInitial(){
 if(!Object.keys(filter).length){filter={...blank};limits();render()}
 else apply(filter,false)
}
addEventListener('focus',()=>{if(!dialog.open)load()})
load()
