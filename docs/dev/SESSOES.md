# Registro de sessões

Histórico cronológico resumido das sessões de desenvolvimento e manutenção, com o
essencial para retomar contexto (o que foi feito, decisões e pendências).

## 2026-10-07 (manhã) — Correção de segurança e deploy

- Corrigidas 85 vulnerabilidades do gerenciador de dependências (0 críticas restantes).
- Alteração `fix/security-updates` (commit `7c39657`): atualização de `next`/`eslint-config-next`
  para 16.3.8 e `vitest` para 4.1.11; bloco `overrides` movido para `pnpm-workspace.yaml`
  (pnpm 11 não lê mais `pnpm.overrides` do `package.json`).
- Alteração `fix/docker-workspace` (merge `10ff298`): `Dockerfile` passou a copiar
  `pnpm-workspace.yaml` no contexto — corrige build do pipeline que falhava com
  `ERR_PNPM_LOCKFILE_CONFIG_MISMATCH` (frozen-lockfile).
- Build da `main` com sucesso no pipeline; redeploy de produção com imagem `242ed...`; container
  saudável, `/api/health` 200, `next 16.3.8` confirmado no container.
- Validações: `pnpm lint` sem erros, `pnpm build` OK, 85 testes OK, `prisma generate` OK.
- Pendência: `braces@3.0.4` ainda não existe no npm (3.0.3 é o latest) — única
  vulnerabilidade restante na auditoria (alta, dev-only via eslint).

## 2026-10-07 (tarde) — Atualização de documentação

- Alteração `docs/atualizacao` (commit `2058bd7`): limpeza de docs após a sessão acima.
- `AGENTS.md`: removidas referências órfãs a `docs/projeto/fases/` (pasta removida em `64b0942`);
  documentados `pnpm-workspace.yaml` no build e limites de upload (10 MB/arquivo,
  35 MB/submissão via `bodySizeLimit`).
- `docs/guides/deploy.md`: nova seção "Limites de upload" e nota sobre o `pnpm-workspace.yaml`.
- Removida a skill obsoleta `.opencode/skills/fase-status/SKILL.md`.
- Observação de infra: houve incidente transitório no recebimento de pushes (erro 500 em
  todo `git push`); resolveu sozinho após cerca de 3 min.

## 2026-12-11 — Migração nativa para o Bitbucket (`projetos_internos/zsc_formularios`)

- Identidade do repositório: `medic-resume`/`EitaTI` renomeados para `zsc-formularios`/`Zscan`
  em código, configurações, branding (`zsc-*`), seed, testes e documentação.
- Integração contínua: workflows legados removidos; pipeline em `bitbucket-pipelines.yml`
  (etapas `test` com lint + build + Vitest + Playwright, e `docker` com build/push por tag/commit).
- Documentação visual: nova pasta `docs/fluxos/` com 6 diagramas SVG gerados por
  `docs/fluxos/gerar-diagramas.mjs` (wizard, aprovação/Jira, validação de exames,
  regras de negócio, arquitetura/dados, telas/estados) e guias `.md` por tema.
- Validação: `pnpm lint` sem erros, `pnpm build` OK, 114 testes Vitest passando.
- Publicação: branches `main` e `develop` enviadas ao Bitbucket via SSH.
