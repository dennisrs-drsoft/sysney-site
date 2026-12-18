const seed=[{"id":1,"version":1,"name":"Jaqueta Aero","group":"Feminino","description":"Gola alta, volume amplo e punhos elásticos. Nylon com textura leve.","price":48900,"photos":["p0-0.webp","p0-1.webp"],"variants":[{"size":"PP","color":"Preto","stock":5},{"size":"P","color":"Preto","stock":6},{"size":"M","color":"Preto","stock":7},{"size":"G","color":"Preto","stock":8},{"size":"GG","color":"Preto","stock":9}],"published":true},{"id":2,"version":1,"name":"Jaqueta Shell","group":"Masculino","description":"Camada externa de nylon com capuz ajustável e fechamento frontal.","price":52900,"photos":["p4-0.webp","p4-1.webp"],"variants":[{"size":"PP","color":"Pedra","stock":5},{"size":"P","color":"Pedra","stock":6},{"size":"M","color":"Pedra","stock":7},{"size":"G","color":"Pedra","stock":8},{"size":"GG","color":"Pedra","stock":9}],"published":true},{"id":3,"version":1,"name":"Óculos Frame","group":"Acessórios","description":"Armação retangular estreita em acetato com lentes escuras.","price":27900,"photos":["p10-0.webp","p10-1.webp"],"variants":[{"size":"Único","color":"Preto","stock":5}],"published":true},{"id":4,"version":1,"name":"Calça Axis","group":"Feminino","description":"Alfaiataria ampla em sarja, cintura alta e pregas frontais.","price":36900,"photos":["p2-0.webp","p2-1.webp"],"variants":[{"size":"PP","color":"Areia","stock":5},{"size":"P","color":"Areia","stock":6},{"size":"M","color":"Areia","stock":7},{"size":"G","color":"Areia","stock":8},{"size":"GG","color":"Areia","stock":9}],"published":true},{"id":5,"version":1,"name":"Camiseta Core","group":"Masculino","description":"Algodão encorpado com lavagem estonada e ombros deslocados.","price":18900,"photos":["p5-0.webp","p5-1.webp"],"variants":[{"size":"PP","color":"Chumbo","stock":5},{"size":"P","color":"Chumbo","stock":6},{"size":"M","color":"Chumbo","stock":7},{"size":"G","color":"Chumbo","stock":8},{"size":"GG","color":"Chumbo","stock":9}],"published":true},{"id":6,"version":1,"name":"Regata Base","group":"Feminino","description":"Malha canelada de algodão com elastano e corte ajustado ao corpo.","price":15900,"photos":["p1-0.webp","p1-1.webp"],"variants":[{"size":"PP","color":"Off-white","stock":5},{"size":"P","color":"Off-white","stock":6},{"size":"M","color":"Off-white","stock":7},{"size":"G","color":"Off-white","stock":8},{"size":"GG","color":"Off-white","stock":9}],"published":true},{"id":7,"version":1,"name":"Bolsa Sling","group":"Acessórios","description":"Nylon leve, alça ajustável e bolsos com zíper.","price":24900,"photos":["p8-0.webp","p8-1.webp"],"variants":[{"size":"Único","color":"Preto","stock":5}],"published":true},{"id":8,"version":1,"name":"Calça Cargo Grid","group":"Masculino","description":"Sarja de algodão, pernas largas e bolsos laterais com aba.","price":38900,"photos":["p6-0.webp","p6-1.webp"],"variants":[{"size":"PP","color":"Preto","stock":5},{"size":"P","color":"Preto","stock":6},{"size":"M","color":"Preto","stock":7},{"size":"G","color":"Preto","stock":8},{"size":"GG","color":"Preto","stock":9}],"published":true},{"id":9,"version":1,"name":"Blazer Studio","group":"Feminino","description":"Ombros estruturados e corte amplo em tecido de alfaiataria.","price":55900,"photos":["p3-0.webp","p3-1.webp"],"variants":[{"size":"PP","color":"Grafite","stock":5},{"size":"P","color":"Grafite","stock":6},{"size":"M","color":"Grafite","stock":7},{"size":"G","color":"Grafite","stock":8},{"size":"GG","color":"Grafite","stock":9}],"published":true},{"id":10,"version":1,"name":"Moletom Drift","group":"Masculino","description":"Moletom de algodão com interior felpado e capuz duplo.","price":34900,"photos":["p7-0.webp","p7-1.webp"],"variants":[{"size":"PP","color":"Mescla","stock":5},{"size":"P","color":"Mescla","stock":6},{"size":"M","color":"Mescla","stock":7},{"size":"G","color":"Mescla","stock":8},{"size":"GG","color":"Mescla","stock":9}],"published":true},{"id":11,"version":1,"name":"Boné Field","group":"Acessórios","description":"Sarja lavada com aba curva e regulador de metal.","price":13900,"photos":["p9-0.webp","p9-1.webp"],"variants":[{"size":"Único","color":"Preto","stock":5}],"published":true},{"id":12,"version":1,"name":"Bolsa Tote","group":"Acessórios","description":"Lona de algodão com alças contrastantes e bolso interno.","price":21900,"photos":["p11-0.webp","p11-1.webp"],"variants":[{"size":"Único","color":"Natural","stock":5}],"published":true}]
import {totals} from './store.js'
function handle(r,d,s){
 if(r==='catalog')return s.catalog
 if(r==='mine')return s.rows
 if(r==='coupon'){check(d.code==='NORTH10','Cupom inválido.');return {percent:10}}
 if(r==='order'){
 const lines=d.items.map(item=>{
 const p=s.catalog.find(p=>p.id===item.id)
 const v=p.variants.find(v=>v.color===item.color&&v.size===item.size)
 check(v.stock>=item.qty,'Estoque insuficiente.')
 v.stock-=item.qty
 return {...item,name:p.name,photo:p.photos[0],price:p.price}
 })
 const sum=totals(lines,d.code==='NORTH10'?10:0,d.delivery==='express')
 check(sum.total===d.total)
 s.rows.unshift({...d,...sum,id:++s.seq,lines,created:Date.now(),status:'Confirmado'})
 return {id:s.seq}
 }
}

const key='sysney.demo.north.1'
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
