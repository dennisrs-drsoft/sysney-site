import {documentosCompletos,emailsValidos,validarPagamento,type EmailCobranca} from './emails-cobranca';
import {dataValida,mesValido} from './cobrancas';
export const etapasCobranca=[
 {id:'dados',titulo:'Dados da cobrança',curto:'Dados',descricao:'Cliente, destinatários, valor e pagamento.'},
 {id:'documentos',titulo:'Emissão e anexos',curto:'Documentos',descricao:'Nota fiscal e documentos exigidos pelo pagamento.'},
 {id:'conferencia',titulo:'Conferir documentos',curto:'Conferência',descricao:'Abra os arquivos e confirme que correspondem à cobrança.'},
 {id:'mensagem',titulo:'Revisar e-mail',curto:'E-mail',descricao:'Texto, destinatários e aprovação desta versão.'},
 {id:'envio',titulo:'Enviar e acompanhar',curto:'Envio',descricao:'Confirmação final e resultado registrado pelo provedor.'},
] as const;
export type EtapaCobranca=typeof etapasCobranca[number]['id'];
export function fluxoCobranca(e?:EmailCobranca,alterado=false){
 let pagamentoValido=true;try{if(e)validarPagamento(e);}catch{pagamentoValido=false;}
 const dados=!!e&&!!e.cliente.trim()&&emailsValidos(e.para)&&(!e.cc||emailsValidos(e.cc))&&mesValido(e.competencia)&&dataValida(e.vencimento)&&e.centavos>0&&pagamentoValido;
 const numeros=!!e?.fluxo?.nota&&(!e||e.formaPagamento==='pix'||e.formaPagamento==='deposito'||!!e.fluxo.boleto);
 const documentos=!!e&&documentosCompletos(e)&&(!e.fluxo||numeros);
 const conferencia=documentos&&!alterado&&(!e?.fluxo||!!e.fluxo.documentos);
 const revisado=conferencia&&!!e&&['revisado','aceito'].includes(e.status)&&!!e.aprovacaoEnvio;
 const enviado=e?.status==='aceito';
 const incerto=e?.status==='enviando'||e?.status==='incerto';
 const emitindo=e?.status==='emitindo_documento';
 const concluidas=[dados&&!alterado,documentos,conferencia,revisado,enviado];
 const indice=enviado?4:incerto?4:emitindo?1:alterado||!dados?0:!documentos?1:!conferencia?2:!revisado?3:4;
 const atual=etapasCobranca[indice];
 const explicacao=enviado?'O provedor aceitou o e-mail. Consulte o histórico; entrega, leitura e pagamento têm confirmações próprias.':incerto?'Consulte o resultado antes de reenviar. A solicitação anterior pode ter sido aceita pelo provedor.':emitindo?'Há uma operação de documento em andamento. Consulte a mesma tentativa antes de emitir novamente.':alterado?'Há alterações não salvas. Salve o rascunho para continuar com a versão atual.':!dados?'Confira os campos obrigatórios e a forma de pagamento antes de preparar os documentos.':!documentos?(numeros?'O documento foi registrado, mas faltam arquivos obrigatórios. Recupere o PDF ou anexe o arquivo correspondente.':e?.regularizacao?'Recupere o PDF e o XML da nota já emitida. Este pagamento histórico está quitado.':'Prepare a emissão ou vincule documentos existentes. Cada emissão real pede uma confirmação específica.'):!conferencia?'Os arquivos estão disponíveis. Abra-os, confira cliente, valor, referência, PO e vencimento e registre a conferência.':!revisado?'Os documentos foram conferidos. Revise o texto, os destinatários e aprove esta versão do e-mail.':'A versão está aprovada. Confira o resumo final e confirme o envio quando desejar.';
 return {indice,atual,concluidas,documentos,conferencia,dados,enviado,incerto,emitindo,explicacao,acao:enviado?'Consultar envio':incerto?'Conferir resultado':emitindo?'Consultar documentos':alterado?'Salvar alterações':indice===0?'Conferir dados':indice===1?'Organizar documentos':indice===2?'Conferir PDFs':indice===3?'Revisar mensagem':'Ir para envio',concluidasTotal:concluidas.filter(Boolean).length};
}
