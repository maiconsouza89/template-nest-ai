# Perguntas e instruções: 007-layout-moderno / 01-design

Escrito só pelo comando `question`. Não edite à mão.

## Q-01-001 · instrucao · implement
- **Quando:** 2026-12-18T17:47:26Z
- **Texto:** verifique as telas, existem algumas que duplicaram no figma, elas devem reescrever as existentes e criar as novas necessárias e remover as antigas.

## Q-01-002 · pergunta · implement
- **Quando:** 2026-12-18T17:48:01Z
- **Texto:** As seções antigas do Figma têm cerca de 190 frames de estado no layout antigo (loading, invalid, submitting, diálogos, menus) que a 01-design não redesenhou. O que fazer com eles ao trocar as telas duplicadas: (1) redesenhar todos no layout novo, (2) remover os que não foram redesenhados, ou (3) manter como estão? Recomendado: 1.
- **Resposta:** Redesenhar todos: todo frame das seções antigas passa para o layout novo, no lugar; as duplicadas são trocadas e a seção 'Layout moderno' some.
- **Respondida em:** 2026-12-18T17:48:59Z

## Q-01-003 · decisao · plan
- **Quando:** 2026-12-18T18:53:31Z
- **Texto:** Correção do Figma depois do merge da 01-design, pela Q-017: o CLI não reabre uma task merged, então o orquestrador dispara um implementador de correção com o passo 12 do plan.md da task e, depois, um verificador novo só para esse passo. O verificador de integração confere de novo.

## Q-01-004 · instrucao · plan
- **Quando:** 2026-12-18T19:33:03Z
- **Texto:** separe cada frame do figma para um fluxo e funcionalidade. nos primeiros passos deve ser um wizard horizontal.

## Q-01-005 · instrucao · plan
- **Quando:** 2026-12-19T01:25:09Z
- **Texto:** Instrução do usuário no gate da onda 2: 'A alteração da imagem na conta e na organização, poderia ser um botão junto ao avatar. Similar às redes sociais.'
- **Impacto:** spec.md, tasks/01-design, tasks/07-organizacao-e-conta

## Q-01-006 · instrucao · plan
- **Quando:** 2026-12-19T01:35:32Z
- **Texto:** Instrução do usuário, sobre a Q-01-005: 'voce adicionou na imagem abaixo. Coloque junto do logo que está ao lado do nome, em ambas as telas.'
- **Impacto:** spec.md, tasks/01-design, tasks/07-organizacao-e-conta
