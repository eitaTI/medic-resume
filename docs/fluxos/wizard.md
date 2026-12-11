# Wizard de cadastro (5 etapas)

![Fluxo do wizard](img/wizard-fluxo.svg)

## Passo a passo

| Passo | Tela | Campos principais | Validação que mais trava |
|-------|------|-------------------|--------------------------|
| 0 · Clínica | `StepClinica` | titular (nome ≥ 10, e-mail, celular 11 dígitos), CPF/CNPJ, CEP + endereço, vendedor, tipo de processo, cabeçalho/rodapé do laudo | PF sem CPF completo; PJ sem Nome Fantasia quando a busca de CNPJ falha; vendedor/tipo vazios |
| 1 · Usuários | `StepUsuarios` | nome, documento, e-mail, tipo (`examinador`/`solicitante`/`recepcao`), assinatura PNG opcional | nome duplicado (normalizado); documento/e-mail vazios |
| 2 · Exames | `StepExames` | nome do exame + **um** dos 3 caminhos (detalhe em [exames](exames.md)) | nenhum caminho preenchido, ou padrão combinado com PDF/títulos |
| 3 · Equipamentos | `StepEquipamentos` | tipo, marca, modelo, série opcional | tipo/marca/modelo vazios |
| 4 · Confirmações | `StepConfirmacoes` | 3 aceites + leitura automática do PC (`pcInfo`) | qualquer aceite desmarcado |

## Comportamento entre passos

- Avanço por passo usa `trigger()` só dos campos do passo atual (`camposPorPasso`).
- No envio, o `handleSubmit` revalida **tudo**; erros de outro passo geram banner
  cross-step e navegação automática (`irParaPassoComErro`) — sem isso o usuário
  ficava travado sem ver o erro (histórico em `docs/dev/VALIDACAO-EXAMES.md`).
- Rascunho em `localStorage` (chave `zsc-formularios-draft`); arquivos nunca vão
  para o rascunho.

## Servidor (`actions/submeter-formulario.ts`)

1. Normaliza `FormData` (booleans chegam como string), confere vendedor/tipo
   contra `lib/listas.ts` e os 3 aceites.
2. Sem CNPJ → `nomeClinica = nomeTitular`; com CNPJ e sem Nome Fantasia → erro
   orientando preenchimento manual.
3. Salva arquivos em `data/uploads/<slug>-<ts>/{logo,assinaturas,laudos}/` e cria
   `Clinica` + `Medico`/`Exame`/`Dispositivo` com `status = PENDENTE`.
4. `revalidatePath('/admin')` — a submissão aparece no painel.

Código: `app/formulario/page.tsx` · `lib/validacoes.ts` (`schemaFormulario`) · `hooks/useDraftPersistence.ts`.
