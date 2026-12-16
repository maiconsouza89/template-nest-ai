# Perguntas e instruções: 004-organizacao-redesign / 08-web-zona-de-perigo

Escrito só pelo comando `question`. Não edite à mão.

## Q-08-001 · decisao · implement
- **Quando:** 2026-12-16T00:03:30Z
- **Texto:** Achado 1 da rodada 01 (reviews/round-01.md): aprovada a ação ⚠️ não prevista no plano, a linha 128 de apps/web/test/e2e/organization-roles.e2e-spec.ts (arquivo da 07-web-membros), em que 'Sair da organização' passa de link a botão no teste CA-11. Justificativa: o CA-25 do spec.md troca o link de ?leave=1 pelo botão do diálogo, e o breakdown.md, Pontos de conflito, apps/web/test/e2e/, admite fora das listas 'só o que a tela nova quebra'. A linha fica na 08. No merge, a 07 reescreve esse arquivo: o resultado tem de manter getByRole('button', { name: 'Sair da organização' }) no CA-11.

## Q-08-002 · decisao · implement
- **Quando:** 2026-12-16T00:03:30Z
- **Texto:** Achado 2 da rodada 01 (reviews/round-01.md): a lista do FieldSelect abre deslocada dentro do Dialog. A peça é comum à 07-web-membros e à 08, e o breakdown.md, Pontos de conflito, Peça comum da onda 3, só deixa a 07 mudar o field-select.tsx além do git mv. Para não haver duas correções diferentes da mesma peça, a correção tem uma casa só: a rodada de correção da 08 só é disparada depois do veredito da rodada 01 da 07, que diz em qual das duas tasks a correção entra.

## Q-08-003 · decisao · implement
- **Quando:** 2026-12-16T00:11:58Z
- **Texto:** Branch da 08 atualizada com a integração depois do merge da 07-web-membros (commit 76d82cb na worktree da 08), antes da rodada 02. Um conflito, em apps/web/test/e2e/support.ts, resolvido pela saída do breakdown.md, Pontos de conflito, apps/web/test/e2e/: entram os dois blocos de helpers, o da 07 antes. O organization-roles.e2e-spec.ts mesclou sozinho e manteve o botão 'Sair da organização' no CA-11 (Q-08-001). O field-select.tsx e os dois imports de features/tasks/form/ ficaram iguais aos da integração, com o onValueChange da 07.

## Q-08-004 · decisao · implement
- **Quando:** 2026-12-16T00:11:59Z
- **Texto:** Achado 2 da rodada 01 (reviews/round-01.md), casa da correção (fecha a Q-08-002): a 07-web-membros foi aceita na rodada 01 sem esse achado (o verificador dela não mediu a posição da lista do Select) e já está na integração. A correção entra na rodada 02 da 08, sobre a integração. Fica aprovada a ação ⚠️ não prevista no plano: mudar a peça comum apps/web/src/components/form/field-select.tsx e, se a causa estiver lá, apps/web/src/components/ui/dialog.tsx, para a lista abrir junto do campo dentro de um Dialog. Justificativa: o CA-27 do spec.md e o plano da 08, Desenho, Os diálogos ('a lista do Select abre dentro do próprio campo'). A correção vale também para o diálogo Mudar papel da 07 (CA-16), que usa a mesma peça: confira nele o mesmo deslocamento e, se existir, a mesma correção tem de resolvê-lo; fica aprovado acrescentar a afirmação da posição da lista ao teste do CA-16 em apps/web/test/e2e/organization-members.e2e-spec.ts, além da do CA-27. Os testes da 07 têm de continuar passando sem outra mudança. Se a correção exigir dependência nova, diferença em relação aos frames do Figma ou tirar a lista de dentro do diálogo, pare e pergunte (spec.md, Limites).
