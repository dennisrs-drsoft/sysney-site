"use client";
import {Children,isValidElement,type ReactNode} from 'react';
import {useReportMotion} from './metricas/use-report-motion';
import {FinancePager} from './dados-financeiros';
import s from './dados-financeiros.module.css';
function title(node:ReactNode):string{
  if(!isValidElement<{children?:ReactNode}>(node))return '';
  if(node.type==='h2'||node.type==='h3')return Children.toArray(node.props.children).filter(c=>typeof c==='string').join('');
  return Children.toArray(node.props.children).map(title).find(Boolean)||'';
}
/** Read-only report sections, preserving their existing calculations and contents. */
export function PaineisDados({children,titulos=[]}:{children:ReactNode;titulos?:string[]}){
  const cards=Children.toArray(children);const {card:current,select,reportRef}=useReportMotion('relatorio',true);
  const index=Math.min(current,cards.length-1);
  return <div className={s.dashboard}>
    <div className={s.heading}><nav className={`${s.tabs} ${s.reportTabs}`} aria-label="Relatórios financeiros">{cards.map((card,i)=><button key={i} aria-pressed={index===i} onClick={()=>select('relatorio',i)}>{titulos[i]||title(card)||`Relatório ${i+1}`}</button>)}</nav><FinancePager pagina={index+1} total={cards.length} onChange={p=>select('relatorio',p-1)} rotulo="relatórios"/></div>
    <div className={s.report} ref={reportRef}>{cards[index]}</div>
  </div>;
}
