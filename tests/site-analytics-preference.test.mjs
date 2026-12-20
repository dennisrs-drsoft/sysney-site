import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const script = readFileSync(new URL("../public/site-analytics.js", import.meta.url), "utf8");
const key = "sysney-analytics-optout";

function browser({ ignored = false, privacy = false, path="/portfolio/russ", missing=false, external=false } = {}) {
  const events = new EventTarget();
  const sent = [], timers = new Set();
  const storage = new Map(ignored ? [[key, "1"]] : []);
  const localStorage = {
    getItem: name => storage.get(name),
    setItem: (name, value) => storage.set(name, value),
    removeItem: name => storage.delete(name),
  };
  const document = Object.assign(new EventTarget(), {
    currentScript: { src:"https://www.sysney.com/site-analytics.js", dataset:{ pages:"/,/criacao-de-sites,/loja-2" } }, visibilityState: "visible", documentElement: { lang: "pt" },
    querySelector: selector => missing && selector==="[data-analytics-not-found]" ? {} : null, querySelectorAll: () => [],
  });
  const location = new URL(path,external?"https://loja.example":"https://www.sysney.com");
  const window = {
    localStorage, sessionStorage: localStorage, document, location,
    AbortController, performance, URL, URLSearchParams, crypto, Blob,
    addEventListener: events.addEventListener.bind(events),
    screen: { width: 1440, height: 900 }, innerWidth: 1440, innerHeight: 900, scrollY: 0,
    matchMedia: () => ({ matches: false }),
    setInterval: fn => timers.add(fn) && fn, clearInterval: fn => timers.delete(fn),
    navigator: { globalPrivacyControl: privacy, sendBeacon: () => sent.push("beacon") },
    fetch: async (endpoint, request) => {
      sent.push({ ...JSON.parse(request.body), endpoint, credentials:request.credentials, signal: request.signal });
      return { ok: true };
    },
  };
  window.window = window;
  runInNewContext(script, window);
  const fire = type => events.dispatchEvent(Object.assign(new Event(type), { key }));
  return { sent, storage, location, timers, fire };
}

test("a preferência salva impede até o início da medição no RUSS", () => {
  const { storage, sent, fire, timers } = browser({ ignored: true });
  fire("pageshow");
  fire("sysney:navigation");
  fire("pagehide");
  assert.equal(storage.size, 1);
  assert.equal(sent.length, 0);
  assert.equal(timers.size, 0);
});

test("a aba aberta para de enviar eventos e só volta a contar em uma nova sessão", () => {
  const { storage, sent, location, fire, timers } = browser();
  assert.equal(sent[0].path, "/portfolio/russ");
  storage.set(key, "1");
  fire("storage");
  assert.equal(sent[0].signal.aborted, true);
  assert.equal(timers.size, 0);
  location.pathname = "/criacao-de-sites";
  fire("sysney:navigation");
  fire("pagehide");
  assert.equal(sent.length, 1);
  assert.equal(browser().sent.length, 1);

  storage.delete(key);
  fire("sysney:analytics-preference");
  fire("pageshow");
  assert.equal(sent.length, 2);
  assert.equal(sent[1].path, "/criacao-de-sites");
  assert.notEqual(sent[1].session, sent[0].session);
});

test("a preferência do painel não sobrepõe a proteção do navegador", () => {
  const { sent, fire } = browser({ privacy: true });
  fire("sysney:analytics-preference");
  fire("storage");
  assert.equal(sent.length, 0);
});

test("rotas novas, troca interna de página e 404 nunca expõem o caminho digitado", async()=>{
  const {sent,fire,location}=browser({path:"/loja-2?chave=segredo"});
  fire("sysney:navigation");
  assert.equal(sent[0].path,"/loja-2");
  assert.equal(sent.length,1);
  await new Promise(resolve=>setImmediate(resolve));
  location.pathname="/criacao-de-sites";
  fire("sysney:navigation");
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(sent.filter(b=>b.events.some(e=>e.type==="view")).map(b=>b.path),["/loja-2","/criacao-de-sites"]);
  const visit=browser({path:"/exemplo-privado?token=segredo",missing:true});
  assert.equal(visit.sent[0].path,"/404");
  assert.doesNotMatch(JSON.stringify(visit.sent),/exemplo-privado|segredo/);
  for(const path of ["/admin/metricas","/api/teste","/laboratorio/exemplo","/design-system"]){
    assert.equal(browser({path,missing:true}).sent.length,0);
  }
  assert.equal(browser({path:"/usuario/1234"}).sent.length,0);
});

test("site externo limita a coleta às páginas configuradas e não envia cookies",()=>{
  const {sent}=browser({path:"/loja-2",external:true});
  assert.equal(sent[0].endpoint,"https://www.sysney.com/api/analytics");
  assert.equal(sent[0].credentials,"omit");
  assert.equal(browser({path:"/portfolio/russ",external:true}).sent.length,0);
});
