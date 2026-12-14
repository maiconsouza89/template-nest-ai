# Perguntas e instruções: 002-redesign-saas / 06-paginas-de-autenticacao

Escrito só pelo comando `question`. Não edite à mão.

## Q-06-001 · decisao · implement
- **Quando:** 2026-12-14T18:01:24Z
- **Texto:** Retorno da rodada 1 da 06, decisões do orquestrador: (1) aceito o conserto fora do plano em src/features/invitations: o botão outline 'Criar conta' de /accept-invitation recebia classes sem cn e ficava sem borda; é visual, dentro da área da task e do frame 357:1072. (2) O link 'Criar conta' do login vai a /register sem repassar o next: fica como está, porque é o que o CA-22 e as Premissas de Páginas de autenticação pedem (spec.md) e repassar mudaria o comportamento do cadastro, fora do escopo; vai ao usuário no relatório final. (3) A classe duplicada entre auth e invitations fica: compartilhar exigiria arquivo fora das áreas.

## Q-06-002 · decisao · implement
- **Quando:** 2026-12-14T18:18:29Z
- **Texto:** Conferência do plano de integração depois do merge da 06 (build standalone, API falsa, capturas a 1440px e a 390px): /login, /register, /forgot-password, /reset-password, /verify-email, /register?invitation= e /accept-invitation (sem sessão, com outra conta, com a conta do convite) seguem a estrutura dos frames aprovados: coluna sem cartão, título e descrição centralizados, botão principal centralizado, links abaixo. O texto do estado 'outra conta' fica em cinza, como a descrição do frame 357:1117. Sem diferença a levar ao usuário.
