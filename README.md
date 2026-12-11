# Zsc Formulários

![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?style=flat-square&logo=prisma)
![SQLite](https://img.shields.io/badge/SQLite-3-003B57?style=flat-square&logo=sqlite)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss)
![Docker](https://img.shields.io/badge/Docker-validated-2496ED?style=flat-square&logo=docker)
![Bitbucket Pipelines](https://img.shields.io/badge/Bitbucket_Pipelines-OK-0052CC?style=flat-square&logo=bitbucket)

Sistema de cadastro e integração de clínicas médicas do **projeto interno `projetos_internos/zsc_formularios`**. Um **wizard público de 5 etapas** coleta e valida os dados da clínica, seus usuários, exames, equipamentos e confirmações LGPD; e um **painel administrativo** restrito permite que administradores revisem, aprovem ou rejeitem as submissões. Na aprovação, um card contendo todas as informações e os uploads anexados é criado automaticamente no **Jira** (com lógica de retry e *fail-open*).

> Clonar via SSH: `git clone git@ssh.bitbucket.org:projetos_internos/zsc_formularios.git`
> CI: `bitbucket-pipelines.yml` (lint + build + Vitest + Playwright; publica a imagem Docker a cada push em `main`).
>
> Diagramas visuais dos fluxos, regras de negócio e arquitetura: [`docs/fluxos/`](docs/fluxos/) · detalhes do deploy em [`docs/guides/deploy.md`](docs/guides/deploy.md).

---

## Wizard de cadastro

O formulário de cadastro de clínicas é composto por 5 etapas estruturadas (veja o passo a passo visual em [`docs/fluxos/wizard.md`](docs/fluxos/wizard.md)):

1. **Clínica**: Dados corporativos (Nome, Titular, E-mail, Celular, CPF do Titular, CEP, Endereço e CNPJ opcional), vendedor, tipo de processo e configurações visuais para laudo (Cabeçalho e Rodapé de laudo).
2. **Usuários**: Cadastro de funcionários e médicos da clínica, contendo nome, documento, e-mail, tipo do usuário (**Médico Examinador**, **Médico Solicitante** ou **Recepção**) e upload opcional da imagem de assinatura do médico.
3. **Exames**: Coleta os exames oferecidos pela clínica, permitindo anexar o PDF de um laudo pronto (só PDF — é dele que sai o modelo), informar os títulos (máscaras) das seções do laudo separados por " - " ou usar o **modelo padrão** do sistema (texto livre único).
4. **Equipamentos**: Coleta os dados de equipamentos e dispositivos (Tipo, Marca, Modelo e Número de Série opcional — vazio vira `S/N`).
5. **Confirmações**: Ciência dos requisitos do PC, ciência dos problemas em PCs fracos e autorização LGPD de uso dos dados (3 aceites obrigatórios + leitura automática do aparelho como indício).

![Fluxo do wizard de cadastro em 5 etapas](docs/fluxos/img/wizard-fluxo.svg)

O diagrama acima resume as etapas; o passo a passo detalhado está em [`docs/fluxos/wizard.md`](docs/fluxos/wizard.md).

---

## Funcionalidades principais

- **Prisma v7 com SQLite nativo**: Persistência simplificada através do adapter `PrismaBetterSqlite3` para excelente performance local e baixo consumo de recursos.
- **Autenticação via Better Auth**: Autenticação nativa para os administradores usando o provider `emailAndPassword`. As senhas são tratadas com hash criptográfico.
- **Painel administrativo**: Gerenciamento de submissões com opções para revisar detalhes, aprovar com sincronização imediata no Jira ou rejeitar informando um motivo formal.
- **Integração com Jira (fail-open)**: Criação automatizada de tarefas no Jira contendo toda a descrição estruturada e os uploads associados. Em caso de falha de conexão ou credencial, a aprovação prossegue e a clínica entra em modo de retry de sincronização.
- **Gestão de administradores**: Interface interna para cadastrar ou excluir outros administradores, com validações contra auto-exclusão e exclusão do último administrador remanescente.
- **Auditoria (audit logs)**: Registro inalterável de todas as ações administrativas executadas por qualquer administrador (autenticações, criações, aprovações, rejeições e exclusões), com IP e detalhes relevantes.
- **Rotinas de backup**: Scripts (`backup.sh` e `restore.sh`) para compactar o arquivo SQLite e a pasta de uploads, com retenção automática de 30 dias.
- **Branding dinâmico e modo escuro**: Suporte a tema escuro/claro via Tailwind CSS v4, com personalização de logotipos e papéis de parede em runtime na pasta `data/branding` (com fallback `public/branding`).

![Aprovação da submissão e integração Jira (fail-open)](docs/fluxos/img/aprovacao-jira.svg)

O diagrama acima resume a decisão de aprovar/rejeitar e o retry; o detalhe do conteúdo do card está em [`docs/fluxos/aprovacao.md`](docs/fluxos/aprovacao.md). As regras de validação mais sensíveis (exames, CPF/CNPJ, uploads, LGPD) estão em [`docs/fluxos/regras.md`](docs/fluxos/regras.md):

![Regras de negócio](docs/fluxos/img/regras-negocio.svg)

---

## Início rápido (desenvolvimento local)

### Pré-requisitos
- **Node.js 24+**
- **pnpm** (gerenciador padrão recomendado)

```bash
# 1. Instalar as dependências do projeto
pnpm install

# 2. Copiar as configurações de ambiente
cp .env.example .env

# 3. Aplicar as migrações do banco SQLite
pnpm prisma migrate dev

# 4. Executar o seed para criar o administrador padrão
pnpm prisma db seed

# 5. Iniciar o servidor em modo de desenvolvimento com HMR
pnpm dev
```

### URLs locais
- **Formulário público (wizard)**: [http://localhost:3000/formulario](http://localhost:3000/formulario)
- **Login do administrador**: [http://localhost:3000/login](http://localhost:3000/login)
- **Painel administrativo**: [http://localhost:3000/admin](http://localhost:3000/admin)

> **Credenciais iniciais (seed):**
> **E-mail:** `admin@exemplo.com`
> **Senha:** `admin123` (padrão do seed em `prisma/seed.ts`; troque após o primeiro login)
> *(Por segurança, crie um novo administrador no painel e remova o administrador padrão após o primeiro login)*

---

## Variáveis de ambiente

Crie ou configure o arquivo `.env` com as seguintes variáveis:

| Variável | Obrigatória? | Descrição | Valor de exemplo / padrão |
|----------|:------------:|-----------|---------------------------|
| `DATABASE_URL` | Sim | Caminho para o banco de dados SQLite. | `file:./dev.db` |
| `BETTER_AUTH_SECRET` | Sim | Segredo único para segurança das sessões. | *Gere um hash forte de 32+ caracteres* |
| `BETTER_AUTH_URL` | Sim | URL base da aplicação para validação das sessões. | `http://localhost:3000` |
| `JIRA_BASE_URL` | Não | Domínio base da sua instância do Jira Cloud. | `https://sua-empresa.atlassian.net` |
| `JIRA_EMAIL` | Não | Endereço de e-mail do usuário integrador do Jira. | `integrador@empresa.com` |
| `JIRA_API_TOKEN` | Não | API Token de acesso gerado no Jira. | *Seu API Token do Jira* |
| `JIRA_PROJECT_KEY` | Não | Chave (key) do projeto destino para criação do card. | `ZSCAN` |
| `JIRA_ISSUE_TYPE` | Não | Tipo de issue a ser criado no Jira. | `Task` |
| `JIRA_LABELS` | Não | Labels associadas de forma automática. | `zsc-formularios` |
| `VENDEDORES` | Não | Lista do campo vendedor (separada por vírgula). | veja `.env.example` |
| `TIPOS_PROCESSO` | Não | Lista do campo tipo de processo (separada por vírgula). | veja `.env.example` |
| `REQUISITOS_PC` | Não | Requisitos da etapa Confirmações (separados por `;`). | veja `.env.example` |

> **Nota de integração:** o sistema é *fail-open* para o Jira. Se as variáveis `JIRA_*` não forem fornecidas, o fluxo de aprovação das clínicas continua funcionando normalmente, apenas registrando o status de sincronização como `PENDENTE`/`ERRO` para futura retentativa.

---

## Branding personalizado

Para substituir as marcas e fundos da aplicação por uma nova marca visual sem alterar uma única linha de código, utilize o **painel administrativo** em `/admin/branding`:

- `zsc-logo-light.png` / `zsc-logo-dark.png`: logotipo exibido na barra superior.
- `zsc-light-wallpaper.png` / `zsc-dark-wallpaper.png`: imagem de fundo da tela de login e de sucesso.
- `zsc-icon-light.png` / `zsc-icon-dark.png`: ícones do sistema (favicon e abas).

> **Armazenamento privado:** os assets ficam em `data/branding/` (fora do `public/`, alinhado à LGPD) e são servidos pela rota controlada `/api/branding`. Em Docker, o volume `branding` persiste entre deploys.
>
> **Mecanismo de cache-busting:**
> O arquivo `lib/branding.ts` resolve os assets por prefixo (override → default) e anexa um sufixo de versão `v<mtime>` (baseado na data de modificação física do arquivo), garantindo que navegadores e CDNs atualizem instantaneamente as imagens ao serem substituídas. As alterações são refletidas imediatamente, sem necessidade de reiniciar o servidor.

---

## Organização do projeto

```
zsc-formularios/
├── app/                  # Rotas (App Router) e endpoints da API
│   ├── formulario/       # Wizard de cadastro de clínica (público, 5 etapas)
│   ├── login/            # Tela de login do administrador
│   ├── admin/            # Dashboard administrativo e sub-páginas (protegidos)
│   └── api/              # Endpoints para autenticação, saúde, branding e uploads (LGPD)
├── actions/              # Next.js Server Actions (mutações seguras no servidor)
├── components/           # Componentes React reutilizáveis
│   ├── ui/               # Componentes atômicos (inputs, buttons, uploaders)
│   ├── wizard/           # Sub-formulários e stepper do fluxo do cadastro
│   └── admin/            # Tabelas, cards e navbar do painel do admin
├── lib/                  # Singletons e utilitários (prisma, auth, audit, jira, etc.)
├── prisma/               # Configurações do Prisma ORM, migrations e script de seed
├── docs/
│   ├── fluxos/           # Documentação visual (diagramas SVG + guias de negócio)
│   ├── guides/           # Guias operacionais (quick-start, deploy)
│   └── dev/              # Guias técnicos (arquitetura, banco, server actions, testes)
├── scripts/              # Scripts do ciclo de vida da aplicação
│   ├── start.sh          # Bootstrap (migrações automáticas + next start)
│   ├── backup.sh         # Backup das pastas de arquivos e do banco
│   └── restore.sh        # Restaura um ponto de backup pelo timestamp
├── bitbucket-pipelines.yml # CI: lint + build + testes + build/push Docker
└── data/uploads/         # Diretório de uploads (fora do public/, por LGPD)
```

![Arquitetura e dados (visão de deploy)](docs/fluxos/img/arquitetura-dados.svg)

O diagrama acima resume camadas, banco, arquivos, CI e limites; o detalhamento técnico está em [`docs/fluxos/arquitetura.md`](docs/fluxos/arquitetura.md). O mapa de telas (público × admin) está em [`docs/fluxos/telas.md`](docs/fluxos/telas.md):

![Mapa de telas e estados](docs/fluxos/img/telas-estados.svg)

---

## Deploy com Docker Compose

O projeto é empacotado através de um `Dockerfile` multi-stage que constrói a aplicação de forma otimizada e inclui as dependências nativas (como `better-sqlite3` e `prisma`).

O Docker Compose oferece duas estratégias de deploy principais:

### Modo A — Imagem do pipeline (deploy simplificado)

Ideal para servidores de produção ou VPS limitadas, pois você **não precisa clonar o repositório**. A imagem oficial é compilada no pipeline (`bitbucket-pipelines.yml`, etapa `docker`) a cada push na branch `main`.

Siga os passos abaixo para implantar a aplicação:

1. **Obter o arquivo `docker-compose.yml`:**
   Baixe o arquivo na página **Source** do Bitbucket (`projetos_internos/zsc_formularios`) ou sincronize a partir da `main`:
   ```bash
   git fetch origin main && git show origin/main:docker-compose.yml > docker-compose.yml
   ```

2. **(Opcional) Configurar variáveis de ambiente:**
   Crie um arquivo `.env` no mesmo diretório caso queira personalizar as credenciais e parâmetros de integração (como as chaves do Jira ou variáveis do Better Auth):
   ```bash
   # Exemplo de arquivo .env
   BETTER_AUTH_SECRET=um_segredo_gerado_com_openssl_rand_base64_32
   BETTER_AUTH_URL=https://formulario.seu-dominio.com
   ```
   > **Nota:** o Docker Compose lê automaticamente qualquer arquivo `.env` presente no mesmo diretório e mescla as configurações, sobrescrevendo as variáveis padrão do container.

3. **Subir a aplicação:**
   ```bash
   docker compose up -d
   ```

---

### Modo B — Compilação e build local (para desenvolvedores)

Se você fez alterações customizadas no código ou deseja rodar o container construído diretamente a partir do código-fonte local, utilize o arquivo de configuração local dedicado:

```bash
docker compose -f docker-compose.local.yml up -d --build
```

---

## Rotinas de backup e restauração

Os scripts utilitários salvam uma cópia fria compactada do banco de dados SQLite (`.db`) e do diretório de arquivos de uploads enviados pelas clínicas (`.tar.gz`).

### Backup manual dentro do container Docker
```bash
docker compose exec app sh -c \
  "DB_PATH=/data/db/prod.db UPLOADS_DIR=/app/data/uploads BACKUP_DIR=/backups sh /app/scripts/backup.sh /backups"
```
*Este script salva os pacotes no diretório `/backups` montado no host e remove automaticamente qualquer backup que exceda a retenção padrão de **30 dias**.*

### Restaurar um backup por timestamp
```bash
# Identifique o timestamp desejado e execute:
docker compose exec app sh -c \
  "DB_PATH=/data/db/prod.db UPLOADS_DIR=/app/data/uploads BACKUP_DIR=/backups sh /app/scripts/restore.sh <TIMESTAMP>"
```

---

## Documentação completa

Para aprofundar-se nas regras de desenvolvimento ou guias técnicos, consulte:

| Guia / documento | Assunto |
|------------------|---------|
| [Fluxos e regras de negócio](docs/fluxos/README.md) | Diagramas SVG: wizard, aprovação/Jira, validações, dados e telas. |
| [Guia de início rápido](docs/guides/quick-start.md) | Instalação local detalhada passo a passo. |
| [Guia de deploy em produção](docs/guides/deploy.md) | Detalhes do deploy Docker, tunnels, montagem de volumes. |
| [Arquitetura do sistema](docs/dev/ARQUITETURA.md) | Decisões de arquitetura, fluxo de dados e separação em camadas. |
| [Guia de banco de dados](docs/dev/BANCO-DE-DADOS.md) | Padrões de banco, queries otimizadas e ciclo de vida do Prisma v7. |
| [Padrão de Server Actions](docs/dev/SERVER-ACTIONS.md) | Regras para criação de Server Actions, validação Zod e retornos padronizados. |
| [Estilização e temas](docs/dev/ESTILIZACAO.md) | Utilização do Tailwind CSS v4 e regras de design para dark/light mode. |
| [Setup no Windows](docs/dev/WINDOWS-SETUP.md) | Resolução de problemas comuns no Windows (Node-Gyp, symlinks). |
| [Guia de contribuição](CONTRIBUTING.md) | Diretrizes de contribuição, estilo de código, mensagens de commit e branches. |

---

## Contribuição e qualidade de código

Para garantir a estabilidade do sistema, siga as diretrizes descritas no [Guia de contribuição](CONTRIBUTING.md).

Antes de criar qualquer commit na sua branch, valide se o projeto continua compilável e livre de violações de código:

```bash
# Compilação completa de produção (valida tipagem)
pnpm build

# Verificação de qualidade de código
pnpm lint
```
