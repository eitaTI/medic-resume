# Fluxos e regras de negócio — guia visual

Diagramas gerados por [`gerar-diagramas.mjs`](gerar-diagramas.mjs) (SVG puro, sem
dependências — regenere com `node docs/fluxos/gerar-diagramas.mjs`). Eles resumem
o que o código faz; o detalhe autoritativo continua no código-fonte citado em cada seção.

| Diagrama | O que mostra |
|----------|--------------|
| [Wizard de cadastro](wizard.md) | 5 etapas, validação por passo, envio e persistência |
| [Aprovação e Jira](aprovacao.md) | decisão aprovar/rejeitar, fail-open, retry, conteúdo do card |
| [Validação de exames](exames.md) | 3 caminhos (PDF / títulos / padrão) e exclusividade |
| [Regras de negócio](regras.md) | CPF×CNPJ, PJ, vendedor, duplicatas, uploads, LGPD, auditoria |
| [Arquitetura e dados](arquitetura.md) | camadas, banco, arquivos, CI e limites |
| [Telas e estados](telas.md) | rotas públicas × admin e o que cada uma faz |

## Como ler

- **Azul** = caminho principal / informação; **verde** = sucesso/sincronizado;
  **amarelo** = decisão ou atenção (retry, pendência); **vermelho** = erro/rejeição.
- Losangos são decisões (sim/não); setas indicam o fluxo entre telas, actions e serviços.
- Siglas: `PENDENTE`/`APROVADA`/`REJEITADA` (status da clínica),
  `PENDENTE`/`SINCRONIZADO`/`ERRO` (sincronização com o Jira), ADF (formato de
  descrição do card no Jira).
