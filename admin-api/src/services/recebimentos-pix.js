import {TableClient} from "@azure/data-tables";
import {DefaultAzureCredential} from "@azure/identity";

// Apenas prepara registros e rascunhos. O módulo não transmite documentos nem mensagens.
export async function prepararRecebimentosPix(table,empresa){
  const {prepararPixRecebidos}=await import("../../generated/recebimentos-pix.mjs");
  const configs=new TableClient(`https://${process.env.ADMIN_STORAGE_ACCOUNT}.table.core.windows.net`,"AdminConfiguracoes",new DefaultAzureCredential());
  return prepararPixRecebidos({table:nome=>nome==="AdminConfiguracoes"?configs:table,empresa});
}
