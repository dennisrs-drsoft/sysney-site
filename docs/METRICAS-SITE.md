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

## Cobertura automática das páginas

Os comandos `npm run dev` e `npm run build` executam `deploy/prepare-analytics.mjs`. O preparo descobre as rotas públicas estáticas em `app`, ignora grupos de rota entre parênteses e exclui caminhos privados, técnicos e parâmetros dinâmicos. O arquivo local `lib/analytics-pages.generated.js` é recriado nessa etapa. Reinicie a prévia ao adicionar páginas. A entrada da coleta exige correspondência exata com o inventário antes de encaminhar dados à API.

Cada demonstração em `public/portfolio-demos/<slug>/index.html` e suas versões por idioma recebem automaticamente o script quando ausente. Os acessos às variações de idioma são somados em `/portfolio/<slug>` e o idioma é medido separadamente. Para exibir um projeto na galeria, use o cadastro normal de `lib/portfolio-demos.ts`. O painel reutiliza os mesmos nomes. As páginas entram no filtro assim que recebem visitas no período. A página de erro registra somente `/404`, sem o endereço inexistente.

Links, botões, abas e seções usam os nomes acessíveis ou textos da página. Use `data-analytics-action` e `data-analytics-section` para identificar controles sem rótulo e dar nomes estáveis a áreas dinâmicas. O atributo `data-analytics-ignore` exclui interações individuais. Mantenha dados pessoais fora dos títulos e rótulos. O coletor não lê os valores dos campos.

## Integração opcional em outro domínio

O servidor aceita apenas a própria origem por padrão. Para um site autorizado, configure na aplicação Next a variável `ANALYTICS_EXTERNAL_SITES` com um objeto JSON, por exemplo `{"loja.example":["/","/colecao"]}`. Use o domínio exato da página pública, em HTTPS, e separe subdomínios. Instale uma vez no layout público daquele site, respeitando a preferência de privacidade e as regras de consentimento aplicáveis:

```html
<script defer src="https://www.sysney.com/site-analytics.js" data-pages="/,/colecao" referrerpolicy="no-referrer"></script>
```

Permita o domínio da SYSNEY nas políticas de carregamento de scripts e de conexões do site integrado. Mantenha as duas listas externas alinhadas. O servidor identifica o site pela origem do navegador e ignora o domínio indicado pelo lote. Não há chave de administração no navegador nem compartilhamento de identificadores entre sites. O bloqueio de acessos próprios é local a cada domínio e navegador. O seletor de site aparece quando há outro domínio no período. O histórico anterior pertence à SYSNEY. Filtros, histórico e exportação usam o site selecionado.

Na primeira implantação desta mudança, atualizar a API de audiência antes do Next/SWA. Os próximos projetos que seguirem a estrutura convencional exigem apenas a atualização do site. Não há recuperação retroativa de eventos não coletados.

## Audiência individual em /cliente/audiencia

O painel reutiliza as visualizações do admin e consulta apenas `/api/cliente/audiencia`. A página é uma estrutura sem dados. O servidor verifica o vínculo da conta em cada consulta, inclusive na paginação do histórico e ao voltar à aba. O CSV contém o recorte que o servidor entregou. Não há seletor de domínio ou permissão de administração.

### Prévia local

Com as dependências do projeto instaladas, execute `node deploy/prepare-analytics.mjs`, `node deploy/build-admin-api.mjs` e `node tests/preview-client-audience.mjs`. Abra `http://127.0.0.1:3421/cliente/audiencia` ou `http://127.0.0.1:3422/cliente/audiencia`. Cada porta simula uma conta autenticada. Os dois perfis usam registros fictícios misturados em `output/clientes/mixed.json`. A porta interna 3420 não recebe identidade automaticamente. Mantenha essas portas apenas em loopback. Use `node --test tests/site-analytics*.test.mjs` para validar o isolamento.

### Antes de liberar contas reais

1. Confirme a coleta HTTPS do site e as páginas registradas em `ANALYTICS_EXTERNAL_SITES`.
2. Use exclusivamente a entrada confiável do Azure Static Web Apps, com as regras de `public/staticwebapp.config.json` para página e API. Confirme em homologação o login e o preenchimento de `x-ms-client-principal` pela plataforma. Bloqueie o acesso direto a qualquer origem que aceite esse cabeçalho do navegador.
3. Após verificar a identidade do cliente, configure no servidor `ANALYTICS_CLIENT_ACCESS` com uma lista como `[{"provider":"github","userId":"id-da-conta-na-swa","site":"loja.example"}]`. Vincule cada par de provedor e identificador a um único domínio exato. Várias contas podem compartilhar o mesmo site. Ausência de vínculo, duplicidade e domínios internos bloqueiam a leitura. Para revogar, remova o vínculo.
4. Configure `ANALYTICS_CLIENT_STORAGE_ACCOUNT` e `ANALYTICS_CLIENT_READ_SAS` somente nas configurações de servidor da SWA. Use uma SAS de serviço da tabela `SiteAnalytics` limitada a HTTPS e leitura. Para renovar antes do vencimento, gere outra SAS com escopo idêntico pelo Azure Resource Manager, valide uma leitura sem dados, substitua somente essa variável e confira a consulta. Nunca copie a chave da conta para o site. A consulta percorre as partições de data existentes e descarta os outros domínios antes de aplicar o limite de 50 mil lotes e calcular o relatório. Confira a latência com 90 dias de dados antes de expandir a base.
5. Em homologação, confirme com duas contas separadas a recusa de acesso ao admin, a troca de sessão, os filtros, o histórico e o CSV. Uma conta autenticada sem vínculo deve receber 403 na consulta. Não carregue as variáveis da simulação local na hospedagem.
