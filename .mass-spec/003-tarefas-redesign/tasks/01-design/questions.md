# Perguntas e instruções: 003-tarefas-redesign / 01-design

Escrito só pelo comando `question`. Não edite à mão.

## Q-01-001 · pergunta · implement
- **Quando:** 2026-12-15T03:11:44Z
- **Texto:** Achado 1 da rodada 01 (Skeleton no lugar da contagem das abas em 'tasks / loading / 1440', 365:1500): o TabsTrigger da biblioteca (Componentes, 106:295) nao aceita o Skeleton por slot. Ele so tem a propriedade de texto 'label#106:0' e as variantes variant/selected/state, e o unico filho e o TEXT 'label'. So o TabsList (106:314) tem slot ('items#106:19'), e ele recebe os TabsTrigger. O achado manda devolver ao orquestrador nesse caso. Li a estrutura pelo use_figma e nao editei o arquivo nesta rodada. Opcoes: (A) mudar o contrato para 'abas sem a contagem enquanto carrega', e o quadro fica como esta; (B) acrescentar ao TabsTrigger da biblioteca uma propriedade de slot (ou booleana) 'count' que aceite o Skeleton{shape=text}, mexendo num componente que ja existe na pagina Componentes, fora do que a task preve, e depois usar o slot nas 4 abas de 365:1500; (C) dentro do slot 'items' do TabsList, por um Skeleton{shape=text} ao lado de cada TabsTrigger, sem desanexar; o Skeleton fica fora da pilula da aba, o que diverge um pouco do componente. Recomendo (A) ou (B).
- **Bloqueia:** sim
- **Resposta:** Opção (A), decidida pelo usuário em 2026-12-15: o contrato muda para 'abas sem a contagem enquanto carrega'. O quadro tasks / loading / 1440 (365:1500) fica como está, com Skeleton só nas linhas; nenhum componente da biblioteca muda. O orquestrador editou a linha do contract.md na worktree da task; o commit da rodada a inclui.
- **Respondida em:** 2026-12-15T03:15:03Z
