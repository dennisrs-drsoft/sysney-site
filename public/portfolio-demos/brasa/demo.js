const seed=[]
import {menu,line,zones} from './menu.js'
function handle(r,d,s){
 if(r==='catalog')return {products:menu,whatsapp:''}
 if(r==='mine')return s.rows.map(x=>({...x,status:Math.min(3,Math.floor((Date.now()-x.time)/30000))}))
 if(r==='order'){
 const prev=s.rows.find(x=>x.ticket===d.ticket)
 if(prev)return {id:prev.id}
 const items=d.items.map(x=>line(x,menu)),fee=zones[d.zone]
 check(items.reduce((n,i)=>n+i.total,fee)===d.total)
 s.rows.unshift({...d,items,fee,id:++s.seq,time:Date.now(),status:0})
 return {id:s.seq}
 }
}

const key='sysney.demo.brasa.1'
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
