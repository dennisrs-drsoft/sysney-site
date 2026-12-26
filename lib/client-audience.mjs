import {
  analyticsSite, PRIMARY_SITE, historyQuery, periodBounds, summarizeAnalytics, validateBatch,
} from "../admin-api/src/services/site-analytics-model.mjs";

// Only allow a time-limited, HTTPS, read-only service SAS for the analytics table.
export function isAudienceReadToken(value) {
  const params = new URLSearchParams(value);
  for (const key of ["tn", "sp", "spr", "se", "sig"]) {
    if (params.getAll(key).length !== 1 || !params.get(key)) return false;
  }
  return params.get("tn").toLowerCase() === "siteanalytics" &&
    params.get("sp") === "r" && params.get("spr") === "https" &&
    !params.has("ss") && !params.has("srt") && !params.has("si") &&
    Date.parse(params.get("se")) > Date.now();
}

// Only the principal supplied by the authenticated SWA route is trusted.
// Never infer an account from the e-mail, a URL, a browser preference or admin privileges.
export function audienceAccess(encoded, grants, properties) {
  let principal;
  try {
    if (!encoded || encoded.length > 16384) return { status: 401 };
    principal = JSON.parse(Buffer.from(encoded, "base64").toString("utf8"));
  } catch { return { status: 401 }; }
  const { identityProvider, userId, userRoles } = principal ?? {};
  if (!Array.isArray(userRoles) || !userRoles.includes("authenticated") ||
      typeof identityProvider !== "string" || !identityProvider ||
      typeof userId !== "string" || !userId.trim()) return { status: 401 };
  try {
    const matches = JSON.parse(grants).filter(g => g.provider === identityProvider && g.userId === userId);
    if (matches.length !== 1) return { status: 403 };
    const site = analyticsSite(matches[0].site);
    if (!site || site === PRIMARY_SITE || site.endsWith("." + PRIMARY_SITE) ||
        site.endsWith(".azurestaticapps.net")) return { status: 403 };
    const pages = JSON.parse(properties)[site];
    if (!Array.isArray(pages) || !pages.length || !pages.every(p => typeof p === "string")) return { status: 403 };
    return { status: 200, site };
  } catch { return { status: 403 }; }
}

const fields = new Set(["days","page","device","source","historyOffset","historyUntil"]);
export function audienceQuery(search) {
  for (const [key, value] of search) {
    if (!fields.has(key) || value.length > 200 || search.getAll(key).length !== 1) return null;
  }
  const history = historyQuery(search);
  const period = periodBounds(search.get("days"), history.until);
  const filters = { page: search.get("page") || "", source: search.get("source") || "", device: search.get("device") || "" };
  return { history, period, filters };
}

// Scope before the limit, session grouping, filter options and history pagination.
export async function clientReport(site, { period, history, filters }, rows) {
  const records = [];
  let truncated = false;
  for await (const row of rows) {
    if (row.day < period.start || row.day > period.end || row.time > history.until) continue;
    let raw;
    try { raw = JSON.parse(row.batch); } catch { continue; }
    if (raw?.site !== site) continue;
    const batch = validateBatch(raw);
    if (!batch || batch.site !== site) continue;
    if (records.length >= 50000) { truncated = true; break; }
    records.push({ batch, day: row.day, time: row.time });
  }
  const report = summarizeAnalytics(records, period, { ...filters, site }, truncated, history);
  report.options.sites = [site];
  return report;
}
