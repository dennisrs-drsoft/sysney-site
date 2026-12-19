"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import styles from "./analytics.module.css";

type Rank = { name: string; value: number };
type Row = { name: string; sessions: number; views: number; clicks: number; visibleMs: number; activeMs: number; opens: number; impressions: number; visits: number; depth: number };
type Report = {
  preview?: boolean; truncated: boolean; generatedAt: string; period: { days: number; start: string; end: string };
  summary: { sessions: number; visitors: number; pageviews: number; clicks: number; visibleMs: number; activeMs: number; avgSessionMs: number; engagementRate: number; returning: number; projectOpens: number; projectSessions: number; contacts: number; submits: number; leads: number };
  timeline: Row[]; pages: Row[]; sections: Row[]; actions: Row[]; projects: Row[];
  sources: Rank[]; devices: Rank[]; viewports: Rank[]; screens: Rank[]; browsers: Rank[]; os: Rank[]; campaigns: Rank[]; mediums: Rank[]; referrers: Rank[]; landing: Rank[]; hours: Rank[]; languages: Rank[];
  options: { pages: string[]; sources: string[]; devices: string[] };
};

const format = (n: number) => new Intl.NumberFormat("pt-BR").format(n);
const durations = (ms: number) => {
  const seconds = Math.round(ms / 1000), minutes = Math.floor(seconds / 60);
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}min` : minutes ? `${minutes}min ${seconds % 60}s` : `${seconds}s`;
};
const percentage = (part: number, total: number) => total ? Math.round(part / total * 100) : 0;
const dayLabel = (value: string) => value.slice(8, 10) + "/" + value.slice(5, 7);
const colors = ["#31b7c3", "#467cb9", "#9b8ac5", "#d8aa59", "#86a2ae"];
const names: Record<string, string> = { mobile: "Celular", desktop: "Desktop", tablet: "Tablet", "/": "Página inicial", "/criacao-de-sites": "Criação de sites", "/contato": "Contato", "/links": "Links", "/remodelacao-de-sites": "Remodelação de sites", aurea: "Áurea", russ: "RUSS", blackwood: "Blackwood", brasa: "Brasa", lumina: "Lumina", north: "North", orbe: "Orbe", pulso: "Pulso", vertice: "Vértice", pt: "Português", en: "Inglês", es: "Espanhol" };
function display(name: string): string {
  if (names[name]) return names[name];
  const legacy:Record<string,string>={"meih carvalho":"Meih Carvalho","agora tem play":"Agora Tem Play","sysney":"SYSNEY","lacoste":"Lacoste","levi’s":"Levi’s","pronta entrega":"Pronta entrega"};
  if(legacy[name])return legacy[name];
  if (name.startsWith("/portfolio/")) return names[name.split("/").at(-1) || ""] || name;
  return name;
}
function Icon({ type }: { type: string }) {
  const paths: Record<string, string> = { users: "M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m15-13a3 3 0 1 1-6 0M8 11a4 4 0 1 0 0-8m12 18v-2a4 4 0 0 0-3-4", pages: "M4 5h16v14H4zM4 9h16M7 7h.01", click: "m5 4 14 9-7 1-3 7zM17 3l2 2", clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-14v5l3 2", chart: "M3 5v16h18M7 16l4-4 4 2 5-7", target: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-5a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z", download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5", refresh: "M20 7v5h-5M4 17v-5h5M5 11a7 7 0 0 1 12-5l3 6M4 12l3 6a7 7 0 0 0 12-5", arrow: "M19 12H5m6-6-6 6 6 6" };
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[type] || paths.chart}/></svg>;
}

function Trend({ report }: { report: Report }) {
  const [metric, setMetric] = useState<"views" | "sessions" | "clicks">("views");
  const [selected, setSelected] = useState<number | null>(null);
  const rows = report.timeline;
  const max = Math.max(1, ...rows.map(row => row[metric]));
  const points = rows.map((row, i) => [45 + (rows.length === 1 ? 350 : i / (rows.length - 1) * 700), 205 - row[metric] / max * 165]);
  const line = points.map(([x, y]) => `${x},${y}`).join(" ");
  const index = Math.min(selected ?? Math.max(0, rows.length - 1), rows.length - 1);
  const focus = rows[index];
  return <section className={styles.trend}>
    <div className={styles.chartHeading}><div><p className={styles.eyebrow}>VISITAS AO LONGO DO TEMPO</p><h2>Evolução da audiência</h2></div>
      <div className={styles.metricSwitch}>{([["views", "Páginas"], ["sessions", "Visitas"], ["clicks", "Cliques"]] as const).map(([id, label]) => <button key={id} aria-pressed={metric === id} onClick={() => {setMetric(id); setSelected(null);}}>{label}</button>)}</div>
    </div>
    <div className={styles.chartNumber}><strong>{format(focus?.[metric] || 0)}</strong><span>{focus ? dayLabel(focus.name) : "—"} · use o cursor para explorar</span></div>
    <div className={styles.graph}><svg viewBox="0 0 790 244" role="img" aria-label={`Evolução de ${metric === "views" ? "visualizações" : metric === "sessions" ? "visitas" : "cliques"}`}>
      <defs><linearGradient id="audience-area" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#69e5e3" stopOpacity=".34"/><stop offset="1" stopColor="#69e5e3" stopOpacity="0"/></linearGradient></defs>
      {[0, 1, 2, 3].map(n => <g key={n}><line x1="45" x2="745" y1={40 + n * 55} y2={40 + n * 55} stroke="#8ab5c2" strokeOpacity=".21" strokeDasharray="4 6"/><text x="36" y={44+n*55} textAnchor="end" fill="#a9cbd5" fontSize="12">{format(Math.round(max * (1-n/3)))}</text></g>)}
      {points.length > 1 && <polygon className={styles.plot} fill="url(#audience-area)" points={`45,205 ${line} 745,205`}/>}
      <polyline className={styles.plot} points={line} fill="none" stroke="#70e7dc" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
      {points.map(([x,y], i) => <g key={rows[i].name}><circle cx={x} cy={y} r={index===i ? 6 : 3} fill={index===i?"#fff":"#70e7dc"} opacity={rows.length>40&&index!==i?.4:1}/>{(i===0 || i===rows.length-1 || i%Math.ceil(rows.length/5)===0) && <text x={x} y="230" fontSize="12" fill="#a9cbd5" textAnchor="middle">{dayLabel(rows[i].name)}</text>}<rect x={Math.max(30,x-Math.max(6,350/Math.max(1,rows.length-1)))} y="22" width={Math.max(12,700/Math.max(1,rows.length-1))} height="187" fill="transparent" onPointerEnter={()=>setSelected(i)} onPointerDown={()=>setSelected(i)}/></g>)}
    </svg></div>
    <input className={styles.scrubber} aria-label="Explorar dia do gráfico" type="range" min={0} max={Math.max(0,rows.length-1)} value={index<0?0:index} onChange={e=>setSelected(Number(e.target.value))}/>
  </section>;
}

function Ranking({ title, subtitle, items, total, limit=6 }: { title: string; subtitle?: string; items: Rank[]; total?: number; limit?: number }) {
  const denominator=total ?? items.reduce((sum,item)=>sum+item.value,0);
  const max=Math.max(1,denominator);
  return <section className={styles.panel}><h2>{title}</h2>{subtitle&&<p className={styles.sub}>{subtitle}</p>}
    {items.length ? <div className={styles.rankList}>{items.slice(0,limit).map((item,i)=><div className={styles.rank} key={item.name}><div><span title={item.name}>{display(item.name)}</span><strong>{format(item.value)} <small>{percentage(item.value,denominator)}%</small></strong></div><div className={styles.track}><span style={{"--bar":`${item.value/max*100}%`,"--tone":colors[i%colors.length]} as React.CSSProperties}/></div></div>)}</div> : <p className={styles.emptySmall}>Sem registros neste período.</p>}
  </section>;
}
function Devices({ report }: { report: Report }) {
  const total=report.summary.sessions, items=report.devices;
  const segments=items.map((item,i)=>{
    const prior=items.slice(0,i).reduce((sum,entry)=>sum+entry.value,0);
    const start=total?prior/total*100:0;
    const end=total?(prior+item.value)/total*100:0;
    return `${colors[i%colors.length]} ${start}% ${end}%`;
  });
  return <section className={styles.panel}><h2>Dispositivos</h2><p className={styles.sub}>Como o público acessa o site</p>
    <div className={styles.donut} style={{background:segments.length?`conic-gradient(${segments.join(",")})`:"#dbe9eb"}}><div><strong>{format(total)}</strong><span>visitas</span></div></div>
    <div className={styles.legend}>{items.map((item,i)=><div key={item.name}><span><i style={{background:colors[i%colors.length]}}/>{display(item.name)}</span><strong>{percentage(item.value,total)}%</strong></div>)}</div>
    {!items.length&&<p className={styles.emptySmall}>Aguardando as primeiras visitas.</p>}
  </section>;
}
function Journey({report}:{report:Report}) {
  const s=report.summary;
  const stages=[["Visitas ao site",s.sessions],["Interagiram com projetos",s.projectSessions],["Interesse em contato",s.contacts],["Contato confirmado",s.leads]] as const;
  return <section className={styles.panel}><h2>Jornada comercial</h2><p className={styles.sub}>Visitas únicas por ação · eventos independentes</p>
    <div className={styles.journey}>{stages.map(([label,value],i)=><div key={label}><div><span>{label}</span><strong>{format(value)} <small>{percentage(value,s.sessions)}%</small></strong></div><div className={styles.track}><span style={{"--bar":`${percentage(value,s.sessions)}%`,"--tone":colors[i]} as React.CSSProperties}/></div></div>)}</div>
    <p className={styles.note}>{format(s.submits)} envios de formulário registrados · {format(s.returning)} visitantes recorrentes no período</p>
  </section>;
}

function DetailTable({title,subtitle,rows,kind}:{title:string;subtitle:string;rows:Row[];kind:"pages"|"sections"|"projects"|"actions"}) {
  const [expanded,setExpanded]=useState(false);
  const columns=kind==="projects"?["Projeto","Visitas","Aberturas","Exibições","Tempo ativo"]:kind==="pages"?["Página","Visualizações","Cliques","Tempo médio ativo","Rolagem máx."]:kind==="sections"?["Seção","Visitas","Cliques","Tempo ativo"]:["Interação","Cliques","Visitas"];
  return <section className={styles.panel}><div className={styles.tableHeading}><div><h2>{title}</h2><p className={styles.sub}>{subtitle}</p></div>{rows.length>6&&<button className={styles.textButton} onClick={()=>setExpanded(!expanded)}>{expanded?"Mostrar menos":"Ver todos"}</button>}</div>
    {rows.length ? <div className={styles.tableScroll}><table><thead><tr>{columns.map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>{rows.slice(0,expanded?50:6).map(row=><tr key={row.name}><th scope="row" title={row.name}>{display(row.name)}{kind==="pages"&&row.name!=="/"&&<small>{row.name}</small>}</th>{kind==="projects"?<><td>{format(row.visits)}</td><td>{format(row.opens)}</td><td>{format(row.impressions)}</td><td>{durations(row.activeMs)}</td></>:kind==="pages"?<><td>{format(row.views)}</td><td>{format(row.clicks)}</td><td>{durations(row.activeMs/Math.max(1,row.views))}</td><td>{row.depth}%</td></>:kind==="sections"?<><td>{format(row.sessions)}</td><td>{format(row.clicks)}</td><td>{durations(row.activeMs)}</td></>:<><td>{format(row.clicks)}</td><td>{format(row.sessions)}</td></>}</tr>)}</tbody></table></div>:<p className={styles.emptySmall}>Ainda não há dados para esta análise.</p>}
  </section>;
}
function Hours({report}:{report:Report}) {
  const values=new Map(report.hours.map(x=>[Number(x.name),x.value])),max=Math.max(1,...report.hours.map(x=>x.value));
  return <section className={styles.panel}><h2>Horários de acesso</h2><p className={styles.sub}>Visualizações por hora · horário de Brasília</p><div className={styles.hours}>{Array.from({length:24},(_,i)=><div key={i} title={`${i}h — ${format(values.get(i)||0)} visualizações`}><span style={{"--bar":`${(values.get(i)||0)/max*100}%`} as React.CSSProperties}/></div>)}</div><div className={styles.hourLabels}><span>00h</span><span>06h</span><span>12h</span><span>18h</span><span>23h</span></div></section>;
}
function exportReport(report:Report) {
  const escape=(value:string|number)=>`"${String(value).replace(/^[=+@-]/,"'$&").replace(/"/g,'""')}"`;
  const lines:(string|number)[][]=[["Período",report.period.start,report.period.end],["Métrica","Valor"],...Object.entries(report.summary),["Categoria","Nome","Visitas","Visualizações","Cliques","Tempo ativo (ms)","Aberturas","Exibições","Visitas ao projeto"]];
  for(const kind of ["pages","sections","actions","projects"] as const)for(const row of report[kind])lines.push([kind,row.name,row.sessions,row.views,row.clicks,row.activeMs,row.opens,row.impressions,row.visits]);
  lines.push(["Categoria","Nome","Total"]);
  for(const kind of ["sources","devices","viewports","screens","browsers","os","campaigns","mediums","referrers","landing","hours","languages"] as const)for(const row of report[kind]||[])lines.push([kind,row.name,row.value]);
  const url=URL.createObjectURL(new Blob(["\uFEFF"+lines.map(line=>line.map(escape).join(";")).join("\r\n")],{type:"text/csv;charset=utf-8"}));
  const a=document.createElement("a");a.href=url;a.download=`sysney-audiencia-${report.period.end}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export default function AnalyticsDashboard() {
  const [days,setDays]=useState(30),[page,setPage]=useState(""),[source,setSource]=useState(""),[device,setDevice]=useState(""),[refresh,setRefresh]=useState(0);
  const [report,setReport]=useState<Report|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState("");
  useEffect(()=>{
    const controller=new AbortController();
    async function load(){
      setLoading(true);setError("");
      try{
        const query=new URLSearchParams({days:String(days),page,source,device});
        const response=await fetch(`/api/admin/analytics?${query}`,{cache:"no-store",signal:controller.signal});
        if(!response.ok)throw Error(response.status===401?"Entre novamente na administração.":"O armazenamento de métricas está temporariamente indisponível.");
        setReport(await response.json());
      }catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:"Não foi possível carregar os dados.");}
      finally{if(!controller.signal.aborted)setLoading(false);}
    }
    void load();return ()=>controller.abort();
  },[days,page,source,device,refresh]);
  const s=report?.summary;
  const metrics=s?[["Visitas",format(s.sessions),"Sessões de navegação","users"],["Visitantes",format(s.visitors),"Navegadores distintos","target"],["Páginas vistas",format(s.pageviews),"Visualizações registradas","pages"],["Tempo ativo médio",durations(s.avgSessionMs),"Por visita","clock"],["Cliques",format(s.clicks),"Em links e controles","click"],["Engajamento",s.engagementRate+"%","Visitas com interação","chart"]]:[];
  return <div className={styles.app}>
    <header className={styles.header}><div className={styles.brand}><Image src="/logo.png" alt="SYSNEY" width={56} height={56}/><span>SYSNEY<small>INTELIGÊNCIA COMERCIAL</small></span></div><a href="/admin"><Icon type="arrow"/> Administração</a></header>
    <main className={styles.main}>
      <div className={styles.intro}><div><div className={styles.kicker}><span/> MÉTRICAS DO SITE</div><h1>Audiência do site</h1><p>Da primeira visita ao interesse comercial. Acompanhe como o público encontra e explora a SYSNEY.</p></div><div className={styles.headerActions}><button onClick={()=>setRefresh(n=>n+1)} disabled={loading}><Icon type="refresh"/> Atualizar</button><button className={styles.primary} disabled={!report||loading} onClick={()=>report&&exportReport(report)}><Icon type="download"/> Exportar CSV</button></div></div>
      <div className={styles.filterBar}><div className={styles.period} aria-label="Período">{[[1,"Hoje"],[7,"7 dias"],[30,"30 dias"],[90,"90 dias"]].map(([value,label])=><button key={value} aria-pressed={days===value} onClick={()=>setDays(Number(value))}>{label}</button>)}</div>
        <div className={styles.selects}><label><span>Página</span><select value={page} onChange={e=>setPage(e.target.value)}><option value="">Todas as páginas</option>{report?.options.pages.map(x=><option key={x} value={x}>{display(x)}</option>)}</select></label><label><span>Origem</span><select value={source} onChange={e=>setSource(e.target.value)}><option value="">Todas as origens</option>{report?.options.sources.map(x=><option key={x}>{x}</option>)}</select></label><label><span>Dispositivo</span><select value={device} onChange={e=>setDevice(e.target.value)}><option value="">Todos</option>{report?.options.devices.map(x=><option key={x} value={x}>{display(x)}</option>)}</select></label></div></div>
      <div className={styles.status} aria-live="polite">{report?.preview&&<span className={styles.preview}>Prévia local · dados de teste</span>}<span>{report? `${dayLabel(report.period.start)} a ${dayLabel(report.period.end)} · horário de Brasília`:"Consultando o armazenamento"}</span>{loading&&<span className={styles.loadingDot}>● Atualizando</span>}{report?.truncated&&<span>Limite de registros atingido. Reduza o período.</span>}</div>
      {error&&<div role="alert" className={styles.error}><p>{error}</p><button onClick={()=>setRefresh(n=>n+1)}>Tentar novamente</button></div>}
      {!report&&loading&&<div aria-label="Carregando métricas" className={styles.skeletonGrid}>{Array.from({length:6},(_,i)=><div key={i} className={styles.skeleton}/>)}</div>}
      {report&&s&&<div className={loading?styles.updating:styles.content} aria-busy={loading}>
        <div className={styles.metrics}>{metrics.map(([label,value,caption,icon],i)=><section className={styles.kpi} key={label} style={{"--delay":`${i*55}ms`} as React.CSSProperties}><div><span>{label}</span><Icon type={icon}/></div><strong>{value}</strong><small>{caption}</small></section>)}</div>
        {s.sessions===0&&<div className={styles.emptyBanner}><Icon type="chart"/><div><h2>Sem visitas neste recorte</h2><p>Experimente outro período ou limpe os filtros. As métricas aparecem quando novas visitas são registradas.</p></div></div>}
        <div className={styles.heroGrid}><Trend report={report}/><Devices report={report}/></div>
        <div className={styles.two}><Ranking title="Origem do público" subtitle="Visitas por canal de aquisição" items={report.sources} total={s.sessions}/><Journey report={report}/></div>
        <DetailTable title="Projetos mais procurados" subtitle="Aberturas dos cartões, visitas às demonstrações e exibições na galeria" rows={report.projects} kind="projects"/>
        <DetailTable title="Páginas mais acessadas" subtitle="Volume de visualizações, interesse e profundidade de rolagem" rows={report.pages} kind="pages"/>
        <div className={styles.two}><DetailTable title="Atenção por seção" subtitle="Tempo ativo por bloco de conteúdo" rows={report.sections} kind="sections"/><Ranking title="Páginas de entrada" subtitle="Onde começaram as visitas" items={report.landing} total={s.sessions}/></div>
        <DetailTable title="Cliques e ações" subtitle="Elementos acionados e localização na página" rows={report.actions} kind="actions"/>
        <div className={styles.two}><Hours report={report}/><Ranking title="Campanhas" subtitle="Identificadas pelos parâmetros UTM" items={report.campaigns} total={s.sessions}/></div>
        <div className={styles.two}><Ranking title="Domínios de referência" subtitle="Sites externos que direcionaram visitas" items={report.referrers||[]} total={s.sessions}/><Ranking title="Meios de aquisição" subtitle="Mídia, redes sociais e outras campanhas identificadas por UTM" items={report.mediums||[]} total={s.sessions}/></div>
        <div className={styles.three}><Ranking title="Área útil" subtitle="Resolução disponível ao site" items={report.viewports}/><Ranking title="Navegadores" items={report.browsers} total={s.sessions}/><Ranking title="Sistemas operacionais" items={report.os} total={s.sessions}/></div>
        <div className={styles.two}><Ranking title="Resolução total de tela" items={report.screens}/><Ranking title="Idiomas das páginas" items={report.languages}/></div>
        <footer className={styles.footer}>Medição por identificadores aleatórios de navegador e sessão. Tempo ativo considera interação recente e aba visível. Atualizado às {new Date(report.generatedAt).toLocaleTimeString("pt-BR",{timeZone:"America/Sao_Paulo",hour:"2-digit",minute:"2-digit"})}.</footer>
      </div>}
    </main>
  </div>;
}
