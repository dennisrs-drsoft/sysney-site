import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
const source=ts.transpileModule(readFileSync(new URL('../lib/resultados-painel.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {resultadosPainel,periodoResultado,deslocarPeriodo}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const hoje='2026-12-20',periodo=periodoResultado(hoje,'ano');
const l=(props={})=>({id:'1',cliente:'Empresa exemplo',documento:'123',estado:'pago',centavos:10000,recebido:10000,saldo:0,pagamento:'2026-12-18',recebidoNominal:false,vencimento:'2026-12-18',...props});
test('soma movimentos efetivos uma vez e o detalhamento fecha com os clientes',()=>{
 const r=resultadosPainel([l({movimentosCaixa:[{data:'2026-12-10',centavos:4000},{data:'2026-12-18',centavos:6500}]}),l({id:'2',documento:'456',cliente:'Segunda',recebido:5000})],hoje,periodo);
 assert.equal(r.recebido,15500);assert.equal(r.noPeriodo.reduce((s,m)=>s+m.centavos,0),r.recebido);assert.equal(r.clientes.reduce((s,c)=>s+c.recebido,0),r.recebido);assert.equal(r.meses[11].atual,r.recebido);
});
test('não conta cancelados, expirados, divergências, valor nominal e pagamentos futuros',()=>{
 const linhas=['cancelado','expirado','conferir'].map(estado=>l({estado}));
 const r=resultadosPainel([...linhas,l({recebidoNominal:true}),l({pagamento:'2026-12-21'}),l({pagamento:''})],hoje,periodo);
 assert.equal(r.recebido,0);assert.equal(r.semComprovacao,10000);assert.equal(r.conferir.length,1);
});
test('recebimento parcial entra pela data e saldo fica a receber sem soma dupla de atraso',()=>{
 const r=resultadosPainel([l({estado:'parcial',recebido:4000,saldo:6000,pagamento:'',movimentosCaixa:[{data:'2026-12-19',centavos:4000}]})],hoje,periodo);
 assert.equal(r.recebido,4000);assert.equal(r.aReceber,6000);assert.equal(r.atraso,6000);assert.equal(r.faixas.reduce((s,f)=>s+f.valor,0),r.atraso);
});
test('janela de 30 dias inclui ambas as pontas e separa previsão de saldo emitido',()=>{
 const r=resultadosPainel([l({estado:'aberto',saldo:10000,vencimento:hoje}),l({estado:'aberto',saldo:20000,vencimento:'2027-01-19'}),l({estado:'aberto',saldo:30000,vencimento:'2027-01-20'}),l({estado:'previsto',centavos:7000,saldo:0,vencimento:'2027-01-19',pagamento:'',recebido:0})],hoje,periodo);
 assert.equal(r.emitidas30,30000);assert.equal(r.previstas30,7000);assert.equal(r.aReceber,60000);assert.equal(r.aVencer.length,2);
});
test('comparação respeita o mesmo recorte anual, inclusive ano bissexto',()=>{
 assert.equal(deslocarPeriodo('2024-02-29',-12),'2023-02-28');
 const r=resultadosPainel([l({pagamento:'2025-12-20'}),l({pagamento:'2025-12-21'}),l()],hoje,periodo);
 assert.equal(r.recebido,10000);assert.equal(r.recebidoAnterior,10000);
});
test('mês e semestre preservam o corte até hoje; períodos não inventam pagamentos',()=>{
 assert.deepEqual(periodoResultado('2026-05-10','semestre'),{inicio:'2026-01-01',fim:'2026-05-10'});
 assert.deepEqual(periodoResultado('2026-12-20','mes'),{inicio:'2026-12-01',fim:hoje});
 const r=resultadosPainel([l({pagamento:'2026-11-18'})],hoje,periodoResultado(hoje,'mes'));assert.equal(r.recebido,0);
});
test('a mesma identidade fiscal com máscara diferente aparece uma vez na distribuição',()=>{
 const r=resultadosPainel([l({documento:'12.345.678/0001-90'}),l({id:'2',documento:'12345678000190',recebido:5000})],hoje,periodo);
 assert.equal(r.clientes.length,1);assert.equal(r.clientes[0].recebido,15000);assert.equal(r.recebido,15000);
});
