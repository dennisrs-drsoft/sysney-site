export const trips=[
 ['Positano','Itália','Costa Amalfitana',7,8790,'Vilas à beira-mar, limoeiros e um passeio de barco pela Costa Amalfitana.','Chegada a Nápoles e traslado até Positano.','Caminhada pelas ruelas, barco até Amalfi e visita aos jardins de Ravello.','Manhã livre na praia e retorno a Nápoles.'],
 ['Quioto','Japão','Kansai',8,11900,'Dos templos de madeira aos jardins de pedra, uma semana na antiga capital japonesa.','Encontro em Quioto e passeio por Gion.','Visita a Fushimi Inari, cerimônia do chá e caminhada em Arashiyama.','Mercado Nishiki e despedida na estação de Quioto.'],
 ['Patagônia','Chile','Torres del Paine',6,7250,'Lagos glaciais e trilhas entre as torres de granito da Patagônia chilena.','Recepção em Puerto Natales e encontro com o guia.','Caminhadas guiadas no parque e navegação pelo lago Grey.','Retorno a Puerto Natales.'],
 ['Saara','Marrocos','Merzouga',5,5480,'Uma travessia pelo Atlas até as dunas douradas de Merzouga.','Saída de Marrakech pelas montanhas do Atlas.','Kasbahs, oásis e uma noite em acampamento no deserto.','Viagem de volta a Marrakech.'],
 ['Noronha','Brasil','Fernando de Noronha',5,4690,'Praias de água transparente e mergulhos entre os recifes de Fernando de Noronha.','Chegada à ilha e pôr do sol no Boldró.','Volta à ilha, passeio de barco e mergulho de superfície.','Tempo livre e traslado ao aeroporto.'],
 ['Lauterbrunnen','Suíça','Alpes Berneses',6,9850,'Trens panorâmicos, chalés e cachoeiras no coração dos Alpes suíços.','Recepção em Interlaken e trem até o vale.','Vilarejos de Wengen e Mürren, trilhas e cachoeiras.','Manhã no vale e retorno a Interlaken.']
].map(([name,country,region,days,price,summary,...route],id)=>({id,name,country,region,days,price:price*100,summary,route}))
export const iso=d=>new Date(d).toISOString().slice(0,10)
export const today=()=>iso(Date.now()-10800000)
export const plus=(day,n)=>iso(Date.parse(day)+86400000*n)
export const date=s=>s.split('-').reverse().join('/')
export const month=s=>new Date(s.slice(0,7)+'-01T12:00:00Z').toLocaleString('pt-BR',{month:'long',year:'numeric',timeZone:'UTC'})
export const people=n=>n===1?'1 viajante':n+' viajantes'
export const status=['Em análise','Confirmada','Cancelada']
