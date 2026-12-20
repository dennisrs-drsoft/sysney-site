"use client";
import { FinanceSelect, FinanceDate } from "../design-system/finance-fields";
import dadosStyles from "./dados-financeiros.module.css";
import {etapasCobranca} from "@/lib/fluxo-cobranca";
import {FinanceNumber,FinanceFilters,useFinanceRows} from "./dados-financeiros";
import {useCallback,useEffect,useState} from "react";
import {LaboratorioEmails,type EditorEmailProps} from "./laboratorio-emails";
import type {EmailCobranca} from "@/lib/emails-cobranca";
import {dataBr,hojeBrasil,moeda,pago,dataValida,type Cobranca,type Plano} from "@/lib/cobrancas";
import {PreparacaoCobrancas} from "./preparacao-cobrancas";
import {filtrarFila,type FiltrosFila} from "@/lib/fila-cobrancas";
import {tiposAviso,type TipoAviso} from "@/lib/avisos-cobranca";
import {useOrdenacaoTabela} from "./ordenacao-tabela";
import {lerRespostaAdmin} from "@/lib/admin-resposta";
import {MensagemAdmin,useConfirmarAdmin} from "./dialogos-admin";
import {AndamentoFila} from "./fluxo-cobranca";
import {fluxoCobranca,type EtapaCobranca} from "@/lib/fluxo-cobranca";
import styles from "./fila-guiada.module.css";
const button="rounded-xl border border-blue-200 bg-white px-4 py-2 text-sm font-bold text-blue-800 disabled:opacity-40";
export function FilaCobrancas(props:EditorEmailProps&{regularizacaoInicial?:boolean}) {
 const confirmar=useConfirmarAdmin();
 const [cobrancas,setCobrancas]=useState<Cobranca[]>([]),[emails,setEmails]=useState<EmailCobranca[]>([]),[planos,setPlanos]=useState<Plano[]>([]);
 const [aberta,setAberta]=useState<EmailCobranca|null>(null),[aviso,setAviso]=useState(""),[ocupado,setOcupado]=useState(false);
 const [carregada,setCarregada]=useState(false);
 const padrao:FiltrosFila={busca:"",situacao:"pendencias",inicio:"",fim:"",data:"vencimento"};
 const [filtros,setFiltros]=useState<FiltrosFila>({...padrao,situacao:props.regularizacaoInicial?"regularizacao":"pendencias"}),[pagina,setPagina]=useState(1),[tamanho,setTamanho]=useState(0),[tipoAviso,setTipoAviso]=useState<TipoAviso>("atraso");
 const [visao,setVisao]=useState<"lista"|"andamento">("lista");
 const [etapaFiltro,setEtapaFiltro]=useState<EtapaCobranca|"">("");
 const hoje=hojeBrasil(),baseFiltrada=filtrarFila(cobrancas,filtros,hoje);
 const originais=new Map(emails.filter(e=>e.fluxo).map(e=>[e.fluxo!.cobrancaId,e]));
 const filtradas=baseFiltrada.filter(c=>!etapaFiltro||fluxoCobranca(originais.get(c.id)).atual.id===etapaFiltro);
 const situacao=(c:Cobranca)=>pago(c)>=c.centavos?"Recebida":dataValida(c.vencimento)&&c.vencimento<hoje?"Em atraso":pago(c)>0?"Pagamento parcial":"Em aberto";
 const ordem=useOrdenacaoTabela(filtradas,[{titulo:"Cliente",valor:c=>c.clienteNome},{titulo:"Referência",valor:c=>c.competencia},{titulo:"Vencimento",valor:c=>c.vencimento},{titulo:"Saldo",valor:c=>Math.max(0,c.centavos-pago(c))},{titulo:"Situação",valor:situacao},{titulo:"Documentos",valor:c=>c.nota},{titulo:"Ações"}],"Vencimento",()=>setPagina(1),c=>c.competencia);
 const {ref:tabelaRef,count:porPagina}=useFinanceRows(114,1,12);
 const limite=tamanho||porPagina;
 const paginas=Math.max(1,Math.ceil(ordem.ordenadas.length/limite)),atual=Math.min(pagina,paginas),linhas=ordem.ordenadas.slice((atual-1)*limite,atual*limite);
 function filtrar<K extends keyof FiltrosFila>(k:K,v:FiltrosFila[K]){setFiltros(f=>({...f,[k]:v}));setPagina(1);}
 const carregar=useCallback(async()=>{
  setOcupado(true);setAviso("");setCarregada(false);
  try {
   const [a,b]=await Promise.all([fetch(`/api/admin/cobrancas?empresa=${props.empresa}`,{cache:"no-store"}),fetch(`/api/admin/emails?empresa=${props.empresa}`,{cache:"no-store"})]);
   const c=await lerRespostaAdmin<{cobrancas:Cobranca[];planos:Plano[];erro?:string}>(a),e=await lerRespostaAdmin<{emails:EmailCobranca[];erro?:string}>(b);
   if(!a.ok||!b.ok)throw new Error(c.erro||e.erro||"Falha ao carregar a fila.");setCobrancas(c.cobrancas);setPlanos(c.planos||[]);setEmails(e.emails);setCarregada(true);
  }catch(e){setAviso(e instanceof Error?`Não foi possível consultar a fila. ${e.message} Atualize a consulta. Nenhuma cobrança foi alterada.`:"Não foi possível consultar a fila. Atualize a consulta. Nenhuma cobrança foi alterada.");}finally{setOcupado(false);}
 },[props.empresa]);
 useEffect(()=>{const id=requestAnimationFrame(()=>void carregar());return()=>cancelAnimationFrame(id);},[carregar]);
 async function preparar(c:Cobranca,emailId?:string){
  setOcupado(true);setAviso("");
  try{const r=await fetch(`/api/admin/emails?empresa=${props.empresa}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({acao:"preparar-cobranca",cobrancaId:c.id,emailId})});const d=await lerRespostaAdmin<{email:EmailCobranca;erro?:string}>(r,true);if(!r.ok)throw new Error(d.erro);setAberta(d.email);}catch(e){setAviso(e instanceof Error?e.message:"Falha ao preparar.");}finally{setOcupado(false);}
 }
 async function avisoPagamento(c:Cobranca,e:EmailCobranca){
  if(!await confirmar({titulo:`Preparar ${tiposAviso[tipoAviso].toLowerCase()}?`,subtitulo:"Reutilizar a cobrança, sem nova emissão",descricao:"Será criado um rascunho com os PDFs existentes e o saldo atualizado. Você poderá conferir, ajustar o texto e aprovar antes de enviar. Se o pagamento já ocorreu, a mensagem orientará a desconsiderar o aviso e enviar o comprovante.",confirmar:"Preparar para revisão",detalhes:[{rotulo:"Cliente",valor:c.clienteNome},{rotulo:"Saldo",valor:moeda(Math.max(0,c.centavos-pago(c)))},{rotulo:"Vencimento",valor:dataBr(c.vencimento)},{rotulo:"Cópia oculta",valor:"drsoft.log@gmail.com"}],observacao:"Preparar não envia e-mail, não gera juros e não interrompe serviços."}))return;
  setOcupado(true);setAviso("");
  try{const r=await fetch(`/api/admin/emails?empresa=${props.empresa}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({acao:"preparar-aviso",cobrancaId:c.id,origemId:e.id,tipo:tipoAviso})});const d=await lerRespostaAdmin<{email:EmailCobranca;erro?:string}>(r,true);if(!r.ok)throw Error(d.erro);setAberta(d.email);}catch(err){setAviso(err instanceof Error?err.message:"Não foi possível preparar o aviso.");}finally{setOcupado(false);}
 }
 if(aberta)return <section className="space-y-4"><button className={button} onClick={async()=>{if(await confirmar({titulo:"Voltar à fila de cobranças?",subtitulo:"Confira se salvou as alterações da mensagem",descricao:"As alterações não salvas não serão mantidas ao sair do editor. Os documentos já emitidos e os dados salvos da cobrança serão preservados.",confirmar:"Voltar à fila",cancelar:"Continuar revisando",detalhes:[{rotulo:"Cliente",valor:aberta.cliente},{rotulo:"Referência",valor:aberta.competencia.split("-").reverse().join("/")}]})){setAberta(null);void carregar();}}}>← Voltar à fila</button><LaboratorioEmails {...props} inicial={aberta} key={aberta.id}/></section>;
 return <section className={`${dadosStyles.queue} space-y-5`}>
 <details className={dadosStyles.shortcuts}><summary>PIX recebidos e preparação de recorrências</summary> <PreparacaoCobrancas key={props.empresa} empresa={props.empresa} planos={planos} emails={emails} atualizar={carregar} abrir={id=>{const e=emails.find(e=>e.id===id);if(e)setAberta(e);else setAviso("Atualize a fila para abrir o rascunho preparado. Nenhum documento foi emitido.");}}/></details>
 <header className={styles.heading}><details className={dadosStyles.queueHelp}><summary>Como funciona a fila</summary><div><h2>Organize cada cobrança até o envio</h2><p>Acompanhe a próxima etapa, resolva as pendências e abra a cobrança para conferir os documentos e a mensagem.</p></div></details><dl className={styles.metrics}>{[{titulo:"Em aberto",valor:cobrancas.filter(c=>pago(c)<c.centavos).length},{titulo:"Em atraso",valor:cobrancas.filter(c=>pago(c)<c.centavos&&dataValida(c.vencimento)&&c.vencimento<hoje).length},{titulo:"Recebidas",valor:cobrancas.filter(c=>pago(c)>=c.centavos).length}].map(x=><div key={x.titulo}><dt>{x.titulo}</dt><dd>{carregada?<FinanceNumber valor={x.valor} dinheiro={false}/>:"—"}</dd></div>)}</dl></header>
 <nav className={dadosStyles.tabs} aria-label="Visões da fila"><button aria-pressed={visao==='lista'} onClick={()=>setVisao('lista')}>Lista de cobranças</button><button aria-pressed={visao==='andamento'} onClick={()=>setVisao('andamento')}>Andamento por etapa</button></nav>
 <div className="flex justify-end"><button className={button} disabled={ocupado} onClick={()=>void carregar()}>{ocupado?"Consultando fila…":"Atualizar consulta da fila"}</button></div>
 <MensagemAdmin mensagem={aviso} aoFechar={()=>setAviso("")} titulo="Consulta da fila indisponível" subtitulo="Dados preservados · nenhuma operação financeira realizada" tom="erro" acao={()=>void carregar()} rotuloAcao="Atualizar fila"/>
 {visao==='andamento'&&<> {carregada?<AndamentoFila emails={baseFiltrada.map(c=>originais.get(c.id))} selecionada={etapaFiltro} aoSelecionar={v=>{setEtapaFiltro(v);setPagina(1);setVisao("lista");}}/>:<p className={styles.loading} role="status">{ocupado?"Consultando o andamento das cobranças…":"Consulta não concluída. Atualize a fila para conferir o andamento e os valores."}</p>}</>}
 {etapaFiltro&&<div className={dadosStyles.selection}><span>Etapa: {etapasCobranca.find(e=>e.id===etapaFiltro)?.titulo||etapaFiltro}</span><button type="button" onClick={()=>{setEtapaFiltro("");setPagina(1);}}>Todas as etapas</button></div>}
 <div hidden={visao!=='lista'} className={dadosStyles.queueList}>
 <FinanceFilters sempreRecolhido titulo="Cliente, situação e período"> <section aria-label="Filtros da fila" className="rounded-2xl border border-slate-200 bg-white p-5">
 <h2 className={styles.filterHeading}>Localizar cobranças</h2><div className={`${styles.filtersGrid} grid gap-4 md:grid-cols-2 xl:grid-cols-3`}><label className="text-sm font-semibold"><span>Buscar cliente, serviço ou documento</span><input className="mt-1 w-full rounded-lg border border-slate-300 p-2" value={filtros.busca} onChange={e=>filtrar("busca",e.target.value)} placeholder="Ex.: TFSeven, 928, suporte"/></label>
 <label className="text-sm font-semibold"><span>Situação</span><FinanceSelect label="Situação" value={filtros.situacao} onValueChange={novoValor => filtrar("situacao",novoValor)}><option value="pendencias">Pendências financeiras e documentais</option><option value="pix-recebido">PIX recebidos — documentos pendentes</option><option value="abertas">A receber</option><option value="atrasadas">Em atraso</option><option value="parciais">Pagamento parcial</option><option value="pagas">Recebidas</option><option value="regularizacao">Regularizações pagas</option><option value="todas">Todas</option></FinanceSelect></label>
 <label className="text-sm font-semibold"><span>Filtrar período por</span><FinanceSelect label="Filtrar período por" value={filtros.data} onValueChange={novoValor => filtrar("data",novoValor as FiltrosFila["data"])}><option value="vencimento">Vencimento</option><option value="competencia">Competência (primeiro dia do mês)</option><option value="envioPrevisto">Preparação prevista</option></FinanceSelect></label>
 <label className="text-sm font-semibold"><span>Data inicial</span><FinanceDate label="Data inicial" type="date" value={filtros.inicio} onValueChange={novoValor => filtrar("inicio",novoValor)}/></label><label className="text-sm font-semibold"><span>Data final</span><FinanceDate label="Data final" type="date" value={filtros.fim} onValueChange={novoValor => filtrar("fim",novoValor)}/></label>
 <label className="text-sm font-semibold"><span>Tipo de aviso para preparar</span><FinanceSelect label="Tipo de aviso para preparar" value={tipoAviso} onValueChange={novoValor => setTipoAviso(novoValor as TipoAviso)}>{Object.entries(tiposAviso).map(([v,n])=><option key={v} value={v}>{n}</option>)}</FinanceSelect></label></div>
 <div className="mt-4 flex flex-wrap gap-2"><button className={button} disabled={ocupado} onClick={()=>void carregar()}>{ocupado?"Carregando…":"Atualizar fila"}</button><button className={button} onClick={()=>{setFiltros(padrao);setEtapaFiltro("");setPagina(1);ordem.restaurar();}}>Limpar filtros e restaurar ordem</button></div>
 <p className="mt-3 text-xs text-slate-500">Ordenação padrão: vencimento decrescente. Clique nos títulos para mudar. Sem data conhecida, a cobrança fica no final. Cópia oculta dos avisos: drsoft.log@gmail.com.</p>
 {filtros.inicio&&filtros.fim&&filtros.inicio>filtros.fim&&<p className="mt-2 text-sm text-red-700">A data inicial precisa ser anterior ou igual à final.</p>}
 </section>
 </FinanceFilters>
 <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
 <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4"><p className="text-sm font-semibold">{carregada?`${filtradas.length} cobrança(s) · Saldo ${moeda(filtradas.reduce((s,c)=>s+Math.max(0,c.centavos-pago(c)),0))}`:ocupado?"Consultando cobranças…":"Dados ainda não disponíveis nesta consulta."}</p><label className="text-sm"><span className={dadosStyles.pageSizeLabel}>Por página</span> <FinanceSelect label="Por página" value={tamanho} onValueChange={novoValor => {setTamanho(Number(novoValor));setPagina(1);}}><option value={0}>Automático ({porPagina})</option>{[10,20,50].map(n=><option key={n}>{n}</option>)}</FinanceSelect></label></div>
 <div ref={tabelaRef} className={styles.tableContainer}><table className={styles.table}><thead className="bg-slate-50 text-xs text-slate-600"><tr>{ordem.cabecalhos}</tr></thead><tbody>
 {linhas.map(c=>{
 const e=originais.get(c.id),avisos=emails.filter(x=>x.aviso?.cobrancaId===c.id).sort((a,b)=>b.atualizadoEm.localeCompare(a.atualizadoEm));
 const saldo=Math.max(0,c.centavos-pago(c));
 const processo=fluxoCobranca(e);
 const etapa=e?(processo.enviado?"Envio aceito pelo provedor":processo.incerto?"Conferir resultado do envio":processo.emitindo?"Consultar emissão em andamento":`Próxima etapa: ${processo.atual.titulo.toLowerCase()}`):"Sem e-mail preparado";
 const candidatos=emails.filter(x=>!x.fluxo&&!x.aviso&&["rascunho","revisado"].includes(x.status)&&x.competencia===c.competencia&&x.centavos===c.centavos&&x.vencimento===c.vencimento);
 return <tr key={c.id} className="border-t border-slate-100 align-top hover:bg-blue-50/30">
 <td data-label="Cliente" className="px-3 py-4"><p className="font-bold text-slate-900">{c.clienteNome}</p>{c.regularizacao&&<p className="mt-2 text-xs font-semibold text-emerald-800">Regularização · PIX recebido em {dataBr(c.regularizacao.dataPagamento)} · nota emitida em {dataBr(c.regularizacao.emissaoFiscal)}</p>}<p className="mt-1 max-w-md text-xs text-slate-500">{c.descricao}</p></td>
 <td data-label="Referência" className="px-3 py-4">{c.competencia.split("-").reverse().join("/")}</td><td data-label="Vencimento" className="px-3 py-4">{dataBr(c.vencimento)}</td>
 <td data-label="Saldo / total" className={styles.amount}><p className="font-bold">{moeda(saldo)}</p><p className="mt-1 text-xs text-slate-500">Total {moeda(c.centavos)}</p>{pago(c)>0&&<p className="text-xs text-emerald-700">Recebido {moeda(pago(c))}</p>}</td>
 <td data-label="Situação / processo" className="px-3 py-4"><span className={saldo===0?"rounded-full bg-emerald-50 px-2 py-1 text-emerald-700":"rounded-full bg-amber-50 px-2 py-1 text-amber-800"}>{situacao(c)}</span><p className={styles.nextText}>{e?etapa:"Preparar dados da cobrança"}</p><div className={styles.process} aria-label={`${processo.concluidasTotal} de 5 etapas concluídas. Próxima: ${processo.atual.titulo}`} role="img">{processo.concluidas.map((ok,i)=><i key={i} data-state={ok?"done":i===processo.indice?"current":"waiting"}/>)}</div></td>
 <td data-label="Documentos" className={styles.doc}>NFS-e {c.nota||e?.fluxo?.nota||"pendente"}<p className="mt-1 text-xs text-slate-500">{c.regularizacao?"PIX já recebido · PDF e XML":e?.formaPagamento==="deposito"?"Depósito/Transferência — sem boleto":e?.formaPagamento==="pix"?"PIX — sem boleto":c.boleto?("Boleto "+c.boleto):"Boleto não informado"}</p></td>
 <td data-label="Próxima ação"><div className="space-y-2">
 {e?<button className={`${button} ${styles.mainAction}`} disabled={ocupado} onClick={()=>setAberta(e)}>{processo.acao}</button>:candidatos.length>0?candidatos.map(d=><button key={d.id} className={button} disabled={ocupado} onClick={async()=>{if(await confirmar({titulo:"Vincular rascunho à cobrança?",subtitulo:"Confira a identidade do cliente",descricao:"Datas e valores coincidem, mas confirme que este rascunho pertence ao cliente. A aprovação anterior será revogada.",confirmar:"Vincular e revisar",detalhes:[{rotulo:"Cliente",valor:c.clienteNome},{rotulo:"Rascunho",valor:d.cliente}],observacao:"Nenhum documento ou e-mail será emitido."}))void preparar(c,d.id);}}>Usar rascunho: {d.cliente}</button>):<button className={button} disabled={ocupado} onClick={()=>void preparar(c)}>{saldo===0?"Abrir histórico para revisão":"Preparar para revisão"}</button>}
 {e?.status==="aceito"&&saldo>0&&<button className={button} disabled={ocupado} onClick={()=>void avisoPagamento(c,e)}>Preparar aviso / reenvio</button>}
 {avisos.length>0&&<label className="block text-xs font-semibold">Histórico de avisos ({avisos.length})<FinanceSelect label="Histórico de avisos ( )" value="" onValueChange={novoValor => {const escolhido=avisos.find(x=>x.id===novoValor);if(escolhido)setAberta(escolhido);}}><option value="">Selecionar aviso para consultar</option>{avisos.map(a=><option key={a.id} value={a.id}>{tiposAviso[a.aviso!.tipo]} · {dataBr(a.aviso!.data)} · {a.status==="aceito"?"Aceito pelo provedor":a.status==="revisado"?"Aprovado":a.status==="rascunho"?"Rascunho":"Conferir resultado"}</option>)}</FinanceSelect></label>}
 </div></td></tr>;
 })}</tbody></table></div>
 {ocupado&&<p className={styles.loading} role="status">Consultando cobranças e documentos…</p>}
 {carregada&&!ocupado&&linhas.length===0&&<p className="p-8 text-center text-slate-500">{cobrancas.length?"Nenhuma cobrança corresponde aos filtros.":"Nenhuma cobrança prevista. Cadastre em Acompanhamento."}</p>}
 <nav aria-label="Paginação das cobranças" className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-4"><span className="text-sm text-slate-500">Página {atual} de {paginas}</span><div className="flex gap-2"><button className={button} disabled={atual===1} onClick={()=>setPagina(1)}>Primeira</button><button className={button} disabled={atual===1} onClick={()=>setPagina(atual-1)}>Anterior</button><button className={button} disabled={atual===paginas} onClick={()=>setPagina(atual+1)}>Próxima</button><button className={button} disabled={atual===paginas} onClick={()=>setPagina(paginas)}>Última</button></div></nav>
 </section></div></section>;
}
