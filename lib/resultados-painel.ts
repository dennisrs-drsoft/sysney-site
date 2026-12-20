import type { LinhaFinanceira } from './visao-financeira';

export type PeriodoResultado = { inicio: string; fim: string };
// Same display-group identity as analisarClientes. This never links bank records.
export const chaveClienteResultado = (l: Pick<LinhaFinanceira,'documento'|'cliente'>) =>
  l.documento.replace(/\D/g,'') || `nome:${l.cliente.trim().toLocaleLowerCase('pt-BR')}`;
export function deslocarPeriodo(data: string, meses: number) {
  const [ano, mes, dia] = data.split('-').map(Number);
  const d = new Date(Date.UTC(ano, mes - 1 + meses, 1));
  d.setUTCDate(Math.min(dia, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return d.toISOString().slice(0, 10);
}
export function periodoResultado(hoje: string, tipo: 'mes' | 'semestre' | 'ano'): PeriodoResultado {
  const mes = tipo === 'ano' ? '01' : tipo === 'semestre' ? (Number(hoje.slice(5, 7)) <= 6 ? '01' : '07') : hoje.slice(5, 7);
  return {inicio: `${hoje.slice(0,4)}-${mes}-01`, fim: hoje};
}
export function movimentosConfirmados(linhas: LinhaFinanceira[], hoje: string) {
  return linhas.filter(l => !['conferir', 'cancelado', 'expirado'].includes(l.estado))
    .flatMap(linha => (linha.movimentosCaixa ?? (linha.pagamento && !linha.recebidoNominal ? [{data: linha.pagamento, centavos: linha.recebido}] : []))
      .filter(m => /^\d{4}-\d{2}-\d{2}$/.test(m.data) && m.data <= hoje)
      .map(m => ({...m, linha})));
}
export function resultadosPainel(linhas: LinhaFinanceira[], hoje: string, periodo: PeriodoResultado) {
  const validas = linhas.filter(l => !['conferir', 'cancelado', 'expirado'].includes(l.estado));
  const movimentos = movimentosConfirmados(linhas, hoje);
  const noPeriodo = movimentos.filter(m => m.data >= periodo.inicio && m.data <= periodo.fim);
  const anterior = {inicio: deslocarPeriodo(periodo.inicio, -12), fim: deslocarPeriodo(periodo.fim, -12)};
  const anteriores = movimentos.filter(m => m.data >= anterior.inicio && m.data <= anterior.fim);
  const somar = (items: {centavos: number}[]) => items.reduce((s,m) => s+m.centavos,0);
  const abertas = validas.filter(l => ['aberto','atrasado','parcial'].includes(l.estado));
  const horizonte = new Date(Date.parse(hoje+'T12:00:00Z') + 30*86400000).toISOString().slice(0,10);
  const aVencer = abertas.filter(l => l.vencimento >= hoje && l.vencimento <= horizonte);
  const vencidas = abertas.filter(l => l.vencimento && l.vencimento < hoje);
  const previstas = validas.filter(l => l.estado === 'previsto' && l.vencimento >= hoje && l.vencimento <= horizonte);
  const saldo = (items: LinhaFinanceira[]) => items.reduce((s,l)=>s+l.saldo,0);
  const meses = Array.from({length:12},(_,i)=>{
    const mes = `${hoje.slice(0,4)}-${String(i+1).padStart(2,'0')}`;
    const inicio = mes+'-01', fim = new Date(Date.UTC(Number(hoje.slice(0,4)),i+1,0)).toISOString().slice(0,10);
    const fimAtual = fim > hoje ? hoje : fim;
    return {mes, atual: inicio > hoje ? null : somar(movimentos.filter(m=>m.data>=inicio&&m.data<=fimAtual)),
      anterior: somar(movimentos.filter(m=>m.data>=deslocarPeriodo(inicio,-12)&&m.data<=deslocarPeriodo(fimAtual < inicio ? fim : fimAtual,-12)))};
  });
  const clientes = [...new Set(noPeriodo.map(m=>chaveClienteResultado(m.linha)))].map(id=>{
    const items=noPeriodo.filter(m=>chaveClienteResultado(m.linha)===id);
    return {id, cliente:items[0].linha.cliente, recebido:somar(items), movimentos:items};
  }).sort((a,b)=>b.recebido-a.recebido);
  const semComprovacao = validas.reduce((s,l)=>s+(l.recebidoNominal ? l.recebido : (l.movimentosCaixa??[]).filter(m=>!m.data).reduce((v,m)=>v+m.centavos,0)),0);
  return {noPeriodo, anteriores, anterior, recebido:somar(noPeriodo), recebidoAnterior:somar(anteriores), meses, clientes,
    aVencer, vencidas, previstas, emitidas30:saldo(aVencer), atraso:saldo(vencidas), previstas30:somar(previstas),
    aReceber:saldo(abertas), semComprovacao, conferir:linhas.filter(l=>l.estado==='conferir'),
    faixas:['Até 30 dias','31 a 60 dias','Mais de 60 dias'].map((titulo,i)=>{
      const itens=vencidas.filter(l=>{const dias=(Date.parse(hoje)-Date.parse(l.vencimento))/86400000;return i===0?dias<=30:i===1?dias>30&&dias<=60:dias>60;});
      return {titulo, valor:saldo(itens), itens};
    })};
}
