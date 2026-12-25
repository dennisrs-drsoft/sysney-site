// Public measurement data contains bounded labels and anonymous identifiers only.
export const PRIMARY_SITE = "sysney.com";
const TYPES = new Set(["view", "time", "section", "click", "project_view", "project_open", "project_time", "contact", "lead", "submit", "depth"]);
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const deviceTypes = new Set(["mobile", "tablet", "desktop"]);
const browsers = new Set(["Safari", "Chrome", "Edge", "Firefox", "Samsung Internet", "Outros"]);
const osTypes = new Set(["iOS", "Android", "Windows", "macOS", "Linux", "Outros"]);
const number = (value, max = 60000) => typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(0, Math.round(value))) : 0;
const label = (value, max = 100) => typeof value === "string" ? value.normalize("NFKC").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/gi, "[omitido]").replace(/(?:\+?\d[\d().\s-]{7,}\d)/g, "[omitido]").replace(/https?:\/\/\S+/gi, "[link]").replace(/\s+/g, " ").trim().slice(0, max) : "";
const token = value => label(value, 80).replace(/[^\p{L}\p{N} _.-]/gu, "").trim();
const host = value => typeof value === "string" && /^[a-z0-9.-]{1,120}$/i.test(value) ? value.toLowerCase() : "";
const resolution = value => typeof value === "string" && /^\d{2,4}x\d{2,4}$/.test(value) && value.split("x").every(n => Number(n) > 0 && Number(n) <= 9999) ? value : "Desconhecida";

export function canonicalPath(value) {
  if (typeof value !== "string") return null;
  const path = value.replace(/\/$/, "") || "/";
  if (path === "/") return path;
  // Public slugs only. The site gateway additionally requires an exact build-manifest match.
  if (path.length > 200) return null;
  const demo = path.match(/^\/portfolio(?:-demos)?\/([a-z][a-z0-9-]{0,63})(?:\/[a-z]{2}(?:-[A-Z]{2})?)?(?:\/index\.html)?$/);
  if (demo) return "/portfolio/" + demo[1];
  if (/^\/portfolio-demos(?:\/|$)/.test(path)) return null;
  if (path === "/404") return path;
  if (!/^\/[a-z][a-z0-9-]{0,63}(?:\/[a-z][a-z0-9-]{0,63})*$/.test(path)) return null;
  if (/\/(?:admin|cliente|api|laboratorio|design-system|login|auth|conta|checkout|privado|senha|reset|token|dashboard|painel)(?:\/|$)/.test(path)) return null;
  return path;
}

export function analyticsSite(value) {
  if (value === undefined || value === "") return PRIMARY_SITE;
  return typeof value === "string" && value.length <= 120 &&
    /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(value) ? value : null;
}

function target(value) {
  if (typeof value !== "string") return "";
  if (value.startsWith("/")) return canonicalPath(value.split(/[?#]/)[0]) || "";
  if (/^#[\w-]{1,80}$/.test(value)) return value;
  return host(value);
}

export function validateBatch(raw) {
  if (!raw || typeof raw !== "object" || ![raw.id, raw.session, raw.visitor, raw.pageId].every(v => typeof v === "string" && uuid.test(v))) return null;
  const site = analyticsSite(raw.site);
  if (!site) return null;
  const path = canonicalPath(raw.path);
  if (!path || !Array.isArray(raw.events) || raw.events.length < 1 || raw.events.length > 32) return null;
  const events = [];
  for (const item of raw.events) {
    if (!item || !TYPES.has(item.type)) continue;
    const event = {type:item.type, key:label(item.key), section:label(item.section), target:target(item.target), ms:number(item.ms), activeMs:number(item.activeMs), value:number(item.value,100)};
    if (event.type === "time" || event.type === "section" || event.type === "project_time") {
      event.activeMs = Math.min(event.ms, event.activeMs);
      if (!event.ms) continue;
    }
    if (["section", "click", "project_view", "project_open", "project_time", "contact", "lead", "submit"].includes(event.type) && !event.key) continue;
    events.push(event);
  }
  if (!events.length) return null;
  return {site,id:raw.id.toLowerCase(),session:raw.session.toLowerCase(),visitor:raw.visitor.toLowerCase(),pageId:raw.pageId.toLowerCase(),path,
    source:token(raw.source) || "Direto",medium:token(raw.medium),campaign:token(raw.campaign),referrer:host(raw.referrer),
    device:deviceTypes.has(raw.device)?raw.device:"desktop",browser:browsers.has(raw.browser)?raw.browser:"Outros",os:osTypes.has(raw.os)?raw.os:"Outros",
    viewport:resolution(raw.viewport),screen:resolution(raw.screen),language:["pt","en","es"].includes(raw.language)?raw.language:"Outros",
    events};
}

export function dateKey(value = Date.now()) {
  return new Intl.DateTimeFormat("en-CA", {timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(value));
}
export function periodBounds(days = 30, now = Date.now()) {
  const count = [1,7,30,90].includes(Number(days)) ? Number(days) : 30;
  const end = dateKey(now);
  const start = new Date(`${end}T12:00:00Z`);start.setUTCDate(start.getUTCDate()-count+1);
  return {days:count,start:start.toISOString().slice(0,10),end};
}

function count(map,key,amount=1){if(key)map.set(key,(map.get(key)||0)+amount);}
function bucket(map,key){if(!map.has(key))map.set(key,{name:key,sessions:new Set(),views:new Set(),clicks:0,visibleMs:0,activeMs:0,opens:0,impressions:new Set(),visits:new Set(),depth:0});return map.get(key);}
function row(entry){return {name:entry.name,sessions:entry.sessions.size,views:entry.views.size,clicks:entry.clicks,visibleMs:entry.visibleMs,activeMs:entry.activeMs,opens:entry.opens,impressions:entry.impressions.size,visits:entry.visits.size,depth:entry.depth};}
function ranked(map,field,max=30){return [...map.values()].map(row).sort((a,b)=>b[field]-a[field]||a.name.localeCompare(b.name,"pt-BR")).slice(0,max);}
function counts(map,max=30){return [...map].map(([name,value])=>({name,value})).sort((a,b)=>b.value-a.value||a.name.localeCompare(b.name,"pt-BR")).slice(0,max);}

// Keep later batches of the history on the same snapshot as the first page.
export function historyQuery(search, now = Date.now()) {
  const offset = Number(search.get("historyOffset"));
  const until = Number(search.get("historyUntil"));
  return {
    offset: Number.isSafeInteger(offset) && offset > 0 ? Math.min(offset, 50000) : 0,
    until: Number.isSafeInteger(until) && until >= now - 3600000 && until > 0 && until <= now ? until : now,
  };
}

// Filters select visits. Preserve their full route in the period, including the
// pages before and after a match. Internal keys never leave the server.
function visitHistory(records, sessions, {offset, until}) {
  const visits = new Map();
  for (const {batch, time} of records) {
    if (!batch || time > until || !sessions.has(batch.session)) continue;
    let visit = visits.get(batch.session);
    if (!visit) {
      visit = {first:time, source:batch.source, device:batch.device, browser:batch.browser,
        os:batch.os, activeMs:0, visibleMs:0, clicks:0, pages:new Map()};
      visits.set(batch.session, visit);
    }
    if (time < visit.first) {
      Object.assign(visit, {first:time, source:batch.source, device:batch.device,
        browser:batch.browser, os:batch.os});
    }
    let page = visit.pages.get(batch.pageId);
    if (!page) {
      page = {path:batch.path, first:time, activeMs:0, visibleMs:0, clicks:0};
      visit.pages.set(batch.pageId, page);
    }
    page.first = Math.min(page.first, time);
    for (const event of batch.events) {
      if (event.type === "time") {
        page.activeMs += event.activeMs;
        page.visibleMs += event.ms;
        visit.activeMs += event.activeMs;
        visit.visibleMs += event.ms;
      } else if (event.type === "click") {
        page.clicks++;
        visit.clicks++;
      }
    }
  }
  const ordered = [...visits].sort(([a,x],[b,y]) => y.first - x.first || a.localeCompare(b));
  const items = ordered.slice(offset, offset + 100).map(([,visit]) => ({
    ...visit, pages:[...visit.pages.values()].sort((a,b) => a.first - b.first)
  }));
  return {items, total:ordered.length, offset, until};
}

export function summarizeAnalytics(records,period,filters={},truncated=false,history={offset:0,until:Date.now()}) {
  const site = filters.site || PRIMARY_SITE;
  const sites = new Set([PRIMARY_SITE]);
  records = records.filter(({batch,time}) => {
    if (!batch || time > history.until) return false;
    const domain = batch.site || PRIMARY_SITE;
    sites.add(domain);
    return domain === site;
  });
  const sessions=new Map(),visitors=new Map(),pages=new Map(),sections=new Map(),actions=new Map(),projects=new Map(),days=new Map(),contacts=new Set(),leads=new Set(),projectSessions=new Set();
  const devices=new Map(),sources=new Map(),viewports=new Map(),screens=new Map(),browser=new Map(),os=new Map(),campaigns=new Map(),mediums=new Map(),referrers=new Map(),landing=new Map(),hours=new Map(),languages=new Map();
  const options={sites,pages:new Set(),sources:new Set(),devices:new Set()};
  let clicks=0,visibleMs=0,activeMs=0,submits=0,projectOpens=0;
  for(const record of records){
    const b=record.batch;if(!b || record.time > history.until)continue;
    options.pages.add(b.path);options.sources.add(b.source);options.devices.add(b.device);
    if((filters.page&&filters.page!==b.path)||(filters.source&&filters.source!==b.source)||(filters.device&&filters.device!==b.device))continue;
    const s=bucket(sessions,b.session), p=bucket(pages,b.path), day=bucket(days,record.day);
    for(const item of [p,day])item.sessions.add(b.session);
    if(!visitors.has(b.visitor))visitors.set(b.visitor,new Set());
    visitors.get(b.visitor).add(b.session);
    const first=s.first===undefined||record.time<s.first;
    if(first){s.first=record.time;s.landing=b.path;s.source=b.source;s.device=b.device;s.viewport=b.viewport;s.screen=b.screen;s.browser=b.browser;s.os=b.os;s.campaign=b.campaign;s.medium=b.medium;s.referrer=b.referrer;s.language=b.language;}
    const project=b.path.startsWith("/portfolio/")?b.path.split("/").at(-1):null;
    for(const e of b.events){
      if(e.type==="view"){
        for(const item of [s,p,day])item.views.add(b.pageId);
        if(project){const q=bucket(projects,project);q.visits.add(b.pageId);q.sessions.add(b.session);projectSessions.add(b.session);}
        if(b.path==="/contato")contacts.add(b.session);
        const hour=new Intl.DateTimeFormat("en-GB",{timeZone:"America/Sao_Paulo",hour:"2-digit",hourCycle:"h23"}).format(new Date(record.time));count(hours,hour);
      }else if(e.type==="time"){
        for(const item of [s,p,day]){item.visibleMs+=e.ms;item.activeMs+=e.activeMs;}
        visibleMs+=e.ms;activeMs+=e.activeMs;if(project){const q=bucket(projects,project);q.visibleMs+=e.ms;q.activeMs+=e.activeMs;}
      }else if(e.type==="section"){
        const q=bucket(sections,`${b.path} · ${e.key}`);q.sessions.add(b.session);q.visibleMs+=e.ms;q.activeMs+=e.activeMs;
      }else if(e.type==="click"){
        clicks++;p.clicks++;day.clicks++;s.clicks++;
        const key=`${b.path} · ${e.section||"Página"} · ${e.key}${e.target?` → ${e.target}`:""}`;
        const q=bucket(actions,key);q.clicks++;q.sessions.add(b.session);
        if(e.section)bucket(sections,`${b.path} · ${e.section}`).clicks++;
      }else if(e.type==="project_time"){
        const q=bucket(projects,e.key.toLowerCase());q.sessions.add(b.session);q.visibleMs+=e.ms;q.activeMs+=e.activeMs;
      }else if(e.type==="project_view"||e.type==="project_open"){
        const q=bucket(projects,e.key.toLowerCase());q.sessions.add(b.session);
        if(e.type==="project_view")q.impressions.add(`${b.pageId}:${e.key}`);else{q.opens++;projectOpens++;projectSessions.add(b.session);}
      }else if(e.type==="contact")contacts.add(b.session);
      else if(e.type==="lead")leads.add(b.session);
      else if(e.type==="submit")submits++;
      else if(e.type==="depth")p.depth=Math.max(p.depth,e.value);
    }
  }
  for(const s of sessions.values()){
    count(sources,s.source);count(devices,s.device);count(viewports,s.viewport);count(screens,s.screen);count(browser,s.browser);count(os,s.os);count(campaigns,s.campaign);count(mediums,s.medium);count(referrers,s.referrer);count(landing,s.landing);count(languages,s.language);
  }
  const pageviews=[...sessions.values()].reduce((n,s)=>n+s.views.size,0);
  const engaged=[...sessions.values()].filter(s=>s.activeMs>=10000||s.views.size>=2||s.clicks>0).length;
  const returning=[...visitors.values()].filter(visits=>visits.size>1).length;
  const visits = visitHistory(records, sessions, history);
  const timeline=[];
  for(let d=new Date(`${period.start}T12:00:00Z`);d.toISOString().slice(0,10)<=period.end;d.setUTCDate(d.getUTCDate()+1)){
    const date=d.toISOString().slice(0,10);timeline.push(row(days.get(date)||bucket(days,date)));
  }
  return {period,filters:{...filters,site},truncated,visits,generatedAt:new Date().toISOString(),summary:{sessions:sessions.size,visitors:visitors.size,pageviews,clicks,visibleMs,activeMs,avgSessionMs:sessions.size?Math.round(activeMs/sessions.size):0,engagedSessions:engaged,engagementRate:sessions.size?Math.round(engaged/sessions.size*100):0,returning,projectOpens,projectSessions:projectSessions.size,contacts:contacts.size,submits,leads:leads.size},
    timeline,pages:ranked(pages,"views"),sections:ranked(sections,"activeMs"),actions:ranked(actions,"clicks"),projects:ranked(projects,"opens",50).sort((a,b)=>b.visits-a.visits||b.opens-a.opens||b.impressions-a.impressions),sources:counts(sources),devices:counts(devices),viewports:counts(viewports),screens:counts(screens),browsers:counts(browser),os:counts(os),campaigns:counts(campaigns),mediums:counts(mediums),referrers:counts(referrers),landing:counts(landing),hours:counts(hours,24).sort((a,b)=>a.name.localeCompare(b.name)),languages:counts(languages),options:Object.fromEntries(Object.entries(options).map(([k,v])=>[k,[...v].sort()]))};
}
