import {createHash} from "node:crypto";
import type {TableClient} from "@azure/data-tables";
import {dataValida,hojeBrasil,pago,type Empresa,type Plano,type Cobranca,type PixRecebido} from "./cobrancas";
import {novoEmail,validarPixRecebidoEmail,type EmailCobranca} from "./emails-cobranca";

export type CreditoPix={id:string;transacao:string;documento:string;cliente:string;centavos:number;data:string;horario?:string};
export type ModeloPixRecebido={documento:string;clienteId:string;clienteNome:string;email:string;cc:string;contato:string;descricao:string;inicio:string;ativo:boolean};
type Tabelas=(nome?:string)=>TableClient;
const hash=(s:string)=>createHash("sha256").update(s).digest("hex");
const part=(empresa:Empresa)=>{if(!["sysney","drsoft"].includes(empresa))throw Error("Empresa inválida.");return `pix-conciliacao-${empresa}`;};
export function identidadesPixRecebido(empresa:Empresa,p:Pick<CreditoPix,"id"|"data">){
  part(empresa);const h=hash(`pix-recebido-v1:${empresa}:${p.id}`);
  return {planoId:h,cobrancaId:`${h}_${p.data.slice(0,7)}`,emailId:`${h.slice(0,8)}-${h.slice(8,12)}-4${h.slice(13,16)}-a${h.slice(17,20)}-${h.slice(20,32)}`};
}
async function opcional(table:TableClient,p:string,k:string){try{return await table.getEntity<{json:string;emailId?:string}>(p,k);}catch(e){if((e as {statusCode?:number}).statusCode!==404)throw e;return null;}}
async function lista<T>(table:TableClient,partitionKey:string){const r:T[]=[];for await(const e of table.listEntities<{json:string}>({queryOptions:{filter:`PartitionKey eq '${partitionKey}'`}}))r.push(JSON.parse(e.json));return r;}
export async function dadosRecebimentosPix(table:Tabelas,empresa:Empresa){
  part(empresa);
  const [pix,modelos,cobrancas,planos,emails,controles,regularizacoes,notas]=await Promise.all([
    lista<CreditoPix>(table(),`inter-pix-${empresa}`),lista<ModeloPixRecebido>(table("AdminConfiguracoes"),`pix-recebimento-modelos-${empresa}`),
    lista<Cobranca>(table(),`cobrancas-${empresa}`),lista<Plano>(table("AdminConfiguracoes"),`cobrancas-${empresa}`),lista<EmailCobranca>(table(),`emails-${empresa}`),
    lista<{tipo:string;pixId?:string;cobrancaId?:string}>(table(),part(empresa)),lista<{endToEndId?:string;transacao?:string}>(table(),`regularizacao-${empresa}`),
    lista<{documento:string;centavos:number;situacao:string;emissao:string;numero:string}>(table(),`nfse-historico-${empresa}`),
  ]);
  return {pix,modelos,cobrancas,planos,emails,controles,regularizacoes,notas};
}
type Dados=Awaited<ReturnType<typeof dadosRecebimentosPix>>;
export function pendenciasRecebimentosPix(empresa:Empresa,d:Dados){
  return d.pix.filter(p=>dataValida(p.data)&&p.centavos>0).map(p=>{
    const c=d.cobrancas.find(c=>c.pixRecebido?.pixId===p.id),e=c?d.emails.find(e=>e.fluxo?.cobrancaId===c.id):undefined;
    const modelo=d.modelos.find(m=>m.ativo&&m.documento===p.documento&&m.inicio<=p.data);
    const reserva=d.controles.find(v=>v.tipo==="reserva"&&v.pixId===p.id),reservado=!!reserva;
    const retomavel=reserva?.cobrancaId===identidadesPixRecebido(empresa,p).cobrancaId;
    const legado=d.regularizacoes.some(v=>v.endToEndId===p.id||v.transacao===p.transacao);
    const outras=d.cobrancas.filter(c=>!c.regularizacao&&!c.pixRecebido&&pago(c)<c.centavos&&d.planos.find(x=>x.id===c.planoId)?.documento.replace(/\D/g,"")===p.documento&&c.competencia>=p.data.slice(0,7));
    const notas=d.notas.filter(n=>n.situacao==="N"&&n.documento?.replace(/\D/g,"")===p.documento&&n.centavos===p.centavos&&n.emissao?.slice(0,10)>=p.data&&n.emissao?.slice(0,10)<=hojeBrasil());
    const estado=c?(e?.status==="aceito"?"documentado":c.nota?"conferir-documentos":"emitir-nota"):reservado&&!retomavel?"vinculado":legado?"historico":!modelo?"sem-modelo":!retomavel&&(outras.length||notas.length)?"conferir-vinculo":"preparar";
    return {pix:p,modelo:!!modelo,estado,cobrancaId:c?.id,emailId:e?.id,nota:c?.nota||"",motivo:estado==="conferir-vinculo"?"Há cobrança ou nota compatível para conferir. Vincule o documento existente antes de criar outra cobrança.":estado==="sem-modelo"?"Confirme o cliente e configure um modelo de recebimento. O sistema não presume a origem comercial de qualquer PIX.":"",empresa};
  }).sort((a,b)=>b.pix.data.localeCompare(a.pix.data));
}

/** Prepara apenas registros já quitados. Não possui acesso a emissores, Inter ou envio de e-mail. */
export async function prepararPixRecebidos({table,empresa,agora=new Date().toISOString(),pixIds}:{table:Tabelas;empresa:Empresa;agora?:string;pixIds?:string[]}){
  const dados=await dadosRecebimentosPix(table,empresa),pendencias=pendenciasRecebimentosPix(empresa,dados);
  let preparados=0;const resultados:{pixId:string;estado:string;emailId?:string}[]=[];
  for(const row of pendencias){
    if(pixIds&&!pixIds.includes(row.pix.id))continue;
    if(!["preparar","emitir-nota","conferir-documentos","documentado"].includes(row.estado)){resultados.push({pixId:row.pix.id,estado:row.estado});continue;}
    const p=row.pix,m=dados.modelos.find(m=>m.ativo&&m.documento===p.documento&&m.inicio<=p.data);
    if(!m)continue;
    if(!p.id||!p.transacao||!dataValida(p.data)||!/^\d{11}(?:\d{3})?$/.test(p.documento)||!Number.isSafeInteger(p.centavos)||p.centavos<=0||p.centavos>10_000_000_000||!m.descricao?.trim()||!m.email?.trim())throw Error("Confira o crédito e o modelo do cliente antes de preparar a cobrança.");
    const ids=identidadesPixRecebido(empresa,p),pk=part(empresa),cpart=`cobrancas-${empresa}`,epart=`emails-${empresa}`;
    const [reserva,vinculo]=await Promise.all([opcional(table(),pk,`p-${hash(p.id)}`),opcional(table(),pk,`c-${hash(ids.cobrancaId)}`)]);
    if(reserva&&JSON.parse(reserva.json).cobrancaId!==ids.cobrancaId){resultados.push({pixId:p.id,estado:"vinculado"});continue;}
    if(vinculo){const v=JSON.parse(vinculo.json);if(v.pixId!==p.id||v.cobrancaId!==ids.cobrancaId||v.centavos!==p.centavos||v.documento!==p.documento||v.data!==p.data)throw Error("O vínculo financeiro deste PIX precisa de conferência. Nenhuma nova cobrança foi criada.");}
    const meta:PixRecebido={pixId:p.id,transacao:p.transacao,documento:p.documento,data:p.data,centavos:p.centavos,registradoEm:agora};
    if(!reserva||!vinculo){
      try{await table().submitTransaction([
        ...(reserva?[]:[["create",{partitionKey:pk,rowKey:`p-${hash(p.id)}`,json:JSON.stringify({tipo:"reserva",pixId:p.id,cobrancaId:ids.cobrancaId})}] as import("@azure/data-tables").TransactionAction]),
        ...(vinculo?[]:[["create",{partitionKey:pk,rowKey:`c-${hash(ids.cobrancaId)}`,json:JSON.stringify({tipo:"vinculo",cobrancaId:ids.cobrancaId,pixId:p.id,documento:p.documento,centavos:p.centavos,data:p.data,vencimento:p.data,em:agora,responsavel:"Sistema — recebimento antes da emissão",modo:"pix-recebido"})}] as import("@azure/data-tables").TransactionAction]),
      ]);}catch(e){if(![409,412].includes((e as {statusCode:number}).statusCode))throw e;continue;}
    }
    const criar=async(partitionKey:string,rowKey:string,obj:object,nome="AdminDocumentos")=>{
      try{await table(nome).createEntity({partitionKey,rowKey,json:JSON.stringify(obj)});}catch(e){if((e as {statusCode?:number}).statusCode!==409)throw e;}
    };
    const antiga=await opcional(table(),cpart,ids.cobrancaId),c: Cobranca=antiga?JSON.parse(antiga.json):{
      id:ids.cobrancaId,planoId:ids.planoId,competencia:p.data.slice(0,7),clienteNome:m.clienteNome,email:m.email,descricao:m.descricao,centavos:p.centavos,envioPrevisto:p.data,vencimento:p.data,nota:"",boleto:"",demonstrativo:false,persistida:true,pixRecebido:meta,
      eventos:[{id:`pix-${hash(p.id)}`,tipo:"pagamento",centavos:p.centavos,recebidoCentavos:p.centavos,data:p.data,registradoEm:agora,responsavel:"Sistema — Banco Inter",fonte:"banco",referencia:p.id,detalhe:"PIX identificado no extrato; pagamento anterior à emissão. Pendente apenas a documentação e o envio autorizado."}],
    };
    if(c.pixRecebido?.pixId!==p.id||c.pixRecebido.transacao!==p.transacao||c.centavos!==p.centavos||c.pixRecebido.documento!==p.documento||c.pixRecebido.data!==p.data||pago(c)!==c.centavos||c.boleto)throw Error("O PIX está reservado, mas o registro financeiro precisa ser conferido. Não crie outra cobrança.");
    await criar(cpart,ids.planoId,{id:ids.planoId,clienteId:m.clienteId,clienteNome:m.clienteNome,documento:p.documento,email:m.email,descricao:m.descricao,centavos:p.centavos,inicio:c.competencia,fim:c.competencia,diaEnvio:Number(p.data.slice(-2)),mesEnvio:0,diaVencimento:Number(p.data.slice(-2)),mesVencimento:0,criadoEm:c.pixRecebido.registradoEm,avulsa:true,pixRecebido:{pixId:p.id}} satisfies Plano,"AdminConfiguracoes");
    if(!antiga)await criar(cpart,c.id,c);
    const erow=await opcional(table(),epart,ids.emailId);
    const email:EmailCobranca=erow?JSON.parse(erow.json):{...novoEmail(empresa,m.clienteNome),id:ids.emailId,para:m.email,cc:m.cc,contato:m.contato,competencia:c.competencia,vencimento:p.data,centavos:p.centavos,descricao:m.descricao,formaPagamento:"pix",pixRecebido:c.pixRecebido,responderPara:empresa==="sysney"?"financeiro@sysney.com":"financeiro@drsoftinformatica.com",assunto:"{{empresa}} — Documentos do serviço pago por PIX — {{competencia}}",introducao:"Encaminhamos os documentos do serviço cujo pagamento por PIX já foi recebido. Não há novo valor a pagar.",observacoes:"Este envio apresenta a nota fiscal e o demonstrativo do pagamento já recebido; não solicita novo pagamento.",atualizadoEm:agora,fluxo:{cobrancaId:c.id,nota:c.nota,boleto:""}};
    validarPixRecebidoEmail(email,c);
    if(!erow)await criar(epart,email.id,email);
    const fila=await opcional(table(),`fila-${empresa}`,`fila-${c.id}`);
    if(fila&&fila.emailId!==email.id)throw Error("Há outra mensagem vinculada a esta cobrança. Confira a fila.");
    if(!fila)try{await table().createEntity({partitionKey:`fila-${empresa}`,rowKey:`fila-${c.id}`,emailId:email.id});}catch(e){if((e as {statusCode?:number}).statusCode!==409)throw e;}
    if(!antiga)preparados++;
    resultados.push({pixId:p.id,estado:c.nota?"conferir-documentos":"emitir-nota",emailId:email.id});
  }
  return {preparados,resultados};
}
