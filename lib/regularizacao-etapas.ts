import type {EmailCobranca} from "./emails-cobranca";
import type {ItemLoteFiscal,LoteEmissaoFiscal} from "./regularizacao-emissao-modelo";

// A conclusão fiscal não comprova a conferência nem o envio das mensagens.
export function emailVinculadoAoItem(lote:LoteEmissaoFiscal,item:ItemLoteFiscal,emails:EmailCobranca[]) {
  const vinculo=item.historicoCobranca;
  if(!vinculo?.emailId||!vinculo.cobrancaId)return undefined;
  const candidatos=emails.filter(e=>e.empresa===lote.empresa&&e.id===vinculo.emailId&&
    e.fluxo?.cobrancaId===vinculo.cobrancaId&&e.regularizacao?.loteId===lote.id&&
    e.regularizacao.recebimentoId===item.recebimentoId);
  return candidatos.length===1?candidatos[0]:undefined;
}

export function retomadaLote(lote:LoteEmissaoFiscal,emails:EmailCobranca[]) {
  const mensagens=lote.itens.map(i=>emailVinculadoAoItem(lote,i,emails));
  const conferidos=mensagens.filter(e=>e?.fluxo?.documentos).length;
  const enviados=mensagens.filter(e=>e?.status==="aceito").length;
  const incertos=mensagens.filter(e=>e?.status==="incerto"||e?.status==="enviando").length;
  const total=lote.itens.length;
  const concluido=total>0&&enviados===total;
  const fiscalConcluido=total>0&&lote.itens.every(i=>i.status==="emitida"||i.status==="homologada");
  const documentosProntos=mensagens.every(e=>e?.fluxo?.documentos&&
    e.anexos.some(a=>a.tipo==="nota")&&e.anexos.some(a=>a.tipo==="xml"));
  const etapa: "emitir"|"documentos"|"emails"=!fiscalConcluido?"emitir":
    lote.configuracao.ambiente==="homologacao"?"documentos":
    concluido||incertos>0||documentosProntos?"emails":"documentos";
  return {etapa,conferidos,enviados,incertos,concluido};
}
