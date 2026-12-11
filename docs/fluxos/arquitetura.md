# Arquitetura e dados (visão de deploy)

![Arquitetura e dados](img/arquitetura-dados.svg)

- **App**: Next.js 16 (App Router). Cliente: wizard, login, admin com
  `useActionState`. Servidor: Server Actions em `actions/` + rotas
  `/api/{auth,health,branding,uploads,opcoes-cadastro}`. Auth: Better Auth
  (sessão server-side em `app/admin/layout.tsx`; cookie `better-auth.session_token`).
- **Dados**: SQLite + Prisma v7 (`PrismaBetterSqlite3`). `Clinica 1—N Medico /
  Exame / Dispositivo`; `User / Session / Account` (Better Auth); `AuditLog`
  imutável. Seed: `admin@exemplo.com / admin123`.
- **Arquivos (LGPD)**: `data/uploads/<slug>-<ts>/{logo,assinaturas,laudos}/`;
  branding com override em `data/branding/` sobre `public/branding/`
  (cache-busting por `mtime`). Servidos por rotas autenticadas com proteção
  anti path-traversal.
- **CI/CD**: `bitbucket-pipelines.yml` — etapa `test` (lint + build + Vitest +
  Playwright) e etapa `docker` (build + push por tag/commit). Requer variáveis do
  repositório: `DOCKER_REGISTRY`, `DOCKER_IMAGE`, `DOCKER_USERNAME`, `DOCKER_PASSWORD`.
- **Deploy**: Docker multi-stage (`node:24-alpine`, rebuild de `better-sqlite3`).
  Dev `:3000`; compose de produção `:3100→:3000`. Volumes: `uploads`,
  `sqlite-data`, `branding`. Backups frios via `scripts/backup.sh`/`restore.sh`
  (retenção de 30 dias).

Detalhe técnico: `docs/dev/ARQUITETURA.md` · deploy passo a passo: `docs/guides/deploy.md`.
