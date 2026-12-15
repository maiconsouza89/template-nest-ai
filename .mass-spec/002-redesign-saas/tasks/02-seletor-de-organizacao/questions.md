# Perguntas e instruções: 002-redesign-saas / 02-seletor-de-organizacao

Escrito só pelo comando `question`. Não edite à mão.

## Q-02-001 · pergunta · implement
- **Quando:** 2026-12-14T16:31:35Z
- **Texto:** Conta sem organização: o contrato da 02 pede o botão com o texto visível 'Sem organização' e o rótulo acessível 'Organização ativa: nenhuma'. O /code-review aponta que isso fere o WCAG 2.5.3 (Label in Name): quem usa controle por voz diz 'clicar Sem organização' e não acha o botão. O axe não acusa (o nome vem do conteúdo, com o texto visível aria-hidden). Implementei como o contrato pede. Opções: A) manter 'Organização ativa: nenhuma'; B) rótulo 'Organização ativa: Sem organização' (o texto visível entra no nome; muda o contrato e o e2e CA-06).
- **Opções:** A) manter o contrato; B) rótulo 'Organização ativa: Sem organização'
- **Recomendada:** B
- **Resposta:** B) Nome acessível 'Organização ativa: Sem organização' (resposta do usuário): o texto visível entra no nome; o contrato e o e2e do CA-06 mudam na rodada de correção.
- **Respondida em:** 2026-12-14T16:48:48Z
- **Impacto:** tasks/02-seletor-de-organizacao/contract.md
