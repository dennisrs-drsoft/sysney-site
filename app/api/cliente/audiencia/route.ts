import type { NextRequest } from "next/server";
import { readFile } from "node:fs/promises";
import { AzureSASCredential, TableClient } from "@azure/data-tables";
import { isAudienceReadToken, audienceAccess, audienceQuery, clientReport } from "@/lib/client-audience.mjs";
import { siteOrigin } from "@/lib/site-analytics-server";

export const runtime = "nodejs";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Cross-Origin-Resource-Policy": "same-origin",
};
const failure = (status: number) => Response.json({ erro: status === 503
  ? "Não foi possível consultar as métricas." : "Consulta não autorizada." }, { status, headers });

type StoredRow = { batch: string; time: number; day: string };
async function* rows(period: {start: string; end: string}, signal: AbortSignal) {
  if (process.env.NODE_ENV !== "production") {
    const fixture = process.env.AUDIENCE_PREVIEW_FILE;
    if (!fixture) throw new Error("Prévia sem dados");
    const sample: StoredRow[] = JSON.parse(await readFile(fixture, "utf8"));
    yield* sample;
    return;
  }
  const account = process.env.ANALYTICS_CLIENT_STORAGE_ACCOUNT;
  if (!account || !/^[a-z0-9]{3,24}$/.test(account)) throw new Error("Leitura não configurada");
  const token = process.env.ANALYTICS_CLIENT_READ_SAS;
  if (!token || !isAudienceReadToken(token)) throw new Error("Leitura indisponível");
  const table = new TableClient(`https://${account}.table.core.windows.net`, "SiteAnalytics", new AzureSASCredential(token));
  const filter = `PartitionKey ge 'd${period.start}' and PartitionKey le 'd${period.end}'`;
  for await (const row of table.listEntities<{batch:string;time:number}>({
    queryOptions: { filter, select: ["partitionKey", "batch", "time"] }, abortSignal: signal,
  })) {
    if (!row.partitionKey) continue;
    yield { day: row.partitionKey.slice(1), time: row.time, batch: row.batch };
  }
}

async function report(request: NextRequest) {
  const origin = siteOrigin(request);
  if (!origin || (request.headers.has("sec-fetch-site") && request.headers.get("sec-fetch-site") !== "same-origin"))
    return failure(403);
  const access = audienceAccess(request.headers.get("x-ms-client-principal"),
    process.env.ANALYTICS_CLIENT_ACCESS, process.env.ANALYTICS_EXTERNAL_SITES);
  if (!access.site) return failure(access.status);
  const expected = request.headers.get("x-audience-site");
  if (expected !== null && expected !== access.site) return failure(403);
  if (request.method === "HEAD") return new Response(null, {status:204, headers});
  const query = audienceQuery(request.nextUrl.searchParams);
  if (!query) return failure(400);
  try {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(55000)]);
    const data = await clientReport(access.site, query, rows(query.period, signal));
    return Response.json({ ...data, preview: process.env.NODE_ENV !== "production" }, { headers });
  } catch { return failure(503); }
}

export { report as GET, report as HEAD };
