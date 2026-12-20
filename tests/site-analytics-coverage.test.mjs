import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "esbuild";
import { prepareAnalytics } from "../deploy/prepare-analytics.mjs";
import { canonicalPath, validateBatch, summarizeAnalytics, periodBounds } from "../admin-api/src/services/site-analytics-model.mjs";

const sample = { id: randomUUID(), visitor:randomUUID(), session:randomUUID(), pageId:randomUUID(), path:"/", events:[{type:"view"}] };

test("descobre páginas novas e demos multilíngues, sem duplicar o coletor", t => {
  const root=mkdtempSync(join(tmpdir(),"sysney-analytics-"));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const demo=join(root,"public","portfolio-demos","loja-2","es");
  mkdirSync(join(root,"lib"));
  mkdirSync(demo,{recursive:true});
  const html=join(demo,"index.html");
  writeFileSync(html,"<html><head></head><body>Loja</body></html>");
  for(const route of ["(publico)/sobre/equipe","admin/clientes","laboratorio/rascunho","api/teste","cadastro/[email]","design-system","_privado"]){
    const folder=join(root,"app",route);
    mkdirSync(folder,{recursive:true});
    writeFileSync(join(folder,"page.tsx"),"");
  }
  const expected=["/404","/portfolio/loja-2","/sobre/equipe"];
  assert.deepEqual(prepareAnalytics(root),expected);
  assert.deepEqual(prepareAnalytics(root),expected);
  assert.equal(readFileSync(html,"utf8").split("site-analytics.js").length,2);
  for(const path of ["/api/foo","/admin","/auth/login","/cliente/123","/minha-conta?senha=x","/meu@email.com","/../admin","/admin%2Flogin"])assert.equal(canonicalPath(path),null);
});

test("os relatórios e os históricos separam sites, inclusive lotes antigos e sessões coincidentes",()=>{
  const time=Date.now()-100,period=periodBounds(1);
  const old=validateBatch({...sample,path:"/portfolio/fitforall"});
  delete old.site;
  const external=validateBatch({...sample,site:"loja.example",source:"Campanha",events:[{type:"view"},{type:"click",key:"Produto"}]});
  const records=[old,external].map(batch=>({batch,time,day:period.end}));
  const main=summarizeAnalytics(records,period);
  assert.deepEqual(main.options.sites,["loja.example","sysney.com"]);
  assert.deepEqual(main.options.pages,["/portfolio/fitforall"]);
  assert.equal(main.visits.items[0].clicks,0);
  assert.equal(main.projects[0].visits,1);
  const other=summarizeAnalytics(records,period,{site:"loja.example"});
  assert.equal(other.visits.items[0].clicks,1);
  assert.equal(other.projects.length,0);
  assert.deepEqual(other.options.pages,["/"]);
  assert.deepEqual(other.options.sources,["Campanha"]);
  assert.equal(summarizeAnalytics(records,period,{site:"outra.example"}).summary.sessions,0);
});

test("coleta aceita somente rotas autorizadas por origem, sem confiar no domínio declarado", async t=>{
  const {outputFiles}=await build({entryPoints:["app/api/analytics/route.ts"],bundle:true,platform:"node",format:"esm",write:false,
    plugins:[{name:"fixture",setup(builder){
      builder.onResolve({filter:/analytics-pages\.generated$/},()=>({path:"pages",namespace:"fixture"}));
      builder.onLoad({filter:/.*/,namespace:"fixture"},()=>({contents:'export const publicPages=["/","/portfolio/fitforall","/404"]'}));
    }}]});
  const {POST}=await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].contents).toString("base64"));
  const dir=mkdtempSync(join(tmpdir(),"sysney-collect-"));
  const env={NODE_ENV:"development",ANALYTICS_DEV_DIR:dir,ANALYTICS_EXTERNAL_SITES:JSON.stringify({"loja.example":["/","/loja"]})};
  for(const [key,value] of Object.entries(env)){
    const old=process.env[key]; process.env[key]=value;
    t.after(()=>{if(old===undefined)delete process.env[key];else process.env[key]=old;});
  }
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const send=async(origin,path)=>{
    const body={...sample,id:randomUUID(),path,site:"falso.example"};
    const r=new Request("https://sysney.com/api/analytics",{method:"POST",headers:{host:"sysney.com",origin,"sec-fetch-site":origin==="https://sysney.com"?"same-origin":"cross-site"},body:JSON.stringify(body)});
    r.nextUrl=new URL(r.url);
    const res=await POST(r);
    if(res.status===204){
      const saved=JSON.parse(readFileSync(join(dir,periodBounds(1).end+"-"+body.id+".json"),"utf8"));
      assert.equal(saved.batch.site,new URL(origin).hostname);
    }
    return res;
  };
  assert.equal((await send("https://sysney.com","/portfolio/fitforall")).status,204);
  assert.equal((await send("https://sysney.com","/desconhecida")).status,400);
  assert.equal((await send("https://sysney.com","/admin")).status,400);
  assert.equal((await send("https://loja.example.evil","/")).status,403);
  assert.equal((await send("https://loja.example","/portfolio/fitforall")).status,400);
  const ok=await send("https://loja.example","/loja");
  assert.equal(ok.status,204);
  assert.equal(ok.headers.get("access-control-allow-origin"),"https://loja.example");
  assert.equal(ok.headers.get("access-control-allow-credentials"),null);
});
