export type Empresa = "drsoft" | "sysney";
/** Crédito já confirmado no extrato; pendência documental, sem nova dívida. */
export type PixRecebido = {pixId:string;transacao:string;documento:string;data:string;centavos:number;registradoEm:string};
/** Pagamento histórico preservado; emissão e envio mantêm suas datas reais. */
export type RegularizacaoDocumental = {
  loteId: string; recebimentoId: string; documento: string;
  dataPagamento: string; emissaoFiscal: string; referenciaHistorica: string;
  transacao: string; endToEndId: string; registradoEm: string;
};
export type Plano = {
  preparacaoAutomatica?:boolean;
  periodoInicioDia?:number;periodoFimDia?:number;
  modeloEmail?:{cc:string;contato:string;po:string;formaPagamento:"boleto"|"pix"|"deposito";pixChave?:string;pixBeneficiario?:string;dadosDeposito?:import("./emails-cobranca").DadosDeposito};
  pixRecebido?: {pixId:string};
  regularizacao?: Pick<RegularizacaoDocumental,"recebimentoId"|"loteId">;
  avulsa?: boolean;
  id: string; clienteId: string; clienteNome: string; documento: string;
  email: string; descricao: string; centavos: number; inicio: string;
  fim: string; diaEnvio: number; mesEnvio: number; diaVencimento: number;
  mesVencimento: number; criadoEm: string;
};
export type Evento = {
  id: string; tipo: "documentos" | "envio" | "recebimento" | "pagamento" | "estorno" | "alteracao";
  data: string; registradoEm: string; responsavel: string; detalhe: string;
  centavos?: number; referencia?: string;
  fonte?: "banco";
  recebidoCentavos?: number; // Valor efetivamente creditado; não altera o principal da cobrança.
};

export type IdentidadeBoleto = {nossoNumero:string;referencia:string;nota?:string;notaValidada?:boolean;documento:string;centavos:number;vencimento:string;situacao:string};
/** Identidade explícita, nunca nome/valor isolados. O chamador exige unicidade nos dois sentidos. */
export function candidatosBoletos(cobrancas:Cobranca[],planos:Plano[],banco:IdentidadeBoleto[],emails:{competencia:string;centavos:number;vencimento:string;fluxo?:{cobrancaId:string;boleto?:string;nota?:string}}[]) {
  const n=(v:string)=>v.replace(/\D/g,"").replace(/^0+/,"");
  return cobrancas.map(c=>{
    const e=emails.find(e=>e.fluxo?.cobrancaId===c.id&&e.competencia===c.competencia&&e.centavos===c.centavos&&e.vencimento===c.vencimento);
    const ref=n(c.boleto||e?.fluxo?.boleto||""),nota=n(c.nota||e?.fluxo?.nota||""),doc=planos.find(p=>p.id===c.planoId)?.documento.replace(/\D/g,"")||"";
    return banco.flatMap((b,i)=>{
      if(!doc||doc!==b.documento.replace(/\D/g,"")||b.centavos!==c.centavos||(c.vencimento&&c.vencimento!==b.vencimento)||!n(b.nossoNumero))return [];
      const direto=!!ref&&ref===n(b.nossoNumero);
      const referencia=/^\d+$/.test(b.referencia)&&!!ref&&ref===n(b.referencia)&&!!nota&&nota===n(b.referencia);
      const fiscal=b.notaValidada===true&&!!nota&&nota===n(b.nota||"")&&(!ref||ref===nota||ref===n(b.referencia));
      return direto||(!["CANCELADO","EXPIRADO"].includes(b.situacao)&&(referencia||fiscal))?[i]:[];
    });
  });
}
export type Cobranca = {
  pixRecebido?: PixRecebido;
  regularizacao?: RegularizacaoDocumental;
  id: string; planoId: string; competencia: string; clienteNome: string;
  email: string; descricao: string; centavos: number; envioPrevisto: string;
  vencimento: string; nota: string; notaEmissor?:"municipal"|"nacional"; notaChave?:string; boleto: string; demonstrativo: boolean;
  eventos: Evento[]; persistida: boolean;
};
export function hojeBrasil() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

export type VinculoPix = { tipo: "vinculo"; cobrancaId: string; pixId: string; documento: string; centavos: number; vencimento: string; data: string; em: string; responsavel: string; modo: string };
export type VinculoTransferencia = {tipo:"vinculo-transferencia";empresa:Empresa;cobrancaId:string;transacaoId:string;documento:string;centavos:number;vencimento:string;data:string;em:string;responsavel:string;modo:string;nota:string;notaChave:string;inicio:string;fim:string;credito:{id:string;tipo:string;documento:string;centavos:number;data:string}};
export function integrarPagamentosTransferencias(cobrancas:Cobranca[],planos:Plano[],vinculos:VinculoTransferencia[],emails:{empresa:Empresa;formaPagamento?:string;centavos:number;vencimento:string;fluxo?:{cobrancaId:string;nota:string;notaChave?:string}}[],empresa:Empresa){
  return cobrancas.map(c=>{
    if(c.boleto||c.regularizacao||c.pixRecebido||c.eventos.some(e=>["pagamento","estorno"].includes(e.tipo)))return c;
    const vs=vinculos.filter(v=>v.tipo==="vinculo-transferencia"&&v.empresa===empresa&&v.cobrancaId===c.id);
    if(vs.length!==1)return c;
    const v=vs[0],p=planos.find(p=>p.id===c.planoId),credito=v.credito;
    if(!credito||vinculos.filter(x=>x.transacaoId===v.transacaoId).length!==1||p?.documento.replace(/\D/g,"")!==v.documento||v.centavos!==c.centavos||v.vencimento!==c.vencimento||v.nota!==c.nota||!c.nota||!dataValida(v.data)||!dataValida(v.inicio)||!dataValida(v.fim)||v.data<v.inicio||v.data>v.fim||!Number.isFinite(Date.parse(v.em))||credito.tipo!=="TRANSFERENCIA"||credito.id!==v.transacaoId||credito.documento!==v.documento||credito.centavos!==v.centavos||credito.data!==v.data)return c;
    const e=emails.filter(e=>e.empresa===empresa&&e.formaPagamento==="deposito"&&e.fluxo?.cobrancaId===c.id&&e.fluxo.nota===c.nota&&e.centavos===c.centavos&&e.vencimento===c.vencimento);
    if(e.length!==1||(c.notaChave||e[0].fluxo?.notaChave||"")!==v.notaChave)return c;
    return {...c,eventos:[...c.eventos,{id:`transferencia-${v.transacaoId}`,tipo:"pagamento" as const,data:v.data,registradoEm:v.em,responsavel:v.responsavel,centavos:v.centavos,recebidoCentavos:v.centavos,fonte:"banco" as const,referencia:v.transacaoId,detalhe:"Depósito/Transferência conciliado com crédito efetivado no extrato Inter. Documento, valor integral, nota e vínculo único conferidos."}]};
  });
}
// Vínculo bancário reservado uma única vez. Não soma com pagamentos manuais nem ignora estornos.
export function integrarPagamentosPix(cobrancas: Cobranca[], planos: Plano[], vinculos: VinculoPix[], emails: {formaPagamento?:string;centavos:number;vencimento:string;fluxo?:{cobrancaId:string}}[]) {
  return cobrancas.map(c=>{
    if(c.boleto || c.eventos.some(e=>["pagamento","estorno"].includes(e.tipo)))return c;
    const vs=vinculos.filter(v=>v.tipo==="vinculo"&&v.cobrancaId===c.id);
    if(vs.length!==1)return c;
    const v=vs[0],doc=planos.find(p=>p.id===c.planoId)?.documento.replace(/\D/g,"");
    if(vinculos.filter(x=>x.pixId===v.pixId).length!==1||doc!==v.documento||v.centavos!==c.centavos||v.vencimento!==c.vencimento||!dataValida(v.data)||!Number.isFinite(Date.parse(v.em))||!emails.some(e=>e.formaPagamento==="pix"&&e.fluxo?.cobrancaId===c.id&&e.centavos===c.centavos&&e.vencimento===c.vencimento))return c;
    return {...c,eventos:[...c.eventos,{id:`pix-${v.pixId}`,tipo:"pagamento" as const,data:v.data,registradoEm:v.em,responsavel:v.responsavel,centavos:v.centavos,fonte:"banco" as const,detalhe:`PIX conciliado com o extrato Inter (${v.modo}). Identificador: ${v.pixId}. Não representa novo faturamento nem envio de cobrança.`}]};
  });
}

// Projeção somente leitura: não altera eventos manuais nem cria baixa no Inter.
export function integrarPagamentosInter(cobrancas:Cobranca[], planos:Plano[], banco:{cobranca:{pagador?:{cpfCnpj?:string};seuNumero?:string;dataVencimento?:string;valorNominal?:number;situacao?:string;dataSituacao?:string;valorTotalRecebido?:number;codigoSolicitacao?:string};boleto?:{nossoNumero?:string};consultadoEm:string}[], emails:{competencia:string;centavos:number;vencimento:string;fluxo?:{cobrancaId:string;boleto?:string}}[]) {
  const numero=(v:string)=>v.replace(/\D/g,"").replace(/^0+/,"");
  const boleto=(c:Cobranca)=>numero(c.boleto||emails.find(e=>e.fluxo?.cobrancaId===c.id&&e.competencia===c.competencia&&e.centavos===c.centavos&&e.vencimento===c.vencimento)?.fluxo?.boleto||"");
  const associacoes=candidatosBoletos(cobrancas,planos,banco.map(b=>({nossoNumero:b.boleto?.nossoNumero||"",referencia:b.cobranca.seuNumero||"",documento:b.cobranca.pagador?.cpfCnpj||"",centavos:Math.round(Number(b.cobranca.valorNominal)*100),vencimento:b.cobranca.dataVencimento?.slice(0,10)||"",situacao:b.cobranca.situacao||""})),emails);
  return cobrancas.map((c,ci)=>{
    const n=boleto(c), documento=planos.find(p=>p.id===c.planoId)?.documento.replace(/\D/g,"");
    if(!n||!documento||cobrancas.filter(x=>boleto(x)===n).length!==1||c.eventos.some(e=>["pagamento","estorno"].includes(e.tipo)))return c;
    const ids=associacoes[ci];if(ids.length!==1||associacoes.filter(a=>a.includes(ids[0])).length!==1)return c;
    const b=banco[ids[0]],d=b.cobranca, data=d.dataSituacao?.slice(0,10)||"";
    if(d.situacao!=="RECEBIDO"||!dataValida(data)||!d.codigoSolicitacao||d.pagador?.cpfCnpj?.replace(/\D/g,"")!==documento||d.dataVencimento?.slice(0,10)!==c.vencimento||Math.round(Number(d.valorNominal)*100)!==c.centavos)return c;
    const valor=d.valorTotalRecebido===undefined||d.valorTotalRecebido===null?c.centavos:Math.round(Number(d.valorTotalRecebido)*100);
    if(!Number.isSafeInteger(valor)||valor<=0||!Number.isFinite(Date.parse(b.consultadoEm)))return c;
    return {...c,eventos:[...c.eventos,{id:`inter-${d.codigoSolicitacao}`,tipo:"pagamento" as const,data,registradoEm:b.consultadoEm,responsavel:"Sistema — Banco Inter",detalhe:"Pagamento confirmado pelo Inter. Data da situação bancária; não é envio de e-mail nem nova cobrança.",centavos:Math.min(valor,c.centavos),recebidoCentavos:valor,fonte:"banco" as const}]};
  });
}
export function mesValido(v: unknown): v is string {
  return typeof v === "string" && /^(20\d{2})-(0[1-9]|1[0-2])$/.test(v);
}
export function dataValida(v: unknown): v is string {
  return typeof v === "string" && /^20\d{2}-\d{2}-\d{2}$/.test(v) &&
    Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
}
export function dataMensal(mes: string, deslocamento: number, dia: number) {
  const [ano, numero] = mes.split("-").map(Number);
  const ultimoDia = new Date(Date.UTC(ano, numero + deslocamento, 0)).getUTCDate();
  return new Date(Date.UTC(ano, numero - 1 + deslocamento, Math.min(dia, ultimoDia))).toISOString().slice(0, 10);
}
export function prevista(plano: Plano, competencia: string): Cobranca {
  const descricao=plano.descricao.replaceAll("{{competencia}}",competencia.split("-").reverse().join("/"))
    .replaceAll("{{inicioPeriodo}}",dataBr(dataMensal(competencia,0,plano.periodoInicioDia||1)))
    .replaceAll("{{fimPeriodo}}",dataBr(dataMensal(competencia,(plano.periodoFimDia||1)<(plano.periodoInicioDia||1)?1:0,plano.periodoFimDia||1)));
  return { id: `${plano.id}_${competencia}`, planoId: plano.id, competencia,
    clienteNome: plano.clienteNome, email: plano.email, descricao,
    centavos: plano.centavos, envioPrevisto: dataMensal(competencia, plano.mesEnvio, plano.diaEnvio),
    vencimento: dataMensal(competencia, plano.mesVencimento, plano.diaVencimento),
    nota: "", boleto: "", demonstrativo: false, eventos: [], persistida: false };
}
export function pago(c: Cobranca) {
  const estornados = new Set(c.eventos.filter(e => e.tipo === "estorno").map(e => e.referencia));
  return c.eventos.filter(e => e.tipo === "pagamento" && !estornados.has(e.id)).reduce((s, e) => s + (e.centavos || 0), 0);
}
export function situacao(c: Cobranca, hoje = hojeBrasil()) {
  const saldo = c.centavos - pago(c);
  if (saldo <= 0) return "Pago";
  if (c.vencimento < hoje) return "Atrasado";
  if (pago(c) > 0) return "Pagamento parcial";
  if (c.eventos.some(e => e.tipo === "envio")) return "Aguardando pagamento";
  return c.envioPrevisto <= hoje ? "Enviar cobrança" : "Programado";
}
export function carteira(planos: Plano[], salvas: Cobranca[], ate: string) {
  const mapa = new Map(salvas.map(c => [c.id, c]));
  for (const p of planos) {
    let mes = p.inicio;
    for (let i = 0; i < 1200 && mes <= ate && (!p.fim || mes <= p.fim); i++) {
      const c = prevista(p, mes);
      if (!mapa.has(c.id)) mapa.set(c.id, c);
      mes = dataMensal(mes, 1, 1).slice(0, 7);
    }
  }
  return [...mapa.values()].sort((a, b) => a.vencimento.localeCompare(b.vencimento));
}
export function moeda(v: number) {
  return (v / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
export function dataBr(v: string) { return v ? v.split("-").reverse().join("/") : "—"; }

export function validarAlteracaoVencimento(c:Cobranca,e:{status:string;tentativas:unknown[];anexos:unknown[];fluxo?:{cobrancaId:string;nota:string;boleto:string}},v:unknown,hoje=hojeBrasil()) {
  if(!e.fluxo || e.fluxo.cobrancaId!==c.id || !["rascunho","revisado"].includes(e.status) || e.tentativas.length)throw new Error("A cobrança já está em processamento ou possui tentativa de envio. Consulte o resultado antes de alterar.");
  if(!dataValida(v) || v<c.envioPrevisto || v<hoje)throw new Error("Informe um vencimento válido, igual ou posterior a hoje e ao envio previsto.");
  if(c.nota || c.boleto || e.fluxo.nota || e.fluxo.boleto || e.anexos.length || c.eventos.some(x=>x.tipo!=="alteracao"))throw new Error("Há documentos ou movimentações registrados. Não é possível alterar o vencimento por esta ação; confira os documentos existentes primeiro.");
  if(c.eventos.length>=100)throw new Error("Limite de histórico atingido.");
}

// Projeção dos envios confirmados pelo provedor; não dispara nem repete envios.
export function integrarEnvios(cobrancas: Cobranca[], emails: {empresa:string; competencia:string; centavos:number; vencimento:string; fluxo?:{cobrancaId:string}; tentativas:{id:string;data:string;status:string;messageId?:string;provedor?:string}[]}[], empresa: Empresa) {
  return cobrancas.map(c => {
    const eventos = [...c.eventos];
    for (const e of emails) {
      if (e.empresa !== empresa || e.fluxo?.cobrancaId !== c.id || e.competencia !== c.competencia || e.centavos !== c.centavos || e.vencimento !== c.vencimento) continue;
      for (const t of e.tentativas) {
        if (t.status !== "aceito" || !Number.isFinite(Date.parse(t.data)) || eventos.some(v=>v.id === t.id)) continue;
        const provedor = t.provedor === "sisblink" ? "SISBlink" : "SendGrid";
        eventos.push({id:t.id,tipo:"envio",data:new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(t.data)),registradoEm:t.data,responsavel:`Sistema — ${provedor}`,detalhe:`E-mail aceito pelo ${provedor}. Entrega, leitura e pagamento não confirmados. Protocolo: ${t.messageId || "não informado"}.`});
      }
    }
    return {...c,eventos};
  });
}
