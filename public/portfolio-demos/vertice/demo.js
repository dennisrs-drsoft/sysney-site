const seed=[{"id":6,"version":1,"title":"Residencial Curva","district":"Jardins","type":"Apartamento","deal":"Comprar","price":4350000,"area":192,"beds":3,"baths":3,"parking":2,"description":"A varanda curva abre espaço para uma mesa de jantar ao ar livre. A luz da tarde percorre a sala e a suíte principal.","published":true,"featured":false,"photos":["p5-0.webp","p5-1.webp","p5-2.webp"]},{"id":5,"version":1,"title":"Loft Oficina","district":"Vila Madalena","type":"Loft","deal":"Comprar","price":1950000,"area":118,"beds":1,"baths":2,"parking":1,"description":"Pé-direito duplo e mezanino, com tijolos aparentes, esquadrias de aço e janelas voltadas para uma rua arborizada.","published":true,"featured":false,"photos":["p4-0.webp","p4-1.webp","p4-2.webp"]},{"id":4,"version":1,"title":"Casa Pátio","district":"Alto de Pinheiros","type":"Casa","deal":"Alugar","price":38000,"area":480,"beds":4,"baths":5,"parking":4,"description":"A casa térrea se organiza ao redor do jardim. Pedra clara, madeira e portas de vidro conectam os ambientes ao pátio.","published":true,"featured":false,"photos":["p3-0.webp","p3-1.webp","p3-2.webp"]},{"id":3,"version":1,"title":"Cobertura Mirante","district":"Itaim Bibi","type":"Cobertura","deal":"Comprar","price":9700000,"area":385,"beds":4,"baths":5,"parking":4,"description":"Piscina privativa, terraço voltado para o pôr do sol e sala com painéis em madeira natural.","published":true,"featured":true,"photos":["p2-0.webp","p2-1.webp","p2-2.webp"]},{"id":2,"version":1,"title":"Vista Parque","district":"Vila Nova Conceição","type":"Apartamento","deal":"Alugar","price":29500,"area":235,"beds":3,"baths":4,"parking":3,"description":"A varanda acompanha toda a área social, com vista para a copa das árvores. Cozinha integrada e suíte com espaço para leitura.","published":true,"featured":true,"photos":["p1-0.webp","p1-1.webp","p1-2.webp"]},{"id":1,"version":1,"title":"Casa Horizonte","district":"Jardim Europa","type":"Casa","deal":"Comprar","price":14800000,"area":620,"beds":5,"baths":6,"parking":4,"description":"Grandes portas de correr unem a sala ao jardim e à piscina. No andar superior, brises de madeira protegem os quartos do sol da tarde.","published":true,"featured":true,"photos":["p0-0.webp","p0-1.webp","p0-2.webp"]}]
function handle(r,d,s){
 if(r==='catalog')return s.catalog
 if(r==='contact')return {ok:true}
}

const key='sysney.demo.vertice.1'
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
