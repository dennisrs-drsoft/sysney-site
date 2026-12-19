import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { canonicalPath, dateKey, periodBounds, summarizeAnalytics, validateBatch } from "../admin-api/src/services/site-analytics-model.mjs";

const visitor=randomUUID(),session=randomUUID(),pageId=randomUUID();
function batch(events, overrides={}) {
  return validateBatch({id:randomUUID(),visitor,session,pageId,path:"/criacao-de-sites",source:"Instagram",device:"mobile",browser:"Safari",os:"iOS",viewport:"390x844",screen:"390x844",language:"pt",events,...overrides});
}

test("uses canonical routes and rejects private and unknown paths",()=>{
  assert.equal(canonicalPath("/portfolio-demos/russ/es/index.html"),"/portfolio/russ");
  assert.equal(canonicalPath("/admin"),null);
  assert.equal(batch([{type:"view"}],{path:"/admin"}),null);
  assert.equal(batch([{type:"unexpected"}]),null);
});
test("sanitizes labels and excludes arbitrary fields and personal data",()=>{
  const b=batch([{type:"click",key:"Contato teste@example.com",target:"/contato?email=secret",secret:"secret"},{type:"time",ms:1000,activeMs:2000}],{email:"secret",ip:"127.0.0.1"});
  assert.equal(b.events[0].key,"Contato [omitido]");
  assert.equal(b.events[0].target,"/contato");
  assert.equal(b.events[1].activeMs,1000);
  assert.equal(JSON.stringify(b).includes("secret"),false);
  assert.equal(JSON.stringify(b).includes("127.0.0.1"),false);
});
test("measures page views once, accumulates time separately and filters reports",()=>{
  const time=Date.parse("2026-12-19T15:00:00Z"),day=dateKey(time),period=periodBounds(7,time);
  const records=[
    batch([{type:"view"},{type:"time",ms:5000,activeMs:3000},{type:"section",key:"Projetos",ms:5000,activeMs:3000},{type:"project_view",key:"RUSS"}]),
    batch([{type:"view"},{type:"time",ms:5000,activeMs:2000},{type:"project_open",key:"RUSS"},{type:"click",section:"Projetos",key:"Abrir"}]),
    batch([{type:"view"},{type:"time",ms:5000,activeMs:4000}],{path:"/portfolio-demos/russ/en/index.html",pageId:randomUUID()}),
    batch([{type:"view"}],{session:randomUUID(),pageId:randomUUID(),source:"Google"})
  ].map((batch,index)=>({batch,day,time:time+index*1000}));
  const report=summarizeAnalytics(records,period);
  assert.equal(report.summary.sessions,2);
  assert.equal(report.summary.visitors,1);
  assert.equal(report.summary.returning,1);
  assert.equal(report.summary.pageviews,3);
  assert.equal(report.summary.activeMs,9000);
  assert.equal(report.summary.visibleMs,15000);
  assert.equal(report.projects.length,1);
  assert.equal(report.projects[0].visits,1);
  assert.equal(report.projects[0].opens,1);
  assert.equal(report.projects[0].impressions,1);
  const filtered=summarizeAnalytics(records,period,{source:"Instagram"});
  assert.equal(filtered.summary.sessions,1);
  assert.equal(filtered.summary.pageviews,2);
  assert.deepEqual(filtered.options.sources,["Google","Instagram"]);
});
test("uses Brazilian calendar boundaries",()=>{
  const before=Date.parse("2026-12-19T02:30:00Z");
  assert.equal(dateKey(before),"2026-12-18");
  assert.deepEqual(periodBounds(7,before),{days:7,start:"2026-12-12",end:"2026-12-18"});
});
