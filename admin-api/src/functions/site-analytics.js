import { app } from "@azure/functions";
import { TableClient } from "@azure/data-tables";
import { DefaultAzureCredential } from "@azure/identity";
import { dateKey, historyQuery, periodBounds, summarizeAnalytics, validateBatch } from "../services/site-analytics-model.mjs";
import { lerCorpoLimitado, ErroRequisicao, headersPrivados } from "../services/seguranca-http.mjs";

const origins = new Set(["https://www.sysney.com", "https://sysney.com", "https://lively-ocean-0b7f9dd10.7.azurestaticapps.net"]);
const response = (status, jsonBody) => ({status,headers:headersPrivados,...(jsonBody?{jsonBody}:{})});
const tableName = "SiteAnalytics";
let clientPromise;
function table(){
  if(!clientPromise){
    clientPromise=(async()=>{
      const account=process.env.ANALYTICS_STORAGE_ACCOUNT||process.env.ADMIN_STORAGE_ACCOUNT;
      if(!account)throw Error("Armazenamento de métricas não configurado");
      const client=new TableClient(`https://${account}.table.core.windows.net`,tableName,new DefaultAzureCredential());
      await client.createTable().catch(e=>{if(e.statusCode!==409)throw e;});
      return client;
    })().catch(e=>{clientPromise=undefined;throw e;});
  }
  return clientPromise;
}

function authorized(request){
  if(!origins.has(request.headers.get("x-admin-site-origin")))return false;
  try{
    const encoded=request.headers.get("x-ms-client-principal");
    if(!encoded||encoded.length>16384)return false;
    const p=JSON.parse(Buffer.from(encoded,"base64").toString("utf8"));
    return Array.isArray(p.userRoles)&&p.userRoles.some(r=>typeof r==="string"&&r.toLowerCase()==="administrador");
  }catch{return false;}
}

// A minute-local cap bounds storage and CPU even if a client changes its session ID.
let minute=0, count=0;
function capacity(){const now=Math.floor(Date.now()/60000);if(now!==minute){minute=now;count=0;}return ++count<=600;}

app.http("site-analytics-collect",{methods:["POST"],authLevel:"function",route:"site-analytics/coleta",handler:async request=>{
  if(!origins.has(request.headers.get("x-site-origin")))return response(403,{erro:"Origem inválida."});
  if(!capacity())return response(429,{erro:"Limite temporário de coleta."});
  try{
    const bytes=await lerCorpoLimitado(request,32*1024,5000);
    let raw;try{raw=JSON.parse(bytes?.toString("utf8")||"");}catch{return response(400,{erro:"Evento inválido."});}
    const batch=validateBatch(raw);if(!batch)return response(400,{erro:"Evento inválido."});
    const time=Date.now(),day=dateKey(time),client=await table();
    try{await client.createEntity({partitionKey:`d${day}`,rowKey:batch.id,time,batch:JSON.stringify(batch)});}catch(e){if(e.statusCode!==409)throw e;}
    return response(204);
  }catch(e){if(e instanceof ErroRequisicao)return response(e.status,{erro:e.message});return response(503,{erro:"Coleta temporariamente indisponível."});}
}});

app.http("site-analytics-report",{methods:["GET"],authLevel:"function",route:"site-analytics/relatorio",handler:async request=>{
  if(!authorized(request))return response(401,{erro:"Não autorizado."});
  try{
    const query=new URL(request.url).searchParams,history=historyQuery(query),period=periodBounds(query.get("days"),history.until);
    const filters={site:query.get("site")||"",page:query.get("page")||"",source:query.get("source")||"",device:query.get("device")||""};
    const client=await table(),records=[];let truncated=false;
    for await(const item of client.listEntities({queryOptions:{filter:`PartitionKey ge 'd${period.start}' and PartitionKey le 'd${period.end}'`,select:["partitionKey","time","batch"]}})){
      if(records.length>=50000){truncated=true;break;}
      try{const batch=validateBatch(JSON.parse(item.batch));if(batch)records.push({batch,day:item.partitionKey.slice(1),time:item.time});}catch{/* Ignore an individual corrupt record. */}
    }
    return response(200,summarizeAnalytics(records,period,filters,truncated,history));
  }catch{return response(503,{erro:"Não foi possível consultar as métricas."});}
}});
