import { NextRequest } from "next/server";
import { usuarioAdministrador } from "../_auth";
import { readAnalytics, siteOrigin } from "@/lib/site-analytics-server";

export const runtime="nodejs";
const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
export async function GET(request:NextRequest){
  if(!usuarioAdministrador(request))return Response.json({erro:"Não autorizado."},{status:401,headers});
  const origin=siteOrigin(request);if(!origin)return Response.json({erro:"Origem inválida."},{status:403,headers});
  try{const result=await readAnalytics(request,origin);return new Response(result.body,{status:result.status,headers:{...headers,"Content-Type":"application/json; charset=utf-8"}});}catch{return Response.json({erro:"Não foi possível consultar as métricas agora."},{status:503,headers});}
}
