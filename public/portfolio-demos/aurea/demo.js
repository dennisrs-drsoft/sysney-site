const seed=[]
function handle(r,d,s){
 if(r==='slots'){
 const free=[]
 for(let i=1;i<=30;i++){
 const day=new Date(Date.now()-10800000+i*86400000)
 if(!day.getUTCDay())continue
 for(const h of day.getUTCDay()===6?[9,10,11]:[9,10,11,14,15,16,17]){
 const t=day.toISOString().slice(0,10)+'T'+String(h).padStart(2,'0')+':00'
 if(!s.rows.includes(t))free.push(t)
 }}
 return {free,whatsapp:''}
 }
 if(r==='book'){check(!s.rows.includes(d.slot));s.rows.push(d.slot);return {id:++s.seq}}
}

const key='sysney.demo.aurea.1'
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
