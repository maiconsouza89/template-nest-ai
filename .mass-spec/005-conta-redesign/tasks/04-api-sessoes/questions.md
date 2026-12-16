# Perguntas e instruções: 005-conta-redesign / 04-api-sessoes

Escrito só pelo comando `question`. Não edite à mão.

## Q-04-001 · pergunta · plan
- **Quando:** 2026-12-16T16:00:12Z
- **Texto:** O contrato da 04 diz que a API grava o user agent e o IP 'no login e nos dois cadastros', mas hoje só o login abre sessão; o cadastro não abre. O plano cobre toda abertura de sessão e não faz o cadastro abrir uma. Mantém assim?
- **Opções:** A: manter, o cadastro segue sem abrir sessão na API | B: o cadastro passa a abrir sessão (mudança de comportamento, volta ao specify)
- **Recomendada:** A
- **Resposta:** A: manter. O cadastro segue sem abrir sessão na API; o plano vale como está e o contrato da 04 passa a dizer 'em toda abertura de sessão'.
- **Respondida em:** 2026-12-16T16:43:19Z
- **Impacto:** tasks/04-api-sessoes/contract.md, plan.md

## Q-04-002 · pergunta · plan
- **Quando:** 2026-12-16T16:00:12Z
- **Texto:** Como a API lê o navegador e o sistema do user agent, e que nome dá ao sistema do iPhone e do iPad?
- **Opções:** A: função própria readUserAgent (~30 linhas), devolvendo 'iPhone' e 'iPad' como no quadro do Figma | B: dependência nova (bowser ou ua-parser-js)
- **Recomendada:** A
- **Resposta:** A: função própria readUserAgent, sem dependência nova, devolvendo 'iPhone' e 'iPad' como no quadro do Figma.
- **Respondida em:** 2026-12-16T16:43:52Z
- **Impacto:** tasks/04-api-sessoes/plan.md
