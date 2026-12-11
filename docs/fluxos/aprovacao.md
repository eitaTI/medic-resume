# Aprovação da submissão e integração Jira

![Aprovação e Jira](img/aprovacao-jira.svg)

## Decisão no detalhe (`/admin/submissao/[id]`)

- **Rejeitar** exige motivo → `status = REJEITADA` + auditoria `REJEITAR`. Fim.
- **Aprovar** (`actions/submissoes.ts#aprovarSubmissao`) é *fail-open*:
  1. grava `status = APROVADA`, `reviewedAt`, `jiraSyncStatus = PENDENTE`;
  2. tenta `criarCardJira()` (`lib/jira.ts`);
  3. sucesso → `SINCRONIZADO` + `jiraIssueKey`; falha → `ERRO` **sem desfazer**
     a aprovação, devolvendo `{ sucesso: true, jiraErro }`.
- **Retry** (`sincronizarJira`) só para `APROVADA` com `jiraSyncStatus != SINCRONIZADO`;
  aqui a falha retorna `{ erro }` (*fail-closed*).

## Conteúdo do card

- Resumo: `[<Primeira palavra do tipo>] Clínica aprovada: <nome>`.
- Descrição ADF: clínica, confirmações (3 aceites + leitura do PC como indício),
  médicos, exames (com marcador de PDF/títulos/modelo), equipamentos
  (`S/N` quando sem série) e bloco interno vendedor/tipo.
- Anexos: logo, assinaturas, laudos + `dados-cliente.json` (espelho estruturado
  para automações, removido do disco após o upload).
- Labels: as de `JIRA_LABELS` + `vendedor-<slug>` + `tipo-<slug>` (filtros de backlog).

Sem `JIRA_*` configurado, a aprovação funciona igual e o registro fica
`PENDENTE`/`ERRO` para retentativa — nunca bloqueia o painel.
