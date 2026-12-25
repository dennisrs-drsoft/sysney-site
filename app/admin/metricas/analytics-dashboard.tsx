"use client";

import Image from "next/image";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { requestReport, SessionExpired } from "./report-request";
import { portfolioDemos } from "@/lib/portfolio-demos";
import { FilterCombo } from "./filter-combo";
import { nudgeArrow, usePagePulse, useReportMotion, useSlidingIndicator } from "./use-report-motion";
import styles from "./analytics.module.css";

type Rank = { name: string; value: number };
type Row = { name: string; sessions: number; views: number; clicks: number; visibleMs: number; activeMs: number; opens: number; impressions: number; visits: number; depth: number };
type Report = {
  visits?: HistoryBatch;
  filters: {site?:string; page:string; source:string; device:string};
  preview?: boolean; truncated: boolean; generatedAt: string; period: { days: number; start: string; end: string };
  summary: { sessions: number; visitors: number; pageviews: number; clicks: number; visibleMs: number; activeMs: number; avgSessionMs: number; engagementRate: number; returning: number; projectOpens: number; projectSessions: number; engagedSessions?: number; contacts: number; submits: number; leads: number };
  timeline: Row[]; pages: Row[]; sections: Row[]; actions: Row[]; projects: Row[];
  sources: Rank[]; devices: Rank[]; viewports: Rank[]; screens: Rank[]; browsers: Rank[]; os: Rank[]; campaigns: Rank[]; mediums: Rank[]; referrers: Rank[]; landing: Rank[]; hours: Rank[]; languages: Rank[];
  options: { sites?: string[]; pages: string[]; sources: string[]; devices: string[] };
};

const format = new Intl.NumberFormat("pt-BR").format;
const durations = (ms: number) => {
  const seconds = Math.round(ms / 1000), minutes = Math.floor(seconds / 60);
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}min` : minutes ? `${minutes}min ${seconds % 60}s` : `${seconds}s`;
};
const percentage = (part: number, total: number) => total ? Math.round(part / total * 100) : 0;
const formatPercent = (value:number) => format(value)+"%";
const dayLabel = (value: string) => value.slice(8, 10) + "/" + value.slice(5, 7);
const colors = ["var(--aqua)", "var(--blue)", "var(--violet)", "var(--gold)", "var(--mint)"];
const names: Record<string, string> = { mobile: "Celular", desktop: "Desktop", tablet: "Tablet", "/": "Página inicial", "/criacao-de-sites": "Criação de sites", "/contato": "Contato", "/links": "Links", "/remodelacao-de-sites": "Remodelação de sites", "/404": "Página não encontrada (404)", ...Object.fromEntries(portfolioDemos.map(({slug,name})=>[slug,name])), pt: "Português", en: "Inglês", es: "Espanhol" };
function display(name: string): string {
  if (Object.hasOwn(names,name)) return names[name];
  const legacy:Record<string,string>={"meih carvalho":"Meih Carvalho","agora tem play":"Agora Tem Play","sysney":"SYSNEY","lacoste":"Lacoste","levi’s":"Levi’s","pronta entrega":"Pronta entrega"};
  if(Object.hasOwn(legacy,name))return legacy[name];
  if (name.startsWith("/portfolio/")) {
    const slug = name.split("/").at(-1) || "";
    return Object.hasOwn(names,slug) ? names[slug] : name;
  }
  return name;
}
function Icon({ type }: { type: string }) {
  const paths: Record<string, string> = { lock:"M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3", logout:"M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5", history:"M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l4 2", moon: "M21 13a9 9 0 0 1-10-10 9 9 0 1 0 10 10Z", sun:"M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4", users: "M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m15-13a3 3 0 1 1-6 0M8 11a4 4 0 1 0 0-8m12 18v-2a4 4 0 0 0-3-4", pages: "M4 5h16v14H4zM4 9h16M7 7h.01", click: "m5 4 14 9-7 1-3 7zM17 3l2 2", clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-14v5l3 2", chart: "M3 5v16h18M7 16l4-4 4 2 5-7", target: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-5a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z", download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5", refresh: "M20 11a8 8 0 1 0-2.34 6.66M20 4v7h-7", arrow: "M19 12H5m6-6-6 6 6 6", check:"m5 12 4 4L19 6" };
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[type] || paths.chart}/></svg>;
}

const MotionRevision = createContext("");

function AnimatedNumber({value,formatter=format}:{value:number;formatter?:(value:number)=>string}) {
  const revision=useContext(MotionRevision);
  return <CountingValue key={`${revision}:${value}`} value={value} formatter={formatter}/>;
}

function CountingValue({value,formatter}:{value:number;formatter:(value:number)=>string}) {
  const numberRef=useRef<HTMLSpanElement>(null);
  const [current,setCurrent]=useState(()=>typeof window!=="undefined"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches?value:0);
  useEffect(()=>{
    let frame=0;
    let started:number|undefined;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animate=(now:number)=>{
      started??=now;
      const progress=reduced||value===0?1:Math.min(1,(now-started)/1350);
      setCurrent(Math.round(value*(1-(1-progress)**2)));
      if(progress<1)frame=requestAnimationFrame(animate);
    };
    if (reduced || value === 0) return;
    const timer = window.setTimeout(() => { frame=requestAnimationFrame(animate); },
      numberRef.current?.closest("[data-assembling]") ? 290 : 0);
    return ()=>{window.clearTimeout(timer);cancelAnimationFrame(frame);};
  },[value]);
  return <span ref={numberRef} className={styles.animatedValue}><span aria-hidden="true">{formatter(current)}</span><span className={styles.srOnly}>{formatter(value)}</span></span>;
}

const loadingMessages = ["Consultando visitas e interações", "Lendo os dados recebidos", "Preparando os gráficos", "Audiência atualizada"];
type LoadProgress = 0 | 1 | 2 | 3;

function LoadingNotice({ progress }: { progress: LoadProgress }) {
  const remaining = 3 - progress;
  return <div className={styles.loadingPanel} role="status">
    <strong>{loadingMessages[progress]}</strong>
    <span>{progress} de 3 <span className={styles.stageDescription}>etapas · {remaining} {remaining === 1 ? "restante" : "restantes"}</span></span>
    <div className={styles.loadStages} role="progressbar" aria-label="Etapas da atualização" aria-valuemin={0} aria-valuemax={3} aria-valuenow={progress}>
      {["Consulta", "Leitura dos dados", "Painel atualizado"].map((stage, i) =>
        <span key={stage} title={stage} className={i < progress ? styles.stageDone : i === progress ? styles.stageCurrent : undefined}/>
      )}
    </div>
  </div>;
}

function Trend({ report }: { report: Report }) {
  const [metric, setMetric] = useState<"views" | "sessions" | "clicks">("views");
  const [selected, setSelected] = useState<number | null>(null);
  const graph = useRef<HTMLDivElement>(null);
  const [size,setSize] = useState({width:790,height:160});
  useLayoutEffect(() => {
    const element = graph.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setSize({width:entry.contentRect.width,height:entry.contentRect.height});
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const rows = report.timeline;
  const max = Math.ceil(Math.max(3, ...rows.map(row => row[metric])) / 3) * 3;
  const {width,height} = size;
  const left = 15 + format(max).length * 7, right = width - 22, bottom = height - 20;
  const step = (right-left) / Math.max(1,rows.length-1);
  const interval = Math.max(1, Math.ceil((rows.length - 1) / Math.max(1,Math.floor((right-left)/65))));
  const points = rows.map((row, i) => [left + (rows.length === 1 ? step / 2 : i * step), bottom - row[metric] / max * (bottom-10)]);
  // Keep each curve between the two measured values, including flat days and zeroes.
  const line = points.map(([x, y], i) => {
    if (!i) return `M${x} ${y}`;
    const [px, py] = points[i-1];
    return `C${px+step*.34} ${py} ${x-step*.34} ${y} ${x} ${y}`;
  }).join(" ");
  const index = Math.min(selected ?? Math.max(0, rows.length - 1), rows.length - 1);
  const focus = rows[index];
  return <section className={styles.trend}>
    <div className={styles.chartHeading}><h2>Evolução da audiência</h2>
      <div className={styles.metricSwitch}>{([["views", "Páginas"], ["sessions", "Visitas"], ["clicks", "Cliques"]] as const).map(([id, label]) => <button key={id} aria-pressed={metric === id} onClick={() => {setMetric(id); setSelected(null);}}>{label}</button>)}</div>
    </div>
    <div className={styles.chartNumber}><strong>{selected===null?<AnimatedNumber value={focus?.[metric]||0}/>:format(focus?.[metric]||0)}</strong><span>{focus ? dayLabel(focus.name) : "—"} · {metric==="views"?"páginas vistas":metric==="sessions"?"visitas":"cliques"}</span></div>
    <div ref={graph} className={styles.graph}><svg key={`${report.generatedAt}-${metric}`} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Evolução de ${metric === "views" ? "visualizações" : metric === "sessions" ? "visitas" : "cliques"}`}>
      <defs><linearGradient id="audience-area" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#69e5e3" stopOpacity=".42"/><stop offset="1" stopColor="#69e5e3" stopOpacity="0"/></linearGradient><linearGradient id="audience-line"><stop stopColor="#52bace"/><stop offset=".55" stopColor="#9cfcdf"/><stop offset="1" stopColor="#77dff0"/></linearGradient></defs>
      {[0, 1, 2, 3].map(n => {
        const y = bottom - (bottom-10)*n/3;
        return <g key={n}><line x1={left} x2={right} y1={y} y2={y} stroke="#8ab5c2" strokeOpacity=".21" strokeDasharray="4 6"/>
          <text x={left-8} y={y+4} textAnchor="end" fill="#bcd8df" fontSize="11">{format(max*n/3)}</text></g>;
      })}
      {points.length > 1 && <path className={styles.plotArea} fill="url(#audience-area)" d={`${line} L${right} ${bottom} H${left} Z`}/>}
      <path className={styles.plotLine} d={line} fill="none" stroke="url(#audience-line)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
      {selected!==null&&points[index]&&<line x1={points[index][0]} x2={points[index][0]} y1="8" y2={bottom} stroke="#bdedef" strokeOpacity=".45" strokeDasharray="3 4"/>}
      {points.map(([x,y], i) => <g key={rows[i].name}>
        <circle style={{animationDelay:`${330+i/Math.max(1,rows.length-1)*1280}ms`}} cx={x} cy={y} r={index===i ? 5 : 2.5} fill={index===i?"#fff":"#70e7dc"} opacity={rows.length>40&&index!==i?.4:1}/>
        {(i===0 || i===rows.length-1 || (i%interval===0 && right-x>46)) &&
          <text x={x} y={height-3} fontSize="11" fill="#bcd8df" textAnchor="middle">{dayLabel(rows[i].name)}</text>}
        <rect x={x-step/2} y="0" width={step} height={height} fill="transparent" onPointerEnter={()=>setSelected(i)} onPointerDown={()=>setSelected(i)}/>
      </g>)}
    </svg></div>
    <input className={styles.scrubber} aria-label="Explorar dia do gráfico" type="range" style={{"--scrub":`${100*Math.max(index,0)/Math.max(1,rows.length-1)}%`} as React.CSSProperties} min={0} max={Math.max(0,rows.length-1)} value={index<0?0:index} onChange={e=>setSelected(Number(e.target.value))}/>
  </section>;
}

// Measure only the space left below the heading. Paging never increases the panel height.
function usePanelPages(count: number, limit: number, overview: boolean, title: string) {
  const ref = useRef<HTMLDivElement>(null);
  const [capacity, setCapacity] = useState(limit);
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(count / capacity));
  const index = Math.min(page, pages - 1);
  const start = index * capacity;
  usePagePulse(ref, index);

  useLayoutEffect(() => {
    const body = ref.current;
    if (!body) return;
    const measure = () => {
      const css = getComputedStyle(body);
      const rowHeight = parseFloat(css.getPropertyValue("--row-size"));
      const columns = Number(css.getPropertyValue("--columns")) || 1;
      const header = body.querySelector("thead")?.offsetHeight ?? 0;
      const rows = rowHeight ? Math.max(1, Math.floor((body.clientHeight - header - 1) / rowHeight)) : limit;
      setCapacity(overview ? Math.min(rows, limit) : rows * columns);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    return () => observer.disconnect();
  }, [count, limit, overview]);

  const pager = !overview && pages > 1 && <div className={styles.pager}>
    <button aria-label={`Anterior em ${title}`} disabled={!index} onClick={e => { nudgeArrow(e.currentTarget, -1); setPage(index - 1); }}><Icon type="arrow"/></button>
    <span aria-live="polite">{index + 1}/{pages}</span>
    <button aria-label={`Próxima em ${title}`} disabled={index === pages - 1} onClick={e => { nudgeArrow(e.currentTarget, 1); setPage(index + 1); }}><Icon type="arrow"/></button>
  </div>;
  return { ref, start, end: start + capacity, pager };
}

type VisitPage = { path:string; first:number; clicks:number; visibleMs:number; activeMs:number };
type Visit = Omit<VisitPage,"path"> & { source:string; device:string; browser:string; os:string; pages:VisitPage[] };
type HistoryBatch = { items:Visit[]; total:number; offset:number; until:number };
const visitTime = new Intl.DateTimeFormat("pt-BR",{timeZone:"America/Sao_Paulo",hour:"2-digit",minute:"2-digit",second:"2-digit"});
const visitDate = new Intl.DateTimeFormat("pt-BR",{timeZone:"America/Sao_Paulo",day:"2-digit",month:"2-digit"});
const quantity = (n:number, one:string, many:string) => format(n)+" "+(n===1?one:many);

function VisitRoute({ visit, back, page }: {visit:Visit; back?:()=>void; page:string}) {
  const {ref,start,end,pager} = usePanelPages(visit.pages.length,6,false,"Percurso");
  const backButton = useRef<HTMLButtonElement>(null);
  useLayoutEffect(()=>{backButton.current?.focus({preventScroll:true});},[]);
  return <section className={`${styles.panel} ${styles.route}`}>
    <div className={styles.tableHeading}>
      {back ? <button ref={backButton} className={styles.backVisits} onClick={back}><Icon type="arrow"/> Todas as visitas</button> : <h2>Percurso da visita</h2>}
      {pager}
    </div>
    <div className={styles.visitMeta}>
      <strong>{visitDate.format(visit.first)} · {visitTime.format(visit.first)}</strong>
      <span>{visit.source} · {display(visit.device)} · {visit.browser} · {visit.os}</span>
      <span>{quantity(visit.pages.length,"página","páginas")} · {quantity(visit.clicks,"clique","cliques")} · {durations(visit.activeMs)} de tempo ativo</span>
    </div>
    <div ref={ref} className={styles.steps} aria-label="Páginas em ordem de acesso">
      {visit.pages.slice(start,end).map((step,i)=>
        <div className={styles.step} key={start+i} data-match={page===step.path}>
          <span className={styles.stop}>{start+i+1}</span>
          <div><strong title={step.path}>{display(step.path)}</strong>
            <small>{visitTime.format(step.first)} · {quantity(step.clicks,"clique","cliques")}</small>
          </div>
          <div><strong>{durations(step.visibleMs)} na tela</strong><small>{durations(step.activeMs)} ativo</small></div>
        </div>)}
    </div>
  </section>;
}

function VisitHistory({report,compact,client}:{report:Report;compact:boolean;client:boolean}) {
  const {visits,period,filters}=report;
  const [entries,setEntries]=useState(visits?.items ?? []);
  const [chosen,setChosen]=useState<number|null>(null);
  const [failed,setFailed]=useState<"session" | "retry" | null>(null);
  const listTitle="Histórico de visitas";
  const {ref,start,end,pager}=usePanelPages(visits?.total ?? 0,6,false,listTitle);
  const active=chosen!==null && chosen>=start && chosen<end ? chosen : start;
  const detail=compact && chosen!==null;
  const pending=!!visits && Math.min(end,visits.total)>entries.length;
  const returnTo=useRef<HTMLButtonElement|null>(null);
  function back(){
    setChosen(null);
    requestAnimationFrame(()=>returnTo.current?.focus({preventScroll:true}));
  }

  useEffect(()=>{
    if(!pending || !visits || failed) return;
    const controller = new AbortController();
    const query = new URLSearchParams({...filters, days:String(period.days),
      historyOffset:String(entries.length),historyUntil:String(visits.until)});
    async function nextBatch(){
      try {
        const data:HistoryBatch=(await requestReport(query,controller.signal,undefined,client ? filters.site ?? "" : undefined)).visits;
        if(data.until!==visits?.until || data.offset!==entries.length || !data.items.length) throw Error();
        if(!controller.signal.aborted) setEntries(old=>old.concat(data.items));
      } catch (error) {
        if (client && !controller.signal.aborted && error instanceof SessionExpired) { window.location.reload(); return; }
        if(!controller.signal.aborted) setFailed(error instanceof SessionExpired ? "session" : "retry");
      }
    }
    void nextBatch();
    return ()=>controller.abort();
  },[pending,visits,period.days,filters,entries.length,failed,client]);

  return <div className={styles.history} data-detail={detail} onKeyDown={e=>{if(detail && e.key==="Escape")back();}}>
    <section className={`${styles.panel} ${styles.visits}`}>
      <div className={styles.tableHeading}><div><h2>{listTitle}</h2>
        <p className={styles.sub}>Mais recentes primeiro · {quantity(visits?.total??0,"visita","visitas")}</p></div>{pager}</div>
      <div ref={ref} className={styles.visitList} aria-label={listTitle}>
        {!visits ? <p className={styles.emptySmall}>Histórico indisponível nesta versão do relatório.</p>
        : !visits.total ? <p className={styles.emptySmall}>Nenhuma visita neste período com os filtros atuais.</p>
        : pending ? <p role="status" className={styles.emptySmall}>{failed === "session" ? <a className={styles.textButton} href={client ? "/cliente/audiencia" : "/admin/metricas"}>Entrar novamente</a> : failed ? <>Atualize o painel ou <button className={styles.textButton} onClick={()=>setFailed(null)}>tente novamente</button>.</> : "Carregando visitas…"}</p>
        : entries.slice(start,end).map((visit,i)=>{
          const index=start+i;
          const entry=visit.pages[0].path;
          const route=filters.page && filters.page!==entry ? display(entry)+" → "+display(filters.page) : display(entry);
          return <button key={index} className={styles.visitRow} aria-pressed={!compact && index===active}
            onClick={e=>{returnTo.current=e.currentTarget;setChosen(index);}}>
            <span><strong>{visitTime.format(visit.first)}</strong><small>{visitDate.format(visit.first)}</small></span>
            <span><strong title={route}>{route}</strong>
              <small title={visit.source}>{visit.source} · {display(visit.device)}</small></span>
            <span><strong>{durations(visit.visibleMs)}</strong><small>{quantity(visit.pages.length,"página","páginas")}</small></span>
            <Icon type="arrow"/>
          </button>;
        })}
      </div>
    </section>
    {(!compact || detail) && !pending && entries[active] &&
      <VisitRoute visit={entries[active]} key={active} page={filters.page} back={compact?back:undefined}/>}
  </div>;
}

function useCardSwipe(enabled:boolean, change:(direction:number)=>void) {
  const origin=useRef<{x:number;y:number;id:number}|null>(null);
  return {
    onPointerDown(e:React.PointerEvent<HTMLDivElement>){
      origin.current=null;
      if(!enabled || !e.isPrimary || e.button!==0 ||
        (e.target as Element).closest("input,select,button,a,[role=slider],[role=button]"))return;
      // Leave the edges to Safari's back and forward gestures.
      if(e.clientX<21 || e.clientX>window.innerWidth-21)return;
      origin.current={x:e.clientX,y:e.clientY,id:e.pointerId};
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerCancel(){origin.current=null;},
    onPointerUp(e:React.PointerEvent<HTMLDivElement>){
      const start=origin.current;
      origin.current=null;
      if(!enabled || !start || e.pointerId!==start.id)return;
      const dx=e.clientX-start.x, dy=e.clientY-start.y;
      if(Math.abs(dx)>=44 && Math.abs(dx)>1.6*Math.abs(dy)) change(dx<0?1:-1);
    }
  };
}

function Ranking({ title, subtitle, items, total, limit=6, onDetails }: { title: string; subtitle?: string; items: Rank[]; total?: number; limit?: number; onDetails?: () => void }) {
  const {ref, start, end, pager} = usePanelPages(items.length, limit, Boolean(onDetails), title);
  const revision=useContext(MotionRevision);
  const denominator=total ?? items.reduce((sum,item)=>sum+item.value,0);
  const max=Math.max(1,denominator);
  return <section className={styles.panel}><div className={styles.tableHeading}><div><h2>{title}</h2>{subtitle&&<p className={styles.sub}>{subtitle}</p>}</div>{onDetails?<button className={styles.textButton} onClick={onDetails}>Detalhes<span className={styles.srOnly}> de {title.toLowerCase()}</span></button>:pager}</div>
    {items.length ? <div ref={ref} className={styles.rankList}>{items.slice(start,end).map((item,i)=><div className={styles.rank} key={item.name}><div><span title={item.name}>{display(item.name)}</span><strong><AnimatedNumber value={item.value}/> <small><AnimatedNumber value={percentage(item.value,denominator)} formatter={formatPercent}/></small></strong></div><div className={styles.track}><span key={revision} style={{"--bar":`${item.value/max*100}%`,"--stagger":`${i*35}ms`,"--tone":colors[(start+i)%colors.length]} as React.CSSProperties}/></div></div>)}</div> : <p className={styles.emptySmall}>Sem registros neste período.</p>}
  </section>;
}
function Devices({ report, onDetails }: { report: Report; onDetails?: () => void }) {
  const total=report.summary.sessions, items=report.devices;
  const [selectedDevice,setSelectedDevice]=useState<string|null>(null);
  const [hoveredDevice,setHoveredDevice]=useState<string|null>(null);
  const focusedDevice=items.find(item=>item.name===(hoveredDevice??selectedDevice));
  function toggle(name: string) {
    setSelectedDevice(previous => previous === name ? null : name);
  }
  const segments = !total ? null : items.map((item, i) => {
    const start = items.slice(0,i).reduce((sum,entry) => sum + entry.value, 0);
    return <circle key={item.name} cx="60" cy="60" r="49" pathLength="100" fill="none"
      stroke={colors[i % colors.length]} strokeWidth="16"
      strokeDasharray={`${item.value / total * 100} 100`} strokeDashoffset={-start / total * 100}
      data-active={focusedDevice ? focusedDevice.name === item.name : undefined}
      onPointerEnter={event => { if (event.pointerType !== "touch") setHoveredDevice(item.name); }}
      onPointerLeave={() => setHoveredDevice(null)} onClick={() => toggle(item.name)}/>;
  });
  return <section className={styles.panel}><div className={styles.tableHeading}><div><h2>Dispositivos</h2><p className={styles.sub}>Como o público acessa o site</p></div>{onDetails&&<button className={styles.textButton} onClick={onDetails}>Detalhes<span className={styles.srOnly}> de dispositivos</span></button>}</div>
    <div className={styles.deviceChart}>
    <div className={styles.donut}>
      <svg key={report.generatedAt} viewBox="0 0 120 120" aria-hidden="true">
        <g transform="rotate(-90 60 60)">
          {total ? segments : <circle cx="60" cy="60" r="49" fill="none" stroke="var(--empty-ring)" strokeWidth="16"/>}
        </g>
      </svg>
      <div>
        <strong hidden={!!focusedDevice}><AnimatedNumber value={total}/></strong>
        {focusedDevice && <strong key={focusedDevice.name}>{format(focusedDevice.value)}</strong>}
        <span>{focusedDevice ? display(focusedDevice.name) : "visitas"}</span>
      </div>
    </div>
    <div className={styles.legend}>
      {items.map((item,i) => <button type="button" key={item.name}
        aria-pressed={selectedDevice === item.name} data-active={focusedDevice?.name === item.name}
        aria-label={`${display(item.name)}, ${format(item.value)} visitas, ${percentage(item.value,total)}%`}
        onPointerEnter={event => { if (event.pointerType !== "touch") setHoveredDevice(item.name); }}
        onPointerLeave={() => setHoveredDevice(null)}
        onFocus={event => { if (event.currentTarget.matches(":focus-visible")) setHoveredDevice(item.name); }}
        onBlur={() => setHoveredDevice(null)} onClick={() => toggle(item.name)}>
        <span><i style={{background:colors[i%colors.length]}}/>{display(item.name)}</span>
        <strong><AnimatedNumber value={percentage(item.value,total)} formatter={formatPercent}/></strong>
      </button>)}
    </div>
    {!items.length&&<p className={styles.emptySmall}>Aguardando as primeiras visitas.</p>}
    </div>
  </section>;
}
function Journey({report,client}:{report:Report;client:boolean}) {
  const s=report.summary;
  const stages=[["Visitas ao site",s.sessions],client && s.engagedSessions !== undefined && !report.projects.length ? ["Visitas engajadas",s.engagedSessions] as const : ["Interagiram com projetos",s.projectSessions] as const,["Interesse em contato",s.contacts],["Contato confirmado",s.leads]] as const;
  return <section className={styles.panel}><h2>Jornada comercial</h2><p className={styles.sub}>Visitas únicas por ação · eventos independentes</p>
    <div className={styles.journey}>{stages.map(([label,value],i)=><div key={label}><div><span>{label}</span><strong><AnimatedNumber value={value}/> <small><AnimatedNumber value={percentage(value,s.sessions)} formatter={formatPercent}/></small></strong></div><div className={styles.track}><span key={report.generatedAt} style={{"--bar":`${percentage(value,s.sessions)}%`,"--stagger":`${i*35}ms`,"--tone":colors[i]} as React.CSSProperties}/></div></div>)}</div>
    <p className={styles.note}><AnimatedNumber value={s.submits}/> envios de formulário registrados · <AnimatedNumber value={s.returning}/> visitantes recorrentes no período</p>
  </section>;
}

function DetailTable({title,subtitle,rows,kind,limit=6,onDetails}:{title:string;subtitle:string;rows:Row[];kind:"pages"|"sections"|"projects"|"actions"|"attention";limit?:number;onDetails?:()=>void}) {
  const {ref, start, end, pager} = usePanelPages(rows.length,limit, Boolean(onDetails), title);
  const columns=kind==="attention"?["Página","Visitas","Tempo ativo","Média por visita"]:kind==="projects"?["Projeto","Visitas","Aberturas","Exibições","Tempo ativo"]:kind==="pages"?["Página","Visualizações","Cliques","Tempo médio ativo","Rolagem máx."]:kind==="sections"?["Seção","Visitas","Cliques","Tempo ativo"]:["Interação","Cliques","Visitas"];
  return <section className={styles.panel}><div className={styles.tableHeading}><div><h2>{title}</h2><p className={styles.sub}>{subtitle}</p></div>{onDetails?<button className={styles.textButton} onClick={onDetails}>Detalhes<span className={styles.srOnly}> de {title.toLowerCase()}</span></button>:pager}</div>
    {rows.length ? <div ref={ref} className={`${styles.tableScroll} ${onDetails?styles.overviewTable:""}`} tabIndex={0} aria-label={title}><table><thead><tr>{columns.map(c=><th key={c}>{c==="Visualizações"?<><span className={styles.fullColumn}>{c}</span><span className={styles.shortLabel}>Vistas</span></>:c}</th>)}</tr></thead><tbody>{rows.slice(start,end).map((row,i)=><tr key={row.name} style={{"--stagger":`${Math.min(i,8)*24}ms`} as React.CSSProperties}><th scope="row" title={row.name}>{display(row.name)}{!onDetails&&kind==="pages"&&row.name!=="/"&&display(row.name)!==row.name&&<small>{row.name}</small>}</th>{kind==="attention"?<><td>{format(row.sessions)}</td><td>{durations(row.activeMs)}</td><td>{durations(row.activeMs/Math.max(1,row.sessions))}</td></>:kind==="projects"?<><td>{format(row.visits)}</td><td>{format(row.opens)}</td><td>{format(row.impressions)}</td><td>{durations(row.activeMs)}</td></>:kind==="pages"?<><td>{format(row.views)}</td><td>{format(row.clicks)}</td><td>{durations(row.activeMs/Math.max(1,row.views))}</td><td>{row.depth}%</td></>:kind==="sections"?<><td>{format(row.sessions)}</td><td>{format(row.clicks)}</td><td>{durations(row.activeMs)}</td></>:<><td>{format(row.clicks)}</td><td>{format(row.sessions)}</td></>}</tr>)}</tbody></table></div>:<p className={styles.emptySmall}>Ainda não há dados para esta análise.</p>}
  </section>;
}
function Hours({report}:{report:Report}) {
  const values=new Map(report.hours.map(x=>[Number(x.name),x.value])),max=Math.max(1,...report.hours.map(x=>x.value));
  const [hour, setHour] = useState<number | null>(null);
  return <section className={styles.panel}>
    <div className={styles.tableHeading}>
      <div><h2>Horários de acesso</h2><p className={styles.sub}>Visualizações por hora · horário de Brasília</p></div>
      {hour !== null && <strong key={hour} className={styles.hourValue}>{hour}h · {format(values.get(hour) || 0)} visualizações</strong>}
    </div>
    <div className={styles.hours} onPointerLeave={() => setHour(null)} role="slider" tabIndex={0} aria-label="Visualizações por hora" aria-valuemin={0} aria-valuemax={23} aria-valuenow={hour ?? 0} aria-valuetext={`${hour ?? 0}h, ${format(values.get(hour ?? 0) || 0)} visualizações`}
      onFocus={() => setHour(current => current ?? 0)} onBlur={() => setHour(null)}
      onKeyDown={event => {
        const current = hour ?? 0;
        const next:Record<string, number> = {ArrowLeft:current-1, ArrowRight:current+1, ArrowDown:current-1, ArrowUp:current+1, Home:0, End:23};
        if (Object.hasOwn(next, event.key)) {
          event.preventDefault();
          setHour(Math.max(0, Math.min(23, next[event.key])));
        }
      }}>
      {Array.from({length:24}, (_,i) => <div key={i} data-active={hour === i}
        onPointerEnter={() => setHour(i)} onPointerDown={() => setHour(i)}>
        <span key={report.generatedAt} style={{"--bar":`${(values.get(i)||0)/max*100}%`,"--stagger":`${i*12}ms`} as React.CSSProperties}/>
      </div>)}
    </div>
    <div className={styles.hourLabels}><span>00h</span><span>06h</span><span>12h</span><span>18h</span><span>23h</span></div>
  </section>;
}
function exportReport(report:Report) {
  const escape=(value:string|number)=>`"${String(value).replace(/^[=+@-]/,"'$&").replace(/"/g,'""')}"`;
  const lines:(string|number)[][]=[["Site",report.filters.site||"sysney.com"],["Período",report.period.start,report.period.end],["Métrica","Valor"],...Object.entries(report.summary),["Categoria","Nome","Visitas","Visualizações","Cliques","Tempo ativo (ms)","Aberturas","Exibições","Visitas ao projeto"]];
  for(const kind of ["pages","sections","actions","projects"] as const)for(const row of report[kind])lines.push([kind,row.name,row.sessions,row.views,row.clicks,row.activeMs,row.opens,row.impressions,row.visits]);
  lines.push(["Categoria","Nome","Total"]);
  for(const kind of ["sources","devices","viewports","screens","browsers","os","campaigns","mediums","referrers","landing","hours","languages"] as const)for(const row of report[kind]||[])lines.push([kind,row.name,row.value]);
  const url=URL.createObjectURL(new Blob(["\uFEFF"+lines.map(line=>line.map(escape).join(";")).join("\r\n")],{type:"text/csv;charset=utf-8"}));
  const a=document.createElement("a");a.href=url;a.download=`${report.filters.site && report.filters.site !== "sysney.com" ? report.filters.site : "sysney"}-audiencia-${report.period.end}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

const optOutKey = "sysney-analytics-optout";
const preferenceEvent = "sysney:analytics-preference";

function watchPreference(update: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === optOutKey || event.key === null) update();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener("pageshow", update);
  window.addEventListener(preferenceEvent, update);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("pageshow", update);
    window.removeEventListener(preferenceEvent, update);
  };
}

function readPreference() {
  if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl ||
      navigator.doNotTrack === "1" || (window as Window & { doNotTrack?: string }).doNotTrack === "1") return "privacy";
  try {
    return localStorage.getItem(optOutKey) === "1" ? "ignored" : "included";
  } catch {
    return "unavailable";
  }
}

function VisitPreference() {
  const state = useSyncExternalStore(watchPreference, readPreference, () => "loading" as const);
  const [failed, setFailed] = useState(false);
  const ignored = state === "ignored" || state === "privacy";
  const hint = failed ? "Não foi possível salvar. Tente novamente."
    : state === "privacy" ? "Proteção do navegador ativa"
    : state === "unavailable" ? "Armazenamento bloqueado"
    : state === "loading" ? "Neste navegador"
    : ignored ? "Ativo neste navegador" : "Desativado neste navegador";

  function toggle() {
    try {
      if (ignored) localStorage.removeItem(optOutKey);
      else localStorage.setItem(optOutKey, "1");
      if (readPreference() !== (ignored ? "included" : "ignored")) {
        setFailed(true);
        return;
      }
      setFailed(false);
      window.dispatchEvent(new Event(preferenceEvent));
    } catch {
      setFailed(true);
    }
  }

  return <button type="button" className={styles.visitPreference} role="switch" aria-checked={ignored}
    aria-label="Ignorar meus acessos" aria-describedby="visit-preference-state"
    disabled={state !== "included" && state !== "ignored"} onClick={toggle}
    title="Vale para todas as páginas da SYSNEY abertas neste navegador. Os acessos anteriores são preservados.">
    <span className={styles.switchTrack} aria-hidden="true"/>
    <span>Ignorar meus acessos<small id="visit-preference-state" role="status" data-error={failed}>{hint}</small></span>
  </button>;
}

function watchTheme(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener("sysney:theme", update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener("sysney:theme", update);
  };
}
function readTheme() {
  try { return localStorage.getItem("sysney-audience-theme") !== "light"; } catch { return true; }
}

export default function AnalyticsDashboard({client=false}:{client?:boolean}) {
  const pinnedSite=useRef("");
  const dashboard=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!client) return;
    const root=dashboard.current;
    let check: AbortController | undefined;
    function conceal(){
      check?.abort();
      if(root) root.style.visibility="hidden";
    }
    async function restore(){
      if(document.hidden) return conceal();
      check?.abort();
      const controller=new AbortController();
      check=controller;
      try {
        const response=await fetch("/api/cliente/audiencia",{
          method:"HEAD", cache:"no-store", redirect:"manual", signal:controller.signal,
          headers:pinnedSite.current ? {"X-Audience-Site":pinnedSite.current} : undefined,
        });
        if(controller.signal.aborted) return;
        if(!response.ok) return window.location.reload();
        if(root) root.style.visibility="";
      } catch {
        if(!controller.signal.aborted) window.location.reload();
      }
    }
    function resumed(event:PageTransitionEvent){ if(event.persisted) void restore(); }
    document.addEventListener("visibilitychange",restore);
    window.addEventListener("pagehide",conceal);
    window.addEventListener("pageshow",resumed);
    return ()=>{
      check?.abort();
      document.removeEventListener("visibilitychange",restore);
      window.removeEventListener("pagehide",conceal);
      window.removeEventListener("pageshow",resumed);
    };
  },[client]);
  const [showFilters,setShowFilters] = useState(false);
  const filterBar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!showFilters) return;
    const close = (event: Event) => {
      if (!filterBar.current?.contains(event.target as Node)) setShowFilters(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
    };
  }, [showFilters]);
  const [site,setSite]=useState("");
  const [days,setDays]=useState(30),[page,setPage]=useState(""),[source,setSource]=useState(""),[device,setDevice]=useState(""),[refresh,setRefresh]=useState(0);
  const [report,setReport]=useState<Report|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState<Error|null>(null);
  const [progress,setProgress]=useState<LoadProgress|null>(0);
  const periodRef = useSlidingIndicator<HTMLDivElement>(days);
  const pageFocus = client && !report?.projects.length;
  const reportViews = [
    {id:"overview",label:"Visão geral",icon:"chart"},
    {id:"content",label:pageFocus?"Páginas e entradas":"Páginas e projetos",icon:"pages"},
    {id:"interactions",label:"Cliques e seções",icon:"click"},
    {id:"acquisition",label:"Origem e conversão",icon:"target"},
    {id:"technology",label:"Dispositivos e horários",icon:"clock"},
    {id:"history",label:"Histórico de visitas",icon:"history"},
  ] as const;
  type ReportView = typeof reportViews[number]["id"];
  const { selected, select, view, card, compact, navRef, reportRef } = useReportMotion<ReportView>("overview", !!report);
  const savedNight = useSyncExternalStore(watchTheme, readTheme, () => true);
  const [override, setNight] = useState<boolean>();
  const night = override ?? savedNight;
  function switchTheme() {
    try {
      localStorage.setItem("sysney-audience-theme", night ? "light" : "dark");
      window.dispatchEvent(new Event("sysney:theme"));
      setNight(undefined);
    } catch { setNight(!night); }
  }
  // Keep the desktop layout intact. On small screens the same ordering
  // drives swipes, arrows and the shortcuts from the overview.
  function mobileOrder(tab:ReportView){
    if(!report || !s)return [];
    const counts:Record<ReportView,number[]> = {
      overview:[s.sessions,report.devices.length,report.sources.length,pageFocus ? report.actions.length : report.projects.length,report.pages.length],
      content:[pageFocus ? report.pages.length : report.projects.length,report.pages.length,report.landing.length],
      interactions:[report.sections.length,report.actions.length],
      acquisition:[report.sources.length,s.sessions,report.campaigns.length,report.referrers?.length,report.mediums?.length],
      technology:[report.devices.length,report.hours.length,report.viewports.length,report.browsers.length,report.os.length,report.screens.length,report.languages.length],
      history:[s.sessions],
    };
    const pagesIndex=tab==="overview"?4:tab==="content"?1:-1;
    const priority=(index:number)=>(counts[tab][index]?0:2)+(index===pagesIndex?0:1);
    return counts[tab].map((_,i)=>i).sort((a,b)=>priority(a)-priority(b));
  }
  function openDetails(next: ReportView, index = 0) {
    select(next, compact ? Math.max(0,mobileOrder(next).indexOf(index)) : 0);
    document.getElementById(`analytics-view-${next}`)?.focus({preventScroll:true});
    document.getElementById("analytics-reports")?.scrollIntoView({block:"nearest"});
  }
  useEffect(()=>{
    const controller=new AbortController();
    let completionFrame=0;
    let feedbackTimer:ReturnType<typeof setTimeout>|undefined;
    async function load(){
      setLoading(true);setError(null);setProgress(0);
      const started=performance.now();
      try{
        const query=new URLSearchParams({days:String(days),site,page,source,device});
        const next:Report=await requestReport(query,controller.signal,()=>setProgress(1),client ? pinnedSite.current : undefined);
        if(controller.signal.aborted)return;
        setProgress(2);
        if(client) pinnedSite.current=next.filters.site!;
        setReport(next);
        completionFrame=requestAnimationFrame(()=>{
          if(controller.signal.aborted)return;
          setProgress(3);
          feedbackTimer=setTimeout(()=>setProgress(null),Math.max(650,1000-(performance.now()-started)));
        });
      }catch(e){
        if(!controller.signal.aborted){
          if(client && e instanceof SessionExpired) {
            setReport(null);
            setPage("");setSource("");setDevice("");setShowFilters(false);
          }
          setError(e instanceof Error ? e : new Error("Não foi possível carregar os dados."));
          setProgress(null);
        }
      }
      finally{if(!controller.signal.aborted)setLoading(false);}
    }
    void load();return ()=>{controller.abort();cancelAnimationFrame(completionFrame);clearTimeout(feedbackTimer);};
  },[days,site,page,source,device,refresh,client]);
  useEffect(() => {
    if (!error || error instanceof SessionExpired) return;
    const retry = () => setRefresh(n => n + 1);
    window.addEventListener("online", retry, {once:true});
    return () => window.removeEventListener("online", retry);
  }, [error]);
  const multipleSites=!client && (!!site || (report?.options.sites?.length ?? 0)>1);
  const s=report?.summary;
  const metrics=s?[
    {label:"Visitas",value:s.sessions,caption:"Sessões de navegação",icon:"users"},
    {label:"Visitantes",value:s.visitors,caption:"Navegadores distintos",icon:"target"},
    {label:"Páginas vistas",value:s.pageviews,caption:"Visualizações registradas",icon:"pages"},
    {label:"Tempo ativo médio",value:s.avgSessionMs,formatter:durations,caption:"Por visita",icon:"clock"},
    {label:"Cliques",value:s.clicks,caption:"Em links e controles",icon:"click"},
    {label:"Engajamento",value:s.engagementRate,formatter:formatPercent,caption:"Visitas com interação",icon:"chart"}
  ]:[];
  function reportGroups() {
    if (!report || !s) return [];
    switch (view) {
      case "history": return [{layout:"",tiles:[<VisitHistory client={client} key={report.generatedAt} report={report} compact={compact}/>]}];
      case "overview": return [
        {layout:styles.heroGrid, tiles:[
          <Trend report={report} key="overview-0-0"/>,
          <Devices report={report} onDetails={()=>openDetails("technology")} key="overview-0-1"/>,
          <Ranking title="Origem do público" subtitle="Visitas por canal" items={report.sources} total={s.sessions} limit={5} onDetails={()=>openDetails("acquisition")} key="overview-0-2"/>
        ]},
        {layout:styles.two, tiles:[
          pageFocus ? <DetailTable title="Cliques e ações" subtitle="Onde os visitantes interagem" rows={report.actions} kind="actions" limit={4} onDetails={()=>openDetails("interactions",1)} key="overview-actions"/> :
          <DetailTable title="Projetos mais procurados" subtitle="Aberturas, exibições e visitas" rows={report.projects} kind="projects" limit={4} onDetails={()=>openDetails("content")} key="overview-1-0"/>,
          <DetailTable title="Páginas mais acessadas" subtitle="Visualizações, cliques e rolagem" rows={report.pages} kind="pages" limit={compact ? 10 : 4} onDetails={()=>openDetails("content",1)} key="overview-1-1"/>
        ]}
      ];
      case "content": return [
        {layout:styles.two, tiles:[
          pageFocus ? <DetailTable title="Tempo por página" subtitle="Páginas em ordem de tempo ativo total" rows={[...report.pages].sort((a,b)=>b.activeMs-a.activeMs)} kind="attention" key="content-time"/> :
          <DetailTable title="Projetos mais procurados" subtitle="Aberturas dos cartões, visitas às demonstrações e exibições na galeria" rows={report.projects} kind="projects" key="content-0-0"/>,
          <DetailTable title="Páginas mais acessadas" subtitle="Volume de visualizações, interesse e profundidade de rolagem" rows={report.pages} kind="pages" key="content-0-1"/>
        ]},
        {layout:"", tiles:[<Ranking title="Páginas de entrada" subtitle="Onde começaram as visitas" items={report.landing} total={s.sessions} key="landing"/>]}
      ];
      case "interactions": return [
        {layout:styles.two, tiles:[
          <DetailTable title="Atenção por seção" subtitle="Tempo ativo por bloco de conteúdo" rows={report.sections} kind="sections" key="interactions-0-0"/>,
          <DetailTable title="Cliques e ações" subtitle="Elementos acionados e localização na página" rows={report.actions} kind="actions" key="interactions-0-1"/>
        ]}
      ];
      case "acquisition": return [
        {layout:styles.two, tiles:[
          <Ranking title="Origem do público" subtitle="Visitas por canal de aquisição" items={report.sources} total={s.sessions} key="acquisition-0-0"/>,
          <Journey client={client} report={report} key="acquisition-0-1"/>
        ]},
        {layout:styles.three, tiles:[
          <Ranking title="Campanhas" subtitle="Identificadas pelos parâmetros UTM" items={report.campaigns} total={s.sessions} key="acquisition-1-0"/>,
          <Ranking title="Domínios de referência" subtitle="Sites externos que direcionaram visitas" items={report.referrers||[]} total={s.sessions} key="acquisition-1-1"/>,
          <Ranking title="Meios de aquisição" subtitle="Mídia, redes sociais e outras campanhas identificadas por UTM" items={report.mediums||[]} total={s.sessions} key="acquisition-1-2"/>
        ]}
      ];
      case "technology": return [
        {layout:styles.two, tiles:[
          <Devices report={report} key="technology-0-0"/>,
          <Hours report={report} key="technology-0-1"/>
        ]},
        {layout:styles.deviceRanks, tiles:[
          <Ranking title="Área útil" subtitle="Resolução disponível ao site" items={report.viewports} key="technology-1-0"/>,
          <Ranking title="Navegadores" items={report.browsers} total={s.sessions} key="technology-1-1"/>,
          <Ranking title="Sistemas operacionais" items={report.os} total={s.sessions} key="technology-1-2"/>,
          <Ranking title="Resolução total de tela" items={report.screens} key="technology-1-3"/>,
          <Ranking title="Idiomas das páginas" items={report.languages} key="technology-1-4"/>
        ]}
      ];
    }
  }
  const groups = reportGroups();
  const allTiles = groups.flatMap(group => group.tiles);
  const tiles = mobileOrder(view).map(index=>allTiles[index]);
  const swipe = useCardSwipe(compact && tiles.length>1 && selected===view, direction=>{
    const next=card+direction;
    if(next>=0 && next<tiles.length)select(view,next);
  });
  if(client && error instanceof SessionExpired) {
    return <main className={`${styles.app} ${styles.access}`} data-theme={night?"dark":"light"}>
      <div role="alert">
        <Image src="/sysney-cisne.svg" alt="SYSNEY" width={74} height={90} unoptimized/>
        <h1>Audiência do site</h1>
        <p>{error.message}</p>
        <a href="/.auth/login/github?post_login_redirect_uri=/cliente/audiencia"><Icon type="lock"/> Entrar novamente</a>
      </div>
    </main>;
  }
  return <div ref={dashboard} className={styles.app} data-theme={night?"dark":"light"} data-report={selected}>
    <header className={styles.header}>
      <div className={styles.brand}>
        {progress === null
          ? <Image src="/logo.png" alt="SYSNEY" width={42} height={42}/>
          : <Image src={progress === 3 ? "/sysney-cisne.svg" : "/sysney-cisne-carregamento.svg"} alt="SYSNEY" width={42} height={42} unoptimized/>}
        <span>SYSNEY<small>INTELIGÊNCIA COMERCIAL</small></span>
      </div>
      {progress !== null && <LoadingNotice progress={progress}/>}
      <div className={styles.utilities}>
        <button className={styles.themeToggle} type="button" aria-label="Modo escuro" aria-pressed={night}
          title={night?"Usar tema claro":"Usar tema escuro"} onClick={switchTheme}><Icon type={night?"sun":"moon"}/></button>
        {client ? <a href="/.auth/logout?post_logout_redirect_uri=/"><Icon type="logout"/> Sair</a> :
          <a href="/admin"><Icon type="arrow"/> Administração</a>}
      </div>
    </header>
    <main className={styles.main}>
      <div className={styles.intro}>
        <div><h1>Audiência do site</h1><p>{client ? "Acompanhe as visitas e os contatos do seu site." : "Visitas, projetos e interesse comercial."}</p></div>
        <div className={styles.headerActions}>
          {client ? <span className={styles.clientSite} title={report?.filters.site}>
            <Icon type="lock"/><strong>{report?.filters.site ?? (error ? "Acesso restrito" : "Verificando acesso…")}</strong>
          </span> : <VisitPreference/>}
          <button aria-label={loading?"Atualizando":"Atualizar"} aria-busy={loading} className={progress!==null?styles.refreshBusy:undefined} onClick={()=>setRefresh(n=>n+1)} disabled={loading}><Icon type="refresh"/><span>{loading?"Atualizando":"Atualizar"}</span></button>
          <button aria-label="Exportar CSV" title="Exportar CSV" className={styles.primary} disabled={!report||loading||!!error} onClick={()=>report&&exportReport(report)}><Icon type="download"/><span>Exportar CSV</span></button>
        </div>
      </div>
      <div ref={filterBar} className={styles.filterBar} onKeyDown={e=>{if(showFilters && e.key==="Escape"){setShowFilters(false);document.getElementById("toggle-filters")?.focus();}}}><div ref={periodRef} role="group" className={styles.period} aria-label="Período">{[[1,"Hoje"],[7,"7 dias"],[30,"30 dias"],[90,"90 dias"]].map(([value,label])=><button key={value} aria-pressed={days===value} onClick={()=>{select(selected);setDays(Number(value));}}>{label}</button>)}</div>
        <button id="toggle-filters" className={styles.filterToggle} type="button" aria-controls="audience-filters" aria-expanded={showFilters} onClick={()=>setShowFilters(!showFilters)}>Filtros{[site,page,source,device].some(Boolean)?" ("+[site,page,source,device].filter(Boolean).length+")":""}</button>
        <div id="audience-filters" className={styles.selects} data-open={showFilters}>
          {multipleSites && <FilterCombo label="Site" all="sysney.com" value={site}
            options={report?.options.sites?.filter(s=>s!=="sysney.com") ?? []}
            onChange={value=>{if(value!==site){select(selected);setPage("");setSource("");setDevice("");setSite(value);setReport(null);}}}/>}
          <FilterCombo label="Página" all={multipleSites?"Todas":"Todas as páginas"} value={page} options={report?.options.pages ?? []}
            format={display} onChange={value => { select(selected); setPage(value); }}/>
          <FilterCombo label="Origem" all={multipleSites?"Todas":"Todas as origens"} value={source} options={report?.options.sources ?? []}
            onChange={value => { select(selected); setSource(value); }}/>
          <FilterCombo label="Dispositivo" all="Todos" value={device} options={report?.options.devices ?? []}
            format={display} onChange={value => { select(selected); setDevice(value); }}/>
        </div>
      </div>
      {!error && <div className={styles.status} aria-live="polite">{report?.preview&&<span className={styles.preview}>Prévia local · dados de teste</span>}<span>{report? `${dayLabel(report.period.start)} a ${dayLabel(report.period.end)} · horário de Brasília`:"Preparando a primeira consulta"}</span>{report?.truncated&&<span>Limite de registros atingido. Reduza o período.</span>}{s?.sessions===0&&!loading&&<span className={styles.emptyStatus}><Icon type="chart"/> Sem visitas neste recorte. As métricas aparecem quando novas visitas são registradas.</span>}</div>}
      {error && <div role="alert" className={styles.error}>
        <p>{error.message}{report && " Exibindo a última consulta."}</p>
        {error instanceof SessionExpired
          ? <a href={client ? "/.auth/login/github?post_login_redirect_uri=/cliente/audiencia" : "/admin/metricas"}>Entrar novamente</a>
          : <button onClick={()=>setRefresh(n=>n+1)}>Tentar novamente</button>}
      </div>}
      {!report&&loading&&<div aria-label="Carregando métricas" className={styles.skeletonContent}><div className={styles.skeletonGrid}>{Array.from({length:6},(_,i)=><div key={i} className={styles.skeleton}/>)}</div><div className={styles.heroGrid}>{Array.from({length:3},(_,i)=><div key={i} className={`${styles.skeleton} ${styles.chartSkeleton}`}/>)}</div></div>}
      {report&&s&&<MotionRevision.Provider value={report.generatedAt}><div className={styles.content} aria-busy={loading}>
        <div className={styles.metrics}>{metrics.map(({label,value,caption,icon,formatter},i)=><section className={styles.kpi} key={label} style={{"--delay":`${i*35}ms`} as React.CSSProperties}><div><span>{label}</span><Icon type={icon}/></div><strong><AnimatedNumber value={value} formatter={formatter}/></strong><small>{caption}</small></section>)}</div>
        <nav ref={navRef} id="analytics-reports" className={styles.reportNav} aria-label="Relatórios de audiência">
          {reportViews.map((item,i)=><button aria-label={item.label} id={`analytics-view-${item.id}`} key={item.id} aria-pressed={selected===item.id} aria-controls="analytics-report-content" onClick={()=>select(item.id)}><Icon type={item.icon}/><span>{item.label}</span><span className={styles.shortLabel}>{["Resumo","Páginas","Cliques","Origem","Acessos","Histórico"][i]}</span></button>)}
        </nav>
        {compact && tiles.length>1 && <div className={styles.cardNav} aria-label="Cartões da aba" role="group">
          <button aria-label="Cartão anterior" disabled={card===0} onClick={e=>{nudgeArrow(e.currentTarget, -1);select(view,card-1);}}><Icon type="arrow"/></button>
          <span aria-live="polite">{card+1} de {tiles.length} <span className={styles.hint}>· Deslize para navegar</span></span>
          <button aria-label="Próximo cartão" disabled={card+1>=tiles.length} onClick={e=>{nudgeArrow(e.currentTarget, 1);select(view,card+1);}}><Icon type="arrow"/></button>
        </div>}
        <div ref={reportRef} {...swipe} id="analytics-report-content" className={styles.reportContent} data-view={view} key={view+card} aria-label={reportViews.find(item=>item.id===view)?.label}>
          {compact ? tiles[card] : groups.map(({layout,tiles}, i) =>
            layout ? <div className={layout} key={i}>{tiles}</div> : tiles)}

        </div>
        <footer className={styles.footer}>Medição por identificadores aleatórios de navegador e sessão. Tempo ativo considera interação recente e aba visível. Atualizado às {new Date(report.generatedAt).toLocaleTimeString("pt-BR",{timeZone:"America/Sao_Paulo",hour:"2-digit",minute:"2-digit"})}.</footer>
      </div></MotionRevision.Provider>}
    </main>
  </div>;
}
