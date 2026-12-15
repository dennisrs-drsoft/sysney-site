"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { documentoDoLink, limitarZoom, linhasXml, type DocumentoLeitor } from "@/lib/leitor-documentos";
import styles from "./leitor-documentos.module.css";

function Icon({path}:{path:string}) { return <svg aria-hidden="true" viewBox="0 0 24 24"><path d={path}/></svg>; }
const paths={menos:"M5 12h14",mais:"M5 12h14M12 5v14",anterior:"m15 6-6 6 6 6",proxima:"m9 6 6 6-6 6",download:"M12 3v12m-5-5 5 5 5-5M5 16v5h14v-5",mao:"M8 12V5a2 2 0 0 1 4 0v6-7a2 2 0 0 1 4 0v8-5a2 2 0 0 1 4 0v8c0 4-3 7-7 7h-1c-3 0-5-2-6-4l-3-5a2 2 0 0 1 3-2l2 2"};

export function LeitorDocumento({documento,aoCarregar}:{documento:DocumentoLeitor;aoCarregar?:(documento:DocumentoLeitor)=>void}) {
  return <LeitorConteudo key={`${documento.id}:${documento.url}`} documento={documento} aoCarregar={aoCarregar}/>;
}
function LeitorConteudo({documento:entrada,aoCarregar}:{documento:DocumentoLeitor;aoCarregar?:(documento:DocumentoLeitor)=>void}) {
  const [documento]=useState(entrada);
  const [pdf,setPdf]=useState<PDFDocumentProxy|null>(null),[xml,setXml]=useState<string[]>([]);
  const [pagina,setPagina]=useState(1),[zoom,setZoom]=useState(100),[zoomAjustado,setZoomAjustado]=useState(100),[ajustar,setAjustar]=useState(true),[largura,setLargura]=useState(800);
  const [erro,setErro]=useState(""),[carregando,setCarregando]=useState(true),[mao,setMao]=useState(true),[arrastando,setArrastando]=useState(false),[tentativa,setTentativa]=useState(0);
  const viewport=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null),render=useRef<RenderTask|null>(null),callback=useRef(aoCarregar),avisado=useRef(false);
  const drag=useRef<{id:number;x:number;y:number;left:number;top:number}|null>(null),id=useId();
  useEffect(()=>{callback.current=aoCarregar;},[aoCarregar]);
  const pronto=useCallback(()=>{if(!avisado.current){avisado.current=true;callback.current?.(documento);}},[documento]);
  useEffect(()=>{
    const el=viewport.current;if(!el)return;const observer=new ResizeObserver(entries=>setLargura(entries[0].contentRect.width));observer.observe(el);return()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    const abort=new AbortController();let loading:ReturnType<typeof import("pdfjs-dist")["getDocument"]>|undefined;let ativo=true;
    async function carregar(){
      try{
        setCarregando(true);setErro("");
        const url=new URL(documento.url,window.location.href);
        if(url.origin!==window.location.origin||!["http:","https:","blob:"].includes(url.protocol))throw Error("Este endereço não pertence ao sistema. Use o arquivo original para conferir o documento.");
        const resposta=await fetch(url,{credentials:"same-origin",cache:"no-store",signal:AbortSignal.any([abort.signal,AbortSignal.timeout(45000)])});
        if(resposta.redirected||resposta.status===401||resposta.status===403||resposta.headers.get("content-type")?.includes("text/html"))throw Error("Não foi possível acessar o documento com esta sessão. Entre novamente no painel e tente abrir o arquivo.");
        if(!resposta.ok)throw Error("O documento não pôde ser recuperado. Atualize a consulta e tente novamente.");
        const limite=documento.tipo==="xml"?3*1024*1024:30*1024*1024;
        if(Number(resposta.headers.get("content-length"))>limite)throw Error("O arquivo excede o limite do leitor. Use Baixar para analisar o original.");
        const reader=resposta.body?.getReader();if(!reader)throw Error("O arquivo não possui conteúdo para leitura.");
        const chunks:Uint8Array[]=[];let tamanho=0;
        while(true){const {done,value}=await reader.read();if(done)break;tamanho+=value.length;if(tamanho>limite){await reader.cancel();throw Error("O arquivo excede o limite do leitor. Use Baixar para analisar o original.");}chunks.push(value);}
        const bytes=new Uint8Array(tamanho);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
        if(!ativo)return;
        if(documento.tipo==="xml"){
          const texto=new TextDecoder().decode(bytes);
          if(/<!DOCTYPE|<!ENTITY/i.test(texto))throw Error("Este XML contém declarações externas. Baixe o original para análise em uma ferramenta apropriada.");
          const dom=new DOMParser().parseFromString(texto,"application/xml");
          if(dom.querySelector("parsererror"))throw Error("O conteúdo recebido não é um XML válido. Atualize os documentos e confira o arquivo original.");
          setXml(linhasXml(texto));setCarregando(false);pronto();
        }else{
          if(!new TextDecoder().decode(bytes.slice(0,1024)).includes("%PDF-"))throw Error("O conteúdo recebido não é um PDF válido. Atualize os documentos e tente novamente.");
          const lib=await import("pdfjs-dist");
          lib.GlobalWorkerOptions.workerSrc=new URL("pdfjs-dist/build/pdf.worker.min.mjs",import.meta.url).toString();
          loading=lib.getDocument({data:bytes,useSystemFonts:true,enableXfa:false});
          const documentoPdf=await loading.promise;if(ativo){setPdf(documentoPdf);setCarregando(false);}else await loading.destroy();
        }
      }catch(e){if(ativo&&!abort.signal.aborted){setErro(e instanceof Error?e.message:"Não foi possível abrir o documento.");setCarregando(false);}}
    }
    void carregar();return()=>{ativo=false;abort.abort();render.current?.cancel();void loading?.destroy();};
  },[documento,pronto,tentativa]);
  useEffect(()=>{
    if(!pdf||!canvas.current)return;let cancelado=false;const previous=render.current;previous?.cancel();
    async function desenhar(){try{
      await previous?.promise.catch(()=>{});if(cancelado)return;
      const page=await pdf!.getPage(pagina);if(cancelado||!canvas.current)return;
      const base=page.getViewport({scale:1}),scale=ajustar?Math.max(.25,(largura-48)/base.width):zoom/100;
      if(ajustar)setZoomAjustado(Math.round(scale*100));
      const view=page.getViewport({scale}),ratio=Math.min(window.devicePixelRatio||1,2,Math.sqrt(12_000_000/(view.width*view.height)));
      const el=canvas.current;el.width=Math.round(view.width*ratio);el.height=Math.round(view.height*ratio);el.style.width=`${view.width}px`;el.style.height=`${view.height}px`;
      const context=el.getContext("2d");if(!context)throw Error("Seu navegador não disponibilizou a área de leitura.");
      const task=page.render({canvas:el,canvasContext:context,viewport:view,transform:ratio!==1?[ratio,0,0,ratio,0,0]:undefined});render.current=task;
      await task.promise;if(!cancelado)pronto();
    }catch(e){if(!cancelado&&!(e instanceof Error&&e.name==="RenderingCancelledException"))setErro("Não foi possível desenhar esta página. Tente novamente ou baixe o PDF original.");}}
    void desenhar();return()=>{cancelado=true;render.current?.cancel();};
  },[pdf,pagina,zoom,ajustar,largura,pronto]);
  const paginas=documento.tipo==="pdf"?pdf?.numPages||1:Math.max(1,Math.ceil(xml.length/80));
  function mudarPagina(n:number){setPagina(n);viewport.current?.scrollTo({top:0,left:0});}
  function mudarZoom(n:number){setAjustar(false);setZoom(limitarZoom(n));}
  function inicio(e:PointerEvent<HTMLDivElement>){if(!mao||e.button!==0||e.pointerType==="touch")return;const el=viewport.current;if(!el)return;drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,left:el.scrollLeft,top:el.scrollTop};el.setPointerCapture(e.pointerId);setArrastando(true);e.preventDefault();}
  function mover(e:PointerEvent<HTMLDivElement>){const d=drag.current,el=viewport.current;if(!d||!el||d.id!==e.pointerId)return;el.scrollLeft=d.left+d.x-e.clientX;el.scrollTop=d.top+d.y-e.clientY;}
  function fim(){drag.current=null;setArrastando(false);}
  return <section className={styles.reader} aria-label={`Leitor de ${documento.tipo.toUpperCase()}`}>
    <div className={styles.toolbar}>
      <div className={styles.title}><strong>{documento.nome}</strong><small>{documento.tipo==="pdf"?"Documento PDF":"XML original · apresentação em trechos"}</small></div>
      <div className={styles.group} aria-label="Paginação"><button type="button" aria-label="Página anterior" disabled={carregando||pagina<=1} onClick={()=>mudarPagina(pagina-1)}><Icon path={paths.anterior}/></button><span className={styles.page} aria-live="polite">{documento.tipo==="xml"?"Trecho ":"Página "}{pagina} / {paginas}</span><button type="button" aria-label="Próxima página" disabled={carregando||pagina>=paginas} onClick={()=>mudarPagina(pagina+1)}><Icon path={paths.proxima}/></button></div>
      <div className={styles.group} aria-label="Ampliação"><button type="button" aria-label="Diminuir zoom" disabled={(ajustar&&documento.tipo==="pdf"?zoomAjustado:zoom)<=50} onClick={()=>mudarZoom((ajustar&&documento.tipo==="pdf"?zoomAjustado:zoom)-25)}><Icon path={paths.menos}/></button><span className={styles.zoom}>{ajustar&&documento.tipo==="pdf"?"Ajustado":`${zoom}%`}</span><button type="button" aria-label="Aumentar zoom" disabled={(ajustar&&documento.tipo==="pdf"?zoomAjustado:zoom)>=250} onClick={()=>mudarZoom((ajustar&&documento.tipo==="pdf"?zoomAjustado:zoom)+25)}><Icon path={paths.mais}/></button><button type="button" onClick={()=>{setZoom(100);setAjustar(true);viewport.current?.scrollTo({top:0,left:0});}}>Ajustar</button></div>
      <div className={styles.group}><button type="button" aria-pressed={mao} aria-label={mao?(documento.tipo==="xml"?"Ativar seleção de texto":"Ativar rolagem normal"):"Ativar arrastar documento"} title={mao?"Arrastar ativo; clique para usar a rolagem normal":"Clique para arrastar o documento"} onClick={()=>setMao(!mao)}><Icon path={paths.mao}/></button><a href={documento.url} download={documento.nome} data-document-download="true"><Icon path={paths.download}/>Baixar</a></div>
    </div>
    <div ref={viewport} className={`${styles.viewport} ${mao?styles.pan:""} ${arrastando?styles.dragging:""}`} tabIndex={0} role="region" aria-label="Área de leitura do documento" aria-describedby={`${id}-ajuda`} onPointerDown={inicio} onPointerMove={mover} onPointerUp={fim} onPointerCancel={fim} onLostPointerCapture={fim}>
      {carregando?<div className={styles.feedback} role="status"><span className={styles.skeleton}/><p>Carregando documento para conferência…</p></div>:erro?<div className={styles.feedback} role="alert"><strong>Não foi possível abrir o documento</strong><p>{erro}</p><button type="button" onPointerDown={e=>e.stopPropagation()} onClick={()=>setTentativa(n=>n+1)}>Tentar abrir novamente</button></div>:<div className={styles.paperArea}>{documento.tipo==="pdf"?<canvas ref={canvas} className={styles.paper} aria-label={`${documento.nome}, página ${pagina} de ${paginas}`}/>:<pre className={`${styles.paper} ${styles.xml}`} style={{fontSize:14*zoom/100}}>{xml.slice((pagina-1)*80,pagina*80).join("\n")}</pre>}</div>}
    </div>
    <p className={styles.hint} id={`${id}-ajuda`}>Arraste com o mouse para mover o documento ampliado. No celular, deslize a área de leitura. O download mantém o arquivo original.</p>
  </section>;
}

const ContextoLeitor=createContext<((documento:DocumentoLeitor)=>void)|null>(null);
export function useLeitorDocumento(){return useContext(ContextoLeitor);}
export function ProvedorLeitorDocumentos({children}:{children:ReactNode}) {
  const [documento,setDocumento]=useState<DocumentoLeitor|null>(null);
  useEffect(()=>{
    function abrir(e:MouseEvent){
      if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      const a=e.target instanceof Element?e.target.closest<HTMLAnchorElement>("a[href]"):null;
      if(!a||a.hasAttribute("download")||a.dataset.documentDownload||a.dataset.readerIgnore)return;
      const doc=documentoDoLink(a.href,a.getAttribute("data-document-name")||a.textContent||"",window.location.origin);
      if(doc){e.preventDefault();setDocumento(doc);}
    }
    document.addEventListener("click",abrir);return()=>document.removeEventListener("click",abrir);
  },[]);
  return <ContextoLeitor.Provider value={setDocumento}>{children}{documento&&<ModalLeitor key={documento.id} documento={documento} fechar={()=>setDocumento(null)}/>}</ContextoLeitor.Provider>;
}
function ModalLeitor({documento,fechar}:{documento:DocumentoLeitor;fechar:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null),id=useId();
  useEffect(()=>{const el=dialog.current;if(!el)return;const focus=document.activeElement instanceof HTMLElement?document.activeElement:null;el.showModal();const before=document.body.style.overflow;document.body.style.overflow="hidden";return()=>{el.close();document.body.style.overflow=before;focus?.focus({preventScroll:true});};},[]);
  return <dialog ref={dialog} className={styles.modal} aria-labelledby={id} onCancel={e=>{e.preventDefault();fechar();}}><header className={styles.modalHeader}><h2 id={id}>Conferência de documentos</h2><button type="button" onClick={fechar}>Fechar leitor</button></header><LeitorDocumento documento={documento}/></dialog>;
}
