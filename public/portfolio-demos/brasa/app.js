import {$,api,money,esc,opts,icon} from './common.js'
import {extras,line,zones,steps,payments} from './menu.js'
const owner=sessionStorage.brOwner ||= crypto.randomUUID()
const cart=JSON.parse(sessionStorage.brCart||'[]'),modal=$('dialog')
let products,whatsapp,tab=0,ticket=sessionStorage.brTicket ||= crypto.randomUUID(),history=[],pending=false
const comboOk=()=>!products[4].off&&!products[8].off
const count=()=>$('#count').textContent=cart.reduce((n,i)=>n+i.qty,0)
function save(){
 sessionStorage.brCart=JSON.stringify(cart)
 ticket=sessionStorage.brTicket=crypto.randomUUID()
 count()
}
const button=(act,label,cls='')=>'<button type="button" class="'+cls+'" data-act="'+act+'">'+label+'</button>'
const row=(l,r)=>'<div class="row"><span>'+l+'</span><b>'+r+'</b></div>'
const photo=id=>'<span class="photo"><img loading="lazy" src="'+id+'.webp" alt=""></span>'
function catalog(t){
 tab=t
 $('#tabs').innerHTML=['Burgers','Combos','Acompanhamentos','Bebidas','Sobremesas'].map((x,i)=>'<button data-menu="'+i+'" aria-pressed="'+(i===tab)+'" class="'+(i===tab?'active':'')+'">'+x+'</button>').join('')
 const combo=t===1
 $('#grid').innerHTML=products.filter(p=>[p.id<4,p.id<4,p.id>=4&&p.id<7,p.id>=8,p.id===7][t]).map(p=>{
 const off=p.off||combo&&!comboOk()
 return '<button class="card" data-p="'+p.id+'" '+(off?'disabled':'')+'>'+photo(p.id)+'<strong>'+(combo?'Combo ':'')+p.name+'</strong><small>'+(combo?'Com fritas e refrigerante de 400 ml.':p.desc)+'</small><span class="row">'+(off?'Esgotado':money(p.price+(combo?1590:0))+'<span class="plus">'+icon('plus')+'</span>')+'</span></button>'
 }).join('')
 motion()
}
function open(title,content,screen){
 modal.dataset.screen=screen
 modal.innerHTML='<div class="row top"><h2 id="heading">'+esc(title)+'</h2><button aria-label="Fechar" class="round" data-act="close">'+icon('close')+'</button></div>'+content+'<div role="alert"></div>'
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function error(e){if(!modal.open)open('Ops!','','error');$('dialog [role=alert]').textContent=e.message}
const qty=(n,i)=>'<div class="qty">'+button('minus:'+i,'−')+'<b>'+n+'</b>'+button('plus:'+i,'+')+'</div>'
function customize(id,combo,index=-1){
 const p=products[id],item=cart[index]||{id,qty:1,add:[],omit:[],combo}
 const check=(key,v,label)=>'<label class="choice"><input type="checkbox" name="'+key+'" value="'+v+'" '+((key==='combo'?item.combo:item[key].includes(v))?'checked':'')+'>'+label+'</label>'
 open(p.name,photo(id)+'<p>'+p.desc+'</p><form id="config">'+(p.remove?
 '<h3>Quer um combo?</h3>'+(comboOk()?check('combo','sim','Fritas + Cola · '+money(1590)):'Indisponível')+
 '<h3>Adicionais</h3>'+Object.entries(extras).map(([k,v])=>check('add',k,k+' · '+money(v))).join('')+
 '<h3>Tirar do lanche</h3>'+p.remove.map(k=>check('omit',k,k)).join(''):'')+
 '<label>Observações<input maxlength="140" name="note" placeholder="Algum pedido especial?" value="'+esc(item.note||'')+'"></label><div class="dock"><div id="units"></div><button class="pill red" id="add"></button></div></form>','config')
 let n=item.qty
 const f=$('#config')
 function read(){
 const data=new FormData(f)
 return line({id,qty:n,add:data.getAll('add'),omit:data.getAll('omit'),combo:data.has('combo'),note:data.get('note')},products)
 }
 function update(){
 $('#units').innerHTML=qty(n,'new')
 $('#add').textContent=(index<0?'Adicionar ':'Salvar ')+money(read().total)
 }
 f.onchange=update
 f.onclick=e=>{const a=e.target.dataset.act;if(a?.endsWith(':new')){n=Math.max(1,Math.min(20,n+(a.startsWith('plus')?1:-1)));update()}}
 f.onsubmit=e=>{e.preventDefault();cart[index<0?cart.length:index]=read();save();bag()}
 update()
}
const subtotal=()=>cart.reduce((n,i)=>n+line(i,products).total,0)
function bag(){
 let bad=false
 const html=cart.map((i,j)=>{
 let item
 try{item=line(i,products)}catch{bad=true}
 return '<article>'+row(i.qty+' × '+esc(products[i.id].name),item?money(item.total):'Indisponível')+'<small>'+esc(i.detail)+'</small><div class="row">'+(item?qty(i.qty,j)+button('edit:'+j,'Editar'):'')+button('remove:'+j,'Excluir')+'</div></article>'
 }).join('')
 open('Sua sacola',html+(bad?'<p>Remova os itens indisponíveis.</p>':cart.length?row('Subtotal',money(subtotal()))+button('pay','Finalizar pedido','pill red wide'):'<p>A sacola está vazia.</p>')+button('shop','Voltar ao cardápio','wide'),'bag')
}
function pay(){
 open('Finalizar pedido','<form id="checkout"><label>Nome<input name="name" required minlength="2" maxlength="70" autocomplete="name"></label><label>Celular com DDD<input type="tel" name="tel" maxlength="22" required autocomplete="tel"></label><label>Retirada ou entrega por bairro<select name="zone">'+opts(Object.keys(zones))+'</select></label><p id="pickup">Rua das Brasas, 42 · Pinheiros, São Paulo</p><label id="address" hidden>Rua, número e complemento<input name="address" minlength="5" maxlength="160"></label><label>Pagamento<select name="payment">'+opts(payments)+'</select></label>'+row('Subtotal',money(subtotal()))+'<div id="bill"></div><p>Demonstração local. Use dados fictícios. Nenhuma cobrança será feita.</p><button class="pill red wide">Confirmar pedido</button>'+button('bag','Voltar à sacola','wide')+'</form>','pay')
 const f=$('#checkout')
 function bill(){
 const fee=zones[f.elements.zone.value]
 $('#pickup').hidden=!!fee
 $('#address').hidden=!fee
 f.elements.address.required=!!fee
 $('#bill').innerHTML=row('Entrega',fee?money(fee):'Grátis')+row('Total',money(subtotal()+fee))
 }
 f.onchange=bill;bill()
 f.onsubmit=async e=>{
 e.preventDefault()
 if(pending)return
 pending=true;e.submitter.disabled=true
 const d=Object.fromEntries(new FormData(f))
 try{
 await api('order',{...d,items:cart,owner,ticket,total:subtotal()+zones[d.zone]})
 cart.length=0;save();await orders(true)
 }catch(err){error(err)}finally{pending=false;e.submitter.disabled=false}
 }
}
async function orders(fresh=false){
 open(fresh?'Pedido confirmado':'Meus pedidos','<div id="track" aria-live="polite">Consultando…</div>','orders')
 history=[]
 await poll()
}
async function poll(){
 if(!modal.open||!$('#track'))return
 const data=await api('mine',{owner})
 if(!$('#track'))return
 if(data.length&&JSON.stringify(data)===JSON.stringify(history))return
 history=data
 $('#track').innerHTML=data.map(o=>'<article>'+row('#'+o.id+' · '+new Date(o.time).toLocaleString('pt-BR'),money(o.total))+'<h3>'+steps(o.zone)[o.status]+'</h3><progress max="4" value="'+(o.status===4?0:o.status+1)+'"></progress>'+o.items.map(i=>'<p>'+i.qty+' × '+i.name+'<br><small>'+esc(i.detail)+'</small></p>').join('')+esc(o.zone+' '+o.address+' · '+o.payment)+(o.status<3?button('share:'+o.id,whatsapp?'Abrir WhatsApp':'Prévia do WhatsApp','pill red wide'):'')+'</article>').join('')||'<p>Nenhum pedido neste navegador.</p>'
}
function share(id){
 const o=history.find(x=>x.id===id)
 const msg=['BRASA #'+id,o.name+' · '+o.tel,...o.items.map(i=>i.qty+' × '+i.name+' '+i.detail),o.zone+' '+o.address,o.payment,'Entrega '+money(o.fee),'Total '+money(o.total)].join('\n')
 if(whatsapp)window.open('https://wa.me/'+whatsapp+'?text='+encodeURIComponent(msg),'_blank','noopener')
 else open('Prévia do WhatsApp','<p>Número da loja ainda não configurado.</p><pre>'+esc(msg)+'</pre>'+button('copy','Copiar mensagem','pill red')+button('orders','Voltar','wide'),'preview')
}
document.onclick=async e=>{
 const el=e.target.closest('button,a')
 if(!el||pending)return
 const {menu,p,act}=el.dataset
 if(act!=='nav'){$('nav').classList.remove('show');$('.mobile').setAttribute('aria-expanded','false')}
 try{
 if(menu!=null)catalog(+menu)
 if(p!=null)customize(+p,tab===1&&el.classList.contains('card'))
 if(!act)return
 const [a,j]=act.split(':'),i=+j
 if(a==='nav')el.setAttribute('aria-expanded',$('nav').classList.toggle('show'))
 if(a==='close'||a==='shop')modal.close()
 if(a==='shop')$('#cardapio').scrollIntoView()
 if(a==='bag')bag()
 if(a==='orders')await orders()
 if(a==='share')share(i)
 if(a==='copy'){await navigator.clipboard.writeText($('pre').textContent);el.textContent='Copiada!'}
 if(a==='pay')pay()
 if(a==='edit')customize(cart[i].id,false,i)
 if(j!=='new'&&['plus','minus','remove'].includes(a)){
 if(a==='remove')cart.splice(i,1)
 else cart[i].qty=Math.min(20,Math.max(1,cart[i].qty+(a==='plus'?1:-1)))
 save();bag()
 }
 }catch(err){error(err)}
}
modal.oncancel=e=>{if(pending)e.preventDefault()}
setInterval(()=>poll().catch(error),5000)
function motion(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const y=Math.min(scrollY,800)
 $('.burger').style.transform='translateY('+y*.17+'px) rotate('+(-9+y*.026)+'deg)'
 $('.price').style.rotate=y*-.055+'deg'
 $('.copy').style.translate='0 '+y*.08+'px'
 document.querySelectorAll('.card img').forEach(img=>{
 const d=img.parentNode.getBoundingClientRect()
 img.style.transform='translateY('+Math.max(-3,Math.min(3,6*((d.top+d.height/2)/innerHeight-.5)))+'%) scale(1.07)'
 })
}
let frame
onscroll=onresize=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(motion)}
try{
 ;({products,whatsapp}=await api('catalog'))
 const price=(products[0].price/100).toFixed(2).split('.')
 $('.price strong').textContent=price[0];$('.price sup').textContent=','+price[1]
 if(products[0].off){$('.gold').textContent='Esgotado';$('.gold').disabled=true}
 count();catalog(0)
}catch(err){error(err)}
