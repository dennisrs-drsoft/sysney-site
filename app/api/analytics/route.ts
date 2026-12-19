import { NextRequest } from "next/server";
import { lerCorpoLimitado, ErroRequisicao } from "@/admin-api/src/services/seguranca-http.mjs";
import { validateBatch } from "@/admin-api/src/services/site-analytics-model.mjs";
import { collectAnalytics, sameSite, siteOrigin, withinLimit } from "@/lib/site-analytics-server";

export const runtime="nodejs";
const answer=(status:number)=>new Response(null,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export async function POST(request:NextRequest){
  const origin=siteOrigin(request);if(!origin||!sameSite(request,origin))return answer(403);
  try{
    const bytes=await lerCorpoLimitado(request,32*1024,5000);
    let raw:unknown;try{raw=JSON.parse(bytes?.toString("utf8")||"");}catch{return answer(400);}
    const batch=validateBatch(raw);if(!batch)return answer(400);
    if(!withinLimit(request,batch.session))return answer(429);
    const result=await collectAnalytics(batch,origin);return answer(result.status===204?204:result.status===429?429:503);
  }catch(error){return answer(error instanceof ErroRequisicao?error.status:503);}
}
