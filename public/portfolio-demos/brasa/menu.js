export const menu=[
 ['Brasa Duplo',3990,'2 smash de 90 g, cheddar, bacon, cebola caramelizada, picles e molho Brasa no brioche.',['Cheddar','Bacon','Cebola','Picles','Molho']],
 ['Salada da Casa',3290,'Angus de 160 g, cheddar, alface, tomate e maionese verde no brioche.',['Cheddar','Alface','Tomate','Maionese']],
 ['Frango Croc',3190,'Sobrecoxa empanada, coleslaw roxo e maionese de páprica no brioche.',['Coleslaw','Maionese']],
 ['Queijo na Brasa',3490,'Disco de queijo empanado, rúcula, tomate e maionese de ervas no brioche.',['Rúcula','Tomate','Maionese']],
 ['Fritas',1490,'Batatas sequinhas com sal de ervas. 180 g.'],
 ['Fritas da Casa',2290,'Fritas com cheddar cremoso e bacon crocante. 250 g.'],
 ['Onion Rings',1790,'Anéis de cebola empanados. 10 unidades.'],
 ['Brownie quente',1890,'Chocolate meio amargo, sorvete de creme e calda de chocolate.'],
 ['Cola',790,'Refrigerante com gelo. 400 ml.'],
 ['Limonada',1090,'Limão fresco, hortelã e gelo. 400 ml.'],
 ['Shake de chocolate',1890,'Sorvete, calda e raspas de chocolate. 400 ml.'],
 ['Shake de morango',1890,'Sorvete batido com morangos e chantilly. 400 ml.']
].map(([name,price,desc,remove],id)=>({id,name,price,desc,remove}))
export const extras={'Smash 90 g':990,Bacon:590,Cheddar:390,'Molho Brasa':290}
export const zones={'Retirada':0,Pinheiros:590,'Vila Madalena':790,Jardins:990,Perdizes:1290}
export const payments=['Cartão na entrega','Pix no recebimento','Dinheiro']
export const steps=zone=>['Recebido','Em preparo',zone==='Retirada'?'Pronto para retirada':'Saiu para entrega','Concluído','Cancelado']
export function line({id,add=[],omit=[],combo=false,qty,note=''},list){
 const p=list[id]
 const subset=(a,b)=>Array.isArray(a)&&new Set(a).size===a.length&&a.every(k=>b.includes(k))
 if(!Number.isInteger(id)||!p||p.off||!Number.isInteger(qty)||qty<1||qty>20||typeof note!=='string'||note.length>140||
 !subset(omit,p.remove||[])||!subset(add,p.remove?Object.keys(extras):[])||typeof combo!=='boolean'||(combo&&(!p.remove||list[4].off||list[8].off)))throw Error('Item indisponível. Revise a sacola.')
 const unit=p.price+add.reduce((n,k)=>n+extras[k],0)+(combo?1590:0)
 const detail=[combo?'Fritas + Cola':'',...add.map(k=>'+ '+k),...omit.map(k=>'Sem '+k),note].filter(Boolean).join(' · ')
 return {id,add,omit,combo,qty,note,name:p.name,detail,total:qty*unit}
}
