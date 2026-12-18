import {createHash} from 'node:crypto';
import {TableClient} from '@azure/data-tables';
import {DefaultAzureCredential} from '@azure/identity';

const hash=v=>createHash('sha256').update(v).digest('hex');
const digitos=v=>String(v||'').replace(/\D/g,'');
const dia=v=>typeof v==='string'&&/^20\d{2}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const parado=c=>c.regularizacao||c.pixRecebido||c.boleto||(c.eventos||[]).some(e=>['pagamento','estorno'].includes(e.tipo));
const empresaValida=e=>{if(!['sysney','drsoft'].includes(e))throw Error('Empresa inválida.');return e;};
const ler=async(table,part)=>{const a=[];for await(const r of table.listEntities({queryOptions:{filter:`PartitionKey eq '${part}'`}}))a.push({...JSON.parse(r.json),_rowKey:r.rowKey});return a;};

export function normalizarTransferencia(t,consultadoEm){
 if(t?.tipoTransacao!=='TRANSFERENCIA'||t.tipoOperacao!=='C'||!t.idTransacao||/estorno|devolu|cancel/i.test(`${t.titulo||''} ${t.descricao||''}`))return null;
 const valor=String(t.valor),documento=digitos(t.detalhes?.cpfCnpjPagador);
 if(!/^\d{1,8}(?:\.\d{1,2})?$/.test(valor)||![11,14].includes(documento.length)||!dia(t.dataTransacao)||!dia(t.dataEfetivacao)||t.dataTransacao!==t.dataEfetivacao)return null;
 const centavos=Math.round(Number(valor)*100);
 if(!Number.isSafeInteger(centavos)||centavos<=0)return null;
 return {id:String(t.idTransacao),tipo:'TRANSFERENCIA',documento,cliente:String(t.detalhes?.nomePagador||t.descricao||''),centavos,data:t.dataEfetivacao,inclusao:String(t.dataInclusao||''),consultadoEm};
}

/** Documento, valor integral, nota ativa, período e unicidade; nome nunca decide vínculo. */
export function paresTransferencias({empresa,emitente,cobrancas,planos,emails,notas,creditos,controles}){
 empresaValida(empresa);
 const pares=[];
 for(const c of cobrancas){
  if(parado(c)||!c.nota||controles.some(v=>v.cobrancaId===c.id&&['vinculo','vinculo-transferencia','reserva'].includes(v.tipo)))continue;
  const ps=planos.filter(p=>p.id===c.planoId),es=emails.filter(e=>e.empresa===empresa&&e.fluxo?.cobrancaId===c.id&&!e.aviso&&!e.regularizacao&&!e.pixRecebido);
  if(ps.length!==1||es.length!==1)continue;
  const p=ps[0],e=es[0],documento=digitos(p.documento),chave=c.notaChave||e.fluxo?.notaChave||'';
  if(![11,14].includes(documento.length)||e.status!=='aceito'||e.formaPagamento!=='deposito'||!emitente?.cnpj||digitos(e.dadosDeposito?.cnpj)!==digitos(emitente.cnpj)||e.centavos!==c.centavos||e.vencimento!==c.vencimento||e.fluxo.nota!==c.nota||!dia(c.vencimento))continue;
  const ns=notas.filter(n=>n.situacao==='N'&&digitos(n.documento)===documento&&n.centavos===c.centavos&&(chave?n.chaveAcesso===chave:String(n.numero)===String(c.nota)&&n.emissor!=='nacional'));
  if(ns.length!==1)continue;
  const envios=(e.tentativas||[]).filter(t=>t.status==='aceito'&&Number.isFinite(Date.parse(t.data))).map(t=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(t.data))).sort();
  if(!envios.length)continue;
  const inicio=envios[0],fim=new Date(Math.min(Math.max(Date.parse(inicio),Date.parse(c.vencimento))+30*86400000,Date.parse(inicio)+89*86400000)).toISOString().slice(0,10);
  for(const credito of creditos){
   if(credito.documento!==documento||credito.centavos!==c.centavos||credito.data<inicio||credito.data>fim||controles.some(v=>v.transacaoId===credito.id)||cobrancas.some(x=>(x.eventos||[]).some(ev=>ev.tipo==='pagamento'&&ev.referencia===credito.id)))continue;
   // Também impede escolher um depósito quando há outra dívida de mesmo documento/valor.
   const alternativas=cobrancas.filter(x=>!x.regularizacao&&!x.pixRecebido&&!(x.eventos||[]).some(ev=>['pagamento','estorno'].includes(ev.tipo))&&x.centavos===credito.centavos&&planos.some(p=>p.id===x.planoId&&digitos(p.documento)===documento));
   if(alternativas.length!==1)continue;
   pares.push({cobrancaId:c.id,transacaoId:credito.id,documento,inicio,fim,nota:c.nota,notaChave:chave});
  }
 }
 return pares.filter(p=>pares.filter(x=>x.cobrancaId===p.cobrancaId).length===1&&pares.filter(x=>x.transacaoId===p.transacaoId).length===1);
}

export async function conciliarTransferencias(table,transacoes,empresa='sysney',opcoes={}){
 empresaValida(empresa);
 const em=opcoes.em||new Date().toISOString(),creditos=transacoes.map(t=>normalizarTransferencia(t,em)).filter(Boolean);
 if(!creditos.length)return {recebimentos:0,baixas:0};
 if(new Set(creditos.map(c=>c.id)).size!==creditos.length)throw Error('Transferência repetida no extrato; nenhuma baixa de transferência executada.');
 const config=opcoes.configTable||new TableClient(`https://${process.env.ADMIN_STORAGE_ACCOUNT}.table.core.windows.net`,'AdminConfiguracoes',new DefaultAzureCredential());
 const [cobrancas,emails,notas,controles,planos,emitente]=await Promise.all([ler(table,`cobrancas-${empresa}`),ler(table,`emails-${empresa}`),ler(table,`nfse-historico-${empresa}`),ler(table,`pix-conciliacao-${empresa}`),ler(config,`cobrancas-${empresa}`),config.getEntity('nfse-emitentes',empresa)]);
 const pares=paresTransferencias({empresa,emitente,cobrancas,planos,emails,notas,creditos,controles});
 let baixas=0;
 for(const par of pares){
  if(opcoes.apenasCobrancas&&!opcoes.apenasCobrancas.includes(par.cobrancaId))continue;
  const c=cobrancas.find(c=>c.id===par.cobrancaId),credito=creditos.find(t=>t.id===par.transacaoId);
  const v={tipo:'vinculo-transferencia',empresa,...par,centavos:credito.centavos,vencimento:c.vencimento,data:credito.data,em,responsavel:opcoes.responsavel||'Sistema — Banco Inter',modo:'automatico',credito};
  try{
   // Compartilha a reserva de cobrança com PIX; crédito e cobrança são reservados juntos.
   await table.submitTransaction([
    ['create',{partitionKey:`pix-conciliacao-${empresa}`,rowKey:`c-${hash(c.id)}`,json:JSON.stringify(v)}],
    ['create',{partitionKey:`pix-conciliacao-${empresa}`,rowKey:`t-${hash(credito.id)}`,json:JSON.stringify({tipo:'reserva-transferencia',empresa,cobrancaId:c.id,transacaoId:credito.id,em})}],
   ]);baixas++;
  }catch(e){if(![409,412].includes(e.statusCode))throw e;}
 }
 return {recebimentos:creditos.length,baixas};
}
