# Métricas da audiência do site

O painel privado está em `/admin/metricas`. As páginas públicas e demonstrações do portfólio enviam lotes de eventos à rota `/api/analytics`. O Next.js valida e encaminha os lotes para a função `site-analytics/coleta`, no backend administrativo existente. O relatório consulta a função `site-analytics/relatorio` com a credencial do backend e o perfil administrativo autenticado.

## Armazenamento e conceitos

- Tabela Azure independente `SiteAnalytics`, no armazenamento `ANALYTICS_STORAGE_ACCOUNT` ou, na ausência dele, `ADMIN_STORAGE_ACCOUNT`. A identidade gerenciada precisa de acesso de dados à tabela e capacidade de criá-la.
- A implantação deve incluir a API externa e a aplicação Next/SWA. As duas funções novas usam chaves de função exclusivas, configuradas na SWA como `ANALYTICS_COLLECT_KEY` e `ANALYTICS_REPORT_KEY`. O acesso financeiro continua com sua própria chave.
- Cada lote possui um UUID e uma partição com a data de Brasília. Repetições do mesmo lote na mesma data são idempotentes.
- Visitante significa navegador com identificador aleatório de 30 dias. Visita é uma sessão por aba, com expiração após 30 minutos de inatividade. Não representa necessariamente uma pessoa física distinta.
- Tempo ativo significa tempo em aba visível com navegação ou interação recente (até 60 segundos). O tempo visível também é armazenado. Exibições dos projetos são estimadas pela posição visível na tela, e aberturas e visitas às demonstrações são registradas separadamente.
- Origem utiliza o domínio de referência e parâmetros de campanha UTM. Mensageiros e aplicativos podem omitir a referência, resultando em acesso direto.
- Não são armazenados IP, conteúdo digitado, campos de formulários ou identificadores de contas. O coletor respeita os sinais de privacidade GPC/DNT e a exclusão local `sysney-analytics-optout`.
- O relatório é agregado e limita uma consulta a 50 mil lotes, indicando quando o limite foi alcançado. O intervalo padrão é 30 dias, com opções de 1, 7 e 90 dias.

## Prévia e validação

Em desenvolvimento local, `ANALYTICS_DEV_DIR` permite gravar lotes em arquivos JSON de teste. O painel sinaliza explicitamente essa condição. `ADMIN_DEV_BYPASS=true` é aceito exclusivamente fora de produção, conforme o mecanismo existente de desenvolvimento administrativo.

Executar `node --test tests/site-analytics.test.mjs` para verificar normalização das rotas, sanitização, atribuição, medição e datas. Validar o painel e a coleta em produção apenas após a autorização de publicação e coordenação com a frente financeira. Confirmar que visitantes anônimos não têm acesso ao relatório.
