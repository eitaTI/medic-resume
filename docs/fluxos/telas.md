# Mapa de telas e estados (público × admin)

![Telas e estados](img/telas-estados.svg)

| Rota | Acesso | O que faz |
|------|--------|-----------|
| `/` | público | redireciona para `/formulario` |
| `/formulario` | público | wizard em 5 etapas, validação por passo, rascunho local, tela de sucesso (`Cadastro enviado!`) |
| `/login` | público | Better Auth e-mail + senha; logado redireciona para `/admin` |
| `/admin` | sessão | lista com filtro `PENDENTE`/`APROVADA`/`REJEITADA` + contagens de médicos/exames/equipamentos |
| `/admin/submissao/[id]` | sessão | detalhe completo; aprovar (Jira fail-open), rejeitar (motivo), tentar Jira novamente |
| `/admin/usuarios` | sessão | criar/excluir admins; bloqueia auto-exclusão e exclusão do último admin |
| `/admin/branding` | sessão | upload de logo/fundo/ícone (PNG/JPEG/WebP ≤ 5 MB); restaurar slot ou tudo (vigência imediata) |
| `/admin/auditoria` | sessão | quem fez o quê e quando (ação, entidade, IP; limite 50) |

Guards: sem sessão, `/admin/*` redireciona para `/login`; `/api/uploads` e
`/api/branding` (escrita) respondem `401`/`403`/`404` conforme o caso.
