export const works=[
 ['Snoopy Skate','shape-snoopy-skate-grafite','81.5 × 20.3'],
 ['Crown State of Liberty','shape-crown-state-of-liberty-grafite','81.5 × 20.3'],
 ['Godfather','shape-godfather-grafite','81.5 × 20.3'],
 ['Tio Patinho Boxing Supreme NYC','quadro-tio-patinho-boxing-supreme-nyc-grafite','100 × 100'],
 ['Crown State of Liberty','escultura-crown-state-of-liberty-grafite','35'],
 ['Tio Patinhas Relax Money','escultura-tio-patinhas-relax-money-grafite','35'],
 ['Senna','escultura-senna-grafite','45'],
 ['Monopoly Man','escultura-monopoly-man','35'],
 ['JokerBat','escultura-jokerbat-grafite','35'],
 ['Joker','quadro-joker-grafite','70 × 100'],
 ['Vendetta V de Vingança','quadro-vendetta-v-de-vinganca-grafite','60 × 90'],
 ['The Notorious Big Mc','quadro-the-notorious-big-mc-grafite','80 × 100'],
 ['Godfather Jordan','quadro-godfather-jordan-grafite','60 × 100']
].map(([name,slug,size],id)=>({name,id,slug,size,kind:id<3?3:id===3||id>8?1:2}))
export const order=[9,4,0,11,6,10,1,5,12,8,2,3,7]
export const slides=[3,10,11,9,12]
export const langs=['pt','en','es']
export function dictionary(lang){
 const t=(...a)=>a[langs.indexOf(lang)]
 return {
 title:t('Artista visual','Visual artist','Artista visual'),
 location:'São Paulo + Miami',
 stop:t('Pausar fundo','Pause background','Pausar fondo'),play:t('Animar fundo','Animate background','Animar fondo'),
 miami:t('Durante a Miami Art Week, Russ apresentou quadros e esculturas no Flow Wynwood. Em Miami, suas obras também chegaram à Gallery Art.','During Miami Art Week, Russ showed paintings and sculptures at Flow Wynwood. His work has also been featured at Gallery Art in the Miami area.','Durante la Miami Art Week, Russ presentó cuadros y esculturas en Flow Wynwood. Su obra también llegó a Gallery Art en la zona de Miami.'),
 photos:t(['Russ entre suas obras','Pintura ao vivo','Nas ruas de Wynwood','Obras vendidas em Miami'],['Russ among his works','Live painting','On the streets of Wynwood','Works sold in Miami'],['Russ entre sus obras','Pintura en vivo','En las calles de Wynwood','Obras vendidas en Miami']),
 nav:t(['Obras','O artista','Encomendas','Loja'],['Works','Artist','Commissions','Shop'],['Obras','El artista','Encargos','Tienda']),
 contact:t('Contato','Contact','Contacto'),
 see:t('Explorar obras','Explore works','Explorar obras'),
 prev:t('Obra anterior','Previous work','Obra anterior'),next:t('Próxima obra','Next work','Siguiente obra'),
 collection:t('Obras selecionadas','Selected works','Obras seleccionadas'),
 filters:t(['Todas','Quadros','Esculturas','Shapes'],['All','Paintings','Sculptures','Skate decks'],['Todas','Cuadros','Esculturas','Tablas']),
 kinds:t(['','Quadro','Escultura','Shape','Mural','Outro projeto'],['','Painting','Sculpture','Skate deck','Mural','Other project'],['','Cuadro','Escultura','Tabla de skate','Mural','Otro proyecto']),
 techniques:t(['','Técnica mista sobre papel, com moldura e vidro','Impressão 3D com pintura à mão','Três lâminas de marfim'],['','Mixed media on paper, framed under glass','Hand-painted 3D print','Three layers of marfim wood'],['','Técnica mixta sobre papel, con marco y vidrio','Impresión 3D pintada a mano','Tres láminas de madera de marfim']),
 dimensions:t('Dimensões','Dimensions','Dimensiones'),height:t('Altura','Height','Altura'),
 technique:t('Técnica','Medium','Técnica'),signed:t('Obra assinada e numerada','Signed and numbered','Obra firmada y numerada'),
 shop:t('Simular consulta na loja','Simulate shop inquiry','Simular consulta en tienda'),ask:t('Simular contato','Simulate contact','Simular contacto'),
 zoom:t('Ampliar','Zoom in','Ampliar'),out:t('Reduzir','Zoom out','Reducir'),close:t('Fechar','Close','Cerrar'),
 bio:t(['Russ nasceu em São Paulo e pinta desde 1997. Formado pela Escola Panamericana de Arte e Design, traz para o ateliê as cores e os gestos do grafite.','Um rosto de cinema, um piloto, um personagem dos quadrinhos. Nas mãos de Russ, essas figuras atravessam o papel, ganham volume em esculturas pintadas à mão e ocupam até a curva de um skate.'],['Born in São Paulo, Russ has been painting since 1997. A graduate of the Escola Panamericana de Arte e Design, he brings the colours and gestures of graffiti into his studio.','A face from the movies, a racing driver, a comic book character. In his work, these figures move from paper to hand-painted sculpture and onto the curves of a skateboard deck.'],['Russ nació en São Paulo y pinta desde 1997. Se formó en la Escola Panamericana de Arte e Design y lleva a su taller el color y los gestos del grafiti.','Un rostro del cine, un piloto, un personaje de cómic. En la obra de Russ, estas figuras pasan del papel a la escultura pintada a mano y a las curvas de una tabla de skate.']),
 commission:t('Uma obra para você','A piece of your own','Una obra para ti'),
 intro:t('Conte sua ideia ao Russ. Para pedidos fora do Brasil, consulte prazos, envio e valores diretamente com o artista.','Tell Russ what you have in mind. For orders outside Brazil, ask the artist about timing, shipping and pricing.','Cuéntale tu idea a Russ. Para pedidos fuera de Brasil, consulta con el artista los plazos, el envío y los precios.'),
 start:t('Pedir orçamento','Request a quote','Solicitar presupuesto'),
 name:t('Seu nome','Your name','Tu nombre'),country:t('Cidade e país','City and country','Ciudad y país'),
 project:t('Tipo de projeto','Project type','Tipo de proyecto'),details:t('Ideia, medidas ou referências','Idea, size or references','Idea, medidas o referencias'),
 preview:t('Preparar mensagem','Preview message','Preparar mensaje'),edit:t('Editar','Edit','Editar'),
 wa:t('Concluir simulação','Finish simulation','Finalizar simulación'), completed:t('Simulação concluída. Nenhuma mensagem foi enviada.','Simulation complete. No message was sent.','Simulación completada. No se envió ningún mensaje.'),
 message:t('Olá, Russ! Meu nome é','Hi Russ! My name is','¡Hola, Russ! Me llamo'),
 inquiry:t('Gostaria de saber sobre disponibilidade, valor e envio desta obra','Could you share availability, price and shipping details for this work','Quisiera consultar la disponibilidad, el precio y el envío de esta obra'),
 hint:t('Você confere a mensagem antes de enviar.','You can review the message before sending.','Podrás revisar el mensaje antes de enviarlo.'),
 missing:t('Preencha este campo.','Please complete this field.','Completa este campo.'),
 back:t('Voltar ao topo','Back to top','Volver arriba'),grid:t('Galeria','Gallery','Galería'),list:t('Lista','List','Lista'),
 swipe:t('Arraste para explorar','Drag to explore','Desliza para explorar'),
 copy:t('Copiar link','Copy link','Copiar enlace'),copied:t('Link copiado','Link copied','Enlace copiado')
 }
}
