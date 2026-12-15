import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=await mkdtemp(path.join(os.tmpdir(),'sysney-retomada-'));
await build({entryPoints:['lib/regularizacao-etapas.ts'],bundle:true,platform:'browser',format:'esm',outfile:path.join(dir,'retomada.mjs')});
const {retomadaLote,emailVinculadoAoItem}=await import(pathToFileURL(path.join(dir,'retomada.mjs')));
test.after(()=>rm(dir,{recursive:true,force:true}));
function exemplo(){
  const lote={id:'lote-1',empresa:'sysney',estado:'concluido',configuracao:{ambiente:'producao'},itens:[1,2].map(n=>({recebimentoId:`pix-${n}`,status:'emitida',historicoCobranca:{emailId:`email-${n}`,cobrancaId:`cobranca-${n}`}}))};
  const emails=lote.itens.map(i=>({id:i.historicoCobranca.emailId,empresa:'sysney',status:'aceito',regularizacao:{loteId:lote.id,recebimentoId:i.recebimentoId},fluxo:{cobrancaId:i.historicoCobranca.cobrancaId,documentos:{hash:'conferido'}},anexos:[{tipo:'nota'},{tipo:'xml'}]}));
  return {lote,emails};
}
test('reabre lote enviado nos envios concluídos, independentemente da etapa anterior do navegador',()=>{
  const {lote,emails}=exemplo();
  for(const faseAnterior of ['emitir','documentos','emails']){
    const retomada=retomadaLote(lote,emails);
    assert.equal(retomada.etapa,'emails',faseAnterior);
    assert.equal(retomada.concluido,true);assert.equal(retomada.enviados,2);assert.equal(retomada.conferidos,2);
  }
});
test('conclusão fiscal não comprova envio: respeita documentos pendentes e rascunhos revisados',()=>{
  const {lote,emails}=exemplo();emails[1].status='rascunho';delete emails[1].fluxo.documentos;
  assert.equal(retomadaLote(lote,emails).etapa,'documentos');assert.equal(retomadaLote(lote,emails).enviados,1);
  emails[1].fluxo.documentos={hash:'conferido'};
  assert.equal(retomadaLote(lote,emails).etapa,'emails');assert.equal(retomadaLote(lote,emails).concluido,false);
  emails[1].anexos=[];assert.equal(retomadaLote(lote,emails).etapa,'documentos');
});
test('retorno incerto ou em processamento abre acompanhamento, sem tratá-lo como aceito',()=>{
  for(const status of ['incerto','enviando']){
    const {lote,emails}=exemplo();emails[1].status=status;delete emails[1].fluxo.documentos;
    const r=retomadaLote(lote,emails);assert.equal(r.etapa,'emails');assert.equal(r.concluido,false);assert.equal(r.incertos,1);assert.equal(r.enviados,1);
  }
});
test('não conta mensagens de outra empresa, lote, cobrança, pagamento ou id duplicado',()=>{
  for(const alterar of [e=>e.empresa='drsoft',e=>e.regularizacao.loteId='outro',e=>e.regularizacao.recebimentoId='outro',e=>e.fluxo.cobrancaId='outro',e=>e.id='outro']){
    const {lote,emails}=exemplo();alterar(emails[1]);assert.equal(retomadaLote(lote,emails).enviados,1);assert.equal(retomadaLote(lote,emails).etapa,'documentos');
  }
  const {lote,emails}=exemplo();assert.equal(emailVinculadoAoItem(lote,lote.itens[0],[...emails,emails[0]]),undefined);
});
test('homologação e lote ainda em emissão não entram nos envios de produção',()=>{
  const {lote,emails}=exemplo();lote.itens[1].status='incerta';assert.equal(retomadaLote(lote,emails).etapa,'emitir');
  lote.itens[1].status='homologada';lote.configuracao.ambiente='homologacao';assert.equal(retomadaLote(lote,emails).etapa,'documentos');
  lote.itens=[];assert.equal(retomadaLote(lote,[]).etapa,'emitir');assert.equal(retomadaLote(lote,[]).concluido,false);
});
