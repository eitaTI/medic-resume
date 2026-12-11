# Validação de exames (3 caminhos, sem misturar)

![Validação de exames](img/validacao-exames.svg)

Cada exame precisa de **exatamente um** caminho válido. A regra vale no cliente
(`lib/validacoes.ts`) e é revalidada no servidor (`actions/submeter-formulario.ts`,
porque a `FormData` trafega tudo como string).

| Caminho | Como marcar | Exigência |
|---------|-------------|-----------|
| A · PDF do laudo | `temLaudo` | arquivo `File` real, nome `.pdf`, MIME `application/pdf` **e** magic bytes `%PDF-` — foto de cabeçalho ou logo não serve (o logo tem campo próprio) |
| B · Títulos das seções | `temTopicos` | texto com **≥ 2 títulos** separados por ` - ` (ex.: `Indicação - Esôfago - Estômago`) |
| C · Modelo padrão | `usarModeloPadrao` | texto livre único do sistema; **não combina** com PDF nem títulos |

Erros típicos: nenhum caminho (`selecione o PDF, os títulos ou o modelo padrão`),
padrão + PDF/títulos juntos (exclusividade), PDF sem bytes `%PDF-`, títulos com
menos de 2 seções.
