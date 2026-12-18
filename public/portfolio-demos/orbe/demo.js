const seed=[]
import {trips,today,plus} from './data.js'
function handle(r,d,s){
 const deps=trips.flatMap(t=>Array.from({length:6},(_,i)=>{
 const id=t.id*6+i+1
 return {id,trip:t.id,day:plus(today(),14+4*t.id+i*31),price:t.price+i*15000,capacity:12,used:s.rows.filter(x=>x.dep===id&&x.status!==2).reduce((n,x)=>n+x.count,0)}
 })).sort((a,b)=>a.day.localeCompare(b.day))
 if(r==='state')return {departures:deps,bookings:s.rows}
 if(r==='book'){
 const x=deps.find(x=>x.id===d.id)
 check(x&&d.count<=x.capacity-x.used&&!x.used,'Já existe uma reserva nesta data. Escolha outra.')
 const code=crypto.randomUUID().replaceAll('-','').slice(0,16).toUpperCase()
 s.rows.unshift({id:++s.seq,email:d.email,dep:x.id,code,day:x.day,trip:x.trip,status:0,count:d.count,total:x.price*d.count})
 return {code}
 }
 if(r==='cancel'){s.rows.find(x=>x.id===d.id).status=2;return {}}
 if(r==='recover'){check(s.rows.some(x=>x.email===d.email&&x.code===d.code.toUpperCase()),'Consulte apenas reservas simuladas nesta aba.');return {}}
}

const key='sysney.demo.orbe.1'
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
