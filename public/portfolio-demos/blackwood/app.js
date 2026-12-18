import {simulate} from './demo.js'
import {ask} from './ui.js'
import {services,barbers,plans} from './catalog.js'
import './motion.js'
const $=s=>document.querySelector(s)
const dialog=$('dialog'),body=$('#body'),error=$('#error')
const owner=sessionStorage.blackwoodId ||= Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>x.toString(16).padStart(2,'0')).join('')
const arrow='<svg aria-hidden="true"><use href="#arrow"/></svg>'
const format=options=>new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',...options}).format
const date=format({weekday:'short',day:'2-digit',month:'short',year:'numeric'})
const time=format({hour:'2-digit',minute:'2-digit'})
const when=t=>date(t)+' às '+time(t)
let revision=0
function show(title,html=''){
 revision++
 error.textContent=''
 body.innerHTML='<h2 id="title">'+title+'</h2>'+html
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
 $('#close').focus()
}
function close(){dialog.close()}
$('#close').onclick=close
dialog.onclose=()=>{revision++;body.replaceChildren()}
dialog.onclick=e=>{
 const r=dialog.getBoundingClientRect()
 if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))close()
}
async function api(route,data={},key){
 const res=await simulate(route,{method:'POST',headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},body:JSON.stringify({...data,owner})})
 const result=await res.json()
 if(!res.ok)throw Object.assign(Error(result.error),{code:res.status})
 return result
}
function problem(e){error.textContent=e.code?e.message:'Não foi possível conectar. Tente novamente.';error.scrollIntoView({block:'nearest'})}
function btn(parent,html,click,cls='plain'){
 const b=document.createElement('button')
 b.type='button';b.className=cls;b.innerHTML=html;b.onclick=click;parent.append(b)
 return b
}
function toolbar(el=body){
 const group=document.createElement('div')
 group.className='toolbar';el.append(group);return group
}
function row(parent,item,click,plan=false){
 return btn(parent,'<span>'+item.name+'<small>'+item.info+(plan?'':' · '+item.min+' min')+'</small></span><b>R$ '+item.price+(plan?'/mês':'')+'</b>'+arrow,click,'row')
}
services.forEach((s,i)=>row($('#list'),s,()=>chooseBarber({service:i})))
plans.forEach((p,i)=>row($('#plans'),p,()=>chooseBarber({service:p.service,plan:i}),true))
barbers.forEach((b,i)=>btn($('#crew'),'<span class="photo"><img loading="lazy" src="'+(3+i)+'.webp" alt=""></span><span>'+b.name+'<small>'+b.skill+'</small></span>'+arrow,()=>chooseService({barber:i}),'bar'))
document.querySelectorAll('.book').forEach(b=>b.onclick=()=>chooseService({}))
$('.history').onclick=()=>records()
function summary(d){
 const s=services[d.service]
 return '<p class="summary">'+s.name+' · '+s.min+' min · R$ '+s.price+
 (plans[d.plan]?'<br>Interesse no plano '+plans[d.plan].name+' · R$ '+plans[d.plan].price+'/mês. Adesão presencial.':'')+
 (d.barber!=null?'<br>'+barbers[d.barber].name:'')+(d.start?'<br>'+when(d.start):'')+'</p>'
}
function chooseService(d){
 show('Escolha o serviço',d.barber!=null?'<p>Com '+barbers[d.barber].name+'</p>':'')
 services.forEach((s,i)=>row(body,s,()=>{
 const next={...d,service:i,plan:-1,start:null}
 if(d.barber!=null)schedule(next)
 else chooseBarber(next)
 }))
}
function chooseBarber(d){
 show('Escolha o barbeiro',summary({...d,barber:null,start:null}))
 barbers.forEach((b,i)=>btn(body,'<img src="'+(3+i)+'.webp" alt=""><span>'+b.name+'<small>'+b.skill+'</small></span>',()=>schedule({...d,barber:i,start:null}),'choice'))
 btn(toolbar(),'Alterar serviço',()=>chooseService({...d,barber:null}))
}
async function schedule(d,warning=''){
 show('Data e horário',summary({...d,start:null})+'<p id="hint">Buscando horários…</p>')
 const rev=revision
 const back=()=>chooseBarber(d)
 try{
 const slots=await api('slots',d)
 if(rev!==revision||!dialog.open)return
 if(!slots.length){
 $('#hint').textContent='Sem horários livres nos próximos 30 dias.'
 btn(toolbar(),'Trocar barbeiro',back);return
 }
 $('#hint').textContent='Horário de São Paulo · Próximos 30 dias'
 const days=new Map()
 for(const slot of slots){
 const day=date(slot)
 if(!days.has(day))days.set(day,[])
 days.get(day).push(slot)
 }
 const label=document.createElement('label')
 label.textContent='Dia'
 const select=document.createElement('select')
 for(const day of days.keys())select.add(new Option(day,day))
 if(d.start&&days.has(date(d.start)))select.value=date(d.start)
 label.append(select);body.append(label)
 const times=document.createElement('div')
 times.className='times';body.append(times)
 const controls=toolbar()
 btn(controls,'Trocar barbeiro',back)
 const next=btn(controls,'Continuar',()=>details(d),'primary')
 function renderTimes(){
 times.replaceChildren()
 next.disabled=!days.get(select.value).includes(d.start)
 for(const t of days.get(select.value)){
 const b=btn(times,time(t),()=>{
 d.start=t;next.disabled=false;error.textContent=''
 for(const el of times.children)el.setAttribute('aria-pressed',el===b)
 },'')
 b.setAttribute('aria-pressed',d.start===t)
 }
 }
 select.onchange=()=>{d.start=null;renderTimes()}
 renderTimes()
 error.textContent=warning
 }catch(e){if(revision===rev){problem(e);btn(toolbar(),'Tentar de novo',()=>schedule(d))}}
}
function details(d){
 show(d.id?'Reagendar':'Confirmar horário',summary(d)+
 '<p>Demonstração de portfólio. Use dados fictícios. Nenhum valor será cobrado.</p><form><label>Nome<input id="name" required minlength="2" maxlength="70" autocomplete="off"></label><label>Telefone com DDD<input id="phone" required type="tel" placeholder="(11) 90000-0000" maxlength="16" autocomplete="off"></label></form>')
 $('#name').value=d.name||'';$('#phone').value=d.phone||''
 const form=$('form'),controls=toolbar(form)
 function read(){d.name=$('#name').value.trim();d.phone=$('#phone').value.replace(/\D/g,'')}
 const back=btn(controls,'Voltar',()=>{read();schedule(d)})
 const submit=btn(controls,d.id?'Salvar alteração':'Confirmar reserva',null,'primary')
 submit.type='submit'
 const rev=revision
 form.onsubmit=async e=>{
 e.preventDefault();read()
 if(!/^\d{10,11}$/.test(d.phone))return error.textContent='Informe um telefone com DDD.'
 submit.disabled=back.disabled=true
 try{
 const result=await api('book',d)
 if(rev!==revision||!dialog.open)return
 show('Horário confirmado',summary(d)+'<p>Reserva #'+result.id+' salva. Use “Meus horários” neste navegador para reagendar ou cancelar.</p>')
 const actions=toolbar()
 btn(actions,'Meus horários',()=>records());btn(actions,'Concluir',close,'primary')
 }catch(e){
 if(rev!==revision)return
 if(e.code===409)schedule(d,e.message)
 else problem(e)
 }finally{submit.disabled=back.disabled=false}
 }
}
async function records(key){
 const rev=revision
 try{
 const list=await api(key?'admin':'mine',{},key)
 if(rev!==revision)return
 show(key?'Agenda da equipe':'Meus horários',key?'':'<p>Reservas feitas neste navegador.</p>')
 if(!list.length)body.insertAdjacentHTML('beforeend','<p>Nenhum agendamento registrado.</p>')
 if(key){
 const upcoming=list.filter(d=>d.status==='Reservado'&&d.start>Date.now())
 const revenue=list.filter(d=>d.status==='Atendido').reduce((sum,d)=>sum+services[d.service].price,0)
 body.insertAdjacentHTML('beforeend','<p>'+upcoming.length+' próximos · R$ '+revenue+' em serviços atendidos a preço avulso</p>')
 const filter=document.createElement('select')
 filter.setAttribute('aria-label','Filtrar barbeiro')
 filter.add(new Option('Todos os barbeiros',''))
 barbers.forEach((b,i)=>filter.add(new Option(b.name,i)))
 filter.onchange=()=>body.querySelectorAll('article').forEach(a=>a.hidden=!!filter.value&&a.dataset.barber!==filter.value)
 body.append(filter)
 }
 for(const d of list){
 const el=document.createElement('article')
 el.dataset.barber=d.barber
 el.innerHTML='<small>#'+d.id+' · '+d.status+'</small>'+summary(d)
 const contact=document.createElement('p')
 contact.textContent=d.name+' · '+d.phone;el.append(contact)
 body.append(el)
 if(d.status!=='Reservado'||(!key&&d.start<=Date.now()))continue
 const group=toolbar(el)
 if(!key)btn(group,'Reagendar',()=>schedule({...d}))
 async function update(action){
 if(action==='Cancelado'&&!await ask('Cancelar reserva?',services[d.service].name+' com '+barbers[d.barber].name+', '+when(d.start)+'. O horário será liberado.','Cancelar reserva','Manter reserva'))return
 try{await api('status',{id:d.id,action},key);if(dialog.open)records(key)}catch(e){problem(e)}
 }
 btn(group,'Cancelar',()=>update('Cancelado'))
 if(key&&d.start<=Date.now())btn(group,'Concluir atendimento',()=>update('Atendido'),'primary')
 }
 if(!key)btn(toolbar(),'Novo horário',()=>chooseService({}),'primary')
 }catch(e){if(!dialog.open)show('Meus horários');problem(e)}
}
