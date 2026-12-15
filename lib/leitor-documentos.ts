export type DocumentoLeitor = { id: string; nome: string; tipo: "pdf" | "xml"; url: string };

export function documentoDoLink(href: string, nome: string, origem: string): DocumentoLeitor | null {
  let url: URL;
  try { url = new URL(href, origem); } catch { return null; }
  if (url.origin !== origem || !["http:", "https:"].includes(url.protocol)) return null;
  const arquivo = url.searchParams.get("arquivo"), anexo = url.searchParams.get("anexo");
  const privado = url.pathname.startsWith("/api/admin/");
  const tipo = (privado && (arquivo === "xml" || anexo === "xml")) || /\.xml$/i.test(url.pathname) ? "xml"
    : (privado && (arquivo === "pdf" || ["nota", "boleto", "ordem-servico"].includes(anexo || ""))) || /\.pdf$/i.test(url.pathname) ? "pdf" : null;
  return tipo ? { id: url.href, nome: nome.trim() || `Documento ${tipo.toUpperCase()}`, tipo, url: url.href } : null;
}

// A apresentação não altera o arquivo original ou sua assinatura.
export function linhasXml(texto: string): string[] {
  const linhas = texto.replace(/>\s*</g, ">\n<").split(/\r?\n/);
  let nivel = 0;
  return linhas.map(linha => {
    const s = linha.trim();
    if (/^<\//.test(s)) nivel = Math.max(0, nivel - 1);
    const resultado = "  ".repeat(Math.min(nivel, 20)) + s;
    if (/^<[^!?/][^>]*>\s*$/.test(s) && !/\/\s*>$/.test(s) && !/<\//.test(s)) nivel++;
    return resultado;
  });
}

export function limitarZoom(valor: number) { return Math.max(50, Math.min(250, Math.round(valor))); }
