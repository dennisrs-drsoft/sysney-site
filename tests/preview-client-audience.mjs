// Local only. Two isolated browser origins emulate authenticated users at the SWA edge.
// The server reads a single mixed fixture. No Azure credentials or admin bypass.
import { createServer, request } from "node:http";
import { connect } from "node:net";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { dateKey } from "../admin-api/src/services/site-analytics-model.mjs";

const profiles = [
  {site:"arenabrisa.example", slug:"arena", pages:["/","/quadras","/aulas","/horarios","/planos","/contato"],
    labels:["Conheça a arena","Quadras","Aulas avulsas","Horários","Planos","Contato"], action:"Reservar quadra"},
  {site:"atelieflora.example", slug:"atelie", pages:["/","/arranjos","/casamentos","/buques","/entregas","/contato"],
    labels:["Conheça o ateliê","Arranjos","Casamentos","Buquês","Entregas","Contato"], action:"Pedir orçamento"},
];
let seed=92;
const rand=n=>{seed=seed*16807%2147483647;return Math.floor(n*seed/2147483647);};
const grants=[],properties={},data=[];
for(const [index,p] of profiles.entries()){
  grants.push({provider:"github",userId:p.slug,site:p.site});
  properties[p.site]=p.pages;
  const visitors=Array.from({length:350},()=>randomUUID());
  for(let i=0;i<(index?421:836);i++){
    const session=randomUUID(),visitor=visitors[rand(visitors.length)];
    const source=["Instagram","Instagram","Google","Google","WhatsApp","Direto","Facebook"][rand(7)];
    const [device,browser,os,viewport]=[["mobile","Safari","iOS","390x844"],["mobile","Chrome","Android","412x915"],
      ["desktop","Edge","Windows","1366x768"],["desktop","Chrome","macOS","1440x900"],["tablet","Safari","iOS","768x1024"],["mobile","Chrome","Android","360x800"]][rand(6)];
    const start=Date.now()-rand(89*86400)*1000-200000;
    const steps=1+rand(4);
    for(let step=0;step<steps;step++){
      const page=!step&&rand(3)?0:rand(6);
      const section=p.labels[page],ms=3000+rand(53000),activeMs=Math.round(ms*(0.5+rand(51)/100));
      const events=[{type:"view"},{type:"section",key:section,ms,activeMs},{type:"time",ms,activeMs},{type:"depth",value:25*(1+rand(4))}];
      if(step+1<steps||!rand(3))events.push({type:"click",key:rand(2)?p.action:"Saiba mais",section});
      if(page===5 && rand(3)===0)events.push({type:"contact",key:"WhatsApp"},{type:"submit",key:"Formulário"},{type:"lead",key:"Formulário"});
      const time=start+step*60000;
      const batch={site:p.site,path:p.pages[page],id:randomUUID(),session,visitor,pageId:randomUUID(),events,
        source,device,browser,os,viewport,screen:viewport,language:"pt",medium:source==="Google"?"Busca":"Social",
        referrer:source==="Direto"?"":source.toLowerCase()+".com",campaign:rand(2)?"Verão":"Novidades"};
      data.push({time,day:dateKey(time),batch:JSON.stringify(batch)});
    }
  }
}
mkdirSync("output/clientes",{recursive:true});
const fixture=resolve("output/clientes/mixed.json");
writeFileSync(fixture,JSON.stringify(data));
const child=spawn(process.execPath,["node_modules/next/dist/bin/next","dev","--webpack","-H","127.0.0.1","-p","3420"],{
  stdio:"inherit", env:{...process.env,ADMIN_DEV_BYPASS:"false",AUDIENCE_PREVIEW_FILE:fixture,
    ANALYTICS_CLIENT_ACCESS:JSON.stringify(grants),ANALYTICS_EXTERNAL_SITES:JSON.stringify(properties),
    ANALYTICS_DEV_DIR:resolve("output/clientes/offline"),NEXT_TELEMETRY_DISABLED:"1"}});
child.on("exit",code=>process.exit(code??1));
profiles.forEach(({slug},i)=>{
  const port=3421+i;
  const principal=Buffer.from(JSON.stringify({identityProvider:"github",userId:slug,userRoles:["authenticated"]})).toString("base64");
  const server=createServer((req,res)=>{
    const path=new URL(req.url,"http://127.0.0.1").pathname;
    if(req.headers.host!=="127.0.0.1:"+port || !["GET","HEAD"].includes(req.method)){res.writeHead(403).end();return;}
    if(path.startsWith("/.auth/")){
      const out=path==="/.auth/logout";
      res.writeHead(302,{"Set-Cookie":slug+"-out="+Number(out)+"; Path=/; HttpOnly; SameSite=Strict",Location:"/cliente/audiencia"}).end();return;
    }
    if(path!=="/cliente/audiencia" && path!=="/api/cliente/audiencia" && path!=="/fonts/manrope.ttf" && !path.startsWith("/_next/") && !/^\/[\w-]+\.(png|svg|woff2|ico)$/.test(path)){
      res.writeHead(404).end();return;
    }
    const headers={...req.headers};
    delete headers["x-ms-client-principal"];
    if(!headers.cookie?.includes(slug+"-out=1"))headers["x-ms-client-principal"]=principal;
    const upstream=request({host:"127.0.0.1",port:3420,method:req.method,path:req.url,headers},r=>{
      res.writeHead(r.statusCode,r.headers);r.pipe(res);
    });
    upstream.on("error",()=>res.writeHead(502).end());req.pipe(upstream);
  });
  server.on("upgrade",(req,socket,head)=>{
    if(req.headers.host!=="127.0.0.1:"+port || !req.url.startsWith("/_next/hmr")) return socket.destroy();
    const upstream=connect(3420,"127.0.0.1",()=>{
      upstream.write("GET "+req.url+" HTTP/1.1\r\n"+Object.entries(req.headers).map(([k,v])=>k+": "+v).join("\r\n")+"\r\n\r\n");
      upstream.write(head);
      upstream.pipe(socket).pipe(upstream);
    });
    socket.on("error",()=>upstream.destroy());
    upstream.on("error",()=>socket.destroy());
  });
  server.listen(port,"127.0.0.1",()=>console.log("http://127.0.0.1:"+port+"/cliente/audiencia"));
});
