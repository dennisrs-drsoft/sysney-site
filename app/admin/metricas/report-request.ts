export class SessionExpired extends Error {
  constructor(message?: string) {
    super(message ?? "Sua sessão expirou. Entre novamente para consultar a audiência.");
  }
}

class ReportError extends Error {}

function pause(signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", cancel);
      resolve();
    }, 900);
    function cancel() {
      clearTimeout(timer);
      reject(signal.reason);
    }
    signal.addEventListener("abort", cancel, {once: true});
  });
}

// Only retry this read-only query. A filter change cancels both the wait and the request.
export async function requestReport(query: URLSearchParams, signal: AbortSignal, onRead?: () => void, clientSite?: string) {
  const client = clientSite !== undefined;
  const params = new URLSearchParams(query);
  if (client) params.delete("site");
  const url = (client ? "/api/cliente/audiencia?" : "/api/admin/analytics?") + params;
  const headers = clientSite ? { "X-Audience-Site": clientSite } : undefined;
  for (let attempt = 0; ; attempt++) {
    signal.throwIfAborted();
    try {
      // Azure redirects expired sessions to an external sign-in page.
      const response = await fetch(url, { headers, cache: "no-store", signal, redirect: "manual" });
      if (response.type === "opaqueredirect" || response.status === 302 || response.status === 401) {
        throw new SessionExpired();
      }
      if (client && response.status === 403) throw new SessionExpired("Esta conta não tem acesso a este site. Entre com a conta vinculada.");
      if (response.status === 403) throw new ReportError("Acesso à audiência não autorizado.");
      if (!response.ok) {
        if ([408, 500, 502, 503, 504].includes(response.status) && !attempt) {
          await pause(signal);
          continue;
        }
        throw new ReportError("Não foi possível consultar as métricas agora.");
      }
      signal.throwIfAborted();
      onRead?.();
      const data = await response.json();
      if (!data?.summary || !data.period || !Array.isArray(data.timeline)) {
        throw new ReportError("O relatório chegou incompleto.");
      }
      if (client && (!data.filters?.site || (clientSite && data.filters.site !== clientSite))) {
        throw new SessionExpired();
      }
      return data;
    } catch (error) {
      signal.throwIfAborted();
      if (error instanceof SessionExpired || error instanceof ReportError) throw error;
      if (attempt || !(error instanceof TypeError || error instanceof SyntaxError)) {
        throw new ReportError("Não foi possível carregar a audiência. Verifique a conexão.");
      }
      await pause(signal);
    }
  }
}
