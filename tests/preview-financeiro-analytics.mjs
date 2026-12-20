// Loopback-only preview. API requests never reach Azure or bank endpoints.
import http from 'node:http';
import net from 'node:net';
const host='127.0.0.1',port=3280,targetPort=3279;
const nomes=['Aurora Tecnologia Ltda.','Horizonte Comércio e Representações Ltda.','Vértice Soluções Digitais Ltda.','Grupo Alameda Representações Ltda.','Origem Consultoria Ltda.','Norte Integrações Ltda.','Ateliê das Marcas e Produtos Ltda.'];
function dados(empresa){
 const multiplicador=empresa==='drsoft'?0.7:1;
 const planos=nomes.map((nome,i)=>({id:'p'+i,empresaId:empresa,clienteNome:nome,documento:'000000000000'+i,email:'exemplo@example.invalid',centavos:100000,ativo:false,inicio:'2026-01',fim:'2026-12',diaVencimento:8,diaEnvio:1,mesEnvio:1,mesVencimento:2,clienteId:'cliente-'+i,criadoEm:'2026-01-01T12:00:00Z',descricao:'Serviços demonstrativos',periodicidade:'mensal'}));
 const cobrancas=Array.from({length:84},(_,i)=>{
  const mes=String(i%12+1).padStart(2,'0'),ano=i%5===0?'2025':'2026',centavos=Math.round((100000+(i%7)*66701)*multiplicador);
  const estado=i%9,valor=estado===7?centavos/2:centavos,nota=estado===8?'':String(1000+i);
  const data=`${ano}-${mes}-18`,pago=estado<6||estado===7;
  return {id:'c'+i,planoId:'p'+i%7,competencia:`${ano}-${mes}`,clienteNome:nomes[i%7],email:'exemplo@example.invalid',descricao:'Serviços de suporte e licenciamento — exemplo',centavos,vencimento:estado===6?'2027-01-08':data,envioPrevisto:`${ano}-${mes}-01`,nota,boleto:'',eventos:pago?[{id:'pg'+i,tipo:'pagamento',data,registradoEm:data+'T12:00:00Z',recebidoCentavos:valor,centavos:valor,fonte:'banco'}]:[],persistida:true};
 });
 for(let i=0;i<4;i++)cobrancas.push({id:'previsto'+i,planoId:'p'+i,clienteNome:nomes[i],email:'exemplo@example.invalid',competencia:'2027-01',descricao:'Mensalidade de exemplo',centavos:Math.round((250000+i*40000)*multiplicador),vencimento:'2027-01-08',envioPrevisto:'2027-01-01',nota:'',boleto:'',eventos:[],persistida:false});
 const emails=cobrancas.map(c=>({id:'e'+c.id,empresaId:empresa,cliente:c.clienteNome,competencia:c.competencia,centavos:c.centavos,vencimento:c.vencimento,contato:'Contato de exemplo',para:c.email,cc:'',assunto:'Cobrança demonstrativa',descricao:c.descricao,formaPagamento:'deposito',status:c.id.startsWith('previsto')?'rascunho':'aceito',fluxo:{cobrancaId:c.id,nota:c.nota},tentativas:c.id.startsWith('previsto')?[]:[{status:'aceito',data:'2026-12-01T12:00:00Z'}],anexos:[],atualizadoEm:'2026-12-20T12:00:00Z'}));
 const notas=cobrancas.filter(c=>c.nota).map(c=>({numero:c.nota,cliente:c.clienteNome,documento:planos.find(p=>p.id===c.planoId).documento,centavos:c.centavos,emissao:c.envioPrevisto,situacao:'N',xml:false,pdf:false,emissor:empresa==='sysney'?'nacional':'municipal'}));
 const banco=Array.from({length:36},(_,i)=>({id:'b'+i,cliente:nomes[i%7],documento:planos[i%7].documento,numero:'9000'+i,nossoNumero:'9000'+i,emissao:'2024-05-01',vencimento:'2024-05-10',valor:2500,situacao:i%3===0?'CANCELADO':'RECEBIDO',dataSituacao:i%4?'2024-05-12':'',valorRecebido:i%4?2500:undefined,consultadoEm:'2026-12-20T12:00:00Z',pdf:false}));
 return {cobrancas,emails,planos,notas,banco,clientes:planos.map(p=>({id:p.id,empresaId:empresa,nome:p.clienteNome,documento:p.documento,email:p.email}))};
}
const states={sysney:dados('sysney'),drsoft:dados('drsoft')};
let modo='normal';
function respond(res,status,body){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Sysney-QA':'synthetic-no-external-calls'});res.end(JSON.stringify(body));}
http.createServer(async(req,res)=>{
 const url=new URL(req.url,`http://${host}:${port}`);
 if(url.pathname==='/admin'&&url.searchParams.has('qa'))modo=url.searchParams.get('qa');
 if(url.pathname.startsWith('/api/')){
  if(req.method!=='GET')return respond(res,403,{erro:'Prévia somente leitura: operações bloqueadas. Nenhuma emissão ou envio executado.'});
  if(modo==='erro')return respond(res,503,{erro:'Falha fictícia de consulta. Use Atualizar para tentar novamente.'});
  const empresa=url.searchParams.get('empresa')||'drsoft',d=states[empresa];if(!d)return respond(res,400,{erro:'Empresa de exemplo inválida'});
  if(modo==='lento')await new Promise(r=>setTimeout(r,800));
  const vazio=modo==='vazio';
  if(url.pathname.endsWith('/cobrancas')&&url.searchParams.has('regularizacao'))return respond(res,200,{registros:[],lotes:[]});
  if(url.pathname.endsWith('/cobrancas')&&url.searchParams.has('recebimentos-pix'))return respond(res,200,{recebimentos:[]});
  if(url.pathname.endsWith('/cobrancas'))return respond(res,200,{cobrancas:vazio?[]:d.cobrancas,planos:d.planos});
  if(url.pathname.endsWith('/clientes'))return respond(res,200,{clientes:d.clientes});
  if(url.pathname.endsWith('/emails'))return respond(res,200,{emails:vazio?[]:d.emails,remetente:'financeiro@example.invalid'});
  if(url.pathname.endsWith('/nfse'))return respond(res,200,{notas:vazio?[]:d.notas,apuracoes:[],regime:{regime:empresa==='sysney'?'simples':'presumido',vigencia:'2026-01-01'},producao:false});
  if(url.pathname.endsWith('/historico-inter'))return respond(res,200,url.searchParams.has('sync')?{ativa:false,estado:'concluida',ultimaTentativa:'2026-12-20T12:00:00Z',ultimoSucesso:'2026-12-20T12:00:00Z'}:{cobrancas:vazio?[]:d.banco,cobertura:[]});
  if(url.pathname.endsWith('/ordens-servico'))return respond(res,200,{ordens:[],regras:[],lotes:[]});
  if(url.pathname.endsWith('/regularizacao-fiscal'))return respond(res,200,{registros:[],lotes:[],configuracao:{emissor:empresa==='sysney'?'nacional':'municipal',regime:empresa==='sysney'?'simples':'presumido',dataFiscal:'2026-12-20',perfil:null,fiscal:null,endereco:null,disponivel:false,producaoHabilitada:false,limite:2}});
  if(url.pathname.endsWith('/atp-fiscal'))return respond(res,200,{solicitacoes:[],nextCursor:null});
  if(url.pathname.endsWith('/status'))return respond(res,200,{ok:true,ambiente:'previa'});
  return respond(res,200,{});
 }
 const upstream=http.request({host,port:targetPort,path:req.url,method:req.method,headers:{...req.headers,host:`${host}:${targetPort}`}},r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res);});upstream.on('error',()=>{res.writeHead(502);res.end('Next.js iniciando.');});req.pipe(upstream);
}).on('upgrade',(req,socket,head)=>{const up=net.connect(targetPort,host,()=>{up.write(`${req.method} ${req.url} HTTP/${req.httpVersion}\r\n`+Object.entries({...req.headers,host:`${host}:${targetPort}`}).map(([k,v])=>`${k}: ${v}`).join('\r\n')+'\r\n\r\n');up.write(head);socket.pipe(up).pipe(socket);});up.on('error',()=>socket.destroy());socket.on('error',()=>up.destroy());}).listen(port,host,()=>console.log(`Prévia segura: http://${host}:${port}/admin — APIs sintéticas, POST bloqueado.`));
