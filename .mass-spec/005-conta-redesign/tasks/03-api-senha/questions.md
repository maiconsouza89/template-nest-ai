# Perguntas e instruções: 005-conta-redesign / 03-api-senha

Escrito só pelo comando `question`. Não edite à mão.

## Q-03-001 · decisao · plan
- **Quando:** 2026-12-16T19:08:00Z
- **Texto:** (Reregistrada: a primeira ficou na worktree da task, removida depois do merge.) Merge da 03-api-senha sobre a integração com a 02-api-nome: três conflitos resolvidos mantendo as duas mudanças. (1) apps/api/src/auth/auth.schemas.ts: os imports de accountNameSchema (02) e de newPasswordSchema de auth.mapper.ts (03), sem a cópia local do schema da senha; ponto de conflito 'apps/api/src/auth/, onda 1' do breakdown.md. (2) apps/web/test/fake-api.ts: os blocos e as linhas do comentário do topo das duas tasks. (3) apps/api/src/users/users.repository.ts: replacePasswordHash (03) e setName (02) lado a lado; o breakdown não lista este arquivo, e a saída foi a mesma regra, por serem adições independentes. openapi.json e schema.d.ts regerados com pnpm generate. Regressão: todos os checks com saída 0.
