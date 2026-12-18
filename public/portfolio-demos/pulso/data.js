export const sports=['Musculação','Funcional','Boxe','Bike indoor']
export const coaches=['Rafa Lima','Bia Reis','João Alves','Lara Dias']
export const iso=d=>new Date(d).toISOString().slice(0,10)
export const today=()=>iso(Date.now()-10800000)
export const dates=()=>Array.from({length:14},(_,i)=>iso(Date.parse(today())+86400000*i))
export const start=c=>Date.parse(c.day+'T'+c.hour+':00-03:00')
export const date=d=>d.split('-').reverse().join('/')
export const week=d=>iso(Date.parse(d)-(new Date(d).getUTCDay()+6)%7*86400000)
export const label=d=>['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][new Date(d).getUTCDay()]
