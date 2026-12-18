export const sessions=[
 ['Retratos',690,'1 hora','20 fotos','Uma sessão individual com duas trocas de roupa, no estúdio ou ao ar livre.'],
 ['Casamentos',2800,'3 horas','120 fotos','Do casamento civil aos primeiros brindes, com retratos dos noivos e da família.'],
 ['Editorial',1450,'2 horas','30 fotos','Direção de imagem para moda e produtos, com até três composições de luz.'],
 ['Família',890,'1 hora','30 fotos','Um ensaio para até cinco pessoas, em casa, no estúdio ou no parque.']
]
export const times=['09:00','14:00','18:00']
export const iso=date=>date.toISOString().slice(0,10)
export const dayLabel=d=>new Date(d+'T12:00:00Z').toLocaleDateString('pt-BR',{timeZone:'UTC'})
export const price=i=>'R$ '+sessions[i][1].toLocaleString('pt-BR')
export function days(){
 const today=iso(new Date(Date.now()-10800000))
 return Array.from({length:120},(_,i)=>new Date(Date.parse(today)+(i+1)*86400000)).filter(d=>d.getUTCDay()!==1).map(iso)
}
