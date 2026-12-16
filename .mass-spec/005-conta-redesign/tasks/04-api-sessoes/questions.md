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

## Q-04-003 · pergunta · implement
- **Quando:** 2026-12-16T17:31:02Z
- **Texto:** O contrato e o plano da 04 dizem que o ID da sessão é um SHA-256 em hexadecimal (64 caracteres, sessionIdSchema /^[0-9a-f]{64}$/). Mas o @nestjs/authentication 1.0.0 grava o ID como SHA-256 em base64url, com 43 caracteres (node_modules/@nestjs/authentication/dist/utils/crypto.util.js, sha256(): digest('base64url')); o ID na coluna sessions.id e o que o revoke(sessionId, { userId }) recebe têm esse formato. Já implementei tudo com o formato real: schema /^[A-Za-z0-9_-]{43}$/, exemplos do OpenAPI e API falsa do web em base64url. Os cenários CA-10 a CA-13 passam, e passam também lint, build, test e test:int. Sem commit, aguardando. O /code-review apontou a divergência com o contrato, por isso a pergunta.
- **Opções:** A: usar o ID nativo do pacote (base64url, 43 caracteres) e corrigir o contrato e o plano; o 400 validation_error passa a valer para o que não é um SHA-256 em base64url | B: manter o contrato e converter na API (hex na resposta, de volta para base64url antes do revoke), uma camada de tradução a mais
- **Recomendada:** A
- **Bloqueia:** sim
- **Resposta:** A (usuário): vale o ID nativo do pacote, SHA-256 em base64url de 43 caracteres. Contrato e plano da 04 corrigidos na pasta principal e na worktree; o 400 validation_error vale para o que não tem esse formato.
- **Respondida em:** 2026-12-16T17:42:52Z
- **Impacto:** tasks/04-api-sessoes/contract.md, plan.md
