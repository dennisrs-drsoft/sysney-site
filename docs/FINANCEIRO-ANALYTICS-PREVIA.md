# Prévia dos dados financeiros — 20/12/2026

Base: `origin/main` em `0125925`. Implementação isolada, sem publicação. A referência visual e de movimento é `app/admin/metricas`: o financeiro reutiliza diretamente `use-report-motion.ts`, além dos filtros existentes do design system. Não há nova dependência.

## Cobertura

| Área | Alteração |
| --- | --- |
| Resultados e projeções | Entrada própria no menu; resumo, recebimentos, projeções, clientes e conferência. Comparação mensal/anual, período mensal/semestral/anual ou livre, filtro por cliente, totais com registros de origem e simulador local de caixa. |
| Visão geral | Carteira preservada; filtros avançados, orientações e atalhos agrupados; indicadores compactos e paginação conforme espaço disponível. |
| Fila de cobranças | Lista e andamento separados, indicadores por etapa clicáveis, filtros agrupados e quantidade automática ou manual de registros. Editor e aprovações existentes preservados. |
| Recorrências | Agenda compacta, indicadores e filtros com o mesmo padrão, paginação e cartões rotulados no celular/tablet. |
| Histórico Inter e fiscal | Paginação adaptável, campos rotulados nos cartões, ordenação acessível e orientações agrupadas. |
| Comparativos e faturamento fiscal | Painéis separados por assunto. Notas, tributos declarados, base Simples e PGDAS mantêm seus cálculos e distinções. |
| Clientes, documentos, ordens, regularização e ATP | Listas paginadas e geometria compartilhada do administrativo. Seleções, detalhes e ações operacionais permanecem nos componentes existentes. |

As telas analíticas usam contagem progressiva, barras/círculos com relevo, transições entre abas, carregamento por fontes efetivamente concluídas e paginação com pulso. O painel analítico aceita teclado e gesto horizontal; setas e indicador de página permanecem disponíveis. A preferência por movimento reduzido é respeitada.

## Integridade dos valores

`lib/resultados-painel.ts` extrai as fórmulas anteriores para uma função pura. Receitas usam pagamentos confirmados com data e valor efetivos; previsões, cancelamentos, expirações e histórico sem comprovação não são presumidos como recebimento. Pagamentos parciais permanecem distintos do saldo. CNPJ normalizado serve somente ao agrupamento visual, nunca ao vínculo bancário.

Saldo a receber e atraso são posições atuais, mesmo com período de recebimentos filtrado. Vencidos já integram o saldo a receber. O cenário de 30 dias separa cobranças emitidas de previsões; não equivale a lucro líquido sem despesas. Critérios ficam disponíveis na tela.

Comparação somente leitura com os relatórios atuais de SYSNEY e DRSoft: recebimentos no mês, semestre e ano, saldo a receber, vencidos, emitidos a vencer em 30 dias e previstos em 30 dias sem divergência. A soma dos registros detalhados e por cliente também fecha. Evidência com dados financeiros reais fica em `output/financeiro-analytics-20261220`, fora do Git e da prévia.

## Validação

- Build Next/TypeScript com `npm run build -- --webpack`; lint dos arquivos alterados e `git diff --check`.
- 53 testes passaram nas suítes de resultados, visão/análise financeira, transferências, cobranças e segurança HTTP/ponte/respostas administrativas. Os sete testes novos verificam exclusões, recebimento parcial, limites de período/30 dias, ano bissexto, fechamento dos detalhes e agrupamento por CNPJ.
- Rota real `/admin` revisada com dados fictícios em 390×844, 768×1024, 1440×900 e desktop de 1366×650. Capturas em `output/financeiro-analytics-20261220/capturas`, fora do Git.
- Conferidos menu de cliente com busca, filtros, navegação por teclado, registros que compõem os totais, simulador negativo, etapas da fila e estados vazio/erro. Uma falha de consulta não aparece como total zero.
- O resumo analítico cabe nessas áreas úteis. Formulários operacionais, filtros abertos e registros muito extensos mantêm rolagem para preservar leitura e ações. Não se reduzem textos para forçar o encaixe.
- Revisão responsiva usa viewport do Chrome; não equivale a teste em aparelhos físicos/iOS. Movimento reduzido foi conferido no código, sem alterar a preferência do sistema do usuário.
- A inspeção Impeccable reportou a fonte Fraunces já existente no shell; a identidade publicada foi preservada. Esta implementação não substitui auditoria integral de acessibilidade.

## Prévia segura

Na raiz deste checkout, após build:

```powershell
node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3279
node tests/preview-financeiro-analytics.mjs
```

Abra `http://127.0.0.1:3280/admin`. O proxy aceita somente conexões locais, devolve fixtures para **todos** os GETs `/api/` e bloqueia outros métodos com 403. Não usa credenciais, não encaminha APIs a produção, não emite, não vincula pagamentos e não envia mensagens. Os modos `?qa=vazio`, `?qa=erro` e `?qa=lento` servem à revisão; retorne a `?qa=normal` depois. O modo vale para a instância local inteira.

Neste checkout os módulos estão ligados por junction à instalação principal para economizar espaço. O build webpack evita a restrição de raiz hermética do Turbopack nessa disposição local; não foi necessário mudar dependências ou configuração de produção.

Nenhuma alteração em API financeira/fiscal, autenticação, VM, configurações Azure ou páginas públicas. Produção permanece intacta. Antes de eventual publicação, incorporar o `origin/main` vigente, coordenar a reserva e repetir os checks de release e autenticação na Azure.
