"use client";
import Image from "next/image";
import { Children, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { moeda } from '@/lib/cobrancas';
import { usePagePulse, nudgeArrow } from './metricas/use-report-motion';
import s from './dados-financeiros.module.css';

export function FinanceIcon({tipo='chart'}:{tipo?:string}) {
  const paths:Record<string,string>={chart:'M3 3v18h18M7 16v-4m5 4V8m5 8V5',refresh:'M20 11a8 8 0 1 0-2 6M20 4v7h-7',arrow:'m14 6-6 6 6 6',detail:'M4 4h16v16H4zM8 9h8m-8 5h5',check:'m5 12 4 4L19 6',cash:'M3 5h18v14H3zM15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0',clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l3 2'};
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[tipo]||paths.chart}/></svg>;
}
export function FinanceNumber({valor, dinheiro=true}:{valor:number;dinheiro?:boolean}){
  const span=useRef<HTMLSpanElement>(null);
  useEffect(()=>{
    const element=span.current;if(!element)return;
    const format=(v:number)=>dinheiro?moeda(v):Math.round(v).toLocaleString('pt-BR');
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){element.textContent=format(valor);return;}
    let frame=0,start=0;
    const draw=(now:number)=>{start ||= now;const p=Math.min(1,(now-start)/650);element.textContent=format(Math.round(valor*(1-(1-p)**3)));if(p<1)frame=requestAnimationFrame(draw);};
    frame=requestAnimationFrame(draw);return()=>cancelAnimationFrame(frame);
  },[valor,dinheiro]);
  return <><span aria-hidden="true" ref={span}>{dinheiro?moeda(valor):valor.toLocaleString('pt-BR')}</span><span className={s.srOnly}>{dinheiro?moeda(valor):valor.toLocaleString('pt-BR')}</span></>;
}
export function FinanceLoading({concluidas,total=4}:{concluidas:number;total?:number}){
  return <div className={s.loading} role="status"><Image src="/sysney-cisne-carregamento.svg" alt="" width="40" height="40"/><div><strong>Atualizando o financeiro</strong><span>{concluidas} de {total} fontes consultadas</span><progress aria-label="Fontes financeiras carregadas" value={concluidas} max={total}/></div></div>;
}
export function FinancePager({pagina,total,onChange,rotulo='registros'}:{pagina:number;total:number;onChange:(p:number)=>void;rotulo?:string}){
  return <nav aria-label={`Paginação de ${rotulo}`} className={s.pager}>
    <button aria-label="Página anterior" disabled={pagina<=1} onClick={e=>{nudgeArrow(e.currentTarget,-1);onChange(pagina-1);}}><FinanceIcon tipo="arrow"/></button>
    <span aria-live="polite">{pagina} / {Math.max(1,total)}</span>
    <button aria-label="Próxima página" disabled={pagina>=total} onClick={e=>{nudgeArrow(e.currentTarget,1);onChange(pagina+1);}}><FinanceIcon tipo="arrow"/></button>
  </nav>;
}
export function useFinanceRows(rowHeight=58,min=2,max=10){
  const ref=useRef<HTMLDivElement>(null);const [count,setCount]=useState(min);
  const measured=useRef({width:0,height:0,row:rowHeight});
  useLayoutEffect(()=>{
    const element=ref.current;if(!element)return;
    const fit=()=>{
      if(measured.current.width!==window.innerWidth||measured.current.height!==window.innerHeight)measured.current={width:window.innerWidth,height:window.innerHeight,row:rowHeight};
      const table=element.querySelector('table');
      const rows=table?Array.from(table.querySelectorAll('tbody tr')):Array.from(element.children);
      const actual=Math.max(0,...rows.map(r=>r.getBoundingClientRect().height));
      measured.current.row=Math.max(measured.current.row,actual);
      const top=element.getBoundingClientRect().top+window.scrollY;
      const head=table?.querySelector('thead')?.getBoundingClientRect().height||0;
      setCount(Math.max(min,Math.min(max,Math.floor((window.innerHeight-top-head-95)/measured.current.row))));
    };
    fit();const observer=new ResizeObserver(fit);observer.observe(element);window.addEventListener('resize',fit);
    return()=>{observer.disconnect();window.removeEventListener('resize',fit);};
  });
  return {ref,count};
}
const compactStatsQuery='(max-width:600px)';
function watchStats(callback:()=>void){const m=matchMedia(compactStatsQuery);m.addEventListener('change',callback);return()=>m.removeEventListener('change',callback);}
export function FinanceStats({children,carregando=false,recolherNoCelular=false}:{children:ReactNode;carregando?:boolean;recolherNoCelular?:boolean}){
  const compact=useSyncExternalStore(watchStats,()=>matchMedia(compactStatsQuery).matches,()=>false);
  const [pagina,setPagina]=useState(1);const items=Children.toArray(children),paginas=Math.max(1,Math.ceil(items.length/2));
  const content=<div aria-busy={carregando}><div data-count={items.length} className={`${s.stats} ${s.walletStats}`}>{compact?items.slice((pagina-1)*2,pagina*2):items}</div>{compact&&paginas>1&&<div className={s.kpiPages}><span>Indicadores da carteira</span><FinancePager pagina={pagina} total={paginas} onChange={setPagina} rotulo="indicadores da carteira"/></div>}</div>;
  return compact&&recolherNoCelular?<details className={s.shortcuts}><summary>Indicadores da carteira · valores e previsões</summary>{content}</details>:content;
}
export function FinanceFilters({children,titulo,sempreRecolhido=false}:{children:ReactNode;titulo:string;sempreRecolhido?:boolean}){
  const compact=useSyncExternalStore(watchStats,()=>matchMedia(compactStatsQuery).matches,()=>false);
  const [expanded,setExpanded]=useState(false);
  const collapsible=compact||sempreRecolhido;
  return <div className={s.filterFrame}>{collapsible&&<button className={s.action} aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{titulo} · {expanded?'Fechar':'Abrir filtros'}</button>}{(!collapsible||expanded)&&children}</div>;
}
export function FinanceRecords<T>({items,title,render,resetKey=''}:{items:T[];title:string;render:(item:T)=>ReactNode;resetKey?:string}){
  return <Records key={resetKey} items={items} title={title} render={render}/>;
}
function Records<T>({items,title,render}:{items:T[];title:string;render:(item:T)=>ReactNode}){
  const [page,setPage]=useState(1);const {ref,count}=useFinanceRows(66,1,9);
  const pages=Math.max(1,Math.ceil(items.length/count)),current=Math.min(page,pages);
  const touch=useRef<{x:number;y:number}|null>(null);usePagePulse(ref,current);
  return <div className={s.records}>
    <div className={s.recordsTitle}><h2>{title}</h2><FinancePager pagina={current} total={pages} onChange={setPage} rotulo={title}/></div>
    <div data-finance-rows ref={ref} className={s.rows} tabIndex={0} aria-label={`${title}, use as setas para paginar`} onKeyDown={e=>{
      if(e.target!==e.currentTarget)return;
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();setPage(Math.max(1,Math.min(pages,current+(e.key==='ArrowRight'?1:-1))));}
    }} onTouchStart={e=>{if(e.touches.length===1)touch.current={x:e.touches[0].clientX,y:e.touches[0].clientY};}} onTouchEnd={e=>{
      const p=touch.current;touch.current=null;if(!p||e.changedTouches.length!==1)return;
      const dx=e.changedTouches[0].clientX-p.x,dy=e.changedTouches[0].clientY-p.y;
      if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.5)setPage(Math.max(1,Math.min(pages,current+(dx<0?1:-1))));
    }}>
      {items.slice((current-1)*count,current*count).map((item,i)=><div className={s.record} key={(current-1)*count+i}>{render(item)}</div>)}
      {!items.length&&<p className={s.empty}>Nenhum registro neste recorte. Ajuste os filtros para explorar outros períodos.</p>}
    </div><p className={s.caption}>{items.length?`${(current-1)*count+1}–${Math.min(current*count,items.length)} de ${items.length}`:'0 registros'} · Todos os registros permanecem acessíveis.</p>
  </div>;
}
