import assert from "node:assert/strict";
import { test } from "node:test";
import { requestReport, SessionExpired } from "../app/admin/metricas/report-request.ts";

const query = new URLSearchParams({days:"30", page:"/portfolio/russ", historyOffset:"25"});
const data = {summary:{sessions:2}, period:{days:30}, timeline:[]};

test("recovers a failed read without changing the filters or history offset", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(data));
  fetch.mock.mockImplementationOnce(async () => {throw new TypeError("Failed to fetch");});
  const result = await requestReport(query, new AbortController().signal);
  assert.deepEqual(result, data);
  assert.equal(fetch.mock.callCount(), 2);
  for (const {arguments:[url, config]} of fetch.mock.calls) {
    assert.equal(url, "/api/admin/analytics?" + query);
    assert.equal(config.redirect, "manual");
  }
});

test("never retries or follows a sign-in redirect", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async () => ({type:"opaqueredirect", status:0}));
  await assert.rejects(requestReport(query, new AbortController().signal), SessionExpired);
  assert.equal(fetch.mock.callCount(), 1);
});

test("aborting during the backoff cancels the pending retry", async t => {
  const controller = new AbortController();
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response(null, {status:503}));
  const pending = requestReport(query, controller.signal);
  await new Promise(resolve => setImmediate(resolve));
  controller.abort();
  await assert.rejects(pending, {name:"AbortError"});
  assert.equal(fetch.mock.callCount(), 1);
});

test("limits persistent network failures to one retry and a localized message", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async () => {throw new TypeError("Failed to fetch");});
  await assert.rejects(requestReport(query, new AbortController().signal), /Verifique a conexão/);
  assert.equal(fetch.mock.callCount(), 2);
});

test("does not retry forbidden requests or display an incomplete report", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json({}));
  fetch.mock.mockImplementationOnce(async () => new Response(null, {status:403}));
  await assert.rejects(requestReport(query, new AbortController().signal), /não autorizado/);
  await assert.rejects(requestReport(query, new AbortController().signal), /incompleto/);
  assert.equal(fetch.mock.callCount(), 2);
});
