export const groups=['Feminino','Masculino','Acessórios']
export const sizes=['PP','P','M','G','GG','XG','Único']
export const steps=['Confirmado','Em separação','Enviado','Entregue','Cancelado']
export function totals(lines,percent=0,express=false){
 const subtotal=lines.reduce((s,l)=>s+l.price*l.qty,0)
 const discount=Math.round(subtotal*percent/100)
 const shipping=express?3490:subtotal>=49900?0:1990
 return {subtotal,discount,shipping,total:subtotal-discount+shipping}
}
