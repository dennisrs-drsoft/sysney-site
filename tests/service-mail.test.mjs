import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import ts from "typescript";

const uri = s => "data:text/javascript;base64," + Buffer.from(s).toString("base64");
function compile(file) {
  return ts.transpileModule(readFileSync(new URL(file, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
}
const gateway = uri(compile("../lib/service-mail.server.ts"));
const { prepareMessage, lookupMessage, gatewayEnabled } = await import(gateway);
const contact = compile("../app/contato/actions.ts")
  .replace('"@/lib/service-mail.server"', JSON.stringify(gateway))
  .replace('"@sendgrid/mail"', JSON.stringify(uri("export default {setApiKey(){throw Error('SendGrid indevido')}}")))
  .replace('"next/headers"', JSON.stringify(uri("export const headers=async()=>new Headers({host:'localhost'})")))
  .replace('"next/navigation"', JSON.stringify(uri("export function redirect(path){throw Error(path)}")));
const { enviarContato } = await import(uri(contact));
const endpoint = "https://api.sisblink.com/api/service-mail/v1/messages";
const address = "dennis@sysney.com";
const message = {
  operationId: randomUUID(), to: [address], cc: [], bcc: [],
  subject: "Simulação", text: "Teste", html: "", replyTo: null, attachments: [],
};
const enable = () => {
  process.env.SISBLINK_MAIL_ENABLED = "true";
  process.env.SISBLINK_MAIL_TOKEN = randomBytes(32).toString("base64");
};

test("gateway desativado por padrão, sem transporte com credencial inválida", () => {
  delete process.env.SISBLINK_MAIL_ENABLED;
  assert.equal(gatewayEnabled(), false);
  assert.throws(() => prepareMessage(message));
  process.env.SISBLINK_MAIL_ENABLED = "true";
  process.env.SISBLINK_MAIL_TOKEN = "invalido";
  assert.throws(() => prepareMessage(message));
});

test("valida corpo, identificador e limites em bytes antes de enviar", () => {
  enable();
  for (const invalid of [{ text: "" }, { operationId: "x" }, { to: [] }, { text: "é".repeat(5_000_000) },
    { attachments: [{ name: "teste.txt", contentType: "text/plain", contentInBase64: Buffer.alloc(7_000_001).toString("base64") }] }]) {
    assert.throws(() => prepareMessage({ ...message, ...invalid }));
  }
});

test("POST único, sem redirecionamento ou repetição e aceite vinculado ao GUID", async t => {
  enable();
  let reply;
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push({ url, options });
    return reply();
  });
  for (const [code, status] of [[409,"conflict"], [502,"rejected"], [503,"unknown"], [200,"unknown"], [202,"accepted"]]) {
    reply = () => Response.json({ operationId: message.operationId, status: "accepted" }, { status: code });
    assert.equal(await prepareMessage({ ...message, cc: [address.toUpperCase()], bcc: [address] })(), status);
  }
  reply = () => Response.json({ operationId: randomUUID(), status: "accepted" }, { status: 202 });
  assert.equal(await prepareMessage(message)(), "unknown");
  reply = () => { throw Error("tempo excedido"); };
  const send = prepareMessage(message);
  assert.equal(await send(), "unknown");
  await assert.rejects(send(), /já iniciada/);
  assert.equal(calls.length, 7);
  for (const { url, options } of calls) {
    assert.equal(url, endpoint);
    assert.equal(options.method, "POST");
    assert.equal(options.redirect, "error");
    assert.ok(options.headers.Authorization === "Bearer " + process.env.SISBLINK_MAIL_TOKEN);
    assert.equal(options.headers["X-SisBlink-Service"], "sysney");
    assert.deepEqual(JSON.parse(options.body), message);
  }
});

test("consulta somente leitura preserva os estados do gateway", async t => {
  enable();
  let status;
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push([url,options.method]);
    return Response.json({ status }, { status: status === "absent" ? 404 : 200 });
  });
  for (status of ["accepted", "pending", "unknown", "rejected", "absent"]) {
    assert.equal(await lookupMessage(message.operationId), status);
  }
  assert.deepEqual(calls, Array(5).fill([endpoint + "/" + message.operationId, "GET"]));
});

test("contato validado mantém operação por desafio, assunto, resposta e HTML seguro", async t => {
  enable();
  process.env.SISBLINK_CONTACT_TO = address;
  process.env.TURNSTILE_SECRET_KEY = "simulado";
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (url.includes("turnstile")) return Response.json({ success:true, action:"contato", hostname:"localhost" });
    const payload = JSON.parse(options.body);
    calls.push({ url, payload });
    return Response.json({operationId:payload.operationId, status:"accepted"}, {status:202});
  });
  const form = new FormData();
  for (const [key,value] of Object.entries({nome:"Teste",empresa:"Teste",email:address,whatsapp:"000",mensagem:"<teste>",iniciadoEm:Date.now()-5000,"cf-turnstile-response":"desafio"})) form.set(key,value);
  await assert.rejects(enviarContato(form), /enviado=1/);
  assert.equal(calls.length, 1);
  const { url, payload } = calls[0];
  assert.equal(url, endpoint);
  assert.equal(payload.operationId, (await import(gateway)).contactOperationId("desafio"));
  assert.deepEqual(payload.to, [address]);
  assert.equal(payload.replyTo, address);
  assert.match(payload.subject, /Novo lead SISBlink/);
  assert.match(payload.html, /&lt;teste&gt;/);
  assert.match(payload.text, /<teste>/);
});
