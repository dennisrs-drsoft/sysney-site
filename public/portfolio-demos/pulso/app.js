import {$,api,esc,money,icon,opts} from './common.js'
import {ask} from './ui.js'
import {sports,dates,date,today,label,start} from './data.js'
const admin=!!$('.admin'),box=$('#box'),key=admin?'puAdmin':'puMember'
const call=(path,data={})=>api(path,data,sessionStorage[key])
const b=(a,t,c='',x='')=>'<button type="button" data-a="'+a+'" class="'+c+'" '+x+'>'+t+'</button>'
const field=(t,name,value='',attr='')=>'<label>'+t+'<input required name="'+name+'" value="'+esc(value)+'" '+attr+'></label>'
const pick=(t,n,list,v,attrs='')=>'<label>'+t+'<select name="'+n+'" '+attrs+'>'+opts(list,v)+'</select></label>'
const submit=t=>'<button class="cta full">'+t+'</button>'
const descriptions=['Séries de força com pesos livres e aparelhos, acompanhadas pelo professor da sala.','Circuitos em grupo com cordas, saltos e exercícios de mobilidade.','Sequências de golpes, esquiva e trabalho de pés. Traga suas luvas e bandagens.','Pedale ao ritmo da música com blocos de velocidade e resistência.']
let state,day=today(),sport=-1,tab=0,slide=0,pending=null,busy=false,screen=''
const plan=id=>state.plans.find(p=>p.id===id)
const active=()=>state.me&&!state.me.blocked&&state.me.plan&&state.me.until>=today()
const cls=id=>state.classes.find(c=>c.id===id)
const reserved=id=>state.mine.some(r=>r.id===id)
const info=c=>'<p>'+date(c.day)+' às '+c.hour+' · 50 min<br>'+sports[c.sport]+' com '+esc(c.coach)+'</p>'
function show(t,html,s=''){
 screen=s
 box.innerHTML='<div class="bar"><h2 id="title">'+t+'</h2>'+b('close',icon('close'),'close','aria-label="Fechar"')+'</div>'+html+'<div role="alert"></div>'
 if(!box.open)box.showModal()
 box.scrollTop=0
}
function error(e){
 if(!box.open&&!admin)show('Atenção','')
 $(box.open?'#box [role=alert]':'main [role=alert]').textContent=e.message
}
async function refresh(){
 state=await call('state')
 if(admin){if(!state.members)return login();panel();return}
 if(!state.me)delete sessionStorage[key]
 $('#offers').innerHTML=state.plans.map(p=>'<article><h3>'+p.name+'</h3><strong>'+money(p.price)+'</strong> / 30 dias<p>Até '+p.quota+' aulas por semana</p>'+b('plan:'+p.id,active()&&state.me.plan===p.id?'Meu plano':'Escolher '+p.name+' ↗','cta full')+'</article>').join('')
 schedule()
}
function schedule(){
 $('#filters').innerHTML=['Todas',...sports].map((s,j)=>b('sport:'+(j-1),s,j-1===sport?'selected':'')).join('')
 $('#days').innerHTML=dates().map(d=>b('day:'+d,(d===today()?'Hoje':label(d))+'<strong>'+d.slice(-2)+'</strong>',day===d?'selected':'','aria-label="'+date(d)+'"')).join('')
 const list=state.classes.filter(c=>c.day===day&&(sport===-1||c.sport===sport)&&!c.closed&&start(c)>Date.now())
 $('#rows').innerHTML=list.map(c=>'<article class="row"><strong>'+c.hour+'</strong><b>'+sports[c.sport]+'</b><span>'+esc(c.coach)+'</span><span>'+(c.capacity-c.used)+' vagas</span>'+b('join:'+c.id,reserved(c.id)?'Cancelar':c.used>=c.capacity?'Lotada':'Reservar ↗','cta ghost',c.used>=c.capacity&&!reserved(c.id)?'disabled':'')+'</article>').join('')||'<p>Sem aulas disponíveis nesta data. Selecione outro dia ou modalidade.</p>'
 $('#days .selected')?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant',container:'nearest'})
}
function login(register=false,pid=2){
 if(admin){
 $('#tools').innerHTML=''
 $('#panel').innerHTML='<form id="login">'+field('Chave da administração','key','','type="password" autocomplete="current-password"')+submit('Entrar')+'</form>'
 return
 }
 const names=state.plans.map(p=>p.name+' · '+money(p.price)+' · '+p.quota+' aulas/semana')
 show(register?'Matrícula':'Área do aluno','<form id="auth">'+(register?pick('Plano por 30 dias','plan',names,names[pid-1])+field('Nome','name','','minlength="2" maxlength="70"'):'')+field('E-mail','email','','type="email" autocomplete="email" maxlength="120"')+field('Senha (mínimo de 8 caracteres)','password','','type="password" minlength="8" maxlength="100" autocomplete="'+(register?'new-password':'current-password')+'"')+'<small>Demonstração local. Use dados fictícios e uma senha exclusiva. Sem cobrança.</small>'+submit(register?'Ativar plano':'Entrar')+'</form>'+b(register?'login':'register',register?'Já tenho conta':'Criar conta e escolher plano','link'))
}
function account(msg='Minha conta'){
 const m=state.me
 if(!m)return login()
 show(msg,'<p>'+esc(m.name)+' · '+esc(m.email)+'</p><h3>'+(m.blocked?'Conta suspensa':active()?plan(m.plan).name+' até '+date(m.until):'Sem plano ativo')+'</h3>'+
 (m.blocked?'':b('plans',active()?'Trocar plano':'Ativar plano','link')+(active()?b('quit','Cancelar plano','link'):''))+
 '<h3>Minhas aulas</h3>'+(state.mine.map(c=>'<article>'+info(c)+(c.closed?'Cancelada pela academia':start(c)>Date.now()?b('leave:'+c.id,'Cancelar reserva','link'):c.present?'Presença confirmada':'Encerrada')+'</article>').join('')||'<p>Você ainda não reservou aulas.</p>')+b('agenda','Ver grade','cta full')+b('logout','Sair','link'),'account')
}
async function join(id){
 const c=cls(id)
 if(!c)return error(Error('Atualize a grade.'))
 if(reserved(id))return leave(id)
 if(!state.me){pending=id;return login()}
 if(!active())return account()
 pending=null
 show('Confirmar aula',info(c)+b('confirm:'+id,'Confirmar reserva','cta full'))
}
async function leave(id){
 if(!await ask('Cancelar reserva?','A vaga voltará para a grade.','Cancelar reserva','Manter'))return
 await call('leave',{id});await refresh();account('Reserva cancelada')
}
function panel(){
 $('#tools').innerHTML=['Turmas','Alunos','Planos'].map((x,i)=>b('tab:'+i,x,tab===i?'selected':'')).join('')+b('refresh','Atualizar')+b('logout','Sair')
 const members=state.members
 if(tab===1)$('#panel').innerHTML='<h3>'+members.length+' alunos</h3>'+members.map(m=>'<article class="adminrow"><b>'+esc(m.name)+'</b><span>'+esc(m.email)+'</span><span>'+(m.blocked?'Suspenso':m.plan?plan(m.plan).name+' até '+date(m.until):'Sem plano')+'</span>'+b('block:'+m.id,m.blocked?'Reativar':'Suspender','cta ghost')+'</article>').join('')
 else if(tab===2)$('#panel').innerHTML=state.plans.map(p=>'<form class="adminrow" data-id="'+p.id+'"><h3>'+p.name+'</h3>'+field('Preço em reais','price',(p.price/100).toFixed(2).replace('.',','),'inputmode="decimal"')+'<button class="cta">Salvar</button></form>').join('')
 else $('#panel').innerHTML='<div class="bar">'+pick('Data','day',dates().map(date),date(day),'id="adminDay"')+b('new','Nova turma +','cta')+'</div>'+state.classes.filter(c=>c.day===day).map(c=>'<article class="adminrow"><b>'+c.hour+' · '+sports[c.sport]+'</b><span>'+esc(c.coach)+'</span><span>'+(c.closed?'Cancelada':c.used+' / '+c.capacity)+'</span>'+b('roster:'+c.id,'Inscritos','link')+(!c.closed&&start(c)>Date.now()?b('edit:'+c.id,'Editar','link')+b('remove:'+c.id,'Cancelar','link'):'')+'</article>').join('')
 if($('#adminDay'))$('#adminDay').onchange=e=>{day=dates()[e.target.selectedIndex];panel()}
}
function roster(id){
 const c=cls(id)
 show('Inscritos',info(c)+(state.bookings.filter(r=>r.cid===id).map(r=>{
 const m=state.members.find(x=>x.id===r.uid)
 return '<article>'+esc(m.name)+' · '+esc(m.email)+(c.closed?'':b('attend:'+id+':'+r.uid,r.present?'Desfazer presença':'Marcar presença','link'))+'</article>'
 }).join('')||'Nenhum inscrito.'))
}
function edit(c){
 show(c?'Editar turma':'Nova turma','<form id="class" data-id="'+(c?.id||0)+'">'+(c?info(c):pick('Dia','day',dates().map(date),date(day))+pick('Modalidade','sport',sports)+field('Horário (HH:MM)','hour','09:00','maxlength="5" pattern="[0-2][0-9]:[0-5][0-9]"'))+field('Professor','coach',c?.coach||'','maxlength="60" minlength="2"')+field('Vagas','capacity',c?.capacity||12,'type="number" min="1" max="100"')+submit('Salvar turma')+'</form>')
}
document.onsubmit=async e=>{
 const f=e.target
 if(f.method==='dialog')return
 e.preventDefault()
 const d=Object.fromEntries(new FormData(f)),id=+f.dataset.id
 e.submitter.disabled=true
 try{
 if(f.id==='login'||f.id==='auth'){
  const register=!!f.elements.plan
  sessionStorage[key]=(await call(f.id,{...d,register,plan:register?f.elements.plan.selectedIndex+1:null})).token
  if(admin)$('main [role=alert]').textContent=''
  await refresh()
  if(!admin){if(pending&&active())await join(pending);else account(register?'Plano ativo':'Minha conta')}
 }else if(f.id==='class'){
  const c=cls(id)
  const selected=c?.day||dates()[f.elements.day.selectedIndex]
  await call('class',{id,day:selected,sport:c?.sport??f.elements.sport.selectedIndex,hour:c?.hour||d.hour,coach:d.coach,capacity:+d.capacity})
  day=selected;box.close();await refresh()
 }else{
  if(!/^\d{1,4}([.,]\d{1,2})?$/.test(d.price))throw Error('Informe o preço em reais.')
  await call('price',{id,price:Math.round(+d.price.replace(',','.')*100)});await refresh();show('Preço salvo','O novo valor já está disponível.')
 }
 }catch(e){error(e)}finally{e.submitter.disabled=false}
}
document.onclick=async e=>{
 const el=e.target.closest('[data-a]')
 if(!admin&&e.target.closest('nav a'))nav(false)
 if(!el||busy)return
 const [a,v,u]=el.dataset.a.split(':'),id=Number(v)
 busy=true
 try{
 if(a==='nav')nav(!$('nav').classList.contains('open'))
 if(a==='next'||a==='prev')change(a==='next'?1:-1)
 if(a==='close')box.close()
 if(a==='day'){day=v;await refresh()}
 if(a==='sport'){sport=id;schedule()}
 if(a==='detail')show(sports[id],'<img src="'+id+'.webp" alt=""><p>'+descriptions[id]+'</p>'+b('agenda:'+id,'Ver horários','cta full'))
 if(a==='agenda'||a==='plans'){box.close();if(a==='agenda'){sport=v==null?-1:id;await refresh()}$(a==='plans'?'#planos':'#agenda').scrollIntoView()}
 if(a==='account'){pending=null;await refresh();account()}
 if(a==='register'||a==='login')login(a==='register')
 if(a==='plan'){
 pending=null
 if(!state.me)return login(true,id)
 if(state.me.blocked||active()&&state.me.plan===id)return account()
 if(await ask('Ativar '+plan(id).name+'?',money(plan(id).price)+' por 30 dias a partir de hoje. Simulação sem cobrança.','Ativar','Voltar')){await call('plan',{plan:id});await refresh();account('Plano ativo')}
 }
 if(a==='quit'&&await ask('Cancelar plano?','As reservas futuras também serão canceladas.','Cancelar plano','Voltar')){await call('plan',{plan:null});await refresh();account()}
 if(a==='join')await join(id)
 if(a==='confirm'){await call('join',{id});await refresh();account('Aula reservada')}
 if(a==='leave')await leave(id)
 if(a==='logout'){await call('logout');delete sessionStorage[key];box.close();await refresh()}
 if(a==='refresh'||a==='tab'){if(a==='tab')tab=id;await refresh()}
 if(a==='new'||a==='edit')edit(cls(id))
 if(a==='roster'){await refresh();roster(id)}
 if(a==='attend'){
 const r=state.bookings.find(x=>x.cid===id&&x.uid===+u)
 await call('attendance',{id,uid:+u,present:!r.present});await refresh();roster(id)
 }
 if(a==='remove'&&await ask('Cancelar turma?','Todos os inscritos verão o cancelamento.','Cancelar turma','Voltar')){await call('close',{id});await refresh()}
 if(a==='block'){
 const blocked=!state.members.find(m=>m.id===id).blocked
 if(await ask(blocked?'Suspender aluno?':'Reativar aluno?',blocked?'As reservas futuras serão removidas.':'O aluno voltará a acessar o plano.','Confirmar','Voltar')){await call('block',{id,blocked});await refresh()}
 }
 }catch(err){error(err)}finally{busy=false}
}
function nav(value){$('nav').classList.toggle('open',value);$('#menu').setAttribute('aria-expanded',value)}
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
function change(n){
 slide=(slide+n+5)%5
 const f=$('.film'),img=new Image()
 img.src=(slide?slide-1:'hero')+'.webp';img.alt=slide?sports[slide-1]:'Atleta em uma arrancada'
 img.className=slide?'alt':''
 const index=slide
 img.onload=()=>{
 if(slide!==index)return
 const old=f.lastElementChild;f.append(img)
 if(reduce.matches)old.remove()
 else img.animate([{opacity:0},{opacity:1}],{duration:450}).finished.then(()=>old.remove())
 }
 $('#counter').textContent='0'+(slide+1);$('.line i').style.width=(slide+1)*20+'%'
}
function motion(){
 const y=reduce.matches?0:scrollY
 let active=0
 const links=document.querySelectorAll('nav a')
 links.forEach((a,i)=>{if(document.querySelector(a.hash).getBoundingClientRect().top<=innerHeight*.35)active=i})
 if(scrollY+innerHeight>=document.documentElement.scrollHeight-2)active=links.length-1
 links.forEach((a,i)=>a.classList.toggle('current',i===active))
 $('.film').style.transform='translateY('+Math.min(y,1000)*.18+'px)'
 $('.tape div').style.transform='translateX('+(-30-y*.35)+'px)'
 for(const el of document.querySelectorAll('#sports img')){
 const r=el.parentNode.getBoundingClientRect()
 el.style.transform='translateY('+(reduce.matches?0:Math.max(-6,Math.min(6,(innerHeight/2-r.top-r.height/2)/innerHeight*10)))+'%) scale(1.14)'
 }
}
if(!admin){
 $('#sports').innerHTML=sports.map((s,i)=>b('detail:'+i,'<img src="'+i+'.webp" alt=""><strong>'+s+' ↗</strong>')).join('')
 let frame
 onscroll=onresize=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(motion)}
 reduce.onchange=motion;motion()
 document.onkeydown=e=>{if(e.key==='Escape')nav(false)}
}
refresh().catch(error)
