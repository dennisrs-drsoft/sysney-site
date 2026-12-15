"use client";
import {useCallback,useEffect,useRef,useState,type ReactNode} from "react";
import {moeda,dataBr,type Empresa} from "@/lib/cobrancas";
import type {RegularizacaoFiscal} from "@/lib/regularizacao-fiscal";
import type {ConfiguracaoLoteFiscal,LoteEmissaoFiscal,ItemLoteFiscal} from "@/lib/regularizacao-emissao-modelo";
import type {FiscalSP} from "@/lib/nfse-sp";
import type {PerfilNacional} from "@/lib/nfse-nacional";
import type {EmailCobranca} from "@/lib/emails-cobranca";
import {retomadaLote} from "@/lib/regularizacao-etapas";
import {lerRespostaAdmin} from "@/lib/admin-resposta";
import {ConferenciaLote} from "./conferencia-lote";
import {LeitorDocumento} from "../design-system/leitor-documentos";
import styles from "./regularizacao-fluxo.module.css";
import {MensagemAdmin,useConfirmarAdmin} from "./dialogos-admin";
import {FinanceSelect} from "../design-system/finance-fields";
import {PerfilFiscalLote,enderecoFiscalVazio,perfilNacionalVazio,fiscalMunicipalVazio} from "./perfil-fiscal-lote";

type ConfigServidor={emissor:"nacional"|"municipal";regime:"simples"|"presumido";dataFiscal:string;perfil:PerfilNacional|null;fiscal:FiscalSP|null;endereco:FiscalSP["endereco"]|null;disponivel:boolean;producaoHabilitada:boolean;limite:number;modelos?:{id:string;titulo:string;perfil?:PerfilNacional;fiscal?:FiscalSP}[]};
const statusLabel:Record<ItemLoteFiscal["status"],string>={pendente:"A validar",validando:"Validando",pronta:"Prévia validada",processando:"Processando",incerta:"Consultar resultado",rejeitada:"Revisar prévia",emitida:"Nota confirmada",homologada:"Teste confirmado"};
const completed=(i:ItemLoteFiscal)=>["emitida","homologada"].includes(i.status);
export function EmissaoRegularizacaoPainel({empresa,registros,selecionados,aoSalvar,aoLimpar,abrirFila,listagem,planejamento}:{empresa:Empresa;listagem:ReactNode;planejamento?:ReactNode;registros:RegularizacaoFiscal[];selecionados:RegularizacaoFiscal[];aoSalvar:()=>Promise<void>;aoLimpar:()=>void;abrirFila?:()=>void}){
  const [meta,setMeta]=useState<ConfigServidor|null>(null),[config,setConfig]=useState<ConfiguracaoLoteFiscal|null>(null);
  const [lotes,setLotes]=useState<LoteEmissaoFiscal[]>([]),[ativo,setAtivo]=useState<LoteEmissaoFiscal|null>(null);
  const [editar,setEditar]=useState<LoteEmissaoFiscal|null>(null),[conferido,setConferido]=useState(false);
  const [ocupado,setOcupado]=useState(false),[mensagem,setMensagem]=useState(""),[falha,setFalha]=useState(false),[carregando,setCarregando]=useState(true);
  const seguir=useRef(false),confirmar=useConfirmarAdmin(),restaurado=useRef(false);
  const [etapa,setEtapa]=useState<"selecionar"|"preparar"|"emitir"|"documentos"|"emails">("selecionar");
  const [retomando,setRetomando]=useState(false),consultaRetomada=useRef<AbortController|null>(null);
  const [conferenciaOcupada,setConferenciaOcupada]=useState(false),[emailAlterado,setEmailAlterado]=useState(false);
  const [resumoDocs,setResumoDocs]=useState<{conferidos:number;enviados:number}|null>(null),[documentoTeste,setDocumentoTeste]=useState<{id:string;tipo:"pdf"|"xml"}|null>(null);
  const resumoConferencia=useCallback((conferidos:number,enviados:number)=>setResumoDocs(prev=>prev?.conferidos===conferidos&&prev?.enviados===enviados?prev:{conferidos,enviados}),[]);
  function ir(v:typeof etapa){if(ocupado||conferenciaOcupada||retomando||emailAlterado)return;setEtapa(v);try{sessionStorage.setItem(`regularizacao-etapa-${empresa}`,v);}catch{}requestAnimationFrame(()=>document.getElementById("regularizacao-etapas")?.scrollIntoView({behavior:"smooth",block:"start"}));}
  const documento=editar?.itens[0]?.documento||(new Set(selecionados.map(r=>r.documento)).size===1?selecionados[0]?.documento:"");
  const url=`/api/admin/regularizacao-fiscal?empresa=${empresa}`;
  const atualizar=useCallback((l:LoteEmissaoFiscal)=>{setAtivo(l);setLotes(lista=>[l,...lista.filter(x=>x.id!==l.id)]);try{sessionStorage.setItem(`regularizacao-lote-${l.empresa}`,l.id);}catch{}},[]);
  const retomarLote=useCallback(async(l:LoteEmissaoFiscal,signal?:AbortSignal)=>{
    consultaRetomada.current?.abort();
    const controller=new AbortController();consultaRetomada.current=controller;
    const cancelamento=AbortSignal.any([controller.signal,...(signal?[signal]:[]),AbortSignal.timeout(45000)]);
    setRetomando(true);setEditar(null);setResumoDocs(null);atualizar(l);
    try{
      let emails:EmailCobranca[]=[];
      if(l.configuracao.ambiente!=="homologacao"&&l.itens.every(completed)){
        const r=await fetch(`/api/admin/emails?empresa=${l.empresa}`,{cache:"no-store",signal:cancelamento});
        const d=await lerRespostaAdmin<{emails:EmailCobranca[];erro?:string}>(r);
        if(!r.ok||!Array.isArray(d.emails))throw Error(d.erro||"Não foi possível consultar os envios deste lote.");
        emails=d.emails;
      }
      if(cancelamento.aborted)return;
      const resumo=retomadaLote(l,emails);setResumoDocs(resumo);setEtapa(resumo.etapa);
      try{sessionStorage.setItem(`regularizacao-etapa-${l.empresa}`,resumo.etapa);}catch{}
    }catch(e){if(!controller.signal.aborted&&!signal?.aborted){setEtapa("selecionar");setFalha(true);setMensagem(`${e instanceof Error?e.message:"Consulta indisponível."} Os envios não foram alterados. Abra o lote novamente para consultar a etapa salva.`);}}
    finally{if(!controller.signal.aborted)setRetomando(false);}
  },[atualizar]);
  useEffect(()=>()=>consultaRetomada.current?.abort(),[]);
  const carregar=useCallback(async(signal?:AbortSignal)=>{
    try{const res=await fetch(url+(documento?`&documento=${encodeURIComponent(documento)}`:""),{cache:"no-store",signal:signal?AbortSignal.any([signal,AbortSignal.timeout(45000)]):AbortSignal.timeout(45000)});const d=await lerRespostaAdmin<{configuracao:ConfigServidor;lotes:LoteEmissaoFiscal[];erro?:string}>(res);if(!res.ok)throw Error(d.erro);if(!d.configuracao||!Array.isArray(d.lotes))throw Error("Atualize a API financeira para disponibilizar a emissão em lote.");if(signal?.aborted)return;setMeta(d.configuracao);setLotes(d.lotes);setFalha(false);if(!restaurado.current){restaurado.current=true;try{const salvo=d.lotes.find(l=>l.id===sessionStorage.getItem(`regularizacao-lote-${empresa}`));if(salvo)await retomarLote(salvo,signal);}catch{}}if(!editar){const m=d.configuracao;setConfig({emissor:m.emissor,ambiente:"producao",...(m.emissor==="nacional"?{perfil:m.perfil||{...perfilNacionalVazio},endereco:m.endereco||{...enderecoFiscalVazio}}:{fiscal:m.fiscal?{...m.fiscal,dataEmissao:m.dataFiscal}:fiscalMunicipalVazio(m.regime,m.dataFiscal)})});}}
    catch(e){if(!signal?.aborted){setFalha(true);setMensagem(e instanceof Error?e.message:"Não foi possível carregar os lotes.");}}
    finally{if(!signal?.aborted)setCarregando(false);}
  },[url,documento,editar,empresa,retomarLote]);
  // Sincroniza a seleção com o emissor remoto; a limpeza cancela respostas da seleção anterior.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(()=>{const c=new AbortController();void carregar(c.signal);return()=>c.abort();},[carregar]);
  useEffect(()=>()=>{seguir.current=false;},[]);
  async function post(body:object){const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(95000)});const d=await lerRespostaAdmin<{lote:LoteEmissaoFiscal;erro?:string}>(r,true);if(!r.ok)throw Error(d.erro||"Etapa não confirmada. Consulte o mesmo lote.");atualizar(d.lote);return d.lote;}
  async function preparar(){
    if(!config||!meta||!conferido||ocupado)return;
    const alvo=editar?registros.filter(r=>editar.itens.some(i=>i.recebimentoId===r.id)):selecionados;
    if(!await confirmar({titulo:editar?"Revisar as prévias deste lote?":"Preparar notas dos pagamentos selecionados?",subtitulo:`${empresa.toUpperCase()} · ${config.emissor==="nacional"?"Emissor Nacional":"Prefeitura de São Paulo"}`,descricao:"Cada pagamento terá sua própria nota. A referência antiga e o PIX original ficam preservados. A data fiscal será a data de emissão, conforme o procedimento informado. Nenhuma nota será transmitida nesta preparação.",confirmar:"Salvar prévias do lote",detalhes:[{rotulo:"Pagamentos",valor:String(alvo.length)},{rotulo:"Total já recebido",valor:moeda(alvo.reduce((s,r)=>s+r.centavos,0))},{rotulo:"Data fiscal",valor:dataBr(meta.dataFiscal)},{rotulo:"Ambiente",valor:config.ambiente==="producao"?"Produção — exige aprovação posterior":"Homologação — sem valor fiscal"}],observacao:"Não cria boleto, PIX ou nova dívida. Após a emissão confirmada, organiza a cobrança quitada e um rascunho com PDF e XML, sem enviar."}))return;
    setOcupado(true);try{await post({acao:"preparar",recebimentos:alvo.map(r=>({id:r.id,atualizadoEm:r.atualizadoEm})),configuracao:config,confirmado:true,revisar:!!editar});setEditar(null);setConferido(false);aoLimpar();setEtapa("emitir");await aoSalvar();}catch(e){setFalha(true);setMensagem(e instanceof Error?e.message:"Não foi possível preparar. Atualize antes de repetir.");}finally{setOcupado(false);}
  }
  async function executar(l:LoteEmissaoFiscal,modo:"validar"|"emitir"|"consultar",recebimentoId?:string){
    if(ocupado)return;setOcupado(true);seguir.current=true;let current=l;
    try{
      while(seguir.current){
        current=await post({acao:"avancar",loteId:current.id,hash:current.hash,modo,recebimentoId});
        const bloqueado=current.estado==="revisar"||current.itens.some(i=>["incerta","rejeitada"].includes(i.status));
        const concluido=modo==="validar"?current.itens.every(i=>i.status==="pronta"||completed(i)):modo==="emitir"?current.itens.every(completed):!current.execucao&&!current.itens.find(i=>i.recebimentoId===recebimentoId)?.consultaPendente;
        if(concluido||bloqueado)break;
        await new Promise(resolve=>setTimeout(resolve,2200));
      }
      await aoSalvar();
      if(modo==="emitir"&&current.itens.every(completed))setEtapa("documentos");
    }catch(e){setFalha(true);setMensagem(e instanceof Error?e.message:"Resultado não confirmado. Consulte o mesmo lote antes de repetir.");try{const r=await fetch(url+`&lote=${encodeURIComponent(current.id)}`,{cache:"no-store"});const d=await lerRespostaAdmin<{lote:LoteEmissaoFiscal}>(r);if(r.ok)atualizar(d.lote);}catch{/* A reserva durável impede outra transmissão. */}}
    finally{seguir.current=false;setOcupado(false);}
  }
  async function emitir(l:LoteEmissaoFiscal){
    const teste=l.configuracao.ambiente==="homologacao";
    if(!await confirmar({titulo:teste?"Transmitir o lote de homologação?":"Autorizar a emissão real deste lote?",subtitulo:`${empresa.toUpperCase()} · ${l.configuracao.emissor==="nacional"?"Nacional":"Municipal"}`,descricao:teste?"Serão transmitidas apenas DPS sem valor fiscal no ambiente de homologação.":"As notas serão transmitidas uma a uma. A numeração será atribuída pelo emissor. Se um resultado ficar incerto, o processamento para para consultar a mesma nota.",confirmar:teste?"Autorizar teste oficial":"Autorizar e emitir o lote",tom:"atencao",detalhes:[{rotulo:"Cliente",valor:l.itens[0]?.cliente||""},{rotulo:"CNPJ",valor:l.itens[0]?.documento||""},{rotulo:"Notas pendentes",valor:String(l.itens.filter(i=>!completed(i)).length)},{rotulo:"Total já recebido",valor:moeda(l.itens.reduce((s,i)=>s+i.centavos,0))},{rotulo:"Data fiscal",valor:dataBr(l.dataFiscal)}],observacao:"Após cada nota confirmada, será criado o registro histórico já pago e um rascunho com PDF e XML. Documentos e e-mail exigirão sua revisão. Nenhum envio automático."}))return;
    setOcupado(true);try{let next=l;if(!l.aprovacao)next=await post({acao:"aprovar",loteId:l.id,hash:l.hash,confirmado:true});setOcupado(false);await executar(next,"emitir");}catch(e){setOcupado(false);setFalha(true);setMensagem(e instanceof Error?e.message:"Aprovação não confirmada. Consulte o lote.");}
  }
  async function organizar(l:LoteEmissaoFiscal){
    if(!await confirmar({titulo:"Organizar cobranças e rascunhos?",subtitulo:"Somente notas já emitidas",descricao:"Os pagamentos originais serão registrados como quitados na fila. Cada rascunho receberá o PDF e o XML da nota, com identificação da regularização e saldo zero.",confirmar:"Organizar histórico sem enviar",observacao:"Não reemite notas, não cria boletos ou pedidos de PIX e não aprova nem envia e-mails."}))return;
    setOcupado(true);try{const n=await post({acao:"organizar-historico",loteId:l.id,hash:l.hash,confirmado:true});await aoSalvar();setFalha(n.itens.some(i=>!!i.erroHistorico));setMensagem(n.itens.some(i=>i.erroHistorico)?"Há uma nota com histórico pendente. Os documentos emitidos estão preservados; retome esta organização.":"Cobranças quitadas e rascunhos organizados na fila. Confira PDF e XML, revise e aprove cada e-mail antes de enviar.");}catch(e){setFalha(true);setMensagem(e instanceof Error?e.message:"Histórico não confirmado. Atualize o mesmo lote, sem emitir novamente.");}finally{setOcupado(false);}
  }
  function revisar(l:LoteEmissaoFiscal){setEtapa("preparar");setEditar(l);setAtivo(l);setConfig({...l.configuracao,ambiente:"producao"});setConferido(false);document.getElementById("preparacao-lote-fiscal")?.scrollIntoView({behavior:"smooth",block:"start"});}
  const alvo=editar?registros.filter(r=>editar.itens.some(i=>i.recebimentoId===r.id)):selecionados;
  const bloqueio=alvo.length>30?"Selecione até 30 pagamentos por lote.":new Set(alvo.map(r=>r.documento)).size>1?"Selecione um cliente por lote.":alvo.some(r=>r.nota||r.notasCandidatas.length)?"Há uma nota vinculada ou candidata na seleção. Confira antes de preparar.":"";
  const busy=ocupado||conferenciaOcupada||retomando;
  const loteEnviado=!!ativo?.itens.length&&resumoDocs?.enviados===ativo.itens.length;
  const confirmadas=ativo?.itens.filter(completed).length||0;
  const fases=[{id:"selecionar",nome:"Selecionar",detalhe:`${selecionados.length} pagamento(s)`},{id:"preparar",nome:"Conferir prévias",detalhe:"Dados fiscais do lote"},{id:"emitir",nome:"Emitir notas",detalhe:ativo?`${confirmadas}/${ativo.itens.length} confirmadas`:"Após validar as prévias"},{id:"documentos",nome:"Conferir documentos",detalhe:resumoDocs?`${resumoDocs.conferidos}/${ativo?.itens.length||0} conferidas`:"PDF e XML de cada nota"},{id:"emails",nome:loteEnviado?"Envios concluídos":"Revisar e enviar",detalhe:resumoDocs?`${resumoDocs.enviados}/${ativo?.itens.length||0} aceitos`:"Mensagens do lote"}] as const;
  return <section className={styles.root} aria-label="Regularização fiscal por etapas">
    <nav className={styles.steps} id="regularizacao-etapas" aria-label="Etapas da regularização fiscal">{fases.map((f,n)=><button key={f.id} type="button" aria-current={etapa===f.id?"step":undefined} disabled={busy||emailAlterado||(f.id==="preparar"&&!alvo.length&&!ativo)||(n>=2&&!ativo)||(f.id==="emails"&&ativo?.configuracao.ambiente==="homologacao")} onClick={()=>ir(f.id)}><span>{n+1}</span><span><strong><span className={styles.desktopStep}>{f.nome}</span><span className={styles.mobileStep}>{["Selecionar","Prévias","Emitir","Documentos",loteEnviado?"Enviado":"E-mails"][n]}</span></strong><small>{f.detalhe}</small></span></button>)}</nav>
    {emailAlterado&&<p role="status" className={styles.notice}>Salve ou descarte as edições dos e-mails antes de trocar de etapa. As alterações ficam preservadas ao alternar entre as notas do lote.</p>}
    <div className={styles.panel}>
      {retomando?<p className={styles.empty} role="status">Consultando documentos e envios salvos deste lote…</p>:<>
      {etapa==="selecionar"&&<>
        <div className={styles.heading}><div><h3>Escolha os pagamentos ou retome um lote</h3><p>Use os filtros somente para localizar o histórico. A preparação fiscal começa na próxima etapa.</p></div><span className={styles.badge}>1 nota por pagamento</span></div>
        {listagem}
        <div className={styles.actions}><p>{selecionados.length?`${selecionados.length} pagamento(s) selecionado(s), total ${moeda(selecionados.reduce((s,r)=>s+r.centavos,0))}. ${bloqueio}`:"Selecione os pagamentos pendentes. Você também pode abrir um lote já salvo abaixo."}</p><button type="button" className={styles.primary} disabled={busy||!selecionados.length||!!bloqueio} onClick={()=>{setEditar(null);ir("preparar");}}>Conferir seleção ({selecionados.length})</button></div>
        <section className={styles.optional} aria-label="Lotes salvos"><div className={styles.heading}><div><h4>Retomar um lote salvo</h4><p>Os lotes são recuperados do sistema, inclusive depois de atualizar a página.</p></div><button className={styles.button} disabled={busy} onClick={()=>void carregar()}>Atualizar lotes</button></div>{carregando?<p role="status">Consultando lotes…</p>:!lotes.length?<p className={styles.empty}>Nenhum lote salvo nesta empresa. Selecione pagamentos para começar.</p>:<div className={styles.lots}>{lotes.map(l=><button type="button" key={l.id} className={styles.lot} disabled={busy} onClick={()=>void retomarLote(l)}><strong>{l.itens[0]?.cliente}</strong><small>{dataBr(l.dataFiscal)} · {l.itens.length} nota(s) · {moeda(l.itens.reduce((s,i)=>s+i.centavos,0))}<br/>{l.configuracao.ambiente==="homologacao"?"Homologação":`${l.itens.filter(completed).length}/${l.itens.length} notas confirmadas`} · Abrir lote</small></button>)}</div>}</section>
        {planejamento&&<details className={styles.optional}><summary>Planejamento histórico e simulações anteriores</summary><div>{planejamento}</div></details>}
      </>}
      {etapa==="preparar"&&<div id="preparacao-lote-fiscal">
        <div className={styles.heading}><div><h3>Confira a seleção e o modelo fiscal</h3><p>Os dados abaixo valem para o lote. Preparar e validar não emitem notas reais.</p></div><span className={styles.badge}>{meta?.emissor==="nacional"?"Emissor Nacional":"Municipal · São Paulo"}</span></div>
        {carregando&&!meta?<p role="status">Carregando o modelo fiscal…</p>:!meta?<p className={styles.notice}>Não foi possível consultar o serviço fiscal. Volte à seleção e atualize os lotes.</p>:<>
          <dl className={styles.summary}><div><dt>Pagamentos</dt><dd>{alvo.length}</dd></div><div><dt>Valor já recebido</dt><dd>{moeda(alvo.reduce((s,r)=>s+r.centavos,0))}</dd></div><div><dt>Data fiscal da emissão</dt><dd>{dataBr(meta.dataFiscal)}</dd></div></dl>
          {!alvo.length?<div className={styles.notice}><p>Este lote já tem prévias salvas. Retome a validação ou a emissão na próxima etapa.</p>{ativo&&<><button className={styles.primary} onClick={()=>ir("emitir")}>Abrir acompanhamento do lote</button>{!ativo.execucao&&!ativo.itens.some(i=>["processando","incerta","emitida","homologada"].includes(i.status))&&<button className={styles.button} onClick={()=>revisar(ativo)}>Editar modelo das prévias</button>}</>}</div>:<>
            <div className={styles.heading}><div><h4>{alvo[0]?.cliente}</h4><p>CNPJ {alvo[0]?.documento} · referência e PIX originais preservados</p></div>{config&&meta.emissor==="nacional"&&<div><FinanceSelect label="Ambiente da emissão" value={config.ambiente} disabled={busy} onValueChange={v=>{setConfig({...config,ambiente:v as "homologacao"|"producao"});setConferido(false);}}><option value="producao">Produção — emissão real</option><option value="homologacao">Homologação — sem valor fiscal</option></FinanceSelect></div>}</div>
            <ul className={styles.rows}>{alvo.map((r,n)=><li key={r.id}><div className={styles.rowHeading}><strong>{n+1}. Pagamento de {dataBr(r.recebimento)}</strong><strong>{moeda(r.centavos)}</strong></div><p>{r.descricao}</p></li>)}</ul>
            {!!meta.modelos?.length&&config&&<div className="my-5"><FinanceSelect label="Modelo fiscal salvo nesta empresa" value="" disabled={busy} onValueChange={v=>{const modelo=meta.modelos?.find(m=>m.id===v);if(modelo){setConfig({...config,...(modelo.perfil?{perfil:modelo.perfil}:{}),...(modelo.fiscal?{fiscal:{...modelo.fiscal,dataEmissao:meta.dataFiscal,endereco:config.fiscal?.endereco||enderecoFiscalVazio}}:{})});setConferido(false);}}}><option value="">Escolher modelo — mantém o endereço deste cliente</option>{meta.modelos.map(m=><option key={m.id} value={m.id}>{m.titulo}</option>)}</FinanceSelect></div>}
            {config&&<PerfilFiscalLote valor={config} disabled={busy} onChange={v=>{setConfig(v);setConferido(false);}}/>}
            {!meta.disponivel&&<p className={styles.notice}>O emissor não sinalizou disponibilidade agora. Revise os dados e consulte novamente antes da validação.</p>}
            <label className={styles.check}><input type="checkbox" checked={conferido} disabled={busy} onChange={e=>setConferido(e.target.checked)}/><span>Conferi os códigos, o endereço, os tributos e a série exclusiva. A data fiscal será a data da emissão.</span></label>
            {bloqueio&&<p role="status" className={styles.notice}>{bloqueio}</p>}
            <div className={styles.actions}><button className={styles.button} disabled={busy} onClick={()=>ir("selecionar")}>Voltar à seleção</button><button className={styles.primary} disabled={busy||!conferido||!!bloqueio||!config} onClick={()=>void preparar()}>{editar?"Salvar revisão das prévias":"Salvar prévias do lote — sem emitir"}</button></div>
          </>}
        </>}
      </div>}
      {etapa==="emitir"&&ativo&&<>
        <div className={styles.heading}><div><h3>Valide as prévias e autorize a emissão</h3><p>{ativo.itens[0]?.cliente} · {ativo.itens.length} nota(s) · data fiscal {dataBr(ativo.dataFiscal)}</p></div><span className={`${styles.badge} ${confirmadas===ativo.itens.length?styles.success:""}`}>{confirmadas}/{ativo.itens.length} confirmadas</span></div>
        <p className={styles.notice}>{ativo.configuracao.ambiente==="homologacao"?"Homologação: os documentos de teste não têm valor fiscal e não geram e-mails ao cliente.":"Produção: as notas serão emitidas somente após sua autorização. Um retorno incerto pausa o lote para consultar a mesma nota."}</p>
        <ol className={styles.rows}>{ativo.itens.map((i,index)=><li key={i.recebimentoId}><div className={styles.rowHeading}><strong>{index+1}. PIX de {dataBr(i.recebimento)} · {moeda(i.centavos)}</strong><span className={`${styles.badge} ${completed(i)?styles.success:["incerta","rejeitada"].includes(i.status)?styles.warning:""}`}>{ativo.execucao?.recebimentoId===i.recebimentoId?"Etapa em andamento":statusLabel[i.status]}</span></div><p>{i.descricao}</p>{i.nota&&<p><strong>NFS-e {i.nota}</strong> · {i.pdf&&i.xml?"PDF e XML recuperados":"Documentos a recuperar"}</p>}{i.mensagem&&<p>{i.mensagem}</p>}{i.erroHistorico&&<p role="status" className={styles.notice}>{i.erroHistorico}</p>}{(i.status==="incerta"||i.status==="rejeitada"||i.nota||i.consultaPendente)&&<button className={styles.button} disabled={busy} onClick={()=>void executar(ativo,"consultar",i.recebimentoId)}>Consultar a mesma nota — sem reemitir</button>}</li>)}</ol>
        <div className={styles.actions}>
          {confirmadas!==ativo.itens.length&&<><button className={styles.button} disabled={busy||!!ativo.aprovacao||ativo.itens.some(i=>["incerta","rejeitada"].includes(i.status))} onClick={()=>void executar(ativo,"validar")}>Validar todas as prévias — sem emitir</button><button className={styles.primary} disabled={busy||!ativo.aprovacao&&!ativo.itens.every(i=>i.status==="pronta")} onClick={()=>void emitir(ativo)}>{ativo.configuracao.ambiente==="homologacao"?"Autorizar teste do lote":ativo.aprovacao?"Retomar emissão aprovada":"Aprovar e emitir lote"}</button></>}
          {!ativo.execucao&&(!ativo.itens.some(i=>["processando","incerta","emitida","homologada"].includes(i.status))||ativo.configuracao.ambiente==="homologacao"&&ativo.itens.every(i=>i.status==="homologada"&&i.pdf&&i.xml))&&<button className={styles.button} disabled={busy} onClick={()=>revisar(ativo)}>{ativo.itens.every(i=>i.status==="homologada")?"Preparar versão para produção":"Revisar prévias"}</button>}
          {confirmadas>0&&<button className={styles.primary} disabled={busy} onClick={()=>ir("documentos")}>Conferir documentos do lote</button>}
          {ocupado&&<button className={styles.button} onClick={()=>{seguir.current=false;}}>Parar próximas etapas</button>}
        </div><p className={styles.intro} role="status">{ocupado?"Etapa em andamento. Parar impede as próximas ações; uma solicitação já enviada pode terminar e deve ser consultada.":"Cada nota confirmada permanece vinculada ao pagamento original. Não é criada uma nova dívida para o cliente."}</p>
      </>}
      {etapa==="documentos"&&ativo&&(ativo.configuracao.ambiente==="homologacao"?<>
        <div className={styles.heading}><div><h3>Documentos do teste de homologação</h3><p>Abra os documentos de cada nota de teste. Este ambiente não organiza cobrança ou envio ao cliente.</p></div></div>
        <div className={styles.tabs}>{ativo.itens.map((i,n)=>(["pdf","xml"] as const).map(tipo=>i[tipo]&&<button className={styles.button} key={i.recebimentoId+tipo} onClick={()=>setDocumentoTeste({id:i.recebimentoId,tipo})}>{n+1}. NFS-e {i.nota} · {tipo.toUpperCase()}</button>))}</div>
        {documentoTeste&&<LeitorDocumento documento={{id:documentoTeste.id+documentoTeste.tipo,nome:`Teste de homologação.${documentoTeste.tipo}`,tipo:documentoTeste.tipo,url:url+`&lote=${ativo.id}&recebimentoId=${documentoTeste.id}&arquivo=${documentoTeste.tipo}`}}/>}
      </>:<ConferenciaLote key={ativo.id+"-documentos"} lote={ativo} modo="documentos" ocupado={ocupado} organizar={()=>void organizar(ativo)} continuar={()=>ir("emails")} aoResumo={resumoConferencia} aoOcupado={setConferenciaOcupada}/>)}
      {etapa==="emails"&&ativo&&<ConferenciaLote key={ativo.id+"-emails"} lote={ativo} modo="emails" ocupado={ocupado} organizar={()=>void organizar(ativo)} continuar={()=>ir("selecionar")} aoResumo={resumoConferencia} aoOcupado={setConferenciaOcupada} aoAlterado={setEmailAlterado}/>}
      </>}
    </div>
    {abrirFila&&etapa==="emails"&&!retomando&&!emailAlterado&&<div className={styles.actions}><p>As mesmas mensagens e documentos continuam disponíveis na fila de cobranças.</p><button className={styles.button} disabled={busy} onClick={abrirFila}>Abrir fila de cobranças</button></div>}
    <MensagemAdmin mensagem={mensagem} aoFechar={()=>setMensagem("")} titulo={falha?"Confira a etapa do lote":"Emissão em lote"} subtitulo="Regularização fiscal · pagamentos já recebidos" tom={falha?"atencao":"info"}/>
  </section>;
}
