"use client";

import filterStyles from "../design-system/filter-fields.module.css";
import { FilterDate, FilterSelect } from "../design-system/filter-fields";
import { useCallback, useEffect, useState } from "react";
import { SincronizacaoInter } from "./sincronizacao-inter";
import { hojeBrasil, dataBr, moeda, type Cobranca, type Plano } from "@/lib/cobrancas";
import { lerRespostaAdmin } from "@/lib/admin-resposta";
import { consolidarFinanceiro, filtrarFinanceiro, resumoFinanceiro, nomesEstados, type EmailFinanceiro, type EstadoFinanceiro, type RegistroInter, type NotaFinanceira, type FiltroFinanceiro } from "@/lib/visao-financeira";
import { MensagemAdmin, useConfirmarAdmin } from "./dialogos-admin";
import { ResultadosDashboard } from "./resultados-dashboard";
import dadosStyles from "./dados-financeiros.module.css";
import { FinanceStats, FinancePager, FinanceLoading, FinanceNumber, useFinanceRows } from "./dados-financeiros";

import { RelatoriosFinanceiros } from "./relatorios-financeiros";
import { FaturamentoFiscal } from "./faturamento-fiscal";
import { useOrdenacaoTabela } from "./ordenacao-tabela";

type Destino = "cobrancas" | "acompanhamento" | "historico-inter" | "historico-fiscal";
type Dados = { cobrancas: Cobranca[]; planos: Plano[]; banco: RegistroInter[]; emails: EmailFinanceiro[]; notas: NotaFinanceira[] };
const botao = "rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-blue-800 transition hover:border-blue-300 hover:bg-blue-50 disabled:opacity-50";
const painel = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6";
const tons: Record<EstadoFinanceiro, string> = { previsto: "bg-slate-100 text-slate-600", aberto: "bg-blue-50 text-blue-700", atrasado: "bg-red-50 text-red-700", parcial: "bg-amber-50 text-amber-800", pago: "bg-emerald-50 text-emerald-700", cancelado: "bg-slate-100 text-slate-500", expirado: "bg-slate-100 text-slate-500", conferir: "bg-amber-50 text-amber-800" };

export function VisaoFinanceira({ empresa, navegar, modo = "carteira" }: { modo?: "carteira" | "resultados"; empresa: "sysney" | "drsoft"; navegar: (destino: Destino) => void }) {
  const [dados, setDados] = useState<Dados | null>(null);
  const [carga, setCarga] = useState(0);
  const [fontes, setFontes] = useState(0);
  const {ref: tabelaRef, count: linhasPorPagina} = useFinanceRows(98, 1, 12);
  const recarregarBanco=useCallback(()=>setCarga(v=>v+1),[]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [erroPeriodo, setErroPeriodo] = useState("");
  function validarPeriodo(de: string, ate: string) {
    if (de && ate && de > ate) setErroPeriodo("A data inicial deve ser igual ou anterior à data final. Ajuste o período para consultar e comparar.");
  }

  const [ajuda, setAjuda] = useState(false);
  const [filtrosAbertos,setFiltrosAbertos]=useState(false);
  const [cruzando,setCruzando]=useState(false),[resultadoVinculos,setResultadoVinculos]=useState("");
  const confirmar=useConfirmarAdmin();
  async function cruzarNotas(){
    if(cruzando)return;
    if(!await confirmar({titulo:"Vincular notas ao histórico",subtitulo:"Somente documentos já emitidos e importados",descricao:"O sistema cruza referência explícita da nota, documento do cliente, valor e data fiscal. Casos ambíguos permanecem sem vínculo. Não haverá emissão, cancelamento ou envio de e-mail.",confirmar:"Cruzar histórico"}))return;
    setCruzando(true);
    try{const r=await fetch(`/api/admin/historico-inter?empresa=${empresa}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({acao:"cruzar-notas"}),signal:AbortSignal.timeout(45000)});const d=await lerRespostaAdmin<{vinculadas:number;confirmadas:number;semVinculo:number;erro?:string}>(r);if(!r.ok)throw Error(d.erro||"Não foi possível cruzar as notas.");setResultadoVinculos(`${d.vinculadas} novo(s) vínculo(s); ${d.confirmadas} associação(ões) confirmada(s). ${d.semVinculo} registro(s) sem associação segura — incluindo cancelados e documentos sem correspondência.`);setCarga(v=>v+1);}catch(e){setErro(e instanceof Error?e.message:"Conciliação indisponível.");}finally{setCruzando(false);}
  }
  const [inicio, setInicio] = useState("");
  const [fim, setFim] = useState("");
  const [por, setPor] = useState<FiltroFinanceiro["por"]>("vencimento");
  const [aba, setAba] = useState<"carteira" | "analises" | "fiscal" | "resultados">("carteira");
  const [estado, setEstado] = useState("");
  const [nota, setNota] = useState<NonNullable<FiltroFinanceiro["nota"]>>("");
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(1);
  const hoje = hojeBrasil();
  // Inclui previsão do próximo mês sem alterar ou emitir nenhuma cobrança.
  const horizonte = new Date(Date.UTC(Number(hoje.slice(0, 4)), Number(hoje.slice(5, 7)), 1)).toISOString().slice(0, 7);
  const mesFinal = fim.slice(0, 7);
  const ate = mesFinal > horizonte ? mesFinal : horizonte;
  useEffect(() => {
    const controller = new AbortController();
    async function ler<T>(url: string): Promise<T> {
      const resposta = await fetch(url, { cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(45000)]) });
      const resultado = await lerRespostaAdmin<T & { erro?: string }>(resposta);
      if (!resposta.ok) throw new Error(resultado.erro || "Não foi possível carregar a visão financeira.");
      if (!controller.signal.aborted) setFontes(v => v + 1);
      return resultado;
    }
    async function carregar() {
      setCarregando(true);
      setFontes(0);
      try {
        const [carteira, historico, mensagens, fiscal] = await Promise.all([
          ler<{ cobrancas: Cobranca[]; planos: Plano[] }>(`/api/admin/cobrancas?empresa=${empresa}&mes=${ate}`),
          ler<{ cobrancas: RegistroInter[] }>(`/api/admin/historico-inter?empresa=${empresa}`),
          ler<{ emails: EmailFinanceiro[] }>(`/api/admin/emails?empresa=${empresa}&resumo=financeiro`),
          ler<{ notas: NotaFinanceira[] }>(`/api/admin/nfse?empresa=${empresa}&historico=1`),
        ]);
        if (!controller.signal.aborted) { setDados({ ...carteira, banco: historico.cobrancas, emails: mensagens.emails, notas: fiscal.notas }); setErro(""); }
      } catch (e) {
        if (!controller.signal.aborted) { setDados(null); setErro(e instanceof Error && e.name === "TimeoutError" ? "A consulta demorou mais que o esperado. Atualize o painel para tentar novamente." : e instanceof Error ? e.message : "Não foi possível carregar os dados."); }
      } finally { if (!controller.signal.aborted) setCarregando(false); }
    }
    void carregar();
    return () => controller.abort();
  }, [empresa, ate, carga]);

  const linhas = dados ? consolidarFinanceiro(dados.cobrancas, dados.planos, dados.banco, dados.emails, hoje, dados.notas) : [];
  const filtro = { inicio, fim, por, estado, busca, nota };
  const filtradas = filtrarFinanceiro(linhas, filtro);
  const resumo = resumoFinanceiro(filtradas, hoje);
  const { ordenadas, cabecalhos, restaurar } = useOrdenacaoTabela(filtradas, [
    { titulo: "Cliente / origem", valor: r => r.cliente }, { titulo: "Competência", valor: r => r.competencia },
    { titulo: "Vencimento", valor: r => r.vencimento }, { titulo: "Documentos", valor: r => r.nota || r.boleto },
    { titulo: "Valor / saldo", valor: r => r.centavos }, { titulo: "Situação / envio", valor: r => nomesEstados[r.estado] },
  ], "Vencimento", () => setPagina(1), r => `${r.emissaoNota || r.emissao} ${r.nota}`);
  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / linhasPorPagina));
  const paginaAtual = Math.min(pagina, totalPaginas);
  const visiveis = ordenadas.slice((paginaAtual - 1) * linhasPorPagina, paginaAtual * linhasPorPagina);
  const consultas = dados?.banco.map(b => b.consultadoEm).filter(Boolean).sort() || [];
  const ultimaConsulta = consultas.at(-1);
  const primeiraConsulta = consultas[0];
  const dataConsulta = (v: string) => Number.isFinite(Date.parse(v)) ? new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(new Date(v)) : "não informada";
  const pendencias = carregando ? [] : filtradas.filter(r => r.origem !== "inter" && !r.envio && ["previsto", "aberto", "atrasado", "parcial"].includes(r.estado));
  const proximas = carregando ? [] : filtradas.filter(r => ["aberto", "atrasado", "parcial"].includes(r.estado) && r.vencimento >= hoje).sort((a, b) => a.vencimento.localeCompare(b.vencimento)).slice(0, 4);
  function limpar() { setInicio(""); setFim(""); setEstado(""); setNota(""); setBusca(""); setPor("vencimento"); setPagina(1); }
  function periodoRapido(tipo: "mes" | "ano" | "completo" | "todos") {
    setPagina(1);
    if(tipo === "todos"){setInicio("");setFim("");return;}
    setInicio(tipo === "mes" ? `${hoje.slice(0, 7)}-01` : `${hoje.slice(0, 4)}-01-01`);
    setFim(tipo === "mes" ? new Date(Date.UTC(Number(hoje.slice(0,4)),Number(hoje.slice(5,7)),0)).toISOString().slice(0,10) : tipo === "completo" ? `${hoje.slice(0,4)}-12-31` : hoje);
  }

  if (modo === "resultados") return <ResultadosDashboard key={empresa} linhas={linhas} hoje={hoje} carregando={carregando} concluidas={fontes} erro={erro} atualizar={() => setCarga(v => v + 1)} navegar={navegar}/>;

  return <div className="space-y-5" data-finance-view="carteira">
    {carregando && <FinanceLoading concluidas={fontes}/>}

    <section data-wallet-filter className={painel} aria-label="Filtros financeiros">
      <div className={dadosStyles.walletFilters}>
        {!filtrosAbertos&&<label className={filterStyles.field}><span>Cliente, documento, nota ou boleto</span><input className={filterStyles.trigger} placeholder="Buscar na carteira…" value={busca} onChange={e=>{setBusca(e.target.value);setPagina(1);}}/></label>}
        <button type="button" className={botao} aria-expanded={filtrosAbertos} onClick={()=>setFiltrosAbertos(v=>!v)}>{filtrosAbertos?'Fechar filtros':'Período, situação e vínculo'}</button>
        <button type="button" className={botao} disabled={carregando} onClick={()=>setCarga(v=>v+1)}>{carregando?'Atualizando…':'Atualizar painel'}</button>
      </div>
      {!filtrosAbertos&&(inicio||fim||estado||nota)&&<div className={dadosStyles.selection}><span>{inicio?dataBr(inicio):'Início do histórico'} a {fim?dataBr(fim):'fim do histórico'} · {estado?nomesEstados[estado as EstadoFinanceiro]:'Todas as situações'}{nota==='sem-vinculo'?' · NFS-e não vinculada':nota==='vinculada'?' · NFS-e vinculada':''}</span><button type="button" onClick={limpar}>Limpar</button></div>}
      {filtrosAbertos&&<div className="mt-3">
      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        <FilterSelect label="Data de referência" value={por} options={[
          { value: "vencimento", label: "Vencimento" },
          { value: "competencia", label: "Competência do serviço" },
          { value: "emissao", label: "Emissão do boleto / registro de documentos" },
          { value: "pagamento", label: "Baixa / pagamento registrado" },
        ]} onChange={valor => { setPor(valor as typeof por); setPagina(1); }} />
        <FilterDate label="Data inicial" value={inicio} onChange={valor => { setInicio(valor); setPagina(1); validarPeriodo(valor, fim); }} />
        <FilterDate label="Data final (incluída)" value={fim} onChange={valor => { setFim(valor); setPagina(1); validarPeriodo(inicio, valor); }} />
        <FilterSelect label="Situação" value={estado} options={[{ value: "", label: "Todas as situações" }, ...Object.entries(nomesEstados).map(([value, label]) => ({ value, label }))]} onChange={valor => { setEstado(valor); setPagina(1); }} />
        <FilterSelect label="Vínculo com NFS-e" value={nota} options={[
          { value: "", label: "Todas as cobranças" },
          { value: "sem-vinculo", label: "NFS-e não vinculada" },
          { value: "vinculada", label: "NFS-e vinculada" },
        ]} onChange={valor => { setNota(valor as typeof nota); setPagina(1); }} />
        <label className={filterStyles.field}><span>Cliente, documento, nota ou boleto</span><input className={filterStyles.trigger} placeholder="Buscar na carteira…" value={busca} onChange={e => { setBusca(e.target.value); setPagina(1); }} /></label>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">{[["mes","Este mês"],["ano","Ano até hoje"],["completo","Ano completo"],["todos","Todo o histórico"]].map(([tipo,nome])=><button key={tipo} className={botao} onClick={()=>periodoRapido(tipo as Parameters<typeof periodoRapido>[0])}>{nome}</button>)}</div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-slate-500">{inicio || fim ? `${inicio ? dataBr(inicio) : "Início do histórico"} a ${fim ? dataBr(fim) : "Fim do histórico salvo"}` : "Todo o histórico salvo"} · Previsões até {ate.split("-").reverse().join("/")} · Indicadores seguem os filtros.</p><div className="flex gap-2"><button className={botao} onClick={limpar}>Limpar filtros</button><button className={botao} disabled={carregando} onClick={() => setCarga(v => v + 1)}>{carregando ? "Carregando…" : "Atualizar painel"}</button></div></div>
      {por === "competencia" && <p className="mt-3 text-xs text-amber-800">O Inter não informa a competência do serviço. Registros exclusivamente bancários não aparecem neste filtro por período; use vencimento. A competência é mensal: todos os meses abrangidos pelo intervalo são incluídos.</p>}
      {por === "pagamento" && <p className="mt-3 text-xs text-amber-800">Este filtro exige uma data de quitação registrada. No Inter é a data da baixa, que pode diferir do dia em que o cliente pagou; parciais sem quitação completa não aparecem.</p>}
      </div>}
    </section>

    <details className={dadosStyles.shortcuts}><summary>Fontes, atalhos e próximos vencimentos</summary>    <details className={dadosStyles.shortcuts}><summary>Atalhos e orientação da carteira</summary>    <section className="rounded-2xl bg-[#071b30] p-6 text-white sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-300">Visão financeira · {empresa.toUpperCase()}</p>
          <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">Sua carteira, com clareza.</h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">Acompanhe o que foi emitido, o que está previsto e os pagamentos registrados. Cada empresa mantém sua própria carteira.</p></div>
        <button className="rounded-xl border border-white/20 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10" onClick={() => setAjuda(true)}>Como ler este painel</button>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <button className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500" onClick={() => navegar("cobrancas")}>Abrir fila de cobranças →</button>
        <button className="rounded-xl bg-white/10 px-5 py-3 text-sm font-semibold hover:bg-white/15" onClick={() => navegar("acompanhamento")}>Gerenciar recorrências</button>
        <button className="rounded-xl bg-white/10 px-5 py-3 text-sm font-semibold hover:bg-white/15" onClick={() => navegar("historico-fiscal")}>Notas antigas / XML</button>
        {<button className="rounded-xl bg-white/10 px-5 py-3 text-sm font-semibold hover:bg-white/15 disabled:opacity-50" disabled={cruzando} onClick={()=>void cruzarNotas()}>{cruzando?"Cruzando documentos…":"Vincular notas ao histórico"}</button>}
      </div>
    </section>

    </details>
    <SincronizacaoInter key={empresa} empresa={empresa} aoAtualizar={recarregarBanco}/>
    <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-xs leading-5 text-blue-900">
      {ultimaConsulta ? <>Inter: dados salvos entre {dataConsulta(primeiraConsulta!)} e {dataConsulta(ultimaConsulta)} (horário de Brasília). Situações bancárias podem ter mudado desde a consulta. </> : <>Nenhum histórico do Inter disponível nesta empresa. </>}
      Atualizar o painel relê a base; não consulta o banco nem emite documentos. Recebimentos usam o valor recebido informado pelo Inter quando disponível; na ausência dele, usam o nominal. O painel não substitui o extrato bancário.
    </div>
<details className={dadosStyles.shortcuts}><summary>Próximos vencimentos e pendências de envio</summary><div className="grid gap-5 xl:grid-cols-2">
      <section className={painel}><div className="flex items-start justify-between gap-3"><div><h3 className="font-bold text-slate-900">Próximos vencimentos</h3><p className="mt-1 text-xs text-slate-500">Somente documentos emitidos · valores do filtro atual</p></div><span className="rounded-lg bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">A receber</span></div>
        <div className="my-5 grid grid-cols-3 divide-x divide-slate-100">{[["Hoje", resumo.hoje], ["Até 7 dias", resumo.sete], ["Até 30 dias", resumo.trinta]].map(([nome, valor]) => <div key={nome} className="px-2 first:pl-0"><p className="text-xs text-slate-500">{nome}</p><p className="mt-2 text-sm font-bold text-slate-900">{dados && !carregando ? moeda(Number(valor)) : "—"}</p></div>)}</div>
        <p className="mb-3 text-xs text-slate-400">Janelas acumuladas; não somar entre si.</p>
        {proximas.map(r => <div key={r.id} className="flex items-center justify-between gap-3 border-t border-slate-100 py-3"><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{r.cliente}</p><p className="mt-1 text-xs text-slate-500">{dataBr(r.vencimento)} · {r.origem === "inter" ? "Histórico Inter" : `NFS-e ${r.nota || "não registrada"}`}</p></div><span className="shrink-0 text-sm font-bold text-blue-800">{moeda(r.saldo)}</span></div>)}
        {!proximas.length && <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">{carregando ? "Consultando dados…" : !dados ? "Dados indisponíveis; tente atualizar." : "Nenhum vencimento futuro neste filtro."}</p>}
      </section>
      <section className={painel}><h3 className="font-bold text-slate-900">O que precisa da sua atenção</h3><p className="mt-1 text-xs text-slate-500">Revisão antes de emitir ou enviar · sem ações automáticas</p>
        <div className="my-5 flex items-center justify-between rounded-xl bg-blue-50 p-4"><div><p className="text-2xl font-bold text-blue-800">{dados && !carregando ? resumo.pendentes : "—"}</p><p className="mt-1 text-xs text-blue-800">Cobranças do sistema ainda sem envio aceito</p></div><button className={botao} onClick={() => navegar("cobrancas")}>Revisar fila</button></div>
        {pendencias.slice(0, 4).map(r => <div key={r.id} className="border-t border-slate-100 py-3"><p className="text-sm font-semibold text-slate-800">{r.cliente}</p><p className="mt-1 text-xs text-slate-500">{r.competencia.split("-").reverse().join("/")} · {r.etapa}</p></div>)}
        {!pendencias.length && <p className="text-sm text-slate-500">{carregando ? "Consultando pendências…" : !dados ? "Não foi possível verificar as pendências." : "Nenhuma pendência de envio neste filtro."}</p>}
      </section>
    </div>

    </details><details className={dadosStyles.shortcuts}><summary>Como ordenar e interpretar a carteira</summary>      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-bold text-slate-900">Carteira de cobranças</h3><p className="mt-1 text-xs text-slate-500">{filtradas.length} registro(s) · Sistema + histórico do Inter · Competência bancária não é presumida</p></div><button className={botao} onClick={() => navegar("historico-inter")}>Histórico do Inter</button></div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500"><p>Clique nos títulos para ordenar · Valores não informados ficam ao final · Valor / saldo ordena pelo valor total.</p><button type="button" className="font-semibold text-blue-700 hover:underline" onClick={restaurar}>Restaurar vencimento decrescente</button></div>
</details>
    </details>
    {resumo.conferir > 0 && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><p>{resumo.conferir} registro(s) precisam de conferência de vínculo ou situação e estão fora dos totais.</p><button className={botao} onClick={() => { setEstado("conferir"); setPagina(1); }}>Ver registros</button></div>}

    {aba==="carteira"&&<FinanceStats recolherNoCelular carregando={carregando}>
      {[
        ["A receber", resumo.receber, "Saldo de cobranças emitidas em aberto", "text-blue-700"],
        ["Recebimentos registrados", resumo.recebido, "Pagamentos manuais + histórico bancário", "text-emerald-700"],
        ["Vencidas", resumo.vencido, "Parte do saldo a receber; não somar novamente", "text-red-700"],
        ["Cobranças previstas", resumo.previsto, "Projeções separadas; ainda não emitidas", "text-slate-900"],
      ].map(([titulo, valor, legenda, tom]) => <article key={titulo} className={painel}><p className="text-xs font-semibold text-slate-500">{titulo}</p><p className={`mt-3 text-2xl font-bold tracking-tight ${tom}`}>{carregando ? "…" : dados ? <FinanceNumber valor={Number(valor)}/> : "—"}</p><p className="mt-2 text-xs leading-5 text-slate-500">{legenda}</p></article>)}
    </FinanceStats>}

    <div role="group" aria-label="Visão do painel" className={`${dadosStyles.tabs} ${dadosStyles.walletTabs}`}><button className={`${botao} ${aba==="resultados"?"bg-blue-50 ring-2 ring-blue-500/20":""}`} aria-pressed={aba==="resultados"} onClick={()=>setAba("resultados")}>Resultados</button><button className={`${botao} ${aba==="carteira"?"bg-blue-50 ring-2 ring-blue-500/20":""}`} aria-pressed={aba==="carteira"} onClick={()=>setAba("carteira")}>Carteira</button><button className={`${botao} ${aba==="analises"?"bg-blue-50 ring-2 ring-blue-500/20":""}`} aria-pressed={aba==="analises"} onClick={()=>setAba("analises")}>Comparativos</button><button className={`${botao} ${aba==="fiscal"?"bg-blue-50 ring-2 ring-blue-500/20":""}`} aria-pressed={aba==="fiscal"} onClick={()=>setAba("fiscal")}>Fiscal</button></div>
    {aba==="resultados" && (dados && !carregando ? <ResultadosDashboard linhas={linhas} hoje={hoje} navegar={navegar}/> : <p className={painel}>{carregando?"Carregando resultados…":"Resultados indisponíveis. Atualize o painel."}</p>)}
    {aba==="fiscal" && (dados && !carregando ? <FaturamentoFiscal notas={dados.notas} inicio={inicio} fim={fim} busca={busca} empresa={empresa}/> : <p className={painel}>{carregando?"Carregando notas fiscais…":"Notas indisponíveis. Atualize o painel."}</p>)}
    {aba==="analises" && (dados && !carregando ? <RelatoriosFinanceiros linhas={linhas} filtradas={filtradas} filtro={filtro} hoje={hoje} notas={dados.notas}/> : <p className={painel}>{carregando ? "Carregando análises…" : "Análises indisponíveis. Atualize o painel."}</p>)}
    {aba==="carteira" && <>
    <section className={`${painel} overflow-hidden`}>
      <div className={dadosStyles.recordsTitle}><div><h3 className="font-bold text-slate-900">Carteira de cobranças</h3><p className="text-xs text-slate-500">{filtradas.length} registro(s)</p></div><button aria-label="Histórico do Inter" className={botao} onClick={()=>navegar("historico-inter")}>Inter</button></div>
      <div ref={tabelaRef} className="overflow-x-auto"><table className={`${dadosStyles.mobileTable} ${dadosStyles.walletTable} w-full min-w-[960px] text-left text-sm`}><thead className="bg-slate-50 text-xs text-slate-500"><tr>{cabecalhos}</tr></thead><tbody>
        {!carregando && visiveis.map(r => <tr key={r.id} className="border-b border-slate-100 align-top last:border-0"><td data-label="Cliente / origem" className="max-w-[270px] px-3 py-4"><p className="font-semibold text-slate-900">{r.cliente}</p><p className="mt-1 text-xs text-slate-500">{r.origem === "inter" ? "Histórico Inter" : r.origem === "integrado" ? "Sistema + Inter · vínculo confirmado" : "Sistema"}</p>{r.consultadoEm && <p className="mt-1 text-xs text-slate-400">Banco consultado: {dataConsulta(r.consultadoEm)}</p>}</td><td data-label="Competência" className="px-3 py-4">{r.competencia ? r.competencia.split("-").reverse().join("/") : <span className="text-xs text-slate-400">Não informada pelo banco</span>}</td><td data-label="Vencimento" className="whitespace-nowrap px-3 py-4">{r.vencimento ? dataBr(r.vencimento) : "Não informado"}</td><td data-label="Documentos" className="px-3 py-4 text-xs leading-5">{r.nota ? `NFS-e ${r.nota}` : "NFS-e não vinculada"}{r.conciliacao?.notaCancelada && <span className="block text-slate-500">NFS-e {r.conciliacao.notaCancelada} cancelada</span>}<br />{r.boleto ? `Boleto / referência ${r.boleto}` : "Sem boleto registrado"}</td><td data-label="Valor / saldo" className="whitespace-nowrap px-3 py-4"><p className="font-semibold">{moeda(r.centavos)}</p><p className="mt-1 text-xs text-slate-500">{r.estado === "conferir" ? "Fora dos totais" : r.estado === "previsto" ? "Ainda não emitida" : `Saldo: ${moeda(r.saldo)}`}</p>{r.recebido>0&&<p className="mt-1 text-xs text-emerald-700">Recebido: {moeda(r.recebido)}{r.recebido>r.centavos&&<span className="block text-amber-700">Acréscimo recebido: {moeda(r.recebido-r.centavos)}<span className="block text-xs text-slate-500">Já incluído no recebido. Confira juros/multa no Inter; não é saldo a cobrar.</span></span>}</p>}</td><td data-label="Situação / envio" className="max-w-[280px] px-3 py-4"><span className={`inline-block rounded-lg px-2 py-1 text-xs font-semibold ${tons[r.estado]}`}>{r.conciliacao ? "Conciliada por PIX" : nomesEstados[r.estado]}</span><p className="mt-2 text-xs leading-5 text-slate-500">{r.conciliacao ? `Recebido em ${dataBr(r.conciliacao.data)}: ${moeda(r.conciliacao.recebidoCentavos)} · Ajuste: ${moeda(r.conciliacao.ajusteCentavos)}` : r.etapa}</p><button className="mt-2 text-xs font-semibold text-blue-700 hover:underline" onClick={() => navegar(r.origem === "inter" ? "historico-inter" : "cobrancas")}>{r.origem === "inter" ? "Ver histórico →" : "Abrir fila →"}</button></td></tr>)}
        {(carregando || !visiveis.length) && <tr><td colSpan={6} className="py-12 text-center text-sm text-slate-500">{carregando ? "Reunindo cobranças e pagamentos…" : !dados ? "Dados indisponíveis. Atualize o painel para tentar novamente." : "Nenhuma cobrança neste filtro. Experimente limpar os filtros."}</td></tr>}
      </tbody></table></div>
      <div className="mt-3 flex items-center justify-between gap-3"><p className="text-xs text-slate-500">{filtradas.length} registro(s) · {linhasPorPagina} por página</p><FinancePager pagina={paginaAtual} total={totalPaginas} onChange={setPagina} rotulo="carteira de cobranças"/></div>
    </section></>}
    <MensagemAdmin mensagem={erro} titulo="Não foi possível atualizar o painel" subtitulo="Os indicadores não estão disponíveis nesta consulta" observacao="Nenhuma cobrança foi emitida, cancelada ou enviada. Verifique a conexão e tente atualizar novamente." tom="erro" aoFechar={() => setErro("")} acao={() => { setErro(""); setCarga(v => v + 1); }} />
    <MensagemAdmin mensagem={resultadoVinculos} titulo="Histórico fiscal conciliado" subtitulo="Notas existentes associadas às cobranças" aoFechar={()=>setResultadoVinculos("")}/>
    <MensagemAdmin mensagem={erroPeriodo} titulo="Confira o período selecionado" subtitulo="As datas estão em ordem inversa" observacao="Feche esta mensagem e ajuste a data inicial ou final. Nenhum dado financeiro foi alterado." tom="erro" aoFechar={() => setErroPeriodo("")} />
    <MensagemAdmin mensagem={ajuda ? "A receber reúne saldos de documentos emitidos; previsões ficam separadas. Recebimentos são os pagamentos registrados no sistema ou no histórico importado do Inter, não o saldo da conta bancária. O aceite pelo serviço de e-mail não confirma entrega, leitura ou pagamento. Vencidas já fazem parte do valor a receber. Possíveis duplicidades e situações desconhecidas ficam fora dos totais até conferência." : ""} titulo="Entenda sua visão financeira" subtitulo="Fontes diferentes, informações identificadas" observacao="O Inter é um retrato da última consulta. O sistema só une registros pelo identificador bancário e dados compatíveis; nunca apenas pelo nome ou valor. A data de registro de documentos do sistema pode diferir da data fiscal de emissão." aoFechar={() => setAjuda(false)} />
  </div>;
}
