// Prévia local: nenhuma API financeira é encaminhada para Azure ou emissores.
import http from 'node:http';
import net from 'node:net';
import {appendFile,mkdir} from 'node:fs/promises';
import {PDFDocument,StandardFonts,rgb} from 'pdf-lib';
import {fixture,req as fixtureRequest} from './helpers/regularizacao-emissao-fixture.mjs';
import {createHash} from 'node:crypto';
import {prepararPixRecebidos,dadosRecebimentosPix,pendenciasRecebimentosPix} from '../admin-api/generated/recebimentos-pix.mjs';
import {prepararRecorrentes,continuarRecorrencia,modeloRecorrente} from '../admin-api/generated/preparacao-recorrente.mjs';

if(process.env.NODE_ENV==='production')throw Error('A prévia sintética não pode executar em produção.');
const host='127.0.0.1',port=Number(process.env.REGULARIZACAO_PREVIEW_PORT||3250),targetPort=Number(process.env.REGULARIZACAO_NEXT_PORT||3249);
async function pdfSintetico(nota='DEMONSTRACAO'){
  const doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica);
  for(let n=1;n<=2;n++){
    const page=doc.addPage([595,842]);
    page.drawRectangle({x:0,y:745,width:595,height:97,color:rgb(.04,.25,.34)});
    page.drawText('SYSNEY - DOCUMENTO FICTICIO',{x:38,y:794,size:20,font,color:rgb(1,1,1)});
    page.drawText(`Nota ${nota} - pagina ${n} de 2`,{x:38,y:765,size:12,font,color:rgb(1,1,1)});
    ['PREVIA LOCAL - SEM VALOR FISCAL',n===1?'Dados do tomador e do pagamento':'Detalhamento dos servicos e observacoes','Cliente Exemplo de Tecnologia Ltda.','Documento criado apenas para testar o leitor.','Nenhuma emissao ou envio real foi realizado.'].forEach((line,i)=>page.drawText(line,{x:38,y:700-i*38,size:i===0?13:12,font,color:rgb(.08,.23,.3)}));
  }
  return Buffer.from(await doc.save());
}
const responderArquivo=async(res,tipo,nota)=>{const bytes=tipo==='xml'?Buffer.from(`<?xml version="1.0" encoding="UTF-8"?><NFSe><documentoFicticio>true</documentoFicticio><numero>${nota||'DEMONSTRACAO'}</numero><tomador>Cliente Exemplo de Tecnologia Ltda.</tomador><observacoes>Arquivo sintetico para testar zoom, leitura e download. Sem valor fiscal.</observacoes></NFSe>`):await pdfSintetico(nota);res.writeHead(200,{'Content-Type':tipo==='xml'?'application/xml':'application/pdf','Content-Disposition':`inline; filename="nota-ficticia.${tipo}"`,'Cache-Control':'no-store','X-Sysney-QA':'synthetic-no-fiscal-transmission'});res.end(bytes);};
function heartbeat(f){for(const key of ['servico|nacional-admin','servico|drserver']){const row=f.table('FiscalFila').rows.get(key);row.em=new Date().toISOString();}}
const states={sysney:fixture('sysney',{assincrono:true}),drsoft:fixture('drsoft')};
process.env.NFSE_NACIONAL_PRODUCAO_HABILITADA='true';
process.env.NFSE_SP_PRODUCAO_HABILITADA='true';process.env.NFSE_SP_VM_PRODUCAO_HABILITADA='true';
await mkdir(new URL('../output/regularizacao-lote-20261125/',import.meta.url),{recursive:true});
for(const [empresa,f] of Object.entries(states)){
  f.recebimentos.forEach((r,index)=>{Object.assign(r,{cliente:empresa==='sysney'?'Cliente Exemplo de Tecnologia Ltda.':'Cliente Exemplo de Serviços e Consultoria Ltda.',centavos:index?147384:2730575,recebimento:index?'2025-02-10':'2025-01-10',competencia:index?'2025-02':'2025-01'});f.row('regularizacao-'+empresa,r.id,r);});
  let l=await f.service.criar(empresa,f.body(),fixtureRequest);
  for(let n=0;n<12&&!l.itens.every(i=>i.status==='pronta');n++)l=await f.service.avancar(empresa,l.id,{modo:'validar',hash:l.hash},fixtureRequest);
  l=await f.service.aprovar(empresa,l.id,{hash:l.hash,confirmado:true},fixtureRequest);
  for(let n=0;n<12&&l.estado!=='concluido';n++)l=await f.service.avancar(empresa,l.id,{modo:'emitir',hash:l.hash},fixtureRequest);
  if(process.env.REGULARIZACAO_PREVIEW_ENVIADO==='true')for(const row of f.table().rows.values()){
    if(row.partitionKey!==`emails-${empresa}`)continue;
    const e=JSON.parse(row.json);e.fluxo.documentos={hash:'fixture-conferida',por:'QA sintético',em:new Date().toISOString()};
    e.status='aceito';e.tentativas=[{id:'fixture-envio',data:new Date().toISOString(),destino:e.para,assunto:e.assunto,html:'Prévia fictícia, sem envio externo.',status:'aceito',messageId:'fixture-sem-provedor'}];
    row.json=JSON.stringify(e);
  }
  for(let n=0;n<2;n++){
    const id=(n?'d':'c').repeat(64),r=f.source(id);
    Object.assign(r,{cliente:f.recebimentos[0].cliente,centavos:n?125000:96000,recebimento:n?'2025-04-10':'2025-03-10',competencia:n?'2025-04':'2025-03'});
    f.recebimentos.push(r);f.row('regularizacao-'+empresa,id,r);
  }
}
if(process.env.RECEBIMENTOS_PREVIEW==='true')for(const [empresa,f] of Object.entries(states)){
  const documento='11222333000181',modelo={documento,clienteId:documento,clienteNome:'Cliente Exemplo de Serviços Digitais e Tecnologia Ltda.',email:'financeiro@example.invalid',cc:'auditoria@example.invalid',contato:'Cliente Exemplo',descricao:'Suporte contratado ao sistema de gestão',inicio:'2026-10-01',ativo:true};
  f.row(`pix-recebimento-modelos-${empresa}`,documento,modelo,'AdminConfiguracoes');
  for(const data of ['2026-10-13','2026-11-16','2026-12-14']){const p={id:`EQA-RECEBIDO-${empresa}-${data}`,transacao:`TQA-${data}`,documento,cliente:modelo.clienteNome,centavos:151156,data,consultadoEm:new Date().toISOString()};f.row(`inter-pix-${empresa}`,createHash('sha256').update(p.id).digest('hex'),p);}
  for(const [i,data] of ['2026-12-10','2026-11-20'].entries()){const p={id:`EQA-SEM-MODELO-${empresa}-${i}`,transacao:`TQA-OUTRO-${i}`,documento:'99888777000166',cliente:'Transferência de exemplo a identificar',centavos:10000,data};f.row(`inter-pix-${empresa}`,createHash('sha256').update(p.id).digest('hex'),p);}
  await prepararPixRecebidos({table:f.table,empresa});
  for(const [n,fim] of [[1,''],[2,'2026-12']]){
    const id=String(n+4).repeat(64),p={id,clienteId:'cliente-recorrente',clienteNome:n===1?'Mensalidade contínua de exemplo':'Mensalidade encerrada de exemplo',documento:n===1?'22333444000192':'33444555000103',email:'cliente@example.invalid',descricao:'Mensalidade de exemplo',centavos:764907,inicio:'2026-11',fim,diaEnvio:1,mesEnvio:1,diaVencimento:8,mesVencimento:2,criadoEm:new Date().toISOString()};
    f.row(`cobrancas-${empresa}`,id,p,'AdminConfiguracoes');
    const cid=id+'_2026-11',eid=`${String(n).repeat(8)}-aaaa-4aaa-aaaa-${String(n).repeat(12)}`;
    f.row(`cobrancas-${empresa}`,cid,{id:cid,planoId:id,competencia:'2026-11',clienteNome:p.clienteNome,email:p.email,descricao:p.descricao,centavos:p.centavos,envioPrevisto:'2026-12-01',vencimento:'2027-01-08',nota:'QA-101',boleto:'QA-B101',persistida:true,eventos:[]});
    f.row(`emails-${empresa}`,eid,{id:eid,empresa,cliente:p.clienteNome,para:p.email,cc:'',contato:'Exemplo',po:'PO-QA',descricao:p.descricao,competencia:'2026-11',vencimento:'2027-01-08',centavos:p.centavos,formaPagamento:'boleto',status:'aceito',anexos:[],tentativas:[],fluxo:{cobrancaId:cid,nota:'QA-101',boleto:'QA-B101'},atualizadoEm:new Date().toISOString()});
  }
}
const vals=(f,part,name='AdminDocumentos')=>[...f.table(name).rows.values()].filter(r=>r.partitionKey===part).map(r=>JSON.parse(r.json));
const respond=(res,code,obj)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store','X-Sysney-QA':'synthetic-no-fiscal-transmission'});res.end(JSON.stringify(obj));};
const server=http.createServer(async(request,response)=>{
  const url=new URL(request.url,'http://'+host+':'+port);
  if(url.pathname.startsWith('/api/')){
    await appendFile(new URL('../output/regularizacao-lote-20261125/preview-http.ndjson',import.meta.url),JSON.stringify({time:new Date().toISOString(),method:request.method,path:url.pathname,fixture:true})+'\n');
    const empresa=url.searchParams.get('empresa')||'drsoft',f=states[empresa];if(!f)return respond(response,400,{erro:'Empresa inválida.'});
    try{
      if(url.pathname==='/api/admin/regularizacao-fiscal'){
        heartbeat(f);
        if(request.method==='GET'){
          if(['pdf','xml'].includes(url.searchParams.get('arquivo')))return responderArquivo(response,url.searchParams.get('arquivo'),'LOTE');
          if(url.searchParams.has('lote'))return respond(response,200,{lote:(await f.service.lote(empresa,url.searchParams.get('lote'))).l});
          const m=await f.service.configuracao(empresa,url.searchParams.get('documento')||undefined);
          return respond(response,200,{lotes:await f.service.listar(empresa),configuracao:{...m,disponivel:true,producaoHabilitada:true,perfil:f.config.perfil||null,fiscal:f.config.fiscal||null,endereco:f.config.endereco||f.config.fiscal?.endereco}});
        }
        let text='';for await(const chunk of request){text+=chunk;if(text.length>20000)return respond(response,413,{erro:'Muito grande.'});}
        const b=JSON.parse(text),l=b.acao==='preparar'?await f.service.criar(empresa,b,fixtureRequest):b.acao==='aprovar'?await f.service.aprovar(empresa,b.loteId,b,fixtureRequest):b.acao==='avancar'?await f.service.avancar(empresa,b.loteId,b,fixtureRequest):b.acao==='organizar-historico'?await f.service.organizarHistorico(empresa,b.loteId,b,fixtureRequest):null;
        if(!l)return respond(response,400,{erro:'Ação inválida.'});return respond(response,200,{lote:l,emailEnviado:false,novaCobrancaCriada:false});
      }
      if(url.pathname==='/api/admin/cobrancas'&&url.searchParams.has('regularizacao')){
        const registros=f.recebimentos.map(r=>JSON.parse(f.table().rows.get(`regularizacao-${empresa}|${r.id}`).json));return respond(response,200,{registros,lotes:[]});
      }
      if(request.method==='GET'&&url.pathname==='/api/admin/clientes')return respond(response,200,{clientes:[]});
      if(url.pathname==='/api/admin/cobrancas'&&url.searchParams.has('recebimentos-pix')){const d=await dadosRecebimentosPix(f.table,empresa);return respond(response,200,{recebimentos:pendenciasRecebimentosPix(empresa,d),modelos:d.modelos});}
      if(request.method==='POST'&&url.pathname==='/api/admin/cobrancas'){
        let text='';for await(const chunk of request)text+=chunk;const b=JSON.parse(text);
        if(b.acao==='preparar-pix-recebidos')return respond(response,200,await prepararPixRecebidos({table:f.table,empresa}));
        if(b.acao==='preparar-recorrentes')return respond(response,200,await prepararRecorrentes({table:f.table,empresa}));
        if(['continuar-recorrencia','ativar-preparacao-recorrente'].includes(b.acao)){
          const p=JSON.parse((await f.table('AdminConfiguracoes').getEntity(`cobrancas-${empresa}`,b.planoId)).json),e=JSON.parse((await f.table().getEntity(`emails-${empresa}`,b.emailId)).json);
          const novo=b.acao==='continuar-recorrencia'?continuarRecorrencia(p,b.inicio,e):{...p,modeloEmail:modeloRecorrente(p,e),preparacaoAutomatica:true};f.row(`cobrancas-${empresa}`,novo.id,novo,'AdminConfiguracoes');return respond(response,200,{plano:novo});
        }
        return respond(response,400,{erro:'Ação não prevista na demonstração.'});
      }
      if(request.method==='GET'&&url.pathname==='/api/admin/cobrancas')return respond(response,200,{cobrancas:vals(f,'cobrancas-'+empresa),planos:vals(f,'cobrancas-'+empresa,'AdminConfiguracoes')});
      if(request.method==='GET'&&url.pathname==='/api/admin/historico-inter')return respond(response,200,{cobrancas:[],cobertura:[]});
      if(url.pathname==='/api/admin/emails'){
        if(request.method==='GET'){
          if(process.env.REGULARIZACAO_PREVIEW_EMAIL_ERRO==='true')return respond(response,503,{erro:'Consulta de envios indisponível nesta simulação.'});
          if(url.searchParams.has('anexo')){const e=vals(f,'emails-'+empresa).find(e=>e.id===url.searchParams.get('id'));if(!e)return respond(response,404,{erro:'Anexo sintetico nao encontrado.'});return responderArquivo(response,url.searchParams.get('anexo')==='xml'?'xml':'pdf',e.fluxo?.nota);}
          return respond(response,200,{emails:vals(f,'emails-'+empresa),remetente:'financeiro@example.invalid',auditoria:'auditoria@example.invalid'});
        }
        let text='';for await(const chunk of request)text+=chunk;const b=JSON.parse(text),e=vals(f,'emails-'+empresa).find(e=>e.id===b.id||e.id===b.email?.id);if(!e)return respond(response,404,{erro:'Fixture não encontrada.'});
        if(b.acao==='salvar'){Object.assign(e,{para:b.email.para,cc:b.email.cc,assunto:b.email.assunto,atualizadoEm:new Date().toISOString()});}
        else if(b.acao==='conferir-documentos'){e.fluxo.documentos={hash:'fixture',por:'QA sintético',em:new Date().toISOString()};e.atualizadoEm=new Date().toISOString();}
        else if(b.acao==='revisar'){e.status='revisado';e.aprovacaoEnvio={hash:'fixture',por:'QA sintético',em:new Date().toISOString(),remetente:'financeiro@example.invalid'};e.atualizadoEm=new Date().toISOString();}
        else if(b.acao==='enviar'){if(e.status!=='revisado')return respond(response,400,{erro:'Aprove a mensagem ficticia primeiro.'});e.status='aceito';e.tentativas.push({id:crypto.randomUUID(),data:new Date().toISOString(),destino:e.para,assunto:e.assunto,html:'Fixture sem envio externo',status:'aceito',messageId:'fixture-sem-provedor'});e.atualizadoEm=new Date().toISOString();}
        else return respond(response,400,{erro:'Envio real bloqueado na prévia sintética.'});f.row('emails-'+empresa,e.id,e);return respond(response,200,{email:e,mensagem:'Fixture local atualizada. Nenhuma chamada externa.'});
      }
      if(request.method==='GET'&&url.pathname==='/api/admin/nfse')return respond(response,200,{notas:[],apuracoes:[],regime:empresa==='sysney'?'simples':'presumido',disponivel:false,producao:false,perfil:url.searchParams.get('emissor')==='nacional'?{perfil:states.sysney.config.perfil}:{fiscal:states.drsoft.config.fiscal}});
      if(request.method==='GET'&&url.pathname==='/api/admin/documentos')return respond(response,200,{boletoDisponivel:false,motivoNfse:'Emissão real desativada nesta prévia fictícia.',motivoBoleto:'Nenhum boleto real é gerado pela demonstração.'});
      return respond(response,501,{erro:'Rota não prevista na fixture. Nenhuma chamada externa executada.'});
    }catch(e){return respond(response,e.statusCode||400,{erro:e.message});}
  }
  const upstream=http.request({host,port:targetPort,method:request.method,path:request.url,headers:{...request.headers,host:`${host}:${targetPort}`}},res=>{response.writeHead(res.statusCode,res.headers);res.pipe(response);});
  upstream.on('error',()=>{response.writeHead(502);response.end('A prévia Next.js ainda está iniciando.');});request.pipe(upstream);
});
server.on('upgrade',(req,socket,head)=>{
  const upstream=net.connect(targetPort,host,()=>{upstream.write(`${req.method} ${req.url} HTTP/${req.httpVersion}\r\n`+Object.entries({...req.headers,host:`${host}:${targetPort}`}).map(([k,v])=>`${k}: ${v}`).join('\r\n')+'\r\n\r\n');if(head.length)upstream.write(head);socket.pipe(upstream).pipe(socket);});upstream.on('error',()=>socket.destroy());socket.on('error',()=>upstream.destroy());
});
server.listen(port,host,()=>console.log(`Prévia sintética em http://${host}:${port}/admin — emissores externos desconectados.`));
