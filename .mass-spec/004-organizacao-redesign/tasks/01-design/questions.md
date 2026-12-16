# Perguntas e instruções: 004-organizacao-redesign / 01-design

Escrito só pelo comando `question`. Não edite à mão.

## Q-01-001 · decisao · implement
- **Quando:** 2026-12-15T20:42:37Z
- **Texto:** Correção do contrato da 01-design depois da rodada 01 (achado 1 do verificador): a linha 'organization-general / no-javascript / 1440' contradizia o CA-32 do spec.md (a aba Membros com a tabela e o aviso) e o contrato da 05-web-area (Aviso sem JavaScript: a aba Geral não o usa). Passa a 'organization-members / no-javascript / 1440': a aba Membros do owner, igual a organization-members / owner, com o aviso acima da busca; o quadro 385:8499 da aba Geral sai. Convidar e os menus '⋯' continuam no quadro: o spec.md (Área da organização, O9) só diz que os diálogos precisam de JavaScript e que as listas continuam visíveis, e o contrato da 05 só acrescenta o <noscript> acima do conteúdo. O total de quadros não muda (36 e 8). A conferir pelo usuário no gate do design.
