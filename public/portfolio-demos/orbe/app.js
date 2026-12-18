import {$,api,esc,icon,opts,money} from './common.js'
import {ask} from './ui.js'
import {trips,today,plus,date,month,people,status} from './data.js'
const admin=!!$('.admin'),box=$('#box'),owner=sessionStorage.orbeOwner ||= crypto.randomUUID()
const call=(path,data={})=>api(path,admin?data:{owner,...data},admin?sessionStorage.orbeKey:null)
const btn=(a,t,c='link',attrs='')=>'<button type="button" data-a="'+a+'" class="'+c+'" '+attrs+'>'+t+'</button>'
const field=(l,n,v='',attrs='')=>'<label>'+l+'<input name="'+n+'" value="'+esc(v)+'" required '+attrs+'></label>'
const pick=(l,n,list,val,extra='')=>'<label>'+l+'<select name="'+n+'" aria-label="'+l+'" '+extra+'>'+opts(list,val)+'</select></label>'
const submit=t=>'<button class="pill full">'+t+'</button>'
const row=(l,r)=>'<div class="bar"><span>'+l+'</span><b>'+r+'</b></div>'
const quantities=Array.from({length:8},(_,i)=>people(i+1))
let data,slide=0,filter=-1,period='',size=2,tab=0,screen='',working=false,choice,quantity,ticket,tripId,adminFilter=0
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const available=d=>d.capacity-d.used
const dep=id=>data.departures.find(x=>x.id===id)
const dates=(id,n,m='')=>data.departures.filter(x=>x.trip===id&&available(x)>=n&&x.day.startsWith(m))
function show(title,html,s=''){
 screen=s
 box.className=s
 box.innerHTML='<div class="bar top"><h2 id="title">'+title+'</h2>'+btn('close',icon('close'),'circle','aria-label="Fechar"')+'</div>'+html+'<div role="alert"></div>'
 if(!box.open)box.showModal()
 box.scrollTop=0
}
function warn(e){
 if(!admin&&!box.open)show('Atenção','')
 $(box.open?'#box [role=alert]':'main [role=alert]').textContent=e.message
}
async function sync(){
 data=await call('state')
 if(admin){if(!data.admin){box.close();login()}else panel()}
 else grid()
}
function search(){
 const paths=['M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0','M3 5h18v16H3zM7 2v6M17 2v6M3 11h18','M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21a8 7 0 0 1 16 0M18 5q6 3 0 7M19 15q4 1 4 6']
 const months=[...new Set(data.departures.map(x=>x.day.slice(0,7)))]
 const inputs=[['Destino','place',['Todos os destinos',...trips.map(t=>t.name)],filter+1],['Quando','month',['Qualquer mês',...months.map(month)],months.indexOf(period)+1],['Viajantes','count',quantities,size-1]]
 const form=$('#search')
 form.innerHTML=inputs.map(([l,n,a,i],j)=>'<div class="group"><svg viewBox="0 0 24 24"><path d="'+paths[j]+'"/></svg>'+pick(l,n,a,a[i])+'</div>').join('')+'<button class="pill">'+icon('search')+'Buscar viagens</button>'
 form.onsubmit=async e=>{
 e.preventDefault()
 filter=form.elements.place.selectedIndex-1
 period=months[form.elements.month.selectedIndex-1]||''
 size=form.elements.count.selectedIndex+1
 try{await sync();$('#destinos').scrollIntoView()}catch(e){warn(e)}
 }
}
function grid(){
 const filtered=filter!==-1||period||size!==2
 $('[data-a=reset]').hidden=!filtered
 $('#destinos h2').textContent=filtered?'Viagens disponíveis':'Explore os destinos'
 $('#grid').innerHTML=trips.map(t=>{
 const items=dates(t.id,size,period)
 if(!items.length||filter!==-1&&filter!==t.id)return ''
 const price=Math.min(...items.map(d=>d.price))
 return btn('trip:'+t.id,'<span class="frame"><img loading="lazy" alt="" src="'+t.id+'.webp"></span><span class="bar"><span>'+t.country+' · '+t.days+' dias</span>'+icon('arrow')+'</span><strong>'+t.name+'</strong><span>A partir de <b>'+money(price)+'</b> por pessoa</span>','card')
 }).join('')||'<p>Não há saídas com vagas para essa busca. Tente outro mês ou limpe os filtros.</p>'
 motion()
}
function detail(id,hero=false){
 tripId=id
 const t=trips[id]
 quantity=hero?2:size
 const list=dates(id,quantity,hero?'':period)
 if(!list.length&&hero)quantity=1
 choice=list[0]||dates(id,quantity)[0]
 show(t.name,'<img class="cover" src="'+id+'.webp" alt=""><p>'+t.country+' · '+t.days+' dias · '+(t.days-1)+' noites</p><p>'+t.summary+'</p><details><summary>Roteiro dia a dia</summary>'+t.route.map((s,i)=>'<p><b>'+['Dia 1','Dias 2 a '+(t.days-1),'Dia '+t.days][i]+'</b><br>'+s+'</p>').join('')+'</details><details><summary>O que está incluído</summary>Hospedagem em quarto duplo compartilhado, café da manhã, passeios guiados e deslocamentos locais do roteiro. Não inclui passagens aéreas, seguro, taxas ou outras refeições.</details>'+pick('Viajantes','qty',quantities,people(quantity),'id="qty"')+'<div id="depart"></div>','trip')
 $('#qty').onchange=e=>{quantity=e.target.selectedIndex+1;departures()}
 departures()
}
function departures(){
 const list=dates(tripId,quantity)
 if(!list.includes(choice))choice=list[0]
 if(!choice){$('#depart').innerHTML='<p>Sem vagas para essa quantidade de viajantes.</p>';return}
 const labels=list.map(d=>date(d.day)+' · '+available(d)+' vagas · '+money(d.price))
 $('#depart').innerHTML=pick('Saída · preço individual','departure',labels,labels[list.indexOf(choice)],'id="departure"')+'<div id="quote"></div>'+btn('reserve','Reservar viagem '+icon('arrow'),'pill full')
 $('#departure').onchange=e=>{choice=list[e.target.selectedIndex];quote()}
 quote()
}
function quote(){$('#quote').innerHTML=row('Total para '+people(quantity),money(quantity*choice.price))}
const summary=(d,n,total)=>'<article><h3>'+trips[d.trip].name+'</h3>'+row('Ida e volta',date(d.day)+' – '+date(plus(d.day,trips[d.trip].days-1)))+row(people(n),money(total))+'</article>'
function reserve(){
 ticket=crypto.randomUUID()
 show('Dados da reserva',summary(choice,quantity,choice.price*quantity)+'<form id="book">'+field('Nome do responsável','name','','minlength="2" maxlength="80" autocomplete="name"')+field('E-mail','email','','type="email" maxlength="120" autocomplete="email"')+field('Celular com DDD','tel','','type="tel" maxlength="22" autocomplete="tel"')+'<small>Demonstração sem cobrança ou emissão de passagens. Use dados fictícios. O pedido fica apenas nesta aba.</small>'+submit('Solicitar reserva')+'</form>'+btn('back','Alterar saída'))
}
function booking(r){
 const future=r.day>today()
 return '<section class="booking"><b class="state">'+status[r.status]+'</b>'+summary(r,r.count,r.total)+'<p>Código <b>'+r.code+'</b></p>'+(admin?'<p>'+esc(r.name)+' · '+esc(r.tel)+' · '+esc(r.email)+'</p>':'')+(future&&r.status!==2?'<div class="actions">'+(admin&&!r.status?btn('confirm:'+r.id,'Confirmar','pill'):'')+btn('cancel:'+r.id,'Cancelar reserva')+'</div>':'')+'</section>'
}
function mine(code){
 const list=[...data.bookings].sort((a,b)=>Number(b.code===code)-Number(a.code===code))
 show(code?'Reserva recebida':'Minhas reservas',(code?'<p>Este código funciona somente nesta aba.</p>':'')+(list.map(booking).join('')||'<p>Nenhuma reserva neste navegador.</p>')+btn('mine','Atualizar')+btn('recover','Consultar com código'),'mine')
}
function login(){
 delete sessionStorage.orbeKey
 $('#tools').innerHTML=''
 $('#panel').innerHTML='<form id="login">'+field('Chave da agência','key','','type="password" autocomplete="current-password"')+submit('Entrar')+'</form>'
}
function panel(){
 const pending=data.bookings.filter(r=>!r.status).length
 $('#tools').innerHTML=btn('tab:0','Reservas ('+pending+' em análise)',tab?'link':'pill')+btn('tab:1','Saídas',tab?'pill':'link')+btn('reload','Atualizar')+btn('logout','Sair')
 if(!tab){
 $('#panel').innerHTML=pick('Situação','status',['Todas',...status],status[adminFilter-1],'id="status"')+'<div class="bookings">'+(data.bookings.filter(r=>!adminFilter||r.status===adminFilter-1).map(booking).join('')||'<p>Nenhuma reserva nesta seção.</p>')+'</div>'
 $('#status').onchange=e=>{adminFilter=e.target.selectedIndex;panel()}
 }else $('#panel').innerHTML=btn('new','Adicionar saída +','pill')+data.departures.map(d=>'<article class="adminrow"><strong>'+trips[d.trip].name+'</strong><span>'+date(d.day)+'</span><span>'+money(d.price)+'</span><span>'+d.used+' / '+d.capacity+' ocupadas</span>'+(d.day<=today()?'Encerrada':btn('edit:'+d.id,'Editar')+btn('pause:'+d.id,d.closed?'Reabrir':'Pausar'))+'</article>').join('')
}
function edit(d){
 show(d?'Editar saída':'Nova saída','<form id="edit" data-id="'+(d?.id||0)+'">'+(d?'<p>'+trips[d.trip].name+' · '+date(d.day)+'</p>':pick('Destino','trip',trips.map(t=>t.name))+field('Saída (DD/MM/AAAA)','day',date(plus(today(),30)),'maxlength="10" pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}"'))+field('Preço individual em reais','price',((d?.price||trips[0].price)/100).toFixed(2).replace('.',','),'inputmode="decimal"')+field('Vagas totais','capacity',d?.capacity||12,'type="number" min="1" max="100"')+'<small>Reservas existentes mantêm o preço original.</small>'+submit('Salvar saída')+'</form>')
 if(!d)$('#edit').elements.trip.onchange=e=>$('#edit').elements.price.value=(trips[e.target.selectedIndex].price/100).toFixed(2).replace('.',',')
}
document.addEventListener('submit',async e=>{
 const f=e.target
 if(f.method==='dialog'||f.id==='search')return
 e.preventDefault()
 if(working)return
 working=true;e.submitter.disabled=true
 const d=Object.fromEntries(new FormData(f))
 try{
 if(f.id==='book'){
 const r=await call('book',{...d,id:choice.id,ticket,total:choice.price*quantity,count:quantity})
 await sync();mine(r.code)
 }
 if(f.id==='recover'){await call('recover',d);await sync();mine()}
 if(f.id==='login'){sessionStorage.orbeKey=(await call('login',{key:d.key.trim()})).token;$('main [role=alert]').textContent='';await sync()}
 if(f.id==='edit'){
 const id=Number(f.dataset.id),x=dep(id)
 if(!/^\d{1,6}([,.]\d{1,2})?$/.test(d.price))throw Error('Use um preço como 4500,00.')
 await call('departure',{id,trip:x?.trip??f.elements.trip.selectedIndex,day:x?.day||d.day.split('/').reverse().join('-'),capacity:+d.capacity,price:Math.round(Number(d.price.replace(',','.'))*100)})
 box.close();await sync()
 }
 }catch(e){if(e.status===409){await sync();detail(tripId)}warn(e)}finally{working=false;e.submitter.disabled=false}
})
document.onclick=async e=>{
 const el=e.target.closest('[data-a]')
 if(!admin&&e.target.closest('nav a'))nav(false)
 if(!el||working)return
 const [a,v]=el.dataset.a.split(':'),id=Number(v)
 working=true
 try{
 if(a==='close')box.close()
 if(a==='menu')nav(!$('nav').classList.contains('open'))
 if(a==='prev'||a==='next')change(a==='next'?1:-1)
 if(a==='explore'||a==='trip'){await sync();detail(a==='trip'?id:slide,a==='explore')}
 if(a==='reset'){filter=-1;period='';size=2;await sync();search()}
 if(a==='reserve')reserve()
 if(a==='back'){const [n,d]=[quantity,choice];detail(tripId);quantity=n;choice=d;$('#qty').selectedIndex=n-1;$('#qty').dispatchEvent(new Event('change'))}
 if(a==='mine'){await sync();mine()}
 if(a==='recover')show('Consultar reserva','<form id="recover">'+field('Código da reserva','code','','maxlength="16"')+field('E-mail','email','','type="email"')+'<small>Disponível apenas nesta aba de demonstração.</small>'+submit('Consultar')+'</form>')
 if(a==='confirm'||a==='cancel'){
 const r=data.bookings.find(x=>x.id===id),cancel=a==='cancel'
 if(await ask(cancel?'Cancelar reserva?':'Confirmar reserva?',trips[r.trip].name+' · '+date(r.day)+' · '+people(r.count),cancel?'Sim, cancelar':'Confirmar','Voltar')){
 await call(a,{id});await sync();if(!admin)mine()
 }}
 if(a==='logout'){await call('logout');login()}
 if(a==='tab'||a==='reload'){if(a==='tab')tab=id;await sync()}
 if(a==='new'||a==='edit')edit(dep(id))
 if(a==='pause'){
 const d=dep(id)
 if(d.closed||await ask('Pausar vendas?','As reservas existentes serão mantidas.','Pausar','Voltar')){await call('pause',{id,closed:!d.closed});await sync()}
 }
 }catch(e){if(e.status===401&&admin){box.close();login()}warn(e)}finally{working=false}
}
function nav(value){$('nav').classList.toggle('open',value);$('#menu').setAttribute('aria-expanded',value);$('header').classList.toggle('opened',value)}
function change(delta){
 slide=(slide+6+delta)%6
 const t=trips[slide],img=new Image()
 img.alt=t.name;img.className='s'+slide
 img.onload=()=>{
 if(slide!==t.id)return
 const old=$('.film').lastElementChild
 $('.film').append(img)
 if(!reduced.matches)img.animate([{opacity:0},{opacity:1}],{duration:600}).finished.then(()=>old.remove())
 else old.remove()
 }
 img.src=slide+'.webp'
 $('#place').textContent=t.region+', '+t.country
 $('h1').textContent=t.name
 $('h1').classList.toggle('long',t.name.length>9)
 $('#desc').textContent=t.summary
 $('#num').textContent='0'+(slide+1)
 $('.carousel b').style.width=(slide+1)*100/6+'%'
 if(!reduced.matches)$('.copy').animate([{opacity:.45,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:400})
}
function motion(){
 const y=reduced.matches?0:Math.min(1000,scrollY)
 $('header').classList.toggle('solid',scrollY>50)
 $('.film').style.transform='translateY('+y*.22+'px) scale('+(1+y/8000)+')'
 $('.copy').style.translate='0 '+y*.09+'px'
 document.querySelectorAll('.frame').forEach(f=>{
 const r=f.getBoundingClientRect(),d=reduced.matches?0:Math.max(-1,Math.min(1,(r.top+r.height/2-innerHeight/2)/innerHeight*1.6))
 f.querySelector('img').style.transform='translateY('+(-d*7)+'%) scale(1.16)'
 })
}
if(!admin){
 let frame
 onscroll=onresize=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(motion)}
 document.onkeydown=e=>{if(e.key==='Escape')nav(false)}
 reduced.onchange=motion;motion()
}
sync().then(()=>{if(!admin)search()}).catch(warn)
