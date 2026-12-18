const seed=[]
import {sports,coaches,today,iso,dates,week,start} from './data.js'
function handle(r,d,s){
 const plans=['Base','Ritmo','Pro'].map((name,i)=>({id:i+1,name,price:[9900,14900,19900][i],quota:[2,4,7][i]}))
 const expiry=iso(Date.parse(today())+86400000*29)
 const classes=dates().flatMap(day=>['06:30','08:00','10:00','12:30','16:00','18:00','19:00','20:00'].map((hour,j)=>{
 const sport=(j+new Date(day).getUTCDate())%sports.length,id=Number(day.replaceAll('-','')+j)
 return {day,hour,sport,id,coach:coaches[sport],capacity:12,used:+s.rows.some(x=>x.id===id)}
 }))
 if(r==='state')return {plans,classes,me:s.logged?s.user:null,mine:s.logged?s.rows:[]}
 if(r==='auth'){
 if(d.register){s.user={name:d.name,email:d.email,plan:d.plan,until:expiry};s.rows=[]}
 check(s.user?.email===d.email,'Crie uma conta fictícia nesta aba primeiro.')
 s.logged=true;return {token:'local'}
 }
 if(r==='logout'){s.logged=false;return {}}
 if(r==='plan'){s.user.plan=d.plan;s.user.until=expiry;if(!d.plan)s.rows=[];return {}}
 if(r==='join'){
 const c=classes.find(c=>c.id===d.id)
 check(c&&start(c)>Date.now()&&!c.used&&s.user.plan)
 check(s.rows.filter(x=>week(x.day)===week(c.day)).length<plans[s.user.plan-1].quota,'Limite semanal atingido.')
 s.rows.push(c);return {}
 }
 if(r==='leave'){s.rows=s.rows.filter(x=>x.id!==d.id);return {}}
}

const key='sysney.demo.pulso.1'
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
