import { NextRequest } from "next/server";
import { lerCorpoLimitado, ErroRequisicao } from "@/admin-api/src/services/seguranca-http.mjs";
import { validateBatch } from "@/admin-api/src/services/site-analytics-model.mjs";
import { collectAnalytics, collectionScope, siteOrigin, withinLimit } from "@/lib/site-analytics-server";

export const runtime="nodejs";

export async function POST(request:NextRequest){
  const origin=siteOrigin(request);
  const scope=origin && collectionScope(request,origin);
  const headers=new Headers({"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Vary":"Origin"});
  const answer=(status:number)=>new Response(null,{status,headers});
  if(!origin||!scope)return answer(403);
  if(scope.cors)headers.set("Access-Control-Allow-Origin",scope.cors);
  try{
    const bytes=await lerCorpoLimitado(request,32*1024,5000);
    let raw:unknown;try{raw=JSON.parse(bytes?.toString("utf8")||"");}catch{return answer(400);}
    if(!raw||typeof raw!=="object")return answer(400);
    const batch=validateBatch({...raw,site:scope.site});
    if(!batch||!scope.pages.includes(batch.path))return answer(400);
    for(const event of batch.events) {
      if(event.target.startsWith("/")&&!scope.pages.includes(event.target))event.target="";
    }
    if(!withinLimit(request,batch.session))return answer(429);
    const result=await collectAnalytics(batch,origin);return answer(result.status===204?204:result.status===429?429:503);
  }catch(error){return answer(error instanceof ErroRequisicao?error.status:503);}
}
