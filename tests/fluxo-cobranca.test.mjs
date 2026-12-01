import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({entryPoints:['lib/fluxo-cobranca.ts','lib/emails-cobranca.ts'],bundle:true,write:false,outdir:'memory',platform:'node',format:'esm'});
const read=async name=>import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles.find(f=>f.path.endsWith(name+'.js')).text).toString('base64'));
const {fluxoCobranca}=await read('fluxo-cobranca'),{novoEmail,contaDepositoPadrao}=await read('emails-cobranca');
const anexo=tipo=>({tipo,nome:tipo+'.pdf',blob:'fixture',tamanho:100});
function email(){return {...novoEmail('sysney','Cliente Exemplo'),id:'fixture',para:'financeiro@example.invalid',competencia:'2026-12',vencimento:'2027-01-08',centavos:10000,fluxo:{cobrancaId:'fixture',nota:'101',boleto:'90001'},anexos:[anexo('nota'),anexo('boleto')]};}
test('orienta dados ausentes, documento registrado sem PDF e conferência pendente',()=>{
 assert.equal(fluxoCobranca().atual.id,'dados');
 const e=email();assert.equal(fluxoCobranca({...e,para:''}).atual.id,'dados');
 assert.equal(fluxoCobranca({...e,anexos:[]}).atual.id,'documentos');
 assert.match(fluxoCobranca({...e,anexos:[]}).explicacao,/faltam arquivos/);
 assert.equal(fluxoCobranca(e).atual.id,'conferencia');
});
test('a conferência, a aprovação e o envio são etapas separadas',()=>{
 const e=email();e.fluxo.documentos={por:'QA',em:'2026-12-01T12:00:00Z',hash:'x'};
 assert.equal(fluxoCobranca(e).atual.id,'mensagem');
 e.status='revisado';assert.equal(fluxoCobranca(e).atual.id,'mensagem');
 e.aprovacaoEnvio={por:'QA',em:'2026-12-01T12:00:00Z',hash:'x',remetente:'financeiro@example.invalid'};
 assert.equal(fluxoCobranca(e).atual.id,'envio');
 const dirty=fluxoCobranca(e,true);assert.equal(dirty.atual.id,'dados');assert.equal(dirty.concluidas[2],false);assert.equal(dirty.concluidas[3],false);
});
test('PIX exige ordem de serviço, depósito exige nota e conta válida',()=>{
 const e={...email(),formaPagamento:'pix',pixChave:'exemplo@example.invalid',pixBeneficiario:'Empresa Exemplo',fluxo:{cobrancaId:'fixture',nota:'101',boleto:''},anexos:[anexo('nota')]};
 assert.equal(fluxoCobranca(e).atual.id,'documentos');e.anexos.push(anexo('ordem-servico'));assert.equal(fluxoCobranca(e).atual.id,'conferencia');
 const d={...e,formaPagamento:'deposito',dadosDeposito:contaDepositoPadrao('sysney'),anexos:[anexo('nota')]};assert.equal(fluxoCobranca(d).atual.id,'conferencia');
 assert.equal(fluxoCobranca({...d,dadosDeposito:undefined}).atual.id,'dados');
});
test('processamento e incerteza orientam consulta, sem sugerir nova emissão ou reenvio',()=>{
 for(const status of ['enviando','incerto']){const f=fluxoCobranca({...email(),status});assert.equal(f.atual.id,'envio');assert.equal(f.acao,'Conferir resultado');assert.match(f.explicacao,/antes de reenviar/);}
 assert.equal(fluxoCobranca({...email(),status:'emitindo_documento'}).acao,'Consultar documentos');
 const f=fluxoCobranca({...email(),status:'aceito'});assert.equal(f.concluidasTotal,3);assert.match(f.explicacao,/pagamento têm confirmações próprias/);
 const antigo=fluxoCobranca({...email(),status:'aceito',anexos:[]});assert.equal(antigo.concluidas[1],false);assert.equal(antigo.concluidas[2],false);assert.equal(antigo.concluidas[3],false);assert.equal(antigo.concluidas[4],true);
});
test('regularização quitada exige XML e preserva data histórica',()=>{
 const e={...email(),formaPagamento:'pix',competencia:'2025-01',vencimento:'2025-01-10',fluxo:{cobrancaId:'fixture',nota:'101',boleto:''},anexos:[anexo('nota')],regularizacao:{loteId:'emissao-'+'a'.repeat(64),documento:'12345678000199',transacao:'teste',dataPagamento:'2025-01-10',emissaoFiscal:'2026-12-01',registradoEm:'2026-12-01T12:00:00Z'}};
 assert.equal(fluxoCobranca(e).atual.id,'documentos');e.anexos.push(anexo('xml'));assert.equal(fluxoCobranca(e).atual.id,'conferencia');assert.equal(e.vencimento,'2025-01-10');
});
