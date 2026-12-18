import {$,api,esc,icon,opts} from './common.js'
import {ask} from './ui.js'
import {sessions,times,days,dayLabel,price,iso} from './catalog.js'
const admin=!!$('.admin'),modal=$('#modal'),owner=sessionStorage.luminaOwner ||= crypto.randomUUID()
let token=admin?sessionStorage.luminaToken:null
const call=(path,data={})=>api(path,admin?data:{owner,...data},token)
const btn=(key,label,cls='',attrs='')=>'<button type="button" data-do="'+key+'" class="'+cls+'" '+attrs+'>'+label+'</button>'
const close=btn('close',icon('close'),'circle','aria-label="Fechar"')
const title=s=>'<div class="bar"><h2 id="title">'+s+'</h2>'+close+'</div>'
function show(html,cls=''){
 modal.className=cls;modal.innerHTML=html+'<div role="alert"></div>'
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function warn(e){
 if(admin&&e.status===401){modal.close();login()}
 if(!admin&&!modal.open)show(title('Atenção'))
 $(modal.open?'#modal [role=alert]':'main [role=alert]').textContent=e.message
}
const photos=[['Helena',0,'Retrato ao pôr do sol'],['Clara e Leo',1,'Noivos sob o véu'],['Clara e Leo',1,'Corrida dos noivos pelo campo'],['Iara',0,'Retrato com faixa de luz no olhar'],['Tomás',0,'Retrato em preto e branco'],['Vento Sul',2,'Vestido ao vento nas dunas'],['Âmbar',2,'Perfume na luz da tarde'],['Ana e Lia',3,'Mãe e filha na praia']]
const featured=[0,2,5,7],order=[3,1,5,7,0,6,4,2],likes=new Set(JSON.parse(sessionStorage.luminaFav||'[]'))
let slide=0,category=0,view=0,sequence=[],current,month,months,calendar,day,time,kind,move,records=[],filter=0
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function motion(){
 if(admin)return
 const y=reduced.matches?0:Math.min(scrollY,innerHeight)
 $('header').classList.toggle('solid',scrollY>45)
 $('.film').style.transform='translateY('+y*.23+'px) scale('+(1+y/8500)+')'
 $('.headline').style.translate='0 '+y*.11+'px'
 document.querySelectorAll('.frame').forEach(f=>{
 const r=f.getBoundingClientRect(),d=reduced.matches?0:Math.max(-1,Math.min(1,(r.top+r.height/2-innerHeight/2)/innerHeight*1.5))
 f.querySelector('img').style.transform='translateY('+(-d*6)+'%) scale(1.14)'
 })
}
function change(delta){
 slide=(slide+delta+4)%4
 const i=featured[slide],img=new Image()
 img.alt=photos[i][2];img.src=i+'.webp'
 const frame=$('.film')
 img.onload=()=>{
 if(i!==featured[slide])return
 const old=frame.lastElementChild
 frame.append(img)
 if(reduced.matches)old.remove()
 else img.animate([{opacity:0},{opacity:1}],{duration:650}).finished.then(()=>old.remove())
 }
 $('#caption').innerHTML=photos[i][0]+' &nbsp; / &nbsp; '+sessions[photos[i][1]][0]+' '+$('#caption svg').outerHTML
 $('#num').textContent='0'+(slide+1)
 $('.controls b').style.width=(slide+1)*25+'%'
}
const heart=i=>btn('like:'+i,icon('heart'),'circle fav','aria-label="Favoritar '+photos[i][0]+'" aria-pressed="'+likes.has(i)+'"')
function grid(){
 $('#filters').innerHTML=['Todos',...sessions.map(s=>s[0]),'Favoritas ('+likes.size+')'].map((s,i)=>btn('filter:'+i,s,'','aria-pressed="'+(i===category)+'"')).join('')
 const ids=order.filter(i=>category===0||(category===5?likes.has(i):photos[i][1]===category-1))
 $('#grid').innerHTML=ids.map(i=>'<article><button class="work" data-do="view:'+i+'"><span class="frame"><img loading="lazy" src="'+i+'.webp" alt="'+photos[i][2]+'"></span><span class="bar">'+photos[i][0]+'<small>'+sessions[photos[i][1]][0]+'</small></span></button>'+heart(i)+'</article>').join('')||'<p>Use o coração nas fotos para guardar suas favoritas neste navegador.</p>'
 motion()
 return ids
}
function lightbox(i){
 view=i
 const p=photos[i]
 show(title(p[0])+'<img src="'+i+'.webp" alt="'+p[2]+'"><div class="bar">'+btn('back','←','circle','aria-label="Anterior"')+heart(i)+btn('book:'+p[1],'Agendar '+sessions[p[1]][0].toLowerCase(),'cta')+btn('forward','→','circle','aria-label="Próxima"')+'</div>','lightbox')
}
function browse(n){lightbox(sequence[(sequence.indexOf(view)+n+sequence.length)%sequence.length])}
function setup(){
 $('#packages').innerHTML=sessions.map(([s,v,t,q,desc],i)=>'<article><div><h3>'+s+'</h3><p>'+desc+'</p></div><span>'+t+' · '+q+'</span><strong>'+price(i)+'</strong>'+btn('book:'+i,'Agendar ↗','cta')+'</article>').join('')
 grid()
 let frame
 onscroll=onresize=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(motion)}
 reduced.onchange=motion
 let touch
 modal.ontouchstart=e=>touch=e.touches[0].clientX
 modal.ontouchend=e=>{const diff=touch-e.changedTouches[0].clientX;if(modal.className==='lightbox'&&Math.abs(diff)>60)browse(Math.sign(diff))}
 document.onkeydown=e=>{
 if(modal.open&&modal.className==='lightbox'&&['ArrowLeft','ArrowRight'].includes(e.key))browse(e.key==='ArrowLeft'?-1:1)
 if(e.key==='Escape')nav(false)
 }
}
function nav(open){
 $('nav').classList.toggle('open',open)
 $('.menu').setAttribute('aria-expanded',open)
 $('header').classList.toggle('opened',open)
}
const sessionText=k=>sessions[k][0]+' · '+price(k)
const available=d=>times.filter(t=>!calendar.busy.some(b=>b.day===d&&b.time===t))
async function book(k=0,id=null){
 calendar=await call('calendar')
 months=[...new Set(calendar.days.map(d=>d.slice(0,7)))]
 day=calendar.days.find(d=>available(d).length);time=null;kind=k;move=id
 if(!day)return show(title('Agenda completa')+'<p>Sem horários disponíveis nos próximos 120 dias.</p>')
 month=months.indexOf(day.slice(0,7))
 show(title(admin?'Bloquear horário':move?'Reagendar':'Agendar ensaio')+(admin?'':move?'<p>'+sessionText(k)+'</p>':'<label>Ensaio<select id="kind">'+opts(sessions.map((s,i)=>sessionText(i)),sessionText(k))+'</select></label>')+'<div id="cal"></div><div id="slots"></div>'+btn('continue',admin?'Bloquear horário':move?'Confirmar alteração':'Continuar →','cta full','disabled'))
 if($('#kind'))$('#kind').onchange=e=>kind=e.target.selectedIndex
 draw()
}
function draw(){
 const first=new Date(months[month]+'-01T12:00Z')
 let body='<span></span>'.repeat(first.getUTCDay())
 for(let d=new Date(first);d.getUTCMonth()===first.getUTCMonth();d.setUTCDate(d.getUTCDate()+1)){
 const date=iso(d)
 body+=btn('date:'+date,d.getUTCDate(),'','aria-pressed="'+(date===day)+'" '+(calendar.days.includes(date)&&available(date).length?'':'disabled'))
 }
 $('#cal').innerHTML='<div class="bar">'+btn('earlier','←','circle','aria-label="Mês anterior" '+(month?'':'disabled'))+first.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})+btn('later','→','circle','aria-label="Próximo mês" '+(month===months.length-1?'disabled':''))+'</div><div class="days">'+[...'DSTQQSS'].map(l=>'<small>'+l+'</small>').join('')+body+'</div>'
 $('#slots').innerHTML=day?'<p>'+dayLabel(day)+' · Horário de Brasília</p>'+times.map((t,i)=>btn('time:'+i,t,'','aria-pressed="'+(t===time)+'" '+(available(day).includes(t)?'':'disabled'))).join(''):'<p>Selecione uma data.</p>'
 $('[data-do=continue]').disabled=!time
}
function details(){
 show(title('Sua reserva')+'<p>'+sessionText(kind)+'<br>'+dayLabel(day)+' às '+time+' · São Paulo</p><form id="reserve"><label>Nome<input name="name" required minlength="2" maxlength="80" autocomplete="name"></label><label>Celular com DDD<input name="tel" type="tel" required maxlength="22" autocomplete="tel"></label><label>E-mail<input name="email" type="email" required maxlength="120" autocomplete="email"></label><label>Conte um pouco sobre o ensaio (opcional)<textarea name="note" maxlength="500"></textarea></label><small>Demonstração local. Use dados fictícios. Sem cobrança.</small><button class="cta full">Confirmar reserva</button></form>'+btn('return','Alterar horário'))
}
function login(){
 sessionStorage.removeItem('luminaToken');token=null
 $('#tools').innerHTML=''
 $('#list').innerHTML='<form id="login"><label>Chave do estúdio<input type="password" name="key" required autocomplete="current-password"></label><button class="cta">Entrar</button></form>'
}
async function list(heading='Minhas reservas'){
 records=await call(admin?'list':'mine')
 if(admin)$('#tools').innerHTML=['Agenda','Histórico'].map((s,i)=>btn('tab:'+i,s,'','aria-pressed="'+(i===filter)+'"')).join('')+btn('block','Bloquear horário','cta')+btn('refresh','Atualizar')+btn('logout','Sair')
 const html=records.filter(r=>!admin||Number(['Cancelada','Realizada'].includes(r.status))===filter).map(r=>{
 const block=r.kind===null,editable=['Confirmada','Bloqueada'].includes(r.status)&&(admin||r.day>=days()[0])
 return '<article class="record"><small>#'+r.id+' · '+r.status+'</small><h3>'+(block?'Bloqueio':sessionText(r.kind))+'</h3><b>'+dayLabel(r.day)+' às '+r.time+'</b>'+(admin&&!block?'<p>'+esc(r.name)+' · '+esc(r.tel)+' · '+esc(r.email)+'<br>'+esc(r.note)+'</p>':'')+(editable?'<div>'+(block?'':btn((admin?'done:':'move:')+r.id,admin?'Marcar como realizada':'Reagendar'))+btn('cancel:'+r.id,block?'Liberar horário':'Cancelar')+'</div>':'')+'</article>'
 }).join('')||'<p>Nenhuma reserva nesta seção.</p>'
 if(admin)$('#list').innerHTML=html
 else show(title(heading)+html+'<small>Reservas deste navegador · Horário de Brasília</small>'+btn('book','Novo agendamento','cta full'))
}
document.onsubmit=async e=>{
 const form=e.target
 if(form.method==='dialog')return
 e.preventDefault()
 const data=Object.fromEntries(new FormData(form))
 e.submitter.disabled=true
 try{
 if(form.id==='login'){token=sessionStorage.luminaToken=(await call('login',{key:data.key.trim()})).token;$('main [role=alert]').textContent='';await list()}
 else{const r=await call('book',{...data,kind,day,time});await list('Reserva #'+r.id+' confirmada')}
 }catch(err){warn(err)}finally{e.submitter.disabled=false}
}
document.onclick=async e=>{
 const el=e.target.closest('[data-do]')
 if(!admin&&e.target.closest('nav a,nav button'))nav(false)
 if(!el)return
 const [a,v]=el.dataset.do.split(':'),i=Number(v)
 try{
 if(a==='nav')nav(!$('nav').classList.contains('open'))
 if(a==='prev'||a==='next')change(a==='next'?1:-1)
 if(a==='filter'){category=i;grid()}
 if(a==='like'){likes.has(i)?likes.delete(i):likes.add(i);sessionStorage.luminaFav=JSON.stringify([...likes]);grid();if(modal.open)el.setAttribute('aria-pressed',likes.has(i))}
 if(a==='view'||a==='expand'){sequence=a==='view'?grid():featured;lightbox(a==='view'?i:featured[slide])}
 if(a==='back'||a==='forward')browse(a==='back'?-1:1)
 if(a==='close')modal.close()
 if(a==='book'||a==='block')await book(i||0)
 if(a==='return')await book(kind)
 if(a==='earlier'||a==='later'){month+=a==='later'?1:-1;day=time=null;draw()}
 if(a==='date'){day=v;time=null;draw()}
 if(a==='time'){time=times[i];draw();$('[data-do="time:'+i+'"]').focus()}
 if(a==='continue'){
 if(!admin&&!move)return details()
 el.disabled=true
 await call(admin?'block':'move',{day,time,id:move})
 if(admin){modal.close();filter=0}
 await list('Horário alterado')
 }
 if(a==='mine'||a==='refresh')await list()
 if(a==='move')await book(records.find(r=>r.id===i).kind,i)
 if(a==='cancel'||a==='done'){
 const r=records.find(r=>r.id===i)
 const op=a==='done'?'Concluir':r.kind===null?'Liberar':'Cancelar'
 if(await ask(op+' horário?',dayLabel(r.day)+' às '+r.time,op,'Voltar')){await call(a,{id:i});await list()}
 }
 if(a==='tab'){filter=i;await list()}
 if(a==='logout'){await call('logout');login()}
 }catch(err){if(err.status===409)await book(kind,move);warn(err)}
}
if(!admin)setup()
else if(token)list().catch(warn)
else login()
