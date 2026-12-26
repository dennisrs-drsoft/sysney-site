import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { isAudienceReadToken, audienceAccess, audienceQuery, clientReport } from "../lib/client-audience.mjs";
import { canonicalPath, dateKey } from "../admin-api/src/services/site-analytics-model.mjs";
import { requestReport, SessionExpired } from "../app/admin/metricas/report-request.ts";

test("storage access accepts only unexpired HTTPS table read scope",()=>{
  const token = new URLSearchParams({tn:"siteanalytics",sp:"r",spr:"https",sig:"fixture",se:new Date(Date.now()+60000).toISOString()});
  assert.equal(isAudienceReadToken(token.toString()),true);
  for(const [key,value] of [["sp","rw"],["tn","Other"],["sig",""],["se","2000-01-01"],["ss","t"],["spr","https,http"]]){
    const invalid=new URLSearchParams(token);
    invalid.set(key,value);
    assert.equal(isAudienceReadToken(invalid.toString()),false);
  }
  assert.equal(isAudienceReadToken(token+"&sp=r"),false);
});

const grant = { provider:"github", userId:"alice", site:"a.example" };
const principal = overrides => Buffer.from(JSON.stringify({
  userId:"alice", identityProvider:"github", userRoles:["authenticated"], ...overrides,
})).toString("base64");
const access = (id, grants=[grant], properties={"a.example":["/"]}) =>
  audienceAccess(id, JSON.stringify(grants), JSON.stringify(properties));

test("client access requires one provider + id grant and a configured external site",()=>{
  assert.equal(access(principal()).site,"a.example");
  for (const p of [null,"invalid",principal({userRoles:["anonymous"]}),principal({userId:""})]) assert.equal(access(p).status,401);
  for (const p of [principal({identityProvider:"aad"}),principal({userId:"other",userDetails:"alice",userRoles:["authenticated","administrador"]})]) assert.equal(access(p).status,403);
  assert.equal(access(principal(),[grant,grant]).status,403);
  assert.equal(access(principal(),[grant],{}).status,403);
  for (const site of ["",undefined,"sysney.com","www.sysney.com","sub.sysney.com","bad/path","demo.azurestaticapps.net"])
    assert.equal(access(principal(),[{...grant,site}],{[site]:["/"]}).status,403);
});

test("client routes require authentication and stay out of public collection",()=>{
  const config=JSON.parse(readFileSync("public/staticwebapp.config.json","utf8"));
  for(const route of ["/cliente/*","/api/cliente/*"])
    assert.deepEqual(config.routes.find(r=>r.route===route).allowedRoles,["authenticated"]);
  assert.equal(canonicalPath("/cliente/audiencia"),null);
});

test("report requests cannot supply or override tenant identity",()=>{
  for(const args of ["site=a.example","site=b.example","userId=b","source=one&source=two","days=7&site="])
    assert.equal(audienceQuery(new URLSearchParams(args)),null);
});

test("same session and page IDs never combine across sites, including history and filter options",async()=>{
  const time=Date.now()-1000, session=randomUUID(), visitor=randomUUID(),pageId=randomUUID();
  const row=(site,path,source)=>({time,day:dateKey(time),batch:JSON.stringify({id:randomUUID(),session,visitor,pageId,site,path,source,
    events:[{type:"view"},{type:"click",key:source},{type:"time",ms:1000,activeMs:500}]})});
  const mixed=[row("b.example","/private","Foreign"),row(undefined,"/","Internal"),row("a.example","/shop","Shop")];
  const query=audienceQuery(new URLSearchParams("days=7"));
  const data=await clientReport("a.example",query,mixed);
  assert.deepEqual(data.options.sites,["a.example"]);
  assert.deepEqual(data.options.pages,["/shop"]);
  assert.equal(data.summary.clicks,1);
  assert.equal(data.summary.activeMs,500);
  assert.equal(data.visits.items.length,1);
  assert.doesNotMatch(JSON.stringify(data),/Foreign|b\.example|private|sysney\.com|Internal/);
  const none=await clientReport("a.example",audienceQuery(new URLSearchParams("page=/private")),mixed);
  assert.equal(none.summary.sessions,0);
  assert.equal(none.visits.items.length,0);
});

test("history rechecks the same domain and never falls back to admin",async t=>{
  t.mock.method(globalThis,"fetch",async(url,init)=>{
    assert.equal(url,"/api/cliente/audiencia?historyOffset=100");
    assert.equal(init.headers["X-Audience-Site"],"a.example");
    return Response.json({filters:{site:"b.example"},period:{},summary:{},timeline:[]});
  });
  await assert.rejects(requestReport(new URLSearchParams("site=b.example&historyOffset=100"),new AbortController().signal,undefined,"a.example"),SessionExpired);
});
