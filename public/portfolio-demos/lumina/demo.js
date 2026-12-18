const seed=[]
import {days} from './catalog.js'
function handle(r,d,s){
 const busy=s.rows.filter(x=>x.status==='Confirmada')
 if(r==='calendar')return {days:days(),busy}
 if(r==='mine')return s.rows
 const row=s.rows.find(x=>x.id===d.id)
 if(r==='cancel'){row.status='Cancelada';return {}}
 if(r==='move'||r==='book'){
 check(!busy.some(x=>x.day===d.day&&x.time===d.time),'Horário já ocupado.')
 if(r==='move'){row.day=d.day;row.time=d.time;return {}}
 s.rows.unshift({id:++s.seq,day:d.day,time:d.time,kind:d.kind,status:'Confirmada'})
 return {id:s.seq}
 }
}

const key='sysney.demo.lumina.1'
const initial=()=>({rows:[],seq:0,catalog:seed})
function check(ok,message='Opção indisponível nesta demonstração.'){if(!ok)throw Error(message)}
export async function simulate(route,options={}){
 try{
 const db=JSON.parse(sessionStorage.getItem(key)||'null')||initial()
 const d=JSON.parse(options.body||'{}')
 const value=handle(route,d,db)
 check(value!==undefined)
 const json=JSON.stringify(value)
 sessionStorage.setItem(key,JSON.stringify(db))
 return new Response(json)
 }catch(e){return new Response(JSON.stringify({error:e.message}),{status:400})}
}
