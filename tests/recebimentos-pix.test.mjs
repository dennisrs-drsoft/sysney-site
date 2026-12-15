import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const result=await build({entryPoints:['lib/recebimentos-pix.ts','lib/emails-cobranca.ts','lib/preparacao-recorrente.ts','lib/cobrancas.ts','lib/fila-cobrancas.ts'],bundle:true,write:false,outdir:'memory',platform:'node',format:'esm',packages:'external'});
const mod=async name=>import('data:text/javascript;base64,'+Buffer.from(result.outputFiles.find(x=>x.path.endsWith(name+'.js')).text).toString('base64'));
const {prepararPixRecebidos,dadosRecebimentosPix,pendenciasRecebimentosPix}=await mod('recebimentos-pix');
const {documentosCompletos,validarPixRecebidoEmail,htmlEmail}=await mod('emails-cobranca');
const {prepararRecorrentes,continuarRecorrencia}=await mod('preparacao-recorrente');
const {prevista,pago}=await mod('cobrancas');
const {filtrarFila}=await mod('fila-cobrancas');
const erro=statusCode=>Object.assign(Error('mock'),{statusCode});
function fixture(){
 const maps=new Map();let counter=0;
 const table=(name='AdminDocumentos')=>{if(!maps.has(name))maps.set(name,new Map());const rows=maps.get(name),key=(p,k)=>p+'|'+k;
  return {rows,async getEntity(p,k){if(!rows.has(key(p,k)))throw erro(404);return structuredClone(rows.get(key(p,k)));},async createEntity(r){if(rows.has(key(r.partitionKey,r.rowKey)))throw erro(409);rows.set(key(r.partitionKey,r.rowKey),{...structuredClone(r),etag:String(++counter)});},async *listEntities(o){const p=/PartitionKey eq '([^']+)'/.exec(o.queryOptions.filter)[1];for(const r of rows.values())if(r.partitionKey===p)yield structuredClone(r);},async submitTransaction(ops){for(const [action,r] of ops){assert.equal(action,'create');if(rows.has(key(r.partitionKey,r.rowKey)))throw erro(409);}for(const [,r] of ops)await this.createEntity(r);}};
 };
 const put=async(part,row,obj,name)=>table(name).createEntity({partitionKey:part,rowKey:row,json:JSON.stringify(obj)});
 const pix={id:'EQA-1',transacao:'TQA-1',documento:'12345678000199',cliente:'Cliente Exemplo',centavos:151156,data:'2026-12-14'};
 const modelo={documento:pix.documento,clienteId:'cliente-qa',clienteNome:'Cliente Exemplo',email:'financeiro@example.invalid',cc:'',contato:'Exemplo',descricao:'Serviços contratados',inicio:'2026-10-01',ativo:true};
 return {table,put,pix,modelo,rows:(part,name='AdminDocumentos')=>[...table(name).rows.values()].filter(r=>r.partitionKey===part).map(r=>JSON.parse(r.json||'{}'))};
}
async function preparar(){const f=fixture();await f.put('inter-pix-sysney','p',f.pix);await f.put('pix-recebimento-modelos-sysney','m',f.modelo,'AdminConfiguracoes');return f;}
test('recebimento prepara cobrança quitada e mensagem protegida sem regularização, emissão ou pedido de pagamento',async()=>{
 const f=await preparar(),r=await prepararPixRecebidos({table:f.table,empresa:'sysney'});assert.equal(r.preparados,1);
 const c=f.rows('cobrancas-sysney')[0],e=f.rows('emails-sysney')[0];assert.equal(pago(c),151156);assert.equal(c.nota,'');assert.equal(e.fluxo.nota,'');assert.equal(c.regularizacao,undefined);assert.equal(e.regularizacao,undefined);
 assert.equal(e.status,'rascunho');assert.equal(e.anexos.length,0);assert.equal(e.tentativas.length,0);assert.equal(e.aprovacaoEnvio,undefined);validarPixRecebidoEmail(e,c);
 const html=htmlEmail(e);assert.match(html,/Saldo a pagar/);assert.match(html,/0,00/);assert.doesNotMatch(html,/Chave PIX|Regularização documental|Vencimento/);
 assert.equal(filtrarFila([c],{busca:'',situacao:'pendencias',inicio:'',fim:'',data:'vencimento'},'2026-12-15').length,1);
});
test('repetição e concorrência nunca duplicam PIX nem sobrescrevem a mensagem editada',async()=>{
 const f=await preparar();await Promise.all([prepararPixRecebidos({table:f.table,empresa:'sysney'}),prepararPixRecebidos({table:f.table,empresa:'sysney'})]);
 const [k,row]=[...f.table().rows].find(([,r])=>r.partitionKey==='emails-sysney');const e=JSON.parse(row.json);e.assunto='Edição preservada';e.status='revisado';row.json=JSON.stringify(e);f.table().rows.set(k,row);
 await prepararPixRecebidos({table:f.table,empresa:'sysney'});assert.equal(f.rows('cobrancas-sysney').length,1);assert.equal(f.rows('emails-sysney').length,1);assert.equal(f.rows('emails-sysney')[0].assunto,'Edição preservada');assert.equal(f.rows('emails-sysney')[0].status,'revisado');
});
test('modelo inativo, outra empresa, PIX já reservado e histórico antigo não criam cobrança',async()=>{
 for(const reason of ['modelo','reserva','historico','empresa']){const f=await preparar();if(reason==='modelo'){f.table('AdminConfiguracoes').rows.clear();}if(reason==='reserva')await f.put('pix-conciliacao-sysney','r',{tipo:'reserva',pixId:f.pix.id,cobrancaId:'outra'});if(reason==='historico')await f.put('regularizacao-sysney','r',{endToEndId:f.pix.id});const r=await prepararPixRecebidos({table:f.table,empresa:reason==='empresa'?'drsoft':'sysney'});assert.equal(r.preparados,0);assert.equal(f.rows('cobrancas-sysney').length,0);}
});
test('cobrança/nota candidata exige conferência e não é vinculada por nome ou valor isolado',async()=>{
 const f=await preparar();await f.put('nfse-historico-sysney','n',{numero:'5',documento:f.pix.documento,centavos:f.pix.centavos,situacao:'N',emissao:'2026-12-14'});
 const lista=pendenciasRecebimentosPix('sysney',await dadosRecebimentosPix(f.table,'sysney'));assert.equal(lista[0].estado,'conferir-vinculo');assert.equal((await prepararPixRecebidos({table:f.table,empresa:'sysney'})).preparados,0);
});
test('reserva própria interrompida retoma e PIX confirmado não aceita valor/data adulterados',async()=>{
 const f=await preparar();await prepararPixRecebidos({table:f.table,empresa:'sysney'});
 for(const [k,r] of f.table().rows)if(r.partitionKey==='cobrancas-sysney'||r.partitionKey==='emails-sysney'||r.partitionKey==='fila-sysney')f.table().rows.delete(k);
 await prepararPixRecebidos({table:f.table,empresa:'sysney'});const c=f.rows('cobrancas-sysney')[0],e=f.rows('emails-sysney')[0];
 for(const change of [{centavos:100},{vencimento:'2026-12-15'},{pixRecebido:undefined},{formaPagamento:'boleto'}])assert.throws(()=>validarPixRecebidoEmail({...e,...change},c));
 e.fluxo.notaEmissor='nacional';assert.equal(documentosCompletos(e),false);e.anexos=[{tipo:'nota'},{tipo:'xml'}];assert.equal(documentosCompletos(e),true);
});
test('recorrência prepara o mês devido, copia somente modelo e nunca anexos/aprovações/envio',async()=>{
 const f=fixture(),p={id:'a'.repeat(64),clienteNome:'Cliente Exemplo',documento:f.pix.documento,centavos:10000,inicio:'2026-11',fim:'',diaEnvio:1,mesEnvio:1,diaVencimento:8,mesVencimento:2,email:'financeiro@example.invalid',descricao:'Mensalidade',preparacaoAutomatica:true,modeloEmail:{cc:'',po:'PO-QA',contato:'QA',formaPagamento:'boleto'}};
 await f.put('cobrancas-sysney',p.id,p,'AdminConfiguracoes');assert.equal((await prepararRecorrentes({table:f.table,empresa:'sysney',hoje:'2026-12-15',automatico:true})).preparados,1);
 const c=f.rows('cobrancas-sysney')[0],e=f.rows('emails-sysney')[0];assert.equal(c.vencimento,'2027-01-08');assert.equal(e.para,p.email);assert.equal(e.po,'PO-QA');assert.equal(e.anexos.length,0);assert.equal(e.tentativas.length,0);assert.equal(e.fluxo.nota,'');
 assert.equal((await prepararRecorrentes({table:f.table,empresa:'sysney',hoje:'2026-12-15',automatico:true})).preparados,0);
});
test('continuidade preserva cadastro antigo e atualiza período da prestação sem reutilizar datas fixas',()=>{
 const p={id:'a'.repeat(64),centavos:331497,inicio:'2026-12',fim:'2026-12',descricao:'Serviços prestados de 06/12/2026 a 05/01/2027.',diaEnvio:1,mesEnvio:0,diaVencimento:3,mesVencimento:1};
 const e={centavos:p.centavos,fluxo:{cobrancaId:p.id+'_2026-12'},cc:'qa@example.invalid',contato:'QA',po:'1234',formaPagamento:'boleto'};
 const nova=continuarRecorrencia(p,'2027-01',e);assert.equal(p.fim,'2026-12');assert.equal(nova.fim,'');assert.equal(nova.preparacaoAutomatica,true);assert.match(prevista(nova,'2027-01').descricao,/06\/01\/2027 a 05\/02\/2027/);assert.equal(prevista(nova,'2027-01').vencimento,'2027-02-03');
 assert.throws(()=>continuarRecorrencia(p,'2026-12',e));assert.throws(()=>continuarRecorrencia(p,'2027-01',{...e,centavos:3553147}));
});

test('vínculo financeiro divergente interrompe a retomada sem duplicar registros',async()=>{
 const f=await preparar();await prepararPixRecebidos({table:f.table,empresa:'sysney'});
 for(const row of f.table().rows.values())if(row.partitionKey==='pix-conciliacao-sysney'&&row.rowKey.startsWith('c-')){const v=JSON.parse(row.json);v.centavos=100;row.json=JSON.stringify(v);}
 await assert.rejects(()=>prepararPixRecebidos({table:f.table,empresa:'sysney'}),/vínculo financeiro/);assert.equal(f.rows('cobrancas-sysney').length,1);assert.equal(f.rows('emails-sysney').length,1);
});
