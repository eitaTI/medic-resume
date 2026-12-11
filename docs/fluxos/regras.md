# Regras de negócio (o que mais gera dúvida)

![Regras de negócio](img/regras-negocio.svg)

- **CPF × CNPJ** (`schemaClinica`/`schemaFormulario`): sem CNPJ válido, o CPF do
  titular é obrigatório (11 dígitos; zeros = não informado). Com CNPJ, o CPF é opcional.
- **PJ sem Nome Fantasia**: se a busca automática de CNPJ falhar, o cliente
  preenche manualmente — o formulário nunca trava sem mensagem.
- **Vendedor / tipo de processo**: selects servidos por `/api/opcoes-cadastro`
  (env `VENDEDORES`/`TIPOS_PROCESSO` com fallback embutido). `Outros` exige nome
  livre; o servidor confere pertinência (`lib/listas.ts`).
- **Usuários únicos**: uma pessoa = um cadastro. Nomes iguais após normalização
  (acentos/caixa/espaços) são rejeitados — o papel principal vale.
- **Uploads** (`lib/limites.ts` + `next.config.ts`): 10 MB por arquivo
  (cliente e servidor) e 35 MB por submissão (`bodySizeLimit`). Acima disso, erro
  inline no formulário.
- **Confirmações LGPD** (`StepConfirmacoes`): 3 aceites obrigatórios (requisitos do
  PC, problemas em PC fraco, autorização de uso dos dados). `pcInfo` é leitura
  automática do aparelho — indício, não prova — e viaja no JSON `confirmacoes`.
- **Auditoria** (`lib/audit.ts` → `AuditLog`): `LOGIN`, `CRIAR`, `APROVAR`,
  `REJEITAR`, `EXCLUIR`, `RESTAURAR` com `userId`, IP e detalhes JSON. Imutável
  (sem edição/exclusão pela UI).

Nada sensível vai para o git: `.env`, `*.db`, `data/uploads/` e `data/branding/`
estão no `.gitignore`.
