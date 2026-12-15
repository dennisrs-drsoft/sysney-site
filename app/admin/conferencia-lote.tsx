"use client";

import {useCallback,useEffect,useRef,useState} from "react";
import type {LoteEmissaoFiscal} from "@/lib/regularizacao-emissao-modelo";
import {documentosCompletos,emailsValidos,htmlEmail,resolverTextoEmail,type EmailCobranca} from "@/lib/emails-cobranca";
import {dataBr,moeda} from "@/lib/cobrancas";
import {emailVinculadoAoItem,retomadaLote} from "@/lib/regularizacao-etapas";
import {lerRespostaAdmin} from "@/lib/admin-resposta";
import {LeitorDocumento} from "../design-system/leitor-documentos";
import {useConfirmarAdmin} from "./dialogos-admin";
import styles from "./regularizacao-fluxo.module.css";

type Editavel="para"|"cc"|"assunto"|"saudacao"|"introducao"|"observacoes"|"assinatura";
const editaveis:{key:Editavel;label:string;longo?:boolean}[]=[{key:"para",label:"Destinatários"},{key:"cc",label:"Com cópia"},{key:"assunto",label:"Assunto"},{key:"saudacao",label:"Saudação"},{key:"introducao",label:"Mensagem de apresentação",longo:true},{key:"observacoes",label:"Observações",longo:true},{key:"assinatura",label:"Assinatura"}];
const permiteEditar=(e:EmailCobranca)=>["rascunho","revisado"].includes(e.status);
type Props={lote:LoteEmissaoFiscal;modo:"documentos"|"emails";organizar:()=>void;ocupado:boolean;continuar:()=>void;aoResumo?:(conferidos:number,enviados:number)=>void;aoOcupado?:(v:boolean)=>void;aoAlterado?:(v:boolean)=>void};

export function ConferenciaLote({lote,modo,organizar,ocupado:ocupadoExterno,continuar,aoResumo,aoOcupado,aoAlterado}:Props) {
  const [consultaConfirmada,setConsultaConfirmada]=useState(false);
  const [emails,setEmails]=useState<EmailCobranca[]>([]),[rascunhos,setRascunhos]=useState<Record<string,EmailCobranca>>({});
  const [id,setId]=useState(lote.itens[0]?.recebimentoId||""),[arquivo,setArquivo]=useState<"pdf"|"xml">("pdf");
  const [vistos,setVistos]=useState<Record<string,boolean>>({}),[conferi,setConferi]=useState(false),[ocupado,setOcupado]=useState(false),[carregando,setCarregando]=useState(true);
  const [erro,setErro]=useState(""),[resultado,setResultado]=useState(""),[remetente,setRemetente]=useState(""),[auditoria,setAuditoria]=useState(""),[incerto,setIncerto]=useState(false);
  const confirmar=useConfirmarAdmin(),emProcessamento=useRef(false),ativo=useRef(true);
  const ids=lote.itens.map(i=>i.historicoCobranca?.emailId).filter(Boolean).join("|");
  const carregar=useCallback(async(signal?:AbortSignal)=>{
    setCarregando(true);
    try{
      const r=await fetch(`/api/admin/emails?empresa=${lote.empresa}`,{cache:"no-store",signal:signal?AbortSignal.any([signal,AbortSignal.timeout(45000)]):AbortSignal.timeout(45000)});
      const d=await lerRespostaAdmin<{emails:EmailCobranca[];remetente:string;auditoria?:string;erro?:string}>(r);
      if(!r.ok||!Array.isArray(d.emails))throw Error(d.erro||"Não foi possível consultar os rascunhos deste lote.");
      if(signal?.aborted||!ativo.current)return false;
      const expected=new Set(ids.split("|"));
      setEmails(d.emails.filter(e=>e.empresa===lote.empresa&&expected.has(e.id)&&e.regularizacao?.loteId===lote.id));
      setConsultaConfirmada(true);setRemetente(d.remetente||"");setAuditoria(d.auditoria||"");setCarregando(false);setErro("");return true;
    }catch(e){if(!signal?.aborted&&ativo.current){setConsultaConfirmada(false);setErro(e instanceof Error?e.message:"Consulta indisponível. Tente atualizar o lote.");setCarregando(false);}return false;}
  },[lote.empresa,lote.id,ids]);
  useEffect(()=>{ativo.current=true;const controller=new AbortController();const frame=requestAnimationFrame(()=>void carregar(controller.signal));return()=>{ativo.current=false;cancelAnimationFrame(frame);controller.abort();};},[carregar]);
  const emailDoItem=(item:typeof lote.itens[number])=>emailVinculadoAoItem(lote,item,emails);
  const item=lote.itens.find(i=>i.recebimentoId===id)||lote.itens[0],salvo=item?emailDoItem(item):undefined,email=salvo?(rascunhos[salvo.id]||salvo):undefined;
  const completos=lote.itens.every(i=>{const e=emailDoItem(i);return e&&documentosCompletos(e);});
  const conferidos=lote.itens.filter(i=>emailDoItem(i)?.fluxo?.documentos).length,enviados=lote.itens.filter(i=>emailDoItem(i)?.status==="aceito").length;
  const semRascunho=lote.itens.filter(i=>!emailDoItem(i)),pendentes=emails.filter(e=>!e.fluxo?.documentos&&permiteEditar(e));
  const keyVisita=(e:EmailCobranca,tipo:"pdf"|"xml")=>`${e.id}:${e.atualizadoEm}:${tipo}`;
  const abertos=pendentes.every(e=>vistos[keyVisita(e,"pdf")]&&vistos[keyVisita(e,"xml")]);
  const edicoes=Object.keys(rascunhos).length,aprovados=emails.filter(e=>e.status==="revisado"&&e.aprovacaoEnvio),emAberto=emails.filter(e=>permiteEditar(e)&&!(e.status==="revisado"&&e.aprovacaoEnvio));
  const resumo=retomadaLote(lote,emails),loteEnviado=consultaConfirmada&&resumo.concluido,retornoIncerto=incerto||resumo.incertos>0;
  const busy=ocupado||ocupadoExterno||carregando||!consultaConfirmada;
  useEffect(()=>{if(consultaConfirmada&&!carregando)aoResumo?.(conferidos,enviados);},[consultaConfirmada,carregando,conferidos,enviados,aoResumo]);
  useEffect(()=>{aoOcupado?.(ocupado||carregando);return()=>aoOcupado?.(false);},[ocupado,carregando,aoOcupado]);
  useEffect(()=>{aoAlterado?.(edicoes>0);return()=>aoAlterado?.(false);},[edicoes,aoAlterado]);
  function atualizar(e:EmailCobranca){if(ativo.current)setEmails(lista=>lista.map(x=>x.id===e.id?e:x));}
  async function post(acao:string,e:EmailCobranca){
    const r=await fetch(`/api/admin/emails?empresa=${lote.empresa}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({acao,id:e.id,email:e,atualizadoEm:e.atualizadoEm,remetente,auditoria}),signal:AbortSignal.timeout(65000)});
    const d=await lerRespostaAdmin<{email?:EmailCobranca;erro?:string}>(r,true);
    if(d.email)atualizar(d.email);
    if(!r.ok||!d.email)throw Error(d.erro||"A etapa não foi confirmada. Consulte o lote antes de repetir.");
    return d.email;
  }
  async function processar(acao:"conferir-documentos"|"salvar"|"revisar"|"enviar"){
    if(busy||emProcessamento.current||(acao==="enviar"&&retornoIncerto))return;
    const lista=acao==="conferir-documentos"?pendentes:acao==="salvar"?emails.filter(e=>rascunhos[e.id]).map(e=>rascunhos[e.id]):acao==="revisar"?emAberto:aprovados;
    if(!lista.length)return;
    if(acao==="conferir-documentos"&&(!completos||!abertos||!conferi))return;
    if(acao!=="salvar"&&edicoes)return;
    if((acao==="revisar"||acao==="enviar")&&(!remetente||lista.some(e=>!e.fluxo?.documentos||!documentosCompletos(e)||!emailsValidos(e.para)||(e.cc&&!emailsValidos(e.cc)))))return;
    if(acao!=="salvar"&&!await confirmar({titulo:acao==="enviar"?`Enviar ${lista.length} e-mail(s) deste lote?`:acao==="revisar"?`Aprovar ${lista.length} mensagem(ns) do lote?`:`Confirmar os documentos de ${lista.length} nota(s)?`,subtitulo:`${lote.empresa.toUpperCase()} · ${lote.itens[0]?.cliente}`,descricao:acao==="enviar"?"As mensagens aprovadas serão enviadas uma a uma com o PDF e o XML de cada nota. O lote para se um retorno não for confirmado.":acao==="revisar"?"Confirme que revisou as mensagens, seus destinatários e anexos. A aprovação fica vinculada à versão de cada mensagem. Ainda não haverá envio.":"Confirme que abriu e conferiu o PDF e o XML de todas as notas indicadas. A conferência será registrada em cada documento do lote, preservando a auditoria individual.",confirmar:acao==="enviar"?"Autorizar e enviar estes e-mails":acao==="revisar"?"Aprovar mensagens sem enviar":"Registrar conferência do lote",tom:acao==="enviar"?"atencao":"info",detalhes:[{rotulo:"Remetente",valor:remetente||"Não se aplica à conferência"},...lista.map(e=>({rotulo:`NFS-e ${e.fluxo?.nota}`,valor:acao==="conferir-documentos"?`${e.cliente} · PDF e XML`:`Para: ${e.para}\nCópia: ${e.cc||"Sem cópia"}\nAssunto: ${resolverTextoEmail(e.assunto,e)}\nAnexos: ${e.anexos.map(a=>a.nome).join(", ")}`}))],observacao:acao==="enviar"?"O pagamento histórico já foi recebido. Não haverá nova cobrança, emissão ou boleto. Aceitação pelo provedor não comprova entrega.":"Não emite notas, não gera boleto e não envia e-mail."}))return;
    emProcessamento.current=true;setOcupado(true);setErro("");setResultado("");let feitos=0;
    try{
      for(const e of lista){
        if(!ativo.current)break;
        const novo=await post(acao,e);feitos++;
        if(acao==="salvar")setRascunhos(m=>{const n={...m};delete n[e.id];return n;});
        if(acao==="enviar"&&novo.status!=="aceito")throw Error("O provedor não confirmou este envio. O lote foi pausado; consulte a situação antes de qualquer nova tentativa.");
      }
      if(ativo.current){setResultado(acao==="salvar"?`${feitos} rascunho(s) salvo(s). Revise a prévia antes de aprovar.`:acao==="conferir-documentos"?`Documentos de ${feitos} nota(s) conferidos. Agora revise os e-mails.`:acao==="revisar"?`${feitos} mensagem(ns) aprovada(s). O envio continua exigindo uma confirmação separada.`:`${feitos} mensagem(ns) aceita(s) pelo provedor. Confira o histórico de entrega.`);setConferi(false);}
    }catch(e){if(ativo.current){if(acao==="enviar")setIncerto(true);setErro(`Lote pausado após ${feitos} de ${lista.length} etapa(s) confirmada(s). ${e instanceof Error?e.message:"Atualize a consulta antes de repetir."}`);}}
    finally{emProcessamento.current=false;if(ativo.current)setOcupado(false);}
  }
  function editar(campo:Editavel,valor:string){if(email)setRascunhos(m=>({...m,[email.id]:{...email,[campo]:valor,status:"rascunho"}}));}
  const podeAprovar=!!remetente&&!edicoes&&completos&&conferidos===lote.itens.length&&emAberto.length>0&&emAberto.every(e=>emailsValidos(e.para)&&(!e.cc||emailsValidos(e.cc)));
  return <div>
    <div className={styles.heading}><div><h3>{modo==="documentos"?"Confira todos os documentos do lote":loteEnviado?"Lote enviado":"Revise as mensagens e autorize o envio"}</h3><p>{modo==="documentos"?"As notas ficam reunidas aqui. Alterne entre elas e abra o PDF e o XML antes de confirmar a conferência do lote.":loteEnviado?"A conferência dos documentos e os envios estão registrados. Consulte as notas, os anexos e o histórico abaixo; não há envio pendente neste lote.":"Cada nota mantém sua própria mensagem e anexos. Você pode revisar e aprovar o conjunto, com envio em uma confirmação separada."}</p></div><span className={`${styles.badge} ${styles.success}`}>{carregando||!consultaConfirmada?"Situação a consultar":modo==="documentos"?`${conferidos}/${lote.itens.length} notas conferidas`:`${enviados}/${lote.itens.length} envios aceitos`}</span></div>
    {erro&&<p role="alert" className={styles.notice}>{erro}</p>}{resultado&&<p role="status" className={styles.notice}>{resultado}</p>}
    {carregando?<div className={styles.empty} role="status">Consultando os rascunhos e a conferência registrada…</div>:!consultaConfirmada?<p className={styles.notice}>Não foi possível confirmar a situação salva. Use “Consultar situação do lote” para tentar novamente. Nenhuma organização ou envio foi iniciado.</p>:semRascunho.length>0?<div className={styles.notice}><strong>{semRascunho.length} nota(s) ainda sem rascunho organizado</strong><p>Os documentos emitidos estão preservados. Organize o histórico para reunir as cobranças quitadas e seus anexos, sem emitir novamente.</p><button className={styles.button} disabled={busy} onClick={organizar}>Organizar rascunhos deste lote</button><button className={styles.button} disabled={busy} onClick={()=>void carregar()}>Atualizar consulta</button></div>:<>
      {modo==="emails"&&loteEnviado&&<p role="status" className={`${styles.notice} ${styles.success}`}><strong>{enviados} de {lote.itens.length} e-mails aceitos pelo serviço de envio.</strong> A aceitação não comprova a entrega ao destinatário. Este lote está disponível para consulta e não será reenviado.</p>}
      {modo==="emails"&&retornoIncerto&&<p role="status" className={styles.notice}>Há um envio em processamento ou sem confirmação. Consulte a situação antes de continuar; novos envios estão bloqueados neste lote.</p>}
      <div className={styles.workspace}>
        <nav className={styles.itemList} aria-label="Notas do lote">{lote.itens.map((i,n)=>{const e=emailDoItem(i);return <button type="button" className={styles.item} key={i.recebimentoId} aria-current={id===i.recebimentoId?"true":undefined} disabled={busy} onClick={()=>setId(i.recebimentoId)}><strong>{n+1}. NFS-e {i.nota||"a confirmar"}</strong><small>PIX de {dataBr(i.recebimento)}<br/>{moeda(i.centavos)}</small><span className={`${styles.badge} ${e?.fluxo?.documentos?styles.success:""}`}>{modo==="documentos"?(e?.fluxo?.documentos?"Conferência registrada":e&&vistos[keyVisita(e,"pdf")]&&vistos[keyVisita(e,"xml")]?"PDF e XML abertos":"Conferência pendente"):e?.status==="aceito"?"Aceito pelo provedor":e?.status==="revisado"?"E-mail aprovado":rascunhos[e?.id||""]?"Edição não salva":"Revisão pendente"}</span></button>;})}</nav>
        <div className={styles.content}>{email&&item&&<>
          {modo==="documentos"?<>
            <div className={styles.tabs} aria-label="Documentos da nota"><button className={styles.button} type="button" aria-pressed={arquivo==="pdf"} onClick={()=>setArquivo("pdf")}>PDF da NFS-e {item.nota}</button><button className={styles.button} type="button" aria-pressed={arquivo==="xml"} onClick={()=>setArquivo("xml")}>XML da nota</button><span className={styles.badge}>{email.fluxo?.documentos?"Conferida":`${vistos[keyVisita(email,"pdf")]?"PDF aberto":"PDF pendente"} · ${vistos[keyVisita(email,"xml")]?"XML aberto":"XML pendente"}`}</span></div>
            {email.anexos.some(a=>a.tipo===(arquivo==="pdf"?"nota":"xml"))?<LeitorDocumento documento={{id:`${email.id}-${arquivo}`,nome:email.anexos.find(a=>a.tipo===(arquivo==="pdf"?"nota":"xml"))!.nome,tipo:arquivo,url:`/api/admin/emails?empresa=${lote.empresa}&id=${encodeURIComponent(email.id)}&anexo=${arquivo==="pdf"?"nota":"xml"}`}} aoCarregar={()=>setVistos(m=>{const k=keyVisita(email,arquivo);return m[k]?m:{...m,[k]:true};})}/>:<p className={styles.notice}>O {arquivo.toUpperCase()} não está anexado a este rascunho. Atualize os documentos antes de confirmar.</p>}
          </>:<>
            <p className={styles.notice}>NFS-e {item.nota} · pagamento recebido em {dataBr(item.recebimento)} · saldo a pagar {moeda(0)}. Este e-mail encaminha a regularização e não solicita novo pagamento.</p>
            <div className={styles.emailFields}>{!permiteEditar(email)?<dl className={`${styles.sentDetails} ${styles.full}`}><div><dt>Destinatários</dt><dd>{email.para}</dd></div><div><dt>Com cópia</dt><dd>{email.cc||"Sem cópia"}</dd></div><div><dt>Assunto</dt><dd>{resolverTextoEmail(email.assunto,email)}</dd></div></dl>:editaveis.map(f=><label key={f.key} className={f.longo||f.key==="assunto"?styles.full:undefined}>{f.label}{f.longo?<textarea className={styles.input} value={email[f.key]} maxLength={2000} disabled={busy||!permiteEditar(email)} onChange={e=>editar(f.key,e.target.value)}/>:<input className={styles.input} value={email[f.key]} maxLength={f.key==="assunto"?500:1000} disabled={busy||!permiteEditar(email)} onChange={e=>editar(f.key,e.target.value)}/>}</label>)}</div>
            <details className={styles.optional} open><summary>Prévia do e-mail e anexos da NFS-e {item.nota}</summary><p className={styles.intro}>De: {remetente||"Configuração pendente"} · Cópia de auditoria: {auditoria||"Não configurada"}</p><div className={styles.tabs}>{email.anexos.map(a=><a className={styles.button} href={`/api/admin/emails?empresa=${lote.empresa}&id=${encodeURIComponent(email.id)}&anexo=${a.tipo}`} key={a.tipo}>Conferir {a.tipo==="xml"?"XML":"PDF"}</a>)}</div><iframe className={styles.emailPreview} title={`Prévia da mensagem da NFS-e ${item.nota}`} sandbox="" srcDoc={htmlEmail(email,"/logo.png")}/></details>
            {email.tentativas.length>0&&<p className={styles.notice}>Histórico: {email.tentativas.map(t=>`${new Date(t.data).toLocaleString("pt-BR")} · ${t.status}`).join("; ")}. Uma mensagem aceita ou com retorno incerto não será reenviada por este lote.</p>}
          </>}
        </>}</div>
      </div>
      {modo==="documentos"?<>
        {pendentes.length>0&&<label className={styles.check}><input type="checkbox" checked={conferi} disabled={busy||!completos||!abertos} onChange={e=>setConferi(e.target.checked)}/><span>Conferi tomador, valores, datas, referência do pagamento e vínculo de todas as notas deste lote. {abertos?"A confirmação abaixo registra cada conferência.":"Abra o PDF e o XML de cada nota para habilitar esta confirmação."}</span></label>}
        <div className={styles.actions}><p>O registro da conferência é individual e fica salvo no sistema, mesmo quando você confirma o conjunto.</p>{pendentes.length>0&&<button className={styles.primary} disabled={busy||!abertos||!completos||!conferi} onClick={()=>void processar("conferir-documentos")}>{ocupado?"Registrando conferências…":`Confirmar conferência de ${pendentes.length} nota(s)`}</button>}<button className={conferidos===lote.itens.length?styles.primary:styles.button} disabled={busy||conferidos!==lote.itens.length} onClick={continuar}>Continuar para os e-mails</button></div>
      </>:loteEnviado?<div className={styles.actions}><p>Conferência e envios concluídos. Os PDFs, XMLs e registros de envio continuam disponíveis para consulta.</p><button className={styles.button} disabled={busy} onClick={continuar}>Voltar aos lotes</button></div>:<div className={styles.actions}><p>{edicoes?`${edicoes} mensagem(ns) com alterações ainda não salvas.`:`${aprovados.length} e-mail(s) aprovado(s) · ${enviados} aceito(s) pelo provedor.`} Salvar, aprovar e enviar são ações separadas.</p>{edicoes>0&&<><button className={styles.primary} disabled={busy} onClick={()=>void processar("salvar")}>Salvar edições do lote</button><button className={styles.button} disabled={busy} onClick={async()=>{if(await confirmar({titulo:"Descartar as edições não salvas?",subtitulo:"Rascunhos deste lote",descricao:"As alterações locais de texto e destinatários serão descartadas. As versões já salvas no sistema permanecem preservadas.",confirmar:"Descartar somente edições locais",tom:"atencao"}))setRascunhos({});}}>Descartar edições locais</button></>}<button className={styles.button} disabled={busy||!podeAprovar} onClick={()=>void processar("revisar")}>Aprovar {emAberto.length} mensagem(ns) sem enviar</button><button className={styles.primary} disabled={busy||edicoes>0||retornoIncerto||!aprovados.length} onClick={()=>void processar("enviar")}>Enviar {aprovados.length} e-mail(s) aprovado(s)</button></div>}
    </>}
    <div className={styles.actions}><p>{busy?"Aguarde a etapa em andamento. Uma resposta incerta pausa as próximas ações.":"Os documentos e aprovações são recuperados do sistema; atualizar não emite nem envia."}</p><button type="button" className={styles.button} disabled={ocupado||ocupadoExterno||edicoes>0||carregando} onClick={async()=>{if(await carregar())setIncerto(false);}}>Consultar situação do lote</button></div>
  </div>;
}
