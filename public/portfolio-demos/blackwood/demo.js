const seed=[]
import {services} from './catalog.js'
function handle(r,d,s){
 if(r==='mine')return s.rows
 const old=s.rows.find(x=>x.id===d.id)
 if(r==='status'&&old){old.status='Cancelado';return {}}
 if(r==='slots'){
 const free=[]
 for(let i=1;i<=30;i++){
 const day=new Date(Date.now()-10800000+i*86400000)
 if(day.getUTCDay()<2)continue
 const midnight=Date.parse(day.toISOString().slice(0,10)+'T00:00:00-03:00')
 for(let j=540;j<1200;j+=15){
 const end=j+services[d.service].min,t=midnight+j*60000
 if(end>(day.getUTCDay()===6?1080:1200)||j<840&&end>780)continue
 if(!s.rows.some(x=>x!==old&&x.barber===d.barber&&x.status==='Reservado'&&x.start<midnight+end*60000&&x.finish>t))free.push(t)
 }}
 return free
 }
 if(r==='book'){
 check(handle('slots',d,s).includes(d.start))
 const x={...d,id:old?.id||++s.seq,status:'Reservado',plan:d.plan??-1,finish:d.start+services[d.service].min*60000}
 if(old)Object.assign(old,x);else s.rows.push(x)
 return {id:x.id}
 }
}

const key='sysney.demo.blackwood.1'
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
