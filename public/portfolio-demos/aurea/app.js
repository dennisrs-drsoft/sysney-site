import {simulate} from './demo.js'
import {ask} from './ui.js'
import results from './resultados.js'
import {presentSlide,stagePage,transitionContent} from './motion.js'
const $=s=>document.querySelector(s)
const all=s=>document.querySelectorAll(s)
const dialog=$('dialog'), box=$('#content'), error=$('#error')
const treatments=[
 ['Estética facial','Na avaliação, conversamos sobre sensibilidade, textura e os produtos que fazem parte da sua rotina.',[['Massagem facial',160],['Hidratação facial',190],['Limpeza de pele',240]]],
 ['Estética corporal','Antes da sessão, avaliamos suas preferências, áreas de atenção e possíveis restrições.',[['Massagem relaxante',180],['Drenagem linfática manual',220]]],
 ['Cuidados da pele','Traga a lista dos seus produtos para conversarmos sobre limpeza, hidratação e proteção diária.',[['Revisão da rotina de pele',140],['Plano de cuidados em casa',210]]],
 ['Avaliação geral','']
]
function show(title,html){
 const changing=dialog.open
 error.textContent=''
 box.innerHTML='<h2 id="title">'+title+'</h2>'+html
 if(!dialog.open)dialog.showModal()
 if(changing)transitionContent(box)
 dialog.scrollTop=0
 $('#close').focus()
}
$('#close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}}
function menu(open){
 $('nav').classList.toggle('open',open)
 $('#menu').setAttribute('aria-expanded',open)
 $('#menu').textContent=open?'×':'☰'
}
$('#menu').onclick=()=>menu(!$('nav').classList.contains('open'))
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
document.addEventListener('click',e=>{if(!e.target.closest('#menu')&&$('nav.open'))menu(false)})
const slides=[
 [$('#story').innerHTML,'hero'],
 ['<h1>Seu corpo,<br><em>seu ritmo.</em></h1><p>Terapias manuais e cuidados corporais pensados para a sua rotina e o seu bem-estar.</p>',1],
 ['<h1>Uma pausa<br><em>para você.</em></h1><p>Conheça nosso espaço nos Jardins, em São Paulo, e reserve um momento de cuidado só seu.</p>',3]
]
const portraits=slides.map(([,file],i)=>{
 if(!i)return $('#portrait')
 const image=new Image()
 image.alt=''
 image.className='portrait alt'
 image.src=file+'.webp'
 $('#portrait').after(image)
 return image
})
let current=0
function changeSlide(direction){
 current=(current+direction+slides.length)%slides.length
 presentSlide(portraits,current,slides[current][0],direction)
 $('.slider').className='slider '+['','two','three'][current]
 $('#num').textContent='0'+(current+1)
}
all('.slider button').forEach((button,i)=>button.onclick=()=>changeSlide(i?1:-1))
treatments.slice(0,3).forEach(([title,desc,services],i)=>{
 const frame=document.createElement('div')
 frame.className='treatment'
 const card=document.createElement('button')
 card.className='card'
 const lowest=Math.min(...services.map(([,price])=>price))
 card.innerHTML=`<span class="photo"><img loading="lazy" src="${i}.webp" alt=""></span>
 <span class="caption"><strong>${title}</strong><span>A partir de R$ ${lowest}</span></span>
 <span class="detail-arrow"><i class="ne"></i></span>`
 const fees=services.map(([name,price])=>`<div><dt>${name}</dt><dd>R$ ${price}</dd></div>`).join('')
 card.onclick=()=>{
 show(title,`<img class="viewer panorama" src="${i}.webp" alt=""><p>${desc}</p>
 <dl class="fees">${fees}</dl><small>Valores ilustrativos por sessão.</small>
 <div><button class="gold">Agendar avaliação</button></div>`)
 $('#content button').onclick=()=>book(i)
 }
 frame.append(card)
 $('#cards').append(frame)
})
stagePage(changeSlide)
function gallery(n){
 const photos=[['Recepção',3],['Ritual facial',0],['Sérum de cuidado',2]]
 show(photos[n][0],'<img class="viewer" src="'+photos[n][1]+'.webp" alt=""><p>Galeria ilustrativa · '+(n+1)+' de 3</p><button class="outline">Anterior</button><button class="gold">Próxima</button>')
 $('#content .outline').onclick=()=>gallery((n+2)%3)
 $('#content .gold').onclick=()=>gallery((n+1)%3)
}
$('#gallery').onclick=()=>gallery(0)
async function api(path,method='GET',body,key){
 const res=await simulate(path,{method,headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},body:JSON.stringify(body)})
 const data=await res.json()
 if(!res.ok)throw new Error(data.error||'Tente novamente.')
 return data
}
function fail(e){error.textContent=e instanceof TypeError?'Sem conexão. Verifique a rede e tente novamente.':e.message}
const date=s=>new Date(s.slice(0,10)+'T12:00').toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'long'})
const when=s=>date(s)+' às '+s.slice(11)
function options(list,value){return list.map((s,i)=>'<option value="'+i+'" '+(i===value?'selected':'')+'>'+s+'</option>').join('')}
async function book(service=3,draft={}){
 show('Agendar avaliação','<p>Consultando horários…</p>')
 const loading=box.lastChild
 try{
 const {free}=await api('slots')
 if(!loading.isConnected||!dialog.open)return
 if(!free.length)return show('Agenda cheia','<p>Não temos horários disponíveis nos próximos 30 dias. Fale com a equipe pelo WhatsApp.</p>')
 const days=[...new Set(free.map(s=>s.slice(0,10)))]
 show('Agendar avaliação','<p>Demonstração · Use dados fictícios. Horários de São Paulo, sessões de 1 hora.</p>'+
 '<form><label>Área de interesse<select id="service">'+options(treatments.map(t=>t[0]),service)+'</select></label>'+
 '<label>Data<select id="day">'+options(days.map(date),days.indexOf(draft.day))+'</select></label><div class="times"></div>'+
 '<label>Seu nome<input required minlength="2" maxlength="70" id="person" autocomplete="off" placeholder="Nome e sobrenome"></label>'+
 '<label>WhatsApp com DDD<input required type="tel" maxlength="16" id="phone" placeholder="(11) 90000-0000" autocomplete="off"></label>'+
 '<button class="gold">Reservar horário</button></form>')
 const form=$('form'), day=$('#day')
 $('#person').value=draft.name||''
 $('#phone').value=draft.phone||''
 let slot
 day.onchange=()=>{
 slot=null
 $('.times').replaceChildren()
 for(const s of free.filter(t=>t.startsWith(days[day.value]))){
 const b=document.createElement('button')
 b.type='button';b.textContent=s.slice(11);b.setAttribute('aria-pressed',false)
 b.onclick=()=>{
 slot=s
 all('.times button').forEach(el=>el.setAttribute('aria-pressed',el===b))
 error.textContent=''
 }
 $('.times').append(b)
 }
 }
 day.onchange()
 form.onsubmit=async e=>{
 e.preventDefault()
 const name=$('#person').value.trim(),phone=$('#phone').value.replace(/\D/g,''),service=Number($('#service').value)
 if(!slot){error.textContent='Selecione um horário.';return}
 if(!/^\d{10,11}$/.test(phone)){error.textContent='Informe o DDD e o número com 8 ou 9 dígitos.';return}
 const data={slot,name,phone,service}
 const submit=$('form .gold')
 submit.disabled=true
 try{
 const result=await api('book','POST',data)
 if(!form.isConnected||!dialog.open)return
 show('Horário reservado','<p>'+treatments[service][0]+'<br>'+when(data.slot)+' · São Paulo</p><p>Reserva de demonstração nº '+result.id+'. Nenhuma mensagem foi enviada.</p><button class="gold">Concluir</button>')
 $('#content button').onclick=()=>dialog.close()
 }catch(e){
 if(!form.isConnected)return
 if(e.message.includes('reservado'))await book(service,{name,phone,day:data.slot.slice(0,10)})
 fail(e)
 }finally{submit.disabled=false}
 }
 }catch(e){loading.textContent='Feche e abra a agenda para tentar novamente.';fail(e)}
}
all('.book').forEach(b=>b.onclick=()=>book())
all('.chat').forEach(b=>b.onclick=async()=>{
 const msg='Olá, AURÉA! Gostaria de agendar uma avaliação.'
 show('WhatsApp','<p>Preparando conversa…</p>')
 try{
 const {whatsapp}=await api('slots')
 if($('#title').textContent!=='WhatsApp'||!dialog.open)return
 if(whatsapp)return location.assign('https://wa.me/'+whatsapp+'?text='+encodeURIComponent(msg))
 show('WhatsApp','<p>Prévia de demonstração. A clínica fictícia não recebe mensagens.</p><textarea rows="3" aria-label="Mensagem">'+msg+'</textarea><button class="outline">Copiar texto</button><button class="gold">Agendar aqui</button>')
 $('#content .gold').onclick=()=>book()
 $('#content .outline').onclick=async e=>{
 const button=e.currentTarget
 try{await navigator.clipboard.writeText($('textarea').value);button.textContent='Copiado'}catch{$('textarea').select();error.textContent='Copie o texto selecionado.'}
 }
 }catch(e){fail(e)}
})
dialog.onclose=()=>box.replaceChildren()


if(results.length){
 const trigger=document.createElement('button')
 trigger.className='outline'
 trigger.textContent='Ver resultados'
 $('#gallery').after(trigger)
 function compare(index){
 const {title,before,after}=results[index]
 show('Resultados','<p></p><div class="comparison"><figure><img class="viewer" alt="Antes"><span>Antes</span></figure><figure><img class="viewer" alt="Depois"><span>Depois</span></figure></div><p>Imagens autorizadas. Os resultados variam de pessoa para pessoa.</p>')
 $('#content p').textContent=title
 const imgs=all('.comparison img')
 imgs[0].src=before
 imgs[1].src=after
 if(results.length>1){
 const next=document.createElement('button')
 next.className='outline'
 next.textContent='Próximo resultado'
 next.onclick=()=>compare((index+1)%results.length)
 box.append(next)
 }
 }
 trigger.onclick=()=>compare(0)
}
