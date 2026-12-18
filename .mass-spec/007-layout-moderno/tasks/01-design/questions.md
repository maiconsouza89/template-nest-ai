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
