# Perguntas e instruções: 005-conta-redesign / 10-web-zona-de-perigo

Escrito só pelo comando `question`. Não edite à mão.

## Q-10-001 · pergunta · plan
- **Quando:** 2026-12-16T20:39:11Z
- **Texto:** Textos da Zona de perigo sem fonte no spec.md nem em paginas-de-conta.md, na tabela do Desenho do plan.md da 10. Do quadro: a descrição do cartão 'Apaga a sua conta e os dados dela para sempre. Não dá para desfazer.', o título do diálogo 'Excluir a sua conta?', a descrição 'A sua conta e os dados dela serão apagados para sempre. Não dá para desfazer.' e o botão 'Excluir conta'. Do plano: 'Informe sua senha', 'Não foi possível excluir a conta', 'Não foi possível carregar a Zona de perigo.' e 'Voltar' no lugar do 'Cancelar' do quadro (Q-09-001). No 409 dentro do diálogo, a forma do quadro: o alerta acima do campo Senha, com 'Excluir conta' desabilitado. Valem?
- **Opções:** A: valem todos, como na tabela | B: mudar algum (o usuário diz qual)
- **Recomendada:** A
- **Resposta:** A: valem todos os textos da tabela do Desenho do plan.md da 10 e a forma do quadro para o 409 dentro do diálogo (alerta acima do campo Senha, 'Excluir conta' desabilitado). Um texto de quadro fora da tabela ainda vira pergunta.
- **Respondida em:** 2026-12-17T13:44:00Z
- **Impacto:** tasks/10-web-zona-de-perigo/plan.md (tabela de textos do Desenho)

## Q-10-002 · instrucao · implement
- **Quando:** 2026-12-17T14:21:26Z
- **Texto:** Decisão do usuário sobre o achado da rodada 01 (CA-40): o contraste do hover do botão destrutivo no tema escuro é corrigido na variante compartilhada destructive de apps/web/src/components/ui/button.tsx, até passar no AA (4,5:1) no cartão e no diálogo; é uma ação ⚠️ aprovada, que muda a aparência do hover dos botões destrutivos de organizações no tema escuro, e os e2e de organizações rodam de novo sem mudar asserção. O page.mouse.move(0, 0) sai de violationsOf() (docs/web/reference/testes.md, Acessibilidade). Com a variante corrigida, as sobrescritas locais de cor no diálogo de excluir a conta só ficam se ainda forem necessárias. Acrescentar o axe com o botão do cartão e o do diálogo em hover, nos dois temas, como o round-01.md sugere.

## Q-10-003 · decisao · implement
- **Quando:** 2026-12-17T14:34:36Z
- **Texto:** A correção da variante destructive compartilhada (Q-10-002, decisão do usuário) muda também o hover escuro do botão destrutivo das páginas de tarefas (delete-task.tsx), que a pergunta ao usuário não citou (ela falava de organizações). O orquestrador a trata como parte da mesma decisão: é a mesma variante, a mudança só clareia o texto no hover do tema escuro para passar no AA, e os e2e de tarefas e de organizações passam sem mudar asserção. Fica para o usuário revisar no relatório final.
