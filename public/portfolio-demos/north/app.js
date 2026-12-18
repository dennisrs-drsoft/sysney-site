import {$,esc,api,money,opts,icon,btn,drawer,box,show,problem,summary,orderNumber,orderDetails} from './common.js'
import {groups,sizes,totals} from './store.js'
const secret=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>x.toString(16).padStart(2,'0')).join('')
const owner=sessionStorage.northOwner ||= secret()
const stored=(key,fallback)=>{try{return JSON.parse(sessionStorage[key])??fallback}catch{return fallback}}
const saved=new Set(stored('northSaved',[]))
const grid=$('#grid')
let products=[],filters={},cart=stored('northCart',[]),promo=stored('northPromo',null),draft={}
const get=id=>products.find(p=>p.id===id)
const same=(a,b)=>a.id===b.id&&a.color===b.color&&a.size===b.size
const matches=(v,c,s)=>v.color===c&&v.size===s
const stock=l=>get(l.id)?.variants.find(v=>matches(v,l.color,l.size))?.stock||0
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
function saveCart(){
 if(!cart.length)promo=null
 sessionStorage.northCart=JSON.stringify(cart)
 sessionStorage.northPromo=JSON.stringify(promo)
 $('#bag b').textContent=cart.reduce((s,l)=>s+l.qty,0)
}
function toggle(id){
 if(saved.has(id))saved.delete(id);else saved.add(id)
 sessionStorage.northSaved=JSON.stringify([...saved])
 render()
}
function heart(parent,p){
 const h=btn(parent,icon('heart'),()=>{toggle(p.id);h.setAttribute('aria-pressed',saved.has(p.id))},'heart')
 h.setAttribute('aria-label','Favoritar '+p.name)
 h.setAttribute('aria-pressed',saved.has(p.id))
}
function render(){
 const f=filters
 const list=products.filter(p=>(!f.group||p.group===f.group)&&(!f.saved||saved.has(p.id))&&(!f.max||p.price<=f.max)&&(!f.q||norm([p.name,p.group,...p.variants.map(v=>v.color)].join(' ')).includes(norm(f.q)))&&
 (!f.color&&!f.size||p.variants.some(v=>v.stock&&(!f.color||f.color===v.color)&&(!f.size||v.size===f.size))))
 const sort=$('#sort').value
 list.sort((a,b)=>sort==='up'?a.price-b.price:sort==='down'?b.price-a.price:sort==='new'?b.id-a.id:0)
 $('#heading').textContent=f.saved?'Favoritos':f.group||'Novidades'
 $('#favorites').classList.toggle('marked',products.some(p=>saved.has(p.id)))
 const labels=[f.q,f.color,f.size,f.max?money(f.max):''].filter(Boolean)
 $('#applied').hidden=!Object.values(f).some(Boolean)
 $('#applied span').textContent=[list.length+(list.length===1?' peça':' peças'),...labels].join(' · ')
 grid.replaceChildren()
 if(!list.length)grid.innerHTML='<p class="empty">'+(f.saved?'Nenhum favorito nesta seleção.':'Nenhuma peça encontrada. Experimente outros filtros.')+'</p>'
 for(const p of list){
 const item=document.createElement('article')
 const available=p.variants.some(v=>v.stock)
 const card=btn(item,`<span class="frame"><span class="images"><img src="${p.photos[0]}" loading="lazy" alt="">${p.photos[1]?'<img src="'+p.photos[1]+'" alt="" loading="lazy">':''}</span>
 <span class="quick">${available?icon('plus'):'Esgotado'}</span></span>
 <span class="between"><strong>${esc(p.name)}</strong><span>${money(p.price)}</span></span>
 <small>${esc([...new Set(p.variants.map(v=>v.color))].join(' / '))}</small>`,()=>detail(p),'card')
 heart(item,p);grid.append(item)
 }
 queue()
}
function browse(f={}){
 if(drawer.open)drawer.close()
 filters=f;render();$('#colecao').scrollIntoView()
}
function menu(open){
 $('nav').classList.toggle('open',open)
 $('#menu').setAttribute('aria-expanded',open)
}
$('#menu').onclick=()=>menu(!$('nav').classList.contains('open'))
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>browse(i?{group:groups[i-1]}:{}))
$('#explore').onclick=e=>{e.preventDefault();browse()}
$('#sort').onchange=render
$('#clear').onclick=()=>browse()
$('#favorites').onclick=()=>browse({saved:true})
$('#filter').onclick=()=>{
 const colors=[...new Set(products.flatMap(p=>p.variants.map(v=>v.color)))].sort()
 show('Filtros',`<form><label>Categoria<select name="group"><option value="">Todas</option>${opts(groups,filters.group)}</select></label>
 <label>Tamanho<select name="size"><option value="">Todos</option>${opts(sizes,filters.size)}</select></label>
 <label>Cor<select name="color"><option value="">Todas</option>${opts(colors,filters.color)}</select></label>
 <label>Preço máximo (R$)<input type="number" name="max" step=".01" min="0" value="${filters.max?filters.max/100:''}"></label>
 <button class="black">Aplicar filtros</button></form>`)
 $('#content form').onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));browse({...filters,...f,max:Math.round(f.max*100)})}
 btn(box,'Limpar tudo',()=>browse())
}
function preview(p,parent){
 btn(parent,`<img alt="" src="${p.photos[0]}"><span>${esc(p.name)}<small>${money(p.price)}</small></span>${icon('arrow')}`,()=>detail(p),'mini')
}
$('#search').onclick=()=>{
 show('Buscar',`<form><label>Produto, categoria ou cor<input name="q" type="search" placeholder="Ex. jaqueta" autocomplete="off" maxlength="70"></label><button class="black">Buscar na coleção</button></form><div id="hits"></div>`)
 const input=$('#content input')
 input.oninput=()=>{
 const results=products.filter(p=>norm([p.name,p.group,...p.variants.map(v=>v.color)].join(' ')).includes(norm(input.value.trim())))
 $('#hits').replaceChildren()
 results.slice(0,5).forEach(p=>preview(p,$('#hits')))
 if(!results.length)$('#hits').textContent='Nenhuma peça encontrada.'
 }
 input.form.onsubmit=e=>{e.preventDefault();browse({q:input.value.trim()})}
 input.oninput();input.focus()
}
$('#look').onclick=()=>{
 show('Comprar o look')
 products.filter(p=>[1,2,3].includes(p.id)).forEach(p=>preview(p,box))
 if(!box.children.length)box.textContent='Look indisponível.'
}
function detail(p){
 let index=0,color=filters.color&&p.variants.some(v=>v.color===filters.color)?filters.color:p.variants[0].color,size=''
 show(p.name,`<div class="detail"><div class="gallery"><img src="${p.photos[0]}" alt="${esc(p.name)}"><b></b></div>
 <div><div class="between"><h3>${money(p.price)}</h3><div id="like"></div></div>
 <p>${esc(p.description)}</p><h4>Cor</h4><div class="choices-row" id="colors"></div>
 <h4>Tamanho</h4><div class="choices-row" id="sizes"></div><p id="availability" role="status"></p>
 <button class="black" id="add">Adicionar à sacola ${icon('bag')}</button>
 <details><summary>Entrega</summary><p>Frete normal de R$ 19,90 ou grátis a partir de R$ 499. Entrega expressa por R$ 34,90.</p></details></div></div>`,'wide')
 heart($('#like'),p)
 const gallery=$('.gallery')
 function change(step){
 index=(index+step+p.photos.length)%p.photos.length
 $('.gallery img').src=p.photos[index]
 $('.gallery b').textContent=index+1+' / '+p.photos.length
 }
 if(p.photos.length>1){
 btn(gallery,'←',()=>change(-1),'prev').setAttribute('aria-label','Anterior')
 btn(gallery,'→',()=>change(1),'next').setAttribute('aria-label','Próxima')
 }
 change(0)
 function redraw(){
 $('#colors').replaceChildren();$('#sizes').replaceChildren()
 for(const c of new Set(p.variants.map(v=>v.color))){
 const b=btn($('#colors'),esc(c),()=>{color=c;size='';redraw();$('#colors [aria-pressed=true]').focus()},'option')
 b.setAttribute('aria-pressed',c===color)
 }
 const variants=p.variants.filter(v=>v.color===color)
 if(variants.length===1&&variants[0].stock)size=variants[0].size
 for(const v of variants){
 const b=btn($('#sizes'),v.size,()=>{size=v.size;redraw();$('#sizes [aria-pressed=true]').focus()},'option')
 b.disabled=!v.stock;b.setAttribute('aria-pressed',size===v.size)
 }
 const has=variants.some(v=>v.stock)
 $('#availability').textContent=!has?'Esgotado':size?'Disponível para envio':'Selecione seu tamanho'
 $('#add').disabled=!size||!has
 }
 redraw()
 $('#add').onclick=()=>{
 const line={id:p.id,color,size,qty:1,name:p.name,price:p.price,photo:p.photos[0]}
 const existing=cart.find(l=>same(l,line))
 if((existing?.qty||0)>=stock(line))return problem(Error('Todas as unidades disponíveis já estão na sacola.'))
 if(existing)existing.qty++;else cart.push(line)
 saveCart();bag()
 }
}
function bag(){
 show('Sacola')
 if(!cart.length){
 box.innerHTML='<p>Sua sacola está vazia.</p>';btn(box,'Explorar coleção',()=>browse(),'black');return
 }
 let ready=true
 for(const l of cart){
 const p=get(l.id),available=stock(l)
 if(p){l.price=p.price;l.name=p.name;l.photo=p.photos[0]}
 const el=document.createElement('div')
 el.className='mini'
 el.innerHTML=`<img src="${esc(l.photo)}" alt=""><div>${esc(l.name)}<small>${esc(l.color)} · ${esc(l.size)}</small><div class="qty"></div></div><div>${money(l.qty*l.price)}</div>`
 const qty=el.querySelector('.qty')
 function adjust(q){
 l.qty+=q
 if(!l.qty)cart=cart.filter(c=>c!==l)
 saveCart();bag()
 }
 btn(qty,'−',()=>adjust(-1),'').setAttribute('aria-label','Diminuir quantidade')
 qty.append(String(l.qty))
 const plus=btn(qty,'+',()=>adjust(1),'')
 plus.disabled=l.qty>=available;plus.setAttribute('aria-label','Aumentar quantidade')
 btn(el.lastChild,'Remover',()=>adjust(-l.qty),'remove')
 if(l.qty>available){ready=false;el.querySelector('small').append(' · Disponível: '+available)}
 box.append(el)
 }
 saveCart()
 box.insertAdjacentHTML('beforeend','<form id="coupon"><input aria-label="Cupom" required placeholder="Cupom de desconto" maxlength="20"><button>Aplicar</button></form>')
 if(promo)btn(box,esc(promo.code)+' · −'+Number(promo.percent)+'% ×',()=>{promo=null;saveCart();bag()},'tag')
 $('#coupon').onsubmit=async e=>{
 e.preventDefault()
 const code=$('#coupon input').value.trim().toUpperCase()
 try{const {percent}=await api('coupon',{code});promo={code,percent};saveCart();if(e.target.isConnected)bag()}catch(e){problem(e)}
 }
 box.insertAdjacentHTML('beforeend',summary(totals(cart,promo?.percent)))
 btn(box,'Finalizar compra '+icon('arrow'),checkout,'black').disabled=!ready
 if(!ready)problem(Error('Ajuste a quantidade ou remova os itens sem estoque.'))
 btn(box,'Continuar comprando',()=>drawer.close(),'line')
}
$('#bag').onclick=bag
function checkout(){
 show('Finalizar compra',`<p class="notice">Loja demonstrativa. Use dados fictícios. Não haverá cobrança nem envio real.</p>
 <form id="checkout"><h3>Identificação</h3>
 <label>Nome completo<input name="name" required minlength="2" maxlength="80" autocomplete="off"></label>
 <label>E-mail<input name="email" type="email" required maxlength="120"></label>
 <h3>Endereço</h3><div class="fields">
 <label>CEP<input name="cep" required inputmode="numeric" maxlength="9" placeholder="00000-000"></label>
 <label>Estado<select name="state">${opts('AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' '),'SP')}</select></label>
 <label class="full">Cidade<input name="city" required minlength="2" maxlength="80"></label>
 <label class="full">Rua<input name="street" required minlength="2" maxlength="130"></label>
 <label>Número<input name="number" required maxlength="15"></label>
 <label>Complemento<input name="extra" maxlength="80"></label></div>
 <h3>Entrega</h3>
 <label class="radio"><input type="radio" name="delivery" value="normal" checked>Normal · 5 a 8 dias úteis</label>
 <label class="radio"><input type="radio" name="delivery" value="express">Expressa · 2 a 3 dias úteis · R$ 34,90</label>
 <h3>Pagamento simulado</h3>
 <label class="radio"><input type="radio" name="payment" value="Pix" checked>Pix de teste</label>
 <label class="radio"><input type="radio" name="payment" value="Cartão">Cartão de teste · final 4242</label>
 <div id="total"></div><button class="black">Revisar pedido</button></form>`)
 const form=$('#checkout')
 for(const [k,v] of Object.entries(draft))if(form.elements[k])form.elements[k].value=v
 const read=()=>draft=Object.fromEntries(new FormData(form))
 const update=()=>$('#total').innerHTML=summary(totals(cart,promo?.percent,form.elements.delivery.value==='express'))
 form.onchange=update;update()
 form.onsubmit=e=>{
 e.preventDefault();read()
 const {delivery,payment,...customer}=draft
 customer.cep=customer.cep.replace(/\D/g,'')
 if(customer.cep.length!==8){form.elements.cep.focus();return problem(Error('Digite os oito números do CEP.'))}
 review(customer,delivery,payment)
 }
 btn(box,'Voltar à sacola',()=>{read();bag()})
}
function review(customer,delivery,payment){
 const sum=totals(cart,promo?.percent,delivery==='express')
 const data={customer,delivery,payment,items:cart.map(({id,color,size,qty})=>({id,color,size,qty})),owner,ticket:secret(),total:sum.total,code:promo?.code||''}
 show('Revisar pedido',orderDetails({...sum,customer,delivery,payment,lines:cart,created:Date.now(),status:'A confirmar'}))
 const pay=btn(box,'Confirmar compra simulada',async()=>{
 pay.disabled=back.disabled=true
 try{
 const {id}=await api('order',data)
 cart=[];draft={};promo=null;saveCart()
 show('Pedido confirmado','<p>'+orderNumber(id)+' · Pagamento simulado aprovado.</p><p>Você pode acompanhar a atualização do pedido neste navegador em Meus pedidos.</p>')
 btn(box,'Meus pedidos',orders,'black')
 btn(box,'Voltar à loja',()=>drawer.close())
 await load()
 }catch(e){pay.disabled=back.disabled=false;problem(e);await load();btn(box,'Revisar sacola',bag)}
 },'black')
 const back=btn(box,'Alterar dados',checkout)
}
async function orders(){
 show('Meus pedidos','<p>Consultando pedidos…</p>')
 const source=box.firstChild
 try{
 const list=await api('mine',{owner})
 if(!source.isConnected)return
 box.innerHTML='<p>Histórico deste navegador.</p>'
 if(!list.length)box.insertAdjacentHTML('beforeend','<p>Nenhum pedido realizado.</p>')
 for(const o of list)btn(box,'<span>'+orderNumber(o)+'<small>'+o.status+'</small></span>'+money(o.total),()=>{
 show(orderNumber(o),orderDetails(o));btn(box,'Voltar aos pedidos',orders)
 },'between order')
 }catch(e){problem(e)}
}
$('#profile').onclick=$('#orders').onclick=orders
$('#support').onclick=()=>show('Entrega e pagamento','<p>Entrega normal por R$ 19,90 ou grátis a partir de R$ 499, antes do desconto. Expressa por R$ 34,90.</p><p>O Pix e o cartão são simulados. Nenhum dado bancário é necessário. Não há envio real.</p>')
let pending=false
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
function queue(){
 if(pending)return
 pending=true
 requestAnimationFrame(()=>{
 pending=false
 if(reduced.matches)return
 const h=innerHeight,frames=[...grid.querySelectorAll('.frame')]
 const bounds=frames.map(el=>el.getBoundingClientRect())
 const hero=$('#inicio')
 hero.style.setProperty('--progress',Math.min(1,scrollY/hero.offsetHeight))
 frames.forEach((el,i)=>{
 const {top,bottom,height}=bounds[i]
 if(top>h||bottom<0)return
 const delay=(i%(innerWidth>800?4:2))*.045
 el.style.setProperty('--entry',Math.min(1,Math.max(0,(1-top/h-delay)/.42),bottom/(h*.18)))
 el.style.setProperty('--pan',((h-top)/(h+height)-.5).toFixed(4))
 })
 })
}
addEventListener('scroll',queue,{passive:true})
new ResizeObserver(queue).observe(document.body)
reduced.onchange=queue
async function load(){
 try{
 products=await api('catalog')
 document.querySelectorAll('.spot').forEach((el,i)=>{
 const p=get(i+1);el.hidden=!p;el.onclick=()=>p&&detail(p)
 })
 render()
 }catch(e){grid.textContent=e.message;btn(grid,'Tentar novamente',load)}
}
addEventListener('focus',()=>{if(!drawer.open)load()})
saveCart();load()
