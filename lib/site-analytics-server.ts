import { randomBytes, createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest } from "next/server";
import { publicPages } from "@/lib/analytics-pages.generated";
import { analyticsSite, PRIMARY_SITE } from "@/admin-api/src/services/site-analytics-model.mjs";
import { dateKey, historyQuery, periodBounds, summarizeAnalytics, validateBatch } from "@/admin-api/src/services/site-analytics-model.mjs";

const origins=new Set(["https://www.sysney.com","https://sysney.com","https://lively-ocean-0b7f9dd10.7.azurestaticapps.net"]);
const backend="https://sysney-admin-api-2602.azurewebsites.net/api/site-analytics";
const localDirectory=()=>process.env.NODE_ENV!=="production"?process.env.ANALYTICS_DEV_DIR:undefined;
export function siteOrigin(request:NextRequest){
  if(process.env.NODE_ENV!=="production"){
    const host=request.headers.get("host")||"";
    if(/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host))return `http://${host}`;
    if(["localhost","127.0.0.1"].includes(request.nextUrl.hostname))return request.nextUrl.origin;
  }
  for(const name of ["x-forwarded-host","host"]){const host=request.headers.get(name)?.toLowerCase();if(host&&origins.has(`https://${host}`))return `https://${host}`;}
  return origins.has(request.nextUrl.origin)?request.nextUrl.origin:null;
}
export function sameSite(request:NextRequest,origin:string){
  const fetchSite=request.headers.get("sec-fetch-site");if(fetchSite&&fetchSite!=="same-origin")return false;
  const supplied=request.headers.get("origin");if(supplied)return supplied===origin;
  if(fetchSite==="same-origin")return true;
  try{return new URL(request.headers.get("referer")||"").origin===origin;}catch{return false;}
}

// Bind the property to the browser origin, never to an event field.
export function collectionScope(request:NextRequest, origin:string) {
  if (sameSite(request,origin)) return {site:PRIMARY_SITE,pages:publicPages,cors:""};
  const supplied=request.headers.get("origin");
  if (!supplied || !supplied.startsWith("https://") || origins.has(supplied)) return null;
  const site=analyticsSite(supplied.slice(8));
  if (!site || supplied!=="https://"+site) return null;
  try {
    const sites=JSON.parse(process.env.ANALYTICS_EXTERNAL_SITES || "{}");
    const pages=sites[site];
    if (!Array.isArray(pages) || !pages.every(path=>typeof path==="string")) return null;
    return {site,pages:pages as string[],cors:supplied};
  } catch { return null; }
}

const salt=randomBytes(24),limits=new Map<string,number>();let minute=0,total=0;
export function withinLimit(request:NextRequest,session:string){
  const current=Math.floor(Date.now()/60000);if(current!==minute){minute=current;total=0;limits.clear();}
  if(++total>600)return false;
  // An IP, when supplied by the trusted edge, is only a short-lived rate-limit key.
  // It never appears in the analytics records.
  const edge=request.headers.get("x-azure-clientip")||request.headers.get("x-forwarded-for")?.split(",")[0]||session;
  const key=createHash("sha256").update(salt).update(edge.slice(0,128)).digest("hex");
  const count=(limits.get(key)||0)+1;limits.set(key,count);return count<=60;
}

type Batch=NonNullable<ReturnType<typeof validateBatch>>;
type RecordItem={batch:Batch;day:string;time:number};
export async function collectAnalytics(batch:Batch,origin:string){
  const directory=localDirectory();
  if(directory){
    await mkdir(directory,{recursive:true});const time=Date.now(),day=dateKey(time);
    try{await writeFile(path.join(directory,`${day}-${batch.id}.json`),JSON.stringify({batch,day,time}),{flag:"wx"});}catch(e){if((e as NodeJS.ErrnoException).code!=="EEXIST")throw e;}
    return new Response(null,{status:204});
  }
  const key=process.env.ANALYTICS_COLLECT_KEY;if(!key)return new Response(null,{status:503});
  return fetch(`${backend}/coleta`,{method:"POST",headers:{"x-functions-key":key,"x-site-origin":origin,"Content-Type":"application/json"},body:JSON.stringify(batch),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});
}
export async function readAnalytics(request:NextRequest,origin:string){
  const search=request.nextUrl.searchParams,history=historyQuery(search),period=periodBounds(Number(search.get("days")),history.until);
  const filters={site:search.get("site")||"",page:search.get("page")||"",source:search.get("source")||"",device:search.get("device")||""};
  const directory=localDirectory();
  if(directory){
    await mkdir(directory,{recursive:true});const records:RecordItem[]=[];let truncated=false;
    for(const name of await readdir(directory)){
      if(!name.endsWith(".json")||name.slice(0,10)<period.start||name.slice(0,10)>period.end)continue;
      if(records.length>=50000){truncated=true;break;}
      try{const record=JSON.parse(await readFile(path.join(directory,name),"utf8"));const batch=validateBatch(record.batch);if(batch)records.push({...record,batch});}catch{/* A partial test file is ignored. */}
    }
    return Response.json({...summarizeAnalytics(records,period,filters,truncated,history),preview:true},{headers:{"Cache-Control":"no-store"}});
  }
  const key=process.env.ANALYTICS_REPORT_KEY;if(!key)return Response.json({erro:"Armazenamento de métricas ainda não configurado."},{status:503});
  const params=new URLSearchParams({days:String(period.days),...filters,historyOffset:String(history.offset),historyUntil:String(history.until)});
  return fetch(`${backend}/relatorio?${params}`,{headers:{"x-functions-key":key,"x-admin-site-origin":origin,"x-ms-client-principal":request.headers.get("x-ms-client-principal")||""},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(60000)});
}
