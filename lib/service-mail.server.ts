import { createHash } from "node:crypto";

const endpoint = "https://api.sisblink.com/api/service-mail/v1/messages";
export const gatewaySender = "naoresponder@sisblink.com";
const guid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

type Message = {
  operationId: string;
  to: string[];
  cc: string[];
  bcc: string[];
  subject: string;
  text: string;
  html: string;
  replyTo: string | null;
  attachments: { name: string; contentType: string; contentInBase64: string }[];
};

export function gatewayEnabled() {
  const flag = process.env.SISBLINK_MAIL_ENABLED?.trim();
  if (!flag || flag === "false") return false;
  if (flag !== "true") throw new Error("Opção de envio inválida.");
  return true;
}

export function gatewayConfigured() {
  const token = process.env.SISBLINK_MAIL_TOKEN ?? "";
  return /^[a-zA-Z0-9+/]{43}=$/.test(token) && Buffer.from(token, "base64").toString("base64") === token;
}

// O desafio validado identifica esta submissão sem persistir o token ou os dados do visitante.
export function contactOperationId(challenge: string) {
  const bytes = createHash("sha256").update("sysney/contato/v1/").update(challenge).digest();
  bytes[6] = (bytes[6] & 15) | 0x80;
  bytes[8] = (bytes[8] & 63) | 0x80;
  const hex = bytes.subarray(0, 16).toString("hex");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

function validateRequest(id: string) {
  if (!gatewayEnabled() || !gatewayConfigured()) throw new Error("Gateway de e-mail indisponível.");
  if (!guid.test(id)) throw new Error("Operação de e-mail inválida.");
}

function options(): RequestInit {
  return {
    headers: {
      Authorization: "Bearer " + process.env.SISBLINK_MAIL_TOKEN,
      "X-SisBlink-Service": "sysney",
      "Content-Type": "application/json; charset=utf-8",
    },
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(25_000),
  };
}

// Validar e serializar antes de registrar uma tentativa financeira irreversível.
export function prepareMessage(message: Message) {
  validateRequest(message.operationId);
  const seen = new Set<string>();
  function unique(list: string[]) {
    return list.map(address => address.trim()).filter(address => {
      if (!/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(address)) throw new Error("Endereço de e-mail inválido.");
      const key = address.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
  const to = unique(message.to), cc = unique(message.cc), bcc = unique(message.bcc);
  if (!to.length || seen.size > 50) throw new Error("Confira o limite de 50 destinatários por mensagem.");
  if (message.replyTo && !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(message.replyTo)) throw new Error("Endereço de resposta inválido.");
  if (!message.subject.trim() || /[\r\n]/.test(message.subject) || !(message.text.trim() || message.html.trim())) {
    throw new Error("Confira o assunto e o conteúdo do e-mail.");
  }
  const bytes = message.attachments.reduce((n, file) => n + Buffer.byteLength(file.contentInBase64, "base64"), 0);
  if (bytes > 7_000_000) throw new Error("Os anexos juntos devem ter até 7 MB.");
  const body = JSON.stringify({ ...message, to, cc, bcc });
  if (Buffer.byteLength(body) > 10_000_000) throw new Error("A mensagem completa ultrapassa 10 MB.");
  const id = message.operationId;
  let attempted = false;
  return async function sendOnce(): Promise<"accepted" | "unknown" | "rejected" | "conflict"> {
    if (attempted) throw new Error("Operação de envio já iniciada.");
    attempted = true;
    try {
      const response = await fetch(endpoint, { ...options(), method: "POST", body });
      if (response.status === 409) return "conflict";
      if (response.status === 502) return "rejected";
      if (response.status !== 202) return "unknown";
      const result = await response.json();
      if (result?.operationId === id && result.status === "accepted") return "accepted";
    } catch { /* O servidor pode ter recebido o pedido mesmo sem resposta. */ }
    return "unknown";
  };
}

export async function lookupMessage(operationId: string) {
  validateRequest(operationId);
  try {
    const response = await fetch(endpoint + "/" + operationId, { ...options(), method: "GET" });
    if (response.status === 404) return "absent";
    if (response.status !== 200) return "unknown";
    const result = await response.json();
    if (result?.operationId !== undefined && result.operationId !== operationId) return "unknown";
    if (["accepted", "pending", "rejected"].includes(result?.status)) return result.status as string;
  } catch { /* A consulta nunca dispara novo envio. */ }
  return "unknown";
}
