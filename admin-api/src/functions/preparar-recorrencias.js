import {app} from "@azure/functions";
import {DefaultAzureCredential} from "@azure/identity";
import {TableClient} from "@azure/data-tables";

app.timer("preparar-recorrencias",{schedule:"0 5 * * * *",useMonitor:true,runOnStartup:false,handler:async(_timer,context)=>{
 const {prepararRecorrentes}=await import("../../generated/preparacao-recorrente.mjs");
 const conta=process.env.ADMIN_STORAGE_ACCOUNT;if(!conta)return;
 const cred=new DefaultAzureCredential(),table=(nome="AdminDocumentos")=>new TableClient(`https://${conta}.table.core.windows.net`,nome,cred);
 for(const empresa of ["sysney","drsoft"])try{await prepararRecorrentes({table,empresa,automatico:true});}catch{context.error(`Preparação das recorrências ${empresa} não concluída. Consulte o painel antes de repetir.`);}
}});
