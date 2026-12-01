// Prévia do /admin real com APIs exclusivamente sintéticas. Nenhuma rota /api é encaminhada.
import http from 'node:http';
import net from 'node:net';
import {appendFile,mkdir} from 'node:fs/promises';
import {build} from 'esbuild';
if(process.env.NODE_ENV==='production')throw Error('Prévia disponível somente localmente.');
const result=await build({entryPoints:['lib/emails-cobranca.ts'],bundle:true,write:false,platform:'node',format:'esm'});
const {novoEmail,htmlEmail}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const host='127.0.0.1',port=3260,targetPort=3259,states={};
const out=new URL('../output/fila-guiada-20261201/',import.meta.url);await mkdir(out,{recursive:true});
for(const empresa of ['sysney','drsoft']){
 const clientes=['Aurora Tecnologia Ltda.','Estúdio Horizonte Comercial Ltda.','Vértice Comércio e Serviços Ltda.','Grupo Alameda Representações Ltda.','Origem Consultoria Ltda.','Norte Integrações Ltda.'];
 const emails=clientes.map((cliente,i)=>{
  const e={...novoEmail(empresa,cliente),id:`previa-${i}`,contato:'Marina',para:'financeiro@example.invalid',cc:'contato@example.invalid',competencia:'2026-11',centavos:[764907,331497,481958,324258,110081,290000][i],vencimento:'2027-01-08',po:'076458',descricao:'Suporte técnico e locação do sistema — mensalidade de novembro/2026',atualizadoEm:'2026-12-01T12:00:00Z',fluxo:{cobrancaId:`c-${i}`,nota:i===0?'':'104'+i,boleto:i===0?'':'90000'+i,notaEmissor:empresa==='sysney'?'nacional':'municipal'}};
  if(i>0)e.anexos=['nota','boleto'].map(tipo=>({tipo,nome:`${tipo}-exemplo-${i}.pdf`,blob:'fixture',tamanho:1024}));
  if(i>1)e.fluxo.documentos={hash:'fixture',por:'Revisão de exemplo',em:'2026-12-01T12:00:00Z'};
  if(i===3){e.status='revisado';e.aprovacaoEnvio={hash:'fixture',por:'Revisão de exemplo',em:'2026-12-01T12:00:00Z',remetente:'financeiro@example.invalid'};}
  if(i===4){e.status='aceito';e.tentativas=[{id:'t1',data:'2026-12-01T12:00:00Z',destino:e.para,assunto:e.assunto,status:'aceito',html:htmlEmail(e),messageId:'EXEMPLO-PROVEDOR'}];}
  if(i===5)e.status='incerto';
  return e;
 });
 states[empresa]={emails,cobrancas:emails.map((e,i)=>({id:e.fluxo.cobrancaId,planoId:'p-'+i,competencia:e.competencia,clienteNome:e.cliente,email:e.para,descricao:e.descricao,centavos:e.centavos,envioPrevisto:'2026-12-01',vencimento:e.vencimento,nota:e.fluxo.nota,boleto:e.fluxo.boleto,demonstrativo:true,eventos:[],persistida:true})),clientes:clientes.map((nome,i)=>({id:'cliente-'+i,empresaId:empresa,nome,email:'financeiro@example.invalid',documento:'00000000000000'}))};
}
function respond(res,code,obj){res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store','X-Sysney-QA':'synthetic-no-external-calls'});res.end(JSON.stringify(obj));}
let falhar=false;
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,`http://${host}:${port}`);
 if(url.pathname==='/admin'&&url.searchParams.has('qa'))falhar=url.searchParams.get('qa')==='erro';
 if(url.pathname.startsWith('/api/')){
  if(falhar)return respond(res,503,{erro:'Erro fictício de consulta para revisar a mensagem e a recuperação. Nenhum dado foi alterado.'});
  await appendFile(new URL('preview-http.ndjson',out),JSON.stringify({em:new Date().toISOString(),method:req.method,path:url.pathname,synthetic:true})+'\n');
  const empresa=url.searchParams.get('empresa')||'drsoft',state=states[empresa];if(!state)return respond(res,400,{erro:'Empresa de exemplo inválida.'});
  if(req.method==='GET'){
   if(url.pathname==='/api/admin/clientes')return respond(res,200,{clientes:state.clientes});
   if(url.pathname==='/api/admin/cobrancas')return respond(res,200,{cobrancas:state.cobrancas,planos:[]});
   if(url.pathname==='/api/admin/historico-inter')return respond(res,200,{cobrancas:[],cobertura:[]});
   if(url.pathname==='/api/admin/emails'){
    if(url.searchParams.has('anexo')){res.writeHead(200,{'Content-Type':'text/plain; charset=utf-8'});res.end('Documento fictício para revisão visual. Nenhuma nota fiscal foi emitida.');return;}
    return respond(res,200,{emails:state.emails,remetente:'financeiro@example.invalid',auditoria:'auditoria@example.invalid'});
   }
   if(url.pathname==='/api/admin/documentos')return respond(res,200,{boletoDisponivel:false,motivoNfse:'Ambiente de prévia com dados fictícios.',motivoBoleto:'Emissões bloqueadas na prévia. Nenhum acesso ao banco.'});
   if(url.pathname==='/api/admin/nfse')return respond(res,200,{notas:[],apuracoes:[],local:false,remoto:false,producao:false,trabalho:null,disponivel:false,transmissaoDisponivel:false,regime:url.searchParams.has('emissor')?'simples':{regime:empresa==='sysney'?'simples':'presumido',vigencia:'2026-11-01'}});
   if(url.pathname==='/api/admin/status')return respond(res,200,{ok:true});
  }
  if(req.method==='POST'&&url.pathname==='/api/admin/emails'){
   let raw='';for await(const chunk of req)raw+=chunk;const b=JSON.parse(raw);let e=state.emails.find(e=>e.id===(b.id||b.email?.id));
   if(!e)return respond(res,404,{erro:'Cobrança fictícia não encontrada.'});
   if(b.acao==='salvar'){Object.assign(e,b.email,{status:'rascunho',aprovacaoEnvio:undefined});if(e.fluxo)e.fluxo.documentos=undefined;}
   else if(b.acao==='conferir-documentos')e.fluxo.documentos={hash:'fixture',por:'Revisão fictícia',em:new Date().toISOString()};
   else if(b.acao==='revisar'){e.status='revisado';e.aprovacaoEnvio={hash:'fixture',por:'Revisão fictícia',em:new Date().toISOString(),remetente:'financeiro@example.invalid'};}
   else return respond(res,403,{erro:'Emissão e envio bloqueados nesta prévia. Nenhuma chamada externa foi executada.'});
   e.atualizadoEm=new Date().toISOString();return respond(res,200,{email:e,mensagem:'Etapa registrada somente na prévia local. Nenhum documento ou e-mail real foi emitido.'});
  }
  return respond(res,403,{erro:'Operação indisponível na prévia fictícia. Não há encaminhamento para serviços externos.'});
 }
 const upstream=http.request({host,port:targetPort,path:req.url,method:req.method,headers:{...req.headers,host:`${host}:${targetPort}`}},r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res);});upstream.on('error',()=>{res.writeHead(502);res.end('Prévia Next.js iniciando.');});req.pipe(upstream);
});
server.on('upgrade',(req,socket,head)=>{const upstream=net.connect(targetPort,host,()=>{upstream.write(`${req.method} ${req.url} HTTP/${req.httpVersion}\r\n`+Object.entries({...req.headers,host:`${host}:${targetPort}`}).map(([k,v])=>`${k}: ${v}`).join('\r\n')+'\r\n\r\n');if(head.length)upstream.write(head);socket.pipe(upstream).pipe(socket);});upstream.on('error',()=>socket.destroy());socket.on('error',()=>upstream.destroy());});
server.listen(port,host,()=>console.log(`Prévia segura em http://${host}:${port}/admin — dados fictícios e APIs externas bloqueadas.`));
