import {createHash} from "node:crypto";
import type {TableClient} from "@azure/data-tables";
import {carteira,hojeBrasil,type Empresa,type Plano,type Cobranca} from "./cobrancas";
import {novoEmail,type EmailCobranca} from "./emails-cobranca";
type Tabelas=(nome?:string)=>TableClient;
export function modeloRecorrente(p:Plano,e:EmailCobranca):NonNullable<Plano["modeloEmail"]>{
 if(e.centavos!==p.centavos||e.regularizacao||e.pixRecebido||e.aviso||!e.fluxo?.cobrancaId.startsWith(p.id+"_"))throw Error("Use a mensagem desta mensalidade, com o mesmo valor e vínculo.");
 return {cc:e.cc,contato:e.contato||"",po:e.po||"",formaPagamento:e.formaPagamento||"boleto",pixChave:e.pixChave,pixBeneficiario:e.pixBeneficiario,dadosDeposito:e.dadosDeposito};
}
async function lista<T>(table:TableClient,part:string){const out:T[]=[];for await(const r of table.listEntities<{json:string}>({queryOptions:{filter:`PartitionKey eq '${part}'`}}))out.push(JSON.parse(r.json));return out;}
export async function prepararRecorrentes({table,empresa,hoje=hojeBrasil(),automatico=false}:{table:Tabelas;empresa:Empresa;hoje?:string;automatico?:boolean}){
 if(!["sysney","drsoft"].includes(empresa))throw Error("Empresa inválida.");
 const part=`cobrancas-${empresa}`;
 const [planos,cobrancas,emails]=await Promise.all([lista<Plano>(table("AdminConfiguracoes"),part),lista<Cobranca>(table(),part),lista<EmailCobranca>(table(),`emails-${empresa}`)]);
 const elegiveis=planos.filter(p=>!p.avulsa&&!p.regularizacao&&!p.pixRecebido&&(!automatico||p.preparacaoAutomatica===true));
 let preparados=0;const pendencias:string[]=[];
 for(const c of carteira(elegiveis,cobrancas,hoje.slice(0,7))){
  const p=elegiveis.find(p=>p.id===c.planoId);
  if(!p||c.envioPrevisto>hoje||c.envioPrevisto.slice(0,7)!==hoje.slice(0,7)||c.nota||c.boleto||c.regularizacao||c.pixRecebido)continue;
  if(emails.some(e=>e.fluxo?.cobrancaId===c.id))continue;
  const fonte=emails.filter(e=>e.fluxo&&cobrancas.find(x=>x.id===e.fluxo?.cobrancaId)?.planoId===p.id&&!e.regularizacao&&!e.pixRecebido&&!e.aviso&&e.centavos===p.centavos).sort((a,b)=>b.atualizadoEm.localeCompare(a.atualizadoEm))[0];
  const modelo=p.modeloEmail||fonte;
  if(!modelo){pendencias.push(`${p.clienteNome}: salve o modelo de mensagem e pagamento na recorrência.`);continue;}
  const h=createHash("sha256").update(`${empresa}:${c.id}`).digest("hex").slice(0,32),emailId=`${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
  const existente=await table().getEntity<{json:string}>(`emails-${empresa}`,emailId).catch(e=>{if(e.statusCode!==404)throw e;return null;});
  if(existente)continue;
  const email:EmailCobranca={...novoEmail(empresa,p.clienteNome),id:emailId,para:p.email,cc:modelo.cc||"",po:modelo.po||"",contato:modelo.contato||"",centavos:c.centavos,competencia:c.competencia,vencimento:c.vencimento,descricao:c.descricao,formaPagamento:modelo.formaPagamento||"boleto",...(modelo.formaPagamento==="pix"?{pixChave:modelo.pixChave,pixBeneficiario:modelo.pixBeneficiario}:{}),...(modelo.formaPagamento==="deposito"?{dadosDeposito:modelo.dadosDeposito}:{}),responderPara:empresa==="sysney"?"financeiro@sysney.com":"financeiro@drsoftinformatica.com",fluxo:{cobrancaId:c.id,nota:"",boleto:""},atualizadoEm:new Date().toISOString()};
  // São rascunhos novos: nunca copiar anexos, números, tentativas ou aprovações do mês anterior.
  if(!c.persistida)try{await table().createEntity({partitionKey:part,rowKey:c.id,json:JSON.stringify({...c,persistida:true})});}catch(e){if((e as {statusCode?:number}).statusCode!==409)throw e;}
  try{await table().createEntity({partitionKey:`fila-${empresa}`,rowKey:`fila-${c.id}`,emailId});}catch(e){if((e as {statusCode?:number}).statusCode!==409)throw e;const f=await table().getEntity<{emailId:string}>(`fila-${empresa}`,`fila-${c.id}`);if(f.emailId!==emailId)throw Error("Há outro rascunho vinculado à competência. Consulte a fila.");}
  try{await table().createEntity({partitionKey:`emails-${empresa}`,rowKey:emailId,json:JSON.stringify(email)});preparados++;}catch(e){if((e as {statusCode?:number}).statusCode!==409)throw e;}
 }
 return {preparados,pendencias,emissaoExecutada:false,emailEnviado:false};
}
export function continuarRecorrencia(p:Plano,inicio:string,fonte:EmailCobranca,em=new Date().toISOString()):Plano{
 if(!/^20\d{2}-(0[1-9]|1[0-2])$/.test(inicio)||p.regularizacao||p.pixRecebido||!p.fim||inicio<=p.fim||fonte.centavos!==p.centavos||fonte.aviso||fonte.regularizacao||fonte.pixRecebido||!fonte.fluxo?.cobrancaId.startsWith(p.id+"_"))throw Error("Escolha uma recorrência encerrada e sua mensagem mensal, sem misturar cobranças avulsas de outros serviços.");
 const id=createHash("sha256").update(`recorrencia-continuada:${p.id}:${inicio}`).digest("hex");
 const periodo=/(\d{2})\/\d{2}\/20\d{2}\s+a\s+(\d{2})\/\d{2}\/20\d{2}/.exec(p.descricao);
 const descricao=p.descricao.replace(/\bRef\.:?\s*\d{2}\/20\d{2}\.?/gi,"Referência: {{competencia}}").replace(/\d{2}\/\d{2}\/20\d{2}\s+a\s+\d{2}\/\d{2}\/20\d{2}/,"{{inicioPeriodo}} a {{fimPeriodo}}");
 return {...p,id,inicio,fim:"",avulsa:false,preparacaoAutomatica:true,descricao,...(periodo?{periodoInicioDia:Number(periodo[1]),periodoFimDia:Number(periodo[2])}:{}),criadoEm:em,modeloEmail:modeloRecorrente(p,fonte)};
}
