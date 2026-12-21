# Gateway de e-mail SISBlink v1

Integração opcional no servidor. O site Next executa o formulário de contato. A API administrativa separada executa a rota financeira de SYSNEY e DRSoft, inclusive avisos. As duas implantações têm configuração independente.

## Ativação futura

- Provisionar o serviço sysney no gateway e guardar SISBLINK_MAIL_TOKEN exclusivamente nos ambientes de servidor autorizados. O valor deve codificar 32 bytes aleatórios em base64. Nunca usar configuração pública ou registrar o valor em log.
- Configurar SISBLINK_CONTACT_TO com um destinatário no site. Enquanto o endereço não for migrado, o site aceita SENDGRID_TO_EMAIL como destino.
- SISBLINK_MAIL_ENABLED ausente ou false mantém o transporte atual. O valor true seleciona somente o gateway. Credencial inválida impede envio. Não há repetição automática nem troca de provedor após tentativa.
- O remetente é naoresponder@sisblink.com. O contato mantém a resposta para o visitante. O financeiro mantém a resposta aprovada, cópias e auditoria. O logo usa URL pública porque o contrato não suporta anexos embutidos por CID. Clientes de e-mail podem bloquear imagens externas.
- Antes de ativar, atualizar as referências ao SendGrid nos textos de ajuda de cobrancas.tsx e visao-financeira.tsx. Homologar separadamente o contato e os fluxos financeiros com destinatários e cópias controlados. Não usar mensagens de clientes para testes.

## Controle e reversão

Cada tentativa financeira usa o próprio identificador gravado antes do POST. A aprovação vincula remetente e HTML. Trocar o transporte exige nova revisão dos rascunhos aprovados. O contato deriva o identificador do desafio validado e registra somente operação e estado em caso de falha.

O aceite exige HTTP 202, accepted e o mesmo identificador. Conflito, rejeição e incerteza mantêm o bloqueio financeiro no estado local incerto, com distinção em resultadoGateway. A consulta autenticada GET /api/admin/emails?empresa=sysney&id=<id-da-mensagem>&operationId=<id-da-tentativa> exige vínculo na empresa selecionada. Também aceita empresa=drsoft. É somente leitura. Uma operação ausente ou pendente não autoriza reenvio. Resolver divergências antes da reversão, sem apagar tentativas.

Para voltar ao SendGrid para novas ações, manter sua configuração disponível e desligar SISBLINK_MAIL_ENABLED em cada ambiente migrado. Remover credenciais antigas apenas depois da homologação e do fim da janela de reversão.

## Testes isolados

- node --test tests/service-mail.test.mjs
- node --test --test-name-pattern="gateway financeiro" tests/emails.test.mjs

Os testes acima usam transporte simulado e somente dennis@sysney.com como destino.
