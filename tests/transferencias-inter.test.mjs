import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizarTransferencia,paresTransferencias,conciliarTransferencias} from '../admin-api/src/services/transferencias-inter.mjs';
import {sincronizarPix} from '../admin-api/src/services/conciliacao-inter.js';
import {integrarPagamentosTransferencias,pago} from '../lib/cobrancas.ts';

const em='2026-12-18T15:00:00Z';
function armazenamento(){
 const rows=new Map();
 const key=e=>e.partitionKey+'|'+e.rowKey;
 const err=n=>Object.assign(Error('Conflito sintético'),{statusCode:n});
 return {rows,put(p,k,obj){rows.set(p+'|'+k,{partitionKey:p,rowKey:k,json:JSON.stringify(obj)});},
  async getEntity(p,k){const r=rows.get(p+'|'+k);if(!r)throw err(404);return structuredClone(r);},
  async *listEntities(o){const p=/PartitionKey eq '([^']+)'/.exec(o.queryOptions.filter)[1];for(const r of rows.values())if(r.partitionKey===p)yield structuredClone(r);},
  async upsertEntity(e){rows.set(key(e),structuredClone(e));},
  async submitTransaction(actions){const copy=new Map(rows);for(const [op,e] of actions){assert.equal(op,'create');if(copy.has(key(e)))throw err(409);copy.set(key(e),structuredClone(e));}rows.clear();for(const [k,v] of copy)rows.set(k,v);},
 };
}
function exemplo(empresa='sysney'){
 const emitente={cnpj:'11222333000181'},plano={id:'plano-qa',documento:'12345678000190'};
 const cobranca={id:'cobranca-qa',planoId:plano.id,centavos:10000,nota:'101',notaChave:'chave-qa',boleto:'',vencimento:'2026-12-18',eventos:[]};
 const email={id:'email-qa',empresa,status:'aceito',formaPagamento:'deposito',dadosDeposito:{cnpj:emitente.cnpj},centavos:10000,vencimento:cobranca.vencimento,fluxo:{cobrancaId:cobranca.id,nota:cobranca.nota,notaChave:cobranca.notaChave},tentativas:[{status:'aceito',data:'2026-11-18T15:00:00Z'}]};
 const nota={numero:'101',chaveAcesso:'chave-qa',documento:plano.documento,centavos:10000,situacao:'N',emissor:'nacional'};
 const bruto={tipoTransacao:'TRANSFERENCIA',tipoOperacao:'C',idTransacao:'TRANSFERENCIA-QA-1',valor:'100.00',dataTransacao:'2026-12-18',dataEfetivacao:'2026-12-18',dataInclusao:'2026-12-18 09:00:00',detalhes:{cpfCnpjPagador:plano.documento,nomePagador:'Empresa de exemplo'}};
 const dados={empresa,emitente,cobrancas:[cobranca],emails:[email],planos:[plano],notas:[nota],creditos:[normalizarTransferencia(bruto,em)],controles:[]};
 const table=armazenamento(),configTable=armazenamento();
 table.put(`cobrancas-${empresa}`,cobranca.id,cobranca);table.put(`emails-${empresa}`,email.id,email);table.put(`nfse-historico-${empresa}`,'N-qa',nota);configTable.put(`cobrancas-${empresa}`,plano.id,plano);
 configTable.rows.set('nfse-emitentes|'+empresa,{partitionKey:'nfse-emitentes',rowKey:empresa,...emitente});
 return {dados,table,configTable,bruto,cobranca,email,plano,nota};
}
test('normaliza somente transferência credora efetivada, sem arredondar valores inválidos',()=>{
 const {bruto}=exemplo();assert.equal(normalizarTransferencia(bruto,em).centavos,10000);
 for(const x of [{tipoOperacao:'D'},{tipoTransacao:'PIX'},{titulo:'Estorno de transferência'},{valor:'100.001'},{valor:'-100'},{valor:'0'},{dataEfetivacao:''},{dataEfetivacao:'2026-12-19'},{dataTransacao:'2026-02-30',dataEfetivacao:'2026-02-30'},{detalhes:{nomePagador:'Empresa de exemplo'}}])assert.equal(normalizarTransferencia({...bruto,...x},em),null);
});
test('exige identidade, nota ativa, forma depósito e período compatível',()=>{
 const {dados}=exemplo();assert.equal(paresTransferencias(dados).length,1);
 for(const alterar of [d=>d.creditos[0].documento='outra',d=>d.creditos[0].centavos=9999,d=>d.creditos[0].data='2026-11-01',d=>d.creditos[0].data='2027-02-01',d=>d.notas[0].situacao='C',d=>d.notas[0].chaveAcesso='outra',d=>d.emails[0].formaPagamento='pix',d=>d.emails[0].status='rascunho',d=>d.emails[0].dadosDeposito.cnpj='outro',d=>d.emails[0].empresa='drsoft',d=>d.emails[0].tentativas=[],d=>d.cobrancas[0].boleto='123',d=>d.cobrancas[0].eventos=[{tipo:'estorno'}],d=>d.cobrancas[0].eventos=[{tipo:'pagamento',centavos:5000}]]){
  const copia=structuredClone(dados);alterar(copia);assert.equal(paresTransferencias(copia).length,0);
 }
});
test('não escolhe arbitrariamente entre duas cobranças, dois créditos ou múltiplos e-mails',()=>{
 const {dados}=exemplo();
 assert.equal(paresTransferencias({...dados,cobrancas:[...dados.cobrancas,{...dados.cobrancas[0],id:'outra'}]}).length,0);
 assert.equal(paresTransferencias({...dados,creditos:[...dados.creditos,{...dados.creditos[0],id:'outra'}]}).length,0);
 assert.equal(paresTransferencias({...dados,emails:[...dados.emails,{...dados.emails[0],id:'outra'}]}).length,0);
 assert.equal(paresTransferencias({...dados,controles:[{tipo:'reserva-transferencia',transacaoId:dados.creditos[0].id,cobrancaId:'outra'}]}).length,0);
});
for(const empresa of ['sysney','drsoft'])test(`${empresa}: reserva atômica, baixa de leitura e repetição sem duplicar`,async()=>{
 const f=exemplo(empresa),op={configTable:f.configTable,em};
 const notasAntes=JSON.stringify(f.dados.notas),emailsAntes=JSON.stringify(f.dados.emails);
 const r=await conciliarTransferencias(f.table,[f.bruto],empresa,op);assert.equal(r.baixas,1);
 const controles=[...f.table.rows.values()].filter(r=>r.partitionKey===`pix-conciliacao-${empresa}`).map(r=>JSON.parse(r.json));assert.equal(controles.length,2);
 const vs=controles.filter(c=>c.tipo==='vinculo-transferencia');
 const saida=integrarPagamentosTransferencias(f.dados.cobrancas,f.dados.planos,vs,f.dados.emails,empresa);assert.equal(pago(saida[0]),10000);assert.equal(saida[0].eventos[0].referencia,f.bruto.idTransacao);
 assert.equal((await conciliarTransferencias(f.table,[f.bruto],empresa,op)).baixas,0);
 assert.equal(JSON.stringify(f.dados.notas),notasAntes);assert.equal(JSON.stringify(f.dados.emails),emailsAntes);
 assert.equal(integrarPagamentosTransferencias([{...f.cobranca,eventos:[{id:'manual',tipo:'pagamento',centavos:10000}]}],f.dados.planos,vs,f.dados.emails,empresa)[0].eventos.length,1);
 for(const alterar of [v=>v.empresa=empresa==='sysney'?'drsoft':'sysney',v=>v.centavos=9999,v=>v.notaChave='outra',v=>v.credito.id='outra',v=>v.data='2026-11-01',v=>v.documento='outro']){
  const v=structuredClone(vs[0]);alterar(v);assert.equal(integrarPagamentosTransferencias(f.dados.cobrancas,f.dados.planos,[v],f.dados.emails,empresa)[0].eventos.length,0);
 }
});
test('concorrência e reserva PIX existente não deixam transferência baixar duas vezes',async()=>{
 const f=exemplo(),op={configTable:f.configTable,em};
 const [a,b]=await Promise.all([conciliarTransferencias(f.table,[f.bruto],'sysney',op),conciliarTransferencias(f.table,[f.bruto],'sysney',op)]);assert.equal(a.baixas+b.baixas,1);
 const outra=exemplo(),{createHash}=await import('node:crypto');
 outra.table.put('pix-conciliacao-sysney','c-'+createHash('sha256').update(outra.cobranca.id).digest('hex'),{tipo:'vinculo',cobrancaId:outra.cobranca.id});
 assert.equal((await conciliarTransferencias(outra.table,[outra.bruto],'sysney',{configTable:outra.configTable,em})).baixas,0);
});
test('fluxo da sincronização integra transferências e rejeita extrato incompleto antes de escrever',async()=>{
 const f=exemplo(),hoje=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 f.bruto.dataTransacao=hoje;f.bruto.dataEfetivacao=hoje;f.cobranca.vencimento=hoje;f.email.vencimento=hoje;f.email.tentativas[0].data=hoje+'T12:00:00Z';
 f.table.put('cobrancas-sysney',f.cobranca.id,f.cobranca);f.table.put('emails-sysney',f.email.id,f.email);
 const antes=f.table.rows.size;
 await assert.rejects(()=>sincronizarPix(f.table,async()=>({transacoes:[f.bruto],totalPaginas:8,ultimaPagina:false}),'sysney',{configTable:f.configTable}),/limite/);assert.equal(f.table.rows.size,antes);
 const r=await sincronizarPix(f.table,async()=>({transacoes:[f.bruto],totalPaginas:1,ultimaPagina:true}),'sysney',{configTable:f.configTable});assert.equal(r.baixasTransferencia,1);assert.equal(r.baixas,0);
});
